"""
Pohon mati yang hidup lagi dan tunggul Peta (kota pulih), dimodel di
Blender dengan standar arsip.py, menggantikan kayu versi kit di
components/taman/peta/town/petaTrees.js (buildRevivedDeadTrees,
buildRevivedStumps). Tunas, daun muda, bunga dan pohon muda tetap dari kit
(kode), jadi letaknya tetap pas dengan rangka yang sama.

- PohonMati: batang dan empat cabang dengan rangka kit (DEAD_TRUNK,
  DEAD_BRANCHES), kulit hangus berkerut yang di beberapa tempat
  mengelupas memperlihatkan kayu yang sembuh, puncak patah dengan
  serpih kayu pucat, cabang atas patah, akar menjalar, lumut di pangkal.
  Satu mesh, dipakai sembilan pohon (posisi, putaran, condong, skala kode).
- Tunggul0..2 (tinggi 0,7 / 0,5 / 0,9): tunggul pohon tumbang, sisi
  patahan bergerigi lebih tinggi di satu sisi, inti kayu bercincin
  terbuka di tengah (pohon muda kode tumbuh dari situ), akar, jamur
  kuping, lumut.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/pohon_mati.py -- \\
      [--out public/models] [--res 2048] [--samples 128] [--stats 1]
"""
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

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403

K.PAL.update({
    "Char": ("#2c241e", "bark"), "CharGrey": ("#4a4038", "bark"), "Heal": ("#5e4632", "wood_v"),
    "Splinter": ("#8a7458", "wood_v"), "Heart": ("#9a7a58", "wood_h"), "Ring": ("#7c5e42", "wood_h"),
    "MossM": ("#55693a", "stone"), "Fungus": ("#b68a55", "plain"), "FungusTop": ("#d8bc8c", "plain"),
})

DEAD_TRUNK = [(0, -0.06, 0), (0.015, 0.6, 0.01), (-0.01, 1.2, -0.015), (0.02, 1.8, 0)]
DEAD_BRANCHES = [
    ([(0.02, 1.08, 0), (0.24, 1.42, 0), (0.465, 1.83, 0)], 0.055, 0.022, True),
    ([(-0.03, 0.95, 0.03), (-0.2, 1.24, 0.08), (-0.388, 1.554, 0.126)], 0.045, 0.018, True),
    ([(0.03, 1.44, -0.1), (0.08, 1.7, -0.18), (0.129, 1.959, -0.26)], 0.035, 0.016, False),
    ([(0.25, 1.44, 0.02), (0.4, 1.6, 0.1), (0.526, 1.753, 0.074)], 0.025, 0.012, True),
]


def catmull(pts, n):
    P = [Vector(p) for p in pts]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    segs = len(P) - 3
    for i in range(n + 1):
        t = i / n * segs
        k = min(int(t), segs - 1)
        u = t - k
        p0, p1, p2, p3 = P[k], P[k + 1], P[k + 2], P[k + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u
                          + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u))
    return out


def bark_tube(pts, r0, r1, rng, rings, radial, lump=0.1, ridges=7, flare=0.0, mat=None, cap=True):
    """Tapered bark tube; mat(t, a, rng) -> material per face (peeled patches)."""
    C = catmull(pts, rings)
    ph = [rng.uniform(0, 6.28) for _ in range(4)]
    verts, prev_u, frames = [], None, []
    for k, p in enumerate(C):
        t = k / rings
        tan = (C[min(k + 1, rings)] - C[max(k - 1, 0)]).normalized()
        ref = prev_u if prev_u is not None else (Vector((1, 0, 0)) if abs(tan.x) < 0.9 else Vector((0, 0, 1)))
        u = (ref - tan * ref.dot(tan)).normalized()
        prev_u = u
        w = tan.cross(u)
        frames.append((u, w))
        r = r0 + (r1 - r0) * t
        if flare:
            r *= 1 + flare * max(0.0, 1 - t * 5) ** 2
        ring = []
        for i in range(radial):
            a = math.tau * i / radial
            bump = (lump * (0.6 * math.sin(a * 2 + ph[0] + t * 5) * math.sin(t * 9 + ph[1])
                            + 0.4 * math.sin(a * 3 + ph[2] - t * 7))
                    + 0.07 * math.sin(a * ridges + t * 9 + ph[3]) ** 3)
            if flare and t < 0.2:
                bump += flare * 0.6 * max(0.0, math.sin(a * 4 + ph[1])) * (1 - t * 5)
            ring.append(bm.verts.new(B(p + (u * math.cos(a) + w * math.sin(a)) * r * (1 + bump))))
        verts.append(ring)
    for k in range(rings):
        for i in range(radial):
            i2 = (i + 1) % radial
            m = mat(k / rings, math.tau * i / radial, rng) if mat else "Char"
            f = face(bm, [verts[k][i], verts[k][i2], verts[k + 1][i2], verts[k + 1][i]], M(m), True)
            if f.normal.dot(f.calc_center_median() - B((C[k] + C[k + 1]) / 2)) < 0:
                f.normal_flip()
    if cap:
        tip = bm.verts.new(B(C[-1] + (C[-1] - C[-2]).normalized() * r1 * 0.3))
        for i in range(radial):
            f = face(bm, [verts[-1][i], verts[-1][(i + 1) % radial], tip], M("Heal"), True)
            if f.normal.dot(tip.co - B(C[-2])) < 0:
                f.normal_flip()
    return C, frames


def peel(seed):
    """Charred bark with peeled patches showing healing wood, greyer ash streaks."""
    def fn(t, a, rng):
        # Long vertical strips of callus where the bark split, ash-grey streaks; no blocks.
        band = math.sin(a * 2 + seed * 2.3 + 0.6 * math.sin(t * 4 + seed))
        if band > 0.93 and 0.08 < t < 0.85 + 0.1 * math.sin(seed):
            return "Heal"
        if math.sin(a * 3 - seed * 1.1 + 0.8 * math.sin(t * 3)) > 0.9:
            return "CharGrey"
        return "Char"
    return fn


def splinters(c, axis, r, rng, n=7, hmin=0.04, hmax=0.14, lop=0.0):
    """Jagged ring of pale splinters round a broken end (c, axis three.js). lop > 0: one side taller."""
    axis = Vector(axis).normalized()
    ref = Vector((1, 0, 0)) if abs(axis.x) < 0.9 else Vector((0, 0, 1))
    u = (ref - axis * ref.dot(axis)).normalized()
    w = axis.cross(u)
    for k in range(n):
        a = k * math.tau / n + rng.uniform(-0.25, 0.25)
        d = u * math.cos(a) + w * math.sin(a)
        side = max(0.0, math.cos(a))
        h = rng.uniform(hmin, hmax) * (0.35 + lop * side ** 2) * rng.uniform(0.5, 1.2)
        base = Vector(c) + d * r * rng.uniform(0.7, 0.9)
        tip = base + axis * h + d * rng.uniform(0.0, 0.25) * h + (d.cross(axis)) * rng.uniform(-0.2, 0.2) * h
        wdt = r * rng.uniform(0.1, 0.2)
        # Flat, twisted sliver of wood (not a cone).
        tan = d.cross(axis).normalized()
        mid = base.lerp(tip, 0.55) + tan * rng.uniform(-0.3, 0.3) * wdt
        pts = [base - tan * wdt, base + tan * wdt, mid + tan * wdt * 0.5, tip, mid - tan * wdt * 0.5]
        poly(pts, "Splinter", want=d)
        poly([p - d * wdt * 0.6 for p in pts], "Heal", want=-d)


def moss_patch(c, r, rng):
    ball(c, r, "MossM", sub=1, squash=(1.4, 0.4, 1.2), rng=rng, rough=0.25)


def pohon_mati(rng):
    rng = random.Random(83)
    C, fr = bark_tube(DEAD_TRUNK, 0.14, 0.055, rng, rings=28, radial=14, lump=0.12, ridges=9, flare=0.35,
                      mat=peel(1.0), cap=True)
    splinters(C[-1], C[-1] - C[-3], 0.055, rng, n=7, hmin=0.05, hmax=0.16, lop=0.6)
    for bi, (pts, r0, r1, shoot) in enumerate(DEAD_BRANCHES):
        Cb, _ = bark_tube(pts, r0, r1, rng, rings=10, radial=8, lump=0.08, ridges=5, mat=peel(2.0 + bi), cap=True)
        if not shoot:
            splinters(Cb[-1], Cb[-1] - Cb[-2], r1, rng, n=5, hmin=0.02, hmax=0.06)
    # Stubs of old snapped twigs.
    for (y, a, L) in ((0.7, 1.2, 0.07), (1.32, 3.9, 0.06), (1.6, 5.2, 0.05)):
        base = Vector((0, y, 0))
        d = Vector((math.cos(a), 0.4, math.sin(a))).normalized()
        bark_tube([base, base + d * L * 0.5, base + d * L], 0.022, 0.012, rng, rings=3, radial=6, lump=0.05,
                  mat=peel(5.0), cap=True)
    # Roots running out low.
    for k in range(5):
        a = k * math.tau / 5 + rng.uniform(-0.3, 0.3)
        d = Vector((math.cos(a), 0, math.sin(a)))
        L = rng.uniform(0.25, 0.4)
        pts = [Vector((0, 0.06, 0)) + d * 0.08, d * (0.08 + L * 0.5) + Vector((0, 0.015, 0)), d * (0.08 + L) +
               Vector((0, -0.01, 0))]
        bark_tube(pts, 0.05, 0.012, rng, rings=6, radial=6, lump=0.08, mat=peel(7.0 + k), cap=True)
    for k in range(7):
        a = rng.uniform(0, math.tau)
        moss_patch((math.cos(a) * 0.15, 0.04, math.sin(a) * 0.15), rng.uniform(0.03, 0.05), rng)


def tunggul(h, seed):
    def build(rng):
        rng = random.Random(seed)
        C, fr = bark_tube([(0, -0.04, 0), (0.01, h * 0.5, 0), (0, h, 0.01)], 0.2, 0.15, rng, rings=10, radial=16,
                          lump=0.14, ridges=9, flare=0.4, mat=peel(seed * 0.3), cap=False)
        top = C[-1]
        # Heartwood face with rings, open centre for the sapling.
        tlathe([(0.04, 0.0), (0.07, 0.004), (0.1, 0.0), (0.125, 0.006), (0.15, 0.002)], top, Y, "Heart", segs=16)
        tlathe([(0.069, 0.0045), (0.071, 0.0045)], top, Y, "Ring", segs=16)
        tlathe([(0.124, 0.0065), (0.126, 0.0065)], top, Y, "Ring", segs=16)
        tlathe([(0.0, -0.01), (0.04, 0.0)], top, Y, "Ring", segs=10)
        # Broken edge: splinters, tall on the side the tree fell from.
        splinters(top, (0, 1, 0), 0.17, rng, n=11, hmin=0.03, hmax=0.12, lop=1.6)
        # Roots.
        for k in range(5):
            a = k * math.tau / 5 + rng.uniform(-0.3, 0.3)
            d = Vector((math.cos(a), 0, math.sin(a)))
            L = rng.uniform(0.25, 0.4)
            bark_tube([d * 0.12 + Vector((0, 0.1, 0)), d * (0.14 + L * 0.5) + Vector((0, 0.02, 0)),
                       d * (0.14 + L) + Vector((0, -0.01, 0))], 0.07, 0.015, rng, rings=6, radial=7, lump=0.08,
                      mat=peel(seed + k), cap=True)
        # Bracket fungi up one side.
        for k in range(3):
            a = rng.uniform(0, math.tau)
            y = 0.1 + k * h * 0.22
            rr = 0.2 * (1 - 0.25 * y / h)
            c = Vector((math.cos(a) * rr, y, math.sin(a) * rr))
            d = Vector((math.cos(a), 0, math.sin(a)))
            sd = Vector((-d.z, 0, d.x))
            rows_top, rows_bot = [], []
            for j in range(9):
                t = math.pi * j / 8
                e = d * math.sin(t) * 0.06 + sd * math.cos(t) * 0.06
                rows_top.append([c + sd * math.cos(t) * 0.04, c + e + Vector((0, 0.006, 0))])
                rows_bot.append([c + sd * math.cos(t) * 0.04 - Vector((0, 0.012, 0)), c + e - Vector((0, 0.006, 0))])
            surf(rows_top, "FungusTop", (0, 1, 0))
            surf(rows_bot, "Fungus", (0, -1, 0))
        for k in range(8):
            a = rng.uniform(0, math.tau)
            moss_patch((math.cos(a) * 0.2, rng.uniform(0.02, h * 0.4), math.sin(a) * 0.2), rng.uniform(0.03, 0.05), rng)
    return build


PROPS = [("PohonMati", pohon_mati, 0.0, 0.0), ("Tunggul0", tunggul(0.7, 91), 2.0, 0.0),
         ("Tunggul1", tunggul(0.5, 92), 3.5, 0.0), ("Tunggul2", tunggul(0.9, 93), 5.0, 0.0)]
build_bake_export(PROPS, "pohon-mati", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.6,
                  ao_distance=0.3, ao_strength=0.8, normal_res=1024)
