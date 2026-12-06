"""
Lampu Cycles Aula (r6), dipakai bersama oleh aula.py (cangkang) dan
aula_isi.py (isi ruangan) supaya semuanya dipanggang dengan cahaya yang
sama: lima lampu sorot di atas dinding belakang, matahari isi dari depan
atas dan langit krem. Posisi mengikuti AulaSpot dan SceneLights di
pages/TamanAula.jsx. Koordinat three.js (x, y, z) -> Blender (x, -z, y).
"""
import math

import bpy
from mathutils import Vector

from town_kit import srgb_to_lin

H, D = 6.0, 10.0


def T(x, y, z):
    return Vector((x, -z, y))


def add_lights(scene):
    """Add the hall's lights and sky; return the light objects."""
    lights = []
    for x in (-4, -2, 0, 2, 4):
        li = bpy.data.lights.new(f"Spot{x}", "SPOT")
        li.energy = 900
        li.color = srgb_to_lin("#ffe8c8")
        li.spot_size = 0.72
        li.spot_blend = 0.65
        li.shadow_soft_size = 0.08
        o = bpy.data.objects.new(li.name, li)
        o.location = T(x, H + 0.4, -D / 2 + 0.8)
        o.rotation_euler = (T(x, 0, -D / 2 + 0.1) - o.location).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(o)
        lights.append(o)
    sun = bpy.data.lights.new("Fill", "SUN")
    sun.energy = 0.55
    sun.color = srgb_to_lin("#fff0d8")
    sun.angle = math.radians(20)
    o = bpy.data.objects.new("Fill", sun)
    o.rotation_euler = (Vector((0, 0, 0)) - T(3, 8, 6)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)
    lights.append(o)
    # Fairy-light bulbs (positions written by aula_isi.py): tiny warm lamps that glow on the walls.
    import json
    import os
    bulbs = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "aula_bulbs.json")
    if os.path.exists(bulbs):
        for k, (x, y, z) in enumerate(json.load(open(bulbs))):
            li = bpy.data.lights.new(f"Bulb{k}", "POINT")
            li.energy = 2.6
            li.color = srgb_to_lin("#ffcf8a")
            li.shadow_soft_size = 0.015
            o = bpy.data.objects.new(li.name, li)
            o.location = T(x, y, z)
            scene.collection.objects.link(o)
            lights.append(o)
    scene.world.use_nodes = True
    bg = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (*srgb_to_lin("#e8e0d8"), 1)
    bg.inputs["Strength"].default_value = 0.2
    return lights


def tone(radiance, exposure):
    """Exposure + soft shoulder (as the shell), linear in -> linear out."""
    x = radiance * exposure
    return x * (1 + x / 4.0) / (1 + x)
