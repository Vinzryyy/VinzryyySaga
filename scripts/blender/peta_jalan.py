"""
Perabot jalan dan kehidupan kota Peta (kota pulih), dimodel di Blender
dengan standar arsip.py, menggantikan versi kit di town/street.jsx,
town/festival.jsx dan FestivalDecorations.jsx. Yang bergerak tetap
digerakkan kode, tapi bentuknya dari sini (mesh terpisah di grup
animasinya); yang menyala tetap kode (air sumur, pendar penanda,
kertas lentera, bola mustika monumen, aura, kertas omikuji, umbul-umbul).

Lokal (koordinat grup di halaman):
- Sumur: dinding batu potong tiga lapis bernat lumut, dua tiang, atap
  pelana sirap, katrol dan tali; ember kayu kedua di tanah. Ember: ember
  kayu bergelang tembaga yang bergoyang (kode).
- PapanArah: tiang kayu tua dengan tiga papan panah bercoretan kuas.
- Bangku{Natural,Aged,Painted}: bangku taman (prop_kit) tiga nada kit.
- Kursi{Natural,Painted}: kursi lipat berbilah.
- Peti, PetiAged (tertutup), PetiJeruk, PetiJerukAged, PetiApel, PetiSayur.
- RakOmikuji: rak beratap kecil, tali dengan simpul kertas, rak kotak
  undian; kertas yang bergoyang tetap kode.
- LoncengAngin: lonceng angin bambu-kuningan dengan kertas angin.
- Hammock: kain bergaris melengkung, palang kayu, tali kipas, bantal dan
  buku terbuka (ada yang baru saja membaca di sini).
- Monumen: umpak tiga tingkat bertepi tumpul, obelisk berukir bunga
  aprikot, bingkai plakat perunggu, seikat bunga dan tumpukan batu.
- RakitLentera: rakit dan tudung lentera apung. KertasApung: badan
  kertas (dipakai dengan bahan pendar kode).
- Karangan: karangan sulur anyam, daun dan bunga aprikot, dua pita.

Dunia (mesh di titik nol):
- Penanda: enam lempeng batu penanda jalan berukir bunga aprikot.
- TaliUmbul: enam tali umbul-umbul terpilin dengan simpul.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/peta_jalan.py -- \\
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

TONES = {"Natural": ("#9a6a44", "#87593a", "#5e3d26", "wood_v"),
         "Aged": ("#6a4630", "#5a3a26", "#3e281a", "wood_v"),
         "Painted": ("#dcb383", "#cfa274", "#3b3430", "metal")}
for t, (a, b, f, fk) in TONES.items():
    K.PAL.update({f"Slat{t}": (a, "wood_h"), f"SlatAlt{t}": (b, "wood_h"), f"Frame{t}": (f, fk)})
K.PAL.update({
    "WellStone": ("#7d776c", "stone"), "WellStoneDark": ("#615c54", "stone"), "Shingle": ("#4a3a2c", "wood_h"),
    "Timber": ("#5c3e26", "wood_v"), "TimberH": ("#5c3e26", "wood_h"), "Rope": ("#8a7350", "cloth"),
    "Stave": ("#8a6440", "wood_v"), "Copper": ("#8a5a38", "metal"),
    "SignBoard": ("#8a6038", "wood_h"), "SignBoard2": ("#7a5028", "wood_h"), "SignBoard3": ("#9a7048", "wood_h"),
    "Ink": ("#2a1a10", "plain"), "Nail": ("#2c2620", "metal"),
    "Orange": ("#e8892c", "plain"), "Orange2": ("#f3a440", "plain"), "Apple": ("#b8322a", "plain"),
    "Apple2": ("#cf5038", "plain"), "AppleG": ("#9aa83e", "plain"), "Cabbage": ("#7ea446", "plain"),
    "Cabbage2": ("#a2c262", "plain"), "Pile": ("#4a3a2a", "plain"), "Stem": ("#4a3420", "plain"),
    "Paper": ("#f3ead6", "cloth"), "Kumiko": ("#4a3020", "wood_v"),
    "Brass": ("#b48a3c", "metal"), "Bamboo2": ("#a39060", "plain"),
    "HamA": ("#f0c898", "cloth"), "HamB": ("#c8784a", "cloth"), "Pillow": ("#8a9ab0", "cloth"),
    "BookPage": ("#efe6d0", "plain"), "BookCover": ("#7a3a34", "cloth"),
    "MonStone": ("#b8ab90", "stone"), "MonStone2": ("#a39678", "stone"), "MonStone3": ("#8a7c62", "stone"),
    "Bronze": ("#6a4a2a", "metal"),
    "Vine": ("#5a4a32", "bark"), "Leaf": ("#4f7a3a", "plain"), "Petal": ("#f8e4e0", "plain"),
    "PetalPink": ("#f4b8c4", "plain"), "Core": ("#c4566a", "plain"), "RibbonRed": ("#c84838", "cloth"),
    "RibbonGold": ("#f4d088", "cloth"), "Flower": ("#f4d088", "plain"),
    "Plate": ("#9a9080", "stone"), "PlateDark": ("#6e665a", "stone"),
})


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def nverts():
    return len(bm.verts)


def sector(r0, r1, a0, a1, y0, y1, m, chamfer=0.012, segs=3):
    """Dressed stone block: annular sector prism, chamfered outer top edge."""
    def ring(r, y):
        return [Vector((math.cos(a0 + (a1 - a0) * i / segs) * r, y, math.sin(a0 + (a1 - a0) * i / segs) * r))
                for i in range(segs + 1)]
    bo, bi, to, ti, mo = ring(r1, y0), ring(r0, y0), ring(r1 - chamfer, y1), ring(r0, y1), ring(r1, y1 - chamfer)
    for i in range(segs):
        poly([ti[i], ti[i + 1], to[i + 1], to[i]], m, want=(0, 1, 0))
        poly([mo[i], mo[i + 1], to[i + 1], to[i]], m, want=(to[i] + mo[i]) * 0.5)
        poly([bo[i], bo[i + 1], mo[i + 1], mo[i]], m, want=bo[i])
        poly([bi[i], bi[i + 1], ti[i + 1], ti[i]], m, want=-bi[i])
    for side, a in ((0, a0), (segs, a1)):
        nrm = Vector((-math.sin(a), 0, math.cos(a))) * (1 if side else -1)
        poly([bi[side], bo[side], mo[side], to[side], ti[side]], m, want=nrm)


def flower5(c, n, size, rng, petal="Petal", core="Core"):
    """Five-petal apricot blossom facing n."""
    n = Vector(n).normalized()
    ref = Vector((0, 1, 0)) if abs(n.y) < 0.9 else Vector((1, 0, 0))
    u = (ref - n * ref.dot(n)).normalized()
    w = n.cross(u)
    c = Vector(c)
    rot = rng.uniform(0, math.tau)
    for k in range(5):
        a = rot + k * math.tau / 5
        d = u * math.cos(a) + w * math.sin(a)
        s = d.cross(n)
        poly([c + d * size * 0.1, c + d * size * 0.6 - s * size * 0.36 + n * size * 0.1, c + d * size + n * size * 0.2,
              c + d * size * 0.6 + s * size * 0.36 + n * size * 0.1], petal, want=n)
    poly([c + n * size * 0.05 + (u * math.cos(t) + w * math.sin(t)) * size * 0.18
          for t in [j * math.tau / 6 for j in range(6)]], core, want=n)


def leaf(base, d, L, W, m, droop=0.2, up=None):
    d = Vector(d).normalized()
    side = d.cross(Vector(up) if up else Vector((0, 1, 0)))
    if side.length < 1e-3:
        side = Vector((1, 0, 0))
    side.normalize()
    rows = []
    for i in range(5):
        t = i / 4
        p = Vector(base) + d * L * t + Vector((0, -droop * L * t * t, 0))
        w = W * math.sin(math.pi * t ** 0.75) * 0.5
        rows.append([p - side * w, p + side * w])
    nrm = side.cross(d)
    surf(rows, m, tuple(nrm))


def strokes(F, x0, y0, x1, y1, z, rng):
    """Abstract brush strokes in a box on frame F (reads as writing, says nothing)."""
    y = y0
    while y > y1:
        x = x0
        while x < x1:
            L = rng.uniform(0.015, 0.035)
            if x + L > x1:
                break
            poly([F.p(x, y, z), F.p(x + L, y + 0.002, z), F.p(x + L, y - 0.007, z), F.p(x, y - 0.008, z)], "Ink",
                 want=F.ez)
            x += L + rng.uniform(0.006, 0.012)
        y -= 0.024


# --------------------------------------------------------------------------
# local props
# --------------------------------------------------------------------------
def sumur(rng):
    rng = random.Random(41)
    # Three courses of dressed stone, joints staggered, coping on top (water disc stays at y .38).
    for course in range(3):
        n = 11
        off = (course % 2) * math.pi / n
        y0, y1 = course * 0.125, course * 0.125 + 0.12
        for k in range(n):
            a0 = off + k * math.tau / n + 0.01
            a1 = off + (k + 1) * math.tau / n - 0.01
            sector(0.36, 0.49 + rng.uniform(-0.006, 0.006), a0, a1, y0, y1,
                   "WellStoneDark" if rng.random() < 0.3 else "WellStone", chamfer=0.016)
    for k in range(9):
        a0 = k * math.tau / 9 + 0.012
        a1 = (k + 1) * math.tau / 9 - 0.012
        sector(0.345, 0.52, a0, a1, 0.375, 0.43, "WellStone", chamfer=0.02, segs=4)
    for k in range(16):
        a = rng.uniform(0, math.tau)
        ball((math.cos(a) * 0.495, rng.choice((0.12, 0.245)), math.sin(a) * 0.495), rng.uniform(0.015, 0.025), "Moss",
             sub=1, squash=(1.3, 0.5, 1.3), rng=rng, rough=0.25)
    for k in range(8):
        a = rng.uniform(0, math.tau)
        ball((math.cos(a) * 0.52, 0.015, math.sin(a) * 0.52), rng.uniform(0.03, 0.05), "Moss", sub=1,
             squash=(1.4, 0.4, 1.2), rng=rng, rough=0.25)
    # Two posts, tie beam, small gable roof with shingle courses.
    for sx in (-1, 1):
        beam(Vector((sx * 0.43, 0.0, 0)), Vector((sx * 0.43, 1.55, 0)), 0.075, 0.075, "Timber", bevel=0.01)
        rock((sx * 0.43, 0.0, 0.0), (0.09, 0.09, 0.05), "WellStoneDark", rng, sub=2, rough=0.1, flat=0.6)
    beam(Vector((-0.52, 1.42, 0)), Vector((0.52, 1.42, 0)), 0.07, 0.07, "TimberH", up=Vector((0, 0, 1)), bevel=0.008)
    beam(Vector((0, 1.42, 0)), Vector((0, 1.7, 0)), 0.05, 0.05, "Timber", bevel=0.006)
    for sz in (-1, 1):
        for row in range(5):
            t = row / 5
            y = 1.7 - t * 0.26
            z = sz * (0.02 + t * 0.4)
            tbox(Vector((0, y - 0.01, z)), X, Vector((0, 0.84, -sz * 0.54)).normalized(),
                 Vector((0, sz * 0.54, 0.84)).normalized(), (1.24, 0.02, 0.11), "Shingle", 0.004)
    beam(Vector((-0.64, 1.72, 0)), Vector((0.64, 1.72, 0)), 0.05, 0.05, "TimberH", up=Vector((0, 0, 1)), bevel=0.006)
    # Pulley under the tie beam, rope down to the swinging bucket (bucket at y .5 in code).
    tlathe([(0.0, -0.02), (0.07, -0.02), (0.07, -0.012), (0.055, -0.006), (0.055, 0.006), (0.07, 0.012), (0.07, 0.02),
            (0.0, 0.02)], (0, 1.3, 0), Z, "Timber", segs=16, cap=False)
    beam(Vector((0, 1.38, -0.025)), Vector((0, 1.3, -0.025)), 0.012, 0.012, "Nail")
    beam(Vector((0, 1.38, 0.025)), Vector((0, 1.3, 0.025)), 0.012, 0.012, "Nail")
    polytube([(0.0, 1.245, 0.0), (0.0, 0.9, 0.0), (0.0, 0.585, 0.0)], 0.007, "Rope", segs=5)
    polytube([(0.07, 1.3, 0.0), (0.12, 0.9, 0.06), (0.4, 0.45, 0.2)], 0.006, "Rope", segs=5)
    # A second wooden bucket on the ground beside the well.
    oke((0.62, 0.0, 0.25), 1.0, rng, upright=True)


def oke(c, s, rng, upright=True):
    """Wooden stave bucket, two copper hoops and a rope bail; c = bottom centre."""
    c = Vector(c)
    v0 = nverts()
    o = Vector((0, c.y, 0))
    for k in range(14):
        a0, a1 = k * math.tau / 14 + 0.005, (k + 1) * math.tau / 14 - 0.005
        sector(0.068 * s, 0.078 * s, a0, a1, c.y, c.y + 0.125 * s, "Stave", chamfer=0.002, segs=1)
    tlathe([(0.0, 0.012 * s), (0.07 * s, 0.012 * s)], o, Y, "Stave", segs=14, cap=False)
    for y in (0.025, 0.095):
        tlathe([(0.08 * s, y * s), (0.081 * s, (y + 0.012) * s)], o, Y, "Copper", segs=16)
    polytube([o + Vector((-0.075 * s, 0.12 * s, 0)), o + Vector((-0.05 * s, 0.2 * s, 0)), o + Vector((0, 0.22 * s, 0)),
              o + Vector((0.05 * s, 0.2 * s, 0)), o + Vector((0.075 * s, 0.12 * s, 0))], 0.005 * s, "Rope", segs=4)
    bm.verts.ensure_lookup_table()
    for i in range(v0, nverts()):
        bm.verts[i].co.x += c.x
        bm.verts[i].co.y -= c.z


def ember(rng):
    rng = random.Random(43)
    # Bucket centred on the rope end (code group at y .5 sways it).
    oke((0.0, -0.065, 0.0), 1.0, rng)


def papan_arah(rng):
    rng = random.Random(47)
    v0 = nverts()
    polytube([(0, 0, 0), (0.004, 0.8, 0.002), (0.0, 1.6, 0.0)], 0.045, "Timber", segs=10, r_end=0.038, cap=True)
    tlathe([(0.06, 1.6), (0.064, 1.615), (0.03, 1.68), (0.0, 1.7)], (0, 0, 0), Y, "TimberH", segs=8)
    boards = [(1.35, 0.0, "SignBoard"), (1.15, 2.1, "SignBoard2"), (0.95, 4.2, "SignBoard3")]
    for y, ry, m in boards:
        F = Fr(Vector((0, y, 0)), Vector((math.cos(ry), 0, -math.sin(ry))), Vector((0, 1, 0)),
               Vector((math.sin(ry), 0, math.cos(ry))))
        pts = [(0.02, -0.06), (0.33, -0.06), (0.41, 0.0), (0.33, 0.06), (0.02, 0.06)]
        for z, want in ((0.0125, F.ez), (-0.0125, -F.ez)):
            poly([F.p(px, py, z) for px, py in pts], m, want=want)
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            mid = Vector(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))
            poly([F.p(a[0], a[1], -0.0125), F.p(b[0], b[1], -0.0125), F.p(b[0], b[1], 0.0125), F.p(a[0], a[1], 0.0125)],
                 m, want=F.p(mid.x, mid.y, 0) - F.p(0.2, 0, 0))
        strokes(F, 0.06, 0.03, 0.3, -0.03, 0.0135, rng)
        F2 = Fr(F.o, -F.ex, F.ey, -F.ez)
        strokes(F2, -0.3, 0.03, -0.06, -0.03, 0.0135, rng)
        for x in (0.045, 0.08):
            tlathe([(0.006, 0.0), (0.005, 0.003)], F.p(x * 0 + 0.045, 0.0, 0.0125 if x < 0.06 else 0.0125), F.ez,
                   "Nail", segs=6, cap=True)
    for k in range(5):
        a = k * math.tau / 5
        rock((math.cos(a) * 0.08, 0.0, math.sin(a) * 0.08), (0.045, 0.04, 0.035), "WellStoneDark", rng, sub=1,
             rough=0.15, flat=0.4)


def bangku(tone):
    def build(rng):
        park_bench(1.0, random.Random(53), slat=f"Slat{tone}", slat_alt=f"SlatAlt{tone}", frame=f"Frame{tone}",
                   iron="Nail")
    return build


def kursi(tone):
    def build(rng):
        f, s, sa = f"Frame{tone}", f"Slat{tone}", f"SlatAlt{tone}"
        for sx in (-1, 1):
            x = sx * 0.21
            beam(Vector((x, 0.0, 0.085)), Vector((x, 0.29, -0.085)), 0.03, 0.03, f, up=Vector((1, 0, 0)),
                 bevel=0.006)
            beam(Vector((x + sx * 0.032, 0.0, -0.085)), Vector((x + sx * 0.032, 0.29, 0.085)), 0.03, 0.03, f,
                 up=Vector((1, 0, 0)), bevel=0.006)
            beam(Vector((x + sx * 0.032, 0.27, -0.15)), Vector((x + sx * 0.032, 0.6, -0.19)), 0.028, 0.028, f,
                 up=Vector((1, 0, 0)), bevel=0.006)
            beam(Vector((x, 0.272, -0.2)), Vector((x, 0.272, 0.2)), 0.03, 0.03, f, up=Vector((1, 0, 0)), bevel=0.006)
            tlathe([(0.01, 0.0), (0.01, 0.07)], (x - sx * 0.035, 0.145, 0.0), Vector((sx, 0, 0)), "Nail", segs=6,
                   cap=True)
        beam(Vector((-0.24, 0.03, 0.155)), Vector((0.24, 0.03, 0.155)), 0.024, 0.024, f, bevel=0.005)
        beam(Vector((-0.24, 0.03, -0.155)), Vector((0.24, 0.03, -0.155)), 0.024, 0.024, f, bevel=0.005)
        for i, z in enumerate((-0.135, -0.045, 0.045, 0.135)):
            tbox(Vector((0, 0.295, z)), X, Y, Z, (0.5, 0.022, 0.078), s if i % 2 else sa, 0.005)
        for i, y in enumerate((0.47, 0.55)):
            up = Vector((0, math.cos(0.12), -math.sin(0.12)))
            nr = Vector((0, math.sin(0.12), math.cos(0.12)))
            tbox(Vector((0, y, -0.152 - (y - 0.43) * 0.12)), X, up, nr, (0.48, 0.06, 0.022), sa if i else s, 0.005)
    return build


def crate(tone, fill=None, s=0.4):
    def build(rng):
        rng = random.Random(hash((tone, fill)) % 1000)
        sl, sa, fr = f"Slat{tone}", f"SlatAlt{tone}", f"Frame{tone}"
        th, hs = 0.055 * s, 0.27 * s
        for j, y in enumerate((0.135 * s, 0.5 * s, 0.865 * s)):
            for sz in (-1, 1):
                tbox(Vector((0, y, sz * (s / 2 - th / 2))), X, Y, Z, (s, hs, th), sl if j % 2 else sa, 0.004)
            for sx in (-1, 1):
                tbox(Vector((sx * (s / 2 - th / 2), y, 0)), Z, Y, X, (s - 2 * th, hs, th), sa if j % 2 else sl, 0.004)
        pk = s / 2 - th - 0.045 * s
        for sx in (-1, 1):
            for sz in (-1, 1):
                tbox(Vector((sx * pk, 0.49 * s, sz * pk)), X, Y, Z, (0.09 * s, 0.98 * s, 0.09 * s), fr, 0.004)
                for y in (0.135 * s, 0.865 * s):
                    tlathe([(0.006, 0.0), (0.005, 0.003)], Vector((sx * pk * 1.0, y, sz * (s / 2))), Vector((0, 0, sz)),
                           "Nail", segs=6, cap=True)
        inner = s - 2 * th
        tbox(Vector((0, 0.02 * s, 0)), X, Y, Z, (inner, 0.04 * s, inner), sa)
        if not fill:
            for k in range(4):
                z = -s / 2 + s / 8 + k * s / 4
                tbox(Vector((0, s + 0.0225 * s, z)), X, Y, Z, (s, 0.045 * s, s / 4 - 0.014 * s), sl if k % 2 else sa,
                     0.004)
            F = Fr(Vector((0, 0.5 * s, s / 2 + 0.0015)), X, Y, Z)
            blossom_mon(F, (0, 0, 0), 0.06 * s, "Ink", "Ink", dz=0.0)
            return
        tbox(Vector((0, 0.39 * s, 0)), X, Y, Z, (inner - 0.01 * s, 0.7 * s, inner - 0.01 * s), "Pile")
        spec = {"oranges": (0.105, ["Orange", "Orange2"]), "apples": (0.1, ["Apple", "Apple2", "AppleG"]),
                "greens": (0.135, ["Cabbage", "Cabbage2"])}[fill]
        r = spec[0] * s
        n = max(3, round(inner / (r * 2.05)))
        step = inner / n
        pos = []
        for a in range(n):
            for b in range(n):
                pos.append((-inner / 2 + step * (a + 0.5), 0.74 * s + r * 0.7 + rng.uniform(-0.1, 0.15) * r,
                            -inner / 2 + step * (b + 0.5)))
        for a in range(n - 1):
            for b in range(n - 1):
                if (a + b) % 2 and n > 3:
                    continue
                pos.append((-inner / 2 + step * (a + 1), 0.74 * s + r * 2.05, -inner / 2 + step * (b + 1)))
        for i, p in enumerate(pos):
            m = spec[1][i % len(spec[1])] if fill != "apples" else (spec[1][2] if i % 5 == 2 else spec[1][i % 2])
            if fill == "greens":
                ball(p, r * 0.8, m, sub=2, squash=(1, 0.9, 1), rng=rng, rough=0.05)
                for k in range(5):
                    a = k * math.tau / 5 + rng.uniform(0, 1)
                    d = Vector((math.cos(a), 0.6, math.sin(a))).normalized()
                    leaf(Vector(p) + d * r * 0.5, d, r * 0.9, r * 0.9, m, droop=0.5)
            else:
                ball(p, r, m, sub=2, squash=(1, 0.92, 1), rng=rng, rough=0.03)
                tlathe([(0.004, 0.0), (0.003, 0.015 * s)], Vector(p) + Vector((0, r * 0.9, 0)), Y, "Stem", segs=4,
                       cap=True)
    return build


def rak_omikuji(rng):
    rng = random.Random(59)
    for sx in (-1, 1):
        beam(Vector((sx * 0.45, 0.0, 0)), Vector((sx * 0.45, 1.42, 0)), 0.06, 0.06, "Timber", bevel=0.008)
        rock((sx * 0.45, 0.0, 0.0), (0.07, 0.07, 0.04), "WellStoneDark", rng, sub=1, rough=0.1, flat=0.6)
    bamboo((-0.52, 1.25, 0.0), (0.52, 1.25, 0.0), 0.024, nodes=2, m="Bamboo2", segs=10)
    bamboo((-0.52, 0.92, 0.0), (0.52, 0.92, 0.0), 0.02, nodes=2, m="Bamboo2", segs=10)
    # Little gable roof over the rack.
    for sz in (-1, 1):
        tbox(Vector((0, 1.47, sz * 0.09)), X, Vector((0, 0.86, -sz * 0.5)).normalized(),
             Vector((0, sz * 0.5, 0.86)).normalized(), (1.12, 0.022, 0.21), "Shingle", 0.004)
    beam(Vector((-0.58, 1.525, 0)), Vector((0.58, 1.525, 0)), 0.04, 0.04, "TimberH", up=Vector((0, 0, 1)), bevel=0.005)
    # Papers already tied on the lower bar: folded strips knotted round it.
    for k in range(16):
        x = -0.42 + k * 0.056 + rng.uniform(-0.01, 0.01)
        c = Vector((x, 0.92, 0.0))
        tlathe([(0.024, -0.008), (0.026, 0.0), (0.024, 0.008)], c, X, "Paper", segs=8)
        for sgn in (-1, 1):
            tip = c + Vector((rng.uniform(-0.01, 0.01), -0.05 - rng.uniform(0, 0.02), sgn * 0.012))
            poly([c + Vector((-0.008, -0.02, sgn * 0.02)), c + Vector((0.008, -0.02, sgn * 0.02)),
                  tip + Vector((0.008, 0, 0)), tip + Vector((-0.008, 0, 0))], "Paper", want=(0, 0, sgn))
    # Shelf with the hexagonal draw box and a coin box.
    tbox(Vector((0, 0.62, 0.0)), X, Y, Z, (0.84, 0.03, 0.16), "TimberH", 0.004)
    hexp((-0.2, 0, 0.0), 0.05, 0.05, 0.635, 0.8, "SignBoard")
    tlathe([(0.005, 0.0), (0.004, 0.03)], (-0.2, 0.8, 0.0), Y, "Bamboo2", segs=6, cap=True)
    tbox(Vector((0.18, 0.68, 0.0)), X, Y, Z, (0.14, 0.09, 0.1), "SignBoard2", 0.004)
    tbox(Vector((0.18, 0.727, 0.0)), X, Y, Z, (0.08, 0.004, 0.012), "Ink")


def lonceng_angin(rng):
    rng = random.Random(61)
    polytube([(0, 0.09, 0), (0, -0.09, 0)], 0.003, "Rope", segs=4)
    tlathe([(0.0, -0.094), (0.07, -0.094), (0.072, -0.1), (0.07, -0.108), (0.0, -0.108)], (0, 0, 0), Y, "Timber",
           segs=16, cap=False)
    rods = [(0.05, 0.0, 0.22), (-0.05, 0.0, 0.18), (0.0, 0.05, 0.24), (0.0, -0.05, 0.2), (0.035, 0.035, 0.16)]
    for x, z, L in rods:
        polytube([(x, -0.108, z), (x, -0.12, z)], 0.0015, "Rope", segs=3)
        tlathe([(0.008, 0.0), (0.008, L)], (x, -0.12 - L, z), Y, "Brass", segs=10, cap=True)
    polytube([(0, -0.108, 0), (0, -0.4, 0)], 0.0015, "Rope", segs=3)
    tlathe([(0.0, -0.006), (0.03, -0.006), (0.03, 0.006), (0.0, 0.006)], (0, -0.27, 0), Y, "Timber", segs=12)
    F = Fr(Vector((0, -0.45, 0)), X, Y, Z)
    F.box((0, 0, 0), (0.05, 0.1, 0.002), "Paper")
    strokes(F, -0.015, 0.03, 0.02, -0.03, 0.0012, rng)


def hammock(rng):
    rng = random.Random(67)
    start, end = Vector((-7, 1.4, 6)), Vector((-4, 1.4, 8))
    L = (Vector((end.x, 0, end.z)) - Vector((start.x, 0, start.z))).length
    zh = L * 0.42
    # Striped cloth bed, sagging along and across.
    nx, nz = 8, 22
    for i in range(nx):
        m = "HamA" if (i // 2) % 2 == 0 else "HamB"
        rows = []
        for j in range(nz + 1):
            z = -zh + 2 * zh * j / nz
            row = []
            for xi in (i, i + 1):
                x = -0.26 + 0.52 * xi / nx
                y = -0.12 * (1 - (z / zh) ** 2) - 0.05 * (1 - (x / 0.26) ** 2) * (1 - (z / zh) ** 2) ** 0.5
                row.append(Vector((x, y, z)))
            rows.append(row)
        surf(rows, m, (0, 1, 0))
        surf([[p - Vector((0, 0.006, 0)) for p in r] for r in rows], m, (0, -1, 0))
    # Edge cords and spreader bars.
    for sx in (-1, 1):
        polytube([(sx * 0.262, -0.12 * (1 - (z / zh) ** 2) + 0.004, z) for z in [-zh + 2 * zh * j / 12
                                                                                  for j in range(13)]],
                 0.008, "Rope", segs=5)
    for sz in (-1, 1):
        beam(Vector((-0.3, 0.0, sz * zh)), Vector((0.3, 0.0, sz * zh)), 0.03, 0.03, "TimberH", bevel=0.006)
        ring = Vector((0, 0.35, sz * L / 2))
        for k in range(7):
            x = -0.27 + 0.09 * k
            polytube([(x, 0.0, sz * zh), ring], 0.003, "Rope", segs=3)
        tlathe([(0.02, -0.004), (0.022, 0.0), (0.02, 0.004)], ring, Z, "Copper", segs=10)
        polytube([ring, ring + Vector((0, 0.0, sz * 0.12))], 0.008, "Rope", segs=4)
    # A pillow and an open book left on it.
    ball((0.0, -0.05, -zh * 0.75), 0.1, "Pillow", sub=2, squash=(1.6, 0.5, 0.9), rng=rng, rough=0.04)
    c = Vector((0.04, -0.15, 0.25))
    for sgn in (-1, 1):
        F = Fr(c, Vector((sgn * 0.97, 0.24, 0)).normalized(), Vector((0, 0, 1)), Vector((-sgn * 0.24, 0.97, 0)))
        F.box((0.05, 0, -0.004), (0.1, 0.15, 0.004), "BookCover")
        F.box((0.048, 0, 0.004), (0.095, 0.142, 0.012), "BookPage")


def monumen(rng):
    rng = random.Random(71)
    F = frame((0, 0, 0))
    F.box((0, 0.15, 0), (1.4, 0.3, 1.4), "MonStone3", bevel=0.03)
    F.box((0, 0.4, 0), (1.2, 0.2, 1.2), "MonStone2", bevel=0.025)
    F.box((0, 0.55, 0), (1.0, 0.1, 1.0), "MonStone", bevel=0.02)
    # Obelisk with faces to the four axes, pyramidion, carved blossom band.
    y0, y1, w0, w1 = 0.6, 2.4, 0.17, 0.075
    c0 = [Vector((sx * w0, y0, sz * w0)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    c1 = [Vector((sx * w1, y1, sz * w1)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        j = (i + 1) % 4
        mid = (c0[i] + c0[j]) * 0.5
        poly([c0[i], c0[j], c1[j], c1[i]], "MonStone", want=Vector((mid.x, 0, mid.z)))
    apex = Vector((0, 2.5, 0))
    for i in range(4):
        j = (i + 1) % 4
        mid = (c1[i] + c1[j]) * 0.5
        poly([c1[i], c1[j], apex], "MonStone", want=Vector((mid.x, 0.5, mid.z)))
    for face_ in range(4):
        ang = face_ * math.pi / 2
        ex = Vector((math.cos(ang), 0, -math.sin(ang)))
        ez = Vector((math.sin(ang), 0, math.cos(ang)))
        y = 2.1
        w = w0 + (w1 - w0) * (y - y0) / (y1 - y0)
        tilt = math.atan2(w0 - w1, y1 - y0)
        Fm = Fr(ez * (w + 0.001) + Vector((0, y, 0)), ex, Vector((0, math.cos(tilt), 0)) + ez * math.sin(tilt), ez)
        blossom_mon(Fm, (0, 0, 0), 0.05, "MonStone2", "MonStone3", dz=0.002)
    # Bronze frame round the plaque (the dark plaque + name stay in code at z .165).
    yP = 1.0
    wP = w0 + (w1 - w0) * (yP - y0) / (y1 - y0)
    tilt = math.atan2(w0 - w1, y1 - y0)
    up = Vector((0, math.cos(tilt), math.sin(tilt)))
    Fp = Fr(Vector((0, yP, wP)), X, up, Vector((0, -math.sin(tilt), math.cos(tilt))))
    for (cx, cy, sx, sy) in ((0, 0.265, 0.36, 0.03), (0, -0.265, 0.36, 0.03), (-0.165, 0, 0.03, 0.56),
                             (0.165, 0, 0.03, 0.56)):
        Fp.box((cx, cy, 0.006), (sx, sy, 0.012), "Bronze", bevel=0.003)
    # Flowers someone left on the step, and a small stone stack.
    for k in range(7):
        a = -0.6 + k * 0.2
        d = Vector((math.sin(a) * 0.3, 0.12, 0.95)).normalized()
        base = Vector((0.25, 0.605, 0.42))
        tip = base + d * 0.16
        polytube([base, tip], 0.004, "Stem", segs=4)
        flower5(tip, d, 0.03, rng, petal=rng.choice(["Petal", "PetalPink"]))
    polytube([(0.22, 0.61, 0.42), (0.28, 0.61, 0.44)], 0.01, "RibbonRed", segs=6)
    for k, (sz, h) in enumerate(((0.06, 0.03), (0.045, 0.025), (0.03, 0.02))):
        rock((-0.35, 0.6 + sum(x[1] for x in ((0.06, 0.03), (0.045, 0.025), (0.03, 0.02))[:k]) * 1.6, 0.4),
             (sz, sz * 0.85, h), "WellStoneDark", rng, sub=2, rough=0.08, flat=0.6)
    for k in range(10):
        a = rng.uniform(0, math.tau)
        ball((math.cos(a) * 0.7, 0.02, math.sin(a) * 0.7), rng.uniform(0.03, 0.05), "Moss", sub=1,
             squash=(1.4, 0.4, 1.2), rng=rng, rough=0.25)


def rakit_lentera(rng):
    for k in range(4):
        z = -0.0675 + k * 0.045
        tbox(Vector((0, -0.05, z)), X, Y, Z, (0.2, 0.025, 0.04), "Bamboo2" if k % 2 else "Timber", 0.004)
    for sx in (-1, 1):
        beam(Vector((sx * 0.08, -0.035, -0.09)), Vector((sx * 0.08, -0.035, 0.09)), 0.012, 0.012, "Timber")
    for sx in (-1, 1):
        for sz in (-1, 1):
            beam(Vector((sx * 0.072, -0.03, sz * 0.072)), Vector((sx * 0.072, 0.175, sz * 0.072)), 0.01, 0.01,
                 "Kumiko")
    hexp((0, 0, 0), 0.115, 0.03, 0.17, 0.215, "Timber", rot=math.pi / 4)
    tlathe([(0.006, 0.0), (0.004, 0.025)], (0, 0.215, 0), Y, "Timber", segs=6, cap=True)


def kertas_apung(rng):
    rows_all = []
    for side in range(4):
        ang = side * math.pi / 2
        ex = Vector((math.cos(ang), 0, -math.sin(ang)))
        ez = Vector((math.sin(ang), 0, math.cos(ang)))
        rows = []
        for i in range(7):
            y = -0.02 + 0.18 * i / 6
            row = []
            for j in range(7):
                u = -0.068 + 0.136 * j / 6
                bulge = 0.006 * math.sin(math.pi * j / 6) * math.sin(math.pi * i / 6)
                row.append(ex * u + Vector((0, y, 0)) + ez * (0.068 + bulge))
            rows.append(row)
        surf(rows, "Paper", tuple(ez))
        rows_all.append(rows)


def karangan(rng):
    rng = random.Random(73)
    R = 0.55
    # Woven vine ring: three twisted strands round the circle (in the xy plane, facing +z).
    for s in range(3):
        pts = []
        for i in range(73):
            a = i / 72 * math.tau
            tw = a * 6 + s * math.tau / 3
            r = R + 0.025 * math.cos(tw)
            pts.append((math.cos(a) * r, math.sin(a) * r, 0.025 * math.sin(tw)))
        polytube(pts, 0.014, "Vine", segs=5)
    # Leaves and apricot blossoms round the ring.
    for k in range(40):
        a = k / 40 * math.tau + rng.uniform(-0.05, 0.05)
        c = Vector((math.cos(a) * R, math.sin(a) * R, 0.02))
        tang = Vector((-math.sin(a), math.cos(a), 0))
        out = Vector((math.cos(a), math.sin(a), 0))
        d = (tang * (1 if k % 2 else -1) + out * rng.uniform(-0.6, 0.6) + Vector((0, 0, 0.5))).normalized()
        leaf(c, d, rng.uniform(0.07, 0.1), 0.04, "Leaf", droop=0.0, up=(0, 0, 1))
    for k in range(18):
        a = k / 18 * math.tau + rng.uniform(-0.08, 0.08)
        c = Vector((math.cos(a) * (R + rng.uniform(-0.03, 0.03)), math.sin(a) * (R + rng.uniform(-0.03, 0.03)), 0.05))
        flower5(c, (math.cos(a) * 0.3, math.sin(a) * 0.3, 1), rng.uniform(0.04, 0.055), rng,
                petal=["Petal", "PetalPink", "Flower"][k % 3])
    # Two ribbon tails from the bottom.
    for i, dx in enumerate((-0.1, 0.1)):
        m = "RibbonRed" if i == 0 else "RibbonGold"
        rows = []
        for j in range(7):
            t = j / 6
            y = -R - 0.3 * t
            x = dx + (0.03 * t if dx > 0 else -0.03 * t) + 0.01 * math.sin(t * 6)
            z = 0.01 + 0.015 * math.sin(t * 5 + i)
            rows.append([Vector((x - 0.03, y, z)), Vector((x + 0.03, y, z))])
        surf(rows, m, (0, 0, 1))
        surf([[p - Vector((0, 0, 0.003)) for p in r] for r in rows], m, (0, 0, -1))
    tlathe([(0.0, -0.02), (0.035, -0.02), (0.035, 0.02), (0.0, 0.02)], (0, -R - 0.01, 0.03), Z, "RibbonRed", segs=10)


# --------------------------------------------------------------------------
# world props
# --------------------------------------------------------------------------
def penanda(rng):
    rng = random.Random(79)
    spots = [(-7 * i / 4, -i / 4) for i in (1, 2, 3)] + [(7 * i / 4, -i / 4) for i in (1, 2, 3)]
    for (x, z) in spots:
        v0 = nverts()
        tlathe([(0.0, 0.0), (0.24, 0.0), (0.245, 0.006), (0.235, 0.011), (0.0, 0.012)], (x, 0, z), Y, "Plate",
               segs=24, cap=False)
        F = Fr(Vector((x, 0.0125, z)), X, Vector((0, 0, -1)), Y)
        blossom_mon(F, (0, 0, 0), 0.12, "PlateDark", "PlateDark", dz=0.0)
        for k in range(6):
            a = rng.uniform(0, math.tau)
            ball((x + math.cos(a) * 0.24, 0.006, z + math.sin(a) * 0.24), rng.uniform(0.015, 0.025), "Moss", sub=1,
                 squash=(1.4, 0.4, 1.2), rng=rng, rough=0.25)


def tali_umbul(rng):
    anchor = Vector((0, 4.0, 0))
    lows = [(9, 2.8, 0), (4.5, 2.8, 7.8), (-4.5, 2.8, 7.8), (-9, 2.8, 0), (-4.5, 2.8, -7.8), (4.5, 2.8, -7.8)]
    for lo in lows:
        lo = Vector(lo)
        pts = []
        for i in range(25):
            t = i / 24
            p = anchor + (lo - anchor) * t
            p.y -= math.sin(t * math.pi) * 0.15
            pts.append(p)
        polytube(pts, 0.007, "Rope", segs=5)
        for i in range(7):
            t = (i + 0.5) / 7
            p = anchor + (lo - anchor) * t
            p.y -= math.sin(t * math.pi) * 0.15
            ball(p, 0.012, "Rope", sub=1, squash=(1.3, 1, 1))


PROPS = [
    ("Sumur", sumur, 0.0, 0.0), ("Ember", ember, 2.0, 0.5), ("PapanArah", papan_arah, 3.5, 0.0),
    ("BangkuNatural", bangku("Natural"), 5.5, 0.0), ("BangkuAged", bangku("Aged"), 7.5, 0.0),
    ("BangkuPainted", bangku("Painted"), 9.5, 0.0),
    ("KursiNatural", kursi("Natural"), 11.0, 0.0), ("KursiPainted", kursi("Painted"), 12.0, 0.0),
    ("Peti", crate("Natural"), 13.0, 0.0), ("PetiAged", crate("Aged"), 14.0, 0.0),
    ("PetiJeruk", crate("Natural", "oranges"), 15.0, 0.0), ("PetiJerukAged", crate("Aged", "oranges"), 16.0, 0.0),
    ("PetiApel", crate("Natural", "apples"), 17.0, 0.0), ("PetiSayur", crate("Natural", "greens"), 18.0, 0.0),
    ("RakOmikuji", rak_omikuji, 20.0, 0.0), ("LoncengAngin", lonceng_angin, 22.0, 0.7),
    ("Hammock", hammock, 25.0, 1.05), ("Monumen", monumen, 29.0, 0.0),
    ("RakitLentera", rakit_lentera, 32.0, 0.06), ("KertasApung", kertas_apung, 33.0, 0.06),
    ("Karangan", karangan, 35.0, 1.0),
    ("Penanda", penanda, 60.0, 0.0), ("TaliUmbul", tali_umbul, 90.0, 0.0),
]
build_bake_export(PROPS, "peta-jalan", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.6,
                  ao_distance=0.3, ao_strength=0.8, normal_res=2048)
