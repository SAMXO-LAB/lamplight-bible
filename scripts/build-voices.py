"""
Build the on-device narrator voices in public/voices/v1/ from Meta's MMS text-to-speech models.

For each language: export facebook/mms-tts-<lang> to ONNX, fold its weight-norm constants, quantize the
weights to 8 bits (about 37 MB), and write <code>.json with the model's characters. public/voices/worker.mjs
reads them in the browser with ONNX Runtime Web; the browser files in public/voices/ort/ come from the
onnxruntime-web npm package (dist/ort.wasm.min.mjs, ort-wasm-simd-threaded.mjs and .wasm).

The MMS models are licensed CC BY-NC 4.0 (non-commercial use, with credit).

    python3 -m venv /tmp/ttsenv
    /tmp/ttsenv/bin/pip install torch transformers optimum optimum-onnx onnx onnxruntime
    /tmp/ttsenv/bin/python scripts/build-voices.py [codes...]
"""
import json, os, shutil, sys, tempfile

import torch

if not hasattr(torch.jit, "script"):  # newer torch dropped it; the VITS code only uses it as a decorator
    torch.jit.script = lambda f=None, *a, **k: f

import onnxruntime as ort
from onnxruntime.quantization import QuantType, quantize_dynamic
from optimum.exporters.onnx import main_export

MODELS = {
    "en": "eng",  # the published one is the same model as converted at huggingface.co/Xenova/mms-tts-eng
    "te": "tel", "hi": "hin", "ml": "mal", "ta": "tam", "kn": "kan", "mr": "mar", "gu": "guj",
    "bn": "ben", "or": "ory", "pa": "pan", "as": "asm",
    "ur": "urd-script_devanagari",  # the IRV Urdu text is in Devanagari
}
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "voices", "v1")


def build(code: str, work: str) -> None:
    raw = os.path.join(work, code)
    try:
        main_export(f"facebook/mms-tts-{MODELS[code]}", output=raw, task="text-to-audio")
    except Exception as e:  # VITS is random, so the exporter's output check can fail; the model is still written
        print(f"{code}: export check: {str(e).splitlines()[0]}")
    so = ort.SessionOptions()
    so.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
    so.optimized_model_filepath = os.path.join(raw, "folded.onnx")
    ort.InferenceSession(os.path.join(raw, "model.onnx"), so, providers=["CPUExecutionProvider"])
    quantize_dynamic(so.optimized_model_filepath, os.path.join(OUT, f"{code}.onnx"), weight_type=QuantType.QUInt8)

    vocab = json.load(open(os.path.join(raw, "vocab.json")))
    tok = json.load(open(os.path.join(raw, "tokenizer_config.json")))
    config = json.load(open(os.path.join(raw, "config.json")))
    meta = {
        "rate": config.get("sampling_rate", 16000),
        "pad": vocab[tok["pad_token"]],
        "blank": tok.get("add_blank", True),
        "lower": tok.get("normalize", True),
        "vocab": vocab,
    }
    assert not tok.get("is_uroman"), f"{code} needs romanizing, which the browser voice doesn't do"
    with open(os.path.join(OUT, f"{code}.json"), "w") as f:
        json.dump(meta, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{code}: {os.path.getsize(os.path.join(OUT, f'{code}.onnx')) / 1e6:.1f} MB")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as work:
        for code in sys.argv[1:] or MODELS:
            build(code, work)
            shutil.rmtree(os.path.join(work, code), ignore_errors=True)
