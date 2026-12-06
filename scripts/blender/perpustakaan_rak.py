"""
Rak buku Perpustakaan (petak r2, keadaan pulih), dimodel di Blender dengan
standar arsip.py: sepuluh rak terbuka dan ±820 buku hiasan.

- Rak: tiang samping berpanel timbul di sisi luar, pilaster depan dengan tiga
  alur (reeded), papan tingkat dengan bibir depan bertepi tumpul dan tempat
  label kuningan berkartu, panel belakang dari papan vertikal bercelah,
  mahkota bertingkat dengan lis cekung (cove) dan gigi balok (dentil), alas
  kaki bertingkat yang turun sampai lantai.
- Buku: dua sampul tipis, balok halaman krem yang sedikit masuk, punggung
  melengkung, sebagian buku tua dengan rusuk timbul di punggung, pita judul
  emas/perak. Posisi, ukuran, warna, buku rebah dan buku miring diambil dari
  tata letak yang sama dengan halaman (src/components/taman/r2/shelfLayout.js,
  diekspor oleh scripts/blender/tools/export_r2.mjs).

Hasil: perpustakaan-rak.glb/.webp (rangka) dan perpustakaan-buku.glb/.webp
(buku), masing-masing satu atlas warna kotor x AO. Di halaman keduanya tetap
disinari lampu real-time (meshStandardMaterial + map).

Koordinat = koordinat ruangan three.js (meter). three (x, y, z) -> Blender (x, -z, y).

Jalankan dari akar repo:
  npx esbuild scripts/blender/tools/export_r2.mjs --bundle --platform=node --format=esm \\
      --outfile=<tmp>/export_r2.mjs && node <tmp>/export_r2.mjs <tmp>/r2_shelves.json
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/perpustakaan_rak.py -- \\
      --layout <tmp>/r2_shelves.json --exposure <shell exposure> [--out public/models] [--res 2048] \\
      [--samples 256] [--preview <folder>]
"""
import json
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relief import add_relief  # noqa: E402
from town_kit import (  # noqa: E402
    arg, bake_albedo, bake_image, bake_material, blur, clear_scene, export_glb, face, lin_to_srgb, make_mat,
    pixels_of, render_previews, save_webp, setup_cycles, tris, unwrap,
)
from r2_lights import add_lights, tone  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 256))
EXPOSURE = float(arg("--exposure", 0.5))   # = the shell bake's @@EXPOSURE@@ (perpustakaan.py)
PREVIEW = arg("--preview", "")
LAYOUT = arg("--layout", "")
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402

SPINES = ['#8a2030', '#a83040', '#3a6048', '#2a5a4a', '#3a4878', '#2a3a68', '#c8a060', '#a87030', '#7a3858',
          '#5a3858', '#4a7858', '#a85040', '#d4b890', '#3a6878', '#6a4830', '#7a5840']
K.PAL.update({
    "RakX": ("#5a3a25", "wood_h"), "RakY": ("#5a3a25", "wood_y"), "RakV": ("#5a3a25", "wood_v"),
    "RakDarkX": ("#4a2e1c", "wood_h"), "RakDarkY": ("#4a2e1c", "wood_y"),
    "BackPlank": ("#3a2418", "wood_v"), "BackVoid": ("#1e120b", "plain"),
    "Paper": ("#e6d6b4", "plain"), "PaperOld": ("#d8c49c", "plain"),
    "Gold": ("#d4b060", "metal"), "Silver": ("#b8a890", "metal"),
})
for i, h in enumerate(SPINES):
    K.PAL[f"Bk{i}"] = (h, "cloth")
BOOK_MAT = {h: f"Bk{i}" for i, h in enumerate(SPINES)}
PART = K.HOUSE            # face layer: 0 = frame, 1 = books


def frame_of(mat):
    """Fr from a three.js-space 4x4 matrix (columns = local axes)."""
    return Fr(mat.translation.copy(), mat.col[0].xyz.copy(), mat.col[1].xyz.copy(), mat.col[2].xyz.copy())


def T(x, y, z):
    return Matrix.Translation(Vector((x, y, z)))


def wood(ex, prefix="Rak"):
    """Material whose grain runs along the local axis `ex` (world three.js direction)."""
    return f"{prefix}X" if abs(ex.x) >= abs(ex.z) else f"{prefix}Y"


def tag(n0, part):
    for f in bm.faces[n0:]:
        f[PART] = part


# --------------------------------------------------------------------------
# Shelf frame
# --------------------------------------------------------------------------
SIDE, BACK, BOARD, PLINTH = 0.06, 0.04, 0.04, 0.08


def shelf(s, rng):
    w, h, d = s["w"], s["h"], s["d"]
    M = T(*s["pos"]) @ Matrix.Rotation(s["rot"][1], 4, "Y") @ Matrix.Rotation(s["rot"][2], 4, "Z")
    F = frame_of(M)
    along = wood(F.ex)
    across = wood(F.ez)
    inner = w - SIDE * 2
    floor_y = -s["pos"][1]          # local y of the room floor

    # Back: dark backing, then vertical planks with hairline gaps.
    F.box((0, 0, -d / 2 + 0.008), (inner, h, 0.016), "BackVoid", front=True)
    n = max(4, round(inner / 0.15))
    pw = inner / n
    for i in range(n):
        x = -inner / 2 + pw * (i + 0.5)
        F.box((x, 0, -d / 2 + 0.016 + 0.012), (pw - 0.006, h - 0.002, 0.024), "BackPlank", front=True)

    # Sides: stile with a raised, bevelled panel on the outer face; reeded pilaster on the front edge.
    for sg in (-1, 1):
        x = sg * (w / 2 - SIDE / 2)
        F.box((x, 0, 0), (SIDE, h, d), "RakV", bevel=0.006)
        side_fr = Fr(F.p(sg * w / 2, 0, 0), -F.ez * sg, F.ey, F.ex * sg)
        side_fr.box((0, 0, 0.006), (d - 0.14, h - 0.32, 0.012), "RakV", bevel=0.006, front=True)
        side_fr.box((0, 0, 0.0035), (d - 0.1, h - 0.28, 0.007), "RakDarkY" if across.endswith("Y") else "RakDarkX",
                    front=True)
        px = x
        pil = Fr(F.p(px, 0, d / 2), F.ex, F.ey, F.ez)
        pil.box((0, 0, 0.007), (0.078, h - 0.04, 0.014), "RakV", bevel=0.004, front=True)
        y0, y1 = -h / 2 + 0.14, h / 2 - 0.12
        for k in (-1, 0, 1):
            a = pil.p(k * 0.021, y0, 0.014)
            b = pil.p(k * 0.021, y1, 0.014)
            tlathe([(0.0065, 0.0), (0.0065, (b - a).length)], a, (b - a).normalized(), "RakV", segs=6)
        # pilaster capital and base blocks
        pil.box((0, y1 + 0.03, 0.012), (0.092, 0.05, 0.024), "RakV", bevel=0.006, front=True)
        pil.box((0, y0 - 0.03, 0.012), (0.092, 0.06, 0.024), "RakV", bevel=0.006, front=True)

    # Boards with a rounded front lip; a brass label holder on each middle level of the long shelves.
    for k, y in enumerate(s["boards"]):
        F.box((0, y, BACK / 2), (inner, BOARD, d - BACK), along, bevel=0.004)
        if 0 < k < len(s["boards"]) - 1:
            F.box((0, y - 0.004, d / 2 - 0.012), (inner, 0.05, 0.024), along, bevel=0.008)
            if w > 2.5 and k % 2 == 1:
                for cx in (-inner / 4, inner / 4):
                    lab = Fr(F.p(cx, y - 0.004, d / 2), F.ex, F.ey, F.ez)
                    lab.box((0, 0, 0.002), (0.075, 0.032, 0.004), "Brass", front=True)
                    lab.box((0, 0, 0.0045), (0.058, 0.02, 0.002), "Paper", front=True)

    # Crown: frieze, dentils, cove that returns along both ends, cap.
    top = h / 2
    F.box((0, top + 0.015, 0.01), (w + 0.04, 0.03, d + 0.02), along, bevel=0.005)
    for x in [-(w / 2 - 0.05) + i * 0.055 for i in range(int((w - 0.1) / 0.055) + 1)]:
        F.box((x, top - 0.018, d / 2 + 0.008), (0.026, 0.03, 0.016), along, front=True)
    rows = []
    for j in range(5):
        t = j / 4
        o = 0.05 * (1 - math.cos(t * math.pi / 2))
        yy = top + 0.03 + 0.05 * math.sin(t * math.pi / 2)
        hx, zf, zb = w / 2 + 0.02 + o, d / 2 + 0.02 + o, -d / 2
        rows.append([F.p(-hx, yy, zb), F.p(-hx, yy, zf), F.p(hx, yy, zf), F.p(hx, yy, zb)])
    for j in range(4):
        grid(rows[j], rows[j + 1], along, F.ez + F.ey, smooth=True)
    F.box((0, top + 0.095, 0.035), (w + 0.16, 0.03, d + 0.1), along, bevel=0.008)
    if w > 2.5:
        # small carved cartouche in the middle of the frieze
        F.box((0, top + 0.15, 0.0), (0.42, 0.09, 0.05), along, bevel=0.012)
        blob(F.p(0, top + 0.2, 0.0), 0.04, "RakV", rng, squash=(1.6, 0.8, 0.6), sub=1, rough=0.05)

    # Plinth down to the floor: recessed toe, stepped base moulding.
    base_top = -h / 2 + PLINTH
    hgt = base_top - floor_y
    if hgt > 0.01:
        F.box((0, floor_y + hgt / 2, 0.005), (w - 0.02, hgt, d - 0.01), along, bevel=0.004)
        F.box((0, floor_y + 0.03, 0.012), (w + 0.01, 0.06, d + 0.02), along, bevel=0.006)
        F.box((0, base_top - 0.012, 0.018), (w + 0.02, 0.024, d + 0.036), along, bevel=0.008)


# --------------------------------------------------------------------------
# Books
# --------------------------------------------------------------------------
def book(F, b, rng):
    bw, bh, bd = b["sx"], b["sy"], b["sz"]
    MB = F_M @ T(b["x"], b["y"], b["z"]) @ Matrix.Rotation(b["ry"], 4, "Y") @ Matrix.Rotation(b["rz"], 4, "Z")
    B_ = frame_of(MB)
    mat = BOOK_MAT.get(b["color"], "Bk14")
    lying = bh < bw                      # stacked flat (sy is the thickness)
    c = min(0.006, max(0.0025, (bh if lying else bw) * 0.07))
    if lying:
        # flat book: covers top/bottom, spine towards +z
        B_.box((0, bh / 2 - c / 2, -0.002), (bw, c, bd - 0.004), mat)
        B_.box((0, -bh / 2 + c / 2, -0.002), (bw, c, bd - 0.004), mat)
        B_.box((0, 0, -0.004), (bw - 0.01, bh - 2 * c, bd - 0.012), "PaperOld" if rng.random() < 0.3 else "Paper")
        B_.box((0, 0, bd / 2 - 0.005), (bw, bh - 0.002, 0.012), mat, bevel=0.003)
        return
    # One extruded profile: cover sides, rounded spine at +z, fore-edge (paper) at the back; paper top.
    bulge = min(0.012, bw * 0.16)
    zs = bd / 2 - 0.006
    zb = -bd / 2
    prof = [(-bw / 2, zb)]
    for j in range(5):
        a = math.pi * j / 4
        prof.append((-bw / 2 * math.cos(a), zs + bulge * math.sin(a)))
    prof.append((bw / 2, zb))
    lo = [bm.verts.new(B(B_.p(x, -bh / 2, z))) for x, z in prof]
    hi = [bm.verts.new(B(B_.p(x, bh / 2, z))) for x, z in prof]
    mi = M(mat)
    sides = [face(bm, [lo[j], lo[j + 1], hi[j + 1], hi[j]], mi, smooth=0 < j < len(prof) - 2)
             for j in range(len(prof) - 1)]
    if sides[3].normal.dot(R(B_.ez)) < 0:          # spine middle face must point forward
        for f in sides:
            f.normal_flip()
    top = face(bm, hi[::-1], M("PaperOld" if rng.random() < 0.3 else "Paper"))
    if top.normal.dot(R(B_.ey)) < 0:
        top.normal_flip()
    # leaning books show their underside
    if abs(b["rz"]) > 0.05:
        bot = face(bm, lo, mi)
        if bot.normal.dot(R(-B_.ey)) < 0:
            bot.normal_flip()
    # old leather bindings: raised bands across the spine
    if bw > 0.055 and rng.random() < 0.32:
        for t in (-0.32, -0.1, 0.12):
            B_.box((0, t * bh, zs + bulge * 0.85), (bw * 0.86, 0.007, 0.008), mat, front=True)


# --------------------------------------------------------------------------
data = json.load(open(LAYOUT))
rng = random.Random(2202)
for s in data["shelves"]:
    n0 = len(bm.faces)
    shelf(s, rng)
    bm.faces.ensure_lookup_table()
    tag(n0, 0)
    F_M = T(*s["pos"]) @ Matrix.Rotation(s["rot"][1], 4, "Y") @ Matrix.Rotation(s["rot"][2], 4, "Z")
    F = frame_of(F_M)
    n0 = len(bm.faces)
    for b in s["deco"]:
        book(F, b, rng)
    for bd in s["bands"]:
        m = "Gold" if bd["color"].lower() == "#d4b060" else "Silver"
        F.box((bd["x"], bd["y"], bd["z"] + 0.004), (bd["sx"], 0.045, 0.004), m, front=True)
    bm.faces.ensure_lookup_table()
    tag(n0, 1)
    print("@@SHELF@@", s["key"], len(s["deco"]), "books")

me = bpy.data.meshes.new("All")
bm.to_mesh(me)
bm.free()
for m in MATS:
    me.materials.append(m)


def split(part, name):
    b2 = bmesh.new()
    b2.from_mesh(me)
    lay = b2.faces.layers.int.get("house")
    bmesh.ops.delete(b2, geom=[f for f in b2.faces if f[lay] != part], context="FACES")
    b2.faces.layers.int.remove(lay)
    m2 = bpy.data.meshes.new(name)
    b2.to_mesh(m2)
    b2.free()
    o = bpy.data.objects.new(name, m2)
    scene.collection.objects.link(o)
    for m in MATS:
        m2.materials.append(m)
    return o


rak = split(0, "Rak")
buku = split(1, "Buku")
for o in (rak, buku):
    print("@@STATS@@", o.name, tris(o), "tris", len(o.data.vertices), "verts")
if arg("--stats", ""):
    raise SystemExit

# Lit bake, like the shell (perpustakaan.py): the shell geometry bounces light, the same Cycles lamps,
# dirty albedo x (direct + indirect diffuse), same exposure and shoulder. The page shows the result unlit.
bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, "perpustakaan.glb"))
bounce = make_mat("ShellBounce", "#6e4e38", 1.0)
shell = [o for o in bpy.context.selected_objects if o.type == "MESH"]
for o in shell:
    o.data.materials.clear()
    o.data.materials.append(bounce)
LIGHTS = add_lights(scene)
cyc = setup_cycles(margin=4)
cyc.max_bounces = 6
cyc.diffuse_bounces = 4
for o, name in ((rak, "perpustakaan-rak"), (buku, "perpustakaan-buku")):
    unwrap(o, angle=60, margin=0.0012)
    bc = bake_albedo(o, MATS, K.KINDS, RES, 48, unit=0.4)
    img_l = bpy.data.images.new(f"light_{name}", RES, RES, alpha=False, float_buffer=True)
    add_relief(MATS, K.KINDS)  # grain, pores and weave catch the baked light (relief.py)
    bake_image(o, MATS, img_l, "DIFFUSE", SAMPLES, pass_filter={"DIRECT", "INDIRECT"})
    light = blur(pixels_of(img_l)[..., :3], max(1, RES // 1024))
    srgb = lin_to_srgb(tone(bc * light, EXPOSURE))
    img = save_webp(srgb, os.path.join(OUT, f"{name}.webp"), 82)
    bake_material(o, img)
for o in LIGHTS + shell:
    bpy.data.objects.remove(o, do_unlink=True)

if PREVIEW:
    for o in (rak, buku):
        o.data.materials[0].use_backface_culling = True
    render_previews(PREVIEW, "rak", {
        "north": ((0, -2.5, 1.6), (0, 8.6, 1.4), 30),
        "nw_close": ((-4.0, 6.6, 1.5), (-4.6, 8.6, 1.2), 30),
        "east": ((2.0, -1.0, 1.6), (6.5, -2, 1.3), 32),
        "crown": ((-3.2, 6.9, 3.0), (-4.5, 8.5, 2.9), 26),
    }, sun=False, world=(0.62, 0.54, 0.46))

export_glb({"Rak"}, os.path.join(OUT, "perpustakaan-rak.glb"))
export_glb({"Buku"}, os.path.join(OUT, "perpustakaan-buku.glb"))
