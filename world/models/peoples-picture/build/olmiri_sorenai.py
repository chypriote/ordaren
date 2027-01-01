# The Olmiri and the Sorenai in the style of Nico's pictures (../picture/), with the tools of people.py: each facet of the model is a facet of the paint.
# python3 olmiri_sorenai.py <out folder> olmiri|sorenai     needs: pip install bpy numpy pillow
# Places are in pixels of the picture: across from the middle (+ is the left of the person), depth (- is the front), row.
import sys, math, os
import numpy as np
import people as B
from people import A, strip, tube, oval, surface, add, mid, lock, orient, bpy, Vector, delaunay_2d_cdt, Image
WHO = sys.argv[2] if len(sys.argv) > 2 else 'olmiri'; SC = {'olmiri': 1.395/1020, 'sorenai': 1.898/1016}[WHO]; FLOOR = 1178
P = lambda x, d, r: A(x*SC, d*SC, (FLOOR-r)*SC)
rg = np.random.default_rng(7)
def ring(row, w, f, b, n=12, c=None, x=0, turn=0, p=.9, tilt=(0, 0)): c = (f+b)/2 if c is None else c; return oval(P(x, c, row), w*SC, (c-f)*SC, (b-c)*SC, n, turn, p, tilt)
def shapes(pre): return surface([t for n, _, T in B.parts if n.startswith(pre) for t in T])
def hit(S, x, r, side=-1, off=0, near=False):
    'the place on a surface, seen from the front (-1), the back (1)'
    q = P(x, 0, r); h = S.ray_cast(Vector((q[0], side*2, q[2])), Vector((0, -side, 0)))
    if h[0] is None and near: return hit(S, x*.97, r, side, off, True)
    return None if h[0] is None else np.array(h[0])+A(0, side*off*SC, 0)
def path(name, mat, pts, rad, n=6, flat=1, close=True, mirror=False):
    'a tube along points, with a radius for each'
    R = []; u = None
    for i, p in enumerate(pts):
        t = pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]; t = t/np.linalg.norm(t); u = np.cross(t, A(.1, 1, .05)) if u is None else u-t*(u@t); u = u/np.linalg.norm(u); w = np.cross(t, u); r = rad[i]*SC; R.append([p+u*math.cos(a)*r+w*math.sin(a)*r*flat for a in np.linspace(0, 2*math.pi, n+1)[:-1]+(i % 2)*.0])
    tube(name, mat, R, top=close, bottom=close, mirror=mirror); return R
def plate(name, mat, pts, c, th, out):
    'a flat piece: its edge, a raised middle, and its thickness'
    o = A(*out)/np.linalg.norm(out); n = len(pts); back = [p-o*th*SC for p in pts]; T = [[pts[i], pts[(i+1) % n], c] for i in range(n)]; m = mid(pts)-o*.5; add(name, mat, [t if np.cross(t[1]-t[0], t[2]-t[0])@o > 0 else t[::-1] for t in T]); add(name+' side', mat+' low', strip(pts, back, True), out=mid(back))
def scales(name, pts, w, h, lift, mat='scale'):
    'diamond scales that lie one over the other: (place, normal, up)'
    for p, n, up in pts:
        n = n/np.linalg.norm(n); up = up-n*(up@n); up = up/np.linalg.norm(up); s = np.cross(up, n); k = rg.uniform(.93, 1.07); t, l, r, b = p+up*h*SC+n*.3*SC, p-s*w*k*SC+n*lift*.6*SC, p+s*w*k*SC+n*lift*.6*SC, p-up*h*k*SC+n*lift*SC
        add(name, mat, [x if np.cross(x[1]-x[0], x[2]-x[0])@n > 0 else x[::-1] for x in ([t, l, b], [t, b, r])]); add(name+' side', mat+' low', strip([l, b, r], [q-n*lift*1.1*SC for q in (l, b, r)]), out=p-n*.1)
def face(FV, RIM, LINES, ZONE):
    K = list(FV); q = K.index; CD = delaunay_2d_cdt([Vector((FV[k][0], FV[k][1])) for k in K], [(q(u), q(v)) for l in LINES for u, v in zip(l.split(), l.split()[1:])]+[(q(u), q(v)) for u, v in zip(RIM, RIM[1:]+RIM[:1])], [], 1, .001); assert len(CD[0]) == len(K), 'lines of the face cross'
    inside = lambda c, L: sum((L[i][1] > c[1]) != (L[i-1][1] > c[1]) and c[0] < (L[i-1][0]-L[i][0])*(c[1]-L[i][1])/(L[i-1][1]-L[i][1])+L[i][0] for i in range(len(L))) % 2 == 1; G = {}; FP = {k: P(v[0], v[2], v[1]) for k, v in FV.items()}
    for f in CD[2]:
        o = [K[CD[3][v][0]] for v in f]; c = np.mean([FV[k][:2] for k in o], 0); T = [FP[k] for k in o]; n = np.cross(T[1]-T[0], T[2]-T[0]); n = n/np.linalg.norm(n); n = -n if n[1] > 0 else n
        z = next(((nm, m) for nm, m, L in ZONE if inside(c, [FV[k] for k in L.split()])), None) or ('Face %d' % int(np.clip(round(1.4+2.6*(-.75*n[1]+.65*n[2]-.25*n[0]-.35)), 0, 4)), 'skin'); G.setdefault(z, []).append(T)
    for (nm, m), T in G.items(): add(nm, m, T, True, out=P(0, 0, 255))
    return FP
def leaf(name, mat, at, a0, a1, r0, pts, off, n=4, tip=None, ks=(0, .5, 1)):
    'a piece of the skirt between two angles: its lower edge is a line of (part of the width, row)'
    top = [at(a0+(a1-a0)*i/n, r0, off) for i in range(n+1)]; us = sorted({i/n for i in range(n+1)} | {u for u, _ in pts}); T = []; rows = lambda u: np.interp(u, [p[0] for p in pts], [p[1] for p in pts]); L = [[at(a0+(a1-a0)*u, r0+(rows(u)-r0)*k, off+2*k+3.2*k*(i % 2)) for i, u in enumerate(us)] for k in ks]
    for a, b in zip(L, L[1:]): T += strip(a, b)
    if tip:
        a, b = L[1], L[2]; T = T[:len(T)//2]
        for i in range(len(us)-1): q = [[a[i], b[i], a[i+1]], [a[i+1], b[i], b[i+1]]] if i < tip else [[a[i], b[i+1], a[i+1]], [a[i], b[i], b[i+1]]]; T.append(q[0]); T += [] if i in (tip-1, tip) else [q[1]]; (add(name, 'red', [q[1]], out=P(0, -15, 660)) if i in (tip-1, tip) else None)
    c = P(0, -15, 660); T = [t if np.cross(t[1]-t[0], t[2]-t[0])@((mid(t)-c)*[1, 1, 0]) > 0 else t[::-1] for t in T]; add(name, mat, T); E = L[2]; I = [p+(c-p)*[.06, .06, 0] for p in E]; add(name+' edge', mat+' low', strip(E, I), out=P(0, -15, 500))
    for s in (0, -1): e = [l[s] for l in L]; add(name+' edge', mat+' low', strip(e, [p+(c-p)*[.05, .05, 0] for p in e]), out=mid([l[len(us)//2] for l in L]))
    add(name+' in', mat+' low', [[p+(c-p)*[.02, .02, 0] for p in t][::-1] for t in T])
def hand(x, d, r, k, claw, turn=42):
    'the left hand hangs down, its back turned to the front'
    c, t = math.cos(math.radians(turn)), math.sin(math.radians(turn)); H = lambda u, v, w: P(x+(u*c+v*t)*k, d+(v*c-u*t)*k, r+w*k)
    tube('Hand', 'skin', [[H(u+uo*math.cos(a), v+vo*math.sin(a), w) for a in np.linspace(0, 2*math.pi, 8)[:-1]] for w, u, v, uo, vo in ((0, 0, 0, 10, 12), (24, 2, -2, 11, 18), (52, 3, -3, 9, 20))], bottom=True, mirror=True)
    for i, (dd, l) in enumerate(((-17, 76), (-6, 86), (5, 80), (14, 66))):
        q = [H(3, dd, 44), H(6, dd*1.15-3, 44+l*.34), H(2, dd*1.15-5, 44+l*.66), H(-7, dd*1.1-6, 44+l)]; path('Finger', 'skin', q, [6.4*k, 6.2*k, 5.4*k, 3.2*k], 5, close=not claw, mirror=True)
        if claw: path('Claw', 'claw', [q[2]*.25+q[3]*.75, q[3], q[3]+(q[3]-q[2])*.45], [5.2, 4, .4], 4, close=False, mirror=True)
    q = [H(-2, -16, 16), H(-7, -25, 38), H(-9, -26, 62), H(-10, -24, 80)]; path('Thumb', 'skin', q, [7.5*k, 7*k, 6*k, 3.4*k], 5, close=not claw, mirror=True)
    if claw: path('Claw', 'claw', [q[2]*.25+q[3]*.75, q[3], q[3]+(q[3]-q[2])*.7], [5.6, 4.2, .4], 4, close=False, mirror=True)
def foot(x, k, claw, toes):
    'the left foot, turned a little to the outside'
    def F(u, d, r): a = math.radians(13); return P(x+u*k*math.cos(a)-(d-18)*math.sin(a)*.9, d*1.0, r)
    Q = [[F(u*w, d, FLOOR-h*v) for u, v in ((-1, 0), (1, 0), (1.02, .45), (.55, .95), (0, 1.05), (-.55, .95), (-1.02, .45))] for d, w, h in ((49, 13, 26), (36, 18, 48), (12, 19, 70), (-14, 20, 50), (-38, 25, 33), (-58, 28, 21))]; tube('Foot', 'skin', Q, top=True, bottom=True, mirror=True)
    for b, e, l, r in toes:
        q = [F(b, -48, FLOOR-12), F((b+e)/2, -72, FLOOR-15), F(e, -l+10, FLOOR-9), F(e*1.03, -l, FLOOR-4.5)]; path('Toe', 'skin', q, [r*1.1, r, r*.9, r*.55], 5 if claw else 6, flat=.9, close=not claw, mirror=True)
        if claw: path('Claw', 'claw', [q[2]*.5+q[3]*.5, q[3]+A(0, 0, .002), q[3]+(q[3]-q[2])*1.1*[1, 1, .55]], [r*.95, r*.7, .5], 4, close=False, mirror=True)
def olmiri():
    FV = dict(c0=(0, 205, -86), c1=(0, 221, -97), c2=(0, 236, -101), c3=(0, 252, -100), c4=(0, 270, -107), c5=(0, 287, -115), c6=(0, 295, -105), c7=(0, 299.5, -104), c10=(0, 323, -98.5), c11=(0, 333, -100), c12=(0, 343, -93), cu=(9, 322.5, -96.5),
              f1=(24, 205, -80), f2=(28, 222, -91), f3=(48, 214, -62), t1=(57, 238, -49), k3=(57, 264, -47), l0=(16, 259, -89), l1=(23, 248, -91), l2=(34, 245, -90), l3=(45, 247.2, -82.5), l4=(53.5, 257, -66), e0=(19.5, 259.5, -86.5), e1=(25.5, 251.6, -89), e2=(34, 249.4, -88.5), e3=(43, 251.2, -82), e4=(50, 257.8, -70), e5=(43.5, 263.2, -79), e6=(34, 264.8, -84), e7=(25.5, 263.4, -86.5), ec=(35, 257.8, -86.5),
              u1=(20, 270, -89), u2=(34, 272.5, -85), u3=(48, 269, -71), k1=(19, 280, -92), k2=(42, 282, -76), h=(32, 298, -77.5), nl=(18, 297, -93.5), j1=(44, 302, -45), j2=(30, 327, -63), j3=(18, 342, -81), ch=(12, 335, -94), n1=(4, 253, -97.5), n2=(4, 269, -104.5), n3=(4.6, 286, -112), n4=(10, 262, -93), n5=(9.2, 277, -99), n6=(11.2, 288, -98.5), n7=(8.8, 294.5, -97), n8=(3.4, 295, -103), n9=(4.3, 291.3, -107.5), n10=(7.4, 293, -99.5),
              ma=(0, 304.5, -105), mb=(4.5, 303.4, -105), mc=(12, 306.5, -100), m=(18.5, 311, -92.5), md=(0, 307.5, -107), me=(6.5, 307, -105.5), mf=(0, 310.7, -103.5), mg=(7.5, 310.3, -102), mh=(0, 311.7, -103), mi=(7.5, 311.3, -101.5), ml=(0, 315, -106.3), mn=(8, 314.4, -104), mp=(0, 319.3, -101.5), mq=(9, 318, -99.5),
              g0=(12, 238, -99), g1=(21, 232, -98), g2=(33, 228.5, -93), g3=(44, 230.5, -82), g4=(55, 239.5, -62), d3=(44, 236.5, -82), d2=(33, 236, -93.5), d1=(22, 239.3, -98), d0=(13.5, 243.5, -98.5))
    FP = face(FV, 'c0 c1 c2 c3 c4 c5 c6 c7 ma md mf mh ml mp c10 c11 c12 j3 j2 j1 k3 t1 f3 f1'.split(), [l for l in B.LINES if not l.startswith('c1 b1')]+['g0 g1 g2 g3 g4 d3 d2 d1 d0 g0'],
              (('Brow', 'hair', 'g0 g1 g2 g3 g4 d3 d2 d1 d0'), ('Eye', 'white', 'e0 e1 e2 e3 e4 e5 e6 e7'), ('Lid', 'lid', 'l0 l1 l2 l3 l4 e4 e3 e2 e1 e0'), ('Lip', 'lip', 'ma mb mc m mg mf md'), ('Mouth', 'mouth', 'mf mg m mi mh'), ('Lip low', 'lip light', 'mh mi m mq mp ml'), ('Nostril', 'skin low', 'n9 n10 n7 n8')))
    S = shapes(('Face', 'Eye', 'Lid', 'Lip', 'Brow')); LU, LD = [[FV[k] for k in z.split()] for z in ('e0 e1 e2 e3 e4', 'e0 e7 e6 e5 e4')]; lid = lambda L, x: np.interp(x, [p[0] for p in L], [p[1] for p in L]); ci = lambda k: [(34.3+k*math.cos(t), 257.2-k*math.sin(t)) for t in np.linspace(0, 2*math.pi, 11)[:-1]]
    for nm, mt, k, o in (('Iris', 'iris', 7.8, .5), ('Pupil', 'black', 3.8, 1)): q = [hit(S, x, min(max(y, lid(LU, x)+.1), lid(LD, x)-.1), -1, o) for x, y in ci(k)]; c = hit(S, 34.3, 257.2, -1, o+.2); add(nm, mt, [[q[i], q[(i+1) % 10], c] for i in range(10)], True, out=c*[1, 0, 1]+A(0, .1, 0))
    add('Lash', 'black', strip([hit(S, x, y-.9*w, -1, .5) for (x, y, _), w in zip(LU, (.3, 1, 1.2, 1.2, .5))], [hit(S, x, y+.6*w, -1, .7) for (x, y, _), w in zip(LU, (.3, 1, 1.2, 1.2, .5))]), True, out=P(0, 0, 257))
    SIDE = [FP[k] for k in 'c0 f1 f3 t1 k3 j1 j2 j3 c12'.split()]; B1 = [P(*q) for q in ((0, -50, 196), (28, -46, 198), (54, -26, 210), (60, -20, 238), (60, -18, 265), (54, -16, 300), (36, -26, 323), (19, -50, 336), (0, -55, 338))]; B2 = [P(x, d, r) for x, d, r in ((0, 20, 196), (26, 20, 200), (46, 20, 212), (52, 20, 238), (50, 12, 265), (42, 10, 296), (28, 10, 312), (14, 0, 318), (0, -4, 320))]
    add('Head', 'skin', strip(SIDE, B1)+strip(B1, B2)+[[B2[i], B2[i+1], P(0, 26, 285)] for i in range(3, 8)], True, out=P(0, -10, 262))
    # ears: large, they stand away from the head
    er = lambda k, x0: [P(x0+13*math.cos(t)*k+5*math.sin(t), -4+17*k*math.cos(t), 261-(25*math.sin(t))*k) for t in np.linspace(0, 2*math.pi, 11)[:-1]]; e0, e1, e2 = er(1, 72), er(.72, 72.5), er(.35, 64); add('Ear', 'skin', strip(e0, e1, True), True, out=P(40, -40, 261)); add('Ear in', 'skin low', strip(e1, e2, True)+[[e2[i], e2[(i+1) % 10], P(60, -8, 262)] for i in range(10)], True, out=P(40, 60, 261)); add('Ear back', 'skin', strip(e0, [P(56, -4+9*math.cos(t), 263-15*math.sin(t)) for t in np.linspace(0, 2*math.pi, 11)[:-1]], True), True, out=P(85, -20, 261))
    # hair: short curls, a volume with facets and a row of curls over the forehead
    def jag(R, k): return [p+(p-mid(R))*rg.uniform(-k, k)*[1, 1, .3] for p in R]
    H = [jag(ring(r, w, f, b, 13, turn=j*.24), .05) for j, (r, w, f, b) in enumerate(((157, 9, -28, -4), (163, 28, -52, 20), (174, 48, -74, 42), (190, 61, -88, 57), (208, 64, -89, 64)))]; tube('Hair', 'hair', H, top=True, bottom=True)
    g = lambda a, r, w, b: P(math.sin(a)*w, -16-math.cos(a)*(b+16), r); an = np.linspace(math.pi*.56, math.pi*1.44, 12); HR = [[g(a, r+rg.uniform(-3, 3)*(0 < j < 5), w*rg.uniform(.96, 1.04), b*rg.uniform(.95, 1.05)) for a in an] for j, (r, w, b) in enumerate(((194, 64, 62), (212, 69, 67), (232, 68, 67), (254, 62, 61), (276, 52, 46), (296, 38, 34), (309, 27, 25), (324, 15, 17)))]; add('Hair', 'hair', sum([strip(a, b) for a, b in zip(HR, HR[1:])], []), out=P(0, -16, 240))
    add('Hair side', 'hair', strip([r[0] for r in HR], [r[0]*[.8, 1, 1]+A(0, -.004, 0) for r in HR])+strip([r[-1] for r in HR], [r[-1]*[.8, 1, 1]+A(0, -.004, 0) for r in HR]), out=P(0, 60, 240))
    HS = shapes(('Hair',)); c = P(0, -16, 236); HD = shapes(('Head', 'Face', 'Brow'))
    def side(d, r, o, s): z = P(0, d, r); h = HD.ray_cast(Vector((s, z[1], z[2])), Vector((-s, 0, 0))); return np.array(h[0])+A(s*o*SC, 0, 0)
    for s in (1, -1):       # the hair before the ear
        a, b = [[side(d, r, 6, s) for d, r in L] for L in (((-62, 207), (-50, 207), (-38, 207), (-26, 207), (-12, 207), (2, 207)), ((-60, 217), (-50, 224), (-38, 233), (-27, 250), (-13, 243), (2, 240)))]; add('Hair', 'hair', strip(a, b), out=P(0, -30, 225)); add('Hair side', 'hair', strip(b, [p-A(s*7*SC, 0, 0) for p in b]), out=P(0, -10, 200))
    def curl(a, r, s, f=None):
        d = A(math.sin(a), -math.cos(a), 0); q = P(0, -16, r); h = HS.ray_cast(Vector(q+d*.5), Vector(-d)); p = np.array(h[0]) if h[0] is not None and f is None else f; o = p-c; o = o/np.linalg.norm(o); u = np.cross(o, A(.2, .1, 1)); u = u/np.linalg.norm(u); w = np.cross(o, u); t0 = rg.uniform(0, 6); R = [p-o*2*SC+(u*math.cos(t)+w*math.sin(t))*s*SC*rg.uniform(.85, 1.15) for t in np.linspace(0, 2*math.pi, 6)[:-1]+t0]; k = p+o*s*.42*SC+(u*rg.uniform(-.3, .3)+w*rg.uniform(-.3, .3))*s*SC; add('Curl', 'hair', [[R[i], R[(i+1) % 5], k] for i in range(5)], out=p-o*.03)
    for r, n, s in ((165, 4, 17), (179, 8, 17), (197, 12, 16)):
        for i in range(n): curl(i*2*math.pi/n+rg.uniform(-.15, .15), r, s*rg.uniform(.85, 1.15))
    for r, n in ((215, 7), (236, 7), (258, 6), (282, 4)):
        for i in range(n): curl(math.pi*(.60+.80*(i+.5)/n)+rg.uniform(-.1, .1), r, 16*rg.uniform(.85, 1.15))
    for x, d, r in ((0, -88, 202), (14, -87, 202), (-14, -87, 202), (28, -80, 202), (-28, -80, 202), (42, -68, 207), (-42, -68, 207)): curl(0, r, 14*rg.uniform(.8, 1.15), P(x, d+2, r-1+rg.uniform(-5, 5)))
    # body
    T_ = ((366, 34, -42, 20), (379, 74, -50, 36), (396, 93, -57, 45), (425, 89, -65, 48), (470, 79, -70, 46), (520, 73, -74, 42), (565, 71, -77, 38), (600, 73, -79, 38), (650, 82, -80, 46)); R = [ring(r, w, f, b, 16, c=-12, p=.85) for r, w, f, b in T_]; tube('Body', 'skin', R); BS = shapes(('Body',))
    tube('Neck', 'skin', [ring(298, 24, -38, 16, 10), ring(322, 25, -46, 12, 10), ring(345, 26, -44, 14, 10), ring(366, 37, -44, 21, 10), ring(378, 62, -46, 32, 10)])
    wf = lambda r: [np.interp(r, [t[0] for t in T_], [t[k] for t in T_]) for k in (1, 2, 3)]
    def bod(a, r, off=0): w, f, b = wf(r); s, k = math.sin(a), math.cos(a); q = lambda v: math.copysign(abs(v)**.85, v); return P(q(s)*(w+off), -12-q(k)*((-12-f) if k > 0 else b+12)-q(k)*off, r)
    an = np.linspace(0, 2*math.pi, 21)[:-1]; top = lambda a: np.interp(abs(math.sin(a/2)), (0, .5, .8, 1), (490, 515, 543, 596))+3*math.sin(a*5)
    tube('Tunic', 'cloth', [[bod(a, top(a)+(606-top(a))*k, o+(i % 2)*o2) for i, a in enumerate(an)] for k, o, o2 in ((0, 3, 0), (.45, 5, 1.5), (.8, 9, 2.5), (1, 6, 0))], toplip=.05)
    for k, (r0, r1, o) in enumerate(((600, 618, 9), (614, 634, 11))): tube('Sash', 'sash', [[bod(a, r+2.5*math.sin(a*2+k*2), o+e) for a in an] for r, e in ((r0, -4), (r0+4, 1), (r1-4, 1.5), (r1, -4))])
    def sk(a, r, off): t = (r-628)/130; w, f, b = 84+27*t, -84-5*t, 50+17*t; s, k = math.sin(a), math.cos(a); q = lambda v: math.copysign(abs(v)**.88, v); return P(q(s)*(w+off), -15-q(k)*((-15-f) if k > 0 else b+15)-q(k)*off, r)
    D = math.radians
    for a0, a1, pts, o in ((-70, 25, ((0, 745), (.3, 790), (.62, 846), (.82, 800), (1, 770)), 7), (5, 80, ((0, 800), (.18, 846), (.42, 765), (.62, 800), (1, 735)), 3), (55, 128, ((0, 742), (.35, 808), (.6, 765), (1, 750)), 6), (105, 178, ((0, 760), (.3, 790), (.75, 850), (1, 815)), 3), (150, 235, ((0, 770), (.45, 822), (.75, 785), (1, 740)), 6.5), (212, 275, ((0, 760), (.4, 795), (.7, 745), (1, 790)), 2.5), (250, 300, ((0, 730), (.5, 765), (.8, 800), (1, 750)), 6)): leaf('Skirt', 'cloth', sk, D(a0), D(a1), 626, pts, o)
    # bark on the chest: two rows of plates
    C = lambda X, Y: (230+X/3.077-354, 370+Y/3.077)
    for row, off, L in ((1, 5, (((135, 290), (160, 255), (252, 290), (252, 492), (165, 425)), ((240, 290), (335, 320), (342, 552), (285, 490)), ((325, 325), (400, 360), (396, 528), (352, 564), (328, 535)), ((392, 360), (470, 340), (462, 500), (398, 532)), ((450, 340), (560, 270), (622, 318), (612, 445), (500, 517), (456, 490)))),
                        (0, 13, (((150, 215), (190, 140), (243, 108), (246, 292), (175, 276)), ((226, 108), (266, 70), (322, 100), (302, 322), (240, 300)), ((318, 100), (392, 157), (380, 374), (300, 322)), ((386, 155), (440, 166), (502, 205), (440, 366), (378, 374)), ((480, 198), (560, 213), (574, 276), (500, 382), (440, 352))))):
        for L_ in L:
            q = [(min(max(x, -66), 66), y) for x, y in (C(*p) for p in L_)]; lo, hi = min(p[1] for p in q), max(p[1] for p in q); p3 = [hit(BS, x, r, -1, off+10*(r-lo)/(hi-lo)+rg.uniform(-1.5, 1.5), True) for x, r in q]; m = np.mean(q, 0); plate('Bark', ('bark', 'bark b')[int(rg.integers(2))], p3, hit(BS, m[0]+rg.uniform(-3, 3), m[1], -1, off+10), 12, (m[0]*.006, -1, .05))
    # arms, hands and bark on the forearms
    limb = lambda rows, n=8: [ring(r, w, d-f, d+f, n, x=x, tilt=(t, 0)) for x, d, r, w, f, t in rows]
    tube('Arm', 'skin', limb(((84, -6, 388, 16, 22, -.5), (97, -5, 402, 22, 28, -.5), (104, -3, 438, 22, 26, -.25), (113, 0, 500, 15.5, 19, -.15), (122, 4, 556, 17, 21, -.15), (137, 2, 604, 18, 21, -.1), (150, -6, 660, 14, 17, 0), (162, -13, 716, 11, 13.5, 0))), top=True, mirror=True); hand(163, -14, 704, 1.12, False)
    BR = limb(((131, 3, 578, 28, 29, .6), (141, 0, 625, 24, 26, .2), (149, -5, 676, 20, 22, 0), (155, -10, 720, 16.5, 18, -.2)), 7); BR[0] = [p+A(0, 0, 10*SC*(i % 2)) for i, p in enumerate(BR[0])]; BR[-1] = [p-A(0, 0, 7*SC*(i % 2)) for i, p in enumerate(BR[-1])]; tube('Bracer', 'bark', BR, lip=.2, toplip=.15, mirror=True)
    for d0, d1, r0, r1, o in ((-22, -2, 572, 690, 5), (-4, 17, 556, 655, 7), (-20, 4, 640, 728, 8), (0, 16, 625, 716, 5)):
        xo = lambda r, d: np.interp(r, (560, 580, 625, 676, 720), (150, 153, 165, 169, 171))-abs(d+2)*.16+o; q = [P(xo(r, d), d, r) for d, r in ((d0, r0+14), ((d0+d1)/2, r0), (d1, r0+10), (d1-1, r1-16), ((d0+d1)/2+2, r1), (d0+1, r1-10))]
        for s in (1, -1): plate('Bracer plate', 'bark', [p*[s, 1, 1] for p in q], (mid(q)+P(4, 0, FLOOR))*[s, 1, 1], 8, (s, 0, .05))
    # legs, feet and tail
    tube('Leg', 'skin', limb(((44, -14, 690, 38, 46, 0), (52, -13, 790, 35, 42, 0), (62, -3, 880, 26, 33, 0), (66, 3, 922, 27, 34, 0), (70, 11, 962, 20, 27, 0), (71, 21, 1012, 22, 29, 0), (73, 21, 1060, 15, 21, 0), (73, 18, 1090, 14, 19, 0), (74, 18, 1134, 13, 17, 0))), mirror=True); foot(74, 1, False, ((-21, -29, 92, 7.2), (-7, -9, 112, 7), (7, 10, 114, 6.8), (20, 28, 103, 6.5)))
    TP = [P(*q) for q in ((0, 46, 585), (0, 61, 622), (0, 88, 660), (0, 118, 705), (1, 137, 765), (-3, 138, 835), (-20, 123, 905), (-58, 96, 960), (-115, 66, 1000), (-180, 30, 1018), (-240, -5, 1008), (-288, -35, 985))]; R_ = [10, 17, 20, 21, 21, 20, 18.5, 16.5, 14, 11, 7, .8]; tt = np.linspace(0, 11, 19); cr = lambda V, t: (lambda i, f: .5*(2*V[i]+(V[min(i+1, 11)]-V[max(i-1, 0)])*f+(2*V[max(i-1, 0)]-5*V[i]+4*V[min(i+1, 11)]-V[min(i+2, 11)])*f*f+(3*V[i]-V[max(i-1, 0)]-3*V[min(i+1, 11)]+V[min(i+2, 11)])*f**3))(int(min(t, 10.999)), t-int(min(t, 10.999))); path('Tail', 'fur', [cr(TP, t) for t in tt], [float(np.interp(t, range(12), R_)) for t in tt], 7)
    HB = shapes(('Body', 'Neck', 'Hair', 'Tunic', 'Sash')); sp = [hit(HB, .7, r+.3, 1, 1, True) for r in np.linspace(330, 622, 17)]
    add('Spine fur', 'fur', strip([p+A(-7.5*SC, -2*SC, 0) for p in sp], [p+A(0, 7*SC, 0) for p in sp])+strip([p+A(0, 7*SC, 0) for p in sp], [p+A(7.5*SC, -2*SC, 0) for p in sp]), out=P(0, -20, 450))
    for i, p in enumerate(sp[:-1]):
        for s in ((-1, 0, 1) if i > 2 else (0,)): q = p*.5+sp[i+1]*.5 if s else p; b = q+A(s*4*SC, 3*SC, 0); add('Spine fur', 'fur', [t for t in lock(b, b+A(s*9*SC, (5+4*(s == 0))*SC, -22*SC), A(.8, .3*s, 0) if s == 0 else A(.3, -.8*s, .2), A(s*.5, 1, .1), 3.6, 2.2)][4:] if False else [[b+A(-3*SC, 0, 4*SC), b+A(3*SC, 0, 4*SC), b+A(s*7*SC, (6+3*(s == 0))*SC, -19*SC)]], out=P(0, -30, 450))
# ---------- the Sorenai: facets in triangles, not in rows of squares, and more shape in each part
def lattice(name, mat, rings, top=False, bottom=False, lip=0, toplip=0, mirror=False):
    'rings that are turned half a step against each other: each facet is a triangle or a diamond'
    T = []; n = len(rings[0])
    for j, (a, b) in enumerate(zip(rings, rings[1:])):
        for i in range(n): k = (i+1) % n; T += [[a[i], b[i], a[k]], [a[k], b[i], b[k]]] if j % 2 == 0 else [[a[i], b[i], b[k]], [a[i], b[k], a[k]]]
    add(name, mat, list(orient(T, rings)), mirror)
    for R, on, l, up in ((rings[0], top, toplip, rings[1]), (rings[-1], bottom, lip, rings[-2])):
        c = mid(R)
        if on: add(name+' end', mat, [[R[i], R[(i+1) % n], c] for i in range(n)], mirror, out=mid(up))
        if l: add(name+' rim', mat+' low', strip(R, [c+(p-c)*(1-l) for p in R], True), mirror, out=mid(up))
def muscle(rows, n, bumps=(), jit=.05):
    'rings of a limb: (x, depth, row, half width, half depth, tilt); a bump: angle (0 front, 90 outside), row, width in degrees, height in rows, size'
    R = []
    for j, (x, d, r, w, f, t) in enumerate(rows):
        L = []
        for i in range(n):
            a = 2*math.pi*(i+.5*(j % 2))/n; k = 1+rg.uniform(-jit, jit)
            for a0, r0, wa, wr, h in bumps: da = (math.degrees(a)-a0+180) % 360-180; k += h*math.exp(-(da/wa)**2-((r-r0)/wr)**2)
            X, Y = math.sin(a)*w*k, -math.cos(a)*f*k; L.append(P(x+X, d+Y, r)+A(0, 0, X*t*SC))
        R.append(L)
    return R
def scale3(name, pts, w, h, lift, mat='scale'):
    'scales with a ridge; the lower tip stands off: (place, normal, up, size)'
    for p, n, up, z in pts:
        n = n/np.linalg.norm(n); up = up-n*(up@n); up = up/np.linalg.norm(up); s = np.cross(up, n); g = rg.uniform(-.09, .09); up, s = up+s*g, s-up*g; W, H, l_ = w*z*rg.uniform(.94, 1.06), h*z*rg.uniform(.94, 1.06), lift*z*rg.uniform(.85, 1.2)
        t, l, r, b, f, c = p+up*H*SC+n*.3*SC, p-s*W*SC+n*l_*.35*SC, p+s*W*SC+n*l_*.35*SC, p-up*H*SC+n*l_*SC, p-up*H*.86*SC-n*.6*SC, p+n*l_*.68*SC+up*H*.05*SC+s*rg.uniform(-.1, .1)*W*SC; l0, r0 = l-n*l_*.8*SC, r-n*l_*.8*SC
        add(name, mat, [x if np.cross(x[1]-x[0], x[2]-x[0])@n > 0 else x[::-1] for x in ([t, l, c], [l, b, c], [b, r, c], [r, t, c])]); add(name+' side', mat+' low', [[l, l0, b], [l0, f, b], [b, f, r0], [b, r0, r]] if w*z > 16 else [[l, f, b], [b, f, r]], out=p-n*.1)
def patch(S, place, rows, dx, dy, nose):
    'places for scales in a diamond; rows: how many in each row'
    o = []
    for i, m in enumerate(rows):
        for k in range(m):
            q, d = place((k-(m-1)/2)*dx, (i-(len(rows)-1)/2)*dy); h = S.ray_cast(Vector(q-d*.5), Vector(d))
            if h[0] is not None: o.append((np.array(h[0]), np.array(h[1])-d*nose, A(0, 0, 1), 1))
    return o
def panel(at, a0, a1, r0, hem, cols, off, red=None, mat='cloth', depth=1, vs=(0, .3, .68, 1)):
    'a piece of the skirt. hem: (part of the width, row); cols: folds from the belt to the hem (top, bottom, height)'
    u_, h_ = zip(*hem); L = []
    for j, v in enumerate(vs):
        row = []
        for i, (ut, ub, dp) in enumerate(cols):
            u = ut+(ub-ut)*v+(rg.uniform(-.02, .02) if 0 < i < len(cols)-1 and 0 < v < 1 else 0); row.append(at(a0+(a1-a0)*u, r0+(np.interp(u, u_, h_)-r0)*v, off+3*v+dp*1.5*depth*min(1, .25+v*1.6)+(rg.uniform(-1.3, 1.3) if v > 0 else 0)))
        L.append(row)
    c = P(0, -15, 660); T = []; X = []; face_ = lambda t: t if np.cross(t[1]-t[0], t[2]-t[0])@((mid(t)-c)*[1, 1, 0]) > 0 else t[::-1]
    for j, (a, b) in enumerate(zip(L, L[1:])):
        for i in range(len(cols)-1):
            low = j == len(L)-2; fl = (i+1 == red) if red is not None and low and i+1 in (red, red+1) else (i+j) % 2 == 0
            q = [[a[i+1], b[i], b[i+1]], [a[i], b[i], a[i+1]]] if fl else [[a[i], b[i], b[i+1]], [a[i], b[i+1], a[i+1]]]
            if red is not None and low and i+1 in (red, red+1): X.append(q[0]); T.append(q[1])
            else: T += q
    add('Skirt', mat, [face_(np.array(t)) for t in T])
    for t, m in zip(X, ('red light', 'red')): add('Skirt', m, [face_(np.array(t))])
    E = L[-1]; add('Skirt edge', mat+' low', strip(E, [p+(c-p)*[.05, .05, 0] for p in E]), out=P(0, -15, 500)); add('Skirt in', mat+' low', [face_(np.array(t)+(c-np.array(t))*[.02, .02, 0])[::-1] for t in T[-2*(len(cols)-1)+len(X):]+X])
    for s in (0, -1): e = [l[s] for l in L]; add('Skirt edge', mat+' low', strip(e, [p+(c-p)*[.045, .045, 0] for p in e]), out=mid([l[len(cols)//2] for l in L]))
def cord(name, pts, rad, spin=.6, close=True):
    'a twisted cord: a square that turns, with two tones'
    R = []; u = None; n = 4
    for i, p in enumerate(pts):
        t = pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]; t = t/np.linalg.norm(t); u = np.cross(t, A(.1, 1, .05)) if u is None else u-t*(u@t); u = u/np.linalg.norm(u); w = np.cross(t, u); r = rad[i]*SC; R.append([p+(u*math.cos(a+i*spin)+w*math.sin(a+i*spin))*r for a in np.linspace(0, 2*math.pi, n+1)[:-1]])
    for a, b in zip(R, R[1:]):
        for i in range(n): k = (i+1) % n; add(name, 'cord' if i % 2 else 'cord b', [[a[i], a[k], b[k]], [a[i], b[k], b[i]]], out=(mid(a)+mid(b))/2)
    if close: add(name, 'cord b', [[R[-1][0], R[-1][1], R[-1][2]], [R[-1][0], R[-1][2], R[-1][3]]], out=mid(R[-2]))
def finger(name, q, rad, claw, n=4):
    'joints that stand out, and a thick bent claw with a ridge; claw: (length, size)'
    path(name, 'skin', q, rad, n, close=False, mirror=True); d = (q[-1]-q[-2])/np.linalg.norm(q[-1]-q[-2]); l, s = claw; c = q[-1]-d*5*SC; bend = A(0, 0, -1)*.28*l*SC if abs(d[2]) < .8 else A(-.25, -.05, 0)*l*SC; path('Claw', 'claw', [c, c+d*l*.45*SC, c+d*l*SC+bend], [s, s*.9, .3], 3 if name == 'Toe' else 4, close=False, mirror=True)
def sorenai():
    FV = dict(c0=(0, 172, -66), c1=(0, 191, -83), c2=(0, 223, -99), c3=(0, 238, -101), c4=(0, 252, -108), c5=(0, 270, -111.5), c6=(0, 284, -107), c8=(0, 291, -104), c9=(0, 306, -98), c10=(0, 321, -92),
              f1=(24, 174, -58), a1=(23, 197, -78), f3=(47, 197, -57), b1=(18, 225, -98), b2=(38, 219, -86), t1=(52.5, 214, -60), r0=(8, 239.5, -102), r1=(24, 236.5, -99.5), r2=(42, 231, -83), r3=(51, 228.5, -66), s0=(11.5, 243.5, -94), s1=(27, 240, -88), s2=(43, 235, -75), s3=(50.5, 232.5, -63),
              e0=(16, 246.5, -91), e1=(24, 243.3, -89), e2=(35, 241.2, -82.5), e4=(46, 240.5, -71), e6=(36, 246.3, -82.5), e7=(25, 248, -89.5), u1=(13.5, 251, -101), u2=(27, 259, -94), u3=(43, 255, -78), k1=(10, 254, -105.5), k3=(54, 248, -60), n1=(13.5, 277, -103.5), h=(33, 277, -86), j1=(51, 276, -51), m=(20, 291, -97.5), j2=(41, 299, -52), j3=(23, 315, -75), ch=(15, 307, -94))
    FP = face(FV, 'c0 c1 c2 c3 c4 c5 c6 c8 c9 c10 j3 j2 j1 k3 t1 f3 f1'.split(), ['c1 a1 f3', 'c2 b1 b2 t1', 'c3 r0 r1 r2 r3 t1', 'r0 s0 s1 s2 s3 r3', 's0 e0', 'e0 e1 e2 e4 e6 e7 e0', 's3 e4', 'r0 u1 u2 u3 k3', 'e0 u1', 'e4 u3', 's3 k3', 'c4 k1 n1 m', 'c6 n1', 'u2 h m', 'u3 h j1', 'c8 m j2', 'c9 ch j3'],
              (('Eye', 'black', 'e0 e1 e2 e4 e6 e7'), ('Lid', 'lid', 'e0 e7 e6 e4 u3 u2 u1'), ('Lid', 'lid', 's3 e4 u3 k3'), ('Lid', 'lid', 'r0 s0 e0 u1'), ('Socket', 'skin low', 'r0 r1 r2 r3 s3 s2 s1 s0'), ('Socket', 'skin low', 's0 s1 s2 s3 e4 e2 e1 e0')))
    S = shapes(('Face', 'Eye', 'Socket', 'Lid')); add('Iris', 'iris', [[hit(S, *p, -1, .5) for p in ((29, 242.6), (36, 241.5), (32, 246))]], True, out=P(0, 0, 240))
    add('Nose slit', 'black', strip([hit(S, x, r, -1, 1.2) for x, r in ((5.2, 252.5), (4, 262), (4.6, 276))], [hit(S, x, r, -1, 1.2) for x, r in ((6, 252), (7.8, 262), (7.2, 276))]), True, out=P(0, 0, 262)); add('Mouth', 'black', strip([hit(S, x, 290.6, -1, .7) for x in (0, 10, 19)], [hit(S, x, r, -1, .7) for x, r in ((0, 293), (10, 293), (20, 291.6))]), True, out=P(0, 0, 292))
    # the skull and the neck are one skin, without an edge between them. Points: depth, row, half width; the face closes it in front
    HP = {k: (FV[k][2], FV[k][1], FV[k][0]) for k in 'c0 f1 f3 t1 k3 j1 j2'.split()}; HP.update(m2=(-38, 163.5, 0), m3=(-14, 160.5, 0), m5=(27, 171, 0), m6=(50, 194, 0), m7=(57, 216, 0), m8=(52.5, 240, 0), m10=(46, 274, 0), m11=(50, 303, 0), m12=(61, 338, 0),
n3=(-15, 166, 29), n4=(16, 171, 27), n6=(46, 197, 24), n7=(51, 220, 25), n8=(46, 243, 27), n10=(40, 277, 27), n2=(-37, 169.5, 26), n11=(47, 320, 33), o3=(-17, 187, 49), o5=(26, 193, 42), o6=(37, 223, 42), p2=(18, 227, 53), s3=(-2, 236, 57), q1=(4, 259, 54), q3=(28, 251, 44.5), v4=(-16, 289, 47), w2=(4, 290, 46.5), o10=(28, 292, 41),
              x1=(-16, 314, 45), x2=(4, 322, 50), x3=(28, 332, 50), y1=(-14, 338, 56), y2=(10, 342, 62), y3=(36, 340, 48))
    K = list(HP); ix = K.index; rim = 'c0 m2 m3 m5 m6 m7 m8 m10 m11 m12 y3 y2 y1 x1 v4 j2 j1 k3 t1 f3 f1'.split(); ln = ['f1 n2 n3 n4', 'f3 o3 o5 n6 m6', 't1 s3', 'k3 s3 v4', 's3 o3', 's3 p2 o6 n7 m7', 's3 q1 w2', 'q1 q3 n8 m8', 'p2 q1', 'v4 w2 o10 n10 m10']
    CD = delaunay_2d_cdt([Vector(HP[k][:2]) for k in K], [(ix(u), ix(v)) for l in ln+[' '.join(rim+rim[:1])] for u, v in zip(l.split(), l.split()[1:])], [], 1, .001); assert len(CD[0]) == len(K); HQ = {k: P(v[2], v[0], v[1]) for k, v in HP.items()}
    add('Head', 'skin head', [[HQ[K[CD[3][v][0]]] for v in f] for f in CD[2]], True, out=P(0, 0, 250)); HD = shapes(('Head', 'Face', 'Lid'))
    def side(d, r, off): q = P(0, d, r); h = HD.ray_cast(Vector((1, q[1], q[2])), Vector((-1, 0, 0))); return np.array(h[0])+A(off*SC, 0, 0)
    oc = lambda k, o, m=8: [side(-22+k*math.cos(t), 241-k*math.sin(t), o) for t in np.linspace(0, 2*math.pi, m+1)[:-1]]; a, b, c = oc(11, .2), oc(9.2, 2), oc(7.6, .8); add('Ear rim', 'skin', strip(a, b, True), True, out=P(20, -22, 241)); add('Ear rim', 'skin low', strip(b, c, True), True, out=P(20, -22, 241)); add('Ear hole', 'black', [[c[0], c[i], c[i+1]] for i in range(1, 7)], True, out=P(20, -22, 241))
    # scales of the cheek, from the second picture of Nico: large with free tips at the back, they fade into the facets of the front of the face
    rs = np.random.default_rng(3); fs = []; r = 246; i = 0
    while r < 312:
        a = -30+(7.2 if i % 2 else 0)
        while a < 46:
            h = HD.ray_cast(Vector(P(43, -68, r)+A(-.6, -.8, 0)*a*SC+A(.8, -.6, 0)*.3), Vector((-.8, .6, 0)))
            if h[0] is not None:
                x, d = h[0][0]/SC, h[0][1]/SC; t = min(max((-d-52)/30, 0), 1)
                if -96 < d < -43 and r > (250 if d > -57 else 262 if d > -84 else 266) and r < 288+(-52-d)*.62 and x > 21: fs.append((np.array(h[0]), np.array(h[1]), t, a))
            a += 14.4
        r += 9.2; i += 1
    for s in (1, -1):
        for p, n, t, a in fs:
            p, n = p*[s, 1, 1], n*[s, 1, 1]; z = (1.1-.18*t)*(1+.05*math.sin(a*3.1)); k = (3.4*(1-t)**1.2+.25)*SC; up = A(s*.10, .16, 1); up = up-n*(up@n); up = up/np.linalg.norm(up); q = np.cross(up, n)
            top, l, m, b, w = p+up*11*z*SC+n*.2*SC, p-q*7.9*z*SC+n*(.25*SC+k*.3), p+q*7.9*z*SC+n*(.25*SC+k*.3), p-up*11*z*SC+n*(.25*SC+k), p-up*9*z*SC-n*.6*SC
            add('Cheek scale', 'skin', [x if np.cross(x[1]-x[0], x[2]-x[0])@n > 0 else x[::-1] for x in ([top, l, b], [top, b, m])]); t < .7 and add('Cheek scale side', 'cheek low', [[l, w, b], [b, w, m]], out=p-n*.1)
    # neck: cords at the sides, the throat is red
    lattice('Neck', 'skin', muscle(((0, 2, 296, 38, 34, 0), (0, 2, 316, 41, 40, 0), (0, 2, 336, 53, 49, 0), (0, 4, 352, 84, 56, 0)), 12, ((62, 300, 16, 40, .07), (-62, 300, 16, 40, .07)), .02)); NK = shapes(('Neck', 'Head'))
    TH = [[P(*q) for q in L] for L in (((-46.5, -16, 289.5), (-40.5, -51, 299.5), (-22.5, -74, 315.5), (0, -91, 321.5), (22.5, -74, 315.5), (40.5, -51, 299.5), (46.5, -16, 289.5)), ((-42, -26, 314), (-25, -50, 324), (-12, -58, 330), (0, -66, 334), (12, -58, 330), (25, -50, 324), (42, -26, 314)), ((-29, -43, 334), (-19, -50, 341), (-9, -53, 347), (0, -60, 351), (9, -53, 347), (19, -50, 341), (29, -43, 334)))]; TH[0] = [p*[.97, .97, 1]+A(0, 0, 3*SC) for p in TH[0]]; add('Neck', 'skin', strip([HQ['v4'], HQ['x1'], HQ['y1'], P(70, -20, 370)], [TH[0][-1], TH[1][-1]*[.99, 1, 1]+A(0, -2*SC, 0), TH[2][-1]*[.99, 1, 1]+A(0, -2*SC, 0), P(4, -58, 376)]), True, out=P(0, 10, 325)); add('Throat', 'throat', strip(TH[0], TH[1])+strip(TH[1], TH[2])+[[TH[2][i], TH[2][i+1], P(0, -62, 374)] for i in range(6)], out=P(0, 10, 325))
    # body and back
    T_ = ((344, 48, -44, 46), (354, 86, -52, 58), (374, 108, -62, 68), (410, 106, -78, 71), (470, 95, -89, 65), (530, 86, -91, 56), (590, 86, -89, 53), (650, 95, -92, 60)); tube('Body', 'skin', [ring(r, w, f, b, 12, c=-14, p=.85) for r, w, f, b in T_]); BS = shapes(('Body', 'Neck'))
    def bod(a, r, off=0): w, f, b = [np.interp(r, [t[0] for t in T_], [t[k] for t in T_]) for k in (1, 2, 3)]; s, k = math.sin(a), math.cos(a); q = lambda v: math.copysign(abs(v)**.85, v); return P(q(s)*(w+off), -14-q(k)*((-14-f) if k > 0 else b+14)-q(k)*off, r)
    CX, CR = 47, 408; pts = []; r = 286; i = 0
    while r < 592:                   # small scales on the neck, large ones on the shoulders, smaller ones above the belt
        z = np.interp(r, (286, 330, 365, 430, 590), (.52, .62, 1.12, 1.12, .74)); wd = np.interp(r, (286, 325, 345, 375, 420, 590), (20, 30, 50, 88, 92, 80))
        for x in np.arange(-6, 7)*33*z+(16.5*z if i % 2 else 0):
            if abs(x) > wd or abs(x-CX)/68+abs(r-CR)/80 < .9: continue
            h = (NK if r < 345 else BS).ray_cast(Vector((x*SC, 2, (FLOOR-r)*SC)), Vector((0, -1, 0)))
            if h[0] is not None: pts.append((np.array(h[0])+A(0, 1.2*SC*(r < 345), 0), np.array(h[1])+A(0, .5+1.5*(r < 345), 0), A(0, 0, 1), z))
        r += 23*z; i += 1
    scale3('Scale', pts, 18, 25, 8)
    CN = A(.17, 1, .06); CN = CN/np.linalg.norm(CN); o_ = hit(BS, CX, CR, 1, 10); U = A(0, 0, 1)-CN*CN[2]; U = U/np.linalg.norm(U); V_ = np.cross(CN, U); on = lambda x, y, d=0: o_+V_*x*SC+U*y*SC+CN*(d-.0030*max(y, 0)**2-.0012*x*x)*SC; G = lambda u, v, d=0: on((u-v)*33.5, (u+v)*38, d)      # one large scale, a little bent
    add('Clan scale', 'scale', sum([strip([G(u, v) for v in (-1, 0, 1)], [G(w, v) for v in (-1, 0, 1)]) for u, w in ((-1, 0), (0, 1))], []), out=on(0, 0, -60)); ed = [(-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1)]; add('Clan side', 'scale low', strip([G(*e) for e in ed], [G(*e, -11) for e in ed], True), out=on(0, 0, -6))
    sg = lambda x, y: on(x, y, 1.6); t8 = np.linspace(0, 2*math.pi, 11)[:-1]; add('Clan sign', 'scale low', strip([sg(10.5*math.cos(t), 11.5*math.sin(t)) for t in t8], [sg(14*math.cos(t), 15.5*math.sin(t)) for t in t8], True), out=on(0, 0, -60))
    for k in range(8):
        t0 = k*math.pi/4+.2; E = []
        for v in np.linspace(0, 1, 6): w = 2.3*(1-v**2.5)+.3; rr = 14+(31 if k % 2 else 24)*v; t = t0+.30*math.sin(v*2*math.pi*.95)*(1-.35*v); E.append([sg(rr*math.cos(t)-math.sin(t)*w*q, rr*math.sin(t)*1.12+math.cos(t)*w*q) for q in (-1, 1)])
        add('Clan sign', 'scale low', strip([e[0] for e in E], [e[1] for e in E]), out=on(0, 0, -60)); t = t0+.42; z = [sg(33*math.cos(t)+x, 35*math.sin(t)+y) for x, y in ((-2.4, 0), (0, 2.4), (2.4, 0), (0, -2.4))]; add('Clan sign', 'scale low', [[z[0], z[1], z[2]], [z[0], z[2], z[3]]], out=on(0, 0, -60))
    # the cloth: broad folds of different size run from the left shoulder to the right hip, and it hangs over the belt a little
    X0 = (-110, -80, -48, -28, 0, 30, 52, 84, 112); tp = lambda a: np.interp(bod(a, 372)[0]/SC, X0, (398, 366, 352, 356, 390, 360, 350, 352, 372)); lo, hi = math.radians(-98), math.radians(104); M = []
    st_ = (0, .5, .75, 1.35, 1.55, 1.75, 2.35, 2.6, 2.9, 3.1, 3.7, 3.95, 4.5, 4.7, 5.0, 5.55, 5.8, 6.4, 6.6, 7.1, 7.6, 8); dv = (5, 7, 15, 6, 17, 8, 6, 19, 9, 17, 5, 13, 6, 18, 8, 5, 16, 6, 14, 6, 9, 5)
    for j, k in enumerate((0, .13, .31, .52, .74, .9, 1)):
        row = []
        for i, s_ in enumerate(st_): a = lo+(hi+1.9-lo)*s_/8; a = a-1.9*k**.85+.035*math.sin(i*2.3+j*1.7); e = min(a-lo, hi-a); a = min(max(a, lo), hi); row.append(bod(a, tp(a)+(589-tp(a))*k, 5+(dv[i]-5)*min(max(e*4, 0), 1)*min(1, k*5+.2, (1-k)*5+.3)+(7 if j == 5 else 3 if j == 4 else 0)))
        M.append(row)
    add('Tunic', 'cloth', [t for a, b in zip(M, M[1:]) for t in strip(a, b) if np.linalg.norm(np.cross(t[1]-t[0], t[2]-t[0])) > 3e-6], out=P(0, -10, 470))
    for e, o in ((M[0], P(0, 0, 480)), ([r[0] for r in M], P(0, -60, 470)), ([r[-1] for r in M], P(0, -60, 470))): add('Tunic edge', 'cloth low', strip(e, [p+(P(0, -14, 480)-p)*[.1, .1, 0]-A(0, 0, .001) for p in e]), out=o)
    def sk(a, r, off): t = (r-592)/185; w, f, b = 92+23*t, -92-5*t, 58+18*t; s, k = math.sin(a), math.cos(a); q = lambda v: math.copysign(abs(v)**.88, v); return P(q(s)*(w+off), -15-q(k)*((-15-f) if k > 0 else b+15)-q(k)*off, r)
    D = math.radians
    panel(sk, D(-22), D(34), 594, ((0, 770), (.5, 872), (1, 790)), ((0, 0, 0), (.5, .5, 2), (1, 1, 0)), 1.5, mat='red', vs=(0, .7, 1))
    panel(sk, D(-60), D(30), 592, ((0, 785), (.25, 866), (.62, 838), (.8, 822), (1, 800)), ((0, 0, 0), (.22, .12, 6), (.34, .25, 0), (.46, .42, 5), (.58, .53, 1), (.66, .66, 7), (.84, .82, 0), (1, 1, 3)), 9, red=4)
    panel(sk, D(-122), D(-40), 592, ((0, 772), (.35, 758), (.62, 790), (1, 812)), ((0, 0, 0), (.3, .12, 6), (.5, .35, 0), (.78, .62, 7), (1, 1, 1)), 4)
    panel(sk, D(14), D(104), 592, ((0, 826), (.18, 846), (.42, 800), (.7, 766), (1, 792)), ((0, 0, 0), (.12, .18, 7), (.3, .42, 1), (.52, .7, 7), (.75, .86, 1), (1, 1, 3)), 4)
    panel(sk, D(84), D(196), 592, ((0, 770), (.22, 800), (.55, 838), (.8, 862), (1, 815)), ((0, 0, 0), (.06, .2, 6), (.2, .42, 0), (.36, .62, 7), (.6, .8, 1), (1, 1, 3)), 8.5)
    panel(sk, D(168), D(252), 592, ((0, 800), (.3, 830), (.52, 856), (.78, 800), (1, 766)), ((0, 0, 0), (.1, .3, 6), (.34, .52, 0), (.6, .78, 7), (1, 1, 0)), 4)
    aa = np.linspace(0, 2*math.pi, 19)
    for r, o, z in ((582, 15, 0), (596, 17, .8)): cord('Belt rope', [bod(a, r+2*math.sin(a*2), o) for a in aa], [7.8]*19, .6, False)
    kn = P(-12, -114, 590); lattice('Knot', 'cord', [[q+(q-kn)*rg.uniform(-.1, .1) for q in oval(kn+A(0, 0, z*SC), w*SC, w*.8*SC, w*.8*SC, 6, turn=j*math.pi/6)] for j, (z, w) in enumerate(((15, 6), (6, 15), (-5, 15), (-15, 8)))], top=True, bottom=True)
    for x, e in ((-31, 706), (7, 703)): cord('Rope end', [P(-12+(x+12)*t, -115+2*t, 592+(e-592)*v) for t, v in ((.45, .04), (.9, .25), (1, .42), (1, .59), (1.04, .76), (1.04, .92), (1.04, 1))], [6.6, 7, 7, 7, 7, 7.4, 8.4], .6)
    px, pd = 110, -84; R = []
    for j, (r, w) in enumerate(((603, 24), (616, 12.5), (625, 11.5), (640, 21), (664, 32), (694, 40), (720, 33), (738, 13))): R.append([p+(p-P(px, pd, r))*((.15 if (i+(j > 4)) % 2 else -.11)*(1, .6, .6, 1.1, .9, .6, .8, .4)[j]+rg.uniform(-.05, .05))+A(0, 0, rg.uniform(-6, 8)*SC*(j in (0, 4, 5, 6))) for i, p in enumerate(oval(P(px, pd, r), w*SC, w*.76*SC, w*.76*SC, 10, turn=.12*j))])
    tube('Pouch', 'leather', R, bottom=True); add('Pouch in', 'leather low', [[R[0][i], R[0][(i+1) % 10], P(px, pd, 614)] for i in range(10)], out=P(px, pd, 640))
    cord('Pouch tie', [P(px, pd, 620.5)+A(math.cos(t)*14*SC, math.sin(t)*11.5*SC, 0) for t in np.linspace(0, 2*math.pi, 8)], [4.2]*8, .5, False); cord('Pouch cord', [bod(D(24), 597, 17), P(64, -99, 603), P(82, -97, 613), P(px-9, pd-9, 621)], [5, 5, 5, 5], .6, False)
    # arms: shoulder, upper arm, elbow, a strong forearm and a thin wrist
    AB = ((95, 395, 45, 28, .12), (0, 448, 36, 32, .18), (180, 455, 36, 34, .15), (100, 592, 40, 26, .18), (20, 612, 40, 32, .14), (185, 568, 28, 13, .2), (90, 470, 30, 40, -.08))
    lattice('Arm', 'skin', muscle(((94, 0, 357, 17, 26, -.5), (110, 0, 370, 24, 34, -.5), (119, 0, 396, 25, 35, -.3), (122, 0, 430, 23, 31, -.2), (126, 1, 470, 20, 26.5, -.15), (132, 3, 512, 18.5, 23.5, -.15), (140, 5, 550, 19, 24, -.15), (149, 3, 582, 21, 25, -.1), (159, -2, 618, 20, 23, -.1), (168, -7, 658, 16.5, 18.5, 0), (175, -13, 696, 12.5, 14.5, 0), (178, -16, 718, 12, 15, 0)), 9, AB), top=True, mirror=True); AS = shapes(('Arm',))
    def hand3(x, d, r, k, turn):
        c, t = math.cos(D(turn)), math.sin(D(turn)); H = lambda u, v, w: P(x+(u*c+v*t)*k, d+(v*c-u*t)*k, r+w*k)
        R = [[H(u+uo*math.cos(a)*(1.18 if math.cos(a) > .5 else 1), v+vo*math.sin(a), w+(2*rg.uniform(-1, 1))) for a in np.linspace(0, 2*math.pi, 9)[:-1]+(j % 2)*math.pi/8] for j, (w, u, v, uo, vo) in enumerate(((-9, 0, 0, 9.5, 11.5), (18, 2, -1, 11, 17), (38, 4, -3, 10.5, 20.5), (54, 3, -3, 9, 21)))]; lattice('Hand', 'skin', R, bottom=True, mirror=True)
        for dd, l in ((-18, 74), (-6.5, 84), (5, 79), (15.5, 65)): finger('Finger', [H(3, dd, 46), H(8, dd*1.12-2, 50+l*.16), H(7, dd*1.15-4, 46+l*.5), H(-2, dd*1.12-5, 46+l*.86)], [6.6*k, 7.2*k, 6.2*k, 5*k], (21*k, 5.6*k))
        finger('Thumb', [H(-1, -13, 14), H(-6, -26, 32), H(-8, -28, 52), H(-9, -25, 68)], [8*k, 8.4*k, 7.2*k, 5.6*k], (22*k, 6.2*k))
    hand3(178, -16, 712, 1.1, 42)
    RS = shapes(('Body', 'Neck', 'Arm', 'Tunic')); over = lambda x, a, o: (lambda d, q: np.array(RS.ray_cast(Vector(q+d*.6), Vector(-d))[0])+d*o*SC)(A(0, math.sin(a), math.cos(a)), P(x, 0, 400)); st = [[over(x+2*(i % 2), D(a), o+1.5*((i+j) % 2)) for i, a in enumerate((-60, -40, -15, 10, 34, 58))] for j, (x, o) in enumerate(((46, 4), (58, 9), (70, 4), (82, 9), (95, 5)))]; add('Strap', 'cloth', sum([strip(a, b) for a, b in zip(st, st[1:])], []), out=P(70, 0, 420))
    for e, f in ((st[0], st[1]), (st[-1], st[-2])): add('Strap edge', 'cloth low', strip(e, [p+(P(70, 0, 420)-p)*.14 for p in e]), out=mid(f))
    for s in (1, -1): dr = A(-s*.88, .47, 0); al = A(-s*.47, -.88, 0); scale3('Arm scale', patch(AS, lambda u, v: (P(s*(150+(v+20)*.22), -2-(v+20)*.12, 612+v)+al*u*SC, dr), (1, 2, 3, 2, 3, 2, 1), 15, 12.5, .2), 8.6, 13.5, 3.6)
    LB = ((0, 905, 38, 28, .16), (20, 800, 36, 50, .09), (110, 810, 36, 50, .07), (65, 830, 22, 60, -.06), (180, 880, 40, 20, -.06))
    lattice('Leg', 'skin', muscle(((48, -8, 700, 40, 50, 0), (54, -5, 772, 39, 47, 0), (59, -1, 830, 36, 42, 0), (64, 4, 876, 32, 37, 0), (67, 8, 908, 30.5, 35, 0), (69, 13, 936, 28.5, 32, 0), (70, 17, 966, 26.5, 29, 0)), 9, LB), mirror=True); LS = shapes(('Leg',))
    for s in (1, -1): dr = A(0, 1, 0); scale3('Knee scale', patch(LS, lambda u, v: (P(s*66+u, -40, 908+v), dr), (1, 2, 3, 2, 1), 17, 14.5, .2), 9.6, 16, 3.8)
    # the wraps: bands that lie one over the other, each with its own slope
    cy = lambda r: np.interp(r, (950, 1120), (18, 21)); W = lambda r: np.interp(r, (940, 985, 1040, 1085, 1130), (31, 33.5, 29.5, 25.5, 24)); N = 8; ED = ((949, 7, .4), (983, -10, .1), (1008, 9, .5), (1043, -9, -.3), (1071, 7, .6), (1093, -7, .2), (1114, 6, 2.6))
    for s in (1, -1):
        for k, mt in enumerate(('red', 'cloth', 'red', 'cloth', 'red', 'red')):
            E = []
            for (r, sl, ph), dd, e in ((ED[k], -6*(k > 0), -1.5), (ED[k+1], 3, 6)): an = [2*math.pi*(i+.5*(k % 2))/N+rg.uniform(-.1, .1) for i in range(N)]; E.append([(lambda q: P(s*70+math.sin(a)*(W(q)+e)*rg.uniform(.985, 1.02), cy(q)-math.cos(a)*(W(q)+e)*1.1, q))(r+dd+sl*math.sin(s*a+ph)+rg.uniform(-2, 2)+(20 if k == 5 and e > 0 and i == (2 if s > 0 else 6) else 0)) for i, a in enumerate(an)])
            add('Leg wrap', mt, strip(E[0], E[1], True), out=P(s*70, 20, (ED[k][0]+ED[k+1][0])/2)); m = mid(E[1]); add('Leg wrap rim', mt+' low', strip(E[1], [m+(p-m)*[.84, .84, 1]+A(0, 0, .002) for p in E[1]], True), out=m+A(0, 0, .05))
            if k == 0: m = mid(E[0]); add('Leg wrap rim', 'red low', strip(E[0], [m+(p-m)*[.88, .88, 1] for p in E[0]], True), out=m-A(0, 0, .05))
    # feet: a high instep with a scale, thick toes, thick claws
    def F(u, d, r): a = D(13); return P(72+u*1.12*math.cos(a)-(d-18)*math.sin(a)*.9, d, r)
    Q = [[F(u*w, d, FLOOR-h*v) for u, v in ((-1, 0), (1, 0), (1.03, .42), (.66, .84), (.12, 1.06), (-.5, .92), (-1.02, .45))] for d, w, h in ((49, 14, 26), (38, 19, 54), (14, 19.5, 76), (-12, 20, 56), (-36, 25, 36), (-56, 28, 23))]; Q = [[p+(A(rg.uniform(-2, 2), rg.uniform(-3, 3), rg.uniform(-2, 2))*SC if i > 1 else 0) for i, p in enumerate(q)] for q in Q]; tube('Foot', 'skin', Q, top=True, bottom=True, mirror=True)
    for b, e, l, r in ((-20, -24, 84, 9.6), (-7, -8, 93, 9.4), (7, 9, 92, 9.2), (20, 24, 82, 8.8)): finger('Toe', [F(b, -46, FLOOR-13), F((b+e)/2, -66, FLOOR-18), F(e, -l, FLOOR-9.5)], [r*1.15, r*1.15, r*.92], (25, r*.86))
    FT = shapes(('Foot',)); h = FT.ray_cast(Vector(F(0, -14, 1000)), Vector((0, 0, -1))); pt = [(np.array(h[0]), np.array(h[1]), A(0, 1, .6), 1)]; h = FT.ray_cast(Vector(F(0, -14, 1000)*[-1, 1, 1]), Vector((0, 0, -1))); pt.append((np.array(h[0]), np.array(h[1]), A(0, 1, .6), 1)); scale3('Foot scale', pt, 15, 19, 4.5)
def covered(names=('Body', 'Neck', 'Leg', 'Belt', 'Head', 'Scale', 'Skirt', 'Tunic', 'Foot', 'Pouch', 'Hand', 'Strap', 'Arm end')):
    'takes out the facets that lie close under another part: nobody can see them'
    al = [t for _, _, T in B.parts for t in T]; S = surface(al); n = 0
    u = [A(math.cos(a)*math.sin(e), math.sin(a)*math.sin(e), math.cos(e)) for e, m in ((0, 1), (.5, 6), (1.0, 9), (1.35, 9)) for a in np.linspace(0, 2*math.pi, m+1)[:-1]]
    for k, (nm, m, T) in enumerate(B.parts):
        if not nm.startswith(names) or nm.startswith('Leg wrap'): continue
        o = []
        for t in T:
            t = np.array(t); N = np.cross(t[1]-t[0], t[2]-t[0]); N = N/np.linalg.norm(N); x = np.cross(N, A(.3, .5, .8)); x = x/np.linalg.norm(x); y = np.cross(N, x); see = False
            for w in ((1/3, 1/3, 1/3), (.8, .1, .1), (.1, .8, .1), (.1, .1, .8), (.45, .45, .1), (.1, .45, .45), (.45, .1, .45)):
                p = np.array(w)@t+N*2e-4
                if any(S.ray_cast(Vector(p), Vector(x*v[0]+y*v[1]+N*v[2]), .07)[0] is None for v in u): see = True; break
            if see: o.append(t)
        n += len(T)-len(o); B.parts[k] = (nm, m, o)
    print('covered facets taken out:', n)
PAL = dict(olmiri={'skin': ('#8c4b2b', 1.4, .11), 'skin low': ('#6a3219', .4, .05), 'lid': ('#7c3e20', .4, .03), 'lip': ('#8a4528', .4, .03), 'lip light': ('#a55c37', .4, .03), 'mouth': ('#48200f', 0, 0), 'white': ('#b9a796', 0, 0), 'iris': ('#2c1c14', 0, 0), 'black': ('#17100c', 0, 0), 'hair': ('#442c20', 1.3, .24), 'fur': ('#48301f', 1.2, .18), 'bark': ('#503c33', 1.5, .2), 'bark b': ('#684d3f', 1.5, .2), 'bark low': ('#2f231d', .4, .05), 'cloth': ('#d4b593', 1.4, .1), 'sash': ('#c7a986', 1, .09)},
           sorenai={'cheek low': ('#8d7350', .4, .05), 'skin head': ('#b5936a', 1.6, .035), 'lid': ('#8c6c46', .6, .05), 'cord b': ('#7d4822', .9, .1), 'red light': ('#c4694f', .8, .05), 'skin': ('#b5936a', 2.1, .13), 'skin low': ('#705536', .4, .05), 'scale': ('#bd9b6e', 1.5, .13), 'scale low': ('#55472f', .4, .05), 'throat': ('#b8493c', .9, .07), 'black': ('#231c14', 0, 0), 'iris': ('#6b5d3c', 0, 0), 'cloth': ('#d5b993', 1.9, .11), 'red': ('#a93a2a', 1.3, .12), 'cord': ('#9c5f2e', .9, .1), 'leather': ('#9c5b2c', 1.7, .2), 'claw': ('#3a3029', .9, .1)})
def colors(S):
    C = {k: v for k, v in PAL[S['name'].lower()].items()}
    for k in list(C): C.setdefault(k+' low', (B.dark(C[k][0], .65), .4, .05))
    return C
if __name__ == '__main__':
    OUT = sys.argv[1]; B.parts = []; B.rg = rg; {'olmiri': olmiri, 'sorenai': sorenai}[WHO](); WHO == 'sorenai' and covered(); B.colors = colors; S = dict(name=WHO.title(), seed=11, land=''); F, UV, img = B.painted(S, B.parts); cnt = {}
    for f in F: cnt[f[0].split('.')[0].split(' ')[0]] = cnt.get(f[0].split('.')[0].split(' ')[0], 0)+1
    print('TRI', len(F), cnt); G = lambda k: surface([t for n, _, t in F if n.startswith(k)]); print('THROUGH', {f'{a[0]}|{b[0]}': len(G(a).overlap(G(b))) for a, b in ((('Arm', 'Bracer', 'Hand', 'Finger', 'Thumb'), ('Skirt', 'Tunic', 'Sash', 'Bark', 'Pouch', 'Belt')), (('Tail',), ('Skirt', 'Leg', 'Foot')), (('Leg',), ('Skirt',)), (('Body',), ('Tunic', 'Skirt', 'Bark')), (('Face', 'Head'), ('Hair', 'Curl')), (('Pouch',), ('Skirt',)))})
    for k in ('Arm', 'Hand', 'Finger', 'Thumb', 'Claw', 'Bracer'):
        a, b = [[t for n, _, t in F if n.startswith(q)] for q in (k, ('Skirt', 'Pouch', 'Belt', 'Tunic', 'Scale'))]; o = surface(a).overlap(surface(b)) if a else []
        if o: print('AT', k, len(o), [(round(c[0]/SC), round(c[1]/SC), round(FLOOR-c[2]/SC)) for c in (mid(a[i]) for i, _ in o[:60:12])])
    bpy.ops.wm.read_factory_settings(use_empty=True); D = bpy.data; im = D.images.new(S['name'], *img.shape[1::-1]); px = np.ones((*img.shape[:2], 4), 'f4'); px[..., :3] = img[::-1]/255.; im.pixels.foreach_set(px.ravel()); im.pack(); m = D.materials.new(S['name']); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .95; bs.inputs['Specular IOR Level'].default_value = .1; tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = im; m.node_tree.links.new(tn.outputs[0], bs.inputs['Base Color'])
    me = D.meshes.new(S['name']); me.from_pydata([tuple(p) for _, _, t in F for p in t], [], [(3*k, 3*k+1, 3*k+2) for k in range(len(F))]); uv = me.uv_layers.new(name='paint'); uv.data.foreach_set('uv', np.array([(u, 1-v) for q in UV for u, v in q], 'f4').ravel()); me.materials.append(m); o = D.objects.new(S['name'], me); bpy.context.scene.collection.objects.link(o)
    for g in dict.fromkeys(f[0].split('.')[0] for f in F): o.vertex_groups.new(name=g).add([3*i+j for i, f in enumerate(F) if f[0].split('.')[0] == g for j in range(3)], 1, 'ADD')
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{WHO}.blend', compress=True); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{WHO}.glb', export_image_format='JPEG', export_image_quality=90)
