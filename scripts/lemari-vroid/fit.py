# Render a VRoid outfit .blend straight from the front onto Eli's base_body canvas (Lemari Eli layers).
# blender -b --python-exit-code 1 -P fit.py -- <outfit.blend> <out.png> [options]
#   --s=875 --neck=385 --axis=583 --w=1240 --h=1754   px = axis + x*s ; py = neck + (neckZ - z)*s (tilt 0)
#   --arm=16 --armlen=1.163   arms hang `arm` degrees from vertical, `armlen` times as long
#   --shrug=0                 shoulders (clavicles) raised this many degrees; the arms still hang `arm` from vertical
#   --chest=1.12              bodice width (Chest bone X scale; neck and arms keep their size)
#   --legs=0 --shin=1         upper legs moved down by `legs` px; lower legs scaled (feet keep their size)
#   --split                   faces that follow the arms go to '<name>__sleeve' objects
#   --hide=a,b --only=a,b     by object-name substring
#   --scale=Name:z0:k[:up]    stretch object Name vertically by k below height z0 (m), e.g. a hem; ':up' = above z0
#   --widen=y:k,y:k,...       widen the posed garment about the axis by k at canvas row y (linear in between, 1 outside
#                             the rows given), all but what follows the arms, e.g. a narrow skirt over Eli's wider hips
#   --tilt=0                  camera looks down this many degrees
#   --holdout=<vrm>           the VRoid body from that export as a holdout, posed like the outfit
#   --inset=0                 move the holdout body this far (m) inside its skin, so pieces lying on the skin win
#   --bodycolor=#rrggbb       draw the holdout body flat in this colour instead (to compare it with the base)
import bpy, bmesh, math, sys, re, addon_utils, mathutils
from bpy_extras.object_utils import world_to_camera_view
V = mathutils.Vector
args = sys.argv[sys.argv.index('--') + 1:]
opt = dict((a[2:].split('=', 1) + ['1'])[:2] for a in args if a.startswith('--'))
blend, out = [a for a in args if not a.startswith('--')][:2]
f = lambda k, d: float(opt.get(k, d))
S, NECK_PX, AXIS_PX, W, H = f('s', 875), f('neck', 385), f('axis', 583), int(f('w', 1240)), int(f('h', 1754))
bpy.ops.wm.open_mainfile(filepath=blend)
addon_utils.enable('bl_ext.user_default.vrm', default_set=True)
sc = bpy.context.scene
rig = next(o for o in sc.objects if o.type == 'ARMATURE')
NECK_Z = (rig.matrix_world @ rig.pose.bones['J_Bip_C_Neck'].head).z

if 'holdout' in opt:
    before = set(bpy.data.objects)
    assert bpy.ops.import_scene.vrm(filepath=opt['holdout']) == {'FINISHED'}
    hold = bpy.data.materials.new('holdout'); hold.use_nodes = True; nt = hold.node_tree; nt.nodes.clear()
    if 'bodycolor' in opt:
        em = nt.nodes.new('ShaderNodeEmission'); h = opt['bodycolor'].lstrip('#')
        em.inputs['Color'].default_value = [((int(h[k:k + 2], 16) / 255) ** 2.2) for k in (0, 2, 4)] + [1]
        nt.links.new(em.outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs['Surface'])
    else:
        nt.links.new(nt.nodes.new('ShaderNodeHoldout').outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs['Surface'])
    for o in [o for o in bpy.data.objects if o not in before and o.type == 'MESH']:
        keep = {i for i, m in enumerate(o.data.materials) if m and '_SKIN' in m.name and 'Body' in m.name}
        if not keep: bpy.data.objects.remove(o); continue
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[fc for fc in bm.faces if fc.material_index not in keep], context='FACES'); bm.to_mesh(o.data); bm.free()
        for i in range(len(o.data.materials)): o.data.materials[i] = hold
        o['holdout'] = 1
        if f('inset', 0):
            bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
            for v in bm.verts: v.co -= v.normal * f('inset', 0)
            bm.to_mesh(o.data); bm.free()

def swing(r, b, deg):   # rotate a bone (and its children) down around its own head
    bpy.context.view_layer.update()
    Mw = r.matrix_world @ b.matrix; head = Mw.translation.copy(); d = (r.matrix_world @ b.tail - head).normalized()
    R = mathutils.Matrix.Translation(head) @ mathutils.Matrix.Rotation(math.radians(deg), 4, d.cross(V((0, 0, -1))).normalized()) @ mathutils.Matrix.Translation(-head)
    b.matrix = r.matrix_world.inverted() @ (R @ Mw)

for r in [o for o in sc.objects if o.type == 'ARMATURE']:   # every rig the same, so a holdout body follows the outfit
    pb, bones = r.pose.bones, r.data.bones
    k, c, dy, ks = f('armlen', 1.0), f('chest', 1.0), f('legs', 0) / S, f('shin', 1.0)
    sh = f('shrug', 0)
    for s in 'LR':
        if sh: swing(r, pb[f'J_Bip_{s}_Shoulder'], -sh)
        swing(r, pb[f'J_Bip_{s}_UpperArm'], 90 - f('arm', 16) + sh)
        if k != 1: pb[f'J_Bip_{s}_UpperArm'].scale = (1, k, 1); bones[f'J_Bip_{s}_Hand'].inherit_scale = 'NONE'
        if dy: pb[f'J_Bip_{s}_UpperLeg'].location = (0, dy, 0)   # along the bone, which points down
        if ks != 1: pb[f'J_Bip_{s}_LowerLeg'].scale = (1, ks, 1); bones[f'J_Bip_{s}_Foot'].inherit_scale = 'NONE'
    if c != 1:
        pb['J_Bip_C_Chest'].scale = (c, 1, 1)
        for n in ('J_Bip_C_Neck', 'J_Bip_L_Shoulder', 'J_Bip_R_Shoulder'): bones[n].inherit_scale = 'NONE'
bpy.context.view_layer.update()

garments = [o for o in sc.objects if o.type == 'MESH' and 'holdout' not in o]
for spec in [x for x in opt.get('scale', '').split(',') if x]:   # Name:z0:k[:up] (rest pose, before skinning)
    name, z0, kk, *up = spec.split(':'); z0, kk = float(z0), float(kk)
    for o in [o for o in garments if name in o.name]:
        for v in o.data.vertices:
            p = o.matrix_world @ v.co
            if (p.z > z0) if up else (p.z < z0): v.co = o.matrix_world.inverted() @ V((p.x, p.y, z0 + (p.z - z0) * kk))
        print('SCALED', o.name, 'above' if up else 'below', z0, 'x', kk)

ARM = re.compile(r'J_Bip_[LR]_(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)|J_Sec_[LR]_\w*Sleeve')
if 'split' in opt:
    for o in list(garments):
        groups = {g.index for g in o.vertex_groups if ARM.match(g.name)}
        if not groups: continue
        w = [sum(g.weight for g in v.groups if g.group in groups) for v in o.data.vertices]
        sleeve = [sum(w[i] for i in p.vertices) / len(p.vertices) >= 0.5 for p in o.data.polygons]
        if not any(sleeve): continue
        if all(sleeve): o.name += '__sleeve'; print('SPLIT', o.name, 'all sleeve'); continue
        cp = o.copy(); cp.data = o.data.copy(); cp.name = o.name + '__sleeve'
        for col in o.users_collection: col.objects.link(cp)
        for obj, drop in ((o, True), (cp, False)):
            bm = bmesh.new(); bm.from_mesh(obj.data); bm.faces.ensure_lookup_table()
            bmesh.ops.delete(bm, geom=[bm.faces[i] for i, s in enumerate(sleeve) if s == drop], context='FACES')
            bm.to_mesh(obj.data); bm.free()
        print('SPLIT', o.name, sum(sleeve), 'sleeve faces of', len(sleeve))

hide = [h for h in opt.get('hide', '').split(',') if h]; only = [h for h in opt.get('only', '').split(',') if h]
for o in sc.objects:
    if o.type == 'MESH' and 'holdout' not in o:
        o.hide_render = any(h in o.name for h in hide) or (bool(only) and not any(h in o.name for h in only))

if 'widen' in opt:   # on the posed mesh: the skin is baked in first, so a row here is a row on the canvas
    pts = sorted(tuple(map(float, p.split(':'))) for p in opt['widen'].split(','))
    def kat(py):
        for (y0, k0), (y1, k1) in zip(pts, pts[1:]):
            if y0 <= py <= y1: return k0 + (k1 - k0) * (py - y0) / (y1 - y0)
        return 1.0
    for o in [o for o in garments if not o.hide_render and '__sleeve' not in o.name]:
        groups = {g.index for g in o.vertex_groups if ARM.match(g.name)}
        armw = [sum(g.weight for g in v.groups if g.group in groups) for v in o.data.vertices]
        others = [m for m in o.modifiers if m.type != 'ARMATURE']   # the MToon outline: made again from the widened mesh
        for m in others: m.show_viewport = m.show_render = False
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        assert len(me.vertices) == len(armw), o.name
        for m in [m for m in o.modifiers if m.type == 'ARMATURE']: o.modifiers.remove(m)
        o.data = me
        for m in others: m.show_viewport = m.show_render = True
        M = o.matrix_world; Mi = M.inverted(); n = 0
        for v, aw in zip(me.vertices, armw):
            if aw >= 0.5: continue   # the sleeves keep their shape
            p = M @ v.co; k = kat(NECK_PX + (NECK_Z - p.z) * S)
            if k != 1: v.co = Mi @ V((p.x * k, p.y, p.z)); n += 1
        print('WIDENED', o.name, n, 'vertices')
print('RENDERING', sorted(o.name for o in sc.objects if o.type == 'MESH' and not o.hide_render))

w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .55, .58, 1)
c0 = V((0, 0, 0.9))
def look(o, t): o.rotation_euler = (V(t) - o.location).to_track_quat('-Z', 'Y').to_euler()
def light(n, loc, e, col):
    d = bpy.data.lights.new(n, 'SUN'); d.energy = e; d.color = col; d.angle = math.radians(8)
    o = bpy.data.objects.new(n, d); sc.collection.objects.link(o); o.location = loc; look(o, c0)
light('key', c0 + V((1.2, -2.5, 1.4)), 2.2, (1, .97, .95)); light('rim', c0 + V((-.8, 2.4, 1.3)), 1.2, (1, .9, .95))
cx = (W / 2 - AXIS_PX) / S; cz = NECK_Z - (H / 2 - NECK_PX) / S
cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.sensor_fit = 'HORIZONTAL'; cd.ortho_scale = W / S
cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam)
tilt = math.radians(f('tilt', 0))
cam.location = V((cx, -10 * math.cos(tilt), cz + 10 * math.sin(tilt))); cam.rotation_euler = (math.pi / 2 - tilt, 0, 0)
sc.camera = cam
r = sc.render; r.engine = 'BLENDER_EEVEE'; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; sc.eevee.taa_render_samples = 64; sc.view_settings.view_transform = 'Standard'
r.filepath = out; bpy.ops.render.render(write_still=True)
bpy.context.view_layer.update()
for n in ('J_Bip_L_Shoulder', 'J_Bip_L_UpperArm', 'J_Bip_L_Hand', 'J_Bip_C_Neck', 'J_Bip_L_UpperLeg', 'J_Bip_L_LowerLeg', 'J_Bip_L_Foot'):
    co = world_to_camera_view(sc, cam, rig.matrix_world @ rig.pose.bones[n].head)
    print('PX %-18s x %.0f y %.0f' % (n, co.x * W, (1 - co.y) * H))
print('WROTE', out)
