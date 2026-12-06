"""
Tanaman kecil dan batu Peta, dimodel di Blender dengan standar arsip.py,
menggantikan bola-bola versi kit di components/taman/peta/town/greenery.jsx.

- Semai: bibit aprikot berkulit tipis dengan daun muda berpasangan, diikat
  tali rami ke ajir bambu (ada yang menanamnya), dua semak rendah dari
  ranting dan daun, tanah gembur di kakinya.
- Batu0, Batu1: batu bulat berjari-jari 1 (kode menskalanya), bertekstur,
  lumut tebal di puncak dan lumut kerak di sisi.
- SemakBunga0..4: semak daun dengan bunga liar lima kelopak dalam dua warna
  sesuai FLOWER_PALETTE kit (bunga dan aksen per semak).
- Jamur0..2: jamur bertudung bertotol dengan insang, tiga warna tudung kit.
- Sulur: sulur menggantung (panjang 0,8, kode menskalanya) dengan daun hati.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/peta_tanaman.py -- \\
      [--out public/models] [--res 2048] [--samples 128] [--stats 1]
"""
import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 128))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403

PALETTE = ["#f4a8a0", "#f8c4a0", "#fbd8d8", "#fff0d8", "#f4b890", "#e88a98"]
K.PAL.update({
    "Sapling": ("#5a4a32", "bark"), "LeafY": ("#7fa646", "plain"), "LeafG": ("#5f8a3c", "plain"),
    "LeafD": ("#4a6a2e", "plain"), "Twine": ("#b09a6a", "cloth"), "Stake": ("#a39060", "plain"),
    "Soil": ("#5a4632", "stone"), "Stone1": ("#6f685c", "stone"), "Stone2": ("#857d6f", "stone"),
    "MossT": ("#5a7038", "stone"), "Lichen": ("#9aa27e", "stone"), "Twig": ("#4a3a28", "bark"),
    "Stem": ("#f0e0c8", "plain"), "Gill": ("#d8c4a4", "plain"), "Dot": ("#f6ead8", "plain"),
    "Cap0": ("#d48050", "plain"), "Cap1": ("#e09060", "plain"), "Cap2": ("#c87045", "plain"),
    "VineS": ("#4a6028", "plain"), "Core": ("#e8c050", "plain"), "Splinter": ("#b8946a", "wood_h"), "Heal": ("#7a5a3c", "plain"),
    **{f"Fl{i}": (c, "plain") for i, c in enumerate(PALETTE)},
})


def leaf(base, d, L, W, m, droop=0.25):
    d = Vector(d).normalized()
    side = d.cross(Vector((0, 1, 0)))
    if side.length < 1e-3:
        side = Vector((1, 0, 0))
    side.normalize()
    rows = []
    for i in range(5):
        t = i / 4
        p = Vector(base) + d * L * t + Vector((0, -droop * L * t * t, 0))
        w = W * math.sin(math.pi * t ** 0.75) * 0.5
        fold = Vector((0, 0.15 * W * math.sin(math.pi * t), 0))
        rows.append([p - side * w + fold, p, p + side * w + fold])
    surf(rows, m, (0, 1, 0))


def flower5(c, n, size, rng, petal, core="Core"):
    n = Vector(n).normalized()
    ref = Vector((0, 1, 0)) if abs(n.y) < 0.9 else Vector((1, 0, 0))
    u = (ref - n * ref.dot(n)).normalized()
    w = n.cross(u)
    c = Vector(c)
    rot = rng.uniform(0, math.tau)
    for k in range(5):
        a = rot + k * math.tau / 5
        d = u * math.cos(a) + w * math.sin(a)
        s = d.cross(n)
        poly([c + d * size * 0.1, c + d * size * 0.6 - s * size * 0.38 + n * size * 0.12, c + d * size + n * size * 0.2,
              c + d * size * 0.6 + s * size * 0.38 + n * size * 0.12], petal, want=n)
    ball(c + n * size * 0.08, size * 0.2, core, sub=0)


def leafy_clump(c, r, rng, n=26, mats=("LeafG", "LeafD", "LeafY")):
    """Bush clump: twigs out from the centre, leaves along them, shell weighted."""
    c = Vector(c)
    for k in range(4):
        d = Vector((rng.gauss(0, 1), abs(rng.gauss(0, 1)) * 0.6 + 0.2, rng.gauss(0, 1))).normalized()
        polytube([c - Vector((0, r * 0.6, 0)), c + d * r * 0.35, c + d * r * 0.62], 0.006, "Twig", segs=4, r_end=0.003)
    for k in range(n):
        d = Vector((rng.gauss(0, 1), rng.gauss(0, 1) * 0.7 + 0.25, rng.gauss(0, 1))).normalized()
        p = c + Vector((d.x, d.y * 0.75, d.z)) * r * (0.55 + 0.45 * rng.random() ** 0.4)
        ld = (d + Vector((rng.uniform(-0.5, 0.5), 0.2, rng.uniform(-0.5, 0.5)))).normalized()
        leaf(p - ld * 0.02, ld, rng.uniform(0.07, 0.1), rng.uniform(0.035, 0.05), rng.choice(mats), droop=0.3)


def semai(rng):
    rng = random.Random(101)
    # Loosened soil ring.
    rock((0, 0.0, 0), (0.15, 0.15, 0.025), "Soil", rng, sub=2, rough=0.15, flat=0.7)
    # Sapling: thin stem, two side branches, young leaves in pairs.
    stem = [Vector((0, 0, 0)), Vector((0.01, 0.2, 0.005)), Vector((-0.005, 0.42, 0.01)), Vector((0.01, 0.56, 0.0))]
    polytube(stem, 0.016, "Sapling", segs=6, r_end=0.006, cap=True)
    for (y, a, L) in ((0.3, 0.6, 0.14), (0.38, 3.4, 0.12), (0.46, 1.9, 0.1)):
        b = Vector((0, y, 0))
        d = Vector((math.cos(a), 0.7, math.sin(a))).normalized()
        polytube([b, b + d * L * 0.5, b + d * L], 0.006, "Sapling", segs=4, r_end=0.003)
        for k in range(3):
            q = b + d * L * (0.4 + 0.3 * k)
            for sgn in (-1, 1):
                ld = (d.cross(Vector((0, 1, 0))).normalized() * sgn + d * 0.6 + Vector((0, 0.1, 0))).normalized()
                leaf(q, ld, rng.uniform(0.06, 0.08), 0.035, rng.choice(["LeafY", "LeafG"]), droop=0.25)
    for k in range(5):
        a = k * math.tau / 5
        leaf(stem[-1], Vector((math.cos(a), 0.9, math.sin(a))), 0.07, 0.035, "LeafY", droop=0.2)
    # Bamboo stake with a twine tie.
    bamboo((0.05, -0.05, 0.03), (0.05, 0.5, 0.03), 0.009, nodes=2, m="Stake", node="Stake", segs=6)
    for y in (0.22, 0.4):
        tlathe([(0.034, -0.006), (0.036, 0.0), (0.034, 0.006)], (0.025, y, 0.015), Y, "Twine", segs=10)
    # Two low scrub bushes.
    leafy_clump((0.18, 0.09, 0.1), 0.13, rng, n=26)
    leafy_clump((-0.16, 0.08, -0.12), 0.11, rng, n=20)


def batu(seed):
    def build(rng):
        rng = random.Random(seed)
        rock((0, -1.0, 0), (1.0, 1.0, 1.0), "Stone1" if seed % 2 else "Stone2", rng, sub=3, rough=0.12, flat=0.0)
        # Thick moss on the crown, lichen spots on the flanks.
        for k in range(22):
            a = rng.uniform(0, math.tau)
            el = rng.uniform(0.55, 1.4)
            d = Vector((math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el)))
            ball(d * 0.97, rng.uniform(0.18, 0.3), "MossT", sub=1, squash=(1.2, 0.35, 1.2), rng=rng, rough=0.25)
        for k in range(14):
            a = rng.uniform(0, math.tau)
            el = rng.uniform(-0.2, 0.5)
            d = Vector((math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el)))
            ball(d * 1.0, rng.uniform(0.06, 0.12), "Lichen", sub=1, squash=(1, 1, 0.3), rng=rng, rough=0.2)
    return build


def semak_bunga(i):
    def build(rng):
        rng = random.Random(110 + i)
        bloom, accent = f"Fl{i % 6}", f"Fl{(i + 3) % 6}"
        leafy_clump((0, 0.18, 0), 0.32, rng, n=80, mats=("LeafD", "LeafG", "LeafD"))
        leafy_clump((0.12, 0.24, 0.08), 0.26, rng, n=55)
        for k in range(26):
            d = Vector((rng.gauss(0, 1), abs(rng.gauss(0, 1)) + 0.6, rng.gauss(0, 1))).normalized()
            p = Vector((0.04, 0.22, 0.03)) + Vector((d.x, d.y * 0.7, d.z)) * 0.33
            flower5(p, d + Vector((0, 0.5, 0)), rng.uniform(0.03, 0.042), rng, bloom if k % 3 else accent)
    return build


def jamur(i):
    def build(rng):
        rng = random.Random(120 + i)
        cap = f"Cap{i}"
        tlathe([(0.034, 0.0), (0.03, 0.04), (0.027, 0.1), (0.03, 0.12)], (0, 0, 0), Y, "Stem", segs=10, cap=False)
        tlathe([(0.036, 0.085), (0.042, 0.09), (0.036, 0.095)], (0, 0, 0), Y, "Stem", segs=10)
        # Gills under the cap, then the domed cap with pale spots.
        tlathe([(0.03, 0.118), (0.07, 0.126)], (0, 0, 0), Y, "Gill", segs=16)
        tlathe([(0.072, 0.124), (0.074, 0.136), (0.066, 0.162), (0.045, 0.184), (0.0, 0.194)], (0, 0, 0), Y, cap,
               segs=16, cap=False)
        for k in range(7):
            a = rng.uniform(0, math.tau)
            el = rng.uniform(0.4, 1.2)
            p = Vector((math.cos(a) * math.cos(el) * 0.066, 0.13 + math.sin(el) * 0.058, math.sin(a) * math.cos(el) * 0.066))
            ball(p, rng.uniform(0.006, 0.01), "Dot", sub=0, squash=(1, 0.4, 1))
    return build


def sulur(rng):
    rng = random.Random(131)
    L = 0.8
    for s, (ox, oz, f) in enumerate(((0, 0, 1.0), (0.04, 0.02, 0.85))):
        pts = [(ox + 0.012 * math.sin(i * 1.3 + s), -L * f * i / 8, oz + 0.01 * math.cos(i * 1.1)) for i in range(9)]
        polytube(pts, 0.005, "VineS", segs=4, r_end=0.003)
        for i in range(1, 8):
            p = Vector(pts[i])
            a = rng.uniform(0, math.tau)
            d = Vector((math.cos(a), -0.3, math.sin(a)))
            # Heart-shaped leaf on a short petiole.
            c = p + d.normalized() * 0.02
            side = Vector((-d.z, 0, d.x)).normalized()
            fwd = (d + Vector((0, -0.4, 0))).normalized()
            Ls = rng.uniform(0.04, 0.055)
            pts_l = [c, c + fwd * Ls * 0.35 + side * Ls * 0.45, c + fwd * Ls * 0.75 + side * Ls * 0.3, c + fwd * Ls,
                     c + fwd * Ls * 0.75 - side * Ls * 0.3, c + fwd * Ls * 0.35 - side * Ls * 0.45]
            poly(pts_l, rng.choice(["LeafG", "LeafD", "LeafY"]), want=fwd.cross(side))


def semak_rimbun(seed):
    """QuadrantFill purified shrub: five leafy lobes with a few pink blossoms."""
    def build(rng):
        rng = random.Random(seed)
        lobes = [((0, 0.27, 0), 0.3), ((0.2, 0.19, 0.06), 0.2), ((-0.18, 0.18, -0.05), 0.21),
                 ((0.03, 0.17, 0.2), 0.18), ((-0.05, 0.19, -0.21), 0.18)]
        for c, r in lobes:
            leafy_clump(c, r, rng, n=int(420 * r), mats=("LeafD", "LeafG", "LeafG", "LeafY"))
        for k in range(9):
            c, r = rng.choice(lobes)
            d = Vector((rng.gauss(0, 1), abs(rng.gauss(0, 1)) + 0.4, rng.gauss(0, 1))).normalized()
            flower5(Vector(c) + d * r * 0.95, d + Vector((0, 0.4, 0)), rng.uniform(0.03, 0.04), rng, "Fl2")
    return build


def tumpukan_batu(seed):
    """Three stacked field stones with moss and lichen."""
    def build(rng):
        rng = random.Random(seed)
        defs = [((0, 0.16, 0), (0.33, 0.25, 0.3)), ((0.36, 0.11, 0.1), (0.23, 0.18, 0.22)),
                ((-0.22, 0.085, -0.2), (0.19, 0.15, 0.2))]
        for i, (c, sz) in enumerate(defs):
            rock(Vector(c) - Vector((0, sz[1] * 0.6, 0)), sz, "Stone1" if i % 2 else "Stone2", rng, sub=3, rough=0.14,
                 flat=0.25)
            top = c[1] - sz[1] * 0.6 + sz[1]  # rock crown height
            for k in range(14):
                a = rng.uniform(0, math.tau)
                rr = rng.uniform(0.0, 0.55)
                p = Vector((c[0] + math.cos(a) * sz[0] * rr, top - sz[1] * (0.08 + 0.5 * rr * rr), c[2] + math.sin(a) * sz[2] * rr))
                ball(p, rng.uniform(0.03, 0.05), "MossT", sub=1, squash=(1.4, 0.3, 1.4), rng=rng, rough=0.25)
            for k in range(5):
                a = rng.uniform(0, math.tau)
                p = Vector(c) + Vector((math.cos(a) * sz[0] * 0.95, rng.uniform(-0.1, 0.25) * sz[1], math.sin(a) * sz[2] * 0.95))
                ball(p, rng.uniform(0.015, 0.03), "Lichen", sub=1, squash=(1, 1, 0.4), rng=rng, rough=0.2)
    return build


def tunggul_tunas(seed):
    """Saw-cut stump (H 0.34, R 0.27 → 0.22) with rings, moss and a sapling shoot."""
    def build(rng):
        rng = random.Random(seed)
        H = 0.34
        tlathe([(0.3, -0.04), (0.27, 0.0), (0.245, H * 0.5), (0.222, H - 0.01), (0.215, H)], (0, 0, 0), Y, "Twig",
               segs=20, cap=False)
        for k in range(5):  # root flares
            a = k * math.tau / 5 + rng.uniform(-0.3, 0.3)
            d = Vector((math.cos(a), 0, math.sin(a)))
            polytube([d * 0.18 + Vector((0, 0.1, 0)), d * 0.32 + Vector((0, 0.0, 0)), d * 0.42 + Vector((0, -0.04, 0))],
                     0.06, "Twig", segs=6, r_end=0.02)
        # Saw-cut top: pale wood, dark growth rings, a little moss on the rim.
        tlathe([(0.215, H), (0.0, H + 0.002)], (0, 0, 0), Y, "Splinter", segs=20)
        for r in (0.05, 0.09, 0.13, 0.17, 0.2):
            tlathe([(r + 0.003, H + 0.004), (r - 0.003, H + 0.004)], (0, 0, 0), Y, "Heal", segs=20)
        for k in range(8):
            a = rng.uniform(0, math.tau)
            ball(Vector((math.cos(a) * 0.235, H * rng.uniform(0.1, 0.7), math.sin(a) * 0.235)), rng.uniform(0.025, 0.04),
                 "MossT", sub=1, squash=(1.0, 0.8, 1.0), rng=rng, rough=0.25)
        # Shoot from the side of the cut.
        b = Vector((0.12, H, 0.03))
        stem = [b, b + Vector((0.02, 0.1, 0)), b + Vector((0.0, 0.2, 0.01))]
        polytube(stem, 0.008, "Sapling", segs=5, r_end=0.004)
        for k in range(4):
            a = k * math.tau / 4 + 0.4
            leaf(stem[1 + k // 2] , Vector((math.cos(a), 0.7, math.sin(a))), 0.06, 0.03, "LeafY", droop=0.2)
    return build


PROPS = [("Semai", semai, 0.0, 0.0), ("Batu0", batu(141), 3.0, 1.0), ("Batu1", batu(142), 6.0, 1.0)]
PROPS += [(f"SemakBunga{i}", semak_bunga(i), 9.0 + i * 1.2, 0.0) for i in range(5)]
PROPS += [(f"Jamur{i}", jamur(i), 16.0 + i * 0.5, 0.0) for i in range(3)]
PROPS += [("Sulur", sulur, 18.5, 0.9)]
PROPS += [(f"SemakRimbun{i}", semak_rimbun(150 + i), 20.0 + i * 1.2, 0.0) for i in range(2)]
PROPS += [(f"TumpukanBatu{i}", tumpukan_batu(160 + i), 23.0 + i * 1.3, 0.0) for i in range(2)]
PROPS += [("TunggulTunas", tunggul_tunas(170), 26.0, 0.05)]
build_bake_export(PROPS, "peta-tanaman", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.6,
                  ao_distance=0.25, ao_strength=0.8, normal_res=1024)
