"""
Perabot Perpustakaan (petak r2, keadaan pulih), dimodel di Blender dengan
standar arsip.py, menggantikan versi kotak/silinder dari kode:

meja baca (daun meja berlis, papan rok, kaki bubut, palang H, alas kulit),
kursi baca (dudukan kulit, kaki bubut, sandaran berjeruji), meja samping
berpapan bawah dengan vas bunga aprikot, mimbar baca dengan buku terbuka,
tangga bersandar, tangga geser beroda di rel kuningan, bangku tangga,
lemari katalog dengan laci berlabel (tiga terbuka berisi kartu) dan mesin
ketik di atasnya, globe di kaki tiga dengan cincin meridian, kursi sayap,
sofa baca (daybed) dengan bantal dan selimut, troli teh dua tingkat beroda
jari-jari, ember gulungan dari bilah kayu berbingkai besi, vas bunga,
pot tanaman, bantal lantai, teleskop di kaki tiga, peta dinding,
permadani gantung, lukisan, piring dinding, tirai, empat lampu dinding,
tiga lampu lantai (kap berlipit), lampu bankir, dan benda kecil di meja
(cangkir teh, tumpukan surat, tempat tinta + pena bulu, kaca pembesar,
kacamata baca, buku catatan terbuka, tempat lilin).

Tetap di kode (pages/TamanArsipIngatan.jsx): semua yang interaktif atau
bergerak/bercahaya (buku yang bisa diklik, buku terbuka di meja, nyala lilin
dan lampu, bola lampu, lentera, jam pasir, uap teh, kupu-kupu, lensa kaca
pembesar).

Cahaya dipanggang seperti cangkang (perpustakaan.py) dan rak
(perpustakaan_rak.py): lampu r2_lights.py, cangkang + rak + buku ikut
memantulkan cahaya, eksposur sama. Kap lampu dan kaca hijau ikut memancar.
Hasil: perpustakaan-perabot.glb/.webp, tampil unlit (BakedShell).

Koordinat = koordinat ruangan three.js (meter). three (x, y, z) -> Blender (x, -z, y).

Jalankan dari akar repo (setelah perpustakaan.py dan perpustakaan_rak.py):
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/perpustakaan_perabot.py -- \\
      --exposure <shell exposure> [--out public/models] [--res 4096] [--samples 256] [--stats 1]
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relief import add_relief  # noqa: E402
from town_kit import (  # noqa: E402
    arg, bake_albedo, bake_image, bake_material, blur, clear_scene, export_glb, face, lin_to_srgb, make_mat,
    pixels_of, save_webp, setup_cycles, srgb_to_lin, torus, tris, unwrap,
)
from r2_lights import add_lights, tone  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 4096))
SAMPLES = int(arg("--samples", 256))
EXPOSURE = float(arg("--exposure", 10.86))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402

SPINES = ['#8a2030', '#3a6048', '#3a4878', '#c8a060', '#7a3858', '#2a5a4a', '#a85040', '#6a4830']
K.PAL.update({
    "TableX": ("#6a4830", "wood_h"), "TableY": ("#6a4830", "wood_y"), "TableV": ("#6a4830", "wood_v"),
    "ChairX": ("#7a5840", "wood_h"), "ChairY": ("#7a5840", "wood_y"), "ChairV": ("#7a5840", "wood_v"),
    "DarkX": ("#4a2e1c", "wood_h"), "DarkY": ("#4a2e1c", "wood_y"), "DarkV": ("#4a2e1c", "wood_v"),
    "Drawer": ("#3a2418", "wood_h"), "DrawerIn": ("#2a1810", "plain"), "Void": ("#140c07", "plain"),
    "Leather": ("#6a2a24", "cloth"), "LeatherGreen": ("#2f4a36", "cloth"), "WingFab": ("#9a6868", "cloth"),
    "Daybed": ("#7a4848", "cloth"), "DaybedBack": ("#5a3838", "cloth"), "Ochre": ("#c8a060", "cloth"),
    "Dusty": ("#a07868", "cloth"), "Throw": ("#5a4030", "cloth"), "ThrowLight": ("#e4b890", "cloth"),
    "Cushion": ("#7a3a3a", "cloth"), "Curtain": ("#7a5840", "cloth"), "Tapestry": ("#7a3030", "cloth"),
    "Thread": ("#c8a060", "plain"),
    "Ceramic": ("#d8c4a0", "plain"), "CeramicBlue": ("#3a5878", "plain"), "Terracotta": ("#8a4a34", "stone"),
    "OldBrass": ("#a87850", "metal"), "Iron": ("#2a2420", "plain"), "TypeBlack": ("#1c120c", "plain"),
    "KeyCap": ("#d4c4a0", "plain"), "Rubber": ("#2a1810", "plain"),
    "Paper": ("#efe2c4", "plain"), "PaperOld": ("#d8c49c", "plain"), "Card": ("#e8d8b0", "plain"),
    "Ink": ("#3a2418", "plain"), "Tea": ("#7a4525", "plain"), "Wax": ("#ead8b0", "plain"),
    "Feather": ("#d8c4a0", "plain"), "Seal": ("#8b4040", "plain"), "Ribbon": ("#8b4040", "cloth"),
    "GlobeSea": ("#4f6f80", "plain"), "GlobeLand": ("#c8b07c", "plain"),
    "Parchment": ("#d4b890", "plain"), "MapLand": ("#b89868", "plain"), "MapInk": ("#5a3a24", "plain"),
    "Sky": ("#d8b890", "plain"), "Hill": ("#6a7a4a", "plain"), "HillFar": ("#8a8a62", "plain"),
    "Sun": ("#f0c070", "plain"),
    "Blossom": ("#f4c8d8", "plain"), "BlossomDeep": ("#e09bb0", "plain"), "Twig": ("#4a3020", "plain"),
    "Soil": ("#3a281c", "plain"), "Leaf": ("#4f7a3a", "plain"), "LeafDark": ("#3a5a2a", "plain"),
    "Shade": ("#d4b890", "cloth"), "GreenGlass": ("#2a5a3a", "plain"), "Sand": ("#d4a060", "plain"),
})
for i, h in enumerate(SPINES):
    K.PAL[f"Bk{i}"] = (h, "cloth")
EMIT = {"Shade": ("#ffd29a", 1.6), "GreenGlass": ("#4f9a5e", 1.2)}


def frame(pos, rot=(0.0, 0.0, 0.0)):
    """Fr at three.js `pos` with three.js Euler XYZ `rot`."""
    m = (Matrix.Translation(Vector(pos)) @ Matrix.Rotation(rot[0], 4, "X") @ Matrix.Rotation(rot[1], 4, "Y")
         @ Matrix.Rotation(rot[2], 4, "Z"))
    return Fr(m.translation.copy(), m.col[0].xyz.copy(), m.col[1].xyz.copy(), m.col[2].xyz.copy())


def wood(F, base="Table", along="x"):
    ax = {"x": F.ex, "z": F.ez}[along]
    if abs(ax.y) > 0.7:
        return f"{base}V"
    return f"{base}X" if abs(ax.x) >= abs(ax.z) else f"{base}Y"


def lat(F, profile, at, m, axis="y", segs=12, cap=True, smooth=True):
    ax = {"x": F.ex, "y": F.ey, "z": F.ez, "-y": -F.ey}[axis]
    return tlathe(profile, F.p(*at), ax, m, segs=segs, smooth=smooth, cap=cap)


def rod(F, a, b, r, m, segs=8):
    return tube3(F.p(*a), F.p(*b), r, m, segs=segs)


def ring(F, at, axis, R_, r, m, seg=24, seg2=6):
    ax = {"x": F.ex, "y": F.ey, "z": F.ez}[axis] if isinstance(axis, str) else axis
    torus(bm, B(F.p(*at)), R(ax), R_, r, M(m), seg=seg, seg2=seg2)


def turned_leg(F, x, z, y0, y1, r, m, segs=10):
    """Square-topped turned leg from y0 (floor) to y1."""
    h = y1 - y0
    block = min(0.12, h * 0.22)
    F.box((x, y1 - block / 2, z), (r * 2.1, block, r * 2.1), m, bevel=0.004)
    prof = [(r * 0.75, 0), (r * 0.95, h * 0.04), (r * 0.7, h * 0.08), (r * 0.62, h * 0.2), (r * 1.0, h * 0.42),
            (r * 1.05, h * 0.5), (r * 0.7, h * 0.6), (r * 0.82, h * 0.66), (r * 0.6, h * 0.72), (r * 0.9, h - block - 0.01),
            (r * 0.95, h - block)]
    lat(F, prof, (x, y0, z), m, segs=segs)


def book_box(F, c, size, col, rng, ry=0.0, lying=True):
    """Closed book: covers in `col`, paper edges, rounded spine."""
    bf = F.sub(*c)
    if ry:
        bf = bf.hinge(0, 0, 0, -ry)
    w, t, d = size
    bf.box((0, t / 2 - 0.004, 0), (w, 0.008, d), col)
    bf.box((0, -t / 2 + 0.004, 0), (w, 0.008, d), col)
    bf.box((-0.004, 0, 0), (w - 0.012, t - 0.012, d - 0.012), "PaperOld" if rng.random() < 0.4 else "Paper")
    bf.box((w / 2 - 0.006, 0, 0), (0.014, t, d), col, bevel=0.004)


def blossom(c, r, rng, deep=False):
    """Five-petal apricot blossom facing roughly up/out."""
    cc = Vector(c)
    n = Vector((rng.uniform(-0.5, 0.5), 1.0, rng.uniform(-0.5, 0.5))).normalized()
    u = n.cross(Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))).normalized()
    w = n.cross(u)
    for k in range(5):
        a = k * math.tau / 5 + rng.uniform(-0.15, 0.15)
        d = u * math.cos(a) + w * math.sin(a)
        blob(cc + d * r * 0.9 + n * r * 0.1, r * 0.62, "BlossomDeep" if deep and k % 2 else "Blossom", rng,
             squash=(1.0, 0.35, 1.0), sub=0, rough=0.08)
    blob(cc + n * r * 0.25, r * 0.28, "Ochre", rng, sub=0, rough=0.05)


# --------------------------------------------------------------------------
# Tables and seating
# --------------------------------------------------------------------------
def reading_table(rng):
    F = frame((0, 0, 0))
    F.box((0, 0.75, 0), (2.4, 0.05, 1.2), "TableX", bevel=0.014)
    F.box((0, 0.7775, 0), (2.1, 0.004, 0.92), "LeatherGreen", bevel=0.002)
    for x in (-1.06, 1.06):
        F.box((x, 0.777, 0), (0.006, 0.003, 0.92), "OldBrass")
    for z in (-0.47, 0.47):
        F.box((0, 0.777, z), (2.12, 0.003, 0.006), "OldBrass")
    # apron + a drawer front on the south side
    for z in (-0.5, 0.5):
        F.box((0, 0.66, z), (2.12, 0.12, 0.03), "TableX", bevel=0.006)
    for x in (-1.1, 1.1):
        F.box((x, 0.66, 0), (0.03, 0.12, 0.92), "TableY", bevel=0.006)
    F.box((0, 0.66, -0.52), (0.6, 0.085, 0.012), "DarkX", bevel=0.004, front=False)
    tlathe([(0.0, 0), (0.007, 0.0), (0.007, 0.012), (0.016, 0.016), (0.014, 0.026), (0.0, 0.028)], F.p(0, 0.66, -0.526),
           -F.ez, "OldBrass", segs=10, cap=True)
    for x, z in ((1.1, 0.5), (-1.1, 0.5), (1.1, -0.5), (-1.1, -0.5)):
        turned_leg(F, x, z, 0.0, 0.725, 0.04, "TableV")
    # H stretcher
    for x in (-1.1, 1.1):
        F.box((x, 0.14, 0), (0.04, 0.05, 0.96), "TableY", bevel=0.008)
    F.box((0, 0.14, 0), (2.16, 0.045, 0.04), "TableX", bevel=0.008)


def reading_chair(rng):
    F = frame((0, 0, -1.6))
    T_ = F.sub(0, 0, 0)
    tilt = Fr(T_.o, T_.ex, T_.ey * math.cos(0.04) + T_.ez * math.sin(0.04), -T_.ey * math.sin(0.04) + T_.ez * math.cos(0.04))
    tilt.box((0, 0.4, 0.0), (0.6, 0.05, 0.58), "ChairX", bevel=0.012)
    tilt.box((0, 0.44, 0.02), (0.52, 0.04, 0.5), "Leather", bevel=0.016)
    for x in (-0.24, 0.24):
        for z in (-0.16, 0.0, 0.16):
            blob(tilt.p(x * 0.6 + rng.uniform(-0.01, 0.01), 0.461, z + 0.02), 0.008, "OldBrass", rng, sub=0, rough=0.0)
    for x in (-0.25, 0.25):
        turned_leg(F, x, 0.24, 0.0, 0.38, 0.026, "ChairV", segs=8)
        # back legs continue up into the back posts, raked back
        a, b = F.p(x, 0.0, -0.26), F.p(x, 0.38, -0.25)
        tube3(a, b, 0.024, "ChairV", segs=8)
        a2, b2 = F.p(x, 0.38, -0.25), F.p(x, 1.28, -0.33)
        tube3(a2, b2, 0.022, "ChairV", segs=8)
        blob(F.p(x, 1.3, -0.333), 0.026, "ChairV", rng, sub=1, rough=0.0)
    # curved top rail and splats
    rows_a, rows_b = [], []
    for j in range(7):
        x = -0.25 + 0.5 * j / 6
        z = -0.33 - 0.03 * math.cos((x / 0.25) * math.pi / 2)
        rows_a.append(F.p(x, 1.14, z))
        rows_b.append(F.p(x, 1.24, z))
    grid(rows_a, rows_b, "ChairX", F.ez, smooth=True)
    grid([p_ + F.ez * -0.03 for p_ in rows_a], [p_ + F.ez * -0.03 for p_ in rows_b], "ChairX", -F.ez, smooth=True)
    for x in (-0.12, -0.04, 0.04, 0.12):
        F.box((x, 0.8, -0.3 - 0.02 * (1 - abs(x) / 0.25)), (0.03, 0.66, 0.018), "ChairV", bevel=0.006)
    F.box((0, 0.5, -0.27), (0.5, 0.05, 0.03), "ChairX", bevel=0.008)
    for z in (-0.25, 0.24):
        F.box((0, 0.12, z), (0.5, 0.025, 0.025), "ChairX", bevel=0.006)


def side_table(rng):
    F = frame((-1.8, 0, 0), (0, math.pi / 2, 0))
    F.box((0, 0.75, 0), (2.0, 0.04, 1.2), wood(F), bevel=0.012)
    F.box((0, 0.705, 0.0), (1.84, 0.05, 1.04), wood(F), bevel=0.005)
    for x, z in ((0.92, 0.52), (-0.92, 0.52), (0.92, -0.52), (-0.92, -0.52)):
        F.box((x, 0.36, z), (0.06, 0.72, 0.06), "TableV", bevel=0.008)
        F.box((x, 0.02, z), (0.075, 0.04, 0.075), "TableV", bevel=0.008)
    F.box((0, 0.18, 0), (1.9, 0.022, 1.1), wood(F), bevel=0.006)
    for x in (-0.6, 0.0, 0.6):
        F.box((x, 0.18, 0), (0.02, 0.026, 1.12), wood(F, along="z"), bevel=0.004)
    # a few books on the lower shelf
    for i, x in enumerate((-0.7, -0.45, 0.35)):
        book_box(F, (x, 0.22 + 0.0, 0.1 * (i - 1)), (0.24, 0.05, 0.18), f"Bk{(i * 3) % 8}", rng, ry=0.2 * i)
    book_box(F, (-0.7, 0.27, 0.0), (0.22, 0.045, 0.16), "Bk4", rng, ry=-0.15)
    # vase with apricot stems
    vf = F.sub(-0.85, 0.77, -0.35)
    lat(vf, [(0.0, 0), (0.04, 0.0), (0.05, 0.03), (0.046, 0.075), (0.032, 0.1), (0.036, 0.12), (0.0, 0.12)],
        (0, 0, 0), "CeramicBlue", segs=14)
    for k in range(5):
        a = k * 1.3
        tip = vf.p(math.cos(a) * 0.09, 0.12 + 0.16 + 0.05 * (k % 2), math.sin(a) * 0.09)
        tube3(vf.p(0, 0.1, 0), tip, 0.004, "Twig", segs=5)
        blossom(tip, 0.022, rng, deep=k % 2 == 0)


def wing_chair(rng):
    s = 0.78
    F = frame((6, 0, -6.5), (0, -0.7, 0))
    S = lambda x, y, z: (x * s, y * s, z * s)  # noqa: E731
    for x, z in ((0.28, 0.25), (-0.28, 0.25), (0.28, -0.25), (-0.28, -0.25)):
        # cabriole-ish legs
        lat(F, [(0.018 * s, 0), (0.03 * s, 0.02 * s), (0.022 * s, 0.12 * s), (0.03 * s, 0.26 * s), (0.034 * s, 0.36 * s)],
            S(x, 0, z), "DarkV", segs=8)
    F.box(S(0, 0.42, 0), (0.78 * s, 0.14 * s, 0.66 * s), "WingFab", bevel=0.03 * s)
    F.box(S(0, 0.53, 0.04), (0.6 * s, 0.1 * s, 0.56 * s), "WingFab", bevel=0.04 * s)
    for x in (-0.12, 0.12):
        blob(F.p(*S(x, 0.585, 0.02)), 0.006, "OldBrass", rng, sub=0, rough=0.0)
    # back with a soft curve, wings, rolled arms
    rows = []
    for j in range(5):
        y = 0.5 + 0.55 * j / 4
        row = []
        for i in range(7):
            x = -0.36 + 0.72 * i / 6
            z = -0.28 - 0.04 * (x / 0.36) ** 2
            row.append(F.p(*S(x, y, z)))
        rows.append(row)
    for j in range(4):
        grid(rows[j], rows[j + 1], "WingFab", F.ez, smooth=True)
    F.box(S(0, 0.78, -0.33), (0.74 * s, 0.6 * s, 0.08 * s), "WingFab", bevel=0.03 * s)
    lat(F, [(0.0, 0), (0.05 * s, 0), (0.05 * s, 0.74 * s), (0.0, 0.74 * s)], S(-0.37, 1.06, -0.33), "WingFab", axis="x", segs=10)
    for sg in (-1, 1):
        F.box(S(sg * 0.38, 0.62, 0.02), (0.1 * s, 0.32 * s, 0.6 * s), "WingFab", bevel=0.035 * s)
        lat(F, [(0.0, 0), (0.06 * s, 0), (0.06 * s, 0.6 * s), (0.0, 0.6 * s)], S(sg * 0.38, 0.79, -0.28), "WingFab",
            axis="z", segs=10)
        F.box(S(sg * 0.38, 0.98, -0.18), (0.08 * s, 0.4 * s, 0.26 * s), "WingFab", bevel=0.04 * s)
    # draped throw
    th = F.sub(*S(0.18, 0.6, 0.08))
    rows_a, rows_b = [], []
    for i in range(6):
        x = -0.25 + 0.5 * i / 5
        rows_a.append(th.p(x * s, 0.02 * math.sin(i * 1.7), -0.2 * s))
        rows_b.append(th.p(x * s, 0.015 * math.cos(i * 1.3), 0.18 * s))
    grid(rows_a, rows_b, "ThrowLight", F.ey, smooth=True)
    hang = [p_ + F.ey * -0.22 * s + F.ez * 0.03 for p_ in rows_b]
    grid(rows_b, hang, "ThrowLight", F.ez, smooth=True)


def daybed(rng):
    F = frame((-5.5, 0, 6.5), (0, 0.4, 0))
    F.box((0, 0.13, 0), (1.8, 0.16, 0.7), "DarkX", bevel=0.02)
    for x, z in ((0.8, 0.3), (-0.8, 0.3), (0.8, -0.3), (-0.8, -0.3)):
        lat(F, [(0.025, 0), (0.035, 0.02), (0.03, 0.05), (0.042, 0.07), (0.04, 0.06), (0.0, 0.06)], (x, 0, z), "DarkV", segs=10)
    # tufted mattress
    F.box((0, 0.27, 0.01), (1.74, 0.13, 0.64), "Daybed", bevel=0.04)
    for i in range(6):
        for j in range(2):
            blob(F.p(-0.72 + i * 0.29, 0.336, -0.12 + j * 0.26), 0.009, "DaybedBack", rng, sub=0, rough=0.0)
    # back panel with a carved rail
    F.box((0, 0.55, -0.31), (1.72, 0.42, 0.08), "DaybedBack", bevel=0.035)
    F.box((0, 0.79, -0.32), (1.82, 0.05, 0.1), "DarkX", bevel=0.015)
    # scroll arms
    for sg, hgt in ((-1, 0.6), (1, 0.46)):
        F.box((sg * 0.87, hgt / 2 + 0.06, 0), (0.08, hgt, 0.68), "DarkY", bevel=0.02)
        lat(F, [(0.0, 0), (0.07, 0), (0.07, 0.7), (0.0, 0.7)], (sg * 0.86, hgt + 0.06, -0.35), "Daybed", axis="z", segs=12)
    # bolsters and a throw
    lat(F, [(0.0, 0), (0.07, 0.0), (0.075, 0.03), (0.075, 0.33), (0.07, 0.36), (0.0, 0.36)], (-0.75, 0.41, -0.18),
        "Ochre", axis="z", segs=12)
    blob(F.p(0.5, 0.41, 0.0), 0.16, "Dusty", rng, squash=(1.3, 0.55, 1.0), sub=2, rough=0.05)
    th = F.sub(0.35, 0.345, 0.0)
    rows_a, rows_b = [], []
    for i in range(7):
        x = -0.3 + 0.6 * i / 6
        rows_a.append(th.p(x, 0.01 * math.sin(i * 2.1), -0.25))
        rows_b.append(th.p(x, 0.012 * math.cos(i * 1.6), 0.33))
    grid(rows_a, rows_b, "Throw", F.ey, smooth=True)
    grid(rows_b, [p_ + F.ey * -0.2 + F.ez * 0.04 for p_ in rows_b], "Throw", F.ez, smooth=True)
    book_box(F, (-0.2, 0.36, 0.12), (0.22, 0.04, 0.16), "Bk2", rng, ry=0.5)


def floor_cushion(rng):
    F = frame((5.6, 0, -3.7), (0, 0.6, 0))
    blob(F.p(0, 0.08, 0), 0.25, "Cushion", rng, squash=(1.0, 0.36, 0.9), sub=2, rough=0.04)
    blob(F.p(0, 0.165, 0), 0.012, "Thread", rng, sub=0, rough=0.0)
    blob(F.p(0.05, 0.2, -0.05), 0.15, "Ochre", rng, squash=(1.0, 0.4, 0.85), sub=2, rough=0.05)
    for k in range(4):
        a = k * math.pi / 2 + 0.78
        blob(F.p(math.cos(a) * 0.23, 0.1, math.sin(a) * 0.2), 0.018, "Thread", rng, sub=0, rough=0.1)


# --------------------------------------------------------------------------
# Library furniture
# --------------------------------------------------------------------------
def lectern(rng):
    F = frame((5.5, 0, 5), (0, -0.4, 0))
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        foot = F.hinge(0, 0, 0, -a)
        foot.box((0.15, 0.035, 0), (0.3, 0.07, 0.07), wood(foot), bevel=0.014)
        blob(foot.p(0.29, 0.02, 0), 0.03, "TableV", rng, squash=(1, 0.6, 1), sub=1, rough=0.0)
    lat(F, [(0.06, 0.07), (0.05, 0.12), (0.035, 0.2), (0.03, 0.6), (0.045, 0.75), (0.03, 0.9), (0.028, 1.2),
            (0.05, 1.26), (0.05, 1.3)], (0, 0, 0), "TableV", segs=10)
    desk = Fr(F.p(0, 1.36, 0), F.ex, F.ey * math.cos(0.3) + F.ez * math.sin(0.3), -F.ey * math.sin(0.3) + F.ez * math.cos(0.3))
    desk.box((0, 0, 0), (0.5, 0.03, 0.42), wood(F), bevel=0.01)
    desk.box((0, 0.03, 0.21), (0.5, 0.05, 0.025), wood(F), bevel=0.008)
    # open book with curled pages
    for sg in (-1, 1):
        ra, rb = [], []
        for i in range(6):
            t = i / 5
            x = sg * (0.005 + 0.17 * t)
            y = 0.035 + 0.025 * math.sin(t * math.pi * 0.9)
            ra.append(desk.p(x, y, -0.15))
            rb.append(desk.p(x, y, 0.15))
        grid(ra, rb, "Paper", desk.ey, smooth=True)
        desk.box((sg * 0.09, 0.03, 0), (0.18, 0.012, 0.32), "Bk0")
    desk.box((0, 0.034, 0), (0.016, 0.014, 0.31), "Bk0")


def ladder(F, rails_h, rungs, rng, m="DarkV"):
    for x in (-0.18, 0.18):
        F.box((x, rails_h / 2, 0), (0.05, rails_h, 0.07), m, bevel=0.012)
    for y in rungs:
        rod(F, (-0.18, y, 0), (0.18, y, 0), 0.016, m, segs=8)


def leaning_ladder(rng):
    F = frame((-3, 0, 7.4), (0, 0.4, -0.18))
    ladder(F, 2.0, [0.3, 0.7, 1.1, 1.5, 1.85], rng)
    for x in (-0.18, 0.18):
        F.box((x, 0.012, 0), (0.06, 0.024, 0.08), "Rubber", bevel=0.006)


def wheeled_ladder(rng):
    F = frame((3.5, 0, 7.5), (0, 0, -0.05))
    rod(F, (-1.75, 2.6, 0.6), (1.75, 2.6, 0.6), 0.016, "OldBrass", segs=10)
    for x in (-1.6, 0.0, 1.6):
        F.box((x, 2.6, 0.66), (0.04, 0.06, 0.1), "OldBrass", bevel=0.008)
    ladder(F, 2.1, [0.3, 0.7, 1.1, 1.5, 1.9], rng)
    for x in (-0.18, 0.18):
        F.box((x, 2.1, 0.3), (0.035, 0.035, 0.6), "OldBrass", bevel=0.006)
        ring(F, (x, 2.6, 0.6), "x", 0.032, 0.008, "OldBrass", seg=16, seg2=5)
        lat(F, [(0.0, -0.012), (0.032, -0.012), (0.032, 0.012), (0.0, 0.012)], (x, 0.034, 0), "Rubber", axis="x", segs=12)
        F.box((x, 0.06, 0), (0.07, 0.03, 0.05), "OldBrass", bevel=0.006)


def steps_stool(rng):
    F = frame((3, 0, 6.5), (0, 0.3, 0))
    for sg in (-1, 1):
        poly([F.p(sg * 0.25, 0, 0.2), F.p(sg * 0.25, 0, -0.2), F.p(sg * 0.25, 0.36, -0.2), F.p(sg * 0.25, 0.36, -0.12),
              F.p(sg * 0.25, 0.24, -0.12), F.p(sg * 0.25, 0.24, -0.04), F.p(sg * 0.25, 0.12, -0.04),
              F.p(sg * 0.25, 0.12, 0.2)][::1], "TableY", want=F.ex * sg)
    for y, z0, z1 in ((0.12, -0.04, 0.2), (0.24, -0.12, -0.04), (0.36, -0.2, -0.12)):
        F.box((0, y - 0.015, (z0 + z1) / 2 + 0.01), (0.52, 0.03, z1 - z0 + 0.02), wood(F), bevel=0.008)
        F.box((0, y + 0.004, (z0 + z1) / 2 + 0.01), (0.42, 0.008, z1 - z0 - 0.02), "Cushion", bevel=0.003)
    for y, z in ((0.06, 0.2), (0.18, -0.04), (0.3, -0.12)):
        F.box((0, y, z - 0.005), (0.5, 0.12, 0.012), wood(F), bevel=0.003)


def card_catalog(rng):
    F = frame((-5.5, 0, -6), (0, 0.3, 0))
    F.box((0, 0.6, -0.02), (1.1, 1.2, 0.56), wood(F), bevel=0.01)
    F.box((0, 0.6, 0.27), (1.04, 1.12, 0.02), "Void", front=True)
    for x in (-0.54, 0.54):
        F.box((x, 0.6, 0.28), (0.04, 1.2, 0.04), "DarkV", bevel=0.008)
    F.box((0, 0.025, 0.02), (1.14, 0.05, 0.62), wood(F), bevel=0.01)
    F.box((0, 1.21, 0.0), (1.18, 0.035, 0.66), wood(F), bevel=0.012)
    F.box((0, 1.185, 0.31), (1.14, 0.03, 0.03), wood(F), bevel=0.008)
    open_ = {4: 0.14, 7: 0.08, 10: 0.22}
    for i in range(12):
        col, row = i % 3, i // 3
        x, y = -0.36 + col * 0.36, 0.15 + row * 0.3
        po = open_.get(i, 0.0)
        D = F.sub(x, y, 0.3 + po)
        D.box((0, 0, 0), (0.32, 0.26, 0.03), "Drawer", bevel=0.008)
        D.box((0, 0, 0.016), (0.27, 0.21, 0.006), "Drawer", bevel=0.004, front=True)
        D.box((0, 0.075, 0.022), (0.11, 0.045, 0.004), "OldBrass", bevel=0.0015, front=True)
        D.box((0, 0.075, 0.025), (0.09, 0.03, 0.002), "Card", front=True)
        lat(D, [(0.0, 0.0), (0.012, 0.0), (0.012, 0.02), (0.022, 0.03), (0.0, 0.03)], (0, -0.03, 0.019), "OldBrass", axis="z", segs=10)
        if po > 0.05:
            for sg in (-1, 1):
                D.box((sg * 0.145, -0.01, -po / 2 - 0.01), (0.012, 0.2, po), "DrawerIn")
            D.box((0, -0.11, -po / 2 - 0.01), (0.3, 0.012, po), "DrawerIn")
            n = int(po * 60)
            for k in range(n):
                tilt = rng.uniform(-0.12, 0.05)
                cf = D.sub(0, -0.03 + rng.uniform(-0.003, 0.003), -0.02 - k * (po - 0.02) / max(1, n))
                cf2 = Fr(cf.o, cf.ex, cf.ey * math.cos(tilt) + cf.ez * math.sin(tilt), -cf.ey * math.sin(tilt) + cf.ez * math.cos(tilt))
                cf2.box((0, 0, 0), (0.25, 0.15 + rng.uniform(-0.01, 0.01), 0.0025), "Card" if k % 7 else "PaperOld")
            D.box((0, 0.06, -0.035), (0.2, 0.035, 0.003), "Paper")


def typewriter(rng):
    F = frame((-5.5, 1.23, -6), (0, 0.5, 0))
    F.box((0, 0.06, 0.02), (0.44, 0.12, 0.36), "TypeBlack", bevel=0.03)
    poly([F.p(-0.21, 0.11, 0.2), F.p(0.21, 0.11, 0.2), F.p(0.21, 0.16, -0.06), F.p(-0.21, 0.16, -0.06)], "TypeBlack",
         want=F.ey + F.ez)
    F.box((0, 0.17, -0.1), (0.36, 0.08, 0.12), "TypeBlack", bevel=0.025)
    lat(F, [(0.0, 0), (0.04, 0), (0.04, 0.46), (0.0, 0.46)], (-0.23, 0.24, -0.08), "Rubber", axis="x", segs=14)
    for x in (-0.25, 0.25):
        lat(F, [(0.0, 0), (0.03, 0), (0.03, 0.02), (0.0, 0.02)], (x - 0.01, 0.24, -0.08), "OldBrass", axis="x", segs=12)
    rod(F, (-0.26, 0.26, -0.06), (-0.33, 0.33, -0.02), 0.006, "OldBrass")
    blob(F.p(-0.335, 0.335, -0.02), 0.014, "OldBrass", rng, sub=1, rough=0.0)
    # paper rising from the platen, slightly curled
    ra, rb = [], []
    for j in range(5):
        t = j / 4
        ra.append(F.p(-0.11, 0.27 + t * 0.26, -0.11 - 0.03 * t * t))
        rb.append(F.p(0.11, 0.27 + t * 0.26, -0.11 - 0.03 * t * t))
    va, vb = grid(ra, rb, "Paper", F.ez, smooth=True)
    for row in range(4):
        for col in range(7 + row % 2):
            x = -0.18 + col * 0.052 + (row % 2) * 0.012
            z = 0.17 - row * 0.045
            y = 0.115 + row * 0.012
            rod(F, (x, y - 0.03, z), (x, y, z), 0.004, "Iron", segs=5)
            lat(F, [(0.0, 0), (0.017, 0), (0.018, 0.006), (0.0, 0.008)], (x, y, z), "KeyCap", segs=10)
            ring(F, (x, y + 0.004, z), "y", 0.018, 0.0025, "OldBrass", seg=10, seg2=4)
    F.box((0, 0.105, 0.21), (0.26, 0.016, 0.03), "KeyCap", bevel=0.006)


def globe(rng):
    F = frame((-5.5, 0, -3))
    for k in range(3):
        a = k * math.tau / 3
        tube3(F.p(math.cos(a) * 0.24, 0.0, math.sin(a) * 0.24), F.p(math.cos(a) * 0.06, 0.5, math.sin(a) * 0.06), 0.02,
              "TableV", segs=8)
        blob(F.p(math.cos(a) * 0.245, 0.015, math.sin(a) * 0.245), 0.03, "TableV", rng, squash=(1, 0.6, 1), sub=1, rough=0.0)
    ring(F, (0, 0.2, 0), "y", 0.15, 0.012, "TableV", seg=20)
    lat(F, [(0.0, 0.48), (0.08, 0.48), (0.1, 0.52), (0.07, 0.56), (0.03, 0.6), (0.02, 0.62), (0.0, 0.62)], (0, 0, 0),
        "TableV", segs=12, cap=False)
    # horizon ring on four short posts, meridian ring, globe with continents
    ring(F, (0, 0.85, 0), "y", 0.26, 0.012, "TableV", seg=32)
    for k in range(4):
        a = k * math.pi / 2 + 0.4
        tube3(F.p(math.cos(a) * 0.08, 0.58, math.sin(a) * 0.08), F.p(math.cos(a) * 0.26, 0.85, math.sin(a) * 0.26),
              0.008, "TableV", segs=6)
    ring(F, (0, 0.85, 0), F.ez, 0.235, 0.006, "OldBrass", seg=32, seg2=5)
    c = B(F.p(0, 0.85, 0))
    res = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=0.22, matrix=Matrix.Translation(c))
    for f in {f for v in res["verts"] for f in v.link_faces}:
        p_ = (f.calc_center_median() - c) / 0.22
        n_ = noise.noise(p_ * 1.6 + Vector((3.1, 1.7, 0.4))) + 0.5 * noise.noise(p_ * 3.4)
        f.material_index = M("GlobeLand" if n_ > 0.18 else "GlobeSea")
        f.smooth = True


def tea_cart(rng):
    F = frame((-3.5, 0, -1), (0, -0.3, 0))
    for x, z in ((0.3, 0.25), (-0.3, 0.25), (0.3, -0.25), (-0.3, -0.25)):
        wf = F.sub(x + (0.03 if x > 0 else -0.03), 0.06, z)
        ring(wf, (0, 0, 0), "x", 0.055, 0.008, "Iron", seg=18, seg2=5)
        for k in range(6):
            a = k * math.pi / 3
            rod(wf, (0, 0, 0), (0, math.sin(a) * 0.05, math.cos(a) * 0.05), 0.003, "Iron", segs=4)
        lat(wf, [(0.0, -0.012), (0.012, -0.012), (0.012, 0.012), (0.0, 0.012)], (0, 0, 0), "OldBrass", axis="x", segs=8)
    for y in (0.2, 0.8):
        F.box((0, y, 0), (0.7, 0.03, 0.55), wood(F), bevel=0.008)
        for sg in (-1, 1):
            F.box((0, y + 0.035, sg * 0.27), (0.68, 0.04, 0.012), wood(F), bevel=0.004)
            F.box((sg * 0.34, y + 0.035, 0), (0.012, 0.04, 0.52), wood(F, along="z"), bevel=0.004)
    for x, z in ((0.32, 0.25), (-0.32, 0.25), (0.32, -0.25), (-0.32, -0.25)):
        lat(F, [(0.016, 0.06), (0.022, 0.1), (0.014, 0.2), (0.022, 0.5), (0.014, 0.8), (0.02, 0.86), (0.0, 0.9)],
            (x, 0, z), "TableV", segs=8)
    rod(F, (-0.33, 0.95, 0.28), (0.33, 0.95, 0.28), 0.013, "TableX")
    for x in (-0.33, 0.33):
        rod(F, (x, 0.86, 0.26), (x, 0.95, 0.28), 0.01, "TableV")
    for i, dx in enumerate((-0.2, -0.1, 0.0)):
        bf = F.sub(dx, 0.815 + 0.08, 0)
        bf.box((0, 0, 0), (0.07 + 0.01 * i, 0.16, 0.2), f"Bk{i}", bevel=0.004)
        bf.box((0.0, 0.0, 0.004), (0.065 + 0.01 * i, 0.15, 0.2), "Paper")
    # teapot
    tf = F.sub(0.2, 0.815, 0.12)
    lat(tf, [(0.0, 0), (0.045, 0), (0.06, 0.03), (0.062, 0.05), (0.05, 0.08), (0.025, 0.09), (0.028, 0.1), (0.0, 0.11)],
        (0, 0, 0), "Ceramic", segs=16)
    tube3(tf.p(0.05, 0.035, 0), tf.p(0.1, 0.085, 0), 0.008, "Ceramic", segs=6)
    ring(tf, (-0.06, 0.05, 0), "z", 0.028, 0.006, "Ceramic", seg=14, seg2=5)
    blob(tf.p(0, 0.112, 0), 0.01, "Ceramic", rng, sub=1, rough=0.0)
    for i, (dx, dz) in enumerate(((-0.15, -0.1), (0.1, 0.05))):
        book_box(F, (dx, 0.24, dz), (0.18, 0.05, 0.14), f"Bk{4 + i}", rng, ry=0.2)


def scroll_bucket(rng):
    F = frame((1.7, 0, -0.7))
    n = 14
    for k in range(n):
        a = k * math.tau / n
        sf = F.hinge(0, 0, 0, -a)
        sf2 = Fr(sf.p(0, 0, 0.17), sf.ex, sf.ey * math.cos(0.05) - sf.ez * math.sin(0.05), sf.ez * math.cos(0.05) + sf.ey * math.sin(0.05))
        sf2.box((0, 0.2, 0), (2 * math.pi * 0.17 / n - 0.003, 0.4, 0.022), "TableV", bevel=0.004)
    lat(F, [(0.0, 0.02), (0.16, 0.02), (0.16, 0.04), (0.0, 0.04)], (0, 0, 0), "TableX", segs=16)
    for y, r in ((0.08, 0.168), (0.33, 0.185)):
        lat(F, [(r, y - 0.012), (r + 0.006, y - 0.008), (r + 0.006, y + 0.008), (r, y + 0.012)], (0, 0, 0), "Iron", segs=20, cap=False)
    for s in ({"x": -0.08, "z": 0.04, "h": 0.55, "t": 0.1}, {"x": 0.05, "z": -0.06, "h": 0.6, "t": -0.08},
              {"x": 0.08, "z": 0.08, "h": 0.5, "t": 0.12}, {"x": -0.05, "z": -0.08, "h": 0.45, "t": -0.1}):
        top = F.p(s["x"] + math.sin(s["t"]) * s["h"] * 0.5, 0.05 + s["h"], s["z"] + math.sin(s["t"] * 0.5) * s["h"] * 0.4)
        bot = F.p(s["x"], 0.05, s["z"])
        ax = (top - bot).normalized()
        tlathe([(0.0, 0), (0.026, 0.0), (0.028, 0.02), (0.028, s["h"] - 0.02), (0.026, s["h"]), (0.0, s["h"])], bot, ax,
               "PaperOld", segs=10, cap=True)
        tlathe([(0.0, 0), (0.012, 0), (0.016, 0.02), (0.0, 0.035)], top, ax, "DarkV", segs=8, cap=True)
        c = bot + ax * s["h"] * 0.6
        torus(bm, B(c), R(ax), 0.029, 0.003, M("Ribbon"), seg=12, seg2=4)


def plant_pot(rng):
    F = frame((3.5, 0, 4))
    lat(F, [(0.0, 0), (0.11, 0.0), (0.12, 0.02), (0.15, 0.26), (0.17, 0.27), (0.17, 0.31), (0.155, 0.31), (0.15, 0.29),
            (0.0, 0.29)], (0, 0, 0), "Terracotta", segs=18)
    for k in range(9):
        a = k * 2.4 + rng.uniform(-0.2, 0.2)
        L_ = 0.25 + 0.15 * rng.random()
        up = 0.9 - 0.35 * (k % 3) / 2
        d = Vector((math.cos(a), 0, math.sin(a)))
        base = F.p(d.x * 0.03, 0.29, d.z * 0.03)
        tip = F.p(d.x * L_ * (1 - up * 0.5), 0.29 + L_ * up, d.z * L_ * (1 - up * 0.5))
        tube3(base, tip, 0.006, "LeafDark", segs=5)
        # broad leaf at the tip, drooping outwards
        lf = Fr(tip, (F.ex * d.x + F.ez * d.z).normalized(), F.ey, (F.ez * d.x - F.ex * d.z).normalized())
        rows_a, rows_b = [], []
        for j in range(5):
            t = j / 4
            w = 0.06 * math.sin(t * math.pi) + 0.004
            x = 0.16 * t
            y = 0.03 * math.sin(t * math.pi) - 0.05 * t * t
            rows_a.append(lf.p(x, y, -w))
            rows_b.append(lf.p(x, y + 0.012 * math.sin(t * math.pi), w))
        grid(rows_a, rows_b, "Leaf" if k % 2 else "LeafDark", F.ey, smooth=True)


def vase_branches(rng):
    F = frame((-2, 0, -2.5))
    lat(F, [(0.0, 0), (0.09, 0.0), (0.12, 0.06), (0.12, 0.16), (0.09, 0.27), (0.06, 0.31), (0.07, 0.34), (0.06, 0.345),
            (0.0, 0.345)], (0, 0, 0), "Ceramic", segs=18)
    for y in (0.12, 0.2):
        lat(F, [(0.121, y - 0.006), (0.123, y), (0.121, y + 0.006)], (0, 0, 0), "CeramicBlue", segs=18, cap=False)
    for (rx, ry, rz, L_) in ((0.4, 0, 0.2, 0.5), (-0.3, 0, -0.4, 0.45), (0.1, 0.5, 0.5, 0.55), (-0.2, -0.5, -0.3, 0.4)):
        bf = frame(tuple(F.p(0, 0.34, 0)), (rx, ry, rz))
        pts = [bf.p(0.02 * math.sin(t * 5), L_ * t, 0.015 * math.cos(t * 4)) for t in (0, 0.35, 0.7, 1.0)]
        for a, b in zip(pts, pts[1:]):
            tube3(a, b, 0.008, "Twig", segs=5)
        for t, r in ((1.0, 0.028), (0.75, 0.022), (0.55, 0.018)):
            blossom(bf.p(0.03 * (t - 0.6), L_ * t, 0.02), r, rng, deep=t < 0.9)


# --------------------------------------------------------------------------
# Lamps and small things
# --------------------------------------------------------------------------
def floor_lamp(pos, rng, big=True):
    F = frame(pos)
    r0 = 0.2 if big else 0.18
    lat(F, [(0.0, 0), (r0, 0), (r0 + 0.01, 0.02), (r0 * 0.7, 0.05), (0.05, 0.07), (0.03, 0.1), (0.0, 0.1)], (0, 0, 0),
        "Iron", segs=16)
    lat(F, [(0.02, 0.1), (0.018, 1.0), (0.03, 1.03), (0.018, 1.06), (0.016, 1.68), (0.0, 1.7)], (0, 0, 0), "Iron", segs=8)
    for x in (-1, 1):
        rod(F, (0, 1.66, 0), (x * 0.1, 1.86, 0), 0.004, "OldBrass", segs=4)
    blob(F.p(0, 1.9, 0), 0.016, "OldBrass", rng, sub=1, rough=0.0)
    # pleated shade, open top and bottom
    rt, rb, h = (0.18, 0.26, 0.2) if big else (0.16, 0.22, 0.18)
    n = 28
    top, bot = [], []
    for i in range(n):
        a = i * math.tau / n
        k = 1.0 + (0.035 if i % 2 else -0.0)
        top.append(F.p(math.cos(a) * rt * k, 1.78 + h / 2, math.sin(a) * rt * k))
        bot.append(F.p(math.cos(a) * rb * k, 1.78 - h / 2, math.sin(a) * rb * k))
    vt = [bm.verts.new(B(p_)) for p_ in top]
    vb = [bm.verts.new(B(p_)) for p_ in bot]
    for i in range(n):
        j = (i + 1) % n
        f = face(bm, [vb[i], vb[j], vt[j], vt[i]], M("Shade"), False)
        mid = (top[i] + bot[j]) / 2 - F.p(0, 1.78, 0)
        if f.normal.dot(R(Vector((mid.x, 0, mid.z)))) < 0:
            f.normal_flip()
    for ring_pts, yy in ((top, 1.78 + h / 2), (bot, 1.78 - h / 2)):
        ring(F, (0, yy, 0), "y", (rt if ring_pts is top else rb) * 1.02, 0.004, "OldBrass", seg=28, seg2=4)


def sconce(pos, facing, rng):
    F = frame(pos, (0, facing, 0))
    F.box((0, 0, -0.01), (0.14, 0.26, 0.02), "OldBrass", bevel=0.008)
    lat(F, [(0.0, 0), (0.05, 0), (0.05, 0.012), (0.0, 0.016)], (0, 0, -0.0), "OldBrass", axis="z", segs=14)
    rod(F, (0, -0.05, 0.01), (0, -0.08, 0.11), 0.008, "OldBrass")
    lat(F, [(0.0, -0.12), (0.02, -0.12), (0.055, -0.09), (0.06, -0.075), (0.05, -0.07), (0.0, -0.07)], (0, 0, 0.12),
        "OldBrass", segs=14)
    blob(F.p(0, 0.15, 0.0), 0.02, "OldBrass", rng, sub=1, rough=0.0)


def banker_lamp(rng):
    F = frame((0.85, 0.78, 0.3))
    lat(F, [(0.0, 0), (0.09, 0), (0.09, 0.012), (0.075, 0.025), (0.02, 0.03), (0.0, 0.03)], (0, 0, 0), "OldBrass", segs=16)
    lat(F, [(0.012, 0.03), (0.015, 0.06), (0.01, 0.17), (0.0, 0.19)], (0, 0, 0), "OldBrass", segs=8)
    rod(F, (0, 0.18, 0), (0, 0.2, 0.06), 0.007, "OldBrass")
    sh = Fr(F.p(0, 0.21, 0.1), F.ex, F.ey * math.cos(0.39) + F.ez * math.sin(0.39), -F.ey * math.sin(0.39) + F.ez * math.cos(0.39))
    rows_a, rows_b = [], []
    for j in range(7):
        a = math.pi * j / 6
        rows_a.append(sh.p(-0.11, math.sin(a) * 0.045, -math.cos(a) * 0.075))
        rows_b.append(sh.p(0.11, math.sin(a) * 0.045, -math.cos(a) * 0.075))
    grid(rows_a, rows_b, "GreenGlass", sh.ey, smooth=True)
    for x in (-0.11, 0.11):
        pts = [bm.verts.new(B(sh.p(x, math.sin(math.pi * j / 6) * 0.045, -math.cos(math.pi * j / 6) * 0.075)))
               for j in range(7)]
        f = face(bm, pts, M("OldBrass"))
        if f.normal.dot(R(sh.ex * x)) < 0:
            f.normal_flip()
    rod(F, (0.06, 0.13, 0.1), (0.06, 0.18, 0.1), 0.0025, "OldBrass", segs=4)
    blob(F.p(0.06, 0.125, 0.1), 0.006, "OldBrass", rng, sub=0, rough=0.0)


def desk_things(rng):
    # tea cup on its saucer
    F = frame((0.85, 0.78, -0.4))
    lat(F, [(0.0, 0), (0.06, 0.0), (0.08, 0.008), (0.078, 0.012), (0.055, 0.006), (0.0, 0.006)], (0, 0, 0), "Ceramic", segs=18)
    lat(F, [(0.0, 0.01), (0.03, 0.012), (0.042, 0.03), (0.047, 0.075), (0.043, 0.077), (0.04, 0.035), (0.0, 0.07)],
        (0, 0, 0), "Ceramic", segs=16)
    lat(F, [(0.0, 0.069), (0.04, 0.069), (0.0, 0.07)], (0, 0, 0), "Tea", segs=14)
    ring(F, (0.054, 0.045, 0), "z", 0.018, 0.005, "Ceramic", seg=12, seg2=5)
    # letters, tied with a seal
    F = frame((1.0, 0.78, -0.35), (0, 0.4, 0))
    for i, (m, t) in enumerate((("Paper", 0.0), ("PaperOld", 0.04), ("Paper", -0.06), ("PaperOld", 0.03))):
        lf = F.hinge(0, 0.003 + i * 0.006, 0, t)
        lf.box((0, 0, 0), (0.18, 0.005, 0.13), m)
        if i == 3:
            lf.box((0, 0.003, -0.02), (0.18, 0.001, 0.003), "Ink")
    lat(F, [(0.0, 0.026), (0.014, 0.026), (0.016, 0.03), (0.012, 0.034), (0.0, 0.034)], (0.05, 0, 0.02), "Seal", segs=12)
    # inkwell and quill
    F = frame((0.6, 0.78, 0.32))
    lat(F, [(0.0, 0), (0.045, 0), (0.048, 0.02), (0.042, 0.05), (0.022, 0.06), (0.024, 0.075), (0.0, 0.075)], (0, 0, 0),
        "Ink", segs=14)
    q0, q1 = F.p(0.0, 0.07, 0.0), F.p(0.12, 0.33, 0.0)
    tube3(q0, q1, 0.003, "Feather", segs=5)
    vane = Fr(q0, (q1 - q0).normalized(), F.ez, F.ey)
    rows_a, rows_b = [], []
    for j in range(7):
        t = 0.3 + 0.7 * j / 6
        L_ = (q1 - q0).length
        w = 0.028 * math.sin(math.pi * (t - 0.3) / 0.7) + 0.003
        rows_a.append(vane.p(L_ * t, -0.002, 0))
        rows_b.append(vane.p(L_ * t, w, 0.004 * math.sin(t * 5)))
    grid(rows_a, rows_b, "Feather", F.ez, smooth=True)
    # magnifier frame (the lens stays in code)
    F = frame((0.18, 0.84, 0.18), (math.pi / 3, 0, 0.4))
    ring(F, (0, 0, 0), "z", 0.06, 0.007, "OldBrass", seg=24, seg2=6)
    lat(F, [(0.0, -0.07), (0.009, -0.07), (0.011, -0.1), (0.012, -0.2), (0.0, -0.21)], (0, 0, 0), "DarkV", segs=8)
    # reading glasses
    F = frame((-0.35, 0.785, -0.32), (0, 0.3, 0))
    for x in (-0.045, 0.045):
        ring(F, (x, 0, 0), "y", 0.025, 0.0022, "Iron", seg=16, seg2=4)
        rod(F, (x * 1.9, 0.0, 0.0), (x * 1.9, -0.002, -0.11), 0.0018, "Iron", segs=4)
    rod(F, (-0.02, 0.004, 0), (0.02, 0.004, 0), 0.0018, "Iron", segs=4)
    # open notebook with ruled lines
    F = frame((-0.5, 0.78, 0.28), (0, 0.4, 0))
    for sg in (-1, 1):
        ra, rb = [], []
        for i in range(5):
            t = i / 4
            x = sg * (0.004 + 0.14 * t)
            y = 0.006 + 0.008 * math.sin(t * math.pi * 0.9)
            ra.append(F.p(x, y, -0.1))
            rb.append(F.p(x, y, 0.1))
        grid(ra, rb, "Paper", F.ey, smooth=True)
        F.box((sg * 0.075, 0.003, 0), (0.15, 0.006, 0.205), "Ribbon")
        for row in range(5):
            F.box((sg * 0.078, 0.0135, -0.07 + row * 0.035), (0.1, 0.0008, 0.0016), "Ink")
    F.box((0, 0.006, 0), (0.014, 0.01, 0.2), "Ribbon")
    # candle holder (the flame stays in code)
    F = frame((0.65, 0.78, -0.15))
    lat(F, [(0.0, 0), (0.07, 0), (0.072, 0.008), (0.06, 0.016), (0.02, 0.02), (0.026, 0.035), (0.0, 0.035)], (0, 0, 0),
        "OldBrass", segs=16)
    ring(F, (0.085, 0.01, 0), "z", 0.018, 0.004, "OldBrass", seg=12, seg2=4)
    lat(F, [(0.0, 0.02), (0.023, 0.02), (0.022, 0.13), (0.018, 0.137), (0.0, 0.138)], (0, 0, 0), "Wax", segs=12)
    for k in range(3):
        a = k * 2.1
        tube3(F.p(math.cos(a) * 0.022, 0.13, math.sin(a) * 0.022), F.p(math.cos(a) * 0.024, 0.09 - k * 0.012,
              math.sin(a) * 0.024), 0.004, "Wax", segs=5)
    rod(F, (0, 0.136, 0), (0, 0.15, 0), 0.0015, "Ink", segs=4)


# --------------------------------------------------------------------------
# Walls
# --------------------------------------------------------------------------
def carved_frame(F, w, h, depth, m, rng):
    for sg in (-1, 1):
        F.box((sg * (w / 2 - 0.035), 0, depth / 2), (0.07, h, depth), m, bevel=0.012, front=True)
        F.box((0, sg * (h / 2 - 0.035), depth / 2), (w, 0.07, depth), m, bevel=0.012, front=True)
        F.box((sg * (w / 2 - 0.075), 0, depth + 0.003), (0.012, h - 0.14, 0.008), "OldBrass", front=True)
        F.box((0, sg * (h / 2 - 0.075), depth + 0.003), (w - 0.14, 0.012, 0.008), "OldBrass", front=True)
    for sx in (-1, 1):
        for sy in (-1, 1):
            blob(F.p(sx * (w / 2 - 0.035), sy * (h / 2 - 0.035), depth + 0.01), 0.025, m, rng,
                 squash=(1, 1, 0.5), sub=1, rough=0.05)


def wall_map(rng):
    F = frame((8 - 0.12, 3.2, -4), (0, -math.pi / 2, 0))
    carved_frame(F, 1.6, 1.2, 0.04, "DarkV", rng)
    F.box((0, 0, 0.012), (1.46, 1.06, 0.024), "Parchment", front=True)
    # land masses as raised paper islands with ink coastlines, a compass rose
    for (cx, cy, r) in ((-0.35, 0.1, 0.22), (0.25, -0.12, 0.28), (0.45, 0.3, 0.1), (-0.5, -0.32, 0.09)):
        pts = []
        for k in range(14):
            a = k * math.tau / 14
            rr = r * (1 + 0.3 * noise.noise(Vector((math.cos(a) * 2 + cx * 5, math.sin(a) * 2 + cy * 5, r * 9))))
            pts.append(F.p(cx + math.cos(a) * rr, cy + math.sin(a) * rr * 0.8, 0.026))
        poly(pts, "MapLand", want=F.ez)
        for p_, q_ in zip(pts, pts[1:] + pts[:1]):
            tube3(p_, q_, 0.0025, "MapInk", segs=3)
    cr = F.sub(0.5, -0.33, 0.028)
    for k in range(8):
        a = k * math.pi / 4
        L_ = 0.09 if k % 2 == 0 else 0.05
        poly([cr.p(0, 0), cr.p(math.cos(a + 0.25) * 0.015, math.sin(a + 0.25) * 0.015),
              cr.p(math.cos(a) * L_, math.sin(a) * L_), cr.p(math.cos(a - 0.25) * 0.015, math.sin(a - 0.25) * 0.015)],
             "MapInk" if k % 2 == 0 else "OldBrass", want=F.ez)
    ring(cr, (0, 0, 0), "z", 0.06, 0.002, "MapInk", seg=24, seg2=3)


def art_frame(rng):
    F = frame((8 - 0.12, 2.5, 2), (0, -math.pi / 2, 0))
    carved_frame(F, 0.7, 0.9, 0.04, "OldBrass", rng)
    # a little landscape: dusk sky, sun, far and near hills, an apricot tree
    F.box((0, 0, 0.012), (0.56, 0.76, 0.024), "Sky", front=True)
    lat(F, [(0.0, 0), (0.07, 0), (0.0, 0.004)], (0.08, 0.14, 0.024), "Sun", axis="z", segs=20)
    for m, base, amp, z in (("HillFar", -0.05, 0.08, 0.026), ("Hill", -0.18, 0.1, 0.028)):
        pts = [F.p(-0.28, -0.38, z)]
        for i in range(9):
            x = -0.28 + 0.56 * i / 8
            pts.append(F.p(x, base + amp * math.sin(i * 0.9 + base * 10), z))
        pts.append(F.p(0.28, -0.38, z))
        poly(pts, m, want=F.ez)
    tube3(F.p(-0.12, -0.25, 0.03), F.p(-0.12, -0.08, 0.03), 0.008, "Twig", segs=5)
    for k in range(5):
        blob(F.p(-0.12 + 0.05 * math.cos(k * 1.3), -0.04 + 0.03 * math.sin(k * 1.7), 0.034), 0.04, "Blossom", rng,
             squash=(1, 1, 0.3), sub=1, rough=0.15)


def wall_plate(rng):
    F = frame((3, 3.5, -10 + 0.12), (0, 0, 0))
    lat(F, [(0.0, 0.0), (0.12, 0.0), (0.2, 0.012), (0.25, 0.03), (0.245, 0.034), (0.19, 0.02), (0.0, 0.016)], (0, 0, 0),
        "Ceramic", axis="z", segs=32)
    ring(F, (0, 0, 0.02), "z", 0.2, 0.006, "Seal", seg=32, seg2=4)
    for k in range(5):
        a = k * math.tau / 5
        blob(F.p(math.cos(a) * 0.06, math.sin(a) * 0.06, 0.02), 0.045, "Seal", rng, squash=(1, 1, 0.15), sub=1, rough=0.05)
    blob(F.p(0, 0, 0.022), 0.03, "Ochre", rng, squash=(1, 1, 0.2), sub=1, rough=0.0)
    F.box((0, 0.2, -0.004), (0.04, 0.12, 0.008), "Iron", front=True)


def cloth(F, w, h, folds, amp, m, nu=24, nv=10, gather=0.0):
    """Hanging cloth in frame F: top edge at y=0, hangs to -h, folds along x, slightly gathered at the hem."""
    rows = []
    for j in range(nv + 1):
        v = j / nv
        row = []
        for i in range(nu + 1):
            u = i / nu
            x = (u - 0.5) * w * (1 - gather * v * (1 - abs(u - 0.5) * 2))
            z = amp * math.sin(u * folds * math.tau) * (0.7 + 0.5 * v)
            row.append(F.p(x, -h * v, z))
        rows.append(row)
    for j in range(nv):
        grid(rows[j], rows[j + 1], m, F.ez, smooth=True)
    return rows


def tapestry(rng):
    F = frame((-2, 4.2, 10 - 0.12), (0, math.pi, 0))
    rod(F, (-0.68, 0.72, 0.03), (0.68, 0.72, 0.03), 0.025, "DarkX", segs=10)
    for x in (-0.7, 0.7):
        blob(F.p(x, 0.72, 0.03), 0.04, "OldBrass", rng, sub=1, rough=0.0)
    rows = cloth(F.sub(0, 0.7, 0.03), 1.2, 1.4, 5, 0.012, "Tapestry", nu=30, nv=8)
    # embroidered border and blossoms (raised thread), tassels on the hem
    for y in (0.62, -0.62):
        F.box((0, y, 0.05), (1.1, 0.03, 0.006), "Thread", front=True)
    for x in (-0.55, 0.55):
        F.box((x, 0, 0.05), (0.03, 1.24, 0.006), "Thread", front=True)
    for cy, r in ((0.2, 0.18), (-0.2, 0.15)):
        for k in range(5):
            a = k * math.tau / 5 + math.pi / 2
            blob(F.p(math.cos(a) * r * 0.55, cy + math.sin(a) * r * 0.55, 0.05), r * 0.42, "Blossom", rng,
                 squash=(1, 1, 0.12), sub=1, rough=0.04)
        blob(F.p(0, cy, 0.055), r * 0.2, "Thread", rng, squash=(1, 1, 0.2), sub=1, rough=0.0)
    for i in range(0, len(rows[-1]), 3):
        p_ = rows[-1][i]
        tlathe([(0.0, 0), (0.008, 0.0), (0.014, -0.05), (0.0, -0.06)], p_, -F.ey, "Thread", segs=6, cap=True)


def breach_curtain(rng):
    F = frame((-8 + 0.1, 4.5, 4.5), (0, math.pi / 2, 0))
    rod(F, (-1.25, 1.0, 0.05), (1.25, 1.0, 0.05), 0.025, "DarkX", segs=10)
    for x in (-1.25, 1.25):
        blob(F.p(x, 1.0, 0.05), 0.04, "OldBrass", rng, sub=1, rough=0.0)
    for k in range(10):
        ring(F, (-1.1 + k * 0.245, 1.0, 0.05), "x", 0.035, 0.005, "OldBrass", seg=12, seg2=4)
    cloth(F.sub(0, 0.98, 0.06), 2.2, 2.3, 7, 0.04, "Curtain", nu=42, nv=8, gather=0.12)


def telescope(rng):
    F = frame((-5.5, 1.0, 3), (0, 0.5, -0.3))
    lat(F, [(0.0, -0.27), (0.05, -0.27), (0.052, -0.25), (0.047, -0.2), (0.045, 0.05), (0.038, 0.06), (0.036, 0.2),
            (0.03, 0.21), (0.028, 0.3), (0.022, 0.31), (0.0, 0.31)], (0, 0, 0), "OldBrass", axis="x", segs=16)
    for x in (-0.25, 0.05, 0.2):
        ring(F, (x, 0, 0), "x", 0.05 if x < 0 else 0.04, 0.005, "OldBrass", seg=16, seg2=4)
    F.box((0, -0.06, 0), (0.08, 0.04, 0.06), "OldBrass", bevel=0.008)
    W_ = frame((-5.5, 1.0, 3))
    for k in range(3):
        a = k * math.tau / 3
        tube3(W_.p(0, -0.08, 0), W_.p(math.cos(a) * 0.3, -1.0, math.sin(a) * 0.3), 0.013, "TableV", segs=6)
        blob(W_.p(math.cos(a) * 0.3, -0.99, math.sin(a) * 0.3), 0.016, "OldBrass", rng, sub=0, rough=0.0)
    lat(W_, [(0.0, -0.1), (0.045, -0.1), (0.04, -0.06), (0.0, -0.06)], (0, 0, 0), "OldBrass", segs=12)


# --------------------------------------------------------------------------
rng = random.Random(4402)
def hourglass(rng):
    """Jam pasir di mahkota rak S (Hourglass di kode, pulih): tutup kayu bubut atas-bawah, tiga tiang
    bubut, pasir yang sudah turun di bola bawah dan sisanya di bola atas. Kaca dan aliran pasir tetap kode."""
    F = frame((5.0, 2.64, -8.5))
    for sgn in (-1, 1):
        prof = [(0.086, 0.0), (0.09, 0.006), (0.084, 0.012), (0.079, 0.02)]
        if sgn < 0:  # bottom cap: flare at the foot
            prof = [(r, 0.02 - y) for r, y in prof][::-1]
        lat(F, prof, (0, 0.17 if sgn > 0 else -0.19, 0), "TableX", segs=24)
    for k in range(3):
        a = k * math.tau / 3 + 0.3
        x, z = math.cos(a) * 0.068, math.sin(a) * 0.068
        lat(F, [(0.006, 0.0), (0.009, 0.02), (0.005, 0.06), (0.008, 0.17), (0.005, 0.28), (0.009, 0.32),
                (0.006, 0.34)], (x, -0.17, z), "DarkV", segs=8)
    lat(F, [(0.052, 0.0), (0.047, 0.012), (0.03, 0.03), (0.008, 0.044), (0.0, 0.047)], (0, -0.168, 0), "Sand",
        segs=18, cap=True)
    lat(F, [(0.004, 0.0), (0.028, 0.014), (0.046, 0.032), (0.052, 0.046)], (0, 0.036, 0), "Sand", segs=18, cap=True)


BUILD = [reading_table, reading_chair, side_table, wing_chair, daybed, floor_cushion, lectern, leaning_ladder,
         wheeled_ladder, steps_stool, card_catalog, typewriter, globe, tea_cart, scroll_bucket, plant_pot, vase_branches,
         banker_lamp, desk_things, wall_map, art_frame, wall_plate, tapestry, breach_curtain, telescope, hourglass]
for fn in BUILD:
    n0 = len(bm.faces)
    fn(rng)
    print("@@PIECE@@", fn.__name__, len(bm.faces) - n0, "faces")
floor_lamp((5.7, 0, -4.3), rng, big=True)
floor_lamp((-3.2, 0, 4.8), rng, big=False)
floor_lamp((3.2, 0, -3.0), rng, big=False)
for p_, facing in (((-7.85, 3.5, -5), math.pi / 2), ((-7.85, 3.5, 0), math.pi / 2), ((7.85, 3.5, -5), -math.pi / 2),
                   ((7.85, 3.5, 5), -math.pi / 2)):
    sconce(p_, facing, rng)

for name, (hexc, strength) in EMIT.items():
    if name in MIDX:
        bsdf = next(n for n in MATS[MIDX[name]].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        bsdf.inputs["Emission Color"].default_value = (*srgb_to_lin(hexc), 1)
        bsdf.inputs["Emission Strength"].default_value = strength

me = bpy.data.meshes.new("Perabot")
bm.to_mesh(me)
bm.free()
ob = bpy.data.objects.new("Perabot", me)
scene.collection.objects.link(ob)
for m in MATS:
    me.materials.append(m)
print("@@STATS@@", tris(ob), "tris", len(me.vertices), "verts", len(MATS), "materials")
if arg("--stats", ""):
    from collections import Counter
    cnt = Counter()
    for p_ in me.polygons:
        cnt[MATS[p_.material_index].name] += p_.loop_total
    print("@@LOOPS@@", sorted(cnt.items(), key=lambda kv: -kv[1])[:20])
    raise SystemExit

# Bounce/occluders: the shell and the baked shelves + books.
bounce = make_mat("ShellBounce", "#6e4e38", 1.0)
extra = []
for name in ("perpustakaan", "perpustakaan-rak", "perpustakaan-buku"):
    bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, f"{name}.glb"))
    for o in bpy.context.selected_objects:
        if o.type == "MESH":
            o.data.materials.clear()
            o.data.materials.append(bounce)
            extra.append(o)
LIGHTS = add_lights(scene)
cyc = setup_cycles(margin=4)
cyc.max_bounces = 6
cyc.diffuse_bounces = 4
unwrap(ob, angle=60, margin=0.0015)
img_e = bpy.data.images.new("emit", RES, RES, alpha=False, float_buffer=True)
bake_image(ob, MATS, img_e, "EMIT", 1)
emit = pixels_of(img_e)[..., :3]
bc = bake_albedo(ob, MATS, K.KINDS, RES, 48, unit=0.4)
img_l = bpy.data.images.new("light", RES, RES, alpha=False, float_buffer=True)
add_relief(MATS, K.KINDS)  # grain, pores and weave catch the baked light (relief.py)
bake_image(ob, MATS, img_l, "DIFFUSE", SAMPLES, pass_filter={"DIRECT", "INDIRECT"})
light = blur(pixels_of(img_l)[..., :3], max(1, RES // 1024))
# Emissive shades/glass: a soft warm glow (stronger values wash out to pale under the page tone mapping).
srgb = lin_to_srgb(tone(bc * light + emit * 0.035, EXPOSURE))
img = save_webp(srgb, os.path.join(OUT, "perpustakaan-perabot.webp"), 82)
bake_material(ob, img)
for o in LIGHTS + extra:
    bpy.data.objects.remove(o, do_unlink=True)
export_glb({"Perabot"}, os.path.join(OUT, "perpustakaan-perabot.glb"))
