"""
Kit bersama stasiun Kepulauan Kereta Kenangan (stasiun_kota.py, stasiun_pulau.py):
palet, dinding kayu-plester (Wall), atap irimoya dan kanopi genteng kawara
berderet, perabot (bangku, tungku, jam, lentera, lonceng, papan nama, noren,
tong air, pot), penahan ujung rel.

Fungsi membaca FLOOR / KOSHI / TOP / WT dari modul ini saat dipanggil, jadi
skrip stasiun boleh mengubahnya (stasiun_kit.TOP = ...) sebelum merakit.
Impor setelah town_kit.clear_scene().
"""
import math
import os
import random

import bpy
from mathutils import Vector

from buildkit import *  # noqa: F401,F403
import buildkit as K
from prop_kit import *  # noqa: F401,F403

FONT_PATH = "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"
FONT = bpy.data.fonts.load(FONT_PATH) if os.path.exists(FONT_PATH) else None

K.PAL.update({
    "Plaster": ("#e4d8be", "plaster"), "PlasterOld": ("#d6c8a8", "plaster"),
    "Post": ("#3c2a1e", "wood_v"), "PostH": ("#3c2a1e", "wood_h"), "Board": ("#5a4030", "wood_v"),
    "BoardAlt": ("#4e3828", "wood_v"), "BoardNew": ("#94704a", "wood_v"), "BoardNewH": ("#94704a", "wood_h"),
    "BoardH": ("#5a4030", "wood_h"), "Lattice": ("#45301f", "wood_v"), "Floorboard": ("#6a5038", "wood_y"),
    "Doma": ("#8a7862", "stone"), "Gravel": ("#8c8578", "stone"), "Kerb": ("#7a7468", "stone"),
    "KerbLight": ("#979183", "stone"), "Tile0": ("#44484e", "roof"), "Tile1": ("#363a40", "roof"),
    "Tile2": ("#52555a", "roof"), "TileNew": ("#727880", "roof"), "RidgeTile": ("#383b40", "roof"),
    "Soffit": ("#4a3628", "wood_h"), "Ceiling": ("#7a5c42", "wood_h"), "SignWhite": ("#efe8da", "paint"),
    "SignDark": ("#2c2622", "paint"), "Ink": ("#2a2420", "plain"), "InkLight": ("#efe2c4", "plain"),
    "InkFaded": ("#8a7e6c", "plain"), "Noren": ("#2f4a68", "cloth"), "NorenMon": ("#efe6d6", "cloth"),
    "Paper": ("#f2e6cc", "cloth"), "LanternRed": ("#c4553c", "cloth"), "LanternCap": ("#2a2420", "plain"),
    "Iron": ("#2a2622", "steel"), "IronRust": ("#5a3a2a", "steel"), "Brass": ("#a8823e", "metal"),
    "Bronze": ("#6a5432", "metal"), "ClockFace": ("#f2ecdc", "plain"), "RedOxide": ("#7a2c22", "paint"),
    "BufferWhite": ("#e4ddd0", "paint"), "Rope": ("#a8936a", "cloth"), "Pot": ("#8e4a2a", "plain"),
    "Leaf": ("#4f7a34", "plain"), "LeafDark": ("#3a5a28", "plain"), "Soil": ("#4a3424", "plain"),
    "Tatami": ("#b8a878", "cloth"), "Desk": ("#5e4230", "wood_h"), "Water": ("#3a4a4c", "plain"),
})

SEG = 12
FLOOR = 0.18        # platform and waiting-room floor (layout.js kotaFloorY)
KOSHI = FLOOR + 0.36  # top of the board band
TOP = FLOOR + 1.05    # wall plate
WT = 0.05             # wall thickness


def V3(x, y, z):
    return Vector((x, y, z))


def box(c, size, m, bevel=0.0):
    return tbox(V3(*c), X, Y, Z, size, m, bevel)


def text_mesh(txt, c, ex, ey, ez, size, depth, m):
    """Raised letters in the (ex, ey) plane at c, extruded `depth` along ez."""
    cu = bpy.data.curves.new("T", "FONT")
    cu.body = txt
    if FONT:
        cu.font = FONT
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.size = 1.0
    flat = depth <= 0.0035
    cu.extrude = 0.0 if flat else 0.5
    if flat:
        cu.fill_mode = "FRONT"
    cu.resolution_u = 1
    ob = bpy.data.objects.new("T", cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    c, ex, ey, ez = Vector(c), Vector(ex), Vector(ey), Vector(ez)
    vs = [K.bm.verts.new(B(c + ex * (v.co.x * size) + ey * (v.co.y * size) + ez * ((0.5 if flat else v.co.z + 0.5) * depth)))
          for v in me.vertices]
    for p in me.polygons:
        try:
            f = K.bm.faces.new([vs[i] for i in p.vertices])
            f.material_index = M(m)
            if flat and f.normal.dot(R(ez)) < 0:
                f.normal_flip()
        except ValueError:
            pass
    ob.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.curves.remove(cu)


def cyl(c, axis, r, length, m, segs=SEG, cap=True, r1=None):
    prof = [(r, 0.0), (r if r1 is None else r1, length)]
    return tlathe(prof, c, axis, m, segs=segs, cap=cap)


# =========================================================== dinding
class Wall:
    """A straight wall from p0 along unit `u` (length L) with outward normal `n`; openings in (u, y)."""

    def __init__(s, p0, u, n, L):
        s.p0, s.u, s.n, s.L = V3(*p0), Vector(u), Vector(n), L
        s.open = []   # (u0, u1, y0, y1, kind)

    def P(s, a, y, d=0.0):
        return s.p0 + s.u * a + Y * y + s.n * d

    def door(s, uc, w, y1):
        s.open.append((uc - w / 2, uc + w / 2, FLOOR, y1, "door"))

    def window(s, uc, w, y0, y1):
        s.open.append((uc - w / 2, uc + w / 2, y0, y1, "window"))

    def rect(s, a0, a1, y0, y1, rng, outside=True):
        """Wall fill between a0..a1 and y0..y1, split into board band and plaster."""
        if a1 - a0 < 1e-4 or y1 - y0 < 1e-4:
            return
        ac = (a0 + a1) / 2
        if y0 < KOSHI:
            yb = min(y1, KOSHI)
            tbox(s.P(ac, (y0 + yb) / 2), s.u, Y, s.n, (a1 - a0, yb - y0, WT), "Board")
            # vertical battens outside (shitami boards), a few replaced with new wood
            if outside:
                a = a0 + 0.03
                while a < a1 - 0.02:
                    m = "BoardNew" if rng.random() < 0.12 else ("BoardAlt" if rng.random() < 0.4 else "Board")
                    tbox(s.P(a, (y0 + yb) / 2, WT / 2 + 0.004), s.u, Y, s.n, (0.05, yb - y0 - 0.01, 0.008), m)
                    a += 0.062
        if y1 > KOSHI:
            ya = max(y0, KOSHI)
            tbox(s.P(ac, (ya + y1) / 2), s.u, Y, s.n, (a1 - a0, y1 - ya, WT * 0.9),
                 "PlasterOld" if rng.random() < 0.3 else "Plaster")

    def build(s, rng, posts=True, outside=True, inner_only=False, door_sill=True):
        ops = sorted(s.open)
        a = 0.0
        cuts = []
        for (u0, u1, y0, y1, kind) in ops:
            s.rect(a, u0, FLOOR, TOP, rng, outside)
            s.rect(u0, u1, FLOOR, y0, rng, outside)
            s.rect(u0, u1, y1, TOP, rng, outside)
            a = u1
            cuts += [u0, u1]
        s.rect(a, s.L, FLOOR, TOP, rng, outside)
        # posts: ends, opening edges, and every ≤ 0.66 between
        if posts:
            us = {0.0, s.L} | set(cuts)
            xs = sorted(us)
            extra = []
            for i in range(len(xs) - 1):
                gap = xs[i + 1] - xs[i]
                inside_open = any(u0 <= xs[i] + 1e-6 and xs[i + 1] <= u1 + 1e-6 for (u0, u1, *_r) in ops)
                if gap > 0.66 and not inside_open:
                    k = math.ceil(gap / 0.66)
                    extra += [xs[i] + gap * j / k for j in range(1, k)]
            for a in sorted(set(xs) | set(extra)):
                tbox(s.P(a, (FLOOR + TOP) / 2), s.u, Y, s.n, (0.06, TOP - FLOOR, WT + 0.022), "Post", bevel=0.004)
            # sill, band rail at KOSHI (nageshi), wall plate. Walls along x run past the corners; walls
            # along z stop against them, so no two beam ends share a face.
            along_x = abs(s.u.x) > 0.5
            if door_sill:
                tbox(s.P(s.L / 2, FLOOR + 0.03), s.u, Y, s.n,
                     (s.L + 0.06 if along_x else s.L - WT - 0.03, 0.06, WT + 0.026), "PostH", bevel=0.004)
            else:
                # sill broken at the doors (a flush threshold board instead), so the doorway stays a step-free path
                ends = (-0.03, s.L + 0.03) if along_x else (WT / 2 + 0.015, s.L - WT / 2 - 0.015)
                doors = [(u0, u1) for (u0, u1, y0, y1, k) in ops if k == "door"]
                a0 = ends[0]
                for (u0, u1) in sorted(doors) + [(ends[1], ends[1])]:
                    if u0 - a0 > 0.01:
                        tbox(s.P((a0 + u0) / 2, FLOOR + 0.03), s.u, Y, s.n, (u0 - a0, 0.06, WT + 0.026), "PostH",
                             bevel=0.004)
                    if u1 > u0:
                        tbox(s.P((u0 + u1) / 2, FLOOR + 0.004), s.u, Y, s.n, (u1 - u0, 0.008, WT + 0.026), "PostH")
                    a0 = u1
            tbox(s.P(s.L / 2, TOP - 0.035), s.u, Y, s.n,
                 (s.L + 0.08 if along_x else s.L - WT - 0.034, 0.07, WT + 0.03), "PostH", bevel=0.004)
            for (a0, a1) in segs_without(s.L, [(u0, u1) for (u0, u1, y0, y1, k) in ops if k == "door"]):
                tbox(s.P((a0 + a1) / 2, KOSHI), s.u, Y, s.n, (a1 - a0, 0.03, WT + 0.018), "PostH")
        # openings: frames, lattice, lintels
        for (u0, u1, y0, y1, kind) in ops:
            uc, w = (u0 + u1) / 2, u1 - u0
            tbox(s.P(uc, y1 + 0.02), s.u, Y, s.n, (w + 0.02, 0.04, WT + 0.016), "PostH", bevel=0.003)
            if kind == "window":
                tbox(s.P(uc, y0 - 0.015), s.u, Y, s.n, (w + 0.04, 0.03, WT + 0.03), "PostH", bevel=0.003)
                nb = max(3, round(w / 0.042))
                for i in range(nb):
                    a = u0 + w * (i + 0.5) / nb
                    tbox(s.P(a, (y0 + y1) / 2, 0.012), s.u, Y, s.n, (0.012, y1 - y0, 0.014), "Lattice")
                tbox(s.P(uc, (y0 + y1) / 2 + (y1 - y0) * 0.18, 0.012), s.u, Y, s.n, (w, 0.012, 0.016), "Lattice")


def segs_without(L, cuts):
    out, a = [], 0.0
    for (u0, u1) in sorted(cuts):
        if u0 > a:
            out.append((a, u0))
        a = max(a, u1)
    if a < L:
        out.append((a, L))
    return out


def sliding_door(fr_c, u, n, w, h, rng, glazed=True):
    """One wooden sliding door leaf (garari-do) with a lattice upper half, centre bottom at fr_c."""
    c = V3(*fr_c)
    for du in (-w / 2 + 0.018, w / 2 - 0.018):
        tbox(c + u * du + Y * (h / 2), u, Y, n, (0.036, h, 0.03), "Post", bevel=0.003)
    for y in (0.02, h * 0.42, h - 0.02):
        tbox(c + Y * y, u, Y, n, (w, 0.036, 0.03), "PostH", bevel=0.003)
    tbox(c + Y * (h * 0.21), u, Y, n, (w - 0.04, h * 0.4, 0.016), "BoardNew" if rng.random() < 0.5 else "Board")
    if glazed:
        tbox(c + Y * (h * 0.71), u, Y, n, (w - 0.04, h * 0.56, 0.006), "Paper")
        for k in range(1, 4):
            tbox(c + u * (-w / 2 + w * k / 4) + Y * (h * 0.71) + n * 0.006, u, Y, n, (0.01, h * 0.56, 0.012),
                 "Lattice")
        for k in range(1, 4):
            tbox(c + Y * (h * 0.42 + h * 0.58 * k / 4) + n * 0.006, u, Y, n, (w - 0.04, 0.01, 0.012), "Lattice")


# =========================================================== atap irimoya
def tile_courses(lat_fn, h_fn, d0s, xr_fn, up_hint, out_hint, rng_seed, step, lip=0.011, new_fn=None, tones=None,
                 new_m="TileNew"):
    """Courses of kawara tiles. d0s: course edges (eave → top) in slope depth d; xr_fn(d) → (lo, hi) range of
    the lateral coordinate at depth d; lat_fn(lat, d, lift) → point. Each course is a strip whose lower
    edge is lifted by `lip` (the butt of the tile sitting on the course below), plus the butt face."""
    tones = tones or ["Tile0", "Tile0", "Tile1", "Tile2", "Tile0"]
    for k in range(len(d0s) - 1):
        da, db = d0s[k], d0s[k + 1]
        la, ha = xr_fn(da)
        lb, hb = xr_fn(db)
        lo, hi = max(la, lb), min(ha, hb)
        if hi - lo < 1e-4 and (ha - la) < 1e-4:
            continue
        i0, i1 = math.ceil((lo + 1e-4) / step), math.floor((hi - 1e-4) / step)
        inner = [i * step for i in range(i0, i1 + 1)]
        row_a = [la] + inner + [ha]
        row_b = [lb] + inner + [hb]
        A_ = [K.bm.verts.new(B(lat_fn(u, da, lip))) for u in row_a]
        Bv = [K.bm.verts.new(B(lat_fn(u, db, 0.0))) for u in row_b]
        A0 = [K.bm.verts.new(B(lat_fn(u, da, 0.0))) for u in row_a]
        for i in range(len(row_a) - 1):
            um = (row_a[i] + row_a[i + 1]) / 2
            r = random.Random(rng_seed * 100003 + k * 1009 + round(um / (step * 3)))
            m = new_m if new_fn and new_fn(um, (da + db) / 2) else r.choice(tones)
            f = face(K.bm, [A_[i], A_[i + 1], Bv[i + 1], Bv[i]], M(m), True)
            if f.normal.dot(R(up_hint)) < 0:
                f.normal_flip()
            g = face(K.bm, [A0[i], A0[i + 1], A_[i + 1], A_[i]], M(m), False)
            if g.normal.dot(R(out_hint)) < 0:
                g.normal_flip()


def irimoya(hw, hd, y_e, y_r, eave, tg, rng, curl=0.05, tile_w=0.12, tile_h=0.012, nc=14, patch=None, tones=None,
            ridge="RidgeTile", gable="Board", seg=3, ridge_piece=0.07):
    """Hip-and-gable roof over x ±hw, z ±hd: long slopes (±z) to the ridge, short hip slopes (±x) up to the
    gable foot at fraction tg of the run, a set-back board gable above. Tiles laid in courses (see
    tile_courses). patch: (x0, x1, z-sign) area re-tiled with lighter new tiles."""
    A, Bz = hw + eave, hd + eave
    rise = y_r - y_e
    Rg = A - tg * Bz
    zg = Bz * (1 - tg)
    eg = A - Rg                     # run of the short slope up to the gable foot

    def f(t):
        return max(0.0, min(1.0, t)) ** 1.35

    def wave(u, t):
        return tile_h * (0.5 - 0.5 * math.cos(math.tau * u / tile_w)) * (1 - 0.3 * t)

    def y_long(x, d):
        t = d / Bz
        return y_e + rise * f(t) + curl * (abs(x) / A) ** 4 * (1 - min(1, t)) ** 2

    def y_short(z, e):
        t = e / Bz
        return y_e + rise * f(t) + curl * (abs(z) / Bz) ** 4 * (1 - min(1, t)) ** 2

    step = tile_w / seg
    dl = [Bz * k / nc for k in range(nc + 1)]
    ns = max(2, round(eg / (Bz / nc)))
    ds = [eg * k / ns for k in range(ns + 1)]

    def xr_long(d):
        w = max(Rg, A - d)
        return -w, w

    for sz in (-1, 1):
        def lat(x, d, lift, sz=sz):
            return V3(x, y_long(x, d) + wave(x, d / Bz) + lift, sz * (Bz - d))

        def is_new(x, d, sz=sz):
            return bool(patch) and patch[0] <= x <= patch[1] and sz * patch[2] > 0 and d > Bz * 0.15 and d < Bz * 0.7

        tile_courses(lat, None, dl, xr_long, V3(0, 1, 0), V3(0, 0, sz), 11 + sz, step, new_fn=is_new, tones=tones)
        # fascia + soffit along the eave
        xs = [-A + 2 * A * i / 60 for i in range(61)]
        top = [V3(x, y_long(x, 0) - 0.002, sz * Bz) for x in xs]
        lo = [p - V3(0, 0.03, 0) for p in top]
        for i in range(60):
            poly([top[i], top[i + 1], lo[i + 1], lo[i]], "Soffit", V3(0, 0, sz))
            wa = V3(max(-hw, min(hw, lo[i].x)), TOP, sz * hd)
            wb = V3(max(-hw, min(hw, lo[i + 1].x)), TOP, sz * hd)
            poly([lo[i], lo[i + 1], wb, wa], "Soffit", V3(0, -1, 0))

    for sx in (-1, 1):
        def lat_s(z, e, lift, sx=sx):
            return V3(sx * (A - e), y_short(z, e) + wave(z, e / Bz) + lift, z)

        def zr(e):
            w = Bz - e
            return -w, w

        tile_courses(lat_s, None, ds, zr, V3(0, 1, 0), V3(sx, 0, 0), 21 + sx, step, tones=tones)
        zs = [-Bz + 2 * Bz * i / 40 for i in range(41)]
        top = [V3(sx * A, y_short(z, 0) - 0.002, z) for z in zs]
        lo = [p - V3(0, 0.03, 0) for p in top]
        for i in range(40):
            poly([top[i], top[i + 1], lo[i + 1], lo[i]], "Soffit", V3(sx, 0, 0))
            wa = V3(sx * hw, TOP, max(-hd, min(hd, lo[i].z)))
            wb = V3(sx * hw, TOP, max(-hd, min(hd, lo[i + 1].z)))
            poly([lo[i], lo[i + 1], wb, wa], "Soffit", V3(0, -1, 0))
        # gable (tsuma): vertical board face, set back, vertical lattice ribs, bargeboards, gegyo
        xg = sx * (Rg - 0.015)
        yg = y_short(0, eg)
        nzg = 12
        top = [V3(xg, y_long(Rg, Bz - abs(-zg + 2 * zg * i / nzg)), -zg + 2 * zg * i / nzg) for i in range(nzg + 1)]
        base = [V3(xg, yg - 0.01, -zg), V3(xg, yg - 0.01, zg)]
        poly([base[0], base[1]] + top[::-1], gable, V3(sx, 0, 0))
        for i in range(1, nzg):
            hh = top[i].y - base[0].y
            if hh > 0.04:
                tbox(V3(xg + sx * 0.006, base[0].y + hh / 2, top[i].z), Z, Y, X * sx, (0.012, hh, 0.012), "Lattice")
        for side in (-1, 1):
            pts = [V3(sx * (Rg + 0.012), y_long(Rg, Bz - zg * (1 - i / 8)) + 0.02, side * zg * (1 - i / 8))
                   for i in range(9)]
            for a, b in zip(pts[:-1], pts[1:]):
                beam(a, b, 0.07, 0.022, "PostH", up=X)
        yp = y_long(Rg, Bz)
        tbox(V3(sx * (Rg + 0.025), yp - 0.06, 0), Z, Y, X * sx, (0.12, 0.1, 0.02), "PostH", bevel=0.004)
        tlathe([(0.001, 0.0), (0.03, 0.0), (0.03, 0.012), (0.001, 0.012)], V3(sx * (Rg + 0.036), yp - 0.06, 0),
               X * sx, "Brass", segs=10, cap=True)
        tbox(V3(sx * (Rg + 0.03), yg + 0.014, 0), X, Y, Z, (0.07, 0.03, 2 * zg), ridge)
        # hips: gable-foot corners down to the eave corners
        for sz in (-1, 1):
            pts = []
            for k in range(7):
                t = k / 6
                e = eg * (1 - t)
                pts.append(V3(sx * (A - e), y_short(sz * (Bz - e), e) + 0.02, sz * (Bz - e)))
            for p, q in zip(pts[:-1], pts[1:]):
                ridge_roll(p, q, 0.022, [ridge], rng, piece=ridge_piece)
            tlathe([(0.001, 0.0), (0.03, 0.0), (0.024, 0.04), (0.001, 0.05)], pts[-1], Y, ridge, segs=8)
    # main ridge: stacked noshi tiles, round cap, onigawara at both ends
    L = Rg + 0.04
    for k, (hgt, wid) in enumerate(((0.025, 0.1), (0.025, 0.082), (0.022, 0.066))):
        box((0, y_r + 0.012 + k * 0.024, 0), (2 * L - k * 0.02, hgt, wid), ridge, bevel=0.004)
    ridge_roll(V3(-L, y_r + 0.083, 0), V3(L, y_r + 0.083, 0), 0.03, [ridge], rng, piece=ridge_piece + 0.01)
    for sx in (-1, 1):
        box((sx * (L + 0.02), y_r + 0.07, 0), (0.05, 0.16, 0.13), ridge, bevel=0.012)
        tlathe([(0.001, 0.0), (0.035, 0.0), (0.035, 0.012), (0.001, 0.012)], V3(sx * (L + 0.045), y_r + 0.08, 0),
               X * sx, ridge, segs=10, cap=True)
    return Rg, zg


def canopy(x0, x1, z0, z1, y0, y1, rng, tile_w=0.12, tile_h=0.011, nc=10, patch_x=(-1.6, -0.9), seed=41, tones=None, seg=3):
    """Lean-to tiled canopy from the wall (z0, y0) down to its eave (z1, y1), tiles in courses."""
    run = z1 - z0

    def lat(x, d, lift):
        t = 1 - d / run                       # 0 at the wall, 1 at the eave
        y = y0 + (y1 - y0) * (t ** 1.2)
        return V3(x, y + tile_h * (0.5 - 0.5 * math.cos(math.tau * x / tile_w)) + lift, z1 - d)

    ds = [run * k / nc for k in range(nc + 1)]
    tile_courses(lat, None, ds, lambda d: (x0, x1), V3(0, 1, 0), V3(0, 0, 1), seed, tile_w / seg,
                 new_fn=(lambda x, d: patch_x[0] < x < patch_x[1] and d > run * 0.3) if patch_x else None, tones=tones)
    # fascia, end boards, underside boards
    top = [V3(x0 + (x1 - x0) * i / 40, y1 - 0.002, z1) for i in range(41)]
    lo = [p - V3(0, 0.03, 0) for p in top]
    for i in range(40):
        poly([top[i], top[i + 1], lo[i + 1], lo[i]], "Soffit", V3(0, 0, 1))
    for sx, x in ((-1, x0), (1, x1)):
        poly([V3(x, y0, z0), V3(x, y1, z1), V3(x, y1 - 0.03, z1), V3(x, y0 - 0.03, z0)], "Soffit", V3(sx, 0, 0))
    poly([V3(x0, y0 - 0.03, z0), V3(x1, y0 - 0.03, z0), V3(x1, y1 - 0.03, z1), V3(x0, y1 - 0.03, z1)],
         "Soffit", V3(0, -1, 0))
    x = x0 + 0.06
    while x < x1 - 0.03:
        beam(V3(x, y0 - 0.045, z0), V3(x, y1 - 0.045, z1 - 0.02), 0.024, 0.03, "PostH")
        x += 0.18
    box(((x0 + x1) / 2, y0 - 0.06, z0 + 0.02), (x1 - x0, 0.05, 0.05), "PostH", bevel=0.004)


# =========================================================== perabot & detail
def bench(x0, x1, zc, face_dir, rng, back=True):
    """Long wooden bench, seat 0.17 above the floor; face_dir = ±1: the way a sitter looks (z)."""
    L = x1 - x0
    xc = (x0 + x1) / 2
    ys = FLOOR + 0.17
    for k in range(3):
        m = "BoardNewH" if rng.random() < 0.3 else "BoardH"
        box((xc, ys - 0.012, zc + (k - 1) * 0.037), (L, 0.022, 0.034), m, bevel=0.003)
    for x in (x0 + 0.06, xc, x1 - 0.06):
        box((x, FLOOR + 0.075, zc), (0.035, 0.15, 0.1), "Post", bevel=0.003)
    box((xc, FLOOR + 0.05, zc), (L - 0.1, 0.025, 0.02), "PostH")
    if back:
        zb = zc - face_dir * 0.06
        for x in (x0 + 0.06, xc, x1 - 0.06):
            box((x, ys + 0.12, zb), (0.03, 0.26, 0.025), "Post", bevel=0.003)
        for y in (ys + 0.1, ys + 0.21):
            box((xc, y, zb), (L, 0.05, 0.016), "BoardH", bevel=0.003)


def daruma_stove(c, rng):
    """Round cast-iron stove with a flue pipe to the ceiling and a kettle on top."""
    x, y, z = c
    for k in range(3):
        a = k * math.tau / 3
        beam(V3(x + math.cos(a) * 0.05, y, z + math.sin(a) * 0.05),
             V3(x + math.cos(a) * 0.04, y + 0.05, z + math.sin(a) * 0.04), 0.012, 0.012, "Iron")
    tlathe([(0.001, 0.05), (0.055, 0.05), (0.07, 0.08), (0.078, 0.14), (0.072, 0.2), (0.06, 0.24), (0.045, 0.26),
            (0.001, 0.26)], V3(x, y, z), Y, "Iron", segs=16, smooth=True)
    tbox(V3(x, y + 0.13, z + 0.074), X, Y, Z, (0.05, 0.035, 0.01), "IronRust")   # fire door
    cyl(V3(x, y + 0.26, z), Y, 0.018, TOP - y - 0.26 + 0.25, "Iron", segs=8)    # flue through the ceiling
    tlathe([(0.001, 0.0), (0.04, 0.0), (0.045, 0.03), (0.03, 0.05), (0.001, 0.055)],
           V3(x + 0.055, y + 0.26, z), Y, "Bronze", segs=10)
    polytube([V3(x + 0.03, y + 0.31, z), V3(x + 0.055, y + 0.335, z), V3(x + 0.08, y + 0.31, z)], 0.003, "Iron")
    # stone mat round the stove
    tlathe([(0.001, 0.0), (0.13, 0.0), (0.13, 0.012), (0.001, 0.012)], V3(x, FLOOR, z), Y, "Kerb", segs=14)


def wall_clock(c, n, u, rng, pendulum=True):
    """Pendulum clock (hashira-dokei) hanging on a wall: back plane at c, facing n."""
    c, n, u = V3(*c), Vector(n), Vector(u)
    if pendulum:
        tbox(c + n * 0.02 + Y * -0.085, u, Y, n, (0.13, 0.3, 0.04), "Desk", bevel=0.006)
    else:
        tbox(c + n * 0.02, u, Y, n, (0.13, 0.13, 0.04), "Desk", bevel=0.006)
    disc_c = c + n * 0.042
    tlathe([(0.001, 0.0), (0.05, 0.0), (0.05, 0.004), (0.001, 0.004)], disc_c, n, "ClockFace", segs=20)
    tlathe([(0.05, 0.0), (0.058, 0.0), (0.058, 0.01), (0.05, 0.01)], disc_c, n, "Brass", segs=20, smooth=False)
    # hands at ten to five (when the train comes)
    for ang, ln in ((math.radians(-145), 0.028), (math.radians(60), 0.042)):
        d = u * math.sin(ang) + Y * math.cos(ang)
        beam(disc_c + n * 0.006, disc_c + n * 0.006 + d * ln, 0.004, 0.003, "Ink", up=n)
    if pendulum:
        tbox(c + n * 0.041 + Y * -0.16, u, Y, n, (0.08, 0.1, 0.004), "Paper")
        cyl(c + n * 0.045 + Y * -0.12, -Y, 0.0025, 0.07, "Brass", segs=4)
        tlathe([(0.001, 0.0), (0.018, 0.0), (0.018, 0.004), (0.001, 0.004)], c + n * 0.045 + Y * -0.195, n,
               "Brass", segs=12)


def chochin(c, rng, h=0.12, r=0.05, m="LanternRed", ribs=7, segs=14):
    """Paper lantern hanging below c (top of its cord)."""
    x, y, z = c
    cyl(V3(x, y - 0.03, z), Y, 0.002, 0.03, "Rope", segs=4)
    yt = y - 0.03
    tlathe([(0.025, 0.0), (0.03, 0.0), (0.03, 0.015), (0.025, 0.015)], V3(x, yt - 0.015, z), Y, "LanternCap", segs=12)
    prof = []
    for k in range(9):
        t = k / 8
        prof.append((0.022 + (r - 0.022) * math.sin(math.pi * t) ** 0.8, -t * h))
    tlathe(prof, V3(x, yt - 0.012, z), Y, m, segs=segs)
    for k in range(1, ribs + 1):
        t = k / (ribs + 1)
        rr = 0.022 + (r - 0.022) * math.sin(math.pi * t) ** 0.8 + 0.0045   # ribs stay over the glow shell
        tlathe([(rr, -0.002), (rr + 0.002, 0.0), (rr, 0.002)], V3(x, yt - 0.012 - t * h, z), Y, "LanternCap",
               segs=segs, smooth=False)
    tlathe([(0.025, 0.0), (0.03, 0.0), (0.03, 0.015), (0.025, 0.015)], V3(x, yt - 0.012 - h - 0.012, z), Y,
           "LanternCap", segs=12)


def bell(c, rng):
    """Small bronze platform bell hanging from a bracket (c = bracket tip)."""
    x, y, z = c
    cyl(V3(x, y - 0.03, z), Y, 0.003, 0.03, "Iron", segs=4)
    tlathe([(0.001, 0.0), (0.012, 0.0), (0.03, -0.02), (0.036, -0.06), (0.044, -0.085), (0.04, -0.09),
            (0.001, -0.09)], V3(x, y - 0.03, z), Y, "Bronze", segs=14)
    polytube([V3(x, y - 0.1, z), V3(x + 0.005, y - 0.15, z + 0.005)], 0.003, "Rope")


def sign_board(c, w, h, facing, lines, rng, dark=False, posts=None):
    """Name board: lines = [(text, size, dy, dx)] centred at c, facing ±z (facing = 1 → +z)."""
    c = V3(*c)
    n = Z * facing
    ex = X * facing
    tbox(c, X, Y, Z, (w + 0.03, h + 0.03, 0.022), "PostH", bevel=0.004)
    tbox(c + n * 0.012, X, Y, Z, (w, h, 0.004), "SignDark" if dark else "SignWhite")
    for (txt, size, dy, dx) in lines:
        text_mesh(txt, c + n * 0.014 + Y * dy + ex * dx, ex, Y, n, size, 0.003, "InkLight" if dark else "Ink")
    if posts:
        for px in (-posts, posts):
            box((c.x + px, (c.y - h / 2) / 2 + 0.01, c.z), (0.035, c.y - h / 2 + 0.02, 0.035), "Post", bevel=0.004)


def noren(c, w, h, rng, m="Noren"):
    """Three indigo noren panels on a rod (c = rod centre), with a white circle mon on the middle one."""
    x, y, z = c
    cyl(V3(x - w / 2 - 0.02, y, z), X, 0.007, w + 0.04, "Post", segs=6)
    pw = w / 3
    for k in range(3):
        xc = x - w / 2 + pw * (k + 0.5)
        tbox(V3(xc, y - h / 2 - 0.005, z), X, Y, Z, (pw - 0.008, h, 0.006), m)
        if k == 1:
            tlathe([(0.001, 0.0), (0.035, 0.0), (0.035, 0.002), (0.001, 0.002)], V3(xc, y - h * 0.5, z - 0.004),
                   -Z, "NorenMon", segs=16)
            tlathe([(0.001, 0.0), (0.035, 0.0), (0.035, 0.002), (0.001, 0.002)], V3(xc, y - h * 0.5, z + 0.004),
                   Z, "NorenMon", segs=16)


def water_barrel(c, rng):
    x, y, z = c
    tlathe([(0.001, 0.0), (0.075, 0.0), (0.085, 0.09), (0.08, 0.17), (0.001, 0.17)], V3(x, y, z), Y, "Board",
           segs=14)
    for hh in (0.03, 0.14):
        tlathe([(0.08 + 0.004, -0.008), (0.086, 0.0), (0.084, 0.008)], V3(x, y + hh, z), Y, "Rope", segs=14,
               smooth=False)
    tlathe([(0.001, 0.0), (0.074, 0.0), (0.074, 0.002), (0.001, 0.002)], V3(x, y + 0.155, z), Y, "Water", segs=14)
    # stacked buckets in a pyramid on top of a lid board
    for i, (dx, dy) in enumerate(((-0.04, 0.0), (0.04, 0.0), (0.0, 0.055))):
        tlathe([(0.001, 0.0), (0.024, 0.0), (0.032, 0.05), (0.001, 0.05)], V3(x + dx, y + 0.175 + dy, z), Y,
               "RedOxide", segs=10)
    box((x, y + 0.172, z), (0.15, 0.008, 0.06), "BoardH")


def potted_plant(c, rng, s=1.0):
    x, y, z = c
    tlathe([(0.001, 0.0), (0.035 * s, 0.0), (0.05 * s, 0.07 * s), (0.053 * s, 0.075 * s), (0.001, 0.075 * s)],
           V3(x, y, z), Y, "Pot", segs=10)
    for k in range(5):
        a = rng.uniform(0, math.tau)
        rr = rng.uniform(0.0, 0.03) * s
        ball((x + math.cos(a) * rr, y + 0.1 * s + rng.uniform(0, 0.05) * s, z + math.sin(a) * rr),
             0.035 * s, rng.choice(["Leaf", "LeafDark"]), sub=1, rng=rng, rough=0.25)


def buffer_stop(x, rng, d=1):
    """Rail-end buffer: bent rails rising to a timber beam painted in red and white bands. d = +1: the rail
    comes from +x (end at -x, Kota); d = -1: the rail comes from -x (terminal)."""
    zc = 1.15
    for sz in (-0.21, 0.21):
        polytube([V3(x + d * 0.35, 0.085, zc + sz), V3(x + d * 0.12, 0.09, zc + sz), V3(x + d * 0.02, 0.2, zc + sz),
                  V3(x, 0.27, zc + sz)], 0.012, "IronRust", segs=5)
        polytube([V3(x - d * 0.18, 0.0, zc + sz), V3(x - d * 0.02, 0.26, zc + sz)], 0.011, "IronRust", segs=5)
    for k in range(5):
        zz = zc - 0.3 + 0.12 * (k + 0.5)
        box((x, 0.27, zz), (0.07, 0.07, 0.116), "RedOxide" if k % 2 == 0 else "BufferWhite", bevel=0.006)
    box((x - d * 0.12, 0.025, zc), (0.5, 0.05, 0.12), "Board")


def shift_z(fn, dz, *a, **kw):
    """Build fn(*a, **kw) moved by dz along z (the roof helper is centred on z = 0)."""
    K.OFF[1] += dz
    try:
        return fn(*a, **kw)
    finally:
        K.OFF[1] -= dz
