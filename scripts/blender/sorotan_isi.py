"""
Isi Panggung Sorotan (petak r5, keadaan pulih), dimodel di Blender dengan
standar arsip.py, menggantikan versi kotak/silinder dari kode:

panggung (papan hinoki, lis depan, fasia berpanel dengan kanagu emas, tangga
samping, rumah lampu kaki), hanamichi (papan, fasia, rel, cincin kuningan
lampu lorong), 18 kursi penonton berlapis beludru, dua bangku kayu (satu
dengan buku acara), taiko di dudukan hitam dengan paku dan mitsudomoe, mimbar
berpanel dengan lampu baca, tirai: valance bergaris joushiki-maku dengan
lengkung dan rumbai emas, dua kaki tirai merah berlipit yang diikat tali emas,
papan kagami-ita dengan lukisan pinus Noh, rel lampu dengan empat lampu sorot
(kuk, sirip, pintu lumbung), empat andon dinding (atap, kisi kumiko), tiga
bonbori (topi pernis, rantai, rusuk bambu), dua ishidoro gaya Kasuga, torii
myojin (kasagi melengkung, nuki, gakuzuka + papan nama), dua nobori dengan
lambang bunga aprikot, tumpukan tong sake (komodaru) di atas panggung kayu,
peti panggung, koper properti, lampu sorot berkaki tiga, gulungan kabel, koper
mikrofon, patung kuncup aprikot abstrak di atas alas, dua tiang beralur dengan
kepala emas, empat medali dinding, dan batu pijakan jalan masuk.

Tetap di kode (pages/TamanPanggungSorotan.jsx): poster (interaktif), teks
Html, semua yang berkedip atau bergerak (kertas andon/bonbori, lampu kaki,
lampu lorong, garis lampu tangga, bola lampu mimbar, kaca jendela ishidoro),
sinar volumetrik, debu, kabut, dan semua pointLight. Keadaan gersang tetap JSX.

Cahaya dipanggang seperti cangkang (sorotan.py): lampu sorotan_lights.py,
cangkang ikut memantulkan cahaya, eksposur sama. Lensa lampu sorot dan
jendela samping ishidoro ikut memancar. Hasil: sorotan-isi.glb/.webp, tampil
unlit (BakedShell mesh "Isi").

Koordinat = koordinat ruangan three.js (meter). three (x, y, z) -> Blender (x, -z, y).

Jalankan dari akar repo (setelah sorotan.py):
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/sorotan_isi.py -- \\
      --exposure <shell exposure> [--out public/models] [--res 4096] [--samples 256] [--stats 1]
"""
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relief import add_relief  # noqa: E402
from town_kit import (  # noqa: E402
    arg, bake_albedo, bake_image, bake_material, blur, clear_scene, export_glb, face, lin_to_srgb, make_mat,
    pixels_of, save_webp, setup_cycles, srgb_to_lin, torus, tris, unwrap,
)
from sorotan_lights import add_lights, tone  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 4096))
SAMPLES = int(arg("--samples", 256))
EXPOSURE = float(arg("--exposure", 3.483143965640287))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402

K.PAL.update({
    "Board0": ("#c89a62", "wood_y"), "Board1": ("#bf9058", "wood_y"), "Board2": ("#d0a46c", "wood_y"),
    "StageX": ("#4a2a16", "wood_h"), "StageY": ("#4a2a16", "wood_y"), "StageV": ("#4a2a16", "wood_v"),
    "StagePanel": ("#6a4024", "wood_h"), "Lacquer": ("#1c1410", "plain"), "Void": ("#140c07", "plain"),
    "Hinoki0": ("#d8b484", "wood_v"), "Hinoki1": ("#cfa878", "wood_v"),
    "Bark": ("#4a3020", "plain"), "Pine": ("#355a30", "plain"), "PineLight": ("#5a7a40", "plain"),
    "PineDark": ("#22381f", "plain"),
    "Velvet": ("#8a2626", "cloth"), "VelvetDark": ("#5e1616", "cloth"),
    "SeatX": ("#5a3a22", "wood_h"), "SeatV": ("#5a3a22", "wood_v"), "SeatY": ("#5a3a22", "wood_y"),
    "BenchX": ("#7a5230", "wood_h"), "BenchY": ("#7a5230", "wood_y"), "BenchV": ("#7a5230", "wood_v"),
    "TaikoBody": ("#7a3418", "wood_y"), "Hide": ("#e6d6b0", "plain"), "HideEdge": ("#c8ac80", "plain"),
    "TomoeRed": ("#8a2420", "plain"), "Tack": ("#b08838", "metal"), "Bachi": ("#d8c098", "plain"),
    "LecternX": ("#7a5028", "wood_h"), "LecternV": ("#7a5028", "wood_v"), "LecternY": ("#7a5028", "wood_y"),
    "Gilt": ("#d4a848", "metal"), "OldBrass": ("#a87850", "metal"), "IronDark": ("#2a1e16", "plain"),
    "Kuro": ("#1e1612", "cloth"), "Kaki": ("#c87838", "cloth"), "Moegi": ("#4a8038", "cloth"),
    "Crimson": ("#7a1616", "cloth"), "Cord": ("#c89838", "cloth"), "TasselRed": ("#9a2a22", "cloth"),
    "AndonX": ("#3a2418", "wood_h"), "AndonV": ("#3a2418", "wood_v"), "AndonY": ("#3a2418", "wood_y"),
    "Bamboo": ("#b8955a", "plain"), "Chain": ("#3a2a1c", "metal"),
    "Granite": ("#9a8a7a", "stone"), "GraniteDark": ("#76685a", "stone"), "Moss": ("#5f6e3c", "stone"),
    "Vermilion": ("#c43a28", "plain"), "Kasagi": ("#1a1410", "plain"),
    "Indigo": ("#2a3858", "cloth"), "Cream": ("#e8d8b0", "cloth"),
    "Straw": ("#d8c49a", "cloth"), "StrawDark": ("#b8986a", "cloth"), "Rope": ("#6e4c2c", "cloth"),
    "LabelPaper": ("#efe2c4", "plain"), "LabelRed": ("#9a2a22", "plain"), "LabelBlue": ("#2a3a62", "plain"),
    "LabelOchre": ("#b8862e", "plain"), "LabelInk": ("#1a1010", "plain"),
    "CrateX": ("#7a5028", "wood_h"), "CrateY": ("#7a5028", "wood_y"), "CrateV": ("#6a4420", "wood_v"),
    "CrateCore": ("#3a2414", "plain"),
    "Trunk": ("#4e3220", "cloth"), "TrunkSlatX": ("#6a4830", "wood_h"), "TrunkSlatY": ("#6a4830", "wood_y"),
    "CaseBlack": ("#1c1612", "plain"), "Rubber": ("#151009", "plain"),
    "ColStone": ("#d4c0a0", "stone"), "MedalRed": ("#7a3030", "cloth"),
    "Paver0": ("#7a5a3a", "stone"), "Paver1": ("#6e5236", "stone"), "Pebble": ("#8a7258", "stone"),
    "BookRed": ("#a83838", "cloth"), "BookDark": ("#3a2818", "cloth"), "BookGold": ("#c8a048", "cloth"),
    "Paper": ("#efe2c4", "plain"), "PaperOld": ("#d8c49c", "plain"),
    "Lens": ("#f4d8a0", "plain"), "Fire": ("#f4c478", "plain"),
})
EMIT = {"Lens": ("#ffd8a0", 5.0), "Fire": ("#ffc070", 3.0)}
EMIT_K = 0.1

_tbox = K.tbox
NO_BEVEL = {"Velvet", "SeatX", "SeatY", "SeatV", "Board0", "Board1", "Board2", "Lacquer", "Gilt", "CrateX",
            "CrateY", "CrateV", "BenchY"}


def tbox(c, ax, ay, az, size, m, bevel=0.0, front=False):
    """Bevel only parts big enough for the chamfer to read; a bevelled box costs ~4x the vertices."""
    if max(size) < 0.45 or min(size) < 0.02 or m in NO_BEVEL:
        bevel = 0.0
    return _tbox(c, ax, ay, az, size, m, bevel, front)


K.tbox = tbox

DAIS_W, DAIS_D, DAIS_H = 6.0, 2.0, 0.4
DAIS_Z = -5.0 + 0.13 + DAIS_D / 2
UP = Vector((0, 1, 0))


# --------------------------------------------------------------------------
# helpers (three.js coordinates)
# --------------------------------------------------------------------------
def frame(pos, rot=(0.0, 0.0, 0.0)):
    """Fr at three.js `pos` with three.js Euler XYZ `rot`."""
    m = (Matrix.Translation(Vector(pos)) @ Matrix.Rotation(rot[0], 4, "X") @ Matrix.Rotation(rot[1], 4, "Y")
         @ Matrix.Rotation(rot[2], 4, "Z"))
    return Fr(m.translation.copy(), m.col[0].xyz.copy(), m.col[1].xyz.copy(), m.col[2].xyz.copy())


def tilt_x(F, x, y, z, a):
    """Child frame at (x, y, z) turned around F.ex by `a`, like three.js rotation.x = a (+a tips +y towards +z)."""
    c, s = math.cos(a), math.sin(a)
    return Fr(F.p(x, y, z), F.ex, F.ey * c + F.ez * s, -F.ey * s + F.ez * c)


def lat(F, profile, at, m, axis="y", segs=12, cap=True, smooth=True):
    ax = {"x": F.ex, "y": F.ey, "z": F.ez, "-x": -F.ex, "-y": -F.ey, "-z": -F.ez}[axis] if isinstance(axis, str) \
        else Vector(axis)
    return tlathe(profile, F.p(*at), ax, m, segs=segs, smooth=smooth, cap=cap)


def rod(F, a, b, r, m, segs=8):
    return tube3(F.p(*a), F.p(*b), r, m, segs=segs)


def ring(F, at, axis, R_, r, m, seg=24, seg2=6):
    ax = {"x": F.ex, "y": F.ey, "z": F.ez}[axis] if isinstance(axis, str) else Vector(axis)
    torus(bm, B(F.p(*at)), R(ax), R_, r, M(m), seg=seg, seg2=seg2)


def wtorus(c, axis, R_, r, m, seg=24, seg2=6):
    torus(bm, B(Vector(c)), R(Vector(axis)), R_, r, M(m), seg=seg, seg2=seg2)


def polytube(pts, r, m, segs=5):
    """One continuous open tube along a polyline (shared rings, no caps)."""
    pts = [Vector(p) for p in pts]
    rings = []
    prev_u = None
    for k, p in enumerate(pts):
        t = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
        ref = prev_u if prev_u is not None else (Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0)))
        u = (ref - t * ref.dot(t)).normalized()
        prev_u = u
        w = t.cross(u)
        rings.append([p + (u * math.cos(math.tau * i / segs) + w * math.sin(math.tau * i / segs)) * r
                      for i in range(segs + 1)])
    vs = [[bm.verts.new(B(q)) for q in row] for row in rings]
    for j in range(len(rings) - 1):
        for i in range(segs):
            f = face(bm, [vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]], M(m), True)
            c = (rings[j][i] + rings[j + 1][i + 1]) / 2
            if f.normal.dot(R(c - pts[j])) < 0:
                f.normal_flip()


def surf(rows, mats, want, smooth=True):
    """Shared-vertex grid over `rows` (lists of three.js points). mats[i] is column i's material (or one name).
    The middle face is checked against `want` (three.js vector) and the whole grid flipped if needed."""
    vs = [[bm.verts.new(B(p)) for p in row] for row in rows]
    fs = []
    for j in range(len(rows) - 1):
        for i in range(len(rows[0]) - 1):
            m = mats if isinstance(mats, str) else mats[i]
            fs.append(face(bm, [vs[j][i], vs[j + 1][i], vs[j + 1][i + 1], vs[j][i + 1]], M(m), smooth))
    mid = fs[len(fs) // 2]
    if mid.normal.dot(R(Vector(want))) < 0:
        for f in fs:
            f.normal_flip()
    return vs


def cloth(F, w, h, folds, amp, m, nu=24, nv=10, gather=0.0):
    """Hanging cloth in frame F: top edge at y=0, hangs to -h, folds along x."""
    rows = []
    for j in range(nv + 1):
        v = j / nv
        row = []
        for i in range(nu + 1):
            u = i / nu
            x = (u - 0.5) * w * (1 - gather * v * (1 - abs(u - 0.5) * 2))
            z = amp * math.sin(u * folds * math.tau) * (0.7 + 0.5 * v)
            row.append(F.p(x, -h * v, z))
        rows.append(row)
    surf(rows, m, F.ez)
    return rows


def disc(F, at, r, m, segs=24, dz=0.0):
    """Flat disc facing F.ez."""
    pts = [F.p(at[0] + math.cos(math.tau * k / segs) * r, at[1] + math.sin(math.tau * k / segs) * r, at[2] + dz)
           for k in range(segs)]
    return poly(pts, m, want=F.ez)


def blossom_mon(F, at, r, petal, centre, rng=None, dz=0.003):
    """Flat five-petal apricot blossom crest facing F.ez (petals as rounded lobes)."""
    x0, y0, z0 = at
    for k in range(5):
        a = math.pi / 2 + k * math.tau / 5
        cx, cy = x0 + math.cos(a) * r * 0.52, y0 + math.sin(a) * r * 0.52
        pts = []
        for j in range(14):
            t = math.tau * j / 14
            # petal: circle with a small notch at the tip
            rr = r * 0.44 * (1 - 0.18 * max(0.0, math.cos(t - a)) ** 12)
            pts.append(F.p(cx + math.cos(t) * rr, cy + math.sin(t) * rr, z0 + dz))
        poly(pts, petal, want=F.ez)
    disc(F, (x0, y0, z0), r * 0.2, centre, segs=12, dz=dz * 2)
    for k in range(5):
        a = math.pi / 2 + math.pi / 5 + k * math.tau / 5
        disc(F, (x0 + math.cos(a) * r * 0.3, y0 + math.sin(a) * r * 0.3, z0), r * 0.045, centre, segs=6, dz=dz * 2)


def book_box(F, c, size, col, rng, ry=0.0):
    bf = F.sub(*c)
    if ry:
        bf = bf.hinge(0, 0, 0, -ry)
    w, t, d = size
    bf.box((0, t / 2 - 0.004, 0), (w, 0.008, d), col)
    bf.box((0, -t / 2 + 0.004, 0), (w, 0.008, d), col)
    bf.box((-0.004, 0, 0), (w - 0.012, t - 0.012, d - 0.012), "PaperOld" if rng.random() < 0.4 else "Paper")
    bf.box((w / 2 - 0.006, 0, 0), (0.014, t, d), col, bevel=0.004)


def fascia(F, length, h, rng, stile=0.75):
    """Framed panel face in frame F (x along the face, y up from the floor, z out of the face)."""
    F.box((0, 0.03, 0.01), (length, 0.06, 0.02), "Lacquer")
    for y in (h - 0.085, 0.085):
        F.box((0, y, 0.012), (length, 0.05, 0.024), "StageX", bevel=0.006)
    n = max(1, round(length / stile))
    step = length / n
    for k in range(n + 1):
        x = -length / 2 + k * step
        x = max(-length / 2 + 0.03, min(length / 2 - 0.03, x))
        F.box((x, h / 2, 0.012), (0.06, h - 0.22, 0.024), "StageV", bevel=0.006)
        F.box((x, h - 0.085, 0.026), (0.08, 0.035, 0.004), "Gilt")
        if k < n:
            F.box((x + step / 2, h / 2, 0.004), (step - 0.06, h - 0.22, 0.008), "StagePanel")


# --------------------------------------------------------------------------
# Stage, hanamichi, seating
# --------------------------------------------------------------------------
def stage(rng):
    F = frame((0, 0, DAIS_Z))
    W, D, H = DAIS_W, DAIS_D, DAIS_H
    F.box((0, (H - 0.04) / 2, 0), (W - 0.02, H - 0.04, D - 0.02), "StageX")
    n = 30
    pw = (W - 0.04) / n
    for i in range(n):
        x = -(W - 0.04) / 2 + pw * (i + 0.5)
        F.box((x, H - 0.02, -0.01), (pw - 0.005, 0.04, D - 0.06), f"Board{rng.randrange(3)}", bevel=0.003)
    F.box((0, H - 0.025, D / 2 - 0.01), (W + 0.06, 0.05, 0.05), "StageX", bevel=0.014)
    for sx in (-1, 1):
        F.box((sx * (W / 2 + 0.005), H - 0.025, 0), (0.05, 0.05, D + 0.0), "StageY", bevel=0.014)
    F.box((0, H - 0.062, D / 2 + 0.016), (W + 0.02, 0.012, 0.006), "Gilt")
    fascia(F.sub(0, 0, D / 2 - 0.0), W - 0.02, H - 0.05, rng)
    for sx in (-1, 1):
        fascia(F.hinge(sx * (W / 2 - 0.01), 0, 0, -sx * math.pi / 2), D - 0.04, H - 0.05, rng)
    # side steps (one tread, framed like the stage)
    for sx in (-1, 1):
        S = F.sub(sx * (W / 2 + 0.3), 0, 0)
        S.box((0, 0.09, 0), (0.48, 0.18, D - 0.12), "StageX")
        for k in range(3):
            S.box((-0.16 + k * 0.16, 0.19, 0), (0.155, 0.03, D - 0.12), f"Board{rng.randrange(3)}", bevel=0.003)
        S.box((sx * 0.245, 0.19, 0), (0.03, 0.035, D - 0.1), "StageY", bevel=0.008)
        S.box((0, 0.19, (D - 0.12) / 2), (0.5, 0.035, 0.03), "StageX", bevel=0.008)
        S.box((0, 0.03, (D - 0.12) / 2 + 0.005), (0.48, 0.06, 0.012), "Lacquer")
    # footlight housings (the bulbs and their light stay in code)
    for x in (-1.6, -0.8, 0.0, 0.8, 1.6):
        lat(F, [(0.0, 0.0), (0.062, 0.0), (0.066, 0.018), (0.058, 0.082), (0.05, 0.09), (0.045, 0.084),
                (0.03, 0.08), (0.0, 0.079)], (x, H, D / 2 - 0.08), "OldBrass", segs=16)
        F.box((x, H + 0.06, D / 2 - 0.135), (0.13, 0.12, 0.012), "OldBrass", bevel=0.004)


def hanamichi(rng):
    z0, z1, w, top = -2.0, 4.5, 0.85, 0.18
    zc, L = (z0 + z1) / 2, z1 - z0
    F = frame((0, 0, zc))
    F.box((0, 0.075, 0), (w - 0.06, 0.15, L - 0.04), "StageY")
    stops = [z0, -0.8, 0.8, 2.5, z1]
    for i in range(4):
        x = -0.3 + i * 0.2
        cuts = [z0] + [s + (0.35 if i % 2 else 0.0) for s in stops[1:-1]] + [z1]
        for a, b in zip(cuts, cuts[1:]):
            F.box((x, top - 0.015, (a + b) / 2 - zc), (0.195, 0.03, b - a - 0.006), f"Board{rng.randrange(3)}",
                  bevel=0.003)
    for sx in (-1, 1):
        G_ = F.hinge(sx * (w / 2 - 0.03), 0, 0, -sx * math.pi / 2)
        G_.box((0, 0.075, 0.006), (L, 0.15, 0.012), "StageY")
        for k in range(7):
            G_.box((-L / 2 + 0.03 + k * (L - 0.06) / 6, 0.075, 0.016), (0.05, 0.15, 0.012), "StageV", bevel=0.004)
        F.box((sx * (w / 2 - 0.02), top + 0.016, 0), (0.035, 0.032, L), "StageY", bevel=0.008)
    F.box((0, 0.09, L / 2 - 0.01), (w - 0.02, 0.18, 0.02), "StageX", bevel=0.006)
    for z in (-1.5, -0.3, 0.9, 2.1, 3.3):
        ring(F, (0, top + 0.003, z - zc), "y", 0.066, 0.008, "OldBrass", seg=20, seg2=4)


def theatre_chair(F, rng):
    """Upholstered chair; local front = +z (the frame is turned to face the stage)."""
    for sx in (-1, 1):
        x = sx * 0.27
        F.box((x, 0.02, -0.02), (0.06, 0.04, 0.5), "IronDark")
        F.box((x, 0.33, 0.155), (0.04, 0.58, 0.045), "IronDark")
        tbox(F.p(x, 0.33, -0.225), F.ex, (F.p(x, 0.62, -0.25) - F.p(x, 0.04, -0.2)).normalized(), F.ez,
             (0.04, 0.58, 0.045), "IronDark")
        F.box((x, 0.65, -0.03), (0.07, 0.04, 0.5), "SeatY", bevel=0.016)
    F.box((0, 0.36, 0.0), (0.5, 0.04, 0.44), "SeatX", bevel=0.01)
    F.box((0, 0.42, 0.01), (0.48, 0.09, 0.44), "Velvet", bevel=0.035)
    B_ = tilt_x(F, 0, 0.72, -0.24, -0.13)
    B_.box((0, 0, -0.02), (0.52, 0.6, 0.04), "SeatV", bevel=0.012)
    B_.box((0, 0.01, 0.015), (0.46, 0.52, 0.05), "Velvet", bevel=0.022)



def seats(rng):
    rows = [(-1.5, 3.6), (-0.2, 3.9), (1.1, 4.2)]
    inner = 0.72                                  # clear of the hanamichi
    for z, spread in rows:
        step = (spread - inner) / 2
        for side in (-1, 1):
            for k in range(3):
                x = side * (inner + k * step)
                theatre_chair(frame((x, 0, z), (0, math.pi, 0)), rng)


def bench(z, books, rng):
    F = frame((0, 0, z))
    for sz in (-1, 1):
        F.box((0, 0.44, sz * 0.135), (3.0, 0.05, 0.255), "BenchX", bevel=0.012)
        F.box((0, 0.385, sz * 0.21), (2.8, 0.07, 0.03), "BenchX", bevel=0.006)
    for x in (-1.25, -0.62, 0.62, 1.25):
        F.box((x, 0.39, 0), (0.07, 0.05, 0.46), "BenchY", bevel=0.008)
        for sz in (-1, 1):
            rod(F, (x, 0.05, sz * 0.2), (x, 0.38, sz * 0.16), 0.028, "BenchV", segs=8)
        F.box((x, 0.03, 0), (0.08, 0.06, 0.5), "BenchY", bevel=0.012)
    for sx in (-1, 1):
        F.box((sx * 0.935, 0.14, 0), (0.63, 0.05, 0.05), "BenchX", bevel=0.008)
    if books:
        book_box(F, (-1.1, 0.49, 0), (0.22, 0.05, 0.18), "BookRed", rng, ry=0.15)
        book_box(F, (-1.08, 0.54, 0.01), (0.22, 0.05, 0.18), "BookDark", rng, ry=-0.1)
        book_box(F, (-1.13, 0.585, -0.02), (0.22, 0.04, 0.18), "BookGold", rng, ry=0.3)


def benches(rng):
    bench(2.8, True, rng)
    bench(4.2, False, rng)


# --------------------------------------------------------------------------
# Stage props
# --------------------------------------------------------------------------
def tomoe(F, z, rng):
    """Mitsudomoe: three commas, round heads near the middle, tails tapering along the rim."""
    for i in range(3):
        a = i * math.tau / 3 + 0.3
        disc(F, (0.1 * math.cos(a), 0.1 * math.sin(a), z), 0.064, "TomoeRed", segs=20, dz=0.0012)
        outer, inner = [], []
        for k in range(17):
            t = k / 16
            ang = a - t * 2.0
            ro = 0.164 + 0.02 * math.sin(math.pi * min(1.0, t * 1.6)) - 0.01 * t
            ri = 0.04 + 0.13 * t ** 0.75
            outer.append(F.p(math.cos(ang) * ro, math.sin(ang) * ro, z + 0.001))
            inner.append(F.p(math.cos(ang) * ri, math.sin(ang) * ri, z + 0.001))
        poly(outer + inner[::-1], "TomoeRed", want=F.ez)


def taiko(rng):
    F = frame((2.4, 1.0, DAIS_Z - 0.2))
    prof = []
    for k in range(13):
        h = -0.3 + 0.6 * k / 12
        prof.append((0.40 + 0.065 * (1 - (h / 0.3) ** 2), h + 0.3))
    lat(F, prof, (0, 0, -0.3), "TaikoBody", axis="z", segs=40, cap=False)
    for sz, ax in ((1, "z"), (-1, "-z")):
        lat(F, [(0.42, -0.012), (0.415, 0.0), (0.33, 0.004), (0.0, 0.006)], (0, 0, sz * 0.3), "Hide", axis=ax,
            segs=40, cap=False)
        lat(F, [(0.425, -0.075), (0.43, -0.03), (0.422, 0.0)], (0, 0, sz * 0.3), "HideEdge", axis=ax, segs=40,
            cap=False)
        for row, (hh, n) in enumerate(((0.276, 28),)):
            for k in range(n):
                a = (k + 0.5 * row) * math.tau / n
                blob(F.p(math.cos(a) * 0.432, math.sin(a) * 0.432, sz * hh), 0.011, "Tack", rng, sub=0, rough=0.0)
    tomoe(F, 0.307, rng)
    for sx in (-1, 1):
        ring(F, (sx * 0.47, 0.0, 0.0), "x", 0.05, 0.009, "OldBrass", seg=16, seg2=5)
        blob(F.p(sx * 0.462, 0.0, 0.0), 0.025, "OldBrass", rng, sub=1, rough=0.0)
    # black lacquered stand with gilt corner fittings
    yb = DAIS_H - 1.0
    for sx in (-1, 1):
        F.box((sx * 0.3, yb + 0.03, 0), (0.08, 0.06, 0.72), "Lacquer", bevel=0.012)
        for sz in (-1, 1):
            F.box((sx * 0.3, yb + 0.25, sz * 0.22), (0.07, 0.42, 0.07), "Lacquer", bevel=0.01)
            F.box((sx * 0.3, yb + 0.07, sz * 0.22), (0.085, 0.03, 0.085), "Gilt", bevel=0.004)
    for sz in (-1, 1):
        F.box((0, yb + 0.47, sz * 0.22), (0.72, 0.07, 0.08), "Lacquer", bevel=0.012)
        F.box((0, yb + 0.12, sz * 0.22), (0.6, 0.05, 0.05), "Lacquer", bevel=0.008)
        for sx in (-1, 1):
            F.box((sx * 0.355, yb + 0.47, sz * 0.22), (0.02, 0.075, 0.085), "Gilt")
    for k, (a, b) in enumerate((((-0.25, yb + 0.07, 0.48), (0.2, yb + 0.07, 0.6)),
                                ((-0.18, yb + 0.07, 0.56), (0.28, yb + 0.07, 0.62)))):
        rod(F, a, b, 0.013, "Bachi", segs=8)


def lectern(rng):
    F = frame((0, DAIS_H, DAIS_Z))
    F.box((0, 0.03, 0), (0.64, 0.06, 0.58), "Lacquer", bevel=0.012)
    F.box((0, 0.42, 0), (0.55, 0.72, 0.5), "LecternX", bevel=0.012)
    for sx in (-1, 1):
        F.box((sx * 0.25, 0.42, 0.255), (0.05, 0.72, 0.02), "LecternV", bevel=0.006)
    for y in (0.1, 0.74):
        F.box((0, y, 0.255), (0.55, 0.05, 0.02), "LecternX", bevel=0.006)
    F.box((0, 0.42, 0.252), (0.45, 0.6, 0.008), "StagePanel")
    for sx in (-1, 1):
        F.box((sx * 0.205, 0.42, 0.262), (0.012, 0.56, 0.006), "Gilt")
    for y in (0.135, 0.705):
        F.box((0, y, 0.262), (0.42, 0.012, 0.006), "Gilt")
    disc(F, (0, 0.46, 0.258), 0.085, "Lacquer", segs=24)
    ring(F, (0, 0.46, 0.262), "z", 0.085, 0.006, "Gilt", seg=24, seg2=4)
    blossom_mon(F, (0, 0.46, 0.262), 0.07, "Gilt", "Gilt", dz=0.002)
    F.box((0, 0.07, 0.262), (0.56, 0.035, 0.012), "Gilt")
    T_ = tilt_x(F, 0, 0.86, 0, -math.pi / 8)
    T_.box((0, 0, 0), (0.62, 0.04, 0.46), "LecternX", bevel=0.01)
    T_.box((0, 0.035, -0.215), (0.58, 0.035, 0.02), "LecternX", bevel=0.006)
    T_.box((0, 0.024, 0.0), (0.38, 0.008, 0.27), "BookRed", bevel=0.002)
    for sx in (-1, 1):
        G_ = Fr(T_.p(sx * 0.093, 0.032, 0.0), T_.ex * math.cos(0.06) + T_.ey * math.sin(0.06) * -sx, T_.ey, T_.ez)
        G_.box((0, 0, 0), (0.18, 0.006, 0.25), "Paper")
    # reading lamp: brass arm and hood around the code's bulb at local (0.18, 1.04, 0.13)
    polytube([F.p(0.25, 0.9, -0.02), F.p(0.25, 1.06, 0.0), F.p(0.22, 1.13, 0.06), F.p(0.18, 1.13, 0.12)], 0.009,
             "OldBrass", segs=8)
    lat(F, [(0.012, 0.0), (0.03, 0.012), (0.058, 0.05), (0.066, 0.064), (0.063, 0.066)], (0.18, 1.135, 0.13),
        "OldBrass", axis="-y", segs=16, cap=False)
    blob(F.p(0.25, 0.9, -0.02), 0.02, "OldBrass", rng, sub=1, rough=0.0)


def curtain(rng):
    zr = -4.8
    rod(frame((0, 0, 0)), (-6.75, 5.42, zr), (6.75, 5.42, zr), 0.045, "OldBrass", segs=12)
    for sx in (-1, 1):
        lat(frame((sx * 6.75, 5.42, zr)), [(0.0, 0.0), (0.05, 0.0), (0.07, 0.04), (0.05, 0.08), (0.02, 0.1),
                                           (0.0, 0.12)], (0, 0, 0), "OldBrass", axis=(sx, 0, 0), segs=12)
        frame((sx * 6.55, 5.42, -4.86)).box((0, 0, 0), (0.08, 0.16, 0.12), "OldBrass", bevel=0.01)
    # valance: joushiki-maku stripes, scalloped between the tassels
    xs = [-6.7] + [x for x in (-4, -2, 0, 2, 4)] + [6.7]
    sw = 0.45
    ncol = int(round(13.4 / sw * 3))
    cols = []
    for i in range(ncol + 1):
        cols.append(-6.7 + 13.4 * i / ncol)
    stripe = ["Kuro", "Kaki", "Moegi"]
    mats = [stripe[int(((cols[i] + cols[i + 1]) / 2 + 6.7) / sw) % 3] for i in range(ncol)]
    nv = 10
    rows = []
    for j in range(nv + 1):
        v = j / nv
        row = []
        for x in cols:
            k = max(0, min(len(xs) - 2, next((q for q in range(len(xs) - 1) if xs[q] <= x <= xs[q + 1]), 0)))
            frac = (x - xs[k]) / (xs[k + 1] - xs[k])
            sag = math.sin(math.pi * frac)
            hem = 0.92 + 0.28 * sag
            y = 5.36 - hem * v
            z = zr + 0.07 + 0.03 * math.sin(x / sw * math.tau) * (0.5 + 0.7 * v) + 0.1 * sag * v
            row.append(Vector((x, y, z)))
        rows.append(row)
    surf(rows, mats, (0, 0, 1))
    for x in (-4, -2, 0, 2, 4):
        c = Vector((x, 4.44, zr + 0.1))
        blob(c, 0.055, "Gilt", rng, sub=1, rough=0.03)
        tlathe([(0.02, 0.0), (0.05, -0.03), (0.07, -0.16), (0.075, -0.24), (0.0, -0.245)], c - Vector((0, 0.04, 0)),
               UP, "Cord", segs=14, cap=True)
        wtorus(c - Vector((0, 0.07, 0)), UP, 0.035, 0.012, "Gilt", seg=14, seg2=5)
    # side legs, gathered by gold cords
    for sx in (-1, 1):
        cx, w0, top, bot, ytie = sx * 3.85, 0.62, 4.95, 0.0, 2.35
        nu, nvl = 22, 34
        rows = []
        for j in range(nvl + 1):
            v = j / nvl
            y = top - (top - bot) * v
            pinch = 0.58 * math.exp(-((y - ytie) / 0.75) ** 2)
            width = w0 * (1 - pinch) * (1 + 0.12 * max(0.0, (0.6 - y)) / 0.6)
            shift = sx * pinch * 0.18
            row = []
            for i in range(nu + 1):
                u = i / nu
                x = cx + shift + (u - 0.5) * width
                z = -4.78 + 0.035 * math.sin(u * 7 * math.tau) * (1 + 1.4 * pinch) + 0.05 * pinch
                if y < 0.06:
                    z += 0.04 * (0.06 - y) / 0.06
                row.append(Vector((x, y, z)))
            rows.append(row)
        surf(rows, "Crimson", (0, 0, 1))
        c = Vector((cx + sx * 0.58 * 0.18, ytie, -4.73))
        wtorus(c, UP, 0.17, 0.022, "Cord", seg=20, seg2=6)
        blob(c + Vector((sx * 0.17, 0, 0.0)), 0.045, "Gilt", rng, sub=1, rough=0.03)
        tlathe([(0.02, 0.0), (0.045, -0.03), (0.06, -0.18), (0.065, -0.26), (0.0, -0.265)],
               c + Vector((sx * 0.17, -0.04, 0.0)), UP, "Cord", segs=12, cap=True)
        frame((cx + sx * 0.4, ytie, -4.86)).box((0, 0, 0), (0.06, 0.1, 0.1), "OldBrass", bevel=0.01)


def backdrop(rng):
    zf = -4.86
    F = frame((0, 0, zf))
    F.box((0, 2.45, -0.005), (6.7, 4.1, 0.01), "Void")
    n = 22
    bw = 6.6 / n
    for i in range(n):
        F.box((-3.3 + bw * (i + 0.5), 2.45, 0.012), (bw - 0.006, 4.06, 0.024), f"Hinoki{i % 2}", bevel=0.002)
    F.box((0, 4.52, 0.03), (6.9, 0.12, 0.06), "StageX", bevel=0.01)
    for sx in (-1, 1):
        F.box((sx * 3.38, 2.45, 0.03), (0.12, 4.2, 0.06), "StageV", bevel=0.01)
    zp = 0.026

    def strip(path, w0, w1, m, dz):
        rows_l, rows_r = [], []
        for k, (x, y) in enumerate(path):
            t = k / (len(path) - 1)
            a = path[max(0, k - 1)]
            b = path[min(len(path) - 1, k + 1)]
            tx, ty = b[0] - a[0], b[1] - a[1]
            ln = math.hypot(tx, ty) or 1.0
            nx, ny = -ty / ln, tx / ln
            w = (w0 * (1 - t) + w1 * t) / 2
            rows_l.append(F.p(x + nx * w, y + ny * w, zp + dz))
            rows_r.append(F.p(x - nx * w, y - ny * w, zp + dz))
        surf([rows_l, rows_r], m, (0, 0, 1), smooth=False)

    trunk = [(0.15, 0.42), (0.05, 0.9), (-0.2, 1.4), (-0.15, 1.9), (0.1, 2.35), (0.05, 2.8), (-0.05, 3.3),
             (0.0, 3.6)]
    strip(trunk, 0.5, 0.16, "Bark", 0.004)
    for path, w0, w1 in (([(-0.12, 1.9), (-0.7, 2.15), (-1.3, 2.05), (-1.75, 1.95)], 0.16, 0.05),
                         ([(0.08, 2.3), (0.6, 2.45), (1.15, 2.4), (1.7, 2.0)], 0.15, 0.05),
                         ([(0.0, 2.95), (-0.45, 3.1), (-0.85, 3.2)], 0.11, 0.04),
                         ([(0.02, 3.1), (0.45, 3.25), (0.8, 3.3)], 0.1, 0.04)):
        strip(path, w0, w1, "Bark", 0.005)
    for k in range(9):
        y = 0.6 + k * 0.33
        x = 0.1 * math.sin(k * 1.7)
        strip([(x - 0.12, y), (x + 0.1, y + 0.05)], 0.02, 0.012, "PineDark", 0.0055)

    def pad(cx, cy, w, h, dz):
        bumps = max(3, int(w / 0.32))
        for m, sc, off in (("PineDark", 1.0, 0.0), ("Pine", 0.93, 0.03), ("PineLight", 0.6, 0.075)):
            pts = []
            ww, hh = w * sc, h * sc
            for k in range(bumps * 6 + 1):
                t = k / (bumps * 6)
                x = cx - ww / 2 + ww * t
                local = (t * bumps) % 1.0
                y = cy + off + hh * 0.35 + hh * 0.22 * math.sin(math.pi * local) * (1 - 0.6 * abs(t - 0.5) * 2)
                y -= hh * 0.5 * (abs(t - 0.5) * 2) ** 3
                pts.append(F.p(x, y, zp + dz))
            for k in range(1, 12):
                t = 1 - k / 12
                x = cx - ww / 2 + ww * t
                y = cy + off - hh * 0.32 + hh * 0.12 * math.sin(math.pi * t * 3) ** 2
                y += hh * 0.4 * (abs(t - 0.5) * 2) ** 3
                pts.append(F.p(x, y, zp + dz))
            if m != "PineLight":
                poly(pts, m, want=F.ez)
            dz += 0.0012
            if m == "Pine":
                # needle strokes: short dark dashes along the lower half
                for q in range(int(w / 0.12)):
                    x = cx - ww / 2 + 0.08 + q * 0.12
                    if x > cx + ww / 2 - 0.08:
                        break
                    y = cy + off - hh * 0.05 + 0.05 * math.sin(q * 2.3)
                    poly([F.p(x - 0.035, y - 0.012, zp + dz), F.p(x + 0.035, y + 0.012, zp + dz),
                          F.p(x + 0.035, y + 0.022, zp + dz), F.p(x - 0.035, y - 0.002, zp + dz)], "PineDark",
                         want=F.ez)

    for i, (cx, cy, r) in enumerate(((0, 2.6, 1.4), (-1.0, 2.35, 0.9), (1.0, 2.35, 0.9), (-1.65, 1.95, 0.7),
                                     (1.65, 1.95, 0.7), (0.0, 3.5, 1.0))):
        pad(cx, cy, 2 * r, 0.62 * r, 0.008 + i * 0.004)


def track_lights(rng):
    TY, TZ = 5.0, -2.8
    G0 = frame((0, 0, 0))
    G0.box((0, TY, TZ), (12.0, 0.1, 0.12), "IronDark", bevel=0.01)
    for x in (-5, 5):
        G0.box((x, TY + 0.18, TZ), (0.08, 0.36, 0.08), "IronDark", bevel=0.008)
    for x in (-2.4, -0.8, 0.8, 2.4):
        L = Vector((x, 4.66, TZ))
        d = (Vector((x * 0.8, 1.6, -5.0)) - L).normalized()
        s = d.cross(UP).normalized()
        u2 = s.cross(d).normalized()
        C = L - d * 0.15
        prof = [(0.0, -0.14), (0.07, -0.14), (0.092, -0.125), (0.1, -0.09), (0.1, 0.1), (0.112, 0.11),
                (0.112, 0.13), (0.098, 0.13), (0.098, 0.118)]
        tlathe(prof, C, d, "IronDark", segs=16, cap=False)
        tlathe([(0.098, 0.118), (0.0, 0.122)], C, d, "Lens", segs=16, cap=False)
        for h in (-0.06, 0.02):
            wtorus(C + d * h, d, 0.104, 0.006, "IronDark", seg=16, seg2=4)
        for sg in (-1, 1):
            P = C + s * sg * 0.125
            tlathe([(0.0, 0.0), (0.03, 0.0), (0.03, 0.02), (0.0, 0.02)], P - s * sg * 0.01, s * sg, "IronDark",
                   segs=12, cap=False)
            tube3(P + s * sg * 0.01, Vector((P.x + s.x * sg * 0.01, TY - 0.05, P.z)), 0.012, "IronDark", segs=6)
        tbox(Vector((x, TY - 0.06, (C.z + TZ) / 2)), s, UP, s.cross(UP), (0.3, 0.02, abs(C.z - TZ) + 0.08), "IronDark",
             bevel=0.004)
        for axis_a, perp in ((s, u2), (u2, s)):
            for sg in (-1, 1):
                fd = (d * math.cos(0.5) + perp * sg * math.sin(0.5)).normalized()
                nrm = axis_a.cross(fd)
                ctr = C + d * 0.13 + perp * sg * 0.108 + fd * 0.06
                tbox(ctr, axis_a, fd, nrm, (0.2, 0.12, 0.006), "IronDark")


# --------------------------------------------------------------------------
# Lanterns
# --------------------------------------------------------------------------
def andon(rng):
    # between the posters, above the medallions (the code had them over the poster centres)
    for x, z, ry in ((-6.84, -1.25, math.pi / 2), (-6.84, 1.25, math.pi / 2), (6.84, -1.25, -math.pi / 2),
                     (6.84, 1.25, -math.pi / 2)):
        F = frame((x, 3.55, z), (0, ry, 0))
        # the wall pilaster's face is at local z +0.025
        F.box((0, 0.02, 0.035), (0.1, 0.36, 0.02), "AndonV", bevel=0.005)
        F.box((0, 0.335, 0.13), (0.04, 0.04, 0.22), "AndonY", bevel=0.008)
        rod(F, (0, -0.06, 0.045), (0, 0.32, 0.12), 0.013, "AndonV", segs=6)
        rod(F, (0, 0.335, 0.22), (0, 0.28, 0.22), 0.006, "Chain", segs=6)
        cz = 0.22
        apex = F.p(0, 0.305, cz)
        cs = [F.p(-0.2, 0.245, cz - 0.18), F.p(0.2, 0.245, cz - 0.18), F.p(0.2, 0.245, cz + 0.18),
              F.p(-0.2, 0.245, cz + 0.18)]
        for a, b in zip(cs, cs[1:] + cs[:1]):
            poly([a, b, apex], "AndonX", want=(b + a) / 2 - F.p(0, 0.2, cz) + F.ey * 0.2)
        F.box((0, 0.235, cz), (0.41, 0.02, 0.37), "AndonX", bevel=0.005)
        blob(F.p(0, 0.31, cz), 0.018, "OldBrass", rng, sub=1, rough=0.0)
        F.box((0, -0.226, cz), (0.34, 0.03, 0.3), "AndonX", bevel=0.006)
        blob(F.p(0, -0.255, cz), 0.025, "AndonX", rng, squash=(1, 0.6, 1), sub=1, rough=0.0)
        for px in (-0.152, 0.152):
            for pz in (-0.132, 0.132):
                F.box((px, 0, cz + pz), (0.024, 0.43, 0.024), "AndonV", bevel=0.004)
        for y in (-0.19, 0.19):
            for pz in (-0.132, 0.132):
                F.box((0, y, cz + pz), (0.3, 0.02, 0.012), "AndonX")
            for px in (-0.152, 0.152):
                F.box((px, y, cz), (0.012, 0.02, 0.26), "AndonY")
        for y in (-0.095, 0.0, 0.095):
            F.box((0, y, cz + 0.127), (0.28, 0.007, 0.007), "AndonX")
            for px in (-0.146, 0.146):
                F.box((px, y, cz), (0.007, 0.007, 0.24), "AndonY")
        for xx in (-0.07, 0.0, 0.07):
            F.box((xx, 0, cz + 0.127), (0.007, 0.38, 0.007), "AndonV")
        for px in (-0.146, 0.146):
            for zz in (-0.06, 0.06):
                F.box((px, 0, cz + zz), (0.007, 0.38, 0.007), "AndonV")


def bonbori(rng):
    rx, ry_ = 0.32, 0.272
    for x in (-2.5, 0.0, 2.5):
        F = frame((x, 3.9, 0))
        lat(F, [(0.0, 0.0), (0.2, 0.0), (0.216, 0.014), (0.17, 0.05), (0.12, 0.072), (0.06, 0.09), (0.05, 0.115),
                (0.0, 0.118)], (0, 0.255, 0), "Lacquer", segs=24)
        ring(F, (0, 0.262, 0), "y", 0.208, 0.008, "Gilt", seg=24, seg2=4)
        ring(F, (0, 0.4, 0), "z", 0.03, 0.006, "OldBrass", seg=12, seg2=4)
        rod(F, (0, 0.43, 0), (0, 1.1, 0), 0.006, "Chain", segs=6)
        for k, y in enumerate((0.45, 0.48, 1.05, 1.08)):
            ring(F, (0, y, 0), "x" if k % 2 else "z", 0.018, 0.0045, "Chain", seg=8, seg2=3)
        lat(F, [(0.0, 0.0), (0.07, 0.0), (0.06, 0.02), (0.0, 0.02)], (0, 1.11, 0), "Chain", axis="-y", segs=12)
        lat(F, [(0.0, 0.0), (0.17, 0.0), (0.18, -0.015), (0.12, -0.05), (0.05, -0.07), (0.0, -0.075)],
            (0, -0.255, 0), "Lacquer", segs=24)
        ring(F, (0, -0.262, 0), "y", 0.172, 0.007, "Gilt", seg=24, seg2=4)
        rod(F, (0, -0.33, 0), (0, -0.42, 0), 0.006, "TasselRed", segs=6)
        blob(F.p(0, -0.43, 0), 0.02, "TasselRed", rng, sub=1, rough=0.0)
        lat(F, [(0.012, 0.0), (0.028, -0.02), (0.036, -0.13), (0.0, -0.135)], (0, -0.44, 0), "TasselRed", segs=10)
        for q in range(8):
            a = q * math.tau / 8
            pts = []
            for t in range(10):
                ph = math.radians(-68 + 136 * t / 9)
                pts.append(F.p(math.cos(ph) * (rx + 0.006) * math.cos(a), ry_ * math.sin(ph) * 1.02,
                               math.cos(ph) * (rx + 0.006) * math.sin(a)))
            polytube(pts, 0.004, "Bamboo", segs=3)
        for ph in (-35, 35):
            p_ = math.radians(ph)
            ring(F, (0, ry_ * math.sin(p_) * 1.02, 0), "y", (rx + 0.008) * math.cos(p_), 0.004, "Bamboo", seg=24,
                 seg2=3)


def hex_pts(R_, y, rot=0.0):
    """Hexagon with flat faces towards +-z (as a 6-segment lathe): vertices at 0, 60, ... degrees from +x."""
    return [(R_ * math.cos(math.radians(60 * k) + rot), y, -R_ * math.sin(math.radians(60 * k) + rot))
            for k in range(6)]


def ishidoro(rng):
    for (x, z) in ((-4.0, 7.0), (4.0, 7.0)):
        F = frame((x, 0, z))
        O = Vector((x, 0, z))
        lat(F, [(0.0, 0.0), (0.46, 0.0), (0.46, 0.12), (0.42, 0.16), (0.3, 0.2), (0.0, 0.2)], (0, 0, 0),
            "GraniteDark", segs=6, smooth=False)
        lat(F, [(0.0, 0.2), (0.26, 0.2), (0.26, 0.24), (0.18, 0.28), (0.0, 0.28)], (0, 0, 0), "Granite", segs=6,
            smooth=False)
        for k in range(12):
            a = k * math.tau / 12
            blob(F.p(math.cos(a) * 0.2, 0.27, math.sin(a) * 0.2), 0.07, "Granite", rng, squash=(1, 0.5, 0.7), sub=0,
                 rough=0.04)
        lat(F, [(0.0, 0.28), (0.14, 0.28), (0.13, 0.32), (0.12, 0.85), (0.142, 0.875), (0.142, 0.915), (0.12, 0.94),
                (0.112, 1.48), (0.13, 1.53), (0.0, 1.53)], (0, 0, 0), "Granite", segs=16)
        lat(F, [(0.0, 1.53), (0.2, 1.53), (0.32, 1.6), (0.36, 1.66), (0.36, 1.71), (0.33, 1.73), (0.0, 1.73)],
            (0, 0, 0), "Granite", segs=6, smooth=False)
        for k in range(8):
            a = k * math.tau / 8
            blob(F.p(math.cos(a) * 0.28, 1.6, math.sin(a) * 0.28), 0.07, "Granite", rng, squash=(1, 0.45, 0.6),
                 sub=0, rough=0.04)
        # fire chamber: corner posts, bands, windows
        Rh, y0, y1 = 0.3, 1.73, 2.13
        vs = [Vector(p) + O for p in hex_pts(Rh, 0)]
        for k in range(6):
            a, b = vs[k], vs[(k + 1) % 6]
            mid = (a + b) / 2
            out = Vector((mid.x - x, 0, mid.z - z)).normalized()
            along = (b - a).normalized()
            for yy, hh in ((y0 + 0.04, 0.08), (y1 - 0.045, 0.09)):
                tbox(mid + UP * yy, along, UP, out, (Rh + 0.02, hh, 0.06), "Granite", bevel=0.006)
            fang = math.degrees(math.atan2(-out.z, out.x)) % 360
            if abs(fang - 270) < 1:                         # front (+z): open window, the code's glow sits inside
                tbox(mid - out * 0.11 + UP * 1.93, along, UP, out, (Rh - 0.04, 0.26, 0.01), "Fire")
            elif abs(fang - 90) < 1:                        # back: lit paper window
                tbox(mid - out * 0.02 + UP * 1.93, along, UP, out, (Rh - 0.06, 0.24, 0.01), "Fire")
            else:                                           # sides: carved panel with a round moon window
                tbox(mid - out * 0.02 + UP * 1.93, along, UP, out, (Rh - 0.05, 0.24, 0.04), "Granite")
                F2 = Fr(mid - out * 0.0 + UP * 1.95, along, UP, out)
                disc(F2, (0, 0, 0.0), 0.055, "Fire", segs=16, dz=0.0015)
                ring(F2, (0, 0, 0.0), "z", 0.06, 0.01, "Granite", seg=16, seg2=4)
        for k in range(6):
            tbox(vs[k] + UP * ((y0 + y1) / 2), UP.cross(vs[k] - O).normalized(), UP,
                 Vector((vs[k].x - x, 0, vs[k].z - z)).normalized(), (0.065, y1 - y0, 0.065), "Granite", bevel=0.008)
        # roof with up-turned corners
        nr, per = 6, 4
        ring_pts = []
        for j in range(nr + 1):
            t = 0.06 + 0.94 * j / nr
            row = []
            for k in range(6 * per + 1):
                th = math.tau * k / (6 * per)
                local = (math.degrees(th) % 60) / 60.0
                corner = 1 - abs(local - 0.5) * 2               # 1 at a face middle .. 0 at a vertex
                rad = 0.58 * t * (math.cos(math.radians(30)) / math.cos(math.radians((local - 0.5) * 60)))
                yy = y1 + 0.07 + 0.24 * (1 - t) ** 1.7 + 0.07 * t ** 3 * (1 - corner) ** 2
                row.append(O + Vector((rad * math.cos(th), yy, -rad * math.sin(th))))
            ring_pts.append(row)
        surf(ring_pts, "Granite", (0, 1, 0))
        under = []
        for row_t in (1.0, 0.6):
            row = []
            for k in range(6 * per + 1):
                p_ = ring_pts[-1][k]
                row.append(Vector((O.x + (p_.x - O.x) * row_t, p_.y - 0.06 if row_t == 1 else y1 + 0.03,
                                   O.z + (p_.z - O.z) * row_t)))
            under.append(row)
        surf([ring_pts[-1], under[0]], "Granite", (-1, 0, 0))
        surf([under[0], under[1]], "GraniteDark", (0, -1, 0))
        lat(F, [(0.0, 2.43), (0.08, 2.43), (0.09, 2.46), (0.055, 2.5), (0.075, 2.55), (0.08, 2.6), (0.055, 2.66),
                (0.025, 2.7), (0.0, 2.72)], (0, 0, 0), "Granite", segs=12)
        for k in range(8):
            a = rng.uniform(0, math.tau)
            t = rng.uniform(0.35, 0.9)
            p_ = ring_pts[int(t * nr)][int(a / math.tau * 6 * per) % (6 * per)]
            blob(p_ + UP * 0.012, rng.uniform(0.03, 0.06), "Moss", rng, squash=(1.3, 0.3, 1.0), sub=0, rough=0.2)
        for k in range(5):
            a = rng.uniform(0, math.tau)
            blob(F.p(math.cos(a) * 0.42, 0.13, math.sin(a) * 0.42), rng.uniform(0.04, 0.07), "Moss", rng,
                 squash=(1.3, 0.35, 1.0), sub=0, rough=0.2)


# --------------------------------------------------------------------------
# Entrance: torii, banners, columns, path, statue, barrels
# --------------------------------------------------------------------------
def curved_beam(xmax, yc, h, d, sori, m_side, z=4.4, n=40, cut=0.12, top_m=None):
    """Beam along x from -xmax..xmax, centre height yc, lifted by `sori` towards the ends; ends slanted."""
    secs = []
    for i in range(n + 1):
        x = -xmax + 2 * xmax * i / n
        lift = sori * (abs(x) / xmax) ** 2.6
        y = yc + lift
        slant = cut * (1 if x > 0 else -1) if i in (0, n) else 0.0
        secs.append([Vector((x - slant * 0.5, y - h / 2, z - d / 2)), Vector((x - slant * 0.5, y - h / 2, z + d / 2)),
                     Vector((x + slant * 0.5, y + h / 2, z + d / 2)), Vector((x + slant * 0.5, y + h / 2, z - d / 2))])
    for side in range(4):
        rows = [[s[side], s[(side + 1) % 4]] for s in secs]
        cols = [[r[0] for r in rows], [r[1] for r in rows]]
        want = [(0, -1, 0), (0, 0, 1), (0, 1, 0), (0, 0, -1)][side]
        m = top_m if (side == 2 and top_m) else m_side
        surf(cols, m, want, smooth=True)
    for s, sg in ((secs[0], -1), (secs[-1], 1)):
        poly(s, m_side, want=(sg, 0, 0))


def torii(rng):
    Z = 4.4
    F = frame((0, 0, Z))
    for sx in (-1, 1):
        x = sx * 7.3
        F.box((x, 0.12, 0), (0.62, 0.24, 0.62), "GraniteDark", bevel=0.03)
        lat(F, [(0.0, 0.24), (0.25, 0.24), (0.25, 0.68), (0.235, 0.72), (0.0, 0.72)], (x, 0, 0), "Kasagi", segs=24)
        lat(F, [(0.0, 0.72), (0.228, 0.72), (0.196, 5.12), (0.0, 5.12)], (x, 0, 0), "Vermilion", segs=24)
        lat(F, [(0.0, 5.08), (0.215, 5.08), (0.22, 5.1), (0.22, 5.28), (0.0, 5.28)], (x, 0, 0), "Kasagi", segs=24)
        for sz in (-1, 1):
            F.box((x + sx * 0.25, 4.75, sz * 0.11), (0.08, 0.34, 0.02), "Vermilion", bevel=0.004)
    F.box((0, 4.75, 0), (16.1, 0.28, 0.2), "Vermilion", bevel=0.02)
    F.box((0, 5.09, -0.02), (0.26, 0.42, 0.16), "Vermilion", bevel=0.01)
    F.box((0, 5.09, 0.13), (0.5, 0.4, 0.06), "Kasagi", bevel=0.01)
    for sy in (-1, 1):
        F.box((0, 5.09 + sy * 0.185, 0.165), (0.5, 0.025, 0.012), "Gilt")
    for sx in (-1, 1):
        F.box((sx * 0.235, 5.09, 0.165), (0.025, 0.4, 0.012), "Gilt")
    curved_beam(7.95, 5.37, 0.16, 0.3, 0.16, "Vermilion", z=Z, cut=0.08)
    curved_beam(8.15, 5.55, 0.2, 0.44, 0.28, "Vermilion", z=Z, cut=0.14, top_m="Kasagi")
    curved_beam(8.2, 5.69, 0.08, 0.48, 0.3, "Kasagi", z=Z, cut=0.1)


def banners(rng):
    for sx in (-1, 1):
        x, zb = sx * 6.2, 4.4 + 0.16
        F = frame((x, 0, zb))
        rod(F, (-0.27, 4.55, 0), (0.27, 4.55, 0), 0.016, "Lacquer", segs=8)
        for xx in (-0.17, 0.17):
            rod(F, (xx, 4.55, 0), (xx, 4.62, -0.04), 0.005, "Rope", segs=5)
        rows = cloth(F.sub(0, 4.53, 0.0), 0.46, 3.0, 2.5, 0.008, "Indigo", nu=12, nv=20)
        del rows
        for xx in (-0.17, 0.0, 0.17):
            ring(F, (xx, 4.55, 0), "x", 0.024, 0.005, "Lacquer", seg=10, seg2=4)
        C = F.sub(0, 3.55, 0.016)
        disc(C, (0, 0, 0), 0.15, "Cream", segs=32)
        disc(C, (0, 0, 0), 0.125, "Indigo", segs=32, dz=0.0015)
        blossom_mon(C, (0, 0, 0.003), 0.105, "Cream", "Cream", dz=0.0015)
        rod(F, (-0.25, 1.52, 0.0), (0.25, 1.52, 0.0), 0.02, "Lacquer", segs=8)
        for xx in (-0.25, 0.25):
            blob(F.p(xx, 1.52, 0), 0.026, "Gilt", rng, sub=1, rough=0.0)


def columns(rng):
    for sx in (-1, 1):
        F = frame((sx * 7.0, 0, 4.0))
        F.box((0, 0.06, 0), (0.58, 0.12, 0.58), "ColStone", bevel=0.012)
        lat(F, [(0.0, 0.12), (0.27, 0.12), (0.285, 0.15), (0.27, 0.19), (0.25, 0.2), (0.235, 0.24), (0.262, 0.27),
                (0.25, 0.3), (0.232, 0.32), (0.0, 0.32)], (0, 0, 0), "ColStone", segs=32)
        segs, nh = 48, 6
        rings = []
        for j in range(nh + 1):
            t = j / nh
            y = 0.32 + (4.74 - 0.32) * t
            Rr = 0.232 - 0.026 * t ** 1.4
            row = []
            for i in range(segs + 1):
                th = math.tau * i / segs
                r = Rr - 0.013 * (0.5 + 0.5 * math.cos(th * 16)) ** 2
                row.append(F.p(math.cos(th) * r, y, math.sin(th) * r))
            rings.append(row)
        surf(rings, "ColStone", (1, 0, 0))
        ring(F, (0, 4.76, 0), "y", 0.212, 0.016, "Gilt", seg=32, seg2=6)
        lat(F, [(0.0, 4.77), (0.205, 4.77), (0.24, 4.83), (0.28, 4.9), (0.3, 4.96), (0.0, 4.96)], (0, 0, 0), "Gilt",
            segs=32)
        F.box((0, 5.03, 0), (0.62, 0.13, 0.62), "Gilt", bevel=0.014)
        F.box((0, 5.145, 0), (0.66, 0.08, 0.66), "ColStone", bevel=0.01)


def medallions(rng):
    for x, z, ry in ((-6.84, -1.25, math.pi / 2), (-6.84, 1.25, math.pi / 2), (6.84, -1.25, -math.pi / 2),
                     (6.84, 1.25, -math.pi / 2)):
        F = frame((x, 2.7, z), (0, ry, 0))
        # mounted on the wall pilaster (its face is at local z +0.025)
        lat(F, [(0.0, 0.0), (0.24, 0.0), (0.245, 0.02), (0.22, 0.04), (0.0, 0.042)], (0, 0, 0.02), "AndonX",
            axis="z", segs=32)
        zc = 0.075
        ring(F, (0, 0, zc), "z", 0.18, 0.025, "Gilt", seg=24, seg2=6)
        lat(F, [(0.16, -0.01), (0.155, 0.008), (0.0, 0.012)], (0, 0, zc), "MedalRed", axis="z", segs=32, cap=False)
        blossom_mon(F, (0, 0, zc + 0.013), 0.12, "Gilt", "Gilt", dz=0.002)
        blob(F.p(0, 0, zc + 0.03), 0.032, "Gilt", rng, squash=(1, 1, 0.6), sub=1, rough=0.0)


def cobble(rng):
    for i, (x, z) in enumerate([(-0.6, 5.8), (0.6, 5.8), (-0.6, 6.7), (0.6, 6.7), (-0.6, 7.6), (0.6, 7.6),
                                (-0.6, 8.5), (0.6, 8.5)]):
        h = rng.uniform(-0.006, 0.006)
        F = frame((x + rng.uniform(-0.02, 0.02), -0.06 + h, z + rng.uniform(-0.02, 0.02)),
                  (rng.uniform(-0.01, 0.01), rng.uniform(-0.04, 0.04), rng.uniform(-0.01, 0.01)))
        F.box((0, 0, 0), (1.12, 0.09, 0.54), f"Paver{i % 2}", bevel=0.025)
    for sx in (-1, 1):
        for k in range(14):
            z = 5.5 + k * 0.25 + rng.uniform(-0.05, 0.05)
            blob(Vector((sx * (1.3 + rng.uniform(-0.03, 0.05)), -0.03, z)), rng.uniform(0.05, 0.08), "Pebble", rng,
                 squash=(1.2, 0.5, 1.0), sub=1, rough=0.15)


def statue(rng):
    F = frame((-9.0, 0, 6.0))
    F.box((0, 0.19, 0), (1.2, 0.38, 1.2), "GraniteDark", bevel=0.02)
    F.box((0, 0.395, 0), (1.26, 0.04, 1.26), "Granite", bevel=0.012)
    F.box((0, 0.52, 0), (1.0, 0.22, 1.0), "Granite", bevel=0.015)
    F.box((0, 0.645, 0), (1.05, 0.03, 1.05), "GraniteDark", bevel=0.008)
    F.box((0, 0.72, 0), (0.8, 0.13, 0.8), "Granite", bevel=0.012)
    F.box((0, 0.52, 0.505), (0.36, 0.12, 0.012), "OldBrass", bevel=0.004)
    # abstract apricot bud: five lobes, a slow twist, gold tip
    y0, hgt, segs, nh = 0.785, 1.12, 40, 18
    rows = []
    for j in range(nh + 1):
        t = j / nh
        base = 0.27 * math.sin(math.pi * min(1.0, 0.25 + t * 0.85)) ** 1.2 * (1 - 0.55 * t ** 1.5) + 0.02
        if t > 0.97:
            base = 0.02 + (1 - t) * 0.5
        row = []
        for i in range(segs + 1):
            th = math.tau * i / segs
            r = base * (1 + 0.07 * math.cos(5 * th + 2.6 * t)) if j > 0 else 0.13 * (1 + 0.04 * math.cos(5 * th))
            row.append(F.p(math.cos(th) * r, y0 + hgt * t, math.sin(th) * r))
        rows.append(row)
    surf(rows, "ColStone", (1, 0, 0))
    blob(F.p(0, 1.95, 0), 0.07, "Gilt", rng, sub=2, rough=0.0)
    lat(F, [(0.0, 0.785), (0.16, 0.785), (0.15, 0.81), (0.0, 0.81)], (0, 0, 0), "ColStone", segs=24)


def komodaru(F, label, rng):
    prof = [(0.0, -0.325), (0.28, -0.325), (0.31, -0.31), (0.325, -0.25), (0.332, 0.0), (0.325, 0.25), (0.31, 0.31),
            (0.28, 0.33), (0.2, 0.345), (0.0, 0.35)]
    lat(F, prof, (0, 0, 0), "Straw", segs=32)
    lat(F, [(0.312, 0.29), (0.322, 0.31), (0.29, 0.34), (0.2, 0.352)], (0, 0, 0), "StrawDark", segs=32, cap=False)
    for y in (-0.23, 0.0, 0.23):
        ring(F, (0, y, 0), "y", 0.336 - 0.03 * abs(y), 0.011, "Rope", seg=24, seg2=4)
    for k in range(6):
        a = k * math.tau / 6 + math.pi / 6
        pts = []
        for t in range(7):
            yy = -0.3 + 0.6 * t / 6
            rr = 0.333 + 0.004 - 0.12 * (yy / 0.33) ** 4 * 0.08
            pts.append(F.p(math.cos(a) * rr, yy, math.sin(a) * rr))
        polytube(pts, 0.009, "Rope", segs=5)
    # front label: paper with a coloured band and abstract brush marks
    rows = []
    for j in range(5):
        y = -0.19 + 0.38 * j / 4
        row = []
        for i in range(9):
            a = math.pi / 2 - 0.42 + 0.84 * i / 8
            row.append(F.p(math.cos(a) * 0.341, y, math.sin(a) * 0.341))
        rows.append(row)
    surf(rows, "LabelPaper", F.ez)
    for y0, y1 in ((0.13, 0.19), (-0.19, -0.14)):
        band = []
        for y in (y0, y1):
            band.append([F.p(math.cos(math.pi / 2 - 0.42 + 0.84 * i / 8) * 0.343, y,
                             math.sin(math.pi / 2 - 0.42 + 0.84 * i / 8) * 0.343) for i in range(9)])
        surf(band, label, F.ez)
    E = Fr(F.p(0, 0.0, 0.346), F.ex, F.ey, F.ez)
    disc(E, (0, 0, 0), 0.075, label, segs=24)
    blossom_mon(E, (0, 0, 0.0), 0.06, "LabelPaper", "LabelPaper", dz=0.0012)
    E.box((0, -0.105, -0.002), (0.012, 0.05, 0.004), "LabelInk")


def barrels(rng):
    zc = 5.6
    P = frame((-5.85, 0, zc))
    P.box((0, 0.1, 0), (1.62, 0.04, 0.82), "BenchX", bevel=0.01)
    for k in range(5):
        P.box((-0.64 + k * 0.32, 0.125, 0), (0.3, 0.012, 0.8), "BenchY", bevel=0.003)
    for sx in (-1, 1):
        for sz in (-1, 1):
            P.box((sx * 0.74, 0.04, sz * 0.34), (0.08, 0.08, 0.08), "BenchV", bevel=0.01)
    komodaru(frame((-5.5, 0.13 + 0.325, zc)), "LabelRed", rng)
    komodaru(frame((-6.2, 0.13 + 0.325, zc), (0, 0.25, 0)), "LabelBlue", rng)
    komodaru(frame((-5.85, 0.13 + 0.65 + 0.33, zc), (0, -0.15, 0)), "LabelOchre", rng)


# --------------------------------------------------------------------------
# Back-of-house: crates, trunk, tripod spot, cable, mic case
# --------------------------------------------------------------------------
def crate(F, w, h, d, rng):
    F.box((0, 0, 0), (w - 0.03, h - 0.03, d - 0.03), "CrateCore")
    n = 4
    for fx, fz, L, mat in ((0, 1, w, "CrateX"), (0, -1, w, "CrateX"), (1, 0, d, "CrateY"), (-1, 0, d, "CrateY")):
        for k in range(n):
            y = -h / 2 + (k + 0.5) * h / n
            c = (fx * (w / 2 - 0.008), y, fz * (d / 2 - 0.008))
            size = (L - 0.06, h / n - 0.012, 0.016) if fz else (0.016, h / n - 0.012, L - 0.06)
            F.box(c, size, mat)
    for sx in (-1, 1):
        for sz in (-1, 1):
            F.box((sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03)), (0.07, h, 0.07), "CrateV", bevel=0.006)
    for k in range(4):
        F.box((0, h / 2 - 0.008, -d / 2 + (k + 0.5) * d / 4), (w - 0.06, 0.016, d / 4 - 0.012), "CrateX")
    for sz in (-1, 1):
        F.box((0, 0, sz * (d / 2 + 0.002)), (w * 0.9, 0.06, 0.012), "CrateV", rz=math.atan2(h, w) * 0.9, bevel=0.003)


def equipment(rng):
    # (the code had them at z -2, in front of the right-back poster; moved into the back corner)
    for (x, y, z, w, h, d, ry) in ((6.35, 0.4, -4.3, 0.9, 0.8, 0.9, 0.1), (6.35, 1.2, -4.3, 0.85, 0.75, 0.85, -0.05),
                                   (6.25, 1.95, -4.3, 0.7, 0.6, 0.7, 0.15)):
        crate(frame((x, y, z), (0, ry, 0)), w, h, d, rng)
    # prop trunk
    T_ = frame((-6.5, 0.3, -2), (0, -0.1, 0))
    T_.box((0, 0, 0), (1.2, 0.56, 0.7), "Trunk", bevel=0.02)
    T_.box((0, 0.31, 0), (1.22, 0.07, 0.72), "Trunk", bevel=0.02)
    for y in (-0.16, 0.12):
        T_.box((0, y, 0.352), (1.2, 0.06, 0.012), "TrunkSlatX", bevel=0.004)
        T_.box((0, y, -0.352), (1.2, 0.06, 0.012), "TrunkSlatX", bevel=0.004)
        for sx in (-1, 1):
            T_.box((sx * 0.602, y, 0), (0.012, 0.06, 0.7), "TrunkSlatY", bevel=0.004)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                T_.box((sx * 0.57, sy * 0.27 + (0.04 if sy > 0 else 0), sz * 0.32), (0.08, 0.08, 0.08), "OldBrass",
                       bevel=0.01)
        ring(T_, (sx * 0.615, 0.08, 0), "x", 0.07, 0.01, "OldBrass", seg=16, seg2=4)
    T_.box((0, 0.2, 0.362), (0.14, 0.16, 0.02), "OldBrass", bevel=0.006)
    blob(T_.p(0, 0.18, 0.375), 0.02, "IronDark", rng, sub=0, rough=0.0)
    # tripod spotlight (lens glows in the bake; its light stays in code)
    S = frame((8, 0, 2), (0, 0.4, 0))
    for k in range(3):
        a = k * math.tau / 3 + 0.3
        rod(S, (0, 0.95, 0), (math.cos(a) * 0.42, 0.0, math.sin(a) * 0.42), 0.018, "IronDark", segs=6)
        blob(S.p(math.cos(a) * 0.42, 0.01, math.sin(a) * 0.42), 0.025, "Rubber", rng, sub=0, rough=0.0)
    lat(S, [(0.0, 0.85), (0.04, 0.85), (0.04, 1.0), (0.0, 1.0)], (0, 0, 0), "IronDark", segs=10)
    rod(S, (0, 1.0, 0), (0, 2.22, 0), 0.022, "IronDark", segs=8)
    d = (S.ez * math.cos(0.3) - S.ey * math.sin(0.3)).normalized()
    C = S.p(0, 2.4, 0.04)
    tlathe([(0.0, -0.16), (0.1, -0.16), (0.13, -0.13), (0.14, 0.1), (0.15, 0.12), (0.15, 0.15), (0.135, 0.15)], C,
           d, "IronDark", segs=20, cap=False)
    tlathe([(0.135, 0.14), (0.0, 0.145)], C, d, "Lens", segs=20, cap=False)
    for sg in (-1, 1):
        rod(S, (sg * 0.17, 2.4, 0.04), (sg * 0.17, 2.22, 0.0), 0.012, "IronDark", segs=6)
        lat(S, [(0.0, 0.0), (0.03, 0.0), (0.03, 0.025), (0.0, 0.025)], (sg * 0.145, 2.4, 0.04), "IronDark",
            axis=(S.ex * sg), segs=10)
    S.box((0, 2.22, 0.0), (0.36, 0.03, 0.05), "IronDark", bevel=0.006)
    # cable coil
    for k in range(3):
        wtorus(Vector((6.0 + 0.02 * k, 0.04 + 0.045 * k, -0.5 + 0.015 * k)), (0.08 * k, 1, 0), 0.2 - 0.012 * k, 0.026,
               "Rubber", seg=24, seg2=6)
    polytube([Vector((6.2, 0.06, -0.48)), Vector((6.45, 0.03, -0.3)), Vector((6.7, 0.025, -0.35)),
              Vector((6.9, 0.025, -0.6))], 0.025, "Rubber", segs=6)
    # mic case
    Mc = frame((-5.8, 0.07, -1.0), (0, 0.2, 0))
    Mc.box((0, -0.01, 0), (0.5, 0.1, 0.3), "CaseBlack", bevel=0.015)
    Mc.box((0, 0.05, 0), (0.5, 0.035, 0.3), "CaseBlack", bevel=0.012)
    for sx in (-1, 1):
        Mc.box((sx * 0.15, 0.04, 0.152), (0.04, 0.04, 0.01), "OldBrass", bevel=0.003)
    polytube([Mc.p(-0.06, 0.03, 0.155), Mc.p(-0.055, 0.03, 0.2), Mc.p(0.055, 0.03, 0.2), Mc.p(0.06, 0.03, 0.155)],
             0.011, "CaseBlack", segs=6)


# --------------------------------------------------------------------------
rng = random.Random(5505)
BUILD = [stage, hanamichi, seats, benches, taiko, lectern, curtain, backdrop, track_lights, andon, bonbori, ishidoro,
         torii, banners, columns, medallions, cobble, statue, barrels, equipment]
OUTSIDE = {ishidoro, torii, banners, columns, cobble, statue, barrels}
for fn in BUILD:
    n0 = len(bm.faces)
    fn(rng)
    bm.faces.ensure_lookup_table()
    for i in range(n0, len(bm.faces)):
        bm.faces[i][K.HOUSE] = 1 if fn in OUTSIDE else 0
    print("@@PIECE@@", fn.__name__, len(bm.faces) - n0, "faces")

for name, (hexc, strength) in EMIT.items():
    if name in MIDX:
        bsdf = next(n for n in MATS[MIDX[name]].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        bsdf.inputs["Emission Color"].default_value = (*srgb_to_lin(hexc), 1)
        bsdf.inputs["Emission Strength"].default_value = strength

me = bpy.data.meshes.new("Isi")
bm.to_mesh(me)
bm.free()
ob = bpy.data.objects.new("Isi", me)
scene.collection.objects.link(ob)
for m in MATS:
    me.materials.append(m)
print("@@STATS@@", tris(ob), "tris", len(me.vertices), "verts", len(MATS), "materials")
if arg("--stats", ""):
    from collections import Counter
    cnt = Counter()
    for p_ in me.polygons:
        cnt[MATS[p_.material_index].name] += p_.loop_total
    print("@@LOOPS@@", sorted(cnt.items(), key=lambda kv: -kv[1])[:20])
    raise SystemExit

# Bounce/occluders: the baked shell.
bounce = make_mat("ShellBounce", "#b08c62", 1.0)
extra = []
bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, "sorotan.glb"))
for o in bpy.context.selected_objects:
    if o.type == "MESH":
        o.data.materials.clear()
        o.data.materials.append(bounce)
        extra.append(o)
LIGHTS = add_lights(scene, track_y=4.66)
cyc = setup_cycles(margin=4)
cyc.max_bounces = 6
cyc.diffuse_bounces = 4
unwrap(ob, angle=85, margin=0.001)
if arg("--vstats", ""):
    from collections import defaultdict
    uvl = me.uv_layers.active.data
    seen = defaultdict(set)
    for f in me.polygons:
        for li in f.loop_indices:
            v = me.loops[li].vertex_index
            uv = uvl[li].uv
            key = (v, round(uv.x, 5), round(uv.y, 5), v if f.use_smooth else -1 - f.index)
            seen[MATS[f.material_index].name].add(key)
    tot = sum(len(v) for v in seen.values())
    nouv = len({(k[0], k[3]) for v in seen.values() for k in v})
    print("@@VSPLIT@@ verts", len(me.vertices), "normals-split", nouv, "with-uv", tot)
    print("@@VSTATS@@", tot, sorted(((k, len(v)) for k, v in seen.items()), key=lambda kv: -kv[1])[:25])
    raise SystemExit
img_e = bpy.data.images.new("emit", RES, RES, alpha=False, float_buffer=True)
bake_image(ob, MATS, img_e, "EMIT", 1)
emit = pixels_of(img_e)[..., :3]
bc = bake_albedo(ob, MATS, K.KINDS, RES, 32, unit=0.4)
img_l = bpy.data.images.new("light", RES, RES, alpha=False, float_buffer=True)
add_relief(MATS, K.KINDS)  # grain, pores and weave catch the baked light (relief.py)
bake_image(ob, MATS, img_l, "DIFFUSE", SAMPLES, pass_filter={"DIRECT", "INDIRECT"})
light = blur(pixels_of(img_l)[..., :3], max(1, RES // 1024))
srgb = lin_to_srgb(tone(bc * light + emit * EMIT_K, EXPOSURE))
img = save_webp(srgb, os.path.join(OUT, "sorotan-isi.webp"), 80)
bake_material(ob, img)
for o in LIGHTS + extra:
    bpy.data.objects.remove(o, do_unlink=True)
# Two meshes in one GLB (same atlas): each stays under 65,536 vertices, so indices stay 16-bit.
luar = ob.copy()
luar.data = ob.data.copy()
luar.name = luar.data.name = "Luar"
scene.collection.objects.link(luar)
import bmesh  # noqa: E402
for o_, keep in ((ob, 0), (luar, 1)):
    b2 = bmesh.new()
    b2.from_mesh(o_.data)
    lay = b2.faces.layers.int.get("house")
    bmesh.ops.delete(b2, geom=[f for f in b2.faces if f[lay] != keep], context="FACES")
    b2.to_mesh(o_.data)
    b2.free()
    o_.data.attributes.remove(o_.data.attributes["house"])
export_glb({"Isi", "Luar"}, os.path.join(OUT, "sorotan-isi.glb"))
