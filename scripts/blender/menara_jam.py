"""
Menara Jam untuk Peta ArmeniacaTown: dua yagura kembar dan honden kecil
di antaranya, dibangun prosedural lalu oklusi ambiennya dipanggang
(Cycles) ke dalam tekstur warna.

Keluaran (satuan = satuan lokal grup PetaMenara sebelum skala 1,7):
  public/models/menara-jam.glb   geometri: Body (bertekstur), Gold, Glow, Dials, Bell
                                 (Bell terpisah supaya bisa berayun di kode)
  public/models/menara-jam.webp  warna dasar x oklusi ambien untuk Body

GLB sengaja tanpa gambar tertanam dan tanpa kompresi Draco/meshopt:
CSP situs (vercel.json) tidak mengizinkan fetch blob: maupun wasm, jadi
tekstur dimuat terpisah lewat TextureLoader.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/menara_jam.py -- \
      [--out public/models] [--res 2048] [--samples 96] [--preview <folder>]
"""
import math
import os
import random
import subprocess
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

ARGV = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default):
    if name in ARGV:
        return ARGV[ARGV.index(name) + 1]
    return default


OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 96))
PREVIEW = arg("--preview", "")
os.makedirs(OUT, exist_ok=True)

rng = random.Random(1707)
TAU = math.tau

# Front of the building = -Y in Blender (= +Z in three.js after glTF export).
FRONT = Vector((0, -1, 0))

# --------------------------------------------------------------------------
# Scene and materials
# --------------------------------------------------------------------------
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
scene = bpy.context.scene


def srgb_to_lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def make_mat(name, hexcol, rough=0.85, metal=0.0):
    m = bpy.data.materials.new(name)
    if m.node_tree is None:
        m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*srgb_to_lin(hexcol), 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    m["base_hex"] = hexcol
    return m


# Body materials (all baked into one texture later). Index = order here.
BODY_MATS = [
    make_mat("Plaster", "#eee4d2", 0.9),          # 0 shikkui
    make_mat("PlasterShade", "#e2d6c0", 0.9),     # 1
    make_mat("DarkWood", "#3a2a20", 0.8),         # 2 cladding, posts
    make_mat("DarkWoodAlt", "#4a3526", 0.8),      # 3
    make_mat("Vermilion", "#b4452f", 0.7),        # 4 honden posts
    make_mat("Stone", "#9b9080", 0.95),           # 5 ishigaki
    make_mat("StoneAlt", "#8a8072", 0.95),        # 6
    make_mat("StoneLight", "#aca393", 0.95),      # 7
    make_mat("Mortar", "#4f483f", 1.0),           # 8 joints / core
    make_mat("Roof", "#4b525c", 0.6),             # 9 kawara
    make_mat("RoofAlt", "#565d68", 0.6),          # 10
    make_mat("Rafter", "#2c2019", 0.85),          # 11 soffit
    make_mat("Paving", "#a69a86", 0.95),          # 12 platform slabs
    make_mat("PavingAlt", "#958a77", 0.95),       # 13
    make_mat("Wood", "#8a5a36", 0.8),             # 14 natural wood
]
M = {m.name: i for i, m in enumerate(BODY_MATS)}
GOLD_MAT = make_mat("Gold", "#d6a548", 0.35, 0.8)
GLOW_MAT = make_mat("Glow", "#ffd9a0", 0.6)
DIAL_MAT = make_mat("Dial", "#f6ead2", 0.6)

body = bmesh.new()
gold = bmesh.new()
glow = bmesh.new()
bellbm = bmesh.new()
dials = bmesh.new()
dial_uv = dials.loops.layers.uv.new("UVMap")


def face(bm, verts, mat=0, smooth=False):
    f = bm.faces.new(verts)
    f.material_index = mat
    f.smooth = smooth
    return f


def hexa(bm, corners, mat, smooth=False):
    """Hexahedron from 8 corners: bottom quad (0..3 ccw from above), top quad (4..7)."""
    v = [bm.verts.new(c) for c in corners]
    idx = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return [face(bm, [v[i] for i in q], mat, smooth) for q in idx]


def box(bm, center, size, mat, rot_z=0.0, shrink_top=0.0):
    cx, cy, cz = center
    sx, sy, sz = (s / 2 for s in size)
    c, s = math.cos(rot_z), math.sin(rot_z)

    def P(x, y, z):
        return Vector((cx + x * c - y * s, cy + x * s + y * c, cz + z))

    k = 1 - shrink_top
    corners = [P(-sx, -sy, -sz), P(sx, -sy, -sz), P(sx, sy, -sz), P(-sx, sy, -sz),
               P(-sx * k, -sy * k, sz), P(sx * k, -sy * k, sz), P(sx * k, sy * k, sz), P(-sx * k, sy * k, sz)]
    return hexa(bm, corners, mat)


def oriented_box(bm, center, axes, half, mat):
    """Box with arbitrary orthonormal axes (ax, ay, az) and half extents."""
    ax, ay, az = (Vector(a) for a in axes)
    if ax.cross(ay).dot(az) < 0:
        ax = -ax
    c = Vector(center)
    hx, hy, hz = half
    pts = []
    for (sz_, sy_, sx_) in [(-1, -1, -1), (-1, -1, 1), (-1, 1, 1), (-1, 1, -1), (1, -1, -1), (1, -1, 1), (1, 1, 1), (1, 1, -1)]:
        pts.append(c + ax * (sx_ * hx) + ay * (sy_ * hy) + az * (sz_ * hz))
    return hexa(bm, pts, mat)


def lathe(bm, profile, center, mat, segs=16, smooth=True, axis=None, cap=False):
    """Revolve [(r, h)] around `axis` (default +Z) through center."""
    axis = (axis or Vector((0, 0, 1))).normalized()
    ref = Vector((1, 0, 0)) if abs(axis.x) < 0.9 else Vector((0, 1, 0))
    u = (ref - axis * ref.dot(axis)).normalized()
    w = axis.cross(u)
    c = Vector(center)
    rings = []
    for (r, h) in profile:
        ring = []
        for i in range(segs):
            a = TAU * i / segs
            ring.append(bm.verts.new(c + axis * h + (u * math.cos(a) + w * math.sin(a)) * r))
        rings.append(ring)
    for j in range(len(rings) - 1):
        for i in range(segs):
            i2 = (i + 1) % segs
            face(bm, [rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]], mat, smooth)
    if cap:
        face(bm, list(reversed(rings[0])), mat, smooth)
        face(bm, rings[-1], mat, smooth)
    return rings


def torus(bm, center, axis, R, r, mat, seg=24, seg2=8):
    axis = Vector(axis).normalized()
    ref = Vector((1, 0, 0)) if abs(axis.x) < 0.9 else Vector((0, 1, 0))
    u = (ref - axis * ref.dot(axis)).normalized()
    w = axis.cross(u)
    c = Vector(center)
    grid = []
    for i in range(seg):
        a = TAU * i / seg
        radial = u * math.cos(a) + w * math.sin(a)
        ring = []
        for j in range(seg2):
            b = TAU * j / seg2
            ring.append(bm.verts.new(c + radial * (R + r * math.cos(b)) + axis * (r * math.sin(b))))
        grid.append(ring)
    for i in range(seg):
        for j in range(seg2):
            i2, j2 = (i + 1) % seg, (j + 1) % seg2
            face(bm, [grid[i][j], grid[i2][j], grid[i2][j2], grid[i][j2]], mat, True)


def hip_ridge(bm, pts, r, segs=5):
    """Continuous rounded ridge along a polyline (no caps), roof colour."""
    rings = []
    for j, p in enumerate(pts):
        a = pts[max(0, j - 1)]
        b = pts[min(len(pts) - 1, j + 1)]
        t = (b - a).normalized()
        side = t.cross(Vector((0, 0, 1)))
        if side.length < 1e-6:
            side = Vector((1, 0, 0))
        side.normalize()
        up = side.cross(t).normalized()
        ring = []
        for i in range(segs):
            ang = math.pi * i / (segs - 1)          # half-round ridge, open below
            ring.append(bm.verts.new(p + (side * math.cos(ang) + up * math.sin(ang)) * r))
        rings.append(ring)
    for j in range(len(rings) - 1):
        for i in range(segs - 1):
            f = face(bm, [rings[j][i], rings[j][i + 1], rings[j + 1][i + 1], rings[j + 1][i]], M["RoofAlt"], True)
            if f.normal.z < 0:
                f.normal_flip()


def tube(bm, a, b, r, mat, segs=6):
    a, b = Vector(a), Vector(b)
    axis = b - a
    rings = lathe(bm, [(r, 0.0), (r, axis.length)], a, mat, segs=segs, smooth=True, axis=axis.normalized(), cap=True)
    return rings


# --------------------------------------------------------------------------
# Building blocks
# --------------------------------------------------------------------------
def stone_wall_face(bm, p0, p1, q0, q1, rows, depth, mats, joint=0.007, min_w=0.07, max_w=0.13, bulge=(0.006, 0.016)):
    """Stones on a quad face: bottom edge p0->p1, top edge q0->q1 (outer surface).
    Each stone is a pillow hexahedron protruding slightly outward."""
    nrm = (p1 - p0).cross(q0 - p0).normalized()
    for r in range(rows):
        t0, t1 = r / rows, (r + 1) / rows
        a0, a1 = p0.lerp(q0, t0), p1.lerp(q1, t0)
        b0, b1 = p0.lerp(q0, t1), p1.lerp(q1, t1)
        width = (a1 - a0).length
        cuts = [0.0]
        x = rng.uniform(0.0, max_w * 0.6) if r % 2 else 0.0
        if x > 0:
            cuts.append(x / width)
        while True:
            x += rng.uniform(min_w, max_w)
            if x >= width - min_w * 0.5:
                break
            cuts.append(x / width)
        cuts.append(1.0)
        for k in range(len(cuts) - 1):
            u0, u1 = cuts[k], cuts[k + 1]
            jw = joint / width
            jh = joint / max(1e-6, (b0 - a0).length)
            uu0, uu1 = u0 + jw, u1 - jw
            vv0, vv1 = jh, 1 - jh
            def S(u, v):
                bot = a0.lerp(a1, u)
                top = b0.lerp(b1, u)
                return bot.lerp(top, v)
            out = rng.uniform(*bulge)
            shrink = 0.18
            cu, cv = (uu0 + uu1) / 2, (vv0 + vv1) / 2
            inner = [S(uu0, vv0) - nrm * depth, S(uu1, vv0) - nrm * depth, S(uu1, vv1) - nrm * depth, S(uu0, vv1) - nrm * depth]
            def F(u, v):
                return S(cu + (u - cu) * (1 - shrink), cv + (v - cv) * (1 - shrink)) + nrm * out
            outer = [F(uu0, vv0), F(uu1, vv0), F(uu1, vv1), F(uu0, vv1)]
            mat = rng.choice(mats)
            v_in = [bm.verts.new(p) for p in inner]
            v_out = [bm.verts.new(p) for p in outer]
            face(bm, [v_out[0], v_out[1], v_out[2], v_out[3]], mat)
            for i in range(4):
                i2 = (i + 1) % 4
                face(bm, [v_in[i], v_in[i2], v_out[i2], v_out[i]], mat)


def frustum_core(bm, cx, cy, z0, z1, hb, ht, mat):
    corners = [Vector((cx - hb, cy - hb, z0)), Vector((cx + hb, cy - hb, z0)), Vector((cx + hb, cy + hb, z0)), Vector((cx - hb, cy + hb, z0)),
               Vector((cx - ht, cy - ht, z1)), Vector((cx + ht, cy - ht, z1)), Vector((cx + ht, cy + ht, z1)), Vector((cx - ht, cy + ht, z1))]
    hexa(bm, corners, mat)
    return corners


def ishigaki(bm, cx, cy, z0, z1, hb, ht, rows=4):
    c = frustum_core(bm, cx, cy, z0, z1, hb - 0.006, ht - 0.006, M["Mortar"])
    # Four faces, each from its bottom edge to its top edge (outer side).
    B = [Vector((cx - hb, cy - hb, z0)), Vector((cx + hb, cy - hb, z0)), Vector((cx + hb, cy + hb, z0)), Vector((cx - hb, cy + hb, z0))]
    T = [Vector((cx - ht, cy - ht, z1)), Vector((cx + ht, cy - ht, z1)), Vector((cx + ht, cy + ht, z1)), Vector((cx - ht, cy + ht, z1))]
    for i in range(4):
        j = (i + 1) % 4
        stone_wall_face(bm, B[i], B[j], T[i], T[j], rows, 0.03, [M["Stone"], M["StoneAlt"], M["StoneLight"]])
    # Cap slab on top of the base.
    box(bm, (cx, cy, z1 + 0.01), (ht * 2 + 0.02, ht * 2 + 0.02, 0.02), M["StoneAlt"])


def hip_roof(bm, cx, cy, a, b, z_top, z_eave, curl, *, nu=44, nv=7, tile_w=0.034, tile_h=0.008, concave=1.7,
             t_max=1.0, thick=0.024, soffit_to=None, soffit_drop=0.0, roof_mats=None, hips=True):
    """Hip roof ring/pyramid around (cx, cy): eave half-width b at z_eave rising to
    half-width a at z_top (a = 0 gives a pyramid). Corners curl up by `curl`."""
    roof_mats = roof_mats or [M["Roof"], M["RoofAlt"]]
    eave_rows = []
    for k in range(4):
        ang = k * math.pi / 2
        n = Vector((math.cos(ang), math.sin(ang), 0))
        d = Vector((-math.sin(ang), math.cos(ang), 0))
        grid = []
        for j in range(nv + 1):
            t = t_max * j / nv
            r = b + (a - b) * t
            zt = z_eave + (z_top - z_eave) * (t / t_max) ** concave if t_max > 0 else z_eave
            row = []
            for i in range(nu + 1):
                s = -1 + 2 * i / nu
                xa = s * r
                p = n * r + d * xa
                lift = curl * (abs(s) ** 3) * (1 - t / t_max) ** 2
                wave = tile_h * (0.5 - 0.5 * math.cos(TAU * xa / tile_w)) * (1 - 0.35 * t)
                row.append(bm.verts.new((cx + p.x, cy + p.y, zt + lift + wave)))
            grid.append(row)
        cols = [roof_mats[0] if rng.random() < 0.72 else roof_mats[1] for _ in range(nu)]
        for j in range(nv):
            for i in range(nu):
                face(bm, [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]], cols[i], True)
        # Fascia: drop the eave edge by `thick`.
        top_edge = grid[0]
        low = [bm.verts.new(v.co - Vector((0, 0, thick))) for v in top_edge]
        for i in range(nu):
            face(bm, [low[i], low[i + 1], top_edge[i + 1], top_edge[i]], M["Rafter"], False)
        eave_rows.append((n, d, low))
        # Soffit: from the dropped eave edge back to the wall below.
        if soffit_to is not None:
            inner = []
            for v in low:
                p = v.co
                rel = Vector((p.x - cx, p.y - cy, 0))
                along = rel.dot(d)
                r_in = soffit_to
                s = along / max(1e-6, b)
                q = n * r_in + d * (s * r_in)
                inner.append(bm.verts.new((cx + q.x, cy + q.y, p.z - soffit_drop - 0.01 - abs(p.z - (z_eave - thick)) * 0.0)))
            for i in range(nu):
                face(bm, [low[i + 1], low[i], inner[i], inner[i + 1]], M["Rafter"], False)
    if hips:
        for k in range(4):
            ang = k * math.pi / 2 + math.pi / 4
            diag = Vector((math.cos(ang), math.sin(ang), 0)) * math.sqrt(2)
            pts = []
            for j in range(nv + 1):
                t = t_max * j / nv
                r = b + (a - b) * t
                zt = z_eave + (z_top - z_eave) * (t / t_max) ** concave
                lift = curl * (1 - t / t_max) ** 2
                pts.append(Vector((cx, cy, 0)) + diag * r + Vector((0, 0, zt + lift + tile_h * 1.2)))
            hip_ridge(bm, pts, 0.012)


def wall_box(bm, cx, cy, z0, z1, hw, mats_band):
    """Four walls of a square floor. mats_band = [(z_from, z_to, mat, proud)]"""
    for (za, zb, mat, proud) in mats_band:
        box(bm, (cx, cy, (za + zb) / 2), (2 * (hw + proud), 2 * (hw + proud), zb - za), mat)


def corner_posts(bm, cx, cy, z0, z1, hw, w=0.034, mat=None):
    mat = M["DarkWood"] if mat is None else mat
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(bm, (cx + sx * (hw - w / 2 + 0.006), cy + sy * (hw - w / 2 + 0.006), (z0 + z1) / 2), (w, w, z1 - z0), mat)


def beam_ring(bm, cx, cy, z, h, hw, proud=0.01, mat=None):
    mat = M["DarkWood"] if mat is None else mat
    box(bm, (cx, cy, z), (2 * (hw + proud), 2 * (hw + proud), h), mat)


def board_cladding(bm, cx, cy, z0, z1, hw, mat_a, mat_b, board=0.045):
    """Dark vertical boards (shitami-itabari) around a square floor."""
    for k in range(4):
        ang = k * math.pi / 2
        n = Vector((math.cos(ang), math.sin(ang), 0))
        d = Vector((-math.sin(ang), math.cos(ang), 0))
        count = max(3, int(round(2 * hw / board)))
        w = 2 * hw / count
        for i in range(count):
            off = -hw + w * (i + 0.5)
            proud = 0.008 + (0.003 if i % 2 else 0.0)
            c = Vector((cx, cy, (z0 + z1) / 2)) + n * (hw + proud / 2) + d * off
            oriented_box(bm, c, (d, n, Vector((0, 0, 1))), (w / 2 - 0.002, proud / 2, (z1 - z0) / 2), mat_a if i % 2 else mat_b)
        # Top batten.
        c = Vector((cx, cy, z1 - 0.008)) + n * (hw + 0.012)
        oriented_box(bm, c, (d, n, Vector((0, 0, 1))), (hw + 0.012, 0.008, 0.012), M["DarkWood"])


def renji_window(bm, gbm, center, n, d, w, h, bars=5):
    c = Vector(center)
    up = Vector((0, 0, 1))
    fr = 0.016
    # Frame.
    for (off, hh, ww) in [(h / 2, fr, w + fr - 0.003), (-h / 2, fr, w + fr - 0.003)]:
        oriented_box(bm, c + up * off + n * 0.012, (d, n, up), (ww / 2, 0.012, hh / 2), M["DarkWood"])
    for side in (-1, 1):
        # Slightly less proud than the rails so the corner overlaps never share a plane.
        oriented_box(bm, c + d * (side * w / 2) + n * 0.0115, (d, n, up), (fr / 2, 0.0105, h / 2), M["DarkWood"])
    for i in range(bars):
        off = -w / 2 + w * (i + 1) / (bars + 1)
        oriented_box(bm, c + d * off + n * 0.01, (d, n, up), (0.006, 0.006, h / 2), M["DarkWood"])
    # Glow pane slightly recessed.
    p = c + n * 0.002
    v = [gbm.verts.new(p + d * sx * w / 2 + up * sy * h / 2) for (sx, sy) in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    f = face(gbm, v, 0)
    if f.normal.dot(n) < 0:
        f.normal_flip()


def dial(center, n, d, radius):
    """Clock face disc with UVs (u right, v up, as seen from outside)."""
    c = Vector(center)
    up = Vector((0, 0, 1))
    segs = 32
    ctr = dials.verts.new(c)
    ring = [dials.verts.new(c + (d * math.cos(TAU * i / segs) + up * math.sin(TAU * i / segs)) * radius) for i in range(segs)]
    for i in range(segs):
        i2 = (i + 1) % segs
        f = dials.faces.new([ctr, ring[i], ring[i2]])
        if f.normal.dot(n) < 0:
            f.normal_flip()
        for loop in f.loops:
            rel = loop.vert.co - c
            loop[dial_uv].uv = (0.5 + rel.dot(d) / (2 * radius), 0.5 + rel.dot(up) / (2 * radius))


# --------------------------------------------------------------------------
# Platform
# --------------------------------------------------------------------------
PLAT_H = 0.12
PLAT_R = 0.95


def platform():
    # Core disc (mortar color shows in the joints).
    lathe(body, [(0.001, 0.004), (PLAT_R - 0.02, 0.004), (PLAT_R - 0.05, PLAT_H - 0.012), (0.001, PLAT_H - 0.012)], (0, 0, 0), M["Mortar"], segs=40, smooth=False)
    # Edge stones around the rim.
    n_edge = 30
    for i in range(n_edge):
        a0 = TAU * (i + 0.04) / n_edge
        a1 = TAU * (i + 0.96) / n_edge
        r_out_b, r_out_t, r_in = PLAT_R, PLAT_R - 0.035, PLAT_R - 0.16
        hz = PLAT_H + rng.uniform(-0.004, 0.006)
        def P(r, a, z):
            return Vector((r * math.cos(a), r * math.sin(a), z))
        corners = [P(r_in, a0, 0), P(r_out_b, a0, 0), P(r_out_b, a1, 0), P(r_in, a1, 0),
                   P(r_in, a0, hz), P(r_out_t, a0, hz), P(r_out_t, a1, hz), P(r_in, a1, hz)]
        hexa(body, corners, rng.choice([M["Stone"], M["StoneAlt"], M["StoneLight"]]))
    # Paving slabs in rings.
    rings = [(0.0, 0.22, 6), (0.22, 0.48, 12), (0.48, PLAT_R - 0.165, 18)]
    for (r0, r1, cnt) in rings:
        off = rng.random()
        for i in range(cnt):
            a0 = TAU * (i + off + 0.03) / cnt
            a1 = TAU * (i + off + 0.97) / cnt
            g = 0.008
            rr0, rr1 = (r0 + g if r0 > 0 else 0.0), r1 - g
            hz = PLAT_H + rng.uniform(0.0, 0.005)
            def P(r, a, z):
                return Vector((r * math.cos(a), r * math.sin(a), z))
            if rr0 == 0.0:
                corners = [P(0.0, a0, PLAT_H - 0.03), P(rr1, a0, PLAT_H - 0.03), P(rr1, a1, PLAT_H - 0.03), P(0.0, a1, PLAT_H - 0.03),
                           P(0.012, (a0 + a1) / 2, hz), P(rr1, a0, hz), P(rr1, a1, hz), P(0.012, (a0 + a1) / 2 + 0.01, hz)]
            else:
                corners = [P(rr0, a0, PLAT_H - 0.03), P(rr1, a0, PLAT_H - 0.03), P(rr1, a1, PLAT_H - 0.03), P(rr0, a1, PLAT_H - 0.03),
                           P(rr0, a0, hz), P(rr1, a0, hz), P(rr1, a1, hz), P(rr0, a1, hz)]
            hexa(body, corners, rng.choice([M["Paving"], M["PavingAlt"]]))


# --------------------------------------------------------------------------
# Tower (yagura)
# --------------------------------------------------------------------------
TOWER_X = 0.55
Z_BASE = PLAT_H
Z_ISHI = Z_BASE + 0.38
HW1 = 0.215        # floor 1 half-width
Z1_TOP = Z_ISHI + 1.0
HW2 = 0.19         # clock floor half-width
Z2_BOT = Z1_TOP + 0.1
Z2_TOP = Z2_BOT + 0.82
DIAL_Z = Z2_BOT + 0.42
DIAL_R = 0.118


def tower(cx, with_bell):
    cy = 0.0
    ishigaki(body, cx, cy, Z_BASE, Z_ISHI, 0.29, 0.236, rows=4)
    # Floor 1: dark board cladding below, plaster above.
    zc = Z_ISHI + 0.42
    wall_box(body, cx, cy, Z_ISHI, Z1_TOP, HW1, [
        (Z_ISHI + 0.02, Z1_TOP, M["Plaster"], 0.0),
    ])
    board_cladding(body, cx, cy, Z_ISHI + 0.02, zc, HW1, M["DarkWood"], M["DarkWoodAlt"])
    box(body, (cx, cy, Z_ISHI + 0.02), (2 * HW1 + 0.03, 2 * HW1 + 0.03, 0.035), M["DarkWood"])   # sill (dodai)
    corner_posts(body, cx, cy, Z_ISHI + 0.02, Z1_TOP, HW1)
    beam_ring(body, cx, cy, Z1_TOP - 0.1, 0.035, HW1)                                            # nageshi
    for k in range(4):
        ang = k * math.pi / 2
        n = Vector((math.cos(ang), math.sin(ang), 0))
        d = Vector((-math.sin(ang), math.cos(ang), 0))
        renji_window(body, glow, Vector((cx, cy, zc + 0.24)) + n * (HW1 + 0.001), n, d, 0.17, 0.11, bars=5)
    # Skirt roof over floor 1.
    hip_roof(body, cx, cy, HW2 - 0.005, 0.38, Z2_BOT + 0.1, Z1_TOP, 0.05, nu=44, nv=5, soffit_to=HW1, t_max=1.0)
    # Clock floor.
    wall_box(body, cx, cy, Z2_BOT, Z2_TOP, HW2, [(Z2_BOT, Z2_TOP, M["Plaster"], 0.0)])
    corner_posts(body, cx, cy, Z2_BOT, Z2_TOP, HW2, w=0.03)
    beam_ring(body, cx, cy, Z2_TOP - 0.06, 0.03, HW2)
    beam_ring(body, cx, cy, Z2_BOT + 0.11, 0.026, HW2, proud=0.008)
    for k in range(4):
        ang = k * math.pi / 2
        n = Vector((math.cos(ang), math.sin(ang), 0))
        d = Vector((-math.sin(ang), math.cos(ang), 0))
        c = Vector((cx, cy, DIAL_Z)) + n * HW2
        # Wooden frame ring + small cap board above.
        lathe(body, [(DIAL_R - 0.004, 0.0), (DIAL_R + 0.03, 0.0), (DIAL_R + 0.03, 0.022), (DIAL_R + 0.012, 0.03), (DIAL_R - 0.004, 0.026)],
              c, M["DarkWood"], segs=24, smooth=True, axis=n)
        dial(c + n * 0.014, n, d, DIAL_R)
    # Top pyramid roof (hogyo) with a gold finial.
    z_apex = Z2_TOP + 0.44
    hip_roof(body, cx, cy, 0.0, 0.345, z_apex, Z2_TOP, 0.055, nu=40, nv=6, soffit_to=HW2, t_max=0.93, concave=1.9)
    finial(cx, cy, z_apex - 0.035)
    if with_bell:
        bell(Vector((cx, -0.3, Z1_TOP - 0.03)))


def finial(cx, cy, z):
    box(gold, (cx, cy, z + 0.02), (0.07, 0.07, 0.05), 0, shrink_top=0.2)      # roban
    lathe(gold, [(0.03, 0.0), (0.035, 0.012), (0.02, 0.03), (0.012, 0.04)], (cx, cy, z + 0.045), 0, segs=12)
    tube(gold, (cx, cy, z + 0.08), (cx, cy, z + 0.44), 0.011, 0, segs=8)
    for i, zz in enumerate([0.17, 0.24, 0.31]):
        torus(gold, (cx, cy, z + zz), (0, 0, 1), 0.04 - i * 0.004, 0.006, 0, seg=16, seg2=6)
    # Hoju (flame jewel).
    lathe(gold, [(0.001, 0.0), (0.03, 0.008), (0.048, 0.04), (0.042, 0.07), (0.022, 0.1), (0.008, 0.125), (0.001, 0.135)],
          (cx, cy, z + 0.44), 0, segs=14, cap=False)


def bell(top):
    """Lonceng kecil; titik gantung = puncak tali (pivot ayunan di kode)."""
    t = Vector(top)
    tube(gold, t + Vector((0, 0, 0.05)), t + Vector((0, 0, 0.012)), 0.004, 0, segs=5)
    lathe(bellbm, [(0.001, -0.118), (0.05, -0.118), (0.054, -0.11), (0.046, -0.08), (0.045, -0.02), (0.035, -0.002), (0.001, 0.0)],
          t, 0, segs=16)
    torus(bellbm, t + Vector((0, 0, 0.008)), (0, 1, 0), 0.012, 0.004, 0, seg=10, seg2=5)
    # Pivot marker: a tiny cap at the very top so the bounding box top = hanging point.
    lathe(bellbm, [(0.001, 0.016), (0.006, 0.016), (0.006, 0.02), (0.001, 0.02)], t, 0, segs=6)


def chochin(top, mat_cap):
    """Lentera kertas tergantung: tali, tutup gelap, badan kertas berusuk (Glow)."""
    t = Vector(top)
    tube(body, t, t - Vector((0, 0, 0.04)), 0.0035, M["Rafter"], segs=5)
    c = t - Vector((0, 0, 0.04))
    # Lathe profiles run bottom -> outward -> up -> inward, so normals face out.
    lathe(body, [(0.001, -0.012), (0.026, -0.012), (0.024, 0.0), (0.001, 0.0)], c, mat_cap, segs=12)
    h, r = 0.11, 0.042
    prof = []
    for i in range(9):
        a = i / 8
        rr = r * (0.62 + 0.38 * math.sin(math.pi * a)) + (0.0025 if i % 2 else 0.0)
        prof.append((rr, -0.012 - h * a))
    lathe(glow, list(reversed(prof)), c, 0, segs=14, smooth=True)
    lathe(body, [(0.001, -0.024 - h), (0.024, -0.024 - h), (0.026, -0.012 - h), (0.001, -0.012 - h)], c, mat_cap, segs=12)


# --------------------------------------------------------------------------
# Honden (central shrine hall)
# --------------------------------------------------------------------------
def gable_roof(bm, cx, cy, half_x, half_y, z_eave, z_ridge, curl, *, nu=36, nv=7, tile_w=0.034, tile_h=0.007, concave=1.6, thick=0.022):
    for sgn in (-1, 1):
        grid = []
        for j in range(nv + 1):
            t = j / nv
            y = cy + sgn * half_y * (1 - t)
            z = z_eave + (z_ridge - z_eave) * t ** concave
            row = []
            for i in range(nu + 1):
                s = -1 + 2 * i / nu
                x = cx + s * half_x
                lift = curl * (abs(s) ** 4) * (1 - t) ** 2
                wave = tile_h * (0.5 - 0.5 * math.cos(TAU * (x - cx) / tile_w)) * (1 - 0.3 * t)
                row.append(bm.verts.new((x, y, z + lift + wave)))
            grid.append(row)
        for j in range(nv):
            for i in range(nu):
                q = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
                f = face(bm, q, M["Roof"] if (i * 7 + 3) % 10 < 7 else M["RoofAlt"], True)
                if f.normal.z < 0:
                    f.normal_flip()
        low = [bm.verts.new(v.co - Vector((0, 0, thick))) for v in grid[0]]
        for i in range(nu):
            f = face(bm, [low[i], low[i + 1], grid[0][i + 1], grid[0][i]], M["Rafter"])
            if f.normal.dot(Vector((0, sgn, 0))) < 0:
                f.normal_flip()
        # Soffit back towards the wall line.
        inner = [bm.verts.new((v.co.x, cy + sgn * (half_y - 0.13), v.co.z - 0.012)) for v in low]
        for i in range(nu):
            f = face(bm, [low[i + 1], low[i], inner[i], inner[i + 1]], M["Rafter"])
            if f.normal.z > 0:
                f.normal_flip()
        # Bargeboards (verge) along both gable edges.
        for i_edge in (0, nu):
            pts = [grid[j][i_edge].co for j in range(nv + 1)]
            for j in range(nv):
                a, b = pts[j], pts[j + 1]
                mid = (a + b) / 2
                along = (b - a).normalized()
                side = Vector((1, 0, 0))
                up = along.cross(side).normalized()
                th = 0.012 if j % 2 else 0.0108
                oriented_box(bm, mid - up * 0.02, (side, along, up), (th, (b - a).length / 2 + 0.004, 0.028 - (j % 2) * 0.0015), M["DarkWood"])
    # Ridge cap.
    box(bm, (cx, cy, z_ridge + 0.02), (half_x * 2 + 0.04, 0.06, 0.045), M["Roof"])
    box(bm, (cx, cy, z_ridge + 0.05), (half_x * 2 + 0.06, 0.04, 0.02), M["RoofAlt"])


def honden():
    cx, cy = 0.0, -0.1
    z0 = PLAT_H
    # Stone podium with steps.
    box(body, (cx, cy, z0 + 0.05), (0.62, 0.54, 0.1), M["StoneAlt"])
    box(body, (cx, cy, z0 + 0.105), (0.64, 0.56, 0.014), M["Stone"])
    for i, (dy, h) in enumerate([(0.33, 0.07), (0.4, 0.035)]):
        box(body, (cx, cy - dy, z0 + h / 2), (0.3, 0.075, h), M["Stone"] if i else M["StoneLight"])
    zf = z0 + 0.112
    zt = zf + 0.46
    hx, hy = 0.24, 0.2
    # Walls: plaster sides/back, latticed doors in front.
    box(body, (cx, cy + 0.01, (zf + zt) / 2), (hx * 2 - 0.02, hy * 2 - 0.02, zt - zf), M["Plaster"])
    # Posts (vermilion) and beams.
    for px in (-hx, -hx / 3, hx / 3, hx):
        for py in (-hy, hy):
            if py > 0 and abs(px) < hx:
                continue
            box(body, (cx + px, cy + py, (zf + zt) / 2), (0.036, 0.036, zt - zf), M["Vermilion"])
    for z in (zf + 0.02, zt - 0.05):
        box(body, (cx, cy - hy, z), (hx * 2 + 0.04, 0.03, 0.028), M["Vermilion"])
        box(body, (cx, cy + hy, z), (hx * 2 + 0.04, 0.03, 0.028), M["Vermilion"])
        box(body, (cx - hx, cy, z), (0.03, hy * 2, 0.024), M["Vermilion"])
        box(body, (cx + hx, cy, z), (0.03, hy * 2, 0.024), M["Vermilion"])
    # Lattice doors between the front posts, glowing panes behind.
    n, d = FRONT, Vector((1, 0, 0))
    for px in (-hx * 2 / 3, 0.0, hx * 2 / 3):
        c = Vector((cx + px, cy - hy, zf + 0.2))
        w, h = hx * 2 / 3 - 0.05, 0.3
        renji_window(body, glow, c, n, d, w, h, bars=4)
        for k in range(3):
            oriented_box(body, c + Vector((0, 0, -h / 2 + h * (k + 1) / 4)) + n * 0.01, (d, n, Vector((0, 0, 1))), (w / 2, 0.005, 0.005), M["DarkWood"])
    # Veranda floor (engawa) in front.
    box(body, (cx, cy - hy - 0.06, zf + 0.012), (hx * 2 + 0.08, 0.1, 0.022), M["Wood"])
    # Two paper lanterns hanging from the front eave.
    for lx in (-0.165, 0.165):
        chochin((cx + lx, cy - hy - 0.085, zt + 0.0), M["DarkWood"])
    # Gable roof with chigi and katsuogi.
    z_eave, z_ridge = zt + 0.03, zt + 0.25
    gable_roof(body, cx, cy, hx + 0.09, hy + 0.15, z_eave, z_ridge, 0.04)
    for sx in (-1, 1):
        x = cx + sx * (hx + 0.08)
        for lean in (-1, 1):
            ax = Vector((0, lean * math.sin(0.55), math.cos(0.55)))
            side = Vector((1, 0, 0))
            up = side.cross(ax).normalized()
            oriented_box(body, Vector((x, cy + lean * 0.045, z_ridge + 0.06)), (side, up, ax), (0.008, 0.016, 0.12), M["DarkWood"])
    for kx in (-0.11, 0.0, 0.11):
        lathe(body, [(0.001, -0.075), (0.02, -0.075), (0.022, -0.06), (0.022, 0.06), (0.02, 0.075), (0.001, 0.075)],
              (cx + kx, cy, z_ridge + 0.085), M["DarkWood"], segs=10, axis=Vector((0, 1, 0)))
        for sy in (-1, 1):
            lathe(gold, [(0.001, 0.0), (0.024, 0.0), (0.024, 0.01), (0.001, 0.01)], (cx + kx, cy + sy * 0.075, z_ridge + 0.085), 0, segs=10,
                  axis=Vector((0, sy, 0)))
    # Gable infill (dark boards) under each verge.
    for sx in (-1, 1):
        x = cx + sx * (hx + 0.005)
        v = [body.verts.new(p) for p in [(x, cy - hy, zt), (x, cy + hy, zt), (x, cy, z_ridge - 0.02)]]
        f = face(body, v, M["DarkWoodAlt"])
        if f.normal.x * sx < 0:
            f.normal_flip()


# --------------------------------------------------------------------------
# Build
# --------------------------------------------------------------------------
platform()
tower(-TOWER_X, with_bell=True)
tower(TOWER_X, with_bell=False)
honden()


def to_object(bm, name, mats):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    for m in mats:
        me.materials.append(m)
    return ob


ob_body = to_object(body, "Body", BODY_MATS)
ob_gold = to_object(gold, "Gold", [GOLD_MAT])
ob_glow = to_object(glow, "Glow", [GLOW_MAT])
ob_dial = to_object(dials, "Dials", [DIAL_MAT])
ob_bell = to_object(bellbm, "Bell", [GOLD_MAT])

# Ground plane: occluder for the AO bake only (not exported).
ground_me = bpy.data.meshes.new("Ground")
bmg = bmesh.new()
bmesh.ops.create_grid(bmg, x_segments=1, y_segments=1, size=4.0)
bmg.to_mesh(ground_me)
bmg.free()
ground = bpy.data.objects.new("Ground", ground_me)
scene.collection.objects.link(ground)
ground.data.materials.append(make_mat("GroundMat", "#6a8838", 1.0))

bpy.context.view_layer.update()


def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


stats = {o.name: tris(o) for o in (ob_body, ob_gold, ob_glow, ob_dial, ob_bell)}
print("@@STATS@@", stats, "dims", tuple(round(x, 3) for x in ob_body.dimensions))

# --------------------------------------------------------------------------
# UV unwrap Body
# --------------------------------------------------------------------------
for o in bpy.context.view_layer.objects:
    o.select_set(False)
ob_body.select_set(True)
bpy.context.view_layer.objects.active = ob_body
with bpy.context.temp_override(object=ob_body, active_object=ob_body, selected_objects=[ob_body], selected_editable_objects=[ob_body]):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    r = bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.0035, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    print("@@UV@@", r)
    bpy.ops.object.mode_set(mode="OBJECT")

# --------------------------------------------------------------------------
# Bake: base color (emission) and AO
# --------------------------------------------------------------------------
scene.render.engine = "CYCLES"
cyc = scene.cycles
cyc.device = "CPU"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.refresh_devices()
    gpus = [d for d in prefs.devices if d.type != "CPU"]
    if gpus:
        for d in prefs.devices:
            d.use = True
        cyc.device = "GPU"
except Exception as e:  # noqa: BLE001
    print("@@DEVICE@@ cpu fallback", e)
print("@@DEVICE@@", cyc.device)
cyc.use_denoising = False
bake = scene.render.bake
bake.margin = 6
bake.margin_type = "EXTEND"
bake.use_selected_to_active = False
bake.target = "IMAGE_TEXTURES"
bake.use_clear = True
if scene.world is None:
    scene.world = bpy.data.worlds.new("World")
scene.world.light_settings.distance = 0.22


def bake_into(img, btype, samples):
    cyc.samples = samples
    added = []
    for m in BODY_MATS:
        nt = m.node_tree
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = img
        for o in nt.nodes:
            o.select = False
        n.select = True
        nt.nodes.active = n
        added.append((nt, n))
    try:
        res = bpy.ops.object.bake(type=btype)
        print("@@BAKE@@", btype, res)
    finally:
        for nt, n in added:
            nt.nodes.remove(n)


def emission_swap(on):
    for m in BODY_MATS:
        nt = m.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        if on:
            em = nt.nodes.new("ShaderNodeEmission")
            em.name = "BAKE_EMIT"
            em.inputs["Color"].default_value = bsdf.inputs["Base Color"].default_value
            em.inputs["Strength"].default_value = 1.0
            nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
        else:
            em = nt.nodes.get("BAKE_EMIT")
            if em:
                nt.nodes.remove(em)
            nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])


img_bc = bpy.data.images.new("bake_bc", RES, RES, alpha=False, float_buffer=True)
img_ao = bpy.data.images.new("bake_ao", RES, RES, alpha=False, float_buffer=True)
img_ao.colorspace_settings.name = "Non-Color"

emission_swap(True)
bake_into(img_bc, "EMIT", 1)
emission_swap(False)
bake_into(img_ao, "AO", SAMPLES)

bc = np.empty(RES * RES * 4, dtype=np.float32)
ao = np.empty(RES * RES * 4, dtype=np.float32)
img_bc.pixels.foreach_get(bc)
img_ao.pixels.foreach_get(ao)
bc = bc.reshape(RES, RES, 4)[..., :3]
ao = ao.reshape(RES, RES, 4)[..., 0]


def blur(x, r):
    for axis in (0, 1):
        x = sum(np.roll(x, k, axis=axis) for k in range(-r, r + 1)) / (2 * r + 1)
    return x


ao = blur(ao, max(1, RES // 1024))
occ = 1.0 - 0.82 * (1.0 - np.clip(ao, 0, 1)) ** 1.1
lin = np.clip(bc * occ[..., None], 0, 1)
srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)
rgba = np.concatenate([srgb, np.ones((RES, RES, 1), dtype=np.float32)], axis=2).astype(np.float32)

out_img = bpy.data.images.new("menara-jam", RES, RES, alpha=False, float_buffer=False)
out_img.colorspace_settings.name = "sRGB"
out_img.pixels.foreach_set(rgba.ravel())
png_path = os.path.join(OUT, "menara-jam.png")
out_img.filepath_raw = png_path
out_img.file_format = "PNG"
out_img.save()
webp_path = os.path.join(OUT, "menara-jam.webp")
subprocess.run(["cwebp", "-q", "86", "-m", "6", png_path, "-o", webp_path], check=True, capture_output=True)
print("@@TEX@@", webp_path, os.path.getsize(webp_path))

# Single baked material on Body.
mat_baked = bpy.data.materials.new("Body")
mat_baked.use_nodes = True
bsdf = next(n for n in mat_baked.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
tex = mat_baked.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = out_img
mat_baked.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.88
for p in ob_body.data.polygons:
    p.material_index = 0
ob_body.data.materials.clear()
ob_body.data.materials.append(mat_baked)

# --------------------------------------------------------------------------
# Previews (optional)
# --------------------------------------------------------------------------
if PREVIEW:
    os.makedirs(PREVIEW, exist_ok=True)
    try:
        scene.render.engine = "BLENDER_EEVEE"
    except TypeError:
        pass
    scene.render.resolution_x, scene.render.resolution_y = 1200, 800
    scene.view_settings.view_transform = "AgX"
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 3.2
    sun.data.color = (1.0, 0.86, 0.68)
    sun.rotation_euler = (math.radians(58), 0, math.radians(-38))
    scene.collection.objects.link(sun)
    wn = scene.world.node_tree
    bg = next(n for n in wn.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.55, 0.45, 0.42, 1)
    bg.inputs["Strength"].default_value = 0.9
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    shots = {
        "front34": ((2.4, -3.6, 1.6), (0, 0, 1.25), 40),
        "eye": ((0.55, -2.2, 0.36), (0, 0, 1.5), 26),
        "side": ((-3.6, -0.8, 1.2), (0, 0, 1.3), 40),
    }
    for name, (loc, tgt, lens) in shots.items():
        cam.location = loc
        direction = Vector(tgt) - Vector(loc)
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens / 1.5
        scene.render.filepath = os.path.join(PREVIEW, f"menara_{name}.png")
        bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(sun, do_unlink=True)
    bpy.data.objects.remove(cam, do_unlink=True)

# --------------------------------------------------------------------------
# Export
# --------------------------------------------------------------------------
bpy.data.objects.remove(ground, do_unlink=True)
for o in bpy.context.view_layer.objects:
    o.select_set(o.name in ("Body", "Gold", "Glow", "Dials", "Bell"))
glb_path = os.path.join(OUT, "menara-jam.glb")
opts = dict(
    filepath=glb_path,
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_texcoords=True,
    export_normals=True,
    export_tangents=False,
    export_materials="EXPORT",
    export_image_format="NONE",
    export_animations=False,
    export_cameras=False,
    export_lights=False,
    export_extras=False,
    export_vertex_color="NONE",
    export_all_vertex_colors=False,
)
known = {p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties}
print("@@EXPORT_SKIPPED@@", [k for k in opts if k not in known])
bpy.ops.export_scene.gltf(**{k: v for k, v in opts.items() if k in known})
os.remove(png_path)
raw_size = os.path.getsize(glb_path)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.path.abspath("scripts/blender"))
import gltf_quantize  # noqa: E402

qstats = gltf_quantize.quantize_glb(glb_path)
print("@@GLB@@", glb_path, raw_size, "->", os.path.getsize(glb_path), qstats)
