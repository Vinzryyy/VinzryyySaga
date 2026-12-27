"""
Stasiun pulau Kepulauan Kereta Kenangan, standar arsip.py, satu kit dengan
stasiun_kota.py (stasiun_kit.py). Gaya Jepang kuno: genteng kawara,
plester di atas rangka kayu, noren, chōchin, lonceng. Eli tidak pernah
digambar.

Bingkai lokal tiap potongan sama dengan Stasiun Kota (layout.js STATION_SPEC):
asal di titik stasiun, +z menghadap rel (sumbu rel z 1,15, tepi peron z 0,55),
+x searah rel ke +s. Lantai peron dan bangunan y 0,18. Pintu gerbong berhenti
di x 0, jadi jalan dari peron ke pulau selalu lurus di x 0.

Potongan (stasiun-pulau.glb / .webp / -n.webp):
- HalteTunas: halte mungil (0,7×) tanpa gedung: atap jerami di dua tiang,
  bangku kayu, papan nama biru muda, rumput liar di sela batu peron.
- StasiunSorot: rumah stasiun kecil dengan lorong tembus di x 0, loket,
  noren dan lentera merah muda, papan pengumuman kayu penuh poster show
  diterangi lampu sorot panggung yang dipasang di kanopi.
- StasiunLangit: stasiun tepi laut, tiang putih, papan biru langit, genteng biru,
  noren biru laut, deretan furin (lonceng angin) di kanopi genteng lavender,
  pelampung kaca dalam jaring, gulungan tambang.
- StasiunMimpi: stasiun besar (±1,45×) bergenteng merah, menara jam kecil di
  atas atap, tiga nobori tim di sisi pulau, ruang tunggu dan kantor, bangku
  tunas "untuk yang berangkat berikutnya" di peron (kartu KISAH.adik).
  Perónnya menyambung ke peron terminal.
- TerminalSenja: kanopi panjang beratap pelana di satu deret tiang, terbuka
  ke teras senja di belakang, bangku menghadap matahari terbenam, papan
  "Perhentian berikutnya" yang sengaja kosong, bendera segitiga, penahan
  ujung rel di x 4,2.
  Lentera kertas diberi cahaya dari kode (Linimasa.jsx).

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/stasiun_pulau.py -- \\
      [--out public/models] [--res 4096] [--samples 96] [--stats 1] [--only Nama] [--group tunas|sorot|langit|mimpi]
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
from stasiun_kit import (V3, Wall, bell, bench, box, buffer_stop, cyl, noren, potted_plant,  # noqa: E402
                         shift_z, sign_board, sliding_door, text_mesh, tile_courses, wall_clock, water_barrel)


# Island stations are seen from further away than Kota: two segments per tile wave, longer ridge pieces,
# fewer lantern ribs (same look at Peta distance, ~35% fewer triangles).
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
    # Tunas: jerami, papan biru muda
    "Thatch": ("#8e7854", "bark"), "ThatchDark": ("#5e4c34", "bark"), "ThatchCut": ("#6e5a3c", "bark"),
    "ThatchTie": ("#4a3a26", "plain"),
    "SignBlue": ("#9fb4dc", "paint"), "Weed": ("#6f8a3e", "plain"), "WeedDry": ("#a39a5a", "plain"),
    # Sorot: merah muda, poster
    "NorenPink": ("#c4648a", "cloth"), "LanternPink": ("#e494ae", "cloth"), "PosterA": ("#f2c4d2", "paint"),
    "PosterB": ("#efe2c0", "paint"), "PosterC": ("#bcd2ec", "paint"), "PosterD": ("#f6d48e", "paint"),
    "PosterE": ("#d8c4ec", "paint"), "Pin": ("#b03a3a", "plain"), "LampBlack": ("#26231f", "steel"),
    "LampLens": ("#f4ecd4", "plain"),
    # Langit Biru: kayu memutih, biru laut, lavender, kaca
    "PostSea": ("#efe8da", "wood_v"), "PostSeaH": ("#efe8da", "wood_h"), "BoardSea": ("#8cc0e0", "wood_v"),
    "BoardSeaH": ("#8cc0e0", "wood_h"), "NorenSea": ("#2a6a8c", "cloth"), "Lav0": ("#74679a", "roof"),
    "Lav1": ("#64588a", "roof"), "Lav2": ("#8a7eac", "roof"), "LavRidge": ("#574c7a", "roof"),
    "Biru0": ("#4f8fc4", "roof"), "Biru1": ("#437fb4", "roof"), "Biru2": ("#66a4d4", "roof"),
    "BiruRidge": ("#376c9c", "roof"),
    "GlassBlue": ("#8cc4d8", "plain"), "GlassGreen": ("#7cb8a0", "plain"), "Tanzaku0": ("#f2e6cc", "cloth"),
    "Tanzaku1": ("#c8ddf0", "cloth"), "Tanzaku2": ("#f0c8d4", "cloth"), "Net": ("#6a5e48", "plain"),
    # Mimpi: genteng merah, nobori
    "Red0": ("#8a3a2c", "roof"), "Red1": ("#7a3024", "roof"), "Red2": ("#9c4634", "roof"),
    "RedRidge": ("#6a2a20", "roof"), "Love": ("#d8667e", "cloth"), "Dream": ("#5a8cc8", "cloth"),
    "Passion": ("#e8a840", "cloth"), "NorenCoral": ("#c8604c", "cloth"), "Sprout": ("#7cbf52", "plain"),
    "SproutDark": ("#5f9a3e", "plain"),
    # Senja: bendera
    "Flag0": ("#e8806c", "cloth"), "Flag1": ("#f2c4ae", "cloth"), "Flag2": ("#f2d898", "cloth"),
})

FLOOR = SK.FLOOR
PZ1 = 0.55                  # platform edge (rail axis at z 1.15)
RED = ["Red0", "Red0", "Red1", "Red2", "Red0"]
LAV = ["Lav0", "Lav0", "Lav1", "Lav2", "Lav0"]
BIRU = ["Biru0", "Biru0", "Biru1", "Biru2", "Biru0"]


@contextmanager
def top(v):
    """Temporarily set the kit's wall-plate height (walls, roof soffits, stove flue read it)."""
    old = SK.TOP
    SK.TOP = v
    try:
        yield
    finally:
        SK.TOP = old


@contextmanager
def mats(**swap):
    """Temporarily remap material names (e.g. Post → PostSea, weathered seaside wood) in every module that
    resolves names through M()."""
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


# =========================================================== peron
def plat(rng, x0, x1, z0, back_open=False, steps=()):
    """Stone platform x0..x1, z0..PZ1: dressed retaining blocks on the rail side (and the back if it is open),
    gravel top, edge slabs and a white line. steps: [(where, centre, width)], where ∈ {"x0", "x1", "back"}."""
    y = FLOOR
    runs = [("z", PZ1 - 0.03, 1)]
    if back_open:
        runs.append(("z", z0 + 0.03, -1))
    for (_, zc, _s) in runs:
        x = x0
        while x < x1 - 0.01:
            w = min(x1 - x, rng.uniform(0.18, 0.3))
            for row, (ya, yb) in enumerate(((0.0, 0.09), (0.09, y - 0.025))):
                xo = 0.0 if row == 0 else -0.08
                xa, xb = max(x0, x + xo), min(x1, x + w + xo)
                if xb - xa > 0.02:
                    box(((xa + xb) / 2, (ya + yb) / 2, zc), (xb - xa - 0.008, yb - ya - 0.006, 0.07),
                        rng.choice(["Kerb", "Kerb", "KerbLight"]), bevel=0.008 if row else 0.0)
            x += w
    zb0 = z0 + (0.07 if back_open else 0.0)
    box(((x0 + x1) / 2, y / 2 - 0.01, (zb0 + PZ1 - 0.07) / 2), (x1 - x0 - 0.02, y - 0.02, PZ1 - 0.07 - zb0), "Kerb")
    box(((x0 + x1) / 2, y - 0.01, (zb0 + PZ1 - 0.13) / 2), (x1 - x0, 0.02, PZ1 - 0.13 - zb0), "Gravel")
    x = x0
    while x < x1 - 0.01:
        w = min(x1 - x, rng.uniform(0.28, 0.42))
        box((x + w / 2, y - 0.012, PZ1 - 0.065), (w - 0.006, 0.026, 0.13), rng.choice(["KerbLight", "Kerb"]),
            bevel=0.006)
        x += w
    box(((x0 + x1) / 2, y + 0.0035, PZ1 - 0.11), (x1 - x0 - 0.04, 0.002, 0.018), "BufferWhite")
    if back_open:
        x = x0
        while x < x1 - 0.01:
            w = min(x1 - x, rng.uniform(0.28, 0.42))
            box((x + w / 2, y - 0.012, z0 + 0.05), (w - 0.006, 0.026, 0.1), rng.choice(["KerbLight", "Kerb"]),
                bevel=0.006)
            x += w
    for (where, c, w) in steps:
        for k, hh in enumerate((0.12, 0.06)):
            if where == "x0":
                box((x0 - 0.06 - k * 0.1, hh / 2, c), (0.1, hh, w), "Kerb", bevel=0.006)
            elif where == "x1":
                box((x1 + 0.06 + k * 0.1, hh / 2, c), (0.1, hh, w), "Kerb", bevel=0.006)
            else:
                box((c, hh / 2, z0 - 0.06 - k * 0.1), (w, hh, 0.1), "Kerb", bevel=0.006)


def weeds(rng, pts, dry=0.3):
    """Tufts of wild grass in the cracks: a few bent blades per tuft."""
    for (x, y, z) in pts:
        for k in range(rng.randint(4, 7)):
            a = rng.uniform(0, math.tau)
            h = rng.uniform(0.04, 0.09)
            lean = rng.uniform(0.01, 0.03)
            p0 = V3(x + math.cos(a) * 0.008, y, z + math.sin(a) * 0.008)
            p1 = p0 + V3(math.cos(a) * lean, h, math.sin(a) * lean)
            m = "WeedDry" if rng.random() < dry else "Weed"
            side = V3(-math.sin(a), 0, math.cos(a)) * 0.004
            off = V3(math.cos(a), 0, math.sin(a)) * 0.0006     # blade thickness: the two faces never coincide
            poly([p0 - side + off, p0 + side + off, p1 + off], m, V3(math.cos(a), 0.3, math.sin(a)))
            poly([p0 + side - off, p0 - side - off, p1 - off], m, V3(-math.cos(a), 0.3, -math.sin(a)))


def name_board(c, here, left, right, rng, note=None, color=None):
    """Ekimeihyō on two posts facing the rail: big name, small 'stasiun …', neighbours with arrows."""
    lines = [(here.upper(), 0.075 if len(here) < 8 else 0.055, 0.035, 0.0), (f"stasiun {here.lower()}", 0.026,
                                                                              -0.035, 0.0)]
    if left:
        lines.append((left.upper(), 0.022, -0.08, -0.16))
    if right:
        lines.append((right.upper(), 0.022, -0.08, 0.16))
    if note:
        lines.append((note, 0.02, -0.08, 0.16 if not right else -0.16))
    sign_board(c, 0.56, 0.24, 1, lines, rng, posts=0.22)
    if color:
        box((c[0], c[1] + 0.105, c[2] + 0.015), (0.56, 0.02, 0.003), color)
    ay, az = c[1] - 0.1, c[2] + 0.018
    if left:
        box((c[0] - 0.08, ay, az), (0.1, 0.006, 0.002), "Ink")
        poly([V3(c[0] - 0.13, ay - 0.012, az), V3(c[0] - 0.155, ay, az), V3(c[0] - 0.13, ay + 0.012, az)][::-1],
             "Ink", Z)
    if right:
        box((c[0] + 0.08, ay, az), (0.1, 0.006, 0.002), "Ink")
        poly([V3(c[0] + 0.13, ay - 0.012, az), V3(c[0] + 0.155, ay, az), V3(c[0] + 0.13, ay + 0.012, az)], "Ink", Z)


def canopy_posts(xs, y1, zp, m="Post", mh="PostH"):
    for x in xs:
        box((x, (FLOOR + y1 - 0.06) / 2, zp), (0.055, y1 - 0.06 - FLOOR, 0.055), m, bevel=0.005)
        tlathe([(0.001, 0.0), (0.04, 0.0), (0.04, 0.03), (0.001, 0.03)], V3(x, FLOOR, zp), Y, "KerbLight", segs=8)
        for sx in (-1, 1):
            beam(V3(x + sx * 0.02, y1 - 0.2, zp), V3(x + sx * 0.16, y1 - 0.075, zp), 0.03, 0.035, mh)
    box(((min(xs) + max(xs)) / 2, y1 - 0.065, zp), (max(xs) - min(xs) + 0.3, 0.05, 0.06), mh, bevel=0.004)


def hanging_lamp(c):
    x, y, z = c
    cyl(V3(x, y, z), Y, 0.003, 0.12, "Iron", segs=4)
    tlathe([(0.001, 0.0), (0.02, 0.0), (0.075, -0.05), (0.08, -0.06), (0.001, -0.055)], V3(x, y, z), Y, "Bronze",
           segs=14)
    tlathe([(0.001, 0.0), (0.025, -0.002), (0.028, -0.04), (0.012, -0.06), (0.001, -0.06)], V3(x, y - 0.05, z), Y,
           "Paper", segs=10)


# =========================================================== rumah stasiun (Sorot, Langit, Mimpi)
def house(rng, hw, z0, z1, door_w, off_x, front_wins, back_wins, left_wins, right_wins, back_door_x=0.0):
    """Plinth, floor, outer walls with doors at x 0 (front) and back_door_x (back), an office at x > off_x
    with a loket window onto the hall, ceiling. Windows: [(x or u, w)]."""
    T = SK.TOP
    box((0, FLOOR / 2, (z0 - 0.1 + z1 + 0.03) / 2), (2 * hw + 0.06, FLOOR, z1 - z0 + 0.13), "Kerb", bevel=0.006)
    box((0, FLOOR - 0.002, (z0 + z1) / 2), (2 * hw - 0.04, 0.012, z1 - z0 - 0.04), "Doma")
    box(((off_x + hw) / 2, FLOOR + 0.03, (z0 + z1) / 2), (hw - off_x - 0.03, 0.06, z1 - z0 - 0.06), "Floorboard")
    dh = FLOOR + 0.92
    front = Wall((-hw, 0, z1), X, Z, 2 * hw)
    front.door(hw, door_w, dh)
    for (x, w) in front_wins:
        front.window(hw + x, w, FLOOR + 0.44, FLOOR + 0.8)
    back = Wall((hw, 0, z0), -X, -Z, 2 * hw)
    back.door(hw - back_door_x, door_w, dh)
    for (x, w) in back_wins:
        back.window(hw - x, w, FLOOR + 0.44, FLOOR + 0.8)
    left = Wall((-hw, 0, z0), Z, -X, z1 - z0)
    for (u, w) in left_wins:
        left.window(u, w, FLOOR + 0.46, FLOOR + 0.8)
    right = Wall((hw, 0, z1), -Z, X, z1 - z0)
    for (u, w) in right_wins:
        right.window(u, w, FLOOR + 0.46, FLOOR + 0.8)
    for w in (front, back, left, right):
        w.build(rng, door_sill=False)
    # office partition along z with the loket window, closed office door
    part = Wall((off_x, 0, z1 - SK.WT / 2), -Z, -X, z1 - z0 - SK.WT)
    lu = 0.32
    part.window(lu, 0.22, FLOOR + 0.42, FLOOR + 0.66)
    part.build(rng, outside=False)
    sliding_door((off_x - 0.03, FLOOR, z0 + 0.32), Z, -X, 0.3, 0.86, rng)
    lz = z1 - SK.WT / 2 - lu
    box((off_x - 0.06, FLOOR + 0.41, lz), (0.07, 0.02, 0.3), "BoardH", bevel=0.004)
    box((off_x + 0.08, FLOOR + 0.41, lz), (0.14, 0.02, 0.3), "BoardH", bevel=0.004)
    tbox(V3(off_x - SK.WT / 2 - 0.022, FLOOR + 0.76, lz), Z, Y, -X, (0.23, 0.09, 0.022), "PostH", bevel=0.004)
    tbox(V3(off_x - SK.WT / 2 - 0.034, FLOOR + 0.76, lz), Z, Y, -X, (0.2, 0.06, 0.004), "SignDark")
    text_mesh("KARCIS", V3(off_x - SK.WT / 2 - 0.036, FLOOR + 0.76, lz), Z, Y, -X, 0.04, 0.003, "InkLight")
    # office desk and ticket rack
    ox = (off_x + hw) / 2
    box((ox, FLOOR + 0.26, z1 - 0.32), (min(0.3, hw - off_x - 0.12), 0.02, 0.16), "Desk", bevel=0.004)
    for dx in (-0.1, 0.1):
        box((ox + dx, FLOOR + 0.16, z1 - 0.32), (0.02, 0.2, 0.12), "Desk")
    rx = hw - SK.WT / 2 - 0.03
    box((rx, FLOOR + 0.55, (z0 + z1) / 2), (0.05, 0.28, 0.24), "Desk", bevel=0.004)
    for i in range(3):
        for j in range(4):
            box((rx - 0.026, FLOOR + 0.45 + i * 0.07, (z0 + z1) / 2 - 0.09 + j * 0.06), (0.004, 0.05, 0.04),
                rng.choice(["Paper", "Paper", "Tatami", "SignWhite"]))
    # ceiling boards + beams
    box((0, T + 0.005, (z0 + z1) / 2), (2 * hw - 0.02, 0.012, z1 - z0 - 0.02), "Ceiling")
    nb = max(3, round(2 * hw / 0.5))
    for k in range(nb):
        box((-hw + 2 * hw * (k + 0.5) / nb, T - 0.02, (z0 + z1) / 2), (0.04, 0.04, z1 - z0 - 0.04), "PostH")
    # open sliding doors, rails, back step
    for k in range(2):
        sliding_door((-door_w / 2 - 0.15 - k * 0.012, FLOOR, z1 + SK.WT / 2 + 0.03 + k * 0.03), X, Z, 0.3, 0.88, rng)
        sliding_door((back_door_x + door_w / 2 + 0.15 + k * 0.012, FLOOR, z0 - SK.WT / 2 - 0.03 - k * 0.03), -X, -Z,
                     0.3, 0.88, rng)
    box((0, FLOOR + 0.004, z1 + SK.WT / 2 + 0.045), (door_w + 0.7, 0.008, 0.07), "PostH")
    box((back_door_x, FLOOR + 0.004, z0 - SK.WT / 2 - 0.045), (door_w + 0.7, 0.008, 0.07), "PostH")
    box((back_door_x, 0.045, z0 - 0.17), (door_w + 0.1, 0.09, 0.16), "KerbLight", bevel=0.01)


def front_canopy(rng, x0, x1, hw, z1, y0, y1, tones=None, post_xs=(), m="Post", mh="PostH", patch=None):
    """Lean-to canopy from the house wall over the platform; posts at the platform edge, and back posts where
    the canopy runs past the house ends."""
    canopy(x0, x1, z1 + SK.WT / 2, PZ1 - 0.03, y0, y1, rng, patch_x=patch, tones=tones)
    canopy_posts(post_xs, y1, PZ1 - 0.15, m, mh)
    for x in (x0 + 0.05, x1 - 0.05):
        if abs(x) > hw + 0.05:
            box((x, (FLOOR + y0 - 0.06) / 2, z1 + 0.04), (0.05, y0 - 0.06 - FLOOR, 0.05), m, bevel=0.004)
    for (a, b) in ((x0, -hw), (hw, x1)):
        if b - a > 0.1:
            box(((a + b) / 2, y0 - 0.06, z1 + 0.04), (b - a, 0.05, 0.05), mh, bevel=0.004)


def back_entrance(rng, z0, door_w, noren_m, lantern_m, kanban, x=0.0):
    zb = z0 - SK.WT / 2 - 0.02
    T = SK.TOP
    noren((x, FLOOR + 0.9, zb - 0.02), door_w - 0.04, 0.2, rng, m=noren_m)
    for sx in (-1, 1):
        lx = x + sx * (door_w / 2 + 0.12)
        beam(V3(lx, T - 0.06, zb), V3(lx, T - 0.06, zb - 0.12), 0.02, 0.02, "PostH")
        chochin((lx, T - 0.07, zb - 0.11), rng, m=lantern_m)
    kx = x - door_w / 2 - 0.3
    tbox(V3(kx, FLOOR + 0.5, zb - 0.01), X, Y, Z, (0.11, 0.08 + 0.1 * len(kanban), 0.02), "PostH", bevel=0.004)
    tbox(V3(kx, FLOOR + 0.5, zb - 0.021), X, Y, Z, (0.09, 0.06 + 0.1 * len(kanban), 0.004), "SignDark")
    for i, ch in enumerate(kanban):
        text_mesh(ch, V3(kx, FLOOR + 0.5 + 0.05 * (len(kanban) - 1) - i * 0.1, zb - 0.023), -X, Y, -Z, 0.075, 0.003,
                  "InkLight")


# =========================================================== Halte Tunas
def tunas(rng):
    x0, x1, z0 = -1.3, 1.3, -0.55
    # the bench sits at the back in the middle, so the steps down to the island are beside it (x 0.85,
    # clear of the theater behind the halte)
    plat(rng, x0, x1, z0, back_open=True, steps=[("back", 0.85, 0.56), ("x0", 0.0, 0.8)])
    # two posts at the back carrying a thatched gable roof (ridge along x), braced to the roof beam
    yb = FLOOR + 0.9           # top of the posts / underside of the roof frame (tie beams clear a walker's head)
    zp = -0.36
    for x in (-0.55, 0.55):
        box((x, (FLOOR + yb) / 2, zp), (0.06, yb - FLOOR, 0.06), "Post", bevel=0.005)
        tlathe([(0.001, 0.0), (0.042, 0.0), (0.042, 0.03), (0.001, 0.03)], V3(x, FLOOR, zp), Y, "KerbLight", segs=8)
        beam(V3(x, yb - 0.18, zp), V3(x, yb - 0.02, zp + 0.24), 0.03, 0.03, "PostH")
        beam(V3(x, yb - 0.02, zp - 0.15), V3(x, yb - 0.02, 0.36), 0.04, 0.05, "PostH")   # tie beam front-back
    box((0, yb + 0.01, zp), (1.32, 0.05, 0.06), "PostH", bevel=0.004)
    box((0, yb + 0.01, 0.3), (1.32, 0.05, 0.06), "PostH", bevel=0.004)
    # thatch: one thick, softly bulging layer each side (kaya), cut straight and thick at the eave, the
    # rakes cut clean; gable triangles of boards with a smoke vent; ridge bundle with bamboo ties.
    zr, yr = -0.03, yb + 0.44
    hx = 0.84
    th = 0.11
    for sz, ze in ((1, 0.52), (-1, -0.6)):
        ye = yb + 0.05
        nu, nv = 10, 6
        top_ = []
        bot = []
        for j in range(nv + 1):
            t = j / nv
            z = zr + (ze - zr) * t
            yt = yr + (ye - yr) * t + 0.035 * math.sin(math.pi * t)    # soft bulge
            rowt, rowb = [], []
            for i in range(nu + 1):
                x = -hx + 2 * hx * i / nu
                jy = rng.uniform(-0.006, 0.006) if j == nv else 0.0
                rowt.append(K.bm.verts.new(B(V3(x, yt + jy, z + (0.008 * sz * rng.uniform(-1, 1) if j == nv else 0.0)))))
                rowb.append(K.bm.verts.new(B(V3(x, yt - th * (0.55 + 0.45 * t) + jy, z))))
            top_.append(rowt)
            bot.append(rowb)
        for j in range(nv):
            for i in range(nu):
                f = face(K.bm, [top_[j][i], top_[j][i + 1], top_[j + 1][i + 1], top_[j + 1][i]], M("Thatch"), True)
                if f.normal.dot(R(V3(0, 1, 0))) < 0:
                    f.normal_flip()
                g = face(K.bm, [bot[j][i], bot[j][i + 1], bot[j + 1][i + 1], bot[j + 1][i]], M("ThatchDark"), True)
                if g.normal.dot(R(V3(0, -1, 0))) < 0:
                    g.normal_flip()
        for i in range(nu):         # thick cut face at the eave
            f = face(K.bm, [top_[nv][i], top_[nv][i + 1], bot[nv][i + 1], bot[nv][i]], M("ThatchCut"), False)
            if f.normal.dot(R(V3(0, 0, sz))) < 0:
                f.normal_flip()
        for (i, sx) in ((0, -1), (nu, 1)):    # rake faces
            for j in range(nv):
                f = face(K.bm, [top_[j][i], top_[j + 1][i], bot[j + 1][i], bot[j][i]], M("ThatchCut"), False)
                if f.normal.dot(R(V3(sx, 0, 0))) < 0:
                    f.normal_flip()
        # stepped butt course along the eave (the thicker last layer the thatcher cuts flat)
        t0 = 0.8
        for i in range(nu):
            xa = -hx + 2 * hx * i / nu
            xb = -hx + 2 * hx * (i + 1) / nu
            pts = []
            for t in (t0, 1.0):
                z = zr + (ze - zr) * t
                yt = yr + (ye - yr) * t + 0.035 * math.sin(math.pi * t) + 0.016
                pts.append((z, yt))
            (za, ya), (zb_, yb2) = pts
            poly([V3(xa, ya, za), V3(xb, ya, za), V3(xb, yb2, zb_ + sz * 0.012), V3(xa, yb2, zb_ + sz * 0.012)],
                 "Thatch", V3(0, 1, 0))
            poly([V3(xa, ya, za), V3(xb, ya, za), V3(xb, ya - 0.02, za), V3(xa, ya - 0.02, za)], "ThatchCut",
                 V3(0, 0.3, -sz))
            poly([V3(xa, yb2, zb_ + sz * 0.012), V3(xb, yb2, zb_ + sz * 0.012), V3(xb, yb2 - th - 0.016, zb_ + sz * 0.012),
                  V3(xa, yb2 - th - 0.016, zb_ + sz * 0.012)], "ThatchCut", V3(0, 0, sz))
    for sx in (-1, 1):
        xg = sx * (hx - 0.08)
        poly([V3(xg, yr - 0.08, zr), V3(xg, yb + 0.01, 0.42), V3(xg, yb + 0.01, -0.5)], "Board", V3(sx, 0, 0))
        tbox(V3(xg + sx * 0.004, yr - 0.16, zr), Z, Y, X * sx, (0.08, 0.06, 0.006), "Ink")    # smoke vent
        for k in range(1, 5):
            zz = -0.5 + 0.92 * k / 5
            hh = (yr - 0.08) - (yr - 0.08 - yb - 0.01) * abs(zz - zr) / (0.42 if zz > zr else 0.47) - yb - 0.01
            if hh > 0.04:
                tbox(V3(xg + sx * 0.006, yb + 0.01 + hh / 2, zz), Z, Y, X * sx, (0.014, hh, 0.01), "PostH")
    cyl(V3(-hx - 0.05, yr + 0.01, zr), X, 0.055, 2 * hx + 0.1, "ThatchDark", segs=10)
    for k in range(8):
        x = -hx + 2 * hx * (k + 0.5) / 8
        tlathe([(0.058, -0.01), (0.061, 0.0), (0.058, 0.01)], V3(x, yr + 0.01, zr), X, "ThatchTie", segs=10,
               smooth=False)
    # bench under the roof, facing the rail, and the light-blue name board
    bench(-0.45, 0.45, -0.3, 1, rng)
    name_board((0.95, FLOOR + 0.5, 0.2), "Tunas", "Kota", "Sorot", rng, color="SignBlue")
    # small timetable notice on the left post
    tbox(V3(-0.55, FLOOR + 0.5, zp + 0.034), X, Y, Z, (0.14, 0.18, 0.006), "Paper")
    for i in range(5):
        box((-0.55, FLOOR + 0.56 - i * 0.03, zp + 0.038), (0.1, 0.006, 0.002), "Ink")
    # a paper lantern hanging from the front beam, beside (not over) the carriage door
    chochin((-0.3, yb - 0.01, 0.3), rng)
    # wild grass in the cracks of the platform and along the back
    pts = [(rng.uniform(x0 + 0.1, x1 - 0.1), FLOOR, rng.choice([PZ1 - 0.14, z0 + 0.1, rng.uniform(-0.2, 0.3)]))
           for _ in range(16)]
    weeds(rng, [p for p in pts if abs(p[0]) > 0.5 or p[2] < -0.2])


# =========================================================== Sorot & Langit (rumah kecil)
SH, SZ0, SZ1, SDW, SOFF = 1.05, -1.6, -0.35, 0.72, 0.45


def small_station(rng, name, left, right, noren_m, lantern_m, canopy_tones, ridge, roof_tones):
    house(rng, SH, SZ0, SZ1, SDW, SOFF, front_wins=[(0.75, 0.24)], back_wins=[(-0.7, 0.36), (0.75, 0.24)],
          left_wins=[(0.62, 0.4)], right_wins=[(0.62, 0.3)])
    T = SK.TOP
    shift_z(irimoya, (SZ0 + SZ1) / 2, SH, (SZ1 - SZ0) / 2, T + 0.04, T + 0.62, 0.3, 0.5, rng, tones=roof_tones,
            ridge=ridge, nc=11)
    front_canopy(rng, -1.9, 1.9, SH, SZ1, T - 0.03, FLOOR + 0.8, tones=canopy_tones, post_xs=(-1.7, -0.6, 0.6, 1.7))
    # inside: bench along the left wall, clock above it, timetable on the front inner wall, lamp
    tz = SZ1 - SK.WT / 2
    box((-0.66, FLOOR + 0.78, tz - 0.012), (0.44, 0.36, 0.02), "PostH", bevel=0.004)
    box((-0.66, FLOOR + 0.78, tz - 0.024), (0.41, 0.33, 0.004), "SignDark")
    text_mesh("JADWAL KERETA", V3(-0.66, FLOOR + 0.92, tz - 0.026), -X, Y, -Z, 0.032, 0.002, "InkLight")
    for i, nm in enumerate(("Kota", "Tunas", "Sorot", "Langit Biru", "Mimpi", "Terminal Senja")):
        text_mesh(nm, V3(-0.66, FLOOR + 0.86 - i * 0.042, tz - 0.026), -X, Y, -Z, 0.026, 0.002,
                  "InkLight" if nm.split()[0].lower() != name.split()[0].lower() else "Brass")
    # two short benches against the left wall, facing the hall
    for zc in (-0.72, -1.25):
        box((-SH + 0.2, FLOOR + 0.158, zc), (0.13, 0.022, 0.4), "BoardH", bevel=0.003)
        for dz in (-0.16, 0.16):
            box((-SH + 0.2, FLOOR + 0.075, zc + dz), (0.1, 0.15, 0.035), "Post", bevel=0.003)
        box((-SH + SK.WT / 2 + 0.02, FLOOR + 0.3, zc), (0.016, 0.05, 0.42), "BoardH", bevel=0.003)
    wall_clock((-SH + SK.WT / 2, FLOOR + 0.86, -0.98), X, -Z, rng)
    hanging_lamp((-0.25, T - 0.03, -0.98))
    # platform: name board, double clock, bell, benches
    name_board((1.3, FLOOR + 0.52, PZ1 - 0.36), name, left, right, rng)
    sign_board((0.0, T - 0.1, SZ1 + SK.WT / 2 + 0.04), 0.56, 0.09, 1, [(f"STASIUN {name.upper()}", 0.045, 0.0,
                                                                         0.0)], rng)
    cyl(V3(-1.15, 1.07, 0.0), Y, 0.004, 0.04, "Iron", segs=4)
    for sgn in (-1, 1):
        wall_clock((-1.15, 1.005, 0.0), X * sgn, Z * -sgn, rng, pendulum=False)
    bx = SDW / 2 + 0.12
    beam(V3(bx, FLOOR + 0.82, SZ1 + SK.WT / 2), V3(bx, FLOOR + 0.82, SZ1 + 0.16), 0.02, 0.02, "PostH")
    bell((bx, FLOOR + 0.82, SZ1 + 0.15), rng)
    bench(-0.95, -0.45, SZ1 + 0.13, 1, rng, back=False)
    back_entrance(rng, SZ0, SDW, noren_m, lantern_m, name.split()[0].upper()[:6])
    potted_plant((SDW / 2 + 0.1, 0.0, SZ0 - 0.16), rng)


# Poster papan Sorot (urutan sama dengan `posters`): (teks, ukuran, dy relatif tinggi poster).
SOROT_POSTERS = [
    [("SHOW", 0.02, 0.06), ("KE-100", 0.026, -0.1), ("15.12.2019", 0.013, -0.3)],
    [("RAPSODI", 0.021, -0.02), ("2020", 0.014, -0.24)],
    [("SHOW", 0.02, 0.06), ("KE-200", 0.026, -0.1), ("20.11.2021", 0.013, -0.3)],
    [("NEW ERA", 0.018, -0.04), ("2021", 0.014, -0.26)],
    [("DARASHINAI", 0.0155, -0.02), ("AISHIKATA", 0.0155, -0.16), ("2021", 0.012, -0.34)],
    [("TEATER", 0.019, -0.06)],
    [],
]


def sorot(rng):
    plat(rng, -1.9, 1.9, -0.35, steps=[("x0", 0.1, 0.8), ("x1", 0.1, 0.8)])
    small_station(rng, "Sorot", "Tunas", "Langit Biru", "NorenPink", "LanternPink", None, "RidgeTile", None)
    # notice board full of show posters on the platform end, at the back edge, facing the rail
    bxc, bzc = -1.45, -0.27
    for x in (bxc - 0.3, bxc + 0.3):
        box((x, (FLOOR + 0.95) / 2, bzc), (0.045, 0.95 - FLOOR, 0.045), "Post", bevel=0.004)
    box((bxc, 0.68, bzc + 0.01), (0.66, 0.44, 0.025), "BoardH", bevel=0.004)
    box((bxc, 0.92, bzc + 0.02), (0.72, 0.03, 0.08), "PostH", bevel=0.004)     # little rain cap
    posters = [(-0.2, 0.08, 0.16, 0.2), (0.0, 0.1, 0.13, 0.18), (0.19, 0.07, 0.17, 0.22), (-0.22, -0.12, 0.13, 0.16),
               (-0.04, -0.11, 0.15, 0.18), (0.15, -0.12, 0.12, 0.15), (0.275, -0.135, 0.07, 0.11)]
    tones = ["PosterA", "PosterB", "PosterC", "PosterD", "PosterE"]
    for i, (dx, dy, w, h) in enumerate(posters):
        rot = math.radians(rng.uniform(-4, 4))
        ex = X * math.cos(rot) + Y * math.sin(rot)
        ey = -X * math.sin(rot) + Y * math.cos(rot)
        c = V3(bxc + dx, 0.68 + dy, bzc + 0.025 + 0.003 * i)
        tbox(c, ex, ey, Z, (w, h, 0.002), tones[i % len(tones)])
        # a stage-light motif up top, then the printed words (Sorot-era facts only; text, no pictures)
        tlathe([(0.001, 0.0), (w * 0.16, 0.0), (w * 0.16, 0.001), (0.001, 0.001)], c + ey * (h * 0.3) + Z * 0.0011,
               Z, rng.choice(["Ink", "Pin", "Brass"]), segs=5 if i % 2 else 12)
        for (txt, size, dy) in SOROT_POSTERS[i]:
            text_mesh(txt, c + ey * (h * dy) + Z * 0.0018, ex, ey, Z, size, 0.0, "Ink")
        tlathe([(0.001, 0.0), (0.006, 0.0), (0.006, 0.004), (0.001, 0.004)], c + ey * (h / 2 - 0.012) + Z * 0.002,
               Z, "Pin", segs=6)
    text_mesh("PAPAN PERTUNJUKAN", V3(bxc, 0.92, bzc + 0.062), X, Y, Z, 0.026, 0.002, "InkLight")
    # stage spotlight on the canopy beam aimed at the board
    sx, sy, sz = -1.45, FLOOR + 0.72, 0.36
    box((sx, sy + 0.04, sz), (0.02, 0.08, 0.02), "LampBlack")
    beam(V3(sx - 0.05, sy, sz), V3(sx + 0.05, sy, sz), 0.012, 0.012, "LampBlack")
    aim = (V3(bxc, 0.68, bzc) - V3(sx, sy - 0.03, sz)).normalized()
    tlathe([(0.04, 0.0), (0.045, 0.02), (0.045, 0.13), (0.05, 0.14), (0.001, 0.14)], V3(sx, sy - 0.03, sz) - aim * 0.07,
           aim, "LampBlack", segs=12, cap=True)
    tlathe([(0.001, 0.0), (0.038, 0.0), (0.038, 0.003), (0.001, 0.003)], V3(sx, sy - 0.03, sz) + aim * 0.07, aim,
           "LampLens", segs=12)


def langit(rng):
    plat(rng, -1.9, 1.9, -0.35, steps=[("x0", 0.1, 0.8), ("x1", 0.1, 0.8)])
    with mats(Post="PostSea", PostH="PostSeaH", Board="BoardSea", BoardAlt="BoardSea", BoardH="BoardSeaH",
              Lattice="PostSea", Soffit="PostSeaH", BoardNew="BoardSea", BoardNewH="BoardSeaH"):
        small_station(rng, "Langit Biru", "Sorot", "Mimpi", "NorenSea", "LanternRed", LAV, "BiruRidge", BIRU)
    # furin (wind chimes) all along the canopy edge: glass bell, clapper, paper strip
    y1 = FLOOR + 0.8
    for k in range(11):
        x = -1.75 + 3.5 * k / 10
        if abs(x) < 0.25:
            continue
        top_y = y1 - 0.09
        z = PZ1 - 0.15
        cyl(V3(x, top_y - 0.04, z), Y, 0.0015, 0.04, "Rope", segs=4)
        # glass dome (open at the bottom, a lip), the clapper, and the paper strip that catches the wind
        tlathe([(0.001, 0.0), (0.008, -0.001), (0.0135, -0.007), (0.0155, -0.016), (0.0158, -0.021),
                (0.0145, -0.021)], V3(x, top_y - 0.04, z), Y, "GlassBlue" if k % 2 else "GlassGreen", segs=10)
        cyl(V3(x, top_y - 0.062, z), Y, 0.0008, 0.03, "Rope", segs=3)
        rot = rng.uniform(-0.25, 0.25)
        ex = X * math.cos(rot) + Z * math.sin(rot)
        tbox(V3(x, top_y - 0.1, z), ex, Y, ex.cross(Y), (0.022, 0.055, 0.002),
             rng.choice(["Tanzaku0", "Tanzaku1", "Tanzaku2"]))
    # glass fishing floats in a net, coil of rope, by the platform end
    gx, gz = -1.5, -0.2
    box((gx, FLOOR + 0.1, gz), (0.36, 0.2, 0.16), "BoardSeaH", bevel=0.006)
    for i, (dx, dz, r) in enumerate(((-0.1, 0.0, 0.055), (0.03, 0.02, 0.06), (0.13, -0.01, 0.05), (-0.03, 0.0, 0.05))):
        c = V3(gx + dx, FLOOR + 0.2 + r * (0.8 if i < 3 else 1.9), gz + dz)
        ball(tuple(c), r, "GlassGreen" if i % 2 else "GlassBlue", sub=1, rng=rng, rough=0.0)
        for a in range(3):
            ang = a * math.pi / 3
            d = V3(math.cos(ang), 0, math.sin(ang))
            tlathe([(r + 0.002, -0.002), (r + 0.004, 0.0), (r + 0.002, 0.002)], c, d, "Net", segs=10, smooth=False)
    cx, cz = 1.55, -0.2
    for k in range(5):
        tlathe([(0.06 - 0.006 * (k % 2), -0.01), (0.068, 0.0), (0.06 - 0.006 * (k % 2), 0.01)],
               V3(cx, FLOOR + 0.012 + k * 0.018, cz), Y, "Rope", segs=14, smooth=False)


# =========================================================== Stasiun Mimpi
MH, MZ0, MZ1, MDW, MOFF = 1.65, -2.1, -0.35, 0.8, 0.6
MTOP = FLOOR + 1.22


def nobori(rng, x, z, m, word):
    h = 1.55
    cyl(V3(x, 0.0, z), Y, 0.014, h, "PostH", segs=8)
    tlathe([(0.001, 0.0), (0.05, 0.0), (0.05, 0.05), (0.001, 0.05)], V3(x, 0.0, z), Y, "Kerb", segs=8)
    tlathe([(0.001, 0.0), (0.02, 0.0), (0.001, 0.04)], V3(x, h, z), Y, "Brass", segs=8)
    beam(V3(x, h - 0.06, z), V3(x + 0.2, h - 0.06, z), 0.01, 0.01, "PostH")
    fw, fh = 0.18, 0.98
    c = V3(x + 0.11, h - 0.08 - fh / 2, z)
    tbox(c, X, Y, Z, (fw, fh, 0.004), m)
    for k in range(5):     # loops tying the flag to the pole
        tlathe([(0.016, -0.004), (0.019, 0.0), (0.016, 0.004)], V3(x, h - 0.12 - k * 0.2, z), Y, "NorenMon", segs=8,
               smooth=False)
    n = len(word)
    size = min(0.1, (fh - 0.12) / n)
    for i, ch in enumerate(word):     # dyed letters, read from the island side (-z)
        text_mesh(ch, c + Y * ((n - 1) / 2 - i) * size * 1.02 - Z * 0.0025, -X, Y, -Z, size * 0.9, 0.001, "NorenMon")


def clock_tower(rng, zc):
    """Small square tower astride the ridge: plaster with corner posts, clock faces front and back,
    a little hipped roof of red tiles."""
    hw = 0.22
    y0, y1 = MTOP + 0.5, MTOP + 1.22
    for sx in (-1, 1):
        for sz in (-1, 1):
            box((sx * (hw - 0.025), (y0 + y1) / 2, zc + sz * (hw - 0.025)), (0.05, y1 - y0, 0.05), "Post", bevel=0.004)
    for (n, u) in ((Z, X), (-Z, -X), (X, -Z), (-X, Z)):
        c = V3(0, (y0 + y1) / 2, zc) + n * (hw - 0.02)
        tbox(c, u, Y, n, (2 * hw - 0.08, y1 - y0, 0.03), "Plaster")
        tbox(V3(0, y1 - 0.04, zc) + n * (hw - 0.008), u, Y, n, (2 * hw + 0.02, 0.06, 0.02), "PostH", bevel=0.004)
        tbox(V3(0, y0 + 0.08, zc) + n * (hw - 0.008), u, Y, n, (2 * hw + 0.02, 0.05, 0.02), "PostH", bevel=0.004)
    for sgn in (-1, 1):
        n = Z * sgn
        dc = V3(0, y1 - 0.28, zc) + n * (hw + 0.004)
        tlathe([(0.001, 0.0), (0.11, 0.0), (0.11, 0.006), (0.001, 0.006)], dc, n, "ClockFace", segs=24)
        tlathe([(0.11, 0.0), (0.125, 0.0), (0.125, 0.018), (0.11, 0.018)], dc, n, "Brass", segs=24, smooth=False)
        for h in range(12):
            a = h * math.tau / 12
            d = X * sgn * math.sin(a) + Y * math.cos(a)
            beam(dc + n * 0.008 + d * 0.085, dc + n * 0.008 + d * 0.1, 0.008 if h % 3 == 0 else 0.004, 0.002, "Ink",
                 up=n)
        for ang, ln in ((math.radians(-145), 0.055), (math.radians(60), 0.08)):
            d = X * sgn * math.sin(ang) + Y * math.cos(ang)
            beam(dc + n * 0.01, dc + n * 0.01 + d * ln, 0.008, 0.003, "Ink", up=n)
    with top(y1):
        shift_z(irimoya, zc, hw, hw, y1 + 0.02, y1 + 0.3, 0.12, 0.55, rng, tones=RED, ridge="RedRidge", nc=6,
                tile_w=0.09, gable="Plaster")


def mimpi(rng):
    plat(rng, -2.0, 2.3, -0.35, steps=[("x0", 0.1, 0.8)])
    with top(MTOP):
        house(rng, MH, MZ0, MZ1, MDW, MOFF, front_wins=[(-1.15, 0.42), (1.15, 0.3)],
              back_wins=[(-1.15, 0.42), (-0.62, 0.26), (1.15, 0.3)], left_wins=[(0.5, 0.36), (1.25, 0.36)],
              right_wins=[(0.55, 0.3), (1.2, 0.3)])
        T = SK.TOP
        shift_z(irimoya, (MZ0 + MZ1) / 2, MH, (MZ1 - MZ0) / 2, T + 0.04, T + 0.9, 0.38, 0.5, rng, tones=RED,
                ridge="RedRidge", nc=11)
        clock_tower(rng, (MZ0 + MZ1) / 2)
        front_canopy(rng, -2.0, 2.3, MH, MZ1, T - 0.04, FLOOR + 0.84, tones=RED,
                     post_xs=(-1.8, -0.6, 0.6, 1.4, 2.15), patch=None)
        # waiting room (left of the hall): two benches facing across a stove, clock, timetable, lamps
        bench(-1.5, -0.62, -0.95, -1, rng)
        bench(-1.5, -0.62, -1.5, 1, rng)
        SK.daruma_stove((-1.06, FLOOR, -1.225), rng)
        wall_clock((-MH + SK.WT / 2, FLOOR + 0.92, -1.22), X, -Z, rng)
        tz = MZ1 - SK.WT / 2
        box((-0.62, FLOOR + 0.84, tz - 0.012), (0.44, 0.36, 0.02), "PostH", bevel=0.004)
        box((-0.62, FLOOR + 0.84, tz - 0.024), (0.41, 0.33, 0.004), "SignDark")
        text_mesh("JADWAL KERETA", V3(-0.62, FLOOR + 0.98, tz - 0.026), -X, Y, -Z, 0.032, 0.002, "InkLight")
        for i, nm in enumerate(("Kota", "Tunas", "Sorot", "Langit Biru", "Mimpi", "Terminal Senja")):
            text_mesh(nm, V3(-0.62, FLOOR + 0.92 - i * 0.042, tz - 0.026), -X, Y, -Z, 0.026, 0.002,
                      "Brass" if nm == "Mimpi" else "InkLight")
        hanging_lamp((-1.06, T - 0.03, -1.22))
        hanging_lamp((0.0, T - 0.03, -1.22))
        # platform: name board, clocks, bell, benches
        name_board((1.75, FLOOR + 0.52, PZ1 - 0.36), "Mimpi", "Langit Biru", "Terminal Senja", rng)
        sign_board((0.0, T - 0.11, MZ1 + SK.WT / 2 + 0.04), 0.66, 0.1, 1, [("STASIUN MIMPI", 0.055, 0.0, 0.0)], rng)
        cyl(V3(1.0, 1.11, 0.0), Y, 0.004, 0.04, "Iron", segs=4)
        for sgn in (-1, 1):
            wall_clock((1.0, 1.045, 0.0), X * sgn, Z * -sgn, rng, pendulum=False)
        bx = MDW / 2 + 0.12
        beam(V3(bx, FLOOR + 0.86, MZ1 + SK.WT / 2), V3(bx, FLOOR + 0.86, MZ1 + 0.16), 0.02, 0.02, "PostH")
        bell((bx, FLOOR + 0.86, MZ1 + 0.15), rng)
        # the sprout bench (KISAH.adik) at x -1.2: a row of seven sprout pots in front, a small plaque
        bench(-1.6, -0.8, MZ1 + 0.13, 1, rng)
        for i in range(7):
            x = -1.62 + i * 0.14
            tlathe([(0.001, 0.0), (0.03, 0.0), (0.04, 0.06), (0.043, 0.065), (0.001, 0.065)], V3(x, FLOOR, 0.02), Y,
                   "Pot", segs=10)
            tlathe([(0.001, 0.0), (0.038, 0.0), (0.038, 0.003), (0.001, 0.003)], V3(x, FLOOR + 0.058, 0.02), Y,
                   "Soil", segs=10)
            h = 0.03 + ((i * 37) % 5) * 0.012
            cyl(V3(x, FLOOR + 0.06, 0.02), Y, 0.003, h, "SproutDark", segs=5)
            for sgn in (-1, 1):
                a = V3(x, FLOOR + 0.06 + h, 0.02)
                b = a + V3(sgn * 0.028, 0.012, rng.uniform(-0.006, 0.006))
                up = V3(0, 0.0007, 0)
                poly([a + up, b + V3(0, 0.0, 0.012) + up, b + V3(0, 0.0, -0.012) + up], "Sprout", V3(0, 1, 0))
                poly([a - up, b + V3(0, 0.0, -0.012) - up, b + V3(0, 0.0, 0.012) - up], "Sprout", V3(0, -1, 0))
        px = -0.62
        box((px, FLOOR + 0.2, 0.02), (0.03, 0.4, 0.03), "Post", bevel=0.003)
        tbox(V3(px, FLOOR + 0.42, 0.04), X, Y, Z, (0.26, 0.11, 0.012), "SignWhite", bevel=0.003)
        text_mesh("untuk yang", V3(px, FLOOR + 0.44, 0.047), X, Y, Z, 0.02, 0.001, "Ink")
        text_mesh("berangkat berikutnya", V3(px, FLOOR + 0.41, 0.047), X, Y, Z, 0.016, 0.001, "Ink")
        bench(1.45, 2.05, MZ1 + 0.13, 1, rng, back=False)
        back_entrance(rng, MZ0, MDW, "NorenCoral", "LanternRed", "MIMPI")
    # island side: three team nobori, stone lantern, barrel, pots
    for i, (m, w) in enumerate((("Love", "LOVE"), ("Dream", "DREAM"), ("Passion", "PASSION"))):
        nobori(rng, 0.75 + i * 0.32, MZ0 - 0.38, m, w)
    K.OFF[0] += -1.1
    K.OFF[1] += MZ0 - 0.45
    kasuga_lantern(0.44, rng)
    K.OFF[0] -= -1.1
    K.OFF[1] -= MZ0 - 0.45
    water_barrel((-MH + 0.25, 0.0, MZ0 - 0.21), rng)
    potted_plant((-MDW / 2 - 0.1, 0.0, MZ0 - 0.16), rng)
    potted_plant((MDW / 2 + 0.1, 0.0, MZ0 - 0.16), rng, 0.85)


# =========================================================== Terminal Senja
def gable_canopy(rng, x0, x1, zr, zf, zb, yr, ye, tones=None):
    """Free-standing gable canopy: ridge along x at (zr, yr), eaves at zf (+z) and zb (-z), height ye."""
    tw = 0.12
    step = tw / 2
    for sz, ze, seed in ((1, zf, 61), (-1, zb, 62)):
        run = abs(ze - zr)

        def lat(x, d, lift, ze=ze, sz=sz, run=run):
            t = 1 - d / run
            y = yr + (ye - yr) * (t ** 1.15)
            return V3(x, y + 0.011 * (0.5 - 0.5 * math.cos(math.tau * x / tw)) + lift, ze - sz * d)

        ds = [run * k / 7 for k in range(8)]
        tile_courses(lat, None, ds, lambda d: (x0, x1), V3(0, 1, 0), V3(0, 0, sz), seed, step, tones=tones)
        top_ = [V3(x0 + (x1 - x0) * i / 40, ye - 0.002, ze) for i in range(41)]
        lo = [p - V3(0, 0.03, 0) for p in top_]
        for i in range(40):
            poly([top_[i], top_[i + 1], lo[i + 1], lo[i]], "Soffit", V3(0, 0, sz))
        poly([V3(x0, yr - 0.03, zr), V3(x1, yr - 0.03, zr), V3(x1, ye - 0.03, ze), V3(x0, ye - 0.03, ze)], "Soffit",
             V3(0, -1, 0))
        for sx, x in ((-1, x0), (1, x1)):
            poly([V3(x, yr, zr), V3(x, ye, ze), V3(x, ye - 0.03, ze), V3(x, yr - 0.03, zr)], "Soffit", V3(sx, 0, 0))
        x = x0 + 0.06
        while x < x1 - 0.03:
            beam(V3(x, yr - 0.045, zr), V3(x, ye - 0.045, ze - sz * 0.02), 0.024, 0.03, "PostH")
            x += 0.2
    box(((x0 + x1) / 2, yr + 0.02, zr), (x1 - x0 + 0.04, 0.05, 0.08), "RidgeTile", bevel=0.006)
    ridge_roll(V3(x0 - 0.02, yr + 0.05, zr), V3(x1 + 0.02, yr + 0.05, zr), 0.025, ["RidgeTile"], rng, piece=0.11)
    box(((x0 + x1) / 2, yr - 0.06, zr), (x1 - x0, 0.06, 0.07), "PostH", bevel=0.004)


def bunting(rng, x0, x1, y, z, sag=0.05, n=16):
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append(V3(x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t), z))
    polytube(pts, 0.0025, "Rope", segs=4)
    for i in range(n):
        a, b = pts[i], pts[i + 1]
        m = ("Flag0", "Flag1", "Flag2")[i % 3]
        tip = (a + b) / 2 - V3(0, 0.07, 0)
        dz = V3(0, 0, 0.0012)      # two faces a cloth's thickness apart (no coplanar pair)
        poly([a + (b - a) * 0.1 + dz, b - (b - a) * 0.1 + dz, tip + dz], m, V3(0, 0, 1))
        poly([b - (b - a) * 0.1 - dz, a + (b - a) * 0.1 - dz, tip - dz], m, V3(0, 0, -1))


def senja(rng):
    plat(rng, -2.0, 2.0, -0.35, back_open=True, steps=[("back", 0.0, 1.4)])
    zr, yr, ye = 0.1, FLOOR + 1.2, FLOOR + 0.92
    gable_canopy(rng, -2.0, 2.0, zr, PZ1 - 0.03, -0.42, yr, ye)
    for x in (-1.8, -0.6, 0.6, 1.8):
        box((x, (FLOOR + yr - 0.09) / 2, zr), (0.06, yr - 0.09 - FLOOR, 0.06), "Post", bevel=0.005)
        tlathe([(0.001, 0.0), (0.042, 0.0), (0.042, 0.03), (0.001, 0.03)], V3(x, FLOOR, zr), Y, "KerbLight", segs=8)
        for sz in (-1, 1):
            beam(V3(x, yr - 0.32, zr + sz * 0.02), V3(x, yr - 0.1, zr + sz * 0.3), 0.03, 0.035, "PostH")
    # benches facing the sunset (the terrace, -z), backs to the rail
    for (a, b) in ((-1.55, -0.85), (0.85, 1.55)):
        bench(a, b, -0.1, -1, rng)
    # departure board hanging under the ridge between two posts: title, and a blank plank left empty on purpose
    dx = -1.2
    for sx in (-0.2, 0.2):
        cyl(V3(dx + sx, yr - 0.14, zr), Y, 0.003, 0.05, "Iron", segs=4)
    c = V3(dx, yr - 0.27, zr)
    tbox(c, X, Y, Z, (0.48, 0.24, 0.03), "PostH", bevel=0.005)
    for sgn in (-1, 1):
        n = Z * sgn
        tbox(c + n * 0.016, X, Y, Z, (0.44, 0.2, 0.004), "SignDark")
        text_mesh("PERHENTIAN BERIKUTNYA", c + n * 0.019 + Y * 0.06, X * sgn, Y, n, 0.026, 0.002, "InkLight")
        tbox(c + n * 0.02 + Y * -0.03, X, Y, Z, (0.38, 0.09, 0.006), "BoardNewH", bevel=0.003)
    # name board facing the rail at the far end, and one facing the terrace
    name_board((1.2, FLOOR + 0.52, PZ1 - 0.2), "Senja", "Mimpi", None, rng, note="ujung jalur")
    sign_board((0.0, yr - 0.2, -0.41), 0.62, 0.09, -1, [("TERMINAL SENJA", 0.05, 0.0, 0.0)], rng)
    # lanterns under the ridge, bunting along both eaves
    for x in (-0.6, 0.6, 1.2):
        chochin((x, yr - 0.09, zr), rng)
    bunting(rng, -1.95, 1.95, ye - 0.04, PZ1 - 0.05)
    bunting(rng, -1.95, 1.95, ye - 0.04, -0.4)
    # rail-end buffer at the end of the track
    buffer_stop(4.2, rng, d=-1)


PROPS_ALL = [("HalteTunas", tunas, 0.0, 0.0), ("StasiunSorot", sorot, 12.0, 0.0), ("StasiunLangit", langit, 24.0, 0.0),
             ("StasiunMimpi", mimpi, 36.0, 0.0), ("TerminalSenja", senja, 48.0, 0.0)]
# Satu GLB per pulau (Tahap 5: dimuat saat pulaunya didekati). Resolusi tekstur
# sebanding luasnya supaya kerapatan texel sama dengan atlas 4096 lama.
GROUPS = {"tunas": (["HalteTunas"], 1536, 1024), "sorot": (["StasiunSorot"], 2048, 1024),
          "langit": (["StasiunLangit"], 2048, 1024), "mimpi": (["StasiunMimpi", "TerminalSenja"], 2560, 1536)}
only = arg("--only", "")
group = arg("--group", "")
if group:
    names, gres, nres = GROUPS[group]
    PROPS = [p for p in PROPS_ALL if p[0] in names]
    build_bake_export(PROPS, f"stasiun-pulau-{group}", OUT, int(arg("--res", gres)), SAMPLES, scene,
                      stats=bool(arg("--stats", "")), unit=1.0, ao_distance=0.4, ao_strength=0.8, normal_res=nres)
else:
    PROPS = [p for p in PROPS_ALL if not only or p[0] == only]
    build_bake_export(PROPS, "stasiun-pulau", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=1.0,
                      ao_distance=0.4, ao_strength=0.8, normal_res=2048)
