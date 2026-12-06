"""
Isi Aula (petak r6), dimodel di Blender dengan standar arsip.py,
menggantikan versi kotak/bidang dari kode, dengan isi dan warna desain
yang sama (commit d9076a49):

35 sticky note pastel di dinding belakang (bagian berperekat menempel,
ujung bawah melengkung keluar, kemiringan dan warna sama seperti kode),
8 bingkai sertifikat di dinding samping (bingkai kayu gelap dengan lis
emas, kertas krem, dua pita gelap dan garis tepi tipis; tulisan
"DONASIKAN KEKUATAN" tetap Text di kode), meja kayu (papan, ambang, kaki
bubut), alas kayu bundar untuk tudung kaca, maskot bertopi tinggi
(badan hitam, dasi kupu-kupu dan kaki merah muda, topi dengan pita
merah muda; tanpa wajah seperti di kode), dan taman bunga di tepi ruang
(tulip, daffodil, bunga bola, rumpun daun, capung yang hinggap di
batang ilalang) dengan posisi yang sama seperti FloralBorder di kode.

Ditambah kenang-kenangan (6 Des 2026): polaroid berselotip di kiri-kanan
dinding sticky note (isinya tempat dan benda saja: langit senja, lautan
penlight, panggung kosong, bunga, laut; tidak ada orang), lampu tumbler di
kedua dinding samping (bohlam menyala di tekstur dan ikut jadi lampu kecil
di bake cangkang lewat data/aula_bulbs.json), dan di meja: kartu lipat dan
surat bertulisan tangan, amplop bersegel, pulpen, satu polaroid. Atlas 4K.

Tetap di kode (pages/TamanAula.jsx): tulisan judul, tulisan sertifikat,
tudung kaca (transmisi), lampu sorot + berkasnya, semua lampu.

Cahaya dipanggang seperti cangkang (aula.py): lampu aula_lights.py,
cangkang ikut memantulkan cahaya, eksposur sama. Hasil: aula-isi.glb/.webp,
tampil unlit (BakedShell mesh "Isi" dan "Bunga").

Koordinat = koordinat ruangan three.js (meter). three (x, y, z) -> Blender (x, -z, y).

Jalankan dari akar repo (setelah aula.py), lalu aula.py sekali lagi dengan
--occluders 1 supaya isi ruangan ikut berbayang di lantai dan dinding:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/aula_isi.py -- \\
      [--exposure <shell exposure>] [--out public/models] [--res 4096] [--samples 256] [--stats 1] [--vstats 1]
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
    pixels_of, save_webp, setup_cycles, tris, unwrap,
)
from aula_lights import add_lights, tone  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 4096))
SAMPLES = int(arg("--samples", 256))
EXPOSURE = float(arg("--exposure", 3.224394245444711))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402

STICKY_PALETTE = ["#f4c5d5", "#f4a8b8", "#f4dba5", "#fae0a0", "#f4c898", "#c5e3c5", "#a8d8c8", "#b8d6e8",
                  "#90c0e0", "#d4c4e8", "#c8a8d8"]
FLORAL_COLORS = ["#f48aa8", "#f4a050", "#c878d8", "#5ac8d8", "#7898d8", "#f4d870", "#a8d488"]

K.PAL.update({f"Note{i}": (c, "plain") for i, c in enumerate(STICKY_PALETTE)})
K.PAL.update({f"Flo{i}": (c, "plain") for i, c in enumerate(FLORAL_COLORS)})
K.PAL.update({
    "CertPaper": ("#f5ede0", "plain"), "CertInk": ("#3a2818", "plain"), "CertRule": ("#c8b496", "plain"),
    "FrameH": ("#3a2818", "wood_h"), "FrameV": ("#3a2818", "wood_v"), "Gilt": ("#c8a050", "metal"),
    "TopX": ("#a07555", "wood_h"), "ApronX": ("#8a6244", "wood_h"), "ApronZ": ("#8a6244", "wood_y"),
    "Leg": ("#7a5a40", "wood_v"), "BaseWood": ("#6a4a32", "wood_h"),
    "Mascot": ("#1a1820", "cloth"), "MascotPink": ("#e85a78", "plain"), "Knot": ("#a83040", "plain"),
    "Stem": ("#4a7838", "plain"), "LeafA": ("#3a6028", "plain"), "LeafB": ("#4f7a34", "plain"),
    "DaffPetal": ("#f4d870", "plain"), "DaffCup": ("#e89020", "plain"),
    "Dragon": ("#2a5050", "plain"), "Wing": ("#b4e2e8", "plain"), "Reed": ("#7a8a50", "plain"),
    # keepsakes: polaroids (no people in them), fairy lights, handwritten cards
    "Polaroid": ("#f3efe6", "plain"), "PhotoDusk0": ("#f2a46a", "plain"), "PhotoDusk1": ("#d9788a", "plain"),
    "PhotoDusk2": ("#6a5a8e", "plain"), "PhotoNight": ("#1c1f33", "plain"), "PhotoStage": ("#2a2024", "plain"),
    "Beam": ("#f6d9a0", "plain"), "PhotoLeaf": ("#5c7d4a", "plain"), "PhotoSea": ("#6fa6c0", "plain"),
    "PhotoSand": ("#e8d6b0", "plain"), "Pen0": ("#ff6f9a", "plain"), "Pen1": ("#6fd0ff", "plain"),
    "Pen2": ("#ffe36f", "plain"), "Pen3": ("#9cff8a", "plain"), "Tape0": ("#e9b7c4", "cloth"),
    "Tape1": ("#b7d7c9", "cloth"), "Pin": ("#d24a5a", "plain"), "Ink": ("#2e2a3a", "plain"),
    "InkBlue": ("#2f4a8a", "plain"), "Card0": ("#fbf6ea", "plain"), "Card1": ("#f6e3e8", "plain"),
    "Card2": ("#e6eef6", "plain"), "Envelope": ("#efe3cc", "plain"), "Seal": ("#b23a48", "plain"),
    "Wire": ("#3b3a36", "plain"), "Bulb": ("#ffd28a", "plain"), "BulbCap": ("#8a8478", "metal"),
    "PenBody": ("#2b3d63", "plain"), "PenCap": ("#c8c2b4", "metal"),
})
BULBS = []  # three.js positions of the fairy-light bulbs, also lit as tiny lamps (aula_lights.py)

W, D, H, TH = 12.0, 10.0, 6.0, 0.12
BACK_Z = -D / 2


# --------------------------------------------------------------------------
# helpers (three.js coordinates)
# --------------------------------------------------------------------------
def frame(pos, rot=(0.0, 0.0, 0.0)):
    m = (Matrix.Translation(Vector(pos)) @ Matrix.Rotation(rot[0], 4, "X") @ Matrix.Rotation(rot[1], 4, "Y")
         @ Matrix.Rotation(rot[2], 4, "Z"))
    return Fr(m.translation.copy(), m.col[0].xyz.copy(), m.col[1].xyz.copy(), m.col[2].xyz.copy())


def surf(rows, m, want, smooth=True, both=False):
    """Shared-vertex grid over `rows` of three.js points; middle face checked against `want`.
    both=True adds a back copy 0.8 mm behind (thin sheets seen from both sides)."""
    def build(rr, flip):
        vs = [[bm.verts.new(B(p)) for p in row] for row in rr]
        fs = [face(bm, [vs[j][i], vs[j + 1][i], vs[j + 1][i + 1], vs[j][i + 1]], M(m), smooth)
              for j in range(len(rr) - 1) for i in range(len(rr[0]) - 1)]
        mid = fs[len(fs) // 2]
        if (mid.normal.dot(R(Vector(want))) < 0) != flip:
            for f in fs:
                f.normal_flip()
    build(rows, False)
    if both:
        w = Vector(want).normalized() * 0.0008
        build([[Vector(p) - w for p in row] for row in rows], True)


def polytube(pts, r, m, segs=5, r_end=None):
    pts = [Vector(p) for p in pts]
    rings, prev_u = [], None
    n = len(pts)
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


def basis(n):
    """Two unit vectors perpendicular to n."""
    n = Vector(n).normalized()
    ref = Vector((0, 1, 0)) if abs(n.y) < 0.9 else Vector((1, 0, 0))
    u = (ref - n * ref.dot(n)).normalized()
    return u, n.cross(u)


def ball(c, r, m, sub=1, squash=(1, 1, 1)):
    mat = Matrix.Translation(B(c)) @ Matrix.Diagonal((r * squash[0], r * squash[2], r * squash[1], 1.0))
    res = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0, matrix=mat)
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = M(m)
        f.smooth = True


def frustum_x(F, x0, x1, h0, h1, d0, d1, m):
    """Closed tapered block along F.ex from x0 (h0 x d0) to x1 (h1 x d1)."""
    def ring(x, h, d):
        return [F.p(x, -h / 2, -d / 2), F.p(x, h / 2, -d / 2), F.p(x, h / 2, d / 2), F.p(x, -h / 2, d / 2)]
    a, b = ring(x0, h0, d0), ring(x1, h1, d1)
    va = [bm.verts.new(B(p)) for p in a]
    vb = [bm.verts.new(B(p)) for p in b]
    cen = F.p((x0 + x1) / 2, 0, 0)
    fs = [face(bm, va[::-1], M(m)), face(bm, vb, M(m))]
    for i in range(4):
        i2 = (i + 1) % 4
        fs.append(face(bm, [va[i], va[i2], vb[i2], vb[i]], M(m)))
    for f in fs:
        if f.normal.dot(f.calc_center_median() - B(cen)) < 0:
            f.normal_flip()


import bmesh  # noqa: E402


# --------------------------------------------------------------------------
# back wall: sticky notes (StickyNoteGrid)
# --------------------------------------------------------------------------
def sticky_notes(rng):
    size, sp, cols, rows_ = 0.42, 0.55, 7, 5
    tw, th = (cols - 1) * sp, (rows_ - 1) * sp
    z0 = BACK_Z + TH / 2 + 0.002
    for r in range(rows_):
        for c in range(cols):
            x = c * sp - tw / 2
            y = 3.0 - (r * sp - th / 2)
            col = (r * 13 + c * 7 + r * c * 3) % len(STICKY_PALETTE)
            tilt = (((r * 7 + c * 3) % 10 - 5) / 5) * 0.07
            F = frame((x, y, z0), (0, 0, tilt))
            curl = rng.uniform(0.022, 0.04)
            twist = rng.uniform(-0.006, 0.006)
            grid_ = []
            nv, nu = 7, 4
            for j in range(nv + 1):
                v = j / nv  # 0 = top (adhesive strip), 1 = bottom edge
                row = []
                for i in range(nu + 1):
                    u = i / nu
                    k = max(0.0, (v - 0.34) / 0.66)
                    z = curl * k * k + twist * (u - 0.5) * k + 0.004 * ((u - 0.5) * 2) ** 2 * k
                    row.append(F.p((u - 0.5) * size, (0.5 - v) * size + 0.002 * k * k, z))
                grid_.append(row)
            surf(grid_, f"Note{col}", F.ez)


# --------------------------------------------------------------------------
# side walls: certificate frames (CertificateWallSide); labels stay Text in code
# --------------------------------------------------------------------------
def certificates(rng):
    w, h = 1.2, 0.85
    for side in (-1, 1):
        x = side * (W / 2 - TH / 2 - 0.02)
        ry = -side * math.pi / 2
        for (y, z) in ((4.0, -2.2), (4.0, 0.4), (2.4, -2.2), (2.4, 0.4)):
            F = frame((x, y, z), (0, ry, 0))
            F.box((0, 0, -0.01), (w, h, 0.02), "CertPaper", front=True)
            for sy in (-1, 1):
                F.box((0, sy * (h / 2 - 0.06), 0.0008), (w - 0.16, 0.06, 0.0016), "CertInk", front=True)
            # thin printed border
            ins = 0.035
            for sy in (-1, 1):
                F.box((0, sy * (h / 2 - ins), 0.0006), (w - 2 * ins, 0.004, 0.0012), "CertRule", front=True)
            for sx in (-1, 1):
                F.box((sx * (w / 2 - ins), 0, 0.0006), (0.004, h - 2 * ins, 0.0012), "CertRule", front=True)
            # moulded frame: outer bar + gilt fillet
            fw, fd = 0.06, 0.036
            for sy in (-1, 1):
                F.box((0, sy * (h / 2 + fw / 2), -0.02 + fd / 2), (w + 2 * fw, fw, fd), "FrameH", front=True)
                F.box((0, sy * (h / 2 + 0.005), 0.004), (w + 0.02, 0.01, 0.008), "Gilt", front=True)
            for sx in (-1, 1):
                F.box((sx * (w / 2 + fw / 2), 0, -0.02 + fd / 2), (fw, h, fd), "FrameV", front=True)
                F.box((sx * (w / 2 + 0.005), 0, 0.004), (0.01, h, 0.008), "Gilt", front=True)
            # top bar's slight rounded lip
            for sy in (-1, 1):
                F.box((0, sy * (h / 2 + fw - 0.008), -0.02 + fd + 0.003), (w + 2 * fw - 0.02, 0.016, 0.006),
                      "FrameH", front=True)


# --------------------------------------------------------------------------
# centre: table, cloche base, mascot
# --------------------------------------------------------------------------
def table(rng):
    T0 = G.sub(0, 0, 1.0)
    n = 5
    pw = 1.4 / n
    for k in range(n):
        T0.box((rng.uniform(-0.004, 0.004), 1.05, -0.7 + pw * (k + 0.5)), (2.4, 0.1, pw - 0.005), "TopX",
               bevel=0.008)
    for sz in (-1, 1):
        T0.box((0, 0.955, sz * 0.5875), (2.0, 0.09, 0.025), "ApronX")
    for sx in (-1, 1):
        tbox(T0.p(sx * 1.0875, 0.955, 0), Z, Y, X, (1.0, 0.09, 0.025), "ApronZ")
    prof = [(0.03, 0.0), (0.042, 0.012), (0.04, 0.04), (0.028, 0.09), (0.034, 0.16), (0.048, 0.3),
            (0.042, 0.5), (0.034, 0.62), (0.046, 0.68), (0.046, 0.71), (0.036, 0.74), (0.036, 0.9)]
    for sx in (-1, 1):
        for sz in (-1, 1):
            p = T0.p(sx * 1.05, 0, sz * 0.55)
            tlathe(prof, p, Y, "Leg", segs=12, cap=True)
            tbox(p + Vector((0, 0.95, 0)), X, Y, Z, (0.09, 0.1, 0.09), "Leg")
    # Round wooden base under the glass cloche (GlassBowl stays in code at y 1.18).
    tlathe([(0.30, 0.0), (0.335, 0.004), (0.345, 0.02), (0.345, 0.055), (0.335, 0.07), (0.325, 0.078),
            (0.3, 0.08)], (-0.3, 1.1, 1.0), Y, "BaseWood", segs=36, cap=True)


def mascot(rng):
    c = Vector((0.4, 1.1, 1.0))
    body = [(0.10, 0.025), (0.15, 0.03), (0.176, 0.07), (0.186, 0.18), (0.18, 0.32), (0.165, 0.46),
            (0.148, 0.58), (0.125, 0.655), (0.095, 0.705), (0.05, 0.73)]
    tlathe(body, c, Y, "Mascot", segs=24, cap=True)
    head = [(0.15 * math.sin(t), 0.85 - 0.15 * math.cos(t)) for t in [math.pi * (k + 0.5) / 12 for k in range(12)]]
    tlathe(head, c, Y, "Mascot", segs=24, cap=True)
    for sx in (-1, 1):
        ball(c + Vector((sx * 0.065, 0.028, 0.07)), 0.05, "MascotPink", sub=2, squash=(0.8, 0.55, 1.3))
    Fb = Fr(c + Vector((0, 0.70, 0.112)), X, Y, Z)
    for sx in (-1, 1):
        Fs = Fr(Fb.o, X * sx, Y, Z)
        frustum_x(Fs, 0.012, 0.09, 0.03, 0.078, 0.02, 0.014, "MascotPink")
    Fb.box((0, 0, 0.004), (0.036, 0.042, 0.03), "Knot", bevel=0.0)
    # top hat
    hy = c.y + 0.995
    tlathe([(0.11, 0.0), (0.168, 0.0), (0.184, 0.006), (0.186, 0.014), (0.172, 0.016), (0.112, 0.014)],
           (c.x, hy, c.z), Y, "Mascot", segs=32, cap=False)
    tlathe([(0.11, 0.012), (0.106, 0.06), (0.11, 0.13), (0.116, 0.165), (0.112, 0.172), (0.06, 0.174)],
           (c.x, hy, c.z), Y, "Mascot", segs=28, cap=True)
    tlathe([(0.11, 0.016), (0.113, 0.018), (0.112, 0.046), (0.108, 0.048)], (c.x, hy, c.z), Y, "MascotPink",
           segs=28, cap=False)


# --------------------------------------------------------------------------
# floral border (FloralBorder): same placement as the page, desktop count 80
# --------------------------------------------------------------------------
def blade(base, out, length, width, lift, m, rng, n=5, droop=0.5):
    """Double-sided strap leaf from base, rising and arching outwards along `out`."""
    out = Vector((out.x, 0, out.z)).normalized()
    side = Vector((0, 1, 0)).cross(out).normalized()
    rows = []
    for j in range(n + 1):
        t = j / n
        along = out * (length * t * 0.8) + Vector((0, 1, 0)) * (length * lift * math.sin(t * math.pi * (1 - droop * 0.5)))
        wv = width * math.sin(math.pi * min(0.98, 0.15 + 0.85 * t)) * (1.0 if t < 0.95 else 0.4)
        p = Vector(base) + along
        rows.append([p - side * wv / 2, p, p + side * wv / 2])
        rows[-1][1] = p + Vector((0, 1, 0)) * width * 0.12  # midrib crease
    surf(rows, m, Vector((0, 1, 0)), both=True)


def stem(base, top, r, m, segs=5):
    base, top = Vector(base), Vector(top)
    mid = base.lerp(top, 0.55) + Vector(((top - base).x * 0.3, 0, (top - base).z * 0.3))
    polytube([base, mid, top], r, m, segs=segs, r_end=r * 0.75)


def tulip(p, s, col, rng):
    lean = Vector((rng.uniform(-0.05, 0.05), 0, rng.uniform(-0.05, 0.05))) * s
    top = p + Vector((0, 0.34 * s, 0)) + lean
    stem(p, top, 0.012 * s, "Stem")
    n = (top - p).normalized()
    u, w = basis(n)
    # Closed cup: three petal tips rise a little at the top, shallow grooves between petals.
    prof = [(0.016, 0.0), (0.05, 0.02), (0.08, 0.06), (0.094, 0.11), (0.092, 0.15), (0.08, 0.185),
            (0.06, 0.205), (0.034, 0.216)]
    tipf = [0, 0, 0, 0, 0.15, 0.45, 0.8, 1.0]
    segs = 18
    rings = []
    for j, (rr, hh) in enumerate(prof):
        ring_ = []
        for i in range(segs):
            a = math.tau * i / segs
            tip = max(0.0, math.cos(3 * a)) ** 3
            groove = 1 - 0.05 * max(0.0, -math.cos(3 * a)) ** 4
            r_ = rr * s * groove * (1 - 0.18 * tipf[j] * (1 - tip))
            h_ = (hh + 0.024 * tipf[j] * tip) * s
            ring_.append(top + n * h_ + (u * math.cos(a) + w * math.sin(a)) * r_)
        rings.append(ring_)
    vs = [[bm.verts.new(B(q)) for q in row] for row in rings]
    for j in range(len(rings) - 1):
        for i in range(segs):
            i2 = (i + 1) % segs
            f = face(bm, [vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]], M(col), True)
            if f.normal.dot(f.calc_center_median() - B(top + n * prof[j][1] * s)) < 0:
                f.normal_flip()
    cap = face(bm, vs[-1], M(col), True)
    if cap.normal.dot(R(n)) < 0:
        cap.normal_flip()
    for k in range(2):
        a = rng.uniform(0, math.tau)
        blade(p + Vector((0, 0.01, 0)), Vector((math.cos(a), 0, math.sin(a))), 0.26 * s, 0.05 * s, 0.85,
              "LeafB", rng, droop=0.3)


def daffodil(p, s, rng):
    top = p + Vector((rng.uniform(-0.03, 0.03) * s, 0.30 * s, rng.uniform(-0.03, 0.03) * s))
    to_room = Vector((-p.x * 0.6, 0, 3.0 - p.z))
    to_room = to_room.normalized() if to_room.length > 1e-3 else Vector((0, 0, 1))
    n = (to_room * 0.75 + Vector((0, 0.66, 0))).normalized()
    head = top + n * 0.02 * s
    stem(p, top, 0.011 * s, "Stem")
    polytube([top, head], 0.01 * s, "Stem", segs=5)
    u, w = basis(n)
    for k in range(6):
        a = math.tau * k / 6 + rng.uniform(-0.1, 0.1)
        d = u * math.cos(a) + w * math.sin(a)
        e = n.cross(d)
        rows = []
        for j in range(4):
            t = j / 3
            L = 0.085 * s * t
            wid = 0.042 * s * math.sin(math.pi * (0.2 + 0.8 * t) * 0.92) * (1 - 0.6 * t * t)
            cupz = -0.012 * s * t * t
            c0 = head + d * (0.012 * s + L) + n * cupz
            rows.append([c0 - e * wid / 2, c0 + n * 0.002 * s, c0 + e * wid / 2])
        surf(rows, "DaffPetal", n, both=True)
    cup = [(0.016, 0.0), (0.024, 0.02), (0.03, 0.042), (0.037, 0.05), (0.031, 0.049), (0.02, 0.016), (0.008, 0.012)]
    tlathe([(r_ * s, h_ * s) for r_, h_ in cup], head, n, "DaffCup", segs=12, cap=False)
    blade(p + Vector((0, 0.01, 0)), Vector((-n.x + 0.3, 0, -n.z + 0.2)), 0.24 * s, 0.032 * s, 1.0, "LeafB", rng,
          droop=0.2)


def round_flower(p, s, col, rng):
    top = p + Vector((rng.uniform(-0.03, 0.03) * s, 0.24 * s, rng.uniform(-0.03, 0.03) * s))
    stem(p, top, 0.011 * s, "Stem")
    cen = top + Vector((0, 0.06 * s, 0))
    # Dense head of rounded florets (hydrangea-like): one sphere lumped around 42 spiral points.
    mat = Matrix.Translation(B(cen)) @ Matrix.Diagonal((0.095 * s, 0.095 * s, 0.09 * s, 1.0))
    res = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0, matrix=mat)
    cc = B(cen)
    pts = []
    for k in range(42):
        yy = 1 - 2 * (k + 0.5) / 42
        rr = math.sqrt(max(0.0, 1 - yy * yy))
        a = k * 2.39996 + rng.uniform(-0.1, 0.1)
        pts.append(Vector((math.cos(a) * rr, -math.sin(a) * rr, yy)))  # Blender axes (z up)
    for v in res["verts"]:
        dvec = (v.co - cc).normalized()
        lump = max(math.exp(-((dvec - q).length_squared) / 0.035) for q in pts)
        v.co = cc + (v.co - cc) * (0.9 + 0.13 * lump)
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = M(col)
        f.smooth = True
    for k in range(2):
        a = rng.uniform(0, math.tau)
        blade(p + Vector((0, 0.008, 0)), Vector((math.cos(a), 0, math.sin(a))), 0.2 * s, 0.04 * s, 0.6, "LeafB",
              rng, droop=0.6)


def leaf_clump(p, s, rot, rng):
    for k in range(5):
        a = rot + math.tau * k / 5 + rng.uniform(-0.25, 0.25)
        d = Vector((math.cos(a), 0, math.sin(a)))
        blade(p + Vector((0, 0.005, 0)), d, rng.uniform(0.22, 0.3) * s, rng.uniform(0.09, 0.12) * s,
              rng.uniform(0.45, 0.7), "LeafA" if k % 2 else "LeafB", rng, droop=0.9)


def dragonfly(p, s, rng):
    # Perched on a reed instead of hanging in the air.
    tip = p + Vector((rng.uniform(-0.04, 0.04) * s, 0.26 * s, rng.uniform(-0.04, 0.04) * s))
    polytube([p, p.lerp(tip, 0.5) + Vector((0.01 * s, 0, 0)), tip], 0.005 * s, "Reed", segs=5, r_end=0.003 * s)
    a = rng.uniform(0, math.tau)
    d = Vector((math.cos(a), 0, math.sin(a)))
    e = Vector((0, 1, 0)).cross(d)
    body0 = tip + Vector((0, 0.012 * s, 0))
    head = body0 + d * 0.03 * s
    ball(head, 0.011 * s, "Dragon", sub=1)
    polytube([head - d * 0.008 * s, body0 - d * 0.02 * s], 0.009 * s, "Dragon", segs=6, r_end=0.007 * s)
    polytube([body0 - d * 0.02 * s, body0 - d * 0.08 * s + Vector((0, -0.004 * s, 0)),
              body0 - d * 0.14 * s + Vector((0, -0.01 * s, 0))], 0.0045 * s, "Dragon", segs=5, r_end=0.003 * s)
    for (off, L, wd) in ((0.0, 0.075, 0.019), (-0.018, 0.068, 0.017)):
        base = body0 + d * off * s
        for sg in (-1, 1):
            sw = e * sg
            back = -d * 0.012 * s
            pts = [base, base + sw * L * s * 0.35 + d * wd * s * 0.5, base + sw * L * s + back * 0.4,
                   base + sw * L * s * 0.6 + back]
            rows = [[pts[0], pts[1]], [pts[3], pts[2]]]
            surf(rows, "Wing", Vector((0, 1, 0)), smooth=False, both=True)


def flowers(rng):
    for i in range(80):
        zone = i % 4
        seed = ((i * 41) % 100) / 100
        seed2 = ((i * 23 + 7) % 100) / 100
        pad = 0.4
        if zone == 0:
            x = (seed - 0.5) * (W - pad * 2)
            z = BACK_Z + pad + seed2 * 0.8
        elif zone == 1:
            x = -W / 2 + pad + seed2 * 0.8
            z = (seed - 0.5) * (D - 2.5) - 0.3
        elif zone == 2:
            x = W / 2 - pad - seed2 * 0.8
            z = (seed - 0.5) * (D - 2.5) - 0.3
        else:
            sd = 1 if seed > 0.5 else -1
            x = sd * (3 + seed2 * 2.5)
            z = 2 + seed2 * 2
        if math.hypot(x, z - 1) < 2.0:
            continue
        vs = (i * 17 + 3) % 10
        col = f"Flo{(i * 3) % len(FLORAL_COLORS)}"
        s = 0.8 + ((i * 11) % 50) / 100
        p = Vector((x, 0.0, z))
        r2 = random.Random(9000 + i)
        if vs < 3:
            tulip(p, s, col, r2)
        elif vs < 5:
            daffodil(p, s, r2)
        elif vs < 7:
            round_flower(p, s, col, r2)
        elif vs < 9:
            leaf_clump(p, s, (i * 0.7) % math.tau, r2)
        else:
            dragonfly(p, s, r2)


# --------------------------------------------------------------------------
rng = random.Random(6606)
# --------------------------------------------------------------------------
# keepsakes: what people leave behind in a hall like this
# --------------------------------------------------------------------------
def scribble(F, x, y, w, rows, m, rng, gap=0.012, th=0.0022, z=0.0004):
    """Handwritten lines: a run of short word strokes per row, slightly wavy."""
    for r in range(rows):
        xx = x - w / 2
        end = x + w / 2 - (rng.uniform(0, w * 0.4) if r == rows - 1 else 0)
        while xx < end:
            ln = min(rng.uniform(0.008, 0.026), end - xx)
            F.box((xx + ln / 2, y - r * gap + rng.uniform(-0.0008, 0.0008), z), (ln, th, 0.0008), m,
                  rz=rng.uniform(-0.08, 0.08), front=True)
            xx += ln + rng.uniform(0.003, 0.006)


def photo(F, kind, pw, ph, rng):
    """Picture inside a polaroid: places and things only, never people."""
    z = 0.0012
    if kind == "dusk":  # sky at sundown over the theatre roofline
        for i, m in enumerate(("PhotoDusk0", "PhotoDusk1", "PhotoDusk2")):
            F.box((0, ph / 2 - ph * (i + 0.5) / 3, z), (pw, ph / 3, 0.0008), m, front=True)
        F.box((0, -ph / 2 + 0.008, z + 0.0006), (pw, 0.016, 0.0008), "PhotoNight", front=True)
    elif kind == "lights":  # a sea of penlights in the dark
        F.box((0, 0, z), (pw, ph, 0.0008), "PhotoNight", front=True)
        for k in range(22):
            F.box((rng.uniform(-pw / 2 + 0.004, pw / 2 - 0.004), rng.uniform(-ph / 2 + 0.004, ph * 0.1), z + 0.0006),
                  (0.004, 0.004, 0.0008), f"Pen{k % 4}", front=True)
    elif kind == "stage":  # empty stage, one beam
        F.box((0, 0, z), (pw, ph, 0.0008), "PhotoStage", front=True)
        F.box((0, 0.004, z + 0.0006), (pw * 0.22, ph * 0.9, 0.0008), "Beam", rz=0.05, front=True)
    elif kind == "leaves":  # flowers by the road
        F.box((0, 0, z), (pw, ph, 0.0008), "PhotoLeaf", front=True)
        for k in range(9):
            F.box((rng.uniform(-pw / 2 + 0.006, pw / 2 - 0.006), rng.uniform(-ph / 2 + 0.006, ph / 2 - 0.006),
                   z + 0.0006), (0.008, 0.008, 0.0008), f"Flo{k % 7}", rz=0.785, front=True)
    else:  # sea
        F.box((0, ph / 4, z), (pw, ph / 2, 0.0008), "PhotoSea", front=True)
        F.box((0, -ph / 4, z), (pw, ph / 2, 0.0008), "PhotoSand", front=True)


def polaroid(F, kind, rng, s=1.0, tape=True):
    w, h = 0.088 * s, 0.107 * s
    F.box((0, 0, 0), (w, h, 0.0012), "Polaroid", front=True)
    pw = w - 0.012 * s
    photo(Fr(F.p(0, h / 2 - 0.006 * s - pw / 2, 0), F.ex, F.ey, F.ez), kind, pw, pw, rng)
    scribble(F, 0, -h / 2 + 0.013 * s, w * 0.7, 1, "InkBlue", rng, th=0.0016, z=0.0012)
    if tape:
        F.box((0, h / 2 - 0.002, 0.0016), (0.034 * s, 0.014 * s, 0.0006), rng.choice(("Tape0", "Tape1")),
              rz=rng.uniform(-0.25, 0.25), front=True)


def keepsakes(rng):
    kinds = ["dusk", "lights", "stage", "leaves", "sea"]
    # polaroids taped beside the sticky-note wall, a loose cluster on each side
    z0 = BACK_Z + TH / 2 + 0.003
    for side in (-1, 1):
        for k in range(5):
            x = side * (2.32 + (k % 2) * 0.44 + rng.uniform(-0.04, 0.04))
            y = 3.95 - k * 0.5 + rng.uniform(-0.04, 0.04)
            F = frame((x, y, z0), (0, 0, rng.uniform(-0.16, 0.16)))
            polaroid(F, kinds[(k + (side > 0) * 2) % 5], rng, s=3.0)
    # fairy lights swagged along both side walls above the certificates
    for side in (-1, 1):
        x = side * (W / 2 - TH / 2 - 0.035)
        hooks = [-4.4, -2.9, -1.4, 0.1, 1.6]
        for a, b in zip(hooks, hooks[1:]):
            pts = []
            for k in range(13):
                t = k / 12
                pts.append(Vector((x, 4.95 - 0.26 * 4 * t * (1 - t), a + (b - a) * t)))
            polytube(pts, 0.004, "Wire", segs=4)
            for k in range(1, 8):
                t = k / 8
                p = Vector((x - side * 0.006, 4.95 - 0.26 * 4 * t * (1 - t) - 0.03, a + (b - a) * t))
                tlathe([(0.008, 0.0), (0.009, 0.012)], p + Vector((0, 0.012, 0)), Y, "BulbCap", segs=8, cap=True)
                ball(p, 0.016, "Bulb", sub=1, squash=(1, 1.35, 1))
                BULBS.append((p.x, p.y, p.z))
        for zz in hooks:  # little hooks the string hangs from
            ball(Vector((x, 4.96, zz)), 0.012, "BulbCap", sub=1)
    # on the table: handwritten tent cards, a letter in an envelope, a pen, a polaroid set down
    top = 1.1
    for (x, z, rot, m) in ((0.95, 0.75, 0.35, "Card0"), (-1.0, 1.45, -0.5, "Card1"), (1.02, 1.42, 2.9, "Card2")):
        Fc = frame((x, top, z), (0, rot, 0))
        hgt, a = 0.1, 0.36
        for sgn in (-1, 1):  # two leaves of a folded card leaning together at the ridge
            up = Fc.ey * math.cos(a) - Fc.ez * (sgn * math.sin(a))
            n = Fc.ey * math.sin(a) + Fc.ez * (sgn * math.cos(a))
            Fp = Fr(Fc.p(0, hgt / 2 * math.cos(a), sgn * hgt / 2 * math.sin(a)), Fc.ex * sgn, up, n)
            Fp.box((0, 0, -0.0006), (0.15, hgt, 0.0012), m)
            scribble(Fp, 0, 0.028, 0.11, 4, "Ink" if sgn > 0 else "InkBlue", rng, gap=0.014)
    Fe = frame((-0.95, top + 0.002, 0.62), (0, 0.22, 0))
    Fe.box((0, 0, 0), (0.22, 0.004, 0.13), "Envelope")
    tlathe([(0.012, 0.0), (0.012, 0.002)], Fe.p(0, 0.002, 0.0), Y, "Seal", segs=12, cap=True)
    Fl = frame((-0.86, top + 0.0052, 0.66), (0, -0.12, 0))
    Fl.box((0, 0, 0), (0.18, 0.0012, 0.24), "Card0")
    Fw = Fr(Fl.p(0, 0.0007, 0), Fl.ex, -Fl.ez, Fl.ey)  # writing on the letter's top face
    scribble(Fw, 0, 0.09, 0.14, 11, "Ink", rng, gap=0.016, z=0.0)
    tlathe([(0.0045, 0.0), (0.0045, 0.12), (0.0012, 0.135)], (-0.62, top + 0.0045, 0.8), Vector((0.92, 0, -0.38)),
           "PenBody", segs=8, cap=True)
    tlathe([(0.005, 0.0), (0.005, 0.03)], (-0.62, top + 0.0045, 0.8), Vector((-0.92, 0, 0.38)), "PenCap", segs=8,
           cap=True)
    c, sn = math.cos(0.4), math.sin(0.4)
    Fpol = Fr(Vector((0.75, top + 0.0007, 1.55)), Vector((c, 0, -sn)), Vector((-sn, 0, -c)), Y)
    polaroid(Fpol, "lights", rng, s=2.0, tape=False)


BUILD = [sticky_notes, certificates, table, mascot, keepsakes, flowers]
GARDEN = {flowers}
for fn in BUILD:
    n0 = len(bm.faces)
    fn(rng)
    bm.faces.ensure_lookup_table()
    for i in range(n0, len(bm.faces)):
        bm.faces[i][K.HOUSE] = 1 if fn in GARDEN else 0
    print("@@PIECE@@", fn.__name__, len(bm.faces) - n0, "faces")

me = bpy.data.meshes.new("Isi")
bm.to_mesh(me)
bm.free()
ob = bpy.data.objects.new("Isi", me)
scene.collection.objects.link(ob)
for m in MATS:
    me.materials.append(m)
print("@@STATS@@", tris(ob), "tris", len(me.vertices), "verts", len(MATS), "materials")
if arg("--stats", ""):
    raise SystemExit

import json  # noqa: E402
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "aula_bulbs.json"), "w") as fh:
    json.dump([[round(v, 4) for v in b] for b in BULBS], fh)
bounce = make_mat("ShellBounce", "#c8bca8", 1.0)
extra = []
bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, "aula.glb"))
for o in bpy.context.selected_objects:
    if o.type == "MESH":
        o.data.materials.clear()
        o.data.materials.append(bounce)
        extra.append(o)
LIGHTS = add_lights(scene)
cyc = setup_cycles(margin=4)
cyc.max_bounces = 6
cyc.diffuse_bounces = 4
unwrap(ob, angle=85, margin=0.001)
if arg("--vstats", ""):
    from collections import defaultdict
    uvl = me.uv_layers.active.data
    lay = me.attributes["house"].data
    seen = defaultdict(set)
    for f in me.polygons:
        for li in f.loop_indices:
            v = me.loops[li].vertex_index
            uv = uvl[li].uv
            seen[lay[f.index].value].add((v, round(uv.x, 5), round(uv.y, 5), v if f.use_smooth else -1 - f.index))
    print("@@VSTATS@@ export verts per mesh", {k: len(v) for k, v in seen.items()})
    raise SystemExit
bc = bake_albedo(ob, MATS, K.KINDS, RES, 32, unit=0.4)
img_l = bpy.data.images.new("light", RES, RES, alpha=False, float_buffer=True)
add_relief(MATS, K.KINDS)  # grain, pores and weave catch the baked light (relief.py)
bake_image(ob, MATS, img_l, "DIFFUSE", SAMPLES, pass_filter={"DIRECT", "INDIRECT"})
light = blur(pixels_of(img_l)[..., :3], max(1, RES // 1024))
srgb = lin_to_srgb(tone(bc * light, EXPOSURE))
# Fairy-light bulbs glow: an emission mask of the Bulb material, painted warm white over the lit result.
for m in MATS:
    nt = m.node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    em = nt.nodes.new("ShaderNodeEmission")
    em.name = "MASK"
    em.inputs["Color"].default_value = (1, 1, 1, 1) if m.name == "Bulb" else (0, 0, 0, 1)
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
img_m = bpy.data.images.new("mask", RES, RES, alpha=False, float_buffer=True)
bake_image(ob, MATS, img_m, "EMIT", 4)
mask = pixels_of(img_m)[..., :1]
srgb = srgb * (1 - mask) + mask * [[[1.0, 0.84, 0.56]]]
for m in MATS:
    nt = m.node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    nt.nodes.remove(nt.nodes["MASK"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
img = save_webp(srgb, os.path.join(OUT, "aula-isi.webp"), 80)
bake_material(ob, img)
for o in LIGHTS + extra:
    bpy.data.objects.remove(o, do_unlink=True)
# Two meshes in one GLB (same atlas): each stays under 65,536 vertices, so indices stay 16-bit.
bunga = ob.copy()
bunga.data = ob.data.copy()
bunga.name = bunga.data.name = "Bunga"
scene.collection.objects.link(bunga)
for o_, keep in ((ob, 0), (bunga, 1)):
    b2 = bmesh.new()
    b2.from_mesh(o_.data)
    lay = b2.faces.layers.int.get("house")
    bmesh.ops.delete(b2, geom=[f for f in b2.faces if f[lay] != keep], context="FACES")
    b2.to_mesh(o_.data)
    b2.free()
    o_.data.attributes.remove(o_.data.attributes["house"])
export_glb({"Isi", "Bunga"}, os.path.join(OUT, "aula-isi.glb"))
