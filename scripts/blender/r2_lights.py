"""
Lampu Cycles ruangan Perpustakaan (r2), dipakai bersama oleh perpustakaan.py
(cangkang) dan perpustakaan_rak.py (rak + buku) supaya semuanya dipanggang
dengan cahaya yang sama. Posisi mengikuti lampu real-time di
pages/TamanArsipIngatan.jsx. Koordinat three.js (x, y, z) -> Blender (x, -z, y).
"""
import math

import bpy
from mathutils import Vector

from town_kit import srgb_to_lin

W, D, H = 16.0, 20.0, 6.0
CHANDELIERS = [(0.0, -0.2, 0.65, 10), (0.0, -6.5, 0.45, 8), (0.0, 6.2, 0.45, 8)]


def T(x, y, z):
    return Vector((x, -z, y))


def _point(scene, name, p, watts, col, radius=0.06):
    li = bpy.data.lights.new(name, "POINT")
    li.energy = watts
    li.color = srgb_to_lin(col)
    li.shadow_soft_size = radius
    o = bpy.data.objects.new(name, li)
    o.location = T(*p)
    scene.collection.objects.link(o)
    return o


def _area(scene, name, p, size, watts, col, rot):
    li = bpy.data.lights.new(name, "AREA")
    li.energy = watts
    li.color = srgb_to_lin(col)
    li.shape = "RECTANGLE"
    li.size, li.size_y = size
    o = bpy.data.objects.new(name, li)
    o.location = T(*p)
    o.rotation_euler = rot
    scene.collection.objects.link(o)
    return o


def add_lights(scene):
    """Add the room's lights and dim world; return the light objects."""
    lights = [
        _point(scene, "TableLamp", (0.5, 1.15, 0.0), 45, "#f4c080", 0.08),
        _point(scene, "SideLamp", (-1.8, 1.2, 0.2), 30, "#f4a060", 0.08),
        _point(scene, "FloorLampNW", (-3.2, 1.78, 4.8), 70, "#f4c080", 0.1),
        _point(scene, "FloorLampSE", (3.2, 1.78, -3.0), 70, "#f4c080", 0.1),
        _point(scene, "Lantern", (5.0, 1.4, -8.0), 25, "#f4a060", 0.06),
    ]
    for (x, z, r, n) in CHANDELIERS:
        lights.append(_point(scene, f"Chand{x}{z}", (x, 4.55, z), 30 + n * 6, "#ffc890", r * 0.8))
    lights += [
        _area(scene, "Window", (-W / 2 - 0.25, 2.8, 4.5), (3.4, 5.8), 90, "#ffe2b0", (0, math.radians(90), 0)),
        _area(scene, "Door", (0, 2.2, -D / 2 - 1.4), (4.0, 4.2), 110, "#ffe8c8", (math.radians(-90), 0, 0)),
        _area(scene, "Skylight", (-4.0, H + 0.5, 6.0), (4.2, 4.2), 140, "#fff0c8", (0, 0, 0)),
    ]
    for o in lights:
        if o.data.type == "AREA":
            # Area lights emit along local -Z: aim them at the room centre.
            d = (T(0, 2.0, 0) - o.location).normalized()
            o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    scene.world.use_nodes = True
    bg = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (*srgb_to_lin("#3a2a20"), 1)
    bg.inputs["Strength"].default_value = 0.05
    return lights


def tone(radiance, exposure):
    """Exposure + soft shoulder (as the shell), linear in -> linear out."""
    x = radiance * exposure
    return x * (1 + x / 4.0) / (1 + x)
