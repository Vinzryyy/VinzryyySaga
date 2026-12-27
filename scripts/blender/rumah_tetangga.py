"""
Ruang dalam Rumah Dua Tetangga (cerita Tas Pos), warna + AO terpanggang.
Ukuran sama dengan src/components/taman/cerita/rumahTetangga.js. Jendela di -z,
pintu di +z; x < 0 milik yang bercerita (ramai), x > 0 milik yang mendengar (rapi).

  LantaiTetangga  alas lantai (motifnya dari halaman)
  RuangTetangga   dinding, jendela, pintu, dan semua perabot
  LaciTetangga    laci tengah (ditarik di halaman)
  LemTetangga     botol lem di laci
  KursiTetangga   dua kursi di karpet, saat mereka di rumah
  GordenTetangga  kain gorden

  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/rumah_tetangga.py -- \\
      [--out public/models] [--res 3072] [--samples 32] [--stats 1]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rumah_nenek as N  # noqa: E402
from rumah_nenek import *  # noqa: E402,F401,F403
from rumah_nenek import K, V3, X_, bunga, box, daun, kursi, lingkar, pot  # noqa: E402

K.PAL.update({
    "WallA": ("#ffdca0", "plaster"), "WallB": ("#fdf8ea", "plaster"),
    "PapanA": ("#e58c66", "wood_v"), "PapanA2": ("#f0b04f", "wood_v"), "TepiA": ("#c9694a", "wood_h"),
    "PapanB": ("#a9c3c6", "wood_v"), "TepiB": ("#86a5aa", "wood_h"),
    "Merah": ("#d95c4a", "cloth"), "Hijau": ("#7fae6a", "cloth"), "Ungu": ("#a58ac0", "cloth"), "Langit": ("#6fb3cf", "cloth"),
    "Tinta": ("#33505c", "plain"), "Tekan": ("#b8a689", "cloth"), "KarpetB": ("#dfe6df", "cloth"), "KarpetB2": ("#b9ccca", "cloth"),
    "Kerupuk": ("#fbe7bd", "plain"), "Kaca": ("#d8eef0", "plain"),
})
X, Z0, Z1, H = 2.7, -2.3, 2.5, 2.7
JX, JY0, JY1 = 1.05, 1.02, 2.16     # jendela di dinding belakang
KARPET = (0.0, 0.05)
WARNA = ["Merah", "Kuning", "Hijau", "Langit", "Ungu", "Terakota", "Muda"]
# (z, y, r) jam dinding di sisi kiri; sama dengan rumahTetangga.js.
JAM = [(0.2, 1.7, 0.15), (0.68, 1.98, 0.115), (1.2, 1.74, 0.0)]


def dinding():
    L, zc = Z1 - Z0, (Z0 + Z1) / 2
    box((-X - 0.04, H / 2, zc), (0.08, H, L), "WallA")
    box((X + 0.04, H / 2, zc), (0.08, H, L), "WallB")
    for s, w in ((-1, "WallA"), (1, "WallB")):
        box((s * (JX + X + 0.1) / 2, H / 2, Z0 - 0.04), (X + 0.1 - JX, H, 0.08), w)
        box((s * JX / 2, JY0 / 2, Z0 - 0.04), (JX, JY0, 0.08), w)
        box((s * JX / 2, (JY1 + H) / 2, Z0 - 0.04), (JX, H - JY1, 0.08), w)
        box((s * (0.46 + X) / 2, H / 2, Z1 + 0.04), (X - 0.46, H, 0.08), w)
        box((s * 0.23, (2.05 + H) / 2, Z1 + 0.04), (0.46, H - 2.05, 0.08), w)

    def lambris(a, b, at, ex, ez, kiri):
        m = max(1, round((b - a) / 0.15))
        w = (b - a) / m
        for i in range(m):
            tbox(at(a + (i + 0.5) * w, 0.4, 0.009), ex, Y, ez, (w - 0.006, 0.72, 0.018), ("PapanA2" if i % 3 == 1 else "PapanA") if kiri else "PapanB", bevel=0.004)
        t = "TepiA" if kiri else "TepiB"
        tbox(at((a + b) / 2, 0.79, 0.02), ex, Y, ez, (b - a, 0.05, 0.045), t, bevel=0.008)
        tbox(at((a + b) / 2, 0.055, 0.014), ex, Y, ez, (b - a, 0.11, 0.03), t, bevel=0.006)
        tbox(at((a + b) / 2, H - 0.05, 0.02), ex, Y, ez, (b - a, 0.1, 0.05), "Beam", bevel=0.008)

    for a, b, k in ((-X, 0, True), (0, X, False)):
        lambris(a, b, lambda u, y, d: V3(u, y, Z0 + d), X_, Z, k)
    lambris(Z0, Z1, lambda u, y, d: V3(-X + d, y, u), Z, X_, True)
    lambris(Z0, Z1, lambda u, y, d: V3(X - d, y, u), Z, -X_, False)
    for a, b, k in ((-X, -0.54, True), (0.54, X, False)):
        lambris(a, b, lambda u, y, d: V3(u, y, Z1 - d), X_, -Z, k)
    # Langit-langit; balok tengahnya tepat di garis batas.
    box((0, H + 0.05, zc), (2 * X, 0.02, L), "Gelap")
    for i in range(22):
        box((0, H + 0.02, Z0 + (i + 0.5) * L / 22), (2 * X, 0.03, L / 22 - 0.008), "Ceil")
    for x in (-1.6, 0, 1.6):
        box((x, H - 0.07, zc), (0.12, 0.13, L), "Beam", bevel=0.014)
    # Jendela: kusen tengahnya juga di garis batas.
    box((0, JY0 - 0.02, Z0 + 0.08), (2 * JX + 0.2, 0.045, 0.28), "Beam", bevel=0.012)
    box((0, JY1 + 0.03, Z0), (2 * JX + 0.16, 0.08, 0.16), "Beam", bevel=0.012)
    for x in (-JX - 0.02, JX + 0.02):
        box((x, (JY0 + JY1) / 2, Z0), (0.08, JY1 - JY0, 0.14), "Post", bevel=0.01)
    box((0, (JY0 + JY1) / 2, Z0 - 0.01), (0.07, JY1 - JY0, 0.07), "Post", bevel=0.006)
    box((0, 1.84, Z0 - 0.01), (2 * JX, 0.035, 0.05), "Beam", bevel=0.005)
    for s in (-1, 1):
        o = V3(s * JX / 2, 2.0, Z0 - 0.05)
        for k in (-1, 0, 1):
            lingkar(o + X_ * (k * 0.3), X_, Y, 0.1, "Teralis", 0.0065)
        for k in (-0.5, 0.5):
            lingkar(o + X_ * (k * 0.3), X_, Y, 0.045, "Teralis", 0.0065, segs=18)
    tube3(V3(-JX - 0.32, 2.33, Z0 + 0.13), V3(JX + 0.32, 2.33, Z0 + 0.13), 0.013, "Emas", segs=10)
    for s in (-1, 1):
        ball(V3(s * (JX + 0.33), 2.33, Z0 + 0.13), 0.026, "Emas", sub=2)
        box((s * (JX + 0.07), 1.28, Z0 + 0.135), (0.24, 0.05, 0.075), "Merah" if s < 0 else "TepiB", bevel=0.018)
    # Pintu dan keset.
    box((0, 1.02, Z1 + 0.055), (0.96, 2.08, 0.02), "Gelap")
    box((0, H - 0.05, Z1 - 0.02), (0.9, 0.1, 0.05), "Beam", bevel=0.008)
    for k in range(6):
        box((-0.44 + 0.0735 + k * 0.147, 1.01, Z1 + 0.02), (0.141, 2.02, 0.045), "PapanA" if k < 3 else "PapanB", bevel=0.006)
    for y in (0.35, 1.05, 1.75):
        for s in (-1, 1):
            box((s * 0.21, y, Z1 - 0.012), (0.42, 0.1, 0.028), "TepiA" if s < 0 else "TepiB", bevel=0.006)
    for s in (-1, 1):
        box((s * 0.49, H / 2, Z1 - 0.01), (0.09, H, 0.14), "Post", bevel=0.012)
    box((0, 2.1, Z1 - 0.01), (1.1, 0.1, 0.15), "Beam", bevel=0.012)
    ball(V3(0.33, 1.02, Z1 - 0.055), 0.032, "Emas", sub=2)
    # Lampu gantung di atas karpet.
    tube3(V3(0, 2.13, KARPET[1]), V3(0, H - 0.12, KARPET[1]), 0.006, "Gelap", segs=8)
    tlathe([(0.19, 0.0), (0.186, 0.02), (0.14, 0.11), (0.05, 0.16), (0.03, 0.2), (0.0, 0.2)], V3(0, 1.97, KARPET[1]), Y, "Hijau", segs=40)
    tlathe([(0.0, 0.185), (0.045, 0.15), (0.135, 0.1), (0.186, 0.0)], V3(0, 1.97, KARPET[1]), Y, "Porselen", segs=40)


def karpet():
    """Separuh warna-warni, separuh polos; dua lekuk bekas kursi di tengahnya."""
    R0 = 1.0
    cx, cz = KARPET

    def tinggi(x, z, r):
        y = 0.034 * min(1, (R0 - r) / 0.04 + 0.1)
        for s in (-1, 1):
            d2 = (x - s * 0.5) ** 2 + (z - 0.02) ** 2
            y -= 0.022 * math.exp(-d2 / 0.05)
        return max(0.004, y)

    n = 10
    for s in (-1, 1):
        for i in range(n):
            m = WARNA[(i * 3) % 7] if s < 0 else ("KarpetB2" if i == n - 1 else "KarpetB")
            rows = []
            for j in range(5):
                r = R0 * (i + j / 4) / n
                row = []
                for k in range(41):
                    a = math.pi / 2 + (math.pi * k / 40 if s < 0 else -math.pi * k / 40)
                    x, z = math.cos(a) * r, math.sin(a) * r
                    row.append(V3(cx + x, tinggi(x, z, r) + 0.003 * math.sin(math.pi * j / 4), cz + z))
                rows.append(row)
            surf(rows, m, want=(0, 1, 0))
        # Bekas empat kaki kursi.
        for dx in (-0.17, 0.17):
            for dz in (-0.17, 0.17):
                x, z = s * 0.5 + dx, 0.02 + dz
                tlathe([(0.034, 0.0), (0.0, 0.0)], V3(cx + x, tinggi(x, z, 0.5) + 0.0045, cz + z), Y, "Tekan", segs=16)


def lemari():
    """Lemari laci di bawah jendela; separuh-separuh, lacinya di tengah."""
    zd, zb = -1.9, Z0 + 0.03
    zc, d = (zd + zb) / 2, zd - zb
    for s, a, b in ((-1, "PapanA", "TepiA"), (1, "PapanB", "TepiB")):
        box((s * 0.5, 0.42, zc), (0.5, 0.72, d), a, bevel=0.012)
        box((s * 0.125, 0.3, zc), (0.25, 0.48, d), a)
        for y in (0.24, 0.6):
            box((s * 0.5, y, zd + 0.008), (0.42, 0.3 if y < 0.5 else 0.24, 0.018), b, bevel=0.007)
            ball(V3(s * 0.5, y, zd + 0.032), 0.018, "Emas", sub=2)
        for z in (zb + 0.05, zd - 0.05):
            box((s * 0.68, 0.03, z), (0.07, 0.06, 0.07), "Post", bevel=0.01)
    box((0, 0.8, zc + 0.01), (1.6, 0.04, d + 0.05), "Bufet", bevel=0.01)
    box((0, 0.66, zb + 0.01), (0.5, 0.24, 0.02), "Gelap")
    # Bingkai foto berdiri, agak ke kiri (gambarnya dari kode).
    F = frame((-0.44, 0.828, -1.975), (-0.16, 0.12, 0))
    for u in (-1, 1):
        F.box((u * 0.148, 0.125, 0), (0.026, 0.25, 0.022), "Post", bevel=0.006)
        F.box((0, 0.125 + u * 0.112, 0), (0.32, 0.026, 0.022), "Post", bevel=0.006)
    F.box((0, 0.125, -0.006), (0.29, 0.22, 0.008), "Krem")
    # Kiri: tumpukan buku dan stoples kancing. Kanan: satu vas, satu tangkai.
    for i, (m, w) in enumerate((("Merah", 0.2), ("Langit", 0.18), ("Kuning", 0.19))):
        G = frame((-0.68, 0.836 + i * 0.03, -2.1), (0, 0.25 * math.sin(i * 2.4), 0))
        G.box((0, 0, 0), (w * 0.8, 0.026, w), m, bevel=0.004)
        G.box((0.004, 0, 0.003), (w * 0.8, 0.018, w), "Porselen")
    v = V3(0.5, 0.82, -2.08)
    tlathe([(0.0, 0.0), (0.03, 0.0), (0.042, 0.04), (0.02, 0.1), (0.024, 0.115), (0.018, 0.115), (0.0, 0.1)], v, Y, "Porselen", segs=26)
    polytube([v + Y * 0.1, v + V3(0.008, 0.18, 0.004), v + V3(0.0, 0.25, 0.012)], 0.0032, "Leaf", segs=6)
    bunga(v + V3(0, 0.25, 0.018), X_, Z, 1.5)


def buku(z0, z1, y, x, rng, rapi):
    """Deretan buku di rak dinding; rapi = sama tinggi, tidak = berebut tempat."""
    s = 1 if rapi else -1
    z = z0
    i = 0
    while z < z1 - 0.03:
        w = 0.034 if rapi else rng.uniform(0.022, 0.05)
        h = 0.21 if rapi else rng.uniform(0.15, 0.25)
        m = ("TepiB" if i % 2 else "PapanB") if rapi else WARNA[rng.randrange(7)]
        rot = 0 if rapi else rng.choice((0, 0, 0, 0.1))
        F = frame((x, y, z + w / 2), (rot, 0, 0))
        F.box((0, h / 2, 0), (0.15, h, w - 0.002), m, bevel=0.003)
        F.box((-s * 0.076, h * 0.72, 0), (0.002, h * 0.08, w - 0.008), "Krem")
        z += w + (0.022 if rot else 0.001)
        i += 1


def sisi_kiri(rng):
    # Rak yang kepenuhan.
    xa, z0, z1 = -X + 0.18, -1.75, -0.2
    zc = (z0 + z1) / 2
    for z in (z0, z1):
        box((xa, 0.62, z), (0.32, 1.24, 0.035), "Bufet", bevel=0.006)
    for y in (0.06, 0.45, 0.84, 1.24):
        box((xa, y, zc), (0.32, 0.032, z1 - z0), "Bufet", bevel=0.006)
    box((-X + 0.03, 0.62, zc), (0.012, 1.2, z1 - z0), "TepiA")
    buku(z0 + 0.04, zc + 0.02, 0.856, xa + 0.04, rng, False)
    buku(zc - 0.2, z1 - 0.03, 0.466, xa + 0.04, rng, False)
    # Stoples isi permen, mobil kaleng, bola bekel.
    for i, z in enumerate((-0.84, -0.68, -0.52)):
        p = V3(xa + 0.03, 0.857, z)
        tlathe([(0.0, 0.0), (0.056, 0.0), (0.06, 0.02), (0.06, 0.13), (0.046, 0.15), (0.0, 0.15)], p, Y, ("Muda", "Kuning", "Hijau")[i], segs=24)
        tlathe([(0.0, 0.15), (0.05, 0.15), (0.05, 0.175), (0.0, 0.18)], p, Y, "Kaleng", segs=24)
    q = V3(xa + 0.03, 0.857, -0.34)
    box(q + Y * 0.045, (0.1, 0.045, 0.19), "Merah", bevel=0.014)
    box(q + Y * 0.085, (0.085, 0.045, 0.1), "Kuning", bevel=0.014)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tlathe([(0.0, 0.0), (0.024, 0.0), (0.024, 0.014), (0.0, 0.016)], q + V3(sx * 0.044, 0.024, sz * 0.058), X_ * sx, "Gelap", segs=16)
    for i, (m, r) in enumerate((("Langit", 0.1), ("Merah", 0.075))):
        ball(V3(xa + 0.02, 0.476 + r, -1.55 + i * 0.21), r, m, sub=3)
    for i in range(4):
        F = frame((xa + 0.01, 0.092 + i * 0.045, -1.36), (0, 0.12 * math.sin(i * 2.1), 0))
        F.box((0, 0, 0), (0.24, 0.04, 0.32), WARNA[i * 2 % 7], bevel=0.004)
    for i in range(3):
        tlathe([(0.0, 0.0), (0.085, 0.0), (0.085, 0.09), (0.0, 0.09)], V3(xa + 0.01, 0.078 + i * 0.092, -0.95), Y, ("KalengT", "Kaleng", "PotB")[i], segs=28)
    box((xa + 0.02, 0.18, -0.52), (0.24, 0.2, 0.36), "Rotan", bevel=0.02)
    for i in range(5):
        ball(V3(xa + 0.02 + 0.05 * math.sin(i * 2), 0.29, -0.64 + i * 0.06), 0.045, WARNA[i], sub=2)
    # Di atas rak: kaleng kerupuk dan pot yang menjuntai.
    k = V3(xa + 0.0, 1.258, -0.55)
    box(k + Y * 0.15, (0.25, 0.3, 0.27), "Langit", bevel=0.012)
    box(k + V3(0.127, 0.15, 0), (0.004, 0.2, 0.19), "Kaca")
    for i in range(16):
        u, w = (i % 4 - 1.5) * 0.043, (i // 4 - 1.5) * 0.045
        ball(k + V3(0.13, 0.15 + w, u + 0.008 * math.sin(i * 5)), 0.023, "Kerupuk", sub=1, squash=(0.3, 1, 1))
    tlathe([(0.0, 0.0), (0.095, 0.0), (0.09, 0.03), (0.0, 0.034)], k + Y * 0.3, Y, "Kaleng", segs=30)
    ball(k + Y * 0.345, 0.018, "Emas", sub=2)
    g = V3(xa + 0.02, 1.258, -1.4)
    pot(g, 0.085, 0.13, "Kaleng")
    daun(g + Y * 0.12, 20, 0.27, 0.16, "Leaf", rng)
    # Kursi rotan dengan bantal bertumpuk.
    c = frame((-2.12, 0, 1.0), (0, 1.5, 0))
    for sx in (-1, 1):
        for sz in (-1, 1):
            tube3(c.p(sx * 0.28, 0, sz * 0.25), c.p(sx * 0.27, 0.4 if sz < 0 else 0.62, sz * 0.24), 0.019, "Rotan", segs=10)
        polytube([c.p(sx * 0.27, 0.4, -0.24), c.p(sx * 0.29, 0.62, -0.2), c.p(sx * 0.3, 0.64, 0.05), c.p(sx * 0.27, 0.62, 0.25)], 0.02, "Rotan", segs=10)
    polytube([c.p(math.cos(a) * 0.29, 0.4 + math.sin(a) * 0.55, -0.26 - 0.1 * math.sin(a)) for a in [math.pi * i / 16 for i in range(17)]], 0.02, "Rotan", segs=10)
    for i in range(1, 7):
        a = math.pi * i / 7
        tube3(c.p(math.cos(a) * 0.27, 0.4, -0.25), c.p(math.cos(a) * 0.28, 0.4 + math.sin(a) * 0.54, -0.26 - 0.1 * math.sin(a)), 0.009, "Rotan", segs=7)
    c.box((0, 0.4, 0), (0.56, 0.04, 0.5), "Rotan", bevel=0.014)
    c.box((0, 0.455, 0.01), (0.52, 0.08, 0.47), "Merah", bevel=0.034)
    for x, y, z, r, m in ((-0.12, 0.64, -0.17, 0.2, "Kuning"), (0.13, 0.63, -0.14, -0.25, "Langit"), (0.0, 0.6, 0.0, 0.5, "Hijau")):
        B_ = frame(tuple(c.p(x, y, z)), (-0.32, 1.5, r))
        bantal(B_, 0.17, 0.075, m)
    # Majalah menumpuk di lantai.
    for i in range(9):
        F = frame((-2.36, 0.012 + i * 0.021, 0.2), (0, 0.3 * math.sin(i * 1.9), 0))
        F.box((0, 0, 0), (0.21, 0.019, 0.27), WARNA[i * 4 % 7], bevel=0.002)
    # Tiga jam dinding; jarumnya digerakkan kode. Yang ketiga jam burung.
    for (z, y, r), m in zip(JAM[:2], ("Merah", "Kuning")):
        p = V3(-X, y, z)
        tlathe([(0.0, 0.0), (r, 0.0), (r * 1.02, 0.03), (r * 0.94, 0.05), (r * 0.88, 0.036), (0.0, 0.036)], p, X_, m, segs=44)
        tlathe([(r * 0.87, 0.038), (0.0, 0.038)], p, X_, "Porselen", segs=44)
    z, y, _ = JAM[2]
    box((-X + 0.06, y, z), (0.12, 0.3, 0.25), "Bufet", bevel=0.01)
    for s in (-1, 1):
        tbox(V3(-X + 0.075, y + 0.205, z + s * 0.085), X_, V3(0, 0.72, s * 0.69).normalized(), V3(0, -0.69, s * 0.72).normalized(), (0.17, 0.026, 0.25), "TepiA", bevel=0.006)
        ball(V3(-X + 0.125, y - 0.13, z + s * 0.095), 0.018, "Leaf", sub=2)
        tube3(V3(-X + 0.06, y - 0.15, z + s * 0.05), V3(-X + 0.06, y - 0.34 - 0.07 * s, z + s * 0.05), 0.003, "Emas", segs=6)
        tlathe([(0.0, 0.0), (0.012, 0.01), (0.02, 0.05), (0.008, 0.08), (0.0, 0.082)], V3(-X + 0.06, y - 0.42 - 0.07 * s, z + s * 0.05), Y, "Post", segs=14)
    tlathe([(0.082, 0.0), (0.082, 0.008), (0.0, 0.008)], V3(-X + 0.12, y - 0.045, z), X_, "Porselen", segs=36)
    tlathe([(0.0, 0.0), (0.0, 0.002)], V3(-X + 0.12, y, z), X_, "Gelap", segs=8)
    box((-X + 0.121, y + 0.095, z), (0.004, 0.07, 0.06), "Gelap")
    # Layangan di samping jendela.
    o = V3(-2.12, 1.78, Z0 + 0.03)
    t, b, l, r = o + Y * 0.3, o - Y * 0.36, o + V3(-0.27, 0.06, 0), o + V3(0.27, 0.06, 0)
    m_ = o + V3(0, 0.06, 0.012)
    for p, q_, m in ((t, l, "Merah"), (t, r, "Kuning"), (b, l, "Langit"), (b, r, "Merah")):
        surf([[m_, p], [m_, q_]], m, want=(0, 0, 1))
    tube3(t + Z * 0.012, b + Z * 0.012, 0.005, "Rotan", segs=6)
    polytube([l + Z * 0.012, m_ + V3(0, 0.02, 0.006), r + Z * 0.012], 0.005, "Rotan", segs=6)
    ekor = [b + V3(0.045 * math.sin(i * 0.9), -0.055 * i, 0.006) for i in range(8)]
    polytube(ekor, 0.004, "Krem", segs=5)
    for i in (2, 4, 6):
        for s in (-1, 1):
            F = frame(tuple(ekor[i] + X_ * (s * 0.026)), (0, 0, s * 0.35))
            F.box((0, 0, 0), (0.05, 0.035, 0.006), WARNA[i % 7], bevel=0.002)
    # Bendera segitiga, berhenti persis di garis batas.
    def bendera(a, b_, n, nz):
        pts = [a + (b_ - a) * (i / 24) - Y * (0.13 * math.sin(math.pi * i / 24)) for i in range(25)]
        polytube(pts, 0.004, "Krem", segs=5)
        for i in range(n):
            u = (i + 0.5) / n
            p = a + (b_ - a) * u - Y * (0.13 * math.sin(math.pi * u)) + Z * (nz * 0.006)
            surf([[p - X_ * 0.07, p + X_ * 0.07], [p - Y * 0.16 - X_ * 0.001, p - Y * 0.16 + X_ * 0.001]], WARNA[i % 7], want=(0, 0, nz), smooth=False)
    bendera(V3(-2.6, 2.56, Z0 + 0.2), V3(-0.06, 2.56, Z0 + 0.2), 13, 1)
    # Gantungan di dekat pintu: caping, selendang, payung.
    box((-1.6, 1.72, Z1 - 0.03), (1.3, 0.075, 0.03), "Bufet", bevel=0.008)
    for i in range(5):
        tube3(V3(-2.12 + i * 0.26, 1.71, Z1 - 0.045), V3(-2.12 + i * 0.26, 1.735, Z1 - 0.1), 0.009, "Emas", segs=8)
    tlathe([(0.23, 0.0), (0.12, 0.075), (0.02, 0.145), (0.0, 0.148)], V3(-2.12, 1.6, Z1 - 0.075), -Z, "Rotan", segs=40)
    tlathe([(0.15, 0.062), (0.145, 0.066), (0.14, 0.066)], V3(-2.12, 1.6, Z1 - 0.075), -Z, "Kaleng", segs=40)
    for j, m in enumerate(("Ungu", "Kuning")):
        x = -1.6 + j * 0.05
        rows = [[V3(x - 0.06 + 0.12 * i / 8, 1.74 - 0.72 * t / 6 - j * 0.0, Z1 - 0.075 - j * 0.02 - 0.012 * math.sin(i * 1.6 + t * 0.4)) for i in range(9)] for t in range(7)]
        surf(rows, m, want=(0, 0, -1))
        surf([[p + Z * 0.004 for p in q2] for q2 in rows], m, want=(0, 0, 1))
    p = V3(-1.08, 1.7, Z1 - 0.085)
    polytube([p + V3(0.0, 0.03, 0), p + V3(0.035, 0.055, 0), p + V3(0.06, 0.02, 0)], 0.009, "Post", segs=8)
    tlathe([(0.0, 0.0), (0.012, 0.0), (0.045, 0.28), (0.028, 0.55), (0.01, 0.62), (0.0, 0.62)], p - Y * 0.6, Y, "Merah", segs=14)
    # Sangkar burung menggantung; burungnya dari kode.
    s = V3(-2.32, 1.74, -0.98)
    tube3(s + Y * 0.5, V3(s.x, H - 0.02, s.z), 0.004, "Gelap", segs=6)
    tlathe([(0.0, 0.0), (0.17, 0.0), (0.175, 0.02), (0.165, 0.035), (0.0, 0.03)], s, Y, "Rotan", segs=36)
    for i in range(20):
        a = math.tau * i / 20
        d = V3(math.cos(a), 0, math.sin(a))
        polytube([s + d * 0.16 + Y * 0.03, s + d * 0.16 + Y * 0.3, s + d * 0.13 + Y * 0.4, s + d * 0.07 + Y * 0.47, s + d * 0.012 + Y * 0.5], 0.0035, "Rotan", segs=5)
    lingkar(s + Y * 0.3, X_, Z, 0.16, "Rotan", 0.006, segs=36)
    tube3(s + V3(-0.15, 0.13, 0), s + V3(0.15, 0.13, 0), 0.006, "Bufet", segs=8)
    # Sandal, satu entah menghadap ke mana.
    for x, z, a in ((-0.34, 1.96, 0.5), (-0.62, 2.22, -1.2)):
        sandal(x, z, a, "Merah")


def bantal(F, a, t, m):
    """Bantal kotak menggembung, sudutnya meruncing."""
    for s in (-1, 1):
        rows = []
        for j in range(13):
            v = -1 + 2 * j / 12
            row = []
            for i in range(13):
                u = -1 + 2 * i / 12
                k = 1 - 0.09 * (1 - abs(u) ** 2) * abs(v) ** 3
                l = 1 - 0.09 * (1 - abs(v) ** 2) * abs(u) ** 3
                row.append(F.p(u * a * l, v * a * k, s * t * ((1 - u ** 4) * (1 - v ** 4)) ** 0.6))
            rows.append(row)
        surf(rows, m, want=tuple(F.ez * s))


def sandal(x, z, a, m):
    S_ = frame((x, 0.0, z), (0, a, 0))
    S_.box((0, 0.011, 0), (0.09, 0.022, 0.24), m, bevel=0.01)
    for s in (-1, 1):
        polytube([S_.p(s * 0.041, 0.02, -0.01), S_.p(s * 0.028, 0.046, 0.022), S_.p(0, 0.03, 0.065)], 0.007, "Porselen", segs=7)


def sisi_kanan(rng):
    # Meja dengan satu jam, satu buku, satu pensil.
    x, z = 2.42, -0.35
    box((x, 0.74, z), (0.52, 0.035, 1.15), "Bufet", bevel=0.01)
    box((x, 0.67, z), (0.46, 0.1, 1.05), "Meja", bevel=0.006)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tube3(V3(x + sx * 0.2, 0, z + sz * 0.5), V3(x + sx * 0.2, 0.65, z + sz * 0.49), 0.022, "Post", segs=12)
    kursi((1.98, 0, z), math.pi / 2, "TepiB")
    j = V3(2.52, 0.758, -0.35)                   # jam meja
    box(j + Y * 0.012, (0.11, 0.024, 0.25), "Post", bevel=0.006)
    tlathe([(0.0, 0.0), (0.098, 0.0), (0.1, 0.01), (0.1, 0.07), (0.0, 0.075)], j + V3(0.035, 0.122, 0), -X_, "Bufet", segs=44)
    tlathe([(0.083, 0.0), (0.079, 0.006), (0.0, 0.006)], j + V3(-0.036, 0.122, 0), -X_, "Porselen", segs=44)
    tlathe([(0.092, 0.0), (0.09, 0.012), (0.082, 0.012), (0.08, 0.0)], j + V3(-0.036, 0.122, 0), -X_, "Emas", segs=44)
    box((2.34, 0.768, 0.0), (0.17, 0.018, 0.23), "TepiB", bevel=0.003)
    box((2.336, 0.768, 0.0), (0.168, 0.012, 0.226), "Porselen")
    tube3(V3(2.34, 0.763, 0.145), V3(2.2, 0.763, 0.145), 0.005, "Kuning", segs=6)
    # Rak pendek: delapan buku sama tinggi, satu tanaman.
    xb, z0, z1 = X - 0.16, 0.95, 1.85
    zc = (z0 + z1) / 2
    for zz in (z0, z1):
        box((xb, 0.31, zz), (0.28, 0.62, 0.03), "Bufet", bevel=0.006)
    for y in (0.06, 0.33, 0.62):
        box((xb, y, zc), (0.28, 0.03, z1 - z0), "Bufet", bevel=0.006)
    box((X - 0.025, 0.33, zc), (0.012, 0.6, z1 - z0), "TepiB")
    buku(z0 + 0.03, z0 + 0.31, 0.346, xb - 0.02, rng, True)
    p = V3(xb, 0.636, zc)
    pot(p, 0.075, 0.12, "Porselen")
    daun(p + Y * 0.11, 14, 0.19, 0.22, "Leaf", rng)
    # Satu gantungan, satu topi. Sepasang sandal, sejajar.
    box((1.25, 1.72, Z1 - 0.03), (0.3, 0.075, 0.03), "Bufet", bevel=0.008)
    tube3(V3(1.25, 1.71, Z1 - 0.045), V3(1.25, 1.735, Z1 - 0.1), 0.009, "Emas", segs=8)
    h = V3(1.25, 1.63, Z1 - 0.06)
    tlathe([(0.165, 0.0), (0.16, 0.008), (0.095, 0.012), (0.09, 0.075), (0.06, 0.092), (0.0, 0.09)], h, -Z, "Krem", segs=40)
    tlathe([(0.098, 0.014), (0.0955, 0.036), (0.093, 0.036)], h, -Z, "TepiB", segs=40)
    sandal(0.67, 2.24, 0, "TepiB")
    sandal(0.79, 2.24, 0, "TepiB")
    # Kalender (kertasnya dari kode).
    box((1.95, 1.62, Z1 - 0.004), (0.3, 0.46, 0.008), "Krem")


def ruang(rng):
    dinding()
    karpet()
    lemari()
    sisi_kiri(rng)
    sisi_kanan(rng)
    # Keset dua warna di depan pintu.
    for s, m in ((-1, "Kuning"), (1, "KarpetB2")):
        box((s * 0.21, 0.006, Z1 - 0.36), (0.42, 0.012, 0.44), m, bevel=0.004)


def laci(rng):
    """Titik asal: tengah muka laci, 0,5 di atas lantai panggang (dikurangi lagi di halaman)."""
    box((0, 0.5, 0.0), (0.48, 0.225, 0.024), "Bufet", bevel=0.008)
    box((0, 0.425, -0.17), (0.43, 0.012, 0.32), "Krem")
    for s in (-1, 1):
        box((s * 0.215, 0.48, -0.17), (0.012, 0.12, 0.32), "Bufet")
    box((0, 0.48, -0.325), (0.43, 0.12, 0.012), "Bufet")
    ball(V3(0, 0.5, 0.028), 0.02, "Emas", sub=2)
    # Isi lain: karet gelang dan satu kunci.
    for i, m in enumerate(("Terakota", "Kuning", "Hijau")):
        lingkar(V3(-0.14 + 0.022 * i, 0.436, -0.13 - 0.03 * (i % 2)), X_, Z, 0.027, m, 0.0028, segs=18)
    lingkar(V3(0.13, 0.436, -0.1), X_, Z, 0.016, "Emas", 0.004, segs=16)
    tube3(V3(0.13, 0.436, -0.116), V3(0.13, 0.436, -0.185), 0.004, "Emas", segs=6)
    box((0.138, 0.436, -0.178), (0.016, 0.005, 0.008), "Emas")


def lem(rng):
    tlathe([(0.0, 0.0), (0.04, 0.0), (0.042, 0.006), (0.042, 0.05), (0.036, 0.056), (0.0, 0.056)], V3(0, 0, 0), Y, "Porselen", segs=30)
    tlathe([(0.0425, 0.012), (0.0432, 0.013), (0.0432, 0.042), (0.0425, 0.043)], V3(0, 0, 0), Y, "Langit", segs=30)
    tlathe([(0.0, 0.056), (0.043, 0.056), (0.043, 0.072), (0.04, 0.075), (0.0, 0.075)], V3(0, 0, 0), Y, "Kaleng", segs=30)


def kursi_dua(rng):
    for s in (-1, 1):
        kursi((KARPET[0] + s * 0.5, 0.012, KARPET[1]), -s * 0.3, "Merah" if s < 0 else "TepiB")


def gorden(rng):
    for s in (-1, 1):
        rows = []
        for j in range(25):
            t = j / 24
            pinggang = 1 - 0.55 * math.exp(-((t - 0.71) / 0.16) ** 2)
            mid = JX + 0.07
            rows.append([V3(s * (mid - 0.2 * pinggang + 0.4 * pinggang * i / 22), 2.32 - 1.48 * t, Z0 + 0.13 + 0.026 * math.sin(i * 1.35 + t * 0.8)) for i in range(23)])
        surf(rows, "Krem" if s < 0 else "KarpetB2", want=(0, 0, 1))


def lantai_(rng):
    surf([[V3(-X, 0, Z0), V3(X, 0, Z0)], [V3(-X, 0, Z1), V3(X, 0, Z1)]], "Ubin", want=(0, 1, 0))


if __name__ == "__main__":
    build_bake_export([("RuangTetangga", ruang, 0.0, 0.0), ("LantaiTetangga", lantai_, 0.0, 0.0), ("LaciTetangga", laci, 8.0, 0.0), ("LemTetangga", lem, 10.0, 0.0), ("KursiTetangga", kursi_dua, 14.0, 0.0), ("GordenTetangga", gorden, 20.0, 0.0)], "rumah-tetangga", OUT, RES, SAMPLES, scene,
                      stats=bool(arg("--stats", "")), unit=1.0, ao_distance=0.6, ao_strength=0.7, normal=False)
