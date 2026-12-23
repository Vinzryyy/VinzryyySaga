"""
Ruang dalam Sanggar Tari (Pulau Bandung), warna + AO terpanggang; cahaya sore
real-time di halaman. Ukuran sama dengan src/components/taman/sanggar/layout.js.
Koordinat three.js: -z ke cermin, +z ke pintu, jendela di -x.

  RuangSanggar   lantai papan, dinding anyaman, jendela, rak, kendang, gong
                 (digambar dua kali: sekali lagi terbalik di balik cermin)
  CerminSanggar  dinding dan bingkai cermin

  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/sanggar.py -- \\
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
    "Floor": ("#a9764a", "wood_v"), "FloorB": ("#9c6b42", "wood_v"), "FloorC": ("#b58253", "wood_v"),
    "Wall": ("#ead9b8", "plaster"), "Weave0": ("#c79f62", "wood_h"), "Weave1": ("#b58c50", "wood_v"),
    "Post": ("#5b3a26", "wood_v"), "Beam": ("#5b3a26", "wood_h"), "Ceil": ("#c9a872", "wood_h"), "Door": ("#7a4c2f", "wood_v"),
    "Shelf": ("#8a5a38", "wood_h"), "Gold": ("#c9973f", "plain"), "Dark": ("#2b1f1b", "plain"), "Skin": ("#e9d9ba", "plain"), "Rope": ("#d8c08a", "plain"),
    "Merah": ("#b3262f", "cloth"), "Jingga": ("#d9731c", "cloth"), "Hijau": ("#2f7d5a", "cloth"), "Biru": ("#2f5f8f", "cloth"), "Ungu": ("#7a3f78", "cloth"), "Kuning": ("#e0ad33", "cloth"), "Muda": ("#e58ea0", "cloth"),
    "Putih": ("#efe7da", "cloth"), "Tas": ("#36507a", "cloth"),
})
X, Z0, Z1, H = 4.5, -4.0, 4.5, 3.1
JENDELA = [-2.4, 0.2, 2.8]


def anyam(u0, u1, y0, y1, at, inward, s=0.28):
    """Dinding anyaman bambu: petak bilah mendatar dan tegak berselang. at(u, y, d) -> titik."""
    nu, ny = max(1, round((u1 - u0) / s)), max(1, round((y1 - y0) / s))
    du, dy = (u1 - u0) / nu, (y1 - y0) / ny
    for i in range(nu):
        for j in range(ny):
            for k in range(3):
                t = (k + 0.5) / 3
                if (i + j) % 2:
                    c, w, h, m = at(u0 + (i + 0.5) * du, y0 + (j + t) * dy, 0.012), du * 1.04, dy / 3 - 0.008, "Weave0"
                else:
                    c, w, h, m = at(u0 + (i + t) * du, y0 + (j + 0.5) * dy, 0.006), du / 3 - 0.008, dy * 1.04, "Weave1"
                box(c, (0.014, h, w) if inward == "x" else (w, h, 0.014), m)


def selendang(x, y, z, m, rng, L=1.0):
    """Selendang tergantung di pasak, terlipat dua."""
    for off, l in ((0.0, L), (0.045, L * rng.uniform(0.72, 0.88))):
        rows = []
        for j in range(8):
            t = j / 7
            w = 0.035 + 0.1 * min(1, t * 2.2)
            rows.append([V3(x - 0.05 - off - 0.02 * math.sin(i * 1.9 + j * 0.3), y - l * t, z + w * (i / 8 * 2 - 1)) for i in range(9)])
        surf(rows, m, want=(-1, 0, 0))
        box((x - 0.05 - off, y - l + 0.02, z), (0.022, 0.05, 0.25), "Gold")


def kendang(c, ax, s, segs=26):
    u = ax.cross(Y).normalized()
    v = u.cross(ax)
    tlathe([(0.055 * s, -0.17 * s), (0.085 * s, -0.03 * s), (0.09 * s, 0.04 * s), (0.075 * s, 0.17 * s)], c, ax, "Door", segs=segs)
    for t, r in ((-0.17, 0.055), (0.17, 0.075)):
        d = -1 if t < 0 else 1
        tlathe([(0.0, 0.004 * s * d), ((r + 0.004) * s, 0.004 * s * d), ((r + 0.006) * s, -0.012 * s * d)], c + ax * t * s, ax, "Skin", segs=segs)
    for i in range(10):
        a0, a1 = i * math.tau / 10, (i + 0.5) * math.tau / 10
        for a, b in ((a0, a1), (a0 + math.tau / 10, a1)):
            p = c - ax * 0.15 * s + (u * math.cos(a) + v * math.sin(a)) * 0.067 * s
            q = c + ax * 0.15 * s + (u * math.cos(b) + v * math.sin(b)) * 0.086 * s
            m = (p + q) / 2
            rad = (m - c) - ax * (m - c).dot(ax)
            m = m + rad.normalized() * 0.013 * s
            tube3(p, m, 0.0035 * s, "Rope", segs=5)
            tube3(m, q, 0.0035 * s, "Rope", segs=5)


def ruang(rng):
    n = 36
    for i in range(n):
        x = -X + (i + 0.5) * 2 * X / n
        cut = rng.uniform(-2.2, 2.6)
        for a, b in ((Z0, cut), (cut, Z1)):
            box((x, -0.02, (a + b) / 2), (2 * X / n - 0.007, 0.04, b - a - 0.007), rng.choice(["Floor", "Floor", "FloorB", "FloorC"]))
    # Kiri: anyaman, tiga jendela lebar berkisi, plester di atasnya.
    left = lambda u, y, d: V3(-X + d, y, u)
    right = lambda u, y, d: V3(X - d, y, u)
    back = lambda u, y, d: V3(u, y, Z1 - d)
    anyam(Z0, Z1, 0.12, 0.95, left, "x")
    anyam(Z0, Z1, 0.12, 0.95, right, "x")
    anyam(-X, -0.95, 0.12, 0.95, back, "z")
    anyam(0.95, X, 0.12, 0.95, back, "z")
    for s in (-1, 1):
        box((s * (X + 0.03), 0.5, 0.25), (0.04, 1.0, 8.5), "Beam")
    box((-X - 0.02, 2.76, 0.25), (0.08, 0.72, 8.5), "Wall")
    box((X + 0.02, 2.03, 0.25), (0.08, 2.18, 8.5), "Wall")
    edges = [Z0] + [z + s * 0.95 for z in JENDELA for s in (-1, 1)] + [Z1]
    for a, b in zip(edges[::2], edges[1::2]):
        if b - a > 0.02:
            box((-X - 0.02, 1.68, (a + b) / 2), (0.08, 1.5, b - a), "Wall")
    for z in JENDELA:
        for y in (0.98, 2.4):
            box((-X + 0.02, y, z), (0.2, 0.09, 2.0), "Beam", bevel=0.012)
        for s in (-1, 1):
            box((-X + 0.02, 1.7, z + s * 0.95), (0.16, 1.5, 0.09), "Post", bevel=0.012)
        box((-X, 1.7, z), (0.07, 1.36, 0.06), "Post")
        box((-X, 2.0, z), (0.05, 0.04, 1.84), "Beam")
        for k in range(12):
            box((-X - 0.01, 1.22, z - 0.86 + k * 1.72 / 11), (0.025, 0.42, 0.025), "Post")
        box((-X, 1.44, z), (0.05, 0.04, 1.84), "Beam")
    for s in (-1, 1):
        for y, h in ((0.06, 0.13), (0.98, 0.07), (3.02, 0.16)):
            if s < 0 and y == 0.98:
                continue
            box((s * (X - 0.03), y, 0.25), (0.1, h, 8.5), "Beam", bevel=0.01)
    for z in (Z0 + 0.08, -1.1, 1.5, Z1 - 0.08):
        for s in (-1, 1):
            box((s * (X - 0.05), H / 2, z), (0.15, H, 0.15), "Post", bevel=0.018)
    # Belakang: pintu ganda di tengah.
    for s in (-1, 1):
        box((s * 2.725, 2.03, Z1 + 0.02), (3.55, 2.18, 0.08), "Wall")
        box((s * 2.725, 0.5, Z1 + 0.03), (3.55, 1.0, 0.04), "Beam")
        for y, h in ((0.06, 0.13), (0.98, 0.07)):
            box((s * 2.75, y, Z1 - 0.03), (3.5, h, 0.1), "Beam", bevel=0.01)
        box((s * 0.98, 1.2, Z1 - 0.04), (0.14, 2.4, 0.18), "Post", bevel=0.015)
        box((s * 0.46, 1.16, Z1), (0.9, 2.3, 0.07), "Door", bevel=0.01)
        for y in (0.5, 1.2, 1.9):
            box((s * 0.46, y, Z1 - 0.045), (0.82, 0.09, 0.03), "Beam", bevel=0.008)
        tlathe([(0.03, 0.0), (0.028, 0.03), (0.0, 0.036)], V3(s * 0.09, 1.15, Z1 - 0.05), V3(0, 0, -1), "Gold", segs=14)
    box((0, 2.76, Z1 + 0.02), (1.9, 0.72, 0.08), "Wall")
    box((0, 2.42, Z1 - 0.04), (2.2, 0.14, 0.2), "Beam", bevel=0.015)
    box((0, 3.02, Z1 - 0.03), (9, 0.16, 0.1), "Beam", bevel=0.01)
    # Langit-langit anyaman dan balok.
    m = 40
    for i in range(m):
        box((0, H + 0.08, Z0 + (i + 0.5) * 8.5 / m), (9, 0.02, 8.5 / m - 0.012), "Ceil")
    for x in (-3.0, -1.0, 1.0, 3.0):
        box((x, H + 0.02, 0.25), (0.1, 0.13, 8.5), "Post", bevel=0.01)
    for z in (-1.1, 1.5):
        box((0, H - 0.08, z), (9, 0.18, 0.16), "Beam", bevel=0.015)
    # Lampu gantung bambu (bohlamnya dari kode).
    for z in (-1.1, 1.5):
        tube3(V3(0, H - 0.1, z), V3(0, 2.62, z), 0.008, "Dark", segs=6)
        for k in range(16):
            a = math.tau * k / 16
            d = V3(math.cos(a), 0, math.sin(a))
            tube3(V3(0, 2.62, z) + d * 0.05, V3(0, 2.36, z) + d * 0.24, 0.009, "Weave0", segs=5)
        for y, r in ((2.62, 0.055), (2.5, 0.15), (2.36, 0.245)):
            tlathe([(r - 0.008, -0.008), (r + 0.008, 0), (r - 0.008, 0.008)], V3(0, y, z), Y, "Weave1", segs=28)
    # Kanan: selendang di pasak.
    box((X - 0.05, 1.86, -1.35), (0.05, 0.12, 4.3), "Shelf", bevel=0.01)
    for i, c in enumerate(["Merah", "Kuning", "Hijau", "Jingga", "Ungu", "Muda", "Biru", "Merah"]):
        z = -3.2 + i * 0.53
        tube3(V3(X - 0.06, 1.84, z), V3(X - 0.17, 1.88, z), 0.013, "Post", segs=8)
        selendang(X - 0.06, 1.87, z, c, rng, rng.uniform(0.86, 1.05))
    # Rak: mahkota kembang dan kotak.
    for y in (1.35, 1.8):
        box((X - 0.2, y, 2.75), (0.34, 0.035, 1.9), "Shelf", bevel=0.006)
        for z in (1.95, 3.55):
            beam(V3(X - 0.06, y - 0.2, z), V3(X - 0.3, y - 0.02, z), 0.03, 0.03, "Post")
    for i in range(4):
        p = V3(X - 0.2, 1.82, 2.05 + i * 0.46)
        tlathe([(0.055, 0), (0.05, 0.015), (0.014, 0.03), (0.012, 0.1), (0.06, 0.14), (0.075, 0.2), (0.05, 0.25), (0.0, 0.265)], p, Y, "Shelf", segs=18)
        for k in range(11):
            a = math.pi * (k + 0.5) / 11 + math.pi
            d = V3(math.cos(a) * 0 - math.sin(a) * -0.9, 0, math.cos(a))
            L = 0.06 + 0.07 * abs(math.sin(a))
            tube3(p + Y * 0.2 + d * 0.075, p + Y * (0.2 + L) + d * 0.09, 0.006, "Gold", segs=5)
            tlathe([(0.0, -0.014), (0.014, 0), (0.0, 0.014)], p + Y * (0.21 + L) + d * 0.09, Y, ("Merah", "Putih", "Kuning")[k % 3], segs=8)
        tlathe([(0.072, -0.014), (0.082, 0), (0.072, 0.014)], p + Y * 0.2, Y, "Gold", segs=22)
    for i, (c, w) in enumerate((("Shelf", 0.34), ("Merah", 0.28), ("Biru", 0.3), ("Shelf", 0.26))):
        box((X - 0.2, 1.37 + 0.08, 2.1 + i * 0.44), (0.24, 0.16, w), c, bevel=0.012)
    # Kendang besar dan dua kecil di sudut depan kanan.
    c = V3(3.25, 0.3, -2.75)
    ax = V3(0.9, 0.1, -0.42).normalized()
    kendang(c, ax, 2.0)
    for t in (-0.2, 0.2):
        p = c + ax * t
        w = ax.cross(Y).normalized()
        for s in (-1, 1):
            beam(V3(p.x, 0.02, p.z) + w * s * 0.2, V3(p.x, 0.2, p.z) - w * s * 0.08, 0.045, 0.045, "Post")
    kendang(V3(3.75, 0.17, -2.1), V3(0, 1, 0), 1.0)
    kendang(V3(2.65, 0.17, -3.3), V3(0, 1, 0), 1.0)
    box((2.75, 0.03, -2.15), (0.5, 0.06, 0.5), "Jingga", bevel=0.025)
    # Gong di gawangan, sudut belakang kanan.
    g = V3(3.35, 0, 3.85)
    for s in (-1, 1):
        box((g.x + s * 0.55, 0.68, g.z), (0.075, 1.3, 0.075), "Post", bevel=0.012)
        box((g.x + s * 0.55, 0.035, g.z), (0.12, 0.07, 0.5), "Beam", bevel=0.012)
    box((g.x, 1.35, g.z), (1.4, 0.1, 0.1), "Beam", bevel=0.02)
    for s in (-1, 1):
        tube3(V3(g.x + s * 0.17, 1.32, g.z), V3(g.x + s * 0.17, 1.08, g.z), 0.01, "Rope", segs=6)
    tlathe([(0.33, -0.07), (0.35, -0.07), (0.37, 0.0), (0.34, 0.03), (0.24, 0.045), (0.075, 0.06), (0.05, 0.095), (0.0, 0.1)], V3(g.x, 0.76, g.z - 0.02), V3(0, 0, -1), "Gold", segs=40)
    # Sepatu kecil berjajar dan satu tas sekolah.
    box((-2.7, 0.2, 4.22), (1.7, 0.03, 0.3), "Shelf", bevel=0.006)
    for x in (-3.5, -1.9):
        box((x, 0.1, 4.22), (0.04, 0.2, 0.3), "Shelf")
    for i, c in enumerate(["Merah", "Putih", "Biru", "Muda", "Dark"]):
        for s in (-1, 1):
            x = -3.32 + i * 0.31 + s * 0.05
            box((x, 0.25, 4.235), (0.066, 0.06, 0.12), c, bevel=0.018)
            box((x, 0.24, 4.145), (0.064, 0.038, 0.1), c, bevel=0.016)
            box((x, 0.222, 4.2), (0.068, 0.014, 0.2), "Putih", bevel=0.006)
    box((-1.35, 0.2, 4.2), (0.3, 0.38, 0.16), "Tas", bevel=0.05)
    box((-1.35, 0.15, 4.1), (0.22, 0.18, 0.06), "Tas", bevel=0.025)
    box((-1.35, 0.3, 4.115), (0.26, 0.02, 0.012), "Kuning")
    # Tikar gulung di sudut dan tanda selotip tempat berdiri.
    for i, c in enumerate(("Weave0", "Weave1", "Hijau")):
        tlathe([(0.0, 0.0), (0.075, 0.0), (0.075, 1.25), (0.0, 1.25)], V3(-4.2 + i * 0.17, 0.0, 4.2 - (i % 2) * 0.14), Y, c, segs=18)
    for x in (-2.4, -1.2, 0, 1.2, 2.4):
        for r in (-1, 1):
            tbox(V3(x, 0.002, -0.8 if x == 0 else -0.2), V3(1, 0, r).normalized(), Y, V3(-r, 0, 1).normalized(), (0.2, 0.003, 0.03), "Putih" if x else "Merah", 0)


def cermin(rng):
    z = Z0
    box((0, 2.86, z), (9, 0.54, 0.06), "Wall")
    box((0, 0.13, z), (9, 0.3, 0.06), "Beam")
    for s in (-1, 1):
        box((s * 4.08, 1.45, z), (0.86, 2.4, 0.06), "Wall")
        box((s * 3.66, 1.44, z + 0.05), (0.13, 2.5, 0.1), "Post", bevel=0.02)
        box((s * 3.59, 1.44, z + 0.08), (0.02, 2.32, 0.03), "Gold")
        box((s * 1.2, 1.44, z + 0.035), (0.035, 2.3, 0.03), "Post", bevel=0.006)
    for y in (0.27, 2.62):
        box((0, y, z + 0.05), (7.45, 0.13, 0.1), "Beam", bevel=0.02)
    for y in (0.345, 2.545):
        box((0, y, z + 0.08), (7.2, 0.02, 0.03), "Gold")
    box((0, 0.06, z + 0.06), (9, 0.13, 0.08), "Beam", bevel=0.01)
    box((0, 3.02, z + 0.06), (9, 0.16, 0.1), "Beam", bevel=0.01)


if __name__ == "__main__":
    build_bake_export([("RuangSanggar", ruang, 0.0, 0.0), ("CerminSanggar", cermin, 16.0, 0.0)], "sanggar", OUT, RES, SAMPLES, scene,
                      stats=bool(arg("--stats", "")), unit=1.3, ao_distance=0.7, ao_strength=0.8, normal=False)
