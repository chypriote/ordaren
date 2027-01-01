# The common house plans of each land in the new style, four models of each plan. python3 houses.py <out folder> [land ...]
# Write the files into the folder houses. One file for each land. Each house is a part of it, and all of them use one image
# The parts and the paint are in kit.py. Meters, z up, front toward -y.
import sys, os; sys.path.insert(0, os.environ.get('KIT', os.path.dirname(os.path.abspath(__file__))))
from kit import *
PI = math.pi; BASIC = ['wood', 'woodlight', 'iron', 'dark']; FLOOR = 2.9
def leaf_band():                        # the row of leaves that rich people of Tranelle put on each floor
    h = round(.46*DEN); n = 40; x = (np.arange(W)+.5)*n/W; yy = (np.arange(h)+.5)/h; im = np.ones((h, W, 3))*hexc('#7c3e20')
    u, v = np.meshgrid(x % 1-.5, yy-.5); k = np.floor(np.meshgrid(x, yy)[0]); s = np.where(k % 2 > 0, 1, -1)*.62
    a, b = u*np.cos(s)-v*np.sin(s), u*np.sin(s)+v*np.cos(s); leaf = np.abs(a) < .25*(1-(b/.46)**2); side = a > 0
    im[leaf & side] = hexc('#d29d58'); im[leaf & ~side] = hexc('#b97f45'); im[leaf & (np.abs(a) < .025)] = hexc('#7c3e20')
    im[:4] = hexc('#a86145'); im[-4:] = hexc('#c08060'); return im*(1+.025*noise(h, W, 1, 2))[..., None], False
MAKE['leaves'] = leaf_band
MAKE['clay'] = lambda: plain('#a97f54')
MAKE['raw'] = lambda: stones('raw', ('#a98a64', '#a0815b', '#b3946d', '#a78760', '#997a55'), 10, .3, (.5, .62, .75), .84, 1.07, .3, .04)
def body(x0, y0, x1, y1, h, mat, skip=(), lump=0, **k):
    'four walls: F front, R right, B back, L left'
    S = dict(F=Side((x0, y0, 0), (1, 0, 0), x1-x0, h, mat, lump=lump, **k), R=Side((x1, y0, 0), (0, 1, 0), y1-y0, h, mat, lump=lump, **k), B=Side((x1, y1, 0), (-1, 0, 0), x1-x0, h, mat, lump=lump, **k), L=Side((x0, y1, 0), (0, -1, 0), y1-y0, h, mat, lump=lump, **k))
    return S
def hip(x, y, w, d, z0, rise, over, th=.34, steps=4, cut=.5):
    'a roof with four equal sides and blunt corners, and a cap of straw on top'
    def oct(k, z): a, b = (w/2+over)*k, (d/2+over)*k; c = cut*k+.03; P = [(-a+c, -b), (0, -b), (a-c, -b), (a, -b+c), (a, 0), (a, b-c), (a-c, b), (0, b), (-a+c, b), (-a, b-c), (-a, 0), (-a, -b+c)]; return [V((x+p, y+q, z)) for p, q in P]
    m = rise/(w/2); zl = z0-over*m*.55; R_ = [oct(1, zl)]; 
    for i in range(1, steps+1): k = 1-i/steps*.9; R_.append(oct(k, zl+(z0+rise-zl)*(i/steps)**.97))
    cone('thatch', R_, STRAW, .07, .07, th); t = z0+rise; j = .3; cone('thatch', [oct(.3, t-rise*.24), oct(.2, t-rise*.06), oct(.05, t+.14)], STRAW, .03, .05, th*.95)
def hatch(P, M, x, z, w, h, mat='door', lift=None):
    'a small door in the gable'
    boards(P, M, x, z, w, h, .07, mat, 3); [beam(P(x+a*(w/2+.06), z-.05, .06), P(x+a*(w/2+.06), z+h+.03, .06), .13, .16, 'woodlight') for a in (-1, 1)]; bar(P, x-w/2-.22, x+w/2+.22, z-.08, .07, .14); bar(P, x-w/2-.24, x+w/2+.24, z+h+.06, .07, .18)
def wing_roof(x0, x1, yc, d, H, m, main, side=1, over=.6, e=.55, th=.4, trim='wood', turn=False, **k):
    """a roof that goes into the side of a larger roof with the same slope. The wing goes from the eave of the large roof to x1.
    main: x of the ridge of the large roof and its half width. turn: the wing goes along y and not along x"""
    rise = m*d/2; zr = H+rise; z0 = H-e*m; xr, hw = main; hit = xr+side*(hw-rise/m); eave = xr+side*(hw+e); end = x1+side*over; i = .3*side
    Q = (lambda x, y, z: V((-y, x, z))) if turn else (lambda x, y, z: V((x, y, z)))
    A, B = Q(eave-i, yc-d/2-e, z0), Q(end, yc-d/2-e, z0); C, D = Q(end, yc, zr), Q(hit-i, yc, zr); E, F = Q(end, yc+d/2+e, z0), Q(eave-i, yc+d/2+e, z0)
    if side > 0: slope(A, B, C, D, th, **k); slope(E, F, D, C, th, **k)
    else: slope(B, A, D, C, th, **k); slope(F, E, C, D, th, **k)
    a, b = Q(hit-i, yc, zr), Q(end, yc, zr); a, b = (a, b) if side > 0 else (b, a); ridge(a, b, 1, m, th, k.get('mat', 'thatch'), k.get('color', STRAW), size=min(.62, d*.14))
    x = end-side*.16
    for s in (-1, 1): beam(Q(x, yc+s*(d/2+e-.14), zr-(d/2+e-.14)*m-.07), Q(x, yc, zr-.07), .2, .24, trim, up=Q(0, s*rise, d/2))
def lean(S, x, w, d, hi, lo, stone, door=None, win=None, **k):
    'a low room that leans on the wall S'
    P = S.P; O = Side(P(x-w/2, 0, d), S.u, w, lo, stone, proud=3)
    if door is not None: O.door(door, .95, 1.8, step=None, **k)
    if win is not None: O.window(win, .9, .5, .55, shut='c', **k)
    O.build(); L, R_ = x-w/2, x+w/2
    face(stone, [P(R_, 0, d), P(R_, 0, 0), P(R_, hi, 0), P(R_, lo, d)], tone(.92, 1, .01), P(R_, 0, d), -S.n, 2); face(stone, [P(L, 0, 0), P(L, 0, d), P(L, lo, d), P(L, hi, 0)], tone(.92, 1, .01), P(L, 0, 0), S.n, 5)
    m = (hi-lo)/d; slope(P(L-.35, lo-.4*m, d+.4), P(R_+.35, lo-.4*m, d+.4), P(R_+.35, hi, 0), P(L-.35, hi, 0), .28, cell=1.4, lump=.06, hem=.07)
def porch(S, x, w, d, hi, fall=.55):    # a roof on posts before a door
    P = S.P; lo = hi-fall
    for a in (-1, 1): beam(P(x+a*w/2, 0, d), P(x+a*w/2, lo-.05, d), .17, .17); beam(P(x+a*w/2, hi-.1, 0), P(x+a*w/2, lo-.06, d+.1), .13, .15); beam(P(x+a*w/2, lo-.6, d), P(x+a*(w/2-.5), lo-.1, d), .11, .11)
    beam(P(x-w/2-.2, lo-.02, d), P(x+w/2+.2, lo-.02, d), .17, .17, 'woodlight'); m = fall/d; slope(P(x-w/2-.35, lo-.35*m+.06, d+.35), P(x+w/2+.35, lo-.35*m+.06, d+.35), P(x+w/2+.35, hi+.06, 0), P(x-w/2-.35, hi+.06, 0), .22, cell=1.2, lump=.05, hem=.06)
def yard(mat, *pts, h=1.1, cap='clay'):  # a low wall through these points
    for a, b in zip(pts, pts[1:]):
        a, b = V((*a, 0)), V((*b, 0)); u = (b-a).normalized(); M = Matrix((u, V((-u.y, u.x, 0)), (0, 0, 1))).transposed(); l = (b-a).length; n = max(1, round(l/1.9)); k = 0
        for i in range(n): hh = h*rnd.uniform(.93, 1.05); c = a+u*l*(i+.5)/n; box(mat, c, (l/n+.01, .34, hh), M, tone(.9, 1, .01), ('bottom',)); box(cap, c+V((0, 0, hh)), (l/n-.01, .44, .1), M, tone(.9, 1))
def garden(x, y, w, d, rows=3):         # beds with plants behind a low fence
    for i in range(rows):
        b = y-d/2+d*(i+.5)/rows; loft('clay', [rect(x, b, w-.3, d/rows-.12, 0, 4, 1), rect(x, b, w-.5, d/rows-.34, .14, 4, 1)], [0, .03], t=(.6, .74), ends=True)
        n = round((w-.6)/.5)
        for j in range(n): p = x-w/2+.45+(w-.9)*j/max(1, n-1); r = rnd.uniform(.13, .2); loft('leaf', [ring(p, b, r*.5, .12, 5), ring(p, b, r, .12+r*.9, 5, rnd.random()), ring(p, b, .03, .12+r*rnd.uniform(1.9, 2.5), 5)], [0, .03, 0], t=(.72, 1))
    C = [(x-w/2, y-d/2), (x+w/2, y-d/2), (x+w/2, y+d/2), (x-w/2, y+d/2)]
    for (a, b), (e, f) in zip(C, C[1:]+C[:1]):
        l = math.hypot(e-a, f-b); n = max(2, round(l/1.1))
        for i in range(n): q = V((a+(e-a)*i/n, b+(f-b)*i/n, 0)); beam(q, q+V((0, 0, rnd.uniform(.62, .76))), .09, .09)
        for z in (.28, .55): beam((a, b, z+rnd.uniform(-.03, .03)), (e, f, z+rnd.uniform(-.03, .03)), .05, .07, 'woodlight')
NEW = ((.9, .89, .84), (1, .99, .95))
def new_straw(pl, a, b, k0, k1):        # a new piece of roof, still pale. pl(along, k): a place on the slope, k from the ridge
    slope(pl(a, k1), pl(b, k1), pl(b, k0), pl(a, k0), .53, color=NEW, cell=1.5, lump=.02, hem=.05)
def mirror(name): PARTS[name] = [([(-p[0], p[1], p[2]) for p in P[::-1]], uv[::-1], mat, t) for P, uv, mat, t in PARTS[name]]
# ---------- Tranelle, on dry ground. Clay bricks and a steep roof of straw
TR = dict(mat='door', frame='door'); ROOF = dict(lump=.1, hem=.1)
def dry_raw(v):                         # one room, about 5 x 5 m. The bricks only dried in the sun, so the roof goes far over them
    w, d, H, rise = ((5, 5, 2.5, 3.1), (5.5, 4.8, 2.4, 2.8), (4.6, 5, 2.5, 3.3), (5.2, 5.2, 2.62, 3.0))[v]; x, y = w/2, d/2; S = body(-x, -y, x, y, H, 'raw', lump=.05, cells=1.7, proud=4); k = dict(mat='wood', frame='wood')
    dx, wx = ((1.55, 3.75), (3.9, 1.5), (2.3, None), (1.4, 3.4))[v]; S['F'].door(dx, 1.0, 1.95, step='raw', **k)
    if wx: S['F'].window(wx, 1.15, .55, .6, shut='c' if v != 3 else 'l', **k)
    S['LRRB'[v]].window(2.4, 1.15, .5, .55, side=False, **k)
    if v == 2: S['L'].window(2.9, 1.15, .5, .55, shut='c', **k)
    for s in S.values(): s.build()
    hip(0, 0, w, d, H, rise, (.95, .85, .9, 1.0)[v])
    if v == 0: box('raw', (x+.45, .5, 0), (.62, 1.7, .48), t=tone(.9, 1), skip=('bottom', 'left'))     # a bench of clay at the wall
    if v == 1: yard('raw', (-x+.2, -y), (-x+.2, -y-2.6), (x-2.4, -y-2.6), h=.95); yard('raw', (x-1.1, -y-2.6), (x-.2, -y-2.6), (x-.2, -y), h=.95)
    if v == 2: garden(x+2.1, -.2, 2.2, 3.4)
    if v == 3: box('raw', (.95, -y-.45, 0), (1.6, .62, .46), t=tone(.9, 1), skip=('bottom', 'back'))
def dry_normal(v):                      # one family. The first model is the house that the picture shows
    if v == 0: return BUILD.tranelle()
    L, D, H, R_ = ((0,)*4, (8.4, 4.6, 2.72, 2.7), (7.0, 4.8, 2.8, 2.95), (9.8, 5.0, 2.9, 2.9))[v]; x, y = L/2, D/2; S = body(-x, -y, x, y, H, 'tan', proud=10); F, B, A, C = S['F'], S['B'], S['L'], S['R']; w = dict(shut='lr', **TR); th = .4
    if v == 1: F.door(5.6, 1.05, 2.1, step='tan', n=5, **TR); F.window(2.0, 1.2, .7, .8, **w); F.window(3.8, 1.2, .7, .8, **w); B.window(2.2, 1.2, .7, .8, **w); B.window(6.2, 1.2, .7, .8, 'dark', 'r', **TR)
    if v == 2: C.door(D/2, 1.05, 2.1, step='tan', n=5, **TR); F.window(1.8, 1.2, .75, .85, **w); F.window(5.1, 1.2, .75, .85, 'dark', 'l', **TR); B.window(3.4, 1.2, .7, .8, **w)
    if v == 3: F.door(2.4, 1.1, 2.15, step='tan', n=5, **TR); F.window(4.7, 1.2, .75, .85, **w); F.window(7.9, 1.2, .75, .85, **w); B.door(7.0, 1.0, 2.05, step='tan', **TR); B.window(2.6, 1.2, .75, .85, **w); A.window(1.6, 1.2, .6, .75, 'dark', 'c', **TR)
    for s in (F, B, A, C): s.build()
    gable_wall((-x, y, H), (0, -1, 0), D, R_, 'tan'); gable_wall((x, -y, H), (0, 1, 0), D, R_, 'tan'); gable((0, 0, H), L, D, R_, over=.55, eave=.6, th=th, cell=1.35, trim='door', **ROOF)
    e = (A, A, A, C)[v]; hatch(e.P, e.M, D/2, 2.95 if v != 3 else 3.1, .8, .95)
    if v == 1: lean(C, 2.2, 3.4, 2.3, 2.75, 1.95, 'tan', door=1.1, **TR)
    if v == 2: porch(C, D/2, 2.3, 1.7, 2.72); hatch(C.P, C.M, D/2, 3.55, .7, .8); garden(-1.2, -y-2.3, 4.2, 2.2)
    if v == 3:
        chimney(1.6, .9, H+1.2, H+R_+1.5, .9, 'tan', 'clay'); new_straw(lambda a, k: V((a, -k, H+R_*(1-k/y))), -4.2, -1.7, .75, y+.66); yard('tan', (x-.2, -y), (x-.2, -y-3.6), (1.4, -y-3.6)); yard('tan', (-.2, -y-3.6), (-x+.2, -y-3.6), (-x+.2, -y))
def dry_barn(v):                        # a house, and a barn at a right angle
    Lm, wl, wd, yc, H = ((10, 5, 5, 2.2, 2.72), (8.6, 6.4, 4.8, 1.5, 2.72), (10, 5, 5, -1.6, 2.72), (9.4, 5.6, 5.2, 1.9, 2.86))[v]; m = (1.2, 1.15, 1.2, 1.1)[v]; x0, x1, y0, y1 = -5.75, .75, -Lm/2, Lm/2; xr = (x0+x1)/2; kw = dict(mat='tan', proud=10); M_ = body(x0, y0, x1, y1, H, **kw); N = body(x1, yc-wd/2, x1+wl, yc+wd/2, H, **kw); rise = m*3.25; w = dict(shut='lr', **TR)
    dx, wx = ((2.2, 4.85), (3.2, None), (4.4, 1.7), (1.9, 4.6))[v]; M_['F'].door(dx, 1.1, 2.1, step='tan', n=5, **TR)
    if wx: M_['F'].window(wx, 1.15, .75, .85, **w)
    for y, sh in (((3.2, 'r'), (7.3, 'lr')), ((2.0, 'lr'), (6.0, 'l')), ((2.6, 'lr'), (5.2, 'lr')), ((4.4, 'lr'),))[v]: M_['L'].window(y, 1.15, .75, .85, shut=sh, **TR)
    if v != 2: M_['R'].window((2.3, 1.7, 0, 2.0)[v], 1.15, .75, .85, shut='l', **TR)
    else: M_['R'].window(8.2, 1.15, .75, .85, shut='r', **TR)
    M_['B'].window((3.9, 2.4, 4.6, 3.2)[v], 1.15, .75, .85, **w)
    F = N['F']; gx = (2.75, 3.9, 2.6, 2.9)[v]; gw, h = (2.3, 2.5, 2.2, 2.3)[v], 2.34; F.holes.append((gx-gw/2, 0, gw, h, 'dark')); P = F.P; open_ = v in (0, 3); st = (.16, .5, .84)   # the wide door of the barn
    boards(P, F.M, gx-gw/4, .04, gw/2-.03, h-.06, -.1, 'door', 4, strips=st); boards(P, F.M, gx+gw*.75+.1 if open_ else gx+gw/4, .06, gw/2-.1 if open_ else gw/2-.03, h-.1, .09 if open_ else -.1, 'door', 4, strips=st); bar(P, gx-gw/2-.3, gx+gw/2+.3, h+.12, h=.24, mat='door')
    for a in (-1, 1): beam(P(gx+a*(gw/2+.08), 0, .03), P(gx+a*(gw/2+.08), h, .03), .17, .16, 'door')
    for k in 'FRBL': M_[k].build()
    for k in 'FRB': N[k].build()
    for o, u in (((x0, y0, H), (1, 0, 0)), ((x1, y1, H), (-1, 0, 0))): gable_wall(o, u, 6.5, rise, 'tan')
    gable_wall((x1+wl, yc-wd/2, H), (0, 1, 0), wd, m*wd/2, 'tan'); k = dict(cell=1.5, **ROOF); gable((xr, 0, H), Lm, 6.5, rise, PI/2, over=.6, eave=.55, trim='door', **k); wing_roof(x1, x1+wl, yc, wd, H, m, (xr, 3.25), trim='door', **k)
    f = M_['F']; hatch(f.P, f.M, 3.25, 3.75, .9, 1.1); r = N['R']; hatch(r.P, r.M, wd/2, H+.33, .95, 1.1)
    cy = (1.6, -.6, 2.4, -1.5)[v]; chimney(xr-1.4, cy, H+1.5, H+rise+1.5, .95, 'tan', 'clay')
    if v == 1: porch(f, dx, 2.6, 1.6, 2.78); lean(N['R'], 2.4, 3.2, 2.1, 2.7, 1.9, 'tan', win=1.5, **TR)
    if v == 2: yard('tan', (x1+wl-.2, yc+wd/2), (x1+wl-.2, y1-.2), (x1+3.0, y1-.2)); yard('tan', (x1+1.5, y1-.2), (x1, y1-.2))
    if v == 3: garden(x0-1.9, -1.2, 2.1, 4.6, 4); new_straw(lambda a, k: V((xr-k, -a, H+rise*(1-k/3.25))), -3.9, -1.2, .8, 3.25+.6)
def dry_workshop(v):                    # the side on the street is open, because the owner sells what is made there
    X, yb, yi, H, m = ((3.5, 4.5, -1.9, 2.88, 1.17), (3.5, 5.2, -2.3, 2.88, 1.2), (3.2, 4.0, -2.1, 2.88, 1.22), (3.9, 4.5, -1.7, 3.1, 1.08))[v]; rise = m*X; yf = (-4.5, -5.0, -4.4, -4.6)[v]; S = body(-X, yi, X, yb, H, 'brick', proud=8); F = S['F']
    F.door((2.0, 5.2, 1.5, 5.9)[v], 1.15, 2.1, step=None); F.window((4.9, 2.2, 4.3, 2.9)[v], 1.0, 1.1, 1.0, shut='lr', fold=.45); S['L'].window((3.4, 2.5, 3.9, 2.0)[v], 1.2, .8, .9, shut='c'); S['R'].window((1.6, 3.2, 2.4, 1.5)[v], 1.2, .8, .9, shut='r')
    if v != 2: S['B'].door((5.3, 1.9, 0, 3.9)[v], 1.05, 2.05)
    if v == 3: S['B'].window(6.3, 1.2, .8, .9, shut='lr')
    for s in S.values(): s.build()
    px = ((-3.1, .15, 3.1), (-3.1, 3.1), (-2.8, 0, 2.8), (-3.5, -1.15, 1.25, 3.5))[v]
    for x in px:                        # the pillars, and the beam that they carry
        loft('brick', [rect(x, yf+.4, .8, .8, 0), rect(x, yf+.4, .8, .8, H-.42)], tri=False, t=(.92, 1), top=False); box('block', (x, yf+.4, 0), (.98, .98, .3)); box('block', (x, yf+.4, H-.6), (.94, .94, .2))
        for a in (-1, 1):
            if abs(x+a) < X-.1: beam((x+a*.4, yf+.35, H-1.15), (x+a*.95, yf+.35, H-.36), .17, .17)
    beam((-X-.25, yf+.35, H-.2), (X+.25, yf+.35, H-.2), .44, .4, 'woodlight'); [beam((x, yf+.6, H-.17), (x, yi, H-.17), .3, .34) for x in (-X+.2, X-.2)]; n = 9
    for i in range(n): box('wood', (-X+2*X*(i+.5)/n, (yf+yi)/2+.02, H-.02), (2*X/n-.01, yi-yf, .07), t=tone(.7, .9))     # the boards above the open part
    cy = (yf+yb)/2
    for o, u in (((-X, yf, H), (1, 0, 0)), ((X, yb, H), (-1, 0, 0))): gable_wall(o, u, 2*X, rise)
    gable((0, cy, H), yb-yf, 2*X, rise, PI/2, over=.7, eave=.6, cell=1.5, **ROOF); P, M, _ = at((-X, yf, 0), (1, 0, 0)); hatch(P, M, X, H+1.1, 1.0, 1.15, 'wood')
    for a in ((-1.35, 1.35), (-1.9, -1.0, 1.0, 1.9), (), (-1.5, 1.5))[v]: beam(P(X+a, H+.02, .07), P(X+a, H+(X-abs(a))*m-.5, .07), .2, .2)
    c, b = ((1.9, 2.5), (1.7, .2), (-1.6, 2.2), (2.1, 1.6))[v]; chimney(c, b, H+.9, H+rise+(2.1, 1.8, 2.3, 1.9)[v], (1.75, 1.6, 1.7, 1.8)[v], 'brick', 'block', 1, 1.2)
    tx, l = ((-1.5, 2.3), (-.6, 3.6), (-1.4, 1.9), (2.35, 1.5))[v]; ty = yf+1.0
    for a in (-1, 1):                   # a table for the goods
        for b in (-1, 1): beam((tx+a*(l/2-.2), ty+b*.26, 0), (tx+a*(l/2-.2), ty+b*.26, .82), .13)
    for b in (-1, 0, 1): box('woodlight', (tx, ty+b*.25, .82), (l, .24, .09), t=tone(.84, 1))
    if v == 0: loft('bark', [ring(1.75, -3.1, .34, 0, 7), ring(1.75, -3.1, .3, .52, 7)], t=(.8, 1)); loft('iron', [rect(1.75, -3.1, .42, .3, .52), rect(1.75, -3.1, .26, .2, .66), rect(1.75, -3.1, .62, .3, .76), rect(1.75, -3.1, .66, .3, .9)], tri=False, bottom=True)      # the anvil of a smith
    if v == 2: lean(S['B'], 3.6, 4.0, 2.5, 2.8, 2.0, 'brick', door=1.2)
    if v == 3: new_straw(lambda a, k: V((-k, -a, H+rise*(1-k/X))), -3.6, -1.0, .8, X+.66)
def dry_rich(v):                        # a front on the street, the store behind it, and a high part
    n, t, X, dl = ((2, 3, 6.5, 6), (3, 3, 6.5, 6), (2, 2, 6.9, 7), (2, 3, 6.2, 7.2))[v]; H, m, U = n*FLOOR, 1.15, t*FLOOR; y0, y1, d = -3.5, 3.5, 6; rise = m*3.5; sx = (-.6, 1.4, -2.2, 1.8)[v]; h2 = min(H, 2*FLOOR); tower = t > n
    A = body(-X, y0, X, y1, H, 'brick', proud=12); C = body(sx-d/2, y1, sx+d/2, y1+dl, h2, 'brick', proud=7); tw = (3.9, 4.6, 4.8, 3.9)[v]; tx = (-3.75, -3.4, 3.2, -3.4)[v]; T = body(tx-tw/2, y0-1.15, tx+tw/2, y0+3.2 if tower else y0, U, 'brick', proud=8); w = dict(fold=.5); a = A['F']
    L, R_ = tx-tw/2+X, tx+tw/2+X; free = [(0, L), (R_, 2*X)]; lo, hi = max(free, key=lambda q: q[1]-q[0]); W_ = hi-lo; door = lo+W_*(.33, .5, .62, .3)[v]; a.door(door, 1.5, 2.3, n=6)
    for f in range(n):
        for q in (.16, .4, .64, .88) if f else (.12, .36, .62, .86):
            x = lo+W_*q
            if f or abs(x-door) > 1.75: a.window(x, f*FLOOR+(.95 if f else 1.05), .85, 1.1, shut='lr' if rnd.random() < .8 else 'l', **w)
    for f in range(n): A['R'].window((3.5, 2.2, 3.5)[f], f*FLOOR+1.0, .85, 1.05, shut='lr' if f else 'c', **w); A['L'].window((2.6, 4.9, 3.5)[f], f*FLOOR+1.0, .85, 1.05, shut='lr' if f else 'c', **w)
    bl, br = X-sx-d/2, X+sx-d/2         # the free parts of the back wall, to its left and to its right
    for f in range(1, n): bl > 2 and A['B'].window(bl/2, f*FLOOR+.95, .85, 1.1, shut='lr', **w); br > 2 and A['B'].window(2*X-br/2, f*FLOOR+.95, .85, 1.1, shut='r', **w)
    A['B'].door(bl/2 if bl > br else 2*X-br/2, 1.1, 2.1)
    for f in range(t):
        for x in ((tw/2,), (tw*.3, tw*.7), (tw/2,))[f]: T['F'].window(x, f*FLOOR+(.95 if f else 1.05), .75 if f == 1 else 1.1, 1.15, shut='lr', fold=.42)
    if tower: T['L'].window(3.72, 2*FLOOR+.95, .6, 1.0, shut='c'); T['R'].window(.62, 2*FLOOR+.95, .6, 1.0, shut='c')
    c = C['R' if v != 2 else 'L']; gy = (3.1, 3.3, 3.2, 4.2)[v]; c.holes.append((gy-1, 0, 2.0, 2.4, 'dark')); [boards(c.P, c.M, gy+s*.5, .04, .97, 2.34, -.1, 'wood', 3, strips=(.16, .5, .84)) for s in (-1, 1)]; bar(c.P, gy-1.3, gy+1.3, 2.53, h=.26); [beam(c.P(gy+s*1.08, 0, .03), c.P(gy+s*1.08, 2.4, .03), .17, .16, 'woodlight') for s in (-1, 1)]       # the door of the store
    c.window(gy, FLOOR+1.0, .95, 1.1, shut='c'); C['L' if v != 2 else 'R'].window(dl*.55, FLOOR+1.1, .6, .8, shut='c'); keep = [(-1, i*FLOOR-.55, 30, .75) for i in (1, 2, 3)]
    for s in (*A.values(), C['R'], C['B'], C['L'], T['F'], T['R'], T['L'], *([T['B']] if tower else [])): s.build(keep=keep)
    def band(s, z, x0=-.09, x1=None, h=.46, e=.1): x1 = s.w+.09 if x1 is None else x1; q = [s.P(x, z+k, e) for x, k in ((x0, 0), (x1, 0), (x1, h), (x0, h))]; face('leaves', q, (1, 1, 1), None, s.u); b = [s.P(x, z+k, -.02) for x, k in ((x0, 0), (x1, 0), (x1, h), (x0, h))]; [face('block', (q[(k+1) % 4], q[k], b[k], b[(k+1) % 4]), (.9, .9, .9)) for k in range(4)]
    bands = [FLOOR-.3]+[i*FLOOR-.3 for i in range(2, n)]+[H-.5]       # a row of leaves on each floor
    for z in bands: band(a, z, R_, None); band(a, z, -.09, L); band(A['R'], z); band(A['L'], z)
    for z in bands+([U-.5] if tower else []): high = z > H; band(T['F'], z); band(T['R'], z, *(() if high else (-.0, 1.15))); band(T['L'], z, *(() if high else (T['L'].w-1.15, T['L'].w)))
    k = dict(cell=1.75, lump=.11, hem=.1)
    for x, s in ((-X, -1), (X, 1)): gable_wall((x, s*-3.5, H), (0, s, 0), 7, rise)
    gable_wall((sx+d/2, y1+dl, h2), (-1, 0, 0), d, m*d/2); gable((0, 0, H), 2*X, 7, rise, over=.65, eave=.6, **k)
    if h2 == H: wing_roof(y1, y1+dl, -sx, d, H, m, (0, 3.5), e=.6, turn=True, **k)
    else: gable((sx, y1+dl/2-.3, h2), dl+.6, d, m*d/2, PI/2, over=.6, eave=.6, **k)
    P, M, _ = at((sx+d/2, y1+dl, 0), (-1, 0, 0)); hatch(P, M, 3, h2+.55, 1.1, 1.3, 'wood'); beam(P(3, h2+2.35, -.1), P(3, h2+2.35, 1.15), .2, .22)
    if tower: hip(tx, y0-1.15+4.35/2, tw, 4.35, U, 3.5, .62, cut=.4)
    else: wing_roof(y0, y0-1.15, -tx, tw, H, m, (0, 3.5), side=-1, over=.5, e=.6, turn=True, **k); gable_wall((tx-tw/2, y0-1.15, H), (1, 0, 0), tw, m*tw/2); f = T['F']; hatch(f.P, f.M, tw/2, H+.55, .8, 1.0, 'wood')
    for x, y, s in ((4.7, .9, 1.05), (.7, 1.1, .9)) if v != 2 else ((-4.9, .9, 1.05), (1.2, 1.1, .9)): (x, y) != (.7, 1.1) and chimney(x, y, H+1.9, H+rise+1.6, s)
    if v == 3: yard('brick', (X-.2, y1), (X-.2, y1+dl-.2), (sx+d/2+2.0, y1+dl-.2), h=1.5, cap='block') if X-sx-d/2 > 3 else yard('brick', (-X+.2, y1), (-X+.2, y1+dl-.2), (sx-d/2-2.2, y1+dl-.2), h=1.5, cap='block')
# ---------- the files
LANDS = {'tranelle-dry': (['raw', 'tan', 'brick', 'clay', 'block', 'thatch', 'leaves', 'door', 'bark', 'leaf', 'rubble', *BASIC], [('square', dry_raw, (1,)), ('normal', dry_normal, ()), ('barn', dry_barn, (1, 3)), ('workshop', dry_workshop, (3,)), ('rich', dry_rich, (3,))])}
if __name__ == '__main__':
    import build as BUILD
    for land in sys.argv[2:] or LANDS:
        paints, plans = LANDS[land]; img = start(land, paints); NOW[0] = None
        for plan, make, mirrored in plans:
            for v in range(4):
                name = plan+'-'+'abcd'[v]; rnd.seed(land+name); part(name); make(v); v in mirrored and mirror(name); print(name, sum(len(f[0])-2 for f in PARTS[name]), 'triangles')
        PARTS.pop('', None); os.makedirs(sys.argv[1], exist_ok=True); save(os.path.abspath(os.path.join(sys.argv[1], land+'.glb')), img)
