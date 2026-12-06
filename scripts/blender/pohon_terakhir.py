"""
Pohon Terakhir (pohon aprikot tua di tengah Peta, keadaan pulih), dimodel
di Blender dengan standar arsip.py, menggantikan versi kit
(components/taman/peta/PohonTerakhir.jsx: batang tabung + tajuk 36 gumpalan
bulat).

Kerangka (kurva batang, akar, dahan, ranting, letak gumpalan tajuk) diambil
dari kit lewat data/pohon_terakhir.json, supaya titik gantung tanzaku dan
buah tetap sama:
  node .../cdp.mjs <port> (import PohonTerakhir.jsx, POHON_SKELETON -> JSON)

- Kayu: batang, akar dan dahan dengan kulit berkerut (rusuk memanjang yang
  memutar pelan, benjolan), pangkal mengembang, kulit kayu tua (alur gelap,
  lumut kerak, lumut di pangkal dan akar), ranting kecil tambahan menuju
  rumpun bunga.
- Tajuk (model terpisah pohon-terakhir-tajuk, warna per verteks): tiap
  gumpalan kit diisi ratusan rumpun bunga kecil (cangkang luar lebih rapat,
  bawah sedikit rata), daun muda di sela, dan bunga aprikot lima kelopak
  dengan pusat merah muda tua di permukaan luar. Siluet jadi pecah dan
  berongga, bukan bola. Ribuan bagian kecil tidak muat di satu atlas, jadi
  warnanya = warna material x AO (dipanggang ke verteks, batang ikut
  membayangi), dan atlas penuh dipakai batang dan umpak.
- Umpak: umpak batu dua tingkat (dua belas batu potong dengan nat berlumut,
  tingkat atas bertepi tumpul), kerikil, kelopak gugur di umpak dan tanah.

Tetap di kode: buah (pendar ranum), goyang tajuk (shader), pendar hover.

Jalankan dari akar repo, tajuk dulu (batang memakainya sebagai penghalang AO),
  ... pohon_terakhir.py -- --part tajuk   lalu   ... pohon_terakhir.py -- --part kayu
Contoh:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/pohon_terakhir.py -- \\
      [--out public/models] [--res 3072] [--samples 128] [--stats 1]
"""
import json
import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 3072))
PART = arg("--part", "kayu")
SAMPLES = int(arg("--samples", 128))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()
SK = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "pohon_terakhir.json")))

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403

BLOSSOM = ["#f3c6c0", "#f7dcd3", "#ecb2ab", "#f9e9e2", "#f0bfb6"]
K.PAL.update({
    "Bark": ("#4f3a2c", "bark"), "BarkRoot": ("#46342a", "bark"), "Twig": ("#5a3e2c", "bark"),
    **{f"Blossom{i}": (c, "petal") for i, c in enumerate(BLOSSOM)},
    "Leaf0": ("#869c55", "petal"), "Leaf1": ("#7a9150", "petal"), "LeafYoung": ("#a3b665", "petal"),
    "Petal": ("#fbeee8", "petal"), "PetalPink": ("#f6cfd0", "petal"), "Calyx": ("#b8485a", "plain"),
    "Stamen": ("#f0c86a", "plain"),
    "Stone": ("#7a7e8a", "stone"), "StoneDark": ("#5a5e6a", "stone"), "StoneTop": ("#868a94", "stone_rain"),
    "MossP": ("#55693a", "stone"), "Pebble": ("#6e6a62", "stone"),
})


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def catmull(pts, n):
    P = [Vector(p) for p in pts]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    segs = len(P) - 3
    for i in range(n + 1):
        t = i / n * segs
        k = min(int(t), segs - 1)
        u = t - k
        p0, p1, p2, p3 = P[k], P[k + 1], P[k + 2], P[k + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u
                          + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u))
    return out


def bark_tube(pts, r0, r1, rng, m="Bark", rings=None, radial=12, lump=0.08, ridges=9, flare=0.0):
    """Tapered tube along a Catmull-Rom curve with bark ridges (slow twist), lumps and an optional flared foot."""
    rings = rings or max(6, int(sum((Vector(pts[i + 1]) - Vector(pts[i])).length for i in range(len(pts) - 1)) / 0.05))
    C = catmull(pts, rings)
    ph = [rng.uniform(0, 6.28) for _ in range(4)]
    twist = rng.uniform(1.2, 2.4)
    verts, prev_u = [], None
    for k, p in enumerate(C):
        t = k / rings
        tan = (C[min(k + 1, rings)] - C[max(k - 1, 0)]).normalized()
        ref = prev_u if prev_u is not None else (Vector((1, 0, 0)) if abs(tan.x) < 0.9 else Vector((0, 0, 1)))
        u = (ref - tan * ref.dot(tan)).normalized()
        prev_u = u
        w = tan.cross(u)
        r = r0 + (r1 - r0) * t
        if flare:
            r *= 1 + flare * max(0.0, 1 - t * 4) ** 2
        ring = []
        for i in range(radial):
            a = math.tau * i / radial
            bump = (lump * (math.sin(a * 2 + ph[0] + t * 5) * math.sin(t * 9 + ph[1]) * 0.6
                            + 0.4 * math.sin(a * 3 + ph[2] - t * 7))
                    + 0.085 * math.sin(a * ridges + t * twist * 6 + ph[3]) ** 3)
            if flare and t < 0.25:
                bump += flare * 0.5 * max(0.0, math.sin(a * 5 + ph[1])) * (1 - t * 4)
            rr = r * (1 + bump)
            ring.append(bm.verts.new(B(p + (u * math.cos(a) + w * math.sin(a)) * rr)))
        verts.append(ring)
    for k in range(rings):
        for i in range(radial):
            i2 = (i + 1) % radial
            f = face(bm, [verts[k][i], verts[k][i2], verts[k + 1][i2], verts[k + 1][i]], M(m), True)
            c = (C[k] + C[k + 1]) / 2
            if f.normal.dot(f.calc_center_median() - B(c)) < 0:
                f.normal_flip()
    # Blunt end cap.
    tip = bm.verts.new(B(C[-1] + (C[-1] - C[-2]).normalized() * r1 * 0.6))
    for i in range(radial):
        f = face(bm, [verts[-1][i], verts[-1][(i + 1) % radial], tip], M(m), True)
        if f.normal.dot(tip.co - B(C[-2])) < 0:
            f.normal_flip()
    return C


def petal_flower(c, n, size, rng, petal="Petal"):
    """Five-petal apricot blossom at c facing n (three.js vectors)."""
    n = Vector(n).normalized()
    ref = Vector((0, 1, 0)) if abs(n.y) < 0.9 else Vector((1, 0, 0))
    u = (ref - n * ref.dot(n)).normalized()
    w = n.cross(u)
    c = Vector(c)
    rot = rng.uniform(0, math.tau)
    cup = rng.uniform(0.15, 0.35)
    for k in range(5):
        a = rot + k * math.tau / 5
        d = u * math.cos(a) + w * math.sin(a)
        s = d.cross(n)
        base = c + d * size * 0.12
        tip = c + d * size + n * size * cup
        mid = c + d * size * 0.6 + n * size * cup * 0.4
        poly([base, mid - s * size * 0.36, tip, mid + s * size * 0.36], petal, want=n)
    # Dark pink centre with a few stamens.
    disc_pts = [c + n * size * 0.06 + (u * math.cos(t) + w * math.sin(t)) * size * 0.16
                for t in [j * math.tau / 6 for j in range(6)]]
    poly(disc_pts, "Calyx", want=n)
    # Stamen tuft: a small raised yellow hexagon over the centre.
    tuft = [c + n * size * 0.12 + (u * math.cos(t) + w * math.sin(t)) * size * 0.08
            for t in [rot + j * math.tau / 6 for j in range(6)]]
    poly(tuft, "Stamen", want=n)


def sector(r0, r1, a0, a1, y0, y1, m, chamfer=0.012, segs=4):
    """Dressed stone block: annular sector prism with a chamfered top edge."""
    def ringpts(r, y):
        return [Vector((math.cos(a0 + (a1 - a0) * i / segs) * r, y, math.sin(a0 + (a1 - a0) * i / segs) * r))
                for i in range(segs + 1)]
    bot_o, bot_i = ringpts(r1, y0), ringpts(r0, y0)
    top_o, top_i = ringpts(r1 - chamfer, y1), ringpts(r0, y1)
    mid_o = ringpts(r1, y1 - chamfer)
    for i in range(segs):
        poly([top_i[i], top_i[i + 1], top_o[i + 1], top_o[i]], m, want=(0, 1, 0))
        poly([mid_o[i], mid_o[i + 1], top_o[i + 1], top_o[i]], m, want=(top_o[i] + mid_o[i]) * 0.5)
        poly([bot_o[i], bot_o[i + 1], mid_o[i + 1], mid_o[i]], m, want=bot_o[i])
        poly([bot_i[i], bot_i[i + 1], top_i[i + 1], top_i[i]], m, want=-bot_i[i])
    for side, a in ((0, a0), (segs, a1)):
        q = [bot_i[side], bot_o[side], mid_o[side], top_o[side], top_i[side]]
        nrm = Vector((-math.sin(a), 0, math.cos(a))) * (1 if side else -1)
        poly(q, m, want=nrm)


# --------------------------------------------------------------------------
# parts
# --------------------------------------------------------------------------
def umpak(rng):
    rng = random.Random(11)
    # Lower tier: twelve dressed blocks with narrow joints, slightly uneven tops.
    n = 12
    for k in range(n):
        a0 = k * math.tau / n + 0.008
        a1 = (k + 1) * math.tau / n - 0.008
        y1 = 0.08 + rng.uniform(-0.006, 0.006)
        sector(0.18, 0.55, a0, a1, 0.0, y1, "StoneDark" if k % 3 == 0 else "Stone", chamfer=0.014)
        # Moss in the joint.
        a = (k + 1) * math.tau / n
        for j in range(3):
            rr = 0.25 + j * 0.1 + rng.uniform(-0.03, 0.03)
            ball((math.cos(a) * rr, 0.074, math.sin(a) * rr), rng.uniform(0.012, 0.02), "MossP", sub=1,
                 squash=(1, 0.5, 1), rng=rng, rough=0.3)
    # Upper tier: one turned stone, chamfered (the roots climb over it).
    tlathe([(0.0, 0.07), (0.45, 0.07), (0.45, 0.075), (0.43, 0.115), (0.37, 0.13), (0.0, 0.13)], (0, 0, 0), Y,
           "StoneTop", segs=36, cap=False)
    # Pebbles round the foot.
    for k in range(26):
        a = rng.uniform(0, math.tau)
        rr = rng.uniform(0.57, 0.75)
        rock((math.cos(a) * rr, 0.0, math.sin(a) * rr), (rng.uniform(0.018, 0.035),) * 2 + (rng.uniform(0.012, 0.022),),
             "Pebble", rng, sub=1, rough=0.2, flat=0.5)
    # Fallen petals on the stone and the ground.
    for k in range(170):
        a = rng.uniform(0, math.tau)
        rr = rng.uniform(0.25, 1.35) ** 1.0
        y = 0.132 if rr < 0.37 else (0.083 if rr < 0.55 else 0.004)
        if 0.37 <= rr < 0.45:
            y = 0.118
        c = Vector((math.cos(a) * rr, y, math.sin(a) * rr))
        s = rng.uniform(0.016, 0.024)
        t = rng.uniform(0, math.tau)
        d = Vector((math.cos(t), 0, math.sin(t)))
        sd = Vector((-d.z, 0, d.x))
        m = rng.choice(["Petal", "PetalPink", "Blossom1", "Blossom3"])
        poly([c - d * s * 0.5, c - sd * s * 0.3 + Vector((0, 0.001, 0)), c + d * s * 0.5 + Vector((0, 0.002, 0)),
              c + sd * s * 0.3 + Vector((0, 0.001, 0))], m, want=(0, 1, 0))


TIPS = []


def kayu(rng):
    rng = random.Random(21)
    for i, t in enumerate(SK["tubes"]):
        pts = t["pts"]
        is_trunk = i == 0
        is_foot = i == 1
        is_root = 2 <= i < 9
        m = "BarkRoot" if (is_root or is_foot) else "Bark"
        radial = 18 if (is_trunk or is_foot) else (10 if t["r0"] > 0.05 else 7)
        C = bark_tube(pts, t["r0"], t["r1"], rng, m=m, radial=radial, lump=t["lump"],
                      ridges=11 if is_trunk else 7, flare=0.35 if is_foot else 0.0)
        if not (is_trunk or is_foot or is_root):
            TIPS.append(C[-1])
    # Extra fine twigs from the branch tips into the blossom clusters (read as twiggy at eye level).
    for tip in TIPS:
        for k in range(3):
            d = Vector((rng.uniform(-1, 1), rng.uniform(0.3, 1.0), rng.uniform(-1, 1))).normalized()
            L = rng.uniform(0.12, 0.22)
            a = tip
            b = tip + d * L * 0.5 + Vector((0, 0.02, 0))
            c = tip + d * L
            bark_tube([a, b, c], 0.011, 0.004, rng, m="Twig", rings=4, radial=5, lump=0.05, ridges=3)
    # Old pruning scar on the trunk (a healed knot).
    p = catmull(SK["tubes"][0]["pts"], 20)[9]
    tlathe([(0.0, 0.0), (0.05, 0.0), (0.045, 0.02), (0.025, 0.03), (0.0, 0.026)], p + Vector((0.12, 0, 0.02)),
           Vector((1, 0.1, 0.15)).normalized(), "Bark", segs=10)


NPARTS = 3


def tajuk(part):
    """Blossom crown, split over NPARTS meshes (kit blob index mod NPARTS) to stay under 65k vertices each."""
    def build(rng):
        _tajuk(part)
    return build


def leaf_pair(c, d, rng, m):
    """Two young apricot leaves (pointed ovals, slightly folded) sprouting from c along d."""
    d = Vector(d).normalized()
    for k in range(2):
        t = Vector((rng.uniform(-1, 1), rng.uniform(-0.2, 0.6), rng.uniform(-1, 1)))
        ax = (d + t * 0.8).normalized()
        side = ax.cross(Vector((0, 1, 0)))
        if side.length < 1e-3:
            side = Vector((1, 0, 0))
        side.normalize()
        up = side.cross(ax).normalized()
        L = rng.uniform(0.05, 0.07)
        Wd = L * 0.32
        base, tip = Vector(c), Vector(c) + ax * L
        m1, m2 = base + ax * L * 0.45, base + ax * L * 0.75
        fold = up * Wd * 0.25
        poly([base, m1 + side * Wd + fold, m2 + side * Wd * 0.6 + fold * 0.5, tip, m2, m1], m, want=up)
        poly([base, m1, m2, tip, m2 - side * Wd * 0.6 + fold * 0.5, m1 - side * Wd + fold], m, want=up)


ROLE = None   # bmesh vert layer: 1 = flower centre (deep pink in the vertex colours)


def fan_flower(c, n, size, rng, m):
    """Cupped five-petal blossom as one fan (21 shared vertices): rounded petals with notches, centre vertex
    flagged so the vertex colours run deep pink at the heart out to pale petals."""
    n = Vector(n).normalized()
    ref = Vector((0, 1, 0)) if abs(n.y) < 0.9 else Vector((1, 0, 0))
    u = (ref - n * ref.dot(n)).normalized()
    w = n.cross(u)
    c = Vector(c)
    rot = rng.uniform(0, math.tau)
    cup = rng.uniform(0.25, 0.45)
    st = math.tau / 5
    centre = bm.verts.new(B(c))
    centre[ROLE] = 1
    rim = []
    for k in range(5):
        a0 = rot + k * st
        for da, rr in ((-0.3, 0.82), (0.0, 1.0), (0.3, 0.82), (0.5, 0.38)):
            r = size * rr * rng.uniform(0.93, 1.05)
            a = a0 + da * st
            p = c + (u * math.cos(a) + w * math.sin(a)) * r + n * size * cup * rr * rr
            rim.append(bm.verts.new(B(p)))
    nb = R(n)
    for i in range(len(rim)):
        f = face(bm, [centre, rim[i], rim[(i + 1) % len(rim)]], M(m), True)
        if f.normal.dot(nb) < 0:
            f.normal_flip()


def _tajuk(part):
    """Blossom clumps per kit blob (dense outer shell, flatter underside, open gaps). Each clump = a small
    dark core with a rosette of cupped flowers round it; young leaf pairs here and there."""
    rng = random.Random(31 + part)
    for bi, bl in enumerate(SK["blobs"]):
        if bi % NPARTS != part:
            continue
        cen = Vector(bl["p"])
        r = bl["r"]
        n = max(10, int(37 * (r / 0.3) ** 2))
        for k in range(n):
            d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
            shell = r * (0.5 + 0.55 * rng.random() ** 0.35)
            if d.y < -0.35:
                shell *= 0.78          # flatter underside
            p = cen + Vector((d.x, d.y * 0.82, d.z)) * shell
            outer = shell > r * 0.8
            sz = rng.uniform(0.03, 0.045)
            core = "Blossom2" if outer else rng.choice(["Blossom2", "Blossom0", "Leaf1"])
            ball(p, sz * 0.55, core, sub=0, squash=(1, 0.85, 1), rng=rng, rough=0.15)
            nf = rng.randint(3, 6) if outer else rng.randint(1, 3)
            for j in range(nf):
                e = (d * 1.2 + Vector((rng.gauss(0, 1), rng.gauss(0, 1) + 0.3, rng.gauss(0, 1)))).normalized()
                q = p + e * sz * 0.6
                fm = rng.choice(["Petal", "Petal", "PetalPink", "Blossom3", "Blossom1"])
                fan_flower(q, e, rng.uniform(0.026, 0.036), rng, fm)
            if outer and rng.random() < 0.14:
                leaf_pair(p + d * sz * 0.6, d, rng, rng.choice(["Leaf0", "LeafYoung", "LeafYoung"]))


def bake_crown():
    """Crown pass: build crown (+ wood and plinth as occluders), bake AO to vertex colours, keep the crown."""
    import bmesh as _bm
    import bpy
    from town_kit import export_glb, ground_plane, setup_cycles
    global ROLE
    rng = random.Random(1)
    ROLE = bm.verts.layers.int.new("role")
    crowns = [(f"Tajuk{'ABC'[i]}", tajuk(i)) for i in range(NPARTS)]
    parts = crowns + [("_kayu", kayu), ("_umpak", umpak)]
    for idx, (name, fn) in enumerate(parts):
        n0 = len(bm.faces)
        fn(rng)
        bm.faces.ensure_lookup_table()
        for i in range(n0, len(bm.faces)):
            bm.faces[i][K.HOUSE] = idx
    me = bpy.data.meshes.new("Crown")
    bm.to_mesh(me)
    ob = bpy.data.objects.new("Crown", me)
    scene.collection.objects.link(ob)
    for m in K.MATS:
        me.materials.append(m)
    g = ground_plane((0.0, 0.0), (12.0, 12.0))
    setup_cycles(margin=2)
    scene.world.light_settings.distance = 0.45
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    me.color_attributes.active_color = col
    scene.render.bake.target = "VERTEX_COLORS"
    scene.cycles.samples = max(32, SAMPLES)
    for o in bpy.context.view_layer.objects:
        o.select_set(o == ob)
    bpy.context.view_layer.objects.active = ob
    print("@@BAKE@@ AO", bpy.ops.object.bake(type="AO"))
    scene.render.bake.target = "IMAGE_TEXTURES"
    ao = [c.color[0] for c in col.data]
    # Even the AO out over each small clump (connected piece): per-vertex AO on a 42-vertex ball reads
    # as hexagon patches up close. Keep 25 % of the vertex value for a little roundness.
    par = list(range(len(me.vertices)))

    def find(i):
        while par[i] != i:
            par[i] = par[par[i]]
            i = par[i]
        return i
    for e in me.edges:
        a_, b_ = find(e.vertices[0]), find(e.vertices[1])
        if a_ != b_:
            par[a_] = b_
    tot, cnt = {}, {}
    for i, v in enumerate(ao):
        r_ = find(i)
        tot[r_] = tot.get(r_, 0.0) + v
        cnt[r_] = cnt.get(r_, 0) + 1
    ao = [0.75 * tot[find(i)] / cnt[find(i)] + 0.25 * v for i, v in enumerate(ao)]

    def lin(h):
        v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in v]
    pal = {m.name: lin(K.PAL[m.name][0]) for m in K.MATS}
    heart = lin("#c4566a")
    role = [0] * len(me.vertices)
    me.attributes["role"].data.foreach_get("value", role)
    # Colour = palette colour (linear) x AO, small per-cluster variation, pale sunlit tops.
    vcol = [None] * len(me.vertices)
    jr = random.Random(5)
    for poly_ in me.polygons:
        base = pal[K.MATS[poly_.material_index].name]
        j = jr.uniform(0.92, 1.06)
        for vi in poly_.vertices:
            if vcol[vi] is not None:
                continue
            a = 0.38 + 0.62 * ao[vi] ** 1.15
            top = 0.18 * max(0.0, me.vertices[vi].normal.z)
            b0 = heart if role[vi] == 1 else base
            vcol[vi] = [min(1.0, (c * j * (1 - top) + top) * a) for c in b0]
    for i, c in enumerate(vcol):
        col.data[i].color = (*(c or (1, 1, 1)), 1.0)
    bpy.data.objects.remove(g, do_unlink=True)
    names = []
    for idx, (name, _) in enumerate(crowns):
        o = ob.copy()
        o.data = ob.data.copy()
        o.name = o.data.name = name
        scene.collection.objects.link(o)
        b2 = _bm.new()
        b2.from_mesh(o.data)
        lay = b2.faces.layers.int.get("house")
        _bm.ops.delete(b2, geom=[f for f in b2.faces if f[lay] != idx], context="FACES")
        b2.to_mesh(o.data)
        b2.free()
        o.data.attributes.remove(o.data.attributes["house"])
        o.data.attributes.remove(o.data.attributes["role"])
        o.data.materials.clear()
        names.append(name)
    bpy.data.objects.remove(ob, do_unlink=True)
    export_glb(set(names), os.path.join(OUT, "pohon-terakhir-tajuk.glb"), colors=True)


if PART == "tajuk":
    bake_crown()
else:
    # The crown shades the trunk: bring it in as an AO occluder (not exported).
    import bpy
    bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, "pohon-terakhir-tajuk.glb"))
    for o in list(bpy.context.selected_objects):
        o.name = "_occ_" + o.name
    PROPS = [("Umpak", umpak, 0.0, 0.0), ("Kayu", kayu, 0.0, 0.0)]
    build_bake_export(PROPS, "pohon-terakhir", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.6,
                      ao_distance=0.35, ao_strength=0.85, normal_res=2048)
