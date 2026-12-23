"""
Ruang dalam Gedung Teater (Pulau Tunas), warna + AO terpanggang; lampunya
real-time di halaman karena adegannya padam lalu menyala.
Ukuran sama dengan src/components/taman/teater/layout.js. Koordinat three.js.

  RuangTeater     lantai berundak, dinding papan, balkon, langit-langit petak
  PanggungTeater  lantai panggung, tangga, bingkai kayu, kelir latar
  KursiTeater     satu kursi lipat berlapis merah (di-instance)
  LenteraTeater   lentera kertas gantung

  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/teater.py -- \\
      [--out public/models] [--res 3072] [--samples 48] [--stats 1]
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 3072))
SAMPLES = int(arg("--samples", 48))
SET = arg("--set", "ruang")
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403
from stasiun_kit import V3, box, cyl  # noqa: E402

K.PAL.update({
    "Floor": ("#6b4a33", "wood_h"), "FloorB": ("#62422d", "wood_h"), "Riser": ("#3f2a1e", "wood_h"),
    "Panel": ("#7a4f36", "wood_v"), "PanelB": ("#6e4630", "wood_v"), "Beam": ("#3a251a", "wood_h"), "Post": ("#3a251a", "wood_v"),
    "Paper": ("#e6d3b0", "plaster"), "Ceil": ("#54392a", "wood_h"), "CeilP": ("#8a6446", "wood_v"),
    "Stage": ("#9a6c48", "wood_h"), "StageB": ("#90643f", "wood_h"), "Apron": ("#2f2026", "plain"),
    "Red": ("#8c2f36", "cloth"), "RedD": ("#5e1f27", "cloth"), "Gold": ("#c9973f", "plain"), "Dark": ("#231a20", "plain"),
    "Back": ("#33283f", "cloth"), "PetalA": ("#d98a9c", "plain"), "PetalB": ("#efc0c8", "plain"), "Glow": ("#fff0d2", "plain"),
    "Cap": ("#2b1d17", "plain"), "Door": ("#4a2f20", "wood_v"),
})
ROWS = [1.1, 2.3, 3.5, 4.7, 5.9]


def papan(x0, x1, z0, z1, y, a, b, w=0.24):
    """Lantai papan memanjang ke x, selang-seling dua warna."""
    n = max(1, round((z1 - z0) / w))
    for i in range(n):
        d = (z1 - z0) / n
        box(((x0 + x1) / 2, y - 0.02, z0 + (i + 0.5) * d), (x1 - x0, 0.04, d - 0.008), a if i % 3 else b)


def kelopak(c, s, m, up=1):
    """Lima kelopak aprikot timbul, menghadap +z."""
    x, y, z = c
    for k in range(5):
        a = math.tau * k / 5
        ax, ay = math.sin(a), math.cos(a) * up
        tlathe([(0.0, 0.05 * s), (0.3 * s, 0.04 * s), (0.42 * s, 0.0)], V3(x + ax * 0.52 * s, y + ay * 0.52 * s, z), Z, m, segs=18)
    tlathe([(0.0, 0.1 * s), (0.17 * s, 0.07 * s), (0.2 * s, 0.0)], V3(x, y, z), Z, "Gold", segs=16)


def ruang(rng):
    X0, X1, Z0, Z1, H = -7, 7, -9.5, 9, 6.6
    # Lantai: datar di depan, lima undakan, lalu lantai belakang.
    edges = [-2.3] + [z - 0.62 for z in ROWS[1:]] + [ROWS[-1] + 0.62, Z1]
    ys = [0.2 * i for i in range(5)] + [1.0]
    for i, y in enumerate(ys):
        papan(X0, X1, edges[i], edges[i + 1], y, "Floor", "FloorB")
        if i:
            box((0, y - 0.11, edges[i] + 0.012), (14, 0.2, 0.024), "Riser")
            box((0, y - 0.006, edges[i] + 0.02), (14, 0.03, 0.06), "Gold")
    # Dinding: panel kayu di bawah, kertas di atas, tiang tiap 1,6.
    for sx in (-1, 1):
        x = sx * 7
        n = 36
        for i in range(n):
            z = Z0 + (i + 0.5) * (Z1 - Z0) / n
            box((x, 1.3, z), (0.08, 2.6, (Z1 - Z0) / n - 0.012), "Panel" if i % 2 else "PanelB")
        box((x, 4.6, (Z0 + Z1) / 2), (0.04, 4.0, Z1 - Z0), "Paper")
        for y, h in ((0.12, 0.24), (2.62, 0.14), (4.5, 0.08), (6.45, 0.3)):
            box((x - sx * 0.03, y, (Z0 + Z1) / 2), (0.16, h, Z1 - Z0), "Beam", bevel=0.01)
        for i in range(12):
            box((x - sx * 0.04, H / 2, Z0 + 0.1 + i * 1.66), (0.18, H, 0.16), "Post", bevel=0.012)
        # Balkon samping dengan pagar.
        bx, w = sx * 6.32, 1.36
        for i in range(6):
            box((sx * (5.76 + i * w / 6), 3.32, 3.0), (w / 6 - 0.01, 0.06, 9.0), "FloorB")
        box((sx * 5.68, 3.26, 3.0), (0.14, 0.3, 9.1), "Beam", bevel=0.015)
        box((sx * 5.6, 3.26, 3.0), (0.02, 0.07, 9.1), "Gold")
        box((bx, 3.3, -1.5), (1.36, 0.22, 0.12), "Beam", bevel=0.01)
        box((sx * 5.68, 4.12, 3.0), (0.1, 0.07, 9.1), "Beam", bevel=0.015)
        box((sx * 5.68, 3.52, 3.0), (0.06, 0.05, 9.1), "Beam")
        for i in range(46):
            box((sx * 5.68, 3.8, -1.45 + i * 0.198), (0.035, 0.56, 0.035), "Post")
        for z in (-1.2, 1.7, 4.6, 7.2):
            box((sx * 5.75, 1.62, z), (0.17, 3.24, 0.17), "Post", bevel=0.018)
            box((sx * 5.68, 3.8, z), (0.12, 0.8, 0.12), "Post", bevel=0.012)
            for s in (-1, 1):
                beam(V3(sx * 5.75, 2.72, z), V3(sx * 5.75, 3.14, z + s * 0.42), 0.07, 0.07, "Beam")
        # Kain merah digantung di antara tiang balkon.
        for z0, z1 in ((-1.1, 1.6), (1.8, 4.5), (4.7, 7.1)):
            rows = []
            for j in range(4):
                rows.append([V3(sx * (5.62 - 0.03 * math.sin(math.pi * 3 * i / 14)), 3.1 - (0.1 + 0.3 * math.sin(math.pi * i / 14)) * j / 3, z0 + (z1 - z0) * i / 14) for i in range(15)])
            surf(rows, "Red", want=(-sx, 0, 0))
    # Dinding belakang dan pintu masuk.
    for i in range(28):
        x = -7 + (i + 0.5) * 0.5
        lo = 3.45 if abs(x) < 1.0 else 1.0
        box((x, (lo + 3.7) / 2, Z1), (0.488, 3.7 - lo, 0.08), "Panel" if i % 2 else "PanelB")
    box((0, 5.15, Z1), (14, 2.9, 0.05), "Paper")
    for y in (1.1, 3.7, 6.45):
        if y < 2:
            for s in (-1, 1):
                box((s * 4.05, y, Z1 - 0.05), (5.9, 0.2, 0.12), "Beam", bevel=0.01)
        else:
            box((0, y, Z1 - 0.05), (14, 0.2, 0.12), "Beam", bevel=0.01)
    for s in (-1, 1):
        box((s * 0.52, 2.2, Z1 - 0.02), (1.0, 2.4, 0.07), "Door", bevel=0.01)
        for y in (1.5, 2.2, 2.9):
            box((s * 0.52, y, Z1 - 0.07), (0.94, 0.07, 0.04), "Beam")
        box((s * 1.12, 2.3, Z1 - 0.06), (0.18, 2.6, 0.2), "Post", bevel=0.015)
        tlathe([(0.035, 0), (0.03, 0.02), (0, 0.025)], V3(s * 0.1, 2.1, Z1 - 0.1), V3(0, 0, -1), "Gold", segs=12)
    box((0, 3.52, Z1 - 0.06), (2.5, 0.2, 0.22), "Post", bevel=0.015)
    # Langit-langit petak kayu.
    box((0, H + 0.12, -0.25), (14, 0.05, 18.5), "CeilP")
    for i in range(9):
        box((-7 + i * 1.75, H, -0.25), (0.14, 0.2, 18.5), "Ceil", bevel=0.01)
    for i in range(12):
        box((0, H - 0.01, -9.4 + i * 1.66), (14, 0.18, 0.14), "Ceil", bevel=0.01)
    for z in (0.5, 4.0):
        for k in range(24):
            a, b = math.tau * k / 24, math.tau * (k + 1) / 24
            beam(V3(math.sin(a) * 1.5, H - 0.42, z + math.cos(a) * 1.5), V3(math.sin(b) * 1.5, H - 0.42, z + math.cos(b) * 1.5), 0.09, 0.14, "Beam")
        for k in range(4):
            a = math.tau * (k + 0.5) / 4
            tube3(V3(math.sin(a) * 1.5, H - 0.38, z + math.cos(a) * 1.5), V3(math.sin(a) * 1.2, H, z + math.cos(a) * 1.2), 0.012, "Cap", segs=6)
    # Rel lampu sorot di atas penonton.
    tube3(V3(-4.4, 5.6, -0.6), V3(4.4, 5.6, -0.6), 0.035, "Cap", segs=8)
    for i in range(7):
        x = -3.9 + i * 1.3
        c = V3(x, 5.36, -0.66)
        d = V3(-x * 0.12, -0.62, -1).normalized()
        tube3(V3(x, 5.6, -0.6), c, 0.015, "Cap", segs=6)
        tlathe([(0.0, -0.2), (0.1, -0.19), (0.12, 0.1), (0.15, 0.2), (0.13, 0.2), (0.1, 0.12), (0.0, 0.12)], c, d, "Cap", segs=16)
        tlathe([(0.0, 0.13), (0.1, 0.13)], c, d, "Glow", segs=16)


def panggung(rng):
    Y0, F, BK = 1.0, -2.2, -9.2
    papan(-5, 5, BK, F, Y0, "Stage", "StageB", 0.22)
    for s in (-1, 1):
        papan(s * 6 - 1, s * 6 + 1, BK, F - 0.9, Y0, "StageB", "Stage", 0.22)
    box((0, 0.48, F - 0.03), (10, 0.95, 0.06), "Apron")
    for i in range(20):
        box((-4.75 + i * 0.5, 0.48, F + 0.005), (0.035, 0.9, 0.03), "Gold")
    box((0, 0.97, F + 0.01), (10.06, 0.07, 0.1), "Gold", bevel=0.012)
    for s in (-1, 1):
        box((s * 5.02, 0.48, F - 0.45), (0.05, 0.95, 0.9), "Apron")
        box((s * 6, 0.48, F - 0.92), (2, 0.95, 0.05), "Apron")
        for k in range(5):
            h = 0.2 * (5 - k)
            box((s * 4.1, h / 2, F + 0.15 + 0.3 * k), (1.1, h, 0.3), "Riser", bevel=0.01)
            box((s * 4.1, h + 0.008, F + 0.15 + 0.3 * k), (1.14, 0.03, 0.32), "StageB", bevel=0.008)
    # Bingkai panggung.
    z = -3.05
    for s in (-1, 1):
        for i in range(5):
            box((s * (4.95 + i * 0.44), 3.8, z), (0.43, 5.6, 0.1), "Panel" if i % 2 else "PanelB")
        box((s * 4.72, 3.0, z + 0.06), (0.3, 4.0, 0.3), "Post", bevel=0.025)
        box((s * 4.56, 3.0, z + 0.2), (0.03, 4.0, 0.03), "Gold")
        kelopak((s * 5.85, 3.5, z + 0.07), 0.62, "PetalB")
    box((0, 5.9, z), (9.4, 1.5, 0.1), "PanelB")
    box((0, 5.02, z + 0.06), (9.74, 0.3, 0.32), "Beam", bevel=0.025)
    box((0, 4.86, z + 0.2), (9.1, 0.03, 0.03), "Gold")
    kelopak((0, 5.86, z + 0.07), 0.68, "PetalB")
    # Kain pendek di atas tirai.
    rows = [[V3(-4.6 + 9.2 * i / 72, 4.95 - (0.38 + 0.22 * abs(math.sin(math.pi * i / 12))) * j / 4, z - 0.12 + 0.05 * math.sin(math.pi * i / 2.0) * j / 4) for i in range(73)] for j in range(5)]
    surf(rows, "RedD", want=(0, 0, 1))
    # Kelir dan kaki samping.
    rows = [[V3(-7 + 14 * i / 60, 1.0 + 5.4 * j / 4, BK + 0.05 + 0.03 * math.sin(i * 1.1)) for i in range(61)] for j in range(5)]
    surf(rows, "Back", want=(0, 0, 1))
    for s in (-1, 1):
        for zz in (-5.0, -6.8):
            rows = [[V3(s * (4.7 + 2.2 * i / 14), 1.0 + 5.2 * j / 3, zz + 0.06 * math.sin(i * 1.6)) for i in range(15)] for j in range(4)]
            surf(rows, "Dark", want=(0, 0, 1))
    tube3(V3(-6.8, 5.5, -5.6), V3(6.8, 5.5, -5.6), 0.04, "Cap", segs=8)


def kursi(rng):
    for s in (-1, 1):
        box((s * 0.3, 0.3, 0.06), (0.05, 0.6, 0.42), "Post", bevel=0.012)
        box((s * 0.3, 0.62, 0.02), (0.07, 0.045, 0.46), "Beam", bevel=0.015)
    box((0, 0.43, 0.0), (0.52, 0.1, 0.44), "Red", bevel=0.035)
    box((0, 0.37, 0.0), (0.5, 0.03, 0.42), "Beam")
    box((0, 0.76, 0.24), (0.52, 0.56, 0.08), "Red", bevel=0.035)
    box((0, 0.74, 0.295), (0.54, 0.6, 0.03), "Panel", bevel=0.01)
    box((0, 1.05, 0.26), (0.56, 0.05, 0.11), "Beam", bevel=0.015)


def lentera(rng):
    tube3(V3(0, 0, 0), V3(0, -0.14, 0), 0.006, "Cap", segs=5)
    for y in (-0.14, -0.62):
        tlathe([(0.0, 0.02), (0.1, 0.02), (0.1, -0.02), (0.0, -0.02)], V3(0, y, 0), Y, "Cap", segs=16)
    for k in range(7):
        t = (k + 1) / 8
        r = 0.1 + 0.075 * math.sin(math.pi * t) ** 0.7
        tlathe([(r, -0.004), (r + 0.006, 0), (r, 0.004)], V3(0, -0.15 - 0.46 * t, 0), Y, "RedD", segs=18)


if __name__ == "__main__":
    ruangan = [("RuangTeater", ruang, 0.0, 0.0), ("PanggungTeater", panggung, 20.0, 0.0)]
    kecil = [("KursiTeater", kursi, 0.0, 0.0), ("LenteraTeater", lentera, 2.0, 1.0)]
    if SET == "ruang":
        build_bake_export(ruangan, "teater", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=1.6, ao_distance=0.9, ao_strength=0.8, normal=False)
    else:
        build_bake_export(kecil, "teater-isi", OUT, 1024, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=1.0, ao_distance=0.3, ao_strength=0.8, normal=False)
