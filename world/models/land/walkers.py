# Small copies of painted Ondavan, for people that you see from far: walkers and the fallen. python3 walkers.py <out folder>
# Each copy has about 600 triangles and an image of 256 pixels.
import os, sys, bpy
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'buildings', 'picture'))
from shrink import shrink

PEOPLE = {'man-1': 'Man 1', 'woman-1': 'Woman 1', 'man-2': 'Man 2', 'woman-2': 'Woman 2', 'old-man': 'Old Man 1', 'guard': 'Guard'}
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
for name, part in PEOPLE.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '..', 'peoples-picture', 'ondavan', 'neresol.glb'))
    ob = bpy.data.objects[part]
    for o in list(bpy.data.objects):
        if o != ob: bpy.data.objects.remove(o)
    ob.parent = None; ob.location = (0, 0, 0); ob.rotation_mode = 'XYZ'
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    ob.data.calc_loop_triangles(); m = ob.modifiers.new('small', 'DECIMATE'); m.ratio = min(1, 600/len(ob.data.loop_triangles)); bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    for mat in ob.data.materials:
        for n in mat.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image: n.image.scale(256, 256); n.image.pack()
    path = os.path.abspath(os.path.join(out, name+'.glb'))
    bpy.ops.export_scene.gltf(filepath=path, export_image_format='JPEG', export_image_quality=88, use_selection=True)
    shrink(path); ob.data.calc_loop_triangles(); print(name, len(ob.data.loop_triangles), 'triangles', flush=True)
