# Narrator voices

On-device text-to-speech for the chapter films in the Indian languages, used when a browser has no
voice of its own for the language. `worker.mjs` runs them; `src/components/film/voice.ts` plays them.

- `v1/<code>.onnx`, `v1/<code>.json`: Meta's MMS text-to-speech models (`facebook/mms-tts-*`),
  licensed CC BY-NC 4.0, converted to ONNX and quantized by `scripts/build-voices.py`.
  The Urdu voice is the Devanagari one, to match the IRV Urdu text.
- `ort/`: ONNX Runtime Web 1.31.1 (MIT, © Microsoft), from the `onnxruntime-web` npm package.

To change a voice, build it into a new folder (`v2/`) and update `VERSION` in `worker.mjs`, because
the files are cached for a year.
