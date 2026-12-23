"""
Aset "Dari Sanggar ke Panggung Terakhir" (components/taman/peta/linimasa/konser.js):
sepuluh ikon kota di atas alas batu, papan konser, papan penunjuk, dudukan
lightstick, dan Panggung Terakhir. Semua berpangkal di kaki, muka ke +z lokal.
Eli tidak digambar dan tidak ada logo grup; tulisan digambar kode.

  Kota<Nama>      alas 0,86 × 0,5 × 0,6 (panel tulisan 0,74 × 0,38 di z 0,303)
                  dengan miniatur di atasnya.
  PapanKonser     papan 0,66 × 0,5, tengah (0; 0,62), muka kertas z 0,032;
                  batang lightstick di puncaknya (nyala dari kode, y 1,06).
  PenunjukJalan   tiang dengan dua papan arah (tulisan dari kode).
  DudukanStick    dudukan kayu lightstick (batangnya dari kode).
  PanggungAkhir   lantai y 0,36, 5,2 × 2,8; kelopak besar di belakang.

  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/kisah_eli.py -- \\
      [--out public/models] [--res 2048] [--samples 64] [--stats 1]
"""
import math
import os
import random
import sys

import bpy  # noqa: F401
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 64))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403
from stasiun_kit import V3, box, cyl  # noqa: E402

K.PAL.update({
    "Granite": ("#8e897e", "stone"), "GraniteDark": ("#6f6b63", "stone"), "Panel": ("#efe4c8", "plaster"),
    "Cedar": ("#6a4c34", "wood_v"), "CedarH": ("#6a4c34", "wood_h"), "CedarDark": ("#3f2c1f", "wood_h"),
    "White": ("#f2ece0", "plaster"), "Cream": ("#ead9b4", "plaster"), "Gold": ("#e0a83a", "plain"),
    "Marble": ("#e6e0d6", "stone"), "RoofRed": ("#9c4a34", "roof"), "RoofDark": ("#5a4a42", "roof"),
    "Glass": ("#4f7f9a", "plain"), "WinDark": ("#3a3430", "plain"), "Grass": ("#6f9440", "plain"),
    "Sea": ("#2f86a0", "plain"), "Foam": ("#dff0ee", "plain"), "Hull": ("#6b3f26", "wood_h"),
    "HullRed": ("#a8382c", "paint"), "Sail": ("#f4ecd8", "cloth"), "Shark": ("#5f86a4", "plain"),
    "Belly": ("#e9e6dc", "plain"), "Croc": ("#5c7f3c", "plain"), "CrocDark": ("#40602c", "plain"),
    "Tooth": ("#fbf6e8", "plain"), "Mouth": ("#b8443c", "plain"), "Bear": ("#2f2622", "plain"),
    "BearSoft": ("#e2b766", "plain"), "Honey": ("#e8a028", "plain"), "Pot": ("#b4643c", "plain"),
    "Keraton": ("#e8eef2", "plaster"), "KeratonBlue": ("#3f6fa0", "paint"), "Steel": ("#b8c0c4", "plain"),
    "CoralA": ("#ee6f5a", "plain"), "CoralB": ("#f2a33c", "plain"), "CoralC": ("#c46ab0", "plain"),
    "FishA": ("#f6c52e", "plain"), "FishB": ("#2b2f48", "plain"), "Vermil": ("#a8382c", "paint"),
    "StageTop": ("#4a3a44", "wood_h"), "StageSide": ("#2c2430", "plain"), "PetalA": ("#f2a9b8", "plain"),
    "PetalB": ("#f7ccd2", "plain"), "PetalEdge": ("#fff0ea", "plain"), "Dark": ("#241d28", "plain"),
})
T = 0.52  # puncak alas


def frus(c, a, b, y0, y1, m, cap=True):
    """Limas terpancung persegi: a, b = (lebar, dalam) bawah dan atas."""
    lo = [V3(c[0] + sx * a[0] / 2, y0, c[1] + sz * a[1] / 2) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    hi = [V3(c[0] + sx * b[0] / 2, y1, c[1] + sz * b[1] / 2) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i, w in enumerate(((0, 0, -1), (1, 0, 0), (0, 0, 1), (-1, 0, 0))):
        j = (i + 1) % 4
        poly([lo[i], lo[j], hi[j], hi[i]], m, want=Vector(w) + Vector((0, 0.01, 0)))
    if cap and min(b) > 1e-3:
        poly(hi, m, want=Y)


def body(pts, radii, m, segs=10, sq=1.0, belly=None, down=Vector((0, -1, 0))):
    """Badan lengkung dengan jari-jari berubah (ikan, buaya, lambung)."""
    pts = [Vector(p) for p in pts]
    n = len(pts)
    rows, u = [], None
    for k, p in enumerate(pts):
        t = (pts[min(k + 1, n - 1)] - pts[max(k - 1, 0)]).normalized()
        r = u if u is not None else Vector((0, 0, 1))
        u = (r - t * r.dot(t)).normalized()
        w = t.cross(u)
        rows.append([p + (u * math.cos(math.tau * i / segs) * sq + w * math.sin(math.tau * i / segs)) * max(radii[k], 1e-3)
                     for i in range(segs)])
    vs = [[bm.verts.new(B(q)) for q in row] for row in rows]
    for j in range(n - 1):
        for i in range(segs):
            i2 = (i + 1) % segs
            c = (rows[j][i] + rows[j + 1][i2]) / 2
            o = c - (pts[j] + pts[j + 1]) / 2
            mm = belly if belly and o.normalized().dot(down) > 0.45 else m
            f = face(bm, [vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]], M(mm), True)
            if f.normal.dot(R(o)) < 0:
                f.normal_flip()


def both(pts, m):
    """Lembar tipis yang terlihat dari dua sisi."""
    n = (Vector(pts[1]) - Vector(pts[0])).cross(Vector(pts[2]) - Vector(pts[0])).normalized()
    poly([Vector(p) + n * 0.0025 for p in pts], m, want=n)
    poly([Vector(p) - n * 0.0025 for p in pts], m, want=-n)


def curve(P, n=5):
    P = [Vector(p) for p in P]
    q = [P[0]] + P + [P[-1]]
    out = []
    for i in range(1, len(q) - 2):
        for k in range(n):
            t = k / n
            a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]


def windows(x0, x1, n, y, z, w, h, m="WinDark", arch=False, sg=1):
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        pts = [V3(x - w / 2, y, z), V3(x + w / 2, y, z), V3(x + w / 2, y + h, z)]
        if arch:
            pts += [V3(x + math.cos(a) * w / 2, y + h + math.sin(a) * w / 2, z) for a in (0.8, math.pi / 2, math.pi - 0.8)]
        pts.append(V3(x - w / 2, y + h, z))
        poly(pts, m, want=V3(0, 0, sg))


def alas(rng, top="Marble"):
    box((0, 0.04, 0), (0.98, 0.08, 0.72), "GraniteDark", bevel=0.015)
    box((0, 0.27, 0), (0.86, 0.4, 0.6), "Granite", bevel=0.018)
    box((0, 0.27, 0.297), (0.78, 0.38, 0.01), "Panel", bevel=0.003)
    for sx in (-1, 1):
        box((sx * 0.405, 0.27, 0.303), (0.018, 0.4, 0.014), "Gold", bevel=0.003)
    box((0, 0.495, 0), (0.92, 0.05, 0.66), top, bevel=0.012)


# ------------------------------------------------------------------ ikon kota
def jakarta(rng):
    alas(rng)
    frus((0, 0), (0.62, 0.5), (0.58, 0.46), T, T + 0.03, "Grass")
    frus((0, 0), (0.26, 0.26), (0.2, 0.2), T + 0.03, T + 0.1, "Marble")
    frus((0, 0), (0.15, 0.15), (0.13, 0.13), T + 0.1, T + 0.14, "Marble")
    frus((0, 0), (0.15, 0.15), (0.36, 0.36), T + 0.14, T + 0.24, "Marble")
    box((0, T + 0.25, 0), (0.37, 0.02, 0.37), "White", bevel=0.004)
    prev = 0.1
    for y0, y1, w in ((0.26, 0.45, 0.068), (0.45, 0.7, 0.052), (0.7, 0.86, 0.046)):
        frus((0, 0), (prev, prev), (w, w), T + y0, T + y1, "Marble")
        prev = w
    frus((0, 0), (0.05, 0.05), (0.13, 0.13), T + 0.86, T + 0.9, "Marble")
    box((0, T + 0.91, 0), (0.135, 0.02, 0.135), "White", bevel=0.003)
    body(curve([(0, T + 0.92, 0), (0.01, T + 0.97, 0), (-0.008, T + 1.03, 0), (0.012, T + 1.1, 0)]),
         [0.05, 0.056, 0.058, 0.057, 0.054, 0.05, 0.045, 0.04, 0.034, 0.028, 0.021, 0.014, 0.008, 0.005, 0.003, 0.001], "Gold", segs=9)


def bandung(rng):
    alas(rng)
    frus((0, 0), (0.86, 0.58), (0.84, 0.56), T, T + 0.02, "Grass")
    y = T + 0.02
    box((0, y + 0.02, 0), (0.78, 0.04, 0.34), "GraniteDark", bevel=0.004)
    box((0, y + 0.13, 0), (0.72, 0.18, 0.24), "White", bevel=0.003)
    for sx in (-1, 1):
        box((sx * 0.31, y + 0.14, 0.02), (0.14, 0.2, 0.32), "White", bevel=0.003)
        frus((sx * 0.31, 0.02), (0.19, 0.38), (0.03, 0.2), y + 0.24, y + 0.33, "RoofDark")
        windows(sx * 0.31 - 0.055, sx * 0.31 + 0.055, 2, y + 0.07, 0.182, 0.032, 0.1, arch=True)
    windows(-0.22, 0.22, 8, y + 0.055, 0.1215, 0.032, 0.06, arch=True)
    windows(-0.22, 0.22, 8, y + 0.15, 0.1215, 0.026, 0.045)
    frus((0, 0), (0.62, 0.32), (0.5, 0.06), y + 0.22, y + 0.33, "RoofDark")
    box((0, y + 0.17, 0.09), (0.16, 0.28, 0.16), "White", bevel=0.003)
    windows(-0.055, 0.055, 1, y + 0.05, 0.1715, 0.07, 0.09, arch=True)
    windows(-0.06, 0.06, 3, y + 0.23, 0.1715, 0.022, 0.05, arch=True)
    frus((0, 0.05), (0.24, 0.26), (0.13, 0.13), y + 0.31, y + 0.38, "RoofDark")
    box((0, y + 0.41, 0.05), (0.12, 0.07, 0.12), "White", bevel=0.003)
    frus((0, 0.05), (0.2, 0.2), (0.07, 0.07), y + 0.44, y + 0.5, "RoofDark")
    box((0, y + 0.52, 0.05), (0.06, 0.05, 0.06), "White", bevel=0.002)
    frus((0, 0.05), (0.11, 0.11), (0.012, 0.012), y + 0.54, y + 0.6, "RoofDark")
    cyl((0, y + 0.59, 0.05), Y, 0.005, 0.2, "Gold", segs=6)
    for k in range(6):
        ball(V3(0, y + 0.625 + k * 0.026, 0.05), 0.0135, "Gold", sub=1)


def jogja(rng):
    alas(rng)
    y = T
    for k, (w, h) in enumerate(((0.5, 0.05), (0.42, 0.05), (0.34, 0.05))):
        box((0, y + h / 2, 0), (w, h, w), "Granite", bevel=0.006)
        y += h
    for w, h in ((0.22, 0.05), (0.18, 0.2), (0.23, 0.035), (0.15, 0.14), (0.19, 0.03)):
        box((0, y + h / 2, 0), (w, h, w), "White", bevel=0.005)
        if h < 0.06:
            box((0, y + h * 0.5, 0), (w + 0.012, 0.01, w + 0.012), "Gold", bevel=0.002)
        elif h > 0.18:
            for sx, sz in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                box((sx * w / 2, y + h / 2, sz * w / 2), (0.07 if sz else 0.008, 0.11, 0.07 if sx else 0.008), "Gold", bevel=0.002)
                box((sx * (w / 2 + 0.003), y + h / 2, sz * (w / 2 + 0.003)), (0.045 if sz else 0.008, 0.08, 0.045 if sx else 0.008), "Vermil", bevel=0.002)
        y += h
    tlathe([(0.075, 0), (0.062, 0.03), (0.07, 0.04), (0.05, 0.05), (0.018, 0.2), (0.024, 0.205), (0.012, 0.215), (0.0, 0.29)], V3(0, y, 0), Y, "White", segs=8, smooth=False)
    tlathe([(0.071, 0.034), (0.073, 0.04), (0.071, 0.046)], V3(0, y, 0), Y, "Gold", segs=8)
    ball(V3(0, y + 0.215, 0), 0.026, "Gold", sub=1)
    tlathe([(0.013, 0.0), (0.0, 0.08)], V3(0, y + 0.23, 0), Y, "Gold", segs=8)


def surabaya(rng):
    alas(rng)
    frus((0, 0), (0.7, 0.48), (0.6, 0.4), T, T + 0.05, "Sea")
    for k in range(7):
        a = k * math.tau / 7
        ball(V3(math.cos(a) * 0.26, T + 0.05, math.sin(a) * 0.16), 0.05, "Foam", sub=1, squash=(1.3, 0.45, 1))
    # Suro (hiu) di kiri, naik melengkung, kepala menghadap kanan.
    P = curve([(0.15, T + 0.05, -0.04), (0.02, T + 0.16, -0.06), (-0.14, T + 0.33, -0.02), (-0.17, T + 0.55, 0.0), (-0.08, T + 0.72, 0.0), (0.05, T + 0.76, 0.0)])
    n = len(P)
    rad = [0.03 + 0.075 * math.sin(math.pi * min(1, (k / (n - 1)) * 0.98) ** 0.8) ** 0.8 for k in range(n)]
    rad[-3:] = [0.05, 0.032, 0.008]
    body(P, rad, "Shark", segs=12, sq=0.85, belly="Belly", down=Vector((0.9, -0.45, 0)))
    both([(-0.2, T + 0.42, 0), (-0.36, T + 0.52, 0), (-0.235, T + 0.57, 0)], "Shark")
    for s in (-1, 1):
        both([(-0.13, T + 0.5, s * 0.06), (-0.06, T + 0.38, s * 0.19), (-0.13, T + 0.41, s * 0.06)], "Shark")
        ball(V3(-0.02, T + 0.775, s * 0.05), 0.011, "Dark", sub=1)
    # Boyo (buaya) di kanan, moncong terbuka ke arah hiu.
    P = curve([(-0.2, T + 0.05, 0.07), (-0.04, T + 0.1, 0.09), (0.12, T + 0.2, 0.05), (0.19, T + 0.38, 0.02), (0.17, T + 0.53, 0.0), (0.1, T + 0.6, 0.0)])
    n = len(P)
    rad = [0.016 + 0.066 * (k / (n - 1)) ** 0.7 for k in range(n)]
    body(P, rad, "Croc", segs=12, belly="BearSoft", down=Vector((-0.9, 0.1, 0)))
    for a0, b0, m in (((0.12, T + 0.63, 0), (-0.045, T + 0.665, 0), "Croc"), ((0.1, T + 0.565, 0), (-0.04, T + 0.55, 0), "Croc")):
        body([Vector(a0).lerp(Vector(b0), t) for t in (0, 0.3, 0.6, 0.9, 1)], [0.05, 0.042, 0.032, 0.026, 0.008], m, segs=10, sq=1.15)
    for k in range(5):
        for s in (-1, 1):
            tlathe([(0.006, 0), (0, 0.022)], V3(0.05 - k * 0.02, T + 0.612, s * 0.026), -Y, "Tooth", segs=4)
    for s in (-1, 1):
        ball(V3(0.1, T + 0.68, s * 0.034), 0.017, "Croc", sub=1)
        ball(V3(0.088, T + 0.686, s * 0.04), 0.009, "Dark", sub=1)
    for k in range(3, len(P) - 2, 2):
        t = (P[k + 1] - P[k - 1]).normalized()
        o = Vector((t.y, -t.x, 0)).normalized()
        c = P[k] + o * rad[k] * 0.92
        tlathe([(0.018, 0), (0, 0.04)], c, o, "CrocDark", segs=5)


def makassar(rng):
    alas(rng)
    frus((0, 0), (0.86, 0.58), (0.84, 0.56), T, T + 0.03, "Sea")
    for k in range(9):
        ball(V3(-0.32 + k * 0.08, T + 0.03, 0.12 + 0.03 * math.sin(k * 2.1)), 0.035, "Foam", sub=1, squash=(1.5, 0.3, 0.7))
    rows = []
    for i in range(11):
        t = i / 10
        x = -0.3 + 0.62 * t
        w = 0.085 * math.sin(math.pi * (0.16 + 0.84 * (1 - t) ** 0.9)) ** 0.6 if t < 1 else 0.003
        top = T + 0.13 + 0.09 * (2 * t - 0.85) ** 2
        rows.append([V3(x, top, w), V3(x, T + 0.075, w * 0.8), V3(x, T + 0.02, 0.0), V3(x, T + 0.075, -w * 0.8), V3(x, top, -w)])
    for s in range(4):
        cols = [[r[s] for r in rows], [r[s + 1] for r in rows]]
        surf(cols, "Hull" if s in (1, 2) else "White", want=(0, 0, 1) if s < 2 else (0, 0, -1))
    surf([[r[0] - V3(0, 0.015, 0) for r in rows], [r[4] - V3(0, 0.015, 0) for r in rows]], "CedarH", want=(0, 1, 0))
    poly(rows[0], "HullRed", want=(-1, 0, 0))
    box((-0.2, T + 0.17, 0), (0.13, 0.07, 0.1), "White", bevel=0.004)
    box((-0.2, T + 0.21, 0), (0.16, 0.012, 0.13), "HullRed", bevel=0.003)
    tube3((0.29, T + 0.2, 0), (0.46, T + 0.27, 0), 0.007, "Cedar", segs=6)
    for x, h in ((0.09, 0.72), (-0.1, 0.62)):
        tube3((x, T + 0.12, 0), (x, T + h, 0), 0.009, "Cedar", segs=6)
        both([(x - 0.012, T + 0.2, 0.012), (x - 0.17, T + 0.22, 0.04), (x - 0.13, T + h * 0.72, 0.03), (x - 0.012, T + h * 0.62, 0.012)], "Sail")
        both([(x - 0.012, T + h * 0.64, 0.01), (x - 0.12, T + h * 0.75, 0.028), (x - 0.008, T + h - 0.01, 0.01)], "Sail")
    for k in range(3):
        a = 0.3 + k * 0.075
        both([(a, T + 0.2 + k * 0.031, 0), (0.1 + k * 0.004, T + 0.6 + k * 0.045, 0.004), (a - 0.12, T + 0.25 + k * 0.05, 0.05)], "Sail")
    both([(0.09, T + 0.72, 0), (0.09, T + 0.78, 0), (0.02, T + 0.75, 0.01)], "HullRed")
    tube3((0.09, T + 0.7, 0), (0.09, T + 0.79, 0), 0.004, "Cedar", segs=5)


def balikpapan(rng):
    alas(rng)
    frus((0, 0), (0.8, 0.52), (0.72, 0.46), T, T + 0.035, "Grass")
    y = T + 0.03
    ball(V3(0, y + 0.2, 0), 0.2, "Bear", sub=3, squash=(0.95, 1.05, 0.85))
    ball(V3(0, y + 0.47, 0.03), 0.145, "Bear", sub=3, squash=(1.08, 0.95, 0.95))
    ball(V3(0, y + 0.44, 0.145), 0.07, "BearSoft", sub=2, squash=(1.1, 0.8, 0.8))
    ball(V3(0, y + 0.465, 0.2), 0.022, "Dark", sub=2, squash=(1.3, 0.9, 0.7))
    for s in (-1, 1):
        ball(V3(s * 0.12, y + 0.575, 0.0), 0.042, "Bear", sub=2, squash=(1, 1, 0.6))
        ball(V3(s * 0.12, y + 0.575, 0.018), 0.026, "BearSoft", sub=2, squash=(1, 1, 0.5))
        ball(V3(s * 0.058, y + 0.505, 0.158), 0.013, "Tooth", sub=2)
        ball(V3(s * 0.057, y + 0.505, 0.168), 0.008, "Dark", sub=2)
        body(curve([(s * 0.15, y + 0.32, 0.03), (s * 0.2, y + 0.22, 0.12), (s * 0.09, y + 0.2, 0.2)]), [0.06] * 6 + [0.055] * 4 + [0.03], "Bear", segs=10)
        body(curve([(s * 0.12, y + 0.08, 0.08), (s * 0.17, y + 0.07, 0.2)]), [0.08, 0.08, 0.078, 0.074, 0.066, 0.02], "Bear", segs=10)
        ball(V3(s * 0.172, y + 0.075, 0.222), 0.04, "BearSoft", sub=2, squash=(1, 1.1, 0.35))
    body(curve([(-0.11, y + 0.36, 0.125), (-0.06, y + 0.3, 0.168), (0, y + 0.275, 0.18), (0.06, y + 0.3, 0.168), (0.11, y + 0.36, 0.125)]),
         [0.004] + [0.022] * 19 + [0.004], "BearSoft", segs=8, sq=0.6)
    tlathe([(0.0, 0), (0.055, 0.0), (0.075, 0.035), (0.075, 0.075), (0.055, 0.105), (0.062, 0.118), (0.05, 0.118)], V3(0, y + 0.08, 0.235), Y, "Pot", segs=16)
    tlathe([(0.0, 0.11), (0.052, 0.11)], V3(0, y + 0.08, 0.235), Y, "Honey", segs=16)
    ball(V3(0.045, y + 0.165, 0.29), 0.018, "Honey", sub=2, squash=(0.8, 1.7, 0.6))


def semarang(rng):
    alas(rng)
    frus((0, 0), (0.86, 0.58), (0.84, 0.56), T, T + 0.02, "Grass")
    y = T + 0.02
    for lvl in range(2):
        y0 = y + lvl * 0.13
        box((0, y0 + 0.065, -0.02), (0.68, 0.13, 0.3), "Cream", bevel=0.002)
        windows(-0.2, 0.2, 7, y0 + 0.022, 0.1315, 0.036, 0.06, arch=True)
        for sx in (-1, 1):
            windows(sx * 0.25 - 0.09 * (sx < 0), sx * 0.25 + 0.09 * (sx > 0), 2, y0 + 0.022, 0.1315, 0.03, 0.06, arch=True)
        box((0, y0 + 0.128, -0.015), (0.71, 0.012, 0.33), "White", bevel=0.002)
    frus((0, -0.02), (0.74, 0.36), (0.56, 0.04), y + 0.265, y + 0.42, "RoofRed")
    for k in (-0.24, 0.24):
        frus((k, 0.1), (0.07, 0.09), (0.004, 0.05), y + 0.3, y + 0.38, "RoofRed")
    for sx in (-1, 1):
        x = sx * 0.14
        box((x, y + 0.2, 0.13), (0.12, 0.4, 0.12), "Cream", bevel=0.003)
        windows(x - 0.05, x + 0.05, 1, y + 0.03, 0.1915, 0.05, 0.09, arch=True)
        windows(x - 0.05, x + 0.05, 2, y + 0.19, 0.1915, 0.028, 0.06, arch=True)
        box((x, y + 0.405, 0.13), (0.14, 0.014, 0.14), "White", bevel=0.002)
        tlathe([(0.058, 0), (0.058, 0.085), (0.068, 0.09), (0.07, 0.1), (0.074, 0.12), (0.06, 0.165), (0.028, 0.195), (0.012, 0.215), (0.009, 0.25), (0, 0.29)], V3(x, y + 0.41, 0.13), Y, "Cream", segs=8, smooth=False)
        tlathe([(0.0705, 0.1), (0.0765, 0.12), (0.0625, 0.165), (0.03, 0.197), (0.014, 0.217)], V3(x, y + 0.411, 0.13), Y, "RoofRed", segs=8, smooth=False)
        for k in range(8):
            a = (k + 0.5) * math.tau / 8
            o = V3(math.cos(a), 0, math.sin(a))
            tbox(V3(x, y + 0.455, 0.13) + o * 0.054, o.cross(Y), Y, o, (0.02, 0.05, 0.004), "WinDark")
    poly([V3(-0.08, y + 0.27, 0.133), V3(0.08, y + 0.27, 0.133), V3(0.0, y + 0.37, 0.133)], "Cream", want=Z)
    windows(-0.02, 0.02, 1, y + 0.285, 0.1345, 0.024, 0.03, arch=True)


def solo(rng):
    alas(rng)
    frus((0, 0), (0.8, 0.54), (0.78, 0.52), T, T + 0.02, "Grass")
    y = T + 0.02
    # Panggung Sanggabuwana: menara segi delapan, putih-biru.
    c = V3(-0.13, y, 0)
    tlathe([(0.15, 0), (0.15, 0.04), (0.125, 0.05), (0.105, 0.52), (0.13, 0.53), (0.13, 0.55), (0.1, 0.56)], c, Y, "Keraton", segs=8, smooth=False, cap=True)
    for h, r in ((0.05, 0.1275), (0.2, 0.121), (0.36, 0.1145), (0.5, 0.109)):
        tlathe([(r, h - 0.009), (r + 0.004, h), (r, h + 0.009)], c, Y, "KeratonBlue", segs=8, smooth=False)
    for k in range(8):
        a = (k + 0.5) * math.tau / 8
        o = V3(math.cos(a), 0, math.sin(a))
        for h in (0.13, 0.285, 0.43):
            r = 0.125 - (h - 0.05) * 0.0425
            tbox(c + Y * h + o * r * 0.926, o.cross(Y), Y, o, (0.03, 0.07, 0.006), "KeratonBlue")
        p = V3(math.cos(a + math.tau / 16), 0, math.sin(a + math.tau / 16))
        tube3(c + Y * 0.55 + p * 0.09, c + Y * 0.67 + p * 0.09, 0.006, "KeratonBlue", segs=5)
    tlathe([(0.15, 0.665), (0.152, 0.675), (0.1, 0.715), (0.045, 0.78), (0.012, 0.83), (0, 0.84)], c, Y, "RoofDark", segs=8, smooth=False, cap=True)
    tube3(c + Y * 0.83, c + Y * 0.93, 0.004, "Gold", segs=5)
    body(curve([c + V3(-0.055, 0.9, 0), c + V3(-0.02, 0.915, 0), c + V3(0.02, 0.9, 0), c + V3(0.055, 0.925, 0)], 4), [0.002] + [0.008] * 10 + [0.012, 0.003], "Gold", segs=6)
    # Pendapa joglo di sampingnya.
    x = 0.21
    box((x, y + 0.02, 0.04), (0.34, 0.04, 0.32), "Granite", bevel=0.004)
    for sx in (-1, 0, 1):
        for sz in (-1, 1):
            tube3((x + sx * 0.14, y + 0.04, 0.04 + sz * 0.13), (x + sx * 0.14, y + 0.17, 0.04 + sz * 0.13), 0.009, "Cedar", segs=6)
    frus((x, 0.04), (0.42, 0.4), (0.2, 0.18), y + 0.165, y + 0.22, "RoofRed")
    frus((x, 0.04), (0.2, 0.18), (0.13, 0.02), y + 0.22, y + 0.35, "RoofRed")
    poly([V3(x + sx * 0.21, y + 0.166, 0.04 + sz * 0.2) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], "CedarDark", want=-Y)


def tangerang(rng):
    alas(rng)
    frus((0, 0), (0.86, 0.58), (0.84, 0.56), T, T + 0.02, "Granite")
    y = T + 0.02
    # Gedung konvensi: atap baja melengkung panjang di atas dinding kaca.
    A = [(-0.4 + 0.8 * i / 16) for i in range(17)]
    h = lambda x: y + 0.2 + 0.13 * math.cos(x / 0.4 * 1.25) + 0.02 * math.sin(x * 22)
    zf, zb = 0.2, -0.22
    surf([[V3(x, h(x), zf + 0.05) for x in A], [V3(x, h(x) + 0.03, 0) for x in A], [V3(x, h(x), zb) for x in A]], "Steel", want=(0, 1, 0))
    surf([[V3(x, h(x) - 0.018, zf + 0.05) for x in A], [V3(x, h(x) - 0.018, zb) for x in A]], "White", want=(0, -1, 0))
    surf([[V3(x, h(x), zf + 0.05) for x in A], [V3(x, h(x) - 0.018, zf + 0.05) for x in A]], "White", want=(0, 0, 1), smooth=False)
    B_ = [x * 0.93 for x in A]
    surf([[V3(x, h(x) - 0.018, zf) for x in B_], [V3(x, y, zf) for x in B_]], "Glass", want=(0, 0, 1), smooth=False)
    surf([[V3(x, h(x) - 0.018, zb) for x in B_], [V3(x, y, zb) for x in B_]], "White", want=(0, 0, -1), smooth=False)
    for sx in (-1, 1):
        x = sx * 0.372
        poly([V3(x, y, zf), V3(x, y, zb), V3(x, h(x) - 0.018, zb), V3(x, h(x) - 0.018, zf)], "White", want=(sx, 0, 0))
    for i in range(1, 16):
        tube3((B_[i], y, zf + 0.004), (B_[i], h(B_[i]) - 0.02, zf + 0.004), 0.004, "White", segs=4)
    for k in (0.08, 0.16):
        box((0, y + k, zf + 0.004), (0.74, 0.006, 0.006), "White")
    box((0, y + 0.1, zf + 0.06), (0.24, 0.014, 0.13), "Vermil", bevel=0.003)
    for sx in (-1, 1):
        tube3((sx * 0.1, y, zf + 0.11), (sx * 0.1, y + 0.1, zf + 0.11), 0.006, "Steel", segs=6)
    for x in (-0.33, -0.22, 0.22, 0.33):
        tube3((x, y, 0.265), (x, y + 0.13, 0.265), 0.003, "Steel", segs=4)
        both([(x, y + 0.13, 0.265), (x + 0.05, y + 0.12, 0.27), (x + 0.05, y + 0.09, 0.27), (x, y + 0.095, 0.265)], rng.choice(["Vermil", "Gold", "Glass"]))


def manado(rng):
    alas(rng)
    frus((0, 0), (0.8, 0.52), (0.72, 0.46), T, T + 0.05, "Sea")
    def coral(c, m, n, h):
        for k in range(n):
            a = k * math.tau / n + rng.uniform(-0.2, 0.2)
            tip = Vector(c) + V3(math.cos(a) * h * 0.45, h * rng.uniform(0.8, 1.1), math.sin(a) * h * 0.3)
            mid = Vector(c).lerp(tip, 0.55) + V3(0, h * 0.08, 0)
            polytube([c, mid, tip], 0.017, m, segs=6, r_end=0.009)
            ball(tip, 0.013, m, sub=1)
            t2 = mid + V3(math.cos(a + 0.8) * h * 0.25, h * 0.3, math.sin(a + 0.8) * h * 0.2)
            polytube([mid, t2], 0.012, m, segs=5, r_end=0.007)
            ball(t2, 0.01, m, sub=1)
    coral(V3(-0.24, T + 0.04, -0.05), "CoralA", 6, 0.36)
    coral(V3(0.26, T + 0.04, -0.08), "CoralC", 6, 0.3)
    coral(V3(0.06, T + 0.04, -0.12), "CoralB", 5, 0.2)
    for x, z, r, m in ((-0.08, 0.13, 0.07, "CoralB"), (0.24, 0.12, 0.06, "CoralA"), (-0.28, 0.14, 0.05, "CoralC")):
        ball(V3(x, T + 0.05, z), r, m, sub=2, squash=(1.1, 0.7, 1), rng=rng, rough=0.05)
    def fish(c, s, d, a, b):
        c = Vector(c)
        F = lambda x, y, z=0: c + V3(x * s * d, y * s, z * s)
        for x0, x1, m in ((-0.5, -0.32, a), (-0.32, -0.18, b), (-0.18, 0.12, a), (0.12, 0.28, b), (0.28, 0.5, a)):
            rows = []
            for i in range(4):
                x = x0 + (x1 - x0) * i / 3
                r = max(0.0, 1 - (x / 0.505) ** 2) ** 0.62
                rows.append([F(x, 0.4 * r * math.sin(t), 0.13 * r * math.cos(t)) for t in [math.tau * k / 14 for k in range(15)]])
            for k in range(14):
                t = math.tau * (k + 0.5) / 14
                surf([[r[k] for r in rows], [r[k + 1] for r in rows]], m, want=(0, math.sin(t), math.cos(t) * 3))
        both([F(-0.45, 0.05), F(-0.78, 0.3), F(-0.7, 0), F(-0.78, -0.3), F(-0.45, -0.05)], a)
        both([F(0.2, 0.34), F(-0.2, 0.62), F(-0.42, 0.55), F(-0.35, 0.24)], b)
        both([F(0.1, -0.36), F(-0.2, -0.6), F(-0.38, -0.5), F(-0.32, -0.26)], b)
        for sz in (-1, 1):
            ball(F(0.33, 0.07, sz * 0.085), 0.035 * s, "Tooth", sub=1)
            ball(F(0.34, 0.07, sz * 0.105), 0.022 * s, "Dark", sub=1)
    tube3((0.0, T + 0.04, -0.02), (0.0, T + 0.42, -0.02), 0.006, "Glass", segs=6)
    fish((0.0, T + 0.52, 0.0), 0.36, 1, "FishA", "FishB")
    tube3((0.2, T + 0.04, 0.05), (0.2, T + 0.33, 0.05), 0.005, "Glass", segs=6)
    fish((0.2, T + 0.36, 0.06), 0.17, -1, "CoralA", "Belly")
    tube3((-0.2, T + 0.04, 0.09), (-0.2, T + 0.25, 0.09), 0.005, "Glass", segs=6)
    fish((-0.2, T + 0.28, 0.1), 0.15, 1, "Glass", "FishA")


# ------------------------------------------------------------------ papan
def papan_konser(rng):
    for sx in (-1, 1):
        rock(V3(sx * 0.36, 0.02, 0), (0.075, 0.05, 0.07), "GraniteDark", rng, sub=1, rough=0.15, flat=0.4)
        box((sx * 0.36, 0.46, 0), (0.05, 0.92, 0.05), "Cedar", bevel=0.007)
        box((sx * 0.36, 0.925, 0), (0.066, 0.018, 0.066), "Gold", bevel=0.004)
    box((0, 0.62, 0), (0.7, 0.54, 0.03), "CedarDark", bevel=0.006)
    box((0, 0.62, 0.0225), (0.66, 0.5, 0.016), "Panel", bevel=0.003)
    for sy in (-1, 1):
        box((0, 0.62 + sy * 0.262, 0.024), (0.7, 0.026, 0.028), "Vermil", bevel=0.005)
    # Atap kecil dan dudukan lightstick.
    for sz in (-1, 1):
        n = V3(0, 0.87, sz * 0.5).normalized()
        tbox(V3(0, 0.955, sz * 0.05), X, V3(0, -0.5 * 1, sz * 0.87).normalized(), n, (0.9, 0.13, 0.016), "RoofDark", bevel=0.004)
    box((0, 0.992, 0), (0.92, 0.024, 0.032), "CedarDark", bevel=0.005)
    tlathe([(0.035, 0), (0.035, 0.02), (0.022, 0.03), (0.022, 0.075)], V3(0, 1.0, 0), Y, "Gold", segs=12, cap=True)


def penunjuk(rng):
    rock(V3(0, 0.02, 0), (0.13, 0.07, 0.12), "GraniteDark", rng, sub=2, rough=0.12, flat=0.3)
    box((0, 0.62, 0), (0.07, 1.24, 0.07), "Cedar", bevel=0.009)
    frus((0, 0), (0.1, 0.1), (0.01, 0.01), 1.24, 1.31, "Vermil")
    for y, s in ((1.02, 1), (0.76, -1)):
        pts = [(-0.34, -0.09), (0.3, -0.09), (0.4, 0), (0.3, 0.09), (-0.34, 0.09)]
        for z, w in ((0.062, 1), (0.036, -1)):
            poly([V3(px * s, y + py, z) for px, py in pts], "Panel" if w > 0 else "CedarDark", want=(0, 0, w))
        for a, b in zip(pts, pts[1:] + pts[:1]):
            mid = V3((a[0] + b[0]) / 2 * s, (a[1] + b[1]) / 2, 0)
            poly([V3(a[0] * s, y + a[1], 0.062), V3(b[0] * s, y + b[1], 0.062), V3(b[0] * s, y + b[1], 0.036), V3(a[0] * s, y + a[1], 0.036)], "CedarDark", want=mid)


def dudukan(rng):
    hexp(V3(0, 0, 0), 0.26, 0.25, 0.0, 0.05, "GraniteDark")
    tlathe([(0.12, 0.05), (0.1, 0.07), (0.055, 0.12), (0.045, 0.42), (0.09, 0.47), (0.12, 0.49), (0.12, 0.52), (0.04, 0.525), (0.04, 0.49)], V3(0, 0, 0), Y, "Cedar", segs=16)
    tlathe([(0.122, 0.495), (0.127, 0.505), (0.122, 0.515)], V3(0, 0, 0), Y, "Gold", segs=16)


# ------------------------------------------------------------------ panggung terakhir
def panggung(rng):
    W, D, H = 5.2, 2.8, 0.36
    box((0, 0.03, 0), (W + 0.5, 0.06, D + 0.5), "GraniteDark", bevel=0.02)
    box((0, H / 2 + 0.02, 0), (W, H - 0.04, D), "StageSide", bevel=0.01)
    n = 22
    for i in range(n):
        z = -D / 2 + (i + 0.5) * D / n
        box((0, H - 0.012, z), (W + 0.06, 0.024, D / n - 0.008), "StageTop", bevel=0.004)
    box((0, H - 0.02, D / 2 + 0.035), (W + 0.1, 0.05, 0.03), "Gold", bevel=0.006)
    # Lidah panggung ke arah penonton.
    box((0, H / 2, D / 2 + 0.75), (1.1, H - 0.02, 1.5), "StageSide", bevel=0.01)
    for i in range(12):
        box((0, H - 0.012, D / 2 + 0.06 + i * 0.125), (1.16, 0.024, 0.117), "StageTop", bevel=0.004)
    tlathe([(0.95, 0.0), (0.95, H - 0.03), (0.98, H - 0.02), (0.98, H + 0.004), (0.0, H + 0.004)], V3(0, 0, D / 2 + 1.75), Y, "StageTop", segs=36, smooth=False)
    tlathe([(0.99, H - 0.035), (1.005, H - 0.02), (0.99, H - 0.005)], V3(0, 0, D / 2 + 1.75), Y, "Gold", segs=36)
    # Tangga di dua sisi.
    for sx in (-1, 1):
        for k in range(3):
            box((sx * (W / 2 + 0.14 + 0.2 * k), (H - 0.09 * (k + 1)) / 2, 0.4), (0.22, H - 0.09 * (k + 1), 0.9), "Granite", bevel=0.008)
    # Lima kelopak aprikot besar: latar panggung, tengah paling tinggi.
    zc = -D / 2 + 0.3
    for k, a in enumerate((-1.18, 1.18, -0.6, 0.6, 0.0)):
        L = 2.75 - 0.36 * abs(a)
        w = 0.8
        dz = -0.03 + 0.055 * k
        ax = V3(math.sin(a), math.cos(a), 0)
        side = V3(math.cos(a), -math.sin(a), 0)
        base = V3(math.sin(a) * 0.35, H + 0.05, zc + dz)
        N = 22
        prof = []
        for i in range(N + 1):
            t = i / N
            ww = w * math.sin(math.pi * t ** 0.82) ** 0.72 * (0.55 + 0.45 * t) if 0 < t < 1 else 0.02
            prof.append((t * L - (0.1 if t == 1 else 0), ww))
        # Tiap lapis mengecil ke tengah kelopak: tepi terang, isi makin merah muda.
        for m, k0, h0, h1, off in (("PetalEdge", 1.0, 0.0, 1.0, 0.0), ("PetalB", 0.93, 0.03, 0.975, 0.02), ("PetalA", 0.6, 0.06, 0.84, 0.036)):
            rows = [[base + ax * (h * (h1 - h0) + h0 * L) + side * (ww * k0 * s) + Z * (off + 0.16 * (h / L) ** 2 - 0.1 * s * s * (ww / w)) for h, ww in prof]
                    for s in (-1, -0.5, 0, 0.5, 1)]
            surf(rows, m, want=(0, 0, 1))
            if k0 == 1.0:
                surf([[p - Z * 0.05 for p in r] for r in rows], "PetalB", want=(0, 0, -1))
                for r_ in (rows[0], rows[-1]):
                    surf([r_, [p - Z * 0.05 for p in r_]], "PetalEdge", want=side * (-1 if r_ is rows[0] else 1))
    tlathe([(0.42, 0), (0.42, 0.05), (0.36, 0.09), (0, 0.11)], V3(0, H + 0.12, zc + 0.3), Z, "Gold", segs=28)
    # Menara lampu di kiri dan kanan.
    for sx in (-1, 1):
        x = sx * (W / 2 - 0.2)
        for dx, dz in ((-0.11, -0.11), (0.11, -0.11), (0.11, 0.11), (-0.11, 0.11)):
            tube3((x + dx, H, zc + dz), (x + dx, 2.7, zc + dz), 0.02, "Steel", segs=6)
        for i in range(7):
            y0, y1 = H + 0.05 + i * 0.325, H + 0.05 + (i + 1) * 0.325
            for dz in (-0.11, 0.11):
                tube3((x - 0.11, y0 if i % 2 else y1, zc + dz), (x + 0.11, y1 if i % 2 else y0, zc + dz), 0.011, "Steel", segs=5)
            for dx in (-0.11, 0.11):
                tube3((x + dx, y0 if i % 2 else y1, zc - 0.11), (x + dx, y1 if i % 2 else y0, zc + 0.11), 0.011, "Steel", segs=5)
        box((x, 2.72, zc), (0.34, 0.05, 0.34), "Dark", bevel=0.008)
        for k in range(3):
            c = V3(x - sx * 0.02, 2.5 - k * 0.42, zc + 0.2)
            d = V3(-sx * 0.45, -0.4, 1).normalized()
            tlathe([(0.05, -0.1), (0.075, -0.08), (0.085, 0.06), (0.095, 0.1), (0.08, 0.1)], c, d, "Dark", segs=14, cap=True)
            tlathe([(0.0, 0.085), (0.08, 0.085)], c, d, "PetalEdge", segs=14)
        box((sx * (W / 2 - 0.55), H + 0.3, D / 2 - 0.35), (0.42, 0.6, 0.36), "Dark", bevel=0.02)
        for yy, r in ((0.17, 0.13), (0.45, 0.085)):
            tlathe([(r, 0), (r * 0.9, 0.014), (r * 0.35, -0.004), (0, 0.01)], V3(sx * (W / 2 - 0.55), H + yy, D / 2 - 0.172), Z, "StageSide", segs=20)
    # Satu mikrofon di ujung lidah, tanpa siapa-siapa.
    c = V3(0, H + 0.004, D / 2 + 1.75)
    tlathe([(0.0, 0.016), (0.1, 0.012), (0.11, 0)], c, Y, "Dark", segs=20)
    tube3(c, c + Y * 0.6, 0.008, "Steel", segs=8)
    tube3(c + V3(0, 0.6, 0), c + V3(0, 0.66, 0.045), 0.012, "Dark", segs=8)
    ball(c + V3(0, 0.672, 0.054), 0.022, "Steel", sub=2)
    for k in (-1, 0, 1):
        both([c + V3(0.0, 0.5, 0.01), c + V3(0.02 + 0.02 * k, 0.36 - 0.03 * abs(k), 0.02 + 0.01 * k), c + V3(0.05 + 0.02 * k, 0.37, 0.02)], "Vermil")


CITY = [("Jakarta", jakarta), ("Bandung", bandung), ("Jogja", jogja), ("Surabaya", surabaya), ("Makassar", makassar),
        ("Balikpapan", balikpapan), ("Semarang", semarang), ("Solo", solo), ("Tangerang", tangerang), ("Manado", manado)]
if __name__ == "__main__":
    build_bake_export([(f"Kota{n}", f, k * 1.6, 0.0) for k, (n, f) in enumerate(CITY)], "kisah-kota", OUT, RES, SAMPLES, scene,
                      stats=bool(arg("--stats", "")), unit=0.6, ao_distance=0.25, ao_strength=0.8, normal=False) if arg("--set", "kota") == "kota" else \
        build_bake_export([("PapanKonser", papan_konser, 0.0, 0.0), ("PenunjukJalan", penunjuk, 1.6, 0.0), ("DudukanStick", dudukan, 2.8, 0.0), ("PanggungAkhir", panggung, 8.0, 0.0)],
                          "kisah-panggung", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.8, ao_distance=0.5, ao_strength=0.8, normal=False)
