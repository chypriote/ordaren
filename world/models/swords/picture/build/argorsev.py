# Argorsev: each facet of the model is a facet of the paint. Measures are pixels of Nico's picture.
# python3 argorsev.py <out folder>
import sys, math, numpy as np
from swordkit import Sword, hexa
OUT = sys.argv[1]; S = Sword('argorsev.webp', 372.5, 1222, 714)
# ---------- blade
CB = 373.0
edge = [(97, 12), (120, 21), (160, 32), (200, 38), (240, 42), (300, 46), (350, 47), (400, 46), (500, 42.5), (600, 41.5), (680, 44.5), (740, 53), (789, 66), (806, 50), (824, 43), (850, 41)]
bev = [(160, 12.5), (200, 21), (240, 27), (300, 31), (350, 31.5), (400, 31), (500, 29), (600, 28), (680, 31), (740, 39), (785, 50), (806, 36), (824, 28), (850, 24)]
ridge = [(113, 6.5), (268, 12), (430, 12), (545, 14.5), (690, 13.5), (850, 15)]
BD = lambda r: float(np.interp(r, (160, 300, 600, 785, 850), (5, 7.5, 9, 10, 10)))
FRONT = []                                       # facets of one face, for the depth of the vein
def zipper(A, B):
    'triangles between two lines of points'
    i = j = 0; F = []
    while i < len(A)-1 or j < len(B)-1:
        if j == len(B)-1 or (i < len(A)-1 and A[i+1][2] <= B[j+1][2]+(80 if B[j+1][2] < 600 else 0)): F.append((A[i], A[i+1], B[j])); i += 1
        else: F.append((A[i], B[j+1], B[j])); j += 1
    return F
V, F = [], []; ids = {}
def tri(t):
    f = []
    for p in t:
        p = tuple(round(float(v), 3) for v in p)
        if p not in ids: ids[p] = len(V); V.append(p)
        f.append(ids[p])
    if len(set(f)) == 3: F.append(tuple(f))
tip = (CB, 0, 73)
for sx in (-1, 1):
    for sy in (-1, 1):
        R = [(CB, sy*d, r) for r, d in ridge]; B = [R[0]]+[(CB+sx*h, sy*BD(r), r) for r, h in bev]; E_ = [tip]+[(CB+sx*h, 0, r) for r, h in edge]
        inner = zipper(R, B); T = inner + [(tip, B[0], E_[1]), (B[0], E_[2], E_[1]), (B[0], B[1], E_[2]), (B[1], E_[3], E_[2])] + [u for i in range(1, len(B)-1) for u in ((B[i], E_[i+3], E_[i+2]), (B[i], B[i+1], E_[i+3]))]
        if sy < 0: FRONT += inner
        for t in T: tri(t)
n = [ids[tuple(round(float(v), 3) for v in p)] for p in ((CB-41, 0, 850), (CB-24, -10, 850), (CB, -15, 850), (CB+24, -10, 850), (CB+41, 0, 850), (CB+24, 10, 850), (CB, 15, 850), (CB-24, 10, 850))]; F.append(tuple(n))
S.solid('Blade', 'steel', V, F)
def skin(x, r):
    for t in FRONT:
        a, b, c = (np.array(p, float) for p in t); M = np.array([[b[0]-a[0], c[0]-a[0]], [b[2]-a[2], c[2]-a[2]]])
        if abs(np.linalg.det(M)) < 1e-6: continue
        u, v = np.linalg.solve(M, (x-a[0], r-a[2]))
        if u >= -.001 and v >= -.001 and u+v <= 1.001: return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1])
    return -12
vein = [(375, 266, .4), (381, 312, 2.2), (388, 356, 3), (383, 410, 3), (373, 458, 3.2), (365, 508, 3.6), (361.5, 560, 3.6), (366, 608, 3.8), (373, 650, 4), (380, 690, 3.6), (381, 725, 2.5)]
for sy in (1, -1):
    R = []
    for x, r, w in vein:
        y = min(skin(x-w, r), skin(x+w, r), skin(x, r)); R.append([(x-w, sy*(skin(x-w, r)+1), r), (x, sy*(y-w*.8), r), (x+w, sy*(skin(x+w, r)+1), r)])
    S.rings('Vein', 'vein', R, flow=False)
# ---------- wood
W = []; B = lambda *a, **k: W.append(S.branch('wood', 'wood', *a, **k))
W.append(S.knot('wood', 'wood', [(833, 334, 408, 20), (858, 318, 424, 30), (886, 322, 420, 32), (908, 332, 409, 32), (928, 341, 400, 28), (948, 348, 394, 23), (968, 351, 393, 20, .7, 3)], 3))
for sy in (1, -1):                               # roots that run down from the frame to the grip
    B([(331, 856, -22*sy), (327, 893, 348, 884, 12, -25*sy), (342, 925, 364, 912, 12, -24*sy), (346, 950, 366, 944, 9, -19*sy), (346, 968, 359, 966, 6, -11*sy), (355, 988, -9*sy)], 11)
    B([(413, 856, -22*sy), (416, 893, 394, 882, 12, -25*sy), (402, 922, 380, 910, 12, -25*sy), (393, 948, 372, 938, 10, -21*sy), (395, 966, 384, 966, 6, -11*sy), (389, 984, -9*sy)], 12)
B([(285, 595), (276, 622, 289.5, 622, 6), (270, 655, 292, 655, 8), (267, 686, 294.5, 679, 9), (257, 715, 286, 714, 9.5), (248, 742, 275.5, 746, 10), (241, 772, 271, 772, 11), (233, 805, 277, 808, 13), (258, 858, 295, 831, 17), (300, 879, 318, 837, 22), (362, 912, 352, 852, 25)], 1)
B([(460, 596), (468, 620, 455, 622, 6), (474, 655, 452.5, 655, 8), (478, 690, 451.5, 679, 9), (487, 718, 461, 715, 9.5), (499, 752, 469, 755, 10.5), (506, 785, 471, 787, 11.5), (509, 803, 465, 810, 13), (483, 857, 444, 834, 17), (440, 880, 424, 838, 22), (378, 912, 388, 852, 25)], 2)
B([(224, 940), (234, 921, 242, 927, 3), (257, 909, 260, 925, 6), (271, 891, 279, 906, 8), (286, 886, 298, 901.5, 10), (302, 874, 315, 906, 13), (345, 882, 345, 935, 18)], 3, (.35, .7))
B([(517, 940), (505, 920, 499, 928, 3), (485, 909, 480, 925, 6), (473, 891, 463, 906, 8), (456, 884, 443, 901.5, 10), (440, 874, 427, 906, 13), (396, 882, 396, 935, 18)], 4, (.35, .7))
B([(297.5, 911, -2), (304, 908.5, 304, 913.5, 2.5, -2), (313, 904, 316, 911, 4, -2), (332, 898, 334, 918, 8, -2)], 5)
B([(447, 908, -2), (440, 908.5, 441, 913.5, 2.5, -2), (430, 904, 428, 911, 4, -2), (409, 898, 407, 918, 8, -2)], 6)
hole = [(370, 800), (345, 824), (331.5, 855), (341, 887), (370, 914), (399, 887), (411, 855), (395, 824)]
outer = [(370, 772), (331, 812), (315, 850), (326, 890), (368, 934), (414, 890), (426, 850), (408, 810)]
for sy in (1, -1):                               # the frame around the stone
    R = []
    for i, ((a, b), (c, d)) in enumerate(zip(hole, outer)):
        h = (35, 33, 31, 32, 34, 32, 31, 33)[i]; m = .42; R.append([(a, -sy*(h-3), b), (a+(c-a)*m, -sy*(h+2), b+(d-b)*m), (c, -sy*(h-15), d), (c-(c-a)*.1, -sy*8, d-(d-b)*.1), (a, -sy*8, b)])
    W.append(S.rings('wood', 'wood', R, loop=True))
    th = lambda R: W.append(S.rings('wood', 'wood', [[(q[0], sy*q[1], q[2]) if len(q) == 3 else q for q in r] for r in R]))
    th([[(384, -15.5, 647)], *[[(l, -b, r), (m, -f, r), (rt, -b, r), (rt-2, -7, r), (l+2, -7, r)] for r, l, m, rt, f, b in ((667, 377, 383, 386.5, 20, 14), (691, 374.5, 381.5, 389.5, 23, 15), (714, 371.5, 380, 389, 25, 16), (738, 363.5, 375, 383, 27, 17), (760, 356, 369.5, 381, 31, 19), (784, 352, 369, 387, 37, 22), (800, 346, 370, 395, 34, 21))]])
    th([[(332.5, -13, 766)], *[[(l, -b, r), (m, -f, r), (rt, -b, r), ((l+rt)/2, -6, r)] for r, l, m, rt, f, b in ((780, 331, 334, 337, 18, 13), (793, 338, 343, 347, 22, 15), (808, 339, 346, 353, 26, 16))]])
    th([[(402, -13, 777)], *[[(l, -b, r), (m, -f, r), (rt, -b, r), ((l+rt)/2, -6, r)] for r, l, m, rt, f, b in ((788, 392, 396, 399, 19, 13), (802, 388, 394, 401, 25, 16))]])
# ---------- the root round the grip
R = []
for r, a, rad, s in ((931, -40, 22, 1.1), (950, 0, 22, 1.05), (970, 42, 23.5, 1), (986, 75, 25.5, 1), (1003, 100, 26.5, 1), (1022, 138, 26, .95), (1040, 180, 25, .95), (1058, 222, 25, .95), (1077, 268, 25, 1), (1093, 312, 24.5, 1.05), (1109, 355, 24.5, 1.1), (1126, 33, 26, 1.1), (1143, 62, 29, .95), (1158, 76, 34, .65)):
    c, n = math.cos(math.radians(a)), math.sin(math.radians(a)); pt = lambda q, z: (372.5+(rad+q*s)*n, -(rad*.94+q*s)*c, r+z*s)
    R.append([pt(-9, -10), pt(3, -11), pt(8.5, -1), pt(3, 11), pt(-9, 11)])
W.append(S.rings('wood', 'wood', R+[[(417.5, -6, 1175)]]))
# ---------- pommel
W.append(S.knot('wood', 'wood', [(1120, 351, 393.5, 20, .7, 3), (1138, 349, 393, 25), (1158, 343, 400, 32, .6, 3), (1181, 355, 388, 20), (1200, 360, 383, 13), (1209, 361, 381, 11)], 6))
B([(325, 1174, -4), (331, 1152, 338, 1166, 5, -4), (341, 1138, 352, 1166, 10, -4), (354, 1121, 366, 1164, 14, -3)], 8)
for (x, y), (a, b) in (((355, -8), (365, -4)), ((371, -14), (371, -6)), ((380, 3), (377, 1)), ((363, 9), (367, 4))):
    W.append(S.rings('wood', 'wood', [[(a-7, b-5, 1190), (a+6, b-6, 1190), (a+5, b+6, 1190), (a-6, b+5, 1190)], [(x-4, y-3, 1219), (x+3, y-4, 1222), (x+4, y+3, 1222), (x-3, y+3, 1222)]]))
S.union('Wood', 'wood', W)
# ---------- stone, one on each side
for sy in (1, -1):
    G = [(a+(a-370)*.06, -16, b+(b-856)*.06) for a, b in hole]; M_ = [(a+(a-370)*.0, -29, b) for a, b in hole]; M_[1] = (349, -36, 827); M_[7] = (391, -36, 827); M_[3] = (345, -35, 885); M_[5] = (394, -35, 885)
    K = [(371, -49, 834), (354, -52, 857), (369.5, -50, 878), (388, -52, 857)]; V = [(x, sy*y, r) for x, y, r in G+M_+K+[(370, -12, 856)]]
    F = []
    for i in range(8): j = (i+1) % 8; F += [(i, j, 8+j, 8+i), (i, j, 20)]
    F += [(8, 9, 16), (9, 17, 16), (9, 10, 17), (10, 11, 17), (11, 18, 17), (11, 12, 18), (12, 13, 18), (13, 19, 18), (13, 14, 19), (14, 15, 19), (15, 16, 19), (15, 8, 16), (16, 17, 18, 19)]
    S.solid('Stone', 'stone', V, F)
# ---------- grip with straps, and the silver ring
def ring8(r, d, a=0): return [(372.5+(19.2+d)*math.cos(math.radians(a+k*45)), (17.5+d)*math.sin(math.radians(a+k*45)), r) for k in range(8)]
S.rings('Grip', 'leather', [ring8(r, -1.5 if i == 6 else 0, 11*i) for i, r in enumerate((950, 984, 1018, 1052, 1084, 1106, 1123))], flow=False)
R = []
for k in range(33):
    a = math.radians(-k*45+20); r = 972+k*4.4+2*math.sin(k*1.9); pt = lambda d, z: (372.5+(18.6+d)*math.cos(a), (16.9+d)*math.sin(a), r+z); R.append([pt(-2.5, -3.5), pt(2.2, -3), pt(2.2, 3), pt(-2.5, 3.5)])
S.rings('Strap', 'strap', R, flow=False)
R = []
for (a, b), (c, d), e in (((246, 731), (277.5, 743), 11.5), ((242.5, 749), (275.5, 759.5), 12)):
    for g in ((-.0,),): q = lambda t, y: (a+(c-a)*t, y*e, b+(d-b)*t); R.append([q(-.02, 0), q(.28, -1), q(.72, -.95), q(1.03, 0), q(.72, .95), q(.28, 1)])
S.rings('Silver ring', 'silver', R, flow=False)
own = lambda p: p[0] > p[2]*1.9                  # brown or gold, not steel or stone
S.paint(OUT, 'argorsev', {
    'steel': dict(color=hexa('#8f9296'), pic=.85, line=.9, jit=.09, tint=(1.05, 1.1, 1.18), own=lambda p: abs(p[0]-p[2]) < .12 and p[1] > .12),
    'vein': dict(color=hexa('#a2a5aa'), line=.5, side=.6, tint=(.96, 1, 1.07)),
    'wood': dict(color=hexa('#8a683c'), pic=.75, line=.65, grain=.22, tint=(1.06, 1.08, 1.06), dark=.45, own=own, patina=lambda p, n: 1.0 if 825 < p[2] < 985 or p[2] > 1118 else 1.5, **{'patina color': hexa('#4c6b52')}),
    'stone': dict(color=hexa('#423c3b'), pic=.75, line=.45, own=lambda p: p[0] < .2),
    'leather': dict(color=hexa('#3b302a'), line=.15), 'strap': dict(color=hexa('#54402f'), line=.5),
    'silver': dict(color=hexa('#a6a9ae'), line=.9, side=.5)})
