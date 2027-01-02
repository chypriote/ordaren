# Light copies of the common houses, for the city pages. blender --background --python far.py -- [land ...]
# Then: python3 shrink.py far/*.glb
import bpy, os, sys, traceback

HERE = os.path.dirname(os.path.abspath(__file__))
TRIANGLES, PAINT = 900, 512      # the most triangles of one house, and the size of the shared image
THIN = dict(olmiri=3500, sorenai=3500)    # leaves, ropes and small stones of salt break up with fewer


def far(land):
    most = THIN.get(land, TRIANGLES)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, 'houses', land + '.glb'))
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH']:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.remove_doubles(threshold=.01)
        bpy.ops.object.mode_set(mode='OBJECT')
        o.data.calc_loop_triangles(); n = len(o.data.loop_triangles)
        if n > most:
            m = o.modifiers.new('far', 'DECIMATE'); m.ratio = most / n; m.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier=m.name)
    for im in bpy.data.images:
        if im.size[0] > PAINT:
            im.scale(PAINT, PAINT); im.pack()
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, 'far', land + '.glb'), export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85)


os.makedirs(os.path.join(HERE, 'far'), exist_ok=True)
with open(os.path.join(HERE, 'far', 'far.log'), 'w') as log:
    try:
        for land in sys.argv[sys.argv.index('--') + 1:]:
            far(land); log.write(land + '\n'); log.flush()
        log.write('done\n')
    except Exception:
        log.write(traceback.format_exc() + 'failed\n')
