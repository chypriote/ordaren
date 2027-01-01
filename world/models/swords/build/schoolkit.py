# Shapes that the swords of the five schools share. Measures are millimeters: x from the middle, y up from the middle of the stone, z to the front.
import json, math, os, sys
import numpy as np
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "picture", "build"))
from swordkit import Sword, hexa, unit
BLADES = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blades.json')))
def smooth(P, n=8):
    'a smooth line through (x, y[, 1]) points; 1 marks a sharp corner'
    out = []
    for i in range(len(P)-1):
        a, b = P[i], P[i+1]; A, B = (np.array(p[:2], float) for p in (a, b)); p = A if len(a) > 2 else np.array(P[max(i-1, 0)][:2], float); q = B if len(b) > 2 else np.array(P[min(i+2, len(P)-1)][:2], float)
        c1, c2 = A+(B-p)/6, B-(q-A)/6; out += [(1-t)**3*A+3*(1-t)**2*t*c1+3*(1-t)*t*t*c2+t**3*B for t in np.arange(n)/n]
    return out+[np.array(P[-1][:2], float)]
def curve(P, m):
    'm points at even steps on a smooth line through 3D points'
    P = [np.array(p, float) for p in P]; Q = [2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; L = []
    for a, b, c, d in zip(Q, Q[1:], Q[2:], Q[3:]): L += [.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) for t in np.arange(12)/12]
    L = np.array(L+[P[-1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; return np.array([[np.interp(u, s, L[:, k]) for k in range(3)] for u in np.linspace(0, s[-1], m)])
def thin(P, d):
    'drops the points of a line that are closer than d to the line between their neighbors'
    P = [np.array(p[:2], float) for p in P]
    if len(P) < 3: return P
    a, b = P[0], P[-1]; u = b-a; n = np.array([-u[1], u[0]])/max(np.hypot(*u), 1e-9); h = [abs((p-a) @ n) if np.hypot(*u) > 1 else np.hypot(*(p-a)) for p in P]; i = int(np.argmax(h))
    return [a, b] if h[i] < d else thin(P[:i+1], d)[:-1]+thin(P[i:], d)
class School(Sword):
    def __init__(s, low): super().__init__(None, 0, low, 1000); s.low = low
    def paint(s, out, name, MAT, **k):
        'puts the lowest point on the ground, then paints'
        z = min(v.co.z for _, _, o in s.parts for v in o.data.vertices)
        for _, _, o in s.parts:
            for v in o.data.vertices: v.co.z -= z
        s.lines = [(p-[0, 0, z], d) for p, d in s.lines]; super().paint(out, name, MAT, **k)
    def body(s, name, mat, R, loop=False, flow=False): return s.rings(name, mat, [[(p[0], -p[2], -p[1]) for p in r] for r in R], loop=loop, flow=flow)
    def tube(s, name, mat, P, w, n=6, k=0, flat=1, seed=0, jit=.07, loop=False, start=30, flow=True, turn=None):
        '''a faceted branch along (x, y, z) points. w(t): half width, 0 is a point. k: how much it bends to the front (+) or the back (-) away from the middle. flat: depth of the branch for each width.'''
        P = np.array(P, float); P[:, 2] += k*np.maximum(0, abs(P[:, 0])-start); rng = np.random.default_rng(seed); R = []; m = len(P); N = None; a0 = math.pi/n if turn is None else turn
        for i in range(m):
            T = P[(i+1) % m if loop else min(i+1, m-1)]-P[i-1 if loop or i else 0]; T /= np.linalg.norm(T)
            if N is None: N = np.cross(T, (0, 0, 1)); N = N if np.linalg.norm(N) > .2 else np.cross(T, (0, 1, 0))
            N = unit(N-T*(N @ T)); B = np.cross(T, N); r = w(i/(m if loop else m-1)) if callable(w) else w
            R.append([P[i]] if r < .8 and i in (0, m-1) else [P[i]+r*(1+rng.uniform(-jit, jit))*(math.cos(a)*N+math.sin(a)*flat*B) for a in a0+np.arange(n)*2*math.pi/n])
        return s.body(name, mat, R, loop=loop, flow=flow)
    def bar(s, name, mat, P, k=0, start=30):
        'a bar with a sharp ridge on each side: P is (x, y, half width, half depth)'
        R = []; u = lambda v: v/max(np.hypot(*v), 1e-9); loop = P[0][:2] == P[-1][:2]; P = P[:-1] if loop else P; m = len(P)
        for i, (x, y, w, d) in enumerate(P):
            p = np.array([x, y], float); a = np.array(P[i-1 if i or loop else 0][:2], float); b = np.array(P[(i+1) % m if loop else min(i+1, m-1)][:2], float); f, g = u(p-a), u(b-p); t = u(f+g); q = min(1.7, 1/max(.3, abs(t @ (f if i else g)))); nx, ny = -t[1]*q*w, t[0]*q*w
            R.append([(x, y, 0)] if w < 1 else [(x+nx, y+ny, 0), (x, y, d), (x-nx, y-ny, 0), (x, y, -d)])
        for r in R: r[:] = [(a, b, c+k*max(0, abs(a)-start)) for a, b, c in r]
        return s.body(name, mat, R, loop=loop)
    def slab(s, name, mat, P, depth, cut=7, rough=0, seed=0, face=None):
        'a flat block with the outline P, cut off at its edges. rough: how uneven its faces are'
        rng = np.random.default_rng(seed); P = [np.array(p[:2], float) for p in P]; n = len(P); area = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(P, P[1:]+P[:1])); I = []
        for i in range(n):
            e, f = unit(P[i]-P[i-1]), unit(P[(i+1) % n]-P[i]); nn = np.array([-e[1]-f[1], e[0]+f[0]])*np.sign(area); nn = unit(nn)/max(.4, abs(unit(nn) @ np.array([-e[1], e[0]]))); I.append(P[i]+nn*cut)
        j = lambda: rng.uniform(-rough, rough); return s.body(name, mat, [[(*p, z+j()) for p in L] for L, z in ((I, -depth), (P, -depth+cut), (P, depth-cut), (I, depth))])
    def steel(s, school, i, half=10, cut=13, mark=None, step=150, mid=None, gap=38, near_=14, deep=3.6, bend=1.5, rim=7, pull=0, blunt=False, short=15):
        'the blade of a school with its signs. half: half depth of the blade at the hilt'
        B = BLADES[school]['blades'][i]; tip = np.array(B['right'][-1][:2], float); low = B['mid'][0][1]-8
        M = mid or B['mid']; cx = lambda y: float(np.interp(y, [p[1] for p in M], [p[0] for p in M]))
        def line(P):
            'the corners of an edge, and points between them where it is long or bent'
            if len(P) > 25: return [np.array(p[:2], float) for p in P[:-1:2]]+[np.array(P[-1][:2], float)]
            full = smooth(P, 8); out = []
            for j in range(len(P)-1):
                d = np.hypot(P[j+1][0]-P[j][0], P[j+1][1]-P[j][1]); m = 8 if d < 45 or (len(P[j]) > 2 and len(P[j+1]) > 2) else 4 if d < step*1.5 else 2; out += full[8*j:8*j+8:m]
            return out+[full[-1]]
        R, L = line(B['right']), line(B['left']+[B['right'][-1]]); R[0][1] = L[0][1] = low; E = []
        def near(Q, y, k):
            X = [a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]) for a, b in zip(Q, Q[1:]) if min(a[1], b[1]) <= y <= max(a[1], b[1]) and a[1] != b[1]]; return k*min((k*x for x in X), default=0) if X else Q[-1][0]
        top = tip[1]; h = lambda y: half*(1-.4*y/top)*(.3+.7*min(1, max(0, top-y)/110)); ys = sorted({round(float(p[1])) for p in R+L if low+40 < p[1] < top-45}); rows = []
        for y in ys:
            if not rows or y-rows[-1] > gap: rows.append(y)
        rows = [low]+rows; end = top-40 if abs(R[-2][1]-top) > 60 else top-22
        if near(R, end, 1)-near(L, end, -1) > 90: rows.append(end-4)   # a blade with a flat end
        def bevel(Q, k):
            out = []
            for y in rows[::-1]:
                e = min(k*near(Q, y+d, k) for d in (-near_, 0, near_) if low <= y+d < top); w = abs(k*e-cx(y)); out.append((cx(y)+k*max(w*.42, w-cut), -y, h(y)*.74))
            return out
        ridge = [(cx(end), -end, h(end))]+[(cx(y), -y, h(y)) for y in np.linspace(end-70, low, 8)]; f = lambda Q: [(p[0], -p[1]) for p in Q[::-1]]
        s.BL = s.blade('steel', f(L), bevel(L, -1), ridge, bevel(R, 1), f(R)); s.edge = lambda y: (near(L, y, -1), near(R, y, 1))
        C = []
        for P, w in mark(B['marks']):
            P = smooth(P, 6) if len(P) > 2 else [np.array(p[:2], float) for p in P]; F = [a+(b-a)*t/c for a, b in zip(P, P[1:]) for c in [max(1, int(np.hypot(*(b-a))/3))] for t in range(c)]+[P[-1]]; run = []
            for q in F+[None]:
                if q is not None and low+14 < q[1] < end-12:
                    x = min(max(q[0], near(L, q[1], -1)+rim), near(R, q[1], 1)-rim)   # a sign that only just passes the edge bends back
                    if abs(x-q[0]) <= pull: run.append(np.array([x, q[1]])); continue
                if len(run)*3 > short:
                    K = thin(run, bend); z = sum(np.hypot(*(b-a)) for a, b in zip(K, K[1:])); D = []
                    for a, b in zip(K, K[1:]): c = max(1, math.ceil(np.hypot(*(b-a))/min(45, z/2.5))); D += [a+(b-a)*t/c for t in range(c)]
                    D.append(K[-1]); C.append([(p[0], -p[1], w*(1-.45*m/len(D))) for m, p in enumerate(D)])
                run = []
        s.engrave(C, deep, blunt)
    def engrave(s, C, deep, blunt):
        '''cuts the signs into both faces of the blade. C: lines of (x, row, half width). blunt: a line starts at its full width'''
        o = s.BL; old = o.data.copy(); import bpy, bmesh; from mathutils.bvhtree import BVHTree
        bm = bmesh.new(); bm.from_mesh(old); skin = BVHTree.FromBMesh(bm); bm.free(); missed = 0
        def volume(me): b = bmesh.new(); b.from_mesh(me); v = b.calc_volume(signed=True)*all(e.is_manifold for e in b.edges); b.free(); return v   # 0 when the skin has a hole
        for sy in (1, -1):
            for L in C:
                R = []
                for i, (x, r, w) in enumerate(L):
                    a, b = L[max(i-1, 0)], L[min(i+1, len(L)-1)]; d = unit(np.array([b[0]-a[0], b[1]-a[1]], float)); z = [abs(s.depth(o, x-k*d[1]*w, r+k*d[0]*w, sy, 0)) for k in (-1, 0, 1)]; m = max(z); q = min(deep, .42*z[1]); w *= min(1, z[1]/4.5)
                    if i == len(L)-1 or i == 0 and not blunt: R.append([(x, -sy*(z[1]+1.2), r)]); continue
                    k = w*(m+1.2-z[1]+q)/q; R.append([(x+d[1]*k, -sy*(m+1.2), r-d[0]*k), (x, -sy*(z[1]-q), r), (x-d[1]*k, -sy*(m+1.2), r+d[0]*k)])
                c = s.rings('Cut', 'vein', R, flow=False); s.parts.pop(); before = o.data.copy(); v0 = volume(before); vc = volume(c.data); done = False
                for solver, move in (('EXACT', 0), ('MANIFOLD', 0), ('EXACT', 7e-5), ('FLOAT', 0), ('EXACT', -11e-5)):
                    c.location = (move, 0, move*.7)
                    M = o.modifiers.new('c', 'BOOLEAN'); M.operation = 'DIFFERENCE'; M.solver = solver; M.object = c; bpy.context.view_layer.objects.active = o; bpy.context.view_layer.update()
                    try: bpy.ops.object.modifier_apply(modifier='c')
                    except RuntimeError: o.modifiers.clear(); continue
                    if v0-vc*1.02 < volume(o.data) < v0-vc*.05: done = True; break
                    o.data = before.copy()
                missed += not done; bpy.data.objects.remove(c)
        print('signs', 2*len(C), 'missed', missed); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0002); bmesh.ops.triangulate(bm, faces=bm.faces)
        cut = {f for f in bm.faces if skin.find_nearest(f.calc_center_median())[3] > .00025}; V = {True: [], False: []}
        for f in bm.faces: V[f in cut].append([tuple(v.co) for v in f.verts])
        bm.free(); s.parts = [p for p in s.parts if p[2] is not o]; bpy.data.objects.remove(o)
        for k, T in V.items(): me = bpy.data.meshes.new('Blade'); me.from_pydata([p for t in T for p in t], [], [(3*i, 3*i+1, 3*i+2) for i in range(len(T))]); q = bpy.data.objects.new('Blade', me); bpy.context.scene.collection.objects.link(q); s.parts.append(['Blade', 'vein' if k else 'steel', q])
    def grip(s, top, end, w, mat='leather', cord='cord', pitch=18, d=.86):
        'a grip from y=top down to y=end, a little thicker in the middle, with a cord'
        s.turned('Grip', mat, 0, [(-y, w*k, w*d*k) for y, k in zip(np.linspace(top, end, 7), (1, 1.05, 1.1, 1.12, 1.1, 1.05, 1))]); s.straps('Cord', cord, 0, -top+6, -end-6, w*1.03, w*1.03*d, pitch, 4, thick=2.6, up=-1)
    def heart(s, mat, frame, k=.74, rim=40, outer=(1.34, 1.27), high=(43, 41, 40, 41), out=10, back=14, lift=3):
        'the main stone on both sides. Returns the frame, to join to the hilt'
        q = s.seat(0, 0, k); W = s.frame(frame, q, [(outer[0]*x, outer[1]*y) for x, y in q], [h+rim-40 for h in high]*2, mid=.42, out=out, back=back, lift=lift); s.stone(mat, 0, 0, k*1.01, rim); return W
