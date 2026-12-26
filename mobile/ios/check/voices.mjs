/* Tries, one by one, what a narrator voice needs inside a worker (public/voices/worker.mjs). page.js starts it. */
const FROM = new URL(self.location.href).searchParams.get("from");
const part = async (name, work) => {
  const began = Date.now();
  const late = new Promise((_, no) => setTimeout(() => no(new Error("no answer in 20 s")), 20000));
  try { self.postMessage({ good: true, text: `${name} · ${await Promise.race([work(), late])}, ${Date.now() - began} ms` }); }
  catch (e) { self.postMessage({ good: false, text: `${name} · ${e}` }); }
};
const size = async (res) => `${res.status}, ${(await res.arrayBuffer()).byteLength} bytes`;

await part("opens what is kept", async () => typeof (await caches.open("check")));
await part("keeps something", async () => { await (await caches.open("check")).put("https://www.biblecomet.com/check", new Response("yes")); return "kept"; });
await part("reads a file of the app", async () => size(await fetch("/voices/world/yor.json")));
await part("reads a file of the website", async () => size(await fetch(`${FROM}/voices/v1/te.json`)));
await part("downloads a voice", async () => size(await fetch(`${FROM}/voices/v1/te.onnx`)));
await part("reads the engine", async () => size(await fetch("/voices/ort/ort-wasm-simd-threaded.wasm")));
await part("loads the engine's script", async () => Object.keys(await import("/voices/ort/ort.wasm.min.mjs")).length);
await part("starts the engine's script", async () => Object.keys(await import("/voices/ort/ort-wasm-simd-threaded.mjs")).length);
self.postMessage("done");
