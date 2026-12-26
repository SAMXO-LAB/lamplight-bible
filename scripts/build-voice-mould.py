"""
Build public/voices/world/mould.bin and mould.json, which let a browser make a narrator voice itself.

Meta's MMS voices all have the same shape and differ only in their numbers. So instead of keeping a
converted copy of every language (37 MB each), the browser fetches a voice's published numbers and pours
them into this mould: an already converted voice (public/voices/v1/te.onnx) without its numbers, and a
list of what goes where. public/voices/pour.mjs does the pouring, the same way as scripts/build-voices.py:
weight norm folded, weights as 8-bit integers.

    python3 -m venv /tmp/mould && /tmp/mould/bin/pip install onnx numpy safetensors
    curl -L -o /tmp/tel.safetensors https://huggingface.co/facebook/mms-tts-tel/resolve/main/model.safetensors
    /tmp/mould/bin/python scripts/build-voice-mould.py /tmp/tel.safetensors
"""
import json, os, sys

import numpy as np
import onnx
from onnx import numpy_helper as nh
from safetensors.numpy import load_file

PUBLIC = os.path.join(os.path.dirname(__file__), "..", "public", "voices")
LETTERS = 256  # room for the largest alphabet (178)
EMBED = "text_encoder.embed_tokens.weight"


def fold(tensors):
    """name -> (weight, the published tensors it is made of); weight norm is g * v / |v|"""
    out = {}
    for k, v in tensors.items():
        if k.startswith("posterior_encoder") or k.endswith(("weight_g", "original0")):
            continue
        if k.endswith("weight_v"):
            g = k[:-1] + "g"
        elif k.endswith("original1"):
            g = k[:-1] + "0"
        else:
            out[k] = (v, [k])
            continue
        norm = np.sqrt((v ** 2).sum(tuple(range(1, v.ndim)), keepdims=True))
        out[k] = (v * (tensors[g] / norm), [g, k])
    return out


def main(published: str) -> None:
    model = onnx.load(os.path.join(PUBLIC, "v1", "te.onnx"))
    other = {i.name: nh.to_array(i) for i in onnx.load(os.path.join(PUBLIC, "v1", "hi.onnx")).graph.initializer}
    init = {i.name: i for i in model.graph.initializer}
    values = {n: nh.to_array(i) for n, i in init.items()}
    weights = fold(load_file(published))
    changing = [n for n, a in values.items() if a.shape != other[n].shape or not np.array_equal(a, other[n])]

    by_size = {}
    for name, (w, parts) in weights.items():
        by_size.setdefault(w.size, []).append((w, False, parts))
        if w.ndim == 2:
            by_size[w.size].append((w.T, True, parts))

    parts_of = {}
    for n in changing:
        if n.endswith(("_scale", "_zero_point")):
            continue
        a = values[n]
        quantized = n.endswith("_quantized")
        if quantized:
            scale, zero = values[n[:-10] + "_scale"], values[n[:-10] + "_zero_point"]
            a, tolerance = (a.astype(np.float32) - float(zero)) * float(scale), float(scale) * 0.75
        else:
            tolerance = 1e-4
        found = [(np.abs(w.reshape(a.shape) - a).max(), flipped, parts, "") for w, flipped, parts in by_size.get(a.size, [])]
        found += [(np.abs(np.exp(-w).reshape(a.shape) - a).max(), flipped, parts, "exp") for w, flipped, parts in by_size.get(a.size, []) if parts[-1].endswith("log_scale")]
        error, flipped, parts, how = min(found, key=lambda f: f[0])
        assert error <= tolerance, f"{n}: nothing published matches it ({error})"
        parts_of[n] = (quantized, flipped, parts, how)
    covered = set(parts_of) | {n[:-10] + s for n in parts_of if n.endswith("_quantized") for s in ("_scale", "_zero_point")}
    assert covered >= set(changing), set(changing) - covered
    changing = sorted(covered)  # a zero point can be the same in both by chance

    # Put recognizable bytes where numbers go, write the model, and see where they ended up.
    rng = np.random.default_rng(1)
    marks = {}
    for n in changing:
        a = values[n]
        shape = (LETTERS, a.shape[1]) if n == EMBED + "_quantized" else a.shape
        size = int(np.prod(shape)) * a.itemsize
        # scales and zero points are too small to find by themselves: they are written with a long mark, then cut
        marks[n] = rng.bytes(max(size, 1))
        fresh = onnx.TensorProto(name=n, data_type=init[n].data_type, dims=shape, raw_data=marks[n])
        init[n].CopyFrom(fresh)
    data = model.SerializeToString()
    holes, at = {}, 0
    for i in model.graph.initializer:  # in the order they are written
        if i.name not in marks:
            continue
        mark, name = marks[i.name], i.name.encode()
        if len(mark) >= 16:
            at = data.index(mark, at)
        else:  # field 8 (name), then field 9 (raw_data): find it by the name written just before it
            head = b"\x42" + bytes([len(name) & 0x7F | (0x80 if len(name) > 127 else 0)]) + (bytes([len(name) >> 7]) if len(name) > 127 else b"") + name + b"\x4a" + bytes([len(mark)]) + mark
            at = data.index(head, at) + len(head) - len(mark)
        assert data[at:at + len(mark)] == mark
        holes[i.name] = (at, len(mark))
        at += len(mark)

    solid, last = bytearray(), 0
    cuts = sorted(holes.values())
    for start, size in cuts:
        solid += data[last:start]
        last = start + size
    solid += data[last:]
    fill = []
    for n, (quantized, flipped, parts, how) in parts_of.items():
        f = {"from": parts, "at": holes[n][0]}
        if flipped: f["flip"] = 1
        if how: f["how"] = how
        if quantized: f["scale"], f["zero"] = holes[n[:-10] + "_scale"][0], holes[n[:-10] + "_zero_point"][0]
        if n == EMBED + "_quantized": f["room"] = holes[n][1]
        fill.append(f)
    os.makedirs(os.path.join(PUBLIC, "world"), exist_ok=True)
    open(os.path.join(PUBLIC, "world", "mould.bin"), "wb").write(solid)
    json.dump({"size": len(data), "holes": cuts, "fill": fill}, open(os.path.join(PUBLIC, "world", "mould.json"), "w"), separators=(",", ":"))
    print(f"{len(fill)} weights, voice {len(data) / 1e6:.1f} MB, mould {len(solid) / 1e6:.2f} MB")


main(sys.argv[1])
