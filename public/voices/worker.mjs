/*
 * Bible Comet narrator voices: reads the chapter films aloud on the reader's own device.
 *
 * The voices are Meta's MMS text-to-speech models (facebook/mms-tts-*, CC BY-NC 4.0), converted to
 * ONNX and quantized by scripts/build-voices.py, and run with ONNX Runtime Web (MIT). Each voice is
 * downloaded once (about 37 MB) and kept in the browser's cache, so it works offline afterwards.
 * A language named "mms-yor" is one of the world's others: its voice is made here, from what Meta
 * publishes (pour.mjs, about 113 MB to download, 37 MB kept).
 *
 * Messages in:  { type: "load", lang, kept? }  (kept: only if the voice is already here)
 *                { type: "say", id, lang, text }  { type: "cancel", below }
 * Messages out: { type: "progress", lang, loaded, total }  { type: "ready", lang }
 *               { type: "audio", id, pcm, rate }  { type: "error", id?, lang?, message }
 */
import * as ort from "/voices/ort/ort.wasm.min.mjs";
import { tokens } from "./letters.mjs";
import { pour } from "./pour.mjs";

/**
 * The engine sets aside room for 4 GB before it starts, for each worker, and uses a fraction of it. A phone
 * can refuse that (iOS 27: "RangeError: Out of memory"), so ask for the most a voice ever needs.
 */
const ROOM = 16384; // of 64 kB each: 1 GB
const { Memory } = WebAssembly;
WebAssembly.Memory = function (asked) { return new Memory(asked.shared && asked.maximum > ROOM ? { ...asked, maximum: ROOM } : asked); };
WebAssembly.Memory.prototype = Memory.prototype;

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

/** One of our own small files, which the phone app has inside it. */
async function own(name) {
  const res = await fetch(`/voices/world/${name}`);
  if (!res.ok) throw new Error(`No ${name} (${res.status})`);
  return new Uint8Array(await res.arrayBuffer());
}

/** A voice from public/voices/v1. */
async function indian(code, onProgress) {
  const base = `${FROM}/voices/${VERSION}/${code}`;
  const { vocab, rate } = JSON.parse(new TextDecoder().decode(await download(`${base}.json`)));
  return { meta: { vocab, rate }, model: await download(`${base}.onnx`, onProgress) };
}

/** A voice of any other language, made here the first time. */
async function world(id, onProgress, kept) {
  const { letters, roman } = JSON.parse(new TextDecoder().decode(await own(`${id}.json`)));
  const vocab = Object.fromEntries(letters.map((c, n) => [c, n]));
  const key = `${FROM}/voices/${VERSION}/mms-${id}.onnx`; // voice.ts looks for it too. A web address, because an iPhone keeps nothing under an app's own
  const cache = await caches.open(CACHE).catch(() => null);
  const hit = await cache?.match(key);
  let model = hit && new Uint8Array(await hit.arrayBuffer());
  if (!model) {
    if (kept) throw new Error("This voice is not here yet");
    model = await pour(id, own, onProgress);
    await cache?.put(key, new Response(model, { headers: { "content-type": "application/octet-stream" } })).catch(() => {});
  }
  return { meta: { vocab, roman, rate: 16000 }, model };
}

async function load(code, kept) {
  if (lang === code && session) return;
  const onProgress = (loaded, total) => self.postMessage({ type: "progress", lang: code, loaded, total });
  const voice = code.startsWith("mms-") ? await world(code.slice(4), onProgress, kept) : await indian(code, onProgress);
  const { model } = voice;
  const s = await ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
  if (session) await session.release().catch(() => {});
  session = s;
  meta = voice.meta;
  lang = code;
}

async function speak(text) {
  const ids = tokens(text, meta.vocab, meta.roman);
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
        await load(data.lang, data.kept);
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
