"""
Cangkang ruangan Perpustakaan (petak r2, keadaan pulih) dengan cahaya
Cycles yang dipanggang: lantai papan dan karpet, dinding wainscot +
plester + pilaster (sebagian bata terkelupas), tambalan papan di dinding
barat dengan jendela kaca patri, kusen dan daun pintu, langit-langit
berbalok dengan tambalan papan berlubang, tiga lampu gantung besi.

Rak, meja, buku dan semua benda interaktif tetap di kode
(pages/TamanArsipIngatan.jsx); mereka disinari lampu real-time, cangkang
ini menampilkan cahaya hasil bake (material unlit, toneMapped false).

Koordinat = koordinat ruangan three.js (X lebar ±8, Z dalam ±10, Y tinggi
0..6). Di Blender: x = X, y = -Z, z = Y (glTF Y-up mengembalikannya).

Bake: warna dasar (tajam) x cahaya difus langsung+tak langsung (dihaluskan)
+ emisi (kaca patri, lilin), lalu kurva tone lembut ke sRGB.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/perpustakaan.py -- \
      [--out public/models] [--res 2048] [--samples 384] [--preview <folder>]
"""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.path.abspath("scripts/blender"))
from relief import add_relief  # noqa: E402
from town_kit import (  # noqa: E402
    TAU, arg, bake_image, bake_material, blur, box, clear_scene, export_glb, lathe, lin_to_srgb, make_mat,
    pixels_of, render_previews, save_webp, seg_box, setup_cycles, srgb_to_lin, to_object, torus, tris, unwrap,
)

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 384))
PREVIEW = arg("--preview", "")
os.makedirs(OUT, exist_ok=True)
from r2_lights import CHANDELIERS, add_lights, tone  # noqa: E402

rng = random.Random(1602)
scene = clear_scene()

W, D, H = 16.0, 20.0, 6.0
XI, ZI = 7.9, 9.9          # inner wall faces


def T(x, y, z):
    """three.js (x, y, z) -> Blender."""
    return Vector((x, -z, y))


MATS = [
    make_mat("Plaster", "#a88e74"), make_mat("PlasterShade", "#8e765f"),
    make_mat("Brick", "#9a5e48"), make_mat("BrickAlt", "#87503d"), make_mat("Mortar", "#6a5546"),
    make_mat("WoodDark", "#4a2e1c"), make_mat("WoodMid", "#5e3c26"), make_mat("WoodLight", "#7a5236"),
    make_mat("Floor", "#5a3a25"), make_mat("FloorAlt", "#4c311f"), make_mat("FloorLight", "#684530"),
    make_mat("Rug", "#6e2c26"), make_mat("RugBorder", "#a07848"), make_mat("RugInner", "#4a2a3a"),
    make_mat("Iron", "#2a2622", 0.6, 0.4), make_mat("Brass", "#b08a40", 0.4, 0.6),
    make_mat("Plank", "#6a4a32"), make_mat("PlankAlt", "#594029"),
    make_mat("Lead", "#2a2624"),
    make_mat("Candle", "#efe2c6", emit="#ffd8a0", emit_strength=0.6),
    make_mat("Flame", "#ffb060", emit="#ffb060", emit_strength=10.0),
    make_mat("GlassRed", "#b84030", emit="#d85a40", emit_strength=3.0),
    make_mat("GlassBlue", "#3a5a9a", emit="#5a7ac0", emit_strength=3.0),
    make_mat("GlassGold", "#d8a040", emit="#f0c060", emit_strength=3.5),
    make_mat("GlassGreen", "#4a7a4a", emit="#6a9a5a", emit_strength=3.0),
    make_mat("Outside", "#c8b090", emit="#ffe8c0", emit_strength=1.2),
]
M = {m.name: i for i, m in enumerate(MATS)}
bm = bmesh.new()


def b3(c, s, mat, rot_y=0.0):
    """Axis-aligned box in three.js coords (center c, size s), optional rotation about Y."""
    return box(bm, T(*c), (s[0], s[2], s[1]), M[mat] if isinstance(mat, str) else mat, rot_z=rot_y)


# --------------------------------------------------------------------------
# Floor and rugs
# --------------------------------------------------------------------------
def floor():
    pw = 0.24
    n = int(W / pw)
    for i in range(n):
        x = -W / 2 + pw * (i + 0.5)
        z = -D / 2 + rng.uniform(-1.6, 0.0)
        while z < D / 2:
            L = rng.uniform(1.6, 3.2)
            z0, z1 = max(z, -D / 2), min(z + L, D / 2)
            if z1 - z0 > 0.05:
                h = 0.03 + rng.uniform(-0.002, 0.002)
                b3((x, -0.015 + (h - 0.03) / 2, (z0 + z1) / 2), (pw - 0.006, h, z1 - z0 - 0.006),
                   rng.choice(["Floor", "Floor", "FloorAlt", "FloorLight"]))
            z += L
    b3((0, -0.045, 0), (W, 0.02, D), "Mortar")
    # Reading rug under the table, and the entry mat.
    for (c, sz, inner) in [((0, 0, -0.3), (3.6, 3.0), True), ((0, 0, -D / 2 + 1.2), (2.4, 1.4), False)]:
        b3((c[0], 0.004, c[2]), (sz[0], 0.008, sz[1]), "RugBorder")
        b3((c[0], 0.0085, c[2]), (sz[0] - 0.24, 0.008, sz[1] - 0.24), "Rug")
        if inner:
            b3((c[0], 0.0125, c[2]), (sz[0] - 0.9, 0.006, sz[1] - 0.9), "RugInner")
            b3((c[0], 0.0145, c[2]), (sz[0] - 1.1, 0.004, sz[1] - 1.1), "Rug")


# --------------------------------------------------------------------------
# Walls
# --------------------------------------------------------------------------
def wall_slab(a, b, axis):
    """Plaster slab between (x,z) points a and b along `axis` ('x' or 'z'), full height."""
    if axis == "x":
        b3(((a[0] + b[0]) / 2, H / 2, a[1]), (abs(b[0] - a[0]), H, 0.2), "Plaster")
    else:
        b3((a[0], H / 2, (a[1] + b[1]) / 2), (0.2, H, abs(b[1] - a[1])), "Plaster")


def along(p, n, t, d):
    """Point on an inner wall: p = start (x,z), t = tangent unit (x,z), d = distance along."""
    return (p[0] + t[0] * d, p[1] + t[1] * d)


def wainscot_run(p0, p1, n):
    """Wood wainscot from p0 to p1 (x,z) on an inner wall with inward normal n (x,z)."""
    L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    t = ((p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L)

    def strip(d0, d1, y0, y1, proud, mat):
        a, b = along(p0, n, t, d0), along(p0, n, t, d1)
        cx, cz = (a[0] + b[0]) / 2 + n[0] * proud / 2, (a[1] + b[1]) / 2 + n[1] * proud / 2
        length = d1 - d0
        sx = length if abs(t[0]) > 0.5 else proud
        sz = length if abs(t[1]) > 0.5 else proud
        b3((cx, (y0 + y1) / 2, cz), (sx, y1 - y0, sz), mat)

    strip(0, L, 0.0, 1.1, 0.03, "WoodDark")                 # backing
    strip(0, L, 0.0, 0.16, 0.06, "WoodMid")                 # skirting
    strip(0, L, 1.04, 1.12, 0.07, "WoodMid")                # dado cap rail
    strip(0, L, 0.98, 1.04, 0.05, "WoodDark")
    nb = max(1, int(L / 0.95))
    pw = L / nb
    for k in range(nb):
        d0, d1 = k * pw + 0.07, (k + 1) * pw - 0.07
        strip(d0, d1, 0.24, 0.9, 0.045, "WoodLight")        # raised panel
        strip(d0 + 0.05, d1 - 0.05, 0.29, 0.85, 0.05, "WoodMid")


def pilaster(x, z, n):
    """Timber pilaster at inner-wall point (x,z), normal n."""
    nx, nz = n
    t = (abs(nz), abs(nx))
    sx = 0.32 if t[0] > 0.5 else 0.08
    sz = 0.32 if t[1] > 0.5 else 0.08
    b3((x + nx * 0.04, 3.4, z + nz * 0.04), (sx, 4.6, sz), "WoodDark")
    b3((x + nx * 0.06, 1.2, z + nz * 0.06), (sx + 0.06 * t[0], 0.16, sz + 0.06 * t[1]), "WoodMid")
    b3((x + nx * 0.07, 5.62, z + nz * 0.07), (sx + 0.1 * t[0], 0.22, sz + 0.1 * t[1]), "WoodMid")


def crown():
    for (y, h, proud) in [(5.88, 0.24, 0.05), (5.72, 0.08, 0.09)]:
        b3((0, y, ZI - proud / 2), (2 * XI, h, proud), "WoodDark")
        b3((0, y, -ZI + proud / 2), (2 * XI, h, proud), "WoodDark")
        b3((XI - proud / 2, y, 0), (proud, h, 2 * ZI), "WoodDark")
        b3((-XI + proud / 2, y, 0), (proud, h, 2 * ZI), "WoodDark")


def brick_patch(x, z, n, y0, y1, w):
    """Plaster fallen off: exposed brick in a ragged patch on an inner wall."""
    nx, nz = n
    t = (abs(nz), abs(nx))
    rows = int((y1 - y0) / 0.075)
    for r in range(rows):
        y = y0 + r * 0.075 + 0.0375
        frac = math.sin(math.pi * (r + 0.5) / rows)
        half = w / 2 * (0.45 + 0.55 * frac) * rng.uniform(0.85, 1.05)
        off = (0.11 if r % 2 else 0.0)
        d = -half + off
        while d < half - 0.05:
            bw = min(0.21, half - d)
            cx = x + t[0] * (d + bw / 2) + nx * 0.006
            cz = z + t[1] * (d + bw / 2) + nz * 0.006
            sx = (bw - 0.012) if t[0] > 0.5 else 0.012
            sz = (bw - 0.012) if t[1] > 0.5 else 0.012
            b3((cx, y, cz), (sx, 0.063, sz), rng.choice(["Brick", "Brick", "BrickAlt"]))
            d += 0.22
    # Mortar bed behind the bricks.
    sx = w if t[0] > 0.5 else 0.008
    sz = w if t[1] > 0.5 else 0.008
    b3((x + nx * 0.002, (y0 + y1) / 2, z + nz * 0.002), (sx * 0.9, y1 - y0, sz * 0.9), "Mortar")


def walls():
    # North (z=+10), East (x=+8) solid.
    wall_slab((-W / 2, D / 2), (W / 2, D / 2), "x")
    wall_slab((W / 2, -D / 2), (W / 2, D / 2), "z")
    # South with the door opening x -1.5..1.5, y 0..4.
    wall_slab((-W / 2, -D / 2), (-1.5, -D / 2), "x")
    wall_slab((1.5, -D / 2), (W / 2, -D / 2), "x")
    b3((0, 5.0, -D / 2), (3.0, 2.0, 0.2), "Plaster")
    # West with the old breach z 3..6, now patched with planks.
    wall_slab((-W / 2, -D / 2), (-W / 2, 3.0), "z")
    wall_slab((-W / 2, 6.0), (-W / 2, D / 2), "z")
    # Wainscot runs (skip the door and the plank patch).
    wainscot_run((-XI, ZI), (XI, ZI), (0, -1))
    wainscot_run((XI, ZI), (XI, -ZI), (-1, 0))
    wainscot_run((-XI, -ZI), (-1.75, -ZI), (0, 1))
    wainscot_run((1.75, -ZI), (XI, -ZI), (0, 1))
    wainscot_run((-XI, -ZI), (-XI, 2.9), (1, 0))
    wainscot_run((-XI, 6.1), (-XI, ZI), (1, 0))
    # Pilasters (clear of the wall map at E z=-4 and the tapestry at N x=-2).
    for x in (-5.6, 0.6, 4.4):
        pilaster(x, ZI, (0, -1))
    for x in (-4.6, 4.6):
        pilaster(x, -ZI, (0, 1))
    for z in (-7.0, -1.2, 3.0, 7.2):
        pilaster(XI, z, (-1, 0))
    for z in (-7.0, -2.0, 7.6):
        pilaster(-XI, z, (1, 0))
    for (x, z) in [(-XI, -ZI), (XI, -ZI), (-XI, ZI), (XI, ZI)]:
        b3((x - math.copysign(0.06, x), 3.4, z - math.copysign(0.06, z)), (0.2, 4.6, 0.2), "WoodDark")
    crown()
    # Exposed brick where plaster fell (the room was half ruined; it survived, not new).
    brick_patch(-3.6, ZI, (0, -1), 2.2, 3.4, 1.4)
    brick_patch(XI, 5.0, (-1, 0), 3.6, 4.7, 1.2)
    brick_patch(-XI, -5.0, (1, 0), 1.6, 2.4, 1.0)
    brick_patch(2.8, -ZI, (0, 1), 3.9, 5.0, 1.1)


def plank_patch():
    """Vertical planks over the old west breach (gaps let daylight in) + stained glass."""
    x = -W / 2 + 0.03
    z = 3.0
    while z < 6.0:
        w = rng.uniform(0.22, 0.34)
        w = min(w, 6.0 - z)
        b3((x, H / 2, z + w / 2), (0.06, H, w - 0.014), rng.choice(["Plank", "PlankAlt"]))
        z += w
    for y in (1.0, 4.6):
        b3((x + 0.05, y, 4.5), (0.05, 0.14, 3.2), "WoodMid")
    for dz in (3.2, 5.8):
        b3((x + 0.05, 2.8, dz), (0.05, 3.4, 0.12), "WoodMid")
    # Exterior light card behind the patch (a bright sky the gaps reveal).
    b3((-W / 2 - 0.4, H / 2, 4.5), (0.02, H, 3.4), "Outside")
    stained_glass(x + 0.04)


def stained_glass(x):
    zc, yc, w, h = 4.5, 2.6, 0.9, 1.4
    # Frame.
    b3((x + 0.02, yc + h / 2 + 0.06, zc), (0.06, 0.12, w + 0.2), "WoodDark")
    b3((x + 0.02, yc - h / 2 - 0.06, zc), (0.08, 0.12, w + 0.24), "WoodDark")
    for s in (-1, 1):
        b3((x + 0.02, yc, zc + s * (w / 2 + 0.05)), (0.06, h + 0.24, 0.1), "WoodDark")
    # Arched top.
    for k in range(9):
        a0, a1 = math.pi * k / 9, math.pi * (k + 1) / 9
        p0 = (zc + math.cos(a0) * w / 2, yc + h / 2 + math.sin(a0) * w / 2)
        p1 = (zc + math.cos(a1) * w / 2, yc + h / 2 + math.sin(a1) * w / 2)
        seg_box(bm, T(x + 0.02, p0[1], p0[0]), T(x + 0.02, p1[1], p1[0]), 0.06, 0.1, M["WoodDark"])
    # Leaded panes.
    cols, rows = 4, 6
    palette = ["GlassRed", "GlassBlue", "GlassGold", "GlassGreen", "GlassGold", "GlassBlue"]
    for r in range(rows):
        for c in range(cols):
            zz = zc - w / 2 + w * (c + 0.5) / cols
            yy = yc - h / 2 + h * (r + 0.5) / rows
            # Rose motif: gold centre, red ring, blue/green field.
            dz, dy = (c + 0.5) / cols - 0.5, (r + 0.5) / rows - 0.5
            dd = math.hypot(dz * 1.4, dy)
            mat = "GlassGold" if dd < 0.18 else "GlassRed" if dd < 0.32 else ("GlassBlue" if (r + c) % 2 else "GlassGreen")
            b3((x, yy, zz), (0.01, h / rows - 0.02, w / cols - 0.02), mat)
    for k in range(5):
        b3((x + 0.008, yc, zc - w / 2 + w * k / 4), (0.012, h, 0.014), "Lead")
    for k in range(7):
        b3((x + 0.008, yc - h / 2 + h * k / 6, zc), (0.012, 0.014, w), "Lead")
    # Arch panes (gold fan).
    for k in range(6):
        a = math.pi * (k + 0.5) / 6
        zz = zc + math.cos(a) * w * 0.25
        yy = yc + h / 2 + math.sin(a) * w * 0.25
        b3((x, yy, zz), (0.01, 0.16, 0.12), "GlassGold" if k % 2 else "GlassRed")


def door():
    zf = -ZI
    # Architrave.
    b3((0, 4.18, zf + 0.06), (3.6, 0.3, 0.14), "WoodDark")
    b3((0, 4.38, zf + 0.08), (3.8, 0.1, 0.18), "WoodMid")
    for s in (-1, 1):
        b3((s * 1.62, 2.0, zf + 0.06), (0.24, 4.0, 0.14), "WoodDark")
        b3((s * 1.62, 0.1, zf + 0.08), (0.3, 0.2, 0.18), "WoodMid")
        # Reveal (jamb) through the wall thickness.
        b3((s * 1.5, 2.0, -D / 2), (0.04, 4.0, 0.2), "WoodMid")
    b3((0, 4.0, -D / 2), (3.0, 0.04, 0.2), "WoodMid")
    b3((0, 0.01, -D / 2), (3.0, 0.02, 0.24), "WoodDark")              # threshold
    # Open door leaf, swung inward against the left.
    leaf_w, leaf_h = 1.45, 3.95
    ang = math.radians(78)
    hx, hz = -1.48, -D / 2 + 0.12
    for k in range(5):
        u = (k + 0.5) / 5
        px = hx + math.cos(ang) * leaf_w * u
        pz = hz + math.sin(ang) * leaf_w * u
        b3((px, leaf_h / 2, pz), (leaf_w / 5 - 0.008, leaf_h, 0.06), rng.choice(["WoodMid", "WoodLight"]), rot_y=ang)
    for y in (0.6, 2.0, 3.4):
        px = hx + math.cos(ang) * leaf_w * 0.5
        pz = hz + math.sin(ang) * leaf_w * 0.5
        b3((px + math.sin(ang) * 0.035, y, pz - math.cos(ang) * 0.035), (leaf_w * 0.92, 0.12, 0.02), "WoodDark", rot_y=ang)
    px = hx + math.cos(ang) * leaf_w * 0.9
    pz = hz + math.sin(ang) * leaf_w * 0.9
    lathe(bm, [(0.001, 0.0), (0.04, 0.0), (0.04, 0.02), (0.02, 0.05), (0.001, 0.06)], T(px + math.sin(ang) * 0.04, 1.9, pz - math.cos(ang) * 0.04), M["Brass"], segs=10,
          axis=(math.sin(ang), math.cos(ang), 0))
    # Bright exterior beyond the door (light card).
    b3((0, 2.2, -D / 2 - 1.6), (4.5, 4.4, 0.02), "Outside")


# --------------------------------------------------------------------------
# Ceiling
# --------------------------------------------------------------------------
def ceiling():
    y = H + 0.1
    # Slab with the old hole x -6..-2, z 4..8 (now boarded).
    b3((-7.0, y, 6.0), (2.0, 0.2, 4.0), "PlasterShade")
    b3((3.0, y, 6.0), (10.0, 0.2, 4.0), "PlasterShade")
    b3((0, y, -3.0), (W, 0.2, 14.0), "PlasterShade")
    b3((0, y, 9.0), (W, 0.2, 2.0), "PlasterShade")
    z = 4.0
    while z < 8.0:
        w = min(rng.uniform(0.26, 0.4), 8.0 - z)
        b3((-4.0, H + 0.03, z + w / 2), (4.2, 0.06, w - 0.03), rng.choice(["Plank", "PlankAlt"]))
        z += w
    for x in (-5.4, -2.6):
        b3((x, H - 0.04, 6.0), (0.14, 0.1, 4.2), "WoodMid")
    b3((-4.0, H + 0.6, 6.0), (4.6, 0.02, 4.6), "Outside")              # sky above the gaps
    # Heavy cross beams with wall corbels.
    for z in (-7.5, -3.8, 0.0, 3.8, 7.5):
        b3((0, H - 0.17, z), (2 * XI, 0.34, 0.28), "WoodDark")
        for s in (-1, 1):
            b3((s * (XI - 0.18), H - 0.48, z), (0.36, 0.28, 0.24), "WoodMid")
            b3((s * (XI - 0.08), H - 0.75, z), (0.16, 0.3, 0.2), "WoodDark")
    for x in (-4.0, 0.0, 4.0):
        b3((x, H - 0.08, 0), (0.18, 0.16, 2 * ZI), "WoodMid")


def chandelier(x, z, r, n):
    y = 4.35
    for k in range(3):
        a = TAU * k / 3
        seg_box(bm, T(x, H - 0.34, z), T(x + math.cos(a) * r * 0.9, y + 0.05, z + math.sin(a) * r * 0.9), 0.015, 0.015, M["Iron"])
    seg_box(bm, T(x, H - 0.34, z), T(x, y + 0.3, z), 0.03, 0.03, M["Iron"])
    torus(bm, T(x, y, z), (0, 0, 1), r, 0.025, M["Iron"], seg=32, seg2=6)
    torus(bm, T(x, y - 0.12, z), (0, 0, 1), r * 0.45, 0.02, M["Iron"], seg=20, seg2=6)
    for k in range(n):
        a = TAU * (k + 0.5) / n
        p = T(x + math.cos(a) * r, y, z + math.sin(a) * r)
        lathe(bm, [(0.001, 0.0), (0.05, 0.0), (0.05, 0.02), (0.001, 0.02)], p, M["Brass"], segs=10)
        lathe(bm, [(0.022, 0.02), (0.022, 0.16), (0.001, 0.16)], p, M["Candle"], segs=8)
        lathe(bm, [(0.001, 0.16), (0.012, 0.18), (0.006, 0.21), (0.001, 0.23)], p, M["Flame"], segs=8)


# --------------------------------------------------------------------------
# Build
# --------------------------------------------------------------------------
floor()
walls()
plank_patch()
door()
ceiling()
for c in CHANDELIERS:
    chandelier(*c)

ob = to_object(bm, "Body", MATS)
print("@@STATS@@", tris(ob), "tris")

# --------------------------------------------------------------------------
# Lights (match the real-time lamps in TamanArsipIngatan.jsx)
# --------------------------------------------------------------------------
LIGHTS = add_lights(scene)

# --------------------------------------------------------------------------
# UV + bake
# --------------------------------------------------------------------------
unwrap(ob, angle=60, margin=0.003)
cyc = setup_cycles(margin=8)
cyc.max_bounces = 6
cyc.diffuse_bounces = 4

img_emit = bpy.data.images.new("emit", RES, RES, alpha=False, float_buffer=True)
bake_image(ob, MATS, img_emit, "EMIT", 1)
img_light = bpy.data.images.new("light", RES, RES, alpha=False, float_buffer=True)
add_relief(MATS)  # grain, pores and weave catch the baked light (relief.py)
bake_image(ob, MATS, img_light, "DIFFUSE", SAMPLES, pass_filter={"DIRECT", "INDIRECT"})


# Albedo with dirt: base colour x mottling x streaks x grime x cavity AO (as arsip.py, simpler).
def albedo_swap(on):
    for m in MATS:
        nt = m.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        if not on:
            em = nt.nodes.get("BAKE_EMIT")
            if em:
                nt.nodes.remove(em)
            nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
            continue
        N, Lk = nt.nodes, nt.links.new
        em = N.new("ShaderNodeEmission")
        em.name = "BAKE_EMIT"
        tc = N.new("ShaderNodeTexCoord")
        rgb = N.new("ShaderNodeRGB")
        rgb.outputs[0].default_value = bsdf.inputs["Base Color"].default_value
        nz = N.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 3.0
        nz.inputs["Detail"].default_value = 6.0
        Lk(tc.outputs["Object"], nz.inputs["Vector"])
        r1 = N.new("ShaderNodeMapRange")
        r1.inputs[1].default_value, r1.inputs[2].default_value, r1.inputs[3].default_value, r1.inputs[4].default_value = 0.3, 0.7, 0.85, 1.08
        Lk(nz.outputs["Fac"], r1.inputs[0])
        ao = N.new("ShaderNodeAmbientOcclusion")
        ao.samples = 8
        ao.only_local = True
        ao.inputs["Distance"].default_value = 0.06
        r2 = N.new("ShaderNodeMapRange")
        r2.inputs[1].default_value, r2.inputs[2].default_value, r2.inputs[3].default_value, r2.inputs[4].default_value = 0.3, 1.0, 0.6, 1.0
        Lk(ao.outputs["AO"], r2.inputs[0])
        m1 = N.new("ShaderNodeMath")
        m1.operation = "MULTIPLY"
        Lk(r1.outputs[0], m1.inputs[0])
        Lk(r2.outputs[0], m1.inputs[1])
        vm = N.new("ShaderNodeVectorMath")
        vm.operation = "MULTIPLY"
        Lk(rgb.outputs[0], vm.inputs[0])
        Lk(m1.outputs[0], vm.inputs[1])
        Lk(vm.outputs[0], em.inputs["Color"])
        Lk(em.outputs["Emission"], out.inputs["Surface"])


img_bc = bpy.data.images.new("bc", RES, RES, alpha=False, float_buffer=True)
albedo_swap(True)
bake_image(ob, MATS, img_bc, "EMIT", 24)
albedo_swap(False)

bc = pixels_of(img_bc)[..., :3]
light = pixels_of(img_light)[..., :3]
emit = pixels_of(img_emit)[..., :3]
light = blur(light, max(1, RES // 1024))
radiance = bc * light + emit * 0.35
# Exposure from the lit surfaces, then a soft shoulder (Reinhard-style) so lamps don't clip hard.
lum = radiance.mean(axis=2)
used = lum[lum > 1e-4]
EXPOSURE = float(arg("--exposure", 0)) or 0.085 / max(1e-4, float(np.percentile(used, 75)))
print("@@EXPOSURE@@", EXPOSURE)
mapped = tone(radiance, EXPOSURE)
srgb = lin_to_srgb(mapped)
out_img = save_webp(srgb, os.path.join(OUT, "perpustakaan.webp"), 80)
bake_material(ob, out_img)

for o in LIGHTS:
    bpy.data.objects.remove(o, do_unlink=True)

if PREVIEW:
    # Unlit look: the baked texture as emission, like the page shows it.
    m = ob.data.materials[0]
    nt = m.node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(tex.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    scene.view_settings.view_transform = "Standard"
    shots3 = {
        "entry": ((0, 1.6, -9.0), (0, 1.6, 0), 30),
        "orbit": ((4.0, 2.4, -7.0), (-1.0, 2.0, 4.0), 26),
        "west": ((3.0, 2.0, 2.0), (-8.0, 2.6, 4.5), 30),
        "up": ((2.0, 1.4, -2.0), (-2.0, 6.0, 4.0), 22),
    }
    render_previews(PREVIEW, "perpus", {k: (tuple(T(*a)), tuple(T(*b)), f) for k, (a, b, f) in shots3.items()},
                    sun=False, world=(0.02, 0.015, 0.01))
    scene.view_settings.view_transform = "AgX"
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

export_glb({"Body"}, os.path.join(OUT, "perpustakaan.glb"))
