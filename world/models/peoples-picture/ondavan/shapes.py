# The small tools that make the meshes. build.py runs this file and figure.py once for each person.
import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

sc = bpy.context.scene
random.seed(SPEC['seed'])

# Every number is a point of the picture, in its pixels.
# fx: across, in the front view. sx: depth, in the view that faces left. py: height.
S = 1.4 / 1012
def X(fx): return (fx - 356) * S
def Y(sx): return (sx - 785) * S
def Z(py): return (1175 - py) * S
def P(fx, sx, py): return Vector((X(fx), Y(sx), Z(py)))
def lin(c): return tuple(((v / 255) / 12.92 if v <= 10 else (((v / 255) + .055) / 1.055) ** 2.4) for v in c) + (1,)

def mat(name, rgb, rough=.8):
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name); m.use_nodes = True
        b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = lin(rgb); b.inputs['Roughness'].default_value = rough
    return m
def shades(name, rgb, v=.08, rough=.8):
    return [mat(f'{name} {i}', tuple(min(255, c * (1 + d * v)) for c in rgb), rough) for i, d in enumerate((-1, -.5, 0, .5, 1))]

SKIN_C = shades('skin', (116, 60, 30), .18, .5)
CREAM = shades('linen', (204, 172, 134), .05)
BARK = shades('bark', (74, 54, 42), .25)
HAIR = shades('hair', (46, 27, 18), .38, .55)
TAIL = shades('tail fur', (74, 44, 30), .2, .65)

def obj(name, verts, faces, mats, pick=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    for m in mats: me.materials.append(m)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.material_index = random.randrange(len(mats)); p.use_smooth = False
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    return o

def rings_mesh(rows, n, power=2.0, cap=True, twist=0):
    V, F = [], []
    for j, (c, w, d, (u, v)) in enumerate(rows):
        for i in range(n):
            a = (i + (j % 2) * twist) / n * 2 * math.pi
            s, co = math.sin(a), math.cos(a)
            s = math.copysign(abs(s) ** (2 / power), s); co = math.copysign(abs(co) ** (2 / power), co)
            V.append(c + u * (s * w) + v * (co * d))
    for j in range(len(rows) - 1):
        for i in range(n):
            a, b, c, e = j*n+i, j*n+(i+1)%n, (j+1)*n+(i+1)%n, (j+1)*n+i
            F += [(a, b, e), (b, c, e)]
    if cap:
        for j in (0, len(rows) - 1):
            m = len(V); V.append(sum((V[j*n+i] for i in range(n)), Vector()) / n)
            F += [(m, j*n+i, j*n+(i+1)%n) for i in range(n)]
    return V, F

XY = (Vector((1, 0, 0)), Vector((0, 1, 0)))
def frames(pts):
    rows = []
    for i, (p, w, d) in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)][0] - pts[max(i - 1, 0)][0]).normalized()
        u = Vector((1, 0, 0)); u = (u - t * u.dot(t))
        u = u.normalized() if u.length > .2 else Vector((0, 1, 0))
        rows.append((p, w * S, d * S, (u, t.cross(u).normalized())))
    return rows

PARTS = []
def body(rows, n=16, power=2.0):
    V, F = rings_mesh([(P((l + r) / 2, (f + b) / 2, py), (r - l) / 2 * S, (b - f) / 2 * S, XY) for py, l, r, f, b in rows], n, power)
    PARTS.append(obj('part', V, F, SKIN_C))
def tube(pts, n=8, mats=SKIN_C, name='part', into=PARTS):
    if mats is SKIN_C:
        pts = [(p, w * (1.45 if w < 8.5 else 1.2), d * (1.4 if d < 8.5 else 1.18)) for p, w, d in pts]
    V, F = rings_mesh(frames(pts), n)
    o = obj(name, V, F, mats)
    if into is not None: into.append(o)
    return o

def mask(name, cx, V, T, mats):
    made = []
    for side in (-1, 1):
        verts = {k: P(cx + side * v[0], v[2], v[1]) for k, v in V.items()}
        keys = list(verts)
        faces, tone = [], []
        for spec in T:
            *ks, shade = spec.split()
            faces.append(tuple(keys.index(k) for k in (ks if side > 0 else ks[::-1])))
            tone.append(int(shade))
        edges = {}
        for f, t in zip(faces, tone):
            for a_, b_ in zip(f, f[1:] + f[:1]):
                edges.setdefault(frozenset((a_, b_)), []).append((a_, b_, t))
        co, sunk = [verts[k] for k in keys], {}
        def sink(i):
            if V[keys[i]][0] == 0: return i
            if i not in sunk:
                loc, nr, _, _ = tree.find_nearest(co[i])
                sunk[i] = len(co); co.append(loc - nr * 3 * S)
            return sunk[i]
        for e in list(edges.values()):
            if len(e) == 1:
                a_, b_, t = e[0]
                if V[keys[a_]][0] == 0 and V[keys[b_]][0] == 0: continue
                quad = [b_, a_, sink(a_), sink(b_)]
                quad = [q for i_, q in enumerate(quad) if q not in quad[:i_]]
                faces.append(tuple(quad)); tone.append(2)
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(c_) for c_ in co], [], faces)
        for m_ in mats: me.materials.append(m_)
        for p, t in zip(me.polygons, tone): p.material_index = t; p.use_smooth = False
        o_ = bpy.data.objects.new(name, me); sc.collection.objects.link(o_)
        made.append((co, faces))
    return made

