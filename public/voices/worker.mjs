/*
 * Bible Comet narrator voices: reads the chapter films aloud on the reader's own device.
 *
 * The voices are Meta's MMS text-to-speech models (facebook/mms-tts-*, CC BY-NC 4.0), converted to
 * ONNX and quantized by scripts/build-voices.py, and run with ONNX Runtime Web (MIT). Each voice is
 * downloaded once (about 37 MB) and kept in the browser's cache, so it works offline afterwards.
 *
 * Messages in:  { type: "load", lang }  { type: "say", id, lang, text }  { type: "cancel", below }
 * Messages out: { type: "progress", lang, loaded, total }  { type: "ready", lang }
 *               { type: "audio", id, pcm, rate }  { type: "error", id?, lang?, message }
 */
import * as ort from "/voices/ort/ort.wasm.min.mjs";

const VERSION = "v1";
/** The phone app carries this file but not the voices, which it gets from the website: worker.mjs?from=https://… */
const FROM = new URL(self.location.href).searchParams.get("from") ?? "";
const CACHE = `bc-voices-${VERSION}`;
ort.env.wasm.wasmPaths = "/voices/ort/";
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

let lang = null;
let session = null;
let meta = null;
let chain = Promise.resolve();
let skipBelow = 0; // lines asked for before the last "cancel" are no longer wanted

async function download(url, onProgress) {
  let cache = null;
  try {
    cache = await caches.open(CACHE);
    const hit = await cache.match(url);
    if (hit) return new Uint8Array(await hit.arrayBuffer());
  } catch {}
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download ${url} (${res.status})`);
  const total = Number(res.headers.get("content-length")) || 0;
  const reader = res.body.getReader();
  const parts = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    onProgress?.(loaded, total);
  }
  const bytes = new Uint8Array(loaded);
  let at = 0;
  for (const p of parts) { bytes.set(p, at); at += p.length; }
  try { await cache?.put(url, new Response(bytes, { headers: { "content-type": "application/octet-stream" } })); } catch {}
  return bytes;
}

async function load(code) {
  if (lang === code && session) return;
  const base = `${FROM}/voices/${VERSION}/${code}`;
  meta = JSON.parse(new TextDecoder().decode(await download(`${base}.json`)));
  const model = await download(`${base}.onnx`, (loaded, total) => self.postMessage({ type: "progress", lang: code, loaded, total }));
  const s = await ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
  if (session) await session.release().catch(() => {});
  session = s;
  lang = code;
}

/** The model's characters, with a blank between each one (as the MMS VITS tokenizer does). */
function tokenize(text) {
  const t = meta.lower ? text.toLowerCase() : text;
  const ids = [];
  for (const ch of Array.from(t)) {
    const id = meta.vocab[ch];
    if (id !== undefined) ids.push(id);
  }
  // trim the spaces at either end
  const space = meta.vocab[" "];
  while (ids.length && ids[0] === space) ids.shift();
  while (ids.length && ids[ids.length - 1] === space) ids.pop();
  if (!meta.blank) return ids;
  const out = new Array(ids.length * 2 + 1).fill(meta.pad);
  ids.forEach((id, i) => { out[i * 2 + 1] = id; });
  return out;
}

async function speak(text) {
  const ids = tokenize(text);
  if (ids.length < 3) return new Float32Array(0);
  const n = ids.length;
  const feeds = {
    input_ids: new ort.Tensor("int64", BigInt64Array.from(ids, BigInt), [1, n]),
  };
  if (session.inputNames.includes("attention_mask")) feeds.attention_mask = new ort.Tensor("int64", new BigInt64Array(n).fill(1n), [1, n]);
  const out = await session.run(feeds);
  const wave = out[session.outputNames[0]].data;
  return new Float32Array(wave);
}

self.onmessage = ({ data }) => {
  if (data.type === "cancel") { skipBelow = data.below; return; }
  chain = chain.then(async () => {
    try {
      if (data.type === "load") {
        await load(data.lang);
        self.postMessage({ type: "ready", lang: data.lang });
      } else if (data.type === "say") {
        if (data.id < skipBelow) return;
        if (!session || data.lang !== lang) await load(data.lang);
        const pcm = await speak(data.text);
        self.postMessage({ type: "audio", id: data.id, pcm, rate: meta.rate }, [pcm.buffer]);
      }
    } catch (e) {
      self.postMessage({ type: "error", id: data.id, lang: data.lang, message: String(e?.message ?? e) });
    }
  });
};
