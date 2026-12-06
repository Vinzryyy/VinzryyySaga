"""
Rumah warga Peta, dimodel ulang di Blender (standar yang sama dengan arsip.py):
empat gaya houseKit (Tudor, rumah beranda, rumah bata dua lantai, vila) dibangun
dari bagian sungguhan, bukan lagi geometri kit yang dipanggang.

- Atap: genteng satu per satu. Genteng datar (Tudor, bata) berundak dan
  bergeser setengah di tiap baris, ujungnya terpotong mengikuti jurai; genteng
  Spanyol (beranda, vila) dari genteng talang cekung dan genteng tutup cembung
  yang melebar ke bawah, ujungnya terbuka. Bubungan dan jurai dari genteng
  setengah bulat satu per satu. Papan alas, usuk yang menonjol di bawah
  teritisan, talang seng dan pipa turun. Bubungan sedikit melendut (rumah tua).
- Dinding: rangka kayu Tudor yang tidak lurus sempurna, bata satu per satu
  dengan miring kecil per bata, batu sudut (quoin) di rumah bata, fondasi batu
  kali dengan tepi tumpul.
- Jendela berkusen dalam (kaca dari kode terlihat masuk ke dalam), ambang dengan
  tetesan, daun jendela papan dengan palang Z dan engsel besi yang sedikit
  terbuka, kotak bunga. Pintu papan bercelah dengan engsel, kenop dan anak
  tangga batu; kanopi genteng di atas pintu Tudor; lentera dinding.
- Cerobong bata atau plester dengan tutup bertingkat dan pot tanah liat terbuka.
- Pernik: tumpukan kayu bakar (Tudor), pagar beranda, bangku dan tong air
  (beranda), bugenvil merambat dan pot (vila).

Tapak, tinggi dinding, arah depan (+z), posisi bukaan dan puncak cerobong sama
dengan houseKit (kaca jendela dan asap cerobong tetap dari kode). Semua
dipanggang ke satu atlas (rumah.webp); hasil dipisah lagi jadi House0..3.

Satuan = satuan Peta (rumah ~0,9 lebar). three.js (x, y, z) -> Blender (x, -z, y).

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/rumah.py -- \
      [--out public/models] [--res 2048] [--samples 128] [--preview <folder>]
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import (  # noqa: E402
    TAU, arg, bake_material, bake_outdoor, clear_scene, export_glb, face, lathe, make_mat, oriented_box,
    render_previews, save_webp, setup_cycles, tris, unwrap,
)

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 128))
PREVIEW = arg("--preview", "")
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()
SPACING = 4.0

# --------------------------------------------------------------------------
# Materials (palette from kit/houseKit.js C)
# --------------------------------------------------------------------------
from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402,F401

TILE_TONES = {
    0: ["#9c4a30", "#7c3826", "#ad5c3a"],
    1: ["#c0603a", "#a24c2c", "#d47a4c"],
    2: ["#7c3626", "#913f2c", "#6a2c20"],
    3: ["#cc6a40", "#b45534", "#de8452"],
}
for v, tones in TILE_TONES.items():
    for k, h in enumerate(tones):
        PAL[f"T{v}{k}"] = (h, "roof")  # noqa: F405
TN = {v: [f"T{v}{k}" for k in range(3)] for v in TILE_TONES}

# --------------------------------------------------------------------------
# The four houses (dimensions and openings as kit/houseKit.js)
# --------------------------------------------------------------------------
def tudor(rng):
    hw, hd, y0, y1, pitch = 0.43, 0.36, 0.1, 0.82, 0.7
    v0 = len(bm.verts)
    plinth(0.5, 0.41, 0.0, y0, rng)
    ya, yr, D = gable_roof(hw, hd, y1, pitch, 0.085, 0.07, TN[0], "flat", rng, pipe_z=-hd + 0.03,
                           gutter_side=1)
    gable_prism(hw, hd, y0, y1, ya, "Plaster0")
    for f_ in ("front", "right", "back", "left"):
        fb = f_ in ("front", "back")
        W = hw * 2 if fb else hd * 2
        fr = wall(f_, 0, 0, hw, hd)
        bl = W + 0.01 if fb else W - 0.002
        timber(fr, bl, 0, y0 + 0.017, 0, rng)
        timber(fr, bl, 0, y1 - 0.017, 0, rng)
        for e in (-1, 1):
            timber(fr, y1 - y0, e * (W / 2 - 0.017 + 0.002), (y0 + y1) / 2, math.pi / 2, rng)
    F = wall("front", 0, 0, hw, hd)
    yRail = 0.665
    timber(F, hw * 2, 0, yRail, 0, rng)
    for u in (-0.315, -0.085):
        timber(F, y1 - y0 - 0.06, u, (y0 + y1) / 2, math.pi / 2, rng)
    for u in (0.055, 0.305):
        timber(F, yRail - y0, u, (y0 + yRail) / 2, math.pi / 2, rng)
    xb = math.atan2(0.4 - y0 - 0.04, 0.25)
    xl = math.hypot(0.25, 0.4 - y0 - 0.04)
    timber(F, xl, 0.18, (y0 + 0.4) / 2 + 0.01, xb, rng)
    timber(F, xl, 0.18, (y0 + 0.4) / 2 + 0.01, -xb, rng)
    for u in (-0.2, 0.18):
        timber(F, y1 - yRail - 0.03, u, (yRail + y1) / 2, math.pi / 2, rng)
    for f_ in ("right", "left", "back"):
        W = hw * 2 if f_ == "back" else hd * 2
        fr = wall(f_, 0, 0, hw, hd)
        timber(fr, W, 0, 0.46, 0, rng)
        bl = math.hypot(W / 2 - 0.05, 0.46 - y0 - 0.03)
        ba = math.atan2(0.46 - y0 - 0.03, W / 2 - 0.05)
        timber(fr, bl, -W / 4, (y0 + 0.46) / 2 + 0.005, ba, rng)
        timber(fr, bl, W / 4, (y0 + 0.46) / 2 + 0.005, -ba, rng)
        if f_ != "left":
            timber(fr, y1 - 0.46 - 0.03, 0, (0.46 + y1) / 2, math.pi / 2, rng)
    for f_ in ("front", "back"):
        fr = wall(f_, 0, 0, hw, hd)
        kh = ya - y1 - 0.04
        timber(fr, kh, 0, y1 + kh / 2, math.pi / 2, rng)
        for s in (-1, 1):
            sl = math.hypot(hw * 0.5, kh * 0.55)
            timber(fr, sl, s * hw * 0.27, y1 + kh * 0.3, -s * math.atan2(kh * 0.55, hw * 0.5), rng)
    door(wall("front", -0.2, y0, hw, hd), 0.19, 0.4, rng, planks=4, color="Door0")
    window(wall("front", 0.18, 0.52, hw, hd), 0.2, 0.2, rng, cols=2, rows=3, flowers=FLOWERS_WARM)
    window(wall("left", -0.05, 0.6, hw, hd), 0.15, 0.16, rng, cols=2, rows=2)
    # Pentice hood over the door on two brackets.
    hp = 0.6
    Fd = wall("front", -0.2, y0 + 0.4 + 0.075, hw, hd)
    slope(Fd.p(0, 0, 0.012), X, V(0, -math.sin(hp), math.cos(hp)), V(0, math.cos(hp), math.sin(hp)), 0.13,
          (-0.15, 0.15), (-0.15, 0.15), "flat", TN[0], rng, exp=0.04, tw=0.045)
    for s in (-1, 1):
        Fd.box((s * 0.13, -0.045, 0.045), (0.016, 0.12, 0.016), "Oak", rz=0.0, bevel=0.003)
        bfr = Fr(Fd.p(s * 0.13, -0.05, 0.05), Fd.ez, Fd.ey, -Fd.ex)
        bfr.box((0, 0, 0), (0.1, 0.016, 0.016), "Oak", rz=0.75, bevel=0.003)
    wall_lantern(wall("front", -0.36, 0.52, hw, hd), 0, 0)
    # Firewood stack along the left wall, under the window.
    L_ = wall("left", 0, 0, hw, hd)
    for row in range(4):
        n = 7 - (row % 2)
        for i in range(n):
            u = -0.27 + 0.05 * i + (0.025 if row % 2 else 0) + rng.uniform(-0.004, 0.004)
            c = L_.p(u, y0 + 0.028 + row * 0.045, 0.085)
            ax = L_.ez
            r_ = rng.uniform(0.02, 0.025)
            a = c - ax * 0.07
            rings = tlathe([(r_, 0.0), (r_, 0.14 + rng.uniform(-0.01, 0.01))], a, ax, "Log", segs=7, smooth=True)
            poly([R_inv(v.co) for v in rings[-1]], "LogEnd", ax)
            poly([R_inv(v.co) for v in rings[0]], "LogEnd", -ax)
    L_.box((0.02, y0 + 0.012, 0.085), (0.42, 0.024, 0.16), "WoodMid", bevel=0.003)
    sag_house(v0, y1, yr, 0.013, "z", D)
    chimney(0.27, -0.26, 0.7, 1.33, 0.13, rng)


def country(rng):
    hw, hd, y0, y1, pitch = 0.38, 0.31, 0.1, 0.82, 0.5
    v0 = len(bm.verts)
    plinth(0.43, 0.35, 0.0, y0, rng)
    ya, yr, D = gable_roof(hw, hd, y1, pitch, 0.1, 0.08, TN[1], "barrel", rng, wave=0.058, board="Trim",
                           gutter_side=-1, pipe_z=-hd + 0.03)
    gable_prism(hw, hd, y0, y1, ya, "Plaster1")
    for sx in (-1, 1):
        for sz in (-1, 1):
            G.box((sx * (hw - 0.008), (y0 + y1) / 2, sz * (hd - 0.008)), (0.034, y1 - y0, 0.034), "Trim", bevel=0.004)
    G.box((0, y0 + 0.0175, 0), (hw * 2 + 0.014, 0.035, hd * 2 + 0.014), "WoodMid", bevel=0.003)
    # Porch.
    z0, z1 = hd, 0.68
    G.box((0, (y0 - 0.005) / 2, (z0 + z1) / 2), (0.74, y0 - 0.005, z1 - z0), "StoneDark")
    for i in range(6):
        zz = z0 + (z1 - z0) * (i + 0.5) / 6
        G.box((rng.uniform(-0.003, 0.003), y0 + 0.012, zz), (0.74, 0.024, (z1 - z0) / 6 - 0.006), "Trim", bevel=0.003)
    G.box((0, 0.05, z1 + 0.045), (0.5, 0.03, 0.08), "Trim", bevel=0.004)
    G.box((0, 0.02, z1 + 0.1), (0.54, 0.04, 0.06), "StoneLight", bevel=0.008)
    post_top = 0.705
    prof = [(0.034, 0), (0.034, 0.03), (0.026, 0.045), (0.022, 0.12), (0.028, 0.16), (0.02, 0.2), (0.018, 0.45),
            (0.026, 0.49), (0.02, 0.52), (0.03, 0.56), (0.034, 0.575)]
    k = (post_top - y0 - 0.024) / 0.575
    for x in (-0.32, 0.32):
        tlathe([(r, h * k) for r, h in prof], V(x, y0 + 0.024, z1 - 0.04), Y, "Trim", segs=10, cap=True)
    G.box((0, post_top + 0.0225, z1 - 0.04), (0.78, 0.045, 0.05), "WoodMid", bevel=0.004)
    pp = 0.26
    plen = (z1 + 0.06 - z0) / math.cos(pp)
    ytop = post_top + 0.045 + (z1 - 0.04 - z0) * math.tan(pp) + 0.03 / math.cos(pp)
    slope(V(0, ytop, z0), X, V(0, -math.sin(pp), math.cos(pp)), V(0, math.cos(pp), math.sin(pp)), plen, (-0.43, 0.43),
          (-0.43, 0.43), "barrel", TN[1], rng, wave=0.058)
    G.box((0, ytop + 0.006, z0 + 0.012), (0.88, 0.03, 0.03), "WoodMid", bevel=0.004)
    # Side railings and brackets.
    for sx in (-1, 1):
        x = sx * 0.34
        za, zb = z0 + 0.02, z1 - 0.07
        G.box((x, y0 + 0.24, (za + zb) / 2), (0.026, 0.02, zb - za), "Trim", bevel=0.003)
        G.box((x, y0 + 0.05, (za + zb) / 2), (0.02, 0.016, zb - za), "Trim", bevel=0.003)
        zz = za + 0.03
        while zz < zb - 0.01:
            G.box((x, y0 + 0.145, zz), (0.012, 0.18, 0.012), "Trim")
            zz += 0.045
        bfr = Fr(V(sx * 0.32, post_top - 0.04, z1 - 0.04), V(sx, 0, 0), Y, V(0, 0, sx))
        bfr.box((-0.04, 0, 0), (0.1, 0.016, 0.016), "WoodMid", rz=0.7, bevel=0.003)
    # Bench against the wall right of the door, and a water barrel at the back corner.
    G.box((0.25, y0 + 0.11, z0 + 0.06), (0.18, 0.018, 0.07), "Trim", bevel=0.004)
    for sx in (-1, 1):
        G.box((0.25 + sx * 0.075, y0 + 0.06, z0 + 0.06), (0.018, 0.09, 0.06), "WoodMid", bevel=0.003)
    G.box((0.25, y0 + 0.2, z0 + 0.024), (0.18, 0.05, 0.012), "Trim", bevel=0.003)
    bx, bz = -(hw + 0.08), -hd + 0.04
    tlathe([(0.055, 0.0), (0.062, 0.06), (0.064, 0.1), (0.062, 0.14), (0.055, 0.2), (0.05, 0.2), (0.001, 0.19)],
           V(bx, 0.0, bz), Y, "WoodMid", segs=12)
    for yy in (0.03, 0.17):
        tlathe([(0.058 + (0.004 if yy > 0.1 else 0.0), yy - 0.008), (0.06 + (0.004 if yy > 0.1 else 0.0), yy + 0.008)],
               V(bx, 0.0, bz), Y, "Iron", segs=12)
    door(wall("front", 0, y0 + 0.024, hw, hd), 0.2, 0.46, rng, planks=1, color="Door1", straps=False, panels=True,
         transom=True, step=None)
    window(wall("right", 0, 0.5, hw, hd), 0.24, 0.24, rng, cols=2, rows=2, shutters="Sage", flowers=FLOWERS_WARM)
    window(wall("left", 0, 0.5, hw, hd), 0.18, 0.2, rng, cols=2, rows=2, shutters="Sage")
    # Climbing vine on the front-left corner: a wandering stem with small leaf clumps on both faces.
    x_, z_ = -hw, hd
    for i in range(34):
        t = i / 33
        yy = 0.11 + t * 0.66 + rng.uniform(-0.015, 0.015)
        spread = 0.03 + 0.09 * math.sin(t * math.pi) * rng.random()
        if rng.random() < 0.55:
            p_ = V(x_ + spread, yy, z_ + 0.018 + rng.uniform(0, 0.012))
        else:
            p_ = V(x_ - 0.018 - rng.uniform(0, 0.012), yy, z_ - spread)
        blob(p_, rng.uniform(0.022, 0.034), rng.choice(["Leaf", "LeafLight", "LeafDark", "Leaf"]), rng,
             squash=(1, 1.1, 0.75), rough=0.3)
        if i % 5 == 2:
            blob(p_ + V(0.006, 0.012, 0.012), 0.011, rng.choice(["FlWhite", "FlPink"]), rng, sub=0, rough=0.1)
    sag_house(v0, y1, yr, 0.01, "z", D)
    chimney(-0.2, -0.12, 0.7, 1.2, 0.12, rng, plaster="Plaster1")


def brick(rng):
    hw, hd, y0, y1, pitch = 0.42, 0.36, 0.12, 1.31, 0.55
    v0 = len(bm.verts)
    plinth(0.475, 0.4, 0.0, y0, rng)
    ya, yr, D = gable_roof(hw, hd, y1, pitch, 0.08, 0.07, TN[2], "flat", rng, board="WoodMid", gutter_side=1,
                           pipe_z=hd - 0.03)
    gable_prism(hw, hd, y0, y1, ya, "Mortar")
    door_r = (-0.22, 0.22, 0.5)
    win_low = (0.18, 0.5, 0.24, 0.28)
    win_up = (0.0, 1.03, 0.2, 0.22)
    side_up = (0.05, 1.0, 0.16, 0.2)
    pad = 0.035

    def hole(u, y, w, h):
        return (u - w / 2 - pad, u + w / 2 + pad, y - h / 2 - pad, y + h / 2 + pad + 0.02)
    band = (-9, 9, 0.742, 0.778)
    corner = 0.05
    holes_front = [(door_r[0] - door_r[1] / 2 - pad, door_r[0] + door_r[1] / 2 + pad, 0, y0 + door_r[2] + 0.09),
                   hole(win_low[0], *win_low[1:]), hole(win_up[0], *win_up[1:]), band]
    side_holes = [band, hole(side_up[0], *side_up[1:])]
    for f_ in ("front", "back", "right", "left"):
        fb = f_ in ("front", "back")
        W = hw * 2 if fb else hd * 2
        hl = holes_front if f_ == "front" else (side_holes if f_ == "right" else [band])
        hl = hl + [(-W / 2 - 1, -W / 2 + corner, -1, y1), (W / 2 - corner, W / 2 + 1, -1, y1)]
        bricks(wall(f_, 0, 0, hw, hd), W, y0, y1, ya if fb else None, hl, rng)
    # Quoins: long and short blocks alternating at every corner.
    for sx in (-1, 1):
        for sz in (-1, 1):
            y = y0 + 0.002
            k = 0
            while y < y1 - 0.06:
                hgt = 0.07
                long_ = 0.12 if k % 2 == 0 else 0.07
                short = 0.07 if k % 2 == 0 else 0.12
                m = "StoneLight" if rng.random() < 0.7 else "Stone"
                ff = wall("front" if sz > 0 else "back", 0, 0, hw, hd)
                fs = wall("right" if sx > 0 else "left", 0, 0, hw, hd)
                xf = sx * sz * (hw - long_ / 2 + 0.012)
                xs = -sx * sz * (hd - short / 2 + 0.012)
                ff.box((xf, y + hgt / 2, 0.006), (long_ + 0.024, hgt - 0.006, 0.026), m, bevel=0.005, front=True)
                fs.box((xs, y + hgt / 2, 0.006), (short + 0.024, hgt - 0.006, 0.026), m, bevel=0.005, front=True)
                y += hgt
                k += 1
    G.box((0, 0.76, 0), (hw * 2 + 0.026, 0.036, hd * 2 + 0.026), "StoneLight", bevel=0.006)
    G.box((0, 0.738, 0), (hw * 2 + 0.014, 0.012, hd * 2 + 0.014), "Stone")
    Fd = wall("front", door_r[0], y0, hw, hd)
    door(Fd, door_r[1], door_r[2], rng, planks=5, color="Door0")
    n = 7
    for i in range(n):
        a = math.pi * 0.18 + math.pi * 0.64 * (i + 0.5) / n
        Rr = 0.19
        Fd.box((math.cos(a) * Rr, door_r[2] + 0.04 + math.sin(a) * Rr - 0.115, 0.016), (0.045, 0.062, 0.032),
               "StoneLight" if i == 3 else "Stone", rz=a - math.pi / 2, bevel=0.005)
    window(wall("front", win_low[0], win_low[1], hw, hd), win_low[2], win_low[3], rng, sill="StoneLight",
           lintel="StoneLight", shutters="ShutBrown", shutter_w=0.4, ajar=0.45)
    window(wall("front", win_up[0], win_up[1], hw, hd), win_up[2], win_up[3], rng, sill="StoneLight",
           lintel="StoneLight", flowers=FLOWERS_SOFT)
    window(wall("right", side_up[0], side_up[1], hw, hd), side_up[2], side_up[3], rng, cols=1, rows=2,
           sill="StoneLight", lintel="StoneLight")
    # Boot scraper and a potted plant by the step.
    Fd.box((-0.17, 0.03, 0.06), (0.05, 0.004, 0.012), "Iron")
    for s in (-1, 1):
        Fd.box((-0.17 + s * 0.024, 0.015, 0.06), (0.006, 0.03, 0.006), "Iron")
    sag_house(v0, y1, yr, 0.011, "z", D)
    chimney(0.28, -0.22, 1.2, 1.88, 0.14, rng)


def villa(rng):
    hw, hd, y0, y1, pitch = 0.34, 0.29, 0.08, 0.84, 0.5
    plinth(0.39, 0.34, 0.0, y0, rng)
    hip_roof(hw, hd, y1, pitch, 0.085, TN[3], "barrel", rng, wave=0.056)
    G.box((0, (y0 + y1) / 2, 0), (hw * 2, y1 - y0, hd * 2), "Whitewash", bevel=0.008)
    G.box((0, y0 + 0.035, 0), (hw * 2 + 0.01, 0.07, hd * 2 + 0.01), "Ochre", bevel=0.004)
    G.box((0, y1 - 0.015, 0), (hw * 2 + 0.032, 0.03, hd * 2 + 0.032), "Cornice", bevel=0.005)
    G.box((0, y1 - 0.038, 0), (hw * 2 + 0.052, 0.016, hd * 2 + 0.052), "CorniceDark", bevel=0.004)
    G.box((0, y1 - 0.056, 0), (hw * 2 + 0.02, 0.012, hd * 2 + 0.02), "Cornice", bevel=0.003)
    dw, dh = 0.22, 0.42
    Fd = wall("front", 0, y0, hw, hd)
    door(Fd, dw, dh, rng, planks=4, color="Door3", step=(0.08, 0.04))
    vn = 9
    for i in range(vn):
        a = math.pi * (i + 0.5) / vn
        Rr = dw / 2 + 0.045
        Fd.box((math.cos(a) * Rr, dh + 0.026 + math.sin(a) * Rr, 0.017), (0.052, 0.042, 0.034),
               "StoneLight" if i % 2 else "Stone", rz=a - math.pi / 2, bevel=0.005)
    for s in (-1, 1):
        for j in range(4):
            Fd.box((s * (dw / 2 + 0.045), 0.06 + j * 0.11, 0.017), (0.052, 0.102, 0.034),
                   "Stone" if j % 2 else "StoneLight", bevel=0.005)
    window(wall("right", 0, 0.48, hw, hd), 0.16, 0.18, rng, cols=2, rows=1, arch=True, sill="CorniceDark",
           frame="WoodMid", shutters="Sage", ajar=0.5)
    window(wall("left", 0.04, 0.5, hw, hd), 0.14, 0.16, rng, cols=1, rows=1, arch=True, sill="CorniceDark",
           frame="WoodMid")
    for i, zz in enumerate((0.43, 0.55, 0.67)):
        blob(V((i - 1) * 0.035, 0.006, zz), 0.065, rng.choice(["Stone", "StoneLight"]), rng, squash=(1, 0.22, 0.85),
             rough=0.12)
    for (px, pal) in ((-0.19, FLOWERS_WARM), (0.19, ["FlRed", "FlPink", "FlWhite"])):
        tlathe([(0.042, 0.0), (0.058, 0.11), (0.066, 0.115), (0.066, 0.132), (0.056, 0.132), (0.05, 0.11),
                (0.001, 0.11)], V(px, 0, 0.4), Y, "Clay", segs=12)
        blob(V(px, 0.17, 0.4), 0.065, "Leaf", rng, squash=(1, 0.85, 1))
        for k in range(6):
            a = rng.random() * TAU
            blob(V(px + math.cos(a) * 0.05, 0.19 + rng.random() * 0.04, 0.4 + math.sin(a) * 0.05), 0.012,
                 pal[k % len(pal)], rng, sub=0, rough=0.1)
    # Bougainvillea climbing the front-left corner and spilling along the cornice.
    for i in range(16):
        t = i / 15
        yy = 0.1 + t * 0.7
        blob(V(-hw - 0.02 + rng.uniform(-0.01, 0.02), yy, hd + 0.01 + rng.uniform(0, 0.03)), 0.05 + rng.uniform(0, 0.02),
             rng.choice(["Leaf", "LeafDark"]), rng, squash=(1, 1.15, 1))
        for _ in range(2):
            blob(V(-hw - 0.03 + rng.uniform(-0.02, 0.03), yy + rng.uniform(-0.03, 0.03), hd + 0.05 + rng.uniform(0, 0.02)),
                 0.016, "FlMagenta", rng, sub=0, rough=0.12)
    for i in range(7):
        x = -hw + 0.04 + i * 0.05
        blob(V(x, y1 - 0.07 - abs(math.sin(i)) * 0.03, hd + 0.04), 0.04, rng.choice(["Leaf", "LeafDark"]), rng,
             squash=(1.2, 0.9, 1))
        blob(V(x + 0.01, y1 - 0.09, hd + 0.075), 0.015, "FlMagenta", rng, sub=0, rough=0.12)
    G.box((0.27, 0.06, hd + 0.08), (0.16, 0.024, 0.06), "StoneLight", bevel=0.008)
    for s in (-1, 1):
        G.box((0.27 + s * 0.06, 0.025, hd + 0.08), (0.03, 0.05, 0.05), "Stone", bevel=0.006)
    chimney(0.13, -0.14, 0.8, 1.12, 0.1, rng, plaster="Whitewash")


BUILDERS = [tudor, country, brick, villa]
for v, fn in enumerate(BUILDERS):
    OFF[0] = v * SPACING
    fn(random.Random(1000 + v * 77))
    for f in bm.faces:
        if f[HOUSE] == 0:
            f[HOUSE] = v + 1
OFF[0] = 0.0

me = bpy.data.meshes.new("Houses")
bm.to_mesh(me)
bm.free()
ob = bpy.data.objects.new("Houses", me)
scene.collection.objects.link(ob)
for m in MATS:
    me.materials.append(m)
print("@@STATS@@", tris(ob), "tris", len(me.vertices), "verts", len(MATS), "materials")
if arg("--stats", ""):
    from collections import Counter
    cnt = Counter()
    for p_ in me.polygons:
        cnt[MATS[p_.material_index].name] += p_.loop_total
    print("@@LOOPS@@", sorted(cnt.items(), key=lambda kv: -kv[1])[:25])
    raise SystemExit

bpy.ops.mesh.primitive_plane_add(size=1, location=(1.5 * SPACING, 0, -0.002))
ground = bpy.context.active_object
ground.scale = (SPACING * 4 + 4, 6, 1)
ground.name = "Ground"

unwrap(ob, angle=60, margin=0.0015)
setup_cycles(margin=4)
srgb = bake_outdoor(ob, MATS, KINDS, RES, SAMPLES, unit=0.55, ao_distance=0.3, ao_strength=0.85, dirt=1.8)
out_img = save_webp(srgb, os.path.join(OUT, "rumah.webp"), 82)
bpy.data.objects.remove(ground, do_unlink=True)

# Split into House0..3 by the face layer, each at its own origin.
parts = {}
for v in range(4):
    b2 = bmesh.new()
    b2.from_mesh(me)
    lay = b2.faces.layers.int.get("house")
    bmesh.ops.delete(b2, geom=[f for f in b2.faces if f[lay] != v + 1], context="FACES")
    b2.faces.layers.int.remove(lay)
    m2 = bpy.data.meshes.new(f"House{v}")
    b2.to_mesh(m2)
    b2.free()
    m2.transform(Matrix.Translation(Vector((-v * SPACING, 0, 0))))
    o = bpy.data.objects.new(f"House{v}", m2)
    scene.collection.objects.link(o)
    for m in MATS:
        m2.materials.append(m)
    bake_material(o, out_img)
    parts[o.name] = o
bpy.data.objects.remove(ob, do_unlink=True)

if PREVIEW:
    for name, o in parts.items():
        o.location.x = int(name[-1]) * 1.6
        o.data.materials[0].use_backface_culling = True
    render_previews(PREVIEW, "rumah", {
        "row": ((2.4, -4.2, 1.6), (2.4, 0, 0.6), 30),
        "close0": ((0.9, -1.3, 0.75), (0, 0, 0.55), 28),
        "close1": ((1.6 - 0.7, -1.4, 0.6), (1.6, 0, 0.5), 28),
        "close2": ((3.2 + 0.9, -1.4, 1.0), (3.2, 0, 0.75), 28),
        "close3": ((4.8 + 0.8, -1.2, 0.55), (4.8, 0, 0.45), 28),
        "roof": ((1.6 + 0.6, -0.9, 1.4), (1.6, 0, 0.9), 26),
        "back": ((2.4, 4.2, 1.8), (2.4, 0, 0.6), 30),
    })
    for o in parts.values():
        o.location.x = 0

export_glb(set(parts), os.path.join(OUT, "rumah.glb"))
