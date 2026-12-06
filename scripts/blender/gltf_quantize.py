"""
Kuantisasi GLB dengan KHR_mesh_quantization (ditimpa di tempat).

Kenapa: CSP situs (vercel.json) tidak mengizinkan wasm maupun skrip
dari luar, jadi Draco dan meshopt tidak bisa dipakai. KHR_mesh_quantization
didukung langsung oleh GLTFLoader three tanpa dekoder apa pun:
  POSITION   SHORT ternormalisasi (stride 8), dikembalikan lewat
             translation + skala seragam pada node
  NORMAL     BYTE ternormalisasi (stride 4)
  TEXCOORD_0 UNSIGNED_SHORT ternormalisasi (UV harus di 0..1)
  COLOR_n    UNSIGNED_BYTE ternormalisasi RGBA (linear, glTF inti)
Indeks dan atribut lain disalin apa adanya. Ukuran per verteks
32 → 16 byte.

Butuh numpy (ada di Python bawaan Blender):
  blender -b --factory-startup --python-exit-code 1 --python-expr \
    "import sys; sys.path.insert(0, 'scripts/blender'); import gltf_quantize as q; q.quantize_glb('x.glb')"
"""
import json
import struct

import numpy as np

COMP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NCOMP = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def _read_glb(path):
    data = open(path, "rb").read()
    magic, _ver, length = struct.unpack_from("<III", data, 0)
    if magic != 0x46546C67:
        raise ValueError("bukan GLB")
    off, doc, binchunk = 12, None, b""
    while off < length:
        clen, ctype = struct.unpack_from("<II", data, off)
        chunk = data[off + 8: off + 8 + clen]
        if ctype == 0x4E4F534A:
            doc = json.loads(chunk)
        elif ctype == 0x004E4942:
            binchunk = chunk
        off += 8 + clen
    return doc, binchunk


def _write_glb(path, doc, binchunk):
    js = json.dumps(doc, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    binchunk = bytes(binchunk) + b"\0" * (-len(binchunk) % 4)
    total = 12 + 8 + len(js) + 8 + len(binchunk)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A))
        f.write(js)
        f.write(struct.pack("<II", len(binchunk), 0x004E4942))
        f.write(binchunk)


def quantize_glb(path, out=None):
    doc, src = _read_glb(path)
    accs, views = doc["accessors"], doc["bufferViews"]

    def read(i):
        a = accs[i]
        bv = views[a["bufferView"]]
        n = NCOMP[a["type"]]
        dt = np.dtype(COMP[a["componentType"]])
        stride = bv.get("byteStride")
        if stride and stride != dt.itemsize * n:
            raise ValueError("atribut berselang tidak didukung")
        start = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.frombuffer(src, dtype=dt, count=a["count"] * n, offset=start).reshape(a["count"], n).copy()

    new_bin = bytearray()
    new_views, new_accs = [], []

    def add_view(raw, stride=None, target=None):
        new_bin.extend(b"\0" * (-len(new_bin) % 4))
        bv = {"buffer": 0, "byteOffset": len(new_bin), "byteLength": len(raw)}
        if stride:
            bv["byteStride"] = stride
        if target:
            bv["target"] = target
        new_bin.extend(raw)
        new_views.append(bv)
        return len(new_views) - 1

    def add_acc(view, ctype, count, typ, normalized=False, mn=None, mx=None):
        a = {"bufferView": view, "componentType": ctype, "count": int(count), "type": typ}
        if normalized:
            a["normalized"] = True
        if mn is not None:
            a["min"], a["max"] = mn, mx
        new_accs.append(a)
        return len(new_accs) - 1

    def copy_acc(i, target=None):
        a = dict(accs[i])
        arr = read(i)
        view = add_view(arr.tobytes(), target=target)
        a["bufferView"] = view
        a.pop("byteOffset", None)
        new_accs.append(a)
        return len(new_accs) - 1

    stats = {}
    for mi, mesh in enumerate(doc["meshes"]):
        nodes = [n for n in doc["nodes"] if n.get("mesh") == mi]
        for n in nodes:
            if any(k in n for k in ("translation", "rotation", "scale", "matrix")):
                raise ValueError(f"node {n.get('name')} sudah punya transformasi")
        allpos = np.concatenate([read(p["attributes"]["POSITION"]) for p in mesh["primitives"]])
        lo, hi = allpos.min(0), allpos.max(0)
        center = (lo + hi) / 2
        half = float(max((hi - lo).max() / 2, 1e-6))
        for p in mesh["primitives"]:
            attrs = {}
            for name, ai in p["attributes"].items():
                arr = read(ai)
                if name == "POSITION":
                    q = np.clip(np.round((arr - center) / half * 32767), -32767, 32767).astype(np.int16)
                    pad = np.zeros((len(q), 4), np.int16)
                    pad[:, :3] = q
                    v = add_view(pad.tobytes(), stride=8, target=34962)
                    attrs[name] = add_acc(v, 5122, len(q), "VEC3", True, q.min(0).tolist(), q.max(0).tolist())
                elif name == "NORMAL":
                    nn = arr / np.maximum(np.linalg.norm(arr, axis=1, keepdims=True), 1e-9)
                    q = np.clip(np.round(nn * 127), -127, 127).astype(np.int8)
                    pad = np.zeros((len(q), 4), np.int8)
                    pad[:, :3] = q
                    v = add_view(pad.tobytes(), stride=4, target=34962)
                    attrs[name] = add_acc(v, 5120, len(q), "VEC3", True)
                elif name.startswith("TEXCOORD") and arr.min() >= -1e-4 and arr.max() <= 1 + 1e-4:
                    q = np.clip(np.round(arr * 65535), 0, 65535).astype(np.uint16)
                    v = add_view(q.tobytes(), target=34962)
                    attrs[name] = add_acc(v, 5123, len(q), "VEC2", True)
                elif name.startswith("COLOR"):
                    c = arr if arr.shape[1] == 4 else np.concatenate([arr, np.ones((len(arr), 1), arr.dtype)], 1)
                    if c.dtype == np.float32:
                        c = np.round(np.clip(c, 0, 1) * 255)
                    elif c.dtype == np.uint16:
                        c = np.round(c / 257)
                    q = c.astype(np.uint8)
                    v = add_view(q.tobytes(), stride=4, target=34962)
                    attrs[name] = add_acc(v, 5121, len(q), "VEC4", True)
                else:
                    attrs[name] = copy_acc(ai, target=34962)
            p["attributes"] = attrs
            if "indices" in p:
                p["indices"] = copy_acc(p["indices"], target=34963)
        for n in nodes:
            n["translation"] = [float(x) for x in center]
            n["scale"] = [half, half, half]
        stats[mesh.get("name", mi)] = len(allpos)

    doc["accessors"], doc["bufferViews"] = new_accs, new_views
    doc["buffers"] = [{"byteLength": len(new_bin)}]
    for key in ("extensionsUsed", "extensionsRequired"):
        doc[key] = sorted(set(doc.get(key, [])) | {"KHR_mesh_quantization"})
    _write_glb(out or path, doc, new_bin)
    return stats
