"""
Ruang dalam Gedung Teater (Pulau Tunas), warna + AO terpanggang; lampunya
real-time di halaman karena adegannya padam lalu menyala.
Ukuran sama dengan src/components/taman/teater/layout.js. Koordinat three.js.

  RuangTeater     lantai berundak berkarpet, dinding akustik, balkon besi kiri,
                  kanan, dan belakang, rangka lampu di langit-langit hitam
  PanggungTeater  lantai panggung hitam, tangga, bingkai baja, kelir, pipa lampu
  BelakangTeater  perlengkapan di balik tirai (disembunyikan sebelum tirai buka)
  KursiTeater     satu kursi teater beludru (di-instance)
  LenteraTeater   lampu gantung silinder kecil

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
from stasiun_kit import V3, box, cyl, text_mesh  # noqa: E402

K.PAL.update({
    "Karpet": ("#35333a", "cloth"), "KarpetB": ("#2e2c33", "cloth"), "Nosing": ("#a3a5a6", "metal"), "Garis": ("#ffd9a0", "plain"),
    "Hitam": ("#1d1d21", "plain"), "HitamB": ("#26262b", "plain"), "Sirip": ("#5b3d2a", "wood_v"), "SiripB": ("#4d3324", "wood_v"),
    "Beton": ("#5c5b5d", "stone"), "BetonG": ("#454548", "stone"), "Baja": ("#33363b", "metal"), "BajaMuda": ("#83888c", "metal"),
    "Red": ("#7c1f2a", "cloth"), "RedD": ("#5a1620", "cloth"), "Gold": ("#a98242", "metal"), "Dark": ("#17161a", "cloth"),
    "Back": ("#2a2436", "cloth"), "PetalB": ("#c79aa2", "metal"), "Glow": ("#fff0d2", "plain"), "Cap": ("#18181b", "plain"),
    "Pentas": ("#3a393d", "stone"), "PentasB": ("#343337", "stone"), "Peti": ("#26262a", "plain"), "Pita": ("#d9d4c4", "plain"), "PitaB": ("#3f7fae", "plain"),
    "Cermin": ("#39444b", "plain"), "Kertas": ("#e9e4d6", "plain"), "Hijau": ("#4fd08a", "plain"), "Kain1": ("#c9c2b4", "cloth"), "Kain2": ("#4a5b7c", "cloth"),
    "Kain3": ("#8d5964", "cloth"), "Tinta": ("#2a2a2e", "plain"), "Botol": ("#9fc3cf", "plain"),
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


def lampu_par(c, d, k=1.0):
    """Lampu PAR kaleng dengan sangkar, mengarah ke d."""
    d = Vector(d).normalized()
    tlathe([(0.0, -0.2 * k), (0.07 * k, -0.19 * k), (0.105 * k, -0.08 * k), (0.115 * k, 0.17 * k), (0.125 * k, 0.17 * k), (0.125 * k, 0.2 * k), (0.105 * k, 0.2 * k), (0.1 * k, 0.12 * k), (0.0, 0.12 * k)], c, d, "Cap", segs=18)
    tlathe([(0.0, 0.13 * k), (0.095 * k, 0.13 * k)], c, d, "Glow", segs=18)


def rangka(a, b, sisi=0.28):
    """Rangka lampu segitiga dari a ke b (sejajar x atau z)."""
    a, b = Vector(a), Vector(b)
    u = (b - a).normalized()
    s = u.cross(Y).normalized()
    pts = [s * (sisi / 2), s * (-sisi / 2), Y * -(sisi * 0.86)]
    for p in pts:
        tube3(a + p, b + p, 0.02, "BajaMuda", segs=7)
    n = max(2, round((b - a).length / 0.36))
    for i in range(n):
        p0, p1 = a.lerp(b, i / n), a.lerp(b, (i + 1) / n)
        for j in range(3):
            q, r = pts[j], pts[(j + 1) % 3]
            tube3(p0 + (q if i % 2 else r), p1 + (r if i % 2 else q), 0.009, "BajaMuda", segs=4)


def pagar(a, b, tinggi=0.86, jarak=0.115):
    """Pagar besi tipis dari a ke b, di atas lantai balkon."""
    a, b = Vector(a), Vector(b)
    tube3(a + Y * tinggi, b + Y * tinggi, 0.026, "BajaMuda", segs=8)
    for h in (0.08, tinggi - 0.1):
        tube3(a + Y * h, b + Y * h, 0.011, "Baja", segs=5)
    L = (b - a).length
    n = round(L / jarak)
    for i in range(n + 1):
        p = a.lerp(b, i / n)
        r = 0.018 if i % 12 == 0 else 0.0065
        tube3(p + Y * 0.0, p + Y * (tinggi - (0.0 if i % 12 == 0 else 0.1)), r, "Baja", segs=4)


def ruang(rng):
    X0, X1, Z0, Z1, H = -7, 7, -9.5, 9, 6.6
    # Lantai: datar di depan, lima undakan berkarpet dengan lis aluminium dan garis lampu.
    edges = [-2.3] + [z - 0.62 for z in ROWS[1:]] + [ROWS[-1] + 0.62, Z1]
    ys = [0.2 * i for i in range(5)] + [1.0]
    for i, y in enumerate(ys):
        z0, z1 = edges[i], edges[i + 1]
        n = max(1, round((z1 - z0) / 0.6))
        for k in range(n):
            for j in range(7):
                box((-6 + 2 * j, y - 0.02, z0 + (k + 0.5) * (z1 - z0) / n), (1.996, 0.04, (z1 - z0) / n - 0.004), "Karpet" if (j + k) % 2 else "KarpetB")
        if i:
            box((0, y - 0.11, z0 + 0.012), (14, 0.2, 0.024), "Hitam")
            box((0, y - 0.004, z0 + 0.022), (14, 0.014, 0.05), "Nosing", bevel=0.004)
            for s in (-1, 1):
                box((s * 0.4, y - 0.045, z0 - 0.004), (0.66, 0.012, 0.012), "Garis")
    # Dinding samping: beton di bawah, sirip kayu akustik di atas kain hitam.
    for sx in (-1, 1):
        x = sx * 7
        box((x, H / 2, (Z0 + Z1) / 2), (0.06, H, Z1 - Z0), "Dark")
        for i in range(12):
            z = Z0 + (i + 0.5) * (Z1 - Z0) / 12
            box((x - sx * 0.05, 0.62, z), (0.07, 1.24, (Z1 - Z0) / 12 - 0.014), "BetonG" if i % 3 else "Beton", bevel=0.006)
            for yy in (0.2, 1.05):
                for d in (-0.6, 0.6):
                    cyl(V3(x - sx * 0.085, yy, z + d), X * -sx, 0.014, 0.004, "Hitam", segs=8)
        box((x - sx * 0.07, 1.27, (Z0 + Z1) / 2), (0.1, 0.04, Z1 - Z0), "Baja", bevel=0.006)
        n = 128
        for i in range(n):
            z = -2.9 + (i + 0.5) * 11.8 / n
            dalam = 0.05 + 0.045 * (0.5 + 0.5 * math.sin(i * 0.42)) + 0.02 * rng.random()
            for y0, y1 in ((1.32, 3.16), (3.42, 6.3)):
                box((x - sx * (0.03 + dalam / 2), (y0 + y1) / 2, z), (dalam, y1 - y0, 0.042), "Sirip" if (i * 7) % 5 else "SiripB")
        # Balkon samping.
        box((sx * 6.32, 3.29, 3.0), (1.36, 0.12, 9.0), "Hitam")
        box((sx * 6.32, 3.355, 3.0), (1.36, 0.012, 9.0), "KarpetB")
        box((sx * 5.66, 3.26, 3.0), (0.06, 0.24, 9.06), "Baja", bevel=0.008)
        box((sx * 5.622, 3.18, 3.0), (0.014, 0.018, 9.0), "Garis")
        box((sx * 6.32, 3.28, -1.5), (1.36, 0.24, 0.06), "Baja", bevel=0.008)
        pagar(V3(sx * 5.68, 3.36, -1.48), V3(sx * 5.68, 3.36, 7.0))
        pagar(V3(sx * 5.68, 3.36, -1.48), V3(sx * 6.95, 3.36, -1.48))
        for z in (-1.2, 1.7, 4.6, 7.2):
            cyl(V3(sx * 5.75, 0, z), Y, 0.085, 3.2, "Baja", segs=20)
            cyl(V3(sx * 5.75, 1.0 if z > 6.5 else 0.0, z), Y, 0.13, 0.03, "BajaMuda", segs=20)
            box((sx * 6.3, 3.16, z), (1.3, 0.14, 0.09), "Baja", bevel=0.008)
        # Pengeras suara gantung bersusun di kiri kanan panggung.
        for k in range(5):
            c = V3(sx * 5.1, 6.05 - k * 0.235, -2.35 + 0.012 * k * k)
            box(c, (0.62, 0.22, 0.34), "Hitam", bevel=0.014)
            box(c + V3(0, 0, 0.172), (0.58, 0.185, 0.008), "HitamB")
            for q in range(9):
                box(c + V3(-0.256 + 0.064 * q, 0, 0.178), (0.006, 0.18, 0.004), "Baja")
        tube3(V3(sx * 5.1, 6.16, -2.35), V3(sx * 5.1, H, -2.35), 0.012, "BajaMuda", segs=5)
    # Balkon belakang, di atas pintu masuk.
    box((0, 3.86, 8.1), (11.3, 0.14, 1.8), "Hitam")
    box((0, 4.03, 8.55), (11.3, 0.22, 0.9), "KarpetB")
    box((0, 3.935, 7.65), (11.3, 0.012, 0.9), "Karpet")
    box((0, 3.84, 7.19), (11.36, 0.26, 0.06), "Baja", bevel=0.008)
    box((0, 3.75, 7.155), (11.3, 0.018, 0.014), "Garis")
    pagar(V3(-5.66, 3.94, 7.22), V3(5.66, 3.94, 7.22))
    # Dinding belakang, pintu ganda, tanda keluar.
    for i in range(14):
        x = -6.5 + i
        lo = 3.3 if abs(x) < 1.1 else 1.0
        box((x, (lo + 3.8) / 2, Z1), (0.988, 3.8 - lo, 0.08), "HitamB" if i % 2 else "Hitam", bevel=0.005)
    box((0, 5.2, Z1), (14, 2.8, 0.05), "Dark")
    for s in (-1, 1):
        box((s * 0.51, 2.1, Z1 - 0.02), (1.0, 2.2, 0.06), "Baja", bevel=0.008)
        box((s * 0.51, 2.62, Z1 - 0.055), (0.26, 0.7, 0.012), "Cermin", bevel=0.004)
        tube3(V3(s * 0.12, 1.98, Z1 - 0.12), V3(s * 0.9, 1.98, Z1 - 0.12), 0.016, "BajaMuda", segs=8)
        box((s * 1.07, 2.15, Z1 - 0.05), (0.09, 2.3, 0.14), "BajaMuda", bevel=0.008)
    box((0, 3.27, Z1 - 0.05), (2.24, 0.09, 0.14), "BajaMuda", bevel=0.008)
    box((0, 3.48, Z1 - 0.07), (0.56, 0.2, 0.05), "Hitam", bevel=0.008)
    text_mesh("KELUAR", V3(0, 3.48, Z1 - 0.097), -X, Y, -Z, 0.12, 0.004, "Hijau")
    # Langit-langit hitam: balok, saluran udara, rangka lampu.
    box((0, H + 0.12, -0.25), (14, 0.05, 18.5), "Cap")
    for i in range(12):
        box((0, H + 0.02, -9.4 + i * 1.66), (14, 0.16, 0.1), "Hitam")
    for sx in (-1, 1):
        cyl(V3(sx * 3.3, H - 0.28, -2.6), Z, 0.24, 11.4, "Baja", segs=20)
        for k in range(9):
            cyl(V3(sx * 3.3, H - 0.28, -1.9 + 1.3 * k), Z, 0.255, 0.03, "BajaMuda", segs=20)
    for z in (0.9, 3.9):
        rangka(V3(-5.2, 5.72, z), V3(5.2, 5.72, z))
        for x in (-4.6, 0, 4.6):
            tube3(V3(x, 5.72, z), V3(x, H, z), 0.007, "BajaMuda", segs=4)
        for i in range(8):
            x = -4.55 + 1.3 * i
            lampu_par(V3(x, 5.18, z), V3(-x * 0.08, -0.5, -1), 0.95)
            tube3(V3(x, 5.48, z), V3(x, 5.26, z), 0.014, "Cap", segs=6)
    # Rel lampu sorot depan; tujuh lampunya bisa digelengkan pengunjung.
    tube3(V3(-4.7, 5.62, -0.6), V3(4.7, 5.62, -0.6), 0.03, "BajaMuda", segs=10)
    for i in range(7):
        x = -3.9 + i * 1.3
        c = V3(x, 5.34, -0.66)
        tube3(V3(x, 5.585, -0.62), c, 0.015, "Cap", segs=6)
        lampu_par(c, V3(-x * 0.12, -0.62, -1), 1.05)
    # Kabel menjuntai di antara rangka.
    for x in (-4.9, 4.9):
        for a, b in ((-0.6, 0.9), (0.9, 3.9)):
            polytube([V3(x, 5.6 - 0.35 * math.sin(math.pi * i / 10), a + (b - a) * i / 10) for i in range(11)], 0.012, "Cap", segs=5)


def panggung(rng):
    Y0, F, BK = 1.0, -2.2, -9.2
    # Lantai panggung: lembar vinil hitam bersambung pita.
    for i in range(5):
        for s, x, w in ((0, 0, 10), (-1, -6, 2), (1, 6, 2)):
            z0, z1 = BK + i * 1.4, BK + (i + 1) * 1.4
            if s:
                z1 = min(z1, F - 0.9)
            box((x, Y0 - 0.02, (z0 + z1) / 2), (w, 0.04, z1 - z0 - 0.003), "Pentas" if i % 2 else "PentasB")
    for i in range(1, 5):
        box((0, Y0 + 0.0006, BK + i * 1.4), (10, 0.0012, 0.05), "HitamB")
    # Tanda posisi: nomor jarak dari tengah, di tepi depan.
    for k in range(-4, 5):
        box((k * 0.9, Y0 + 0.001, F + -0.12), (0.03, 0.002, 0.11), "Pita")
        if k:
            text_mesh(str(abs(k)), V3(k * 0.9 + 0.07, Y0 + 0.001, F - 0.12), -X, -Z, Y, 0.09, 0.001, "Pita")
    for x, z in ((-1.25, -4.3), (1.25, -4.3), (-1.25, -5.9), (1.25, -5.9)):
        box((x, Y0 + 0.001, z), (0.2, 0.002, 0.03), "PitaB")
        box((x, Y0 + 0.001, z + 0.05), (0.03, 0.002, 0.13), "PitaB")
    box((0, 0.48, F - 0.03), (10, 0.95, 0.06), "Hitam")
    for i in range(10):
        box((-4.5 + i, 0.47, F + 0.004), (0.985, 0.84, 0.02), "HitamB", bevel=0.008)
    box((0, 0.965, F + 0.012), (10.04, 0.06, 0.05), "BajaMuda", bevel=0.006)
    box((0, 0.915, F + 0.018), (9.96, 0.014, 0.01), "Garis")
    # Monitor lantai di tepi panggung.
    for x in (-3.4, 3.4, 1.15):
        prof = [(0, 0), (0.34, 0), (0.34, 0.1), (0.1, 0.27), (0, 0.27)]
        for s in (-1, 1):
            poly([V3(x + s * 0.24, Y0 + y, F - 0.04 - z * 0.9) for z, y in prof], "Hitam", X * s)
        for (za, ya), (zb, yb) in zip(prof, prof[1:] + prof[:1]):
            poly([V3(x - 0.24, Y0 + ya, F - 0.04 - za * 0.9), V3(x + 0.24, Y0 + ya, F - 0.04 - za * 0.9), V3(x + 0.24, Y0 + yb, F - 0.04 - zb * 0.9), V3(x - 0.24, Y0 + yb, F - 0.04 - zb * 0.9)], "HitamB", V3(0, (ya + yb) / 2 - 0.12, 0.17 - (za + zb) / 2))
    for s in (-1, 1):
        box((s * 5.02, 0.48, F - 0.45), (0.05, 0.95, 0.9), "Hitam")
        box((s * 6, 0.48, F - 0.92), (2, 0.95, 0.05), "Hitam")
        for k in range(5):
            h = 0.2 * (5 - k)
            box((s * 4.1, h / 2, F + 0.15 + 0.3 * k), (1.1, h, 0.3), "HitamB", bevel=0.006)
            box((s * 4.1, h + 0.006, F + 0.15 + 0.3 * k), (1.12, 0.02, 0.31), "Karpet", bevel=0.005)
            box((s * 4.1, h + 0.004, F + 0.303 + 0.3 * k), (1.12, 0.026, 0.02), "Nosing", bevel=0.004)
    # Bingkai panggung: panel hitam, pipa baja, garis lampu.
    z = -3.05
    for s in (-1, 1):
        for i in range(2):
            for j in range(4):
                box((s * (5.27 + i * 1.12), 1.7 + j * 1.4, z), (1.1, 1.385, 0.1), "HitamB" if (i + j) % 2 else "Hitam", bevel=0.008)
        box((s * 4.7, 3.0, z + 0.06), (0.26, 4.0, 0.3), "Baja", bevel=0.012)
        box((s * 4.565, 3.0, z + 0.212), (0.016, 3.96, 0.012), "Garis")
        kelopak((s * 5.85, 3.5, z + 0.07), 0.62, "PetalB")
    for i in range(8):
        box((-4.11 + i * 1.175, 5.9, z), (1.16, 1.5, 0.1), "HitamB" if i % 2 else "Hitam", bevel=0.008)
    box((0, 5.02, z + 0.06), (9.66, 0.26, 0.3), "Baja", bevel=0.012)
    box((0, 4.885, z + 0.212), (9.12, 0.016, 0.012), "Garis")
    kelopak((0, 5.86, z + 0.07), 0.68, "PetalB")
    # Kain pendek di atas tirai.
    rows = [[V3(-4.6 + 9.2 * i / 144, 4.95 - 0.52 * j / 4, z - 0.12 + 0.045 * math.sin(math.pi * i / 2.0) * (0.35 + 0.65 * j / 4)) for i in range(145)] for j in range(5)]
    surf(rows, "RedD", want=(0, 0, 1))
    # Kelir dan kaki samping.
    rows = [[V3(-7 + 14 * i / 120, 1.0 + 5.4 * j / 4, BK + 0.07 + 0.045 * math.sin(i * 1.3)) for i in range(121)] for j in range(5)]
    surf(rows, "Back", want=(0, 0, 1))
    for s in (-1, 1):
        for zz in (-5.0, -6.8):
            for arah in (-1, 1):
                rows = [[V3(s * (4.7 + 2.2 * i / 28), 1.0 + 5.2 * j / 3, zz + arah * 0.006 + 0.06 * math.sin(i * 1.4)) for i in range(29)] for j in range(4)]
                surf(rows, "Dark", want=(0, 0, arah))
    # Pipa lampu di atas panggung, menyorot ke bawah dan ke depan.
    for zz in (-5.4, -7.6):
        tube3(V3(-6.8, 5.62, zz), V3(6.8, 5.62, zz), 0.028, "BajaMuda", segs=10)
        for i in range(8):
            x = -4.2 + i * 1.2
            tube3(V3(x, 5.6, zz), V3(x, 5.36, zz), 0.014, "Cap", segs=6)
            lampu_par(V3(x, 5.32, zz), V3(-x * 0.06, -1, 0.35), 0.9)
    # Belakang tirai polos hitam di atas, menutup celah ke langit-langit.
    box((0, 5.9, z - 0.08), (9.4, 1.5, 0.02), "Dark")


def belakang(rng):
    """Dilihat dari belakang panggung menghadap penonton (+z), lantai y = 1."""
    Y0 = 1.0
    # Peti alat beroda, bersudut logam.
    for x, z, w, h, d in ((-3.75, -6.1, 1.0, 0.62, 0.6), (-3.85, -6.12, 0.7, 0.42, 0.5), (3.9, -7.6, 0.9, 0.9, 0.62)):
        y = Y0 + (0.1 if h != 0.42 else 0.74)
        box((x, y + h / 2, z), (w, h, d), "Peti", bevel=0.008)
        for sx in (-1, 1):
            for sz in (-1, 1):
                box((x + sx * w / 2, y + h / 2, z + sz * d / 2), (0.035, h, 0.035), "BajaMuda", bevel=0.005)
                if h != 0.42:
                    cyl(V3(x + sx * (w / 2 - 0.1) - 0.02, Y0 + 0.05, z + sz * (d / 2 - 0.08)), X, 0.05, 0.04, "Cap", segs=14)
            box((x, y + (h if sx > 0 else 0), z + d / 2), (w, 0.03, 0.03), "BajaMuda", bevel=0.004)
            box((x, y + (h if sx > 0 else 0), z - d / 2), (w, 0.03, 0.03), "BajaMuda", bevel=0.004)
            box((x + sx * w * 0.25, y + h * 0.5, z - d / 2 - 0.006), (0.13, 0.1, 0.012), "BajaMuda", bevel=0.004)
    # Botol minum dan gulungan pita di atas peti.
    for i, (dx, dz) in enumerate(((-0.2, 0), (-0.09, 0.07), (0.02, -0.04))):
        tlathe([(0.0, 0), (0.032, 0), (0.033, 0.13), (0.026, 0.165), (0.013, 0.185), (0.013, 0.21), (0.0, 0.21)], V3(-3.85 + dx, Y0 + 1.175, -6.12 + dz), Y, "Botol", segs=14)
    tlathe([(0.035, 0), (0.06, 0), (0.06, 0.045), (0.035, 0.045), (0.035, 0)], V3(-3.62, Y0 + 1.175, -6.05), Y, "Pita", segs=18)
    # Rak baju beroda.
    for x in (3.2, 4.35):
        tube3(V3(x, Y0 + 0.1, -5.9), V3(x, Y0 + 1.6, -5.9), 0.016, "BajaMuda", segs=8)
        tube3(V3(x, Y0 + 0.1, -6.15), V3(x, Y0 + 0.1, -5.65), 0.016, "BajaMuda", segs=8)
        for z in (-6.15, -5.65):
            cyl(V3(x - 0.015, Y0 + 0.045, z), X, 0.045, 0.03, "Cap", segs=12)
    for y in (0.1, 1.6):
        tube3(V3(3.2, Y0 + y, -5.9), V3(4.35, Y0 + y, -5.9), 0.016, "BajaMuda", segs=8)
    for i in range(9):
        x = 3.3 + i * 0.12
        m = ("Kain1", "Kain2", "Kain3", "Kain1", "Dark", "Kain2", "Kain1", "Kain3", "Dark")[i]
        L = 0.62 + 0.22 * rng.random()
        a = 0.12 * (rng.random() - 0.5)
        rows = []
        for j in range(7):
            v = j / 6
            w = 0.2 + 0.05 * v if v > 0.12 else 0.09 + 0.9 * v
            rows.append([V3(x + a * (u / 6 - 0.5) + 0.018 * math.sin(u * 1.9 + i) * v, Y0 + 1.5 - L * v, -5.9 + w * (u / 6 * 2 - 1)) for u in range(7)])
        for s in (-1, 1):
            surf(rows, m, want=(s, 0, 0))
        polytube([V3(x, Y0 + 1.5, -5.9), V3(x, Y0 + 1.585, -5.9), V3(x, Y0 + 1.62, -5.885)], 0.004, "BajaMuda", segs=5)
    # Cermin rias berbohlam di sisi kiri.
    box((-3.95, Y0 + 1.0, -7.75), (0.05, 1.3, 0.95), "Hitam", bevel=0.01)
    box((-3.92, Y0 + 1.0, -7.75), (0.012, 1.08, 0.72), "Cermin")
    for k in range(6):
        for zz in (-0.42, 0.42):
            tlathe([(0.0, 0.05), (0.024, 0.036), (0.03, 0.015), (0.018, 0.0)], V3(-3.925, Y0 + 0.5 + 0.2 * k, -7.75 + zz), X, "Glow", segs=12)
    box((-3.8, Y0 + 0.36, -7.75), (0.42, 0.035, 1.0), "Sirip", bevel=0.006)
    for zz in (-0.46, 0.46):
        box((-3.8, Y0 + 0.17, -7.75 + zz), (0.4, 0.34, 0.03), "Hitam")
    # Daftar urutan di kaki berdiri.
    tube3(V3(2.55, Y0, -7.4), V3(2.55, Y0 + 1.12, -7.4), 0.013, "Baja", segs=8)
    cyl(V3(2.55, Y0, -7.4), Y, 0.17, 0.02, "Baja", segs=22)
    n = V3(-0.35, 0.25, -0.9).normalized()
    ex = Y.cross(n).normalized()
    ey = n.cross(ex)
    tbox(V3(2.55, Y0 + 1.28, -7.4), ex, ey, n, (0.4, 0.54, 0.016), "Hitam", 0.004)
    tbox(V3(2.55, Y0 + 1.28, -7.4) + n * 0.011, ex, ey, n, (0.35, 0.48, 0.003), "Kertas")
    text_mesh("URUTAN MALAM INI", V3(2.55, Y0 + 1.47, -7.4) + n * 0.013, ex, ey, n, 0.031, 0.001, "Tinta")
    for i, t in enumerate(("Lampu padam", "Tirai", "Panggung", "Salam")):
        text_mesh(f"{i + 1}  {t}", V3(2.55, Y0 + 1.39 - 0.065 * i, -7.4) + n * 0.013, ex, ey, n, 0.03, 0.001, "Tinta")
    # Kabel dilakban di lantai.
    for k in range(3):
        pts = [V3(-4.4 + 8.8 * i / 30, Y0 + 0.012, -8.55 + 0.05 * k + 0.05 * math.sin(i * 0.7 + k)) for i in range(31)]
        polytube(pts, 0.011, "Cap", segs=5)
    for x in (-2.6, -0.4, 1.9):
        box((x, Y0 + 0.024, -8.5), (0.06, 0.004, 0.36), "Pita")


def kursi(rng):
    for s in (-1, 1):
        box((s * 0.3, 0.3, 0.07), (0.035, 0.6, 0.34), "Hitam", bevel=0.01)
        box((s * 0.3, 0.02, 0.07), (0.06, 0.03, 0.42), "Baja", bevel=0.006)
        box((s * 0.3, 0.625, 0.03), (0.062, 0.035, 0.4), "Sirip", bevel=0.014)
    # Dudukan dan sandaran cembung berlapis beludru, dengan jahitan.
    def bantal(c, ex, ey, n, w, h, t):
        N = 10
        rows = [[c + ex * (w * (i / N - 0.5)) + ey * (h * (j / N - 0.5)) + n * (t * (1 - abs(2 * i / N - 1) ** 3.5) ** 0.5 * (1 - abs(2 * j / N - 1) ** 3.5) ** 0.5) for i in range(N + 1)] for j in range(N + 1)]
        surf(rows, "Red", want=tuple(n))
    bantal(V3(0, 0.42, 0.0), X, Z, Y, 0.53, 0.47, 0.07)
    box((0, 0.395, 0.0), (0.53, 0.06, 0.47), "RedD", bevel=0.018)
    ey = V3(0, 0.985, 0.17).normalized()
    n = V3(0, 0.17, -0.985).normalized()
    bantal(V3(0, 0.78, 0.235), X, ey, n, 0.53, 0.64, 0.065)
    tbox(V3(0, 0.78, 0.262), X, ey, n, (0.53, 0.64, 0.05), "RedD", 0.018)
    tbox(V3(0, 0.77, 0.292), X, ey, n, (0.5, 0.58, 0.014), "Hitam", 0.006)


def lentera(rng):
    tube3(V3(0, 0.02, 0), V3(0, -0.24, 0), 0.006, "Cap", segs=6)
    tlathe([(0.0, 0.03), (0.045, 0.03), (0.05, 0.0), (0.0, 0.0)], V3(0, -0.0, 0), Y, "Baja", segs=18)
    tlathe([(0.0, 0.0), (0.04, 0.0), (0.075, -0.03), (0.08, -0.32), (0.072, -0.32), (0.068, -0.05), (0.0, -0.04)], V3(0, -0.23, 0), Y, "Hitam", segs=24)
    tlathe([(0.0805, 0.004), (0.083, 0.0), (0.0805, -0.004)], V3(0, -0.5, 0), Y, "Gold", segs=24)


if __name__ == "__main__":
    ruangan = [("RuangTeater", ruang, 0.0, 0.0), ("PanggungTeater", panggung, 20.0, 0.0), ("BelakangTeater", belakang, 40.0, 0.0)]
    kecil = [("KursiTeater", kursi, 0.0, 0.0), ("LenteraTeater", lentera, 2.0, 1.0)]
    if SET == "ruang":
        build_bake_export(ruangan, "teater", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=1.6, ao_distance=0.9, ao_strength=0.85, normal=False)
    else:
        build_bake_export(kecil, "teater-isi", OUT, 1024, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=1.0, ao_distance=0.3, ao_strength=0.8, normal=False)
