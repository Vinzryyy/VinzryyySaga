"""
Pulau Tunas (Bab I, 2018-2019): Jakarta, suasana umum saja. Gedung teaternya
terinspirasi mal bertingkat di Sudirman tanpa meniru logo atau nama aslinya.
Eli tidak pernah digambar; tidak ada logo JKT48.

Bingkai lokal sama dengan pulau_bandung.py: asal di kaki benda, +z = muka.
Grup (public/models/pulau-tunas-<grup>.glb / .webp / -n.webp):
- kota  : GedungTeater (tapak lama TeaterTunas), GedungAula (tapak lama
          AulaTunas), PeronTunas (bingkai stasiun, tapak STATION_SPEC.tunas),
          JalanKota, Bus, Bajaj, HalteBus, LampuKota (tumbuhannya: tumbuhanKota.js). `Kaca*` = bidang
          yang menyala saat malam (bahan sendiri di kode).
- langit: Monas, JalurLayang, KeretaKota (menaranya: menaraKota.js).

  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/pulau_tunas.py -- \\
      --group kota|langit [--out public/models] [--samples 64] [--stats 1]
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
SAMPLES = int(arg("--samples", 96))
GROUP = arg("--group", "kota")
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403
from stasiun_kit import V3, box, cyl, text_mesh, potted_plant  # noqa: E402

K.PAL.update({
    "Beton": ("#c9c6bf", "stone"), "BetonTua": ("#9d9b96", "stone"), "BetonGelap": ("#6d6e70", "stone"),
    "Panel": ("#d3d2cc", "plain"), "PanelGelap": ("#2c2f33", "plain"), "Baja": ("#474c51", "plain"), "BajaMuda": ("#aab0b4", "metal"),
    "KacaBiru": ("#5f88a0", "plain"), "KacaTua": ("#35505f", "plain"), "KacaHijau": ("#6d978f", "plain"), "KacaEmas": ("#a08a62", "plain"),
    "Merah": ("#a32d2f", "plain"), "MerahTua": ("#5e1c22", "plain"), "Tali": ("#a3222c", "cloth"), "Kuningan": ("#c39b4e", "metal"),
    "Huruf": ("#fff4dc", "plain"), "HurufGelap": ("#26292e", "plain"), "Nyala": ("#ffdfb4", "plain"), "NyalaTua": ("#cfae88", "plain"), "Siluet": ("#7c4326", "plain"), "NyalaPutih": ("#e8f0ff", "plain"),
    "Layar": ("#d8486a", "plain"), "LayarB": ("#6a4bb0", "plain"), "LayarC": ("#f2a23c", "plain"),
    "Lantai": ("#c08a55", "wood_h"), "Cermin": ("#c5dbe0", "plain"), "Dinding": ("#efe6d6", "plaster"), "Bata": ("#a9573f", "stone"),
    "Toren": ("#c4682a", "plain"), "Aspal": ("#454648", "stone"), "Cat": ("#dcdad2", "plain"), "KerbPutih": ("#b9b5a8", "stone"),
    "KerbHitam": ("#2c2c2d", "stone"), "Trotoar": ("#b8b2a6", "stone"), "TrotoarB": ("#a39d92", "stone"), "Ubin": ("#e5b93a", "stone"),
    "BusBiru": ("#23517f", "plain"), "BusTua": ("#183f6c", "plain"), "BusPutih": ("#eceef0", "plain"), "KacaMobil": ("#87a5b0", "plain"),
    "Ban": ("#1d1c1b", "plain"), "Krom": ("#b9bcb8", "metal"), "Lampu": ("#fff0cc", "plain"), "LampuRem": ("#b0322a", "plain"),
    "BajajBiru": ("#2a6f9e", "plain"), "Terpal": ("#22303c", "cloth"), "Jok": ("#4c4038", "cloth"),
    "Batang": ("#9a8b76", "bark"), "BatangTua": ("#7d6f5c", "bark"), "DaunP": ("#3f7a3c", "plain"), "DaunQ": ("#5a9648", "plain"),
    "Marmer": ("#ece8df", "stone"), "Emas": ("#e6b23c", "metal"), "Pernis": ("#8a5a34", "wood_h"), "Papan": ("#2b5a5e", "plain"),
})
NYALA = {}
JENDELA = {}      # kaca pemantul; bahannya kacaKota di bahanKota.js
BENING = {}       # kaca etalase tembus pandang


def kaca(grup, c, ex, ez, w, h, m="Nyala"):
    NYALA.setdefault(grup, []).append((Vector(c), Vector(ex), Vector(ez), w, h, m))


def jendela(grup, c, ex, ez, w, h):
    JENDELA.setdefault(grup, []).append((Vector(c), Vector(ex), Vector(ez), w, h, "KacaTua"))


def bening(grup, c, ex, ez, w, h):
    BENING.setdefault(grup, []).append((Vector(c), Vector(ex), Vector(ez), w, h, "KacaTua"))


def panel(sumber, grup):
    def build(rng):
        for c, ex, ez, w, h, m in sumber[grup]:
            poly([c - ex * w / 2 - Y * h / 2, c + ex * w / 2 - Y * h / 2, c + ex * w / 2 + Y * h / 2, c - ex * w / 2 + Y * h / 2], m, ez)
    return build


def nyala(grup):
    def build(rng):
        for item in NYALA[grup]:
            if callable(item):
                item()
                continue
            c, ex, ez, w, h, m = item
            up = Y if abs(ez.y) < 0.5 else Z
            poly([c - ex * w / 2 - up * h / 2, c + ex * w / 2 - up * h / 2, c + ex * w / 2 + up * h / 2, c - ex * w / 2 + up * h / 2], m, ez)
    return build


def tulis(grup, *a):
    """Huruf yang ikut menyala."""
    NYALA.setdefault(grup, []).append(lambda: text_mesh(*a))


SISI = ((X, Z), (-X, -Z), (-Z, X), (Z, -X))


# =========================================================== teater
def gedung_teater(rng):
    """Mal kecil bertingkat: lobi kaca, kanopi lampu, layar besar, dan seluncuran spiral di menara pojok."""
    x0, x1, z0, z1, F = -1.02, 1.02, -0.78, 0.56, 0.07
    box((0, F / 2 - 0.04, 0.02), (2.3, F + 0.08, 1.62), "TrotoarB", bevel=0.01)
    box((0, F / 2 - 0.045, z1 + 0.3), (0.95, F + 0.05, 0.16), "Trotoar", bevel=0.008)
    # podium: rangka beton, kaca di muka
    DL = 0.46                                      # dalamnya lobi
    zb = z1 - 0.12 - DL
    box((0, 0.61, (z0 + zb) / 2), (x1 - x0, 1.08, zb - z0), "PanelGelap")
    for s in (-1, 1):
        box((s * (x1 - 0.03), 0.61, zb + DL / 2), (0.06, 1.08, DL), "PanelGelap")
    box((0, F + 0.004, zb + DL / 2), (x1 * 2 - 0.12, 0.012, DL), "Marmer")
    box((0, F + 0.012, zb + DL / 2 + 0.1), (0.46, 0.01, DL + 0.2), "MerahTua")
    kaca("Teater", V3(0, 0.6, zb + 0.003), X, Z, x1 * 2 - 0.12, 1.04, "NyalaTua")
    for s in (-1, 1):                              # dinding dalam ikut hangat
        kaca("Teater", V3(s * (x1 - 0.062), 0.6, zb + DL / 2), Z * s, -X * s, DL - 0.02, 1.04, "NyalaTua")
    kaca("Teater", V3(0, 1.108, zb + DL / 2), X, -Y, x1 * 2 - 0.12, DL, "Nyala")
    # tangga karpet merah menuju pintu ruang pertunjukan
    for k in range(3):
        box((0, F + 0.035 + 0.05 * k, zb + 0.2 - 0.06 * k), (0.62, 0.06, 0.09), "Marmer", bevel=0.004)
        box((0, F + 0.068 + 0.05 * k, zb + 0.2 - 0.06 * k), (0.4, 0.008, 0.092), "Merah")
    for s in (-1, 1):
        box((s * 0.105, 0.56, zb + 0.02), (0.2, 0.56, 0.03), "Pernis", bevel=0.006)
        box((s * 0.105, 0.56, zb + 0.038), (0.14, 0.44, 0.006), "MerahTua")
        cyl(V3(s * 0.03, 0.54, zb + 0.045), Z, 0.014, 0.02, "Kuningan", segs=12)
    box((0, 0.87, zb + 0.02), (0.5, 0.05, 0.05), "Kuningan", bevel=0.006)
    tulis("Teater", "RUANG PERTUNJUKAN", V3(0, 0.95, zb + 0.012), X, Y, Z, 0.045, 0.004, "Huruf")
    # kiri: meja tamu dengan bunga; kanan: bangku dan dinding foto kosong
    box((-0.62, F + 0.15, zb + 0.2), (0.44, 0.3, 0.16), "Pernis", bevel=0.01)
    box((-0.62, F + 0.31, zb + 0.2), (0.48, 0.025, 0.2), "Marmer", bevel=0.005)
    potted_plant((-0.76, F + 0.32, zb + 0.2), rng, 0.5)
    box((0.62, F + 0.1, zb + 0.16), (0.5, 0.07, 0.16), "MerahTua", bevel=0.02)
    for x in (0.42, 0.82):
        box((x, F + 0.035, zb + 0.16), (0.03, 0.07, 0.12), "Kuningan")
    for i, m in enumerate(("Layar", "LayarC", "LayarB")):
        for s in (-1, 1):
            box((s * 0.62 + 0.16 * (i - 1), 0.72, zb + 0.014), (0.125, 0.18, 0.016), "Kuningan", bevel=0.003)
            box((s * 0.62 + 0.16 * (i - 1), 0.72, zb + 0.024), (0.1, 0.155, 0.004), "MerahTua")
    for x in (-0.62, 0, 0.62):                     # lampu gantung bulat
        tube3(V3(x, 1.1, zb + 0.3), V3(x, 0.98, zb + 0.3), 0.004, "Kuningan", segs=4)
        NYALA.setdefault("Teater", []).append(lambda x=x: tlathe(  # bukan ball(): icosphere menukar titik gedung lain
            [(max(0.001, 0.045 * math.sin(math.pi * k / 8)), -0.045 * math.cos(math.pi * k / 8)) for k in range(9)], V3(x, 0.94, zb + 0.3), Y, "Huruf", segs=14))
    box((0, 1.16, (z0 + z1) / 2), (x1 - x0 + 0.05, 0.09, z1 - z0 + 0.05), "Panel", bevel=0.008)
    f = Fr((0, 0, z1 - 0.12), X, Y, Z)
    for x in (-0.95, -0.62, -0.31, 0.31, 0.62, 0.95):
        f.box((x, 0.6, 0.02), (0.035 if abs(x) > 0.9 or abs(x) < 0.4 else 0.016, 1.06, 0.04), "Baja", bevel=0.003)
    for y in (0.1, 0.9):
        for s in (-1, 1):
            f.box((s * 0.63, y, 0.02), (0.64, 0.022, 0.034), "Baja")
    # pintu kaca ganda, daunnya terbuka sedikit
    f.box((0, 0.91, 0.02), (0.62, 0.035, 0.05), "Baja")
    for s in (-1, 1):
        g = f.hinge(s * 0.28, 0, 0.02, -s * 0.75 if s < 0 else 0.75 + math.pi)
        for x, w in ((0.012, 0.02), (0.248, 0.02)):
            g.box((x, 0.48, 0), (w, 0.8, 0.018), "BajaMuda")
        bening("Teater", g.p(0.13, 0.48, 0), (g.p(1, 0, 0) - g.p(0, 0, 0)), (g.p(0, 0, 1) - g.p(0, 0, 0)), 0.22, 0.76)
        for y in (0.09, 0.875):
            g.box((0.13, y, 0), (0.25, 0.022, 0.018), "BajaMuda")
        g.box((0.215, 0.47, 0.02), (0.012, 0.22, 0.014), "Kuningan")
        g.box((0.215, 0.47, -0.02), (0.012, 0.22, 0.014), "Kuningan")
    # kotak lampu acara di kiri dan kanan pintu
    for s, t in ((-1, "PERTUNJUKAN"), (1, "HARI INI")):
        c = f.p(s * 0.8, 0.52, 0.05)
        tbox(c, X, Y, Z, (0.27, 0.5, 0.035), "Baja", 0.006)
        tbox(c + Z * 0.018, X, Y, Z, (0.235, 0.46, 0.004), "MerahTua")
    # kanopi lampu
    box((0, 1.1, z1 + 0.12), (1.5, 0.05, 0.46), "PanelGelap", bevel=0.006)
    box((0, 1.15, z1 + 0.34), (1.54, 0.13, 0.03), "Merah", bevel=0.006)
    for s in (-1, 1):
        box((s * 0.765, 1.15, z1 + 0.12), (0.03, 0.13, 0.46), "Merah", bevel=0.006)
    for y in (1.095, 1.205):
        box((0, y, z1 + 0.357), (1.54, 0.012, 0.012), "Kuningan")
    box((0, 1.37, z1 + 0.31), (1.24, 0.32, 0.03), "HurufGelap", bevel=0.008)
    kaca("Teater", V3(0, 1.225, z1 + 0.328), X, Z, 1.2, 0.014, "Layar")
    tulis("Teater", "TEATER", V3(0, 1.375, z1 + 0.328), X, Y, Z, 0.24, 0.02, "Huruf")
    for k in range(6):
        tube3(V3(-0.45 + 0.18 * k, 1.2, z1 + 0.33), V3(-0.45 + 0.18 * k, 1.3, z1 + 0.33), 0.007, "Baja", segs=5)
    # badan atas: sirip vertikal, layar, jendela pita di samping
    y0, y1 = 1.2, 2.5
    box((0.08, (y0 + y1) / 2, -0.12), (1.78, y1 - y0, 1.18), "Panel")
    f = Fr((0.08, 0, 0.47), X, Y, Z)
    f.box((0.12, 2.0, 0.03), (1.16, 0.7, 0.07), "PanelGelap", bevel=0.01)
    c = f.p(0.12, 2.0, 0.07)
    for i in range(7):
        f.box((-0.56, 1.3 + 0.17 * i, 0.012), (0.2, 0.05, 0.03), "KacaTua")
    for ex, ez, hw, off in ((-Z, X, 0.55, 0.89), (-X, -Z, 0.85, 0.59)):
        g = Fr(V3(0.08, 0, -0.12) + ez * off, ex, Y, ez)
        for j in range(4):
            yy = 1.4 + 0.29 * j
            g.box((0, yy, 0.004), (hw * 1.8, 0.15, 0.016), "KacaBiru")
            n = 7
            for i in range(n):
                jendela("Teater", g.p(-hw * 0.9 + hw * 1.8 * (i + 0.5) / n, yy, 0.015), ex, ez, hw * 1.8 / n - 0.014, 0.142)
            g.box((0, yy + 0.09, 0.012), (hw * 1.84, 0.02, 0.03), "Baja")
    # sisi dan belakang podium: jendela pajangan, poster, pintu karyawan
    for ex, ez, L, o, mid in ((-Z, X, 1.2, x1, -0.17), (Z, -X, 1.2, -x1, -0.17), (-X, -Z, 1.9, -z0 + 0.0, 0)):
        c0 = V3(0, 0, mid) + ez * abs(o) if abs(ez.x) > 0.5 else V3(0, 0, z0)
        g = Fr(c0, ex, Y, ez)
        n = 3 if L < 1.5 else 5
        for i in range(n):
            x = -L / 2 + L * (i + 0.5) / n
            if abs(ez.z) > 0.5 and i == 2:
                g.box((x, 0.42, 0.012), (0.3, 0.7, 0.03), "Baja", bevel=0.004)
                g.box((x + 0.1, 0.42, 0.032), (0.02, 0.06, 0.02), "Kuningan")
                continue
            g.box((x, 0.62, 0.012), (L / n - 0.07, 0.72, 0.03), "Baja", bevel=0.004)
            if i % 2:
                g.box((x, 0.62, 0.03), (L / n - 0.12, 0.66, 0.006), "MerahTua")
            else:
                jendela("Teater", g.p(x, 0.62, 0.029), ex, ez, L / n - 0.12, 0.66)
        g.box((0, 0.14, 0.01), (L + 0.1, 0.12, 0.03), "BetonTua")
    for ex, ez, hw, off in ((-Z, X, 0.59, 0.89), (Z, -X, 0.59, 0.89), (-X, -Z, 0.89, 0.59), (X, Z, 0.89, 0.59)):
        g = Fr(V3(0.08, 0, -0.12) + ez * off, ex, Y, ez)
        for yy in (1.52, 1.84, 2.16):
            g.box((0, yy, 0.0), (hw * 2, 0.007, 0.004), "BetonGelap")
        m = round(hw * 2 / 0.3)
        for i in range(1, m):
            g.box((-hw + hw * 2 * i / m, 1.85, 0.0), (0.007, 1.3, 0.004), "BetonGelap")
    tube3(V3(0.985, 0.1, -0.74), V3(0.985, 2.45, -0.74), 0.014, "BajaMuda", segs=6)
    for x, y in ((0.45, 1.62), (0.45, 1.92), (-0.1, 1.62)):
        box((x, y, -0.79), (0.22, 0.17, 0.1), "Beton", bevel=0.01)
        cyl(V3(x - 0.03, y, -0.842), -Z, 0.06, 0.004, "Baja", segs=16)
    # kaca etalase
    for x, w in ((-0.79, 0.3), (-0.465, 0.29), (0.465, 0.29), (0.79, 0.3)):
        bening("Teater", V3(x, 0.5, z1 - 0.105), X, Z, w, 0.78)
    for x, w in ((-0.79, 0.3), (-0.465, 0.29), (0, 0.6), (0.465, 0.29), (0.79, 0.3)):
        bening("Teater", V3(x, 1.02, z1 - 0.105), X, Z, w, 0.2)
    box((0.08, y1 + 0.03, -0.12), (1.86, 0.08, 1.26), "PanelGelap", bevel=0.008)
    # atap: menara pendingin, penangkal petir, dua lampu sorot
    for x, z in ((0.55, -0.4), (0.2, -0.45), (-0.2, -0.35)):
        box((x, y1 + 0.16, z), (0.26, 0.18, 0.24), "BetonTua", bevel=0.01)
        cyl(V3(x, y1 + 0.25, z), Y, 0.085, 0.02, "Baja", segs=16)
    tube3(V3(0.8, y1 + 0.05, -0.55), V3(0.8, y1 + 0.75, -0.55), 0.012, "BajaMuda", segs=6)
    # menara pojok berkaca dengan seluncuran spiral
    cx, cz, r = -0.78, 0.3, 0.3
    cyl(V3(cx, 1.2, cz), Y, r, 1.6, "KacaBiru", segs=28)
    for j in range(6):
        cyl(V3(cx, 1.2 + 0.31 * j, cz), Y, r + 0.02, 0.035, "Panel", segs=28)
    for k in range(14):
        a = math.tau * k / 14
        box((cx + math.cos(a) * r, 2.0, cz + math.sin(a) * r), (0.014, 1.6, 0.014), "Baja")
        for j in range(5):
            if True:
                b = a + math.pi / 14
                n = V3(math.cos(b), 0, math.sin(b))
                jendela("Teater", V3(cx, 1.375 + 0.31 * j, cz) + n * (r + 0.001), Y.cross(n), n, 0.118, 0.27)
    cyl(V3(cx, 2.8, cz), Y, r + 0.05, 0.05, "Merah", segs=28)
    pts = []
    for k in range(91):
        t = k / 90
        a = math.pi * 0.5 + t * math.tau * 2.75
        pts.append(V3(cx + math.cos(a) * (r + 0.075), 2.66 - 1.32 * t, cz + math.sin(a) * (r + 0.075)))
    polytube(pts, 0.05, "Merah", segs=9)
    # loket kecil dan pembatas antrean
    bx, bz = 1.32, 0.5
    box((bx, 0.3, bz), (0.34, 0.6, 0.28), "MerahTua", bevel=0.012)
    box((bx, 0.63, bz + 0.02), (0.42, 0.05, 0.4), "Panel", bevel=0.008)
    kaca("Teater", V3(bx, 0.42, bz + 0.143), X, Z, 0.24, 0.2)
    box((bx, 0.3, bz + 0.16), (0.32, 0.02, 0.07), "Kuningan", bevel=0.003)
    text_mesh("KARCIS", V3(bx, 0.555, bz + 0.143), X, Y, Z, 0.045, 0.003, "Huruf")
    for z in (0.95, 1.2):
        for i in range(4):
            x = -1.15 + 0.24 * i
            cyl(V3(x, 0.0, z), Y, 0.04, 0.015, "Kuningan", segs=14)
            tube3(V3(x, 0.0, z), V3(x, 0.32, z), 0.008, "Kuningan", segs=6)
            ball((x, 0.33, z), 0.015, "Kuningan", sub=1)
            if i < 3:
                polytube([V3(x + 0.24 * t, 0.3 - 0.07 * math.sin(math.pi * t), z) for t in (0, 0.2, 0.4, 0.6, 0.8, 1)], 0.009, "Tali", segs=5)
    potted_plant((0.5, F, z1 + 0.08), rng, 0.9)
    potted_plant((-0.5, F, z1 + 0.08), rng, 0.9)


# =========================================================== aula
def gedung_aula(rng):
    """Studio latihan di ruko dua lantai: muka kaca terbuka, lantai kayu, cermin, palang balet, toren oranye."""
    x0, x1, z0, z1, F = -0.84, 0.84, -0.52, 0.42, 0.1
    box((0, F / 2 - 0.03, 0.02), (1.72, F + 0.06, 1.12), "Trotoar", bevel=0.01)
    box((0, F + 0.004, -0.05), (1.6, 0.012, 0.92), "Lantai")
    for k in range(7):
        box((0, F + 0.011, -0.47 + 0.14 * k), (1.6, 0.001, 0.004), "Pernis")
    H = 1.08
    box((0, (F + H) / 2, z0), (1.68, H - F, 0.05), "Dinding")
    for x in (x0, x1):
        box((x, (F + H) / 2, (z0 + z1) / 2), (0.05, H - F, z1 - z0), "Bata")
    # cermin, palang, pengeras suara
    box((0, 0.56, z0 + 0.03), (1.5, 0.72, 0.012), "Cermin")
    for x in (-0.5625, -0.1875, 0.1875, 0.5625):
        bening("Aula", V3(x, 0.56, z0 + 0.0375), X, Z, 0.365, 0.72)
    for x in (-0.375, 0, 0.375):
        box((x, 0.56, z0 + 0.038), (0.008, 0.72, 0.006), "BajaMuda")
    tube3(V3(-0.74, 0.46, z0 + 0.12), V3(0.74, 0.46, z0 + 0.12), 0.013, "Pernis", segs=8)
    for x in (-0.6, 0, 0.6):
        tube3(V3(x, 0.46, z0 + 0.12), V3(x, 0.46, z0 + 0.03), 0.008, "BajaMuda", segs=5)
    for x in (-0.7, 0.7):
        box((x, F + 0.16, z0 + 0.16), (0.14, 0.3, 0.13), "HurufGelap", bevel=0.008)
        for y in (0.1, 0.22):
            cyl(V3(x, F + y, z0 + 0.226), Z, 0.045, 0.006, "Baja", segs=14)
    for x in (-0.45, 0.0, 0.45):
        box((x, H - 0.03, -0.05), (0.32, 0.016, 0.05), "Panel")
        kaca("Aula", V3(x, H - 0.045, -0.05), X, -Y, 0.3, 0.036, "NyalaPutih")
    # muka: tiang, pintu kaca digeser ke pinggir
    for x in (x0, -0.42, 0.42, x1):
        box((x, (F + H) / 2, z1), (0.045, H - F, 0.05), "Baja", bevel=0.004)
    for s in (-1, 1):
        for w in (0.0, 0.2):
            box((s * (0.52 + w), 0.54, z1 - 0.01), (0.014, 0.84, 0.014), "BajaMuda")
        for y in (0.13, 0.95):
            box((s * 0.63, y, z1 - 0.01), (0.4, 0.018, 0.018), "BajaMuda")
    # papan nama dan tenda kecil
    box((0, H + 0.08, z1 + 0.03), (1.76, 0.2, 0.06), "Papan", bevel=0.006)
    text_mesh("AULA BELAJAR", V3(0, H + 0.08, z1 + 0.062), X, Y, Z, 0.115, 0.012, "Huruf")
    for i in range(12):
        x = -0.84 + 1.68 * (i + 0.5) / 12
        poly([V3(x - 0.07, H - 0.02, z1 + 0.05), V3(x + 0.07, H - 0.02, z1 + 0.05), V3(x + 0.07, H - 0.13, z1 + 0.27), V3(x - 0.07, H - 0.13, z1 + 0.27)], "Papan" if i % 2 else "Huruf", V3(0, 1, 0.5))
        poly([V3(x - 0.07, H - 0.03, z1 + 0.05), V3(x + 0.07, H - 0.03, z1 + 0.05), V3(x + 0.07, H - 0.14, z1 + 0.27), V3(x - 0.07, H - 0.14, z1 + 0.27)], "TrotoarB", V3(0, -1, -0.5))
    # lantai dua
    y0, y1 = H, 2.02
    box((0, (y0 + y1) / 2 + 0.03, (z0 + z1) / 2), (1.72, y1 - y0 - 0.02, z1 - z0), "Dinding")
    f = Fr((0, 0, z1), X, Y, Z)
    for i in range(4):
        x = -0.6 + 0.4 * i
        f.box((x, 1.62, 0.008), (0.3, 0.46, 0.03), "Baja", bevel=0.004)
        f.box((x, 1.62, 0.018), (0.26, 0.42, 0.016), "KacaBiru")
        for sx in (-1, 1):
            jendela("Aula", f.p(x + sx * 0.066, 1.62, 0.028), X, Z, 0.118, 0.41)
        f.box((x, 1.62, 0.03), (0.012, 0.42, 0.012), "Baja")
        f.box((x, 1.36, 0.05), (0.34, 0.025, 0.1), "Beton", bevel=0.004)
    for x in (-0.8, -0.4, 0.0, 0.4, 0.8):
        f.box((x, 1.62, 0.02), (0.05, 0.78, 0.06), "Bata", bevel=0.004)
    for x, y in ((-0.6, 1.42), (0.2, 1.42)):                  # AC
        f.box((x, y, 0.13), (0.22, 0.14, 0.1), "Panel", bevel=0.008)
        cyl(f.p(x - 0.03, y, 0.18), Z, 0.05, 0.004, "Baja", segs=16)
    for ex, ez, hw in ((-Z, X, 0.3), (Z, -X, 0.3)):
        g = Fr(V3(0, 0, (z0 + z1) / 2) + ez * 0.862, ex, Y, ez)
        for x in (-0.2, 0.2):
            g.box((x, 1.62, 0.004), (0.24, 0.38, 0.016), "Baja")
            for sx in (-1, 1):
                jendela("Aula", g.p(x + sx * 0.052, 1.62, 0.0135), ex, ez, 0.095, 0.34)
        # mural lengkung di dinding bata: gerak tangan yang diulang sampai jadi
        g.box((0, 0.6, 0.004), (0.78, 0.78, 0.014), "Papan")
        for u, q in ((-0.39, 0.0), (0.39, math.pi / 2)):
            for k, m in enumerate(("Layar", "LayarC", "Huruf", "BajajBiru")):
                r0, r1 = 0.09 + 0.1 * k, 0.17 + 0.1 * k
                if u > 0 and k > 1:
                    continue
                for j in range(16):
                    t0, t1 = q + math.pi / 2 * j / 16, q + math.pi / 2 * (j + 1) / 16
                    poly([g.p(u + r * math.cos(t), 0.21 + r * math.sin(t), 0.0125) for r, t in ((r0, t0), (r1, t0), (r1, t1), (r0, t1))], m, ez)
        cyl(g.p(0.2, 0.8, 0.012), ez, 0.085, 0.004, "LayarC", segs=28)
    box((0, y1 + 0.05, (z0 + z1) / 2), (1.8, 0.1, z1 - z0 + 0.08), "Beton", bevel=0.008)
    for sx in (-1, 1):
        box((sx * 0.86, y1 + 0.14, (z0 + z1) / 2), (0.05, 0.12, z1 - z0 + 0.06), "Beton", bevel=0.005)
    box((0, y1 + 0.14, z1 + 0.01), (1.76, 0.12, 0.05), "Beton", bevel=0.005)
    # toren air di rangka besi, jemuran kaus latihan
    for sx in (-1, 1):
        for sz in (-1, 1):
            tube3(V3(0.5 + sx * 0.13, y1 + 0.08, -0.2 + sz * 0.13), V3(0.5 + sx * 0.11, y1 + 0.4, -0.2 + sz * 0.11), 0.012, "Baja", segs=5)
    tlathe([(0.001, 0.0), (0.17, 0.0), (0.175, 0.05), (0.165, 0.06), (0.175, 0.12), (0.165, 0.13), (0.175, 0.2), (0.165, 0.21), (0.17, 0.27), (0.07, 0.34), (0.07, 0.37), (0.001, 0.37)],
           V3(0.5, y1 + 0.4, -0.2), Y, "Toren", segs=22, smooth=False)
    for x in (-0.65, 0.1):
        tube3(V3(x, y1 + 0.08, -0.1), V3(x, y1 + 0.42, -0.1), 0.008, "Baja", segs=5)
    tube3(V3(-0.65, y1 + 0.41, -0.1), V3(0.1, y1 + 0.41, -0.1), 0.003, "Baja", segs=4)
    for i, m in enumerate(("Layar", "Huruf", "LayarC", "BajajBiru")):
        box((-0.55 + 0.17 * i, y1 + 0.33, -0.1), (0.11, 0.15, 0.008), m)
    potted_plant((0.62, F, z1 + 0.08), rng, 0.7)
    potted_plant((-0.62, F, z1 + 0.08), rng, 0.7)


# =========================================================== peron
def peron(rng):
    """Peron kota: tapak dan tangga sama dengan HalteTunas (STATION_SPEC.tunas)."""
    x0, x1, z0, z1, F = -1.3, 1.3, -0.55, 0.55, 0.18
    box((0, F / 2 - 0.01, 0), (x1 - x0 - 0.03, F - 0.03, z1 - z0 - 0.03), "BetonTua")
    n = 13
    for i in range(n):
        for j in range(5):
            x = x0 + (x1 - x0) * (i + 0.5) / n
            z = z0 + 0.88 * (j + 0.5) / 5
            box((x, F - 0.015, z), (0.196, 0.03, 0.172), "Trotoar" if (i + j) % 2 else "TrotoarB", bevel=0.003)
        x = x0 + (x1 - x0) * (i + 0.5) / n
        box((x, F - 0.013, 0.385), (0.196, 0.032, 0.1), "Ubin", bevel=0.003)
        for a in (-0.06, 0, 0.06):
            for b in (-0.025, 0.025):
                cyl(V3(x + a, F + 0.002, 0.385 + b), Y, 0.012, 0.005, "Ubin", segs=8)
        box((x, F - 0.015, 0.495), (0.196, 0.034, 0.11), "Beton", bevel=0.004)
    for x, z, w, d in ((0.85, z0, 0.56, 0), (x0, 0.0, 0.8, 1)):
        for k, hh in enumerate((0.12, 0.06)):
            if d:
                box((x - 0.06 - k * 0.1, hh / 2, z), (0.1, hh, w), "Beton", bevel=0.005)
            else:
                box((x, hh / 2, z - 0.06 - k * 0.1), (w, hh, 0.1), "Beton", bevel=0.005)
    # atap baja putih di dua tiang bercabang
    for x in (-0.55, 0.55):
        box((x, 0.6, -0.36), (0.07, 0.86, 0.07), "Baja", bevel=0.01)
        beam(V3(x, 0.98, -0.36), V3(x, 1.2, 0.3), 0.045, 0.045, "Baja")
        beam(V3(x, 0.98, -0.36), V3(x, 1.12, -0.62), 0.045, 0.045, "Baja")
    pr = [(-0.68, 1.12), (-0.36, 1.1), (0.0, 1.14), (0.35, 1.22), (0.5, 1.28)]
    for (a, ya), (b, yb) in zip(pr, pr[1:]):
        m = V3(0, (ya + yb) / 2 + 0.03, (a + b) / 2)
        d = V3(0, yb - ya, b - a)
        tbox(m, X, d.normalized().cross(X), d.normalized(), (2.3, 0.03, d.length + 0.004), "Panel")
    for x in (-1.15, 1.15):
        for (a, ya), (b, yb) in zip(pr, pr[1:]):
            beam(V3(x, ya + 0.03, a), V3(x, yb + 0.03, b), 0.03, 0.05, "Merah")
    for x in (-0.8, 0.0, 0.8):
        kaca("Peron", V3(x, 1.118, -0.05), X, -Y, 0.5, 0.05, "NyalaPutih")
        box((x, 1.13, -0.05), (0.54, 0.02, 0.08), "BajaMuda")
    # bangku, papan nama, papan jadwal digital
    for k in range(3):
        box((-0.0, 0.38, -0.33 + 0.055 * k), (0.88, 0.02, 0.045), "Pernis", bevel=0.004)
    for x in (-0.36, 0.36):
        box((x, 0.28, -0.28), (0.03, 0.2, 0.16), "Baja", bevel=0.004)
    box((0.95, 0.7, 0.18), (0.62, 0.24, 0.03), "BusTua", bevel=0.008)
    text_mesh("TUNAS", V3(0.95, 0.73, 0.197), X, Y, Z, 0.11, 0.004, "Huruf")
    text_mesh("KOTA          SOROT", V3(0.95, 0.63, 0.197), X, Y, Z, 0.034, 0.003, "Ubin")
    for x in (0.72, 1.18):
        box((x, 0.39, 0.18), (0.025, 0.42, 0.025), "Baja")
    box((-0.55, 0.92, 0.12), (0.5, 0.15, 0.04), "HurufGelap", bevel=0.006)
    for x in (-0.72, -0.38):
        tube3(V3(x, 0.98, 0.12), V3(x, 1.17, 0.12), 0.006, "Baja", segs=5)
    text_mesh("SOROT  SEBENTAR LAGI", V3(-0.55, 0.92, 0.142), X, Y, Z, 0.036, 0.002, "LayarC")


# =========================================================== jalan
JL, JW = 3.5, 0.42       # panjang total, setengah lebar aspal


def jalan(rng):
    """Jalan kota lurus sejajar z, ujungnya membulat, trotoar dan kerb hitam putih di kedua sisi."""
    n = 14
    L2 = JL / 2 - JW
    out = [V3(JW * math.cos(math.pi * k / n), 0.045, L2 + JW * math.sin(math.pi * k / n)) for k in range(n + 1)]
    out += [V3(-JW * math.cos(math.pi * k / n), 0.045, -L2 - JW * math.sin(math.pi * k / n)) for k in range(n + 1)]
    poly(out, "Aspal", Y)
    m = len(out)
    for i in range(m):                            # kerb mengikuti tepi
        a, b = out[i], out[(i + 1) % m]
        L = (b - a).length
        if L < 0.01:
            continue
        k = max(1, round(L / 0.11))
        u = (b - a) / L
        nrm = V3(u.z, 0, -u.x)
        if nrm.dot((a + b) / 2 - V3(0, 0, max(-L2, min(L2, (a.z + b.z) / 2)))) < 0:
            nrm = -nrm
        for j in range(k):
            c = a + u * L * (j + 0.5) / k + nrm * 0.03
            c.y = 0.03
            tbox(c, u, Y, u.cross(Y), (L / k - 0.004, 0.09, 0.06), "KerbHitam" if (i + j) % 2 else "KerbPutih", 0.004)
    for k in range(6):
        box((0, 0.0465, -L2 + 0.3 + 2 * L2 * k / 6), (0.03, 0.003, 0.24), "Cat")
    for k in range(6):                            # zebra di tengah
        box((-JW + 0.09 + 0.135 * k, 0.0465, -0.95), (0.07, 0.003, 0.4), "Cat")


def roda(x, y, z, r, w, s, baut=0):
    """Roda: ban mulai dari z ke luar setebal w, pelek dan tutup as di muka luarnya."""
    luar = z + s * w
    cyl(V3(x, y, z), Z * s, r, w - r * 0.08, "Ban", segs=28)
    cyl(V3(x, y, luar - s * r * 0.08), Z * s, r, r * 0.08, "Ban", segs=28, r1=r * 0.92)
    cyl(V3(x, y, luar), Z * s, r * 0.62, 0.003, "Krom", segs=24)
    cyl(V3(x, y, luar + s * 0.003), Z * s, r * 0.5, 0.002, "BajaMuda", segs=24)
    cyl(V3(x, y, luar + s * 0.005), Z * s, r * 0.2, 0.009, "Krom", segs=14, r1=r * 0.15)
    for k in range(baut):
        a = math.tau * k / baut
        cyl(V3(x + r * 0.35 * math.cos(a), y + r * 0.35 * math.sin(a), luar + s * 0.005), Z * s, r * 0.045, 0.006, "Ban", segs=6)


def bus(rng):
    """Bus kota, moncong ke +x, pintu di +z: jendela hitam menyambung, lengkung roda, panel."""
    L, W, H0 = 2.1, 0.56, 0.12
    f = Fr((0, 0, 0), X, Y, Z)
    # badan: penampang membulat ditarik sepanjang x
    prof = [(0.265, H0), (0.28, 0.2), (0.28, 0.5), (0.276, 0.86), (0.262, 0.93), (0.225, 0.975), (0.14, 0.995), (0.0, 1.0)]
    prof = prof + [(-z, y) for z, y in reversed(prof[:-1])]
    xs = [(-L / 2, 0.93, 0.985), (-L / 2 + 0.03, 0.985, 1.0), (-L / 2 + 0.09, 1.0, 1.0), (L / 2 - 0.12, 1.0, 1.0), (L / 2 - 0.045, 0.985, 0.995), (L / 2, 0.92, 0.97)]
    for (xa, wa, ha), (xb, wb, hb) in zip(xs, xs[1:]):
        for (z0, y0), (z1, y1) in zip(prof, prof[1:]):
            ym = (y0 + y1) / 2
            m = "BusBiru" if ym < 0.5 else ("BusPutih" if ym > 0.86 else "HurufGelap")
            poly([V3(xa, y0 * ha, z0 * wa), V3(xb, y0 * hb, z0 * wb), V3(xb, y1 * hb, z1 * wb), V3(xa, y1 * ha, z1 * wa)], m, V3(0, ym - 0.5, z0 + z1))
    for s, (x, w, h) in ((-1, xs[0]), (1, xs[-1])):
        for lo, hi, m in ((0, 0.5, "BusBiru"), (0.5, 0.86, "HurufGelap"), (0.86, 1.01, "BusPutih")):
            q = [(z, min(hi, max(lo, y))) for z, y in prof if lo - 0.001 <= y <= hi + 0.001]
            if lo == 0.5:
                q = [(0.28, 0.5), (0.276, 0.86), (-0.276, 0.86), (-0.28, 0.5)]
            poly([V3(x, y * h, z * w) for z, y in q], m, X * s)
    box((0, 0.15, 0), (L - 0.12, 0.1, W - 0.08), "Ban")
    for s in (-1, 1):
        zz = s * 0.281
        for y, h, m in ((0.5, 0.012, "Krom"), (0.31, 0.016, "BusTua"), (0.16, 0.02, "BusTua")):
            box((0, y, zz), (L - 0.2, h, 0.008), m, bevel=0.002)
        for x in (-0.9, -0.36, -0.08, 0.2, 0.44, 0.93):
            box((x, 0.33, zz), (0.004, 0.33, 0.003), "BusTua")
        for x, w in ((-0.83, 0.33), (-0.48, 0.33), (-0.12, 0.35), (0.24, 0.33), (0.57, 0.27), (0.86, 0.24)):
            jendela("Bus", V3(x, 0.685, zz), X * s, Z * s, w, 0.315)
            if x < 0.5:
                box((x, 0.76, zz + s * 0.002), (w - 0.02, 0.006, 0.004), "Krom")
        for x in (-0.62, 0.66):
            cyl(V3(x, 0.135, s * 0.262), Z * s, 0.158, 0.0215, "Ban", segs=28)
            roda(x, 0.125, s * 0.222, 0.125, 0.07, s, baut=8)
        box((L / 2 - 0.012, 0.28, s * 0.185), (0.03, 0.07, 0.12), "Ban", bevel=0.01)
        for z in (0.16, 0.21):
            cyl(V3(L / 2 + 0.004, 0.285, s * z), X, 0.022, 0.01, "Lampu", segs=14)
        box((L / 2 + 0.003, 0.225, s * 0.185), (0.012, 0.014, 0.1), "LayarC", bevel=0.003)
        for y, m in ((0.42, "LampuRem"), (0.36, "LayarC"), (0.3, "LampuRem")):
            box((-L / 2 - 0.003, y, s * 0.215), (0.014, 0.045, 0.04), m, bevel=0.006)
        polytube([V3(L / 2 - 0.06, 0.88, s * 0.27), V3(L / 2 + 0.05, 0.9, s * 0.3), V3(L / 2 + 0.09, 0.82, s * 0.31)], 0.007, "Ban")
        box((L / 2 + 0.085, 0.75, s * 0.31), (0.022, 0.13, 0.055), "Ban", bevel=0.01)
    for xc in (0.86, -0.3):                       # pintu lipat berkaca
        for d in (-0.07, 0.07):
            box((xc + d, 0.5, 0.2855), (0.133, 0.68, 0.012), "Ban", bevel=0.004)
            jendela("Bus", V3(xc + d, 0.52, 0.2925), X, Z, 0.108, 0.58)
        box((xc, 0.15, 0.285), (0.28, 0.02, 0.02), "Krom")
    jendela("Bus", V3(L / 2 + 0.004, 0.66, 0), -Z, X, 0.47, 0.32)
    for z in (-0.1, 0.12):
        beam(V3(L / 2 + 0.012, 0.515, z), V3(L / 2 + 0.012, 0.7, z + 0.09), 0.006, 0.006, "Ban")
    box((L / 2 - 0.006, 0.9, 0), (0.02, 0.07, 0.4), "HurufGelap", bevel=0.004)
    text_mesh("KOTA  TEATER", V3(L / 2 + 0.005, 0.9, 0), -Z, Y, X, 0.045, 0.002, "LayarC")
    box((L / 2 - 0.002, 0.42, 0), (0.008, 0.05, 0.3), "Ban", bevel=0.004)
    box((L / 2 + 0.004, 0.17, 0), (0.03, 0.09, 0.5), "BusTua", bevel=0.014)
    box((L / 2 + 0.02, 0.18, 0), (0.006, 0.042, 0.14), "Ban")
    text_mesh("B 2018 T", V3(L / 2 + 0.0235, 0.18, 0), -Z, Y, X, 0.028, 0.002, "BusPutih")
    text_mesh("BUS KOTA", V3(0.2, 0.405, 0.2835), X, Y, Z, 0.055, 0.001, "BusPutih")
    text_mesh("BUS KOTA", V3(0.0, 0.405, -0.2835), -X, Y, -Z, 0.055, 0.001, "BusPutih")
    for x in (-0.5, 0.3):
        box((x, 1.02, 0), (0.44, 0.05, 0.3), "Beton", bevel=0.018)
        for k in range(6):
            box((x - 0.15 + 0.06 * k, 1.047, 0), (0.03, 0.004, 0.24), "BetonGelap")


def bajaj(rng):
    """Bajaj biru, moncong ke +x."""
    for s in (-1, 1):
        roda(-0.22, 0.075, s * 0.19, 0.075, 0.045, s)
        q = [(-0.32, 0.1), (0.2, 0.1), (0.3, 0.2), (0.24, 0.36), (-0.32, 0.36)]
        poly([V3(x, y, s * 0.205) for x, y in q], "BajajBiru", Z * s)
        poly([V3(x, y, s * 0.196) for x, y in q], "BajajBiru", -Z * s)
        for a, b in (((0.24, 0.36), (0.13, 0.62)), ((-0.1, 0.36), (-0.1, 0.64)), ((-0.32, 0.36), (-0.3, 0.62))):
            tube3(V3(a[0], a[1], s * 0.2), V3(b[0], b[1], s * 0.185), 0.011, "BajajBiru", segs=6)
        box((-0.05, 0.36, s * 0.202), (0.56, 0.02, 0.02), "Krom", bevel=0.003)
        cyl(V3(0.33, 0.29, s * 0.1), X, 0.032, 0.03, "Lampu", segs=14)
        box((-0.335, 0.22, s * 0.15), (0.014, 0.06, 0.04), "LampuRem")
    cyl(V3(0.3, 0.07, 0), Z, 0.07, 0.05, "Ban", segs=20)
    poly([V3(-0.32, 0.1, -0.2), V3(-0.32, 0.1, 0.2), V3(-0.32, 0.36, 0.2), V3(-0.32, 0.36, -0.2)], "BajajBiru", -X)
    poly([V3(0.3, 0.2, -0.2), V3(0.3, 0.2, 0.2), V3(0.24, 0.36, 0.2), V3(0.24, 0.36, -0.2)], "BajajBiru", X)
    box((0.31, 0.2, 0), (0.09, 0.2, 0.16), "BajajBiru", bevel=0.03)
    poly([V3(0.245, 0.37, -0.19), V3(0.245, 0.37, 0.19), V3(0.135, 0.61, 0.175), V3(0.135, 0.61, -0.175)], "KacaMobil", X)
    poly([V3(0.24, 0.37, -0.19), V3(0.24, 0.37, 0.19), V3(0.13, 0.61, 0.175), V3(0.13, 0.61, -0.175)], "KacaMobil", -X)
    poly([V3(-0.325, 0.36, -0.19), V3(-0.325, 0.36, 0.19), V3(-0.31, 0.62, 0.18), V3(-0.31, 0.62, -0.18)], "Terpal", -X)
    box((-0.09, 0.64, 0), (0.5, 0.04, 0.42), "Terpal", bevel=0.02)
    box((-0.03, 0.11, 0), (0.5, 0.02, 0.38), "Terpal")
    box((-0.2, 0.24, 0), (0.16, 0.09, 0.36), "Jok", bevel=0.02)
    box((-0.28, 0.38, 0), (0.05, 0.22, 0.36), "Jok", bevel=0.02)
    box((0.06, 0.24, 0), (0.12, 0.08, 0.2), "Jok", bevel=0.02)
    tube3(V3(0.17, 0.4, -0.1), V3(0.17, 0.4, 0.1), 0.009, "Krom", segs=6)
    tube3(V3(0.17, 0.4, 0), V3(0.26, 0.2, 0), 0.01, "Krom", segs=6)


def halte_bus(rng):
    """Halte bus, terbuka ke +z."""
    box((0, 0.03, 0), (1.3, 0.06, 0.5), "Trotoar", bevel=0.008)
    for x in (-0.56, 0.56):
        box((x, 0.5, -0.17), (0.04, 0.9, 0.04), "Baja", bevel=0.005)
        beam(V3(x, 0.93, -0.19), V3(x, 1.0, 0.24), 0.035, 0.035, "Baja")
    tbox(V3(0, 0.985, 0.02), X, V3(0, 1, -0.16).normalized(), V3(0, 0.16, 1).normalized(), (1.34, 0.03, 0.56), "BusBiru", 0.008)
    for y in (0.24, 0.76):
        box((0, y, -0.175), (1.08, 0.02, 0.016), "BajaMuda")
    box((0, 0.28, -0.08), (0.9, 0.022, 0.15), "Pernis", bevel=0.004)
    for x in (-0.36, 0.36):
        box((x, 0.16, -0.08), (0.03, 0.22, 0.12), "Baja", bevel=0.004)
    box((0, 0.88, 0.24), (0.8, 0.12, 0.025), "BusTua", bevel=0.006)
    text_mesh("HALTE TEATER", V3(0, 0.88, 0.254), X, Y, Z, 0.07, 0.003, "Huruf")
    box((0.52, 0.5, 0.05), (0.03, 0.66, 0.36), "Baja", bevel=0.006)
    bening("Halte", V3(0, 0.5, -0.168), X, Z, 1.06, 0.5)
    for s in (-1, 1):
        kaca("Halte", V3(0.52 + s * 0.017, 0.5, 0.05), Z * -s, X * s, 0.31, 0.6, "Layar" if s > 0 else "LayarC")


def lampu_kota(rng):
    tlathe([(0.001, 0), (0.05, 0), (0.05, 0.05), (0.025, 0.09), (0.018, 0.5), (0.014, 1.5), (0.001, 1.5)], V3(0, 0, 0), Y, "Baja", segs=10)
    polytube([V3(0, 1.42, 0), V3(0, 1.56, 0.06), V3(0, 1.6, 0.2), V3(0, 1.6, 0.34)], 0.012, "Baja", segs=6)
    box((0, 1.6, 0.36), (0.07, 0.022, 0.2), "BajaMuda", bevel=0.006)
    kaca("Lampu", V3(0, 1.587, 0.37), X, -Y, 0.055, 0.15, "NyalaPutih")
    box((0, 1.05, 0.09), (0.012, 0.3, 0.13), "Merah")
    tube3(V3(0, 1.2, 0), V3(0, 1.2, 0.16), 0.005, "Baja", segs=4)


# =========================================================== garis langit
def monas(rng):
    box((0, 0.1, 0), (1.5, 0.2, 1.5), "Trotoar", bevel=0.03)
    # cawan: melebar dari leher ke bibir
    a, b, y0, y1 = 0.2, 0.62, 0.35, 0.72
    box((0, 0.28, 0), (0.42, 0.2, 0.42), "Marmer", bevel=0.01)
    for ex, ez in SISI:
        poly([ez * a - ex * a + Y * y0, ez * a + ex * a + Y * y0, ez * b + ex * b + Y * y1, ez * b - ex * b + Y * y1], "Marmer", ez - Y)
    box((0, y1 + 0.04, 0), (2 * b, 0.08, 2 * b), "Marmer", bevel=0.01)
    H = 5.4
    r0, r1 = 0.17, 0.075
    for ex, ez in SISI:
        for s in (-1, 1):
            poly([ez * r0 * 0.75 + Y * y1, ez * r0 + ex * s * r0 + Y * y1, ez * r1 + ex * s * r1 + Y * H, ez * r1 * 0.75 + Y * H], "Marmer", ez)
    tlathe([(0.07, 0), (0.1, 0.1), (0.22, 0.2), (0.22, 0.26), (0.1, 0.27), (0.001, 0.27)], V3(0, H - 0.06, 0), Y, "Marmer", segs=20)
    tlathe([(0.09, 0), (0.15, 0.09), (0.15, 0.2), (0.09, 0.36), (0.045, 0.52), (0.001, 0.7)], V3(0.0, H + 0.2, 0), Y, "Emas", segs=9, smooth=False)
    ball((0.05, H + 0.42, 0.03), 0.1, "Emas", sub=1, squash=(0.8, 1.7, 0.8))
    kaca("Monas", V3(0, 0.5, 0), X, Y, 0.01, 0.01)
    for ex, ez in SISI:
        kaca("Monas", ez * (b + 0.004) + Y * (y1 + 0.03), ex, ez, 1.1, 0.03, "Nyala")


def jalur_layang(rng):
    """Satu ruas 4 m jalur layang beton, tiang di tengahnya, dari laut."""
    box((0, 0.6, 0), (0.42, 1.6, 0.42), "Beton", bevel=0.05)
    box((0, 1.47, 0), (0.8, 0.22, 1.0), "Beton", bevel=0.05)
    box((0, 1.66, 0), (3.98, 0.18, 1.1), "BetonTua")
    for s in (-1, 1):
        box((0, 1.83, s * 0.53), (3.98, 0.24, 0.06), "Panel")
        box((0, 1.77, s * 0.2), (3.98, 0.04, 0.05), "Baja")


def kereta_kota(rng):
    """Kereta layang tiga gerbong, memanjang di x."""
    for k in range(3):
        x = (k - 1) * 2.0
        box((x, 0.45, 0), (1.9, 0.72, 0.72), "BusPutih", bevel=0.08)
        box((x, 0.53, 0), (1.84, 0.27, 0.735), "KacaTua", bevel=0.02)
        box((x, 0.2, 0), (1.9, 0.09, 0.735), "Merah", bevel=0.01)
        box((x, 0.06, 0), (1.5, 0.12, 0.5), "Ban")
        for s in (-1, 1):
            for i in range(4):
                jendela("Kereta", V3(x - 0.69 + 0.46 * i, 0.53, s * 0.3695), X * s, Z * s, 0.4, 0.25)
    for s in (-1, 1):
        box((s * 2.0, 0.4, 0), (0.2, 0.4, 0.3), "BusPutih")
        kaca("Kereta", V3(s * 2.952, 0.24, 0.2), -Z * s, X * s, 0.1, 0.06, "NyalaPutih")
        kaca("Kereta", V3(s * 2.952, 0.24, -0.2), -Z * s, X * s, 0.1, 0.06, "NyalaPutih")
        box((s * 2.945, 0.55, 0), (0.02, 0.26, 0.5), "KacaTua", bevel=0.004)


GROUPS = {
    "kota": ([("GedungTeater", gedung_teater, 0.0, 0.0), ("KacaTeater", nyala("Teater"), 0.0, 6.0), ("JendelaTeater", panel(JENDELA, "Teater"), 0.0, 12.0), ("BeningTeater", panel(BENING, "Teater"), 0.0, 16.0), ("GedungAula", gedung_aula, 4.5, 0.0), ("KacaAula", nyala("Aula"), 4.5, 6.0), ("JendelaAula", panel(JENDELA, "Aula"), 4.5, 12.0), ("BeningAula", panel(BENING, "Aula"), 4.5, 16.0),
              ("PeronTunas", peron, 9.0, 0.0), ("KacaPeron", nyala("Peron"), 9.0, 6.0), ("JalanKota", jalan, 12.5, 0.0), ("Bus", bus, 16.0, 0.0), ("JendelaBus", panel(JENDELA, "Bus"), 16.0, 6.0),
              ("Bajaj", bajaj, 19.0, 0.0), ("HalteBus", halte_bus, 21.5, 0.0), ("KacaHalte", nyala("Halte"), 21.5, 6.0), ("BeningHalte", panel(BENING, "Halte"), 21.5, 12.0), ("LampuKota", lampu_kota, 24.0, 0.0), ("KacaLampuKota", nyala("Lampu"), 24.0, 6.0)], 4096, 2048),
    "langit": ([("Monas", monas, 0.0, 0.0), ("KacaMonas", nyala("Monas"), 0.0, 12.0), ("JalurLayang", jalur_layang, 5.0, 0.0),
                ("KeretaKota", kereta_kota, 12.0, 0.0), ("KacaKeretaKota", nyala("Kereta"), 12.0, 12.0), ("JendelaKeretaKota", panel(JENDELA, "Kereta"), 12.0, 14.0)], 1024, 1024),
}
props, res, nres = GROUPS[GROUP]
build_bake_export(props, f"pulau-tunas-{GROUP}", OUT, int(arg("--res", res)), SAMPLES, scene, stats=bool(arg("--stats", "")), unit=1.0,
                  ao_distance=0.4, ao_strength=0.8, normal_res=int(arg("--nres", nres)), rng=random.Random(18))
