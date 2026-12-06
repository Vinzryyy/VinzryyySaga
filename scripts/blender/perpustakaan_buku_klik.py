"""
Buku yang bisa diklik di Perpustakaan (petak r2): meja samping (11), meja
utama (2) dan puncak dua tumpukan di lantai, dimodel di Blender dengan
standar arsip.py menggantikan kotak warna dari kode
(pages/TamanArsipIngatan.jsx: SideTableBooks, MejaInteractiveBooks,
StackedBooksNearMeja).

Warna sampul tiap buku datang dari data (data/arsipBooks.js) dan bisa
bertambah, jadi buku dibagi dua mesh:
- Sampul<v>: papan sampul, punggung melengkung dengan rusuk timbul, bingkai
  timbul di muka, dipanggang hampir putih (kulit / kain + AO). Kode
  mewarnainya dengan spineColor dan memakai tekstur yang sama untuk pendar
  hover.
- Isi<v>: blok halaman (berlapis per katern), pita pembatas, garis emas di
  punggung, pelindung sudut / gesper kuningan. Tidak diwarnai.

Varian: A0..A2 (rebah, punggung di -z, 0,22 x 0,05 x 0,18; meja samping),
B (rebah, punggung di -x, 0,16 x 0,05 x 0,22; meja utama), C (rebah,
0,28 x 0,06 x 0,2; puncak tumpukan). TumpukanAlas0/1 = dua buku alas tiap
tumpukan, warnanya tetap (decoColors kode), dipanggang lengkap.
Semua berpusat di asal, seperti kotak kode yang digantikan.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/perpustakaan_buku_klik.py -- \\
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

K.PAL.update({
    "Leather": ("#e6ddd0", "cloth"), "Cloth": ("#ece4d8", "cloth"),
    "Pages": ("#efe4cc", "plain"), "PagesOld": ("#e2d2b0", "plain"), "PageGilt": ("#c8a050", "metal"),
    "SpineGilt": ("#d2a24c", "metal"), "Ribbon": ("#9a2a26", "cloth"), "Ribbon2": ("#2f4a6a", "cloth"),
    "BrassC": ("#b08a48", "metal"), "Head": ("#a8483a", "cloth"),
    "Deco0": ("#5a3030", "cloth"), "Deco1": ("#6a4830", "cloth"), "Deco2": ("#3a3858", "cloth"),
    "Deco3": ("#7a5840", "cloth"),
})


class Book:
    """Book lying flat, centred at c (three.js), length L along x, depth D along z, height H.
    Spine on the side `spine` ('-z' or '-x'); yaw turns the whole book."""

    def __init__(s, c, L, D, H, spine="-z", yaw=0.0):
        s.F = frame(c, (0.0, yaw + (0.0 if spine == "-z" else math.pi / 2), 0.0))
        if spine != "-z":
            L, D = D, L
        s.L, s.D, s.H = L, D, H


def book(c, L, D, H, rng, spine="-z", yaw=0.0, cover="Leather", style=0, pages="Pages", parts=("cover", "isi"),
         ribbon="Ribbon"):
    b = Book(c, L, D, H, spine, yaw)
    F, L, D, H = b.F, b.L, b.D, b.H
    t = 0.0045                # board thickness
    r_sp = H / 2              # spine radius
    zs = -D / 2 + r_sp * 0.6  # where the boards meet the spine curve
    want_cover, want_isi = "cover" in parts, "isi" in parts
    if want_cover:
        # Boards, bevelled; slight warp on the top board.
        for sy in (-1, 1):
            F.box((0, sy * (H / 2 - t / 2), (zs + D / 2) / 2 + 0.001), (L, t, D / 2 - zs - 0.002), cover, bevel=0.0012)
        # Rounded spine: arc from bottom board to top board bulging towards -z.
        rows = []
        for i in range(9):
            x = -L / 2 + L * i / 8
            row = []
            for k in range(9):
                a = -math.pi / 2 + math.pi * k / 8
                row.append(F.p(x, math.sin(a) * (H / 2), zs - math.cos(a) * r_sp * 0.9))
            rows.append(row)
        surf(rows, cover, F.p(0, 0, -1) - F.p(0, 0, 0))
        inner = [[F.p(-L / 2 + L * i / 8, math.sin(-math.pi / 2 + math.pi * k / 8) * (H / 2 - t),
                      zs - math.cos(-math.pi / 2 + math.pi * k / 8) * (r_sp * 0.9 - t)) for k in range(9)]
                 for i in range(9)]
        surf(inner, cover, F.p(0, 0, 1) - F.p(0, 0, 0))
        # End caps of the spine (fill the C between outer and inner arcs).
        for xe in (-L / 2, L / 2):
            for k in range(8):
                a0 = -math.pi / 2 + math.pi * k / 8
                a1 = -math.pi / 2 + math.pi * (k + 1) / 8
                q = [F.p(xe, math.sin(a0) * (H / 2), zs - math.cos(a0) * r_sp * 0.9),
                     F.p(xe, math.sin(a1) * (H / 2), zs - math.cos(a1) * r_sp * 0.9),
                     F.p(xe, math.sin(a1) * (H / 2 - t), zs - math.cos(a1) * (r_sp * 0.9 - t)),
                     F.p(xe, math.sin(a0) * (H / 2 - t), zs - math.cos(a0) * (r_sp * 0.9 - t))]
                poly(q, cover, want=F.ex * (1 if xe > 0 else -1))
        # Raised bands across the spine (leather, tinted with the cover).
        if style in (0, 2):
            for xb in (-0.3, -0.1, 0.1, 0.3):
                x = xb * L
                pts = [F.p(x, math.sin(a) * (H / 2 + 0.0005), zs - math.cos(a) * (r_sp * 0.9 + 0.0012))
                       for a in [-math.pi / 2 + math.pi * k / 8 for k in range(9)]]
                polytube(pts, 0.0017, cover, segs=5)
        # Blind-tooled frame on the top cover.
        top = H / 2
        fx, fz0, fz1 = L / 2 - 0.014, zs + 0.012, D / 2 - 0.012
        for x0, z0, x1, z1 in ((-fx, fz0, fx, fz0), (-fx, fz1, fx, fz1), (-fx, fz0, -fx, fz1), (fx, fz0, fx, fz1)):
            beam(F.p(x0, top + 0.0003, z0), F.p(x1, top + 0.0003, z1), 0.0024, 0.0012, cover, up=F.ey)
        # Wear: corner bumps (slightly crushed board corners).
        for sx in (-1, 1):
            ball(F.p(sx * (L / 2 - 0.002), top - t / 2, D / 2 - 0.002), 0.0028, cover, sub=1, squash=(1, 0.9, 1))
    if want_isi:
        # Page block in signatures with tiny gaps, inset from the boards.
        n = 6
        ph = H - 2 * t - 0.001
        for k in range(n):
            y0 = -ph / 2 + ph * k / n
            hh = ph / n - 0.0004
            jx = rng.uniform(-0.0008, 0.0008)
            jz = rng.uniform(-0.0006, 0.0006)
            F.box((jx, y0 + hh / 2, (zs + D / 2 - 0.004) / 2 + jz), (L - 0.007, hh, D / 2 - zs - 0.004),
                  pages if k % 3 else "PagesOld", bevel=0.0006)
        if style == 1:
            # Gilt top edge (fore-edge) on the cloth book.
            F.box((0, 0, D / 2 - 0.0035), (L - 0.0075, ph - 0.002, 0.0008), "PageGilt")
        # Headbands at both ends of the spine.
        for sx in (-1, 1):
            polytube([F.p(sx * (L / 2 - 0.0035), -ph / 2 + 0.001, zs - 0.0015),
                      F.p(sx * (L / 2 - 0.0035), ph / 2 - 0.001, zs - 0.0015)], 0.0016, "Head", segs=5)
        # Ribbon bookmark hanging out of the front.
        x = rng.uniform(-0.25, 0.25) * L
        y = rng.uniform(-0.2, 0.3) * ph
        pts = [F.p(x, y, D / 2 - 0.01), F.p(x + 0.003, y - 0.002, D / 2 + 0.004),
               F.p(x + 0.006, -H / 2 + 0.006, D / 2 + 0.01), F.p(x + 0.008, -H / 2 + 0.002, D / 2 + 0.03)]
        for a, p in enumerate(pts[:-1]):
            beam(p, pts[a + 1], 0.0055, 0.0007, ribbon, up=F.ey)
        # Gilt lines and a title panel on the spine.
        for xb in ((-0.42, -0.2, 0.2, 0.42) if style != 1 else (-0.38, 0.38)):
            x = xb * L
            pts = [F.p(x, math.sin(a) * (H / 2 + 0.0003), zs - math.cos(a) * (r_sp * 0.9 + 0.0006))
                   for a in [-math.pi / 2 + math.pi * k / 8 for k in range(2, 7)]]
            polytube(pts, 0.0007, "SpineGilt", segs=4)
        tp = [F.p(0.0, math.sin(a) * (H / 2 + 0.0004), zs - math.cos(a) * (r_sp * 0.9 + 0.0008))
              for a in [-math.pi / 2 + math.pi * k / 8 for k in range(3, 6)]]
        for a, p in enumerate(tp[:-1]):
            beam(p, tp[a + 1], L * 0.22, 0.0006, "SpineGilt", up=F.ex)
        top = H / 2
        if style == 0:
            # Small gilt ornament in the middle of the cover.
            for k in range(6):
                ang = k * math.pi / 3
                ball(F.p(math.cos(ang) * 0.007, top + 0.0006, (zs + D / 2) / 2 + math.sin(ang) * 0.007), 0.0026,
                     "SpineGilt", sub=1, squash=(1, 0.25, 1))
            ball(F.p(0, top + 0.0007, (zs + D / 2) / 2), 0.003, "SpineGilt", sub=1, squash=(1, 0.3, 1))
        elif style == 1:
            # Brass corner protectors on the fore corners, top and bottom.
            for sy in (-1, 1):
                for sx in (-1, 1):
                    cx, cz = sx * (L / 2 - 0.007), D / 2 - 0.007
                    F.box((cx, sy * (H / 2 + 0.0003), cz), (0.016, 0.0012, 0.016), "BrassC", bevel=0.0004)
                    F.box((sx * (L / 2 + 0.0004), sy * (H / 2 - t / 2), cz), (0.0012, t + 0.001, 0.016), "BrassC")
        else:
            # Brass clasp across the fore edge.
            F.box((0, top + 0.0006, D / 2 - 0.02), (0.018, 0.0012, 0.04), "BrassC", bevel=0.0004)
            F.box((0, 0, D / 2 + 0.0008), (0.018, H + 0.0016, 0.0016), "BrassC", bevel=0.0004)
            F.box((0, -H / 2 - 0.0006, D / 2 - 0.012), (0.018, 0.0012, 0.024), "BrassC", bevel=0.0004)
            ball(F.p(0, top + 0.0014, D / 2 - 0.036), 0.003, "BrassC", sub=1, squash=(1, 0.6, 1))


A_SIZE = (0.22, 0.18, 0.05)


def variant_a(style, H):
    def build(rng):
        rng = random.Random(30 + style)
        book((0, 0, 0), A_SIZE[0], A_SIZE[1], H, rng, cover="Leather" if style != 1 else "Cloth", style=style,
             parts=("cover",))
    return build


def variant_a_isi(style, H):
    def build(rng):
        rng = random.Random(30 + style)
        book((0, 0, 0), A_SIZE[0], A_SIZE[1], H, rng, style=style, parts=("isi",),
             ribbon="Ribbon" if style != 2 else "Ribbon2")
    return build


def variant(L, D, H, spine, style, part, seed, ribbon="Ribbon"):
    def build(rng):
        rng = random.Random(seed)
        book((0, 0, 0), L, D, H, rng, spine=spine, style=style, parts=(part,), ribbon=ribbon,
             cover="Leather" if style != 1 else "Cloth")
    return build


def stack_base(cols):
    def build(rng):
        rng = random.Random(70 + len(cols[0]))
        for di, col in enumerate(cols):
            c = (0, 0.04 + di * 0.06 - 0.0275 + 0.0275, 0)
            book(c, 0.3, 0.2, 0.055, rng, yaw=(di - 0.5) * 0.1, cover=col, style=1 if di else 0,
                 pages="Pages")
    return build


# Lift: books are centred at their origin; raise them above the bake ground.
PROPS = [
    ("SampulA0", variant_a(0, 0.05), 0.0, 0.03), ("IsiA0", variant_a_isi(0, 0.05), 0.0, 0.03),
    ("SampulA1", variant_a(1, 0.046), 0.5, 0.03), ("IsiA1", variant_a_isi(1, 0.046), 0.5, 0.03),
    ("SampulA2", variant_a(2, 0.054), 1.0, 0.03), ("IsiA2", variant_a_isi(2, 0.054), 1.0, 0.03),
    ("SampulB", variant(0.16, 0.22, 0.05, "-x", 0, "cover", 41), 1.5, 0.03),
    ("IsiB", variant(0.16, 0.22, 0.05, "-x", 0, "isi", 41), 1.5, 0.03),
    ("SampulC", variant(0.28, 0.2, 0.06, "-z", 2, "cover", 51), 2.1, 0.035),
    ("IsiC", variant(0.28, 0.2, 0.06, "-z", 2, "isi", 51, ribbon="Ribbon2"), 2.1, 0.035),
    ("TumpukanAlas0", stack_base(["Deco0", "Deco1"]), 2.8, 0.0),
    ("TumpukanAlas1", stack_base(["Deco2", "Deco3"]), 3.5, 0.0),
]
build_bake_export(PROPS, "perpustakaan-buku-klik", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")),
                  unit=0.3, ao_distance=0.05, ao_strength=0.7)
