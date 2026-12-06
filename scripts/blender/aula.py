"""
Cangkang Aula (petak r6, replika paviliun acara) dengan cahaya Cycles
yang dipanggang: lantai galeri ubin besar dengan nat tipis, tiga dinding
krem (tebal 0,12, atas terbuka seperti paviliun) dengan plint dan tutup
dinding. Lima lampu sorot di dinding belakang, cahaya isi dari depan
atas dan langit-langit terbuka, semuanya dipanggang (difus langsung +
pantulan), jadi kerucut cahaya, pantulan hangat dan bayangan sudut ada di
tekstur.

Tulisan, sticky notes, sertifikat, meja, maskot dan bunga tetap di kode
(pages/TamanAula.jsx) dan tetap disinari lampu real-time; cangkang ini
unlit (meshBasicMaterial).

Koordinat = ruangan three.js (lebar X ±6, dalam Z -5..+5, tinggi 0..6).
Blender: x = X, y = -Z, z = Y.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/aula.py -- \
      [--out public/models] [--res 2048] [--samples 384] [--exposure <x>] [--occluders 1] [--preview <folder>]

Lampu: aula_lights.py (sama dengan aula_isi.py). --occluders 1 memakai
aula-isi.glb sebagai penghalang supaya isi ruangan ikut berbayang.
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relief import add_relief  # noqa: E402
from town_kit import (  # noqa: E402
    arg, bake_image, bake_material, blur, box, clear_scene, export_glb, lin_to_srgb, make_mat, pixels_of,
    render_previews, save_webp, setup_cycles, srgb_to_lin, to_object, tris, unwrap, deselect_all,
)
from aula_lights import add_lights, tone  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 384))
PREVIEW = arg("--preview", "")
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

W, D, H, TH = 12.0, 10.0, 6.0, 0.12
FW, FD = 18.0, 16.0


def T(x, y, z):
    return Vector((x, -z, y))


MATS = [
    make_mat("Wall", "#f5efe6"), make_mat("WallCap", "#e6ddd0"), make_mat("Skirt", "#6e6862"),
    make_mat("Tile", "#9aa0a8"), make_mat("TileAlt", "#959ba3"), make_mat("Grout", "#7a7f86"),
]
M = {m.name: i for i, m in enumerate(MATS)}
bm = bmesh.new()


def b3(c, s, mat):
    return box(bm, T(*c), (s[0], s[2], s[1]), M[mat])


# Floor: 1 m tiles with 6 mm grout, slightly alternating tone.
b3((0, -0.03, 0), (FW, 0.04, FD), "Grout")
n_x, n_z = int(FW), int(FD)
for i in range(n_x):
    for j in range(n_z):
        x = -FW / 2 + i + 0.5
        z = -FD / 2 + j + 0.5
        b3((x, -0.0035, z), (0.994, 0.007, 0.994), "Tile" if (i * 7 + j * 3) % 5 else "TileAlt")

# Walls (back at z = -5, sides at x = +-6), open front and top.
b3((0, H / 2, -D / 2), (W + TH, H, TH), "Wall")
for s in (-1, 1):
    b3((s * W / 2, H / 2, 0), (TH, H, D), "Wall")
# Wall caps (tops are seen from the camera through the open roof).
b3((0, H + 0.015, -D / 2), (W + TH + 0.04, 0.03, TH + 0.04), "WallCap")
for s in (-1, 1):
    b3((s * W / 2, H + 0.015, 0.02), (TH + 0.04, 0.03, D + 0.04), "WallCap")
# Skirting on the inner faces.
b3((0, 0.05, -D / 2 + TH / 2 + 0.008), (W - TH, 0.1, 0.016), "Skirt")
for s in (-1, 1):
    b3((s * (W / 2 - TH / 2 - 0.008), 0.05, 0.0), (0.016, 0.1, D - TH), "Skirt")

ob = to_object(bm, "Body", MATS)
print("@@STATS@@", tris(ob), "tris")

# --------------------------------------------------------------------------
# Lights (as TamanAula.jsx: five spots at the back wall, fill from the front top)
# --------------------------------------------------------------------------
LIGHTS = add_lights(scene)
# Optional occluders: the room contents (aula_isi.py), so the table, mascot and
# flowers cast their shadows into the floor and wall bake.
if arg("--occluders", ""):
    _occ = make_mat("Occluder", "#9a8a78", 1.0)
    bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, "aula-isi.glb"))
    for o in bpy.context.selected_objects:
        if o.type == "MESH":
            o.data.materials.clear()
            o.data.materials.append(_occ)
            LIGHTS.append(o)
    deselect_all()

unwrap(ob, angle=60, margin=0.002)
cyc = setup_cycles(margin=6)
cyc.max_bounces = 6
cyc.diffuse_bounces = 4
img_light = bpy.data.images.new("light", RES, RES, alpha=False, float_buffer=True)
add_relief(MATS)  # grain, pores and weave catch the baked light (relief.py)
bake_image(ob, MATS, img_light, "DIFFUSE", SAMPLES, pass_filter={"DIRECT", "INDIRECT"})
img_col = bpy.data.images.new("col", RES, RES, alpha=False, float_buffer=True)
bake_image(ob, MATS, img_col, "DIFFUSE", 1, pass_filter={"COLOR"})

col = pixels_of(img_col)[..., :3]
light = blur(pixels_of(img_light)[..., :3], max(1, RES // 1024))
radiance = col * light
lum = radiance.mean(axis=2)
used = lum[lum > 1e-4]
EXPOSURE = float(arg("--exposure", 0)) or 0.32 / max(1e-4, float(np.percentile(used, 75)))
print("@@EXPOSURE@@", EXPOSURE)
srgb = lin_to_srgb(tone(radiance, EXPOSURE))
out_img = save_webp(srgb, os.path.join(OUT, "aula.webp"), 82)
bake_material(ob, out_img)
for o in LIGHTS:
    bpy.data.objects.remove(o, do_unlink=True)

if PREVIEW:
    m = ob.data.materials[0]
    nt = m.node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(tex.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    scene.view_settings.view_transform = "Standard"
    shots = {"front": ((0, 4.5, 12), (0, 3, 0), 42 * 0.9), "corner": ((3.5, 1.6, 2.0), (-4.5, 1.5, -4.5), 30)}
    render_previews(PREVIEW, "aula", {k: (tuple(T(*a)), tuple(T(*b)), f) for k, (a, b, f) in shots.items()},
                    sun=False, world=(0.12, 0.1, 0.09))
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

export_glb({"Body"}, os.path.join(OUT, "aula.glb"))
