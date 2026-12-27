"""
Ruang dalam Dapur Selai (cerita Tas Pos), warna + AO terpanggang. Ukuran sama
dengan src/components/taman/cerita/dapurSelai.js. Jendela dan kompor di +x,
rak stoples di -z, pintu di +z.

  LantaiDapur   alas lantai (motifnya dari halaman)
  RuangDapur    dinding, jendela, perabot, dan alat dapur
  StoplesDapur  deretan stoples selai (bahannya mengilap)
  PanciDapur    panci tembaga di atas tungku
  SendokDapur   sendok kayu, berputar pelan di panci
  GordenDapur   gorden pendek

  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/dapur_selai.py -- \\
      [--out public/models] [--res 3072] [--samples 24] [--stats 1]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rumah_nenek import *  # noqa: E402,F401,F403
from rumah_nenek import K, V3, X_, bunga, box, cangkir, daun, lingkar, pot  # noqa: E402

K.PAL.update({
    "Tembok": ("#fff6e0", "plaster"), "Keramik": ("#fdf5e2", "plain"), "KeramikT": ("#8fb59a", "plain"), "KeramikO": ("#eda55a", "plain"), "Nat": ("#d9c6a0", "plain"),
    "Tembaga": ("#d8804e", "plain"), "TembagaT": ("#b05f38", "plain"), "Hijau": ("#7ea88a", "wood_h"), "HijauV": ("#88b294", "wood_v"),
    "Bata": ("#cf7f5a", "plaster"), "BataT": ("#b9694a", "plaster"), "Bara": ("#ffb347", "plain"), "Abu": ("#6a5a50", "plain"),
    "Bawang": ("#f3e6d6", "plain"), "BawangM": ("#b05a68", "plain"), "Cabai": ("#d8402e", "plain"), "Kunyit": ("#e59a2e", "plain"),
    "Batu": ("#6f7274", "plain"), "Blirik": ("#6fa39a", "plain"), "KainK": ("#ec7a60", "cloth"), "KainP": ("#fbf1dc", "cloth"),
    **{f"Selai{i}": (c, "plain") for i, c in enumerate(["#ffdc7c", "#ffcd62", "#ffb94e", "#ffa440", "#fb8d38", "#ee7630", "#db602b"])},
})
X, Z0, Z1, H = 2.7, -2.3, 2.5, 2.7
JZ0, JZ1, JY0, JY1 = -1.65, 0.55, 1.06, 2.12      # jendela di dinding +x
PX = 1.35                                          # poros pintu
TUNGKU = (2.3, -0.55)
MEJA = (-0.55, 0.35)
RAK = (-1.95, 0.75)


def dinding():
    L, zc = Z1 - Z0, (Z0 + Z1) / 2
    box((0, H / 2, Z0 - 0.04), (2 * X + 0.2, H, 0.08), "Tembok")
    box((-X - 0.04, H / 2, zc), (0.08, H, L), "Tembok")
    for a, b in ((Z0, JZ0), (JZ1, Z1)):
        box((X + 0.04, H / 2, (a + b) / 2), (0.08, H, b - a), "Tembok")
    jz, jl = (JZ0 + JZ1) / 2, JZ1 - JZ0
    box((X + 0.04, JY0 / 2, jz), (0.08, JY0, jl), "Tembok")
    box((X + 0.04, (JY1 + H) / 2, jz), (0.08, H - JY1, jl), "Tembok")
    for a, b in ((-X, PX - 0.46), (PX + 0.46, X)):
        box(((a + b) / 2, H / 2, Z1 + 0.04), (b - a, H, 0.08), "Tembok")
    box((PX, (2.05 + H) / 2, Z1 + 0.04), (0.92, H - 2.05, 0.08), "Tembok")

    # Ubin dinding krem setinggi pinggang, sebaris hijau dan oranye di atasnya.
    def ubin(a, b, at, ex, ez):
        n = max(1, round((b - a) / 0.2))
        w = (b - a) / n
        tbox(at((a + b) / 2, 0.54, 0.004), ex, Y, ez, (b - a, 1.08, 0.008), "Nat")
        for i in range(n):
            u = a + (i + 0.5) * w
            for j in range(5):
                tbox(at(u, 0.1 + j * 0.19, 0.009), ex, Y, ez, (w - 0.007, 0.183, 0.012), "Keramik", bevel=0.003)
            tbox(at(u, 1.0, 0.0095), ex, Y, ez, (w - 0.007, 0.083, 0.013), "KeramikT" if i % 2 else "KeramikO", bevel=0.003)
        tbox(at((a + b) / 2, 1.065, 0.012), ex, Y, ez, (b - a, 0.032, 0.026), "Hijau", bevel=0.006)
        tbox(at((a + b) / 2, H - 0.05, 0.02), ex, Y, ez, (b - a, 0.1, 0.05), "Beam", bevel=0.008)

    ubin(-X, X, lambda u, y, d: V3(u, y, Z0 + d), X_, Z)
    ubin(Z0, Z1, lambda u, y, d: V3(-X + d, y, u), Z, X_)
    for a, b in ((Z0, JZ0 - 0.06), (JZ1 + 0.06, Z1)):
        ubin(a, b, lambda u, y, d: V3(X - d, y, u), Z, -X_)
    for a, b in ((-X, PX - 0.54), (PX + 0.54, X)):
        ubin(a, b, lambda u, y, d: V3(u, y, Z1 - d), X_, -Z)
    box((0, H + 0.05, zc), (2 * X, 0.02, L), "Gelap")
    for i in range(22):
        box((0, H + 0.02, Z0 + (i + 0.5) * L / 22), (2 * X, 0.03, L / 22 - 0.008), "Ceil")
    for z in (-1.35, 0.1, 1.55):
        box((0, H - 0.07, z), (2 * X, 0.13, 0.11), "Beam", bevel=0.014)
    # Jendela lebar di atas tungku.
    box((X - 0.07, JY0 - 0.02, jz), (0.28, 0.045, jl + 0.2), "Hijau", bevel=0.012)
    box((X, JY1 + 0.03, jz), (0.16, 0.08, jl + 0.16), "Hijau", bevel=0.012)
    for z in (JZ0 - 0.02, JZ1 + 0.02):
        box((X, (JY0 + JY1) / 2, z), (0.14, JY1 - JY0, 0.08), "HijauV", bevel=0.01)
    for k in (1, 2):
        box((X + 0.01, (JY0 + JY1) / 2, JZ0 + jl * k / 3), (0.05, JY1 - JY0, 0.045), "HijauV", bevel=0.006)
    tube3(V3(X - 0.1, 2.22, JZ0 - 0.16), V3(X - 0.1, 2.22, JZ1 + 0.16), 0.011, "Emas", segs=10)
    # Pintu papan.
    box((PX, 1.02, Z1 + 0.055), (0.96, 2.08, 0.02), "Gelap")
    box((PX, H - 0.05, Z1 - 0.02), (0.9, 0.1, 0.05), "Beam", bevel=0.008)
    for k in range(5):
        box((PX - 0.44 + 0.088 + k * 0.176, 1.01, Z1 + 0.02), (0.17, 2.02, 0.045), "HijauV", bevel=0.006)
    for y in (0.35, 1.05, 1.75):
        box((PX, y, Z1 - 0.012), (0.84, 0.1, 0.028), "Hijau", bevel=0.008)
    for s in (-1, 1):
        box((PX + s * 0.49, H / 2, Z1 - 0.01), (0.09, H, 0.14), "Post", bevel=0.012)
    box((PX, 2.1, Z1 - 0.01), (1.1, 0.1, 0.15), "Beam", bevel=0.012)
    ball(V3(PX - 0.33, 1.02, Z1 - 0.055), 0.032, "Emas", sub=2)
    box((PX, 0.007, Z1 - 0.4), (0.8, 0.014, 0.46), "KainK", bevel=0.005)
    for i in range(-3, 4):
        box((PX + i * 0.11, 0.0152, Z1 - 0.4), (0.03, 0.002, 0.46), "KainP")
    tube3(V3(MEJA[0], 2.13, MEJA[1]), V3(MEJA[0], H - 0.02, MEJA[1]), 0.006, "Gelap", segs=8)
    tlathe([(0.21, 0.0), (0.206, 0.018), (0.15, 0.085), (0.05, 0.13), (0.03, 0.19), (0.0, 0.19)], V3(MEJA[0], 1.97, MEJA[1]), Y, "Blirik", segs=40)
    tlathe([(0.0, 0.125), (0.045, 0.12), (0.145, 0.075), (0.206, 0.0)], V3(MEJA[0], 1.97, MEJA[1]), Y, "Porselen", segs=40)


def aprikot(p, r, m="Apri", tangkai=True):
    ball(p, r, m, sub=3, squash=(1, 0.94, 1))
    if tangkai:
        tube3(p + Y * r * 0.86, p + V3(0.004, r * 1.2, 0), 0.0028, "Post", segs=5)


def meja_dapur(rng):
    """Meja kayu di tengah: buku resep, talenan, tampah aprikot."""
    mx, mz = MEJA
    box((mx, 0.8, mz), (1.5, 0.045, 0.82), "Bufet", bevel=0.012)
    box((mx, 0.72, mz), (1.36, 0.1, 0.7), "Meja", bevel=0.006)
    for sx in (-1, 1):
        for sz in (-1, 1):
            box((mx + sx * 0.65, 0.35, mz + sz * 0.32), (0.07, 0.7, 0.07), "Meja", bevel=0.012)
    box((mx, 0.2, mz), (1.3, 0.03, 0.66), "Bufet", bevel=0.006)
    y = 0.8235
    # Buku resep terbuka.
    F = frame((mx + 0.12, y, mz + 0.16), (0, 0.0, 0))
    F.box((0, 0.006, 0), (0.42, 0.012, 0.29), "KainK", bevel=0.003)
    for s in (-1, 1):
        rows = [[F.p(s * 0.2 * i / 10, 0.014 + 0.02 * math.sin(math.pi * min(1, (i / 10) ** 0.6)) , z) for i in range(11)] for z in (-0.135, 0.135)]
        surf(rows, "Porselen", want=(0, 1, 0))
    # Tampah penuh aprikot.
    t = V3(mx - 0.47, y, mz - 0.1)
    tlathe([(0.0, 0.004), (0.2, 0.004), (0.235, 0.045), (0.245, 0.045), (0.21, 0.0), (0.0, 0.0)], t, Y, "Rotan", segs=48)
    lingkar(t + Y * 0.046, X_, Z, 0.24, "Rotan", 0.007, segs=48)
    for i in range(19):
        a, r = i * 2.4, 0.042 * math.sqrt(i)
        aprikot(t + V3(math.cos(a) * r, 0.036 if i > 5 else 0.044, math.sin(a) * r), 0.036, ("Apri", "Apri2", "Kunyit")[i % 3])
    for i in range(6):
        a = i * 2.4 + 0.6
        aprikot(t + V3(math.cos(a) * 0.052, 0.1, math.sin(a) * 0.052), 0.036, ("Apri2", "Apri")[i % 2])
    for a in (0.4, 2.9, 5.0):
        p = t + V3(math.cos(a) * 0.17, 0.062, math.sin(a) * 0.17)
        d = V3(math.cos(a + 0.7), 0.12, math.sin(a + 0.7))
        s = V3(-d.z, 0, d.x)
        surf([[p + d * (0.09 * u) + s * (0.024 * math.sin(math.pi * u) * w) + Y * (0.012 * math.sin(math.pi * u)) for w in (-1, 0, 1)] for u in (0.02, 0.25, 0.5, 0.75, 0.98)], "Leaf", want=(0, 1, 0))
    # Talenan, pisau, separuh aprikot.
    c = V3(mx + 0.05, y, mz - 0.2)
    box(c + Y * 0.01, (0.34, 0.02, 0.21), "Rotan", bevel=0.006)
    for i, (x, z) in enumerate(((-0.1, 0.03), (-0.04, -0.04), (0.03, 0.03))):
        ball(c + V3(x, 0.021, z), 0.034, "Apri", sub=3, squash=(1, 0.5, 1))
        ball(c + V3(x, 0.037, z), 0.011, "Post", sub=2)
    box(c + V3(0.12, 0.023, 0.0), (0.02, 0.004, 0.12), "Porselen", bevel=0.001)
    box(c + V3(0.12, 0.026, 0.09), (0.022, 0.012, 0.075), "Post", bevel=0.004)
    # Dua cangkir blirik, stoples kosong menunggu.
    cangkir(V3(mx + 0.58, y, mz + 0.12), True)
    # Di bawah meja: keranjang dan karung gula.
    for x, m in ((-0.4, "Rotan"), (0.36, "Krem")):
        p = V3(mx + x, 0.216, mz)
        if m == "Rotan":
            tlathe([(0.0, 0.0), (0.15, 0.0), (0.19, 0.17), (0.2, 0.17), (0.2, 0.185), (0.17, 0.185), (0.14, 0.03), (0.0, 0.03)], p, Y, m, segs=30)
            for i in range(12):
                a, r = i * 2.4, 0.044 * math.sqrt(i)
                aprikot(p + V3(math.cos(a) * r, 0.16, math.sin(a) * r), 0.036, ("Apri", "Apri2")[i % 2])
        else:
            tlathe([(0.0, 0.0), (0.13, 0.0), (0.16, 0.06), (0.155, 0.2), (0.09, 0.27), (0.05, 0.3), (0.085, 0.35), (0.0, 0.34)], p, Y, m, segs=26)
            lingkar(p + Y * 0.3, X_, Z, 0.054, "KainK", 0.009)


def tungku(rng):
    """Meja batu di bawah jendela; tungku bata, bara, cobek, rantang."""
    x0, zt = 2.0, TUNGKU[1]
    for a, b in ((-1.75, zt - 0.32), (zt + 0.32, 0.65)):
        box(((x0 + X) / 2, 0.41, (a + b) / 2), (X - x0, 0.82, b - a), "Bata", bevel=0.01)
        box(((x0 + X) / 2 - 0.01, 0.84, (a + b) / 2), (X - x0 + 0.02, 0.045, b - a), "Keramik", bevel=0.01)
        for z in ((a + b) / 2,):
            box((x0 - 0.004, 0.42, z), (0.02, 0.62, (b - a) - 0.12), "HijauV", bevel=0.006)
            ball(V3(x0 - 0.024, 0.55, z + (b - a) * 0.3), 0.017, "Emas", sub=2)
    # Tungku bata dengan mulut melengkung.
    xm = (x0 + X) / 2
    for z in (zt - 0.25, zt + 0.25):
        box((xm - 0.02, 0.36, z), (X - x0 + 0.04, 0.72, 0.14), "Bata", bevel=0.012)
    box((xm, 0.36, zt), (0.1, 0.72, 0.4), "Abu")
    box((xm - 0.02, 0.76, zt), (X - x0 + 0.04, 0.12, 0.64), "BataT", bevel=0.014)
    box((xm - 0.02, 0.05, zt), (X - x0 + 0.04, 0.1, 0.4), "BataT", bevel=0.008)
    for i in range(7):
        a = math.pi * (i + 0.5) / 7
        F = frame((x0 - 0.03, 0.44 + math.sin(a) * 0.19, zt + math.cos(a) * 0.19), (math.pi / 2 - a, 0, 0))
        F.box((0, 0, 0), (0.05, 0.1, 0.075), "BataT" if i % 2 else "Bata", bevel=0.008)
    for i in range(4):
        F = frame((x0 + 0.16, 0.13 + 0.03 * (i % 2), zt - 0.1 + i * 0.065), (0, 1.3 + 0.5 * math.sin(i * 2), 0))
        tube3(F.p(-0.17, 0, 0), F.p(0.17, 0, 0), 0.026, "Post", segs=9)
    for i in range(12):
        ball(V3(x0 + 0.1 + 0.02 * (i % 5), 0.17 + 0.012 * (i % 3), zt - 0.11 + i * 0.02), 0.018, "Bara", sub=1)
    tlathe([(0.0, 0.0), (0.2, 0.0), (0.205, 0.02), (0.16, 0.03), (0.0, 0.03)], V3(TUNGKU[0], 0.818, zt), Y, "Besi", segs=36)
    # Cobek dan ulekan.
    c = V3(2.32, 0.863, 0.16)
    tlathe([(0.0, 0.0), (0.07, 0.0), (0.125, 0.045), (0.128, 0.055), (0.115, 0.055), (0.06, 0.022), (0.0, 0.016)], c, Y, "Batu", segs=36)
    polytube([c + V3(-0.03, 0.05, 0.0), c + V3(0.03, 0.075, 0.03), c + V3(0.1, 0.12, 0.075)], 0.021, "Batu", segs=12, r_end=0.016)
    for i, m in enumerate(("Cabai", "Cabai", "BawangM")):
        ball(c + V3(-0.02 + 0.02 * i, 0.035, -0.035 + 0.01 * i), 0.012, m, sub=1, squash=(1.8, 0.8, 0.8))
    # Rantang bertingkat dan ceret blirik.
    r = V3(2.42, 0.863, -1.38)
    for i in range(4):
        tlathe([(0.0, 0.0), (0.082, 0.0), (0.087, 0.012), (0.087, 0.066), (0.0, 0.07)], r + Y * 0.075 * i, Y, "Krem" if i % 2 else "KeramikO", segs=34)
    tlathe([(0.09, 0.0), (0.08, 0.018), (0.0, 0.03)], r + Y * 0.3, Y, "Hijau", segs=34)
    ball(r + Y * 0.342, 0.014, "Emas", sub=2)
    for s in (-1, 1):
        tube3(r + V3(0, 0.02, s * 0.094), r + V3(0, 0.37, s * 0.094), 0.006, "Besi", segs=7)
    polytube([r + V3(0, 0.37, -0.094), r + V3(0, 0.41, -0.05), r + V3(0, 0.41, 0.05), r + V3(0, 0.37, 0.094)], 0.008, "Post", segs=8)
    k = V3(2.36, 0.863, -1.07)
    tlathe([(0.0, 0.0), (0.075, 0.0), (0.095, 0.03), (0.09, 0.09), (0.05, 0.125), (0.0, 0.13)], k, Y, "Blirik", segs=36)
    ball(k + Y * 0.142, 0.013, "Emas", sub=2)
    polytube([k + V3(-0.08, 0.05, 0), k + V3(-0.12, 0.075, 0), k + V3(-0.14, 0.115, 0)], 0.014, "Blirik", segs=10, r_end=0.009)
    polytube([k + V3(0, 0.1, -0.072), k + V3(0, 0.19, -0.055), k + V3(0, 0.19, 0.055), k + V3(0, 0.1, 0.072)], 0.007, "Post", segs=8)
    # Pot daun bawang di ambang jendela.
    for z, m in ((-1.35, "Pot"), (0.28, "PotB")):
        p = V3(2.6, 1.083, z)
        pot(p, 0.055, 0.085, m)
        daun(p + Y * 0.075, 12, 0.11, 0.2, "Leaf", rng)


def dinding_kiri(rng):
    """Alat tembaga menggantung, rempah kering, gentong air, bangku pendek."""
    tube3(V3(-X + 0.1, 1.86, -1.5), V3(-X + 0.1, 1.86, 0.9), 0.011, "Besi", segs=10)
    for z in (-1.5, 0.9):
        tube3(V3(-X, 1.86, z), V3(-X + 0.1, 1.86, z), 0.011, "Besi", segs=8)
    for i, (z, r) in enumerate(((-1.25, 0.15), (-0.86, 0.125), (-0.52, 0.1))):
        o = V3(-X + 0.055, 1.86 - 0.34 - r, z)
        tlathe([(0.0, 0.0), (r * 0.8, 0.0), (r, 0.05), (r * 1.04, 0.055), (r * 0.94, 0.05), (r * 0.76, 0.01), (0.0, 0.01)], o, X_, "Tembaga", segs=40)
        box((-X + 0.095, 1.86 - 0.17, z), (0.012, 0.34, 0.026), "TembagaT", bevel=0.004)
    for i, (z, h) in enumerate(((-0.2, 0.36), (-0.04, 0.4), (0.12, 0.34))):
        tube3(V3(-X + 0.09, 1.84, z), V3(-X + 0.09, 1.84 - h, z), 0.009, "Rotan", segs=8)
        ball(V3(-X + 0.09, 1.84 - h - 0.04, z), 0.045, ("Rotan", "Besi", "Post")[i], sub=2, squash=(0.3, 1.15, 0.85))
    # Untaian bawang dan cabai.
    for z, m, n, r in ((0.36, "Bawang", 14, 0.036), (0.55, "Cabai", 26, 0.013), (0.74, "BawangM", 16, 0.029)):
        tube3(V3(-X + 0.09, 1.86, z), V3(-X + 0.09, 1.3, z), 0.005, "Rotan", segs=6)
        for i in range(n):
            a = i * 2.1
            y = 1.74 - 0.46 * i / n
            ball(V3(-X + 0.09 + math.cos(a) * r * 0.9, y, z + math.sin(a) * r * 1.1), r, m, sub=2, squash=(1, 1.1, 1) if m != "Cabai" else (0.8, 2.6, 0.8))
    # Tampah anyaman di dinding kiri.
    for z, y, r in ((1.42, 1.78, 0.25), (1.93, 1.62, 0.19), (1.86, 2.1, 0.13)):
        o = V3(-X + 0.012, y, z)
        tlathe([(r, 0.0), (r, 0.03), (r * 0.94, 0.034), (r * 0.88, 0.014), (0.0, 0.01)], o, X_, "Rotan", segs=52)
        lingkar(o + X_ * 0.032, Y, Z, r * 0.97, "Post", 0.006, segs=52)
        for q in (0.3, 0.55, 0.78):
            lingkar(o + X_ * 0.013, Y, Z, r * q, "Bufet", 0.0025, segs=44)
        for i in range(12):
            a = math.pi * i / 6
            d = V3(0, math.sin(a), math.cos(a))
            tube3(o + X_ * 0.012 + d * r * 0.06, o + X_ * 0.014 + d * r * 0.86, 0.0022, "Bufet", segs=5)
    # Rak piring di dinding kanan.
    for y in (1.42, 1.8):
        box((X - 0.09, y, 1.5), (0.18, 0.028, 1.0), "Bufet", bevel=0.008)
        for z in (1.08, 1.92):
            box((X - 0.05, y - 0.06, z), (0.1, 0.1, 0.028), "Bufet", bevel=0.008)
    for i in range(4):
        o = V3(X - 0.055, 1.56, 1.14 + i * 0.24)
        k = (-X_ + Y * 0.2).normalized()
        tlathe([(0.115, 0.03), (0.11, 0.032), (0.075, 0.01), (0.0, 0.008)], o, k, "Porselen", segs=38)
        tlathe([(0.0, 0.0), (0.075, 0.0), (0.115, 0.028)], o, k, "Porselen", segs=38)
        lingkar(o + k * 0.03, Y, Z, 0.104, ("KeramikT", "KeramikO")[i % 2], 0.0035, segs=38)
    for i in range(3):
        cangkir(V3(X - 0.1, 1.815, 1.18 + i * 0.22), False)
    p = V3(X - 0.1, 1.815, 1.86)
    pot(p, 0.05, 0.075, "PotB")
    daun(p + Y * 0.065, 11, 0.12, 0.13, "Leaf", rng)
    # Gentong air dengan gayung batok.
    g = V3(-2.28, 0, -1.72)
    tlathe([(0.0, 0.0), (0.17, 0.0), (0.27, 0.2), (0.28, 0.36), (0.2, 0.56), (0.17, 0.6), (0.2, 0.64), (0.18, 0.65), (0.0, 0.62)], g, Y, "Bata", segs=44)
    tlathe([(0.21, 0.0), (0.2, 0.025), (0.0, 0.035)], g + Y * 0.645, Y, "Bufet", segs=36)
    tlathe([(0.0, 0.0), (0.05, 0.012), (0.066, 0.05), (0.06, 0.05), (0.0, 0.02)], g + V3(0.05, 0.68, 0.02), Y, "Post", segs=26)
    tube3(g + V3(0.1, 0.72, 0.03), g + V3(0.36, 0.77, 0.1), 0.009, "Rotan", segs=8)
    # Meja kecil: kukusan bambu dan wadah nasi.
    b = V3(-2.38, 0, 0.05)
    box(b + Y * 0.66, (0.56, 0.04, 1.35), "Bufet", bevel=0.01)
    for sx in (-1, 1):
        for sz in (-1, 1):
            box(b + V3(sx * 0.23, 0.32, sz * 0.61), (0.05, 0.64, 0.05), "Meja", bevel=0.01)
    box(b + Y * 0.22, (0.5, 0.03, 1.25), "Bufet", bevel=0.006)
    k = b + V3(0, 0.68, -0.4)
    for i in range(2):
        tlathe([(0.0, 0.0), (0.15, 0.0), (0.152, 0.075), (0.0, 0.08)], k + Y * 0.085 * i, Y, "Rotan", segs=38)
        lingkar(k + Y * (0.085 * i + 0.074), X_, Z, 0.152, "Post", 0.005, segs=38)
    tlathe([(0.155, 0.0), (0.13, 0.035), (0.0, 0.055)], k + Y * 0.168, Y, "Rotan", segs=38)
    w = b + V3(0.02, 0.68, 0.02)
    tlathe([(0.0, 0.0), (0.06, 0.0), (0.12, 0.07), (0.125, 0.08), (0.11, 0.08), (0.05, 0.015), (0.0, 0.012)], w, Y, "Porselen", segs=36)
    lingkar(w + Y * 0.066, X_, Z, 0.1185, "KeramikT", 0.004, segs=36)
    for i, m in enumerate(("Kunyit", "Leaf", "Kunyit", "Bawang")):
        ball(w + V3(0.04 * math.cos(i * 1.6), 0.07, 0.04 * math.sin(i * 1.6)), 0.032, m, sub=2, squash=(1.3, 0.8, 0.8))
    for i in range(5):
        tlathe([(0.0, 0.004), (0.06, 0.004), (0.105, 0.02), (0.11, 0.024), (0.06, 0.0), (0.0, 0.0)], b + V3(0, 0.682 + i * 0.012, 0.42), Y, "Porselen" if i % 2 else "KeramikT", segs=34)
    for z, m in ((-0.35, "KalengT"), (0.0, "Kaleng"), (0.35, "PotB")):
        tlathe([(0.0, 0.0), (0.12, 0.0), (0.12, 0.2), (0.125, 0.2), (0.125, 0.235), (0.0, 0.24)], b + V3(0, 0.236, z), Y, m, segs=32)
    # Celemek dan lap di dekat pintu.
    box((-0.6, 1.72, Z1 - 0.03), (1.0, 0.075, 0.03), "Bufet", bevel=0.008)
    for i in range(3):
        tube3(V3(-0.98 + i * 0.38, 1.71, Z1 - 0.045), V3(-0.98 + i * 0.38, 1.735, Z1 - 0.1), 0.009, "Emas", segs=8)
    for x, m, wd, h in ((-0.98, "KainP", 0.34, 0.78), (-0.22, "KainK", 0.2, 0.46)):
        rows = [[V3(x + (u - 0.5) * wd * (0.3 + 0.7 * min(1, t * 2.6)), 1.73 - h * t, Z1 - 0.07 - 0.014 * math.sin(u * 14 + t)) for u in [i / 14 for i in range(15)]] for t in [j / 9 for j in range(10)]]
        surf(rows, m, want=(0, 0, -1))
        surf([[p + Z * 0.004 for p in q] for q in rows], m, want=(0, 0, 1))
        for i in range(3):
            bunga(V3(x - 0.07 + i * 0.07, 1.73 - h * 0.82, Z1 - 0.088), X_, -Z, 0.9)
    # Kursi pendek (dingklik) dan sapu lidi.
    d = V3(0.62, 0, 2.2)
    box(d + Y * 0.24, (0.42, 0.035, 0.26), "Bufet", bevel=0.01)
    for s in (-1, 1):
        box(d + V3(s * 0.15, 0.115, 0), (0.03, 0.23, 0.22), "Meja", bevel=0.006)
    s = V3(2.4, 0, 2.28)
    for i in range(26):
        a = i * 2.4
        r = 0.011 * math.sqrt(i)
        tube3(s + V3(math.cos(a) * r * 1.5, 0.95, math.sin(a) * r * 0.7), s + V3(math.cos(a) * r * 2.4, 0.02, math.sin(a) * r * 1.4), 0.003, "Rotan", segs=5)
    lingkar(s + Y * 0.86, X_, Z, 0.052, "KainK", 0.012)


PAPAN = (0.62, 1.12, 1.6, 2.06)


def rak():
    a, b = RAK
    z = Z0 + 0.15
    for x in (a, (a + b) / 2, b):
        box((x, 1.22, z), (0.045, 2.4, 0.27), "Bufet", bevel=0.008)
    for y in (0.08, *PAPAN):
        box(((a + b) / 2, y, z), (b - a, 0.035, 0.27), "Bufet", bevel=0.008)
    box(((a + b) / 2, 2.43, z), (b - a + 0.14, 0.05, 0.31), "Beam", bevel=0.012)
    box(((a + b) / 2, 1.22, Z0 + 0.024), (b - a, 2.36, 0.012), "Krem")
    # Paling bawah: karung, botol sirop, kukusan.
    for i in range(3):
        p = V3(a + 0.26 + i * 0.36, 0.098, z)
        tlathe([(0.0, 0.0), (0.13, 0.0), (0.145, 0.1), (0.13, 0.32), (0.09, 0.4), (0.0, 0.41)], p, Y, ("Krem", "Rotan", "Krem")[i], segs=26)
        lingkar(p + Y * 0.36, X_, Z, 0.107, "KainK", 0.008)
    for i in range(7):
        p = V3(a + 1.52 + i * 0.165, 0.098, z)
        tlathe([(0.0, 0.0), (0.052, 0.0), (0.054, 0.24), (0.02, 0.32), (0.02, 0.39), (0.0, 0.39)], p, Y, ("Selai5", "Leaf", "Selai3")[i % 3], segs=22)
        tlathe([(0.0, 0.0), (0.023, 0.0), (0.023, 0.03), (0.0, 0.032)], p + Y * 0.385, Y, "Rotan", segs=16)


def stoples_satu(p, m, kain, r=0.068, h=0.16):
    tlathe([(0.0, 0.0), (r * 0.94, 0.0), (r, 0.01), (r, h * 0.8), (r * 0.8, h * 0.93), (0.0, h * 0.93)], p, Y, m, segs=26)
    tlathe([(r * 1.012, h * 0.2), (r * 1.018, h * 0.21), (r * 1.018, h * 0.62), (r * 1.012, h * 0.63)], p, Y, "Porselen", segs=26)
    n = 30
    rows = [[p + V3(math.cos(math.tau * i / n) * q * (1 + w * math.sin(i * math.tau * 9 / n)), y, math.sin(math.tau * i / n) * q * (1 + w * math.sin(i * math.tau * 9 / n))) for i in range(n + 1)] for q, y, w in ((0.001, h * 1.08, 0), (r * 0.8, h * 1.07, 0), (r * 0.9, h * 1.0, 0.0), (r * 0.9, h * 0.94, 0.0), (r * 1.13, h * 0.83, 0.05))]
    surf(rows, kain, want=(0, 1, 0))
    lingkar(p + Y * h * 0.965, X_, Z, r * 0.91, "Rotan", 0.0045, segs=24)


def stoples(rng):
    a, b = RAK
    z = Z0 + 0.17
    n = 14
    for j, y in enumerate(PAPAN[:3]):
        for i in range(n):
            x = a + 0.115 + (b - a - 0.23) * i / (n - 1)
            if abs(x - (a + b) / 2) < 0.095:
                continue
            # Satu tempat di rak tengah dibiarkan kosong: stoples yang dibawa pergi.
            if j == 1 and i == 9:
                continue
            t = min(6, max(0, int(6.99 * (i + 0.5) / n + (1 - j) * 0.8)))
            stoples_satu(V3(x, y + 0.018, z), f"Selai{t}", ("KainK", "KainP", "Hijau")[(i + j) % 3], h=0.17 + 0.05 * (j == 0) + 0.02 * math.sin(i * 1.7))
    for i in range(5):                          # di rak teratas: stoples besar kosong
        p = V3(a + 0.3 + i * 0.52, PAPAN[3] + 0.018, z)
        stoples_satu(p, "Porselen", "KainP", 0.085, 0.23)


def panci(rng):
    """Titik asal: dasar panci."""
    r, h = 0.235, 0.22
    tlathe([(0.0, 0.0), (r * 0.8, 0.0), (r * 0.94, 0.02), (r, 0.06), (r, h), (r * 1.06, h + 0.008), (r * 1.05, h + 0.018), (r * 0.965, h + 0.01), (r * 0.965, 0.06), (r * 0.8, 0.02), (0.0, 0.02)], V3(0, 0, 0), Y, "Tembaga", segs=56)
    for s in (-1, 1):
        polytube([V3(-0.06, h - 0.04, s * r), V3(-0.055, h - 0.015, s * (r + 0.055)), V3(0.055, h - 0.015, s * (r + 0.055)), V3(0.06, h - 0.04, s * r)], 0.012, "TembagaT", segs=10)
        for x in (-0.06, 0.06):
            ball(V3(x, h - 0.04, s * (r + 0.004)), 0.014, "Emas", sub=2)


def sendok(rng):
    """Titik asal: poros panci di permukaan selai; sendoknya miring keluar."""
    a, b = V3(0.1, 0.0, 0), V3(0.24, 0.42, 0)
    tube3(a, b, 0.012, "Rotan", segs=10)
    ball(b, 0.016, "Rotan", sub=2)
    ball(a - Y * 0.02, 0.045, "Rotan", sub=2, squash=(0.6, 1, 1))


def gorden(rng):
    """Gorden pendek di atas jendela saja; pancinya tetap kelihatan dari luar."""
    rows = []
    for j in range(9):
        t = j / 8
        rows.append([V3(X - 0.1 - 0.018 * math.sin(i * 1.1) * (0.6 + 0.6 * t), 2.225 - 0.3 * t - 0.018 * math.sin(i * 0.55) * t, JZ0 - 0.1 + (JZ1 - JZ0 + 0.2) * i / 80) for i in range(81)])
    surf(rows, "KainP", want=(-1, 0, 0))


def ruang(rng):
    dinding()
    meja_dapur(rng)
    tungku(rng)
    dinding_kiri(rng)
    rak()


def lantai_(rng):
    surf([[V3(-X, 0, Z0), V3(X, 0, Z0)], [V3(-X, 0, Z1), V3(X, 0, Z1)]], "Ubin", want=(0, 1, 0))


if __name__ == "__main__":
    build_bake_export([("RuangDapur", ruang, 0.0, 0.0), ("LantaiDapur", lantai_, 0.0, 0.0), ("StoplesDapur", stoples, 0.0, 0.0), ("PanciDapur", panci, 8.0, 0.0), ("SendokDapur", sendok, 10.0, 0.0), ("GordenDapur", gorden, 14.0, 0.0)], "dapur-selai", OUT, RES, SAMPLES, scene,
                      stats=bool(arg("--stats", "")), unit=1.0, ao_distance=0.6, ao_strength=0.7, normal=False)
