"""
Relief permukaan prosedural per jenis bahan (serat kayu dengan retak
halus, pori dan lubang batu, penyok logam, anyaman kain, cat mengelupas),
dipasang sebagai Bump di Normal tiap Principled BSDF.

Dipakai dua cara: prop_kit.bake_detail_normal memanggangnya ke normal map
(properti luar yang disinari lampu halaman), dan skrip ruangan dalam
(aula, perpustakaan, sorotan) memasangnya sebelum bake cahaya DIFFUSE,
supaya bayangan mikro serat dan pori ikut terpanggang di tekstur unlit.
"""
import bpy  # noqa: F401

# --------------------------------------------------------------------------
# procedural bump per material kind
# --------------------------------------------------------------------------
BUMP = {  # kind: (bump distance in m, recipe)
    "wood_v": (0.0022, "wood"), "wood_h": (0.0022, "wood"), "wood_y": (0.0022, "wood"),
    "stone": (0.004, "stone"), "stone_rain": (0.004, "stone"), "slime": (0.003, "stone"),
    "roof": (0.003, "stone"), "metal": (0.0012, "metal"), "cloth": (0.0018, "cloth"),
    "paint": (0.002, "paint"), "bark": (0.006, "bark"), "petal": (0.0008, "plain"), "plain": (0.0006, "plain"), "vcol": (0.002, "stone"), "plaster": (0.002, "stone"),
}
GRAIN = {"wood_h": (2.0, 110.0, 110.0), "wood_v": (110.0, 110.0, 2.0), "wood_y": (110.0, 2.0, 110.0)}


def _height_socket(nt, kind):
    """Height pattern (Blender object coords, metres) for one material kind."""
    N, L = nt.nodes, nt.links.new

    def node(t, **kw):
        n = N.new(t)
        for k, v in kw.items():
            setattr(n, k, v)
        return n

    def noise(vec, scale, detail=4.0, stretch=None, rough=0.5):
        if stretch is not None:
            m = node("ShaderNodeVectorMath", operation="MULTIPLY")
            m.inputs[1].default_value = stretch
            L(vec, m.inputs[0])
            vec = m.outputs[0]
        n = node("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = rough
        L(vec, n.inputs["Vector"])
        return n.outputs["Fac"]

    def rng_(src, a, b, c, d):
        r = node("ShaderNodeMapRange", clamp=True)
        r.inputs[1].default_value, r.inputs[2].default_value = a, b
        r.inputs[3].default_value, r.inputs[4].default_value = c, d
        L(src, r.inputs[0])
        return r.outputs[0]

    def add(*xs):
        acc = xs[0]
        for x in xs[1:]:
            m = node("ShaderNodeMath", operation="ADD")
            L(acc, m.inputs[0])
            L(x, m.inputs[1])
            acc = m.outputs[0]
        return acc

    obj = node("ShaderNodeTexCoord").outputs["Object"]
    recipe = BUMP.get(kind, BUMP["plain"])[1]
    if recipe == "wood":
        st = GRAIN.get(kind, GRAIN["wood_h"])
        grain = rng_(noise(obj, 1.0, 3.0, st), 0.3, 0.7, 0.0, 0.7)
        fine = rng_(noise(obj, 260.0, 2.0), 0.3, 0.7, 0.0, 0.25)
        # checks and cracks along the grain: thin dark valleys where a stretched noise crosses 0.5
        cn = noise(obj, 1.0, 2.0, tuple(v * 0.35 for v in st))
        d = node("ShaderNodeMath", operation="SUBTRACT")
        L(cn, d.inputs[0])
        d.inputs[1].default_value = 0.5
        a = node("ShaderNodeMath", operation="ABSOLUTE")
        L(d.outputs[0], a.inputs[0])
        crack = rng_(a.outputs[0], 0.0, 0.012, -0.9, 0.0)
        return add(grain, fine, crack)
    if recipe == "stone":
        big = rng_(noise(obj, 9.0, 6.0, rough=0.6), 0.25, 0.75, 0.0, 0.8)
        pits = node("ShaderNodeTexVoronoi")
        pits.inputs["Scale"].default_value = 70.0
        L(obj, pits.inputs["Vector"])
        pit = rng_(pits.outputs["Distance"], 0.0, 0.25, -0.5, 0.0)
        grit = rng_(noise(obj, 300.0, 2.0), 0.3, 0.7, 0.0, 0.25)
        return add(big, pit, grit)
    if recipe == "metal":
        return add(rng_(noise(obj, 14.0, 3.0), 0.3, 0.7, 0.0, 0.6), rng_(noise(obj, 180.0, 2.0), 0.3, 0.7, 0.0, 0.3))
    if recipe == "cloth":
        w = node("ShaderNodeTexWave", wave_type="BANDS", bands_direction="DIAGONAL")
        w.inputs["Scale"].default_value = 160.0
        L(obj, w.inputs["Vector"])
        return add(rng_(w.outputs["Fac"], 0.0, 1.0, 0.0, 0.6), rng_(noise(obj, 400.0, 2.0), 0.3, 0.7, 0.0, 0.3))
    if recipe == "bark":
        fur = rng_(noise(obj, 1.0, 4.0, (34.0, 34.0, 4.5)), 0.38, 0.62, -0.8, 0.6)
        plates = node("ShaderNodeTexVoronoi")
        plates.inputs["Scale"].default_value = 30.0
        L(obj, plates.inputs["Vector"])
        crack = rng_(plates.outputs["Distance"], 0.0, 0.18, -0.4, 0.0)
        grit = rng_(noise(obj, 220.0, 2.0), 0.3, 0.7, 0.0, 0.2)
        return add(fur, crack, grit)
    if recipe == "paint":
        chip = rng_(noise(obj, 9.0, 6.0), 0.6, 0.64, 0.0, -1.0)
        brush = rng_(noise(obj, 1.0, 2.0, (60.0, 60.0, 4.0)), 0.3, 0.7, 0.0, 0.25)
        return add(chip, brush)
    return rng_(noise(obj, 90.0, 3.0), 0.3, 0.7, 0.0, 1.0)


GUESS = [("Floor", "wood_y"), ("Board", "wood_y"), ("Plank", "wood_v"), ("Beam", "wood_h"), ("Wood", "wood_v"),
         ("Skirt", "wood_h"), ("Tile", "plaster"), ("Wall", "plaster"), ("Plaster", "plaster"), ("Brick", "stone"),
         ("Mortar", "stone"), ("Grout", "stone"), ("Brass", "metal"), ("Gold", "metal"), ("Iron", "metal"),
         ("Lead", "metal"), ("Rug", "cloth"), ("Red", "cloth")]


def kind_of(name, kinds):
    """Material kind from the script's KINDS table, else guessed from the name (room shells)."""
    if name in kinds:
        return kinds[name]
    for key, kind in GUESS:
        if key in name:
            return kind
    return "plain"


def add_relief(mats, kinds=None, strength=1.0):
    """Insert the relief bump into every material's BSDF Normal. Returns undo list for remove_relief."""
    added = []
    for m in mats:
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf is None:
            continue
        kind = kind_of(m.name, kinds or {})
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Distance"].default_value = BUMP.get(kind, BUMP["plain"])[0]
        bump.inputs["Strength"].default_value = strength
        nt.links.new(_height_socket(nt, kind), bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
        added.append((nt, bsdf))
    return added


def remove_relief(added):
    for nt, bsdf in added:
        for lk in list(bsdf.inputs["Normal"].links):
            nt.links.remove(lk)
