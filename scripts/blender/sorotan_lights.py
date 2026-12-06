"""
Lampu Cycles Panggung Sorotan (r5), dipakai bersama oleh sorotan.py
(cangkang) dan sorotan_isi.py (isi ruangan) supaya semuanya dipanggang
dengan cahaya yang sama. Posisi mengikuti SceneLights dan lentera di
pages/TamanPanggungSorotan.jsx. Koordinat three.js (x, y, z) -> Blender (x, -z, y).
"""
import math

import bpy
from mathutils import Vector

from town_kit import srgb_to_lin

BACK_Z = -5.0


def T(x, y, z):
    return Vector((x, -z, y))


def _light(scene, kind, name, p, energy, col, **kw):
    li = bpy.data.lights.new(name, kind)
    li.energy = energy
    li.color = srgb_to_lin(col)
    for k, v in kw.items():
        setattr(li, k, v)
    o = bpy.data.objects.new(name, li)
    o.location = T(*p)
    scene.collection.objects.link(o)
    return o


def _aim(o, target):
    o.rotation_euler = (T(*target) - o.location).to_track_quat("-Z", "Y").to_euler()


def add_lights(scene, track_y=4.84):
    """Add the stage's lights and warm sky; return the light objects.

    track_y: height of the four track spots. The shell uses 4.84; sorotan_isi.py
    hangs them a little lower so they sit just in front of the modelled cans.
    """
    lights = []
    s1 = _light(scene, "SUN", "Key", (6, 10, 6), 1.1, "#f4e0b8", angle=math.radians(12))
    _aim(s1, (0, 0, 0))
    s2 = _light(scene, "SUN", "Fill", (0, 5, 8), 0.6, "#e8d4a8", angle=math.radians(25))
    _aim(s2, (0, 0, 0))
    lights += [s1, s2]
    # Andon hang between the posters, above the medallions (ANDON in the page).
    for (x, z, nx) in [(-6.84, -1.25, 1), (-6.84, 1.25, 1), (6.84, -1.25, -1), (6.84, 1.25, -1)]:
        lights.append(_light(scene, "POINT", f"Andon{x}{z}", (x + nx * 0.3, 3.55, z), 60, "#f4c080", shadow_soft_size=0.15))
    for x in (-2.5, 0, 2.5):
        lights.append(_light(scene, "POINT", f"Bonbori{x}", (x, 3.9, 0), 90, "#f4c890", shadow_soft_size=0.3))
    for x in (-2.4, -0.8, 0.8, 2.4):
        o = _light(scene, "SPOT", f"Track{x}", (x, track_y, BACK_Z + 2.2), 260, "#f4d8a0", spot_size=0.9, spot_blend=0.6,
                   shadow_soft_size=0.05)
        _aim(o, (x * 0.8, 1.6, BACK_Z))
        lights.append(o)
    scene.world.use_nodes = True
    bg = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (*srgb_to_lin("#f4d8a8"), 1)
    bg.inputs["Strength"].default_value = 0.45
    return lights


def tone(radiance, exposure):
    """Exposure + soft shoulder (as the shell), linear in -> linear out."""
    x = radiance * exposure
    return x * (1 + x / 4.0) / (1 + x)
