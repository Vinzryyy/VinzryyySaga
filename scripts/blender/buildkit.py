"""
Alat bangun bersama untuk model kota ArmeniacaTown yang dimodel di Blender
(rumah.py, panggung.py): satu bmesh, palet material bernama (dibuat saat
dipakai), koordinat three.js (y atas, depan +z) yang dipetakan ke Blender
(x, -z, y), kotak/bingkai lokal, lathe, gumpal daun, atap genteng satu per
satu (datar dan Spanyol), bubungan, atap pelana dan perisai, fondasi batu
kali, rangka kayu, bata, jendela, pintu, lentera, cerobong, lendutan.

Dipakai dengan `from buildkit import *`; skrip pemanggil menambah warnanya
sendiri ke PAL dan memakai OFF[0] / OFF[1] untuk menggeser model di sepanjang x / z.
"""
import math

import bmesh
from mathutils import Matrix, Vector

from town_kit import TAU, face, lathe, make_mat, oriented_box  # noqa: F401

# --------------------------------------------------------------------------
# Materials (palette from kit/houseKit.js C); callers add their own entries
# --------------------------------------------------------------------------
PAL = {
    "Plaster0": ("#e8d2a8", "plaster"), "Plaster1": ("#f0e0c0", "plaster"), "Whitewash": ("#f3ebdc", "plaster"),
    "Mortar": ("#b9a88e", "plaster"), "MortarDark": ("#5e5243", "stone"), "Ochre": ("#c9935a", "plaster"),
    "Cornice": ("#e6dccb", "plaster"), "CorniceDark": ("#d8ccb6", "plaster"),
    "Oak": ("#3a2010", "wood_v"), "WoodMid": ("#5a3820", "wood_h"), "Trim": ("#7a4828", "wood_h"),
    "Door0": ("#4a2c14", "wood_v"), "Door1": ("#5a3a22", "wood_v"), "Door3": ("#6a3c22", "wood_v"),
    "Sage": ("#6f7f5a", "wood_v"), "ShutBrown": ("#5a3820", "wood_v"),
    "Stone": ("#8a7558", "stone"), "StoneLight": ("#a9987b", "stone"), "StoneDark": ("#6b5a44", "stone"),
    "BrickA": ("#a8543c", "stone"), "BrickB": ("#8a4030", "stone"), "BrickBurnt": ("#6a3024", "stone"),
    "Iron": ("#2a2420", "plain"), "Brass": ("#d4a050", "plain"), "Zinc": ("#80827c", "plain"),
    "LampGlass": ("#e9d2a0", "plain"),
    "Soil": ("#4a3424", "plain"), "Leaf": ("#4f7a34", "plain"), "LeafLight": ("#79a24a", "plain"),
    "LeafDark": ("#3a5a28", "plain"), "Clay": ("#b4643c", "plain"), "ClayDark": ("#8e4a2a", "plain"),
    "FlRed": ("#e8483c", "plain"), "FlYellow": ("#f3c33c", "plain"), "FlOrange": ("#f07a3a", "plain"),
    "FlPink": ("#f2a9c0", "plain"), "FlWhite": ("#f6f0f4", "plain"), "FlViolet": ("#c58ad8", "plain"),
    "FlMagenta": ("#c8307a", "plain"), "Log": ("#6a4a30", "wood_h"), "LogEnd": ("#b89670", "plain"),
}

FLOWERS_WARM = ["FlRed", "FlYellow", "FlOrange", "FlRed"]
FLOWERS_SOFT = ["FlPink", "FlWhite", "FlViolet", "FlPink"]

MATS, MIDX, KINDS = [], {}, {}


def M(name):
    if name not in MIDX:
        hexc, kind = PAL[name]
        MIDX[name] = len(MATS)
        MATS.append(make_mat(name, hexc, 0.86))
        KINDS[name] = kind
    return MIDX[name]


# --------------------------------------------------------------------------
# Geometry helpers, all in three.js coordinates (y up, front +z)
# --------------------------------------------------------------------------
bm = bmesh.new()
HOUSE = bm.faces.layers.int.new("house")
OFF = [0.0, 0.0]          # model shift along three.js x and z


def V(x, y, z):
    return Vector((x, y, z))


X, Y, Z = V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)


def B(p):
    return Vector((p[0] + OFF[0], -(p[2] + OFF[1]), p[1]))


def R(v):
    return Vector((v[0], -v[2], v[1]))


def poly(pts, m, want=None, smooth=False):
    vs = [bm.verts.new(B(p)) for p in pts]
    f = face(bm, vs, M(m), smooth)
    if want is not None and f.normal.dot(R(want)) < 0:
        f.normal_flip()
    return f


def grid(row_a, row_b, m, want, smooth=True):
    """Quad strip between two point rows sharing vertices (curved tiles shade smoothly). The middle face
    is checked against `want` and the whole strip flipped if needed."""
    va = [bm.verts.new(B(p)) for p in row_a]
    vb = [bm.verts.new(B(p)) for p in row_b]
    fs = [face(bm, [va[j], vb[j], vb[j + 1], va[j + 1]], M(m), smooth) for j in range(len(va) - 1)]
    mid = fs[len(fs) // 2]
    if mid.normal.dot(R(want)) < 0:
        for f in fs:
            f.normal_flip()
    return va, vb


def tbox(c, ax, ay, az, size, m, bevel=0.0, front=False):
    """Oriented box. front=True: bevel only the edges of the +az face and drop the -az face (for parts
    lying against a wall or core, where the back is never seen)."""
    ax, ay, az = ax.normalized(), ay.normalized(), az.normalized()
    faces = oriented_box(bm, B(c), (R(ax), R(ay), R(az)), (size[0] / 2, size[1] / 2, size[2] / 2), M(m))
    if front:
        rz = R(az)
        faces.sort(key=lambda f: f.normal.dot(rz))
        back, fr_ = faces[0], faces[-1]
        bm.faces.remove(back)
        faces = faces[1:]
        if bevel > 0:
            edges = list(fr_.edges)
            bmesh.ops.bevel(bm, geom=edges + list(fr_.verts), offset=min(bevel, min(size) * 0.45),
                            offset_type="OFFSET", segments=1, profile=0.5, affect="EDGES", clamp_overlap=True,
                            material=M(m))
        return faces
    if bevel > 0:
        edges = list({e for f in faces for e in f.edges})
        verts = list({v for f in faces for v in f.verts})
        bmesh.ops.bevel(bm, geom=edges + verts, offset=min(bevel, min(size) * 0.45), offset_type="OFFSET",
                        segments=1, profile=0.5, affect="EDGES", clamp_overlap=True, material=M(m))
    return faces


class Fr:
    """Local frame: x along, y up, z outward."""

    def __init__(s, o, ex, ey, ez):
        s.o, s.ex, s.ey, s.ez = Vector(o), Vector(ex), Vector(ey), Vector(ez)

    def p(s, x, y, z=0.0):
        return s.o + s.ex * x + s.ey * y + s.ez * z

    def box(s, c, size, m, rz=0.0, bevel=0.0, front=False):
        cr, sr = math.cos(rz), math.sin(rz)
        return tbox(s.p(*c), s.ex * cr + s.ey * sr, -s.ex * sr + s.ey * cr, s.ez, size, m, bevel, front)

    def sub(s, x, y, z=0.0):
        return Fr(s.p(x, y, z), s.ex, s.ey, s.ez)

    def hinge(s, x, y, z, a):
        """Child frame at (x, y, z) turned around the up axis (positive a swings +x towards +z)."""
        c, n = math.cos(a), math.sin(a)
        return Fr(s.p(x, y, z), s.ex * c + s.ez * n, s.ey, -s.ex * n + s.ez * c)


G = Fr((0, 0, 0), X, Y, Z)


def wall(face_, u, y, hw, hd):
    return {
        "front": Fr(V(u, y, hd), X, Y, Z),
        "right": Fr(V(hw, y, -u), -Z, Y, X),
        "back": Fr(V(-u, y, -hd), -X, Y, -Z),
        "left": Fr(V(-hw, y, u), Z, Y, -X),
    }[face_]


def tlathe(profile, c, axis, m, segs=10, smooth=True, cap=False):
    return lathe(bm, profile, B(c), M(m), segs=segs, smooth=smooth, axis=R(Vector(axis)), cap=cap)


def tube3(a, b, r, m, segs=8):
    a, b = Vector(a), Vector(b)
    ax = b - a
    return tlathe([(r, 0.0), (r, ax.length)], a, ax.normalized(), m, segs=segs, cap=True)


def blob(c, r, m, rng, squash=(1, 1, 1), sub=1, rough=0.22):
    mat = Matrix.Translation(B(c)) @ Matrix.Diagonal((r * squash[0], r * squash[2], r * squash[1], 1.0))
    res = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0, matrix=mat)
    cc = B(c)
    for v in res["verts"]:
        v.co = cc + (v.co - cc) * (1 + rng.uniform(-rough, rough))
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = M(m)
        f.smooth = True


# --------------------------------------------------------------------------
# Roofs
# --------------------------------------------------------------------------
def slope(O, ex, d, n, length, xr, xe, style, tones, rng, exp=0.052, tw=0.05, th=0.011, board_mat=None,
          wave=0.058):
    """Tiled slope: ridge line O + ex*x (s = 0), down-slope d, normal n; x extent xr at the ridge and
    xe at the eave (s = length). style 'flat' or 'barrel'."""
    O, ex, d, n = Vector(O), Vector(ex), Vector(d), Vector(n)

    def ext(s):
        t = max(0.0, min(1.0, s / length))
        return xr[0] + (xe[0] - xr[0]) * t, xr[1] + (xe[1] - xr[1]) * t

    def P(x, s, h):
        return O + ex * x + d * s + n * h

    # Board under the tiles (dark tile tone, so gaps read as shadowed tiles), with underside and eave edge.
    bm_ = board_mat or tones[1]
    top = [P(xr[0], 0, -0.003), P(xr[1], 0, -0.003), P(xe[1], length, -0.003), P(xe[0], length, -0.003)]
    bot = [P(xr[0], 0, -0.022), P(xr[1], 0, -0.022), P(xe[1], length, -0.022), P(xe[0], length, -0.022)]
    if xr[1] - xr[0] < 1e-6:
        top, bot = [top[0], top[2], top[3]], [bot[0], bot[2], bot[3]]
    poly(top, bm_, n)
    poly(bot, "WoodMid", -n)
    k = len(top)
    for i in range(k):
        j = (i + 1) % k
        a, b = top[i], top[j]
        mid = (a + b) / 2 - (O + ex * ((xr[0] + xr[1]) / 2) + d * (length / 2))
        out = mid - n * mid.dot(n)
        if out.length < 1e-6:
            continue
        poly([a, b, bot[j], bot[i]], "WoodMid", out)

    if style == "barrel":
        exp = max(exp, 0.064)
    spans = []
    sb = length
    kk = 0
    L = exp * 1.75
    while sb > 0.015:
        st = max(0.0, sb - L)
        spans.append((kk, st, sb))
        sb -= exp
        kk += 1
    lo = min(xr[0], xe[0])
    hi = max(xr[1], xe[1])
    for kk, st, sb in spans:
        if style == "flat":
            off = tw / 2 if kk % 2 else 0.0
            x = lo - off
            while x < hi:
                xl, xr_ = x + 0.0018, x + tw - 0.0018
                x += tw
                e0t, e1t = ext(st)
                e0b, e1b = ext(sb)
                xlb, xrb = max(xl, e0b), min(xr_, e1b)
                if xrb - xlb < 0.008:
                    continue
                xlt, xrt = max(xl, e0t), min(xr_, e1t)
                if xrt - xlt < 0.002:
                    xm = min(max((xl + xr_) / 2, e0t), e1t)
                    xlt = xrt = xm
                lift = rng.uniform(0.0, 0.0022)
                t = th * rng.uniform(0.8, 1.25)
                sbj = sb + rng.uniform(-0.0025, 0.0025)
                tone = tones[0] if rng.random() < 0.5 else (tones[1] if rng.random() < 0.55 else tones[2])
                TL, TR = P(xlt, st, lift), P(xrt, st, lift)
                BL, BR = P(xlb, sbj, t + lift), P(xrb, sbj, t + lift)
                BL0, BR0 = P(xlb, sbj, lift - 0.001), P(xrb, sbj, lift - 0.001)
                if xrt - xlt < 1e-6:
                    poly([TL, BL, BR], tone, n)
                else:
                    poly([TL, BL, BR, TR], tone, n)
                poly([BL0, BR0, BR, BL], tone, d)
        else:
            pw = wave
            rc = pw * 0.3
            dep = pw * 0.1
            sm = (st + sb) / 2
            e0, e1 = ext(sb)
            em0, em1 = ext(sm)
            nper = int((hi - lo) / pw) + 2
            for i in range(nper):
                xc = lo + pw * (i + 0.5)
                lift = rng.uniform(0.0, 0.002)
                tone = tones[0] if rng.random() < 0.5 else (tones[1] if rng.random() < 0.55 else tones[2])
                if xc - pw / 2 >= max(e0, em0) - 1e-4 and xc + pw / 2 <= min(e1, em1) + 1e-4:
                    # Pan (concave channel tile).
                    r0 = [P(xc + a * pw / 2 * 0.98, st, lift + dep * a * a) for a in (-1, -1 / 3, 1 / 3, 1)]
                    r1 = [P(xc + a * pw / 2 * 0.98, sb, th + lift + dep * a * a) for a in (-1, -1 / 3, 1 / 3, 1)]
                    grid(r0, r1, tone, n)
                    grid(r1, [p - n * 0.006 for p in r1], tone, d, smooth=False)
                xk = xc + pw / 2
                if max(e0, em0) + rc <= xk <= min(e1, em1) - rc:
                    # Cover (convex, flaring towards the butt), open end showing its thickness.
                    tone2 = tones[0] if rng.random() < 0.45 else (tones[2] if rng.random() < 0.5 else tones[1])
                    angs = [math.pi * j / 5 for j in range(6)]
                    ra = [P(xk + math.cos(a) * rc, st, lift + dep + math.sin(a) * rc * 0.92) for a in angs]
                    rb = [P(xk + math.cos(a) * rc * 1.14, sb, th + lift + dep + math.sin(a) * rc * 1.05) for a in angs]
                    grid(ra, rb, tone2, n)
                    inner = [P(xk + math.cos(a) * rc * 0.86, sb, th + lift + dep + math.sin(a) * rc * 0.79) for a in angs]
                    grid(rb, inner, tone2, d, smooth=False)


def ridge_roll(Pa, Pb, r, tones, rng, piece=0.07, up=Y):
    Pa, Pb = Vector(Pa), Vector(Pb)
    ax = Pb - Pa
    Lr = ax.length
    dv = ax / Lr
    side = dv.cross(up)
    if side.length < 1e-6:
        side = dv.cross(X)
    side.normalize()
    upv = side.cross(dv).normalized()
    if upv.dot(up) < 0:
        upv, side = -upv, -side
    cnt = max(1, round(Lr / piece))
    for i in range(cnt):
        s0 = i * Lr / cnt - 0.003
        s1 = (i + 1) * Lr / cnt + 0.003
        tone = rng.choice(tones)
        rings = []
        for (s, rr) in ((s0, r), (s1, r * 1.1)):
            rings.append([Pa + dv * s + (side * math.cos(math.pi * j / 6) + upv * math.sin(math.pi * j / 6)) * rr
                          - upv * r * 0.3 for j in range(7)])
        grid(rings[0], rings[1], tone, upv)
        cen = Pa + dv * s1 - upv * r * 0.3
        poly([cen] + rings[1], tone, dv)


def gable_roof(hw, hd, y1, pitch, eave, gover, tones, style, rng, board="Oak", exp=0.052, tw=0.05, wave=0.058,
               gutter_side=1, pipe_z=None):
    tan, cos, sin = math.tan(pitch), math.cos(pitch), math.sin(pitch)
    ya = y1 + hw * tan
    yr = ya + 0.03 / cos
    length = (hw + eave) / cos
    D = hd + gover
    for sx in (-1, 1):
        O = V(0, yr, 0)
        d = V(sx * cos, -sin, 0)
        n = V(sx * sin, cos, 0)
        slope(O, Z, d, n, length, (-D, D), (-D, D), style, tones, rng, exp=exp, tw=tw, wave=wave)
        # Rafter tails under the eave.
        s_w = hw / cos
        z = -hd + 0.05
        while z < hd - 0.03:
            sm = (s_w + length - 0.006) / 2
            c = O + d * sm + n * (-0.022 - 0.016) + Z * z
            tbox(c, d, n, Z * sx, (length - 0.006 - s_w, 0.032, 0.024), "WoodMid", bevel=0.003)
            z += 0.12
        # Bargeboards on both gable ends.
        for sz in (-1, 1):
            bl = length + 0.03
            c = O + d * (bl / 2 - 0.015) - n * 0.03 + Z * (sz * (D + 0.011))
            tbox(c, d, n, Z * sx * sz, (bl, 0.07, 0.022), board, bevel=0.004)
        # Gutter and downpipe.
        if sx == gutter_side:
            ye = yr - length * sin
            xg = sx * (hw + eave + 0.012)
            tube3(V(xg, ye - 0.03, -D), V(xg, ye - 0.03, D), 0.017, "Zinc", segs=8)
            if pipe_z is not None:
                xw = sx * (hw + 0.022)
                tube3(V(xg, ye - 0.04, pipe_z), V(xw, ye - 0.12, pipe_z), 0.009, "Zinc", segs=6)
                tube3(V(xw, ye - 0.12, pipe_z), V(xw, 0.06, pipe_z), 0.009, "Zinc", segs=6)
                tube3(V(xw, 0.07, pipe_z), V(xw + sx * 0.05, 0.03, pipe_z), 0.01, "Zinc", segs=6)
                for yy in (0.25, ye - 0.2):
                    tbox(V(xw - sx * 0.012, yy, pipe_z), X, Y, Z, (0.026, 0.012, 0.03), "Iron")
    ridge_roll(V(0, yr + 0.004, -D - 0.014), V(0, yr + 0.004, D + 0.014), 0.032, tones, rng)
    for sz in (-1, 1):
        tlathe([(0.001, 0.0), (0.02, 0.0), (0.016, 0.03), (0.022, 0.05), (0.008, 0.09), (0.001, 0.1)],
               V(0, yr - 0.02, sz * (D + 0.011)), Y, board, segs=8)
    return ya, yr, D


def hip_roof(hw, hd, y1, pitch, eave, tones, style, rng, wave=0.056):
    tan, cos, sin = math.tan(pitch), math.cos(pitch), math.sin(pitch)
    yr = y1 + hd * tan + 0.03 / cos
    r = max(0.0, hw - hd)
    Bb = hd + eave
    A = r + Bb
    length = Bb / cos
    for sz in (-1, 1):
        slope(V(0, yr, 0), X, V(0, -sin, sz * cos), V(0, cos, sz * sin), length, (-r, r), (-A, A), style, tones,
              rng, wave=wave)
    for sx in (-1, 1):
        slope(V(sx * r, yr, 0), Z, V(sx * cos, -sin, 0), V(sx * sin, cos, 0), length, (0.0, 0.0), (-Bb, Bb), style,
              tones, rng, wave=wave)
    yE = yr - Bb * tan
    if r > 0.01:
        ridge_roll(V(-r - 0.012, yr + 0.004, 0), V(r + 0.012, yr + 0.004, 0), 0.03, tones, rng)
    for sx in (-1, 1):
        for sz in (-1, 1):
            ridge_roll(V(sx * r, yr + 0.004, 0), V(sx * (A - 0.005), yE + 0.004, sz * (Bb - 0.005)), 0.026, tones,
                       rng, piece=0.065)
    # Rafter tails front and back.
    for sz in (-1, 1):
        d = V(0, -sin, sz * cos)
        n = V(0, cos, sz * sin)
        s_w = hd / cos
        x = -hw + 0.06
        while x < hw - 0.04:
            sm = (s_w + length - 0.006) / 2
            c = V(0, yr, 0) + d * sm + n * (-0.038) + X * x
            tbox(c, d, n, X * sz, (length - 0.006 - s_w, 0.03, 0.022), "WoodMid", bevel=0.003)
            x += 0.11
    return yr, yE


# --------------------------------------------------------------------------
# Walls, plinth, timbers, bricks
# --------------------------------------------------------------------------
def gable_prism(hw, hd, y0, y1, ya, m):
    prof = [(-hw, y0), (hw, y0), (hw, y1), (0, ya), (-hw, y1)]
    fr = [V(x, y, hd) for x, y in prof]
    bk = [V(x, y, -hd) for x, y in prof]
    poly(fr, m, Z)
    poly(bk, m, -Z)
    for i in range(5):
        j = (i + 1) % 5
        dx, dy = prof[j][0] - prof[i][0], prof[j][1] - prof[i][1]
        poly([fr[i], fr[j], bk[j], bk[i]], m, V(dy, -dx, 0))


def plinth(hx, hz, y0, y1, rng):
    G.box((0, (y0 + y1) / 2, 0), (hx * 2 - 0.02, y1 - y0 - 0.006, hz * 2 - 0.02), "MortarDark")
    rows = 2
    rh = (y1 - y0) / rows
    for side in ("front", "right", "back", "left"):
        Ls = hx * 2 if side in ("front", "back") else hz * 2
        fr = wall(side, 0, 0, hx, hz)
        for r in range(rows):
            u = -Ls / 2 - (0.04 if r % 2 else 0.0)
            while u < Ls / 2 - 0.01:
                w = 0.08 + rng.random() * 0.07
                ua, ub = max(u, -Ls / 2), min(u + w, Ls / 2)
                u += w
                if ub - ua < 0.03:
                    continue
                dd = 0.05 + rng.random() * 0.012
                fr.box(((ua + ub) / 2, y0 + rh * (r + 0.5) + rng.uniform(-0.003, 0.003), -dd / 2 + 0.012 + rng.random() * 0.005),
                       (ub - ua - 0.008, rh - 0.008 - rng.random() * 0.006, dd),
                       rng.choice(["Stone", "Stone", "StoneLight", "StoneDark"]), rz=rng.uniform(-0.05, 0.05),
                       bevel=0.011, front=True)


def timber(fr, length, x, y, rz, rng, w=0.034, d=0.014):
    fr.box((x, y, d / 2 + rng.uniform(-0.001, 0.002)), (length, w * rng.uniform(0.88, 1.12), d), "Oak",
           rz=rz + rng.uniform(-0.012, 0.012), bevel=0.004, front=True)


def bricks(fr, W, y0, y1, ya=None, holes=(), rng=None, bw=0.07, bh=0.032, mortar=0.007):
    topy = ya if ya is not None else y1

    def half(yy):
        return W / 2 * (1 - (yy - y1) / (ya - y1)) if (ya is not None and yy > y1) else W / 2
    row = 0
    y = y0
    while y < topy - 0.008:
        yA = y + mortar / 2
        yB = min(y + bh - mortar / 2, topy - 0.004)
        hx = min(half(yA), half(yB)) - 0.004
        if hx >= bw * 0.3:
            x = -W / 2 - (row % 2) * bw * 0.5
            while x < W / 2:
                xa, xb = max(x + mortar / 2, -hx), min(x + bw - mortar / 2, hx)
                x += bw
                if xb - xa < 0.014:
                    continue
                if any(xb > h[0] and xa < h[1] and yB > h[2] and yA < h[3] for h in holes):
                    continue
                t = rng.random()
                m = "BrickBurnt" if t > 0.92 else ("BrickA" if t < 0.5 else "BrickB")
                z0 = 0.0035 + rng.random() * 0.002
                tl = rng.uniform(-0.0012, 0.0012)
                poly([fr.p(xa, yA, z0 - tl), fr.p(xb, yA, z0 + tl), fr.p(xb, yB, z0 - tl), fr.p(xa, yB, z0 + tl)],
                     m, fr.ez)
        y += bh
        row += 1


# --------------------------------------------------------------------------
# Openings and details (wall frame: origin = opening centre / threshold)
# --------------------------------------------------------------------------
def shutter_leaf(fr, sw, sh, color, rng, sgn):
    n = 3
    for i in range(n):
        x = sgn * (sw * (i + 0.5) / n)
        fr.box((x, rng.uniform(-0.002, 0.002), 0.006), (sw / n - 0.004, sh, 0.012), color, bevel=0.002)
    for yy in (sh * 0.32, -sh * 0.32):
        fr.box((sgn * sw / 2, yy, 0.016), (sw * 0.94, 0.02, 0.009), color, bevel=0.002)
        fr.box((sgn * sw * 0.2, yy, 0.022), (sw * 0.42, 0.01, 0.004), "Iron")
    diag = math.hypot(sw * 0.86, sh * 0.6)
    fr.box((sgn * sw / 2, 0, 0.016), (diag, 0.017, 0.009), color, rz=sgn * math.atan2(sh * 0.6, sw * 0.86), bevel=0.002)


def flower_box(fr, w, rng, palette):
    fr.box((0, -0.025, 0.034), (w, 0.05, 0.05), "Trim", bevel=0.004)
    fr.box((0, 0.001, 0.034), (w - 0.014, 0.01, 0.04), "Soil")
    n = max(2, round(w / 0.04))
    for i in range(n):
        x = -w / 2 + w * (i + 0.5) / n + rng.uniform(-0.006, 0.006)
        blob(fr.p(x, 0.018, 0.034 + rng.uniform(-0.008, 0.008)), 0.024, rng.choice(["Leaf", "LeafLight", "LeafDark"]),
             rng, squash=(1.0, 0.75, 1.0))
        for _ in range(2):
            blob(fr.p(x + rng.uniform(-0.016, 0.016), 0.034 + rng.uniform(0, 0.014), 0.04 + rng.uniform(0, 0.02)),
                 0.0105, palette[(i + _) % len(palette)], rng, sub=0, rough=0.1)


def window(fr, w, h, rng, cols=2, rows=2, frame="Oak", sill="Trim", lintel=None, shutters=None, flowers=None,
           arch=False, ajar=0.3, shutter_w=0.52):
    ft, dp = 0.024, 0.034
    fr.box((0, -h / 2 - ft / 2, dp / 2), (w + ft * 2, ft, dp), frame, bevel=0.003)
    for s in (-1, 1):
        fr.box((s * (w / 2 + ft / 2), 0, dp / 2), (ft, h, dp), frame, bevel=0.003)
    if arch:
        r = w / 2 + ft / 2
        nseg = 9
        for i in range(nseg):
            a0, a1 = math.pi * i / nseg, math.pi * (i + 1) / nseg
            am = (a0 + a1) / 2
            fr.box((math.cos(am) * r, h / 2 + math.sin(am) * r, dp / 2), (r * (a1 - a0) + 0.004, ft, dp), frame,
                   rz=am + math.pi / 2)
        for i in range(1, cols):
            fr.box((-w / 2 + w * i / cols, w / 4, 0.012), (0.01, h + w / 2, 0.012), frame)
    else:
        fr.box((0, h / 2 + ft / 2, dp / 2), (w + ft * 2, ft, dp), frame, bevel=0.003)
        for i in range(1, cols):
            fr.box((-w / 2 + w * i / cols, 0, 0.012), (0.01, h, 0.012), frame)
    for j in range(1, rows):
        fr.box((0, -h / 2 + h * j / rows, 0.012), (w, 0.01, 0.012), frame)
    # Sill with a drip lip.
    fr.box((0, -h / 2 - ft - 0.009, 0.03), (w + ft * 2 + 0.04, 0.022, 0.066), sill, bevel=0.004)
    fr.box((0, -h / 2 - ft - 0.024, 0.056), (w + ft * 2 + 0.036, 0.01, 0.012), sill)
    if lintel:
        fr.box((0, h / 2 + ft + 0.018 + (w / 2 if arch else 0), 0.013), (w + ft * 2 + 0.05, 0.036, 0.026), lintel,
               bevel=0.005)
    if shutters:
        sw = w * shutter_w
        for s in (-1, 1):
            a = ajar + rng.uniform(-0.08, 0.08)
            # Leaf hangs on the outer frame edge and swings away from the wall (+z).
            leaf = fr.hinge(s * (w / 2 + ft + 0.004), 0, 0.01, s * a)
            shutter_leaf(leaf, sw, h + ft * 2, shutters, rng, s)
            for yy in (h * 0.32, -h * 0.32):
                fr.box((s * (w / 2 + ft + 0.004), yy, 0.012), (0.012, 0.014, 0.014), "Iron")
    if flowers:
        flower_box(fr.sub(0, -h / 2 - ft - 0.034, 0.03), w + ft * 2, rng, flowers)


def door(fr, w, h, rng, planks=4, color="Door0", straps=True, panels=False, transom=False, step=(0.09, 0.05),
         frame="Oak"):
    pw = w / planks
    for i in range(planks):
        fr.box((-w / 2 + pw * (i + 0.5), h / 2 - rng.uniform(0, 0.003), 0.012), (pw - 0.005, h - 0.004, 0.02), color,
               bevel=0.0025)
    if straps:
        for t in (0.22, 0.76):
            fr.box((-0.02, h * t, 0.026), (w * 0.86, 0.022, 0.006), "Iron", bevel=0.002)
            for k in range(4):
                fr.box((-w * 0.38 + k * w * 0.22, h * t, 0.03), (0.008, 0.008, 0.005), "Iron")
    if panels:
        for t in (0.3, 0.72):
            fr.box((0, h * t, 0.026), (w * 0.62, h * 0.28, 0.01), color, bevel=0.004)
    ft = 0.028
    extra = 0.07 if transom else 0.0
    for s in (-1, 1):
        fr.box((s * (w / 2 + ft / 2), (h + extra + ft) / 2, 0.019), (ft, h + extra + ft, 0.038), frame, bevel=0.004)
    fr.box((0, h + extra + ft / 2, 0.021), (w + ft * 2 + 0.024, ft, 0.042), frame, bevel=0.004)
    fr.box((0, h + extra + ft + 0.006, 0.026), (w + ft * 2 + 0.04, 0.012, 0.05), frame, bevel=0.003)
    if transom:
        fr.box((0, h + 0.007, 0.014), (w, 0.014, 0.028), frame)
        for s in (-1, 1):
            fr.box((s * w * 0.18, h + extra / 2, 0.01), (0.008, extra - 0.016, 0.01), frame)
    fr.box((w * 0.32, h * 0.47, 0.024), (0.02, 0.05, 0.004), "Brass")
    blob(fr.p(w * 0.32, h * 0.47, 0.036), 0.012, "Brass", rng, sub=1, rough=0.0)
    if step and step[0] > 0:
        sd, sh = step
        fr.box((0, -sh / 2, sd / 2 + 0.002), (w + 0.12, sh, sd), "StoneLight", rz=rng.uniform(-0.01, 0.01), bevel=0.012)


def wall_lantern(fr, x, y):
    fr.box((x, y + 0.05, 0.03), (0.01, 0.01, 0.06), "Iron")
    fr.box((x, y + 0.02, 0.06), (0.044, 0.07, 0.044), "LampGlass")
    for sx in (-1, 1):
        for sz in (-1, 1):
            fr.box((x + sx * 0.022, y + 0.02, 0.06 + sz * 0.022), (0.006, 0.074, 0.006), "Iron")
    tbox(fr.p(x, y + 0.064, 0.06), fr.ex, fr.ey, fr.ez, (0.058, 0.014, 0.058), "Iron")
    tbox(fr.p(x, y + 0.078, 0.06), fr.ex, fr.ey, fr.ez, (0.03, 0.014, 0.03), "Iron")
    fr.box((x, y - 0.018, 0.06), (0.05, 0.008, 0.05), "Iron")


def chimney(x, z, y0, y1, w, rng, plaster=None):
    if plaster:
        G.box((x, (y0 + y1) / 2, z), (w, y1 - y0, w), plaster, bevel=0.008)
    else:
        G.box((x, (y0 + y1) / 2, z), (w - 0.006, y1 - y0, w - 0.006), "Mortar")
        for side in ("front", "right", "back", "left"):
            fr = wall(side, 0, 0, w / 2, w / 2)
            fr = Fr(fr.o + V(x, 0, z), fr.ex, fr.ey, fr.ez)
            bricks(fr, w, y0, y1, rng=rng, bw=0.06, bh=0.028)
    G.box((x, y1 + 0.008, z), (w + 0.03, 0.016, w + 0.03), "StoneLight", bevel=0.003)
    G.box((x, y1 + 0.024, z), (w + 0.05, 0.016, w + 0.05), "StoneLight", bevel=0.003)
    tlathe([(0.03, 0.0), (0.026, 0.05), (0.032, 0.056), (0.032, 0.066), (0.022, 0.066), (0.02, 0.04), (0.001, 0.04)],
           V(x, y1 + 0.032, z), Y, "Clay", segs=10)


def sag_house(v_start, y1, ytop, amount, along="z", half=0.5):
    bm.verts.ensure_lookup_table()
    for i in range(v_start, len(bm.verts)):
        vv = bm.verts[i]
        y3 = vv.co.z
        if y3 <= y1:
            continue
        t = min(1.0, (y3 - y1) / max(1e-4, ytop - y1))
        q = (-vv.co.y - OFF[1] if along == "z" else vv.co.x - OFF[0]) / half
        vv.co.z -= amount * t * max(0.0, 1 - q * q)


def R_inv(co):
    return V(co.x - OFF[0], co.z, -co.y - OFF[1])
