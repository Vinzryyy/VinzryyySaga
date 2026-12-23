"""
Kereta Kenangan Helisma (Kepulauan Kereta Kenangan), standar arsip.py.
Lokomotif uap tangki kecil zaman dulu dan satu gerbong kayu berpelitur
dengan interior yang bisa dinaiki. Skala Peta: warga ±0,65 unit (mata 0,6),
1 m ≈ 0,42 unit; lebar rel 0,42 (rel meteran). Asal (0, 0, 0) = puncak rel
di tengah sumbu, depan lokomotif +z lokal. Eli tidak pernah digambar.

Potongan (satu atlas, kereta.glb / kereta.webp / kereta-n.webp):
- Lokomotif: rangka, ketel, kotak asap, cerobong, kubah kuningan, tangki
  samping, kabin dengan pintu belakang menghadap tungku, bak batu bara,
  bemper, penyapu rel, lampu minyak. Roda dan batang terpisah.
- BatangUtama: batang utama dari pena engkol as tengah (asal) ke kepala silang,
  panjang 0,60 ke +z; KepalaSilang: kepala silang dan batang piston, asal di
  pena kepala silang (y 0,22). Keduanya di x ±0,33 dan digerakkan di kode.
- AsLoko: satu as roda penggerak (dua roda ruji r 0,17, engkol ±x berbeda
  90°, jari engkol 0,075), pusat di sumbu as. Dipasang di z −0,55 / −0,05 /
  0,45, y 0,17.
- BatangLoko: batang penghubung satu sisi (panjang 1,0 antar pena engkol),
  pusat di tengah batang. Dipasang di x ±0,305, mengikuti engkol.
- PapanKepala: cincin kuningan + tulisan "Kenangan" untuk papan bundar di
  muka kotak asap (z 1,215, y 0,68); bidang warnanya digambar di kode
  supaya bisa berganti warna per pulau.
- Gerbong: badan kayu jati, jendela berujung lengkung yang terbuka (kaca
  diturunkan, bisa melihat keluar), dua pintu tengah (lubang), atap
  bertingkat dengan jendela atap, interior: lantai papan, kursi hadap-
  hadapan berlapis beludru hijau, rak barang kuningan, tiga lampu minyak,
  papan bab di atas pintu ujung, bingkai poster, peron ujung berpagar.
  Lantai dalam y 0,30; kursi y 0,47; mata duduk ±0,72.
- AsGerbong: as roda gerbong (r 0,12), pusat di sumbu. Di z ±0,85 ±0,22,
  y 0,12.
- PintuGerbong: satu daun pintu geser (0,31 × 0,70), asal di tengah bawah;
  ditutup di z 0 / x ±0,487, dibuka dengan menggeser 0,31 ke +z (tepat
  sampai tepi jendela, tidak menutupinya).

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/kereta.py -- \\
      [--out public/models] [--res 3072] [--samples 128] [--stats 1]
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 3072))
SAMPLES = int(arg("--samples", 128))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403

FONT_PATH = "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"
FONT = bpy.data.fonts.load(FONT_PATH) if os.path.exists(FONT_PATH) else None

K.PAL.update({
    "LocoBlack": ("#2a2622", "steel"), "LocoBlackLow": ("#1e1b18", "steel"), "Smokebox": ("#302d2a", "steel"),
    "RedOxide": ("#7a2c22", "paint"), "IronDark": ("#24201c", "steel"), "Steel": ("#5a5850", "steel"),
    "Coal": ("#141210", "plain"), "Brass": ("#a8823e", "metal"), "BrassDark": ("#7a5e2e", "metal"),
    "Teak": ("#6a3c22", "wood_v"), "TeakH": ("#6a3c22", "wood_h"), "TeakDark": ("#47281a", "wood_v"),
    "TeakTrim": ("#3a2014", "wood_h"), "FloorPlank": ("#5a4232", "wood_y"), "Ceiling": ("#e4d6b8", "plaster"),
    "RoofCanvas": ("#3c3936", "paint"), "GlassDark": ("#2a3236", "plain"), "LampGlass": ("#f2dca8", "plain"),
    "Moquette": ("#3e6656", "cloth"), "MoquetteDark": ("#2f5144", "cloth"), "BoardDark": ("#2a2420", "wood_h"),
    "PaperWarm": ("#efe0c0", "cloth"), "PaperInk": ("#5a4a3c", "plain"), "Gauge": ("#efe8d8", "plain"),
    "LocoGreen": ("#21402f", "plain"), "LocoGreenDark": ("#1a3226", "plain"), "Garis": ("#c79b4a", "metal"),
    "Tembaga": ("#9a5a38", "metal"), "Selang": ("#191816", "plain"),
    "DindingKrem": ("#e8dcc0", "plain"), "LangitKrem": ("#efe6d2", "plain"), "TeakDalam": ("#7d4a2b", "wood_v"),
    "Tirai": ("#c9a566", "cloth"), "KainKepala": ("#f0e6d0", "cloth"), "KacaSusu": ("#dbe6e0", "plain"), "KacaPagi": ("#a9bfc2", "plain"),
    "KoperCoklat": ("#8a5630", "plain"), "KoperBiru": ("#3c566b", "plain"), "KoperKrem": ("#c8ab7c", "plain"), "Tali": ("#4a2f1e", "plain"),
    "Kelopak": ("#cf7f86", "plain"), "Teh": ("#a85a24", "plain"),
})

SEG = 28


def V3(x, y, z):
    return Vector((x, y, z))


def text_mesh(txt, c, ex, ey, ez, size, depth, m):
    """Raised letters in the (ex, ey) plane at c, extruded `depth` along ez."""
    cu = bpy.data.curves.new("T", "FONT")
    cu.body = txt
    if FONT:
        cu.font = FONT
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.size = 1.0
    cu.extrude = 0.5
    cu.resolution_u = 1
    ob = bpy.data.objects.new("T", cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    c, ex, ey, ez = Vector(c), Vector(ex), Vector(ey), Vector(ez)
    vs = [K.bm.verts.new(B(c + ex * (v.co.x * size) + ey * (v.co.y * size) + ez * ((v.co.z + 0.5) * depth)))
          for v in me.vertices]
    for p in me.polygons:
        try:
            if p.normal.z < (0.5 if size < 0.052 else -0.5):
                continue                                                 # punggung huruf, dan sisi huruf kecil: tidak kelihatan
            f = K.bm.faces.new([vs[i] for i in p.vertices])
            f.material_index = M(m)
        except ValueError:
            pass
    ob.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.curves.remove(cu)


def cyl(c, axis, r, length, m, segs=SEG, cap=True, r1=None):
    """Cylinder from c along axis (three.js vector) of given length."""
    prof = [(r, 0.0), (r if r1 is None else r1, length)]
    return tlathe(prof, c, axis, m, segs=segs, cap=cap)


def ring(c, axis, r0, r1, w, m, segs=SEG):
    """Thick ring (tyre/rim) centred on c, width w along axis."""
    a = Vector(axis).normalized()
    p0 = Vector(c) - a * (w / 2)
    tlathe([(r0, 0.0), (r1, 0.0), (r1, w), (r0, w), (r0, 0.0)], p0, a, m, segs=segs, smooth=False)


def pipa(pts, r, m, segs=6):
    polytube([Vector(p) for p in pts], r, m, segs=segs)


def lengkung(a, b, c, n=6):
    """Titik lengkung halus dari a ke c lewat arah b (Bezier kuadrat)."""
    a, b, c = Vector(a), Vector(b), Vector(c)
    return [a * (1 - k / n) ** 2 + b * (2 * k / n * (1 - k / n)) + c * (k / n) ** 2 for k in range(n + 1)]


def bingkai(x, sx, z0, z1, y0, y1, m="Garis", w=0.006):
    """Garis hias persegi di bidang x (menghadap sx)."""
    for y in (y0, y1):
        tbox(V3(x + sx * 0.0012, y, (z0 + z1) / 2), X, Y, Z, (0.0024, w, z1 - z0 + w), m)
    for z in (z0, z1):
        tbox(V3(x + sx * 0.0012, (y0 + y1) / 2, z), X, Y, Z, (0.0024, y1 - y0 - w, w), m)


def paku(pts, m, r=0.0055):
    """Paku keling: limas segi lima kecil, cukup dari jarak pandang pemain; arahnya menjauhi sumbu badan."""
    pts = [Vector(p) for p in pts]
    for p in pts:
        n = V3(p.x, 0, 0) if abs(p.z - pts[0].z) > 1e-6 or len({round(q.x, 4) for q in pts}) == 1 else V3(p.x, p.y - 0.68, 0)
        if p.z > 1.0 and abs(p.z - 1.03) < 1e-6:
            n = Z
        n = n.normalized()
        u = n.cross(Z if abs(n.z) < 0.9 else X).normalized()
        w = n.cross(u)
        k5 = [p + (u * math.cos(math.tau * k / 5) + w * math.sin(math.tau * k / 5)) * r for k in range(5)]
        for a, b in zip(k5, k5[1:] + k5[:1]):
            poly([a, b, p + n * r * 0.8], m, want=n + (a + b) / 2 - p, smooth=True)


def bantal(prof, x0, x1, m, alur=0, dalam=0.0, buang=None):
    """Bantalan: garis tepi (z, y) ditarik sepanjang x; alur = jumlah lajur jahitan yang mencekung."""
    n = max(1, alur * 4)
    cz = sum(p[0] for p in prof) / len(prof)
    cy = sum(p[1] for p in prof) / len(prof)
    kol = []
    for k in range(n + 1):
        x = x0 + (x1 - x0) * k / n
        c = 1.0 - dalam * (1 - abs(math.sin(math.pi * alur * k / n)) ** 0.5) if alur else 1.0
        kol.append([V3(x, cy + (y - cy) * c, cz + (z - cz) * c) for z, y in prof + prof[:1]])
    for a, b in zip(kol[:-1], kol[1:]):
        for i in range(len(prof)):
            p = [a[i], a[i + 1], b[i + 1], b[i]]
            mid = (p[0] + p[1]) / 2 - V3(p[0].x, cy, cz)
            if buang and mid.normalized().dot(buang) > 0.8:                # sisi yang menempel ke rangka
                continue
            poly(p, m, want=mid, smooth=True)
    s = 1 if x1 > x0 else -1
    poly([p for p in kol[0][:-1]], m, want=V3(-s, 0, 0))
    poly([p for p in kol[-1][:-1]], m, want=V3(s, 0, 0))


def tepi_bulat(z0, z1, y0, y1, r, n=2):
    out = []
    for cz, cy, a0 in ((z1 - r, y1 - r, 0), (z0 + r, y1 - r, 90), (z0 + r, y0 + r, 180), (z1 - r, y0 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            out.append((cz + math.cos(a) * r, cy + math.sin(a) * r))
    return out


# =========================================================== roda dan as
def wheel(cx, r, w, spokes, m_tyre, m_body, rng, crank_a=None, rc=0.0, inner=1):
    """Spoked wheel in the y-z plane at x = cx, centre (cx, 0, 0). inner = +1/-1: side the flange faces."""
    ring(V3(cx, 0, 0), X, r - 0.028, r, w, m_tyre)
    ring(V3(cx + inner * w * 0.32, 0, 0), X, r - 0.01, r + 0.022, w * 0.36, m_tyre)       # flange
    ring(V3(cx, 0, 0), X, r - 0.05, r - 0.027, w * 0.7, m_body)                          # rim
    cyl(V3(cx - w * 0.45, 0, 0), X, r * 0.22, w * 0.9, m_body, segs=12)                  # hub
    for k in range(spokes):
        a = math.tau * k / spokes
        d = V3(0, math.sin(a), math.cos(a))
        beam(V3(cx, 0, 0) + d * (r * 0.2), V3(cx, 0, 0) + d * (r - 0.045), 0.016, w * 0.42, m_body,
             up=X)
    if crank_a is not None:
        # Counterweight opposite the crank, crank boss and pin on the outer face.
        a = crank_a + math.pi
        pts = []
        for k in range(7):
            t = a - 0.7 + 1.4 * k / 6
            pts.append(V3(cx - inner * (w * 0.5 + 0.002), math.sin(t) * (r - 0.05), math.cos(t) * (r - 0.05)))
        for k in range(6, -1, -1):
            t = a - 0.5 + 1.0 * k / 6
            pts.append(V3(cx - inner * (w * 0.5 + 0.002), math.sin(t) * (r * 0.42), math.cos(t) * (r * 0.42)))
        poly(pts, m_body, want=V3(-inner, 0, 0))
        pc = V3(cx - inner * w * 0.5, math.sin(crank_a) * rc, math.cos(crank_a) * rc)
        cyl(pc, V3(-inner, 0, 0), 0.03, 0.02, m_body, segs=10)
        cyl(pc + V3(-inner * 0.02, 0, 0), V3(-inner, 0, 0), 0.014, 0.03, "Steel", segs=8)


def as_loko(rng):
    """Driving axle: two wheels, cranks quartered (right +x at 0, left at 90°)."""
    r, w = 0.17, 0.05
    cyl(V3(-0.22, 0, 0), X, 0.03, 0.44, "IronDark", segs=10)
    wheel(0.235, r, w, 12, "Steel", "RedOxide", rng, crank_a=0.0, rc=0.075, inner=-1)
    wheel(-0.235, r, w, 12, "Steel", "RedOxide", rng, crank_a=math.pi / 2, rc=0.075, inner=1)


def batang_loko(rng):
    """Coupling rod along z between crank pins 1.0 apart, centred at the origin."""
    L = 1.0
    tbox(V3(0, 0, 0), X, Y, Z, (0.018, 0.034, L), "Steel", bevel=0.006)
    for z in (-L / 2, 0.0, L / 2):
        cyl(V3(-0.012, 0, z), X, 0.036, 0.024, "Steel", segs=12)
        cyl(V3(-0.014, 0, z), X, 0.016, 0.028, "IronDark", segs=8)


def batang_utama(rng):
    L = 0.6
    tbox(V3(0, 0, L / 2), X, Y, Z, (0.014, 0.03, L - 0.05), "Steel", bevel=0.005)
    for sx in (-1, 1):
        tbox(V3(sx * 0.0075, 0, L / 2), X, Y, Z, (0.002, 0.012, L - 0.14), "IronDark")   # alur batang
    cyl(V3(-0.03, 0, 0), X, 0.017, 0.06, "Steel", segs=12)
    cyl(V3(-0.012, 0, 0), X, 0.036, 0.024, "Steel", segs=18)
    cyl(V3(-0.014, 0, 0), X, 0.024, 0.028, "Brass", segs=14)
    cyl(V3(-0.011, 0, L), X, 0.026, 0.022, "Steel", segs=16)


def kepala_silang(rng):
    for sx in (-1, 1):
        tbox(V3(sx * 0.018, 0, 0), X, Y, Z, (0.01, 0.052, 0.075), "Steel", bevel=0.003)
    tbox(V3(0, 0.026, 0), X, Y, Z, (0.05, 0.014, 0.085), "Steel", bevel=0.003)
    tbox(V3(0, 0, 0.042), X, Y, Z, (0.046, 0.036, 0.014), "Steel")
    cyl(V3(-0.026, 0, 0), X, 0.011, 0.052, "Brass", segs=10)
    cyl(V3(0, 0, 0.04), Z, 0.0105, 0.24, "Steel", segs=10)


def as_gerbong(rng):
    r, w = 0.12, 0.04
    cyl(V3(-0.22, 0, 0), X, 0.022, 0.44, "IronDark", segs=8)
    for sx in (1, -1):
        cx = sx * 0.232
        ring(V3(cx, 0, 0), X, r - 0.03, r, w, "Steel")
        ring(V3(cx + sx * -w * 0.32, 0, 0), X, r - 0.01, r + 0.016, w * 0.36, "Steel")
        cyl(V3(cx - w * 0.45, 0, 0), X, r - 0.028, w * 0.5, "IronDark", segs=SEG)       # disc centre
        cyl(V3(cx - w * 0.6, 0, 0), X, 0.035, w * 1.2, "IronDark", segs=10)


# =========================================================== lokomotif
def lamp_oil(c, rng, s=1.0):
    """Small oil headlamp: box body, round lens, chimney."""
    tbox(c + V3(0, 0.05 * s, 0), X, Y, Z, (0.08 * s, 0.1 * s, 0.07 * s), "LocoBlack", bevel=0.006)
    cyl(c + V3(0, 0.05 * s, 0.035 * s), Z, 0.03 * s, 0.012 * s, "Brass", segs=12)
    cyl(c + V3(0, 0.05 * s, 0.046 * s), Z, 0.024 * s, 0.002, "LampGlass", segs=12)
    cyl(c + V3(0, 0.1 * s, 0), Y, 0.015 * s, 0.04 * s, "LocoBlack", segs=8, r1=0.01 * s)
    polytube([c + V3(-0.03 * s, 0.1 * s, 0), c + V3(0, 0.13 * s, 0), c + V3(0.03 * s, 0.1 * s, 0)], 0.003, "Steel",
             segs=4)


def buffer_beam(z, sgn, rng):
    tbox(V3(0, 0.27, z), X, Y, Z, (0.7, 0.12, 0.05), "RedOxide", bevel=0.008)
    for sx in (-1, 1):
        cyl(V3(sx * 0.25, 0.27, z), V3(0, 0, sgn), 0.028, 0.07, "IronDark", segs=10)
        cyl(V3(sx * 0.25, 0.27, z + sgn * 0.07), V3(0, 0, sgn), 0.045, 0.014, "Steel", segs=14)
    tbox(V3(0, 0.27, z + sgn * 0.05), X, Y, Z, (0.05, 0.035, 0.08), "IronDark")
    polytube([V3(0, 0.27, z + sgn * 0.09), V3(0, 0.25, z + sgn * 0.12), V3(0, 0.27, z + sgn * 0.14)], 0.009,
             "IronDark", segs=5)


def lokomotif(rng):
    rng = random.Random(501)
    PY = 0.37                                                            # running plate
    # --- inner frames, running plate, valances
    for sx in (-1, 1):
        tbox(V3(sx * 0.16, 0.25, 0.05), X, Y, Z, (0.03, 0.16, 2.2), "LocoBlackLow")
    tbox(V3(0, PY, 0.05), X, Y, Z, (0.76, 0.025, 2.3), "LocoBlack", bevel=0.004)
    for sx in (-1, 1):
        tbox(V3(sx * 0.375, PY - 0.03, 0.05), X, Y, Z, (0.012, 0.05, 2.3), "LocoBlack")
    buffer_beam(1.17, 1, rng)
    buffer_beam(-1.09, -1, rng)
    for k in range(7):                                                   # cowcatcher
        x = -0.27 + 0.09 * k
        beam(V3(x * 0.85, 0.26, 1.2), V3(x, 0.04, 1.34), 0.016, 0.016, "IronDark")
    beam(V3(-0.3, 0.05, 1.33), V3(0.3, 0.05, 1.33), 0.02, 0.02, "IronDark")
    # --- outside cylinders + steam chests, ahead of the leading wheels
    for sx in (-1, 1):
        cx = sx * 0.33
        cyl(V3(cx, 0.22, 0.7), Z, 0.07, 0.32, "LocoBlack", segs=14)
        for z in (0.7, 1.02):
            cyl(V3(cx, 0.22, z - 0.008), Z, 0.077, 0.016, "Steel", segs=14)
        tbox(V3(cx, 0.32, 0.86), X, Y, Z, (0.1, 0.06, 0.28), "LocoBlack", bevel=0.01)
        tbox(V3(cx, 0.26, 0.54), X, Y, Z, (0.03, 0.012, 0.32), "Steel")                # slide bar
        tbox(V3(cx, 0.31, 0.385), X, Y, Z, (0.03, 0.11, 0.02), "LocoBlackLow")          # gantungan rel luncur
        cyl(V3(cx, 0.22, 0.685), Z, 0.024, 0.02, "Brass", segs=12)                      # paking batang piston
        for z in (0.76, 0.95):
            ring(V3(cx, 0.22, z), Z, 0.069, 0.0735, 0.014, "Garis", segs=20)
        paku([V3(cx + math.cos(a) * 0.06, 0.22 + math.sin(a) * 0.06, 1.03) for a in [math.tau * k / 8 for k in range(8)]], "Steel", 0.006)
    # --- boiler
    zb0, zb1, rb, yb = -0.36, 0.94, 0.27, 0.68
    cyl(V3(0, yb, zb0), Z, rb, zb1 - zb0, "LocoBlack", segs=40, cap=False)
    for z in (-0.1, 0.22, 0.56):
        ring(V3(0, yb, z), Z, rb - 0.002, rb + 0.006, 0.02, "Brass", segs=40)
    for sx in (-1, 1):                                                   # handrails
        polytube([V3(sx * (rb + 0.03), yb + 0.14, z) for z in (-0.3, 0.92)], 0.007, "Brass", segs=5)
        for z in (-0.2, 0.3, 0.8):
            polytube([V3(sx * (rb - 0.02), yb + 0.12, z), V3(sx * (rb + 0.03), yb + 0.14, z)], 0.005, "Steel", segs=4)
    # smokebox, door, saddle
    cyl(V3(0, yb, zb1), Z, rb + 0.02, 0.24, "Smokebox", segs=40)
    ring(V3(0, yb, zb1 + 0.24), Z, rb + 0.005, rb + 0.03, 0.018, "IronDark", segs=40)
    cyl(V3(0, yb, zb1 + 0.24), Z, rb - 0.02, 0.02, "Smokebox", segs=40, r1=rb - 0.06)
    # pintu kotak asap: engsel, paku keling, pegangan; pipa hembus dan pompa udara di sampingnya
    for dy in (-0.075, 0.075):
        beam(V3(0.15, yb + dy, zb1 + 0.263), V3(0.262, yb + dy, zb1 + 0.25), 0.022, 0.012, "Steel", up=Y)
    cyl(V3(0.268, yb - 0.1, zb1 + 0.25), Y, 0.009, 0.2, "Steel", segs=10)
    for z in (zb1 + 0.02, zb1 + 0.22):
        paku([V3(math.sin(a) * (rb + 0.021), yb + math.cos(a) * (rb + 0.021), z)
              for a in [-2.1 + 4.2 * k / 22 for k in range(23)] if abs(a) > 0.32], "Smokebox")
    pipa([V3(math.sin(a) * 0.235, yb + math.cos(a) * 0.235, zb1 + 0.285) for a in [-0.62 + 1.24 * k / 10 for k in range(11)]],
         0.0065, "Brass")
    for a in (-0.62, 0.62):
        pipa([V3(math.sin(a) * 0.235, yb + math.cos(a) * 0.235, zb1 + 0.24), V3(math.sin(a) * 0.235, yb + math.cos(a) * 0.235, zb1 + 0.285)], 0.006, "Steel")
    cyl(V3(-0.335, PY + 0.02, 0.8), Y, 0.042, 0.11, "LocoBlack", segs=18)
    cyl(V3(-0.335, PY + 0.13, 0.8), Y, 0.026, 0.05, "Steel", segs=14)
    cyl(V3(-0.335, PY + 0.18, 0.8), Y, 0.04, 0.1, "LocoGreen", segs=18)
    for y in (PY + 0.03, PY + 0.12, PY + 0.19, PY + 0.27):
        ring(V3(-0.335, y, 0.8), Y, 0.038, 0.046, 0.008, "Brass", segs=18)
    pipa(lengkung(V3(-0.335, PY + 0.28, 0.8), V3(-0.33, PY + 0.4, 0.8), V3(-0.25, yb + 0.12, 0.72)), 0.008, "Tembaga")
    for sx in (-1, 1):                                                   # pipa pasir dan pipa air
        pipa(lengkung(V3(sx * 0.06, yb + rb + 0.03, 0.05), V3(sx * 0.3, yb + 0.25, 0.05), V3(sx * 0.262, yb + 0.06, 0.05))
             , 0.007, "Tembaga")
        pipa([V3(sx * 0.2, yb + 0.2, -0.36), V3(sx * 0.2, yb + 0.2, 0.62)] + lengkung(V3(sx * 0.2, yb + 0.2, 0.66), V3(sx * 0.2, yb + 0.2, 0.74),
             V3(sx * 0.262, yb + 0.08, 0.74)), 0.008, "Tembaga")
        for y in (0.3, 0.2, 0.11):                                       # tangga depan
            tbox(V3(sx * 0.37, y, 1.08), X, Y, Z, (0.07, 0.01, 0.12), "IronDark")
        tbox(V3(sx * 0.337, 0.23, 1.08), X, Y, Z, (0.008, 0.26, 0.1), "IronDark")
        pipa([V3(sx * 0.35, PY, 1.14), V3(sx * 0.35, PY + 0.2, 1.14)] + lengkung(V3(sx * 0.35, PY + 0.22, 1.14), V3(sx * 0.35, PY + 0.27, 1.14), V3(sx * 0.3, PY + 0.27, 1.1), 4), 0.007, "Brass")
        # selang rem di bemper depan
        pipa(lengkung(V3(sx * 0.12, 0.3, 1.19), V3(sx * 0.12, 0.3, 1.27), V3(sx * 0.12, 0.17, 1.25)), 0.012, "Selang")
    for a in (0.6, 2.2, 3.8, 5.4):                                       # door clamps round the rim
        tbox(V3(math.cos(a) * (rb - 0.01), yb + math.sin(a) * (rb - 0.01), zb1 + 0.255), X, Y, Z,
             (0.025, 0.025, 0.02), "Steel")
    tbox(V3(0, PY + 0.06, zb1 + 0.12), X, Y, Z, (0.46, 0.1, 0.24), "Smokebox")
    # chimney, domes, safety valves
    tlathe([(0.075, 0.0), (0.07, 0.12), (0.075, 0.2), (0.105, 0.26), (0.11, 0.29), (0.09, 0.29), (0.07, 0.24)],
           V3(0, yb + rb - 0.03, zb1 + 0.12), Y, "LocoBlack", segs=30)
    tlathe([(0.125, 0.0), (0.1, 0.018), (0.082, 0.05), (0.076, 0.07)], V3(0, yb + rb - 0.012, zb1 + 0.12), Y, "LocoBlack", segs=30)
    ring(V3(0, yb + rb + 0.235, zb1 + 0.12), Y, 0.104, 0.112, 0.03, "Brass", segs=30)
    tlathe([(0.11, 0.0), (0.1, 0.04), (0.095, 0.1), (0.07, 0.15), (0.03, 0.17), (0.0, 0.175)],
           V3(0, yb + rb - 0.04, 0.42), Y, "Brass", segs=30)
    tlathe([(0.085, 0.0), (0.075, 0.05), (0.05, 0.1), (0.0, 0.115)], V3(0, yb + rb - 0.03, 0.05), Y, "LocoGreen",
           segs=26)
    ring(V3(0, yb + rb + 0.012, 0.05), Y, 0.08, 0.087, 0.01, "Brass", segs=26)
    for sx in (-1, 1):
        cyl(V3(sx * 0.03, yb + rb - 0.02, -0.22), Y, 0.016, 0.1, "Brass", segs=8)
    # side tanks hugging the boiler, rivet bands, filler caps, number plates
    for sx in (-1, 1):
        tbox(V3(sx * 0.32, 0.555, 0.2), X, Y, Z, (0.12, 0.33, 0.9), "LocoGreen", bevel=0.012)
        bingkai(sx * 0.38, sx, -0.2, 0.6, 0.425, 0.685)
        bingkai(sx * 0.38, sx, -0.185, 0.585, 0.44, 0.67, "RedOxide", 0.003)
        for y in (0.404, 0.706):
            paku([V3(sx * 0.38, y, -0.225 + 0.05 * k) for k in range(18)], "LocoGreenDark", 0.0045)
        for z in (-0.232, 0.632):
            paku([V3(sx * 0.38, 0.44 + 0.04 * k, z) for k in range(7)], "LocoGreenDark", 0.0045)
        pipa([V3(sx * 0.345, 0.74, -0.2), V3(sx * 0.345, 0.752, -0.19), V3(sx * 0.345, 0.752, 0.44), V3(sx * 0.345, 0.74, 0.45)], 0.006, "Brass")
        tbox(V3(sx * 0.375, PY - 0.03, 0.05), X, Y, Z, (0.0145, 0.006, 2.28), "RedOxide")
        tbox(V3(sx * 0.32, 0.73, 0.55), X, Y, Z, (0.07, 0.02, 0.07), "Brass")
        tbox(V3(sx * 0.382, 0.56, 0.38), X, Y, Z, (0.006, 0.08, 0.18), "Brass", bevel=0.003)
        text_mesh("2018", V3(sx * 0.386, 0.56, 0.38), V3(0, 0, -sx), Y, V3(sx, 0, 0), 0.055, 0.004, "TeakTrim")
    # --- cab
    zc0, zc1, cw, yc0, yc1 = -1.06, -0.38, 0.72, PY + 0.01, 1.14
    hw, t = cw / 2, 0.022
    tbox(V3(0, (yc0 + yc1) / 2, zc1), X, Y, Z, (0.16, yc1 - yc0, t), "LocoGreen")
    for sx in (-1, 1):
        tbox(V3(sx * 0.31, (yc0 + yc1) / 2, zc1), X, Y, Z, (0.1, yc1 - yc0, t), "LocoGreen")
        tbox(V3(sx * 0.17, (yc0 + 0.82) / 2, zc1), X, Y, Z, (0.18, 0.82 - yc0, t), "LocoGreen")
        tbox(V3(sx * 0.17, (1.0 + yc1) / 2, zc1), X, Y, Z, (0.18, yc1 - 1.0, t), "LocoGreen")
        ring(V3(sx * 0.17, 0.91, zc1), Z, 0.08, 0.095, 0.03, "Brass", segs=28)
    for sx in (-1, 1):
        x = sx * hw
        tbox(V3(x, (yc0 + yc1) / 2, zc1 - 0.12), X, Y, Z, (t, yc1 - yc0, 0.24), "LocoGreen")
        tbox(V3(x, (yc0 + 0.7) / 2, -0.81), X, Y, Z, (t, 0.7 - yc0, 0.38), "LocoGreen")
        tbox(V3(x, (1.04 + yc1) / 2, -0.81), X, Y, Z, (t, yc1 - 1.04, 0.38), "LocoGreen")
        tbox(V3(x, (yc0 + yc1) / 2, zc0 + 0.03), X, Y, Z, (t, yc1 - yc0, 0.06), "LocoGreen")
        tbox(V3(x + sx * 0.004, 0.7, -0.81), X, Y, Z, (0.012, 0.02, 0.4), "TeakTrim")          # arm rest
        bingkai(x + sx * t / 2, sx, zc0 + 0.03, zc1 - 0.03, yc0 + 0.03, 0.665)
        bingkai(x + sx * t / 2, sx, -1.005, -0.615, 0.72, 1.045, "Brass", 0.012)
        paku([V3(x + sx * t / 2, 1.1, -1.03 + 0.05 * k) for k in range(13)], "LocoGreenDark", 0.0045)
        cyl(V3(x + sx * t / 2, 0.53, -0.72), V3(sx, 0, 0), 0.07, 0.005, "Brass", segs=28)
        cyl(V3(x + sx * (t / 2 + 0.005), 0.53, -0.72), V3(sx, 0, 0), 0.061, 0.001, "RedOxide", segs=28)
        text_mesh("K 1", V3(x + sx * (t / 2 + 0.006), 0.53, -0.72), V3(0, 0, -sx), Y, V3(sx, 0, 0), 0.06, 0.004, "Garis")
        for z in (zc1 - 0.25, zc0 + 0.07):
            polytube([V3(x + sx * 0.015, 0.45, z), V3(x + sx * 0.015, 1.0, z)], 0.007, "Brass", segs=5)
        tbox(V3(x + sx * 0.04, 0.25, -0.8), X, Y, Z, (0.08, 0.012, 0.16), "IronDark")          # step
        beam(V3(x + sx * 0.01, PY - 0.02, -0.72), V3(x + sx * 0.04, 0.25, -0.72), 0.012, 0.01, "IronDark")
    tbox(V3(0, (yc0 + 0.76) / 2, zc0), X, Y, Z, (cw, 0.76 - yc0, t), "LocoGreen")
    tbox(V3(0, (yc0 + 0.66) / 2, zc0 + 0.12), X, Y, Z, (cw - 0.06, 0.66 - yc0, 0.2), "LocoBlackLow")
    for k in range(14):
        ball(V3(rng.uniform(-0.28, 0.28), 0.67, zc0 + 0.12 + rng.uniform(-0.08, 0.08)), rng.uniform(0.02, 0.035),
             "Coal", sub=1, rng=rng, rough=0.3)
    tbox(V3(0, yc0 + 0.01, (zc0 + zc1) / 2), X, Y, Z, (cw - 0.04, 0.02, zc1 - zc0 - 0.02), "FloorPlank")
    # arched roof with rain strips
    def ry(a):
        return yc1 + math.cos(a) * 0.12 - 0.12 * math.cos(0.6) + 0.02
    rows = [[V3(math.sin(a) * 0.48, ry(a), zc0 - 0.08), V3(math.sin(a) * 0.48, ry(a), zc1 + 0.06)]
            for a in [-0.6 + 1.2 * k / 8 for k in range(9)]]
    cols = [[r[0] for r in rows], [r[1] for r in rows]]
    surf(cols, "RoofCanvas", (0, 1, 0))
    surf([[p - V3(0, 0.012, 0) for p in cols[0]], [p - V3(0, 0.012, 0) for p in cols[1]]], "LocoBlackLow", (0, -1, 0))
    for sx in (-1, 1):
        a = sx * 0.45
        polytube([V3(math.sin(a) * 0.48, ry(a) + 0.01, zc0 - 0.06), V3(math.sin(a) * 0.48, ry(a) + 0.01, zc1 + 0.04)],
                 0.006, "LocoBlackLow", segs=4)
    # backhead: firebox door (glow lit in code), gauges, gauge glasses, regulator
    tbox(V3(0, 0.74, zc1 - 0.04), X, Y, Z, (0.5, 0.66, 0.04), "LocoBlack")
    tbox(V3(0, 0.58, zc1 - 0.065), X, Y, Z, (0.18, 0.13, 0.012), "IronDark", bevel=0.004)
    tbox(V3(0, 0.58, zc1 - 0.072), X, Y, Z, (0.12, 0.08, 0.004), "RedOxide")
    for sx in (-1, 1):
        cyl(V3(sx * 0.12, 0.92, zc1 - 0.06), V3(0, 0, -1), 0.045, 0.02, "Brass", segs=14)
        cyl(V3(sx * 0.12, 0.92, zc1 - 0.081), V3(0, 0, -1), 0.036, 0.002, "Gauge", segs=14)
        cyl(V3(sx * 0.2, 0.76, zc1 - 0.07), Y, 0.012, 0.16, "LampGlass", segs=6)
    polytube([V3(-0.1, 1.02, zc1 - 0.06), V3(0.0, 1.04, zc1 - 0.1), V3(0.1, 1.02, zc1 - 0.06)], 0.01, "Brass", segs=5)
    for sx in (-1, 1):                                                   # pipa tembaga di muka tungku
        pipa([V3(sx * 0.2, 0.92, zc1 - 0.07), V3(sx * 0.2, 1.0, zc1 - 0.07)] + lengkung(V3(sx * 0.2, 1.01, zc1 - 0.07), V3(sx * 0.2, 1.06, zc1 - 0.07), V3(sx * 0.14, 1.06, zc1 - 0.07), 4), 0.006, "Tembaga")
        pipa([V3(sx * 0.2, 0.76, zc1 - 0.07), V3(sx * 0.2, 0.48, zc1 - 0.07)], 0.007, "Tembaga")
        cyl(V3(sx * 0.2, 0.7, zc1 - 0.085), V3(0, 0, -1), 0.018, 0.006, "RedOxide", segs=14)
    tbox(V3(0, ry(0) + 0.012, (zc0 + zc1) / 2), X, Y, Z, (0.2, 0.024, 0.26), "LocoBlackLow", bevel=0.006)
    # whistle, sand boxes, lamps, headboard bracket
    cyl(V3(0.1, ry(0) - 0.01, zc1 + 0.04), Y, 0.01, 0.06, "Brass", segs=8)
    cyl(V3(0.1, ry(0) + 0.05, zc1 + 0.04), Y, 0.022, 0.06, "Brass", segs=10)
    for sx in (-1, 1):
        tbox(V3(sx * 0.3, PY + 0.06, -0.3), X, Y, Z, (0.1, 0.1, 0.1), "LocoBlack", bevel=0.01)
    lamp_oil(V3(0, yb + rb + 0.02, zb1 + 0.2), rng, 1.0)
    lamp_oil(V3(0.22, 0.76, zc0 - 0.04), rng, 0.8)
    tbox(V3(0, yb - 0.1, zb1 + 0.265), X, Y, Z, (0.04, 0.08, 0.012), "IronDark")


def papan_kepala(rng):
    """Brass ring + raised lettering; the coloured face disc is drawn in code (r 0.15 at z 0)."""
    ring(V3(0, 0, 0.0), Z, 0.15, 0.17, 0.025, "Brass", segs=28)
    text_mesh("Kenangan", V3(0, 0.0, 0.006), X, Y, Z, 0.055, 0.004, "TeakTrim")
    for k in range(10):
        a = math.tau * k / 10
        ball(V3(math.cos(a) * 0.16, math.sin(a) * 0.16, 0.013), 0.006, "BrassDark", sub=1)


# =========================================================== gerbong
GW = 0.47           # half width of the body (outer face)
GL = 1.5            # half length of the body
YF = 0.30           # floor top
YW0, YW1 = 0.62, 0.92   # window band
YE = 1.12           # eaves (top of side wall)
WIN_Z = (-1.22, -0.63, 0.63, 1.22)
WIN_W = 0.34
DOOR_W = 0.32
DOOR_H = 1.0
WT = 0.035          # wall thickness


def roof_y(x):
    """Main roof profile (outer), outside the clerestory."""
    return YE + 0.13 * (1 - min(1.0, abs(x) / 0.53) ** 1.6)


def arch_fill(xs, zc, w, ytop, h, inward):
    """Fill the two upper corners of a window opening so its top reads as an arch (both wall faces)."""
    n = 6
    arc = [(zc - w / 2 + w * k / (2 * n), ytop - h + h * math.sin(math.pi / 2 * k / n)) for k in range(n + 1)]
    arc_r = [(2 * zc - z, y) for z, y in reversed(arc)]
    for pts, corner in ((arc, (zc - w / 2, ytop)), (arc_r, (zc + w / 2, ytop))):
        for xx, want in ((xs, V3(-inward, 0, 0)), (xs + inward * WT, V3(inward, 0, 0))):
            for (z0, y0), (z1, y1) in zip(pts[:-1], pts[1:]):
                poly([V3(xx, corner[1], corner[0]), V3(xx, y0, z0), V3(xx, y1, z1)], "Teak", want=want)
        rows = [[V3(xs, y, z), V3(xs + inward * WT, y, z)] for z, y in pts]
        surf([[r[0] for r in rows], [r[1] for r in rows]], "TeakTrim", (0, -1, 0))


def side_wall(sx):
    """Side wall at x = sx*GW with arched windows (open) and a centre door opening."""
    x = sx * GW - sx * WT / 2
    inward = -sx
    zs = sorted([(-GL, -DOOR_W / 2), (DOOR_W / 2, GL)])
    for za, zb in zs:
        # lower band (below windows) and header (above windows)
        tbox(V3(x, (YF - 0.06 + YW0) / 2, (za + zb) / 2), X, Y, Z, (WT, YW0 - YF + 0.06, zb - za), "Teak")
        tbox(V3(x, (YW1 + YE) / 2, (za + zb) / 2), X, Y, Z, (WT, YE - YW1, zb - za), "Teak")
        # piers between windows
        edges = [za] + [e for zc in WIN_Z if za < zc < zb for e in (zc - WIN_W / 2, zc + WIN_W / 2)] + [zb]
        for p0, p1 in zip(edges[0::2], edges[1::2]):
            if p1 - p0 > 1e-4:
                tbox(V3(x, (YW0 + YW1) / 2, (p0 + p1) / 2), X, Y, Z, (WT, YW1 - YW0, p1 - p0), "Teak")
    # header over the door
    tbox(V3(x, (DOOR_H + YE) / 2, 0), X, Y, Z, (WT, YE - DOOR_H, DOOR_W), "Teak")
    xo = sx * GW
    for zc in WIN_Z:
        arch_fill(xo, zc, WIN_W, YW1, 0.07, inward)
        # window frame: sill, lowered sash visible inside the wall, frame strips
        tbox(V3(xo + sx * 0.006, YW0 - 0.008, zc), X, Y, Z, (0.03, 0.016, WIN_W + 0.04), "TeakTrim", bevel=0.004)
        tbox(V3(x, YW0 - 0.09, zc), X, Y, Z, (WT * 0.4, 0.14, WIN_W - 0.01), "GlassDark")    # sash in pocket
        for dz in (-WIN_W / 2 - 0.008, WIN_W / 2 + 0.008):
            tbox(V3(xo + sx * 0.004, (YW0 + YW1) / 2 - 0.02, zc + dz), X, Y, Z, (0.012, YW1 - YW0 - 0.06, 0.016),
                 "TeakTrim")
    # lajur papan, garis emas, papan nama
    for k in range(46):
        z = -GL + 0.05 + k * 0.0644
        if abs(z) > DOOR_W / 2 + 0.05 and abs(abs(z) - 0.92) > 0.1:
            tbox(V3(xo + sx * 0.0008, (YF + YW0) / 2 - 0.02, z), X, Y, Z, (0.0016, YW0 - YF - 0.05, 0.0035), "TeakTrim")
    for za, zb in ((-GL + 0.03, -DOOR_W / 2 - 0.05), (DOOR_W / 2 + 0.05, GL - 0.03)):
        for y in (YW0 - 0.05, YF - 0.028):
            tbox(V3(xo + sx * 0.0016, y, (za + zb) / 2), X, Y, Z, (0.0032, 0.005, zb - za), "Garis")
        zc = (za + zb) / 2
        tbox(V3(xo + sx * 0.004, 1.045, zc), X, Y, Z, (0.008, 0.075, 0.92), "LocoGreen", bevel=0.002)
        bingkai(xo + sx * 0.008, sx, zc - 0.45, zc + 0.45, 1.016, 1.074, "Garis", 0.004)
        text_mesh("KERETA KENANGAN", V3(xo + sx * 0.0085, 1.045, zc), V3(0, 0, -sx), Y, V3(sx, 0, 0), 0.05, 0.003, "Garis")
    # mouldings and panelling on the outside
    for y in (YF - 0.05, YW0 - 0.03, YE - 0.02):
        if YF < y < DOOR_H:                                              # jangan melintang di lubang pintu
            for s in (-1, 1):
                tbox(V3(xo + sx * 0.006, y, s * (GL + DOOR_W / 2) / 2), X, Y, Z, (0.012, 0.022, GL - DOOR_W / 2), "TeakTrim")
            continue
        tbox(V3(xo + sx * 0.006, y, 0), X, Y, Z, (0.012, 0.022, 2 * GL), "TeakTrim")
    for z in [-GL + 0.04] + [zc for zc in (-0.92, -0.3, 0.3, 0.92)] + [GL - 0.04]:
        if abs(z) < DOOR_W / 2 + 0.02:
            continue
        tbox(V3(xo + sx * 0.005, (YF + YW0) / 2 - 0.03, z), X, Y, Z, (0.01, YW0 - YF - 0.02, 0.018), "TeakTrim")
    # door frame, step, grab rails
    for dz in (-DOOR_W / 2 - 0.012, DOOR_W / 2 + 0.012):
        tbox(V3(xo + sx * 0.006, (YF + DOOR_H) / 2, dz), X, Y, Z, (0.012, DOOR_H - YF, 0.024), "TeakTrim")
        polytube([V3(xo + sx * 0.035, 0.42, dz * 1.18), V3(xo + sx * 0.035, 0.9, dz * 1.18)], 0.007, "Brass", segs=5)
        for y in (0.42, 0.9):
            polytube([V3(xo, y, dz * 1.18), V3(xo + sx * 0.035, y, dz * 1.18)], 0.005, "Brass", segs=4)
    tbox(V3(xo + sx * 0.06, 0.2, 0), X, Y, Z, (0.11, 0.018, DOOR_W + 0.08), "TeakTrim", bevel=0.004)
    for dz in (-DOOR_W / 2, DOOR_W / 2):
        tbox(V3(xo + sx * 0.04, 0.24, dz), X, Y, Z, (0.012, 0.08, 0.012), "IronDark")
    # door track (rails the door slides in)
    tbox(V3(xo + sx * 0.02, YF + 0.72, 0), X, Y, Z, (0.012, 0.012, DOOR_W * 3), "IronDark")
    # brass oval nameplates
    for zc in (-0.92, 0.92):
        cyl(V3(xo, 0.47, zc), V3(sx, 0, 0), 0.09, 0.013, "Brass", segs=24)
        text_mesh("KENANGAN", V3(xo + sx * 0.0135, 0.47, zc), V3(0, 0, -sx), Y, V3(sx, 0, 0), 0.026, 0.003,
                  "TeakTrim")


def end_wall(sz):
    z = sz * GL - sz * WT / 2
    # three bands around the centre door + two small windows
    tbox(V3(-0.32, (YF + YE) / 2, z), X, Y, Z, (0.3, YE - YF, WT), "Teak")
    tbox(V3(0.32, (YF + YE) / 2, z), X, Y, Z, (0.3, YE - YF, WT), "Teak")
    tbox(V3(0, (DOOR_H + YE) / 2, z), X, Y, Z, (0.34, YE - DOOR_H, WT), "Teak")
    # gable fill up to the roof
    pts = [V3(x, roof_y(x), z) for x in [-0.47 + 0.94 * k / 12 for k in range(13)]]
    for xx, w in ((z + sz * WT / 2, V3(0, 0, sz)), (z - sz * WT / 2, V3(0, 0, -sz))):
        for a, b in zip(pts[:-1], pts[1:]):
            poly([V3(a.x, YE, xx), V3(b.x, YE, xx), V3(b.x, b.y - 0.005, xx), V3(a.x, a.y - 0.005, xx)], "Teak",
                 want=w)
    y0c = roof_y(0.25)
    xs2 = [-0.25 + 0.5 * k / 8 for k in range(9)]
    for xx, w in ((z + sz * WT / 2, V3(0, 0, sz)), (z - sz * WT / 2, V3(0, 0, -sz))):
        for a, b in zip(xs2[:-1], xs2[1:]):
            poly([V3(a, roof_y(a) - 0.006, xx), V3(b, roof_y(b) - 0.006, xx), V3(b, y0c + 0.1, xx),
                  V3(a, y0c + 0.1, xx)], "Teak", want=w)
    # end door (glazed upper half shown as a dark pane), handles
    tbox(V3(0, (YF + DOOR_H) / 2, z + sz * 0.005), X, Y, Z, (0.33, DOOR_H - YF, 0.02), "TeakDark", bevel=0.004)
    tbox(V3(0, 0.8, z + sz * 0.017), X, Y, Z, (0.22, 0.24, 0.004), "GlassDark")
    for k in range(2):
        tbox(V3(0, 0.8, z + sz * 0.02), X, Y, Z, (0.012, 0.24, 0.004), "TeakTrim") if k == 0 else \
            tbox(V3(0, 0.8, z + sz * 0.02), X, Y, Z, (0.22, 0.012, 0.004), "TeakTrim")
    cyl(V3(0.12, 0.6, z + sz * 0.016), V3(0, 0, sz), 0.012, 0.02, "Brass", segs=8)
    # small end windows (glazed, dark)
    for sx in (-1, 1):
        tbox(V3(sx * 0.32, (YW0 + YW1) / 2, z + sz * 0.019), X, Y, Z, (0.16, 0.24, 0.004), "GlassDark")
        tbox(V3(sx * 0.32, YW0 - 0.01, z + sz * 0.022), X, Y, Z, (0.19, 0.016, 0.012), "TeakTrim")
    # inside: chapter board above the door, two poster frames
    zi = z - sz * (WT / 2 + 0.006)
    tbox(V3(0, 1.055, zi), X, Y, Z, (0.4, 0.09, 0.012), "BoardDark", bevel=0.003)
    tbox(V3(0, 1.055, zi - sz * 0.004), X, Y, Z, (0.42, 0.105, 0.006), "TeakTrim")
    for sx in (-1, 1):
        tbox(V3(sx * 0.3, 0.74, zi), X, Y, Z, (0.15, 0.2, 0.01), "TeakTrim")
        tbox(V3(sx * 0.3, 0.74, zi - sz * 0.006), X, Y, Z, (0.125, 0.175, 0.004), "PaperWarm")
        for k in range(3):
            tbox(V3(sx * 0.3, 0.79 - k * 0.04, zi - sz * 0.009), X, Y, Z, (0.08 - k * 0.012, 0.008, 0.002), "PaperInk")


def end_platform(sz, rng):
    z0 = sz * GL
    z1 = sz * (GL + 0.24)
    tbox(V3(0, YF - 0.015, (z0 + z1) / 2), X, Y, Z, (0.9, 0.03, 0.24), "FloorPlank")
    for k in range(5):
        tbox(V3(0, YF + 0.001, z0 + sz * (0.03 + 0.045 * k)), X, Y, Z, (0.88, 0.002, 0.004), "TeakTrim")
    # railings (gate opening in the middle for the gangway)
    for sx in (-1, 1):
        for xp in (sx * 0.44, sx * 0.17):
            polytube([V3(xp, YF, z1 - sz * 0.02), V3(xp, YF + 0.36, z1 - sz * 0.02)], 0.009, "IronDark", segs=5)
        polytube([V3(sx * 0.44, YF + 0.36, z1 - sz * 0.02), V3(sx * 0.17, YF + 0.36, z1 - sz * 0.02)], 0.01,
                 "IronDark", segs=5)
        polytube([V3(sx * 0.44, YF + 0.2, z1 - sz * 0.02), V3(sx * 0.17, YF + 0.2, z1 - sz * 0.02)], 0.006,
                 "IronDark", segs=4)
        polytube([V3(sx * 0.44, YF + 0.36, z0), V3(sx * 0.44, YF + 0.36, z1 - sz * 0.02)], 0.009, "IronDark", segs=5)
        for k in range(1, 4):
            zz = z0 + sz * 0.055 * k
            polytube([V3(sx * 0.44, YF, zz), V3(sx * 0.44, YF + 0.36, zz)], 0.005, "IronDark", segs=4)
        # steps down on each side
        for k, yy in enumerate((0.2, 0.1)):
            tbox(V3(sx * (0.47 + 0.03 * k), yy, (z0 + z1) / 2), X, Y, Z, (0.08, 0.015, 0.2), "IronDark")
            beam(V3(sx * 0.45, YF - 0.03, (z0 + z1) / 2 + 0.09), V3(sx * (0.49 + 0.03 * k), yy, (z0 + z1) / 2 + 0.09),
                 0.012, 0.01, "IronDark")
    # canopy over the platform (roof continues)
    # buffers + coupling
    tbox(V3(0, 0.27, z1), X, Y, Z, (0.86, 0.09, 0.04), "RedOxide", bevel=0.006)
    for sx in (-1, 1):
        cyl(V3(sx * 0.25, 0.27, z1), V3(0, 0, sz), 0.026, 0.06, "IronDark", segs=10)
        cyl(V3(sx * 0.25, 0.27, z1 + sz * 0.06), V3(0, 0, sz), 0.042, 0.012, "Steel", segs=14)
    polytube([V3(0, 0.27, z1 + sz * 0.02), V3(0, 0.25, z1 + sz * 0.07), V3(0, 0.27, z1 + sz * 0.1)], 0.009, "IronDark",
             segs=5)
    # tail lamp bracket
    lamp_oil(V3(0.36, YF + 0.36, z1 - sz * 0.02), rng, 0.7)


def roof():
    zr0, zr1 = -(GL + 0.26), GL + 0.26
    xs = [-0.53 + 1.06 * k / 14 for k in range(15)]
    # main roof (two sloped curved halves either side of the clerestory)
    for side in (-1, 1):
        sel = sorted(side * (0.25 + 0.28 * k / 7) for k in range(8))
        rows = [[V3(x, roof_y(x), zr0), V3(x, roof_y(x), zr1)] for x in sel]
        surf([[r[0] for r in rows], [r[1] for r in rows]], "RoofCanvas", (side * 0.4, 1, 0))
        rows = [[V3(x, roof_y(x) - 0.02, -GL + 0.002), V3(x, roof_y(x) - 0.02, GL - 0.002)] for x in sel]
        surf([[r[0] for r in rows], [r[1] for r in rows]], "LangitKrem", (0, -1, 0))
        # eaves edge + gutter
        x0 = side * 0.53
        polytube([V3(x0, roof_y(x0) - 0.005, zr0), V3(x0, roof_y(x0) - 0.005, zr1)], 0.012, "RoofCanvas", segs=6)
    # clerestory walls with small windows
    y0c = roof_y(0.25)
    y1c = y0c + 0.1
    for sx in (-1, 1):
        x = sx * 0.25
        tbox(V3(x, (y0c + y1c) / 2, 0), X, Y, Z, (0.02, y1c - y0c, 2 * GL + 0.4), "Teak")
        for k in range(10):
            zc = -1.35 + 0.3 * k
            tbox(V3(x + sx * 0.011, (y0c + y1c) / 2, zc), X, Y, Z, (0.003, 0.05, 0.12), "GlassDark")
            tbox(V3(x + sx * 0.012, (y0c + y1c) / 2, zc), X, Y, Z, (0.004, 0.06, 0.008), "TeakTrim")
    # clerestory roof
    xs2 = [-0.28 + 0.56 * k / 8 for k in range(9)]
    rows = [[V3(x, y1c + 0.04 * (1 - (x / 0.28) ** 2), zr0 + 0.12), V3(x, y1c + 0.04 * (1 - (x / 0.28) ** 2),
                                                                         zr1 - 0.12)] for x in xs2]
    surf([[r[0] for r in rows], [r[1] for r in rows]], "RoofCanvas", (0, 1, 0))
    rows = [[V3(x, y1c - 0.01, -GL), V3(x, y1c - 0.01, GL)] for x in xs2[1:-1]]
    surf([[r[0] for r in rows], [r[1] for r in rows]], "LangitKrem", (0, -1, 0))
    for sz in (-1, 1):
        z = sz * (GL + 0.14)
        pts = [V3(x, y1c + 0.04 * (1 - (x / 0.28) ** 2), z) for x in xs2]
        for a, b in zip(pts[:-1], pts[1:]):
            poly([V3(a.x, y0c, z), V3(b.x, y0c, z), b, a], "Teak", want=V3(0, 0, sz))
    # lamp chimneys on the roof (oil lamps below)
    for z in (-0.9, 0.0, 0.9):
        cyl(V3(0, y1c + 0.035, z), Y, 0.03, 0.06, "IronDark", segs=10)
        cyl(V3(0, y1c + 0.095, z), Y, 0.045, 0.02, "IronDark", segs=10, r1=0.01)
    for z in (-1.2, -0.45, 0.45, 1.2):                                    # ventilator torpedo
        for s in (-1, 1):
            y = roof_y(0.38) + 0.03
            cyl(V3(s * 0.38, y - 0.035, z), Y, 0.014, 0.03, "IronDark", segs=10)
            tlathe([(0.0, 0.0), (0.014, 0.006), (0.024, 0.03), (0.024, 0.07), (0.014, 0.094), (0.0, 0.1)], V3(s * 0.38, y + 0.012, z - 0.05), Z, "RoofCanvas", segs=14)
    for k in range(9):                                                   # kampuh kanvas atap
        z = -1.5 + 0.375 * k
        for s in (-1, 1):
            pipa([V3(s * x, roof_y(x) + 0.001, z) for x in [0.262 + 0.262 * i / 6 for i in range(7)]], 0.004, "RoofCanvas", 5)
    return y1c


def seat(zb, face, sx):
    """Seat bench (one side): back at zb, cushion towards +face along z, x from wall to aisle."""
    x0, x1 = sx * 0.43, sx * 0.13
    xc, w = (x0 + x1) / 2, abs(x1 - x0)
    f = face
    # rangka kayu dengan bawah terbuka, bantalan membulat berjahit, sandaran agak rebah
    tbox(V3(xc, YF + 0.105, zb + f * 0.1), X, Y, Z, (w - 0.01, 0.05, 0.17), "TeakDark", bevel=0.006)
    for xx in (x0 - sx * 0.02, x1 + sx * 0.022):
        for dz in (0.03, 0.168):
            cyl(V3(xx, YF, zb + f * dz), Y, 0.009, 0.085, "TeakDark", segs=8, r1=0.013)
    dud = [(zb + f * z, y) for z, y in tepi_bulat(0.012, 0.198, YF + 0.128, YF + 0.192, 0.026, 3)]
    bantal(dud, x0, x1 + sx * 0.02, "Moquette", alur=4, dalam=0.07, buang=V3(0, -1, 0))
    tbox(V3(xc, YF + 0.29, zb + f * 0.01), X, Y, Z, (w, 0.42, 0.018), "TeakDark", bevel=0.005)
    sand = [(zb + f * (z + (0.5 - (y - YF)) * 0.05), y) for z, y in tepi_bulat(0.014, 0.052, YF + 0.19, YF + 0.485, 0.017)]
    bantal(sand, x0, x1 + sx * 0.018, "Moquette", alur=4, dalam=0.045, buang=V3(0, 0, -f))
    pipa([V3(x0, YF + 0.505, zb), V3(x1, YF + 0.505, zb)], 0.013, "TeakTrim", 10)
    # kain kepala krem dan papan sisi lorong berlengan
    kain = [(zb + f * (z + (0.5 - (y - YF)) * 0.05), y) for z, y in ((0.0555, YF + 0.4), (0.0555, YF + 0.47), (0.044, YF + 0.492), (0.02, YF + 0.497))]
    for (za, ya), (zc_, yc_) in zip(kain[:-1], kain[1:]):
        poly([V3(x0 - sx * 0.075, ya, za), V3(x1 + sx * 0.08, ya, za), V3(x1 + sx * 0.08, yc_, zc_), V3(x0 - sx * 0.075, yc_, zc_)], "KainKepala",
             want=V3(0, 0.3, f), smooth=True)
    zk = lambda y: zb + f * (0.0562 + (0.5 - (y - YF)) * 0.05)
    a, b = x0 - sx * 0.075, x1 + sx * 0.08
    for y, tb in ((YF + 0.408, 0.0025), (YF + 0.415, 0.0012)):             # dua garis bordir dan bunga aprikot kecil
        poly([V3(a, y - tb, zk(y - tb)), V3(b, y - tb, zk(y - tb)), V3(b, y + tb, zk(y + tb)), V3(a, y + tb, zk(y + tb))], "Garis", want=V3(0, 0, f))
    for k in range(5):
        an = math.tau * k / 5 + math.pi / 2
        px, py = (a + b) / 2 + math.cos(an) * 0.0085, YF + 0.445 + math.sin(an) * 0.0085
        poly([V3(px + math.cos(q) * 0.0062, py + math.sin(q) * 0.0062, zk(py) + f * 0.0006) for q in [math.tau * i / 8 for i in range(8)]], "Kelopak", want=V3(0, 0, f))
    sisi = [(0.0, YF + 0.03), (0.17, YF + 0.03), (0.185, YF + 0.12), (0.18, YF + 0.27), (0.15, YF + 0.292), (0.07, YF + 0.3), (0.045, YF + 0.36),
            (0.032, YF + 0.5), (0.0, YF + 0.51)]
    for xx, s in ((x1 - sx * 0.006, -sx), (x1 + sx * 0.008, sx)):
        poly([V3(xx, y, zb + f * z) for z, y in sisi], "TeakDalam", want=V3(s, 0, 0))
    for (za, ya), (zc_, yc_) in zip(sisi, sisi[1:] + sisi[:1]):
        m = V3(0, (ya + yc_) / 2 - (YF + 0.2), f * ((za + zc_) / 2 - 0.08))
        poly([V3(x1 - sx * 0.006, ya, zb + f * za), V3(x1 - sx * 0.006, yc_, zb + f * zc_), V3(x1 + sx * 0.008, yc_, zb + f * zc_), V3(x1 + sx * 0.008, ya, zb + f * za)],
             "TeakTrim", want=m)
    pipa([V3(x1, YF + 0.297, zb + f * 0.15), V3(x1, YF + 0.304, zb + f * 0.075)], 0.012, "TeakTrim", 10)
    pipa([V3(x1, YF + 0.5, zb)] + lengkung(V3(x1, YF + 0.53, zb), V3(x1, YF + 0.565, zb), V3(x1 + sx * 0.04, YF + 0.565, zb), 5) + lengkung(
        V3(x1 + sx * 0.05, YF + 0.565, zb), V3(x1 + sx * 0.08, YF + 0.565, zb), V3(x1 + sx * 0.08, YF + 0.51, zb), 5), 0.006, "Brass")


def tirai(xi, inw, z0, z1, y0, y1, ikat):
    """Tirai berlipat menggantung di satu sisi jendela, diikat di tengah ke arah tepi `ikat`."""
    n, rows = 18, []
    for j in range(6):
        v = j / 5
        y = y1 + (y0 - y1) * v
        rapat = 1 - 0.5 * math.exp(-((v - 0.62) / 0.2) ** 2)
        row = []
        for k in range(n + 1):
            u = k / n
            z = z0 + (z1 - z0) * u
            z = ikat + (z - ikat) * rapat
            row.append(V3(xi + inw * (0.02 + 0.007 * math.sin(u * math.tau * 3)), y, z))
        rows.append(row)
    for a, b in zip(rows[:-1], rows[1:]):
        for k in range(n):
            poly([a[k], a[k + 1], b[k + 1], b[k]], "Tirai", want=V3(inw, 0, 0), smooth=True)
            poly([p - V3(inw * 0.002, 0, 0) for p in (a[k], a[k + 1], b[k + 1], b[k])], "Tirai", want=V3(-inw, 0, 0), smooth=True)
    yk = y1 + (y0 - y1) * 0.62
    zm = ikat + ((z0 + z1) / 2 - ikat) * 0.5
    tbox(V3(xi + inw * 0.02, yk, zm), X, Y, Z, (0.02, 0.012, abs(z1 - z0) * 0.5 + 0.006), "Garis", bevel=0.003)


def koper(c, w, h, d, m, sx):
    """Koper tua di rak: panjang w sepanjang z."""
    c = Vector(c) + V3(0, h / 2, 0)
    tbox(c, X, Y, Z, (d, h, w), m, bevel=0.009)
    tbox(c, X, Y, Z, (d + 0.002, 0.004, w + 0.002), "Tali")
    for dz in (-w * 0.28, w * 0.28):
        tbox(c + V3(0, 0, dz), X, Y, Z, (d + 0.003, h + 0.003, 0.011), "Tali", bevel=0.002)
        tbox(c + V3(-sx * (d / 2 + 0.002), 0.008, dz), X, Y, Z, (0.003, 0.012, 0.014), "Brass")
    x = c.x - sx * (d / 2)
    pipa([V3(x, c.y, c.z - 0.022), V3(x - sx * 0.01, c.y - 0.006, c.z - 0.015), V3(x - sx * 0.01, c.y - 0.006, c.z + 0.015), V3(x, c.y, c.z + 0.022)], 0.0032, "Tali", 6)


def dinding_dalam():
    """Lapisan dalam gerbong: dinding krem di atas jendela, kusen, tirai, panel, meja, koper, rusuk langit-langit."""
    for sx in (-1, 1):
        xi, inw = sx * (GW - WT), -sx
        for za, zb, ya in ((-GL + WT, -DOOR_W / 2 - 0.012, 0.955), (-DOOR_W / 2 - 0.012, DOOR_W / 2 + 0.012, DOOR_H + 0.03),
                           (DOOR_W / 2 + 0.012, GL - WT, 0.955)):
            tbox(V3(xi + inw * 0.002, (ya + 1.135) / 2, (za + zb) / 2), X, Y, Z, (0.004, 1.135 - ya, zb - za), "DindingKrem")
            tbox(V3(xi + inw * 0.006, ya, (za + zb) / 2), X, Y, Z, (0.012, 0.014, zb - za), "TeakTrim", bevel=0.003)
        for dz in (-1, 1):                                               # kusen pintu
            tbox(V3(xi + inw * 0.005, (YF + DOOR_H) / 2 + 0.01, dz * (DOOR_W / 2 + 0.014)), X, Y, Z, (0.01, DOOR_H - YF + 0.02, 0.026), "TeakTrim", bevel=0.003)
        for zc in WIN_Z:
            w, h = WIN_W, 0.07
            busur = [(zc - w / 2 + w * k / 12, YW1 - h + h * math.sin(math.pi * k / 12)) for k in range(13)]
            pipa([V3(xi + inw * 0.004, YW0, zc - w / 2)] + [V3(xi + inw * 0.004, y, z) for z, y in busur] + [V3(xi + inw * 0.004, YW0, zc + w / 2)],
                 0.008, "TeakTrim", 8)
            tbox(V3(xi + inw * 0.014, YW0 + 0.002, zc), X, Y, Z, (0.03, 0.014, w + 0.05), "TeakTrim", bevel=0.004)
            pipa([V3(xi + inw * 0.02, 0.938, zc - w / 2 - 0.03), V3(xi + inw * 0.02, 0.938, zc + w / 2 + 0.03)], 0.0045, "Brass")
            for s in (-1, 1):
                ball(V3(xi + inw * 0.02, 0.938, zc + s * (w / 2 + 0.032)), 0.008, "Brass", sub=2)
                tirai(xi, inw, zc + s * (w / 2 + 0.018), zc + s * (w / 2 - 0.06), YW0 + 0.012, 0.936, zc + s * (w / 2 + 0.014))
            for dz in (-0.085, 0.085):                                   # panel timbul di bawah jendela
                tbox(V3(xi + inw * 0.003, 0.46, zc + dz), X, Y, Z, (0.006, 0.2, 0.145), "TeakDalam", bevel=0.004)
        # meja lipat kecil di bawah jendela, dengan segelas teh dan karcis
        for half in (-1, 1):
            zt = half * 0.535
            tbox(V3(xi + inw * 0.06, 0.585, zt), X, Y, Z, (0.12, 0.012, 0.16), "TeakDalam", bevel=0.004)
            tbox(V3(xi + inw * 0.121, 0.585, zt), X, Y, Z, (0.004, 0.015, 0.15), "Brass")
            pipa(lengkung(V3(xi, 0.46, zt), V3(xi + inw * 0.03, 0.56, zt), V3(xi + inw * 0.1, 0.578, zt)), 0.006, "Brass")
            if sx * half > 0:
                g = V3(xi + inw * 0.065, 0.591, zt - 0.03)
                cyl(g, Y, 0.02, 0.004, "KainKepala", segs=16)
                cyl(g + V3(0, 0.004, 0), Y, 0.011, 0.026, "Teh", segs=14, r1=0.013)
                ring(g + V3(0, 0.017, 0), Y, 0.0115, 0.0145, 0.006, "Brass", segs=14)
                tbox(V3(xi + inw * 0.07, 0.592, zt + 0.035), X, Y, Z, (0.05, 0.0016, 0.026), "PaperWarm")
    # koper dan gulungan selimut di rak
    for sx, z, w, h, d, m in ((1, 0.52, 0.2, 0.085, 0.085, "KoperCoklat"), (1, 1.1, 0.24, 0.07, 0.085, "KoperKrem"), (1, -1.0, 0.18, 0.09, 0.08, "KoperBiru"),
                              (-1, -0.55, 0.23, 0.075, 0.085, "KoperKrem"), (-1, 0.8, 0.2, 0.09, 0.085, "KoperBiru"), (-1, 1.12, 0.17, 0.07, 0.08, "KoperCoklat")):
        koper(V3(sx * 0.378, 1.007, z), w, h, d, m, sx)
    for sx, z in ((1, -0.62), (-1, -1.1)):
        cyl(V3(sx * 0.38, 1.042, z - 0.1), Z, 0.035, 0.2, "MoquetteDark", segs=18)
        for dz in (-0.05, 0.05):
            ring(V3(sx * 0.38, 1.042, z + dz), Z, 0.034, 0.0375, 0.01, "Tali", segs=18)
    # rusuk langit-langit dan lis
    for k in range(11):
        z = -1.4 + 0.28 * k
        for s in (-1, 1):
            pipa([V3(s * x, roof_y(x) - 0.024, z) for x in [0.255 + 0.18 * i / 6 for i in range(7)]], 0.008, "TeakDalam", 6)
    y0c = roof_y(0.25)
    for s in (-1, 1):
        tbox(V3(s * 0.246, y0c - 0.018, 0), X, Y, Z, (0.03, 0.022, 2 * GL - 0.08), "TeakDalam", bevel=0.005)
        for k in range(10):                                              # jendela atap dari dalam
            tbox(V3(s * 0.2385, y0c + 0.05, -1.35 + 0.3 * k), X, Y, Z, (0.003, 0.056, 0.17), "KacaSusu")
            tbox(V3(s * 0.237, y0c + 0.05, -1.35 + 0.3 * k), X, Y, Z, (0.004, 0.06, 0.008), "TeakDalam")
    # pintu ujung dari dalam: kaca terang, gagang, pelat tendang
    for sz in (-1, 1):
        z = sz * (GL - WT) - sz * 0.0
        tbox(V3(0, (YF + 0.985) / 2, z - sz * 0.004), X, Y, Z, (0.31, 0.985 - YF, 0.008), "TeakDalam")
        tbox(V3(0, 0.8, z - sz * 0.009), X, Y, Z, (0.2, 0.24, 0.004), "KacaPagi")
        for dx in (-0.104, 0.0, 0.104):
            tbox(V3(dx, 0.8, z - sz * 0.011), X, Y, Z, (0.01, 0.25, 0.007), "TeakTrim")
        for y in (0.676, 0.924):
            tbox(V3(0, y, z - sz * 0.011), X, Y, Z, (0.218, 0.01, 0.007), "TeakTrim")
        tbox(V3(0, 0.35, z - sz * 0.009), X, Y, Z, (0.27, 0.07, 0.003), "Brass")
        pipa([V3(0.125, 0.56, z - sz * 0.008), V3(0.125, 0.565, z - sz * 0.028), V3(0.125, 0.64, z - sz * 0.028), V3(0.125, 0.645, z - sz * 0.008)], 0.005, "Brass")


def interior(y1c, rng):
    # floor planks + aisle runner
    tbox(V3(0, YF - 0.01, 0), X, Y, Z, (2 * GW - 0.02, 0.02, 2 * GL - 0.02), "FloorPlank")
    for k in range(9):
        x = -0.4 + 0.1 * k
        tbox(V3(x, YF + 0.0005, 0), X, Y, Z, (0.003, 0.001, 2 * GL - 0.04), "TeakTrim")
    tbox(V3(0, YF + 0.002, 0), X, Y, Z, (0.2, 0.003, 2 * GL - 0.2), "MoquetteDark")
    for x in (-0.09, 0.09):
        tbox(V3(x, YF + 0.0025, 0), X, Y, Z, (0.006, 0.0036, 2 * GL - 0.2), "Garis")
    # seats: two bays per half, facing pairs
    for half in (-1, 1):
        backs = [half * 0.21, half * 0.86, half * (GL - WT)]
        for sx in (-1, 1):
            seat(backs[0], half, sx)                   # faces outward from the door
            seat(backs[1], -half, sx)                  # faces back towards the door
            seat(backs[1], half, sx)
            seat(backs[2], -half, sx)
    # luggage racks (brass rods + brackets)
    for sx in (-1, 1):
        for za, zb in ((-GL + 0.08, -DOOR_W / 2 - 0.05), (DOOR_W / 2 + 0.05, GL - 0.08)):
            for dx in (0.0, 0.03, 0.06, 0.09):
                pipa([V3(sx * (0.425 - dx), 1.0, za), V3(sx * (0.425 - dx), 1.0, zb)], 0.0042, "Brass")
            pipa([V3(sx * 0.33, 1.022, za), V3(sx * 0.33, 1.022, zb)], 0.0055, "Brass")
        for z in (-1.38, -0.92, -0.3, 0.3, 0.92, 1.38):
            pipa(lengkung(V3(sx * 0.433, 0.95, z), V3(sx * 0.4, 0.992, z), V3(sx * 0.33, 0.994, z)) + [V3(sx * 0.328, 1.022, z)], 0.0055, "Brass")
    # oil lamps hanging from the clerestory
    for z in (-0.9, 0.0, 0.9):
        cyl(V3(0, y1c - 0.03, z), Y, 0.035, 0.02, "Brass", segs=12)
        cyl(V3(0, y1c - 0.12, z), Y, 0.006, 0.09, "Brass", segs=6)
        tlathe([(0.0, 0.0), (0.035, 0.01), (0.045, 0.04), (0.04, 0.07), (0.02, 0.09), (0.0, 0.092)],
               V3(0, y1c - 0.22, z), Y, "LampGlass", segs=14)
        ring(V3(0, y1c - 0.14, z), Y, 0.03, 0.05, 0.012, "Brass", segs=14)
    dinding_dalam()
    # interior wall lining below the windows (panelled) both sides
    for sx in (-1, 1):
        x = sx * (GW - WT - 0.003)
        for za, zb in ((-GL + 0.02, -DOOR_W / 2), (DOOR_W / 2, GL - 0.02)):
            tbox(V3(x, YW0 - 0.015, (za + zb) / 2), X, Y, Z, (0.008, 0.03, zb - za), "TeakTrim")


def underframe(rng):
    for sx in (-1, 1):
        tbox(V3(sx * 0.41, 0.25, 0), X, Y, Z, (0.05, 0.08, 2 * GL + 0.46), "IronDark")
        # truss rods
        polytube([V3(sx * 0.3, 0.24, -1.2), V3(sx * 0.3, 0.08, -0.5), V3(sx * 0.3, 0.08, 0.5), V3(sx * 0.3, 0.24, 1.2)],
                 0.008, "IronDark", segs=4)
    for z in (-0.5, 0.5):
        tbox(V3(0, 0.08, z), X, Y, Z, (0.62, 0.03, 0.03), "IronDark")
    # bogies
    for zb in (-0.85, 0.85):
        for sx in (-1, 1):
            tbox(V3(sx * 0.3, 0.14, zb), X, Y, Z, (0.03, 0.07, 0.62), "IronDark", bevel=0.006)
            for dz in (-0.22, 0.22):                                    # axle boxes
                tbox(V3(sx * 0.31, 0.12, zb + dz), X, Y, Z, (0.05, 0.07, 0.07), "IronDark", bevel=0.006)
            for k in range(4):                                           # leaf springs
                w = 0.22 - k * 0.04
                tbox(V3(sx * 0.3, 0.19 + k * 0.008, zb), X, Y, Z, (0.035, 0.007, w), "Steel")
        tbox(V3(0, 0.2, zb), X, Y, Z, (0.62, 0.05, 0.12), "IronDark", bevel=0.006)
    cyl(V3(0.18, 0.15, 0.15), Z, 0.05, 0.3, "IronDark", segs=20)          # tabung angin rem
    for z in (0.2, 0.4):
        ring(V3(0.18, 0.15, z), Z, 0.049, 0.054, 0.012, "Steel", segs=20)
    for zb in (-0.85, 0.85):                                             # sepatu rem dan paku bogie
        for sx in (-1, 1):
            for dz in (-0.075, 0.075):
                tbox(V3(sx * 0.232, 0.12, zb + dz), X, Y, Z, (0.036, 0.09, 0.014), "IronDark", bevel=0.004)
            paku([V3(sx * 0.316, 0.155, zb + dz) for dz in (-0.29, -0.15, -0.08, 0.08, 0.15, 0.29)], "Steel", 0.0055)
            for dz in (-0.22, 0.22):
                cyl(V3(sx * 0.335, 0.12, zb + dz), V3(sx, 0, 0), 0.02, 0.006, "Steel", segs=14)
    # battery/tool box
    tbox(V3(0, 0.15, -0.2), X, Y, Z, (0.3, 0.1, 0.3), "TeakDark", bevel=0.006)


def haluskan(*nama):
    """Satukan titik kain yang berimpit supaya bayangannya mulus, bukan bersegi."""
    for n in nama:
        i = M(n)
        vs = {v for fc in K.bm.faces if fc.material_index == i and fc.smooth for v in fc.verts}
        bmesh.ops.remove_doubles(K.bm, verts=list(vs), dist=2e-5)


def gerbong(rng):
    rng = random.Random(601)
    underframe(rng)
    tbox(V3(0, YF - 0.05, 0), X, Y, Z, (2 * GW, 0.06, 2 * GL), "TeakTrim")     # sole/floor edge
    for sx in (-1, 1):
        side_wall(sx)
    for sz in (-1, 1):
        end_wall(sz)
        end_platform(sz, rng)
    y1c = roof()
    interior(y1c, rng)
    haluskan("Tirai", "Moquette", "KainKepala")


def pintu_gerbong(rng):
    """One sliding door leaf, origin at its bottom centre, outer face +x."""
    w, h, t = DOOR_W - 0.01, DOOR_H - YF - 0.005, 0.022
    # frame
    for dz in (-w / 2 + 0.02, w / 2 - 0.02):
        tbox(V3(0, h / 2, dz), X, Y, Z, (t, h, 0.04), "TeakDark", bevel=0.004)
    for y in (0.02, 0.36, h - 0.02):
        tbox(V3(0, y, 0), X, Y, Z, (t, 0.04, w), "TeakDark", bevel=0.004)
    # lower panel, upper window with glazing bar
    tbox(V3(0, 0.19, 0), X, Y, Z, (t * 0.6, 0.3, w - 0.06), "Teak")
    tbox(V3(0, (0.38 + h - 0.04) / 2, 0), X, Y, Z, (t * 0.2, h - 0.42, w - 0.06), "GlassDark")
    tbox(V3(0, (0.38 + h - 0.04) / 2, 0), X, Y, Z, (t * 0.5, h - 0.42, 0.012), "TeakTrim")
    # handle
    cyl(V3(0.012, 0.42, w / 2 - 0.06), X, 0.012, 0.012, "Brass", segs=8)
    polytube([V3(0.014, 0.36, w / 2 - 0.05), V3(0.03, 0.42, w / 2 - 0.05), V3(0.014, 0.48, w / 2 - 0.05)], 0.005,
             "Brass", segs=4)


# Lift (y) for pieces whose origin floats so the bake ground plane does not cut them.
PROPS = [("Lokomotif", lokomotif, 0.0, 0.0), ("Gerbong", gerbong, 4.0, 0.0),
         ("AsLoko", as_loko, 7.0, 0.25), ("BatangLoko", batang_loko, 8.0, 0.25),
         ("BatangUtama", batang_utama, 8.6, 0.25), ("KepalaSilang", kepala_silang, 12.0, 0.25),
         ("AsGerbong", as_gerbong, 9.6, 0.15), ("PintuGerbong", pintu_gerbong, 10.0, 0.0),
         ("PapanKepala", papan_kepala, 11.0, 0.25)]
build_bake_export(PROPS, "kereta", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.6,
                  ao_distance=0.3, ao_strength=0.68, normal_res=1024)  # 1024: hemat GPU
