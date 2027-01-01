# The leader of Luctarond, rebuilt: each facet of the model is a facet of the paint. Measures are pixels of Nico's picture.
import bpy, math, os, sys, random
import numpy as np
from scipy import ndimage
from mathutils import Vector
from PIL import Image
# python3 leader.py <out folder> [order] [parade]
OUT = sys.argv[1]; ORDER = sys.argv[2] if len(sys.argv) > 2 else 'luctarond'; PARADE = 'parade' in sys.argv[3:]; HERE = os.path.dirname(os.path.abspath(__file__)); CLOTHS = HERE+'/../cloth-%s.png'; PIC = HERE+'/leader.webp'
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
    if mirror: parts.append((name+' right', mat, [(t*[-1, 1, 1])[::-1] for t in tris]))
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
b1 = line((0, 28, 49, 59, 60), (272, 271, 268, 266, 266), (728, 741, 774, 802, 814))
b2 = line((0, 28, 49, 57, 58), (306, 303, 298, 292, 288), (736, 748, 778, 800, 806))
b3 = line((0, 20, 38, 52, 54), (336, 329, 320, 308, 304), (743, 754, 776, 798, 804))
add('Bevor', 'metal', strip(b1, b2) + strip(b2, b3), out=inhead)
add('Bevor rim', 'metal rim', strip(b3, [p*[.9, 1, 1] + [0, .012, .004] for p in b3]) + strip([p*[.94, 1, 1] + [0, .012, 0] for p in b1], b1))
c = V(CF+62, 810, 251); rv = [c + np.array([0, a, b])/PPM for a, b in ((7, 0), (3, 6), (-5, 5), (-6, -4), (2, -7))]
add('Rivet', 'metal', [[rv[i], rv[(i+1) % 5], c + [5/PPM, 0, 0]] for i in range(5)], out=c-[.02, 0, 0])
# the comb: one piece with the ridge on the front of the skull
o_ = ((768, 143), (812, 150), (850, 165), (880, 190), (915, 222), (968, 256)); r_ = ((787, 160, 13), (820, 166, 16), (847, 179, 16), (880, 203, 13), (908, 228, 10), (945, 251, 4)); l_ = ((799, 200, 19), (821, 199, 18), (853, 214, 15), (869, 234, 12), (900, 249, 8), (930, 259, 3))
O_, R_, L_ = [V(CF, a, b) for a, b in o_], [V(CF+w, a, b) for a, b, w in r_], [V(CF+w, a, b) for a, b, w in l_]
ic = V(CF, 830, 200)
if not PARADE:
    add('Comb', 'metal', strip(O_, R_) + strip(R_, L_), out=V(CF, 850, 212))
    add('Comb front', 'metal', [[O_[0], R_[0], V(CF, 790, 177)], [R_[0], L_[0], V(CF, 790, 177)]], out=ic)
    add('Comb under', 'metal rim', strip([V(CF, 869, 236), V(CF, 900, 251), V(CF, 932, 261), O_[5]], [L_[3], L_[4], L_[5], O_[5]]), out=V(CF, 900, 200))
else:                                            # the plume of Nico's picture of the parade dress
    pv = lambda c, q, w=0: V(CF+w, c-3, (q-6)/1.008)
    O_ = [pv(*p) for p in ((711, 97), (786, 109), (831, 122), (869, 146), (893, 165), (921, 208), (950, 270), (1000, 318))]
    M_ = [pv(*p) for p in ((711, 98, 1), (770, 129, 11), (806, 136, 16), (842, 149, 19), (879, 173, 18), (908, 212, 16), (945, 278, 10), (1000, 318, 0))]
    L_ = [pv(*p) for p in ((712, 99, 1), (775, 152, 7), (802, 200, 12), (835, 208, 13), (860, 226, 12), (874, 254, 10), (926, 295, 6), (1000, 318, 0))]
    add('Plume edge', 'trim', strip(O_, M_), out=pv(850, 200)); add('Plume', 'cloth', strip(M_, L_), out=pv(850, 200)); add('Plume under', 'cloth', strip(L_, [p*[0, 1, 1] for p in L_]), out=pv(850, 150))
rg = [V(CF, 752, 219), V(CF, 770, 190), V(CF, 790, 177)]; re = [V(CF+6, 760, 228), V(CF+13, 774, 205), V(CF+19, 800, 199)]
add('Ridge', 'metal', strip(rg, re), out=V(CF, 800, 230))
# ---------- neck and body
tube('Neck', 'dark', [[V(CF+math.sin(a)*w, c0+(-math.cos(a))*d, r) for a in np.linspace(0, 2*math.pi, 9)[:-1]] for r, w, c0, d in ((296, 40, 806, 50), (322, 52, 806, 50), (385, 74, 812, 54))], mirror=False)
P = dict(A=(0, 746, 350), U=(33, 758, 340), B=(51, 778, 328), C=(0, 739, 365), D=(41, 766, 350), E=(53, 752, 364), N=(0, 724, 386), F=(68, 752, 413), Xx=(76, 786, 411), G=(0, 706, 447), K=(85, 776, 452), S=(95, 806, 477), H=(62, 745, 499), J=(0, 717, 509), W=(78, 800, 532), Q=(53, 756, 535), M=(21, 736, 541), L=(0, 731, 543),
         T0=(0, 864, 318), T1=(50, 850, 328), U0=(0, 890, 388), U1=(64, 872, 385), V1=(80, 856, 440), Y0=(0, 886, 470), Y1=(55, 874, 500), R=(95, 838, 477), Z0=(0, 868, 541), Z1=(42, 864, 538), O=(78, 838, 532))
P = {k: V(CF+a, c, r) for k, (a, c, r) in P.items()}
tri = lambda s: [[P[k] for k in t.split(',')] for t in s.split()]
chest = tri('C,D,A D,U,A D,B,U N,E,D N,D,C E,F,N F,G,N E,Xx,F Xx,K,F Xx,S,K F,K,H F,H,G K,S,H S,W,H H,W,Q H,Q,M H,M,J H,J,G J,M,L')
back = tri('T0,T1,U0 T1,U1,U0 U0,U1,V1 U0,V1,Y0 V1,Y1,Y0 V1,R,Y1 Y0,Y1,Z0 Y1,Z1,Z0 Y1,R,O Y1,O,Z1')
side = tri('E,Xx,U1 E,U1,T1 Xx,S,R Xx,R,V1 Xx,V1,U1 S,W,O S,O,R D,E,T1 D,T1,B')
add('Breastplate', 'metal', chest, out=V(CF, 812, 450)); add('Backplate', 'metal', back + side, out=V(CF, 812, 450))
add('Strap', 'cloth', strip([V(417, 772, 352), V(426, 796, 326), V(432, 840, 314), V(428, 882, 322), V(424, 890, 385)], [V(440, 766, 364), V(458, 794, 340), V(463, 840, 318), V(460, 884, 328), V(454, 892, 388)]), out=V(440, 840, 420))
def hoop(row, hx, f, b, dip): return [V(CF+math.copysign(abs(math.sin(a))**.7, math.sin(a))*hx, (f+b)/2 - math.copysign(abs(math.cos(a))**.7, math.cos(a))*(b-f)/2, row + dip*math.cos(a)**2*(1 if math.cos(a) > 0 else .3)) for a in np.linspace(0, 2*math.pi, 13)[:-1]]
tube('Belt', 'leather', [hoop(531, 84, 725, 876, 11), hoop(549, 86, 723, 880, 11)], mirror=False, lip=.06, toplip=.06)
for n, (x0, x1, y0, y1) in enumerate(((-18, -13, 540, 563), (5, 10, 540, 563), (-18, 10, 538, 543), (-18, 10, 560, 565), (-16, -3, 550, 553))):
    f = [V(CF+x0, 718, y0), V(CF+x1, 718, y0), V(CF+x1, 718, y1), V(CF+x0, 718, y1)]; g = [p + [0, .014, 0] for p in f]
    add('Buckle', 'metal', quad(*f) + strip(f, g, True), mirror=False, out=V(CF+(x0+x1)/2, 724, (y0+y1)/2))
add('Cross strap', 'leather', quad(V(CF, 724, 560), V(CF+22, 726, 556), V(CF+43, 727, 606), V(CF+38, 726, 586)) + quad(V(CF, 723, 562), V(CF+38, 725, 586), V(CF+43, 726, 607), V(CF, 722, 584)), out=V(CF, 800, 580))
# the plates at the hips
b = [((390, 729, 552), (440, 732, 548), (461, 778, 542), (461, 850, 544), (418, 882, 548))]
b += [((408, 727, 583), (446, 729, 571), (468, 778, 567), (469, 852, 569), (442, 890, 581)), ((414, 727, 602), (457, 730, 592), (482, 783, 587), (481, 857, 590), (447, 896, 606)),
      ((427, 729, 635), (467, 733, 622), (493, 788, 617), (491, 860, 621), (452, 898, 634)), ((437, 733, 657), (479, 740, 673), (503, 781, 683), (499, 852, 673), (464, 894, 648))]
b = [[V(*p) for p in r] for r in b]; ax = V(CF, 812, 0)
inn = lambda R, s, dz: [np.array([ax[0]+(p[0]-ax[0])*s, ax[1]+(p[1]-ax[1])*s, p[2]+dz/PPM]) for p in R]
for k in range(4):
    t = b[0] if k == 0 else inn(b[k], .965, 7)
    add('Tasset', 'metal', strip(t, b[k+1]), out=V(CF+20, 812, 620)); add('Tasset rim', 'metal rim', strip(b[k+1], inn(b[k+1], .95, 3)))
fb = [V(CF, 892, 552), V(CF+48, 884, 549), V(CF+62, 890, 572), V(CF, 903, 590)]
add('Back plate', 'metal', [[fb[0], fb[1], fb[3]], [fb[1], fb[2], fb[3]]], out=V(CF, 812, 570))
# ---------- cloth
rings = []
for t in (0, .3, .65, 1):
    R = []
    for i in range(14):
        a = i/14*2*math.pi; u, v = math.sin(a), -math.cos(a); hem = 733 + 26*max(0, v) - 6*max(0, -v) + (5 if i % 2 else -4)*(t == 1)
        R.append(V(CF + math.copysign(abs(u)**.8, u)*((78+52*t) + (3 if i % 2 else -3)*t), max((804+12*t) + v*(66+44*t), 733 if abs(u)*(78+52*t) < 64 else 0), 556 + (hem-556)*t))
    rings.append(R)
tube('Skirt', 'cloth', rings, mirror=False)
C = lambda u, r: V(CF+u, np.interp(r, (556, 620, 700, 860, 925), (728, 719, 721, 723, 729)) + (0 if abs(u) < 1 else 3 if abs(u) > 40 else 5), r)
def panel(L, name):
    T = []
    for A, B in zip(L, L[1:]): T += strip([C(*p) for p in A], [C(*p) for p in B])
    k = [0, 7/PPM, 0]; back_ = [[np.array(p)+k for p in t][::-1] for t in T]
    add(name, 'cloth', T, out=V(CF, 900, 740)); add(name+' back', 'cloth', back_)
    e = [C(*r[-1]) for r in L]; f = [C(*p) for p in L[-1]]
    add(name+' edge', 'cloth', strip(e, [p+k for p in e]) + strip(f, [p+k for p in f]))
w_ = lambda r: np.interp(r, (560, 640, 720, 860), (26, 46, 50, 52))
panel([[(0, r), (w_(r)*.5, r), (w_(r), r)] for r in (562, 640, 735, 857)] + [[(0, 890), (26, 889), (28, 888)], [(0, 922), (.8, 921), (1.6, 920)]], 'Front cloth')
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
# the sleeve hangs from inside the plate: a flat outer side for the sign, round corners, a plain hem
OV = [(1, -40), (.8, -61), (.34, -75), (-.26, -75), (-.76, -58), (-1, -22), (-1, 25), (-.76, 59), (-.26, 75), (.34, 75), (.8, 61), (1, 40)]
LIP = [(p[0]*PPM+CF, p[1]*PPM+CL, GROUND-p[2]*PPM) for p in shrink(R1, .85)]
def inside(k, up):
    'a ring inside the lip of the plate: k of the way from the middle to the lip'
    R = []
    for u, v in OV:
        d = np.array((u*52, v*.95)); best = None
        for (x1, c1, r1), (x2, c2, r2) in zip(LIP, LIP[1:]+LIP[:1]):
            M = np.array([[d[0], x1-x2], [d[1], c1-c2]])
            if abs(np.linalg.det(M)) > 1e-9:
                s, w = np.linalg.solve(M, (x1-508, c1-856))
                if s > 0 and -1e-6 <= w <= 1+1e-6: best = (508+d[0]*s*k, 856+d[1]*s*k, r1+(r2-r1)*w-up)
        R.append(V(*best))
    return R
def sleeve(cx, ax, k, rows, fold=0):
    R = []
    for i, (u, v) in enumerate(OV):
        f = 1 + (fold*(-1)**i if abs(v) > 45 else 0); R.append((cx+u*ax*f, 856+v*k*f, rows(i, u, v)))
    return R
S0, SM = inside(.86, 12), inside(.94, -2); S1 = [V(*p) for p in sleeve(514, 51, .95, lambda i, u, v: 428, .02)]; S2 = [V(*p) for p in sleeve(521, 58, 1.03, lambda i, u, v: 472+5*u, .02)]
T = strip(S0, SM, True) + strip(SM, S1, True) + strip(S1, S2, True)
add('Sleeve', 'cloth', T, out=V(514, 856, 424)); add('Sleeve hem', 'dark', strip(S2, shrink(S2, .8, 6), True))
if PARADE:                                       # the cape: shoulders between the plates, then wide behind the arms
    US = (-1, -.72, -.38, 0, .38, .72, 1); CR_ = ((334, 58, 896, 888), (378, 57, 916, 908), (420, 79, 948, 950), (490, 104, 952, 948), (570, 120, 957, 938), (700, 136, 967, 918), (832, 154, 984, 904)); cape = []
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
tube('Thigh', 'metal', [r4((440, 757, 630), (480, 815, 630), (436, 868, 630), (392, 812, 630)), r4((452, 758, 712), (485, 814, 708), (446, 870, 712), (400, 812, 716)), r4((453, 768, 758), (484, 822, 756), (450, 866, 758), (412, 815, 760)), r4((454, 776, 812), (482, 822, 812), (452, 860, 812), (418, 818, 812))])
tube('Knee', 'metal', [r4((452, 757, 759), (488, 816, 777), (453, 868, 784), (419, 815, 780)), r4((459, 744, 806), (498, 824, 797), (455, 874, 800), (416, 815, 800)), r4((459, 757, 838), (494, 824, 820), (455, 869, 816), (421, 815, 820))], toplip=.1, lip=.1)
tube('Knee guard', 'metal low', [r4((459, 766, 832), (490, 824, 818), (455, 864, 814), (424, 816, 818)), r4((459, 769, 861), (488, 826, 840), (455, 866, 832), (425, 818, 840))], lip=.1)
tube('Shin', 'metal', [r4((460, 786, 838), (488, 830, 826), (456, 882, 830), (425, 830, 830)), r4((461, 774, 896), (501, 838, 864), (458, 898, 868), (414, 835, 880)), r4((464, 788, 938), (488, 836, 924), (458, 874, 926), (431, 834, 926))])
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
CLASS = {'metal': ~blue & (sat < .42), 'metal low': ~blue & (sat < .42), 'metal rim': ~blue & (sat < .42), 'cloth': blue, 'leather': ~blue & (sat > .3)}
HUE = {'metal': (.975, 1.0, 1.02), 'metal low': (1.0, .99, .97), 'metal rim': (1.03, .98, .9), 'cloth': (.16, .56, 1.45), 'leather': (1.5, .95, .6), 'dark': (.96, 1, 1.08), 'glove': (1.12, .98, .84), 'black': (1, 1, 1)}
BASE = {'metal': .29, 'metal low': .17, 'metal rim': .075, 'cloth': .078, 'leather': .07, 'dark': .035, 'glove': .19, 'black': .004}
VIEW = ((np.array([0, -1, 0]), lambda q: CF+q[0]*PPM), (np.array([1, 0, 0]), lambda q: CL+q[1]*PPM), (np.array([0, 1, 0]), lambda q: CB-q[0]*PPM), (np.array([-1, 0, 0]), lambda q: CR-q[1]*PPM))
VIEW = (VIEW[0], (np.array([1, 0, 0]), lambda q: CL+q[1]*PPM), VIEW[2], (np.array([-1, 0, 0]), lambda q: CR-q[1]*PPM))
rng = np.random.default_rng(5); norm = lambda t: (lambda n: n/np.linalg.norm(n))(np.cross(t[1]-t[0], t[2]-t[0]))
def tone(mat, t, n, name):
    u = .72 + .85*n[2] + .14*max(0, -n[1]) - .12*n[0] + rng.uniform(-.13, .13); q = BASE[mat]*np.clip(u, .8 if mat == 'glove' else .3, 1.8)
    k = int(np.argmax([n @ d for d, _ in VIEW])); f = n @ VIEW[k][0]
    if mat in CLASS and f > .45:
        W_ = rng.dirichlet([1.2]*3, 60) @ t; r = np.clip((GROUND - W_[:, 2]*PPM).astype(int), 0, A.shape[0]-1); c_ = np.clip(np.array([VIEW[k][1](p) for p in W_]).astype(int), 0, 1999); ok = CLASS[mat][r, c_] & (lum[r, c_] < .74)
        if ok.mean() > .5:
            p = np.median(lum[r, c_][ok])/{'metal': .2, 'metal low': .2, 'metal rim': .2, 'cloth': .045, 'leather': .075}[mat]
            q = q**.45 * (BASE[mat]*np.clip(p, .25, 2.8))**.55
    return float(np.clip(q, 0, .74))
def star(u, v, hw, up, dn): a = np.abs(u)/hw; b_ = np.where(v > 0, v/up, -v/dn); f = 1 - a**.42 - b_**.42; gy, gx = np.gradient(f); return np.clip(f/(np.hypot(gx, gy)+1e-6) + .5, 0, 1)
# ---------- the color and the sign of the order
lin = lambda c: np.where(np.asarray(c)/255 <= .04045, np.asarray(c)/255/12.92, ((np.asarray(c)/255+.055)/1.055)**2.4)
def dye(c): c = lin(c); return c*np.interp(c @ (.2126, .7152, .0722), (0, .05, .3, .9), (1.25, 1.25, .76, .82))[..., None]
COLOR = dict(severast=(150, 38, 34), nagarast=(40, 37, 37), belisond=(132, 184, 220), tessalorn=(44, 70, 52), galbrond=(192, 170, 222), quintavorn=(116, 30, 44)).get(ORDER)
INK = dict(severast=(244, 224, 176), nagarast=(206, 208, 212), luctarond=(222, 220, 214), belisond=(24, 26, 34), tessalorn=(236, 228, 184), galbrond=(84, 52, 124), quintavorn=(248, 232, 170))[ORDER]
STEEL = dict(belisond=(52, 120, 175), galbrond=(84, 52, 124)).get(ORDER, COLOR)      # the sign on the breastplate
EDGE = dict(belisond=(243, 240, 230)).get(ORDER, INK); BASE['trim'] = .5; HUE['trim'] = tuple(dye(EDGE)/.5)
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
        if m not in ('metal', 'metal low'): continue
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
        if s: g_ = np.clip(1.5 - d[j]*DEN/1.15, 0, 1)*s*.75; col = col*(1-g_[..., None]) + g_[..., None]*np.clip(max(q*1.7, .2), 0, .74)*np.array(HUE['metal'])
    X_, C_, R_ = Q[..., 0]*PPM, Q[..., 1]*PPM+CL, GROUND-Q[..., 2]*PPM; white = np.array((.72, .70, .66))
    if COLOR and mat == 'cloth': s_ = (q/BASE['cloth'])**.6 if lin(COLOR).mean() > .2 else q/BASE['cloth']; col = col*s_/(q/BASE['cloth'])
    if COLOR and name.startswith('Front cloth'):
        f_ = np.stack([ndimage.map_coordinates(CL_[..., j], [(R_-562)/360*CL_.shape[0]-.5, (X_+52)/104*400-.5], order=1, mode='nearest') for j in range(3)], -1); col = dye(f_)*np.clip(q/BASE['cloth'], .45, 1.4)**.6*(1 + .035*g1[yy, xx] + .03*g2[yy, xx])[..., None]
    if not COLOR and name.startswith('Front cloth') and n[1] < -.5:
        m = star(X_, 735-R_, 46, 84, 106); sh = np.where((X_ < 0) ^ (R_ > 735), 1, .84); col = col*(1-m[..., None]) + m[..., None]*white*sh[..., None]
    if COLOR and name.startswith('Breastplate') and n[1] < -.2: m = sign(X_, 438-R_, 82, 90)[..., None]; col = col*(1-m) + m*dye(STEEL)*np.clip(q/BASE['metal'], .6, 1.4)
    if name == 'Cape' and n[1] > .2:
        m = (sign(-X_, 556-R_, 150, 168) if COLOR else star(-X_, 556-R_, 75, 112, 146))[..., None]; sh = np.ones(X_.shape) if COLOR else np.where((X_ > 0) ^ (R_ > 556), 1, .84); col = col*(1-m) + m*dye(INK)*sh[..., None]
    if ORDER == 'galbrond' and name == 'Cape':   # the purple border of the coat of arms
        o_ = [(q[-1][0]*PPM, GROUND-q[-1][2]*PPM) for q in cape[:-1]] + [(0, GROUND-cape[-1][3][2]*PPM)]; ds = np.full(X_.shape, 1e9)
        for (x1, y1), (x2, y2) in zip(o_, o_[1:]):
            px_, py_ = np.abs(X_)-x1, R_-y1; l2 = (x2-x1)**2+(y2-y1)**2; h_ = np.clip((px_*(x2-x1)+py_*(y2-y1))/l2, 0, 1); ds = np.minimum(ds, np.hypot(px_-h_*(x2-x1), py_-h_*(y2-y1)))
        m = np.clip(4.5-np.abs(ds-13)+.5, 0, 1)[..., None]; col = col*(1-m) + m*dye(INK)*np.clip(q/BASE['cloth'], .5, 1.4)**.6
    if not COLOR and name.startswith('Breastplate') and n[1] < -.2:
        m = star(X_, 432-R_, 53, 54, 73); sh = np.where(R_ < 432, 1.25, .8)*np.where(X_ < 0, 1.08, .92); col = col*(1-m[..., None]) + m[..., None]*.075*np.array(HUE['cloth'])*sh[..., None]
    if name.split(' right')[0] == 'Sleeve' and n[0]*np.sign(t.mean(0)[0]) > .7:
        if COLOR: m = sign((C_-856)*np.sign(X_.mean()), 434-R_, 52, 54)[..., None]; col = col*(1-m) + m*dye(INK)
        else:
            m = star(C_-856, 430-R_, 38, 38, 38); sh = np.where((C_ < 856) ^ (R_ > 430), 1, .84); col = col*(1-m[..., None]) + m[..., None]*white*sh[..., None]
    if name.startswith('Bevor') and 'rim' not in name:
        m = np.zeros(X_.shape, bool)
        for dx, r in ((12, 290), (22, 289), (31, 288), (38, 285), (13, 304), (23, 302), (32, 299)): m |= np.abs(np.abs(X_)-dx)/2.1 + np.abs(R_-r)/3.6 < 1
        col = np.where(m[..., None], .02, col)
    tex[y:y+H_, x:x+W_] = col
    uv = np.zeros((3, 2)); uv[e] = (x+4, y+4); uv[(e+1) % 3] = (x+4+w*DEN, y+4); uv[(e+2) % 3] = (x+4+cx*DEN, y+4+h*DEN); UV[i] = uv/SZ
Image.fromarray((srgb(np.clip(tex, 0, 1))*255).round().astype('u1')).save(OUT+'/paint.png')
bpy.ops.wm.read_factory_settings(use_empty=True); D = bpy.data; col_ = bpy.context.scene.collection
m = D.materials.new('painted'); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .95; bs.inputs['Specular IOR Level'].default_value = .1
tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = D.images.load(OUT+'/paint.png'); tn.image.pack(); m.node_tree.links.new(tn.outputs[0], bs.inputs['Base Color'])
NAME = 'parade' if PARADE else 'leader'; NAME += '' if ORDER == 'luctarond' else '-'+ORDER; root = D.objects.new('Leader', None); col_.objects.link(root); i = 0
for name, mat, T in parts:
    me = D.meshes.new(name); me.from_pydata([tuple(p) for t in T for p in t], [], [(3*k, 3*k+1, 3*k+2) for k in range(len(T))]); uv = me.uv_layers.new(name='paint')
    for k in range(len(T)):
        for j in range(3): uv.data[3*k+j].uv = (UV[i][j][0], 1-UV[i][j][1])
        i += 1
    me.materials.append(m); o = D.objects.new(name, me); col_.objects.link(o); o.parent = root
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/'+NAME+'.blend', compress=True); bpy.ops.export_scene.gltf(filepath=OUT+'/'+NAME+'.glb')
