# The knight and the sword bearer of an order: each facet of the model is a facet of the paint. The helmet, the arms and the boots are those of the leader.
import bpy, math, os, sys, random
import numpy as np
from scipy import ndimage
from mathutils import Vector
from PIL import Image
# python3 knight.py <out folder> [order] [bearer] [parade]
OUT = sys.argv[1]; ORDER = sys.argv[2] if len(sys.argv) > 2 else 'tessalorn'; PARADE = 'parade' in sys.argv[3:]; BEARER = 'bearer' in sys.argv[3:]; HERE = os.path.dirname(os.path.abspath(__file__)); CLOTHS = HERE+'/../cloth-%s.png'; PIC = HERE+'/sword-bearer.webp'
CF, CL, CB, CR, GROUND, PPM = 373.0, 825.0, 1254.0, 1680.0, 1042.0, 500.0
V = lambda x, c, r: np.array([(x-CF)/PPM, (c-CL)/PPM, (GROUND-r)/PPM])
parts = []                                       # (name, material, triangles)
def add(name, mat, tris, mirror=True, out=None):
    'out: a point inside the part, so that each facet looks away from it'
    tris = [np.array(t, float) for t in tris]
    tris = [t for t in tris if np.linalg.norm(np.cross(t[1]-t[0], t[2]-t[0])) > 1e-7]
    if out is not None:
        o = np.array(out, float)
        tris = [t if np.dot(np.cross(t[1]-t[0], t[2]-t[0]), t.mean(0)-o) >= 0 else t[::-1] for t in tris]
    parts.append((name, mat, tris))
    if mirror: parts.append((name+'.R', mat, [(t*[-1, 1, 1])[::-1] for t in tris]))
def quad(a, b, c, d, flip=False): return [[a, b, c], [a, c, d]] if not flip else [[a, b, d], [b, c, d]]
def strip(A, B, closed=False, alt=True):
    n = len(A); T = []
    for i in range(n if closed else n-1):
        j = (i+1) % n; T += quad(A[i], A[j], B[j], B[i], alt and i % 2 == 1)
    return T
def r4(F, O, B, I, k=.74):
    'eight points round a limb, from front, outer, back and inner'
    F, O, B, I = (V(*p) for p in (F, O, B, I)); c = (F+O+B+I)/4; R = []
    for a, b in ((F, O), (O, B), (B, I), (I, F)): R += [a, c + (a-c + b-c)*k]
    return R
mid = lambda R: np.mean(R, axis=0)
def shrink(R, s, dz=0): c = mid(R); return [c + (p-c)*s + [0, 0, dz/PPM] for p in R]
def tube(name, mat, rings, top=False, bottom=False, lip=0, toplip=0, **k):
    T = []
    for n, (A, B) in enumerate(zip(rings, rings[1:])): T += strip(A, B, True)
    c = mid([mid(R) for R in rings]); add(name, mat, [*orient(T, rings)], **k)
    L = []
    if lip: L += strip(rings[-1], shrink(rings[-1], 1-lip), True)
    if toplip: L += strip(rings[0], shrink(rings[0], 1-toplip), True)
    for R, on in ((rings[0], top), (rings[-1], bottom)):
        if on: L += [[R[i], R[(i+1) % len(R)], mid(R)] for i in range(len(R))]
    if L: add(name+' rim', mat+' rim' if mat == 'metal' else mat, L, out=c if not (lip or toplip) else None, **k)
def orient(T, rings):
    C = [mid(R) for R in rings]
    for t in T:
        m = np.mean(t, axis=0); c = min(C, key=lambda q: abs(q[2]-m[2])); c = np.array([c[0], c[1], m[2]])
        n = np.cross(np.array(t[1])-t[0], np.array(t[2])-t[0]); yield t if np.dot(n, m-c) >= 0 else t[::-1]
X = lambda d: CF + d
# ---------- head
ANG = (0, 30, 62, 95, 130, 158, 180)
def skull(row, half, front, back):
    R = []
    for a in ANG:
        u, v = math.sin(math.radians(a)), -math.cos(math.radians(a)); tuck = a <= 62
        R.append(V(CF + u**.9*(half-(5 if tuck else 0)) if u > 1e-6 else CF, (front+back)/2 + v*(back-front)/2 + (14 if tuck and row > 210 else 0), row))
    return R
K = [skull(*r) for r in ((197, 14, 790, 836), (210, 37, 768, 857), (232, 51, 754, 872), (258, 55, 752, 876), (284, 55, 756, 874), (303, 56, 760, 874), (318, 64, 758, 886))]
inhead = V(CF, 812, 262)
add('Helmet', 'metal', sum([strip(a, b) for a, b in zip(K, K[1:])], []) + [[K[0][i], K[0][i+1], V(CF, 814, 193)] for i in range(6)], out=inhead)
add('Helmet rim', 'metal rim', strip(K[-1], [p*[.86, .9, 1] + [0, 0, .004] for p in K[-1]]))
line = lambda xs, rs, cs: [V(CF+x, c, r) for x, r, c in zip(xs, rs, cs)]
top = line((0, 27, 50, 58, 60), (219, 232, 244, 246, 247), (744, 752, 780, 806, 816))
mid_ = line((0, 29, 53, 61, 62), (244, 249, 254, 256, 256), (735, 747, 777, 808, 820))
low = line((0, 29, 51, 60, 60), (265, 265, 264, 268, 268), (729, 741, 773, 806, 812))
add('Visor', 'metal', strip(top, mid_) + strip(mid_, low), out=inhead)
add('Visor rim', 'metal', strip(line((0, 27, 50, 58, 60), (214, 228, 241, 243, 245), (750, 758, 784, 808, 818)), top), out=V(CF, 812, 300))
add('Visor top', 'metal low', strip(line((0, 27, 50, 58, 60), (214, 228, 241, 243, 245), (750, 758, 784, 808, 818)), line((0, 24, 44, 50, 52), (222, 224, 234, 240, 242), (775, 778, 794, 812, 818))))
add('Slit', 'black', strip(line((0, 27, 47), (263, 263, 263), (745, 756, 786)), line((0, 27, 47), (280, 280, 279), (745, 756, 786))), out=inhead)
bx = 0 if BEARER else 4.5                         # the gap of the T
b1 = line((bx, 28, 49, 59, 60), (272, 271, 268, 266, 266), (728, 741, 774, 802, 814))
b2 = line((bx, 28, 49, 57, 58), (306, 303, 298, 292, 288), (736, 748, 778, 800, 806))
b3 = line((bx, 20, 38, 52, 54), (336, 329, 320, 308, 304), (743, 754, 776, 798, 804))
add('Bevor', 'metal', strip(b1, b2) + strip(b2, b3), out=inhead)
add('Bevor rim', 'metal rim', strip(b3, [p*[.9, 1, 1] + [0, .012, .004] for p in b3]) + strip([p*[.94, 1, 1] + [0, .012, 0] for p in b1], b1))
if not BEARER: add('Visor gap', 'black', quad(V(CF, 742, 266), V(CF+9, 744, 266), V(CF+9, 752, 331), V(CF, 751, 334)), out=V(CF, 812, 300))
c = V(CF+62, 810, 251); rv = [c + np.array([0, a, b])/PPM for a, b in ((7, 0), (3, 6), (-5, 5), (-6, -4), (2, -7))]
add('Rivet', 'metal', [[rv[i], rv[(i+1) % 5], c + [5/PPM, 0, 0]] for i in range(5)], out=c-[.02, 0, 0])
# the comb: one piece with the ridge on the front of the skull
o_ = ((768, 143), (812, 150), (850, 165), (880, 190), (915, 222), (968, 256)); r_ = ((787, 160, 13), (820, 166, 16), (847, 179, 16), (880, 203, 13), (908, 228, 10), (945, 251, 4)); l_ = ((799, 200, 19), (821, 199, 18), (853, 214, 15), (869, 234, 12), (900, 249, 8), (930, 259, 3))
O_, R_, L_ = [V(CF, a, b) for a, b in o_], [V(CF+w, a, b) for a, b, w in r_], [V(CF+w, a, b) for a, b, w in l_]
ic = V(CF, 830, 200)
add('Comb', 'metal', strip(O_, R_) + strip(R_, L_), out=V(CF, 850, 212))
add('Comb front', 'metal', [[O_[0], R_[0], V(CF, 790, 177)], [R_[0], L_[0], V(CF, 790, 177)]], out=ic)
add('Comb under', 'metal rim', strip([V(CF, 869, 236), V(CF, 900, 251), V(CF, 932, 261), O_[5]], [L_[3], L_[4], L_[5], O_[5]]), out=V(CF, 900, 200))
rg = [V(CF, 752, 219), V(CF, 770, 190), V(CF, 790, 177)]; re = [V(CF+6, 760, 228), V(CF+13, 774, 205), V(CF+19, 800, 199)]
add('Ridge', 'metal', strip(rg, re), out=V(CF, 800, 230))
# ---------- neck and body
tube('Neck', 'dark', [[V(CF+math.sin(a)*w, c0+(-math.cos(a))*d, r) for a in np.linspace(0, 2*math.pi, 9)[:-1]] for r, w, c0, d in ((296, 40, 806, 50), (322, 52, 806, 50), (385, 74, 812, 54))], mirror=False)
# ---------- vest of rushes, metal bands, the two tiers below the belt. Measures here are pixels of Nico's picture of the sword bearer
U = lambda x, c, r: V(CF+x, c+25, r+17)
def rnd(a, h, f, b, p=.82):
    s, c = math.sin(a), math.cos(a); return math.copysign(abs(s)**p, s)*h if abs(s) > 1e-6 else 0., (f+b)/2-math.copysign(abs(c)**p, c)*(b-f)/2
def ring(r, h, f, b, n=18, front=0, back=0, p=.82):
    'front and back: how much lower the ring is there than at the sides'
    R = []
    for a in np.linspace(0, 2*math.pi, n+1)[:-1]: x, c = rnd(a, h, f, b, p); k = math.cos(a); R.append(U(x, c, r+(front if k > 0 else back)*k*k))
    return R
VEST = ((303, 50, 722, 858, 38, 0), (318, 80, 715, 878, 33, 0), (350, 92, 711, 893, 15, 0), (392, 96, 698, 896, 0, 0), (430, 98, 692, 892, 0, 0), (458, 93, 695, 881, -14, -8), (474, 94.5, 693, 880, -6, -4), (493, 87, 697, 870, 0, 0), (527, 87, 699, 865, 16, 2), (536, 88, 700, 864, 8, 0))
NS = 26                                          # rush bundles round the vest; every second edge lies deeper
def room(R):
    'the sword bearer: the vest and the bands make room for the breastplate in front'
    m = mid(R); return [p+[0, .028*min(1, max(0, 2*(m[1]-p[1])/(m[1]-R[0][1]))), 0] for p in R] if BEARER else R
def rush(r, h, f, b, fr, bk):
    R = ring(r, h, f, b, NS, 0 if r < 360 else fr, bk); m = mid(R); k = np.linspace(0, 2*math.pi, NS+1)[:-1]; k = np.maximum(0, 1-np.minimum(k, 2*math.pi-k)/1.15)*(r < 360)
    if 320 < r < 525: R = room(R)
    return [m+(p-m)*[1-.022*(i % 2), 1-.03*(i % 2), 1]-[0, 0, fr*k[i]/PPM] for i, p in enumerate(R)]
VR = [rush(*v) for v in VEST]; tube('Vest', 'straw', VR, mirror=False)
def yoke():                                      # the rushes over the shoulders: they lie on the vest, with a V and loose ends in front
    g = np.random.default_rng(8); k = np.linspace(0, 2*math.pi, NS+1)[:-1]; k = np.maximum(0, 1-np.minimum(k, 2*math.pi-k)/1.0); ax = mid(VR[3])
    def at(i, s, o): j = min(int(s), 4); p = VR[j][i]*(1-s+j)+VR[j+1][i]*(s-j); d = (p-ax)*[1, 1, 0]; d = d/np.linalg.norm(d); return p + d*(o+(1.6 if i % 2 else 0))/PPM + [0, 0, (2/PPM if s == 0 else 0)]
    low = [1.55+(0 if BEARER else .95)*k[i]+g.uniform(-.06, .12) for i in range(NS)]; A, B, C_, D = [[at(i, s(i), o) for i in range(NS)] for s, o in ((lambda i: 0, 3), (lambda i: 1, 4), (lambda i: (1+low[i])/2+.1, 5), (lambda i: low[i], 7))]
    tube('Collar', 'straw', [A, B, C_, D], mirror=False); tube('Collar end', 'straw low', [D, [at(i, low[i]-.03, -2) for i in range(NS)]], mirror=False); add('Collar top', 'straw low', strip(A, [at(i, 0, -6)+[0, 0, -.002] for i in range(NS)], True), mirror=False, out=ax)
yoke()
BANDS = ((458, 97, 691, 885, -14, -8, 'band'), (493, 91, 693, 874, 0, 0, 'band'), (527, 91, 695, 869, 16, 2, 'band low'))
for k, (r, h, f, b, fr, bk, mt) in enumerate(BANDS):
    tube('Metal band %d' % (k+1), mt, [(room if k < 2 else list)(ring(r+d, h, f, b, 16, fr, bk)) for d in (-6.5, 6.5)], mirror=False, lip=.05, toplip=.05)
    for d in (108, 133, 158) if BEARER and k < 2 else (16, 42, 66, 108, 133, 158):        # round studs, as low points
        a = math.radians(d); e = .03; at = lambda a: np.array(U(*rnd(a, h, f, b), r+(fr if math.cos(a) > 0 else bk)*math.cos(a)**2)); q = at(a); o = at(a+e)-at(a-e); o /= np.linalg.norm(o); n = np.array([o[1], -o[0], 0]); n = n/np.linalg.norm(n); n = n if n[:2] @ (q-U(0, 785, 0))[:2] > 0 else -n
        c = [q+(o*math.cos(t)+np.array([0, 0, 1.])*math.sin(t))*.0062 for t in np.linspace(0, 2*math.pi, 5)[:-1]]; add('Stud', 'stud', [[c[j], c[(j+1) % 4], q+n*.006] for j in range(4)], out=q-n*.02)
def plate(name, r, w, x0, k, hh=8):
    b_ = BANDS[k]; f = lambda a, d, o: U(*rnd(a, b_[1]+o, b_[2]-o, b_[3]+o), r+d+b_[4]*math.cos(a)**2); A = (x0-w, x0, x0+w); t, l = [f(a, -hh, 2) for a in A], [f(a, hh, 2) for a in A]; ti, li = [f(a, -hh, -1) for a in A], [f(a, hh, -1) for a in A]
    add(name, 'metal', strip(t, l) + strip(ti, t) + strip(li, l) + [[t[0], ti[0], l[0]], [l[0], ti[0], li[0]], [t[2], ti[2], l[2]], [l[2], ti[2], li[2]]], mirror=False, out=U(0, 785, r))
if BEARER:                                       # the breastplate lies on the vest and the bands
    A0, A1, P, Q, S, T_, Z, B = (U(*p) for p in ((0, 702, 363), (57, 716, 342), (0, 681, 420), (80, 726, 390), (99, 754, 433), (76, 708, 472), (87, 735, 500), (0, 689, 523)))
    G0, G1, G2, H0, H1, H2 = (U(*p) for p in ((0, 704, 350), (51, 719, 335), (64, 754, 326), (0, 709, 332), (45, 729, 315), (55, 760, 308)))
    c_ = U(0, 790, 440); add('Breastplate', 'metal', [[A0, A1, Q], [A0, Q, P], [P, Q, T_], [Q, S, T_], [P, T_, B], [T_, Z, B], [T_, S, Z]], out=c_); add('Gorget', 'metal', strip([H0, H1, H2], [G0, G1, G2]), out=c_); add('Gorget low', 'metal low', strip([G0, G1], [A0, A1]), out=c_)
    in_ = lambda p, k=.05: p+(c_*[1, 1, 0]+[0, 0, p[2]]-p)*k; e = [G2, G1, A1, Q, S, Z, B]; add('Breastplate rim', 'metal rim', strip(e, [in_(p) for p in e]) + strip([H0, H1, H2], [in_(p, .12) for p in (H0, H1, H2)]))
else: plate('Band plate', 458, .17, 0, 0)
plate('Belt plate', 527, .19, 0, 2)
def slats(name, top, low, n, seed, inner=.93, mirror=True, out=None, mat='straw'):
    'a row of rush bundles: each has its own end. top and low give a point for s from 0 to 1'
    rg_ = np.random.default_rng(seed); T, E = [], []
    for i in range(n):
        a, b = i/n, (i+1)/n; d = np.array([0, 0, rg_.uniform(-2.2, 2.2)/PPM]); t0, t1, l0, l1 = top(a), top(b), low(a)-d, low(b)-d*.4; T += quad(t0, t1, l1, l0, i % 2 == 1)
        c = (l0+l1)/2; k = np.array([0, 0, .004]); m = np.array(out)*[1, 1, 0]+[0, 0, c[2]]; E += quad(l0, l1, m+(l1-m)*inner+k, m+(l0-m)*inner+k)
    add(name, mat, T, mirror=mirror, out=out); add(name+' end', mat+' low', E, mirror=mirror)
def tier(name, top, low, n, seed):
    def path(r, h, f, b, fr, bk, x0):
        a0 = math.asin(min(1, (x0/h)**(1/.82)))
        def p(s): a = a0+(math.pi-a0)*s; x, c = rnd(a, h, f, b); k = math.cos(a); return U(x, c, r+(fr if k > 0 else bk)*k*k)
        return p
    slats(name, path(*top), path(*low), n, seed, out=U(0, 785, 560))
tier('Rush tier 1', (531, 90, 699, 866, 8, 0, 27), (571, 105, 701, 879, 6, 0, 37), 13, 3); tier('Rush tier 2', (562, 100, 704, 874, 4, 0, 34), (602, 118, 702, 890, 26, 16, 47), 14, 4)
tube('Hips', 'dark' if BEARER else 'wrap', [ring(r, h, f, b, 12) for r, h, f, b in ((535, 84, 706, 858), (590, 88, 716, 866), (640, 82, 724, 858))], mirror=False, bottom=True)
add('Cross strap', 'leather', quad(U(0, 695, 545), U(27, 696, 541), U(47, 699, 590), U(40, 697, 571)) + quad(U(0, 694, 547), U(40, 696, 571), U(47, 698, 592), U(0, 693, 569)), out=U(0, 800, 565))
if BEARER:                                       # a plate on each hip, below the rushes
    hp = [[U(p[0]*1.1+1, p[1]+(p[1]-790)*.14-3, p[2]) for p in q] for q in (((62, 720, 600), (92, 738, 598), (107, 775, 602)), ((62, 715, 641), (98, 721, 637), (117, 757, 630)), ((64, 718, 634), (98, 725, 630), (114, 760, 624)), ((66, 717, 655), (105, 722, 675), (117, 760, 648)))]
    add('Hip plate 1', 'metal', strip(hp[0], hp[1]), out=U(60, 790, 620)); add('Hip plate 2', 'metal', strip(hp[2], hp[3]), out=U(60, 790, 645)); add('Hip plate 1 rim', 'metal rim', strip(hp[1], [p*[.97, 1, 1]+[0, .01, .004] for p in hp[1]])); add('Hip plate 2 rim', 'metal rim', strip(hp[3], [p*[.97, 1, 1]+[0, .012, .006] for p in hp[3]]))
# ---------- cloth
C = lambda u, r: V(CF+u, np.interp(r, (556, 620, 700, 860, 925), (728, 719, 721, 723, 729)) + (0 if abs(u) < 1 else 3 if abs(u) > 40 else 5), r)
def panel(L, name, mirror=True):
    T = []
    for A, B in zip(L, L[1:]): T += strip([C(*p) for p in A], [C(*p) for p in B])
    k = [0, 7/PPM, 0]; back_ = [[np.array(p)+k for p in t][::-1] for t in T]
    add(name, 'cloth', T, mirror, out=V(CF, 900, 740)); add(name+' back', 'cloth', back_, mirror)
    e = [C(*r[-1]) for r in L]; f = [C(*p) for p in L[-1]]
    add(name+' edge', 'cloth', strip(e, [p+k for p in e]) + strip(f, [p+k for p in f]), mirror)
w_ = lambda r: np.interp(r, (560, 640, 720, 860), (26, 41, 44, 46))
if PARADE: panel([[(0, r), (w_(r)*.5, r), (w_(r), r)] for r in (562, 640, 735, 857)] + [[(0, 890), (26, 889), (28, 888)], [(0, 922), (.8, 921), (1.6, 920)]], 'Front cloth')
else:                                            # torn strips, each with its own length
    us = (-1, -.55, .22, .66, 1); T = []; E_ = []; top_ = [[C(u*w_(r), r) for u in us] for r in (562, 640, 720, 792)]; T = sum([strip(a, b) for a, b in zip(top_, top_[1:])], [])
    for a, b, g, m, e, x, d in ((0, 1, (0, 2), 862, 890, .2, 3), (1, 2, (1, 2), 888, 928, .55, 0), (2, 3, (1, 2), 838, 866, .75, 4), (3, 4, (1, 0), 874, 908, .75, -2)):
        A_, B_ = us[a]*46, us[b]*46; D_ = np.array([0, d/PPM, 0]); l, r_2 = C(A_+g[0], m)+D_, C(B_-g[1], m+(7 if x > .5 else -7))+D_; tip = C(A_+(B_-A_)*x, e)+D_*1.4
        T += quad(top_[-1][a], top_[-1][b], r_2, l) + [[l, r_2, tip]]; E_ += [[top_[-1][a], l, tip, r_2, top_[-1][b]]]
    T = [q if np.cross(q[1]-q[0], q[2]-q[0])[1] < 0 else q[::-1] for q in map(np.array, T)]; k = np.array([0, 7/PPM, 0])
    add('Front cloth', 'cloth', T, False); add('Front cloth back', 'cloth', [[p+k for p in q][::-1] for q in T], False)
    for e in E_ + [[q[0] for q in top_], [q[-1] for q in top_]]: add('Front cloth edge', 'cloth', strip(e, [p+k for p in e]), False); add('Front cloth edge', 'cloth', [q[::-1] for q in strip(e, [p+k for p in e])], False)
if BEARER:                                       # the robe of the leader, to the knee
    SK = []
    for t in (0, .3, .65, 1):
        ro = []
        for i in range(14):
            a = i/14*2*math.pi; u, v = math.sin(a), -math.cos(a); hem = 733+26*max(0, v)-6*max(0, -v)+(5 if i % 2 else -4)*(t == 1); w = 78+52*t
            ro.append(V(CF+math.copysign(abs(u)**.8, u)*(w+(3 if i % 2 else -3)*t), max((804+12*t)+v*(66+44*t), 733 if abs(u)*w < 64 else 0), 572+(hem-572)*t))
        SK.append(ro)
    tube('Robe', 'cloth', SK, mirror=False)
elif PARADE:                                     # the robe in the color of the order: open in front, longer at the back
    SK = []
    for q, h, f, b, lo, a0 in ((588, 97, 712, 866, 0, .62), (636, 118, 706, 894, 8, .72), (735, 141, 706, 926, 40, .98), (775, 150, 708, 936, 76, 1.16)):
        ro = []
        for i, a in enumerate(np.linspace(a0, math.pi, 7)): x, c = rnd(a, h, f, b); y = (i % 2)*(q-586)/190*7; ro.append(U(x*(1-y/150), c-y*(-math.cos(a)), q+lo*max(0, -math.cos(a))**2))
        SK.append(ro)
    T = sum([strip(a, b) for a, b in zip(SK, SK[1:])], []); i_ = lambda p: p+(np.array(U(0, 790, 0))*[1, 1, 0]+[0, 0, p[2]]-p)*.02
    add('Robe', 'cloth', T, out=U(0, 790, 690)); add('Robe inside', 'cloth', [[i_(p) for p in q][::-1] for q in map(list, orient(T, [[p*[1, 1, 1] for p in r]+[p*[-1, 1, 1] for p in r] for r in SK]))]); e = [r[0] for r in SK]+SK[-1][1:]; add('Robe edge', 'cloth', strip(e, [i_(p) for p in e]), out=U(0, 790, 600))
# ---------- shoulder and sleeve
R0 = [(464, 757, 399), (502, 776, 380), (542, 811, 357), (581, 868, 349), (566, 917, 356), (500, 943, 377), (448, 934, 372), (436, 900, 372), (436, 800, 372)]
R1 = [(468, 768, 403), (504, 792, 401), (536, 818, 380), (568, 866, 374), (554, 905, 381), (494, 930, 401), (452, 922, 396), (444, 895, 390), (444, 805, 392)]
R2 = [(440, 763, 360), (478, 781, 355), (523, 814, 330), (543, 864, 321), (532, 900, 328), (488, 926, 336), (446, 920, 340), (436, 890, 345), (434, 805, 350)]
R3 = [(452, 782, 345), (474, 794, 330), (490, 818, 315), (497, 852, 309), (492, 892, 314), (472, 912, 318), (452, 900, 322), (446, 880, 325), (446, 815, 330)]
R0, R1, R2, R3 = ([V(*p) for p in R] for R in (R0, R1, R2, R3)); sc_ = V(492, 850, 385)
add('Shoulder', 'metal', strip(R3, R2, True) + strip(R2, R0, True) + [[R3[i], R3[(i+1) % 9], V(470, 850, 314)] for i in range(9)], out=sc_)
add('Shoulder band', 'metal low', strip(R0, R1, True), out=V(480, 850, 360)); add('Shoulder rim', 'metal rim', strip(R1, shrink(R1, .85), True))
fl = [V(*p) for p in ((455, 768, 357), (466, 779, 306), (493, 849, 277), (488, 884, 287), (480, 917, 310), (462, 924, 342))]; fm = V(484, 848, 330)
gl = [p + np.array([-8, 1, 1])/PPM for p in fl]; gm = V(470, 848, 330)
add('Flange', 'metal', [[fl[i], fl[i+1], fm] for i in range(5)], out=V(440, 850, 330)); add('Flange inside', 'metal low', [[gl[i], gl[i+1], gm] for i in range(5)], out=V(560, 850, 320))
add('Flange edge', 'metal', strip(fl, gl), out=V(475, 850, 345))
# two more plates under the shoulder plate, and a fringe of rushes
def arc(name, T, M, B, rim=.9):
    T, M, B = ([U(*p) for p in q] for q in (T, M, B)); m = U(150, 838, 385); add(name, 'metal', strip(T, M), out=m); add(name+' band', 'metal low', strip(M, B), out=m)
    add(name+' rim', 'metal rim', strip(B, [np.array([m[0]+(p[0]-m[0])*rim, m[1]+(p[1]-m[1])*rim, p[2]+.004]) for p in B]))
arc('Shoulder 2', ((140, 768, 366), (170, 784, 358), (186, 812, 354), (186, 862, 354), (170, 884, 358), (142, 894, 366)), ((127, 764, 381), (160, 778, 388), (204, 810, 380), (206, 864, 378), (165, 892, 387), (129, 898, 383)), ((138, 768, 397), (160, 782, 399), (190, 812, 395), (191, 862, 393), (164, 886, 398), (140, 892, 397)))
arc('Shoulder 3', ((144, 776, 392), (162, 788, 391), (182, 814, 389), (182, 858, 389), (164, 880, 391), (146, 884, 392)), ((152, 772, 412), (172, 784, 412), (198, 812, 410), (199, 860, 408), (176, 884, 411), (155, 889, 411)), ((154, 776, 418), (172, 787, 419), (194, 814, 416), (195, 858, 415), (174, 881, 418), (156, 885, 418)))
def lane(P):
    P = [np.array(U(*p)) for p in P]; L = np.cumsum([0]+[np.linalg.norm(b-a) for a, b in zip(P, P[1:])]); L /= L[-1]; return lambda s: np.array([np.interp(s, L, [p[i] for p in P]) for i in range(3)])
if BEARER:                                       # one tall plate with the sign on the sword arm
    parts = [p for p in parts if not (p[0].startswith(('Shoulder 2', 'Shoulder 3')) and p[0].endswith('.R'))]; n_ = len(parts)
    arc('Sign plate', ((140, 768, 366), (170, 784, 358), (186, 812, 354), (186, 862, 354), (170, 884, 358), (142, 894, 366)), ((144, 764, 408), (178, 778, 414), (207, 808, 412), (208, 864, 411), (180, 890, 413), (146, 896, 409)), ((147, 768, 420), (173, 782, 424), (196, 812, 422), (197, 861, 421), (175, 885, 424), (149, 891, 421)))
    parts[n_:] = [p for p in parts[n_:] if p[0].endswith('.R')]
slats('Rush sleeve', lane(((124, 782, 394), (150, 792, 394), (170, 818, 394), (171, 854, 394), (152, 872, 394), (126, 878, 394))), lane(((146, 778, 449), (168, 788, 449), (189, 816, 447), (190, 857, 446), (169, 879, 448), (148, 885, 449))), 13, 7, .86, out=U(140, 832, 410))
if PARADE:                                     # the cape: shoulders between the plates, then wide behind the arms
    US = (-1, -.72, -.38, 0, .38, .72, 1); CR_ = ((330, 54, 923, 918), (376, 56, 938, 935), (420, 79, 954, 954), (490, 104, 952, 948), (570, 120, 957, 938), (700, 136, 967, 918), (832, 154, 984, 904)); cape = []
    for k, (q, hw, mc, ec) in enumerate(CR_):
        cape.append([V(CF+u*hw, mc-(mc-ec)*u*u+(0, 10, -7, 3, -7, 10, 0)[i]*min(1, k/4)*(1 if k % 2 else .7), q + (6, 30, 30)[k]*(1-abs(u)) if k < 3 else q) for i, u in enumerate(US)])
    cape.append([V(CF+u*154*(1 if abs(u) == 1 else .96), 984-80*u*u+12*(1-abs(u))+(0, 10, -7, 3, -7, 10, 0)[i], 832+134*(1-abs(u))) for i, u in enumerate(US)])
    T = [x for A_, B_ in zip(cape, cape[1:]) for x in strip(A_, B_)]; T = [x if np.cross(x[1]-x[0], x[2]-x[0])[1] > 0 else x[::-1] for x in T]
    add('Cape', 'cloth', T, mirror=False); add('Cape inside', 'cloth', [[p - [0, .008, 0] for p in x][::-1] for x in T], mirror=False)
    e = [q[0] for q in cape] + cape[-1][1:] + [q[-1] for q in cape[-2::-1]]; add('Cape edge', 'cloth', strip(e, [p - [0, .008, 0] for p in e]), mirror=False, out=V(CF, 940, 560))
# ---------- arm
tube('Upper arm', 'dark', [r4((455, 796, 360), (500, 838, 360), (455, 880, 360), (410, 838, 360)), r4((500, 806, 450), (545, 845, 455), (505, 884, 455), (470, 845, 445)), r4((520, 815, 510), (556, 850, 512), (522, 884, 515), (490, 850, 508)), r4((534, 812, 560), (566, 848, 560), (536, 882, 565), (504, 845, 562))])
tube('Arm strap', 'leather', [r4((520, 808, 503), (562, 850, 498), (524, 890, 505), (486, 850, 510)), r4((524, 806, 526), (564, 850, 518), (528, 890, 526), (492, 850, 534))], lip=.08, toplip=.08)
er = [V(x, c, r) for x, c, r in ((566, 856, 481), (568, 880, 474), (564, 901, 484), (556, 911, 512), (556, 896, 543), (564, 871, 531), (558, 836, 508))]; ei = [p*[.96, 1, 1] for p in shrink(er, .8)]; pk = V(589, 873, 503)
em = [pk + (p-pk)*.5 + [.012, 0, 0] for p in er]
add('Elbow', 'metal', [[er[i], er[(i+1) % 7], pk] for i in range(7)], out=V(540, 873, 508)); add('Elbow side', 'metal low', strip(er, [p - [.05, 0, 0] for p in shrink(er, .8)], True), out=V(560, 873, 508))
g = [[r4((540, 803, 546), (594, 850, 530), (546, 898, 568), (507, 850, 566)), r4((546, 800, 588), (577, 836, 588), (548, 872, 602), (522, 838, 598))],
     [r4((545, 799, 564), (588, 842, 553), (552, 890, 583), (521, 842, 579)), r4((548, 797, 612), (575, 828, 612), (552, 858, 620), (529, 828, 616))],
     [r4((549, 790, 598), (592, 832, 581), (556, 872, 602), (520, 830, 607)), r4((550, 787, 624), (579, 822, 619), (556, 852, 636), (526, 822, 628)), r4((552, 787, 639), (587, 813, 651), (562, 852, 645), (534, 818, 634))],
     [r4((549, 790, 630), (577, 818, 634), (562, 846, 638), (540, 818, 630)), r4((553, 781, 664), (582, 806, 684), (572, 844, 678), (549, 812, 664))]]
for k, R in enumerate(g): tube('Gauntlet %d' % (k+1), 'metal', R, lip=.16, toplip=.16)
def sweep(name, path, hw, th):
    'a finger: path of (x, row), from col c-hw to c+hw'
    c, pts = path; rings = []; lean = np.linspace(4, -7, len(pts)); wide = np.linspace(hw, hw*.72, len(pts)); wide[1] = hw
    for i, (x, r) in enumerate(pts):
        a, b = pts[max(0, i-1)], pts[min(len(pts)-1, i+1)]; d = np.array([b[0]-a[0], b[1]-a[1]], float); d /= np.linalg.norm(d); n = np.array([-d[1], d[0]])*th*(1 if i < len(pts)-1 else .8)
        l, w = c+lean[i], wide[i]; rings.append([V(x+n[0], l-w, r+n[1]), V(x+n[0], l+w, r+n[1]), V(x-n[0], l+w*.8, r-n[1]), V(x-n[0], l-w*.8, r-n[1])])
    T = [t for A, B in zip(rings, rings[1:]) for q in [(A, B)] for t in [t for i in range(4) for t in quad(A[i], A[(i+1) % 4], B[(i+1) % 4], B[i])]]
    fixed = []
    for n, t in enumerate(T):
        k = n//8; ctr = (mid(rings[k])+mid(rings[k+1]))/2; nn = np.cross(t[1]-t[0], t[2]-t[0]); fixed.append(t if np.dot(nn, np.mean(t, axis=0)-ctr) >= 0 else t[::-1])
    e = rings[-1]; q = quad(*e); ctr = mid(rings[-2]); fixed += [t if np.dot(np.cross(t[1]-t[0], t[2]-t[0]), np.mean(t, axis=0)-ctr) >= 0 else t[::-1] for t in q]
    add(name, 'glove', fixed)
tube('Hand', 'glove', [r4((546, 788, 628), (566, 812, 628), (556, 842, 628), (534, 812, 628)), r4((550, 782, 666), (568, 808, 672), (562, 842, 668), (544, 808, 664)), r4((556, 780, 684), (570, 808, 688), (564, 840, 684), (552, 808, 680))], bottom=True)
for k, c in enumerate((784, 800, 816, 831)): sweep('Finger', (c, [(562, 676), (561, 692-k), (549, 706-k*1.5), (531, 711-k*2.5)]), 7.3, 7)
sweep('Thumb', (782, [(545, 646), (531, 658), (523, 671), (520, 686)]), 7, 8)
# ---------- leg
LEG = ((606, (434, 772), (470, 815), (430, 862), (394, 812)), (640, (440, 768), (477, 815), (436, 864), (396, 812)), (712, (452, 768), (480, 816), (446, 864), (404, 814)), (760, (453, 776), (478, 822), (450, 862), (416, 816)), (820, (456, 778), (481, 824), (454, 864), (424, 820)), (872, (460, 774), (492, 833), (457, 884), (422, 832)), (940, (464, 788), (486, 834), (458, 872), (432, 832)))
def leg(r, d, s=0):
    'a ring round the leg at row r, d wider, s rows lower on the outer side'
    R = r4(*[(*[np.interp(r, [q[0] for q in LEG], [q[k][j] for q in LEG]) for j in (0, 1)], r) for k in (1, 2, 3, 4)]); m = mid(R); return [p+(p-m)/np.linalg.norm(p-m)*d/PPM-[0, 0, s*(p[0]-m[0])*PPM/40/PPM] for p in R]
tube('Leg', 'dark', [leg(r, -4) for r in (680 if BEARER else 606, 760, 796, 830, 940)], top=True, bottom=True)
if BEARER:                                       # metal on the thigh and on the lower leg
    tube('Thigh', 'metal', [leg(r, d) for r, d in ((690, -1), (742, 2), (780, -1))])
    tube('Knee guard', 'metal low', [r4((459, 766, 832), (490, 824, 818), (455, 864, 814), (424, 816, 818)), r4((459, 769, 861), (488, 826, 840), (455, 866, 832), (425, 818, 840))], lip=.1)
    tube('Shin', 'metal', [r4((460, 786, 838), (488, 830, 826), (456, 882, 830), (425, 830, 830)), r4((461, 774, 896), (501, 838, 864), (458, 898, 868), (414, 835, 880)), r4((464, 788, 938), (488, 836, 924), (458, 874, 926), (431, 834, 926))])
else:
    for i, (a, b, s) in enumerate(((616, 672, 8), (660, 708, -10), (696, 744, 10), (733, 774, -6), (822, 858, -8), (847, 888, 10), (877, 918, -9), (907, 942, 5))): tube('Leg wrap %d' % (i+1), 'wrap', [leg(a, -2, -s*.5), leg(b, 4, s)]); add('Leg wrap %d hem' % (i+1), 'wrap low', strip(leg(b, 4, s), leg(b+2, -2, s), True), out=mid(leg(b-30, 0)))
tube('Knee', 'metal', [r4((452, 757, 759), (488, 816, 777), (453, 868, 784), (419, 815, 780)), r4((459, 744, 806), (498, 824, 797), (455, 874, 800), (416, 815, 800)), r4((459, 757, 838), (494, 824, 820), (455, 869, 816), (421, 815, 820))], toplip=.22, lip=.22)
tube('Ankle', 'metal', [r4((464, 786, 934), (489, 836, 930), (458, 878, 930), (430, 834, 930)), r4((470, 780, 959), (505, 838, 988), (458, 894, 992), (426, 836, 995))], lip=.12)
def sec(c, x0, x1, top, pk=.52): return [V(x, c, r) for x, r in ((x0, 1042), (x0+1, (1042+top)/2+4), (x0*.72+x1*.28, top+4), (x0*(1-pk)+x1*pk, top-2), (x0*.25+x1*.75, top+4), (x1-1, (1042+top)/2+4), (x1, 1042))]
def boot(name, secs, ends=()):
    T = [t for A, B in zip(secs, secs[1:]) for t in strip(A, B)]; c = mid([mid(s) for s in secs]); c = c*[1, 1, .5]
    for e in ends: T += [[secs[e][i], secs[e][i+1], V(0, 0, 1042)*[0, 0, 0] + np.array([mid(secs[e])[0], secs[e][0][1], 0])] for i in range(6)]
    add(name, 'metal', T, out=c)
    e = secs[-1]; add(name+' rim', 'metal rim', strip(e, [np.array([mid(e)[0]+(p[0]-mid(e)[0])*.86, p[1]+.004, p[2]*.88]) for p in e]))
boot('Heel', [sec(892, 436, 478, 1000), sec(870, 430, 490, 968), sec(806, 432, 502, 972)], (0,))
boot('Foot 1', [sec(822, 434, 502, 962), sec(786, 436, 508, 984)]); boot('Foot 2', [sec(800, 434, 508, 974), sec(764, 440, 514, 996)])
boot('Toe', [sec(780, 436, 514, 984, .62), sec(746, 438, 522, 997, .62), sec(718, 450, 514, 1018, .6)], (2,))
print('triangles', sum(len(t) for _, _, t in parts), 'parts', len(parts))

# ---------- paint: one tone for each facet from the picture and from the way the facet looks, a fine grain, light lines on sharp edges
lin = lambda c: np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4); srgb = lambda c: np.where(c <= .0031308, c*12.92, 1.055*np.clip(c, 0, None)**(1/2.4)-.055)
pic = Image.open(PIC).convert('RGB'); pic = pic.resize((2000, round(pic.height*2000/pic.width)), Image.LANCZOS); A = lin(np.asarray(pic)/255.); lum = A @ [.2126, .7152, .0722]
sat = (A.max(2)-A.min(2))/(A.max(2)+1e-3); blue = A[..., 2] > A[..., 0]*1.9
rgb_ = lambda s: lin(np.array([int(s[i:i+2], 16) for i in (1, 3, 5)])/255.); Y = lambda c: float(c @ [.2126, .7152, .0722])
MAT = {'metal': ('#8f9092', .29), 'metal low': ('#7f7e7b', .18), 'metal rim': ('#616059', .07), 'band': ('#85827d', .2), 'stud': ('#9d9a91', .32), 'straw': ('#c4984e', .31), 'wrap': ('#31353b', .05), 'wrap low': ('#15171a', .012), 'straw low': ('#6c4f2a', .06), 'band low': ('#5d554c', .1), 
       'cloth': ('#1d3b5c', .045), 'leather': ('#694327', .06), 'dark': ('#31353b', .036), 'glove': ('#74675a', .11), 'black': ('#26221c', .004)}
HUE = {k: tuple(rgb_(c)/Y(rgb_(c))) for k, (c, _) in MAT.items()}; BASE = {k: b for k, (_, b) in MAT.items()}
HUE['cloth'] = (.16, .56, 1.45); BASE['cloth'] = .078      # the blue of the leader of Luctarond; the other orders set their own
grey, warm = sat < .4, (sat > .55) & (A[..., 1] > A[..., 0]*.35)
CLASS = {'metal': grey, 'metal low': grey, 'band': grey, 'glove': grey, 'straw': warm}; HALF = {'metal': .17, 'metal low': .1, 'band': .1, 'glove': .1, 'straw': .27}
VIEW = ((np.array([0, -1, 0]), lambda q: 327+q[0]*PPM), (np.array([1, 0, 0]), lambda q: 800+q[1]*PPM), (np.array([0, 1, 0]), lambda q: 1262-q[0]*PPM), (np.array([-1, 0, 0]), lambda q: 1695-q[1]*PPM))
VIEW = (VIEW[0], (np.array([1, 0, 0]), lambda q: 800+q[1]*PPM), VIEW[2], (np.array([-1, 0, 0]), lambda q: 1695-q[1]*PPM))
rng = np.random.default_rng(5); norm = lambda t: (lambda n: n/np.linalg.norm(n))(np.cross(t[1]-t[0], t[2]-t[0]))
def tone(mat, t, n, name):
    u = .72 + .85*n[2] + .14*max(0, -n[1]) - .12*n[0] + rng.uniform(-.3, .3)*(mat in ('metal', 'metal low', 'glove', 'band')) + rng.uniform(-.12, .12); q = BASE[mat]*np.clip(u, .8 if mat == 'glove' else .3, 1.8)
    k = int(np.argmax([n @ d for d, _ in VIEW])); f = n @ VIEW[k][0]
    if mat in CLASS and f > .45:
        W_ = rng.dirichlet([1.2]*3, 60) @ t; r = np.clip((1025 - W_[:, 2]*PPM).astype(int), 0, A.shape[0]-1); c_ = np.clip(np.array([VIEW[k][1](p) for p in W_]).astype(int), 0, 1999); ok = CLASS[mat][r, c_] & (lum[r, c_] < .74)
        if ok.mean() > .5:
            p = np.median(lum[r, c_][ok])/HALF[mat]
            q = q**.45 * (BASE[mat]*np.clip(p, .3, 2.6))**.55
    if mat == 'straw': q = q**.28*BASE[mat]**.72      # the strands give the vest its tones, not the facets
    return float(np.clip(q, 0, .74))
# ---------- the color and the sign of the order
lin = lambda c: np.where(np.asarray(c)/255 <= .04045, np.asarray(c)/255/12.92, ((np.asarray(c)/255+.055)/1.055)**2.4)
def dye(c): c = lin(c); return c*np.interp(c @ (.2126, .7152, .0722), (0, .05, .3, .9), (1.25, 1.25, .76, .82))[..., None]
COLOR = dict(severast=(150, 38, 34), nagarast=(40, 37, 37), belisond=(132, 184, 220), tessalorn=(44, 70, 52), galbrond=(192, 170, 222), quintavorn=(116, 30, 44)).get(ORDER)
STEEL = dict(belisond=(52, 120, 175), galbrond=(84, 52, 124)).get(ORDER, COLOR)      # the sign on the breastplate
INK = dict(severast=(244, 224, 176), nagarast=(206, 208, 212), luctarond=(222, 220, 214), belisond=(24, 26, 34), tessalorn=(236, 228, 184), galbrond=(84, 52, 124), quintavorn=(248, 232, 170))[ORDER]
def star(u, v, hw, up, dn): a = np.abs(u)/hw; b_ = np.where(v > 0, v/up, -v/dn); f = 1 - a**.42 - b_**.42; gy, gx = np.gradient(f); return np.clip(f/(np.hypot(gx, gy)+1e-6) + .5, 0, 1)
CL_ = np.asarray(Image.open(CLOTHS % ORDER).convert('RGB')).astype(float)
if ORDER == 'tessalorn':                         # the stem runs down to the peak, without the cut foot
    y_, x_ = np.mgrid[866:900, 170:230]; CL_ = CL_.copy(); CL_[866:900, 170:230] = np.where((np.abs(x_-199.5) < (y_-885)*.8)[..., None], CL_[1000, 200], np.where((np.abs(x_-199.5) < 2)[..., None], (231, 216, 166), CL_[700, 20]))
if COLOR:
    HUE['cloth'] = tuple(dye(COLOR)/BASE['cloth'])
    m = dict(severast=lambda p: p[..., 1] > 130, nagarast=lambda p: p[..., 1] > 110, belisond=lambda p: p.max(-1) < 75, tessalorn=lambda p: p[..., 2] > 105, galbrond=lambda p: p[..., 1] < 115, quintavorn=lambda p: p.max(-1) < 62)[ORDER](CL_)
    if ORDER == 'galbrond': g_, _ = ndimage.label(m); m = g_ == g_[900:1140, 120:280].max()
    rw = np.nonzero(m.any(1))[0]; hw_ = max(200-np.nonzero(m.any(0))[0][0], np.nonzero(m.any(0))[0][-1]-199); MASK = m[rw[0]:rw[-1]+1, 200-hw_:200+hw_].astype('f4')
CL_ = ndimage.gaussian_filter(CL_, (1.6, 1.6, 0), mode='nearest')
SHIFT = dict(severast=-.147, nagarast=.147).get(ORDER, 0)      # the rays of these two meet beside the middle of the drawing: move the meeting point to the middle
def sign(u, v, w, h):
    'the sign of the order, at most w wide and h high, at u to the right and v up from its middle'
    if not COLOR: return star(u, v, w*.5, h*.5, h*.5)
    k = min(w/MASK.shape[1], h/MASK.shape[0]); u = u-SHIFT*k*MASK.shape[1]; d = k*DEN/PPM; z = Image.fromarray(MASK).resize((max(2, round(MASK.shape[1]*d)), max(2, round(MASK.shape[0]*d))), Image.BOX); z = np.clip(np.asarray(z)*1.5, 0, 1); H1, W1 = z.shape
    return ndimage.map_coordinates(z, [(-v/(k*MASK.shape[0])+.5)*H1-.5, (u/(k*MASK.shape[1])+.5)*W1-.5], order=1, cval=0)
faces = [(name, mat, t) for name, mat, T in parts for t in T]
edges = {}
for i, (_, _, t) in enumerate(faces):
    for e in range(3):
        key = tuple(sorted(tuple(np.round(t[(e+j) % 3]*2000).astype(int)) for j in (0, 1))); edges.setdefault(key, []).append((i, e))
N = [norm(t) for _, _, t in faces]; lit = np.zeros((len(faces), 3))
for L in edges.values():
    for i, e in L:
        m = faces[i][1]
        if m not in ('metal', 'metal low', 'band', 'glove'): continue
        o = [j for j, _ in L if j != i]
        if not o: lit[i, e] = 1; continue
        if any(faces[j][1] == 'metal rim' for j in o): lit[i, e] = 1; continue
        j = o[0]; ang = math.degrees(math.acos(np.clip(N[i] @ N[j], -1, 1))); convex = np.dot(N[i], faces[j][2].mean(0)-faces[i][2].mean(0)) < 0
        if convex and ang > 16: lit[i, e] = min(1, (ang-16)/22)
SZ, DEN = 2048, 560; tex = np.zeros((SZ, SZ, 3)); order_ = []
for i, (_, _, t) in enumerate(faces):
    l = [np.linalg.norm(t[(e+1) % 3]-t[e]) for e in range(3)]; e = int(np.argmax(l)); a, b_, c = t[e], t[(e+1) % 3], t[(e+2) % 3]; w = l[e]; ux = (b_-a)/w; x = (c-a) @ ux; h = np.linalg.norm(c-a-ux*x); order_.append((h, i, e, w, x))
order_.sort(key=lambda s: -s[0])
def pack(den):
    x = y = 0; row = 0; out = []
    for h, i, e, w, cx in order_:
        W_, H_ = math.ceil(w*den)+9, math.ceil(h*den)+9
        if x+W_ > SZ: x = 0; y += row; row = 0
        out.append((i, e, x, y, w, h, cx, W_, H_)); x += W_; row = max(row, H_)
    return out, y+row
while pack(DEN)[1] > SZ: DEN -= 10
print('pixels a meter', DEN); UV = {}
g1 = np.asarray(Image.fromarray(rng.normal(size=(64, 64)).astype('f4')).resize((SZ, SZ), Image.BICUBIC)); g2 = np.asarray(Image.fromarray(rng.normal(size=(700, 700)).astype('f4')).resize((SZ, SZ), Image.BICUBIC))
for i, e, x, y, w, h, cx, W_, H_ in pack(DEN)[0]:
    name, mat, t = faces[i]; n = N[i]; a, b_, c = t[e], t[(e+1) % 3], t[(e+2) % 3]; ux = (b_-a)/w; uy = (c-a-ux*cx)/h
    yy, xx = np.mgrid[y:y+H_, x:x+W_]; px, py = (xx-x-4+.5)/DEN, (yy-y-4+.5)/DEN; Q = a + px[..., None]*ux + py[..., None]*uy; q = tone(mat, t, n, name)
    col = q*(1 + .035*g1[yy, xx] + .03*g2[yy, xx])[..., None]*np.array(HUE[mat])
    d = [py, None, None]; d[1] = ((w-px)*h - py*(w-cx))/math.hypot(h, w-cx); d[2] = (px*h - py*cx)/math.hypot(h, cx)
    for j in range(3):
        s = lit[i, (e+j) % 3]
        if s and mat in ('metal', 'metal low', 'band'): g_ = np.clip(1.5 - d[j]*DEN/1.15, 0, 1)*s*.75; col = col*(1-g_[..., None]) + g_[..., None]*np.clip(max(q*1.7, .2), 0, .74)*np.array(HUE[mat])
    X_, C_, R_ = Q[..., 0]*PPM, Q[..., 1]*PPM+CL, GROUND-Q[..., 2]*PPM
    if COLOR and mat == 'cloth': s_ = (q/BASE['cloth'])**.6 if lin(COLOR).mean() > .2 else q/BASE['cloth']; col = col*s_/(q/BASE['cloth'])
    if not COLOR and name.startswith('Front cloth') and n[1] < -.5:      # the star of the leader, above the tears
        m = (star(X_, 735-R_, 46, 84, 106) if PARADE else star(X_, 716-R_, 38, 62, 76))[..., None]; sh = np.where((X_ < 0) ^ (R_ > (735 if PARADE else 716)), 1, .84); col = col*(1-m) + m*np.array((.72, .70, .66))*sh[..., None]
    if COLOR and name.startswith('Front cloth'):
        f_ = np.stack([ndimage.map_coordinates(CL_[..., j], [(R_-562)/360*CL_.shape[0]-.5, (X_/46*.5+.5)*CL_.shape[1]-.5], order=1, mode='nearest') for j in range(3)], -1); col = dye(f_)*np.clip(q/BASE['cloth'], .45, 1.4)**.6*(1 + .035*g1[yy, xx] + .03*g2[yy, xx])[..., None]
    if mat == 'straw':                           # straight strands in sheaves that lean together; short dark wedges between them, no lines over the full length
        if name.startswith('Rush thigh'): a_ = np.arctan2(np.abs(X_)-78, -(C_-817))/(2*math.pi)*16; sw, lo, hi, sec = 14, 620, 780, np.full(X_.shape, 10)
        elif name.startswith('Rush sleeve'): a_ = np.arctan2(np.abs(X_)-140, -(C_-857))/(2*math.pi)*38; sw, lo, hi, sec = 8, 394, 449, np.full(X_.shape, 9)
        elif name.startswith('Collar'): a_ = np.arctan2(X_, -(C_-810))/(2*math.pi)*NS; sw, lo, hi, sec = 12, 318, 385, np.full(X_.shape, 8)
        elif name.startswith('Rush tier'): a_ = np.arctan2(X_, -(C_-810))/(2*math.pi)*NS; sw = 20; sec = np.full(X_.shape, 5+int(name[10])); lo, hi = (545, 590) if name[10] == '1' else (580, 640)
        else: a_ = np.arctan2(X_, -(C_-810))/(2*math.pi)*NS; sw = 17; sec = np.digitize(R_, (475, 510, 544)); lo, hi = np.take((335, 475, 510, 544), sec), np.take((475, 510, 544, 560), sec)
        H = lambda a, b=0: np.modf(np.abs(np.sin(a*12.9898+b*78.233)*43758.5453))[0]
        f = np.clip((R_-lo)/(hi-lo), 0, 1); a_ = np.mod(a_, NS) + .42*np.sin(a_*.9+sec*2.1)*(f-.5); i_ = np.floor(a_); f_ = a_-i_; near = np.round(a_); e_ = np.abs(a_-near)*sw
        up = H(near, sec+3) > .45; far = np.where(up, f, 1-f)*(hi-lo)/np.clip((.35+.75*H(near+.3, sec))*np.minimum(hi-lo, 110), 14, None); wedge = (2.2+2.2*H(near, sec))*np.clip(1-far, 0, 1)
        g_ = np.floor(f_*4); thin = np.abs(f_*4-np.round(f_*4))/4*sw; tl = H(i_*4+np.round(f_*4), sec+1)
        m = (.8+.36*H(i_, sec))*(.9+.2*H(i_*4+g_, sec))*(1+.1*np.sin(f*3.1)-.05)*(1-.74*np.clip(wedge-e_+.4, 0, 1))*(1-.3*np.clip(.55-thin, 0, 1)*(np.abs(f-tl) < .4)); col = col*m[..., None]*(1+np.array((.03, 0, -.12))*(H(i_*4+g_, sec+7)-.5)[..., None]*2)
    if name.startswith('Leg wrap'): v_ = R_ + (3 if int(name[9:].split()[0].split('.')[0]) % 2 else -3)*X_/40; col = col*(1+.1*np.sin(v_*1.9+np.sin(X_*.13)*1.5)*np.sin(v_*.83+1))[..., None]
    if name == 'Cape' and n[1] > .2:
        m = (sign(-X_, 556-R_, 150, 168) if COLOR else star(-X_, 556-R_, 75, 112, 146))[..., None]; sh = np.ones(X_.shape) if COLOR else np.where((X_ > 0) ^ (R_ > 556), 1, .84); col = col*(1-m) + m*dye(INK)*sh[..., None]
    if ORDER == 'galbrond' and name == 'Cape':   # the purple border of the coat of arms
        o_ = [(q[-1][0]*PPM, GROUND-q[-1][2]*PPM) for q in cape[:-1]] + [(0, GROUND-cape[-1][3][2]*PPM)]; ds = np.full(X_.shape, 1e9)
        for (x1, y1), (x2, y2) in zip(o_, o_[1:]):
            px_, py_ = np.abs(X_)-x1, R_-y1; l2 = (x2-x1)**2+(y2-y1)**2; h_ = np.clip((px_*(x2-x1)+py_*(y2-y1))/l2, 0, 1); ds = np.minimum(ds, np.hypot(px_-h_*(x2-x1), py_-h_*(y2-y1)))
        m = np.clip(4.5-np.abs(ds-13)+.5, 0, 1)[..., None]; col = col*(1-m) + m*dye(INK)*np.clip(q/BASE['cloth'], .5, 1.4)**.6
    if BEARER and name.startswith('Bevor') and 'rim' not in name:
        m = np.zeros(X_.shape, bool)
        for dx, r in ((12, 290), (22, 289), (31, 288), (38, 285), (13, 304), (23, 302), (32, 299)): m |= np.abs(np.abs(X_)-dx)/2.1 + np.abs(R_-r)/3.6 < 1
        col = np.where(m[..., None], .02, col)
    if name == 'Breastplate' or name == 'Breastplate.R':
        if COLOR: m = sign(X_, 438-R_, 82, 90)[..., None]; col = col*(1-m) + m*dye(STEEL)*np.clip(q/BASE['metal'], .6, 1.4)      # size, place and color of the leader
        else: m = star(X_, 432-R_, 53, 54, 73)[..., None]; sh = np.where(R_ < 432, 1.25, .8)*np.where(X_ < 0, 1.08, .92); col = col*(1-m) + m*.075*np.array(HUE['cloth'])*sh[..., None]
    if name == 'Sign plate.R' and n[0] < -.3:
        m = sign(861-C_, 405-R_, 52, 48)[..., None] if COLOR else star(C_-861, 405-R_, 21, 21, 23)[..., None]; col = col*(1-m) + m*(dye(STEEL)*np.clip(q/BASE['metal'], .6, 1.1)*.6 if COLOR else .075*np.array(HUE['cloth']))
    if mat in ('metal', 'metal low'): col = col*(1+np.array((.035, 0, -.05))*math.sin(i*2.7+n[2]*3))
    tex[y:y+H_, x:x+W_] = col
    uv = np.zeros((3, 2)); uv[e] = (x+4, y+4); uv[(e+1) % 3] = (x+4+w*DEN, y+4); uv[(e+2) % 3] = (x+4+cx*DEN, y+4+h*DEN); UV[i] = uv/SZ
Image.fromarray((srgb(np.clip(tex, 0, 1))*255).round().astype('u1')).save(OUT+'/paint.png')
bpy.ops.wm.read_factory_settings(use_empty=True); D = bpy.data; col_ = bpy.context.scene.collection
m = D.materials.new('painted'); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .95; bs.inputs['Specular IOR Level'].default_value = .1
tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = D.images.load(OUT+'/paint.png'); tn.image.pack(); m.node_tree.links.new(tn.outputs[0], bs.inputs['Base Color'])
NAME = ('swordbearer' if BEARER else 'knight') + ('' if ORDER == 'tessalorn' else '-'+ORDER) + ('-parade' if PARADE else ''); root = D.objects.new('Knight', None); col_.objects.link(root); i = 0
for name, mat, T in parts:
    me = D.meshes.new(name); me.from_pydata([tuple(p) for t in T for p in t], [], [(3*k, 3*k+1, 3*k+2) for k in range(len(T))]); uv = me.uv_layers.new(name='paint')
    for k in range(len(T)):
        for j in range(3): uv.data[3*k+j].uv = (UV[i][j][0], 1-UV[i][j][1])
        i += 1
    me.materials.append(m); o = D.objects.new(name, me); col_.objects.link(o); o.parent = root
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/'+NAME+'.blend', compress=True); bpy.ops.export_scene.gltf(filepath=OUT+'/'+NAME+'.glb')
