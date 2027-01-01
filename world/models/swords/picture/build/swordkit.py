# Tools for the painted swords: shapes from the pixels of a picture, and paint with one tone for each facet.
# Each script makes one sword: python3 argorsev.py <out folder> (needs pip install bpy numpy scipy pillow).
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector, noise
from PIL import Image
lin = lambda c: np.where(np.asarray(c) <= .04045, np.asarray(c)/12.92, ((np.asarray(c)+.055)/1.055)**2.4)
srgb = lambda c: np.where(c <= .0031308, c*12.92, 1.055*np.clip(c, 0, 1)**(1/2.4)-.055)
hexa = lambda h: lin(np.array([int(h[i:i+2], 16) for i in (1, 3, 5)])/255)
unit = lambda v: v/max(np.linalg.norm(v), 1e-12)
bpy.ops.wm.read_factory_settings(use_empty=True)
class Sword:
    'cx: middle of the sword, ground: its lowest row, ppm: pixels for each meter. A point is (x, depth, row) in pixels; the front has a negative depth. mirror: the back takes its tones from the mirrored picture, for a sword with two equal halves.'
    def __init__(s, picture, cx, ground, ppm, mirror=True): s.A = lin(np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), picture)).convert('RGB'))/255) if picture else None; s.cx, s.ground, s.ppm, s.mirror = cx, ground, ppm, mirror; s.parts = []; s.lines = []
    def P(s, p): return np.array([p[0]-s.cx, p[1], s.ground-p[2]], float)/s.ppm
    def solid(s, name, mat, V, F, closed=True):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(s.P(v)) for v in V], [], F); me.validate()
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        if closed: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); s.parts.append([name, mat, o]); return o
    def rings(s, name, mat, R, loop=False, flow=True):
        'a tube through rings of points; a ring with one point is a tip'
        V, I = [], []
        for r in R: I.append(list(range(len(V), len(V)+len(r)))); V += [tuple(p) for p in r]
        F = []; n = max(map(len, R)); pairs = list(zip(I, I[1:])) + ([(I[-1], I[0])] if loop else [])
        for k, (a, b) in enumerate(pairs):
            for i in range(n):
                j = (i+1) % n
                if len(a) == 1: F.append((a[0], b[i], b[j]))
                elif len(b) == 1: F.append((a[i], b[0], a[j]))
                elif (i+k) % 2: F += [(a[i], b[i], b[j]), (a[i], b[j], a[j])]
                else: F += [(a[i], b[i], a[j]), (b[i], b[j], a[j])]
        if not loop:
            for r in (I[0], I[-1]):
                if len(r) > 2: F.append(tuple(r))
        if flow:
            C = [s.P(np.mean(r, axis=0)) for r in R]; C += C[:1] if loop else []
            for a, b in zip(C, C[1:]):
                for t in np.linspace(0, 1, 6): s.lines.append((a+(b-a)*t, unit(b-a)))
        return s.solid(name, mat, V, F)
    def branch(s, name, mat, R, seed=0, ridge=(.3, .68), **k):
        'R: (outer x, outer row, inner x, inner row, half depth[, middle depth]) or (x, row[, depth]) for a tip'
        rng = np.random.default_rng(seed); out = []
        for r in R:
            if len(r) < 5: out.append([(r[0], r[2] if len(r) > 2 else 0, r[1])]); continue
            a, b = np.array([r[0], r[1]], float), np.array([r[2], r[3]], float); d = r[4]; c = r[5] if len(r) > 5 else 0
            u = [ridge[0]+rng.uniform(-.07, .07), ridge[1]+rng.uniform(-.07, .07)]; q = lambda t, y: (a[0]+(b-a)[0]*t, c+y, a[1]+(b-a)[1]*t)
            out.append([q(0, 0), q(u[0], -d), q(u[1], -d*.86), q(1, 0), q(u[1], d*.86), q(u[0], d)])
        return s.rings(name, mat, out, **k)
    def knot(s, name, mat, R, seed=0, jit=1.5):
        'R: (row, left, right, half depth[, corner]); eight corners for each ring, a little uneven'
        rng = np.random.default_rng(seed); out = []
        for q in R:
            r, l, t, d = q[:4]; k = q[4] if len(q) > 4 else .64; up = q[5] if len(q) > 5 else jit; c, h = (l+t)/2, (t-l)/2
            out.append([(c+h*x, d*y*rng.uniform(.95, 1.05), r+rng.uniform(-up, up)) for x, y in ((-1, 0), (-k, -k), (0, -1), (k, -k), (1, 0), (k, k), (0, 1), (-k, k))])
        return s.rings(name, mat, out)
    def blade(s, mat, edge, bevel, ridge, bevel2=None, edge2=None, cx=None, shift=lambda row: 0):
        '''edge: (x, row) from the tip to the base. bevel and ridge: (x, row, half depth); both start at the first point of the ridge.
        With cx, the x of edge and bevel are distances from the middle, and both sides are equal.'''
        if cx is not None: edge, edge2 = ([(cx+k*x, r) for x, r in edge] for k in (-1, 1)); bevel, bevel2 = ([(cx+k*x, r, d) for x, r, d in bevel] for k in (-1, 1)); ridge = [(cx+x, r, d) for x, r, d in ridge]
        V, F, ids = [], [], {}; s.front = []
        def zipper(A, B, shift=lambda row: 0):
            i = j = 0; T = []
            while i < len(A)-1 or j < len(B)-1:
                if j == len(B)-1 or (i < len(A)-1 and A[i+1][2] <= B[j+1][2]+shift(B[j+1][2])): T.append((A[i], A[i+1], B[j])); i += 1
                else: T.append((A[i], B[j+1], B[j])); j += 1
            return T
        def pid(p):
            p = tuple(round(float(v), 3) for v in p)
            if p not in ids: ids[p] = len(V); V.append(p)
            return ids[p]
        base = []
        for sy in (-1, 1):
            q = lambda L: [(p[0], sy*(p[2] if len(p) > 2 else 0), p[1]) for p in L]; E, B, R, B2, E2 = map(q, (edge, [ridge[0]]+bevel, ridge, [ridge[0]]+bevel2, edge2))
            inner = zipper(R, B, shift)+zipper(R, B2, shift); T = inner+zipper(E, B)+zipper(E2, B2)
            if sy < 0: s.front = inner
            for t in T:
                f = [pid(p) for p in t]
                if len(set(f)) == 3: F.append(tuple(f))
            row = [E[-1], B[-1], R[-1], B2[-1], E2[-1]]; base = base + (row if sy < 0 else row[-2:0:-1])
        F.append(tuple(pid(p) for p in base)); return s.solid('Blade', mat, V, F)
    def skin(s, x, r):
        'depth of the front face of the blade'
        for t in s.front:
            a, b, c = (np.array(p, float) for p in t); M = np.array([[b[0]-a[0], c[0]-a[0]], [b[2]-a[2], c[2]-a[2]]])
            if abs(np.linalg.det(M)) < 1e-6: continue
            u, v = np.linalg.solve(M, (x-a[0], r-a[2]))
            if u >= -.001 and v >= -.001 and u+v <= 1.001: return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1])
        return -4
    def vein(s, mat, pts, high=.8, back=True, name='Vein', on=None):
        'pts: (x, row, half width); a raised line on the blade, or on the part `on`'
        skin = (lambda x, r: s.depth(on, x, r)) if on else s.skin
        for sy in (1, -1)[:1+back]:
            R = []
            for x, r, w in pts: y = min(skin(x-w, r), skin(x+w, r), skin(x, r)); R.append([(x-w, sy*(skin(x-w, r)+1), r), (x, sy*(y-w*high), r), (x+w, sy*(skin(x+w, r)+1), r)])
            s.rings(name, mat, R, flow=False)
    def turned(s, name, mat, cx, R, n=8, turn=22.5, cy=0, flow=False):
        'a round part: R is (row, half width, half depth)'
        return s.rings(name, mat, [[(cx+w*math.cos(math.radians(turn+k*360/n)), cy+d*math.sin(math.radians(turn+k*360/n)), r) for k in range(n)] for r, w, d in R], flow=flow)
    def plate(s, name, mat, R, flow=False):
        'a part built from back to front: R is (depth, [(x, row), ...])'
        return s.rings(name, mat, [[(x, d, r) for x, r in P] for d, P in R], flow=flow)
    def gem(s, mat, cx, row, rings, n=10, turn=18, point=1, sides=(1, -1), name='Stone', wide=1):
        'rings: (radius, depth) from the setting to the flat top; point: how much the middle of the top stands out'
        for sy in sides:
            s.rings(name, mat, [[(cx+wide*q*math.sin(math.radians(turn+k*360/n)), -sy*d, row-q*math.cos(math.radians(turn+k*360/n))) for k in range(n)] for q, d in rings]+[[(cx, -sy*(rings[-1][1]+point), row)]], flow=False)
    def seat(s, cx, row, k=1):
        'the eight corners of the main stone, from the top to the left; k: size'
        return [(cx+k*x, row+k*y) for x, y in ((0, -57), (-26, -32), (-40, 0), (-26, 32), (0, 57), (26, 32), (40, 0), (26, -32))]
    def stone(s, mat, cx, row, k, rim):
        'the main stone: the same diamond cut on every sword, on both sides. rim: depth of its edge'
        for sy in (1, -1):
            at = lambda q, d: [(x, -sy*d, r) for x, r in s.seat(cx, row, k*q)]; M = at(1, rim)
            for i in (1, 3, 5, 7): M[i] = (cx+(M[i][0]-cx)*.84, -sy*(rim+7*k), row+(M[i][2]-row)*.91)
            V = at(1.06, rim-13)+M+[(cx+k*x, -sy*(rim+d*k), row+k*r) for x, d, r in ((1, 20, -22), (-17, 23, 1), (0, 21, 22), (18, 23, 1))]+[(cx, -sy*(rim-17), row)]; F = []
            for i in range(8): j = (i+1) % 8; F += [(i, j, 8+j, 8+i), (i, j, 20)]
            F += [(8, 9, 16), (9, 17, 16), (9, 10, 17), (10, 11, 17), (11, 18, 17), (11, 12, 18), (12, 13, 18), (13, 19, 18), (13, 14, 19), (14, 15, 19), (15, 16, 19), (15, 8, 16), (16, 17, 18, 19)]
            s.solid('Stone', mat, V, F)
    def frame(s, mat, hole, outer, high, mid=.42, out=12, back=8, lift=4):
        'a raised frame round a stone, on both sides; high: depth of the edge at each corner. Returns the two parts'
        W = []
        for sy in (1, -1):
            R = []
            for (a, b), (c, d), h in zip(hole, outer, high): R.append([(a, -sy*(h-3), b), (a+(c-a)*mid, -sy*(h+lift-2), b+(d-b)*mid), (c, -sy*(h-out), d), (c-(c-a)*.1, -sy*back, d-(d-b)*.1), (a, -sy*back, b)])
            W.append(s.rings('Frame', mat, R, loop=True))
        return W
    def both(s, name, mat, R, cx, seed=0, **k):
        'a branch and its mirror image on the other side of cx'
        m = [(2*cx-r[0], r[1], 2*cx-r[2], *r[3:]) if len(r) > 4 else (2*cx-r[0], *r[1:]) for r in R]
        return [s.branch(name, mat, R, seed, **k), s.branch(name, mat, m, seed, **k)]
    def drop(s, mat, cx, rows, n=6, cy=0, name='Gem'):
        'a stone with a point at each end: rows is (row, half width), the ends have 0'
        return s.rings(name, mat, [[(cx, cy, r)] if w == 0 else [(cx+w*math.cos(math.radians(k*360/n+15)), cy+w*math.sin(math.radians(k*360/n+15)), r) for k in range(n)] for r, w in rows], flow=False)
    def depth(s, part, x, r, sy=1, default=0):
        'depth of the surface of a part at a pixel, seen from the front (sy=1) or the back'
        from mathutils.bvhtree import BVHTree
        if s.__dict__.get('tree', (None,))[0] is not part: bm = bmesh.new(); bm.from_mesh(part.data); s.tree = part, BVHTree.FromBMesh(bm); bm.free()
        h = s.tree[1].ray_cast(Vector(s.P((x, -sy*200, r))), Vector((0, sy, 0)))[0]; return h.y*s.ppm if h else -sy*default
    def wire(s, name, mat, pts, w=2, flow=False):
        'a thin line on the sword: pts is (x, row, depth)'
        R = []
        for i, p in enumerate(pts):
            a, b = pts[max(i-1, 0)], pts[min(i+1, len(pts)-1)]; d = unit(np.array([b[0]-a[0], b[1]-a[1]], float)); k = w*(.35 if i in (0, len(pts)-1) else 1); R.append([(p[0]-d[1]*k, p[2], p[1]+d[0]*k), (p[0], p[2]-k, p[1]), (p[0]+d[1]*k, p[2], p[1]-d[0]*k), (p[0], p[2]+k, p[1])])
        return s.rings(name, mat, R, flow=flow)
    def leaf(s, name, mat, base, tip, w, cy=0, lift=3, curl=0):
        'base and tip are (x, row); lift: height of the middle line; curl: depth of the tip'
        b, t = np.array(base, float), np.array(tip, float); d = unit(t-b); q = np.array([-d[1], d[0]]); R = [[(b[0], cy, b[1])]]
        for f, k in ((.3, .9), (.5, 1), (.75, .62)): c = b+(t-b)*f; y = cy+curl*f*f; R.append([(*(c-q*w*k)[:1], y, (c-q*w*k)[1]), (c[0], y-lift, c[1]), ((c+q*w*k)[0], y, (c+q*w*k)[1]), (c[0], y+lift*.6, c[1])])
        return s.rings(name, mat, R+[[(t[0], cy+curl, t[1])]], flow=False)
    def ball(s, name, mat, x, row, r, cy=0, n=8):
        return s.rings(name, mat, [[(x, cy, row-r)]]+[[(x+r*math.sin(a)*math.cos(math.radians(k*360/n+o)), cy+r*math.sin(a)*math.sin(math.radians(k*360/n+o)), row-r*math.cos(a)) for k in range(n)] for a, o in ((math.pi*.25, 0), (math.pi*.5, 0), (math.pi*.75, 0))]+[[(x, cy, row+r)]], flow=False)
    def straps(s, name, mat, cx, r0, r1, w, d, pitch, wide, thick=2, starts=1, phase=0, up=1, n=8, turn=22.5):
        'bands wound round a grip of half width w and half depth d'
        k = math.cos(math.pi/n)
        for j in range(starts):
            R = []; m = int((r1-r0)/pitch*n)
            for i in range(m+1):
                a = math.radians(-up*(i*360/n)+turn+phase+j*360/starts); r = r0+i*pitch/n; f = lambda q, z: (cx+(w+q)*math.cos(a), (d+q)*math.sin(a), r+z); R.append([f(-2, -wide/2), f(thick, -wide*.36), f(thick, wide*.36), f(-2, wide/2)])
            s.rings(name, mat, R, flow=False)
    def union(s, name, mat, parts):
        'joins solid parts to one clean skin, without hidden faces'
        keep = [p for p in s.parts if p[2] not in parts]; a = parts[0]; bpy.context.view_layer.objects.active = a
        def volume(me): bm = bmesh.new(); bm.from_mesh(me); v = bm.calc_volume(signed=True); bm.free(); return v
        for k, b in enumerate(parts[1:]):
            old = a.data.copy(); va, vb = volume(old), volume(b.data); done = False
            for solver, own in (('EXACT', False), ('EXACT', True), ('MANIFOLD', False), ('FLOAT', False)):
                m = a.modifiers.new('u', 'BOOLEAN'); m.operation = 'UNION'; m.solver = solver; m.object = b
                if solver == 'EXACT': m.use_self = own
                bpy.context.view_layer.update()
                try: bpy.ops.object.modifier_apply(modifier='u')
                except RuntimeError: a.modifiers.clear(); continue   # this solver does not take these shapes
                v = volume(a.data)
                if max(va, vb)+min(va, vb)*.02 <= v <= (va+vb)*1.01: done = True; break
                a.data = old.copy()
            if not done: print('part', k+1, 'of', name, 'stays loose, volumes', va, vb); keep.append([name, mat, b]); continue
            bpy.data.objects.remove(b)
        bm = bmesh.new(); bm.from_mesh(a.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0012); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.0008)
        bmesh.ops.triangulate(bm, faces=bm.faces); print(name, 'open edges', sum(not e.is_manifold for e in bm.edges), 'faces', len(bm.faces)); bm.to_mesh(a.data); bm.free(); s.parts = keep + [[name, mat, a]]; return a
    def paint(s, out, name, MAT, size=2048, den=1500, seed=3):
        'MAT[mat] = dict(color, pic: how much of the tone comes from the picture, line: strength of light edges, grain, patina)'
        rng = np.random.default_rng(seed); T = []
        for nm, mat, o in s.parts:
            me = o.data; me.calc_loop_triangles()
            for t in me.loop_triangles:
                q = np.array([me.vertices[i].co for i in t.vertices]); n = np.cross(q[1]-q[0], q[2]-q[0])
                if np.linalg.norm(n) > 1e-9: T.append((nm, mat, q, unit(n)))
        print('triangles', len(T)); E = {}
        for i, t in enumerate(T):
            for e in range(3): E.setdefault((t[0], *sorted(tuple(np.round(t[2][(e+j) % 3]*5000).astype(int)) for j in (0, 1))), []).append((i, e))
        # flat neighbors are one facet
        g = list(range(len(T)))
        def root(i):
            while g[i] != i: i = g[i]
            return i
        lit = np.zeros((len(T), 3)); deep = np.zeros((len(T), 3))
        for L in E.values():
            for i, e in L:
                for j, _ in L:
                    if j == i: continue
                    ang = math.degrees(math.acos(np.clip(T[i][3] @ T[j][3], -1, 1))); convex = T[i][3] @ (T[j][2].mean(0)-T[i][2].mean(0)) < 0
                    if ang < 1.5: g[root(i)] = root(j)
                    elif convex: lit[i, e] = np.clip((ang-6)/22, 0, 1)
                    else: deep[i, e] = np.clip((ang-12)/40, 0, 1)
        G = {}
        for i in range(len(T)): G.setdefault(root(i), []).append(i)
        tone = np.zeros((len(T), 3))
        for I in G.values():
            nm, mat, _, n = T[I[0]]; M = MAT[mat]; u = np.clip(.8 + .42*n[2] + .12*abs(n[1]) - M.get('side', .13)*n[0]*(1 if n[1] < .3 else -1) + rng.uniform(-.06, .06), .4, 1.5)
            if abs(n[1]) > .3 and M.get('pic'):
                a = np.array([np.linalg.norm(np.cross(T[i][2][1]-T[i][2][0], T[i][2][2]-T[i][2][0])) for i in I]); k = rng.choice(I, 80, p=a/a.sum()); W = rng.dirichlet([1.3]*3, 80); q = np.array([w @ T[i][2] for w, i in zip(W, k)])
                r, c = np.round(s.ground-q[:, 2]*s.ppm).astype(int), np.round(q[:, 0]*s.ppm*(1 if n[1] < 0 or not s.mirror else -1)+s.cx).astype(int); ok = np.array([M['own'](p) for p in s.A[r.clip(0, s.A.shape[0]-1), c.clip(0, s.A.shape[1]-1)]])
                if ok.mean() > .4: u = u**(1-M['pic'])*np.clip(np.median(s.A[r, c][ok], axis=0)/M['color'], .3, 2.2)**M['pic']
            tone[I] = u*(1 + rng.uniform(-1, 1)*M.get('jit', 0))*np.array(M.get('tint', (1, 1, 1)))
        boxes = []
        for i, t in enumerate(T):
            q = t[2]; l = [np.linalg.norm(q[(e+1) % 3]-q[e]) for e in range(3)]; e = int(np.argmax(l)); w = l[e]; x = (q[(e+2) % 3]-q[e]) @ (q[(e+1) % 3]-q[e])/w; h = np.linalg.norm(q[(e+2) % 3]-q[e]-(q[(e+1) % 3]-q[e])/w*x); boxes.append((h, i, e, w, x))
        boxes.sort(key=lambda b: -b[0])
        def pack(den):
            x = y = row = 0; L = []
            for h, i, e, w, cx in boxes:
                W_, H_ = math.ceil(w*den)+8, math.ceil(h*den)+8
                if x+W_ > size: x = 0; y += row; row = 0
                L.append((i, e, x, y, w, h, cx, W_, H_)); x += W_; row = max(row, H_)
            return L, y+row
        while pack(den)[1] > size: den -= 10
        print('pixels for each meter', den); tex = np.zeros((size, size, 3)); UV = {}
        field = lambda k: np.asarray(Image.fromarray(rng.normal(size=(k, k)).astype('f4')).resize((size, size), Image.BICUBIC)); g1, g2 = field(90), field(900)
        C = np.array([p for p, _ in s.lines]) if s.lines else None; L3 = rng.normal(size=(48, 48, 48)).astype('f4')
        from scipy.ndimage import map_coordinates
        N3 = lambda q: map_coordinates(L3, [q[..., k] % 48 for k in range(3)], order=1, mode='grid-wrap')
        for i, e, x, y, w, h, cx, W_, H_ in pack(den)[0]:
            nm, mat, t, n = T[i]; M = MAT[mat]; a, b, c = t[e], t[(e+1) % 3], t[(e+2) % 3]; ux = (b-a)/w; uy = (c-a-ux*cx)/h
            yy, xx = np.mgrid[y:y+H_, x:x+W_]; px, py = (xx-x-4+.5)/den, (yy-y-4+.5)/den; Q = a + px[..., None]*ux + py[..., None]*uy; base = M['color']*tone[i]
            f = 1 + .03*g1[yy, xx] + .025*g2[yy, xx]; d = [py, ((w-px)*h - py*(w-cx))/math.hypot(h, w-cx), (px*h - py*cx)/math.hypot(h, cx)]
            if M.get('grain'):
                tv = unit(np.array(M['dir'])) if 'dir' in M else s.lines[np.argmin(((C-t.mean(0))**2).sum(1))][1]; al = Q @ tv; f = f*(1 + M['grain']*N3((Q - al[..., None]*tv)*420 + al[..., None]*tv*28))
            col = base*f[..., None]
            if M.get('patina'):
                edge = np.max([deep[i, (e+j) % 3]*np.exp(-np.clip(d[j], 0, 1)*130) for j in range(3)], axis=0); z = N3(Q*[75, 75, 40]) + M.get('fine', .45)*N3(Q*260+7); m = np.clip((z + M.get('creep', 1.5)*edge - M['patina'](t.mean(0)*[1, 1, -1]*s.ppm + [s.cx, 0, s.ground], n))*M.get('soft', 6), 0, 1)[..., None]*.8
                col = col*(1-m) + m*M['patina color']*min(tone[i].mean(), 1.2)*f[..., None]
            for j in range(3):
                v = lit[i, (e+j) % 3]*M.get('line', 0)
                if v: m = (np.clip(1.6 - d[j]*den/1.2, 0, 1)*v)[..., None]; col = col*(1-m) + m*np.clip(col*1.75+.02, 0, .74)
                v = deep[i, (e+j) % 3]*M.get('dark', .25)
                if v: col = col*(1 - v*np.exp(-np.clip(d[j], 0, 1)*420))[..., None]
            tex[y:y+H_, x:x+W_] = col; uv = np.zeros((3, 2)); uv[e] = x+4, y+4; uv[(e+1) % 3] = x+4+w*den, y+4; uv[(e+2) % 3] = x+4+cx*den, y+4+h*den; UV[i] = uv/size
        Image.fromarray((srgb(np.clip(tex, 0, .8))*255).round().astype('u1')).save(f'{out}/{name}-paint.png')
        D = bpy.data
        for o in list(D.objects): D.objects.remove(o)
        m = D.materials.new('painted'); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .95; bs.inputs['Specular IOR Level'].default_value = .1
        tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = D.images.load(f'{out}/{name}-paint.png'); tn.image.pack(); m.node_tree.links.new(tn.outputs[0], bs.inputs['Base Color'])
        me = D.meshes.new(name); me.from_pydata([tuple(p) for t in T for p in t[2]], [], [(3*k, 3*k+1, 3*k+2) for k in range(len(T))]); uv = me.uv_layers.new(name='paint').data
        for i in range(len(T)):
            for j in range(3): uv[3*i+j].uv = UV[i][j][0], 1-UV[i][j][1]
        me.materials.append(m); bpy.context.scene.collection.objects.link(D.objects.new(name, me)); bpy.ops.wm.save_as_mainfile(filepath=f'{out}/{name}.blend', compress=True)
        bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb', export_image_format='JPEG', export_image_quality=92)
        os.remove(f'{out}/{name}-paint.png')
