"""
Properti Lorong Pohon (petak r1, keadaan pulih), dimodel di Blender dengan
standar arsip.py, menggantikan versi primitif dari kode
(components/taman/lorong/Props.jsx dan Lanterns.jsx):

bangku taman kayu tua (dua daun kering di dudukan), ayunan (tali pilin
bersimpul, papan dengan lubang tali), lonceng angin (piringan kayu
berbibir, lima tabung logam, pemukul, daun angin), monumen batu
(umpak dua tingkat dipahat kasar, lempeng berpuncak setengah lingkaran
dengan tepi tumpul, lumut di kaki dan bahu batu), dan lima lentera batu
kasuga (prop_kit, skala 1,36).

Tetap di kode: ukiran monumen (stiker kanvas), lentera kertas, inti api
lentera batu, burung hantu, kelinci, rusa, semua lampu. Ayunan dan
lonceng tetap digoyang kode (mesh di koordinat porosnya).

Data tata letak (panjang tali ayunan dari groundY) di
data/lorong_telaga_layout.json, diambil dari components/taman/lorong/layout.js.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/lorong_props.py -- \\
      [--out public/models] [--res 2048] [--samples 128] [--stats 1]
"""
import json
import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene, face  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 128))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()
LAY = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "lorong_telaga_layout.json")))
SWING_LEN = LAY["lorong"]["swingLen"]

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403

K.PAL.update({
    "LeafDry": ("#9c5f2c", "plain"), "LeafDry2": ("#7a4a26", "plain"),
    "RopeSwing": ("#8a7556", "cloth"), "Knot": ("#6e5b42", "cloth"), "Plank": ("#6b4a30", "wood_h"),
    "ChimeWood": ("#4a3424", "wood_h"), "Cord": ("#7c6a50", "cloth"), "ChimeMetal": ("#c9c6b8", "metal"),
    "Sail": ("#6b4a30", "wood_v"), "Clapper": ("#5a4530", "wood_h"),
    "Monu": ("#6f6a62", "stone_rain"), "MonuDark": ("#59554e", "stone"), "MonuBase": ("#77726a", "stone_rain"),
    "MossDark": ("#3f4f2a", "stone"),
})


def leaf_flat(c, ang, size, m):
    """Dry leaf lying flat (a slightly cupped almond shape)."""
    pts = []
    for k in range(10):
        t = math.tau * k / 10
        x = math.sin(t) * size * 0.32
        z = math.cos(t) * size * 0.5
        pts.append((x, z))
    ca, sa = math.cos(ang), math.sin(ang)
    rows = [[Vector((c[0] + (x * ca - z * sa) * f, c[1] + 0.002 + 0.006 * (1 - f), c[2] + (x * sa + z * ca) * f))
             for (x, z) in pts] for f in (1.0, 0.5)]
    for k in range(10):
        k2 = (k + 1) % 10
        poly([rows[0][k], rows[0][k2], rows[1][k2], rows[1][k]], m, want=(0, 1, 0), smooth=True)
    poly(rows[1], m, want=(0, 1, 0))


def bench(rng):
    s = 1.35
    park_bench(s, rng)
    leaf_flat((-0.28 * s, 0.322 * s, 0.02 * s), 0.7, 0.1 * s, "LeafDry")
    leaf_flat((0.18 * s, 0.322 * s, -0.05 * s), -1.1, 0.1 * s, "LeafDry2")


def swing(rng):
    L = SWING_LEN
    for sx in (-0.17, 0.17):
        pts = [Vector((sx, -0.02, 0)), Vector((sx * 1.02, -L * 0.5, 0.004)), Vector((sx, -L + 0.05, 0))]
        dense = []
        for k in range(17):
            t = k / 16
            a, b, c = pts
            p = a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t
            dense.append(p)
        polytube(dense, 0.011, "RopeSwing", segs=6)
        # two-strand twist: a thin helix round the rope
        hel = []
        for k in range(97):
            t = k / 96
            p = dense[0].lerp(dense[-1], t)
            a = t * 60
            hel.append(p + Vector((math.cos(a) * 0.009, 0, math.sin(a) * 0.009)))
        polytube(hel, 0.0045, "Knot", segs=4)
        ball((sx, -0.01, 0), 0.024, "Knot", sub=1, squash=(1, 1.3, 1), rng=rng, rough=0.1)
        # rope passes through the plank and knots underneath
        polytube([Vector((sx, -L + 0.05, 0)), Vector((sx, -L - 0.03, 0))], 0.011, "RopeSwing", segs=6)
        ball((sx, -L - 0.035, 0), 0.02, "Knot", sub=1, rng=rng, rough=0.1)
    tbox(Vector((0, -L, 0)), X, Y, Z, (0.46, 0.035, 0.17), "Plank", 0.006)
    for k in range(3):
        tbox(Vector((-0.1 + k * 0.1, -L + 0.0177, 0)), Z, Y, X, (0.15, 0.0008, 0.004), "Knot")  # grain grooves


def chime(rng):
    polytube([Vector((0, 0, 0)), Vector((0, -0.3, 0))], 0.004, "Cord", segs=4)
    tlathe([(0.096, 0.0), (0.1, 0.006), (0.1, 0.022), (0.094, 0.026), (0.02, 0.028)], (0, -0.324, 0), Y, "ChimeWood",
           segs=20, cap=True)
    tlathe([(0.096, 0.0), (0.02, -0.002)], (0, -0.324, 0), Y, "ChimeWood", segs=20)
    for i, Ln in enumerate((0.3, 0.25, 0.32, 0.27, 0.28)):
        a = (i / 5) * math.tau
        x, z = math.cos(a) * 0.065, math.sin(a) * 0.065
        polytube([Vector((x, -0.33, z)), Vector((x, -0.44, z))], 0.0025, "Cord", segs=3)
        tlathe([(0.012, 0.0), (0.012, Ln), (0.009, Ln + 0.001)], (x, -0.44 - Ln, z), Y, "ChimeMetal", segs=10,
               cap=False)
        tlathe([(0.009, 0.0), (0.012, 0.0)], (x, -0.44 - Ln, z), Y, "ChimeMetal", segs=10)
        tlathe([(0.012, 0.0), (0.004, 0.003)], (x, -0.44, z), -Y, "ChimeMetal", segs=10)
    polytube([Vector((0, -0.33, 0)), Vector((0, -0.6, 0))], 0.0025, "Cord", segs=3)
    tlathe([(0.01, 0.0), (0.03, 0.006), (0.03, 0.016), (0.01, 0.022)], (0, -0.611, 0), Y, "Clapper", segs=14, cap=True)
    polytube([Vector((0, -0.62, 0)), Vector((0, -0.65, 0))], 0.0025, "Cord", segs=3)
    tbox(Vector((0, -0.7, 0)), X, Y, Z, (0.07, 0.1, 0.006), "Sail")


def monument(rng):
    # two-tier base, roughly dressed (lumpy boxes), front of the slab stays flat for the engraving decal
    # lower tier: four hewn blocks with open joints, each a little off level and off square
    xs = [-0.81, -0.36, 0.08, 0.5, 0.81]
    for i in range(4):
        x0, x1 = xs[i] + 0.006, xs[i + 1] - 0.006
        h = 0.2 + rng.uniform(-0.012, 0.004)
        a_ = rng.uniform(-0.02, 0.02)
        tbox(Vector(((x0 + x1) / 2, h / 2 - 0.01, rng.uniform(-0.015, 0.015))),
             Vector((math.cos(a_), 0, math.sin(a_))), Y, Vector((-math.sin(a_), 0, math.cos(a_))),
             (x1 - x0, h, 0.72 + rng.uniform(-0.03, 0.02)), "MonuBase", 0.028)
    # upper tier: two long blocks the slab sits on (top stays level at 0.36)
    for i, (x0, x1) in enumerate(((-0.65, 0.04), (0.052, 0.65))):
        tbox(Vector(((x0 + x1) / 2, 0.28, rng.uniform(-0.01, 0.01))), X, Y, Z, (x1 - x0, 0.16, 0.52), "Monu", 0.024)
    # chips knocked off the corners of the blocks, lying in the moss
    for k in range(7):
        a_ = rng.uniform(0, math.tau)
        rock((math.cos(a_) * rng.uniform(0.85, 1.05), 0.012, math.sin(a_) * rng.uniform(0.4, 0.55)),
             (rng.uniform(0.03, 0.06), 0.025, rng.uniform(0.03, 0.05)), "MonuBase", rng, sub=1, rough=0.2, flat=0.4)
    # slab: semicircular top, flat faces at z = +-0.112, rounded edge band
    pts = [(-0.5, 0.0), (0.5, 0.0)] + [(0.5, 0.155 * j) for j in range(1, 10)]
    for k in range(49):
        a = math.pi * k / 48
        pts.append((0.5 * math.cos(a), 1.55 + 0.5 * math.sin(a)))
    pts += [(-0.5, 1.55 - 0.155 * j) for j in range(1, 10)]
    pts = [(x, y + 0.36) for (x, y) in pts]
    n = len(pts)
    zf, ch = 0.112, 0.022

    def ring(z, inset):
        out = []
        for i, (x, y) in enumerate(pts):
            px, py = pts[i - 1]
            nx_, ny_ = pts[(i + 1) % n]
            tx, ty = nx_ - px, ny_ - py
            ln = math.hypot(tx, ty) or 1
            ox, oy = ty / ln, -tx / ln  # outward for this CCW outline
            # the bottom edge stands on the base: no chamfer there, only along the sides and crown
            out.append(Vector((x - ox * inset, y if y <= 0.36 + 1e-6 else y - oy * inset, z)))
        return out
    rings = [ring(-zf, ch), ring(-zf + ch, 0.0), ring(zf - ch, 0.0), ring(zf, ch)]
    # weathered edge: the arris is knocked back unevenly, with a few real chips (front face stays flat)
    for ri in (0, 1, 2, 3):
        for i, p in enumerate(rings[ri]):
            if p.y <= 0.36 + 1e-6:
                continue
            cx, cy = p.x, p.y - 1.91
            ln = math.hypot(cx, cy) if p.y > 1.91 else abs(cx)
            ox, oy = ((cx / ln, cy / ln) if p.y > 1.91 else (math.copysign(1, cx), 0.0)) if ln else (0, 1)
            k = rng.uniform(0.0, 0.006) + (0.02 if rng.random() < 0.1 else 0.0)
            k *= 1.0 if ri in (0, 3) else 0.4
            rings[ri][i] = Vector((p.x - ox * k, p.y - oy * k, p.z))
    vs = [[bm.verts.new(B(p)) for p in r] for r in rings]
    for j in range(3):
        for i in range(n):
            i2 = (i + 1) % n
            f = face(bm, [vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]], M("Monu"), j == 1)
            c = f.calc_center_median()
            ctr = B(Vector((0, 1.2, (j - 1) * 0.05)))
            if f.normal.dot(c - ctr) < 0:
                f.normal_flip()
    for r_, want in ((vs[0], -1), (vs[3], 1)):
        f = face(bm, r_, M("Monu"))
        if f.normal.dot(R(Vector((0, 0, want)))) < 0:
            f.normal_flip()
    # moss: at the foot, on the base shoulders, a little on the crown
    for k in range(26):
        a = rng.uniform(0, math.tau)
        x, z = math.cos(a) * rng.uniform(0.72, 0.86), math.sin(a) * rng.uniform(0.3, 0.4)
        ball((x, 0.01, z), rng.uniform(0.04, 0.08), "Moss" if k % 3 else "MossDark", sub=1, squash=(1.5, 0.4, 1.2),
             rng=rng, rough=0.25)
    for k in range(14):
        x = rng.uniform(-0.75, 0.75)
        z = rng.choice((-1, 1)) * rng.uniform(0.2, 0.34)
        ball((x, 0.2, z), rng.uniform(0.03, 0.05), "Moss", sub=1, squash=(1.6, 0.35, 1.0), rng=rng, rough=0.25)
    for k in range(8):
        a = rng.uniform(0.3, math.pi - 0.3)
        ball((0.5 * math.cos(a) * 0.96, 1.91 + 0.5 * math.sin(a) * 0.96, rng.uniform(-0.06, 0.06)),
             rng.uniform(0.025, 0.04), "MossDark", sub=1, squash=(1.2, 0.5, 1.2), rng=rng, rough=0.2)


def lantern(rng):
    kasuga_lantern(1.36, rng)


PROPS = [("Bangku", bench, 0.0, 0.0), ("Ayunan", swing, 3.0, SWING_LEN + 0.6), ("Lonceng", chime, 5.0, 0.95),
         ("Monumen", monument, 8.0, 0.0), ("Lentera", lantern, 11.0, 0.0)]

build_bake_export(PROPS, "lorong-props", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")),
                  rng=random.Random(1101))
