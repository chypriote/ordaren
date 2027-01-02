# What events leave behind, as painted models: ruins, the camp of a siege, a battlefield, ice. python3 painted.py <out folder> [name ...]
# The parts are those of ../buildings/picture/kit.py and ../land/painted.py. Meters, z up, front toward -y.
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'land'))
import importlib.util
spec = importlib.util.spec_from_file_location('land_painted', os.path.join(HERE, '..', 'land', 'painted.py')); L = importlib.util.module_from_spec(spec); spec.loader.exec_module(L)
from kit import *
from shrink import shrink
lumps, limb, splinters = L.lumps, L.limb, L.splinters

MAKE['soil'] = lambda: rock('#5a3a24', 1.6)
MAKE['turf'] = lambda: clay('#808c4c')
MAKE['hay'] = lambda: wood('#c3a785')
MAKE['oldstone'] = lambda: rock('#8f8c82', 1.6)
MAKE['redcloth'] = lambda: plain('#a0321b', .08, 1.2)
MAKE['bluecloth'] = lambda: plain('#3887a8', .08, 1.2)
MAKE['ice'] = lambda: plain('#c4e6ee', .05, 1.15)
MAKE['crow'] = lambda: plain('#26221c', .1, 1.4)

# ---------- ruins of one house, 9 x 7 m
X, Y, TH = 4.5, 3.5, .38
def run(a, b, tops, holes, mat, loose=.75):
    'one wall, as slices with their own heights. holes: which slices have a window or a door'
    a, b = V((*a, 0)), V((*b, 0)); u = (b-a).normalized(); M = Matrix((u, V((-u.y, u.x, 0)), (0, 0, 1))).transposed(); w = (b-a).length/len(tops); whole = tone(.95, 1, .01)
    for i, h in enumerate(tops):
        c = a+u*(w*(i+.5)); parts = [(0, h)]
        if i in holes: z0, z1 = holes[i]; parts = [(0, z0)] + ([(z1, h-z1)] if h > z1+.15 else [])
        for z, hh in parts:
            if hh > .05: box(mat, c+V((0, 0, z)), (w+.004, TH, hh), M, whole, skip=('bottom',))
        if rnd.random() < loose: box(mat, c+V((rnd.uniform(-.1, .1), 0, h)), (w*rnd.uniform(.35, .7), TH*.85, .16), M, tone(.8, 1), skip=('bottom',))
WIN, DOOR = (1.0, 2.0), (0, 2.2)

def roofless():
    'the roof fell in; the walls still stand'
    run((-X, -Y), (X, -Y), [3.1, 3.2, 3.1, 2.9, 2.9, 2.6, 2.4, 2.7, 3.0, 3.1, 3.2, 3.0], {3: DOOR, 4: DOOR, 1: WIN, 9: WIN}, 'brick', .4)
    run((X, -Y), (X, Y), [3.0, 3.3, 3.7, 4.2, 4.6, 3.6, 3.4, 3.2, 3.0], {}, 'brick', .4)
    run((X, Y), (-X, Y), [3.1, 3.0, 3.0, 2.6, 2.3, 2.6, 2.9, 3.1, 3.2, 3.2, 3.1, 3.2], {1: WIN, 7: WIN, 10: WIN}, 'brick', .4)
    run((-X, Y), (-X, -Y), [3.2, 3.6, 4.2, 5.0, 5.4, 4.7, 3.9, 3.3, 3.1], {1: WIN, 7: WIN}, 'brick', .4)
    for a, b in (((-4.3, -1.4, 3.0), (.9, .8, .25)), ((-3.8, 2.2, 2.9), (1.6, -1.2, .3)), ((1.2, 3.2, 2.9), (3.1, -2.4, .25)), ((4.2, .4, 3.4), (.4, -1.6, .2))): beam(a, b, .22, .22, 'wood', t=tone(.7, .95))
    for x, y, r in ((-1.4, -.4, 1.5), (1.9, .9, 1.2), (.3, 1.7, 1.0), (-2.9, 1.3, .9)): lumps('thatch', (x, y, .05), r, r*.7, .34, .34, (.6, .9), floor=0)
def low_walls():
    'fifty years: low grey walls, stones in the grass'
    run((-X, -Y), (X, -Y), [1.0, 1.2, .8, .3, .1, .4, .9, 1.1, .7, .6, 1.0, 1.3], {}, 'oldstone', .6)
    run((X, -Y), (X, Y), [1.2, .9, .5, .3, .6, 1.0, 1.4, 1.1, .9], {}, 'oldstone', .6)
    run((X, Y), (-X, Y), [1.0, 1.1, 1.3, .9, .6, .3, .2, .7, 1.2, 1.4, 1.1, 1.2], {}, 'oldstone', .6)
    run((-X, Y), (-X, -Y), [1.3, 1.5, 1.9, 2.3, 2.0, 1.4, 1.0, .8, .9], {}, 'oldstone', .6)
    for _ in range(16): lumps('oldstone', (rnd.uniform(-X-1, X+1), rnd.uniform(-Y-1, Y+1), .08), .35, .28, .2, .35, (.75, 1.05), floor=0, fine=False)
def mound():
    'a hundred years: a green hump with a few stones'
    lumps('turf', (0, 0, -.1), 5.4, 4.3, 1.15, .12, (.82, 1.05), floor=-.05)
    lumps('turf', (1.8, -.9, .05), 2.6, 2.1, .9, .18, (.8, 1.02), floor=-.05)
    for x, y, z in ((-2.4, 1.2, .9), (1.1, 1.6, .85), (3.4, -1.7, .55), (-3.6, -1.4, .5)): lumps('oldstone', (x, y, z), .42, .34, .3, .4, (.8, 1.05), fine=False)

def boards_():
    'boards nailed over an opening of 1 x 1.2 m. Its middle is at 0, and it faces -y'
    for i in range(4):
        z = -.45+i*.3; a = rnd.uniform(-.09, .09); beam((-.66, -.06, z-a), (.66, -.06, z+a), .2, .07, 'woodlight' if i % 2 else 'wood', up=(0, 1, 0), t=tone(.8, 1.1))
    beam((-.55, -.13, -.62), (.55, -.13, .6), .16, .06, 'wood', up=(0, 1, 0))
def dry_grass():
    for _ in range(12):
        a, d = rnd.uniform(0, math.tau), rnd.uniform(0, .45); o = V((math.cos(a)*d, math.sin(a)*d, -.05)); lean = V((math.cos(a)*.5, math.sin(a)*.5, rnd.uniform(.7, 1.5)))
        L.blade('hay', o, o+lean*.55, o+lean+V((math.cos(a)*.18, math.sin(a)*.18, -.1)), .12)

# ---------- siege
def stakes():
    'a short row of sharp stakes along x, toward the town at -y'
    for x in (-2.4, -.8, .8, 2.4):
        e = limb((x+rnd.uniform(-.2, .2), 1.4, -.2), (x, -1.4, 2.4), .24, .2, 'trunk', 6, top=False); splinters(e, 'splinter', .6)
        limb((x+.9, .1, -.1), (x-.5, .6, 1.7), .13, .09, 'trunk', 5)
    beam((-3.0, .3, .9), (3.0, .3, .9), .24, .24, 'wood')
def ladder():
    'a ladder of 10 m, from (0, 7, 0) up to (0, 0, 8)'
    for s in (-1.1, 1.1): limb((s, 7, 0), (s*.92, -.3, 8.3), .17, .14, 'trunk', 6)
    for q in range(1, 11):
        u = q/10.8; p = V((0, 7-7*u, .1+7.9*u)); beam(p+V((-1.2, 0, 0)), p+V((1.2, 0, 0)), .16, .16, 'wood')
def ram():
    'a beam with an iron head under a roof of straw, on four wheels. The head points to -y'
    for s in (-2.4, 2.4):
        for u in (-4, 4): beam((s, u, .9), (0, u, 6.0), .34, .34)
        beam((s, -5, .9), (s, 5, .9), .4, .4)
        for u in (-3.6, 3.6):
            c = V((s*1.16, u, 1.0))
            for x in (-.16, .16): face('wood', [c+V((x, math.cos(i/10*math.tau), math.sin(i/10*math.tau))) for i in (range(10) if x > 0 else range(9, -1, -1))], tone(.8, 1))
            for i in range(10):
                p, q = (c+V((0, math.cos(k/10*math.tau), math.sin(k/10*math.tau))) for k in (i, i+1)); face('wood', (p+V((-.16, 0, 0)), q+V((-.16, 0, 0)), q+V((.16, 0, 0)), p+V((.16, 0, 0))), tone(.55, .8))
    beam((0, -4.5, 6.0), (0, 4.5, 6.0), .34, .34)
    for s in (-1, 1): slope((s*3.4, -5.2*s, 2.9), (s*3.4, 5.2*s, 2.9), (0, 5.2*s, 6.25), (0, -5.2*s, 6.25), .18, 'thatch', STRAW)
    end = limb((0, 6, 2.7), (0, -6.6, 2.7), .72, .72, 'trunk', 9, top=False); limb((0, -6.6, 2.7), (0, -8.1, 2.7), .86, .3, 'iron', 8)
    for u in (-3, 3): beam((0, u, 2.7), (0, u, 5.9), .09, .09, 'rope')
def stones_():
    'the stones that fell from a wall'
    for _ in range(18):
        x, y = rnd.gauss(0, 2.2), rnd.gauss(0, 1.6); s = rnd.uniform(.35, .95)
        box('oldstone', (x, y, -.15), (s*rnd.uniform(1, 1.6), s, s*rnd.uniform(.55, .9)), Matrix.Rotation(rnd.uniform(0, PI), 3, 'Z'), tone(.8, 1.08), skip=('bottom',))

# ---------- battle
def wheel(c, ry, lie=False):
    M = Matrix.Rotation(ry, 3, 'Z') @ (Matrix.Rotation(PI/2, 3, 'Y') if lie else Matrix.Identity(3)); c = V(c); P = lambda x, a, r: c+M @ V((x, math.cos(a)*r, math.sin(a)*r))
    for i in range(10): beam(P(0, i/10*math.tau, 1.0), P(0, (i+1)/10*math.tau, 1.0), .14, .18, 'wood', up=M @ V((1, 0, 0)))
    for i in range(6): beam(P(0, 0, 0), P(0, i/6*math.tau+.2, .98), .1, .1, 'woodlight', up=M @ V((1, 0, 0)))
    beam(P(-.18, 0, 0), P(.18, 0, 0), .3, .3, 'iron', up=M @ V((0, 1, 0)))
def broken_cart():
    'a cart that lost a wheel: the bed lies on one corner'
    M = Matrix.Rotation(math.radians(15), 3, 'X'); box('wood', (0, 0, .55), (3.6, 1.9, .18), M)
    for s in (-1, 1): box('woodlight', V((0, 0, .68))+M @ V((0, s*.9, 0)), (3.6, .12, .62), M)
    wheel((.4, 1.2, 1.0), PI/2+.05); wheel((1.6, -2.1, .14), .4, lie=True)
    for s in (-.5, .5): beam((-1.7, s, .55), (-4.2, s*1.4, .08), .13, .13)
    for x, y in ((-.4, -1.7), (.6, -1.5), (.2, -2.4), (1.0, .1)): lumps('hay', (x, y, .24), .46, .36, .3, .12, (.72, .92), floor=0)
def spears():
    'three spears and a broken blade in the ground'
    for x, y, a, h in ((0, 0, .4, 2.9), (.9, .5, 2.6, 2.2), (-.7, .8, 4.4, 1.6)):
        top = V((x+math.cos(a)*.8, y+math.sin(a)*.8, h)); beam((x, y, -.2), top, .08, .08, 'wood')
        d = (top-V((x, y, 0))).normalized(); loft('iron', [[top+V((.11, 0, 0)), top+V((0, .04, 0)), top-V((.11, 0, 0)), top-V((0, .04, 0))], [top+d*.5]*4], 0, top=False)
    beam((-.2, -.9, -.1), (.1, -1.0, 1.1), .16, .04, 'iron', up=(0, 1, 0))
def shield(mat):
    'a round shield that lies on the ground'
    loft(mat, [ring(0, 0, .78, .02, 12), ring(0, 0, .6, .17, 12)], .02, tri=False, t=(.8, 1))
    loft('iron', [ring(0, 0, .82, 0, 12), ring(0, 0, .77, .09, 12)], 0, top=False, tri=False)
    loft('iron', [ring(0, 0, .22, .17, 8), ring(0, 0, .1, .3, 8)], 0)
def shield_red(): shield('redcloth')
def shield_blue(): shield('bluecloth')
def banner_(mat):
    'a banner that leans, with a torn cloth'
    top = V((.7, 0, 3.9)); beam((0, 0, -.3), top, .12, .12, 'wood')
    P = [top, top+V((1.5, .2, -.35)), top+V((2.1, .34, -.9)), top+V((1.45, .3, -1.0)), top+V((1.85, .44, -1.65)), top+V((-.36, .04, -1.7))]
    t = tone(.85, 1.05)
    for a, b, c in ((0, 1, 3), (1, 2, 3), (0, 3, 5), (3, 4, 5)): face(mat, (P[a], P[b], P[c]), t); face(mat, (P[c], P[b], P[a]), tuple(.8*x for x in t))
def banner_red(): banner_('redcloth')
def banner_blue(): banner_('bluecloth')
def pyre():
    'where the winner burned the dead: a bed of ash with charred wood'
    for x, y, r in ((0, 0, 7.0), (3.5, -2, 4.0), (-4, 2, 3.5)): lumps('ash', (x, y, -.15), r, r*.75, .55, .22, (.7, 1.1), floor=-.05)
    for _ in range(34):
        x, y = rnd.uniform(-6, 6), rnd.uniform(-4, 4); a, l = rnd.uniform(0, math.tau), rnd.uniform(1.5, 3.6)
        beam((x, y, rnd.uniform(.25, .9)), (x+math.cos(a)*l, y+math.sin(a)*l, rnd.uniform(.3, 1.8)), .28, .28, 'char', t=tone(.75, 1.15))
def crow():
    'twice as large as a crow, so that you see it from far'
    lumps('crow', (0, 0, .42), .22, .4, .22, .08, (.8, 1.2), fine=False); lumps('crow', (0, -.36, .68), .14, .17, .14, .06, (.8, 1.2), fine=False)
    face('iron', [V((-.05, -.5, .7)), V((.05, -.5, .7)), V((0, -.72, .64))], (1, 1, 1))
    for s in (-1, 1): L.blade('crow', (s*.17, -.15, .5), (s*.3, .15, .48), (s*.16, .72, .34), .22); beam((s*.09, 0, 0), (s*.09, 0, .3), .04, .04, 'dark')
def grave_mound():
    'one long mound over a mass grave. 1 m high at this size; a page can make it lower'
    for x, r in ((-9, 5.0), (-3, 6.6), (3.5, 6.2), (9.5, 4.6)): lumps('turf', (x, 0, -.2), r*1.15, 5.6, 2.6, .12, (.84, 1.06), floor=-.05)
def grave_open():
    'the pit on the first night, with the thrown soil around it'
    face('soil', [V((-15, -5.5, .06)), V((15, -5.5, .06)), V((15, 5.5, .06)), V((-15, 5.5, .06))], (.42, .4, .38))
    for i in range(62):
        a = i/62*math.tau; x = max(-16.4, min(16.4, math.cos(a)*22)); y = max(-6.6, min(6.6, math.sin(a)*9.5))
        if y < -4 or abs(x) > 14: lumps('soil', (x+rnd.uniform(-1, 1), y+rnd.uniform(-.6, .6), .1), rnd.uniform(1.5, 2.6), rnd.uniform(1.3, 2.2), rnd.uniform(.8, 1.9), .3, (.72, 1.02), floor=0, fine=False)
def clod():
    'thrown soil'
    lumps('soil', (0, 0, .35), 1.4, 1.1, .85, .42, (.72, 1.05), floor=0); lumps('soil', (1.3, .5, .1), .6, .5, .36, .45, (.7, 1), floor=0, fine=False)

# ---------- ice and the old ruin
def ice():
    'the mark of the ultimate of water: spikes of ice, 18 m across'
    for i in range(38):
        a, d = i*2.4, math.sqrt(i/38)*9; c = V((math.cos(a)*d, math.sin(a)*d, -.4)); r = rnd.uniform(.9, 1.8); h = rnd.uniform(2, 3)+(9-d)*.8
        tip = c+V((rnd.uniform(-.35, .35)+math.cos(a)*d*.06, rnd.uniform(-.35, .35)+math.sin(a)*d*.06, h)); foot = ring(c.x, c.y, r, c.z, 5, i*.7)
        for k in range(5): face('ice', (foot[k], foot[(k+1) % 5], tip), tone(.74, 1.12, .03), c)
def old_ruin():
    'a ruin of the fallen kingdom, 1,600 years old: grey and low'
    def wall_(x, y, w, d, h):
        along = w > d; Ln = w if along else d; n = round(Ln/2.4)
        for i in range(n):
            u = -Ln/2+(i+.5)*Ln/n; hh = h*rnd.uniform(.5, 1.15)
            box('oldstone', (x+(u if along else 0), y+(0 if along else u), -.6), (Ln/n if along else w, d if along else Ln/n, hh+.6), t=tone(.82, 1.05), skip=('bottom',))
            if rnd.random() < .6: box('oldstone', (x+(u if along else 0)+rnd.uniform(-.3, .3), y+(0 if along else u), hh), (1.1, 1.1, .45), Matrix.Rotation(rnd.uniform(-.2, .2), 3, 'Z'), tone(.8, 1.05), skip=('bottom',))
    for q in ((0, 11, 24, 2.4, 3.4), (-12, 0, 2.4, 20, 2.2), (12, 5, 2.4, 10, 4.6), (-5, -10, 9, 2.4, 1.2), (4, 1, 2.4, 9, 1.4)): wall_(*q)
    for x, h in ((-6, 2.0), (0, 3.0), (6, 4.0)): loft('oldstone', [ring(x, -3, 1.2, -.4, 8), ring(x, -3, 1.0, h*.5, 8), ring(x, -3, .95, h, 8)], .08)
    for _ in range(26): lumps('oldstone', (rnd.uniform(-17, 17), rnd.uniform(-15, 15), .15), rnd.uniform(.6, 1.2), .7, .45, .35, (.75, 1.05), floor=0, fine=False)

RUINS = ['brick', 'oldstone', 'thatch', 'wood', 'woodlight', 'hay', 'dark']
CAMP = ['trunk', 'splinter', 'wood', 'woodlight', 'rope', 'iron', 'thatch', 'hay', 'redcloth', 'bluecloth', 'crow', 'dark']
EARTH = ['soil', 'turf', 'oldstone', 'ash', 'char', 'ice']
MODELS = {n: (f, p) for p, l in ((RUINS, (('roofless', roofless), ('low-walls', low_walls), ('boards', boards_), ('dry-grass', dry_grass))),
    (CAMP, (('stakes', stakes), ('ladder', ladder), ('ram', ram), ('broken-cart', broken_cart), ('spears', spears), ('shield-red', shield_red), ('shield-blue', shield_blue),
            ('banner-red', banner_red), ('banner-blue', banner_blue), ('crow', crow))),
    (EARTH, (('mound', mound), ('fallen-stones', stones_), ('pyre', pyre), ('grave-mound', grave_mound), ('grave-open', grave_open), ('clod', clod), ('ice', ice), ('old-ruin', old_ruin)))) for n, f in l}

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or MODELS:
        make, paints = MODELS[name]
        img = start(','.join(paints), paints); rnd.seed(name); make()
        path = os.path.abspath(os.path.join(out, name+'.glb')); save(path, img); shrink(path)
        print(name, sum(len(f[0])-2 for p in PARTS.values() for f in p), 'triangles', flush=True)
