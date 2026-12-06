"""
Helper bersama untuk skrip Blender ArmeniacaTown (perpustakaan.py, gerbang.py,
rumah.py, panggung.py, airmancur.py, ...). menara_jam.py dan arsip.py
memakai salinan lamanya sendiri dan tidak bergantung pada modul ini.

Isi:
- primitif BMesh (face, hexa, box, oriented_box, lathe, torus, tube, seg_box)
- material dan objek (srgb_to_lin, make_mat, to_object, clear_scene)
- UV, Cycles, bake (unwrap, setup_cycles, bake_image, pixels_of, save_webp)
- pratinjau dan ekspor GLB (render_previews, export_glb)

Satu aturan penting: face() memanggil normal_update(), karena wajah BMesh
baru bernormal nol dan pemeriksaan "balik kalau menghadap salah" diam-diam
tidak bekerja tanpa itu.
"""
import math
import os
import subprocess
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

TAU = math.tau
UP = Vector((0, 0, 1))


def argv_opts():
    return sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default):
    a = argv_opts()
    return a[a.index(name) + 1] if name in a else default


# --------------------------------------------------------------------------
# Primitives
# --------------------------------------------------------------------------
def face(bm, verts, mat=0, smooth=False):
    f = bm.faces.new(verts)
    f.material_index = mat
    f.smooth = smooth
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
    """Box with orthonormal axes (ax, ay, az) and half extents."""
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
    axis = (Vector(axis) if axis is not None else Vector((0, 0, 1))).normalized()
    ref = Vector((1, 0, 0)) if abs(axis.x) < 0.9 else Vector((0, 1, 0))
    u = (ref - axis * ref.dot(axis)).normalized()
    w = axis.cross(u)
    c = Vector(center)
    rings = []
    for (r, h) in profile:
        rings.append([bm.verts.new(c + axis * h + (u * math.cos(TAU * i / segs) + w * math.sin(TAU * i / segs)) * r) for i in range(segs)])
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
        grid.append([bm.verts.new(c + radial * (R + r * math.cos(TAU * j / seg2)) + axis * (r * math.sin(TAU * j / seg2))) for j in range(seg2)])
    for i in range(seg):
        for j in range(seg2):
            i2, j2 = (i + 1) % seg, (j + 1) % seg2
            face(bm, [grid[i][j], grid[i2][j], grid[i2][j2], grid[i][j2]], mat, True)


def tube(bm, a, b, r, mat, segs=6):
    a, b = Vector(a), Vector(b)
    axis = b - a
    return lathe(bm, [(r, 0.0), (r, axis.length)], a, mat, segs=segs, smooth=True, axis=axis.normalized(), cap=True)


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


# --------------------------------------------------------------------------
# Materials and objects
# --------------------------------------------------------------------------
def srgb_to_lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def make_mat(name, hexcol, rough=0.85, metal=0.0, emit=None, emit_strength=0.0):
    m = bpy.data.materials.new(name)
    if m.node_tree is None:
        m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*srgb_to_lin(hexcol), 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*srgb_to_lin(emit), 1)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    return m


def clear_scene():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    return bpy.context.scene


def to_object(bm, name, mats):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    for m in mats:
        me.materials.append(m)
    return ob


def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


# --------------------------------------------------------------------------
# UV, Cycles, bake
# --------------------------------------------------------------------------
def deselect_all():
    bpy.context.view_layer.update()
    for o in bpy.context.view_layer.objects:
        if o is not None:
            o.select_set(False)


def unwrap(ob, angle=62, margin=0.0035):
    deselect_all()
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob], selected_editable_objects=[ob]):
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin, area_weight=0.0,
                                 correct_aspect=True, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode="OBJECT")


def setup_cycles(margin=6):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    cyc = scene.cycles
    cyc.device = "CPU"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.refresh_devices()
        if [d for d in prefs.devices if d.type != "CPU"]:
            for d in prefs.devices:
                d.use = True
            cyc.device = "GPU"
    except Exception as e:  # noqa: BLE001
        print("@@DEVICE@@ cpu fallback", e)
    print("@@DEVICE@@", cyc.device)
    cyc.use_denoising = False
    bake = scene.render.bake
    bake.margin = margin
    bake.margin_type = "EXTEND"
    bake.use_selected_to_active = False
    bake.target = "IMAGE_TEXTURES"
    bake.use_clear = True
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    return cyc


def bake_image(ob, mats, img, btype, samples, pass_filter=None):
    """Bake `btype` of `ob` into `img`; every material in `mats` gets an active image node."""
    scene = bpy.context.scene
    scene.cycles.samples = samples
    deselect_all()
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    added = []
    for m in mats:
        nt = m.node_tree
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = img
        for o in nt.nodes:
            o.select = False
        n.select = True
        nt.nodes.active = n
        added.append((nt, n))
    try:
        kw = {"type": btype}
        if pass_filter is not None:
            kw["pass_filter"] = pass_filter
        print("@@BAKE@@", btype, bpy.ops.object.bake(**kw))
    finally:
        for nt, n in added:
            nt.nodes.remove(n)


def pixels_of(img):
    w, h = img.size
    a = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(h, w, 4)


def lin_to_srgb(lin):
    lin = np.clip(lin, 0, 1)
    return np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)


def save_webp(rgb_srgb, path, quality=80):
    h, w, _ = rgb_srgb.shape
    rgba = np.concatenate([rgb_srgb, np.ones((h, w, 1), dtype=np.float32)], axis=2).astype(np.float32)
    img = bpy.data.images.new(os.path.basename(path) + "_out", w, h, alpha=False, float_buffer=False)
    img.colorspace_settings.name = "sRGB"
    img.pixels.foreach_set(rgba.ravel())
    png = path[:-5] + ".png"
    img.filepath_raw = png
    img.file_format = "PNG"
    img.save()
    subprocess.run(["cwebp", "-q", str(quality), "-m", "6", png, "-o", path], check=True, capture_output=True)
    os.remove(png)
    print("@@TEX@@", path, os.path.getsize(path))
    return img


def blur(x, r):
    for axis in (0, 1):
        x = sum(np.roll(x, k, axis=axis) for k in range(-r, r + 1)) / (2 * r + 1)
    return x


def bake_material(ob, img):
    """Replace all of `ob`'s materials by one material showing `img`."""
    mat = bpy.data.materials.new(ob.name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = img
    mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    for p in ob.data.polygons:
        p.material_index = 0
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    return mat


# --------------------------------------------------------------------------
# Previews and export
# --------------------------------------------------------------------------
def look_at(cam, loc, tgt):
    cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def render_previews(folder, prefix, shots, sun=True, world=(0.55, 0.45, 0.42), engine="BLENDER_EEVEE", size=(1200, 800)):
    scene = bpy.context.scene
    os.makedirs(folder, exist_ok=True)
    try:
        scene.render.engine = engine
    except TypeError:
        pass
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.view_settings.view_transform = "AgX"
    extra = []
    if sun:
        s = bpy.data.objects.new("PrevSun", bpy.data.lights.new("PrevSun", "SUN"))
        s.data.energy = 3.2
        s.data.color = (1.0, 0.86, 0.68)
        s.rotation_euler = (math.radians(58), 0, math.radians(-38))
        scene.collection.objects.link(s)
        extra.append(s)
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    scene.world.use_nodes = True
    bg = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (*world, 1)
    bg.inputs["Strength"].default_value = 0.9
    cam = bpy.data.objects.new("PrevCam", bpy.data.cameras.new("PrevCam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    extra.append(cam)
    for name, (loc, tgt, lens) in shots.items():
        look_at(cam, loc, tgt)
        cam.data.lens = lens / 1.5
        scene.render.filepath = os.path.join(folder, f"{prefix}_{name}.png")
        bpy.ops.render.render(write_still=True)
    for o in extra:
        bpy.data.objects.remove(o, do_unlink=True)


def export_glb(names, path, colors=False):
    """colors=True: keep the active colour attribute as COLOR_0 (vertex-coloured meshes)."""
    bpy.context.view_layer.update()
    for o in bpy.context.view_layer.objects:
        if o is not None:
            o.select_set(o.name in names)
    opts = dict(
        filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
        export_texcoords=True, export_normals=True, export_tangents=False, export_materials="EXPORT",
        export_image_format="NONE", export_animations=False, export_cameras=False, export_lights=False,
        export_extras=False, export_vertex_color="ACTIVE" if colors else "NONE", export_all_vertex_colors=False,
        export_active_vertex_color_when_no_material=colors,
    )
    if colors:
        opts["export_colors"] = True
    known = {p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties}
    bpy.ops.export_scene.gltf(**{k: v for k, v in opts.items() if k in known})
    raw = os.path.getsize(path)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import gltf_quantize  # noqa: E402

    q = gltf_quantize.quantize_glb(path)
    print("@@GLB@@", path, raw, "->", os.path.getsize(path), q)


# --------------------------------------------------------------------------
# Outdoor bake: dirty albedo x ambient occlusion (from arsip.py, generalised)
# --------------------------------------------------------------------------
def _albedo_socket(nt, kind, base, unit, roof_tile=None, dirt=1.0):
    """Colour socket: base x mottling x streaks x ground grime x cavity dirt, worn edges, grain,
    and per-kind extras. `unit` = metres per model unit relative to arsip.py (1 = arsip scale).
    kind in {wood_v, wood_h, wood_y, stone, roof, plaster, metal, cloth, plain}."""
    N = nt.nodes
    L = nt.links.new

    def node(t, **kw):
        n = N.new(t)
        for k, v in kw.items():
            setattr(n, k, v)
        return n

    def maprange(src, a, b, c, d):
        r = node("ShaderNodeMapRange", clamp=True)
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
    sc = node("ShaderNodeVectorMath", operation="SCALE")
    sc.inputs["Scale"].default_value = 1.0 / unit
    L(tc.outputs["Object"], sc.inputs[0])
    obj = sc.outputs[0]
    geo = node("ShaderNodeNewGeometry")
    if isinstance(base, str):
        # Vertex colours (e.g. geometry exported from the three.js kits).
        at = node("ShaderNodeAttribute", attribute_name=base)
        col = at.outputs["Color"]
    else:
        rgb = node("ShaderNodeRGB")
        rgb.outputs[0].default_value = base
        col = rgb.outputs[0]
    if kind == "plain":
        return col

    f = mul(maprange(noise(obj, 16.0, 6.0), 0.3, 0.7, 0.86, 1.07),
            maprange(noise(obj, 1.0, 2.0, (26.0, 26.0, 2.5)), 0.35, 0.75, 0.9, 1.03))
    sep = node("ShaderNodeSeparateXYZ")
    L(obj, sep.inputs[0])
    f = mul(f, maprange(sep.outputs["Z"], 0.0, 0.3 * max(1.0, dirt * 0.8), 1.0 - 0.26 * dirt, 1.0))
    ao = node("ShaderNodeAmbientOcclusion", samples=8, only_local=True)
    ao.inputs["Distance"].default_value = 0.035 * unit
    f = mul(f, maprange(ao.outputs["AO"], 0.35, 1.0, 0.62, 1.0))
    if kind == "wood_v":
        f = mul(f, maprange(noise(obj, 1.0, 3.0, (90.0, 90.0, 3.0)), 0.3, 0.7, 0.86, 1.1))
    elif kind == "wood_h":
        f = mul(f, maprange(noise(obj, 1.0, 3.0, (3.0, 90.0, 90.0)), 0.3, 0.7, 0.85, 1.1))
    elif kind == "wood_y":
        # Grain along Blender y (three.js z), for boards running front-to-back.
        f = mul(f, maprange(noise(obj, 1.0, 3.0, (90.0, 3.0, 90.0)), 0.3, 0.7, 0.85, 1.1))
    col = vscale(col, f)

    bev = node("ShaderNodeBevel", samples=8)
    bev.inputs["Radius"].default_value = 0.005 * unit
    dot = node("ShaderNodeVectorMath", operation="DOT_PRODUCT")
    L(bev.outputs["Normal"], dot.inputs[0])
    L(geo.outputs["True Normal"], dot.inputs[1])
    edge = maprange(dot.outputs["Value"], 0.995, 0.93, 0.0, 1.0)
    wear = 0.32 if kind in ("wood_v", "wood_h", "wood_y", "stone") else 0.16
    col = vscale(col, maprange(edge, 0.0, 1.0, 1.0, 1.0 + wear))

    gsep = node("ShaderNodeSeparateXYZ")
    L(geo.outputs["Normal"], gsep.inputs[0])
    if kind == "stone":
        patch = maprange(noise(obj, 5.0, 5.0), 0.52, 0.66, 0.0, 1.0)
        low = maprange(sep.outputs["Z"], 0.02, 0.2, 1.0, 0.35)
        col = mix_to(col, "#56663a", mul(0.7, mul(patch, low)))
    elif kind == "roof":
        if roof_tile:
            tile_p, tile_c = roof_tile

            def wave(axis_out):
                m = node("ShaderNodeMath", operation="MULTIPLY")
                L(axis_out, m.inputs[0])
                m.inputs[1].default_value = TAU / tile_p
                c = node("ShaderNodeMath", operation="COSINE")
                L(m.outputs[0], c.inputs[0])
                return c.outputs[0]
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
            L(wave(sep.outputs["X"]), ins["A_Float"])
            L(wave(sep.outputs["Y"]), ins["B_Float"])
            ch = next(o for o in mixc.outputs if o.identifier == "Result_Float")
            col = vscale(col, maprange(ch, -1.0, 1.0, 0.7, 1.08))
            zc = node("ShaderNodeMath", operation="MULTIPLY")
            L(sep.outputs["Z"], zc.inputs[0])
            zc.inputs[1].default_value = 1.0 / tile_c
            fr = node("ShaderNodeMath", operation="FRACT")
            L(zc.outputs[0], fr.inputs[0])
            col = vscale(col, maprange(fr.outputs[0], 0.78, 0.97, 1.04, 0.66))
        patch = maprange(noise(obj, 9.0, 4.0), 0.58, 0.7, 0.0, 1.0)
        up = maprange(gsep.outputs["Z"], 0.4, 0.9, 0.0, 1.0)
        col = mix_to(col, "#7d8466", mul(0.28, mul(patch, up)))
    elif kind == "plaster":
        stain = maprange(noise(obj, 1.0, 3.0, (40.0, 40.0, 1.6)), 0.6 - 0.07 * (dirt - 1), 0.72, 0.0, 1.0)
        col = mix_to(col, "#b5a78c", mul(min(0.9, 0.55 * dirt), stain))
        if dirt > 1:
            # Rain streaks and blotchy weathering on render.
            streak = maprange(noise(obj, 1.0, 3.0, (60.0, 60.0, 2.2)), 0.55, 0.75, 0.0, 1.0)
            col = vscale(col, maprange(streak, 0.0, 1.0, 1.0, 1.0 - 0.09 * dirt))
            blot = maprange(noise(obj, 6.0, 5.0), 0.45, 0.7, 0.0, 1.0)
            col = mix_to(col, "#9c8f78", mul(0.12 * dirt, blot))
    elif kind == "vcol":
        # Mixed geometry: moss + dust on high up-facing surfaces (roofs), green damp near the ground.
        patch = maprange(noise(obj, 9.0, 4.0), 0.56, 0.7, 0.0, 1.0)
        up = maprange(gsep.outputs["Z"], 0.45, 0.9, 0.0, 1.0)
        high = maprange(sep.outputs["Z"], 0.5, 0.9, 0.0, 1.0)
        col = mix_to(col, "#6f7a4a", mul(0.4, mul(patch, mul(up, high))))
        damp = maprange(noise(obj, 4.0, 4.0), 0.5, 0.68, 0.0, 1.0)
        low = maprange(sep.outputs["Z"], 0.02, 0.14, 1.0, 0.0)
        col = mix_to(col, "#4f5a34", mul(0.45, mul(damp, low)))
        streak = maprange(noise(obj, 1.0, 3.0, (40.0, 40.0, 1.6)), 0.62, 0.74, 0.0, 1.0)
        col = vscale(col, maprange(streak, 0.0, 1.0, 1.0, 0.82))
    elif kind == "metal":
        patch = maprange(noise(obj, 12.0, 4.0), 0.5, 0.7, 0.0, 1.0)
        col = mix_to(col, "#4f8a72", mul(0.45, patch))          # verdigris
    elif kind == "paint":
        # Painted wood (lacquer red bridge): sun-faded tops, chips down to grey wood, more on edges.
        up = maprange(gsep.outputs["Z"], 0.3, 0.95, 0.0, 1.0)
        col = mix_to(col, "#c98a74", mul(0.22, up))
        chip = maprange(noise(obj, 9.0, 6.0), 0.6, 0.64, 0.0, 1.0)
        chip_e = mul(edge, maprange(noise(obj, 22.0, 4.0), 0.45, 0.55, 0.0, 1.0))
        mx = node("ShaderNodeMath", operation="MAXIMUM")
        L(chip, mx.inputs[0])
        L(chip_e, mx.inputs[1])
        col = mix_to(col, "#6b5a4a", mx.outputs[0])
    elif kind == "stone_rain":
        # Old monument stone: dark rain streaks down from the crown, pale lichen rosettes, damp foot.
        streak = maprange(noise(obj, 1.0, 3.0, (34.0, 34.0, 1.3)), 0.55, 0.72, 0.0, 1.0)
        col = vscale(col, maprange(streak, 0.0, 1.0, 1.0, 0.72))
        vor = node("ShaderNodeTexVoronoi")
        vor.inputs["Scale"].default_value = 26.0
        L(obj, vor.inputs["Vector"])
        spot = mul(maprange(vor.outputs["Distance"], 0.16, 0.08, 0.0, 1.0),
                   maprange(noise(obj, 4.0, 3.0), 0.55, 0.68, 0.0, 1.0))
        col = mix_to(col, "#a9ab86", mul(0.55, spot))
        low = maprange(sep.outputs["Z"], 0.02, 0.22, 1.0, 0.0)
        col = mix_to(col, "#4c5634", mul(0.5, mul(low, maprange(noise(obj, 5.0, 5.0), 0.45, 0.62, 0.0, 1.0))))
    elif kind == "slime":
        # Pile at the waterline: green-brown algae band fading upward, mud below.
        z = sep.outputs["Z"]
        col = mix_to(col, "#2e3a1f", maprange(z, 0.05, 0.18, 0.7, 0.0))
        col = vscale(col, maprange(noise(obj, 1.0, 3.0, (40.0, 40.0, 2.0)), 0.4, 0.7, 0.8, 1.05))
    elif kind == "bark":
        # Old fruit-tree bark: dark furrows between corky plates, grey-green lichen, moss low on trunk and roots.
        col = vscale(col, maprange(noise(obj, 1.0, 4.0, (34.0, 34.0, 4.5)), 0.4, 0.6, 0.58, 1.14))
        vor = node("ShaderNodeTexVoronoi")
        vor.inputs["Scale"].default_value = 18.0
        L(obj, vor.inputs["Vector"])
        spot = mul(maprange(vor.outputs["Distance"], 0.2, 0.08, 0.0, 1.0),
                   maprange(noise(obj, 3.0, 3.0), 0.52, 0.66, 0.0, 1.0))
        col = mix_to(col, "#9aa27e", mul(0.5, spot))
        low = maprange(sep.outputs["Z"], 0.05, 0.6, 1.0, 0.0)
        col = mix_to(col, "#55693a", mul(0.6, mul(low, maprange(noise(obj, 6.0, 5.0), 0.42, 0.6, 0.0, 1.0))))
    elif kind == "petal":
        # Blossom clusters: soft pink-white variation, paler at the sunlit top.
        col = vscale(col, maprange(noise(obj, 22.0, 3.0), 0.3, 0.7, 0.9, 1.07))
        col = mix_to(col, "#fff6f2", mul(0.3, maprange(gsep.outputs["Z"], 0.2, 0.95, 0.0, 1.0)))
    return col


def bake_albedo(ob, mats, kinds, res, samples, unit=1.0, roof_tile=None, vcol=None, dirt=1.0):
    """Bake the dirty albedo (see _albedo_socket) of `ob`; return linear float array (res, res, 3)."""
    for m in mats:
        nt = m.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        em = nt.nodes.new("ShaderNodeEmission")
        em.name = "BAKE_EMIT"
        base = vcol if vcol else bsdf.inputs["Base Color"].default_value
        nt.links.new(_albedo_socket(nt, kinds.get(m.name, "plain"), base, unit, roof_tile, dirt),
                     em.inputs["Color"])
        nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    img_bc = bpy.data.images.new("bake_bc", res, res, alpha=False, float_buffer=True)
    bake_image(ob, mats, img_bc, "EMIT", max(16, samples // 3))
    for m in mats:
        nt = m.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        nt.nodes.remove(nt.nodes["BAKE_EMIT"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return pixels_of(img_bc)[..., :3]


def bake_outdoor(ob, mats, kinds, res, samples, unit=1.0, roof_tile=None, ao_distance=None, ao_strength=0.82, vcol=None,
                 dirt=1.0):
    """Bake dirty albedo x AO for `ob` (all `mats`), return sRGB float array (res, res, 3).
    kinds: {material name: kind} (missing = 'plain'). vcol: colour attribute name used as base instead."""
    scene = bpy.context.scene
    if ao_distance is not None:
        scene.world.light_settings.distance = ao_distance
    bc = bake_albedo(ob, mats, kinds, res, samples, unit, roof_tile, vcol, dirt)
    img_ao = bpy.data.images.new("bake_ao", res, res, alpha=False, float_buffer=True)
    img_ao.colorspace_settings.name = "Non-Color"
    bake_image(ob, mats, img_ao, "AO", samples)
    ao = blur(pixels_of(img_ao)[..., 0], max(1, res // 1024))
    occ = 1.0 - ao_strength * (1.0 - np.clip(ao, 0, 1)) ** 1.1
    return lin_to_srgb(bc * occ[..., None])


def split_by_material(ob, groups):
    """Split `ob` into objects by material: groups = {new object name: [material names]}.
    Faces whose material is in no group stay on `ob`. Returns {name: object}."""
    out = {}
    names = [m.name for m in ob.data.materials]
    for gname, mnames in groups.items():
        idx = {names.index(n) for n in mnames if n in names}
        if not idx:
            continue
        bm_ = bmesh.new()
        bm_.from_mesh(ob.data)
        bmesh.ops.delete(bm_, geom=[f for f in bm_.faces if f.material_index not in idx], context="FACES")
        me = bpy.data.meshes.new(gname)
        bm_.to_mesh(me)
        bm_.free()
        o = bpy.data.objects.new(gname, me)
        bpy.context.scene.collection.objects.link(o)
        for m in ob.data.materials:
            me.materials.append(m)
        out[gname] = o
        bm_ = bmesh.new()
        bm_.from_mesh(ob.data)
        bmesh.ops.delete(bm_, geom=[f for f in bm_.faces if f.material_index in idx], context="FACES")
        bm_.to_mesh(ob.data)
        bm_.free()
    return out


def kit_object(name, chunks, mats, sharp_deg=32):
    """Mesh from three.js kit dumps: chunks = [(pos list, col list, material index, x offset)].
    three (x, y, z) -> Blender (x, -z, y); linear vertex colours go to corner attribute 'Col'.
    Welds the per-triangle vertices and marks edges sharper than `sharp_deg` so flat faces share
    vertices but keep their crisp look."""
    verts, faces, cols, mat_idx = [], [], [], []
    for pos, col, mi, dx in chunks:
        p = np.array(pos, dtype=np.float64).reshape(-1, 3)
        base = len(verts)
        verts.extend((x + dx, -z, y) for (x, y, z) in p)
        cols.extend(np.array(col, dtype=np.float32).reshape(-1, 3).tolist())
        for t in range(len(p) // 3):
            faces.append((base + 3 * t, base + 3 * t + 1, base + 3 * t + 2))
            mat_idx.append(mi)
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set("material_index", mat_idx)
    ca = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    rgba = np.concatenate([np.array(cols, dtype=np.float32), np.ones((len(cols), 1), dtype=np.float32)], axis=1)
    ca.data.foreach_set("color", rgba.ravel())
    bm_ = bmesh.new()
    bm_.from_mesh(me)
    bmesh.ops.remove_doubles(bm_, verts=bm_.verts, dist=1e-5)
    lim = math.radians(sharp_deg)
    for e in bm_.edges:
        if len(e.link_faces) != 2 or e.link_faces[0].normal.angle(e.link_faces[1].normal, 0.0) > lim:
            e.smooth = False
    for f in bm_.faces:
        f.smooth = True
    bm_.to_mesh(me)
    bm_.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def ground_plane(center, size, z=-0.002):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(center[0], center[1], z))
    g = bpy.context.active_object
    g.scale = (size[0], size[1], 1)
    g.name = "BakeGround"
    return g
