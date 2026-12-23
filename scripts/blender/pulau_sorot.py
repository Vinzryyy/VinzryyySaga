"""
Pulau Sorot (Bab II, 2019-2021): panggung konser luar ruang, umum saja; tidak
ada logo atau sosok siapa pun. Bingkai lokal: asal di kaki benda, +z = muka.
Letaknya: linimasa/sorotTata.js (ukuran panggung harus sama).

- PanggungKonser : lantai, rangka atap, layar (bidangnya di kode), pengeras suara
- Undakan        : tribun beton-kayu di bukit, bingkai pusat bukit, +z ke panggung
- MenaraLampu, Gapura, Gerai, Barikade
- StasiunKonser  : bingkai stasiun, tapak STATION_SPEC.sorot

  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/pulau_sorot.py -- \\
      [--out public/models] [--samples 64] [--stats 1]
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
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403
from stasiun_kit import V3, box, cyl, text_mesh, potted_plant  # noqa: E402

K.PAL.update({
    "Beton": ("#c4c1b9", "stone"), "BetonTua": ("#98968f", "stone"), "Papan": ("#2a2b2e", "plain"), "PapanB": ("#323438", "plain"),
    "Alu": ("#c3c8cb", "metal"), "Baja": ("#4b5055", "plain"), "Hitam": ("#1b1c1f", "plain"), "Kain": ("#17171b", "cloth"),
    "Terpal": ("#d9dcdd", "cloth"), "TerpalTua": ("#5b6066", "cloth"), "Kisi": ("#26282b", "plain"), "Kayu": ("#a3743f", "wood_h"),
    "Putih": ("#e9ebea", "plain"), "Merah": ("#a8303a", "plain"), "Peti": ("#2e3f55", "plain"), "Tangki": ("#dfe6e4", "plain"),
    "Karet": ("#141416", "plain"), "Kuning": ("#dda928", "plain"), "Ubin": ("#d9ad38", "stone"), "Trotoar": ("#b5b0a5", "stone"), "TrotoarB": ("#a29d92", "stone"),
    "Nyala": ("#ffdfb4", "plain"), "NyalaPutih": ("#e8f0ff", "plain"), "Huruf": ("#fff4dc", "plain"), "Merona": ("#ff86ab", "plain"),
    "KacaTua": ("#35505f", "plain"), "Jingga": ("#e0752e", "plain"), "Krem": ("#ead9b8", "plain"),
})
NYALA, JENDELA = {}, {}


def kaca(grup, c, ex, ez, w, h, m="Nyala"):
    NYALA.setdefault(grup, []).append((Vector(c), Vector(ex), Vector(ez), w, h, m))


def jendela(grup, c, ex, ez, w, h):
    JENDELA.setdefault(grup, []).append((Vector(c), Vector(ex), Vector(ez), w, h, "KacaTua"))


def tulis(grup, *a):
    NYALA.setdefault(grup, []).append(lambda: text_mesh(*a))


def panel(sumber, grup):
    def build(rng):
        for item in sumber[grup]:
            if callable(item):
                item()
                continue
            c, ex, ez, w, h, m = item
            up = Y if abs(ez.y) < 0.5 else Z
            poly([c - ex * w / 2 - up * h / 2, c + ex * w / 2 - up * h / 2, c + ex * w / 2 + up * h / 2, c - ex * w / 2 + up * h / 2], m, ez)
    return build


def pipa(a, b, r=0.009, m="Alu", segs=6):
    tube3(Vector(a), Vector(b), r, m, segs=segs)


def rangka(a, b, w=0.12, bay=0.17, m="Alu"):
    """Rangka kotak aluminium: empat pipa utama dan penyilang zigzag di tiap sisi."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    u = d.cross(Y if abs(d.y) < 0.9 else X).normalized()
    v = d.cross(u).normalized()
    s = [(u * i + v * j) * (w / 2) for i, j in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    for o in s:
        pipa(a + o, b + o, 0.011, m)
    n = max(1, round((b - a).length / bay))
    for k in range(n):
        p, q = a.lerp(b, k / n), a.lerp(b, (k + 1) / n)
        for j in range(4):
            o1, o2 = s[j], s[(j + 1) % 4]
            pipa(p + (o1 if k % 2 else o2), q + (o2 if k % 2 else o1), 0.0055, m, 4)
    for p in (a, b):
        for j in range(4):
            pipa(p + s[j], p + s[(j + 1) % 4], 0.008, m, 4)


def peti(c, size, m="Peti"):
    box(c, size, m, bevel=0.004)
    x, y, z = c
    w, h, d = (q / 2 for q in size)
    for sx in (-1, 1):
        for sz in (-1, 1):
            box((x + sx * w, y, z + sz * d), (0.016, h * 2 + 0.008, 0.016), "Alu", bevel=0.002)
    for sy in (-1, 1):
        for sz in (-1, 1):
            box((x, y + sy * h, z + sz * d), (w * 2, 0.012, 0.012), "Alu")
        for sx in (-1, 1):
            box((x + sx * w, y + sy * h, z), (0.012, 0.012, d * 2), "Alu")


def lampu_gerak(x, y, z, arah=1):
    """Lampu gerak bergantung: dudukan, garpu, kepala menunduk ke penonton. Titik lensa sama dengan LAMPU_GERAK."""
    box((x, y + 0.1, z), (0.09, 0.05, 0.075), "Hitam", bevel=0.006)
    for s in (-1, 1):
        box((x + s * 0.05, y + 0.035, z), (0.014, 0.1, 0.04), "Hitam", bevel=0.003)
    d = V3(0, -0.8, 0.6 * arah).normalized()
    c = V3(x, y + 0.01, z)
    cyl(c - d * 0.05, d, 0.038, 0.095, "Baja", segs=12, r1=0.043)
    cyl(c + d * 0.045, d, 0.034, 0.004, "Putih", segs=12)


def larik(x, z, s):
    """Pengeras suara gantung yang melengkung, tujuh kotak."""
    p = V3(x, 1.78, z)
    pipa((x, 2.12, z), (x, 1.83, z), 0.006, "Baja", 4)
    box((x, 1.82, z), (0.2, 0.02, 0.14), "Baja")
    a = -0.02
    for k in range(7):
        a += 0.035 + 0.012 * k
        dn, fw = V3(0, -math.cos(a), -math.sin(a)), V3(0, -math.sin(a), math.cos(a))
        m = p + dn * 0.045
        tbox(m, X, -dn, fw, (0.26, 0.084, 0.15), "Hitam", 0.005)
        tbox(m + fw * 0.077, X, -dn, fw, (0.236, 0.066, 0.006), "Kisi")
        tbox(m + fw * 0.081, X, -dn, fw, (0.05, 0.066, 0.004), "Baja")
        p = p + dn * 0.09


# =========================================================== panggung
W, D, F = 1.15, 0.65, 0.38


def panggung(rng):
    # kolong: perancah dan kain hitam berlipit
    for x in (-1.1, -0.55, 0, 0.55, 1.1):
        for z in (-0.6, 0, 0.6):
            pipa((x, -0.5, z), (x, F - 0.03, z), 0.012, "Alu", 6)
    n = 34
    for i in range(n):
        x = -W + 2 * W * (i + 0.5) / n
        box((x, F / 2 - 0.015, D - 0.012 + (0.006 if i % 2 else 0)), (2 * W / n + 0.002, F - 0.04, 0.02), "Kain")
    for s in (-1, 1):
        for i in range(18):
            z = -D + 2 * D * (i + 0.5) / 18
            box((s * (W - 0.012 + (0.006 if i % 2 else 0)), F / 2 - 0.015, z), (0.02, F - 0.04, 2 * D / 18 + 0.002), "Kain")
    # lantai: papan panggung 6 x 3, tepi aluminium
    for i in range(6):
        for j in range(3):
            box((-W + 2 * W * (i + 0.5) / 6, F - 0.017, -D + 2 * D * (j + 0.5) / 3), (2 * W / 6 - 0.004, 0.034, 2 * D / 3 - 0.004), "Papan" if (i + j) % 2 else "PapanB", bevel=0.002)
    for s in (-1, 1):
        box((0, F - 0.02, s * (D + 0.006)), (2 * W + 0.03, 0.045, 0.014), "Alu", bevel=0.003)
        box((s * (W + 0.006), F - 0.02, 0), (0.014, 0.045, 2 * D), "Alu", bevel=0.003)
    kaca("Panggung", V3(0, F - 0.055, D + 0.012), X, Z, 2 * W - 0.04, 0.018, "Merona")
    # lidah panggung ke arah penonton
    box((0, F / 2 - 0.01, D + 0.17), (0.74, F - 0.03, 0.33), "Kain")
    box((0, F - 0.017, D + 0.17), (0.78, 0.036, 0.35), "PapanB", bevel=0.003)
    for s in (-1, 1):
        kaca("Panggung", V3(s * 0.392, F - 0.03, D + 0.17), -Z * s, X * s, 0.34, 0.018, "Merona")
    kaca("Panggung", V3(0, F - 0.03, D + 0.348), X, Z, 0.77, 0.018, "Merona")
    # undakan tampil di belakang, garis cahaya di tiap bibirnya
    for k, (w, z, h) in enumerate(((1.7, -0.2, 0.08), (1.4, -0.32, 0.16))):
        box((0, F + h / 2, z - 0.1), (w, h, 0.2), "Papan", bevel=0.003)
        kaca("Panggung", V3(0, F + h - 0.014, z + 0.002), X, Z, w - 0.02, 0.014, "Nyala")
    # layar utama dan dua sayap: rangka saja, bidang gambarnya di kode
    for x, w, z in ((0, 1.62, -0.5), (-1.0, 0.27, -0.46), (1.0, 0.27, -0.46)):
        box((x, 1.1, z - 0.032), (w + 0.03, 0.89, 0.05), "Hitam", bevel=0.004)
        for sx in (-1, 1):
            pipa((x + sx * (w / 2 - 0.05), F, z - 0.075), (x + sx * (w / 2 - 0.05), 1.95, z - 0.075), 0.01, "Alu")
    box((0, 1.0, -0.62), (2.5, 1.2, 0.012), "Kain")
    # empat menara rangka dan atap
    T, ZT, H = 1.3, 0.62, 2.08
    for sx in (-1, 1):
        for sz in (-1, 1):
            rangka((sx * T, 0.04, sz * ZT), (sx * T, H, sz * ZT), 0.13)
            box((sx * T, 0.0, sz * ZT), (0.26, 0.05, 0.26), "Baja", bevel=0.004)
            pipa((sx * T, -0.5, sz * ZT), (sx * T, 0, sz * ZT), 0.04, "Alu", 8)
            box((sx * T, H + 0.03, sz * ZT), (0.2, 0.17, 0.2), "Baja", bevel=0.01)
        rangka((sx * T, H + 0.03, -ZT), (sx * T, H + 0.03, ZT), 0.13)
        rangka((sx * 0.45, H + 0.03, -ZT), (sx * 0.45, H + 0.03, ZT), 0.09)
        # palang tangki air pemberat di kaki menara depan
        box((sx * 1.3, 0.17, -0.25), (0.26, 0.26, 0.3), "Tangki", bevel=0.02)
        for y in (0.06, 0.13, 0.2, 0.27):
            for sz in (-1, 1):
                pipa((sx * 1.3 - 0.135, y, -0.25 + sz * 0.155), (sx * 1.3 + 0.135, y, -0.25 + sz * 0.155), 0.005, "Alu", 4)
    for z in (-ZT, ZT):
        rangka((-T, H + 0.03, z), (T, H + 0.03, z), 0.13)
    for z in (-0.42, 0.56):
        pipa((-1.24, 2.045, z), (1.24, 2.045, z), 0.014, "Alu")
        for i in range(7):
            lampu_gerak(-1.02 + 0.34 * i, 1.93, z)
    # atap terpal melengkung dengan gading
    seg, xs = 14, 1.52
    yy = lambda x: H + 0.13 + 0.3 * (1 - (x / xs) ** 2)
    for i in range(seg):
        a, b = -xs + 2 * xs * i / seg, -xs + 2 * xs * (i + 1) / seg
        d = V3(b - a, yy(b) - yy(a), 0)
        tbox(V3((a + b) / 2, (yy(a) + yy(b)) / 2, 0), d.normalized(), Z.cross(d.normalized()), Z, (d.length + 0.003, 0.014, 1.66), "Terpal")
        for z in (-0.8, 0, 0.8):
            pipa((a, yy(a) - 0.016, z), (b, yy(b) - 0.016, z), 0.01, "Alu", 5)
    for z in (-0.8, 0.8):
        for i in range(1, seg, 2):
            x = -xs + 2 * xs * i / seg
            pipa((x, H + 0.09, z * 0.78), (x, yy(x) - 0.02, z), 0.006, "Alu", 4)
    # papan nama di muka atap
    box((0, H + 0.2, 0.83), (1.5, 0.23, 0.03), "Hitam", bevel=0.006)
    tulis("Panggung", "PANGGUNG SOROT", V3(0, H + 0.2, 0.848), X, Y, Z, 0.135, 0.008, "Huruf")
    # pengeras suara: gantung di sayap, bas di bawahnya
    for s in (-1, 1):
        beam(V3(s * 1.2, 2.13, 0.72), V3(s * 1.56, 2.13, 0.72), 0.05, 0.05, "Alu")
        larik(s * 1.5, 0.76, s)
        for k in range(2):
            box((s * 1.5, 0.11 + 0.2 * k, 0.78), (0.3, 0.19, 0.28), "Hitam", bevel=0.006)
            box((s * 1.5, 0.11 + 0.2 * k, 0.922), (0.27, 0.16, 0.006), "Kisi")
    # monitor lantai, tangga samping, peti alat di belakang
    for x in (-0.8, -0.27, 0.27, 0.8):
        z0 = D - 0.09 if abs(x) > 0.5 else D + 0.28
        tbox(V3(x, F + 0.035, z0), X, V3(0, 0.82, -0.57), V3(0, -0.57, -0.82), (0.17, 0.09, 0.09), "Hitam", 0.004)
    for s in (-1, 1):
        for k in range(4):
            box((s * (W + 0.36 - 0.09 * k), 0.045 + 0.09 * k, -0.02), (0.09, 0.02, 0.3), "Alu", bevel=0.003)
        for z in (-0.17, 0.13):
            beam(V3(s * (W + 0.42), 0, z), V3(s * W, F, z), 0.014, 0.04, "Baja")
            pipa((s * (W + 0.4), 0.02, z), (s * (W + 0.4), 0.36, z), 0.008, "Alu")
            pipa((s * (W + 0.4), 0.36, z), (s * (W + 0.02), F + 0.32, z), 0.008, "Alu")
            pipa((s * (W + 0.02), F, z), (s * (W + 0.02), F + 0.32, z), 0.008, "Alu")


# =========================================================== undakan
HR, HH = 2.4, 0.85
BARIS, BUKA, LORONG = (1.05, 1.4, 1.75, 2.1), 0.95, 0.2


def tinggi(d):
    t = min(1, max(0, (d - HR * 0.35) / (HR - HR * 0.35)))
    return HH * (1 - t * t * (3 - 2 * t))


def undakan(rng):
    for d in BARIS:
        y, n = tinggi(d), max(3, round((BUKA - LORONG / d) * d / 0.3))
        for s in (-1, 1):
            a0, a1 = LORONG / d, BUKA
            for i in range(n):
                a = s * (a0 + (a1 - a0) * (i + 0.5) / n)
                o, t = V3(math.sin(a), 0, math.cos(a)), V3(math.cos(a), 0, -math.sin(a))
                w = (a1 - a0) / n
                tbox(o * d + Y * (y - 0.09), t, Y, o, (w * (d + 0.1) - 0.006, 0.28, 0.25), "Beton" if i % 3 else "BetonTua", 0.008)
                for k in range(3):
                    q = d - 0.075 + 0.07 * k
                    tbox(o * q + Y * (y + 0.061), t, Y, o, (w * q - 0.012, 0.022, 0.058), "Kayu", 0.004)
    # tangga tengah
    n = 15
    for k in range(n):
        d = 0.74 + (2.42 - 0.74) * (k + 0.5) / n
        box((0, tinggi(d) - 0.09, d), (2 * LORONG - 0.03, 0.24, 0.12), "Beton", bevel=0.005)
        if k % 2 == 0:
            box((0, tinggi(d) + 0.031, d + 0.045), (2 * LORONG - 0.06, 0.003, 0.014), "Ubin")
    # pelataran puncak
    cyl(V3(0, HH - 0.12, 0), Y, 0.74, 0.14, "Beton", segs=40)
    for r, m in ((0.62, "TrotoarB"), (0.4, "Trotoar"), (0.17, "BetonTua")):
        cyl(V3(0, HH + 0.0, 0), Y, r, 0.024 + (0.62 - r) * 0.008, m, segs=36)
    kaca("Undakan", V3(0, HH + 0.031, 0), X, Y, 0.02, 0.02)


# =========================================================== perlengkapan
def menara_lampu(rng):
    h, w = 1.55, 0.21
    for sx in (-1, 1):
        for sz in (-1, 1):
            pipa((sx * w, 0.02, sz * w), (sx * w, h + 0.5, sz * w), 0.012, "Alu")
            box((sx * w, 0.012, sz * w), (0.09, 0.024, 0.09), "Kayu", bevel=0.003)
    for k in range(4):
        y = 0.12 + k * (h - 0.12) / 3
        for s in (-1, 1):
            pipa((-w, y, s * w), (w, y, s * w), 0.009)
            pipa((s * w, y, -w), (s * w, y, w), 0.009)
        if k < 3:
            y2 = 0.12 + (k + 1) * (h - 0.12) / 3
            pipa((-w, y, -w), (w, y2, -w), 0.008)
            pipa((w if k % 2 else -w, y, -w), (w if k % 2 else -w, y2, w), 0.008)
    for i in range(4):
        box((0, h + 0.012, -w + 2 * w * (i + 0.5) / 4), (2 * w + 0.05, 0.022, 0.1), "Kayu", bevel=0.003)
    for k in range(11):                                   # tangga panjat
        pipa((-0.07, 0.1 + 0.13 * k, w + 0.025), (0.07, 0.1 + 0.13 * k, w + 0.025), 0.006, "Alu", 5)
    for s in (-1, 1):
        pipa((s * 0.07, 0.02, w + 0.025), (s * 0.07, h + 0.1, w + 0.025), 0.008)
        pipa((-w, h + 0.25, s * w), (w, h + 0.25, s * w), 0.008)
        pipa((s * w, h + 0.25, -w), (s * w, h + 0.25, w), 0.008)
    # atap terpal kecil
    for ex, ez in ((X, Z), (-X, -Z), (-Z, X), (Z, -X)):
        poly([ez * 0.27 - ex * 0.27 + Y * (h + 0.5), ez * 0.27 + ex * 0.27 + Y * (h + 0.5), Y * (h + 0.66)], "TerpalTua", ez + Y)
        poly([ez * 0.27 - ex * 0.27 + Y * (h + 0.5), ez * 0.27 + ex * 0.27 + Y * (h + 0.5), Y * (h + 0.65)], "TerpalTua", -ez - Y)
        c = ez * 0.27 + Y * (h + 0.47)
        tbox(c, ex, Y, ez, (0.55, 0.06, 0.006), "TerpalTua")
    # lampu sorot di tiang
    pipa((0, h + 0.02, 0.05), (0, h + 0.2, 0.05), 0.014, "Baja")
    d = V3(0, -0.3, 0.95).normalized()
    cyl(V3(0, h + 0.24, -0.06), d, 0.06, 0.24, "Hitam", segs=16, r1=0.072)
    # kotak sakelar di muka
    pipa((0, 0, w + 0.2), (0, 0.4, w + 0.2), 0.014, "Baja")
    box((0, 0.47, w + 0.2), (0.17, 0.2, 0.06), "Kuning", bevel=0.01)
    box((0, 0.44, w + 0.234), (0.05, 0.08, 0.02), "Hitam", bevel=0.004)
    pipa((0, 0.0, w + 0.18), (0, 0.02, 0.05), 0.012, "Karet")


def gapura(rng):
    for s in (-1, 1):
        rangka((s * 0.47, 0.03, 0), (s * 0.47, 1.18, 0), 0.11, 0.16)
        box((s * 0.47, 0.02, 0), (0.24, 0.04, 0.24), "Baja", bevel=0.004)
        box((s * 0.47, 0.09, 0), (0.17, 0.1, 0.17), "Beton", bevel=0.01)
    rangka((-0.53, 1.22, 0), (0.53, 1.22, 0), 0.11, 0.16)
    for s in (-1, 1):
        box((0, 1.24, s * 0.075), (0.88, 0.22, 0.018), "Hitam", bevel=0.006)
        tulis("Gapura", "JALAN 100 LAMPU", V3(0, 1.24, s * 0.087), X * s, Y, Z * s, 0.074, 0.006, "Huruf")
        kaca("Gapura", V3(0, 1.142, s * 0.087), X * s, Z * s, 0.84, 0.012, "Merona")


def gerai(rng):
    """Kios peti kemas: jendela saji, pelisir, papan menu, bangku."""
    box((0, 0.42, -0.02), (1.0, 0.66, 0.5), "Merah", bevel=0.012)
    for i in range(17):
        for z in (-0.275, ):
            box((-0.48 + 0.06 * i, 0.42, z), (0.026, 0.6, 0.014), "Merah")
    for s in (-1, 1):
        for i in range(7):
            box((s * 0.503, 0.42, -0.2 + 0.06 * i), (0.012, 0.6, 0.026), "Merah")
    box((0, 0.055, -0.02), (0.96, 0.08, 0.46), "Baja")
    box((0.08, 0.48, 0.226), (0.72, 0.36, 0.02), "Hitam", bevel=0.004)
    kaca("Gerai", V3(0.08, 0.48, 0.238), X, Z, 0.68, 0.32, "Nyala")
    for i, m in enumerate(("Merah", "Krem", "Jingga", "Putih", "Krem", "Merah")):
        cyl(V3(-0.18 + 0.1 * i, 0.33, 0.262), Y, 0.02, 0.07, m, segs=10)
    box((0.08, 0.31, 0.29), (0.8, 0.025, 0.14), "Kayu", bevel=0.005)
    for i in range(8):
        a = 0.36
        tbox(V3(-0.27 + 0.1 * i, 0.735, 0.36), X, V3(0, math.cos(a), -math.sin(a)), V3(0, math.sin(a), math.cos(a)), (0.1, 0.01, 0.3), "Terpal" if i % 2 else "Jingga")
    for x in (-0.3, 0.46):
        pipa((x, 0.68, 0.48), (x, 0.6, 0.24), 0.006, "Baja", 4)
    box((-0.4, 0.44, 0.232), (0.15, 0.36, 0.014), "Hitam", bevel=0.004)
    tulis("Gerai", "MINUM", V3(-0.4, 0.57, 0.241), X, Y, Z, 0.042, 0.003, "Huruf")
    for k in range(4):
        box((-0.4, 0.51 - 0.055 * k, 0.241), (0.1, 0.01, 0.003), "Krem")
    box((0, 0.79, -0.02), (0.6, 0.07, 0.12), "Kayu", bevel=0.005)
    tulis("Gerai", "SARI APRIKOT", V3(0, 0.79, 0.045), X, Y, Z, 0.052, 0.004, "Huruf")
    for x in (-0.12, 0.28):
        cyl(V3(x, 0, 0.52), Y, 0.014, 0.17, "Baja", segs=8)
        cyl(V3(x, 0.17, 0.52), Y, 0.06, 0.02, "Kayu", segs=18)
        cyl(V3(x, 0, 0.52), Y, 0.055, 0.01, "Baja", segs=16)
    potted_plant((0.62, 0, 0.2), rng, 0.8)


def barikade(rng):
    """Satu ruas pagar depan panggung, 0,5 lebar."""
    box((0, 0.2, 0), (0.48, 0.3, 0.008), "Alu", bevel=0.002)
    for i in range(9):
        box((-0.2 + 0.05 * i, 0.2, 0.006), (0.01, 0.28, 0.008), "Baja")
    pipa((-0.24, 0.37, 0), (0.24, 0.37, 0), 0.014)
    for s in (-1, 1):
        pipa((s * 0.24, 0.01, 0), (s * 0.24, 0.37, 0), 0.011)
        pipa((s * 0.2, 0.33, -0.01), (s * 0.2, 0.02, -0.2), 0.01)
    box((0, 0.01, -0.09), (0.48, 0.016, 0.24), "Alu", bevel=0.003)


# =========================================================== stasiun
def stasiun(rng):
    """Stasiun baja putih: tapak sama dengan StasiunSorot lama."""
    x0, x1, z0, z1, F = -1.9, 1.9, -0.35, 0.55, 0.18
    box((0, F / 2 - 0.01, (z0 + z1) / 2), (x1 - x0 - 0.03, F - 0.03, z1 - z0 - 0.03), "BetonTua")
    n = 19
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        for j in range(4):
            box((x, F - 0.015, z0 + 0.68 * (j + 0.5) / 4), (0.196, 0.03, 0.166), "Trotoar" if (i + j) % 2 else "TrotoarB", bevel=0.003)
        box((x, F - 0.013, 0.385), (0.196, 0.032, 0.1), "Ubin", bevel=0.003)
        for a in (-0.06, 0, 0.06):
            for b in (-0.025, 0.025):
                cyl(V3(x + a, F + 0.002, 0.385 + b), Y, 0.012, 0.005, "Ubin", segs=8)
        box((x, F - 0.015, 0.495), (0.196, 0.034, 0.11), "Beton", bevel=0.004)
    # bangunan: lorong tengah terbuka dari peron ke pintu belakang
    b0, b1, H = -1.5, -0.35, 1.0
    box((0, F / 2 - 0.01, (b0 + b1) / 2), (2.1, F, b1 - b0), "BetonTua")
    for i in range(11):
        for j in range(6):
            box((-0.955 + 0.191 * i, F - 0.004, b0 + 0.1 + 0.19 * j), (0.186, 0.016, 0.186), "TrotoarB" if (i + j) % 2 else "Trotoar", bevel=0.002)
    for k, hh in enumerate((0.12, 0.06)):
        box((0, hh / 2, b0 - 0.04 - 0.05 * k), (0.62 + 0.1 * k, hh, 0.1), "Beton", bevel=0.004)
    for s in (-1, 1):
        # dua kotak di kiri kanan: loket dan ruang tunggu, dinding kaca
        cx = s * 0.8
        for x in (s * 0.55, s * 1.04):
            for z in (b0 + 0.03, b1 - 0.03, (b0 + b1) / 2):
                box((x, F + H / 2, z), (0.05, H, 0.05), "Putih", bevel=0.004)
        for y in (F + 0.05, F + 0.32, F + 0.86):
            for z in (b0 + 0.03, b1 - 0.03):
                box((cx, y, z), (0.5, 0.03, 0.036), "Baja")
            for x in (s * 0.55, s * 1.04):
                box((x, y, (b0 + b1) / 2), (0.036, 0.03, b1 - b0 - 0.06), "Baja")
        box((cx, F + 0.17, b0 + 0.03), (0.46, 0.27, 0.025), "Beton")
        box((s * 1.04, F + 0.17, (b0 + b1) / 2), (0.025, 0.27, b1 - b0 - 0.1), "Beton")
        for z, ez in ((b0 + 0.015, -Z), (b1 - 0.012, Z)):
            jendela("Stasiun", V3(cx, F + 0.59, z), X * ez.z, ez, 0.44, 0.5)
        for z in (b0 + 0.31, b1 - 0.31):
            jendela("Stasiun", V3(s * 1.056, F + 0.59, z), -Z * s, X * s, 0.48, 0.5)
            jendela("Stasiun", V3(s * 0.532, F + 0.59, z), Z * s, -X * s, 0.48, 0.5)
        box((s * 0.55, F + 0.17, (b0 + b1) / 2), (0.025, 0.27, b1 - b0 - 0.1), "Beton")
    # palang tiket
    for x in (-0.47, 0.47):
        box((x, F + 0.13, -0.46), (0.05, 0.27, 0.2), "Alu", bevel=0.012)
        kaca("Stasiun", V3(x, F + 0.272, -0.46), X, Y, 0.03, 0.1, "NyalaPutih")
    # atap: satu lembar melengkung menaungi bangunan dan peron
    pr = [(-1.62, 1.2), (-1.2, 1.3), (-0.7, 1.4), (-0.2, 1.44), (0.25, 1.4), (0.56, 1.3)]
    for (a, ya), (b, yb) in zip(pr, pr[1:]):
        d = V3(0, yb - ya, b - a)
        tbox(V3(0, (ya + yb) / 2 + 0.03, (a + b) / 2), X, d.normalized().cross(X), d.normalized(), (3.5, 0.035, d.length + 0.006), "Terpal")
        for x in (-1.6, -0.8, 0, 0.8, 1.6):
            beam(V3(x, ya, a), V3(x, yb, b), 0.03, 0.045, "Putih")
    for x in (-1.6, 1.6):
        pipa((x, F, -0.22), (x, 0.95, -0.22), 0.03, "Putih", 10)
        pipa((x, 0.95, -0.22), (x, 1.4, 0.25), 0.02, "Putih", 8)
        pipa((x, 0.95, -0.22), (x, 1.36, -0.75), 0.02, "Putih", 8)
    for x in (-1.2, 0, 1.2):
        box((x, 1.34, 0.12), (0.7, 0.02, 0.06), "Alu")
        kaca("Stasiun", V3(x, 1.328, 0.12), X, -Y, 0.66, 0.04, "NyalaPutih")
    kaca("Stasiun", V3(0, 1.36, -0.9), X, -Y, 1.8, 0.05, "Nyala")
    # papan nama dan jadwal
    for x in (-1.36, 1.36):
        box((x, 0.72, 0.14), (0.62, 0.22, 0.03), "Merah", bevel=0.008)
        text_mesh("SOROT", V3(x, 0.748, 0.156), X, Y, Z, 0.11, 0.004, "Huruf")
        text_mesh("TUNAS       LANGIT BIRU", V3(x, 0.65, 0.156), X, Y, Z, 0.03, 0.003, "Huruf")
        for sx in (-1, 1):
            box((x + sx * 0.24, 0.4, 0.14), (0.025, 0.46, 0.025), "Baja")
    box((0, 1.03, -0.33), (0.86, 0.17, 0.04), "Hitam", bevel=0.006)
    tulis("Stasiun", "PANGGUNG SOROT  LEWAT SINI", V3(0, 1.03, -0.308), X, Y, Z, 0.042, 0.003, "Merona")
    box((0, 1.12, b0 - 0.05), (0.9, 0.2, 0.03), "Hitam", bevel=0.006)
    tulis("Stasiun", "STASIUN SOROT", V3(0, 1.12, b0 - 0.067), -X, Y, -Z, 0.09, 0.005, "Huruf")


PROPS = [
    ("PanggungKonser", panggung, 0.0, 0.0), ("KacaPanggung", panel(NYALA, "Panggung"), 0.0, 6.0),
    ("Undakan", undakan, 7.0, 0.0),
    ("MenaraLampu", menara_lampu, 12.0, 0.0),
    ("Gapura", gapura, 16.5, 0.0), ("KacaGapura", panel(NYALA, "Gapura"), 16.5, 6.0),
    ("Gerai", gerai, 19.0, 0.0), ("KacaGerai", panel(NYALA, "Gerai"), 19.0, 6.0), ("Barikade", barikade, 21.5, 0.0),
    ("StasiunKonser", stasiun, 25.0, 0.0), ("KacaStasiun", panel(NYALA, "Stasiun"), 25.0, 6.0), ("JendelaStasiun", panel(JENDELA, "Stasiun"), 25.0, 12.0),
]
build_bake_export(PROPS, "pulau-sorot-konser", OUT, int(arg("--res", 4096)), int(arg("--samples", 96)), scene, stats=bool(arg("--stats", "")), unit=1.0,
                  ao_distance=0.4, ao_strength=0.8, normal_res=int(arg("--nres", 2048)), rng=random.Random(20))
