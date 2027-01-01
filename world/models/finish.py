# Gives a finished model the common form: one part, one material, one image, meters, base on the ground.
# python3 finish.py in.glb out.glb [--light 1.7] [--triangles 5000] [--keep ladder,net]
#   --light      makes the paint lighter    --triangles  the most triangles    --keep  top parts that stay separate
import bpy, sys, math, argparse, tempfile, os
import numpy as np
from PIL import Image
a = argparse.ArgumentParser(); a.add_argument('src'); a.add_argument('out'); a.add_argument('--light', type=float, default=1); a.add_argument('--triangles', type=int); a.add_argument('--keep', default='')
a = a.parse_args(); keep = [k for k in a.keep.split(',') if k]; SIZE = 2048
bpy.ops.wm.read_factory_settings(use_empty=True); D = bpy.data; C = bpy.context
bpy.ops.import_scene.gltf(filepath=a.src); C.view_layer.update()
lin = lambda c: np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4); srgb = lambda c: np.where(c <= .0031308, c*12.92, 1.055*np.clip(c, 0, None)**(1/2.4)-.055)
def group(o):
    while o:
        if o.name.split('.')[0] in keep: return o.name.split('.')[0]
        o = o.parent
    return ''
meshes = [o for o in C.scene.objects if o.type == 'MESH']; before = (sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in meshes), sum(max(1, len(o.data.materials)) for o in meshes))
by = {}
for o in meshes:                                   # transforms into the vertices
    M = o.matrix_world.copy(); g = group(o); o.data = o.data.copy(); o.parent = None; o.data.transform(M); o.matrix_world.identity()
    if M.determinant() < 0: o.data.flip_normals()
    by.setdefault(g, []).append(o)
if a.triangles and before[0] > a.triangles:
    for o in meshes:
        C.view_layer.objects.active = o; o.select_set(True)
        w = o.modifiers.new('weld', 'WELD'); w.merge_threshold = 1e-5
        d = o.modifiers.new('fewer', 'DECIMATE'); d.ratio = a.triangles/before[0]; d.use_collapse_triangulate = True
        for m in ('weld', 'fewer'): bpy.ops.object.modifier_apply(modifier=m)
        o.select_set(False)
# ---------- what each triangle looks like today
IM = {}
def image(mat):
    if mat is None or not mat.use_nodes: return None, np.ones(3)
    if mat.name not in IM:
        b = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); f = np.ones(3); px = None
        if b:
            s = b.inputs['Base Color']
            if not s.is_linked: f = np.array(s.default_value[:3])
            todo = [l.from_node for l in s.links]; seen = set()
            while todo:
                n = todo.pop()
                if n in seen: continue
                seen.add(n)
                if n.type == 'TEX_IMAGE' and n.image: im = n.image; q = np.empty(len(im.pixels), 'f4'); im.pixels.foreach_get(q); px = lin(q.reshape(im.size[1], im.size[0], -1)[..., :3])
                if n.type == 'MIX':
                    for i in n.inputs:
                        if i.type == 'RGBA' and not i.is_linked and i.name == 'B': f = f*np.array(i.default_value[:3])
                todo += [l.from_node for i in n.inputs for l in i.links]
        IM[mat.name] = px, f
    return IM[mat.name]
tris = []
for g, L in by.items():
    for o in L:
        me = o.data; me.calc_loop_triangles(); uv = me.uv_layers[0].data if me.uv_layers else None; vc = me.color_attributes[0] if me.color_attributes else None
        for t in me.loop_triangles:
            P = np.array([me.vertices[i].co for i in t.vertices]); n = np.cross(P[1]-P[0], P[2]-P[0])
            if np.linalg.norm(n) < 1e-10: continue
            tris.append((g, P, np.array([uv[i].uv for i in t.loops]) if uv else None, np.array([(vc.data[i] if vc.domain == 'CORNER' else vc.data[me.loops[i].vertex_index]).color[:3] for i in t.loops]) if vc else None, me.materials[t.material_index] if me.materials else None))
allp = np.concatenate([t[1] for t in tris]); lo, hi = allp.min(0), allp.max(0); move = np.array([-(lo[0]+hi[0])/2, -(lo[1]+hi[1])/2, -lo[2]])
# ---------- one image: a tile for each triangle, all with the same number of pixels for each meter
T = []
for i, (g, P, *_ ) in enumerate(tris):
    l = [np.linalg.norm(P[(e+1) % 3]-P[e]) for e in range(3)]; e = int(np.argmax(l)); u = (P[(e+1) % 3]-P[e])/l[e]; c = P[(e+2) % 3]-P[e]; x = c @ u; T.append((np.linalg.norm(c-u*x), i, e, l[e], x))
T.sort(key=lambda s: -s[0]); PAD = 4
def pack(den):
    x = y = row = 0; out = []
    for h, i, e, w, cx in T:
        W, H = math.ceil(w*den)+2*PAD+1, math.ceil(h*den)+2*PAD+1
        if W > SIZE: return None
        if x+W > SIZE: x = 0; y += row; row = 0
        out.append((i, e, x, y, w, h, cx, W, H)); x += W; row = max(row, H)
    return out if y+row <= SIZE else None
den, hiD = 1, 8000
while hiD/den > 1.01:
    m = math.sqrt(den*hiD); den, hiD = (m, hiD) if pack(m) else (den, m)
tex = np.zeros((SIZE, SIZE, 3), 'f4'); UV = {}
for i, e, x, y, w, h, cx, W, H in pack(den):
    g, P, uv, vc, mat = tris[i]; yy, xx = np.mgrid[:H, :W]; px, py = (xx-PAD+.5)/den, (yy-PAD+.5)/den
    b2 = np.clip(py/max(h, 1e-9), 0, 1); b1 = np.clip((px - b2*cx)/w, 0, 1-b2); b0 = 1-b1-b2; B = np.stack([b0, b1, b2], -1); ix = [e, (e+1) % 3, (e+2) % 3]
    im, f = image(mat); col = np.ones((H, W, 3))*f
    if im is not None and uv is not None:
        q = B @ uv[ix]; h_, w_ = im.shape[:2]; n = 3; off = (np.arange(n)+.5)/n-.5; gx = (q[:, 1:2]-q[:, :1]) if W > 1 else 0; s = 0      # nine samples for each pixel
        dx = np.gradient(q, axis=1); dy = np.gradient(q, axis=0)
        for a_ in off:
            for b_ in off: r = (q + dx*a_ + dy*b_) % 1; s = s + im[np.minimum((r[..., 1]*h_).astype(int), h_-1), np.minimum((r[..., 0]*w_).astype(int), w_-1)]
        col = col*s/n**2
    if vc is not None: col = col*(B @ vc[ix])
    tex[y:y+H, x:x+W] = col; q = np.zeros((3, 2)); q[e] = x+PAD, y+PAD; q[ix[1]] = x+PAD+w*den, y+PAD; q[ix[2]] = x+PAD+cx*den, y+PAD+h*den; UV[i] = q/SIZE
tex = np.clip(tex*a.light, 0, .8 if a.light > 1 else 1)
tmp = tempfile.mkdtemp(); Image.fromarray((srgb(tex)*255).round().astype('u1')).save(tmp+'/paint.png')
name = os.path.splitext(os.path.basename(a.out))[0]; scene = C.scene
for o in list(D.objects): D.objects.remove(o)
m = D.materials.new('painted'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .95; b.inputs['Metallic'].default_value = 0; b.inputs['Specular IOR Level'].default_value = .1
n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = D.images.load(tmp+'/paint.png'); n.image.pack(); m.node_tree.links.new(n.outputs[0], b.inputs['Base Color'])
for g in by:
    I = [i for i, t in enumerate(tris) if t[0] == g]; me = D.meshes.new(g or name); me.from_pydata([tuple(p+move) for i in I for p in tris[i][1]], [], [(3*k, 3*k+1, 3*k+2) for k in range(len(I))])
    uv = me.uv_layers.new(name='paint').data
    for k, i in enumerate(I):
        for j in range(3): uv[3*k+j].uv = (UV[i][j][0], 1-UV[i][j][1])
    me.materials.append(m); o = D.objects.new(g or name, me); scene.collection.objects.link(o)
bpy.ops.export_scene.gltf(filepath=a.out, export_image_format='JPEG', export_image_quality=92)
s = hi-lo; print(f'{name}: {before[0]} -> {len(tris)} triangles, {before[1]} -> {len(by)} parts, {s[0]:.2f} x {s[1]:.2f} x {s[2]:.2f} m, {den:.0f} pixels for each meter, {os.path.getsize(a.src)//1024} -> {os.path.getsize(a.out)//1024} KB')
