# Paints the Olmiri and the Sorenai with the four views of the pictures that Nico made (picture/).
# Run: blender -b --factory-startup -P paint.py -- <folder with the models> <out folder> olmiri|sorenai
# It reads the <people>.blend with flat colours (commit f8d1955 has them) and writes <people>.blend, .glb and .png.
# Do not run it on a painted model: the flat colours tell it which hidden faces are alike.
import bpy, math, re, sys, os, zstandard
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from scipy import ndimage
from scipy.optimize import minimize

SRC, OUT, NAME = sys.argv[sys.argv.index('--') + 1:]
HERE = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=f'{SRC}/{NAME}.blend')
sc = bpy.context.scene
parts = [o for o in sc.objects if o.type == 'MESH' and o.parent]
for o in parts: o.data.transform(o.matrix_basis); o.matrix_basis = Matrix()

# ---------- the picture, with its background filled by the nearest paint of the figure
img = bpy.data.images.load(os.path.join(HERE, 'picture', f'{NAME}-turnaround.jpg'))
W, H = img.size
a = np.empty(W * H * 4, dtype=np.float32); img.pixels.foreach_get(a)
rgb = a.reshape(H, W, 4)[::-1, :, :3]                      # rows from the top down
# the backdrop of each row is at its left and right edge; the ground shadow has less colour than a foot
back = np.median(np.concatenate([rgb[:, :60], rgb[:, -60:]], 1), axis=1)
mask = np.abs(rgb - back[:, None]).sum(2) > .16
mask &= ~((np.arange(H)[:, None] > H * .86) & (rgb.max(2) - rgb.min(2) < .14))
mask = ndimage.binary_opening(mask)
labels, n = ndimage.label(mask)
big = [i + 1 for i, s in enumerate(ndimage.sum(mask, labels, range(1, n + 1))) if s > 3000]
mask = np.isin(labels, big)
inner = ndimage.binary_erosion(mask, iterations=2)
near = ndimage.distance_transform_edt(~inner, return_distances=False, return_indices=True)
filled = rgb[near[0], near[1]]
paintimg = bpy.data.images.new(f'{NAME} picture', W, H)
paintimg.pixels.foreach_set(np.dstack([filled[::-1], np.ones((H, W))]).astype(np.float32).ravel())
paintimg.filepath_raw = f'{OUT}/{NAME}-paint.png'; paintimg.file_format = 'PNG'; paintimg.save()
bpy.data.images.remove(paintimg)
paintimg = bpy.data.images.load(f'{OUT}/{NAME}-paint.png'); paintimg.name = f'{NAME} picture'; paintimg.pack()

# ---------- lay each view of the model on its view in the picture
from PIL import Image, ImageDraw
VIEWS = [Matrix.Rotation(math.radians(r), 3, 'Z') for r in (0, -90, 180, 90)]
TOWARD = [v.inverted() @ Vector((0, -1, 0)) for v in VIEWS]
def flat(i):
    polys = []
    for o in parts:
        q = [VIEWS[i] @ v.co for v in o.data.vertices]
        polys += [[(q[j].x, -q[j].z) for j in f.vertices] for f in o.data.polygons]
    return polys
def drawn(polys, s, tx, ty):
    m = Image.new('1', (W // 2, H // 2)); d = ImageDraw.Draw(m)
    for p in polys: d.polygon([((x * s + tx) / 2, (y * s + ty) / 2) for x, y in p], fill=1)
    return np.array(m)
labels, n = ndimage.label(mask)
figs = sorted(sorted(ndimage.find_objects(labels), key=lambda b: -(b[0].stop - b[0].start))[:4], key=lambda b: b[1].start)
assert len(figs) == 4
half = mask[::2, ::2][:H // 2, :W // 2]
place = []
cuts = [0] + [(figs[i][1].stop + figs[i + 1][1].start) // 2 for i in range(3)] + [W]
for i, box in enumerate(figs):
    polys = flat(i)
    pts = np.array([p for poly in polys for p in poly])
    lo, hi = pts.min(0), pts.max(0)
    s = (box[0].stop - box[0].start) / (hi[1] - lo[1])
    start = [s, (box[1].start + box[1].stop) / 2 - s * (lo[0] + hi[0]) / 2, box[0].stop - s * hi[1]]
    own = half.copy(); own[:, :cuts[i] // 2] = 0; own[:, cuts[i + 1] // 2:] = 0
    def miss(v):
        m = drawn(polys, *v)
        return 1 - (m & own).sum() / max(1, (m | own).sum())
    simplex = np.array([start] + [np.add(start, d) for d in ([s * .03, 0, 0], [0, 25, 0], [0, 0, 25])])
    r = minimize(miss, start, method='Nelder-Mead', options={'initial_simplex': simplex, 'maxiter': 300, 'xatol': .3})
    print('view', i, 'overlap %.2f' % (1 - r.fun))
    place.append(r.x)
def uv(p, i):
    q = VIEWS[i] @ p; s, tx, ty = place[i]
    return ((q.x * s + tx) / W, 1 - (-q.z * s + ty) / H)

# ---------- the head has one even paint, so that no edge runs round the face. Its eyes, mouth and scales are shapes.
#       picture pixels of a plain patch (left, top, right, bottom) of skin and of hair, and the height of the neck
PATCH = dict(sorenai=dict(skin=(1158, 178, 1218, 238), neck=1.56),
             olmiri=dict(skin=(1118, 420, 1170, 520), hair=(1160, 180, 1220, 250), neck=1.10))[NAME]
# ---------- paint
def family(o):
    k = o.name
    if k in ('Tunic', 'Fold', 'Strap', 'Skirt', 'Skirt fold', 'Skirt point', 'Sash', 'Wrap', 'Faded tip'): return 'cloth'
    if k in ('Body', 'Face', 'Ear', 'Ear rim'): return 'skin'
    return k
# small things of the face stay sharp in their own colours
OWN = ('Eye', 'Iris', 'Pupil', 'Glint', 'Lid', 'Brow', 'Lip', 'Mouth', 'Nostril', 'Nose slit', 'Ear hole')
V, F, FAM = [], [], []
for o in parts:
    n = len(V); V += [v.co.copy() for v in o.data.vertices]; F += [[n + i for i in f.vertices] for f in o.data.polygons]
    FAM += [family(o)] * len(o.data.polygons)
tree = BVHTree.FromPolygons(V, F)
top = max(v[2] for v in V)
def clear(p, d, fam):
    # more of the same stuff that lies close does not hide: one fold of linen has the paint of the next
    start = p
    for _ in range(40):
        loc, _, index, _ = tree.ray_cast(p, d)
        if loc is None: return True
        if FAM[index] != fam or (loc - start).length > .05: return False
        p = loc + d * .002
    return True
paint = bpy.data.materials.new(f'painted {NAME}'); paint.use_nodes = True
nt = paint.node_tree; b = nt.nodes['Principled BSDF']
b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .1
t = nt.nodes.new('ShaderNodeTexImage'); t.image = paintimg; t.extension = 'EXTEND'
x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'
x.inputs['Factor'].default_value = 1; x.inputs['B'].default_value = (.72, .72, .72, 1)      # the picture has its own shade
nt.links.new(t.outputs['Color'], x.inputs['A']); nt.links.new(x.outputs['Result'], b.inputs['Base Color'])
def colour(m): return np.array(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3])
mean = {k: np.mean([colour(m) for m in bpy.data.materials if m.name.startswith(k + ' ')], 0) for k in ('skin', 'sand skin', 'scale', 'hair')
        if any(m.name.startswith(k + ' ') for m in bpy.data.materials)}
made = {}
def even(kind, flat_):
    # the patch of the picture, mirrored so that it repeats without a seam, with the light and dark facets of the flat model
    if kind not in made:
        l, t, r, b_ = PATCH[kind]
        p = rgb[t:b_, l:r]
        p = np.clip(np.median(p, (0, 1)) + np.clip(p - ndimage.gaussian_filter(p, (1.2, 1.2, 0)), -.025, .025), 0, 1).astype(np.float32)      # its grain, without its facets
        p = np.concatenate([p, p[:, ::-1]], 1); p = np.concatenate([p, p[::-1]], 0)
        img_ = bpy.data.images.new(f'{NAME} {kind}', p.shape[1], p.shape[0])
        img_.pixels.foreach_set(np.dstack([p[::-1], np.ones(p.shape[:2])]).astype(np.float32).ravel())
        img_.filepath_raw = f'{OUT}/{NAME}-{kind}.png'; img_.file_format = 'PNG'; img_.save(); bpy.data.images.remove(img_)
        made[kind] = bpy.data.images.load(f'{OUT}/{NAME}-{kind}.png'); made[kind].name = f'{NAME} {kind}'; made[kind].pack()
        os.remove(f'{OUT}/{NAME}-{kind}.png')
    key = (kind, flat_.name)
    if key not in made:
        base = mean.get(flat_.name.rsplit(' ', 1)[0])
        ratio = (colour(flat_) / base) ** (.08 if NAME == 'sorenai' else .3) if base is not None else np.ones(3)      # the facets differ a little only
        m = paint.copy(); m.name = f'even {kind} {flat_.name}'
        m.node_tree.nodes['Image Texture'].image = made[kind]
        m.node_tree.nodes['Image Texture'].extension = 'REPEAT'
        m.node_tree.nodes['Mix'].inputs['B'].default_value = [float(min(1, (.84 if NAME == 'sorenai' else .74) * v)) for v in ratio] + [1]
        made[key] = m
    return made[key]
for o in parts:
    if o.name in OWN: continue
    me = o.data; fam = family(o)
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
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
        # a pale spot on the tail comes from the linen beside it in the picture, and skin on the hair from the brow
        if fam in ('Tail', 'Fur', 'Spine fur'):
            u, v = uv(c, best[1])
            if filled[min(H - 1, max(0, int((1 - v) * H))), min(W - 1, max(0, int(u * W)))][0] > .55:
                best = (best[0], best[1], 0)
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
    flats = list(me.materials); used = [paint]; index = []
    for f in me.polygons:
        m = flats[f.material_index]; c = f.center
        kind = 'hair' if fam == 'Hair' else 'skin' if fam in ('skin', 'Scale') and c.z > PATCH['neck'] and abs(c.x) < .15 and not m.name.startswith(('throat', 'ear inside')) else None
        if not kind: index.append(0); continue
        new = even(kind, m)
        if new not in used: used.append(new)
        index.append(used.index(new))
        axis = max(range(3), key=lambda i: abs(f.normal[i]))
        for li, vi in zip(f.loop_indices, f.vertices):
            p = me.vertices[vi].co
            u, v = (p.y, p.z) if axis == 0 else (p.x, p.z) if axis == 1 else (p.x, p.y)
            layer.data[li].uv = (u / .24, v / .24)
    me.materials.clear()
    for m in used: me.materials.append(m)
    for f, i in zip(me.polygons, index): f.material_index = i
# they are as dark as the paint around them
for m in {m for o in parts if o.name in OWN for m in o.data.materials if m != paint}:
    c = m.node_tree.nodes['Principled BSDF'].inputs['Base Color']
    k = (.4, .3, .22) if m.name.startswith('eye white') else (.55,) * 3      # a warm, quiet white, as in the picture
    c.default_value = [v * f for v, f in zip(c.default_value[:3], k)] + [1]
    b_ = m.node_tree.nodes['Principled BSDF']
    b_.inputs['Roughness'].default_value = .95; b_.inputs['Specular IOR Level'].default_value = .1
for x in list(bpy.data.materials):
    if not x.users: bpy.data.materials.remove(x)

bpy.ops.export_scene.gltf(filepath=f'{OUT}/{NAME}.glb', export_format='GLB', export_image_format='JPEG', export_jpeg_quality=92)
os.remove(f'{OUT}/{NAME}-paint.png')
# the file must not keep the folders of the computer that made it
# (the pattern asks for a long name, so that it does not hit the bytes of a packed picture)
for x in bpy.data.images:
    x.filepath_raw = '//' + x.name
    for f in x.packed_files: f.filepath = '//' + x.name
sc.render.filepath = '//'
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{NAME}.blend', compress=True, relative_remap=False)
blend = f'{OUT}/{NAME}.blend'
with open(blend, 'rb') as f: data = zstandard.ZstdDecompressor().stream_reader(f, read_across_frames=True).read()
data = re.sub(rb'[A-Z]:\\[A-Za-z][\w .\\-]{3,}[^\x00]*', lambda m: b'//'.ljust(len(m.group()), b'\x00'), data)
with open(blend, 'wb') as f: f.write(zstandard.ZstdCompressor(level=3).compress(data))

# ---------- the four views
def add(o): sc.collection.objects.link(o); return o
for o in [o for o in sc.objects if o.type in ('LIGHT', 'CAMERA')]: bpy.data.objects.remove(o)
sun = add(bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN')))
sun.data.energy = 1.3; sun.data.angle = math.radians(6); sun.data.color = (1, .92, .82)
sun.rotation_euler = (math.radians(50), 0, math.radians(-40))
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.84, .82, .82, 1); bg.inputs['Strength'].default_value = 1.35
cam = add(bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))); sc.camera = cam
cam.data.type = 'ORTHO'
sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
fig = [o for o in sc.objects if o.type == 'EMPTY'][0]
copies = [fig]
for i in range(1, 4):
    e = add(bpy.data.objects.new(f'view {i}', None)); copies.append(e)
    for o in parts:
        c = add(o.copy()); c.parent = e
for i, e in enumerate(copies):
    e.rotation_euler = (0, 0, math.radians((0, -90, 180, 90)[i])); e.location = ((i - 1.5) * top * .72, 0, 0)
cam.data.ortho_scale = top * 3.0
cam.location = (0, -30, top * .51); cam.rotation_euler = (math.radians(90), 0, 0)
sc.render.resolution_x, sc.render.resolution_y = 1920, 900
sc.render.filepath = f'{OUT}/render.png'
bpy.ops.render.render(write_still=True)
r = Image.open(f'{OUT}/render.png').convert('RGBA'); os.remove(f'{OUT}/render.png')
Image.alpha_composite(Image.new('RGBA', r.size, (228, 225, 220, 255)), r).convert('RGB').save(f'{OUT}/{NAME}.png')
