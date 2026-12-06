"""
Taman Jepang Peta (kota pulih), dimodel di Blender dengan standar arsip.py,
menggantikan versi kit di components/taman/peta/town/garden.jsx dan
town/street.jsx. Yang bergerak atau menyala tetap di kode: air tsukubai dan
tempayan, tetes pancuran, inti cahaya lentera, bola lampu untai, koi, riak.

Properti per grup (koordinat lokal grup di halaman):
- Toro: lentera batu kasuga (prop_kit), berlumut; inti cahaya tetap kode.
- Jizo: arca jizo batu dengan topi dan bib rajut merah (ada yang merawat),
  tangan menangkup, mata terpejam, dua batu kecil ditumpuk di depannya.
- Tsukubai: batu tempayan alam berlubang, pancuran bambu (kakei) bertiang,
  gayung bambu di bibir, batu depan, kerikil sungai, lumut.
- Tempayan: tempayan burung batu berukir kelopak teratai, seekor burung
  gereja hinggap di bibirnya.
- Bambu: empat batang beruas dengan pelepah, ranting dan daun lanset,
  satu batang tua menguning, rebung dan daun gugur.
- Papan: papan kanban beratap dengan coretan kuas abstrak (bukan tulisan).

Properti tersebar (koordinat dunia Peta, mesh di titik nol):
- BatuJalan: jalur batu kali (tiap lempeng kit jadi gugus batu berpasir).
- Pijakan: empat batu pijakan pipih alam dengan tepi berlumut.
- BatuTepi: tujuh batu berlumut di tepi telaga.
- Teratai: daun teratai bertakik, bunga teratai berlapis, kuncup.
- EkorKucing: rumpun ekor kucing dengan daun pita melengkung.
- KabelLampu: kabel untai lampu yang melengkung dan fitting tiap bola.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/peta_taman.py -- \\
      [--out public/models] [--res 4096] [--samples 128] [--stats 1]
"""
import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 4096))
SAMPLES = int(arg("--samples", 128))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403

K.PAL.update({
    "JizoStone": ("#8d877c", "stone"), "JizoShade": ("#5e5a52", "stone"), "RedCloth": ("#b4312b", "cloth"),
    "Basin": ("#6f6b62", "stone"), "Pebble": ("#8a8478", "stone"), "PebbleDark": ("#5f5a52", "stone"),
    "Sand": ("#a8987c", "stone"), "Slate": ("#8a8070", "stone"), "Cobble": ("#9a8d78", "stone"),
    "BambooOld": ("#b09a5e", "plain"), "Sheath": ("#8a6a44", "cloth"), "BambooLeaf": ("#6f8f3e", "plain"),
    "BambooLeafDry": ("#a89a5a", "plain"),
    "Pad": ("#4a7440", "plain"), "PadUnder": ("#7a5a48", "plain"), "LotusPetal": ("#f2c4cc", "petal"),
    "LotusTip": ("#e48a9e", "petal"), "LotusCore": ("#e0bc50", "plain"), "LotusBud": ("#e9a2b2", "petal"),
    "Reed": ("#6f8248", "plain"), "ReedDry": ("#9a9258", "plain"), "CattailHead": ("#6e4526", "cloth"),
    "SignWood": ("#8a5e3a", "wood_v"), "SignDark": ("#4a3020", "wood_h"), "Ink": ("#2a1a10", "plain"),
    "Wire": ("#2a2622", "metal"), "Socket": ("#4a423a", "metal"),
    "BirdBrown": ("#7a5434", "cloth"), "BirdCream": ("#d8c8a8", "cloth"), "BirdDark": ("#2e241c", "plain"),
})


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def rot_y(v0, ang, centre):
    """Rotate verts made since index v0 about the three.js y axis through `centre` (three.js rotation.y)."""
    bm.verts.ensure_lookup_table()
    cx, cz = centre[0], centre[2]
    ca, sa = math.cos(ang), math.sin(ang)
    for i in range(v0, len(bm.verts)):
        v = bm.verts[i]
        x, z = v.co.x - K.OFF[0] - cx, -v.co.y - cz
        x2, z2 = x * ca + z * sa, -x * sa + z * ca
        v.co.x, v.co.y = x2 + cx + K.OFF[0], -(z2 + cz)


def lumpy(v0, centre, amt, rng, freq=7.0):
    """Radial low-frequency lumps on verts since v0 (three.js xz plane round `centre`)."""
    bm.verts.ensure_lookup_table()
    ph = [rng.uniform(0, 6.28) for _ in range(3)]
    for i in range(v0, len(bm.verts)):
        v = bm.verts[i]
        x, z, y = v.co.x - K.OFF[0] - centre[0], -v.co.y - centre[2], v.co.z
        a = math.atan2(z, x)
        k = 1 + amt * (math.sin(a * 3 + ph[0]) * 0.6 + math.sin(a * 5 + y * freq + ph[1]) * 0.4)
        v.co.x = K.OFF[0] + centre[0] + x * k
        v.co.y = -(centre[2] + z * k)


def nverts():
    return len(bm.verts)


def moss_tuft(c, r, rng, m="Moss"):
    ball(c, r, m, sub=1, squash=(1.3, 0.4, 1.1), rng=rng, rough=0.25)


def blade(base, direction, length, width, droop, m, rng, segs=5, want=None):
    """Long ribbon leaf from base along direction, bending down by droop (fraction of length)."""
    d = Vector(direction).normalized()
    side = d.cross(Vector((0, 1, 0)))
    if side.length < 1e-3:
        side = Vector((1, 0, 0))
    side.normalize()
    rows = []
    for i in range(segs + 1):
        t = i / segs
        p = Vector(base) + d * length * t + Vector((0, -droop * length * t * t, 0))
        w = width * (1 - t ** 1.6) * (0.6 + 0.4 * math.sin(math.pi * min(1.0, t * 1.4 + 0.15)))
        rows.append([p - side * w * 0.5, p + side * w * 0.5])
    up = side.cross(d)
    surf(rows, m, want or tuple(up if up.y >= 0 else -up))


def lance_leaf(base, d, L, W, m, droop=0.25):
    """Lanceolate leaf (bamboo): pointed both ends, widest at a third, slightly drooping."""
    d = Vector(d).normalized()
    side = d.cross(Vector((0, 1, 0)))
    if side.length < 1e-3:
        side = Vector((1, 0, 0))
    side.normalize()
    pts_l, pts_r = [], []
    for i in range(6):
        t = i / 5
        p = Vector(base) + d * L * t + Vector((0, -droop * L * t * t, 0))
        w = W * math.sin(math.pi * t ** 0.7) * 0.5
        pts_l.append(p - side * w)
        pts_r.append(p + side * w)
    rows = [[a, b] for a, b in zip(pts_l, pts_r)]
    surf(rows, m, (0, 1, 0))


# --------------------------------------------------------------------------
# group props (local coordinates)
# --------------------------------------------------------------------------
def toro(rng):
    kasuga_lantern(1.0, random.Random(7))


def jizo(rng):
    rng = random.Random(3)
    # Rough round base stone.
    v0 = nverts()
    tlathe([(0.0, 0.0), (0.145, 0.0), (0.142, 0.06), (0.128, 0.082), (0.0, 0.086)], (0, 0, 0), Y, "Granite", segs=14,
           cap=False)
    lumpy(v0, (0, 0, 0), 0.05, rng)
    # Robe: a carved column, hem ridge, slightly flattened front to back.
    v0 = nverts()
    tlathe([(0.0, 0.084), (0.1, 0.084), (0.104, 0.1), (0.098, 0.112), (0.1, 0.17), (0.094, 0.25), (0.082, 0.32),
            (0.06, 0.355), (0.038, 0.37), (0.0, 0.372)], (0, 0, 0), Y, "JizoStone", segs=18, cap=False)
    bm.verts.ensure_lookup_table()
    for i in range(v0, nverts()):
        bm.verts[i].co.y *= 0.88
    # Robe folds: shallow ridges down the front and sides.
    for a in (-0.9, -0.35, 0.35, 0.9, 2.4, -2.4):
        pts = [(math.sin(a) * r, y, math.cos(a) * r * 0.88) for r, y in ((0.096, 0.11), (0.097, 0.18), (0.09, 0.26),
                                                                         (0.078, 0.32))]
        polytube(pts, 0.006, "JizoStone", segs=4)
    # Hands together in prayer, sleeves either side.
    ball((0, 0.27, 0.083), 0.028, "JizoStone", sub=2, squash=(0.8, 1.25, 0.7))
    for sx in (-1, 1):
        ball((sx * 0.045, 0.255, 0.07), 0.03, "JizoStone", sub=1, squash=(1.0, 0.9, 0.8))
    # Head with long ear lobes, closed eyes, small mouth.
    ball((0, 0.43, 0), 0.082, "JizoStone", sub=3, squash=(1.0, 1.04, 0.95))
    for sx in (-1, 1):
        ball((sx * 0.078, 0.42, 0.0), 0.02, "JizoStone", sub=1, squash=(0.5, 1.6, 0.8))
        polytube([(sx * 0.045, 0.437, 0.071), (sx * 0.03, 0.432, 0.076), (sx * 0.014, 0.437, 0.077)], 0.0035,
                 "JizoShade", segs=4)
    polytube([(-0.012, 0.398, 0.078), (0.0, 0.395, 0.08), (0.012, 0.398, 0.078)], 0.003, "JizoShade", segs=4)
    ball((0, 0.415, 0.08), 0.009, "JizoStone", sub=1)
    # Knitted red bonnet and bib.
    ball((0, 0.462, -0.005), 0.088, "RedCloth", sub=2, squash=(1.0, 0.72, 1.0), rng=rng, rough=0.03)
    tlathe([(0.089, 0.43), (0.093, 0.44), (0.09, 0.452)], (0, 0, -0.005), Y, "RedCloth", segs=20)
    # Bib: tied at the neck, hangs over the chest to just above the hands, rounded hem.
    rows = []
    for i in range(6):
        t = i / 5
        r = 0.074 + 0.03 * t
        row = []
        for j in range(11):
            u = -1 + 2 * j / 10
            a = u * (1.25 - 0.25 * t)
            hem = 0.022 * (1 - u * u) if i == 5 else 0.0
            y = 0.368 - 0.062 * t - hem
            row.append(Vector((math.sin(a) * r, y, math.cos(a) * r * 0.9 + 0.006 + 0.012 * t)))
        rows.append(row)
    surf(rows, "RedCloth", (0, 0, 1))
    surf([[p - Vector((0, 0, 0.004)) for p in r] for r in rows], "RedCloth", (0, 0, -1))
    # Two pebbles stacked in front (an offering), moss on the base and shoulders.
    rock((0.07, 0.0, 0.17), (0.04, 0.035, 0.025), "Pebble", rng, sub=2, rough=0.1, flat=0.6)
    rock((0.072, 0.03, 0.17), (0.026, 0.022, 0.017), "PebbleDark", rng, sub=2, rough=0.1, flat=0.6)
    for k in range(7):
        a = rng.uniform(0, math.tau)
        moss_tuft((math.cos(a) * 0.13, 0.07, math.sin(a) * 0.13), rng.uniform(0.018, 0.03), rng)
    moss_tuft((-0.05, 0.345, -0.03), 0.02, rng)


def tsukubai(rng):
    rng = random.Random(5)
    # Natural basin stone with a hollow bowl (water disc from the page sits inside at y .235).
    v0 = nverts()
    tlathe([(0.21, 0.0), (0.265, 0.05), (0.258, 0.17), (0.222, 0.242), (0.185, 0.256), (0.168, 0.244),
            (0.13, 0.215), (0.06, 0.2), (0.0, 0.198)], (0, 0, 0), Y, "Basin", segs=24, cap=False)
    lumpy(v0, (0, 0, 0), 0.07, rng, freq=11)
    # River pebble bed round it, front stone, side stone.
    for k in range(34):
        a = rng.uniform(0, math.tau)
        rr = rng.uniform(0.3, 0.52)
        rock((math.cos(a) * rr, 0.0, math.sin(a) * rr), (rng.uniform(0.022, 0.04),) * 2 + (0.018,),
             rng.choice(["Pebble", "Pebble", "PebbleDark"]), rng, sub=1, rough=0.15, flat=0.5)
    rock((0.05, 0.0, 0.52), (0.2, 0.15, 0.05), "Slate", rng, sub=3, rough=0.06, flat=0.7)
    rock((0.38, 0.0, 0.2), (0.12, 0.1, 0.11), "Granite", rng, sub=2, rough=0.14, flat=0.4)
    # Kakei: bamboo post with a forked top and the spout pipe running down to the bowl.
    bamboo((-0.35, 0.0, 0.0), (-0.35, 0.56, 0.0), 0.028, nodes=2, m="BambooOld", segs=10)
    bamboo((-0.38, 0.0, 0.05), (-0.38, 0.47, 0.05), 0.022, nodes=1, m="BambooOld", segs=10)
    bamboo((-0.4, 0.52, 0.02), (-0.075, 0.335, 0.0), 0.021, nodes=1, m="Bamboo", segs=10, cap=False)
    # Tie of palm rope at the fork.
    tlathe([(0.04, 0.47), (0.042, 0.485), (0.04, 0.5)], (-0.36, 0, 0.025), Y, "Sheath", segs=10)
    # Hishaku ladle resting across the rim.
    polytube([(0.16, 0.262, -0.14), (0.0, 0.262, -0.02), (-0.12, 0.262, 0.1)], 0.0055, "BambooOld", segs=5)
    tlathe([(0.0, 0.0), (0.028, 0.0), (0.03, 0.045), (0.027, 0.048)], (0.18, 0.24, -0.16), Y, "BambooOld", segs=12)
    # Moss along the rim and the stones' feet.
    for k in range(10):
        a = rng.uniform(0, math.tau)
        moss_tuft((math.cos(a) * 0.24, rng.choice((0.03, 0.2)), math.sin(a) * 0.24), rng.uniform(0.02, 0.035), rng)


def tempayan(rng):
    rng = random.Random(9)
    # One carved profile: plinth, waisted column, cup with a recessed bowl (page water at y .575, r .26).
    v0 = nverts()
    tlathe([(0.27, 0.0), (0.27, 0.045), (0.24, 0.062), (0.228, 0.112), (0.16, 0.132), (0.118, 0.158), (0.1, 0.24),
            (0.098, 0.31), (0.108, 0.39), (0.13, 0.418), (0.2, 0.44), (0.29, 0.5), (0.33, 0.555), (0.334, 0.585),
            (0.31, 0.596), (0.285, 0.588), (0.25, 0.565), (0.15, 0.538), (0.0, 0.53)], (0, 0, 0), Y, "Granite",
           segs=28, cap=False)
    lumpy(v0, (0, 0, 0), 0.012, rng)
    # Lotus petals carved under the cup and a bead ring on the column.
    for k in range(14):
        a = k * math.tau / 14
        ball((math.cos(a) * 0.205, 0.455, math.sin(a) * 0.205), 0.05, "Granite", sub=1, squash=(1.0, 0.45, 0.55))
    for k in range(12):
        a = k * math.tau / 12 + 0.2
        ball((math.cos(a) * 0.104, 0.24, math.sin(a) * 0.104), 0.014, "Granite", sub=1)
    # Lichen and moss.
    for k in range(8):
        a = rng.uniform(0, math.tau)
        moss_tuft((math.cos(a) * 0.25, rng.choice((0.05, 0.12)), math.sin(a) * 0.25), rng.uniform(0.02, 0.035), rng)
    # A sparrow perched on the rim, looking at the water.
    bx, bz, by = 0.3, 0.06, 0.6
    ball((bx, by + 0.03, bz), 0.032, "BirdBrown", sub=2, squash=(1.0, 0.85, 1.45))
    ball((bx - 0.004, by + 0.022, bz + 0.012), 0.024, "BirdCream", sub=1, squash=(0.9, 0.8, 1.2))
    ball((bx - 0.012, by + 0.068, bz - 0.03), 0.02, "BirdBrown", sub=2)
    tlathe([(0.006, 0.0), (0.0, 0.016)], (bx - 0.02, by + 0.064, bz - 0.048), Vector((-0.4, -0.2, -1)).normalized(),
           "BirdDark", segs=5)
    for sx in (-1, 1):
        ball((bx - 0.012 + sx * 0.015, by + 0.074, bz - 0.04), 0.004, "BirdDark", sub=0)
    poly([Vector((bx + 0.01, by + 0.03, bz + 0.04)), Vector((bx + 0.025, by + 0.045, bz + 0.09)),
          Vector((bx - 0.005, by + 0.045, bz + 0.095))], "BirdDark", want=(0, 1, 0))
    for sx in (-1, 1):
        polytube([(bx + sx * 0.01, by + 0.005, bz), (bx + sx * 0.01, by - 0.004, bz - 0.004)], 0.0025, "BirdDark",
                 segs=4)


def bambu(rng):
    rng = random.Random(13)
    defs = [((0, 0, 0), 1.8, 0.04, "Bamboo"), ((0.18, 0, 0.08), 1.6, -0.05, "Bamboo"),
            ((-0.12, 0, 0.15), 1.95, 0.03, "BambooOld"), ((0.06, 0, -0.14), 1.7, -0.03, "Bamboo")]
    for (o, h, tilt, m) in defs:
        d = Vector((-math.sin(tilt * 0.7), math.cos(tilt), math.sin(tilt))).normalized()
        a = Vector(o)
        b = a + d * h
        nodes = int(h / 0.28)
        bamboo(a, b, 0.042, nodes=nodes, m=m, node="BambooNode", segs=12, cap=True)
        # Papery sheaths at the lowest nodes.
        for i in (1, 2):
            p = a + d * (h * i / (nodes + 1))
            tlathe([(0.05, 0.0), (0.047, 0.07), (0.03, 0.12)], p, d, "Sheath", segs=10)
        # Branches with leaf sprays from the upper nodes.
        for i in range(nodes - 2, nodes + 1):
            p = a + d * (h * i / (nodes + 1))
            for s in range(2):
                ang = rng.uniform(0, math.tau)
                bd = Vector((math.cos(ang), rng.uniform(0.35, 0.8), math.sin(ang))).normalized()
                L = rng.uniform(0.18, 0.3)
                tip = p + bd * L
                polytube([p, p + bd * L * 0.5 + Vector((0, 0.01, 0)), tip], 0.006, "BambooNode", segs=4)
                for k in range(5):
                    q = p + bd * L * (0.45 + 0.13 * k)
                    la = ang + rng.uniform(-1.4, 1.4)
                    ld = Vector((math.cos(la), rng.uniform(-0.5, 0.1), math.sin(la)))
                    lance_leaf(q, ld, rng.uniform(0.11, 0.16), rng.uniform(0.022, 0.03),
                               "BambooLeafDry" if rng.random() < 0.1 else "BambooLeaf", droop=0.35)
        # Top spray.
        for k in range(6):
            la = rng.uniform(0, math.tau)
            lance_leaf(b, Vector((math.cos(la), rng.uniform(-0.2, 0.4), math.sin(la))), rng.uniform(0.12, 0.17),
                       0.026, "BambooLeaf", droop=0.3)
    # Young shoots and fallen leaves.
    for (x, z, hh) in ((0.25, -0.12, 0.14), (-0.22, -0.05, 0.1)):
        tlathe([(0.035, 0.0), (0.03, hh * 0.4), (0.018, hh * 0.8), (0.0, hh)], (x, 0, z), Y, "Sheath", segs=10)
    for k in range(18):
        a = rng.uniform(0, math.tau)
        rr = rng.uniform(0.1, 0.45)
        c = Vector((math.cos(a) * rr, 0.004, math.sin(a) * rr))
        la = rng.uniform(0, math.tau)
        lance_leaf(c, Vector((math.cos(la), 0, math.sin(la))), rng.uniform(0.09, 0.13), 0.022,
                   rng.choice(["BambooLeafDry", "BambooLeafDry", "BambooLeaf"]), droop=0.0)


def papan(rng):
    rng = random.Random(17)
    F = frame((0, 0, 0))
    F.box((0, 0.4, 0), (0.06, 0.8, 0.06), "SignWood", bevel=0.006)
    # Board in a frame, with a little gable roof.
    F.box((0, 0.72, 0.05), (0.32, 0.2, 0.022), "SignWood", bevel=0.003)
    for y in (0.625, 0.815):
        F.box((0, y, 0.062), (0.34, 0.016, 0.014), "SignDark", bevel=0.002)
    for x in (-0.162, 0.162):
        F.box((x, 0.72, 0.062), (0.016, 0.2, 0.014), "SignDark", bevel=0.002)
    for sgn in (-1, 1):
        tbox(Vector((0, 0.858, 0.05 + sgn * 0.034)), X, Vector((0, 0.94, -sgn * 0.34)).normalized(),
             Vector((0, sgn * 0.34, 0.94)).normalized(), (0.4, 0.012, 0.075), "SignDark", bevel=0.002)
    F.box((0, 0.88, 0.05), (0.41, 0.014, 0.02), "SignDark", bevel=0.002)
    # Abstract brush strokes in two columns (reads as a notice, says nothing).
    for col, x in enumerate((0.055, -0.035)):
        y = 0.79
        while y > 0.66:
            L = rng.uniform(0.012, 0.03)
            w = rng.uniform(0.004, 0.007)
            dx = rng.uniform(-0.012, 0.012)
            poly([Vector((x + dx - 0.012, y, 0.0625)), Vector((x + dx + 0.012, y + 0.002, 0.0625)),
                  Vector((x + dx + 0.012, y - w, 0.0625)), Vector((x + dx - 0.012, y - w - 0.002, 0.0625))],
                 "Ink", want=(0, 0, 1))
            if rng.random() < 0.5:
                poly([Vector((x + dx, y + 0.004, 0.0626)), Vector((x + dx + w, y + 0.004, 0.0626)),
                      Vector((x + dx + w, y - L, 0.0626)), Vector((x + dx, y - L, 0.0626))], "Ink", want=(0, 0, 1))
            y -= L + rng.uniform(0.008, 0.014)
    # Stones wedged at the foot, a moss tuft.
    for k in range(4):
        a = k * math.tau / 4 + 0.4
        rock((math.cos(a) * 0.06, 0.0, math.sin(a) * 0.06), (0.035, 0.03, 0.03), "Granite", rng, sub=1, rough=0.15,
             flat=0.4)
    moss_tuft((0.05, 0.02, 0.03), 0.025, rng)


# --------------------------------------------------------------------------
# scattered props (Peta world coordinates)
# --------------------------------------------------------------------------
def cobble_defs(start, end, count, skip_near_end=0.0):
    sx, _, sz = start
    ex, _, ez = end
    out = []
    for i in range(1, count + 1):
        t = i / (count + 1)
        if math.hypot(ex - sx, ez - sz) * (1 - t) < skip_near_end:
            continue
        out.append(((sx + (ex - sx) * t, sz + (ez - sz) * t), ((i * 37) % 360) * math.pi / 180,
                    0.9 + ((i * 13) % 5) * 0.07))
    return out


COBBLES = (cobble_defs((-0.5, 0, -0.5), (-6.5, 0, -1), 6, 2.0) + cobble_defs((0.5, 0, -0.5), (6.5, 0, -1), 6, 3.5)
           + cobble_defs((0, 0, 0.5), (0, 0, 7.5), 7))


def batu_jalan(rng):
    rng = random.Random(19)
    for (x, z), rot, s in COBBLES:
        v0 = nverts()
        # Sand bed, then 5-7 rounded river stones set into it.
        rock((x, 0.0, z), (0.25 * s, 0.2 * s, 0.012), "Sand", rng, sub=2, rough=0.08, flat=0.7)
        n = rng.randint(5, 7)
        for k in range(n):
            u = rng.uniform(-0.15, 0.15) * s
            w = rng.uniform(-0.11, 0.11) * s
            sz = rng.uniform(0.06, 0.09) * s
            rock((x + u, 0.0, z + w), (sz, sz * rng.uniform(0.7, 0.95), rng.uniform(0.02, 0.032)),
                 rng.choice(["Cobble", "Cobble", "Pebble", "Slate"]), rng, sub=2, rough=0.1, flat=0.55)
        if rng.random() < 0.6:
            moss_tuft((x + rng.uniform(-0.1, 0.1), 0.01, z + rng.uniform(-0.08, 0.08)), 0.02, rng)
        rot_y(v0, rot, (x, 0, z))


STEPS = [((-4.7, 1.65), 0.4, 1.0), ((-4.05, 1.78), -0.2, 0.95), ((-3.4, 1.92), 0.6, 1.05), ((-2.8, 2.08), -0.3, 0.95)]


def pijakan(rng):
    rng = random.Random(23)
    for (x, z), rot, s in STEPS:
        v0 = nverts()
        rock((x, 0.0, z), (0.29 * s, 0.24 * s, 0.05), "Slate", rng, sub=3, rough=0.05, flat=0.75)
        for k in range(5):
            a = rng.uniform(0, math.tau)
            moss_tuft((x + math.cos(a) * 0.27 * s, 0.012, z + math.sin(a) * 0.22 * s), rng.uniform(0.02, 0.03), rng)
        rot_y(v0, rot, (x, 0, z))


def rim_defs():
    out = []
    for i in range(7):
        ang = i / 7 * math.tau + 0.4
        r = 1.72 + ((i * 11) % 4) * 0.04
        out.append(((-7 + math.cos(ang) * r, -1 + math.sin(ang) * r),
                    (0.28 + ((i * 13) % 5) * 0.05, 0.18 + ((i * 17) % 5) * 0.04, 0.32 + ((i * 19) % 5) * 0.06),
                    ((i * 29) % 360) * math.pi / 180))
    return out


def batu_tepi(rng):
    rng = random.Random(29)
    for (x, z), (s0, s1, s2), rot in rim_defs():
        v0 = nverts()
        # Kit: rock of radius .5 scaled by (2 s0, 2.4 s1, 2 s2), centre at y .04.
        rock((x, -0.06, z), (s0, s2, s1 * 1.2), rng.choice(["Rock0", "Rock1"]), rng, sub=3, rough=0.14, flat=0.25)
        for k in range(rng.randint(3, 5)):
            u, w = rng.uniform(-0.5, 0.5) * s0, rng.uniform(-0.5, 0.5) * s2
            moss_tuft((x + u, -0.06 + s1 * 1.2 * 0.85, z + w), rng.uniform(0.04, 0.07), rng)
        rot_y(v0, rot, (x, 0, z))


LOTUS = [((-5.85, -0.85), 0.28, True), ((-5.6, -0.3), 0.22, False), ((-6.2, -0.2), 0.2, False),
         ((-5.9, 0.2), 0.24, False), ((-6.4, -1.4), 0.25, True), ((-5.7, -1.3), 0.21, False),
         ((-7.2, -0.5), 0.23, False)]
WATER_Y = 0.34


def lily_pad(x, z, r, rng, y=WATER_Y):
    """Notched pad, rim curled up a touch, wavy edge, pale underside."""
    notch = rng.uniform(0, math.tau)
    n = 18
    c = Vector((x, y + 0.004, z))
    rim = []
    for i in range(n + 1):
        a = notch + 0.22 + (math.tau - 0.44) * i / n
        rr = r * (1 + 0.04 * math.sin(i * 2.3))
        rim.append(Vector((x + math.cos(a) * rr, y + 0.012 + 0.006 * math.sin(i * 1.7), z + math.sin(a) * rr)))
    mid = [c + (p - c) * 0.55 + Vector((0, -0.003, 0)) for p in rim]
    surf([[c] * len(rim), mid, rim], "Pad", (0, 1, 0))
    surf([[c - Vector((0, 0.003, 0))] * len(rim), [p - Vector((0, 0.003, 0)) for p in mid],
          [p - Vector((0, 0.003, 0)) for p in rim]], "PadUnder", (0, -1, 0))


def lotus_flower(x, z, s, rng, y=WATER_Y):
    c = Vector((x, y + 0.01, z))
    for layer, (n, L, lift, m) in enumerate(((8, 0.11, 0.35, "LotusPetal"), (8, 0.095, 0.75, "LotusPetal"),
                                             (6, 0.075, 1.15, "LotusTip"))):
        off = layer * 0.4
        for k in range(n):
            a = off + k * math.tau / n
            d = Vector((math.cos(a), 0, math.sin(a)))
            sd = Vector((-d.z, 0, d.x))
            up = Vector((0, 1, 0))
            dirv = (d * math.cos(lift) + up * math.sin(lift)).normalized()
            base = c + d * 0.012 * s
            tip = base + dirv * L * s + up * 0.01 * s
            m1 = base + dirv * L * s * 0.45
            w = L * s * 0.32
            surf([[base, base], [m1 - sd * w, m1 + sd * w], [tip, tip]], m, tuple(d * 0.3 + up))
    tlathe([(0.0, 0.0), (0.024 * s, 0.0), (0.026 * s, 0.022 * s), (0.0, 0.024 * s)], c, Y, "LotusCore", segs=10)


def teratai(rng):
    rng = random.Random(31)
    for (x, z), r, bloom in LOTUS:
        lily_pad(x, z, r, rng)
        # A small young pad beside it (was a dark disc in the kit).
        a = rng.uniform(0, math.tau)
        lily_pad(x + math.cos(a) * r * 0.9, z + math.sin(a) * r * 0.9, r * 0.32, rng, y=WATER_Y - 0.002)
        if bloom:
            lotus_flower(x, z, 1.0, rng, y=WATER_Y + 0.012)
            # A bud on its stem nearby.
            bx, bz = x - r * 0.8, z + r * 0.4
            polytube([(bx, WATER_Y, bz), (bx + 0.01, WATER_Y + 0.08, bz), (bx + 0.012, WATER_Y + 0.14, bz)], 0.005,
                     "Reed", segs=4)
            ball((bx + 0.012, WATER_Y + 0.17, bz), 0.03, "LotusBud", sub=2, squash=(0.75, 1.3, 0.75))


CATTAILS = [((-5.45, -0.5), 3, 1), ((-5.7, 0.05), 4, 2), ((-5.95, 0.4), 3, 3), ((-6.6, 0.55), 4, 4),
            ((-7.2, 0.55), 3, 5), ((-7.8, 0.25), 3, 6)]


def ekor_kucing(rng):
    rng = random.Random(37)
    for (cx, cz), count, seed in CATTAILS:
        for j in range(count):
            k = j + seed * 7
            ox = ((k * 37) % 5) * 0.04 - 0.08
            oz = ((k * 53) % 5) * 0.04 - 0.08
            h = 0.45 + ((k * 13) % 4) * 0.08
            tilt = ((k * 17) % 5) * 0.03 - 0.06
            d = Vector((-math.sin(tilt * 0.6), math.cos(tilt), math.sin(tilt))).normalized()
            base = Vector((cx + ox, 0.0, cz + oz))
            top = base + d * h
            polytube([base, base + d * h * 0.5, top], 0.007, "Reed", segs=5, r_end=0.005)
            tlathe([(0.0, 0.0), (0.02, 0.008), (0.024, 0.03), (0.024, 0.1), (0.02, 0.125), (0.0, 0.13)], top, d,
                   "CattailHead", segs=10)
            polytube([top + d * 0.13, top + d * 0.19], 0.003, "ReedDry", segs=4, r_end=0.001)
        # Ribbon leaves, arching out.
        for k in range(count * 3):
            a = rng.uniform(0, math.tau)
            dd = Vector((math.cos(a) * 0.35, 1.0, math.sin(a) * 0.35))
            blade((cx + rng.uniform(-0.06, 0.06), 0.0, cz + rng.uniform(-0.06, 0.06)), dd, rng.uniform(0.35, 0.6),
                  0.022, rng.uniform(0.15, 0.4), "ReedDry" if rng.random() < 0.2 else "Reed", rng, segs=6)


STRANDS = [((-9, 2.2, -6), (-5, 2.1, -9), 6), ((6, 2.0, 6), (10, 2.2, 3), 7), ((-2, 2.0, 9), (4, 2.2, 9), 7)]


def kabel_lampu(rng):
    for (s, e, n) in STRANDS:
        s, e = Vector(s), Vector(e)
        pts = []
        for i in range(25):
            t = i / 24
            p = s + (e - s) * t
            p.y -= math.sin(t * math.pi) * 0.15
            pts.append(p + Vector((0, 0.045, 0)))
        polytube(pts, 0.004, "Wire", segs=5)
        for i in range(n):
            t = (i + 1) / (n + 1)
            p = s + (e - s) * t
            p.y -= math.sin(t * math.pi) * 0.15
            tlathe([(0.016, 0.0), (0.016, 0.022), (0.006, 0.03), (0.003, 0.045)], p + Vector((0, 0.028, 0)), Y,
                   "Socket", segs=8, cap=True)


PROPS = [
    ("Toro", toro, 0.0, 0.0), ("Jizo", jizo, 2.0, 0.0), ("Tsukubai", tsukubai, 4.0, 0.0),
    ("Tempayan", tempayan, 6.0, 0.0), ("Bambu", bambu, 8.0, 0.0), ("Papan", papan, 10.0, 0.0),
    ("BatuJalan", batu_jalan, 40.0, 0.0), ("Pijakan", pijakan, 70.0, 0.0), ("BatuTepi", batu_tepi, 100.0, 0.0),
    ("Teratai", teratai, 130.0, 0.0), ("EkorKucing", ekor_kucing, 160.0, 0.0),
    ("KabelLampu", kabel_lampu, 190.0, 0.0),
]
build_bake_export(PROPS, "peta-taman", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.6,
                  ao_distance=0.3, ao_strength=0.8, normal_res=2048)
