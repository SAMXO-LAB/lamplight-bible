# Narrator voices

On-device text-to-speech for the chapter films, used when a browser has no voice of its own for the
language, or when its English voice makes no sound. `worker.mjs` runs them; `src/components/film/voice.ts` plays them.

- `v1/<code>.onnx`, `v1/<code>.json`: Meta's MMS text-to-speech models (`facebook/mms-tts-*`),
  licensed CC BY-NC 4.0, converted to ONNX and quantized by `scripts/build-voices.py`.
  The English one is the same model as already converted and quantized at `Xenova/mms-tts-eng`.
  The Urdu voice is the Devanagari one, to match the IRV Urdu text.
- `world/`: what the browser needs to make the voice of another language itself, about 460 of them
  (`scripts/build-voice-mould.py`, `scripts/build-world-voices.mjs`). `mould.bin` is a converted voice
  without its numbers. `pour.mjs` fetches a language's numbers from where Meta publishes them on Hugging
  Face (113 MB) and pours them in; the finished voice (37 MB) stays in the browser. `<voice>.json` has the
  letters the voice knows, and `letters.mjs` turns words into them. The site hosts none of these voices.
- `ort/`: ONNX Runtime Web 1.31.1 (MIT, © Microsoft), from the `onnxruntime-web` npm package.

To change a voice, build it into a new folder (`v2/`) and update `VERSION` in `worker.mjs`, because
the files are cached for a year.
