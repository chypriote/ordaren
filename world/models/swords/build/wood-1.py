# The first great sword of the school of wood: python3 wood-1.py <out folder>. Measures are millimeters: x from the middle, y up from the middle of the stone.
import sys, math
import numpy as np
from schoolkit import Sword, hexa, BLADES
LOW = -392; S = Sword(None, 0, -LOW, 1000); Y = lambda y: -y
B = BLADES['wood']['blades'][0]
# ---------- blade: a leaf with its veins
R_, L_, M_ = B['right'], B['left']+[B['right'][-1]], B['mid']; tip = R_[-1]
side = lambda L, y: float(np.interp(y, [p[1] for p in L], [p[0] for p in L])); rows = [1120, 1060, 1000, 930, 860, 780, 700, 610, 520, 420, 320, 230, 140, 60, 15]
half = lambda y: float(np.interp(y, (25, 500, 900, 1100, 1190), (11, 10, 8, 5, 1)))
def edge(L): return [(tip[0], Y(tip[1]))]+[(side(L, y), Y(y)) for y in rows]
def bevel(L): return [(side(L, y)+(side(M_, y)-side(L, y))*min(.5, 13/abs(side(M_, y)-side(L, y))+.06), Y(y), half(y)*.72) for y in rows[1:]]
ridge = [(side(M_, y), Y(y), half(y)) for y in (1085, 930, 740, 560, 380, 200, 15)]
BL = S.blade('steel', edge(L_), bevel(L_), ridge, bevel(R_), edge(R_))
inside = lambda x, y: side(L_, y)+13 < x < side(R_, y)-13
def along(P, w):
    P = [np.array(p, float) for p in P]; Q = [a+(b-a)*k/3 for a, b in zip(P, P[1:]) for k in range(3)]+[P[-1]]; Q = Q[:next((i for i, q in enumerate(Q) if not inside(*q)), len(Q))]
    return [(q[0], Y(q[1]), .4 if i == len(Q)-1 else w*(1-.6*i/len(Q))) for i, q in enumerate(Q)]
for m in B['marks'][1:]:
    if m['w'] > 2: L = along(m['p'], 3.6); len(L) > 2 and S.vein('vein', L, high=.8, on=BL)
S.vein('vein', on=BL, pts=[(side(M_, y), Y(y), w) for y, w in ((1060, .4), (980, 2), (880, 2.6), (760, 3), (640, 3.3), (520, 3.6), (400, 3.8), (280, 4), (160, 4.2), (70, 4.2))], high=.9)
# ---------- hilt: old bronze in the shape of roots
def arm(path, seed, name='Roots', k=1):
    'path: (x, y, half width, half depth, depth of the middle), the first point is the tip'
    R = [(k*path[0][0], Y(path[0][1]), path[0][4])]
    for i, (x, y, w, d, c) in enumerate(path[1:], 1):
        a, b = path[i-1], path[min(i+1, len(path)-1)]; t = np.array([b[0]-a[0], b[1]-a[1]], float); t /= np.hypot(*t); R.append((k*(x-t[1]*w), Y(y+t[0]*w), k*(x+t[1]*w), Y(y-t[0]*w), d, c))
    return S.branch(name, 'root', R, seed)
W = [S.knot('Roots', 'root', [(Y(66), -24, 24, 18), (Y(46), -41, 41, 27), (Y(14), -56, 56, 37), (Y(-18), -56, 56, 38), (Y(-44), -43, 43, 34), (Y(-66), -29, 29, 27), (Y(-84), -21.5, 21.5, 19, .7, 0)], 2)]
for k in (1, -1):
    for s in (1, -1):
        W.append(arm([(198, 62, 0, 0, 30*s), (181, 40, 5, 5, 28*s), (160, 20, 8, 8, 25*s), (138, 12, 10, 10, 22*s), (112, 20, 12, 12, 19*s), (86, 28, 13.5, 14, 16*s), (60, 22, 15, 17, 13*s), (34, 8, 17, 18, 10*s)], 1, k=k))
        W.append(arm([(149, 112, 0, 0, 30*s), (144, 92, 3.5, 4, 28*s), (134, 77, 5, 5, 26*s), (116, 69, 6, 6, 24*s), (103, 55, 7, 7, 21*s), (97, 34, 9, 8, 19*s)], 2, k=k))
        W.append(arm([(4, 284, 0, 0, -10*s), (15, 252, 4, 4.5, -11*s), (20, 218, 5.5, 5.5, -12*s), (17, 184, 6, 6, -13*s), (9, 152, 7, 7, -14*s), (13, 120, 8.5, 8, -16*s), (28, 92, 10.5, 10, -19*s), (41, 64, 13, 12, -22*s), (44, 30, 15, 14, -22*s), (36, -10, 14, 13, -18*s)], 3, k=k))
        W.append(arm([(0 if k > 0 else 4, -92, 0, 0, -20*s), (k*0+10, -76, 5, 5, -24*s), (26, -56, 8, 7, -29*s), (42, -30, 9, 8, -32*s), (50, 0, 9, 8, -30*s)], 4, k=k))
    W.append(arm([(178, -76, 0, 0, 0), (174, -52, 4.5, 5, 0), (163, -28, 7, 7, 0), (142, -12, 9, 9, 0), (114, -7, 11, 11, 0), (84, -14, 13, 14, 0), (54, -25, 16, 18, 0), (30, -32, 17, 18, 0)], 5, k=k))
q = .74; W += S.frame('root', S.seat(0, 0, q), [(1.34*x, 1.27*y) for x, y in S.seat(0, 0, q)], [43, 41, 40, 41, 43, 41, 40, 41], mid=.42, out=10, back=14, lift=3)
S.union('Roots', 'root', W); S.stone('green', 0, 0, q*1.01, 40)
# ---------- grip with two roots round it, and a knot at the end
S.turned('Grip', 'leather', 0, [(Y(y), 21.5, 18.5) for y in (-74, -120, -170, -220, -270, -336)]); S.straps('Cord', 'cord', 0, Y(-84), Y(-330), 20.8, 17.9, 19, 3.6, thick=1.5, up=-1)
for j in (0, 180):
    R = []; n = 46
    for i in range(n):
        a = math.radians(22.5*i+j+100); r = Y(-80)+i*(252/(n-1)); g = 1-.35*max(0, 1-i/8)-.1*max(0, 1-(n-1-i)/8); f = lambda p, z: ((21+p*g)*math.cos(a), (18+p*g)*math.sin(a), r+z*g); R.append([f(-4, -11), f(4, -9), f(8, .5), f(4, 9), f(-4, 11)])
    S.rings('Vine', 'root', R)
W = [S.knot('Knot', 'root', [(Y(-322), -21, 21, 19, .7, 0), (Y(-334), -28, 28, 26), (Y(-351), -32, 32, 30), (Y(-368), -25, 25, 24), (Y(-380), -13, 13, 12)], 6)]
for i in range(6):
    a = math.radians(60*i+30); c, s = math.cos(a), math.sin(a); R = []
    for d, y, w, h in ((21, -309, 0, 0), (25.5, -320, 4.5, 4), (35, -336, 6, 5), (38.5, -353, 6.5, 5.5), (29, -372, 6, 5), (15, -385, 5, 4.5), (4, LOW, 0, 0)):
        p = lambda o, t: ((d+o)*c-t*s, (d+o)*.94*s+t*c, Y(y)+(o*.5 if y < -355 else -o*.3)); R.append([p(0, 0)] if not w else [p(-h, 0), p(0, w), p(h, 0), p(0, -w)])
    W.append(S.rings('Knot', 'root', R))
S.union('Knot', 'root', W)
S.paint(sys.argv[1], 'wood-1', {
    'steel': dict(color=hexa('#8b9196'), line=.9, jit=.1, side=.34, tint=(1.05, 1.07, 1.1)), 'vein': dict(color=hexa('#7f8a82'), line=.6, side=.6),
    'root': dict(color=hexa('#7b6440'), line=.65, grain=.2, dark=.45, jit=.06, fine=.3, creep=2.2, soft=3, patina=lambda p, n: .75 if p[2] > -40 and p[2] < 70 or p[2] > 320 else 1.3, **{'patina color': hexa('#4a7357')}),
    'green': dict(color=hexa('#1f9d52'), line=.55, jit=.14), 'leather': dict(color=hexa('#2e3424'), line=.2, grain=.14, dir=(1, 0, .1)), 'cord': dict(color=hexa('#59653a'), line=.4)})
