"""
Tekstur alam bersama untuk pohon dan tanah kota (Peta, Lorong, Telaga, Menara).

- daun-atlas.webp (1024², RGBA): atlas 2×2 ranting berdaun, abu terang (warna
  datang dari vertex color kartu daun). Tata letak sama dengan atlas kanvas
  lama di lorong/treeShapes.js (pangkal ranting di tengah bawah tiap sel,
  0,92 tinggi sel), jadi UV kartu daun tidak berubah. Daun = mesh melengkung
  dengan tulang daun terlipat, urat, tepi bergerigi halus; dirender dari atas
  dengan cahaya langit sehingga daun yang tumpang tindih saling membayangi.
- kulit-kayu.webp (512², R = albedo, G = tinggi): kulit kayu beralur memanjang
  dan berlempeng, tanpa sambungan (noise periodik).
- tanah-detail.webp (1024², R = albedo, G = tinggi): tanah dengan kerikil,
  daun gugur, ranting dan gumpalan tanah, tanpa sambungan (benda di tepi
  diulang di sisi seberang), dirender dari atas.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/tekstur_alam.py -- [--out public/models]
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

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene, pixels_of  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
os.makedirs(OUT, exist_ok=True)


# ------------------------------------------------------------------ helpers
def pnoise(n, fx, fy, rng):
    """Periodic value noise on an n×n grid with fx×fy lattice cells."""
    g = rng.random((fy, fx))
    y = np.arange(n) * fy / n
    x = np.arange(n) * fx / n
    y0 = np.floor(y).astype(int)
    x0 = np.floor(x).astype(int)
    ty = y - y0
    tx = x - x0
    ty = ty * ty * (3 - 2 * ty)
    tx = tx * tx * (3 - 2 * tx)
    y1 = (y0 + 1) % fy
    x1 = (x0 + 1) % fx
    a = g[np.ix_(y0, x0)]
    b = g[np.ix_(y0, x1)]
    c = g[np.ix_(y1, x0)]
    d = g[np.ix_(y1, x1)]
    tx = tx[None, :]
    ty = ty[:, None]
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty


def pfbm(n, fx, fy, rng, octaves=5, gain=0.5):
    s = np.zeros((n, n))
    amp = 1.0
    tot = 0.0
    for o in range(octaves):
        s += amp * pnoise(n, fx * 2 ** o, fy * 2 ** o, rng)
        tot += amp
        amp *= gain
    return s / tot


def warp(img, dx, dy):
    """Periodic domain warp by pixel offsets."""
    n = img.shape[0]
    yy, xx = np.mgrid[0:n, 0:n]
    xs = (xx + dx).astype(int) % n
    ys = (yy + dy).astype(int) % n
    return img[ys, xs]


def norm01(a, lo=1, hi=99):
    p0, p1 = np.percentile(a, [lo, hi])
    return np.clip((a - p0) / (p1 - p0 + 1e-9), 0, 1)


def write_webp(rgba, path, alpha=False, quality=88):
    """rgba: h×w×4 floats 0..1, top row first, stored as is (sRGB or data)."""
    h, w, _ = rgba.shape
    img = bpy.data.images.new(os.path.basename(path), w, h, alpha=alpha, float_buffer=False)
    img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(np.ascontiguousarray(rgba[::-1]).astype(np.float32).ravel())
    png = path[:-5] + ".png"
    img.filepath_raw = png
    img.file_format = "PNG"
    img.save()
    cmd = ["cwebp", "-q", str(quality), "-m", "6"]
    if alpha:
        cmd += ["-alpha_q", "100", "-exact"]
    subprocess.run(cmd + [png, "-o", path], check=True, capture_output=True)
    os.remove(png)
    print("@@TEX@@", path, os.path.getsize(path))


def setup_render(res, samples=96, transparent=True):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x = res
    sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    sc.render.filter_size = 1.0
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "16"
    return sc


def ortho_cam(scale, z=5.0):
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = scale
    cam.location = (0, 0, z)
    cam.rotation_euler = (0, 0, 0)
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    return cam


def world(strength, col=(1, 1, 1)):
    w = bpy.data.worlds.new("W")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*col, 1)
    bg.inputs[1].default_value = strength
    bpy.context.scene.world = w


def sun(strength, rot):
    s = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    s.data.energy = strength
    s.data.angle = math.radians(12)
    s.rotation_euler = rot
    bpy.context.scene.collection.objects.link(s)


def mat_attr(name, base_fn):
    """Principled material whose base colour comes from the 'shade' attribute × vein mask."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.7
    base_fn(nt, bsdf)
    return m


def render_to_array(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path)
    a = pixels_of(img)[::-1].copy()  # top row first
    bpy.data.images.remove(img)
    os.remove(path)
    return a


def mesh_obj(bm, name, mat):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = True
    return ob


# ------------------------------------------------------------- leaf atlas
def leaf_material():
    def build(nt, bsdf):
        attr = nt.nodes.new("ShaderNodeAttribute")
        attr.attribute_name = "shade"
        uv = nt.nodes.new("ShaderNodeAttribute")
        uv.attribute_name = "luv"
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(uv.outputs["Vector"], sep.inputs[0])
        # vein = midrib + side veins running out and up from it.
        script = nt.nodes.new("ShaderNodeMath")  # |u|
        script.operation = "ABSOLUTE"
        nt.links.new(sep.outputs[0], script.inputs[0])
        mid = nt.nodes.new("ShaderNodeMath")
        mid.operation = "LESS_THAN"
        mid.inputs[1].default_value = 0.05
        nt.links.new(script.outputs[0], mid.inputs[0])
        side = nt.nodes.new("ShaderNodeMath")  # v - 0.55|u|
        side.operation = "MULTIPLY_ADD"
        side.inputs[1].default_value = -0.55
        nt.links.new(script.outputs[0], side.inputs[0])
        nt.links.new(sep.outputs[1], side.inputs[2])
        sc = nt.nodes.new("ShaderNodeMath")
        sc.operation = "MULTIPLY"
        sc.inputs[1].default_value = 7.0
        nt.links.new(side.outputs[0], sc.inputs[0])
        fr = nt.nodes.new("ShaderNodeMath")
        fr.operation = "FRACT"
        nt.links.new(sc.outputs[0], fr.inputs[0])
        sv = nt.nodes.new("ShaderNodeMath")
        sv.operation = "LESS_THAN"
        sv.inputs[1].default_value = 0.09
        nt.links.new(fr.outputs[0], sv.inputs[0])
        vein = nt.nodes.new("ShaderNodeMath")
        vein.operation = "MAXIMUM"
        nt.links.new(mid.outputs[0], vein.inputs[0])
        nt.links.new(sv.outputs[0], vein.inputs[1])
        k = nt.nodes.new("ShaderNodeMath")  # shade × (1 - 0.22 vein)
        k.operation = "MULTIPLY_ADD"
        k.inputs[1].default_value = -0.38
        k.inputs[2].default_value = 1.0
        nt.links.new(vein.outputs[0], k.inputs[0])
        mul = nt.nodes.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        nt.links.new(attr.outputs["Fac"], mul.inputs[0])
        nt.links.new(k.outputs[0], mul.inputs[1])
        nt.links.new(mul.outputs[0], bsdf.inputs["Base Color"])
        bsdf.inputs["Subsurface Weight"].default_value = 0.0
    return mat_attr("Leaf", build)


def add_leaf(bm, shade_l, luv_l, base, d, L, W, shade, rng):
    """Curved leaf: midrib fold, tip curl, fine serration. d: unit 2D dir."""
    d = Vector((d[0], d[1], 0)).normalized()
    s = Vector((-d.y, d.x, 0))
    NL, NW = 9, 6
    rows = []
    curl = rng.uniform(-0.15, 0.25)
    for i in range(NL):
        t = i / (NL - 1)
        hw = W * 0.5 * math.sin(math.pi * min(1.0, t ** 0.8)) * (1 - 0.15 * t)
        row = []
        for j in range(NW):
            u = j / (NW - 1) * 2 - 1
            ser = 1 + 0.06 * math.sin(t * 40 + (j > NW // 2) * 1.7) * (abs(u) > 0.9)
            p = Vector(base) + d * L * t + s * u * hw * ser
            p.z = abs(u) * hw * 0.35 + curl * L * t * t + 0.002 * i
            v = bm.verts.new(p)
            row.append((v, u, t))
        rows.append(row)
    for i in range(NL - 1):
        for j in range(NW - 1):
            vs = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]  # faces +Z
            f = bm.faces.new([q[0] for q in vs])
            for loop, q in zip(f.loops, vs):
                loop[shade_l] = (shade, shade, shade, 1)
                loop[luv_l] = (q[1], q[2], 0, 1)


def add_twig(bm, shade_l, luv_l, pts, r):
    for a, b in zip(pts[:-1], pts[1:]):
        a = Vector(a)
        b = Vector(b)
        d = (b - a).normalized()
        s = Vector((-d.y, d.x, 0)) * r
        vs = [bm.verts.new(a + s), bm.verts.new(a - s), bm.verts.new(b - s * 0.85), bm.verts.new(b + s * 0.85)]
        for v in vs:
            v.co.z = 0.001
        f = bm.faces.new(vs)
        for loop in f.loops:
            loop[shade_l] = (0.8, 0.8, 0.8, 1)
            loop[luv_l] = (0, 0, 0, 1)


def leaf_atlas():
    clear_scene()
    sc = setup_render(1024, samples=128)
    ortho_cam(2.0)
    world(0.45)
    sun(1.1, (math.radians(18), math.radians(-12), 0))
    bm = bmesh.new()
    shade_l = bm.loops.layers.float_color.new("shade")
    luv_l = bm.loops.layers.float_color.new("luv")
    rng = random.Random(7)
    S = 1.0  # canvas units 0..1 → blender X = 2x-1, Y = 1-2y
    cell = 0.5

    def B(x, y, z=0.0):
        return Vector((2 * x - 1, 1 - 2 * y, z))

    for k in range(4):
        ox = (k % 2) * cell
        oy = (k // 2) * cell
        bx = ox + cell / 2
        by = oy + cell * 0.92
        # Twig (same quadratic as the canvas atlas).
        c1 = (bx + (rng.random() - 0.5) * 0.06 * cell, by - cell * 0.4)
        e = (bx + (rng.random() - 0.5) * 0.04 * cell, by - cell * 0.72)
        pts = []
        for i in range(9):
            t = i / 8
            x = (1 - t) ** 2 * bx + 2 * (1 - t) * t * c1[0] + t * t * e[0]
            y = (1 - t) ** 2 * by + 2 * (1 - t) * t * c1[1] + t * t * e[1]
            pts.append(B(x, y))
        add_twig(bm, shade_l, luv_l, pts, 0.006 * (1.4 - 0.0))
        n = [7, 5, 8, 10][k]
        for i in range(n):
            t = i / (n - 1)
            ang = (t - 0.5) * (2.2 if k == 1 else 2.6) + (rng.random() - 0.5) * 0.35
            ln = cell * (0.36 if k == 1 else 0.24 if k == 3 else 0.3) * (0.8 + rng.random() * 0.35)
            wid = ln * (0.32 if k == 3 else 0.26) * 2.0
            sy = by - cell * (0.12 + t * 0.48) * (1 if k == 2 else 0.65)
            sx = bx + (rng.random() - 0.5) * cell * 0.08
            base = B(sx, sy)
            d = (math.sin(ang), math.cos(ang))
            shade = rng.uniform(0.66, 1.0)
            # Short petiole, then the blade.
            pb = base + Vector((d[0], d[1], 0)) * ln * 2 * 0.08
            add_twig(bm, shade_l, luv_l, [base, pb], 0.0035)
            add_leaf(bm, shade_l, luv_l, pb, d, ln * 2 * 0.92, wid, shade, rng)
    mesh_obj(bm, "Leaves", leaf_material())
    a = render_to_array(os.path.join(OUT, "_leaf.png"))
    rgb = a[..., :3].mean(axis=2)
    al = a[..., 3]
    m = al > 0.5
    # Brightest leaves ≈ white, cast-shadowed overlaps darker.
    rgb = np.clip(rgb / (np.percentile(rgb[m], 98) + 1e-6), 0, 1)
    print("@@LEAF@@ p5/p50/p95", np.percentile(rgb[m], [5, 50, 95]))
    # Un-premultiply edge pixels so the alpha-tested border is not dark.
    rgb = np.where(al > 0.02, np.clip(rgb / np.maximum(al, 1e-3), 0, 1), 0.85)
    out = np.dstack([rgb, rgb, rgb, al])
    write_webp(out, os.path.join(OUT, "daun-atlas.webp"), alpha=True, quality=90)


# ----------------------------------------------------------------- bark tile
def bark_tile():
    n = 512
    rng = np.random.default_rng(11)
    # Long vertical furrows (around × along = 10 × 2), warped, plus plates.
    wx = (pfbm(n, 4, 2, rng, 3) - 0.5) * 40
    wy = (pfbm(n, 4, 2, rng, 3) - 0.5) * 60
    base = warp(pfbm(n, 10, 2, rng, 4, 0.55), wx, wy)
    ridge = 1 - np.abs(base * 2 - 1)
    plates = pfbm(n, 6, 3, rng, 3)
    cracks = 1 - np.abs(pfbm(n, 16, 4, rng, 3) * 2 - 1)
    h = ridge ** 1.4 * 0.7 + plates * 0.2 - np.clip(cracks - 0.85, 0, 1) * 2.0 + pfbm(n, 32, 32, rng, 3) * 0.12
    h = norm01(h)
    lum = 0.5 + (h - 0.5) * 0.6 + (pfbm(n, 24, 8, rng, 3) - 0.5) * 0.25
    lum = np.clip(lum, 0, 1)
    out = np.dstack([lum, h, np.zeros_like(h), np.ones_like(h)])
    write_webp(out, os.path.join(OUT, "kulit-kayu.webp"), quality=86)


# --------------------------------------------------------------- ground tile
def ground_tile():
    clear_scene()
    n = 1024
    T = 2.0  # tile size in render units
    setup_render(n, samples=96, transparent=False)
    ortho_cam(T)
    world(1.1)
    sun(0.9, (math.radians(10), math.radians(8), 0))
    rng = np.random.default_rng(23)
    prng = random.Random(23)
    # Soil heightfield with clods and hollows (periodic).
    G = 256
    hf = pfbm(G, 4, 4, rng, 5) * 0.04 + pfbm(G, 24, 24, rng, 3) * 0.01
    bm = bmesh.new()
    sh = bm.loops.layers.float_color.new("shade")
    tone = pfbm(G, 5, 5, rng, 3)
    vs = [[bm.verts.new(((i / G - 0.5) * T * 1.1, (0.5 - j / G) * T * 1.1, hf[j % G, i % G])) for i in range(G + 1)]
          for j in range(G + 1)]
    for j in range(G):
        for i in range(G):
            f = bm.faces.new([vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]])
            t = 0.45 + 0.5 * tone[j % G, i % G]
            for loop in f.loops:
                loop[sh] = (t, t, t, 1)

    def shade_mat(name, rough=0.95):
        def build(nt, bsdf):
            a = nt.nodes.new("ShaderNodeAttribute")
            a.attribute_name = "shade"
            nt.links.new(a.outputs["Color"], bsdf.inputs["Base Color"])
            bsdf.inputs["Roughness"].default_value = rough
        return mat_attr(name, build)

    mesh_obj(bm, "Soil", shade_mat("Soil"))

    # Scatter: pebbles, clods, fallen leaves, twigs; wrap copies across edges.
    bm = bmesh.new()
    sh = bm.loops.layers.float_color.new("shade")

    def wraps(x, y, r):
        out = [(x, y)]
        for ox in (-T, 0, T):
            for oy in (-T, 0, T):
                if (ox or oy) and abs(x + ox) < T / 2 + r and abs(y + oy) < T / 2 + r:
                    out.append((x + ox, y + oy))
        return out

    def paint_new(faces, t):
        for f in faces:
            for loop in f.loops:
                loop[sh] = (t, t, t, 1)

    def pebble(x, y, r, t):
        for (px, py) in wraps(x, y, r):
            res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
            k = prng.uniform(0.35, 0.6)
            sx, sy = prng.uniform(0.7, 1.3), prng.uniform(0.7, 1.3)
            for v in res["verts"]:
                v.co.x = v.co.x * sx + px
                v.co.y = v.co.y * sy + py
                v.co.z = v.co.z * k + r * k * 0.3 + 0.02
                v.co += Vector((prng.gauss(0, r * 0.06), prng.gauss(0, r * 0.06), prng.gauss(0, r * 0.05)))
            paint_new({f for v in res["verts"] for f in v.link_faces}, t)

    def fallen_leaf(x, y, L, t):
        a = prng.uniform(0, math.tau)
        d = Vector((math.cos(a), math.sin(a), 0))
        s = Vector((-d.y, d.x, 0))
        for (px, py) in wraps(x, y, L):
            c = Vector((px, py, 0.035))
            rows = []
            for i in range(6):
                tt = i / 5
                hw = L * 0.22 * math.sin(math.pi * tt ** 0.8)
                rows.append([bm.verts.new(c + d * L * (tt - 0.5) + s * u * hw + Vector((0, 0, abs(u) * hw * 0.5)))
                             for u in (-1, 0, 1)])
            fs = []
            for i in range(5):
                for j in range(2):
                    fs.append(bm.faces.new([rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]))
            paint_new(fs, t)

    def twig(x, y, L, t):
        a = prng.uniform(0, math.tau)
        d = Vector((math.cos(a), math.sin(a), 0))
        for (px, py) in wraps(x, y, L):
            c = Vector((px, py, 0.03))
            res = bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.006, radius2=0.004, depth=L)
            rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
            bmesh.ops.transform(bm, matrix=rot, verts=res["verts"])
            bmesh.ops.translate(bm, vec=c, verts=res["verts"])
            paint_new({f for v in res["verts"] for f in v.link_faces}, t)

    for _ in range(420):
        pebble(prng.uniform(-1, 1), prng.uniform(-1, 1), prng.uniform(0.004, 0.014), prng.uniform(0.55, 0.8))
    for _ in range(10):
        pebble(prng.uniform(-1, 1), prng.uniform(-1, 1), prng.uniform(0.025, 0.045), prng.uniform(0.5, 0.65))
    for _ in range(60):
        fallen_leaf(prng.uniform(-1, 1), prng.uniform(-1, 1), prng.uniform(0.035, 0.065), prng.uniform(0.5, 0.75))
    for _ in range(18):
        twig(prng.uniform(-1, 1), prng.uniform(-1, 1), prng.uniform(0.12, 0.3), prng.uniform(0.4, 0.6))
    mesh_obj(bm, "Scatter", shade_mat("Scatter", 0.8))

    a = render_to_array(os.path.join(OUT, "_ground.png"))
    lum = a[..., :3].mean(axis=2)
    lum = 0.5 + (lum - lum.mean()) / (lum.std() * 7 + 1e-6)  # mean 0.5, ±2σ → 0..1
    lum = np.clip(lum, 0, 1)
    # Height: render a second time with a top-down depth stand-in (emission = z).
    for ob in bpy.data.objects:
        if ob.type == "MESH":
            m = bpy.data.materials.new(ob.name + "Z")
            m.use_nodes = True
            nt = m.node_tree
            nt.nodes.remove(nt.nodes["Principled BSDF"])
            geo = nt.nodes.new("ShaderNodeNewGeometry")
            sep = nt.nodes.new("ShaderNodeSeparateXYZ")
            mr = nt.nodes.new("ShaderNodeMapRange")
            mr.inputs[1].default_value = 0.0
            mr.inputs[2].default_value = 0.09
            em = nt.nodes.new("ShaderNodeEmission")
            nt.links.new(geo.outputs["Position"], sep.inputs[0])
            nt.links.new(sep.outputs[2], mr.inputs[0])
            nt.links.new(mr.outputs[0], em.inputs[0])
            nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs[0])
            ob.data.materials.clear()
            ob.data.materials.append(m)
    bpy.context.scene.cycles.samples = 16
    bpy.context.scene.view_settings.view_transform = "Raw" if "Raw" in [
        e.identifier for e in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items] else "Standard"
    z = render_to_array(os.path.join(OUT, "_groundz.png"))[..., 0]
    h = norm01(z, 0.5, 99.5)
    out = np.dstack([lum, h, np.zeros_like(h), np.ones_like(h)])
    write_webp(out, os.path.join(OUT, "tanah-detail.webp"), quality=86)


leaf_atlas()
bark_tile()
ground_tile()
