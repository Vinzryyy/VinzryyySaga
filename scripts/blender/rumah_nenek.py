"""
Ruang dalam Rumah Nenek (cerita Tas Pos), warna + AO terpanggang; cahaya
jendela real-time di halaman. Ukuran sama dengan
src/components/taman/cerita/rumahNenek.js.
Koordinat three.js: jendela besar di -x, dinding gambar di -z, pintu di +z.

  LantaiNenek  alas tegel (motifnya dari halaman)
  RuangNenek   dinding, jendela, pintu, meja bundar, bufet, kursi
  TutupKaleng  tutup kaleng biskuit (dibuka saat disentuh)
  GordenNenek  kain gorden (melambai di halaman)
  PotKacamata  pot di ambang jendela (kacamatanya digambar kode)

  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/rumah_nenek.py -- \\
      [--out public/models] [--res 3072] [--samples 32] [--stats 1]
"""
import math
import os
import sys

import bpy  # noqa: F401

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 3072))
SAMPLES = int(arg("--samples", 32))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403
from stasiun_kit import V3, box, cyl  # noqa: E402

K.PAL.update({
    "Floor": ("#c99763", "wood_v"), "FloorB": ("#bd8a57", "wood_v"), "FloorC": ("#d4a571", "wood_v"),
    "Wall": ("#fff3d8", "plaster"), "Sage2": ("#93ab84", "wood_v"), "SageD": ("#7f9871", "wood_h"),
    "Beam": ("#8f5a35", "wood_h"), "Post": ("#8f5a35", "wood_v"), "Ceil": ("#ecdab6", "wood_h"),
    "Meja": ("#9c6238", "wood_h"), "Kain": ("#fffaf0", "cloth"), "Renda": ("#f3c9b4", "cloth"),
    "Bufet": ("#ab6f41", "wood_h"), "Kuning": ("#efc05a", "cloth"), "Terakota": ("#d9805a", "cloth"),
    "Biru": ("#7fa9bf", "cloth"), "Krem": ("#f1dfbd", "cloth"), "Muda": ("#eeb0a4", "cloth"),
    "Porselen": ("#fdf9f0", "plain"), "Teh": ("#a8602c", "plain"), "Kaleng": ("#c8503f", "plain"), "KalengT": ("#e9c66c", "plain"),
    "Radio": ("#9a5c34", "wood_h"), "RadioK": ("#e8d3a4", "cloth"), "Emas": ("#d8a848", "plain"), "Gelap": ("#4a3528", "plain"),
    "Pot": ("#d2784e", "plain"), "PotB": ("#6fa0a8", "plain"), "Tanah": ("#5a4030", "plain"),
    "Ubin": ("#ffffff", "plain"), "Besi": ("#34454a", "plain"), "Teralis": ("#f4ecd8", "plain"), "Klepon": ("#7fae4c", "plain"), "Ijuk": ("#5b4030", "wood_v"),
    "Apri": ("#f0a04a", "plain"), "Apri2": ("#ee8f52", "plain"), "Teko": ("#86b0a6", "plain"),
    "Rotan": ("#d9b071", "wood_h"), "Bingkai": ("#b98352", "wood_h"),
})
X, Z0, Z1, H = 2.7, -2.3, 2.5, 2.7
JZ0, JZ1, JY0, JY1 = -1.55, 0.95, 0.86, 2.2   # bukaan jendela
MEJA = (0.35, 0.15)
BUFET_X = 2.38
GORDEN = ((JZ0 - 0.26, JZ0 + 0.12), (JZ1 - 0.12, JZ1 + 0.26))


def daun(p, n, r, h, m, rng):
    """Rumpun daun pita dari p, menjuntai keluar."""
    for i in range(n):
        a = math.tau * i / n + rng.uniform(-0.2, 0.2)
        L = r * rng.uniform(0.7, 1.1)
        d = V3(math.cos(a), 0, math.sin(a))
        s = V3(-d.z, 0, d.x)
        rows = []
        for j in range(7):
            t = j / 6
            w = 0.017 * math.sin(math.pi * min(0.97, 0.18 + 0.8 * t))
            c = p + d * (L * t) + Y * (h * (4 * t * (1 - t) * 0.8 + 0.25 * t - 0.75 * t * t))
            rows.append([c - s * w, c - Y * 0.004, c + s * w])
        surf(rows, m if i % 3 else "LeafLight", want=(0, 1, 0))


def pot(p, r, h, m):
    tlathe([(0.0, 0.0), (r * 0.72, 0.0), (r, h * 0.86), (r * 1.1, h * 0.88), (r * 1.1, h), (r * 0.96, h), (r * 0.94, h * 0.9), (0.0, h * 0.9)], p, Y, m, segs=26)
    tlathe([(r * 0.93, 0.0), (0.0, 0.0)], p + Y * (h * 0.915), Y, "Tanah", segs=20)


def cangkir(p, isi):
    tlathe([(0.0, 0.004), (0.045, 0.004), (0.07, 0.016), (0.072, 0.02), (0.046, 0.011), (0.0, 0.01)], p, Y, "Porselen", segs=28)
    q = p + Y * 0.012
    tlathe([(0.0, 0.0), (0.022, 0.0), (0.036, 0.02), (0.042, 0.056), (0.039, 0.057), (0.033, 0.022), (0.0, 0.01)], q, Y, "Porselen", segs=28)
    pts = [q + V3(0.036 + 0.026 * math.sin(math.pi * k / 7), 0.048 - 0.034 * k / 7, 0) for k in range(8)]
    polytube(pts, 0.005, "Porselen", segs=6)
    tlathe([(0.0405, 0.05), (0.0425, 0.0535), (0.0405, 0.057)], q, Y, "Renda", segs=28)
    if isi:
        tlathe([(0.0385, 0.0), (0.0, 0.0)], q + Y * 0.044, Y, "Teh", segs=24)


def kursi(c, yaw, m):
    F = frame(c, (0, yaw, 0))
    for sx in (-1, 1):
        for sz in (-1, 1):
            tube3(F.p(sx * 0.19, 0.0, sz * 0.18), F.p(sx * 0.17, 0.43, sz * 0.165), 0.018, "Post", segs=10)
        tube3(F.p(sx * 0.17, 0.43, -0.165), F.p(sx * 0.18, 0.92, -0.24), 0.017, "Post", segs=10)
    F.box((0, 0.445, 0), (0.43, 0.035, 0.42), "Meja", bevel=0.012)
    F.box((0, 0.485, 0.005), (0.39, 0.055, 0.37), m, bevel=0.024)
    for y, z in ((0.62, -0.19), (0.75, -0.21), (0.88, -0.232)):
        F.box((0, y, z), (0.36, 0.06, 0.02), "Meja", bevel=0.007)


def ruang(rng):
    # Dinding: plester di atas, papan hijau muda di bawah.
    L = Z1 - Z0
    zc = (Z0 + Z1) / 2
    box((0, H / 2, Z0 - 0.04), (2 * X + 0.2, H, 0.08), "Wall")
    box((X + 0.04, H / 2, zc), (0.08, H, L), "Wall")
    for a, b in ((Z0, JZ0), (JZ1, Z1)):
        box((-X - 0.04, H / 2, (a + b) / 2), (0.08, H, b - a), "Wall")
    box((-X - 0.04, JY0 / 2, (JZ0 + JZ1) / 2), (0.08, JY0, JZ1 - JZ0), "Wall")
    box((-X - 0.04, (JY1 + H) / 2, (JZ0 + JZ1) / 2), (0.08, H - JY1, JZ1 - JZ0), "Wall")
    PX = -0.9                                    # poros pintu
    for a, b in ((-X, PX - 0.46), (PX + 0.46, X)):
        box(((a + b) / 2, H / 2, Z1 + 0.04), (b - a, H, 0.08), "Wall")
    box((PX, (2.05 + H) / 2, Z1 + 0.04), (0.92, H - 2.05, 0.08), "Wall")

    def lambris(a, b, at, ex, ez):
        m = max(1, round((b - a) / 0.13))
        w = (b - a) / m
        for i in range(m):
            tbox(at(a + (i + 0.5) * w, 0.4, 0.009), ex, Y, ez, (w - 0.006, 0.72, 0.018), "Sage2", bevel=0.004)
        tbox(at((a + b) / 2, 0.79, 0.02), ex, Y, ez, (b - a, 0.05, 0.045), "SageD", bevel=0.008)
        tbox(at((a + b) / 2, 0.055, 0.014), ex, Y, ez, (b - a, 0.11, 0.03), "SageD", bevel=0.006)
        tbox(at((a + b) / 2, H - 0.05, 0.02), ex, Y, ez, (b - a, 0.1, 0.05), "Beam", bevel=0.008)

    lambris(-X, X, lambda u, y, d: V3(u, y, Z0 + d), X_, Z)
    lambris(Z0, Z1, lambda u, y, d: V3(X - d, y, u), Z, -X_)
    lambris(Z0, Z1, lambda u, y, d: V3(-X + d, y, u), Z, X_)
    for a, b in ((-X, PX - 0.52), (PX + 0.52, X)):
        lambris(a, b, lambda u, y, d: V3(u, y, Z1 - d), X_, -Z)
    # Kertas dinding: bunga aprikot kecil berjajar di atas lambris.
    n = 24
    for i in range(n):
        bunga(V3(-X + (i + 0.5) * 2 * X / n, 0.885, Z0 + 0.001), X_, Z)
    n = 21
    for i in range(n):
        bunga(V3(X - 0.001, 0.885, Z0 + (i + 0.5) * L / n), Z, -X_)
    # Langit-langit papan dan balok, dengan alas gelap di atas celahnya.
    box((0, H + 0.05, (Z0 + Z1) / 2), (2 * X, 0.02, Z1 - Z0), "Gelap")
    for i in range(22):
        box((0, H + 0.02, Z0 + (i + 0.5) * L / 22), (2 * X, 0.03, L / 22 - 0.008), "Ceil")
    for z in (-1.35, 0.1, 1.55):
        box((0, H - 0.07, z), (2 * X, 0.13, 0.11), "Beam", bevel=0.014)
    # Jendela besar: ambang dalam, kusen, dua palang.
    jz, jl = (JZ0 + JZ1) / 2, JZ1 - JZ0
    box((-X + 0.1, JY0 - 0.02, jz), (0.34, 0.045, jl + 0.2), "Beam", bevel=0.012)
    box((-X, JY1 + 0.03, jz), (0.16, 0.08, jl + 0.16), "Beam", bevel=0.012)
    for z in (JZ0 - 0.02, JZ1 + 0.02):
        box((-X, (JY0 + JY1) / 2, z), (0.14, JY1 - JY0, 0.08), "Post", bevel=0.01)
    for k in (1, 2):
        box((-X - 0.01, (JY0 + JY1) / 2, JZ0 + jl * k / 3), (0.06, JY1 - JY0, 0.05), "Post", bevel=0.006)
    box((-X - 0.01, 1.82, jz), (0.05, 0.035, jl), "Beam", bevel=0.005)
    # Teralis: ulir di kaca atas dan palang tipis di bawah.
    for k in range(3):
        zc_ = JZ0 + jl * (k + 0.5) / 3
        o = V3(-X - 0.05, 2.0, zc_)
        for s in (-1, 1):
            lingkar(o + Z * (s * 0.17), Z, Y, 0.075, "Teralis", 0.0065)
            lingkar(o + Z * (s * 0.3) - Y * 0.02, Z, Y, 0.05, "Teralis", 0.0065, segs=18)
        ax = [(0.0, 0.15), (0.075, 0.0), (0.0, -0.15), (-0.075, 0.0), (0.0, 0.15)]
        polytube([o + Z * a + Y * h for a, h in ax], 0.0065, "Teralis", segs=7)
    for y in (1.12, 1.5):
        tube3(V3(-X - 0.05, y, JZ0), V3(-X - 0.05, y, JZ1), 0.0065, "Teralis", segs=7)
    # Gorden tipis di kedua sisi, digantung di batang.
    tube3(V3(-X + 0.13, 2.36, JZ0 - 0.3), V3(-X + 0.13, 2.36, JZ1 + 0.3), 0.013, "Emas", segs=10)
    for z in (JZ0 - 0.31, JZ1 + 0.31):
        ball(V3(-X + 0.13, 2.36, z), 0.026, "Emas", sub=2)
    for z0, z1 in GORDEN:
        box((-X + 0.135, 2.35 - 1.72 * 0.62, (z0 + z1) / 2), (0.075, 0.05, 0.24), "Terakota", bevel=0.018)
    # Pintu, dengan alas gelap di balik celah papannya.
    box((PX, 1.02, Z1 + 0.055), (0.96, 2.08, 0.02), "Gelap")
    box((PX, H - 0.05, Z1 - 0.02), (0.9, 0.1, 0.05), "Beam", bevel=0.008)
    for k in range(5):
        box((PX - 0.44 + 0.088 + k * 0.176, 1.01, Z1 + 0.02), (0.17, 2.02, 0.045), "Sage2", bevel=0.006)
    for y in (0.35, 1.05, 1.75):
        box((PX, y, Z1 - 0.012), (0.84, 0.1, 0.028), "SageD", bevel=0.008)
    for s in (-1, 1):
        box((PX + s * 0.49, H / 2, Z1 - 0.01), (0.09, H, 0.14), "Post", bevel=0.012)
    box((PX, 2.1, Z1 - 0.01), (1.1, 0.1, 0.15), "Beam", bevel=0.012)
    ball(V3(PX + 0.33, 1.02, Z1 - 0.055), 0.032, "Emas", sub=2)
    box((PX, 0.008, Z1 - 0.42), (0.86, 0.016, 0.52), "Terakota", bevel=0.005)
    for s in (-1, 1):
        box((PX, 0.017, Z1 - 0.42 + s * 0.2), (0.86, 0.004, 0.03), "Krem")
    # Karpet bundar beranyam.
    for i, m in enumerate(["Krem", "Terakota", "Krem", "Biru", "Krem", "Kuning", "Krem", "Terakota"]):
        r0, r1 = 0.98 * i / 8, 0.98 * (i + 1) / 8
        tlathe([(max(r0, 0.001), 0.012), ((r0 + r1) / 2, 0.019), (r1, 0.012), (r1, 0.001)], V3(MEJA[0], 0, MEJA[1]), Y, m, segs=64)
    # Meja bundar, taplak yang menjuntai bergelombang.
    c = V3(MEJA[0], 0, MEJA[1])
    tlathe([(0.0, 0.018), (0.24, 0.018), (0.25, 0.04), (0.2, 0.06), (0.05, 0.1), (0.045, 0.3), (0.065, 0.5), (0.05, 0.66), (0.2, 0.71), (0.0, 0.71)], c, Y, "Meja", segs=30)
    seg = 72
    rows = []
    for r, y, w in ((0.001, 0.742, 0), (0.3, 0.742, 0), (0.545, 0.741, 0), (0.572, 0.728, 0.004), (0.585, 0.65, 0.014), (0.6, 0.55, 0.028), (0.608, 0.49, 0.036)):
        rows.append([c + V3(math.cos(math.tau * k / seg) * (r + w * math.sin(k * math.tau * 9 / seg)), y, math.sin(math.tau * k / seg) * (r + w * math.sin(k * math.tau * 9 / seg))) for k in range(seg + 1)])
    surf(rows, "Kain", want=(0, 1, 0))
    surf([[p + (p - c - Y * p.y).normalized() * 0.002 for p in rows[-2]], [p + (p - c - Y * p.y).normalized() * 0.004 for p in rows[-1]]], "Renda", want=tuple((rows[-1][36] - c - Y * rows[-1][36].y).normalized()))
    # Bordir bunga di lekuk luar taplak.
    for j in range(9):
        a = math.tau * (j + 0.25) / 9
        d = V3(math.cos(a), 0, math.sin(a))
        bunga(c + d * 0.6165 + Y * 0.6, V3(-d.z, 0, d.x), d, 1.7)
    # Sisi dalam taplak: materialnya dua sisi (RumahNenekScene.jsx).
    # Vas kecil di tengah, dua cangkir berhadapan (yang satu masih kosong).
    v = c + Y * 0.742
    tlathe([(0.0, 0.0), (0.038, 0.0), (0.052, 0.045), (0.03, 0.105), (0.024, 0.13), (0.032, 0.145), (0.026, 0.145), (0.018, 0.128), (0.0, 0.12)], v, Y, "PotB", segs=26)
    for i in range(7):
        a = math.tau * i / 7
        q = v + V3(math.cos(a) * 0.065, 0.24 + 0.03 * (i % 3), math.sin(a) * 0.065)
        polytube([v + Y * 0.12, v + V3(math.cos(a) * 0.03, 0.19, math.sin(a) * 0.03), q], 0.0028, "Leaf", segs=5)
        for k in range(5):
            b = math.tau * k / 5
            ball(q + V3(math.cos(b) * 0.013, 0, math.sin(b) * 0.013), 0.0105, ("FlPink", "FlWhite", "FlYellow")[i % 3], sub=1, squash=(1, 0.5, 1))
        ball(q + Y * 0.004, 0.007, "Kuning", sub=1)
    cangkir(v + V3(0.02, 0, 0.33), False)
    cangkir(v + V3(-0.05, 0, -0.33), True)
    # Teko keramik; gagangnya ke arah kursi nenek.
    t = v + V3(-0.25, 0, 0.0)
    tlathe([(0.0, 0.0), (0.045, 0.0), (0.075, 0.03), (0.082, 0.062), (0.066, 0.1), (0.04, 0.116), (0.0, 0.118)], t, Y, "Teko", segs=34)
    tlathe([(0.045, 0.112), (0.042, 0.122), (0.02, 0.133), (0.0, 0.135)], t, Y, "Teko", segs=28)
    ball(t + Y * 0.144, 0.012, "Emas", sub=2)
    polytube([t + V3(0, 0.045, 0.066), t + V3(0, 0.062, 0.1), t + V3(0, 0.1, 0.12), t + V3(0, 0.122, 0.137)], 0.015, "Teko", segs=10, r_end=0.009)
    polytube([t + V3(0, 0.1, -0.052), t + V3(0, 0.112, -0.1), t + V3(0, 0.075, -0.124), t + V3(0, 0.036, -0.074)], 0.0075, "Teko", segs=8)
    prof = [(0.03, 0.075), (0.062, 0.082), (0.1, 0.066), (0.112, 0.045)]
    for i in range(64):                          # blirik enamel
        a = i * 2.39996
        h = 0.033 + 0.07 * ((i * 0.7549) % 1)
        (h0, r0), (h1, r1) = next((p, q) for p, q in zip(prof, prof[1:]) if p[0] <= h <= q[0])
        rr = r0 + (r1 - r0) * (h - h0) / (h1 - h0)
        ball(t + V3(math.cos(a) * rr, h, math.sin(a) * rr), 0.0035 + 0.0015 * (i % 3) / 2, "Porselen", sub=1)
    # Sepiring jajan pasar di atas daun pisang.
    o = v + V3(0.27, 0, 0.05)
    tlathe([(0.0, 0.002), (0.05, 0.002), (0.088, 0.013), (0.09, 0.016), (0.085, 0.016), (0.05, 0.007), (0.0, 0.007)], o, Y, "Porselen", segs=34)
    tlathe([(0.066, 0.011), (0.05, 0.0095), (0.0, 0.0095)], o, Y, "Leaf", segs=14)
    for x, z in ((-0.036, -0.018), (-0.03, 0.02), (-0.002, -0.036), (-0.002, 0.001)):
        ball(o + V3(x, 0.026, z), 0.0165, "Klepon", sub=2)
        for i in range(7):
            a = i * 2.4
            ball(o + V3(x + math.cos(a) * 0.0115, 0.037 - 0.0012 * i, z + math.sin(a) * 0.0115), 0.0026, "Porselen", sub=1)
    for x, z in ((0.032, -0.014), (0.03, 0.024)):
        for i, m in enumerate(("Muda", "Porselen", "Klepon", "Muda")):
            box((o.x + x, o.y + 0.0145 + i * 0.0085, o.z + z), (0.032, 0.0084, 0.026), m, bevel=0.0015)
    # Dua kursi: yang satu ditarik sedikit, seperti menunggu tamu.
    kursi((MEJA[0] + 0.05, 0.0, MEJA[1] + 1.02), math.pi + 0.12, "Kuning")
    kursi((MEJA[0] - 0.05, 0.0, MEJA[1] - 1.28), 0.0, "Terakota")
    # Bufet di kanan: radio, kaleng biskuit, piring.
    b = V3(BUFET_X, 0, -0.35)
    box((b.x, 0.45, b.z), (0.5, 0.74, 1.7), "Bufet", bevel=0.012)
    box((b.x - 0.01, 0.84, b.z), (0.56, 0.04, 1.78), "Meja", bevel=0.012)
    for sz in (-1, 1):
        for sx in (-1, 1):
            tlathe([(0.0, 0.0), (0.022, 0.0), (0.032, 0.09), (0.0, 0.09)], V3(b.x + sx * 0.2, 0, b.z + sz * 0.78), Y, "Post", segs=12)
    for k in range(3):
        z = b.z + (k - 1) * 0.555
        box((b.x - 0.256, 0.7, z), (0.024, 0.17, 0.5), "Meja", bevel=0.008)
        ball(V3(b.x - 0.28, 0.7, z), 0.017, "Emas", sub=2)
        box((b.x - 0.256, 0.34, z), (0.024, 0.48, 0.5), "Meja", bevel=0.008)
        box((b.x - 0.27, 0.34, z), (0.012, 0.36, 0.38), "Bufet", bevel=0.005)
        ball(V3(b.x - 0.28, 0.4, z + 0.2), 0.014, "Emas", sub=2)
    box((b.x, 0.864, b.z), (0.4, 0.007, 1.4), "Krem", bevel=0.002)
    for i in range(17):
        z = b.z - 0.66 + i * 0.0825
        tlathe([(0.041, 0.0), (0.036, 0.0025), (0.0, 0.003)], V3(b.x - 0.293, 0.845, z), -X_, "Krem", segs=20)
        tlathe([(0.013, 0.0032), (0.0, 0.0036)], V3(b.x - 0.293, 0.832, z), -X_, "Renda", segs=12)
    box((b.x - 0.245, 0.8655, b.z), (0.098, 0.004, 1.4), "Krem")
    termos(V3(b.x + 0.06, 0.861, b.z - 0.79))
    # Radio kayu.
    r = V3(b.x + 0.04, 0.868, b.z - 0.46)
    box((r.x, r.y + 0.145, r.z), (0.2, 0.27, 0.42), "Radio", bevel=0.045)
    box((r.x - 0.1, r.y + 0.185, r.z), (0.012, 0.13, 0.33), "RadioK", bevel=0.02)
    for k in range(6):
        box((r.x - 0.108, r.y + 0.137 + k * 0.019, r.z), (0.004, 0.006, 0.3), "Radio")
    box((r.x - 0.103, r.y + 0.073, r.z), (0.01, 0.045, 0.15), "Porselen", bevel=0.006)
    for s in (-1, 1):
        tlathe([(0.024, 0.0), (0.021, 0.02), (0.0, 0.022)], V3(r.x - 0.1, r.y + 0.073, r.z + s * 0.135), -X_, "Emas", segs=20)
    # Kaleng biskuit bundar.
    k = V3(b.x - 0.02, 0.868, b.z + 0.12)
    tlathe([(0.0, 0.0), (0.12, 0.0), (0.123, 0.004), (0.123, 0.09), (0.117, 0.09), (0.117, 0.012), (0.0, 0.012)], k, Y, "Kaleng", segs=40)
    tlathe([(0.116, 0.0), (0.0, 0.0)], k + Y * 0.03, Y, "Krem", segs=30)
    # Isinya: gulungan benang, kancing, gunting.
    for x, z, m in ((-0.055, 0.03, "Biru"), (-0.005, 0.068, "Kaleng"), (0.055, 0.035, "Kuning"), (-0.05, -0.04, "Muda")):
        q = k + V3(x, 0.031, z)
        tlathe([(0.0, 0.0), (0.025, 0.0), (0.025, 0.006), (0.0, 0.006)], q, Y, "Meja", segs=16)
        tlathe([(0.019, 0.005), (0.022, 0.018), (0.019, 0.034)], q, Y, m, segs=16)
        tlathe([(0.0, 0.034), (0.025, 0.034), (0.025, 0.04), (0.007, 0.04), (0.006, 0.034)], q, Y, "Meja", segs=16)
    for x, z, m in ((0.01, 0.01, "Porselen"), (0.03, -0.012, "PotB"), (0.005, -0.03, "Terakota"), (0.075, -0.02, "Porselen"), (-0.005, -0.085, "Emas")):
        tlathe([(0.0, 0.0), (0.0115, 0.0), (0.0115, 0.004), (0.008, 0.003), (0.0, 0.003)], k + V3(x, 0.031, z), Y, m, segs=14)
    for s in (-1, 1):
        o = k + V3(0.035 + s * 0.018, 0.036, -0.082)
        polytube([o + V3(0.014 * math.cos(math.tau * j / 12), 0, 0.014 * math.sin(math.tau * j / 12)) for j in range(13)], 0.0035, "Kaleng", segs=6)
        tube3(o + V3(0, 0, 0.014), o + V3(-s * 0.026, 0.002 * s, 0.075), 0.003, "Porselen", segs=6)
    for i in range(16):
        a = math.tau * i / 16
        ball(k + V3(math.cos(a) * 0.123, 0.045, math.sin(a) * 0.123), 0.012, "KalengT", sub=1)
    # Semangkuk aprikot di ujung bufet.
    o = V3(b.x - 0.03, 0.868, b.z + 0.7)
    tlathe([(0.0, 0.0), (0.05, 0.0), (0.055, 0.012), (0.1, 0.05), (0.112, 0.068), (0.106, 0.068), (0.05, 0.02), (0.0, 0.018)], o, Y, "PotB", segs=32)
    for i, (x, y, z) in enumerate(((-0.05, 0.062, 0.0), (0.012, 0.06, 0.052), (0.045, 0.062, -0.022), (-0.012, 0.06, -0.055), (0.0, 0.112, 0.0))):
        p = o + V3(x, y, z)
        ball(p, 0.036, ("Apri", "Apri2")[i % 2], sub=3, squash=(1, 0.94, 1))
        tube3(p + Y * 0.031, p + V3(0.004, 0.044, 0.003), 0.0025, "Post", segs=5)
    # Rak piring di atas bufet.
    for y in (1.52, 1.9):
        box((X - 0.12, y, b.z), (0.22, 0.03, 1.5), "Meja", bevel=0.007)
        box((X - 0.215, y + 0.045, b.z), (0.014, 0.014, 1.46), "Meja", bevel=0.003)
    for z in (b.z - 0.74, b.z + 0.74):
        box((X - 0.11, 1.75, z), (0.2, 0.62, 0.03), "Meja", bevel=0.007)
    for i in range(6):
        z = b.z - 0.6 + i * 0.24
        d = V3(-0.96, 0.22, 0).normalized()
        o = V3(X - 0.07, 1.655, z)
        tlathe([(0.0, -0.004), (0.062, -0.004), (0.103, 0.014), (0.1, 0.016), (0.06, 0.004), (0.0, 0.004)], o, d, "Porselen", segs=34)
        tlathe([(0.094, 0.0158), (0.084, 0.0125)], o + d * 0.0012, d, ("Biru", "Renda", "Kuning")[i % 3], segs=34)
    for i in range(5):
        p = V3(X - 0.12, 1.916, b.z - 0.56 + i * 0.28)
        h = 0.12 + 0.03 * (i % 2)
        tlathe([(0.0, 0.0), (0.05, 0.0), (0.056, 0.02), (0.056, h), (0.045, h + 0.015), (0.0, h + 0.015)], p, Y, ("Muda", "Porselen", "Biru", "Kuning", "Porselen")[i], segs=24)
        tlathe([(0.05, 0.0), (0.05, 0.024), (0.0, 0.028)], p + Y * (h + 0.012), Y, "Meja", segs=24)
    # Dinding belakang: tujuh bingkai kosong (gambarnya kanvas dari kode).
    for (x, y, w, h) in GAMBAR:
        for s in (-1, 1):
            box((x + s * (w / 2 + 0.014), y, Z0 + 0.018), (0.028, h + 0.056, 0.032), "Bingkai", bevel=0.006)
            box((x, y + s * (h / 2 + 0.014), Z0 + 0.018), (w, 0.028, 0.032), "Bingkai", bevel=0.006)
        box((x, y, Z0 + 0.004), (w, h, 0.008), "Porselen")
    # Kursi malas rotan di sudut jendela, selimut rajut dan keranjang benang.
    F = frame((-1.72, 0, -1.55), (0, 0.62, 0))
    for s in (-1, 1):
        polytube([F.p(s * 0.3, 0.02, 0.3), F.p(s * 0.32, 0.32, 0.31), F.p(s * 0.33, 0.6, 0.24), F.p(s * 0.33, 0.62, -0.1), F.p(s * 0.31, 0.66, -0.3)], 0.021, "Rotan", segs=9)
        polytube([F.p(s * 0.3, 0.02, -0.34), F.p(s * 0.3, 0.42, -0.27), F.p(s * 0.27, 0.95, -0.4)], 0.021, "Rotan", segs=9)
    polytube([F.p(0.27 * math.cos(math.pi * q / 10), 0.95 + 0.13 * math.sin(math.pi * q / 10), -0.4 - 0.03 * math.sin(math.pi * q / 10)) for q in range(11)], 0.021, "Rotan", segs=9)
    for q in range(9):
        u = -0.24 + q * 0.06
        top = 0.95 + 0.13 * math.sqrt(max(0, 1 - (u / 0.27) ** 2))
        polytube([F.p(u, 0.4, -0.265), F.p(u, 0.7, -0.335), F.p(u, top, -0.41)], 0.008, "Rotan", segs=6)
    F.box((0, 0.37, 0.02), (0.6, 0.035, 0.58), "Rotan", bevel=0.012)
    F.box((0, 0.43, 0.02), (0.55, 0.1, 0.54), "Biru", bevel=0.045)
    F.box((0.02, 0.63, -0.21), (0.42, 0.34, 0.1), "Krem", bevel=0.045)
    # Selimut di sandaran lengan kanan.
    for i, m in enumerate(["Terakota", "Krem", "Kuning", "Krem", "Terakota"]):
        z = -0.1 + i * 0.058
        pts = [(0.27, 0.49), (0.3, 0.62), (0.33, 0.655), (0.365, 0.62), (0.375, 0.42), (0.38, 0.24)]
        surf([[F.p(a, h, z - 0.029), F.p(a, h, z + 0.029)] for a, h in pts], m, want=tuple(F.ex + F.ey * 0.8))
        surf([[F.p(a - 0.006, h - 0.006, z - 0.029), F.p(a - 0.006, h - 0.006, z + 0.029)] for a, h in pts], m, want=tuple(-F.ex - F.ey * 0.8))
    q = V3(-2.2, 0, -0.72)
    tlathe([(0.0, 0.0), (0.12, 0.0), (0.165, 0.17), (0.175, 0.18), (0.16, 0.18), (0.112, 0.012), (0.0, 0.012)], q, Y, "Rotan", segs=28)
    for a, m, dy in ((0.3, "Terakota", 0.12), (2.3, "Kuning", 0.13), (4.4, "Biru", 0.12)):
        ball(q + V3(math.cos(a) * 0.065, dy, math.sin(a) * 0.065), 0.068, m, sub=3)
    for s in (-1, 1):
        tube3(q + V3(0.0, 0.13, 0.0), q + V3(s * 0.09, 0.36, 0.05), 0.0045, "Emas", segs=6)
    # Pot lain di ambang jendela.
    for z, r, h, m in ((-1.18, 0.075, 0.12, "PotB"), (0.62, 0.066, 0.11, "Porselen")):
        p = V3(-X + 0.13, JY0 + 0.003, z)
        pot(p, r, h, m)
        daun(p + Y * h * 0.9, 17, 0.17, 0.15, "Leaf", rng)
    # Lampu gantung (bohlamnya dari kode).
    tube3(V3(MEJA[0], H - 0.02, MEJA[1]), V3(MEJA[0], 2.13, MEJA[1]), 0.007, "Gelap", segs=6)
    for d in (0.0, 0.005):
        rows = [[V3(MEJA[0] + math.cos(math.tau * i / 40) * (r_ - d), y - d * 0.3, MEJA[1] + math.sin(math.tau * i / 40) * (r_ - d)) for i in range(41)] for r_, y in ((0.03, 2.13), (0.08, 2.115), (0.17, 2.04), (0.225, 1.94), (0.235, 1.9))]
        surf(rows, "Kuning" if d == 0 else "Porselen", want=(0, 1, 0) if d == 0 else (0, -1, 0))
    # Lubang angin berkisi di atas pintu, lalu gantungan syal.
    box((PX, 2.38, Z1 - 0.004), (0.8, 0.3, 0.008), "Gelap")
    for i in range(9):
        for s in (-1, 1):
            u = -0.4 + i * 0.1
            a, b_ = max(-0.4, min(0.4, u - 0.15)), max(-0.4, min(0.4, u + 0.15))
            if b_ - a > 0.02:
                tube3(V3(PX + a, 2.38 + s * (a - u), Z1 - 0.02), V3(PX + b_, 2.38 + s * (b_ - u), Z1 - 0.02), 0.009, "Bufet", segs=6)
    for y in (2.225, 2.535):
        box((PX, y, Z1 - 0.018), (0.86, 0.03, 0.04), "Bufet", bevel=0.006)
    for s in (-1, 1):
        box((PX + s * 0.415, 2.38, Z1 - 0.018), (0.03, 0.31, 0.04), "Bufet", bevel=0.006)
    box((0.35, 1.62, Z1 - 0.03), (0.7, 0.07, 0.03), "Meja", bevel=0.008)
    for x in (0.1, 0.35, 0.6):
        tube3(V3(x, 1.62, Z1 - 0.04), V3(x, 1.65, Z1 - 0.11), 0.009, "Emas", segs=8)
    for off, ln in ((0.0, 0.62), (0.05, 0.48)):
        rows = [[V3(0.1 - 0.05 - 0.01 * j / 8 + (0.1 + 0.02 * j / 8) * i / 8, 1.655 - ln * j / 8, Z1 - 0.09 - off * 0.6 - 0.008 * math.sin(i * 1.7)) for i in range(9)] for j in range(9)]
        surf(rows, "Terakota", want=(0, 0, -1))
        surf([[p + Z * 0.004 for p in r_] for r_ in rows], "Terakota", want=(0, 0, 1))
        box((0.1, 1.655 - ln + 0.02, Z1 - 0.092 - off * 0.6), (0.125, 0.04, 0.02), "Krem", bevel=0.006)
    mesin_jahit(V3(1.72, 0, 2.24))
    jam_bandul(V3(1.98, 1.62, Z0))
    # Bingkai foto lama dan kalender (gambarnya dari kode).
    for u in (-1, 1):
        box((1.5 + u * 0.27, 1.74, Z1 - 0.016), (0.035, 0.46, 0.03), "Post", bevel=0.007)
        box((1.5, 1.74 + u * 0.2125, Z1 - 0.016), (0.54, 0.035, 0.03), "Post", bevel=0.007)
    box((1.5, 1.74, Z1 - 0.004), (0.52, 0.41, 0.008), "Porselen")
    box((2.2, 1.69, Z1 - 0.004), (0.3, 0.46, 0.008), "Krem")
    # Tikar pandan digulung dan sapu ijuk di pojok.
    d = V3(-0.05, 1, 0.04).normalized()
    p = V3(2.5, 0.0, -2.1)
    tlathe([(0.0, 0.0), (0.075, 0.0), (0.08, 0.01), (0.08, 1.04), (0.075, 1.05), (0.0, 1.04)], p, d, "Rotan", segs=26)
    for h, m in ((0.12, "Kaleng"), (0.2, "Klepon"), (0.8, "Klepon"), (0.88, "Kaleng")):
        tlathe([(0.0805, 0.0), (0.082, 0.004), (0.082, 0.026), (0.0805, 0.03)], p + d * h, d, m, segs=26)
    q = V3(2.24, 0.0, -2.16)
    tube3(q + Y * 0.28, q + V3(0.02, 1.32, -0.09), 0.012, "Rotan", segs=9)
    tlathe([(0.0, 0.0), (0.085, 0.0), (0.075, 0.1), (0.04, 0.24), (0.024, 0.33), (0.0, 0.33)], q + Y * 0.004, Y, "Ijuk", segs=18)
    for h in (0.24, 0.3):
        tlathe([(0.04 - (h - 0.24) * 0.2, 0.0), (0.046 - (h - 0.24) * 0.2, 0.008), (0.04 - (h - 0.24) * 0.2, 0.016)], q + Y * h, Y, "Kaleng", segs=18)
    # Sandal di dekat pintu.
    for x, a in ((-0.27, 0.12), (-0.13, -0.05)):
        S_ = frame((x, 0.0, 2.24), (0, a, 0))
        S_.box((0, 0.011, 0), (0.088, 0.022, 0.235), "Terakota", bevel=0.01)
        for s in (-1, 1):
            polytube([S_.p(s * 0.041, 0.02, -0.01), S_.p(s * 0.028, 0.046, 0.022), S_.p(0, 0.03, 0.065)], 0.007, "Porselen", segs=7)


def lantai(rng):
    """Alas tegel: hanya bayangan lembut; motifnya digambar di RumahNenekScene.jsx."""
    surf([[V3(-X, 0, Z0), V3(X, 0, Z0)], [V3(-X, 0, Z1), V3(X, 0, Z1)]], "Ubin", want=(0, 1, 0))


def lingkar(o, ex, ey, r0, m, tebal, a0=0.0, a1=math.tau, segs=24):
    polytube([o + ex * (math.cos(a0 + (a1 - a0) * i / segs) * r0) + ey * (math.sin(a0 + (a1 - a0) * i / segs) * r0) for i in range(segs + 1)], tebal, m, segs=7)


def bunga(at, ex, ez, k=1.0, ey=None):
    ey = ey or Y
    for i in range(5):
        a = math.tau * i / 5 + 0.3
        tlathe([(0.0125 * k, 0.0008), (0.0105 * k, 0.0028), (0.0, 0.0032)], at + ex * (math.cos(a) * 0.0165 * k) + ey * (math.sin(a) * 0.0165 * k), ez, "Muda", segs=9)
    tlathe([(0.0075 * k, 0.0036), (0.0, 0.0044)], at, ez, "Kuning", segs=9)
    for s in (-1, 1):
        q = at + ex * (0.034 * k * s) - ey * (0.004 * k)
        surf([[q - ex * 0.016 * k + ez * 0.002, q - ey * 0.007 * k + ez * 0.002], [q + ey * 0.007 * k + ez * 0.002, q + ex * 0.016 * k + ez * 0.002]], "Leaf", want=tuple(ez))


def mesin_jahit(c):
    """Mesin jahit injak; penjahitnya duduk di sisi -z."""
    F = frame(tuple(c), (0, 0, 0))
    F.box((0, 0.74, 0), (0.96, 0.036, 0.42), "Meja", bevel=0.01)
    F.box((0, 0.69, -0.02), (0.86, 0.075, 0.34), "Bufet", bevel=0.008)
    for s in (-1, 1):
        x = s * 0.36
        for z in (-0.16, 0.16):
            polytube([F.p(x, 0.66, z * 0.75), F.p(x, 0.4, z * 0.45), F.p(x, 0.14, z * 0.95), F.p(x, 0.012, z * 1.2)], 0.013, "Besi", segs=8)
        lingkar(F.p(x, 0.42, 0), F.ez, F.ey, 0.07, "Besi", 0.007)
        for z in (-1, 1):
            lingkar(F.p(x, 0.24, z * 0.066), F.ez, F.ey, 0.046, "Besi", 0.006)
        tube3(F.p(x, 0.1, -0.15), F.p(x, 0.1, 0.15), 0.009, "Besi", segs=8)
    tube3(F.p(-0.36, 0.1, 0), F.p(0.36, 0.1, 0), 0.009, "Besi", segs=8)
    F.box((0, 0.118, 0), (0.36, 0.014, 0.24), "Besi", bevel=0.004)
    for i in range(5):
        F.box((-0.13 + i * 0.065, 0.128, 0), (0.02, 0.008, 0.2), "Besi", bevel=0.002)
    lingkar(F.p(0.4, 0.36, 0), F.ez, F.ey, 0.17, "Besi", 0.011, segs=30)
    for i in range(3):
        a = math.pi * i / 3
        d = F.ez * (math.cos(a) * 0.17) + F.ey * (math.sin(a) * 0.17)
        tube3(F.p(0.4, 0.36, 0) - d, F.p(0.4, 0.36, 0) + d, 0.006, "Besi", segs=6)
    # Kepala mesin.
    F.box((0.02, 0.783, 0.0), (0.44, 0.05, 0.19), "Besi", bevel=0.012)
    F.box((0.185, 0.89, 0.0), (0.085, 0.2, 0.1), "Besi", bevel=0.026)
    F.box((0.02, 0.985, 0.0), (0.4, 0.075, 0.082), "Besi", bevel=0.03)
    F.box((-0.16, 0.93, 0.0), (0.066, 0.16, 0.076), "Besi", bevel=0.02)
    tube3(F.p(-0.16, 0.86, 0), F.p(-0.16, 0.812, 0), 0.004, "Porselen", segs=6)
    F.box((-0.16, 0.813, 0), (0.05, 0.005, 0.03), "Porselen", bevel=0.001)
    tlathe([(0.0, 0.0), (0.05, 0.0), (0.056, 0.01), (0.05, 0.022), (0.0, 0.022)], F.p(0.228, 0.985, 0), F.ex, "Emas", segs=24)
    F.box((0.04, 0.985, -0.0425), (0.2, 0.012, 0.002), "Emas")
    F.box((0.02, 0.784, -0.0962), (0.36, 0.009, 0.002), "Emas")
    tube3(F.p(0.1, 1.02, 0), F.p(0.1, 1.085, 0), 0.004, "Porselen", segs=6)
    tlathe([(0.0, 0.0), (0.02, 0.0), (0.018, 0.045), (0.0, 0.045)], F.p(0.1, 1.024, 0), Y, "Terakota", segs=16)
    # Kain yang sedang dijahit, turun di tepi meja.
    rows = []
    for j, (y, z) in enumerate(((0.8115, 0.08), (0.8115, 0.0), (0.8115, -0.085), (0.806, -0.108), (0.775, -0.122), (0.765, -0.2), (0.762, -0.212), (0.735, -0.222), (0.6, -0.226), (0.5, -0.23))):
        rows.append([F.p(-0.4 + 0.3 * i / 14, y, z - (0.006 * math.sin(i * 1.4) if j > 7 else 0.0)) for i in range(15)])
    surf(rows, "Muda", want=(0, 1, -0.4))
    surf([[p + V3(0, -0.002, 0.003) for p in q] for q in rows], "Muda", want=(0, -1, 0.4))
    for i in range(4):
        for j in range(2):
            bunga(F.p(-0.36 + i * 0.072, 0.56 + 0.1 * j, -0.2335), X_, -Z, 0.8)


def termos(p):
    tlathe([(0.0, 0.0), (0.062, 0.0), (0.064, 0.012), (0.064, 0.215), (0.05, 0.245), (0.0, 0.25)], p, Y, "Muda", segs=32)
    for y in (0.004, 0.205):
        tlathe([(0.0655, 0.0), (0.0668, 0.008), (0.0655, 0.016)], p + Y * y, Y, "Porselen", segs=32)
    tlathe([(0.0, 0.24), (0.046, 0.24), (0.042, 0.3), (0.036, 0.308), (0.0, 0.31)], p, Y, "Kaleng", segs=28)
    polytube([p + V3(0, 0.2, -0.064), p + V3(0, 0.19, -0.09), p + V3(0, 0.1, -0.092), p + V3(0, 0.06, -0.064)], 0.007, "Kaleng", segs=8)
    for i in range(5):
        a = math.pi + (i - 2) * 0.72
        n = V3(math.cos(a), 0, math.sin(a))
        ball(p + n * 0.063 + Y * (0.115 + 0.04 * (i % 2)), 0.017, "Porselen", sub=2, squash=(1, 1, 1))
        ball(p + n * 0.074 + Y * (0.115 + 0.04 * (i % 2)), 0.0085, "Kuning", sub=1)


def jam_bandul(c):
    """Lemari jam di dinding belakang; jarum dan bandulnya bergerak di halaman."""
    box((c.x, c.y, c.z + 0.05), (0.3, 0.72, 0.1), "Post", bevel=0.012)
    box((c.x, c.y - 0.12, c.z + 0.1), (0.2, 0.4, 0.006), "Gelap")
    for s in (-1, 1):
        box((c.x + s * 0.12, c.y - 0.12, c.z + 0.108), (0.035, 0.44, 0.02), "Bufet", bevel=0.006)
        ball(V3(c.x + s * 0.125, c.y + 0.415, c.z + 0.06), 0.022, "Emas", sub=2)
    for y in (-0.33, 0.09):
        box((c.x, c.y + y, c.z + 0.108), (0.27, 0.03, 0.02), "Bufet", bevel=0.006)
    box((c.x, c.y + 0.375, c.z + 0.055), (0.35, 0.035, 0.13), "Bufet", bevel=0.01)
    tlathe([(0.0, 0.0), (0.13, 0.0), (0.12, 0.05), (0.06, 0.09), (0.0, 0.1)], V3(c.x, c.y + 0.385, c.z + 0.05), Y, "Post", segs=28)
    box((c.x, c.y - 0.375, c.z + 0.055), (0.33, 0.035, 0.12), "Bufet", bevel=0.01)
    tlathe([(0.0, 0.0), (0.125, 0.0), (0.128, 0.014), (0.115, 0.018), (0.112, 0.01), (0.0, 0.01)], V3(c.x, c.y + 0.225, c.z + 0.1), Z, "Emas", segs=40)
    tlathe([(0.112, 0.0), (0.0, 0.0)], V3(c.x, c.y + 0.225, c.z + 0.112), Z, "Porselen", segs=40)


def gorden(rng):
    for z0, z1 in GORDEN:
        rows = []
        for j in range(12):
            t = j / 11
            pinggang = 1 - 0.42 * math.exp(-((t - 0.62) / 0.16) ** 2)
            mid = (z0 + z1) / 2
            rows.append([V3(-X + 0.13 + 0.026 * math.sin(i * 1.35 + t * 0.8), 2.35 - 1.72 * t, mid + (z0 - mid + (z1 - z0) * i / 22) * pinggang) for i in range(23)])
        surf(rows, "Krem", want=(1, 0, 0))
        surf([[p - X_ * 0.004 for p in r] for r in rows], "Krem", want=(-1, 0, 0))


def tutup(rng):
    tlathe([(0.1275, 0.082), (0.1275, 0.112), (0.12, 0.119), (0.06, 0.122), (0.0, 0.122)], V3(0, 0, 0), Y, "KalengT", segs=40)
    tlathe([(0.0, 0.112), (0.122, 0.112), (0.1275, 0.082)], V3(0, 0, 0), Y, "Porselen", segs=40)
    for i in range(6):
        a = math.tau * i / 6
        ball(V3(math.cos(a) * 0.034, 0.122, math.sin(a) * 0.034), 0.017, "Kaleng", sub=2, squash=(1, 0.25, 1))
    ball(V3(0, 0.124, 0), 0.013, "Porselen", sub=2, squash=(1, 0.3, 1))


def potkaca(rng):
    pot(V3(0, 0, 0), 0.095, 0.15, "Pot")
    tlathe([(0.0935, 0.0), (0.0965, 0.0)], V3(0, 0.075, 0), Y, "Krem", segs=26)
    daun(V3(0, 0.135, 0), 21, 0.24, 0.24, "Leaf", rng)
    # Satu tangkai lebih kuat di depan: tempat kacamatanya menggantung.
    polytube([V3(0.0, 0.13, 0), V3(0.05, 0.3, 0.01), V3(0.12, 0.34, 0.015), V3(0.19, 0.3, 0.02)], 0.006, "LeafLight", segs=7, r_end=0.003)


# (x, y, lebar, tinggi) gambar anak-anak; sama dengan rumahNenek.js.
GAMBAR = [(-1.55, 1.42, 0.52, 0.4), (-0.88, 1.3, 0.42, 0.54), (-0.2, 1.46, 0.58, 0.44), (0.48, 1.28, 0.42, 0.5), (1.12, 1.44, 0.52, 0.4), (-0.88, 1.92, 0.44, 0.34), (0.48, 1.9, 0.46, 0.34)]
X_ = K.X

if __name__ == "__main__":
    build_bake_export([("RuangNenek", ruang, 0.0, 0.0), ("LantaiNenek", lantai, 0.0, 0.0), ("PotKacamata", potkaca, 8.0, 0.0), ("TutupKaleng", tutup, 10.0, 0.0), ("GordenNenek", gorden, 16.0, 0.0)], "rumah-nenek", OUT, RES, SAMPLES, scene,
                      stats=bool(arg("--stats", "")), unit=1.0, ao_distance=0.6, ao_strength=0.7, normal=False)
