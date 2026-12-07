"""
Penanda momen Kereta Kenangan (Tahap 4), gaya Jepang lama, standar arsip.py.
Letaknya diatur components/taman/peta/linimasa/layout.js (buildLinimasa); di
sini hanya bentuknya. Semua potongan berpangkal di kaki, muka menghadap +z
lokal (ke tengah pulau). Eli tidak pernah digambar.

- PatokKM100..400: patok batu jalan (dōhyō) untuk show ke-100..400: tiang
  granit persegi berkepala limas di atas dua lapis alas, angka show diukir
  tegak (tategaki) di muka, "SHOW" di atasnya, tahunnya di sisi kiri; bunga
  dari penggemar dan lumut di kakinya.
- PapanPoster: papan pengumuman kayu (kōsatsu) beratap pelana papan untuk
  rilisan/program. Kertas washi polos ditempel pasak bambu; tulisannya
  digambar kode dari data linimasa (POSTER di Linimasa.jsx: tengah
  (-0,06, 0,5), 0,3 × 0,34, muka kertas di z 0,0205).
- PapanJadwal: papan jadwal bercat putih berpita gelap dengan topi hujan,
  di dua kaki, lentera kertas tergantung di lengan kanan (badan menyala dari
  kode). Tulisan dari kode (JADWAL: tengah (0, 0,56), 0,42 × 0,32, muka di
  z 0,0195).
- DaiLentera: tempat Lentera Harapan di teras Terminal Senja (#WhenThePetalsFall):
  undakan granit, dai kayu kecil yang menampung lentera langit (lenteranya
  digambar kode, duduk di y 0,335), kelopak aprikot gugur di undakan, dan
  papan kecil berukir "LENTERA HARAPAN · menuju lembaran baru".

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/penanda.py -- \\
      [--out public/models] [--res 2048] [--samples 96] [--stats 1]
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
SAMPLES = int(arg("--samples", 96))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403
import stasiun_kit as SK  # noqa: E402,F401
from stasiun_kit import V3, box, chochin, cyl, text_mesh  # noqa: E402

K.PAL.update({
    "Granite": ("#8e897e", "stone"), "GraniteDark": ("#77736a", "stone"), "Inscr": ("#3a3630", "plain"),
    "MossL": ("#5f6e3c", "stone"), "Stem": ("#4f7a34", "plain"), "FlA": ("#f4a8a0", "plain"),
    "FlB": ("#fbd8d8", "plain"), "FlC": ("#fff0d8", "plain"), "FlD": ("#e88a98", "plain"),
    "Ribbon": ("#c84a5a", "cloth"), "Washi": ("#efe4c8", "cloth"), "WashiOld": ("#e4d6b4", "cloth"),
    "Bamboo": ("#b49a5e", "plain"), "LanternPaper": ("#f2e2bc", "cloth"), "Cedar": ("#6a4c34", "wood_v"),
    "CedarH": ("#6a4c34", "wood_h"), "CedarDark": ("#4a3424", "wood_h"), "BoardWhite": ("#ebe3d0", "plaster"),
    "BandDark": ("#2c2622", "plaster"),
    "PetalA": ("#f4c4d0", "plain"), "PetalB": ("#fbe0e6", "plain"), "PetalInk": ("#b04a68", "plain"),
})

YEAR = {100: "2019", 200: "2021", 300: "2024", 400: "2026"}


def bouquet(c, rng, n=5, h=0.09):
    """Small bundle of field flowers tied with a ribbon, leaning on a base."""
    c = Vector(c)
    for _ in range(n):
        a = rng.uniform(-0.5, 0.5)
        tip = c + Vector((math.sin(a) * 0.04, h, rng.uniform(0.02, 0.05)))
        polytube([c, c.lerp(tip, 0.5), tip], 0.0035, "Stem", segs=4)
        col = rng.choice(["FlA", "FlB", "FlC", "FlD"])
        for j in range(5):
            b = j * math.tau / 5
            poly([tip, tip + Vector((math.cos(b) * 0.014, 0.004, math.sin(b) * 0.014)),
                  tip + Vector((math.cos(b + 0.6) * 0.014, 0.004, math.sin(b + 0.6) * 0.014))], col, want=Y)
    tlathe([(0.012, 0.02), (0.012, 0.03)], c, Y, "Ribbon", segs=8)


def moss(rng, pts):
    for (x, y, z, r) in pts:
        ball(V3(x, y, z), r, "MossL", sub=1, squash=(1.3, 0.45, 1.3), rng=rng, rough=0.25)


def footing(x, z, rng):
    rock(V3(x, 0.012, z), (0.05, 0.03, 0.05), "GraniteDark", rng, sub=1, rough=0.15, flat=0.4)


# ------------------------------------------------------------------ patok KM
def patok(n):
    def build(rng):
        rng = random.Random(400 + n)
        # two rough-dressed base courses, slightly off square like hand-cut stone
        box((0.0, 0.035, 0.0), (0.32, 0.07, 0.3), "GraniteDark", bevel=0.012)
        box((0.005, 0.1, 0.0), (0.21, 0.06, 0.2), "Granite", bevel=0.01)
        # square post, gentle taper, low pyramid head
        y0, y1, w0, w1 = 0.13, 0.76, 0.064, 0.058
        for sx, sz, want in ((1, 1, Z), (-1, -1, -Z)):
            poly([V3(-w0, y0, sz * w0), V3(w0, y0, sz * w0), V3(w1, y1, sz * w1), V3(-w1, y1, sz * w1)], "Granite",
                 want=want)
            poly([V3(sx * w0, y0, -w0), V3(sx * w0, y0, w0), V3(sx * w1, y1, w1), V3(sx * w1, y1, -w1)], "Granite",
                 want=X * sx)
        top = V3(0, y1 + 0.05, 0)
        ring_ = [V3(-w1, y1, -w1), V3(w1, y1, -w1), V3(w1, y1, w1), V3(-w1, y1, w1)]
        for a, b in zip(ring_, ring_[1:] + ring_[:1]):
            poly([a, b, top], "GraniteDark", want=(a + b) * 0.5 - V3(0, y1 - 0.05, 0))
        # carved inscription, vertical: SHOW over the stacked digits on the front, the year on the left side
        def wy(y):
            return w0 + (w1 - w0) * (y - y0) / (y1 - y0) + 0.0012
        text_mesh("SHOW", V3(0, 0.665, wy(0.665)), X, Y, Z, 0.026, 0.002, "Inscr")
        for i, ch in enumerate(str(n)):
            y = 0.575 - i * 0.092
            text_mesh(ch, V3(0, y, wy(y)), X, Y, Z, 0.085, 0.002, "Inscr")
        for i, ch in enumerate(YEAR[n]):
            y = 0.6 - i * 0.052
            text_mesh(ch, V3(-wy(y), y, 0), -Z, Y, -X, 0.036, 0.002, "Inscr")
        # flowers left by fans, lichen in the corners, pebbles
        for _ in range(2 + n // 200):
            bouquet(V3(rng.uniform(-0.1, 0.1), 0.07, 0.11 + rng.uniform(0, 0.03)), rng)
        moss(rng, [(rng.uniform(-0.14, 0.14), 0.07, rng.choice((-0.14, 0.14)), rng.uniform(0.015, 0.03))
                   for _ in range(7)])
        moss(rng, [(rng.choice((-0.06, 0.06)), rng.uniform(0.15, 0.4), rng.uniform(-0.05, 0.05), 0.012)
                   for _ in range(4)])
        for _ in range(6):
            a = rng.uniform(0, math.tau)
            rock(V3(math.cos(a) * 0.22, 0.008, math.sin(a) * 0.2), (0.018, 0.012, 0.015), "GraniteDark", rng, sub=1)
    return build


# ------------------------------------------------------------------ papan poster
def gable(x0, x1, zr, ye, yr, depth, m="CedarH", ridge="CedarDark"):
    """Board-roofed gable over x0..x1, ridge at y yr above z 0, eaves at y ye at z ±zr."""
    L = math.hypot(zr, yr - ye)
    for sz in (-1, 1):
        d = V3(0, ye - yr, sz * zr).normalized()
        nrm = X.cross(d) * (-sz)
        if nrm.y < 0:
            nrm = -nrm
        c = V3((x0 + x1) / 2, (yr + ye) / 2, sz * zr / 2) + nrm * (depth / 2)
        tbox(c, X, d, nrm, (x1 - x0, L, depth), m, bevel=0.003)
        for k in range(6):                                   # battens over the board joints
            x = x0 + 0.04 + (x1 - x0 - 0.08) * k / 5
            tbox(V3(x, 0, 0) + V3(0, (yr + ye) / 2, sz * zr / 2) + nrm * (depth + 0.005), X, d, nrm,
                 (0.014, L, 0.01), ridge)
    tbox(V3((x0 + x1) / 2, yr + depth + 0.006, 0), X, Y, Z, (x1 - x0 + 0.02, 0.03, 0.05), ridge, bevel=0.004)


def papan_poster(rng):
    rng = random.Random(431)
    for sx in (-1, 1):
        footing(sx * 0.27, 0.0, rng)
        box((sx * 0.27, 0.43, 0.0), (0.045, 0.86, 0.045), "Cedar", bevel=0.006)
    box((0.0, 0.5, 0.0), (0.56, 0.4, 0.025), "Cedar", bevel=0.005)
    for y in (0.29, 0.71):
        box((0.0, y, 0.016), (0.6, 0.026, 0.014), "CedarDark", bevel=0.003)
    box((0.0, 0.2, 0.0), (0.54, 0.03, 0.03), "CedarDark", bevel=0.004)        # tie rail low down
    gable(-0.38, 0.38, 0.17, 0.82, 0.92, 0.018)
    # the poster (text drawn in code), pinned with bamboo pegs
    box((-0.06, 0.5, 0.0145), (0.3, 0.34, 0.012), "Cedar")                       # backing slat (flat bed)
    box((-0.06, 0.5, 0.0205), (0.3, 0.34, 0.0012), "Washi")
    for dx in (-0.135, 0.135):
        for dy in (-0.155, 0.155):
            cyl(V3(-0.06 + dx, 0.5 + dy, 0.021), Z, 0.006, 0.006, "Bamboo", segs=6)
    # two older blank slips beside it, tilted, one half torn
    for k, (x, y, rot, h) in enumerate(((0.18, 0.56, 0.06, 0.12), (0.17, 0.4, -0.08, 0.08))):
        ex = V3(math.cos(rot), math.sin(rot), 0)
        ey = V3(-math.sin(rot), math.cos(rot), 0)
        tbox(V3(x, y, 0.0145 + 0.001 * k), ex, ey, Z, (0.09, h, 0.0012), "WashiOld")
        cyl(V3(x, y + h / 2 - 0.012, 0.016), Z, 0.005, 0.005, "Bamboo", segs=6)


# ------------------------------------------------------------------ papan jadwal
def papan_jadwal(rng):
    rng = random.Random(441)
    for sx in (-1, 1):
        footing(sx * 0.24, 0.0, rng)
        box((sx * 0.24, 0.41, 0.0), (0.04, 0.82, 0.04), "Cedar", bevel=0.005)
    box((0.0, 0.56, 0.0), (0.46, 0.36, 0.03), "CedarH", bevel=0.005)          # frame
    box((0.0, 0.56, 0.0165), (0.42, 0.32, 0.004), "BoardWhite")
    box((0.0, 0.6875, 0.0185), (0.42, 0.065, 0.002), "BandDark")              # header band
    box((0.0, 0.75, 0.0), (0.56, 0.022, 0.1), "CedarDark", bevel=0.004)         # rain cap, two layers
    box((0.0, 0.768, -0.005), (0.5, 0.016, 0.07), "CedarH", bevel=0.003)
    box((0.0, 0.3, 0.0), (0.48, 0.026, 0.026), "CedarDark", bevel=0.003)
    # lantern arm on the right post
    beam(V3(0.24, 0.8, 0.0), V3(0.37, 0.8, 0.0), 0.022, 0.022, "CedarDark", bevel=0.003)
    beam(V3(0.24, 0.72, 0.0), V3(0.33, 0.8, 0.0), 0.014, 0.014, "CedarDark")
    chochin((0.355, 0.8, 0.0), rng, h=0.1, r=0.04, m="LanternPaper", ribs=5, segs=12)


# ------------------------------------------------------------------ dai lentera
def dai_lentera(rng):
    """Low granite step, a small wooden stand (dai) whose top cradles the sky lantern (lantern itself is
    drawn in code, resting at y 0.335), and a little carved plaque for #WhenThePetalsFall."""
    rng = random.Random(451)
    hexp(V3(0, 0, 0), 0.3, 0.29, 0.0, 0.05, "GraniteDark")
    hexp(V3(0, 0, 0), 0.24, 0.23, 0.05, 0.08, "Granite")
    # stand: four splayed legs, apron, top board with a round opening ring
    for sx in (-1, 1):
        for sz in (-1, 1):
            beam(V3(sx * 0.1, 0.08, sz * 0.1), V3(sx * 0.085, 0.3, sz * 0.085), 0.022, 0.022, "Cedar", bevel=0.003)
    for sz in (-1, 1):
        box((0.0, 0.27, sz * 0.088), (0.2, 0.03, 0.016), "CedarDark", bevel=0.002)
        box((sz * 0.088, 0.27, 0.0), (0.016, 0.03, 0.2), "CedarDark", bevel=0.002)
    box((0.0, 0.31, 0.0), (0.24, 0.02, 0.24), "CedarH", bevel=0.004)
    tlathe([(0.075, 0.0), (0.09, 0.0), (0.09, 0.008), (0.075, 0.008)], V3(0, 0.32, 0), Y, "Bamboo", segs=16,
           smooth=False)
    # fallen petals scattered on the step (pale pink)
    for _ in range(14):
        a = rng.uniform(0, math.tau)
        r = rng.uniform(0.12, 0.27)
        c = V3(math.cos(a) * r, 0.0815 if r < 0.23 else 0.0515, math.sin(a) * r)
        rot = rng.uniform(0, math.tau)
        u = V3(math.cos(rot), 0, math.sin(rot))
        poly([c + u * 0.012, c + u.cross(Y) * 0.007, c - u * 0.01, c - u.cross(Y) * 0.007],
             rng.choice(["PetalA", "PetalB"]), want=Y)
    # plaque on a short post, front-left, facing +z
    px, pz = -0.36, 0.1
    box((px, 0.2, pz), (0.03, 0.4, 0.03), "Cedar", bevel=0.004)
    box((px, 0.42, pz + 0.005), (0.3, 0.13, 0.02), "CedarH", bevel=0.004)
    box((px, 0.42, pz + 0.016), (0.27, 0.1, 0.002), "BoardWhite")
    box((px, 0.495, pz), (0.34, 0.016, 0.06), "CedarDark", bevel=0.003)
    text_mesh("LENTERA HARAPAN", V3(px, 0.448, pz + 0.0175), X, Y, Z, 0.022, 0.0, "Inscr")
    text_mesh("menuju lembaran baru", V3(px, 0.422, pz + 0.0175), X, Y, Z, 0.015, 0.0, "Inscr")
    text_mesh("#WhenThePetalsFall", V3(px, 0.393, pz + 0.0175), X, Y, Z, 0.017, 0.0, "PetalInk")
    for _ in range(5):
        moss(rng, [(rng.uniform(-0.25, 0.25), 0.05, rng.choice((-0.26, 0.26)), rng.uniform(0.012, 0.022))])


PROPS = [(f"PatokKM{n}", patok(n), k * 1.0, 0.0) for k, n in enumerate((100, 200, 300, 400))]
PROPS += [("PapanPoster", papan_poster, 5.0, 0.0), ("PapanJadwal", papan_jadwal, 6.5, 0.0),
          ("DaiLentera", dai_lentera, 8.0, 0.0)]
build_bake_export(PROPS, "penanda", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.6,
                  ao_distance=0.3, ao_strength=0.8, normal_res=1024)
