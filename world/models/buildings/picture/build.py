# The buildings of the new style. python3 build.py <out folder> [name ...]
# A building is made of the parts in kit.py. Meters, z up, front toward -y.
import sys; from kit import *; from mathutils.bvhtree import BVHTree
PI = math.pi; BASIC = ['wood', 'woodlight', 'iron', 'dark']
FLOOR = 2.9                             # one floor of a house of two floors: a room of 2.6 m and the beams above it
# ---------- the gates of Valmor. The road runs along y
def gate_houses():
    Hh, Wd, Dp, RISE, CX = 19*COURSE, 4.3, 6, 3.7, 4.75; yf, yb = -Dp/2, Dp/2
    for s in (-1, 1):
        x0, x1 = s*CX-Wd/2, s*CX+Wd/2
        F = Side((x0, yf, 0), (1, 0, 0), Wd, Hh, proud=8); B = Side((x1, yb, 0), (-1, 0, 0), Wd, Hh, proud=6)
        L = Side((x0, yb, 0), (0, -1, 0), Dp, Hh, proud=5, lump=.06 if s < 0 else 0); R_ = Side((x1, yf, 0), (0, 1, 0), Dp, Hh, proud=5, lump=.06 if s > 0 else 0)
        if s < 0:
            F.window(1.95, 3.75, 1, 1.25, shut='c'); bar(F.P, .65, 3.05, 2.94)
            for i in range(3): F.slit(1.15+i*.72, 1.5)
            B.door(2.95); B.window(1.15, 3.8, .8, 1.0, shut='c'); L.slit(3.6, 1.8)
        else:
            F.window(1.2, 3.75, .95, 1.25, shut='l', mat='blue'); F.window(3.05, 3.75, .95, 1.25, shut='lr', mat='blue'); F.window(1.95, 1.25, .95, 1.25, shut='c', mat='blue')
            B.door(1.25); B.window(2.95, 3.7, .9, 1.1, shut='c', mat='blue'); R_.window(3.6, 3.7, .8, 1.0, shut='c', mat='blue')
        for w in (F, B, L, R_): w.build()
        for y, u, xx in ((yf, 1, x0), (yb, -1, x1)): gable_wall((xx, y, Hh), (u, 0, 0), Wd, RISE)
        gable((s*CX, 0, Hh), Dp, Wd, RISE, PI/2, over=.75, eave=.66)
        for y, d in ((yf, -1), (yb, 1)):        # timber of the gable
            k = y+d*.1; beam((s*CX-Wd/2-.3, k, Hh+.02), (s*CX+Wd/2+.3, k, Hh-.03), .28, .32, 'woodlight')
            for a in (-1, 1): box('wood', (s*CX+a*(Wd/2-.14), y+d*.08, Hh-1.05), (.3, .2, .92)); beam((s*CX+a*(Wd/2+.02), y-.35*d, Hh-1.7), (s*CX+a*(Wd/2+.5), y-.35*d, Hh-1.06), .18, .2)
            if (s > 0) == (d < 0): beam((s*CX-.55, k, Hh+.1), (s*CX-.55, k, Hh+2.1), .2, .2); beam((s*CX+.45, k, Hh+.1), (s*CX+.45, k, Hh+2.3), .2, .2)
        chimney(s*(CX-1), .3 if s < 0 else -.5, Hh+1.3, Hh+5.1-(.25 if s > 0 else 0), 1, top=1)
        steps((s*(CX+Wd/2-.35), yf+.3, 0), -38, s)
    X, Y0, Y1, TOP = CX-Wd/2, -2.45, -.15, 4.66; ARC = [(-2.1, 2.1), (-1.78, 2.85), (-1.22, 3.42), (-.6, 3.78), (0, 3.98), (.6, 3.78), (1.22, 3.42), (1.78, 2.85), (2.1, 2.1)]
    arch_wall(X, Y0, Y1, TOP, ARC); coping(X, Y0, Y1, TOP, h=.17); banner(at((0, Y0, 0), (1, 0, 0))[0], 0, 4.5, 1.15, 1.45); leaves(2.08, Y0-.36, ARC, 118)
def gate_equal():
    CX, Wd, Dp, Hh = 4.5, 4.1, 5, 6.72
    for s in (-1, 1):
        x = s*CX; loft('brick', [rect(x, 0, Wd+.3, Dp+.3, 0, 2, 2), rect(x, 0, Wd+.12, Dp+.12, 1.92, 2, 2), rect(x, 0, Wd, Dp, 4.3, 2, 2), rect(x, 0, Wd+.06, Dp+.06, Hh, 2, 2)], [0, .07, .07, 0], t=(.84, 1), top=False)
        P = at((x, -Dp/2, 0), (1, 0, 0))[0]
        for z in (2.5, 4.9): box('dark', P(0, z, .03), (.3, .14, 1.15), t=(1, 1, 1)); bar(P, -.4, .4, z+1.24, .04, .18, mat='block'); bar(P, -.34, .34, z-.07, .04, .14, mat='block')
        P, M, _ = at((x, Dp/2+.16, 0), (-1, 0, 0)); d = s*.35; boards(P, M, d, .05, 1.15, 2.1, .06, 'door', 4, strips=(.18, .78)); bar(P, d-.85, d+.85, 2.3, .1, .24)
        for a in (-1, 1): beam(P(d+a*.66, 0, .04), P(d+a*.66, 2.2, .04), .16, .16, 'woodlight')
        steps((s*(CX+Wd/2-.1), -Dp/2+.55, 0), -20, s, n=5, high=6)
    X, Y0, Y1 = CX-Wd/2, -1.7, .9; ARC = arch_points(2.05, 2.05, 3.8, 8); arch_wall(X, Y0, Y1, 4.48, ARC)
    for y in (Y0+.14, Y1-.14):          # the two low walls of the bridge
        box('brick', (0, y, 4.48), (2*X, .3, .64), skip=('bottom',)); k = -X
        while k < X-.05: w = min(.82, X-k); box('block', (k+w/2, y, 5.12), (w-.02, .42, .16*rnd.uniform(.9, 1.15))); k += w
    banner(at((0, Y0, 0), (1, 0, 0))[0], 0, 5.3, 1.35, 1.9, e=.28); leaves(1.98, Y0-.38, ARC, 94, 'door', 'wood')
    for y in (-1.9, 1.9): beam((-X-.3, y, Hh-.14), (X+.3, y, Hh-.14), .3, .3)
    W_, D_, z = 2*CX+Wd+1.5, Dp+1.5, Hh-.05; f = lambda w, d, z, sag=0: [p+V((0, 0, -sag*(1-min(1, abs(p.x)/3.5)))) for p in rect(0, 0, w, d, z, 9, 4)]
    cone('olive', [f(W_, D_, z), f(W_-1.9, D_-2.1, z+1.25), f(W_-3.5, D_-4.1, z+2.35), f(W_-4.9, .5, z+3.2, .12)], ((.74, .73, .6), (1, 1, 1)), .12, th=.36)
    ridge((-(W_-5.6)/2, 0, z+3.15), ((W_-5.6)/2, 0, z+3.15), 1, .95, .25, 'olive', size=.6, high=.32)
def gate_unequal():
    def tower(x, h):
        loft('brick', [rect(x, 0, 4, 4.4, 0), rect(x, 0, 3.8, 4.2, h)], tri=False, t=(.94, 1), top=False)
        for a in (-1, 1):               # a town does not pay for more cut stone: feet, and a few stones where a corner was mended
            for b in (-1, 1):
                loft('brownstone', [rect(x+a*q, b*(q+.2), w, w, z) for q, w, z in (((1.78, 1.45, 0), (1.76, 1.3, .5), (1.72, .7, 1.05+.15*a*b)) if a*x > 0 else ((1.58, 1.1, 0), (1.57, 1.05, .5), (1.72, .6, .95)))], [0, .07, .04], t=(.78, 1), ends=False)
                for z, n in ((h*.3+.7*a*b, 3), (h*.62-.5*a, 2)) if h > 8 else (((h*.45+.6*b, 3),) if a != b else ()):
                    for _ in range(n): k = rnd.uniform(.42, .62); q = 1-.05*z/h; w = rnd.uniform(.42, .62); box('brownstone', (x+a*(2.03*q-w/2), b*(2.23*q-.27), z), (w, .54, k-.015), t=tone(.82, 1, .01)); z += k
    for x, h in ((-4.2, 9.6), (4.2, 6.72)): tower(x, h)
    f = lambda w, d, z: rect(-4.2, 0, w, d, z, 3, 3); z = 9.5
    cone('olive', [f(5.5, 5.9, z), f(4.5, 4.9, z+1.5), f(3.1, 3.4, z+3.3), f(1.5, 1.7, z+4.6), f(.5, .5, z+5.0)], ((.66, .63, .5), (1, .98, .94)), .1, th=.35)
    for a in (-1, 1): beam((-4.2+a*1.2, -2.05, 8.7), (-4.2+a*1.2, -2.6, 9.4), .18); beam((-4.2+a*1.2, 2.05, 8.7), (-4.2+a*1.2, 2.6, 9.4), .18)
    loft('brick', [rect(4.2, 0, 3.8, 4.2, 6.72), rect(4.2, 0, 4.4, 4.8, 7.0), rect(4.2, 0, 4.4, 4.8, 7.68)], tri=False, t=(.9, 1), o=(0, 0, 0))
    for q in (((2.3, -2.15), (6.1, -2.15)), ((2.3, 2.15), (6.1, 2.15))): merlons('block', *q, 7.66, .62, .6, .45, .75)
    for q in (((2.25, -2.15), (2.25, 2.15)), ((6.15, -2.15), (6.15, 2.15))): merlons('block', *q, 7.66, .62, .6, .45, .75, False)
    X = 2.32; ARC = arch_points(1.7, 2.3, 3.75, 8, .1); arch_wall(X, -.75, .75, 4.3, ARC, stone='block', n=11, w=.45); box('woodlight', (0, 0, 4.3), (2*X+.1, 2.5, .2))
    for a in (-1.6, 0, 1.6): beam((a, -1.45, 4.22), (a, 1.45, 4.22), .2, .2)
    for y in (-1.15, 1.15):
        for z in (4.95, 5.4): beam((-X, y, z), (X, y, z), .12, .14, 'woodlight')
        for a in (-2.1, -1.05, 0, 1.05, 2.1): beam((a, y, 4.5), (a, y, 5.55), .16)
    banner(at((-4.2, -2.12, 0), (1, 0, 0))[0], 0, 8.2, 1.45, 3.1, e=.34, tip=.5); leaves(1.66, -.98, ARC, 84, 'door', 'wood')
    P, M, _ = at((4.2, 2.15, 0), (-1, 0, 0)); low_door(P, M, .1, .06, stone='block'); P, M, _ = at((-4.2, 2.15, 0), (-1, 0, 0)); low_door(P, M, -.2, .06, stone='block')
    for x, h in ((-4.2, 6.6), (4.2, 4.9)): P = at((x, 2.05, 0), (-1, 0, 0))[0]; box('dark', P(0, h, .05), (.3, .2, 1.2), t=(1, 1, 1)); bar(P, -.4, .4, h+1.28, .1, mat='block')
    steps((-6.1, -.2, 0), 8, -1, n=6, high=8); steps((6.1, .3, 0), -8, 1, n=5, high=6)
def gate_round():
    CX = 4.3
    for s in (-1, 1):
        x = s*CX; n = 10; loft('brick', [ring(x, 0, 2.5, .9, n), ring(x, 0, 2.42, 2.9, n), ring(x, 0, 2.36, 4.9, n), ring(x, 0, 2.34, 6.72, n)], .04, t=(.84, 1), top=False)
        loft('rubble', [ring(x, 0, 2.72, 0, n), ring(x, 0, 2.66, .7, n), ring(x, 0, 2.44, 1.0, n)], [0, .08, .03], t=(.82, 1), top=False)
        cone('thatch', [ring(x, 0, 3.05, 6.5, n), ring(x, 0, 2.1, 8.2, n), ring(x, 0, 1.1, 10.1, n), ring(x, 0, .22, 11.7, n)], STRAW, .09)
        loft('wood', [ring(x, 0, .3, 11.75, 6), ring(x, 0, .22, 12.1, 6), ring(x, 0, .1, 12.25, 6), ring(x, 0, .2, 12.5, 6), ring(x, 0, .01, 13.1, 6)], t=(.8, 1), top=False)
        A = [-PI/2-s*.63, PI/2+s*.1, -PI/2+s*2.2 if s > 0 else PI]
        for k, a in enumerate(A): c = V((x+2.35*math.cos(a), 2.35*math.sin(a), 0)); P = at(c, (-math.sin(a), math.cos(a), 0))[0]; pointed(P, 0, (4.6, 4.9, 3.2)[k], .42, 1.15, 'block')
        a = PI/2-s*.6; P, M, _ = at((x+2.36*math.cos(a), 2.36*math.sin(a), 0), (-math.sin(a), math.cos(a), 0)); low_door(P, M, 0, .42)
        steps((x+s*2.1, -.9, 0), -28, s, n=6, high=8, cap='rubble')
    X = 2.1; ARC = [(-1.85, 2.2), (-1.5, 2.9), (-.95, 3.3), (-.45, 3.42), (0, 3.45), (.45, 3.42), (.95, 3.3), (1.5, 2.9), (1.85, 2.2)]; arch_wall(X, -.95, .95, 3.95, ARC, stone='rubble', n=9, w=.42)
    box('woodlight', (0, 0, 3.95), (4.3, 2.5, .2))
    for y in (-1.1, 1.1):
        for z in (4.5, 5.0): beam((-X, y, z), (X, y, z), .12, .15, 'woodlight')
        for a in (-1.95, 1.95): beam((a, y, 4.1), (a, y, 6.5), .22); beam((a, y, 5.5), (a*.5, y, 6.4), .15, .17)
        for a in (-1.25, -.42, .42, 1.25): beam((a-.35, y, 4.2), (a+.35, y, 4.95), .1, .12)
        beam((-X, y, 6.5), (X, y, 6.5), .24, .24)
    gable((0, 0, 6.6), 3.6, 2.2, 1.35, over=.15, eave=.55, th=.3, trim=None, cell=1.1); banner(at((0, -1.1, 0), (1, 0, 0))[0], 0, 6.25, 1.35, 2.5, tip=.4); leaves(1.8, -1.35, ARC, 94)
# ---------- the halls of the orders: one room of 13 x 30 m, walls of 10 m
def low_house(x, y, ry, L, D=5.2, olive=False):
    'a low house that leans on a wall; its back is at x, y and its front looks along -y before the turn'
    M = Matrix.Rotation(ry, 3, 'Z'); Q = lambda a, b, c: V((x, y, 0)) + M @ V((a, b, c)); H, T = 3.2, 5.5; u = M @ V((1, 0, 0)); v = M @ V((0, 1, 0)); roof = 'olive' if olive else 'thatch'
    F = Side(Q(-L/2, -D, 0), u, L, H, proud=7, lump=.05); F.door(L*.56, 1.2, 2.2, step=None); F.window(L*.8, 1.3, .6, .7); F.window(L*.22, 1.3, .7, .7, shut='c'); F.build()
    for a, d in ((-1, -v), (1, v)):
        o = Q(a*L/2, 0 if a < 0 else -D, 0); S = Side(o, d, D, H, proud=3, lump=.04); S.build(); k = [Q(a*L/2, -D, H), Q(a*L/2, 0, H), Q(a*L/2, 0, T)]; face('brick', k if a > 0 else k[::-1], tone(.9, 1), V((o.x, o.y, 0)), d)
    m = (T-H)/D; slope(Q(-L/2-.4, -D-.6, H-.6*m), Q(L/2+.4, -D-.6, H-.6*m), Q(L/2+.4, .05, T), Q(-L/2-.4, .05, T), .34, roof, STRAW, 1.7, lump=.12)
    beam(Q(-L/2-.3, -D-.35, H-.35*m-.1), Q(L/2+.3, -D-.35, H-.35*m-.1), .2)
def hall(order, form, stone, cut, side, poor=False, olive=False, back=1):
    W_, D, H, R_ = 13, 30, 9.92, 7; y0 = -D/2; houses = dict(right=1, left=-1, back=0)[side]; lum = .05 if form == 'arch' or poor else 0
    near = lambda s, y: s == houses and -4.5 < y < 10.5
    for s in (-1, 1):
        by = lambda y: (y-y0) if s > 0 else (-y0-y)
        S = Side((s*W_/2, y0 if s > 0 else -y0, 0), (0, s, 0), D, H, stone, lump=lum, cells=3.4, proud=12, edge=.07, keep=[(by(y0+4.5+i*7)-.8, 4.2, 1.6, 5.1) for i in range(4)]).build()
        for i in range(5):
            y = y0+1.0+i*7.0
            if not near(s, y): buttress(S.P, by(y), stone, ((3.2, 1.7), (6.6, 1.1)) if order != 'nagarast' else ((1.1, 1.8), (5.2, 1.3), (7.8, .8)), 1.35)
        for i in range(4):
            y = y0+4.5+i*7.0; low = near(s, y); pointed(S.P, by(y), 6.5 if low else 4.5, 1.15, 2.5 if low else 3.7, cut)
        if poor:
            for x, z, w, h in ((3, 8.1, 3.2, 1.5), (13.4 if s > 0 else 17, 1.0, 2.4, 1.6), (24, 7.6, 2.8, 1.8)) if s > 0 else ((5, 7.9, 3, 1.7), (22.5, 1.1, 2.6, 1.6)): patch(S.P, S.M, x, z, w, h)
    for y, s in ((y0, 1), (-y0, -1)):
        S = Side((-s*W_/2, y, 0), (s, 0, 0), W_, H, stone, lump=lum, cells=3.2, proud=6, edge=.07, keep=[(2.4, 0, 8.2, 9)]).build(); P = at((0, y, 0), (s, 0, 0))[0]
        a, b, c = P(-W_/2, H), P(W_/2, H), P(0, H+R_); m1, m2, m0 = a.lerp(c, .48), b.lerp(c, .52), P(rnd.uniform(-.8, .8), H)
        for t in ((a, m0, m1), (m0, b, m2), (m0, m2, m1), (m1, m2, c)): face(stone, t, tone(.9, 1, .01), V((-s*W_/2, y, 0)), (s, 0, 0))
        for a in (-1, 1):               # the flat stones along the gable, a little higher than the roof
            k = 7; L0, L1 = V((a*(W_/2+.85), 0, H-.55)), V((0, 0, H+R_+.55)); beam((L0.x*.98, y+s*.15, L0.z+.1), (L1.x, y+s*.15, L1.z), .78, .46, cut, (a*R_, 0, W_/2), (.45, .45, .45))
            for i in range(k): p, q = L0.lerp(L1, i/k+.002), L0.lerp(L1, (i+1)/k-.002); w = rnd.uniform(.62, .8); stone_beam(cut, (p.x, y+s*.15, p.z), (q.x, y+s*.15, q.z), rnd.uniform(.9, 1.02), w, (a*R_, 0, W_/2), 9, .045, core=False)
        box(cut, (0, y+s*.15, H+R_+.42), (.9, 1.0, .5))
        if s < 0:
            if back == 1: pointed(P, 0, H+.9, 1.1, 3.3, cut)
            else: [pointed(P, a, 3.9 if side != 'back' else 7.1, 1.1, 4.2 if side != 'back' else 2.6, cut) for a in (-3.2, 3.2)]
            for a in (-1, 1): buttress(P, a*(W_/2-1.0), stone, ((3.4, 1.7), (6.4, 1.0)), 1.4)
            if poor:
                for q in ((2.4, 6.2, 2.8, 2.1), (-3.2, .6, 2.8, 1.4), (-.9, 13.1, 1.5, 1.2)): patch(P, S.M, *q)
        else: front, FM = P, S.M
    for s in (-1, 1):
        m = R_/(W_/2); e = .75; slope((s*(W_/2+e), s*(-D/2+.3), H-e*m), (s*(W_/2+e), s*(D/2-.3), H-e*m), (0, s*(D/2-.3), H+R_), (0, s*(-D/2+.3), H+R_), .3, 'slate', SLATE, cells=(9, 2), lump=.12, hem=.05)
        if poor:
            n = V((s*R_, 0, W_/2)).normalized()
            for y, k, L, w in ((-9, .5, 5.5, 3.0), (9.5, .12, 5, 2.6)) if s > 0 else ((-2, .3, 5.5, 3.2),): at_ = lambda d, yy: V((s*(W_/2+e)*(1-d), yy, H-e*m+(R_+e*m)*d))+n*.4; d2 = k+w/11; slope(at_(k, y-s*L/2), at_(k, y+s*L/2), at_(d2, y+s*L/2*.85), at_(d2, y-s*L/2*.85), .16, 'thatch', STRAW, 1.3, lump=.05, hem=.22)
    beam((0, -D/2+.3, H+R_+.3), (0, D/2-.3, H+R_+.3), .5, .34, 'slate', t=(.9, .9, .9))
    if houses: low_house(houses*(W_/2), 3, houses*PI/2, 12.5, olive=olive)
    else: low_house(0, D/2, PI, 9.5, olive=olive)
    for i, w in enumerate((11, 9.8, 8.6)): box(cut, (0, y0-2.35+i*.3, i*.3), (w, 4.1-i*.6, .3), t=tone(.92, 1, .01))
    P = front; fl = .9; crossed_swords(P, order, stone, cut)
    if form == 'four':
        arched_door(P, 2.5, 3.7, fl, 'door', cut, stones_=9)
        for a in (-5.8, -2.4, 2.4, 5.8):
            r = .58 if poor else .68; c = P(a, 0, 1.45); q = lambda r, z: ring(c.x, c.y, r, z, 8)
            box(cut, (c.x, c.y, 0), (2*r+.75, 2*r+.75, fl), t=tone(.9, 1, .01)); loft(cut, [q(r+.28, fl), q(r+.24, fl+.5), q(r, fl+.85), q(r*.97, 2.9), q(r*.93, 4.2), q(r*.9, 5.6), q(r*.86, 7.1), q(r*.82, H-1.35), q(r+.24, H-.75), q(r+.32, H-.35)], [0, .02, .02, .03, .03, .03, .03, .02, .02, 0], t=(.86, 1))
        X = W_/2+.5; c = y0-1.05        # the stone beam on the columns: long stones, a row of teeth, and stones that stand out above them
        stone_beam(cut, (-X, c, H-.13), (X, c, H-.13), 2.05, .44, long=2.1, j=.04); beam((-X+.05, c, H+.17), (X-.05, c, H+.17), 1.85, .2, cut, t=(.7, .7, .7)); stone_beam(cut, (-X-.12, c, H+.38), (X+.12, c, H+.38), 2.5, .26, long=1.25, j=.04)
        [box(cut, (a*.66, c-.98, H+.08), (.34, .24, .19), t=tone(.84, 1, .01), skip=('top', 'back')) for a in range(-10, 11)]
        for a in (-1, 1): banner(P, a*4.1, 7.9, 1.6, 3.9, order, e=.5, tip=.45)
        if poor:
            for q in ((-1.9, 6.1, 2.4, 1.7), (4.1, 1.3, 2.3, 1.5), (-3.2, 11.0, 2.6, 1.4), (.6, 14.1, 1.6, 1.3)): patch(P, FM, *q)
    else:
        arched_door(P, 2.5, 3.7, fl, 'door', cut, stones_=9); pts = [(-3.5, fl), (-3.75, 2.9), (-3.7, 4.9), (-3.05, 6.9), (-1.75, 8.35), (0, 8.85), (1.75, 8.35), (3.05, 6.9), (3.7, 4.9), (3.75, 2.9), (3.5, fl)]
        voussoirs(P, pts, cut, 17, 1.15, 1.15)
        for a in (-1, 1): banner(P, a*5.72, 8.0, 1.4, 4.2, order, e=.3, tip=.6, tails=True)
        banner(P, 0, 8.1, 1.45, 3.3, order, e=.16, tip=.4)
def crossed_swords(P, order, stone, cut):
    'the sign of the knights on the front triangle, above the ground line of it. Each hall has its own'
    z, r = {'severast': (12.75, 1.6), 'nagarast': (12.35, 1.42), 'quintavorn': (12.6, 1.5), 'belisond': (12.75, 1.6), 'luctarond': (12.75, 1.6)}[order]; n = 14; C = [(r*math.cos(i/n*math.tau), z+r*math.sin(i/n*math.tau)) for i in range(n)]
    face(stone, [P(x, y, .1) for x, y in C], (.58, .58, .6))
    for i in range(n):                  # the ring around it
        if order == 'nagarast' and i in (2, 3, 10): continue
        a, b = (i+.03)/n*math.tau, (i+.97)/n*math.tau; q = lambda a, k: [P(k*math.cos(a), z+k*math.sin(a), e) for e in (0, .26)]; o, p = (q(a, r*.94), q(a, r*1.17)), (q(b, r*.94), q(b, r*1.17)); rough(cut, [o[0][0], o[1][0], o[1][1], o[0][1]], [p[0][0], p[1][0], p[1][1], p[0][1]], None, .015)
    if order in ('severast', 'belisond', 'luctarond'): sword(P, 0, z, PI*.27, cut, 2.9); sword(P, 0, z, PI*.73, cut, 2.9, e=.3)
    elif order == 'nagarast': sword(P, 0, z, -PI*.27, cut, 2.5); sword(P, 0, z, -PI*.73, cut, 2.5, .62, e=.3)      # poor knights: nobody mended it
    else: sword(P, -.1, z-.1, PI*.2, cut, 2.7); sword(P, .1, z-.1, PI*.8, cut, 2.7, e=.26); sword(P, 0, z+.1, PI/2, cut, 3.0, e=.38)
def patch(P, M, x, z, w, h):            # a hole in the stone, closed with bricks
    n = round(h/COURSE); z = round(z/COURSE)*COURSE
    for i in range(n): k = 1-abs(i-(n-1)/2)/n*.9; a, b = -w/2*k+rnd.uniform(-.25, .25), w/2*k+rnd.uniform(-.25, .25); box('brick', P(x+(a+b)/2, z+i*COURSE, .04), (b-a, .2, COURSE), M, tone(.86, 1, .01), ('back',))
# ---------- the castle of the count: 62 x 52 m
def house(x, y, w, d, h, ry=0, doorx=.4, rise=None, chim=False, wins=(.15, .75), lump=.05):
    M = Matrix.Rotation(ry, 3, 'Z'); Q = lambda a, b, c=0: V((x, y, 0)) + M @ V((a, b, c)); u, v = M @ V((1, 0, 0)), M @ V((0, 1, 0)); rise = rise or d*.44
    F, B = Side(Q(-w/2, -d/2), u, w, h, lump=lump), Side(Q(w/2, d/2), -u, w, h, lump=lump); L, R_ = Side(Q(-w/2, d/2), -v, d, h), Side(Q(w/2, -d/2), v, d, h)
    F.door(w*doorx, 1.3, 2.2, step=None); [F.window(w*k, 1.3 if h < 5 else 4.3, .8, .9, side=False) for k in wins]; B.window(w*.6, 1.3 if h < 5 else 4.2, .8, .9, side=False); R_.window(d*.45, 1.3 if h < 5 else 4.2, .7, .8, side=False)
    for s in (F, B, L, R_): s.build()
    gable_wall(Q(-w/2, d/2, h), -v, d, rise); gable_wall(Q(w/2, -d/2, h), v, d, rise); gable((x, y, h), w, d, rise, ry, over=.5, eave=.55, cell=4.4, mat='brown', lump=.12, trim=None)
    if chim: p = Q(w*.3, d*.18); chimney(p.x, p.y, h+rise*.3, h+rise+1.5, 1.1)
def well(x, y, roof='thatch', ry=0, r=1.15):
    loft('rubble', [ring(x, y, r, 0, 9), ring(x, y, r*.97, .42, 9, .7), ring(x, y, r*.95, .85, 9)], [0, .05, 0], t=(.78, 1), top=False); k = ring(x, y, r*.95, .85, 9); i_ = ring(x, y, r*.66, .88, 9); lo = ring(x, y, r*.66, .3, 9)
    for a in range(9): b = (a+1) % 9; face('rubble', (k[a], k[b], i_[b], i_[a]), tone(.85, 1)); face('rubble', (i_[a], i_[b], lo[b], lo[a]), (.5, .5, .5))
    face('dark', lo, (1, 1, 1)); M = Matrix.Rotation(ry, 3, 'Z'); Q = lambda a, b, c: V((x, y, c)) + M @ V((a, b, 0))
    for s in (-1, 1): beam(Q(s*r*.85, 0, .5), Q(s*r*.85, 0, 2.5), .17)
    beam(Q(-r*1.05, 0, 1.85), Q(r*1.05, 0, 1.85), .14, .14, 'woodlight'); beam(Q(.05, 0, 1.8), Q(.05, 0, .7), .05, .05, 'rope'); gable((x, y, 2.45), 2*r, 1.5, .75, ry, over=.3, eave=.2, th=.16, mat=roof, cell=.9, lump=.04, cap=False, trim=None, hem=.04)
def castle():
    BIG['brown'] = 1.7; BIG['slate'] = 2
    nx, ny = 11, 9; g = {(i, j): V((-30+60*i/nx+(rnd.uniform(-1.6, 1.6) if 0 < i < nx else 0), -25+50*j/ny+(rnd.uniform(-1.6, 1.6) if 0 < j < ny else 0), .05)) for i in range(nx+1) for j in range(ny+1)}
    grass = ((.58, .7, .46), (1, .97, .88))
    for i in range(nx):
        for j in range(ny): a, b, c, d = g[i, j], g[i+1, j], g[i+1, j+1], g[i, j+1]; face('ground', (a, b, c), mix(grass)); face('ground', (a, c, d), mix(grass))
    for a, b in (((-31, -26), (31, -26)), ((31, -26), (31, 26)), ((31, 26), (-31, 26)), ((-31, 26), (-31, -26))):
        a, b = V((*a, 0)), V((*b, 0)); u = (b-a).normalized(); n = u.cross(V((0, 0, 1))); L = (b-a).length
        wall(a-u+n, u, L+2, 6, mat='castle', lump=.16, cells=5, proud=6, edge=.06); wall(b-u-n, -u, L-2, 6, mat='castle', proud=3, edge=.07, cells=99); face('castle', [p+V((0, 0, 6)) for p in (a-u+n, b+u+n, b-u-n, a+u-n)], tone(.9, 1)); merlons('cutcastle', (a+n*.65).xy, (b+n*.65).xy, 6, 1.9, 1.1, .7)
    for y, u in ((-29.5, 1), (-22.5, -1)): Side((-u*5.5, y, 0), (u, 0, 0), 11, 8.8, 'castle', lump=.07, cells=3.6, proud=7, edge=.07, keep=[(1.8, 0, 7.4, 8)]).build(); gable_wall((-u*5.5, y, 8.8), (u, 0, 0), 11, 4, 'castle')
    for x, u in ((5.5, 1), (-5.5, -1)): Side((x, -26-u*3.5, 0), (0, u, 0), 7, 8.8, 'castle', lump=.07, cells=3.6, proud=2).build()
    gable((0, -26, 8.8), 7, 11, 4, PI/2, over=.6, eave=.6, th=.28, mat='slate', color=((.52, .55, .59), (.7, .73, .78)), cells=(3, 2), cap=False, trim='cutcastle'); beam((0, -30.1, 13.0), (0, -21.9, 13.0), .4, .3, 'slate')
    P = at((0, -29.5, 0), (1, 0, 0))[0]; arched_door(P, 4.4, 5.4, 0, 'door', 'cutcastle', 8, ringw=.75, out=.28, stones_=11); beam(P(0, .05, .08), P(0, 5.3, .08), .05, .05, 'dark'); [(box('dark', P(a, 6.3, .02), (.45, .12, 1.3), t=(1, 1, 1)), bar(P, a-.5, a+.5, 7.7, .05, mat='cutcastle')) for a in (-3.3, 3.3)]
    P = at((0, -22.5, 0), (-1, 0, 0))[0]; arched_door(P, 4.4, 5.4, 0, 'door', 'cutcastle', 8, ringw=.75, out=.28, stones_=11)
    cx, cy = -8, 3                      # the grain store: stone below, planks above, and a stair to a high door
    loft('castle', [rect(cx, cy, 15.2, 30, 0, 4, 8), rect(cx, cy, 14.6, 29.4, 3.5, 4, 8), rect(cx, cy, 14, 29, 7, 4, 8)], .12, t=(.84, 1), top=False)
    for s in (-1, 1):
        for i in range(5): buttress(at((cx+s*7.15, cy, 0), (0, s, 0))[0], s*(-10.5+i*5.2), 'castle', ((1.6, 2.3), (5.4, 1.3)), 1.7)
    for o, u, L in (((cx-7.3, cy-15, 7), (1, 0, 0), 14.6), ((cx+7.3, cy-15, 7), (0, 1, 0), 30), ((cx+7.3, cy+15, 7), (-1, 0, 0), 14.6), ((cx-7.3, cy+15, 7), (0, -1, 0), 30)):
        P = at(o, u)[0]; k = 0          # boards that stand
        while k < L-.01: w = min(rnd.choice((.7, .9, 1.2)), L-k); e = rnd.uniform(0, .05); face('plank', [P(a, z, e) for a, z in ((k, 0), (k+w, 0), (k+w, 5), (k, 5))], tone(.76, 1), P(0, 0), (0, 0, 1), rnd.uniform(0, 12)); k += w
        beam(P(0, .12, .06), P(L, .12, .06), .3, .34); beam(P(0, 4.9, .05), P(L, 4.9, .05), .26, .3)
        for a in range(0, int(L)+1, 5): beam(P(min(L, a*L/(5*round(L/5))), 0, .06), P(min(L, a*L/(5*round(L/5))), 5, .06), .28, .24)
        if L < 20:
            k = 0; top = lambda a: 5+7*(1-abs(a-L/2)/(L/2))
            while k < L-.01: w = min(rnd.choice((.7, .9, 1.2)), L-k); w = L/2-k if k < L/2-.01 < k+w else w; e = rnd.uniform(0, .05); face('plank', [P(k, 5, e), P(k+w, 5, e), P(k+w, top(k+w), e), P(k, top(k), e)], tone(.76, 1), P(0, 0), (0, 0, 1), rnd.uniform(0, 12)); k += w
        if L > 20: [(box('dark', P(a, 2.2, .07), (1.0, .06, 1.0), at(o, u)[1], t=(1, 1, 1)), bar(P, a-.7, a+.7, 3.3, .1), bar(P, a-.6, a+.6, 2.1, .1, .14)) for a in (4, 10, 20, 26)]
        else:
            if u[0] > 0: boards(P, at(o, u)[1], L/2, .05, 3.2, 3.6, .12, 'door', 8, strips=(.15, .5, .85)); bar(P, L/2-2, L/2+2, 3.8, .14, .3); [beam(P(L/2+a*1.75, 0, .12), P(L/2+a*1.75, 3.7, .12), .26) for a in (-1, 1)]
    gable((cx, cy, 12), 30, 14.6, 7, PI/2, over=.9, eave=.9, th=.5, mat='brown', cell=4.2, lump=.26)
    n = 14; yy = cy-15.1                # the stair
    for i in range(n): z = 7*(n-i)/n; box('cutcastle', (cx, yy-.7-.5*i-.25, 0), (3.4, .52, z), t=tone(.84, 1, .01), skip=('bottom', 'back'))
    box('cutcastle', (cx, yy-.3, 0), (4, .9, 7), skip=('bottom', 'back'))
    house(5.3, 10, 10.6, 10, 2*FLOOR+.3, chim=True, doorx=.45, wins=(.2, .5, .8)); x, y = 13, 22.5           # the home of the count leans on the store
    loft('castle', [rect(x, y, 7.4, 7.4, 0, 2, 2), rect(x, y, 6.9, 6.9, 6, 2, 2), rect(x, y, 6.7, 6.7, 12, 2, 2), rect(x, y, 6.6, 6.6, 18.2, 2, 2)], .1, t=(.84, 1), top=False)
    loft('castle', [rect(x, y, 6.6, 6.6, 18.2), rect(x, y, 7.8, 7.8, 18.9), rect(x, y, 7.8, 7.8, 20)], tri=False, t=(.88, 1)); A = [(x-3.5, y-3.5), (x+3.5, y-3.5), (x+3.5, y+3.5), (x-3.5, y+3.5)]
    for i in range(4): merlons('cutcastle', A[i], A[(i+1) % 4], 20, 1.0, 1.0, .7, .9, i % 2 == 0)
    P = at((x, y-3.42, 0), (1, 0, 0))[0]; [(box('dark', P(0, z, .04), (.45, .2, 1.5), t=(1, 1, 1)), bar(P, -.5, .5, z+1.6, .08, mat='cutcastle')) for z in (8.5, 14.5)]; M = at((0, 0, 0), (1, 0, 0))[1]; boards(P, M, 0, .05, 1.3, 2.3, .28, 'door', 4); bar(P, -.95, .95, 2.5, .25, .3, .35, 'cutcastle')
    house(-22.5, -16, 7.5, 7, 3.2); house(23, -13, 8.5, 7.5, 3.5, PI/2*-1, .6, wins=(.2,)); house(22.5, 9, 7, 8, 3.2, 0, .5, 3.9, wins=(.15,)); well(12, -9, 'brown', .5, 1.5)
def fortress_wall():
    for y, u in ((-1.5, 1), (1.5, -1)):
        wall((-u*9, y, 0), (u, 0, 0), 18, 10, mat='fort', lump=.14, cells=2.0, proud=4, edge=.1)
        L0, L1 = [V((-u*9+u*18*i/8, y-u*.75, 0)) for i in range(9)], [V((-u*9+u*18*i/8, y-u*.25+rnd.uniform(-.1, .1), 1.5)) for i in range(9)]
        for i in range(8):
            for t in ((L0[i], L0[i+1], L1[i+1]), (L0[i], L1[i+1], L1[i])): face('fort', t, tone(.8, 1, .02))
            face('fort', (L1[i], L1[i+1], V((L1[i+1].x, y, 1.7)), V((L1[i].x, y, 1.7))), tone(.9, 1))
        merlons('cutfort', (-7.4, y+u*.3), (7.4, y+u*.3), 10, 1.15, 1.25, .75, .95)
    face('fort', [(-9, -1.5, 10), (9, -1.5, 10), (9, 1.5, 10), (-9, 1.5, 10)], (.85, .85, .85))
    for s in (-1, 1):
        x = s*11.5; f = lambda r, z, a=.5: ring(x, 0, r, z, 10, a)
        loft('fort', [f(4.35, 0), f(4.15, 1.5), f(3.7, 1.9)], [0, .12, 0], t=(.8, 1), top=False); loft('fort', [f(3.7, 1.9), f(3.62, 4.9), f(3.56, 7.9), f(3.5, 10.9), f(3.44, 13.9)], .1, t=(.8, 1), top=False)
        loft('fort', [f(3.44, 13.9), f(4.2, 14.9), f(4.25, 16)], tri=False, t=(.86, 1))
        for i in range(10): a = (i+.5)/10*math.tau+.314; M = Matrix.Rotation(a+PI/2, 3, 'Z'); box('cutfort', (x+3.72*math.cos(a), 3.72*math.sin(a), 16), (1.3, .75, 1.25*rnd.uniform(.94, 1.04)), M, tone(.86, 1, .02), ('bottom',))
        P, M, _ = at((x, 3.62, 0), (-1, 0, 0)); boards(P, M, 0, .05, 1.3, 2.3, .62, 'door', 4); bar(P, -.95, .95, 2.5, .55, .3, .5, 'cutfort'); [beam(P(a*.82, 0, .5), P(a*.82, 2.4, .5), .3, .5, 'cutfort', up=(0, 1, 0)) for a in (-1, 1)]
# ---------- the inns: 18 x 7 m, with the place of the owner at one of four positions
def inn(pos):
    L, D, H = 18, 7, 2*FLOOR; yf, yb = -D/2, D/2; rise = 4; v = dict(behind=0, middle=1, line=2, road=3)[pos]; roof = ('olive', 'thatch', 'olive', 'thatch')[v]
    F, B = Side((-L/2, yf, 0), (1, 0, 0), L, H, proud=14), Side((L/2, yb, 0), (-1, 0, 0), L, H, proud=10); A, C = Side((-L/2, yb, 0), (0, -1, 0), D, H, lump=.05), Side((L/2, yf, 0), (0, 1, 0), D, H, lump=.05)
    dx = (3.2, 9.4, 6.4, 6.9)[v]; F.door(dx, 1.7 if v == 1 else 1.35, 2.25, n=6 if v == 1 else 5)
    low = ((7.9, 11.2, 14.6), (3.4, 13.2, 15.9), (9.6, 12.2, 15.4), (3.2, 10.2))[v]; up = ((4.4, 9.6, 14.4), (3.6, 6.9, 12.6, 15.6), (4.6, 9.4, 13.4), (3.4, 7.6, 11.2, 15.3))[v]
    for x in low: F.window(x, 1.05, 1.05, 1.15, 'lit', 'lr' if v in (1, 3) else '', fold=.42)
    for x in up: F.window(x, FLOOR+.85, .8, .9, 'lit')
    for x in ((3, 8.6, 14.2), (4.2, 15), (3.6, 8, 13.5), (2.6, 7.4, 12, 15.6))[v]: B.window(x, FLOOR+.85, .8, .9, 'lit')
    for x in ((3.4, 14.8), (16,), (7.5, 11), (14.8,))[v]: B.window(x, 1.05, 1.0, 1.05, 'lit')
    B.door(((10.2,), (12.9,), (4,), (11,))[v][0], 1.1, 2.1)
    C.window(5.4 if v != 2 else 3.5, FLOOR+.85, .75, .85, 'lit'); sx = (3.6, 2.3, 3.0, 2.0)[v]; A.door(sx, 1.15, 2.05, FLOOR+.12, step=None)
    if v in (1, 3): A.window(5.6, 1.05, .9, 1.0, 'lit')
    for s in (F, B, A, C): s.build()
    gable_wall((-L/2, yb, H), (0, -1, 0), D, rise); gable_wall((L/2, yf, H), (0, 1, 0), D, rise); gable((0, 0, H), L, D, rise, over=.7, eave=.7, th=.45, mat=roof, cell=2.1, lump=.13, hem=.1)
    for s in (F, B, A, C):              # the beam between the floors, the stones at the foot
        cuts = sorted((x, x+w) for x, z, w, h, _ in s.holes if z < FLOOR+.3 < z+h or z <= FLOOR+.14 < z+h); k = -.12
        for a, b in cuts+[(s.w+.12, 0)]:
            if a-k > .1: beam(s.P(k, FLOOR, .05), s.P(a, FLOOR, .05), .24, .3, 'woodlight')
            k = b
        k = 0; cuts = sorted((x-.15, x+w+.15) for x, z, w, h, _ in s.holes if z < .1)
        while k < s.w-.05:
            w = min(rnd.uniform(.8, 1.4), s.w-k); hit = [c for c in cuts if c[0] < k+w and c[1] > k]
            if hit: w = hit[0][0]-k
            if w > .06: box('rubble', s.P(k+w/2, 0, .04), (w-.015, .22, .42*rnd.uniform(.88, 1.1)), s.M, tone(.84, 1), ('bottom', 'back'))
            k = hit[0][1] if hit else k+w
    for x, y in ((-L/2, yf), (L/2, yf), (L/2, yb), (-L/2, yb)): box('woodlight', (x, y, .42), (.3, .3, H-.45))
    X, Y = ((6.6, 1.6), (6.4, 1.4), (7.9, -1.1), (7.8, 1.0))[v]; stone = v >= 2; chimney(X, Y, H+.6, H+rise+2.0, 1.7 if v else 1.6, 'rubble' if stone else 'brick', 'rubble' if v else 'block', .86 if stone else .95, 1.28)
    sg = (5.4, 11.4, 4.4, 8.9)[v]; beam(F.P(sg, 2.55, 0), F.P(sg, 2.55, 1.35), .1, .12, 'iron'); beam(F.P(sg, 2.0, .05), F.P(sg, 2.5, .7), .07, .07, 'iron')    # the sign
    for e in (.55, 1.1): beam(F.P(sg, 2.5, e), F.P(sg, 2.3, e), .04, .04, 'iron')
    s_ = {0: [(-.5, 0), (.5, 0), (.5, .75), (-.5, .75)], 1: ring(0, 0, .46, 0, 8), 2: [(-.5, .2), (0, 0), (.5, .2), (.5, .75), (-.5, .75)], 3: [(-.45, 0), (.45, 0), (.5, .5), (0, .8), (-.5, .5)]}[v]; s_ = [(p[0], p[1]+.4) for p in s_] if v == 1 else s_
    for k, f in ((-.05, 1), (.05, -1)): q = [F.P(sg+k, 1.5+b, .83+a) for a, b in s_]; face('woodlight', q if f < 0 else q[::-1], tone(.9, 1), None, (0, 1, 0))
    for (a, b), (c, d) in zip(s_, s_[1:]+s_[:1]): beam(F.P(sg, 1.5+b, .83+a), F.P(sg, 1.5+d, .83+c), .13, .07, 'wood')
    way = (1, 1, 1, 1)[v]; n = 12; rail = .95; zt = FLOOR+.12; px = sx                       # the stair outside, along the short wall
    P = A.P; e0, e1 = .12, 1.3
    if v == 2:                          # this one goes away from the wall
        box('wood', P(px, zt-.14, .75), (1.9, 1.4, .14), A.M)
        for i in range(n): z = (zt-.14)*(n-1-i)/n+.16; beam(P(px-.6, z, 1.5+i*.28), P(px+.6, z, 1.5+i*.28), .26, .09, 'woodlight')
        for a in (-.68, .68): beam(P(px+a, zt-.15, 1.35), P(px+a, 0.02, 1.45+n*.28), .1, .26); beam(P(px+a, zt+rail, 1.4), P(px+a, rail, 1.4+n*.28), .09, .1); beam(P(px+a, zt, .7), P(px+a, zt+rail, .7), .1); beam(P(px+a, zt+rail, 0), P(px+a, zt+rail, 1.4), .09, .1); [beam(P(px+a, zt*(1-k)-.1*(k > 0), 1.4+n*.28*k), P(px+a, zt*(1-k)+rail, 1.4+n*.28*k), .1) for k in (0, .5, 1)]; beam(P(px+a, 0, 1.25), P(px+a, zt-.14, 1.25), .17)
    else:
        box('wood', P(px, zt-.14, .72), (1.6, 1.3, .14), A.M); g = lambda i: px+.8+.02+i*.3; end = g(n-1)+.2; shift = 0
        if end > D+.9: n = 11
        for i in range(n): z = (zt-.14)*(n-1-i)/n+.16; beam(P(g(i), z, e0), P(g(i), z, e1), .28, .09, 'woodlight')
        for e in (e0+.06, e1): beam(P(px+.75, zt-.16, e), P(g(n-1)+.2, .02, e), .1, .26)
        beam(P(px+.8, zt+rail, e1), P(g(n-1)+.1, rail, e1), .09, .1); [beam(P(px+.8+(g(n-1)-px-.7)*k, max(0, zt*(1-k)-.1), e1), P(px+.8+(g(n-1)-px-.7)*k, zt*(1-k)+rail, e1), .1) for k in (0, .33, .67, 1)]
        beam(P(px-.78, zt+rail, 0), P(px-.78, zt+rail, e1), .09, .1); beam(P(px-.78, zt+rail, e1), P(px+.8, zt+rail, e1), .09, .1); [beam(P(px+a, 0, e1), P(px+a, zt+rail if a < 0 else zt, e1), .16) for a in (-.78, .8)]; beam(P(px-.78, 1.9, e1), P(px-.1, zt-.1, e1), .12)
    def wing(cx, cy, l, d, ry, fr):     # the rooms of the owner
        M = Matrix.Rotation(ry, 3, 'Z'); Q = lambda a, b, c=0: V((cx, cy, c)) + M @ V((a, b, 0)); u, w_ = M @ V((1, 0, 0)), M @ V((0, 1, 0)); h = 2.88; r = 2.2
        S = [Side(Q(-l/2, -d/2), u, l, h, lump=.04), Side(Q(l/2, -d/2), w_, d, h, lump=.04), Side(Q(l/2, d/2), -u, l, h, lump=.04), Side(Q(-l/2, d/2), -w_, d, h, lump=.04)]
        for k, what, x in fr: S[k].door(x, 1.15, 2.1) if what == 'd' else S[k].window(x, 1.1, .75, .85, 'lit', 'lr' if v in (1, 3) else '', fold=.45)
        for s in S: s.build()
        return S, gable(Q(0, 0, h), l, d, r, ry, over=.5, eave=.5, th=.36, mat=roof, cell=1.7, lump=.1), [gable_wall(Q(l/2, -d/2, h), w_, d, r), gable_wall(Q(-l/2, d/2, h), -w_, d, r)]
    if v < 2: wing(5.6 if v == 0 else -.6, yb+3.9, 7.8, 5, PI/2, [(1, 'd', 2.1 if v else 3.1), (1, 'w', 3.9 if v else 1.2), (2, 'w', 5.4), (0, 'w', 4.5)] if v else [(0, 'd', 3), (0, 'w', 5.6), (1, 'w', 2.5), (2, 'w', 4)])
    elif v == 2: wing(L/2+3.9, -.9, 7.8, 5, 0, [(0, 'd', 2.6), (0, 'w', 5.3), (2, 'w', 4), (1, 'w', 2.5)])
    else: wing(6.1, yf-3.4, 6.8, 5, -PI/2, [(1, 'd', 3.4), (1, 'w', 1.5), (0, 'w', 3.4), (2, 'w', 3.2)])
    cx, cy, l, t = ((-3.6, 12.5, 11, 0), (-10.5, 10.6, 11, PI/2), (1.5, 10.2, 12, 0), (-3.4, 6.9, 11, 0))[v]; M = Matrix.Rotation(t, 3, 'Z'); Q = lambda a, b, c: V((cx, cy, c)) + M @ V((a, b, 0)); m = 5          # the roof for carts
    for i in range(m):
        for s in (-1, 1):
            a = -l/2+.3+(l-.6)*i/(m-1); box('rubble', Q(a, s*1.9, 0), (.42, .42, .25), M); beam(Q(a, s*1.9, .2), Q(a, s*1.9, 2.6), .24)
            for b in (-1, 1):
                if -l/2 < a+b*.7 < l/2: beam(Q(a, s*1.9, 1.85), Q(a+b*.65, s*1.9, 2.5), .14)
        beam(Q(a, -1.9, 2.6), Q(a, 1.9, 2.6), .18)
    for s in (-1, 1): beam(Q(-l/2, s*1.9, 2.66), Q(l/2, s*1.9, 2.66), .2, .24, 'woodlight')
    gable((cx, cy, 2.75), l, 3.8, 1.45, t, over=.35, eave=.5, th=.3, mat=roof, cell=1.8, lump=.09); well(*((-.6, 7.2), (5.6, 7.0), (-7.6, 7.3), (5.2, 6.6))[v], roof, (.3, 1.2, 0, .6)[v])
# ---------- the houses of the lands
def medrenne():
    L, D, H, R_ = 19.8, 6.8, 2.97, 3.35; n = 11; h = H/n
    def logs(P, x0, x1, z, h, e=0):     # one log: three long facets
        p = [(0, 0), (.12, h*.25), (.12, h*.75), (0, h)]; t = tone(.72, 1); u0 = rnd.uniform(0, 12)
        for (a, za), (b, zb), k in zip(p, p[1:], (.8, 1, .92)): face('log', [P(x0, z+za, a+e), P(x1, z+za, a+e), P(x1, z+zb, b+e), P(x0, z+zb, b+e)], tuple(c*k for c in t), u0=u0)
    def row(P, w, holes, posts):
        for i in range(n):
            z = i*h; k = 0
            for a, b in sorted((x-q/2, x+q/2) for x, zz, q, hh in holes if zz < z+h*.6 and zz+hh > z+h*.4)+[(w, w)]:
                cuts = [k]+[p for p in posts if k < p < a]+[a]
                for c, d in zip(cuts, cuts[1:]):
                    if d-c > .02: logs(P, c, d, z, h)
                k = b
        for p in posts: beam(P(p, 0, .1), P(p, H+.05, .1), .26, .24, 'woodlight')
        for x, zz, q, hh in holes:
            z0, z1 = zz, zz+hh; face('dark', [P(x-q/2, z0, -.1), P(x+q/2, z0, -.1), P(x+q/2, z1, -.1), P(x-q/2, z1, -.1)], (1, 1, 1)); [beam(P(x+a*q/2, z0, .07), P(x+a*q/2, z1, .07), .12, .26, 'woodlight') for a in (-1, 1)]; [bar(P, x-q/2-.1, x+q/2+.1, zc, .08, .13, .28) for zc in (z0, z1)]
    F, FM, _ = at((-L/2, -D/2, 0), (1, 0, 0)); B, BM, _ = at((L/2, D/2, 0), (-1, 0, 0)); posts = [4.95, 9.9, 14.85]
    row(F, L, [(2.4, 1.3, .6, .6), (7.1, .05, 1.1, 2.0), (12.4, 1.3, .6, .6), (17.2, 1.3, .6, .6)], posts); boards(F, FM, 7.1, .08, 1.06, 1.94, .02, 'woodlight', 5); [boards(F, FM, x+.58, 1.32, .5, .56, .17, 'woodlight', 2) for x in (2.4, 12.4, 17.2)]; box('woodlight', F(7.1, 0, .4), (1.6, .6, .12), FM)
    row(B, L, [(x, 1.3, .6, .6) for x in (2.5, 7.4, 12.2, 17.5)], posts); [boards(B, BM, x+.58, 1.32, .5, .56, .17, 'woodlight', 2) for x in (2.5, 7.4, 12.2, 17.5)]
    for s in (-1, 1):
        P = at((s*L/2, -s*D/2, 0), (0, s, 0))[0]; m = R_/(D/2)
        for i in range(n+13):
            z = i*h; ins = max(0, (z+h*.8-H)/m)
            if D-2*ins > .4: logs(P, ins, D-ins, z, h)
        face('log', [P(0, 0, -.02), P(D, 0, -.02), P(D, H, -.02), P(D/2, H+R_, -.02), P(0, H, -.02)], (.5, .5, .5), None, (0, 1, 0))
        for c in (-1, 1):               # the ends of the logs cross at the corners
            for i in range(n):
                z = (i+.5)*h; q = ring(0, 0, h*.5, 0, 6); d = V((s, 0, 0)) if i % 2 else V((0, c, 0)); w = V((0, 0, 1)).cross(d); c0 = V((s*L/2, c*D/2, z)) + (V((0, -c*.0, 0)) if i % 2 else V((0, 0, 0))); t = tone(.8, 1)
                a, b = [c0+w*p.x+V((0, 0, p.y))-d*.2 for p in q], [c0+w*p.x+V((0, 0, p.y))+d*(.42+rnd.uniform(-.05, .05)) for p in q]; loft('log', [a, b], tri=False, top=False, t=(.75, .95)); face('end', b, t)
    gable((0, 0, H), L, D, R_, over=.75, eave=.75, th=.42, mat='moss', color=MOSS, cell=2.0, lump=.13, hem=.12, trim='woodlight')
    for x in (-6.4, 0, 6.4):            # the holes for the smoke
        z = H+R_+.35; [box('woodlight', (x+a*.52, 0, z), (.14, 1.1, .62)) for a in (-1, 1)]; [box('woodlight', (x, b*.48, z), (.92, .14, .56)) for b in (-1, 1)]; box('dark', (x, 0, z+.42), (.94, .84, .012), t=(1, 1, 1))
def neresol():
    L, D, H = 7.4, 4.2, 2.64; T = H+.23; kw = dict(mat='lava', lump=.09, cells=1.0, deep=.4, edge=.09)
    F, B = Side((-L/2, -D/2, 0), (1, 0, 0), L, T, proud=14, **kw), Side((L/2, D/2, 0), (-1, 0, 0), L, T, proud=14, **kw); A, C = Side((-L/2, D/2, 0), (0, -1, 0), D, T, proud=7, **kw), Side((L/2, -D/2, 0), (0, 1, 0), D, T, proud=7, **kw); w = dict(mat='woodlight', frame='black')
    F.door(3.2, 1.05, 2.0, mat='woodlight', step='black', n=5); F.window(1.25, 1.1, .8, .85, shut='l', **w); F.window(5.6, 1.1, .8, .85, shut='r', **w); B.window(2.0, 1.1, .8, .85, shut='l', **w); B.window(5.7, 1.1, .8, .85, shut='l', **w); C.window(2.1, 1.1, .8, .85, shut='r', **w)
    for s in (F, B, A, C): s.build()
    for s in (F, B, A, C):              # larger stones at the foot
        k = -.06
        while k < s.w:
            q = min(rnd.uniform(.6, 1.1), s.w+.06-k)
            if q > .15 and not any(z < .2 and x-.15 < k+q and k < x+a+.15 for x, z, a, b, _ in s.holes): box('black', s.P(k+q/2, 0, .07), (q-.03, .36, rnd.uniform(.34, .52)), s.M, tone(.72, 1), ('bottom', 'back'))
            k += q
    for i in range(12): x = -L/2+.25+(L-.5)*i/11; q = [V((x+p.x, 0, H+.1+p.y)) for p in ring(0, 0, .13, 0, 6)]; y = [D/2+.38+rnd.uniform(-.05, .05) for _ in (0, 1)]; a, b = [p-V((0, y[0], 0)) for p in q], [p+V((0, y[1], 0)) for p in q]; loft('woodlight', [b, a], tri=False, top=False); face('end', a, tone(.85, 1)); face('end', b[::-1], tone(.85, 1))
    for i in range(6): y = -D/2+.35+(D-.7)*i/5; [(lambda a, b: (loft('woodlight', [b, a] if s < 0 else [b, a], tri=False, top=False), face('end', a if s < 0 else a, tone(.85, 1))))([V((s*(L/2+.36), y-s*p.x*-1, H+.1+p.y)) for p in ring(0, 0, .12, 0, 6)], [V((s*(L/2-.2), y-s*p.x*-1, H+.1+p.y)) for p in ring(0, 0, .12, 0, 6)]) for s in (-1, 1)]
    f = lambda o, z: rect(0, 0, L+o, D+o, z, 6, 4); q = loft('thatch', [f(1.15, H+.22), f(1.25, H+.36), f(1.1, H+.56)], [0, .03, .04], STRAW, top=False, bottom=True)[-1]        # the flat roof of straw
    G = {}; nx, ny = 6, 4
    for i in range(nx+1):
        for j in range(ny+1): G[i, j] = V(((L+1.1)*(i/nx-.5), (D+1.1)*(j/ny-.5), H+.56+(.07+rnd.uniform(-.05, .06) if 0 < i < nx and 0 < j < ny else 0)))
    for i in range(nx): G[i, 0] = q[i]; G[nx-i, ny] = q[nx+ny+i]
    for j in range(ny): G[nx, j] = q[nx+j]; G[0, ny-j] = q[2*nx+ny+j]
    for i in range(nx):
        for j in range(ny): a, b, c, d = G[i, j], G[i+1, j], G[i+1, j+1], G[i, j+1]; face('thatch', (a, b, c), mix(STRAW), u0=3); face('thatch', (a, c, d), mix(STRAW), u0=3)
def tranelle():
    L, D, H, R_ = 6.5, 4.3, 2.72, 2.5; kw = dict(mat='tan', proud=10, edge=.05); F, B = Side((-L/2, -D/2, 0), (1, 0, 0), L, H, **kw), Side((L/2, D/2, 0), (-1, 0, 0), L, H, **kw); A, C = Side((-L/2, D/2, 0), (0, -1, 0), D, H, **kw), Side((L/2, -D/2, 0), (0, 1, 0), D, H, **kw); w = dict(mat='door', frame='door')
    F.door(3.1, 1.05, 2.1, mat='door', frame='door', step='rubble', n=5); F.window(1.25, 1.2, .7, .8, shut='lr', **w); F.window(5.0, 1.2, .7, .8, shut='lr', **w); B.window(1.6, 1.2, .7, .8, shut='lr', **w); B.window(5.0, 1.2, .7, .8, shut='lr', **w)
    for s in (F, B, A, C): s.build()
    gable_wall((-L/2, D/2, H), (0, -1, 0), D, R_, 'tan'); gable_wall((L/2, -D/2, H), (0, 1, 0), D, R_, 'tan'); gable((0, 0, H), L, D, R_, over=.55, eave=.6, th=.4, cell=1.35, lump=.1, hem=.1, trim='door')
    P, M, _ = C.P, C.M, 0; x = D/2; boards(P, M, x, 2.75, .8, .95, .07, 'door', 3); [beam(P(x+a*.46, 2.68, .06), P(x+a*.46, 3.8, .06), .13, .16, 'door') for a in (-1, 1)]; bar(P, x-.6, x+.6, 2.7, .07, .14, mat='door'); bar(P, x-.62, x+.62, 3.8, .07, .16, mat='door')
def planks(P, w, z0, z1, holes, top=None, mat='plank', h=.24):
    'boards that lie, between the heights z0 and z1. top: how wide the wall is at a height'
    z = z0
    while z < z1-.02:
        k = min(h*rnd.uniform(.85, 1.15), z1-z); a, b = top(z+k) if top else (0, w); e = rnd.uniform(0, .03); L = [a]
        for c, d in sorted((x-q/2, x+q/2) for x, zz, q, hh in holes if zz < z+k*.6 and zz+hh > z+k*.4): L += [c, d]
        L.append(b); t = tone(.74, 1); u0 = rnd.uniform(0, 12)
        for c, d in zip(L[::2], L[1::2]):
            if d-c > .02: face(mat, [P(c, z, e), P(d, z, e), P(d, z+k, e+.02), P(c, z+k, e+.02)], t, P(0, 0), None, u0); face(mat, [P(c, z, -.02), P(d, z, -.02), P(d, z, e), P(c, z, e)], tuple(.5*q for q in t)); face(mat, [P(c, z+k, e+.02), P(d, z+k, e+.02), P(d, z+k, -.03), P(c, z+k, -.03)], t)
        z += k
def frame(P, M, x, z, w, h, door=False, shut='', mat='wood'):
    face('dark', [P(x-w/2, z, -.12), P(x+w/2, z, -.12), P(x+w/2, z+h, -.12), P(x-w/2, z+h, -.12)], (1, 1, 1)); [beam(P(x+a*w/2, z, .0), P(x+a*w/2, z+h, .0), .12, .28, mat) for a in (-1, 1)]; bar(P, x-w/2-.14, x+w/2+.14, z+h, .02, .14, .3, mat)
    if door: boards(P, M, x, z+.02, w-.1, h-.1, -.02, mat, 5)
    else: bar(P, x-w/2-.14, x+w/2+.14, z, .02, .12, .3, mat); [boards(P, M, x+a*w*.86, z+.03, w*.62, h-.06, .1, 'plank', 2) for c, a in (('l', -1), ('r', 1)) if c in shut]
def water():
    L, D, Z, H, R_ = 5.8, 3.4, 12, 2.3, 1.7; X, Y = [-2.9, -.97, .97, 2.9], [-1.65, 0, 1.65]
    for x in X:
        for y in Y: loft('bark', [[V((x+p.x, y+p.y, z)) for p in ring(0, 0, r, 0, 6)] for z, r in ((0, .19), (4, .18), (8, .165), (Z-.2, .155))], [0, .025, .025, 0], t=(.78, 1), top=False)
    bays = [0, 3.9, 7.8, Z-.4]
    for z0, z1 in zip(bays, bays[1:]):
        for y in (Y[0], Y[2]): d = -.16 if y < 0 else .16; [(beam((a, y+d, z0+.25), (b, y+d, z1-.1), .1, .14), beam((b, y+d*1.6, z0+.25), (a, y+d*1.6, z1-.1), .1, .14)) for a, b in zip(X, X[1:])]; beam((X[0]-.25, y+d*.9, z1), (X[3]+.25, y+d*.9, z1), .13, .17)
        for x in (X[0], X[3]): d = -.16 if x < 0 else .16; [(beam((x+d, a, z0+.25), (x+d, b, z1-.1), .1, .14), beam((x+d*1.6, b, z0+.25), (x+d*1.6, a, z1-.1), .1, .14)) for a, b in zip(Y, Y[1:])]
    for y in Y: beam((-3.2, y, Z-.27), (3.2, y, Z-.27), .2, .22)
    k = -3.3
    while k < 3.28: w = min(rnd.uniform(.28, .38), 3.3-k); a, b = -2.5-rnd.uniform(0, .1), 1.9+rnd.uniform(0, .08); box('plank', (k+w/2, (a+b)/2, Z-.16), (w-.02, b-a, .15), t=tone(.74, 1)); k += w
    F, FM, _ = at((-L/2, -D/2, Z), (1, 0, 0)); hs = [(.95, .95, .75, .8), (2.75, 0, 1.0, 2.0), (4.75, .95, .75, .8)]; planks(F, L, 0, H, hs); frame(F, FM, *hs[0], shut='l'); frame(F, FM, *hs[1], door=True); frame(F, FM, *hs[2], shut='r')
    planks(at((L/2, D/2, Z), (-1, 0, 0))[0], L, 0, H, [])
    for s in (-1, 1): P = at((s*L/2, -s*D/2, Z), (0, s, 0))[0]; planks(P, D, 0, H+R_-.1, [], lambda z: (0, D) if z < H else ((z-H)*D/2/R_, D-(z-H)*D/2/R_)); [beam((s*L/2, c*D/2, Z), (s*L/2, c*D/2, Z+H), .2, .2) for c in (-1, 1)]; beam(P(0, H, .05), P(D, H, .05), .16, .2)
    gable((0, 0, Z+H), L, D, R_, over=.6, eave=.62, th=.36, mat='moss', color=MOSS, cell=1.35, lump=.1, hem=.1)
    a, b = V((-.15, -6.1, 0)), V((-.15, -2.62, Z+.05)); n = 34                  # the ladder: it stands at a slope to the deck
    for s in (-1, 1): beam(a+V((s*.3, 0, 0)), b+V((s*.27, 0, .9*(Z/12))), .1, .12)
    for i in range(1, n): p = a.lerp(b, i/n); beam(p-V((.32, 0, 0)), p+V((.32, 0, 0)), .07, .07, 'woodlight')
def olmiri():
    Z = 9.7; n = 22; J = [rnd.uniform(-.05, .05) for _ in range(n)]
    body = [(2.06, Z), (2.34, Z+.8), (2.44, Z+1.6), (2.3, Z+2.75)]; rg = [[V((r*math.cos(i/n*math.tau), r*math.sin(i/n*math.tau), z)) for i in range(n)] for r, z in body]
    for i in range(n):                  # the boards of the round wall, each with its own tone
        j = (i+1) % n; t = tone(.7, 1); off = rnd.uniform(0, 12)
        for a, b in zip(rg, rg[1:]): q = [a[i], a[j], b[j], b[i]]; u = tuple(c*rnd.uniform(.95, 1) for c in t); face('bark', (q[0], q[1], q[2]), u, V((0, 0, Z)), (0, 0, 1), off); face('bark', (q[0], q[2], q[3]), u, V((0, 0, Z)), (0, 0, 1), off)
    for i in range(14):                 # the floor: boards from the middle outward
        a = i/14*math.tau; n_ = 2; p = [V((3.5*math.cos(a+k/28*math.tau), 3.5*math.sin(a+k/28*math.tau), 0)) for k in (0, 1, 2)]; t = tone(.76, 1); u = V((math.cos(a+.22), math.sin(a+.22), 0)); top, low = V((0, 0, Z)), V((0, 0, Z-.24))
        face('woodlight', (top, p[0]+top, p[1]+top), t, None, u); face('woodlight', (top, p[1]+top, p[2]+top), tone(.8, 1), None, u); face('wood', (low, p[2]+low, p[1]+low, p[0]+low), tuple(.6*c for c in t), None, u); [face('wood', (p[k]+low, p[k+1]+low, p[k+1]+top, p[k]+top), t) for k in (0, 1)]
    for x in (-1.6, 0, 1.6): beam((x*.55, 2.9, 5.5), (x, .2, Z-.3), .42, .42, 'bark'); beam((x, -2.9, Z-.34), (x, 3.0, Z-.34), .24, .24)     # the supports lean on the trunk behind the house
    k = 20; post = [V((3.36*math.cos(i/k*math.tau+.157), 3.36*math.sin(i/k*math.tau+.157), Z)) for i in range(k)]
    for i, p in enumerate(post):
        beam(p, p+V((0, 0, .72)), .08, .08, 'woodlight'); q = post[(i+1) % k]; m = (p+q)/2; gap = m.y < -2.9 and -.75 < m.x < .9
        if not gap: [beam(p+V((0, 0, h)), q+V((0, 0, h)), .05, .06, 'rope') for h in (.68, .36)]
    c = V((0, -2.5, Z+1.12)); u, w = V((1, 0, 0)), V((0, 0, 1)); o = V((0, -1, 0))      # the round door
    f = lambda r, a, e=0: c+u*r*math.cos(a)+w*r*math.sin(a)+o*e; N = 12
    for i in range(5): a, b = -.92+i*.368+.01, -.92+(i+1)*.368-.01; h = lambda x: math.sqrt(max(0, .9216-x*x)); q = [c+u*x+w*z+o*.06 for x, z in ((a, -h(a)), (b, -h(b)), (b, h(b)), *(((0, .96),) if a < 0 < b else ()), (a, h(a)), *(((0, -.96),) if a < 0 < b else ()))]; face('woodlight', q, tone(.76, 1), None, (0, 0, 1))
    for i in range(N): beam(f(1.0, i/N*math.tau, .06), f(1.0, (i+1)/N*math.tau, .06), .2, .18, 'wood', up=o)
    for z in (-.45, .42): beam(c+u*-.8+w*z+o*.1, c+u*.8+w*z+o*.1, .05, .1, 'wood')
    beam(c+u*.62+o*.1, c+u*.62+o*.2, .1, .1, 'iron')
    for a in (-2.5, -.42, .95, 2.45):   # round windows
        d = V((math.cos(a), math.sin(a), 0)); u = V((-d.y, d.x, 0)); p = d*2.42+V((0, 0, Z+1.75)); q = [p+u*.3*math.cos(i/8*math.tau)+V((0, 0, .3*math.sin(i/8*math.tau)))+d*.06 for i in range(8)]; face('dark', q, (1, 1, 1)); [beam(p+(q[i]-p)*1.1, p+(q[(i+1) % 8]-p)*1.1, .11, .2, 'wood', up=d) for i in range(8)]
    r = lambda R, z: [V((R*math.cos((i+.5)/12*math.tau), R*math.sin((i+.5)/12*math.tau), z)) for i in range(12)]
    cone('moss', [r(3.4, Z+2.3), r(2.5, Z+3.15), r(1.4, Z+4.25), r(.5, Z+5.05), r(.05, Z+5.35)], MOSS, .09, .11, .32); loft('moss', [r(.62, Z+5.2), r(.5, Z+5.42), r(.03, Z+5.8)], [.04, .02, 0], MOSS, top=False)
    for x, e in ((-2.6, -1.5), (-2.0, -.7), (2.0, .7), (2.6, 1.5)): beam((x, 1.9 if abs(x) < 2.5 else -.6, Z-.1), (e, 4.1, 18.2), .07, .07, 'rope')       # the ropes to a branch
    part('ladder'); a, b = V((-.2, -4.7, 0)), V((-.2, -3.6, Z-.02)); [beam(a+V((s*.42, 0, 0)), b+V((s*.38, 0, .1)), .08, .08, 'rope') for s in (-1, 1)]; [beam(a.lerp(b, i/27)-V((.45, 0, 0)), a.lerp(b, i/27)+V((.45, 0, 0)), .07, .07, 'wood') for i in range(1, 27)]
    part('net'); G = lambda i, j: V((-3.0, -1.5, Z-.1)).lerp(V((-2.15, -2.75, Z-.1)), i/6).lerp(V((-5.9, -2.3, .05)).lerp(V((-3.0, -4.6, .05)), i/6), j/13) + V((-.35, -.35, 0))*math.sin(j/13*PI)*-.5
    [beam(G(i, j), G(i, j+1), .045, .045, 'rope', ends=False) for i in range(7) for j in range(13)]; [beam(G(i, j), G(i+1, j), .04, .04, 'rope', ends=False) for i in range(6) for j in range(1, 14)]
    part('pulley'); y = 1.2; beam((3.0, y, Z-.2), (3.0, y, 12.0), .2, .2, 'bark'); beam((2.6, y, 11.8), (5.0, y, 11.95), .2, .22, 'bark'); beam((3.0, y, 10.7), (4.1, y, 11.8), .14, .14, 'bark'); wheel = [V((4.75+.24*math.cos(i/8*math.tau), y, 11.66+.24*math.sin(i/8*math.tau))) for i in range(8)]; loft('woodlight', [[p+V((0, .1, 0)) for p in wheel], [p-V((0, .1, 0)) for p in wheel]], tri=False, bottom=True)
    beam((4.99, y, 11.66), (4.99, y, 5.5), .05, .05, 'rope'); [beam((4.99, y, 5.55), (4.99+.42*math.cos(a), y+.42*math.sin(a), 4.9), .04, .04, 'rope') for a in (.5, 2.6, 4.7)]; q = [ring(4.99, y, r_, z, 8) for r_, z in ((.36, 4.2), (.5, 4.92))]; loft('woodlight', q, tri=False, top=False, bottom=True, t=(.75, 1)); face('dark', [p.lerp(V((4.99, y, 4.8)), .12)-V((0, 0, .1)) for p in q[1]], (1, 1, 1)); loft('rope', [ring(4.99, y, .49, 4.72, 8), ring(4.99, y, .52, 4.84, 8)], tri=False, top=False)
    part('vines')
    for x0, top, ph in ((-2.9, 17.9, 0), (-1.4, 9.4, 2), (2.8, 15.4, 4)):
        m = 22; L = [V((x0+.75*math.sin(z*.75+ph), 3.75+.35*math.cos(z*.9+ph) - (1.9 if z < 9 else 0)*0, z)) for z in np.linspace(0, top, m)]
        for a, b in zip(L, L[1:]): beam(a, b, .13, .13, 'leaf', t=tone(.62, .78), ends=False)
        for i in range(1, m):
            for k in range(3): p = L[i]; a = rnd.uniform(0, math.tau); d = V((math.cos(a), math.sin(a), rnd.uniform(-.5, .3))).normalized(); e = d.cross(V((0, 0, 1))).normalized(); q = [p, p+d*.34+e*.25, p+d*.68-V((0, 0, .14)), p+d*.34-e*.25]; t = tone(.8, 1, .06); face('leaf', q, t); face('leaf', q[::-1], t)
    part('')
def sorenai():
    L, R_, H, UP = 9.2, 2.5, .95, 1.25      # half in the ground, so that it looks like broken salt from far away. UP: the height of the vault above the walls
    r0 = (R_*R_+UP*UP)/(2*UP); a0 = math.asin(R_/r0); arc_ = lambda f, k=1.: (r0*k*math.sin(a0*f), H+UP-r0+r0*k*math.cos(a0*f)); n = 10; sec = [(-R_, 0), (-R_, H)]+[arc_(-1+2*i/n) for i in range(1, n)]+[(R_, H), (R_, 0)]
    for s in (-1, 1):                   # the two end walls
        P = at((s*(L/2-.15), 0, 0), (0, s, 0))[0]; A = [(s*a, b) for a, b in sec]; A = A if s > 0 else A; up = sorted(sec[1:-1]); t = tone(.95, 1, .005); hole = (-.45, .45, 1.3) if s < 0 else None; o = P(-3, 0); xs = sorted({*(round(a, 4) for a, b in sec), *((-.45, .45) if hole else ())}); top = lambda x: float(np.interp(x, [a for a, b in sec[1:-1]], [b for a, b in sec[1:-1]]))
        for a, b in zip(xs, xs[1:]):
            z = hole[2] if hole and a >= -.46 and b <= .46 else 0; face('salt', [P(a, z), P(b, z), P(b, top(b)), P(a, top(a))], t, o, (0, s, 0))
        if hole: [face('salt', [P(x, 0), P(x, 1.3), P(x, 1.3, -.5), P(x, 0, -.5)][::int(-k)], (.66, .66, .68)) for x, k in ((-.45, 1), (.45, -1))]; face('salt', [P(-.45, 1.3), P(.45, 1.3), P(.45, 1.3, -.5), P(-.45, 1.3, -.5)], (.55, .55, .56)); face('dark', [P(-.45, 0, -.5), P(.45, 0, -.5), P(.45, 1.3, -.5), P(-.45, 1.3, -.5)], (1, 1, 1))
        else: box('dark', P(.3, 1.6, .0), (.5, .03, .09), at((0, 0, 0), (0, s, 0))[1], t=(1, 1, 1)); bar(P, -.1, .7, 1.74, .0, .09, .1, 'cutsalt')
        C, rows, B_ = ROWS['salt']; q = [(a-.15, b) for a, b in sec]
        for _ in range(9): x, r = rnd.uniform(-1.6, 1.2), rnd.randint(1, 4); z = r*C; w = rnd.choice((.7, .8)); ok = z+C < top(x)-.25 and z+C < top(x+w)-.25 and (not hole or z > 1.35 or x > .6 or x+w < -.6) and (hole or abs(z-1.6) > .5); ok and box('cutsalt', P(x+w/2, z, .03), (w-.02, .08, C-.02), at((0, 0, 0), (0, s, 0))[1], tone(.92, 1, .005))
        arc = [(-R_*1.02, 0), (-R_*1.02, H-.05)]+[arc_(-1+i/6, 1.012) for i in range(13)]+[(R_*1.02, H-.05), (R_*1.02, 0)]; voussoirs(P, arc, 'cutsalt', 17, .3, .2, .3, True)
    for s in (-1, 1): Side((-s*L/2, s*-R_, 0), (s, 0, 0), L, H, 'salt', proud=6, edge=.03).build()
    xs = [-L/2+L*i/11 for i in range(12)]; m = 6
    for x0, x1 in zip(xs, xs[1:]):      # the vault: one arch of salt blocks beside the other, each a little higher or lower
        k = rnd.uniform(1.03, 1.055); G = [[V((x, *arc_((-1+2*i/m)*1.06, k+rnd.uniform(-.006, .006)))) for i in range(m+1)] for x in (x0, x1)]; t0 = rnd.uniform(.93, 1)
        for i in range(m):
            p, q, r, t_ = G[0][i], G[1][i], G[1][i+1], G[0][i+1]
            for t in ((p, q, r), (p, r, t_)) if rnd.random() < .5 else ((p, q, t_), (q, r, t_)): face('vault', t, tuple(t0*c for c in tone(.88, 1, .006)))
        for g, s in ((G[0], -1), (G[1], 1)):    # the side of the arch, where it is higher than its neighbor
            for a, b in zip(g, g[1:]): c, d = [V((p.x, p.y*.96, p.z-.11)) for p in (a, b)]; q = (a, b, d, c); face('vault', q if s < 0 else q[::-1], (.68, .68, .68))
    face('sand', [(-L/2+.7, .5, .02), (-L/2-.3, .5, .02), (-L/2-.3, -.5, .02), (-L/2+.7, -.5, .02)], tone(.8, .9, .01))
    P = at((-L/2, -R_, 0), (1, 0, 0))[0]; box('dark', P(1.1, .6, .0), (.5, .03, .09), t=(1, 1, 1))
    N, K = 26, 4; A0 = [i/N*math.tau for i in range(N)]                         # the sand that the wind brings. It leaves the door open
    def hill(a):
        x, y = math.cos(a), math.sin(a); d = abs(math.atan2(math.sin(a-PI), math.cos(a-PI))); door_ = min(1, max(0, (d-.16)/.35)); h = .62+.3*math.sin(a*2+.7)+.2*math.sin(a*3+2); return h*door_
    inner = []
    for a in A0:
        x, y = math.cos(a), math.sin(a); k = min((L/2)/max(abs(x), 1e-6), R_/max(abs(y), 1e-6)); inner.append(V((x*k, y*k, 0)))
    rows = []
    for k in range(K+1):
        f_ = k/K; row = []
        for i, a in enumerate(A0): d = V((math.cos(a), math.sin(a), 0)); w = 2.3+.4*math.sin(a*3+1); h = hill(a); z = h*(1-f_)**1.25*(1 if k else 1) ; p = inner[i]*(.93 if k == 0 else 1)+d*w*f_; j = .09 if 0 < k < K else 0; row.append(p+V((rnd.uniform(-j, j), rnd.uniform(-j, j), max(0, z+rnd.uniform(-j, j)*min(1, h)))))
        rows.append(row)
    for a, b in zip(rows[::-1], rows[-2::-1]):
        for i in range(N): j = (i+1) % N; p, q, r, t_ = a[i], a[j], b[j], b[i]; [face('sand', t, tone(.84, 1, .015)) for t in (((p, q, r), (p, r, t_)) if rnd.random() < .5 else ((p, q, t_), (q, r, t_)))]
def varagne():
    H, T = 2.56, 1.9; kw = dict(mat='earth', lump=.07, cells=1.7, proud=0, t=(.93, 1)); w = dict(mat='wood', frame='wood')
    # two wings of 4.4 m: one along the back, one along the right side. The yard is in the corner
    X0, X1, Y0, Y1, D = -6.8, 6.8, -6.3, 6.4, 4.4; yi, xi = Y1-D, X1-D
    S = [Side((X0, yi, 0), (1, 0, 0), xi-X0, H, **kw), Side((xi, yi, 0), (0, -1, 0), yi-Y0, H, **kw), Side((xi, Y0, 0), (1, 0, 0), D, H, **kw), Side((X1, Y0, 0), (0, 1, 0), Y1-Y0, H, **kw), Side((X1, Y1, 0), (-1, 0, 0), X1-X0, H, **kw), Side((X0, Y1, 0), (0, -1, 0), D, H, **kw)]
    S[0].door(7.7, 1.1, 2.0, step=None, **w); S[0].window(3.0, 1.05, .8, .85, shut='r', **w); S[1].door(1.5, 1.1, 2.0, step=None, **w); S[1].window(5.0, 1.05, .8, .85, shut='l', **w); S[3].window(4.2, 1.05, .8, .85, shut='lr', **w); S[4].window(3.6, 1.05, .8, .85, shut='lr', **w); S[4].window(10.2, 1.05, .8, .85, shut='r', **w); S[5].window(2.2, 1.05, .7, .8, shut='lr', **w)
    for s in S: s.build()
    for a, b in (((X0, Y1, H), (0, -1, 0)), ((xi, Y0, H), (1, 0, 0))): gable_wall(a, b, D, T, 'earth')
    rb, rr = (Y1+yi)/2, (X1+xi)/2; e, th, m = .55, .38, T/(D/2); z0 = H-e*m; o = .5; KW = dict(color=((.72, .68, .48), (1, .98, .96)), cell=1.7, lump=.1, hem=.1); rz = H+T
    slope((X0-o, yi-e, z0), (xi-e, yi-e, z0), (rr, rb, rz), (X0-o, rb, rz), th, **KW); slope((X1+e, Y1+e, z0), (X0-o, Y1+e, z0), (X0-o, rb, rz), (rr, rb, rz), th, **KW)       # the two roofs meet in a valley and in a hip
    slope((xi-e, yi-e, z0), (xi-e, Y0-o, z0), (rr, Y0-o, rz), (rr, rb, rz), th, **KW); slope((X1+e, Y0-o, z0), (X1+e, Y1+e, z0), (rr, rb, rz), (rr, Y0-o, rz), th, **KW)
    ridge((X0-o, rb, rz), (rr+.3, rb, rz), 1, m, th, size=.5); ridge((rr, Y0-o, rz), (rr, rb+.2, rz), 1, m, th, size=.5)
    for a, b, u in (((X0-o+.15, yi-e+.1), (X0-o+.15, Y1+e-.1), 0), ((xi-e+.1, Y0-o+.15), (X1+e-.1, Y0-o+.15), 1)):
        a, b = V((*a, z0)), V((*b, z0)); c = (a+b)/2+V((0, 0, rz-z0)); [beam(p-V((0, 0, .08)), c-V((0, 0, .08)), .18, .22) for p in (a, b)]
    def yard(a, b, h=1.25):
        a, b = V((*a, 0)), V((*b, 0)); u = (b-a).normalized(); n = u.cross(V((0, 0, 1))); M = Matrix((u, V((-u.y, u.x, 0)), (0, 0, 1))).transposed(); c = (a+b)/2; l = (b-a).length; k = 0; m_ = max(1, round(l/1.5))
        for i in range(m_): box('earth', a+u*l*(i+.5)/m_, (l/m_, rnd.uniform(.4, .44), h+rnd.uniform(-.015, .015)), M, tone(.86, 1, .012), ('bottom',))
        box('earth', c, (l+.02, .6, .26), M, tone(.84, .92), ('bottom',))
    for s in S: box('earth', s.P(s.w/2, 0, .06), (s.w+.24, .2, .26), s.M, tone(.84, .92), ('bottom', 'back')) if not any(h[1] < .1 for h in s.holes) else None
    G0, G1 = -3.2, -1.2; yard((X0+.21, yi), (X0+.21, Y0)); yard((X0, Y0+.21), (G0, Y0+.21)); yard((G1, Y0+.21), (xi, Y0+.21)); [box('earth', (x, Y0+.21, 0), (.56, .56, 1.6), t=tone(.92, 1)) for x in (G0, G1)]
    P, M, _ = at(((G0+G1)/2, Y0+.1, 0), (1, 0, 0)); [boards(P, M, a*.36, .08, .7, 1.2, -.1, 'wood', 3) for a in (-1, 1)]
    nx, ny = 4, 4; g = {(i, j): V((X0+.4+(xi-X0-.4)*i/nx+(rnd.uniform(-.5, .5) if 0 < i < nx else 0), Y0+.4+(yi-Y0-.4)*j/ny+(rnd.uniform(-.5, .5) if 0 < j < ny else 0), .03)) for i in range(nx+1) for j in range(ny+1)}
    for i in range(nx):
        for j in range(ny): a, b, c, d = g[i, j], g[i+1, j], g[i+1, j+1], g[i, j+1]; [face('earth', t, tone(.78, .94, .02)) for t in ((a, b, c), (a, c, d))]
GATE = ['brick', 'block', 'valmor', *BASIC]; HALL = ['brick', 'slate', 'door', 'block', *BASIC]; INN = ['brick', 'block', 'rubble', 'lit', 'rope', *BASIC]
MODELS = {
    'valmor/gate-two-houses': (gate_houses, GATE+['thatch', 'blue']), 'valmor/gate-two-equal-towers': (gate_equal, GATE+['olive', 'door']), 'valmor/gate-high-and-low-tower': (gate_unequal, GATE+['olive', 'brownstone', 'door']), 'valmor/gate-round-towers': (gate_round, GATE+['thatch', 'rubble', 'door']),
    'valmor/hall-severast': (lambda: hall('severast', 'four', 'stone', 'cut', 'right'), HALL+['stone', 'cut', 'severast', 'thatch']), 'valmor/hall-nagarast': (lambda: hall('nagarast', 'four', 'stone', 'cut', 'left', True), HALL+['stone', 'cut', 'nagarast', 'thatch']), 'valmor/hall-quintavorn': (lambda: hall('quintavorn', 'arch', 'warm', 'cutwarm', 'back', olive=True, back=2), HALL+['warm', 'cutwarm', 'quintavorn', 'olive']),
    'valmor/castle-of-the-count': (castle, ['castle', 'cutcastle', 'slate', 'brown', 'ground', 'brick', 'block', 'plank', 'door', 'rubble', 'rope', *BASIC]), 'valmor/wall-of-the-fortress': (fortress_wall, ['fort', 'cutfort', 'door', *BASIC]),
    'valmor/inn-owner-behind': (lambda: inn('behind'), INN+['olive']), 'valmor/inn-owner-behind-middle': (lambda: inn('middle'), INN+['thatch']), 'valmor/inn-owner-in-one-line': (lambda: inn('line'), INN+['olive']), 'valmor/inn-owner-toward-road': (lambda: inn('road'), INN+['thatch']),
    'tranelle': (tranelle, ['tan', 'thatch', 'door', 'rubble', *BASIC]), 'tranelle-water': (water, ['plank', 'bark', 'moss', *BASIC]), 'varagne': (varagne, ['earth', 'thatch', *BASIC]), 'neresol': (neresol, ['lava', 'thatch', 'black', 'end', *BASIC]), 'medrenne': (medrenne, ['log', 'moss', 'end', *BASIC]),
    'olmiri': (olmiri, ['bark', 'moss', 'rope', 'leaf', *BASIC]), 'sorenai': (sorenai, ['salt', 'vault', 'cutsalt', 'sand', *BASIC]) }
def check(name):                        # the leaves of a gate do not go through another part
    def tree(F): vs, fs = [], []; [(fs.append(tuple(range(len(vs), len(vs)+len(f[0])))), vs.extend(f[0])) for f in F]; return BVHTree.FromPolygons(vs, fs)
    M = PARTS['']; T = tree(M)
    for p, F in PARTS.items():
        if p.startswith('leaf'): h = {(M[i][2], tuple(round(c, 1) for c in M[i][0][0])) for i, _ in T.overlap(tree(F))}; h and print(name, p, 'goes through', h)
if __name__ == '__main__':
    for name in sys.argv[2:] or MODELS:
        make, paints = MODELS[name]; img = start(name, paints); make(); check(name); out = os.path.join(sys.argv[1], name+'.glb'); os.makedirs(os.path.dirname(out), exist_ok=True); save(os.path.abspath(out), img)
