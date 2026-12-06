"""
Gerbang Peta (pintu masuk kota), versi Blender: gerbang kayu gaya myōjin
yang sudah tua: dasar batu kamebara, tiang kayu meruncing dengan sabuk
nemaki, nuki dengan pasak kusabi, gakuzuka dengan papan bunga aprikot
(Prunus armeniaca: nama Armeniaca, tanpa tulisan), shimaki dan kasagi
melengkung dengan tutup tembaga, pijakan batu di bawahnya.

Satuan = satuan grup PetaGerbang (sebelum skala 0,4): tiang di x ±2,2,
puncak kasagi ~5. Tirai kain tetap di kode (bergoyang). Koordinat
three.js (x, y, z) -> Blender (x, -z, y).

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gerbang.py -- \
      [--out public/models] [--res 1024] [--samples 96] [--preview <folder>]
"""
import math
import os
import random
import sys

import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import (  # noqa: E402
    TAU, arg, bake_material, bake_outdoor, box, clear_scene, export_glb, face, lathe, make_mat,
    render_previews, save_webp, seg_box, setup_cycles, to_object, tris, unwrap,
)

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 1024))
SAMPLES = int(arg("--samples", 96))
PREVIEW = arg("--preview", "")
os.makedirs(OUT, exist_ok=True)
rng = random.Random(808)
scene = clear_scene()

MATS = [
    make_mat("Wood", "#6e3e2a"), make_mat("WoodDark", "#3a2a22"), make_mat("Lacquer", "#2a221e"),
    make_mat("Stone", "#8a8274"), make_mat("StoneAlt", "#757062"), make_mat("Copper", "#8c6a3c", 0.5, 0.6),
    make_mat("Plaque", "#33261e"), make_mat("Gold", "#c8a04a", 0.4, 0.7), make_mat("Petal", "#e8c8b8"),
    make_mat("Rope", "#b89a62"), make_mat("Paper", "#ece4d2"),
]
M = {m.name: i for i, m in enumerate(MATS)}
KINDS = {"Wood": "wood_v", "WoodDark": "wood_h", "Lacquer": "wood_h", "Stone": "stone", "StoneAlt": "stone",
         "Copper": "metal", "Plaque": "wood_h", "Rope": "wood_h"}
bm = bmesh.new()


def T(x, y, z):
    return Vector((x, -z, y))


def b3(c, s, mat, rot_y=0.0):
    return box(bm, T(*c), (s[0], s[2], s[1]), M[mat], rot_z=rot_y)


PX = 2.2          # pillar centre x
Y_NUKI = 3.4
Y_SHIMAKI = 4.42
Y_KASAGI = 4.72


# --------------------------------------------------------------------------
def ground():
    # Stepping stones through the gate (flat, walkable) and a gravel bed edge.
    z = -1.6
    while z < 1.7:
        w = rng.uniform(0.7, 1.0)
        d = rng.uniform(0.45, 0.6)
        lathe(bm, [(0.001, 0.0), (w / 2, 0.0), (w / 2 * 0.96, 0.05), (w / 2 * 0.8, 0.075), (0.001, 0.08)],
              T(rng.uniform(-0.12, 0.12), -0.02, z), M[rng.choice(["Stone", "StoneAlt"])], segs=9)
        z += d + 0.12
    for s in (-1, 1):
        # Plinth slab under each pillar.
        b3((s * PX, 0.05, 0), (1.15, 0.1, 1.15), "StoneAlt")


def kamebara(x):
    lathe(bm, [(0.001, 0.1), (0.5, 0.1), (0.5, 0.16), (0.46, 0.22), (0.38, 0.36), (0.31, 0.46), (0.001, 0.46)],
          T(x, 0, 0), M["Stone"], segs=20, smooth=True)


def pillar(x):
    lean = -math.copysign(0.035, x)              # slight inward lean (uchikorobi)
    base = Vector(T(x, 0.45, 0))
    top = Vector(T(x + lean, Y_SHIMAKI - 0.12, 0))
    axis = (top - base)
    L = axis.length
    prof = [(0.2, 0.0), (0.2, 0.02), (0.205, 0.26), (0.195, 0.28), (0.19, 0.3)]
    lathe(bm, prof, base, M["Lacquer"], segs=16, axis=axis.normalized())            # nemaki band
    prof2 = [(0.188, 0.3), (0.17, L)]
    lathe(bm, prof2, base, M["Wood"], segs=16, axis=axis.normalized(), cap=True)
    # Daiwa ring under the shimaki.
    lathe(bm, [(0.22, L - 0.16), (0.24, L - 0.12), (0.24, L - 0.04), (0.2, L)], base, M["WoodDark"], segs=16,
          axis=axis.normalized())


def nuki():
    b3((0, Y_NUKI, 0), (5.5, 0.24, 0.17), "Wood")
    for s in (-1, 1):
        # Kusabi wedges either side of each pillar.
        for dz in (-0.15, 0.15):
            b3((s * PX, Y_NUKI - 0.02, dz), (0.12, 0.22, 0.1), "WoodDark")
        # End caps.
        b3((s * 2.78, Y_NUKI, 0), (0.04, 0.27, 0.2), "Copper")


def gakuzuka():
    b3((0, (Y_NUKI + Y_SHIMAKI) / 2, 0), (0.22, Y_SHIMAKI - Y_NUKI, 0.15), "Wood")
    # Plaque with frame and the apricot blossom.
    cy = (Y_NUKI + Y_SHIMAKI) / 2 + 0.02
    b3((0, cy, 0.11), (0.66, 0.86, 0.06), "WoodDark")
    b3((0, cy, 0.135), (0.54, 0.74, 0.03), "Plaque")
    for (dx, dy) in [(-0.29, 0.39), (0.29, 0.39), (-0.29, -0.39), (0.29, -0.39)]:
        lathe(bm, [(0.001, 0.0), (0.025, 0.0), (0.02, 0.02), (0.001, 0.025)], T(dx, cy + dy, 0.14), M["Gold"], segs=8,
              axis=(0, -1, 0))
    blossom(T(0, cy + 0.02, 0.152), 0.19)


def blossom(c, r):
    """Five-petal apricot blossom in relief on the plaque (facing -y in Blender = +z three)."""
    n = Vector((0, -1, 0))
    u, w = Vector((1, 0, 0)), Vector((0, 0, 1))
    for k in range(5):
        a = TAU * k / 5 + math.pi / 2
        pc = c + (u * math.cos(a) + w * math.sin(a)) * r * 0.52
        ring = []
        for j in range(12):
            b = TAU * j / 12
            ring.append(bm.verts.new(pc + (u * math.cos(b) + w * math.sin(b)) * r * 0.42))
        top = [bm.verts.new(v.co + n * 0.018) for v in ring]
        for j in range(12):
            j2 = (j + 1) % 12
            face(bm, [ring[j], ring[j2], top[j2], top[j]], M["Gold"])
        f = face(bm, top, M["Gold"])
        if f.normal.dot(n) < 0:
            f.normal_flip()
    lathe(bm, [(0.001, 0.0), (r * 0.26, 0.0), (r * 0.22, 0.03), (0.001, 0.035)], c, M["Petal"], segs=12, axis=n)
    for k in range(10):
        a = TAU * k / 10
        p = c + (u * math.cos(a) + w * math.sin(a)) * r * 0.36 + n * 0.03
        lathe(bm, [(0.001, 0.0), (0.012, 0.0), (0.012, 0.01), (0.001, 0.014)], p, M["Gold"], segs=6, axis=n)


def curved_beam(y0, half_len, sori, th, depth, mat, segs=24, cap_mat=None, top_mat=None):
    """Beam along x with upturned ends: centreline y = y0 + sori * (|x|/half)^3.2, and ends cut on a slant."""
    rings = []
    made = []
    for i in range(segs + 1):
        x = -half_len + 2 * half_len * i / segs
        t = abs(x) / half_len
        y = y0 + sori * t ** 3.2
        dy = sori * 3.2 * t ** 2.2 / half_len * math.copysign(1, x)
        nrm = Vector((-dy, 1.0)).normalized()
        flare = 1.0 + 0.12 * t ** 3
        hb, ht = th / 2, th / 2 * flare
        dz = depth / 2 * flare
        pts = []
        for (sy, sz) in [(-hb, -dz), (-hb, dz), (ht, dz), (ht, -dz)]:
            px = x + nrm.x * sy
            py = y + nrm.y * sy
            pts.append(bm.verts.new(T(px, py, sz)))
        rings.append(pts)
    for i in range(segs):
        a, b = rings[i], rings[i + 1]
        for k in range(4):
            k2 = (k + 1) % 4
            m = mat
            if top_mat is not None and k == 2:
                m = top_mat
            made.append(face(bm, [a[k], b[k], b[k2], a[k2]], M[m]))
    for ring in (rings[0], rings[-1]):
        made.append(face(bm, list(ring), M[cap_mat or mat]))
    bmesh.ops.recalc_face_normals(bm, faces=made)
    return rings


def top_beams():
    curved_beam(Y_SHIMAKI, 2.95, 0.12, 0.3, 0.36, "Wood", segs=20)
    curved_beam(Y_KASAGI, 3.15, 0.32, 0.26, 0.5, "WoodDark", segs=28, cap_mat="Copper", top_mat="Lacquer")
    # Copper sheathing over the kasagi ends.
    for s in (-1, 1):
        x0 = s * 2.95
        y = Y_KASAGI + 0.32 * (2.95 / 3.15) ** 3.2
        b3((x0 + s * 0.1, y + 0.17, 0), (0.22, 0.04, 0.6), "Copper", rot_y=0)


def shimenawa():
    """Thin rope with paper shide along the nuki front (tirai stay in code)."""
    z = 0.12
    pts = []
    for i in range(21):
        x = -1.9 + 3.8 * i / 20
        y = Y_NUKI - 0.18 - 0.16 * math.sin(math.pi * i / 20)
        pts.append(T(x, y, z))
    for a, b in zip(pts, pts[1:]):
        seg_box(bm, a, b, 0.05, 0.05, M["Rope"])
    for x in (-0.6, 0.6):
        y = Y_NUKI - 0.18 - 0.16 * math.sin(math.pi * (x + 1.9) / 3.8)
        for k in range(3):
            b3((x, y - 0.06 - k * 0.075, z + 0.01), (0.09, 0.07, 0.008), "Paper", rot_y=0)


ground()
for s in (-1, 1):
    kamebara(s * PX)
    pillar(s * PX)
nuki()
gakuzuka()
top_beams()
shimenawa()

ob = to_object(bm, "Body", MATS)
print("@@STATS@@", tris(ob), "tris")

unwrap(ob, angle=60, margin=0.004)
setup_cycles(margin=6)
srgb = bake_outdoor(ob, MATS, KINDS, RES, SAMPLES, unit=2.5, ao_distance=0.6)
out_img = save_webp(srgb, os.path.join(OUT, "gerbang.webp"), 82)
bake_material(ob, out_img)

if PREVIEW:
    shots = {
        "front": ((0, 2.4, 9.0), (0, 2.6, 0), 32),
        "three4": ((6.5, 3.0, 6.0), (0, 2.8, 0), 32),
        "iso": ((9.0, 11.0, 9.0), (0, 2.0, 0), 40),
        "plaque": ((0.6, 3.6, 2.2), (0, 3.9, 0), 30),
        "base": ((2.0, 0.9, 2.4), (2.2, 0.4, 0), 26),
    }
    render_previews(PREVIEW, "gerbang", {k: (tuple(T(*a)), tuple(T(*b)), f) for k, (a, b, f) in shots.items()})

export_glb({"Body"}, os.path.join(OUT, "gerbang.glb"))
