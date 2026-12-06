"""
Perpustakaan (Arsip) untuk Peta ArmeniacaTown, keadaan pulih: kyōzō dua
tingkat di atas alas batu, engawa berpagar, dinding shoji, jendela bulat
di belakang, interior rak buku, atap kawara melengkung bertingkat dua dan
sōrin perunggu. Dibangun prosedural; warna dasar (dengan noda dan kotoran
halus) dan oklusi ambien dipanggang (Cycles) ke satu tekstur.

Satuan = satuan lokal grup bangunan PetaArsip sebelum skala 1,6.
Depan (pintu masuk) = -X, sama seperti versi JSX lama.

Keluaran:
  public/models/arsip.glb   Body (bertekstur), Gold, Glow (lentera, andon),
                            Paper (kertas shoji dan jendela bulat)
  public/models/arsip.webp  warna dasar x oklusi ambien untuk Body

Batasan sama dengan menara_jam.py (CSP: tanpa gambar tertanam, tanpa
Draco/meshopt; atribut dikuantisasi lewat gltf_quantize.py). Helper
geometri disalin dari menara_jam.py.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/arsip.py -- \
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
from mathutils import Vector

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

rng = random.Random(2207)
TAU = math.tau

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
    return m


BODY_MATS = [
    make_mat("Plaster", "#e9dfcb", 0.9),
    make_mat("DarkWood", "#3a2a20", 0.8),
    make_mat("DarkWoodAlt", "#4a3526", 0.8),
    make_mat("Vermilion", "#a8402c", 0.7),
    make_mat("Stone", "#9b9080", 0.95),
    make_mat("StoneAlt", "#8a8072", 0.95),
    make_mat("StoneLight", "#aca393", 0.95),
    make_mat("Mortar", "#4f483f", 1.0),
    make_mat("Roof", "#4b525c", 0.6),
    make_mat("RoofAlt", "#565d68", 0.6),
    make_mat("Rafter", "#2c2019", 0.85),
    make_mat("Paving", "#a69a86", 0.95),
    make_mat("PavingAlt", "#958a77", 0.95),
    make_mat("Wood", "#86603f", 0.8),
    make_mat("WoodLight", "#9e7a52", 0.8),
    make_mat("Tatami", "#b4a56c", 0.9),
    make_mat("Navy", "#2b3a55", 0.9),
    make_mat("Rope", "#c9b27a", 0.9),
    make_mat("PaperWhite", "#f1ece0", 0.9),
    make_mat("BookRed", "#8a3a2e", 0.8),
    make_mat("BookGreen", "#45624a", 0.8),
    make_mat("BookBlue", "#34506e", 0.8),
    make_mat("BookOchre", "#b08a3e", 0.8),
    make_mat("Ink", "#2a231d", 0.9),
]
M = {m.name: i for i, m in enumerate(BODY_MATS)}
BOOKS = [M["BookRed"], M["BookGreen"], M["BookBlue"], M["BookOchre"], M["PaperWhite"], M["Wood"]]
GOLD_MAT = make_mat("Gold", "#d6a548", 0.35, 0.8)
GLOW_MAT = make_mat("Glow", "#ffd9a0", 0.6)
PAPER_MAT = make_mat("Paper", "#f4ead6", 0.8)

body = bmesh.new()
gold = bmesh.new()
glow = bmesh.new()
paper = bmesh.new()

def face(bm, verts, mat=0, smooth=False):
    f = bm.faces.new(verts)
    f.material_index = mat
    f.smooth = smooth
    # New BMesh faces start with a zero normal; compute it so the callers'
    # "flip if facing the wrong way" checks actually work.
    f.normal_update()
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


UP = Vector((0, 0, 1))
TILE_P = 0.064    # kawara channel period (also used by the roof bake pattern)
TILE_C = 0.034    # course height (vertical) of the painted tile rows


def seg_box(bm, a, b, w, h, mat, up=None):
    """Box from point a to point b with cross-section w (side) x h (up)."""
    a, b = Vector(a), Vector(b)
    ax = b - a
    L = ax.length
    ax.normalize()
    up = Vector(up) if up is not None else UP
    side = ax.cross(up)
    if side.length < 1e-6:
        side = ax.cross(Vector((1, 0, 0)))
    side.normalize()
    upv = side.cross(ax).normalized()
    return oriented_box(bm, (a + b) / 2, (ax, side, upv), (L / 2, w / 2, h / 2), mat)


def paper_pane(center, n, d, w, h, thick=0.004):
    """Thin paper box (visible from both sides) on the Paper mesh."""
    c = Vector(center)
    oriented_box(paper, c, (d, Vector(n), UP), (w / 2, thick / 2, h / 2), 0)


# --------------------------------------------------------------------------
# Rectangular hip roof (eave half-extents ex, ey -> top half-extents tx, ty)
# --------------------------------------------------------------------------
def rect_hip_roof(bm, cx, cy, ex, ey, tx, ty, z_eave, z_top, curl, *, nv=7, per_unit=15, tile_w=0.034,
                  tile_h=0.008, concave=1.7, thick=0.024, soffit=None, soffit_z=None, rafters=True, ridge_r=0.014,
                  courses=0, futaku=True):
    sides = [
        (Vector((1, 0, 0)), Vector((0, 1, 0)), ex, tx, ey, ty, soffit[0] if soffit else 0, soffit[1] if soffit else 0),
        (Vector((0, 1, 0)), Vector((-1, 0, 0)), ey, ty, ex, tx, soffit[1] if soffit else 0, soffit[0] if soffit else 0),
        (Vector((-1, 0, 0)), Vector((0, -1, 0)), ex, tx, ey, ty, soffit[0] if soffit else 0, soffit[1] if soffit else 0),
        (Vector((0, -1, 0)), Vector((1, 0, 0)), ey, ty, ex, tx, soffit[1] if soffit else 0, soffit[0] if soffit else 0),
    ]
    for (n, d, en0, en1, ed0, ed1, sn, sd) in sides:
        nu = max(8, int(per_unit * 2 * ed0) // 2 * 2)
        grid = []
        for j in range(nv + 1):
            t = j / nv
            rn = en0 + (en1 - en0) * t
            rd = ed0 + (ed1 - ed0) * t
            zt = z_eave + (z_top - z_eave) * t ** concave
            row = []
            for i in range(nu + 1):
                s = -1 + 2 * i / nu
                p = n * rn + d * (s * rd)
                lift = curl * (abs(s) ** 3) * (1 - t) ** 2
                # Tile channels follow the vertex columns (crest on odd columns), so they never alias
                # and converge towards the top like real kawara lines.
                # Tile channels and courses are painted in the bake (bake_color, ROOF): under smooth
                # shading a geometric zigzag averages out to flat normals and only costs vertices.
                wave = 0.0
                course = 0.0
                row.append(bm.verts.new((cx + p.x, cy + p.y, zt + lift + wave + course)))
            grid.append(row)
        cols = [M["Roof"] if rng.random() < 0.72 else M["RoofAlt"] for _ in range(nu)]
        for j in range(nv):
            for i in range(nu):
                f = face(bm, [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]], cols[i], True)
                if f.normal.z < 0:
                    f.normal_flip()
        top_edge = grid[0]
        low = [bm.verts.new(v.co - Vector((0, 0, thick))) for v in top_edge]
        for i in range(nu):
            f = face(bm, [low[i], low[i + 1], top_edge[i + 1], top_edge[i]], M["Rafter"])
            if f.normal.dot(n) < 0:
                f.normal_flip()
        # Eave tile caps (round ends of the kawara rows), one per channel.
        n_caps = int(2 * ed0 / TILE_P)
        for k in range(n_caps):
            s = -1 + 2 * (k + 0.5) / n_caps
            if abs(s) > 0.94:
                continue
            # Point on the eave edge at parameter s (interpolated between columns).
            fi = (s + 1) / 2 * nu
            i0 = min(nu - 1, int(fi))
            p = top_edge[i0].co.lerp(top_edge[i0 + 1].co, fi - i0)
            lathe(bm, [(0.011, 0.0), (0.011, 0.012), (0.001, 0.012)], p - n * 0.004 + Vector((0, 0, -0.004)),
                  M["RoofAlt"], segs=5, axis=n, smooth=True)
        if soffit:
            inner = []
            for i, v in enumerate(low):
                s = -1 + 2 * i / nu
                q = n * sn + d * (s * sd)
                inner.append(bm.verts.new((cx + q.x, cy + q.y, soffit_z)))
            for i in range(nu):
                f = face(bm, [low[i + 1], low[i], inner[i], inner[i + 1]], M["Rafter"])
                if f.normal.z > 0:
                    f.normal_flip()
            if rafters:
                # Taruki: exposed rafter ends under the soffit.
                step = 0.055
                count = int((2 * ed0 * 0.8) / step)
                for k in range(count + 1):
                    off = -ed0 * 0.8 + k * step
                    s = off / ed0
                    a = Vector((cx, cy, soffit_z - 0.011)) + n * sn + d * (off * sd / ed0)
                    lift = curl * (abs(s) ** 3)
                    b = Vector((cx, cy, z_eave - thick - 0.011 + lift)) + n * (en0 - 0.015) + d * off
                    seg_box(bm, a, b, 0.016, 0.02, M["DarkWood"])
    # Hip ridges + onigawara end blocks.
    for (sx, sy) in [(1, 1), (-1, 1), (-1, -1), (1, -1)]:
        pts = []
        for j in range(nv + 1):
            t = j / nv
            x = ex + (tx - ex) * t
            y = ey + (ty - ey) * t
            zt = z_eave + (z_top - z_eave) * t ** concave
            lift = curl * (1 - t) ** 2
            pts.append(Vector((cx + sx * x, cy + sy * y, zt + lift + tile_h * 1.2)))
        hip_ridge(bm, pts, ridge_r)
        e = pts[0]
        dirv = (pts[1] - pts[0]).normalized()
        side = dirv.cross(UP).normalized()
        upv = side.cross(dirv).normalized()
        oriented_box(bm, e + dirv * 0.02 + upv * 0.01, (dirv, side, upv), (0.024, 0.02, 0.03), M["Roof"])
        lathe(gold, [(0.001, 0.0), (0.009, 0.0), (0.009, 0.008), (0.001, 0.008)], e - dirv * 0.006 + upv * 0.012, 0, segs=8, axis=-dirv)
        if futaku:
            # Futaku: bronze wind bell hanging from the hip end, with a wooden wind plate.
            top = e - dirv * 0.012 - Vector((0, 0, 0.012))
            seg_box(body, top, top - Vector((0, 0, 0.03)), 0.004, 0.004, M["Rafter"])
            lathe(gold, [(0.001, -0.075), (0.022, -0.075), (0.024, -0.07), (0.02, -0.045), (0.012, -0.032), (0.001, -0.03)], top, 0, segs=10)
            seg_box(body, top - Vector((0, 0, 0.07)), top - Vector((0, 0, 0.1)), 0.003, 0.003, M["Rafter"])
            oriented_box(body, top - Vector((0, 0, 0.125)), (side, dirv, UP), (0.016, 0.003, 0.026), M["WoodLight"])


# --------------------------------------------------------------------------
# Platform: two stone tiers with cut-stone faces and paving on top
# --------------------------------------------------------------------------
def stone_tier(hx, hy, z0, z1):
    box(body, (0, 0, (z0 + z1) / 2 - 0.002), (2 * hx - 0.01, 2 * hy - 0.01, z1 - z0 - 0.004), M["Mortar"])
    B = [Vector((-hx, -hy, z0)), Vector((hx, -hy, z0)), Vector((hx, hy, z0)), Vector((-hx, hy, z0))]
    T = [Vector((-hx, -hy, z1 - 0.012)), Vector((hx, -hy, z1 - 0.012)), Vector((hx, hy, z1 - 0.012)), Vector((-hx, hy, z1 - 0.012))]
    for i in range(4):
        j = (i + 1) % 4
        stone_wall_face(body, B[i], B[j], T[i], T[j], 1, 0.03, [M["Stone"], M["StoneAlt"], M["StoneLight"]],
                        min_w=0.16, max_w=0.3, bulge=(0.002, 0.008))
    # Coping slabs around the rim.
    w = 0.16
    for (cx, cy, sx, sy) in [(0, -hy + w / 2, 2 * hx, w), (0, hy - w / 2, 2 * hx, w), (-hx + w / 2, 0, w, 2 * hy - 2 * w), (hx - w / 2, 0, w, 2 * hy - 2 * w)]:
        L = sx if sx > sy else sy
        n = max(2, int(L / 0.32))
        for k in range(n):
            a = -L / 2 + L * k / n + 0.004
            b = -L / 2 + L * (k + 1) / n - 0.004
            m = (a + b) / 2
            h = 0.014 + rng.uniform(0, 0.004)
            if sx > sy:
                box(body, (cx + m, cy, z1 - 0.012 + h / 2), (b - a, sy + 0.012, h), rng.choice([M["Paving"], M["PavingAlt"]]))
            else:
                box(body, (cx, cy + m, z1 - 0.012 + h / 2), (sx + 0.012, b - a, h), rng.choice([M["Paving"], M["PavingAlt"]]))


def platform():
    stone_tier(1.1, 0.95, 0.0, 0.08)
    stone_tier(1.0, 0.85, 0.08, 0.16)


# --------------------------------------------------------------------------
# Engawa deck, railing, stairs
# --------------------------------------------------------------------------
DECK_X, DECK_Y = 0.925, 0.775
DECK_Z = 0.23


def engawa():
    # Short support posts and edge beam.
    for x in [-DECK_X + 0.04 + i * 0.3 for i in range(7)]:
        for y in (-DECK_Y + 0.04, DECK_Y - 0.04):
            box(body, (x, y, 0.175), (0.035, 0.035, 0.03), M["DarkWood"])
    for y in [-DECK_Y + 0.04 + i * 0.29 for i in range(6)]:
        for x in (-DECK_X + 0.04, DECK_X - 0.04):
            box(body, (x, y, 0.175), (0.035, 0.035, 0.03), M["DarkWood"])
    box(body, (0, 0, 0.18), (2 * DECK_X - 0.12, 2 * DECK_Y - 0.12, 0.04), M["Mortar"])
    # Planks running along X.
    n = 20
    pw = 2 * DECK_Y / n
    for i in range(n):
        y = -DECK_Y + pw * (i + 0.5)
        h = 0.034 + rng.uniform(-0.002, 0.002)
        box(body, (0, y, DECK_Z - h / 2), (2 * DECK_X, pw - 0.005, h), rng.choice([M["Wood"], M["Wood"], M["WoodLight"]]))
    # Edge fascia boards.
    for sy in (-1, 1):
        box(body, (0, sy * (DECK_Y + 0.008), DECK_Z - 0.03), (2 * DECK_X + 0.03, 0.016, 0.05), M["DarkWoodAlt"])
    for sx in (-1, 1):
        box(body, (sx * (DECK_X + 0.008), 0, DECK_Z - 0.03), (0.016, 2 * DECK_Y, 0.05), M["DarkWoodAlt"])


def railing():
    z_top, z_low = 0.42, 0.28
    x0, x1, y0 = -DECK_X + 0.03, DECK_X - 0.03, DECK_Y - 0.03
    gap = 0.36
    runs = [
        ((x1, -y0), (x1, y0)),
        ((x0, y0), (x1, y0)),
        ((x0, -y0), (x1, -y0)),
        ((x0, -y0), (x0, -gap)),
        ((x0, gap), (x0, y0)),
    ]
    for (a, b) in runs:
        a3 = Vector((a[0], a[1], 0))
        b3 = Vector((b[0], b[1], 0))
        L = (b3 - a3).length
        for z, w, h in [(z_top, 0.03, 0.022), (z_low, 0.02, 0.016)]:
            seg_box(body, a3 + Vector((0, 0, z)), b3 + Vector((0, 0, z)), w, h, M["Vermilion"] if z == z_top else M["DarkWood"])
        nb = max(2, int(L / 0.075))
        for k in range(1, nb):
            p = a3.lerp(b3, k / nb)
            box(body, (p.x, p.y, (DECK_Z + z_top) / 2), (0.014, 0.014, z_top - DECK_Z), M["DarkWood"])
    posts = [(x1, -y0), (x1, y0), (x0, y0), (x0, -y0), (x0, -gap), (x0, gap)]
    for (x, y) in posts:
        box(body, (x, y, (DECK_Z + z_top + 0.03) / 2), (0.036, 0.036, z_top + 0.03 - DECK_Z), M["Vermilion"])
        # Giboshi (onion cap).
        lathe(gold, [(0.001, 0.0), (0.02, 0.0), (0.024, 0.012), (0.018, 0.03), (0.006, 0.046), (0.001, 0.056)], (x, y, z_top + 0.03), 0, segs=12)


def stairs():
    for (x, zc, w) in [(-1.05, 0.16, 0.65), (-1.18, 0.10, 0.78), (-1.32, 0.04, 0.92)]:
        box(body, (x, 0, zc), (0.16, w, 0.08), rng.choice([M["StoneLight"], M["Stone"]]), shrink_top=0.03)
    for sy in (-1, 1):
        box(body, (-1.2, sy * 0.5, 0.08), (0.42, 0.06, 0.16), M["StoneAlt"], shrink_top=0.05)
        box(body, (-1.2, sy * 0.5, 0.168), (0.44, 0.075, 0.016), M["Stone"])
    # Wooden step up onto the engawa.
    box(body, (-0.95, 0, 0.215), (0.14, 0.56, 0.03), M["WoodLight"])


# --------------------------------------------------------------------------
# Lower hall
# --------------------------------------------------------------------------
HX, HY = 0.7, 0.6
Z_FLOOR = DECK_Z
Z_HEAD = 1.09
ENTRY = 0.29


def kanamono(x, y, z, w=0.092):
    box(gold, (x, y, z), (w, w, 0.012), 0)


def shoji_bay(p, q, z0, z1, n_out, kumiko=True):
    """Shoji between points p and q (on the wall line) from z0 to z1."""
    p, q = Vector(p), Vector(q)
    d = (q - p).normalized()
    w = (q - p).length
    n = Vector(n_out)
    c = (p + q) / 2
    # Koshi-ita (wood panel) at the bottom, plaster band at the top.
    oriented_box(body, Vector((c.x, c.y, z0 + 0.06)), (d, n, UP), (w / 2, 0.012, 0.06), M["DarkWoodAlt"])
    oriented_box(body, Vector((c.x, c.y, z1 - 0.035)), (d, n, UP), (w / 2, 0.014, 0.035), M["Plaster"])
    zp0, zp1 = z0 + 0.12, z1 - 0.07
    paper_pane(Vector((c.x, c.y, (zp0 + zp1) / 2)), n, d, w, zp1 - zp0)
    # Frame + kumiko lattice proud of the paper, on both sides.
    for side in (1, -1):
        o = n * (0.009 * side)
        if side < 0:
            # Inside: only the frame rails (kumiko is seen from outside; saves vertices).
            for zz in (zp0 + 0.006, zp1 - 0.006):
                oriented_box(body, Vector((c.x, c.y, zz)) + o, (d, n, UP), (w / 2, 0.006, 0.008), M["DarkWood"])
            continue
        for zz in (zp0 + 0.006, zp1 - 0.006):
            oriented_box(body, Vector((c.x, c.y, zz)) + o, (d, n, UP), (w / 2, 0.006, 0.008), M["DarkWood"])
        if kumiko:
            nv = max(2, int(round(w / 0.09)))
            for k in range(1, nv):
                pp = p.lerp(q, k / nv)
                oriented_box(body, Vector((pp.x, pp.y, (zp0 + zp1) / 2)) + o, (d, n, UP), (0.004, 0.005, (zp1 - zp0) / 2), M["DarkWood"])
            nh = max(2, int(round((zp1 - zp0) / 0.11)))
            for k in range(1, nh):
                zz = zp0 + (zp1 - zp0) * k / nh
                oriented_box(body, Vector((c.x, c.y, zz)) + o, (d, n, UP), (w / 2, 0.005, 0.004), M["DarkWood"])
        # Centre stile (two sliding panels).
        oriented_box(body, Vector((c.x, c.y, (zp0 + zp1) / 2)) + o * 1.1, (d, n, UP), (0.01, 0.006, (zp1 - zp0) / 2), M["DarkWood"])


def marumado(center_y, zc, r, x):
    """Round window in a plaster wall at x (normal +X), wall from y0..y1 / z0..z1 handled by caller."""
    n = Vector((1, 0, 0))
    c = Vector((x, center_y, zc))
    lathe(body, [(r - 0.004, -0.014), (r + 0.03, -0.014), (r + 0.03, 0.014), (r - 0.004, 0.014)], c, M["DarkWood"], segs=32, axis=n, smooth=True)
    # Paper disc.
    segs = 28
    for side in (1, -1):
        ctr = paper.verts.new(c + n * 0.002 * side)
        ring = [paper.verts.new(c + n * 0.002 * side + Vector((0, math.cos(TAU * i / segs) * r, math.sin(TAU * i / segs) * r))) for i in range(segs)]
        for i in range(segs):
            f = paper.faces.new([ctr, ring[i], ring[(i + 1) % segs]])
            f.normal_update()
            if f.normal.dot(n * side) < 0:
                f.normal_flip()
    # Bamboo lattice inside the circle.
    for k in (-2, -1, 0, 1, 2):
        off = k * r / 3
        h = math.sqrt(max(0.0, r * r - off * off))
        for side in (1, -1):
            box(body, (x + 0.008 * side, center_y + off, zc), (0.008, 0.009, 2 * h), M["WoodLight"])
            box(body, (x + 0.008 * side, center_y, zc + off), (0.008, 2 * h, 0.009), M["WoodLight"])


def plaster_wall_with_hole(x, y0, y1, z0, z1, cy, cz, r):
    """Plaster panel (two faces 0.03 apart) around a circular hole: a fan of quads from the circle to
    the rectangle, with the four rectangle corners as extra rays so no corner is cut off."""
    t = 0.015
    angs = [TAU * i / 32 for i in range(32)]
    angs += [math.atan2(zz - cz, yy - cy) % TAU for (yy, zz) in [(y1, z1), (y0, z1), (y0, z0), (y1, z0)]]
    angs = sorted(set(round(a, 6) for a in angs))

    def to_rect(a):
        dy, dz = math.cos(a), math.sin(a)
        ty = (y1 - cy) / dy if dy > 1e-9 else (y0 - cy) / dy if dy < -1e-9 else 1e9
        tz = (z1 - cz) / dz if dz > 1e-9 else (z0 - cz) / dz if dz < -1e-9 else 1e9
        k = min(ty, tz)
        return cy + dy * k, cz + dz * k

    for side in (1, -1):
        xs = x + t * side
        inner = [body.verts.new((xs, cy + math.cos(a) * r, cz + math.sin(a) * r)) for a in angs]
        outer = [body.verts.new((xs, *to_rect(a))) for a in angs]
        n = len(angs)
        for i in range(n):
            i2 = (i + 1) % n
            f = face(body, [inner[i], inner[i2], outer[i2], outer[i]], M["Plaster"])
            if f.normal.x * side < 0:
                f.normal_flip()
    lathe(body, [(r, -t), (r, t)], (x, cy, cz), M["Plaster"], segs=32, axis=Vector((-1, 0, 0)), smooth=True)
    box(body, (x, (y0 + y1) / 2, z0 + 0.004), (2 * t, y1 - y0, 0.008), M["Plaster"])
    box(body, (x, (y0 + y1) / 2, z1 - 0.004), (2 * t, y1 - y0, 0.008), M["Plaster"])


def lower_hall():
    z0, z1 = Z_FLOOR, Z_HEAD
    # Sill.
    for (cx, cy, sx, sy) in [(0, -HY, 2 * HX, 0.05), (0, HY, 2 * HX, 0.05), (HX, 0, 0.05, 2 * HY)]:
        box(body, (cx, cy, z0 + 0.012), (sx + 0.05, sy, 0.024), M["DarkWood"])
    for sy in (-1, 1):
        box(body, (-HX, sy * (HY + ENTRY) / 2, z0 + 0.012), (0.05, HY - ENTRY + 0.05, 0.024), M["DarkWood"])
    box(body, (-HX, 0, z0 + 0.014), (0.07, 2 * ENTRY, 0.028), M["Wood"])        # threshold (shikii)
    # Posts.
    posts = [(-HX, -HY), (-HX, HY), (HX, -HY), (HX, HY), (-HX, -ENTRY), (-HX, ENTRY), (0, -HY), (0, HY)]
    for (x, y) in posts:
        box(body, (x, y, (z0 + z1) / 2), (0.08, 0.08, z1 - z0), M["DarkWood"])
        kanamono(x, y, z0 + 0.14)
        kanamono(x, y, z1 - 0.12)
        # Bracket block (daito) and arms.
        box(body, (x, y, z1 + 0.02), (0.11, 0.11, 0.04), M["DarkWoodAlt"], shrink_top=-0.1)
    # Head beams (kashira-nuki) and nageshi.
    for z, h, proud in [(z1 - 0.03, 0.06, 0.012), (z0 + 0.42 + 0.0, 0.03, 0.008)]:
        for (cx, cy, sx, sy) in [(0, -HY, 2 * HX, 0.05), (0, HY, 2 * HX, 0.05), (HX, 0, 0.05, 2 * HY), (-HX, 0, 0.05, 2 * HY)]:
            if z < 0.8 and cx == -HX:
                # Front nageshi only beside the entrance.
                for sy_ in (-1, 1):
                    box(body, (cx, sy_ * (HY + ENTRY) / 2, z), (sx + proud * 2, HY - ENTRY, h), M["DarkWood"])
                continue
            box(body, (cx, cy, z), (sx + proud * 2 + (0.08 if sx > sy else 0), sy + proud * 2 + (0.08 if sy > sx else 0), h), M["DarkWood"])
    # Bracket arms along each wall above the posts.
    for (x, y) in posts:
        for (dx, dy) in [(1, 0), (0, 1)]:
            box(body, (x, y, z1 + 0.055), (0.2 if dx else 0.04, 0.2 if dy else 0.04, 0.03), M["DarkWood"])
    # Bays.
    zb0, zb1 = z0 + 0.024, z1 - 0.06
    # Sides (y = +-HY), two bays each.
    for sy in (-1, 1):
        y = sy * HY
        n = (0, sy, 0)
        for (xa, xb) in [(-HX + 0.04, -0.04), (0.04, HX - 0.04)]:
            shoji_bay((xa, y, 0), (xb, y, 0), zb0, zb1, n)
    # Front beside the entrance.
    for sy in (-1, 1):
        ya, yb = sy * (ENTRY + 0.04), sy * (HY - 0.04)
        shoji_bay((-HX, min(ya, yb), 0), (-HX, max(ya, yb), 0), zb0, zb1, (-1, 0, 0))
    # Back wall: koshi panel + plaster with a round window.
    box(body, (HX, 0, zb0 + 0.06), (0.024, 2 * HY - 0.08, 0.12), M["DarkWoodAlt"])
    plaster_wall_with_hole(HX, -HY + 0.04, HY - 0.04, zb0 + 0.12, zb1, 0.0, 0.64, 0.2)
    marumado(0.0, 0.64, 0.2, HX)
    # Ceiling inside (coffered boards).
    box(body, (0, 0, z1 - 0.005), (2 * HX - 0.06, 2 * HY - 0.06, 0.012), M["Rafter"])
    for k in range(-3, 4):
        box(body, (k * 0.19, 0, z1 - 0.016), (0.018, 2 * HY - 0.06, 0.012), M["DarkWood"])


def interior():
    zf = Z_FLOOR + 0.004
    # Tatami (4 mats) with dark borders.
    for (cx, cy, sx, sy) in [(-0.33, -0.27, 0.62, 0.52), (-0.33, 0.27, 0.62, 0.52), (0.33, -0.27, 0.62, 0.52), (0.33, 0.27, 0.62, 0.52)]:
        box(body, (cx, cy, zf + 0.008), (sx, sy, 0.016), M["Tatami"])
        for sgn in (-1, 1):
            box(body, (cx, cy + sgn * (sy / 2 - 0.012), zf + 0.0085), (sx, 0.024, 0.017), M["Ink"])
    zf += 0.016
    # Bookcases along both side walls, facing the centre.
    for sy in (-1, 1):
        y_back = sy * (HY - 0.05)
        depth = 0.16
        yc = y_back - sy * depth / 2
        x0, x1 = -0.5, 0.58
        z0, z1 = zf, zf + 0.68
        box(body, ((x0 + x1) / 2, y_back, (z0 + z1) / 2), (x1 - x0, 0.015, z1 - z0), M["DarkWoodAlt"])   # back
        for x in (x0, x1, (x0 + x1) / 2):
            box(body, (x, yc, (z0 + z1) / 2), (0.022, depth, z1 - z0), M["DarkWood"])
        shelves = [z0, z0 + 0.17, z0 + 0.34, z0 + 0.51, z1]
        for z in shelves:
            box(body, ((x0 + x1) / 2, yc, z), (x1 - x0 + 0.02, depth, 0.018), M["DarkWood"])
        for si in range(4):
            zs = shelves[si] + 0.009
            room = shelves[si + 1] - 0.009 - zs
            for (xa, xb) in [(x0 + 0.012, (x0 + x1) / 2 - 0.012), ((x0 + x1) / 2 + 0.012, x1 - 0.012)]:
                x = xa
                while x < xb - 0.03:
                    if rng.random() < 0.12:
                        # Flat stack of bound books (wahon).
                        w = rng.uniform(0.09, 0.12)
                        if x + w > xb:
                            break
                        hz = zs
                        for _ in range(rng.randint(2, 5)):
                            hh = rng.uniform(0.012, 0.02)
                            box(body, (x + w / 2, yc + sy * 0.01, hz + hh / 2), (w, depth * 0.75, hh), rng.choice(BOOKS), rot_z=rng.uniform(-0.08, 0.08))
                            hz += hh
                        x += w + 0.01
                        continue
                    t = rng.uniform(0.016, 0.032)
                    h = rng.uniform(0.6, 0.92) * room
                    if x + t > xb:
                        break
                    box(body, (x + t / 2, yc + sy * rng.uniform(0.0, 0.02), zs + h / 2), (t, depth * rng.uniform(0.7, 0.85), h), rng.choice(BOOKS))
                    x += t + rng.uniform(0.0, 0.004)
                if rng.random() < 0.5 and room > 0.1:
                    # A leaning book at the end of the row.
                    lean = 0.35
                    h = room * 0.8
                    box(body, (min(x + 0.03, xb - 0.03), yc, zs + h / 2 * math.cos(lean)), (0.02, depth * 0.75, h), rng.choice(BOOKS))
    # Low desk with an open book and a brush.
    dx, dy = 0.28, 0.0
    zt = zf + 0.16
    box(body, (dx, dy, zt), (0.3, 0.46, 0.02), M["Wood"])
    for sx in (-1, 1):
        box(body, (dx + sx * 0.12, dy, zf + 0.075), (0.03, 0.42, 0.15), M["DarkWood"])
    for sgn in (-1, 1):
        oriented_box(body, Vector((dx - 0.02, dy + sgn * 0.065, zt + 0.016)), (Vector((1, 0, 0)), Vector((0, math.cos(0.12), sgn * math.sin(0.12))), Vector((0, -sgn * math.sin(0.12), math.cos(0.12)))),
                     (0.075, 0.064, 0.004), M["PaperWhite"])
    for k in range(5):
        box(body, (dx - 0.06 + k * 0.03, dy + 0.06, zt + 0.021), (0.004, 0.06, 0.001), M["Ink"])
    seg_box(body, (dx + 0.08, dy - 0.17, zt + 0.014), (dx + 0.02, dy - 0.07, zt + 0.014), 0.006, 0.006, M["Wood"])
    # Zabuton cushion.
    box(body, (dx - 0.26, dy, zf + 0.015), (0.2, 0.22, 0.03), M["BookRed"], shrink_top=0.1)
    # Andon floor lamp (paper glows).
    ax, ay = 0.52, 0.26
    for (ox, oy) in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
        box(body, (ax + ox * 0.045, ay + oy * 0.045, zf + 0.12), (0.012, 0.012, 0.24), M["DarkWood"])
    box(glow, (ax, ay, zf + 0.14), (0.085, 0.085, 0.16), 0)
    box(body, (ax, ay, zf + 0.24), (0.1, 0.1, 0.012), M["DarkWood"])
    # Two kakemono scrolls on the back wall either side of the round window.
    for sy in (-1, 1):
        y = sy * 0.36
        x = HX - 0.03
        box(body, (x, y, 0.62), (0.006, 0.15, 0.42), M["Navy"])
        box(body, (x - 0.002, y, 0.63), (0.006, 0.11, 0.32), M["PaperWhite"])
        for k in range(4):
            box(body, (x - 0.006, y + rng.uniform(-0.01, 0.01), 0.74 - k * 0.07), (0.002, 0.02, rng.uniform(0.03, 0.05)), M["Ink"])
        seg_box(body, (x - 0.004, y - 0.09, 0.405), (x - 0.004, y + 0.09, 0.405), 0.014, 0.014, M["DarkWood"])
        seg_box(body, (x - 0.004, y - 0.08, 0.835), (x - 0.004, y + 0.08, 0.835), 0.01, 0.01, M["DarkWood"])


# --------------------------------------------------------------------------
# Entrance dressing: noren, shimenawa, lanterns, bells
# --------------------------------------------------------------------------
def noren():
    x = -HX - 0.05
    top, bot = Z_HEAD - 0.1, 0.7
    seg_box(body, (x, -ENTRY - 0.02, top + 0.01), (x, ENTRY + 0.02, top + 0.01), 0.016, 0.016, M["DarkWood"])
    panels = 3
    w = 2 * ENTRY / panels
    for p in range(panels):
        y0 = -ENTRY + w * p + 0.006
        y1 = y0 + w - 0.012
        cols = 4
        for c in range(cols):
            ya = y0 + (y1 - y0) * c / cols
            yb = y0 + (y1 - y0) * (c + 1) / cols
            wave_a = 0.008 * math.sin(c * 1.7 + p)
            wave_b = 0.008 * math.sin((c + 1) * 1.7 + p)
            for (za, zb) in [(top, (top + bot) / 2), ((top + bot) / 2, bot)]:
                sway = 0.006 if zb == bot else 0.0
                corners = [
                    (x + wave_a - 0.003 - sway, ya, zb), (x + wave_a + 0.003 - sway, ya, zb), (x + wave_b + 0.003 - sway, yb, zb), (x + wave_b - 0.003 - sway, yb, zb),
                    (x + wave_a - 0.003, ya, za), (x + wave_a + 0.003, ya, za), (x + wave_b + 0.003, yb, za), (x + wave_b - 0.003, yb, za),
                ]
                hexa(body, [Vector(c_) for c_ in corners], M["Navy"])
    # White mon (circle with a book-leaf mark) across the centre panel.
    c = Vector((x - 0.012, 0.0, (top + bot) / 2 + 0.03))
    lathe(body, [(0.001, 0.0), (0.06, 0.0), (0.06, 0.003), (0.001, 0.003)], c, M["PaperWhite"], segs=24, axis=Vector((-1, 0, 0)))
    lathe(body, [(0.001, 0.003), (0.042, 0.003), (0.042, 0.005), (0.001, 0.005)], c, M["Navy"], segs=24, axis=Vector((-1, 0, 0)))
    # Open book: two pages tilted up from the spine.
    for sgn in (-1, 1):
        oriented_box(body, Vector((c.x - 0.007, sgn * 0.017, c.z - 0.002)),
                     (Vector((0, math.cos(0.32), sgn * math.sin(0.32))), Vector((1, 0, 0)), Vector((0, -sgn * math.sin(0.32), math.cos(0.32)))),
                     (0.017, 0.0015, 0.013), M["PaperWhite"])
    box(body, (c.x - 0.007, 0.0, c.z - 0.017), (0.003, 0.006, 0.006), M["PaperWhite"])


def shimenawa():
    x = -HX - 0.09
    zc = Z_HEAD - 0.035
    a, b = -0.36, 0.36
    N = 24
    pts = []
    for i in range(N + 1):
        t = i / N
        y = a + (b - a) * t
        sag = 0.05 * math.sin(math.pi * t)
        thick = 1.0 + 0.6 * math.sin(math.pi * t)
        pts.append((Vector((x, y, zc - sag)), thick))
    for strand in range(2):
        prev = None
        for i, (p, th) in enumerate(pts):
            ang = i * 1.3 + strand * math.pi
            q = p + Vector((math.cos(ang), 0, math.sin(ang))) * 0.009 * th
            if prev is not None:
                seg_box(body, prev, q, 0.018 * th, 0.018 * th, M["Rope"])
            prev = q
    # Shide (zigzag paper) at three points.
    for t in (0.25, 0.5, 0.75):
        p, _ = pts[int(t * N)]
        z = p.z - 0.03
        for k in range(4):
            off = 0.012 if k % 2 else -0.012
            box(body, (x - 0.002, p.y + off, z - k * 0.028), (0.003, 0.026, 0.026), M["PaperWhite"])
    # Hanging tassels at the ends.
    for y in (a + 0.02, b - 0.02):
        seg_box(body, (x, y, zc - 0.005), (x, y, zc - 0.11), 0.01, 0.01, M["Rope"])


def chochin(x, y, z_top):
    t = Vector((x, y, z_top))
    seg_box(body, t, t - Vector((0, 0, 0.1)), 0.006, 0.006, M["Rafter"])
    c = t - Vector((0, 0, 0.1))
    lathe(body, [(0.001, -0.02), (0.05, -0.02), (0.046, 0.0), (0.001, 0.0)], c, M["DarkWood"], segs=14)
    h, r = 0.17, 0.078
    prof = []
    for i in range(11):
        a = i / 10
        rr = r * (0.62 + 0.38 * math.sin(math.pi * a)) + (0.003 if i % 2 else 0.0)
        prof.append((rr, -0.02 - h * a))
    lathe(glow, list(reversed(prof)), c, 0, segs=18, smooth=True)
    lathe(body, [(0.001, -0.042 - h), (0.05, -0.042 - h), (0.046, -0.02 - h), (0.001, -0.02 - h)], c, M["DarkWood"], segs=14)
    # Red band and a dark stripe painted onto the paper (proud bands on Body).
    for (zz, hh, mat) in [(-0.05, 0.012, M["Vermilion"]), (-0.02 - h + 0.03, 0.012, M["Vermilion"])]:
        z = c.z + zz
        rr = r * (0.62 + 0.38 * math.sin(math.pi * ((-zz - 0.02) / h))) + 0.004
        lathe(body, [(rr, -hh / 2), (rr, hh / 2)], Vector((c.x, c.y, z)), mat, segs=18)


def furin(x, y, z_top):
    t = Vector((x, y, z_top))
    seg_box(body, t, t - Vector((0, 0, 0.05)), 0.004, 0.004, M["Rafter"])
    lathe(gold, [(0.001, -0.095), (0.028, -0.095), (0.03, -0.088), (0.026, -0.065), (0.016, -0.052), (0.001, -0.05)], t, 0, segs=12)
    seg_box(body, t - Vector((0, 0, 0.09)), t - Vector((0, 0, 0.13)), 0.003, 0.003, M["Rafter"])
    box(body, (x, y, z_top - 0.18), (0.004, 0.035, 0.09), M["PaperWhite"], rot_z=0.3)


# --------------------------------------------------------------------------
# Upper tier and roofs
# --------------------------------------------------------------------------
UX, UY = 0.36, 0.32
UZ0, UZ1 = 1.3, 1.78


def upper_tier():
    box(body, (0, 0, (UZ0 + UZ1) / 2), (2 * UX - 0.02, 2 * UY - 0.02, UZ1 - UZ0), M["Plaster"])
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(body, (sx * UX, sy * UY, (UZ0 + UZ1) / 2), (0.055, 0.055, UZ1 - UZ0), M["DarkWood"])
            box(body, (sx * UX, sy * UY, UZ1 + 0.02), (0.08, 0.08, 0.03), M["DarkWoodAlt"], shrink_top=-0.12)
    for z, h in [(UZ0 + 0.09, 0.03), (UZ1 - 0.05, 0.04)]:
        box(body, (0, 0, z), (2 * UX + 0.025, 2 * UY + 0.025, h), M["DarkWood"])
    # Lattice windows (renji) front and back, smaller ones on the sides.
    for (n, d, c, w) in [
        (Vector((-1, 0, 0)), Vector((0, -1, 0)), Vector((-UX - 0.001, 0, 1.49)), 0.32),
        (Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((UX + 0.001, 0, 1.53)), 0.32),
        (Vector((0, -1, 0)), Vector((1, 0, 0)), Vector((0, -UY - 0.001, 1.53)), 0.36),
        (Vector((0, 1, 0)), Vector((-1, 0, 0)), Vector((0, UY + 0.001, 1.53)), 0.36),
    ]:
        renji_window(body, paper, c, n, d, w, 0.13, bars=7)
    # Henkaku plaque above the front window.
    x = -UX - 0.03
    oriented_box(body, Vector((x, 0, 1.655)), (Vector((0, 1, 0)), Vector((1, 0, 0)), UP), (0.17, 0.014, 0.05), M["DarkWood"])
    for (zz, hh) in [(1.655 + 0.05, 0.008), (1.655 - 0.05, 0.008)]:
        box(gold, (x - 0.002, 0, zz), (0.03, 0.35, hh), 0)
    for sy in (-1, 1):
        box(gold, (x - 0.002, sy * 0.172, 1.655), (0.03, 0.008, 0.108), 0)
    # Three raised "characters" (abstract brush marks).
    for k, yy in enumerate((-0.1, 0.0, 0.1)):
        box(gold, (x - 0.016, yy, 1.665), (0.004, 0.05, 0.008), 0)
        box(gold, (x - 0.016, yy + (0.008 if k % 2 else -0.008), 1.648), (0.004, 0.008, 0.05), 0)
        box(gold, (x - 0.016, yy, 1.635), (0.004, 0.04, 0.006), 0)
    for sy in (-1, 1):
        seg_box(body, (x, sy * 0.12, 1.705), (x + 0.05, sy * 0.06, 1.77), 0.004, 0.004, M["Rafter"])


def finial(z):
    box(body, (0, 0, z + 0.03), (0.13, 0.13, 0.06), M["RoofAlt"], shrink_top=0.25)          # roban
    lathe(gold, [(0.05, 0.0), (0.058, 0.02), (0.04, 0.045), (0.022, 0.055)], (0, 0, z + 0.06), 0, segs=16)  # fukubachi
    lathe(gold, [(0.02, 0.0), (0.045, 0.02), (0.05, 0.028), (0.02, 0.032)], (0, 0, z + 0.115), 0, segs=16)   # ukebana
    tube(gold, (0, 0, z + 0.14), (0, 0, z + 0.43), 0.012, 0, segs=10)
    for i in range(5):
        torus(gold, (0, 0, z + 0.17 + i * 0.045), (0, 0, 1), 0.05 - i * 0.005, 0.007, 0, seg=18, seg2=6)
    lathe(gold, [(0.001, 0.0), (0.03, 0.008), (0.045, 0.035), (0.04, 0.062), (0.022, 0.09), (0.008, 0.112), (0.001, 0.124)],
          (0, 0, z + 0.43), 0, segs=16)


def roofs():
    # Lower roof (ge-yane) wrapping the upper tier.
    rect_hip_roof(body, 0, 0, 0.98, 0.88, UX + 0.02, UY + 0.02, Z_HEAD + 0.1, UZ0 + 0.06, 0.075,
                  nv=10, concave=1.6, soffit=(HX + 0.02, HY + 0.02), soffit_z=Z_HEAD + 0.07)
    # Flashing where the lower roof meets the upper wall.
    box(body, (0, 0, UZ0 + 0.065), (2 * UX + 0.07, 2 * UY + 0.07, 0.03), M["RoofAlt"])
    # Upper pyramid roof (hogyo).
    z_apex = 2.12
    rect_hip_roof(body, 0, 0, 0.64, 0.58, 0.035, 0.035, UZ1 + 0.07, z_apex, 0.07,
                  nv=10, concave=1.9, soffit=(UX + 0.02, UY + 0.02), soffit_z=UZ1 + 0.045)
    finial(z_apex - 0.02)


# --------------------------------------------------------------------------
# Build
# --------------------------------------------------------------------------
platform()
engawa()
railing()
stairs()
lower_hall()
interior()
noren()
shimenawa()
for y in (-0.44, 0.44):
    chochin(-0.95, y, Z_HEAD + 0.06)
for y in (-0.8, 0.8):
    furin(-0.93, y, Z_HEAD + 0.08)
upper_tier()
roofs()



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
ob_paper = to_object(paper, "Paper", [PAPER_MAT])
EXPORT = ("Body", "Gold", "Glow", "Paper")

# Ground plane: occluder for the AO bake only (not exported).
ground_me = bpy.data.meshes.new("Ground")
bmg = bmesh.new()
bmesh.ops.create_grid(bmg, x_segments=1, y_segments=1, size=6.0)
bmg.to_mesh(ground_me)
bmg.free()
ground = bpy.data.objects.new("Ground", ground_me)
scene.collection.objects.link(ground)
ground.data.materials.append(make_mat("GroundMat", "#6a8838", 1.0))

bpy.context.view_layer.update()


def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


stats = {o.name: tris(o) for o in (ob_body, ob_gold, ob_glow, ob_paper)}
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
scene.world.light_settings.distance = 0.25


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


WOOD_VERT = {"DarkWood", "DarkWoodAlt", "Vermilion", "Rafter"}
WOOD_PLANK = {"Wood", "WoodLight"}
STONE = {"Stone", "StoneAlt", "StoneLight", "Mortar", "Paving", "PavingAlt"}
ROOF = {"Roof", "RoofAlt"}


def bake_color(nt, name, base):
    """Colour socket for the base-colour bake: base x mottling x streaks x ground grime x cavity dirt,
    worn (lighter) edges, wood grain, moss on low stone, lichen on roofs, water stains on plaster.
    Object space, so patterns run continuously across parts. Needs Cycles (AO and Bevel nodes)."""
    N = nt.nodes
    L = nt.links.new

    def node(t, **kw):
        n = N.new(t)
        for k, v in kw.items():
            setattr(n, k, v)
        return n

    def maprange(src, a, b, c, d, clamp=True):
        r = node("ShaderNodeMapRange", clamp=clamp)
        r.inputs[1].default_value, r.inputs[2].default_value = a, b
        r.inputs[3].default_value, r.inputs[4].default_value = c, d
        L(src, r.inputs[0])
        return r.outputs[0]

    def noise(vec, scale, detail=4.0, stretch=None):
        if stretch is not None:
            sc = node("ShaderNodeVectorMath", operation="MULTIPLY")
            sc.inputs[1].default_value = stretch
            L(vec, sc.inputs[0])
            vec = sc.outputs[0]
        n = node("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        L(vec, n.inputs["Vector"])
        return n.outputs["Fac"]

    def mul(a, b):
        m = node("ShaderNodeMath", operation="MULTIPLY")
        if isinstance(a, float):
            m.inputs[0].default_value = a
        else:
            L(a, m.inputs[0])
        L(b, m.inputs[1])
        return m.outputs[0]

    def vscale(col, f):
        v = node("ShaderNodeVectorMath", operation="MULTIPLY")
        L(col, v.inputs[0])
        L(f, v.inputs[1])
        return v.outputs[0]

    def mix_to(col, target_hex, fac):
        m = node("ShaderNodeMix", data_type="RGBA", blend_type="MIX")
        ins = {sk.identifier: sk for sk in m.inputs}
        L(fac, ins["Factor_Float"])
        L(col, ins["A_Color"])
        ins["B_Color"].default_value = (*srgb_to_lin(target_hex), 1)
        return next(o for o in m.outputs if o.identifier == "Result_Color")

    tc = node("ShaderNodeTexCoord")
    obj = tc.outputs["Object"]
    geo = node("ShaderNodeNewGeometry")
    rgb = node("ShaderNodeRGB")
    rgb.outputs[0].default_value = base
    col = rgb.outputs[0]

    # Broad variation.
    f = mul(maprange(noise(obj, 16.0, 6.0), 0.3, 0.7, 0.86, 1.07), maprange(noise(obj, 1.0, 2.0, (26.0, 26.0, 2.5)), 0.35, 0.75, 0.9, 1.03))
    sep = node("ShaderNodeSeparateXYZ")
    L(obj, sep.inputs[0])
    f = mul(f, maprange(sep.outputs["Z"], 0.0, 0.3, 0.74, 1.0))
    # Cavity dirt: short-range AO darkens creases and joints.
    ao = node("ShaderNodeAmbientOcclusion", samples=8, only_local=True)
    ao.inputs["Distance"].default_value = 0.035
    f = mul(f, maprange(ao.outputs["AO"], 0.35, 1.0, 0.62, 1.0))
    # Grain.
    if name in WOOD_VERT:
        f = mul(f, maprange(noise(obj, 1.0, 3.0, (90.0, 90.0, 3.0)), 0.3, 0.7, 0.86, 1.1))
    elif name in WOOD_PLANK:
        f = mul(f, maprange(noise(obj, 1.0, 3.0, (3.0, 90.0, 90.0)), 0.3, 0.7, 0.85, 1.1))
    col = vscale(col, f)

    # Worn edges: where the bevelled normal departs from the true normal.
    bev = node("ShaderNodeBevel", samples=8)
    bev.inputs["Radius"].default_value = 0.005
    dot = node("ShaderNodeVectorMath", operation="DOT_PRODUCT")
    L(bev.outputs["Normal"], dot.inputs[0])
    L(geo.outputs["True Normal"], dot.inputs[1])
    edge = maprange(dot.outputs["Value"], 0.995, 0.93, 0.0, 1.0)
    wear = 0.32 if (name in WOOD_VERT or name in WOOD_PLANK or name in STONE) else 0.16
    col = vscale(col, maprange(edge, 0.0, 1.0, 1.0, 1.0 + wear))

    gsep = node("ShaderNodeSeparateXYZ")
    L(geo.outputs["Normal"], gsep.inputs[0])
    if name in STONE:
        # Moss: patches, strongest near the ground and on top faces.
        patch = maprange(noise(obj, 5.0, 5.0), 0.52, 0.66, 0.0, 1.0)
        low = maprange(sep.outputs["Z"], 0.02, 0.2, 1.0, 0.35)
        col = mix_to(col, "#56663a", mul(0.7, mul(patch, low)))
    elif name in ROOF:
        # Kawara channels: stripes across the slope, chosen per roof side from the normal; dark
        # course lines every TILE_C in height. Painted so it reads under smooth shading.
        def wave(axis_out):
            m = node("ShaderNodeMath", operation="MULTIPLY")
            L(axis_out, m.inputs[0])
            m.inputs[1].default_value = TAU / TILE_P
            c = node("ShaderNodeMath", operation="COSINE")
            L(m.outputs[0], c.inputs[0])
            return c.outputs[0]
        cx_, cy_ = wave(sep.outputs["X"]), wave(sep.outputs["Y"])
        ax_ = node("ShaderNodeMath", operation="ABSOLUTE")
        L(gsep.outputs["X"], ax_.inputs[0])
        ay_ = node("ShaderNodeMath", operation="ABSOLUTE")
        L(gsep.outputs["Y"], ay_.inputs[0])
        dif = node("ShaderNodeMath", operation="SUBTRACT")
        L(ax_.outputs[0], dif.inputs[0])
        L(ay_.outputs[0], dif.inputs[1])
        w = maprange(dif.outputs[0], -0.06, 0.06, 0.0, 1.0)
        mixc = node("ShaderNodeMix", data_type="FLOAT")
        ins = {sk.identifier: sk for sk in mixc.inputs}
        L(w, ins["Factor_Float"])
        L(cx_, ins["A_Float"])
        L(cy_, ins["B_Float"])
        ch = next(o for o in mixc.outputs if o.identifier == "Result_Float")
        col = vscale(col, maprange(ch, -1.0, 1.0, 0.7, 1.08))
        zc = node("ShaderNodeMath", operation="MULTIPLY")
        L(sep.outputs["Z"], zc.inputs[0])
        zc.inputs[1].default_value = 1.0 / TILE_C
        fr = node("ShaderNodeMath", operation="FRACT")
        L(zc.outputs[0], fr.inputs[0])
        col = vscale(col, maprange(fr.outputs[0], 0.78, 0.97, 1.04, 0.66))
        # Lichen and dust on upward-facing tiles.
        patch = maprange(noise(obj, 9.0, 4.0), 0.58, 0.7, 0.0, 1.0)
        up = maprange(gsep.outputs["Z"], 0.4, 0.9, 0.0, 1.0)
        col = mix_to(col, "#7d8466", mul(0.28, mul(patch, up)))
    elif name == "Plaster":
        # Water stains running down from beams and windows.
        stain = maprange(noise(obj, 1.0, 3.0, (40.0, 40.0, 1.6)), 0.6, 0.72, 0.0, 1.0)
        col = mix_to(col, "#b5a78c", mul(0.55, stain))
    return col


def emission_swap(on):
    for m in BODY_MATS:
        nt = m.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        if on:
            em = nt.nodes.new("ShaderNodeEmission")
            em.name = "BAKE_EMIT"
            em.inputs["Strength"].default_value = 1.0
            nt.links.new(bake_color(nt, m.name, bsdf.inputs["Base Color"].default_value), em.inputs["Color"])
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
bake_into(img_bc, "EMIT", max(16, SAMPLES // 3))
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

out_img = bpy.data.images.new("arsip", RES, RES, alpha=False, float_buffer=False)
out_img.colorspace_settings.name = "sRGB"
out_img.pixels.foreach_set(rgba.ravel())
png_path = os.path.join(OUT, "arsip.png")
out_img.filepath_raw = png_path
out_img.file_format = "PNG"
out_img.save()
webp_path = os.path.join(OUT, "arsip.webp")
subprocess.run(["cwebp", "-q", "80", "-m", "6", png_path, "-o", webp_path], check=True, capture_output=True)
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
        "front34": ((-3.4, -2.6, 1.5), (0, 0, 0.95), 40),
        "eye": ((-2.7, -0.5, 0.42), (0, 0, 0.95), 24),
        "back34": ((3.0, 2.8, 1.7), (0, 0, 1.0), 40),
        "entry": ((-1.6, -0.15, 0.55), (0.4, 0.0, 0.55), 22),
        "detail": ((-1.55, -1.45, 0.62), (-0.8, -0.6, 0.55), 30),
        "roof": ((-1.5, -1.3, 1.75), (-0.6, -0.55, 1.25), 30),
    }
    for name, (loc, tgt, lens) in shots.items():
        cam.location = loc
        direction = Vector(tgt) - Vector(loc)
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = lens / 1.5
        scene.render.filepath = os.path.join(PREVIEW, f"arsip_{name}.png")
        bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(sun, do_unlink=True)
    bpy.data.objects.remove(cam, do_unlink=True)

# --------------------------------------------------------------------------
# Export
# --------------------------------------------------------------------------
bpy.data.objects.remove(ground, do_unlink=True)
for o in bpy.context.view_layer.objects:
    o.select_set(o.name in EXPORT)
glb_path = os.path.join(OUT, "arsip.glb")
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
