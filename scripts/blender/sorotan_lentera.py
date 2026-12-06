"""
Kertas lentera Sorotan Kebaikan (petak r5), dimodel di Blender: bagian
yang menyala dan berkedip, jadi tetap digerakkan kode (pendar), tapi
bentuk dan teksturnya dari sini. Rangka, tutup, rantai dan rusuk bambu
sudah ada di sorotan_isi.py.

- KertasBonbori: kertas washi bulat yang sedikit melesak di antara delapan
  rusuk bambu, dengan lambang bunga aprikot tipis di muka.
- KertasAndon: empat panel kertas andon di antara tiang, sedikit kendur,
  lambang bunga aprikot di panel depan.
- JendelaToro: jendela kertas ruang api lentera batu dengan kisi kumiko.

Tekstur = warna kertas (serat washi) x AO. Kode memakai tekstur yang sama
sebagai peta pendar, jadi kisi dan lambang tampak sebagai siluet gelap di
kertas yang menyala. Setiap mesh berpusat di titik mesh kode yang
digantikannya (pages/TamanPanggungSorotan.jsx).

Jalankan dari akar repo:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/sorotan_lentera.py -- \\
      [--out public/models] [--res 1024] [--samples 128] [--stats 1]
"""
import math
import os
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import arg, clear_scene  # noqa: E402

OUT = os.path.abspath(arg("--out", "public/models"))
RES = int(arg("--res", 1024))
SAMPLES = int(arg("--samples", 128))
os.makedirs(OUT, exist_ok=True)
scene = clear_scene()

from buildkit import *  # noqa: E402,F401,F403
import buildkit as K  # noqa: E402
from prop_kit import *  # noqa: E402,F401,F403

K.PAL.update({
    "Washi": ("#f6ecd4", "cloth"), "WashiOld": ("#efe0c0", "cloth"),
    "MonInk": ("#c89a6a", "plain"), "MonCore": ("#b07848", "plain"), "Kumiko": ("#4a3020", "wood_v"),
})


def bonbori_paper(rng):
    rx, ry = 0.32, 0.272
    rows = []
    nlat, nlon = 22, 64
    for i in range(nlat + 1):
        ph = math.radians(-72 + 144 * i / nlat)
        row = []
        for j in range(nlon + 1):
            a = j * math.tau / nlon
            # Paper sags a little between the eight bamboo ribs.
            sag = 1 - 0.022 * (1 - abs(math.cos(4 * a))) * math.cos(ph)
            r = rx * math.cos(ph) * sag
            row.append(Vector((r * math.cos(a), ry * math.sin(ph), r * math.sin(a))))
        rows.append(row)
    surf(rows, "Washi", (0, -1, 0))
    # Inside face as well (seen through the open bottom when looking up).
    surf([[p * 0.985 for p in r] for r in rows], "WashiOld", (0, 1, 0))
    # Apricot blossom mon, painted on the front and the back.
    # Painted on: the flat mon is projected onto the paper, just outside it.
    for sz in (1, -1):
        v0 = len(bm.verts)
        F = Fr(Vector((0, 0.0, sz * rx)), Vector((sz, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, sz)))
        blossom_mon(F, (0, 0, 0), 0.07, "MonInk", "MonCore", dz=0.0)
        bm.verts.ensure_lookup_table()
        for i in range(v0, len(bm.verts)):
            v = bm.verts[i]
            x, z, y = v.co.x - K.OFF[0], -v.co.y, v.co.z - K.OFF[1] * 0
            k = 1.0 / math.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rx) ** 2)
            lift = 0.0015 if v.link_faces and v.link_faces[0].material_index == M("MonInk") else 0.0025
            k *= 1 + lift / rx
            v.co.x, v.co.y, v.co.z = K.OFF[0] + x * k, -z * k, y * k


def andon_paper(rng):
    W, H, D = 0.28, 0.4, 0.24
    for (ex, ez, half_w, off) in ((Vector((1, 0, 0)), Vector((0, 0, 1)), W / 2, D / 2),
                                  (Vector((-1, 0, 0)), Vector((0, 0, -1)), W / 2, D / 2),
                                  (Vector((0, 0, -1)), Vector((1, 0, 0)), D / 2, W / 2),
                                  (Vector((0, 0, 1)), Vector((-1, 0, 0)), D / 2, W / 2)):
        rows = []
        for i in range(9):
            y = -H / 2 + H * i / 8
            row = []
            for j in range(9):
                u = -half_w + 2 * half_w * j / 8
                sag = 0.004 * math.sin(math.pi * (j / 8)) * math.sin(math.pi * (i / 8))
                row.append(ex * u + Vector((0, y, 0)) + ez * (off - 0.003 - sag))
            rows.append(row)
        surf(rows, "Washi", tuple(ez))
        surf([[p - ez * 0.002 for p in r] for r in rows], "WashiOld", tuple(-ez))
    F = Fr(Vector((0, 0.02, D / 2 - 0.001)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
    blossom_mon(F, (0, 0, 0), 0.055, "MonInk", "MonCore", dz=0.0012)


def toro_window(rng):
    W, H = 0.22, 0.28
    F = Fr(Vector((0, 0, 0)), Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
    F.box((0, 0, -0.002), (W, H, 0.002), "Washi")
    for x in (-W / 6, W / 6):
        F.box((x, 0, 0.003), (0.008, H, 0.006), "Kumiko", bevel=0.001)
    for y in (-H / 4, 0.0, H / 4):
        F.box((0, y, 0.003), (W, 0.008, 0.006), "Kumiko", bevel=0.001)
    for sx in (-1, 1):
        F.box((sx * (W / 2 - 0.006), 0, 0.004), (0.012, H, 0.008), "Kumiko", bevel=0.0015)
    for sy in (-1, 1):
        F.box((0, sy * (H / 2 - 0.006), 0.004), (W, 0.012, 0.008), "Kumiko", bevel=0.0015)


PROPS = [("KertasBonbori", bonbori_paper, 0.0, 0.35), ("KertasAndon", andon_paper, 1.2, 0.25),
         ("JendelaToro", toro_window, 2.2, 0.2)]
build_bake_export(PROPS, "sorotan-lentera", OUT, RES, SAMPLES, scene, stats=bool(arg("--stats", "")), unit=0.25,
                  ao_distance=0.05, ao_strength=0.5, normal=False)
