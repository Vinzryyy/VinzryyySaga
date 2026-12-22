"""
Alat bersama untuk properti halaman luar ArmeniacaTown yang dimodel di
Blender (menara_props.py, lorong_props.py, telaga_props.py): helper
geometri di koordinat three.js (di atas buildkit), lentera batu kasuga
dan bangku taman kayu dengan skala bebas, serta bake warna x AO lalu
ekspor satu mesh per properti di koordinat lokal grupnya di halaman.

Dipakai dengan `from prop_kit import *` setelah `from buildkit import *`.
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

import buildkit as K
from buildkit import B, M, R, X, Y, Z, Fr, bm, poly, tbox, tlathe  # noqa: F401
from town_kit import bake_material, bake_outdoor, export_glb, face, ground_plane, save_webp, setup_cycles, tris, unwrap

K.PAL.update({
    "Granite": ("#7a746a", "stone"), "GraniteRoof": ("#6a655c", "stone"), "Moss": ("#5f6e3c", "stone"),
    "Rock0": ("#6f695e", "stone"), "Rock1": ("#8f887b", "stone"),
    "Bamboo": ("#8a9a52", "plain"), "BambooNode": ("#6c7a3e", "plain"),
    "Gilt": ("#b48a3c", "metal"), "GiltLight": ("#d2a24c", "metal"),
    "ParkSlat": ("#6a4630", "wood_h"), "ParkSlatAlt": ("#5a3a26", "wood_h"), "ParkFrame": ("#3e281a", "wood_v"),
    "ParkFrameH": ("#3e281a", "wood_h"), "ParkIron": ("#2a2420", "metal"),
})


# --------------------------------------------------------------------------
# geometry helpers (three.js coordinates)
# --------------------------------------------------------------------------
def frame(pos, rot=(0.0, 0.0, 0.0)):
    m = (Matrix.Translation(Vector(pos)) @ Matrix.Rotation(rot[0], 4, "X") @ Matrix.Rotation(rot[1], 4, "Y")
         @ Matrix.Rotation(rot[2], 4, "Z"))
    return Fr(m.translation.copy(), m.col[0].xyz.copy(), m.col[1].xyz.copy(), m.col[2].xyz.copy())


def surf(rows, m, want, smooth=True):
    vs = [[bm.verts.new(B(p)) for p in row] for row in rows]
    fs = [face(bm, [vs[j][i], vs[j + 1][i], vs[j + 1][i + 1], vs[j][i + 1]], M(m), smooth)
          for j in range(len(rows) - 1) for i in range(len(rows[0]) - 1)]
    mid = fs[len(fs) // 2]
    if mid.normal.dot(R(Vector(want))) < 0:
        for f in fs:
            f.normal_flip()
    return vs


def polytube(pts, r, m, segs=5, r_end=None, cap=False):
    pts = [Vector(p) for p in pts]
    n = len(pts)
    rings, prev_u = [], None
    for k, p in enumerate(pts):
        t = (pts[min(k + 1, n - 1)] - pts[max(k - 1, 0)]).normalized()
        ref = prev_u if prev_u is not None else (Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0)))
        u = (ref - t * ref.dot(t)).normalized()
        prev_u = u
        w = t.cross(u)
        rr = r if r_end is None else r + (r_end - r) * k / (n - 1)
        rings.append([p + (u * math.cos(math.tau * i / segs) + w * math.sin(math.tau * i / segs)) * rr
                      for i in range(segs)])
    vs = [[bm.verts.new(B(q)) for q in row] for row in rings]
    for j in range(n - 1):
        for i in range(segs):
            i2 = (i + 1) % segs
            f = face(bm, [vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]], M(m), True)
            c = (rings[j][i] + rings[j + 1][i2]) / 2
            if f.normal.dot(R(c - pts[j])) < 0:
                f.normal_flip()
    if cap:
        for row, p, sg in ((vs[0], pts[0], -1), (vs[-1], pts[-1], 1)):
            f = face(bm, row, M(m), False)
            d = (pts[-1] - pts[0]) * sg
            if f.normal.dot(R(d)) < 0:
                f.normal_flip()


def ball(c, r, m, sub=1, squash=(1, 1, 1), rng=None, rough=0.0):
    mat = Matrix.Translation(B(c)) @ Matrix.Diagonal((r * squash[0], r * squash[2], r * squash[1], 1.0))
    res = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0, matrix=mat)
    cc = B(c)
    if rng and rough:
        for v in res["verts"]:
            v.co = cc + (v.co - cc) * (1 + rng.uniform(-rough, rough))
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = M(m)
        f.smooth = True


def rock(c, size, m, rng, sub=2, rough=0.12, flat=0.0):
    """Natural stone: icosphere with low-frequency lumps, base flattened into the ground."""
    sx, sy, sz = size
    mat = Matrix.Translation(B(c)) @ Matrix.Diagonal((sx, sz, sy, 1.0))
    res = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0, matrix=mat)
    cc = B(c)
    ph = [rng.uniform(0, 6.28) for _ in range(6)]
    for v in res["verts"]:
        d = v.co - cc
        n = Vector((d.x / sx, d.y / sz, d.z / sy))
        k = 1 + rough * (math.sin(n.x * 3.1 + ph[0]) * math.sin(n.y * 2.7 + ph[1]) + 0.5 * math.sin(n.z * 4.3 + ph[2])
                         + 0.3 * math.sin((n.x + n.y) * 6 + ph[3]))
        v.co = cc + d * k
        floor = cc.z - sy * flat
        if v.co.z < floor:
            v.co.z = floor
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = M(m)
        f.smooth = True


def bamboo(a, b, r, nodes=3, m="Bamboo", node="BambooNode", segs=10, cap=True):
    a, b = Vector(a), Vector(b)
    ax = b - a
    L = ax.length
    tlathe([(r, 0.0), (r * 0.97, L)], a, ax.normalized(), m, segs=segs, cap=cap)
    for i in range(1, nodes + 1):
        h = L * i / (nodes + 1)
        tlathe([(r * 1.0, h - r * 0.35), (r * 1.13, h - r * 0.08), (r * 1.13, h + r * 0.08), (r * 1.0, h + r * 0.35)],
               a, ax.normalized(), node, segs=segs, cap=False)


def hexp(c, r0, r1, y0, y1, m, rot=math.pi / 6):
    """Hexagonal frustum (radius to corners) on the y axis at c."""
    pts0 = [Vector((c[0] + math.cos(rot + k * math.pi / 3) * r0, y0, c[2] + math.sin(rot + k * math.pi / 3) * r0))
            for k in range(6)]
    pts1 = [Vector((c[0] + math.cos(rot + k * math.pi / 3) * r1, y1, c[2] + math.sin(rot + k * math.pi / 3) * r1))
            for k in range(6)]
    v0 = [bm.verts.new(B(p)) for p in pts0]
    v1 = [bm.verts.new(B(p)) for p in pts1]
    cen = B(Vector((c[0], (y0 + y1) / 2, c[2])))
    fs = [face(bm, v0[::-1], M(m)), face(bm, v1, M(m))]
    for k in range(6):
        k2 = (k + 1) % 6
        fs.append(face(bm, [v0[k], v0[k2], v1[k2], v1[k]], M(m)))
    for f in fs:
        if f.normal.dot(f.calc_center_median() - cen) < 0:
            f.normal_flip()


def curved_beam(xmax, yc, h, d, sori, m_side, z=0.0, n=36, cut=0.12, top_m=None):
    secs = []
    for i in range(n + 1):
        x = -xmax + 2 * xmax * i / n
        y = yc + sori * (abs(x) / xmax) ** 2.6
        slant = cut * (1 if x > 0 else -1) if i in (0, n) else 0.0
        secs.append([Vector((x - slant * 0.5, y - h / 2, z - d / 2)), Vector((x - slant * 0.5, y - h / 2, z + d / 2)),
                     Vector((x + slant * 0.5, y + h / 2, z + d / 2)), Vector((x + slant * 0.5, y + h / 2, z - d / 2))])
    for side in range(4):
        rows = [[s[side], s[(side + 1) % 4]] for s in secs]
        cols = [[r[0] for r in rows], [r[1] for r in rows]]
        want = [(0, -1, 0), (0, 0, 1), (0, 1, 0), (0, 0, -1)][side]
        surf(cols, top_m if (side == 2 and top_m) else m_side, want)
    for s, sg in ((secs[0], -1), (secs[-1], 1)):
        poly(s, m_side, want=(sg, 0, 0))


def disc(F, at, r, m, segs=24, dz=0.0):
    pts = [F.p(at[0] + math.cos(math.tau * k / segs) * r, at[1] + math.sin(math.tau * k / segs) * r, at[2] + dz)
           for k in range(segs)]
    return poly(pts, m, want=F.ez)


def blossom_mon(F, at, r, petal, centre, dz=0.003):
    x0, y0, z0 = at
    for k in range(5):
        a = math.pi / 2 + k * math.tau / 5
        cx, cy = x0 + math.cos(a) * r * 0.52, y0 + math.sin(a) * r * 0.52
        pts = []
        for j in range(14):
            t = math.tau * j / 14
            rr = r * 0.44 * (1 - 0.18 * max(0.0, math.cos(t - a)) ** 12)
            pts.append(F.p(cx + math.cos(t) * rr, cy + math.sin(t) * rr, z0 + dz))
        poly(pts, petal, want=F.ez)
    disc(F, (x0, y0, z0), r * 0.2, centre, segs=12, dz=dz * 2)



# --------------------------------------------------------------------------
# shared props
# --------------------------------------------------------------------------
def kasuga_lantern(s, rng, moss=True, stone="Granite", roof="GraniteRoof"):
    """Kasuga stone lantern at scale `s` of the kit (1.18 m tall at s = 1); origin at its foot.
    The fire box is open between six posts: the page keeps its glowing core."""
    c = (0, 0, 0)
    hexp(c, 0.18 * s, 0.168 * s, 0.0, 0.08 * s, stone)
    hexp(c, 0.14 * s, 0.128 * s, 0.08 * s, 0.13 * s, stone)
    # kaeribana: petals turned down round the base tier
    for k in range(12):
        a = k * math.tau / 12
        ball((math.cos(a) * 0.118 * s, 0.112 * s, math.sin(a) * 0.118 * s), 0.024 * s, stone, sub=1,
             squash=(1.2, 0.55, 1.0))
    tlathe([(0.078 * s, 0.13 * s), (0.071 * s, 0.36 * s), (0.084 * s, 0.372 * s), (0.086 * s, 0.392 * s),
            (0.084 * s, 0.412 * s), (0.069 * s, 0.425 * s), (0.062 * s, 0.66 * s)], c, Y, stone, segs=16, cap=True)
    hexp(c, 0.112 * s, 0.152 * s, 0.66 * s, 0.715 * s, stone)
    for k in range(12):
        a = k * math.tau / 12 + 0.26
        ball((math.cos(a) * 0.112 * s, 0.67 * s, math.sin(a) * 0.112 * s), 0.022 * s, stone, sub=1,
             squash=(1.2, 0.6, 1.0))
    # fire box: sill, six posts, lintel; low panels on three sides (light shows above them)
    hexp(c, 0.125 * s, 0.125 * s, 0.715 * s, 0.732 * s, stone)
    for k in range(6):
        a = math.pi / 6 + k * math.pi / 3
        tbox(Vector((math.cos(a) * 0.104 * s, 0.82 * s, math.sin(a) * 0.104 * s)),
             Vector((-math.sin(a), 0, math.cos(a))), Y, Vector((math.cos(a), 0, math.sin(a))),
             (0.034 * s, 0.176 * s, 0.03 * s), stone)
    for k in (0, 2, 4):
        a = k * math.pi / 3
        w = 0.104 * s
        tbox(Vector((math.cos(a) * 0.09 * s, 0.765 * s, math.sin(a) * 0.09 * s)),
             Vector((-math.sin(a), 0, math.cos(a))), Y, Vector((math.cos(a), 0, math.sin(a))),
             (w, 0.064 * s, 0.018 * s), stone)
    hexp(c, 0.122 * s, 0.135 * s, 0.908 * s, 0.94 * s, stone)
    # roof: hexagonal, concave, corners curled up (warabi)
    R0, yb, hr = 0.255 * s, 0.945 * s, 0.14 * s
    nside, nring = 5, 6
    rows = []
    for j in range(nring + 1):
        t = j / nring  # 0 eave -> 1 apex
        row = []
        for i in range(6 * nside + 1):
            a = math.pi / 6 + (i / (6 * nside)) * math.tau
            local = ((a - math.pi / 6) % (math.pi / 3)) - math.pi / 6
            hexk = math.cos(math.pi / 6) / math.cos(local)
            corner = abs(local) / (math.pi / 6)
            rr = R0 * (1 - t) * (hexk if t < 1 else 1) + 0.012 * s * t
            y = yb + hr * (t ** 1.6) + 0.045 * s * (1 - t) ** 3 * corner ** 3
            row.append(Vector((math.cos(a) * rr, y, math.sin(a) * rr)))
        rows.append(row)
    surf(rows, roof, (0, 1, 0))
    eave = rows[0]
    under = [Vector((p.x * 0.93, p.y - 0.022 * s, p.z * 0.93)) for p in eave]
    surf([eave, under], roof, (0, -0.2, 0))
    inner = [Vector((p.x * 0.55, yb - 0.02 * s, p.z * 0.55)) for p in eave]
    surf([under, inner], roof, (0, -1, 0))
    for k in range(6):
        a = math.pi / 6 + k * math.pi / 3
        hk = 1 / math.cos(0.0)
        ball((math.cos(a) * R0 * hk, yb + 0.06 * s, math.sin(a) * R0 * hk), 0.02 * s, roof, sub=1,
             squash=(1, 1.3, 1))
    tlathe([(0.04 * s, 1.085 * s), (0.045 * s, 1.1 * s), (0.032 * s, 1.11 * s), (0.036 * s, 1.13 * s),
            (0.047 * s, 1.155 * s), (0.034 * s, 1.18 * s), (0.013 * s, 1.2 * s)], c, Y, stone, segs=14, cap=True)
    if not moss:
        return
    # moss on the roof and base
    for k in range(9):
        a = rng.uniform(0, math.tau)
        t = rng.uniform(0.15, 0.6)
        rr = R0 * (1 - t) * 0.95
        ball((math.cos(a) * rr, yb + hr * t ** 1.6 + 0.008 * s, math.sin(a) * rr), rng.uniform(0.02, 0.035) * s,
             "Moss", sub=1, squash=(1.3, 0.35, 1.0), rng=rng, rough=0.2)
    for k in range(6):
        a = rng.uniform(0, math.tau)
        ball((math.cos(a) * 0.17 * s, 0.02 * s, math.sin(a) * 0.17 * s), rng.uniform(0.03, 0.05) * s, "Moss", sub=1,
             squash=(1.4, 0.45, 1.1), rng=rng, rough=0.2)




def beam(a, b, w, d, m, up=Vector((0, 1, 0)), bevel=0.0):
    """Box from a to b (three.js points), cross-section w (side) x d (along `up` x axis)."""
    a, b = Vector(a), Vector(b)
    ax = b - a
    L = ax.length
    ax.normalize()
    side = ax.cross(Vector(up))
    if side.length < 1e-6:
        side = ax.cross(Vector((1, 0, 0)))
    side.normalize()
    nrm = side.cross(ax).normalized()
    return tbox((a + b) / 2, side, ax, nrm, (w, L, d), m, bevel)


def park_bench(s, rng, slat="ParkSlat", slat_alt="ParkSlatAlt", frame="ParkFrame", iron="ParkIron", leaves=False):
    """Weathered wooden park bench with a raked back, on the kit's layout (1.22 m slats at s = 1).
    Origin at the middle of its footprint, seat facing +z."""
    tilt = 0.22
    up_back = Vector((0, math.cos(tilt), -math.sin(tilt)))
    nrm_back = Vector((0, math.sin(tilt), math.cos(tilt)))

    def P(x, y, z):
        return Vector((x * s, y * s, z * s))
    for sx in (-1, 1):
        x = sx * 0.52
        beam(P(x, 0, 0.11), P(x, 0.29, 0.11), 0.05 * s, 0.05 * s, frame)                       # front leg
        beam(P(x, 0, -0.11), P(x, 0.29, -0.115), 0.05 * s, 0.05 * s, frame)                    # rear leg
        top = Vector((0, 0.29, -0.115)) + up_back * 0.43
        beam(P(x, 0.27, -0.112), P(x, top.y, top.z), 0.045 * s, 0.045 * s, frame)              # back post
        beam(P(x, 0.265, -0.165), P(x, 0.265, 0.165), 0.05 * s, 0.045 * s, frame, up=Vector((1, 0, 0)))
        beam(P(x, 0.07, -0.11), P(x, 0.07, 0.11), 0.03 * s, 0.03 * s, frame, up=Vector((1, 0, 0)))
        beam(P(x, 0.29, 0.115), P(x, 0.43, 0.115), 0.034 * s, 0.034 * s, frame)               # arm support
        beam(P(x + sx * 0.004, 0.445, -0.16), P(x + sx * 0.004, 0.445, 0.14), 0.062 * s, 0.03 * s, frame,
             up=Vector((1, 0, 0)))
        tlathe([(0.031 * s, 0.0), (0.031 * s, 0.062 * s)], P(x + sx * 0.004 - 0.031 * sx, 0.445, 0.14) +
               Vector((0, 0, 0)), Vector((sx, 0, 0)), frame, segs=10, cap=True)                 # rounded arm end
    beam(P(-0.5, 0.07, -0.11), P(0.5, 0.07, -0.11), 0.032 * s, 0.032 * s, frame)
    for i, z in enumerate((-0.117, -0.04, 0.037, 0.114)):
        c = P(rng.uniform(-0.004, 0.004), 0.304, z)
        tbox(c, X, Y, Z, (1.22 * s, 0.032 * s, 0.062 * s), slat if i % 2 else slat_alt, 0.006 * s)
        for sx in (-1, 1):
            tlathe([(0.008 * s, 0.0), (0.006 * s, 0.004 * s)], c + Vector((sx * 0.52 * s, 0.016 * s, 0)), Y, iron,
                   segs=6, cap=True)
    base = Vector((0, 0.47, -0.145))
    for i, sv in enumerate((-0.035, 0.055, 0.145)):
        c = (base + up_back * sv + nrm_back * 0.034) * s
        tbox(c, X, up_back, nrm_back, (1.22 * s, 0.062 * s, 0.026 * s), slat_alt if i % 2 else slat, 0.006 * s)
        for sx in (-1, 1):
            tlathe([(0.008 * s, 0.0), (0.006 * s, 0.004 * s)], c + Vector((sx * 0.52 * s, 0, 0)) + nrm_back * 0.013 * s,
                   nrm_back, iron, segs=6, cap=True)


from relief import BUMP, GRAIN, add_relief, remove_relief  # noqa: E402,F401


def bake_detail_normal(ob, mats, kinds, res, samples):
    """Tangent-space normal map of procedural surface relief; returns float array (res, res, 3) in 0..1."""
    from town_kit import bake_image, pixels_of
    added = add_relief(mats, kinds)
    bpy.context.scene.render.bake.normal_space = "TANGENT"
    img = bpy.data.images.new("bake_n", res, res, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    bake_image(ob, mats, img, "NORMAL", max(4, samples // 16))
    remove_relief(added)
    return pixels_of(img)[..., :3]


def build_bake_export(props, stem, out, res, samples, scene, stats=False, unwrap_angle=66, unit=2.0,
                      ao_distance=0.5, ao_strength=0.75, quality=82, rng=None, normal=True, normal_res=None):
    """props: [(mesh name, builder(rng), slot x, lift y)]. normal: also bake <stem>-n.webp (detail relief, at normal_res if given). Each prop is built at its slot (and lifted by
    `lift y` if its origin floats, e.g. a pivot), baked (dirty albedo x AO over a ground plane), then split
    into one mesh per prop moved back to its own origin and exported to <out>/<stem>.glb/.webp."""
    import os
    import random
    rng = rng or random.Random(1)
    for idx, (name, fn, sx_, sy_) in enumerate(props):
        K.OFF[0], K.OFF[1] = sx_, 0.0
        n0 = len(bm.faces)
        # By identity, not index: bevels free and reuse slots, so new faces are not always last.
        old_f, old_v = set(bm.faces), set(bm.verts)
        fn(rng)
        if sy_:
            for v in bm.verts:
                if v not in old_v:
                    v.co.z += sy_
        for f in bm.faces:
            if f not in old_f:
                f[K.HOUSE] = idx
        print("@@PIECE@@", name, len(bm.faces) - n0, "faces")
    K.OFF[0] = K.OFF[1] = 0.0
    me = bpy.data.meshes.new("Props")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("Props", me)
    scene.collection.objects.link(ob)
    for m in K.MATS:
        me.materials.append(m)
    print("@@STATS@@", tris(ob), "tris", len(me.vertices), "verts", len(K.MATS), "materials")
    if stats:
        raise SystemExit
    xs = [p[2] for p in props]
    g = ground_plane(((min(xs) + max(xs)) / 2, 0.0), (max(xs) - min(xs) + 16.0, 24.0))
    unwrap(ob, angle=unwrap_angle, margin=0.002)
    setup_cycles(margin=6)
    srgb = bake_outdoor(ob, K.MATS, K.KINDS, res, samples, unit=unit, ao_distance=ao_distance, ao_strength=ao_strength)
    if normal:
        save_webp(bake_detail_normal(ob, K.MATS, K.KINDS, normal_res or res, samples),
                  os.path.join(out, f"{stem}-n.webp"), 80)
    img = save_webp(srgb, os.path.join(out, f"{stem}.webp"), quality)
    bake_material(ob, img)
    bpy.data.objects.remove(g, do_unlink=True)
    names = set()
    for idx, (name, fn, sx_, sy_) in enumerate(props):
        o = ob.copy()
        o.data = ob.data.copy()
        o.name = o.data.name = name
        scene.collection.objects.link(o)
        b2 = bmesh.new()
        b2.from_mesh(o.data)
        lay = b2.faces.layers.int.get("house")
        bmesh.ops.delete(b2, geom=[f for f in b2.faces if f[lay] != idx], context="FACES")
        for v in b2.verts:
            v.co.x -= sx_
            v.co.z -= sy_
        b2.to_mesh(o.data)
        b2.free()
        o.data.attributes.remove(o.data.attributes["house"])
        names.add(name)
    bpy.data.objects.remove(ob, do_unlink=True)
    export_glb(names, os.path.join(out, f"{stem}.glb"))
