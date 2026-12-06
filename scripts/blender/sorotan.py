"""
Cangkang Panggung Sorotan (petak r5, keadaan pulih) dengan cahaya Cycles
yang dipanggang: lantai papan kayu (papan 25 cm, ujung berselang),
dinding U plester krem dengan lambris kayu gelap berpanel, garis merah,
plint, lis mahkota emas, dan balok langit-langit bersilang (galeri
semi-terbuka, langit malam di atas).

Cahaya: langit hangat (pengganti ambient 0,7 halaman), dua cahaya
terarah seperti SceneLights, andon di dinding samping, bonbori di
tengah, lampu rel yang menyorot ke panggung. Semua dipanggang (difus
langsung + pantulan), ditampilkan unlit; panggung, kursi, poster, lentera
dan lainnya tetap di kode (pages/TamanPanggungSorotan.jsx).

Koordinat = ruangan three.js (X ±7, dinding belakang z = -5, sisi dari
z -5 ke 4, tinggi 5,5). Blender: x = X, y = -Z, z = Y.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/sorotan.py -- \
      [--out public/models] [--res 2048] [--samples 384] [--preview <folder>]
"""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relief import add_relief  # noqa: E402
from town_kit import (  # noqa: E402
    arg, bake_image, bake_material, blur, box, clear_scene, export_glb, lin_to_srgb, make_mat, pixels_of,
    render_previews, save_webp, setup_cycles, srgb_to_lin, to_object, tris, unwrap,
)
from sorotan_lights import add_lights, tone  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 384))
PREVIEW = arg("--preview", "")
os.makedirs(OUT, exist_ok=True)
rng = random.Random(505)
scene = clear_scene()

GW, WALL_H, BACK_Z, SIDE_X = 14.0, 5.5, -5.0, 7.0
SIDE_Z0, SIDE_Z1 = -5.0, 4.0
FW, FD = 20.0, 16.0
FLOOR_Y = -0.04


def T(x, y, z):
    return Vector((x, -z, y))


MATS = [
    make_mat("Plaster", "#e4cfa8"), make_mat("Board", "#a87848"), make_mat("BoardAlt", "#9a6c40"),
    make_mat("BoardLight", "#b48452"), make_mat("Gap", "#5a3a20"), make_mat("WoodDark", "#3a2418"),
    make_mat("WoodMid", "#5a3a20"), make_mat("Red", "#8a1818"), make_mat("Gold", "#d4a848", 0.5, 0.5),
    make_mat("Beam", "#5a3a20"),
]
M = {m.name: i for i, m in enumerate(MATS)}
bm = bmesh.new()


def b3(c, s, mat):
    return box(bm, T(*c), (s[0], s[2], s[1]), M[mat])


# --------------------------------------------------------------------------
def floor():
    b3((0, FLOOR_Y - 0.03, 0), (FW, 0.04, FD), "Gap")
    pw = 0.25
    for i in range(int(FW / pw)):
        x = -FW / 2 + pw * (i + 0.5)
        z = -FD / 2 - rng.uniform(0, 2.0)
        while z < FD / 2:
            L = rng.uniform(1.8, 3.4)
            z0, z1 = max(z, -FD / 2), min(z + L, FD / 2)
            if z1 - z0 > 0.05:
                b3((x, FLOOR_Y - 0.008, (z0 + z1) / 2), (pw - 0.008, 0.016, z1 - z0 - 0.008),
                   rng.choice(["Board", "Board", "BoardAlt", "BoardLight"]))
            z += L


def run(p0, p1, n, y0, y1, proud, mat, inset=0.0):
    """Strip on an inner wall from p0 to p1 (x, z), inward normal n (x, z)."""
    L = math.hypot(p1[0] - p0[0], p1[1] - p0[1]) - 2 * inset
    t = ((p1[0] - p0[0]), (p1[1] - p0[1]))
    tl = math.hypot(*t)
    t = (t[0] / tl, t[1] / tl)
    cx = (p0[0] + p1[0]) / 2 + n[0] * proud / 2
    cz = (p0[1] + p1[1]) / 2 + n[1] * proud / 2
    sx = L if abs(t[0]) > 0.5 else proud
    sz = L if abs(t[1]) > 0.5 else proud
    b3((cx, (y0 + y1) / 2, cz), (sx, y1 - y0, sz), mat)


def walls():
    th = 0.25
    b3((0, WALL_H / 2, BACK_Z), (GW + th, WALL_H, th), "Plaster")
    for s in (-1, 1):
        b3((s * SIDE_X, WALL_H / 2, (SIDE_Z0 + SIDE_Z1) / 2), (th, WALL_H, SIDE_Z1 - SIDE_Z0), "Plaster")
        # Wall end caps facing the audience (a timber post finishes each wall end).
        b3((s * SIDE_X, WALL_H / 2, SIDE_Z1 + 0.02), (th + 0.08, WALL_H, 0.12), "WoodDark")
    xi, zi = SIDE_X - th / 2, BACK_Z + th / 2
    faces = [((-xi, zi), (xi, zi), (0, 1)), ((-xi, zi), (-xi, SIDE_Z1), (1, 0)), ((xi, zi), (xi, SIDE_Z1), (-1, 0))]
    for (p0, p1, n) in faces:
        run(p0, p1, n, 0.0, 0.66, 0.02, "WoodMid")                  # wainscot backing
        run(p0, p1, n, 0.0, 0.22, 0.04, "WoodDark")                 # baseboard
        run(p0, p1, n, 0.66, 0.74, 0.045, "Red")                    # red accent strip
        run(p0, p1, n, 0.74, 0.77, 0.03, "WoodDark")
        run(p0, p1, n, WALL_H - 0.24, WALL_H - 0.06, 0.05, "Gold")  # crown
        run(p0, p1, n, WALL_H - 0.3, WALL_H - 0.24, 0.035, "WoodDark")
        # Raised panels in the wainscot.
        L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        t = ((p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L)
        k = max(1, int(L / 0.9))
        pw = L / k
        for j in range(k):
            a = (p0[0] + t[0] * (j * pw + 0.08), p0[1] + t[1] * (j * pw + 0.08))
            b = (p0[0] + t[0] * ((j + 1) * pw - 0.08), p0[1] + t[1] * ((j + 1) * pw - 0.08))
            run(a, b, n, 0.28, 0.6, 0.035, "WoodDark")
            a2 = (a[0] + t[0] * 0.04, a[1] + t[1] * 0.04)
            b2 = (b[0] - t[0] * 0.04, b[1] - t[1] * 0.04)
            run(a2, b2, n, 0.32, 0.56, 0.04, "WoodMid")
    # Pilasters between the poster slots (z -2.5, 0, 2.5) and clear of the andon (z -2.5, 2).
    for z in (-3.75, -1.25, 1.25, 3.25):
        for s in (-1, 1):
            b3((s * (xi - 0.03), (0.77 + WALL_H - 0.3) / 2, z), (0.06, WALL_H - 0.3 - 0.77, 0.22), "WoodMid")
    for x in (-6.0, -3.6, 3.6, 6.0):
        b3((x, (0.77 + WALL_H - 0.3) / 2, zi + 0.03), (0.22, WALL_H - 0.3 - 0.77, 0.06), "WoodMid")


def beams():
    y = 5.1
    for z in (-2.5, 0.0, 2.5):
        b3((0, y, z), (GW - 1, 0.18, 0.16), "Beam")
        for s in (-1, 1):
            b3((s * (GW / 2 - 0.62), y - 0.2, z), (0.22, 0.22, 0.14), "WoodDark")      # corbels
    for x in (-5.0, -1.5, 1.5, 5.0):
        b3((x, y, 0), (0.16, 0.18, 5.5), "Beam")
        for z in (-2.5, 0.0, 2.5):
            b3((x, y - 0.1, z), (0.2, 0.03, 0.2), "WoodDark")                           # joint plates


floor()
walls()
beams()
ob = to_object(bm, "Body", MATS)
print("@@STATS@@", tris(ob), "tris")


LIGHTS = add_lights(scene)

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
lgt = blur(pixels_of(img_light)[..., :3], max(1, RES // 1024))
radiance = col * lgt
lum = radiance.mean(axis=2)
used = lum[lum > 1e-4]
EXPOSURE = float(arg("--exposure", 0)) or 0.3 / max(1e-4, float(np.percentile(used, 75)))
print("@@EXPOSURE@@", EXPOSURE)
srgb = lin_to_srgb(tone(radiance, EXPOSURE))
out_img = save_webp(srgb, os.path.join(OUT, "sorotan.webp"), 82)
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
    shots = {"front": ((0, 4, 10), (0, 2.5, -1.5), 40), "side": ((4.5, 1.6, 2.5), (-7, 1.4, -2.0), 30)}
    render_previews(PREVIEW, "sorotan", {k: (tuple(T(*a)), tuple(T(*b)), f) for k, (a, b, f) in shots.items()},
                    sun=False, world=(0.05, 0.03, 0.02))
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

export_glb({"Body"}, os.path.join(OUT, "sorotan.glb"))
