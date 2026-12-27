"""
Pulau Bandung (Kepulauan Kereta Kenangan): kota asal Eli, suasana umum saja.
Tidak ada tempat pribadi atau keluarga; nama toko karangan; Eli tidak digambar.

Bingkai lokal tiap potongan: asal di kaki benda, y 0 = tanah, +z menghadap
kota Armeniaca. Bingkai pulau (Tanah): +z menjauhi kota, +x ke timur.

Grup (public/models/pulau-bandung-<grup>.glb / .webp / -n.webp):
- toko : empat toko art deco (TokoBuku berpojok bulat + menara jam, KopiPagi,
         PiringanHitam, KainBenang) dan jalan batu andesit. `Kaca*` = kaca dan
         dinding etalase yang menyala saat malam (bahan sendiri di kode).
- isi  : Angkot, Gerobak batagor, Paviliun (atap ijuk julang ngapak),
         Angklung0..7 (asal di palang, bisa digoyang), Saung, Jembatan bambu,
         Dek kawah, Papan foto, LampuJalan, MejaKopi, Bangku, Pot.
- stasiun: StasiunBandung (bingkai stasiun: +z ke rel), PapanSalam, PanggungTari
         (panggung tari kecil; tengahnya kosong untuk dua selendang di kode).
- timur: tiga perahu pasar apung, perahu kosong, kios bunga, papan danau, bebek.
- alam : Pinus, pohon bunga, semak teh, bunga, batu.
- tanah: tanah pulau + gunung, warna per verteks.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/pulau_bandung.py -- \\
      --group toko|isi|stasiun|alam|tanah [--out public/models] [--res N] [--samples 96] [--stats 1]
"""
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene, export_glb, srgb_to_lin  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
SAMPLES = int(arg("--samples", 96))
GROUP = arg("--group", "toko")
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403
from stasiun_kit import V3, box, cyl, text_mesh, potted_plant  # noqa: E402

K.PAL.update({
    "Kulit": ("#d8b08a", "plain"), "Aspal": ("#454648", "stone"), "CatJalan": ("#d9d6cb", "plain"), "KerbPutih": ("#d8d4c8", "stone"), "KerbHitam": ("#343436", "stone"),
    "Putih": ("#f3eee1", "plaster"), "Batu": ("#cdc2aa", "stone"), "BatuTua": ("#a2977f", "stone"),
    "Sirap0": ("#574a40", "roof"), "Sirap1": ("#4a3f37", "roof"), "Sirap2": ("#63554a", "roof"),
    "Kanvas": ("#efe6d2", "plain"), "BiruJalan": ("#1f5b96", "paint"), "Gundul": ("#5a4c42", "bark"), "GundulMuda": ("#8d8175", "bark"),
    "Cream": ("#ecdfc2", "plaster"), "Sand": ("#dcc59c", "plaster"), "Mint": ("#cfdccb", "plaster"),
    "Blush": ("#ead0c2", "plaster"), "Terra": ("#a24e38", "paint"), "Pine": ("#3a665a", "paint"),
    "Navy": ("#34587a", "paint"), "Plum": ("#84465a", "paint"), "Steel": ("#2c3532", "steel"),
    "RoofGrey": ("#8d877b", "stone"), "Stripe": ("#f0e4c8", "cloth"), "AwnTerra": ("#b4543a", "cloth"),
    "AwnPine": ("#3f7263", "cloth"), "AwnNavy": ("#3a6289", "cloth"), "AwnPlum": ("#93506a", "cloth"),
    "Glow": ("#ffd99a", "plain"), "TileFloor": ("#b98a62", "stone"), "SignCream": ("#f7ead0", "plain"),
    "Face": ("#f6eedb", "plain"), "RoofTile": ("#9a4a34", "roof"), "RoofTile2": ("#87402d", "roof"),
    "BookA": ("#9b3b30", "plain"), "BookB": ("#2f5a72", "plain"), "BookC": ("#d1a13c", "plain"),
    "BookD": ("#4f7350", "plain"), "BookE": ("#e8dcc0", "plain"), "Vinyl": ("#191919", "plain"),
    "ClothA": ("#c65b78", "cloth"), "ClothB": ("#e2b04e", "cloth"), "ClothC": ("#5b86a8", "cloth"),
    "ClothD": ("#7b9a63", "cloth"), "ClothE": ("#8b5fa0", "cloth"), "Shelf": ("#6a4630", "wood_h"),
    "Sett0": ("#6f6c68", "stone"), "Sett1": ("#7d7974", "stone"), "Sett2": ("#5f5c59", "stone"),
    "Walk0": ("#b9ab92", "stone"), "Walk1": ("#a99a80", "stone"), "Kerb": ("#928a7c", "stone"),
    "AngGreen": ("#2f8a55", "plain"), "AngDark": ("#1f5f3b", "plain"), "AngYellow": ("#eac54a", "plain"),
    "AngBiru": ("#2f6f9f", "plain"), "AngBiruTua": ("#1f4a6c", "plain"),
    "AutoGlass": ("#9fc0c4", "plain"), "Tyre": ("#1d1c1b", "plain"), "Chrome": ("#b9bcb8", "metal"),
    "Lamp": ("#fff0cc", "plain"), "TailRed": ("#b0322a", "plain"), "Seat": ("#5a4a42", "cloth"),
    "CartRed": ("#bf5230", "paint"), "CartCream": ("#f0e3c4", "paint"), "CartGlass": ("#d3e2dc", "plain"),
    "Tin": ("#a8a59b", "steel"), "Batagor": ("#d39a4c", "plain"), "Sauce": ("#7a3a1e", "plain"),
    "Bucket": ("#3a6ea8", "plain"), "BamLight": ("#cda95c", "bark"), "BamDark": ("#a98440", "bark"),
    "BamNode": ("#8c6a30", "plain"), "BamSlat": ("#c39e56", "wood_h"), "BamSlatV": ("#c39e56", "wood_y"),
    "Ijuk0": ("#3f342a", "bark"), "Ijuk1": ("#4b3e31", "bark"), "Thatch0": ("#9d8450", "bark"),
    "Thatch1": ("#8a7343", "bark"), "Weave0": ("#c9a868", "wood_h"), "Weave1": ("#b08c4e", "wood_v"),
    "PostW": ("#6a452b", "wood_v"), "PostWH": ("#6a452b", "wood_h"), "FloorW": ("#94683f", "wood_h"),
    "DrumBody": ("#8d4427", "wood_v"), "DrumSkin": ("#e8d8b6", "plain"), "RopeB": ("#c9b184", "cloth"),
    "Cushion": ("#a83e36", "cloth"), "Cup": ("#efe7d6", "plain"), "Teapot": ("#4a3a2e", "plain"),
    "Stone0": ("#8b8478", "stone"), "Stone1": ("#a09889", "stone"), "Stone2": ("#726b60", "stone"),
    "Umbrella": ("#3f7263", "cloth"), "PoolTile": ("#d3c6ac", "stone"), "BoardW": ("#5b3a26", "wood_h"),
    "Photo": ("#e9dfcb", "plain"), "Bark": ("#5d4433", "bark"), "BarkGrey": ("#6e5a4b", "bark"),
    "Needle0": ("#2d5a41", "plain"), "Needle1": ("#38694a", "plain"), "Needle2": ("#467a54", "plain"),
    "Ungu0": ("#a873c4", "plain"), "Ungu1": ("#c294d8", "plain"), "Ungu2": ("#8b58ab", "plain"),
    "Pink0": ("#ec9cb6", "plain"), "Pink1": ("#f7c3d2", "plain"), "Pink2": ("#d87a9a", "plain"),
    "Tea0": ("#3c7d34", "plain"), "Tea1": ("#57984a", "plain"), "Tea2": ("#7db55a", "plain"),
    "Stem": ("#4f8a3c", "plain"), "PetalR": ("#e4506f", "plain"), "PetalY": ("#f4c544", "plain"),
    "PetalW": ("#fbf6ee", "plain"), "PetalV": ("#a87be0", "plain"), "Eye": ("#f0b43c", "plain"),
})
VX = X


def ring(c, r, y0, y1, m, d=0.03, segs=32):
    """Band round a cylinder."""
    tlathe([(r - 0.02, y0), (r + d, y0), (r + d, y1), (r - 0.02, y1)], V3(c[0], 0, c[1]), Y, m, segs=segs, smooth=False)


# =========================================================== toko
HD, PF, G1, HT = 0.52, 0.06, 1.08, 2.06      # half depth, plinth, first floor, roof
DIALS = {}                                  # shop → glowing clock faces (centre, normal)
PANES = {}                                  # shop → glow panes (centre, ex, ez, w, h)


def pane(shop, c, ex, ez, w, h):
    PANES.setdefault(shop, []).append((Vector(c), Vector(ex), Vector(ez), w, h))


def kaca(shop):
    def build(rng):
        for c, ex, ez, w, h in PANES[shop]:
            poly([c - ex * w / 2 - Y * h / 2, c + ex * w / 2 - Y * h / 2, c + ex * w / 2 + Y * h / 2,
                  c - ex * w / 2 + Y * h / 2], "Glow", ez)
        for c, n in DIALS.get(shop, []):
            cyl(c, n, 0.134, 0.0015, "Glow", segs=32)
    return build


def goods(kind, x0, x1, y, zb, zf, rng):
    """Window display between x0..x1 on the platform at y, from zb (back) to zf (front)."""
    W = x1 - x0
    if kind == "buku":
        for lv in range(2):
            yy = y + 0.24 * lv
            if lv:
                box(((x0 + x1) / 2, yy - 0.008, zb + 0.06), (W - 0.02, 0.014, 0.1), "Shelf")
            x = x0 + 0.03
            while x < x1 - 0.04:
                if rng.random() < 0.14:
                    x += 0.045
                    continue
                t, h = rng.uniform(0.014, 0.028), rng.uniform(0.12, 0.18)
                box((x + t / 2, yy + h / 2, zb + 0.06), (t, h, 0.08), rng.choice(["BookA", "BookB", "BookC", "BookD", "BookE"]),
                    bevel=0.002)
                x += t + 0.002
        for k in range(2):
            c = V3(x0 + W * (0.3 + 0.4 * k), y + 0.075, zf - 0.07)
            n = V3(0, 0.35, 1).normalized()
            up = n.cross(X) * -1
            tbox(c, X, up if up.y > 0 else -up, n, (0.12, 0.15, 0.012), ["BookA", "BookB"][k], 0.002)
    elif kind == "kopi":
        box(((x0 + x1) / 2, y + 0.13, zb + 0.09), (W - 0.06, 0.26, 0.12), "Shelf", bevel=0.004)
        box(((x0 + x1) / 2, y + 0.267, zb + 0.09), (W - 0.02, 0.016, 0.15), "Stone1", bevel=0.003)
        tlathe([(0.05, 0), (0.05, 0.05), (0.03, 0.06), (0.04, 0.13), (0.02, 0.15), (0.001, 0.16)],
               V3(x0 + W * 0.25, y + 0.275, zb + 0.09), Y, "Brass", segs=14)
        for k in range(4):
            tlathe([(0.001, 0), (0.015, 0), (0.022, 0.032), (0.018, 0.032), (0.001, 0.02)],
                   V3(x0 + W * (0.45 + 0.13 * k), y + 0.275, zb + 0.1 + 0.02 * (k % 2)), Y, "Cup", segs=10)
        for k in range(3):
            jx = x0 + W * (0.2 + 0.3 * k)
            tlathe([(0.001, 0), (0.035, 0), (0.038, 0.08), (0.026, 0.1), (0.001, 0.1)], V3(jx, y, zf - 0.06), Y,
                   ["Sauce", "BamDark", "Sauce"][k], segs=12)
            cyl(V3(jx, y + 0.1, zf - 0.06), Y, 0.027, 0.015, "Shelf", segs=12)
    elif kind == "vinil":
        for k in range(3):
            c = V3(x0 + W * (0.2 + 0.3 * k), y + 0.34, zb + 0.03)
            cyl(c, Z, 0.1, 0.008, "Vinyl", segs=26)
            cyl(c + Z * 0.008, Z, 0.036, 0.003, ["BookA", "BookC", "BookB"][k], segs=16)
        x = x0 + 0.05
        while x < x1 - 0.05:
            tbox(V3(x, y + 0.1, zb + 0.13), V3(1, 0.12, 0).normalized(), V3(-0.12, 1, 0).normalized(), Z, (0.006, 0.17, 0.17),
                 rng.choice(["BookA", "BookB", "BookC", "BookD", "BookE", "ClothE"]))
            x += 0.016
        box((x0 + W * 0.5, y + 0.02, zf - 0.06), (0.17, 0.04, 0.12), "Shelf", bevel=0.004)
        cyl(V3(x0 + W * 0.47, y + 0.04, zf - 0.06), Y, 0.05, 0.006, "Vinyl", segs=20)
    else:
        for k in range(int(W / 0.075)):
            xx = x0 + 0.05 + k * 0.075
            m = ["ClothA", "ClothB", "ClothC", "ClothD", "ClothE"][k % 5]
            cyl(V3(xx, y, zb + 0.06), Y, 0.027, rng.uniform(0.3, 0.42), m, segs=12)
        for k in range(3):
            for j in range(3 - k % 2):
                box((x0 + W * (0.22 + 0.29 * k), y + 0.018 + j * 0.034, zf - 0.07), (0.13, 0.03, 0.09),
                    ["ClothC", "ClothA", "ClothB", "ClothE", "ClothD"][(k * 2 + j) % 5], bevel=0.006)


def awning(x0, x1, z0, y0, drop, out, col, rng):
    n = max(3, round((x1 - x0) / 0.095))
    w = (x1 - x0) / n
    for i in range(n):
        m = col if i % 2 == 0 else "Stripe"
        a, b = x0 + i * w, x0 + (i + 1) * w
        rows = []
        for j in range(5):
            t = j / 4
            rows.append((y0 - drop * (t ** 0.85), z0 + out * t))
        for j in range(4):
            (ya, za), (yb, zb) = rows[j], rows[j + 1]
            p = [V3(a, ya, za), V3(b, ya, za), V3(b, yb, zb), V3(a, yb, zb)]
            poly(p, m, V3(0, 1, 0.5))
            poly([q - V3(0, 0.005, 0.002) for q in p], m, V3(0, -1, -0.5))
        ye, ze = rows[-1]
        arc = [V3(a + w * (1 - math.cos(math.pi * k / 6)) / 2, ye - 0.028 - 0.03 * math.sin(math.pi * k / 6), ze) for k in range(7)]
        pts = [V3(b, ye, ze), V3(a, ye, ze)] + arc
        poly(pts, m, Z)
        poly([q - Z * 0.004 for q in pts], m, -Z)
    for x in (x0 + 0.03, x1 - 0.03):
        tube3(V3(x, y0 - drop - 0.12, z0), V3(x, y0 - drop, z0 + out * 0.96), 0.006, "Steel", segs=6)
    tube3(V3(x0, y0 - drop - 0.002, z0 + out - 0.006), V3(x1, y0 - drop - 0.002, z0 + out - 0.006), 0.006, "Steel", segs=6)


def toko(shop, w, wallm, acc, awn, name, kind, rs=0, tower=False, size=0.13):
    def build(rng):
        x0, x1 = -w / 2, w / 2
        F = Fr((0, 0, HD), X, Y, Z)
        cx = rs * w / 2
        # plinth, ground core behind the display recess, first floor
        box((0, PF / 2 - 0.05, 0), (w + 0.05, PF + 0.1, 2 * HD + 0.05), "Stone2", bevel=0.01)
        rec = 0.3
        box((0, (PF + G1) / 2, -rec / 2), (w, G1 - PF, 2 * HD - rec), wallm)
        box((0, (G1 + HT) / 2, 0), (w, HT - G1, 2 * HD), wallm)
        box((0, 1.02, HD - rec / 2), (w, 0.12, rec), wallm)
        # bays
        dw = 0.4
        order = [("door", dw), ("show", w - dw)] if rs >= 0 else [("show", w - dw), ("door", dw)]
        x = x0
        for typ, bw in order:
            a, b = x, x + bw
            x = b
            for e in (a, b):
                if (rs > 0 and abs(e - x1) < 1e-6) or (rs < 0 and abs(e - x0) < 1e-6):
                    continue
                ex = min(max(e, x0 + 0.045), x1 - 0.045)
                box((ex, (PF + 0.96) / 2, HD - rec / 2), (0.09, 0.96 - PF, rec), wallm, bevel=0.004)
                box((ex, 0.5, HD + 0.006), (0.034, 0.86, 0.018), acc, bevel=0.004)
            a2, b2 = a + 0.05, b - 0.05
            if typ == "door":
                xc = (a2 + b2) / 2
                box((xc, PF + 0.002, HD - rec / 2), (b2 - a2, 0.01, rec), "TileFloor")
                zd = HD - 0.2
                for s in (-1, 1):
                    box((xc + s * 0.125, 0.51, zd), (0.05, 0.9, 0.03), acc, bevel=0.003)
                for yy, hh in ((0.13, 0.14), (0.93, 0.06), (0.5, 0.03)):
                    box((xc, yy, zd), (0.21, hh, 0.028), acc, bevel=0.003)
                pane(shop, (xc, 0.55, zd + 0.004), X, Z, 0.2, 0.72)
                tube3(V3(xc + 0.1, 0.42, zd + 0.035), V3(xc + 0.1, 0.62, zd + 0.035), 0.007, "Brass", segs=8)
                for yy in (0.43, 0.61):
                    tube3(V3(xc + 0.1, yy, zd + 0.01), V3(xc + 0.1, yy, zd + 0.035), 0.005, "Brass", segs=6)
                box((xc, 0.7, zd + 0.02), (0.09, 0.05, 0.004), "SignCream", bevel=0.001)
                box((xc, 0.03, HD + 0.09), (0.36, 0.05, 0.16), "Stone1", bevel=0.01)
            else:
                yb = 0.25
                box(((a2 + b2) / 2, (PF + yb) / 2, HD - rec / 2), (b2 - a2 + 0.02, yb - PF, rec - 0.01), wallm)
                nt = int((b2 - a2) / 0.07)
                for i in range(nt):
                    for j in range(2):
                        box((a2 + (b2 - a2) * (i + 0.5) / nt, PF + 0.05 + j * 0.085, HD), ((b2 - a2) / nt - 0.006, 0.078, 0.012),
                            acc if (i + j) % 2 else "Stripe", bevel=0.002)
                box(((a2 + b2) / 2, yb + 0.006, HD - rec / 2), (b2 - a2, 0.012, rec), "Shelf")
                goods(kind, a2 + 0.02, b2 - 0.02, yb + 0.012, HD - rec + 0.012, HD - 0.03, rng)
                pane(shop, ((a2 + b2) / 2, 0.6, HD - rec + 0.006), X, Z, b2 - a2, 0.7)
                n = max(2, round((b2 - a2) / 0.34))
                for i in range(n + 1):
                    box((a2 + (b2 - a2) * i / n, 0.6, HD - 0.015), (0.02, 0.7, 0.026), "Steel", bevel=0.002)
                for yy in (0.27, 0.8, 0.95):
                    box(((a2 + b2) / 2, yy, HD - 0.015), (b2 - a2, 0.018, 0.026), "Steel", bevel=0.002)
        awning(x0 + 0.03, x1 - 0.03, HD + 0.02, 1.0, 0.15, 0.34, awn, rng)
        # name board
        box((0, 1.12, HD + 0.016), (w * 0.9, 0.17, 0.032), acc, bevel=0.006)
        for yy in (1.045, 1.195):
            box((0, yy, HD + 0.03), (w * 0.9, 0.01, 0.012), "Brass")
        text_mesh(name, V3(0, 1.12, HD + 0.032), X, Y, Z, size, 0.012, "SignCream")
        for s in (-0.3, 0.3):
            polytube([V3(s * w, 1.23, HD), V3(s * w, 1.29, HD + 0.07), V3(s * w, 1.27, HD + 0.13)], 0.005, "Steel")
            tlathe([(0.012, 0.0), (0.03, -0.03), (0.026, -0.03), (0.008, -0.004)], V3(s * w, 1.27, HD + 0.13), Y, "Steel", segs=12)
        # first floor windows
        nw = 3 if w > 1.3 else 2
        for i in range(nw):
            xc = x0 + w * (i + 0.5) / nw
            window(F.sub(xc, 1.6, 0), 0.27, 0.36, rng, cols=2, rows=3, frame="Steel", sill="Stone1",
                   flowers=[["PetalR", "PetalW"], ["PetalY", "PetalR"], ["PetalV", "PetalW"]][i % 3])
            pane(shop, (xc, 1.6, HD + 0.003), X, Z, 0.27, 0.36)
            box((xc, 1.835, HD + 0.055), (0.38, 0.024, 0.11), acc, bevel=0.008)
        for s in (x0 + 0.03, x1 - 0.03):
            box((s, (1.24 + HT) / 2, HD + 0.008), (0.04, HT - 1.24, 0.02), acc, bevel=0.004)
        # speed lines, cornice, parapet, stepped crest with fins
        for yy in (1.9, 1.94, 1.98):
            box((0, yy, HD + 0.006), (w, 0.014, 0.016), acc)
        for (c, sz) in (((0, HT + 0.03, HD - 0.01), (w + 0.05, 0.06, 0.1)), ((0, HT + 0.03, -HD + 0.01), (w + 0.05, 0.06, 0.1)),
                        ((x0 + 0.02, HT + 0.03, 0), (0.09, 0.06, 2 * HD)), ((x1 - 0.02, HT + 0.03, 0), (0.09, 0.06, 2 * HD))):
            if rs and abs(c[0] - cx) < 0.05 and c[0] != 0:
                continue
            box(c, sz, acc, bevel=0.01)
        box((0, HT + 0.012, 0), (w - 0.08, 0.02, 2 * HD - 0.1), "RoofGrey")
        for k, (ww, hh) in enumerate(((0.66, 0.1), (0.44, 0.19), (0.24, 0.27))):
            box((0, HT + 0.05 + hh / 2, HD - 0.05 - 0.004 * k), (ww, hh, 0.09 + 0.012 * k), wallm, bevel=0.006)
            box((0, HT + 0.05 + hh, HD - 0.05 - 0.004 * k), (ww + 0.02, 0.018, 0.11 + 0.012 * k), acc, bevel=0.004)
        for k, dx in enumerate((-0.06, 0, 0.06)):
            box((dx, HT + 0.12 + (0.06 if dx == 0 else 0), HD + 0.018), (0.026, 0.48 + (0.12 if dx == 0 else 0), 0.05), acc, bevel=0.006)
        # roof things: vent, water tank, a few pots
        if not tower:
            tlathe([(0.09, 0.0), (0.1, 0.0), (0.1, 0.2), (0.02, 0.24), (0.001, 0.24)], V3(x0 + 0.24, HT + 0.05, -0.2), Y, "Tin", segs=16)
            for dx in (-0.06, 0.06):
                for dz in (-0.06, 0.06):
                    box((x0 + 0.24 + dx, HT + 0.03, -0.2 + dz), (0.015, 0.06, 0.015), "Steel")
        for k in range(3):
            potted_plant((x1 - 0.25 - 0.15 * k, HT + 0.02, -0.28 + 0.1 * (k % 2)), rng, 0.9)
        # back door and pipe
        box((0.1, 0.5, -HD - 0.008), (0.3, 0.86, 0.02), acc, bevel=0.004)
        tube3(V3(x0 + 0.12, 0.05, -HD - 0.02), V3(x0 + 0.12, HT, -HD - 0.02), 0.014, "Tin", segs=8)
        if not rs:
            return
        # rounded corner
        C = V3(cx, 0, 0)
        tlathe([(0.001, -0.05), (HD + 0.025, -0.05), (HD + 0.025, PF), (0.001, PF)], C, Y, "Stone2", segs=40, smooth=False)
        tlathe([(HD, PF), (HD, HT)], C, Y, wallm, segs=48)
        ring((cx, 0), HD, 0.97, 1.045, acc, 0.03, 48)
        ring((cx, 0), HD, 1.2, 1.235, acc, 0.03, 48)
        for yy in (1.9, 1.94, 1.98):
            ring((cx, 0), HD, yy - 0.007, yy + 0.007, acc, 0.014, 48)
        tlathe([(HD + 0.03, HT), (HD + 0.03, HT + 0.06), (HD - 0.07, HT + 0.06), (HD - 0.07, HT + 0.015), (0.001, HT + 0.015)],
               C, Y, acc, segs=48, smooth=False)
        np_ = 6
        for lv, (y0, y1) in enumerate(((0.27, 0.92), (1.38, 1.8))):
            for i in range(np_):
                a = math.radians(14 + (118 - 14) * (i + 0.5) / np_)
                n = V3(rs * math.sin(a), 0, math.cos(a))
                e = V3(n.z, 0, -n.x)
                pw = HD * math.radians((118 - 14) / np_)
                pane(shop, C + n * (HD + 0.006) + Y * (y0 + y1) / 2, e, n, pw, y1 - y0)
            for i in range(np_ + 1):
                a = math.radians(14 + (118 - 14) * i / np_)
                n = V3(rs * math.sin(a), 0, math.cos(a))
                tbox(C + n * (HD + 0.012) + Y * (y0 + y1) / 2, V3(n.z, 0, -n.x), Y, n, (0.02, y1 - y0, 0.03), "Steel", 0.002)
            for yy, dd in ((y0, 0.05), (y0 + (y1 - y0) * 0.72, 0.024), (y1, 0.03)):
                rows = []
                for i in range(np_ * 3 + 1):
                    a = math.radians(12 + (120 - 12) * i / (np_ * 3))
                    n = V3(rs * math.sin(a), 0, math.cos(a))
                    rows.append((C + n * (HD - 0.005) + Y * yy, C + n * (HD + dd) + Y * yy))
                for s, wn in ((0.012, Y), (-0.012, -Y)):
                    surf([[p + Y * s for p, _ in rows], [q + Y * s for _, q in rows]], "Stone1" if dd == 0.05 else "Steel", wn, smooth=False)
                outw = V3(rs, 0, 0.6)
                surf([[q - Y * 0.012 for _, q in rows], [q + Y * 0.012 for _, q in rows]], "Stone1" if dd == 0.05 else "Steel", outw)
        if tower:
            r = 0.31
            tlathe([(r, HT), (r, HT + 0.8)], C, Y, wallm, segs=36)
            for yy, d in ((HT + 0.08, 0.035), (HT + 0.2, 0.012), (HT + 0.24, 0.012), (HT + 0.74, 0.03), (HT + 0.8, 0.06)):
                ring((cx, 0), r, yy - 0.018, yy + 0.018, acc, d, 36)
            for k in range(8):
                a = math.pi / 8 + k * math.pi / 4
                n = V3(math.sin(a), 0, math.cos(a))
                tbox(C + n * (r + 0.008) + Y * (HT + 0.5), V3(n.z, 0, -n.x), Y, n, (0.03, 0.46, 0.03), acc, 0.004)
            for k in range(4):
                a = k * math.pi / 2
                n = V3(math.sin(a), 0, math.cos(a))
                e = V3(n.z, 0, -n.x)
                c = C + n * (r - 0.004) + Y * (HT + 0.5)
                tlathe([(0.001, 0.0), (0.155, 0.0), (0.155, 0.03), (0.135, 0.034), (0.135, 0.024)], c, n, "Brass", segs=32, smooth=False)
                cyl(c + n * 0.006, n, 0.136, 0.02, "Face", segs=32)
                DIALS.setdefault(shop, []).append((c + n * 0.026, n))
                f = c + n * 0.03
                for h in range(12):
                    t = h * math.tau / 12
                    d = e * math.sin(t) + Y * math.cos(t)
                    tbox(f + d * 0.113, d.cross(n), d, n, (0.007, 0.026 if h % 3 == 0 else 0.014, 0.003), "Steel")
                for t, L, ww in ((math.radians(305), 0.066, 0.012), (math.radians(54), 0.1, 0.008)):
                    d = e * math.sin(t) + Y * math.cos(t)
                    tbox(f + d * (L / 2 - 0.01) + n * 0.003, d.cross(n), d, n, (ww, L, 0.004), "Steel")
            # conical tiled roof
            nr = 9
            for j in range(nr):
                t0, t1 = j / nr, (j + 1) / nr
                r0, r1 = 0.4 * (1 - t0) + 0.01, 0.4 * (1 - t1) + 0.01
                y0 = HT + 0.82 + 0.5 * t0 ** 1.08
                y1 = HT + 0.82 + 0.5 * t1 ** 1.08
                tlathe([(r0 - 0.012, y0 - 0.012), (r0 + 0.008, y0 - 0.008), (r1 + 0.004, y1 + 0.004)], C, Y,
                       "RoofTile" if j % 2 else "RoofTile2", segs=28)
            tlathe([(0.001, 0), (0.4, 0)], C + Y * (HT + 0.815), -Y, "Shelf", segs=28)
            tlathe([(0.02, 0), (0.012, 0.05), (0.028, 0.08), (0.006, 0.12), (0.003, 0.26), (0.001, 0.26)], C + Y * (HT + 1.31), Y, "Brass", segs=12)
    return build


def jalan(rng):
    """Setts between two pavements, x −5.6..5.6 around z 0, with stone parapets where the stream passes (x 0.55)."""
    L = 5.6
    box((0, -0.02, 0), (2 * L, 0.06, 1.34), "Sett2")
    rows = 12
    d = 1.3 / rows
    for r in range(rows):
        x = -L - (0.11 if r % 2 else 0)
        z = -0.65 + d * (r + 0.5)
        while x < L:
            ww = rng.uniform(0.17, 0.25)
            a, b = max(x, -L), min(x + ww, L)
            x += ww
            if b - a < 0.03:
                continue
            crown = 0.012 * (1 - (z / 0.65) ** 2)
            fs = tbox(V3((a + b) / 2, 0.014 + crown + rng.uniform(-0.002, 0.002), z), X, Z * -1, Y, (b - a - 0.008, d - 0.008, 0.03),
                      rng.choice(["Sett0", "Sett0", "Sett1", "Sett2"]), 0.006, True)
    for s in (-1, 1):
        zc = s * 0.86
        x = -L
        while x < L - 0.01:
            ww = min(0.36, L - x)
            box((x + ww / 2, 0.03, s * 0.69), (ww - 0.006, 0.09, 0.07), "Kerb", bevel=0.01)
            x += ww
        for i in range(int(2 * L / 0.2)):
            for j in range(2):
                tbox(V3(-L + 0.2 * (i + 0.5), 0.052 + rng.uniform(-0.001, 0.001), s * (0.79 + 0.14 * j)), X, Z * -1, Y, (0.194, 0.134, 0.03),
                     "Walk0" if (i + j) % 2 else "Walk1", 0.004, True)
        box((0, 0.012, zc), (2 * L, 0.05, 0.28), "Kerb")
        # parapet over the stream
        zp = s * 0.96
        for k in range(6):
            for j in range(2):
                box((0.55 - 0.5 + 0.2 * k + (0.05 if j else 0) - 0.02, 0.12 + j * 0.12, zp), (0.19, 0.11, 0.11),
                    rng.choice(["Stone0", "Stone1", "Stone2"]), bevel=0.016)
        box((0.55, 0.33, zp), (1.28, 0.05, 0.15), "Stone1", bevel=0.012)
        for e in (-1, 1):
            box((0.55 + e * 0.64, 0.2, zp), (0.15, 0.42, 0.17), "Stone0", bevel=0.014)
            ball((0.55 + e * 0.64, 0.45, zp), 0.065, "Stone1", sub=2)


# =========================================================== isi pulau
def angkot(rng, cat="AngGreen", tua="AngDark", teks="KOTA - TUNAS", d=1):
    """Green city minivan, nose to +x, sliding side open on +z. 1.42 long."""
    st = [(-0.7, 0.24, 0.62, 0.27), (-0.69, 0.15, 0.7, 0.3), (-0.6, 0.12, 0.785, 0.315), (-0.2, 0.12, 0.81, 0.32), (0.2, 0.12, 0.8, 0.32),
          (0.36, 0.12, 0.76, 0.318), (0.5, 0.12, 0.56, 0.314), (0.56, 0.12, 0.48, 0.312), (0.68, 0.13, 0.43, 0.3), (0.71, 0.2, 0.36, 0.28)]

    def sec(x, y0, y1, w):
        pts = []
        cr = 0.07
        for (sy, sz, a0) in ((0, 1, -90), (1, 1, 0), (1, -1, 90), (0, -1, 180)):
            cy = y1 - cr if sy else y0 + 0.03
            r = cr if sy else 0.03
            taper = 0.93 if sy else 1.0
            cz = sz * (w * taper - r)
            for k in range(5):
                a = math.radians(a0 + 90 * k / 4)
                pts.append(V3(x, cy + math.sin(a) * r, cz + math.cos(a) * r))
        return pts + [pts[0]]
    rows = [sec(*s) for s in st]
    vs = [[bm.verts.new(B(p)) for p in row[:-1]] for row in rows]
    n = len(vs[0])
    for j in range(len(vs) - 1):
        for i in range(n):
            f = bm.faces.new([vs[j][i], vs[j + 1][i], vs[j + 1][(i + 1) % n], vs[j][(i + 1) % n]])
            yy = f.calc_center_median().z
            f.material_index = M("AngYellow" if 0.36 < yy < 0.0 else cat)
            f.smooth = True
            cc = B(V3((rows[j][0].x + rows[j + 1][0].x) / 2, 0.45, 0))
            f.normal_update()
            if f.normal.dot(f.calc_center_median() - cc) < 0:
                f.normal_flip()
    poly([V3(*p) for p in rows[0][:-1]], cat, -X)
    poly([V3(*p) for p in rows[-1][:-1]], cat, X)
    for s in (-1, 1):
        wz = lambda y: s * (0.322 - 0.045 * max(0, (y - 0.42)) / 0.4)  # noqa: E731
        nrm = V3(0, 0.1, s).normalized()
        up = V3(0, 1, -0.1 * s).normalized()
        box((0.0, 0.37, s * 0.32), (1.32, 0.045, 0.012), "AngYellow", bevel=0.003)
        box((0.0, 0.335, s * 0.321), (1.32, 0.012, 0.012), "SignCream")
        panes_ = [(-0.5, 0.22), (-0.24, 0.24)] + ([(0.06, 0.28)] if s * d < 0 else [])
        for xc, ww in panes_:
            c = V3(xc, 0.57, wz(0.57))
            tbox(c, X, up, nrm, (ww + 0.03, 0.235, 0.016), tua, 0.006)
            tbox(c + nrm * 0.005, X, up, nrm, (ww, 0.205, 0.014), "AutoGlass", 0.004)
            tbox(c + nrm * 0.009, X, up, nrm, (0.01, 0.205, 0.014), tua)
        # cab window (raked front edge)
        q = [(0.24, 0.47), (0.47, 0.47), (0.36, 0.69), (0.24, 0.69)]
        poly([V3(x, y, wz(y) + s * 0.004) for x, y in q], "AutoGlass", Z * s)
        for (a, b) in zip(q, q[1:] + q[:1]):
            beam(V3(a[0], a[1], wz(a[1]) + s * 0.004), V3(b[0], b[1], wz(b[1]) + s * 0.004), 0.014, 0.014, tua)
        for x in (-0.44, 0.45):
            cyl(V3(x, 0.13, s * 0.3), Z * s, 0.15, 0.024, "Tyre", segs=24)
            tlathe([(0.05, 0.0), (0.12, 0.0), (0.13, 0.02), (0.13, 0.07), (0.12, 0.085), (0.075, 0.085), (0.07, 0.07)], V3(x, 0.13, s * 0.25), Z * s, "Tyre", segs=24)
            tlathe([(0.076, 0.07), (0.06, 0.08), (0.03, 0.078), (0.025, 0.092), (0.001, 0.094)], V3(x, 0.13, s * 0.25), Z * s, "Chrome", segs=20)
        cyl(V3(0.70, 0.31, s * 0.2), X, 0.052, 0.03, "Chrome", segs=20)
        cyl(V3(0.715, 0.31, s * 0.2), X, 0.042, 0.02, "Lamp", segs=20)
        box((0.705, 0.22, s * 0.21), (0.03, 0.03, 0.09), "AngYellow", bevel=0.006)
        box((-0.7, 0.33, s * 0.23), (0.03, 0.11, 0.045), "TailRed", bevel=0.006)
        polytube([V3(0.44, 0.52, s * 0.31), V3(0.5, 0.54, s * 0.38)], 0.005, "Steel")
        box((0.5, 0.56, s * 0.4), (0.014, 0.08, 0.05), "Steel", bevel=0.004)
        box((0.2, 0.42, s * 0.327), (0.05, 0.012, 0.01), "Chrome", bevel=0.002)
    # open passenger door: dark cabin, benches, step, grab rail
    box((0.06, 0.45, d * 0.312), (0.29, 0.58, 0.016), "Steel", bevel=0.01)
    box((0.06, 0.29, d * 0.318), (0.25, 0.1, 0.016), "Seat", bevel=0.01)
    box((0.06, 0.45, d * 0.318), (0.25, 0.16, 0.012), "Seat", bevel=0.01)
    box((0.06, 0.13, d * 0.36), (0.27, 0.02, 0.09), "Chrome", bevel=0.004)
    tube3(V3(0.17, 0.3, d * 0.345), V3(0.17, 0.62, d * 0.325), 0.007, "Chrome", segs=6)
    # windscreen, rear window, grille, bumpers, plate
    for (p0, p1, hw, nn) in ((V3(0.505, 0.555, 0), V3(0.372, 0.745, 0), 0.25, X), (V3(-0.7, 0.47, 0), V3(-0.655, 0.72, 0), 0.23, -X)):
        off = Vector(nn) * 0.012 + Y * 0.008
        pts = [p0 + off - Z * hw, p0 + off + Z * hw, p1 + off + Z * (hw - 0.02), p1 + off - Z * (hw - 0.02)]
        poly(pts, "AutoGlass", Vector(nn))
        for a, b in zip(pts, pts[1:] + pts[:1]):
            beam(a, b, 0.016, 0.016, "Steel")
    polytube([V3(0.525, 0.555, -0.05), V3(0.47, 0.65, 0.07)], 0.004, "Steel")
    for k in range(4):
        box((0.715, 0.28 + k * 0.022, 0), (0.012, 0.01, 0.24), "Steel")
    for x, sx in ((0.735, 1), (-0.72, -1)):
        box((x, 0.165, 0), (0.05, 0.06, 0.62), "Chrome", bevel=0.014)
        box((x + sx * 0.027, 0.17, 0), (0.006, 0.045, 0.15), "Vinyl", bevel=0.002)
        text_mesh("BDG 2018", V3(x + sx * 0.031, 0.17, 0), Z * -sx, Y, X * sx, 0.03, 0.002, "SignCream")
    # roof sign and rack
    box((0.2, 0.875, 0), (0.05, 0.11, 0.5), "SignCream", bevel=0.012)
    text_mesh(teks, V3(0.226, 0.875, 0), -Z, Y, X, 0.062, 0.003, tua)
    text_mesh(teks, V3(0.174, 0.875, 0), Z, Y, -X, 0.062, 0.003, tua)
    for z in (-0.22, 0.22):
        tube3(V3(-0.56, 0.85, z), V3(0.08, 0.85, z), 0.008, "Chrome", segs=6)
        for x in (-0.55, -0.24, 0.07):
            tube3(V3(x, 0.79, z), V3(x, 0.85, z), 0.006, "Chrome", segs=6)
    for x in (-0.5, -0.36, -0.22, -0.08):
        tube3(V3(x, 0.85, -0.22), V3(x, 0.85, 0.22), 0.006, "Chrome", segs=6)
    box((-0.4, 0.9, 0.02), (0.22, 0.09, 0.26), "BamSlat", bevel=0.01)



def angkot_biru(rng):
    angkot(rng, "AngBiru", "AngBiruTua", "BRAGA - SATE", -1)


def angkot_dalam(rng):
    """Cabin seen from the front passenger seat (eye near 0.13, 0.65, -0.17); driver on +z."""
    box((-0.08, 0.17, 0), (1.3, 0.03, 0.74), "Steel")
    box((-0.12, 0.905, 0), (1.12, 0.03, 0.76), "SignCream", bevel=0.01)
    box((0.42, 0.88, 0), (0.05, 0.05, 0.74), "SignCream", bevel=0.012)
    box((0.56, 0.4, 0), (0.17, 0.17, 0.74), "Vinyl", bevel=0.03)                 # dashboard
    box((0.545, 0.492, 0), (0.17, 0.018, 0.72), "AngBiruTua", bevel=0.008)
    box((0.73, 0.4, 0), (0.2, 0.07, 0.66), "AngBiru", bevel=0.03)
    for s in (-1, 1):
        beam(V3(0.6, 0.48, s * 0.36), V3(0.42, 0.89, s * 0.35), 0.035, 0.03, "AngBiruTua")
        box((-0.06, 0.33, s * 0.37), (1.24, 0.33, 0.025), "AngBiru", bevel=0.01)
        box((-0.06, 0.505, s * 0.365), (1.24, 0.025, 0.04), "AngBiruTua", bevel=0.006)
        box((0.22, 0.4, s * 0.35), (0.3, 0.06, 0.03), "Seat", bevel=0.01)
        for x in (-0.02, -0.34, -0.66):
            box((x, 0.7, s * 0.365), (0.04, 0.4, 0.03), "AngBiruTua", bevel=0.006)
        tube3(V3(-0.6, 0.86, s * 0.2), V3(0.0, 0.86, s * 0.2), 0.008, "Chrome", segs=6)
        # kursi depan dan bangku panjang belakang
        box((0.1, 0.27, s * 0.18), (0.26, 0.09, 0.27), "Seat", bevel=0.025)
        tbox(V3(-0.045, 0.45, s * 0.18), V3(-0.15, 1, 0).normalized(), Z, X, (0.33, 0.27, 0.06), "Seat", 0.025)
        box((-0.36, 0.3, s * 0.27), (0.58, 0.07, 0.17), "Seat", bevel=0.02)
        box((-0.36, 0.45, s * 0.35), (0.58, 0.16, 0.03), "Seat", bevel=0.012)
        # spion
        tube3(V3(0.52, 0.55, s * 0.38), V3(0.56, 0.58, s * 0.46), 0.007, "Steel", segs=6)
        box((0.56, 0.6, s * 0.48), (0.02, 0.1, 0.07), "Steel", bevel=0.008)
        box((0.549, 0.6, s * 0.48), (0.004, 0.08, 0.055), "AutoGlass")
    box((-0.7, 0.36, 0), (0.03, 0.38, 0.74), "AngBiru", bevel=0.01)
    box((-0.7, 0.88, 0), (0.03, 0.05, 0.74), "AngBiruTua")
    # setir, tuas, jam, dan papan jurusan di dashboard
    c, ax = V3(0.4, 0.52, 0.18), V3(-0.75, 0.66, 0).normalized()
    e1, e2 = Z, ax.cross(Z)
    ring = [c + e1 * (math.cos(a) * 0.092) + e2 * (math.sin(a) * 0.092) for a in [math.tau * k / 24 for k in range(25)]]
    polytube(ring, 0.009, "Vinyl", segs=8)
    for a in (0, math.pi, math.pi * 1.5):
        tube3(c, c + e1 * (math.cos(a) * 0.09) + e2 * (math.sin(a) * 0.09), 0.007, "Steel", segs=6)
    cyl(c, ax, 0.022, 0.014, "AngYellow", segs=16)
    tube3(c - ax * 0.12, c, 0.013, "Steel", segs=8)
    tbox(V3(0.475, 0.41, -0.16), V3(0, 0, 1), V3(0.1, 1, 0).normalized(), V3(-1, 0.1, 0).normalized(), (0.24, 0.07, 0.012), "Walk0", 0.006)
    box((0.53, 0.535, -0.06), (0.012, 0.065, 0.27), "SignCream", bevel=0.004)
    text_mesh("BRAGA - SATE", V3(0.522, 0.535, -0.06), Z, Y, -X, 0.032, 0.002, "AngBiruTua")
    box((0.43, 0.81, 0.0), (0.014, 0.05, 0.16), "Steel", bevel=0.008)
    box((0.421, 0.81, 0.0), (0.004, 0.038, 0.145), "AutoGlass")
    # hiasan kelopak yang tergantung di spion
    tube3(V3(0.42, 0.79, 0.0), V3(0.42, 0.715, 0.0), 0.0025, "RopeB", segs=4)
    for k in range(5):
        a = math.tau * k / 5 + 0.3
        ball((0.418, 0.695 + math.sin(a) * 0.017, math.cos(a) * 0.017), 0.013, "Blush", sub=2, squash=(0.5, 1, 1))
    ball((0.412, 0.695, 0.0), 0.008, "AngYellow", sub=2)
    # sopir
    tbox(V3(0.03, 0.44, 0.18), V3(-0.08, 1, 0).normalized(), Z, X, (0.27, 0.2, 0.13), "ClothA", 0.05)
    ball((0.03, 0.665, 0.18), 0.108, "Kulit", sub=3)
    ball((0.018, 0.69, 0.18), 0.112, "Vinyl", sub=3, squash=(1, 0.86, 1.02))
    cyl(V3(0.02, 0.745, 0.18), Y, 0.1, 0.05, "AngYellow", segs=24)
    tbox(V3(0.13, 0.728, 0.18), X, Z, Y, (0.1, 0.15, 0.012), "AngYellow", 0.005)
    for s in (-1, 1):
        ball((0.128, 0.67, 0.18 + s * 0.038), 0.012, "Vinyl", sub=2)
        polytube([V3(0.03, 0.53, 0.18 + s * 0.11), V3(0.17, 0.44, 0.18 + s * 0.15), V3(0.36, 0.53, 0.18 + s * 0.09)], 0.03, "ClothA", segs=8)
        ball((0.372, 0.54, 0.18 + s * 0.085), 0.027, "Kulit", sub=2)
        polytube([V3(0.08, 0.32, 0.18 + s * 0.06), V3(0.32, 0.32, 0.18 + s * 0.07), V3(0.38, 0.2, 0.18 + s * 0.07)], 0.042, "Navy", segs=8)


def piknik(rng):
    """Tikar, keranjang, termos, bekal, dan peti untuk duduk."""
    for i in range(7):
        for k in range(5):
            box((-0.42 + 0.14 * i, 0.012, -0.28 + 0.14 * k), (0.139, 0.014, 0.139), "SignCream" if (i + k) % 2 else "AwnTerra")
    box((-0.3, 0.09, -0.16), (0.24, 0.14, 0.16), "BamSlat", bevel=0.015)
    polytube([V3(-0.41, 0.15, -0.16), V3(-0.38, 0.27, -0.16), V3(-0.22, 0.27, -0.16), V3(-0.19, 0.15, -0.16)], 0.01, "BamDark", segs=8)
    tlathe([(0.04, 0), (0.042, 0.13), (0.03, 0.15), (0.034, 0.155), (0.034, 0.19), (0.001, 0.195)], V3(-0.02, 0.02, -0.2), Y, "Navy", segs=20)
    for x, z in ((0.1, 0.0), (-0.16, 0.12), (0.16, -0.18)):
        tlathe([(0.001, 0), (0.05, 0), (0.07, 0.016), (0.066, 0.02), (0.046, 0.008), (0.001, 0.008)], V3(x, 0.02, z), Y, "SignCream", segs=24)
        for k in range(4):
            ball((x + math.cos(k * 1.6) * 0.022, 0.045, z + math.sin(k * 1.6) * 0.022), 0.017, "Batagor", sub=2)
    box((0.5, 0.1, 0.28), (0.26, 0.17, 0.24), "Pine", bevel=0.01)

def gerobak(rng):
    """Batagor cart: glass case, wok on a stove, sauce bottles, striped canvas, two stools."""
    W, D = 0.92, 0.5
    box((0, 0.36, 0), (W, 0.36, D), "CartRed", bevel=0.01)
    for s in (-1, 1):
        box((0, 0.36, s * (D / 2 + 0.004)), (W - 0.1, 0.24, 0.012), "CartCream", bevel=0.006)
        for x in (-W / 2 + 0.02, W / 2 - 0.02):
            box((x, 0.36, s * (D / 2 + 0.002)), (0.04, 0.37, 0.02), "CartCream", bevel=0.004)
    text_mesh("BATAGOR", V3(0, 0.385, D / 2 + 0.01), X, Y, Z, 0.12, 0.008, "CartRed")
    text_mesh("ASLI BANDUNG", V3(0, 0.29, D / 2 + 0.01), X, Y, Z, 0.05, 0.005, "CartRed")
    box((0, 0.552, 0), (W + 0.05, 0.026, D + 0.05), "Tin", bevel=0.005)
    # wheels
    for s in (-1, 1):
        c = V3(0.12, 0.2, s * (D / 2 + 0.035))
        tlathe([(0.165, -0.014), (0.2, -0.014), (0.2, 0.014), (0.165, 0.014), (0.165, -0.014)], c, Z, "Tyre", segs=28, smooth=False)
        for k in range(8):
            a = k * math.pi / 4
            tube3(c, c + V3(math.cos(a), math.sin(a), 0) * 0.17, 0.006, "Chrome", segs=5)
        cyl(c - Z * 0.02, Z, 0.028, 0.04, "Chrome", segs=12)
    for z in (-0.17, 0.17):
        box((-0.36, 0.09, z), (0.04, 0.2, 0.04), "PostW", bevel=0.004)
        polytube([V3(0.44, 0.46, z), V3(0.6, 0.5, z), V3(0.72, 0.5, z)], 0.014, "PostWH", cap=True)
    tube3(V3(0.7, 0.5, -0.17), V3(0.7, 0.5, 0.17), 0.013, "PostWH", segs=8)
    # glass case with batagor, siomay and tahu
    gx0, gx1, gy = -0.42, 0.1, 0.565
    for x in (gx0, gx1):
        for z in (-0.2, 0.2):
            box((x, gy + 0.17, z), (0.02, 0.34, 0.02), "CartCream", bevel=0.002)
    for yy in (gy + 0.008, gy + 0.17, gy + 0.34):
        box(((gx0 + gx1) / 2, yy, 0), (gx1 - gx0 + 0.02, 0.014, 0.42), "CartCream", bevel=0.002)
        for lv in range(1):
            if yy > gy + 0.3:
                break
            for i in range(7):
                for j in range(4):
                    ball((gx0 + 0.055 + i * 0.07 + rng.uniform(-0.01, 0.01), yy + 0.03, -0.14 + j * 0.09 + rng.uniform(-0.01, 0.01)), 0.029,
                         "Batagor" if (i + j) % 3 else "CartCream", sub=1, squash=(1, 0.75, 0.9), rng=rng, rough=0.12)
    # stove and wok
    cyl(V3(0.3, 0.565, 0.02), Y, 0.09, 0.07, "Steel", segs=16)
    tlathe([(0.001, 0.0), (0.06, 0.005), (0.12, 0.045), (0.145, 0.08), (0.137, 0.08), (0.11, 0.048), (0.001, 0.03)], V3(0.3, 0.63, 0.02), Y, "Steel", segs=24)
    cyl(V3(0.3, 0.68, 0.02), Y, 0.118, 0.004, "Sauce", segs=24)
    for k in range(6):
        a = k * 1.05
        ball((0.3 + math.cos(a) * 0.06, 0.69, 0.02 + math.sin(a) * 0.06), 0.026, "Batagor", sub=1, rng=rng, rough=0.12)
    polytube([V3(0.4, 0.7, 0.08), V3(0.47, 0.78, 0.16)], 0.005, "Chrome")
    for k, m in enumerate(("Sauce", "TailRed", "Sauce")):
        tlathe([(0.001, 0), (0.024, 0), (0.024, 0.075), (0.009, 0.1), (0.007, 0.13), (0.001, 0.13)], V3(0.17 + 0.0 * k, 0.565, 0.19 - 0.07 * k), Y, m, segs=10)
    # canvas roof
    for x in (-0.44, 0.44):
        for z in (-0.23, 0.23):
            box((x, 0.98, z), (0.026, 0.86, 0.026), "PostW", bevel=0.003)
    n = 10
    for i in range(n):
        a, b = -0.6 + 1.2 * i / n, -0.6 + 1.2 * (i + 1) / n
        m = "AwnTerra" if i % 2 else "Stripe"
        for s in (-1, 1):
            p = [V3(a, 1.53, 0), V3(b, 1.53, 0), V3(b, 1.39, s * 0.42), V3(a, 1.39, s * 0.42)]
            poly(p, m, V3(0, 1, s * 0.3))
            poly([q - Y * 0.006 for q in p], m, V3(0, -1, -s * 0.3))
            pts = [V3(b, 1.39, s * 0.42), V3(a, 1.39, s * 0.42)] + [V3(a + (b - a) * (1 - math.cos(math.pi * k / 5)) / 2, 1.355 - 0.03 * math.sin(math.pi * k / 5), s * 0.42) for k in range(6)]
            poly(pts, m, Z * s)
            poly([q - Z * s * 0.004 for q in pts], m, -Z * s)
    for s in (-1, 1):
        poly([V3(s * 0.6, 1.53, 0), V3(s * 0.6, 1.39, -0.42), V3(s * 0.6, 1.39, 0.42)], "AwnTerra", X * s)
        poly([V3(s * 0.596, 1.53, 0), V3(s * 0.596, 1.39, -0.42), V3(s * 0.596, 1.39, 0.42)], "AwnTerra", -X * s)
    tube3(V3(0.05, 1.5, 0.1), V3(0.05, 1.3, 0.1), 0.003, "Steel", segs=4)
    ball((0.05, 1.27, 0.1), 0.035, "Lamp", sub=2)
    for k, (x, z) in enumerate(((-0.45, 0.72), (0.05, 0.82), (0.5, 0.7))):
        tlathe([(0.09, 0.0), (0.1, 0.0), (0.075, 0.2), (0.001, 0.2)], V3(x, 0, z), Y, ["Bucket", "TailRed", "Bucket"][k], segs=14)
        tlathe([(0.078, 0.19), (0.082, 0.2), (0.076, 0.212), (0.001, 0.212)], V3(x, 0, z), Y, ["Bucket", "TailRed", "Bucket"][k], segs=14)


def thatch(hx, prof, rng, tones=("Ijuk0", "Ijuk1"), nc=5, under="BamSlat", xs=0.05):
    """Gable roof of overlapping thatch courses. prof: [(z, y)] from the ridge down one side (mirrored)."""
    for s in (-1, 1):
        pts = [V3(0, y, s * z) for z, y in prof]
        seg = [(a, b, (b - a).length) for a, b in zip(pts, pts[1:])]
        total = sum(q[2] for q in seg)

        def at(d):
            for a, b, L in seg:
                if d <= L + 1e-9:
                    t = d / L
                    dr = (b - a).normalized()
                    nn = V3(0, abs(dr.z), -dr.y * (1 if s * dr.z > 0 else -1) * s * (1 if dr.z * s > 0 else -1))
                    nn = V3(0, abs(dr.z), s * abs(dr.y))
                    return a.lerp(b, t), dr, nn
                d -= L
            a, b, L = seg[-1]
            dr = (b - a).normalized()
            return b + dr * d, dr, V3(0, abs(dr.z), s * abs(dr.y))
        n = max(4, round(total / 0.16))
        for i in reversed(range(n)):
            d0, d1 = max(0, total * i / n - 0.05), total * (i + 1) / n
            p0, _, n0 = at(d0)
            pm, _, nm = at((d0 + d1) / 2)
            p1, dr, n1 = at(d1)
            nx = max(4, round(2 * hx / xs))
            top0, topm, top1, low1 = [], [], [], []
            for k in range(nx + 1):
                x = -hx + 2 * hx * k / nx
                j = rng.uniform(-0.03, 0.022)
                top0.append(p0 + X * x + n0 * 0.006)
                topm.append(pm + X * x + nm * (0.03 + rng.uniform(-0.008, 0.008)))
                e = p1 + X * x + dr * j
                top1.append(e + n1 * (0.04 + rng.uniform(-0.009, 0.009)))
                low1.append(e - n1 * 0.004)
            m = tones[i % len(tones)]
            surf([top0, topm, top1], m, n1)
            surf([top1, low1], m, dr, smooth=False)
            for e, sg in ((0, -1), (-1, 1)):
                poly([top0[e], top1[e], low1[e], p0 + X * (sg * hx)], m, X * sg)
        for a, b, L in seg:
            dr = (b - a).normalized()
            nn = V3(0, abs(dr.z), s * abs(dr.y))
            poly([a - X * hx - nn * 0.01, a + X * hx - nn * 0.01, b + X * hx - nn * 0.01, b - X * hx - nn * 0.01], under, -nn)
            k = -hx + 0.1
            while k < hx - 0.05:
                tube3(a + X * k - nn * 0.025, b + X * k - nn * 0.025, 0.014, "BamDark", segs=6)
                k += 0.24
    y = prof[0][1]
    n = round(2 * hx / 0.14)
    for i in range(n):
        x = -hx + 2 * hx * (i + 0.5) / n
        tlathe([(0.06, -0.075), (0.068, 0.0), (0.06, 0.075)], V3(x, y + 0.012, 0), X, tones[i % len(tones)], segs=12)
    for sx in (-1, 1):
        for t in (-1, 1):
            beam(V3(sx * (hx + 0.015), y - 0.22, t * 0.17), V3(sx * (hx + 0.015), y + 0.3, -t * 0.12), 0.035, 0.03, "PostW", bevel=0.005)


def weave(c, ex, w, h, nrm, m0="Weave0", m1="Weave1", s=0.055):
    """Bamboo wickerwork panel (gedek) in the (ex, Y) plane."""
    ex, nrm, c = Vector(ex), Vector(nrm), Vector(c)
    tbox(c, ex, Y, nrm, (w, h, 0.01), m1)
    nx, ny = int(w / s), int(h / s)
    for i in range(nx):
        for j in range(ny):
            hz = (i + j) % 2 == 0
            p = c + ex * (-w / 2 + w * (i + 0.5) / nx) + Y * (-h / 2 + h * (j + 0.5) / ny)
            for sg in (-1, 1):
                q = p + nrm * sg * 0.0065
                a, b = (w / nx * 0.5, h / ny * 0.42) if hz else (w / nx * 0.42, h / ny * 0.5)
                poly([q - ex * a - Y * b, q + ex * a - Y * b, q + ex * a + Y * b, q - ex * a + Y * b], m0 if hz else m1, nrm * sg)


def paviliun(rng):
    """Angklung pavilion: stone base, plank floor, carved posts, ijuk roof with flared wings, drums, rack rails."""
    hx, hz = 1.15, 0.85
    for x0, x1, z0, z1, h in ((-hx - 0.18, hx + 0.18, -hz - 0.18, hz + 0.18, 0.12), (-0.5, 0.5, hz + 0.18, hz + 0.44, 0.07)):
        nx, nz = max(2, round((x1 - x0) / 0.27)), max(1, round((z1 - z0) / 0.27))
        for i in range(nx):
            for j in range(nz):
                if 0 < i < nx - 1 and 0 < j < nz - 1:
                    continue
                a, b = (x1 - x0) / nx, (z1 - z0) / nz
                box((x0 + a * (i + 0.5), h / 2 - 0.02, z0 + b * (j + 0.5)), (a - 0.008, h + 0.04, b - 0.008), rng.choice(["Stone0", "Stone1", "Stone2"]), bevel=0.014)
        box(((x0 + x1) / 2, h / 2 - 0.03, (z0 + z1) / 2), (x1 - x0 - 0.05, h, z1 - z0 - 0.05), "Stone2")
    n = 16
    for i in range(n):
        z = -hz + 2 * hz * (i + 0.5) / n
        box((0, 0.165, z), (2 * hx, 0.05, 2 * hz / n - 0.007), "FloorW", bevel=0.004)
    FY, TY = 0.19, 1.6
    for x in (-hx + 0.08, 0.0, hx - 0.08):
        for z in (-hz + 0.08, hz - 0.08):
            if x == 0 and z > 0:
                continue
            tlathe([(0.075, 0.0), (0.085, 0.02), (0.08, 0.06), (0.06, 0.08)], V3(x, FY, z), Y, "Stone1", segs=14)
            box((x, FY + 0.2, z), (0.085, 0.26, 0.085), "PostW", bevel=0.012)
            tlathe([(0.05, 0.0), (0.054, 0.03), (0.036, 0.06), (0.04, 0.1), (0.036, 0.7), (0.05, 0.74), (0.04, 0.78)], V3(x, FY + 0.32, z), Y, "PostW", segs=14)
            box((x, TY - 0.16, z), (0.08, 0.3, 0.08), "PostW", bevel=0.01)
            for sx in (-1, 1):
                beam(V3(x, TY - 0.24, z), V3(x + sx * 0.2, TY - 0.03, z), 0.03, 0.03, "PostW", bevel=0.004)
    for z in (-hz + 0.08, hz - 0.08):
        box((0, TY, z), (2 * hx + 0.3, 0.09, 0.075), "PostWH", bevel=0.008)
        for k in range(9):
            box((-hx + 0.1 + k * (2 * hx - 0.2) / 8, TY - 0.075, z), (0.12, 0.05, 0.02), "BamSlat", bevel=0.004)
    for x in (-hx + 0.08, 0, hx - 0.08):
        box((x, TY + 0.02, 0), (0.07, 0.08, 2 * hz), "PostWH", bevel=0.008)
        box((x, TY + 0.38, 0), (0.05, 0.7, 0.05), "PostW", bevel=0.006)
    prof = [(0.0, 2.42), (0.3, 2.02), (0.56, 1.78), (0.82, 1.66), (1.3, 1.52)]
    thatch(hx + 0.32, prof, rng)
    for s in (-1, 1):
        x = s * (hx - 0.02)
        pts = [V3(x, 1.62, -0.78), V3(x, 1.62, 0.78), V3(x, 1.75, 0.54), V3(x, 1.99, 0.28), V3(x, 2.36, 0.0), V3(x, 1.99, -0.28), V3(x, 1.75, -0.54)]
        poly(pts, "Weave0", X * s)
        poly([p - X * s * 0.012 for p in pts], "Weave0", -X * s)
        for k in range(-3, 4):
            top = 2.3 - abs(k) * 0.19
            box((x + s * 0.006, (1.64 + top) / 2, k * 0.13), (0.012, top - 1.64, 0.018), "BamDark")
        # low woven side walls with a bamboo rail
        weave(V3(s * (hx - 0.08), FY + 0.24, 0), Z, 2 * hz - 0.26, 0.34, X)
        bamboo(V3(s * (hx - 0.08), FY + 0.44, -hz + 0.1), V3(s * (hx - 0.08), FY + 0.44, hz - 0.1), 0.022, 5, "BamLight", "BamNode")
    for s in (-1, 1):
        weave(V3(s * (hx - 0.08) / 2, FY + 0.24, -hz + 0.08), X, hx - 0.22, 0.34, Z)
    bamboo(V3(-hx + 0.1, FY + 0.44, -hz + 0.08), V3(hx - 0.1, FY + 0.44, -hz + 0.08), 0.022, 7, "BamLight", "BamNode")
    # angklung stand (the instruments are separate pieces, hung on the rail at y 1.18, z -0.1)
    for s in (-1, 1):
        bamboo(V3(s * 0.86, FY, -0.1), V3(s * 0.86, 1.3, -0.1), 0.028, 4, "BamLight", "BamNode")
        for t in (-1, 1):
            bamboo(V3(s * 0.86, FY + 0.32, -0.1), V3(s * 0.86, FY, -0.1 + t * 0.2), 0.018, 1, "BamLight", "BamNode")
        for yy in (1.18, 0.44):
            tlathe([(0.034, -0.03), (0.036, 0.0), (0.034, 0.03)], V3(s * 0.86, yy, -0.1), Y, "RopeB", segs=12)
    bamboo(V3(-0.94, 1.18, -0.1), V3(0.94, 1.18, -0.1), 0.02, 7, "BamLight", "BamNode")
    bamboo(V3(-0.9, 0.44, -0.1), V3(0.9, 0.44, -0.1), 0.018, 7, "BamLight", "BamNode")
    # kendang set, gong
    for (x, z, L, r) in ((-0.72, 0.4, 0.44, 0.1), (-0.45, 0.52, 0.26, 0.065), (-0.98 + 0.05, 0.55, 0.24, 0.06)):
        prf = [(r * 0.82, -L / 2), (r, -L * 0.1), (r * 0.7, L / 2)]
        c = V3(x, FY + 0.12 + r * 0.6, z)
        tlathe(prf, c, X, "DrumBody", segs=20)
        for e, rr in ((-L / 2, r * 0.82), (L / 2, r * 0.7)):
            tlathe([(0.001, 0.006), (rr * 0.95, 0.006), (rr * 1.04, 0.0), (rr * 1.03, -0.015)], c + X * e, X * (1 if e > 0 else -1), "DrumSkin", segs=20)
        for k in range(8):
            a = k * math.pi / 4
            d = V3(0, math.cos(a), math.sin(a))
            tube3(c - X * L / 2 + d * r * 0.85, c + d * (r * 1.02) - X * L * 0.1, 0.004, "RopeB", segs=4)
            tube3(c + d * (r * 1.02) - X * L * 0.1, c + X * L / 2 + d * r * 0.73, 0.004, "RopeB", segs=4)
        for e in (-L * 0.3, L * 0.3):
            box((x + e, FY + 0.05, z), (0.03, 0.12, r * 1.7), "PostWH", bevel=0.005)
    gx, gz = 0.78, 0.45
    for s in (-1, 1):
        box((gx + s * 0.2, FY + 0.27, gz), (0.035, 0.54, 0.035), "PostW", bevel=0.005)
        box((gx + s * 0.2, FY + 0.02, gz), (0.05, 0.04, 0.24), "PostWH", bevel=0.005)
    box((gx, FY + 0.55, gz), (0.52, 0.045, 0.045), "PostWH", bevel=0.006)
    tlathe([(0.14, -0.04), (0.15, -0.04), (0.15, 0.0), (0.13, 0.012), (0.04, 0.02), (0.03, 0.045), (0.001, 0.05)], V3(gx, FY + 0.32, gz), Z, "Brass", segs=28)
    for s in (-1, 1):
        tube3(V3(gx + s * 0.07, FY + 0.44, gz), V3(gx + s * 0.07, FY + 0.54, gz), 0.005, "RopeB", segs=5)
    box((0, 1.72, hz + 0.02), (0.92, 0.2, 0.03), "BoardW", bevel=0.01)
    text_mesh("ANGKLUNG", V3(0, 1.72, hz + 0.036), X, Y, Z, 0.13, 0.008, "SignCream")


def angklung(i):
    """One angklung hanging from the rail (origin on the rail), smaller and higher from left to right."""
    k = 1 - 0.055 * i

    def build(rng):
        w = 0.17 * k
        y1, y0 = -0.045, -0.045 - 0.56 * k
        for x in (-w / 2, 0.012, w / 2):
            bamboo(V3(x, y0, 0), V3(x, y1, 0), 0.0055, 1, "BamDark", "BamNode", segs=6)
        for yy in (y1 - 0.012, y0 + 0.2 * k):
            bamboo(V3(-w / 2 - 0.012, yy, 0), V3(w / 2 + 0.012, yy, 0), 0.005, 1, "BamDark", "BamNode", segs=6)
        # base tube
        tlathe([(0.001, 0.0), (0.017 * k, 0.0), (0.017 * k, w + 0.05), (0.001, w + 0.05)], V3(-w / 2 - 0.025, y0, 0), X, "BamLight", segs=12)
        for x, L, r in ((-w * 0.27, 0.47 * k, 0.021 * k), (w * 0.26, 0.3 * k, 0.017 * k)):
            b = V3(x, y0 + 0.022, 0)
            half = L * 0.45
            tlathe([(0.001, 0.0), (r, 0.0), (r, half)], b, Y, "BamLight", segs=14)
            # upper half cut open like a tongue
            rows = []
            for yy in (half, half + 0.03, L):
                a0 = math.radians(80 if yy > half else 178)
                rows.append([b + V3(math.sin(-a0 + 2 * a0 * j / 8) * r, yy, -math.cos(-a0 + 2 * a0 * j / 8) * r) for j in range(9)])
            surf(rows, "BamLight", -Z)
            surf([[p + V3((b.x - p.x) * 0.16, 0, (b.z - p.z) * 0.16) for p in row] for row in rows], "BamDark", Z)
            tlathe([(r * 1.02, half * 0.5 - 0.004), (r * 1.1, half * 0.5), (r * 1.02, half * 0.5 + 0.004)], b, Y, "BamNode", segs=14)
        for s in (-1, 1):
            tlathe([(0.009, -0.01), (0.011, 0.0), (0.009, 0.01)], V3(s * w / 2, y1 - 0.012, 0), Y, "RopeB", segs=8)
        polytube([V3(-0.02, y1 - 0.01, 0), V3(-0.012, 0.022, 0.0), V3(0.012, 0.022, 0.0), V3(0.02, y1 - 0.01, 0)], 0.004, "RopeB")
        for t in range(3):
            a = -0.5 + 0.5 * t
            tube3(V3(-w / 2 - 0.012, y1 - 0.01, 0), V3(-w / 2 - 0.02 + 0.02 * a, y1 - 0.09, 0.012 * a), 0.0035, ["TailRed", "PetalY", "Pine"][t], segs=5)
    return build


def saung(rng):
    """Tea-garden hut on stilts: slatted floor, rail on three sides, thatch, low table with a teapot. Steps on +z."""
    hx, hz, FY = 0.62, 0.5, 0.42
    for x in (-hx, hx):
        for z in (-hz, hz):
            bamboo(V3(x, -0.6, z), V3(x, 1.44, z), 0.036, 5, "BamLight", "BamNode", segs=12)
            tlathe([(0.04, -0.035), (0.043, 0), (0.04, 0.035)], V3(x, FY - 0.04, z), Y, "RopeB", segs=12)
            tlathe([(0.04, -0.03), (0.043, 0), (0.04, 0.03)], V3(x, 1.38, z), Y, "RopeB", segs=12)
    for z in (-hz, 0, hz):
        bamboo(V3(-hx - 0.1, FY - 0.045, z), V3(hx + 0.1, FY - 0.045, z), 0.026, 4, "BamDark", "BamNode")
    n = 20
    for i in range(n):
        x = -hx - 0.05 + (2 * hx + 0.1) * (i + 0.5) / n
        box((x, FY - 0.008, 0), ((2 * hx + 0.1) / n - 0.006, 0.022, 2 * hz + 0.14), "BamSlatV", bevel=0.004)
    for yy in (FY + 0.18, FY + 0.32):
        for s in (-1, 1):
            bamboo(V3(s * hx, yy, -hz), V3(s * hx, yy, hz), 0.017, 3, "BamLight", "BamNode")
        bamboo(V3(-hx, yy, -hz), V3(hx, yy, -hz), 0.017, 4, "BamLight", "BamNode")
    for i in range(9):
        x = -hx + 0.13 * (i + 1) - 0.03
        beam(V3(x, FY, -hz), V3(x, FY + 0.32, -hz), 0.016, 0.016, "BamDark")
    for z in (-hz, hz):
        bamboo(V3(-hx - 0.12, 1.4, z), V3(hx + 0.12, 1.4, z), 0.026, 4, "BamLight", "BamNode")
    thatch(hx + 0.24, [(0.0, 1.98), (0.36, 1.66), (hz + 0.3, 1.36)], rng, tones=("Thatch0", "Thatch1"))
    for s in (-1, 1):
        for a, b in (((s * hx, 1.42, 0), (s * hx, 1.93, 0)),):
            bamboo(V3(*a), V3(*b), 0.022, 2, "BamLight", "BamNode")
        bamboo(V3(s * hx, 1.4, -hz), V3(s * hx, 1.4, hz), 0.022, 3, "BamLight", "BamNode")
    # table, tea, cushions
    box((0, FY + 0.15, -0.05), (0.42, 0.024, 0.3), "Shelf", bevel=0.006)
    for x in (-0.17, 0.17):
        for z in (-0.16, 0.06):
            box((x, FY + 0.07, z), (0.026, 0.14, 0.026), "PostW", bevel=0.003)
    c = V3(0.05, FY + 0.162, -0.08)
    tlathe([(0.001, 0), (0.03, 0), (0.046, 0.026), (0.036, 0.055), (0.018, 0.062), (0.008, 0.068), (0.008, 0.078), (0.001, 0.082)], c, Y, "Teapot", segs=16)
    polytube([c + V3(0.04, 0.025, 0), c + V3(0.065, 0.035, 0), c + V3(0.075, 0.055, 0)], 0.007, "Teapot", r_end=0.004)
    polytube([c + V3(-0.04, 0.045, 0), c + V3(-0.068, 0.045, 0), c + V3(-0.066, 0.018, 0), c + V3(-0.042, 0.014, 0)], 0.004, "Teapot")
    for x, z in ((-0.1, -0.12), (-0.08, 0.03), (0.13, 0.04)):
        tlathe([(0.001, 0), (0.012, 0), (0.018, 0.026), (0.015, 0.026), (0.001, 0.018)], V3(x, FY + 0.162, z), Y, "Cup", segs=12)
    for x, z in ((-0.4, -0.05), (0.4, -0.05), (0.0, 0.3)):
        box((x, FY + 0.03, z), (0.22, 0.05, 0.22), "Cushion", bevel=0.02)
    for k in range(3):
        box((0, FY - 0.1 - 0.13 * k, hz + 0.16 + 0.12 * k), (0.42, 0.03, 0.12), "BamSlat", bevel=0.006)
        for s in (-1, 1):
            box((s * 0.18, FY - 0.32 - 0.1 * k, hz + 0.16 + 0.12 * k), (0.03, 0.42, 0.03), "BamDark")


BRL = 6.9


def jembatan(rng):
    """Arched bamboo footbridge along +x, deck from (0, 0.05) to (BRL, 0.05), crown 0.47."""
    def y(x):
        return 0.05 + 0.42 * math.sin(math.pi * x / BRL)
    n = 56
    for i in range(n):
        x = BRL * (i + 0.5) / n
        sl = 0.42 * math.pi / BRL * math.cos(math.pi * x / BRL)
        t = V3(1, sl, 0).normalized()
        tbox(V3(x, y(x) - 0.012 + rng.uniform(-0.002, 0.002), rng.uniform(-0.012, 0.012)), t, V3(-t.y, t.x, 0), Z, (BRL / n - 0.008, 0.026, 1.02 + rng.uniform(-0.03, 0.03)),
             rng.choice(["BamSlatV", "BamSlatV", "FloorW"]), 0.005)
    for z in (-0.38, 0.0, 0.38):
        polytube([V3(BRL * k / 16, y(BRL * k / 16) - 0.055, z) for k in range(17)], 0.036, "BamDark", segs=8, cap=True)
    np_ = 9
    for i in range(np_ + 1):
        x = BRL * i / np_
        for s in (-1, 1):
            z = s * 0.49
            bamboo(V3(x, y(x) - 0.08, z), V3(x, y(x) + 0.6, z), 0.026, 2, "BamLight", "BamNode")
            tlathe([(0.03, -0.022), (0.033, 0), (0.03, 0.022)], V3(x, y(x) + 0.53, z), Y, "RopeB", segs=10)
            if i < np_:
                x2 = BRL * (i + 1) / np_
                bamboo(V3(x, y(x) + 0.53, z), V3(x2, y(x2) + 0.53, z), 0.02, 2, "BamLight", "BamNode", segs=8)
                bamboo(V3(x, y(x) + 0.28, z), V3(x2, y(x2) + 0.28, z), 0.015, 2, "BamLight", "BamNode", segs=8)
                bamboo(V3(x, y(x) + 0.05, z), V3(x2, y(x2) + 0.5, z), 0.012, 1, "BamDark", "BamNode", segs=6)
    for x in (1.35, 2.75, 4.15, 5.55):
        for s in (-1, 1):
            bamboo(V3(x + 0.0, -2.5, s * 0.58), V3(x, y(x) - 0.06, s * 0.36), 0.05, 5, "BamDark", "BamNode")
        bamboo(V3(x, y(x) - 0.1, -0.5), V3(x, y(x) - 0.1, 0.5), 0.034, 2, "BamDark", "BamNode")
        for s in (-1, 1):
            bamboo(V3(x, -1.5, s * 0.5), V3(x, y(x) - 0.12, -s * 0.36), 0.024, 3, "BamLight", "BamNode")


def dek(rng):
    """Crater lookout, 1.3 x 1.0, rail on -z and ±x, open to +z."""
    for i in range(12):
        box((-0.65 + 1.3 * (i + 0.5) / 12, 0.02, 0), (1.3 / 12 - 0.007, 0.03, 1.0), "FloorW", bevel=0.004)
    for x in (-0.6, 0, 0.6):
        box((x, -0.03, 0), (0.05, 0.07, 0.98), "PostWH", bevel=0.005)
        for z in (-0.44, 0.44):
            box((x, -0.55, z), (0.055, 1.04, 0.055), "PostW", bevel=0.005)
    pts = [(-0.62, 0.46), (-0.62, 0), (-0.62, -0.46), (0, -0.46), (0.62, -0.46), (0.62, 0), (0.62, 0.46)]
    for x, z in pts:
        box((x, 0.26, z), (0.045, 0.5, 0.045), "PostW", bevel=0.006)
        box((x, 0.52, z), (0.06, 0.02, 0.06), "PostW", bevel=0.006)
    for a, b in zip(pts, pts[1:]):
        for yy in (0.46, 0.3, 0.15):
            beam(V3(a[0], yy, a[1]), V3(b[0], yy, b[1]), 0.026, 0.03, "PostWH", bevel=0.004)
    # brass viewer
    cyl(V3(0.3, 0.03, -0.3), Y, 0.022, 0.34, "Steel", segs=10)
    tlathe([(0.03, -0.09), (0.034, -0.02), (0.045, 0.09), (0.036, 0.09)], V3(0.3, 0.42, -0.3), V3(0, -0.15, -1).normalized(), "Brass", segs=14, cap=True)


def papan(rng):
    """Photo board; three photo fields 0.4 x 0.52 (filled by code) at x -0.46/0/0.46, y 0.72, z 0.035."""
    for s in (-1, 1):
        box((s * 0.78, 0.62, 0), (0.07, 1.24, 0.07), "PostW", bevel=0.008)
        tlathe([(0.07, 0), (0.08, 0.02), (0.06, 0.08), (0.001, 0.08)], V3(s * 0.78, 0, 0), Y, "Stone1", segs=12)
    box((0, 0.76, 0), (1.5, 0.76, 0.04), "BoardW", bevel=0.006)
    for x in (-0.46, 0, 0.46):
        box((x, 0.7, 0.022), (0.44, 0.56, 0.016), "PostWH", bevel=0.006)
        box((x, 0.7, 0.031), (0.4, 0.52, 0.006), "Photo")
    text_mesh("PULANG MANGGUNG", V3(0, 1.055, 0.022), X, Y, Z, 0.095, 0.008, "SignCream")
    for s in (-1, 1):
        t = V3(0, 0.42, s).normalized()
        n = V3(0, 1, -0.42 * s).normalized()
        for k in range(4):
            c = V3(0, 1.36, 0) + t * -1 * 0 + V3(0, -0.42, s).normalized() * (0.04 + 0.075 * k) + V3(0, 1, 0.42 * s).normalized() * (0.016 - 0.0 * k)
            tbox(c, X, V3(0, -0.42, s).normalized(), V3(0, 1, 0.42 * s).normalized(), (1.78, 0.09, 0.014), "RoofTile" if k % 2 else "RoofTile2", 0.004)
    box((0, 1.375, 0), (1.82, 0.03, 0.05), "RoofTile2", bevel=0.01)


def lampu(rng):
    tlathe([(0.001, 0), (0.075, 0), (0.078, 0.03), (0.05, 0.06), (0.04, 0.16), (0.045, 0.18), (0.024, 0.21), (0.02, 0.7), (0.027, 0.72), (0.02, 0.74), (0.016, 1.24), (0.03, 1.26), (0.012, 1.29)],
           V3(0, 0, 0), Y, "Steel", segs=16)
    for s in (-1, 1):
        polytube([V3(0, 1.1, 0), V3(s * 0.06, 1.17, 0), V3(s * 0.12, 1.15, 0), V3(s * 0.12, 1.1, 0), V3(s * 0.09, 1.09, 0)], 0.007, "Steel")
    tlathe([(0.03, 0), (0.05, 0.02), (0.03, 0.03)], V3(0, 1.28, 0), Y, "Steel", segs=14)
    tlathe([(0.02, 0.18), (0.075, 0.15), (0.055, 0.19), (0.02, 0.215), (0.008, 0.25), (0.001, 0.25)], V3(0, 1.29, 0), Y, "Steel", segs=16)


def lampu_kaca(rng):
    tlathe([(0.03, 0.02), (0.06, 0.07), (0.066, 0.11), (0.05, 0.155), (0.02, 0.17)], V3(0, 1.29, 0), Y, "Glow", segs=16)


def meja(rng):
    tlathe([(0.001, 0), (0.1, 0), (0.1, 0.015), (0.02, 0.03), (0.016, 0.38), (0.05, 0.4), (0.001, 0.4)], V3(0, 0, 0), Y, "Steel", segs=16)
    tlathe([(0.001, 0), (0.2, 0), (0.205, 0.01), (0.2, 0.022), (0.001, 0.022)], V3(0, 0.4, 0), Y, "Shelf", segs=28)
    cyl(V3(0, 0.42, 0), Y, 0.012, 0.75, "PostW", segs=8)
    n = 8
    for k in range(n):
        a0, a1 = k * math.tau / n, (k + 1) * math.tau / n
        m = "Umbrella" if k % 2 else "Stripe"
        top = V3(0, 1.22, 0)
        e = [V3(math.cos(a) * 0.52, 1.04, math.sin(a) * 0.52) for a in (a0, a1)]
        mid = [V3(math.cos(a) * 0.27, 1.155, math.sin(a) * 0.27) for a in (a0, a1)]
        out = V3(math.cos((a0 + a1) / 2), 1.5, math.sin((a0 + a1) / 2))
        for dy, sg in ((0, 1), (-0.005, -1)):
            d = Y * dy
            poly([top + d, mid[0] + d, mid[1] + d], m, out * sg)
            poly([mid[0] + d, e[0] + d, e[1] + d, mid[1] + d], m, out * sg)
            v = V3(out.x, 0, out.z)
            poly([e[0] + d, e[1] + d, e[1] + d - Y * 0.045, (e[0] + e[1]) / 2 + d - Y * 0.065, e[0] + d - Y * 0.045], m, v * sg)
    ball((0, 1.235, 0), 0.018, "Brass")
    for k in range(2):
        s = 1 if k else -1
        x = s * 0.34
        tlathe([(0.001, 0), (0.105, 0), (0.11, 0.01), (0.1, 0.024), (0.001, 0.024)], V3(x, 0.24, 0), Y, "Shelf", segs=20)
        for q in range(4):
            a = q * math.pi / 2 + math.pi / 4
            tube3(V3(x + math.cos(a) * 0.11, 0, math.sin(a) * 0.11), V3(x + math.cos(a) * 0.06, 0.24, math.sin(a) * 0.06), 0.008, "Steel", segs=6)
        polytube([V3(x + s * 0.09, 0.25, -0.09), V3(x + s * 0.12, 0.46, -0.07), V3(x + s * 0.13, 0.5, 0), V3(x + s * 0.12, 0.46, 0.07), V3(x + s * 0.09, 0.25, 0.09)], 0.008, "Steel")
        tlathe([(0.001, 0), (0.03, 0), (0.032, 0.004), (0.001, 0.004)], V3(s * 0.1, 0.422, 0.05 * s), Y, "Cup", segs=14)
        tlathe([(0.001, 0.004), (0.012, 0.004), (0.019, 0.03), (0.016, 0.03), (0.001, 0.022)], V3(s * 0.1, 0.422, 0.05 * s), Y, "Cup", segs=12)


def pot(rng):
    tlathe([(0.001, 0), (0.085, 0), (0.1, 0.02), (0.13, 0.17), (0.145, 0.175), (0.145, 0.2), (0.125, 0.2), (0.12, 0.17), (0.001, 0.17)], V3(0, 0, 0), Y, "Clay", segs=20)
    ball((0, 0.27, 0), 0.12, "LeafDark", sub=2, squash=(1, 0.85, 1), rng=rng, rough=0.08)
    for k in range(120):
        d = V3(rng.gauss(0, 1), abs(rng.gauss(0.2, 0.9)), rng.gauss(0, 1)).normalized()
        daun(V3(0, 0.27, 0) + V3(d.x, d.y * 0.85, d.z) * 0.118, d, 0.05, rng.choice(["Leaf", "LeafLight", "LeafDark"]), rng)
    for k in range(26):
        d = V3(rng.gauss(0, 1), abs(rng.gauss(0.5, 0.8)), rng.gauss(0, 1)).normalized()
        kembang(V3(0, 0.28, 0) + V3(d.x, d.y * 0.9, d.z) * 0.14, d, 0.022, rng.choice(["Pink2", "PetalR", "Pink0"]), "Eye")


# =========================================================== stasiun & panggung
def glow_ring(shop, C, r, a0, a1, n, y0, y1, acc):
    """Curved ribbon window on a round wing (angles from +z towards +x, degrees)."""
    for i in range(n):
        a = math.radians(a0 + (a1 - a0) * (i + 0.5) / n)
        d = V3(math.sin(a), 0, math.cos(a))
        pane(shop, C + d * (r + 0.007) + Y * (y0 + y1) / 2, V3(d.z, 0, -d.x), d, r * math.radians(abs(a1 - a0) / n), y1 - y0)
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        d = V3(math.sin(a), 0, math.cos(a))
        tbox(C + d * (r + 0.012) + Y * (y0 + y1) / 2, V3(d.z, 0, -d.x), Y, d, (0.022, y1 - y0 + 0.02, 0.034), "Steel", 0.002)
    for yy, m, h, dd in ((y0 - 0.015, "Stone1", 0.03, 0.07), (y0 + (y1 - y0) * 0.7, "Steel", 0.016, 0.036), (y1 + 0.012, acc, 0.024, 0.06)):
        for i in range(n * 2):
            a = math.radians(a0 + (a1 - a0) * (i + 0.5) / (n * 2))
            d = V3(math.sin(a), 0, math.cos(a))
            tbox(C + d * (r + dd / 2 - 0.01) + Y * yy, V3(d.z, 0, -d.x), Y, d, (r * math.radians(abs(a1 - a0) / (n * 2)) + 0.012, h, dd), m)


def stasiun(rng):
    """Stasiun Bandung, art deco. Station frame: +z to the rail, platform edge z 0.55, floor y 0.18.
    An open vaulted passage (x -0.42..0.42) runs through the middle and frames the garden."""
    FL, Z0, Z1, WH = 0.18, -1.6, -0.35, 1.36
    zc = (Z0 + Z1) / 2
    # platform: core, coping stones, tiled floor, safety line
    box((0, 0.07, 0.09), (3.86, 0.2, 0.86), "Stone2")
    n = 15
    for i in range(n):
        x = -1.95 + 3.9 * (i + 0.5) / n
        box((x, 0.09, 0.5), (3.9 / n - 0.008, 0.18, 0.1), rng.choice(["Stone0", "Stone1"]), bevel=0.008)
    for i in range(26):
        for k in range(5):
            box((-1.93 + 3.86 * (i + 0.5) / 26, 0.172, -0.33 + 0.78 * (k + 0.5) / 5), (3.86 / 26 - 0.005, 0.016, 0.78 / 5 - 0.005),
                "TileFloor" if (i + k) % 4 else "Terra", bevel=0.002)
    box((0, 0.181, 0.4), (3.8, 0.003, 0.035), "PetalY")
    # floor of the passage and wings
    box((0, 0.07, zc), (2.0, 0.2, Z1 - Z0), "Stone2")
    for i in range(6):
        for k in range(9):
            box((-0.42 + 0.84 * (i + 0.5) / 6, 0.172, Z0 + (Z1 - Z0) * (k + 0.5) / 9), (0.136, 0.016, (Z1 - Z0) / 9 - 0.004),
                "SignCream" if (i + k) % 2 else "Terra", bevel=0.002)
    for k, (d, h) in enumerate(((0.14, 0.12), (0.28, 0.06))):
        box((0, h / 2, Z0 - d + 0.07), (1.1 + 0.16 * k, h, 0.14), "Stone1", bevel=0.01)
    # wings: straight part and round end
    r = (Z1 - Z0) / 2
    for s in (-1, 1):
        C = V3(s * 1.1, 0, zc)
        box((s * 0.76, (FL + WH) / 2, zc), (0.68, WH - FL, Z1 - Z0), "Cream")
        tlathe([(r + 0.02, 0.0), (r + 0.02, 0.24), (0.001, 0.24)], C, Y, "Stone2", segs=48, smooth=False)
        tlathe([(r, 0.2), (r, WH)], C, Y, "Cream", segs=56)
        for z, nz in ((Z1, 1), (Z0, -1)):
            box((s * 0.76, 0.12, z + nz * 0.008), (0.68, 0.24, 0.03), "Stone2")
        for yy, hh, dd, m in ((0.3, 0.05, 0.012, "Terra"), (1.12, 0.012, 0.012, "Terra"), (1.16, 0.012, 0.012, "Terra"), (1.2, 0.012, 0.012, "Terra"), (WH, 0.07, 0.05, "Terra")):
            ring((C.x, C.z), r, yy - hh / 2, yy + hh / 2, m, dd, 56)
            for z, nz in ((Z1, 1), (Z0, -1)):
                box((s * 0.76, yy, z + nz * (dd / 2 - 0.005)), (0.68, hh, dd + 0.01), m)
        tlathe([(r + 0.03, WH + 0.03), (r - 0.06, WH + 0.035), (0.001, WH + 0.04)], C, Y, "RoofGrey", segs=48, smooth=False)
        box((s * 0.76, WH + 0.02, zc), (0.68, 0.035, Z1 - Z0 - 0.04), "RoofGrey")
        a0, a1 = (12, 168) if s > 0 else (-12, -168)
        glow_ring("Stasiun", C, r, a0, a1, 9, 0.46, 1.04, "Terra")
        for z, nz in ((Z1, 1), (Z0, -1)):
            pane("Stasiun", (s * 0.82, 0.75, z + nz * 0.006), X * nz, Z * nz, 0.26, 0.58)
            for dx in (-0.13, 0, 0.13):
                box((s * 0.82 + dx, 0.75, z + nz * 0.014), (0.02, 0.6, 0.03), "Steel", bevel=0.002)
            for yy in (0.45, 0.87, 1.05):
                box((s * 0.82, yy, z + nz * 0.016), (0.3, 0.022, 0.036), "Steel" if yy == 0.87 else "Terra", bevel=0.002)
        for k in range(5):
            a = rng.uniform(0, 6.28)
            potted_plant((C.x + math.cos(a) * 0.36, WH + 0.04, C.z + math.sin(a) * 0.36), rng, 1.0)
        # ticket windows and tiled dado in the passage
        xw = s * 0.424
        for k in range(12):
            for j in range(3):
                tbox(V3(xw, 0.24 + j * 0.1, Z0 + (Z1 - Z0) * (k + 0.5) / 12), Z, Y, X * -s, ((Z1 - Z0) / 12 - 0.005, 0.094, 0.012),
                     ("Pine", "Pine", "SignCream")[j] if (k + j) % 5 else "Brass", 0.002)
        pane("Stasiun", (s * 0.417, 0.74, zc), Z * -s, X * -s, 0.42, 0.3)
        for dz in (-0.22, 0, 0.22):
            box((s * 0.41, 0.74, zc + dz), (0.02, 0.34, 0.02), "Brass")
        for yy in (0.57, 0.91):
            box((s * 0.4, yy, zc), (0.05 if yy < 0.6 else 0.024, 0.024, 0.5), "Shelf", bevel=0.003)
    # centre block: vault, facades with an arch, clock, stepped crest
    ra, ys, top = 0.42, 0.98, 1.92
    arc = [(math.cos(math.pi * k / 20) * ra, ys + math.sin(math.pi * k / 20) * ra) for k in range(21)]
    zf, zb = Z1 + 0.06, Z0 - 0.06
    surf([[V3(x, y, zf) for x, y in arc], [V3(x, y, zb) for x, y in arc]], "Blush", -Y)
    for s in (-1, 1):
        tbox(V3(s * 0.51, (FL + top) / 2, zc), X, Y, Z, (0.18, top - FL, zf - zb), "Cream")
    for z, nz in ((zf, Z), (zb, -Z)):
        surf([[V3(x, y, z) for x, y in arc], [V3(x, top, z) for x, _ in arc]], "Cream", nz, smooth=False)
        for k in range(20):
            a = math.pi * (k + 0.5) / 20
            d = V3(math.cos(a), math.sin(a), 0)
            tbox(V3(0, ys, z) + d * (ra + 0.035) + nz * 0.012, V3(-d.y, d.x, 0), d, nz, (ra * math.pi / 20 + 0.004, 0.075, 0.035), "Terra" if k % 2 else "SignCream", 0.003)
        for s in (-1, 1):
            tbox(V3(s * 0.455, (0.24 + ys) / 2, z) + nz * 0.012, X, Y, nz, (0.07, ys - 0.24, 0.035), "Terra", 0.004)
            for k in range(3):
                tbox(V3(s * (0.36 + k * 0.075), 1.72 + 0.09 * (1 - k), z) + nz * 0.02, X, Y, nz, (0.03, 0.5, 0.05), "Terra", 0.006)
        c = V3(0, 1.72, z)
        tlathe([(0.001, 0.0), (0.2, 0.0), (0.2, 0.035), (0.172, 0.04), (0.172, 0.026)], c, nz, "Brass", segs=36, smooth=False)
        DIALS.setdefault("Stasiun", []).append((c + nz * 0.026, nz))
        e = Y.cross(nz)
        for h in range(12):
            t = h * math.tau / 12
            d = e * math.sin(t) + Y * math.cos(t)
            tbox(c + nz * 0.032 + d * 0.116, d.cross(nz), d, nz, (0.009, 0.03 if h % 3 == 0 else 0.016, 0.003), "Steel")
        for t, L, ww in ((math.radians(305), 0.066, 0.013), (math.radians(54), 0.1, 0.009)):
            d = e * math.sin(t) + Y * math.cos(t)
            tbox(c + nz * 0.035 + d * (L / 2 - 0.01), d.cross(nz), d, nz, (ww, L, 0.004), "Steel")
    box((0, top + 0.03, zc), (1.28, 0.06, zf - zb + 0.08), "Terra", bevel=0.01)
    for k, (w, h) in enumerate(((0.96, 0.13), (0.64, 0.25), (0.34, 0.36))):
        box((0, top + 0.06 + h / 2, zc), (w, h, zf - zb - 0.12 - 0.16 * k), "Cream", bevel=0.008)
        box((0, top + 0.06 + h, zc), (w + 0.03, 0.022, zf - zb - 0.09 - 0.16 * k), "Terra", bevel=0.005)
    tlathe([(0.02, 0), (0.012, 0.08), (0.03, 0.12), (0.006, 0.17), (0.003, 0.42), (0.001, 0.42)], V3(0, top + 0.43, zc), Y, "Brass", segs=12)
    # canopy over the platform: thin slab with round ends on V posts
    yc, z0, z1 = 1.3, -0.33, 0.52
    zm, rr = (z0 + z1) / 2, (z1 - z0) / 2
    box((0, yc, zm), (2.9, 0.05, z1 - z0), "Cream", bevel=0.006)
    for s in (-1, 1):
        tlathe([(0.001, -0.025), (rr, -0.025), (rr, 0.025), (0.001, 0.025)], V3(s * 1.45, yc, zm), Y, "Cream", segs=40, smooth=False)
        ring((s * 1.45, zm), rr, yc - 0.045, yc + 0.045, "Terra", 0.012, 40)
    box((0, yc, z1 + 0.004), (2.9, 0.09, 0.02), "Terra")
    for x in (-1.45, -0.62, 0.62, 1.45):
        tlathe([(0.055, 0), (0.06, 0.03), (0.03, 0.08), (0.022, 0.1), (0.022, 0.72)], V3(x, FL, 0.2), Y, "Pine", segs=16)
        for s in (-1, 1):
            tube3(V3(x, FL + 0.7, 0.2), V3(x + s * 0.24, yc - 0.03, 0.2), 0.016, "Pine")
            tube3(V3(x, FL + 0.7, 0.2), V3(x, yc - 0.03, 0.2 + s * 0.22), 0.012, "Pine")
        tlathe([(0.03, 0), (0.034, 0.02), (0.026, 0.035)], V3(x, FL + 0.69, 0.2), Y, "Brass", segs=14)
    for x in (-1.05, 0, 1.05):
        tube3(V3(x, yc - 0.03, 0.08), V3(x, yc - 0.14, 0.08), 0.005, "Steel", segs=6)
        tlathe([(0.012, 0.0), (0.075, -0.035), (0.07, -0.035), (0.01, -0.01)], V3(x, yc - 0.13, 0.08), Y, "Pine", segs=18)
    # name board standing on the canopy
    box((0, yc + 0.17, z1 - 0.05), (1.5, 0.24, 0.035), "Terra", bevel=0.008)
    for yy in (yc + 0.065, yc + 0.275):
        box((0, yy, z1 - 0.03), (1.46, 0.012, 0.012), "Brass")
    text_mesh("BANDUNG", V3(0, yc + 0.17, z1 - 0.032), X, Y, Z, 0.2, 0.012, "SignCream")
    for x in (-1.25, 1.25):
        planks(x, FL, -0.2, rng)
    for x in (-1.82, 1.82):
        potted_plant((x, FL, -0.12), rng, 1.7)


def planks(x, y, z, rng):
    """Small platform bench, back to the wall."""
    for k in range(3):
        box((x, y + 0.2, z + 0.055 * k), (0.62, 0.018, 0.048), "FloorW", bevel=0.004)
    for k in range(2):
        box((x, y + 0.3 + 0.08 * k, z - 0.03), (0.62, 0.05, 0.018), "FloorW", bevel=0.004)
    for s in (-1, 1):
        box((x + s * 0.25, y + 0.1, z + 0.055), (0.03, 0.2, 0.16), "Steel", bevel=0.004)
        box((x + s * 0.25, y + 0.3, z - 0.045), (0.025, 0.22, 0.015), "Steel", bevel=0.003)


def papan_salam(rng):
    """Carved greeting arch between the station and the garden (posts at x +-0.62)."""
    for s in (-1, 1):
        tlathe([(0.075, 0), (0.08, 0.03), (0.055, 0.09), (0.001, 0.09)], V3(s * 0.62, 0, 0), Y, "Stone1", segs=14)
        bamboo(V3(s * 0.62, 0.05, 0), V3(s * 0.62, 1.5, 0), 0.036, 5, "BamLight", "BamNode")
        for yy in (1.12, 1.38):
            tlathe([(0.04, -0.025), (0.046, 0), (0.04, 0.025)], V3(s * 0.62, yy, 0), Y, "RopeB", segs=12)
    for yy in (1.12, 1.38):
        bamboo(V3(-0.78, yy, 0), V3(0.78, yy, 0), 0.026, 5, "BamLight", "BamNode")
    box((0, 1.25, 0), (1.14, 0.19, 0.03), "Terra", bevel=0.006)
    text_mesh("WILUJENG SUMPING", V3(0, 1.25, 0.015), X, Y, Z, 0.092, 0.008, "SignCream")
    text_mesh("WILUJENG SUMPING", V3(0, 1.25, -0.015), -X, Y, -Z, 0.092, 0.008, "SignCream")
    # little ijuk roof
    for s in (-1, 1):
        for k in range(4):
            d = V3(0, -0.5, s).normalized()
            nn = V3(0, 1, 0.5 * s).normalized()
            tbox(V3(0, 1.62, 0) + d * (0.04 + 0.06 * k) - nn * 0.004 * k, X, d, nn, (1.62 + 0.03 * k, 0.085, 0.018), "Ijuk1" if k % 2 else "Ijuk0", 0.004)
    box((0, 1.635, 0), (1.66, 0.035, 0.05), "Ijuk0", bevel=0.01)


def bendera(c, d, h, m0, m1):
    """Tall curved bamboo pole leaning along d, with a narrow festival banner."""
    c, d = V3(*c), Vector(d).normalized()
    pts = []
    for k in range(15):
        t = k / 14
        pts.append(c + Y * (h * (t - 0.12 * max(0, t - 0.55) ** 2 * 5)) + d * (0.42 * max(0, t - 0.35) ** 2))
    polytube(pts, 0.017, "BamLight", segs=8, r_end=0.005)
    e = d.cross(Y)
    rows = [[], []]
    for k in range(3, 14):
        p = pts[k]
        w = 0.13 * (1 - 0.35 * (k - 3) / 10)
        sway = e * 0.02 * math.sin(k * 0.9)
        rows[0].append(p + d * 0.018 + sway)
        rows[1].append(p + d * (0.018 + w) + sway * 1.6 - Y * 0.03)
    for off, wn in ((0.0016, e), (-0.0016, -e)):
        surf([[q + e * off for q in rows[0]], [q + e * off for q in rows[1]]], m0, wn)
        surf([[a.lerp(b, 0.8) + e * off * 2 for a, b in zip(*rows)], [b + e * off * 2 for b in rows[1]]], m1, wn)
    tip = pts[-1]
    tlathe([(0.001, 0), (0.016, -0.02), (0.02, -0.05), (0.006, -0.08), (0.012, -0.12), (0.001, -0.14)], tip, Y, "Brass", segs=10)


def panggung_tari(rng):
    """Small round dance stage, floor y 0.14, radius 0.78. The middle stays empty: two scarves dance there (code)."""
    n = 22
    for k in range(n):
        a = (k + 0.5) * math.tau / n
        d = V3(math.cos(a), 0, math.sin(a))
        tbox(d * 0.75 + Y * 0.05, V3(-d.z, 0, d.x), Y, d, (0.75 * math.tau / n - 0.004, 0.14, 0.1), rng.choice(["Stone0", "Stone1"]), 0.012)
    cyl(V3(0, 0, 0), Y, 0.72, 0.125, "Shelf", segs=40)
    # planks cut to the circle
    np_ = 17
    for k in range(np_):
        z = -0.7 + 1.4 * (k + 0.5) / np_
        w = 2 * math.sqrt(max(0.01, 0.71 ** 2 - z * z))
        box((0, 0.132, z), (w, 0.016, 1.4 / np_ - 0.005), "FloorW", bevel=0.003)
    # inlaid ring: eight-petal flower and border of red and gold tiles
    for k in range(48):
        a = (k + 0.5) * math.tau / 48
        d = V3(math.cos(a), 0, math.sin(a))
        tbox(d * 0.735 + Y * 0.134, V3(-d.z, 0, d.x), Y, d, (0.735 * math.tau / 48 - 0.004, 0.018, 0.07), "Terra" if k % 2 else "PetalY", 0.003)
    for k in range(8):
        a = k * math.tau / 8
        d = V3(math.cos(a), 0, math.sin(a))
        e = V3(-d.z, 0, d.x)
        for (r0, r1, w, m, y) in ((0.1, 0.42, 0.075, "Terra", 0.1415), (0.16, 0.36, 0.042, "PetalY", 0.1425)):
            pts = [d * r0 + Y * y]
            for t in (0.25, 0.5, 0.75):
                pts.append(d * (r0 + (r1 - r0) * t) + e * w * math.sin(math.pi * t) + Y * y)
            pts.append(d * r1 + Y * y)
            for t in (0.75, 0.5, 0.25):
                pts.append(d * (r0 + (r1 - r0) * t) - e * w * math.sin(math.pi * t) + Y * y)
            poly(pts, m, Y)
    cyl(V3(0, 0.14, 0), Y, 0.075, 0.003, "PetalY", segs=20)
    # banners at the four corners
    for k, (m0, m1) in enumerate((("AwnTerra", "PetalY"), ("AwnPine", "PetalY"), ("AwnTerra", "PetalY"), ("AwnPine", "PetalY"))):
        a = math.pi / 4 + k * math.pi / 2
        d = V3(math.cos(a), 0, math.sin(a))
        tlathe([(0.05, 0), (0.055, 0.03), (0.03, 0.1), (0.001, 0.1)], d * 0.9, Y, "Stone1", segs=12)
        bendera(d * 0.9, d, 1.75, m0, m1)
    # a child's dance things at the edge: open chest with a folded scarf, flower crown, little kendang
    c = V3(-0.42, 0.14, -0.42)
    ex = V3(1, 0, -1).normalized()
    ez = V3(1, 0, 1).normalized()
    for off, sz in ((ez * 0.075, (0.24, 0.11, 0.014)), (ez * -0.075, (0.24, 0.11, 0.014)), (ex * 0.113, (0.014, 0.11, 0.15)), (ex * -0.113, (0.014, 0.11, 0.15))):
        tbox(c + off + Y * 0.055, ex, Y, ez, sz, "PostWH", 0.003)
    tbox(c + Y * 0.045, ex, Y, ez, (0.21, 0.08, 0.13), "AwnTerra", 0.02)
    tbox(c + Y * 0.092 + ex * 0.03, ex, Y, ez, (0.12, 0.02, 0.12), "PetalY", 0.008)
    lid = V3(0, 1, 0) * 0.94 - ez * 0.34
    tbox(c - ez * 0.085 + Y * 0.11 + lid * 0.075, ex, lid, ez, (0.24, 0.15, 0.014), "PostWH", 0.003)
    surf([[c + ez * 0.08 + ex * x + Y * 0.112 for x in (0.02, 0.09)], [c + ez * 0.098 + ex * x + Y * 0.08 for x in (0.02, 0.09)], [c + ez * 0.1 + ex * (x + 0.01) + Y * 0.015 for x in (0.02, 0.095)],
          [c + ez * 0.17 + ex * (x + 0.02) + Y * 0.004 for x in (0.02, 0.1)]], "AwnTerra", ez + Y)
    # kendang on its cradle
    k0 = V3(0.5, 0.25, -0.33)
    ax = V3(0.55, 0.12, 0.83).normalized()
    tlathe([(0.055, -0.17), (0.085, -0.03), (0.09, 0.04), (0.075, 0.17)], k0, ax, "DrumBody", segs=22)
    for t, rr in ((-0.17, 0.055), (0.17, 0.075)):
        tlathe([(0.001, 0), (rr + 0.004, 0), (rr + 0.006, -0.012 if t > 0 else 0.012)], k0 + ax * t, ax, "DrumSkin", segs=22, smooth=False)
        tlathe([(rr, -0.01), (rr + 0.012, 0), (rr, 0.01)], k0 + ax * (t * 0.94), ax, "RopeB", segs=22)
    u = ax.cross(Y).normalized()
    v = u.cross(ax)
    for i in range(8):
        a0, a1 = i * math.tau / 8, (i + 0.5) * math.tau / 8
        for aa, ab in ((a0, a1), (a1, a0 + math.tau / 8)):
            pa = k0 - ax * 0.155 + (u * math.cos(aa) + v * math.sin(aa)) * 0.064 if aa == a0 else k0 + ax * 0.155 + (u * math.cos(aa) + v * math.sin(aa)) * 0.084
            pb = k0 + ax * 0.155 + (u * math.cos(ab) + v * math.sin(ab)) * 0.084 if aa == a0 else k0 - ax * 0.155 + (u * math.cos(ab) + v * math.sin(ab)) * 0.064
            pm = (pa + pb) / 2
            rad = (pm - k0) - ax * (pm - k0).dot(ax)
            pm = pm + rad.normalized() * 0.014
            polytube([pa, pm, pb], 0.0035, "RopeB", segs=5)
    for t in (-0.08, 0.09):
        p = k0 + ax * t
        for s in (-1, 1):
            beam(V3(p.x + u.x * s * 0.09, 0.14, p.z + u.z * s * 0.09), V3(p.x - u.x * s * 0.05, 0.24, p.z - u.z * s * 0.05), 0.02, 0.02, "PostW")
    # flower crown on a small stand
    h = V3(-0.02, 0.14, -0.62)
    tlathe([(0.05, 0), (0.05, 0.012), (0.012, 0.025), (0.01, 0.16), (0.04, 0.19), (0.052, 0.23), (0.04, 0.265), (0.001, 0.28)], h, Y, "PostW", segs=16)
    for i in range(11):
        a = math.pi * (i + 0.5) / 11
        d = V3(math.cos(a), 0, math.sin(a) * 0.9)
        L = 0.05 + 0.05 * math.sin(a)
        p = h + Y * 0.235 + d * 0.056
        tbox(p + Y * L / 2, V3(-d.z, 0, d.x), Y, d, (0.02, L, 0.006), "Brass", 0.002)
        blob(p + Y * (L + 0.008), 0.011, ("PetalR", "PetalW", "PetalY")[i % 3], rng, sub=1, rough=0.05)
    tlathe([(0.055, -0.012), (0.062, 0), (0.055, 0.012)], h + Y * 0.235, Y, "Brass", segs=20)


# =========================================================== alam
def daun(c, d, L, m, rng, w=0.42, fold=0.25):
    """Folded leaf lying on direction d (surface normal), random heading."""
    d = Vector(d).normalized()
    t = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1)))
    t = (t - d * t.dot(d)).normalized()
    s = d.cross(t)
    t = (t + d * 0.35).normalized()
    a, b = c - t * L * 0.4, c + t * L * 0.6
    l, r = c + s * L * w - d * L * fold, c - s * L * w - d * L * fold
    poly([a, b, l], m, d, True)
    poly([a, r, b], m, d, True)


def kembang(c, d, r, m, eye):
    d = Vector(d).normalized()
    u = d.cross(Y if abs(d.y) < 0.9 else X).normalized()
    v = d.cross(u)
    for k in range(5):
        a = k * math.tau / 5
        e = u * math.cos(a) + v * math.sin(a)
        f = u * -math.sin(a) + v * math.cos(a)
        poly([c, c + e * r * 0.6 + f * r * 0.42 + d * r * 0.18, c + e * r + d * r * 0.3, c + e * r * 0.6 - f * r * 0.42 + d * r * 0.18], m, d)
    ball(c + d * r * 0.12, r * 0.24, eye, sub=0)


def pinus(h, seed):
    def build(_):
        rng = random.Random(seed)
        tlathe([(0.085 * h, -0.05), (0.06 * h, 0.12 * h), (0.045 * h, 0.5 * h), (0.012 * h, 1.0 * h)], V3(0, 0, 0), Y, "Bark", segs=9)
        tiers = 13
        for i in range(tiers):
            t = i / (tiers - 1)
            y = h * (0.2 + 0.78 * t)
            R = h * 0.31 * (1 - t) ** 0.8 + h * 0.03
            n = round(15 - 7 * t)
            for k in range(n):
                a = k * math.tau / n + i * 0.9 + rng.uniform(-0.15, 0.15)
                L = R * rng.uniform(0.82, 1.12)
                d = V3(math.cos(a), 0, math.sin(a))
                s = V3(-d.z, 0, d.x)
                base = V3(0, y + h * 0.045, 0) + d * 0.01
                mid = V3(0, y + h * 0.005, 0) + d * L * 0.55
                tip = V3(0, y - L * 0.34, 0) + d * L
                w = L * 0.27 + 0.015 * h
                m = ("Needle0", "Needle1", "Needle2")[min(2, int(rng.random() * 2 + t * 1.2))]
                for sg in (-1, 1):
                    q = mid + s * sg * w - Y * w * 0.42
                    q2 = base.lerp(mid, 0.5) + s * sg * w * 0.5 - Y * w * 0.2
                    want = Y + s * sg * 0.3
                    poly([base, q2, mid], m, want, True)
                    poly([q2, q, mid], m, want, True)
                    poly([q, tip, mid], m, want, True)
                    if t < 0.75:
                        tip2 = q + (d * 0.55 + s * sg * 0.7 - Y * 0.35).normalized() * w * 0.7
                        poly([q, tip2, mid.lerp(tip, 0.4)], "Needle2" if rng.random() < 0.4 else m, want, True)
        poly([V3(-0.02 * h, h * 0.96, 0), V3(0.02 * h, h * 0.96, 0), V3(0, h * 1.07, 0)], "Needle2", Z)
        poly([V3(0, h * 0.96, -0.02 * h), V3(0, h * 0.96, 0.02 * h), V3(0, h * 1.07, 0)], "Needle2", X)
    return build


def pohon_bunga(pal, seed, h=1.7):
    def build(_):
        rng = random.Random(seed)
        fork = V3(0.03, h * 0.4, 0.02)
        polytube([V3(0, -0.05, 0), V3(-0.02, h * 0.15, 0.01), V3(0.02, h * 0.3, 0), fork], 0.085, "BarkGrey", segs=9, r_end=0.055)
        for k in range(5):
            a = k * math.tau / 5
            polytube([V3(math.cos(a) * 0.06, 0.05, math.sin(a) * 0.06), V3(math.cos(a) * 0.15, -0.03, math.sin(a) * 0.15)], 0.035, "BarkGrey", segs=6, r_end=0.012)
        heads = []
        for k in range(8):
            a = k * 2.4
            r = 0.44 if k < 6 else 0.14
            e = V3(math.cos(a) * r * rng.uniform(0.85, 1.1), h * (0.66 + 0.05 * (k % 3) + (0.17 if k >= 6 else 0)), math.sin(a) * r * rng.uniform(0.85, 1.1))
            mid = fork.lerp(e, 0.5) + V3(0, 0.05, 0)
            polytube([fork, mid, e], 0.034, "BarkGrey", segs=6, r_end=0.012)
            heads.append((e, rng.uniform(0.24, 0.32)))
        for c, r in heads:
            ball(c, r * 0.72, pal[2], sub=1, squash=(1.1, 0.8, 1.1), rng=rng, rough=0.15)
            for k in range(125):
                d = V3(rng.gauss(0, 1), rng.gauss(0.15, 1), rng.gauss(0, 1)).normalized()
                p = c + V3(d.x * 1.1, d.y * 0.8, d.z * 1.1) * r * rng.uniform(0.72, 1.08)
                m = pal[0] if rng.random() < 0.5 else (pal[1] if d.y > -0.1 else pal[2])
                daun(p, d, rng.uniform(0.085, 0.13), m, rng, w=0.5, fold=0.15)
        for k in range(26):
            a, r = rng.uniform(0, math.tau), rng.uniform(0.1, 0.7)
            daun(V3(math.cos(a) * r, 0.012, math.sin(a) * r), Y, 0.05, pal[rng.randrange(2)], rng, w=0.5, fold=0.05)
    return build


def teh(seed):
    def build(_):
        rng = random.Random(seed)
        ball((0, 0.06, 0), 0.125, "Tea0", sub=1, squash=(1.1, 0.8, 0.95), rng=rng, rough=0.1)
        for k in range(58):
            d = V3(rng.gauss(0, 1), abs(rng.gauss(0.35, 0.8)), rng.gauss(0, 1)).normalized()
            p = V3(d.x * 1.1, d.y * 0.85, d.z * 0.95) * 0.125 + V3(0, 0.06, 0)
            daun(p, (d + Y * 0.5).normalized(), rng.uniform(0.05, 0.072), "Tea2" if d.y > 0.72 and rng.random() < 0.6 else rng.choice(["Tea0", "Tea1", "Tea1"]), rng, w=0.3)
    return build


def bunga(m, eye, seed):
    def build(_):
        rng = random.Random(seed)
        for k in range(3):
            a = k * 2.1 + seed
            r = 0.0 if k == 0 else 0.055
            hh = rng.uniform(0.13, 0.2)
            c = V3(math.cos(a) * r, hh, math.sin(a) * r)
            polytube([V3(c.x * 0.4, 0, c.z * 0.4), c], 0.005, "Stem", segs=4)
            kembang(c, (Y + V3(math.cos(a), 0, math.sin(a)) * 0.35), 0.052, m, eye)
            for q in range(3):
                daun(V3(c.x * 0.5 + rng.uniform(-0.02, 0.02), hh * 0.3, c.z * 0.5 + rng.uniform(-0.02, 0.02)), V3(rng.gauss(0, 1), 1, rng.gauss(0, 1)), 0.06, "Stem", rng, w=0.25)
    return build


def batu(size, seed):
    """Fractured boulder: random points on an ellipsoid, convex hull, bevelled edges, moss on top."""
    def build(_):
        rng = random.Random(seed)
        n0 = len(bm.verts)
        vs = []
        for k in range(26):
            d = V3(rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1)).normalized() * rng.uniform(0.86, 1.08)
            vs.append(bm.verts.new(B(V3(d.x * size[0], max(-0.35, d.y) * size[1] + size[1] * 0.35, d.z * size[2]))))
        res = bmesh.ops.convex_hull(bm, input=vs)
        gone = [v for v in vs if not v.link_faces]
        fs = list({f for v in vs if v.link_faces for f in v.link_faces})
        bmesh.ops.delete(bm, geom=gone, context="VERTS")
        for f in fs:
            f.material_index = M(("Stone0", "Stone1", "Stone2")[seed % 3])
        es = list({e for f in fs for e in f.edges})
        bmesh.ops.bevel(bm, geom=es, offset=size[0] * 0.05, segments=1, affect="EDGES", profile=0.5, clamp_overlap=True,
                        material=M("Stone1"))
        for k in range(2):
            a = rng.uniform(0, 6.28)
            ball((math.cos(a) * size[0] * 0.35, size[1] * 1.12, math.sin(a) * size[2] * 0.35), size[0] * 0.3, "Moss", sub=2,
                 squash=(1.3, 0.28, 1), rng=rng, rough=0.12)
    return build


def rumput(seed):
    """Grass tuft of bent blades."""
    def build(_):
        rng = random.Random(seed)
        for k in range(13):
            a = rng.uniform(0, math.tau)
            d = V3(math.cos(a), 0, math.sin(a))
            s_ = V3(-d.z, 0, d.x) * rng.uniform(0.006, 0.01)
            b = d * rng.uniform(0, 0.035)
            h = rng.uniform(0.07, 0.15)
            m1, t = b + d * h * 0.18 + Y * h * 0.6, b + d * h * 0.55 + Y * h
            col = rng.choice(["Stem", "Tea1", "Tea2"])
            poly([b - s_, b + s_, m1 + s_ * 0.7, m1 - s_ * 0.7], col, d + Y, True)
            poly([m1 - s_ * 0.7, m1 + s_ * 0.7, t], col, d + Y, True)
    return build


def semak(seed):
    """Low mountain shrub, looser than tea."""
    def build(_):
        rng = random.Random(seed)
        for q in range(3):
            a = q * 2.1
            c = V3(math.cos(a) * 0.1, 0.07, math.sin(a) * 0.1)
            ball(c, 0.1, "Needle0", sub=1, squash=(1, 0.8, 1), rng=rng, rough=0.15)
            for k in range(46):
                d = V3(rng.gauss(0, 1), abs(rng.gauss(0.3, 0.8)), rng.gauss(0, 1)).normalized()
                daun(c + V3(d.x, d.y * 0.85, d.z) * 0.105, d, rng.uniform(0.06, 0.09), rng.choice(["Needle1", "Needle2", "Tea1", "Tea0"]), rng, w=0.33)
    return build


# =========================================================== ikon Bandung
def atap(cx, cz, a0, b0, y0, a1, b1, y1, n, lengkung=1.3):
    """Hip roof of stepped shingle courses. a, b: half sizes at the eave (0) and the ridge (1)."""
    def at(t):
        return a0 + (a1 - a0) * t, b0 + (b1 - b0) * t, y0 + (y1 - y0) * t ** lengkung
    box((cx, y0 - 0.012, cz), (2 * a0 - 0.02, 0.024, 2 * b0 - 0.02), "Shelf")
    for k in range(n):
        a, b, y = at(k / n)
        c, d, h = at((k + 1) / n)
        a, b, c, d = a + 0.008, b + 0.008, max(c, 0.004), max(d, 0.004)
        lo = [V3(cx + i * a, y, cz + j * b) for i, j in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        hi = [V3(cx + i * c, h + 0.003, cz + j * d) for i, j in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        for q, nn in enumerate((V3(0, 1, 1), V3(1, 1, 0), V3(0, 1, -1), V3(-1, 1, 0))):
            e = (q + 1) % 4
            poly([lo[q], lo[e], hi[e], hi[q]], "Sirap%d" % ((k * 2 + q) % 3), nn)
            u = V3(0, -0.014, 0)
            poly([lo[q] + u, lo[e] + u, lo[e], lo[q]], "Sirap1", V3(nn.x, 0, nn.z))
    for i in (-1, 1):
        for j in (-1, 1):
            polytube([V3(cx + i * at(t / 5)[0], at(t / 5)[2] + 0.01, cz + j * at(t / 5)[1]) for t in range(6)], 0.013, "Sirap1")


def lengkung(fr, x, y, w, h, ring_m="Batu", bagi=2, shop="Sate"):
    """Arched window on a wall frame (z = outward): glow pane, spandrels, voussoirs, dark bars."""
    ra = w / 2
    ys = y + h - ra
    pane(shop, fr.p(x, y + h / 2, 0.004), fr.ex, fr.ez, w, h)
    arc = [(math.cos(math.pi * k / 10) * ra, ys + math.sin(math.pi * k / 10) * ra) for k in range(11)]
    surf([[fr.p(x + a, b, 0.012) for a, b in arc], [fr.p(x + a, y + h + 0.004, 0.012) for a, _ in arc]], "Putih", fr.ez, smooth=False)
    for k in range(7):
        t = math.pi * (k + 0.5) / 7
        d = fr.ex * math.cos(t) + fr.ey * math.sin(t)
        e = fr.ey * math.cos(t) - fr.ex * math.sin(t)
        tbox(fr.p(x, ys, 0.014) + d * (ra + 0.014), e, d, fr.ez, (ra * math.pi / 7 + 0.006, 0.034, 0.03), ring_m if k != 3 else "BatuTua", 0.002)
    for s in (-1, 1):
        fr.box((x + s * (ra + 0.012), (y + ys) / 2, 0.012), (0.026, ys - y, 0.026), ring_m, bevel=0.002)
    fr.box((x, y - 0.012, 0.018), (w + 0.07, 0.026, 0.05), ring_m, bevel=0.003)
    for k in range(1, bagi):
        fr.box((x - ra + w * k / bagi, y + h / 2, 0.01), (0.011, h, 0.012), "Shelf")
    fr.box((x, ys, 0.01), (w, 0.012, 0.012), "Shelf")


def gedung_sate(rng):
    """Miniatur Gedung Sate: sayap putih berjendela lengkung, atap sirap, menara bertingkat, enam bulatan di tusuknya."""
    FL, WH, DW, DC = 0.14, 1.36, 0.42, 0.56
    box((0, FL / 2 - 0.05, 0), (3.66, FL + 0.1, 2 * DW + 0.1), "BatuTua", bevel=0.01)
    box((0, FL / 2 - 0.05, 0), (1.34, FL + 0.1, 2 * DC + 0.1), "BatuTua", bevel=0.01)
    for k in range(4):
        box((0, (FL - 0.035 * k) / 2 - 0.02, DC + 0.09 + 0.075 * k), (0.86 + 0.1 * k, FL - 0.035 * k + 0.04, 0.08), "Batu", bevel=0.005)
    for s in (-1, 1):
        cx = s * 1.2
        box((cx, (FL + WH) / 2, 0), (1.18, WH - FL, 2 * DW), "Putih")
        for y, h, d in ((0.24, 0.05, 0.02), (0.82, 0.035, 0.022), (WH - 0.03, 0.06, 0.05)):
            box((cx, y, 0), (1.18 + d, h, 2 * DW + 2 * d), "Batu", bevel=0.004)
        for nz in (1, -1):
            f = Fr((cx, 0, nz * DW), X * nz, Y, Z * nz)
            for i in range(5):
                x = -0.59 + 1.18 * (i + 0.5) / 5
                lengkung(f, x, 0.32, 0.145, 0.42)
                for dx in (-0.036, 0.036):
                    pane("Sate", f.p(x + dx, 1.05, 0.004), f.ex, f.ez, 0.052, 0.25)
                    for e in (-1, 1):
                        f.box((x + dx + e * 0.031, 1.05, 0.01), (0.012, 0.27, 0.02), "Shelf")
                f.box((x, 1.05, 0.009), (0.124, 0.01, 0.012), "Shelf")
                f.box((x, 0.912, 0.016), (0.17, 0.022, 0.04), "Batu", bevel=0.003)
                f.box((x, 1.196, 0.014), (0.17, 0.026, 0.034), "Batu", bevel=0.003)
            for i in range(6):
                f.box((-0.59 + 1.18 * i / 5, (0.26 + WH) / 2, 0.01), (0.036, WH - 0.3, 0.03), "Putih", bevel=0.004)
        f = Fr((cx + s * 0.59, 0, 0), Z * -s, Y, X * s)
        for x in (-0.2, 0.2):
            lengkung(f, x, 0.32, 0.17, 0.42)
            lengkung(f, x, 0.93, 0.13, 0.27)
        atap(cx, 0, 0.68, DW + 0.11, WH + 0.012, 0.36, 0.03, WH + 0.46, 9)
        tube3(V3(cx - 0.37, WH + 0.465, 0), V3(cx + 0.37, WH + 0.465, 0), 0.02, "Sirap1")
        for e in (-1, 1):
            tlathe([(0.022, 0), (0.03, 0.02), (0.012, 0.05), (0.001, 0.11)], V3(cx + e * 0.37, WH + 0.465, 0), Y, "Batu", segs=8)
    # blok tengah
    CH = 1.62
    box((0, (FL + CH) / 2, 0), (1.26, CH - FL, 2 * DC), "Putih")
    for y, h, d in ((0.24, 0.05, 0.02), (1.0, 0.035, 0.022), (CH - 0.035, 0.07, 0.06)):
        box((0, y, 0), (1.26 + d, h, 2 * DC + 2 * d), "Batu", bevel=0.004)
    for nz in (1, -1):
        f = Fr((0, 0, nz * DC), X * nz, Y, Z * nz)
        f.box((0, 0.56, 0.02), (0.5, 0.84, 0.05), "Batu", bevel=0.006)
        g = f.sub(0, 0, 0.047)
        lengkung(g, 0, 0.14, 0.32, 0.7, "BatuTua", 2)
        f.box((0, 0.925, 0.05), (0.56, 0.05, 0.1), "Batu", bevel=0.006)
        for k, w in enumerate((0.2, 0.12)):  # ragam hias di atas pintu
            f.box((0, 0.965 + 0.035 * k, 0.05), (w, 0.034, 0.05 - 0.01 * k), "BatuTua", bevel=0.004)
        for s in (-1, 1):
            lengkung(f, s * 0.43, 0.34, 0.17, 0.48)
            for x in (0.3, 0.6):
                f.box((s * x, (0.26 + CH) / 2, 0.014), (0.045, CH - 0.32, 0.036), "Putih", bevel=0.004)
        for i in range(5):
            lengkung(f, -0.46 + 0.23 * i, 1.1, 0.13, 0.34)
    atap(0, 0, 0.75, DC + 0.13, CH + 0.012, 0.36, 0.31, CH + 0.36, 8)
    # menara bertingkat
    y = CH + 0.3
    for k, (a, h, over, rise) in enumerate(((0.33, 0.44, 0.15, 0.2), (0.215, 0.18, 0.13, 0.17), (0.125, 0.13, 0.1, 0.24))):
        box((0, y + h / 2, 0), (2 * a, h, 2 * a), "Putih", bevel=0.004)
        box((0, y + h - 0.02, 0), (2 * a + 0.05, 0.04, 2 * a + 0.05), "Batu", bevel=0.004)
        for ex, ez in ((X, Z), (-X, -Z), (-Z, X), (Z, -X)):
            f = Fr(V3(0, y, 0) + ez * a, ex, Y, ez)
            if k == 0:
                for i in (-1, 0, 1):
                    lengkung(f, i * 0.19, 0.12, 0.12, 0.26)
                f.box((0, 0.085, 0.035), (2 * a + 0.08, 0.03, 0.07), "Batu", bevel=0.004)
            else:
                n = 4 - k
                for i in range(n):
                    pane("Sate", f.p((i - (n - 1) / 2) * 0.095, h * 0.45, 0.004), f.ex, f.ez, 0.055, h * 0.45)
                    f.box(((i - (n - 1) / 2) * 0.095, h * 0.45, 0.008), (0.01, h * 0.45, 0.01), "Shelf")
        y += h
        nxt = (0.2, 0.115, 0.012)[k]
        atap(0, 0, a + over, a + over, y + 0.012, nxt, nxt, y + rise, 5 if k < 2 else 7, 1.45)
        for i in (-1, 1):
            for j in (-1, 1):
                tlathe([(0.013, 0), (0.017, 0.015), (0.001, 0.06)], V3(i * (a + over - 0.01), y + 0.015, j * (a + over - 0.01)), Y, "Batu", segs=6)
        y += rise - 0.02
    tube3(V3(0, y, 0), V3(0, y + 0.72, 0), 0.011, "Steel", segs=8)
    for k in range(6):
        ball((0, y + 0.075 + k * 0.1, 0), 0.046 - 0.0018 * k, "Batu", sub=2, squash=(1, 0.92, 1))
    print("@@SATE@@", round(y, 3))


def alis(f, x, y, w, h):
    """Jendela lorong: kaca, sudut lengkung, alis tipis di atas, ambang di bawah."""
    ra = w / 2
    ys = y + h - ra * 0.7
    pane("Jpo", f.p(x, y + h / 2, 0.004), f.ex, f.ez, w, h)
    arc = [(math.cos(math.pi * k / 10) * ra, ys + math.sin(math.pi * k / 10) * ra * 0.7) for k in range(11)]
    surf([[f.p(x + a, b, 0.014) for a, b in arc], [f.p(x + a, y + h + 0.004, 0.014) for a, _ in arc]], "Putih", f.ez, smooth=False)
    polytube([f.p(x + a * 1.16, b + 0.008, 0.016) for a, b in arc], 0.011, "Putih", segs=6)
    f.box((x, y - 0.01, 0.018), (w + 0.05, 0.02, 0.045), "Batu", bevel=0.003)
    f.box((x, y + h / 2, 0.009), (0.008, h, 0.01), "Steel")
    f.box((x, y + h * 0.55, 0.009), (w, 0.008, 0.01), "Steel")


def rambat(a, n, rng):
    """Tanaman rambat menjuntai dari titik a."""
    pts = [a]
    for _ in range(n):
        pts.append(pts[-1] + V3(rng.gauss(0, 0.004), -0.03, rng.gauss(0, 0.007)))
    if n > 1:
        polytube(pts, 0.0022, "LeafDark", segs=3)
    for p in pts:
        for _ in range(2):
            daun(p + V3(rng.gauss(0, 0.006), rng.gauss(0, 0.01), rng.gauss(0, 0.012)), V3(a.x, rng.uniform(-0.2, 0.7), rng.gauss(0, 0.5)), rng.uniform(0.018, 0.032),
                 rng.choice(["Leaf", "LeafDark", "LeafLight"]), rng)


def jembatan_aa(rng):
    """Jembatan penyeberangan Asia Afrika: dua menara berlapis panel batu dengan relung lengkung, lorong di atas jalan aspal.
    Jalan sejajar x, bentangan sejajar z; nat panel dan noda hujan dari shader web, tulisannya kanvas di web."""
    G, D, W, UP, DK, TP, RC = 1.03, 0.75, 0.66, 1.47, 1.74, 2.42, 0.17
    R, YA = 0.175, 1.36                          # relung: setengah lebar, puncak lengkung
    zc = G + D / 2
    YS = YA - R
    for s in (-1, 1):
        box((0, TP / 2, s * zc), (2 * (W - RC), TP, D), "Putih")
        for e in (-1, 1):
            f = Fr((e * W, 0, s * zc), Z * -e, Y, X * e)
            for q in (-1, 1):                    # tiang kiri-kanan relung
                f.box((q * (R + D / 2) / 2, TP / 2, -RC / 2), (D / 2 - R, TP, RC), "Putih")
                f.box((q * (R + D / 2) / 2, 0.05, -RC / 2 + 0.012), (D / 2 - R + 0.01, 0.14, RC + 0.03), "BatuTua", bevel=0.006)
            f.box((0, (YA + TP) / 2, -RC / 2), (2 * R, TP - YA, RC), "Putih")
            arc = [(math.cos(math.pi * k / 14) * R, YS + math.sin(math.pi * k / 14) * R) for k in range(15)]
            surf([[f.p(a, b, 0) for a, b in arc], [f.p(a, YA + 0.002, 0) for a, _ in arc]], "Putih", f.ez, smooth=False)
            for (a, b), (c, d) in zip(arc, arc[1:]):  # sisi dalam lengkung
                poly([f.p(a, b, 0), f.p(c, d, 0), f.p(c, d, -RC), f.p(a, b, -RC)], "Batu", f.p(0, YS, 0) - f.p((a + c) / 2, (b + d) / 2, 0))
            # bingkai lengkung dua lapis
            for ro, wd, pz in ((0.032, 0.05, 0.022), (0.068, 0.022, 0.012)):
                for k in range(14):
                    t = math.pi * (k + 0.5) / 14
                    dd = f.ex * math.cos(t) + f.ey * math.sin(t)
                    tt = f.ey * math.cos(t) - f.ex * math.sin(t)
                    tbox(f.p(0, YS, pz / 2) + dd * (R + ro), tt, dd, f.ez, ((R + ro + wd / 2) * math.pi / 14 + 0.004, wd, pz), "Batu", 0.0015)
                for q in (-1, 1):
                    f.box((q * (R + ro), YS / 2 + 0.03, pz / 2), (wd, YS - 0.06, pz), "Batu", bevel=0.002)
            # isi relung: kaca berkisi di atas, ambang, lalu tangga naik di bawah
            pane("Jpo", f.p(0, 1.08, -RC + 0.05), f.ex, f.ez, 2 * R, 0.56)
            for x in (-0.115, -0.0575, 0, 0.0575, 0.115):
                f.box((x, 1.08, -RC + 0.056), (0.007, 0.56, 0.012), "Steel")
            for y in (0.86, 1.0, 1.14, 1.28):
                f.box((0, y, -RC + 0.058), (2 * R, 0.007, 0.012), "Steel")
            f.box((0, 0.745, -RC + 0.055), (2 * R, 0.1, 0.1), "Putih", bevel=0.003)
            f.box((0, 0.35, -RC + 0.003), (2 * R, 0.7, 0.006), "Stone2")
            for k in range(5):
                f.box((0, 0.035 + 0.035 * k, -RC + 0.075 - 0.014 * k), (2 * R - 0.004, 0.07 + 0.07 * k, 0.026), "Stone0", bevel=0.002)
            for q in (-1, 1):
                alis(f, q * 0.17, 1.88, 0.14, 0.29)
                c = f.p(q * 0.31, 0, 0.09)       # lentera di tiang batu
                for dx, h in ((-0.03, 0.4), (0.03, 0.4), (0, 0.44)):
                    f.box((q * 0.31 + dx, h / 2, 0.09), (0.034 if dx else 0.05, h, 0.09 if dx else 0.11), "Batu", bevel=0.004)
                box((c.x, 0.45, c.z), (0.12, 0.022, 0.12), "BatuTua", bevel=0.004)
                tlathe([(0.001, 0.0), (0.036, 0.0), (0.036, 0.01), (0.028, 0.02)], V3(c.x, 0.46, c.z), Y, "Steel", segs=8, smooth=False)
                tlathe([(0.046, 0.0), (0.038, 0.016), (0.022, 0.034), (0.006, 0.042), (0.001, 0.066)], V3(c.x, 0.568, c.z), Y, "Steel", segs=8, smooth=False)
                for m in range(8):
                    a, b = m * math.pi / 4, (m + 0.5) * math.pi / 4
                    tube3(V3(c.x + 0.029 * math.cos(b), 0.478, c.z + 0.029 * math.sin(b)), V3(c.x + 0.037 * math.cos(b), 0.57, c.z + 0.037 * math.sin(b)), 0.0032, "Steel", segs=4)
                    n = V3(math.cos(a), 0, math.sin(a))
                    pane("Jpo", V3(c.x, 0.524, c.z) + n * 0.0295, V3(-n.z, 0, n.x), n, 0.022, 0.086)
            # lampu jalan melengkung dari muka menara
            o = f.p(s * e * 0.2, 0, 0)
            polytube([V3(o.x, 1.8, o.z), V3(o.x + e * 0.05, 1.98, o.z), V3(o.x + e * 0.16, 2.06, o.z), V3(o.x + e * 0.27, 2.03, o.z)], 0.009, "Steel", segs=6)
            tlathe([(0.001, 0.03), (0.02, 0.022), (0.034, 0.0), (0.001, 0.0)], V3(o.x + e * 0.28, 2.005, o.z), Y, "Steel", segs=10)
        for y, h, d in ((1.6, 0.06, 0.035), (1.665, 0.03, 0.018), (1.8, 0.018, 0.01), (2.28, 0.022, 0.014), (2.34, 0.022, 0.026), (TP, 0.07, 0.045)):
            box((0, y, s * zc), (2 * W + 2 * d, h, D + 2 * d), "Batu", bevel=0.004)
        for i in range(7):                       # gerigi atap
            for e in (-1, 1):
                box((-W + 0.06 + (2 * W - 0.12) * i / 6, TP + 0.07, s * zc + e * (D / 2 - 0.005)), (0.12, 0.075, 0.06), "Putih", bevel=0.004)
        for i in range(1, 4):
            for e in (-1, 1):
                box((e * (W - 0.005), TP + 0.07, s * zc - D / 2 + D * i / 4), (0.06, 0.075, 0.11), "Putih", bevel=0.004)
        g = Fr((0, 0, s * (G + D)), X * s, Y, Z * s)
        for x in (-0.33, 0.33):
            alis(g, x, 0.8, 0.22, 0.48)
            alis(g, x, 1.88, 0.16, 0.29)
    # bentangan
    box((0, (UP + DK) / 2, 0), (1.26, DK - UP, 2 * G), "Putih")
    for e in (-1, 1):
        box((e * 0.645, DK, 0), (0.05, 0.035, 2 * G), "Batu", bevel=0.003)
        box((e * 0.635, UP + 0.01, 0), (0.02, 0.03, 2 * G), "Batu", bevel=0.003)
        for y in (DK + 0.035, DK + 0.17, DK + 0.2):
            box((e * 0.63, y, 0), (0.02, 0.012, 2 * G), "Putih", bevel=0.002)
        for i in range(44):
            box((e * 0.63, DK + 0.105, -G + 2 * G * (i + 0.5) / 44), (0.009, 0.14, 0.01), "Putih")
        for i in range(8):
            box((e * 0.63, DK + 0.11, -G + 2 * G * i / 7), (0.03, 0.2, 0.03), "Putih", bevel=0.003)
        f = Fr((e * 0.46, 0, 0), Z * -e, Y, X * e)
        for i in range(6):
            alis(f, -G + 2 * G * (i + 0.5) / 6, DK + 0.14, 0.19, 0.3)
        z = -G + 0.04
        while z < G - 0.03:
            if math.sin(z * 5.1 + e) + rng.gauss(0, 0.5) > -0.35:
                rambat(V3(e * 0.672, DK + 0.02, z), rng.choice([1, 2, 2, 3, 4, 6, 7]), rng)
            z += rng.uniform(0.022, 0.05)
    box((0, (DK + 2.32) / 2, 0), (0.92, 2.32 - DK, 2 * G), "Putih")
    for y, w in ((2.25, 0.95), (2.33, 1.0)):
        box((0, y, 0), (w, 0.035, 2 * G), "Batu", bevel=0.004)
    for x in (-0.3, 0, 0.3):                     # balok melintang langit-langit
        box((x, UP - 0.006, 0), (0.018, 0.016, 2 * G), "Batu")
    for x in (-0.45, -0.15, 0.15, 0.45):
        for i in range(4):
            z = -G + 2 * G * (i + 0.5) / 4
            cyl(V3(x, UP - 0.004, z), Y, 0.03, 0.008, "Steel", segs=12)
            pane("Jpo", V3(x, UP - 0.0095, z), X, V3(0, -1, 0), 0.036, 0.036)
    # jalan aspal, marka, kerb hitam putih, trotoar
    A = 0.84
    box((0, 0.005, 0), (2 * A, 0.09, 1.32), "Aspal", bevel=0.004)
    for x in (-0.55, 0.0):
        box((x, 0.0505, 0), (0.3, 0.003, 0.028), "CatJalan")
    for i in range(7):
        box((0.6, 0.0505, -0.54 + 0.18 * i), (0.3, 0.003, 0.085), "CatJalan")
    for s in (-1, 1):
        for i in range(12):
            box((-A + 2 * A * (i + 0.5) / 12, 0.03, s * 0.69), (2 * A / 12 - 0.004, 0.115, 0.078), "KerbHitam" if i % 2 else "KerbPutih", bevel=0.008)
        for i in range(10):
            for k in range(2):
                box((-A + 2 * A * (i + 0.5) / 10, 0.03, s * (0.796 + 0.136 * k)), (2 * A / 10 - 0.004, 0.09, 0.131), "Walk0" if (i + k) % 2 else "Walk1", bevel=0.004)


# ------------------------------------------------------------ lapangan (bingkai pulau, pusat di LAPANGAN)
LA, LB = 2.6, 2.45


def elips(t, d):
    return math.cos(t) * (LA + d), math.sin(t) * (LB + d)


def cincin(d0, d1, y, mats, n, ada=None, tebal=0.09, sela=0.0):
    """Ring of blocks between offsets d0..d1 with top at y."""
    for k in range(n):
        t0, t1 = math.tau * (k + sela) / n, math.tau * (k + 1 - sela) / n
        if ada and not ada((t0 + t1) / 2):
            continue
        q = [elips(t0, d0), elips(t1, d0), elips(t1, d1), elips(t0, d1)]
        m = mats[k % len(mats)]
        poly([V3(x, y, z) for x, z in q], m, Y)
        for i, j in ((0, 1), (2, 3)) + (((1, 2), (3, 0)) if sela else ()):
            a, b = q[i], q[j]
            mid = V3((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)
            ctr = V3(sum(p[0] for p in q) / 4, 0, sum(p[1] for p in q) / 4)
            poly([V3(a[0], y, a[1]), V3(b[0], y, b[1]), V3(b[0], y - tebal, b[1]), V3(a[0], y - tebal, a[1])], m, mid - ctr)


def lapang(rng):
    """Ring road, kerbs, pavements, two crossings, and the paved square around the fountain."""
    H = 0.42
    barat = lambda t: abs(math.sin(t)) * LB > 0.72 or math.cos(t) > 0          # mulut Jalan Braga  # noqa: E731
    masuk = lambda t: abs(math.sin(t)) * LB > 0.5                              # pintu lapangan  # noqa: E731
    cincin(-H, H, 0.05, ["Aspal"], 96)
    cincin(H, H + 0.06, 0.085, ["KerbPutih", "KerbHitam"], 96, barat, sela=0.02)
    cincin(-H - 0.06, -H, 0.085, ["KerbPutih", "KerbHitam"], 84, masuk, sela=0.02)
    for d, n, o in ((H + 0.06, 100, 0), (H + 0.17, 100, 1)):
        cincin(d, d + 0.108, 0.07, ["Walk0", "Walk1"][::-1 if o else 1], n, barat, sela=0.012)
    for d, n, o in ((-H - 0.17, 80, 0), (-H - 0.28, 76, 1)):
        cincin(d, d + 0.108, 0.07, ["Walk0", "Walk1"][::-1 if o else 1], n, sela=0.012)
    for t in (0, math.pi):                       # zebra: garis searah laju, berjajar melintang jalan
        for k in range(5):
            x, _ = elips(t, -H + 0.1 + (2 * H - 0.2) * k / 4)
            box((x, 0.0515, 0), (0.085, 0.003, 0.44), "CatJalan")
        for s in (-1, 1):
            x, z = elips(t + s * 0.13, 0)
            tbox(V3(x, 0.0515, z), X, Z * -1, Y, (2 * H - 0.08, 0.035, 0.003), "CatJalan")
    for k in range(26):                          # garis putus tepi dalam
        t = math.tau * (k + 0.5) / 26
        if abs(math.sin(t)) < 0.2:
            continue
        x, z = elips(t, 0)
        u = V3(-math.sin(t) * LA, 0, math.cos(t) * LB).normalized()
        tbox(V3(x, 0.0512, z), u, Y.cross(u), Y, (0.26, 0.022, 0.003), "CatJalan")
    # sambungan ke Jalan Braga (x dunia 5.6 .. 6.3)
    box((-3.17, 0.004, 0), (0.7, 0.09, 1.3), "Aspal")
    for s in (-1, 1):
        for i in range(3):
            box((-3.4 + 0.17 * i, 0.03, s * 0.69), (0.165, 0.115, 0.078), "KerbHitam" if i % 2 else "KerbPutih", bevel=0.006)
            for k in range(2):
                box((-3.4 + 0.17 * i, 0.027, s * (0.796 + 0.136 * k)), (0.165, 0.09, 0.131), "Walk0" if (i + k) % 2 else "Walk1", bevel=0.004)
    # jalur paving dari dua pintu ke kolam, lalu lingkaran paving
    for s in (-1, 1):
        for i in range(6):
            for k in range(5):
                box((s * (1.2 + 0.11 * i), 0.022, -0.36 + 0.18 * k), (0.105, 0.05, 0.174), ["Walk0", "Walk1", "Kerb"][(i * 2 + k) % 3], bevel=0.004)
        for k in range(5):
            box((s * 3.36, 0.03, -0.36 + 0.18 * k), (0.13, 0.05, 0.174), "Walk1" if k % 2 else "Walk0", bevel=0.004)
    r0 = 0.7
    for j, (w, n) in enumerate(((0.12, 36), (0.12, 40), (0.13, 44), (0.13, 48), (0.08, 60))):
        for k in range(n):
            t0, t1 = math.tau * (k + 0.03 + 0.5 * (j % 2)) / n, math.tau * (k + 0.97 + 0.5 * (j % 2)) / n
            a, b = r0 + 0.004, r0 + w - 0.004
            bintang = (k + j) % (n // 8) < 2 and j < 4
            poly([V3(math.cos(t) * r, 0.048, math.sin(t) * r) for r, t in ((a, t0), (a, t1), (b, t1), (b, t0))], "Terra" if bintang else ("Kerb" if j == 4 else rng.choice(["Walk0", "Walk1"])), Y)
        r0 += w
    cyl(V3(0, 0.02, 0), Y, 1.275, 0.05, "Kerb", segs=64)


def air_mancur(rng):
    tlathe([(0.72, 0.0), (0.72, 0.05), (0.69, 0.07), (0.69, 0.17), (0.73, 0.185), (0.73, 0.215), (0.64, 0.215), (0.625, 0.19), (0.625, 0.06), (0.001, 0.06)], V3(0, 0, 0), Y, "Batu", segs=56, smooth=False)
    tlathe([(0.14, 0.05), (0.12, 0.12), (0.055, 0.17), (0.05, 0.3), (0.075, 0.34), (0.2, 0.39), (0.265, 0.45), (0.27, 0.475), (0.24, 0.475), (0.225, 0.44), (0.001, 0.42)], V3(0, 0, 0), Y, "Batu", segs=36)
    for k in range(8):                           # kelopak batu di bibir luar
        t = math.tau * k / 8
        ball((math.cos(t) * 0.715, 0.115, math.sin(t) * 0.715), 0.032, "BatuTua", sub=2, squash=(1, 1.2, 1))
    for k in range(18):
        t = math.tau * k / 18
        cyl(V3(math.cos(t) * 0.56, 0.12, math.sin(t) * 0.56), Y, 0.011, 0.09, "Brass", segs=8)


def halte(rng):
    """Small angkot stop, open to +z."""
    for x in (-0.42, 0.42):
        for z in (-0.12, 0.12):
            box((x, 0.42, z), (0.03, 0.86, 0.03), "Pine", bevel=0.004)
    box((0, 0.88, 0.02), (1.02, 0.03, 0.42), "Pine", bevel=0.008)
    box((0, 0.9, 0.02), (0.94, 0.02, 0.34), "SignCream", bevel=0.005)
    box((0, 0.8, 0.2), (0.6, 0.1, 0.02), "BiruJalan", bevel=0.004)
    text_mesh("HALTE", V3(0, 0.8, 0.21), X, Y, Z, 0.075, 0.004, "SignCream")
    box((0, 0.5, -0.125), (0.82, 0.42, 0.012), "AutoGlass")
    box((0, 0.24, -0.03), (0.76, 0.024, 0.16), "FloorW", bevel=0.005)
    for x in (-0.3, 0.3):
        box((x, 0.12, -0.03), (0.03, 0.24, 0.12), "Steel", bevel=0.004)


def motor(cat, jaket, helm):
    """Motor bebek dengan pengendara berhelm; moncong ke +x."""
    def build(rng):
        for x in (-0.21, 0.23):
            tlathe([(0.075, -0.018), (0.098, -0.014), (0.102, 0.0), (0.098, 0.014), (0.075, 0.018), (0.075, -0.018)], V3(x, 0.102, 0), Z, "Tyre", segs=22)
            for k in range(6):
                a = k * math.pi / 3
                tube3(V3(x, 0.102, 0), V3(x + math.cos(a) * 0.078, 0.102 + math.sin(a) * 0.078, 0), 0.0045, "Chrome", segs=4)
        polytube([V3(0.23, 0.102, 0.025), V3(0.16, 0.36, 0.018)], 0.011, "Chrome", segs=6)
        polytube([V3(0.23, 0.102, -0.025), V3(0.16, 0.36, -0.018)], 0.011, "Chrome", segs=6)
        tbox(V3(0.175, 0.27, 0), V3(-0.3, 1, 0).normalized(), Z, V3(1, 0.3, 0).normalized(), (0.24, 0.13, 0.04), cat, 0.016)
        tbox(V3(0.23, 0.21, 0), X, Z, Y, (0.16, 0.05, 0.02), cat, 0.008)
        box((0.02, 0.15, 0), (0.24, 0.06, 0.12), "Steel", bevel=0.015)
        tbox(V3(-0.17, 0.27, 0), V3(1, -0.12, 0).normalized(), Z, V3(0.12, 1, 0).normalized(), (0.36, 0.12, 0.13), cat, 0.03)
        tbox(V3(-0.13, 0.345, 0), V3(1, -0.05, 0).normalized(), Z, Y, (0.34, 0.12, 0.045), "Vinyl", 0.018)
        tube3(V3(-0.02, 0.13, 0.07), V3(-0.33, 0.17, 0.07), 0.018, "Chrome", segs=10)
        box((-0.36, 0.28, 0), (0.02, 0.05, 0.07), "TailRed", bevel=0.006)
        cyl(V3(0.215, 0.375, 0), X, 0.034, 0.03, "Lamp", segs=14)
        tube3(V3(0.13, 0.42, -0.14), V3(0.13, 0.42, 0.14), 0.009, "Steel", segs=6)
        # pengendara
        tbox(V3(-0.1, 0.475, 0), V3(0.12, 1, 0).normalized(), Z, X, (0.25, 0.17, 0.125), jaket, 0.05)
        for s in (-1, 1):
            polytube([V3(-0.07, 0.56, s * 0.085), V3(0.03, 0.47, s * 0.13), V3(0.125, 0.43, s * 0.115)], 0.028, jaket, segs=8)
            ball((0.13, 0.43, s * 0.115), 0.026, "Kulit", sub=2)
            polytube([V3(-0.09, 0.385, s * 0.06), V3(0.05, 0.36, s * 0.085), V3(0.04, 0.2, s * 0.08)], 0.036, "AngBiruTua", segs=8)
            box((0.06, 0.185, s * 0.08), (0.1, 0.035, 0.05), "Vinyl", bevel=0.012)
        ball((-0.06, 0.685, 0), 0.115, "Kulit", sub=3)
        ball((-0.072, 0.7, 0), 0.128, helm, sub=3, squash=(1, 0.96, 1.02))
        tbox(V3(0.038, 0.675, 0), Z, V3(-0.15, 1, 0).normalized(), X, (0.16, 0.085, 0.04), "Vinyl", 0.018)
    return build


def kaca_jpo(rng):
    kaca_datar("Jpo")(rng)


def kaca_datar(shop):
    """Seperti kaca(), tapi juga untuk bidang yang menghadap ke bawah."""
    def build(rng):
        for c, ex, ez, w, h in PANES[shop]:
            up = Y if abs(ez.y) < 0.5 else Z
            poly([c - ex * w / 2 - up * h / 2, c + ex * w / 2 - up * h / 2, c + ex * w / 2 + up * h / 2, c - ex * w / 2 + up * h / 2], "Glow", ez)
    return build


def kaca_sate(rng):
    kaca("Sate")(rng)


def bola_batu(rng):
    tlathe([(0.115, 0), (0.12, 0.02), (0.1, 0.05), (0.07, 0.06)], V3(0, 0, 0), Y, "BatuTua", segs=20)
    tlathe([(0.155 * math.sin(math.pi * k / 16), 0.2 - 0.155 * math.cos(math.pi * k / 16)) for k in range(17)], V3(0, 0, 0), Y, "Batu", segs=28)


def papan_braga(rng):
    tlathe([(0.05, 0), (0.05, 0.03), (0.024, 0.06), (0.018, 0.09), (0.018, 1.02), (0.028, 1.04), (0.001, 1.09)], V3(0, 0, 0), Y, "Steel", segs=12)
    box((0, 0.9, 0.0), (0.68, 0.2, 0.024), "BiruJalan", bevel=0.006)
    for z in (1, -1):
        for yy in (0.815, 0.985):
            box((0, yy, z * 0.0125), (0.64, 0.008, 0.004), "SignCream")
        text_mesh("Jl. Braga", V3(0, 0.9, z * 0.012), X * z, Y, Z * z, 0.135, 0.006, "SignCream")


def kuda_lukis(rng):
    """Easel with an empty framed canvas (0.44 x 0.32, tilted 12 degrees, centre y 0.5)."""
    n = V3(0, math.sin(math.radians(12)), math.cos(math.radians(12)))
    up = V3(0, n.z, -n.y)
    c = V3(0, 0.5, 0.05)
    tbox(c, X, up, n, (0.5, 0.38, 0.018), "Shelf", 0.004)
    tbox(c + n * 0.006, X, up, n, (0.44, 0.32, 0.018), "Kanvas")
    for s in (-1, 1):
        tube3(V3(s * 0.21, 0, 0.13), V3(s * 0.03, 0.82, -0.04), 0.011, "BamDark", segs=6)
    tube3(V3(0, 0, -0.26), V3(0, 0.78, -0.03), 0.011, "BamDark", segs=6)
    tbox(c - up * 0.2 + n * 0.02, X, up, n, (0.46, 0.022, 0.05), "BamDark", 0.003)


def gundul(seed):
    """Bare tree of the white crater: a crooked trunk with a few leafless limbs."""
    def build(_):
        rng = random.Random(seed)

        def cabang(a, d, l, r, lv):
            pts = [a]
            for _k in range(4):
                d = (d + V3(rng.gauss(0, 0.2), rng.uniform(-0.02, 0.16), rng.gauss(0, 0.2))).normalized()
                pts.append(pts[-1] + d * l / 4)
            polytube(pts, r, "Gundul" if lv < 2 else "GundulMuda", segs=6 if lv < 2 else 4, r_end=r * 0.5)
            if lv < 3:
                for k in range(3 if lv < 2 else 2):
                    t = rng.uniform(0, 6.28)
                    cabang(pts[2 + k % 3], (d * 0.6 + V3(math.cos(t), rng.uniform(0.1, 0.5), math.sin(t))).normalized(), l * 0.58, r * 0.55, lv + 1)
        cabang(V3(0, -0.04, 0), V3(rng.gauss(0, 0.1), 1, rng.gauss(0, 0.1)), 0.5, 0.026, 0)
    return build


# =========================================================== tanah (bingkai pulau, +z menjauhi kota)
ISLE_R, SEED = 7.8, 6
# =========================================================== timur: danau pasar apung, kios bunga
def lambung(m="FloorW", tepi="CartRed"):
    """Wooden boat along x, 1.6 long; y 0 = waterline, open inside with a boarded floor at 0.05."""
    N = 16
    st = []
    for i in range(N + 1):
        t = -1 + 2 * i / N
        w = 0.29 * (1 - abs(t) ** 3.2) ** 0.75 + 0.012
        st.append((0.8 * t, w, 0.17 + 0.13 * abs(t) ** 2.4, -0.09 + 0.12 * abs(t) ** 4))
    for s in (-1, 1):
        for d, want in ((0.0, V3(0, -0.4, s)), (0.022, V3(0, 0.4, -s))):
            rows = [[V3(x, g, s * max(0.004, w - d)), V3(x, k + (g - k) * 0.5 + d, s * max(0.004, w * 0.9 - d)), V3(x, k + d, s * max(0.003, w * 0.45 - d)), V3(x, k + d, 0)]
                    for x, w, g, k in st]
            surf(rows, m if d == 0 else "BoardW", want)
        polytube([V3(x, g + 0.006, s * w) for x, w, g, k in st], 0.018, tepi, segs=8, cap=True)
        polytube([V3(x, g - 0.05, s * (w + 0.004)) for x, w, g, k in st], 0.009, "SignCream", segs=6)
    for i in range(12):
        x = -0.52 + 1.04 * (i + 0.5) / 12
        w = 0.25 * (1 - abs(x / 0.8) ** 3.2) ** 0.75
        box((x, 0.05, 0), (1.04 / 12 - 0.006, 0.016, 2 * w), "BamSlatV", bevel=0.003)
    for x in (-0.56, 0.6):
        box((x, 0.165, 0), (0.13, 0.022, 0.42), "Shelf", bevel=0.005)
    tube3(V3(0.74, 0.27, 0), V3(0.74, 0.4, 0), 0.016, "PostW", segs=8)
    tlathe([(0.02, -0.02), (0.026, 0), (0.02, 0.02)], V3(0.74, 0.35, 0), Y, "RopeB", segs=10)


def keranjang(c, r, h, m="Weave0"):
    c = V3(*c)
    tlathe([(0.001, 0), (r * 0.78, 0), (r, h), (r * 0.9, h), (r * 0.72, 0.012), (0.001, 0.012)], c, Y, m, segs=18)
    for k in (0.35, 0.95):
        q = r * (0.78 + 0.22 * k)
        tlathe([(q, h * k - 0.007), (q + 0.008, h * k), (q, h * k + 0.007)], c, Y, "BamDark", segs=18)


def seikat(c, r, warna, rng, n=9, tinggi=0.17):
    """Bunch of flowers standing in a bucket at c (rim)."""
    c = V3(*c)
    for i in range(n):
        a = i * 2.4
        q = r * 1.25 * math.sqrt((i + 0.5) / n)
        top = c + V3(math.cos(a) * q, tinggi * rng.uniform(0.75, 1.1) - q * 0.35, math.sin(a) * q)
        tube3(c + V3(math.cos(a) * q * 0.4, -0.03, math.sin(a) * q * 0.4), top, 0.004, "Stem", segs=4)
        kembang(top, V3(math.cos(a) * 0.45, 1, math.sin(a) * 0.45), 0.036, warna[i % len(warna)], "Eye")
        for k in range(2):
            daun(c + V3(math.cos(a + k) * q, tinggi * 0.4, math.sin(a + k) * q), V3(math.cos(a + k), 0.7, math.sin(a + k)), 0.075, rng.choice(["Tea1", "Stem"]), rng)


def tenda(hx, hz, y0, y1, a, b="Stripe", n=10):
    """Striped gable canvas with a scalloped valance along x."""
    for i in range(n):
        x0, x1 = -hx + 2 * hx * i / n, -hx + 2 * hx * (i + 1) / n
        m = a if i % 2 else b
        for s in (-1, 1):
            p = [V3(x0, y1, 0), V3(x1, y1, 0), V3(x1, y0, s * hz), V3(x0, y0, s * hz)]
            poly(p, m, V3(0, 1, s * 0.3))
            poly([q - Y * 0.006 for q in p], m, V3(0, -1, -s * 0.3))
            pts = [V3(x1, y0, s * hz), V3(x0, y0, s * hz)] + [V3(x0 + (x1 - x0) * (1 - math.cos(math.pi * k / 5)) / 2, y0 - 0.035 - 0.03 * math.sin(math.pi * k / 5), s * hz) for k in range(6)]
            poly(pts, m, Z * s)
            poly([q - Z * s * 0.004 for q in pts], m, -Z * s)


def perahu(jenis):
    """Floating-market boat: fruit, snacks, flowers, or an empty one with an oar."""
    def build(rng):
        lambung(tepi={"buah": "Pine", "jajan": "CartRed", "bunga": "Plum", "kosong": "Navy"}[jenis])
        if jenis == "kosong":
            tube3(V3(-0.5, 0.2, 0.12), V3(0.42, 0.24, -0.1), 0.012, "PostWH", segs=8)
            tbox(V3(0.52, 0.245, -0.124), V3(1, 0.04, -0.24).normalized(), Y, Z, (0.24, 0.014, 0.09), "PostWH", 0.004)
            box((-0.1, 0.09, 0.08), (0.2, 0.06, 0.16), "Cushion", bevel=0.02)
            return
        for x in (-0.32, 0.42):
            for z in (-0.21, 0.21):
                bamboo(V3(x, 0.05, z), V3(x, 0.98, z), 0.015, 3, "BamLight", "BamNode", segs=8)
        for z in (-0.21, 0.21):
            bamboo(V3(-0.4, 0.97, z), V3(0.5, 0.97, z), 0.013, 3, "BamLight", "BamNode", segs=8)
        before = len(bm.verts)
        if jenis == "jajan":
            tenda(0.5, 0.36, 0.95, 1.12, "AwnTerra", n=8)
        else:
            bm.verts.ensure_lookup_table()
            thatch(0.46, [(0.0, 1.2), (0.18, 1.06), (0.38, 0.92)], rng, tones=("Thatch0", "Thatch1"))
            for v in list(bm.verts)[before:]:
                v.co.x += 0.05
        box((0.05, 0.2, 0), (0.66, 0.02, 0.42), "BamSlat", bevel=0.004)
        for x in (-0.24, 0.34):
            box((x, 0.125, 0), (0.03, 0.14, 0.38), "PostW", bevel=0.003)
        if jenis == "buah":
            for i, (x, z, m) in enumerate(((-0.16, 0.11, "TailRed"), (0.05, 0.11, "ClothB"), (0.26, 0.11, "Tea2"), (-0.16, -0.11, "Batagor"), (0.05, -0.11, "PetalR"), (0.26, -0.11, "AngYellow"))):
                keranjang((x, 0.21, z), 0.092, 0.06, "Weave1" if i % 2 else "Weave0")
                for k in range(12):
                    a, q = k * 2.4, 0.066 * math.sqrt((k + 0.3) / 12)
                    ball((x + math.cos(a) * q, 0.275 + 0.03 * (1 - q / 0.066) + rng.uniform(0, 0.006), z + math.sin(a) * q), 0.025, m, sub=2)
        elif jenis == "jajan":
            cyl(V3(-0.13, 0.21, 0.02), Y, 0.09, 0.05, "Steel", segs=18)
            for k in range(3):
                tlathe([(0.001, 0), (0.115, 0), (0.12, 0.05), (0.108, 0.055), (0.001, 0.055)], V3(-0.13, 0.26 + 0.057 * k, 0.02), Y, "Weave0" if k % 2 else "BamSlat", segs=24)
            tlathe([(0.12, 0), (0.08, 0.035), (0.02, 0.05), (0.02, 0.07), (0.001, 0.072)], V3(-0.13, 0.43, 0.02), Y, "BamDark", segs=24)
            for x, z in ((0.13, 0.1), (0.3, 0.1), (0.13, -0.1), (0.3, -0.1)):
                tlathe([(0.001, 0), (0.07, 0), (0.082, 0.014), (0.076, 0.018), (0.001, 0.01)], V3(x, 0.21, z), Y, "Tea1", segs=18)
                for k in range(6):
                    ball((x + math.cos(k * 1.05) * 0.043, 0.238, z + math.sin(k * 1.05) * 0.043), 0.022, "Batagor" if z > 0 else "PetalW", sub=2, rng=rng, rough=0.08)
        else:
            for x, z, w in ((-0.17, 0.1, ("PetalR", "PetalW")), (0.05, 0.1, ("PetalY",)), (0.27, 0.1, ("PetalV", "PetalW")), (-0.17, -0.1, ("PetalV",)), (0.05, -0.1, ("PetalW", "PetalR")), (0.27, -0.1, ("PetalY", "PetalR"))):
                tlathe([(0.001, 0), (0.05, 0), (0.064, 0.1), (0.056, 0.1), (0.001, 0.08)], V3(x, 0.21, z), Y, "Tin", segs=14)
                seikat((x, 0.31, z), 0.06, w, rng)
        tube3(V3(0.05, 1.0, 0), V3(0.05, 0.86, 0), 0.003, "Steel", segs=4)
        ball((0.05, 0.83, 0), 0.03, "Lamp", sub=2)
    return build


def kios_bunga(rng):
    """Flower stall 1.5 wide: stepped shelves of buckets under a striped canvas, open on +z."""
    for x in (-0.7, 0.7):
        for z, h in ((-0.3, 1.42), (0.34, 1.3)):
            box((x, h / 2, z), (0.04, h, 0.04), "PostW", bevel=0.004)
    box((0, 0.6, -0.31), (1.38, 1.16, 0.024), "Pine", bevel=0.004)
    for i in range(9):
        box((-0.62 + 0.155 * i, 0.6, -0.294), (0.012, 1.1, 0.012), "CartCream")
    for k, (y, z) in enumerate(((0.52, -0.2), (0.32, 0.02), (0.14, 0.23))):
        box((0, y, z), (1.36, 0.026, 0.22), "FloorW", bevel=0.005)
        box((0, y / 2, z + 0.095), (1.34, y, 0.02), "BoardW", bevel=0.004)
        warna = [("PetalR",), ("PetalW", "PetalV"), ("PetalY",), ("PetalV",), ("PetalR", "PetalW"), ("PetalY", "PetalR")]
        for i in range(6):
            x = -0.56 + 0.224 * i
            tlathe([(0.001, 0), (0.052, 0), (0.068, 0.12), (0.06, 0.12), (0.001, 0.1)], V3(x, y + 0.013, z), Y, ("Tin", "Bucket", "CartCream")[(i + k) % 3], segs=14)
            seikat((x, y + 0.13, z), 0.066, warna[(i + 2 * k) % 6], rng, n=10)
    n0 = len(bm.verts)
    tenda(0.82, 0.52, 1.3, 1.52, "AwnPlum", n=12)
    box((0, 1.21, 0.36), (1.3, 0.15, 0.022), "BoardW", bevel=0.005)
    text_mesh("KIOS KEMBANG", V3(0, 1.21, 0.374), X, Y, Z, 0.1, 0.008, "SignCream")
    for x in (-0.86, 0.88):
        tlathe([(0.001, 0), (0.09, 0), (0.12, 0.2), (0.105, 0.2), (0.001, 0.17)], V3(x, 0, 0.2), Y, "Terra", segs=18)
        seikat((x, 0.2, 0.2), 0.1, ("PetalV", "PetalW") if x < 0 else ("PetalR", "PetalY"), rng, n=16, tinggi=0.26)


def papan_danau(rng):
    """Hanging wooden sign for the lake, readable from both sides."""
    for x in (-0.62, 0.62):
        box((x, 0.62, 0), (0.07, 1.28, 0.07), "PostW", bevel=0.008)
        rock(V3(x, 0.02, 0.02), (0.2, 0.12, 0.18), "Stone0", rng)
    beam(V3(-0.78, 1.22, 0), V3(0.78, 1.22, 0), 0.07, 0.06, "PostWH", bevel=0.008)
    thatch(0.86, [(0.0, 1.46), (0.12, 1.37), (0.26, 1.26)], rng, tones=("Ijuk0", "Ijuk1"))
    for x in (-0.38, 0.38):
        tube3(V3(x, 1.19, 0), V3(x, 1.06, 0), 0.007, "RopeB", segs=6)
    box((0, 0.88, 0), (1.06, 0.36, 0.04), "FloorW", bevel=0.01)
    for s in (-1, 1):
        text_mesh("PASAR APUNG", V3(0, 0.93, s * 0.022), X * s, Y, Z * s, 0.125, 0.01, "SignCream")
        text_mesh("DANAU KEMBANG", V3(0, 0.79, s * 0.022), X * s, Y, Z * s, 0.06, 0.007, "ClothB")


def bebek(rng):
    """Duck, bill to +x, y 0 = waterline."""
    ball((0, 0.03, 0), 0.075, "SignCream", sub=2, squash=(1.35, 0.8, 0.9))
    ball((-0.085, 0.066, 0), 0.034, "SignCream", sub=2, squash=(1.3, 0.8, 0.8))
    tube3(V3(0.06, 0.05, 0), V3(0.082, 0.13, 0), 0.026, "SignCream", segs=10)
    ball((0.088, 0.148, 0), 0.037, "SignCream", sub=2)
    box((0.13, 0.14, 0), (0.05, 0.013, 0.036), "Batagor", bevel=0.004)
    for s in (-1, 1):
        ball((0.102, 0.157, s * 0.03), 0.006, "Steel", sub=1)
        ball((-0.015, 0.05, s * 0.055), 0.048, "PetalW", sub=2, squash=(1.35, 0.7, 0.4))


# =========================================================== kampung: rumah warna-warni, menara pandang, stroberi
K.PAL.update({"CatA": ("#e8785e", "plaster"), "CatB": ("#3fa7a3", "plaster"), "CatC": ("#f0bd4a", "plaster"), "CatD": ("#9a7cc4", "plaster"),
              "CatE": ("#7fb35c", "plaster"), "CatF": ("#4f8fc9", "plaster"), "Tanah": ("#5b4030", "stone"), "TanahMuda": ("#6d4e39", "stone"),
              "DaunS0": ("#4c8f3f", "plain"), "DaunS1": ("#66a84d", "plain"), "KayuP": ("#a5743f", "wood_v"), "KayuPH": ("#a5743f", "wood_h")})
RH, RD, RL = 0.6, 0.475, 1.02  # rumah kampung: setengah lebar, setengah dalam, tinggi lantai (JENDELA di timur.js)


def rumah_kampung(cat, pintu, aksen, jenis, bunga):
    """Two-storey kampung house 1.2 wide, front on +z. Window panes are drawn by the page so they can light up."""
    def build(rng):
        HT = 1.98
        box((0, HT / 2, 0), (2 * RH, HT, 2 * RD), cat, bevel=0.012)
        box((0, 0.05, 0), (2 * RH + 0.05, 0.1, 2 * RD + 0.05), "Stone1", bevel=0.01)
        box((0, RL + 0.02, RD), (2 * RH + 0.03, 0.05, 0.05), "Putih", bevel=0.006)
        for s_ in (-1, 1):
            box((s_ * (RH - 0.03), HT / 2, RD), (0.07, HT, 0.03), "Putih", bevel=0.006)
        # door
        box((-0.26, 0.5, RD + 0.012), (0.42, 0.9, 0.04), "Putih", bevel=0.006)
        box((-0.26, 0.49, RD + 0.03), (0.34, 0.84, 0.03), pintu, bevel=0.005)
        for y in (0.28, 0.66):
            box((-0.26, y, RD + 0.048), (0.24, 0.26, 0.012), aksen, bevel=0.005)
        ball((-0.13, 0.48, RD + 0.055), 0.016, "Brass", sub=1)
        box((-0.26, 0.05, RD + 0.13), (0.46, 0.1, 0.2), "Stone0", bevel=0.012)
        # window frames and shutters
        for x, y, w, h in ((0.26, 0.56, 0.32, 0.38), (-0.26, 1.46, 0.28, 0.4), (0.26, 1.46, 0.28, 0.4)):
            for s_ in (-1, 1):
                box((x + s_ * w / 2, y, RD + 0.016), (0.03, h + 0.03, 0.036), "Putih", bevel=0.004)
                box((x, y + s_ * h / 2, RD + 0.016), (w + 0.03, 0.03, 0.036), "Putih", bevel=0.004)
                box((x + s_ * (w / 2 + 0.065), y, RD + 0.014), (0.1, h, 0.022), aksen, bevel=0.004)
                for k in range(5):
                    box((x + s_ * (w / 2 + 0.065), y - h / 2 + h * (k + 0.5) / 5, RD + 0.028), (0.075, h / 7, 0.01), pintu, bevel=0.002)
            box((x, y, RD + 0.014), (0.018, h, 0.022), "Putih")
            box((x, y, RD + 0.013), (w, 0.016, 0.02), "Putih")
        # flower box below the ground window
        box((0.26, 0.31, RD + 0.08), (0.42, 0.09, 0.12), "KayuPH", bevel=0.006)
        for i in range(7):
            x = 0.09 + 0.057 * i
            daun(V3(x, 0.35, RD + 0.08), V3(rng.uniform(-0.6, 0.6), 0.8, 0.7), 0.07, "Tea1", rng)
            kembang(V3(x, 0.41 + 0.02 * (i % 2), RD + 0.1), V3(0, 0.6, 0.8), 0.036, bunga[i % len(bunga)], "Eye")
        # roof
        if jenis == "datar":
            box((0, HT + 0.03, 0), (2 * RH + 0.08, 0.07, 2 * RD + 0.08), "Putih", bevel=0.01)
            for s_ in (-1, 1):
                box((0, HT + 0.14, s_ * RD), (2 * RH + 0.04, 0.16, 0.05), cat, bevel=0.008)
                box((s_ * RH, HT + 0.14, 0), (0.05, 0.16, 2 * RD), cat, bevel=0.008)
            cyl(V3(0.28, HT + 0.06, -0.12), Y, 0.17, 0.34, "Navy", segs=20)
            cyl(V3(0.28, HT + 0.4, -0.12), Y, 0.175, 0.03, "Steel", segs=20)
            for k in range(3):
                potted_plant((-0.4 + 0.2 * k, HT + 0.06, 0.2), rng, 1.3)
        else:
            sisi = jenis == "sisi"  # ridge front to back
            a, b = (RD + 0.12, RH + 0.12) if sisi else (RH + 0.1, RD + 0.16)  # along ridge, across
            y1, y0 = HT + (0.46 if sisi else 0.4), HT - 0.02
            def T(u, y, v):
                return V3(v, y, u) if sisi else V3(u, y, v)
            for s_ in (-1, 1):  # gable ends
                e = RD - 0.004 if sisi else RH - 0.004
                h = RH if sisi else RD
                poly([T(s_ * e, HT - 0.02, -h), T(s_ * e, HT - 0.02, h), T(s_ * e, y1 - 0.05, 0)], cat, T(s_, 0, 0))
            NR, NC = 7, round(2 * a / 0.1)
            for s_ in (-1, 1):
                n_ = T(0, b, s_ * (y1 - y0)).normalized()
                poly([T(-a, y1 - 0.02, 0), T(a, y1 - 0.02, 0), T(a, y0 - 0.02, s_ * b), T(-a, y0 - 0.02, s_ * b)], "PostWH", -n_)
                for r in range(NR):
                    t0, t1 = r / NR, (r + 1.12) / NR
                    for c in range(NC):
                        u = -a + 2 * a * (c + 0.5) / NC
                        m_ = rng.choice(("RoofTile", "RoofTile", "RoofTile2"))
                        p0, p1 = T(u, y1 + (y0 - y1) * t0, s_ * b * t0) + n_ * 0.004, T(u, y1 + (y0 - y1) * min(t1, 1.03), s_ * b * min(t1, 1.03)) + n_ * 0.02
                        beam(p0, p1, 2 * a / NC - 0.005, 0.016, m_, up=n_)
            tube3(T(-a, y1 + 0.012, 0), T(a, y1 + 0.012, 0), 0.028, "RoofTile2", segs=10)
            if sisi:
                cyl(V3(0, HT + 0.17, RD - 0.004), Z, 0.075, 0.02, "Putih", segs=20)
                cyl(V3(0, HT + 0.17, RD + 0.012), Z, 0.055, 0.008, "Navy", segs=20)
        if jenis != "sisi":  # balcony
            box((0, RL + 0.1, RD + 0.15), (1.06, 0.04, 0.3), "Putih", bevel=0.006)
            for x in (-0.48, 0.48):
                beam(V3(x, RL - 0.12, RD), V3(x, RL + 0.08, RD + 0.26), 0.03, 0.03, "PostW")
            for i in range(12):
                box((-0.5 + i / 11, RL + 0.22, RD + 0.285), (0.016, 0.22, 0.016), aksen)
            box((0, RL + 0.34, RD + 0.285), (1.06, 0.026, 0.034), aksen, bevel=0.005)
        else:  # painted flowers between the windows
            for i in range(9):
                a_ = i * 2.4
                q = 0.05 + 0.028 * i
                x, y = q * math.cos(a_) * 1.7, 1.04 + q * 0.35 * math.sin(a_)
                kembang(V3(x, y, RD + 0.03), Z, 0.05 + 0.01 * (i % 3), bunga[i % len(bunga)], "Eye")
        for x in (0.52,):
            potted_plant((x, 0, RD + 0.13), rng, 1.7)
        # back and sides stay plain apart from small windows
        for s_ in (-1, 1):
            box((s_ * (RH + 0.004), 1.4, 0), (0.02, 0.34, 0.3), "Putih", bevel=0.004)
            box((s_ * (RH + 0.012), 1.4, 0), (0.016, 0.28, 0.24), "Navy", bevel=0.003)
        for x in (-0.26, 0.26):
            box((x, 1.4, -RD - 0.004), (0.32, 0.38, 0.02), "Putih", bevel=0.004)
            box((x, 1.4, -RD - 0.012), (0.26, 0.32, 0.016), "Navy", bevel=0.003)
        box((-0.2, 0.47, -RD - 0.01), (0.36, 0.84, 0.03), pintu, bevel=0.005)
    return build


def gapura_kampung(rng):
    """Painted gate over the alley, readable from both sides; clear width 1.3."""
    warna = ("CatA", "CatC", "CatE", "CatB", "CatF", "CatD")
    for x in (-0.74, 0.74):
        for i in range(6):
            box((x, 0.14 + 0.24 * i, 0), (0.17, 0.236, 0.17), warna[(i + (x > 0) * 3) % 6], bevel=0.012)
        ball((x, 1.55, 0), 0.075, "SignCream", sub=2)
    N = 14
    for i in range(N):
        a0, a1 = math.pi * i / N, math.pi * (i + 1) / N
        beam(V3(-0.74 * math.cos(a0), 1.5 + 0.3 * math.sin(a0), 0), V3(-0.74 * math.cos(a1), 1.5 + 0.3 * math.sin(a1), 0), 0.13, 0.1, warna[i % 6])
    box((0, 1.46, 0), (1.32, 0.2, 0.05), "BoardW", bevel=0.01)
    for s_ in (-1, 1):
        text_mesh("KAMPUNG WARNI", V3(0, 1.46, s_ * 0.027), X * s_, Y, Z * s_, 0.115, 0.009, "SignCream")


def jemuran(rng):
    """Washing line with clothes and pennants, 1.5 long along x, hung at y 0."""
    def tali_(x):
        return -0.09 * (1 - (x / 0.75) ** 2)
    polytube([V3(-0.75 + 0.1 * i, tali_(-0.75 + 0.1 * i), 0) for i in range(16)], 0.006, "RopeB", segs=6)
    kain = [("ClothA", 0.2, 0.26), ("Stripe", 0.15, 0.2), ("ClothC", 0.22, 0.3), ("ClothB", 0.14, 0.18), ("ClothE", 0.2, 0.25)]
    x = -0.56
    for m_, w, h in kain:
        N = 6
        for s_ in (-1, 1):
            rows = [[V3(x + w * i / N, tali_(x + w * i / N) - h * j / 5, 0.02 * math.sin(i * 1.9 + j) * j / 5 + s_ * 0.004) for i in range(N + 1)] for j in range(6)]
            surf(rows, m_, Z * s_)
        for q in (0.12, 0.88):
            box((x + w * q, tali_(x + w * q) + 0.005, 0), (0.012, 0.045, 0.02), "KayuP")
        x += w + 0.055


def menara_pandang(rng):
    """Lookout: deck floor at y 1.9, half size 0.75; stairs run to -z, 2.7 long, 0.9 wide (MENARA in timur.js)."""
    H, A = 1.9, 0.75
    for x in (-0.68, 0.68):
        for z in (-0.68, 0.68):
            tube3(V3(x * 1.12, -0.05, z * (1.12 if z > 0 else 1.0)), V3(x, H + 1.5, z), 0.05, "KayuP", segs=12)
            rock(V3(x * 1.12, 0.01, z * (1.12 if z > 0 else 1.0)), (0.17, 0.1, 0.17), "Stone0", rng)
    for z in (0.7,):
        for s_ in (-1, 1):
            beam(V3(s_ * 0.74, 0.12, z + 0.04), V3(-s_ * 0.68, H - 0.14, z), 0.05, 0.03, "KayuPH")
    for x in (-0.72, 0.72):
        for s_ in (-1, 1):
            beam(V3(x, 0.12, s_ * 0.7), V3(x, H - 0.14, -s_ * 0.68), 0.05, 0.03, "KayuPH")
    for k in (-1, 0, 1):
        box((k * 0.62, H - 0.1, 0), (0.06, 0.09, 2 * A), "KayuPH", bevel=0.006)
    for i in range(14):
        z = -A + 2 * A * (i + 0.5) / 14
        box((0, H - 0.018, z), (2 * A + rng.uniform(-0.01, 0.03), 0.036, 2 * A / 14 - 0.008), "KayuPH", bevel=0.005)
    # rails (open at the stairs)
    def pagar(a, b):
        a, b = V3(*a), V3(*b)
        for y, w in ((0.52, 0.05), (0.28, 0.03)):
            beam(a + Y * y, b + Y * y, w, 0.035, "KayuPH", bevel=0.005)
        n = max(2, round((b - a).length / 0.3))
        for i in range(n + 1):
            c = a.lerp(b, i / n)
            box((c.x, c.y + 0.26, c.z), (0.03, 0.52, 0.03), "KayuP", bevel=0.003)
    e = 0.71
    pagar((-e, H, e), (e, H, e))
    pagar((-e, H, -e), (-e, H, e))
    pagar((e, H, -e), (e, H, e))
    pagar((-e, H, -e), (-0.45, H, -e))
    pagar((0.45, H, -e), (e, H, -e))
    # stairs
    RUN, NS = 2.7, 13
    for s_ in (-1, 1):
        beam(V3(s_ * 0.45, H - 0.06, -A), V3(s_ * 0.45, -0.05, -A - RUN), 0.04, 0.13, "KayuPH", up=X)
        a, b = V3(s_ * 0.45, H, -A), V3(s_ * 0.45, 0.0, -A - RUN)
        beam(a + Y * 0.52, b + Y * 0.52, 0.045, 0.035, "KayuPH", bevel=0.005)
        for i in range(6):
            c = a.lerp(b, i / 5)
            box((c.x, c.y + 0.24, c.z), (0.03, 0.56, 0.03), "KayuP", bevel=0.003)
    for i in range(NS):
        t = (i + 0.5) / NS
        box((0, H * (1 - t) - 0.02, -A - RUN * t), (0.88, 0.034, RUN / NS + 0.015), "KayuPH", bevel=0.005)
    # roof
    y0, y1, R_ = H + 1.42, H + 2.02, 0.98
    for i in range(4):
        a0 = math.pi / 4 + i * math.pi / 2
        c0, c1 = [V3(math.cos(q) * R_ * 1.414, y0, math.sin(q) * R_ * 1.414) for q in (a0, a0 + math.pi / 2)]
        top = V3(0, y1, 0)
        n_ = (c1 - c0).cross(top - c0).normalized()
        n_ = n_ if n_.y > 0 else -n_
        poly([c0, c1, top], "PostWH", -n_)
        for r in range(8):
            t0, t1 = r / 8, min(1.0, (r + 1.15) / 8)
            p, q = c0.lerp(top, t0), c1.lerp(top, t0)
            p1, q1 = c0.lerp(top, t1), c1.lerp(top, t1)
            m_ = "Ijuk0" if r % 2 else "Ijuk1"
            poly([p + n_ * 0.035, q + n_ * 0.035, q1 + n_ * 0.01, p1 + n_ * 0.01], m_, n_)
            poly([p, q, q + n_ * 0.035, p + n_ * 0.035], m_, V3(n_.x, -0.3, n_.z))
    ball((0, y1 + 0.03, 0), 0.06, "KayuP", sub=2)
    ball((0, H + 1.27, 0), 0.05, "Lamp", sub=2)
    tube3(V3(0, H + 1.3, 0), V3(0, y1 - 0.05, 0), 0.005, "Steel", segs=4)


def bedeng(rng):
    """Strawberry bed 2.0 x 0.4; the ripe berries are drawn by the page so they can be picked."""
    for s_ in (-1, 1):
        box((0, 0.07, s_ * 0.2), (2.04, 0.16, 0.03), "KayuPH", bevel=0.005)
        box((s_ * 1.01, 0.07, 0), (0.03, 0.16, 0.4), "KayuPH", bevel=0.005)
        for x in (-0.99, 0, 0.99):
            box((x, 0.08, s_ * 0.222), (0.035, 0.2, 0.02), "KayuP", bevel=0.003)
    N = 24
    rows = [[V3(-1 + 2 * i / N, 0.115 + 0.03 * math.sin(math.pi * j / 6) + rng.uniform(-0.007, 0.007), -0.19 + 0.38 * j / 6) for i in range(N + 1)] for j in range(7)]
    surf(rows, "Tanah", Y)
    for i in range(8):
        c = V3(-0.875 + 0.25 * i, 0.135, rng.uniform(-0.03, 0.03))
        for k in range(9):
            a = k * 2.4 + rng.uniform(-0.2, 0.2)
            q = 0.05 + 0.011 * k
            t = c + V3(math.cos(a) * q, 0.12 - 0.007 * k, math.sin(a) * q)
            tube3(c, t, 0.004, "Stem", segs=4)
            for d in (-0.7, 0, 0.7):
                daun(t, V3(math.cos(a + d), 0.25, math.sin(a + d)), 0.07, rng.choice(("DaunS0", "DaunS1")), rng)
        for k in range(2):
            a = rng.uniform(0, 6.28)
            kembang(c + V3(math.cos(a) * 0.07, 0.17, math.sin(a) * 0.07), V3(math.cos(a) * 0.4, 1, math.sin(a) * 0.4), 0.024, "PetalW", "Eye")


def papan_stroberi(rng):
    """Small hand-painted sign for the strawberry garden, facing +z."""
    box((0, 0.36, 0), (0.05, 0.74, 0.05), "KayuP", bevel=0.005)
    box((0, 0.62, 0.035), (0.74, 0.3, 0.03), "KayuPH", bevel=0.01)
    text_mesh("KEBUN STROBERI", V3(0, 0.67, 0.052), X, Y, Z, 0.08, 0.006, "SignCream")
    text_mesh("SILAKAN PETIK", V3(0, 0.56, 0.052), X, Y, Z, 0.052, 0.005, "ClothB")


FX = -0.55                                     # stream / waterfall line
SPRING = (-0.55, 3.75)                         # spring feeding the waterfall
PROFILE = [(0.0, 0.0), (0.09, -0.04), (0.16, -0.14), (0.24, -0.7), (0.33, -0.79), (0.9, -0.86), (1.0, -1.0), (1.15, -1.52),
           (1.3, -1.6), (1.9, -1.66), (2.8, -1.86), (4.1, -2.6)]


def sm(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def edge_r(a):
    d = abs(a + 1.75)
    d = math.tau - d if d > math.pi else d
    e = a + 0.2
    timur = 7.5 * (1 - (sm(0.2, 0.65, -e) if e < 0 else sm(0.35, 1.0, e)))  # square and Gedung Sate
    apron = 4.0 * (1 - sm(0.55, 1.25, d))  # low land on the town side for the station
    return ISLE_R * (1 + 0.09 * math.sin(3 * a + SEED * 1.7) + 0.05 * math.sin(5 * a + SEED * 2.9)) + apron + timur + 1.78 * (1 - sm(0.45, 1.1, abs(a - 1.38)))


def prof_y(d):
    if d <= 0:
        return 0.0
    p = PROFILE[0]
    for q in PROFILE[1:]:
        if d <= q[0]:
            return p[1] + (d - p[0]) / (q[0] - p[0]) * (q[1] - p[1])
        p = q
    return PROFILE[-1][1]


def raw_h(x, z):
    e = sm(0, 1.5, edge_r(math.atan2(z, x)) - math.hypot(x, z))
    w = 1 - sm(2.5, 5.9, abs(x + 0.3))
    cl = 1 - sm(0.5, 1.15, abs(x - FX))
    f = sm(0.75, 3.7, z) * (1 - cl) + sm(1.75, 2.35, z) * cl
    wob = 1 + 0.05 * math.sin(x * 2.3 + z) + 0.04 * math.sin(z * 3.1 - x * 1.7)
    h = 4.9 * w * f * e * wob * (1 - sm(4.6, 6.3, z))
    m = sm(0.4, 0.75, math.hypot(x - SPRING[0], z - SPRING[1]))
    h = h * m + min(h, 3.25) * (1 - m)
    if 1.7 < z < 4:
        h += (min(h, 3.4) - h) * (1 - sm(0.2, 0.42, abs(x - FX)))
    return h


def ground_h(x, z):
    h = raw_h(x, z)
    if 0.02 < h < 2.0 and abs(x - FX) > 1:
        s = 0.33
        k = math.floor(h / s)
        h += (s * (k + sm(0.72, 1, h / s - k)) - h) * (1 - sm(4.4, 5.2, z))
    pool = 1 - sm(0.42, 0.66, math.hypot(x - FX, z - 1.35))
    ch = 1 - sm(0.2, 0.34, abs(x - FX - 0.12 * math.sin(z * 1.3))) if z < 1.4 else 0
    return h - 0.3 * max(pool, ch)


def build_tanah():
    b = bmesh.new()
    lay = b.verts.layers.float_color.new("Col")
    NA, NR, NI = 360, 170, 140
    rows = []
    for i in range(NR + 1):
        row = []
        for k in range(NA):
            a = k * math.tau / NA
            rr = edge_r(math.atan2(math.sin(a), math.cos(a)))
            r = rr * (i / NI) if i <= NI else rr + 4.1 * (i - NI) / (NR - NI)
            x, z = math.cos(a) * r, math.sin(a) * r
            d = (r - rr) * 0.92
            h = ground_h(x, z) if d < 0 else 0.0
            y = prof_y(d) + h
            n1 = noise.fractal(Vector((x * 0.9, z * 0.9, 3.1)), 1.0, 2.0, 4)
            n2 = noise.fractal(Vector((x * 3.2, z * 3.2, 7.7)), 1.0, 2.0, 3)
            cliff = abs(x - FX) < 1.0 and 1.6 < z < 2.6 and h > 0.15
            slope = math.hypot(ground_h(x + 0.05, z) - ground_h(x - 0.05, z), ground_h(x, z + 0.05) - ground_h(x, z - 0.05)) / 0.1 if d < -0.1 else 0
            if cliff or (slope > 2.3 and h > 1.9):
                rk = noise.voronoi(Vector((x * 2.2, y * 1.5, z * 2.2)))[0][0]
                bump = (0.5 - rk) * 0.2 + 0.05 * n2
                nx, nz = (0, -1) if cliff else ((x + 0.3) / max(math.hypot(x + 0.3, z - 3), 0.1), (z - 3) / max(math.hypot(x + 0.3, z - 3), 0.1))
                keep = 1 - sm(0.0, 0.3, 0.3 - abs(x - FX)) if cliff or (abs(x - FX) < 0.5 and z < 3.6) else 1
                x += nx * bump * keep
                z += nz * bump * keep
                y += bump * 0.5 * keep
                base = ("#81776a", "#655b50")
                c = Vector(srgb_to_lin(base[0])).lerp(Vector(srgb_to_lin(base[1])), min(1, max(0, 0.5 + n1 * 0.8 + n2 * 0.4)))
            else:
                if d > 0.62:
                    c0, c1 = "#dcc090", "#c8a873"
                elif d > 0.1:
                    c0, c1 = "#8a5b3d", "#6f452d"
                elif h < -0.05:
                    c0, c1 = "#8f876b", "#70694f"
                elif h > 3.2:
                    c0, c1 = "#8d9a5c", "#5b7040"
                elif h > 1.95:
                    c0, c1 = "#4f7f42", "#3e6a37"
                elif h > 0.08:
                    c0, c1 = "#6c9d42", "#7d7a44" if (raw_h(x, z) / 0.33) % 1 > 0.72 else "#548838"
                else:
                    c0, c1 = "#74a243", "#5f8d38"
                n3 = noise.fractal(Vector((x * 11, z * 11, 1.3)), 1.0, 2.0, 2)
                t = min(1, max(0, 0.5 + n1 * 0.7 + n2 * 0.45 + n3 * 0.5))
                c = Vector(srgb_to_lin(c0)).lerp(Vector(srgb_to_lin(c1)), t)
                if h > 1.95 and d < 0:
                    y += 0.09 * n1 + 0.07 * n2
            v = b.verts.new((x, -z, y))
            v[lay] = (c.x, c.y, c.z, 1.0)
            row.append(v)
            if i == 0:
                break
        rows.append(row)
    for k in range(NA):
        b.faces.new([rows[0][0], rows[1][(k + 1) % NA], rows[1][k]])
    for i in range(1, NR):
        for k in range(NA):
            q = (k + 1) % NA
            b.faces.new([rows[i][k], rows[i][q], rows[i + 1][q], rows[i + 1][k]])
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    if sum(f.normal.z for f in b.faces) < 0:
        bmesh.ops.reverse_faces(b, faces=b.faces)
    for f in b.faces:
        f.smooth = True
    me = bpy.data.meshes.new("Tanah")
    b.to_mesh(me)
    b.free()
    me.color_attributes.active_color_index = 0
    me.color_attributes.render_color_index = 0
    ob = bpy.data.objects.new("Tanah", me)
    scene.collection.objects.link(ob)
    mod = ob.modifiers.new("D", "DECIMATE")
    mod.ratio = 0.55
    dg = bpy.context.evaluated_depsgraph_get()
    print("@@TANAH@@", len(ob.evaluated_get(dg).data.loop_triangles) or len(ob.evaluated_get(dg).data.polygons))
    export_glb({"Tanah"}, os.path.join(OUT, "pulau-bandung-tanah.glb"), colors=True)


# =========================================================== jalankan
TOKO = [("TokoBuku", 1.5, "Cream", "Terra", "AwnTerra", "TOKO BUKU", "buku", 1, True, 0.13),
        ("KopiPagi", 1.45, "Sand", "Pine", "AwnPine", "KOPI PAGI", "kopi", 0, False, 0.13),
        ("PiringanHitam", 1.5, "Mint", "Navy", "AwnNavy", "PIRINGAN HITAM", "vinil", 0, False, 0.105),
        ("KainBenang", 1.6, "Blush", "Plum", "AwnPlum", "KAIN & BENANG", "kain", -1, False, 0.11)]
GROUPS = {
    "lapang": ([("Lapang", lapang, 0.0, 0.0), ("AirMancur", air_mancur, 8.0, 0.0), ("Halte", halte, 10.0, 0.0),
                ("MotorA", motor("AngYellow", "ClothA", "SignCream"), 12.0, 0.0), ("MotorB", motor("TailRed", "AngGreen", "AngBiru"), 13.5, 0.0),
                ("AngkotBiru", angkot_biru, 16.0, 0.0), ("AngkotDalam", angkot_dalam, 19.0, 0.0), ("Piknik", piknik, 22.0, 0.0)], 3072, 1536),
    "kampung": ([("RumahA", rumah_kampung("CatA", "CatB", "SignCream", "pelana", ("PetalW", "PetalY")), 0.0, 0.0),
                 ("RumahB", rumah_kampung("CatB", "CatC", "CatA", "sisi", ("PetalR", "PetalW")), 3.0, 0.0),
                 ("RumahC", rumah_kampung("CatC", "CatF", "CatB", "datar", ("PetalR", "PetalV")), 6.0, 0.0),
                 ("RumahD", rumah_kampung("CatD", "CatC", "SignCream", "pelana", ("PetalY", "PetalR")), 9.0, 0.0),
                 ("RumahE", rumah_kampung("CatE", "CatA", "CatC", "sisi", ("PetalW", "PetalV")), 12.0, 0.0),
                 ("RumahF", rumah_kampung("CatF", "CatA", "CatC", "datar", ("PetalY", "PetalW")), 15.0, 0.0),
                 ("GapuraKampung", gapura_kampung, 18.0, 0.0), ("Jemuran", jemuran, 21.0, 0.0), ("MenaraPandang", menara_pandang, 26.0, 0.0),
                 ("Bedeng", bedeng, 31.0, 0.0), ("PapanStroberi", papan_stroberi, 34.0, 0.0)], 3072, 1536),
    "timur": ([("PerahuBuah", perahu("buah"), 0.0, 0.0), ("PerahuJajan", perahu("jajan"), 3.0, 0.0), ("PerahuBunga", perahu("bunga"), 6.0, 0.0),
               ("PerahuKosong", perahu("kosong"), 9.0, 0.0), ("KiosBunga", kios_bunga, 12.0, 0.0), ("PapanDanau", papan_danau, 16.0, 0.0),
               ("Bebek", bebek, 19.0, 0.0)], 2048, 1024),
    "toko": ([(t[0], toko(*t), i * 5.0, 0.0) for i, t in enumerate(TOKO)]
             + [("Kaca" + t[0], kaca(t[0]), i * 5.0, 6.0) for i, t in enumerate(TOKO)] + [("Jalan", jalan, 28.0, 0.0)], 4096, 2048),
    "isi": ([("Angkot", angkot, 0.0, 0.0), ("Gerobak", gerobak, 4.0, 0.0), ("Paviliun", paviliun, 9.0, 0.0), ("Saung", saung, 14.0, 0.8),
             ("Jembatan", jembatan, 17.0, 3.0), ("Dek", dek, 27.0, 1.2), ("Papan", papan, 30.0, 0.0), ("LampuJalan", lampu, 33.0, 0.0),
             ("KacaLampu", lampu_kaca, 34.0, 5.0), ("MejaKopi", meja, 35.5, 0.0), ("Bangku", lambda r: park_bench(0.72, r), 38.0, 0.0),
             ("Pot", pot, 40.0, 0.0)]
            + [(f"Angklung{i}", angklung(i), 45.0 + i, 1.2) for i in range(8)], 4096, 2048),
    "stasiun": ([("StasiunBandung", stasiun, 0.0, 0.0), ("PapanSalam", papan_salam, 6.0, 0.0), ("PanggungTari", panggung_tari, 10.0, 0.0),
                 ("KacaStasiun", kaca("Stasiun"), 16.0, 0.0)], 3072, 1536),
    "ikon": ([("GedungSate", gedung_sate, 0.0, 0.0), ("KacaGedungSate", kaca_sate, 0.0, 5.0), ("BolaBatu", bola_batu, 4.0, 0.0),
              ("PapanBraga", papan_braga, 5.5, 0.0), ("KudaLukis", kuda_lukis, 7.0, 0.0), ("GundulA", gundul(4), 8.5, 0.0),
              ("GundulB", gundul(9), 10.0, 0.0), ("JembatanAA", jembatan_aa, 13.0, 0.0), ("KacaJembatanAA", kaca_jpo, 13.0, 5.0)], 3072, 1536),
    "alam": ([("PinusA", pinus(1.9, 3), 0.0, 0.0), ("PinusB", pinus(1.5, 8), 3.0, 0.0),
              ("PohonUngu", pohon_bunga(("Ungu0", "Ungu1", "Ungu2"), 5), 6.0, 0.0), ("PohonMerah", pohon_bunga(("Pink0", "Pink1", "Pink2"), 11, 1.5), 9.0, 0.0),
              ("TehA", teh(1), 11.5, 0.0), ("TehB", teh(2), 12.5, 0.0),
              ("BungaR", bunga("PetalR", "Eye", 1), 13.5, 0.0), ("BungaY", bunga("PetalY", "Sauce", 2), 14.2, 0.0),
              ("BungaW", bunga("PetalW", "Eye", 3), 14.9, 0.0), ("BungaV", bunga("PetalV", "PetalW", 4), 15.6, 0.0),
              ("BatuA", batu((0.2, 0.15, 0.17), 1), 17.0, 0.0), ("BatuB", batu((0.13, 0.11, 0.15), 2), 18.0, 0.0),
              ("BatuC", batu((0.3, 0.32, 0.24), 3), 19.0, 0.0), ("RumputA", rumput(1), 20.0, 0.0),
              ("RumputB", rumput(2), 20.6, 0.0), ("Semak", semak(4), 21.5, 0.0)], 2048, 1024),
}
if GROUP == "tanah":
    build_tanah()
else:
    props, res, nres = GROUPS[GROUP]
    build_bake_export(props, f"pulau-bandung-{GROUP}", OUT, int(arg("--res", res)), SAMPLES, scene, stats=bool(arg("--stats", "")), unit=1.0,
                      ao_distance=0.4, ao_strength=0.8, normal_res=int(arg("--nres", nres)), rng=random.Random(18))
