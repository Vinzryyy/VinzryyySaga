"""
Jalan Linimasa (perluasan kota Peta untuk perjalanan Eli), standar arsip.py.
Tata letak dan data ada di components/taman/peta/linimasa/layout.js; di
sini hanya bentuknya. Skala Peta: warga ±0,65 unit, jadi 1 m ≈ 0,42 unit.
Semua potongan berpangkal di kaki, muka menghadap +z lokal (ke jalan).
Eli tidak pernah digambar: perjalanan diceritakan lewat benda.

- Jembatan: jembatan kayu sepanjang +x lokal (0 → 7,3), dek y 0,06, tiang
  pancang sampai dasar laut (y −2,7), sandaran, tiang lentera di kedua ujung.
- Prasasti: batu tegak dengan panel muka dan lentera batu kecil.
- Tugu100..400: tiga blok batu bertumpuk, angka show diukir timbul, seikat
  bunga dari penggemar di kakinya.
- Papan: papan pengumuman kayu beratap dengan poster bergambar piringan
  hitam (rilisan) dan catatan kecil tertempel.
- Gerbang0..6: gerbang kayu melintang jalan, papan nama era diukir di
  kedua sisi, kain warna era (ERA_DEFS di r1/era.js) di ujung balok.
- Patok2018..2026: patok batu dengan tahun diukir di muka.
- LenteraJalan: tiang kayu rendah dengan lentera kertas (cahaya dari kode).
- TerasLantai: lantai batu bulat r 2,4 dengan pagar rendah ke arah laut
  (+z lokal = arah matahari terbenam), celah ke jalan.
- BangkuSenja: bangku kosong menghadap senja.
- PrasastiLulus: prasasti kelulusan, lebih tinggi, bunga dan pita.
- RakEma: rak papan harapan kayu dengan banyak papan kecil tergantung
  (coretan abstrak, tanpa nama: pesan para penggemar).

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/linimasa.py -- \\
      [--out public/models] [--res 2048] [--samples 128] [--stats 1]
"""
import math
import os
import random
import sys

import bpy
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

FONT_PATH = "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"
FONT = bpy.data.fonts.load(FONT_PATH) if os.path.exists(FONT_PATH) else None

ERA_COLORS = ["#a8c0ff", "#ffcc88", "#ff9ec0", "#a4e8d0", "#d8a8ff", "#ffe6a0", "#ff9080"]
ERA_NAMES = ["TRAINEE", "THEATER", "SENBATSU", "NEW ERA", "MATURE", "VARIETY", "JKT48 FIGHT"]

K.PAL.update({
    "Deck": ("#7a5a3e", "wood_h"), "DeckAlt": ("#6a4c34", "wood_h"), "Beam": ("#4e3826", "wood_v"),
    "Pile": ("#3e2e22", "wood_v"), "Rope": ("#a8936a", "cloth"), "Paper": ("#f2e6cc", "cloth"),
    "PaperWarm": ("#f4d9a8", "cloth"), "Stele": ("#8a857a", "stone"), "SteleDark": ("#6e6a62", "stone"),
    "Inscr": ("#3a3630", "plain"), "Gilt": ("#c8a060", "metal"), "Base": ("#76705f", "stone"),
    "Pave": ("#9a9284", "stone"), "PaveAlt": ("#8a8274", "stone"), "Grout": ("#6a645a", "stone"),
    "Board": ("#8a6a48", "wood_v"), "Burnt": ("#2e2218", "plain"), "Vinyl": ("#1e1c1c", "plain"),
    "Label": ("#d86a5a", "plain"), "Note0": ("#f6e8b0", "cloth"), "Note1": ("#e8f0f6", "cloth"),
    "Note2": ("#f6d0d8", "cloth"), "Ema": ("#c8a878", "wood_h"), "Scrib": ("#4a3a30", "plain"),
    "Stem": ("#4f7a34", "plain"), "FlA": ("#f4a8a0", "plain"), "FlB": ("#fbd8d8", "plain"),
    "FlC": ("#fff0d8", "plain"), "FlD": ("#e88a98", "plain"), "Ribbon": ("#c84a5a", "cloth"),
    "MossL": ("#5f6e3c", "stone"),
    **{f"Era{i}": (c, "cloth") for i, c in enumerate(ERA_COLORS)},
})


# ------------------------------------------------------------------ helpers
def text_mesh(txt, c, ex, ey, ez, size, depth, m):
    """Raised letters: text laid in the (ex, ey) plane at c, extruded `depth` along ez."""
    cu = bpy.data.curves.new("T", "FONT")
    cu.body = txt
    if FONT:
        cu.font = FONT
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.size = 1.0
    cu.extrude = 0.5
    cu.resolution_u = 1
    ob = bpy.data.objects.new("T", cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    c, ex, ey, ez = Vector(c), Vector(ex), Vector(ey), Vector(ez)
    vs = []
    for v in me.vertices:
        p = c + ex * (v.co.x * size) + ey * (v.co.y * size) + ez * ((v.co.z + 0.5) * depth)
        vs.append(K.bm.verts.new(B(p)))
    for poly_ in me.polygons:
        try:
            f = K.bm.faces.new([vs[i] for i in poly_.vertices])
            f.material_index = M(m)
        except ValueError:
            pass
    ob.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.curves.remove(cu)


def bouquet(c, rng, n=5, h=0.09):
    """Small bundle of field flowers tied with a ribbon, lying against a base."""
    c = Vector(c)
    for k in range(n):
        a = rng.uniform(-0.5, 0.5)
        tip = c + Vector((math.sin(a) * 0.04, h, rng.uniform(0.02, 0.05)))
        polytube([c, c.lerp(tip, 0.5), tip], 0.0035, "Stem", segs=4)
        col = rng.choice(["FlA", "FlB", "FlC", "FlD"])
        for j in range(5):
            b = j * math.tau / 5
            poly([tip, tip + Vector((math.cos(b) * 0.014, 0.004, math.sin(b) * 0.014)),
                  tip + Vector((math.cos(b + 0.6) * 0.014, 0.004, math.sin(b + 0.6) * 0.014))], col, want=Y)
    tlathe([(0.012, 0.02), (0.012, 0.03)], c, Y, "Ribbon", segs=8)


def stone_lantern_small(c, s, rng):
    c = Vector(c)
    hexp(c, 0.05 * s, 0.045 * s, 0.0, 0.03 * s, "Base")
    tlathe([(0.022 * s, 0.03 * s), (0.02 * s, 0.13 * s)], c, Y, "Stele", segs=8)
    hexp(c + Vector((0, 0, 0)), 0.04 * s, 0.04 * s, 0.13 * s, 0.14 * s, "Stele")
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        tbox(c + Vector((math.cos(a) * 0.03 * s, 0.175 * s, math.sin(a) * 0.03 * s)), X, Y, Z,
             (0.012 * s, 0.07 * s, 0.012 * s), "Stele")
    tbox(c + Vector((0, 0.175 * s, 0)), X, Y, Z, (0.045 * s, 0.05 * s, 0.045 * s), "PaperWarm")
    hexp(c, 0.075 * s, 0.03 * s, 0.21 * s, 0.25 * s, "SteleDark", rot=math.pi / 4)
    ball(c + Vector((0, 0.26 * s, 0)), 0.012 * s, "SteleDark", sub=1)


# ------------------------------------------------------------------- pieces
BR_LEN = 7.3


def jembatan(rng):
    rng = random.Random(201)
    L, hw = BR_LEN, 0.7
    # Stringers and cross beams.
    for z in (-0.6, 0.6):
        beam(V(-0.1, -0.06, z), V(L + 0.1, -0.06, z), 0.06, 0.09, "Beam")
    # Deck planks across, slightly irregular, every other one darker.
    x = -0.05
    i = 0
    while x < L:
        w = rng.uniform(0.085, 0.1)
        tbox(V(x + w / 2, 0.035, rng.uniform(-0.01, 0.01)), X, Y, Z, (w - 0.006, 0.03, 1.36 + rng.uniform(-0.03, 0.03)),
             "Deck" if i % 2 else "DeckAlt", bevel=0.004)
        x += w
        i += 1
    # Piles (pairs) down to the seabed, with cross bracing.
    n = 7
    for k in range(n):
        px = 0.4 + k * (L - 0.8) / (n - 1)
        for z in (-0.66, 0.66):
            tlathe([(0.05, -2.75), (0.048, -1.0), (0.045, 0.02)], V(px, 0, z), Y, "Pile", segs=10, cap=True)
            # Green waterline stain.
            tlathe([(0.0515, -1.85), (0.0515, -1.6)], V(px, 0, z), Y, "MossL", segs=10)
        beam(V(px, -1.5, -0.66), V(px, -0.15, 0.66), 0.03, 0.04, "Beam")
        beam(V(px, -0.12, -0.66), V(px, -0.12, 0.66), 0.05, 0.07, "Beam")
    # Railing posts, top rail, middle rope.
    m = 9
    for sgn in (-1, 1):
        z = sgn * hw
        for k in range(m):
            px = k * L / (m - 1)
            tbox(V(px, 0.22, z), X, Y, Z, (0.05, 0.38, 0.05), "Beam", bevel=0.008)
            tbox(V(px, 0.415, z), X, Y, Z, (0.065, 0.014, 0.065), "Beam")
        beam(V(-0.02, 0.4, z), V(L + 0.02, 0.4, z), 0.04, 0.035, "Deck", bevel=0.006)
        pts = []
        for j in range(m - 1):
            x0 = j * L / (m - 1)
            x1 = (j + 1) * L / (m - 1)
            for t in (0.0, 0.25, 0.5, 0.75):
                xx = x0 + (x1 - x0) * t
                pts.append(V(xx, 0.24 - 0.025 * math.sin(math.pi * t), z))
        pts.append(V(L, 0.24, z))
        polytube(pts, 0.006, "Rope", segs=4)
    # Lantern posts at both ends (paper lanterns; glow comes from the page).
    for px in (0.0, L):
        for sgn in (-1, 1):
            z = sgn * (hw + 0.06)
            tbox(V(px, 0.42, z), X, Y, Z, (0.07, 0.84, 0.07), "Beam", bevel=0.01)
            beam(V(px, 0.8, z), V(px, 0.8, z - sgn * 0.14), 0.03, 0.03, "Beam")
            tlathe([(0.0, 0.62), (0.05, 0.64), (0.06, 0.7), (0.05, 0.76), (0.0, 0.78)], V(px, 0, z - sgn * 0.14), Y,
                   "PaperWarm", segs=12)
            tlathe([(0.03, 0.77), (0.03, 0.8)], V(px, 0, z - sgn * 0.14), Y, "Beam", segs=8, cap=True)


def prasasti(rng):
    rng = random.Random(211)
    tbox(V(0, 0.03, 0), X, Y, Z, (0.42, 0.06, 0.22), "Base", bevel=0.01)
    # Stele: slightly tapered slab, rounded shoulders.
    rows = []
    for i in range(7):
        y = 0.06 + 0.42 * i / 6
        w = 0.15 - 0.012 * i / 6
        rows.append((y, w))
    for (y0, w0), (y1, w1) in zip(rows[:-1], rows[1:]):
        for sz in (-1, 1):
            poly([V(-w0, y0, sz * 0.045), V(w0, y0, sz * 0.045), V(w1, y1, sz * 0.045), V(-w1, y1, sz * 0.045)],
                 "Stele", want=V(0, 0, sz))
        for sx in (-1, 1):
            poly([V(sx * w0, y0, -0.045), V(sx * w0, y0, 0.045), V(sx * w1, y1, 0.045), V(sx * w1, y1, -0.045)],
                 "Stele", want=V(sx, 0, 0))
    yt, wt = rows[-1]
    arc = [V(math.cos(a) * wt, yt + math.sin(a) * 0.06, 0) for a in [math.pi * k / 8 for k in range(9)]]
    for a0, a1 in zip(arc[:-1], arc[1:]):
        poly([a0 + V(0, 0, 0.045), a1 + V(0, 0, 0.045), a1 + V(0, 0, -0.045), a0 + V(0, 0, -0.045)], "Stele",
             want=(a0 + a1) * 0.5 - V(0, yt, 0))
    for sz in (-1, 1):
        poly([V(0, yt, sz * 0.045)] + [p + V(0, 0, sz * 0.045) for p in arc], "Stele", want=V(0, 0, sz))
    # Recessed darker panel with faint carved lines (the card holds the words).
    tbox(V(0, 0.29, 0.047), X, Y, Z, (0.2, 0.26, 0.006), "SteleDark")
    for k in range(5):
        L = rng.uniform(0.09, 0.15)
        tbox(V(rng.uniform(-0.02, 0.02), 0.37 - k * 0.045, 0.0505), X, Y, Z, (L, 0.008, 0.002), "Inscr")
    # Moss at the foot, small lantern beside.
    for k in range(6):
        ball(V(rng.uniform(-0.18, 0.18), 0.06, rng.uniform(-0.1, 0.1)), rng.uniform(0.015, 0.03), "MossL", sub=1,
             squash=(1.3, 0.5, 1.3), rng=rng, rough=0.2)
    stone_lantern_small(V(0.27, 0, 0.04), 1.0, rng)


def tugu(n):
    def build(rng):
        rng = random.Random(220 + n)
        blocks = [(0.0, 0.2, 0.36), (0.2, 0.32, 0.28), (0.52, 0.22, 0.22)]
        for y, h, w in blocks:
            tbox(V(0, y + h / 2, 0), X, Y, Z, (w, h, w), "Stele" if y else "Base", bevel=0.012)
            tbox(V(0, y + h - 0.006, 0), X, Y, Z, (w + 0.03, 0.02, w + 0.03), "SteleDark", bevel=0.005)
        # Pyramidion cap.
        y0 = 0.76
        pts = [V(-0.12, y0, -0.12), V(0.12, y0, -0.12), V(0.12, y0, 0.12), V(-0.12, y0, 0.12)]
        top = V(0, y0 + 0.14, 0)
        for a, b in zip(pts, pts[1:] + pts[:1]):
            poly([a, b, top], "SteleDark", want=(a + b) * 0.5 - V(0, y0, 0) + V(0, 0.1, 0))
        # Number on the middle block, both front and back; "SHOW" above it.
        for sz in (1, -1):
            ex = X * sz
            text_mesh(str(n), V(0, 0.36, sz * 0.141), ex, Y, Z * sz, 0.13, 0.008, "Gilt")
            text_mesh("SHOW", V(0, 0.46, sz * 0.141), ex, Y, Z * sz, 0.045, 0.005, "Gilt")
        # Flowers left by fans, lichen.
        for k in range(3):
            bouquet(V(rng.uniform(-0.14, 0.14), 0.0, 0.2 + rng.uniform(0, 0.03)), rng)
        for k in range(8):
            a = rng.uniform(0, math.tau)
            ball(V(math.cos(a) * 0.15, rng.uniform(0.25, 0.6), math.sin(a) * 0.15), rng.uniform(0.01, 0.02), "MossL",
                 sub=1, squash=(1, 1, 0.4), rng=rng, rough=0.2)
    return build


def papan(rng):
    rng = random.Random(231)
    for sx in (-1, 1):
        tbox(V(sx * 0.27, 0.38, 0), X, Y, Z, (0.045, 0.76, 0.045), "Beam", bevel=0.008)
    tbox(V(0, 0.46, 0), X, Y, Z, (0.5, 0.34, 0.025), "Board", bevel=0.006)
    for y in (0.29, 0.63):
        tbox(V(0, y, 0.016), X, Y, Z, (0.52, 0.025, 0.012), "Beam")
    # Little gable roof.
    for sz in (-1, 1):
        poly([V(-0.33, 0.7, sz * 0.12), V(0.33, 0.7, sz * 0.12), V(0.33, 0.8, 0), V(-0.33, 0.8, 0)], "Beam",
             want=V(0, 1, sz))
    # Poster: a vinyl record with its label (release), and pinned notes.
    tbox(V(-0.06, 0.47, 0.016), X, Y, Z, (0.24, 0.24, 0.004), "Paper")
    tlathe([(0.0, 0.0), (0.085, 0.0)], V(-0.06, 0.47, 0.019), Z, "Vinyl", segs=24)
    tlathe([(0.0, 0.0), (0.03, 0.0)], V(-0.06, 0.47, 0.0205), Z, "Label", segs=16)
    for k in range(4):
        tbox(V(0.16 + rng.uniform(-0.03, 0.03), 0.38 + k * 0.065, 0.017), X, Y, Z, (0.07, 0.05, 0.003),
             f"Note{k % 3}")
        ball(V(0.16, 0.4 + k * 0.065, 0.02), 0.005, "Label", sub=0)


def gerbang(i):
    def build(rng):
        rng = random.Random(240 + i)
        H, X0 = 1.25, 1.02
        for sx in (-1, 1):
            tlathe([(0.06, 0.0), (0.055, H * 0.6), (0.05, H)], V(sx * X0, 0, 0), Y, "Beam", segs=12, cap=True)
            tlathe([(0.09, 0.0), (0.085, 0.07), (0.07, 0.09)], V(sx * X0, 0, 0), Y, "Base", segs=12, cap=True)
        # Kasagi (top beam, slight upward curve) and nuki (tie beam).
        curved_beam(1.35, H + 0.03, 0.07, 0.11, 0.06, "Beam")
        beam(V(-1.2, H - 0.22, 0), V(1.2, H - 0.22, 0), 0.06, 0.06, "Beam", bevel=0.006)
        # Name plank, era name on both faces.
        tbox(V(0, H - 0.1, 0), X, Y, Z, (0.08, 0.2, 0.05), "Beam")
        w = 0.14 + 0.055 * len(ERA_NAMES[i])
        tbox(V(0, H - 0.34, 0), X, Y, Z, (w, 0.13, 0.03), "Board", bevel=0.006)
        for sz in (1, -1):
            text_mesh(ERA_NAMES[i], V(0, H - 0.34, sz * 0.016), X * sz, Y, Z * sz, 0.07, 0.004, "Burnt")
        polytube([V(-w / 2 + 0.02, H - 0.28, 0), V(0, H - 0.24, 0), V(w / 2 - 0.02, H - 0.28, 0)], 0.004, "Rope",
                 segs=4)
        # Era-coloured cloth hanging from both beam ends.
        for sx in (-1, 1):
            x = sx * (X0 + 0.16)
            for k, dx in enumerate((-0.028, 0.0, 0.028)):
                L = 0.34 + 0.08 * ((k + i) % 2)
                rows = []
                for j in range(9):
                    t = j / 8
                    sway = 0.025 * math.sin(t * 2.6 + k * 1.3) * t
                    hw = 0.014 * (1 - 0.45 * t)
                    c = V(x + dx + sway * 0.4, H - 0.21 - L * t, sway + 0.004 * k)
                    rows.append((c, hw))
                for (a, wa), (b, wb) in zip(rows[:-1], rows[1:]):
                    poly([a - V(wa, 0, 0), a + V(wa, 0, 0), b + V(wb, 0, 0), b - V(wb, 0, 0)], f"Era{i}", want=Z)
                    poly([a - V(wa, 0, 0), b - V(wb, 0, 0), b + V(wb, 0, 0), a + V(wa, 0, 0)], f"Era{i}", want=-Z)
            tbox(V(x, H - 0.2, 0), X, Y, Z, (0.1, 0.02, 0.02), "Beam")
    return build


def patok(year):
    def build(rng):
        rng = random.Random(year)
        tbox(V(0, 0.14, 0), X, Y, Z, (0.15, 0.28, 0.12), "Stele", bevel=0.02)
        tlathe([(0.0, 0.0), (0.075, 0.0)], V(0, 0.28, 0), Y, "Stele", segs=12)
        text_mesh(str(year), V(0, 0.18, 0.061), X, Y, Z, 0.055, 0.004, "Inscr")
        for k in range(4):
            ball(V(rng.uniform(-0.07, 0.07), 0.01, rng.uniform(-0.06, 0.06)), rng.uniform(0.012, 0.022), "MossL",
                 sub=1, squash=(1.3, 0.5, 1.3), rng=rng, rough=0.2)
    return build


def lentera_jalan(rng):
    rng = random.Random(251)
    tbox(V(0, 0.22, 0), X, Y, Z, (0.04, 0.44, 0.04), "Beam", bevel=0.006)
    beam(V(0, 0.42, 0), V(0, 0.42, 0.1), 0.025, 0.025, "Beam")
    tlathe([(0.0, 0.26), (0.035, 0.27), (0.045, 0.31), (0.035, 0.36), (0.0, 0.37)], V(0, 0, 0.1), Y, "PaperWarm",
           segs=12)
    tlathe([(0.02, 0.365), (0.02, 0.42)], V(0, 0, 0.1), Y, "Rope", segs=6)
    for k in range(3):
        ball(V(rng.uniform(-0.04, 0.04), 0.0, rng.uniform(-0.04, 0.04)), 0.02, "MossL", sub=1, squash=(1.3, 0.5, 1.3),
             rng=rng, rough=0.2)


def teras_lantai(rng):
    rng = random.Random(261)
    R0 = 2.4
    # Paving: concentric rings of irregular slabs, grout below.
    tlathe([(R0 + 0.02, 0.0), (0.0, 0.0)], V(0, 0.004, 0), Y, "Grout", segs=48)
    rings = [(0.0, 0.5), (0.52, 1.0), (1.02, 1.5), (1.52, 1.98), (2.0, R0)]
    for r0, r1 in rings:
        n = max(6, int((r0 + r1) * math.pi / 0.42))
        a0 = rng.uniform(0, 1)
        for k in range(n):
            a = a0 + k * math.tau / n
            b = a + math.tau / n - 0.02 / max(r1, 0.3)
            m = "Pave" if rng.random() < 0.6 else "PaveAlt"
            y = 0.018 + rng.uniform(-0.003, 0.003)
            ri = max(r0 + 0.012, 0.0)
            pts = [V(math.cos(t) * r, y, math.sin(t) * r) for (t, r) in
                   ((a, ri), (a, r1 - 0.012), ((a + b) / 2, r1 - 0.012), (b, r1 - 0.012), (b, ri))]
            if ri < 0.02:
                pts = pts[1:4] + [V(0, y, 0)]
            poly(pts, m, want=Y)
            # Slab edge.
            for p, q in zip(pts[1:3], pts[2:4]) if ri >= 0.02 else []:
                poly([p, q, q - V(0, 0.016, 0), p - V(0, 0.016, 0)], m, want=(p + q) * 0.5)
    # Low parapet towards the sea (+z), ±65° around it.
    a_lo, a_hi = math.pi / 2 - math.radians(65), math.pi / 2 + math.radians(65)
    n = 16
    for k in range(n):
        a = a_lo + (a_hi - a_lo) * (k + 0.5) / n
        c = V(math.cos(a) * (R0 - 0.1), 0.16, math.sin(a) * (R0 - 0.1))
        ex = V(-math.sin(a), 0, math.cos(a))
        tbox(c, ex, Y, V(math.cos(a), 0, math.sin(a)), ((a_hi - a_lo) / n * (R0 - 0.1) - 0.01, 0.28, 0.16),
             "Stele" if k % 3 else "SteleDark", bevel=0.012)
        tbox(c + V(0, 0.15, 0), ex, Y, V(math.cos(a), 0, math.sin(a)), ((a_hi - a_lo) / n * (R0 - 0.1), 0.03, 0.2),
             "SteleDark", bevel=0.006)
    for k in range(10):
        a = rng.uniform(a_lo, a_hi)
        ball(V(math.cos(a) * (R0 - 0.02), 0.03, math.sin(a) * (R0 - 0.02)), rng.uniform(0.03, 0.05), "MossL", sub=1,
             squash=(1.3, 0.6, 1.0), rng=rng, rough=0.2)
    # Two big lanterns flanking the view.
    for a in (a_lo - 0.12, a_hi + 0.12):
        K.OFF[0] += 0
        c = V(math.cos(a) * (R0 - 0.3), 0, math.sin(a) * (R0 - 0.3))
        stone_lantern_small(c, 2.0, rng)


def bangku_senja(rng):
    park_bench(0.55, random.Random(271))


def prasasti_lulus(rng):
    rng = random.Random(281)
    tbox(V(0, 0.04, 0), X, Y, Z, (0.62, 0.08, 0.3), "Base", bevel=0.012)
    tbox(V(0, 0.36, 0), X, Y, Z, (0.4, 0.56, 0.1), "Stele", bevel=0.02)
    tbox(V(0, 0.66, 0), X, Y, Z, (0.46, 0.05, 0.14), "SteleDark", bevel=0.01)
    tbox(V(0, 0.38, 0.051), X, Y, Z, (0.3, 0.4, 0.004), "SteleDark")
    text_mesh("2018", V(0, 0.5, 0.054), X, Y, Z, 0.05, 0.004, "Gilt")
    text_mesh("2026", V(0, 0.28, 0.054), X, Y, Z, 0.05, 0.004, "Gilt")
    polytube([V(-0.04, 0.44, 0.054), V(0.0, 0.39, 0.06), V(0.04, 0.34, 0.054)], 0.004, "Gilt", segs=4)
    # Flowers heaped at the foot, ribbon across the stone.
    for k in range(7):
        bouquet(V(rng.uniform(-0.26, 0.26), 0.08, 0.13 + rng.uniform(0, 0.04)), rng, n=rng.randint(4, 7), h=0.11)
    for sx in (-1, 1):
        poly([V(sx * 0.2, 0.62, 0.052), V(sx * 0.2, 0.56, 0.052), V(sx * 0.27, 0.4, 0.06), V(sx * 0.25, 0.36, 0.06)],
             "Ribbon", want=Z)


def rak_ema(rng):
    rng = random.Random(291)
    for y in (0.42, 0.62):
        beam(V(-0.48, y, 0), V(0.48, y, 0), 0.03, 0.03, "Beam", bevel=0.004)
    # Roof of lapped boards, solid from every side (visitors stand below it) and
    # carried by the posts: tie beam, two rafters and a ridge purlin.
    eave_y, ridge_y, half = 0.7, 0.79, 0.165  # underside of the boards
    for sx in (-1, 1):
        tbox(V(sx * 0.42, 0.38, 0), X, Y, Z, (0.05, 0.76, 0.05), "Beam", bevel=0.008)
        beam(V(sx * 0.42, 0.69, -0.13), V(sx * 0.42, 0.69, 0.13), 0.03, 0.028, "Beam", bevel=0.004)
    beam(V(-0.53, ridge_y - 0.02, 0), V(0.53, ridge_y - 0.02, 0), 0.03, 0.03, "Beam", bevel=0.004)
    for sz in (-1, 1):
        eave, ridge = V(0, eave_y, sz * half), V(0, ridge_y, 0)
        run = ridge - eave
        up, out = run.normalized(), V(0, half, sz * (ridge_y - eave_y)).normalized()
        for sx in (-1, 1):
            tbox(V(sx * 0.42, 0, 0) + eave + run / 2 - out * 0.009, X, up, out, (0.034 - 0.003 * (1 - sz), run.length, 0.022),
                 "Beam")
        for k in range(3):  # each board laps over the one below it; no two ends are flush
            d = run.length * (k + 0.5) / 3 - 0.006
            tbox(eave + up * d + out * (0.006 + 0.005 * k), X, up, out,
                 (1.12 - 0.012 * k + 0.006 * sz, run.length / 3 + 0.016, 0.012), "DeckAlt" if k % 2 else "Deck")
    tbox(V(0, ridge_y + 0.021, 0), X, Y, Z, (1.14, 0.018, 0.05), "Beam", bevel=0.004)
    # Many little wishing plaques (abstract scribbles, no names), both rails,
    # between the posts.
    for y in (0.42, 0.62):
        x = -0.385
        while x < 0.315:
            w = rng.uniform(0.06, 0.075)
            tilt = rng.uniform(-0.12, 0.12)
            z = rng.choice((-0.02, 0.02))
            c = V(x + w / 2, y - 0.07, z)
            tbox(c, V(math.cos(tilt), math.sin(tilt), 0), V(-math.sin(tilt), math.cos(tilt), 0), Z, (w, 0.06, 0.008),
                 "Ema")
            sgn = 1 if z > 0 else -1
            for j in range(2):
                tbox(c + V(0, 0.01 - j * 0.017, sgn * 0.005), V(math.cos(tilt), math.sin(tilt), 0),
                     V(-math.sin(tilt), math.cos(tilt), 0), Z, (w * rng.uniform(0.4, 0.7), 0.004, 0.005), "Scrib")
            polytube([c + V(0, 0.03, 0), V(c.x, y, 0)], 0.002, "Ribbon", segs=3)
            x += w + 0.008


# Kepulauan Kereta Kenangan: dari model ini kini hanya isi Terminal Senja
# yang dipakai. Penanda momen pindah ke penanda.py (Tahap 4); Prasasti,
# Tugu, Papan, LenteraJalan, Jembatan, Gerbang dan Patok lama (fungsinya
# tetap di atas) tidak lagi dipanggang.
PROPS = [("TerasLantai", teras_lantai, 11.0, 0.0), ("BangkuSenja", bangku_senja, 15.0, 0.0),
          ("PrasastiLulus", prasasti_lulus, 16.5, 0.0), ("RakEma", rak_ema, 18.0, 0.0)]
build_bake_export(PROPS, "linimasa", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.6,
                  ao_distance=0.3, ao_strength=0.8, normal_res=1024)  # 1024: hemat GPU
