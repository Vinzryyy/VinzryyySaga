"""
Properti festival Peta (kota pulih), dimodel di Blender dengan standar
arsip.py, menggantikan bagian diam kit kode (components/taman/peta/town/
festivalKit.js, garden.jsx, festival.jsx, MiracleStreetLamps.jsx):

- Yatai0 / Yatai1: gerobak kayu beroda (papan berurat, roda berjari dengan
  ban besi, gagang tarik), atap sirap pelana, bingkai papan nama, tongkat
  noren, tutup dan tali chōchin, dagangan: panggangan arang dengan tusukan
  yakitori (0) atau nampan dango, anglo dan ketel (1).
- Kios0..2: kios pasar dengan tenda kanvas bergaris (merah / merah tua /
  bata) berjumbai kerang, meja papan, peti buah, rak botol dan guci, peti
  cadangan, kesemek kering dan bawang putih tergantung.
- Shoro + Lonceng + Pemukul: menara lonceng kecil (alas batu berubin,
  umpak, tiang kayu, atap genteng kawara, onigawara), bonshō perunggu
  (pita, tonjolan chi, tempat pukul, ryūzu) dan kayu pemukul bertali.
  Lonceng dan pemukul tetap digoyang kode (mesh di koordinat porosnya).
- KohakuTiang: dua bambu dan tali tirai merah-putih.
- Torii: torii Menara Jam (bentuk yang sama), diperkecil 0,28.
- TiangLentera: tiang kayu tali lampion festival (enam, mesh sama).
- TiangLampu: tiang lampu jalan besi tuang (bola kaca tetap kode).

Tetap di kode: kain (noren, tirai, muka papan nama) yang bergoyang angin,
kertas lentera dan bara yang menyala, topeng, asap, lampion tali.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/peta_festival.py -- \\
      [--out public/models] [--res 2048] [--samples 128] [--stats 1]
"""
import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene, face  # noqa: E402
from town_kit import torus as _torus  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 128))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403

K.PAL.update({
    "WDark": ("#3f2716", "wood_v"), "WDarkH": ("#3f2716", "wood_h"), "WMid": ("#5f3d22", "wood_v"),
    "WMidH": ("#5f3d22", "wood_h"), "WAlt": ("#6b4527", "wood_v"), "WLight": ("#86603a", "wood_h"),
    "WPale": ("#a47c4e", "wood_y"), "Core": ("#3a2414", "wood_v"),
    "Shingle0": ("#6e5236", "wood_h"), "Shingle1": ("#58402a", "wood_h"), "Shingle2": ("#87684a", "wood_h"),
    "Ridge0": ("#4a3222", "wood_h"), "Ridge1": ("#5d412b", "wood_h"),
    "Kawara0": ("#565b60", "stone"), "Kawara1": ("#44484c", "stone"), "Kawara2": ("#6b7075", "stone"),
    "KawaraRidge": ("#3c4044", "stone"), "Plinth": ("#8a7d6a", "stone"), "PlinthTile": ("#9a8a6e", "stone"),
    "PlinthTile2": ("#867358", "stone"), "PostBase": ("#8f8270", "stone"),
    "PostWood": ("#5a3a24", "wood_v"), "Iron": ("#2c2622", "metal"), "IronCast": ("#2e2a26", "metal"),
    "Rope": ("#9a8358", "cloth"), "RopeLight": ("#e8dcc0", "cloth"), "Tassel": ("#c8402f", "cloth"),
    "CapBlack": ("#1c1612", "plain"),
    "Clay": ("#4a3f38", "stone"), "Grate": ("#2a2420", "metal"), "Skewer": ("#d9c39a", "wood_h"),
    "Meat": ("#7a3a18", "plain"), "MeatHi": ("#9a5426", "plain"), "Negi": ("#86a24a", "plain"),
    "Plate": ("#efe8da", "plain"), "SaucePot": ("#2a1c14", "plain"), "Brush": ("#c9a46a", "cloth"),
    "Lacquer": ("#3a1c18", "plain"), "LacquerRed": ("#9a2a22", "plain"),
    "DangoG": ("#9cc46a", "plain"), "DangoW": ("#fbf4e6", "plain"), "DangoP": ("#f2a2b6", "plain"),
    "Anglo": ("#5a4a40", "stone"), "Kettle": ("#2e2a28", "metal"), "Cup": ("#c8402f", "plain"),
    "Wrap": ("#e8d8b0", "cloth"),
    "Canvas": ("#efe3c8", "cloth"), "Awn0": ("#a83838", "cloth"), "Awn1": ("#7a3838", "cloth"),
    "Awn2": ("#a85828", "cloth"), "Crate": ("#9a7a50", "wood_h"), "CrateOld": ("#6e5a40", "wood_h"),
    "Orange": ("#e8923a", "plain"), "Apple": ("#b8382c", "plain"), "Greens": ("#5f8a3a", "plain"),
    "Bottle0": ("#3b2a18", "metal"), "Bottle1": ("#2f3b2a", "metal"), "Bottle2": ("#5a4a2a", "metal"),
    "Jar": ("#c79a5c", "stone"), "JarLid": ("#8a5a2a", "wood_h"), "Cork": ("#c9a46a", "plain"),
    "Persimmon": ("#d9772e", "plain"), "Garlic": ("#efe6d2", "plain"),
    "Bronze": ("#4b3a28", "metal"), "BronzeHi": ("#6e5638", "metal"), "Patina": ("#5c8a72", "metal"),
    "Pad": ("#9a7a4c", "metal"), "Striker": ("#7a5c3c", "wood_h"), "StrikerEnd": ("#a08058", "plain"),
    "Bamboo": ("#8a9a52", "plain"), "BambooNode": ("#6c7a3e", "plain"),
    "Vermilion": ("#c4442c", "plain"), "Kuro": ("#211b17", "plain"), "Board": ("#2a2018", "wood_v"),
    "GraniteBase": ("#8a8478", "stone"), "Footing": ("#5a5e6a", "stone_rain"), "Pole": ("#5a3818", "wood_v"),
    "PoleCap": ("#3a2418", "wood_h"), "Wrap2": ("#2a1810", "cloth"),
})


# --------------------------------------------------------------------------
# small helpers
# --------------------------------------------------------------------------
def ring(c, axis, rad, r, m, seg=24, seg2=6):
    _torus(bm, B(c), R(Vector(axis)), rad, r, M(m), seg=seg, seg2=seg2)


def plank(size, c, m, rng, rot=(0.0, 0.0, 0.0), bevel=0.003):
    """Board with a slight random twist so rows of planks do not read as one block."""
    j = (rng.uniform(-0.012, 0.012), rng.uniform(-0.01, 0.01), rng.uniform(-0.012, 0.012))
    F = frame(c, (rot[0] + j[0] * 0.3, rot[1] + j[1] * 0.3, rot[2] + j[2] * 0.3))
    F.box((0, 0, 0), size, m, bevel=bevel)


def cyl(c, r0, r1, h, m, segs=12, cap=True, axis=Y):
    """Cylinder centred at c along axis."""
    a = Vector(axis).normalized()
    tlathe([(r0, 0.0), (r1, h)], Vector(c) - a * (h / 2), a, m, segs=segs, cap=cap)


def since(v0):
    bm.verts.ensure_lookup_table()
    return [bm.verts[i] for i in range(v0, len(bm.verts))]


def scale_since(v0, s):
    ox = K.OFF[0]
    for v in since(v0):
        v.co.x = ox + (v.co.x - ox) * s
        v.co.y *= s
        v.co.z *= s


def rot_y_since(v0, a):
    """Rotate verts (three.js y axis, around the slot origin) by a."""
    ox = K.OFF[0]
    c, s = math.cos(a), math.sin(a)
    for v in since(v0):
        # Blender (x, y) = three (x, -z)
        x, z = v.co.x - ox, -v.co.y
        x2, z2 = x * c + z * s, -x * s + z * c
        v.co.x, v.co.y = ox + x2, -z2


def chochin_hardware(top, h=0.12, r=0.056, cord=0.04):
    """Caps and cord of a paper lantern (the glowing paper itself stays in code)."""
    x, y, z = top
    cy = y - cord - h / 2
    for sy in (-1, 1):
        yy = cy + sy * (h / 2 + 0.004)
        cyl((x, yy, z), r * 0.6, r * 0.58, 0.012, "CapBlack", segs=14)
        ring((x, yy - sy * 0.006, z), Y, r * 0.6, 0.0022, "CapBlack", seg=16, seg2=4)
    polytube([(x, y, z), (x, cy + h / 2 + 0.01, z)], 0.0028, "CapBlack", segs=5)
    ring((x, y + 0.004, z), Z, 0.006, 0.0018, "Iron", seg=10, seg2=4)


def wheel(x, y, z, r, rng):
    ring((x, y, z), X, r, 0.014, "WDarkH", seg=28, seg2=6)
    ring((x, y, z), X, r + 0.012, 0.0055, "Iron", seg=32, seg2=4)
    for k in range(8):
        a = k * math.pi / 8 * 2
        d = Vector((0, math.sin(a), math.cos(a)))
        p0 = Vector((x, y, z)) + d * 0.028
        p1 = Vector((x, y, z)) + d * (r - 0.01)
        beam(p0, p1, 0.011, 0.014, "WMidH" if k % 2 else "WDarkH", up=Vector((1, 0, 0)), bevel=0.002)
    cyl((x, y, z), 0.032, 0.03, 0.055, "WDarkH", segs=12, axis=X)
    ring((x + 0.026, y, z), X, 0.031, 0.004, "Iron", seg=14, seg2=4)
    for k in range(6):
        a = k * math.tau / 6
        ball((x + 0.03, y + math.sin(a) * 0.022, z + math.cos(a) * 0.022), 0.004, "Iron", sub=1)


def crate(c, w, fill, rng, yaw=0.0, tilt=0.0, m="Crate"):
    F = frame(c, (tilt, yaw, 0.0))
    h, d = w * 0.5, w * 0.7
    for s in (-1, 1):
        F.box((0, h * 0.5, s * (d / 2 - 0.005)), (w, h * 0.34, 0.01), m, bevel=0.002)
        F.box((0, h * 0.12, s * (d / 2 - 0.005)), (w, h * 0.24, 0.01), m, bevel=0.002)
        F.box((s * (w / 2 - 0.005), h * 0.32, 0), (0.01, h * 0.64, d - 0.02), m, bevel=0.002)
    F.box((0, 0.005, 0), (w - 0.01, 0.01, d - 0.01), m)
    for sx in (-1, 1):
        for sz in (-1, 1):
            F.box((sx * (w / 2 - 0.012), h * 0.32, sz * (d / 2 - 0.012)), (0.016, h * 0.66, 0.016), "CrateOld")
    if fill:
        col = {"oranges": ["Orange"], "apples": ["Apple", "Apple", "Orange"], "greens": ["Greens"]}[fill]
        n = 0
        for row in range(2):
            rr = 0.022 if fill != "greens" else 0.026
            nx = int((w - 0.02) / (rr * 2))
            nz = int((d - 0.02) / (rr * 2))
            for i in range(nx):
                for k in range(nz):
                    if row and (i + k) % 2:
                        continue
                    p = F.p(-w / 2 + 0.012 + rr + i * rr * 2 + (rr if row else 0) + rng.uniform(-0.003, 0.003),
                            h * 0.45 + row * rr * 1.2,
                            -d / 2 + 0.012 + rr + k * rr * 2 + (rr if row else 0) + rng.uniform(-0.003, 0.003))
                    if row and (abs(p.x) > 99):
                        continue
                    if fill == "greens":
                        ball(p, rr, rng.choice(col), sub=1, squash=(1.0, 0.75, 1.0), rng=rng, rough=0.18)
                    else:
                        ball(p, rr * 0.95, rng.choice(col), sub=1, squash=(1, 0.92, 1))
                    n += 1


def shingle_roof(yr, pitch, half_x, run, rng, courses, tones, board="WDark", tw=0.055):
    """Gabled shingle roof, ridge along x at height yr, run = horizontal half depth."""
    length = run / math.cos(pitch)
    for sz in (-1, 1):
        d = Vector((0, -math.sin(pitch), sz * math.cos(pitch)))
        n = Vector((0, math.cos(pitch), sz * math.sin(pitch)))
        slope(Vector((0, yr, 0)), X, d, n, length, (-half_x, half_x), (-half_x, half_x), "flat", tones, rng,
              exp=length / courses, tw=tw, th=0.008, board_mat=board)
        for sx in (-1, 1):
            mid = Vector((sx * (half_x + 0.008), yr, 0)) + d * (length / 2) - n * 0.012
            tbox(mid, Vector((1, 0, 0)), n, d, (0.014, 0.034, length + 0.02), "WDarkH", bevel=0.002)
    ridge_roll(Vector((-half_x - 0.015, yr + 0.003, 0)), Vector((half_x + 0.015, yr + 0.003, 0)), 0.02,
               ["Ridge0", "Ridge1"], rng, piece=0.06)
    return length


# --------------------------------------------------------------------------
# Yatai
# --------------------------------------------------------------------------
def yatai(kind):
    def build(rng):
        rng = random.Random(410 + kind * 31)
        # Cart body: dark core, vertical boards front and sides, two rails.
        tbox(Vector((0, 0.225, -0.01)), X, Y, Z, (0.96, 0.29, 0.33), "Core")
        for i in range(9):
            plank((0.104, 0.29, 0.014), (-0.44 + i * 0.11, 0.225, 0.183), "WMid" if i % 2 else "WAlt", rng)
        for sx in (-1, 1):
            for i in range(3):
                plank((0.014, 0.29, 0.116), (sx * 0.492, 0.225, -0.118 + i * 0.118), "WMid", rng)
            # Iron corner straps.
            for y in (0.12, 0.33):
                tbox(Vector((sx * 0.497, y, 0.186)), X, Y, Z, (0.012, 0.026, 0.012), "Iron", bevel=0.002)
        tbox(Vector((0, 0.225, -0.183)), X, Y, Z, (0.98, 0.29, 0.012), "WDark", bevel=0.002)
        for y in (0.088, 0.362):
            plank((1.02, 0.028, 0.022), (0, y, 0.196), "WDarkH", rng)
        for y in range(4):
            for x in (-0.36, 0.36):
                ball((x + (y % 2) * 0.02, 0.088 + (0.362 - 0.088) * y / 3, 0.2), 0.0035, "Iron", sub=1)
        for sx in (-1, 1):
            for sz in (-1, 1):
                tbox(Vector((sx * 0.43, 0.04, sz * 0.15)), X, Y, Z, (0.03, 0.08, 0.03), "WDark", bevel=0.003)
        # Serving counter projecting to the front, with a lip.
        plank((1.1, 0.026, 0.5), (0, 0.393, 0.04), "WPale", rng)
        plank((1.1, 0.014, 0.02), (0, 0.412, 0.285), "WLight", rng)
        # Wheels and axle.
        for sx in (-1, 1):
            wheel(sx * 0.53, 0.152, -0.03, 0.142, rng)
        cyl((0, 0.152, -0.03), 0.011, 0.011, 1.1, "Iron", segs=8, axis=X)
        # Pull handles behind with a cross bar, wrapped grip.
        for sx in (-1, 1):
            polytube([(sx * 0.4, 0.33, -0.17), (sx * 0.4, 0.305, -0.33), (sx * 0.4, 0.28, -0.47)], 0.014, "WMid", segs=8,
                     r_end=0.012, cap=True)
        polytube([(-0.41, 0.282, -0.455), (0.41, 0.282, -0.455)], 0.012, "WDarkH", segs=8, cap=True)
        for k in range(10):
            ring((-0.12 + k * 0.026, 0.282, -0.455), X, 0.0135, 0.003, "Rope", seg=10, seg2=4)

        # Roof frame: four posts, edge beams, noren rod.
        yB = 0.962
        for sx in (-1, 1):
            for sz in (-1, 1):
                plank((0.032, yB - 0.406, 0.032), (sx * 0.47, (0.406 + yB) / 2, sz * 0.155), "WMid", rng)
                tbox(Vector((sx * 0.47, 0.45, sz * 0.155)), X, Y, Z, (0.04, 0.03, 0.04), "Iron", bevel=0.003)
        for sz in (-1, 1):
            plank((1.0, 0.034, 0.038), (0, yB, sz * 0.155), "WDarkH", rng)
        for sx in (-1, 1):
            plank((0.038, 0.034, 0.35), (sx * 0.47, yB, 0), "WDark", rng)
            tbox(Vector((sx * 0.47, 0.94, 0.18)), X, Y, Z, (0.02, 0.02, 0.05), "WDark", bevel=0.002)
        polytube([(-0.5, 0.94, 0.2), (0.5, 0.94, 0.2)], 0.007, "WDarkH", segs=8, cap=True)

        # Shingle gable roof (ridge along x).
        pitch, yr = 0.46, 1.085
        shingle_roof(yr, pitch, 0.6, 0.31, rng, 5, ["Shingle0", "Shingle1", "Shingle2"])

        # Name board frame on the ridge (picture face stays in code).
        tbox(Vector((0, yr + 0.115, -0.002)), X, Y, Z, (0.4, 0.13, 0.016), "WDark", bevel=0.003)
        for sy in (-1, 1):
            tbox(Vector((0, yr + 0.115 + sy * 0.059, 0.006)), X, Y, Z, (0.41, 0.014, 0.012), "WMidH", bevel=0.002)
        for sx in (-1, 1):
            tbox(Vector((sx * 0.199, yr + 0.115, 0.006)), X, Y, Z, (0.014, 0.13, 0.012), "WMid", bevel=0.002)
            tbox(Vector((sx * 0.15, yr + 0.03, 0)), X, Y, Z, (0.02, 0.07, 0.02), "WDark", bevel=0.002)

        # Lantern hardware at the front roof corners, a hook arm each.
        for sx in (-1, 1):
            polytube([(sx * 0.6, 0.97, 0.18), (sx * 0.585, 0.975, 0.23), (sx * 0.575, 0.958, 0.25)], 0.004, "Iron", segs=5)
            chochin_hardware((sx * 0.575, 0.95, 0.25))

        top = 0.406
        if kind == 0:
            # Charcoal grill: clay box with iron rim, grid, eight skewers.
            tbox(Vector((0, top + 0.033, -0.06)), X, Y, Z, (0.44, 0.066, 0.12), "Clay", bevel=0.008)
            for sz in (-1, 1):
                tbox(Vector((0, top + 0.066, -0.06 + sz * 0.058)), X, Y, Z, (0.445, 0.006, 0.008), "Iron")
            for z in (-0.09, -0.06, -0.03):
                polytube([(-0.2, top + 0.07, z), (0.2, top + 0.07, z)], 0.0025, "Grate", segs=4)
            for i in range(8):
                x = -0.175 + i * 0.05
                polytube([(x, top + 0.076, -0.135), (x, top + 0.076, 0.03)], 0.0025, "Skewer", segs=4)
                for j in range(4):
                    negi = j == 1 or (j == 2 and i % 3 == 0)
                    c = (x, top + 0.076, -0.105 + j * 0.03)
                    m = "Negi" if negi else ("MeatHi" if j % 2 else "Meat")
                    if negi:
                        cyl(c, 0.009, 0.009, 0.022, m, segs=8, axis=Z)
                    else:
                        ball(c, 0.0115, m, sub=1, squash=(1.0, 0.8, 0.95), rng=rng, rough=0.2)
            for sx in (-1, 1):
                tlathe([(0.0, 0.0), (0.04, 0.0), (0.045, 0.006), (0.043, 0.008)], (sx * 0.27, top, 0.17), Y, "Plate", segs=16)
                for k in range(3):
                    z0 = 0.13 + k * 0.025
                    polytube([(sx * 0.27 - 0.05, top + 0.016, z0), (sx * 0.27 + 0.05, top + 0.016, z0 + 0.01)], 0.002,
                             "Skewer", segs=4)
                    for j in range(3):
                        ball((sx * 0.27 - 0.025 + j * 0.025, top + 0.017, z0 + j * 0.003), 0.009,
                             "Negi" if j == 1 else "Meat", sub=1, squash=(1, 0.8, 0.9))
            tlathe([(0.0, 0.0), (0.024, 0.0), (0.028, 0.012), (0.027, 0.045), (0.024, 0.05), (0.02, 0.047)],
                   (0.34, top, -0.07), Y, "SaucePot", segs=14)
            polytube([(0.34, top + 0.03, -0.07), (0.37, top + 0.1, -0.06)], 0.003, "Brush", segs=5, r_end=0.002)
            for k in range(4):
                tlathe([(0.0, 0.0), (0.03, 0.0), (0.035, 0.006)], (-0.34, top + k * 0.007, -0.06), Y, "Plate", segs=14)
            # Fan for the coals, leaning on the grill.
            F = frame((0.25, top + 0.06, -0.135), (-0.3, 0.2, 0.0))
            F.box((0, 0.02, 0), (0.07, 0.08, 0.003), "Wrap")
            F.box((0, -0.04, 0), (0.008, 0.06, 0.006), "Skewer")
        else:
            # Lacquer dango tray, brazier with kettle, red cups, wrapped boxes.
            tbox(Vector((-0.06, top + 0.007, 0.12)), X, Y, Z, (0.36, 0.014, 0.13), "Lacquer", bevel=0.004)
            tbox(Vector((-0.06, top + 0.002, 0.12)), X, Y, Z, (0.37, 0.006, 0.14), "LacquerRed", bevel=0.002)
            cols = ["DangoG", "DangoW", "DangoP"]
            for i in range(9):
                x = -0.2 + (i % 5) * 0.07
                z = 0.09 if i < 5 else 0.15
                polytube([(x - 0.03, top + 0.026, z + 0.012), (x + 0.06, top + 0.026, z - 0.01)], 0.0022, "Skewer", segs=4)
                for j in range(3):
                    ball((x - 0.012 + j * 0.022, top + 0.027, z + 0.006 - j * 0.0055), 0.0115, cols[j], sub=2)
            tbox(Vector((0.33, top + 0.025, -0.07)), X, Y, Z, (0.1, 0.05, 0.1), "Anglo", bevel=0.008)
            tlathe([(0.0, 0.0), (0.03, 0.002), (0.042, 0.02), (0.044, 0.035), (0.036, 0.058), (0.012, 0.066),
                    (0.0, 0.067)], (0.33, top + 0.05, -0.07), Y, "Kettle", segs=18)
            ball((0.33, top + 0.12, -0.07), 0.008, "Kettle", sub=1)
            polytube([(0.355, top + 0.075, -0.06), (0.375, top + 0.095, -0.05), (0.385, top + 0.11, -0.045)], 0.006,
                     "Kettle", segs=6, r_end=0.004)
            pts = [(0.33 + math.cos(a) * 0.03, top + 0.11 + math.sin(a) * 0.03, -0.07) for a in
                   [math.pi * k / 10 for k in range(11)]]
            polytube(pts, 0.003, "Iron", segs=5)
            for k in range(3):
                for s in range(k + 1):
                    tlathe([(0.0, 0.0), (0.011, 0.0), (0.014, 0.024), (0.0125, 0.024)],
                           (-0.36 + s * 0.03, top, -0.08 + k * 0.03), Y, "Cup", segs=12)
            for k in range(2):
                F = frame((0.3, top + 0.0175 + k * 0.036, 0.15), (0, k * 0.2, 0))
                F.box((0, 0, 0), (0.07, 0.035, 0.05), "Wrap", bevel=0.004)
                F.box((0, 0, 0), (0.072, 0.036, 0.012), "Tassel", bevel=0.001)
            # Wooden tongs and a cloth.
            polytube([(0.2, top + 0.006, 0.2), (0.12, top + 0.004, 0.23)], 0.003, "Skewer", segs=4)
            tbox(Vector((-0.3, top + 0.003, 0.22)), X, Y, Z, (0.08, 0.004, 0.06), "Canvas", bevel=0.001)
    return build


# --------------------------------------------------------------------------
# Market stall
# --------------------------------------------------------------------------
STALL_FILLS = [["oranges", "apples", "greens"], ["apples", "greens", "oranges"], ["greens", "oranges", "apples"]]


def stall(i):
    def build(rng):
        rng = random.Random(520 + i * 17)
        awn = f"Awn{i}"
        PX, PZ, yF, yB = 0.42, 0.3, 0.92, 1.04
        for sx in (-1, 1):
            for sz in (-1, 1):
                h = yF if sz > 0 else yB
                plank((0.034, h, 0.034), (sx * PX, h / 2, sz * PZ), "WMid", rng)
                rock((sx * PX, 0.01, sz * PZ), (0.035, 0.02, 0.035), "PostBase", rng, sub=1, rough=0.15, flat=0.4)
        plank((0.9, 0.032, 0.036), (0, yF - 0.012, PZ), "WDarkH", rng)
        plank((0.9, 0.032, 0.036), (0, yB - 0.012, -PZ), "WDarkH", rng)
        sl = math.atan2(yB - yF, 2 * PZ)
        for sx in (-1, 1):
            plank((0.036, 0.032, 2 * PZ + 0.06), (sx * PX, (yF + yB) / 2 - 0.012, 0), "WDark", rng, rot=(sl, 0, 0))
            # Diagonal brace.
            beam((sx * PX, yF - 0.2, PZ - 0.02), (sx * PX, yF - 0.03, PZ - 0.18), 0.018, 0.018, "WMid", bevel=0.002)

        # Striped canvas awning, each stripe its own strip, sagging between rafters.
        x0, x1, zB, zF, yaB, yaF = -0.5, 0.5, -0.36, 0.39, yB + 0.025, yF - 0.005
        stripes = 10
        nu, nv = 3, 10

        def aw(u, v):
            x = x0 + (x1 - x0) * u
            z = zB + (zF - zB) * v
            sag = 0.018 * math.sin(math.pi * v) * (0.6 + 0.4 * math.sin(math.pi * u))
            return Vector((x, yaB + (yaF - yaB) * v - sag, z))

        for s in range(stripes):
            rows = [[aw((s + a / nu) / stripes, v / nv) for a in range(nu + 1)] for v in range(nv + 1)]
            surf(rows, awn if s % 2 == 0 else "Canvas", (0, 1, 0))
            rows_b = [[p - Vector((0, 0.004, 0)) for p in r] for r in rows]
            surf(rows_b, awn if s % 2 == 0 else "Canvas", (0, -1, 0))
        # Scalloped valance in front.
        sc = 7
        for s in range(stripes):
            pts_top, pts_bot = [], []
            for a in range(7):
                u = (s + a / 6) / stripes
                f = (u * sc) % 1
                dep = 0.035 + 0.035 * math.sqrt(max(0.0, 1 - (2 * f - 1) ** 2))
                x = x0 + (x1 - x0) * u
                zz = zF + 0.004 + 0.004 * math.sin(u * 60)
                pts_top.append(Vector((x, yaF, zz)))
                pts_bot.append(Vector((x, yaF - dep, zz + 0.003)))
            mid = [(a + b) / 2 for a, b in zip(pts_top, pts_bot)]
            surf([pts_top, mid, pts_bot], awn if s % 2 == 0 else "Canvas", (0, 0, 1))
            surf([[p - Vector((0, 0, 0.003)) for p in r] for r in (pts_top, mid, pts_bot)],
                 awn if s % 2 == 0 else "Canvas", (0, 0, -1))
        # Ropes tying the awning down at the back.
        for sx in (-1, 1):
            polytube([(sx * 0.49, yaB - 0.005, zB), (sx * 0.44, yB - 0.02, -PZ)], 0.003, "Rope", segs=4)

        # Table: top, front board, sides, a cloth over the front edge.
        plank((0.84, 0.024, 0.2), (0, 0.41, 0.215), "WPale", rng)
        plank((0.84, 0.17, 0.014), (0, 0.31, 0.31), "WMid", rng)
        for sx in (-1, 1):
            plank((0.014, 0.17, 0.19), (sx * 0.41, 0.31, 0.215), "WMid", rng)
        for k in range(3):
            tbox(Vector((-0.27 + k * 0.27, 0.305, 0.318)), X, Y, Z, (0.012, 0.16, 0.004), "WDark")
        # Three fruit crates on the table, tilted towards the buyer.
        for k, fill in enumerate(STALL_FILLS[i % 3]):
            crate((-0.27 + k * 0.27, 0.425, 0.22), 0.16, fill, rng, yaw=(rng.random() - 0.5) * 0.2, tilt=0.22)
        # Price slates.
        for k in range(3):
            F = frame((-0.27 + k * 0.27, 0.43, 0.32), (-0.35, 0, 0))
            F.box((0, 0.02, 0), (0.05, 0.035, 0.004), "Kuro", bevel=0.001)
        # Back shelf with brackets, bottles and jars.
        plank((0.8, 0.02, 0.11), (0, 0.6, -0.245), "WMidH", rng)
        for sx in (-1, 1):
            tbox(Vector((sx * 0.36, 0.57, -0.255)), X, Y, Z, (0.02, 0.06, 0.08), "WDark", bevel=0.002)
        for k in range(6):
            x = -0.33 + k * 0.13
            if k % 3 == 2:
                tlathe([(0.0, 0.0), (0.024, 0.0), (0.03, 0.02), (0.028, 0.045), (0.018, 0.052), (0.019, 0.058)],
                       (x, 0.61, -0.245), Y, "Jar", segs=14)
                tlathe([(0.0, 0.07), (0.02, 0.066), (0.021, 0.058)], (x, 0.61, -0.245), Y, "JarLid", segs=14)
                ring((x, 0.655, -0.245), Y, 0.024, 0.002, "Rope", seg=14, seg2=4)
            else:
                g = ["Bottle0", "Bottle1", "Bottle2"][(k + i) % 3]
                tlathe([(0.0, 0.0), (0.018, 0.0), (0.019, 0.06), (0.012, 0.075), (0.007, 0.085), (0.0075, 0.1)],
                       (x, 0.61, -0.245), Y, g, segs=12)
                cyl((x, 0.713, -0.245), 0.0065, 0.006, 0.012, "Cork", segs=8)
        # Spare crates behind (seller side).
        crate((-0.2, 0.0, -0.14), 0.18, None, rng, yaw=0.15, m="CrateOld")
        crate((-0.21, 0.092, -0.14), 0.15, None, rng, yaw=-0.2, m="CrateOld")
        # Basket on the ground.
        tlathe([(0.0, 0.0), (0.05, 0.0), (0.065, 0.04), (0.07, 0.07), (0.066, 0.07), (0.06, 0.04), (0.0, 0.006)],
               (0.22, 0.0, -0.12), Y, "Rope", segs=16)
        # Dried persimmons and garlic hanging from the front beam.
        for x, m, n in ((-0.3, "Persimmon", 5), (0.16, "Garlic", 4)):
            polytube([(x, yF - 0.03, PZ), (x, yF - 0.06 - n * 0.032, PZ)], 0.002, "Rope", segs=4)
            for k in range(n):
                p = (x + (0.008 if k % 2 else -0.008), yF - 0.07 - k * 0.032, PZ)
                if m == "Garlic":
                    tlathe([(0.0, -0.016), (0.013, -0.012), (0.017, 0.0), (0.012, 0.01), (0.003, 0.02), (0.0, 0.022)],
                           p, Y, m, segs=10)
                else:
                    ball(p, 0.016, m, sub=1, squash=(1, 0.8, 1), rng=rng, rough=0.08)
                    ball((p[0], p[1] + 0.013, p[2]), 0.006, "Greens", sub=1, squash=(1, 0.4, 1))
        chochin_hardware((0.42, yF - 0.02, 0.33), h=0.09, r=0.042, cord=0.03)
    return build


# --------------------------------------------------------------------------
# Shoro (bell tower), bell, striker
# --------------------------------------------------------------------------
def shoro(rng):
    rng = random.Random(77)
    # Stone plinth: a rough slab with chamfered blocks around the edge, tiled top.
    tbox(Vector((0, 0.035, 0)), X, Y, Z, (0.9, 0.07, 0.9), "Plinth", bevel=0.01)
    for s in range(4):
        a = s * math.pi / 2
        for k in range(5):
            t = -0.36 + k * 0.18
            c, sn = math.cos(a), math.sin(a)
            x, z = t * c - 0.46 * sn, t * sn + 0.46 * c
            F = frame((x, 0.038, z), (0, a + rng.uniform(-0.03, 0.03), 0))
            F.box((0, 0, 0), (0.176, 0.078, 0.06), "Plinth" if (k + s) % 2 else "PostBase", bevel=0.012)
    for i in range(4):
        for j in range(4):
            F = frame((-0.33 + i * 0.22, 0.076, -0.33 + j * 0.22), (0, rng.uniform(-0.03, 0.03), 0))
            F.box((0, 0, 0), (0.212, 0.014, 0.212), rng.choice(["PlinthTile", "PlinthTile2"]), bevel=0.005)
    PP, yTop = 0.32, 1.205
    for sx in (-1, 1):
        for sz in (-1, 1):
            tlathe([(0.056, 0.0), (0.056, 0.012), (0.05, 0.026), (0.044, 0.034), (0.0, 0.035)],
                   (sx * PP, 0.083, sz * PP), Y, "PostBase", segs=14)
            a = Vector((sx * PP, 0.115, sz * PP))
            b = Vector((sx * (PP - 0.012), yTop, sz * (PP - 0.012)))
            tlathe([(0.031, 0.0), (0.029, (b - a).length * 0.5), (0.027, (b - a).length)], a, (b - a).normalized(),
                   "PostWood", segs=12, cap=True)
            tbox(b, X, Y, Z, (0.072, 0.03, 0.072), "WDark", bevel=0.004)
            # Iron foot band.
            ring((sx * PP, 0.13, sz * PP), Y, 0.032, 0.003, "Iron", seg=14, seg2=4)
    P2 = PP - 0.008
    for y, h in ((0.93, 0.032), (1.13, 0.04)):
        for s in (-1, 1):
            plank((0.74, h, 0.024), (0, y, s * P2), "WMidH", rng)
            plank((0.024, h, 0.74), (s * P2, y, 0), "WMid", rng)
    # Low rail with a gap at the front, to step in and pull the rope.
    for s in (-1, 1):
        plank((0.024, 0.026, 0.62), (s * P2, 0.35, 0), "WMid", rng)
        plank((0.62, 0.026, 0.024), (0, 0.35, -P2), "WMidH", rng)
    plank((0.7, 0.05, 0.05), (0, 1.175, 0), "WDarkH", rng)
    for s in (-1, 1):
        plank((0.86, 0.04, 0.045), (0, 1.237, s * (PP - 0.012)), "WDarkH", rng)
        plank((0.045, 0.04, 0.72), (s * (PP - 0.012), 1.237, 0), "WDark", rng)
    # Kawara roof: buildkit gable roof (ridge along z), turned so the ridge runs along x.
    v0 = len(bm.verts)
    ya, yr, D = gable_roof(0.33, 0.33, 1.262, 0.58, 0.2, 0.14, ["Kawara0", "Kawara1", "Kawara2"], "barrel", rng,
                           board="WDark", exp=0.06, tw=0.05, wave=0.045, gutter_side=0)
    # Onigawara at both ridge ends.
    for sz in (-1, 1):
        z = sz * (D + 0.03)
        tbox(Vector((0, yr + 0.03, z)), X, Y, Z, (0.08, 0.08, 0.03), "KawaraRidge", bevel=0.008)
        tbox(Vector((0, yr + 0.085, z + sz * 0.006)), X, Y, Z, (0.03, 0.035, 0.026), "Kawara1", bevel=0.006)
    rot_y_since(v0, math.pi / 2)
    # Shackle under the beam.
    ring((0, 1.152, 0), X, 0.014, 0.004, "Iron", seg=12, seg2=4)


BELL_OUT = [(0.0, -0.05), (0.07, -0.052), (0.115, -0.064), (0.138, -0.085), (0.147, -0.12), (0.151, -0.2),
            (0.155, -0.3), (0.159, -0.4), (0.165, -0.445), (0.171, -0.462), (0.167, -0.47)]
BELL_IN = [(0.152, -0.47), (0.147, -0.44), (0.141, -0.3), (0.135, -0.16), (0.11, -0.092), (0.06, -0.072),
           (0.0, -0.068)]


def bell_r(y):
    for i in range(1, len(BELL_OUT)):
        if y >= BELL_OUT[i][1]:
            r0, y0 = BELL_OUT[i - 1]
            r1, y1 = BELL_OUT[i]
            return r0 + (r1 - r0) * (y - y0) / (y1 - y0)
    return 0.167


def bell(rng):
    rng = random.Random(9)
    prof = list(reversed(BELL_OUT + BELL_IN))
    tlathe([(r, y) for r, y in prof], (0, 0, 0), Y, "Bronze", segs=40)
    for y, tube in ((-0.44, 0.006), (-0.37, 0.005), (-0.356, 0.004), (-0.25, 0.005), (-0.178, 0.004), (-0.106, 0.005)):
        ring((0, y, 0), Y, bell_r(y) + 0.001, tube, "BronzeHi", seg=44, seg2=5)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        r = bell_r(-0.24) + 0.002
        F = frame((math.cos(a) * r, -0.233, math.sin(a) * r), (0, math.pi / 2 - a, 0))
        F.box((0, 0, 0), (0.011, 0.25, 0.008), "BronzeHi", bevel=0.002)
    # Chi bumps: 4 fields of 3 x 4.
    for k in range(4):
        ac = k * math.pi / 2
        for row in range(3):
            y = -0.122 - row * 0.018
            r = bell_r(y) + 0.002
            for col in range(4):
                a = ac + (col - 1.5) * 0.2
                ball((math.cos(a) * r, y, math.sin(a) * r), 0.0068, "BronzeHi", sub=1)
    # Striking pads (lotus seats) front and back.
    for sz in (-1, 1):
        r = bell_r(-0.31) + 0.003
        cyl((0, -0.31, sz * r), 0.026, 0.026, 0.008, "Pad", segs=18, axis=Z)
        ring((0, -0.31, sz * (r + 0.002)), Z, 0.027, 0.004, "BronzeHi", seg=18, seg2=4)
        for p in range(8):
            a = p * math.tau / 8
            ball((math.cos(a) * 0.017, -0.31 + math.sin(a) * 0.017, sz * (r + 0.004)), 0.0045, "Pad", sub=1,
                 squash=(1, 1, 0.5))
    # Ryuzu (dragon loop) on the crown.
    ring((0, -0.024, 0), Z, 0.025, 0.0095, "BronzeHi", seg=20, seg2=8)
    for sx in (-1, 1):
        ball((sx * 0.022, -0.052, 0), 0.017, "Bronze", sub=2, squash=(1, 0.8, 1), rng=rng, rough=0.25)
        ball((sx * 0.03, -0.04, 0.012), 0.006, "BronzeHi", sub=1)
    # Patina streaks: thin green bands running down from the crown.
    for k in range(7):
        a = rng.uniform(0, math.tau)
        pts = [(math.cos(a) * (bell_r(y) + 0.0015), y, math.sin(a) * (bell_r(y) + 0.0015))
               for y in (-0.07, -0.12, -0.17, -0.22 - rng.uniform(0, 0.1))]
        polytube(pts, 0.003, "Patina", segs=4, r_end=0.001)


def striker(rng):
    pts = [(0, -0.34, -0.1), (0, -0.343, 0.07), (0, -0.34, 0.24)]
    polytube(pts, 0.026, "Striker", segs=12, r_end=0.024)
    for z, sz in ((0.24, 1), (-0.1, -1)):
        tlathe([(0.024, 0.0), (0.02, 0.012), (0.01, 0.02), (0.0, 0.022)], (0, -0.34, z), Vector((0, 0, sz)),
               "StrikerEnd", segs=12)
    ring((0, -0.34, -0.08), Z, 0.0265, 0.003, "Iron", seg=16, seg2=4)
    ring((0, -0.34, 0.22), Z, 0.025, 0.003, "Iron", seg=16, seg2=4)
    polytube([(0, 0, -0.025), (0, -0.16, -0.035), (0, -0.32, -0.05)], 0.0035, "Rope", segs=5)
    polytube([(0, 0, 0.025), (0, -0.16, 0.1), (0, -0.32, 0.18)], 0.0035, "Rope", segs=5)
    for z in (-0.05, 0.18):
        ring((0, -0.335, z), Z, 0.028, 0.004, "Rope", seg=12, seg2=4)
    polytube([(0, -0.36, 0.23), (0, -0.53, 0.245), (0, -0.7, 0.26)], 0.004, "RopeLight", segs=5)
    tlathe([(0.004, 0.0), (0.009, -0.01), (0.014, -0.045), (0.0, -0.05)], (0, -0.7, 0.262), Y, "Tassel", segs=10)
    ball((0, -0.698, 0.261), 0.008, "Tassel", sub=1)


# --------------------------------------------------------------------------
# Kohaku poles, torii, lantern pole, street lamp
# --------------------------------------------------------------------------
def kohaku(rng):
    W = 1.0
    for sx in (-1, 1):
        x = sx * W / 2
        bamboo((x, -0.02, 0), (x, 0.96, 0), 0.017, nodes=4, segs=10)
        for k in range(3):
            ring((x, 0.84 + k * 0.009, 0), Y, 0.019, 0.004, "Rope", seg=12, seg2=4)
        rock((x, 0.0, 0), (0.05, 0.025, 0.045), "PostBase", rng, sub=1, rough=0.2, flat=0.4)
    pts = []
    for k in range(13):
        u = k / 12
        pts.append((-W / 2 + u * W, 0.85 - 0.03 * (1 - (2 * u - 1) ** 2) + 0.002, 0))
    polytube(pts, 0.0045, "Rope", segs=5)


def torii(rng):
    """Torii Menara Jam (menara_props.torii), built full size then scaled to the Peta's 0.28."""
    v0 = len(bm.verts)
    half, H = 1.95, 4.75
    span = half * 2
    for sx in (-1, 1):
        x = sx * half
        rock((x, 0.02, 0), (0.42, 0.1, 0.4), "GraniteBase", rng, sub=2, rough=0.06, flat=0.3)
        tlathe([(0.236, 0.0), (0.236, 0.40), (0.222, 0.44), (0.21, 0.445)], (x, 0, 0), Y, "Kuro", segs=24, cap=True)
        tlathe([(0.21, 0.455), (0.212, 0.47), (0.212, 0.5), (0.2, 0.51)], (x, 0, 0), Y, "Kuro", segs=24)
        a = sx * 0.016
        axis = Vector((-math.sin(a), math.cos(a), 0))
        tlathe([(0.186, 0.0), (0.157, H - 0.5)], Vector((x, 0.45, 0)), axis, "Vermilion", segs=24, cap=True)
        for sz in (-1, 1):
            tbox(Vector((x + sx * 0.25, 3.55, sz * 0.085)), X, Y, Z, (0.08, 0.2, 0.03), "Vermilion")
    tbox(Vector((0, 3.55, 0)), X, Y, Z, (span + 0.9, 0.24, 0.15), "Vermilion", bevel=0.02)
    tbox(Vector((0, 3.915, -0.01)), X, Y, Z, (0.22, 0.49, 0.12), "Vermilion", bevel=0.01)
    curved_beam((span + 1.3) / 2, 4.26, 0.2, 0.3, 0.1, "Vermilion", cut=0.08)
    curved_beam((span + 2.0) / 2, 4.48, 0.22, 0.42, 0.34, "Kuro", cut=0.14)
    curved_beam((span + 2.06) / 2, 4.615, 0.05, 0.46, 0.35, "Kuro", cut=0.1)
    F = Fr(Vector((0, 3.92, 0.06)), X, Y, Z)
    F.box((0, 0, 0.025), (0.44, 0.6, 0.05), "Board", bevel=0.0)
    for sy in (-1, 1):
        F.box((0, sy * 0.315, 0.03), (0.52, 0.04, 0.06), "Gilt")
    for sx in (-1, 1):
        F.box((sx * 0.24, 0, 0.03), (0.04, 0.59, 0.06), "Gilt")
    blossom_mon(F, (0, 0.03, 0.05), 0.13, "GiltLight", "Gilt", dz=0.002)
    scale_since(v0, 0.28)


def lantern_pole(rng):
    rng = random.Random(33)
    rock((0, 0.04, 0), (0.22, 0.07, 0.2), "Footing", rng, sub=2, rough=0.1, flat=0.5)
    for k in range(5):
        a = k * math.tau / 5 + 0.3
        rock((math.cos(a) * 0.2, 0.01, math.sin(a) * 0.19), (0.05, 0.03, 0.045), "Footing", rng, sub=1, rough=0.2, flat=0.4)
    # Tapered pole with a slight bow.
    prof = [(0.1, 0.0), (0.094, 0.6), (0.088, 1.5), (0.081, 2.6), (0.075, 3.6), (0.07, 4.45)]
    tlathe(prof, (0, 0.06, 0), Vector((0.006, 1, 0.003)).normalized(), "Pole", segs=12, cap=True)
    # Rope wrap near the top: several coils.
    for k in range(7):
        ring((0.025, 4.3 + k * 0.016, 0.013), Y, 0.078, 0.0085, "Wrap2", seg=14, seg2=5)
    # Iron hooks for the lantern strings (6 directions; strings meet at the top).
    for k in range(3):
        a = k * math.tau / 3
        polytube([(0.026 + math.cos(a) * 0.07, 4.42, 0.013 + math.sin(a) * 0.07),
                  (0.026 + math.cos(a) * 0.12, 4.43, 0.013 + math.sin(a) * 0.12),
                  (0.026 + math.cos(a) * 0.13, 4.4, 0.013 + math.sin(a) * 0.13)], 0.006, "Iron", segs=5)
    tlathe([(0.1, 0.0), (0.09, 0.03), (0.05, 0.1), (0.015, 0.15), (0.0, 0.16)], (0.027, 4.52, 0.013), Y, "PoleCap",
           segs=10, cap=True)
    # A paper prayer strip tied low on the pole.
    F = frame((0.0, 1.35, 0.096), (0.05, 0, 0))
    F.box((0, 0, 0), (0.05, 0.16, 0.003), "Wrap")
    ring((0.0, 1.44, 0.0), Y, 0.097, 0.004, "Rope", seg=14, seg2=4)


def street_lamp(rng):
    # Stepped cast-iron base.
    tlathe([(0.16, 0.0), (0.16, 0.025), (0.13, 0.04), (0.12, 0.08), (0.075, 0.1), (0.06, 0.14), (0.045, 0.16)],
           (0, 0, 0), Y, "IronCast", segs=16, cap=True)
    # Fluted pole: thin rods around a core.
    tlathe([(0.04, 0.0), (0.036, 1.4), (0.034, 1.46)], (0, 0.16, 0), Y, "IronCast", segs=12, cap=True)
    for k in range(8):
        a = k * math.tau / 8
        polytube([(math.cos(a) * 0.04, 0.3, math.sin(a) * 0.04), (math.cos(a) * 0.036, 1.4, math.sin(a) * 0.036)],
                 0.006, "IronCast", segs=4)
    for y in (0.3, 0.9, 1.4):
        ring((0, y, 0), Y, 0.045, 0.008, "IronCast", seg=16, seg2=5)
    tlathe([(0.05, 0.0), (0.06, 0.03), (0.035, 0.06), (0.03, 0.08), (0.012, 0.1), (0.0, 0.11)], (0, 1.6, 0), Y,
           "IronCast", segs=12, cap=True)
    # Arm with a scroll, carrying the globe (glass in code at (0.08, 1.55, 0), r 0.13).
    polytube([(-0.03, 1.66, 0), (0.03, 1.7, 0), (0.08, 1.712, 0)], 0.012, "IronCast", segs=6, cap=True)
    sc = [(0.02 + 0.03 * math.cos(t) * (1 - t / 9), 1.62 + 0.03 * math.sin(t) * (1 - t / 9), 0)
          for t in [k * 0.45 for k in range(16)]]
    polytube(sc, 0.005, "IronCast", segs=5)
    # Fitter crown sitting on the glass, finial under it.
    tlathe([(0.016, 0.0), (0.045, 0.018), (0.062, 0.036), (0.05, 0.044)], (0.08, 1.71, 0), Vector((0, -1, 0)),
           "IronCast", segs=16, cap=True)
    tlathe([(0.03, 0.0), (0.026, 0.012), (0.012, 0.03), (0.0, 0.036)], (0.08, 1.425, 0), Vector((0, -1, 0)),
           "IronCast", segs=12, cap=True)


PROPS = [
    ("Yatai0", yatai(0), 0.0, 0.0), ("Yatai1", yatai(1), 2.0, 0.0),
    ("Kios0", stall(0), 4.0, 0.0), ("Kios1", stall(1), 5.6, 0.0), ("Kios2", stall(2), 7.2, 0.0),
    ("Shoro", shoro, 9.2, 0.0), ("Lonceng", bell, 10.8, 0.6), ("Pemukul", striker, 11.6, 0.8),
    ("KohakuTiang", kohaku, 13.0, 0.0), ("Torii", torii, 15.0, 0.0), ("TiangLentera", lantern_pole, 17.0, 0.0),
    ("TiangLampu", street_lamp, 18.2, 0.0),
]
build_bake_export(PROPS, "peta-festival", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.6,
                  ao_distance=0.25, ao_strength=0.8)
