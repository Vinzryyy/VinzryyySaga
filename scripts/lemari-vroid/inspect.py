# blender -b -P inspect.py -- a.blend b.blend ...: mesh objects with world bounding boxes (m)
import bpy, sys, mathutils
for path in sys.argv[sys.argv.index('--') + 1:]:
    bpy.ops.wm.open_mainfile(filepath=path)
    print('==', path.split('/')[-1])
    for o in sorted([o for o in bpy.context.scene.objects if o.type == 'MESH'], key=lambda o: o.name):
        cs = [o.matrix_world @ mathutils.Vector(c) for c in o.bound_box]
        xs, zs = [c.x for c in cs], [c.z for c in cs]
        mats = ','.join(sorted({m.name.split('_(Instance)')[0][-28:] for m in o.data.materials if m}))
        print('  %-28s v%6d  x %+.3f..%+.3f  z %.3f..%.3f  %s' % (o.name, len(o.data.vertices), min(xs), max(xs), min(zs), max(zs), mats))
