/*
 * Makes a narrator voice for one of the world's languages in the reader's own browser.
 *
 * Meta publishes an MMS voice for each language (huggingface.co/facebook/mms-tts-*, CC BY-NC 4.0). They
 * all have the same shape, so /voices/world/mould.bin holds one voice without its numbers, and the numbers
 * are fetched from where Meta publishes them and poured in, made four times smaller on the way (weights
 * become 8-bit integers). See scripts/build-voice-mould.py.
 */
const PUBLISHED = (id) => `https://huggingface.co/facebook/mms-tts-${id}/resolve/main/model.safetensors`;
/** Parts closer together than this are fetched in one go. */
const GAP = 400_000;
const TRIES = 5;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Bytes start..end of a file, handed over as they arrive. Goes on from where it was if the line drops. */
async function stream(url, start, end, take) {
  let at = start;
  for (let tries = 0; at < end; ) {
    const stop = new AbortController();
    try {
      const res = await fetch(url, { headers: { Range: `bytes=${at}-${end - 1}` }, signal: stop.signal });
      if (res.status === 404 || res.status === 401 || res.status === 403) throw Object.assign(new Error(`No voice at ${url} (${res.status})`), { final: true });
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      let skip = res.status === 206 ? 0 : at; // a server that sends the whole file
      const reader = res.body.getReader();
      while (at < end) {
        const { done, value } = await reader.read();
        if (done) break;
        let part = value;
        if (skip) {
          const cut = Math.min(skip, part.length);
          skip -= cut;
          part = part.subarray(cut);
        }
        if (part.length > end - at) part = part.subarray(0, end - at);
        if (!part.length) continue;
        take(part);
        at += part.length;
        tries = 0;
      }
      stop.abort();
      if (at < end) throw new Error("The download stopped early");
    } catch (e) {
      if (at >= end) return;
      if (e.final || ++tries >= TRIES) throw e;
      await wait(600 * 2 ** tries);
    }
  }
}

/** Weight norm: what is published as a length and a direction, as plain weights. */
function fold(length, direction) {
  const rows = length.length;
  const n = direction.length / rows;
  for (let r = 0; r < rows; r++) {
    let sum = 0;
    for (let i = r * n; i < (r + 1) * n; i++) sum += direction[i] * direction[i];
    const by = length[r] / Math.sqrt(sum);
    for (let i = r * n; i < (r + 1) * n; i++) direction[i] *= by;
  }
  return direction;
}

function flip(a, [rows, columns]) {
  const out = new Float32Array(a.length);
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) out[c * rows + r] = a[r * columns + c];
  return out;
}

/** Round halves to the even number, as numpy does. */
const round = (x) => { const r = Math.round(x); return r - x === 0.5 && r % 2 ? r - 1 : r; };

/** The voice as an ONNX model. `getMould` fetches a file of ours; onProgress gets 0 to 1. */
export async function pour(id, getMould, onProgress) {
  const mould = JSON.parse(new TextDecoder().decode(await getMould("mould.json")));
  const solid = await getMould("mould.bin");
  const model = new Uint8Array(mould.size);
  const view = new DataView(model.buffer);
  let from = 0, to = 0;
  for (const [start, size] of [...mould.holes, [mould.size, 0]]) {
    model.set(solid.subarray(from, from + start - to), to);
    from += start - to;
    to = start + size;
  }

  const url = PUBLISHED(id);
  const first = [];
  await stream(url, 0, 8, (b) => first.push(...b));
  const headSize = Number(new DataView(Uint8Array.from(first).buffer).getBigUint64(0, true));
  if (headSize > 1e6) throw new Error("Not a voice");
  const head = new Uint8Array(headSize);
  let got = 0;
  await stream(url, 8, 8 + headSize, (b) => { head.set(b, got); got += b.length; });
  const published = JSON.parse(new TextDecoder().decode(head));

  // the published name of a part: older and newer files write weight norm differently
  const other = (name) => name.endsWith("weight_g") ? name.replace(/weight_g$/, "parametrizations.weight.original0")
    : name.endsWith("weight_v") ? name.replace(/weight_v$/, "parametrizations.weight.original1") : name;
  const jobs = mould.fill.map((f) => ({ ...f, from: f.from.map((n) => (published[n] ? n : other(n))) }));
  const wanted = [...new Set(jobs.flatMap((j) => j.from))].map((name) => {
    const t = published[name];
    if (!t || t.dtype !== "F32") throw new Error(`This voice has no ${name}`);
    return { name, start: 8 + headSize + t.data_offsets[0], size: t.data_offsets[1] - t.data_offsets[0] };
  }).sort((a, b) => a.start - b.start);
  const total = wanted.reduce((n, w) => n + w.size, 0);

  const here = new Map();
  const finish = (name, bytes) => {
    here.set(name, new Float32Array(bytes.buffer));
    for (const j of jobs) {
      if (j.done || !j.from.includes(name) || !j.from.every((n) => here.has(n))) continue;
      j.done = true;
      let a = here.get(j.from.at(-1));
      if (j.from.length > 1) a = fold(here.get(j.from[0]), a);
      if (j.how === "exp") a = a.map((x) => Math.exp(-x));
      if (j.flip) a = flip(a, published[j.from.at(-1)].shape);
      if (j.zero === undefined) { model.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), j.at); continue; }
      let low = 0, high = 0;
      for (const x of a) { if (x < low) low = x; else if (x > high) high = x; }
      const scale = Math.fround((high - low) / 255) || 1;
      const zero = Math.max(0, Math.min(255, round(-low / scale)));
      view.setFloat32(j.scale, scale, true);
      model[j.zero] = zero;
      for (let i = 0; i < a.length; i++) model[j.at + i] = Math.max(0, Math.min(255, round(a[i] / scale) + zero));
      if (j.room) model.fill(zero, j.at + a.length, j.at + j.room);
    }
    for (const n of here.keys()) if (jobs.every((j) => j.done || !j.from.includes(n))) here.delete(n);
  };

  let loaded = 0;
  for (let k = 0; k < wanted.length; ) {
    let last = k;
    while (last + 1 < wanted.length && wanted[last + 1].start - (wanted[last].start + wanted[last].size) < GAP) last++;
    const parts = wanted.slice(k, last + 1);
    k = last + 1;
    let at = parts[0].start;
    let p = 0;
    let buffer = new Uint8Array(parts[0].size);
    await stream(url, at, parts.at(-1).start + parts.at(-1).size, (bytes) => {
      for (let i = 0; i < bytes.length && p < parts.length; ) {
        const inPart = at + i - parts[p].start;
        if (inPart < 0) { i += Math.min(-inPart, bytes.length - i); continue; }
        const n = Math.min(parts[p].size - inPart, bytes.length - i);
        buffer.set(bytes.subarray(i, i + n), inPart);
        i += n;
        loaded += n;
        if (inPart + n === parts[p].size) {
          finish(parts[p].name, buffer);
          if (++p < parts.length) buffer = new Uint8Array(parts[p].size);
        }
      }
      at += bytes.length;
      onProgress?.(loaded, total);
    });
  }
  if (!jobs.every((j) => j.done)) throw new Error("Part of the voice did not come");
  return model;
}
