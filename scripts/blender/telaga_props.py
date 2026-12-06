"""
Properti Telaga Harapan (petak r3), dimodel di Blender dengan standar
arsip.py, menggantikan versi primitif dari kode
(components/taman/telaga/Props.jsx):

dermaga kayu lapuk (papan bercelah yang sedikit tidak rata, dua balok
memanjang, tiang berlumut sampai dasar, gulungan tali di tiang ujung, tali
tambat ke perahu), jembatan lengkung merah taikobashi (papan dek mengikuti
lengkung, balok sisi, tiang dan dua palang pagar, giboshi perunggu di
tiang ujung, tiang penyangga sampai dasar sungai), lentera batu kasuga
(prop_kit, skala 1,25), bangku taman kayu (prop_kit, skala 1,45) dengan
termos dan cangkir yang tertinggal, rak ema beratap dengan papan harapan
segi lima bertali merah dan coretan tinta, dan perahu dayung (lambung
dua kulit, lis putih, cat dasar merah bata, gading-gading, dua papan
duduk, dua dayung).

Tetap di kode: air, teratai, inti api lentera, goyangan perahu (mesh di
koordinat grupnya), semua lampu. Dermaga dan tali di koordinat dunia,
yang lain di koordinat lokal grupnya di Props.jsx.

Tinggi tanah, dek jembatan dan posisi diambil dari
components/taman/telaga/layout.js ke data/lorong_telaga_layout.json.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/telaga_props.py -- \\
      [--out public/models] [--res 2048] [--samples 128] [--stats 1]
"""
import json
import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene, face, torus  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 128))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()
LAY = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "lorong_telaga_layout.json")))
TL = LAY["telaga"]
DOCK, BRIDGE, WATER_Y, ROWBOAT = TL["DOCK"], TL["BRIDGE"], TL["WATER_Y"], TL["ROWBOAT"]

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403

K.PAL.update({
    "Deck0": ("#857158", "wood_h"), "Deck1": ("#a08b6c", "wood_h"), "DeckWet": ("#6a5a48", "wood_h"),
    "Stringer": ("#5c4b39", "wood_y"), "Pile": ("#6f5e4a", "wood_v"), "PileWet": ("#4a4636", "slime"), "Shingle0": ("#4a3523", "wood_h"), "Shingle1": ("#3e2c1d", "wood_h"),
    "RidgeBark": ("#3a2a1c", "wood_h"), "Mud": ("#3b3426", "stone"),
    "Rope": ("#b59c6e", "cloth"), "RopeDark": ("#a88f62", "cloth"),
    "BridgeRed": ("#b3362c", "paint"), "BridgeRedDark": ("#a32e27", "paint"), "BridgeDeck": ("#5f4a39", "wood_h"),
    "Bronze": ("#8b7b48", "metal"), "BridgePile": ("#4e3c2e", "wood_v"),
    "Thermos": ("#2f5d73", "plain"), "ThermosCap": ("#d8d2c4", "plain"), "Cup": ("#efe8da", "plain"),
    "EmaPost": ("#6a4930", "wood_v"), "EmaRail": ("#6a4930", "wood_h"), "EmaRoof": ("#46321f", "wood_h"),
    "EmaRidge": ("#3c2a1a", "wood_h"), "Ema0": ("#c9a272", "wood_h"), "Ema1": ("#dcb98a", "wood_h"),
    "Ink": ("#3a2a1c", "plain"), "EmaCord": ("#c0392b", "cloth"),
    "Hull": ("#3d6c76", "plain"), "HullLow": ("#6b3a2a", "plain"), "HullStripe": ("#e8e2d2", "plain"),
    "HullIn": ("#9b7a52", "wood_h"), "Gunwale": ("#7a5c3c", "wood_h"), "Thwart": ("#8d6d47", "wood_h"),
    "Oar": ("#a78354", "wood_h"),
})


def lerp_deck(s):
    d = TL["deck"]
    if s <= d[0][0]:
        return d[0][1]
    for (s0, y0), (s1, y1) in zip(d, d[1:]):
        if s <= s1:
            return y0 + (y1 - y0) * (s - s0) / (s1 - s0)
    return d[-1][1]


# --------------------------------------------------------------- dock (world)
def dock(rng):
    x, zl, ze, half, dy = DOCK["x"], DOCK["zLand"], DOCK["zEnd"], DOCK["half"], DOCK["deckY"]
    z = ze + 0.07
    while z < zl:
        wet = max(0.0, min(1.0, (ze + 1.2 - z) / 1.2))
        m = "DeckWet" if rng.random() < wet * 0.8 else ("Deck0" if rng.random() < 0.5 else "Deck1")
        w = half * 2 + rng.uniform(-0.025, 0.025)
        F = Fr(Vector((x + rng.uniform(-0.015, 0.015), dy - 0.021 + rng.uniform(-0.003, 0.003), z)),
               Vector((math.cos(rng.uniform(-0.012, 0.012)), 0, math.sin(rng.uniform(-0.012, 0.012)))), Y, Z)
        F.box((0, 0, 0), (w, 0.042, 0.138), m, rz=rng.uniform(-0.007, 0.007))
        for sx in (-1, 1):  # nail heads over the stringers
            tlathe([(0.006, 0.0), (0.004, 0.003)], F.p(sx * (half - 0.15), 0.021, 0), Y, "Pile", segs=5, cap=True)
        z += 0.152
    L = zl - ze
    for sx in (-1, 1):
        tbox(Vector((x + sx * (half - 0.15), dy - 0.122, ze + L / 2)), X, Y, Z, (0.09, 0.16, L), "Stringer")
    for k in range(int((zl - 0.3 - (ze + 0.1)) / 1.55) + 1):
        zz = ze + 0.1 + k * 1.55
        tbox(Vector((x, dy - 0.215, zz)), X, Y, Z, (half * 2 + 0.06, 0.07, 0.07), "Stringer")  # cross bearer
    for p in TL["dockPosts"]:
        px, pz, end = p["x"], p["z"], p["end"]
        bed = min(p["ground"], dy - 0.3)
        top = dy + (0.55 if end else 0.03)
        wl = WATER_Y + 0.06
        tlathe([(0.088, bed - 0.25), (0.086, wl + 0.12)], (px, 0, pz), Y, "PileWet", segs=12, cap=True)
        wl += 0.12
        tlathe([(0.085, wl), (0.075, top - 0.02), (0.06, top)], (px, 0, pz), Y, "Pile", segs=12, cap=True)
        if end:
            for k, yy in enumerate((dy + 0.35, dy + 0.38, dy + 0.41)):
                torus(bm, B(Vector((px, yy, pz))), R(Y), 0.093, 0.014, M("Rope" if k % 2 else "RopeDark"), seg=16, seg2=6)
    # mooring rope from the end post to the boat's bow, sagging
    a = Vector((x + half + 0.03, dy + 0.4, ze + 0.1))
    b = Vector((ROWBOAT["x"] - 0.06, WATER_Y + 0.25, ROWBOAT["z"] - 1.12))
    pts = []
    for k in range(13):
        t = k / 12
        pts.append(a.lerp(b, t) + Vector((0, -0.22 * 4 * t * (1 - t), 0)))
    polytube(pts, 0.011, "Rope", segs=5)


# ---------------------------------------------------------- bridge (local)
def bridge(rng):
    L, W = BRIDGE["length"], BRIDGE["width"]
    n = 26
    for i in range(n):
        s = -L / 2 + (i + 0.5) * (L / n)
        ang = math.atan((-8 * BRIDGE["rise"] * s) / (L * L))
        c = Vector((s, lerp_deck(s) - 0.023, 0))
        ax = Vector((math.cos(ang), math.sin(ang), 0))
        tbox(c, ax, Vector((-math.sin(ang), math.cos(ang), 0)), Z, (L / n - 0.012, 0.045, W - 0.02),
             "BridgeDeck" if i % 3 else "Deck0")
    for sz in (-1, 1):
        beam_pts = [Vector((s, lerp_deck(s) - 0.1, sz * (W / 2 + 0.01)))
                    for s in [(-L / 2 - 0.08) + (k / 20) * (L + 0.16) for k in range(21)]]
        polytube(beam_pts, 0.075, "BridgeRedDark", segs=8, cap=True)
        posts = 7
        top, mid = [], []
        for k in range(posts):
            s = -L / 2 + 0.1 + (k * (L - 0.2)) / (posts - 1)
            y = lerp_deck(s)
            zz = sz * (W / 2 - 0.045)
            tbox(Vector((s, y + 0.4, zz)), X, Y, Z, (0.07, 0.84, 0.07), "BridgeRed", 0.008)
            top.append(Vector((s, y + 0.8, zz)))
            mid.append(Vector((s, y + 0.42, zz)))
            if k in (0, posts - 1):
                tlathe([(0.05, 0.0), (0.058, 0.03), (0.05, 0.07), (0.026, 0.11), (0.008, 0.15), (0.002, 0.175)],
                       (s, y + 0.82, zz), Y, "Bronze", segs=14, cap=True)
                tlathe([(0.05, 0.0), (0.05, 0.02)], (s, y + 0.8, zz), Y, "Bronze", segs=14, cap=False)

        def dense(pp):
            out = []
            for j in range(len(pp) - 1):
                for t in (0.0, 0.25, 0.5, 0.75):
                    out.append(pp[j].lerp(pp[j + 1], t))
            out.append(pp[-1])
            return out
        polytube(dense(top), 0.034, "BridgeRed", segs=8, cap=True)
        polytube(dense(mid), 0.022, "BridgeRedDark", segs=6, cap=True)
        for sp in TL["supports"]:
            s = sp["s"]
            h0 = sp["ground"] - 0.2
            h1 = lerp_deck(s) - 0.12
            zz = sz * (W / 2 - 0.12)
            tlathe([(0.09, h0), (0.082, WATER_Y + 0.05)], (s, 0, zz), Y, "PileWet", segs=10, cap=True)
            tlathe([(0.082, WATER_Y + 0.05), (0.075, h1)], (s, 0, zz), Y, "BridgePile", segs=10, cap=True)
    for sp in TL["supports"]:  # cross beam under the deck between the piles
        s = sp["s"]
        tbox(Vector((s, lerp_deck(s) - 0.16, 0)), Z, Y, X, (W - 0.1, 0.08, 0.08), "BridgePile")


# ------------------------------------------------------------ small props
def lantern(rng):
    kasuga_lantern(1.25, rng)


def bench(rng):
    s = 1.45
    park_bench(s, rng)
    seat = 0.304 * s + 0.016 * s
    t = Vector((0.62, seat, 0.04))
    tlathe([(0.045, 0.0), (0.047, 0.02), (0.047, 0.24), (0.04, 0.26)], t, Y, "Thermos", segs=16, cap=True)
    tlathe([(0.05, 0.25), (0.052, 0.31), (0.044, 0.318)], t, Y, "ThermosCap", segs=16, cap=True)
    cup = Vector((0.48, seat, 0.09))
    tlathe([(0.03, 0.0), (0.036, 0.08), (0.032, 0.08), (0.026, 0.008)], cup, Y, "Cup", segs=14)
    tlathe([(0.03, 0.0), (0.002, 0.0)], cup, -Y, "Cup", segs=14)
    torus(bm, B(cup + Vector((0.04, 0.04, 0))), R(Z), 0.018, 0.005, M("Cup"), seg=10, seg2=5)


def ema(rng):
    for sx in (-1, 1):
        tbox(Vector((sx * 0.86, 0.86, 0)), X, Y, Z, (0.09, 1.72, 0.09), "EmaPost", 0.012)
        rock((sx * 0.86, 0.03, 0), (0.12, 0.06, 0.12), "Rock1", rng, sub=1, rough=0.08, flat=0.5)
    for y in (0.84, 1.24):
        tbox(Vector((0, y, 0)), X, Y, Z, (1.84, 0.05, 0.05), "EmaRail")
    tbox(Vector((0, 1.67, 0)), X, Y, Z, (2.1, 0.08, 0.12), "EmaRail", 0.01)
    # roof: a board deck covered by rows of overlapping cedar shingles, each a little different,
    # with a half-round ridge cap
    for sz in (-1, 1):
        a = sz * 0.42
        ay = Vector((0, math.cos(a), -math.sin(a)))
        az = Vector((0, math.sin(a), math.cos(a)))
        tbox(Vector((0, 1.79, sz * 0.15)), X, ay, az, (2.3, 0.02, 0.36), "EmaRoof")
        for row in range(4):
            t = 0.17 - row * 0.1  # along the slope, eave first
            x = -1.15
            while x < 1.15:
                w = rng.uniform(0.08, 0.14)
                w = min(w, 1.15 - x)
                c = Vector((0, 1.79, sz * 0.15)) + az * (t * sz) + ay * (0.016 + row * 0.004)
                c.x = x + w / 2
                tbox(c, X, ay, az, (w - 0.006, 0.008, 0.14 + rng.uniform(-0.01, 0.01)),
                     "Shingle0" if rng.random() < 0.55 else "Shingle1")
                x += w
    tlathe([(0.04, 0.0), (0.04, 2.36)], Vector((-1.18, 1.86, 0)), X, "RidgeBark", segs=10, cap=True)
    w, h, d = 0.15, 0.105, 0.008
    outline = [(-w / 2, 0), (w / 2, 0), (w / 2, h * 0.68), (0, h), (-w / 2, h * 0.68)]
    for railY in (0.84, 1.24):
        for side in (-1, 1):
            px = -0.78
            while px <= 0.78:
                if rng.random() >= 0.12:
                    F = frame((px, railY, side * 0.034), (rng.uniform(-0.06, 0.06), 0 if side > 0 else math.pi,
                                                          rng.uniform(-0.09, 0.09)))
                    yo = -h - 0.018
                    front = [F.p(x_, y_ + yo, d / 2) for (x_, y_) in outline]
                    back = [F.p(x_, y_ + yo, -d / 2) for (x_, y_) in outline]
                    m = "Ema0" if rng.random() < 0.5 else "Ema1"
                    poly(front, m, want=F.ez)
                    poly(back[::-1], m, want=-F.ez)
                    for k in range(5):
                        k2 = (k + 1) % 5
                        poly([front[k], back[k], back[k2], front[k2]], m)
                    for j in range(rng.randint(2, 3)):  # handwritten lines
                        yy = yo + 0.022 + j * 0.022
                        ln = rng.uniform(0.05, 0.1)
                        F.box((rng.uniform(-0.01, 0.01), yy, d / 2 + 0.0006), (ln, 0.005, 0.0012), "Ink",
                              rz=rng.uniform(-0.08, 0.08), front=True)
                    polytube([F.p(0, -0.004, 0), F.p(0, -0.026, 0)], 0.003, "EmaCord", segs=4)
                px += 0.105 + rng.random() * 0.03


def rowboat(rng):
    Lb, Bb, Db, Tb = 2.5, 0.92, 0.36, 0.024
    nx, nphi = 22, 12

    def half_w(x):
        u = max(-1.0, min(1.0, x / (Lb / 2)))
        if u >= 0:
            return (Bb / 2) * max(0.0, 1 - u * u) ** 0.55
        return (Bb / 2) * (0.6 + 0.4 * max(0.0, 1 - u * u) ** 0.5)

    def sheer(x):
        return Db + 0.07 * (x / (Lb / 2)) ** 2

    def shell(inset):
        rows = []
        for i in range(nx + 1):
            x = -Lb / 2 + (i / nx) * Lb
            w = max(0.004, half_w(x) - inset)
            top = sheer(x)
            rows.append([Vector((x, inset + (top - inset) * (1 - math.cos(-math.pi / 2 + j / nphi * math.pi)),
                                 w * math.sin(-math.pi / 2 + j / nphi * math.pi))) for j in range(nphi + 1)])
        return rows
    out = shell(0.0)
    vs = [[bm.verts.new(B(p)) for p in row] for row in out]
    for i in range(nx):
        for j in range(nphi):
            f = face(bm, [vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]], M("Hull"), True)
            c = (out[i][j] + out[i + 1][j + 1]) / 2
            top = sheer(c.x)
            f.material_index = M("HullLow") if c.y < 0.13 else (M("HullStripe") if top - 0.075 < c.y < top - 0.035
                                                                  else M("Hull"))
            axis = Vector((c.x, top, 0))
            if f.normal.dot(R(c - axis)) < 0:
                f.normal_flip()
    inn = shell(Tb)
    vi = [[bm.verts.new(B(p)) for p in row] for row in inn]
    for i in range(nx):
        for j in range(nphi):
            f = face(bm, [vi[i][j], vi[i + 1][j], vi[i + 1][j + 1], vi[i][j + 1]], M("HullIn"), True)
            c = (inn[i][j] + inn[i + 1][j + 1]) / 2
            axis = Vector((c.x, sheer(c.x), 0))
            if f.normal.dot(R(c - axis)) > 0:
                f.normal_flip()
    # transom (outside and inside)
    for rows_, m, sg in ((out, "Hull", -1), (inn, "HullIn", 1)):
        f = face(bm, [bm.verts.new(B(p)) for p in rows_[0]], M(m))
        if f.normal.dot(R(Vector((sg, 0, 0)))) < 0:
            f.normal_flip()
    for sz in (-1, 1):
        rim = [Vector((x, sheer(x) + 0.008, sz * max(0.01, half_w(x) - Tb / 2)))
               for x in [-Lb / 2 + (i / nx) * Lb * 0.995 for i in range(nx + 1)]]
        polytube(rim, 0.02, "Gunwale", segs=6, cap=True)
    for xr in (-0.85, -0.45, -0.05, 0.35, 0.75):  # ribs
        hw = half_w(xr) - Tb - 0.006
        pts = []
        for j in range(nphi + 1):
            phi = -math.pi / 2 + j / nphi * math.pi
            top = sheer(xr)
            pts.append(Vector((xr, Tb + 0.006 + (top - Tb - 0.03) * (1 - math.cos(phi)), hw * math.sin(phi))))
        polytube(pts, 0.012, "HullIn", segs=4)
    for sx in (-0.5, 0.32):
        tbox(Vector((sx, 0.25, 0)), X, Y, Z, (0.2, 0.026, (half_w(sx) - Tb) * 2), "Thwart", 0.006)
    for sz in (-1, 1):
        F = frame((-0.05, 0.29, sz * 0.17), (0, sz * 0.08, sz * 0.05))
        polytube([F.p(-0.9, 0, 0), F.p(0.78, 0, 0)], 0.017, "Oar", segs=6, cap=True)
        F.box((0.98, 0, 0), (0.42, 0.012, 0.13), "Oar")
        tlathe([(0.022, 0.0), (0.022, 0.1)], F.p(-0.9, 0, 0), -F.ex, "Oar", segs=8, cap=True)


PROPS = [("Dermaga", dock, 0.0, 0.0), ("Jembatan", bridge, 6.0, 0.0), ("Lentera", lantern, 10.0, 0.0),
         ("Bangku", bench, 12.5, 0.0), ("Ema", ema, 15.5, 0.0), ("Perahu", rowboat, 19.0, 0.0)]

build_bake_export(PROPS, "telaga-props", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")),
                  rng=random.Random(3303))
