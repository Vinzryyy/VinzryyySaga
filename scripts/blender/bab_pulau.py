"""
Bangunan bab dan titik kisah Kepulauan Kereta Kenangan, standar arsip.py, satu
kit dengan stasiun (stasiun_kit.py). Gaya Jepang kuno. Eli tidak pernah
digambar; tidak ada tulisan doa/surat karangan (papan doa dan surat hanya
goresan tinta tanpa kata).

Bingkai lokal tiap potongan sama dengan blok kasar di Linimasa.jsx
(landmark()): asal di kaki bangunan, y 0 = tanah (layout.js L.y), +z menghadap
pusat pulau (arah pemain datang).

Potongan (bab-pulau.glb / .webp / -n.webp):
- TeaterTunas: gedung teater kayu zaman Edo (shibai-goya): menara genderang
  (yagura) bertirai di atas pintu, papan nama TEATER, deretan lentera,
  papan acara, loket karcis kecil, nobori.
- AulaTunas: aula belajar (terakoya): beranda kayu, shoji geser setengah
  terbuka, tatami dan meja rendah di dalam, batu pijakan dengan sandal.
- PanggungSorot: panggung noh di puncak bukit: lantai hinoki, empat tiang,
  atap tembaga, dinding belakang berlukis pinus, jembatan hashigakari dengan
  tirai lima warna, tangga depan, dua keranjang api (takigi).
  Tiang-tiang turun mengikuti lereng bukit (layout.js hill, r 2,4 h 0,85).
- MercusuarLangit: menara lampu batu (tōmyōdai): batu bertumpuk melandai,
  rumah lampu kayu berkisi di puncak (inti cahayanya dari kode), atap limas.
- KedaiLangit: kedai teh (chaya): dapur terbuka, rak teko, bangku berkain
  merah dan payung merah besar di depan.
- RakDoa: rak papan doa (ema) beratap dan lentera batu (kartu KISAH.doa).
  RakDoaEmaAtas / RakDoaEmaBawah: papan-papan yang bergantung di palang atas
  (dengan papan biru #SURVIVE yang lebih besar di tengah) dan bawah, asalnya
  di palang (y 0,56 dan 0,3) supaya kode bisa mengayunkannya tertiup angin.
- RuangTunggu: ruang tunggu kecil bergaya tepi laut (kayu memutih, genteng
  lavender): bangku panjang, jadwal kereta, jam, meja dengan surat terbuka
  dan vas bunga (kartu KISAH.bertahan).

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/bab_pulau.py -- \\
      [--out public/models] [--res 4096] [--samples 96] [--stats 1] [--only Nama] [--group tunas|sorot|langit]
"""
import math
import os
import random
import sys
from contextlib import contextmanager

import bpy  # noqa: F401
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 4096))
SAMPLES = int(arg("--samples", 96))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403
import stasiun_kit as SK  # noqa: E402
from stasiun_kit import (V3, Wall, bench, box, cyl, noren, potted_plant, sign_board, sliding_door,  # noqa: E402
                         text_mesh, wall_clock, water_barrel)


def irimoya(*a, **kw):
    kw.setdefault("seg", 2)
    kw.setdefault("ridge_piece", 0.1)
    return SK.irimoya(*a, **kw)


def canopy(*a, **kw):
    kw.setdefault("seg", 2)
    kw.setdefault("nc", 8)
    return SK.canopy(*a, **kw)


def chochin(*a, **kw):
    kw.setdefault("ribs", 4)
    kw.setdefault("segs", 10)
    return SK.chochin(*a, **kw)


K.PAL.update({
    "NorenRed": ("#a8382c", "cloth"), "Pin": ("#b03a3a", "plain"), "Sprout": ("#7cbf52", "plain"), "MakuRed": ("#9a3026", "cloth"), "MakuBlack": ("#2a2420", "cloth"),
    "SignBlue": ("#9fb4dc", "paint"),
    "Copper0": ("#5f8c7a", "roof"), "Copper1": ("#557e6e", "roof"), "Copper2": ("#6c9a86", "roof"),
    "CopperRidge": ("#4a7062", "roof"), "Hinoki": ("#b08a5e", "wood_y"), "HinokiH": ("#a88258", "wood_h"),
    "PineBark": ("#5a4232", "plain"), "PineGreen": ("#3f6a3a", "plain"), "PineDark": ("#2f5430", "plain"),
    "PaintBoard": ("#c8ae80", "wood_v"),
    "Maku0": ("#3e7a4e", "cloth"), "Maku1": ("#d8b44a", "cloth"), "Maku2": ("#b0402e", "cloth"),
    "Maku3": ("#ece4d4", "cloth"), "Maku4": ("#5a3e7a", "cloth"),
    "Firewood": ("#6a4a30", "bark"), "Ember": ("#c8603a", "plain"),
    "Felt": ("#b8382e", "cloth"), "Parasol": ("#c0442e", "cloth"), "Teapot": ("#4a3a2e", "plain"),
    "Cup": ("#e8e0d0", "plain"), "TeaJar": ("#8a6a42", "plain"),
    "Ema": ("#c8a878", "wood_h"), "EmaOld": ("#a88a60", "wood_h"), "EmaBlue": ("#4a74b0", "paint"),
    "PostSea": ("#efe8da", "wood_v"), "PostSeaH": ("#efe8da", "wood_h"), "BoardSea": ("#8cc0e0", "wood_v"),
    "BoardSeaH": ("#8cc0e0", "wood_h"), "Lav0": ("#74679a", "roof"), "Lav1": ("#64588a", "roof"),
    "Lav2": ("#8a7eac", "roof"), "LavRidge": ("#574c7a", "roof"),
    "Biru0": ("#4f8fc4", "roof"), "Biru1": ("#437fb4", "roof"), "Biru2": ("#66a4d4", "roof"),
    "BiruRidge": ("#376c9c", "roof"),
    "GlassBlue": ("#8cc4d8", "plain"),
    "Flower0": ("#f2e6f0", "plain"), "Flower1": ("#e8a4bc", "plain"), "Flower2": ("#f4d06a", "plain"),
})

COPPER = ["Copper0", "Copper0", "Copper1", "Copper2", "Copper0"]
LAV = ["Lav0", "Lav0", "Lav1", "Lav2", "Lav0"]
BIRU = ["Biru0", "Biru0", "Biru1", "Biru2", "Biru0"]


@contextmanager
def lv(floor, top):
    """Floor and wall-plate height the kit's walls, benches and roof soffits read."""
    old = (SK.FLOOR, SK.KOSHI, SK.TOP)
    SK.FLOOR, SK.KOSHI, SK.TOP = floor, floor + 0.36, top
    try:
        yield
    finally:
        SK.FLOOR, SK.KOSHI, SK.TOP = old


@contextmanager
def at(dx, dz):
    """Build moved by (dx, dz) (the roof helpers are centred on the origin)."""
    K.OFF[0] += dx
    K.OFF[1] += dz
    try:
        yield
    finally:
        K.OFF[0] -= dx
        K.OFF[1] -= dz


@contextmanager
def mats(**swap):
    import prop_kit as PK
    mods = [K, SK, PK, sys.modules[__name__]]
    orig = K.M
    old = [(m, m.M) for m in mods if hasattr(m, "M")]

    def remap(name):
        return orig(swap.get(name, name))
    for m, _ in old:
        m.M = remap
    try:
        yield
    finally:
        for m, f in old:
            m.M = f


def plinth(rng, x0, x1, z0, z1, y1, y0=-0.12, top="Doma"):
    """Dressed stone footing round x0..x1 × z0..z1 up to y1 (buried to y0), filled, with a top skin."""
    d = 0.07
    for (a, b, zc, along) in ((x0, x1, z1 - d / 2, True), (x0, x1, z0 + d / 2, True),
                              (z0 + d, z1 - d, x0 + d / 2, False), (z0 + d, z1 - d, x1 - d / 2, False)):
        u = a
        while u < b - 0.01:
            w = min(b - u, rng.uniform(0.18, 0.3))
            c = (u + w / 2, (y0 + y1) / 2, zc) if along else (zc, (y0 + y1) / 2, u + w / 2)
            sz = (w - 0.008, y1 - y0 - 0.004, d) if along else (d, y1 - y0 - 0.004, w - 0.008)
            box(c, sz, rng.choice(["Kerb", "Kerb", "KerbLight"]), bevel=0.008)
            u += w
    box(((x0 + x1) / 2, (y0 + y1) / 2 - 0.004, (z0 + z1) / 2), (x1 - x0 - 2 * d, y1 - y0 - 0.012, z1 - z0 - 2 * d),
        "Kerb")
    box(((x0 + x1) / 2, y1 - 0.004, (z0 + z1) / 2), (x1 - x0 - 2 * d + 0.004, 0.006, z1 - z0 - 2 * d + 0.004), top)


def step_stone(c, w, d, h, rng):
    """Flat stepping stone w × d (full size), h above the ground."""
    rock(V3(c[0], h * 0.15, c[2]), (w / 2, h * 0.85, d / 2), rng.choice(["Kerb", "Kerb", "Granite"]), rng, sub=1,
         rough=0.06, flat=0.18)


def nobori(rng, x, z, m, face=1, h=1.3, mon=True):
    """Banner on a pole, cloth on the +x side of the pole, readable from `face` (±z)."""
    cyl(V3(x, 0.0, z), Y, 0.012, h, "PostH", segs=8)
    tlathe([(0.001, 0.0), (0.045, 0.0), (0.045, 0.04), (0.001, 0.04)], V3(x, 0.0, z), Y, "Kerb", segs=8)
    tlathe([(0.001, 0.0), (0.018, 0.0), (0.001, 0.035)], V3(x, h, z), Y, "Brass", segs=8)
    beam(V3(x, h - 0.05, z), V3(x + 0.17, h - 0.05, z), 0.01, 0.01, "PostH")
    fw, fh = 0.15, 0.8
    c = V3(x + 0.095, h - 0.07 - fh / 2, z)
    tbox(c, X, Y, Z, (fw, fh, 0.004), m)
    for k in range(4):
        tlathe([(0.014, -0.004), (0.017, 0.0), (0.014, 0.004)], V3(x, h - 0.12 - k * 0.2, z), Y, "NorenMon", segs=8,
               smooth=False)
    if mon:
        for sgn in (-1, 1):
            tlathe([(0.001, 0.0), (0.04, 0.0), (0.04, 0.0015), (0.001, 0.0015)], c + Y * 0.22 + Z * (sgn * 0.0028),
                   Z * sgn, "NorenMon", segs=12)


def ink_lines(c, u, n, w, rows, dy, rng, m="Ink"):
    """Brush lines without words (a written board seen from afar)."""
    for i in range(rows):
        ww = w * rng.uniform(0.55, 1.0)
        tbox(V3(*c) + Y * (-i * dy) + u * ((ww - w) / 2) + n * 0.0015, u, Y, n, (ww, 0.006, 0.002), m)


# =========================================================== Teater Tunas
def teater(rng):
    x0, x1, z0, z1 = -1.0, 1.0, -0.75, 0.6
    F, T = 0.1, 1.1
    plinth(rng, x0 - 0.04, x1 + 0.04, z0 - 0.04, z1 + 0.04, F)
    with lv(F, T):
        front = Wall((x0, 0, z1), X, Z, x1 - x0)
        front.door(1.0, 0.5, F + 0.8)
        back = Wall((x1, 0, z0), -X, -Z, x1 - x0)
        back.door(0.45, 0.34, F + 0.78)
        left = Wall((x0, 0, z0), Z, -X, z1 - z0)
        right = Wall((x1, 0, z1), -Z, X, z1 - z0)
        for wl in (left, right):
            for u in (0.35, 0.95):
                wl.window(u, 0.3, F + 0.7, F + 0.86)        # high renji windows
        for wl in (front, back, left, right):
            wl.build(rng)
        with at(0, (z0 + z1) / 2):
            irimoya(1.0, (z1 - z0) / 2, T + 0.04, T + 0.7, 0.28, 0.5, rng, nc=11)
        # closed doors: plank door at the back, the front doors slid open behind the noren
        sliding_door((x1 - 0.45, F, z0 - SK.WT / 2 - 0.02), -X, -Z, 0.34, 0.76, rng, glazed=False)
        for k in range(2):
            sliding_door((-0.4 - k * 0.02, F, z1 + SK.WT / 2 + 0.02 + k * 0.03), X, Z, 0.27, 0.78, rng)
            sliding_door((0.4 + k * 0.02, F, z1 + SK.WT / 2 + 0.02 + k * 0.03), X, Z, 0.27, 0.78, rng)
        box((0, F - 0.02, z1 - 0.2), (0.5, 0.012, 0.36), "Doma")
        box((0, F - 0.03, -0.1), (1.9, 0.01, 1.2), "Floorboard")   # dark hall behind the doorway
        noren((0, F + 0.8, z1 + SK.WT / 2 + 0.09), 0.5, 0.24, rng, m="NorenRed")
    step_stone((0, 0, z1 + 0.18), 0.5, 0.2, 0.08, rng)
    # name board over the door, lantern rail under the eave (the marquee of an Edo theatre)
    sign_board((0, F + 0.95, z1 + SK.WT / 2 + 0.03), 0.62, 0.13, 1, [("TEATER", 0.085, 0.0, 0.0)], rng, dark=True)
    zl = z1 + 0.2
    for x in (x0 + 0.02, x1 - 0.02):
        beam(V3(x, T - 0.02, z1 + SK.WT / 2), V3(x, T - 0.02, zl + 0.02), 0.03, 0.03, "PostH")
    box((0, T - 0.02, zl), (x1 - x0 + 0.04, 0.03, 0.03), "PostH", bevel=0.003)
    for x in (-0.84, -0.6, 0.6, 0.84):
        chochin((x, T - 0.035, zl), rng, m="LanternRed")
    # playbill boards either side of the door: a title, brush lines, a red seal
    for sx, title in ((-1, "PERTUNJUKAN"), (1, "HARI INI")):
        c = V3(sx * 0.62, F + 0.5, z1 + SK.WT / 2 + 0.03)
        tbox(c, X, Y, Z, (0.38, 0.4, 0.02), "PostH", bevel=0.004)
        tbox(c + Z * 0.011, X, Y, Z, (0.34, 0.36, 0.003), "Paper")
        text_mesh(title, c + Z * 0.013 + Y * 0.13, X, Y, Z, 0.034, 0.002, "Ink")
        ink_lines(tuple(c + Z * 0.013 + Y * 0.06), X, Z, 0.26, 5, 0.045, rng)
        tlathe([(0.001, 0.0), (0.02, 0.0), (0.02, 0.002), (0.001, 0.002)], c + Z * 0.0125 + Y * -0.14 + X * 0.1, Z,
               "Pin", segs=12)
    # yagura: drum tower on the front slope, its cloth printed with the house circle, five paper wands
    yz, hw = 0.12, 0.2
    y0, y1 = T + 0.3, T + 0.92
    for sx in (-1, 1):
        for sz in (-1, 1):
            box((sx * (hw - 0.02), (y0 + y1) / 2, yz + sz * (hw - 0.02)), (0.04, y1 - y0, 0.04), "Post", bevel=0.003)
    for (n, u) in ((Z, X), (-Z, -X), (X, -Z), (-X, Z)):
        c = V3(0, y1 - 0.17, yz) + n * (hw + 0.006)
        tbox(c, u, Y, n, (2 * hw + 0.004, 0.26, 0.006), "MakuRed")
        tbox(c + Y * -0.15, u, Y, n, (2 * hw + 0.004, 0.04, 0.006), "MakuBlack")
        tlathe([(0.001, 0.0), (0.07, 0.0), (0.07, 0.002), (0.001, 0.002)], c + n * 0.003, n, "NorenMon", segs=14)
        tlathe([(0.001, 0.0), (0.05, 0.0), (0.05, 0.002), (0.001, 0.002)], c + n * 0.005, n, "MakuRed", segs=14)
        tbox(V3(0, y0 + 0.12, yz) + n * (hw - 0.02), u, Y, n, (2 * hw - 0.04, 0.24, 0.02), "Board")
    box((0, y1 + 0.02, yz), (2 * hw + 0.08, 0.04, 2 * hw + 0.08), "PostH", bevel=0.004)
    for sz in (-1, 1):
        poly([V3(-hw - 0.08, y1 + 0.04, yz + sz * (hw + 0.1)), V3(hw + 0.08, y1 + 0.04, yz + sz * (hw + 0.1)),
              V3(hw + 0.08, y1 + 0.2, yz), V3(-hw - 0.08, y1 + 0.2, yz)], "Tile1", V3(0, 1, sz))
    for sx in (-1, 1):
        poly([V3(sx * (hw + 0.06), y1 + 0.04, yz - hw - 0.08), V3(sx * (hw + 0.06), y1 + 0.04, yz + hw + 0.08),
              V3(sx * (hw + 0.06), y1 + 0.19, yz)], "Board", V3(sx, 0, 0))
    cyl(V3(-hw - 0.1, y1 + 0.2, yz), X, 0.018, 2 * hw + 0.2, "RidgeTile", segs=8)
    for i in range(5):
        x = -0.16 + i * 0.08
        cyl(V3(x, y1 + 0.2, yz), Y, 0.005, 0.2, "PostH", segs=5)
        for k in range(3):
            tbox(V3(x, y1 + 0.37 - k * 0.025, yz), X, Y, Z, (0.05 - k * 0.008, 0.02, 0.003), "Paper")
    # small ticket booth at the front right corner
    bx, bz = x1 + 0.3, z1 - 0.05
    box((bx, 0.03, bz), (0.36, 0.06, 0.28), "Kerb", bevel=0.006)
    for sx in (-1, 1):
        for sz in (-1, 1):
            box((bx + sx * 0.16, 0.36, bz + sz * 0.12), (0.035, 0.6, 0.035), "Post", bevel=0.003)
    box((bx, 0.2, bz + 0.125), (0.3, 0.28, 0.02), "Board")
    box((bx, 0.2, bz - 0.125), (0.3, 0.28, 0.02), "Board")
    for sx in (-1, 1):
        box((bx + sx * 0.165, 0.33, bz), (0.02, 0.54, 0.22), "Board")
    box((bx, 0.36, bz + 0.13), (0.32, 0.02, 0.06), "BoardH", bevel=0.003)   # counter
    for k in range(5):
        box((bx - 0.12 + k * 0.06, 0.48, bz + 0.128), (0.012, 0.22, 0.012), "Lattice")
    box((bx, 0.62, bz - 0.12), (0.3, 0.06, 0.02), "Board")
    poly([V3(bx - 0.22, 0.7, bz - 0.2), V3(bx + 0.22, 0.7, bz - 0.2), V3(bx + 0.22, 0.64, bz + 0.22),
          V3(bx - 0.22, 0.64, bz + 0.22)], "Tile0", V3(0, 1, 0))
    poly([V3(bx - 0.22, 0.68, bz - 0.2), V3(bx + 0.22, 0.68, bz - 0.2), V3(bx + 0.22, 0.62, bz + 0.22),
          V3(bx - 0.22, 0.62, bz + 0.22)], "Soffit", V3(0, -1, 0))
    tbox(V3(bx, 0.67, bz + 0.225), X, Y, Z, (0.3, 0.07, 0.016), "PostH", bevel=0.003)
    text_mesh("KARCIS", V3(bx, 0.67, bz + 0.234), X, Y, Z, 0.036, 0.002, "InkLight")
    # banners on the lawn left of the door
    for i, m in enumerate(("NorenRed", "Paper", "SignBlue")):
        nobori(rng, x0 - 0.3, z1 + 0.25 - i * 0.32, m)
    water_barrel((x0 - 0.12, 0.0, z0 + 0.25), rng)
    potted_plant((0.32, 0.0, z1 + 0.16), rng, 0.9)


# =========================================================== Aula Tunas
def aula(rng):
    x0, x1, z0, z1 = -0.8, 0.8, -0.5, 0.33
    F, T = 0.16, 1.06
    ze = 0.6        # veranda edge
    plinth(rng, x0 - 0.03, x1 + 0.03, z0 - 0.03, z1, F, top="Floorboard")
    # stone footings + veranda (engawa) boards along the front
    for x in (x0, -0.27, 0.27, x1):
        rock(V3(x, 0.02, ze - 0.03), (0.09, 0.06, 0.09), "KerbLight", rng, sub=1, rough=0.05, flat=0.5)
        box((x, (0.05 + F) / 2, ze - 0.03), (0.05, F - 0.05, 0.05), "Post", bevel=0.003)
    x = x0
    while x < x1 - 0.01:
        w = min(x1 - x, 0.11)
        box((x + w / 2, F - 0.012, (z1 + ze) / 2), (w - 0.004, 0.022, ze - z1), "Floorboard", bevel=0.002)
        x += w
    box((0, F - 0.04, ze - 0.02), (x1 - x0, 0.05, 0.04), "PostH", bevel=0.003)
    with lv(F, T):
        back = Wall((x1, 0, z0), -X, -Z, x1 - x0)
        back.window(0.45, 0.42, F + 0.4, F + 0.72)
        left = Wall((x0, 0, z0), Z, -X, z1 - z0)
        right = Wall((x1, 0, z1), -Z, X, z1 - z0)
        for wl in (left, right):
            wl.window((z1 - z0) / 2, 0.36, F + 0.4, F + 0.72)
        for wl in (back, left, right):
            wl.build(rng)
        # open front: posts, lintel (kamoi) and a lattice transom (ranma) above it
        yk = F + 0.78
        for xp in (x0, -0.27, 0.27, x1):
            box((xp, (F + T) / 2, z1), (0.06, T - F, 0.07), "Post", bevel=0.004)
        box((0, yk + 0.02, z1), (x1 - x0 + 0.06, 0.04, 0.07), "PostH", bevel=0.003)
        box((0, F + 0.015, z1), (x1 - x0 + 0.06, 0.03, 0.07), "PostH")
        box((0, T - 0.035, z1), (x1 - x0 + 0.08, 0.07, 0.08), "PostH", bevel=0.004)
        nb = 26
        for i in range(nb):
            xx = x0 + 0.04 + (x1 - x0 - 0.08) * (i + 0.5) / nb
            box((xx, (yk + 0.04 + T - 0.07) / 2, z1), (0.012, T - 0.07 - yk - 0.04, 0.014), "Lattice")
        # shoji: left bay closed, middle bay open (leaves slid behind the outer bays), right bay half open
        for (xc, k) in ((-0.668, 0), (-0.402, 1), (-0.53, 2), (0.53, 2), (0.668, 1)):
            sliding_door((xc, F + 0.02, z1 - 0.015 + (0.02 if k % 2 else 0.0) - (0.04 if k == 2 else 0.0)), X, Z,
                         0.265, 0.74, rng)
        with at(0, (z0 + z1) / 2):
            irimoya(0.8, (z1 - z0) / 2, T + 0.04, T + 0.58, 0.32, 0.5, rng, nc=10)
    # veranda posts carrying the eave
    for xp in (x0, x1):
        box((xp, (F + T + 0.04) / 2, ze - 0.03), (0.05, T + 0.04 - F, 0.05), "Post", bevel=0.004)
    # inside: tatami with dark borders, low desks with ink stones, a scroll on the back wall
    for i in range(3):
        for j in range(2):
            cx, cz = -0.5 + i * 0.5, -0.27 + j * 0.37
            box((cx, F + 0.008, cz), (0.48, 0.012, 0.35), "Tatami")
            box((cx, F + 0.0145, cz - 0.17), (0.48, 0.002, 0.012), "Ink")
            box((cx, F + 0.0145, cz + 0.17), (0.48, 0.002, 0.012), "Ink")
    for (cx, cz) in ((-0.45, 0.02), (0.0, 0.02), (0.45, 0.02), (-0.22, -0.26), (0.22, -0.26)):
        box((cx, F + 0.1, cz), (0.26, 0.016, 0.1), "Desk", bevel=0.003)
        for dx in (-0.11, 0.11):
            box((cx + dx, F + 0.055, cz), (0.016, 0.075, 0.08), "Desk")
        box((cx + 0.07, F + 0.113, cz), (0.05, 0.01, 0.035), "Ink")
        box((cx - 0.03, F + 0.109, cz), (0.1, 0.002, 0.07), "Paper")
    zb = z0 + SK.WT / 2 + 0.004
    tbox(V3(-0.35, F + 0.55, zb), X, Y, Z, (0.16, 0.42, 0.004), "Paper")
    for y in (F + 0.77, F + 0.33):
        cyl(V3(-0.45, y, zb + 0.008), X, 0.008, 0.2, "PostH", segs=6)
    ink_lines((-0.35, F + 0.68, zb + 0.002), Y, Z, 0.012, 1, 0.0, rng)
    for k in range(4):     # brush column on the scroll (strokes, no words)
        tbox(V3(-0.35 + (k % 2) * 0.012, F + 0.68 - k * 0.07, zb + 0.003), X, Y, Z, (0.05, 0.03, 0.002), "Ink")
    # entrance: stepping stone with two pairs of sandals, sign on the left post
    step_stone((0, 0, ze + 0.12), 0.32, 0.18, 0.09, rng)
    for dx in (-0.08, 0.06):
        for s2 in (-0.022, 0.022):
            box((dx + s2, 0.095, ze + 0.12), (0.032, 0.012, 0.08), "BoardNewH", bevel=0.002)
            box((dx + s2, 0.103, ze + 0.1), (0.004, 0.006, 0.02), "Ink")
    c = V3(-0.27, F + 0.48, z1 + 0.042)
    tbox(c, X, Y, Z, (0.1, 0.5, 0.02), "PostH", bevel=0.004)
    tbox(c + Z * 0.011, X, Y, Z, (0.08, 0.46, 0.003), "SignWhite")
    for i, ch in enumerate("AULA"):
        text_mesh(ch, c + Z * 0.013 + Y * (0.15 - i * 0.1), X, Y, Z, 0.07, 0.002, "Ink")
    potted_plant((x1 + 0.14, 0.0, ze - 0.05), rng)
    water_barrel((x0 - 0.12, 0.0, -0.1), rng)


# =========================================================== Panggung Sorot
HILL_FLAT, HILL_R, HILL_H = 0.85, 2.4, 0.85
HILL_TAB = [(0.0, 0.0), (0.8, 0.0), (1.0, -0.02), (1.2, -0.11), (1.4, -0.25), (1.6, -0.41), (1.79, -0.56),
            (2.0, -0.71), (2.13, -0.78), (2.26, -0.83), (2.4, -0.85), (9.0, -0.85)]


def hill_g(x, z):
    """Ground under the stage relative to its foot (the stage sits on the hilltop, measured in the game)."""
    d = math.hypot(x, z)
    for (a, ga), (b, gb) in zip(HILL_TAB[:-1], HILL_TAB[1:]):
        if d <= b:
            return ga + (gb - ga) * (d - a) / (b - a)
    return -0.85


def stilt(x, z, ytop, w=0.05, m="Post"):
    g = hill_g(x, z) - 0.06
    box((x, (g + ytop) / 2, z), (w, ytop - g, w), m, bevel=0.004)
    tlathe([(0.001, 0.0), (w * 0.85, 0.0), (w * 0.75, 0.05), (0.001, 0.055)], V3(x, g + 0.02, z), Y, "KerbLight",
           segs=8)


def pine(c, rng, s=1.0):
    """Painted pine on the back board (kagami-ita): bark-brown trunk and flat layered needle clouds."""
    c = V3(*c)
    n = Z
    pts = [V3(0.0, 0.0, 0), V3(0.06, 0.18, 0), V3(-0.02, 0.36, 0), V3(0.05, 0.55, 0), V3(-0.04, 0.72, 0)]
    for a, b in zip(pts[:-1], pts[1:]):
        w0 = 0.07 * s * (1 - a.y * 0.6)
        w1 = 0.07 * s * (1 - b.y * 0.6)
        poly([c + a * s + X * -w0, c + a * s + X * w0, c + b * s + X * w1, c + b * s + X * -w1], "PineBark", n)
    for (bx, by, r, dep) in ((-0.36, 0.42, 0.2, 0.001), (0.3, 0.5, 0.22, 0.001), (-0.12, 0.66, 0.24, 0.0015),
                             (0.22, 0.74, 0.18, 0.002), (-0.3, 0.78, 0.15, 0.002), (0.02, 0.86, 0.17, 0.0025)):
        ce = c + V3(bx, by, 0) * s + n * dep
        for k, (rr, m) in enumerate(((r, "PineDark"), (r * 0.82, "PineGreen"))):
            ring = [ce + n * (k * 0.0008) + X * (math.cos(t) * rr * s * (1.0 if i % 2 else 0.86))
                    + Y * (max(-0.12, math.sin(t)) * rr * 0.34 * s * (1.0 if i % 2 else 0.8))
                    for i, t in enumerate([i * math.tau / 18 for i in range(18)])]
            poly(ring, m, n)
        # branch from the trunk to the cloud
        tx = 0.0 if abs(bx) < 0.05 else (0.04 if bx > 0 else -0.03)
        a, b = c + V3(tx, by - 0.08, 0) * s + n * 0.0005, ce + V3(-bx * 0.3, -0.04, 0) * s + n * 0.0005
        d = (b - a).normalized()
        side = V3(-d.y, d.x, 0) * 0.015 * s
        poly([a - side, a + side, b + side * 0.6, b - side * 0.6], "PineBark", n)


def kagaribi(c, rng):
    """Iron fire basket on three legs (takigi noh); embers glow from code."""
    x, y, z = c
    for k in range(3):
        a = k * math.tau / 3
        beam(V3(x + math.cos(a) * 0.12, y, z + math.sin(a) * 0.12), V3(x + math.cos(a) * 0.035, y + 0.5,
                                                                        z + math.sin(a) * 0.035), 0.012, 0.012,
             "Iron")
    tlathe([(0.04, 0.0), (0.09, 0.12), (0.095, 0.13)], V3(x, y + 0.48, z), Y, "Iron", segs=10, cap=False)
    for k in range(10):
        a = k * math.tau / 10
        beam(V3(x + math.cos(a) * 0.04, y + 0.48, z + math.sin(a) * 0.04),
             V3(x + math.cos(a) * 0.095, y + 0.61, z + math.sin(a) * 0.095), 0.008, 0.008, "Iron")
    for k in range(6):
        a = k * math.tau / 6 + rng.uniform(-0.2, 0.2)
        beam(V3(x + math.cos(a) * 0.065, y + 0.52, z + math.sin(a) * 0.065),
             V3(x - math.cos(a) * 0.01, y + 0.66, z - math.sin(a) * 0.01), 0.018, 0.018, "Firewood")
    tlathe([(0.001, 0.0), (0.055, 0.0), (0.04, 0.02), (0.001, 0.025)], V3(x, y + 0.5, z), Y, "Ember", segs=10)


def panggung(rng):
    h = 0.65
    F, T = 0.14, 1.14
    # floor: hinoki boards running front-back, a deep edge beam, skirt boards down to the ground
    x = -h
    while x < h - 0.01:
        w = min(h - x, 0.12)
        box((x + w / 2, F - 0.012, 0), (w - 0.003, 0.022, 2 * h), "Hinoki", bevel=0.002)
        x += w
    for sz in (-1, 1):
        box((0, F - 0.05, sz * (h + 0.015)), (2 * h + 0.06, 0.06, 0.03), "PostH", bevel=0.004)
        box((sz * (h + 0.015), F - 0.05, 0), (0.03, 0.06, 2 * h), "PostH", bevel=0.004)
    for sx in (-1, 1):
        box((sx * (h - 0.02), (F - 0.08 - 0.06) / 2, 0), (0.016, F - 0.08 + 0.06, 2 * h - 0.04), "Board")
    box((0, (F - 0.08 - 0.06) / 2, h - 0.02), (2 * h - 0.04, F - 0.08 + 0.06, 0.016), "Board")
    for i in range(1, 8):
        box((-h + 2 * h * i / 8, (F - 0.08 - 0.06) / 2, h - 0.008), (0.03, F - 0.08 + 0.06, 0.012), "PostH")
    # four pillars, beams, copper roof (irimoya)
    for sx in (-1, 1):
        for sz in (-1, 1):
            box((sx * (h - 0.04), (F + T) / 2, sz * (h - 0.04)), (0.07, T - F, 0.07), "PaintBoard", bevel=0.005)
            tlathe([(0.001, 0.0), (0.05, 0.0), (0.05, 0.03), (0.001, 0.03)], V3(sx * (h - 0.04), F, sz * (h - 0.04)),
                   Y, "KerbLight", segs=8)
    for sz in (-1, 1):
        box((0, T - 0.05, sz * (h - 0.04)), (2 * h + 0.06, 0.08, 0.06), "PostH", bevel=0.004)
    for sx in (-1, 1):
        box((sx * (h - 0.04), T - 0.05, 0), (0.06, 0.08, 2 * h - 0.14), "PostH", bevel=0.004)
    box((0, T + 0.003, 0), (2 * h - 0.06, 0.012, 2 * h - 0.06), "Ceiling")
    with lv(F, T):
        irimoya(h, h, T + 0.04, T + 0.66, 0.3, 0.5, rng, nc=10, tones=COPPER, ridge="CopperRidge", gable="Board")
    # back board with the painted pine, framed
    zb = -h + 0.02
    box((0, (F + T - 0.09) / 2, zb), (2 * h - 0.1, T - 0.09 - F, 0.03), "PaintBoard")
    pine((0.02, F + 0.06, zb + 0.016), rng, s=1.05)
    # hashigakari: covered bridge from the left back corner to the five-coloured curtain
    bz, bw, bx1 = -0.35, 0.3, -1.42
    x = bx1
    while x < -h - 0.01:
        w = min(-h - x, 0.12)
        box((x + w / 2, F - 0.012, bz), (w - 0.003, 0.022, bw), "Hinoki", bevel=0.002)
        x += w
    for sz in (-1, 1):
        box(((bx1 - h) / 2, F - 0.05, bz + sz * (bw / 2 + 0.01)), (-h - bx1, 0.05, 0.025), "PostH", bevel=0.003)
    for xp in (-h - 0.02, -0.95, -1.2, bx1 + 0.03):
        for sz in (-1, 1):
            zp = bz + sz * (bw / 2 + 0.01)
            stilt(xp, zp, F - 0.04, 0.04)
            box((xp, F + 0.31, zp), (0.032, 0.62, 0.032), "Post", bevel=0.003)
        beam(V3(xp, F - 0.2, bz - bw / 2), V3(xp, F - 0.06, bz + bw / 2), 0.02, 0.02, "PostH")
    for sz in (-1, 1):
        zp = bz + sz * (bw / 2 + 0.01)
        box(((bx1 - h) / 2, F + 0.24, zp), (-h - bx1 + 0.04, 0.025, 0.025), "PostH", bevel=0.003)
        box(((bx1 - h) / 2, F + 0.62, zp), (-h - bx1 + 0.04, 0.04, 0.04), "PostH", bevel=0.003)
    yb = F + 0.62
    for sz in (-1, 1):
        poly([V3(bx1 - 0.08, yb + 0.03, bz + sz * (bw / 2 + 0.14)), V3(-h + 0.02, yb + 0.03, bz + sz * (bw / 2 + 0.14)),
              V3(-h + 0.02, yb + 0.16, bz), V3(bx1 - 0.08, yb + 0.16, bz)], "Copper1", V3(0, 1, sz))
        poly([V3(bx1 - 0.08, yb + 0.012, bz + sz * (bw / 2 + 0.14)), V3(-h + 0.02, yb + 0.012, bz + sz * (bw / 2 + 0.14)),
              V3(-h + 0.02, yb + 0.142, bz), V3(bx1 - 0.08, yb + 0.142, bz)], "Soffit", V3(0, -1, -sz))
    poly([V3(bx1 - 0.08, yb + 0.012, bz - bw / 2 - 0.14), V3(bx1 - 0.08, yb + 0.012, bz + bw / 2 + 0.14),
          V3(bx1 - 0.08, yb + 0.142, bz)], "Board", V3(-1, 0, 0))
    cyl(V3(bx1 - 0.1, yb + 0.165, bz), X, 0.016, -h - bx1 + 0.12, "CopperRidge", segs=8)
    # agemaku: five-coloured curtain hung in a frame at the bridge end
    for sz in (-1, 1):
        box((bx1 - 0.02, (F + yb) / 2, bz + sz * (bw / 2 + 0.03)), (0.04, yb - F, 0.04), "Post", bevel=0.003)
    box((bx1 - 0.02, yb - 0.02, bz), (0.04, 0.04, bw + 0.1), "PostH", bevel=0.003)
    for k, m in enumerate(("Maku0", "Maku1", "Maku2", "Maku3", "Maku4")):
        zz = bz - bw / 2 + 0.01 + (bw - 0.02) * (k + 0.5) / 5
        tbox(V3(bx1 - 0.03, (F + 0.12 + yb - 0.05) / 2, zz), Z, Y, -X, ((bw - 0.02) / 5 - 0.001, yb - 0.05 - F - 0.12,
                                                                         0.006), m)
    # steps behind the curtain down to the slope
    xs, yy = bx1 - 0.05, F
    for _k in range(6):          # steep wooden-edged stone steps until they meet the slope
        xs -= 0.075
        g = hill_g(xs, bz)
        yy -= 0.1
        if yy < g + 0.02:
            break
        box((xs + 0.0375, (g - 0.05 + yy) / 2, bz), (0.075, yy - g + 0.05, bw - 0.02), "Kerb", bevel=0.006)
    # front stairs (kizahashi) with side stringers, two fire baskets on the grass
    for k in range(3):
        yy = F - 0.035 * (k + 1)
        box((0, yy / 2, h + 0.06 + k * 0.08), (0.5, yy, 0.08), "HinokiH", bevel=0.003)
    for sx in (-1, 1):
        beam(V3(sx * 0.27, F, h + 0.01), V3(sx * 0.27, 0.0, h + 0.27), 0.025, 0.05, "PostH")
    for sx in (-1, 1):
        kagaribi((sx * 0.85, hill_g(sx * 0.85, h + 0.2), h + 0.2), rng)
    # small pines in pots at the stage front corners (living echo of the painted one)
    for sx in (-1, 1):
        potted_plant((sx * (h - 0.12), F, h - 0.12), rng, 0.6)


# =========================================================== Mercusuar Langit
def mercusuar(rng):
    y0, y1 = -0.15, 2.1
    hb, ht = 0.44, 0.3
    ch = 0.17
    y = y0
    k = 0
    while y < y1 - 0.01:
        yy = min(y1, y + ch)
        hh = hb + (ht - hb) * ((y + yy) / 2 - y0) / (y1 - y0)
        for (n, u, along) in ((Z, X, True), (-Z, -X, True), (X, -Z, False), (-X, Z, False)):
            L = 2 * hh + (0.06 if along else -0.1)
            a = -L / 2
            first = True
            while a < L / 2 - 0.01:
                w = min(L / 2 - a, rng.uniform(0.16, 0.28) if not first else rng.uniform(0.08, 0.24))
                first = False
                c = n * (hh - 0.035) + u * (a + w / 2) + Y * ((y + yy) / 2)
                tbox(c, u, Y, n, (w - 0.012, yy - y - 0.012, 0.08), rng.choice(["Granite", "Kerb", "KerbLight",
                                                                                "Granite"]))
                a += w
        box((0, (y + yy) / 2, 0), (2 * (hh - 0.06), yy - y, 2 * (hh - 0.06)), "Kerb")    # core
        y = yy
        k += 1
    # door at the foot
    c = V3(0, 0.25, hb - 0.015)
    tbox(c, X, Y, Z, (0.3, 0.5, 0.03), "PostH", bevel=0.004)
    tbox(c + Z * 0.016, X, Y, Z, (0.24, 0.44, 0.02), "Board")
    for i in range(4):
        tbox(c + Z * 0.027 + X * (-0.09 + i * 0.06), X, Y, Z, (0.008, 0.42, 0.004), "BoardAlt")
    for yy in (0.12, -0.12):
        tbox(c + Z * 0.029 + Y * yy, X, Y, Z, (0.22, 0.02, 0.006), "Iron")
    step_stone((0, 0, hb + 0.12), 0.34, 0.16, 0.07, rng)
    # cap slab, balustrade round it
    hs = ht + 0.08
    box((0, y1 + 0.04, 0), (2 * hs, 0.08, 2 * hs), "KerbLight", bevel=0.01)
    yr = y1 + 0.08
    for sx in (-1, 1):
        for sz in (-1, 1):
            box((sx * (hs - 0.03), yr + 0.1, sz * (hs - 0.03)), (0.035, 0.2, 0.035), "Post", bevel=0.003)
    for (n, u) in ((Z, X), (-Z, -X), (X, -Z), (-X, Z)):
        tbox(n * (hs - 0.03) + Y * (yr + 0.19), u, Y, n, (2 * hs - 0.02, 0.025, 0.03), "PostH", bevel=0.003)
        tbox(n * (hs - 0.03) + Y * (yr + 0.06), u, Y, n, (2 * hs - 0.06, 0.015, 0.02), "PostH")
        for i in range(5):
            tbox(n * (hs - 0.03) + u * (-hs + 0.12 + i * (2 * hs - 0.24) / 4) + Y * (yr + 0.12), u, Y, n,
                 (0.012, 0.12, 0.012), "Post")
    # lamp house: corner posts, board skirt, open lattice (the flame core is drawn by code), lintel
    hl = 0.2
    l0, l1 = yr, yr + 0.46
    for sx in (-1, 1):
        for sz in (-1, 1):
            box((sx * hl, (l0 + l1) / 2, sz * hl), (0.04, l1 - l0, 0.04), "Post", bevel=0.003)
    for (n, u) in ((Z, X), (-Z, -X), (X, -Z), (-X, Z)):
        tbox(n * hl + Y * (l0 + 0.07), u, Y, n, (2 * hl, 0.14, 0.02), "Board")
        tbox(n * hl + Y * (l1 - 0.03), u, Y, n, (2 * hl + 0.04, 0.06, 0.03), "PostH", bevel=0.003)
        tbox(n * hl + Y * (l0 + 0.145), u, Y, n, (2 * hl, 0.02, 0.03), "PostH")
        for i in range(6):
            tbox(n * hl + u * (-hl + 0.04 + i * (2 * hl - 0.08) / 5) + Y * ((l0 + 0.155 + l1 - 0.06) / 2), u, Y, n,
                 (0.012, l1 - 0.06 - l0 - 0.155, 0.014), "Lattice")
    box((0, l0 + 0.008, 0), (2 * hl - 0.02, 0.016, 2 * hl - 0.02), "Floorboard")
    # pyramid roof with a thick eave, tiles drawn as courses of flat strips, hōju on top
    ye, ya, he = l1 + 0.02, l1 + 0.34, 0.36
    corners = [V3(-he, ye, -he), V3(he, ye, -he), V3(he, ye, he), V3(-he, ye, he)]
    apex = V3(0, ya, 0)
    for i in range(4):
        a, b = corners[i], corners[(i + 1) % 4]
        nrm = ((b - a).cross(apex - a)).normalized()
        if nrm.y < 0:
            nrm = -nrm
        nc = 6
        for k in range(nc):
            t0, t1 = k / nc, (k + 1) / nc
            pa0, pb0 = a.lerp(apex, t0), b.lerp(apex, t0)
            pa1, pb1 = a.lerp(apex, t1), b.lerp(apex, t1)
            lip = nrm * 0.012
            m = rng.choice(["Tile0", "Tile0", "Tile1", "Tile2"])
            poly([pa0 + lip, pb0 + lip, pb1, pa1], m, nrm)
            poly([pa0, pb0, pb0 + lip, pa0 + lip], m, (a + b) / 2 - apex)
        poly([a - V3(0, 0.03, 0), b - V3(0, 0.03, 0), b, a], "Soffit", (a + b) / 2 - V3(0, ye, 0))
        poly([a - V3(0, 0.03, 0), b - V3(0, 0.03, 0), V3(0, ye - 0.06, 0)], "Soffit", V3(0, -1, 0))
        ridge_roll(a + V3(0, 0.015, 0), apex + V3(0, 0.01, 0), 0.016, ["RidgeTile"], rng, piece=0.08)
    tlathe([(0.04, 0.0), (0.03, 0.04), (0.045, 0.07), (0.035, 0.11), (0.012, 0.15), (0.001, 0.16)], apex, Y,
           "Bronze", segs=10)
    # a coil of rope and a barrel at the foot (keeper's things)
    water_barrel((hb + 0.15, 0.0, 0.2), rng)
    for k in range(4):
        tlathe([(0.07 - k * 0.01, 0.0), (0.08 - k * 0.01, 0.008), (0.07 - k * 0.01, 0.016)],
               V3(-hb - 0.12, k * 0.016, 0.25), Y, "Rope", segs=12, smooth=False)


def mercusuar_biru(rng):
    """Menara batu dengan rumah lampu putih dan atap biru, sewarna stasiunnya."""
    with mats(Post="PostSea", PostH="PostSeaH", Board="BoardSea", BoardAlt="PostSea", Lattice="PostSea",
              Soffit="PostSeaH", Tile0="Biru0", Tile1="Biru1", Tile2="Biru2", RidgeTile="BiruRidge"):
        mercusuar(rng)


# =========================================================== Kedai Langit
def kedai(rng):
    x0, x1, z0, z1 = -0.75, 0.75, -0.5, 0.25
    F, T = 0.06, 1.0
    plinth(rng, x0 - 0.03, x1 + 0.03, z0 - 0.03, z1 + 0.5, F)
    with lv(F, T):
        back = Wall((x1, 0, z0), -X, -Z, x1 - x0)
        back.window(0.35, 0.3, F + 0.45, F + 0.74)
        left = Wall((x0, 0, z0), Z, -X, z1 - z0)
        left.window(0.38, 0.3, F + 0.45, F + 0.74)
        right = Wall((x1, 0, z1), -Z, X, z1 - z0)
        right.door(0.4, 0.3, F + 0.84)
        for wl in (back, left, right):
            wl.build(rng)
        for xp in (x0, 0.0, x1):
            box((xp, (F + T) / 2, z1), (0.06, T - F, 0.06), "Post", bevel=0.004)
        box((0, T - 0.035, z1), (x1 - x0 + 0.08, 0.07, 0.07), "PostH", bevel=0.004)
        with at(0, (z0 + z1) / 2):
            irimoya(0.75, (z1 - z0) / 2, T + 0.04, T + 0.52, 0.26, 0.5, rng, nc=9)
        canopy(x0 - 0.05, x1 + 0.05, z1 + 0.03, z1 + 0.6, T - 0.02, F + 0.72, rng, patch_x=None, seed=57)
    for xp in (x0 + 0.02, x1 - 0.02):
        box((xp, 0.735 / 2, z1 + 0.5), (0.05, 0.735, 0.05), "Post", bevel=0.004)
    box((0, 0.76, z1 + 0.5), (x1 - x0 + 0.1, 0.05, 0.05), "PostH", bevel=0.004)
    noren((0.35, T - 0.08, z1 + 0.05), 0.62, 0.2, rng, m="NorenRed")
    # counter on the left half, shelves on the back wall with teapots and cups, a brazier with a kettle
    box((-0.38, F + 0.3, z1 - 0.1), (0.68, 0.04, 0.16), "BoardH", bevel=0.004)
    box((-0.38, F + 0.14, z1 - 0.1), (0.64, 0.28, 0.12), "Board")
    for i in range(4):
        tlathe([(0.001, 0.0), (0.016, 0.0), (0.018, 0.03), (0.001, 0.03)], V3(-0.6 + i * 0.09, F + 0.32, z1 - 0.1),
               Y, "Cup", segs=6)
    zs = z0 + SK.WT / 2 + 0.06
    for yy in (F + 0.45, F + 0.7):
        box((-0.35, yy, zs), (0.6, 0.02, 0.11), "BoardH", bevel=0.003)
        for i in range(5):
            xx = -0.6 + i * 0.12
            if (i + int(yy * 10)) % 2:
                tlathe([(0.001, 0.0), (0.03, 0.0), (0.04, 0.03), (0.032, 0.06), (0.012, 0.07), (0.001, 0.075)],
                       V3(xx, yy + 0.01, zs), Y, "Teapot", segs=10)
            else:
                for j in range(2):
                    tlathe([(0.001, 0.0), (0.016, 0.0), (0.018, 0.03), (0.001, 0.03)], V3(xx - 0.02 + j * 0.04,
                                                                                         yy + 0.01, zs), Y, "Cup",
                           segs=6)
    tlathe([(0.001, 0.0), (0.06, 0.0), (0.075, 0.08), (0.06, 0.16), (0.03, 0.18), (0.001, 0.18)],
           V3(0.5, F, z0 + 0.15), Y, "TeaJar", segs=12)
    hx, hz = 0.28, -0.12
    box((hx, F + 0.1, hz), (0.2, 0.2, 0.2), "Desk", bevel=0.01)
    box((hx, F + 0.2, hz), (0.16, 0.01, 0.16), "Kerb")
    tlathe([(0.001, 0.0), (0.05, 0.0), (0.06, 0.04), (0.04, 0.07), (0.001, 0.075)], V3(hx, F + 0.205, hz), Y,
           "Iron", segs=12)
    polytube([V3(hx - 0.04, F + 0.28, hz), V3(hx, F + 0.31, hz), V3(hx + 0.04, F + 0.28, hz)], 0.004, "Iron")
    # two low benches with red felt and a big red parasol in front
    for xb in (-0.42, 0.42):
        zb = z1 + 0.35
        box((xb, 0.18, zb), (0.5, 0.03, 0.2), "BoardH", bevel=0.004)
        box((xb, 0.198, zb), (0.46, 0.006, 0.22), "Felt")
        poly([V3(xb - 0.23, 0.2, zb + 0.11), V3(xb + 0.23, 0.2, zb + 0.11), V3(xb + 0.23, 0.14, zb + 0.112),
              V3(xb - 0.23, 0.14, zb + 0.112)], "Felt", V3(0, 0, 1))
        for dx in (-0.21, 0.21):
            for dz in (-0.08, 0.08):
                box((xb + dx, 0.085, zb + dz), (0.03, 0.17, 0.03), "Post")
    px, pz = 1.0, 0.85
    cyl(V3(px, 0.0, pz), Y, 0.012, 1.13, "BoardNewH", segs=8)
    ribs = 16
    R0, yc, ya = 0.4, 1.0, 1.14
    for i in range(ribs):
        a0, a1 = i * math.tau / ribs, (i + 1) * math.tau / ribs
        pa = V3(px + math.cos(a0) * R0, yc, pz + math.sin(a0) * R0)
        pb = V3(px + math.cos(a1) * R0, yc, pz + math.sin(a1) * R0)
        top = V3(px, ya, pz)
        poly([pa, pb, top], "Parasol", V3(0, 1, 0))
        poly([pb - V3(0, 0.004, 0), pa - V3(0, 0.004, 0), top - V3(0, 0.004, 0)], "Parasol", V3(0, -1, 0))
        beam(top - V3(0, 0.01, 0), pa - V3(0, 0.008, 0), 0.006, 0.006, "BoardNewH")
    tlathe([(0.001, 0.0), (0.02, 0.0), (0.001, 0.04)], V3(px, ya, pz), Y, "Ink", segs=8)
    # sign under the canopy front edge
    c = V3(-0.42, 0.66, z1 + 0.54)
    for dx in (-0.12, 0.12):
        cyl(c + X * dx + Y * 0.055, Y, 0.003, 0.05, "Iron", segs=4)
    sign_board(tuple(c), 0.3, 0.08, 1, [("KEDAI", 0.05, 0.0, 0.0)], rng, dark=True)
    potted_plant((x1 + 0.14, 0.0, z1 + 0.2), rng)


# =========================================================== Rak Doa (KISAH.doa)
def ema(c, rng, s=1.0, m="Ema", blue=False):
    """Pentagonal votive board on a cord, tilted a little, both faces brushed (no words)."""
    c = V3(*c)
    tilt = rng.uniform(-0.12, 0.12)
    u = V3(math.cos(tilt), math.sin(tilt), 0)
    v = V3(-math.sin(tilt), math.cos(tilt), 0)
    w, h, r = 0.09 * s, 0.065 * s, 0.022 * s
    d = 0.008
    pts = [c - u * (w / 2) - v * (h / 2), c + u * (w / 2) - v * (h / 2), c + u * (w / 2) + v * (h / 2 - r),
           c + v * (h / 2), c - u * (w / 2) + v * (h / 2 - r)]
    front = [p + Z * (d / 2) for p in pts]
    back = [p - Z * (d / 2) for p in pts]
    poly(front, m, Z)
    poly(back[::-1], m, -Z)
    for i in range(5):
        j = (i + 1) % 5
        poly([front[i], back[i], back[j], front[j]], m, ((pts[i] + pts[j]) / 2 - c))
    cyl(c + v * (h / 2) - V3(0, 0.0, 0), Y, 0.0015, 0.04 * s, "Rope", segs=4)
    if not blue:
        for sgn in (-1, 1):
            for i in range(rng.randint(1, 3)):
                ww = w * rng.uniform(0.3, 0.6)
                p = c + Z * (sgn * (d / 2 + 0.0008)) + v * (h * 0.1 - i * 0.014) + u * rng.uniform(-0.01, 0.01)
                poly([p - u * (ww / 2) - v * 0.002, p + u * (ww / 2) - v * 0.002, p + u * (ww / 2) + v * 0.002,
                      p - u * (ww / 2) + v * 0.002], "Ink", Z * sgn)


def rak_doa(rng):
    for sx in (-1, 1):
        box((sx * 0.45, 0.4, 0), (0.06, 0.8, 0.06), "Post", bevel=0.004)
        rock(V3(sx * 0.45, 0.02, 0), (0.1, 0.05, 0.1), "KerbLight", rng, sub=1, rough=0.05, flat=0.5)
    box((0, 0.76, 0), (1.06, 0.05, 0.08), "PostH", bevel=0.004)
    for yy in (0.56, 0.3):
        box((0, yy, 0), (0.96, 0.025, 0.035), "PostH", bevel=0.003)
    # little gable roof of tiles on two rafters
    for sz in (-1, 1):
        nc = 4
        for k in range(nc):
            za, zb = sz * (0.24 - 0.24 * k / nc), sz * (0.24 - 0.24 * (k + 1) / nc)
            ya, yb = 0.8 + 0.14 * k / nc, 0.8 + 0.14 * (k + 1) / nc
            m = rng.choice(["Tile0", "Tile1", "Tile2", "Tile0"])
            poly([V3(-0.62, ya + 0.012, za), V3(0.62, ya + 0.012, za), V3(0.62, yb, zb), V3(-0.62, yb, zb)], m,
                 V3(0, 1, sz))
            poly([V3(-0.62, ya, za), V3(0.62, ya, za), V3(0.62, ya + 0.012, za), V3(-0.62, ya + 0.012, za)], m,
                 V3(0, 0, sz))
        poly([V3(-0.62, 0.79, sz * 0.24), V3(0.62, 0.79, sz * 0.24), V3(0.62, 0.93, 0), V3(-0.62, 0.93, 0)],
             "Soffit", V3(0, -1, 0))
    for sx in (-1, 1):
        poly([V3(sx * 0.62, 0.79, -0.24), V3(sx * 0.62, 0.79, 0.24), V3(sx * 0.62, 0.93, 0)], "Board", V3(sx, 0, 0))
    ridge_roll(V3(-0.64, 0.95, 0), V3(0.64, 0.95, 0), 0.02, ["RidgeTile"], rng, piece=0.1)
    # the hanging boards are separate pieces (RakDoaEmaAtas / Bawah) so they can sway in the wind
    # stone lantern beside it
    with at(0.75, 0.2):
        kasuga_lantern(0.3, rng)


RAIL_Y = (0.56, 0.3)    # top / bottom rail of the rack (pivot of the swaying rows, see Linimasa.jsx)


def ema_row(rng, yy, blue):
    """Boards hanging on both faces of one rail, built relative to the rail (pivot at y 0)."""
    for zz in (0.03, -0.03):
        x = -0.4
        while x < 0.4:
            if not (blue and zz > 0 and abs(x) < 0.09):
                ema((x, -0.075, zz + (0.004 if zz > 0 else -0.004) * rng.random()), rng, 0.9,
                    m="EmaOld" if rng.random() < 0.3 else "Ema")
            x += rng.uniform(0.085, 0.1)
    if blue:
        ema((0, -0.09, 0.045), rng, 1.7, m="EmaBlue", blue=True)
        text_mesh("#SURVIVE", V3(0, -0.1, 0.0505), X, Y, Z, 0.026, 0.002, "InkLight")


def ema_atas(rng):
    ema_row(rng, RAIL_Y[0], True)


def ema_bawah(rng):
    ema_row(rng, RAIL_Y[1], False)


# =========================================================== Ruang Tunggu (KISAH.bertahan)
def ruang_tunggu(rng):
    x0, x1, z0, z1 = -0.8, 0.8, -0.47, 0.45
    F, T = 0.08, 1.0
    with mats(Post="PostSea", PostH="PostSeaH", Board="BoardSea", BoardH="BoardSeaH", BoardAlt="BoardSea",
              BoardNew="BoardSea", BoardNewH="BoardSeaH", Soffit="PostSeaH", Lattice="PostSea"):
        plinth(rng, x0 - 0.04, x1 + 0.04, z0 - 0.04, z1 + 0.04, F, top="Gravel")
        with lv(F, T):
            back = Wall((x1, 0, z0), -X, -Z, x1 - x0)
            back.window(1.2, 0.4, F + 0.42, F + 0.72)
            left = Wall((x0, 0, z0), Z, -X, 0.55)
            left.window(0.3, 0.26, F + 0.42, F + 0.7)
            right = Wall((x1, 0, z0 + 0.55), -Z, X, 0.55)
            right.window(0.25, 0.26, F + 0.42, F + 0.7)
            for wl in (back, left, right):
                wl.build(rng)
            for xp in (x0, x1):
                box((xp, (F + T) / 2, z1 - 0.03), (0.06, T - F, 0.06), "Post", bevel=0.004)
            box((0, T - 0.035, z1 - 0.03), (x1 - x0 + 0.08, 0.07, 0.07), "PostH", bevel=0.004)
            for xp in (x0, x1):
                box((xp, T - 0.035, (z0 + 0.55 + z1 - 0.03) / 2), (0.07, 0.07, z1 - 0.03 - z0 - 0.55), "PostH",
                    bevel=0.004)
            with at(0, (z0 + z1) / 2):
                irimoya(0.8, (z1 - z0) / 2, T + 0.04, T + 0.56, 0.28, 0.5, rng, nc=9, tones=LAV, ridge="LavRidge")
            bench(-0.62, 0.3, z0 + 0.15, 1, rng)
        # timetable on the back wall (Langit Biru picked out), pendulum clock, lantern under the front beam
        tz = z0 + SK.WT / 2
        box((0.52, F + 0.62, tz + 0.012), (0.38, 0.34, 0.02), "PostSeaH", bevel=0.004)
        box((0.52, F + 0.62, tz + 0.024), (0.35, 0.31, 0.004), "SignDark")
        text_mesh("JADWAL KERETA", V3(0.52, F + 0.74, tz + 0.026), X, Y, Z, 0.03, 0.002, "InkLight")
        for i, nm in enumerate(("Kota", "Tunas", "Sorot", "Langit Biru", "Mimpi", "Terminal Senja")):
            text_mesh(nm, V3(0.52, F + 0.69 - i * 0.04, tz + 0.026), X, Y, Z, 0.024, 0.002,
                      "Brass" if nm == "Langit Biru" else "InkLight")
        wall_clock((x0 + SK.WT / 2, F + 0.72, -0.22), X, -Z, rng)
        # little table with the open letter and a vase of flowers
        tx, tz2 = 0.15, 0.1
        box((tx, F + 0.28, tz2), (0.4, 0.025, 0.28), "Desk", bevel=0.004)
        for dx in (-0.17, 0.17):
            for dz in (-0.11, 0.11):
                box((tx + dx, F + 0.135, tz2 + dz), (0.025, 0.27, 0.025), "Desk")
        for k, (dx, rot) in enumerate(((-0.06, 0.08), (0.05, -0.05))):
            u = V3(math.cos(rot), 0, math.sin(rot))
            c = V3(tx + dx, F + 0.294 + k * 0.001, tz2 + 0.01)
            tbox(c, u, Y, u.cross(Y) * -1, (0.11, 0.002, 0.15), "Paper")
            for i in range(6):
                tbox(c + Y * 0.0015 + u.cross(Y) * (-0.055 + i * 0.022) * -1, u, Y, u.cross(Y) * -1,
                     (0.08 * (0.6 + 0.4 * ((i * 7 + k) % 3) / 2), 0.0006, 0.004), "Ink")
        tlathe([(0.001, 0.0), (0.025, 0.0), (0.03, 0.04), (0.018, 0.08), (0.02, 0.1), (0.001, 0.1)],
               V3(tx + 0.13, F + 0.293, tz2 - 0.07), Y, "GlassBlue", segs=10)
        for i in range(5):
            a = i * math.tau / 5 + 0.3
            top = V3(tx + 0.13 + math.cos(a) * 0.03, F + 0.44 + (i % 2) * 0.03, tz2 - 0.07 + math.sin(a) * 0.03)
            polytube([V3(tx + 0.13, F + 0.38, tz2 - 0.07), top], 0.002, "LeafDark", segs=4)
            ball(top, 0.016, ("Flower0", "Flower1", "Flower2")[i % 3], sub=1, squash=(1, 0.7, 1))
        chochin((0.0, T - 0.07, z1 - 0.03), rng)
        potted_plant((x1 + 0.12, 0.0, z1 - 0.05), rng, 0.85)


PROPS_ALL = [("TeaterTunas", teater, 0.0, 0.0), ("AulaTunas", aula, 8.0, 0.0), ("PanggungSorot", panggung, 16.0, 0.0),
             ("MercusuarLangit", mercusuar_biru, 24.0, 0.0), ("KedaiLangit", kedai, 32.0, 0.0), ("RakDoa", rak_doa, 40.0, 0.0),
             ("RuangTunggu", ruang_tunggu, 48.0, 0.0), ("RakDoaEmaAtas", ema_atas, 54.0, 1.0),
             ("RakDoaEmaBawah", ema_bawah, 57.0, 1.0)]
# Satu GLB per pulau (Tahap 5), resolusi sebanding luasnya (kerapatan texel = atlas 4096 lama).
GROUPS = {"tunas": (["TeaterTunas", "AulaTunas", "RakDoa", "RakDoaEmaAtas", "RakDoaEmaBawah"], 3072, 1536),
          "sorot": (["PanggungSorot"], 2048, 1024),
          "langit": (["MercusuarLangit", "KedaiLangit", "RuangTunggu"], 2560, 1280)}
only = arg("--only", "")
group = arg("--group", "")
if group:
    names, gres, nres = GROUPS[group]
    PROPS = [p for p in PROPS_ALL if p[0] in names]
    build_bake_export(PROPS, f"bab-pulau-{group}", OUT, int(arg("--res", gres)), SAMPLES, scene,
                      stats=bool(arg("--stats", "")), unit=1.0, ao_distance=0.4, ao_strength=0.8, normal_res=nres)
else:
    PROPS = [p for p in PROPS_ALL if not only or p[0] == only]
    build_bake_export(PROPS, "bab-pulau", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=1.0,
                      ao_distance=0.4, ao_strength=0.8, normal_res=2048)
