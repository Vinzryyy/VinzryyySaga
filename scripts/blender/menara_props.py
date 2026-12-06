"""
Properti halaman Menara Jam (petak r4, keadaan pulih), dimodel di Blender
dengan standar arsip.py, menggantikan versi primitif dari kode
(components/taman/menara/Props.jsx):

torii myōjin (dai-ishi granit, kamebara hitam, tiang miring ke dalam, nuki
tembus dengan kusabi, gakuzuka, shimaki dan kasagi melengkung bertutup,
plakat berbingkai emas dengan lambang aprikot), lentera batu kasuga (umpak
dengan kelopak teratai, tiang berfushi, dudukan, rumah api bertiang enam
dengan ambang dan panel bawah, atap segi enam dengan warabi melengkung,
hōju, lumut), tsukubai (batu alam tidak rata dengan mangkuk, batu pijak
dan batu samping, hamparan kerikil, pancuran bambu dengan penyangga
bercabang, gayung bambu), shishi-odoshi (rangka bambu, pipa pengisi, batu
pukul, kolam batu; tabungnya mesh terpisah supaya tetap beranimasi dari
kode), bangku teh (shōgi) berpapan dengan kain mōsen merah dan payung
wagasa tertutup yang bersandar, rak omikuji beratap dengan kertas yang
diikat simpul, sapu lidi bergagang bambu, dan kotak persembahan berkisi
dengan pita dan siku emas.

Tetap di kode: cahaya rumah api lentera, air tsukubai, tetesan dan riak,
semburan air shishi-odoshi, kelopak berguguran, semua lampu.

Halaman ini di luar ruangan dengan matahari senja real-time, jadi yang
dipanggang hanya warna kotor x AO (bake_outdoor, seperti gerbang.py);
modelnya disinari matahari halaman. Tiap properti diekspor sebagai mesh
sendiri dalam koordinat lokal grupnya di Props.jsx, jadi posisi, putaran
dan lingkaran tabrakan halaman tidak berubah. Lentera dimodel pada skala
akhirnya (1,65 x kit), bangku pada 1,3 x.

Koordinat = three.js (meter). three (x, y, z) -> Blender (x, -z, y).

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/menara_props.py -- \\
      [--out public/models] [--res 2048] [--samples 128] [--stats 1]
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import (  # noqa: E402
    arg, bake_material, bake_outdoor, clear_scene, export_glb, face, ground_plane, save_webp, setup_cycles,
    tris, unwrap,
)

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 2048))
SAMPLES = int(arg("--samples", 128))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403

K.PAL.update({
    "Vermilion": ("#c4442c", "plain"), "Kuro": ("#211b17", "plain"), "Board": ("#2a2018", "wood_v"),
    "Gilt": ("#b48a3c", "metal"), "GiltLight": ("#d2a24c", "metal"),
    "Granite": ("#7a746a", "stone"), "GraniteRoof": ("#6a655c", "stone"), "GraniteBase": ("#8a8478", "stone"),
    "Moss": ("#5f6e3c", "stone"), "BasinStone": ("#857e72", "stone"), "Rock0": ("#6f695e", "stone"),
    "Rock1": ("#8f887b", "stone"), "Pebble": ("#5a564e", "stone"), "PebbleL": ("#77736a", "stone"),
    "Bamboo": ("#8a9a52", "plain"), "BambooNode": ("#6c7a3e", "plain"), "BambooTube": ("#93a258", "plain"),
    "BambooDry": ("#b3a06a", "plain"), "BambooDryNode": ("#95834f", "plain"), "Pivot": ("#6d5a3a", "wood_h"),
    "Ladle": ("#b8a46e", "wood_y"), "RackV": ("#5e4630", "wood_v"), "RackH": ("#5e4630", "wood_h"),
    "RackDark": ("#4a3726", "wood_h"), "Rope": ("#cbb68a", "cloth"),
    "RackWorn": ("#4a3524", "wood_v"), "Coin": ("#b08a4a", "metal"), "Coin5": ("#c9a04f", "metal"),
    "BoxWorn": ("#8a6a48", "wood_h"), "Ink": ("#2a2018", "plain"),
    "Paper0": ("#f4efe4", "plain"), "Paper1": ("#e6dfcf", "plain"), "PaperOld": ("#e9d7c6", "plain"),
    "BenchH": ("#6a4630", "wood_h"), "BenchV": ("#3e281a", "wood_v"), "BenchZ": ("#5a3a26", "wood_y"),
    "Mosen": ("#a8282a", "cloth"), "Wagasa": ("#8f2c26", "cloth"), "WagasaBand": ("#e8d9b0", "plain"),
    "Handle": ("#3b2a1c", "wood_v"), "Rattan": ("#7a5a34", "cloth"),
    "Twig": ("#9c7f4c", "plain"), "TwigDark": ("#7e6438", "plain"), "Binding": ("#5a4024", "cloth"),
    "BoxH": ("#6a4a2c", "wood_h"), "BoxV": ("#6a4a2c", "wood_v"), "BoxDark": ("#4f3720", "wood_h"),
    "Slat": ("#7a5634", "wood_h"),
})


# --------------------------------------------------------------------------
# props, each in its Props.jsx group-local frame
# --------------------------------------------------------------------------
def torii(rng):
    half, H = 1.95, 4.75
    span = half * 2
    for sx in (-1, 1):
        x = sx * half
        rock((x, 0.02, 0), (0.42, 0.1, 0.4), "GraniteBase", rng, sub=2, rough=0.06, flat=0.3)
        tlathe([(0.236, 0.0), (0.236, 0.40), (0.222, 0.44), (0.21, 0.445)], (x, 0, 0), Y, "Kuro", segs=24, cap=True)
        tlathe([(0.21, 0.455), (0.212, 0.47), (0.212, 0.5), (0.2, 0.51)], (x, 0, 0), Y, "Kuro", segs=24)
        a = sx * 0.016
        axis = Vector((-math.sin(a), math.cos(a), 0))
        tlathe([(0.186, 0.0), (0.157, H - 0.5)], Vector((x, 0.45, 0)), axis, "Vermilion", segs=24, cap=True)
        for sz in (-1, 1):
            tbox(Vector((x + sx * 0.25, 3.55, sz * 0.085)), X, Y, Z, (0.08, 0.2, 0.03), "Vermilion")
    tbox(Vector((0, 3.55, 0)), X, Y, Z, (span + 0.9, 0.24, 0.15), "Vermilion", bevel=0.02)
    tbox(Vector((0, 3.915, -0.01)), X, Y, Z, (0.22, 0.49, 0.12), "Vermilion", bevel=0.01)
    curved_beam((span + 1.3) / 2, 4.26, 0.2, 0.3, 0.1, "Vermilion", cut=0.08)
    curved_beam((span + 2.0) / 2, 4.48, 0.22, 0.42, 0.34, "Kuro", cut=0.14)
    curved_beam((span + 2.06) / 2, 4.615, 0.05, 0.46, 0.35, "Kuro", cut=0.1)
    # Plaque (gaku): dark board in a gilt frame with the apricot crest.
    F = Fr(Vector((0, 3.92, 0.06)), X, Y, Z)
    F.box((0, 0, 0.025), (0.44, 0.6, 0.05), "Board", bevel=0.0)
    for sy in (-1, 1):
        F.box((0, sy * 0.315, 0.03), (0.52, 0.04, 0.06), "Gilt")
    for sx in (-1, 1):
        F.box((sx * 0.24, 0, 0.03), (0.04, 0.59, 0.06), "Gilt")
    blossom_mon(F, (0, 0.03, 0.05), 0.13, "GiltLight", "Gilt", dz=0.002)


LS = 1.65


def lantern(rng):
    kasuga_lantern(LS, rng)


def tsukubai(rng):
    # Basin: natural stone; the inner bowl keeps the page's water disc (r 0.2 at y 0.40).
    outer = [(0.30, 0.0), (0.38, 0.05), (0.41, 0.16), (0.405, 0.3), (0.37, 0.415), (0.31, 0.455), (0.245, 0.452)]
    inner = [(0.21, 0.41), (0.19, 0.36), (0.15, 0.31), (0.03, 0.295)]
    prof = outer + inner
    segs = 30
    ph = [rng.uniform(0, 6.28) for _ in range(4)]
    rings = []
    for j, (rr, hh) in enumerate(prof):
        ring_ = []
        for i in range(segs):
            a = math.tau * i / segs
            k = 1.0
            if j < len(outer):
                k += 0.07 * math.sin(2 * a + ph[0]) + 0.04 * math.sin(3 * a + ph[1]) + 0.02 * math.sin(7 * a + ph[2] + hh * 9)
            yy = hh + (0.02 * math.sin(2 * a + ph[3]) if 2 <= j < len(outer) else 0.0)
            ring_.append(Vector((math.cos(a) * rr * k, yy, math.sin(a) * rr * k)))
        rings.append(ring_)
    vs = [[bm.verts.new(B(q)) for q in row] for row in rings]
    for j in range(len(rings) - 1):
        for i in range(segs):
            i2 = (i + 1) % segs
            f = face(bm, [vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]], M("BasinStone"), True)
            up_part = j >= len(outer) - 1
            c = f.calc_center_median()
            axis_pt = B(Vector((0, c.z, 0)))
            out = (c - axis_pt).normalized()
            want = -out if up_part else out
            if j == len(outer) - 1 or j == len(outer) - 2:
                want = Vector((0, 0, 1))
            if f.normal.dot(want) < 0:
                f.normal_flip()
    f = face(bm, vs[-1], M("BasinStone"), True)
    if f.normal.z < 0:
        f.normal_flip()
    f = face(bm, vs[0], M("BasinStone"), True)
    if f.normal.z > 0:
        f.normal_flip()
    # front step stone and two side stones (yuoke / teshoku)
    rock((0, 0.035, 0.62), (0.36, 0.08, 0.28), "Rock1", rng, rough=0.08, flat=0.4)
    rock((-0.62, 0.09, 0.22), (0.24, 0.2, 0.2), "Rock0", rng, rough=0.12, flat=0.35)
    rock((0.6, 0.08, 0.3), (0.21, 0.16, 0.19), "Rock0", rng, rough=0.12, flat=0.35)
    # umi: pebble bed in front of the basin
    for k in range(34):
        a = rng.uniform(-0.2, math.pi + 0.2)
        rr = rng.uniform(0.47, 0.78)
        x, z = math.cos(a) * rr, math.sin(a) * rr * 0.9 + 0.05
        if abs(x) < 0.38 and z > 0.4:
            continue
        rock((x, 0.012, z), (rng.uniform(0.025, 0.045),) * 1 + (0.022, rng.uniform(0.025, 0.04)),
             "Pebble" if k % 3 else "PebbleL", rng, sub=1, rough=0.1, flat=0.4)
    # kakei: bamboo spout on a post, held by a forked stick
    bamboo((0.05, 0, -0.62), (0.05, 0.98, -0.62), 0.04, nodes=3)
    bamboo((0.05, 0.9, -0.67), (0.0, 0.84, -0.05), 0.026, nodes=2)
    polytube([(0.03, 0.0, -0.36), (0.03, 0.78, -0.36)], 0.012, "BambooDry", segs=6)
    polytube([(0.03, 0.76, -0.36), (-0.01, 0.87, -0.36)], 0.008, "BambooDry", segs=5)
    polytube([(0.03, 0.76, -0.36), (0.07, 0.87, -0.36)], 0.008, "BambooDry", segs=5)
    # hishaku across the rim
    bamboo((-0.32, 0.465, 0.06), (0.22, 0.475, 0.135), 0.008, nodes=1, m="BambooDry", node="BambooDryNode", segs=6)
    cup = Vector((0.27, 0.455, 0.145))
    tlathe([(0.045, 0.0), (0.05, 0.07), (0.044, 0.072), (0.04, 0.012)], cup, Y, "Ladle", segs=16, cap=False)
    tlathe([(0.04, 0.012), (0.004, 0.01)], cup, Y, "Ladle", segs=16, cap=False)
    tlathe([(0.045, 0.0), (0.004, 0.0)], cup, -Y, "Ladle", segs=16, cap=False)


def shishi_frame(rng):
    for sz in (-1, 1):
        bamboo((0, 0, sz * 0.11), (0, 0.64, sz * 0.11), 0.03, nodes=2)
    polytube([(0, 0.52, -0.16), (0, 0.52, 0.16)], 0.014, "Pivot", segs=8, cap=True)
    bamboo((-0.95, 0, 0), (-0.95, 0.97, 0), 0.032, nodes=3)
    bamboo((-0.95, 0.9, 0), (-0.52, 0.8, 0), 0.02, nodes=1)
    rock((0.36, 0.07, 0), (0.12, 0.11, 0.1), "Rock0", rng, rough=0.1, flat=0.35)
    pool = [(0.24, 0.0), (0.29, 0.06), (0.3, 0.12), (0.26, 0.16), (0.21, 0.15), (0.19, 0.11), (0.02, 0.105)]
    tlathe(pool, (-0.55, 0, 0), Y, "BasinStone", segs=22, cap=True)
    for k in range(6):
        a = rng.uniform(0, 6.28)
        rock((-0.55 + math.cos(a) * 0.38, 0.03, math.sin(a) * 0.38), (0.07 + rng.uniform(0, 0.04), 0.05, 0.07),
             "Rock0" if k % 2 else "Rock1", rng, sub=1, rough=0.12, flat=0.4)


def shishi_tube(rng):
    """In the pivot's frame (pivot at the page's y 0.52): along x, mouth cut on a slant at -x."""
    r = 0.055
    a0 = Vector((-0.5, 0, 0))
    rings = tlathe([(r, 0.0), (r, 0.92)], a0, X, "BambooTube", segs=14, cap=False)
    for v in rings[0]:
        v.co.x += 0.11 * (v.co.z - B(a0).z) / r - 0.0
    for v in rings[-1]:
        pass
    tlathe([(r, 0.92), (0.001, 0.925)], a0, X, "BambooNode", segs=14, cap=False)
    # inside of the mouth (normals inwards) and the node that closes it
    rin = tlathe([(r * 0.82, 0.3), (r * 0.82, 0.0)], a0, X, "BambooNode", segs=14, cap=False)
    for v in rin[-1]:
        v.co.x += 0.11 * (v.co.z - B(a0).z) / r
    tlathe([(0.001, 0.3), (r * 0.82, 0.3)], a0, X, "BambooNode", segs=14, cap=False)
    for h in (0.33, 0.66):
        tlathe([(r, h - 0.02), (r * 1.12, h - 0.005), (r * 1.12, h + 0.005), (r, h + 0.02)], a0, X, "BambooNode",
               segs=14)
    # rim joining outer and inner walls at the cut
    vs_o = rings[0]
    vs_i = rin[-1]
    for i in range(14):
        i2 = (i + 1) % 14
        f = face(bm, [vs_o[i], vs_o[i2], vs_i[i2], vs_i[i]], M("BambooTube"), True)
        if f.normal.x > 0:
            f.normal_flip()


BS = 1.3


def bench(rng):
    """Teahouse bench (shōgi) with a red mōsen; same footprint as the page's 1.3x park bench."""
    L, Dd, Hh = 1.56, 0.5, 0.42
    for k in range(3):
        z = -Dd / 2 + Dd / 3 * (k + 0.5)
        tbox(Vector((rng.uniform(-0.003, 0.003), Hh - 0.02, z)), X, Y, Z, (L, 0.035, Dd / 3 - 0.006), "BenchH")
    for sz in (-1, 1):
        tbox(Vector((0, Hh - 0.07, sz * (Dd / 2 - 0.04))), X, Y, Z, (L - 0.16, 0.06, 0.035), "BenchH")
    for sx in (-1, 1):
        tbox(Vector((sx * (L / 2 - 0.1), Hh - 0.07, 0)), Z, Y, X, (Dd - 0.1, 0.06, 0.035), "BenchZ")
        for sz in (-1, 1):
            tbox(Vector((sx * (L / 2 - 0.1), (Hh - 0.04) / 2, sz * (Dd / 2 - 0.06))), X, Y, Z,
                 (0.055, Hh - 0.04, 0.055), "BenchV")
        tbox(Vector((sx * (L / 2 - 0.1), 0.09, 0)), Z, Y, X, (Dd - 0.12, 0.035, 0.03), "BenchZ")
    tbox(Vector((0, 0.09, 0)), X, Y, Z, (L - 0.2, 0.035, 0.03), "BenchH")
    # mōsen: cloth laid over the seat, hanging a little at front and back with soft folds
    cw = 1.0
    rows = []
    zs = [-Dd / 2 - 0.012, -Dd / 2 + 0.01] + [(-Dd / 2 + 0.03) + (Dd - 0.06) * t / 5 for t in range(6)] + \
         [Dd / 2 - 0.01, Dd / 2 + 0.012]
    for i in range(17):
        u = i / 16
        x = (u - 0.5) * cw - 0.12
        col = []
        for zi, z in enumerate(zs):
            y = Hh + 0.004
            if zi == 0 or zi == len(zs) - 1:
                y = Hh - 0.13 + 0.01 * math.sin(u * 9)
            elif zi == 1 or zi == len(zs) - 2:
                y = Hh - 0.005
            wob = 0.008 * math.sin(u * 23 + zi) if zi in (0, len(zs) - 1) else 0.0
            col.append(Vector((x, y, z + (wob if z > 0 else -wob))))
        rows.append(col)
    surf(rows, "Mosen", (0, 1, 0))
    # wagasa, closed, leaning on the bench end (page: position [1.0, 0, 0.12], rotation [0.08, 0, -0.32])
    U = frame((1.0, 0, 0.12), (0.08, 0, -0.32))
    prof = [(0.03, 0.24), (0.058, 0.34), (0.068, 0.5), (0.062, 0.72), (0.04, 0.9), (0.014, 0.99)]
    segs = 24
    rings = []
    for (rr, hh) in prof:
        rings.append([U.p(math.cos(math.tau * i / segs) * rr * (1 + 0.1 * (i % 2)),
                          hh, math.sin(math.tau * i / segs) * rr * (1 + 0.1 * (i % 2))) for i in range(segs)])
    vs = [[bm.verts.new(B(q)) for q in row] for row in rings]
    for j in range(len(rings) - 1):
        for i in range(segs):
            i2 = (i + 1) % segs
            f = face(bm, [vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]], M("Wagasa"), True)
            cen = B(U.p(0, prof[j][1], 0))
            if f.normal.dot(f.calc_center_median() - cen) < 0:
                f.normal_flip()
    tlathe([(0.0695, 0.0), (0.0695, 0.032)], U.p(0, 0.5, 0), U.ey, "WagasaBand", segs=24, cap=False)
    tlathe([(0.012, 0.0), (0.012, 0.24)], U.p(0, 0.0, 0), U.ey, "Handle", segs=8, cap=True)
    for k in range(5):
        tlathe([(0.0135, 0.0), (0.0135, 0.012)], U.p(0, 0.03 + k * 0.02, 0), U.ey, "Rattan", segs=8)
    tlathe([(0.014, 0.0), (0.02, 0.03), (0.008, 0.07)], U.p(0, 0.985, 0), U.ey, "Handle", segs=8, cap=True)
    tlathe([(0.032, 0.0), (0.034, 0.03)], U.p(0, 0.22, 0), U.ey, "Handle", segs=12, cap=True)


def omikuji(rng):
    W = 1.7
    for sx in (-1, 1):
        x = sx * W * 0.5
        tbox(Vector((x, 0.85, 0)), X, Y, Z, (0.09, 1.7, 0.09), "RackV", bevel=0.012)
        rock((x, 0.03, 0), (0.12, 0.06, 0.12), "Rock1", rng, sub=1, rough=0.08, flat=0.5)
    tbox(Vector((0, 1.6, 0)), X, Y, Z, (W + 0.3, 0.08, 0.12), "RackH", bevel=0.012)
    # little gable roof on top
    for sz in (-1, 1):
        tbox(Vector((0, 1.73, sz * 0.09)), X, Vector((0, math.cos(0.5), -sz * math.sin(0.5))),
             Vector((0, sz * math.sin(0.5), math.cos(0.5))), (W + 0.5, 0.025, 0.24), "RackDark")
    tbox(Vector((0, 1.79, 0)), X, Y, Z, (W + 0.54, 0.04, 0.05), "RackDark")
    tbox(Vector((0, 1.68, 0)), X, Y, Z, (W + 0.3, 0.1, 0.05), "RackH")
    for row, y in enumerate((0.86, 1.1, 1.34)):
        pts = []
        for k in range(11):
            u = k / 10
            x = -W / 2 + u * W
            pts.append(Vector((x, y - 0.03 * (1 - ((x / (W / 2)) ** 2)), 0)))
        polytube(pts, 0.008, "Rope", segs=5)
        n = 22 + row * 3
        for i in range(n):
            u = (i + rng.random() * 0.6) / n
            x = -W / 2 + 0.08 + u * (W - 0.16)
            yy = y - 0.03 * (1 - ((x / (W / 2)) ** 2))
            m = "PaperOld" if rng.random() < 0.12 else ("Paper0" if rng.random() < 0.6 else "Paper1")
            a = rng.uniform(-0.35, 0.35)
            F = frame((x, yy, rng.uniform(-0.006, 0.006)), (rng.uniform(-0.3, 0.3), rng.uniform(-0.6, 0.6), a))
            F.box((0, 0, 0), (0.03, 0.022, 0.016), m)                      # knot round the rope
            F.box((0.004, -0.045, 0.004), (0.022, 0.07, 0.005), m, rz=0.12)  # tail hanging below
            F.box((-0.004, 0.032, -0.003), (0.02, 0.04, 0.005), m, rz=-0.2)  # short end above
            if rng.random() < 0.3:  # a longer slip, folded lengthwise, hangs further down
                F.box((-0.002, -0.1, 0.006), (0.018, 0.075, 0.004), m, rz=rng.uniform(-0.15, 0.15))
    # hands grab the posts at shoulder height to tie: the wood there is darker and polished
    for sx in (-1, 1):
        tbox(Vector((sx * W * 0.5, 1.12, 0)), X, Y, Z, (0.094, 0.36, 0.094), "RackWorn", bevel=0.012)
    # a few slips blown down onto the ground, and the little plaque naming the rack (ink, no text needed)
    for k in range(6):
        x = rng.uniform(-W / 2, W / 2)
        F = frame((x, 0.004, rng.uniform(-0.25, 0.3)), (0, rng.uniform(0, math.tau), 0))
        F.box((0, 0, 0), (0.02, 0.003, 0.07), "PaperOld" if k % 2 else "Paper0", rz=0)
    tbox(Vector((0, 1.68, 0.03)), X, Y, Z, (0.34, 0.08, 0.012), "Paper0")
    for k in range(3):  # three brushed characters: short strokes, dots and sweeps inside a small square
        F = Fr(Vector((-0.09 + k * 0.09, 1.68, 0.0368)), X, Y, Z)
        for j in range(rng.randint(4, 6)):
            r = rng.random()
            if r < 0.4:
                size, rz = (rng.uniform(0.022, 0.04), 0.005, 0.0015), rng.uniform(-0.15, 0.15)
            elif r < 0.75:
                size, rz = (0.005, rng.uniform(0.018, 0.034), 0.0015), rng.uniform(-0.25, 0.25)
            else:
                size, rz = (0.007, 0.012, 0.0015), rng.choice((-0.7, 0.7))
            F.box((rng.uniform(-0.014, 0.014), rng.uniform(-0.016, 0.016), 0), size, "Ink", rz=rz, front=True)


def broom(rng):
    bamboo((0, 0.3, 0), (0, 1.45, 0), 0.016, nodes=3, m="BambooDry", node="BambooDryNode", segs=8)
    for k in range(3):
        tlathe([(0.028, 0.0), (0.03, 0.014)], (0, 0.31 + k * 0.02, 0), Y, "Binding", segs=10, cap=k == 2)
    for i in range(44):
        a = (i / 44) * math.tau + rng.uniform(-0.05, 0.05)
        r = 0.05 + rng.random() * 0.11
        top = Vector((math.cos(a) * 0.02, 0.36, math.sin(a) * 0.02))
        end = Vector((math.cos(a) * r, 0.0, math.sin(a) * r * 0.5))
        mid = top.lerp(end, 0.5) + Vector((math.cos(a) * 0.012, 0.01, math.sin(a) * 0.006))
        polytube([top, mid, end], 0.0035, "Twig" if i % 3 else "TwigDark", segs=3)


def saisen(rng):
    tbox(Vector((0, 0.17, 0)), X, Y, Z, (0.9, 0.3, 0.44), "BoxH", bevel=0.01)
    for sx in (-1, 1):
        for sz in (-1, 1):
            tbox(Vector((sx * 0.43, 0.2, sz * 0.21)), X, Y, Z, (0.06, 0.4, 0.06), "BoxV", bevel=0.006)
    tbox(Vector((0, 0.385, 0)), X, Y, Z, (0.98, 0.04, 0.52), "BoxDark", bevel=0.008)
    tbox(Vector((0, 0.025, 0)), X, Y, Z, (0.96, 0.05, 0.5), "BoxDark")
    # kushi slats over the opening, tilted like louvres
    for i in range(7):
        x = -0.36 + i * 0.12
        tbox(Vector((x, 0.43, 0)), Vector((math.cos(0.5), math.sin(0.5), 0)), Vector((-math.sin(0.5), math.cos(0.5), 0)),
             Z, (0.075, 0.03, 0.46), "Slat")
    # gilt band, corner brackets and crest on the front
    tbox(Vector((0, 0.27, 0.222)), X, Y, Z, (0.84, 0.045, 0.006), "Gilt")
    for sx in (-1, 1):
        for sy in (0.06, 0.34):
            tbox(Vector((sx * 0.43, sy, 0.242)), X, Y, Z, (0.07, 0.07, 0.006), "Gilt")
    blossom_mon(Fr(Vector((0, 0.15, 0.222)), X, Y, Z), (0, 0, 0), 0.07, "GiltLight", "Gilt", dz=0.002)
    # coins dropped in, lying on the lid between the slats where they glint, and two by the corner
    for k in range(18):
        x = -0.36 + 0.06 + rng.randrange(6) * 0.12 + rng.uniform(-0.02, 0.02)
        tlathe([(0.011, 0.0), (0.011, 0.003)], (x, 0.405, rng.uniform(-0.2, 0.2)), Y, "Coin" if k % 3 else "Coin5",
               segs=10, cap=True)
    for (x, z) in ((0.43, 0.21), (0.4, 0.18)):
        tlathe([(0.011, 0.0), (0.011, 0.003)], (x, 0.405, z), Y, "Coin", segs=10, cap=True)
    # the front edge of the lid is rubbed pale by hands
    tbox(Vector((0, 0.4065, 0.245)), X, Y, Z, (0.74, 0.003, 0.028), "BoxWorn")


# name, builder, slot x, extra y (lifted for the bake, removed after)
PROPS = [("Torii", torii, 0.0, 0.0), ("Lentera", lantern, 5.5, 0.0), ("Tsukubai", tsukubai, 8.0, 0.0),
         ("ShishiRangka", shishi_frame, 11.0, 0.0), ("ShishiTabung", shishi_tube, 13.5, 0.52),
         ("Bangku", bench, 16.0, 0.0), ("Omikuji", omikuji, 19.5, 0.0), ("Sapu", broom, 22.5, 0.0),
         ("Saisen", saisen, 24.5, 0.0)]

build_bake_export(PROPS, "menara-props", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")),
                  rng=random.Random(4404))
