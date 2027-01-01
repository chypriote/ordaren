# The common house plans of each land in the new style, four models of each plan. python3 houses.py <out folder> [land ...]
# Write the files into the folder houses. One file for each land. Each house is a part of it, and all of them use one image
# The parts and the paint are in kit.py. Meters, z up, front toward -y.
import sys, os; sys.path.insert(0, os.environ.get('KIT', os.path.dirname(os.path.abspath(__file__))))
from kit import *
PI = math.pi; BASIC = ['wood', 'woodlight', 'iron', 'dark']; FLOOR = 2.9
def leaf_band(ground='#7c3e20', light='#d29d58', dark='#b97f45', low='#a86145', high='#c08060'):   # the row of leaves that rich people of Tranelle put on each floor
    h = round(.46*DEN); n = 40; x = (np.arange(W)+.5)*n/W; yy = (np.arange(h)+.5)/h; im = np.ones((h, W, 3))*hexc(ground)
    u, v = np.meshgrid(x % 1-.5, yy-.5); k = np.floor(np.meshgrid(x, yy)[0]); s = np.where(k % 2 > 0, 1, -1)*.62
    a, b = u*np.cos(s)-v*np.sin(s), u*np.sin(s)+v*np.cos(s); leaf = np.abs(a) < .25*(1-(b/.46)**2); side = a > 0
    im[leaf & side] = hexc(light); im[leaf & ~side] = hexc(dark); im[leaf & (np.abs(a) < .025)] = hexc(ground)
    im[:4] = hexc(low); im[-4:] = hexc(high); return im*(1+.025*noise(h, W, 1, 2))[..., None], False
MAKE['leaves'] = leaf_band
MAKE['leavesgreen'] = lambda: leaf_band('#465750', '#a9c0a8', '#86a38f', '#6d7f74', '#8d9f92')
MAKE['fresh'] = lambda: wood('#a5855a'); MAKE['fish'] = lambda: plain('#b3ada0', .06); MAKE['fishred'] = lambda: plain('#b9806a', .06)
MAKE['clay'] = lambda: plain('#a97f54')
MAKE['raw'] = lambda: stones('raw', ('#a98a64', '#a0815b', '#b3946d', '#a78760', '#997a55'), 10, .3, (.5, .62, .75), .84, 1.07, .3, .04)
def body(x0, y0, x1, y1, h, mat, skip=(), lump=0, **k):
    'four walls: F front, R right, B back, L left'
    S = dict(F=Side((x0, y0, 0), (1, 0, 0), x1-x0, h, mat, lump=lump, **k), R=Side((x1, y0, 0), (0, 1, 0), y1-y0, h, mat, lump=lump, **k), B=Side((x1, y1, 0), (-1, 0, 0), x1-x0, h, mat, lump=lump, **k), L=Side((x0, y1, 0), (0, -1, 0), y1-y0, h, mat, lump=lump, **k))
    return S
def hip(x, y, w, d, z0, rise, over, th=.34, steps=4, cut=.5, mat='thatch', color=STRAW):
    'a roof with four equal sides and blunt corners, and a cap of straw on top'
    def oct(k, z): a, b = (w/2+over)*k, (d/2+over)*k; c = cut*k+.03; P = [(-a+c, -b), (0, -b), (a-c, -b), (a, -b+c), (a, 0), (a, b-c), (a-c, b), (0, b), (-a+c, b), (-a, b-c), (-a, 0), (-a, -b+c)]; return [V((x+p, y+q, z)) for p, q in P]
    m = rise/(w/2); zl = z0-over*m*.55; R_ = [oct(1, zl)]; 
    for i in range(1, steps+1): k = 1-i/steps*.9; R_.append(oct(k, zl+(z0+rise-zl)*(i/steps)**.97))
    cone(mat, R_, color, .07, .07, th); t = z0+rise; j = .3; cone(mat, [oct(.3, t-rise*.24), oct(.2, t-rise*.06), oct(.05, t+.14)], color, .03, .05, th*.95)
def hatch(P, M, x, z, w, h, mat='door', lift=None):
    'a small door in the gable'
    boards(P, M, x, z, w, h, .07, mat, 3); [beam(P(x+a*(w/2+.06), z-.05, .06), P(x+a*(w/2+.06), z+h+.03, .06), .13, .16, 'woodlight') for a in (-1, 1)]; bar(P, x-w/2-.22, x+w/2+.22, z-.08, .07, .14); bar(P, x-w/2-.24, x+w/2+.24, z+h+.06, .07, .18)
def wing_roof(x0, x1, yc, d, H, m, main, side=1, over=.6, e=.55, th=.4, trim='wood', turn=False, high=.33, **k):
    """a roof that goes into the side of a larger roof with the same slope. The wing goes from the eave of the large roof to x1.
    main: x of the ridge of the large roof and its half width. turn: the wing goes along y and not along x"""
    rise = m*d/2; zr = H+rise; z0 = H-e*m; xr, hw = main; hit = xr+side*(hw-rise/m); eave = xr+side*(hw+e); end = x1+side*over; i = .3*side
    Q = (lambda x, y, z: V((-y, x, z))) if turn else (lambda x, y, z: V((x, y, z)))
    A, B = Q(eave-i, yc-d/2-e, z0), Q(end, yc-d/2-e, z0); C, D = Q(end, yc, zr), Q(hit-i, yc, zr); E, F = Q(end, yc+d/2+e, z0), Q(eave-i, yc+d/2+e, z0)
    if side > 0: slope(A, B, C, D, th, **k); slope(E, F, D, C, th, **k)
    else: slope(B, A, D, C, th, **k); slope(F, E, C, D, th, **k)
    a, b = Q(hit-i, yc, zr), Q(end, yc, zr); a, b = (a, b) if side > 0 else (b, a); ridge(a, b, 1, m, th, k.get('mat', 'thatch'), k.get('color', STRAW), size=min(.62, d*.14), high=high)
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
def porch(S, x, w, d, hi, fall=.55, **k):    # a roof on posts before a door
    P = S.P; lo = hi-fall
    for a in (-1, 1): beam(P(x+a*w/2, 0, d), P(x+a*w/2, lo-.05, d), .17, .17); beam(P(x+a*w/2, hi-.1, 0), P(x+a*w/2, lo-.06, d+.1), .13, .15); beam(P(x+a*w/2, lo-.6, d), P(x+a*(w/2-.5), lo-.1, d), .11, .11)
    beam(P(x-w/2-.2, lo-.02, d), P(x+w/2+.2, lo-.02, d), .17, .17, 'woodlight'); m = fall/d; slope(P(x-w/2-.35, lo-.35*m+.06, d+.35), P(x+w/2+.35, lo-.35*m+.06, d+.35), P(x+w/2+.35, hi+.06, 0), P(x-w/2-.35, hi+.06, 0), .22, **{**dict(cell=1.2, lump=.05, hem=.06), **k})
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
# ---------- Tranelle, on the water. Planks and a low roof of reeds, on tall stilts
UP = 12                                 # the floor above the mud
REED = dict(mat='moss', color=MOSS); YOUNG = dict(mat='thatch', color=((.8, .82, .74), (.95, .97, .88)))    # old reeds are green; new reeds are yellow
def row_of(a, b, most): n = max(1, math.ceil((b-a-.6)/most)); return [a+.3+(b-a-.6)*i/n for i in range(n+1)]
def platform(x0, y0, x1, y1, mat='bark', deck='plank', skip='', run='y', new=.16, most=3.1):
    'a floor of boards on stilts. skip: the sides without crossed beams (F, R, B, L). new: how many stilts are new'
    X, Y = row_of(x0, x1, most), row_of(y0, y1, most); Z = UP; bays = [0, 3.9, 7.8, Z-.4]; pick = lambda: 'fresh' if rnd.random() < new else mat
    for x in X:
        for y in Y: q = rnd.uniform(.92, 1.12); loft(pick(), [[V((x+p.x, y+p.y, z)) for p in ring(0, 0, r*q, 0, 6)] for z, r in ((0, .19), (6, .175), (Z-.2, .155))], [0, .035, 0], t=(.78, 1), top=False)
    sides = dict(F=(X, lambda a, e: (a, Y[0]-e)), B=(X, lambda a, e: (a, Y[-1]+e)), L=(Y, lambda a, e: (X[0]-e, a)), R=(Y, lambda a, e: (X[-1]+e, a)))
    for k, (A, at_) in sides.items():
        if k in skip: continue
        b_ = lambda a, b, z0, z1, e: beam((*at_(a, e), z0), (*at_(b, e), z1), .1, .14, pick())
        for z0, z1 in zip(bays, bays[1:]):
            for i, (a, b) in enumerate(zip(A, A[1:])):
                two = i in (0, len(A)-2) or rnd.random() < .25; a, b = (a, b) if i % 2 == 0 else (b, a); b_(a, b, z0+.25, z1-.1, .16); two and b_(b, a, z0+.25, z1-.1, .26)
            beam((*at_(A[0]-.25, .15), z1), (*at_(A[-1]+.25, .15), z1), .13, .17)
    for y in (Y if run == 'y' else X): beam(*((x0+.02, y, Z-.27), (x1-.02, y, Z-.27)) if run == 'y' else ((y, y0+.02, Z-.27), (y, y1-.02, Z-.27)), .2, .22)
    lo, hi, c, d = (x0, x1, y0, y1) if run == 'y' else (y0, y1, x0, x1); k = lo
    while k < hi-.02: w = min(rnd.uniform(.3, .42), hi-k); w = hi-k if hi-k-w < .15 else w; a, b = c-rnd.uniform(0, .09), d+rnd.uniform(0, .09); m = ((a+b)/2, k+w/2); box(deck, (*(m if run == 'x' else m[::-1]), Z-.16), (w-.02, b-a, .15) if run == 'y' else (b-a, w-.02, .15), t=tone(.74, 1)); k += w
class Planks:
    'a wall of boards on the floor, seen from its outer side'
    board = .24                         # the height of a board
    def __init__(s, o, u, w, h, mat='plank'): s.u, s.w, s.h, s.mat = V(u), w, h, mat; s.P, s.M, s.n = at((*o, UP), u); s.holes = []
    def window(s, x, z=.95, w=.75, h=.8, shut=''): s.holes.append((x, z, w, h)); BUILD.frame(s.P, s.M, x, z, w, h, shut=shut.replace('c', '')); 'c' in shut and boards(s.P, s.M, x, z+.03, w-.1, h-.06, -.03, 'plank', 3)
    def door(s, x, w=1.0, h=2.0): s.holes.append((x, 0, w, h)); BUILD.frame(s.P, s.M, x, 0, w, h, door=True)
    def build(s, rise=0, top=None, high=0):
        if rise: top = lambda z: (0, s.w) if z < s.h else ((z-s.h)*s.w/2/rise, s.w-(z-s.h)*s.w/2/rise); high = rise-.1; beam(s.P(0, s.h, .05), s.P(s.w, s.h, .05), .16, .2)
        BUILD.planks(s.P, s.w, 0, s.h+high, s.holes, top, s.mat, s.board)
def shell(x0, y0, x1, y1, h, mat='plank', back=None):
    for x in (x0, x1):
        for y in (y0, y1): beam((x, y, UP), (x, y, UP+(back if back and y == y1 else h)), .2, .2, 'wood' if mat == 'plank' else 'woodlight')
    return dict(F=Planks((x0, y0), (1, 0, 0), x1-x0, h, mat), R=Planks((x1, y0), (0, 1, 0), y1-y0, h, mat), B=Planks((x1, y1), (-1, 0, 0), x1-x0, h, mat), L=Planks((x0, y1), (0, -1, 0), y1-y0, h, mat))
def finish(S, rise=0, ends='', skip=''): [w.build(rise if k in ends else 0) for k, w in S.items() if k not in skip]
def reeds(x0, y0, x1, y1, h, rise, ry=0, poles=(), **k):
    'the roof, with poles on it against the wind. ry: 1 when the ridge goes from front to back'
    w, d = (y1-y0, x1-x0) if ry else (x1-x0, y1-y0); c = V(((x0+x1)/2, (y0+y1)/2, UP+h)); k = {**dict(over=.55, eave=.6, th=.36, cell=1.4, lump=.1, hem=.1), **REED, **k}; gable(c, w, d, rise, PI/2*ry, cap=False, **k); M = Matrix.Rotation(PI/2*ry, 3, 'Z'); m = rise/(d/2); a = V((w/2+k['over'], 0, rise)); ridge(c+M @ V((-a.x, 0, rise)), c+M @ a, 1, m, k['th'], k['mat'], k['color'], size=min(.56, d*.12), high=.2)
    for q in poles:
        for s in (-1, 1): y = d/2*q; z = rise-m*y+k['th']*math.hypot(1, m)+.1; beam(c+M @ V((-w/2-.8, s*y, z)), c+M @ V((w/2+.8, s*y, z)), .12, .12, 'woodlight')
def rail(*pts, h=.95, step=1.7):
    for a, b in zip(pts, pts[1:]):
        a, b = V((*a, UP)), V((*b, UP)); n = max(1, round((b-a).length/step)); up = V((0, 0, 1))
        for i in range(n+1): p = a.lerp(b, i/n); beam(p, p+up*(h+rnd.uniform(-.03, .06)), .1, .1)
        for z in (h*.5, h-.05): beam(a+up*(z+rnd.uniform(-.04, .04)), b+up*(z+rnd.uniform(-.04, .04)), .07, .09, 'woodlight')
def ladder(x, y, out=(0, -1)):          # from the edge of the floor to the mud. out: the way from the house
    o = V((*out, 0)); u = V((-o.y, o.x, 0)); a, b = V((x, y, 0))+o*3.4, V((x, y, UP+.05))+o*.13; n = 34; top = b+(b-a).normalized()*.85
    for s in (-1, 1): beam(a+u*s*.3, top+u*s*.27, .1, .12, up=u)
    for i in range(1, n): p = a.lerp(b, i/n); beam(p-u*.32, p+u*.32, .07, .07, 'woodlight')
def store(S, x, w, d, hi, lo, door=None, mat='plank', **k):
    'a low room of boards that leans on the wall S'
    P = S.P; O = Planks((0, 0), S.u, w, lo, mat); O.P, O.M, O.n = at(P(x-w/2, 0, d), S.u); O.door(door, .85, 1.6) if door else O.window(w/2, .8, .5, .5); O.build()
    for a, sgn in ((x+w/2, 1), (x-w/2, -1)):
        q = at(P(a, 0, d if sgn > 0 else 0), -S.n*sgn)[0]; deep = lambda z: d if z < lo else d*(hi-z)/(hi-lo); BUILD.planks(q, d, 0, hi-.05, [], lambda z, s=sgn: (d-deep(z), d) if s > 0 else (0, deep(z)), mat); beam(P(a, 0, d), P(a, lo, d), .16, .16)
    m = (hi-lo)/d; slope(P(x-w/2-.35, lo-.4*m, d+.4), P(x+w/2+.35, lo-.4*m, d+.4), P(x+w/2+.35, hi, 0), P(x-w/2-.35, hi, 0), .26, **{**dict(cell=1.3, lump=.05, hem=.07), **REED, **k})
def rack(a, b, h=2.0, n=8, net=False):  # fish or a net on a pole, in the wind
    a, b = V((*a, UP)), V((*b, UP)); up = V((0, 0, 1)); u = (b-a).normalized(); L = (b-a).length; s = u.cross(up)
    for p in (a, b): beam(p, p+up*(h+.15), .12, .12)
    beam(a-u*.2+up*h, b+u*.2+up*h, .09, .09, 'woodlight')
    if net:
        g = lambda i, j: a+u*(.12+(L-.24)*i/n)+up*(h-.05-j*.36-(.2*math.sin(i/n*PI)+.05*math.sin(i*2.1))*j/3)+s*.05*j*math.sin(i*1.3)
        for j in range(4): [beam(g(i, j), g(i+1, j), .025, .025, 'rope', ends=False) for i in range(n)]
        for i in range(n+1): beam(g(i, 0), g(i, 3), .025, .025, 'rope', ends=False)
        return
    for i in range(n):
        c = a+u*(L*(i+.7)/(n+.4))+up*(h-.04)+s*rnd.uniform(-.03, .03); l = rnd.uniform(.55, .85); w = l*.16; q = [c+u*w*.7, c-u*w*.7, c-up*l*.2-u*w*.25, c-up*l*.6-u*w, c-up*l, c-up*l*.6+u*w, c-up*l*.2+u*w*.25]; m = 'fish' if rnd.random() < .7 else 'fishred'; t = tone(.8, 1); face(m, q, t); face(m, q[::-1], t)
def lift(x, y, out, rope=8.5, arm=2.3): # a beam that lifts the catch from the rafts
    o = V((*out, 0)); p = V((x, y, UP)); up = V((0, 0, 1)); e = p+o*arm+up*3.35; beam(p, p+up*3.7, .24, .24); beam(p-o*.8+up*3.3, e+o*.25+up*.05, .2, .22, 'woodlight'); beam(p+up*2.2, p+o*1.1+up*3.25, .13, .13); b = e-up*rope; beam(e, b, .05, .05, 'rope', ends=False)
    loft('woodlight', [ring(b.x, b.y, .42, b.z-1.25, 8), ring(b.x, b.y, .58, b.z-.55, 8)], t=(.75, .95), bottom=True, top=False); face('fish', ring(b.x, b.y, .55, b.z-.68, 8), tone(.8, .9)); loft('wood', [ring(b.x, b.y, .58, b.z-.55, 8), ring(b.x, b.y, .6, b.z-.45, 8)], tri=False, top=False)
    for i in range(4): a = i*PI/2+.4; beam((b.x+.55*math.cos(a), b.y+.55*math.sin(a), b.z-.5), b, .03, .03, 'rope', ends=False)
def leafrow(P, x0, x1, z, e=.1, h=.4):  # the leaves of a leading family, on a board
    q = [P(x, z+k, e) for x, k in ((x0, 0), (x1, 0), (x1, h), (x0, h))]; b = [P(x, z+k, -.02) for x, k in ((x0, 0), (x1, 0), (x1, h), (x0, h))]; face('leavesgreen', q, (1, 1, 1)); [face('plank', (q[(k+1) % 4], q[k], b[k], b[(k+1) % 4]), (.8, .8, .8)) for k in range(4)]
def new_boards(S, x, z, w, n=3):        # boards that the family changed
    for i in range(n): a = rnd.uniform(0, .5); beam(S.P(x-w/2-a, z+i*.25, .03), S.P(x+w/2+rnd.uniform(0, .4), z+i*.25, .03), .07, .235, 'fresh')
def wet_square(v):                      # one room, about 5 x 5 m. A square needs the least wood
    w, d, H = ((4.8, 4.8, 2.3), (4.5, 5.2, 2.25), (5.2, 5.0, 2.3), (5.0, 4.4, 2.85))[v]; x, y0, y1 = w/2, -d/2+.7, d/2+.7; X, Y0, Y1 = x+.55, y0-(2.0, 2.2, 1.9, 2.3)[v], y1+.4; platform(-X, Y0, X+(1.5 if v == 2 else 0), Y1); S = shell(-x, y0, x, y1, H, back=1.95 if v == 3 else None); F = S['F']
    F.door((1.6, 1.3, 3.3, 3.6)[v]); F.window((3.6, 3.3, 1.5, 1.6)[v], shut=('r', 'lr', 'l', 'lr')[v]) if v != 1 else F.window(3.25, w=.65, shut='r')
    if v != 3: S['LRB'[v]].window(d/2+.3, shut=('c', 'l', 'lr')[v], w=.65, h=.65)
    if v == 1: finish(S, 1.75, 'FB'); reeds(-x, y0, x, y1, H, 1.75, 1, poles=(.55,))
    elif v == 3:                        # a roof with one slope: its low side is toward the wind
        lo = 1.95; n = lambda z: d if z < lo else d*(H-z)/(H-lo); S['B'].h = lo; F.build(); S['B'].build(); S['R'].window(1.4, .9, .6, .6); S['R'].build(top=lambda z: (0, n(z))); S['L'].build(top=lambda z: (d-n(z), d)); m = (H-lo)/d; e, f = .6, .75
        slope((x+.5, y1+e, UP+lo-e*m), (-x-.5, y1+e, UP+lo-e*m), (-x-.5, y0-f, UP+H+f*m), (x+.5, y0-f, UP+H+f*m), .32, cell=1.35, **REED); beam((-x-.5, y0-f-.02, UP+H+f*m+.16), (x+.5, y0-f-.02, UP+H+f*m+.16), .14, .36, 'woodlight'); [beam((-x-.75, y, UP+H-(y-y0)*m+.42), (x+.75, y, UP+H-(y-y0)*m+.42), .12, .12, 'woodlight') for y in (y0+.5, y0+d*.5, y1-.4)]
        for a in (-x+.3, 0, x-.3): beam((a, y0-f+.1, UP+H+(f-.1)*m-.1), (a, y1+e-.1, UP+lo-(e-.1)*m-.1), .13, .16)
    else: finish(S); hip(0, .7, w, d, UP+H, (1.75, 1.5)[v//2], .75, cut=.6, **REED)
    if v == 0: ladder(1.2, Y0); rail((-X+.1, y0), (-X+.1, Y0+.1), (.6, Y0+.1))
    if v == 1: ladder(-1.4, Y0); rack((-.3, Y0+.15), (X-.2, Y0+.15), 1.5, 8, net=True)
    if v == 2: ladder(X+1.5, .4, (1, 0)); rail((-X+.1, y0), (-X+.1, Y0+.1), (X+1.4, Y0+.1), (X+1.4, -.3))
    if v == 3: ladder(-1.6, Y0); rail((-.9, Y0+.1), (X-.1, Y0+.1), (X-.1, y0)); new_boards(S['L'], 2.4, .4, 1.6, 4)
def wet_normal(v):                      # one family. The first model is the house that the picture shows
    if v == 0: return BUILD.water()
    if v == 1:                          # long, with a low store at its end
        x0, x1, y0, y1, H, r = -3.9, 2.9, -1.4, 2.8, 2.35, 1.7; platform(-4.5, -3.3, 5.4, 3.3, run='y'); S = shell(x0, y0, x1, y1, H); S['F'].door(4.6); S['F'].window(1.2, shut='lr'); S['F'].window(2.9, shut='l'); S['B'].window(2.0, shut='r'); S['B'].window(5.0, shut='lr'); S['L'].window(2.1, w=.65, h=.65, shut='c'); finish(S, r, 'LR')
        reeds(x0, y0, x1, y1, H, r, poles=(.5,)); store(S['R'], 2.1, 3.0, 1.9, 2.15, 1.6, door=1.0); ladder(-2.2, -3.3); rail((-4.4, y0), (-4.4, -3.2), (-2.8, -3.2)); rail((-1.6, -3.2), (5.3, -3.2), (5.3, .2))
    if v == 2:                          # the gable is on the front
        x0, x1, y0, y1, H, r = -2.3, 2.3, -2.4, 4.6, 2.4, 1.8; platform(-2.9, -4.9, 4.1, 5.0, run='x'); S = shell(x0, y0, x1, y1, H); S['F'].door(2.9); S['F'].window(1.15, w=.65, shut='l'); S['R'].window(1.8, shut='lr'); S['R'].window(5.0, shut='r'); S['L'].window(2.2, shut='lr'); S['L'].window(4.9, shut='c'); S['B'].window(2.3, w=.65, h=.65); new_boards(S['L'], 3.5, .2, 1.4); finish(S, r, 'FB')
        reeds(x0, y0, x1, y1, H, r, 1); porch(S['F'], 2.3, 4.2, 1.7, 2.38, .35, **REED); ladder(4.1, -1.4, (1, 0)); rail((-2.8, y0), (-2.8, -4.8), (4.0, -4.8), (4.0, -2.0)); rail((4.0, -.8), (4.0, 4.9))
    if v == 3:                          # the widest, with a new part in its roof and a net to dry
        x0, x1, y0, y1, H, r = -4.0, 4.0, -1.1, 3.5, 2.4, 1.75; platform(-4.6, -3.9, 4.6, 3.9, run='y', new=.3); S = shell(x0, y0, x1, y1, H); S['F'].door(2.2); S['F'].window(4.6, shut='lr'); S['F'].window(6.6, shut='r'); S['B'].door(6.3); S['B'].window(2.3, shut='lr'); S['B'].window(4.2, shut='l'); S['R'].window(2.3, w=.65, h=.65, shut='r'); finish(S, r, 'LR')
        reeds(x0, y0, x1, y1, H, r, poles=(.82,)); c = (y0+y1)/2; slope(*[(a, c-k, UP+H+r*(1-k/2.3)) for a, k in ((.6, 2.94), (3.1, 2.94), (3.1, .55), (.6, .55))], .47, cell=1.4, lump=.02, hem=.05, **YOUNG); ladder(-3.4, -3.9); rail((-2.7, -3.8), (-.3, -3.8)); rack((.3, -3.75), (4.3, -3.75), 1.6, 11, net=True)
def wet_wing(v):                        # the worm eats the stilts, so no part is as old as the other
    O, N = ('plank', REED), ('fresh', YOUNG); a, b = (N, O) if v == 3 else (O, N); H, m = 2.4, (.8, .78, .82, .76)[v]; kw = dict(th=.36, cell=1.4, lump=.1, hem=.1)
    pa = dict(mat='fresh' if v == 3 else 'bark', deck=a[0], new=.16); pb = dict(mat='fresh' if b is N else 'bark', deck=b[0], new=.9 if b is N else 0)
    if v == 2:                          # the old house has its gable on the front, the new wing goes to the side
        x0, x1, y0, y1, xe, c, w = -4.6, -.2, -2.6, 4.4, 4.2, 1.9, 4.0; platform(-5.2, -4.8, .4, 4.8, run='x', skip='', **pa); platform(.4, -1.9, 4.8, 4.3, run='x', skip='L', **pb); S = shell(x0, y0, x1, y1, H, a[0]); T = shell(x1, c-w/2, xe, c+w/2, H, b[0])
        S['F'].door(1.4); S['F'].window(3.1, w=.65, shut='r'); S['L'].window(2.0, shut='lr'); S['L'].window(5.0, shut='l'); S['B'].window(2.2, w=.65, shut='c'); S['R'].window(1.3, w=.65, shut='c'); T['F'].door(1.5); T['F'].window(3.3, shut='l'); T['B'].window(2.0, shut='lr'); T['R'].window(2.0, w=.65, h=.65, shut='r')
        r = m*2.2; finish(S, r, 'FB'); finish(T, m*w/2, 'R', 'L'); reeds(x0, y0, x1, y1, H, r, 1, **a[1]); wing_roof(x1, xe, c, w, UP+H, m, ((x0+x1)/2, 2.2), 1, .55, .6, high=.2, **kw, **b[1]); ladder(-3.9, -4.8); rail((-3.2, -4.7), (.3, -4.7), (.3, -1.9)); rail((.5, -1.8), (4.7, -1.8), (4.7, -.2)); return
    x0, x1, y0, y1, c, w, l, s = ((-4.0, 3.4, 0, 4.4, 1.5, 3.4, 4.0, -1), (-3.6, 3.6, -2.6, 1.8, 1.3, 3.6, 4.2, 1), 0, (-3.4, 3.0, .2, 4.6, -.9, 4.2, 4.4, -1))[v]; e = y0-l if s < 0 else y1+l; r = m*(y1-y0)/2; S = shell(x0, y0, x1, y1, H, a[0]); T = shell(c-w/2, min(e, y0 if s < 0 else y1), c+w/2, max(e, y0 if s < 0 else y1), H, b[0])
    if s < 0: platform(x0-.6, y0-.5, x1+.6, y1+.5, skip='', **pa); platform(c-w/2-(1.9 if v == 0 else .5), e-1.5, c+w/2+(.5 if v == 0 else 2.2), y0-.5, skip='B', **pb)
    else: platform(x0-.6, y0-2.1, x1+.6, y1+.5, **pa); platform(c-w/2-.5, y1+.5, c+w/2+.5, e+.5, skip='F', **pb)
    if v == 0: S['F'].door(2.2); S['F'].window(.85, w=.6, shut=''); S['B'].window(2.0, shut='lr'); S['B'].window(5.2, shut='r'); S['L'].window(2.2, w=.65, shut='c'); S['R'].window(3.0, w=.65, shut='r'); T['F'].door(2.3, .95); T['F'].window(.95, w=.6, shut='l'); T['R'].window(2.0, shut='lr'); T['L'].window(1.6, shut='r')
    if v == 1: S['F'].door(3.0); S['F'].window(1.2, shut='lr'); S['F'].window(5.5, shut='lr'); S['L'].window(2.2, w=.65, shut='r'); S['R'].window(2.2, w=.65, shut='c'); S['B'].window(5.9, shut='l'); T['R'].window(2.3, shut='lr'); T['L'].door(2.6, .9); T['B'].window(1.8, w=.65, shut='lr')
    if v == 3: S['F'].window(5.5, w=.7, shut='r'); S['B'].window(1.6, shut='lr'); S['B'].window(4.6, shut='lr'); S['L'].window(2.2, w=.65, shut='l'); S['R'].window(2.2, w=.65, shut='r'); T['R'].door(2.9); T['R'].window(1.3, w=.65, shut='l'); T['F'].window(1.3, shut='lr'); T['F'].window(3.0, w=.65, shut='c'); T['L'].window(1.9, shut='lr'); new_boards(T['L'], 3.2, .3, .9)
    finish(S, r, 'LR'); finish(T, m*w/2, 'F' if s < 0 else 'B', 'B' if s < 0 else 'F'); reeds(x0, y0, x1, y1, H, r, poles=(.5,) if v == 1 else (), **a[1]); wing_roof(0, e, -c, w, UP+H, m, ((y0+y1)/2, (y1-y0)/2), s, .55, .6, turn=True, high=.2, **kw, **b[1])
    if v == 0: ladder(c-w/2-1.2, e-1.5); X = c-w/2-1.8; rail((c-w/2-.5, e-1.4), (c+w/2+.4, e-1.4)); rail((X, e-.9), (X, y0-.6), (x0-.5, y0-.4), (x0-.5, y1))
    if v == 1: ladder(2.6, y0-2.1); rail((x0-.5, y0), (x0-.5, y0-2), (1.9, y0-2)); rail((3.3, y0-2), (x1+.5, y0-2), (x1+.5, y0)); porch(S['F'], 3.0, 2.2, 1.3, 2.45, .35, **REED)
    if v == 3: X = c+w/2+2.1; ladder(X+.1, e+.6, (1, 0)); rail((c-w/2, e-1.4), (X, e-1.4), (X, e)); rail((X, e+1.2), (X, y0-.6))
def wet_work(v):                        # a long floor to load the rafts at high tide and to dry the fish
    X, Y0, Y1 = ((4.5, -9, 7.5), (4.7, -8, 7.5), (4.5, -8.6, 7.5), (6.6, -5.2, 5.6))[v]; platform(-X, Y0, X, Y1, run='x' if v != 3 else 'y'); H = 2.4
    x0, x1, y0, y1, r = ((-3.2, 2.8, 2.0, 7.0, 1.9), (-3.9, .6, 0, 7.0, 1.75), (-3.4, 3.4, 2.6, 7.0, 1.7), (-6.0, .2, .6, 5.1, 1.8))[v]; S = shell(x0, y0, x1, y1, H); F = S['F']; g = v == 1
    F.door((3.9, 2.9, 2.2, 4.3)[v], 1.15 if v != 1 else 1.0); F.window((1.4, 1.2, 4.9, 1.6)[v], shut=('lr', 'l', 'lr', 'lr')[v], w=.75 if v != 1 else .65); S['B'].window((2.0, 2.2, 3.4, 4.5)[v], shut='lr'); S['L'].window((2.5, 3.5, 2.2, 2.2)[v], w=.7, shut='r'); S['R'].window((2.5, 2.0, 2.2, 2.6)[v], w=.7, shut='c' if v != 3 else 'l'); finish(S, r, 'FB' if g else 'LR'); reeds(x0, y0, x1, y1, H, r, int(g), poles=((.5,), (), (.35, .8), ())[v])
    if v == 0: [rack((-4.0, y), (.4, y), 2.05, 9) for y in (-1.2, -3.2, -5.2)]; lift(3.4, -7.6, (0, -1), arm=2.9); ladder(-2.6, Y0); rail((-1.9, Y0+.1), (1.9, Y0+.1)); rail((4.4, -6.6), (4.4, 1.5))
    if v == 1: [rack((x, -6.6), (x, -1.4), 2.05, 11) for x in (-3.4, -1.3)]; lift(3.9, 2.4, (1, 0), arm=2.7); ladder(1.6, Y0); rack((-4.2, Y0+.2), (.4, Y0+.2), 1.5, 12, net=True); rail((4.6, -7.9), (4.6, .9)); rail((4.6, 3.6), (4.6, 7.4))
    if v == 2:                          # a roof of reeds without walls keeps the sun off the work
        for a in (-3.9, 0, 3.9):
            for y, z in ((-3.4, 2.2), (.6, 2.2)): beam((a, y, UP), (a, y, UP+z), .18, .18)
        for y in (-3.4, .6): beam((-4.2, y, UP+2.2), (4.2, y, UP+2.2), .18, .2, 'woodlight')
        reeds(-3.9, -3.4, 3.9, .6, 2.3, 1.15, over=.4, eave=.5, th=.26, trim=None); [beam((a, -3.4, UP+2.25), (a, -1.4, UP+3.4), .14, .16) for a in (-3.9, 0, 3.9)]; [beam((a, .6, UP+2.25), (a, -1.4, UP+3.4), .14, .16) for a in (-3.9, 0, 3.9)]
        for a in (-1, 1): [beam((a*1.3, -1.4+b*.35, UP), (a*1.3, -1.4+b*.35, UP+.82), .12) for b in (-1, 1)]
        for b in (-1, 0, 1): box('woodlight', (0, -1.4+b*.32, UP+.82), (3.2, .31, .08), t=tone(.84, 1))
        rack((-3.9, -5.6), (.6, -5.6), 2.05, 9); rack((-3.9, -7.2), (.6, -7.2), 2.05, 9, net=True); lift(3.5, -7.2, (0, -1), arm=2.9); ladder(4.5, -4.6, (1, 0)); rail((-4.4, Y0+.1), (2.2, Y0+.1))
    if v == 3: [rack((x, -4.4), (x, -.4), 2.05, 8) for x in (-5.6, -3.7)]; [rack((a, 4.6), (a, 1.4), 2.05, 6) for a in (2.4, 4.3)]; lift(5.4, -4.0, (0, -1), arm=2.8); ladder(0, Y0); rail((-6.5, Y0+.1), (-.7, Y0+.1)); rail((.7, Y0+.1), (3.9, Y0+.1)); rail((6.5, -2.8), (6.5, 5.5), (.9, 5.5))
def wet_rich(v):                        # the daughters stay, so the house grows wide. The stilts carry no second floor
    H, m = 2.6, .76; Planks.board = .34; kw = dict(th=.38, cell=1.65, lump=.1, hem=.1); mx, y0, y1 = ((6.1, 0, 5.8), (6.4, .6, 6.2), (6.3, -2.8, 3.0), (6.2, .4, 6.0))[v]; d = y1-y0; r = m*d/2; s = 1 if v == 2 else -1
    wings = ([(-.4, 5.2, 4.8)], [(-4.2, 4.0, 4.6), (4.1, 4.2, 3.4)], [(1.4, 5.0, 4.2)], [(-3.6, 4.8, 3.6)])[v]; X = mx+.8; Y0, Y1 = ((-7.0, 6.4), (-5.8, 6.8), (-5.2, 7.8), (-6.4, 6.6))[v]
    platform(-X, Y0, X, Y1, run='y', new=.2, most=4.7 if v in (1, 3) else 3.8); S = shell(-mx, y0, mx, y1, H); o = y0 if s < 0 else y1; wn = dict(w=.85, h=.9)
    fr = ((2.0, 9.6, 11.2), (5.5, 7.6), (1.5, 3.6, 8.6, 10.8), (6.2, 10.6))[v]; [S['F'].window(x, shut='lr' if i % 2 == 0 else 'l', **wn) for i, x in enumerate(fr)]
    if v == 2: S['F'].door(6.2, 1.4, 2.1)
    if v == 3: S['F'].door(8.4, 1.3, 2.1)
    if v == 1: S['F'].door(6.55, 1.2, 2.1)
    for x in ((2.2, 6.0, 9.8), (1.8, 5.2, 10.6), (1.6, 10.9), (3.0, 9.0))[v]: S['B'].window(x, shut='lr' if x < 9.7 else 'r', **wn)
    S['B'].door(((4.1, 7.6, 9.0, 6.1)[v]), 1.0, 2.05); S['L'].window(d/2, shut='lr', **wn); S['R'].window(d/2, shut='l' if v != 1 else 'c', **wn); finish(S, r, 'LR'); rows = [S[k] for k in 'FBLR']
    for i, (c, w, l) in enumerate(wings):
        e = o+s*l; T = shell(c-w/2, min(o, e), c+w/2, max(o, e), H); f = T['F' if s < 0 else 'B']
        if v in (0,): f.door(w/2, 1.4, 2.1); f.window(1.0, w=.75, h=.9, shut='l'); f.window(w-1.0, w=.75, h=.9, shut='r')
        else: f.window(w*.3, w=.75, h=.9, shut='l'); f.window(w*.7, w=.75, h=.9, shut='r')
        for k in 'LR': T[k].window(l/2, shut='lr', **wn)
        finish(T, m*w/2, 'F' if s < 0 else 'B', 'B' if s < 0 else 'F'); wing_roof(0, e, -c, w, UP+H, m, ((y0+y1)/2, d/2), s, .55, .6, turn=True, high=.2, **kw, **REED); rows += [T[k] for k in 'LR']+[f]
    reeds(-mx, y0, mx, y1, H, r, poles=(.45,) if v in (1, 2) else (), **kw)
    for w in rows: leafrow(w.P, -.05, w.w+.05, H-.42)
    for o_, u, w in (((-X, Y0), (1, 0, 0), 2*X), ((X, Y0), (0, 1, 0), Y1-Y0), ((X, Y1), (-1, 0, 0), 2*X), ((-X, Y1), (0, -1, 0), Y1-Y0)): leafrow(at((*o_, UP), u)[0], -.12, w+.12, -.34, .13, .34)
    if v == 3:                          # the house of a daughter on the same floor
        a, b, c, e = 2.3, 6.2, -5.6, -2.0; Q = shell(a, c, b, e, 2.2, 'fresh'); Q['L'].door(1.7, .95); Q['F'].window(2.0, w=.7, shut='lr'); Q['R'].window(1.8, w=.65, shut='c'); finish(Q); hip((a+b)/2, (c+e)/2, b-a, e-c, UP+2.2, 1.35, .6, cut=.5, **YOUNG)
    lx = (4.6, 0, -4.4, -.2)[v]; ladder(lx, Y0-.1); p = .1; rail((lx-.7, Y0+p), (-X+p, Y0+p), (-X+p, Y1-p), step=2.4); rail((lx+.7, Y0+p), (X-p, Y0+p), (X-p, Y1-p), step=2.4)
    if v == 2: porch(S['F'], 6.2, 3.6, 1.7, 2.66, .4, **REED)
    Planks.board = .24
# ---------- the files
LANDS = {'tranelle-dry': (['raw', 'tan', 'brick', 'clay', 'block', 'thatch', 'leaves', 'door', 'bark', 'leaf', 'rubble', *BASIC], [('square', dry_raw, (1,)), ('normal', dry_normal, ()), ('barn', dry_barn, (1, 3)), ('workshop', dry_workshop, (3,)), ('rich', dry_rich, (3,))]),
    'tranelle-water': (['plank', 'fresh', 'bark', 'moss', 'thatch', 'leavesgreen', 'rope', 'fish', 'fishred', *BASIC], [('square', wet_square, (2,)), ('normal', wet_normal, (3,)), ('new-wing', wet_wing, (3,)), ('work-floor', wet_work, (2,)), ('leading-family', wet_rich, (0,))])}
if __name__ == '__main__':
    import build as BUILD
    for land in sys.argv[2:] or LANDS:
        paints, plans = LANDS[land]; img = start(land, paints); NOW[0] = None
        for plan, make, mirrored in plans:
            for v in range(4):
                name = plan+'-'+'abcd'[v]; rnd.seed(land+name); part(name); make(v); v in mirrored and mirror(name); print(name, sum(len(f[0])-2 for f in PARTS[name]), 'triangles')
        PARTS.pop('', None); os.makedirs(sys.argv[1], exist_ok=True); save(os.path.abspath(os.path.join(sys.argv[1], land+'.glb')), img)
