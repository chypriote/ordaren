# Maforlis: each facet of the model is a facet of the paint. Measures are pixels of Nico's picture.
# python3 maforlis.py <out folder>
import sys, math
import numpy as np
from swordkit import Sword, hexa
M = 373; S = Sword('maforlis.webp', M, 1219, 714, mirror=False); rng = np.random.default_rng(5)
# ---------- blade: a slab of stone with a flat top, cut by cracks
at = lambda r, *T: float(np.interp(r, *zip(*T)))
def ring(rows, inset=0, mid=0, mx=374.5):
    'rows: left edge, left bevel, middle, right bevel, right edge'
    a, b, m, c, d = rows; L = at(a, (79, 293), (300, 293), (500, 291), (680, 287), (800, 281)); BL = at(b, (79, 317), (500, 316.5), (640, 313), (800, 306)); BR = at(c, (79, 432), (640, 434), (730, 438), (761, 450), (787, 441), (830, 440)); R = at(d, (79, 456), (500, 455), (640, 456), (700, 458), (761, 469), (787, 457), (830, 456))
    f = lambda s: [(BL+inset*.3, s*(19.5-inset), b), (mx, s*(19.5-inset+mid), m), (BR-inset*.3, s*(19.5-inset), c)]
    return [(L+inset, 0, a), *f(-1), (R-inset, 0, d), *f(1)[::-1]]
flat = lambda r: (r,)*5
R = [[(293, 0, 79), (317, -2, 79), (374.5, -2, 79), (432, -2, 79), (456, 0, 79), (432, 2, 79), (374.5, 2, 79), (317, 2, 79)], ring((93, 100, 100, 100, 93), mid=.5)]
for k, (l, m, r, d) in enumerate([(147, 154, 160, .8), (168, 177, 179.5, 2), (200, 207, 213, 1.8), (231, 235, 245, 2.3), (275, 274, 275, 1), (302, 302, 305, 2.6), (345, 341.5, 344, 2.2), (357, 366, 361, 1.8), (-415, 420, 412, 0), (472, 478, 488, 2), (508.5, 509, 503, 2.3), (544.5, 543, 537, 2.3), (587, 596, 603, 2.1), (607, 614, 620, 1.9), (625, 637, 641, 2), (658, 664.5, 670, 2.2)]):
    z = rng.uniform(-.4, 1.8); mx = 374.5+(-1)**k*rng.uniform(5, 38); q = (abs(l)-2, abs(l), m, r, r+3); h = 1.5+d*1.1
    if not d: R.append(ring(q, mid=1.2, mx=mx)); continue
    R += [ring(q, mid=z, mx=mx), ring([v+1 for v in q], inset=d, mx=mx), ring([v+h for v in q], mid=z, mx=mx)]
R += [ring((715, 715, 700, 731, 715), mid=3), ring((761,)*5, mid=1.5), ring((787, 787, 787, 787, 787)), ring(flat(828), inset=2)]
BL = S.rings('Blade', 'slab', R, flow=False)
# ---------- rock: an outline in the front view, rough facets towards the middle
def crag(outline, high, seed, hole=None, step=17, edge=34, tip=None):
    'rough rock: loose points inside the outline of the front view, joined to facets; edge: how far from the outline the rock reaches its full half depth; hole: the middle of the main stone; tip: the row where the rock ends in a point'
    from scipy.spatial import Delaunay
    g = np.random.default_rng(seed); O = [np.array(p, float) for p in outline]; O = [q for a, b in zip(O, O[1:]+O[:1]) for q in [a+(b-a)*k/m+(g.uniform(-1.5, 1.5, 2) if k else 0) for m in [max(1, round(np.hypot(*(b-a))/15))] for k in range(m)]]; n = len(O); E = list(zip(O, O[1:]+O[:1]))
    def inside(p): return sum((a[1] > p[1]) != (b[1] > p[1]) and p[0] < a[0]+(p[1]-a[1])*(b[0]-a[0])/(b[1]-a[1]) for a, b in E) % 2 == 1
    def away(p): return min(np.hypot(*(p-a-(b-a)*np.clip((p-a) @ (b-a)/((b-a) @ (b-a)), 0, 1))) for a, b in E)
    def near_hole(p): x, y = abs(p-hole); return x/48+y/67 < 1.25 and x < 48 and y < 67
    V = [(*p, g.uniform(-4, 4)) for p in O]; lo, hi = np.min(O, 0), np.max(O, 0); F = []
    for s in (1, -1):
        P = []
        if hole: P += [(x, y, d+g.uniform(-e, e)) for w, d, e in ((1.01, 24, 0), (1.07, high-2, 1.5)) for a, b in zip(S.seat(*hole, w), S.seat(*hole, w)[1:]+S.seat(*hole, w)[:1]) for x, y in (a, ((a[0]+b[0])/2, (a[1]+b[1])/2))]+[(*hole, 22)]
        if tip: P += [(372, tip-9, 5), (372, tip-21, 11)]
        for i, y in enumerate(np.arange(lo[1]+6, hi[1], step*.87)):
            for x in np.arange(lo[0]+(i % 2)*step/2, hi[0], step):
                p = np.array((x, y))+g.uniform(-.3, .3, 2)*step
                if inside(p) and (w := away(p)) > 4.5 and not (hole and near_hole(p)): P.append((*p, min(high*math.sin(math.pi/2*min(1, (w+5)/edge)), (tip-y)*.5 if tip else 99)+g.uniform(-4, 4)*(.4 if tip and y > tip-40 else 1)))
        Q = np.array([*O, *[p[:2] for p in P]]); I = list(range(n))+[len(V)+k for k in range(len(P))]; V += [(x, r, d*s) for x, r, d in P]
        F += [tuple(I[k] for k in f) for f in Delaunay(Q).simplices if inside(Q[f].mean(0))]
    return S.solid('Rock', 'rock', [(x, -d, r) for x, r, d in V], F)
body = [(330, 782), (372, 776), (418, 777), (440, 787), (462, 800), (470, 828), (476, 858), (473, 899), (455, 906), (432, 917), (419, 933), (404, 949), (393, 965), (373, 967), (352, 965), (338, 946), (325, 926), (303, 906), (280, 909), (268, 886), (260, 862), (268, 822), (284, 796)]
ROCK = [crag(body, 46, 1, hole=(373, 855)),
    crag([(277, 713), (300, 706), (326, 710), (346, 721), (362, 738), (391, 748), (402, 765), (414, 780), (396, 802), (368, 812), (322, 818), (283, 788), (269, 760), (273, 735)], 40, 2, edge=30),
    crag([(212, 769), (226, 775), (239, 779), (247, 788), (264, 791), (290, 797), (300, 830), (290, 862), (262, 881), (250, 885), (242, 885), (233, 870), (223, 854), (219, 830), (205, 810), (206, 790)], 30, 3),
    crag([(537, 770), (522, 777), (508, 780), (498, 789), (482, 793), (455, 800), (446, 835), (458, 864), (482, 881), (492, 885), (501, 885), (513, 872), (521, 857), (522, 838), (530, 824), (541, 815), (543, 792)], 30, 4)]
S.stone('black', 373, 855, 1, 37)
POM = crag([(352, 1099), (372, 1097), (392, 1096), (405, 1099), (412, 1113), (427, 1141), (412, 1157), (398, 1170), (397, 1185), (387, 1199), (372, 1219), (357, 1199), (356, 1190), (346, 1180), (345, 1163), (336, 1157), (318, 1141), (334, 1117), (337, 1104)], 36, 6, step=14, edge=40, tip=1221)
# ---------- grip
GRIP = S.turned('Grip', 'leather', M, [(r, 20, 17.5) for r in (955, 980, 1005, 1030, 1055, 1080, 1108)]); S.straps('Wrap', 'leather', M, 966, 1108, 19.4, 16.9, 24, 19, thick=2, phase=45, up=1)
# ---------- shards, vines and flowers on both sides
def top(x, r, sy, parts=None, default=12): return sy*min(sy*S.depth(p, x, r, sy, default) for p in (parts or ROCK))
def shard(mat, a, b, w, sy, cy=None, thick=.8, parts=None):
    a, b = np.array(a, float), np.array(b, float); d = (b-a)/np.hypot(*(b-a)); q = np.array([-d[1], d[0]]); y = lambda f: (lambda p: top(*p, sy, parts) if cy is None else cy)(a+(b-a)*f); lo, hi = (sy*min(sy*y(f) for f in F)-sy*2 for F in ((.15, .3, .45), (.5, .65, .8))); R = [[(a[0], lo+sy*3, a[1])]]
    for f, k, z in ((.2, .8, lo), (.62, 1, (lo+hi)/2)): c = a+(b-a)*f; R.append([(*(c-q*w*k)[:1], z+sy*2, (c-q*w*k)[1]), ((c-q*w*.25)[0], z-sy*w*thick*k, (c-q*w*.25)[1]), ((c+q*w*k)[0], z+sy*1, (c+q*w*k)[1]), (c[0], z+sy*w*.8, c[1])])
    S.rings('Shard', mat, R+[[(b[0], hi+sy*3, b[1])]], flow=False)
def vine(pts, w, sy, parts=None, lift=.35, mat='green', default=12):
    P = [np.array(p, float) for p in pts]; P = [q for a, b in zip(P, P[1:]) for q in (a, (a+b)/2)]+[P[-1]]; S.wire('Vine', mat, [(x, r, top(x, r, sy, parts, default)-sy*w*lift) for x, r in P], w, flow=True)
def leaf(mat, a, b, w, sy, parts=None, up=2, lift=3): S.leaf('Leaf', mat, a, b, w, top((a[0]+b[0])/2, (a[1]+b[1])/2, sy, parts)-sy*up, sy*lift, -sy*3)
ALL = ROCK+[BL]; LOW = [GRIP, POM]
for sy in (1, -1):
    shard('red', (326, 780), (284, 824), 10, sy); shard('white', (276, 850), (327, 913), 12, sy); shard('blue', (422, 898), (484, 868), 13, sy); shard('blue', (366, 918), (402, 951), 11, sy); shard('blue', (341, 938), (368, 962), 9, sy, parts=ROCK[:1]); shard('red', (386, 972), (404, 952), 8, sy, cy=-sy*16)
    y = [top(x, r, sy) for x, r in ((424, 840), (420, 824), (436, 812), (452, 804))]; S.branch('Shard', 'red', [(417, 849, 436, 841, 8, y[0]), (407, 823, 434, 823, 10, y[1]), (424, 809, 441, 818, 10, y[2]), (452, 797, 463, 808, 8, y[3])], 3)
    vine([(312, 735), (327, 750), (334, 768), (328, 786), (319, 800), (322, 820)], 5.5, sy); vine([(327, 790), (318, 812), (307, 830), (296, 842)], 6, sy); vine([(314, 874), (326, 895), (336, 912), (350, 925), (366, 941), (379, 955)], 7, sy); vine([(374, 950), (386, 964), (393, 984), (391, 1006)], 6, sy, [*ROCK[:1], GRIP], default=8)
    vine([(371, 715), (368, 703), (358, 698), (348, 704), (348, 716), (356, 723), (368, 730), (376, 741), (388, 744), (397, 736), (396, 727), (389, 729)], 3.2, sy, ALL); vine([(291, 716), (282, 701), (280, 687), (285, 675), (288, 662)], 4.5, sy, ALL, default=3)
    vine([(256, 808), (240, 806), (232, 815), (238, 824), (251, 822)], 2.8, sy); vine([(459, 812), (464, 828), (471, 840), (482, 842)], 2.8, sy); vine([(302, 898), (305, 914), (309, 930), (318, 942)], 4, sy)
    vine([(353, 1028), (357, 1044), (360, 1060), (370, 1075), (383, 1087), (396, 1097), (404, 1107), (390, 1112), (373, 1120)], 6.5, sy, LOW, default=8); vine([(361, 1116), (350, 1124), (346, 1136), (351, 1148)], 3.2, sy, LOW)
    for m, a, b, w in (('leaf', (300, 727), (274, 738), 8), ('leaf', (305, 728), (287, 758), 10), ('leaf', (314, 736), (303, 761), 7), ('leaf', (303, 714), (294, 694), 5.5), ('leaf', (318, 713), (334, 699), 4)): leaf(m, a, b, w, sy, ALL)
    for m, a, b, w in (('white', (302, 719), (268, 721), 8.5), ('white', (309, 721), (316, 748), 8.5), ('white', (312, 719), (330, 716), 7), ('red', (307, 720), (314, 687), 9), ('red', (308, 719), (289, 717), 4.5), ('red', (307, 718), (319, 726), 5)): leaf(m, a, b, w, sy, ALL, up=6)
    for m, a, b, w in (('leaf', (284, 812), (251, 846), 12), ('leaf', (282, 814), (272, 854), 12), ('leaf', (280, 812), (299, 846), 11), ('leaf', (274, 808), (246, 815), 8), ('leaf', (270, 806), (246, 793), 8), ('leaf', (268, 806), (264, 781), 8), ('leaf', (272, 846), (262, 884), 8), ('leaf', (458, 808), (489, 789), 10), ('leaf', (456, 803), (480, 781), 8), ('leaf', (304, 905), (322, 926), 8), ('leaf', (347, 918), (376, 922), 7)): leaf(m, a, b, w, sy, up=5)
    for m, a, b, w in (('white', (256, 812), (239, 812), 6), ('red', (258, 816), (244, 809), 3.5), ('red', (288, 816), (270, 798), 7), ('white', (286, 814), (280, 797), 5)): leaf(m, a, b, w, sy, up=8)
    for m, a, b, w in (('red', (353, 1041), (331, 1037), 6), ('red', (352, 1040), (343, 1028), 4.5), ('leaf', (355, 1044), (342, 1062), 5)): S.leaf('Leaf', m, a, b, w, -sy*9, sy*2.5, -sy*1)
S.branch('Shard', 'blue', [(447, 886, 473, 886, 9), (449, 898, 473, 899, 9), (461, 913)], 2)
grey = lambda p: abs(p[0]-p[2]) < .05
S.paint(sys.argv[1], 'maforlis', {
    'slab': dict(color=hexa('#a59c98'), pic=.85, line=.9, dark=.6, jit=.08, side=.05, tint=(.66, .675, .71), own=lambda p: p[1] > .12), 'rock': dict(color=hexa('#5d5651'), pic=.35, line=.55, grain=.1, dir=(.4, 0, 1), dark=.4, jit=.1, tint=(1.05, 1.05, 1.05), own=lambda p: grey(p) and abs(p[1]-(p[0]+p[2])/2) < .012 and .02 < p[1] < .5),
    'black': dict(color=hexa('#2e2c2b'), line=.5, grain=.06, dir=(1, 0, 1), jit=.18), 'leather': dict(color=hexa('#3e2b1e'), line=.35, grain=.2, dir=(1, 0, .3)), 'green': dict(color=hexa('#4a581f'), line=.5, grain=.2, jit=.1), 'leaf': dict(color=hexa('#4e6024'), line=.55, jit=.14, side=.3),
    'red': dict(color=hexa('#7c2a1a'), line=.55, jit=.12, side=.3), 'blue': dict(color=hexa('#2f5679'), line=.65, jit=.14, side=.3), 'white': dict(color=hexa('#a39d99'), line=.7, jit=.06, side=.3)})
