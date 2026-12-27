"""
Ruang dalam Bengkel Lentera (cerita Tas Pos), warna + AO terpanggang. Ukuran
sama dengan src/components/taman/cerita/bengkelLentera.js. Meja kerja di -z,
jendela tertutup kertas di -x, rak kertas di +x, pintu di +z.

  BilikBengkel   dinding anyaman bambu (motifnya dari halaman)
  LantaiBengkel  alas lantai papan
  RuangBengkel   rangka rumah, perabot, dan alat kerja

  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/bengkel_lentera.py -- \\
      [--out public/models] [--res 3072] [--samples 24] [--stats 1]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rumah_nenek import *  # noqa: E402,F401,F403
from rumah_nenek import K, V3, X_, box, cangkir, lingkar, termos  # noqa: E402

K.PAL.update({
    "Bilik": ("#ffe9bf", "plain"), "Papan": ("#c08a55", "wood_h"), "Bambu": ("#e2bd72", "wood_v"), "BambuH": ("#d9b062", "wood_h"), "Ruas": ("#b98a44", "plain"),
    "KMerah": ("#e8563f", "cloth"), "KKrem": ("#fff0cc", "cloth"), "KBiru": ("#a4d8ea", "cloth"), "KOranye": ("#ff9f45", "cloth"),
    "Topi": ("#6f9cc4", "cloth"), "TopiT": ("#4f7ba3", "cloth"), "Sepatu": ("#7a4a30", "plain"), "Sol": ("#4a3224", "plain"),
    "Jerigen": ("#6f9c8c", "plain"), "Seng": ("#c3ccca", "plain"), "Lem": ("#fbf4df", "plain"), "Tikar": ("#ead09a", "wood_h"),
})
X, Z0, Z1, H = 2.7, -2.3, 2.5, 2.7
JZ0, JZ1, JY0, JY1 = -1.3, 0.3, 1.0, 1.95
PX = -1.3
WARNA = ["KMerah", "KKrem", "KBiru", "KOranye"]


def bilik(rng):
    """Lembar anyaman: tipis, menghadap ke dalam."""
    surf([[V3(-X, 0.62, Z0), V3(X, 0.62, Z0)], [V3(-X, H, Z0), V3(X, H, Z0)]], "Bilik", want=(0, 0, 1))
    surf([[V3(X, 0.62, Z0), V3(X, 0.62, Z1)], [V3(X, H, Z0), V3(X, H, Z1)]], "Bilik", want=(-1, 0, 0))
    for a, b, c, d in ((Z0, JZ0, 0.62, H), (JZ1, Z1, 0.62, H), (JZ0, JZ1, 0.62, JY0), (JZ0, JZ1, JY1, H)):
        surf([[V3(-X, c, a), V3(-X, c, b)], [V3(-X, d, a), V3(-X, d, b)]], "Bilik", want=(1, 0, 0))
    for a, b, c in ((-X, PX - 0.46, 0.62), (PX + 0.46, X, 0.62), (PX - 0.46, PX + 0.46, 2.05)):
        surf([[V3(a, c, Z1), V3(b, c, Z1)], [V3(a, H, Z1), V3(b, H, Z1)]], "Bilik", want=(0, 0, -1))


def rangka():
    L, zc = Z1 - Z0, (Z0 + Z1) / 2
    # Penutup gelap di belakang anyaman, papan setinggi lutut, tiang, dan balok.
    box((0, H / 2, Z0 - 0.06), (2 * X + 0.2, H, 0.08), "Gelap")
    box((X + 0.06, H / 2, zc), (0.08, H, L), "Gelap")
    for a, b in ((Z0, JZ0), (JZ1, Z1)):
        box((-X - 0.06, H / 2, (a + b) / 2), (0.08, H, b - a), "Gelap")
    box((-X - 0.06, JY0 / 2, (JZ0 + JZ1) / 2), (0.08, JY0, JZ1 - JZ0), "Gelap")
    box((-X - 0.06, (JY1 + H) / 2, (JZ0 + JZ1) / 2), (0.08, H - JY1, JZ1 - JZ0), "Gelap")
    for a, b in ((-X, PX - 0.46), (PX + 0.46, X)):
        box(((a + b) / 2, H / 2, Z1 + 0.06), (b - a, H, 0.08), "Gelap")
    box((PX, (2.05 + H) / 2, Z1 + 0.06), (0.92, H - 2.05, 0.08), "Gelap")

    def sisi(a, b, at, ex, ez):
        for j in range(4):
            tbox(at((a + b) / 2, 0.08 + j * 0.15, 0.012), ex, Y, ez, (b - a, 0.144, 0.026), "Papan", bevel=0.005)
        tbox(at((a + b) / 2, 0.635, 0.02), ex, Y, ez, (b - a, 0.05, 0.05), "Beam", bevel=0.008)
        tbox(at((a + b) / 2, H - 0.05, 0.02), ex, Y, ez, (b - a, 0.1, 0.06), "Beam", bevel=0.008)

    sisi(-X, X, lambda u, y, d: V3(u, y, Z0 + d), X_, Z)
    sisi(Z0, Z1, lambda u, y, d: V3(X - d, y, u), Z, -X_)
    sisi(Z0, Z1, lambda u, y, d: V3(-X + d, y, u), Z, X_)
    for a, b in ((-X, PX - 0.52), (PX + 0.52, X)):
        sisi(a, b, lambda u, y, d: V3(u, y, Z1 - d), X_, -Z)
    for x, z in ((-X + 0.04, Z0 + 0.04), (0.0, Z0 + 0.025), (X - 0.04, Z0 + 0.04), (X - 0.04, Z1 - 0.04), (-X + 0.04, Z1 - 0.04), (X - 0.025, 0.1), (1.2, Z1 - 0.025)):
        box((x, H / 2, z), (0.09, H, 0.09), "Post", bevel=0.012)
    box((0, H + 0.05, zc), (2 * X, 0.02, L), "Gelap")
    for i in range(20):
        box((0, H + 0.02, Z0 + (i + 0.5) * L / 20), (2 * X, 0.03, L / 20 - 0.008), "Ceil")
    # Bambu melintang tempat lentera digantung.
    for z in (-1.7, -0.9, -0.1, 0.7, 1.5):
        tube3(V3(-X, H - 0.09, z), V3(X, H - 0.09, z), 0.032, "BambuH", segs=14)
        for i in range(9):
            tlathe([(0.0325, -0.008), (0.036, 0.0), (0.0325, 0.008)], V3(-2.4 + i * 0.6 + 0.12 * math.sin(i + z), H - 0.09, z), X_, "Ruas", segs=14)
    # Bingkai jendela; kertasnya dipasang halaman supaya bisa bercahaya.
    for z in (JZ0 - 0.03, JZ1 + 0.03):
        box((-X, (JY0 + JY1) / 2, z), (0.13, JY1 - JY0 + 0.14, 0.07), "Post", bevel=0.01)
    for y in (JY0 - 0.03, JY1 + 0.03):
        box((-X, y, (JZ0 + JZ1) / 2), (0.16, 0.07, JZ1 - JZ0 + 0.18), "Beam", bevel=0.01)
    for k in (1, 2, 3):
        box((-X - 0.01, (JY0 + JY1) / 2, JZ0 + (JZ1 - JZ0) * k / 4), (0.045, JY1 - JY0, 0.035), "Post", bevel=0.005)
    box((-X - 0.01, (JY0 + JY1) / 2, (JZ0 + JZ1) / 2), (0.045, 0.035, JZ1 - JZ0), "Beam", bevel=0.005)
    # Pintu papan dengan selot, dan celah tempat orang menaruh pesanan.
    box((PX, 1.02, Z1 + 0.055), (0.96, 2.08, 0.02), "Gelap")
    for k in range(5):
        box((PX - 0.44 + 0.088 + k * 0.176, 1.02, Z1 + 0.02), (0.17, 1.98, 0.045), "Post", bevel=0.006)
    for y in (0.35, 1.7):
        box((PX, y, Z1 - 0.012), (0.84, 0.1, 0.028), "Beam", bevel=0.008)
    for s in (-1, 1):
        box((PX + s * 0.49, 1.06, Z1 - 0.01), (0.08, 2.12, 0.14), "Post", bevel=0.012)
    box((PX, 2.1, Z1 - 0.01), (1.1, 0.1, 0.15), "Beam", bevel=0.012)
    box((PX + 0.3, 1.05, Z1 - 0.03), (0.2, 0.035, 0.03), "Besi", bevel=0.006)
    ball(V3(PX + 0.32, 1.05, Z1 - 0.055), 0.018, "Emas", sub=2)
    for i in range(3):                               # kertas pesanan di bawah pintu
        F = frame((PX - 0.12 + i * 0.13, 0.004 + i * 0.002, Z1 - 0.2 - i * 0.05), (0, 0.4 - i * 0.5, 0))
        F.box((0, 0, 0), (0.13, 0.002, 0.18), ("KKrem", "Porselen", "KKrem")[i])


def lampion_rangka(p, r, k):
    """Kerangka kosong: ruas tegak dan gelang bambu."""
    prof = [(r * 0.34, r * k), (r * 0.8, r * k * 0.66), (r, 0.0), (r * 0.8, -r * k * 0.66), (r * 0.34, -r * k)]
    n = 12
    for i in range(n):
        a = math.tau * i / n
        polytube([p + V3(math.cos(a) * q, y, math.sin(a) * q) for q, y in prof], 0.0045, "BambuH", segs=6)
    for q, y in prof:
        lingkar(p + Y * y, X_, Z, q, "Bambu", 0.0055, segs=30)


def meja_kerja(rng):
    x0, x1, z, y = -0.95, 1.75, -1.93, 0.8
    box(((x0 + x1) / 2, y, z), (x1 - x0, 0.05, 0.68), "Bufet", bevel=0.012)
    box(((x0 + x1) / 2, 0.71, z + 0.02), (x1 - x0 - 0.14, 0.12, 0.56), "Meja", bevel=0.006)
    for x in (x0 + 0.08, x1 - 0.08):
        for s in (-1, 1):
            box((x, 0.34, z + s * 0.27), (0.075, 0.68, 0.075), "Meja", bevel=0.01)
    box(((x0 + x1) / 2, 0.17, z), (x1 - x0 - 0.1, 0.03, 0.56), "Bufet", bevel=0.006)
    t = y + 0.025
    # Lentera setengah jadi, dan tatakannya.
    c = V3(0.9, t, -1.93)
    tlathe([(0.0, 0.0), (0.1, 0.0), (0.1, 0.03), (0.06, 0.04), (0.0, 0.04)], c, Y, "Post", segs=28)
    lampion_rangka(c + Y * 0.23, 0.19, 0.95)
    # Setengahnya sudah berkertas.
    rows = []
    for j in range(9):
        f = -0.9 + 1.8 * j / 8
        q = 0.185 * math.sqrt(max(0.05, 1 - (f * 0.94) ** 2))
        rows.append([c + V3(math.cos(a) * q, 0.23 + 0.18 * f, math.sin(a) * q) for a in [math.pi * 0.08 + math.pi * 0.8 * i / 14 for i in range(15)]])
    surf(rows, "KMerah", want=(0, 0, 1))
    surf([[p * 1.0 for p in reversed(q)] for q in rows], "KMerah", want=(0, 0, -1))
    # Mangkuk lem, kuas, gunting, pisau raut, dan bilah bambu.
    m = V3(0.42, t, -1.82)
    tlathe([(0.0, 0.0), (0.05, 0.0), (0.085, 0.05), (0.088, 0.055), (0.078, 0.055), (0.05, 0.02), (0.0, 0.02)], m, Y, "Porselen", segs=32)
    tlathe([(0.072, 0.0), (0.0, 0.002)], m + Y * 0.043, Y, "Lem", segs=28)
    tube3(m + V3(0.02, 0.045, 0.0), m + V3(0.15, 0.13, -0.04), 0.008, "Bambu", segs=8)
    ball(m + V3(0.02, 0.05, 0), 0.016, "Lem", sub=2, squash=(1.5, 0.8, 0.8))
    for i in range(16):
        F = frame((-0.2 + 0.012 * math.sin(i * 3), t + 0.006 + 0.007 * (i % 4), -1.76 + 0.011 * (i % 7) - 0.03), (0, 0.05 * math.sin(i * 1.7), 0))
        F.box((0, 0, 0), (0.72 + 0.06 * math.sin(i), 0.005, 0.012), "BambuH" if i % 3 else "Bambu", bevel=0.001)
    for s in (-1, 1):
        F = frame((0.2, t + 0.006, -2.05), (0, 0.5 + s * 0.16, 0))
        F.box((0.07, 0, 0), (0.15, 0.004, 0.018), "Seng", bevel=0.001)
        lingkar(F.p(-0.045, 0.002, s * 0.018), F.p(1, 0, 0) - F.p(0, 0, 0), F.p(0, 0, 1) - F.p(0, 0, 0), 0.026, "KMerah", 0.006, segs=18)
    # Lampu teplok: apinya dari halaman.
    q = V3(-0.62, t, -1.98)
    tlathe([(0.0, 0.0), (0.06, 0.0), (0.075, 0.035), (0.055, 0.08), (0.028, 0.095), (0.0, 0.095)], q, Y, "Emas", segs=32)
    tlathe([(0.0, 0.0), (0.03, 0.0), (0.034, 0.02), (0.02, 0.026), (0.0, 0.026)], q + Y * 0.095, Y, "Emas", segs=24)
    # Teh, termos, dan tusuk dango dari orang yang menaruhnya di depan pintu.
    termos(V3(1.55, t, -2.08))
    cangkir(V3(1.36, t, -1.8), True)
    d = V3(-0.78, t, -1.72)
    tlathe([(0.0, 0.004), (0.06, 0.004), (0.1, 0.018), (0.102, 0.022), (0.06, 0.0), (0.0, 0.0)], d, Y, "Porselen", segs=32)
    for i in range(3):
        F = frame(tuple(d + V3(0, 0.016, -0.02 + 0.022 * i)), (0, 0.2 * (i - 1), 0))
        tube3(F.p(-0.1, 0.004, 0), F.p(0.1, 0.008, 0), 0.003, "Bambu", segs=6)
        if i == 2:
            for k, mm in enumerate(("Muda", "Porselen", "LeafLight")):
                ball(F.p(-0.05 + k * 0.037, 0.018, 0), 0.02, mm, sub=2)
    # Di bawah meja: gulungan bambu dan keranjang kertas sisa.
    for i in range(7):
        a = i * 0.9
        tube3(V3(-0.6, 0.23 + 0.03 * (i % 3), -1.93 + 0.055 * (i - 3) * 0.8), V3(0.55, 0.23 + 0.03 * (i % 3), -1.93 + 0.055 * (i - 3) * 0.8), 0.022, "BambuH", segs=10)
    k = V3(1.2, 0.187, -1.93)
    tlathe([(0.0, 0.0), (0.15, 0.0), (0.19, 0.2), (0.2, 0.2), (0.2, 0.215), (0.175, 0.215), (0.14, 0.03), (0.0, 0.03)], k, Y, "Rotan", segs=30)
    for i in range(14):
        a = i * 2.4
        ball(k + V3(math.cos(a) * 0.033 * math.sqrt(i), 0.19 + 0.02 * (i % 2), math.sin(a) * 0.033 * math.sqrt(i)), 0.043, WARNA[i % 4], sub=1)
    # Papan alat di dinding belakang.
    box((0.62, 1.42, Z0 + 0.075), (1.15, 0.05, 0.03), "Bufet", bevel=0.006)
    for i, h in enumerate((0.26, 0.2, 0.3, 0.17, 0.23, 0.28)):
        p = V3(0.14 + i * 0.19, 1.42, Z0 + 0.1)
        tube3(p, p + Z * 0.03, 0.006, "Besi", segs=6)
        if i % 3 == 2:
            lingkar(p + V3(0, -0.11, 0.02), X_, Y, 0.09, "BambuH", 0.007, segs=30)
            lingkar(p + V3(0, -0.11, 0.034), X_, Y, 0.075, "Bambu", 0.006, segs=30)
        else:
            tube3(p + V3(0, 0.0, 0.02), p + V3(0, -h * 0.6, 0.02), 0.01, "Post", segs=8)
            box(tuple(p + V3(0, -h * 0.8, 0.02)), (0.03, h * 0.4, 0.008), ("Seng", "Rotan")[i % 2], bevel=0.003)


def rak_kertas(rng):
    """Rak di +x: empat tumpukan warna; yang oranye paling tipis."""
    za, zb, d = -1.25, 1.05, 0.46
    x = X - d / 2 - 0.03
    for y in (0.1, 0.46, 0.82):
        box((x, y, (za + zb) / 2), (d, 0.035, zb - za), "Bufet", bevel=0.008)
    for i in range(5):
        z = za + (zb - za) * i / 4
        box((x, 0.44, z), (d, 0.8, 0.035), "Meja", bevel=0.006)
    lebar = (zb - za) / 4
    for i, (m, n) in enumerate(zip(WARNA, (17, 21, 14, 3))):
        z = za + lebar * (i + 0.5)
        for k in range(n):
            F = frame((x - 0.01, 0.842 + k * 0.0095, z), (0, 0.05 * math.sin(k * 2.3 + i), 0))
            F.box((0, 0, 0), (0.37, 0.0085, 0.42), m, bevel=0.002)
        # Gulungan di bawahnya.
        for r_, y0 in ((0, 0.49), (1, 0.13)):
            m2 = WARNA[(i + r_ * 2) % 4]
            for k in range(3 if i != 3 or r_ else 1):
                p = V3(x - 0.2, y0 + 0.055 + (0.095 if k == 2 else 0), z + (0 if k == 2 else (k - 0.5) * 0.12))
                tube3(p, p + X_ * 0.38, 0.053, m2, segs=22)
                tlathe([(0.03, 0.0), (0.0, 0.0)], p - X_ * 0.0015, -X_, "Gelap", segs=18)
    # Kertas dijemur pada tali di atasnya.
    pts = [V3(X - 0.1, 1.98 - 0.05 * math.sin(math.pi * i / 20), -1.2 + 2.2 * i / 20) for i in range(21)]
    polytube(pts, 0.004, "Rotan", segs=6)
    for i, m in enumerate(("KKrem", "KBiru", "KMerah", "KKrem", "KBiru")):
        u = 0.1 + i * 0.2
        p = V3(X - 0.1, 1.98 - 0.05 * math.sin(math.pi * u), -1.2 + 2.2 * u)
        h = 0.42 + 0.06 * math.sin(i * 2)
        rows = [[p + V3(-0.012 * math.sin(3 * v + i) * j / 6, -h * j / 6, (v - 0.5) * 0.31) for v in [k / 8 for k in range(9)]] for j in range(7)]
        surf(rows, m, want=(-1, 0, 0))
        for s in (-1, 1):
            box((p.x - 0.004, p.y - 0.012, p.z + s * 0.1), (0.018, 0.05, 0.014), "Bufet", bevel=0.002)


def pojok(rng):
    # Topi pengantar surat di paku, dan sepatu yang berisik di bawahnya.
    x, y = 0.32, 1.66
    F = frame((x, y, Z1 - 0.05), (0.16, 0, 0))
    z_ = -Z
    tlathe([(0.0, 0.1), (0.13, 0.095), (0.155, 0.07), (0.15, 0.03), (0.128, 0.0), (0.0, 0.0)], V3(x, y, Z1 - 0.03), (z_ + Y * 0.32).normalized(), "Topi", segs=44)
    o = V3(x, y, Z1 - 0.03)
    n_ = (z_ + Y * 0.32).normalized()
    e2 = n_.cross(X_).normalized()
    lingkar(o + n_ * 0.022, X_, e2, 0.143, "TopiT", 0.014, segs=44)
    turun = e2 if e2.y < 0 else -e2
    rows = []
    for j in range(5):
        r = 0.135 + 0.022 * j
        rows.append([o + n_ * (0.012 + 0.006 * j) + X_ * (math.sin(a) * r) + turun * (math.cos(a) * r) for a in [-0.95 + 1.9 * i / 16 for i in range(17)]])
    surf(rows, "TopiT", want=tuple(n_))
    surf([[p - n_ * 0.006 for p in q] for q in rows], "TopiT", want=tuple(-n_))
    ball(o + n_ * 0.068 + turun * 0.135, 0.02, "Emas", sub=2, squash=(1, 1, 1))
    tube3(V3(x, y + 0.2, Z1), V3(x, y + 0.2, Z1 - 0.045), 0.006, "Besi", segs=8)
    for s, a in ((-1, 0.12), (1, -0.18)):
        S_ = frame((x + s * 0.09, 0.0, Z1 - 0.2), (0, math.pi + a, 0))
        S_.box((0, 0.014, 0.0), (0.095, 0.028, 0.27), "Sol", bevel=0.012)
        S_.box((0, 0.055, 0.05), (0.09, 0.07, 0.16), "Sepatu", bevel=0.03)
        S_.box((0, 0.11, -0.07), (0.092, 0.18, 0.115), "Sepatu", bevel=0.028)
        for k in range(3):
            S_.box((0, 0.088 + 0.03 * k, 0.01 - 0.022 * k), (0.06, 0.006, 0.01), "Krem", bevel=0.002)
    # Minyak lampu: jerigen, corong, dan galah penyulut.
    for i, (px, pz, h) in enumerate(((1.62, 2.2, 0.34), (1.95, 2.24, 0.28))):
        p = V3(px, 0, pz)
        box((px, h / 2, pz), (0.24, h, 0.17), "Jerigen", bevel=0.025)
        box((px, h * 0.55, pz - 0.087), (0.13, h * 0.35, 0.006), "Krem", bevel=0.002)
        tlathe([(0.0, 0.0), (0.028, 0.0), (0.028, 0.035), (0.0, 0.037)], p + V3(0.07, h - 0.002, 0), Y, "Emas", segs=18)
        polytube([p + V3(-0.09, h - 0.01, 0), p + V3(-0.07, h + 0.05, 0), p + V3(0.0, h + 0.05, 0), p + V3(0.02, h - 0.01, 0)], 0.011, "Jerigen", segs=8)
    tlathe([(0.012, 0.0), (0.014, 0.06), (0.075, 0.14), (0.079, 0.14), (0.018, 0.058), (0.016, 0.0)], V3(2.27, 0.0, 2.2), Y, "Seng", segs=28)
    tube3(V3(2.58, 0.0, 2.2), V3(2.6, 2.15, 2.42), 0.014, "Bambu", segs=10)
    polytube([V3(2.6, 2.15, 2.42), V3(2.6, 2.21, 2.4), V3(2.58, 2.22, 2.35)], 0.008, "Besi", segs=7)
    # Bambu panjang di sudut, dan peti di bawah jendela.
    b = V3(-2.38, 0, -1.98)
    tlathe([(0.0, 0.0), (0.17, 0.0), (0.2, 0.42), (0.21, 0.42), (0.21, 0.44), (0.185, 0.44), (0.16, 0.03), (0.0, 0.03)], b, Y, "Rotan", segs=32)
    for i in range(11):
        a, r = i * 2.4, 0.036 * math.sqrt(i)
        t = V3(math.cos(a) * r, 0, math.sin(a) * r)
        L = 1.55 + 0.3 * math.sin(i * 1.9)
        e = V3(b.x + t.x * 1.6, L, b.z + t.z * 1.6)
        tube3(b + t + Y * 0.04, e, 0.017, "Bambu", segs=10)
        for q in (0.35, 0.65, 0.9):
            tlathe([(0.0175, -0.006), (0.0205, 0.0), (0.0175, 0.006)], (b + t + Y * 0.04).lerp(e, q), Y, "Ruas", segs=10)
    box((-2.42, 0.24, -0.45), (0.46, 0.44, 1.5), "Papan", bevel=0.014)
    box((-2.42, 0.475, -0.45), (0.5, 0.04, 1.54), "Bufet", bevel=0.01)
    for z in (-1.05, 0.15):
        box((-2.18, 0.3, z), (0.012, 0.3, 0.05), "Besi", bevel=0.003)
    for i, m in enumerate(("KBiru", "KKrem")):
        box((-2.42, 0.51 + i * 0.045, -0.9), (0.38, 0.045, 0.5 - 0.04 * i), m, bevel=0.018)
    # Buku catatan rute lampu, terbuka di atas peti.
    F = frame((-2.4, 0.498, 0.05), (0, 1.35, 0))
    F.box((0, 0.005, 0), (0.32, 0.01, 0.22), "Topi", bevel=0.002)
    for s in (-1, 1):
        rows = [[F.p(s * 0.152 * i / 8, 0.011 + 0.014 * math.sin(math.pi * min(1, (i / 8) ** 0.6)), z) for i in range(9)] for z in (-0.102, 0.102)]
        surf(rows, "Porselen", want=(0, 1, 0))
    # Tikar kerja, dingklik, dan kerangka besar yang sedang dirakit.
    box((0.95, 0.006, 0.75), (1.55, 0.012, 1.15), "Tikar", bevel=0.004)
    for s in (-1, 1):
        box((0.95, 0.0125, 0.75 + s * 0.55), (1.55, 0.003, 0.05), "KMerah")
    lampion_rangka(V3(1.3, 0.32, 0.95), 0.3, 0.98)
    for i in range(9):
        F = frame((0.62 + 0.012 * i, 0.016, 0.85 + 0.03 * i), (0, 0.9 + 0.08 * math.sin(i * 2.2), 0))
        F.box((0, 0, 0), (0.5, 0.005, 0.012), "BambuH", bevel=0.001)
    tlathe([(0.05, 0.0), (0.056, 0.02), (0.05, 0.04), (0.03, 0.04), (0.03, 0.0)], V3(0.5, 0.013, 0.5), Y, "Rotan", segs=26)


def ruang(rng):
    rangka()
    meja_kerja(rng)
    rak_kertas(rng)
    pojok(rng)


def lantai_(rng):
    surf([[V3(-X, 0, Z0), V3(X, 0, Z0)], [V3(-X, 0, Z1), V3(X, 0, Z1)]], "Gelap", want=(0, 1, 0))
    n = 27
    for i in range(n):
        w = 2 * X / n
        x = -X + (i + 0.5) * w
        c = 0.9 + 0.8 * math.sin(i * 2.7)
        for a, b in ((Z0, c), (c, Z1)):
            surf([[V3(x - w / 2 + 0.003, 0.003, a + 0.003), V3(x + w / 2 - 0.003, 0.003, a + 0.003)], [V3(x - w / 2 + 0.003, 0.003, b - 0.003), V3(x + w / 2 - 0.003, 0.003, b - 0.003)]], ("Floor", "FloorB", "FloorC")[(i + (a > Z0)) % 3], want=(0, 1, 0))


if __name__ == "__main__":
    build_bake_export([("RuangBengkel", ruang, 0.0, 0.0), ("LantaiBengkel", lantai_, 0.0, 0.0), ("BilikBengkel", bilik, 0.0, 0.0)], "bengkel-lentera", OUT, RES, SAMPLES, scene,
                      stats=bool(arg("--stats", "")), unit=1.0, ao_distance=0.6, ao_strength=0.7, normal=False)
