"""
Air Mancur Plaza (Peta, tahap 3 ke atas: lengan patung sudah kembali)
versi Blender: fondasi batu segi delapan dua undak, kolam segi delapan
berlis dengan blok sudut berukir, garis ukir dan panel depan bermotif
bunga aprikot (tanpa tulisan), dasar kolam dengan noda garis air, tiang
tengah berlis, patung berkerudung abstrak (tanpa wajah, seperti versi
lama) yang mengangkat kedua tangan, dua bangku batu, dua tiang lentera
(bola lampunya tetap di kode), cincin paving dan pijakan ke arah lorong.

Air, tetesan, riak, koin, teratai, lumut, bunga, bola lentera, cangkir
teh dan efek lain tetap di kode (PetaAirMancur), juga tahap 1-2.

Satuan = grup PetaAirMancur (tiga.js lokal). Koordinat three.js
(x, y, z) -> Blender (x, -z, y).

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/airmancur.py -- \
      [--out public/models] [--res 1024] [--samples 128] [--preview <folder>]
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import (  # noqa: E402
    TAU, arg, bake_material, bake_outdoor, box, clear_scene, export_glb, face, ground_plane, lathe, make_mat,
    render_previews, save_webp, seg_box, setup_cycles, to_object, tris, unwrap,
)

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 1024))
SAMPLES = int(arg("--samples", 128))
PREVIEW = arg("--preview", "")
os.makedirs(OUT, exist_ok=True)
rng = random.Random(3500)
scene = clear_scene()

MATS = [
    make_mat("Stone", "#7a6a56"), make_mat("StoneRim", "#8a7a64"), make_mat("StoneDark", "#5e5040"),
    make_mat("Paving", "#857462"), make_mat("PavingAlt", "#7c6d5b"), make_mat("Statue", "#7a6a56"),
    make_mat("BasinFloor", "#3a3026"), make_mat("Iron", "#2e2620", 0.6, 0.3), make_mat("Wood", "#5a4838"),
]
M = {m.name: i for i, m in enumerate(MATS)}
KINDS = {"Stone": "stone", "StoneRim": "stone", "StoneDark": "stone", "Paving": "stone", "PavingAlt": "stone",
         "Statue": "stone", "BasinFloor": "stone", "Iron": "metal", "Wood": "wood_h"}
bm = bmesh.new()


def T(x, y, z):
    return Vector((x, -z, y))


def b3(c, s, mat, rot_y=0.0):
    return box(bm, T(*c), (s[0], s[2], s[1]), M[mat], rot_z=rot_y)


def octa_ring(y, r, phase=0.0):
    return [bm.verts.new(T(math.cos(phase + TAU * k / 8) * r, y, math.sin(phase + TAU * k / 8) * r)) for k in range(8)]


def octa_loft(profile, mat, phase=0.0, cap_top=False, cap_bottom=False):
    """Octagonal solid of revolution from [(r, y)] (flat faces, sharp)."""
    rings = [octa_ring(y, r, phase) for (r, y) in profile]
    made = []
    for a, b in zip(rings, rings[1:]):
        for k in range(8):
            k2 = (k + 1) % 8
            made.append(face(bm, [a[k], a[k2], b[k2], b[k]], M[mat]))
    if cap_bottom:
        made.append(face(bm, list(reversed(rings[0])), M[mat]))
    if cap_top:
        made.append(face(bm, rings[-1], M[mat]))
    return rings, made


PH = math.pi / 8   # octagon phase: flats face +-x and +-z (front panel on a flat)


# --------------------------------------------------------------------------
def foundation():
    octa_loft([(1.42, 0.0), (1.42, 0.03), (1.38, 0.05)], "StoneDark", PH, cap_top=True)
    octa_loft([(1.2, 0.05), (1.2, 0.075), (1.17, 0.085)], "Stone", PH, cap_top=True)


def basin():
    # Outer wall: plinth, belly, moulded lip; inner wall back down to the floor.
    # Rim at 0.355 so the code-side water (surface up to y 0.31) sits inside the basin.
    prof = [(1.08, 0.085), (1.08, 0.1), (1.05, 0.115), (1.03, 0.3), (1.06, 0.315), (1.07, 0.335),
            (1.05, 0.355), (0.97, 0.355), (0.95, 0.345), (0.95, 0.175)]
    rings, _ = octa_loft(prof, "StoneRim", PH)
    # Inner apothem 0.95 * cos(22.5 deg) = 0.878 > water disc radius 0.85.
    octa_loft([(0.95, 0.175), (0.0001, 0.175)], "BasinFloor", PH)
    # Corner blocks at the octagon vertices, carved with a groove.
    for k in range(8):
        a = PH + TAU * k / 8
        cx, cz = math.cos(a) * 1.0, math.sin(a) * 1.0
        b3((cx, 0.375, cz), (0.13, 0.05, 0.13), "StoneRim", rot_y=-a)
        b3((cx, 0.405, cz), (0.09, 0.012, 0.09), "Stone", rot_y=-a)
    # Engraved line just under the lip (a thin dark band).
    octa_loft([(1.032, 0.27), (1.032, 0.278)], "StoneDark", PH)
    # Front panel (faces +z): recessed frame with an apricot blossom carving, no text.
    zf = 1.03 * math.cos(math.pi / 8) + 0.004
    b3((0, 0.19, zf), (0.42, 0.075, 0.012), "StoneDark")
    b3((0, 0.19, zf + 0.008), (0.36, 0.055, 0.006), "Stone")
    for k in range(5):
        a = TAU * k / 5 + math.pi / 2
        lathe(bm, [(0.0001, 0.0), (0.011, 0.0), (0.009, 0.006), (0.0001, 0.007)],
              T(math.cos(a) * 0.012, 0.19 + math.sin(a) * 0.012, zf + 0.011), M["StoneRim"], segs=8, axis=(0, -1, 0))


def pedestal():
    octa_loft([(0.3, 0.175), (0.3, 0.21), (0.27, 0.23), (0.25, 0.25), (0.23, 0.62), (0.21, 0.64), (0.24, 0.66),
               (0.26, 0.69), (0.26, 0.72), (0.0001, 0.72)], "Stone", PH + math.pi / 8)


def statue():
    """Abstract hooded robed figure (no face), arms raised offering water. Pedestal top y = 0.72."""
    y0 = 0.72
    # Robe: flared hem with fold ripples, waist, shoulders, then a hood closing over the top.
    rings = []
    prof = [(0.2, 0.0), (0.205, 0.03), (0.17, 0.12), (0.135, 0.24), (0.12, 0.3), (0.14, 0.36), (0.16, 0.4),
            (0.15, 0.43), (0.1, 0.46), (0.085, 0.5), (0.09, 0.56), (0.075, 0.61), (0.045, 0.645), (0.0001, 0.66)]
    segs = 28
    for (r, h) in prof:
        ring = []
        for i in range(segs):
            a = TAU * i / segs
            fold = 1.0 + (0.07 * math.sin(a * 7 + 0.6) + 0.04 * math.sin(a * 11)) * max(0.0, 1.0 - h / 0.3)
            hood = 1.0 + (0.12 * max(0.0, -math.sin(a)) if h > 0.44 else 0.0)        # hood drapes back (-z)
            ring.append(bm.verts.new(T(math.cos(a) * r * fold * hood, y0 + h, math.sin(a) * r * fold * hood * 0.92)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(segs):
            i2 = (i + 1) % segs
            face(bm, [a[i], b[i], b[i2], a[i2]], M["Statue"], smooth=True)
    face(bm, list(rings[0]), M["Statue"])
    # Hood opening: a shallow dark recess on the front, no features.
    lathe(bm, [(0.0001, 0.0), (0.05, 0.0), (0.045, 0.012), (0.0001, 0.016)], T(0, y0 + 0.53, 0.068),
          M["StoneDark"], segs=14, axis=(0, -1, 0.15))
    # Arms: sleeves from the shoulders, rising up and out; open cupped hands.
    for s in (-1, 1):
        sh = T(s * 0.13, y0 + 0.39, 0.0)
        el = T(s * 0.25, y0 + 0.52, 0.03)
        hd = T(s * 0.31, y0 + 0.67, 0.05)
        lathe(bm, [(0.055, 0.0), (0.05, (el - sh).length)], sh, M["Statue"], segs=10, axis=(el - sh).normalized(), cap=True)
        lathe(bm, [(0.054, 0.0), (0.05, 0.03), (0.038, (hd - el).length)], el, M["Statue"], segs=10,
              axis=(hd - el).normalized(), cap=True)
        lathe(bm, [(0.0001, -0.01), (0.032, -0.005), (0.045, 0.015), (0.04, 0.025), (0.026, 0.012), (0.0001, 0.008)],
              hd, M["Statue"], segs=10, axis=Vector((-s * 0.25, 0, 1)).normalized())


def bench(angle, r):
    cx, cz = math.cos(angle) * r, math.sin(angle) * r
    rot = angle + math.pi / 2
    ca, sa = math.cos(rot), math.sin(rot)

    def P(lx, lz):
        return (cx + lx * ca + lz * sa, cz - lx * sa + lz * ca)
    # Slab seat with a chamfered lip on two stone legs.
    x, z = P(0, 0)
    b3((x, 0.185, z), (0.74, 0.07, 0.24), "StoneRim", rot_y=-rot)
    b3((x, 0.145, z), (0.7, 0.012, 0.21), "StoneDark", rot_y=-rot)
    for lx in (-0.26, 0.26):
        x, z = P(lx, 0)
        b3((x, 0.07, z), (0.09, 0.14, 0.19), "Stone", rot_y=-rot)
        b3((x, 0.01, z), (0.12, 0.02, 0.22), "StoneDark", rot_y=-rot)


def lantern_post(angle, r):
    x, z = math.cos(angle) * r, math.sin(angle) * r
    lathe(bm, [(0.0001, 0.0), (0.1, 0.0), (0.1, 0.05), (0.075, 0.07), (0.07, 0.12), (0.0001, 0.12)], T(x, 0, z), M["Stone"], segs=8)
    lathe(bm, [(0.038, 0.12), (0.032, 0.8), (0.045, 0.81), (0.045, 0.82)], T(x, 0, z), M["Iron"], segs=10, cap=True)
    # Cup that holds the code-side globe (globe centre y 0.92, r 0.08), with four arms up to the roof.
    b3((x, 0.83, z), (0.16, 0.03, 0.16), "Iron")
    for k in range(4):
        a = TAU * k / 4 + math.pi / 4
        p0 = T(x + math.cos(a) * 0.075, 0.845, z + math.sin(a) * 0.075)
        p1 = T(x + math.cos(a) * 0.085, 0.985, z + math.sin(a) * 0.085)
        seg_box(bm, p0, p1, 0.012, 0.012, M["Iron"])
    lathe(bm, [(0.0001, 0.0), (0.115, 0.0), (0.105, 0.012), (0.04, 0.07), (0.012, 0.09), (0.02, 0.105), (0.0001, 0.12)],
          T(x, 0.985, z), M["Iron"], segs=8)


def paving():
    # Ring of flat stones around the basin + the path stub east to the lorong.
    for i in range(16):
        a = TAU * i / 16 + 0.1
        r = 1.5 + rng.uniform(-0.04, 0.04)
        w = rng.uniform(0.3, 0.36)
        lathe(bm, [(0.0001, 0.0), (w / 2, 0.0), (w / 2 * 0.96, 0.03), (w / 2 * 0.82, 0.045), (0.0001, 0.05)],
              T(math.cos(a) * r, -0.01, math.sin(a) * r), M[rng.choice(["Paving", "PavingAlt"])], segs=7)
    for (x, z, r) in [(1.95, 0.2, 0.22), (2.4, 0.5, 0.2), (2.8, 0.12, 0.24), (3.25, 0.42, 0.2)]:
        lathe(bm, [(0.0001, 0.0), (r, 0.0), (r * 0.96, 0.03), (r * 0.8, 0.045), (0.0001, 0.05)],
              T(x, -0.01, z), M[rng.choice(["Paving", "PavingAlt"])], segs=8)


foundation()
basin()
pedestal()
statue()
for a in (0.0, math.pi):
    bench(a, 1.85)
for a in (math.pi * 0.25, math.pi * 1.25):
    lantern_post(a, 1.55)
paving()

ob = to_object(bm, "Body", MATS)
print("@@STATS@@", tris(ob), "tris")
ground = ground_plane((0, 0), (9, 9))

unwrap(ob, angle=60, margin=0.003)
setup_cycles(margin=6)
srgb = bake_outdoor(ob, MATS, KINDS, RES, SAMPLES, unit=0.5, ao_distance=0.3, ao_strength=0.7)
out_img = save_webp(srgb, os.path.join(OUT, "airmancur.webp"), 82)
bpy.data.objects.remove(ground, do_unlink=True)
bake_material(ob, out_img)

if PREVIEW:
    shots = {
        "front": ((0, 1.2, 3.4), (0, 0.6, 0), 30),
        "three4": ((2.6, 1.8, 2.6), (0, 0.5, 0), 30),
        "statue": ((0.5, 1.15, 1.2), (0, 1.05, 0), 26),
        "eye": ((-1.2, 0.9, 2.4), (0, 0.6, 0), 24),
    }
    render_previews(PREVIEW, "airmancur", {k: (tuple(T(*a)), tuple(T(*b)), f) for k, (a, b, f) in shots.items()})

export_glb({"Body"}, os.path.join(OUT, "airmancur.glb"))
