"""
Panggung Terbuka Peta (keadaan pulih), dimodel ulang di Blender dengan standar
arsip.py / rumah.py: tata letak dan ukuran sama dengan kit/stageKit.js (STAGE),
tapi semua bagian dibangun sungguhan.

- Pelataran: batu tempel lengkung satu per satu dengan tepi tumpul, tinggi
  sedikit beda per batu, nat gelap dan lumut di beberapa celah; batu tepi.
- Panggung: kaki batu kali, papan jati dengan paku di atas balok, lis gelap,
  dua anak tangga dengan tepi aus.
- Proscenium: tiang kayu bertepi tumpul di kaki batu, kepala kuningan, siku,
  balok; atap pelana dengan genteng datar satu per satu, usuk dan lisplang;
  tympanum papan krem dengan jendela bundar berbingkai emas dan jeruji.
- Tirai beludru dengan lipatan dalam (dua muka), valans bergelombang dengan
  rumbai emas bergerigi, pengikat emas dan rumbai.
- Dinding papan belakang, bingkai latar lukis, sayap kisi, lampu kaki, tutup
  lentera, menara spotlight besi (lensa, sirip, pintu cahaya), bangku papan
  lengkung di atas balok batu, semak, tali katrol dan peti di belakang.

Tetap di kode (PanggungStage.jsx): kaca menyala (jendela bundar, lampu kaki,
lentera, lensa), latar lukis, kerucut sinar, genangan cahaya, taiko, penonton.
Posisi semuanya tetap, jadi model ini harus menjaga STAGE.

Bingkai lokal = grup PetaPanggung: +z panggung, -z penonton, y = 0 tanah.
three.js (x, y, z) -> Blender (x, -z, y). Hasil: mesh Body + Wood (kayu poles).

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/panggung.py -- \
      [--out public/models] [--res 2048] [--samples 128] [--preview <folder>]
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import (  # noqa: E402
    arg, bake_material, bake_outdoor, clear_scene, export_glb, render_previews, save_webp, setup_cycles,
    split_by_material, torus, tris, unwrap,
)

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 128))
PREVIEW = arg("--preview", "")
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402

rng = random.Random(4242)
TAU = math.tau

S = dict(plazaR=2.02, paveY=0.055, deckY=0.36, stX=1.25, stZ0=0.35, stZ1=1.5, postX=1.13, postZF=0.44,
         postZB=1.42, eaveY=1.66, pitch=0.5)
BD = dict(x=0.0, y=0.975, z=1.37, w=2.12, h=1.13)
SPOT_PIVOT = V(1.36, 1.9, -1.16)
SPOT_TARGET = V(0.0, 0.37, 0.84)

PAL.update({
    "PaveA": ("#a59479", "stone"), "PaveB": ("#8b7a62", "stone"), "PaveC": ("#bcad92", "stone"),
    "Curb": ("#9a8b74", "stone"), "Joint": ("#4f463b", "plain"), "Moss": ("#5f7034", "plain"),
    "DeckA": ("#a8693a", "wood_h"), "DeckB": ("#8c522e", "wood_h"), "DeckC": ("#ba7a46", "wood_h"),
    "Post": ("#4a2c18", "wood_v"), "PostAlt": ("#64402a", "wood_v"), "Beam": ("#3c2414", "wood_h"),
    "Cream": ("#efe2c6", "plaster"), "Velvet": ("#a3222a", "plain"), "VelvetBack": ("#5a1016", "plain"),
    "Gold": ("#d6ad55", "plain"), "GoldDeep": ("#9a7430", "plain"), "SeatA": ("#b47c48", "wood_h"),
    "SeatB": ("#956339", "wood_h"), "IronHi": ("#4a443e", "plain"), "Rope": ("#b89a62", "wood_h"),
    "Rib": ("#7a3a22", "plain"), "Crate": ("#8a6440", "wood_v"),
    "S0": ("#a8492e", "roof"), "S1": ("#8a3a24", "roof"), "S2": ("#bd5a38", "roof"),
})
WOOD = ["DeckA", "DeckB", "DeckC", "Post", "PostAlt", "Beam", "SeatA", "SeatB"]


def arc_block(cx, cz, r0, r1, a0, a1, y_lo, y_hi, m, segs=3, ch=0.006, tilt=(0.0, 0.0)):
    """Curved block (pavers, bench planks) with chamfered top edges. tilt = (radial, along) slope of the top."""
    def P(r, a, y):
        return V(cx + r * math.cos(a), y, cz + r * math.sin(a))
    angs = [a0 + (a1 - a0) * i / segs for i in range(segs + 1)]
    rm = (r0 + r1) / 2

    def ytop(r, a):
        return y_hi + tilt[0] * (r - rm) + tilt[1] * (a - (a0 + a1) / 2) * rm
    inner = r0 > 1e-4
    ri, ro = (r0 + ch if inner else 0.0), r1 - ch
    top_i = [P(ri, a, ytop(ri, a)) for a in angs]
    top_o = [P(ro, a, ytop(ro, a)) for a in angs]
    if inner:
        grid(top_o, top_i, m, Y, smooth=False)
    else:
        for i in range(segs):
            poly([P(0, 0, ytop(0, 0)), top_o[i], top_o[i + 1]], m, Y)
    ch_o = [P(r1, a, ytop(r1, a) - ch) for a in angs]
    grid(top_o, ch_o, m, V(math.cos((a0 + a1) / 2), 1, math.sin((a0 + a1) / 2)), smooth=False)
    bot_o = [P(r1, a, y_lo) for a in angs]
    grid(ch_o, bot_o, m, V(math.cos((a0 + a1) / 2), 0, math.sin((a0 + a1) / 2)), smooth=False)
    if inner:
        ch_i = [P(r0, a, ytop(r0, a) - ch) for a in angs]
        grid(top_i, ch_i, m, V(-math.cos((a0 + a1) / 2), 1, -math.sin((a0 + a1) / 2)), smooth=False)
        bot_i = [P(r0, a, y_lo) for a in angs]
        grid(ch_i, bot_i, m, V(-math.cos((a0 + a1) / 2), 0, -math.sin((a0 + a1) / 2)), smooth=False)
    for a, sgn in ((a0, -1), (a1, 1)):
        tang = V(-math.sin(a), 0, math.cos(a)) * sgn
        if inner:
            pts = [P(r0, a, y_lo), P(r1, a, y_lo), P(r1, a, ytop(r1, a) - ch), P(ro, a, ytop(ro, a)),
                   P(ri, a, ytop(ri, a)), P(r0, a, ytop(r0, a) - ch)]
        else:
            pts = [P(0, a, y_lo), P(r1, a, y_lo), P(r1, a, ytop(r1, a) - ch), P(ro, a, ytop(ro, a)),
                   P(0, a, ytop(0, a))]
        poly(pts, m, tang)


# --------------------------------------------------------------------------
def plaza():
    R_, Yp = S["plazaR"], S["paveY"]
    edges = [0, 0.26, 0.48, 0.7, 0.92, 1.14, 1.36, 1.58, 1.8, R_]
    gap = 0.012
    for ri in range(len(edges) - 1):
        curb = ri == len(edges) - 2
        r0 = 0 if ri == 0 else edges[ri] + gap / 2
        r1 = edges[ri + 1] - gap / 2
        rm = max(0.12, (r0 + r1) / 2)
        n = 4 if ri == 0 else max(8, round(TAU * rm / (0.34 if curb else 0.27)))
        off = rng.random() * TAU
        for k in range(n):
            ga = gap / (2 * rm)
            a0 = off + TAU * k / n + ga
            a1 = off + TAU * (k + 1) / n - ga
            top = Yp + rng.uniform(-0.004, 0.004) + (0.014 if curb else 0)
            m = "Curb" if curb else rng.choice(["PaveA", "PaveA", "PaveB", "PaveC"])
            segs = max(2, round((a1 - a0) * r1 / 0.15))
            arc_block(0, 0, r0, r1, a0, a1, Yp - 0.03, top, m, segs, ch=0.008,
                      tilt=(rng.uniform(-0.012, 0.012), rng.uniform(-0.01, 0.01)))
            # Moss in a few joints.
            if not curb and ri > 1 and rng.random() < 0.09:
                a = a1 + ga
                for j in range(3):
                    rr = r0 + (r1 - r0) * (j + 0.5) / 3
                    blob(V(rr * math.cos(a), Yp - 0.002, rr * math.sin(a)), 0.016, "Moss", rng,
                         squash=(1, 0.35, 1), sub=0, rough=0.3)
    # Joint bed under the stones, flaring to the ground.
    tlathe([(R_ + 0.06, -0.02), (R_ + 0.015, Yp - 0.012), (0.001, Yp - 0.012)], V(0, 0, 0), Y, "Joint", segs=48,
           smooth=False)


def deck():
    cz = (S["stZ0"] + S["stZ1"]) / 2
    hz = (S["stZ1"] - S["stZ0"]) / 2
    K.OFF[1] = cz
    plinth(S["stX"] - 0.01, hz - 0.01, S["paveY"] - 0.01, S["deckY"] - 0.075, rng)
    K.OFF[1] = 0.0
    fy = S["deckY"] - 0.0365
    for z in (S["stZ0"] - 0.015, S["stZ1"] + 0.015):
        G.box((0, fy, z), (S["stX"] * 2 + 0.06, 0.075, 0.03), "Post", bevel=0.005)
    for s in (-1, 1):
        G.box((s * (S["stX"] + 0.015), fy, cz), (0.03, 0.074, S["stZ1"] - S["stZ0"] + 0.002), "Post", bevel=0.005)
    n = 12
    for i in range(n):
        z0 = S["stZ0"] + (S["stZ1"] - S["stZ0"]) * i / n
        z1 = S["stZ0"] + (S["stZ1"] - S["stZ0"]) * (i + 1) / n
        m = ["DeckA", "DeckB", "DeckC"][i % 3] if rng.random() < 0.7 else rng.choice(["DeckA", "DeckC"])
        G.box((rng.uniform(-0.003, 0.003), S["deckY"] - 0.014 + rng.uniform(-0.001, 0.001), (z0 + z1) / 2),
              (S["stX"] * 2 - 0.004, 0.028, z1 - z0 - 0.006), m, bevel=0.0035)
    steps = [(0.158, S["stZ0"] - 0.24, 0.7), (0.259, S["stZ0"] - 0.142, 0.66)]
    for i, (top, z0, w) in enumerate(steps):
        zb = S["stZ0"] - 0.032
        h = top - (S["paveY"] - 0.01)
        G.box((0, S["paveY"] - 0.01 + h / 2, (z0 + zb) / 2), (w, h, zb - z0), "DeckB", bevel=0.005)
        G.box((0, top + 0.002, z0 + 0.016), (w + 0.01, 0.014, 0.034), "DeckC", bevel=0.005)
        for s in (-1, 1):
            G.box((s * (w / 2 - 0.02), top - 0.03, z0 + 0.005), (0.03, 0.05, 0.012), "Post")


def proscenium():
    cz = (S["postZF"] + S["postZB"]) / 2
    post_top = S["eaveY"] - 0.1
    for z in (S["postZF"], S["postZB"]):
        for s in (-1, 1):
            x = s * S["postX"]
            G.box((x, S["deckY"] + 0.03, z), (0.135, 0.06, 0.135), "PaveC", bevel=0.014)
            G.box((x, S["deckY"] + 0.066, z), (0.1, 0.014, 0.1), "PaveC", bevel=0.004)
            G.box((x, (S["deckY"] + 0.07 + post_top - 0.03) / 2, z), (0.085, post_top - S["deckY"] - 0.1, 0.085),
                  "Post", bevel=0.012)
            G.box((x, post_top - 0.014, z), (0.11, 0.028, 0.11), "Gold", bevel=0.006)
            G.box((x, post_top - 0.042, z), (0.095, 0.028, 0.095), "Beam", bevel=0.005)
            if z == S["postZF"]:
                fr = Fr(V(x - s * 0.08, post_top - 0.09, z), V(-s, 0, 0), Y, V(0, 0, -s))
                fr.box((0, 0, 0), (math.hypot(0.16, 0.16), 0.034, 0.042), "Beam", rz=math.pi * 0.25, bevel=0.006)
                # Carved bracket tip.
                fr.box((0.07, 0.09, 0), (0.05, 0.03, 0.044), "Beam", bevel=0.008)
    for z in (S["postZF"], S["postZB"]):
        G.box((0, S["eaveY"] - 0.05, z), (S["postX"] * 2 + 0.18, 0.1, 0.1), "Beam", bevel=0.01)
    for s in (-1, 1):
        G.box((s * S["postX"], S["eaveY"] - 0.0525, cz), (0.09, 0.085, S["postZB"] - S["postZF"] - 0.08), "Beam",
              bevel=0.008)
    hw = S["postX"] + 0.05
    hd = (S["postZB"] - S["postZF"]) / 2 + 0.03
    K.OFF[1] = cz
    v0 = len(bm.verts)
    ya, yr, D = gable_roof(hw, hd, S["eaveY"], S["pitch"], 0.15, 0.13, ["S0", "S1", "S2"], "flat", rng, board="Beam",
                           exp=0.056, tw=0.054, gutter_side=0)
    sag_house(v0, S["eaveY"], yr, 0.016, "z", D)
    K.OFF[1] = 0.0
    # Tympanum front and back gable: cream boards with battens and a bottom rail.
    for zf, face_z in ((S["postZF"] - 0.042, -1), (S["postZB"] + 0.012, 1)):
        pts = [V(-hw, S["eaveY"], zf), V(hw, S["eaveY"], zf), V(0, ya - 0.01, zf)]
        back = [p + V(0, 0, 0.03) for p in pts]
        poly(pts, "Cream", V(0, 0, -1))
        poly(back, "Cream", V(0, 0, 1))
        for i in range(3):
            j = (i + 1) % 3
            a, b = pts[i], pts[j]
            dx, dy = b.x - a.x, b.y - a.y
            poly([a, b, back[j], back[i]], "Cream", V(dy, -dx, 0))
        zz = zf - 0.004 if face_z < 0 else zf + 0.034
        x = -hw + 0.12
        while x < hw - 0.08:
            h = (ya - 0.01 - S["eaveY"]) * (1 - abs(x) / hw) - 0.02
            if h > 0.04:
                G.box((x, S["eaveY"] + h / 2, zz), (0.014, h, 0.008), "Cream")
            x += 0.16
        G.box((0, S["eaveY"] + 0.018, zz), (hw * 2 - 0.04, 0.03, 0.014), "Beam")
    oy = S["eaveY"] + (ya - S["eaveY"]) * 0.4
    oz = S["postZF"] - 0.046
    torus(bm, B(V(0, oy, oz)), R(V(0, 0, 1)), 0.115, 0.016, M("Gold"), seg=28, seg2=6)
    torus(bm, B(V(0, oy, oz + 0.002)), R(V(0, 0, 1)), 0.142, 0.01, M("GoldDeep"), seg=28, seg2=5)
    for i in range(4):
        G.box((0, oy, oz - 0.005), (0.22, 0.012, 0.008), "Beam", rz=i * math.pi / 4)
    # Back wall boards.
    n = 20
    W = S["postX"] * 2 + 0.08
    for i in range(n):
        x = -W / 2 + W * (i + 0.5) / n
        G.box((x, (S["eaveY"] - 0.1 + S["deckY"]) / 2, S["postZB"] + 0.02 + rng.uniform(-0.002, 0.002)),
              (W / n - 0.006, S["eaveY"] - 0.1 - S["deckY"], 0.03), rng.choice(["PostAlt", "Post"]), bevel=0.003)
    G.box((0, S["deckY"] + 0.3, S["postZB"] + 0.04), (W, 0.04, 0.02), "Beam", bevel=0.004)
    G.box((0, S["eaveY"] - 0.25, S["postZB"] + 0.04), (W, 0.04, 0.02), "Beam", bevel=0.004)
    # Backdrop frame.
    fz = BD["z"] - 0.012
    G.box((0, BD["y"] + BD["h"] / 2 + 0.025, fz), (BD["w"] + 0.1, 0.05, 0.035), "Beam", bevel=0.005)
    G.box((0, BD["y"] - BD["h"] / 2 - 0.025, fz), (BD["w"] + 0.1, 0.05, 0.035), "Beam", bevel=0.005)
    for s in (-1, 1):
        G.box((s * (BD["w"] / 2 + 0.025), BD["y"], fz), (0.05, BD["h"], 0.035), "Beam", bevel=0.005)
    # Lattice wings in the rear half of both sides.
    for s in (-1, 1):
        x = s * (S["postX"] + 0.002)
        z0, z1, ytop = 0.95, S["postZB"] - 0.05, 1.32
        G.box((x, ytop, (z0 + z1) / 2), (0.035, 0.035, z1 - z0), "Beam", bevel=0.004)
        G.box((x, S["deckY"] + 0.06, (z0 + z1) / 2), (0.035, 0.035, z1 - z0), "Beam", bevel=0.004)
        G.box((x, (ytop + S["deckY"]) / 2, z0), (0.035, ytop - S["deckY"], 0.035), "Beam", bevel=0.004)
        for k in range(1, 8):
            z = z0 + (z1 - z0) * k / 8
            G.box((x, (ytop + S["deckY"] + 0.06) / 2, z), (0.018, ytop - S["deckY"] - 0.1, 0.012), "PostAlt")
        for k in range(1, 6):
            y = S["deckY"] + 0.06 + (ytop - S["deckY"] - 0.06) * k / 6
            G.box((x, y, (z0 + z1) / 2), (0.012, 0.014, z1 - z0), "PostAlt")
    return ya


def cloth(nu, nv, fn, mat_at, facing, thick=0.007):
    """Two-sided cloth from fn(u, v); front faces towards `facing`, back offset by `thick` (darker)."""
    pts = [[fn(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)]
    F = Vector(facing)
    nrm = []
    for j in range(nv + 1):
        row = []
        for i in range(nu + 1):
            du = pts[j][min(i + 1, nu)] - pts[j][max(i - 1, 0)]
            dv = pts[min(j + 1, nv)][i] - pts[max(j - 1, 0)][i]
            n = du.cross(dv)
            n = n.normalized() if n.length > 1e-9 else F.copy()
            if n.dot(F) < 0:
                n = -n
            row.append(n)
        nrm.append(row)
    vf = [[bm.verts.new(B(pts[j][i])) for i in range(nu + 1)] for j in range(nv + 1)]
    front, backf = [], []
    for j in range(nv):
        for i in range(nu):
            m = mat_at((i + 0.5) / nu, (j + 0.5) / nv)
            front.append(face(bm, [vf[j][i], vf[j][i + 1], vf[j + 1][i + 1], vf[j + 1][i]], M(m), True))
    # Back side at half resolution (only seen from the wings), darker.
    iu = list(range(0, nu + 1, 2)) + ([nu] if nu % 2 else [])
    jv = list(range(0, nv + 1, 2)) + ([nv] if nv % 2 else [])
    vb = [[bm.verts.new(B(pts[j][i] - nrm[j][i] * thick)) for i in iu] for j in jv]
    for a in range(len(jv) - 1):
        for b in range(len(iu) - 1):
            m = mat_at((iu[b] + 0.5) / nu, (jv[a] + 0.5) / nv)
            mb = "VelvetBack" if m == "Velvet" else m
            backf.append(face(bm, [vb[a][b], vb[a + 1][b], vb[a + 1][b + 1], vb[a][b + 1]], M(mb), True))
    mid = front[len(front) // 2]
    if mid.normal.dot(R(F)) < 0:
        for f in front + backf:
            f.normal_flip()


def smooth01(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def curtains():
    ties = []
    for side in (-1, 1):
        x_out = side * (S["postX"] - 0.048)
        dr = -side
        top = S["eaveY"] - 0.1
        bottom = S["deckY"] + 0.006
        tie_y = 0.92
        vt = (top - tie_y) / (top - bottom)
        w_top, w_tie, w_bot = 0.5, 0.15, 0.27
        folds = 6
        z0 = S["postZF"] + 0.09

        def width(v):
            return (w_top + (w_tie - w_top) * smooth01(0, 1, v / vt)) if v < vt else \
                (w_tie + (w_bot - w_tie) * smooth01(0, 1, (v - vt) / (1 - vt)))

        def fn(u, v, x_out=x_out, dr=dr, top=top, bottom=bottom, vt=vt, z0=z0, width=width):
            w = width(v)
            amp = 0.028 * math.sqrt(w_top / w)
            y = top - v * (top - bottom)
            belly = math.sin((v - vt) / (1 - vt) * math.pi) * 0.04 * u if v > vt else 0.0
            pool = 0.03 * smooth01(0.93, 1.0, v) * u
            return V(x_out + dr * u * w + dr * pool, y, z0 - amp * (0.5 - 0.5 * math.cos(TAU * folds * u)) - belly)
        cloth(32, 20, fn, lambda u, v: "Velvet", (0, 0, -1))
        ties.append((x_out + dr * w_tie * 0.5, tie_y, z0, w_tie))
    # Valance with swags and a jagged gold fringe.
    W = S["postX"] - 0.045
    top = S["eaveY"] - 0.095
    z0 = S["postZF"] + 0.068
    swags = 3

    def depth(u):
        return 0.1 + 0.075 * math.sin(math.pi * ((u * swags) % 1))
    fringe = 0.032
    nu = 100

    def fn(u, v):
        d = depth(u) + fringe
        ridge = 0.5 - 0.5 * math.cos(TAU * 22 * u)
        jag = 0.0
        if v > 0.99:
            jag = 0.012 * (1 if (round(u * nu) % 2) else 0)
        return V(-W + 2 * W * u, top - v * d - jag, z0 - 0.014 * ridge * (0.35 + 0.65 * v))

    def mat(u, v):
        d = depth(u) + fringe
        if v * d > depth(u):
            return "Gold" if (int(u * nu) % 3) else "GoldDeep"
        return "Velvet"
    cloth(nu, 10, fn, mat, (0, 0, -1), 0.006)
    # Gold tie-backs with tassels.
    for (x, y, z, w) in ties:
        G.box((x, y, z - 0.02), (w + 0.05, 0.03, 0.075), "Gold", bevel=0.01)
        tlathe([(0.006, 0.0), (0.02, 0.012), (0.018, 0.05), (0.004, 0.075)], V(x, y - 0.1, z - 0.05), Y, "Gold",
               segs=10)
        tube3(V(x, y - 0.015, z - 0.05), V(x, y - 0.03, z - 0.05), 0.004, "GoldDeep", segs=5)
        torus(bm, B(V(x, y - 0.03, z - 0.05)), R(Y), 0.012, 0.004, M("GoldDeep"), seg=10, seg2=4)


def footlights():
    for x in (-0.98, -0.62, -0.28, 0.28, 0.62, 0.98):
        z = S["stZ0"] + 0.05
        G.box((x, S["deckY"] + 0.0225, z), (0.1, 0.045, 0.055), "Iron", bevel=0.01)
        fr = Fr(V(x, S["deckY"] + 0.049, z + 0.008), X, V(0, math.cos(0.25), math.sin(0.25)),
                V(0, -math.sin(0.25), math.cos(0.25)))
        fr.box((0, 0, 0), (0.11, 0.012, 0.075), "Gold", bevel=0.004)
        for s in (-1, 1):
            G.box((x + s * 0.052, S["deckY"] + 0.03, z + 0.01), (0.006, 0.04, 0.05), "IronHi")


def lanterns():
    for s in (-1, 1):
        x = s * (S["postX"] + 0.17)
        z = S["postZF"] - 0.02
        yb = 1.28
        tlathe([(0.056, -0.02), (0.052, 0.002), (0.001, 0.002)], V(x, yb, z), Y, "Beam", segs=12, smooth=False)
        tlathe([(0.001, 0.178), (0.052, 0.178), (0.056, 0.2), (0.03, 0.214), (0.001, 0.218)], V(x, yb, z), Y, "Beam",
               segs=12, smooth=False)
        for y, rr in ((0.05, 0.077), (0.09, 0.081), (0.13, 0.077)):
            torus(bm, B(V(x, yb + y, z)), R(Y), rr, 0.003, M("Rib"), seg=16, seg2=3)
        tube3(V(x, yb + 0.21, z), V(x, 1.6, z), 0.004, "Iron", segs=5)
        G.box((x - s * 0.08, 1.6, z), (0.18, 0.016, 0.016), "Iron")


def benches():
    cx, cz = 0.0, 0.3
    seat_top, th = 0.205, 0.03
    rows = [(1.21, 0.17, 1.05), (1.74, 0.12, 0.98)]
    for ri, (rc, a0, a1) in enumerate(rows):
        for side in (-1, 1):
            t0 = -math.pi / 2 + side * a0
            t1 = -math.pi / 2 + side * a1
            lo, hi = min(t0, t1), max(t0, t1)
            for pi_, (r0, r1) in enumerate(((rc - 0.085, rc - 0.006), (rc + 0.006, rc + 0.085))):
                segs = max(6, round((hi - lo) * r1 / 0.06))
                arc_block(cx, cz, r0, r1, lo, hi, seat_top - th, seat_top, rng.choice(["SeatA", "SeatB"]), segs,
                          ch=0.006)
            for t in (0.1, 0.5, 0.9):
                a = lo + (hi - lo) * t
                h = seat_top - th - (S["paveY"] - 0.004)
                fr = Fr(V(cx + rc * math.cos(a), 0, cz + rc * math.sin(a)), V(-math.sin(a), 0, math.cos(a)), Y,
                        V(math.cos(a), 0, math.sin(a)))
                fr.box((0, S["paveY"] - 0.004 + h / 2, 0), (0.08, h, 0.19), rng.choice(["PaveB", "PaveC"]),
                       bevel=0.014)


def spotlight_tower():
    px, py, pz = SPOT_PIVOT
    hub = V(px, 0.86, pz)
    for k in range(3):
        a = k / 3 * TAU + math.pi / 2
        foot = V(px + math.cos(a) * 0.22, S["paveY"], pz + math.sin(a) * 0.22)
        tube3(foot, hub, 0.012, "Iron", segs=6)
        G.box((foot.x, S["paveY"] + 0.008, foot.z), (0.05, 0.016, 0.05), "IronHi", rz=0, bevel=0.004)
    tube3(V(px, 0.82, pz), V(px, py - 0.1, pz), 0.016, "Iron", segs=8)
    G.box((px, 0.86, pz), (0.05, 0.07, 0.05), "IronHi", bevel=0.008)
    d = (SPOT_TARGET - SPOT_PIVOT).normalized()
    yaw = math.atan2(d.x, d.z)
    cy, sy = math.cos(yaw), math.sin(yaw)
    ex = V(cy, 0, -sy)
    ez = V(sy, 0, cy)
    yk = Fr(V(px, py - 0.1, pz), ex, Y, ez)
    yk.box((0, 0, 0), (0.2, 0.02, 0.03), "Iron", bevel=0.005)
    for s in (-1, 1):
        yk.box((s * 0.095, 0.055, 0), (0.018, 0.12, 0.03), "Iron", bevel=0.005)
    piv = SPOT_PIVOT
    tlathe([(0.05, -0.14), (0.068, -0.1), (0.072, -0.1), (0.068, 0.14), (0.074, 0.142), (0.074, 0.15), (0.06, 0.15),
            (0.06, 0.13)], piv, d, "Iron", segs=16, smooth=True)
    for y in (-0.06, -0.02, 0.02):
        torus(bm, B(piv + d * y), R(d), 0.073, 0.005, M("IronHi"), seg=18, seg2=4)
    lens_c = piv + d * 0.142
    up = Y - d * Y.dot(d)
    up.normalize()
    side = d.cross(up).normalized()
    for k in range(4):
        a = k * math.pi / 2
        radial = up * math.cos(a) + side * math.sin(a)
        tang = d.cross(radial).normalized()
        hinge = lens_c + radial * 0.07
        out = (d * math.cos(0.5) + radial * math.sin(0.5)).normalized()
        c = hinge + out * 0.03
        tbox(c, tang, out, tang.cross(out).normalized(), (0.11, 0.06, 0.004), "Iron")


def extras():
    # Bushes beside the steps.
    for s in (-1, 1):
        for k in range(6):
            blob(V(s * 0.55 + rng.uniform(-0.08, 0.08), S["paveY"] + 0.05 + rng.uniform(0, 0.06),
                   S["stZ0"] - 0.12 + rng.uniform(-0.05, 0.05)), rng.uniform(0.05, 0.07),
                 rng.choice(["Leaf", "LeafDark", "LeafLight"]), rng, squash=(1, 0.8, 1))
    # Rigging rope coiled on a cleat on the front-left post.
    x, z = -S["postX"] - 0.045, S["postZF"]
    G.box((x - 0.012, 0.86, z), (0.012, 0.02, 0.07), "Iron")
    for i in range(5):
        torus(bm, B(V(x - 0.03, 0.78 - i * 0.006, z)), R(V(1, 0.15, 0)), 0.05 - i * 0.002, 0.007, M("Rope"), seg=14,
              seg2=4)
    tube3(V(x - 0.02, 0.88, z), V(x - 0.02, S["eaveY"] - 0.1, z), 0.005, "Rope", segs=5)
    # Crates and a ladder behind the stage.
    for (cx, cy, cz_, w, r) in ((0.78, 0.0, 1.72, 0.2, 0.1), (0.98, 0.0, 1.7, 0.16, -0.2), (0.86, 0.2, 1.72, 0.15, 0.3)):
        fr = Fr(V(cx, S["paveY"] + cy, cz_), V(math.cos(r), 0, -math.sin(r)), Y, V(math.sin(r), 0, math.cos(r)))
        fr.box((0, w / 2, 0), (w, w, w), "Crate", bevel=0.006)
        for s in (-1, 1):
            fr.box((s * (w / 2 - 0.012), w / 2, w / 2 + 0.002), (0.022, w, 0.006), "Beam")
            fr.box((0, w / 2 + s * (w / 2 - 0.012), w / 2 + 0.002), (w, 0.022, 0.006), "Beam")
    lx, lz, lean = -0.9, 1.62, 0.18
    ay = V(0, math.cos(lean), -math.sin(lean))
    az = V(0, math.sin(lean), math.cos(lean))
    c0 = V(lx, 0.62, lz)
    for s in (-1, 1):
        tbox(c0 + V(s * 0.09, 0, 0), X, ay, az, (0.022, 1.2, 0.022), "PostAlt", bevel=0.004)
    for k in range(7):
        tbox(c0 + ay * (-0.48 + k * 0.16), X, ay, az, (0.2, 0.018, 0.018), "PostAlt")


plaza()
deck()
ya = proscenium()
curtains()
footlights()
lanterns()
benches()
spotlight_tower()
extras()

me = bpy.data.meshes.new("Stage")
bm.to_mesh(me)
bm.free()
ob = bpy.data.objects.new("Stage", me)
scene.collection.objects.link(ob)
for m in MATS:
    me.materials.append(m)
print("@@STATS@@", tris(ob), "tris", len(me.vertices), "verts", len(MATS), "materials")
if arg("--stats", ""):
    from collections import Counter
    cnt = Counter()
    for p_ in me.polygons:
        cnt[MATS[p_.material_index].name] += p_.loop_total
    print("@@LOOPS@@", sorted(cnt.items(), key=lambda kv: -kv[1])[:20])
    raise SystemExit

bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, -0.002))
ground = bpy.context.active_object
ground.scale = (8, 8, 1)

unwrap(ob, angle=60, margin=0.0015)
setup_cycles(margin=4)
srgb = bake_outdoor(ob, MATS, KINDS, RES, SAMPLES, unit=1.0, ao_distance=0.5, ao_strength=0.85, dirt=1.5)
out_img = save_webp(srgb, os.path.join(OUT, "panggung.webp"), 82)
bpy.data.objects.remove(ground, do_unlink=True)

parts = split_by_material(ob, {"Wood": WOOD})
ob.name = "Body"
ob.data.name = "Body"
for o in (ob, parts["Wood"]):
    bake_material(o, out_img)

if PREVIEW:
    for o in (ob, parts["Wood"]):
        o.data.materials[0].use_backface_culling = True
    shots = {
        "front": ((0.0, 1.1, -4.4), (0, 0.8, 0.8), 30),
        "three4": ((-2.6, 1.2, -2.8), (0, 0.7, 0.6), 30),
        "deck": ((0.6, 0.7, -0.6), (-0.3, 0.8, 0.9), 26),
        "roof": ((2.4, 3.0, -1.6), (0, 1.6, 0.9), 30),
        "back": ((1.8, 1.0, 3.6), (0, 0.8, 0.9), 30),
    }
    render_previews(PREVIEW, "panggung", {k: (tuple(Vector((a[0], -a[2], a[1]))), tuple(Vector((b[0], -b[2], b[1]))), f)
                                          for k, (a, b, f) in shots.items()})

export_glb({"Body", "Wood"}, os.path.join(OUT, "panggung.glb"))
