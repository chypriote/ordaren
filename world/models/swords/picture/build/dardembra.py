# Dardembra: each facet of the model is a facet of the paint. Measures are pixels of Nico's picture.
# python3 dardembra.py <out folder>
import sys, math
from swordkit import Sword, hexa
S = Sword('dardembra.webp', 372.5, 1219, 713)
edge = [(0, 73), (4, 118), (7.5, 165), (10.2, 215), (12.5, 300), (15, 400), (17.5, 500), (20, 600), (23, 700), (26, 778), (24, 800), (22, 830)]
bevel = [(1.6, 120, 1.2), (4.2, 165, 1.8), (6.4, 215, 2.3), (8.4, 300, 3), (10.4, 400, 3.5), (12.2, 500, 4.1), (14, 600, 4.6), (16.2, 700, 5), (19, 775, 5.6), (17, 800, 6), (16, 830, 6)]
ridge = [(0, 92, 1.5), (0, 190, 3.8), (0, 300, 5), (0, 395, 6.6), (0, 520, 7.4), (0, 640, 9), (0, 745, 9.6), (0, 830, 11)]
S.blade('steel', edge, bevel, ridge, cx=372.5, shift=lambda r: 45 if r < 750 else 0)
S.vein('vein', [(372, 256, .3), (374, 278, 1.1), (382, 320, 1.8), (375, 350, 1.8), (361.5, 404, 1.5), (367, 424, 1.5), (376, 441, 1.5), (384, 463, 1.5), (382.5, 503, 1.5), (372, 558, 2.1), (361, 600, 2.1), (370, 626, 2.1), (384, 652, 2.1), (379, 674, 2.1), (371, 702, 2.2), (362, 748, 2.2), (357, 772, 1)], high=1)
# ---------- the star
C = (372.5, 852); W = []
half = [(0, 771), (23, 800), (40.5, 814), (49, 832), (64.5, 852), (49, 874), (40.5, 892), (25, 906), (0, 934)]; out = [(C[0]-x, r) for x, r in half]+[(C[0]+x, r) for x, r in half[-2:0:-1]]
ring = [(C[0]-41*math.sin(k*math.pi/8), C[1]-41*math.cos(k*math.pi/8)) for k in range(16)]; dip = [(.55*a+.45*c, .55*b+.45*d) for (a, b), (c, d) in zip(out, ring)]
W.append(S.plate('Star', 'metal', [(34, ring), (27, dip), (15, out), (-15, out), (-27, dip), (-34, ring)]))
for tip, a, m, b in (((254, 729), (348, 799), (330, 812), (311, 827)), ((144, 852), (311, 827), (307, 852), (312, 879)), ((253.5, 981), (311, 879), (331, 893), (348, 909))):
    for k in (1, -1):
        X = lambda p: (C[0]+k*(p[0]-C[0]), p[1]); inn = lambda p, t=.55: (p[0]+(C[0]-p[0])*t, p[1]+(C[1]-p[1])*t); mid = lambda p, t: (p[0]+(tip[0]-p[0])*t, p[1]+(tip[1]-p[1])*t)
        R = [[(*X(q), y) for q, y in ((f(a), 0), (f(m), -d), (f(b), 0), (f(m), d))] for f, d in ((inn, 12), (lambda p: p, 14.5), (lambda p: mid(p, .5), 7.5))]
        W.append(S.rings('Spike', 'metal', [[(tip_x, 0, tip_r) for tip_x, tip_r in [X(tip)]]]+[[(x, y, r) for x, r, y in q] for q in R[::-1]], flow=False))
S.union('Star', 'metal', W)
for sy in (1, -1):
    c = lambda q, y: [(C[0]+q*math.sin(k*math.pi/10), sy*y, C[1]-q*math.cos(k*math.pi/10)) for k in range(20)]; S.rings('Setting', 'rim', list(map(list, zip(*[c(41.5, -31), c(40.5, -37), c(37.5, -37), c(36.5, -31)]))), loop=True, flow=False)
S.gem('stone', *C, [(37, 31), (36, 36), (21.5, 43)], n=10, point=.8)
# ---------- grip and pommel
S.turned('Grip', 'leather', 372, [(r, 22, 18.5) for r in (905, 950, 995, 1040, 1085, 1132)])
S.straps('Strap', 'strap', 372, 905, 1124, 21, 17.5, 67, 13, thick=3.2, starts=2, phase=0)
S.turned('Collar', 'leather', 372, [(1129, 22, 18.5), (1131, 25, 21), (1136.5, 25.5, 21.5), (1139, 23, 19)])
S.knot('Pommel', 'metal', [(1138, 347, 397, 18.5, .7, 0), (1156, 338.5, 405.5, 29, .68, 0), (1180, 353.5, 390.5, 17, .68, 1), (1204, 357.5, 386.5, 13, .68, 1), (1219, 367, 377, 5, .7, 0)], 2)
grey = lambda p: abs(p[0]-p[2]) < .14 and p[1] > .05
S.paint(sys.argv[1], 'dardembra', {
    'steel': dict(color=hexa('#85878a'), pic=.8, line=.8, jit=.08, tint=(1.05, 1.07, 1.15), own=grey), 'vein': dict(color=hexa('#a9abad'), line=.5, side=.5),
    'metal': dict(color=hexa('#7d7a75'), pic=.75, line=.9, dark=.4, jit=.05, tint=(1.16, 1.2, 1.29), own=grey), 'rim': dict(color=hexa('#616059'), line=.9),
    'stone': dict(color=hexa('#54446b'), pic=.7, line=.35, jit=.08, own=lambda p: p[2] > p[1]*1.15),
    'leather': dict(color=hexa('#58391f'), line=.3, grain=.2, dir=(.9, 0, .45)), 'strap': dict(color=hexa('#3a3a35'), line=.35, grain=.15, dir=(.9, 0, .45))})
