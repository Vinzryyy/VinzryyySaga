"""
Stasiun Kota (Kepulauan Kereta Kenangan), standar arsip.py.
Stasiun kayu tua bergaya Jepang kuno yang dulu terbengkalai, lalu diperbaiki
dan dibuka lagi setelah Armeniaca pulih. Skala Peta: warga ±0,65 unit (mata
0,6), 1 m ≈ 0,42 unit. Eli tidak pernah digambar.

Bingkai lokal sama dengan stasiun di linimasa/Linimasa.jsx: asal di titik
stasiun, +z menghadap rel (sumbu rel di z = +1,15), x sejajar rel (+x ke arah
pulau). Lantai peron dan ruang tunggu y 0,18 (layout.js kotaFloorY).

Potongan (stasiun-kota.glb / .webp / -n.webp):
- StasiunKota: peron batu berkerikil x ±1,95 dengan kanopi genteng di tiang
  kayu, papan nama stasiun (KOTA, panah ke TUNAS), jam peron, lonceng,
  bangku; bangunan 2,5 × 1,5 beratap irimoya genteng kawara (tambalan
  genteng baru yang lebih terang), dinding plester dengan papan bawah dan
  tiang gelap, jendela kisi terbuka. Ruang tunggu bisa dimasuki: pintu dari
  sisi town (noren) dan pintu ke peron segaris di x 0,2, loket di kanan
  jalan masuk, dua bangku panjang berhadapan mengapit tungku besi, jam
  pendulum, papan jadwal enam perhentian, papan nama lama yang hurufnya
  hilang (sisa masa terbengkalai). Kantor kepala stasiun di sudut kanan
  depan terlihat lewat loket. Di luar: lentera batu, tong air dengan ember,
  pot tanaman, dua papan bekas penutup pintu bersandar di dinding, penahan
  ujung rel di −x.
  Lentera kertas dan lampu dalam diberi cahaya dari kode.

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/stasiun_kota.py -- \\
      [--out public/models] [--res 3072] [--samples 128] [--stats 1]
"""
import math
import os
import random
import sys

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
from stasiun_kit import *  # noqa: E402,F401,F403

HW, Z0, Z1 = 1.25, -1.85, -0.35   # building x half-width, back and front wall lines
DOOR_X, DOOR_W, DOOR_H = 0.2, 0.72, FLOOR + 0.92
OFF_X, OFF_Z = 0.636, -1.12       # station office corner (x > OFF_X, z > OFF_Z)
PZ0, PZ1, PX = -0.35, 0.55, 1.95  # platform z range and x half-length


# =========================================================== perakitan
def platform(rng):
    # retaining wall of dressed stone blocks along the rail side and both ends, gravel top, edge slabs
    y = FLOOR
    zf = PZ1
    x = -PX
    while x < PX - 0.01:
        w = min(PX - x, rng.uniform(0.18, 0.3))
        for row, (ya, yb) in enumerate(((0.0, 0.09), (0.09, y - 0.025))):
            xo = 0.0 if row == 0 else -0.08
            xa = max(-PX, x + xo)
            xb = min(PX, x + w + xo)
            if xb - xa > 0.02:
                box(((xa + xb) / 2, (ya + yb) / 2, zf - 0.03), (xb - xa - 0.008, yb - ya - 0.006, 0.07),
                    rng.choice(["Kerb", "Kerb", "KerbLight"]), bevel=0.008)
        x += w
    box((0, y / 2 - 0.01, (PZ0 + zf) / 2 - 0.03), (2 * PX - 0.02, y - 0.02, zf - PZ0 - 0.04), "Kerb")
    box((0, y - 0.01, (PZ0 + zf - 0.13) / 2), (2 * PX, 0.02, zf - PZ0 - 0.13), "Gravel")
    x = -PX
    while x < PX - 0.01:
        w = min(PX - x, rng.uniform(0.28, 0.42))
        box((x + w / 2, y - 0.012, zf - 0.065), (w - 0.006, 0.026, 0.13), rng.choice(["KerbLight", "Kerb"]),
            bevel=0.006)
        x += w
    # white safety line painted on the edge slabs
    box((0, y + 0.0035, zf - 0.11), (2 * PX - 0.04, 0.002, 0.018), "BufferWhite")
    # end steps down to the ground at -x (towards town)
    for k, hh in enumerate((0.12, 0.06)):
        box((-PX - 0.06 - k * 0.1, hh / 2, (PZ0 + zf) / 2), (0.1, hh, zf - PZ0), "Kerb", bevel=0.006)


def building(rng):
    # stone plinth under the building (same height as the platform)
    box((0, FLOOR / 2, (Z0 - 0.1 + Z1 + 0.03) / 2), (2 * HW + 0.06, FLOOR, Z1 - Z0 + 0.13), "Kerb", bevel=0.006)
    box((0, FLOOR - 0.002, (Z0 + Z1) / 2), (2 * HW - 0.04, 0.012, Z1 - Z0 - 0.04), "Doma")
    # office floor: raised boards
    box(((OFF_X + HW) / 2, FLOOR + 0.03, (OFF_Z + Z1) / 2), (HW - OFF_X - 0.03, 0.06, Z1 - OFF_Z - 0.03),
        "Floorboard")
    # outer walls (outward normals)
    front = Wall((-HW, 0, Z1), X, Z, 2 * HW)
    front.door(HW + DOOR_X, DOOR_W, DOOR_H)
    front.window(HW - 0.98, 0.42, FLOOR + 0.44, FLOOR + 0.8)
    front.window(HW + 0.95, 0.3, FLOOR + 0.46, FLOOR + 0.8)
    back = Wall((HW, 0, Z0), -X, -Z, 2 * HW)
    back.door(HW - DOOR_X, DOOR_W, DOOR_H)
    back.window(HW + 0.8, 0.4, FLOOR + 0.44, FLOOR + 0.8)
    back.window(HW - 1.08, 0.26, FLOOR + 0.46, FLOOR + 0.8)
    left = Wall((-HW, 0, Z0), Z, -X, Z1 - Z0)
    left.window(0.32, 0.36, FLOOR + 0.46, FLOOR + 0.8)
    right = Wall((HW, 0, Z1), -Z, X, Z1 - Z0)
    right.window(0.55, 0.3, FLOOR + 0.46, FLOOR + 0.8)
    right.window(1.12, 0.34, FLOOR + 0.46, FLOOR + 0.8)
    for w in (front, back, left, right):
        w.build(rng)
    # office partitions (inside, no battens): loket wall along z at x = OFF_X, and a wall at z = OFF_Z
    loket = Wall((OFF_X, 0, Z1 - WT / 2), -Z, -X, Z1 - WT / 2 - OFF_Z)
    loket.window(0.4, 0.22, FLOOR + 0.42, FLOOR + 0.66)
    loket.build(rng, outside=False)
    back_off = Wall((OFF_X, 0, OFF_Z), X, -Z, HW - OFF_X - WT / 2)
    back_off.build(rng, outside=False)
    # office door (closed) on the partition, seen from the waiting room
    sliding_door((OFF_X + 0.3, FLOOR, OFF_Z - 0.03), X, -Z, 0.3, 0.86, rng)
    # loket counter, ticket stack, "KARCIS" board, small arched hole under the bars
    lz = Z1 - WT / 2 - 0.4
    box((OFF_X - 0.06, FLOOR + 0.41, lz), (0.07, 0.02, 0.3), "BoardH", bevel=0.004)
    box((OFF_X + 0.08, FLOOR + 0.41, lz), (0.14, 0.02, 0.3), "BoardH", bevel=0.004)
    for k in range(4):
        box((OFF_X - 0.055 + 0.006 * k, FLOOR + 0.425 + 0.004 * k, lz + 0.06 - 0.012 * k), (0.03, 0.004, 0.05),
            "Paper")
    tbox(V3(OFF_X - WT / 2 - 0.022, FLOOR + 0.76, lz), Z, Y, -X, (0.23, 0.09, 0.022), "PostH", bevel=0.004)
    tbox(V3(OFF_X - WT / 2 - 0.034, FLOOR + 0.76, lz), Z, Y, -X, (0.2, 0.06, 0.004), "SignDark")
    text_mesh("KARCIS", V3(OFF_X - WT / 2 - 0.036, FLOOR + 0.76, lz), Z, Y, -X, 0.04, 0.003, "InkLight")
    # waiting room: benches facing across the stove, the stove, clock, timetable, old name board, lamp
    bench(-1.0, -0.22, -0.87, -1, rng)
    bench(-1.0, -0.22, -1.32, 1, rng)
    daruma_stove((-0.6, FLOOR, -1.095), rng)
    wall_clock((-HW + WT / 2, FLOOR + 0.86, -1.1), X, -Z, rng)
    tz = Z1 - WT / 2
    box((-0.42, FLOOR + 0.78, tz - 0.012), (0.44, 0.36, 0.02), "PostH", bevel=0.004)
    box((-0.42, FLOOR + 0.78, tz - 0.024), (0.41, 0.33, 0.004), "SignDark")
    text_mesh("JADWAL KERETA", V3(-0.42, FLOOR + 0.92, tz - 0.026), -X, Y, -Z, 0.032, 0.002, "InkLight")
    for i, nm in enumerate(("Kota", "Tunas", "Sorot", "Langit Biru", "Mimpi", "Terminal Senja")):
        text_mesh(nm, V3(-0.42, FLOOR + 0.86 - i * 0.042, tz - 0.026), -X, Y, -Z, 0.026, 0.002, "InkLight")
    # the old station sign, letters lost, kept on the wall as a reminder
    lx = -HW + WT / 2
    oc = V3(lx + 0.016, FLOOR + 0.64, -0.66)
    rot = math.radians(-6)
    ex = -Z * math.cos(rot) + Y * math.sin(rot)
    ey = Z * math.sin(rot) + Y * math.cos(rot)
    tbox(oc, ex, ey, X, (0.5, 0.11, 0.02), "BoardAlt", bevel=0.005)
    text_mesh("ST S UN K  A", oc + X * 0.012, ex, ey, X, 0.05, 0.002, "InkFaded")
    # hanging lamp in the middle of the room (light from code)
    cyl(V3(-0.45, TOP - 0.15, -1.1), Y, 0.003, 0.15, "Iron", segs=4)
    tlathe([(0.001, 0.0), (0.02, 0.0), (0.075, -0.05), (0.08, -0.06), (0.001, -0.055)], V3(-0.45, TOP - 0.15, -1.1),
           Y, "Bronze", segs=14)
    tlathe([(0.001, 0.0), (0.025, -0.002), (0.028, -0.04), (0.012, -0.06), (0.001, -0.06)],
           V3(-0.45, TOP - 0.2, -1.1), Y, "Paper", segs=10)
    # office interior: desk, chair, ticket rack, stamp, lamp
    box((0.95, FLOOR + 0.06 + 0.2, -0.62), (0.32, 0.02, 0.18), "Desk", bevel=0.004)
    for dx in (-0.14, 0.14):
        for dz in (-0.07, 0.07):
            box((0.95 + dx, FLOOR + 0.06 + 0.1, -0.62 + dz), (0.02, 0.2, 0.02), "Desk")
    box((0.95, FLOOR + 0.06 + 0.12, -0.84), (0.1, 0.02, 0.1), "Desk")
    box((0.95, FLOOR + 0.06 + 0.2, -0.89), (0.1, 0.14, 0.015), "Desk")
    rack_x = HW - WT / 2 - 0.03
    box((rack_x, FLOOR + 0.55, -0.55), (0.05, 0.3, 0.28), "Desk", bevel=0.004)
    for i in range(4):
        for j in range(5):
            box((rack_x - 0.026, FLOOR + 0.43 + i * 0.07, -0.66 + j * 0.055), (0.004, 0.05, 0.04),
                rng.choice(["Paper", "Paper", "Tatami", "SignWhite"]))
    tlathe([(0.001, 0.0), (0.012, 0.0), (0.012, 0.02), (0.006, 0.03), (0.006, 0.05), (0.001, 0.05)],
           V3(0.87, FLOOR + 0.27, -0.57), Y, "Desk", segs=8)
    # ceiling boards under the wall plate (the roof sits above)
    box((0, TOP + 0.005, (Z0 + Z1) / 2), (2 * HW - 0.02, 0.012, Z1 - Z0 - 0.02), "Ceiling")
    for k in range(5):
        box((-HW + 2 * HW * (k + 0.5) / 5, TOP - 0.02, (Z0 + Z1) / 2), (0.04, 0.04, Z1 - Z0 - 0.04), "PostH")
    # sliding doors left open, slid back against the wall (outside)
    for k in range(2):
        sliding_door((DOOR_X - DOOR_W / 2 - 0.15 - k * 0.012 - 0.0, FLOOR, Z1 + WT / 2 + 0.03 + k * 0.03),
                     X, Z, 0.3, 0.88, rng)
        sliding_door((DOOR_X + DOOR_W / 2 + 0.15 + k * 0.012, FLOOR, Z0 - WT / 2 - 0.03 - k * 0.03), -X, -Z, 0.3,
                     0.88, rng)
    # door rails and stone steps
    for zz in (Z1 + WT / 2 + 0.045, Z0 - WT / 2 - 0.045):
        box((DOOR_X, FLOOR + 0.004, zz), (DOOR_W + 0.7, 0.008, 0.07), "PostH")
    box((DOOR_X, 0.045, Z0 - 0.17), (DOOR_W + 0.1, 0.09, 0.16), "KerbLight", bevel=0.01)


def roof(rng):
    Rg, zg = irimoya(HW, (Z1 - Z0) / 2, TOP + 0.04, TOP + 0.78, 0.34, 0.5, rng, patch=(-0.9, -0.2, -1))
    return Rg


def platform_dressing(rng):
    # canopy over the platform on timber posts with brackets
    y0, y1 = TOP - 0.03, FLOOR + 0.8
    canopy(-PX + 0.05, PX - 0.05, Z1 + WT / 2, PZ1 - 0.03, y0, y1, rng)
    zp = PZ1 - 0.15
    for x in (-1.75, -0.6, 1.0, 1.8):   # wide bay in front of the door, clear of the boarding path
        box((x, (FLOOR + y1 - 0.06) / 2, zp), (0.055, y1 - 0.06 - FLOOR, 0.055), "Post", bevel=0.005)
        tlathe([(0.001, 0.0), (0.04, 0.0), (0.04, 0.03), (0.001, 0.03)], V3(x, FLOOR, zp), Y, "KerbLight", segs=8)
        for sx in (-1, 1):
            beam(V3(x + sx * 0.02, y1 - 0.2, zp), V3(x + sx * 0.16, y1 - 0.075, zp), 0.03, 0.035, "PostH")
    box((0, y1 - 0.065, zp), (2 * PX - 0.1, 0.05, 0.06), "PostH", bevel=0.004)
    # station name board on two posts, facing the rail
    sign_board((1.45, FLOOR + 0.52, PZ1 - 0.36), 0.54, 0.24, 1,
               [("KOTA", 0.085, 0.035, 0.0), ("stasiun kota", 0.03, -0.035, 0.0), ("TUNAS", 0.026, -0.08, 0.17),
                ("ujung jalur", 0.022, -0.08, -0.17)], rng, posts=0.22)
    az = PZ1 - 0.36 + 0.018
    ay = FLOOR + 0.52 - 0.1
    box((1.45 + 0.15, ay, az), (0.1, 0.006, 0.002), "Ink")
    poly([V3(1.45 + 0.2, ay - 0.012, az), V3(1.45 + 0.225, ay, az), V3(1.45 + 0.2, ay + 0.012, az)], "Ink", Z)
    # front name board above the platform door, under the canopy
    sign_board((DOOR_X, TOP - 0.1, Z1 + WT / 2 + 0.04), 0.5, 0.09, 1, [("STASIUN KOTA", 0.05, 0.0, 0.0)], rng)
    # platform clock hanging from the canopy beam, double-sided, seen along the platform
    cx = -0.9
    cyl(V3(cx, 1.07, 0.0), Y, 0.004, 0.04, "Iron", segs=4)
    for sgn in (-1, 1):
        wall_clock((cx, 1.005, 0.0), X * sgn, Z * -sgn, rng, pendulum=False)
    # bell on a bracket by the platform door
    bx = DOOR_X + DOOR_W / 2 + 0.12
    beam(V3(bx, FLOOR + 0.82, Z1 + WT / 2), V3(bx, FLOOR + 0.82, Z1 + 0.16), 0.02, 0.02, "PostH")
    bell((bx, FLOOR + 0.82, Z1 + 0.15), rng)
    # benches on the platform against the front wall
    bench(-1.2, -0.62, Z1 + 0.13, 1, rng)
    bench(1.35, 1.85, Z1 + 0.13, 1, rng, back=False)
    # buffer stop at the rail end
    buffer_stop(-1.72, rng)


def outside_dressing(rng):
    # back (town) side: noren, chochin either side, vertical kanban, reopening notice, stone lantern,
    # water barrel, potted plants, the old boards that once closed the door leaning on the wall
    zb = Z0 - WT / 2 - 0.02
    noren((DOOR_X, DOOR_H - 0.02, zb - 0.02), DOOR_W - 0.04, 0.2, rng)
    beam(V3(DOOR_X - DOOR_W / 2 - 0.12, TOP - 0.06, zb), V3(DOOR_X - DOOR_W / 2 - 0.12, TOP - 0.06, zb - 0.12), 0.02,
         0.02, "PostH")
    beam(V3(DOOR_X + DOOR_W / 2 + 0.12, TOP - 0.06, zb), V3(DOOR_X + DOOR_W / 2 + 0.12, TOP - 0.06, zb - 0.12), 0.02,
         0.02, "PostH")
    chochin((DOOR_X - DOOR_W / 2 - 0.12, TOP - 0.07, zb - 0.11), rng)
    chochin((DOOR_X + DOOR_W / 2 + 0.12, TOP - 0.07, zb - 0.11), rng)
    sign_board((DOOR_X, TOP - 0.1, Z0 - WT / 2 - 0.04), 0.5, 0.09, -1, [("STASIUN KOTA", 0.05, 0.0, 0.0)], rng)
    kx = DOOR_X - DOOR_W / 2 - 0.3
    tbox(V3(kx, FLOOR + 0.5, zb - 0.01), X, Y, Z, (0.11, 0.44, 0.02), "PostH", bevel=0.004)
    tbox(V3(kx, FLOOR + 0.5, zb - 0.021), X, Y, Z, (0.09, 0.42, 0.004), "SignDark")
    for i, ch in enumerate("KOTA"):
        text_mesh(ch, V3(kx, FLOOR + 0.66 - i * 0.1, zb - 0.023), -X, Y, -Z, 0.075, 0.003, "InkLight")
    nx_, ny_ = -0.8, FLOOR + 0.27
    box((nx_, ny_, zb - 0.003), (0.2, 0.13, 0.003), "Paper")
    text_mesh("dibuka kembali", V3(nx_, ny_ + 0.02, zb - 0.005), -X, Y, -Z, 0.022, 0.001, "Ink")
    text_mesh("kereta berangkat lagi", V3(nx_, ny_ - 0.025, zb - 0.005), -X, Y, -Z, 0.014, 0.001, "Ink")
    K.OFF[0] += -0.75
    K.OFF[1] += Z0 - 0.42
    kasuga_lantern(0.42, rng)
    K.OFF[0] -= -0.75
    K.OFF[1] -= Z0 - 0.42
    water_barrel((HW - 0.25, 0.0, Z0 - 0.21), rng)
    potted_plant((DOOR_X - DOOR_W / 2 - 0.08, 0.0, Z0 - 0.16), rng)
    potted_plant((DOOR_X + DOOR_W / 2 + 0.08, 0.0, Z0 - 0.16), rng, 0.85)
    # old boards from the abandoned years, leaning against the right wall
    for k, (dz, lean) in enumerate(((-0.6, 0.18), (-0.82, 0.22))):
        a = V3(HW + 0.05 + 0.16 * math.sin(lean) + 0.02 * k, 0.0, dz)
        b = V3(HW + 0.05, 0.62, dz + 0.03)
        beam(a, b, 0.11, 0.018, "BoardAlt", up=X)
        for t in (0.25, 0.75):
            p = a + (b - a) * t + X * 0.012
            tlathe([(0.001, 0.0), (0.005, 0.0), (0.005, 0.004), (0.001, 0.004)], p, X, "IronRust", segs=6)


def stasiun(rng):
    platform(rng)
    building(rng)
    shift_z(roof, (Z0 + Z1) / 2, rng)
    platform_dressing(rng)
    outside_dressing(rng)


PROPS = [("StasiunKota", stasiun, 0.0, 0.0)]
build_bake_export(PROPS, "stasiun-kota", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=1.0,
                  ao_distance=0.4, ao_strength=0.8, normal_res=1024)  # 1024: hemat GPU, relief 0,6 tak terlihat beda
