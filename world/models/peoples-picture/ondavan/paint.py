# Paints the people of build.py with the picture that Nico chose, and saves the region.
# Run: blender -b --factory-startup -P paint.py -- <out folder of build.py> [land] [others]
# It writes <land>.glb, .blend, .png and -faces.png there. Copy the four files next to this script.
# In dry Tranelle, Man 1 has the four views of the picture on him. The others have its grain of cloth, straw, cord,
# fur and skin, in their own colors, and keep their own eyes and mouth. The other lands have the cloth, straw, hide
# and cord of their material sheet (cut.py), and the fur and skin of the picture.
import bpy, json, math, os, re, sys, zstandard
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
LAND = argv[1] if len(argv) > 1 else 'tranelle-dry'
OTHERS = argv[2:] == ['others']
NAME = LAND + ('-others' if OTHERS else '')
HERE = os.path.dirname(os.path.abspath(__file__))
PICTURE = os.path.join(HERE, 'picture')
bpy.ops.wm.open_mainfile(filepath=f'{OUT}/flat-{NAME}.blend')
sc = bpy.context.scene
place = json.load(open(os.path.join(PICTURE, 'place.json')))
means = json.load(open(os.path.join(PICTURE, 'means.json')))
figures = [o for o in sc.objects if o.type == 'EMPTY']

def image(name):
    img = bpy.data.images.load(os.path.join(PICTURE, name)); img.pack()
    return img
def textured(m, img, tint=None, extension='REPEAT'):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; t.extension = extension
    out = t.outputs['Color']
    if tint:
        x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'
        x.inputs['Factor'].default_value = 1
        nt.links.new(out, x.inputs['A']); x.inputs['B'].default_value = tint
        out = x.outputs['Result']
    nt.links.new(out, b.inputs['Base Color'])

done = set()
if NAME == 'tranelle-dry':
    # ---------- the whole picture on Man 1
    man = bpy.data.objects['Man 1']; parts = list(man.children)
    img = image('man.jpg'); W, H = img.size
    VIEWS = [Matrix.Rotation(math.radians(a), 3, 'Z') for a in (0, -90, 180, 90)]
    TOWARD = [v.inverted() @ Vector((0, -1, 0)) for v in VIEWS]
    def uv(p, i):
        q = VIEWS[i] @ p; s, tx, ty = place[i]
        gx = (q.x + i * 1.0 - 1.5) * 600 + 1200; gy = (.92 - q.z) * 600 + 625     # the four-view sheet that the picture was made from
        return ((s * gx + tx) / W, 1 - (s * gy + ty) / H)
    def family(o):
        k = o.name[len('Man 1 '):].split()[0]
        for name, kinds in (('cloth', ('Robe', 'Collar', 'Overlap', 'Fold', 'Sleeve', 'Sash', 'Knot')), ('fur', ('Fur', 'Mane', 'Back', 'Arm')), ('straw', ('Hat', 'Straw')),
                            ('face', ('Face', 'Eye', 'Iris', 'Lid', 'Brow', 'Lip', 'Nostril', 'Body', 'Ear')), ('foot', ('Cord', 'Sole', 'Ankle'))):
            if k in kinds: return name
        return k
    V, F, FAM = [], [], []
    for o in parts:
        n = len(V); V += [v.co.copy() for v in o.data.vertices]; F += [[n + i for i in f.vertices] for f in o.data.polygons]
        FAM += [family(o)] * len(o.data.polygons)
    tree = BVHTree.FromPolygons(V, F)
    def clear(p, d, fam):
        # a thing is not hidden by more of the same stuff: one fold of linen has the paint of the next
        for _ in range(40):
            loc, _, index, _ = tree.ray_cast(p, d)
            if loc is None: return True
            if FAM[index] != fam: return False
            p = loc + d * .002
        return True
    paint = bpy.data.materials.new('painted man'); paint.use_nodes = True
    paint.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .95
    paint.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .1
    textured(paint, img, extension='EXTEND')
    for o in parts:
        me = o.data; fam = family(o)
        layer = me.uv_layers.new(name='picture')
        seen, hidden = [], []
        for f in me.polygons:
            pts = [me.vertices[i].co for i in f.vertices]
            c = sum(pts, Vector()) / len(pts)
            samples = [c] + [c.lerp(p, .7) for p in pts]
            best = (0, 0, 0)
            for i, d in enumerate(TOWARD):
                vis = sum(clear(p + d * .004, d, fam) for p in samples) / len(samples)
                score = vis ** 2 * (abs(f.normal.dot(d)) + .08)
                if score > best[0]: best = (score, i, vis)
            # the face is painted from the front wherever the front shows it at all
            if fam == 'face' and c.z > 1.42 and f.normal.y < -.15: best = (1, 0, 1)
            if best[2] >= .4:
                for li, p in zip(f.loop_indices, pts): layer.data[li].uv = uv(p, best[1])
                seen.append((f.index, c, f.material_index))
            else: hidden.append((f.index, c, f.material_index, best[1]))
        # a face that no view shows borrows the paint of the nearest face of its own color that one view does show
        for idx, c, mi, view in hidden:
            f = me.polygons[idx]
            same = [s for s in seen if s[2] == mi] or seen
            if not same:
                for li, vi in zip(f.loop_indices, f.vertices): layer.data[li].uv = uv(me.vertices[vi].co, view)
                continue
            d = me.polygons[min(same, key=lambda s: (s[1] - c).length_squared)[0]]
            donor = [layer.data[li].uv.copy() for li in d.loop_indices]
            for k, li in enumerate(f.loop_indices): layer.data[li].uv = donor[k % len(donor)]
        me.materials.clear(); me.materials.append(paint)
        for f in me.polygons: f.material_index = 0

    done = set(parts)

# ---------- the grain of the picture on the others
def lin(v): v /= 255; return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
# material name, grain, metres of one patch, and the flat color that the picture stands for (None: the color stays)
GRAINS = (('ondavan skin', 'skin', (.10, .12), (176, 108, 60)), ('rust linen', 'cloth', (.26, .26), (146, 34, 14)),
          ('guard coat', 'cloth', (.26, .26), (146, 34, 14)), ('night wrap', 'wrap', (.26, .26), (108, 28, 12)),
          ('fur', 'fur', (.12, .24), (70, 36, 22)), ('straw', 'straw', (.18, .16), (188, 132, 72)),
          ('cord', 'cord', (.08, .05), (150, 98, 54)), ('rush vest', 'straw', (.18, .16), None), ('hide', 'cloth', (.20, .20), None))
grains = {}
tiles = {}
for m in list(bpy.data.materials):
    for prefix, name, size, flat in GRAINS:
        if not m.name.startswith(prefix) or not m.users: continue
        if name not in grains: grains[name] = image(f'grain-{name}.png')
        color = m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
        tint = [color[i] * (lin(means[name][i]) / lin(flat[i]) if flat else 1) / lin(.8 * 255) * .72 for i in range(3)]      # .72: as dark as Man 1, whose picture has its own shade
        textured(m, grains[name], [min(1, v) for v in tint] + [1])
        tiles[m.name] = size
        break
# the squares of a sheet: metres of one patch
SIZES = dict(robe=(.26, .26), coat=(.28, .28), wrap=(.26, .26), trousers=(.26, .26), green=(.26, .26), orange=(.26, .26), purple=(.26, .26),
             reed=(.2, .2), sole=(.14, .14), straw=(.2, .2), cord=(.08, .08), hide=(.3, .3), tan=(.3, .3), hidefur=(.16, .2))
for m in list(bpy.data.materials):
    if not m.name.startswith('g ') or not m.users: continue
    square = m.name.split()[1]
    if square in ('rich', 'ruler'):                      # a patterned cloth keeps its own colors
        cloth = m.name.split()[2].split('.')[0]
        if cloth not in grains: grains[cloth] = image(f'../../../materials/patterned/{cloth}.jpg')
        textured(m, grains[cloth], None, 'MIRROR'); tiles[m.name] = (.34, .39)
        continue
    if square not in grains:
        if square in ('undyed', 'priest', 'wood', 'iron', 'cyan'): grains[square] = image(f'plain/{square}.jpg')
        elif LAND == 'tranelle-dry': grains[square] = image('grain-cloth.png')
        else: grains[square] = image(f'{LAND}/{square}.jpg')
    color = m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
    textured(m, grains[square], [min(1, color[i] / lin(.8 * 255) * .82) for i in range(3)] + [1])
    tiles[m.name] = SIZES.get(square, (.26, .26))
for fig in figures:
    for o in fig.children:
        if o in done or not any(m.name in tiles for m in o.data.materials): continue
        me = o.data
        layer = me.uv_layers.new(name='picture')
        for f in me.polygons:
            w, h = tiles.get(me.materials[f.material_index].name, (1, 1))
            axis = max(range(3), key=lambda i: abs(f.normal[i]))
            for li, vi in zip(f.loop_indices, f.vertices):
                p = me.vertices[vi].co
                a, b = (p.y, p.z) if axis == 0 else (p.x, p.z) if axis == 1 else (p.x, p.y)
                layer.data[li].uv = (a / w, b / h)
for x in list(bpy.data.materials):
    if not x.users: bpy.data.materials.remove(x)

bpy.ops.export_scene.gltf(filepath=f'{OUT}/{NAME}.glb', export_format='GLB', export_image_format='JPEG', export_jpeg_quality=92)
# the file must not keep the folders of the computer that made it
for x in bpy.data.images:
    x.filepath_raw = '//' + x.name
    for f in x.packed_files: f.filepath = '//' + x.name
sc.render.filepath = '//'
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{NAME}.blend', compress=True, relative_remap=False)
# Blender also keeps the last folder of its file window: take every such path out of the saved file
blend = f'{OUT}/{NAME}.blend'
with open(blend, 'rb') as f: data = zstandard.ZstdDecompressor().stream_reader(f, read_across_frames=True).read()
data = re.sub(rb'[A-Z]:\\[A-Za-z0-9 _.()-]{2,}\\[\x20-\x7e]*', lambda m: b'//'.ljust(len(m.group()), b'\x00'), data)
data = re.sub(rb'[^\x00]*\\Documents', lambda m: bytes(len(m.group())), data)     # an old name that stays behind a shorter one
with open(blend, 'wb') as f: f.write(zstandard.ZstdCompressor(level=3).compress(data))

# ---------- pictures of the region
def add(o): sc.collection.objects.link(o); return o
sun = add(bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN')))
sun.data.energy = 1.3; sun.data.angle = math.radians(6); sun.data.color = (1, .92, .82)
sun.rotation_euler = (math.radians(50), 0, math.radians(-40))
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.84, .82, .82, 1); bg.inputs['Strength'].default_value = 1.35
cam = add(bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))); sc.camera = cam
cam.data.type = 'ORTHO'
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try: prefs.compute_device_type = t
    except TypeError: continue
    prefs.get_devices()
    if [d for d in prefs.devices if d.type == t]:
        for d in prefs.devices: d.use = d.type == t
        sc.cycles.device = 'GPU'; break
sc.cycles.samples = 64; sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
def shot(name, cx, cz, width, w, h):
    cam.data.ortho_scale = width if w >= h else width * h / w
    cam.location = (cx, -30, cz); cam.rotation_euler = (math.radians(90), 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)
def pixels(name):
    img = bpy.data.images.load(f'{OUT}/{name}.png', check_existing=False); w, h = img.size
    a = np.empty(w * h * 4, dtype=np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img)
    return a.reshape(h, w, 4)                 # rows from the bottom up
def save(name, a):
    # the render has no ground: put it on the plain color that the other pictures of the models have
    rgb = a[..., :3] * a[..., 3:] + np.array((228, 225, 220), dtype=np.float32) / 255 * (1 - a[..., 3:])
    h, w = a.shape[:2]; img = bpy.data.images.new(name, w, h)
    img.pixels.foreach_set(np.dstack([rgb, np.ones((h, w))]).astype(np.float32).ravel())
    img.filepath_raw = f'{OUT}/{name}.png'; img.file_format = 'PNG'; img.save()
if OTHERS:
    # the monks, the prisoner and the priest in one row
    PEOPLE = ['Monk woman', 'Monk man', 'Followed monk', 'Prisoner', 'Rich woman', 'Rich man', 'Ruler', 'Priest']
    TOOLS = ['Spade', 'Basket', 'Net', 'Hammer', 'Roll', 'Frame']
    for f in figures:
        if f.name in PEOPLE: f.location = (PEOPLE.index(f.name) * 1.05, 0, 0)
        else: f.location = (TOOLS.index(f.name) * 1.12 + .9, 0, -1.45)
    if LAND == 'tranelle-dry': shot('crowd', 3.675, .26, 8.75, 2600, 1100)
    else: shot('crowd', 3.15, .95, 7.6, 2400, 760)
else:
    # the six bodies in columns, the three faces in rows, then the guard and the bandit
    COLUMNS = ['Man', 'Woman', 'Heavy', 'Old Man', 'Old Woman', 'Child']
    for f in figures:
        if f.name in ('Guard', 'Bandit'): f.location = (6.2, 0, 0 if f.name == 'Guard' else -2.15)
        else:
            body, row = f.name.rsplit(' ', 1)
            f.location = (COLUMNS.index(body), 0, -(int(row) - 1) * 2.15)
    shot('crowd', 3.1, -1.0, 7.4, 2000, 1850)
save(NAME, pixels('crowd'))
if not OTHERS:
    for f in figures:
        f.rotation_euler = (0, 0, math.radians(-10))
        if f.name not in ('Guard', 'Bandit'):
            body, row = f.name.rsplit(' ', 1)
            top = (1.57, 1.50, 1.57, 1.47, 1.36, 1.01)[COLUMNS.index(body)]
            f.location = (COLUMNS.index(body) * .62, 0, -(int(row) - 1) * .62 - top)
        else: f.location = (60, 0, 0)
    for row in (1, 2, 3):
        for f in figures:
            for o in f.children: o.hide_render = not f.name.endswith(f' {row}')
        shot(f'faces-{row}', 1.55, -(row - 1) * .62, 3.72, 2400, 420)
    save(f'{NAME}-faces', np.vstack([pixels(f'faces-{row}') for row in (3, 2, 1)]))
