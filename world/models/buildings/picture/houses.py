# The common house plans of each land in the new style, four models of each plan. python3 houses.py <out folder> [land ...]
# Write the files into the folder houses. One file for each land. Each house is a part of it, and all of them use one image
# The parts and the paint are in kit.py. Meters, z up, front toward -y.
import functools, sys, os; sys.path.insert(0, os.environ.get('KIT', os.path.dirname(os.path.abspath(__file__))))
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
MAKE['rim'] = lambda: stones('rim', ('#8f7568', '#7f675b', '#9d8475', '#87706a', '#a08b7c', '#756158'), 9, .29, (.34, .46, .6, .78), .66, 1.16, .35, .08, .03, .37, .3)
MAKE['rimcut'] = lambda: stones('rimcut', ('#a88f80', '#9c8375', '#b39b8b', '#a38a7e'), 6, .46, (.7, .9, 1.15), .76, 1.12, .25, .04, worn=.35); MAKE['rimblock'] = lambda: rock('#a89284'); MAKE['sack'] = lambda: plain('#a58d62', .07)
MAKE['leavesfield'] = lambda: leaf_band('#4f5a2c', '#a9bf6c', '#879f4c', '#7c8748', '#98a45c')
def tiles(colors=('#b5603a', '#a65433', '#c26c43', '#ad5a38', '#9a4c30'), course=.36, rows=5, wide=.25):
    'rows of round clay tiles. The lower end of a tile lies on the row below it'
    h = round(rows*course*DEN); im = np.zeros((h, W, 3)); C = [hexc(c) for c in colors]; n = round(20/wide)
    for r in range(rows):
        y0, y1 = round(r*course*DEN), round((r+1)*course*DEN)
        for i in range(n):
            x0, x1 = round(i*W/n), round((i+1)*W/n); q = (np.arange(x1-x0)+.5)/(x1-x0); k = np.sin(q*math.pi)**.7*.5+.62; k[q < .12] *= .7; a = np.ones((y1-y0, x1-x0, 1))*rnd.choice(C)*rnd.uniform(.9, 1.06)*k[None, :, None]; j = rnd.randint(0, 2); a[:2+j] *= .58; a[2+j:5+j] *= 1.16; im[y0:y1, x0:x1] = a
    return np.clip(im*(1+.04*noise(h, W, 1, 2)+.05*noise(h, W, 9, 12))[..., None], 0, 1), True
MAKE['tile'] = tiles; MAKE['ridge'] = lambda: plain('#a9573a', .07, 1.15); MAKE['plaster'] = lambda: clay('#dfcfae', 2.4); MAKE['glass'] = lambda: plain('#56777c', .05, 1.1); MAKE['leavesfire'] = lambda: leaf_band('#7d3a1e', '#eab06a', '#cf8540', '#9c5a30', '#b8764a')
def grass(colors=('#8f7f63', '#a39070', '#7f7860', '#b9a582', '#948468'), high=3.0):
    'grass that grows on a roof: thin blades that hang down the slope, with dry places'
    h = round(high*DEN); C = [hexc(c) for c in colors]; k = np.clip(noise(h, W, 24, 40)*.5+.5, 0, 1)[..., None]; im = (C[2]*(1-k)+C[1]*k)*.72
    for _ in range(W*h//26):
        x, y = rnd.randrange(W), rnd.randrange(h); n = rnd.randint(7, 20); a = rnd.uniform(-.35, .35); c = C[rnd.choice((0, 1, 3, 4) if k[y, x, 0] > .5 else (0, 2, 2, 4))]*rnd.uniform(.78, 1.16)
        for i in range(n): im[(y-i) % h, int(x+a*i) % W] = c*(1.12-.34*i/n)
    return np.clip(im*(1+.05*noise(h, W, 9, 12))[..., None], 0, 1), True
def sods(colors=('#917d60', '#a5906e', '#827559', '#baa37e', '#8a7150', '#776c54'), row=1.0, rows=4):
    'pieces of cut grass in rows. The blades of a piece hang over the row below it, and each piece dried in its own way'
    C = [hexc(c) for c in colors]; C = [c*.6+sum(C)/len(C)*.4 for c in C]; n = round(row*DEN); h = n*rows; im = np.zeros((h, W, 3))
    for r in range(rows):
        x = 0; base = np.zeros((n, W, 3))
        while x < W:
            w = min(rnd.randint(round(.45*DEN), round(.95*DEN)), W-x); w = W-x if W-x-w < .4*DEN else w; c = rnd.choice(C)*rnd.uniform(.9, 1.07); q = C[rnd.randrange(len(C))]; base[:, x:x+w] = c*.66
            for _ in range(w*n//13):
                i, j = rnd.randint(x-9, x+w+8), rnd.randint(4, n+6); l = rnd.randint(9, 24); a = rnd.uniform(-.3, .3)+(i-x-w/2)/w*.5; k = (c if rnd.random() < .72 else q)*rnd.uniform(.74, 1.24)*(1.06-.2*j/n)
                for t in range(l):
                    if 0 <= j-t < n: base[j-t, int(i+a*t) % W] = k*(.82+.36*t/l)
            for j in range(n):          # the dark line between two pieces
                i = int(x+2.5*math.sin(j*.13+x)+rnd.uniform(-1, 1)); base[j, [i % W, (i+1) % W]] *= .74
            x += w
        y = np.arange(n)[:, None, None]/n; base *= 1-.42*np.clip((y-.8)/.2, 0, 1); base[:5] *= 1.14; im[r*n:(r+1)*n] = base
    return np.clip(im*(1+.05*noise(h, W, 9, 12))[..., None], 0, 1), True
MAKE['sods'] = sods; MAKE['turf'] = grass; MAKE['log'] = lambda: wood('#6b5643', '#86725a'); MAKE['logpale'] = lambda: wood('#b28f62', '#a37f54'); MAKE['hide'] = lambda: clay('#a5825c', 1.6); MAKE['field'] = lambda: rock('#8b8478')
def reed_mat(c='#cdb78c', high=.96, wide=3):        # a mat of reeds that lie beside each other, with the lines of the string that holds them
    im = np.ones((round(high*DEN/wide)*wide, W, 3))*hexc(c); h = len(im)
    for y in range(0, h, wide): im[y:y+wide] *= (rnd.uniform(.84, 1.1)*(1+.07*noise(wide, W, .5, 60)))[..., None]; im[y] *= .84; im[y+1:y+2] *= 1.07; x = rnd.randrange(W); im[y:y+wide, x:x+2] *= .7
    for k in range(round(W/DEN/.48)): x = round(k*W/round(W/DEN/.48)); im[:, x:x+2] *= np.where(np.arange(h)//wide % 2, .66, .84)[:, None, None]; im[:, x+2:x+3] *= 1.12
    return im, True
def shag(colors=('#e3d1a4', '#d6c291', '#ecdfba', '#cab687', '#dccb9f', '#cfc59c', '#b9a679'), high=2.0):   # loose reeds of different length, each a little crooked
    h = round(high*DEN); im = np.ones((h, W, 3))*hexc('#ab996f')*(1+.1*noise(h, W, 30, 3))[..., None]; colors = [hexc(c) for c in colors]
    for _ in range(round(h*W/260)):
        l = rnd.randint(30, 150); x, y, w = rnd.randrange(W), rnd.randrange(h), rnd.choice((2, 3, 3, 4)); q = np.arange(l); k = q/l; X = (x+q) % W; off = np.round(y+rnd.uniform(-7, 7)*k+rnd.uniform(-4, 4)*k*(1-k)*4).astype(int); c = rnd.choice(colors)*rnd.uniform(.88, 1.08); g = (.86+.18*k)[:, None]
        for i in range(w+1): im[(off+i) % h, X] = c*g*(.62 if i == 0 else 1.06 if i == w else 1)
    return im, True
def weave(c='#96404a', line='#c79a6c', dark='#7c323c'):    # the red cloth of Mirova, with thin stripes
    im = np.ones((round(.9*DEN), W, 3))*hexc(c); [im.__setitem__(slice(round(a*DEN), round(b*DEN)), hexc(q)) for a, b, q in ((.1, .24, dark), (.14, .16, line), (.18, .2, line), (.62, .7, dark))]
    h = len(im); return im*(1+.05*noise(h, W, 2, 5)+.04*noise(h, W, 9, 26)+.02*noise(h, W, .8, 1))[..., None], True
MAKE['pale'] = lambda: stones('pale', ('#e3d7bd', '#dacdb0', '#ebe1cd', '#d3c3a3', '#e0d2b6', '#e2d9c6'), 8, .36, (.42, .58, .8, 1.05), .6, 1.13, .35, .07, .03, .31, .75); MAKE['cutpale'] = lambda: rock('#e4d9c1'); MAKE['lime'] = lambda: clay('#e3d6ba', 2.0); MAKE['salted'] = lambda: plain('#efe9dd', .03, 1.03)      # the stone, the roofs and the salt of Mirova
MAKE['mat'] = lambda: stones('mat', ('#b5a274', '#a89568', '#c2b085', '#9d8c62'), 10, .09, (.16, .2, .24), .74, 1.16, .2, .07, .03, .1); MAKE['drift'] = lambda: wood('#a3927a', '#b9ab92'); MAKE['reeds'] = reed_mat; MAKE['shag'] = shag
MAKE['red'] = weave
MAKE['soil'] = lambda: even('#5f5144', 1.2, .05); MAKE['linen'] = lambda: even('#e6dcc2', .6, .018); MAKE['pool'] = lambda: plain('#5d7c80', .05, 1)
MAKE['king'] = lambda: stones('king', ('#c9b89c', '#bbaa8f', '#d3c2a5', '#c2b297', '#ad9d84'), 4, .62, (.9, 1.2, 1.5, 1.9), .76, 1.1, .25, .05, worn=.4)     # the halls of the kingdom
MAKE['fresh'] = lambda: wood('#a5855a'); MAKE['fish'] = lambda: plain('#b3ada0', .06); MAKE['fishred'] = lambda: plain('#b9806a', .06)
MAKE['clay'] = lambda: plain('#a97f54')
MAKE['raw'] = lambda: stones('raw', ('#a98a64', '#a0815b', '#b3946d', '#a78760', '#997a55'), 10, .3, (.5, .62, .75), .84, 1.07, .3, .04)
def body(x0, y0, x1, y1, h, mat, lump=0, z=0, **k):
    'four walls: F front, R right, B back, L left'
    S = dict(F=Side((x0, y0, z), (1, 0, 0), x1-x0, h, mat, lump=lump, **k), R=Side((x1, y0, z), (0, 1, 0), y1-y0, h, mat, lump=lump, **k), B=Side((x1, y1, z), (-1, 0, 0), x1-x0, h, mat, lump=lump, **k), L=Side((x0, y1, z), (0, -1, 0), y1-y0, h, mat, lump=lump, **k))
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
def lean(S, x, w, d, hi, lo, stone, door=None, win=None, roof={}, **k):
    'a low room that leans on the wall S'
    P = S.P; O = Side(P(x-w/2, 0, d), S.u, w, lo, stone, proud=3)
    if door is not None: O.door(door, .95, 1.8, step=None, **k)
    if win is not None: O.window(win, .9, .5, .55, shut='c', **k)
    O.build(); L, R_ = x-w/2, x+w/2
    face(stone, [P(R_, 0, d), P(R_, 0, 0), P(R_, hi, 0), P(R_, lo, d)], tone(.92, 1, .01), P(R_, 0, d), -S.n, 2); face(stone, [P(L, 0, 0), P(L, 0, d), P(L, lo, d), P(L, hi, 0)], tone(.92, 1, .01), P(L, 0, 0), S.n, 5)
    m = (hi-lo)/d; slope(P(L-.35, lo-.4*m, d+.4), P(R_+.35, lo-.4*m, d+.4), P(R_+.35, hi, 0), P(L-.35, hi, 0), .28, cell=1.4, lump=.06, hem=.07, **roof)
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
def leafrow(P, x0, x1, z, e=.1, h=.4, mat='leavesgreen', edge='plank'):  # the leaves of a leading family, on a board
    q = [P(x, z+k, e) for x, k in ((x0, 0), (x1, 0), (x1, h), (x0, h))]; b = [P(x, z+k, -.02) for x, k in ((x0, 0), (x1, 0), (x1, h), (x0, h))]; face(mat, q, (1, 1, 1)); [face(edge, (q[(k+1) % 4], q[k], b[k], b[(k+1) % 4]), (.8, .8, .8)) for k in range(4)]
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
# ---------- Tranelle, the upper towns on the coast. Stone of the crater rim, a roof of rushes, and houses wall to wall
LOW = 2.4                               # one low floor
RUSH = dict(mat='olive', color=STRAW); CUT = dict(mat='rim', cap='rimblock'); WOOD = dict(mat='wood', frame='wood')
def rim(x0, y0, x1, y1, h, mat='rim', **k): return body(x0, y0, x1, y1, h, mat, **{**(dict(lump=.045, cells=1.5, proud=12) if mat == 'rim' else dict(proud=9)), **k})
def rushes(x0, y0, x1, y1, h, rise, ry=0, over=.45, eave=.4, crest='', mat='rim', walls='ab', roof=RUSH, **k):
    """the roof and the triangles of wall below it. ry: 1 when the ridge goes from front to back. a: the left or front end, b: the other end
    crest: the ends where the wall goes up above the straw, so that the wind cannot lift it"""
    w, d = (y1-y0, x1-x0) if ry else (x1-x0, y1-y0); M = Matrix.Rotation(PI/2*ry, 3, 'Z'); c = V(((x0+x1)/2, (y0+y1)/2, h)); P = lambda x, y, z: c+M @ V((x, y, z)); m = rise/(d/2); k = {**dict(th=.36, cell=1.4, lump=.1, hem=.08), **roof, **k}; ov = dict(zip('ab', over if isinstance(over, tuple) else (over, over))); e = {q: -.22 if q in crest else ov[q] for q in 'ab'}; a, b = -w/2-e['a'], w/2+e['b']; run = d/2+eave
    for s in (-1, 1): q = [P(x, s*y, z) for x, y, z in ((a, run, rise-run*m), (b, run, rise-run*m), (b, 0, rise), (a, 0, rise))]; slope(*(q if s < 0 else [q[1], q[0], q[3], q[2]]), **k)
    ridge(P(a+.1*('a' in crest), 0, rise), P(b-.1*('b' in crest), 0, rise), 1, m, k['th'], k['mat'], k['color'], size=min(.56, d*.12), high=.22)
    for q, s in (('a', -1), ('b', 1)):
        if q in walls: gable_wall(P(s*w/2, -s*d/2, 0), M @ V((0, s, 0)), d, rise, mat)
        x = s*(w/2-.19) if q in crest else s*(w/2+ov[q]-.16)
        for t in (-1, 1):
            if q in crest: up = M @ V((0, t*rise, d/2)).normalized(); stone_beam('rimblock', P(x, t*(d/2+.16), .2-.16*m), P(x, t*.02, rise+.2), .44, .6, up, .8, .03)
            elif q in walls: beam(P(x, t*(run-.14), rise-(run-.14)*m-.07), P(x, 0, rise-.07), .2, .24, 'wood', up=M @ V((0, t*rise, d/2)))
        if q in crest: box('rimblock', P(x, 0, rise-.02), (.54, .62, .78), M)
def corners(h, *pts, mat='rimblock', z=0):
    'large stones at the corners of a house. Each point: x, y and the way to the house in x and in y'
    for x, y, a, b in pts:
        k = z; i = rnd.randint(0, 1)
        while k < h-.15: q = min(rnd.uniform(.3, .42), h-k); w, d = (.62, .36) if i % 2 else (.36, .62); box(mat, (x+a*(w/2-.07), y+b*(d/2-.07), k), (w, d, q-.02), t=tone(.84, 1, .01), skip=('bottom',)); k += q; i += 1
def sack(x, y, z=0): q = rnd.uniform(.85, 1.1); loft('sack', [ring(x, y, .24*q, z, 7), ring(x, y, .34*q, z+.22*q, 7, rnd.random()), ring(x, y, .27*q, z+.52*q, 7, rnd.random()), ring(x, y, .07, z+.66*q, 7), ring(x, y, .13, z+.76*q, 7)], [0, .03, .03, 0, 0], t=(.8, 1))
def crate(x, y, z=0, s=.78, ry=0): M = Matrix.Rotation(ry, 3, 'Z'); box('woodlight', (x, y, z), (s, s*.9, s*.8), M, tone(.8, 1)); [box('wood', (x, y, z+h), (s+.05, s*.9+.05, .08), M) for h in (.04, s*.8-.1)]
def cask(x, y, z=0, r=.34): loft('door', [ring(x, y, r*.8, z, 9), ring(x, y, r, z+.42, 9), ring(x, y, r*.8, z+.86, 9)], tri=False, t=(.78, 1)); [loft('iron', [ring(x, y, r*q, z+h, 9), ring(x, y, r*q, z+h+.06, 9)], tri=False, top=False) for h, q in ((.18, .93), (.62, .94))]
def goods(x, y, kinds, step=.82, dy=0):
    for i, k in enumerate(kinds): dict(s=sack, c=lambda a, b: crate(a, b, ry=rnd.uniform(-.2, .2)), b=cask)[k](x+i*step, y+i*dy+rnd.uniform(-.1, .1))
def hoist(P, x, z, l=1.5, drop=2.2, load='sack'):        # a beam in the gable that lifts the loads
    beam(P(x, z, -.2), P(x, z, l), .2, .24, 'woodlight'); beam(P(x, z-.75, .05), P(x, z-.1, l*.6), .12, .12); e = P(x, z-.1, l-.2); b = e-V((0, 0, drop)); beam(e, b, .05, .05, 'rope', ends=False); q = b-V((0, 0, .72)); sack(q.x, q.y, q.z) if load == 'sack' else crate(q.x, q.y, q.z+.08, .8)
def wide_door(S, x, w=2.3, h=2.35, open_=False, z=0):     # the door of a store
    S.holes.append((x-w/2, z, w, h, 'dark')); P = S.P; st = (.16, .5, .84); boards(P, S.M, x-w/4, z+.04, w/2-.03, h-.06, -.1, 'wood', 4, strips=st); boards(P, S.M, x+w*.75+.1 if open_ else x+w/4, z+.06, w/2-.1 if open_ else w/2-.03, h-.1, .09 if open_ else -.1, 'wood', 4, strips=st)
    bar(P, x-w/2-.32, x+w/2+.32, z+h+.14, h=.28); [beam(P(x+a*(w/2+.09), z, .03), P(x+a*(w/2+.09), z+h, .03), .18, .18, 'woodlight') for a in (-1, 1)]
def flight(P, M, x0, z, s=1, d=1.05, tread=.3, mat='rimblock'):           # a stair of stone along a wall, up to the height z
    n = round(z/.22)
    for i in range(n): h = z*(i+1)/n; w = tread if i < n-1 else 1.25; box(mat, P(x0+s*(tread*i+w/2), 0, d/2), (w+.01, d, h), M, tone(.84, 1, .01), ('bottom', 'back'))
    return x0+s*(tread*(n-1)+.62)
def gallery(S, x0, x1, z, d=1.1, top=None, gap=None):    # a floor of wood before the upper windows
    P = S.P; n = max(2, round((x1-x0)/1.5))
    for i in range(n+1): x = x0+.1+(x1-x0-.2)*i/n; beam(P(x, z-.12, -.1), P(x, z-.12, d), .16, .2); beam(P(x, z-.85, .03), P(x, z-.2, d*.72), .13, .13); beam(P(x, z-.05, d-.07), P(x, z+(top or .95), d-.07), .12, .12)
    for i in range(4): beam(P(x0-.05, z+.01, d*(i+.5)/4), P(x1+.05, z+.01, d*(i+.5)/4), d/4-.015, .07, t=tone(.74, 1))
    for h in (.5, .92): beam(P(x0, z+h, d-.07), P(x1, z+h, d-.07), .08, .1, 'woodlight'); [beam(P(x, z+h, 0), P(x, z+h, d-.07), .08, .1, 'woodlight') for x in (x0+.1, x1-.1)]
    if top: beam(P(x0-.1, z+top, d-.07), P(x1+.1, z+top, d-.07), .15, .17, 'woodlight')
def arcade(x0, x1, y0, y1, top, n, r, spring, mat='rim', stone='rimblock'):
    'a wall on n open arches, from x0 to x1'
    b = (x1-x0)/n; arc = arch_points(r, spring, spring+r*.82, 8)
    for i in range(n):
        cx = x0+b*(i+.5)
        for y, d in ((y0, 1), (y1, -1)):
            t = tone(.9, 1, .01); F = lambda *q: face(mat, [(cx+d*a, y, h) for a, h in q], t, (0, y, 0), (d, 0, 0), 3)
            F((-b/2, 0), (-r, 0), (-r, spring), (-b/2, spring)); F((r, 0), (b/2, 0), (b/2, spring), (r, spring)); F((-b/2, spring), (-r, spring), (-r, top), (-b/2, top)); F((r, spring), (b/2, spring), (b/2, top), (r, top))
            for p, q in zip(arc, arc[1:]): F(p, q, (q[0], top), (p[0], top))
        voussoirs(at((cx, y0, 0), (1, 0, 0))[0], arc, stone, 9, .34, .07); L = [(-r, 0)]+arc+[(r, 0)]
        for j, (p, q) in enumerate(zip(L, L[1:])): face(mat, [(cx+p[0], y0, p[1]), (cx+p[0], y1, p[1]), (cx+q[0], y1, q[1]), (cx+q[0], y0, q[1])], tone(.72, .84, .01), (0, 0, 0), (0, 1, 0), j)
    for i in range(n+1): x = x0+b*i; x = min(max(x, x0+(b/2-r)/2), x1-(b/2-r)/2); w = (b-2*r)*(.5 if i in (0, n) else 1); box(stone, (x, (y0+y1)/2, spring-.1), (w+.14, y1-y0+.14, .2)); box(stone, (x, (y0+y1)/2, 0), (w+.14, y1-y0+.14, .26))
def sides(S, *n): [S[k].build() for k in (n or 'FRBL')]
def rim_small(v):                       # one room. There is little firm ground inside the walls of the lord
    w, d, H = ((4.5, 4.5, 2.45), (4.3, 5.0, 2.45), (4.7, 4.3, 2.3), (4.8, 4.5, 2.5))[v]; x, y = w/2, d/2; S = rim(-x, -y, x, y, H, **(dict(z=0))); F = S['F']; F.door((1.5, 2.9, 1.3, 3.3)[v], .95, 1.95, step='rimblock', **WOOD); F.window((3.2, 1.2, 3.3, 1.4)[v], 1.15, .55, .65, shut=('r', 'l', 'c', 'lr')[v], **WOOD)
    S['LRRB'[v]].window(2.2, 1.2, .5, .55, shut='c' if v else 'l', **WOOD)
    sides(S); corners(H-.05, (-x, -y, 1, 1), (x, -y, -1, 1))
    if v == 0: hip(0, 0, w, d, H, 2.5, .55, **RUSH); goods(1.95, -y-.42, 's')
    if v == 1: rushes(-x, -y, x, y, H, 2.2, 1, crest='b'); hatch(F.P, F.M, x, H+.35, .7, .8, 'wood'); chimney(.9, 1.2, H+.8, H+3.1, .75, 'rim', 'rimblock')
    if v == 2:                          # one slope: the high wall at the back stands against a larger house
        hi = 4.3; n = hi-H; B = Side((x, y, H), (-1, 0, 0), w, n, 'rim', lump=.045, cells=1.5); B.build()
        for s in (-1, 1): q = [V((s*x, -y, H)), V((s*x, y, H)), V((s*x, y, hi))]; face('rim', q if s > 0 else [q[1], q[0], q[2]], tone(.9, 1), q[0], (0, s, 0))
        m = n/d; slope((-x-.3, -y-.5, H-.5*m), (x+.3, -y-.5, H-.5*m), (x+.3, y, hi), (-x-.3, y, hi), .34, cell=1.35, **RUSH); stone_beam('rimblock', (-x-.32, y-.1, hi+.24), (x+.32, y-.1, hi+.24), .5, .56, long=.9); [beam((a, -y-.42, H-.42*m-.1), (a, y, hi-.1), .16, .2) for a in (-x-.18, x+.18)]; box('rimblock', (.1, -y-.34, 0), (1.3, .5, .44), skip=('bottom', 'back'))
    if v == 3: hip(0, 0, w, d, H, 2.2, .5, cut=.7, **RUSH); porch(F, 3.3, 1.9, 1.15, 2.42, .3, **RUSH); chimney(-1.2, 1.0, H+.6, H+2.9, .75, 'rim', 'rimblock')
def rim_normal(v):                      # one family, on two low floors. The street side is narrow, because firm ground is rare
    w, d, H, R_ = ((5.5, 8.8, 4.8, 2.5), (6.4, 7.2, 4.7, 3.1), (5.3, 9.2, 2.7, 2.9), (5.8, 8.0, 4.9, 2.7))[v]; x, y = w/2, d/2; S = rim(-x, -y, x, y, H); F, B = S['F'], S['B']; u = LOW; c = (-x, -y, 1, 1), (x, -y, -1, 1)
    if v == 0:
        F.door(1.5, 1.05, 2.0, step='rimblock', **WOOD); F.window(3.9, 1.1, .7, .75, shut='lr', **WOOD); [F.window(a, u+.95, .65, .8, shut=q, **WOOD) for a, q in ((1.5, 'l'), (3.9, 'lr'))]; B.window(1.6, u+.9, .65, .8, shut='r', **WOOD); B.door(3.8, .95, 1.95, step='rimblock', **WOOD); S['R'].window(5.6, u+.9, .6, .75, shut='c', **WOOD)
        sides(S); rushes(-x, -y, x, y, H, R_, 1); hatch(F.P, F.M, x, H+.45, .7, .85, 'wood'); chimney(1.3, 2.4, H+1.1, H+R_+1.3, .85, 'rim', 'rimblock')
    if v == 1:                          # the long side is on the street, and the walls between the houses go up above the straw
        F.door(4.7, 1.1, 2.0, step='rimblock', **WOOD); F.window(1.3, 1.1, .7, .75, shut='lr', **WOOD); F.window(3.0, 1.1, .7, .75, shut='r', **WOOD); F.door(3.2, .95, 1.9, z=u, step=None, **WOOD); [F.window(a, u+.85, .65, .8, shut='lr', **WOOD) for a in (1.3, 5.1)]; B.window(1.7, 1.1, .65, .75, shut='l', **WOOD); B.window(4.3, u+.9, .65, .8, shut='lr', **WOOD)
        sides(S); rushes(-x, -y, x, y, H, R_, 0, crest='ab'); gallery(F, .5, 5.9, u); chimney(-x+.45, .9, H+1.4, H+R_+1.3, .85, 'rim', 'rimblock')
    if v == 2:                          # only one floor, and a room below the roof
        F.door(3.7, 1.05, 2.05, step='rimblock', **WOOD); F.window(1.5, 1.15, .75, .8, shut='lr', **WOOD); S['L'].window(3.0, 1.15, .6, .7, shut='r', **WOOD); S['L'].window(6.4, 1.15, .6, .7, shut='c', **WOOD); B.window(2.6, 1.15, .7, .75, shut='lr', **WOOD)
        sides(S); rushes(-x, -y, x, y, H, R_, 1, crest='a'); P = F.P; bar(P, x-.55, x+.55, H+1.4, h=.16); bar(P, x-.5, x+.5, H+.42, h=.13); face('dark', [P(a, h, .03) for a, h in ((x-.35, H+.5), (x+.35, H+.5), (x+.35, H+1.32), (x-.35, H+1.32))], (1, 1, 1)); [boards(P, F.M, x+a*.53, H+.5, .36, .8, .09, 'wood', 2) for a in (-1, 1)]; chimney(-1.1, -.6, H+1.4, H+R_+1.2, .8, 'rim', 'rimblock')
        q = S['R']; lean(q, 6.3, 3.4, 1.9, 2.55, 1.9, 'rim', door=1.5, roof=RUSH, **WOOD)
    if v == 3:                          # a stair on the street goes to the family above; the lower floor is a store
        a = flight(F.P, F.M, .55, u, 1, 1.05, .28); F.door(a, .95, 1.95, z=u, step=None, **WOOD); F.window(1.5, u+.9, .65, .8, shut='lr', **WOOD); S['R'].door(2.2, 1.3, 1.95, step='rimblock', **WOOD); S['R'].window(5.2, 1.15, .6, .6, shut='c', **WOOD); S['R'].window(4.0, u+.9, .65, .8, shut='lr', **WOOD); B.window(1.6, u+.9, .65, .8, shut='lr', **WOOD); B.window(4.1, 1.1, .6, .6, shut='c', **WOOD)
        sides(S); rushes(-x, -y, x, y, H, R_, 1, crest='ab'); hatch(F.P, F.M, x, H+.45, .7, .85, 'wood'); P = F.P; [beam(P(a+e, u-.02, .98), P(a+e, u+1.95, .98), .13, .13) for e in (-.55, .58)]; m = .45; slope(P(a-.9, u+1.95, 1.3), P(a+.95, u+1.95, 1.3), P(a+.95, u+2.45, 0), P(a-.9, u+2.45, 0), .2, cell=1, lump=.04, hem=.05, **RUSH); beam(P(a-.75, u+1.95, .98), P(a+.8, u+1.95, .98), .14, .14, 'woodlight'); chimney(-1.5, 1.8, H+1.0, H+R_+1.2, .85, 'rim', 'rimblock')
    corners(H-.05, *c)
def rim_store(v):                       # rafts load only at high tide, so goods must wait
    u = LOW; H, R_ = (4.8, 4.7, 4.8, 4.75)[v], 2.5
    (x0, x1, y0, y1), (a, b, c, d), h = (((-5.4, .1, -4.4, 4.4), (.1, 5.5, -2.3, 3.7), 3.2), ((-5.2, 0, -4.2, 4.2), (0, 6.2, -2.6, 2.6), 3.0), ((-5.3, .1, -2.2, 5.2), (.1, 5.7, -4.6, 2.6), 3.3), ((-5.3, 0, -4.3, 4.1), (0, 5.2, -3.4, 2.8), 4.1))[v]
    S = rim(x0, y0, x1, y1, H); F, B = S['F'], S['B']; T = rim(a, c, b, d, h); t = T['F']; w = b-a; r = (2.5, 2.3, 2.6, 2.3)[v]
    F.door((1.5, 3.7, 1.6, 3.6)[v], 1.05, 2.0, step='rimblock', **WOOD); F.window((3.9, 1.5, 3.8, 1.5)[v], 1.1, .7, .75, shut='lr', **WOOD); [F.window(q, u+.95, .65, .8, shut=k, **WOOD) for q, k in (((1.5, 'lr'), (3.9, 'l')), ((1.5, 'lr'), (3.7, 'r')), ((2.7, 'lr'),), ((1.4, 'r'), (3.7, 'lr')))[v]]; B.window(1.7, u+.9, .65, .8, shut='lr', **WOOD); B.door(3.7, .95, 1.95, step='rimblock', **WOOD); S['L'].window((3.0, 5.2, 4.0, 2.6)[v], u+.9, .6, .75, shut='c', **WOOD)
    wide_door(t, (2.6, 2.3, 3.0, 2.6)[v], (2.4, 2.3, 2.6, 2.3)[v], 2.35, v in (1, 2)); T['R'].window((3.6, 0, 4.6, 3.3)[v] or 1.2, 1.5, .5, .5, shut='c', **WOOD)
    if v == 3: t.door(2.6, 1.15, 1.3, z=2.75, step=None, **WOOD)
    sides(S); sides(T, *'FRB'); rushes(x0, y0, x1, y1, H, R_, 1, crest=('', 'ab', 'a', '')[v]); hatch(F.P, F.M, (x1-x0)/2, H+.4, .7, .85, 'wood'); chimney((-3.9, -1.2, -4.0, -1.3)[v], (1.4, 2.0, 2.6, -.6)[v], H+1.0, H+R_+1.3, .85, 'rim', 'rimblock')
    corners(H-.05, (x0, y0, 1, 1), (x1, y0, -1, 1)); corners(h-.05, (b, c, -1, 1))
    if v == 1:                          # the ridge of the store goes into the wall of the house, so its loft door is at the side
        rushes(a, c, b, d, h, r, 0, walls='b', over=.5); q = T['R']; hatch(q.P, q.M, (d-c)/2, h+.2, 1.0, 1.15, 'wood'); hoist(q.P, (d-c)/2, h+1.75, 1.6, 2.5, 'crate'); [buttress(t.P, e, 'rim', [(1.7, .55)], .8) for e in (.55, 4.9)]; goods(4.7+.5, c-1.3, 'sb'); goods(b+.9, -1.0, 'c')
    else:
        rushes(a, c, b, d, h, r, 1, crest='a' if v == 2 else ''); q = t
        if v != 3: hatch(q.P, q.M, w/2, h+.2, 1.0, 1.15, 'wood')
        hoist(q.P, w/2, h+(1.72, 0, 1.75, .95)[v], (1.6, 0, 1.5, 1.7)[v], (2.3, 0, 2.1, 1.9)[v], 'crate' if v == 2 else 'sack')
        if v == 0: goods(4.3, c-.7, 'cc'); goods(4.6, c-1.6, 's'); buttress(T['R'].P, 1.2, 'rim', [(2.0, .6)], .9); buttress(T['R'].P, 5.0, 'rim', [(2.0, .6)], .9)
        if v == 2: [buttress(T['R'].P, e, 'rim', [(2.1, .6)], .9) for e in (.9, 3.2, 6.2)]; goods(-1.2, -3.3, 'bb'); goods(-1.1, -4.2, 's')
        if v == 3: goods(4.5, c-.7, 'bs'); [buttress(t.P, e, 'rim', [(1.9, .5)], .75) for e in (.5, 4.75)]
def rim_carriers(v):                    # carriers wait for the tide behind the open arches, and sleep above them
    X, y0, y1, n, rr, H1, h2 = ((6, -4.6, .9, 5, .95, 2.75, 2.05), (5.6, -4.6, 1.0, 3, 1.4, 2.95, 2.0), (6.2, -4.4, 1.2, 4, 1.15, 2.85, 2.1), (6.3, -4.6, .8, 3, 1.05, 2.85, 2.1))[v]; H = H1+h2; yb = y0+2.9; r = .88*(y1-y0)/2
    sp = H1-.45-rr*.82-.15; xa = X-4.7 if v == 3 else X; arcade(-X, xa, y0, y0+.55, H1, n, rr, sp); [face('rim', q, (.62, .62, .62)) for q in ([(-X+.3, a, h) for a, h in ((y0+.5, 0), (yb, 0), (yb, H1), (y0+.5, H1))], [(xa-.3, a, h) for a, h in ((yb, 0), (y0+.5, 0), (y0+.5, H1), (yb, H1))])]; U = Side((-X, y0, H1), (1, 0, 0), 2*X, h2, 'rim', lump=.045, cells=1.5, proud=10); k = (6, 5, 5, 6)[v]
    for i in range(k):
        x = (1.05, 3.0, 5.0, 6.9, 10.2, 11.7)[i] if v == 3 else 2*X*(i+.5)/k; U.window(x, .75, .6, .7, shut=('lr', 'l', 'lr', 'r', 'c', 'lr')[i], **WOOD)
    if v == 3: Z = Side((xa, y0, 0), (1, 0, 0), X-xa, H1, 'rim', lump=.045, cells=1.5); Z.build(); U.door(flight(at((-X, y0, 0), (1, 0, 0))[0], U.M, 2*X, H1, -1, 1.05, .28), .95, 1.85, step=None, **WOOD)
    U.build(); S = rim(-X, y0, X, y1, H); I = Side((-X, yb, 0), (1, 0, 0), 2*X, H1, 'rim', proud=5)
    I.door((6.0, 3.0, 8.0, 5.0)[v], 1.1, 2.05, step=None, **WOOD); wide_door(I, (2.6, 7.6, 3.2, 2.2)[v], 2.0, 2.15); I.build(); face('wood', [(-X, yb, H1-.02), (X, yb, H1-.02), (X, y0+.5, H1-.02), (-X, y0+.5, H1-.02)], (.5, .5, .5), None, (1, 0, 0)); [beam((x, y0+.5, H1-.12), (x, yb, H1-.12), .18, .2) for x in np.linspace(-X+.7, X-.7, 9)]
    S['R'].window(3.9, H1+.75, .6, .7, shut='c', **WOOD); S['L'].window(2.2, H1+.75, .6, .7, shut='lr', **WOOD)
    sx, sw, sl = ((0, 5.5, 5.2), (-2.6, 5.2, 5.0), (3.0, 5.4, 4.6), (-3.2, 5.0, 5.4))[v]; T = rim(sx-sw/2, y1, sx+sw/2, y1+sl, H); [q.window(2.6, 1.2, .65, .75, shut='lr', **WOOD) for q in (T['L'],)]; T['R'].door(2.4, 1.05, 2.0, step='rimblock', **WOOD); T['R'].window(2.6, H1+.75, .6, .75, shut='l', **WOOD); T['B'].window(sw/2, H1+.75, .65, .75, shut='lr', **WOOD); T['B'].window(1.5, 1.2, .6, .7, shut='c', **WOOD)
    S['B'].window(2.0 if v != 2 else 9.0, H1+.75, .6, .7, shut='lr', **WOOD); v in (0, 1) and S['B'].window(2*X-2.0 if v == 0 else 3.9, 1.2, .6, .7, shut='l', **WOOD)
    sides(S, *'RBL'); sides(T, *'RBL'); m = r/((y1-y0)/2); rushes(-X, y0, X, y1, H, r, 0, crest=('', 'ab', '', 'a')[v]); wing_roof(y1, y1+sl, -sx, sw, H, m, ((y0+y1)/2, (y1-y0)/2), 1, .45, .4, th=.36, turn=True, high=.22, cell=1.4, lump=.1, hem=.08, **RUSH); gable_wall((sx+sw/2, y1+sl, H), (-1, 0, 0), sw, m*sw/2, 'rim')
    corners(H-.05, (-X, y0, 1, 1), (X, y0, -1, 1), z=sp+.1); chimney(sx+1.3, y1+2.9, H+.7, H+m*sw/2+1.4, .95, 'rim', 'rimblock')
    if v == 1: chimney(3.6, .1, H+.9, H+r+1.2, .85, 'rim', 'rimblock')
    g = y0+1.7; goods(*((-5.0, g, 'ccs'), (-4.6, g, 'bbc'), (1.9, g, 'scs'), (-5.3, g, 'cbs'))[v]); goods(*((3.0, g+.2, 'bs'), (1.9, g, 'ss'), (-1.2, g, 'bb'), (-.1, g, 'cc'))[v])
    for x in ((1.2,), (-.9,), (-4.8,), (-1.3,))[v]: box('woodlight', (x, yb-.55, .42), (1.7, .4, .08)); [box('wood', (x+a, yb-.55, 0), (.12, .36, .42)) for a in (-.65, .65)]
def rim_rich(v):                        # the front is of cut stone, and the long side on the street shows what it cost
    f = 2.75; n = (2, 3, 2, 2)[v]; X, y0, y1 = ((5.5, -4.6, 1.4), (4.9, -4.5, 1.5), (5.6, -1.2, 4.8), (5.8, -4.6, 1.2))[v]; H = n*f; D = y1-y0; m = (.9, .95, .88, .98)[v]; r = m*D/2; S = rim(-X, y0, X, y1, H, 'rimcut'); F = S['F']; w = dict(mat='wood', frame='woodlight', fold=.5)
    fr = v == 2; sx, sw, sl = ((-2.6, 5.5, 5.8), (2.0, 5.2, 5.6), (-3.1, 5.0, 4.4), (2.9, 5.4, 6.0))[v]; e0, e1 = (y0-sl, y0) if fr else (y1, y1+sl); h2 = H if v != 1 else 2*f; T = rim(sx-sw/2, e0, sx+sw/2, e1, h2, 'rimcut' if fr else 'rim'); E = T['F' if fr else 'B']
    dx = (4.1, 5.0, 8.1, 3.4)[v]; lo = sx+sw/2+X if fr else 0
    for i in range(n):
        for x in ((1.5, 4.1, 6.8, 9.4), (1.4, 3.7, 6.1, 8.4), (6.2, 8.1, 10.1), (1.3, 3.4, 5.6, 9.6))[v]:
            if i == 0 and abs(x-dx) < 1.45: continue
            if v == 3 and x > 7 and i: continue
            F.window(x, i*f+.95, .8, 1.05, shut='lr' if rnd.random() < .75 else 'l', **w)
    arched_door(lambda x, z, e=0: F.P(dx+x, z, e), 1.5, 2.05, 0, 'door', 'rimblock', 5, ringw=.36); box('rimblock', F.P(dx, 0, .45), (2.5, .9, .17))
    bl = X-sx-sw/2 if not fr else 2*X; lo_b = 0 if X-sx-sw/2 > X+sx-sw/2 or fr else X-sx+sw/2; br = bl if lo_b == 0 else X+sx-sw/2
    for i in range(n): S['B'].window(lo_b+br*.5, i*f+1.0, .75, .95, shut='lr', **w); (fr or br > 4.6) and S['B'].window(lo_b+br*.82, i*f+1.0, .75, .95, shut='r', **w)
    if fr: S['B'].door(2.0, 1.0, 2.05, step='rimblock', **WOOD); S['B'].window(2.0, f+1.0, .75, .95, shut='lr', **w)
    for i in range(n): S['R'].window(D*.5, i*f+1.0, .75, .95, shut='lr' if i else 'c', **w); S['L'].window(D*.45, i*f+1.0, .75, .95, shut='l' if i else 'c', **w)
    for k in 'LR':
        for i in range(2): (i or fr or k == 'L') and T[k].window(sl*.55, i*f+1.0, .7, .85, shut='lr' if i else 'c', **w)
    if not fr: wide_door(T['R'], 2.6, 2.1, 2.3)
    for i in range(2): E.window(sw/2 if i else sw*.3, i*f+1.0, .8, 1.0, shut='lr', **w)
    P = F.P
    keep = [(-1, i*f-.5, 30, .7) for i in range(1, n+1)]; [s_.build(keep=keep+[(dx-1.2, 0, 2.4, 2.6)]*(s_ is F)) for s_ in S.values()]; [T[k].build(keep=keep) for k in ('FRL' if fr else 'RBL')]
    lv = dict(mat='leaves', edge='rimblock'); bands = [i*f-.28 for i in range(1, n)]+[H-.5]
    for z in bands: leafrow(P, lo-.0 if fr else -.09, 2*X+.09, z, **lv); leafrow(S['R'].P, -.09, D+.09, z, **lv); leafrow(S['L'].P, -.09, D+.09, z, **lv); fr and [leafrow(T['F'].P, -.09, sw+.09, z, **lv), leafrow(T['R'].P, -.09, sl, z, **lv), leafrow(T['L'].P, 0, sl+.09, z, **lv)]
    kw = dict(cell=1.6); rushes(-X, y0, X, y1, H, r, 0, crest=('ab', 'ab', 'b', 'ab')[v], mat='rimcut', over=.5, eave=.5, **kw); r2 = m*sw/2
    if h2 == H: wing_roof(y0 if fr else y1, e0 if fr else e1, -sx, sw, H, m, ((y0+y1)/2, D/2), -1 if fr else 1, .5, .5, th=.36, turn=True, high=.22, cell=1.5, lump=.1, hem=.08, **RUSH); gable_wall((sx-sw/2, e0, H) if fr else (sx+sw/2, e1, H), (1 if fr else -1, 0, 0), sw, r2, 'rimcut' if fr else 'rim')
    else: rushes(sx-sw/2, y1, sx+sw/2, e1, h2, r2, 1, walls='b', over=.5)
    hatch(E.P, E.M, sw/2, h2+.45, .95, 1.1, 'wood'); not fr and hoist(E.P, sw/2, h2+1.95, 1.4, .9)
    corners(H-.55, (-X, y0, 1, 1), (X, y0, -1, 1)) if not fr else corners(H-.55, (X, y0, -1, 1), (sx-sw/2, e0, 1, 1), (sx+sw/2, e0, -1, 1))
    for x, y, q in (((-4.9, -.4, 1.0), (3.4, -.9, 1.0)), ((-4.3, -.7, 1.0), (4.3, -.7, 1.0)), ((4.9, 2.7, 1.0), (.9, 2.6, .95)), ((-5.2, -.9, 1.0), (.2, -.8, .95)))[v]: chimney(x, y, H+1.4, H+r+1.5, q, 'rimcut', 'rimblock')
    if v == 2:                          # a court on the street, behind a wall with a gate
        yard('rim', (X-.2, y0), (X-.2, e0+.2), (X-2.1, e0+.2), h=1.7, cap='rimblock'); yard('rim', (sx+sw/2+1.55, e0+.2), (sx+sw/2, e0+.2), h=1.7, cap='rimblock'); g = at((sx+sw/2+1.55, e0+.2, 0), (1, 0, 0)); L_ = X-2.1-sx-sw/2-1.55; [beam((sx+sw/2+1.55+a*L_, e0+.2, 0), (sx+sw/2+1.55+a*L_, e0+.2, 2.3), .24, .24) for a in (0, 1)]; beam((sx+sw/2+1.3, e0+.2, 2.35), (X-1.85, e0+.2, 2.35), .24, .22, 'woodlight'); [boards(g[0], g[1], L_*(.25+a*.5), .08, L_/2-.03, 1.75, 0, 'wood', 4) for a in (0, 1)]
    if v == 3:                          # a room of wood that stands out above the street
        x, b, d = 7.9, 2.6, 1.15; z = f-.02; Q = Side(P(x-b/2, z, d), (1, 0, 0), b, H-z-.02, 'wood'); [beam(P(x+a*(b/2-.15), z-.1, -.1), P(x+a*(b/2-.15), z-.1, d+.1), .2, .22) for a in (-1, 0, 1)]; [beam(P(x+a*(b/2-.15), z-1.0, .04), P(x+a*(b/2-.15), z-.18, d*.8), .15, .15) for a in (-1, 0, 1)]
        for o, u_, q in ((P(x-b/2, z, d), (1, 0, 0), b), (P(x+b/2, z, d), (0, 1, 0), d), (P(x-b/2, z, 0), (0, -1, 0), d)):
            A = at(o, u_)[0]; hs = [(b*.28, .95, .7, 1.0), (b*.72, .95, .7, 1.0)] if q == b else []; BUILD.planks(A, q, 0, H-z-.05, hs, None, 'woodlight', .26); [BUILD.frame(A, at(o, u_)[1], *h_) for h_ in hs]; beam(A(0, 0), A(0, H-z), .17, .17); beam(A(q, 0), A(q, H-z), .17, .17)
        m_ = .5; slope(P(x-b/2-.3, H-.15, d+.35), P(x+b/2+.3, H-.15, d+.35), P(x+b/2+.3, H+.62, -.35), P(x-b/2-.3, H+.62, -.35), .26, cell=1.2, lump=.05, hem=.05, **RUSH)
# ---------- Varagne, the villages. Pressed earth around a yard, and a roof of straw or reeds
EARTH = dict(mat='earth', lump=.07, cells=1.7, proud=0, t=(.93, 1)); FIELD = dict(mat='thatch', color=((.72, .68, .48), (1, .98, .96))); RIVER = dict(mat='brown', color=((.8, .78, .7), (1, 1, 1)))
class Wings:
    """wings of one width along a line of points, with walls and one roof that turns at the corners. Right is the right hand on the way along the points
    butt: the ends (first, last) that stand against a larger part. eave: how far the roof goes out on the right and on the left"""
    def __init__(s, pts, d=4.4, h=2.56, rise=1.9, closed=False, butt=(0, 0), eave=(.55, .55), over=.5, roof=FIELD, **k):
        s.p = [V((*q, 0)) for q in pts]; s.n = len(pts); s.closed, s.d, s.h, s.rise, s.butt, s.eave, s.over, s.roof = closed, d, h, rise, butt, eave, over, roof; s.u = [(s.p[(i+1) % s.n]-s.p[i]).normalized() for i in range(s.n if closed else s.n-1)]; s.S = S = {}; kw = {**EARTH, **k}
        for i, u in enumerate(s.u): j = (i+1) % s.n; a, b, c, e = s.off(i, 1, d/2), s.off(j, 1, d/2), s.off(j, -1, d/2), s.off(i, -1, d/2); S[f'R{i}'] = Side(a, u, (b-a).length, h, **kw); S[f'L{i}'] = Side(c, -u, (e-c).length, h, **kw)
        if not closed:
            if not butt[0]: S['A'] = Side(s.off(0, -1, d/2), s.r(s.u[0]), d, h, **kw)
            if not butt[1]: S['Z'] = Side(s.off(s.n-1, 1, d/2), -s.r(s.u[-1]), d, h, **kw)
    def __getitem__(s, k): return s.S[k]
    r = staticmethod(lambda u: V((u.y, -u.x, 0)))
    def off(s, i, side, w, out=0):
        a = s.u[i-1] if s.closed or i > 0 else None; b = s.u[i] if s.closed or i < s.n-1 else None
        if a and b: return s.p[i]+(s.r(a) if a.dot(b) > .9 else s.r(a)+s.r(b))*side*w
        return s.p[i]+s.r(a or b)*side*w+(a or -b)*out
    def build(s, skip=(), trim=True, **k):
        for q, w in s.S.items():
            if q not in skip: w.build(); foot(w)
        m = s.rise/(s.d/2); z = V((0, 0, 1)); k = {**dict(th=.38, cell=1.7, lump=.1, hem=.1), **s.roof, **k}; out = lambda i: 0 if s.closed or 0 < i < s.n-1 else -.03 if s.butt[i > 0] else s.over; top = lambda i: s.off(i, 1, 0, out(i))+z*(s.h+s.rise); low = lambda i, q: s.off(i, q, s.d/2+s.eave[q < 0], out(i))+z*(s.h-s.eave[q < 0]*m)
        for i, u in enumerate(s.u):
            j = (i+1) % s.n; slope(low(i, 1), low(j, 1), top(j), top(i), **k); slope(low(j, -1), low(i, -1), top(i), top(j), **k); e = [0 if not s.closed and q in (0, s.n-1) else .25 for q in (i, j)]; ridge(top(i)-u*e[0], top(j)+u*e[1], 1, m, k['th'], k['mat'], k['color'], size=min(.5, s.d*.12), high=.24)
        if s.closed: return
        for i, q in ((0, 'A'), (s.n-1, 'Z')):
            if q not in s.S: continue
            w = s.S[q]; gable_wall(w.P(0, s.h), w.u, s.d, s.rise, 'earth'); trim and [beam(low(i, g)-w.n*.15-z*.08, top(i)-w.n*.15-z*.08, .18, .22) for g in (1, -1)]
def foot(w):                            # the thick foot of a wall, open at the doors
    x = 0
    for a, b in [(h[0]-.12, h[0]+h[2]+.12) for h in sorted(w.holes) if h[1] < .1]+[(w.w+.1, 0)]:
        if a-x > .2: box('earth', w.P((a+x)/2-(.05 if not x else 0), 0, .06), (a-x+(.1 if not x else 0), .2, .26), w.M, tone(.84, .92), ('bottom', 'back'))
        x = b
def line(a, b): a, b = V((*a, 0)), V((*b, 0)); u = (b-a).normalized(); return a, b, u, Matrix((u, V((-u.y, u.x, 0)), (0, 0, 1))).transposed(), (b-a).length
def cwall(*pts, h=1.25):                # the wall of a yard
    for p, q in zip(pts, pts[1:]):
        a, b, u, M, l = line(p, q); n = max(1, round(l/1.5)); box('earth', (a+b)/2, (l+.02, .6, .26), M, tone(.84, .92), ('bottom',))
        for i in range(n): box('earth', a+u*l*(i+.5)/n, (l/n, rnd.uniform(.4, .44), h+rnd.uniform(-.03, .03)), M, tone(.86, 1, .012), ('bottom',))
def gate(p, q, h=1.6, roof=False, leaf=None):      # two posts of earth, and a gate of boards between them
    a, b, u, M, l = line(p, q); P = at(a, u)[0]; hh = h+.75 if roof else h; [box('earth', c, (.56, .56, hh), M, tone(.92, 1)) for c in (a, b)]; w = (l-.56)/2; [boards(P, M, l/2+g*w/2, .08, w-.03, leaf or min(h, 1.7)-.35, 0, 'wood', max(3, round(w/.24))) for g in (-1, 1)]
    if roof: c = (a+b)/2+V((0, 0, hh)); beam(P(-.3, hh+.06), P(l+.3, hh+.06), .3, .18); gable(c+V((0, 0, .14)), l+.56, .7, .5, math.atan2(u.y, u.x), over=.3, eave=.35, th=.24, cell=1.1, lump=.04, hem=.05, cap=False, **roof); ridge(P(-.56, hh+.64), P(l+.56, hh+.64), 1, .5/.35, .24, roof['mat'], roof['color'], size=.3, high=.12)
def ground(x0, y0, x1, y1, step=3.2, mat='earth'):   # the bare earth of a yard
    nx, ny = max(1, round((x1-x0)/step)), max(1, round((y1-y0)/step)); g = {(i, j): V((x0+(x1-x0)*i/nx+(rnd.uniform(-.5, .5) if 0 < i < nx else 0), y0+(y1-y0)*j/ny+(rnd.uniform(-.5, .5) if 0 < j < ny else 0), .03)) for i in range(nx+1) for j in range(ny+1)}
    for i in range(nx):
        for j in range(ny): a, b, c, d = g[i, j], g[i+1, j], g[i+1, j+1], g[i, j+1]; [face(mat, t, tone(.78, .94, .02)) for t in ((a, b, c), (a, c, d))]
def draw_well(x, y, r=.95, ry=0):       # a round well with a bucket
    loft('rubble', [ring(x, y, r*1.04, 0, 10), ring(x, y, r, .45, 10), ring(x, y, r*.98, .85, 10)], [0, .03, 0], t=(.84, 1), top=False); loft('rubble', [ring(x, y, r*.98, .85, 10), ring(x, y, r*.7, .87, 10), ring(x, y, r*.68, .5, 10)], t=(.7, .9), top=False); face('dark', ring(x, y, r*.69, .5, 10), (1, 1, 1)); M = Matrix.Rotation(ry, 3, 'Z'); c = V((x, y, 0)); Q = lambda a, b, z: c+M @ V((a, b, z))
    for a in (-1, 1): beam(Q(a*(r+.12), 0, 0), Q(a*(r+.12), 0, 2.05), .15)
    beam(Q(-r-.35, 0, 2.05), Q(r+.35, 0, 2.05), .17, .17, 'woodlight'); beam(Q(.1, 0, 2.0), Q(.1, 0, 1.25), .04, .04, 'rope', ends=False); e = Q(.1, 0, .92); loft('woodlight', [ring(e.x, e.y, .15, e.z, 7), ring(e.x, e.y, .19, e.z+.34, 7)], tri=False)
def hay(x, y, r=1.0): loft('thatch', [ring(x, y, r*.85, 0, 8), ring(x, y, r, r*.5, 8, rnd.random()), ring(x, y, r*.72, r*1.1, 8, rnd.random()), ring(x, y, r*.12, r*1.75, 8)], [0, .08, .07, 0], FIELD['color'], top=True)
def oven(x, y, r=.8, a=-PI/2): loft('earth', [ring(x, y, r*1.15, 0, 9), ring(x, y, r*1.12, .4, 9)], t=(.84, .95)); loft('earth', [ring(x, y, r, .4, 9), ring(x, y, r*.94, .4+r*.5, 9), ring(x, y, r*.6, .4+r*.88, 9), ring(x, y, .12, .4+r, 9)], [0, .03, .03, 0], t=(.86, 1)); P, M, n = at((x+r*.9*math.cos(a), y+r*.9*math.sin(a), 0), (-math.sin(a), math.cos(a), 0)); face('dark', [P(q*.24, z, .1) for q, z in ((-1, .45), (1, .45), (1, .75), (.5, .9), (-.5, .9), (-1, .75))], (1, 1, 1)); box('earth', P(0, .33, .2), (.9, .5, .12), M)
def poles(x, y, l=3.2, n=6, ry=0): # thin poles for the next roof
    M = Matrix.Rotation(ry, 3, 'Z')
    for i in range(n): k = i % 3-1+(.5 if i > 2 else 0); a = V((x, y, 0))+M @ V((-l/2+rnd.uniform(-.2, .2), k*.19, .09+.16*(i > 2))); beam(a, a+M @ V((l, rnd.uniform(-.05, .05), 0)), .15, .15, 'bark')
def shed(a, b, d, hi, lo, roof=FIELD):  # a roof on posts against the wall of a yard. d goes to the right hand of the way from a to b
    a, b, u, M, l = line(a, b); P = at(a, u)[0]; n = max(1, round(l/2.4))
    for i in range(n+1): x = .15+(l-.3)*i/n; beam(P(x, 0, d), P(x, lo, d), .16); beam(P(x, 0, .12), P(x, hi, .12), .16); beam(P(x, hi-.05, 0), P(x, lo-.05, d+.2), .13, .15)
    beam(P(-.1, lo, d), P(l+.1, lo, d), .16, .16, 'woodlight'); m = (hi-lo)/d; slope(P(-.3, lo+.05-.3*m, d+.3), P(l+.3, lo+.05-.3*m, d+.3), P(l+.3, hi+.15, -.15), P(-.3, hi+.15, -.15), .26, **{**dict(cell=1.4, lump=.06, hem=.07), **roof})
def ruin(*pts, th=.42):                 # what the rain left of an earth wall. Each point: x, y and the height there
    for (x, y, h), (X, Y, k) in zip(pts, pts[1:]):
        a, b, u, M, l = line((x, y), (X, Y)); n = max(1, round(l/.75)); r_ = V((u.y, -u.x, 0))*th/2; z = V((0, 0, 1)); hs = [max(.12, h+(k-h)*i/n+(rnd.uniform(-.3, .3)*min(1, h) if 0 < i < n else 0)) for i in range(n+1)]; q = [a+u*l*(i/n)+(u*rnd.uniform(-.2, .2) if 0 < i < n else V((0, 0, 0))) for i in range(n+1)]
        for i in range(n):
            c, d, e, f = q[i], q[i+1], hs[i], hs[i+1]; o = [rnd.uniform(.35, .6) for _ in range(2)]; kw = dict(o=a, along=u)
            for g in (1, -1): R_ = r_*g; Q = [c+R_*1.35, d+R_*1.35, d+R_*.8+z*f, c+R_*.8+z*e]; Q = Q if g > 0 else [Q[1], Q[0], Q[3], Q[2]]; [face('earth', t, tone(.8, 1, .012), **kw) for t in ((Q[0], Q[1], Q[2]), (Q[0], Q[2], Q[3]))]
            face('earth', [c+r_*.8+z*e, d+r_*.8+z*f, d-r_*.8+z*f, c-r_*.8+z*e], tone(.9, 1, .01))
        for c, e, g in ((q[0], hs[0], -1), (q[-1], hs[-1], 1)): Q = [c+r_*1.35, c-r_*1.35, c-r_*.8+z*e, c+r_*.8+z*e]; face('earth', Q if g > 0 else Q[::-1], tone(.82, .95))
def heap(x, y, r, h): loft('earth', [ring(x, y, r, 0, 8, rnd.random()), ring(x, y, r*.6, h*.6, 8, rnd.random()), ring(x, y, r*.12, h, 8)], [.12, .1, 0], t=(.8, 1))
def weeds(*pts):
    for x, y in pts:
        for _ in range(3): a = rnd.uniform(0, math.tau); q = V((x+rnd.uniform(-.2, .2), y+rnd.uniform(-.2, .2), 0)); d = V((math.cos(a), math.sin(a), 0)); h = rnd.uniform(.35, .65); t = [q-d*.13, q+d*.13, q+V((rnd.uniform(-.1, .1), rnd.uniform(-.1, .1), h))]; c = tone(.75, 1); face('leaf', t, c); face('leaf', t[::-1], c)
def through(W, a, b, x, xb, w=2.4, h=2.3): wide_door(W[a], x, w, h); W[b].holes.append((xb-w/2, 0, w, h, 'dark')); wb = W[b]; bar(wb.P, xb-w/2-.3, xb+w/2+.3, h+.12, h=.26)       # a way for carts through a wing
def earth_young(v):                     # two rows of rooms, back to back. The wall of the yard comes first, because the family adds wings later
    o = dict(WOOD, step=None); H = 2.5
    if v == 0:                          # two gables on the front
        B = Wings([(-4, -2), (-4, 6)], 4, H, 1.7, eave=(.03, .55)); A = Wings([(0, -2), (0, 6)], 4, H, 1.7, eave=(.55, .03)); A['A'].door(2.5, 1.05, 2.0, **o); B['A'].door(1.5, 1.05, 2.0, **o); B['A'].window(3.2, 1.1, .55, .6, **WOOD); A['R0'].window(3.0, 1.05, .75, .8, shut='lr', **WOOD); A['R0'].door(6.2, 1.05, 2.0, **o); B['L0'].window(3.6, 1.05, .75, .8, shut='l', **WOOD); A['Z'].window(2, 1.1, .6, .7, shut='c', **WOOD)
        ground(-5.8, -5.8, 6.2, -2); ground(2, -2, 6.2, 5.9); A.build(skip=('L0',)); B.build(skip=('R0',)); cwall((-5.8, -2), (-5.8, -5.8), (-3.3, -5.8)); gate((-3.2, -5.8), (-1.2, -5.8)); cwall((-1.1, -5.8), (6.2, -5.8), (6.2, 5.8), (2, 5.8)); poles(4.6, 4.3, 3, 6, PI/2); oven(4.9, -4.2, .75, PI)
    if v == 1:                          # the long side is on the yard; the row at the back is still short
        A = Wings([(-5.6, -.4), (2.9, -.4)], 4, H, 1.75, eave=(.55, .03), roof=RIVER); B = Wings([(-5.6, 3.6), (.6, 3.6)], 4, H, 1.75, eave=(.03, .55), roof=RIVER); A['R0'].door(2.1, 1.05, 2.0, **o); A['R0'].window(4.2, 1.05, .75, .8, shut='l', **WOOD); A['R0'].door(6.6, 1.05, 2.0, **o); A['A'].window(2, 1.1, .6, .7, shut='c', **WOOD); B['L0'].window(3.2, 1.05, .75, .8, shut='lr', **WOOD); B['Z'].door(2.0, 1.0, 1.95, **o)
        ground(-5.6, -6, 5.7, -2.4); ground(2.9, -2.4, 5.7, 5.6); ground(.6, 1.6, 2.9, 5.6); A.build(); B.build(skip=('R0',)); cwall((-5.6, -2.4), (-5.6, -6), (1.0, -6)); gate((1.1, -6), (3.1, -6), 1.5, RIVER); cwall((3.2, -6), (5.7, -6), (5.7, 5.5), (.6, 5.5)); draw_well(-3.3, -4.4, .8, .4); hay(4.3, 3.6, .9)
    if v == 2:                          # one roof: the wall between the rows carries its ridge, so each pole is still short
        A = Wings([(-1, -3.6), (-1, 4.4)], 8, 2.45, 2.6, over=.55, roof=FIELD); A['A'].door(2.3, 1.05, 2.0, **o); A['A'].door(5.6, 1.05, 2.0, **o); A['A'].window(3.9, 1.1, .6, .65, shut='r', **WOOD); A['R0'].window(2.2, 1.05, .75, .8, shut='lr', **WOOD); A['R0'].window(5.6, 1.05, .75, .8, shut='r', **WOOD); A['L0'].window(4.1, 1.05, .75, .8, shut='lr', **WOOD); A['Z'].window(2.4, 1.1, .6, .7, shut='c', **WOOD); A['Z'].door(5.8, 1.0, 1.95, **o)
        ground(-5, -7.2, 6.4, -3.6); ground(3, -3.6, 6.4, 4.4); A.build(); w = A['A']; hatch(w.P, w.M, 4, 2.95, .9, 1.0, 'wood'); cwall((-5, -3.6), (-5, -7.2), (3.3, -7.2)); gate((3.4, -7.2), (5.5, -7.2)); cwall((5.6, -7.2), (6.4, -7.2), (6.4, 4.2), (3, 4.2)); shed((6.2, 4.0), (6.2, .4), 1.9, 2.2, 1.85); goods(4.6, -3.0, 'b')
    if v == 3:                          # the foot of the next wing already stands
        A = Wings([(-4.2, -3), (-4.2, 5)], 4, H, 1.7, eave=(.03, .55)); B = Wings([(-.2, -1.2), (-.2, 6.4)], 4, H, 1.7, eave=(.55, .03), roof=RIVER); A['A'].window(2.6, 1.1, .6, .65, shut='r', **WOOD); A['L0'].window(3.0, 1.05, .75, .8, shut='lr', **WOOD); A['A'].door(1.2, 1.0, 2.0, **o); B['A'].door(2.2, 1.05, 2.0, **o); B['R0'].door(1.9, 1.05, 2.0, **o); B['R0'].window(5.2, 1.05, .75, .8, shut='r', **WOOD); B['Z'].window(2, 1.1, .6, .7, shut='lr', **WOOD)
        ground(-6.2, -6.4, 6.2, -3); ground(-2.2, -3, 6.2, -1.2); ground(1.8, -1.2, 6.2, 6.4); A.build(); B.build(); cwall((-6.2, -3), (-6.2, -6.4), (-1.4, -6.4)); gate((-1.3, -6.4), (.7, -6.4)); cwall((.8, -6.4), (6.2, -6.4), (6.2, 6.2), (1.8, 6.2)); cwall((2.0, 2.2), (4.3, 2.2), h=.95); cwall((5.2, 2.2), (6.0, 2.2), h=.7); poles(4.2, 4.2, 3.0, 6, .1); hay(-4.6, -4.9, .7)
def earth_normal(v):                    # two wings meet in a corner. The first model is the house that the picture shows
    if v == 0: return BUILD.varagne()
    o = dict(WOOD, step=None); w = WOOD
    if v == 1:                          # a well and a roof over the gate
        A = Wings([(-4.7, -6.5), (-4.7, 4.3), (6.9, 4.3)], roof=RIVER); A['R0'].door(2.2, 1.1, 2.0, **o); A['R0'].window(4.6, 1.05, .8, .85, shut='r', **w); A['R0'].door(7.0, 1.1, 2.0, **o); A['R1'].door(1.8, 1.1, 2.0, **o); A['R1'].window(5.2, 1.05, .8, .85, shut='lr', **w); A['L0'].window(3.4, 1.05, .8, .85, shut='l', **w); A['L0'].window(9.6, 1.05, .8, .85, shut='lr', **w); A['L1'].window(3.0, 1.05, .8, .85, shut='lr', **w); A['L1'].window(8.2, 1.05, .8, .85, shut='c', **w); A['A'].window(2.2, 1.1, .7, .8, shut='lr', **w)
        ground(-2.5, -6.4, 6.9, 2.1); A.build(); cwall((-2.5, -6.3), (1.0, -6.3)); gate((1.2, -6.3), (3.6, -6.3), 1.75, RIVER); cwall((3.8, -6.3), (6.7, -6.3), (6.7, 2.1)); draw_well(3.9, -1.2, .95, .7)
    if v == 2:                          # one wing is on the street. Carts go through it to the yard behind
        A = Wings([(6.9, -4.4), (-4.9, -4.4), (-4.9, 6.6)]); through(A, 'L0', 'R0', 5.0, 4.5, 2.3); A['L0'].window(1.8, 1.1, .7, .75, shut='c', **w); A['L0'].window(9.0, 1.05, .8, .85, shut='lr', **w); A['L0'].window(12.0, 1.05, .8, .85, shut='r', **w); A['R0'].door(7.2, 1.05, 2.0, **o); A['R1'].door(2.0, 1.1, 2.0, **o); A['R1'].window(4.6, 1.05, .8, .85, shut='l', **w); A['R1'].door(7.0, 1.1, 2.0, **o); A['L1'].window(4.0, 1.05, .8, .85, shut='lr', **w); A['L1'].window(9.4, 1.05, .8, .85, shut='l', **w); A['Z'].window(2.2, 1.1, .7, .8, shut='c', **w); A['A'].window(2.2, 1.1, .7, .8, shut='lr', **w)
        ground(-2.7, -2.2, 6.9, 6.5); A.build(); cwall((6.7, -2.2), (6.7, 6.3), (-2.7, 6.3)); shed((6.5, 5.9), (6.5, 1.2), 2.2, 2.2, 1.8); hay(-.9, 4.7, 1.0)
    if v == 3:                          # a garden and an oven; the side wing has a new piece of roof
        A = Wings([(-6.9, 3.9), (4.5, 3.9), (4.5, -6.2)], 4.3, 2.6, 1.95); A['R0'].door(2.0, 1.1, 2.0, **o); A['R0'].window(4.6, 1.05, .8, .85, shut='lr', **w); A['R0'].door(7.6, 1.1, 2.0, **o); A['R1'].window(2.0, 1.05, .8, .85, shut='r', **w); A['R1'].door(5.0, 1.1, 2.0, **o); A['L0'].window(4.5, 1.05, .8, .85, shut='lr', **w); A['L0'].window(10.5, 1.05, .8, .85, shut='l', **w); A['L1'].window(3.0, 1.05, .8, .85, shut='lr', **w); A['L1'].window(8.6, 1.05, .8, .85, shut='c', **w); A['Z'].window(2.1, 1.1, .7, .8, shut='lr', **w); A['A'].window(2.1, 1.1, .7, .8, shut='c', **w)
        ground(-6.9, -6.1, 2.35, 1.75); A.build(); cwall((-6.7, 1.75), (-6.7, -6), (-5.4, -6)); gate((-5.2, -6), (-3.2, -6)); cwall((-3, -6), (2.35, -6)); garden(-.4, -4.1, 3.6, 2.4); oven(-5.3, -.4, .85, 0); m = 1.95/2.15; slope(*[(4.5+k, y, 2.6+1.95-k*m) for y, k in ((-4.9, 2.76), (-2.0, 2.76), (-2.0, .5), (-4.9, .5))], .5, color=NEW, cell=1.5, lump=.02, hem=.05)
def earth_two(v):                       # the children stay, and the wing in the middle cuts the yard in two
    o = dict(WOOD, step=None); w = WOOD; D, H, T = 4.4, 2.56, 1.9; m = T/(D/2); kw = dict(th=.38, cell=1.7, lump=.1, hem=.1)
    if v == 3:                          # the long wing goes along one side, so one yard is behind the other
        A = Wings([(-5.2, -7.4), (-5.2, 7.4)]); B = Wings([(-3, .5), (6.6, .5)], butt=(1, 0)); [A['R0'].door(y, 1.1, 2.0, **o) for y in (3.4, 11.8)]; [A['R0'].window(y, 1.05, .8, .85, shut=q, **w) for y, q in ((1.5, 'r'), (13.6, 'l'))]; [A['L0'].window(y, 1.05, .8, .85, shut='lr', **w) for y in (3, 8.2, 12.4)]; A['A'].window(2.2, 1.1, .7, .8, shut='lr', **w); B['R0'].door(2.2, 1.1, 2.0, **o); B['R0'].window(5.4, 1.05, .8, .85, shut='lr', **w); B['L0'].door(7.0, 1.1, 2.0, **o); B['L0'].window(3.4, 1.05, .8, .85, shut='r', **w); B['Z'].window(2.2, 1.1, .7, .8, shut='c', **w)
        ground(-3, -7.3, 6.6, -1.7); ground(-3, 2.7, 6.6, 7.3); A.build(); [B[k].build() and foot(B[k]) for k in ('R0', 'L0', 'Z')]; q = B['Z']; gable_wall(q.P(0, H), q.u, D, T, 'earth'); wing_roof(-3, 6.6, .5, D, H, m, (-5.2, D/2), 1, .5, .55, high=.24, **kw, **FIELD)
        cwall((-3, -7.2), (-.6, -7.2)); gate((-.4, -7.2), (1.7, -7.2)); cwall((1.9, -7.2), (6.4, -7.2), (6.4, -1.7)); cwall((-3, 7.2), (6.4, 7.2), (6.4, 5.6)); gate((6.4, 5.4), (6.4, 3.5)); cwall((6.4, 3.3), (6.4, 2.7)); draw_well(4.0, -4.6, .9); hay(4.4, 6.0, .85); oven(-.2, 5.9, .75, -PI/2); return
    yb, xs, ye, s = ((4.4, .2, -6.5, -1), (-4.5, -.3, 6.4, 1), (4.4, 1.9, -5.4, -1))[v]; X = 7.5; A = Wings([(-X, yb), (X, yb)]) if v != 2 else None; L = Wings([(-X, yb), (xs, yb)], butt=(0, 1)) if v == 2 else A; R_ = Wings([(xs, yb), (X+.2, yb)], butt=(1, 0), roof=RIVER) if v == 2 else A
    yi = yb+s*D/2; B = Wings([(xs, yi), (xs, ye)], butt=(1, 0)); f, k = ('R0', 'L0') if s < 0 else ('L0', 'R0')      # f: the wall on the yards
    def on(x): W_ = L if x < xs else R_; a = W_.S[f]; return a, ((V((x, a.o.y, 0))-a.o).dot(a.u))      # a place on the wall of the yards
    def back(x): W_ = L if x < xs else R_; a = W_.S[k]; return a, ((V((x, a.o.y, 0))-a.o).dot(a.u))
    for x in ((-3.9, 4.6), (-3.5, 3.1), (-3.9, 5.4))[v]: a, q = on(x); a.door(q, 1.1, 2.0, **o)
    for x, sh in () if v == 1 else ((-6.0, 'lr'), (6.4 if v != 2 else 7.0, 'r')): a, q = on(x); a.window(q, 1.05, .8, .85, shut=sh, **w)
    if v == 1:
        for x in (-5.6, 5.6): a, q = back(x); wide_door(a, q, 2.2, 2.25)
        [L[f].holes.append((on(x)[1]-1.1, 0, 2.2, 2.25, 'dark')) for x in (-5.6, 5.6)]; [bar(L[f].P, on(x)[1]-1.4, on(x)[1]+1.4, 2.37, h=.26) for x in (-5.6, 5.6)]; [L[k].window(back(x)[1], 1.05, .8, .85, shut='lr', **w) for x in (-2.6, .2, 2.8)]
    else: [back(x)[0].window(back(x)[1], 1.05, .8, .85, shut=q, **w) for x, q in ((-5, 'lr'), (-1.2, 'l'), (4.2, 'lr'))]
    L['A'].window(2.2, 1.1, .7, .8, shut='c', **w); R_['Z'].window(2.2, 1.1, .7, .8, shut='lr', **w); l = abs(ye-yi); [B[q].door(l*a, 1.1, 2.0, **o) for q, a in (('R0', .3), ('L0', .62))]; [B[q].window(l*a, 1.05, .8, .85, shut='r', **w) for q, a in (('R0', .68), ('L0', .28))]; B['Z'].window(2.2, 1.1, .7, .8, shut='lr', **w)
    for a, b in ((-X, xs-D/2), (xs+D/2, X)): ground(a, min(yi, ye), b, max(yi, ye))
    (A.build() if A else (L.build(), R_.build())); [B[q].build() and foot(B[q]) for q in ('R0', 'L0', 'Z')]; q = B['Z']; gable_wall(q.P(0, H), q.u, D, T, 'earth'); wing_roof(0, ye, -xs, D, H, m, (yb, D/2), s, .5, .55, turn=True, high=.24, **kw, **FIELD)
    ya = ye-s*.25; xa, xb = xs-D/2, xs+D/2
    if v == 1: cwall((-X+.2, yi), (-X+.2, ya), (xa, ya)); cwall((xb, ya), (X-.2, ya), (X-.2, yi)); draw_well(-4.7, 2.6, .85); hay(5.6, 4.6, 1.0); poles(5.0, 1.2, 3.2, 6, .1)
    else:
        for a, b, g in ((-X+.2, xa, -4.9), (xb, X-.2, 5.0 if v == 0 else 5.6)): cwall((a, ya), (g-1.2, ya)); gate((g-1.0, ya), (g+1.0, ya)); cwall((g+1.2, ya), (b, ya))
        cwall((-X+.2, yi), (-X+.2, ya)); cwall((X-.2, ya), (X-.2, yi)); draw_well(-5.0, -1.4, .85); draw_well(5.2, -1.2, .85, .5) if v == 0 else (garden(5.8, -2.8, 2.4, 2.6), oven(-1.9, -3.7, .7, PI))
def earth_dead(v):                      # some of the family left. Without a roof, the rain takes the earth walls away
    o = dict(WOOD, step=None); w = WOOD
    if v == 0:
        A = Wings([(-4.8, -6.4), (-4.8, 6.5)]); A['R0'].door(4.0, 1.1, 2.0, **o); A['R0'].window(6.2, 1.05, .8, .85, shut='r', **w); A['R0'].door(1.6, 1.0, 2.0, **o); A['L0'].window(3.2, 1.05, .8, .85, shut='lr', **w); A['L0'].window(9.2, 1.05, .8, .85, shut='l', **w); A['A'].window(2.2, 1.1, .7, .8, shut='lr', **w); A['Z'].window(2.2, 1.1, .7, .8, shut='c', **w); ground(-2.6, -6.3, 6.8, 6.5); A.build()
        ruin((-2.6, 6.2, 2.5), (.4, 6.2, 1.9), (2.2, 6.2, 2.2), (4.6, 6.2, 1.1), (6.6, 6.2, .8), (6.6, 4.2, 1.5), (6.6, 2.2, .5)); ruin((-2.6, 2.2, 2.3), (-.9, 2.2, 1.7)); ruin((.3, 2.2, 1.2), (2.4, 2.2, .5)); ruin((3.6, 2.2, .7), (5.0, 2.2, .3)); ruin((1.9, 5.9, 1.5), (1.9, 3.6, .5)); heap(3.6, 4.1, 1.3, .55); heap(-.6, 4.6, .9, .4); heap(6.0, 3.1, .8, .4); poles(.2, 3.4, 2.8, 3, .5); weeds((1.2, 5.2), (4.6, 5.4), (5.4, 2.9), (2.9, 3.0), (-1.9, 3.3))
        cwall((-2.6, -6.2), (.2, -6.2)); gate((.4, -6.2), (2.4, -6.2)); cwall((2.6, -6.2), (6.6, -6.2), (6.6, -1.4)); ruin((6.6, -1.4, 1.2), (6.6, 2.2, .4)); draw_well(3.4, -2.6, .9)
    if v == 1:                          # the poles of the roof still stand on a part of the dead wing
        A = Wings([(-6.8, 4.3), (6.8, 4.3)], roof=RIVER); A['R0'].door(2.0, 1.1, 2.0, **o); A['R0'].window(4.4, 1.05, .8, .85, shut='lr', **w); A['R0'].door(6.6, 1.1, 2.0, **o); A['L0'].window(3.4, 1.05, .8, .85, shut='lr', **w); A['L0'].window(9.8, 1.05, .8, .85, shut='r', **w); A['A'].window(2.2, 1.1, .7, .8, shut='lr', **w); A['Z'].window(2.2, 1.1, .7, .8, shut='c', **w); ground(-6.8, -6.4, 6.8, 2.1); A.build()
        ruin((6.6, 2.1, 2.5), (6.6, -1.6, 2.35), (6.6, -3.4, 1.4), (6.6, -6.2, .9), (4.6, -6.2, 1.5), (2.6, -6.2, .5)); ruin((2.6, 2.1, 2.45), (2.6, .4, 2.4)); ruin((2.6, -.7, 2.2), (2.6, -2.4, 1.3)); ruin((2.6, -3.6, .6), (2.6, -5.2, .3)); ruin((3.0, -1.9, 2.0), (5.0, -1.9, 1.2)); z = 2.42
        for y in (1.5, .2, -1.2): [beam((4.6+q*2.35, y, z-.1), (4.6, y+.04, z+1.85), .12, .12, 'bark') for q in (-1, 1)]; y < 1 and beam((2.5, y, z), (6.7, y, z), .12, .12, 'bark')
        beam((4.6, 1.9, z+1.82), (4.6, -1.5, z+1.78), .13, .13, 'bark'); beam((3.3, .9, z+.72), (3.3, -1.5, z+.66), .09, .09, 'bark'); beam((5.7, 1.3, z+.95), (5.7, -.9, z+.9), .09, .09, 'bark'); beam((3.4, -3.0, .1), (5.6, -4.6, .9), .13, .13, 'bark'); beam((4.9, -2.4, .1), (4.1, -4.9, .2), .13, .13, 'bark'); heap(4.9, -4.0, 1.2, .5); heap(3.5, -5.3, .7, .35); weeds((3.4, -2.6), (5.8, -3.2), (4.2, -5.6), (5.9, -5.4))
        cwall((-6.6, 2.1), (-6.6, -6.2), (-4.2, -6.2)); gate((-4.0, -6.2), (-2.0, -6.2)); cwall((-1.8, -6.2), (2.4, -6.2)); hay(-5.0, -4.2, .8); oven(.6, -4.2, .75, PI/2)
    if v == 2:                          # the family grows beans between the old walls
        A = Wings([(-6.8, -4.3), (6.8, -4.3)]); through(A, 'R0', 'L0', 8.6, 5.0, 2.3); A['R0'].window(2.0, 1.05, .8, .85, shut='lr', **w); A['R0'].window(5.2, 1.05, .8, .85, shut='r', **w); A['R0'].window(11.8, 1.05, .8, .85, shut='c', **w); A['L0'].door(1.8, 1.1, 2.0, **o); A['L0'].door(8.2, 1.1, 2.0, **o); A['L0'].window(11.0, 1.05, .8, .85, shut='l', **w); A['A'].window(2.2, 1.1, .7, .8, shut='c', **w); A['Z'].window(2.2, 1.1, .7, .8, shut='lr', **w); ground(-6.8, -2.1, 6.8, 6.4); A.build()
        ruin((-6.6, -2.1, 2.3), (-6.6, .8, 1.5), (-6.6, 3.4, 1.9), (-6.6, 6.2, 1.0), (-4.4, 6.2, 1.3), (-2.6, 6.2, .5)); ruin((-2.6, -2.1, 2.1), (-2.6, -.6, 1.2)); ruin((-2.6, .6, .8), (-2.6, 2.4, .9), (-2.6, 4.6, .35)); garden(-4.6, 2.7, 2.8, 5.0, 5); heap(-4.9, -.9, .8, .35); weeds((-3.2, 5.6), (-6.0, .1), (-3.2, -1.2))
        cwall((6.6, -2.1), (6.6, 6.2), (-2.4, 6.2)); shed((6.35, 5.8), (6.35, 2.2), 2.0, 2.2, 1.8); draw_well(1.2, 2.4, .9, .3)
    if v == 3:                          # the rain took almost all of it, and the wall of the yard too
        A = Wings([(4.7, -6.6), (4.7, 6.2)], 4.3, 2.5, 1.8); A['L0'].door(3.6, 1.1, 2.0, **o); A['L0'].window(6.0, 1.05, .8, .85, shut='lr', **w); A['L0'].door(9.0, 1.1, 2.0, **o); A['R0'].window(3.4, 1.05, .8, .85, shut='r', **w); A['R0'].window(9.0, 1.05, .8, .85, shut='lr', **w); A['A'].window(2.1, 1.1, .7, .8, shut='lr', **w); A['Z'].window(2.1, 1.1, .7, .8, shut='c', **w); ground(-6.8, -6.4, 2.5, 6.2); A.build()
        ruin((2.5, 5.9, 1.7), (.2, 5.9, .7), (-3.0, 5.9, .9), (-5.0, 5.9, .25)); ruin((2.5, 1.8, 1.1), (1.2, 1.8, .4)); ruin((-2.6, 1.8, .5), (-4.6, 1.8, .2)); ruin((-6.5, 5.0, .7), (-6.5, 2.4, .3)); [heap(*q) for q in ((-1.2, 3.9, 1.7, .6), (-4.4, 3.4, 1.4, .5), (1.2, 4.0, .9, .45), (-6.1, .4, .9, .35))]; beam((-.2, 2.6, .12), (2.4, 4.9, .5), .13, .13, 'bark'); weeds((-3, 5.1), (-2.7, 2.6), (.2, 3.1), (-5.6, 4.4), (-5.4, 1.4), (1.9, 2.7), (-6.0, -1.2))
        ruin((-6.5, -1.6, .5), (-6.5, -3.6, 1.1)); cwall((-6.5, -3.6), (-6.5, -6.2), (-4.0, -6.2)); gate((-3.8, -6.2), (-1.8, -6.2)); cwall((-1.6, -6.2), (2.5, -6.2)); draw_well(-3.2, -2.6, .9, .2); hay(.6, -4.6, .9)
def earth_rich(v):                      # the mill family. Four wings close the yard, with one gate, and the high part is the store for the flour
    F = 2.8; o = dict(WOOD, step=None); w = WOOD; D, H, T = 4.2, 2.7, 1.85; X, Y = 6.9, 6.4; lv = dict(mat='leavesfield', edge='wood'); b = lambda W_, zs: [leafrow(q.P, -.1, q.w+.1, z, e=.12, h=.46, **lv) for q in W_.values() for z in zs]
    g = D/2+.35; tall = dict(EARTH); tall.pop('mat'); slit = lambda s_, *xs: [s_.window(x, 1.5, .4, .55, side=True, **w) for x in xs]      # only small holes look outside
    def block(x0, y0, x1, y1, h, zs=()): S = body(x0, y0, x1, y1, h, 'earth', **tall); b(S, zs); return S
    def close(S, skip=''): [(S[k].build(), foot(S[k])) for k in S if k not in skip]
    def gatehouse(x, h=5.4, wd=4.6, ry=1):
        S = block(x-wd/2, -Y-g, x+wd/2, -Y+g, h, (F+.45, h-.55)); wide_door(S['F'], wd/2, 2.6, 2.85); S['B'].holes.append((wd/2-1.3, 0, 2.6, 2.85, 'dark')); bar(S['B'].P, wd/2-1.6, wd/2+1.6, 2.98, h=.28); S['F'].window(wd/2, F+1.05, .7, .7, shut='lr', **w); S['B'].window(wd/2, F+1.05, .7, .7, shut='l', **w); close(S)
        if ry: gable((x, -Y, h), 2*g, wd, 1.9, PI/2, over=.5, eave=.5, th=.36, cell=1.5, lump=.1, hem=.08, **FIELD); [gable_wall((x+q*-wd/2, -Y-q*g, h), (q, 0, 0), wd, 1.9, 'earth') for q in (1, -1)]
        else: hip(x, -Y, wd, 2*g, h, 2.0, .55, **FIELD)
    def doors(W_, k, *xs): [W_[k].door(x, 1.1, 2.05, **o) for x in xs]
    wn = lambda s_, z, *xs: [s_.window(x, z, .8, .9, shut='lr', **w) for x in xs]
    if v == 0:                          # two floors at the back
        gatehouse(0); S = block(-4.9, Y-g, 4.9, Y+g, 2*F+.2, (F-.35, 2*F-.35)); S['F'].door(4.9, 1.3, 2.15, **o); wn(S['F'], 1.05, 2.2, 7.6); wn(S['F'], F+.95, 1.6, 4.9, 8.2); wn(S['B'], F+.95, 2.4, 7.4); slit(S['B'], 4.9); wn(S['R'], F+.9, g); wn(S['L'], F+.9, g); close(S); rushes(-4.9, Y-g, 4.9, Y+g, 2*F+.2, 2.1, 0, mat='earth', over=.5, eave=.5, roof=FIELD)
        for s_ in (-1, 1):
            W_ = Wings([(s_*2.3, -Y), (s_*X, -Y), (s_*X, Y), (s_*4.9, Y)], D, H, T, butt=(1, 1)); q, u_ = ('L', 'R') if s_ > 0 else ('R', 'L'); doors(W_, q+'1', 2.4, 6.2); wn(W_[q+'1'], 1.05, 4.3); slit(W_[u_+'1'], 4, 8.4, 12.8); slit(W_[u_+'0'], 3.4); W_.build()
        draw_well(0, -.6, 1.05); ground(-X+D/2, -Y+D/2, X-D/2, Y-D/2)
    if v == 1:                          # a tower of four floors at a corner
        h = 4*F; S = block(-X-g, Y-g, -X+g, Y+g, h, (2*F-.35, 3*F-.35, h-.55)); [wn(S[k], i*F+.95, g) for k in 'FR' for i in (2, 3)]; [wn(S[k], i*F+.95, g) for k in 'BL' for i in (1, 3)]; slit(S['B'], g); close(S); hip(-X, Y, 2*g, 2*g, h, 2.5, .6, **FIELD)
        gatehouse(1.2, 5.2); A = Wings([(-X, Y-g), (-X, -Y), (1.2-2.3, -Y)], D, H, T, butt=(1, 1)); C = Wings([(1.2+2.3, -Y), (X, -Y), (X, Y), (-X+g, Y)], D, H, T, butt=(1, 1), roof=FIELD); doors(A, 'L0', 2.4, 6.0); wn(A['L0'], 1.05, 4.2); slit(A['R0'], 3, 7.4); slit(A['R1'], 3.6); doors(C, 'L1', 2.2, 6.4); wn(C['L1'], 1.05, 4.4); doors(C, 'L2', 2.6); wn(C['L2'], 1.05, 5.4); slit(C['R1'], 3.4, 9.0); slit(C['R2'], 3.4, 8.0); slit(C['R0'], 2.6); A.build(); C.build(); ground(-X+D/2, -Y+D/2, X-D/2, Y-D/2); draw_well(1.6, 1.0, 1.05, .5); hay(-3.2, -2.9, .9)
    if v == 2:                          # one long side has two floors
        gatehouse(-1.6, 5.2, ry=0); S = block(X-g, -Y-g, X+g, Y+g, 2*F+.1, (F-.35, 2*F-.45)); wn(S['L'], F+.95, 2.9, 6.6, 10.6); S['L'].door(5.0, 1.2, 2.1, **o); S['L'].door(9.4, 1.1, 2.05, **o); wn(S['L'], 1.05, 7.2); wn(S['R'], F+.95, 3.2, 7.6, 12.2); slit(S['R'], 5.4, 9.8); wn(S['F'], F+.95, g); wn(S['B'], F+.95, g); close(S); rushes(X-g, -Y-g, X+g, Y+g, 2*F+.1, 2.1, 1, mat='earth', over=.5, eave=.5, roof=FIELD); q = S['B']; hatch(q.P, q.M, g, 2*F+.5, .9, 1.0, 'wood'); hoist(q.P, g, 2*F+1.85, 1.4, 2.6)
        A = Wings([(X-g, Y), (-X, Y), (-X, -Y), (-1.6-2.3, -Y)], D, H, T, butt=(1, 1)); C = Wings([(-1.6+2.3, -Y), (X-g, -Y)], D, H, T, butt=(1, 1)); doors(A, 'L1', 2.2, 6.6); wn(A['L1'], 1.05, 4.4); doors(A, 'L0', 4.4); wn(A['L0'], 1.05, 1.8, 7.0); slit(A['R0'], 3, 7.6); slit(A['R1'], 4, 9); slit(C['R0'], 2.0); A.build(); C.build(); ground(-X+D/2, -Y+D/2, X-g, Y-D/2); draw_well(-.4, .6, 1.05, .2)
    if v == 3:                          # the store stands in the middle of the back, three floors high, and the gate has no house
        h = 3*F; S = block(-2.6, Y-g-.3, 2.6, Y+g+.3, h, (F-.35, 2*F-.35, h-.55)); S['F'].door(2.6, 1.4, 2.2, **o); [wn(S[k], i*F+.95, 1.5, 3.7) for k in 'FB' for i in (1, 2)]; [wn(S[k], 2*F+.95, g+.3) for k in 'LR']; q = S['B']; slit(q, 2.6); close(S); rushes(-2.6, Y-g-.3, 2.6, Y+g+.3, h, 2.7, 1, mat='earth', over=.55, eave=.5, roof=FIELD); q = S['F']; hatch(q.P, q.M, 2.6, h+.5, 1.0, 1.15, 'wood'); hoist(q.P, 2.6, h+2.0, 1.5, 4.4)
        for s_ in (-1, 1):
            W_ = Wings([(s_*1.9+.9, -Y), (s_*X, -Y), (s_*X, Y), (s_*2.6, Y)], D, H, T, butt=(0, 1), roof=FIELD if s_ < 0 else RIVER); q, u_ = ('L', 'R') if s_ > 0 else ('R', 'L'); doors(W_, q+'1', 2.0, 6.4); wn(W_[q+'1'], 1.05, 4.2); wn(W_[q+'2'], 1.05, 1.2); slit(W_[u_+'1'], 4, 8.4, 12.8); slit(W_[u_+'0'], 2.6); slit(W_[u_+'2'], 2.6); W_.build()
        gy = -Y-D/2+.35; gate((-.72, gy), (2.52, gy), 2.85, leaf=2.35); P = at((-1, gy, 0), (1, 0, 0))[0]; beam(P(0, 3.0), P(3.8, 3.0), .5, .3, 'woodlight'); leafrow(P, 0, 3.8, 2.5, e=.31, h=.4, **lv); ground(-X+D/2, -Y+D/2, X-D/2, Y-D/2); ground(-1, -Y-D/2, 2.8, -Y+D/2); draw_well(-2.0, -.8, 1.05, .3); goods(1.9, 2.6, 'ss')
# ---------- Varagne, the cities. The same earth, but wall to wall on the street, with the yard behind
def town(x0, y0, x1, y1, h, z=0, **k): return body(x0, y0, x1, y1, h, **{**EARTH, **k}, z=z)
def shut_up(S, skip=''): [(S[k].build(), foot(S[k])) for k in S if k not in skip]
def straw_on(x0, y0, x1, y1, h, rise, ry=0, roof=FIELD, over=.12, eave=.45, **k): rushes(x0, y0, x1, y1, h, rise, ry, mat='earth', over=over, eave=eave, roof=roof, **k)
def pole_ends(S, x0, x1, z, step=.95):  # the poles of the floor come out of the wall
    n = max(1, round((x1-x0)/step)); [beam(S.P(x0+(x1-x0)*i/n, z, -.1), S.P(x0+(x1-x0)*i/n, z+rnd.uniform(-.03, .03), rnd.uniform(.16, .26)), .15, .15, 'bark') for i in range(n+1)]
def cloth(P, x0, x1, z0, z1, e=0, sag=.12, mat='linen'):     # a piece of linen. P: a place along x, height z, e out of it
    n = max(2, round((x1-x0)/.8)); G = [[P(x0+(x1-x0)*i/n, z1+(z0-z1)*j/2-(0 if j else sag*math.sin(PI*i/n)), e+rnd.uniform(-.06, .06)*j) for i in range(n+1)] for j in range(3)]
    o = (G[0][-1]-G[0][0]).cross(G[0][0]-G[2][0]).normalized()*.04
    for a, b in zip(G, G[1:]):
        for i in range(n): q = (b[i], b[i+1], a[i+1], a[i]); t = tone(.84, 1, .01); face(mat, [c+o for c in q], t); face(mat, [c-o for c in q[::-1]], t)
def line_of(a, b, pieces, h=2.1, posts=(1, 1)): # linen on a rope between two posts
    a, b, u, M, l = line(a, b); P = at(a, u)[0]; [beam(P(x, 0), P(x, h+.1), .12, .12, 'bark') for x, q in ((0, posts[0]), (l, posts[1])) if q]; beam(P(0, h), P(l, h), .04, .04, 'rope', ends=False); [cloth(P, x0*l, x1*l, d, h-.01, 0, .05) for x0, x1, d in pieces]
def frame_of(a, b, h=1.5):              # a long frame that stretches the wet cloth
    a, b, u, M, l = line(a, b); P = at(a, u)[0]; n = max(1, round(l/1.7)); [(beam(P(l*i/n, 0), P(l*i/n, h+.12), .12, .12, 'bark'), beam(P(l*i/n, 0, .55), P(l*i/n, h*.7, .03), .09, .09, 'bark')) for i in range(n+1)]; [beam(P(-.1, z), P(l+.1, z), .09, .1, 'woodlight') for z in (.38, h)]; cloth(P, .08, l-.08, .42, h-.05, .0, .0)
def city_narrow(v):                     # one room behind the other, because the poles are only 4 m long. A door at each end
    o = dict(WOOD, step=None); w = WOOD; X, Y = 2.1, 5
    if v == 0:
        S = town(-X, -Y, X, Y, 2.9); F, B = S['F'], S['B']; F.door(1.35, 1.05, 2.05, **o); F.window(3.05, 1.2, .6, .7, shut='lr', **w); B.door(2.7, 1.0, 2.0, **o); B.window(1.2, 1.2, .55, .65, shut='c', **w); shut_up(S); straw_on(-X, -Y, X, Y, 2.9, 1.95, 1, over=.5, eave=.14); hatch(F.P, F.M, X, 3.3, .8, .85, 'wood')
    if v == 1:                          # the room on the street has a second floor
        S = town(-X, -Y, X, -.6, 5.0); T = town(-X, -.6, X, Y, 2.6); F, B = S['F'], T['B']; F.door(2.95, 1.05, 2.05, **o); F.window(1.2, 1.2, .6, .7, shut='c', **w); [F.window(x, 3.5, .65, .8, shut=q, **w) for x, q in ((1.15, 'l'), (2.95, 'lr'))]; pole_ends(F, .35, 3.85, 2.75, .8); B.door(1.4, 1.0, 1.95, **o); shut_up(S); shut_up(T, 'F'); straw_on(-X, -Y, X, -.6, 5.0, 1.85, 1, over=(.5, .25), eave=.14); straw_on(-X, -.6, X, Y, 2.6, 1.75, 1, RIVER, over=(-.05, .5), eave=.14, walls='b')
    if v == 2:                          # the roof of the front room turns its long side to the street
        r = 1.95; m = r/2.2; S = town(-X, -Y, X, -.6, 3.0); T = town(-X, -.6, X, Y, 3.0); F, B = S['F'], T['B']; F.door(X, 1.1, 2.05, **o); [F.window(x, 1.25, .5, .65, shut=q, **w) for x, q in ((.75, 'r'), (3.45, 'l'))]; B.door(1.3, 1.0, 2.0, **o); B.window(3.0, 1.2, .6, .7, shut='lr', **w); shut_up(S, 'B'); shut_up(T, 'F'); straw_on(-X, -Y, X, -.6, 3.0, r, roof=RIVER); wing_roof(-.6, Y, 0, 2*X, 3.0, m, (-2.8, 2.2), 1, .5, .14, th=.36, turn=True, high=.22, cell=1.4, lump=.1, hem=.08, **RIVER); gable_wall((X, Y, 3.0), (-1, 0, 0), 2*X, m*X, 'earth'); q = F.P; box('woodlight', q(3.4, .42, .35), (1.1, .36, .08)); [box('earth', q(a, 0, .35), (.2, .32, .42)) for a in (3.0, 3.8)]
    if v == 3:                          # a small trade: the window on the street is a counter. The family paid for half of a new roof
        S = town(-X, -Y, X, Y, 2.85); F, B = S['F'], S['B']; F.door(.95, 1.0, 2.0, **o); F.window(2.75, 1.0, 1.6, 1.05, **w); B.door(X, 1.0, 2.0, **o); shut_up(S); straw_on(-X, -Y, X, .3, 2.85, 1.9, 1, over=(.45, 0), eave=.14, walls='a'); straw_on(-X, .3, X, Y, 2.85, 1.9, 1, RIVER, over=(0, .5), eave=.14, walls='b'); P = F.P; box('woodlight', P(2.75, .92, .3), (1.8, .62, .09), F.M); [beam(P(a, .5, .04), P(a, .92, .5), .1, .1) for a in (2.1, 3.4)]; [beam(P(a, 1.3, .02), P(a, 1.98, 1.0), .09, .09) for a in (1.95, 3.55)]
        a, b, c, d = P(1.85, 2.05, 1.15), P(3.7, 2.05, 1.15), P(3.7, 2.55, 0), P(1.85, 2.55, 0); slope(a, b, c, d, .2, cell=1, lump=.03, hem=.05, **FIELD); sack(P(3.7, 0, .5).x, P(0, 0, .5).y); cask(P(3.0, 0, .55).x, P(0, 0, .55).y)
def city_normal(v):                     # the house of the villages, turned around: one wing stands on the street, and a gate goes through it to the yard
    o = dict(WOOD, step=None); w = WOOD; X, y0, y1, yb, F, H = 4.25, -6.5, -2.1, 6.5, 2.75, 5.45
    if v == 0:
        S = town(-X, y0, X, y1, H); f, b = S['F'], S['B']; through(S, 'F', 'B', 6.3, 2.2, 2.3, 2.25); f.door(1.5, 1.1, 2.05, **o); f.window(3.5, 1.2, .6, .7, shut='c', **w); [f.window(x, F+.9, .7, .85, shut=q, **w) for x, q in ((1.5, 'lr'), (4.2, 'l'), (6.9, 'lr'))]; b.window(2.2, F+.9, .7, .85, shut='lr', **w); pole_ends(f, .5, 8.0, F-.02); shut_up(S); straw_on(-X, y0, X, y1, H, 1.95)
        W_ = Wings([(-X+2.1, y1), (-X+2.1, yb)], 4.2, 2.5, 1.75, butt=(1, 0), eave=(.5, .14)); W_['R0'].door(1.6, 1.1, 2.0, **o); W_['R0'].window(3.7, 1.05, .75, .8, shut='lr', **w); W_['R0'].door(6.2, 1.1, 2.0, **o); W_['Z'].window(2.1, 1.1, .65, .7, shut='c', **w); ground(-.05, y1, X, yb); W_.build(); cwall((X-.2, y1), (X-.2, yb-.2), (-.05, yb-.2), h=1.9); draw_well(2.5, 2.2, .9, .3)
    if v == 1:                          # two gables on the street: each roof needs only short poles. The gate is below the smaller one
        S = town(-X, y0, .1, -1.4, H+.1); T = town(.1, y0+.3, X, y1, H-.45); f, g = S['F'], T['F']; through(T, 'F', 'B', 2.1, 2.05, 2.4, 2.3); f.door(3.1, 1.1, 2.05, **o); f.window(1.2, 1.2, .65, .7, shut='lr', **w); [f.window(x, F+.9, .65, .85, shut=q, **w) for x, q in ((1.3, 'lr'), (3.1, 'r'))]; g.window(2.1, F+.75, .7, .8, shut='lr', **w); T['B'].window(2.05, F+.75, .7, .8, shut='l', **w); pole_ends(f, .4, 4.0, F, .9); shut_up(S); shut_up(T, 'L'); straw_on(-X, y0, .1, -1.4, H+.1, 1.95, 1, over=(.45, .3), eave=.14); straw_on(.1, y0+.3, X, y1, H-.45, 1.9, 1, RIVER, over=(.4, .4), eave=.1); hatch(f.P, f.M, 2.17, H+.5, .75, .85, 'wood')
        W_ = Wings([(-X+2.1, -1.4), (-X+2.1, yb)], 4.2, 2.5, 1.75, butt=(1, 0), eave=(.5, .14)); W_['R0'].door(2.0, 1.1, 2.0, **o); W_['R0'].window(4.3, 1.05, .75, .8, shut='l', **w); W_['R0'].door(6.3, 1.0, 2.0, **o); ground(-.05, y1, X, yb); W_.build(); cwall((X-.2, y1), (X-.2, yb-.2), (2.3, yb-.2), h=1.9); gate((2.1, yb-.2), (.25, yb-.2), 1.9); shed((X-.4, 5.6), (X-.4, 1.0), 1.9, 2.3, 1.85); oven(1.0, -.6, .7, PI/2)
    if v == 2:                          # a corner of two streets: both wings have two floors, and a floor of wood goes along the yard
        W_ = Wings([(-X, -4.3), (X-2.15, -4.3), (X-2.15, yb-.6)], 4.3, H, 1.9, eave=(.45, .5), over=.3, roof=RIVER); through(W_, 'R0', 'L0', 2.3, 1.9, 2.3, 2.25); a, b, c, d = W_['R0'], W_['R1'], W_['L1'], W_['L0']; a.door(6.6, 1.1, 2.05, **o); a.window(4.7, 1.2, .6, .7, shut='c', **w); [a.window(x, F+.9, .7, .85, shut=q, **w) for x, q in ((1.6, 'l'), (4.2, 'lr'), (6.8, 'r'))]; [b.window(x, F+.9, .7, .85, shut=q, **w) for x, q in ((2.2, 'lr'), (5.4, 'l'), (9.2, 'lr'))]; b.window(3.4, 1.2, .6, .7, shut='lr', **w); wide_door(b, 7.6, 2.0, 2.2)
        l = c.w; [c.door(x, 1.0, 1.95, z=z, **o) for x, z in ((2.0, 0), (5.8, 0), (1.6, F), (5.2, F))]; c.window(4.0, 1.1, .7, .75, shut='l', **w); c.window(3.4, F+.9, .65, .8, shut='lr', **w); d.window(2.0, F+.9, .7, .85, shut='lr', **w); pole_ends(a, .4, 8.1, F-.02); W_['Z'].window(2.1, F+.9, .7, .8, shut='c', **w); ground(-X, y1, -.05, yb-.7); W_.build(); gallery(c, .3, l-.2, F, 1.05); P = c.P
        q = c.P(0, 0, 0); [beam(P(.2+a_, .1, 2.9), P(.2+a_, F, 1.05), .1, .18, 'woodlight') for a_ in (0, .8)]; [beam(P(.2, .1+(F-.1)*i/9, 2.9-1.85*i/9), P(1.0, .1+(F-.1)*i/9, 2.9-1.85*i/9), .22, .06, 'woodlight') for i in range(1, 9)]; cwall((-X+.2, -2.1), (-X+.2, yb-.8), (-.05, yb-.8), h=1.9); draw_well(-2.8, .2, .85, .8)
    if v == 3:                          # the family builds in steps: only one half has its second floor
        S = town(-X, y0, .3, y1, H); T = town(.3, y0, X, y1, 2.95); f, g = S['F'], T['F']; through(T, 'F', 'B', 2.0, 1.95, 2.4, 2.35); f.door(3.3, 1.1, 2.05, **o); f.window(1.4, 1.2, .65, .7, shut='lr', **w); [f.window(x, F+.9, .7, .85, shut=q, **w) for x, q in ((1.2, 'l'), (3.3, 'lr'))]; S['B'].window(1.1, F+.9, .6, .8, shut='c', **w); pole_ends(f, .4, 4.2, F, .95); shut_up(S); shut_up(T, 'L'); straw_on(-X, y0, .3, y1, H, 1.95, over=(.12, .4)); straw_on(.3, y0, X, y1, 2.95, 1.95, roof=RIVER, over=(-.05, .12), walls='b')
        W_ = Wings([(-X+2.1, y1), (-X+2.1, 4.4)], 4.2, 2.5, 1.75, butt=(1, 0), eave=(.5, .14), roof=RIVER); W_['R0'].door(1.9, 1.1, 2.0, **o); W_['R0'].window(4.4, 1.05, .75, .8, shut='lr', **w); W_['Z'].door(2.1, 1.0, 1.95, **o); ground(-.05, y1, X, yb); ground(-X, 4.4, -.05, yb); W_.build(); cwall((X-.2, y1), (X-.2, yb-.2), (-X+.2, yb-.2), (-X+.2, 4.4), h=1.9); garden(2.3, 3.6, 2.6, 4.0, 4); poles(2.1, -.9, 3.0, 6, .1)
def city_weavers(v):                    # the looms stand on the upper floor, in the light. The middle wing makes two yards: one to dry the cloth, and one for the family
    o = dict(WOOD, step=None); w = WOOD; X, y0, y1, yb, F, H, r = 7.0, -6.5, -2.1, 6.9, 2.8, 5.6, 1.95; m = r/2.2; loom = lambda s_, *xs, sh='': [s_.window(x, F+.75, .85, 1.35, shut=sh, **w) for x in xs]
    S = town(-X, y0, X, y1, H); f, b = S['F'], S['B']; B_ = lambda x: X-x; ya = yb-.2
    def yards(xa, xb, left=None, right=None):
        for a, c, g in ((-X+.2, xa, left), (xb, X-.2, right)):
            if g is None: cwall((a, ya), (c, ya), h=1.9)
            else: cwall((a, ya), (g-1.2, ya), h=1.9); gate((g+1.0, ya), (g-1.0, ya), 1.9); cwall((g+1.2, ya), (c, ya), h=1.9)
        cwall((-X+.2, y1), (-X+.2, ya), h=1.9); cwall((X-.2, ya), (X-.2, y1), h=1.9); ground(-X, y1, xa, yb); ground(xb, y1, X, yb)
    def low(xs, l=yb, roof=FIELD):
        W_ = Wings([(xs, y1), (xs, l)], 4.2, 2.55, 1.75, butt=(1, 0), eave=(.5, .5), roof=roof); [W_[k].door(a, 1.1, 2.0, **o) for k, a in (('R0', 2.0), ('L0', l-y1-4.6))]; [W_[k].window(a, 1.05, .75, .8, shut=q, **w) for k, a, q in (('R0', 4.6, 'lr'), ('R0', 7.2, 'l'), ('L0', 2.0, 'lr'), ('L0', l-y1-2.2, 'r'))]; W_['Z'].window(2.1, 1.1, .7, .75, shut='lr', **w); W_.build()
    if v == 0:
        through(S, 'F', 'B', 2.4, 2*X-2.4, 2.3, 2.3); f.door(8.0, 1.1, 2.05, **o); [f.window(x, 1.2, .7, .75, shut=q, **w) for x, q in ((5.4, 'lr'), (10.6, 'r'), (12.6, 'lr'))]; loom(f, *(1.3+1.9*i for i in range(7))); loom(b, 1.8, 3.8, 10.4, 12.4); pole_ends(f, .5, 13.5, F); shut_up(S); straw_on(-X, y0, X, y1, H, r); low(0); yards(-2.1, 2.1, None, 4.6)
        line_of((-6.3, .2), (-2.9, .2), ((.06, .46, .5), (.52, .95, .7))); line_of((-6.3, 2.2), (-2.9, 2.2), ((.05, .6, .45), (.66, .92, .9))); line_of((-6.3, 4.3), (-2.9, 4.3), ((.1, .5, .6), (.56, .96, .45))); draw_well(4.6, .8, .9, .4)
    if v == 1:                          # the cloth dries on an open floor below the roof, so that rain cannot reach it
        through(S, 'F', 'B', 11.4, 2*X-11.4, 2.3, 2.3); f.door(5.2, 1.1, 2.05, **o); [f.window(x, 1.2, .7, .75, shut=q, **w) for x, q in ((1.5, 'lr'), (3.3, 'c'), (7.6, 'lr'))]; loom(f, *(1.2+1.66*i for i in range(8))); loom(b, 1.8, 3.6, 10.6, 12.4); pole_ends(f, .5, 13.5, F); shut_up(S); straw_on(-X, y0, X, y1, H, r)
        xa, xb = -2.1, 2.1; T = town(xa, y1, xb, yb, F); T['R'].door(2.0, 1.1, 2.0, **o); T['R'].window(4.6, 1.05, .75, .8, shut='lr', **w); T['R'].window(7.0, 1.05, .75, .8, shut='l', **w); T['L'].door(5.4, 1.1, 2.0, **o); T['L'].window(2.4, 1.05, .75, .8, shut='lr', **w); T['B'].window(2.1, 1.1, .7, .75, shut='c', **w); shut_up(T, 'F'); yards(xa, xb, None, None); wing_roof(y1, yb, 0, 4.2, H, m, ((y0+y1)/2, 2.2), 1, .5, .45, th=.36, turn=True, high=.22, cell=1.4, lump=.1, hem=.08, **FIELD)
        box('woodlight', (0, (y1+yb)/2, F-.02), (4.5, yb-y1+.2, .14)); ys = np.linspace(y1+.3, yb-.15, 5)
        for x in (xa+.1, xb-.1): [beam((x, y, F), (x, y, H), .17, .17) for y in ys]; beam((x, y1, H-.02), (x, yb+.1, H-.02), .18, .2, 'woodlight'); [beam((x, y1, F+h), (x, yb, F+h), .08, .1, 'woodlight') for h in (.5, .95)]
        for h in (.5, .95, 2.78): beam((xa, yb-.15, F+h), (xb, yb-.15, F+h), .1, .12, 'woodlight')
        beam((0, yb-.15, H), (0, yb-.15, H+m*2.1-.1), .15, .15)
        for i, (x, L) in enumerate(((-1.35, ((.05, .3, .6), (.36, .62, .8), (.68, .95, .55))), (1.35, ((.04, .36, .7), (.42, .7, .55), (.76, .96, .8))), (0, ((.6, .95, .6),)))): P = at((x, y1+.3, F), (0, 1, 0))[0]; l = yb-y1-.6; beam(P(0, 2.5), P(l, 2.5), .04, .04, 'rope', ends=False); [cloth(P, a*l, c*l, d, 2.49, 0, .04) for a, c, d in L]
        draw_well(4.8, 2.4, .9, .2); shed((-X+.45, .2), (-X+.45, 5.4), 2.0, 2.3, 1.85); oven(-3.3, 4.9, .7, PI)
    if v == 2:                          # three gables on the street. The cloth hangs above the door to show what the house sells
        through(S, 'F', 'B', 2.3, 2*X-2.3, 2.3, 2.3); f.door(7.0, 1.2, 2.1, **o); [f.window(x, 1.2, .7, .75, shut=q, **w) for x, q in ((5.2, 'l'), (8.8, 'r'), (11.7, 'lr'))]; loom(f, 1.35, 3.3, 6.0, 8.0, 10.7, 12.65); loom(b, 1.6, 3.4, 10.6, 12.6); pole_ends(f, .5, 13.5, F); shut_up(S); d = 2*X/3
        for i in range(3): a = -X+d*i; straw_on(a, y0, a+d, y1, H, 2.05, 1, (FIELD, FIELD, RIVER)[i], over=(.45, .3), eave=.06)
        for i, k in ((1, .8), (2, .85)): hatch(f.P, f.M, d*(i+.5), H+.5, .8, k, 'wood')
        P = f.P; [beam(P(x, F+2.45, -.1), P(x, F+2.45, 1.5), .11, .11, 'woodlight') for x in (4.85, 9.25)]; Q = lambda s_: (lambda x, z, e=0: P(s_+e, z, x)); [cloth(Q(x), .35, 1.4, F+.25, F+2.42, 0, 0) for x in (4.85, 9.25)]
        low(1.4, 6.0); yards(-.7, 3.5, -3.9, None); cwall((-.7, ya), (3.5, ya), h=1.9); ground(-.7, 6.0, 3.5, yb); [frame_of((-6.0, y), (-1.6, y)) for y in (.4, 2.6)]; draw_well(5.3, 4.6, .8)
    if v == 3:                          # the gate is in the middle, so the wing stands to one side. Cloth hangs from a floor of wood along the large yard
        xs = 3.3; through(S, 'F', 'B', 5.6, 2*X-5.6, 2.4, 2.35); f.door(10.0, 1.1, 2.05, **o); f.door(2.0, 1.0, 2.0, **o); [f.window(x, 1.2, .7, .75, shut=q, **w) for x, q in ((3.6, 'r'), (8.3, 'lr'), (12.3, 'lr'))]; loom(f, 1.1, 2.1, 5.1, 6.1, 9.1, 10.1, 12.6); pole_ends(f, .5, 13.5, F); [b.door(x, 1.0, 1.95, z=F, **o) for x in (7.0, 12.0)]; loom(b, 9.0, 10.3); shut_up(S); straw_on(-X, y0, .4, y1, H, r, over=(.12, 0), walls='a'); straw_on(.4, y0, X, y1, H, r, roof=RIVER, over=(0, .12), walls='b'); gallery(b, 6.0, 13.8, F, 1.15)
        Q = b.P; [cloth(Q, x, x+1.25, F-.35, F+.97, 1.2, 0) for x in (7.6, 9.3, 11.9)]; low(xs, 6.4, RIVER); yards(xs-2.1, xs+2.1, -4.4, None); cwall((xs-2.1, ya), (xs+2.1, ya), h=1.9); ground(xs-2.1, 6.4, xs+2.1, yb); line_of((-6.2, 2.6), (-.2, 2.6), ((.05, .3, .5), (.36, .58, .7), (.64, .93, .45))); line_of((-6.2, 4.6), (-.2, 4.6), ((.12, .42, .6), (.5, .74, .5))); weeds((6.2, 1.2), (6.3, 4.0)); [beam(Q(6.2+a_, .1, 3.3), Q(6.2+a_, F, 1.15), .1, .18, 'woodlight') for a_ in (0, .8)]; [beam(Q(6.2, .1+(F-.1)*i/9, 3.3-2.15*i/9), Q(7.0, .1+(F-.1)*i/9, 3.3-2.15*i/9), .22, .06, 'woodlight') for i in range(1, 9)]
def old(a, b, tops, wins=(), t=1.0, mat='king', proud=5, cap='cutwarm'):
    """a wall of a hall of the kingdom, without its roof. tops: (x, height) of the broken edge
    wins: (x, width, sill, spring, height of the point, what fills it). Where the wall is too low for a window, the window is open at the top"""
    a, b, u, M, l = line(a, b); P, _, n_ = at(a, u); top = lambda x: np.interp(x, *zip(*tops)); L = []; C = ROWS[mat][0]; cuts = sorted({0, l, *(q for x, w, *_ in wins for q in (x-w/2, x+w/2))})
    for p, q in zip(cuts, cuts[1:]):
        k = [v for v in wins if abs(v[0]-(p+q)/2) < .01 and abs(v[1]-(q-p)) < .01]
        if not k:
            m = max(1, round((q-p)/.95)); e = [p+(q-p)*(i+(rnd.uniform(-.2, .2) if 0 < i < m else 0))/m for i in range(m+1)]
            for c, d in zip(e, e[1:]): h = max(C, round(top((c+d)/2)/C+rnd.uniform(-.5, .5))*C); L.append((c, d, [(0, 0, h+rnd.uniform(-.16, .1), h+rnd.uniform(-.16, .1))]))
            continue
        x, w, sill, sp, ap, fill = k[0]; h = round(top(x)/C)*C
        if h < ap+.45:                  # open at the top
            for c, d in ((p, x), (x, q)): g = sill+rnd.uniform(-.1, .25)*(sill > 0); sill and L.append((c, d, [(0, 0, g, sill+rnd.uniform(-.1, .2))]))
            fill and L and [face(fill, [P(p, 0, s*.12), P(q, 0, s*.12), P(q, sill+1.1, s*.12), P(p, sill+1.5, s*.12)][::s], tone(.86, 1)) for s in (1, -1)]
            continue
        if sp == ap:                    # a flat opening below one long stone
            L.append((p, q, ([(0, 0, sill, sill)] if sill else [])+[(ap, ap, h, h)])); box(cap, P(x, ap-.02), (w+.7, t+.14, .24), M)
            if sill: box(cap, P(x, sill-.12), (w+.4, t+.12, .14), M)
            continue
        arc = [(x-w/2, sp), (x-w*.43, sp+(ap-sp)*.42), (x-w*.26, sp+(ap-sp)*.76), (x, ap)]; arc += [(2*x-g, z) for g, z in arc[-2::-1]]
        for (c, z), (d, y) in zip(arc, arc[1:]): L.append((c, d, ([(0, 0, sill, sill)] if sill else [])+[(z, y, h+rnd.uniform(-.1, .1), h+rnd.uniform(-.1, .1))]))
        for s in (1, -1): voussoirs(at(a+n_*s*t/2 if s > 0 else b+n_*s*t/2, u*s)[0], [(g if s > 0 else l-g, z) for g, z in (arc if s > 0 else arc[::-1])], cap, 8, .36, .07)
        if fill:
            o_ = [(x-w/2, sill), (x+w/2, sill), *arc[::-1]]; [face(fill, [P(g, z, s*.12) for g, z in o_[::s]], tone(.86, 1)) for s in (1, -1)]
        elif sill: beam(P(x, sill), P(x, ap-.1), .16, .2, cap)
        if sill: box(cap, P(x, sill-.18), (w+.3, t+.2, .2), M)
    off = rnd.uniform(0, 15); kw = dict(o=(a.x, a.y, 0), along=u, u0=off); hit = lambda x, z: any(c < x < d and any(g < z < h for g, _, h, _ in S) for c, d, S in L)
    for c, d, S in L:
        for g, g_, h, h_ in S:
            for s in (1, -1): q = [P(c, g, s*t/2), P(d, g_, s*t/2), P(d, h_, s*t/2), P(c, h, s*t/2)]; face(mat, q[::s], tone(.88, 1, .012), **{**kw, 'along': u*s})
            face(cap, [P(c, h, t/2), P(d, h_, t/2), P(d, h_, -t/2), P(c, h, -t/2)], tone(.84, 1)); g+g_ > .1 and face(cap, [P(c, g, -t/2), P(d, g_, -t/2), P(d, g_, t/2), P(c, g, t/2)], tone(.6, .7))
    for x in sorted({round(q, 4) for c, d, _ in L for q in (c, d)}):
        A = [(g_, h_) for c, d, S in L if abs(d-x) < 1e-3 for _, g_, _, h_ in S]; B = [(g, h) for c, d, S in L if abs(c-x) < 1e-3 for g, _, h, _ in S]; zs = sorted({z for q in A+B for z in q}); inn = lambda K, z: any(g < z < h for g, h in K)
        for g, h in zip(zs, zs[1:]):
            i, j = inn(A, (g+h)/2), inn(B, (g+h)/2)
            if i != j: q = [P(x, g, t/2), P(x, g, -t/2), P(x, h, -t/2), P(x, h, t/2)]; face(mat, q if i else q[::-1], tone(.72, .9, .01), (a.x, a.y, 0), n_, off)
    for s in (1, -1):                   # some stones stand out, at the place where they are painted
        K = []
        for p, q, r in ROWS[mat][2]:
            for z in (r*C+k*ROWS[mat][1]*C for k in range(4)):
                X0 = (p-off) % 20 if s > 0 else (off-q) % 20; X1 = X0+q-p
                if X0 > .05 and X1 < l-.05 and all(hit(X0+(X1-X0)*e, z_) for e in (.02, .5, .98) for z_ in (z+.05, z+C-.05)): K.append((X0, X1, z))
        for x0, x1, z in rnd.sample(K, min(proud, len(K))): box(cap, P((x0+x1)/2, z+.01, s*t/2), (x1-x0-.02, .16, C-.02), M, tone(.86, 1))
def pillar(x, y, h, r=.5, whole=False): # a pillar of the hall
    box('cutwarm', (x, y, 0), (r*2.7, r*2.7, .34)); n = max(1, round(h/.95)); loft('cutwarm', [ring(x, y, r*rnd.uniform(.97, 1.03), .34+h*i/n, 8) for i in range(n+1)], tri=False, t=(.82, 1), top=whole)
    if whole: loft('cutwarm', [ring(x, y, r, h+.34, 8), ring(x, y, r*1.5, h+.8, 8)], tri=False); box('cutwarm', (x, y, h+.8), (r*3, r*3, .24))
    else: loft('cutwarm', [ring(x, y, r, h+.34, 8), [p+V((0, 0, rnd.uniform(-.1, .6))) for p in ring(x, y, r*.96, h+.5, 8)], ring(x, y, r*.3, h+.45, 8)], t=(.8, 1))
def drum(x, y, r=.5, l=.9, ry=0):       # a piece of a pillar on the ground
    M = Matrix.Rotation(ry, 3, 'Z'); A, B = [[V((x, y, r*.95))+M @ V((s*l/2+rnd.uniform(-.06, .06), r*math.cos(i/8*math.tau), r*math.sin(i/8*math.tau))) for i in range(8)] for s in (-1, 1)]; [face('cutwarm', (A[i], A[(i+1) % 8], B[(i+1) % 8], B[i]), tone(.8, 1)) for i in range(8)]; face('cutwarm', A[::-1], tone(.8, .9)); face('cutwarm', B, tone(.8, .9))
def stones_on(x, y, n=5, r=1.0): [box('cutwarm', (x+rnd.uniform(-r, r), y+rnd.uniform(-r, r), -.05), (rnd.uniform(.4, .8), rnd.uniform(.35, .6), rnd.uniform(.25, .5)), Matrix.Rotation(rnd.uniform(0, PI), 3, 'Z') @ Matrix.Rotation(rnd.uniform(-.25, .25), 3, 'X')) for _ in range(n)]
def statue(x, y, h=2.2):                # what is left of a statue: a base, and the lower part of a cloak
    box('cutwarm', (x, y, 0), (1.9, 1.9, .3)); box('cutwarm', (x, y, .3), (1.55, 1.55, .8)); box('cutwarm', (x, y, 1.1), (1.75, 1.75, .18)); n = 10
    def fold(r, z, k=.13): return [V((x+r*(1+k*(-1)**i)*math.cos((i+.5)/n*math.tau), y+r*(1+k*(-1)**i)*.8*math.sin((i+.5)/n*math.tau), z)) for i in range(n)]
    loft('cutwarm', [fold(.74, 1.28), fold(.62, 1.28+h*.45), fold(.52, 1.28+h*.8, .1), [p+V((0, 0, rnd.uniform(-.25, .5))) for p in fold(.5, 1.28+h, .05)], fold(.12, 1.28+h*.95, 0)], [0, .02, .02, .04, 0], t=(.78, 1))
def city_hall(v):                       # a hall of the kingdom lost its roof. Families put their own walls and straw between the old ones
    o = dict(WOOD, step=None); w = WOOD; X = 6.5; E = 6.0; win = lambda x, f=None, s=2.3, h=6.6, wd=1.7: (x, wd, s, h-1.5, h, f); G = (2.9, 0, 3.3, 5.0, None)
    if v == 0:                          # the great door is the gate. The house stands in two wings along the walls
        old((-X, -E), (X, -E), ((0, 8.8), (3, 7.2), (6, 8.4), (9.4, 7.6), (11, 5), (13, 4)), ((8.3, *G), win(3.4, h=6.0)), proud=7); old((-E, X), (-E, -5.5), ((0, 5.6), (3, 6.6), (6, 8.4), (12, 8.8)), (win(2.7), win(6.2, 'earth'), win(9.4, 'earth'))); old((X, E), (-5.5, E), ((0, 3.2), (3, 5.0), (7, 6.8), (12, 5.6)), (win(2.6), win(6.6), win(10)), proud=4); old((E, -5.5), (E, 5.5), ((0, 4), (3, 2.2), (6, 1.2), (8, 2.4), (11, 3.2)), (win(3),), proud=3)
        W_ = Wings([(-3.4, -5.4), (-3.4, 3.4), (5.4, 3.4)], 4.2, 2.7, 1.8, eave=(.5, .1), over=.05); W_['R0'].door(3.0, 1.1, 2.05, **o); W_['R0'].window(1.2, 1.1, .7, .8, shut='lr', **w); W_['R1'].door(1.7, 1.1, 2.05, **o); W_['R1'].window(4.0, 1.1, .75, .8, shut='lr', **w); W_['R1'].door(5.6, 1.0, 2.0, **o); ground(-1.3, -5.5, 5.5, 1.3); W_.build(skip=()); pillar(4.3, -2.2, 1.3, .55); draw_well(.9, -.6, .8, .3); stones_on(7.3, 3.0, 5, .6)
    if v == 1:                          # two families live left and right of the old pillars. The high back wall still has its round window
        old((-X, -E), (X, -E), ((0, 3.4), (2, 5), (4, 7.4), (9, 7.0), (11, 4.4), (13, 2.2)), ((6.5, *G),), proud=5); old((X, E), (-X, E), ((0, 5.4), (3, 8.2), (6.5, 10.2), (10, 8.6), (13, 6.2)), (win(2.7, h=6.4, wd=1.5), win(6.5, h=8.6, wd=2.4, s=3.4), win(10.3, h=6.4, wd=1.5)), proud=7); old((-E, 5.5), (-E, -5.5), ((0, 6), (3, 4.4), (6, 2.6), (11, 3.2)), (win(2.8, 'earth'), win(8, 'earth')), proud=3); old((E, -5.5), (E, 5.5), ((0, 2.2), (4, 3.4), (8, 4.8), (11, 5.4)), (win(3, 'earth'), win(8.0, 'earth')), proud=3)
        for s, rf, (p, q) in ((-1, FIELD, (-5.4, 5.3)), (1, RIVER, (-3.6, 5.3))):
            W_ = Wings([(s*3.75, p), (s*3.75, q)], 3.5, 2.6, 1.6, eave=(.35, .1) if s < 0 else (.1, .35), over=.1, roof=rf); k = 'R0' if s < 0 else 'L0'; l = q-p; [W_[k].door(a*l, 1.05, 2.0, **o) for a in ((.2, .72) if s < 0 else (.3, .8))]; [W_[k].window(a*l, 1.1, .7, .75, shut='lr', **w) for a in ((.46,) if s < 0 else (.55,))]; W_.build()
        ground(-2, -5.5, 2, 5.5); ground(2, -5.5, 5.5, -3.6); [pillar(x, y, h, .42, c) for x, y, h, c in ((-1.3, -2.6, 2.6, 0), (1.3, -2.6, 1.1, 0), (-1.3, 3.6, 1.6, 0), (1.3, 3.6, 4.4, 1))]; drum(4.4, -4.6, .45, 1.2, .4)
    if v == 2:                          # only one corner is still high. A house with two floors leans into it, and its upper windows are those of the hall
        old((-X, -E), (X, -E), ((0, 9.6), (4, 9.0), (6, 7), (7, 2.6), (9, 1.2), (13, .9)), (win(3.2, None, 3.6, 7.0),), proud=6); old((-E, 5.5), (-E, -5.5), ((0, 1.4), (3, 2.6), (5, 6.2), (8, 9.2), (11, 9.8)), (win(4.0, None, 3.6, 7.0), win(8.2, None, 3.6, 7.0)), proud=6); old((X, E), (1.6, E), ((0, 1.0), (4, 2.2)), proud=2); old((E, -5.5), (E, -2.2), ((0, 1.0), (3, 1.6)), proud=2); old((E, 2.6), (E, 5.5), ((0, 2.0), (3, 1.0)), proud=2)
        W_ = Wings([(.6, -3.5), (-3.5, -3.5), (-3.5, 3.6)], 4.0, 5.3, 1.75, eave=(.4, .0), over=.25); c, d = W_['R1'], W_['R0']; [c.door(x, 1.05, 2.0, z=z, **o) for x, z in ((1.6, 0), (4.0, 2.75))]; c.window(3.8, 1.1, .75, .8, shut='lr', **w); c.window(1.8, 3.6, .7, .85, shut='lr', **w); d.door(1.1, 1.0, 2.0, **o); d.window(1.2, 3.6, .7, .85, shut='l', **w); W_['A'].window(2, 3.6, .7, .85, shut='lr', **w); W_['A'].window(2, 1.1, .7, .75, shut='c', **w); W_['Z'].window(2, 3.6, .7, .85, shut='lr', **w); ground(-5.5, -5.5, 5.5, 5.5); W_.build(); pole_ends(c, .4, 5.0, 2.72)
        P = c.P; [beam(P(4.6+a_, .1, 2.9), P(4.6+a_, 2.75, 1.1), .1, .18, 'woodlight') for a_ in (-1.1, -.2)]; [beam(P(3.5, .1+2.65*i/9, 2.9-1.8*i/9), P(4.4, .1+2.65*i/9, 2.9-1.8*i/9), .22, .06, 'woodlight') for i in range(1, 9)]; gallery(c, 3.0, 5.0, 2.75, 1.1)
        cwall((6.1, -2.1), (6.1, 2.5), h=1.5); cwall((-5.6, 5.8), (-3.0, 5.8), h=1.5); gate((-2.8, 5.8), (-.6, 5.8), 1.6); cwall((-.4, 5.8), (1.5, 5.8), h=1.5); statue(3.4, 2.6, 1.9); stones_on(3.0, -4.3, 5, 1.0); stones_on(-4.5, 7.4, 3, .5); garden(3.9, -2.0, 2.6, 2.2)
    if v == 3:                          # the straw leans on the high side wall of the hall. The family sold or used many of the fallen stones
        old((-X, -E), (X, -E), ((0, 3.0), (2.4, 4.4), (4, 6.8), (7.4, 7.4), (9, 8.2), (13, 9.0)), ((5.4, *G), win(10.2, h=6.4)), proud=6); old((E, -5.5), (E, 5.5), ((0, 9.0), (4, 8.8), (8, 7.8), (11, 8.6)), (win(2.2, None, 4.9, 7.6, 1.5), win(5.5, None, 4.9, 7.6, 1.5), win(8.8, None, 4.9, 7.6, 1.5)), proud=6); old((X, E), (-X, E), ((0, 8.4), (3, 5.4), (6, 2.6), (9, 1.4), (13, 2.2)), (win(4.0),), proud=4); old((-E, 5.5), (-E, -5.5), ((0, 2.2), (3, 1.0), (7, 1.4), (11, 2.8)), (), proud=3)
        x0 = 1.5; A = Side((x0, 5.4, 0), (0, -1, 0), 10.9, 2.5, **EARTH); [A.door(q, 1.1, 2.0, **o) for q in (2.2, 7.4)]; [A.window(q, 1.1, .75, .75, shut=k, **w) for q, k in ((4.6, 'lr'), (9.4, 'r'))]; A.build(); foot(A)
        m = (4.5-2.5)/4.0; [slope((x0-.5, a, 2.5-.5*m), (x0-.5, b, 2.5-.5*m), (5.55, b, 4.5), (5.55, a, 4.5), .36, cell=1.6, lump=.1, hem=.1, **rf) for (b, a), rf in (((-5.45, .2), FIELD), ((.2, 5.45), RIVER))]
        S = town(-5.45, 2.0, -1.2, 5.4, 2.5); S['F'].door(1.3, 1.05, 2.0, **o); S['F'].window(3.0, 1.1, .7, .75, shut='lr', **w); shut_up(S); straw_on(-5.45, 2.0, -1.2, 5.4, 2.5, 1.6, over=(.05, .4), eave=.4)
        ground(-5.5, -5.5, x0, 2.0); ground(-1.2, 2.0, x0, 5.5); pillar(-3.9, -3.0, 3.4, .5); pillar(-3.9, .4, .8, .5); drum(-1.6, -4.4, .5, 1.1, 1.2); draw_well(-.9, .2, .8, .6); drum(-7.3, 2.4, .5, 1.3, 1.3); stones_on(-7.2, -.4, 4, .5)
def city_office(v):                     # the king gave this family an office. The lower floor is of cut stone and full of stores, for the closed day too
    o = dict(WOOD, step=None); w = WOOD; X, y0, y1, yb, G, F, r = 8.0, -7.0, -2.4, 7.0, 2.95, 2.75, 2.05; n = (3, 2, 2, 2)[v]; H = G+(n-1)*F; lv = dict(mat='leavesfield', edge='wood'); D = 4.2; stone = dict(proud=4); m = r/((y1-y0)/2); ym = (y0+y1)/2
    L = body(-X, y0, X, y1, G, 'king', **stone); U = town(-X, y0, X, y1, H-G, G, cells=2.4); f, b, uf, ub = L['F'], L['B'], U['F'], U['B']; ya = yb-.2; slit = lambda s_, *xs: [s_.window(x, 1.55, .45, .55, **w) for x in xs]; row = lambda S, zs, *ks: [leafrow(S[k].P, -.1, S[k].w+.1, z, e=.12, h=.46, **lv) for k in ks for z in zs]; up = lambda s_, i, *xs: [s_.window(x, F*i+.95, .8, .95, shut='lr' if s_ is uf and k % 2 == 0 else 'rl'[k % 2] if s_ is uf else 'r' if k % 2 else '', **w) for k, x in enumerate(xs)]
    def sides_(high='', stop=yb, roofs=(FIELD, FIELD)):
        for s, rf in zip((-1, 1), roofs):
            h = F+G-.1 if (s < 0 and 'l' in high) or (s > 0 and 'r' in high) else 2.65; W_ = Wings([(s*(X-D/2), y1), (s*(X-D/2), stop)], D, h, 1.8, butt=(1, 0), eave=(.5, .14) if s < 0 else (.14, .5), roof=rf); k = 'R0' if s < 0 else 'L0'; l = stop-y1; [W_[k].door(a*l, 1.1, 2.05, **o) for a in ((.22, .74) if s < 0 else (.3, .82))]; W_[k].window(l*(.48 if s < 0 else .56), 1.1, .8, .85, shut='lr', **w); W_['Z'].window(D/2, 1.1, .7, .8, shut='c', **w)
            if h > 3: [W_[k].window(a*l, G+.9, .8, .9, shut='lr', **w) for a in (.2, .5, .8)]; W_['Z'].window(D/2, G+.9, .8, .9, shut='lr', **w)
            W_.build(cell=2.1)
        ground(-X+D, y1, X-D, yb)
    def back(g, a=-X+D, c=X-D): cwall((a, ya), (g-1.3, ya), h=2.1); gate((g+1.1, ya), (g-1.1, ya), 2.2); cwall((g+1.3, ya), (c, ya), h=2.1)
    stand = lambda: [q.build() for q in L.values()] and shut_up_(U); shut_up_ = lambda S: [q.build() for q in S.values()]; cor = lambda *q: corners(G-.05, *q, mat='cutwarm')
    if v == 0:                          # grain: three floors, and a beam lifts the sacks to the store below the roof
        xd = -3.2; through(L, 'F', 'B', 8.0, 8.0, 2.6, 2.5); f.door(12.6, 1.15, 2.1, **o); slit(f, 2.0, 4.6, 10.4, 14.6); [up(uf, i, 2.1, 4.8, 8.0, 11.2, 13.9) for i in (0,)]; up(uf, 1, 2.1, 8.0, 11.2, 13.9); uf.door(X+xd, 1.1, 1.7, z=F+.6, **o); up(ub, 0, 5.4, 8, 10.6); up(ub, 1, 3, 8, 13); slit(b, 6.0, 10.0); stand(); row(U, (-.28, F-.28, 2*F-.55), 'F', 'B'); cor((-X, y0, 1, 1), (X, y0, -1, 1)); straw_on(-X, y0, X, y1, H, r, over=.3, eave=.5, cell=1.9)
        wing_roof(0, y0-.02, -xd, 3.4, H, m, (ym, (y1-y0)/2), -1, .9, .2, th=.34, turn=True, high=.2, cell=1.3, lump=.07, hem=.06, **FIELD); gable_wall((xd-1.7, y0-.02, H), (1, 0, 0), 3.4, m*1.7, 'earth'); P = at((xd, y0, 0), (1, 0, 0))[0]; hatch(P, uf.M, 0, H+.35, .7, .62, 'wood'); hoist(P, 0, H+1.12, 1.7, 4.9); sides_(); back(0); draw_well(1.6, 1.2, 1.05, .3); goods(-3.0, 4.6, 'sss'); goods(-2.6, 3.8, 'ss')
    if v == 1:                          # the scales: goods are weighed on the street, below the open arches
        L['F'] = f = Side((2.6, y0, 0), (1, 0, 0), X-2.6, G, 'king', proud=4); arcade(-X, 2.6, y0, y0+.65, G, 3, 1.3, 1.55, 'king', 'cutwarm'); I = Side((-X, y0+2.5, 0), (1, 0, 0), 10.6, G, 'king', proud=6); wide_door(I, 3.2, 2.2, 2.3); I.door(7.4, 1.15, 2.1, **o); I.build(); face('king', [(2.6, y0+2.5, 0), (2.6, y0+.6, 0), (2.6, y0+.6, G), (2.6, y0+2.5, G)], (.7, .7, .7)); face('king', [(-X+.3, y0+.6, 0), (-X+.3, y0+2.5, 0), (-X+.3, y0+2.5, G), (-X+.3, y0+.6, G)], (.7, .7, .7)); face('wood', [(-X, y0+2.5, G-.02), (2.6, y0+2.5, G-.02), (2.6, y0+.6, G-.02), (-X, y0+.6, G-.02)], (.5, .5, .5), None, (1, 0, 0)); [beam((x, y0+.6, G-.12), (x, y0+2.5, G-.12), .18, .2) for x in np.linspace(-X+.8, 2.0, 7)]
        f.door(2.6, 1.2, 2.1, **o); slit(f, .9, 4.4); up(uf, 0, 1.6, 3.7, 5.8, 8.1, 10.6, 13.6); up(ub, 0, 6, 8, 10); through_ = b.holes.append((6.9, 0, 2.2, 2.3, 'dark')); bar(b.P, 6.6, 9.4, 2.42, h=.26); slit(b, 5.4, 10.6); stand(); row(U, (-.28, H-G-.5), 'F', 'B'); cor((X, y0, -1, 1)); straw_on(-X, y0, X, y1, H, r, over=.3, eave=.5, roof=RIVER, cell=1.9); c = V((-2.7, y0+1.25, 0)); Q = lambda x, z: c+V((x, 0, z)); beam(Q(0, G-.1), Q(0, 2.1), .07, .07, 'iron'); beam(Q(-1.0, 2.08), Q(1.0, 2.14), .1, .13, 'iron')
        for s, z in ((-1, .72), (1, .8)): [beam(Q(s*.96, 2.1), Q(s*.96, z)+V((.38*math.cos(a), .38*math.sin(a), .04)), .03, .03, 'rope', ends=False) for a in (.5, 2.6, 4.7)]; loft('iron', [ring(c.x+s*.96, c.y, .3, z, 8), ring(c.x+s*.96, c.y, .46, z+.08, 8)], tri=False)
        sack(c.x-.96, c.y, .78); goods(-6.9, y0+1.6, 'sc'); goods(1.2, y0+1.7, 'bc', .8); sides_(high='r'); back(-1.2); draw_well(-1.4, 1.6, 1.0, .5)
    if v == 2:                          # the water: people fill their jars at the wall. The corner has one floor more
        through(L, 'F', 'B', 9.6, 6.4, 2.5, 2.5); f.door(13.2, 1.15, 2.1, **o); slit(f, 1.2, 11.4, 15.0); xt = -X+5.0; T = town(-X-.12, y0-.12, xt, y1+.12, F+.3, H, cells=2.4); up(uf, 0, 1.5, 3.6, 6.4, 8.6, 10.8, 13.0, 15.0); up(ub, 0, 5.5, 8, 10.3); [T[k].window(x, 1.05, .8, .95, shut='lr', **w) for k, x in (('F', 1.5), ('F', 3.6), ('B', 1.5), ('B', 3.6), ('R', 2.4), ('L', 2.4))]; slit(b, 4.0, 9.0); stand(); shut_up_(T); row(U, (-.28,), 'F', 'B'); row(T, (-.3, F-.28), 'F', 'B', 'R', 'L'); cor((-X, y0, 1, 1), (X, y0, -1, 1)); straw_on(xt, y0, X, y1, H, r, over=(-.05, .3), eave=.5, cell=1.9, walls='b'); hip((-X-.12+xt)/2, ym, xt+X+.12, y1-y0+.24, H+F+.3, 2.3, .55, **FIELD)
        P = f.P; x = 4.6; box('cutwarm', P(x, 0, .08), (2.6, .34, 2.5), f.M); box('cutwarm', P(x, 2.5, .1), (2.9, .5, .24), f.M); [box('cutwarm', P(x+a_, 0, e), s_, f.M) for a_, e, s_ in ((0, 1.62, (3.6, .26, .78)), (-1.67, .95, (.26, 1.5, .78)), (1.67, .95, (.26, 1.5, .78)))]; face('pool', [P(x-1.6, .6, 1.55), P(x+1.6, .6, 1.55), P(x+1.6, .6, .2), P(x-1.6, .6, .2)], (1, 1, 1))
        for a_ in (-.7, .7): beam(P(x+a_, 1.45, .2), P(x+a_, 1.38, .62), .14, .14, 'iron'); q = [P(x+a_-.05, 1.36, .6), P(x+a_+.05, 1.36, .6), P(x+a_+.06, .6, .78), P(x+a_-.06, .6, .78)]; face('pool', q[::-1], (1, 1, 1)); face('pool', q, (1, 1, 1))
        [loft('clay', [ring(a_, c_, .16, 0, 8), ring(a_, c_, .27, .3, 8), ring(a_, c_, .12, .56, 8), ring(a_, c_, .17, .66, 8)], tri=False) for a_, c_ in ((-1.1, y0-1.0), (-.6, y0-.6), (-5.9, y0-1.3))]; sides_(roofs=(RIVER, FIELD)); back(1.4); draw_well(-1.0, 2.4, 1.0, .5)
    if v == 3:                          # the gate of the city: the middle is higher, and a guard can look along the street
        xg, wd = 1.0, 5.4; a, c = xg-wd/2, xg+wd/2; T = body(a, y0-.7, c, y1+.3, G+.25, 'king', proud=5); K = town(a, y0-.7, c, y1+.3, 2*F+.1, G+.25, cells=2.4); through(T, 'F', 'B', wd/2, wd/2, 3.0, 2.8); b.holes.append((X-xg-1.5, 0, 3.0, 2.8, 'dark')); [K[k].window(x, F*i+.9, .8, .95, shut='lr', **w) for k, i in (('F', 0), ('F', 1), ('B', 1)) for x in (1.45, wd-1.45)]; [K[k].window(2.6, F+.9, .8, .95, shut='lr', **w) for k in 'LR']; f.door(2.4, 1.15, 2.1, **o); slit(f, 1.0, 4.4, 12.8, 14.8); up(uf, 0, 1.6, 4.4, 13.9); up(ub, 0, 2.4, 11.8); slit(b, 3.4, 11.4); stand(); shut_up_(T); shut_up_(K); row(U, (-.28,), 'F', 'B'); row(K, (-.3, F-.3), 'F', 'B', 'L', 'R'); cor((-X, y0, 1, 1), (X, y0, -1, 1), (a, y0-.7, 1, 1), (c, y0-.7, -1, 1))
        straw_on(-X, y0, a+.1, y1, H, r, over=(.3, 0), eave=.5, cell=1.9, walls='a'); straw_on(c-.1, y0, X, y1, H, r, over=(0, .3), eave=.5, cell=1.9, walls='b'); straw_on(a, y0-.7, c, y1+.3, G+.25+2*F+.1, 2.3, 1, over=.55, eave=.5, cell=1.9); hatch(K['F'].P, K['F'].M, wd/2, 2*F+.55, .9, 1.0, 'wood'); sides_(); back(.6); draw_well(-1.9, 1.4, 1.0, .5); goods(2.2, .2, 'cb')
# ---------- Neresol, the villages. Low walls of lava stone, and a flat roof that the family can take away
GOLD = dict(mat='thatch', color=STRAW); DRY = dict(mat='brown', color=STRAW); LAVA = dict(lump=.09, cells=1.0, deep=.4, edge=.09); LW = dict(mat='woodlight', frame='black'); LD = dict(mat='woodlight', step='black', n=5)
def hut(x0, y0, x1, y1, h, proud=9): return body(x0, y0, x1, y1, h+.23, 'lava', proud=proud, **LAVA)
def lava_foot(w, hi=(.34, .52)):        # larger stones at the foot
    k = -.06
    while k < w.w:
        q = min(rnd.uniform(.6, 1.1), w.w+.06-k)
        if q > .15 and not any(z < .2 and x-.15 < k+q and k < x+a+.15 for x, z, a, b, _ in w.holes): box('black', w.P(k+q/2, 0, .07), (q-.03, .36, rnd.uniform(*hi)), w.M, tone(.72, 1), ('bottom', 'back'))
        k += q
def set_up(S, skip=''): [(S[k].build(), lava_foot(S[k])) for k in S if k not in skip]
def pole(a, b, r=.13, mat='woodlight', end='end'):      # a round beam with pale ends
    a, b = V(a), V(b); z = (b-a).normalized(); x = z.cross(V((0, 0, 1))); x = x.normalized() if x.length > .05 else V((1, 0, 0)); y = x.cross(z); A, B = [[p+(x*math.cos(i/6*math.tau)+y*math.sin(i/6*math.tau))*r for i in range(6)] for p in (a, b)]; t = tone(.8, 1); u0 = rnd.uniform(0, 9)
    for i in range(6): j = (i+1) % 6; q = [A[i], B[i], B[j], A[j]]; n = (q[1]-q[0]).cross(q[3]-q[0]); q = q if n.dot(q[0]-a) > 0 else q[::-1]; face(mat, q, tuple(c*rnd.uniform(.93, 1) for c in t), a, z, u0+i*.4)
    for P, n in ((A, -z), (B, z)): m = (P[1]-P[0]).cross(P[2]-P[0]); face(end, P if m.dot(n) > 0 else P[::-1], tone(.85, 1))
def beams(x0, y0, x1, y1, h, run='y', out=.38, step=.62, r=.13, mat='woodlight', part=(0, 1)):
    a, b, c, d = (x0, x1, y0, y1) if run == 'y' else (y0, y1, x0, x1); n = max(2, round((b-a-.5)/step)); o = out if isinstance(out, tuple) else (out, out)
    for i in range(n+1):
        if not part[0] <= i/n <= part[1]: continue
        q = a+.25+(b-a-.5)*i/n; e, f = [c-o[0]+rnd.uniform(-.06, .06)*(o[0] > 0), d+o[1]+rnd.uniform(-.06, .06)*(o[1] > 0)]; k = r*rnd.uniform(.88, 1.1); pole(*(((q, e, h+.1), (q, f, h+.1)) if run == 'y' else ((e, q, h+.1), (f, q, h+.1))), k, mat)
def straw_bed(x0, y0, x1, y1, h, over=.55, roof=GOLD, clay=0, thick=.34):     # the flat roof. over: left, right, front, back. clay: how many of the facets show the clay
    l, r_, f, b = over if isinstance(over, tuple) else (over,)*4; x0, x1, y0, y1 = x0-l, x1+r_, y0-f, y1+b; w, d, cx, cy = x1-x0, y1-y0, (x0+x1)/2, (y0+y1)/2; nx, ny = max(2, round(w/1.4)), max(2, round(d/1.35)); q = loft(roof['mat'], [rect(cx, cy, w, d, h+.22, nx, ny), rect(cx, cy, w+.1, d+.1, h+.22+thick*.42, nx, ny), rect(cx, cy, w-.05, d-.05, h+.22+thick, nx, ny)], [0, .03, .04], roof['color'], top=False, bottom=True)[-1]; G = {}
    for i in range(nx+1):
        for j in range(ny+1): inner = 0 < i < nx and 0 < j < ny; G[i, j] = V((x0+w*i/nx+(rnd.uniform(-.2, .2) if inner else 0), y0+d*j/ny+(rnd.uniform(-.2, .2) if inner else 0), h+.22+thick+(.07+rnd.uniform(-.05, .06) if inner else 0)))
    for i in range(nx): G[i, 0] = q[i]; G[nx-i, ny] = q[nx+ny+i]
    for j in range(ny): G[nx, j] = q[nx+j]; G[0, ny-j] = q[2*nx+ny+j]
    for i in range(nx):
        for j in range(ny):
            a, b, c, e = G[i, j], G[i+1, j], G[i+1, j+1], G[i, j+1]
            for t in ((a, b, c), (a, c, e)): m = rnd.random() < clay and 0 < i < nx-1 and 0 < j < ny-1; face('earth' if m else roof['mat'], t, tone(.72, .86) if m else mix(roof['color']), u0=3)
def flat(x0, y0, x1, y1, h, over=.55, run='y', out=.38, roof=GOLD, clay=0, **k): beams(x0, y0, x1, y1, h, run, out, **k); straw_bed(x0, y0, x1, y1, h, over, roof, clay)
def boulder(x, y, r, h, n=8, z=0): a = rnd.random(); loft('black', [ring(x, y, r, z, n, a), ring(x, y, r*1.04, z+h*.35, n, a), ring(x, y, r*.78, z+h*.78, n, a), ring(x, y, r*.34, z+h, n, a)], [.04, r*.1, r*.1, .04], t=(.7, 1.0), ends=True)
def dry(*pts, h=.8, w=.5):              # a low wall of loose stones
    for p, q in zip(pts, pts[1:]): n = max(1, round(h/.36)); [stone_beam('black', (*p, .18+.34*i), (*q, .18+.34*i), w-.05*i, .36, long=.72, j=.035, t=(.72, 1), core=False) for i in range(n)]
def weight(x0, y0, x1, y1, h, n=3, run='x'):  # thin poles on the straw, and stones that hold them against the wind
    for i in range(n):
        k = (i+.5)/n; a, b = ((x0-.3, y0+(y1-y0)*k), (x1+.3, y0+(y1-y0)*k)) if run == 'x' else ((x0+(x1-x0)*k, y0-.3), (x0+(x1-x0)*k, y1+.3)); pole((*a, h+.69), (*b, h+.69), .065, 'bark')
        for q in (.06, .94): x, y = a[0]+(b[0]-a[0])*q, a[1]+(b[1]-a[1])*q; rough_stone(x, y, h+.58)
def rough_stone(x, y, z=0, s=.36): a = rnd.random(); n = rnd.choice((5, 6, 7)); k = s*.62; loft('black', [ring(x, y, k*.85, z, n, a), ring(x, y, k, z+s*.3, n, a+.3), ring(x, y, k*.55, z+s*.68, n, a+.5)], [s*.05, s*.12, s*.07], t=(.72, 1), ends=True)
def flow(x, y, rs, h):                  # a tongue of cold lava. rs: how far it goes in each direction, against the clock from the right
    n = len(rs); R_ = lambda k, z: [V((x+q*k*math.cos(i/n*math.tau), y+q*k*math.sin(i/n*math.tau), z)) for i, q in enumerate(rs)]; loft('black', [R_(1, 0), R_(1.02, h*.4), R_(.88, h*.82), R_(.6, h*.9), R_(.3, h*1.05), R_(.04, h*.95)], [.08, .12, .16, .2, .16, 0], t=(.66, 1.0), ends=True)
def jar(x, y, z=0, s=1): loft('clay', [ring(x, y, .17*s, z, 8), ring(x, y, .29*s, z+.32*s, 8), ring(x, y, .13*s, z+.6*s, 8), ring(x, y, .18*s, z+.7*s, 8)], tri=False, t=(.8, 1))
def bench(x, y, l=1.5, ry=0): M = Matrix.Rotation(ry, 3, 'Z'); box('black', (x, y, .3), (l, .42, .14), M, tone(.85, 1)); [box('black', V((x, y, 0))+M @ V((a*(l/2-.22), 0, 0)), (.26, .36, .3), M, tone(.75, .95)) for a in (-1, 1)]
def lava_square(v):                     # one room. It needs only five short beams
    X = 2.25; H = (2.35, 2.2, 2.3, 2.25)[v]; S = hut(-X, -X, X, X, H, 8); F, R_, B, L = S['F'], S['R'], S['B'], S['L']
    if v == 0: F.door(1.5, 1.0, 1.95, **LD); F.window(3.3, 1.05, .6, .65, shut='r', **LW); B.window(2.2, 1.1, .5, .55, shut='c', **LW); set_up(S); flat(-X, -X, X, X, H, step=1); jar(1.5, -2.9); jar(2.0, -3.05, 0, .8)
    if v == 1:                          # the door is at the side, away from the wind, and stones hold the straw
        R_.door(1.6, 1.0, 1.9, **LD); F.window(2.25, 1.0, .65, .65, shut='lr', **LW); L.window(2.6, 1.1, .5, .5, shut='c', **LW); set_up(S); flat(-X, -X, X, X, H, run='x', roof=DRY, step=1); weight(-X, -X, X, X, H, 3, 'y'); bench(2.75, 1.2, 1.5, PI/2)
    if v == 2:                          # a wall of loose stones keeps the wind from the door
        F.door(3.0, 1.0, 1.95, **LD); F.window(1.1, 1.05, .6, .65, shut='l', **LW); R_.window(2.6, 1.05, .6, .6, shut='r', **LW); set_up(S); flat(-X, -X, X, X, H, step=1, clay=.7); dry((2.55, -2.5), (2.7, -3.6), (2.0, -4.5), (.7, -4.8), h=1.0); rough_stone(-.1, -4.7); rough_stone(3.1, -4.3, 0, .4)
    if v == 3:                          # the corner stands on a block of old lava, so the family had to build less
        F.door(2.5, 1.0, 1.9, **LD); R_.window(2.2, 1.05, .6, .6, shut='lr', **LW); B.window(1.4, 1.1, .5, .55, shut='c', **LW); set_up(S); flat(-X, -X, X, X, H, step=1); boulder(-2.35, -1.9, 1.25, 1.9); boulder(-2.9, -.4, 1.05, 1.35); boulder(-1.5, -2.9, .75, .7); boulder(-3.3, -2.3, .6, .5, 7); weeds((-3.7, -1.4), (-1.0, -3.5))
def lava_normal(v):                     # one family. The first model is the house that the picture shows
    if v == 0: return BUILD.neresol()
    if v == 1:                          # the short side is at the front, and the wall of a small yard leans on it
        X, Y, H = 2.7, 4.2, 2.45; S = hut(-X, -Y, X, Y, H); F, R_, B, L = [S[k] for k in 'FRBL']; F.door(3.8, 1.05, 2.0, **LD); F.window(1.5, 1.05, .75, .75, shut='lr', **LW); R_.window(2.2, 1.05, .7, .75, shut='l', **LW); R_.window(6.0, 1.05, .7, .75, shut='r', **LW); L.window(4.0, 1.05, .7, .75, shut='lr', **LW); B.door(1.5, .95, 1.9, **LD); B.window(3.8, 1.1, .55, .6, shut='c', **LW)
        set_up(S); flat(-X, -Y, X, Y, H, run='x', roof=DRY); weight(-X, -Y, X, Y, H, 3, 'y'); dry((-2.9, -4.5), (-2.9, -7.2), (.2, -7.5)); dry((1.7, -7.5), (2.9, -7.3), (2.9, -4.5)); ground(-2.9, -7.3, 2.9, -4.2, mat='soil'); jar(-2.2, -4.9); bench(-.9, -4.85, 1.5)
    if v == 2:                          # a low house with a garden that loose stones keep from the wind
        X, Y, H = 4.2, 2.6, 2.3; S = hut(-X, -Y, X, Y, H); F, R_, B, L = [S[k] for k in 'FRBL']; F.door(6.3, 1.05, 1.95, **LD); [F.window(x, 1.0, .7, .7, shut=q, **LW) for x, q in ((1.4, 'l'), (4.2, 'lr'))]; B.window(2.0, 1.05, .7, .7, shut='r', **LW); B.window(5.9, 1.05, .7, .7, shut='c', **LW); L.window(2.6, 1.05, .65, .7, shut='lr', **LW)
        set_up(S); flat(-X, -Y, X, Y, H, clay=.6); ground(-4.6, -5.8, .7, -2.9, mat='soil'); dry((-4.4, -2.9), (-5.1, -4.4), (-4.4, -6.0), (-1.6, -6.4), (.7, -5.7), (1.1, -4.4), h=.72); garden(-1.9, -4.5, 4.2, 2.3, 4); bench(3.5, -3.2, 1.2)
    if v == 3:                          # the second room came later, and its roof lies a little higher
        H, K = 2.3, 2.66; S = hut(-4.25, -2.6, .6, 2.6, H); T = hut(.6, -2.75, 4.35, 2.75, K); S['F'].door(3.5, 1.05, 1.95, **LD); S['F'].window(1.4, 1.0, .75, .75, shut='lr', **LW); S['B'].window(2.8, 1.0, .7, .75, shut='l', **LW); S['L'].window(2.6, 1.05, .6, .7, shut='c', **LW); T['F'].window(1.9, 1.1, .85, .85, shut='lr', **LW); T['R'].door(3.6, 1.0, 1.95, **LD); T['R'].window(1.6, 1.1, .7, .75, shut='l', **LW); T['B'].window(1.9, 1.1, .7, .75, shut='r', **LW)
        set_up(S, 'R'); set_up(T); flat(-4.25, -2.6, .6, 2.6, H, (.55, -.03, .55, .55), roof=DRY); flat(.6, -2.75, 4.35, 2.75, K, (.4, .55, .55, .55)); jar(-3.9, -3.3); jar(-3.35, -3.4, 0, .85); goods(4.9, -1.9, 's')
def lava_corner(v):                     # a second short roof at a right angle, because long beams are rare. The corner is out of the wind
    (x0, y0, x1, y1), (a, c, b, d), H, K = (((-4.6, -.6, 3.9, 4.2), (-4.6, -5.4, -.2, -.6), 2.5, 2.15), ((-4.7, -4.3, .1, 4.2), (.1, -.9, 5.1, 3.5), 2.2, 2.55), ((-3.6, -4.6, 1.2, 3.9), (1.2, -4.6, 6.2, -.2), 2.5, 2.14), ((-4.2, -1.0, 4.3, 3.8), (0, -6.0, 4.3, -1.0), 2.18, 2.54))[v]
    S = hut(x0, y0, x1, y1, H); T = hut(a, c, b, d, K, 7); low = K < H; e = .55; m = 'x' if y1-y0 > x1-x0 else 'y'; t_ = ('x', 'y', 'y', 'x')[v]; skip = 'BLLB'[v]
    if v == 0: S['F'].door(6.0, 1.05, 2.0, **LD); S['F'].window(7.6, 1.05, .7, .75, shut='l', **LW); S['B'].window(2.4, 1.05, .7, .75, shut='lr', **LW); S['B'].window(6.0, 1.05, .7, .75, shut='r', **LW); S['R'].window(2.4, 1.05, .65, .7, shut='c', **LW); T['R'].door(2.9, 1.0, 1.85, **LD); T['F'].window(2.2, 1.0, .7, .7, shut='lr', **LW); T['L'].window(2.4, 1.0, .6, .65, shut='c', **LW); bench(.25, -4.3, 1.4, PI/2); jar(3.3, -1.1); jar(2.8, -1.25, 0, .8)
    if v == 1: S['F'].door(2.4, 1.05, 1.9, **LD); S['R'].door(2.0, 1.0, 1.9, **LD); S['L'].window(2.4, 1.0, .65, .7, shut='lr', **LW); S['L'].window(6.2, 1.0, .65, .7, shut='l', **LW); S['B'].window(2.4, 1.0, .65, .7, shut='c', **LW); T['F'].window(3.4, 1.05, .8, .8, shut='lr', **LW); T['F'].door(1.5, 1.0, 1.95, **LD); T['R'].window(2.2, 1.1, .65, .7, shut='r', **LW); T['B'].window(2.6, 1.1, .65, .7, shut='l', **LW)
    if v == 2: S['F'].window(1.5, 1.05, .7, .75, shut='l', **LW); S['F'].door(3.4, 1.05, 2.0, **LD); S['R'].door(6.3, 1.0, 1.95, **LD); S['L'].window(2.0, 1.05, .7, .75, shut='lr', **LW); S['L'].window(6.2, 1.05, .7, .75, shut='r', **LW); S['B'].window(2.4, 1.05, .7, .75, shut='c', **LW); T['F'].window(2.6, 1.0, .75, .7, shut='lr', **LW); T['B'].door(1.6, 1.0, 1.85, **LD); T['R'].window(2.2, 1.0, .6, .65, shut='c', **LW)
    if v == 3: S['F'].door(2.9, 1.05, 1.9, **LD); S['F'].window(1.2, 1.0, .65, .7, shut='lr', **LW); S['B'].window(2.2, 1.0, .65, .7, shut='c', **LW); S['B'].window(6.0, 1.0, .65, .7, shut='lr', **LW); S['L'].window(2.4, 1.0, .6, .7, shut='r', **LW); T['L'].window(2.0, 1.05, .8, .8, shut='lr', **LW); T['F'].door(1.4, 1.0, 1.95, **LD); T['F'].window(3.1, 1.1, .65, .7, shut='r', **LW); T['R'].window(2.6, 1.1, .65, .7, shut='l', **LW)
    set_up(S); set_up(T, skip if low else ''); far = {'B': 3, 'L': 0}[skip]; side = [e]*4; side[far] = -.03 if low else .35; flat(a, c, b, d, K, tuple(side), t_, roof=(GOLD, GOLD, DRY, GOLD)[v], out=.38); flat(x0, y0, x1, y1, H, e, m, roof=(GOLD, DRY, GOLD, GOLD)[v], clay=(0, 0, 0, .6)[v])
    if v == 0: weight(x0, y0, x1, y1, H, 2)
    if v == 1: dry((.4, -4.3), (3.6, -4.5), (5.0, -3.4), h=.72); ground(.1, -4.3, 4.0, -.9, mat='soil'); ground(3.9, -3.6, 4.8, -.9, mat='soil'); garden(2.7, -3.1, 2.6, 1.7, 3); weight(a, c, b, d, K, 2)
    if v == 2: ground(1.2, -.2, 5.9, 2.7, mat='soil'); ground(1.2, 2.6, 4.9, 3.7, mat='soil'); dry((6.0, .1), (6.1, 2.6), (4.8, 3.9), (3.0, 4.0), h=1.0); jar(1.8, 3.2); bench(4.6, .4, 1.5)
    if v == 3: bench(-.5, -4.0, 1.5, PI/2); boulder(-4.3, -2.0, .8, .8); boulder(-3.5, -2.5, .5, .45, 7); rough_stone(-4.9, -2.9, 0, .4)
def lava_two(v):                        # lava took the partner village. Its people put the beams that they carried on new walls, against this house
    H, K = (2.5, 2.25, 2.5, 2.3)[v], (2.14, 2.6, 2.14, 2.66)[v]; (x0, y0, x1, y1), (a, c, b, d) = (((-5, -.4, 5, 4.1), (-2.4, -5.4, 2.1, -.4)), ((-5, -4.6, 5, -.1), (-4.2, -.1, .3, 4.9)), ((-5, -.2, 5, 4.3), (.3, -5.2, 4.8, -.2)), ((-5, -.5, 5, 4.0), (-4.3, -5.5, .2, -.5)))[v]
    S = hut(x0, y0, x1, y1, H, 12); T = hut(a, c, b, d, K, 5); F, B = S['F'], S['B']; old_ = dict(mat='bark', r=.15)      # the beams that they carried are darker and thicker
    w = lambda s_, *q: [s_.window(x, z, .7, .72, shut=k, **LW) for x, z, k in q]
    if v == 0: F.door(8.6, 1.05, 2.0, **LD); w(F, (1.3, 1.05, 'lr')); w(B, (2, 1.05, 'l'), (5, 1.05, 'lr'), (8.2, 1.05, 'r')); w(S['R'], (2.2, 1.05, 'c')); T['F'].door(1.5, 1.0, 1.85, **LD); w(T['F'], (3.3, 1.0, 'r')); w(T['R'], (2.4, 1.0, 'lr')); w(T['L'], (2.6, 1.0, 'c'))
    if v == 1: F.door(3.2, 1.05, 1.95, **LD); w(F, (1.3, 1.0, 'l'), (5.4, 1.0, 'lr'), (8.2, 1.0, 'r')); w(S['R'], (2.2, 1.0, 'lr')); B.door(2.4, 1.0, 1.9, **LD); T['R'].door(2.6, 1.0, 1.95, **LD); w(T['L'], (2.5, 1.1, 'lr')); w(T['B'], (2.2, 1.1, 'c'))
    if v == 2: F.door(2.0, 1.05, 2.0, **LD); w(F, (4.1, 1.05, 'lr')); w(B, (2.6, 1.05, 'lr'), (7.2, 1.05, 'l')); w(S['L'], (2.2, 1.05, 'c')); T['L'].door(2.4, 1.0, 1.85, **LD); w(T['F'], (2.2, 1.0, 'lr')); w(T['R'], (2.6, 1.0, 'l'))
    if v == 3: F.door(6.7, 1.05, 1.95, **LD); w(F, (8.6, 1.0, 'lr')); w(B, (2.4, 1.0, 'r'), (6.4, 1.0, 'lr')); w(S['R'], (2.2, 1.0, 'c')); T['R'].door(1.7, 1.0, 1.95, **LD); w(T['F'], (2.2, 1.1, 'lr')); w(T['L'], (2.5, 1.1, 'r'))
    low = K < H; q = 'F' if v == 1 else 'B'; set_up(S); set_up(T, q if low else ''); side = [.5]*4; side[2 if v == 1 else 3] = -.03 if low else .35
    flat(x0, y0, x1, y1, H, .55, roof=GOLD, clay=(0, .5, 0, 0)[v]); v == 2 and weight(x0, y0, x1, y1, H, 2)
    if v != 3: flat(a, c, b, d, K, tuple(side), 'x', roof=DRY, **old_)
    else:                               # the work still goes on: straw lies on only half of the beams
        beams(a, c, b, d, K, 'x', **old_); straw_bed(a, -2.6, b, d, K, (.5, .5, 0, .35), DRY); face('dark', [(a+.2, c+.2, K-.15), (b-.2, c+.2, K-.15), (b-.2, -2.3, K-.15), (a+.2, -2.3, K-.15)], (1, 1, 1)); [box('black', q, z_, None, tone(.8, 1)) for q, z_ in (*(((a+.23+(b-a-.46)*(i+.5)/5, c+.23, K-.1), ((b-a-.46)/5-.02, .5, .36)) for i in range(5)), *(((x, c+.5+(i+.5)*.85, K-.1), (.5, .83, .36)) for x in (a+.23, b-.23) for i in range(3)))]; hay(-1.2, -7.0, .9); [beam((-5.1+.1*g, -6.9, 0), (-4.5+.1*g, -5.55, 2.9), .09, .09, 'bark') for g in (0, 6)]; [beam((-5.0+.6*i/8, -6.8+1.3*i/8, .2+2.6*i/8), (-4.4+.6*i/8, -6.8+1.3*i/8, .2+2.6*i/8), .08, .06, 'bark') for i in range(1, 8)]
    if v == 0: [pole((2.9, -3.9+.34*i, .17), (4.9, -3.7+.34*i, .17), .15, 'bark') for i in range(4)]; [pole((3.0, -3.7+.34*i, .44), (5.0, -3.5+.34*i, .44), .15, 'bark') for i in range(3)]; jar(3.4, -1.0)
    if v == 1: bench(1.0, 1.4, 1.4, PI/2); dry((.9, 4.6), (4.2, 4.5), (4.9, 3.2), (4.9, .3), h=.72); ground(.3, -.1, 4.8, 3.4, mat='soil'); ground(.3, 3.3, 4.2, 4.4, mat='soil'); garden(3.1, 2.5, 2.4, 2.6, 4)
    if v == 2: goods(-2.6, -1.0, 's'); jar(-1.4, -.9); bench(-4.0, -.75, 1.4); rough_stone(-1.0, -4.4, 0, .5); rough_stone(-.4, -4.8, 0, .4); rough_stone(-1.6, -4.9, 0, .45)
def lava_empty(v):                      # the family took the beams, the door and the shutters, and left. The walls wait
    T, t = 2.64, .55; (x0, y0, x1, y1), (a, c, b, d) = (((-4.3, -.9, 4.3, 4.3), (-4.3, -5.1, .2, -.9)), ((-4.2, -4.3, 1.1, 4.2), (1.1, -.2, 5.2, 4.2)), ((-4.3, -1.0, 4.3, 4.2), (.2, -5.2, 4.3, -1.0)), ((-1.1, -4.3, 4.3, 4.2), (-5.4, -4.3, -1.1, .1)))[v]; e = t/2
    W_ = lambda p, q, hs, *o: old(p, q, [(x, h*.44) for x, h in hs], [(x, *({'d': (1.05, 0, 2.0, 2.0, None), 'w': (.75, 1.05, 1.85, 1.85, None)}[k])) for x, k in o], t, 'lava', 3, 'black'); full = lambda l: ((0, 6), (l, 6))
    l, dd, wl, wd = x1-x0, y1-y0, b-a, d-c; ground(x0, y0, x1, y1, mat='soil'); ground(a, c, b, d, mat='soil')
    def main(f, r_, b_, l_, *o): W_((x0, y0+e), (x1, y0+e), f, *o[0]); W_((x1-e, y0), (x1-e, y1), r_, *o[1]); W_((x1, y1-e), (x0, y1-e), b_, *o[2]); W_((x0+e, y1), (x0+e, y0), l_, *o[3])
    if v == 0:                          # they left not long ago: the walls are whole, and a pile of old straw lies inside
        main(full(l), full(dd), full(l), full(dd), ((2.2, 'd'), (6.2, 'd'), (7.7, 'w')), ((2.6, 'w'),), ((2.2, 'w'), (6.0, 'w')), ((2.4, 'w'),)); W_((a+e, d), (a+e, c), full(wd), (2.2, 'w')); W_((a, c+e), (b, c+e), full(wl), (2.2, 'w')); W_((b-e, c), (b-e, d), full(wd), (2.4, 'd')); loft('brown', [ring(2.2, 2.0, 1.5, .03, 9), ring(2.0, 2.1, .9, .35, 9), ring(2.1, 2.0, .2, .5, 9)], [.15, .12, 0], STRAW); weeds((-3.2, 3.2), (-.6, -3.9), (1.2, -2.0), (3.0, -1.5)); jar(-3.5, .4)
    if v == 1:                          # the ground shook, and one corner fell
        main(((0, 6), (2.4, 6), (3.6, 4), (5.3, 1)), ((0, 1), (1.6, 2), (3.4, 5), (4.1, 6), (8.5, 6)), full(l), full(dd), ((1.6, 'd'),), ((6.0, 'd'),), ((2.6, 'w'),), ((2.4, 'w'), (6.2, 'w'))); W_((a, c+e), (b, c+e), ((0, 6), (2.5, 6), (4.1, 4)), (1.6, 'w')); W_((b-e, c), (b-e, d), ((0, 4), (2, 2), (4.4, 5))); W_((b, d-e), (a, d-e), ((0, 5), (1.5, 6), (4.1, 6)), (2.2, 'w')); [rough_stone(x, y, 0, s_) for x, y, s_ in ((1.4, -4.6, .6), (2.0, -3.7, .5), (1.9, -4.5, .4), (.2, -3.3, .5), (-.5, -2.6, .4), (2.3, -2.9, .45), (.7, -5.1, .45), (5.6, 1.6, .5), (4.3, 1.9, .5), (5.9, 2.3, .4), (1.3, -5.3, .35))]; weeds((.9, -2.4), (-2.8, 2.6), (3.0, 1.2), (2.9, -4.0), (-2.0, -1.5), (4.0, 3.3), (1.7, -1.7))
    if v == 2:                          # the lava came as far as this house, and then it became cold
        main(full(l), ((0, 6), (2, 6), (3.4, 4), (5.2, 2)), ((0, 2), (2, 3), (4, 6), (8.6, 6)), full(dd), ((2.0, 'd'), (6.4, 'd')), (), ((6.2, 'w'),), ((2.6, 'w'),)); W_((a+e, d), (a+e, c), full(wd), (2.2, 'd')); W_((a, c+e), (b, c+e), full(wl), (2.0, 'w')); W_((b-e, c), (b-e, d), full(wd), (2.2, 'w'))
        flow(5.0, 4.9, (3.4, 3.0, 2.7, 3.0, 3.3, 3.1, 3.6, 4.6, 5.0, 3.6, 2.5, 2.3, 2.7, 3.6, 4.1, 3.4, 2.7, 3.0), 1.25); flow(2.9, 2.7, (1.5, 1.6, 1.9, 1.3, .9, 1.0, .9, 1.1), .75); [boulder(*q, 7) for q in ((6.1, 4.2, .9, 1.9), (4.3, 6.1, 1.0, 1.75), (7.0, 6.0, .7, 1.6))]; [rough_stone(x, y, 0, z) for x, y, z in ((8.7, 4.2, .5), (1.0, 7.8, .5), (4.7, .6, .45))]
        weeds((-3, 2.6), (1.2, -3.4), (-1.4, -1.8), (-3.4, -1.7))
    if v == 3:                          # somebody else comes: the first new beams lie on the walls
        main(full(l), full(dd), full(l), full(dd), ((3.6, 'd'),), ((2.2, 'w'), (6.2, 'w')), ((2.6, 'w'),), ((2.0, 'w'), (5.4, 'd'))); W_((a, c+e), (b, c+e), ((0, 3), (1.6, 5), (4.3, 6)), (2.9, 'w')); W_((b, d-e), (a, d-e), ((0, 6), (2, 4), (4.3, 2))); W_((a+e, d), (a+e, c), ((0, 2), (2, 1), (4.4, 3))); beams(x0, y0, x1, y1, T-.02, 'x', r=.14, step=.66, part=(.5, 1)); [pole((-4.6, -6.3+.32*i, .15), (.6, -6.1+.32*i, .15), .14) for i in range(4)]; [pole((-4.4, -6.1+.32*i, .41), (.8, -5.95+.32*i, .41), .14) for i in range(2)]; hay(-3.4, 2.4, 1.0); weeds((-4.4, -2.9), (-2.2, -1.0), (-4.6, -.9)); [rough_stone(x, y, 0, s_) for x, y, s_ in ((-5.9, -1.2, .5), (-6.0, -2.3, .4), (-4.4, -1.9, .45))]
# ---------- Neresol, the cities. Lava stone with light plaster, and a roof of tiles
TILE = ((.84, .8, .78), (1, 1, 1)); PW = dict(mat='door', frame='black'); PD = dict(mat='door', frame='black', step='black')
def plain_walls(x0, y0, x1, y1, h, z=0, mat='plaster', **k): return body(x0, y0, x1, y1, h, mat, z=z, **{**(dict(lump=.045, cells=2.1, proud=0) if mat == 'plaster' else dict(lump=.07, cells=1.5, deep=.35, edge=.08, proud=8)), **k})
def stand_up(S, skip='', hi=(.5, .95)): [(S[k].build(), hi and lava_foot(S[k], hi)) for k in S if k not in skip]
def pane(S, x, z, w=.8, h=1.05, shut='lr', bars=True):  # a window of glass
    S.window(x, z, w, h, fill='glass', shut=shut, **PW); P = S.P
    if bars and 'c' not in shut: beam(P(x, z, -.22), P(x, z+h, -.22), .06, .06, ends=False); beam(P(x-w/2, z+h*.55, -.22), P(x+w/2, z+h*.55, -.22), .06, .06, ends=False)
def caps(a, b, gap=1.1):                 # the round tiles on a ridge
    a, b = V(a), V(b); l = (b-a).length
    if l < .2: return
    n = max(1, round(l/gap)); [beam(a.lerp(b, i/n)-V((0, 0, .05)), a.lerp(b, (i+1)/n)-V((0, 0, .05)), .3, .28, 'ridge', t=tone(.78, 1)) for i in range(n)]
def tiled(x0, y0, x1, y1, h, ry=0, ends='hh', m=.44, over=.5, mat='plaster', th=.17, side=.3, raft=1.1, gap=1.1, cell=1.5):
    """a roof of tiles. ry: 1 when the ridge goes from front to back. ends, left or front first: h a fourth side of roof, g a triangle of wall, b inside another part"""
    w, d = (y1-y0, x1-x0) if ry else (x1-x0, y1-y0); M = Matrix.Rotation(PI/2*ry, 3, 'Z'); c = V(((x0+x1)/2, (y0+y1)/2, h)); P = lambda x, y, z: c+M @ V((x, y, z)); rise = m*d/2; run = d/2+over; lo = -over*m; k = dict(th=th, mat='tile', color=TILE, lump=.03, hem=.02, cell=cell, under=(.5, .42, .36))
    low = [w/2+{'h': over, 'g': side, 'b': 0}[e] for e in ends]; top = [max(0, w/2-d/2) if e == 'h' else q for e, q in zip(ends, low)]; up = V((0, 0, th*math.hypot(1, m)))
    slope(P(-low[0], -run, lo), P(low[1], -run, lo), P(top[1], 0, rise), P(-top[0], 0, rise), **k); slope(P(low[1], run, lo), P(-low[0], run, lo), P(-top[0], 0, rise), P(top[1], 0, rise), **k); caps(P(-top[0], 0, rise)+up, P(top[1], 0, rise)+up, gap)
    for e, s, l, t in zip(ends, (-1, 1), low, top):
        if e == 'h': slope(P(s*l, -s*run, lo), P(s*l, s*run, lo), P(s*t, 0, rise), P(s*t, 0, rise), **k); [caps(P(s*l, g*run, lo)+up, P(s*t, 0, rise)+up, gap) for g in (-1, 1)]
        if e == 'g': gable_wall(P(s*w/2, -s*d/2, 0), M @ V((0, s, 0)), d, rise, mat)
    if raft:                            # the ends of the poles below the roof
        for s in (-1, 1): n = max(2, round((w-.4)/raft)); [beam(P(-w/2+.2+(w-.4)*i/n, s*(d/2-.1), .1*m-.08), P(-w/2+.2+(w-.4)*i/n, s*(run-.08), lo+.08*m-.08), .11, .13, 'wood') for i in range(n+1)]
        for e, s in zip(ends, (-1, 1)):
            if e == 'h': n = max(2, round((d-.4)/raft)); [beam(P(s*(w/2-.1), -d/2+.2+(d-.4)*i/n, .1*m-.08), P(s*(w/2+over-.08), -d/2+.2+(d-.4)*i/n, lo+.08*m-.08), .11, .13, 'wood') for i in range(n+1)]
    return rise
def bare(S, x, z, r=.6, e=.055):        # the plaster fell off here, and the black stones show
    n = max(3, round(r*2/.27))
    for i in range(n):
        t = (i+.5)/n*2-1; w = r*1.3*math.sqrt(1-t*t)+.1; a, b = x-w*rnd.uniform(.7, 1.1), x+w*rnd.uniform(.7, 1.1); z0 = z-r+i*.27; m = max(1, round((b-a)/.5)); q = [a+(b-a)*k/m+(rnd.uniform(-.08, .08) if 0 < k < m else 0) for k in range(m+1)]
        for k in range(m): face('black', [S.P(u, v, e) for u, v in ((q[k], z0), (q[k+1], z0), (q[k+1], z0+.27), (q[k], z0+.27))], tone(.75, 1), None, S.u)
def smoke_stack(x, y, z0, z1, w=.75): chimney(x, y, z0, z1, w, 'lava', 'black', .9, 1.35)
def leaf_rows(S, zs, ks='FRBL', h=.46): [leafrow(S[k].P, -.1, S[k].w+.1, z, e=.12, h=h, mat='leavesfire', edge='wood') for k in ks for z in zs]
def hood(S, x, w, z, d=.8):             # a small roof of tiles above a door
    P = S.P; [beam(P(x+a*(w/2-.15), z-.55, .05), P(x+a*(w/2-.15), z-.02, d*.8), .1, .1) for a in (-1, 1)]; [beam(P(x+a*(w/2-.15), z+.0, 0), P(x+a*(w/2-.15), z-.06, d), .1, .12) for a in (-1, 1)]; slope(P(x-w/2, z-.02, d+.1), P(x+w/2, z-.02, d+.1), P(x+w/2, z+.42, 0), P(x-w/2, z+.42, 0), .13, 'tile', TILE, cell=1.2, lump=.02, hem=.02)
def mouth(P, x, z, r, e=.06):           # the mouth of a furnace with its fire
    arc = arch_points(r, z+r*.35, z+r*1.25, 6); face('lit', [P(x-r, z, e), P(x+r, z, e), *[P(x+a, b, e) for a, b in arc[::-1]]], (1, .82, .6)); face('dark', [P(x-r, z+r*.75, e+.01), P(x+r, z+r*.75, e+.01), *[P(x+a, b, e+.01) for a, b in arc[::-1] if b > z+r*.75]], (1, 1, 1)); voussoirs(lambda a, b, c=0: P(x+a, b, c), arc, 'black', 7, .3, .16); box('black', P(x, z-.16, .25), (r*2+.7, .6, .16), at(P(0, 0)-V((0, 0, P(0, 0).z)), P(1, 0)-P(0, 0))[1])
def workshop(x0, x1, y0, top, n, r, deep=2.6, mat='plaster'):    # open arches on the street, and the room behind them. Returns a place on the wall at the back
    arcade(x0, x1, y0, y0+.6, top, n, r, top-.42-r*.82, mat, 'black'); yb = y0+deep; dk = (.62, .6, .58)
    for q in ([(x0+.25, yb, 0), (x1-.25, yb, 0), (x1-.25, yb, top), (x0+.25, yb, top)], [(x0+.25, y0+.55, 0), (x0+.25, yb, 0), (x0+.25, yb, top), (x0+.25, y0+.55, top)], [(x1-.25, yb, 0), (x1-.25, y0+.55, 0), (x1-.25, y0+.55, top), (x1-.25, yb, top)]): face('lava', q, (.95, .92, .9), (0, 0, 0))
    face('wood', [(x0, yb, top-.03), (x1, yb, top-.03), (x1, y0+.55, top-.03), (x0, y0+.55, top-.03)], dk, None, (1, 0, 0)); face('soil', [(x0, y0, .02), (x1, y0, .02), (x1, yb, .02), (x0, yb, .02)], (.8, .8, .8)); return at((0, yb, 0), (1, 0, 0))[0]
def tile_narrow(v):                     # plaster costs money, so the black stone shows. One room on each floor
    X, Y, F, H = 2.05, 3.5, 2.75, 5.5
    S = plain_walls(-X, -Y, X, Y, H, mat='lava'); f, r_, b, l = [S[k] for k in 'FRBL']
    if v == 0: f.door(1.25, 1.0, 2.05, **PD); pane(f, 3.0, 1.15, .65, .8, 'r'); pane(f, 2.05, F+.9, .8, 1.0); b.door(2.8, .95, 1.95, **PD); pane(b, 2.05, F+.9, .7, .9, 'l'); stand_up(S); tiled(-X, -Y, X, Y, H, 1, 'gg', .5, .18, 'lava'); smoke_stack(.9, 1.6, H+.3, H+2.1, .65)
    if v == 1:                          # the family paid for plaster on the side that the street sees
        S['F'] = f = plain_walls(-X, -Y, X, Y, H)['F']; f.door(2.9, 1.0, 2.05, **PD); pane(f, 1.2, 1.15, .7, .8, 'lr'); pane(f, 1.15, F+.9, .7, 1.0, 'l'); pane(f, 2.95, F+.9, .7, 1.0, 'r'); pane(b, 1.3, F+.9, .7, .9, 'lr'); b.door(2.9, .95, 1.95, **PD); stand_up(S); tiled(-X, -Y, X, Y, H, 0, 'gg', .4, .5, 'lava', side=.1); smoke_stack(-1.3, 2.0, H+.2, H+2.0, .65)
    if v == 2:                          # a stair at the side goes up to the room above, and below is a store
        wide_door(f, 1.6, 1.7, 2.1); pane(f, 3.2, 1.3, .5, .6, 'c'); pane(f, 1.2, F+.9, .7, 1.0, 'lr'); pane(f, 3.0, F+.9, .7, 1.0, 'r'); a = flight(r_.P, r_.M, .6, F, 1, 1.0, .28, 'black'); r_.door(a, .95, 1.95, z=F, mat='door', frame='black', step=None); pane(b, 2.0, F+.9, .7, .9, 'lr'); pane(b, 1.0, 1.2, .55, .65, 'c'); stand_up({k: S[k] for k in 'FBL'}); r_.build(); tiled(-X, -Y, X, Y, H, 1, 'hh', .46, .35, 'lava')
    if v == 3:                          # the roof has one side, and the rain runs to the back
        f.door(3.0, 1.0, 2.05, **PD); pane(f, 1.25, 1.15, .7, .8, 'l'); f.door(1.3, .95, 2.0, z=F, mat='door', frame='black', step=None); pane(f, 3.1, F+.95, .65, .95, 'r'); b.door(1.3, .95, 1.95, **PD); pane(b, 2.8, F+.7, .7, .85, 'lr'); stand_up(S); gallery(f, .3, 2.5, F, .9); t = 1.5; m = t/(2*Y)
        for s_, q in ((S['L'], 1), (r_, 0)): a, c = (s_.P(0, H), s_.P(s_.w, H)); face('lava', [a, c, (c if q else a)+V((0, 0, t))], tone(.95, 1), (a.x, a.y, 0), s_.u)
        face('lava', [f.P(0, H), f.P(f.w, H), f.P(f.w, H+t), f.P(0, H+t)], tone(.95, 1), (f.o.x, f.o.y, 0), f.u); e = .4; slope((X+.15, Y+e, H-e*m), (-X-.15, Y+e, H-e*m), (-X-.15, -Y-e, H+t+e*m), (X+.15, -Y-e, H+t+e*m), .17, 'tile', TILE, cell=1.5, lump=.03, hem=.02); beam((-X-.15, -Y-e, H+t+e*m+.08), (X+.15, -Y-e, H+t+e*m+.08), .2, .24, 'wood'); [beam((x, -Y+.1, H+t-.1), (x, -Y-e+.06, H+t+e*m-.1), .11, .13) for x in (-1.8, -.6, .6, 1.8)]; smoke_stack(1.2, .6, H+.5, H+2.4, .65)
def tile_normal(v):                     # one family. All four sides get the same roof, so the rain runs off evenly from the plaster
    X, Y = ((3.5, 3.5), (4.1, 3.2), (3.6, 3.6), (3.3, 3.9))[v]; F, H = 2.95, (6.0, 5.9, 6.1, 6.4)[v]; S = plain_walls(-X, -Y, X, Y, H); f, r_, b, l = [S[k] for k in 'FRBL']; up = lambda s_, *q: [pane(s_, x*s_.w/7, F+.95, .8, 1.1, k) for x, k in q]; dn = lambda s_, *q: [pane(s_, x*s_.w/7, 1.2, .7, .9, k) for x, k in q]; top = lambda **k: tiled(-X, -Y, X, Y, H, int(Y > X), 'hh', (.44, .4, .5, .42)[v], .6, **k)
    if v == 0: f.door(2.1, 1.1, 2.15, **PD); dn(f, (5.0, 'lr')); up(f, (2.1, 'lr'), (5.0, 'lr')); up(r_, (1.9, 'lr'), (5.1, 'l')); dn(r_, (5.1, 'c')); up(b, (2.2, 'r'), (4.9, 'lr')); b.door(4.9, 1.0, 2.0, **PD); up(l, (3.5, 'lr')); stand_up(S); bare(f, 3.6, .95, .45); bare(r_, 2.6, 1.3, .6); top(); smoke_stack(1.7, 1.5, H+.6, H+2.5)
    if v == 1:                          # a balcony above the door
        f.door(4.1, 1.15, 2.15, **PD); dn(f, (1.4, 'lr'), (5.7, 'r')); f.door(4.1, 1.05, 2.05, z=F, mat='door', frame='black', step=None); up(f, (1.3, 'l'), (5.7, 'r')); up(r_, (3.5, 'lr')); dn(r_, (1.8, 'lr')); r_.door(5.4, 1.0, 2.0, **PD); up(b, (1.8, 'lr'), (5.2, 'lr')); dn(b, (3.4, 'c')); up(l, (2.0, 'r'), (5.0, 'lr')); stand_up(S); gallery(f, 2.6, 5.6, F, 1.1); bare(l, 3.4, 1.2, .55); top(); smoke_stack(-1.9, .8, H+.7, H+2.4); cloth(f.P, 2.85, 3.7, F-.1, F+.98, 1.15, 0)
    if v == 2:                          # the lower floor opens to the street with two arches, where the family works in the shade
        f = S['F'] = Side((-X, -Y, F), (1, 0, 0), 2*X, H-F, 'plaster', lump=.045, cells=2.1); [pane(f, x, .95, .8, 1.1, k) for x, k in ((1.5, 'lr'), (3.5, 'r'), (5.5, 'lr'))]; up(r_, (1.8, 'l'), (4.8, 'lr')); dn(r_, (4.6, 'lr')); up(b, (2.0, 'lr'), (5.2, 'r')); b.door(2.0, 1.0, 2.0, **PD); dn(b, (5.2, 'lr')); up(l, (1.9, 'lr'), (5.1, 'lr')); dn(l, (2.2, 'c')); f.build(); stand_up({k: S[k] for k in 'RBL'})
        P = workshop(-X, X, -Y, F, 2, 1.3, 2.2); I = Side((-X+.3, -Y+1.85, 0), (1, 0, 0), 2*X-.6, F-.05, 'plaster'); I.door(4.7, 1.1, 2.1, **{**PD, 'step': None}); pane(I, 1.9, 1.1, .8, .9, 'lr'); I.build(); bench(-1.9, -Y+1.6, 1.6); jar(2.9, -Y+1.4); jar(2.4, -Y+1.7, 0, .85); bare(r_, 6.0, 1.6, .5); top(); smoke_stack(-1.5, 1.8, H+.6, H+2.5)
    if v == 3:                          # a stair of stone goes up to the door, above a low store
        a = flight(f.P, f.M, 1.2, 1.1, 1, 1.15, .32, 'black'); f.door(a, 1.1, 2.1, z=1.1, mat='door', frame='black', step=None); pane(f, 5.8, 1.9, .7, .85, 'r'); up(f, (1.6, 'lr'), (4.0, 'l'), (5.9, 'lr')); wide_door(r_, 2.0, 1.5, 1.55); pane(r_, 5.0, 1.9, .7, .85, 'lr'); up(r_, (2.0, 'r'), (5.0, 'lr')); up(b, (1.8, 'lr'), (5.0, 'lr')); pane(b, 3.4, 1.9, .7, .85, 'l'); up(l, (3.5, 'lr')); pane(l, 1.9, 1.9, .7, .85, 'c'); stand_up({k: S[k] for k in 'RBL'}); f.build(); lava_foot(Side(f.P(a+.8, 0), f.u, f.w-a-.8, 1, 'lava'), (.5, .95)); hood(f, a, 1.7, 3.75, .9); bare(f, 1.0, 2.5, .5); top(); smoke_stack(1.8, -.9, H+.7, H+2.5)
def tile_high(v):                       # a house gives one vote, but a floor gives rent. So the owner builds up, and around the corner of the plot
    F = 2.9; H = 3*F; tiled = functools.partial(globals()['tiled'], raft=1.6, cell=1.9); pn = lambda s_, i, *q: [pane(s_, x, F*i+(.95 if i else 1.2), .75, 1.05 if i else .85, k, bars=i < 2) for x, k in q]
    if v == 0:                          # a stair in the corner goes to the tenants. The newer part is one floor lower
        S = plain_walls(-5.5, -4.5, .5, 4.5, H); T = plain_walls(.5, -.5, 5.5, 4.5, 2*F); f, r_, b, l = [S[k] for k in 'FRBL']; t = T['F']; f.door(1.7, 1.1, 2.15, **PD); pn(f, 0, (4.3, 'lr')); [pn(f, i, (1.7, q), (4.3, 'lr')) for i, q in ((1, 'lr'), (2, 'l'))]; pn(r_, 1, (1.9, 'lr')); pn(r_, 2, (1.9, 'r'), (6.4, 'lr')); [pn(l, i, (2.4, 'lr'), (6.6, q)) for i, q in ((1, 'r'), (2, 'lr'))]; pn(l, 0, (4.4, 'c')); pn(b, 1, (3.0, 'lr')); pn(b, 2, (1.7, 'l'), (4.3, 'lr')); a = flight(t.P, t.M, 4.85, F, -1, 1.1, .27, 'black'); t.door(a, 1.0, 2.0, z=F, mat='door', frame='black', step=None); pn(t, 1, (3.6, 'lr')); pn(T['R'], 1, (2.5, 'lr')); pn(T['R'], 0, (2.5, 'c')); pn(T['B'], 1, (1.6, 'lr')); T['B'].door(3.4, 1.0, 2.0, **PD)
        stand_up(S); stand_up(T, 'LF'); t.build(); tiled(-5.5, -4.5, .5, 4.5, H, 1); tiled(.5, -.5, 5.5, 4.5, 2*F, 0, 'bh'); bare(f, 3.1, 1.0, .5); bare(l, 3.4, 3.6, .7); smoke_stack(-4.2, 1.8, H+.4, H+2.4); smoke_stack(4.3, 3.2, 2*F+.3, 2*F+2.1, .65)
    if v == 1:                          # each floor has its own door on a floor of wood
        S = plain_walls(-5.5, -4.5, .5, 4.5, H); T = plain_walls(.5, -.3, 5.6, 4.5, H); f, r_, b, l = [S[k] for k in 'FRBL']; t = T['F']; f.door(4.3, 1.1, 2.15, **PD); pn(f, 0, (1.7, 'lr')); [pn(f, i, (1.6, 'lr'), (3.0 if i == 1 else 4.4, 'r'), *(((4.5, 'lr'),) if i == 1 else ())) for i in (1, 2)]; [pn(l, i, (2.2, 'lr'), (6.8, 'l')) for i in (1, 2)]; [pn(b, i, (3, 'lr')) for i in (0, 1, 2)]; [pn(T['R'], i, (2.4, q)) for i, q in ((0, 'c'), (1, 'lr'), (2, 'r'))]; [pn(T['B'], i, (2.5, 'lr')) for i in (1, 2)]
        t.door(1.4, 1.0, 2.0, **PD); [t.door(x, 1.0, 2.0, z=F*i, mat='door', frame='black', step=None) for i in (1, 2) for x in (1.3, 3.9)]; pn(r_, 1, (1.2, 'lr')); pn(r_, 2, (1.6, 'l')); stand_up(S); stand_up(T, 'L'); tiled(-5.5, -4.5, .5, 4.5, H, 1); tiled(-2.5, -.3, 5.6, 4.5, H, 0, 'bh'); P = t.P
        for i in (1, 2):
            gallery(t, .1, 5.0, F*i, 1.15); x0, s_ = (4.7, -1) if i == 1 else (.5, 1); z0 = F*(i-1); [beam(P(x0, z0+.05, d), P(x0+s_*2.9, F*i, d), .1, .2, 'woodlight') for d in (1.25, 1.95)]; [beam(P(x0+s_*2.9*(j+.5)/9, z0+.1+(F-.1)*(j+.5)/9, 1.25), P(x0+s_*2.9*(j+.5)/9, z0+.1+(F-.1)*(j+.5)/9, 1.95), .24, .06, 'woodlight') for j in range(9)]
            box('woodlight', P(x0+s_*3.3, F*i-.04, 1.55), (.95, .95, .07), t.M)
        box('woodlight', P(.5, F-.04, 1.55), (1.3, .95, .07), t.M); [beam(P(x, 0, 2.0), P(x, F*n, 2.0), .13, .13) for x, n in ((.0, 1), (4.2, 2))]; cloth(P, 2.3, 3.2, 2*F-.3, 2*F+.95, 1.2, 0); bare(f, 2.9, .9, .4); bare(l, 4.4, 1.3, .7); smoke_stack(-3.9, 2.0, H+.5, H+2.4)
    if v == 2:                          # the newer part stands above a way to the yard
        S = plain_walls(-1.0, -4.5, 5.0, 4.5, H); T = plain_walls(-6.0, -4.5, -1.0, .5, 2*F+.4); f, r_, b, l = [S[k] for k in 'FRBL']; t = T['F']; f.door(4.3, 1.1, 2.15, **PD); pn(f, 0, (1.7, 'lr')); [pn(f, i, (1.6, 'lr'), (4.3, q)) for i, q in ((1, 'lr'), (2, 'r'))]; [pn(r_, i, (2.2, 'lr'), (6.8, 'lr')) for i in (1, 2)]; pn(r_, 0, (4.6, 'lr')); [pn(b, i, (1.7, 'lr'), (4.3, 'l')) for i in (1, 2)]; b.door(3.0, 1.0, 2.0, **PD); pn(l, 2, (6.8, 'lr'), (2.0, 'r')); pn(l, 1, (2.0, 'lr')); wide_door(t, 2.5, 2.5, 2.5); [T['B'].holes.append((1.25, 0, 2.5, 2.5, 'dark')), bar(T['B'].P, .9, 4.1, 2.62, h=.26)]; [pn(t, 1, (x, q)) for x, q in ((1.3, 'l'), (3.6, 'lr'))]; pn(T['L'], 1, (2.4, 'lr')); pn(T['B'], 1, (2.5, 'lr')); a = flight(l.P, l.M, .3, F, 1, 1.05, .27, 'black')
        stand_up(S, 'L'); l.build(); stand_up(T, 'R'); tiled(-1.0, -4.5, 5.0, 4.5, H, 1, 'gg', side=.35); tiled(-6.0, -4.5, -1.0, .5, 2*F+.4, 0, 'hb'); hatch(f.P, f.M, 3.0, H+.2, .7, .75, 'door'); bare(r_, 3.0, 2.4, .7); bare(t, 4.4, 2.0, .35); smoke_stack(3.6, 1.8, H+.4, H+2.4); smoke_stack(-4.6, -.8, 2*F+.8, 2*F+2.5, .65)
    if v == 3:                          # the owner added one more floor, of wood, on a part of the roof
        S = plain_walls(-5.5, -4.5, .5, 4.5, H); T = plain_walls(.5, -4.5, 5.5, .6, H-F); f, r_, b, l = [S[k] for k in 'FRBL']; t = T['F']; f.door(3.0, 1.1, 2.15, **PD); pn(f, 0, (1.2, 'l'), (4.9, 'r')); [pn(f, i, (1.5, 'lr'), (4.4, 'lr')) for i in (1, 2)]; [pn(l, i, (x, 'lr')) for i, x in ((0, 3.0), (1, 2.2), (1, 6.6), (2, 4.4))]; pn(b, 1, (1.8, 'lr'), (4.4, 'r')); pn(b, 2, (3.0, 'lr')); b.door(4.4, 1.0, 2.0, **PD); wide_door(t, 2.5, 2.6, 2.3); pn(t, 1, (1.4, 'lr'), (3.6, 'r')); pn(T['R'], 1, (2.5, 'lr')); pn(T['R'], 0, (2.6, 'c')); pn(r_, 2, (2.4, 'l'), (6.8, 'lr')); q = T['B']; a = flight(q.P, q.M, .2, F, 1, 1.05, .25, 'black'); q.door(a, .9, 2.0, z=F, mat='door', frame='black', step=None); stand_up(S); stand_up(T, 'LB'); q.build()
        y = -.4; h2 = H+2.3
        for o_, u_, w_, q in (((-5.6, y, H-.3), (1, 0, 0), 6.2, 1.9), ((.6, y, H-.3), (0, 1, 0), 5.0, 2.4), ((.6, 4.6, H-.3), (-1, 0, 0), 6.2, 3.6), ((-5.6, 4.6, H-.3), (0, -1, 0), 5.0, 2.4)):
            P, M, _ = at(o_, u_); hs = [(q, 1.2, .75, .85)]; BUILD.planks(P, w_, 0, 2.55, hs, None, 'bark', .28); BUILD.frame(P, M, *hs[0]); [boards(P, M, q+a*.58, 1.22, .4, .8, .1, 'door', 2) for a in (-1, 1)]; beam(P(.03, 0, .03), P(.03, 2.55, .03), .2, .2); beam(P(.1, 2.3, .03), P(w_-.1, 2.3, .03), .12, .55, 'bark')
        tiled(-5.6, y, .6, 4.6, h2, 0, 'hh'); tiled(-5.5, -4.5, .5, y+.05, H, 0, 'hh', over=.45); tiled(.5, -4.5, 5.5, .6, H-F, 0, 'bh'); bare(l, 5.0, .95, .6); bare(f, 3.0, 3.6, .5); smoke_stack(4.2, -.8, H-F+.3, H-F+2.1, .65)
def tile_furnace(v):                    # the owner bakes, or melts glass. The arch is open to the street, and the thick chimney takes one corner
    X, F, H = 4.0, 3.1, 6.2; S = plain_walls(-X, -X, X, X, H); f, r_, b, l = [S[k] for k in 'FRBL']; U = S['F'] = Side((-X, -X, F), (1, 0, 0), 2*X, H-F, 'plaster', lump=.045, cells=2.1); up = lambda s_, *q: [pane(s_, x, F+.95, .8, 1.1, k) for x, k in q]; uf = lambda *q: [pane(U, x, .95, .8, 1.1, k) for x, k in q]; rest = lambda: (U.build(), stand_up({k: S[k] for k in 'RBL'}))
    def stack(x, y, z1, w=1.9, round_=True, z0=0):
        if round_: n = 10; zs = np.linspace(z0, z1, 8); loft('lava', [ring(x, y, w*(.62-.2*(z-z0)/(z1-z0)), z, n) for z in zs], [.0]+[.04]*6+[0], t=(.86, 1)); loft('black', [ring(x, y, w*.5, z1-.05, n), ring(x, y, w*.54, z1+.35, n)], tri=False, bottom=True); face('dark', ring(x, y, w*.34, z1+.36, n), (1, 1, 1))
        else: chimney(x, y, z0, z1, w, 'lava', 'black', .8, 1.25)
    if v == 0:                          # a bakery: the bread lies on a table of stone before the arch
        P = workshop(-X, 1.6, -X, F, 1, 1.9, 2.8); Z = Side((1.6, -X, 0), (1, 0, 0), X-1.6, F, 'plaster', lump=.045); Z.door(1.2, 1.05, 2.1, **PD); Z.build(); uf((1.5, 'lr'), (4.0, 'lr'), (6.5, 'lr')); mouth(P, -1.2, .9, .75); up(r_, (2.0, 'lr'), (4.6, 'l')); pane(r_, 4.2, 1.2, .7, .9, 'lr'); up(b, (3.6, 'r'), (6.0, 'lr')); b.door(6.0, 1.0, 2.0, **PD); up(l, (4.0, 'lr')); pane(l, 5.2, 1.2, .7, .9, 'c'); rest(); tiled(-X, -X, X, X, H, 0, 'hh', .44, .55); stack(X-.9, X-.9, 10.6, 2.1, z0=0)
        box('black', (-2.9, -X-.65, 0), (1.7, .55, .72)); box('black', (-2.9, -X-.65, .72), (2.0, .8, .14)); [loft('end', [ring(-3.5+.4*i, -X-.65+.14*(-1)**i, .17, .86, 7), ring(-3.5+.4*i, -X-.65+.14*(-1)**i, .13, 1.0, 7)], tri=False, t=(.7, .9)) for i in range(4)]; bare(r_, 5.8, 2.0, .6); sack(2.0, -X-.5)
    if v == 1:                          # glass: two arches let the heat out, and the chimney is at the street
        P = workshop(-1.6, X, -X, F, 2, 1.1, 3.0); mouth(P, .2, .8, .55); mouth(P, 2.4, .8, .55); Z = Side((-X, -X, 0), (1, 0, 0), 2.4, F, 'plaster', lump=.045); Z.build(); uf((3.6, 'lr'), (6.2, 'lr')); up(r_, (2.2, 'lr'), (5.8, 'r')); r_.door(5.6, 1.05, 2.05, **PD); up(b, (2, 'lr'), (5.6, 'lr')); pane(b, 4.0, 1.2, .7, .9, 'c'); up(l, (2.4, 'l'), (5.0, 'lr')); pane(l, 2.4, 1.2, .7, .9, 'lr'); rest(); tiled(-X, -X, X, X, H, 1, 'gg', .44, .5); stack(-X+.95, -X+.6, 11.2, 2.3, False); crate(3.4, -X-.7, 0, .7, .2); crate(2.5, -X-.8, 0, .7, -.1); bare(l, 4.0, 2.6, .7); hatch(U.P, U.M, 4.9, H-F+.25, .8, .8, 'door')
    if v == 2:                          # the furnace is a round dome of stone that comes out of the side wall
        P = workshop(-2.6, 2.6, -X, F, 1, 1.75, 2.4); [Side((x, -X, 0), (1, 0, 0), 1.4, F, 'plaster', lump=.045).build() for x in (-X, 2.6)]; I = Side((-2.3, -X+2.05, 0), (1, 0, 0), 4.6, F-.05, 'lava'); I.door(3.3, 1.1, 2.1, **{**PD, 'step': None}); I.build(); mouth(at((0, -X+2.05, 0), (1, 0, 0))[0], -1.0, .85, .6); uf((1.3, 'lr'), (4.0, 'l'), (6.7, 'lr')); up(r_, (4.0, 'lr')); pane(r_, 6.4, 1.2, .7, .9, 'lr'); up(b, (1.8, 'lr'), (4.4, 'lr')); b.door(3.2, 1.0, 2.0, **PD); up(l, (1.8, 'lr'), (6.4, 'r')); rest(); tiled(-X, -X, X, X, H, 0, 'gg', .42, .5, side=.3)
        loft('lava', [ring(-X-.5, 1.0, 1.9, 0, 12), ring(-X-.5, 1.0, 1.95, 1.0, 12), ring(-X-.5, 1.0, 1.6, 2.0, 12), ring(-X-.5, 1.0, .9, 2.7, 12)], [0, .06, .06, .04], t=(.85, 1)); stack(-X-.5, 1.0, 10.2, 1.5, z0=2.4); M_ = at((-X-.5, 1.0-1.9, 0), (1, 0, 0))[0]; mouth(M_, 0, .55, .45, .02); jar(-5.9, -2.0); jar(-5.4, -2.3, 0, .8); bare(r_, 2.0, 1.4, .6)
    if v == 3:                          # the workshop goes out on the street below its own roof, and the family has the quiet side
        P = workshop(-.6, X, -X, F, 1, 1.7, 2.8); mouth(P, 1.2, .9, .7); Z = Side((-X, -X, 0), (1, 0, 0), 3.4, F, 'plaster', lump=.045); Z.door(1.2, 1.05, 2.1, **PD); pane(Z, 2.6, 1.2, .6, .85, 'r'); Z.build(); uf((1.3, 'lr'), (3.6, 'r')); up(r_, (1.6, 'lr'), (3.8, 'lr')); up(b, (4.4, 'lr'), (6.6, 'l')); pane(b, 5.4, 1.2, .7, .9, 'lr'); up(l, (2.0, 'lr'), (5.6, 'lr')); pane(l, 4.0, 1.2, .7, .9, 'lr'); rest(); tiled(-X, -X, X, X, H, 0, 'hh', .44, .55); stack(X-.55, X-.6, 11.0, 2.2, False)
        d = 2.6; [beam((x, -X-d, 0), (x, -X-d, 2.55), .22, .22, 'wood') for x in (-.4, 1.7, 3.8)]; beam((-.7, -X-d, 2.6), (4.1, -X-d, 2.6), .22, .22, 'woodlight'); slope((-.9, -X-d-.4, 2.55), (4.3, -X-d-.4, 2.55), (4.3, -X, 3.62), (-.9, -X, 3.62), .17, 'tile', TILE, cell=1.5, lump=.03, hem=.02); [beam((x, -X, 3.5), (x, -X-d-.3, 2.66), .12, .14) for x in (-.4, 1.0, 2.4, 3.8)]; box('black', (2.9, -X-1.7, 0), (1.5, .7, .8)); crate(.4, -X-2.0, 0, .7, .2); sack(-.1, -X-1.0); bare(l, 2.4, 2.3, .6)
def tile_noble(v):                      # three wings around a court. Hungry people broke such gates once, so the gate is thick, and no window is near the ground
    F = 3.0; a, b, back = ((3, 2, 2), (4, 2, 2), (3, 3, 2), (2, 3, 3))[v]; X, Y, w = 7.5, 6.0, 4.9; xi = X-w; bd = 5.0; yb = Y-bd
    L = plain_walls(-X, -Y, -xi, Y, a*F, cells=4); R_ = plain_walls(xi, -Y, X, Y, b*F, cells=4); B = plain_walls(-xi, yb, xi, Y, back*F, cells=4); cheap = lambda s_, i, *q: [pane(s_, x, F*i+1.0, .8, 1.15, k, bars=False) for x, k in q]
    for S, n, s_ in ((L, a, -1), (R_, b, 1)):
        for i in range(1, n): cheap(S['F'], i, (1.45, 'lr'), (w-1.45, 'lr')); cheap(S['L' if s_ < 0 else 'R'], i, *((3.0, 'r'), (9.0, 'l')) if (i+v) % 2 else ((6.0, 'lr'),)); cheap(S['B'], i, (w/2, 'r')); cheap(S['R' if s_ < 0 else 'L'], i, (3.4 if s_ < 0 else 8.6, 'lr'))
        S['R' if s_ < 0 else 'L'].door(5.2 if s_ < 0 else 6.8, 1.1, 2.1, **PD); S['B'].slit(w/2, 1.7, .7, .3); S['L' if s_ < 0 else 'R'].slit(6, 1.7, .7, .3)
        stand_up(S); leaf_rows(S, [F*i-.1 for i in range(1, n)], 'FL' if s_ < 0 else 'FR'); q = S['R' if s_ < 0 else 'L']; [leafrow(q.P, 0 if s_ < 0 or i > back else bd, 2*Y if s_ > 0 or i > back else 2*Y-bd, F*i-.1, e=.12, h=.46, mat='leavesfire', edge='wood') for i in range(1, n)]
        corners(2.6, *(((-X, -Y, 1, 1), (-xi, -Y, -1, 1)) if s_ < 0 else ((X, -Y, -1, 1), (xi, -Y, 1, 1))), mat='black')
    for i in range(1, back): cheap(B['F'], i, (1.4, 'lr'), (2*xi-1.4, 'lr')); cheap(B['B'], i, (xi, 'lr'))
    if v == 3:                          # open arches along the back of the court
        n = 2; B['F'] = Side((-xi, yb, F), (1, 0, 0), 2*xi, (back-1)*F, 'plaster', lump=.045, cells=2.1); [pane(B['F'], x, F*i+1.0, .8, 1.15, 'lr', bars=False) for i in range(back-1) for x in (1.4, 2*xi-1.4)]; workshop(-xi, xi, yb, F, 2, .98, 1.9); I = Side((-xi+.3, yb+1.55, 0), (1, 0, 0), 2*xi-.6, F-.05, 'plaster'); I.door(3.4, 1.2, 2.2, **{**PD, 'step': None}); I.build()
    else: B['F'].door(xi, 1.4, 2.35, **PD)
    [B[k].build() for k in 'FB'+'L'*(back > a)+'R'*(back > b)]; v != 3 and lava_foot(B['F'], (.5, .95)); lava_foot(B['B'], (.5, .95)); [leafrow(B['F'].P, 0, 2*xi, F*i-.1-(F if v == 3 else 0), e=.12, h=.46, mat='leavesfire', edge='wood') for i in range(1, back)]
    e = dict(over=.55, cell=4.5, raft=2.4, gap=1.9); tiled(-X, -Y, -xi, Y, a*F, 1, 'hh', **e); tiled(xi, -Y, X, Y, b*F, 1, 'hh' if v != 2 else 'gg', **e); k = ('b' if back <= a else 'h')+('b' if back <= b else 'h'); q = [-xi, xi]; q[0] -= w/2 if back == a else 0; q[1] += w/2 if back == b else 0; tiled(q[0], yb, q[1], Y, back*F, 0, k, over=.5, cell=4.5, raft=2.4, gap=1.9)
    ground(-xi, -Y+.3, xi, yb+(.2 if v == 3 else 0), mat='soil'); smoke_stack(-X+1.2, 3.6, a*F+.3, a*F+2.3); smoke_stack(X-1.2, 2.4, b*F+.3, b*F+2.3)
    y = -Y+.9; h = 3.3; P, M, n_ = at((0, y-.55, 0), (1, 0, 0)); wd = 2.5
    if v == 2:                          # a room above the gate
        G = plain_walls(-xi, y-.6, xi, y+2.2, 2*F-.2); wide_door(G['F'], xi, wd, 2.55); G['B'].holes.append((xi-wd/2, 0, wd, 2.55, 'dark')); bar(G['B'].P, xi-wd/2-.3, xi+wd/2+.3, 2.68, h=.28); cheap(G['F'], 1, (1.4, 'lr'), (2*xi-1.4, 'lr')); cheap(G['B'], 1, (xi, 'lr')); [G[k].build() for k in 'FB']; lava_foot(G['F'], (.8, 1.2)); leafrow(G['F'].P, 0, 2*xi, F-.1, e=.12, h=.46, mat='leavesfire', edge='wood'); tiled(-xi, y-.6, xi, y+2.2, 2*F-.2, 0, 'bb', over=.4, cell=4.5)
    else:                               # a wall of black stone with a thick gate
        for s_ in (-1, 1): x = s_*(xi+wd/2)/2; T = body(x-(xi-wd/2)/2, y-.6, x+(xi-wd/2)/2, y+.6, h, 'lava', lump=.06, cells=1.5, proud=3, edge=.08); stand_up(T, '', None)
        boards(P, M, -wd/4, .06, wd/2-.04, 2.65, -.25, 'wood', 4, t=.16, strips=(.14, .5, .86), strip='iron'); boards(P, M, wd/4, .06, wd/2-.04, 2.65, -.25, 'wood', 4, t=.16, strips=(.14, .5, .86), strip='iron'); box('black', P(0, 2.72, -.55), (wd+.7, 1.34, .6), M); tiled(-xi, y-.6, xi, y+.6, h, 0, 'bb', .5, .2, 'lava', raft=False)
    draw_well(.7, -1.6, .85, .4) if v in (0, 3) else (jar(-1.9, -.4), jar(-1.4, -.2, 0, .8), bench(1.6, -2.0, 1.5, PI/2))
# ---------- Medrenne. Short logs, and a roof of grass
TURF = ((.82, .8, .78), (1, .97, .94)); DRYTURF = ((.95, .87, .78), (1.0, .95, .88)); NEWTURF = ((.84, .86, .74), (.96, .98, .86)); LOG = .34
class Logs:
    """a wall of round logs, one on the other. The logs are short, so a post stands where two of them meet. off: the logs of two walls cross at the corner, so one wall starts half a log higher
    out: how far the logs go past the corners"""
    def __init__(s, o, u, w, h, mat='log', off=0, out=(.32, .32), step=5.0, back='moss'): s.o, s.u, s.w, s.h, s.mat, s.off, s.out, s.back = V((*o, 0)) if len(o) == 2 else V(o), V(u).normalized(), w, h, mat, off, out, back; s.P, s.M, s.n = at(s.o, s.u); s.holes = []; n = max(1, round(w/step)); s.posts = [w*i/n for i in range(1, n)]
    def hole(s, x, w, a, b): s.holes.append((x-w/2, x+w/2, s.off+LOG*a if a else 0, s.off+LOG*b)); return s.holes[-1][2:]
    def window(s, x, row=3, w=.62, rows=1, shut=''):
        a, b = s.hole(x, w, row, row+rows); P, M = s.P, s.M; face('dark', [P(x-w/2, a, -.08), P(x+w/2, a, -.08), P(x+w/2, b, -.08), P(x-w/2, b, -.08)], (1, 1, 1)); [beam(P(x+q*(w/2+.04), a-.06, .05), P(x+q*(w/2+.04), b+.06, .05), .12, .34, 'woodlight') for q in (-1, 1)]; bar(P, x-w/2-.16, x+w/2+.16, b+.05, .1, .12, .34); bar(P, x-w/2-.16, x+w/2+.16, a-.04, .1, .1, .36)
        if shut == 'c': boards(P, M, x, a+.02, w-.04, b-a-.04, .1, 'door', 2)
        elif shut: boards(P, M, x+(-1 if shut == 'l' else 1)*(w*.95+.08), a, w*.9, b-a, .24, 'door', 2)
    def door(s, x, w=1.1, rows=6, hide=False, frame='woodlight'):
        a, b = s.hole(x, w, 0, rows); P, M = s.P, s.M; face('dark', [P(x-w/2, 0, -.1), P(x+w/2, 0, -.1), P(x+w/2, b, -.1), P(x-w/2, b, -.1)], (1, 1, 1)); [pole(P(x+q*(w/2+.1), 0, .12), P(x+q*(w/2+.1), b+.12, .12), .13, frame) for q in (-1, 1)]; pole(P(x-w/2-.42, b+.1, .16), P(x+w/2+.42, b+.1, .16), .15, frame)
        cloth(P, x-w/2, x+w/2-.1, .1, b-.02, .08, 0, 'hide') if hide else boards(P, M, x, .06, w-.04, b-.1, .0, 'door', 4, strips=(.16, .8)); box('field', P(x, 0, .5), (w+.5, .7, .13), M)
    def row(s, z, a, b, out=(0, 0)):
        cut = [a-out[0], *[p for p in s.posts if a+.4 < p < b-.4], b+out[1]]; hs = sorted((x0, x1) for x0, x1, z0, z1 in s.holes if z0-.02 < z < z1+.02)
        for p, q in zip(cut, cut[1:]):
            k = p
            for x0, x1 in hs+[(q, q)]:
                e = min(q, max(k, x0))
                if e-k > .12: t = rnd.uniform(.94, 1.1); pole(s.P(k-(rnd.uniform(-.1, .12) if k == a-out[0] else 0), z+rnd.uniform(-.025, .025), 0), s.P(e+(rnd.uniform(-.1, .12) if e == b+out[1] else 0), z+rnd.uniform(-.025, .025), 0), LOG*.57*t, s.mat)
                k = max(k, min(q, x1))
    def build(s, rise=0, lean=0):
        P = s.P; z = s.off+LOG/2; H = s.h+(rise or lean); top = [(s.w, s.h), (s.w/2, s.h+rise), (0, s.h)] if rise else [(s.w, s.h+lean), (0, s.h)]; face(s.back, [P(0, 0, -.12), P(s.w, 0, -.12), *[P(x, q, -.12) for x, q in top]], (.5, .46, .4))
        while z < H-.1:
            g = max(0, z-s.h+.1)
            if not g: s.row(z, 0, s.w, s.out)
            elif rise and s.w*(1-g/rise) > .7: s.row(z, g*s.w/2/rise, s.w-g*s.w/2/rise)
            elif lean and g < lean: s.row(z, s.w*g/lean, s.w, (0, s.out[1]))
            z += LOG
        for p in s.posts:
            if not any(a-.3 < p < b+.3 for a, b, _, _ in s.holes): pole(P(p, 0, .26), P(p+rnd.uniform(-.05, .05), s.h+(min(p, s.w-p)*2*rise/s.w if rise else 0)-.05, .24), .15, s.mat)
        k = -.2
        while k < s.w+.1:                   # stones of the field keep the lowest log off the wet ground
            q = rnd.uniform(.45, .9)
            if rnd.random() < .7 and not any(z0 == 0 and a-.5 < k+q and k < b+.5 for a, b, z0, _ in s.holes): field(P(k+q/2, 0, .12), q*.5, rnd.uniform(.16, .3), s.M)
            k += q
def field(c, r, h, M=None): M = M or Matrix.Identity(3); n = rnd.choice((5, 6)); a = rnd.random(); R_ = lambda k, z: [c+M @ V((math.cos((i+a)/n*math.tau)*r*k, math.sin((i+a)/n*math.tau)*min(r, .3)*k, z)) for i in range(n)]; loft('field', [R_(1, 0), R_(.98, h*.55), R_(.6, h)], [.02, .03, .03], t=(.72, 1), ends=True)
def log_house(x0, y0, x1, y1, h, mat='log', **k): kw = lambda off: dict(mat=mat, off=off, **k); return dict(F=Logs((x0, y0), (1, 0, 0), x1-x0, h, **kw(0)), R=Logs((x1, y0), (0, 1, 0), y1-y0, h, **kw(LOG/2)), B=Logs((x1, y1), (-1, 0, 0), x1-x0, h, **kw(0)), L=Logs((x0, y1), (0, -1, 0), y1-y0, h, **kw(LOG/2)))
def smoke_hole(c, M, cover=0, s=.95, h=.5):        # a hole in the roof above a fire, with a frame of short logs
    P = lambda x, y, z: c+M @ V((x, y, z)); face('dark', [P(-s/2, -s/2, h-.12), P(s/2, -s/2, h-.12), P(s/2, s/2, h-.12), P(-s/2, s/2, h-.12)], (1, 1, 1))
    for i in range(3): z = h-.1-.2*i; [(pole(P(-s/2-.2, a*s/2, z), P(s/2+.2, a*s/2, z), .11, 'log'), pole(P(a*s/2, -s/2-.2, z-.1), P(a*s/2, s/2+.2, z-.1), .11, 'log')) for a in (-1, 1)]
    if cover: [beam(P(a*s*.4, b*s*.4, h-.1), P(a*s*.4, b*s*.4, h+.42+.14*b), .1, .1) for a in (-1, 1) for b in (-1, 1)]; [beam(P(-s*.75, y, h+.47+.3*y), P(s*.75, y, h+.47+.3*y), .33, .07, 'woodlight') for y in (-.6, -.3, 0, .3, .6)]
def sod_roof(a, b, c, d, th, color, cell=1.5):      # rows of grass pieces. The lower edge of a row lies on the row below it
    a, b, c, d = map(V, (a, b, c, d)); n = (b-a).cross(d-a).normalized(); L = ((a+b)/2-(c+d)/2).length; down = ((a+b)/2-(c+d)/2).normalized(); ny = max(1, round(L/(.92 if cell < 2 else 1.1))); u = (b-a).normalized(); slope(a, b, c, d, th*.6, 'sods', color, cells=(1, 1), lump=0, hem=0, under=(.42, .34, .26))
    at_ = lambda s, k: a.lerp(b, s).lerp(d.lerp(c, s), k)
    for j in range(ny):
        k0, k1 = j/ny, min(1, (j+1.2)/ny); wide = (at_(1, k0)-at_(0, k0)).length; nx = max(1, round(wide/cell)); m = 2*nx; X = [(i+(rnd.uniform(-.3, .3) if 0 < i < m else 0))/m for i in range(m+1)]; w0, w1 = rnd.uniform(0, 6), rnd.uniform(.5, .9); lo = [at_(x, k0)+down*(rnd.uniform(-.1, .17)+(.1*math.sin(w0+x*wide*w1) if j else 0)) for x in X]; hi = [at_(x, k1) for x in X[::2]]
        A = [p+n*(th+rnd.uniform(-.02, .13)) for p in lo]; B = [p+n*(th*.66) for p in hi]; Z = [p+n*(th*.5 if j else 0) for p in lo]; k = dict(along=u, o=lo[0], u0=rnd.uniform(0, 15), v0=rnd.randrange(4)+.12)
        for i in range(nx):
            t = mix(color); q = 2*i
            for f in ((A[q], A[q+1], B[i]), (A[q+1], B[i+1], B[i]), (A[q+1], A[q+2], B[i+1])): face('sods', f, tuple(c*rnd.uniform(.93, 1.05) for c in t), **k)
            for e in (q, q+1): face('sods', [Z[e], Z[e+1], A[e+1], A[e]], tuple(c*.8 for c in t), **k)
        for i, g in ((0, 1), (m, -1)): q = [Z[i], A[i], B[i//2]]; face('sods', q if g > 0 else q[::-1], tuple(q*.8 for q in mix(color)), along=u.cross(n), o=Z[i])
def turfed(x0, y0, x1, y1, h, rise, ry=1, ends='gg', over=.65, eave=.75, color=TURF, holes=(), cross=.45, th=.34, cell=1.6, cover=0, hipk=.36, bare='', trim='woodlight'):
    """a roof of grass on bark. ry: 1 when the ridge goes from front to back. ends, left or front first: g a wall of logs up to the ridge, h a third side of roof, b inside another part
    holes: places of the smoke holes along the ridge. cross: how far the boards of the edge go up past the ridge. bare: the sides, a or b, that go on into the ground, so no log lies at their edge"""
    w, d = (y1-y0, x1-x0) if ry else (x1-x0, y1-y0); M = Matrix.Rotation(PI/2*ry, 3, 'Z'); c = V(((x0+x1)/2, (y0+y1)/2, h)); P = lambda x, y, z: c+M @ V((x, y, z)); m = rise/(d/2); run = d/2+eave; lo = -eave*m; up = th*math.hypot(1, m); k = dict(th=th, color=color, cell=cell); ov = over if isinstance(over, tuple) else (over, over)
    lw = [w/2+{'h': eave, 'g': o, 'b': 0}[e] for e, o in zip(ends, ov)]; tp = [w/2-d*hipk if e == 'h' else q for e, q in zip(ends, lw)]
    sod_roof(P(-lw[0], -run, lo), P(lw[1], -run, lo), P(tp[1], 0, rise), P(-tp[0], 0, rise), **k)
    sod_roof(P(lw[1], run, lo), P(-lw[0], run, lo), P(-tp[0], 0, rise), P(tp[1], 0, rise), **k)
    ridge(P(-tp[0], 0, rise), P(tp[1], 0, rise), 1, m, th, 'sods', color, size=.5, step=1.9, high=.2)
    for q, s in (('a', -1), ('b', 1)):      # a log holds the grass at the lower edge
        if q not in bare: n = max(1, round((lw[0]+lw[1])/5)); xs = [-lw[0]-.1+(lw[0]+lw[1]+.2)*i/n for i in range(n+1)]; [pole(P(a, s*(run+.04), lo+up*.75), P(b, s*(run+.04), lo+up*.75), .13, 'log') for a, b in zip(xs, xs[1:])]
    for e, s, l, t in zip(ends, (-1, 1), lw, tp):
        if e == 'h':
            sod_roof(P(s*l, -s*run, lo), P(s*l, s*run, lo), P(s*t, 0, rise), P(s*t, 0, rise), **k); 'h' not in bare and pole(P(s*(l+.04), -run-.1, lo+up*.7), P(s*(l+.04), run+.1, lo+up*.7), .13, 'log')
            for g in (-1, 1): beam(P(s*l, g*run, lo+up*.86), P(s*t, 0, rise+up*.9), .62, .22, 'sods', t=mix(color))
        if e == 'g':
            for g in (-1, 1): a = P(s*(l+.03), g*(run+.08), lo-.08*m+up*.55); b = P(s*(l+.03)+(.05*g), 0, rise+up*.62); beam(a, b+(b-a).normalized()*cross*rnd.uniform(.85, 1.15), .09, .4, trim)
            [pole(P(s*(l-.12), y, rise-abs(y)*m-.1), P(s*(w/2-.5), y, rise-abs(y)*m-.1), .15, 'log') for y in (0, -d*.25, d*.25, -d/2+.1, d/2-.1)]
    for x in holes: smoke_hole(P(x-w/2, 0, rise+up*.72), M, cover)
    return P
def wood_pile(x, y, n=5, rows=3, l=1.1, ry=0, mat='log', rr=.15):   # split wood for the winter, with pale ends
    M = Matrix.Rotation(ry, 3, 'Z'); o = V((x, y, 0))
    for j in range(rows):
        for i in range(n-j%2): r = rr*rnd.uniform(.82, 1.1); a = o+M @ V(((i-(n-1)/2+(j % 2)/2)*rr*2, -l/2+rnd.uniform(-.06, .06), rr+j*rr*1.75)); pole(a, a+M @ V((0, l, 0)), r, mat)
    [beam(o+M @ V((a*(n/2*rr*2+.08), b*l*.3, 0)), o+M @ V((a*(n/2*rr*2+.08), b*l*.3, rows*rr*1.8+.15)), .09, .09) for a in (-1, 1) for b in (-1, 1)]
def skins(x, y, n=2, ry=0, l=1.35):     # skins that dry on a frame of poles
    P, M, _ = at((x, y, 0), (math.cos(ry), math.sin(ry), 0))
    for i in range(n+1): a = -n*l/2+i*l; pole(P(a, 0, 0), P(a+rnd.uniform(-.06, .06), 2.0, 0), .07, 'log')
    for z in (1.85, .35): pole(P(-n*l/2-.2, z, 0), P(n*l/2+.2, z, .0), .06, 'log')
    for i in range(n): skin(P, -n*l/2+i*l+l/2, .42, l*.74, 1.36)
def skin(P, x, z, w, h, e=0):
    q = [(-.5, .04), (-.28, .12), (0, 0), (.28, .12), (.5, .03), (.36, .4), (.4, .7), (.52, .93), (.16, 1), (-.16, 1), (-.52, .95), (-.4, .68), (-.36, .36)]; q = [(x+a*w*rnd.uniform(.92, 1.06), z+b*h) for a, b in q]; c = tone(.7, 1.05, .05); m = P(x, z+h*.5, e+.05)
    for a, b in zip(q, q[1:]+q[:1]): A, B = P(*a, e), P(*b, e); face('hide', [A, B, m], tuple(k*rnd.uniform(.94, 1) for k in c), None, P(1, 0)-P(0, 0)); face('hide', [B, A, m], tuple(k*.9 for k in c), None, P(1, 0)-P(0, 0))
def block(x, y): loft('bark', [ring(x, y, .34, 0, 8), ring(x, y, .31, .55, 8)], top=False, tri=False); face('end', ring(x, y, .31, .55, 8), (1, 1, 1)); beam((x+.05, y, .52), (x+.5, y-.12, .98), .05, .06, 'woodlight'); box('iron', (x+.02, y, .5), (.07, .2, .16))
def log_bench(x, y, l=1.8, ry=0): M = Matrix.Rotation(ry, 3, 'Z'); o = V((x, y, 0)); pole(o+M @ V((-l/2, 0, .42)), o+M @ V((l/2, 0, .42)), .17, 'log'); [box('field', o+M @ V((a*l*.3, 0, 0)), (.3, .34, .3), M, tone(.75, 1)) for a in (-1, 1)]
def finish_logs(S, rise=0, ends='', skip=''): [w.build(rise if k in ends else 0) for k, w in S.items() if k not in skip]
def clan_square(v):                     # all sleep around one fire. Four posts around the fire carry the roof
    X = (4.5, 4.4, 4.5, 3.5)[v]; H = (2.3, 2.1, 2.4, 2.3)[v]
    if v == 0:
        S = log_house(-X, -X, X, X, H); F = S['F']; F.door(4.2); F.window(7.1); S['R'].window(4.5); S['L'].window(3.0, shut='c'); S['B'].window(5.0); finish_logs(S); turfed(-X, -X, X, X, H, 3.3, 0, 'hh', hipk=.44, holes=(X,)); wood_pile(5.5, -1.2, 6, 4, 1.2, PI/2); block(3.4, -6.0)
    if v == 1:                          # a new house: pale logs, and the ridge goes from side to side
        S = log_house(-X, -X, X, X, H, 'logpale'); F = S['F']; F.door(2.4, hide=True); F.window(5.2); F.window(7.2, shut='l'); S['R'].window(3.0); S['R'].window(6.0, shut='c'); S['B'].window(4.4); S['L'].window(4.4, 7); finish_logs(S, 3.0, 'RL'); turfed(-X, -X, X, X, H, 3.0, 0, color=NEWTURF, holes=(4.4,), cover=1, cross=.5); poles(-1.0, -6.6, 4.4, 6); block(3.2, -6.2)
    if v == 2:                          # the wind comes from the back, so the roof goes low there
        S = log_house(-X, -X, X, X, H); F = S['F']; F.door(6.3); F.window(3.9, shut='r'); F.window(1.5); S['R'].door(2.2, 1.0, hide=True); S['R'].window(5.6); S['L'].window(4.6); S['F'].build(3.2); [S[k].build() for k in 'RBL']; turfed(-X, -X, X, X, H, 3.2, 1, 'gh', color=DRYTURF, holes=(4.3,), hipk=.42, cross=.5); skins(-5.6, .4, 2, PI/2); log_bench(-1.2, -5.4)
    if v == 3:                          # a long house that lost many people. The others closed it in the middle, and the old end falls down
        y0, y1, y2 = -4.6, 3.4, 9.4; S = log_house(-X, y0, X, y1, H); S['B'] = Logs((X, y1), (-1, 0, 0), 2*X, H, 'logpale'); S['F'].door(3.5); S['F'].window(5.8); S['R'].window(4.2); S['L'].window(3.0); S['L'].window(5.6, shut='c'); S['B'].window(3.5); finish_logs(S, 2.8, 'FB'); turfed(-X, y0, X, y1, H, 2.8, 1, color=DRYTURF, holes=(4.0,), cross=.4)
        for x, n in ((-X, (4, 2, 1)), (X, (5, 4, 2))):
            for i, k in enumerate(n): [pole((x+rnd.uniform(-.04, .04), y1+.3+2*i+(0 if j < 1 else rnd.uniform(0, .2)), LOG*(j+1)), (x, y1+.3+2*i+rnd.uniform(1.7, 2.1) if j else y1+2.3+2*i, LOG*(j+1)), .19, 'log') for j in range(k)]
        [pole((x, y, 0), (x+rnd.uniform(-.15, .15), y+.1, h), .17, 'log') for x, y, h in ((-X, 9.3, 1.5), (X, 9.4, 2.3), (-1.6, 7.0, 3.6), (1.7, 7.1, 2.4), (-1.6, 9.5, .8))]; [pole((-X-.2+2.4*i, 9.5, .2), (-X+2.0+2.4*i, 9.6, .2), .18, 'log') for i in range(3)]; pole((-1.9, 7.0, 3.6), (3.4, 8.2, .2), .16, 'log'); weeds((0, 5.6), (1.6, 8.3), (-2.4, 7.4), (2.6, 5.2), (-.4, 8.9))
def clan_normal(v):                     # three fires, so three holes in the roof
    X, L_, H, up = ((3.5, 20, 2.3, 2.9), (3.6, 18.5, 2.35, 2.5), (3.4, 21, 2.2, 3.1), (3.7, 19, 2.3, 2.9))[v]; y0, y1 = -L_/2, L_/2; hs = (L_*.2, L_*.5, L_*.8); w = 2*X
    y = y0+(2.2 if v == 2 else 0); S = log_house(-X, y, X, y1, H); F, R_, B, L = [S[k] for k in 'FRBL']
    if v == 0: F.door(3.5); F.window(5.9); [R_.window(x, shut=q) for x, q in ((2.4, ''), (7.5, ''), (12.4, 'r'), (17.5, ''))]; [L.window(x, shut=q) for x, q in ((3.0, ''), (9.9, 'c'), (17, ''))]; B.window(3.5, 7); finish_logs(S, up, 'FB'); turfed(-X, y0, X, y1, H, up, holes=hs, cross=.55); wood_pile(4.7, -4.6, 9, 4, 1.1, PI/2); skins(-5.0, -5.0, 2, PI/2)
    if v == 1:                          # the door is on the long side, below a small roof
        F.window(3.6, 3); F.window(3.6, 8, .5); R_.door(8.2, 1.2); [R_.window(x, shut=q) for x, q in ((2.2, ''), (5.4, 'r'), (12.2, ''), (16.2, 'l'))]; L.door(11.4, 1.0, hide=True); [L.window(x) for x in (3, 7, 15.5)]; B.window(2.4); B.window(4.8); finish_logs(S, up, 'FB'); turfed(-X, y0, X, y1, H, up, color=DRYTURF, holes=hs, cover=1, cross=0)
        c = y0+8.2; P, M, _ = at((X, c, 0), (0, 1, 0)); [pole(P(a*1.25, 0, 2.3), P(a*1.25, 2.15, 2.3), .14, 'log') for a in (-1, 1)]; turfed(X-1.6, c-1.35, X+2.35, c+1.35, 2.3, 1.05, 0, 'bg', over=.3, eave=.35, color=DRYTURF, cross=.3, cell=1.5, th=.28); log_bench(X+1.0, c+3.4, 2.2, PI/2); wood_pile(-4.8, 3.0, 8, 4, 1.1, PI/2)
    if v == 2:                          # the roof goes out over the door, so people can sit there in the rain
        F.door(2.3, 1.2); F.window(5.0, shut='r'); [R_.window(x, shut=q) for x, q in ((3.2, ''), (9.2, 'l'), (15.5, ''))]; R_.door(12.4, 1.0); [L.window(x) for x in (2.5, 8.5, 14.5)]; B.door(3.4, 1.0); finish_logs(S, up, 'FB'); turfed(-X, y0, X, y1, H, up, color=NEWTURF, holes=hs, cross=.7, over=(.3, .65)); [pole((x, y0+.15, 0), (x, y0+.15, h), .17, 'log') for x, h in ((-X+.1, H+.1), (-1.15, H+1.9), (1.15, H+1.9), (X-.1, H+.1))]; pole((-X-.3, y0+.15, H+.05), (X+.3, y0+.15, H+.05), .16, 'log'); log_bench(2.3, y-.75, 1.7); [skin(at((0, y0+.15, 0), (1, 0, 0))[0], x, .75, .95, 1.45) for x in (2.3,)]; wood_pile(-X-1.1, -3, 7, 3, 1.1, PI/2)
    if v == 3:                          # the far end has a low roof against the wind, and one part was mended
        F.door(5.2, 1.1); F.window(2.1, 3, .8, shut='l'); F.window(3.7, 8, .5); [R_.window(x, shut=q) for x, q in ((3.0, ''), (8.4, ''), (14.2, 'c'))]; L.door(14.8, 1.0); [L.window(x, shut=q) for x, q in ((3.6, 'r'), (8.8, ''), (11.7, ''))]; F.build(up); [S[k].build() for k in 'RBL']; turfed(-X, y0, X, y1, H, up, 1, 'gh', holes=hs, hipk=.45, cross=.5); skins(5.4, -3.6, 3, PI/2-.1); block(1.4, y0-2.2); wood_pile(-1.8, y0-1.0, 5, 3, 1.0, 0)
def clan_grew(v):                       # strangers who stay one winter belong to the clan. The new part goes across the end, and its logs are pale
    X, H, up = 3.5, 2.3, 2.9; n, N, K = (15, 13.5, 16, 15)[v], (2.7, 2.35, 2.9, 2.6)[v], (3.1, 2.6, 2.9, 3.0)[v]; a = n/2; sh = (0, 1.6, -2.2, 0)[v]; back = v == 1
    y0, y1 = (-12.5, 6.0) if not back else (-7.6, 9); q0, q1 = (y0, y0+7) if not back else (y1-.0, y1+6.6); lo, hi = (q1, q1+(13, 0, 12, 12)[v]) if not back else (y0, y1)
    S = log_house(-X, lo, X, hi, H); T = log_house(sh-a, q0, sh+a, q1, N, 'logpale'); R_, L = S['R'], S['L']; f = T['F']; W_ = hi-lo; gn = dict(color=(DRYTURF, TURF, TURF, DRYTURF)[v], cell=3.1); nw = dict(color=NEWTURF, cell=3.1)
    if v == 0: f.door(4.4); f.door(10.6, hide=True); [f.window(x) for x in (2.0, 7.5, 13.0)]; T['R'].window(3.5); T['L'].window(3.5); T['B'].window(2); [R_.window(x) for x in (3, 8.4)]; [L.window(x) for x in (3, 9)]; L.door(6.4, 1.0); S['B'].window(3.5); skins(6.6, -3.0, 2, .1)
    if v == 1: F = S['F']; F.door(3.5); F.window(1.5); [R_.window(x, shut=q) for x, q in ((3, ''), (8, 'l'), (11.4, ''))]; R_.door(14.0, 1.1, hide=True); L.window(8); [f.window(x) for x in (1.3, 11.6)]; T['B'].door(6.7); T['B'].window(10.6); T['R'].window(3.3); T['L'].window(3.3, shut='r')
    if v == 2: f.door(8.0, 1.3, 7); [f.window(x, 3, shut=q) for x, q in ((2.4, ''), (5.2, 'r'), (11.0, 'l'), (13.8, ''))]; T['R'].door(3.5, 1.0); T['L'].window(3.5, 3, .8); [T['B'].window(x) for x in (2.2, 14.6)]; [R_.window(x) for x in (4, 9)]; [L.window(x) for x in (3, 8)]; S['B'].door(3.5, 1.0); log_bench(-5.6, q0-1.0, 2.4)
    if v == 3: f.door(7.5); [f.window(x) for x in (3.0, 11.6)]; T['L'].window(3.5); T['R'].window(3.5); T['B'].window(13); [R_.window(x) for x in (3.4, 9)]; L.door(5.0, 1.0); L.window(9); S['B'].window(3.5, 7); poles(4.4, q0-2.0, 5, 6, .1); wood_pile(-5.6, q0-1.6, 6, 3, 1.3, .1, 'logpale', .17); block(1.2, q0-2.4)
    finish_logs(S, up, 'B' if not back else 'F', 'F' if not back else 'B'); finish_logs(T, K, 'RL')
    turfed(-X, lo-(3.4 if not back else 0), X, hi+(3.3 if back else 0), H, up, 1, 'bg' if not back else 'gb', holes=(7.4, 13.2) if not back else (4, 12.6), cross=.5, **gn); e = dict(cross=.6, holes=(n*.25, n*.75), cover=v == 3)
    if v < 3: turfed(sh-a, q0, sh+a, q1, N, K, 0, **e, **nw)
    else:                               # the roof of the new part is not ready: bark and thin poles, and no grass yet on one half
        turfed(-a, q0, 1.0, q1, N, K, 0, 'gb', cross=.6, holes=(3.7,), cover=1, **nw); c = (q0+q1)/2; d = (q1-q0)/2; m = K/d
        for s in (-1, 1): g = [V((1.0, c+s*(d+.75), N-.75*m)), V((a+.5, c+s*(d+.75), N-.75*m)), V((a+.5, c, N+K)), V((1.0, c, N+K))]; slope(*(g if s < 0 else [g[1], g[0], g[3], g[2]]), .07, 'bark', ((.9, .84, .78), (1.15, 1.05, .96)), cell=1.3, lump=.02, hem=.1); [pole(V((x, c+s*(d+1.0), N-1.0*m+.16)), V((x, c-s*.25, N+K+.25*m+.1)), .075, 'logpale') for x in (1.7, 2.9, 4.1, 5.3, 6.5, 7.6)]
        pole((.8, c, N+K+.2), (a+.9, c, N+K+.2), .11, 'logpale'); a, b = V((2.0, q0-2.0, 0)), V((2.0, q0-.92, N+.1)); [beam(a+V((q, 0, 0)), b+V((q, 0, 0)), .09, .09, 'woodlight') for q in (0, .6)]; [beam(a.lerp(b, k)-V((.05, 0, 0)), a.lerp(b, k)+V((.65, 0, 0)), .07, .07, 'woodlight') for k in (.14, .28, .42, .56, .7, .84)]
def hill(edge, out, color=TURF, rows=4, skirt=.05):   # ground that goes up to the roof. edge: points at the top; out: the same number of points on the flat ground, against the clock from above
    G = [[V(a).lerp(V(b), k/rows)+V((rnd.uniform(-.12, .12), rnd.uniform(-.12, .12), (math.sin(PI*(k/rows))*.16*V(a).z+rnd.uniform(-.09, .09))))*(0 < k < rows) for a, b in zip(edge, out)] for k in range(rows+1)]
    for A, B in zip(G, G[1:]):
        for i in range(len(A)-1): q = [B[i], B[i+1], A[i+1], A[i]]; [face('turf', t, mix(color), G[0][1], G[0][-2]-G[0][1]) for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))]
def clan_slope(v):                      # the cold side lies in the hill. The grass of the roof goes on into the ground
    X, L_, H, up = 3.5, (16, 15, 17, 15.5)[v], (2.2, 2.3, 2.2, 2.4)[v], (2.9, 2.6, 3.0, 2.7)[v]; y0, y1 = -L_/2, L_/2; S = log_house(-X, y0, X, y1, H); F, R_, B, L = [S[k] for k in 'FRBL']; m = up/X; c = (TURF, NEWTURF, DRYTURF, TURF)[v]; ez = H-.75*m+.3; ys = lambda a, b, n: [a+(b-a)*i/n for i in range(n+1)]
    def side(s, a, b, far=4.6, n=7):    # s: -1 left, 1 right
        Y = ys(a, b, n); Y = Y[::-1] if s < 0 else Y; top = [V((s*(X+.72), y, ez)) for y in Y]; out = [V((s*(X+far+rnd.uniform(-.5, .5)), y, 0)) for y in Y]; A, Z = Y[0], Y[-1]; g = .9 if s > 0 else -.9
        hill([V((s*(X-.02), A-g*.1, H-.2)), *top, V((s*(X-.02), Z+g*.1, H-.2))], [V((s*(X-.02), A-g*1.9, 0)), *[q-V((0, g*(1.5 if i == 0 else 0), 0))+V((0, g*(1.5 if i == n else 0), 0)) for i, q in enumerate(out)], V((s*(X-.02), Z+g*1.9, 0))], c)
    if v == 0: F.door(4.4); F.window(6.3); [R_.window(x) for x in (2.6, 7.6, 12.8)]; R_.door(10.3, 1.0); B.window(3.0); finish_logs(S, up, 'FB'); turfed(-X, y0, X, y1, H, up, holes=(4, 11.5), color=c, bare='b'); side(-1, y0+.5, y1-.4); wood_pile(4.7, -3.0, 7, 4, 1.1, PI/2)
    if v == 1:                          # the far end lies in the hill too, and only the front and one side are open
        F.door(3.5, 1.2); F.window(1.3); F.window(5.7); [R_.window(x, shut=q) for x, q in ((3, 'r'), (7.4, ''), (11.5, ''))]; F.build(up); R_.build(); B.build(); L.build(); turfed(-X, y0, X, y1, H, up, 1, 'gh', holes=(4, 10.4), color=c, hipk=.45, cross=.6, bare='bh')
        e = X+.72; q = y1+.72; top = [V((X+.5, q, ez)), *[V((x, q, ez)) for x in (1.3, -1.3)], V((-e, q, ez)), *[V((-e, y, ez)) for y in ys(y1-2, y0+.6, 5)], V((-X+.02, y0+.5, H-.2))]; out = [V((X+1.9, q+1.2, 0)), V((1.8, q+4.3, 0)), V((-1.8, q+4.6, 0)), V((-e-3.4, q+3.2, 0)), *[V((-e-4+rnd.uniform(-.5, .5), y, 0)) for y in ys(y1-2, y0+.6, 5)], V((-X+.02, y0-1.3, 0))]; hill(top, out, c); skins(5.2, -2.0, 2, PI/2)
    if v == 2:                          # the door is on the warm side, and the hill covers the other one
        R_.door(6.0, 1.2); [R_.window(x, shut=q) for x, q in ((2.4, ''), (9.2, 'l'), (11.6, ''), (14.6, ''))]; F.window(3.5, 3, .8); F.window(3.5, 8, .5); B.door(3.0, 1.0, hide=True); finish_logs(S, up, 'FB'); turfed(-X, y0, X, y1, H, up, holes=(3.6, 8.6, 13.5), color=c, cover=1, cross=.3, bare='b'); side(-1, y0+2.4, y1-.4, 5.2); log_bench(4.7, .9, 2.0, PI/2); block(5.6, -4.4); wood_pile(-2.0, y0-1.0, 5, 4, 1.0)
    if v == 3:                          # the hill is on the right, and it holds a small store
        F.door(2.4); F.window(4.9, shut='r'); [L.window(x) for x in (3, 7.8, 12.4)]; L.door(10.2, 1.0); B.window(3.6); finish_logs(S, up, 'FB'); turfed(-X, y0, X, y1, H, up, holes=(4.2, 11), color=c, bare='a'); side(1, y0+3.4, y1-.4, 5.0); D = Logs((X+.3, y0+1.5), (1, 0, 0), 2.5, 1.95, out=(0, .25)); D.door(1.25, .95, 5); D.build(); Logs((X+2.8, y0+1.5), (0, 1, 0), 2.1, 1.95, off=LOG/2).build(); sod_roof((X+.0, y0+1.0, 1.95), (X+3.2, y0+1.0, 1.95), (X+3.2, y0+4.0, 2.2), (X+.0, y0+4.0, 2.2), .32, c); wood_pile(-4.7, -4.6, 6, 3, 1.1, PI/2)
def clan_work(v):                       # the side wing has no walls. Below it, people split wood and hang skins, also in rain and snow
    X, L_, H, up = 3.5, (18, 17, 18.5, 17.5)[v], 2.3, (2.9, 2.7, 3.0, 2.8)[v]; y0, y1 = -L_/2, L_/2; S = log_house(-X, y0, X, y1, H); F, R_, B, L = [S[k] for k in 'FRBL']; c = (TURF, DRYTURF, TURF, NEWTURF)[v]; hs = (L_*.2, L_*.5, L_*.8)
    post = lambda x, y, h, r=.17: pole((x, y, 0), (x+rnd.uniform(-.05, .05), y, h), r, 'log'); lie = lambda a, b, r=.15: pole(a, b, r, 'log')
    if v == 0:                          # a roof with a ridge, across the side
        F.door(3.5); F.window(5.9); R_.door(11.4, 1.0); [R_.window(x) for x in (2.4, 15.5)]; [L.window(x, shut=q) for x, q in ((3, ''), (9, 'r'), (15, ''))]; B.window(3.5, 7); finish_logs(S, up, 'FB'); turfed(-X, y0, X, y1, H, up, holes=hs, color=c, cell=2.1); a, b, e = -2.2, 3.8, X+7.4; turfed(X-1.9, a, e, b, 2.35, 2.35, 0, 'bg', color=c, cell=2.1, cross=.4); [post(x, y, 2.4) for x in (X+3.6, e-.2) for y in (a+.1, b-.1)]; [lie((X+.1, y, 2.36), (e+.3, y, 2.36)) for y in (a+.1, b-.1)]; lie((e-.2, a-.3, 2.5), (e-.2, b+.3, 2.5)); post(e-.2, (a+b)/2, 4.5, .15)
        P = at((X, a+.1, 0), (1, 0, 0))[0]; [skin(P, x, .7, 1.0, 1.5) for x in (1.3, 2.7)]; wood_pile(X+6.0, 2.6, 6, 5, 1.2, PI/2); block(X+4.6, -.3); wood_pile(X+1.3, 3.0, 5, 4, 1.1)
    if v == 1:                          # the roof leans on the long side
        F.door(2.4); F.window(4.9, shut='l'); L.door(9.0, 1.1, hide=True); [L.window(x) for x in (2.4, 14.8)]; [R_.window(x) for x in (3, 8, 13.4)]; R_.door(10.6, 1.0); B.window(3.5); finish_logs(S, up, 'FB'); turfed(-X, y0, X, y1, H, up, holes=hs, color=c, cell=2.1, cover=1, cross=.6); a, b, d = -4.2, 4.4, 4.6; x = -X-d; sod_roof((x-.5, b+.3, 1.75), (x-.5, a-.3, 1.75), (-X+.6, a-.3, 2.66), (-X+.6, b+.3, 2.66), .32, c); [post(x, y, 1.85) for y in (a, (a+b)/2, b)]; lie((x, a-.5, 1.82), (x, b+.5, 1.82)); [lie((x-.55, y, 1.72), (-X+.1, y, 2.36), .12) for y in (a, a+2.15, (a+b)/2, b-2.15, b)]
        P = at((x, b, 0), (0, -1, 0))[0]; [skin(P, k, .35, 1.0, 1.35) for k in (1.1, 2.5)]; wood_pile(-X-1.0, 2.2, 8, 4, 1.1, PI/2); block(-X-2.4, -1.6); wood_pile(-X-3.0, -3.3, 6, 3, 1.1)
    if v == 2:                          # the work roof continues the front, and people walk through it to the door
        F.door(3.5, 1.2); F.window(1.3); [R_.window(x, shut=q) for x, q in ((7.2, ''), (11.4, ''), (16, 'l'))]; R_.door(3.6, 1.1); [L.window(x) for x in (3, 9, 15.4)]; B.door(3.0, 1.0); finish_logs(S, up, 'FB'); turfed(-X, y0, X, y1, H, up, holes=hs, color=c, cell=2.1, cross=.7); a, b, e = y0+1.2, y0+7.6, X+8.0; turfed(X-1.9, a, e, b, 2.5, 2.2, 0, 'bh', color=c, cell=2.1, hipk=.4); [post(x, y, 2.55) for x in (X+2.7, X+5.3, e-.15) for y in (a+.1, b-.1)]; [lie((X+.1, y, 2.5), (e+.3, y, 2.5)) for y in (a+.1, b-.1)]; lie((e-.15, a-.3, 2.52), (e-.15, b+.3, 2.52)); [lie((x, a, 2.66), (x, b, 2.66), .13) for x in (X+2.7, X+5.3)]
        P = at((e-.15, a, 0), (0, 1, 0))[0]; [skin(P, k, .8, 1.1, 1.55) for k in (1.6, 3.2, 4.9)]; wood_pile(X+3.9, b-.9, 7, 5, 1.1); block(X+3.6, a+2.0); log_bench(X+6.2, a+1.2, 1.8)
    if v == 3:                          # the logs of the new roof are pale. The clan needed it when it began to sell skins
        F.door(4.6); F.window(2.0, 3, .8); L.door(13.0, 1.0); [L.window(x) for x in (4, 9)]; [R_.window(x, shut=q) for x, q in ((3.0, 'r'), (6.4, ''), (11.5, ''))]; B.window(3.5); finish_logs(S, up, 'FB'); turfed(-X, y0, X, y1, H, up, holes=hs, color=DRYTURF, cell=2.1); a, b, e = .8, 6.8, -X-7.6; turfed(e, a, -X+1.8, b, 2.3, 2.3, 0, 'gb', color=c, cell=2.1, cross=.5); [pole((x, y, 0), (x, y, 2.4), .17, 'logpale') for x in (-X-3.7, e+.2) for y in (a+.1, b-.1)]; [pole((e-.3, y, 2.34), (-X, y, 2.34), .16, 'logpale') for y in (a+.1, b-.1)]; pole((e+.2, a-.3, 2.5), (e+.2, b+.3, 2.5), .16, 'logpale'); [beam((e+.2, y+g*1.1, 2.45), (e+.2, (a+b)/2, 4.35), .14, .14, 'woodlight') for y, g in ((a, 1), (b, -1))]
        P = at((e+.2, b, 0), (0, -1, 0))[0]; [skin(P, k, .75, 1.05, 1.5) for k in (1.4, 4.4)]; P = at((e, a+.1, 0), (1, 0, 0))[0]; [skin(P, k, .75, 1.05, 1.5) for k in (1.5, 2.8, 5.4)]; block(e+4.6, 3.4); wood_pile(-X-1.4, 5.6, 6, 4, 1.1)
SALT = dict(lump=.07, cells=1.45, deep=.4, edge=.03, proud=6)        # walls of pale stone that the salt wind wears down
def pale(x0, y0, x1, y1, h, z=0, **k): return body(x0, y0, x1, y1, h, 'pale', z=z, **{**SALT, **k})
def crust(S, far=1):                    # the salt climbs up the foot of a wall
    k = 0; h = rnd.uniform(.05, .3)
    while k < S.w:
        q = min(rnd.uniform(.3, .75), S.w-k); g = h; h = rnd.uniform(.04, .2) if rnd.random() < .6 else rnd.uniform(.2, .46)
        if rnd.random() < far and q > .15 and not any(z < .2 and x-.1 < k+q and k < x+a+.1 for x, z, a, b, _ in S.holes): a, b, c, d = S.P(k, 0, .05+g*.4), S.P(k+q, 0, .05+h*.4), S.P(k+q, h, .045), S.P(k, g, .045); face('salted', (a, b, c), tone(.86, 1)); face('salted', (a, c, d), tone(.86, 1)); face('salted', (d, c, S.P(k+q, h+.02, -.02), S.P(k, g+.02, -.02)), (1, 1, 1))
        k += q
def raise_(S, skip='', far=.8): [(S[k].build(), S[k].o.z < .1 and crust(S[k], far)) for k in S if k not in skip]
def hang(P, x0, x1, z0, z1, mat='red', e=-.1): cloth(P, x0, x1, z0, z1, e, .05, mat)         # a cloth or a mat in place of a door, because wood is rare
def close_up(S, x, w, z, top, kind):    # what closes a door
    if kind == 'boards': boards(S.P, S.M, x, z+.04, w-.04, top-z-.06, -.16, 'plank', 4, strips=(.2, .7))
    elif kind: m, a, b = kind if isinstance(kind, tuple) else (kind, 0, 1); hang(S.P, x-w/2+w*a+.02, x-w/2+w*b-.02, z+.12, top-.05, m)
def arch(S, x, w=1.1, spring=1.55, k=.85, kind='red', z=0, n=7, ring_=.3):  # a round arch of stone over a door
    r = w/2; ap = spring+r*k; S.holes.append((x-r, z, w, ap, 'dark')); P = lambda a, b, c=0: S.P(x+a, b, c); A = arch_points(r, z+spring, z+ap, 6)
    for p, q in zip(A, A[1:]): c = (-r if q[0] <= .01 else r, z+ap); face(S.mat, [P(*c), P(*p), P(*q)], tone(.9, 1, .01), (S.o.x, S.o.y, 0), S.u)
    voussoirs(P, A, 'cutpale', n, ring_, .1, .34); close_up(S, x, w, z, z+ap, kind); z < .1 and box('cutpale', S.P(x, 0, .25), (w+.5, .62, .14), S.M)
def low_door(S, x, w=1.0, h=1.95, kind='mat', z=0):       # a door below one long stone
    S.holes.append((x-w/2, z, w, h, 'dark')); box('cutpale', S.P(x, z+h, .0), (w+rnd.uniform(.6, .9), .3, .34), S.M); close_up(S, x, w, z, z+h, kind); z < .1 and box('cutpale', S.P(x, 0, .25), (w+.4, .6, .14), S.M)
    for a in (-1, 1): k = z; [(box('cutpale', S.P(x+a*(w/2+q/2+.01), k+.01+h/3*i, -.02), (q, .24, h/3-.03), S.M)) for i in range(3) for q in [(.2, .36)[(i+(a > 0)) % 2]]]
def eye(S, x, z=1.5, w=.5, h=.55, kind=''):        # a small window: the heat stays outside. kind: m a mat on a stick, c a closed mat, a an arch of stones above it
    S.holes.append((x-w/2, z, w, h, 'dark')); box('cutpale', S.P(x, z-.13, .02), (w+.3, .26, .14), S.M)
    if 'a' in kind: voussoirs(lambda a, b, c=0: S.P(x+a, b, c), arch_points(w/2+.08, z+h, z+h+w*.36, 4), 'cutpale', 5, .26, .08, .02); face('cutpale', [S.P(x-w/2-.06, z+h, .03), S.P(x+w/2+.06, z+h, .03), S.P(x, z+h+w*.36, .03)])
    else: box('cutpale', S.P(x, z+h, .01), (w+.45, .25, .22), S.M)
    if 'c' in kind: hang(S.P, x-w/2, x+w/2, z+.02, z+h, 'mat', -.1)
    if 'm' in kind: a, b, c, d = S.P(x-w/2-.06, z+h-.03, .05), S.P(x+w/2+.06, z+h-.03, .05), S.P(x+w/2+.06, z+.2, .5), S.P(x-w/2-.06, z+.2, .5); mat_on((d, c, b, a)); pole(S.P(x+w*.3, z, .02), S.P(x+w*.3, z+.22, .46), .025, 'bark')
def mat_on(q, mat='mat', n=1, sag=.0):  # a mat or a cloth between four points, seen from both sides. q: against the clock from above
    a, b, c, d = map(V, q); up = (b-a).cross(d-a).normalized(); g = lambda i, j: a.lerp(b, i/n).lerp(d.lerp(c, i/n), j/n)-V((0, 0, sag*math.sin(PI*i/n)*math.sin(PI*j/n)))+V((0, 0, rnd.uniform(-.03, .03)*(0 < i < n and 0 < j < n)))
    G = [[g(i, j) for i in range(n+1)] for j in range(n+1)]
    for i in range(n):
        for j in range(n):
            e = (G[j][i], G[j][i+1], G[j+1][i+1], G[j+1][i])
            for t in ((e[0], e[1], e[2]), (e[0], e[2], e[3])) if (i+j) % 2 else ((e[0], e[1], e[3]), (e[1], e[2], e[3])): c_ = tone(.84, 1); face(mat, [p+up*.02 for p in t], c_, a, b-a); face(mat, [p-up*.02 for p in t[::-1]], tuple(.72*v for v in c_), a, b-a)
def shade(q, mat='red', legs='0123', foot=0, n=4, sag=.25, hem=.28):     # a cloth against the sun. q: four points with their height, against the clock from above. legs: which points have a pole
    mat_on(q, mat, n, sag); q = [V(p) for p in q]
    for i in range(4):
        a, b = q[i], q[(i+1) % 4]; m = max(3, round((b-a).length/.7))
        for k in range(m): p, r = a.lerp(b, k/m), a.lerp(b, (k+1)/m); c = V((0, 0, hem*rnd.uniform(.6, 1.1))); s = tone(.8, .95); o = V((0, 0, .025)); w = (p+o, r+o, (p+r)/2-c); face(mat, w, s); face(mat, w[::-1], s)
    [pole((q[int(i)].x, q[int(i)].y, foot if isinstance(foot, (int, float)) else foot[int(i)]), q[int(i)]+V((0, 0, .18)), .055, 'bark') for i in legs]
def edge(a, b, z, p=.62, t=.34, gaps=(), lost=0):   # the low wall at the edge of a roof. gaps: where a stair arrives
    a, b, u, M, l = line(a, b); P, _, n_ = at(a, u); off = rnd.uniform(0, 9); k = 0; kw = dict(o=(a.x, a.y, 0), along=u, u0=off); cuts = [0, *(v for g in gaps for v in g), l]
    for c, d in zip(cuts[::2], cuts[1::2]):
        if d-c < .15: continue
        m = max(1, round((d-c)/1.15)); X = [c+(d-c)*(i+(rnd.uniform(-.22, .22) if 0 < i < m else 0))/m for i in range(m+1)]; H = [z+p*(rnd.uniform(.2, .55) if rnd.random() < lost else rnd.uniform(.9, 1.06)) for _ in range(m)]
        for i, (e, f, h) in enumerate(zip(X, X[1:], H)):
            s = tone(.9, 1, .01); face('pale', (P(e, z), P(f, z), P(f, h), P(e, h)), s, **kw); face('pale', (P(f, z, -t), P(e, z, -t), P(e, h, -t), P(f, h, -t)), s, kw['o'], -u)
            for x, o_, w in ((e, z if i == 0 else H[i-1], 1), (f, z if i == m-1 else H[i+1], 0)):
                if o_ < h: q = (P(x, o_), P(x, o_, -t), P(x, h, -t), P(x, h)); face('pale', q[::-1] if w else q, s)
            if h > z+p*.6: box('cutpale', P((e+f)/2, h-.01, -t/2), (f-e-.03, t+.1, rnd.uniform(.1, .17)), M)
            else: face('cutpale', (P(e, h), P(f, h), P(f, h, -t), P(e, h, -t)))
def slabs(x0, y0, x1, y1, z, size=.95, bare_=.1):   # a floor of flat stones on the roof, with clay where a stone is lost
    face('lime', ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)), (.72, .69, .64)); ny = max(1, round((y1-y0)/size)); d = (y1-y0)/ny
    for j in range(ny):
        k = x0-rnd.uniform(0, .5)
        while k < x1-.05:
            w = rnd.uniform(.7, 1.45)*size; a, b = max(k, x0)+.02, min(k+w, x1)-.02; k += w
            if b-a < .12 or rnd.random() < bare_: continue
            c, e = y0+d*j+.02, y0+d*(j+1)-.02; h = [z+rnd.uniform(.05, .12) for _ in range(4)]; q = [V(p) for p in ((a, c, h[0]), (b, c, h[1]), (b, e, h[2]), (a, e, h[3]))]; s = tone(.8, 1, .03); s = (s[0]*.94, s[1]*.95, s[2]); face('cutpale', q, s)
            for i in range(4): p, r = q[i], q[(i+1) % 4]; face('cutpale', (V((p.x, p.y, z)), V((r.x, r.y, z)), r, p), tuple(.8*v for v in s))
def limed(x0, y0, x1, y1, z, step=1.05):          # lime and sand on the vaults. Rain and feet made it uneven
    nx, ny = max(2, round((x1-x0)/step)), max(2, round((y1-y0)/step)); G = {(i, j): V((x0+(x1-x0)*(i+(rnd.uniform(-.25, .25) if 0 < i < nx else 0))/nx, y0+(y1-y0)*(j+(rnd.uniform(-.25, .25) if 0 < j < ny else 0))/ny, z+(rnd.uniform(.0, .13) if 0 < i < nx and 0 < j < ny else .1))) for i in range(nx+1) for j in range(ny+1)}
    for i in range(nx):
        for j in range(ny): a, b, c, d = G[i, j], G[i+1, j], G[i+1, j+1], G[i, j+1]; [face('lime', t, tone(.84, 1, .025)) for t in (((a, b, c), (a, c, d)) if rnd.random() < .5 else ((a, b, d), (b, c, d)))]
def hump(x, y, w, l, z, rise=.5, run='y', mat='lime', n=6):  # the back of a low vault stands out of the roof
    M = Matrix.Rotation(0 if run == 'y' else PI/2, 3, 'Z'); m = max(2, round(l/1.1)); A = arch_points(w/2, z, z+rise, n); G = [[V((x, y, 0))+M @ V((a*rnd.uniform(.97, 1.02), -l/2+l*j/m+(rnd.uniform(-.1, .1) if 0 < j < m else 0), b+(rnd.uniform(-.03, .03) if 0 < i < n else 0))) for i, (a, b) in enumerate(A)] for j in range(m+1)]
    for p, q in zip(G, G[1:]):
        for i in range(n): a, b, c, d = p[i+1], q[i+1], q[i], p[i]; [face(mat, t, tone(.82, 1, .025)) for t in ((d, a, b), (d, b, c))]
    face('pale', G[0][::-1] if (G[0][0]-G[0][n]).cross(G[0][n//2]-G[0][n]).dot(M @ V((0, -1, 0))) > 0 else G[0], tone(.86, .96)); e = G[-1]; face('pale', e[::-1] if (e[0]-e[n]).cross(e[n//2]-e[n]).dot(M @ V((0, 1, 0))) > 0 else e, tone(.86, .96))
def dome(x, y, r, z, h=.75, n=10): loft('lime', [ring(x, y, r, z, n), ring(x, y, r*.93, z+h*.45, n), ring(x, y, r*.62, z+h*.85, n), ring(x, y, r*.2, z+h, n)], [0, .05, .05, .02], t=(.82, 1))
def spout(S, x, z): a, b = S.P(x, z, -.1), S.P(x, z-.09, .55); beam(a, b, .2, .15, 'cutpale'); beam(a+V((0, 0, .075)), b+V((0, 0, .075)), .08, .02, 'dark', ends=False)     # a channel of stone for the rain
def top(x0, y0, x1, y1, z, kind='slabs', p=.62, gaps={}, skip='', lost=0):      # a flat roof with the low wall around it. gaps and skip: F front, R right, B back, L left
    t = .34; i = [x0+t*('L' not in skip), y0+t*('F' not in skip), x1-t*('R' not in skip), y1-t*('B' not in skip)]; limed(*i, z) if kind == 'lime' else slabs(*i, z)
    for k, a, b in (('F', (x0, y0), (x1, y0)), ('R', (x1, y0), (x1, y1)), ('B', (x1, y1), (x0, y1)), ('L', (x0, y1), (x0, y0))): k in skip or edge(a, b, z, p, gaps=gaps.get(k, ()), lost=lost)
    for k, a, b in (('F', (x0, y0), (x1, y0)), ('R', (x1, y0), (x1, y1)), ('B', (x1, y1), (x0, y1)), ('L', (x0, y1), (x0, y0))):       # the floor goes through the gap to the stair
        for g in gaps.get(k, ()): P, M, _ = at((*a, 0), line(a, b)[2]); box('cutpale', P(sum(g)/2, z-.02, -t/2), (g[1]-g[0], t, .12), M)
def seat(x, y, l=1.5, z=0, ry=0, mat='cutpale'): M = Matrix.Rotation(ry, 3, 'Z'); o = V((x, y, z)); box(mat, o+V((0, 0, .32)), (l, .44, .13), M); [box(mat, o+M @ V((a*(l/2-.25), 0, 0)), (.28, .36, .32), M, tone(.78, .95)) for a in (-1, 1)]
def table(x, y, l=1.5, w=.8, z=0, ry=0): M = Matrix.Rotation(ry, 3, 'Z'); o = V((x, y, z)); box('cutpale', o, (l*.45, w*.5, .6), M, tone(.78, .95)); box('cutpale', o+V((0, 0, .6)), (l, w, .13), M)
def bed(x, y, z, ry=0, mat='mat'): M = Matrix.Rotation(ry, 3, 'Z'); q = [V((x, y, z+.13))+M @ V(p) for p in ((-.45, -.95, 0), (.45, -.95, 0), (.45, .95, 0), (-.45, .95, 0))]; mat_on(q, mat); loft('linen', [rect(*(q[2].lerp(q[3], .5)-M @ V((0, .25, 0))).xy, k, .3*k/.6, z+h, 1, 1, ry) for k, h in ((.56, .14), (.6, .24), (.4, .32))], 0, tri=False)
def sheaf(x, y, z=0, h=1.9, lean_=(0, .35), r=.2):  # a bundle of reeds that leans on a wall
    a = V((x, y, z)); d = V((*lean_, h)); loft('olive', [[a+d*k+p-V((0, 0, p.z)) for p in ring(0, 0, r*q, 0, 7)] for k, q in ((0, 1.0), (.32, .84), (.66, .96), (1, 1.12))], [.015, 0, .015, .05], ((.66, .8, .74), (.84, .98, .86)), ends=True); loft('bark', [[a+d*k+p-V((0, 0, p.z)) for p in ring(0, 0, r*.95, 0, 7)] for k in (.28, .34)], tri=False)
    for i in range(9): g = i/9*math.tau; c = a+d+V((math.cos(g), math.sin(g), 0))*r*.8; w = V((-math.sin(g), math.cos(g), 0))*.07; t = c+V((math.cos(g)*.12, math.sin(g)*.12, rnd.uniform(.2, .5))); c -= d*.06; q = (.66, .82, .7) if i % 2 else (.86, .98, .84); face('olive', (c-w, c+w, t), q); face('olive', (c+w, c-w, t), q)
def salt_heap(x, y, r=.6, h=.5, z=0): loft('salted', [ring(x, y, r, z, 8, rnd.random()), ring(x, y, r*.62, z+h*.6, 8, rnd.random()), ring(x, y, r*.1, z+h, 8)], [.05, .05, 0], t=(.86, 1))
def rubble_at(x, y, n=6, r=1.0): [box(rnd.choice(('cutpale', 'pale')), (x+rnd.uniform(-r, r), y+rnd.uniform(-r, r)*.7, -.06), (rnd.uniform(.35, .75), rnd.uniform(.3, .5), rnd.uniform(.22, .42)), Matrix.Rotation(rnd.uniform(0, PI), 3, 'Z') @ Matrix.Rotation(rnd.uniform(-.3, .3), 3, 'X'), tone(.82, 1), ('bottom',)) for _ in range(n)]
def porch_of(x0, x1, y0, top_, n, r, deep=2.4, back=(), shutin='LR'):      # open arches, and the cool room behind them. Returns the wall at the back of it
    arcade(x0, x1, y0, y0+.55, top_, n, r, top_-.4-r*.82, 'pale', 'cutpale'); yb = y0+deep; I = Side((x0+.3, yb, 0), (1, 0, 0), x1-x0-.6, top_, 'pale', lump=0, deep=.3, proud=5, t=(.74, .8))
    'L' in shutin and face('pale', [(x0+.3, y0+.5, 0), (x0+.3, yb, 0), (x0+.3, yb, top_), (x0+.3, y0+.5, top_)], (.72, .7, .66), (0, 0, 0)); 'R' in shutin and face('pale', [(x1-.3, yb, 0), (x1-.3, y0+.5, 0), (x1-.3, y0+.5, top_), (x1-.3, yb, top_)], (.72, .7, .66), (0, 0, 0))
    face('lime', [(x0, yb, top_-.03), (x1, yb, top_-.03), (x1, y0+.5, top_-.03), (x0, y0+.5, top_-.03)], (.6, .58, .54)); face('lime', [(x0, y0, .03), (x1, y0, .03), (x1, yb, .03), (x0, yb, .03)], (.74, .72, .68)); return I
def low_wall(*pts, h=1.2): [edge(a, b, 0, h) for a, b in zip(pts, pts[1:])]
def alone_room(v):                      # a fighter sleeps here between two fights. One low vault covers it
    X, Y, H = ((2.25, 2.25, 2.7), (2.1, 2.45, 2.6), (2.35, 2.2, 2.85), (2.25, 2.3, 2.5))[v]; S = pale(-X, -Y, X, Y, H); f, r_, b, l = [S[k] for k in 'FRBL']; q = corners
    if v == 0: arch(f, 1.5, 1.05, kind=('red', 0, .62)); eye(f, 3.5, 1.6, .45, .5, 'a'); eye(b, 2.2, 1.7, .4, .45); eye(l, 2.4, 1.6, .45, .5, 'c'); raise_(S); top(-X, -Y, X, Y, H, 'lime', .4); dome(0, 0, 1.6, H+.05, .8); spout(r_, 2.2, H+.12); spout(l, 1.2, H+.12); q(H, (-X, -Y, 1, 1), (X, -Y, -1, 1), mat='cutpale'); seat(1.5, -Y-.5, 1.2); jar(-1.95, -Y-.35, 0, .9)
    if v == 1:                          # the roof is the second room, also for one person
        low_door(f, 3.0, .95, 1.9, 'mat'); f.slit(1.2, 1.5, .7, .24); eye(l, 1.9, 1.5, .5, .5, 'm'); f_ = flight(r_.P, r_.M, .25, H, 1, .95, .26, 'pale'); raise_(S, 'R'); r_.build(); top(-X, -Y, X, Y, H, 'slabs', .5, {'R': [(f_-.55, f_+.6)]}); shade(((-X+.1, -Y+.3, H+2.0), (X-.5, -Y+.2, H+2.0), (X-.6, .7, H+1.8), (-X+.1, .8, H+1.85)), 'mat', foot=H, n=3, sag=.12); bed(-.9, -.9, H+.02); jar(X-.8, -Y+.75, H+.08, .7); q(H, (-X, Y, 1, -1), (-X, -Y, 1, 1), mat='cutpale')
    if v == 2:                          # the wind took the edge of the roof, and nobody put it back. Two heaps of stone hold the wall
        arch(r_, 2.5, 1.0, 1.5, kind='boards'); eye(f, 1.3, 1.65, .5, .5); eye(f, 3.3, 1.65, .5, .5, 'c'); b.slit(2.4, 1.5, .7); raise_(S); top(-X, -Y, X, Y, H, 'slabs', .5, lost=.55); [BUILD.buttress(l.P, x, 'pale', [(1.35, .75)], .95) for x in (.75, 3.5)]; shade(((X, -1.5, 2.35), (X+2.1, -1.5, 2.1), (X+2.1, 1.3, 2.05), (X, 1.3, 2.35)), 'mat', '12', 0, 3, .1, .2); rubble_at(-.7, -Y-.7, 4, .7); sheaf(.4, -Y-.55, 0, 1.75); sheaf(.85, -Y-.5, 0, 1.6, (-.1, .3)); q(H, (X, -Y, -1, 1), (X, Y, -1, -1), mat='cutpale')
    if v == 3:                          # two small vaults beside each other, and the door in the middle
        low_door(f, 2.25, 1.0, 1.9, ('linen', .35, 1)); f.slit(.85, 1.4, .65, .24); f.slit(3.65, 1.4, .65, .24); eye(r_, 2.0, 1.5, .5, .5, 'a'); eye(l, 2.6, 1.5, .5, .5, 'm'); raise_(S); top(-X, -Y, X, Y, H, 'lime', .32); [hump(x, 0, 1.75, 2*Y-.7, H+.04, .55) for x in (-.97, .97)]; spout(f, 2.25, H+.14); spout(b, 2.25, H+.14); q(H, (-X, -Y, 1, 1), (X, -Y, -1, 1), (X, Y, -1, -1), (-X, Y, 1, -1), mat='cutpale'); shade(((-X+.1, -Y-1.6, 2.15), (.2, -Y-1.7, 2.1), (.2, -Y, 2.4), (-X+.1, -Y, 2.4)), 'red', '01', 0, 3, .15); bed(-1.1, -Y-.9, 0, PI/2); jar(1.3, -Y-.35); jar(1.75, -Y-.3, 0, .75)
def roof_house(v):                      # the roof is the second room of the family. They sleep there in the hot afternoon, below a cloth
    X, Y, H = ((3.5, 3.75, 3.2), (4.0, 3.3, 3.1), (3.4, 3.9, 3.3), (3.6, 3.7, 2.9))[v]; S = pale(-X, -Y, X, Y, H); f, r_, b, l = [S[k] for k in 'FRBL']; q = lambda *k: corners(H, *[{'a': (-X, -Y, 1, 1), 'b': (X, -Y, -1, 1), 'c': (X, Y, -1, -1), 'd': (-X, Y, 1, -1)}[c] for c in k], mat='cutpale')
    if v == 0: arch(f, 2.2, 1.15, 1.55, kind=('red', .3, 1)); eye(f, 5.2, 1.4, .7, .7, 'a'); eye(l, 2.4, 1.6, .5, .55, 'm'); eye(l, 5.4, 1.6, .5, .55); eye(b, 3.4, 1.6, .5, .55, 'c'); g = flight(r_.P, r_.M, .5, H, 1, 1.05, .31, 'pale'); raise_(S, 'R'); r_.build(); q('a', 'd'); top(-X, -Y, X, Y, H, 'slabs', .65, {'R': [(g-.6, g+.62)]}); shade(((-X+.25, -Y+.5, H+2.25), (1.7, -Y+.4, H+2.3), (1.6, 1.2, H+2.1), (-X+.25, 1.1, H+2.15)), 'red', foot=H); bed(-2.3, -1.8, H); bed(-1.1, -1.9, H, .1); jar(2.5, -Y+.8, H+.08); jar(2.8, -Y+1.3, H+.08, .75); seat(.9, -Y-.55, 1.6); spout(l, 3.7, H+.1); spout(f, 3.7, H+.1)
    if v == 1:                          # the vaults show at the back, and the front of the roof is flat. The stair goes along the street
        low_door(f, 6.9, 1.05, 2.0, 'mat'); g = flight(f.P, f.M, .5, H, 1, 1.1, .3, 'pale'); eye(r_, 2.0, 1.5, .6, .6, 'a'); eye(r_, 4.8, 1.5, .6, .6, 'a'); [eye(b, x, 1.6, .5, .55, k) for x, k in ((1.6, ''), (4.0, 'c'), (6.4, 'm'))]; eye(l, 3.3, 1.6, .5, .55); raise_(S, 'F'); f.build(); q('b', 'c', 'd'); top(-X, -Y, X, Y, H, 'lime', .55, {'F': [(g-.6, g+.62)]}); [hump(x, 1.45, 2.3, 2.9, H+.04, .7) for x in (-2.45, 0, 2.45)]; [spout(b, x, H+.12) for x in (2.75, 5.25)]
        shade(((1.0, -Y+.2, H+2.1), (X-.2, -Y+.2, H+2.1), (X-.2, .0, H+1.95), (1.0, .0, H+1.95)), 'linen', foot=H, n=3, sag=.18); bed(2.2, -1.7, H+.06, PI/2); bed(-3.0, -1.8, H+.06, .2, 'red'); sheaf(3.78, -Y-.5, 0, 1.9); salt_heap(-3.3, -Y-.9, .5, .4)
    if v == 2:                          # the front of the lower floor is an open hall: two arches keep the sun off the rooms
        f = S['F'] = None; S.pop('F'); eye(r_, 5.6, 1.6, .5, .55, 'm'); eye(l, 2.2, 1.6, .5, .55); eye(l, 1.0, 1.6, .5, .55, 'c'); low_door(b, 6.0, .95, 1.95, 'boards'); g = flight(b.P, b.M, 5.0, H, -1, 1.05, .24, 'pale'); raise_(S, 'B'); b.build(); I = porch_of(-X, X, -Y, H, 2, 1.2, 2.3); arch(I, 4.4, 1.05, 1.5, kind=('red', 0, .55)); eye(I, 1.7, 1.4, .6, .6); I.build(); seat(-1.8, -Y+1.9, 1.7, .03); jar(2.8, -Y+1.0, .03); q('c'); top(-X, -Y, X, Y, H, 'slabs', .65, {'B': [(max(.34, g-.6), g+.62)]})
        shade(((-X+.3, -Y+.5, H+2.2), (X-.3, -Y+.5, H+2.1), (X-.3, -.2, H+2.2), (-X+.3, -.3, H+2.1)), 'mat', foot=H, n=4, sag=.12, hem=.15); bed(-2.2, -2.1, H); bed(-.9, -2.2, H, 0, 'red'); bed(1.9, -2.0, H, .15); spout(at_side(-X, -Y, X), 3.4, H+.1); jar(2.6, 2.4, H+.08)
    if v == 3:                          # the back of the house is higher, so its wall holds the cloth
        K = 1.35; U = pale(-X, .9, X, Y, K, H, proud=5); arch(f, 4.9, 1.1, 1.5, kind='boards'); eye(f, 2.0, 1.4, .65, .65, 'am'); f.slit(3.4, 1.6, .6); eye(r_, 2.0, 1.5, .5, .55); eye(b, 1.9, 1.6, .5, .55); eye(b, 5.2, 1.6, .5, .55, 'c'); g = flight(l.P, l.M, l.w-.35, H, -1, 1.05, .27, 'pale'); eye(l, 1.1, 1.5, .5, .5); raise_(S, 'L'); l.build(); raise_(U); corners(H+K, (-X, Y, 1, -1), (X, Y, -1, -1), (X, -Y, -1, 1) if 0 else (X, Y, -1, -1), mat='cutpale'); corners(H, (X, -Y, -1, 1), (-X, -Y, 1, 1), mat='cutpale')
        top(-X, -Y, X, .9, H, 'slabs', .6, {'L': [(g-Y+.9-.6, g-Y+.9+.62)]}, 'B'); top(-X, .9, X, Y, H+K, 'lime', .35); [hump(x, 2.3, 2.1, 2.1, H+K+.04, .5) for x in (-2.15, 0, 2.15)]; shade(((-1.6, -Y+.5, H+2.0), (X-.3, -Y+.5, H+2.0), (X-.3, .9, H+1.75), (-1.6, .9, H+1.75)), 'red', '01', H, 4, .22); bed(.2, -.6, H); bed(1.5, -.7, H, -.1, 'linen'); jar(2.7, -2.7, H+.08); jar(2.2, -2.9, H+.08, .8); sack(-3.0, -Y-.5); seat(-1.5, -Y-.5, 1.3); spout(r_, 2.3, H+.1)
def at_side(x0, y, x1): return Side((x0, y, 0), (1, 0, 0), x1-x0, 3, 'pale')
def yard_house(v):                      # two parts give shade to the yard between them. There is no wood for a second floor, so one more box of stone goes on top
    H, K = 3.1, 2.55
    if v == 0:                          # the stair in the yard goes to the lower roof, and a door to the upper room
        S = pale(-5, -4.5, 0, 4.5, H); T = pale(0, 0, 5, 4.5, H); U = pale(-5, .1, 0, 4.5, K, H); f, r_, b, l = [S[k] for k in 'FRBL']; arch(f, 3.3, 1.1, kind=('red', 0, .6)); eye(f, 1.4, 1.5, .6, .6, 'a'); [eye(l, x, 1.6, .5, .55, k) for x, k in ((2.2, ''), (6.4, 'm'))]; eye(b, 2.4, 1.6, .5, .55); low_door(r_, 3.0, 1.0, 1.95, 'mat'); t = T['F']; g = flight(t.P, t.M, 4.9, H, -1, 1.05, .28, 'pale'); eye(T['R'], 2.3, 1.5, .55, .6, 'a'); eye(T['B'], 2.4, 1.6, .5, .55, 'c'); low_door(U['F'], 3.4, .95, 1.9, 'red'); eye(U['F'], 1.4, 1.2, .5, .55); low_door(U['R'], 3.0, .95, 1.9, 'mat'); eye(U['L'], 2.2, 1.2, .5, .6, 'm'); eye(U['B'], 2.5, 1.2, .5, .6)
        raise_(S); raise_(T, 'LF'); t.build(); raise_(U); top(-5, -4.5, 0, .1, H, 'slabs', .6, {}, 'B'); top(0, 0, 5, 4.5, H, 'lime', .6, {'F': [(max(.02, g-.6), g+.62)]}, 'L'); top(-5, .1, 0, 4.5, H+K, 'lime', .4); hump(-2.5, 2.3, 3.4, 3.6, H+K+.04, .65); corners(H+K, (-5, 4.5, 1, -1), mat='cutpale'); corners(H, (-5, -4.5, 1, 1), (0, -4.5, -1, 1), (5, 4.5, -1, -1), mat='cutpale'); shade(((-4.7, -4.1, H+2.1), (-.4, -4.1, H+2.1), (-.4, -1.3, H+1.95), (-4.7, -1.3, H+1.95)), 'red', foot=H); bed(-3.6, -2.8, H); bed(-2.3, -2.8, H, .1); jar(1.0, -.5); jar(.5, -.9, 0, .8); seat(.6, -3.0, 1.5, 0, PI/2); spout(T['R'], 2.3, H+.1)
    if v == 1:                          # the upper room looks at the street. A wall and a gate close the yard, and a cloth covers it
        S = pale(-4.8, -4.5, .2, 4.5, H); T = pale(.2, .2, 5.0, 4.5, H-.3); U = pale(-4.8, -4.5, .2, -.1, K, H); f, r_, b, l = [S[k] for k in 'FRBL']; eye(f, 1.3, 1.6, .55, .6, 'm'); eye(f, 3.6, 1.6, .55, .6); arch(r_, 2.3, 1.1, kind='red'); eye(r_, 3.9, 1.5, .5, .55); [eye(l, x, 1.6, .5, .55, k) for x, k in ((2.0, 'c'), (4.6, ''), (7.2, ''))]; low_door(b, 2.4, 1.0, 1.95, 'boards'); t = T['F']; low_door(t, 3.4, 1.0, 1.9, ('linen', 0, .6)); eye(t, 1.5, 1.4, .6, .6, 'a'); g = flight(T['R'].P, T['R'].M, .1, H-.3, 1, 1.0, .24, 'pale'); [arch(U['F'], x, .75, .85, 1, '', .75, 5, .24) for x in (1.5, 3.5)]; low_door(U['B'], 2.0, .95, 1.9, 'mat'); eye(U['L'], 2.2, 1.2, .5, .6); eye(U['R'], 2.6, 1.2, .5, .6, 'm')
        raise_(S); raise_(T, 'LR'); T['R'].build(); raise_(U); top(-4.8, -.1, .2, 4.5, H, 'slabs', .6, {}, 'F'); top(.2, .2, 5, 4.5, H-.3, 'slabs', .6, {'R': [(g-.6, g+.5)]}, 'L'); box('pale', (.75, 3.6, H-.3), (.8, 1.0, .22)); top(-4.8, -4.5, .2, -.1, H+K, 'lime', .45); dome(-2.3, -2.3, 1.55, H+K+.05, .75); corners(H+K, (-4.8, -4.5, 1, 1), (.2, -4.5, -1, 1), mat='cutpale'); corners(H, (-4.8, 4.5, 1, -1), mat='cutpale'); edge((.2, -4.3), (2.4, -4.3), 0, 1.75); edge((3.7, -4.3), (5.0, -4.3), 0, 1.75); edge((5.0, -4.3), (5.0, .2), 0, 1.75); boards(*at((2.4, -4.45, 0), (1, 0, 0))[:2], .65, .05, 1.25, 1.55, -.1, 'plank', 5)
        shade(((.3, -3.3, 2.75), (4.8, -3.3, 2.5), (4.8, .1, 2.6), (.3, .1, 2.75)), 'red', '12', 0, 4, .3); jar(4.4, -.4); jar(4.5, -.9, 0, .8); bed(-3.5, 2.4, H, 0, 'red'); sheaf(-1.0, 1.2+2.7, H+.05, 1.4, (.2, .3)); salt_heap(1.2, -3.4, .5, .4)
    if v == 2:                          # the short part is open below: a cool place to work, and the children sleep above it
        S = pale(-5, -4.5, 0, 4.5, H); U = pale(0, .1, 5, 4.5, K, H); T = pale(0, .1, 5, 4.5, H); f, r_, b, l = [S[k] for k in 'FRBL']; low_door(f, 1.4, 1.05, 1.95, 'mat'); eye(f, 3.5, 1.5, .65, .65, 'a'); g = flight(r_.P, r_.M, .25, H, 1, 1.05, .24, 'pale'); [eye(l, x, 1.6, .5, .55, k) for x, k in ((1.8, 'm'), (4.5, ''), (7.0, 'c'))]; eye(b, 2.5, 1.6, .5, .55); eye(T['R'], 3.2, 1.6, .5, .55); low_door(T['B'], 1.6, 1.0, 1.95, 'boards'); low_door(U['L'], 3.4, .95, 1.9, 'red'); [eye(U['F'], x, 1.1, .6, .7, k) for x, k in ((1.5, 'am'), (3.5, 'a'))]; eye(U['R'], 2.2, 1.2, .5, .6, 'c'); eye(U['B'], 2.5, 1.2, .5, .6)
        raise_(S, 'R'); r_.build(); raise_(T, 'FL'); raise_(U); I = porch_of(0, 5, .1, H, 2, .88, 2.2); low_door(I, 3.3, .95, 1.9, ('linen', 0, .5)); I.build(); top(-5, -4.5, 0, 4.5, H, 'slabs', .6, {'R': [(g-.6, g+.62)]}); top(0, .1, 5, 4.5, H+K, 'lime', .4); [hump(x, 2.3, 2.0, 3.6, H+K+.04, .55) for x in (1.4, 3.6)]; corners(H+K, (5, .1, -1, 1), (5, 4.5, -1, -1), mat='cutpale'); corners(H, (-5, -4.5, 1, 1), (-5, 4.5, 1, -1), mat='cutpale'); shade(((-4.7, 1.0, H+2.1), (-.5, .9, H+2.1), (-.5, 4.1, H+2.2), (-4.7, 4.1, H+2.0)), 'mat', foot=H, n=4, sag=.12, hem=.15); bed(-3.8, 2.6, H); bed(-2.5, 2.6, H, .1, 'red'); jar(-4.3, -3.8, H+.08); table(2.4, -1.1, 1.4, .7); seat(2.4, -1.9, 1.3); sheaf(4.85, -.35, 0, 1.8, (0, .3)); spout(l, 4.5, H+.1)
    if v == 3:                          # both parts got a room on top, at different times
        S = pale(-5, -4.5, -.2, 4.5, H); T = pale(-.2, .6, 5, 4.9, H+.35); U = pale(-5, -4.5, -.2, -.9, K-.1, H); W_ = pale(1.6, .6, 5, 4.9, K, H+.35); f, r_, b, l = [S[k] for k in 'FRBL']; arch(f, 2.4, 1.2, 1.6, kind=('red', .4, 1)); eye(f, .9, 1.7, .4, .5); eye(f, 3.9, 1.7, .4, .5); low_door(r_, 1.5, 1.0, 1.95, 'boards'); [eye(l, x, 1.6, .5, .55, k) for x, k in ((1.6, ''), (3.8, 'm'), (7.4, 'c'))]; t = T['F']; arch(t, 3.9, 1.0, 1.5, kind='mat'); g = flight(r_.P, r_.M, 2.15, H, 1, .95, .2, 'pale'); eye(T['R'], 2.2, 1.6, .55, .6, 'a'); eye(T['B'], 1.6, 1.7, .5, .55); eye(T['B'], 3.8, 1.7, .5, .55, 'c'); eye(U['F'], 2.4, 1.0, .75, .8, 'a'); low_door(U['B'], 1.4, .95, 1.9, 'red'); eye(U['L'], 1.8, 1.2, .5, .55); low_door(W_['L'], 2.0, .95, 1.85, 'mat'); eye(W_['F'], 1.7, 1.1, .6, .7, 'am'); eye(W_['R'], 2.1, 1.2, .5, .55); eye(W_['B'], 1.7, 1.2, .5, .55)
        raise_(S, 'R'); r_.build(); raise_(T); raise_(U); raise_(W_); top(-5, -.9, -.2, 4.5, H, 'slabs', .6, {'R': [(g-3.6-.55, g-3.6+.6)]}, 'F'); top(-.2, .6, 1.6, 4.9, H+.35, 'slabs', .45, {}, 'RL'); top(-5, -4.5, -.2, -.9, H+K-.1, 'lime', .4); hump(-2.6, -2.7, 2.7, 3.9, H+K-.06, .6, 'x'); top(1.6, .6, 5, 4.9, H+.35+K, 'slabs', .5); corners(H+K-.1, (-5, -4.5, 1, 1), (-.2, -4.5, -1, 1), mat='cutpale'); corners(H+.35+K, (5, .6, -1, 1), (5, 4.9, -1, -1), mat='cutpale'); shade(((-4.7, 1.0, H+2.1), (-.6, 1.3, H+2.1), (-.6, 4.1, H+2.1), (-4.7, 4.1, H+2.0)), 'linen', foot=H, n=4, sag=.25); bed(-3.6, 2.7, H); bed(-2.2, 2.6, H, .2); jar(4.5, .2); seat(4.3, -2.4, 1.6, 0, PI/2); rack_of((1.4, -3.6), (4.2, -3.6)); spout(W_['R'], 2.1, H+.35+K+.1)
def rack_of(a, b, h=1.9, n=7):          # fish of the salt sea dry on a pole
    a, b = V((*a, 0)), V((*b, 0)); u = (b-a).normalized(); L = (b-a).length; up = V((0, 0, 1)); [pole(p, p+up*(h+.15), .05, 'bark') for p in (a, b)]; pole(a-u*.2+up*h, b+u*.2+up*h, .04, 'bark')
    for i in range(n): c = a+u*(L*(i+.7)/(n+.4))+up*(h-.04); l = rnd.uniform(.5, .75); w = l*.16; q = [c+u*w*.7, c-u*w*.7, c-up*l*.25-u*w*.3, c-up*l*.65-u*w, c-up*l, c-up*l*.65+u*w, c-up*l*.25+u*w*.3]; m = rnd.choice(('fish', 'fish', 'fishred')); t = tone(.8, 1); face(m, q, t); face(m, q[::-1], t)
def drink_house(v):                     # all companies rest here, so the front is wide and open. The owner lives behind it, with the food and the drink
    H = 3.3; Z = 3.1
    if v == 0:                          # three arches, and a long red cloth before them
        T = pale(-2.5, .5, 2.5, 5.7, Z+.9); S = pale(-5, -4.5, 5, .5, H); S.pop('F'); eye(S['R'], 3.9, 1.6, .5, .55); eye(S['L'], 1.1, 1.6, .5, .55, 'm'); eye(S['B'], 1.2, 1.6, .5, .55); eye(S['B'], 8.8, 1.6, .5, .55, 'c'); low_door(T['R'], 2.8, 1.0, 1.95, 'boards'); eye(T['L'], 2.4, 1.6, .5, .6, 'm'); eye(T['B'], 2.5, 1.6, .5, .6); raise_(S); raise_(T, 'F'); face('pale', [T['F'].P(0, H-.1), T['F'].P(5, H-.1), T['F'].P(5, Z+.9), T['F'].P(0, Z+.9)], tone(.9, 1)); I = porch_of(-5, 5, -4.5, H, 3, 1.25, 3.0); low_door(I, 5.6, 1.05, 2.0, ('red', 0, .6)); eye(I, 2.0, 1.2, .9, .7); I.build(); table(-3.3, -2.9, 1.6, .8, .03); table(3.3, -2.9, 1.6, .8, .03)
        top(-5, -4.5, 5, .5, H, 'slabs', .6); top(-2.5, .5, 2.5, 5.7, Z+.9, 'lime', .4); hump(0, 3.1, 3.5, 4.4, Z+.94, .65); shade(((-4.9, -7.0, 2.6), (1.5, -7.0, 2.55), (1.5, -4.5, 3.1), (-4.9, -4.5, 3.1)), 'red', '01', 0, 5, .2, .3); [table(x, -6.0, 1.7) for x in (-2.9, 2.6)]; [seat(x, y, 1.5) for x in (-2.9, 2.6) for y in (-6.75,)]; [jar(-4.3+.62*i, -3.9, H+.08, rnd.uniform(.9, 1.2)) for i in range(4)]; corners(H, (-5, .5, 1, -1), (5, .5, -1, -1), mat='cutpale'); corners(Z+.9, (-2.5, 5.7, 1, -1), (2.5, 5.7, -1, -1), mat='cutpale'); spout(at_side(-5, -4.5, 5), 8.2, H+.1)
    if v == 1:                          # guests drink on the roof too. One wide arch, and a low window where the owner gives out the cups
        T = pale(-2.6, .4, 2.4, 5.4, Z); S = pale(-5, -4.3, 5, .4, H); S.pop('F'); A_ = Side((-5, -4.3, 0), (1, 0, 0), 4.6, H, 'pale', **SALT); A_.holes.append((1.2, 1.0, 1.9, 1.05, 'dark')); box('cutpale', A_.P(2.15, .86, .12), (2.3, .6, .15), A_.M); box('cutpale', A_.P(2.15, 2.05, .02), (2.5, .3, .32), A_.M); [jar(A_.P(x, 0, .12).x, -4.42, 1.01, .45) for x in (1.6, 1.95, 2.7)]; eye(S['L'], 2.3, 1.6, .5, .55); g = flight(S['R'].P, S['R'].M, .2, H, 1, 1.1, .225, 'pale'); eye(S['B'], 1.3, 1.6, .5, .55); low_door(T['L'], 2.6, 1.0, 1.95, 'mat'); eye(T['R'], 2.4, 1.6, .5, .55, 'c'); eye(T['B'], 2.5, 1.6, .5, .55)
        A_.build(); crust(A_); raise_(S, 'R'); S['R'].build(); raise_(T, 'F'); I = porch_of(-.4, 5, -4.3, H, 1, 1.85, 2.9); arch(I, 3.6, 1.05, 1.5, kind=('red', .4, 1)); I.build(); table(3.0, -2.7, 1.8, .8, .03); seat(3.0, -1.9, 1.6, .03); top(-5, -4.3, 5, .4, H, 'slabs', .7, {'R': [(g-.6, min(4.3, g+.62))]}, ''); top(-2.6, .4, 2.4, 5.4, Z, 'lime', .45, {}, 'F'); dome(-.1, 2.9, 1.7, Z+.05, .8)
        shade(((-4.6, -3.9, H+2.3), (-.3, -3.9, H+2.3), (-.3, -.1, H+2.15), (-4.6, -.1, H+2.15)), 'red', foot=H); shade(((.5, -3.8, H+2.2), (3.6, -3.8, H+2.2), (3.6, -.4, H+2.1), (.5, -.4, H+2.1)), 'linen', foot=H, n=3); table(-2.5, -2.2, 1.7, .8, H+.05); seat(-2.5, -3.0, 1.5, H+.05); seat(-2.5, -1.3, 1.5, H+.05); table(2.0, -2.2, 1.4, .7, H+.05); shade(((-4.8, -5.9, 2.2), (-1.0, -5.9, 2.2), (-1.0, -4.3, 2.75), (-4.8, -4.3, 2.75)), 'mat', '01', 0, 3, .08, .15); corners(H, (-5, -4.3, 1, 1), (-5, .4, 1, -1), mat='cutpale'); jar(-3.9, -4.9, 0, 1.5); jar(-4.5, -5.1, 0, 1.3)
    if v == 2:                          # pillars of stone carry mats before the whole front
        T = pale(-2.2, .6, 3.0, 5.8, Z+2.1); S = pale(-5, -4.2, 5, .6, H); f = S['F']; arch(f, 3.4, 2.1, 1.45, .8, '', n=11, ring_=.38); arch(f, 6.9, 2.1, 1.45, .8, ('linen', .55, 1), n=11, ring_=.38); eye(f, 1.2, 1.6, .55, .6, 'a'); eye(f, 9.0, 1.6, .55, .6, 'a'); [eye(S[k], 2.4, 1.6, .5, .55, q) for k, q in (('R', 'm'), ('L', 'c'))]; eye(S['B'], 1.0, 1.6, .5, .55); g = flight(T['R'].P, T['R'].M, 5.1, Z, -1, 1.0, .2, 'pale'); low_door(T['B'], 2.6, 1.0, 1.95, 'boards'); eye(T['L'], 2.6, 1.6, .5, .55); eye(T['L'], 2.6, 3.6, .5, .6, 'm'); eye(T['B'], 2.6, 3.7, .5, .6); eye(T['F'], 1.4, 4.0, .5, .6, 'a'); low_door(T['F'], 3.6, .95, 1.75, 'red', H+.05); eye(T['R'], 4.0, 3.7, .5, .6)
        raise_(S); raise_(T, 'R'); T['R'].build(); top(-5, -4.2, 5, .6, H, 'lime', .55); [hump(x, -2.6, 2.0, 2.2, H+.04, .5) for x in (-3.5, 3.5)]; top(-2.2, .6, 3.0, 5.8, Z+2.1, 'slabs', .6); y = -6.9
        for x in (-4.6, -1.55, 1.55, 4.6): [box('cutpale', (x, y, h), (w, w, d)) for h, w, d in ((0, .68, .2), (.2, .5, .75), (.95, .47, .75), (1.7, .46, .6), (2.3, .66, .16))]
        pole((-5.0, y, 2.56), (5.0, y, 2.56), .1, 'bark'); m = 8; [mat_on(((-4.9+9.8*i/m+.02, y-.45, 2.6+rnd.uniform(0, .05)), (-4.9+9.8*(i+1)/m+.1, y-.45, 2.6+rnd.uniform(0, .05)), (-4.9+9.8*(i+1)/m+.1, -4.15, 3.12), (-4.9+9.8*i/m+.02, -4.15, 3.12+rnd.uniform(0, .04)))) for i in range(m)]; [pole((x, y-.3, 2.62), (x, -4.2, 3.06), .05, 'bark') for x in (-4.4, -1.5, 1.5, 4.4)]
        [table(x, -5.6, 1.5) for x in (-3.1, 3.1)]; [seat(x, -6.35, 1.4) for x in (-3.1, 3.1)]; [jar(.1+.6*i, -3.6+.1*(i % 2), H+.08, rnd.uniform(.9, 1.15)) for i in range(3)]; jar(-4.6, -4.65); corners(H, (-5, -4.2, 1, 1), (5, -4.2, -1, 1), (5, .6, -1, -1), mat='cutpale'); corners(Z+2.1, (-2.2, 5.8, 1, -1), (3.0, 5.8, -1, -1), mat='cutpale'); spout(T['L'], 2.6, Z+2.2)
    if v == 3:                          # the guests sit in a hall without a front wall, on both sides of the way to the kitchen
        T = pale(-2.5, .3, 2.7, 5.5, Z+.3); M_ = pale(-1.3, -4.6, 1.5, .3, H+1.0); S = pale(-5.1, -4.6, 5.1, .3, H-.2); S.pop('F'); arch(M_['F'], 1.4, 1.35, 1.65, kind=('red', .5, 1), n=9, ring_=.36); eye(M_['F'], 1.4, 3.1, .5, .55, 'a'); [eye(S[k], 2.4, 1.6, .5, .55, q) for k, q in (('R', ''), ('L', 'm'))]; eye(S['B'], 1.3, 1.6, .5, .55); eye(S['B'], 8.9, 1.6, .5, .55); low_door(T['L'], 2.9, 1.0, 1.95, 'mat'); eye(T['R'], 2.4, 1.6, .5, .55, 'm'); eye(T['B'], 1.5, 1.6, .5, .55, 'c'); eye(T['B'], 3.7, 1.6, .5, .55); raise_(S); raise_(M_); raise_(T, 'F'); I = porch_of(-5.1, -1.3, -4.6, H-.2, 1, 1.35, 2.8); eye(I, 1.6, 1.3, .7, .6); I.build(); I = porch_of(1.5, 5.1, -4.6, H-.2, 1, 1.3, 2.8); low_door(I, 1.6, .95, 1.9, 'mat'); I.build()
        top(-5.1, -4.6, -1.3, .3, H-.2, 'slabs', .6, {}, 'R'); top(1.5, -4.6, 5.1, .3, H-.2, 'slabs', .6, {}, 'L'); top(-1.3, -4.6, 1.5, .3, H+1.0, 'lime', .4); hump(.1, -2.15, 2.0, 4.1, H+1.04, .5); top(-2.5, .3, 2.7, 5.5, Z+.3, 'lime', .5, {}, ''); [hump(x, 2.9, 2.1, 4.4, Z+.34, .5) for x in (-1.1, 1.3)]; table(-3.2, -3.2, 1.6, .8, .03); seat(-3.2, -2.35, 1.5, .03); table(3.3, -3.2, 1.6, .8, .03)
        shade(((-5.0, -7.0, 2.35), (-1.5, -7.1, 2.45), (-1.5, -4.6, 3.0), (-5.0, -4.6, 2.95)), 'red', '01', 0, 4, .2, .32); shade(((1.7, -6.8, 2.4), (5.2, -6.8, 2.3), (5.0, -4.6, 2.95), (1.7, -4.6, 3.0)), 'linen', '01', 0, 4, .2, .32); table(-3.3, -5.9, 1.6); seat(-3.3, -6.6, 1.5); seat(3.4, -5.7, 1.8); [jar(2.3+.6*i, -3.9, H-.12, rnd.uniform(.9, 1.2)) for i in range(4)]; [jar(-4.4+.7*i, -3.8, H-.12) for i in range(2)]; jar(2.0, -5.0, 0, 1.5); corners(H+1.0, (-1.3, -4.6, 1, 1), (1.5, -4.6, -1, 1), mat='cutpale'); corners(H-.2, (-5.1, .3, 1, -1), (5.1, .3, -1, -1), mat='cutpale'); spout(M_['L'], 2.4, H+1.1)
def raft(P, M, x0, x1, z0, z1, e=0, n=None, flat_=False): n = n or max(2, round((x1-x0)/.3)); [pole(P(x0+(x1-x0)*(i+.5)/n, z0, e+rnd.uniform(-.03, .03)), P(x0+(x1-x0)*(i+.5)/n, z1+rnd.uniform(-.25, .12), e+rnd.uniform(-.03, .03)), (x1-x0)/n*.48, 'plank') for i in range(n)]; [beam(P(x0-.05, z0+(z1-z0)*k, e+.17), P(x1+.05, z0+(z1-z0)*k, e+.17), .1, .12, 'bark') for k in (.22, .74)]   # logs of an old raft, still tied together
def mats(x0, y0, x1, y1, za, zb, run='y', n=4, poles_=3):     # mats of reed on logs of a raft, as a roof. za, zb: the height at the start and at the end of run
    Q = (lambda a, b, h=0: V((x0+(x1-x0)*a, y0+(y1-y0)*b, za+(zb-za)*b+h))) if run == 'y' else (lambda a, b, h=0: V((x0+(x1-x0)*b, y1+(y0-y1)*a, za+(zb-za)*b+h)))
    [pole(Q((i+.3)/(poles_-.4), -.03), Q((i+.3)/(poles_-.4), 1.02), .09, 'plank') for i in range(poles_)]
    for i in range(n):
        for j in range(2): e = rnd.uniform(.1, .15)+.04*(i % 2); a, b = i/n-.02, (i+1)/n+.03; s = rnd.uniform(-.03, .03); mat_on((Q(a, j/2-.04+s, e+.05*(j == 1)), Q(b, j/2-.04-s, e+.05*(j == 1)), Q(b, j/2+.54, e), Q(a, j/2+.54, e)))
def broken_house(v):                    # nobody repairs a house until somebody needs it. The next people closed the hole with what the shore gave them
    H = 3.2; X, Y = 3.5, 3.75; O = functools.partial(old, mat='pale', cap='cutpale', t=.5)
    if v == 0:                          # the corner at the street fell
        S = pale(-X, -.3, X, Y, H); W = pale(-X, -Y, .4, -.3, H); f = W['F']; arch(f, 1.7, 1.1, 1.5, kind='mat'); eye(W['L'], 2.0, 1.6, .5, .55); eye(S['L'], 1.9, 1.6, .5, .55, 'c'); eye(S['R'], 2.4, 1.6, .5, .55, 'm'); eye(S['B'], 2.4, 1.6, .5, .55); raise_(S); raise_(W, 'B'); O((.6, -Y+.25), (X, -Y+.25), [(0, 2.7), (.6, 1.9), (1.5, 1.0), (2.9, .5)], proud=3); O((X-.25, -Y+.2), (X-.25, -.2), [(0, .4), (1.6, .9), (2.6, 1.8), (3.4, 2.9)], proud=3); P, M, _ = at((.9, -Y+.05, 0), (1, 0, 0)); raft(P, M, .5, 2.4, .3, 2.45, -.25); top(-X, -.3, X, Y, H, 'slabs', .6, lost=.25); top(-X, -Y, .4, -.3, H, 'slabs', .6, {}, 'B', .35); mats(.3, -Y-.5, X+.5, .0, 2.5, 3.0, n=4); [pole((X+.15, y, 0), (X+.15, y, h), .09, 'plank') for y, h in ((-Y-.2, 2.5),)]; rubble_at(2.8, -Y-1.0, 7, 1.0); rubble_at(4.3, -1.7, 4, .6); corners(H, (-X, -Y, 1, 1), (-X, Y, 1, -1), mat='cutpale'); jar(-3.0, -Y-.4); shade(((-X+.3, .1, H+2.0), (-.3, .1, H+2.0), (-.3, 3.3, H+1.9), (-X+.3, 3.3, H+1.9)), 'red', foot=H, n=3); bed(-2.2, 1.6, H)
    if v == 1:                          # the vault at the back fell in. Mats lie on the logs of a raft, from the whole part to the old wall
        S = pale(-X, -Y, X, -.2, H); f = S['F']; low_door(f, 4.9, 1.05, 2.0, 'red'); eye(f, 2.0, 1.5, .65, .65, 'a'); eye(S['R'], 1.8, 1.6, .5, .55); g = flight(S['L'].P, S['L'].M, -1.7, H, 1, 1.0, .27, 'pale'); raise_(S, 'L'); S['L'].build(); O((X-.25, -.2), (X-.25, Y), [(0, 3.3), (.8, 2.5), (2.2, 2.3), (4, 1.7)], [(2.1, .6, 1.2, 1.75, 1.75, 'dark')], proud=4); O((X, Y-.25), (-X, Y-.25), [(0, 1.7), (1.6, 1.9), (3.1, .9), (4.4, .5), (5.6, 1.6), (7, 2.2)], proud=5); O((-X+.25, Y), (-X+.25, -.2), [(0, 2.2), (1.5, 1.9), (3, 2.6), (4, 3.2)], proud=4); P, M, _ = at((1.3, Y-.15, 0), (-1, 0, 0)); raft(P, M, .1, 2.6, .3, 1.75, -.1); mats(-X-.2, -.15, X+.3, Y+.5, 3.15, 2.0, n=6, poles_=5); top(-X, -Y, X, -.2, H, 'slabs', .6, {'L': [(g-.55, min(3.2, g+.6))]}, lost=.2); rubble_at(-.3, Y+.9, 7, 1.3); corners(H, (-X, -Y, 1, 1), (X, -Y, -1, 1), mat='cutpale'); shade(((-.6, -3.4, H+2.0), (3.1, -3.4, H+2.0), (3.1, -.5, H+1.9), (-.6, -.5, H+1.9)), 'linen', foot=H, n=3); bed(1.6, -1.9, H, PI/2); sheaf(-.1, -Y-.5, 0, 1.8); sack(-2.9, -Y-.45)
    if v == 2:                          # only the back is whole. The broken rooms before it are now a yard
        S = pale(-X, .6, X, Y, H-.1); f = S['F']; arch(f, 4.6, 1.1, 1.5, kind=('red', 0, .65)); eye(f, 1.5, 1.5, .55, .6); eye(S['B'], 2.0, 1.6, .5, .55); eye(S['B'], 5.0, 1.6, .5, .55, 'm'); eye(S['L'], 1.6, 1.6, .5, .55); raise_(S); O((-X, -Y+.25), (X, -Y+.25), [(0, 2.9), (1.2, 2.7), (2.3, 2.5), (3.4, 1.5), (4.6, .7), (7, .5)], [(2.1, 1.05, 0, 1.45, 1.95, '')], proud=6); O((X-.25, -Y), (X-.25, .6), [(0, .5), (2, .9), (3.2, 1.9), (4.3, 2.8)], proud=4); O((-X+.25, .6), (-X+.25, -Y), [(0, 3.1), (1.6, 2.2), (3, 2.4), (4.3, 2.9)], [(2.2, .55, 1.2, 1.7, 1.7, 'dark')], proud=5); slabs(-X+.5, -Y+.5, X-.5, .6, .0, 1.1, .3); top(-X, .6, X, Y, H-.1, 'lime', .5, lost=.3); [hump(x, 2.2, 2.0, 2.4, H-.06, .5) for x in (-2.1, 0, 2.1)]; mats(-X+.1, -Y+.1, -.4, .6, 2.95, 2.9, n=3, poles_=3); [pole((-.5, -Y+.5, 0), (-.5, -Y+.5, 2.95), .1, 'plank')]; P, M, _ = at((-.5, -3.0, 0), (0, 1, 0)); hang(P, .0, 1.5, .5, 2.8, 'mat', 0); bed(-2.4, -1.6, .03); jar(2.7, .1); jar(2.2, .2, 0, .8); table(1.6, -1.8, 1.3, .7); rubble_at(1.9, -Y-.9, 7, 1.2); corners(H-.1, (X, Y, -1, -1), (-X, Y, 1, -1), mat='cutpale')
    if v == 3:                          # the whole front fell. A raft stands in the hole, with a door cut in it
        S = pale(-X, -2.6, X, Y, H); S.pop('F'); eye(S['L'], 3.0, 1.6, .5, .55, 'c'); eye(S['R'], 2.2, 1.6, .5, .55); eye(S['R'], 4.6, 1.6, .5, .55, 'm'); low_door(S['B'], 4.9, .95, 1.95, 'boards'); raise_(S); O((-X, -Y+.45), (-1.9, -Y+.45), [(0, 2.9), (.8, 2.2), (1.6, 1.0)], proud=2); O((2.3, -Y+.45), (X, -Y+.45), [(0, .8), (.6, 1.7), (1.2, 2.7)], proud=2); [O(*q, [(0, 2.5), (1.0, 2.5)], proud=2) for q in (((-X+.25, -2.5), (-X+.25, -Y+.3)), ((X-.25, -Y+.3), (X-.25, -2.5)))]; face('dark', [(-X+.4, -2.55, 0), (X-.4, -2.55, 0), (X-.4, -2.55, H), (-X+.4, -2.55, H)], (1, 1, 1)); P, M, _ = at((-2.5, -Y+.1, 0), (1, 0, 0)); raft(P, M, .2, 2.1, .05, 2.7, .0); raft(P, M, 3.2, 5.0, .05, 2.6, .0); beam(P(-.1, 2.05, .2), P(5.2, 2.05, .2), .14, .16, 'bark'); raft(P, M, 2.1, 3.2, 2.1, 2.75, .0, 4); hang(P, 2.15, 3.15, .1, 2.02, 'red', .05); mats(-X-.1, -Y-.9, X+.1, -2.3, 2.55, 3.25, n=6, poles_=6); [pole((x, -Y-1.5, 0), (x+.05, -Y+.05, 1.9), .09, 'plank') for x in (-2.0, 1.9)]; top(-X, -2.6, X, Y, H, 'slabs', .6, lost=.3); shade(((-X+.3, -.4, H+2.1), (.6, -.4, H+2.1), (.6, 3.2, H+2.0), (-X+.3, 3.2, H+2.0)), 'mat', foot=H, n=3, sag=.1, hem=.15); bed(-2.2, 1.4, H, 0, 'red'); jar(2.6, 2.6, H+.08); rubble_at(3.6, -Y-.9, 5, .8); rubble_at(-3.5, -Y-1.0, 4, .6); corners(H, (-X, Y, 1, -1), (X, Y, -1, -1), mat='cutpale'); seat(.1+3.0, -Y-1.9, 1.3, 0, .2)
AGED = ((.76, .76, .75), (.86, .86, .84)); DRIED = ((.88, .86, .8), (1, .98, .9)); FRESH = ((.8, .82, .7), (.9, .92, .8)); STEM = ((.86, .84, .76), (.98, .95, .88))      # the colors of mats and reeds: old and grey, dry and yellow, new and green
def tube(pts, r, mat='reeds', color=STEM, n=5, ends=True, taper=1):      # a bundle of stiff reeds that follows these points
    pts = [V(p) for p in pts]; R_ = []; side = None; q0 = rnd.uniform(0, 9)
    for i, p in enumerate(pts):
        z = (pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]).normalized(); x = z.cross(V((0, 0, 1))) if side is None else side-z*side.dot(z); x = x if x.length > .05 else z.cross(V((1, 0, 0))); side = x.normalized(); y = z.cross(side); k = r*(1+(taper-1)*i/(len(pts)-1))*(rnd.uniform(.86, 1.14) if mat == 'reeds' else 1); R_.append([p+(side*math.cos(j/n*math.tau)+y*math.sin(j/n*math.tau))*k for j in range(n)])
    c = [mix(color) for _ in range(n)]
    for i in range(len(pts)-1):
        for j in range(n): k = (j+1) % n; w = rnd.uniform(.94, 1.04); face('shag' if mat == 'reeds' else mat, (R_[i][j], R_[i][k], R_[i+1][k], R_[i+1][j]), tuple(min(1, v*w) for v in c[j]), pts[i], pts[i+1]-pts[i], q0+i*.7, j*.3)
    if ends: face(mat, R_[0][::-1], c[0]); face(mat, R_[-1], c[1])
def tie(p, d, r): d = V(d).normalized()*.05; tube((V(p)-d, V(p)+d), r*1.28, 'rope', ((.72, .68, .62), (.9, .88, .84)), 5)
def stalks(p, d, n=6, r=.1, l=.5, seeds=False):       # the loose ends of a bundle
    p, d = V(p), V(d).normalized(); x = d.cross(V((.3, .2, .9))).normalized(); y = d.cross(x)
    for i in range(n): g = (i+rnd.random()*.5)/n*math.tau; e = x*math.cos(g)+y*math.sin(g); w = (y*math.cos(g)-x*math.sin(g))*.03; a = p+e*r*.6; t = a+d*l*rnd.uniform(.6, 1.1)+e*l*.22; c = mix(STEM); face('reeds', (a-w, a+w, t), c); face('reeds', (a+w, a-w, t), c); seeds and tube((t-d*.1, t+d*.18), .05, 'bark', ((.9, .74, .62), (1, .86, .74)), 3, taper=.6)
def fringe(lo, hi, c, out=(0, 0, 1), tip=(.1, .3), splay=.05, back=True, two=True):    # loose reeds that hang from hi to lo and end in uneven points. lo and hi: points from left to right, as people see them from outside
    u0, v0 = rnd.uniform(0, 19), rnd.uniform(0, 2); o = hi[0]
    for i in range(len(lo)-1):
        a, b, x, y = lo[i], lo[i+1], hi[i+1], hi[i]; d = ((a+b)-(x+y)).normalized(); q = V(out(i) if callable(out) else out); k = rnd.uniform(.9, 1.05); t = tuple(v*k for v in c); g = a.lerp(b, rnd.uniform(.35, .65)); E = [p.lerp(r_, rnd.uniform(.3, .7))+d*rnd.uniform(*tip)*.8+q*splay*rnd.random() for p, r_ in (((a, g), (g, b)) if two else ((a, b),))]
        for e in E: e.z = max(e.z, .01)
        for f, w in (((a, b, x), 1), ((a, x, y), 1), *((((a, E[0], g), .95), ((g, E[1], b), .95)) if two else (((a, E[0], b), .95),))): face('shag', f, tuple(v*w for v in t), o, d, u0, v0); back and face('shag', f[::-1], tuple(v*.72 for v in t), o, d, u0, v0)
def mat_pick(mixed): (a, b), k = rnd.choices((AGED, DRIED, FRESH), mixed)[0], rnd.random(); return tuple(p+(q-p)*k for p, q in zip(a, b))
class Hut:
    """a hut of mats on bent bundles of reeds. o: the middle on the ground, a: the way of the front, r: half the width, l: the length, h: the height
    mixed: how many mats are old, dry and new. up: (span, side) where the mat is rolled up. kind: round, or point for two bundles that meet in a point"""
    def __init__(s, o, r, l, h, a=0, kind='round', spans=3, mixed=(3, 4, 1), up=(), rows=5, bare=(), ribs=.075, fine=True): s.o, s.r, s.l, s.h, s.kind, s.spans, s.mixed, s.up, s.rows, s.bare, s.ribs, s.fine = V((*o, 0)), r, l, h, kind, spans, mixed, up, rows, bare, ribs, fine; s.M = Matrix.Rotation(a, 3, 'Z'); s.T = [s.prof(i/80) for i in range(41)]
    def prof(s, t):
        q = min(t, 1-t)
        if s.kind == 'point': R = 1.7*s.r; m = math.acos(1-s.r/R); f = m*q*2; a, z = -s.r+R*(1-math.cos(f)), R*math.sin(f)*s.h/(R*math.sin(m))
        else: a, z = -s.r*math.cos(PI*q), s.h*math.sin(PI*q)**.72
        return (a if t <= .5 else -a), z
    def w(s, a, b, z): return s.o+s.M @ V((a, b, z))
    def p(s, t, b, e=0): (a, z), (c, y), (d, x) = s.prof(t), s.prof(max(0, t-.01)), s.prof(min(1, t+.01)); k = math.hypot(d-c, x-y); return s.w(a-(x-y)/k*e, b, z+(d-c)/k*e)
    def top(s, a): return float(np.interp(-abs(a), [q[0] for q in s.T], [q[1] for q in s.T]))        # the height of the hut at this place across it
    def mat(s, t0, t1, b0, b1, foot=False):         # one row of reeds that hang on the bundles. t0 is the lower edge. It stands away from the hut there, and lies on the row below it
        sg = 1 if t1 > t0 else -1; n = max(2, round((b1-b0)/(.4 if s.fine else .57))); X = [b0+(b1-b0)*(i+(rnd.uniform(-.25, .25) if 0 < i < n else 0))/n for i in range(n+1)]; q = lambda t: min(1, max(0, t)); mid = lambda i: s.p(q(t0), X[i], 1)-s.p(q(t0), X[i], 0)
        lo = [s.p(q(t0+sg*rnd.uniform(-.015, .012)), x, rnd.uniform(.15, .27)) for x in X]; hi = [s.p(q(t1), x, rnd.uniform(.03, .07)) for x in X]
        if sg > 0: lo, hi = lo[::-1], hi[::-1]
        fringe(lo, hi, mat_pick(s.mixed), mid, (.04, .16) if foot else (.1, .3), two=s.fine)
    def skin(s):
        n = s.rows; k = .5/(n-.5); E = [k*i for i in range(n)]
        for i in range(s.spans):
            b0, b1 = -s.l/2+s.l*i/s.spans-.04, -s.l/2+s.l*(i+1)/s.spans+.04
            if i in s.bare: continue
            for side in 'lr':
                up = (i, side) in s.up; way = (lambda t: t) if side == 'l' else (lambda t: 1-t); first = next(j for j in range(n) if E[j] > .3) if up else 0
                if up: t = way(E[first]-.03); tube([s.p(t, b0+(b1-b0)*q, .1) for q in (0, .5, 1)], .15, 'reeds', DRIED, 7); [tie(s.p(t, b0+(b1-b0)*q, .1), s.M @ V((0, 1, 0)), .15) for q in (.2, .8)]
                for j in range(first, n): l = -.14 if i == 0 else -rnd.uniform(0, .3)*((i-1, side) not in s.up and i-1 not in s.bare); m = .14 if i == s.spans-1 else rnd.uniform(0, .3)*((i+1, side) not in s.up and i+1 not in s.bare); s.mat(way(max(0, E[j]-.01)), way(E[j+1]+.04 if j < n-1 else .505), b0+l, b1+m, j == 0)
    def frame(s, lath=(.18, .5, .82), skip=(), ropes=True):  # the bent bundles below the reeds, one more along the top, and the ropes that hold it all
        for i in range(s.spans+1):
            if i in skip: continue
            b = -s.l/2+s.l*i/s.spans; m = 10 if s.fine else 8; seen = s.fine or any(k in (i, i-1) for k, _ in s.up); tube([s.p(t/m, b, -.03) for t in range(m+1)], s.ribs, n=5 if s.fine else 4 if seen else 3); [tie(s.p(t, b, -.03), s.p(t+.02, b, -.03)-s.p(t, b, -.03), s.ribs) for t in (.1, .3, .7, .9) if seen and (s.fine or t in (.1, .9))]
            if ropes and 0 < i < s.spans and not any(k in (i, i-1) for k in [*s.bare, *(k for k, _ in s.up)]): c = [rnd.uniform(-.14, .14) for _ in range(9)]; L = [s.p(t/8, b+c[t], .2) for t in range(9)]; tube(L, .026, 'rope', ((.6, .56, .5), (.8, .76, .7)), 3, False)
        for t in lath:
            if t != .5: tube([s.p(t, -s.l/2+s.l*i/3, -.02) for i in range(4)], .045, n=4)
        m = s.spans*2; L = [s.p(.5, -s.l/2-.25+(s.l+.5)*i/m, .13+rnd.uniform(-.03, .03)) for i in range(m+1)]; d = (L[-1]-L[0]).normalized(); tube(L, .1, n=6 if s.fine else 5); [tie(L[i], d, .1) for i in range(1, m)]; [stalks(p, e, 5, .09, .3) for p, e in ((L[0], -d), (L[-1], d))]
    def end(s, side=-1, door=None, inset=.12, hole=False):         # the mats that close one end. side: -1 front, 1 back. door: middle, width, height, what hangs in it
        b = side*(s.l/2-inset); X = [-s.r]
        cuts = sorted({-s.r, s.r, -s.r*.95, -s.r*.82, s.r*.82, s.r*.95, *((door[0]-door[1]/2, door[0]+door[1]/2) if door else ())}); top = s.top(0); Z = [0, *[top*(k+rnd.uniform(-.08, .08))/3 for k in (1, 2)]]; C = {}
        for p, q in zip(cuts, cuts[1:]): m = max(1, round((q-p)/(.38 if s.fine else .55))); X += [p+(q-p)*i/m for i in range(1, m+1)]
        for k, z in enumerate(Z):       # the lowest row first
            z1 = Z[k+1]+.18 if k < 2 else top+.1; J = [(rnd.uniform(-.05, .05)*(z > 0), side*rnd.uniform(.07, .15)) for _ in X]
            for i, (p, q) in enumerate(zip(X, X[1:])):
                z0 = door[2] if door and abs((p+q)/2-door[0]) < door[1]/2 else 0; h0, h1 = s.top(p)+.05, s.top(q)+.05; lo = max(z, z0+.06 if z0 else 0)
                if max(h0, h1) <= lo+.05 or z1 <= lo+.05: continue
                C[k] = C.get(k) or mat_pick(s.mixed); C[k] = mat_pick(s.mixed) if rnd.random() < .12 else C[k]; e1 = side*.01; a, b_ = [s.w(p, b+J[i][1], min(lo+J[i][0], h0)), s.w(q, b+J[i+1][1], min(lo+J[i+1][0], h1))], [s.w(p, b+e1, min(h0, z1)), s.w(q, b+e1, min(h1, z1))]; a, b_ = (a, b_) if side < 0 else (a[::-1], b_[::-1]); fringe(a, b_, C[k], s.M @ V((0, side, 0)), (.0, .05) if lo < .1 else (.05, .12) if z0 and lo < z0+.15 else (.08, .25), two=s.fine)
        if door:
            x, w_, h, fill = door; y = b+side*.17; [tube((s.w(x+k*(w_/2+.05), y, -.02), s.w(x+k*(w_/2+.05), y, h+.18)), .06) for k in (-1, 1)]; tube((s.w(x-w_/2-.25, y+side*.06, h+.04), s.w(x+w_/2+.25, y+side*.06, h+.04)), .055); [tie(s.w(x+k*(w_/2+.05), y+side*.03, h+.04), (0, 0, 1), .08) for k in (-1, 1)]
            if not hole: f = [s.w(x-w_/2, b-side*.5, 0), s.w(x+w_/2, b-side*.5, 0), s.w(x+w_/2, b-side*.5, h+.1), s.w(x-w_/2, b-side*.5, h+.1)]; face('dark', f if side < 0 else f[::-1], (1, 1, 1)); [face('shag', [s.w(x+k*w_/2, b+side*.12, 0), s.w(x+k*w_/2, b-side*.5, 0), s.w(x+k*w_/2, b-side*.5, h+.1), s.w(x+k*w_/2, b+side*.12, h+.1)][::o], (.5, .5, .45)) for k in (-1, 1) for o in (1, -1)]
            P = lambda a, z, e=0: s.w(a, b+side*(.04+e), z)
            if fill == 'roll': tube((P(x-w_/2-.05, h-.1, .12), P(x+w_/2+.05, h-.1, .12)), .13, 'reeds', DRIED, 7); [tie(P(x+k*w_*.3, h-.1, .12), s.M @ V((1, 0, 0)), .13) for k in (-1, 1)]
            elif fill == 'flap': q = [P(x-w_/2-.1, h, .1), P(x+w_/2+.1, h, .1), P(x+w_/2+.1, h-.15, 1.45), P(x-w_/2-.1, h-.15, 1.45)]; mat_on(q if side > 0 else q[::-1], 'reeds'); [tube((P(x+k*(w_/2), 0, 1.42), P(x+k*(w_/2), h-.1, 1.42)), .035) for k in (-1, 1)]
            elif fill: m, a0, a1 = fill if isinstance(fill, tuple) else (fill, 0, 1); hang((lambda a, z, e=0: P(a, z, e)) if side < 0 else (lambda a, z, e=0: P(2*x-a, z, e)), x-w_/2+w_*a0, x-w_/2+w_*a1, .06, h, m, .0)
def weigh(x0, y0, x1, y1, n): [clod(x0+(x1-x0)*(i+rnd.uniform(.2, .8))/n, y0+(y1-y0)*(i+rnd.uniform(.2, .8))/n, rnd.uniform(.3, .46)) for i in range(n)]       # stones on the lower edge of the mats
def clod(x, y, s=.4, z=0): a = rnd.random(); n = rnd.choice((5, 6)); k = s*.62; loft(rnd.choice(('cutpale', 'cutpale', 'salted')), [ring(x, y, k*.95, z, n, a), ring(x, y, k, z+s*.28, n, a+.3), ring(x, y, k*.5, z+s*.6, n, a+.5)], [s*.05, s*.1, s*.05], t=(.78, 1), ends=True)
def round_hut(r, h, mixed=(3, 4, 1), door=(1.0, 1.35), rows=4, n=12, kind='dome', poles=4, skip=(), a0=-PI/2, fill=None, patch={}): # mats around a circle. skip: (row, part) without a mat. patch: (row, part) with a piece of cloth or hide
    def P(g, k, e=0): q = k*PI/2; c, z = (math.cos(q)**.8 if q < PI/2 else 0, math.sin(q)**.86) if kind == 'dome' else (1-k**2.1*.93, k); return V(((r*c+e)*math.cos(g), (r*c+e)*math.sin(g), h*z+e*(.3 if k < .95 else 1)))
    half = math.asin(min(.95, door[0]/2/r)); k_ = next(k/100 for k in range(100) if P(0, k/100).z >= door[1]); G = sorted({a0+half+(math.tau-2*half)*i/(n-1) for i in range(n)}); E = [0, *[k_*(i+1)/(rows//2) for i in range(rows//2)], *[k_+(1-k_)*(i+1)/(rows-rows//2) for i in range(rows-rows//2)]]

    def reeds(g0, g1, k0, k1, c, foot): N = 3; lo, hi = [[P(g0+(g1-g0)*i/N, min(1, max(0, k+rnd.uniform(-.03, .03)*w)), rnd.uniform(*e)) for i in range(N+1)] for k, e, w in ((k0, (.13, .24), not foot), (k1, (.02, .05), 0))]; fringe(lo, hi, c, lambda i: V((math.cos(g0), math.sin(g0), .2)), (.02, .1) if foot else (.1, .28))
    def sheet(g0, g1, k0, k1, c, e0=.1, e1=.03, mat='reeds'):
        gm = (g0+g1)/2; q = [P(g0, k0, e0+rnd.uniform(0, .04)), P(gm, k0, e0+.02), P(g1, k0, e0+rnd.uniform(0, .04)), P(g1, k1, e1), P(gm, k1, e1+.01), P(g0, k1, e1)]; al = V((-math.sin(gm), math.cos(gm), 0)) if rnd.random() < .7 else q[4]-q[1]; u0 = rnd.uniform(0, 9)
        for f in ((0, 1, 4), (0, 4, 5), (1, 2, 3), (1, 3, 4)): t = tuple(v*rnd.uniform(.93, 1.03) for v in c); w = [q[i] for i in f]; face(mat, w, t, q[0], al, u0); face(mat, w[::-1], tuple(.6*v for v in t), q[0], al, u0)
        for i in range(4): s = lambda x: P(g0+(g1-g0)*x/4, k0, e0+.02); a, b = s(i), s(i+1); d = (P(gm, k0, e0)-P(gm, min(1, k0+.1), e0)).normalized(); e = (a+b)/2+d*rnd.uniform(.04, .15); e.z = max(0, e.z); t = tuple(.9*v for v in c); face(mat, (a, e, b), t, a, al); face(mat, (a, b, e), t, a, al)
    for j in range(rows):
        two = 2 if j < rows-1 else 1; c = None
        for i in range(0, n-1):
            if c is None or i % two == 0: c = mat_pick(mixed)
            if (j, i) in skip: continue
            reeds(G[i]-.02, G[i+1]+.02, max(0, E[j]-.02), min(1, E[j+1]+.05), c, j == 0)
            (j, i) in patch and sheet(G[i]+.05, G[i+1]-.03, E[j]+(E[j+1]-E[j])*.12, E[j]+(E[j+1]-E[j])*.9, tone(.84, 1), .27, .2, patch[j, i])
        if E[j] >= k_-.01: reeds(a0-half-.02, a0+half+.02, E[j]-.01, min(1, E[j+1]+.05), mat_pick(mixed), False)
    for i in range(poles):
        g = a0+half*1.1+i*PI/poles if kind == 'dome' else a0+half*1.1+(math.tau-2.2*half)*i/(poles-1)
        if kind == 'dome': L = [P(g, k/6, -.03) for k in range(7)]+[P(g+PI, k/6, -.03) for k in range(5, -1, -1)]; tube(L, .062); [tie(L[m], L[m+1]-L[m], .062) for m in (1, 3, 9, 11) if m < len(L)-1]
        else: L = [P(g, k/5, -.03) for k in range(6)]; d = (L[-1]-L[-2]).normalized(); L.append(L[-1]+d*.55); tube(L, .06, taper=.7); stalks(L[-1], d, 4, .05, .4); [tie(L[m], L[m+1]-L[m], .062) for m in (1, 3)]
    for k in (.3, .62): z = [P(a0+half+(math.tau-2*half)*i/14, k+rnd.uniform(-.03, .03), .17) for i in range(15)] if k < k_ else [P(a0+math.tau*(i%15)/15, k+.02*math.sin(i%15*2.4), .17) for i in range(16)]; tube(z, .026, 'rope', ((.6, .56, .5), (.8, .76, .7)), 3, False)
    if kind == 'dome': c = V((0, 0, h)); tube((c-V((0, 0, .05)), c+V((0, 0, .2))), .17, n=7, taper=.7); tie(c+V((0, 0, .13)), (0, 0, 1), .14); stalks(c+V((0, 0, .15)), (0, 0, 1), 9, .12, .4)
    y = V((math.cos(a0), math.sin(a0), 0)); x = V((-y.y, y.x, 0)); w = door[0]/2; b = y*(math.sqrt(r*r-w*w)+.14); [tube((b+x*a*(w+.03)-V((0, 0, .02)), b+x*a*(w+.03)+V((0, 0, door[1]+.12))-y*(r*.03)), .055) for a in (-1, 1)]; d = b-y*.45; f = [d-x*w, d+x*w, d+x*w+V((0, 0, door[1]+.1)), d-x*w+V((0, 0, door[1]+.1))]; face('dark', f, (1, 1, 1)); [face('reeds', [b+x*a*w, d+x*a*w, d+x*a*w+V((0, 0, door[1]+.1)), b+x*a*w+V((0, 0, door[1]+.1))][::-a], (.5, .5, .45)) for a in (-1, 1)]
    top_ = b+V((0, 0, door[1]+.03))-y*.02; tube((top_-x*(w+.22)+y*.1, top_+x*(w+.22)+y*.1), .05)
    if fill == 'roll': tube((top_-x*w+y*.15-V((0, 0, .1)), top_+x*w+y*.15-V((0, 0, .1))), .11, 'reeds', DRIED, 7)
    elif fill == 'flap': q = [top_-x*(w+.1)+y*.12, top_+x*(w+.1)+y*.12, top_+x*(w+.1)+y*1.3+V((0, 0, .1)), top_-x*(w+.1)+y*1.3+V((0, 0, .1))]; mat_on(q[::-1], 'reeds'); [tube((V((p.x, p.y, 0)), p), .035) for p in (q[2]-x*.08-y*.05, q[3]+x*.08-y*.05)]
    elif fill: m, u, v = fill; hang(lambda a, z, e=0: b+x*a+y*(.06+e)+V((0, 0, z)), -w+2*w*u, -w+2*w*v, .05, door[1], m, 0)
def spear(x, y, lean_=(0, 0), h=2.5, hook=False, z=0):        # the weapons of the sea: a spear, or a hook that pulls a fighter off a raft
    a = V((x, y, z-.05)); b = a+V((*lean_, h)); d = (b-a).normalized(); tube((a, b), .03, 'bark', ((.8, .78, .74), (1, .98, .94)), 5); beam(b-d*.02, b+d*.34, .09, .03, 'iron', taper=.1)
    if hook: s = V((1, 0, 0)); beam(b-d*.02, b+s*.2-d*.04, .035, .04, 'iron'); beam(b+s*.2-d*.04, b+s*.2-d*.26, .035, .04, 'iron', taper=.3)
def arms_on(x0, x1, y, h=1.35, n=4):    # weapons lean on a low rail
    [tube(((x, y, -.02), (x, y, h+.1)), .045) for x in (x0, x1)]; tube(((x0-.15, y, h), (x1+.15, y, h)), .045)
    for i in range(n): spear(x0+(x1-x0)*(i+.5)/n, y-.38, (rnd.uniform(-.08, .08), .55), rnd.uniform(1.9, 2.5), i % 2 == 0)
def fire(x, y, pot=True, lit=True):     # a ring of stones, and a pot above the ash
    [clod(x+.46*math.cos(i/7*math.tau), y+.46*math.sin(i/7*math.tau), .27) for i in range(7)]; face('black', ring(x, y, .4, .04, 7), (.7, .7, .7)); [beam((x-.28*math.cos(g), y-.28*math.sin(g), .08), (x+.28*math.cos(g), y+.28*math.sin(g), .15), .08, .08, 'bark', t=(.5, .45, .42)) for g in (.3, 1.5, 2.5)]
    if lit: [face('lit', [(x+.16*math.cos(g), y+.16*math.sin(g), .1), (x-.16*math.cos(g), y-.16*math.sin(g), .1), (x, y, rnd.uniform(.4, .55))][::s], (1, .75, .5)) for g in (0, 1.1, 2.2) for s in (1, -1)]
    if pot: [tube(((x+.62*math.cos(g), y+.62*math.sin(g), 0), (x-.04*math.cos(g), y-.04*math.sin(g), 1.5)), .03, n=4) for g in (.4, 2.5, 4.6)]; beam((x, y, 1.42), (x, y, .98), .025, .025, 'rope', ends=False); loft('iron', [ring(x, y, .13, .58, 8), ring(x, y, .24, .74, 8), ring(x, y, .2, .98, 8)], tri=False, bottom=True)
def bundle(x, y, h=1.7, lean_=(0, .3), seeds=True, r=.15): a = V((x, y, 0)); d = V((*lean_, h)); tube([a+d*k for k in (0, .3, .65, 1)], r, n=7, taper=1.15); [tie(a+d*k, d, r*1.02) for k in (.28, .7)]; stalks(a+d*.97, d, 9, r, .5, seeds)
def hung(a, b, h=1.9, n=6):            # bundles of cut reeds hang on a pole, with the seeds down, above a mat
    a, b = V((*a, 0)), V((*b, 0)); u = (b-a).normalized(); up = V((0, 0, 1)); [tube((p-up*.02, p+up*(h+.2)), .055) for p in (a, b)]; tube((a-u*.25+up*h, b+u*.25+up*h), .05); L = (b-a).length
    for i in range(n): p = a+u*L*(i+.6)/(n+.2)+up*(h-.06); l = rnd.uniform(.5, .7); tube((p, p-up*l*.5, p-up*l), .09, n=6, taper=1.25); tie(p-up*.1, up, .09); stalks(p-up*l*.95, -up, 5, .1, .32, True)
def lay(x, y, w, l, ry=0, mat='reeds'): M = Matrix.Rotation(ry, 3, 'Z'); q = [V((x, y, .035))+M @ V((a*w/2, b*l/2, 0)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; mat_on(q, mat)
def seeds_on(x, y, w=1.3, l=1.8, ry=0): lay(x, y, w, l, ry); M = Matrix.Rotation(ry, 3, 'Z'); [loft('bark', [ring(p.x, p.y, .3, .05, 7, rnd.random()), ring(p.x, p.y, .18, .16, 7, rnd.random()), ring(p.x, p.y, .04, .22, 7)], [.05, .03, 0], ((.9, .74, .6), (1, .86, .7))) for k in (-1, 0, 1) for p in [V((x, y, 0))+M @ V((rnd.uniform(-.2, .2), k*l*.28, 0))]]
def log_seat(x, y, l=1.6, ry=0): M = Matrix.Rotation(ry, 3, 'Z'); o = V((x, y, .17)); pole(o-M @ V((l/2, 0, 0)), o+M @ V((l/2, 0, 0)), .18, 'drift', 'drift')
def roll(x, y, l=1.5, ry=0, z=0, r=.14): M = Matrix.Rotation(ry, 3, 'Z'); d = M @ V((l/2, 0, 0)); o = V((x, y, z+r)); tube((o-d, o+d), r, 'reeds', DRIED, 7); [tie(o+d*k, d, r) for k in (-.55, .55)]
def sign_post(x, y, h=4.2, mat='hide'): # a pole that people see from the sea
    tube(((x, y, -.05), (x+.05, y, h*.5), (x, y, h)), .06, 'bark', ((.8, .78, .74), (1, .98, .94))); tube(((x-.35, y, h-.35), (x+.35, y, h-.35)), .035, 'bark', DRIED); hang(lambda a, z, e=0: V((x+a, y-.06+e, z)), -.3, .3, h-1.5, h-.35, mat, 0); stalks((x, y, h-.05), (0, 0, 1), 6, .06, .45, True)
def reeds_round(v):                     # two fighters. One person carries the hut to the raft, so it is small and light
    if v == 0: round_hut(1.75, 1.95, (3, 4, 1), fill=('red', 0, .55)); [clod(1.95*math.cos(g), 1.95*math.sin(g), rnd.uniform(.3, .42)) for g in (-.5, .2, .7, 1.5, 2.2, 2.9, 3.6)]; spear(1.35, -1.75, (-.1, .5), 2.4, True); jar(-1.3, -1.75); fire(.9, -3.7)
    if v == 1: round_hut(1.8, 2.75, (4, 3, 2), (.95, 1.45), 5, 12, 'cone', 8, fill='flap'); [clod(2.0*math.cos(g), 2.0*math.sin(g), rnd.uniform(.28, .4)) for g in (-.3, 1.1, 1.9, 3.3)]; roll(-1.9, -1.5, 1.4, .9); spear(1.5, -1.5, (-.2, .35), 2.5); spear(1.75, -1.25, (-.3, .25), 2.4, True)
    if v == 2:                          # ready to go: the mats of one side are already rolled up, and the bundles stand bare
        round_hut(1.7, 1.85, (2, 3, 3), (1.1, 1.3), 4, 12, 'dome', 5, skip={(j, i) for j in range(3) for i in (0, 1, 2)}, fill=('reeds', .4, 1)); lay(.35, .1, 1.5, 2.2, .2); roll(2.3, -.9, 1.6, 1.2); roll(2.65, -.75, 1.6, 1.25); roll(2.45, -.85, 1.5, 1.2, .25); sack(.7, -.3); jar(-1.5, -1.5, 0, .9); bundle(1.95, .9, 1.5, (-.3, -.05), False)
    if v == 3:                          # the oldest hut of the camp, with pieces of cloth and hide on the holes
        round_hut(1.85, 1.75, (6, 2, 0), (1.05, 1.25), 4, 13, 'dome', 4, fill='roll', patch={(1, 1): 'red', (2, 3): 'linen', (1, 8): 'hide', (0, 4): 'hide'})
        [clod(2.05*math.cos(g), 2.05*math.sin(g), rnd.uniform(.32, .46)) for g in (-.7, -.2, .4, 1.3, 1.8, 2.6, 3.2, 3.9)]; dry_edge = [(2.3, -2.6), (3.0, -1.4), (3.1, 0)]; [tube(((x, y, -.02), (x+.02, y, 1.25)), .05) for x, y in dry_edge]; [tinted_wall(p, q, .05, 1.15, (3, 4, 1)) for p, q in zip(dry_edge, dry_edge[1:])]; log_seat(1.0, -2.8, 1.3, .2); fish_line((-2.6, -1.9), (-1.2, -2.7))
def fish_line(a, b): rack_of(a, b, 1.6, 5)
def reeds_normal(v):                    # five or six people sleep in it
    if v == 0: H = Hut((0, 0), 2.0, 6.0, 2.45, 0, 'round', 3, (3, 4, 1)); H.skin(); H.frame(); H.end(-1, (0, 1.15, 1.75, ('red', 0, .6))); H.end(1); weigh(-2.25, -2.8, -2.25, 2.8, 6); weigh(2.25, -2.8, 2.25, 2.8, 5); spear(-1.3, -3.35, (.1, .3), 2.5, True); spear(-1.65, -3.3, (-.05, .3), 2.3); jar(1.3, -3.4); jar(1.75, -3.3, 0, .8); roll(2.9, 1.0, 1.6, PI/2)
    if v == 1:                          # thick bundles stand before the door, and the top is pointed
        H = Hut((0, 0), 2.1, 6.2, 3.0, 0, 'point', 4, (2, 3, 2)); H.skin(); H.frame((.12, .3, .5, .7, .88)); H.end(-1, (.0, 1.1, 1.8, 'roll')); H.end(1, (.5, .9, 1.6, 'reeds')); [(tube(((x, -3.25, -.02), (x, -3.25, h*.5), (x, -3.25, h)), .15, n=7, taper=.75), [tie((x, -3.25, z), (0, 0, 1), .15) for z in (.5, 1.3, h-.35)], stalks((x, -3.25, h-.05), (0, 0, 1), 8, .12, .5)) for x, h in ((-1.95, 2.5), (-.85, 3.1), (.85, 3.1), (1.95, 2.5))]; fire(-.3, -5.0); log_seat(1.2, -4.7, 1.4, 1.2); weigh(2.3, -2.8, 2.3, 2.8, 4)
    if v == 2:                          # the first part has no mats at the sides, so people sit there in the shade
        H = Hut((0, 0), 2.1, 6.6, 2.35, 0, 'round', 3, (4, 2, 1), {(0, 'l'), (0, 'r')}); H.skin(); H.frame(); I = Hut((0, 1.1), 2.1, 4.4, 2.35, 0, 'round', 1, (3, 4, 1)); I.end(-1, (-.4, 1.05, 1.65, ('linen', .3, 1)), .05); H.end(1); lay(.1, -2.2, 3.4, 1.8); jar(1.4, -1.6); jar(-1.5, -2.9, 0, .9); sack(1.5, -2.5); arms_on(2.7, 4.2, -1.5, 1.3, 3); weigh(-2.35, -.9, -2.35, 3, 4); weigh(2.35, -.9, 2.35, 3, 4)
    if v == 3:                          # the door is in the long side. Ropes with stones hold the mats against the wind
        H = Hut((0, 0), 2.05, 6.4, 2.3, PI/2, 'round', 4, (3, 3, 2), {(1, 'r')}, ribs=.07); H.skin(); H.frame((.5,)); H.end(-1); H.end(1)
        for b in (-2.4, 1.0, 2.5):
            L = [H.p(t/8, b, .2) for t in range(9)]; [beam(p, q, .035, .035, 'rope', ends=False) for p, q in zip(L, L[1:])]; [clod(p.x, p.y+k*.1, .44) for p, k in ((L[0], 1), (L[-1], -1))]
        f = [V((-1.55, -1.9, .0)), V((-.05, -1.9, .0)), V((-.05, -1.45, 1.55)), V((-1.55, -1.45, 1.55))]; face('dark', [p+V((0, .35, 0)) for p in f], (1, 1, 1)); shade(((-1.65, -3.5, 1.9), (.05, -3.5, 1.85), (.05, -1.45, 2.0), (-1.65, -1.45, 2.0)), 'red', '01', 0, 3, .1, .2); lay(-.8, -2.8, 1.5, 1.2); fire(2.0, -3.4, False); log_seat(3.2, -3.2, 1.3, 1.4); sack(.6, -2.4); bundle(3.0, -2.3, 1.6, (-.1, .3)); bundle(2.65, -2.35, 1.5, (0, .3))
def reeds_three(v):                     # the reeds and their seeds dry in the long part. The guards sleep in the short one, before the door
    Hut = functools.partial(globals()['Hut'], fine=False, rows=4)
    if v == 0:
        for x, r, h, m in ((-3.35, 2.0, 2.5, (3, 4, 1)), (0, 2.1, 2.65, (1, 3, 3)), (3.35, 2.0, 2.45, (4, 3, 0))): L = Hut((x, 2.2), r, 3.5, h, PI/2, 'round', 2, m); L.skin(); L.frame((.5,)); x < -3 and L.end(1, (.2, 1.0, 1.6, 'reeds')); x > 3 and L.end(-1, (-.1, 1.0, 1.6, 'roll'))
        S = Hut((0, -2.4), 1.95, 5.6, 2.3, 0, 'round', 3, (3, 3, 1)); S.skin(); S.frame(skip=(3,)); S.end(-1, (0, 1.1, 1.7, ('red', .4, 1))); S.end(1); hung((2.8, -1.6), (5.4, -1.6)); seeds_on(4.1, -2.6, 1.4, 2.4, PI/2); bundle(-2.6, -.2); bundle(-3.0, -.25, 1.6); bundle(-3.4, -.2, 1.75); spear(-1.4, -5.45, (0, .3), 2.4, True); spear(1.5, -5.4, (-.05, .3), 2.5); jar(-2.5, -4.6)
    if v == 1:                          # the long part is high and pointed, and wind goes through it below the mats
        L = Hut((0, 2.0), 2.1, 10.4, 3.1, PI/2, 'point', 6, (2, 3, 3), {(i, 'r') for i in (3, 4, 5)}); L.skin(); L.frame((.3, .5, .7)); L.end(1); L.end(-1, (0, 1.2, 1.7, ''), hole=True); S = Hut((-2.3, -2.3), 1.95, 5.4, 2.3, 0, 'round', 3, (4, 3, 1)); S.skin(); S.frame(skip=(3,)); S.end(-1, (.1, 1.1, 1.7, 'roll')); S.end(1); [bundle(x, 1.6+.3*(i % 2), 1.35, (.1, .25)) for i, x in enumerate((.9, 1.5, 2.2, 2.8, 3.6, 4.3))]; lay(2.4, .6, 4.6, 1.4); seeds_on(2.0, -1.6, 1.4, 2.0, .2); seeds_on(4.0, -1.8, 1.4, 2.0, -.1); arms_on(-.1, .9, -3.6, 1.3, 2); fire(-2.2, -6.2)
    if v == 2:                          # three huts that stood apart, one behind the other, with the guard in the middle of the front
        for x, h, m, k in ((-3.5, 2.35, (4, 3, 0), 'round'), (3.5, 2.5, (1, 2, 4), 'round')): L = Hut((x, 2.2), 2.05, 3.4, h, PI/2, k, 2, m, {(0, 'r')} if x > 0 else {(1, 'r')}); L.skin(); L.frame((.18, .5, .82)); L.end(1 if x < 0 else -1)
        L = Hut((0, 2.2), 2.1, 3.7, 2.95, PI/2, 'point', 2, (3, 3, 1)); L.skin(); L.frame((.5,)); S = Hut((0, -1.9), 2.0, 4.6, 2.6, 0, 'point', 2, (3, 4, 1)); S.skin(); S.frame(skip=(2,)); S.end(-1, (0, 1.15, 1.8, 'flap')); S.end(1); hung((-5.2, -1.3), (-2.9, -1.3), 1.9, 5); lay(-4.0, -1.4, 2.4, 1.0); hung((2.9, -2.0), (5.2, -2.0), 1.9, 5); lay(4.0, -2.0, 2.4, 1.0); [sack(3.9+.55*i, .9+.1*(i % 2)) for i in range(3)]; spear(-1.7, -4.3, (.05, .25), 2.4); sign_post(2.5, -4.0, 4.4)
    if v == 3:                          # the guards have the larger hut, and the reeds dry on its roof too
        L = Hut((0, 2.4), 1.9, 10.2, 2.15, PI/2, 'round', 6, (3, 3, 2), {(5, 'r')}); L.skin(); L.frame((.18, .5, .82)); L.end(-1, (.0, 1.0, 1.55, ('reeds', 0, .6))); L.end(1); S = Hut((1.6, -2.0), 2.15, 5.8, 2.7, 0, 'round', 3, (2, 4, 1)); S.skin(); S.frame((.1, .3, .5, .7, .9), skip=(3,)); S.end(-1, (-.3, 1.15, 1.8, ('red', 0, .55))); S.end(1)
        for i in range(4): p = S.p(.3, -2.0+1.15*i, .22); q = S.p(.48, -2.0+1.15*i, .24); tube((p, p.lerp(q, .5)+V((0, 0, .06)), q), .12, n=6, taper=1.1); stalks(q, q-p, 6, .1, .4, True)
        hung((-4.9, -.9), (-1.6, -.9), 1.95, 5); seeds_on(-3.3, -2.0, 1.4, 2.8, PI/2); seeds_on(-3.2, -3.7, 1.3, 2.2, PI/2); roll(4.3, -1.8, 1.7, PI/2); roll(4.65, -1.9, 1.7, PI/2); jar(3.3, -5.2); spear(3.3, -4.7, (-.25, .2), 2.5, True); weigh(3.95, -4.4, 3.95, .3, 4)
def reeds_shade(v):                     # the company eats and mends its weapons here in the hot hours
    if v == 0: H = Hut((0, 0), 2.25, 6.0, 2.7, PI/2, 'round', 3, (3, 4, 1), {(i, 'l') for i in range(3)}); H.skin(); H.frame((.18, .5)); log_seat(-1.3, -.6, 1.9); log_seat(1.2, .7, 1.9); fire(.2, -3.6); arms_on(-2.5, -.9, .35, 1.2, 4); jar(2.4, -.4); jar(2.1, -.9, 0, .8); lay(1.3, -.5, 1.5, 1.2)
    if v == 1:                          # a flat roof on straight bundles, with one wall of mats against the sun
        X, Y = 3.0, 2.25; Z = lambda y: 2.35+(Y-y)*.13
        for x in (-X, -1, 1, X):
            for y, k in ((-Y, 1.3), (Y, 1)): tube(((x, y, -.02), (x, y, Z(y))), .085, n=6, taper=.9); [tie((x, y, z), (0, 0, 1), .085) for z in (.5, Z(y)-.25)]; 
            tube(((x, -Y-.6, Z(-Y-.6)+.07), (x, 0, Z(0)+.1), (x, Y+.35, Z(Y+.35)+.07)), .075)
        for y in (-Y-.2, 0, Y): tube([(x, y, Z(y)+.18) for x in (-X-.3, 0, X+.3)], .05)
        for i in range(5):
            for j in range(3): x0 = -X-.3+(2*X+.6)*i/5; y0 = -Y-.7+(2*Y+1.15)*j/3; w, l = (2*X+.6)/5, (2*Y+1.15)/3; e = .24+.03*(i % 2)+.02*j; q = [(x, y, Z(y)+e+rnd.uniform(0, .05)) for x, y in ((x0-.05, y0-.08), (x0+w+.05, y0-.08), (x0+w+.05, y0+l+.35), (x0-.05, y0+l+.35))]; tinted(q, (3, 4, 1))
        [tinted_wall((-X+1.5*i+1.56, Y+.1), (-X+1.5*i, Y+.1), .05, 2.3, (3, 4, 1)) for i in range(4)]; log_seat(-1.6, .9, 2.0); log_seat(1.0, -.3, 1.8, .2); table_of(-1.2, -.5); arms_on(1.0, 2.6, 1.5, 1.3, 4); fire(2.0, -3.2, True); jar(-2.6, 1.6); jar(-2.2, 1.75, 0, .8)
    if v == 2:                          # the sun stands low on one side, so the mats of the other side are on the roof
        H = Hut((0, 0), 2.3, 6.2, 3.05, PI/2, 'point', 4, (2, 3, 3), {(i, 'l') for i in (1, 2, 3)}, ribs=.09); H.skin(); H.frame((.3, .5, .7)); H.end(1); lay(.6, 0, 3.6, 2.6); log_seat(.5, 1.0, 2.6); fire(2.2, -3.8); fish_line((-3.0, -3.1), (-1.2, -3.3)); sack(-1.0, .8); sack(-1.5, .9); arms_on(3.8, 5.0, -.4, 1.25, 3); sign_post(-3.5, -2.4, 4.0, 'red')
    if v == 3:                          # the mats came off for a raft, and a cloth took their place
        H = Hut((0, 0), 2.25, 6.0, 2.6, PI/2, 'round', 3, (5, 3, 0), {(0, 'r'), (1, 'r')}, bare=(2,)); H.skin(); H.frame((.18, .5, .82)); shade(((-3.15, -3.4, 2.0), (-.9, -3.4, 2.0), (-.9, .1, 2.86), (-3.15, .1, 2.86)), 'red', '01', 0, 4, .16, .25); table_of(1.2, -.2); log_seat(1.2, .6, 1.8); log_seat(1.2, -1.1, 1.8); fire(1.0, -3.9); arms_on(-2.6, -1.2, 1.1, 1.3, 3); roll(3.6, -1.2, 1.7, 1.2); roll(3.9, -1.0, 1.7, 1.3); jar(2.5, .9)
def table_of(x, y, l=1.5): [pole((x+a*l*.32, y-.35, .14), (x+a*l*.32, y+.35, .14), .14, 'drift', 'drift') for a in (-1, 1)]; [beam((x-l/2, y+k*.24, .34), (x+l/2, y+k*.24, .34), .22, .07, 'plank') for k in (-1, 0, 1)]; jar(x-.3, y, .38, .45)     # boards of a raft on two logs
def tinted(q, mixed):                   # reeds on a flat roof, between four points. The first two are the lower edge
    a, b, c, d = map(V, q); n = 4; up = V((0, 0, 1)); fringe([a.lerp(b, i/n)+up*rnd.uniform(.02, .11) for i in range(n+1)], [d.lerp(c, i/n)+up*rnd.uniform(-.06, -.02) for i in range(n+1)], mat_pick(mixed), -up, (.12, .34), .1)
def tinted_wall(a, b, z0, z1, mixed):   # reeds that hang on a rail, in two rows
    a, b = V((*a, 0)), V((*b, 0)); up = V((0, 0, 1)); o = (b-a).cross(up).normalized(); n = max(3, round((b-a).length/.33)); m = z0+(z1-z0)*rnd.uniform(.42, .55)
    for lo, hi, e in ((z0, m+.15, .0), (m, z1, .05)): fringe([a.lerp(b, i/n)+up*(lo+rnd.uniform(-.05, .05)*(lo > z0))+o*(e+rnd.uniform(.03, .09)) for i in range(n+1)], [a.lerp(b, i/n)+up*hi+o*e for i in range(n+1)], mat_pick(mixed), o, (.0, .05) if lo == z0 else (.08, .25))
def log_raft(x0, y0, x1, y1, n=10, run='y', two=True):  # logs of pale wood in two layers, tied with rope. The upper side is .62 m high
    w = (x1-x0)/n; q = .26
    for i in range(n): x = x0+w*(i+.5); pole((x, y0+rnd.uniform(-.35, .2), q), (x, y1+rnd.uniform(-.2, .35), q), w*.53*rnd.uniform(.92, 1.05), 'drift', 'drift')
    for k in (.09, .36, .64, .91): y = y0+(y1-y0)*k; pole((x0-.2, y, q+w*.5+.07), (x1+.2, y, q+w*.5+.07), .09, 'bark'); [beam((x0+w*(i+.5)-.1, y-.1, q+w*.5+.12), (x0+w*(i+.5)+.1, y+.1, q+w*.5+.14), .05, .12, 'rope', ends=False) for i in range(0, n, 2)]
def deck_of(x0, y0, x1, y1, z=.66, n=None): n = n or round((x1-x0)/.42); w = (x1-x0)/n; [beam((x0+w*(i+.5), y0+rnd.uniform(-.12, .1), z), (x0+w*(i+.5), y1+rnd.uniform(-.1, .12), z), w-.03, .07, 'plank') for i in range(n)]
class Lifted:                           # everything that is made inside stands this much higher
    def __init__(s, z): s.z = z
    def __enter__(s): s.n = len(PARTS[NOW[0]])
    def __exit__(s, *_): K = PARTS[NOW[0]]; K[s.n:] = [([(p[0], p[1], p[2]+s.z) for p in P], *r) for P, *r in K[s.n:]]
def oar(a, b): a, b = V(a), V(b); pole(a, b, .05, 'bark'); d = (b-a).normalized(); beam(b-d*.1, b+d*.8, .26, .05, 'plank')
def coil(x, y, z=0, r=.26): [tube([V((x+(r-.02*j)*math.cos(i/8*math.tau), y+(r-.02*j)*math.sin(i/8*math.tau), z+.05+.07*j)) for i in range(9)], .04, 'rope', ((.8, .78, .74), (1, 1, .96)), 4, False) for j in range(3)]
def reeds_raft(v):                      # the company moves soon, or trusts nobody on the shore
    if v == 0:
        log_raft(-2.5, -4, 2.5, 4); deck_of(-1.9, -3.5, 1.9, 2.9)
        with Lifted(.69): H = Hut((0, .6), 1.75, 4.5, 2.1, 0, 'round', 2, (3, 4, 1)); H.skin(); H.frame(); H.end(-1, (0, 1.05, 1.55, ('red', 0, .55))); H.end(1); jar(1.3, -2.3); coil(-1.3, -2.4); sack(1.4, -2.9); spear(-1.0, -1.95, (.0, .3), 2.2, True)
        oar((1.9, 3.0, 1.5), (2.6, 5.1, .25)); [tube(((x, 3.1, .5), (x, 3.1, 1.6)), .06) for x in (1.75, 2.05)]
    if v == 1:                          # two rafts side by side, and the hut stands across both of them
        log_raft(-3.1, -3.6, -.1, 3.9, 6); log_raft(.1, -4.1, 3.1, 3.4, 6); deck_of(-2.9, -1.3, 2.9, 2.9)
        with Lifted(.69): H = Hut((0, .9), 1.8, 4.9, 2.5, PI/2, 'point', 3, (2, 3, 2), {(2, 'r')}); H.skin(); H.frame((.3, .5, .7)); H.end(1); H.end(-1, (0, 1.0, 1.55, 'reeds')); lay(-.3, -.9, 3.4, .9); lay(1.5, .6, 1.3, 1.6); jar(-2.4, -1.2); jar(-2.6, -.8, 0, .8)
        with Lifted(.5): arms_on(.6, 2.2, -2.4, 1.2, 3); coil(-1.6, -2.3, .1); roll(-2.3, -2.6, 1.3, .2, .05)
        oar((-2.9, 2.6, 1.4), (-3.7, 4.8, .25))
    if v == 2:                          # a round hut goes on the raft as it is
        log_raft(-2.4, -4.2, 2.4, 3.8, 9); deck_of(-2.0, -1.4, 2.0, 2.6)
        with Lifted(.69): round_hut(1.75, 1.95, (2, 4, 2), fill='roll'); 
        with Lifted(.5): fish_line((-1.9, -3.2), (.3, -3.4)); sack(1.5, -2.5); sack(1.0, -2.8); jar(1.7, -3.2); coil(-1.6, 3.0, .1); [tube(((x, y, -.1), (x, y, 1.0)), .06) for x, y in ((-2.15, -3.9), (2.15, 3.4))]
        sign_post(1.95, 2.9, 4.6, 'red'); oar((-.9, 3.3, 1.5), (-1.3, 5.4, .25))
    if v == 3:                          # the whole hut is a low roof, and mats against arrows stand at the edge
        log_raft(-2.6, -4, 2.6, 4, 10); deck_of(-2.0, -3.3, 2.0, 3.3)
        with Lifted(.69):
            H = Hut((.3, .9), 1.7, 4.3, 1.75, 0, 'round', 2, (5, 3, 0)); H.skin(); H.frame((.1, .3, .5, .7, .9)); H.end(-1, (.1, 1.1, 1.3, 'flap')); H.end(1)
            for a, b in (((-2.1, -3.2), (-2.1, -1.2)), ((-2.1, -1.1), (-2.1, .9)), ((2.2, -3.4), (2.2, -1.6))): [tube(((*p, -.3), (*p, 1.35)), .055) for p in (a, b)]; [tinted_wall(*q, .05, 1.2, (3, 3, 1)) for q in [(a, b) if a[0] > 0 else (b, a)]]; tube(((*a, 1.2), (*b, 1.2)), .045)
            coil(-1.2, -2.7); jar(1.6, -2.9); jar(1.75, -2.4, 0, .8); spear(1.9, -1.4, (-.2, .3), 2.3, True); roll(-1.6, 2.2, 1.4, PI/2)
        oar((1.9, 3.1, 1.6), (2.9, 5.0, .25))
# ---------- Small towns on thin soil. Stone that lies around, and a roof of stone slabs. There is almost no wood
def piled(colors=('#b0a48f', '#9f9480', '#bfb29a', '#918774', '#b39f83', '#c8bba3', '#a8957a'), course=.25, rows=10, name='piled', wide=(.3, .42, .55, .7, .9), gap=None, moss=2.0):   # flat stones of different size on each other, without mortar. Lichen grows on some of them
    im, h = np.zeros((round(rows*course*DEN), W, 3)), round(rows*course*DEN); colors = [hexc(c) for c in colors]; ROWS[name] = course, rows, []; lines = [0, *[round((r+rnd.uniform(-.16, .16))*course*DEN) for r in range(1, rows)], h]
    def stone(x0, x1, y0, y1):          # one stone with cut corners, a dark gap around it and a light upper edge
        w, k = x1-x0, y1-y0; yy, xx = np.mgrid[0:k, 0:w]; c = rnd.choice(colors)*rnd.uniform(.9, 1.07); q = np.ones((k, w, 1))*c; s = (xx/w-rnd.uniform(.2, .8))+(yy/k-.5)*rnd.uniform(-.7, .7) > 0; q[s] *= rnd.uniform(.9, 1.1); d = np.minimum.reduce([xx, w-1-xx, yy, k-1-yy]); e = rnd.uniform(.12, .5)*k
        for a, b in ((xx, yy), (w-1-xx, yy), (xx, k-1-yy), (w-1-xx, k-1-yy)): d = np.minimum(d, (a+b-e*rnd.uniform(.2, 1))*.7)
        q[(yy > k-5) & (d >= 2)] *= 1.13; q[(yy < 5) & (d >= 2)] *= .86; q[d < 2] *= .62; q[d < .9] *= .62
        if gap is not None: q[d < 1.6] = hexc(gap)*rnd.uniform(.94, 1.04)
        im[y0:y1, np.arange(x0, x1) % W] = q
    for r in range(rows):
        x = 0; off = rnd.randrange(40)
        while x < W:
            w = round(rnd.choice(wide)*DEN); w = W-x if W-x-w < 30 else w; y0, y1 = lines[r], lines[r+1]
            if w > 90 and rnd.random() < .3: m = (y0+y1)//2+rnd.randint(-2, 2); stone(x+off, x+off+w, y0, m); stone(x+off, x+off+w, m, y1)
            else: stone(x+off, x+off+w, y0, y1); ROWS[name][2].append(((x+off)/DEN, (x+off+w)/DEN, r))
            x += w
    return lichen(im*(1+.035*noise(h, W, 1, 2)+.03*noise(h, W, 6, 10))[..., None], moss), True
def lichen(im, far=1.6):                # flat spots of grey-green and yellow on old stone
    h = len(im)
    for c, s in (('#a7a886', 0), ('#b59c58', .25), ('#c9c6b2', .1)): m = (noise(h, W, 5, 6)+.5*noise(h, W, 1.5, 1.5) > far+s+.35)[..., None]; im = np.where(m, im*.35+hexc(c)*.65, im)
    return im
def layers(c='#a3a097', high=3.0):      # bare rock in thin and thick layers, with cracks from one to the next
    h = round(high*DEN); im = np.ones((h, W, 3))*hexc(c)*(1+.05*noise(h, W, 1.2, 7)+.05*noise(h, W, 9, 30)+.03*noise(h, W, 1, 1))[..., None]; bend = (noise(h, W, 30, 60)*5).astype(int); y = 0; yy, xx = np.mgrid[0:h, 0:W]
    while y < h-12:
        k = min(rnd.randint(24, 90), h-y); m = (yy+bend) % h; q = rnd.uniform(.86, 1.1); im[(m >= y) & (m < y+k)] *= q; im[(m >= y) & (m < y+2)] *= .74; im[(m >= y+k-3) & (m < y+k)] *= 1.1
        for _ in range(rnd.randint(5, 13)): x = rnd.randrange(W); t = rnd.uniform(-.4, .4); im[(m >= y) & (m < y+k) & (np.abs(xx-x-t*(m-y)) < 1.2)] *= .66
        y += k
    return lichen(im, 1.75), True
def flag(c='#989b9c', high=2.4, moss=1.5): h = round(high*DEN); im = np.ones((h, W, 3))*hexc(c)*(1+.05*noise(h, W, 1.2, 9)+.05*noise(h, W, 10, 22)+.025*noise(h, W, 1, 1))[..., None]; im[noise(h, W, 1, 14) > 2.1] *= .84; return lichen(im, moss), True      # a split slab
MAKE['piled'] = piled; MAKE['flag'] = flag; MAKE['boulder'] = lambda: rock('#b7ab97'); MAKE['crag'] = layers
STONY = dict(lump=.06, cells=1.15, deep=.42, edge=.045, proud=16); SO = dict(mat='plank', frame='boulder'); SD = dict(mat='plank', frame='boulder', step='flag', n=4)
def flag_tone(): k = rnd.random(); c = tone(.7, 1, .012); return tuple(a*b for a, b in zip(c, (1, .96, .85) if k < .1 else (.93, .96, .87) if k < .25 else (.97, .97, 1) if k < .4 else (1, 1, 1)))
def stone_walls(x0, y0, x1, y1, h, z=0, **k): return body(x0, y0, x1, y1, h, 'piled', z=z, **{**STONY, **k})
def foot_stones(w, hi=(.3, .5)):        # larger stones at the foot of a wall
    k = -.05
    while k < w.w:
        q = min(rnd.uniform(.55, 1.05), w.w+.05-k)
        if q > .2 and not any(z < .2 and x-.15 < k+q and k < x+a+.15 for x, z, a, b, _ in w.holes) and rnd.random() < .8: box('boulder', w.P(k+q/2, 0, .05), (q-.03, .36, rnd.uniform(*hi)), w.M, tone(.8, .98), ('bottom', 'back'))
        k += q
def stone_up(S, skip=''): [(S[k].build(), S[k].o.z < .1 and foot_stones(S[k])) for k in S if k not in skip]
def quoins(h, *pts, z=0): corners(h, *pts, mat='boulder', z=z)
def flags(a, b, c, d, th=.1, size=(1.05, .62), row=.66, under=True, mat='flag', tint=flag_tone):     # one side of a roof of stone slabs. a, b: the lower edge, c, d: the upper edge. Large slabs lie at the lower edge, and each row lies on the one below
    a, b, c, d = map(V, (a, b, c, d)); n = (b-a).cross(((c+d)-(a+b))).normalized(); L = ((a+b)/2-(c+d)/2).length; down = ((a+b)/2-(c+d)/2).normalized(); ny = max(2, round(L/row)); at_ = lambda s, k: a.lerp(b, s).lerp(d.lerp(c, s), k); u = (b-a).normalized()
    under and face(mat, (b, a, d, c) if (c-d).length > .05 else (b, a, d), (.5, .47, .43))
    for p, q, e_ in ((a, d, 1), (b, c, 0)): w = n*th*1.3; f = [p, p+w, q+w, q]; (q-p).length > .1 and under and face(mat, f[::-1] if e_ else f, (.62, .6, .56))
    for j in range(ny):
        k0, k1 = (j+rnd.uniform(-.04, .04)*(j > 0))/ny, min(1, (j+1.3)/ny); wide = (at_(1, k0)-at_(0, k0)).length; cell = size[0]+(size[1]-size[0])*j/max(1, ny-1); nx = max(1, round(wide/cell)); X = [(i+(rnd.uniform(-.33, .33) if 0 < i < nx else 0))/nx for i in range(nx+1)]
        for s, t in zip(X, X[1:]):
            dd = rnd.uniform(-.1, .1); up = th*1.55+rnd.uniform(-.02, .07); w = (t-s)*wide; p, q = at_(s, k0)+down*(dd+rnd.uniform(-.05, .05))+n*up, at_(t, k0)+down*(dd+rnd.uniform(-.05, .05))+n*(up+rnd.uniform(-.02, .03)); m = p.lerp(q, rnd.uniform(.3, .7))+down*rnd.uniform(.03, .13); g = -.02/max(wide, .1); r_, s_ = at_(t-g, k1)+n*th*.7, at_(s+g, k1)+n*th*.7; c_ = tint(); z = n*th*1.15; kw = dict(along=u if rnd.random() < .6 else down, u0=rnd.uniform(0, 19), v0=rnd.uniform(0, 2), o=p)
            P = [p, m, q, r_, s_] if (r_-s_).length > .05 else [p, m, q, r_]
            if w > .5: face(mat, P, c_, **kw)
            else: face(mat, [p, q, *P[3:]], c_, **kw)
            e = tuple(.8*v for v in c_); edge_ = ((p, m), (m, q)) if w > .5 else ((p, q),)
            for f, g_ in edge_: face(mat, (f-z, g_-z, g_, f), e, **kw)
            face(mat, (s_, s_-z*.6, p-z, p), e, **kw); face(mat, (q, q-z, r_-z*.6, r_), e, **kw)
def crown(a, b, w=.56, h=.16, long=.8, mat='boulder', tint=flag_tone): # flat stones on the ridge
    a, b = V(a), V(b); L = (b-a).length; u = (b-a)/L; k = 0
    while k < L-.01: l = min(long*rnd.uniform(.65, 1.3), L-k); l = L-k if L-k-l < .4 else l; M = Matrix((u, V((-u.y, u.x, 0)), (0, 0, 1))).transposed() @ Matrix.Rotation(rnd.uniform(-.1, .1), 3, 'X') @ Matrix.Rotation(rnd.uniform(-.05, .05), 3, 'Y'); box(mat, a+u*(k+l/2)+V((0, 0, rnd.uniform(-.02, .03))), (l-.02, w*rnd.uniform(.85, 1.15), h*rnd.uniform(.8, 1.3)), M, tint(), ('bottom',)); k += l
def slab_roof(x0, y0, x1, y1, h, rise, ry=0, over=.2, eave=.34, crest='', walls='ab', cap=True, **k):
    """a roof with a ridge, and the triangles of wall below it. ry: 1 when the ridge goes from front to back. a: the left or front end, b: the other end
    crest: the ends where the wall goes up in steps above the slabs. walls: the ends that are not inside another part"""
    w, d = (y1-y0, x1-x0) if ry else (x1-x0, y1-y0); M = Matrix.Rotation(PI/2*ry, 3, 'Z'); c = V(((x0+x1)/2, (y0+y1)/2, h)); P = lambda x, y, z: c+M @ V((x, y, z)); m = rise/(d/2); e = {q: -.3 if q in crest else over if q in walls else 0 for q in 'ab'}; a, b = -w/2-e['a'], w/2+e['b']; run = d/2+eave
    for s in (-1, 1): q = [P(x, s*y, z) for x, y, z in ((a, run, rise-run*m), (b, run, rise-run*m), (b, 0, rise), (a, 0, rise))]; flags(*(q if s < 0 else [q[1], q[0], q[3], q[2]]), **k)
    cap and crown(P(a, 0, rise-.02), P(b, 0, rise-.02), h=.3)
    for q, s in (('a', -1), ('b', 1)):
        if q in walls: gable_wall(P(s*w/2, -s*d/2, 0), M @ V((0, s, 0)), d, rise, 'piled')
        if q in crest:
            n = max(3, round(d/2/.5)); g = (d/2+.1)/n
            for t in (-1, 1):
                for i in range(n): y = d/2+.1-g*(i+.5); z = rise-y*m; box('piled', P(s*(w/2-.2), t*y, z-.35-g*m/2), (.44, g+.01, .35+g*m+.34), M, tone(.88, 1), ('bottom',)); box('flag', P(s*(w/2-.2), t*(y+.02), z+g*m/2+.33), (.54, g+.1, .09), M, flag_tone())
def tent_roof(x0, y0, x1, y1, h, rise, over=.34, **k):  # four sides that meet in one point
    cx, cy = (x0+x1)/2, (y0+y1)/2; w, d = (x1-x0)/2, (y1-y0)/2; z = h-over*rise/w; C = [(cx-w-over, cy-d-over), (cx+w+over, cy-d-over), (cx+w+over, cy+d+over), (cx-w-over, cy+d+over)]; t = V((cx, cy, h+rise))
    for p, q in zip(C, C[1:]+C[:1]): u = (V((*q, z))-V((*p, z))).normalized()*.02; flags((*p, z), (*q, z), t+u, t-u, **k)
    for p in C:                         # flat stones on the edges between the sides
        p = V((*p, z)); e = (t-p); L = e.length; n_ = round(L/.6)
        for i in range(n_): beam(p+e*(i+.05)/n_+V((0, 0, .17)), p+e*(i+1.02)/n_+V((0, 0, .15)), .34, .1, 'flag', t=flag_tone())
    box('boulder', (cx, cy, h+rise-.05), (.62, .62, .2), Matrix.Rotation(.4, 3, 'Z'), tone(.85, 1)); loft('boulder', [ring(cx, cy, .2, h+rise+.14, 6), ring(cx, cy, .22, h+rise+.3, 6), ring(cx, cy, .1, h+rise+.48, 6)], [.02]*3)
def lean_slab(S, x, w, d, hi, lo, door=None, win=None):      # a low room that leans on the wall S
    P = S.P; O = Side(P(x-w/2, 0, d), S.u, w, lo, 'piled', **{**STONY, 'proud': 4}); door is not None and O.door(door, .9, 1.7, **SD); win is not None and O.window(win, .9, .42, .45, **SO); O.build(); foot_stones(O); L, R_ = x-w/2, x+w/2
    face('piled', [P(R_, 0, d), P(R_, 0, 0), P(R_, hi, 0), P(R_, lo, d)], tone(.92, 1, .01), P(R_, 0, d), -S.n, 2); face('piled', [P(L, 0, 0), P(L, 0, d), P(L, lo, d), P(L, hi, 0)], tone(.92, 1, .01), P(L, 0, 0), S.n, 5); m = (hi-lo)/d; flags(P(L-.2, lo-.3*m, d+.3), P(R_+.2, lo-.3*m, d+.3), P(R_+.2, hi, 0), P(L-.2, hi, 0))
def stack(x, y, z0, z1, w=.8, d=None, lid=True):     # a chimney of the same stones, with a slab on four stones so that the snow stays out
    d = d or w; loft('piled', [rect(x, y, w, d, z0), rect(x, y, w*.92, d*.92, z1)], tri=False, t=(.9, 1), top=False); box('flag', (x, y, z1-.01), (w*1.18, d*1.18, .1), None, flag_tone()); box('dark', (x, y, z1+.09), (w*.5, d*.5, .012), t=(1, 1, 1))
    if lid: [box('boulder', (x+a*w*.36, y+b*d*.36, z1+.09), (.17, .17, .24), None, tone(.8, 1), ('bottom', 'top')) for a in (-1, 1) for b in (-1, 1)]; box('flag', (x, y, z1+.32), (w*1.12, d*1.12, .1), Matrix.Rotation(rnd.uniform(-.08, .08), 3, 'Y'), flag_tone())
def stone_wall(*pts, h=.95, w=.46, cap=True):      # the wall of a yard, from the stones that lay there
    for p, q in zip(pts, pts[1:]):
        n = max(1, round(h/.4)); z = h/n; [stone_beam('boulder', (*p, z*(i+.5)), (*q, z*(i+.5)), w-.06*i, z+.02, long=.8, j=.045, t=(.76, 1), core=False) for i in range(n)]
        if cap: crown((*p, h-.02), (*q, h-.02), w*.95, .12, .7)
def loose(x, y, s=.4, z=0): a = rnd.random(); n = rnd.choice((5, 6)); k = s*.62; loft('boulder', [ring(x, y, k*.9, z, n, a), ring(x, y, k, z+s*.28, n, a+.3), ring(x, y, k*.55, z+s*.62, n, a+.5)], [s*.06, s*.12, s*.06], t=(.76, 1), ends=True)
def spare(x, y, n=5, ry=0, s=.9):       # slabs for the next repair of the roof
    for i in range(n): box('flag', (x+rnd.uniform(-.06, .06), y+rnd.uniform(-.06, .06), .1*i), (s*rnd.uniform(.85, 1.1), s*.7*rnd.uniform(.85, 1.1), .09), Matrix.Rotation(ry+rnd.uniform(-.2, .2), 3, 'Z'), flag_tone())
def leaning(P, x, n=3, e=.1, h=.95):    # slabs that lean on a wall
    for i in range(n): a, w = x+.16*i, rnd.uniform(.6, .85); q = [P(a-w/2, 0, e+.34+.1*i), P(a+w/2, 0, e+.34+.1*i), P(a+w/2, h*rnd.uniform(.85, 1.05), e+.1*i), P(a-w/2, h*rnd.uniform(.85, 1.05), e+.1*i)]; c = flag_tone(); n_ = (q[1]-q[0]).cross(q[3]-q[0]).normalized()*.08; face('flag', q, c, q[0]); [face('flag', (q[k]-n_, q[(k+1) % 4]-n_, q[(k+1) % 4], q[k]), tuple(.75*v for v in c), q[0]) for k in range(4)]
def cut_blocks(x, y, ry=0): M = Matrix.Rotation(ry, 3, 'Z'); [box('boulder', V((x, y, 0))+M @ V(p), s, M, tone(.92, 1)) for p, s in (((0, 0, 0), (1.1, .6, .5)), ((.1, .72, 0), (1.0, .6, .5)), ((.05, .3, .5), (.95, .6, .45)))]
def wheel(p, a, r=.62, t=.22):          # a mill stone. p: the middle, a: the way that it looks
    p, a = V(p), V(a).normalized(); x = a.cross(V((0, 0, 1))).normalized(); y = x.cross(a); R_ = lambda k, e: [p+a*e+(x*math.cos(i/12*math.tau)+y*math.sin(i/12*math.tau))*k for i in range(12)]; A, B = R_(r, t/2), R_(r, -t/2); f = lambda q, n, c, m='boulder': face(m, q if (q[1]-q[0]).cross(q[2]-q[0]).dot(n) > 0 else q[::-1], c); f(A, a, tone(.9, 1)); f(B, -a, tone(.8, .9)); [f([A[i], A[(i+1) % 12], B[(i+1) % 12], B[i]], A[i]+A[(i+1) % 12]-A[6+i-12]-A[7+i-12], tone(.8, 1)) for i in range(12)]; [f(R_(r*.2, s*(t/2+.01)), a*s, (1, 1, 1), 'dark') for s in (-1, 1)]
def stair(P, M, x0, z, s=1, d=1.1, tread=.28):       # a stair of stone along a wall, with slabs as steps. Returns the place of the door
    n = round(z/.22); o = P(x0, 0, d); u = P(1, 0, 0)-P(0, 0, 0); e_ = P(0, 0, 1)-P(0, 0, 0); X = [x0+s*tread*i for i in range(n)]+[x0+s*(tread*(n-1)+1.3)]
    for i in range(n):
        a, b = X[i], X[i+1]; h = z*(i+1)/n-.08; q = [P(a, 0, d), P(b, 0, d), P(b, h, d), P(a, h, d)]; face('piled', q if s > 0 else q[::-1], (.95, .95, .95), o, u); f = [P(a, 0, 0), P(a, 0, d), P(a, h, d), P(a, h, 0)]; face('piled', f if s > 0 else f[::-1], (.8, .8, .8), o, e_)
        box('flag', P((a+b)/2, h, d/2+.02), (abs(b-a)+.05, d+.06, .09), M, flag_tone(), ('bottom', 'back'))
    q = [P(X[-1], 0, d), P(X[-1], 0, 0), P(X[-1], z-.08, 0), P(X[-1], z-.08, d)]; face('piled', q if s > 0 else q[::-1], (.9, .9, .9), o, e_); return x0+s*(tread*(n-1)+.64)
def store_door(S, x, w=1.6, h=2.0):     # two leaves of old boards below one long stone
    S.holes.append((x-w/2, 0, w, h, 'dark')); P = S.P; [boards(P, S.M, x+a*w/4, .04, w/2-.03, h-.06, -.1, 'plank', 3, strips=(.16, .5, .84)) for a in (-1, 1)]; bar(P, x-w/2-.35, x+w/2+.35, h+.16, h=.32, d=.3, mat='boulder'); [beam(P(x+a*(w/2+.1), 0, .03), P(x+a*(w/2+.1), h, .03), .22, .2, 'boulder') for a in (-1, 1)]; box('flag', P(x, 0, .35), (w+.5, .7, .1), S.M, flag_tone())
def stone_seat(x, y, l=1.5, ry=0): seat(x, y, l, 0, ry, 'boulder')
def carrier(P, x, e=.2):                # a frame that a person carries on the back, with its load
    for a in (-.22, .22): beam(P(x+a, 0, e+.28), P(x+a*.8, 1.25, e), .05, .05, 'bark')
    [beam(P(x-.24, z, e+.28-.22*z), P(x+.24, z, e+.28-.22*z), .045, .05, 'bark') for z in (.3, .7, 1.1)]; p = P(x, .2, e+.5); box('linen', p, (.5, .36, .5), t=tone(.72, .9)); q = P(x, .71, e+.42); box('hide', q, (.52, .32, .26), t=tone(.8, 1)); [beam(P(x+a, .2, e+.69), P(x+a, .98, e+.6), .03, .03, 'rope', ends=False) for a in (-.14, .14)]
def crag(x, y, rx, ry, h, n=12, flat_=None, lean_=(0, 0), over=0, top_=.45, a=0):      # bare rock in layers. flat_: nothing of it comes in front of this y. lean_: how far the top is from the middle of the foot. over: how far the upper part hangs out to the front
    K = [rnd.uniform(.86, 1.1) for _ in range(n)]; zs = [0]; R_ = []
    while zs[-1] < h-.7: zs.append(zs[-1]+rnd.uniform(.55, 1.25))
    zs[-1] = h if h-zs[-1] < .5 else zs[-1]; zs[-1] < h and zs.append(h); q = 1.0
    def level(z, k): t = z/h; L = [V((x+lean_[0]*t+rx*k*c*K[i]*rnd.uniform(.95, 1.05), y+lean_[1]*t+ry*k*b*K[i]*rnd.uniform(.95, 1.05)-over*math.sin(PI*min(1, max(0, t-.35)/.6))*(b < 0), z+rnd.uniform(-.1, .1)*(z > 0))) for i in range(n) for c, b in [(math.cos((i+a)/n*math.tau), math.sin((i+a)/n*math.tau))]]; f = None if flat_ is None else flat_-over*math.sin(PI*min(1, max(0, t-.35)/.6)); [setattr(p, 'y', max(p.y, f+rnd.uniform(0, .12))) for p in L if f is not None]; return L
    for z0, z1 in zip(zs, zs[1:]):      # each layer is steep, and a narrow step lies above it
        k1 = 1-(1-top_)*(z1/h)**1.9; R_ += [level(z0, q), level(z1, (q*2+k1)/3)]; q = k1*rnd.uniform(.95, 1.0)
    loft('crag', R_, 0, t=(.78, 1), tri=True)
def thin_room(v):                       # one room. No earth for the walls, and no straw for the roof
    w, d, H = ((4.9, 4.9, 2.3), (4.7, 5.2, 2.35), (5.0, 5.0, 2.0), (5.2, 4.6, 2.1))[v]; x, y = w/2, d/2; S = stone_walls(-x, -y, x, y, H); F, R_, B, L = [S[k] for k in 'FRBL']
    if v == 0: F.door(1.6, .95, 1.8, **SD); F.window(3.6, 1.1, .45, .5, **SO); R_.window(2.6, 1.1, .42, .45, **SO); stone_up(S); tent_roof(-x, -y, x, y, H, 1.75); stack(1.35, 1.2, H+.3, H+2.1, .75); spare(2.0, -y-.75, 4, .2); loose(-2.1, -y-.5, .42); quoins(H-.05, (-x, -y, 1, 1), (x, -y, -1, 1), (x, y, -1, -1))
    if v == 1:                          # the wall goes up in steps on the side of the wind, and the hearth is in that wall
        F.door(3.0, .95, 1.85, **SD); F.window(1.2, 1.15, .42, .5, **SO); R_.window(3.2, 1.1, .45, .5, **SO); L.window(2.4, 1.1, .42, .45, **SO); stone_up(S); slab_roof(-x, -y, x, y, H, 1.75, 1, crest='b'); P = F.P; face('dark', [P(w/2-.17, H+.5, .02), P(w/2+.17, H+.5, .02), P(w/2+.17, H+.85, .02), P(w/2-.17, H+.85, .02)], (1, 1, 1)); bar(P, w/2-.4, w/2+.4, H+.95, .04, .16, .2, 'boulder'); stack(0, y-.42, H+1.2, H+2.75, .95, .7); leaning(R_.P, 1.1, 3); quoins(H-.05, (-x, -y, 1, 1), (x, -y, -1, 1)); stone_seat(-1.9, -y-.45, 1.2)
    if v == 2:                          # no beam at all: the slabs of the roof go around in rings, each a little further in
        F.door(2.5, .95, 1.7, **SD); R_.window(2.5, 1.05, .4, .42, **SO); stone_up(S); n = 12; N = 16; P = lambda r, i, z: V((max(-1, min(1, 1.25*math.cos(i/N*math.tau)))*r, max(-1, min(1, 1.25*math.sin(i/N*math.tau)))*r, z)); rr = lambda k: (x+.28)*(1-(k/n)**1.55*.9); zz = lambda k: H-.06+2.35*(k/n)**.86
        for k in range(n):
            r0, r1, z0, z1 = rr(k), rr(k+1)-.22, zz(k), zz(k+1); q = max(1, round(k/3)); a0 = rnd.uniform(0, .9)*(k > 2); i = 0
            while i < N:
                s = rnd.choice((1, 1, 2)) if k < 5 else 2; s = min(s, N-i); e = rnd.uniform(-.05, .1); A, E, C, D = P(r0+e, i+a0, z0), P(r0+e+rnd.uniform(-.05, .05), i+s+a0, z0), P(r1, i+s+a0, z1+.05), P(r1, i+a0, z1+.05); mid = P(r0+e+.05, i+s/2+a0, z0) if s == 2 else None; c = flag_tone(); up = V((0, 0, z1-z0+.02)); O_ = [A, mid, E] if mid else [A, E]; kw = dict(u0=rnd.uniform(0, 19)); face('flag', [q_+up for q_ in O_]+[C, D], c, **kw); [face('flag', (p, q_, q_+up, p+up), tuple(.72*v_ for v_ in c), **kw) for p, q_ in zip(O_, O_[1:])]; [face('flag', [A_, V((D_.x, D_.y, z0)), D_, A_+up][::t_], tuple(.6*v_ for v_ in c), **kw) for A_, D_ in ((A, D), (E, C)) for t_ in (1, -1)]; i += s
        face('flag', [V((a_*(x+.1), b_*(y+.1), H-.04)) for a_, b_ in ((-1, -1), (-1, 1), (1, 1), (1, -1))], (.5, .47, .43)); loose(0, 0, .5, H+2.1); stone_wall((x+.1, -y-.1), (x+1.0, -y-1.3), (x+.5, -y-2.5), (1.0, -y-2.9), h=.8); loose(-1.9, -y-.6, .5); loose(-2.5, -y-.9, .34); jar(-.75, -y-.45)
    if v == 3:                          # the roof has one side only, so it needs only short poles. The back is to the wind
        hi = 3.55; n = hi-H; F.door(3.6, .95, 1.75, **SD); F.window(1.5, 1.05, .45, .45, **SO); F.window(2.3, 1.05, .32, .45, **SO); L.window(1.6, 1.1, .4, .45, **SO); stone_up(S); Side((x, y, H), (-1, 0, 0), w, n, 'piled', **{**STONY, 'proud': 5}).build(); m = n/d
        for s in (-1, 1): q = [V((s*x, -y, H)), V((s*x, y, H)), V((s*x, y, hi))]; face('piled', q if s > 0 else [q[1], q[0], q[2]], tone(.9, 1), q[0], (0, s, 0))
        flags((-x-.2, -y-.45, H-.45*m), (x+.2, -y-.45, H-.45*m), (x+.2, y+.05, hi), (-x-.2, y+.05, hi)); crown((-x-.2, y-.12, hi-.05), (x+.2, y-.12, hi-.05), h=.28); stack(-1.5, 1.2, H+.7, H+2.3, .8); [loose(a_, -.9+.25*i, .42, H+.62+.07*i+.0) for i, a_ in enumerate((-.4, .9, 2.0))]; lean_slab(R_, 2.9, 2.6, 1.5, 2.0, 1.45, door=1.3); stone_seat(-.9, -y-.5, 1.3); quoins(H-.05, (-x, -y, 1, 1), (x, -y, -1, 1))
def thin_normal(v):                     # two rows of rooms in a corner. The stones of the field make the wall of the yard
    H = (2.4, 2.35, 2.5, 2.3)[v]; r = (1.3, 1.35, 1.35, 1.3)[v]
    if v == 0:
        S = stone_walls(-5.5, .9, 5.5, 4.9, H); T = stone_walls(-5.5, -4.6, -1.5, .9, H); F, R_, B, L = [S[k] for k in 'FRBL']; F.door(6.2, 1.0, 1.9, **SD); [F.window(a, 1.1, .45, .5, **SO) for a in (4.8, 8.2, 9.6)]; B.window(3, 1.15, .42, .45, **SO); B.window(7.6, 1.15, .42, .45, **SO); R_.window(2.0, 1.1, .45, .5, **SO); T['R'].door(3.6, .95, 1.8, **SD); T['F'].window(2.0, 1.1, .5, .55, shut='r', **SO); T['L'].window(2.2, 1.15, .42, .45, **SO); stone_up(S); stone_up(T, 'B')
        slab_roof(-5.5, .9, 5.5, 4.9, H, r); slab_roof(-5.5, -4.6, -1.5, 2.9, H, r, 1, walls='a'); stack(3.6, 3.6, H+.5, H+2.5, .85); stone_wall((5.4, .7), (5.5, -2.0), (5.3, -4.7), (2.2, -4.9)); stone_wall((.7, -4.9), (-1.4, -4.6)); quoins(H-.05, (-5.5, -4.6, 1, 1), (-1.5, -4.6, -1, 1), (5.5, .9, -1, 1), (5.5, 4.9, -1, -1)); spare(4.3, -3.9, 5, .5); stone_seat(3.3, .45, 1.5); line_of((-1.2, -2.9), (4.9, -2.2), [(.3, .47, .95), (.52, .66, 1.25), (.7, .9, .85)], h=1.9, posts=(0, 1)); jar(.1, .4)
    if v == 1:                          # Permol: the people cut mill stones in their yard
        S = stone_walls(-5.4, 1.0, 5.4, 5.0, H); T = stone_walls(1.5, -4.4, 5.4, 1.0, H-.25); F, R_, B, L = [S[k] for k in 'FRBL']; F.door(2.6, 1.0, 1.9, **SD); [F.window(a, 1.1, .45, .5, **SO) for a in (1.1, 4.4, 5.7)]; L.window(2.0, 1.1, .45, .5, **SO); B.window(2.6, 1.15, .42, .45, **SO); B.window(6.6, 1.15, .42, .45, **SO); R_.window(2.2, 1.15, .42, .5, **SO); q = T['L']; q.holes.append((1.2, 0, 2.3, 1.85, 'dark')); bar(q.P, .95, 3.75, 1.97, .05, .2, .26, 'boulder'); T['F'].window(1.9, 1.05, .5, .55, shut='l', **SO); T['R'].window(2.8, 1.1, .42, .45, **SO); stone_up(S); stone_up(T, 'B')
        slab_roof(-5.4, 1.0, 5.4, 5.0, H, r, crest='a'); slab_roof(1.5, -4.4, 5.4, 3.0, H-.25, r-.02, 1, walls='a'); stack(-3.2, 3.9, H+.3, H+2.6, .9); stone_wall((-5.3, .8), (-5.6, -1.9), (-4.9, -4.3), (-2.6, -4.8)); stone_wall((-.9, -4.7), (1.4, -4.3)); wheel((-1.2, -.2, .62), (.25, -1, .28)); wheel((-3.5, -1.6, .13), (0, .02, 1)); wheel((-3.45, -1.55, .36), (0, -.03, 1), .58); cut_blocks(-4.0, -3.2, .2); loose(-2.0, -1.9, .36); loose(-1.6, -2.3, .26); quoins(H-.05, (-5.4, 1.0, 1, 1), (5.4, 5.0, -1, -1)); quoins(H-.3, (1.5, -4.4, 1, 1), (5.4, -4.4, -1, 1))
    if v == 2:                          # Cadorle: the front turns to the road, and the yard behind it is out of the snow wind
        S = stone_walls(-5.5, -4.8, 4.9, -.8, H); T = stone_walls(.9, -.8, 4.9, 5.0, H+.2); F, R_, B, L = [S[k] for k in 'FRBL']; F.door(3.4, 1.0, 1.9, **SD); [F.window(a, 1.15, .48, .55, shut=k, **SO) for a, k in ((1.5, 'l'), (5.4, ''), (7.0, ''), (8.9, 'r'))]; L.window(2.0, 1.15, .42, .5, **SO); R_.window(2.0, 1.15, .42, .5, **SO); B.door(7.4, .95, 1.85, **SD); T['R'].window(2.0, 1.2, .45, .5, **SO); T['R'].window(4.2, 1.2, .45, .5, **SO); T['L'].door(3.2, .95, 1.85, **SD); T['B'].window(2, 1.2, .42, .5, **SO); stone_up(S); stone_up(T, 'F')
        slab_roof(-5.5, -4.8, 4.9, -.8, H, r, crest='ab'); slab_roof(.9, -2.8, 4.9, 5.0, H+.2, r, 1, walls='b'); stack(-4.7, -2.3, H+.9, H+2.9, 1.0, .8); stack(2.9, 3.4, H+1.0, H+2.9, .8); stone_wall((-5.3, -.7), (-5.6, 2.2), (-5.2, 4.8), (-2.2, 5.2)); stone_wall((-.7, 5.2), (.8, 4.9)); wood_pile(-3.9, .0, 6, 4, .9, 0, 'bark', .1); stone_seat(-.6, -5.25, 1.6); loose(4.2, -5.4, .4); quoins(H-.05, (-5.5, -4.8, 1, 1), (4.9, -4.8, -1, 1), (-5.5, -.8, 1, -1)); quoins(H+.15, (4.9, 5.0, -1, -1))
    if v == 3:                          # the walls of an old wing stand open now. The family keeps its garden there, where the stones hold the soil
        S = stone_walls(-5.3, .6, 2.6, 4.6, H); T = stone_walls(-5.3, -4.6, -1.3, .6, H-.1); F, R_, B, L = [S[k] for k in 'FRBL']; F.door(5.4, 1.0, 1.85, **SD); F.window(6.9, 1.1, .45, .5, **SO); B.window(2.2, 1.1, .42, .45, **SO); B.window(5.4, 1.1, .42, .45, **SO); L.window(2.2, 1.1, .42, .45, **SO); T['F'].door(2.6, .95, 1.8, **SD); T['F'].window(1.1, 1.05, .42, .45, **SO); T['L'].window(2.6, 1.1, .42, .45, **SO); T['R'].window(2.6, 1.1, .45, .5, **SO); stone_up(S); stone_up(T, 'B'); slab_roof(-5.3, .6, 2.6, 4.6, H, r); slab_roof(-5.3, -4.6, -1.3, 2.6, H-.1, r-.03, 1, walls='a', crest='a'); stack(1.2, 2.6, H+.9, H+2.6, .8)
        for a_, b_, hs in (((2.7, 4.35), (5.4, 4.35), (1.9, 1.2)), ((5.4, 4.35), (5.5, .8), (1.3, .7)), ((5.5, .8), (2.8, .75), (.7, 1.1))): A, E = V((*a_, 0)), V((*b_, 0)); k = 3; [stone_wall(tuple(A.lerp(E, i/k))[:2], tuple(A.lerp(E, (i+1)/k))[:2], h=hs[0]+(hs[1]-hs[0])*(i+.5)/k, w=.5, cap=False) for i in range(k)]
        ground(2.7, .8, 5.4, 4.3, mat='soil'); garden(4.0, 2.55, 2.2, 2.9, 4); stone_wall((-1.2, -4.5), (.6, -4.8), (3.4, -4.3)); stone_wall((4.9, -3.6), (5.4, -1.6), (5.6, .6)); loose(2.2, -.5, .36); stone_seat(-.5, .15, 1.3); jar(1.3, .2); loose(4.2, -4.3, .5); quoins(H-.1, (2.6, .6, -1, 1)); quoins(H-.15, (-5.3, -4.6, 1, 1), (-1.3, -4.6, -1, 1))
def thin_guests(v):                     # the people who carry the food sleep in the wide front room. The family lives behind it
    H = (2.6, 2.5, 2.7, 2.55)[v]; X = (6.0, 5.8, 6.1, 5.9)[v]; r = 1.5; xa = (-2.25, 1.0, -4.6, -1.6)[v]; xb = xa+4.4; k = dict(size=(1.25, .8), row=.72); c_ = dict(cells=1.5, proud=12); S = stone_walls(-X, -4.9, X, -.4, H, **c_); T = stone_walls(xa, -.4, xb, 5.3, H-.15, **c_); F, R_, B, L = [S[k] for k in 'FRBL']; w = lambda s, *q: [s.window(a, 1.2, .48, .55, shut=k, **SO) for a, k in q]
    T['B'].window(2.2, 1.15, .45, .5, **SO); T['L' if v in (1, 3) else 'R'].door(3.4, .95, 1.85, **SD); w(T['R' if v in (1, 3) else 'L'], (2.0, ''), (4.2, '')); w(R_, (2.25, '')); w(L, (2.25, ''))
    door = (6.0, 3.2, 8.2, 5.2)[v]; store_door(F, door, 1.5, 2.05); w(F, *((a, k) for a, k in ((1.4, 'l'), (3.2, ''), (5.0, ''), (6.9, ''), (8.6, 'r'), (10.4, '')) if abs(a-door) > 1.3)); stone_up(S); stone_up(T, 'F'); slab_roof(-X, -4.9, X, -.4, H, r, crest=('', 'ab', 'b', '')[v], **k); slab_roof(xa, -2.65, xb, 5.3, H-.15, r-.03, 1, walls='b', crest=('b', '', '', 'b')[v], **k); P = F.P
    quoins(H-.05, (-X, -4.9, 1, 1), (X, -4.9, -1, 1), (X, -.4, -1, -1)); quoins(H-.2, (xb, 5.3, -1, -1))
    if v == 0: stack(-4.9, -2.65, H+1.0, H+3.0, 1.0); stack(4.9, -2.65, H+1.0, H+3.0, 1.0); stone_seat(3.0, -5.45, 2.2); stone_seat(-3.2, -5.45, 2.0); carrier(P, 7.7); carrier(P, 8.3); stone_wall((-5.8, -.2), (-5.9, 2.6), (-5.3, 4.9), (-2.4, 5.2))
    if v == 1:                          # Cadorle: one huge chimney shows the way in the snow
        loft('piled', [rect(-3.9, -5.3, 2.5, 1.0, 0), rect(-3.9, -5.3, 2.4, .95, 2.2), rect(-3.9, -5.2, 1.5, .95, 3.2), rect(-3.9, -5.2, 1.35, .9, 6.6)], tri=False, t=(.9, 1), top=False); stack(-3.9, -5.2, 6.5, 6.75, 1.35, .9); foot = Side((-5.15, -5.8, 0), (1, 0, 0), 2.5, 1, 'piled'); foot_stones(foot); [carrier(P, a) for a in (5.3, 5.95, 6.6)]; stone_seat(4.0, -5.45, 2.0); wood_pile(3.0, -5.3, 5, 3, .8, 0, 'bark', .1); stone_wall((-5.6, -.2), (-5.7, 2.4), (-4.6, 4.2), (-1.4, 4.4), (.9, 4.3), h=1.1)
    if v == 2:                          # Gadolz: salt goes out, and grain comes in
        stack(5.2, -1.6, H+.7, H+3.1, 1.1, .9); stack(-2.4, 3.6, H+1.0, H+2.7, .8); [box('salted', (a, b, z), (.62, .42, .36), Matrix.Rotation(q, 3, 'Z'), tone(.84, .97)) for a, b, z, q in ((-4.6, -5.6, 0, .05), (-3.9, -5.55, 0, -.04), (-3.2, -5.6, 0, .08), (-4.3, -5.58, .36, .02), (-3.55, -5.6, .36, -.08), (-3.9, -5.6, .72, .1))]; goods(-1.6, -5.6, 'ss', .75); sack(-1.25, -5.35, .5); stone_seat(4.6, -5.45, 1.8); carrier(P, 9.9); lean_slab(R_, 2.3, 3.0, 1.6, 2.2, 1.6, door=1.0); stone_wall((.1, 5.2), (3.4, 5.3), (5.4, 4.2), (5.9, 1.6), (5.9, -.2))
    if v == 3:                          # the roof goes on over the front, so that the loads stay dry
        lo, hi = 2.0, H-.05; y0 = -7.1; flags((-4.2, y0-.3, lo-.06), (3.6, y0-.3, lo-.06), (3.6, -4.95, hi+.02), (-4.2, -4.95, hi+.02)); [loft('piled', [rect(a, y0, .6, .6, 0), rect(a, y0, .52, .52, lo-.2)], tri=False, t=(.9, 1)) for a in (-3.8, -.3, 3.2)]; [beam((a-.1, y0, lo-.1), (b+.1, y0, lo-.1), .24, .2, 'bark') for a, b in ((-3.9, -.3), (-.3, 3.3))]; [beam((a, y0, lo-.05), (a, -4.9, hi-.1), .14, .14, 'bark') for a in (-3.8, -2.1, -.3, 1.5, 3.2)]; goods(-3.2, -5.7, 'sscs', .8); [carrier(P, a) for a in (7.3, 7.95)]; stack(4.8, -2.65, H+1.0, H+3.0, 1.0); stack(-5.1, -1.6, H+.6, H+2.7, .8); stone_seat(4.7, -5.5, 1.5); stone_wall((3.0, 5.0), (5.2, 4.6), (5.8, 2.4), (5.7, -.2))
def thin_rock(v):                       # the rock is the back wall. It stops the wind, and it stays warm after the sun is gone
    if v == 3:                          # Permol: the old quarry has straight steps, and the house stands on the lowest one
        H, hi, x0, x1, y0, y1 = 2.25, 3.7, -4.6, 4.2, -2.6, 1.3; rows = ((1.3, 3.0, 3.85, (-6.6, -3.1, .4, 3.0, 6.2)), (2.9, 4.6, 5.6, (-6.9, -4.2, -.6, 2.4, 4.9)), (4.5, 5.9, 6.7, (-6.2, -2.2, 1.0, 3.6)))
        for a, b, z, X in rows:
            for p, q in zip(X, X[1:]): e, k = rnd.uniform(-.25, .2), z*rnd.uniform(.9, 1.05); e = 0 if a < 2 and q > x0 and p < x1 else e; loft('crag', [rect((p+q)/2, (a+b)/2+e/2, q-p+.02, b-a-e, g*k, 2, 1) for g in (0, .5, 1)], [.03, .07, .05], t=(.8, 1), ends=True)
        crag(-.6, 6.6, 6.9, 2.3, 7.4, 14, lean_=(.3, .2), top_=.6); [loose(a, b, s) for a, b, s in ((-5.6, .4, .7), (-6.1, -.5, .5), (5.3, .5, .6), (5.0, -.5, .36))]; cut_blocks(5.4, -2.0, .15); leaning(at((-4.6, -2.6, 0), (1, 0, 0))[0], 7.9, 3)
    else:
        H, hi, x0, x1, y0, y1 = ((2.2, 3.6, -4.6, 4.4, -2.5, 1.3), (2.3, 3.3, -3.6, 4.8, -2.7, 1.0), (2.3, 3.8, -4.1, 3.9, -2.4, 1.5))[v]; g = y1-.45
        if v == 0: crag(.2, 4.0, 6.6, 3.9, 6.9, 15, g, (-1.4, .4), top_=.3); crag(5.9, 1.3, 1.6, 1.7, 2.5, 9, lean_=(.1, .4)); crag(-6.0, 1.9, 1.5, 1.9, 3.3, 9, lean_=(.5, .5)); loose(-5.6, -.9, .7); loose(-5.2, -1.6, .42)
        if v == 1: crag(.5, 4.2, 6.3, 3.9, 6.6, 15, g, (.4, 0), over=1.5, top_=.5); crag(-5.4, .2, 1.8, 2.2, 3.5, 10, lean_=(.3, .6))      # the rock hangs over, so the roof is short and dry
        if v == 2: crag(-5.9, 1.5, 2.4, 4.2, 5.8, 12, lean_=(.2, .9), top_=.35); crag(5.9, 1.9, 2.3, 3.8, 4.7, 12, lean_=(.2, .6), top_=.4); crag(.1, 4.3, 4.9, 3.1, 4.9, 12, g, (.1, .4), top_=.5)      # the house closes the gap between two rocks
    S = stone_walls(x0, y0, x1, y1, H); F, R_, L = S['F'], S['R'], S['L']; l = x1-x0; m = (hi-H)/(y1-y0)
    for s, x in ((-1, x0), (1, x1)): q = [V((x, y0, H)), V((x, y1, H)), V((x, y1, hi))]; face('piled', q if s > 0 else [q[1], q[0], q[2]], tone(.9, 1), q[0], (0, s, 0))
    Side((x1, y1-.02, H-.1), (-1, 0, 0), l, hi-H+.08, 'piled', proud=3).build()
    F.door((2.8, 5.6, 4.9, 6.4)[v], 1.0, 1.85, **SD); [F.window(a, 1.1, .46, .52, shut=k, **SO) for a, k in (((1.2, ''), (5.0, ''), (7.2, 'r')), ((1.5, 'l'), (3.3, ''), (7.2, '')), ((1.6, ''), (2.9, ''), (6.7, 'l')), ((1.3, ''), (3.0, 'l'), (4.6, '')))[v]]; v in (1, 3) and R_.window(1.8, 1.1, .42, .45, **SO); stone_up(S, 'B'); flags((x0-.2, y0-.42, H-.42*m), (x1+.2, y0-.42, H-.42*m), (x1+.2, y1, hi), (x0-.2, y1, hi)); quoins(H-.05, (x0, y0, 1, 1), (x1, y0, -1, 1))
    c = ((2.9, .5), (-2.2, -.9), (-2.4, .6), (-3.3, .5))[v]; stack(*c, H+(c[1]-y0)*m-.1, H+(c[1]-y0)*m+(1.6, 1.25, 1.7, 1.7)[v], .85)
    if v == 0: stone_seat(0, -3.0, 1.8); stone_wall((4.5, -2.6), (5.2, -4.0), (4.0, -5.2), (1.6, -5.4)); stone_wall((-.4, -5.4), (-3.4, -5.1), (-4.9, -3.9), (-4.8, -2.7)); spare(3.6, -3.6, 4, .4)
    if v == 1: lean_slab(R_, 1.9, 2.8, 1.7, 2.2, 1.6, door=1.4); jar(-.6, -3.2); jar(-.1, -3.35, 0, .8); loose(-5.2, -2.8, .6); loose(-4.4, -3.4, .36)
    if v == 2: stone_seat(2.9, -2.9, 1.5); wood_pile(-2.6, -2.95, 5, 3, .8, 0, 'bark', .1); loose(-3.2, -3.9, .5); loose(3.6, -3.9, .42); loose(4.1, -3.4, .3)
    if v == 3: stone_seat(-2.3, -3.1, 1.6); wheel((3.4, -4.3, .13), (0, .02, 1)); loose(2.4, -4.5, .3)
def carved(S, z, ks='FRBL'):            # a pattern that only a rich house has: large and small stones in turn
    for k in ks:
        w = S[k]; n = round(w.w/.5) | 1; g = (w.w+.16)/n; [box('boulder', w.P(-.08+g*(i+.5), z+(0 if i % 2 else .06), .05), (g-.03, .18+.06*(i % 2), .36 if i % 2 else .22), w.M, tone(.96, 1) if i % 2 else tone(.72, .8), ('back',)) for i in range(n)]
def thin_store(v):                      # bread comes from weeks away. The store is below, without windows, and the family lives above it
    u = 2.35; w, d, H, r = ((6.0, 8.0, 4.7, 1.9), (8.0, 6.0, 4.7, 1.9), (6.2, 7.8, 4.9, 1.95), (6.0, 7.8, 4.6, 1.85))[v]; x, y = w/2, d/2; S = stone_walls(-x, -y, x, y, H); F, R_, B, L = [S[k] for k in 'FRBL']; W_ = lambda s, *q: [s.window(a, u+.95, .55, .7, shut=k, **SO) for a, k in q]; up = lambda s, a: (s.door(a, .95, 1.85, z=u, **{**SD, 'step': None}))
    if v == 0:                          # the stair goes up at the front
        a = stair(F.P, F.M, .2, u, 1, 1.15); up(F, a); W_(F, (1.3, 'l'), (5.1, 'r')); store_door(R_, 2.6, 1.5, 1.95); W_(R_, (1.6, ''), (4.1, 'lr'), (6.5, '')); W_(B, (1.7, ''), (4.3, '')); W_(L, (2.2, ''), (5.6, '')); stone_up(S); slab_roof(-x, -y, x, y, H, r, 1, crest='a'); stack(1.3, 2.2, H+.7, H+2.9, .95); goods(x+.55, -y+4.1, 's'); sack(x+.5, -y+4.8); carved(S, u-.1, 'RBL')
    if v == 1:                          # the long side is on the street, and both end walls go up in steps
        store_door(F, 5.6, 1.7, 2.0); W_(F, (1.3, 'lr'), (3.2, ''), (5.6, 'lr'), (7.1, '')); a = stair(L.P, L.M, 5.6, u, -1, 1.1); up(L, a); W_(R_, (1.8, ''), (4.2, 'l')); W_(B, (1.8, ''), (4.0, ''), (6.3, '')); stone_up(S); slab_roof(-x, -y, x, y, H, r, crest='ab'); stack(x-.75, 0, H+1.2, H+3.2, 1.0, .9); stack(-1.6, 1.2, H+.8, H+2.7, .75); carved(S, u-.1, 'FRB'); stone_seat(-2.2, -y-.5, 1.8); goods(3.3, -y-.6, 'sb', .7)
    if v == 2:                          # a beam in the front lifts the sacks to a second store below the roof
        store_door(F, 3.1, 1.7, 2.0); W_(F, (1.2, 'l'), (5.0, 'r')); P = F.P; a = stair(R_.P, R_.M, .4, u, 1, 1.15); up(R_, a); W_(R_, (1.6, ''), (6.6, 'r')); W_(B, (1.7, ''), (4.4, '')); W_(L, (2.0, ''), (5.6, 'l')); stone_up(S); slab_roof(-x, -y, x, y, H, r, 1); hatch(P, F.M, w/2, H+.1, .8, .85, 'plank'); hoist(P, w/2, H+1.3, 1.3, 2.6); stack(-1.5, 1.8, H+.8, H+3.0, .95); goods(-2.3, -y-.6, 'sc', .8); goods(1.9, -y-.5, 's'); carved(S, u-.1, 'FRBL')
    if v == 3:                          # a low room for the animal that turns the mill leans on the store
        store_door(F, 1.9, 1.6, 2.0); W_(F, (1.5, ''), (3.1, 'lr'), (4.7, '')); a = stair(B.P, B.M, 4.9, u, -1, 1.1); up(B, a); W_(R_, (1.6, ''), (4.0, 'l'), (6.3, '')); W_(L, (2.0, ''), (5.6, '')); stone_up(S); slab_roof(-x, -y, x, y, H, r, 1, crest='b'); stack(.1, y-.5, H+1.3, H+3.1, 1.05, .8); lean_slab(R_, 2.9, 4.4, 2.6, 2.3, 1.7, door=3.2, win=1.2); wheel((.9, -y-.3, .62), (.1, -1, .25)); goods(-2.4, -y-.5, 's'); carved(S, u-.1, 'FL'); stone_wall((-x, -y-.2), (-x-.4, -y-2.0), (-x+1.0, -y-3.2), (1.2, -y-3.3))
    quoins(H-.05, (-x, -y, 1, 1), (x, -y, -1, 1), (x, y, -1, -1))
# ---------- Families of the steppe. Tents of skins on thin, crooked poles. People pull their carts themselves, so everything is light
def pelt(c='#c9b398', high=2.4):        # a skin that the sun and the smoke made hard: folds, bare places and scars
    h = round(high*DEN); im = np.ones((h, W, 3))*hexc(c)*(1+.06*noise(h, W, 2, 3)+.07*noise(h, W, 14, 20)+.03*noise(h, W, 1, 1))[..., None]
    for s, q, k, d in ((3, 16, .06, .88), (14, 4, .05, .9), (5, 8, .04, .93)): m = ndimage.gaussian_filter((abs(noise(h, W, s, q)) < k).astype(float), .7, mode='wrap'); im *= (1-(1-d)*m*1.5)[..., None]
    im[noise(h, W, 7, 9) > 1.7] *= (1.1, 1.07, 1.03); im[noise(h, W, 1.6, 2.2) > 2.4] *= .76; return np.clip(im, 0, 1), True
MAKE['pelt'] = pelt; MAKE['thorn'] = lambda: wood('#8f887c', '#a8a196'); MAKE['mound'] = lambda: clay('#c9955f', 2.4)
HAIR = (((.68, .6, .52), (.8, .71, .62)), ((.86, .79, .7), (.97, .9, .8)), ((.68, .66, .63), (.8, .78, .75)), ((.84, .7, .6), (.92, .78, .68)), ((.95, .93, .88), (1, 1, .97)), ((.54, .47, .41), (.63, .55, .48)))
SEEDS = ((.84, .72, .5), (.96, .85, .62)); MEADOW = ((.66, .68, .46), (.82, .82, .58)); HAY = ((.82, .76, .56), (1, .94, .74))
def skin_tone(): return mix(rnd.choices(HAIR, (6, 6, 3, 2, 1, 1))[0])
def moved(make, o=(0, 0, 0), ry=0, M=None):        # makes something at the middle, then turns it and puts it at its place
    L = PARTS[NOW[0]]; n = len(L); M = Matrix.Rotation(ry, 3, 'Z') @ (M or Matrix.Identity(3)); o = V((*o, 0)[:3]); r = make()
    for i in range(n, len(L)): P, *q = L[i]; L[i] = ([tuple(o+M @ V(p)) for p in P], *q)
    return r
def crook(a, b, r=.045, thorns=2, mat='thorn', bend=.05):  # a pole from a small tree: not straight, thinner at the top, with what is left of its thorns
    a, b = V(a), V(b); L = (b-a).length; d = (b-a)/L; n = max(2, round(L/1.1)); q = lambda: V([rnd.uniform(-bend, bend) for _ in range(3)]); pts = [a]+[a.lerp(b, i/n)+q() for i in range(1, n)]+[b]; tube(pts, r, mat, ((.78, .76, .73), (1, .98, .95)), 5, taper=.65)
    for _ in range(thorns): i = rnd.randrange(n); p = pts[i].lerp(pts[i+1], rnd.random()); s = d.cross(q()).normalized(); w = d*.022; t = p+s*rnd.uniform(.1, .17)+d*.05; c = tone(.7, .9); face(mat, (p-w, p+w, t), c); face(mat, (p+w, p-w, t), c)
def skins_on(F, L, H, size=1.25, foot=True, patch=.1, stitch=3, e0=.0, skip=(), lift=0):
    """skins sewn together. F(u, v): a place on the tent, u from left to right as people see it from outside, v from the ground to the top. L, H: how long and how high it is
    Each row lies on the row below it. Each skin has its own color, folds and ends. skip: (row, number) without a skin"""
    ny = max(1, round(H/size)); N = lambda u, v: (F(min(1, u+.01), v)-F(max(0, u-.01), v)).cross(F(u, min(1, v+.01))-F(u, max(0, v-.01)))
    def at_(u, v, e): n = N(min(.985, max(.015, u)), min(.97, max(.03, v))); return F(u, v)+(n.normalized() if n.length > 1e-9 else V((0, 0, 1)))*(e+e0)
    for j in range(ny):
        nx = max(1, round(L/size/rnd.uniform(.85, 1.1))); X = [(i+(rnd.uniform(-.22, .22) if 0 < i < nx else 0))/nx for i in range(nx+1)]
        for i in range(nx):
            if (j, i) in skip: continue
            a, b = X[i], X[i+1]; v0, v1 = max(0, j/ny-.05/H), min(1, (j+1)/ny+(.06 if j < ny-1 else 0)/H); c = skin_tone(); up = .045+.02*rnd.random(); m = max(2, round((b-a)*L/.55)); mv = max(2, round((v1-v0)*H/.6)); G = []; ang = rnd.choice((0, PI/2, PI))+rnd.uniform(-.4, .4)
            for q in range(mv+1):
                R_ = []
                for p in range(m+1):
                    u = a+(b-a)*p/m+(rnd.uniform(-.12, .12)*(b-a)/m if 0 < p < m else 0); v = v0+(v1-v0)*q/mv+(rnd.uniform(-.1, .1)*(v1-v0)/mv if 0 < q < mv else 0); v -= (rnd.uniform(.0, .1)/H if q == 0 and j else 0)
                    P_ = at_(u, max(0, v), up*(1-.8*q/mv)+.022*(p/m)+(rnd.uniform(-.035, .04) if 0 < p < m and 0 < q < mv else 0)); q == 0 and j == 0 and foot and (P_ := V((P_.x, P_.y, max(.012, P_.z)))); R_.append(P_)
                G.append(R_)
            o = G[0][0]; ux = (G[0][-1]-G[0][0]).normalized() if (G[0][-1]-G[0][0]).length > .05 else V((1, 0, 0)); vx = (G[-1][0]-G[0][0]).normalized(); al = ux*math.cos(ang)+vx*math.sin(ang); u0, w0 = rnd.uniform(0, 19), rnd.uniform(0, 2)
            def put_(f, t): face('pelt', f, t, o, al, u0, w0); face('pelt', f[::-1], tuple(.62*k for k in t), o, al, u0, w0)
            for q in range(mv):
                for p in range(m):
                    A, B, C, D = G[q][p], G[q][p+1], G[q+1][p+1], G[q+1][p]
                    for f in ((A, B, C), (A, C, D)) if (p+q) % 2 else ((A, B, D), (B, C, D)): k = rnd.uniform(.93, 1.04); put_(f, tuple(min(1, k*w) for w in c))
            dn = lambda P_, n: P_-n*.05
            n_ = (G[0][1]-G[0][0]).cross(G[1][0]-G[0][0]); n_ = n_.normalized() if n_.length > 1e-9 else V((0, 0, 1)); e = tuple(.66*k for k in c)
            for p in range(m): face('pelt', (dn(G[0][p], n_), dn(G[0][p+1], n_), G[0][p+1], G[0][p]), e, o, ux)
            if i < nx-1:
                for q in range(mv): face('pelt', (G[q][-1], dn(G[q][-1], n_), dn(G[q+1][-1], n_), G[q+1][-1]), e, o, ux)
                for s in range(stitch):                # the string that holds two skins
                    k = (s+.5+rnd.uniform(-.2, .2))/stitch*mv; q = min(mv-1, int(k)); P_ = G[q][-1].lerp(G[q+1][-1], k-q)+n_*.016; r = (ux*.1+vx*rnd.uniform(-.05, .05)); w = vx*.016; face('rope', (P_-r-w, P_+r-w-n_*.02, P_+r+w-n_*.02, P_-r+w), (.95, .9, .8))
            if rnd.random() < patch and m > 1: P_ = [G[0][0].lerp(G[-1][-1], .5)+n_*.05+ux*x*rnd.uniform(.2, .3)+vx*y*rnd.uniform(.2, .32) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; face('pelt', P_, skin_tone(), P_[0], ux)
def flap(a, b, c, w=.5):                # a piece of the door that people fold back. a, b: the edge at the ground and at the top, c: where its point hangs
    a, b, c = map(V, (a, b, c)); t = skin_tone(); m = (a+b+c)/3+(b-a).cross(c-a).normalized()*.05
    for p, q in ((a, c), (c, b), (b, a)): k = rnd.uniform(.9, 1); face('pelt', (p, q, m), tuple(k*x for x in t)); face('pelt', (q, p, m), tuple(.8*k*x for x in t))
def peg(top_, foot_): top_, foot_ = V(top_), V((*foot_[:2], .06)); beam(top_, foot_, .025, .025, 'rope', ends=False); d = (foot_-top_).normalized(); crook(foot_-V((d.x, d.y, 0))*.03-V((0, 0, .08)), foot_+V((d.x*.1, d.y*.1, .16)), .03, 0)
def hold(*p, s=(.24, .38)): [loose(x, y, rnd.uniform(*s)) for x, y in p]         # stones on the lower edge
def cone_tent(r=1.75, h=2.45, n=5, door=.95, a0=-PI/2, hole=.1, long=.7, skip=(), open_=.62, sag=.1, side=1, skins_=True, size=1.15, raised=()):    # thin poles that meet at the top. raised: (angle, half width) where the edge is rolled up
    g0 = math.asin(door/2/r); S = lambda g: abs(math.sin((g-a0)*n/2+PI/2))
    def F(u, v):
        gap = g0*max(0, 1-v/open_)**.7; g = a0+gap+(math.tau-2*gap)*u; k = v*(1-hole); rr = (r+.06)*(1-k)*(1-sag*(1-S(g))*math.sin(PI*min(1, v*1.1))**.6)+.05; z = h*k
        for m, w in raised: d = abs((g-m+PI) % math.tau-PI); z = max(z, (1-v)*.75*max(0, 1-(d/w)**2)+z*.5*(d < w)+z*.5) if d < w else z
        return V((rr*math.cos(g), rr*math.sin(g), z))
    skins_ and skins_on(F, math.tau*r*.8, math.hypot(r, h)*.95, size, skip=skip)
    for i in range(n): g = a0+(i+.5)/n*math.tau; d = V((math.cos(g), math.sin(g), 0)); t = V((0, 0, h))-d*long*rnd.uniform(.35, .6)+V((0, 0, long*rnd.uniform(.5, 1.1))); m = V((0, 0, h-.02))+d*.05; crook(d*(r-.07), m, .045, 1, bend=.03); crook(m, t, .036, 2, bend=.02)
    tie((0, 0, h-.02), (0, 0, 1), .11)
    if skins_ and side: a, b = F(0 if side > 0 else 1, .0), F(0 if side > 0 else 1, open_*.96); d = V((side, -.1, 0)); flap(a+V((0, 0, .1)), b, a+d*.75+V((0, -.16, .75)))
    lay(0, .1, r*1.1, r*1.3, .2)
    return F
def ridge_tent(w=4, l=6, h=2.25, e=.62, ends=('door', 'flat'), out=(0, 0), bays=3, sag=.1, size=1.25, over=.6, open_=.72, door=1.1, side=1, skip={}, up=(), rise=0, bare=False, floor=True):
    """a tent with a pole along its top. It goes from front to back, and the front is at -l/2. e: the height of the low sides. ends: door, flat, open or none. out: how far each end goes out in a curve
    up: the sides (L, R) where the edge is rolled up. rise: how much higher the back is"""
    top_ = lambda y: h+rise*(y/l+.5)-.05*abs(math.sin(PI*(y/l+.5)*(bays-1))); q = math.hypot(w/2, h-e); k_ = e/(e+q)
    def prof(y, v, s, lo=0):            # a place on the side s at the height v
        H = top_(y); dip = sag*math.sin(PI*max(0, (v-k_)/(1-k_)))*(.45+.55*abs(math.sin(PI*(y/l+.5)*bays)))
        if v < k_: t = v/k_; return V((s*(w/2+.14-.2*t), y, max(e*t, lo)))
        t = (v-k_)/(1-k_); return V((s*((w/2-.06)*(1-t)-dip*.5), y, e+(H-e)*t-dip))
    if not bare:
        for s, n in ((1, 'R'), (-1, 'L')):
            F = lambda u, v: prof((-l/2-.07)+(l+.14)*(u if s > 0 else 1-u), (.34+.66*v if n in up else v), s); skins_on(F, l, e+q, size, foot=n not in up, skip=skip.get(n, ()))
            if n in up: c = skin_tone(); tube([F(k/5, 0)+V((s*.06, 0, -.02)) for k in range(6)], .1, 'pelt', (c, tuple(min(1, 1.1*k) for k in c)), 6); [tie(F(k, 0)+V((s*.06, 0, -.02)), (0, 1, 0), .1) for k in (.2, .5, .8)]
    for i, s in enumerate((-1, 1)):     # the two ends. Seen from outside, the left corner is at x = s*w/2
        kind, b = ends[i], out[i]; y = s*l/2; E = lambda t: prof(y, k_+(1-k_)*t, 1) ; X = lambda a: a*-s
        def foot(t): a = -math.cos(PI*t); return V((X(a*(w/2+.19)), y+s*(b*math.sin(PI*t)+.03), 0))
        def edge_(t): p = E(1-abs(2*t-1)); return V((X((1 if t > .5 else -1)*(p.x+.06*abs(2*t-1))), y, p.z))
        if kind == 'none' or bare: continue
        if kind == 'flat': skins_on(lambda u, v: foot(u).lerp(edge_(u), v)+V((0, s*.07*math.sin(PI*v), 0)), w+b, h*.8, size, skip=skip.get('FB'[i], ()))
        if kind in ('door', 'open'):
            dw = door/2/(w/2); d_ = lambda v: max(0, 1-v/open_)**.8*(.5*dw if kind == 'door' else .3)
            for half in (0, 1):
                def G_(u, v, half=half): g = .5-d_(v); t = u*g if not half else 1-(1-u)*g; tt = u*.5 if not half else .5+u*.5; return foot(t).lerp(edge_(tt), v)+V((0, s*.05*math.sin(PI*v), 0))
                skins_on(G_, w/2+b*.5, h*.8, size, skip=skip.get('FB'[i], ()) if half else ())
                if side and (half == 1) == (side > 0): c0 = 0 if half else 1; A, B = G_(c0, .03), G_(c0, open_*.97); flap(A+V((0, s*.05, .05)), B+V((0, s*.03, 0)), A+V((X(.72 if half else -.72), s*.28, .8)))
        if kind != 'none':
            H = top_(y)
            for a in (-1, 1): crook((a*(w/2-.2), y-s*.05, 0), V((0, y+s*.02, H-.06)), .05, 1, bend=.03); t = V((-a*over*rnd.uniform(.5, .8), y+s*.06, H+over*rnd.uniform(.6, 1))); crook((0, y+s*.04, H-.06), t, .04, 2, bend=.02)
            tie((0, y+s*.03, H-.05), (0, .2, 1), .09)
    if not bare:                        # one long skin lies over the top, below the pole
        m = round(l/.6)
        for i in range(m):
            A, B = [V((0, -l/2-.05+(l+.1)*q/m, top_(-l/2+l*q/m)+.045)) for q in (i, i+1)]; c = HAIR[0][0] if i % 4 else HAIR[1][0]; k = rnd.uniform(.9, 1.1)
            for a in (-1, 1): d = [V((a*(.2+rnd.uniform(-.03, .05)), 0, -.2*(h-e)/(w/2)+.03)) for _ in (0, 1)]; f = (A, A+d[0], B+d[1], B); face('pelt', f[::a], tuple(k*x for x in c), A, (0, 1, 0))
    n = bays-1; Y = [-l/2+l*i/n for i in range(n+1)] if n else [-l/2, l/2]; P = [(rnd.uniform(-.02, .02), y, top_(y)+.0) for y in Y]; P[0] = (0, -l/2-.35, top_(-l/2)+.01); P[-1] = (0, l/2+.3, top_(l/2)+.01); [crook(a, b, .05, 2, bend=.03) for a, b in zip(P, P[1:])]
    if bare or up:
        for s in (-1, 1): crook((s*(w/2-.1), -l/2-.1, e), (s*(w/2-.1), l/2+.1, e), .04, 2); [crook((s*(w/2-.1), y, 0), (s*(w/2-.1), y, e+.06), .04, 0) for y in Y]; [crook((s*(w/2-.1), y, e), (0, y, top_(y)-.05), .035, 0, bend=.03) for y in Y[1:-1]]
    floor and lay(0, 0, w*.82, l*.9)
    return prof
def sheet_tent(w, d, high, poles_, edge_=1.25, back=.3, size=1.3, open_=(.3, .75), walls='LRB', over=.25, skip=()):   # one wide, low sheet on poles that stand in rows. It hangs down between them. high: the height at v = 0, .5 and 1. poles_: x, y, height
    def z(x, y):
        v = (y+d/2)/d; a, b, c = high; base = a+(b-a)*min(1, v*2) if v < .5 else b+(c-b)*(v*2-1); base *= 1-.26*abs(2*x/w)**2.4; t = max([0]+[(p[2]-base)*math.exp(-(math.hypot(x-p[0], y-p[1])/.8)**1.5) for p in poles_]); return base-.12*math.sin(PI*v)+t
    T = lambda x, y: V((x, y, z(x, y))); skins_on(lambda u, v: T(-w/2+w*u, -d/2+d*v), w, d*1.06, size, foot=False, skip=skip)
    W_ = lambda a, b, out_: (lambda u, v: (lambda p: V((p.x+out_[0]*(1-v)*.3*math.sin(PI*u)**.5, p.y+out_[1]*(1-v)*.3*math.sin(PI*u)**.5, (p.z-.03)*v)))(T(*[a[i]+(b[i]-a[i])*(u*1.03-.015) for i in (0, 1)])))
    w2, d2 = w/2-.09, d/2-.09
    if 'R' in walls: skins_on(W_((w2, -d2), (w2, d2), (1, 0)), d, 1.2, size)
    if 'L' in walls: skins_on(W_((-w2, d2), (-w2, -d2), (-1, 0)), d, 1.2, size)
    if 'B' in walls: skins_on(W_((w2, d2), (-w2, d2), (0, 1)), w, .8, size)
    for a, b in ((0, open_[0]), (open_[1], 1)):
        if b-a > .05: skins_on(W_((-w2+2*w2*a, -d2), (-w2+2*w2*b, -d2), (0, -1)), w*(b-a), high[0], size)
    for x, y, h in poles_: p = z(x, y); crook((x, y, 0), (x+rnd.uniform(-.05, .05), y, p+over+.1*rnd.random()), .05, 2, bend=.03); tie((x, y, p+.0), (0, 0, 1), .07)
    return z
def tripod(x, y, h=1.5, load='water'):  # three short poles. A skin full of water hangs from them
    for g in (.4, 2.5, 4.6): d = V((math.cos(g), math.sin(g), 0)); crook(V((x, y, 0))+d*h*.38, V((x, y, h))-d*.14+V((0, 0, .16)), .035, 1, bend=.02)
    tie((x, y, h), (0, 0, 1), .07); beam((x, y, h), (x, y, h-.35), .03, .03, 'rope', ends=False); c = mix(HAIR[0]); loft('pelt', [ring(x, y, .05, h-1.02, 6), ring(x, y, .2, h-.9, 6, .2), ring(x, y, .17, h-.6, 6, .5), ring(x, y, .05, h-.36, 6)], [0, .03, .03, 0], (c, tuple(min(1, 1.2*k) for k in c)), bottom=True)
def embers(x, y, pot=True):             # a ring of stones, and a pot on three poles
    [loose(x+.48*math.cos(i/7*math.tau), y+.48*math.sin(i/7*math.tau), rnd.uniform(.2, .3)) for i in range(7)]; face('dark', ring(x, y, .44, .03, 7), (.9, .9, .9)); [crook((x-.3*math.cos(g), y-.3*math.sin(g), .08), (x+.3*math.cos(g), y+.3*math.sin(g), .16), .04, 0, bend=.02) for g in (.3, 1.5, 2.5)]
    [face('lit', [(x+.16*math.cos(g), y+.16*math.sin(g), .1), (x-.16*math.cos(g), y-.16*math.sin(g), .1), (x, y, rnd.uniform(.4, .55))][::s], (1, .75, .5)) for g in (0, 1.1, 2.2) for s in (1, -1)]
    if pot: [crook((x+.66*math.cos(g), y+.66*math.sin(g), 0), (x-.05*math.cos(g), y-.05*math.sin(g), 1.5), .03, 1, bend=.02) for g in (.4, 2.5, 4.6)]; beam((x, y, 1.42), (x, y, .98), .025, .025, 'rope', ends=False); loft('iron', [ring(x, y, .13, .58, 8), ring(x, y, .24, .74, 8), ring(x, y, .2, .98, 8)], tri=False, bottom=True)
def basket(x, y, z=0, r=.27, h=.4, full=None):     # grass, woven around and around
    c = mix(((.68, .62, .52), (.84, .78, .66))); k = tuple(.82*a for a in c); R_ = [(r*.8, 0), (r, h*.3), (r*1.05, h*.55), (r*.95, h*.8), (r, h)]
    for i, ((a, p), (b, q)) in enumerate(zip(R_, R_[1:])): loft('reeds', [ring(x, y, a, z+p, 8), ring(x, y, b, z+q, 8)], 0, ((c, c), (k, k))[i % 2], False, tri=False)
    face('shag' if full else 'dark', ring(x, y, r*.94, z+h*.86, 8), mix(full) if full else (.9, .9, .9)); full and loft('shag', [ring(x, y, r*.92, z+h*.86, 7), ring(x, y, r*.5, z+h*1.12, 7), ring(x, y, .03, z+h*1.2, 7)], [0, .02, 0], full)
def rolled(a, b, r=.17, mat='pelt'):    # a skin or a mat, rolled up and tied
    a, b = V(a), V(b); c = skin_tone() if mat == 'pelt' else mix(HAY); tube((a, a.lerp(b, .5), b), r, mat, (tuple(.9*k for k in c), c), 7); [tie(a.lerp(b, k), b-a, r) for k in (.22, .78)]
def blades(x, y, z=0, n=9, h=.6, r=.2, c=MEADOW, seeds=0):        # a bunch of grass
    for i in range(n): g = rnd.uniform(0, math.tau); p = V((x+r*rnd.random()*math.cos(g), y+r*rnd.random()*math.sin(g), z-.03)); w = V((-math.sin(g), math.cos(g), 0))*.028; k = h*rnd.uniform(.6, 1.1); m = p+V((math.cos(g)*k*.14, math.sin(g)*k*.14, k*.6)); t = p+V((math.cos(g)*k*.45, math.sin(g)*k*.45, k)); q = mix(c); [face('shag', f[::s], tuple(j*b for b in q), p, t-p) for f, j in (((p-w, p+w, m+w, m-w), .85), ((m-w, m+w, t), 1)) for s in (1, -1)]
def cart(x, y, ry=0, load='full', tip=0, bed_=(1.15, 2.0)):        # two wheels and two long poles. One or two people pull it. tip: how far the poles point up or down
    w, l = bed_; r = .5; z0 = r+.1
    def wheel_(s):
        X = s*(w/2+.14); R_ = lambda g, q: V((X, q*math.cos(g), r+q*math.sin(g))); n = 9; a0 = rnd.random()
        for i in range(n): a, b = [(j+a0)/n*math.tau for j in (i, i+1)]; beam(R_(a, r-.05), R_(b, r-.05), .07, .1, 'thorn', up=R_((a+b)/2, 1)-V((X, 0, r)), ends=False, t=tone(.72, .95))
        [beam(R_(g+a0, .05), R_(g+a0, r-.08), .045, .05, 'thorn', up=(1, 0, 0), ends=False) for g in [j/6*math.tau for j in range(6)]]; tube(((X-.1, 0, r), (X+.1, 0, r)), .085, 'bark', HAIR[0], 6)
    def body_():
        beam((-w/2-.12, 0, r), (w/2+.12, 0, r), .08, .09, 'bark'); n = round(w/.19); [crook((-w/2+w*(i+.5)/n, -l/2, z0+rnd.uniform(-.01, .02)), (-w/2+w*(i+.5)/n, l/2, z0), .062, 0, bend=.012) for i in range(n)]
        for s in (-1, 1): crook((s*w/2, l/2+.06, z0-.03), (s*(w/2-.08), -l/2-1.55, z0-.03), .055, 1, bend=.02); crook((s*(w/2), -l/2+.05, z0+.42), (s*w/2, l/2, z0+.42), .035, 1, bend=.02); [crook((s*w/2, q*l, z0-.05), (s*w/2, q*l, z0+.5), .032, 0, bend=.01) for q in (-.45, 0, .45)]
        crook((-w/2-.08, -l/2-1.4, z0), (w/2+.08, -l/2-1.4, z0), .045, 0, bend=.015); [beam((-w/2-.05, q*l, z0-.07), (w/2+.05, q*l, z0-.07), .07, .06, 'thorn') for q in (-.42, .42)]
        Z = z0+.05
        if load in ('full', 'half'):
            rolled((-.35, -.85, Z+.17), (-.33, .9, Z+.17), .19); rolled((.05, -.8, Z+.17), (.06, .85, Z+.17), .18); load == 'full' and (rolled((-.17, -.85, Z+.47), (-.15, .8, Z+.47), .17), rolled((.2, -.7, Z+.46), (.24, .9, Z+.44), .15, 'reeds'), [crook((.42+.07*(i % 2), -1.15+.1*i, Z+.06+.07*i), (.4, 1.3+.06*i, Z+.08+.07*i), .035, 1, bend=.02) for i in range(4)], [beam((-w/2, q, Z+.1), (-.2, q, Z+.68), .025, .025, 'rope', ends=False) or beam((-.2, q, Z+.68), (w/2, q, Z+.3), .025, .025, 'rope', ends=False) for q in (-.45, .5)])
        if load in ('half', 'goods'): basket(.36, -.55, Z); basket(.34, .1, Z, .24, .34, SEEDS); sack(.3, .6, Z-.02)
        if load == 'goods': sack(-.3, -.5, Z-.02); sack(-.28, .05, Z-.02); sack(-.3, .6, Z-.02); sack(0, .3, Z+.45)
    M = Matrix.Rotation(tip, 3, 'X'); moved(lambda: ([wheel_(s) for s in (-1, 1)], moved(lambda: moved(body_, (0, 0, -r)), (0, 0, r), M=M)), (x, y), ry)
def screen(*pts, h=1.15):               # skins on short poles against the wind
    for a, b in zip(pts, pts[1:]):
        a_, b_ = V((*a, 0)), V((*b, 0)); o = V((b_.y-a_.y, a_.x-b_.x, 0)).normalized(); skins_on(lambda u, v: a_.lerp(b_, u)+V((0, 0, .05+h*v-.1*math.sin(PI*u)*v))+o*(.1*math.sin(PI*u)*math.sin(PI*v)), (b_-a_).length, h, 1.2, foot=False)
    [crook((*p, 0), (p[0], p[1], h+.22), .042, 1, bend=.02) for p in pts]
def stretched(a, b, n=1):               # a skin that dries in a frame of four poles
    P = at(V((*a, 0)), V((*b, 0))-V((*a, 0)))[0]; l = (V((*b, 0))-V((*a, 0))).length/n
    for i in range(n+1): crook(P(i*l, 0, 0), P(i*l, 1.9, 0), .045, 1, bend=.02)
    [crook(P(-.2, z, 0), P(n*l+.2, z, 0), .04, 1, bend=.02) for z in (1.75, .32)]
    for i in range(n):
        m = P((i+.5)*l, 1.03, .02); c = skin_tone(); q = [(-.44, .1), (-.2, .2), (.2, .2), (.45, .08), (.33, .42), (.36, .68), (.46, .93), (.15, .86), (-.16, .87), (-.45, .95), (-.35, .66), (-.33, .4)]; Q = [P((i+.5)*l+a_*l*.78, .35+b_*1.35, rnd.uniform(-.02, .02)) for a_, b_ in q]
        for p_, r_ in zip(Q, Q[1:]+Q[:1]): k = rnd.uniform(.92, 1.04); [face('pelt', f, tuple(min(1, k*x) for x in c), None, P(1, 0)-P(0, 0)) for f in ((p_, r_, m), (r_, p_, m))]
        for j, e in ((0, P(i*l, .3)), (3, P((i+1)*l, .3)), (6, P((i+1)*l, 1.76)), (9, P(i*l, 1.76))): beam(Q[j], e, .02, .02, 'rope', ends=False)
def hill_of(x, y, r, h, lean_=(0, 0), n=13, k=7, grow=True, flat_=.3):   # the empty mound of the mound builder: hard, orange earth, with grass on it. The insects closed the small holes
    f1, f2, f3 = [rnd.uniform(0, 6) for _ in range(3)]; B = [rnd.uniform(-.09, .09) for _ in range(n)]; rings = []
    def at_(g, q, i=None): R_ = r*(flat_+(1-flat_)*(1-q)**1.15)*(1+.07*math.sin(q*13+f3))*(1 if q < .97 else .72)+(.06*r if q == 0 else 0); b = .15*math.sin(3*g+f1+q)+.1*math.sin(5*g+f2+q*3)+(B[i] if i is not None else 0); return V((x+lean_[0]*q*q+R_*(1+b*(1-.2*q))*math.cos(g), y+lean_[1]*q*q+R_*(1+b*(1-.2*q))*math.sin(g), h*q*(1+.1*math.sin(g+f1)*q)))
    for j in range(k+1): q = j/k; q = min(1, max(0, q+rnd.uniform(-.02, .02))) if 0 < j < k else q; rings.append([at_(i/n*math.tau+(.5*math.tau/n)*(j % 2), q, i) for i in range(n)])
    loft('mound', rings, [0]+[.045]*(k-1)+[.03], ((.74, .68, .62), (1, .97, .93)), ends=True)
    for _ in range(round(r*3.2)):      # a closed hole: a ring of earth, and a darker plug
        g, q = rnd.uniform(0, math.tau), rnd.uniform(.2, .8); c = at_(g, q); u = at_(g+.05, q)-c; u.normalize(); w = (at_(g, q+.05)-c).normalized(); m = u.cross(w).normalized(); z = rnd.uniform(.1, .17); O_ = [[c+m*e+(u*math.cos(a)+w*math.sin(a))*z*f for i in range(7) for a in [i/7*math.tau]] for e, f in ((-.1, 1.5), (.1, 1.05), (.04, .7))]
        loft('mound', O_, 0, ((.7, .62, .56), (.82, .76, .7)), False, tri=False); face('mound', O_[2], (.5, .42, .36))
    if grow:
        for g in (.3, 1.3, 2.4, 3.5, 4.6, 5.6): a = at_(g, .97); blades(a.x, a.y, a.z-.06, 7, .5, .12, rnd.choice((MEADOW, HAY)))
        for g in (.5, 1.3, 2.2, 3.3): a = at_(g, 0); blades(a.x, a.y, 0, 8, .7, .2, rnd.choice((MEADOW, HAY)))
        for _ in range(3): g, q = rnd.uniform(.2, 2.9), rnd.uniform(.3, .75); a = at_(g, q); blades(a.x, a.y, a.z-.02, 5, .4, .08, rnd.choice((MEADOW, HAY)))
    return rings
def grass_roof(a, b, c, d, rows=3, colors=(MEADOW, HAY, HAY), miss=()):        # mats of loose grass on a roof. a, b: the lower edge from left to right, c, d: the upper edge
    a, b, c, d = map(V, (a, b, c, d)); at_ = lambda s, k: a.lerp(b, s).lerp(d.lerp(c, s), k); n = (b-a).cross(d-a).normalized(); L = (b-a).length; nx = max(2, round(L/1.15))
    for j in range(rows):
        X = [(i+(rnd.uniform(-.2, .2) if 0 < i < nx else 0))/nx for i in range(nx+1)]
        for i in range(nx):
            if (j, i) in miss: continue
            k0, k1 = j/rows, min(1, (j+1)/rows+.06); t = mix(rnd.choice(colors)); N = 3; row = lambda k, e, w: [at_(X[i]-.01+(X[i+1]-X[i]+.02)*m/N, k+rnd.uniform(-.03, .03)*w)+n*rnd.uniform(*e) for m in range(N+1)]; fringe(row(k0, (.1, .17), 1), row(k1, (.02, .05), 0), t, n+V((0, 0, -.4)), (.1, .26) if j else (.16, .4))
    return at_
def drying(a, b, h=1.75, n=7):          # bunches of grass hang with their seeds down
    a, b = V((*a, h)), V((*b, h)); crook(a, b, .035, 1, bend=.02); u = b-a
    for i in range(n):
        p = a+u*((i+.5)/n); l = rnd.uniform(.5, .7); g = mix(MEADOW); tube((p, p-V((0, 0, l*.55)), p-V((0, 0, l))), .065, 'reeds', (tuple(.9*k for k in g), g), 5, taper=1.7); s = mix(SEEDS); q = p-V((0, 0, l*.95)); loft('shag', [ring(q.x, q.y, .03, q.z-.3, 6), ring(q.x, q.y, .15, q.z-.14, 6, rnd.random()), ring(q.x, q.y, .1, q.z+.03, 6)], [0, .03, .01], (tuple(.82*k for k in s), s)); tie(p-V((0, 0, .1)), (0, 0, 1), .07)
def seed_mat(x, y, w=1.5, l=1.9, ry=0, n=1):       # the seeds dry on a mat
    lay(x, y, w, l, ry); M = Matrix.Rotation(ry, 3, 'Z')
    for i in range(n): p = V((x, y, 0))+M @ V((rnd.uniform(-.1, .1), (i-(n-1)/2)*l/n*.9, 0)); r = min(w, l/n)*rnd.uniform(.34, .42); loft('shag', [ring(p.x, p.y, r, .05, 8, rnd.random()), ring(p.x, p.y, r*.6, .05+r*.32, 8, rnd.random()), ring(p.x, p.y, .03, .05+r*.48, 8)], [.05, .04, 0], SEEDS)
def small_tent(v):                      # one or two people
    if v == 0: cone_tent(1.75, 2.5, 6); hold((1.2, 1.45), (-1.75, .8), (-1.2, -1.5), (1.9, -.2), (.1, 1.95)); tripod(2.3, -1.7); basket(-1.05, -2.05)
    if v == 1:                          # in the hot hours, the edge is rolled up so that the wind goes through
        cone_tent(1.8, 2.95, 7, .9, long=1.0, raised=((.15, .75), (2.7, .6)), side=-1); [crook((1.8*math.cos(g), 1.8*math.sin(g), 0), (1.45*math.cos(g), 1.45*math.sin(g), .85), .035, 1) for g in (-.1, .45)]; rolled((-.4, .5, .18), (.5, .8, .18)); embers(-.5, -3.3, False); hold((.4, 1.95), (-.5, 1.9), (-1.35, -1.45))
    if v == 2:                          # this family leaves: half of the skins already lie on the cart
        cone_tent(1.75, 2.55, 7, .95, long=.8, skip={(j, i) for j in range(4) for i in (0, 1)}, side=0); cart(3.1, -.6, .25, 'half', .33); rolled((.5, -2.5, .17), (1.7, -2.2, .17)); rolled((.6, -2.15, .17), (1.6, -1.85, .17), .15, 'reeds'); hold((-1.8, .6), (-1.2, 1.5))
    if v == 3:                          # low, with a short way in and skins against the wind
        cone_tent(1.85, 2.1, 6, 1.0, side=0, long=.55); moved(lambda: ridge_tent(1.25, 1.35, 1.25, .2, ('door', 'none'), bays=2, over=.35, size=.9, door=.8, floor=False), (0, -2.1)); screen((-2.9, -2.4), (-2.95, -.9), (-2.3, .6)); embers(-1.7, -2.5, True); hold((1.5, 1.3), (-.6, 1.95), (2.0, -.1), (.9, -1.9))
def family_tent(v):                     # one family
    if v == 0: ridge_tent(4, 6, 2.3, .62, out=(0, .7)); cart(3.5, .6, .1, 'goods', .33); [peg((s*1.94, y, .62), (s*2.9, y-.05)) for s in (-1, 1) for y in (-2.9, 0, 2.9) if not (s > 0 and y > -1)]; hold((-2.2, -1.5), (-2.25, 1.4), (-1.4, 3.6), (.8, 3.85), (2.2, -1.6)); tripod(-1.7, -4.1)
    if v == 1:                          # wide and low: the sheet hangs between nine poles, and the front is open
        sheet_tent(6.2, 4.4, (1.55, 2.0, .75), [(x, y, h) for y, h in ((-2.15, 1.95), (.1, 2.5), (1.95, 1.2)) for x in (-2.5, 0, 2.5)], open_=(.3, .78)); lay(.3, -.4, 4.5, 3.0); [peg((x, -2.2, 1.85), (x*1.12, -3.9)) for x in (-2.5, 2.5)]; [peg((s*3.1, .1, 1.5), (s*4.4, .2)) for s in (-1, 1)]; rolled((-.6, .6, .2), (1.2, .7, .2)); basket(.9, -1.5, full=SEEDS); basket(1.5, -1.2); embers(.4, -3.8); hold((-3.5, -1.4), (3.5, 1.4), (-1.6, 2.6), (1.2, 2.6))
    if v == 2:                          # the cart holds the front of the tent, so the family needs fewer poles
        ridge_tent(3.9, 5.4, 1.75, .45, ('none', 'flat'), (0, 1.1), rise=.0, bays=3); cart(0, -3.1, 0, 'none', -1.02, (1.5, 1.7)); screen((-2.0, -2.75), (-.95, -3.0), h=1.15); [peg((s*1.9, y, .45), (s*2.8, y)) for s in (-1, 1) for y in (-1.2, 1.6)]; rolled((-3.1, -2.4, .18), (-2.9, -.9, .18)); basket(1.7, -3.5); basket(2.1, -3.1, 0, .24, .34, SEEDS); hold((2.1, .3), (-2.1, .2), (.9, 4.0), (-.9, 3.95))
    if v == 3:                          # both ends are round. One side is open to the air, and skins dry before it
        ridge_tent(4.1, 4.6, 2.4, .6, ('door', 'flat'), (1.0, 1.1), bays=3, up=('R',), side=-1, over=.75); stretched((3.6, -1.9), (4.1, .8), 2); hold((-2.3, -1), (-2.3, 1.1), (-1, 3.4), (1, 3.4), (-1.5, -3.0)); tripod(1.6, -4.1); rolled((.9, .2, .2), (1.0, 1.7, .2))
def joined_tents(v):                    # the parents came along. The corner keeps the wind off the fire
    if v == 0: moved(lambda: ridge_tent(4, 6, 2.3, .62, out=(0, .6)), (-2.1, .2)); moved(lambda: ridge_tent(3.4, 5.5, 2.05, .55, ('door', 'none'), side=-1, bays=4), (1.25, 1.0), PI/2); embers(1.7, -2.3); log = [(3.0, -2.6), (.9, -3.4)]; [rolled((x-.5, y, .16), (x+.5, y+.2, .16), .15) for x, y in log]; hold((-4.3, -1), (-4.3, 1.5), (1.2, 2.9), (3.1, 2.8), (-2.6, 4.0)); [peg((-4.05, y, .62), (-5.0, y)) for y in (-2.6, .3, 3.0)]
    if v == 1:                          # the round tent of the parents, with a low way between the two
        moved(lambda: cone_tent(1.9, 2.75, 7, side=-1, long=.8), (2.6, .5), -.35); moved(lambda: ridge_tent(3.9, 5.6, 2.25, .6, side=1), (-2.3, .2)); moved(lambda: ridge_tent(1.3, 1.9, 1.35, .35, ('none', 'none'), bays=2, size=1.0, floor=False), (.35, .9), PI/2); embers(.5, -2.5); tripod(2.4, -2.7); basket(-.0, -1.5); hold((-4.4, 0), (-4.4, 2), (2.9, 2.6), (4.5, 1.1)); cart(-5.6, -1.2, -.15, 'half', .33)
    if v == 2:                          # the two tents look at each other, and a wall of skins closes the side of the wind
        moved(lambda: ridge_tent(3.6, 5, 2.2, .55, out=(0, .8), side=-1), (-3.1, .6), .5); moved(lambda: ridge_tent(3.3, 4.2, 2.05, .5, out=(.3, .8), side=1), (3.1, .7), -.62); screen((-1.9, 2.6), (-.2, 3.1), (1.6, 2.7), h=1.35); embers(0, -.3); rolled((-.8, 1.2, .17), (.7, 1.4, .17)); basket(1.0, .9, full=SEEDS); stretched((-.5, -3.4), (.8, -3.6)); hold((-5.4, .6), (-4.6, 2.9), (5.2, .7), (4.6, 2.6))
    if v == 3:                          # a wide sheet, and a smaller tent at its side
        moved(lambda: (sheet_tent(5.6, 4, (1.5, 1.95, .7), [(x, y, h) for y, h in ((-1.95, 1.9), (.1, 2.4), (1.75, 1.15)) for x in (-2.2, .1, 2.3)], open_=(.0, .55)), lay(-.9, -.4, 2.8, 2.6)), (-1.2, .9)); moved(lambda: ridge_tent(3.2, 4.2, 2.0, .5, ('door', 'flat'), (0, .4)), (3.1, -.9)); embers(-.2, -3.0); [peg((-1.2+x, -1.1, 1.8), (-1.2+x*1.15, -2.7)) for x in (-2.2,)]; cart(-5.3, .6, PI-.1, 'goods', .33); hold((1.3, -2.6), (4.9, -1.4), (4.9, .6), (-3, 3.3), (0, 3.3)); tripod(1.0, -3.9)
def mound_tent(v):                      # an empty mound is warm inside, so people sleep in it in the deep night
    def mouth_(y, w=.95, h=1.2, x=0): face('dark', [(x-w/2, y, 0), (x+w/2, y, 0), (x+w*.42, y+.05, h*.75), (x, y+.1, h), (x-w*.42, y+.05, h*.75)], (.8, .8, .8))
    if v == 0: hill_of(0, 2.1, 1.75, 3.3, (.15, .2)); hill_of(-1.45, 2.9, .75, 1.35, grow=False); hill_of(1.5, 1.6, .6, .9, grow=False); moved(lambda: ridge_tent(3.4, 4.2, 2.1, .55, ('door', 'none'), bays=3), (0, -.5)); hold((-1.9, -1.6), (-1.95, .1), (1.95, -.4)); tripod(2.3, -2.5); basket(-1.3, -3.1); blades(-2.3, 2.2, 0, 10, .8)
    if v == 1:                          # a tall one and its small ones. The tent leans on it, with half of a circle
        hill_of(-.2, 1.2, 1.65, 4.1, (-.3, .1), k=9, flat_=.24); hill_of(1.35, 1.9, .8, 2.1, (.1, 0)); hill_of(-1.6, .6, .55, 1.1, grow=False)
        g = lambda u: PI+PI*u; F = lambda s: (lambda u, v: (lambda a, d: V((-.2+(2.4-1.3*v)*math.cos(a), .7+(3.0-2.05*v)*math.sin(a), 2.15*v-.12*math.sin(PI*v)*abs(math.sin(a*3)))))(PI+(PI*.5-.2*max(0, 1-v/.72))*u if s < 0 else 1.5*PI+.2*max(0, 1-v/.72)+(PI*.5-.2*max(0, 1-v/.72))*u, 0)); [skins_on(F(s), 3.6, 2.9, 1.15) for s in (-1, 1)]; flap(F(1)(0, .03), F(1)(0, .69), F(1)(0, .03)+V((.75, -.15, .8)))
        for a in (PI+.25, PI+.95, 1.5*PI-.28, 1.5*PI+.28, math.tau-.95, math.tau-.25): p, q = V((-.2+2.3*math.cos(a), .7+2.9*math.sin(a), 0)), V((-.2+.85*math.cos(a), .7+.62*math.sin(a), 2.2)); crook(p, q+(q-p)*.16, .045, 2, bend=.02)
        lay(-.2, -.9, 2.4, 1.8); embers(1.9, -2.7, False); hold((-2.3, -.9), (1.5, -1.7), (2.1, -.5), (-1.3, -1.9)); rolled((-2.9, -1.9, .17), (-2.5, -.7, .17))
    if v == 2:                          # people made the mouth larger and closed it with a skin. The tent stands at its side
        hill_of(-1.5, .9, 1.8, 3.0, (-.1, .25)); hill_of(-3.0, .3, .7, 1.5); mouth_(-1.18, 1.05, 1.35, -1.55); [crook((-1.55+a*.58, -1.3, 0), (-1.55+a*.42, -1.05, 1.45), .05, 1) for a in (-1, 1)]; crook((-2.2, -1.1, 1.42), (-.9, -1.08, 1.45), .05, 1); skins_on(lambda u, w: V((-2.0+.55*u, -1.28+.16*w, .05+1.35*w)), .6, 1.3, 1.2, foot=False); moved(lambda: ridge_tent(3.3, 3.8, 2.05, .5, ('door', 'flat'), (0, .5), side=-1), (2.1, .4), -.15); embers(-.3, -2.9); basket(-2.7, -1.5); basket(-3.1, -1.2, 0, .22, .3, SEEDS); hold((3.9, -.6), (4.1, 1.3), (2.3, 3.0), (.2, 1.5))
    if v == 3:                          # the top of an old mound fell in. Skins cover the hole, and the tent goes around the front
        R_ = hill_of(0, 1.6, 1.95, 1.95, flat_=.5, k=6, grow=False); [blades(1.9*math.cos(g), 1.6+1.9*math.sin(g), .0, 9, .7, .2, c) for g, c in ((.4, HAY), (1.2, MEADOW), (2.5, HAY), (3.0, MEADOW))]; moved(lambda: cone_tent(1.18, .6, 6, .01, side=0, long=.4, hole=.14, size=.9), (0, 1.6, 1.88)); [loose(1.02*math.cos(g), 1.6+1.02*math.sin(g), .3, 1.97) for g in (-.4, .5, 1.5, 2.3, 3.4, 4.4)]; [loose(x, y, s) for x, y, s in ((2.4, .9, .5), (2.7, 1.3, .3), (-2.4, .6, .4))]; moved(lambda: ridge_tent(3.5, 3.6, 1.95, .55, ('door', 'none'), (.5, 0), bays=3), (0, -.8)); cart(3.6, -1.0, .2, 'full', .33); hold((-2.0, -1.8), (-2.0, -.3), (1.95, -1.7)); embers(-2.2, -3.6, False)
def seed_tent(v):                       # the seeds of the grass dry below a long roof of grass mats. Then the family leaves, before the grass burns
    def posts(xs, y, h): [crook((x, y, 0), (x+rnd.uniform(-.06, .06), y, h+.18), .05, 2, bend=.03) for x in xs]; crook((xs[0]-.3, y, h), (xs[-1]+.3, y, h), .045, 3, bend=.03)
    if v == 0: X = (-4.3, -1.45, 1.45, 4.3); posts(X, -3.9, 1.75); posts(X, -1.2, 2.5); grass_roof((-4.7, -4.25, 1.78), (4.7, -4.25, 1.78), (4.7, -.9, 2.62), (-4.7, -.9, 2.62), 3); drying((-4.2, -2.6), (-1.5, -2.5), 1.95, 6); drying((1.5, -2.5), (4.2, -2.6), 1.95, 6); seed_mat(-3, -2.6, 1.4, 2.2, PI/2, 2); seed_mat(3, -2.7, 1.4, 2.2, PI/2, 2); moved(lambda: ridge_tent(4, 4.6, 2.3, .6, out=(0, .6)), (0, 1.9)); basket(1.2, -3.2, full=SEEDS); basket(.8, -4.4); hold((-2.3, 1), (2.3, 1.5), (-1, 4.8))
    if v == 1:                          # a roof with two sides. People beat the grass below it
        X = (-4.2, -1.4, 1.4, 4.2); posts(X, -2.6, 2.55); posts(X, -4.1, 1.55); posts(X, -1.1, 1.55); grass_roof((-4.6, -4.5, 1.5), (4.6, -4.5, 1.5), (4.6, -2.6, 2.66), (-4.6, -2.6, 2.66), 2); grass_roof((4.6, -.7, 1.5), (-4.6, -.7, 1.5), (-4.6, -2.6, 2.66), (4.6, -2.6, 2.66), 2); tube([(-4.7+9.4*i/8, -2.6, 2.74+rnd.uniform(-.03, .03)) for i in range(9)], .13, 'reeds', HAY, 6); seed_mat(-2.8, -2.7, 1.7, 2.4, PI/2, 1); seed_mat(2.8, -2.6, 1.6, 2.4, PI/2, 2); [sack(x, y) for x, y in ((-.4, -3.3), (.3, -3.5), (.1, -2.9))]; moved(lambda: cone_tent(2.1, 2.9, 7, 1.0, long=.9), (-.4, 1.9)); moved(lambda: cone_tent(1.5, 2.2, 5, .8, long=.6, side=-1), (3.1, 1.4), .3); hold((-2.4, 2.6), (1.5, 3.2), (4.5, 1.9))
    if v == 2:                          # the long roof has a bend, so that it follows the wind. The grass on it is still green
        for s, a in ((-1, .3), (1, -.3)): moved(lambda: (posts((-2.0, 0, 2.1), -1.35, 1.55), posts((-2.0, 0, 2.1), 1.3, 2.35), grass_roof((-2.5, -1.7, 1.52), (2.5, -1.7, 1.52), (2.5, 1.65, 2.5), (-2.5, 1.65, 2.5), 3, (MEADOW, MEADOW, HAY)), drying((-1.9, -.1), (2.0, .0), 1.75, 8), seed_mat(.1, .0, 1.3, 2.6, PI/2, 2)), (s*2.45, -2.4), a)
        moved(lambda: ridge_tent(3.8, 5.0, 2.2, .55, ('door', 'flat'), (.6, .7), side=-1, over=.8), (0, 2.6)); hold((-2.2, 1.6), (-2.2, 3.6), (2.2, 2.6), (.6, 5.9)); basket(-.5, -3.6); tripod(3.8, .9)
    if v == 3:                          # the dry season comes. Half of the roof is already bare, and the seeds lie on the cart
        X = (-4.2, -1.4, 1.4, 4.2); posts(X, -3.7, 1.7); posts(X, -1.1, 2.4); [crook((x, -3.9, 1.76), (x, -.9, 2.5), .035, 1, bend=.03) for x in (-3.9, -2.8, -1.4, 0, 1.4, 2.8, 3.9)]; grass_roof((-4.6, -4.1, 1.74), (4.6, -4.1, 1.74), (4.6, -.8, 2.56), (-4.6, -.8, 2.56), 3, (HAY,), {(j, i) for j in range(3) for i in range(4-j % 2, 8)}); moved(lambda: ridge_tent(3.8, 4.4, 2.2, .55, side=-1), (-1.6, 2.0)); cart(3.1, -2.8, PI-.25, 'goods', .33); [rolled((1.4, y, .17), (3.2, y+.1, .17), .17, 'reeds') for y in (-.3, .1)]; rolled((1.5, -.1, .46), (3.1, 0, .46), .16, 'reeds'); seed_mat(-2.8, -2.4, 1.5, 2.2, PI/2, 2); sack(-.9, -2.8); sack(-.5, -2.3); drying((-4.0, -2.4), (-1.6, -2.3), 1.9, 5); hold((-3.8, 1), (-3.8, 3), (.5, 2.7))
# ---------- The towns at the strongholds. Grey stone, wall to wall against the cold wind, with the workshop below
MAKE['grey'] = lambda: piled(('#999c9e', '#878c91', '#a6a8a8', '#7b8187', '#a19c92', '#b0b2b0', '#8f9397', '#99917f'), .36, 7, 'grey', (.34, .45, .6, .75, .95), '#b4b1a8', 2.5)
MAKE['slates'] = lambda: flag('#717b87', moss=2.1); MAKE['cutgrey'] = lambda: rock('#a9abaa'); MAKE['oldwood'] = lambda: wood('#62544a', '#74675c'); MAKE['ore'] = lambda: rock('#8a5a48'); MAKE['coal'] = lambda: plain('#3a3a3d', .08, 1.2)
GREY = dict(lump=.05, cells=1.8, deep=.42, edge=.05, proud=8); GO = dict(mat='painted', frame='cutgrey'); GW = dict(mat='painted', frame='oldwood'); GD = dict(mat='painted', frame='cutgrey', step='cutgrey', n=4); STOREY = 2.55      # the height of the lower floor
def slate_tone(): k = rnd.random(); c = tone(.68, 1, .01); return tuple(a*b for a, b in zip(c, (.98, .95, .88) if k < .08 else (.9, .95, .9) if k < .16 else (.9, .94, 1) if k < .4 else (1, 1, 1)))
def grey(x0, y0, x1, y1, h, z=0, **k): return body(x0, y0, x1, y1, h, 'grey', z=z, **{**GREY, **k})
def grey_foot(w, hi=(.34, .6)):         # large, cut stones at the foot of a wall
    k = -.06
    while k < w.w:
        q = min(rnd.uniform(.8, 1.5), w.w+.06-k)
        if q > .2 and not any(z < .2 and x-.15 < k+q and k < x+a+.15 for x, z, a, b, _ in w.holes): box('cutgrey', w.P(k+q/2, 0, .04), (q-.025, .34, rnd.uniform(*hi)), w.M, tone(.74, .94), ('bottom', 'back'))
        k += q
def grey_up(S, skip=''): [(S[k].build(), S[k].o.z < .1 and grey_foot(S[k])) for k in S if k not in skip]
def edges(h, *pts, z=0): corners(h, *pts, mat='cutgrey', z=z)
SLATE = dict(mat='slates', tint=slate_tone, size=(1.0, .62), row=.67, th=.08)
def grey_roof(x0, y0, x1, y1, h, rise, ry=0, over=.16, eave=.26, crest='', walls='ab', top_=True, gab={}, **k):
    """a steep roof of slates. ry: 1 when the ridge goes from front to back. a: the left or front end, b: the other end
    crest: the ends where the wall goes up above the slates, so that the wind cannot get below them"""
    w, d = (y1-y0, x1-x0) if ry else (x1-x0, y1-y0); M = Matrix.Rotation(PI/2*ry, 3, 'Z'); c = V(((x0+x1)/2, (y0+y1)/2, h)); P = lambda x, y, z: c+M @ V((x, y, z)); m = rise/(d/2); e = {q: -.3 if q in crest else over if q in walls else 0 for q in 'ab'}; a, b = -w/2-e['a'], w/2+e['b']; run = d/2+eave
    for s in (-1, 1): q = [P(x, s*y, z) for x, y, z in ((a, run, rise-run*m), (b, run, rise-run*m), (b, 0, rise), (a, 0, rise))]; flags(*(q if s < 0 else [q[1], q[0], q[3], q[2]]), **{**SLATE, **k})
    top_ and crown(P(a, 0, rise), P(b, 0, rise), .46, .22, .7, 'cutgrey', lambda: tone(.7, .92))
    for q, s in (('a', -1), ('b', 1)):
        if q in walls: gable_wall(P(s*w/2, -s*d/2, 0), M @ V((0, s, 0)), d, rise, 'grey'); gab.get(q) and in_gable(*at(P(s*w/2, -s*d/2, 0), M @ V((0, s, 0)))[:2], d, rise, gab[q], q in crest)
        if q in walls and q not in crest: [beam(P(s*(w/2-.06), t*(d/2+.1), -.1*m-.03), P(s*(w/2-.06), 0, rise-.03), .3, .2, 'cutgrey', t=tone(.7, .85)) for t in (-1, 1)]     # a strip of stone closes the joint below the slates
        if q in crest:
            x = s*(w/2-.17)
            for t in (-1, 1): up = M @ V((0, t*rise, d/2)).normalized(); stone_beam('cutgrey', P(x, t*(d/2+.2), .24-.2*m), P(x, t*.02, rise+.26), .44, .5, up, .9, .025, t=(.8, 1)); box('cutgrey', P(x, t*(d/2+.1), -.22), (.5, .42, .36), M, tone(.8, 1))
            box('cutgrey', P(x, 0, rise+.06), (.5, .5, .62), M, tone(.85, 1))
def grey_hip(x0, y0, x1, y1, h, rise, long=0, over=.3, **k):   # four sides. long: the length of the ridge, from left to right
    cx, cy = (x0+x1)/2, (y0+y1)/2; w, d = (x1-x0)/2, (y1-y0)/2; m = rise/d; z = h-over*m; A, B, C, D = (x0-over, y0-over, z), (x1+over, y0-over, z), (x1+over, y1+over, z), (x0-over, y1+over, z); l, r = V((cx-max(long, .04)/2, cy, h+rise)), V((cx+max(long, .04)/2, cy, h+rise)); k = {**SLATE, **k}; e = V((0, .02, 0))
    flags(A, B, r, l, **k); flags(C, D, l, r, **k); flags(B, C, r+e, r-e, **k); flags(D, A, l-e, l+e, **k)
    for p, t in ((A, l), (B, r), (C, r), (D, l)):
        p = V(p); q = t-p; n = round(q.length/.62)
        for i in range(n): beam(p+q*(i+.03)/n+V((0, 0, .15)), p+q*(i+1.02)/n+V((0, 0, .13)), .3, .09, 'slates', t=slate_tone())
    crown(l-V((.3, 0, .02)), r+V((.3, 0, -.02)), .5, .24, .7, 'cutgrey', lambda: tone(.7, .92))
def flue(x, y, z0, z1, w=.85, d=None, hat='lean', foot=None):    # a thick chimney. Two slabs lean on each other above it, so that the wind does not push the smoke back
    d = d or w
    if foot: loft('grey', [rect(x, y, w*1.5, d*1.5, z0), rect(x, y, w*1.5, d*1.5, foot), rect(x, y, w, d, foot+.5)], tri=False, t=(.84, 1), top=False); z0 = foot+.45
    loft('grey', [rect(x, y, w, d, z0), rect(x, y, w*.93, d*.93, z1)], tri=False, t=(.84, .98), top=False); box('cutgrey', (x, y, z1-.03), (w*1.16, d*1.16, .2), None, tone(.72, .88)); box('dark', (x, y, z1+.165), (w*.62, d*.62, .014), t=(1, 1, 1))
    if hat == 'lean':
        for s in (-1, 1): a, b = (x+s*w*.52, z1+.16), (x+s*.0, z1+.16+w*.62); f = lambda o: [V((a[0], y-d*.5, a[1]))+o, V((a[0], y+d*.5, a[1]))+o, V((b[0], y+d*.5, b[1]))+o, V((b[0], y-d*.5, b[1]))+o]; n = V((s*.62, 0, .52)).normalized()*.08; A, B = f(n), f(V((0, 0, 0))); c = slate_tone(); q = A if s > 0 else A[::-1]; face('slates', q, c); face('slates', B[::-1] if s > 0 else B, tuple(.6*v for v in c)); [face('slates', g, tuple(.8*v for v in c)) for i in range(4) for g in ((B[i], B[(i+1) % 4], A[(i+1) % 4], A[i]),) for g in (g if s > 0 else g[::-1],)]
    elif hat == 'pots': [loft('ore', [ring(x+a*w*.24, y, .15, z1+.15, 8), ring(x+a*w*.24, y, .12, z1+.62, 8), ring(x+a*w*.24, y, .16, z1+.68, 8)], tri=False, t=(.7, .85)) for a in (-1, 1)]
def slope_wall(P, x0, x1, h, e=1.25, top_=.14, ends=(1, 1), n=None):     # a thick wall that leans on the house and takes the wind
    n = n or max(2, round((x1-x0)/1.5)); R_ = 4; o = P(x0, 0, e); G = [[P(x0+(x1-x0)*i/n, h*j/R_, e+(top_-e)*(j/R_)**.8+(rnd.uniform(-.05, .05) if 0 < i < n and 0 < j < R_ else 0)) for i in range(n+1)] for j in range(R_+1)]; u = P(1, 0, 0)-P(0, 0, 0)
    for a, b in zip(G, G[1:]):
        for i in range(n):
            for f in ((a[i], a[i+1], b[i+1]), (a[i], b[i+1], b[i])) if rnd.random() < .5 else ((a[i], a[i+1], b[i]), (a[i+1], b[i+1], b[i])): face('grey', f, tone(.82, 1, .01), o, u)
    for k, i in ((0, 0), (1, n)):
        if ends[k]: L = [g[i] for g in G]; B = [P((x0, x1)[k], h*j/R_, 0) for j in range(R_+1)]; [face('grey', f if k else f[::-1], (.86, .86, .86), B[0], P(0, 0, 1)-P(0, 0, 0)) for j in range(R_) for f in ((L[j], B[j], B[j+1], L[j+1]),)]
    a = P(x0-.05, h+.02, top_*.5); b = P(x1+.05, h+.02, top_*.5); stone_beam('cutgrey', a, b, top_+.36, .2, long=.9, j=.02, t=(.78, .98))
    k = x0
    while k < x1-.1: q = min(rnd.uniform(.7, 1.2), x1-k); box('cutgrey', P(k+q/2, 0, e-.02), (q-.03, .34, rnd.uniform(.35, .62)), at(P(0, 0), u)[1], tone(.72, .92), ('bottom', 'back')); k += q
# decoration. Large wood is far away, so all of it is short pieces, and the color keeps the wood dry
MAKE['painted'] = lambda: wood('#ddd6c8', '#c0b5a5')
RED, BLUE, GREEN, OCHRE = (.58, .31, .26), (.4, .51, .59), (.44, .53, .43), (.78, .61, .39)
def dressed(make, *looks):              # looks: for each house, how dark the grey of its corners and openings is, and the color of its wood
    def made(v):
        grey_, color = looks[v]; old = dict(BAND); BAND.update({q: old['cutgrey'] for q in ('white', 'dim', 'boulder')}, plank=old['oldwood'], bark=old['oldwood']); make(v); BAND.clear(); BAND.update(old)
        k = dict(woodlight=(.72, .84, 1), wood=(.84, .94, 1), door=(.66, .82, 1), crag=(.9, .925, .96), dim=(.74, .76, .8), painted=color, cutgrey=(grey_, grey_*1.01, grey_*1.03)); L = PARTS[NOW[0]]; L[:] = [(P, uv, m, tuple(min(1, a*b) for a, b in zip(t, k[m])) if m in k else t) for P, uv, m, t in L]
    return made
def lozenge(P, M, x, z, n=2, s=.3, mats=('white', 'dim')):     # a pattern of square stones
    for i in range(-n, n+1):
        for j in range(-n, n+1):
            if abs(i)+abs(j) <= n: box(mats[(abs(i)+abs(j)) % len(mats)], P(x+i*s, z+(j-.5)*s, .03), (s-.025, .14, s-.025), M, tone(.84, 1), ('back',))
def course(q, z, h=.26, mats=('dim', 'white'), step=.46):      # a row of light and dark grey stones. It stops at doors and windows
    n = round(q.w/step) | 1; g = q.w/n
    for i in range(n):
        if not any(a-.3 < g*(i+.5) < a+c+.3 and b-.3 < z+h/2 < b+d+.3 for a, b, c, d, _ in q.holes): box(mats[i % 2], q.P(g*(i+.5), z, .035), (g-.02, .14+.05*(i % 2), h), q.M, tone(.84, 1), ('back',))
def lying(P, w, z0, z1, holes=(), m=0, e=.05):  # painted boards that lie on each other. m: how steep the sides of a gable are
    Z = sorted({z0, z1, *(z for _, b, _, d, _ in holes for z in (b, b+d) if z0 < z < z1)}); Z = [a+(b-a)*i/n for a, b in zip(Z, Z[1:]) for n in (max(1, round((b-a)/.27)),) for i in range(n)]+[z1]
    for a, b in zip(Z, Z[1:]):
        l = lambda z: z/m if m else 0; X = [None, *(v for q in sorted((x, x+c) for x, y, c, d, _ in holes if y < (a+b)/2 < y+d) for v in q), None]; k = tone(.74, 1); u0 = rnd.uniform(0, 12)
        for c, d in zip(X[::2], X[1::2]):
            q = [(l(a) if c is None else c, a, e+.03), (w-l(a) if d is None else d, a, e+.03), (w-l(b) if d is None else d, b, e), (l(b) if c is None else c, b, e)]; face('painted', [P(*g) for g in q], k, P(0, 0), None, u0); face('painted', [P(q[0][0], a, e-.03), P(q[1][0], a, e-.03), P(*q[1]), P(*q[0])], tuple(.45*g for g in k))
def in_gable(P, M, w, rise, kind, below=False):
    m = rise/(w/2)
    if kind == 'boards': lying(P, w, 0, rise, m=m, e=.006 if below else .05); beam(P(0, .02, .07), P(w, .02, .07), .16, .2, 'oldwood')
    if kind == 'stones': lozenge(P, M, w/2, rise*.36, 2, min(.34, w*.065))
def boarded(q, z):                       # the lower part of a wall is stone. Above the height z it has painted boards
    H_ = q.h; up = [h for h in q.holes if h[1] > z-.2]; q.holes[:] = [h for h in q.holes if h[1] <= z-.2]
    if z > .1: q.h = z; q.build(); q.o.z < .1 and grey_foot(q); q.h = H_
    U = Side(q.o+V((0, 0, z)), q.u, q.w, H_-z, 'grey', deep=.3, proud=0); U.holes = [(a, b-z, c, d, f) for a, b, c, d, f in up]; U.build(); P, w, h = U.P, U.w, U.h; lying(P, w, .1, h-.1, U.holes)
    for a, b, c, d in [(-.06, e, w+.06, e) for e in (.08, h-.08)]+[(e, .1, e, h-.1) for e in (.07, w-.07)]: beam(P(a, b, .04), P(c, d, .04), .15, .2, 'oldwood', t=tone(.7, .95))
    n = round(w/.62); [box('oldwood', P(w*(i+.5)/n, -.16, .06), (.15, .26, .17), U.M, tone(.6, .85), ('back',)) for i in range(n)] if z > .1 else 0
def lamp(P, x, z, l=.5):                # a lantern on an arm of iron
    beam(P(x, z, 0), P(x, z, l+.06), .045, .05, 'iron'); beam(P(x, z-.32, .02), P(x, z-.02, l*.6), .035, .035, 'iron'); o = P(x, z, l); c = o-V((0, 0, .52)); beam(o, c+V((0, 0, .44)), .025, .025, 'iron', ends=False)
    loft('lit', [rect(c.x, c.y, .17, .17, c.z+.03), rect(c.x, c.y, .23, .23, c.z+.3)], tri=False, t=(.95, 1), top=False); loft('iron', [rect(c.x, c.y, .32, .32, c.z+.29), rect(c.x, c.y, .06, .06, c.z+.46)], tri=False, t=(.8, 1), bottom=True); box('iron', (c.x, c.y, c.z-.02), (.21, .21, .05)); [beam((c.x+a*.09, c.y+b*.09, c.z), (c.x+a*.125, c.y+b*.125, c.z+.3), .03, .03, 'iron', ends=False) for a in (-1, 1) for b in (-1, 1)]
def sign(P, x, z, kind, l=.95):         # the sign of a workshop: a painted board with a thing of iron on it
    beam(P(x, z, 0), P(x, z, l+.08), .055, .06, 'iron'); beam(P(x, z+.38, .02), P(x, z+.02, l*.75), .035, .035, 'iron'); c = l*.57; u = P(x+1, z)-P(x, z); [beam(P(x, z, c+a*.22), P(x, z-.12, c+a*.22), .025, .025, 'iron', ends=False) for a in (-1, 1)]
    Q = lambda a, b, k: P(x, z-.46+b, c+a)+u*k; O = [(-.34, .34), (-.34, -.2), (0, -.36), (.34, -.2), (.34, .34)]; shapes = dict(anvil=[[(-.12, -.18), (.12, -.18), (.07, 0), (-.07, 0)], [(-.14, 0), (.14, 0), (.24, .14), (-.26, .14)]], sword=[[(-.035, -.05), (0, -.27), (.035, -.05), (.035, .1), (-.035, .1)], [(-.15, .1), (.15, .1), (.15, .15), (-.15, .15)], [(-.03, .15), (.03, .15), (.03, .27), (-.03, .27)]], shield=[[(-.19, .2), (-.19, -.02), (0, -.22), (.19, -.02), (.19, .2)]], boot=[[(-.12, -.18), (.2, -.18), (.16, -.06), (-.12, -.04)], [(-.12, -.04), (.03, -.05), (.05, .22), (-.12, .22)]], scale=[[(-.24, .13), (.24, .13), (.24, .17), (-.24, .17)], [(-.02, -.2), (.02, -.2), (.02, .24), (-.02, .24)], [(-.28, -.06), (-.2, -.12), (-.13, -.06)], [(.13, -.06), (.2, -.12), (.28, -.06)], [(-.215, -.06), (-.195, -.06), (-.195, .13), (-.215, .13)], [(.195, -.06), (.215, -.06), (.215, .13), (.195, .13)]])[kind]
    for s_ in (1, -1):
        f = lambda G, k: [Q(a, b, s_*k) for a, b in G]; turn = lambda q: q if (q[1]-q[0]).cross(q[2]-q[1]).dot(u)*s_ > 0 else q[::-1]; face('painted', turn(f(O, .035)), tone(.9, 1)); [face('steel', turn(f(G, .05)), tone(.8, 1)) for G in shapes]
    for a, b in zip(O, O[1:]+O[:1]): face('oldwood', [Q(*a, .035), Q(*a, -.035), Q(*b, -.035), Q(*b, .035)], (.8, .8, .8)); face('oldwood', [Q(*b, .035), Q(*b, -.035), Q(*a, -.035), Q(*a, .035)], (.8, .8, .8))
def shield(P, x, z, s=.42):      # an old shield on the wall
    O = [(-1, 1), (-1, -.1), (0, -1.25), (1, -.1), (1, 1)]; C = P(x, z, .2); rim_ = [P(x+a*s, z+b*s, .09) for a, b in O]; in_ = [P(x+a*s*.78, z+b*s*.78, .15) for a, b in O]; back = [P(x+a*s, z+b*s, 0) for a, b in O]
    for i in range(5): j = (i+1) % 5; face('steel', [rim_[i], rim_[j], in_[j], in_[i]], tone(.6, .8)); face('painted', [in_[i], in_[j], C], tone(.85, 1)); face('steel', [back[i], back[j], rim_[j], rim_[i]], (.5, .5, .5))
def oriel(q, x, z, w=1.5, h=1.45, d=.55):       # a small bay of wood. The light comes in from three sides
    P, M = q.P, q.M; q.holes.append((x-w/2+.1, z+.1, w-.2, h-.2, 'dark')); [beam(P(x+a*w*.36, z-.62, .0), P(x+a*w*.36, z-.08, d*.85), .13, .15, 'oldwood') for a in (-1, 1)]; box('oldwood', P(x, z-.1, d/2), (w+.12, d+.08, .13), M, tone(.75, .95)); n = 5
    [box('painted', P(x-w/2+w*(i+.5)/n, z+.03, d-.05), (w/n-.015, .07, .46), M, tone(.82, 1), ('bottom',)) for i in range(n)]; [box('painted', P(x+a*(w/2-.04), z+.03, d/2), (.07, d-.06, .46), M, tone(.75, .95), ('bottom',)) for a in (-1, 1)]
    zs = z+.5; face('dark', [P(x-w/2+.04, zs, d-.12), P(x+w/2-.04, zs, d-.12), P(x+w/2-.04, z+h, d-.12), P(x-w/2+.04, z+h, d-.12)], (1.0, 1, 1)); [face('dark', [P(x+a*(w/2-.1), zs, 0), P(x+a*(w/2-.1), zs, d-.1), P(x+a*(w/2-.1), z+h, d-.1), P(x+a*(w/2-.1), z+h, 0)][::-a], (1, 1, 1)) for a in (-1, 1)]
    for c in (zs, z+h): beam(P(x-w/2-.05, c, d-.04), P(x+w/2+.05, c, d-.04), .14, .11, 'oldwood'); [beam(P(x+a*(w/2-.04), c, 0), P(x+a*(w/2-.04), c, d), .12, .11, 'oldwood') for a in (-1, 1)]
    [beam(P(x+a*(w/2-.05), zs, d-.05), P(x+a*(w/2-.05), z+h, d-.05), .11, .11, 'oldwood') for a in (-1, -.34, .34, 1)]; beam(P(x-w/2, zs+(z+h-zs)*.6, d-.08), P(x+w/2, zs+(z+h-zs)*.6, d-.08), .05, .05, 'painted'); flap_(P, x, z+h+.05, w+.34, d+.2, .5)
def flap_(P, x, z, w, d, rise):         # a small roof of three slates
    n = max(2, round(w/.62))
    for i in range(n):
        a, b = x-w/2+w*i/n+.008, x-w/2+w*(i+1)/n-.008; e = rnd.uniform(0, .1); q = [P(a, z-.02, d+e), P(b, z-.02, d+rnd.uniform(0, .1)), P(b, z+rise, .02), P(a, z+rise, .02)]; t = slate_tone(); low = [p-V((0, 0, .08)) for p in q]; face('slates', q, t); face('slates', low[::-1], tuple(.5*c for c in t)); [face('slates', [low[i_], low[j_], q[j_], q[i_]], tuple(.75*c for c in t)) for i_, j_ in ((0, 1), (1, 2), (3, 0))]
    beam(P(x-w/2, z+rise+.03, .05), P(x+w/2, z+rise+.03, .05), .14, .12, 'cutgrey')
def hood_(P, x, z, w=1.5, d=.75):       # a small roof above a door
    [(beam(P(x+a*(w/2-.16), z-.5, .03), P(x+a*(w/2-.16), z-.04, d*.8), .1, .1, 'oldwood'), beam(P(x+a*(w/2-.16), z-.06, 0), P(x+a*(w/2-.16), z-.06, d), .1, .12, 'oldwood')) for a in (-1, 1)]; flap_(P, x, z+.02, w, d, .4)
def vane(x, y, z, a=.5):                # it shows the wind
    beam((x, y, z), (x, y, z+1.1), .05, .05, 'iron'); u = V((math.cos(a), math.sin(a), 0)); c = V((x, y, z+.92)); beam(c-u*.34, c+u*.36, .04, .05, 'iron'); n = u.cross(V((0, 0, 1)))
    for G in ([(.3, -.13), (.58, 0), (.3, .13)], [(-.52, -.16), (-.26, -.03), (-.26, .03), (-.52, .16)]):
        for s_ in (1, -1): face('iron', [c+u*p+V((0, 0, q))+n*s_*.01 for p, q in G][::s_], (1, 1, 1))
def prop(P, x, h, w=.75, e=1.0): buttress(P, x, 'grey', [(h*.5, e), (h, e*.55)], w)            # a short wall that holds another one
def shop(x0, x1, y0, top, r, spring, deep=2.6, n=1, back='grey'):        # open arches on the street, and the warm room behind them. Returns the wall at the back
    arcade(x0, x1, y0, y0+.5, top, n, r, spring, 'grey', 'cutgrey'); yb = y0+deep; c = (.5, .47, .44); [face('grey', q, c, q[0], (0, 1, 0)) for q in ([(x0+.25, y0+.4, 0), (x0+.25, yb, 0), (x0+.25, yb, top), (x0+.25, y0+.4, top)], [(x1-.25, yb, 0), (x1-.25, y0+.4, 0), (x1-.25, y0+.4, top), (x1-.25, yb, top)])]
    face('grey', [(x0, y0, .03), (x1, y0, .03), (x1, yb, .03), (x0, yb, .03)], (.55, .53, .5)); face('oldwood', [(x0, yb, top-.03), (x1, yb, top-.03), (x1, y0+.4, top-.03), (x0, y0+.4, top-.03)], (.5, .5, .5), None, (1, 0, 0)); [beam((x, y0+.4, top-.14), (x, yb, top-.14), .17, .2, 'oldwood', t=(.6, .6, .6)) for x in np.linspace(x0+.5, x1-.5, max(2, round((x1-x0)/.9)))]
    return Side((x0, yb, 0), (1, 0, 0), x1-x0, top, back, t=(.5, .6))
def hearth(x, y, w=1.3, d=.9, top=2.5, ry=0):   # the fire of a smith, below a hood of stone
    def make():
        box('cutgrey', (0, 0, 0), (w, d, .75), None, tone(.6, .75)); face('coal', rect(0, 0, w*.8, d*.75, .765), (1, 1, 1)); [face('lit', [(p+.2*math.cos(g), q+.2*math.sin(g), .77), (p-.2*math.cos(g), q-.2*math.sin(g), .77), (p, q, .77+rnd.uniform(.3, .5))][::s], (1, .72, .45)) for p, q in ((-.22, 0), (.12, .1), (.3, -.08)) for g in (0, 1.2, 2.3) for s in (1, -1)]; face('lit', rect(0, 0, w*.5, d*.42, .775), (1, .55, .3))
        loft('grey', [rect(0, 0, w*1.05, d*1.05, 1.65), rect(0, 0, w*.55, d*.6, top)], tri=False, t=(.55, .7), top=False); loft('cutgrey', [rect(0, 0, w*1.12, d*1.12, 1.5), rect(0, 0, w*1.12, d*1.12, 1.68)], tri=False, t=(.6, .75), bottom=True); [box('cutgrey', (a*w*.48, b*d*.44, .7), (.16, .16, .85), None, tone(.6, .7)) for a in (-1, 1) for b in (-1, 1)]
    moved(make, (x, y), ry)
def anvil(x, y, ry=0):
    def make(): box('cutgrey', (0, 0, 0), (.5, .42, .5), None, tone(.7, .85)); box('iron', (0, 0, .5), (.3, .2, .12), t=(.9, .9, .9)); box('iron', (0, 0, .62), (.58, .2, .15), t=(1, 1, 1)); beam((.28, 0, .7), (.56, 0, .72), .15, .12, 'iron', taper=.3); beam((-.1, -.02, .8), (.18, .04, .8), .035, .035, 'oldwood'); box('iron', (-.14, -.03, .77), (.1, .2, .09))
    moved(make, (x, y), ry)
def lumps(x, y, r=.7, h=.6, mat='ore', n=9):   # a heap of ore or coal
    loft(mat, [ring(x, y, r, 0, 9, rnd.random()), ring(x, y, r*.68, h*.5, 9, rnd.random()), ring(x, y, r*.2, h, 9)], [.06, .09, .03], t=(.66, .95)); k = loose_of(mat)
    for i in range(n): g = rnd.uniform(0, math.tau); q = rnd.uniform(.7, 1.25)*r; k(x+q*math.cos(g), y+q*math.sin(g), rnd.uniform(.14, .3))
def loose_of(mat):
    def make(x, y, s=.3, z=0): n = 5; a = rnd.random(); k = s*.62; loft(mat, [ring(x, y, k, z, n, a), ring(x, y, k*.95, z+s*.35, n, a+.3), ring(x, y, k*.4, z+s*.62, n, a+.5)], [s*.08]*3, t=(.66, 1), ends=True)
    return make
def grinder(x, y, ry=0):                # a round stone that sharpens blades, in a frame above its water
    def make(): wheel((0, 0, .72), (1, 0, 0), .46, .16); [beam((a*.24, b*.42, 0), (a*.24, 0, .8), .08, .1, 'oldwood') for a in (-1, 1) for b in (-1, 1)]; [beam((a*.24, -.45, .3), (a*.24, .45, .3), .07, .08, 'oldwood') for a in (-1, 1)]; beam((-.4, 0, .72), (.46, 0, .72), .06, .06, 'iron'); beam((.46, 0, .74), (.46, .22, .62), .04, .05, 'iron'); box('oldwood', (0, 0, .1), (.34, .8, .2)); box('pool', (0, 0, .3), (.26, .7, .012))
    moved(make, (x, y), ry)
def bars(P, x, e=.1, n=6, h=1.9):       # bars of iron that lean on a wall
    for i in range(n): a = x+.11*i; beam(P(a+rnd.uniform(-.06, .06), 0, e+.4), P(a, h*rnd.uniform(.8, 1.05), e), .05, .05, 'steel', t=tone(.45, .7))
def breast(x, y, ry=0, z=0):            # a breastplate on its wooden stand, ready for the stronghold
    def make():
        beam((0, 0, 0), (0, 0, 1.45), .08, .08, 'oldwood'); [beam((-.3*a, -.3*b, .04), (.3*a, .3*b, .04), .07, .07, 'oldwood') for a, b in ((1, 0), (0, 1))]; beam((-.34, 0, 1.36), (.34, 0, 1.36), .06, .06, 'oldwood'); R_ = lambda w, d, h: [V((w*math.cos(g), d*math.sin(g)-(.05 if abs(g+PI/2) < .1 else 0), h)) for g in [i/8*math.tau-PI/2 for i in range(8)]]
        loft('steel', [R_(.2, .15, .84), R_(.19, .15, .95), R_(.27, .2, 1.18), R_(.25, .17, 1.38), R_(.12, .1, 1.46)], tri=False, t=(.45, .62)); [loft('steel', [ring(a*.31, 0, .12, 1.22, 7), ring(a*.3, 0, .13, 1.34, 7), ring(a*.24, 0, .05, 1.43, 7)], tri=False, t=(.42, .6)) for a in (-1, 1)]
    moved(make, (x, y, z), ry)
MAKE['steel'] = lambda: plain('#a9afb5', .05, 1.2)
def bench_of(x, y, l=1.6, ry=0, tools=True):    # a table for work on two stones
    def make():
        [box('cutgrey', (a*l*.34, 0, 0), (.22, .5, .62), None, tone(.75, .9)) for a in (-1, 1)]; box('oldwood', (0, 0, .62), (l, .6, .1), None, tone(.85, 1))
        if tools: beam((-l*.3, .05, .75), (-l*.05, -.08, .75), .035, .035, 'plank'); box('iron', (-l*.32, .06, .72), (.1, .18, .08)); beam((.1, .1, .74), (.5, .12, .74), .05, .02, 'steel'); beam((l*.22, -.14, .74), (l*.42, -.02, .74), .04, .03, 'iron')
    moved(make, (x, y), ry)
def leather(a, b, h=1.9, n=3):          # skins for belts and straps
    a_, b_ = V((*a, 0)), V((*b, 0)); P = at(a_, b_-a_)[0]; l = (b_-a_).length; [beam(P(k*l, 0), P(k*l, h+.15), .09, .09, 'oldwood') for k in (0, 1)]; beam(P(-.15, h), P(l+.15, h), .07, .07, 'oldwood'); [skin(P, l*(i+.5)/n, h-1.3, l/n*.8, 1.28) for i in range(n)]
def iron_door(S, x, w=1.5, h=2.1, open_=False):    # a door of two leaves with bands of iron
    S.holes.append((x-w/2, 0, w, h, 'dark')); P, M = S.P, S.M; kw = dict(strips=(.14, .5, .86), strip='iron'); boards(P, M, x-w/4, .04, w/2-.03, h-.06, -.1, 'oldwood', 3, **kw); boards(P, M, x+w*.75+.16 if open_ else x+w/4, .05, w/2-.03, h-.08, .1 if open_ else -.1, 'oldwood', 3, **kw)
    bar(P, x-w/2-.34, x+w/2+.34, h+.17, h=.34, d=.3, mat='cutgrey'); [beam(P(x+a*(w/2+.11), 0, .03), P(x+a*(w/2+.11), h, .03), .24, .2, 'cutgrey') for a in (-1, 1)]; box('cutgrey', P(x, 0, .32), (w+.6, .7, .1), M, tone(.7, .85))
def closed(S, x, z, w=.6, h=.7):        # a window that people closed with stone
    P = S.P; bar(P, x-w/2-.2, x+w/2+.2, z+h+.1, mat='cutgrey'); bar(P, x-w/2-.14, x+w/2+.14, z-.07, h=.14, mat='cutgrey'); [box('cutgrey', P(x-w/2+w*(i+.5)/2, z+h*j/3, -.01), (w/2-.02, .12, h/3-.02), S.M, tone(.62, .86)) for i in range(2) for j in range(3)]
def grate(P, x, z, w=.6, h=.8): [beam(P(x-w/2+w*(i+.5)/3, z, .03), P(x-w/2+w*(i+.5)/3, z+h, .03), .035, .035, 'iron') for i in range(3)]; [beam(P(x-w/2, z+h*k, .03), P(x+w/2, z+h*k, .03), .03, .03, 'iron') for k in (.33, .67)]
def belt(S, z, ks='FRBL'):              # a row of cut stone around the house
    for k in ks: w = S[k]; stone_beam('cutgrey', w.P(-.08, z, .04), w.P(w.w+.08, z, .04), .2, .2, long=1.7, j=.015, core=False, t=(.84, 1))
def scale_of(x, y, ry=0):               # the scale of the trader: ore on one side, weights on the other
    def make():
        beam((0, 0, 0), (0, 0, 2.15), .13, .13, 'oldwood'); [beam((a*.5, 0, .05), (0, 0, .6), .09, .09, 'oldwood') for a in (-1, 1)]; box('oldwood', (0, 0, 0), (1.3, .3, .08)); L, R_ = V((-.85, -.02, 1.98)), V((.85, -.02, 2.16)); beam(L, R_, .07, .09, 'iron')
        for p, full in ((L, 1), (R_, 0)): q = p-V((0, 0, 1.15)); [beam(p, q+V((.3*math.cos(g), .3*math.sin(g), 0)), .018, .018, 'rope', ends=False) for g in (.5, 2.6, 4.7)]; loft('iron', [ring(q.x, q.y, .22, q.z-.07, 9), ring(q.x, q.y, .36, q.z, 9)], tri=False, bottom=True); loose_of('ore')(q.x, q.y, .42, q.z) if full else [box('steel', (q.x+a, q.y, q.z), (.14, .14, b), t=(.7, .7, .7)) for a, b in ((-.1, .2), (.1, .14))]
    moved(make, (x, y), ry)
def ore_cart(x, y, ry=0, load='ore'):   # a cart with two wheels of boards
    def make():
        for s in (-1, 1): R_ = lambda k, e: [V((s*(.56+e), k*math.cos(i/12*math.tau), .5+k*math.sin(i/12*math.tau))) for i in range(12)]; A, B = R_(.5, .05), R_(.5, -.05); face('oldwood', A if s > 0 else A[::-1], tone(.8, 1)); face('oldwood', B[::-1] if s > 0 else B, tone(.6, .8)); [face('iron', f if s > 0 else f[::-1], (1, 1, 1)) for i in range(12) for f in ((A[(i+1) % 12], A[i], B[i], B[(i+1) % 12]),)]
        beam((-.7, 0, .5), (.7, 0, .5), .09, .09, 'iron'); box('oldwood', (0, 0, .58), (.96, 1.7, .09)); [beam((a*.46, -.85, .84), (a*.46, .85, .84), .06, .36, 'oldwood') for a in (-1, 1)]; [beam((-.46, b*.83, .82), (.46, b*.83, .82), .06, .32, 'oldwood') for b in (-1, 1)]; [beam((a*.4, -.8, .6), (a*.34, -2.15, .5), .07, .08, 'oldwood') for a in (-1, 1)]; beam((-.5, -2.1, .52), (.5, -2.1, .52), .06, .06, 'oldwood'); beam((0, -1.5, .5), (0, -1.5, 0), .07, .07, 'oldwood')
        loft(load, [rect(0, 0, .86, 1.58, .68, 2, 3), rect(0, 0, .7, 1.3, .95, 2, 3), rect(0, 0, .2, .5, 1.16, 2, 3)], [0, .07, .03], t=(.66, .95)); [loose_of(load)(rnd.uniform(-.25, .25), rnd.uniform(-.5, .5), .3, rnd.uniform(.9, 1.0)) for _ in range(5)]
    moved(make, (x, y), ry)
def gap_house(v):                       # a gap between two houses lets the wind in, so somebody closes it
    w, d, H, R_ = ((3.5, 9.0, 5.0, 2.3), (3.7, 8.6, 5.2, 0), (3.4, 9.2, 4.9, 2.5), (3.6, 8.8, 4.7, 0))[v]; X, Y = w/2, d/2
    S = grey(-X, -Y, X, Y, H); F, R, B, L = [S[k] for k in 'FRBL']
    if v == 0:                          # the narrow side is on the street, and the walls go up above the slates
        F.door(1.05, .95, 1.95, **GD); F.window(2.55, 1.15, .5, .6, shut='r', **GO); F.window(w/2, STOREY+.8, .55, .7, shut='lr', **GO); B.door(2.4, .95, 1.9, **GD); B.window(1.0, STOREY+.8, .5, .6, shut='l', **GO); closed(R, 5.2, STOREY+.9)
        course(F, STOREY+.02); course(B, STOREY+.02); grey_up(S); grey_roof(-X, -Y, X, Y, H, R_, 1, crest='ab', gab=dict(a='stones')); sign(F.P, .3, STOREY+1.0, 'shield'); lamp(F.P, 1.85, 2.5); flue(-X+.6, 1.6, H+.5, H+R_+1.3, .85, 1.0); edges(H-.3, (-X, -Y, 1, 1), (X, -Y, -1, 1)); seat(.95, -Y-.45, 1.1, 0, 0, 'cutgrey'); breast(1.55, -Y-1.3, .3)
    if v == 1:                          # the way to the yards behind goes through the house
        for f, y in ((F, -Y), (B, Y)): f.holes.append((.55, 0, 2.3, 2.25, 'dark'))
        F.window(1.0, STOREY+.9, .5, .65, shut='l', **GO); F.window(2.7, STOREY+.9, .5, .65, shut='r', **GO); B.window(w/2, STOREY+.9, .55, .65, shut='lr', **GO); grey_up(S, 'FB')
        U = [Side(o, u, w, H-STOREY-.15, 'grey', **{**GREY, 'proud': 4}) for o, u in (((-X, -Y, STOREY+.15), (1, 0, 0)), ((X, Y, STOREY+.15), (-1, 0, 0)))]
        for q, s in zip(U, (F, B)): q.holes = [(a, z-STOREY-.15, b, c, f) for a, z, b, c, f in s.holes if z > 1]; q.build()
        for y0, y1 in ((-Y, -Y+.5), (Y-.5, Y)): arcade(-X, X, y0, y1, STOREY+.15, 1, 1.12, 1.3, 'grey', 'cutgrey')
        for a in (-1, 1): q = [(a*(X-.3), -Y+.4, 0), (a*(X-.3), Y-.4, 0), (a*(X-.3), Y-.4, STOREY+.1), (a*(X-.3), -Y+.4, STOREY+.1)]; face('grey', q[::-1] if a > 0 else q, (.55, .55, .55), q[0], (0, 1, 0))
        face('oldwood', [(-X, Y-.4, STOREY+.1), (X, Y-.4, STOREY+.1), (X, -Y+.4, STOREY+.1), (-X, -Y+.4, STOREY+.1)], (.45, .45, .45)); face('cutgrey', [(-1.3, -Y-.5, .03), (1.3, -Y-.5, .03), (1.3, -Y+.3, .03), (X-.3, -Y+.3, .03), (X-.3, Y-.3, .03), (1.3, Y-.3, .03), (1.3, Y+.5, .03), (-1.3, Y+.5, .03), (-1.3, Y-.3, .03), (-X+.3, Y-.3, .03), (-X+.3, -Y+.3, .03), (-1.3, -Y+.3, .03)], (.7, .7, .7)); [beam((-X+.3, y, STOREY), (X-.3, y, STOREY), .2, .2, 'oldwood', t=(.55, .55, .55)) for y in np.linspace(-Y+1, Y-1, 7)]
        grey_roof(-X, -Y, X, Y, H, 2.4, 1, crest='', over=.25, gab=dict(a='boards', b='boards')); lamp(F.P, .35, 2.9); lamp(B.P, .35, 2.9); [shield(F.P, w/2, STOREY+1.25, .3)]; hatch(F.P, F.M, w/2, H+.5, .6, .75, 'oldwood'); flue(.95, .4, H+.8, H+3.6, .8); edges(H-.3, (-X, -Y, 1, 1), (X, -Y, -1, 1), z=1.3); [box('cutgrey', (a*1.35, -Y-.25, 0), (.34, .4, .75), None, tone(.7, .9)) for a in (-1, 1)]
    if v == 2:                          # a stair on the street goes to the family, because the whole lower floor is a workshop
        F.door(2.3, .85, 1.85, z=STOREY-.1, step=None, **GW); F.window(.85, STOREY+.75, .5, .65, shut='l', **GW); iron_door(F, .95, 1.1, 2.0); B.window(w/2, STOREY+.8, .5, .6, shut='lr', **GO); B.door(1.0, .9, 1.9, **GD)
        hood_(F.P, 2.3, STOREY+1.9, 1.4, .8); grey_up(S); lamp(F.P, 1.42, STOREY+1.7); stair_grey(F.P, F.M, 6.2, STOREY-.1, -1, 1.0); grey_roof(-X, -Y, X, Y, H, R_, 1, crest='a', gab=dict(a='boards')); flue(-.7, 2.2, H+.8, H+R_+1.2, .8, hat='pots'); flue(.9, -1.2, H+.8, H+R_+.9, .7); edges(H-.3, (-X, -Y, 1, 1), (X, -Y, -1, 1)); cask(-1.9, -Y-.5, 0, .32); grinder(-.9, -Y-1.9, .4)
    if v == 3:                          # the roof has one side. It leans on the higher house next to it, and water runs away from that house
        hi = H+2.6; F.door(2.6, .95, 1.95, **GD); F.window(1.05, 1.15, .5, .6, shut='l', **GO); oriel(F, 1.5, STOREY+.55, 1.7); B.door(1.2, .9, 1.9, **GD); B.window(2.3, STOREY+.8, .5, .6, **GO); closed(R, 3.0, STOREY+.9); R.window(6.2, STOREY+.8, .45, .55, shut='r', **GO)
        course(F, .9, .24); course(B, STOREY, .24); hood_(F.P, 2.6, 2.3, 1.4); sign(F.P, 3.35, STOREY+.9, 'boot'); grey_up(S); W_ = Side((-X, Y, H), (0, -1, 0), d, hi-H, 'grey', **GREY); W_.build(); [face('grey', f, tone(.9, 1), f[0], u) for f, u in (([V((-X, -Y, H)), V((X, -Y, H)), V((-X, -Y, hi))], (1, 0, 0)), ([V((X, Y, H)), V((-X, Y, H)), V((-X, Y, hi))], (-1, 0, 0)))]
        m = 2.6/w; flags((X+.3, -Y-.1, H-.3*m), (X+.3, Y+.1, H-.3*m), (-X+.1, Y+.1, hi-.1*m), (-X+.1, -Y-.1, hi-.1*m), **SLATE); stone_beam('cutgrey', (-X+.06, -Y-.12, hi+.1), (-X+.06, Y+.12, hi+.1), .5, .34, long=.9, t=(.75, .95)); flue(-.9, 1.9, H+1.4, hi+1.2, .85, 1.1); edges(H-.3, (-X, -Y, 1, 1), (X, -Y, -1, 1)); leather((X+1.2, -2.6), (X+1.2, .6)); bench_of(-.75, -Y-.6, 1.3)
def stair_grey(P, M, x0, z, s=1, d=1.05, tread=.28): # a stair of grey stone on the street. Returns the place of the door
    n = round(z/.22); u = P(1, 0, 0)-P(0, 0, 0); e_ = P(0, 0, 1)-P(0, 0, 0); o = P(x0, 0, d); X = [x0+s*tread*i for i in range(n)]+[x0+s*(tread*(n-1)+1.3)]
    for i in range(n):
        a, b = X[i], X[i+1]; h = z*(i+1)/n-.08; q = [P(a, 0, d), P(b, 0, d), P(b, h, d), P(a, h, d)]; face('grey', q if s > 0 else q[::-1], (.95, .95, .95), o, u); f = [P(a, 0, 0), P(a, 0, d), P(a, h, d), P(a, h, 0)]; face('grey', f if s > 0 else f[::-1], (.8, .8, .8), o, e_); g = [P(b, 0, 0), P(a, 0, 0), P(a, h, 0), P(b, h, 0)]; face('grey', g if s > 0 else g[::-1], (.8, .8, .8), o, u)
        box('cutgrey', P((a+b)/2, h, d/2+.02), (abs(b-a)+.05, d+.06, .09), M, tone(.72, .95), ('bottom',))
    q = [P(X[-1], 0, d), P(X[-1], 0, 0), P(X[-1], z-.08, 0), P(X[-1], z-.08, d)]; face('grey', q if s > 0 else q[::-1], (.9, .9, .9), o, e_); return x0+s*(tread*(n-1)+.64)
def work_house(v):                      # the workshop is below, and the family lives above its heat
    w, d, H, R_ = ((5.0, 9.0, 5.3, 2.7), (6.2, 7.4, 5.2, 3.3), (5.2, 8.8, 5.3, 2.8), (5.0, 8.4, 5.3, 2.7))[v]; X, Y = w/2, d/2; S = grey(-X, -Y, X, Y, H); F, R, B, L = [S[k] for k in 'FRBL']
    def front(xa, xb, r, spring, deep=2.7, low=lambda q: None, shut='lr', ws=(.5,), n=1, boards_=False, more=lambda U: None):    # the arch takes the front from xa to xb. The rest is a wall with the door of the family
        I = shop(xa, xb, -Y, STOREY+.15, r, spring, deep, n); I.build(); q = Side((-X, -Y, 0), (1, 0, 0), xa+X, STOREY+.15, 'grey', **{**GREY, 'proud': 3}) if xa > -X+.1 else Side((xb, -Y, 0), (1, 0, 0), X-xb, STOREY+.15, 'grey', **{**GREY, 'proud': 3})
        if q.w > .1: low(q); q.build(); grey_foot(q)
        U = Side((-X, -Y, STOREY+.15), (1, 0, 0), w, H-STOREY-.15, 'grey', **{**GREY, 'proud': 6}); [U.window(w*a, .8, .55, .7, shut=shut, **(GW if boards_ else GO)) for a in ws]; more(U); boarded(U, 0) if boards_ else U.build(); return I, U
    B.door(1.3, .95, 1.95, **GD); B.window(w-1.5, 1.15, .5, .6, shut='r', **GO); [B.window(w*a, STOREY+.95, .55, .7, shut='lr', **GO) for a in (.3, .72)]
    if v == 0:                          # a smith makes breastplates
        front(-.9, X, 1.25, 1.1, 3.0, lambda q: q.door(.85, .9, 1.95, **GD), ws=(.28, .72), more=lambda U: (course(U, .0), course(U, 1.9, .22))); grey_up(S, 'F'); grey_roof(-X, -Y, X, Y, H, R_, 1, crest='ab', gab=dict(a='boards')); sign(F.P, 1.45, STOREY+.95, 'shield'); lamp(F.P, 4.6, 2.5); hearth(1.5, -Y+2.3, 1.2, .85, STOREY+.1); anvil(.1, -Y+1.3, .3); flue(1.5, -Y+2.5, H+.9, H+R_+1.5, 1.0, 1.1); closed(R, 6.2, STOREY+.9); R.window(2.4, STOREY+.9, .5, .6, shut='r', **GO); breast(-.35, -Y-1.0, .2); breast(-1.25, -Y-1.2, -.15); bars(F.P, 4.35, .1, 4)
    if v == 1:                          # the long side is on the street. Two families use one chimney
        front(-X, .7, 1.1, 1.15, 2.6, lambda q: q.door(1.2, .95, 1.95, **GD), ws=(.14, .42), more=lambda U: oriel(U, 4.6, .42, 1.8)); grey_up(S, 'F'); grey_roof(-X, -Y, X, Y, H, R_, 0, crest='ab', gab=dict(a='boards', b='boards')); hood_(F.P, 5.0, 2.32, 1.5, .7); lamp(F.P, 3.95, 2.4); sign(F.P, .2, STOREY+1.1, 'boot'); flue(-X+.55, .3, H+1.6, H+R_+1.1, .9, 1.5, hat='pots'); flue(X-.55, -.2, H+1.6, H+R_+.9, .85, 1.1); bench_of(-1.3, -Y+.9, 1.8); leather((-X-.1, -Y-1.5), (-X+2.3, -Y-1.7), 1.9, 2); cask(.3, -Y-.5); [edges(H-.3, (a*X, -Y, -a, 1)) for a in (-1, 1)]
    if v == 2:                          # the family goes up by the stair at the side, and the whole front is open
        R.door(6.3, .95, 1.95, z=STOREY, step=None, **GO); R.window(2.0, STOREY+.95, .5, .65, shut='l', **GO); R.window(7.8, 1.1, .5, .55, **GO); front(-X, X, .92, 1.25, 2.6, ws=(.25, .75), n=2, boards_=True); lamp(F.P, X, 2.45, .7); sign(F.P, .2, 2.5, 'sword'); vane(0, -Y+.4, H+R_+.2); grey_up(S, 'F'); stair_grey(R.P, R.M, 9.0-5.6, STOREY, 1, 1.05, .245); grey_roof(-X, -Y, X, Y, H, R_, 1, crest='b', over=.3, gab=dict(a='boards')); hatch(F.P, F.M, X, H+.5, .8, .95, 'oldwood'); hoist(F.P, X, H+1.75, 1.3, 1.5, 'crate'); flue(-1.2, 1.4, H+1.0, H+R_+1.2, .95); bench_of(-1.3, -Y+1.0, 1.5); grinder(1.2, -Y+.9); grinder(1.6, -Y-1.2, .5); crate(-1.9, -Y-.8, 0, .7, .2)
    if v == 3:                          # one large door, and a low kitchen behind the house
        iron_door(F, 1.9, 1.9, 2.2, True); F.window(4.2, 1.15, .55, .65, shut='r', **GO); oriel(F, 2.5, STOREY+.55, 1.9); R.window(4.0, STOREY+.9, .5, .6, shut='lr', **GO); S['B'].holes[:] = [q for q in S['B'].holes if q[1] > 2]
        T = grey(-X+.4, Y, X-.6, Y+3.0, 2.3); T['R'].door(1.4, .9, 1.9, **GD); T['B'].window(2, 1.0, .5, .6, shut='l', **GO); course(F, STOREY-.02, .24); course(S['B'], 4.6, .24); [shield(F.P, x, STOREY+1.2, .3) for x in (1.1, 3.9)]; lamp(F.P, 3.45, 2.5); grey_up(S); grey_up(T, 'F'); grey_roof(-X, -Y, X, Y, H, R_, 1, crest='a', gab=dict(a='stones', b='boards')); m = .55; flags((X-.35, Y+3.3, 2.3-.3*m), (-X+.15, Y+3.3, 2.3-.3*m), (-X+.15, Y, 2.3+3*m), (X-.35, Y, 2.3+3*m), **SLATE); [face('grey', f if a > 0 else f[::-1], tone(.9, 1), f[0], (0, 1, 0)) for a, x in ((1, X-.6), (-1, -X+.4)) for f in ([V((x, Y, 2.3)), V((x, Y+3, 2.3)), V((x, Y, 2.3+3*m))],)]
        flue(.9, Y-.6, H+1.4, H+R_+1.3, 1.0, .9); prop(F.P, .28, 3.6, .6, .8); prop(F.P, w-.28, 3.6, .6, .8); lumps(X+1.0, -2.6, .65, .5, 'coal', 6); goods(-.1, -Y-.7, 'b'); breast(.95, -Y-1.2, .1); wood_pile(-X-.7, 1.4, 4, 3, .9, PI/2, 'oldwood', .12)
    edges(STOREY if v == 2 else H-.3, (-X, -Y, 1, 1), (X, -Y, -1, 1)) if v != 1 else None
BIGGER = dict(size=(1.2, .7), row=.76)
def smithy(v):                          # low and wide. Sparks burn an upper floor, and the two chimneys carry the short beams of the roof
    X, Y, H = ((4.5, 4.5, 3.2), (4.7, 4.3, 3.1), (4.6, 4.4, 2.9), (4.5, 4.6, 3.2))[v]; S = grey(-X, -Y, X, Y, H); F, R, B, L = [S[k] for k in 'FRBL']
    B.door(2.0, 1.0, 1.95, **GD); B.window(4.6, 1.3, .55, .65, shut='lr', **GO); B.window(7.0, 1.3, .55, .65, shut='l', **GO); R.window(5.9, 1.3, .55, .65, shut='r', **GO); L.window(2.6, 1.3, .55, .65, shut='c', **GO)
    def side_(x0, x1, make=lambda q: None): q = Side((x0, -Y, 0), (1, 0, 0), x1-x0, H, 'grey', **{**GREY, 'proud': 4}); make(q); q.build(); grey_foot(q); return q
    if v == 0:
        I = shop(-2.9, 2.9, -Y, H, 1.12, 1.35, 3.6, 2); I.build(); side_(-X, -2.9, lambda q: shield(q.P, .8, 2.1, .36)); side_(2.9, X, lambda q: shield(q.P, .8, 2.1, .36)); [course(S[k], 2.72, .24) for k in 'RBL']; lamp(F.P, 4.5, 2.75, .7); grey_up(S, 'F'); grey_hip(-X, -Y, X, Y, H, 3.3, 2.6, **BIGGER); [(hearth(x, -Y+2.9, 1.4, 1.0, H), flue(x, -.3, H+1.8, H+5.0, 1.25, 1.25, hat='lean')) for x in (-1.55, 1.55)]; anvil(-1.3, -Y+1.3, .2); anvil(1.5, -Y-1.0, -.3); bars(F.P, .25, .1, 7); lumps(-3.6, -Y-1.3, .7, .55, 'coal'); ore_cart(3.9, -Y-2.0, .25, 'coal')
    if v == 1:                          # a low roof over the front keeps the rain from the fire, and the horses of the knights wait below it
        I = shop(-1.6, 1.9, -Y, H, 1.3, 1.25, 3.4, 1); I.build(); side_(-X, -1.6, lambda q: q.window(1.5, 1.2, .6, .7, shut='lr', **GO)); side_(1.9, X, lambda q: q.door(1.5, 1.0, 2.0, **GD)); boarded(B, 1.05); hood_(B.P, 2.0, 2.3, 1.5, .7); grey_up(S, 'FB'); [lamp(lambda a, b, e=0: V((a, -Y-2.5-.05-e, b)), x, 2.25, .3) for x in (-2.7, 2.7)]; sign(lambda a, b, e=0: V((a, -Y-2.5-e, b)), 0, 2.35, 'anvil'); grey_hip(-X, -Y, X, Y, H, 3.4, .1, **BIGGER); flue(-1.0, 0, H+2.2, H+5.1, 1.1, 1.3, hat='pots'); flue(1.0, 0, H+2.2, H+5.1, 1.1, 1.3, hat='pots'); hearth(.9, -Y+2.7, 1.5, 1.0, H); anvil(-.4, -Y+1.2, .5)
        y = -Y-2.5; [box('cutgrey', (x, y+.2, 0), (.5, .5, 2.05), None, tone(.78, .95)) for x in (-4.0, -1.35, 1.35, 4.0)]; stone_beam('cutgrey', (-4.4, y+.2, 2.2), (4.4, y+.2, 2.2), .44, .34, long=1.4, t=(.8, .98)); flags((-4.5, y-.15, 2.3), (4.5, y-.15, 2.3), (4.5, -Y+.05, 3.05), (-4.5, -Y+.05, 3.05), **{**SLATE, 'row': .62}); grinder(-2.7, y+1.3); anvil(2.7, y+1.1, .2); [beam((-4.0, y+.2, z), (-1.35, y+.2, z), .08, .08, 'oldwood') for z in (.85,)]; box('cutgrey', (3.0, y-.8, 0), (1.5, .6, .55), None, tone(.75, .9)); box('pool', (3.0, y-.8, .5), (1.25, .38, .06))
    if v == 2:                          # two roofs beside each other. Each needs only beams of half the length
        for a, k in ((-1, 0), (1, 1)): I = shop(a*X/2-1.7, a*X/2+1.7, -Y, H, 1.25, 1.15, 3.2, 1); I.build()
        side_(-X, -X/2-1.7); side_(-X/2+1.7, X/2-1.7); side_(X/2+1.7, X); grey_up(S, 'F'); grey_roof(-X, -Y, 0, Y, H, 2.5, 1, crest='a', over=.2, gab=dict(a='stones', b='boards')); grey_roof(0, -Y, X, Y, H, 2.5, 1, crest='a', over=.2, gab=dict(a='boards', b='boards')); lamp(F.P, X, 2.6, .6); sign(F.P, .25, 2.5, 'sword'); [flue(a*X/2, .2, H+1.9, H+4.3, 1.15, 1.3, foot=None) for a in (-1, 1)]; hearth(-X/2, -Y+2.5, 1.5, 1.0, H); hearth(X/2, -Y+2.5, 1.5, 1.0, H); anvil(-X/2-.2, -Y+1.0, .2); anvil(X/2+.3, -Y+1.1, -.4); box('cutgrey', (0, -Y-.5, 0), (1.3, .6, .55), None, tone(.75, .9)); box('pool', (0, -Y-.5, .5), (1.05, .38, .06)); breast(-4.0, -Y-1.1, .3); breast(-3.2, -Y-1.4, .1); breast(-3.7, -Y-2.1, .2); box('cutgrey', (0, -Y+.2, H-.1), (.7, .6, .35), None, tone(.8, .95))
    if v == 3:                          # one corner is open to two streets
        xo = .3; S = grey(-X, -Y, xo, Y, H); q = S['F']; q.door(1.3, 1.0, 2.0, **GD); q.window(3.3, 1.25, .6, .7, shut='lr', **GO); S['L'].window(3, 1.3, .55, .65, shut='r', **GO); course(q, 2.7, .26, step=.6); hood_(q.P, 1.3, 2.32, 1.5, .7); sign(q.P, 3.05, 2.45, 'anvil'); S['B'].door(2.5, 1.0, 1.95, **GD); S['R'].build(t=(.5, .62)); grey_up(S, 'R'); T = grey(xo, -Y+3.9, X, Y, H); T['R'].window(2.5, 1.3, .55, .65, shut='l', **GO); T['B'].window(2, 1.3, .55, .65, shut='lr', **GO); T['F'].build(t=(.5, .62)); grey_up(T, 'FL')
        arcade(xo, X, -Y, -Y+.5, H, 1, 1.45, 1.3, 'grey', 'cutgrey'); moved(lambda: arcade(-1.95, 1.95, 0, .5, H, 1, 1.35, 1.35, 'grey', 'cutgrey'), (X, -Y+1.95), PI/2); face('grey', [(xo, -Y, .03), (X, -Y, .03), (X, -Y+3.9, .03), (xo, -Y+3.9, .03)], (.6, .58, .55)); grey_hip(-X, -Y, X, Y, H, 3.3, 1.6, **BIGGER); flue(-1.3, .2, H+2.0, H+5.0, 1.25); flue(1.3, .2, H+2.0, H+5.0, 1.25); hearth(2.3, -Y+3.2, 1.5, 1.0, H); anvil(1.9, -Y+1.6, .6); lamp(F.P, 2*X-.35, 2.6, .6); bench_of(.85, -Y+1.9, 1.5, PI/2); lumps(X+1.1, -2.6, .7, .55, 'coal'); bars(S['F'].P, 3.9, .1, 6); ore_cart(-3.0, -Y-2.0, PI/2+.2, 'ore')
        edges(H-.1, (-X, -Y, 1, 1))
        return
    edges(H-.1, (-X, -Y, 1, 1), (X, -Y, -1, 1))
def end_house(v):                       # it closes the row. The wing turns the corner, and its thick, leaning wall takes the wind
    H, R_ = 5.3, 2.7; w = (5.0, 5.2, 5.0, 5.4)[v]; x0, x1, y0, y1 = -2.0, -2.0+w, -5.5, 3.5; t = (5.0, 4.8, 5.2, 5.0)[v]; xe = x1+(3.6, 3.2, 4.0, 3.4)[v]
    S = grey(x0, y0, x1, y1, H); T = grey(x1, y1-t, xe, y1, (H, H-.1, 2.9, H)[v]); F, R, B, L = [S[k] for k in 'FRBL']; h2 = T['F'].h
    if v != 1: iron_door(F, 1.6, (1.5, 0, 1.3, 1.6)[v], 2.1, v == 0); F.window(3.8, 1.15, .55, .65, shut='r', **GO)
    else: F.door(1.3, 1.0, 2.0, **GD); F.window(3.5, 1.1, 1.0, .9, shut='lr', **GO)
    F.window(1.4, STOREY+.95, .55, .7, shut='lr', **GO); F.window(w-1.4, STOREY+.95, .55, .7, shut='l', **GO); R.window(2.0, STOREY+.95, .5, .65, shut='lr', **GO); R.window(2.0, 1.15, .5, .6, shut='c', **GO); f = T['F']; f.door((1.9, 1.6, 2.2, 1.7)[v], .95, 1.95, **GD); v != 2 and f.window((xe-x1)/2, STOREY+.9, .55, .65, shut='lr', **GO); T['R'].window(t/2, (STOREY+.9, STOREY+.9, 1.2, 1.2)[v], .5, .6, shut='l', **GO)
    if v == 0: course(F, STOREY+.05, .24); course(R, STOREY+.05, .24); course(f, STOREY+.05, .24); lamp(f.P, 1.1, 2.5); sign(F.P, 2.6, STOREY+1.1, 'shield')
    if v == 1: course(F, STOREY+.05); hood_(F.P, 1.3, 2.3, 1.5, .7); lamp(F.P, 2.2, 2.5); sign(F.P, 5.0, STOREY+.9, 'boot')
    if v == 2: course(F, STOREY); course(f, .0+2.45, .24); hood_(f.P, 2.2, 2.25, 1.5, .7); lamp(F.P, 2.7, 2.5); vane(x0+w/2, y0+.6, H+R_+.2)
    if v == 3: boarded(f, STOREY+.05); lamp(F.P, 2.75, 2.5); [shield(F.P, x, STOREY+1.15, .34) for x in (w/2,)]; sign(f.P, .5, 2.6, 'sword')
    grey_up(S); grey_up(T, 'LF' if v == 3 else 'L'); # the wind comes from the left and from the back
    grey_roof(x0, y0, x1, y1, H, R_, 1, crest='ab' if v in (0, 2) else 'b', gab=dict(a=('stones', 'boards', 'boards', 'stones')[v])); r2 = (R_, R_-.15, 1.9, R_)[v]*t/w
    L_ = PARTS[NOW[0]]; n = len(L_)
    grey_roof(x1-(w/2 if h2 > 4 else 0), y1-t, xe, y1, h2, min(r2, R_-.1) if h2 > 4 else 1.9, 0, crest='b', walls='b', gab=dict(b=('boards', '', 'stones', 'boards')[v]))
    L_[n:] = [q if q[2] != 'slates' or max(p[1] for p in q[0]) < y1 else ([V((max(p[0], x1), p[1], p[2])) for p in q[0]], *q[1:]) for q in L_[n:] if q[2] != 'slates' or max(p[1] for p in q[0]) < y1 or max(p[0] for p in q[0]) > x1+.05]   # the slates of the wing stop at the gable
    flue(x0+.9, .6, H+1.0, H+R_+1.3, 1.0, 1.1); h2 > 4 and flue(xe-.9, y1-t/2+.5, H+1.2, H+R_+.8, .8)
    edges(H-.3, (x0, y0, 1, 1), (x1, y0, -1, 1)); edges(STOREY if v == 3 else h2-.2, (xe, y1-t, -1, 1))
    if v == 0: slope_wall(L.P, -.1, 9.1, 4.9, 1.35); slope_wall(B.P, 0, w+.1, 3.9, 1.0); bench_of(1.0, y0-.7, 1.5); breast(2.3, y0-1.1, .2); stone_wall_grey((xe-.2, y1-t-.1), (xe-.2, y1-t-3.2), (x1+.2, y1-t-3.4))
    if v == 1:                          # a round foot of stone turns the wind at the corner
        slope_wall(L.P, 1.4, 9.1, 4.3, 1.1); C = [ring(x0+.5, y1-.5, r, z, 12) for r, z in ((2.3, 0), (2.0, 1.2), (1.65, 2.8), (1.35, 4.6))]; loft('grey', C, [.03, .05, .05, 0], t=(.82, 1), top=False); loft('slates', [ring(x0+.5, y1-.5, 1.5, 4.55, 12), ring(x0+.5, y1-.5, 1.45, 4.7, 12), ring(x0+.5, y1-.5, .3, 5.6, 12)], [0, .02, 0], t=(.7, .98)); leather((x1+.4, y0+.6), (x1+2.8, y0+.9)); cask(x1+.5, y1-t-.6); goods(.9, y0-.7, 'c')
    if v == 2:                          # three short walls hold the long one
        slope_wall(L.P, -.1, 9.1, 3.2, .8); [prop(L.P, x, 4.4, .9, 1.75) for x in (1.2, 4.5, 7.8)]; prop(B.P, .9, 4.2, .9, 1.4); lumps(x1+1.6, y0+1.2, .7, .5, 'coal'); wood_pile(x1+.55, y0+3.0, 4, 3, .9, PI/2, 'oldwood', .12); grinder(1.1, y0-1.0, .4); bars(F.P, 2.55, .1, 4)
    if v == 3:                          # the house stands on a rock, and the rock takes the wind
        moved(lambda: crag(0, 0, 1.9, 4.6, 3.1, 12, top_=.6), (x0-.5, .3)); moved(lambda: crag(0, 0, 2.6, 1.3, 2.0, 10, top_=.5), (1.2, y1+.5)); slope_wall(L.P, 5.2, 9.1, 4.8, 1.0); breast(1.3, y0-1.0); breast(2.2, y0-1.2, .2); crate(3.0, y0-.7); loose(x0-1.8, y0+1.2, .6); loose(x0-1.2, y0+.3, .4)
def stone_wall_grey(*pts, h=1.25, w=.44):   # the wall of a yard
    for p, q in zip(pts, pts[1:]):
        a, b = V((*p, 0)), V((*q, 0)); u = (b-a).normalized(); n = u.cross(V((0, 0, 1)))*w/2; l = (b-a).length; [wall(o, d, l, h, mat='grey', lump=.03, cells=1.1, proud=3, edge=.04) for o, d in ((a+n, u), (b-n, -u))]; [face('grey', f, (.85, .85, .85), f[0], n) for f in ([a-n, a+n, a+n+V((0, 0, h)), a-n+V((0, 0, h))], [b+n, b-n, b-n+V((0, 0, h)), b+n+V((0, 0, h))])]; crown(a+V((0, 0, h)), b+V((0, 0, h)), w*1.25, .16, .7, 'cutgrey', lambda: tone(.7, .92))
def ore_house(v):                       # the trader buys the ore of the rims and sells it to the smiths. The ore lies in the low store behind the house
    X, y0, y1 = ((3.75, -4.6, .9), (3.9, -4.4, 1.2), (3.7, -4.7, .9), (4.1, -4.4, .9))[v]; D = y1-y0; H, R_ = (5.4, 5.4, 5.5, 5.4)[v], (2.8, 2.9, 2.8, 2.8)[v]; h2 = 2.8; sw, sl = ((4.5, 5.0), (4.6, 4.6), (4.4, 5.4), (4.5, 5.0))[v]; sx = (0, -1.2, 1.0, 0)[v]
    S = grey(-X, y0, X, y1, H, proud=6 if v != 3 else 0); T = grey(sx-sw/2, y1, sx+sw/2, y1+sl, h2); F, R, B, L = [S[k] for k in 'FRBL']; W_ = 2*X; dx = (W_/2, 2.0, W_-2.1, W_/2-1.4)[v]
    lows, ups = (((1.3, W_-1.3), (1.2, W_/2, W_-1.2)), ((4.3, 6.3), (1.3, 3.2, 5.1, 6.6)), ((1.3, 3.3), (1.3, 3.4, 5.6)), ((5.0, 6.9), (1.3, 3.2, 5.2, 7.0)))[v]
    for x in lows: F.window(x, 1.1, .6, .85, shut='', **GO); grate(F.P, x, 1.1, .6, .85)
    for x in ups if v != 1 else (): F.window(x, STOREY+.85, .62, .85, shut='lr', **GO)
    if v == 1: oriel(F, 2.0, STOREY+.6, 1.8, 1.6); oriel(F, W_-2.0, STOREY+.6, 1.8, 1.6); F.window(W_/2, STOREY+.85, .62, .85, shut='lr', **GO)
    for q in (R, L): q.window(D/2, STOREY+.9, .55, .7, shut='lr' if q is R else 'l', **GO)
    for x in (1.1, W_-1.1): B.window(x, STOREY+1.3 if abs(W_/2-x-sx) < sw/2 else STOREY+.9, .5, .6, shut='c', **GO)
    iron_door(T['R'], sl*.5, 1.9, 2.05, v in (1, 3)); T['L'].slit(sl/2, 1.5, .6, .26); T['B'].slit(sw/2, 1.5, .6, .26)
    keep = [(-1, STOREY-.3, 30, .5), (dx-1.1, 0, 2.2, 2.7)]; v != 1 and [course(q, H-.62 if q is not F else H-.5, .26, step=.46 if v == 0 else .65) for q in ((F, R, L) if v == 0 else (F,))]; [q.build(keep=keep if q is F else keep[:1]) for q in S.values()]; grey_foot(R); grey_foot(L); grey_foot(B); a = F.holes[:]; F.holes.append((dx-.7, 0, 1.4, 2.2, 'dark')); grey_foot(F); F.holes[:] = a; [lamp(F.P, dx+b*1.1, 2.3, .4) for b in ((-1, 1) if v in (0, 1) else (1,) if v == 2 else (-1,))]; sign(F.P, (.25, W_-.2, .25, .25)[v], STOREY+.5, 'scale')
    grey_up(T, 'F'); belt(S, STOREY-.02, 'FRL'); arched_door(lambda x, z, e=0: F.P(dx+x, z, e), 1.35, 1.95, 0, 'painted', 'cutgrey', 5, ringw=.36); box('cutgrey', F.P(dx, 0, .5), (2.3, 1.0, .16), None, tone(.8, .95)); [box('cutgrey', F.P(dx+s_*1.02, 0, .32), (.3, .4, .9), None, tone(.8, .95)) for s_ in (-1, 1)]
    if v == 3:                          # a part of the front stands out, with its own roof
        q = grey(-X+.5+4.0, y0-1.1, X-.3, y0, H, proud=0); [q['F'].window(q['F'].w*.5, z, .7, .9, shut='lr', **GO) for z in (1.1, STOREY+.85)]; grey_up(q, 'B'); grey_roof(-X+4.5, y0-1.1, X-.3, y0+D/2, H, R_*(X*2-4.8)/D, 1, crest='a', walls='a', gab=dict(a='stones'), **BIGGER); edges(H-.3, (-X+4.5, y0-1.1, 1, 1), (X-.3, y0-1.1, -1, 1))
    grey_roof(-X, y0, X, y1, H, R_, 0, crest='ab', gab=dict(b=('', 'boards', 'stones', 'boards')[v]), **BIGGER); grey_roof(sx-sw/2, y1, sx+sw/2, y1+sl, h2, 1.9, 1, crest='b' if v in (0, 2) else '', walls='b', gab=dict(b=('boards', 'boards', '', 'boards')[v]), **BIGGER)
    edges(H-.3, (-X, y0, 1, 1), (X, y0, -1, 1)); edges(h2-.2, (sx+sw/2, y1+sl, -1, -1), (sx-sw/2, y1+sl, 1, -1))
    for x in ((-X+.6, X-.6), (X-.6,), (-X+.6, .6), (-X+.6, -.4))[v]: flue(x, (y0+y1)/2+.2, H+1.5, H+R_+1.3, .85, 1.3, hat='pots' if v in (0, 3) else 'lean')
    g = sx+sw/2
    if v == 0: scale_of(2.7, y0-1.5, .2); lumps(g+1.3, y1+1.0, .75, .6); ore_cart(g+1.9, y1+3.6, -.2)
    if v == 1: ore_cart(2.2, y0-2.2, PI/2+.15); stone_wall_grey((X-.2, y1), (X-.2, y1+4.4), (g+1.6, y1+4.5)); lumps(g+2.9, y1+3.3, .8, .7); scale_of(g+1.6, y1+1.0, .3)
    if v == 2: lumps(-X+1.0, y1+1.3, .8, .65); lumps(-X+1.6, y1+3.0, .7, .5, 'coal'); scale_of(-2.2, y0-1.3); [basket_of(-X+.5+.7*i, y0-.6) for i in range(2)]
    if v == 3: ore_cart(-3.4, y0-2.3, .3); lumps(g+1.3, y1+3.9, .7, .5, n=5)
def basket_of(x, y, r=.3, h=.42): loft('rope', [ring(x, y, r*.8, 0, 9), ring(x, y, r, h, 9)], tri=False, t=(.6, .8), top=False); loft('ore', [ring(x, y, r*.95, h-.06, 7), ring(x, y, r*.5, h+.12, 7), ring(x, y, .04, h+.18, 7)], [0, .03, 0], t=(.66, .95))
# ---------- The Olmiri. Round houses of bark and fallen wood, tied to the tree. The piece of the tree is a part of its own, with the name of the house and -tree
MAKE['oldbark'] = lambda: wood('#786b5b', '#908472'); MAKE['barkslab'] = lambda: wood('#7a654f', '#94826b'); MAKE['cushion'] = lambda: clay('#85835c', 1.2); MAKE['treebark'] = lambda: wood('#d3cfc3', '#b9b4a6'); MAKE['bloom'] = lambda: plain('#e6e2da', .06, 1.1); MAKE['albileaf'] = lambda: wood('#4d8f88', '#6aaba0'); MAKE['bigleaf'] = lambda: wood('#56704c', '#6a8459')
WEATHER = ((.78, .76, .72), (1, .98, .94)); ROPES = ((.72, .68, .62), (.94, .92, .88)); INDIGO, CRIMSON, COPPER = (.3, .36, .68), (.66, .2, .24), (.78, .46, .26)
def away(a): return V((math.cos(a), math.sin(a), 0))
def facing(c, a, r, z=0): d = away(a); return at(V(c)+d*r+V((0, 0, z)), V((0, 0, 1)).cross(d))       # a place on a round wall
def cord(a, b, sag=0, w=.045, n=1):     # a rope
    a, b = V(a), V(b); L = [a.lerp(b, i/n)-V((0, 0, sag*4*(i/n)*(1-i/n))) for i in range(n+1)]; [beam(p, q, w, w, 'rope', ends=False) for p, q in zip(L, L[1:])]
def stick(a, b, r=.05, mat='oldbark', bend=.06, n=5, taper=.75, parts=None):     # fallen wood is never straight
    a, b = V(a), V(b); m = parts or max(2, round((b-a).length/1.0)); q = lambda: V([rnd.uniform(-bend, bend) for _ in range(3)]); tube([a]+[a.lerp(b, i/m)+q() for i in range(1, m)]+[b], r, mat, WEATHER, n, taper=taper)
def limb(pts, radii, n=11, mat='treebark', color=((.84, .84, .82), (1, 1, .97)), ends=(1, 1)):     # a root or a branch of the living tree, with the long folds of its bark
    pts = [V(p) for p in pts]; side = None; ph = rnd.uniform(0, 6); fold = [rnd.uniform(-.14, .16) for _ in range(n)]; G = []; c = [mix(color) for _ in range(n)]
    for i, (p, r) in enumerate(zip(pts, radii)):
        z = (pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]).normalized(); x = z.cross(V((.2, .1, 1))) if side is None else side-z*side.dot(z); side = x.normalized(); y = z.cross(side); G.append([dry_foot(p+(side*math.cos(j/n*math.tau+i*.16)+y*math.sin(j/n*math.tau+i*.16))*r*(1+fold[j]+rnd.uniform(-.05, .05))) for j in range(n)])
    for i, (A, B) in enumerate(zip(G, G[1:])):
        for j in range(n):
            k = (j+1) % n; d = pts[i+1]-pts[i]; w = .8 if fold[j] < -.05 else 1
            for f in ((A[j], A[k], B[k]), (A[j], B[k], B[j])):
                if max(q.z for q in f) < .01: continue
                u = rnd.uniform(.93, 1.03)*w; face(mat, f, tuple(min(1, v*u) for v in c[j]), pts[0], d, j*.9, j*.37)
    for e, R_, s in ((0, G[0][::-1], 1), (1, G[-1], 1)): ends[e] and max(q.z for q in R_) > .2 and face(mat, R_, (1, .86, .68) if mat == 'treebark' else (1, .9, .7))
    return pts
def dry_foot(q): return V((q.x, q.y, max(0, q.z)))      # a root goes into the ground
def under(L, x):                        # the place on a branch at this x
    L = [V(p) for p in L]
    for p, q in zip(L[::-1][1:], L[::-1]):
        if min(p.x, q.x) <= x <= max(p.x, q.x): return p.lerp(q, (x-p.x)/(q.x-p.x))
    return min((L[0], L[-1]), key=lambda p: abs(p.x-x))
def feet_(x, y, r, a0, n=5): [limb([(x+r*.45*math.cos(a), y+r*.45*math.sin(a), r*.95), (x+r*1.1*math.cos(a), y+r*1.1*math.sin(a), r*.3), (x+r*k*math.cos(a+.2), y+r*k*math.sin(a+.2), -.05)], [r*.5, r*.3, r*.1], 7, ends=(0, 0)) for i in range(n) for a, k in [(a0+i/n*math.tau+rnd.uniform(-.25, .25), rnd.uniform(1.5, 2.1))]]
def spray_(p, d, n=11, size=.5):        # the turquoise leaves of the sacred tree
    p, d = V(p), V(d).normalized(); tube((p-d*.3, p+d*.9), .035, 'treebark', ((.7, .7, .66), (.9, .9, .86)), 4, taper=.4)
    for i in range(n): q = p+d*rnd.uniform(-.1, .95); e = (d*.7+V([rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.7, .5)])).normalized(); w = e.cross(V((rnd.uniform(-.3, .3), .2, 1))).normalized()*size*.27; l = size*rnd.uniform(.8, 1.2); f = [q, q+e*l*.5+w, q+e*l-V((0, 0, .08)), q+e*l*.5-w]; t = tone(.78, 1, .04); face('albileaf', f, t, None, e); face('albileaf', f[::-1], tuple(.75*v for v in t), None, e)
def with_tree(make): k = NOW[0]; part(k+'-tree'); make(); part(k)
def bark_wall(c, prof, n=20, mat='oldbark', arc=None, inside=False):     # pieces of bark beside each other, each with its own color. arc: from and to which angle the wall goes
    a0, a1 = arc or (0, math.tau); c = V(c); off = [rnd.uniform(-.035, .045) for _ in range(n)]; A = [a0+(a1-a0)*i/n+(rnd.uniform(-.1, .1)*(a1-a0)/n if 0 < i < n else 0) for i in range(n+1)]; A[-1] = a1; q = lambda i, k, e: c+away(A[i])*(prof[k][0]+e)+V((0, 0, prof[k][1]))
    for i in range(n):
        t = tone(.72, 1, .02); u0 = rnd.uniform(0, 12); e = off[i]
        for k in range(len(prof)-1):
            u_ = lambda i_, k_, g, e_: c+away(A[i_]+g)*(prof[k_][0]+e_)+V((0, 0, prof[k_][1])); g = .035 if arc is None or i < n-1 else 0; face(mat, (u_(i, k, -g, e), u_(i+1, k, g, e), u_(i+1, k+1, g, e), u_(i, k+1, -g, e)), tuple(v*rnd.uniform(.95, 1.02) for v in t), c, (0, 0, 1), u0); inside and face(mat, (q(i+1, k, e-.06), q(i, k, e-.06), q(i, k+1, e-.06), q(i+1, k+1, e-.06)), (.5, .46, .42), c, (0, 0, 1), u0)
def hoop(c, r, z, w=.05, n=18, mat='rope', arc=None): a0, a1 = arc or (0, math.tau); L = [V(c)+away(a0+(a1-a0)*i/n)*r+V((0, 0, z)) for i in range(n+1)]; [beam(p, q, w, w*1.3, mat, ends=False) for p, q in zip(L, L[1:])]
def round_frame(P, z, R_, w=.15, n=10, mat='barkslab', tall=1): f = lambda i: P(R_*math.cos(i/n*math.tau), z+R_*tall*math.sin(i/n*math.tau), .05); o = P(0, 0, 1)-P(0, 0, 0); [beam(f(i)*1.06-f(i+1)*.06, f(i+1)*1.06-f(i)*.06, w*1.25, w, mat, up=o, t=tone(.74, 1), ends=False) for i in range(n)]
def round_door(c, a, r, z=.86, R_=.76, kind='boards', color=None):      # doors are low: an Olmiri is about 1.4 m tall
    P, M, d = facing(c, a, r); N = 12; disc = lambda e, k=1: [P(R_*k*math.cos(i/N*math.tau), z+R_*k*math.sin(i/N*math.tau), e) for i in range(N)]
    if kind == 'boards':
        for i in range(5): x0, x1 = (-1+i*.4)*R_+.01, (-.6+i*.4)*R_-.01; h = lambda x: math.sqrt(max(0, R_*R_-x*x)); q = [P(x, z+y, .05) for x, y in ((x0, -h(x0)), (x1, -h(x1)), (x1, h(x1)), (x0, h(x0)))]; face('barkslab', q, tone(.74, 1), None, (0, 0, 1), rnd.uniform(0, 9))
        for y in (-.38, .36): beam(P(-R_*.84, z+R_*y, .09), P(R_*.84, z+R_*y, .09), .05, .1, 'oldbark', t=tone(.66, .85))
        cord(P(R_*.5, z+.05, .1), P(R_*.5, z-.14, .12), w=.05)
    else:                               # a cloth closes the door
        face('dark', disc(.03), (1, 1, 1)); X = [-R_*.96, -R_*.55, -R_*.18, R_*.2]; zt = lambda x: math.sqrt(max(0, R_*R_-x*x)); c_ = color or (1, 1, 1)
        for i, (x0, x1) in enumerate(zip(X, X[1:])): w = (.84, 1)[i % 2]; e0, e1 = ((.08, .15), (.15, .08))[i % 2]; face('linen', [P(x0, z-zt(x0)*.96, e0), P(x1, z-zt(x1)*.9, e1), P(x1, z+zt(x1)*.98, e1), P(x0, z+zt(x0)*.98, e0)], tuple(v*w for v in c_))
    round_frame(P, z, R_+.03, .17, 12)
def round_window(c, a, r, z=1.25, R_=.26, lit=True): P = facing(c, a, r)[0]; face('lit' if lit else 'dark', [P(R_*math.cos(i/8*math.tau), z+R_*math.sin(i/8*math.tau), .055) for i in range(8)], (.95, .74, .5) if lit else (1, 1, 1)); round_frame(P, z, R_+.02, .1, 8); beam(P(0, z-R_, .07), P(0, z+R_, .07), .035, .035, 'oldbark'); beam(P(-R_, z, .07), P(R_, z, .07), .035, .035, 'oldbark')
SHAPES = dict(cone=lambda t: (1-t, t), bell=lambda t: (1-t, .5*t+.5*t*t), dome=lambda t: (math.cos(t*PI/2), math.sin(t*PI/2)))
def moss_tone(): k = rnd.random(); return tuple(a*b for a, b in zip(tone(.72, 1, .02), (1, .93, .84) if k < .3 else (.86, .9, .82) if k < .65 else (.97, .97, .92)))
def bark_roof(c, R_, H, rows=5, shape='cone', moss=.45, n0=15, wall=None, lean_=(0, 0), top=True, t1=.93, t0=0, poles_=9, hang_=8):
    """rows of bark hang over each other, and moss grows on them. c: the middle, at the height of the edge. moss: how much of it
    wall: radius and height of the wall below, for the poles that carry the roof"""
    c = V(c); F = SHAPES[shape]; a_ = rnd.uniform(0, math.tau); side = lambda a, t: math.sin(a+a_)*.6+math.sin(2.3*a+a_*2+t*3)*.5+t*.35
    def at_(a, t, e=0): r, z = F(min(t, 1)) if t > 0 else (1-t, F(.02)[1]/.02*t); k = max(0, t); return c+away(a)*r*R_+V((lean_[0]*k, lean_[1]*k, z*H))+(away(a)*H+V((0, 0, R_))).normalized()*e
    for k in range(rows):
        b, q = t0+(t1-t0)*k/rows, t0+(t1-t0)*(k+1)/rows+.05; r = F(b)[0]; n = max(7, round(n0*(.35+.65*r))); s = rnd.random()
        for i in range(n):
            g0, g1 = (i+s+rnd.uniform(-.1, .1))/n*math.tau, (i+1.2+s+rnd.uniform(-.06, .1))/n*math.tau; mossy = side((g0+g1)/2, b)+rnd.uniform(-.75, .75) > 1.25-moss*2.2; x = rnd.uniform(.0, .5)*(t1-t0)/rows; e = rnd.uniform(.06, .13)+(.09 if mossy else 0); th = .11 if mossy else .07
            L = [at_(g0, b-x*rnd.uniform(.3, 1), e), at_((g0+g1)/2+rnd.uniform(-.05, .05), b-x-.02, e+.02), at_(g1, b-x*rnd.uniform(.3, 1), e)]; U = [at_(g1, q, .015), at_(g0, q, .015)]; m = 'cushion' if mossy else 'barkslab'; t = moss_tone() if mossy else tone(.68, 1, .025); low = [p-V((0, 0, th)) for p in L]
            d = (U[0]+U[1]-L[0]-L[2]); face(m, [L[0], L[1], U[1]], tuple(v*.96 for v in t), None, d, rnd.uniform(0, 12)); face(m, [L[1], U[0], U[1]], t, None, d, rnd.uniform(0, 12)); face(m, [L[1], L[2], U[0]], tuple(v*.92 for v in t), None, d, rnd.uniform(0, 12)); [face(m, [low[j], low[j+1], L[j+1], L[j]], tuple(.62*v for v in t)) for j in (0, 1)]
            if mossy:                   # the moss hangs over the edge
                for j in (0, 1): p0, p1 = L[j].lerp(L[j+1], rnd.uniform(.0, .3)), L[j].lerp(L[j+1], rnd.uniform(.6, .95)); o = (p0+p1)/2-d.normalized()*rnd.uniform(.12, .3)-V((0, 0, .09)); face('cushion', [p0, o, p1], tuple(.9*v for v in t), None, d)
            if k == 0: face('barkslab', [low[2], low[1], low[0], U[1]-V((0, 0, .1)), U[0]-V((0, 0, .1))], (.46, .42, .38), None, d)
    if wall:
        N = 16; lo = [at_(i/N*math.tau, .01, -.05) for i in range(N)]; hi = [c*1+away(i/N*math.tau)*wall[0]*.97+V((0, 0, wall[1]-c.z)) for i in range(N)]; [face('barkslab', (lo[(i+1) % N], lo[i], hi[i], hi[(i+1) % N]), tone(.4, .5), None, away(i/N*math.tau)) for i in range(N)]
        for i in range(poles_): a = (i+.5)/poles_*math.tau; tube((c+away(a)*wall[0]*.9+V((0, 0, wall[1]-c.z-.08)), at_(a, -.03, -.1)), .055, 'oldbark', WEATHER, 4)
    for _ in range(hang_): a = rnd.uniform(0, math.tau); p = at_(a, -.01, .02); l = rnd.uniform(.25, .75); w = V((0, 0, 1)).cross(away(a))*rnd.uniform(.05, .11); t = moss_tone(); q = [p-w, p+w, p+w*.2-V((0, 0, l))]; face('cushion', q[::-1], t); face('cushion', q, tuple(.8*v for v in t))
    if top: p = at_(0, 1)*.5+at_(PI, 1)*.5; r = R_*F(t1)[0]+.1; z = at_(0, t1).z; loft('barkslab', [ring(p.x, p.y, r, z-.02, 8), ring(p.x, p.y, r*.62, z+.2, 8), ring(p.x, p.y, r*.5, z+.3, 8), ring(p.x, p.y, r*.66, z+.5, 8)], [.02, .01, .0, .04], t=(.66, .95)); tube([V((p.x, p.y, z+.22)), V((p.x, p.y, z+.3))], r*.62, 'rope', ROPES, 8); [face('barkslab', [V((p.x, p.y, z+.5))+away(g)*r*.6-away(g+PI/2)*.07, V((p.x, p.y, z+.5))+away(g)*r*.6+away(g+PI/2)*.07, V((p.x, p.y, z+rnd.uniform(.72, .95)))+away(g)*r*.75][::s_], tone(.7, 1)) for g in np.arange(7)/7*math.tau for s_ in (1, -1)]
def tufts(c, R_, H, shape, n=6):        # cushions of moss on a roof
    for _ in range(n): a = rnd.uniform(0, math.tau); t = rnd.uniform(.08, .7); r, z = SHAPES[shape](t); p = V(c)+away(a)*r*R_+V((0, 0, z*H+.05)); k = rnd.uniform(.3, .55); g = rnd.random(); loft('cushion', [ring(p.x, p.y, k, p.z-.2, 7, g), ring(p.x, p.y, k*.85, p.z+k*.2, 7, g), ring(p.x, p.y, k*.35, p.z+k*.42, 7, g)], [.07, .07, .03], (moss_tone(), moss_tone()), ends=True)
def deck(c, R_, a=0, w=.34, arc=None, th=.09):   # a floor of split wood. The ends of the boards are not even
    c = V(c); M = Matrix.Rotation(a, 3, 'Z'); n = round(2*R_/w)
    for i in range(n):
        x0, x1 = -R_+2*R_*i/n+.012, -R_+2*R_*(i+1)/n-.012; x = (x0+x1)/2; h = math.sqrt(max(.02, R_*R_-x*x)); y0, y1 = -h+rnd.uniform(-.14, .06), h+rnd.uniform(-.06, .14)
        if arc: y0 = max(y0, arc)
        if y1-y0 < .2: continue
        box('barkslab' if rnd.random() < .6 else 'oldbark', c+M @ V((x, (y0+y1)/2, -th+rnd.uniform(-.015, .015))), (x1-x0, y1-y0, th), M, tone(.7, 1))
def logs_below(c, R_, a=0, n=3, r=.13, z=-.22): c = V(c); M = Matrix.Rotation(a, 3, 'Z'); [stick(c+M @ V((-math.sqrt(R_*R_-y*y)-.12, y, z)), c+M @ V((math.sqrt(R_*R_-y*y)+.16, y, z)), r, bend=.03, n=6, taper=.85) for y in [R_*(-.66+1.32*i/(n-1)) for i in range(n)]]
def rail_round(c, R_, arc=(0, math.tau), h=.72, step=.85, skip=()):     # crooked posts with ropes. skip: angles where people pass
    c = V(c); o_ = .68/R_; arc = (skip[0]+o_, skip[0]+math.tau-o_) if skip and arc[1]-arc[0] > 6.2 else arc; n = max(2, round((arc[1]-arc[0])*R_/step)); A = [arc[0]+(arc[1]-arc[0])*i/n for i in range(n+(arc[1]-arc[0] < 6.2))]; T = [c+away(a)*R_+V((rnd.uniform(-.05, .05), rnd.uniform(-.05, .05), h*rnd.uniform(.94, 1.15))) for a in A]; near = lambda a: any(abs((a-s+PI) % math.tau-PI) < .6/R_ for s in skip)
    [tube((c+away(a)*R_-V((0, 0, .1)), t), .045, 'oldbark', WEATHER, 4) for a, t in zip(A, T)]
    for i in range(len(A)-(arc[1]-arc[0] < 6.2)):
        j = (i+1) % len(A)
        if near(A[i]+(arc[1]-arc[0])/n/2): continue
        for k in (.94, .5): p, q = (c+away(A[m])*R_ for m in (i, j)); cord(p.lerp(T[i], k), q.lerp(T[j], k), rnd.uniform(.03, .1), .04, 2)
def climb(a, b, w=.46):                 # a ladder of rope
    a, b = V(a), V(b); u = (b-a).cross(V((0, 0, 1))); u = (u if u.length > .1 else V((1, 0, 0))).normalized()*w/2; [cord(a+u*s, b+u*s*.9, w=.05) for s in (-1, 1)]; n = round((b-a).length/.34); [beam(a.lerp(b, (i+.5)/n)-u*1.25, a.lerp(b, (i+.5)/n)+u*1.25, .055, .055, 'oldbark', t=tone(.75, 1), ends=False) for i in range(n)]
def climb_net(a, b, c, d, m=5, n=9, belly=.35):  # a net. a, b: its upper corners. c, d: its lower corners
    a, b, c, d = map(V, (a, b, c, d)); out = (b-a).cross(c-a).normalized(); G = lambda i, j: a.lerp(b, i/m).lerp(c.lerp(d, i/m), j/n)+out*math.sin(j/n*PI)*belly; [beam(G(i, j), G(i, j+1), .04, .04, 'rope', ends=False) for i in range(m+1) for j in range(n)]; [beam(G(i, j), G(i+1, j), .035, .035, 'rope', ends=False) for i in range(m) for j in range(1, n+1)]
def bark_basket(x, y, z=0, r=.24, h=.36, full=None):
    loft('barkslab', [ring(x, y, r*.78, z, 8), ring(x, y, r, z+h, 8)], tri=False, top=False, t=(.7, 1)); tube([V((x, y, z+h*.72)), V((x, y, z+h*.84))], r*1.03, 'rope', ROPES, 8, False); face('dark', ring(x, y, r*.96, z+h*.9, 8), (1, 1, 1)); full and [fruit(x+k*r*.45*math.cos(g), y+k*r*.45*math.sin(g), z+h*.72, .13) for k, g in ((1, .4), (1, 2.5), (1, 4.6))]
def fruit(x, y, z, r=.15): loft('bloom', [ring(x, y, r*.5, z, 6), ring(x, y, r, z+r*.8, 6, .9), ring(x, y, r*.75, z+r*1.5, 6), ring(x, y, r*.2, z+r*1.9, 6)], color=((.52, .36, .2), (.66, .5, .26)))      # the fruit of the giant tree
def lift_(x, y, z, top, r=.34):         # a basket on a rope for loads and for old people
    cord((x, y, top), (x, y, z+1.05)); [cord((x, y, z+1.05), (x+r*math.cos(g), y+r*math.sin(g), z+.5), w=.035) for g in (.5, 2.6, 4.7)]; bark_basket(x, y, z, r, .5)
def lantern_(p, drop=.3):               # a lamp in the shell of a fruit
    p = V(p); q = p-V((0, 0, drop)); cord(p, q, w=.025); loft('barkslab', [ring(q.x, q.y, .13, q.z-.09, 6), ring(q.x, q.y, .03, q.z+.03, 6)], tri=False, t=(.7, .9), bottom=True); loft('lit', [ring(q.x, q.y, .05, q.z-.3, 6), ring(q.x, q.y, .11, q.z-.2, 6), ring(q.x, q.y, .1, q.z-.09, 6)], tri=False, t=(.9, 1), top=False, bottom=True)
def hang_up(p):                           # a rope from p up to the roof, so that a thing below it does not hang from nothing
    p = V(p); hits = []
    for pts, *_ in PARTS[NOW[0]]:
        for i in range(1, len(pts)-1):
            a, b, c = (V(q) for q in (pts[0], pts[i], pts[i+1])); d = (b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y)
            if abs(d) < 1e-9: continue
            u, w = ((b.y-c.y)*(p.x-c.x)+(c.x-b.x)*(p.y-c.y))/d, ((c.y-a.y)*(p.x-c.x)+(a.x-c.x)*(p.y-c.y))/d; h = u*a.z+w*b.z+(1-u-w)*c.z
            if u >= 0 and w >= 0 and u+w <= 1 and h > p.z+.05: hits.append(h)
    if hits: k = rnd.getstate(); cord(p-V((0, 0, .02)), (p.x, p.y, min(hits)+.05), w=.025); rnd.setstate(k)
    else: print('no roof above', tuple(p))
def flowers_(p, color, l=.45):          # shade flowers dry with the heads down
    p = V(p); cord(p, p-V((0, 0, .12)), w=.03); q = p-V((0, 0, .1))
    for g in np.arange(5)/5*math.tau+rnd.random(): e = q+away(g)*.15-V((0, 0, l*rnd.uniform(.8, 1.1))); beam(q, e, .018, .018, 'bigleaf', ends=False); m = away(g+1.57)*.07; t = mix((color, tuple(min(1, 1.25*v) for v in color))); f = [e-m, e-V((0, 0, .12))+away(g)*.05, e+m, e+V((0, 0, .07))]; face('bloom', f, t); face('bloom', f[::-1], tuple(.8*v for v in t))
def bow_(p, a=0, h=1.35, lean_=.25):    # a bow that grew on the living tree
    p = V(p); u = away(a); L = [p+u*(.2*math.sin(i/6*PI)+lean_*i/6)+V((0, 0, h*i/6)) for i in range(7)]; tube(L, .028, 'barkslab', ((.9, .74, .55), (1, .88, .7)), 4, taper=1); beam(L[0], L[-1], .012, .012, 'linen', ends=False)
def plates_(x, y, z, n=4, ry=0):        # flat pieces of bark, for armor and for walls
    for i in range(n): M = Matrix.Rotation(ry+rnd.uniform(-.2, .2), 3, 'Z'); box('barkslab', (x+rnd.uniform(-.05, .05), y+rnd.uniform(-.05, .05), z+.055*i), (rnd.uniform(.45, .6), rnd.uniform(.7, .95), .045), M, tone(.7, 1))
def stump_(x, y, z=0, r=.26, h=.38): loft('oldbark', [ring(x, y, r*1.05, z, 8), ring(x, y, r, z+h, 8)], [.02, .01], t=(.72, 1), top=False, ends=True); face('treebark', ring(x, y, r*.98, z+h, 8), (.9, .74, .55))
def vine_(p, l=2.0, n=None):            # it grows down from the floor or from a branch
    p = V(p); n = n or max(2, round(l/.5)); L = [p]
    for i in range(n): L.append(L[-1]+V((rnd.uniform(-.1, .1), rnd.uniform(-.1, .1), -l/n)))
    tube(L, .03, 'bigleaf', ((.6, .62, .5), (.8, .82, .66)), 3, False)
    for q in L[1:]:
        for g in (rnd.uniform(0, 3), rnd.uniform(3, 6)): d = away(g); e = away(g+1.57)*rnd.uniform(.09, .15); f = [q, q+d*.16+e-V((0, 0, .06)), q+d*.38-V((0, 0, .22)), q+d*.16-e-V((0, 0, .06))]; t = tone(.8, 1, .05); face('bigleaf', f, t, None, d); face('bigleaf', f[::-1], tuple(.8*v for v in t), None, d)
def leaf_roof(c, a, l=2.4, w=1.5, fall=.5):      # one leaf of the giant tree keeps the rain off a place
    c = V(c); d = away(a); s = away(a+PI/2); R_ = [(0, .12), (.25, .8), (.6, 1), (.85, .6), (1.04, .04)]; P = lambda k, q: c+d*l*k+s*w/2*q-V((0, 0, fall*k*k+abs(q)*.16-.0))
    for (k, p), (m, q) in zip(R_, R_[1:]):
        for g in (1, -1): f = [P(k, 0), P(m, 0), P(m, q*g), P(k, p*g)]; f = f if g > 0 else f[::-1]; t = tone(.82, 1, .03); face('bigleaf', f, t, None, d+s*g*.7); face('bigleaf', f[::-1], tuple(.66*v for v in t), None, d+s*g*.7)
    tube([P(k, 0)+V((0, 0, .02)) for k in (-.12, .3, .65, 1)], .035, 'bigleaf', ((.84, .86, .7), (1, 1, .86)), 4, taper=.4)
def ropes_up(c, r, z, tops): [(cord(V(c)+away(a)*r+V((0, 0, z)), t, w=.06), tie(V(t), (1, .2, 0), .07)) for a, t in tops]     # the ropes that carry a house
FRONT = -PI/2
def small_round(v):                     # for one or two people. It hangs only on ropes and one branch
    z, r = (4.0, 4.3, 3.8, 4.2)[v], (1.75, 1.7, 1.8, 1.7)[v]; c = (0, 0, z); f = (FRONT, FRONT+.35, FRONT-.3, FRONT)[v]; W = ([(r*.94, 0), (r, .8), (r*.97, 1.85)], [(r*.78, -.1), (r, .9), (r*1.02, 1.8)], [(r*1.02, 0), (r*.98, 1.0), (r*.86, 1.7)], [(r*.9, 0), (r*.98, 1.0), (r, 2.05)])[v]; top_ = z+W[-1][1]
    deck(c, (2.3, 2.15, 2.35, 2.25)[v], (0, .5, -.3, 1.57)[v]); logs_below(c, 2.0, (.1, 1.2, -.5, .3)[v], 2, .11); bark_wall(c, W, (18, 17, 18, 16)[v]); [hoop(c, W[1][0]+.06, h) for h in ((.55, 1.3), (.9,), (.5, 1.1), (.8, 1.5))[v]]
    if v == 2: round_door(c, f, r-.02, .8, .74, 'cloth', (.62, .7, .8))
    else: round_door(c, f, r*(.99, .97, 1, .97)[v], .84)
    [round_window(c, f+a, r*(1, 1.0, .99, .99)[v], 1.2, .24) for a in ((1.15, 3.4), (1.2, -1.25), (-1.3, 2.9), (1.1, -2.6))[v]]; rail_round(c, (2.2, 2.05, 2.25, 2.15)[v], skip=(f,), step=.95)
    e = (c[0], c[1], top_-.16); S_ = ('cone', 'bell', 'dome', 'cone')[v]; R_ = (2.65, 2.75, 2.55, 2.5)[v]; H = (2.5, 2.9, 1.9, 1.3)[v]; bark_roof(e, R_, H, (5, 6, 5, 3)[v], S_, (.45, .3, .62, .4)[v], 14, (r, top_), t1=.93 if v != 3 else .62, top=v != 3); tufts(e, R_, H, S_, (4, 3, 7, 2)[v])
    if v == 3: k = (c[0], c[1], top_+.95); bark_wall(c, [(.95, 2.3), (.9, 3.2)], 10); bark_roof(k, 1.45, 1.5, 3, 'bell', .5, 10, (.9, z+3.2), poles_=6, hang_=3)
    g = f; d = away(g); P = lambda a, q, h=0: V(c)+away(a)*q+V((0, 0, h))
    if v == 0: climb(P(g, 3.0, -z), P(g, 2.3, -.05)); lantern_(P(f+.55, 2.35, 1.5)); hang_up(P(f+.55, 2.35, 1.5)); bark_basket(*P(f+.95, 1.98).xy, z); bow_(P(f-.75, 1.95), f+PI, 1.3, .1); [vine_(P(a, 2.2, -.1), l) for a, l in ((.6, 1.6), (2.4, 2.3))]; flowers_(P(f-.45, 2.3, 1.62), INDIGO)
    if v == 1: climb_net(P(f+.25, 2.2, -.05), P(f-.35, 2.2, -.05), P(f+.3, 3.5, -z+.05), P(f-.4, 3.5, -z+.05), 4, 9); [flowers_(P(f+a, 2.3, 1.55), CRIMSON) for a in (.5, .7, -.6)]; coil(*P(f-.8, 1.85).xy, z, .2); vine_(P(1.9, 2.1, -.1), 2.4); lantern_(P(f-.35, 2.4, 1.6))
    if v == 2: lift_(*P(f+.8, 2.85).xy, .9, z+2.5); stick(P(f+.8, 1.5, 2.1), P(f+.8, 3.0, 2.55), .06); climb(P(f, 2.55, -z), P(f, 2.4, -.05)); stump_(*P(f-.75, 1.98).xy, z, .17, .3); [vine_(P(a, 2.3, -.1), l) for a, l in ((0, 1.2), (1.4, 2.2), (3.2, 1.6))]; lantern_(P(f-.5, 2.2, 1.35))
    if v == 3: climb(P(f, 2.9, -z), P(f, 2.3, -.05)); leaf_roof(P(f, 1.5, 1.95), f, 1.7, 1.9, .45); [stick(P(f+a, 2.1, 0), P(f+a, 2.6, 1.75), .04) for a in (.42, -.42)]; plates_(*P(f+.9, 1.95).xy, z, 3, .4); vine_(P(2.0, 2.2, -.1), 1.8); lantern_(P(f+.35, 2.3, 1.6))
    s = (1, -1, 1, -1)[v]; h = top_+(3.7, 4.2, 3.1, 4.0)[v]; A = [(s*3.9, 3.4, -.1), (s*3.5, 3.2, 2.0), (s*3.0, 3.0, 4.2), (s*2.9, 2.7, 6.3), (s*2.3, 2.1, h-.6), (s*.8, 1.5, h+.05), (-s*1.2, 1.35, h+.2), (-s*2.9, 1.2, h+.7)]
    T = [(a, under(A, x)-V((0, 0, .1))) for a, x, y, h in (((.5, .7, 1.3, 3.5), (2.6, -.9, 1.5, 3.5), (-.6, 1.2, .9, 3.5)), ((.2, 1.4, .3, 3.9), (1.8, .1, .9, 4.0), (3.3, -1.4, 1.5, 4.1)), ((.7, .5, 1.6, 2.9), (2.3, -.7, 1.7, 2.9), (3.6, -1.6, 1.3, 2.9)), ((.3, 1.2, 1.2, 3.8), (2.8, -1.0, 1.4, 3.8), (1.5, .1, 1.3, 3.8)))[v]]; ropes_up(c, (2.1, 2.0, 2.15, 2.05)[v], -.1, T)
    def tree():
        limb(A, [1.25, .95, .8, .7, .5, .34, .26, .14], 11); feet_(s*3.9, 3.4, 1.15, .4); spray_(under(A, -s*2.8), (-s, -.3, .5)); spray_(under(A, -s*1.9), (-s*.3, 1, .3)); spray_(under(A, s*2.2), (.3, .8, .9))
        limb([(s*3.1, 2.9, z-1.9), (s*1.9, 1.3, z-1.0), (0, .1, z-.58), (-s*1.6, -.5, z-.55), (-s*2.9, -.9, z-.25)], [.5, .36, .29, .24, .12], 9); [vine_(under(A, -s*x), l) for x, l in ((1.9, 1.3), (2.6, 2.2))]
    with_tree(tree)
def woven_(a, b):                       # a cloth in its frame, with colored bands
    o = (b-a).cross(V((0, 0, 1))).normalized()*.03; H_ = [.3, .52, .6, .86, .94, 1.0, 1.38]
    for h0, h1, t in zip(H_, H_[1:], ((.9, .86, .78), INDIGO, (.9, .86, .78), CRIMSON, (.9, .86, .78), (.84, .8, .72))): f = [a.lerp(b, k)+V((0, 0, h)) for k, h in ((.1, h0), (.9, h0), (.9, h1), (.1, h1))]; face('linen', [p+o for p in f], t); face('linen', [p-o for p in f[::-1]], tuple(.8*v for v in t))
def work_things(c, r, f, v, z):         # people work below the edge of the roof, because it rains almost all the time
    P = lambda a, q, h=0: V(c)+away(a)*q+V((0, 0, h))
    if v == 0: plates_(*P(f+.85, r).xy, z, 5, .3); bow_(P(f+.55, r+.15), f+PI, 1.35, .15); bow_(P(f+.68, r+.1), f+PI, 1.3, .2); stump_(*P(f+1.15, r).xy, z, .2, .34); bark_basket(*P(f-.8, r).xy, z, .26, .4, True); [flowers_(P(f-a, r+.5, 1.75), INDIGO) for a in (.55, .7, .9, 1.05)]; lantern_(P(f+.4, r+.6, 1.85))
    if v == 1: a, b = P(f+.6, r+.2), P(f+1.2, r+.2); [stick(p, p+V((0, 0, 1.5)), .045) for p in (a, b)]; stick(a+V((0, 0, 1.4)), b+V((0, 0, 1.4)), .04); woven_(a, b); coil(*P(f-.7, r).xy, z, .24); coil(*P(f-1.0, r+.1).xy, z, .2); bark_basket(*P(f-1.35, r).xy, z, .28, .4); lantern_(P(f-.42, r+.6, 1.85)); stump_(*P(f+1.45, r+.1).xy, z, .2, .34)
    if v == 2: [bark_basket(*P(f+a, r+.05).xy, z, .27, .38, a < 1) for a in (.7, .98, 1.3)]; [flowers_(P(f-a, r+.55, 1.75), COPPER) for a in (.5, .65, .82, 1.0, 1.2)]; lantern_(P(f+.42, r+.6, 1.8)); lantern_(P(f-.35, r+.6, 1.8)); plates_(*P(f-1.0, r).xy, z, 3, 1)
    if v == 3: stump_(*P(f+.7, r).xy, z, .24, .42); bark_basket(*P(f+1.0, r+.05).xy, z, .24, .36, True); bow_(P(f-.6, r+.1), f+PI, 1.35, .15); [flowers_(P(f+a, r+.5, 1.75), INDIGO) for a in (.5, .85, 1.1)]; lantern_(P(f-.4, r+.6, 1.85)); [hang_up(P(f+a, r+.5, 1.75)) for a in (.5, .85, 1.1)]; hang_up(P(f-.4, r+.6, 1.85)); plates_(*P(f-.95, r+.05).xy, z, 4, .2)
def braces(c, pts, z=-.3, r=.17):       # crooked wood leans on the trunk below the floor
    for (x, y), (p, q, h) in pts: a, b = V((p, q, h)), V(c)+V((x, y, z)); m = a.lerp(b, .5)+V((0, .25, -.25)); tube((a, a.lerp(m, .6), m, m.lerp(b, .6), b), r, 'oldbark', WEATHER, 6, taper=.7)
def normal_round(v, c=None, f=None, tree=True):  # one family. The roof goes far over the floor
    c = c or (0, 0, (4.6, 4.9, 4.4, 4.7)[v]); z = c[2]; r = (2.5, 2.45, 2.55, 2.5)[v]; f = (FRONT+.1, FRONT-.15, FRONT, FRONT+.3)[v] if f is None else f; W = ([(r*.9, 0), (r, .9), (r*.97, 2.05)], [(r, 0), (r*.98, 2.1)], [(r*.97, 0), (r, 1.9)], [(r*.86, 0), (r, 1.0), (r*.9, 2.0)])[v]; top_ = z+W[-1][1]; R_ = (3.55, 3.6, 3.65, 3.5)[v]; P = lambda a, q, h=0: V(c)+away(a)*q+V((0, 0, h))
    deck(c, R_, (0, .6, 1.57, -.4)[v], .4); logs_below(c, R_*.94, (1.57, .2, .1, .9)[v], 3, .14)
    if v == 2:                          # the front is open, and people work in the dry room
        g = 1.0; bark_wall(c, W, 15, arc=(f+g, f+math.tau-g), inside=True); bark_wall(c, [(r*1.0, 0), (r*1.02, .6)], 5, arc=(f-g, f-.28), inside=True); [stick(P(f+a, r, 0), P(f+a, r, 2.0), .1, n=6) for a in (-g, g, -.28, .3)]; face('dark', [P(f+PI/2+i/10*PI, r*.97, 2.0) for i in range(11)][::-1], (1, 1, 1)); stump_(.5, -.4, z, .3, .5); plates_(-.5, .2, z, 5, .5); bark_basket(1.0, .7, z, .3, .45); [round_window(c, f+a, r, 1.2, .26) for a in (1.6, -1.7, 2.9)]
    else: bark_wall(c, W, 22); [hoop(c, W[1][0]+.05 if len(W) > 2 else r+.05, h, .055, 20) for h in ((.5, 1.35), (.35, 1.0, 1.65), (), (.8,))[v]]; round_door(c, f, r*(.98, .99, 1, .96)[v], .88, .8, 'cloth' if v == 1 else 'boards', (.78, .56, .42)); [round_window(c, f+a, r*(1, .995, 1, 1)[v], 1.3, .28) for a in ((1.0, -1.05, 2.6, -2.4), (.95, 2.0, -1.2), (), (.9, -.95, 2.5))[v]]
    rail_round(c, R_-.1, skip=(f,), step=1.05); e = (c[0], c[1], top_-(.3, .3, .3, -.1)[v]); S_ = ('cone', 'bell', 'cone', 'dome')[v]; H = (3.4, 3.2, 3.1, 2.7)[v]; E = (4.1, 4.15, 4.2, 4.0)[v]; bark_roof(e, E, H, (6, 4, 6, 6)[v], S_, (.42, .38, .28, .6)[v], 19 if tree else (15, 13, 15, 15)[v], (r, top_), t1=(.94, .66, .94, .94)[v], top=v != 1, hang_=14 if tree else 8); tufts(e, E, H, S_, (6, 3, 3, 9)[v] if tree else 3)
    if v == 1: bark_wall(c, [(1.25, 3.2), (1.2, 4.15)], 12); [round_window(c, a, 1.24, 3.75, .17) for a in (f, f+1.6, f-1.6)]; bark_roof((c[0], c[1], z+3.95), 1.95, 1.7, 4 if tree else 3, 'bell', .5, 12, (1.2, z+4.1), poles_=7, hang_=4)    # the smoke leaves between the two roofs
    work_things(c, 3.02, f, v, z)
    if not tree: return
    [vine_(P(a, R_, -.12), l) for a, l in ((.4, 1.6), (2.0, 2.6), (3.5, 1.3), (5.9, .9))]; h = z+W[-1][1]+H+1.3
    if v == 0: climb(P(f, 4.4, -z), P(f, R_, -.05)); lift_(*P(f+1.3, 4.3).xy, 1.1, z+1.9); stick(P(f+1.3, 2.6, 1.6), P(f+1.3, 4.5, 1.95), .07)
    if v == 1: climb_net(P(f+.2, R_-.05, -.05), P(f-.3, R_-.05, -.05), P(f+.25, 5.0, -z+.05), P(f-.32, 5.0, -z+.05), 5, 10)
    if v == 2: climb(P(f+.9, 4.2, -z), P(f+.9, R_, -.05)); leaf_roof(P(f, 2.5, 1.95), f, 2.2, 2.0, .5)
    if v == 3: climb(P(f, 4.3, -z), P(f, R_, -.05)); lift_(*P(f-1.35, 4.2).xy, .4, z+1.9); stick(P(f-1.35, 2.6, 1.6), P(f-1.35, 4.4, 1.95), .07)
    s = (1, -1, -1, 1)[v]; braces(c, [((x, y), (x*.45+s*.5, 3.9, z-3.0+abs(x)*.2)) for x, y in ((-2.2, -.8), (-.4, -1.7), (1.9, -1.0))]); A = [(s*.4, 4.9, h-1.3), (-s*.2, 4.0, h-.3), (-s*1.2, 3.4, h+.15), (-s*2.9, 2.8, h+.6), (-s*4.2, 2.4, h+1.3)]; B = [(s*.9, 4.8, h-.9), (s*1.5, 3.6, h-.05), (s*2.7, 2.9, h+.5)]; T = [under(A if x*s < .3 else B, x)-V((0, 0, .1)) for x in (-1.5, .1*-s, 1.5)]; ropes_up(c, R_-.1, -.1, list(zip((2.6, 1.4, .5), T)))
    def piece():
        limb([(s*1.6, 6.0, -.1), (s*1.0, 5.6, 1.6), (s*.5, 5.3, 3.6), (s*.2, 5.1, 6.0), (s*.6, 4.9, h-1.4), (s*1.2, 4.9, h+.8)], [2.3, 1.8, 1.55, 1.4, 1.2, .9], 14); limb(A, [.75, .5, .36, .26, .12], 9); limb(B, [.5, .32, .14], 8, ends=(0, 1)); [vine_(under(A, -s*x), l) for x, l in ((1.8, 1.4), (2.6, 2.2))]; feet_(s*1.6, 6.0, 2.1, .2, 6); spray_(A[-1], (-s, -.3, .5), 13, .6); spray_(under(A, -s*2.6), (-s*.3, 1, .4), 12, .6); spray_(B[-1], (s, -.2, .5), 13, .6)
    with_tree(piece)
def two_rounds(v):                      # a child has a family, so a second round goes next to the first. It hangs on its own ropes
    z = (4.6, 4.5, 4.9, 4.4)[v]; c = (0, 0, z); a = (-.15, PI+.25, -.55, PI-.35)[v]; dz = (.55, -.75, .9, -.3)[v]; D = (5.3, 5.2, 5.4, 5.2)[v]; f = (FRONT-.35, FRONT+.3, FRONT-.5, FRONT+.2)[v]; q = V((D*math.cos(a), D*math.sin(a), z+dz)); r = 1.75; normal_round((0, 3, 1, 0)[v], c, f, False)
    deck(q, 2.2, a+1.2); logs_below(q, 2.0, a+.4, 2, .11); g = (FRONT+.3, FRONT-.25, FRONT+.1, FRONT-.4)[v]; W = ([(r*.84, -.05), (r, .9), (r*1.02, 1.8)], [(r, 0), (r*.96, 1.75)], [(r*.9, 0), (r, 1.0), (r*.92, 1.85)], [(r*.95, 0), (r*.98, 1.8)])[v]; bark_wall(q, W, 16); hoop(q, r+.05, .9); round_door(q, g, r*.98, .82, .74, 'boards' if v % 2 else 'cloth', (.55, .66, .62)); [round_window(q, g+b, r*.99, 1.2, .23) for b in (1.2, -1.3)]
    e = q+V((0, 0, W[-1][1]-.16)); S_ = ('bell', 'cone', 'dome', 'bell')[v]; H = (2.5, 2.2, 1.9, 2.6)[v]; bark_roof(e, 2.45, H, 5 if v != 2 else 4, S_, (.3, .55, .5, .35)[v], 12, (r, q.z+W[-1][1]), poles_=7, hang_=6); rail_round(q, 2.1, skip=(a+PI, g), step=1.1)
    u = away(a); s = away(a+PI/2); A, B = V(c)+u*3.45-V((0, 0, .06)), q-u*2.1-V((0, 0, .06)); n = max(3, round((B-A).length/.24)); [box('barkslab', A.lerp(B, (i+.5)/n)-V((0, 0, .03)), (.2, .95, .06), Matrix.Rotation(a, 3, 'Z'), tone(.7, 1)) for i in range(n)]; [cord(A+s*k*.46+V((0, 0, h)), B+s*k*.46+V((0, 0, h)), .03, .045) for k in (-1, 1) for h in (0, .7)]
    lantern_(q+away(g+.5)*2.25+V((0, 0, 1.5))); [vine_(q+away(b)*2.1-V((0, 0, .1)), l) for b, l in ((1.2, 1.5), (a+.5, 2.2))]; [vine_(V(c)+away(b)*3.5-V((0, 0, .1)), l) for b, l in ((2.2, 2.2), (4.2, 1.0))]; P = lambda b, k, h=0: V(c)+away(b)*k+V((0, 0, h)); climb(P(f, 4.35, -z), P(f, 3.5, -.05))
    k = 1 if math.cos(a) > 0 else -1; h = z+6.7; A = [(0, 4.9, h-1.2), (k*.8, 3.8, h-.15), (k*2.4, 3.0, h+.3), (k*4.6, 2.65, h+.42), (k*6.6, 2.3, h+.9), (k*7.6, 2.1, h+1.5)]; B = [(-k*.1, 4.9, h-.9), (-k*.7, 3.7, h), (-k*1.8, 3.1, h+.2), (-k*3.2, 2.7, h+.9)]; T = [under(B if x < 0 else A, x*k)-V((0, 0, .1)) for x in (-1.4, .6, 1.5)]; ropes_up(c, 3.4, -.1, list(zip((2.6, 1.5, .55) if k > 0 else (.55, 1.5, 2.6), T))); ropes_up(q, 2.05, -.1, [(g_, under(A, q.x+x)-V((0, 0, .1))) for g_, x in ((2.5, -.9), (.6, .9), (1.57, 0))]); braces(c, [((x, y), (x*.45, 3.9, z-2.9)) for x, y in ((-2.1, -.9), (1.9, -1.0))])
    def piece(): limb([(-k*1.4, 6.0, -.1), (-k*.9, 5.6, 1.6), (-k*.4, 5.3, 3.6), (0, 5.1, 6.0), (k*.1, 4.9, h-1.0), (-k*.4, 4.9, h+1.2)], [2.3, 1.8, 1.55, 1.4, 1.2, .85], 14); limb(A, [.8, .55, .42, .32, .2, .09], 9); limb(B, [.55, .36, .26, .11], 8, ends=(0, 1)); feet_(-k*1.4, 6.0, 2.1, .2, 6); [spray_(p, d_, 12, .6) for p, d_ in ((A[-1], (k, -.3, .5)), (under(A, k*5.2), (k*.3, 1, .4)), (under(A, k*3.2), (k*.4, .9, .5)), (B[-1], (-k, -.2, .5)))]; [vine_(under(A, k*x), l) for x, l in ((3.4, 1.5), (6.4, 2.0))]
    with_tree(piece)
def root_house(v):                      # the floor stands on short posts of dead wood, so the rain runs off below it
    z = (1.1, 1.5, 1.25, .95)[v]; c = V((0, 0, z)); r = (2.5, 2.45, 2.5, 2.55)[v]; f = (FRONT-.2, FRONT+.35, FRONT+.1, FRONT-.4)[v]; R_ = 3.3; P = lambda a, q, h=0: c+away(a)*q+V((0, 0, h)); deck(c, R_, (.3, 1.2, 0, -.6)[v], .4); logs_below(c, 3.1, (.3+1.57, 1.2+1.57, 1.57, 1.0)[v], 3, .14)
    for i in range(9): a = i/9*math.tau+.2; p = P(a, 2.85); stick((p.x+rnd.uniform(-.1, .1), p.y+rnd.uniform(-.1, .1), -.05), (p.x, p.y, z-.12), rnd.uniform(.11, .17), n=6, taper=.9, parts=2)
    W = ([(r*.95, 0), (r, 1.0), (r*.94, 2.0)], [(r*.98, 0), (r, 2.1)], [(r*.9, 0), (r, 1.1), (r*1.0, 2.0)], [(r, 0), (r*.96, 1.0), (r*.84, 1.9)])[v]; bark_wall(c, W, 21); [hoop(c, r+.05, h, .055, 20) for h in ((.7, 1.4), (.5, 1.1, 1.7), (1.0,), (.45, 1.0))[v]]; round_door(c, f, r*(.985, .99, .97, .985)[v], .88, .8, 'cloth' if v == 2 else 'boards', (.8, .72, .5)); [round_window(c, f+a, r*(1, .995, 1, .97)[v], 1.25, .28) for a in ((1.0, -1.1, 2.4), (1.1, -.95, -2.3), (.95, 2.2, -1.5), (1.2, -1.2, 2.9))[v]]
    top_ = z+W[-1][1]; e = (0, 0, top_-(.3, .25, .1, .3)[v]); S_ = ('bell', 'cone', 'dome', 'cone')[v]; H = (3.3, 2.9, 2.6, 3.5)[v]; E = (3.95, 3.9, 3.9, 4.0)[v]; bark_roof(e, E, H, 6, S_, (.5, .32, .66, .42)[v], 18, (r, top_), hang_=14, lean_=((0, 0), (.3, 0), (0, 0), (-.35, .2))[v]); tufts(e, E, H, S_, (6, 4, 9, 5)[v]); rail_round(c, R_-.08, skip=(f,), step=1.1)
    m = round(z/.24)
    for i in range(m): p = P(f, R_+.18+.3*(m-1-i), -z+.24*i); t = away(f+PI/2)*rnd.uniform(.5, .62); tube((p-t+V((0, 0, .1)), p+t+V((0, 0, .1))), .14, 'oldbark', WEATHER, 6)     # steps of round wood
    work_things(c, 2.92, f, (2, 0, 3, 1)[v], z); Q = lambda a, q: P(a, q).xy
    if v == 0: [bark_basket(*Q(f+a, 4.3), 0, .3, .42, a > 1) for a in (.75, 1.0)]; stump_(*Q(f-.7, 4.5), 0, .3, .4)
    if v == 1: [stick((*Q(f-.8-.06*i, 4.3+.17*i), .12), (*Q(f-1.35-.03*i, 4.4+.17*i), .12), .11) for i in range(3)]; plates_(*Q(f+.8, 4.3), 0, 6, .3)
    if v == 2: leaf_roof(P(f, 2.4, 2.0), f, 2.5, 2.1, .6); stump_(*Q(f+.75, 4.4), 0, .28, .42); stump_(*Q(f+.95, 4.6), 0, .22, .36)
    if v == 3: a, b = P(f+.75, 4.6, -z), P(f+1.2, 4.9, -z); [stick(p, p+V((0, 0, 1.7)), .05) for p in (a, b)]; stick(a+V((0, 0, 1.6)), b+V((0, 0, 1.6)), .045); [flowers_(a.lerp(b, k)+V((0, 0, 1.58)), CRIMSON, .6) for k in (.15, .38, .62, .85)]; bark_basket(*Q(f+.95, 4.3), 0, .3, .42)
    s = (1, -1, 1, -1)[v]; ropes_up(c, R_-.1, 1.9, [(.9 if s > 0 else 2.24, V((s*2.6, 3.6, 4.6)))]) if v in (1, 3) else None
    def piece():                        # the root is as high as a house
        if v == 0: limb([(-7.0, -.6, -.5), (-5.4, 1.6, .35), (-3.9, 3.6, 1.0), (-1.6, 4.9, 2.0), (1.2, 5.6, 3.5), (3.6, 6.0, 5.6), (4.8, 6.2, 8.2)], [.5, .85, 1.1, 1.35, 1.6, 1.8, 1.9], 13); limb([(2.0, 5.4, 3.0), (3.9, 4.2, 1.6), (5.0, 2.4, .6), (5.6, .6, -.2)], [1.0, .8, .6, .3], 10, ends=(0, 1))
        if v == 1: limb([(6.4, -1.4, -.4), (5.2, 1.0, .3), (4.0, 3.0, 1.3), (2.0, 4.6, 3.0), (-.6, 5.2, 4.8), (-3.2, 5.4, 6.2), (-4.8, 5.6, 8.4)], [.4, .75, 1.0, 1.3, 1.5, 1.7, 1.8], 13); limb([(-2.6, 5.2, 5.8), (-4.2, 4.2, 3.6), (-5.0, 2.6, 1.5), (-5.4, .6, .2), (-5.6, -.8, -.4)], [1.1, .95, .8, .6, .3], 10, ends=(0, 1))
        if v == 2: limb([(-5.6, 5.6, -.4), (-4.2, 4.9, 1.6), (-2.2, 4.5, 3.4), (.4, 4.4, 4.0), (2.8, 4.5, 3.2), (4.6, 4.7, 1.4), (5.6, 4.9, -.4)], [.8, 1.05, 1.2, 1.25, 1.15, 1.0, .8], 13); limb([(.2, 4.8, 3.6), (.8, 5.8, 5.4), (1.0, 6.6, 8.0)], [1.3, 1.5, 1.7], 12, ends=(0, 1))
        if v == 3: limb([(-6.6, -2.2, -.3), (-5.4, -.2, .3), (-4.5, 1.8, .9), (-3.2, 3.8, 2.2), (-1.4, 5.0, 4.2), (-.2, 5.6, 6.4), (.2, 5.8, 8.6)], [.35, .6, .85, 1.1, 1.4, 1.7, 1.85], 13); limb([(.2, 5.2, 4.4), (1.9, 4.6, 2.4), (3.6, 3.7, .9), (5.0, 2.6, -.2)], [1.1, .9, .7, .35], 10, ends=(0, 1))
    with_tree(piece)
def hanging_fruit(v):                   # it hangs like a fruit below a branch. In a wind, it swings
    z = (2.6, 3.0, 2.4, 2.8)[v]; c = V((0, 0, z)); f = (FRONT, FRONT+.3, FRONT-.3, FRONT+.15)[v]; B = ([(.25, 0), (1.05, .35), (1.62, 1.05), (1.75, 1.8), (1.5, 2.6), (.95, 3.3), (.35, 3.85)], [(.5, 0), (1.35, .3), (1.72, 1.0), (1.72, 1.9), (1.6, 2.5)], [(.12, -.35), (.8, .25), (1.45, .95), (1.75, 1.8), (1.68, 2.5), (1.15, 3.2), (.4, 3.7)], [(.3, 0), (1.2, .4), (1.7, 1.2), (1.62, 2.1), (1.1, 2.95), (.45, 3.6), (.22, 4.0)])[v]; n = 18; tw = (.05, 0, .16, -.1)[v]; E = [[c+away((i+.5)/n*math.tau+tw*k)*(r+e)+V((0, 0, h)) for k, (r, h) in enumerate(B)] for i in range(n) for e in (0,)]; off = [rnd.uniform(-.03, .05) for _ in range(n)]
    for i in range(n):                  # long pieces of bark from the top to the bottom. Each one goes a little over the next
        t = tone(.7, 1, .025); u0 = rnd.uniform(0, 12); m = 'oldbark' if i % 3 else 'barkslab'; Q = lambda g, k: c+away((i+g)/n*math.tau+tw*k)*(B[k][0]+off[i])+V((0, 0, B[k][1]))
        for k in range(len(B)-1): a, b, p, q = Q(.38, k), Q(1.62, k), Q(1.62, k+1), Q(.38, k+1); w = tuple(x*rnd.uniform(.94, 1.02) for x in t); [face(m, g, w, c, q-a, u0) for g in ((a, b, p), (a, p, q))]
    face('oldbark', [E[i][0] for i in range(n)][::-1], (.5, .47, .43)); R_ = lambda h: float(np.interp(h, [q for _, q in B], [p for p, _ in B])); [hoop(c, R_(h)+.07, h, .07, 18) for h in ((.55, 2.45, 3.0), (.4, 2.3), (.5, 1.2, 2.75), (.5, 2.3, 3.2))[v]]
    h = (1.35, 1.2, 1.55, 1.45)[v]; y = h-.78; round_door(c, f, R_(h)-.03, h, .72, 'cloth' if v in (1, 2) else 'boards', ((1, 1, 1), (.72, .46, .4), (.6, .7, .8), (1, 1, 1))[v]); [round_window(c, f+a, R_(h+.35)-.03, h+.35, .25) for a in ((1.2, -1.3, 2.8), (1.15, -1.2), (1.3, -1.1, 3.0), (1.1, 2.5, -1.4))[v]]; P = lambda a, q, e=0: c+away(a)*q+V((0, 0, e))
    M = Matrix.Rotation(f, 3, 'Z'); [box('barkslab', P(f, R_(y)+.1+.26*i, y-.12), (.23, 1.5-.16*i, .08), M, tone(.72, 1)) for i in range(4)]; [cord(P(f, R_(y)+.95, y-.1)+away(f+PI/2)*s*.45, P(f+s*.35, R_(2.3)+.05, 2.35), .0, .045) for s in (-1, 1)]; [stick(P(f+s*.3, R_(.3)+.05, .35), P(f, R_(y)+.9, y-.16)+away(f+PI/2)*s*.4, .05, bend=.03) for s in (-1, 1)]     # a small floor before the door
    if v == 1: bark_roof(P(0, 0, 2.35), 2.35, 1.9, 5, 'dome', .55, 13, (1.55, c.z+2.45), poles_=8, hang_=8, top=False, t1=.9); tufts(P(0, 0, 2.35), 2.35, 1.9, 'dome', 5); H = 4.15
    else: H = B[-1][1]; r = (1.35, 0, 1.5, 1.2)[v]; bark_roof(P(0, 0, H-.95), r, 1.25, 3, 'bell', (.5, 0, .35, .6)[v], 10, None, hang_=5, top=False)
    tip = P(0, 0, H+.35); loft('barkslab', [ring(0, 0, .3, tip.z-.35, 8), ring(0, 0, .16, tip.z, 8), ring(0, 0, .22, tip.z+.25, 8)], [.02, 0, .03], t=(.7, .95)); hoop((0, 0, 0), .2, tip.z, .09, 8); D = (2.0, 1.6, 2.2, 1.8)[v]; X = V((0, 0, tip.z+D)); [cord(tip+away(g)*.1-V((0, 0, .1)), X+away(g)*.16, w=.07) for g in (0, 2.1, 4.2)]; [hoop((0, .0, 0), .3, X.z+.1*i-.1, .06, 8) for i in range(2)]
    climb(P(f, R_(y)+1.5, -z), P(f, R_(y)+1.0, y-.1)); lantern_(P(f+.55, R_(2.2)+.25, 2.1), .25); stick(P(f+.55, R_(2.2)-.1, 2.1), P(f+.55, R_(2.2)+.35, 2.15), .04); [vine_(P(a, R_(.6), .4), l) for a, l in ((.3, 1.1), (1.9, 1.7), (3.3, .9))]
    if v == 0: [flowers_(P(f-.6-.2*i, R_(2.45)+.16, 2.4), INDIGO) for i in range(3)]
    if v == 1: bow_(P(f-.5, 1.75, .5), f+PI, 1.3, .1); lift_(*P(f+1.5, 2.35).xy, .5, z+2.6)
    if v == 2: [flowers_(P(f+.9+.2*i, R_(2.7)+.16, 2.7), COPPER) for i in range(3)]
    if v == 3: coil(*P(f, R_(y)+.75, 0).xy, z+y-.04, .17)
    def piece(): s = (1, -1, 1, -1)[v]; z_ = X.z+.28; A = limb([(s*4.6, 1.6, z_-1.3), (s*3.0, .9, z_-.35), (s*1.2, .2, z_+.02), (0, 0, z_), (-s*1.6, -.2, z_+.25), (-s*3.2, -.7, z_+.8)], [.55, .42, .33, .29, .22, .09], 10, color=((.5, .44, .36), (.66, .58, .48))); limb([(-s*1.0, -.1, z_+.15), (-s*1.8, .6, z_+.7), (-s*2.3, 1.1, z_+1.5)], [.16, .11, .05], 7, color=((.5, .44, .36), (.66, .58, .48))); [leaf_roof((-s*a, b, z_+e), g, 1.7, .95, .5) for a, b, e, g in ((3.1, -.7, .8, PI/2+s*1.2), (2.2, 1.0, 1.4, 1.2), (2.9, -.6, .7, -1.2), (2.2, 1.1, 1.5, PI/2+s*1.9))]; [vine_(under(A, -s*a), l) for a, l in ((1.4, 1.5), (2.3, 1.0))]
    with_tree(piece)
# ---------- The Sorenai. Vaults of salt blocks, half in the ground. The wind blows salt against them
MAKE['saltblock'] = lambda: clay('#ece8e1', .7); MAKE['blownsalt'] = lambda: even('#e9e1d3', 1.4, .03); MAKE['jar'] = lambda: clay('#9a6a4a', .8); MAKE['pinkmeat'] = lambda: clay('#d98378', 1.1)
RUST, HONEY, SHRIMP, UMBER = (.68, .4, .28), (.85, .66, .42), (.78, .42, .4), (.56, .46, .38)
def salt_tone(a=.8, b=1.0): k = rnd.random(); return tuple(x*y for x, y in zip(tone(a, b, .012), (1, .95, .91) if k < .14 else (.95, .97, .985) if k < .34 else (1, .99, .965)))
def tile_(q, n, e, t, mat='saltblock', c=.035, jit=.012):   # one block that stands out of its wall. q: its corners, seen from outside
    m = sum(q, V((0, 0, 0)))/len(q); top = [p+(m-p).normalized()*c+n*(e+rnd.uniform(-jit, jit)) for p in q]; face(mat, top, t, None, q[-1]-q[0], rnd.uniform(0, 9), rnd.uniform(0, 9)); [face(mat, (q[i], q[j], top[j], top[i]), tuple(.72*v for v in t)) for i in range(len(q)) for j in [(i+1) % len(q)]]
def arch_line(R_, H, UP, p=1.0, n=24): return [(-R_, 0.)]+[(R_*math.sin(a), H+UP*max(0, math.cos(a))**p) for a in np.linspace(-PI/2, PI/2, n+1)]+[(R_, 0.)]
def salt_vault(o, d, L, R_, H, UP, p=1.0, w=.72, step=.74, rough=.035, start=0):    # arches of salt blocks, one beside the other. o: the start of its middle line, d: where it goes
    o, d = V(o), V(d).normalized(); s = V((-d.y, d.x, 0)); A = np.array(arch_line(R_, H, UP, p)); cum = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; T_ = cum[-1]; g = lambda f: V((0, 0, 0))+s*float(np.interp(f*T_, cum, A[:, 0]))+V((0, 0, float(np.interp(f*T_, cum, A[:, 1]))))
    def nn(f): t = g(min(1, f+.02))-g(max(0, f-.02)); return s.cross(d).normalized()*0+V((0, 0, 1))*t.dot(s)-s*t.z
    n = max(1, round(L/w)); m = max(5, round(T_/step)); xs = [start+(L-start)*i/n+(rnd.uniform(-.07, .07) if 0 < i < n else 0) for i in range(n+1)]
    for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
        k = rnd.uniform(-rough, rough); F = [0]+[(j+(.5 if i % 2 else 0)+rnd.uniform(-.12, .12))/m for j in range(1, m)]+[1]; t0 = rnd.uniform(.94, 1)
        for f0, f1 in zip(F, F[1:]): N = nn((f0+f1)/2).normalized(); tile_([o+d*x0+g(f0), o+d*x1+g(f0), o+d*x1+g(f1), o+d*x0+g(f1)], N, .07+k+rnd.uniform(-.022, .022), tuple(t0*v for v in salt_tone()))
    G = [[o+d*x+g(j/m)*1-nn(j/m).normalized()*.03 for j in range(m+1)] for x in (start, L)]; [face('saltblock', (G[0][j], G[1][j], G[1][j+1], G[0][j+1]), (.6, .58, .55)) for j in range(m)]
def front_of(o, d): d = V(d).normalized(); return at(V(o), V((0, 0, 1)).cross(d))[0]
def salt_end(o, d, R_, H, UP, p=1.0, hole=None, C=.43):     # the wall at the end of a vault. hole: middle, half width and height of a door
    P = front_of(o, d); top = lambda x: H+UP*max(0, 1-(x/R_)**2)**(p/2) if abs(x) < R_ else H; n = V(d).normalized(); xs = [-R_+2*R_*i/14 for i in range(15)]; [face('saltblock', [P(a, 0, -.02), P(b, 0, -.02), P(b, top(b), -.02), P(a, top(a), -.02)], (.6, .58, .55)) for a, b in zip(xs, xs[1:])]
    z = 0
    while z < H+UP-.12:
        h = C*rnd.uniform(.88, 1.12); e_ = max((x for x in np.linspace(0, R_, 40) if top(x) > z+.1), default=0); x = -e_
        while x < e_-.12:
            x1 = x+rnd.uniform(.5, .95); x1 = e_ if e_-x1 < .3 else x1; a, b = x, x1; x = x1
            if hole and z < hole[2]:
                l, r = hole[0]-hole[1], hole[0]+hole[1]
                if a < l < b: b = l
                elif a < r < b: a = r
                elif a >= l and b <= r: continue
                if b-a < .12: continue
            q = [P(a, z), P(b, z), P(b, min(z+h, top(b))), P(a, min(z+h, top(a)))]
            if min(top(a), top(b))-z > .06: tile_(q, n, rnd.uniform(.03, .1), salt_tone())
        z += h
    voussoirs(P, [(x*1.01, z*1.01) for x, z in arch_line(R_, H, UP, p)], 'saltblock', round(R_*7), .3, .17, .3, True)
def salt_porch(o, d, L, R_=.72, H=.95, UP=.6, close='cloth', color=RUST, open_=.45, n=None, start=0):   # a short vault before the door keeps the heat and the cold out
    o, d = V(o), V(d).normalized(); salt_vault(o, d, L, R_+.2, H, UP+.2, 1, .55, .55, .025, start); P = front_of(o+d*L, d); A = arch_line(R_, H, UP, n=8); deep = min(.55, L*.9); [face('saltblock', [P(a, b, .05), P(c, e, .05), P(c, e, -deep), P(a, b, -deep)][::-1], (.6, .57, .53)) for (a, b), (c, e) in zip(A, A[1:])]
    face('dark', [P(a, b, -deep) for a, b in A][::-1], (1, 1, 1)); voussoirs(P, A, 'saltblock', 9, .32, .15, .25, True)
    if close == 'cloth':                # folds of cloth, pulled to one side
        X = np.linspace(-R_, R_*(1-2*open_), 5); zt = lambda x: float(np.interp(x, [a for a, _ in A[1:-1]], [b for _, b in A[1:-1]]))
        for i, (a, b) in enumerate(zip(X, X[1:])): e0, e1 = ((-.2, -.1), (-.1, -.2))[i % 2]; w = (.8, 1)[i % 2]; face('linen', [P(a, .05, e0), P(b, .05+.05*(i % 2), e1), P(b, zt(b), e1), P(a, zt(a), e0)], tuple(w*v for v in color)); [face('linen', [P(a, z, e0+.006), P(b, z, e1+.006), P(b, z+.07, e1+.006), P(a, z+.07, e0+.006)], (.92*w, .86*w, .76*w)) for z in (.24, .38)]
    if close == 'slab': face('saltblock', [P(x*.98, z*.98, -.16) for x, z in A][::-1], (.84, .8, .74)); [face('dark', [P(x, z, -.15), P(x+.3, z, -.15), P(x+.3, z+.06, -.15), P(x, z+.06, -.15)], (1, 1, 1)) for x, z in ((-.15, .8),)]
    return P
def round_slab(x, y, r=.78, a=0, lean_=.28):    # a round slab of salt rolls before the door
    d = V((math.cos(a), math.sin(a), 0)); s = V((-d.y, d.x, 0)); up = (V((0, 0, 1))-d*lean_).normalized(); c = V((x, y, r*up.z)); n = up.cross(s)*-1; n = n if n.dot(d) > 0 else -n; N = 12; F = [c+(s*math.cos(i/N*math.tau)+up*math.sin(i/N*math.tau))*r*rnd.uniform(.96, 1.03) for i in range(N)]; f = [p+n*.09 for p in F]; b = [p-n*.09 for p in F]; t = (.93, .89, .84)
    sgn = 1 if (F[1]-F[0]).cross(F[2]-F[0]).dot(n) > 0 else -1; face('saltblock', f[::sgn], t); face('saltblock', b[::-sgn], t); [face('saltblock', (b[i], b[j], f[j], f[i])[::sgn], tuple(.75*v for v in t)) for i in range(N) for j in [(i+1) % N]]; g = [c+n*.1+(s*math.cos(i/6*math.tau)+up*math.sin(i/6*math.tau))*r*.2 for i in range(6)]; face('dark', g[::sgn], (1, 1, 1))
def blown_salt(shapes, h, w, paths=(), step=.62, seed_=0, cap=1.7, deep=.7):   # the wind brings salt and sand. shapes: rectangles (x0, y0, x1, y1) or circles (x, y, r). h, w: height and width, from the direction. paths: the ways to the doors
    def dist(x, y):
        D = []
        for q in shapes:
            if len(q) == 3: D.append(math.hypot(x-q[0], y-q[1])-q[2])
            else: a, b = max(q[0]-x, x-q[2]), max(q[1]-y, y-q[3]); D.append(math.hypot(max(a, 0), max(b, 0))+min(0, max(a, b)))
        return min(D)
    X0, X1 = min(q[0]-(q[2] if len(q) == 3 else 0) for q in shapes), max(q[0]+q[2] if len(q) == 3 else q[2] for q in shapes); Y0, Y1 = min(q[1]-(q[2] if len(q) == 3 else 0) for q in shapes), max(q[1]+q[2] if len(q) == 3 else q[3] for q in shapes); cx, cy = (X0+X1)/2, (Y0+Y1)/2; M_ = max(w(a) for a in np.linspace(0, math.tau, 30))+step
    nx, ny = round((X1-X0+2*M_)/step), round((Y1-Y0+2*M_)/step); G = {}
    for i in range(nx+1):
        for j in range(ny+1):
            x, y = X0-M_+i*step+rnd.uniform(-.13, .13), Y0-M_+j*step+rnd.uniform(-.13, .13); a = math.atan2(y-cy, x-cx); W = w(a); d = dist(x, y)
            if d > W: q = .05; gx, gy = (dist(x+q, y)-dist(x-q, y))/2/q, (dist(x, y+q)-dist(x, y-q))/2/q; k = min(d-W, step*1.5); x, y, z = x-gx*k, y-gy*k, 0
            else: z = h(a)*(1-d/W)**1.35*(1+.16*math.sin(x*1.3+seed_)*math.sin(y*1.1+seed_*2))+rnd.uniform(-.035, .035)*min(1, h(a)*(1-d/W)); z = min(z, cap+.08*math.sin(x*2+y))-max(0, -deep-d)*1.3
            for (px, py), (qx, qy), r in paths: ux, uy = qx-px, qy-py; t = min(1, max(0, ((x-px)*ux+(y-py)*uy)/(ux*ux+uy*uy))); e = (math.hypot(x-px-ux*t, y-py-uy*t)-r)/.75; z *= min(1, max(0, e))
            G[i, j] = V((x, y, max(0, z)))
    for i in range(nx):
        for j in range(ny):
            p, q, r, t = G[i, j], G[i+1, j], G[i+1, j+1], G[i, j+1]
            for f in ((p, q, r), (p, r, t)) if rnd.random() < .5 else ((p, q, t), (q, r, t)):
                if max(v.z for v in f) > .015: face('blownsalt', f, tone(.86, 1, .012), None, (0, 1, 0))
def crystals_(x, y, z=0, n=4, k=.3):     # salt grows in cubes
    for _ in range(n): s = k*rnd.uniform(.45, 1.1); M = Matrix.Rotation(rnd.uniform(0, 3), 3, 'Z') @ Matrix.Rotation(rnd.uniform(-.5, .5), 3, 'X') @ Matrix.Rotation(rnd.uniform(-.5, .5), 3, 'Y'); box('saltblock', (x+rnd.uniform(-k, k), y+rnd.uniform(-k, k), z+s*.15), (s, s, s), M, tuple(min(1, 1.06*v) for v in salt_tone(.9, 1)))
def globe_(x, y, r=.35, broken=False, z=0):     # the salt globe: white with salt, and pink inside
    a0 = rnd.random(); R = lambda k, h, j=0: [p+V((rnd.uniform(-j, j), rnd.uniform(-j, j), rnd.uniform(-j, j))) for p in ring(x, y, r*k, z+r*h, 8, a0)]
    if not broken: loft('saltblock', [R(.55, 0), R(.96, .45, .03*r), R(.98, 1.05, .03*r), R(.62, 1.6, .03*r), R(.15, 1.82)], t=(.9, 1)); return
    A = R(1, 1.0, .05*r); E = [p+V((0, 0, r*rnd.uniform(.1, .55))) for p in R(.9, 1.0)]; loft('saltblock', [R(.55, 0), R(.96, .45, .03*r), A, E], t=(.9, 1), top=False); c2 = [V((x, y, z+r*.45)).lerp((E[i]+E[(i+1) % 8])/2, .3)-V((0, 0, r*.12)) for i in range(8)]; eye = V((x, y, z+r*2.5))
    for f, t in [((E[i], E[(i+1) % 8], c2[i]), tone(.82, 1)) for i in range(8)]+[((E[i], c2[i], c2[i-1]), tone(.72, .9)) for i in range(8)]+[(tuple(c2), (.7, .66, .62))]: n = (f[1]-f[0]).cross(f[2]-f[0]); face('pinkmeat', f if n.dot(eye-f[0]) > 0 else f[::-1], t)
def jar_(x, y, h=.75, z=0, color=None): r = h*.36; loft('jar', [ring(x, y, r*.6, z, 8), ring(x, y, r, z+h*.5, 8), ring(x, y, r*.85, z+h*.76, 8), ring(x, y, r*.5, z+h*.9, 8), ring(x, y, r*.62, z+h, 8)], t=(.8, 1), top=False); face('dark', ring(x, y, r*.5, z+h*.94, 8), (1, 1, 1)); color and hoop((x, y, 0), r*.97, z+h*.66, .05, 8, 'linen')
def shrimps_(a, b, n=9, sag=.18):       # red shrimp dry on a rope
    a, b = V(a), V(b); cord(a, b, sag, .03, 4); u = (b-a).normalized(); o = u.cross(V((0, 0, 1))).normalized()
    for i in range(n): k = (i+.5)/n; p = a.lerp(b, k)-V((0, 0, sag*4*k*(1-k))); l = rnd.uniform(.2, .32); f = [p-u*.045, p+u*.045, p+u*.07-V((0, 0, l*.6))+o*.04, p-u*.02-V((0, 0, l)), p-u*.07-V((0, 0, l*.5))]; t = tone(.78, 1, .05); f = f[::-1]; face('pinkmeat', f, tuple(x*y for x, y in zip(t, (1, .66, .55)))); face('pinkmeat', f[::-1], tuple(x*y*.8 for x, y in zip(t, (1, .66, .55))))
def salt_post(x, y, h=1.7, w=.34, z=0):  # there is no wood, so posts are of salt blocks too
    n = round(h/.42); [box('saltblock', (x+rnd.uniform(-.02, .02), y+rnd.uniform(-.02, .02), z+h*(i+.5)/n), (w*rnd.uniform(.9, 1.06), w*rnd.uniform(.9, 1.06), h/n-.015), Matrix.Rotation(rnd.uniform(-.12, .12), 3, 'Z'), salt_tone()) for i in range(n)]
def shade_(a, b, c, d, color, sag=.22): # a cloth between the house (a, b) and two posts (c, d)
    a, b, c, d = map(V, (a, b, c, d)); m, n = 4, 3; G = [[a.lerp(b, i/m).lerp(d.lerp(c, i/m), j/n)-V((0, 0, sag*4*(i/m)*(1-i/m)*(.3+.7*j/n)+sag*2*(j/n)*(1-j/n))) for i in range(m+1)] for j in range(n+1)]
    for j in range(n):
        for i in range(m): q = [G[j][i], G[j][i+1], G[j+1][i+1], G[j+1][i]]; t = tuple((1, .9)[i % 2]*v for v in ((.9, .84, .74) if j == 2 else color)); up = (q[1]-q[0]).cross(q[2]-q[0]).z > 0; q = q if up else q[::-1]; face('linen', q, t, None, a-d); face('linen', q[::-1], tuple(.62*v for v in t), None, a-d)
def pane_(P, x, z, w=.42, h=.42): face('lit', [P(x-w/2, z, .13), P(x+w/2, z, .13), P(x+w/2, z+h, .13), P(x-w/2, z+h, .13)], (.96, .86, .7)); [bar(P, x-w/2-.14, x+w/2+.14, z_, .06, .16, .2, 'saltblock') for z_ in (z-.07, z+h+.07)]; [face_post(P, x+s*(w/2+.07), z, h) for s in (-1, 1)]     # a pane of clear salt lets a little light through
def face_post(P, x, z, h): o = P(0, 0, 1)-P(0, 0, 0); beam(P(x, z, .1), P(x, z+h, .1), .14, .16, 'saltblock', up=o, t=salt_tone())
def sign_of_clan(P, x, z, kind, r=.36):  # the sign of the clan, cut into a round piece of salt
    c = lambda k, n=10, a0=0, X=0, Z=0, e=.17: [P(x+X+k*math.cos(a0+i/n*math.tau), z+Z+k*math.sin(a0+i/n*math.tau), e) for i in range(n)]; A, B = c(r, e=.05), c(r*.96, e=.17); face('saltblock', B, (1, .97, .92)); [face('saltblock', (A[i], A[(i+1) % 10], B[(i+1) % 10], B[i]), (.68, .65, .6)) for i in range(10)]; face('saltblock', A[::-1], (.7, .67, .62)); dk = lambda q: face('jar', q, (.6, .5, .46))
    if kind == 0: dk(c(r*.2, 6, e=.178)); [dk(c(r*.11, 5, X=r*.62*math.cos(g), Z=r*.62*math.sin(g), e=.178)) for g in np.arange(6)/6*math.tau]                # a disc with six dots
    if kind == 1: [dk([P(x+r*a*w, z+r*(b+k), .178) for a, k in ((-1, 0), (1, 0), (.8, .3), (-.8, .3))]) for b, w in ((-.62, .58), (-.2, .44), (.22, .3))]     # three stones
    if kind == 2: [dk([P(x+r*(.14*math.cos(g)), z+r*.14*math.sin(g), .178), P(x+r*.5*math.cos(g-.4), z+r*.5*math.sin(g-.4), .178), P(x+r*.82*math.cos(g), z+r*.82*math.sin(g), .178), P(x+r*.5*math.cos(g+.4), z+r*.5*math.sin(g+.4), .178)]) for g in np.arange(4)/4*math.tau+.78]       # four leaves
    if kind == 3: [dk([P(x+r*(a+p*w), z+r*(b+q*w), .178) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]) for a, b, w in ((-.48, -.44, .2), (-.1, -.12, .15), (.2, .2, .11), (.42, .48, .08))]     # steps that become smaller
def air_hole(p, k=.5, h=.45):           # the smoke and the hot air leave here
    x, y, z = p; [box('saltblock', (x+a*k*.42, y+b*k*.42, z+h*.3), ((.24, k*1.05)[b != 0], (.24, k*1.05)[a != 0], h*1.2), None, salt_tone()) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]; face('dark', [(x-k*.3, y-k*.3, z+h*.75), (x+k*.3, y-k*.3, z+h*.75), (x+k*.3, y+k*.3, z+h*.75), (x-k*.3, y+k*.3, z+h*.75)], (1, 1, 1)); [box('saltblock', (x+a*k*.42, y+b*k*.42, z+h*1.0), (.15, .15, .25), None, salt_tone()) for a in (-1, 1) for b in (-1, 1)]; box('saltblock', (x, y, z+h*1.35), (k*1.35, k*1.35, .1), Matrix.Rotation(.1, 3, 'Z'), salt_tone())
def cheeks(o, d, hs=(.75, .55, .32), gap=1.12, l=.62):      # low walls hold the blown salt back from the way in
    o, d = V(o), V(d).normalized(); s = V((-d.y, d.x, 0)); M = Matrix.Rotation(math.atan2(d.y, d.x), 3, 'Z'); [box('saltblock', o+d*(l*(i+.5)+.1)+s*k*gap+V((0, 0, h/2)), (l-.02, .34*rnd.uniform(.9, 1.1), h), M @ Matrix.Rotation(rnd.uniform(-.06, .06), 3, 'Z'), salt_tone()) for i, h in enumerate(hs) for k in (-1, 1)]; [box('saltblock', o+d*(.28+.66*i)+V((0, 0, .02)), (.6, 1.3*rnd.uniform(.8, 1), .07), M @ Matrix.Rotation(rnd.uniform(-.09, .09), 3, 'Z'), salt_tone(.76, .88)) for i in range(len(hs)+1)]
def block_pile(x, y, n=(3, 2, 1), a=0): M = Matrix.Rotation(a, 3, 'Z'); [box('saltblock', V((x, y, .17+.34*k))+M @ V(((i-(m-1)/2)*.68+rnd.uniform(-.04, .04), rnd.uniform(-.04, .04), 0)), (.64, .42, .33), M @ Matrix.Rotation(rnd.uniform(-.1, .1), 3, 'Z'), salt_tone(.86, 1)) for k, m in enumerate(n) for i in range(m)]
SOUTH, EASTW, WESTW = (0, -1, 0), (1, 0, 0), (-1, 0, 0)
def lobe(a0, lo, hi, p=2, extra=0): return lambda a: lo+(hi-lo)*max(0, math.cos(a-a0))**p+extra*math.sin(3*a+a0)
def salt_dome(R_, H, UP, p=1.0, n0=17, rough=.03, top_=.94):  # rings of blocks that hold each other
    A = np.array([(R_, 0.)]+[(R_*math.cos(a)**p, H+UP*math.sin(a)) for a in np.linspace(0, PI/2*top_, 20)]); cum = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; K = round(cum[-1]/.5); g = lambda f: (float(np.interp(f*cum[-1], cum, A[:, 0])), float(np.interp(f*cum[-1], cum, A[:, 1])))
    for k in range(K):
        (r0, z0), (r1, z1) = g(k/K), g((k+1)/K); n = max(5, round(n0*(r0+r1)/2/R_)); s = rnd.random(); e = rnd.uniform(-rough, rough)
        for i in range(n):
            a0, a1 = (i+s)/n*math.tau, (i+1+s)/n*math.tau; am = (a0+a1)/2; q = [away(a0)*r0+V((0, 0, z0)), away(a1)*r0+V((0, 0, z0)), away(a1)*r1+V((0, 0, z1)), away(a0)*r1+V((0, 0, z1))]; N = (away(am)*(z1-z0)+V((0, 0, r0-r1))).normalized(); tile_(q, N, .08+e+rnd.uniform(-.025, .025), salt_tone())
    N_ = 16; [face('saltblock', [away((i+j)/N_*math.tau)*(g(f)[0]-.05)+V((0, 0, g(f)[1]-.03)) for j, f in ((0, f0), (1, f0), (1, f1), (0, f1))], (.6, .58, .55)) for i in range(N_) for f0, f1 in zip(np.arange(6)/6, np.arange(1, 7)/6)]; return g(1)
def salt_round(v):                      # for two old people
    R_, H, UP, p = ((2.25, .55, 1.85, 1), (2.2, .35, 2.75, 1.25), (2.3, .95, 1.1, .9), (2.25, .6, 1.5, 1))[v]; a = (-PI/2, -PI/2-.35, -PI/2+.3, -PI/2+.1)[v]; d = away(a); r, z = salt_dome(R_, H, UP, p, top_=(.9, .9, .95, .62)[v])
    if v == 3: face('saltblock', ring(0, 0, r, z, 12), (.6, .58, .55)); [tile_([away(g0)*1.15*k0+V((0, 0, z+h0)), away(g1)*1.15*k0+V((0, 0, z+h0)), away(g1)*1.15*k1+V((0, 0, z+h1)), away(g0)*1.15*k1+V((0, 0, z+h1))], (away((g0+g1)/2)*(h1-h0)*1+V((0, 0, (k0-k1)))).normalized(), .07, salt_tone()) for i in range(9) for g0, g1 in [(i/9*math.tau, (i+1)/9*math.tau)] for k0, h0, k1, h1 in ((1, -.05, .92, .42), (.92, .42, .3, .8))]; air_hole((0, 0, z+.75), .5, .36)
    else: face('dark', ring(0, 0, r, z-.02, 10), (1, 1, 1)); air_hole((0, 0, z-.1), .55, .42)
    l = (1.5, .9, .75, 2.0)[v]; o = d*(R_-.5); P = salt_porch(o, d, l+.5, .68, .9, .58, ('cloth', 'cloth', 'open', 'slab')[v], (RUST, HONEY, UMBER, RUST)[v]); e = o+d*(l+.5); s = V((-d.y, d.x, 0)); v != 1 and sign_of_clan(P, 0, 1.83, v, .3); cheeks(e, d, ((.7, .5, .3), (.5, .3), (.8, .6, .4), (.45,))[v]); v == 2 and round_slab(*(e+d*.45+s*1.2).xy, .8, a-.1)
    blown_salt([(0, 0, R_-.1)], lobe((1.9, .6, 2.6, 1.2)[v], (.85, .7, .95, .8)[v], (1.6, 1.3, 1.3, 1.9)[v]), lobe((1.9, .6, 2.6, 1.2)[v], 1.3, (2.5, 2.2, 2.1, 2.9)[v], 2, .15), [(tuple((d*R_).xy), tuple((e+d*2.5).xy), .95)], .56, v)
    W = lambda g, k, z=0: away(a+g)*k+V((0, 0, z))
    if v == 0: globe_(*W(.75, 3.6).xy, .42); globe_(*W(.9, 4.2).xy, .3, True); globe_(*W(.6, 4.2).xy, .22); jar_(*W(-.42, 4.3).xy, .8); crystals_(*W(-1.3, 3.1).xy, .2, 4)
    if v == 1: jar_(*W(.5, 3.4).xy, .7); jar_(*W(.62, 3.9).xy, .55, color=1); a_, b_ = W(-.62, 4.2), W(-1.1, 3.9); [salt_post(*q.xy, 1.5, .3) for q in (a_, b_)]; shrimps_(a_+V((0, 0, 1.45)), b_+V((0, 0, 1.45)), 9); globe_(*W(1.2, 3.7).xy, .35, True)
    if v == 2: [globe_(*W(g, k).xy, r_, b) for g, k, r_, b in ((-.7, 3.7, .5, False), (-.95, 4.1, .34, True), (-.62, 4.4, .25, False), (1.3, 3.8, .3, False))]; jar_(*W(.72, 3.9).xy, .8); [pane_(facing((0, 0, 0), a+g, R_)[0], 0, 1.0, .36, .32) for g in (1.0, -.95)]
    if v == 3: block_pile(*W(.85, 3.7).xy, (3, 2), a+.3); jar_(*W(-.5, 4.0).xy, .7); crystals_(*W(1.5, 3.2).xy, .1, 5, .34); globe_(*W(-.85, 3.9).xy, .4, True)
def salt_normal(v):                     # one family. Salt blocks carry only a round roof
    L, R_, H, UP, p = ((9.8, 2.45, .95, 1.5, 1), (10.0, 2.4, .7, 1.9, 1.15), (9.4, 2.5, 1.15, 1.15, .9), (9.9, 2.4, .8, 1.6, 1))[v]; K = (RUST, HONEY, SHRIMP, UMBER)[v]; T_ = H+UP
    if v in (0, 3): d = V(SOUTH); o = V((0, L/2, 0)); rect = (-R_, -L/2, R_, L/2)
    else: d = V(WESTW); o = V((L/2, 0, 0)); rect = (-L/2, -R_, L/2, R_)
    salt_vault(o, d, L, R_, H, UP, p); salt_end(o, -d, R_, H, UP, p); e = o+d*L; P = front_of(e, d); Q = front_of(o, -d)
    if v == 0:
        salt_end(e, d, R_, H, UP, p); D = salt_porch(e-d*.1, d, 1.3, .72, .95, .6, 'cloth', K); sign_of_clan(P, 0, 2.0, 2); [pane_(P, x, 1.15, .36, .34) for x in (-1.5, 1.45)]; m = e+d*1.2; cheeks(m, d); ways = [((0, -L/2), (0, -L/2-4.2), 1.0)]; W = lambda x, y, z=0: (x, -L/2+y, z)
        jar_(*W(1.75, -2.6)); jar_(*W(2.25, -2.3)[:2], .55); [globe_(*W(x, y)[:2], r, b) for x, y, r, b in ((-2.3, -2.3, .45, False), (-3.0, -2.7, .32, True), (-2.2, -3.1, .22, False))]; air_hole((0, 1.6, T_-.05), .6, .45); air_hole((0, -2.6, T_-.05), .45, .3); hl = .4
    if v == 1:
        salt_end(e, d, R_, H, UP, p); pane_(P, 0, 1.3, .46, .4); pane_(Q, .3, 1.35, .4, .36); x = -1.9; D = salt_porch((x, -R_+.75, 0), SOUTH, 2.0, .75, 1.0, .6, 'cloth', K, .3); sign_of_clan(D, 0, 1.9, 0, .32); cheeks((x, -R_-1.2, 0), SOUTH, (.7, .45)); ways = [((x, -R_), (x, -R_-4), 1.0)]; A = [(x+1.6, -R_-2.3), (x+4.6, -R_-2.2)]; [salt_post(*q, 1.75, .34) for q in A]; shade_((x+1.5, -R_*.86, 1.75), (x+4.7, -R_*.86, 1.75), (*A[1], 1.78), (*A[0], 1.78), K); stump = [jar_(x+2.2+.55*i, -R_-1.0-.2*(i % 2), .8-.1*i) for i in range(3)]; block_pile(x+4.1, -R_-1.2, (2, 1), .3); ways.append(((x+1.6, -R_-.6), (x+4.6, -R_-.6), .5)); air_hole((2.2, 0, T_-.05), .6, .45); globe_(3.9, -R_-3.0, .34, True); hl = 1.4
    if v == 2:
        salt_end(e, d, R_, H, UP, p); pane_(P, -.9, 1.2, .36, .34); pane_(P, .9, 1.2, .36, .34); x = 1.5; D = salt_porch((x, -R_+.75, 0), SOUTH, 1.35, .75, 1.0, .6, 'open', K); round_slab(x+1.5, -R_-.85, .82, -PI/2); cheeks((x, -R_-.55, 0), SOUTH, (.85, .6, .35)); sign_of_clan(D, 0, 1.9, 1, .32); ways = [((x, -R_), (x, -R_-3.6), 1.0), ((x, -R_-.8), (x+1.7, -R_-.9), .55)]; a_, b_ = (-3.9, -R_-1.9), (-1.3, -R_-2.1); [salt_post(*q, 1.55, .32) for q in (a_, b_)]; shrimps_((*a_, 1.5), (*b_, 1.5), 13, .2); [globe_(-2.6+.7*i, -R_-3.0-.3*(i % 2), r, i == 1) for i, r in enumerate((.42, .36, .26))]; air_hole((-1.5, 0, T_-.05), .7, .42); jar_(x-1.6, -R_-1.6, .8); hl = 2.0
    if v == 3:
        salt_end(e, d, R_, H, UP, p, None); D = salt_porch(e-d*.1, d, .7, .78, 1.0, .62, 'slab'); m = e+d*.6; [salt_post(x, -L/2-2.3, 2.0, .34) for x in (-1.55, 1.55)]; shade_((-1.25, -L/2-.15, 2.22), (1.25, -L/2-.15, 2.22), (1.55, -L/2-2.3, 2.03), (-1.55, -L/2-2.3, 2.03), (.72, .52, .4), .1); cheeks(m, d, (.5,), 1.1); ways = [((0, -L/2), (0, -L/2-3.8), 1.5)]; pane_(P, 1.5, 1.0, .34, .32); jar_(-1.1, -L/2-1.9, .75); jar_(1.05, -L/2-1.6, .6, color=1); globe_(2.6, -L/2-1.9, .45, True); globe_(3.1, -L/2-1.2, .3); crystals_(-2.7, -L/2-.8, .1, 5, .36); air_hole((0, 2.4, T_-.05), .6, .45); hl = .9
    blown_salt([rect], lobe(hl, (.95, .8, 1.05, .85)[v], (1.6, 1.8, 1.5, 1.9)[v]), lobe(hl, 1.6, 2.7, 2, .2), ways, .7, v)
def salt_side(v):                       # a larger family adds a vault at a right angle
    s = (1, -1, 1, -1)[v]; R_, H, UP = (2.45, .95, 1.5) if v % 2 == 0 else (2.4, .8, 1.7); r, h, up = (2.2, .85, 1.3) if v != 2 else (2.25, 1.0, 1.55); L = 9.0; yb = 1.6; xs = s*(L/2-r-(.0, .9, .3, 2.2)[v]); l = 5.0+(.0, .4, -.3, .2)[v]; salt_vault((-L/2, yb, 0), EASTW, L, R_, H, UP); salt_end((-L/2, yb, 0), WESTW, R_, H, UP); salt_end((L/2, yb, 0), EASTW, R_, H, UP); salt_vault((xs, yb-R_*.55, 0), SOUTH, l+R_*.45, r, h, up, 1.1 if v == 1 else 1); yf = yb-R_-l; salt_end((xs, yf, 0), SOUTH, r, h, up, 1.1 if v == 1 else 1)
    F = front_of((xs, yf, 0), SOUTH); K = (HONEY, RUST, UMBER, SHRIMP)[v]; yw = yb-R_; c = -s; T_ = H+UP; ways = []; d0 = xs-s*(r+2.0)
    if v in (0, 2): D = salt_porch((d0, yw+.75, 0), SOUTH, 1.5+.35*v, .74, 1.0, .6, 'cloth', K, .4); sign_of_clan(D, 0, 1.9, v, .32); ye = yw-.75-.35*v; cheeks((d0, ye, 0), SOUTH, (.6, .4)); ways += [((d0, yw), (d0, yw-4.5), 1.0)]; pane_(F, 0, 1.3, .44, .38)
    else: D = salt_porch((xs, yf+.1, 0), SOUTH, 1.2, .74, .95, .6, 'cloth' if v == 1 else 'open', K); sign_of_clan(F, 0, 1.87, v, .3); cheeks((xs, yf-1.1, 0), SOUTH, (.65, .45, .28)); ways += [((xs, yf), (xs, yf-3.8), 1.0)]; v == 3 and round_slab(xs+1.45, yf-1.15, .8, -PI/2)
    E = front_of((-s*L/2, yb, 0), (-s, 0, 0)); pane_(E, .2*s, 1.3, .42, .36)
    if v == 0: A = [(d0-s*3.3, yw-2.2), (d0-s*1.35, yw-2.3)]; [salt_post(*q, 1.6, .32) for q in A]; shrimps_((*A[0], 1.55), (*A[1], 1.55), 10); jar_(d0+s*1.35, yw-1.2, .8); jar_(d0+s*1.3, yw-1.9, .6); [globe_(xs+s*x, yf-y, q, b) for x, y, q, b in ((-.6, 1.3, .44, False), (.3, 1.7, .33, True), (1.1, 1.2, .24, False))]; air_hole((-s*1.5, yb, T_-.05), .6, .45)
    if v == 1: A = [(xs-s*(r+3.3), yw-2.7), (xs-s*(r+.3), yw-2.7)]; [salt_post(*q, 1.75, .34) for q in A]; shade_((A[0][0], yw+.3, 1.8), (A[1][0], yw+.3, 1.8), (*A[1], 1.78), (*A[0], 1.78), K); ways.append(((A[0][0], yw-1.2), (A[1][0], yw-1.2), 1.0)); [jar_(A[1][0]-s*(.5+.6*i), yw-.8, .85-.12*i) for i in range(3)]; block_pile(A[0][0]+s*.7, yw-1.1, (2, 1), .2); air_hole((-s*.6, yb, T_-.05), .65, .4); globe_(xs+s*2.0, yf-1.5, .4, True); globe_(xs+s*2.6, yf-.9, .28)
    if v == 2: air_hole((xs, yf+2.0, h+up-.05), .5, .36); air_hole((-s*2.6, yb, T_-.05), .6, .45); globe_(d0-s*2.0, yw-2.0, .5); globe_(d0-s*2.7, yw-2.5, .34, True); globe_(d0-s*1.7, yw-2.8, .25); jar_(d0-s*1.35, yw-1.5, .7, color=1); crystals_(xs+s*.9, yf-1.2, .1, 5, .36)
    if v == 3: A = [(d0-s*2.3, yw-2.0), (d0+s*.6, yw-2.5)]; [salt_post(*q, 2.1, .34) for q in A]; climb_net((*A[0], 2.0), (*A[1], 2.0), (*A[0], .75), (*A[1], .75), 8, 4, .12); [jar_(A[0][0]+(A[1][0]-A[0][0])*k, A[0][1]+(A[1][1]-A[0][1])*k-.1, .5) for k in (.3, .68)]; air_hole((-s*1.0, yb, T_-.05), .6, .45); globe_(xs-s*1.9, yf-1.3, .36, True); crystals_(s*(L/2+.5), yb-1, .3, 5, .36)
    a0 = (1.9, 1.2, 2.6, .5)[v]; x0, x1 = sorted((xs-r, xs+r)); blown_salt([(-L/2, yb-R_, L/2, yb+R_), (x0, yf, x1, yw+1)], lobe(a0, .85, (1.7, 1.6, 1.9, 1.6)[v]), lobe(a0, 1.5, 2.6, 2, .15), ways, .76, v)
def salt_cross(v):                      # three rooms go away from one middle room, which has the thickest walls
    R_, H, UP = (2.3, .85, 1.45) if v != 2 else (2.3, .7, 1.75); r, h, up = (2.45, .95, 1.6) if v != 1 else (2.45, .85, 1.35); L = (12.0, 11.6, 12.0, 11.0)[v]; yb = 2.2; m = (0, .7, -.6, 0)[v]; yf = yb-R_-(6.6, 6.0, 6.4, 5.6)[v]; w = dict(w=(1.25, 1.18, 1.18, 1.25)[v], step=1.08); T_ = H+UP; K = (RUST, UMBER, HONEY, SHRIMP)[v]
    salt_vault((-L/2, yb, 0), EASTW, L, R_, H, UP, **w); salt_end((-L/2, yb, 0), WESTW, R_, H, UP, C=.64); salt_end((L/2, yb, 0), EASTW, R_, H, UP, C=.64); salt_vault((m, yb, 0), SOUTH, yb-yf, r, h, up, **w); salt_end((m, yf, 0), SOUTH, r, h, up, C=.64); F = front_of((m, yf, 0), SOUTH); yw = yb-R_; ways = []
    q = r+.42; H2, U2 = (H+.45, UP+.0) if v != 3 else (H+.75, UP-.1)   # the middle room stands higher
    for j, d in enumerate((EASTW,)): D_ = V(d); R2 = R_+.34 if j == 0 else r+.3; o_ = V((m, yb, 0))-D_*(r+.45 if j == 0 else R_+.35); salt_vault(o_, d, 2*(r+.45) if j == 0 else 2*R_+.7, R2, H2, U2, **w); [salt_end(o_ if k < 0 else o_+D_*(2*(r+.45) if j == 0 else 2*R_+.7), D_*k, R2, H2, U2, C=.64) for k in (-1, 1)]
    air_hole((m, yb, H2+U2-.03), .8, .5); W_ = front_of((-L/2, yb, 0), WESTW); E_ = front_of((L/2, yb, 0), EASTW); pane_(W_, 0, 1.25, .42, .36); pane_(E_, .2, 1.25, .42, .36)
    if v in (0, 3): salt_porch((m, yf+.1, 0), SOUTH, 1.3, .76, 1.0, .62, 'cloth', K); sign_of_clan(F, 0, 2.05, v, .34); cheeks((m, yf-1.2, 0), SOUTH, (.7, .5, .3)); ways = [((m, yf), (m, yf-4), 1.0)]; [pane_(F, x, 1.15, .34, .32) for x in (-1.5, 1.5)]
    else: k = (1, -1)[v == 2]; x = m+k*(r+1.9); D = salt_porch((x, yw+.75, 0), SOUTH, 1.7, .76, 1.0, .62, 'open' if v == 1 else 'cloth', K); sign_of_clan(D, 0, 1.92, v, .32); cheeks((x, yw-.95, 0), SOUTH, (.65, .4)); ways = [((x, yw), (x, yw-5), 1.0)]; pane_(F, 0, 1.35, .46, .4); v == 1 and round_slab(x+1.5, yw-1.3, .82, -PI/2)
    if v == 0: A = [(m+r+.5, yw-2.7), (m+r+3.3, yw-2.6)]; [salt_post(*q_, 1.75, .34) for q_ in A]; shade_((A[0][0], yw+.25, 1.75), (A[1][0], yw+.25, 1.75), (*A[1], 1.78), (*A[0], 1.78), K); ways.append(((A[0][0], yw-1.2), (A[1][0], yw-1.2), .9)); [jar_(A[0][0]+.7+.6*i, yw-.9, .8-.1*i) for i in range(3)]; globe_(m-r-1.5, yw-2.2, .48); globe_(m-r-2.2, yw-2.6, .34, True); globe_(m-r-1.2, yw-3.0, .25)
    if v == 1: A = [(m-r-3.5, yw-2.0), (m-r-.7, yw-2.5)]; [salt_post(*q_, 2.1, .34) for q_ in A]; climb_net((*A[0], 2.0), (*A[1], 2.0), (*A[0], .75), (*A[1], .75), 8, 4, .12); [jar_(A[0][0]+2.8*k_, A[0][1]-.5*k_-.1, .5) for k_ in (.3, .7)]; globe_(m-1, yf-1.4, .42, True); globe_(m-.1, yf-1.7, .3)
    if v == 2: A = [(m+r+.8, yw-2.3), (m+r+3.6, yw-2.1)]; [salt_post(*q_, 1.6, .32) for q_ in A]; shrimps_((*A[0], 1.55), (*A[1], 1.55), 13, .2); block_pile(m+r+2.0, yw-3.2, (3, 2, 1), .2); jar_(x-1.4, yw-1.5, .8); jar_(x-1.9, yw-1.9, .6, color=1); crystals_(m+.5, yf-1, .1, 5, .36)
    if v == 3: [globe_(m+a, yf-b, c, e) for a, b, c, e in ((2.2, 1.6, .5, False), (2.9, 2.2, .36, True), (1.9, 2.5, .26, False))]; jar_(m-1.6, yf-1.5, .85); jar_(m-2.1, yf-1.9, .6, color=1); block_pile(m-r-2.2, yw-1.9, (3, 2), .3); [air_hole((m+k_*4.0, yb, T_-.05), .5, .36) for k_ in (-1, 1)]
    a0 = (1.2, 1.9, .9, 2.3)[v]; blown_salt([(-L/2, yb-R_, L/2, yb+R_), (m-r, yf, m+r, yw+1)], lobe(a0, .9, (1.7, 1.8, 1.7, 1.6)[v]), lobe(a0, 1.5, 2.5, 2, .15), ways, 1.1, v)
def salt_buried(v):                     # older than the decision to hide, and too high. So people pushed salt over it, and the wind did the rest
    L, R_, H, UP, p = ((9.0, 2.5, 1.5, 2.1, 1), (9.2, 2.45, 1.3, 2.5, 1.15), (8.8, 2.5, 1.8, 1.7, .9), (9.0, 2.4, 1.4, 2.2, 1))[v]; T_ = H+UP; K = (UMBER, RUST, HONEY, SHRIMP)[v]; side_ = v in (1, 2)
    if not side_: d = V(SOUTH); o = V((0, L/2, 0)); rect = (-R_, -L/2, R_, L/2)
    else: d = V(WESTW); o = V((L/2, 0, 0)); rect = (-L/2, -R_, L/2, R_)
    salt_vault(o, d, L, R_, H, UP, p); salt_end(o, -d, R_, H, UP, p); e = o+d*L; salt_end(e, d, R_, H, UP, p); P = front_of(e, d)
    if not side_: m = e-d*.1; D = salt_porch(m, d, (1.9, 1.2)[v == 3], .76, 1.15, .62, 'cloth' if v == 0 else 'slab', K); sign_of_clan(P, 0, 2.5, v, .38); [pane_(P, x, 1.6, .4, .4) for x in (-1.45, 1.45)]; z_ = m+d*(1.8, 1.1)[v == 3]; cheeks(z_, d, (1.1, .85, .6, .35)); ways = [((0, -L/2), (0, -L/2-5), 1.05)]
    else: x = (-2.0, 1.2)[v == 2]; D = salt_porch((x, -R_+.5, 0), SOUTH, 2.3, .78, 1.15, .62, 'open' if v == 2 else 'cloth', K, .3); sign_of_clan(D, 0, 2.08, v, .34); cheeks((x, -R_-1.7, 0), SOUTH, (1.0, .75, .45)); ways = [((x, -R_), (x, -R_-5), 1.05)]; [pane_(P, k, 1.8, .4, .4) for k in (-.8, .8)]; v == 2 and round_slab(x+1.5, -R_-2.0, .85, -PI/2)
    a0 = (.35, 1.3, 2.0, 2.75)[v]; blown_salt([rect], lobe(a0, (1.35, 1.5, 1.25, 1.45)[v], (3.7, 3.8, 3.5, 3.9)[v], 1.0), lobe(a0, 2.0, 4.8, 1.2, .2), ways, .72, v, T_+.12, 2.2)
    if v == 0: globe_(-2.3, -L/2-2.0, .5); globe_(-3.0, -L/2-2.5, .34, True); jar_(-1.6, -L/2-3.0, .8); crystals_(-.3, -.5, T_-.05, 4, .3); air_hole((-.2, -2.6, T_-.05), .65, .5)
    if v == 1: jar_(x+1.6, -R_-2.6, .85); jar_(x+2.2, -R_-2.3, .6, color=1); [globe_(x-1.7-.6*i, -R_-2.6-.3*i, .42-.08*i, i == 1) for i in range(3)]; air_hole((x+.3, 0, T_-.05), .65, .5)
    if v == 2: a_, b_ = (x-4.4, -R_-2.6), (x-1.7, -R_-2.8); [salt_post(*q, 1.6, .32) for q in (a_, b_)]; shrimps_((*a_, 1.55), (*b_, 1.55), 12, .2); jar_(x-1.4, -R_-3.5, .7); air_hole((x+1.5, 0, T_-.05), .7, .5); globe_(x-3, -R_-3.6, .4, True)
    if v == 3: jar_(1.6, -L/2-2.4, .8); jar_(2.1, -L/2-2.0, .55); block_pile(2.9, -L/2-2.9, (3, 2, 1), -.3); globe_(2.0, -L/2-3.6, .36, True); air_hole((.3, -2.2, T_-.05), .65, .5)
def drop_hidden(K, n=400):              # takes out the faces that no one can see: from them, no line reaches the open air
    from mathutils.bvhtree import BVHTree
    P, F = [], []; out = {}
    for f in K: i = len(P); P += f[0]; F += [(i, i+k, i+k+1) for k in range(1, len(f[0])-1)]
    T = BVHTree.FromPolygons(P, F); D = [V((math.cos(i*2.39996)*math.sqrt(1-z*z), math.sin(i*2.39996)*math.sqrt(1-z*z), z)) for i in range(n) for z in [(i+.5)/n*2-1]]
    def open_(p, d):                    # a line that goes down must end at the eyes of a person who stands outside
        if d.z > -.02: return T.ray_cast(p, d)[0] is None
        l = (p.z-.9)/-d.z
        if l <= .05 or T.ray_cast(p, d, l)[0] is not None: return False
        e = p+d*l; k = (round(e.x*4), round(e.y*4))
        if k not in out: out[k] = any(T.ray_cast(V((k[0]/4, k[1]/4, .9)), a)[0] is None for a in D if 0 < a.z < .3)
        return out[k]
    def seen(q):
        q = [V(a) for a in q]
        nn = sum(((q[k]-q[0]).cross(q[k+1]-q[0]) for k in range(1, len(q)-1)), V((0, 0, 0))).normalized(); c = sum(q, V((0, 0, 0)))/len(q); m = [c, *[c.lerp(a, .95) for a in q], *[c.lerp(a, .5) for a in q], *[c.lerp((a+b)/2, .95) for a, b in zip(q, q[1:]+q[:1])]]
        return any(d.dot(nn) > .02 and open_(a+nn*.004, d) for a in m for d in D)
    import multiprocessing as mp        # each process of the computer looks at a part of the faces
    global LOOK; LOOK = lambda i: K[i][2] == 'lime' or seen(K[i][0])       # a large face of a flat roof can show in one small place
    with mp.get_context('fork').Pool() as pool: keep = pool.map(look, range(len(K)), 40)
    K[:] = [f for f, k in zip(K, keep) if k]
def look(i): return LOOK(i)
# ---------- the files
LANDS = {'tranelle-dry': (['raw', 'tan', 'brick', 'clay', 'block', 'thatch', 'leaves', 'door', 'bark', 'leaf', 'rubble', *BASIC], [('square', dry_raw, (1,)), ('normal', dry_normal, ()), ('barn', dry_barn, (1, 3)), ('workshop', dry_workshop, (3,)), ('rich', dry_rich, (3,))]),
    'tranelle-water': (['plank', 'fresh', 'bark', 'moss', 'thatch', 'leavesgreen', 'rope', 'fish', 'fishred', *BASIC], [('square', wet_square, (2,)), ('normal', wet_normal, (3,)), ('new-wing', wet_wing, (3,)), ('work-floor', wet_work, (2,)), ('leading-family', wet_rich, (0,))]),
    'tranelle-coast': (['rim', 'rimcut', 'rimblock', 'olive', 'leaves', 'door', 'rope', 'sack', *BASIC], [('small', rim_small, (3,)), ('normal', rim_normal, (1,)), ('tide-store', rim_store, (1,)), ('carriers', rim_carriers, (2,)), ('rich', rim_rich, ())]),
    'varagne-villages': (['earth', 'thatch', 'brown', 'leavesfield', 'rubble', 'bark', 'leaf', 'clay', 'rope', 'door', 'sack', *BASIC], [('young', earth_young, (2,)), ('normal', earth_normal, ()), ('two-children', earth_two, ()), ('dead-wing', earth_dead, ()), ('rich', earth_rich, (2,))]),
    'varagne-cities': (['earth', 'thatch', 'brown', 'king', 'cutwarm', 'leavesfield', 'rubble', 'bark', 'leaf', 'linen', 'pool', 'clay', 'rope', 'door', 'sack', *BASIC], [('narrow', city_narrow, (1,)), ('normal', city_normal, (3,)), ('weavers', city_weavers, ()), ('old-hall', city_hall, ()), ('office', city_office, (1,))]),
    'neresol-villages': (['lava', 'thatch', 'brown', 'soil', 'black', 'end', 'bark', 'leaf', 'clay', 'earth', 'sack', *BASIC], [('square', lava_square, (2,)), ('normal', lava_normal, ()), ('corner', lava_corner, ()), ('took-in', lava_two, ()), ('no-roof', lava_empty, ())]),
    'neresol-cities': (['lava', 'plaster', 'tile', 'ridge', 'glass', 'leavesfire', 'soil', 'black', 'door', 'linen', 'rubble', 'bark', 'clay', 'rope', 'lit', 'end', 'sack', *BASIC], [('narrow', tile_narrow, ()), ('normal', tile_normal, ()), ('rented-floors', tile_high, ()), ('furnace', tile_furnace, ()), ('noble', tile_noble, (1,))]),
    'medrenne': (['log', 'logpale', 'turf', 'sods', 'hide', 'field', 'moss', 'door', 'bark', 'end', 'leaf', *BASIC], [('square', clan_square, ()), ('normal', clan_normal, ()), ('grew', clan_grew, ()), ('slope', clan_slope, ()), ('work-roof', clan_work, ())]),
    'mirova-towns': (['pale', 'cutpale', 'lime', 'salted', 'mat', 'red', 'linen', 'olive', 'plank', 'bark', 'end', 'clay', 'fish', 'fishred', 'rope', 'sack', 'door', *BASIC], [('one-room', alone_room, ()), ('normal', roof_house, ()), ('corner-yard', yard_house, ()), ('drinking', drink_house, ()), ('mended', broken_house, ())]),
    'mirova-companies': (['reeds', 'shag', 'rope', 'red', 'linen', 'hide', 'cutpale', 'salted', 'drift', 'plank', 'bark', 'end', 'clay', 'black', 'lit', 'fish', 'fishred', 'sack', *BASIC], [('round', reeds_round, ()), ('normal', reeds_normal, ()), ('three-joined', reeds_three, ()), ('shade', reeds_shade, ()), ('raft', reeds_raft, ())]),
    'thin-soil': (['piled', 'flag', 'boulder', 'crag', 'plank', 'bark', 'end', 'rope', 'linen', 'hide', 'soil', 'leaf', 'clay', 'salted', 'sack', 'door', *BASIC], [('one-room', thin_room, ()), ('normal', thin_normal, ()), ('guests', thin_guests, ()), ('rock', thin_rock, ()), ('store', thin_store, ())]),
    'steppe': (['pelt', 'thorn', 'mound', 'shag', 'reeds', 'boulder', 'rope', 'bark', 'lit', 'sack', *BASIC], [('small', small_tent, ()), ('normal', family_tent, ()), ('joined', joined_tents, ()), ('mound', mound_tent, ()), ('seeds', seed_tent, ())]),
    'strongholds': (['grey', 'slates', 'cutgrey', 'oldwood', 'painted', 'ore', 'coal', 'steel', 'crag', 'pool', 'hide', 'lit', 'end', 'rope', 'door', *BASIC], [('narrow', dressed(gap_house, (.86, OCHRE), (.78, BLUE), (1, RED), (.78, GREEN)), ()), ('normal', dressed(work_house, (.86, BLUE), (1, GREEN), (.78, OCHRE), (1, RED)), ()),
        ('smithy', dressed(smithy, (.86, RED), (.78, GREEN), (.78, BLUE), (1, OCHRE)), ()), ('end', dressed(end_house, (.78, RED), (1, BLUE), (.86, GREEN), (1, OCHRE)), ()), ('trader', dressed(ore_house, (.86, GREEN), (1, RED), (.78, OCHRE), (.86, BLUE)), ())]),
    'olmiri': (['oldbark', 'barkslab', 'cushion', 'treebark', 'bigleaf', 'albileaf', 'bloom', 'linen', 'rope', 'lit', 'end', *BASIC], [('small', small_round, ()), ('normal', normal_round, ()), ('two-rounds', two_rounds, ()), ('on-root', root_house, ()), ('hanging', hanging_fruit, ())]),
    'sorenai': (['saltblock', 'blownsalt', 'jar', 'pinkmeat', 'linen', 'rope', 'lit', *BASIC], [('round', salt_round, ()), ('normal', salt_normal, ()), ('side-vault', salt_side, ()), ('cross-vault', salt_cross, ()), ('blown-salt', salt_buried, ())])}
LIGHT = ('neresol-cities', 'medrenne', 'mirova-towns', 'mirova-companies', 'thin-soil', 'steppe', 'strongholds', 'olmiri', 'sorenai')             # the lands that lose their hidden faces
if __name__ == '__main__':
    import build as BUILD
    for land in sys.argv[2:] or LANDS:
        paints, plans = LANDS[land]; img = start(land, paints); NOW[0] = None
        for plan, make, mirrored in plans:
            for v in range(4):
                name = plan+'-'+'abcd'[v]; rnd.seed(land+name); part(name); make(v); land in LIGHT and drop_hidden(PARTS[name]); v in mirrored and mirror(name); print(name, sum(len(f[0])-2 for f in PARTS[name]), 'triangles')
        PARTS.pop('', None); os.makedirs(sys.argv[1], exist_ok=True); save(os.path.abspath(os.path.join(sys.argv[1], land+'.glb')), img)
