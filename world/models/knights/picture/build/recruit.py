# The recruit of an order, from Nico's picture of the recruit: each facet of the model is a facet of the paint.
import bpy, math, sys, random
import numpy as np
from scipy import ndimage
from mathutils import Vector
from PIL import Image
# python3 recruit.py <out folder> [order]: the order gives the color of the armband
OUT = sys.argv[1]; ORDER = sys.argv[2] if len(sys.argv) > 2 else 'tessalorn'
CF, CL, GROUND, PPM = 0.0, 1000.0, 1043.0, 525.0   # x from the middle of the body, c from front to back, r down, in pixels of the picture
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
U = V
def rnd(a, h, f, b, p=.82):
    s, c = math.sin(a), math.cos(a); return math.copysign(abs(s)**p, s)*h if abs(s) > 1e-6 else 0., (f+b)/2-math.copysign(abs(c)**p, c)*(b-f)/2
def ring(r, h, f, b, n=18, front=0, back=0, p=.82):
    'front and back: how much lower the ring is there than at the sides'
    R = []
    for a in np.linspace(0, 2*math.pi, n+1)[:-1]: x, c = rnd(a, h, f, b, p); k = math.cos(a); R.append(U(x, c, r+(front if k > 0 else back)*k*k))
    return R
# ---------- iron hat, lower at the back
def hat(r, h, f, b, tilt, n=12): R = ring(r, h, f, b, n, p=.95); return [p-[0, 0, tilt*((p[1]*PPM+CL)-(f+b)/2)/((b-f)/2)/PPM] for p in R]
H = [hat(*q) for q in ((132, 16, 984, 1016, 0), (143, 40, 962, 1040, 2), (165, 57, 945, 1058, 5), (196, 65, 936, 1067, 8))]
B1, B2 = hat(213, 115, 880, 1115, 11), hat(218, 112, 883, 1112, 11)
tube('Iron hat', 'metal', H, mirror=False, top=True); add('Iron hat brim', 'metal', strip(H[-1], B1, True), mirror=False, out=V(0, 1000, 300)); add('Iron hat edge', 'metal low', strip(B1, B2, True), mirror=False, out=V(0, 1000, 215))
add('Iron hat under', 'metal low', strip(B2, hat(206, 60, 941, 1062, 8), True), mirror=False, out=V(0, 1000, 20))
# ---------- head: one skin, the eyes and the mouth lie on it
ROWS = (198, 216, 238, 246, 256, 267, 279, 285)
FX = [[round(x*1.08, 1) for x in q] for q in ((0, 10, 22, 34, 43, 46), (0, 9, 21, 33, 43, 46), (0, 8, 20, 32, 42, 45), (0, 8, 19, 31, 41, 44), (0, 8, 17, 29, 39, 43), (0, 8, 15, 25, 35, 40), (0, 7, 13, 21, 29, 35), (0, 6, 11, 17, 25, 30))]
FC = [[c+267 for c in q] for q in ((676, 677, 680, 690, 706, 732), (675, 681, 685, 690, 708, 732), (660, 673, 680, 688, 708, 733), (669, 672, 678, 689, 709, 733), (666, 669, 675, 688, 710, 734), (669, 671, 677, 690, 712, 735), (669, 671, 679, 693, 715, 738), (680, 682, 690, 704, 722, 742))]
G = [[V(x, c, r) for x, c in zip(X_, C_)] for X_, C_, r in zip(FX, FC, ROWS)]; inh = V(0, 1007, 240)
add('Head', 'skin', sum([strip(a, b) for a, b in zip(G, G[1:])], []), out=inh)
def on(x, r, d=1.2):
    x *= 1.05; k = [np.interp(x, X_, C_) for X_, C_ in zip(FX, FC)]; return V(x, np.interp(r, ROWS, k)-d, r)
fan = lambda P: [[P[0], P[i], P[i+1]] for i in range(1, len(P)-1)]
add('Eye', 'white', fan([on(*p) for p in ((17, 218), (22, 213.5), (32, 213), (39, 217), (32, 221), (22, 221.5))]), out=inh)
add('Iris', 'hair', fan([on(*p, 1.8) for p in ((24, 213), (30, 212.5), (32, 216.5), (30, 221), (24.5, 221.5), (22.5, 217))]), out=inh)
add('Lid', 'hair', strip([on(*p, 2) for p in ((16, 217), (22, 211.5), (32, 211), (40, 216))], [on(*p, 2) for p in ((17, 218.5), (22, 213.8), (32, 213.3), (39, 217.5))]), out=inh)
add('Brow', 'hair', strip([on(*p, 2) for p in ((12, 207), (19, 205), (27, 204), (34, 205), (41, 207.5))], [on(*p, 2) for p in ((12, 210), (19, 208), (27, 207), (34, 207.5), (40, 209))]), out=inh)
add('Mouth', 'lip', strip([on(*p, 1.5) for p in ((0, 254), (6, 253), (15, 256))], [on(*p, 2.2) for p in ((0, 256.5), (7, 256.5), (15, 256.4))]) + strip([on(*p, 2.2) for p in ((0, 256.5), (7, 256.5), (15, 256.4))], [on(*p, 1.2) for p in ((0, 261), (7, 260), (14, 257.2))]), out=inh)
tube('Neck', 'skin', [[V(math.sin(a)*w, c0-math.cos(a)*d, r) for a in np.linspace(0, 2*math.pi, 9)[:-1]] for r, w, c0, d in ((258, 30, 1008, 32), (292, 31, 1006, 34), (322, 40, 1006, 44))], mirror=False)
# ---------- hair: short, cut straight
HX = ((49, 984), (55, 1002), (56, 1030), (44, 1051), (24, 1059), (0, 1061)); HZ = ((51, 984), (59, 1003), (61, 1036), (49, 1063), (27, 1072), (0, 1074))
M1, M2 = [[V(x, c, r+(0 if r < 210 else (0, 3, 0, 3, 1, 3)[i])) for i, (x, c) in enumerate(q)] for q, r in ((HX, 206), (HZ, 264))]; ih = V(0, 1015, 235)
add('Hair', 'hair', strip(M1, M2), out=ih); add('Hair front', 'hair', strip([M1[0], M2[0]], [V(44, 1000, 206), V(40, 1000, 262)]), out=V(20, 1060, 235)); add('Hair under', 'hair', [[a, b, V(0, 1030, 262)] for a, b in zip(M2, M2[1:])], out=V(0, 1020, 200))
# ---------- vest of rushes with narrow metal bands, as the knight
NS = 26
VEST = ((287, 58, 944, 1052, 30, 0), (299, 94, 932, 1074, 26, 0), (330, 97, 916, 1088, 13, 0), (380, 97, 905, 1094, 0, 0), (412, 98, 902, 1092, -10, -2), (437, 93, 906, 1086, -24, -6), (458, 96, 902, 1086, -12, -3), (482, 87, 906, 1078, 0, 0), (519, 88, 905, 1074, 14, 1), (530, 90, 903, 1074, 8, 0))
def rush(r, h, f, b, fr, bk):
    R = ring(r, h, f, b, NS, 0 if r < 340 else fr, bk); m = mid(R); k = np.linspace(0, 2*math.pi, NS+1)[:-1]; k = np.maximum(0, 1-np.minimum(k, 2*math.pi-k)/1.15)*(r < 340)
    return [m+(p-m)*[1-.022*(i % 2), 1-.03*(i % 2), 1]-[0, 0, fr*k[i]/PPM] for i, p in enumerate(R)]
VR = [rush(*v) for v in VEST]; tube('Vest', 'straw', VR, mirror=False)
def yoke():                                      # the rushes over the shoulders: they lie on the vest, with a V and loose ends in front
    g = np.random.default_rng(8); k = np.linspace(0, 2*math.pi, NS+1)[:-1]; k = np.maximum(0, 1-np.minimum(k, 2*math.pi-k)/1.0); ax = mid(VR[3])
    def at(i, s, o): j = min(int(s), 4); p = VR[j][i]*(1-s+j)+VR[j+1][i]*(s-j); d = (p-ax)*[1, 1, 0]; d = d/np.linalg.norm(d); return p + d*(o+(1.6 if i % 2 else 0))/PPM + [0, 0, (2/PPM if s == 0 else 0)]
    low = [.95+.75*k[i]+g.uniform(-.06, .12) for i in range(NS)]; A, B, C_, D = [[at(i, s(i), o) for i in range(NS)] for s, o in ((lambda i: 0, 3), (lambda i: .6, 4), (lambda i: (.6+low[i])/2+.1, 5), (lambda i: low[i], 7))]
    tube('Collar', 'straw', [A, B, C_, D], mirror=False); tube('Collar end', 'straw low', [D, [at(i, low[i]-.03, -2) for i in range(NS)]], mirror=False); add('Collar top', 'straw low', strip(A, [at(i, 0, -6)+[0, 0, -.002] for i in range(NS)], True), mirror=False, out=ax)
yoke()
BANDS = ((437, 97, 901, 1091, -24, -6, 'band'), (482, 91, 901, 1083, 0, 0, 'band'), (519, 92, 900, 1079, 14, 1, 'band'))
for k, (r, h, f, b, fr, bk, mt) in enumerate(BANDS): tube('Metal band %d' % (k+1), mt, [ring(r+d, h, f, b, 16, fr, bk) for d in (-6.5, 6.5)], mirror=False, lip=.05, toplip=.05)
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
    slats(name, path(*top), path(*low), n, seed, out=U(0, 995, 560))
tier('Rush tier 1', (524, 91, 903, 1076, 10, 0, 32), (566, 104, 901, 1086, 8, 0, 42), 12, 3); tier('Rush tier 2', (556, 100, 905, 1082, 6, 0, 40), (600, 117, 899, 1096, 18, 14, 54), 13, 4)
add('Cross strap', 'leather', quad(V(0, 898, 536), V(24, 898, 533), V(50, 902, 572), V(40, 901, 580)) + quad(V(0, 897, 538), V(40, 900, 578), V(28, 901, 584), V(0, 898, 556)), out=V(0, 1000, 560))
# ---------- shirt: body, long sleeves
tube('Shirt collar', 'linen', [ring(284, 46, 957, 1048, 12, 16, 0), ring(300, 60, 946, 1058, 12, 22, 0)], mirror=False, toplip=.12)
hem = lambda R: [p-[0, 0, (7*math.sin(1+i*1.7)+5*(i % 2))/PPM] for i, p in enumerate(R)]
def skirt(r, h, f, b): R = ring(r, h, f, b, 16, p=.9); m = mid(R); return [m+(p-m)*(1-.05*(i % 2)*(r > 560)) for i, p in enumerate(R)]
SK = [skirt(528, 84, 912, 1070), skirt(606, 106, 905, 1084), hem(skirt(684, 121, 903, 1089))]; tube('Shirt', 'linen', SK, mirror=False); inn = [[mid(R)+(p-mid(R))*[.97, .97, 1] for p in R] for R in SK]
add('Shirt inside', 'linen low', [t[::-1] for t in orient(sum([strip(a, b, True) for a, b in zip(inn, inn[1:])], []), inn)], mirror=False); add('Shirt edge', 'linen low', strip(SK[-1], inn[-1], True), mirror=False, out=V(0, 1000, 500))
SL = (((98, 986), (121, 1018), (98, 1050), (78, 1018), 303, 11), ((119, 974), (146, 1018), (119, 1062), (96, 1018), 338, 5), ((128, 982), (159, 1022), (131, 1064), (99, 1022), 410, 3), ((136, 986), (171, 1027), (142, 1066), (106, 1027), 478, 2), ((144, 978), (178, 1018), (150, 1062), (114, 1018), 530, 2), ((158, 962), (187, 996), (162, 1032), (132, 996), 604, 2))
sl = [r4(*[(*p, q[4]+k) for p, k in zip(q[:4], (0, q[5], 0, -q[5]))]) for q in SL]; tube('Sleeve', 'linen', sl, top=True); add('Sleeve hem', 'linen low', strip(sl[-1], shrink(sl[-1], .7, 5), True), out=V(155, 1000, 560))
def at(r, k):                                    # a ring round the sleeve at row r, k times as wide
    rr = [q[4] for q in SL]; j = min(max(int(np.searchsorted(rr, r))-1, 0), len(rr)-2); t = (r-rr[j])/(rr[j+1]-rr[j]); R = [a*(1-t)+b*t for a, b in zip(sl[j], sl[j+1])]; c = mid(R); return [c+(p-c)*[k, k, 1] for p in R]
n_ = len(parts); tube('Armband', 'cloth', [at(390, 1.06), at(408, 1.1), at(427, 1.06)], lip=.08, toplip=.08)
kn = at(412, 1.1)[2]; add('Armband knot', 'cloth', [[kn+np.array(d)/PPM for d in q] for q in (((0, -5, 8), (10, 0, 2), (2, -7, -10)), ((0, -5, 8), (2, -7, -10), (-8, 0, 0)), ((2, -2, -4), (12, -4, -30), (1, -5, -26)), ((0, -2, -4), (-2, -5, -24), (-11, -3, -32)))])
parts[n_:] = [p for p in parts[n_:] if not p[0].endswith('.R')]      # on the left arm
# the elbow guard of the knight, on a strap
tube('Arm strap', 'leather', [at(480, 1.05), at(500, 1.05)], lip=.08, toplip=.08)
er = [V(x-393, c+168, r-16) for x, c, r in ((566, 856, 481), (568, 880, 474), (564, 901, 484), (556, 911, 512), (556, 896, 543), (564, 871, 531), (558, 836, 508))]; pk = V(583-393, 873+168, 503-16)
add('Elbow guard', 'metal', [[er[i], er[(i+1) % 7], pk] for i in range(7)], out=V(150, 1041, 492)); add('Elbow guard side', 'metal low', strip(er, [p-[.04, 0, 0] for p in shrink(er, .85)], True), out=V(165, 1041, 492))
# ---------- hands, a leather glove on the sword hand
M_ = lambda x, c, r: (x+15, c+256, r+23)
tube('Hand', 'skin', [r4(*[M_(*p) for p in q]) for q in (((145, 717, 575), (159, 737, 575), (147, 759, 575), (133, 738, 575)), ((146, 702, 612), (163, 724, 612), (150, 748, 612), (133, 726, 612)), ((146, 692, 648), (160, 718, 650), (150, 746, 648), (137, 720, 648)))], bottom=True)
def sweep(name, path, hw, th, mat):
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
    add(name, mat, fixed)
for k, c in enumerate((698, 712, 726, 739)): sweep('Finger', (c+256, [(163, 668), (163, 688-k), (157, 706-k), (147, 720-k*2)]), 7, 6.6, 'skin')
sweep('Thumb', (692+256, [(158, 641), (146, 658), (139, 674), (140, 688)]), 6.6, 7.4, 'skin')
n_ = len(parts); tube('Glove cuff', 'glove', [at(578, 1.12), at(604, 1.02), r4(*[M_(*p) for p in ((145, 712, 592), (162, 736, 592), (148, 763, 592), (130, 738, 592))])], toplip=.12); parts[n_:] = [p for p in parts[n_:] if p[0].endswith('.R')]
parts = [(n, 'glove' if n.startswith(('Hand', 'Finger', 'Thumb')) and n.endswith('.R') else m, T) for n, m, T in parts]
# ---------- leg: wraps of cloth, a guard on the knee, leather boots
LEG = ((660, 60, 990, 46, 54), (720, 68, 992, 42, 52), (780, 77, 991, 37, 46), (830, 80, 1001, 36, 42), (875, 82, 1012, 37, 45), (940, 86, 1012, 28, 37), (1000, 88, 1010, 25, 34))
def leg(r, d, s=0):
    x, c, w, h = (np.interp(r, [q[0] for q in LEG], [q[k] for q in LEG]) for k in (1, 2, 3, 4)); R = r4((x, c-h-d, r), (x+w+d, c, r), (x, c+h+d, r), (x-w-d, c, r)); return [p-[0, 0, s*(p[0]*PPM-x)/40/PPM] for p in R]
tube('Leg', 'dark', [leg(r, -4) for r in (640, 790, 815, 840, 1000)], top=True)
for i, (a, b, s) in enumerate(((664, 712, 7), (702, 744, -9), (733, 774, 8), (764, 804, -5), (826, 862, -7), (852, 892, 9), (881, 922, -8), (912, 956, 6))): tube('Leg wrap %d' % (i+1), 'wrap', [leg(a, -2, -s*.5), leg(b, 4, s)]); add('Leg wrap %d hem' % (i+1), 'wrap low', strip(leg(b, 4, s), leg(b+2, -2, s), True), out=mid(leg(b-30, 0)))
tube('Knee strap', 'leather', [leg(800, 2.5), leg(820, 2.5)], lip=.1, toplip=.1)
kn = [V(p[0], p[1]+8, p[2]) for p in ((79, 934, 764), (110, 946, 774), (129, 976, 806), (113, 956, 840), (82, 946, 856), (51, 956, 840), (31, 976, 806), (48, 946, 774))]; kp = V(80, 928, 806); km = [kp+(p-kp)*.7-[0, .022, 0] for p in kn]; kc = V(80, 1000, 808)
add('Knee guard', 'metal', strip(kn, km, True) + [[km[i], km[(i+1) % 8], kp-[0, .012, 0]] for i in range(8)], out=kc); add('Knee guard side', 'metal low', strip(kn, [p+(kc-p)*.18 for p in kn], True), out=V(80, 940, 808))
tube('Boot shaft', 'leather', [leg(944, 5), leg(1004, 8)], toplip=.15)
SEC = ((1050, 68, 110, 1000), (1030, 62, 117, 982), (985, 60, 122, 974), (950, 64, 131, 1000), (922, 71, 139, 1016), (906, 82, 134, 1026))
def sec(c, d=0):
    x0, x1, t = (np.interp(-c, [-q[0] for q in SEC], [q[k] for q in SEC]) for k in (1, 2, 3)); lo = GROUND; return [V(x, c, r) for x, r in ((x0, lo), (x0+1, (lo*.5+t*.5)), (x0*.72+x1*.28, t+3), (x0*.5+x1*.5, t), (x0*.25+x1*.75, t+5), (x1-1, lo*.5+t*.5+2), (x1, lo))]
secs = [sec(q[0]) for q in SEC]; fc = mid([mid(s) for s in secs])*[1, 1, .3]
add('Boot', 'leather', sum([strip(a, b) for a, b in zip(secs, secs[1:])], []) + [[secs[e][i], secs[e][i+1], V(mid(secs[e])[0]*PPM, SEC[e][0], GROUND)] for e in (0, -1) for i in range(6)], out=fc)
print('triangles', sum(len(t) for _, _, t in parts), 'parts', len(parts))

# ---------- paint: one tone for each facet, a fine grain, light lines on the edges of the iron
lin = lambda c: np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4); srgb = lambda c: np.where(c <= .0031308, c*12.92, 1.055*np.clip(c, 0, None)**(1/2.4)-.055)
rgb_ = lambda s: lin(np.array([int(s[i:i+2], 16) for i in (1, 3, 5)])/255.); Y = lambda c: float(c @ [.2126, .7152, .0722])
MAT = {'metal': ('#8f9092', .26), 'metal low': ('#7f7e7b', .1), 'metal rim': ('#7f7e7b', .2), 'band': ('#85827d', .2), 'straw': ('#c4984e', .31), 'straw low': ('#6c4f2a', .06), 'linen': ('#c9b698', .46), 'linen low': ('#8a7860', .16), 'wrap': ('#31353b', .05), 'wrap low': ('#15171a', .012), 'dark': ('#31353b', .036),
       'skin': ('#a5673f', .19), 'lip': ('#8c4b36', .1), 'white': ('#cfc4b2', .45), 'hair': ('#3d281d', .024), 'leather': ('#6e4a33', .075), 'glove': ('#3f3029', .03), 'cloth': ('#1d3b5c', .045)}
HUE = {k: tuple(rgb_(c)/Y(rgb_(c))) for k, (c, _) in MAT.items()}; BASE = {k: b for k, (_, b) in MAT.items()}
HUE['cloth'] = (.16, .56, 1.45); BASE['cloth'] = .078      # the blue of the leader of Luctarond; the other orders set their own
rng = np.random.default_rng(5); norm = lambda t: (lambda n: n/np.linalg.norm(n))(np.cross(t[1]-t[0], t[2]-t[0]))
CALM = {'straw': .28, 'skin': .4, 'hair': .9, 'white': 0, 'lip': .3}   # how much the facets differ
def tone(mat, t, n, name):
    u = .78 + .6*n[2] + .14*max(0, -n[1]) - .1*n[0] + rng.uniform(-.25, .25)*(mat in ('metal', 'hair', 'fur', 'leather')) + rng.uniform(-.1, .1); return float(np.clip(BASE[mat]*np.clip(u, .35, 1.7)**CALM.get(mat, 1), 0, .74))
lin = lambda c: np.where(np.asarray(c)/255 <= .04045, np.asarray(c)/255/12.92, ((np.asarray(c)/255+.055)/1.055)**2.4)
def dye(c): c = lin(c); return c*np.interp(c @ (.2126, .7152, .0722), (0, .05, .3, .9), (1.25, 1.25, .76, .82))[..., None]
COLOR = dict(severast=(150, 38, 34), nagarast=(40, 37, 37), belisond=(132, 184, 220), tessalorn=(44, 70, 52), galbrond=(192, 170, 222), quintavorn=(116, 30, 44)).get(ORDER)
STEEL = dict(belisond=(52, 120, 175), galbrond=(84, 52, 124)).get(ORDER, COLOR)      # the sign on the breastplate
HUE['cloth'] = tuple(dye(COLOR or (30, 58, 92))/BASE['cloth'])
faces = [(name, mat, t) for name, mat, T in parts for t in T]
edges = {}
for i, (_, _, t) in enumerate(faces):
    for e in range(3):
        key = tuple(sorted(tuple(np.round(t[(e+j) % 3]*2000).astype(int)) for j in (0, 1))); edges.setdefault(key, []).append((i, e))
N = [norm(t) for _, _, t in faces]; lit = np.zeros((len(faces), 3))
for L in edges.values():
    for i, e in L:
        m = faces[i][1]
        if m not in ('metal', 'skin'): continue
        o = [j for j, _ in L if j != i]
        if not o: lit[i, e] = 1; continue
        if any(faces[j][1] == 'metal low' for j in o): lit[i, e] = 1; continue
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
        if s and mat == 'metal': g_ = np.clip(1.5 - d[j]*DEN/1.15, 0, 1)*s*.75; col = col*(1-g_[..., None]) + g_[..., None]*np.clip(max(q*1.7, .2), 0, .74)*np.array(HUE[mat])
    X_, C_, R_ = Q[..., 0]*PPM, Q[..., 1]*PPM+CL, GROUND-Q[..., 2]*PPM
    if mat == 'straw':                           # straight strands in sheaves that lean together; short dark wedges between them, no lines over the full length
        if name.startswith('Collar'): a_ = np.arctan2(X_, -(C_-1000))/(2*math.pi)*NS; sw, lo, hi, sec = 12, 296, 350, np.full(X_.shape, 8)
        elif name.startswith('Rush tier'): a_ = np.arctan2(X_, -(C_-1000))/(2*math.pi)*NS; sw = 20; sec = np.full(X_.shape, 5+int(name[10])); lo, hi = (530, 572) if name[10] == '1' else (560, 618)
        else: a_ = np.arctan2(X_, -(C_-1000))/(2*math.pi)*NS; sw = 17; sec = np.digitize(R_, (437, 482, 519)); lo, hi = np.take((305, 437, 482, 519), sec), np.take((437, 482, 519, 535), sec)
        H = lambda a, b=0: np.modf(np.abs(np.sin(a*12.9898+b*78.233)*43758.5453))[0]
        f = np.clip((R_-lo)/(hi-lo), 0, 1); a_ = np.mod(a_, NS) + .42*np.sin(a_*.9+sec*2.1)*(f-.5); i_ = np.floor(a_); f_ = a_-i_; near = np.round(a_); e_ = np.abs(a_-near)*sw
        up = H(near, sec+3) > .45; far = np.where(up, f, 1-f)*(hi-lo)/np.clip((.35+.75*H(near+.3, sec))*np.minimum(hi-lo, 110), 14, None); wedge = (2.2+2.2*H(near, sec))*np.clip(1-far, 0, 1)
        g_ = np.floor(f_*4); thin = np.abs(f_*4-np.round(f_*4))/4*sw; tl = H(i_*4+np.round(f_*4), sec+1)
        m = (.8+.36*H(i_, sec))*(.9+.2*H(i_*4+g_, sec))*(1+.1*np.sin(f*3.1)-.05)*(1-.74*np.clip(wedge-e_+.4, 0, 1))*(1-.3*np.clip(.55-thin, 0, 1)*(np.abs(f-tl) < .4)); col = col*m[..., None]*(1+np.array((.03, 0, -.12))*(H(i_*4+g_, sec+7)-.5)[..., None]*2)
    if mat in ('wrap', 'linen'): v_ = R_ + X_/12; col = col*(1+(.1 if mat == 'wrap' else .03)*np.sin(v_*1.9+np.sin(X_*.13)*1.5)*np.sin(v_*.83+1))[..., None]
    if mat == 'hair' and name.startswith('Hair'): col = col*(1+.4*np.sin(np.arctan2(X_, C_-1010)*38)*np.sin(np.arctan2(X_, C_-1010)*13+1))[..., None]
    tex[y:y+H_, x:x+W_] = col
    uv = np.zeros((3, 2)); uv[e] = (x+4, y+4); uv[(e+1) % 3] = (x+4+w*DEN, y+4); uv[(e+2) % 3] = (x+4+cx*DEN, y+4+h*DEN); UV[i] = uv/SZ
Image.fromarray((srgb(np.clip(tex, 0, 1))*255).round().astype('u1')).save(OUT+'/paint.png')
bpy.ops.wm.read_factory_settings(use_empty=True); D = bpy.data; col_ = bpy.context.scene.collection
m = D.materials.new('painted'); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .95; bs.inputs['Specular IOR Level'].default_value = .1
tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = D.images.load(OUT+'/paint.png'); tn.image.pack(); m.node_tree.links.new(tn.outputs[0], bs.inputs['Base Color'])
NAME = 'recruit' + ('' if ORDER == 'tessalorn' else '-'+ORDER); root = D.objects.new('Recruit', None); col_.objects.link(root); i = 0
for name, mat, T in parts:
    me = D.meshes.new(name); me.from_pydata([tuple(p) for t in T for p in t], [], [(3*k, 3*k+1, 3*k+2) for k in range(len(T))]); uv = me.uv_layers.new(name='paint')
    for k in range(len(T)):
        for j in range(3): uv.data[3*k+j].uv = (UV[i][j][0], 1-UV[i][j][1])
        i += 1
    me.materials.append(m); o = D.objects.new(name, me); col_.objects.link(o); o.parent = root
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/'+NAME+'.blend', compress=True); bpy.ops.export_scene.gltf(filepath=OUT+'/'+NAME+'.glb')

