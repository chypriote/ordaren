# Tools for the painted animals: lofts through the measures of Nico's picture, one tone for each facet,
# and the grain of a material sheet. Each script makes one animal:
# blender --background --python raspel.py -- <out folder>      Then run world/models/finish.py on the result.
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else HERE
lin = lambda c: np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
srgb = lambda c: np.where(c <= .0031308, c*12.92, 1.055*np.clip(c, 0, 1)**(1/2.4)-.055)
hexa = lambda h: lin(np.array([int(h[i:i+2], 16) for i in (1, 3, 5)])/255)
mix = lambda a, b, t: a+(b-a)*min(max(t, 0), 1)
def curve(pts, x): return float(np.interp(x, *zip(*pts)))
bpy.ops.wm.read_factory_settings(use_empty=True)

def grain(sheet, strength):
    'the light and dark of a material sheet, without its color'
    path = os.path.join(HERE, '../../../materials/creatures', sheet+'.jpg'); im = bpy.data.images.load(os.path.abspath(path))
    w, h = im.size; px = np.empty(w*h*4, 'f4'); im.pixels.foreach_get(px); L = lin(px.reshape(h, w, 4)[..., :3]) @ [.2126, .7152, .0722]
    g = np.clip(1+(L/L.mean()-1)*strength, .75, 1.25)
    out = bpy.data.images.new('grain-'+sheet, w, h, alpha=True); rgba = np.ones((h, w, 4), 'f4'); rgba[..., :3] = srgb(g*.8)[..., None]
    out.pixels.foreach_set(rgba.ravel()); out.pack(); return out

class Animal:
    'A point is (x, row, side) in pixels of the side view, which looks to the left; side is to the left of the animal.'
    def __init__(s, name, cx, ground, ppm, seed=1):
        s.name, s.cx, s.ground, s.ppm = name, cx, ground, ppm; s.rng = np.random.default_rng(seed); s.parts = []; s.mats = {}
    low = None
    def lower(s, hip, drop):
        'the body comes nearer to the ground: all above the row of the hips goes down, and the legs below it get shorter'
        s.low = hip, drop
    def down(s, row):
        if not s.low: return row
        hip, d = s.low; return row+d if row < hip else hip+d+(row-hip)*(s.ground-hip-d)/(s.ground-hip)
    def up(s, row):
        if not s.low: return row
        hip, d = s.low; return row-d if row < hip+d else hip+(row-hip-d)*(s.ground-hip)/(s.ground-hip-d)
    def P(s, x, row, side=0): return Vector(((s.cx-x)/s.ppm, side/s.ppm, (s.ground-s.down(row))/s.ppm))
    def material(s, sheet, strength, size):
        'size: meters for one sheet'
        if sheet not in s.mats:
            m = bpy.data.materials.new(sheet); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; b = N['Principled BSDF']
            t = N.new('ShaderNodeTexImage'); t.image = grain(sheet, strength); a = N.new('ShaderNodeVertexColor'); a.layer_name = 'tone'
            x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
            L.new(t.outputs[0], x.inputs[6]); L.new(a.outputs[0], x.inputs[7]); L.new(x.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .95
            s.mats[sheet] = m, size
        return s.mats[sheet]
    def solid(s, V, F, color, mat, jit=.04, name='part', closed=True):
        'color: a function of the middle of a facet (pixels: x, row, side) and its normal (forward, left, up), to a linear color'
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.validate()
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.triangulate(bm, faces=bm.faces)
        if closed: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        m, size = s.material(*mat); me.materials.append(m); col = me.color_attributes.new('tone', 'FLOAT_COLOR', 'CORNER'); uv = me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            c = p.center; n = p.normal; k = color(s.cx-c.x*s.ppm, s.up(s.ground-c.z*s.ppm), c.y*s.ppm, n)*(1+s.rng.uniform(-jit, jit))
            ax = int(np.argmax(np.abs(n))); u, w = [i for i in range(3) if i != ax]; off = s.rng.uniform(0, 1, 2)
            for li in p.loop_indices:
                v = me.vertices[me.loops[li].vertex_index].co; col.data[li].color = (*(k/.8), 1); uv.data[li].uv = (v[u]/size+off[0], v[w]/size+off[1])
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); s.parts.append(o); return o
    def loft(s, R, color, mat, n=10, wob=.035, jit=.04, turn=0, name='part', floor=None):
        'R: stations (x, row, half height across the way, half width[, side]). A ring turns with the way of the line through the stations.'
        V, F, I = [], [], []; last = None; C = [s.P(r[0], r[1], r[4] if len(r) > 4 else 0) for r in R]
        for k, r in enumerate(R):
            t = (C[min(k+1, len(R)-1)]-C[max(k-1, 0)]); t.y = 0; t.normalize(); side = Vector((0, 1, 0)); up = t.cross(side).normalized()
            if (last is None and (up.z < -.2 or (abs(up.z) <= .2 and up.x < 0))) or (last is not None and up.dot(last) < 0): up = -up   # the rings do not turn against each other
            last = up
            ring = []
            for i in range(n):
                a = 2*math.pi*(i+.5*(k % 2))/n+turn; q = 1+s.rng.uniform(-wob, wob)
                ring.append(len(V)); V.append(C[k]+up*(math.cos(a)*r[2]/s.ppm*q)+side*(math.sin(a)*r[3]/s.ppm*q))
            I.append(ring)
        for k, (a, b) in enumerate(zip(I, I[1:])):
            for i in range(n):
                j = (i+1) % n
                F += [(a[i], b[i], a[j]), (b[i], b[j], a[j])] if k % 2 == 0 else [(a[i], b[i], b[j]), (a[i], b[j], a[j])]
        F += [tuple(I[0]), tuple(I[-1])]
        if floor is not None:
            for v in V: v.z = max(v.z, (s.ground-s.down(floor))/s.ppm)
        return s.solid(V, F, color, mat, jit, name)
    def cone(s, base, tip, r, color, mat, n=4, name='cone'):
        'base, tip: points in meters; r in pixels'
        d = (tip-base).normalized(); u = d.orthogonal().normalized(); w = d.cross(u)
        V = [base+(u*math.cos(2*math.pi*i/n)+w*math.sin(2*math.pi*i/n))*r/s.ppm for i in range(n)]+[tip]
        return s.solid(V, [(i, (i+1) % n, n) for i in range(n)]+[tuple(range(n))], color, mat, name=name)
    def hit(s, part, x, row, side, way):
        'the place where a ray from the point meets the part'
        bm = bmesh.new(); bm.from_mesh(part.data); t = BVHTree.FromBMesh(bm); bm.free()
        h, n, *_ = t.ray_cast(s.P(x, row, side), Vector(way)); return h, n
    def eye(s, at, out, r, iris, lid, mat, shut=.35, tilt=0):
        '''an almond eye at a point in meters that looks out: an iris with a level slit and a heavy upper lid.
        r: half width in pixels; shut: how much of the eye the lid covers; tilt: the inner end of the lid goes down'''
        n = out.normalized(); u = Vector((0, 0, 1)).cross(n).normalized(); v = n.cross(u); k = r/s.ppm; inner = 1 if u.y*at.y < 0 else -1
        P = lambda a, b, c: at+u*a*k+v*b*k+n*c*k
        def pane(pts, high, color, name):
            V = [P(a, b, .06) for a, b in pts]+[P(0, sum(b for a, b in pts)/len(pts), high)]
            s.solid(V, [(i, (i+1) % len(pts), len(pts)) for i in range(len(pts))], lambda *a: color, mat, jit=.02, name=name, closed=False)
        pane([(-1.25, 0), (-.6, .82), (.6, .82), (1.25, 0), (.6, -.82), (-.6, -.82)], .1, hexa('#2b211a'), 'eye-rim')
        pane([(-1, 0), (-.5, .64), (.5, .64), (1, 0), (.5, -.64), (-.5, -.64)], .34, iris, 'eye')
        pane([(-.6, -.04), (0, .13), (.6, -.04), (0, -.2)], .44, hexa('#16100b'), 'eye-slit')
        y = .64-shut*1.28; a, b = y+tilt*inner, y-tilt*inner
        V = [P(-1.35, .05, .05), P(-.7, 1.05, .2), P(.7, 1.05, .2), P(1.35, .05, .05), P(.65, a*.5+b*.5, .62), P(-.65, a*.5+b*.5, .62)]
        V[4], V[5] = P(.65, b, .62), P(-.65, a, .62)
        s.solid(V, [(0, 1, 5), (1, 2, 5), (2, 4, 5), (2, 3, 4)], lambda *a: lid, mat, jit=.02, name='eye-lid', closed=False)
    def tube(s, R, color, mat, n=6, jit=.04, name='tube'):
        'a tube that may go any way: R is (x, row, side, radius)'
        C = [s.P(*r[:3]) for r in R]; V, F, I = [], [], []; u = None
        for k, r in enumerate(R):
            t = (C[min(k+1, len(R)-1)]-C[max(k-1, 0)]).normalized(); u = t.orthogonal() if u is None else u-t*u.dot(t); u.normalize(); w = t.cross(u)
            I.append(list(range(len(V), len(V)+n))); V += [C[k]+(u*math.cos(2*math.pi*i/n)+w*math.sin(2*math.pi*i/n))*r[3]/s.ppm for i in range(n)]
        for a, b in zip(I, I[1:]):
            for i in range(n): j = (i+1) % n; F += [(a[i], b[i], a[j]), (b[i], b[j], a[j])]
        return s.solid(V, F+[tuple(I[0]), tuple(I[-1])], color, mat, jit, name)
    def sheet(s, G, color, mat, thick=5, jit=.04, name='sheet'):
        'a thin skin through a grid of points (x, row, side): rows of the same length. thick: pixels'
        P = [[s.P(*p) for p in r] for r in G]; h, w = len(P), len(P[0]); N = []
        for i in range(h):
            for j in range(w):
                a = P[min(i+1, h-1)][j]-P[max(i-1, 0)][j]; b = P[i][min(j+1, w-1)]-P[i][max(j-1, 0)]; n = a.cross(b); N.append(n.normalized() if n.length > 1e-9 else Vector((1, 0, 0)))
        V = [P[i][j]+N[i*w+j]*q*thick/2/s.ppm for q in (1, -1) for i in range(h) for j in range(w)]; F = []
        for o in (0, h*w):
            for i in range(h-1):
                for j in range(w-1):
                    q = (o+i*w+j, o+(i+1)*w+j, o+(i+1)*w+j+1, o+i*w+j+1); F.append(q if o == 0 else q[::-1])
        edge = [(0, j) for j in range(w)]+[(i, w-1) for i in range(1, h)]+[(h-1, j) for j in range(w-2, -1, -1)]+[(i, 0) for i in range(h-2, 0, -1)]
        for (a, b), (c, d) in zip(edge, edge[1:]+edge[:1]): F.append((a*w+b, c*w+d, h*w+c*w+d, h*w+a*w+b))
        return s.solid(V, F, color, mat, jit, name, closed=False)
    def fuse(s, parts, voxel, faces, color, mat, jit=.03, name='skin'):
        'one skin around parts that cross each other, with fewer and larger facets. voxel: meters'
        bm = bmesh.new()
        for o in parts: bm.from_mesh(o.data)
        me = bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(o)
        for p in parts: s.parts.remove(p); bpy.data.objects.remove(p)
        r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel
        dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons)*2
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, faces/n); dg = bpy.context.evaluated_depsgraph_get()
        e = o.evaluated_get(dg).data; V = [v.co.copy() for v in e.vertices]; F = [tuple(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o)
        return s.solid(V, F, color, mat, jit, name)
    def save(s):
        os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, s.name+'.glb')
        bpy.ops.export_scene.gltf(filepath=path, export_image_format='JPEG', export_image_quality=92, export_yup=True)
        print('made', path, sum(len(o.data.polygons) for o in s.parts), 'triangles')
