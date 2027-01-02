# The plants, stones and ruins of the wild land and of the traces of events. python3 painted.py <out folder> [name ...]
# The parts are those of ../buildings/picture/kit.py. Leaves, bark and reeds take the material sheets of the trees and carts.
# Meters, z up, front toward -y.
import math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'buildings', 'picture'))
import numpy as np
from PIL import Image
from kit import *
from shrink import shrink

MAT = os.path.join(HERE, '..', 'materials')
def sheet(name, size, tint=(1, 1, 1), turn=False):
    'a material sheet as a band of paint, size pixels for one tile'
    def f():
        im = Image.open(os.path.join(MAT, name)).convert('RGB')
        if turn: im = im.transpose(Image.ROTATE_90)
        a = np.array(im.resize((size, size), Image.LANCZOS))/255*tint
        return np.clip(np.tile(a, (1, W//size, 1)), 0, 1), True
    return f
MAKE['leaves'] = sheet('trees/leaves-green.jpg', 512, (1.12, 1.12, 1.0))
MAKE['trunk'] = sheet('travel/bark.jpg', 256, (.9, .86, .82), True)
MAKE['char'] = sheet('travel/bark.jpg', 256, (.36, .33, .32), True)
MAKE['reed'] = sheet('travel/reed-bundle.jpg', 256, (.92, 1.0, .8))
MAKE['splinter'] = lambda: wood('#a97138')
MAKE['scorched'] = lambda: wood('#3f2417')

def lumps(mat, c, rx, ry, rz, jit=.22, t=(.8, 1.05), floor=None, fine=True):
    'a faceted lump: an uneven ball of 80 faces, or of 20'
    p = (1+5**.5)/2
    P = [V(q).normalized() for q in ((-1, p, 0), (1, p, 0), (-1, -p, 0), (1, -p, 0), (0, -1, p), (0, 1, p), (0, -1, -p), (0, 1, -p), (p, 0, -1), (p, 0, 1), (-p, 0, -1), (-p, 0, 1))]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    mids = {}
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in mids: mids[k] = len(P); P.append((P[a]+P[b]).normalized())
        return mids[k]
    G = []
    for a, b, d in F if fine else []:
        x, y, z = mid(a, b), mid(b, d), mid(d, a); G += [(a, x, z), (b, y, x), (d, z, y), (x, y, z)]
    c = V(c); Q = [c + V((q.x*rx, q.y*ry, q.z*rz))*(1+rnd.uniform(-jit, jit)) for q in P]
    if floor is not None:
        for q in Q: q.z = max(q.z, floor)
    for f in G or F:
        pts = [Q[i] for i in f]; face(mat, pts, tone(*t, .02), c)

def limb(a, b, r0, r1, mat, sides=6, t=(.75, 1), top=True):
    a, b = V(a), V(b); z = (b-a).normalized(); x = z.cross(V((0, 0, 1))); x = V((1, 0, 0)) if x.length < .05 else x.normalized(); y = z.cross(x)
    R_ = [[p+(x*math.cos(i/sides*math.tau)+y*math.sin(i/sides*math.tau))*r*rnd.uniform(.86, 1.14) for i in range(sides)] for p, r in ((a, r0), (b, r1))]
    for i in range(sides):
        j = (i+1) % sides; face(mat, (R_[0][i], R_[0][j], R_[1][j], R_[1][i]), tone(*t, .01), a, z, i*.4)
    if top: face(mat, R_[1], tone(*t, .01), b, x)
    return R_[1]

def splinters(ring_, mat, high):
    'the broken end of a trunk: a tooth on each side'
    c = sum(ring_, V((0, 0, 0)))/len(ring_); n = len(ring_)
    for i in range(n):
        a, b = ring_[i], ring_[(i+1) % n]; m = (a+b)/2*.86 + c*.14 + V((0, 0, rnd.uniform(.25, 1)*high))
        face(mat, (a, b, m), tone(.8, 1), a, (0, 0, 1)); face(mat, (b, c, m), tone(.75, 1), b, (0, 0, 1)); face(mat, (c, a, m), tone(.75, 1), c, (0, 0, 1))

def burnt_trunk(mat='char'):
    top = limb((0, 0, -.3), (.18, .05, 2.6), .42, .29, mat, 7, top=False)
    top = limb((.18, .05, 2.6), (.08, -.1, 4.6), .29, .19, mat, 7, top=False)
    splinters(top, mat, 1.1)
    for a, z, l, up in ((.4, 2.2, 1.5, .9), (2.6, 3.1, 1.2, .7), (4.4, 3.8, .9, .8)):
        s = V((.14, 0, z)); e = s+V((math.cos(a)*l, math.sin(a)*l, l*up)); splinters(limb(s, e, .15, .07, mat, 5, top=False), mat, .3)
    for i in range(4):
        a = i*1.6+.3; limb((0, 0, .35), (math.cos(a)*.85, math.sin(a)*.85, -.08), .17, .05, mat, 5)

def stump():
    top = limb((0, 0, -.2), (0, 0, .75), .55, .4, 'trunk', 9, top=False); splinters(top, 'splinter', .55)
    for i in range(5):
        a = i*1.26+rnd.uniform(-.3, .3); limb((0, 0, .32), (math.cos(a)*1.05, math.sin(a)*1.05, -.1), .19, .05, 'trunk', 5)

def bush():
    for i in range(7):
        a = i*.9; limb((0, 0, -.1), (math.cos(a)*1.5, math.sin(a)*1.5, 1.6), .16, .06, 'trunk', 4)
    for x, y, z, r, h in ((0, 0, 2.2, 1.7, 1.55), (1.75, .5, 1.35, 1.35, 1.25), (-1.65, .7, 1.4, 1.4, 1.3), (-.5, -1.55, 1.2, 1.25, 1.15), (.95, -1.15, 1.6, 1.15, 1.15), (.2, 1.3, 2.0, 1.2, 1.2)):
        lumps('leaves', (x, y, z), r, r, h, .2, (.82, 1.12), floor=.05)
        for k in range(3):             # small tufts break the outline
            d = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.35, 1))).normalized()
            lumps('leaves', (x+d.x*r, y+d.y*r, max(.25, z+d.z*h)), .5, .5, .44, .42, (.86, 1.18), floor=.03, fine=False)

def reeds():
    for i in range(30):
        a, d = rnd.uniform(0, math.tau), rnd.uniform(0, 1)**.5*.9; x, y = math.cos(a)*d, math.sin(a)*d; h = rnd.uniform(1.1, 2.1)*(1-d*.25)
        lean = V((x*.22+rnd.uniform(-.12, .12), y*.22+rnd.uniform(-.12, .12), h)); base = V((x, y, -.1)); w = rnd.uniform(.035, .06)
        beam(base, base+lean, w, w*.6, 'reed', up=(0, 1, 0), t=tone(.8, 1.08, .04), ends=False, taper=.25)
        if i % 5 == 0: lumps('scorched', base+lean*.96, .05, .05, .16, .1, fine=False)

def rock_():
    lumps('grey', (0, 0, .42), 1.05, .85, .68, .26, (.82, 1.06), floor=0)
    lumps('grey', (.95, -.35, .18), .45, .4, .32, .3, (.78, 1), floor=0)
MAKE['grey'] = lambda: rock('#827966', 2.4)

def burnt_house():
    'walls without roof, 9 x 7 m. Soot is thick at the top. The chimney stays'
    X, Y, TH = 4.5, 3.5, .38
    def run(a, b, tops, holes):
        a, b = V((*a, 0)), V((*b, 0)); u = (b-a).normalized(); L = (b-a).length; M = Matrix((u, V((-u.y, u.x, 0)), (0, 0, 1))).transposed(); n = len(tops); w = L/n
        whole = tone(.95, 1, .01)          # one tone for a wall, so that it does not look like a row of posts
        for i, h in enumerate(tops):
            c = a+u*(w*(i+.5)); parts = [(0, h)]
            if i in holes:
                z0, z1 = holes[i]; parts = [(0, z0)] + ([(z1, h-z1)] if h > z1+.15 else [])
            for z, hh in parts:         # in slices, so that the soot grows from the ground up and not from post to post
                top = z+hh
                while top-z > .05:
                    d = min((math.floor(z/.64+1e-6)+1)*.64-z, top-z); box('brick', c+V((0, 0, z)), (w+.004, TH, d), M, whole, skip=('bottom',) if d < top-z else ('bottom',)); z += d
            if rnd.random() < .75:      # loose bricks on the broken edge
                box('brick', c+V((rnd.uniform(-.1, .1), 0, h)), (w*rnd.uniform(.35, .7), TH*.85, .16), M, tone(.8, 1), skip=('bottom',))
    door = {3: (0, 2.2), 4: (0, 2.2)}; win = (1.0, 2.0)
    run((-X, -Y), (X, -Y), [2.7, 2.9, 2.6, 2.4, 2.3, 1.5, 1.1, .9, 1.4, 1.7, 2.1, 1.6], {**door, 1: win, 9: win})
    run((X, -Y), (X, Y), [1.6, 1.3, 1.0, .7, .9, 1.2, 1.9, 2.4, 2.8], {})
    run((X, Y), (-X, Y), [2.8, 2.9, 2.5, 2.9, 2.2, 1.9, 2.4, 2.9, 3.1, 3.0, 3.1, 3.2], {1: win, 7: win})
    run((-X, Y), (-X, -Y), [3.2, 3.5, 4.1, 4.9, 5.3, 4.4, 3.7, 3.1, 2.8], {1: win, 7: win})      # the gable end still stands
    chimney(2.3, 1.9, 0, 5.2, .85, cap='block', pot=False)
    for p, F in PARTS.items():          # soot: the higher, the blacker, in uneven tongues
        for k, (pts, uv, mat, t) in enumerate(F):
            m = sum((V(q) for q in pts), V((0, 0, 0)))/len(pts)
            s = max(0, min(1, (m.z+.1)/3.0 + .08*math.sin(m.x*.8+m.y*.6)))
            f = .9-.68*s; F[k] = (pts, uv, mat, (t[0]*f*(1-.25*s), t[1]*f, t[2]*f*(1+.12*s)))
    for a, b in (((-3.6, -2.4, 2.1), (1.2, .6, .25)), ((-4.3, 1.6, 2.9), (-.6, -.4, .2)), ((.4, 3.2, 1.7), (2.9, -1.4, .2)), ((3.9, -1.2, .9), (.9, -2.6, .15)), ((-1.8, 2.6, .35), (1.9, 1.8, .2))):
        beam(a, b, .24, .24, 'char', t=tone(.8, 1.1))
    for i in range(34):
        x, y = rnd.uniform(-X+.5, X-.5), rnd.uniform(-Y+.5, Y-.5); s = rnd.uniform(.2, .55)
        lumps('ash' if i % 3 else 'brick', (x, y, s*.15), s, s*.8, s*.45, .35, (.6, .9), floor=0) if i % 2 else box('brick', (x, y, 0), (s, s*.6, .18), Matrix.Rotation(rnd.uniform(0, PI), 3, 'Z'), tone(.4, .75), skip=('bottom',))
    for x, y in ((-2.2, -4.1), (3.4, -4.0), (5.1, .8), (-5.2, 1.4), (1.6, 4.2)):
        lumps('brick', (x, y, .08), .4, .32, .2, .4, (.35, .7), floor=0)
MAKE['ash'] = lambda: rock('#424236', 1.6)

MAKE['dead'] = sheet('travel/bark.jpg', 256, (1.02, 1.04, 1.06), True)
for n, c in (('red', '#8d2323'), ('orange', '#a97138'), ('blue', '#3a5684'), ('fern', '#9fb3ba'), ('grass', '#8f8c48')):
    MAKE[n] = lambda c=c: wood(c)
MAKE['brownrock'] = lambda: rock('#6c5235', 1.6)
MAKE['blackrock'] = lambda: rock('#3a3431', 1.6)
MAKE['crystal'] = lambda: plain('#3fb9c4', .07, 1.5)
MAKE['crystaltip'] = lambda: plain('#c8fbf5', .05, 1.1)

def dead_tree(): burnt_trunk('dead')

def fallen_tree():
    'a tree that broke: the stump stands, and the trunk lies beside it'
    top = limb((-2.6, 0, -.2), (-2.5, 0, .9), .5, .38, 'trunk', 8, top=False); splinters(top, 'splinter', .7)
    limb((-1.5, .3, .42), (1.2, .55, .36), .38, .3, 'trunk', 8, top=False)
    end = limb((1.2, .55, .36), (3.6, .35, .24), .3, .17, 'trunk', 7, top=False); splinters(end, 'splinter', .25)
    face('splinter', [V((-1.5, .3, .42)) + V((0, math.cos(i/8*math.tau)*.36, math.sin(i/8*math.tau)*.36)) for i in range(8)][::-1], tone(.85, 1))
    for a, b in (((.2, .45, .5), (.9, 1.7, 1.1)), ((1.7, .5, .45), (2.5, -.7, .9)), ((2.6, .45, .3), (3.4, 1.4, .6))): limb(a, b, .13, .05, 'trunk', 5)

def bush_small():
    for x, y, z, r, h in ((0, 0, 1.1, 1.25, 1.05), (1.1, .5, .7, .85, .75), (-.9, -.6, .65, .8, .7)):
        lumps('leaves', (x, y, z), r, r, h, .22, (.72, 1.0), floor=.04)
        for k in range(5):
            d = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.3, 1))).normalized()
            lumps('leaves', (x+d.x*r, y+d.y*r, max(.2, z+d.z*h)), .38, .38, .32, .42, (.8, 1.1), floor=.03, fine=False)

def blade(mat, a, b, c, w):
    'a flat leaf from a over b to its point c, w wide at b'
    a, b, c = V(a), V(b), V(c); side = (c-a).cross(V((0, 0, 1))).normalized()*w/2; t = tone(.82, 1.08, .02)
    face(mat, (a-side*.4, a+side*.4, b+side, b-side), t, a, b-a); face(mat, (b-side, b+side, c), tuple(.93*x for x in t), a, b-a)

def broad(mat):
    'a plant of nine wide leaves'
    for k in range(9):
        a = k*.7+rnd.uniform(0, .3); l = 2.2+rnd.uniform(0, 1.6); d = V((math.cos(a), math.sin(a), 0)); z = .9+rnd.uniform(0, .7)
        blade(mat, (0, 0, -.05), d*l*.5 + V((0, 0, z*1.25)), d*l*.95 + V((0, 0, z*.75)), .85)
def broad_red(): broad('red')
def broad_orange(): broad('orange')
def broad_blue(): broad('blue')

def metal_fern():
    for k in range(13):
        a = k*.483*2.6; up = .35+(k % 3)*.35; l = 1.5+rnd.uniform(0, .5); d = V((math.cos(a), math.sin(a), up)).normalized()
        mid = V((0, 0, .1)) + d*l*.6; end = mid + V((math.cos(a)*l*.5, math.sin(a)*l*.5, -.05))
        blade('fern', (0, 0, .05), mid, end, .34)
        for q in (.3, .55, .8):       # the small leaves along the stem
            o = V((0, 0, .05)).lerp(mid, q); s_ = d.cross(V((0, 0, 1))).normalized()
            for side in (-1, 1): blade('fern', o, o+s_*side*.2+d*.12, o+s_*side*.38+d*.3, .14)

def grass():
    for k in range(11):
        a = rnd.uniform(0, math.tau); l = rnd.uniform(0, .38); h = .35+rnd.uniform(0, .45); o = V((math.cos(a)*l, math.sin(a)*l, -.04))
        lean = V((math.cos(a)*.22, math.sin(a)*.22, h)); blade('grass', o, o+lean*.55, o+lean+V((math.cos(a)*.08, math.sin(a)*.08, 0)), .09)

def rock_brown():
    lumps('brownrock', (0, 0, .42), 1.0, .9, .72, .28, (.82, 1.06), floor=0); lumps('brownrock', (-.9, .3, .16), .38, .34, .3, .32, (.76, 1), floor=0)
def rock_lava():
    lumps('blackrock', (0, 0, .38), 1.05, .95, .62, .4, (.75, 1.1), floor=0); lumps('blackrock', (.8, .45, .2), .5, .45, .4, .45, (.7, 1.05), floor=0)

def crystals():
    for k in range(7):
        a = k*.9+rnd.uniform(0, .4); h = 2+rnd.uniform(0, 3.4)*(1 if k else 1.6); d = V((math.cos(a)*.7*(1 if k else .1), math.sin(a)*.7*(1 if k else .1), 1)).normalized()
        end = limb(d*-.2, d*h, .42, .34, 'crystal', 6, (.8, 1.1), top=False); tip = d*(h+.75)
        for i in range(6): face('crystaltip', (end[i], end[(i+1) % 6], tip), tone(.85, 1), end[i], d)

def grove_hut():
    'a round hut on a platform of a grove. The base of the platform is at 0'
    loft('log', [ring(0, 0, 5.0, -.25, 12), ring(0, 0, 5.2, .25, 12)], .05, tri=False, bottom=True, t=(.8, 1))
    loft('wood', [ring(0, 0, 3.15, .25, 10), ring(0, 0, 3.05, 3.2, 10)], .04, tri=False, top=False, t=(.82, 1.05))
    P, M, _ = at((0, -3.06, .25), (1, 0, 0)); box('dark', P(0, 0, .04), (1.15, .1, 2.15), M, (1, 1, 1))
    for a in (-1, 1): beam(P(a*.7, 0, .1), P(a*.7, 2.3, .1), .2, .16, 'log')
    beam(P(-.95, 2.35, .1), P(.95, 2.35, .1), .2, .22, 'log')
    cone('thatch', [ring(0, 0, 4.7, 3.0, 12), ring(0, 0, 2.6, 4.9, 12), ring(0, 0, .12, 6.5, 12)], STRAW, .12)
    for i in range(12):
        a = i/12*math.tau; p = V((math.cos(a)*4.9, math.sin(a)*4.9, .25)); q = V((math.cos(a+math.tau/12)*4.9, math.sin(a+math.tau/12)*4.9, .25))
        beam(p, p+V((0, 0, 1.0)), .14, .14, 'log')
        if i not in (8, 9): beam(p+V((0, 0, .95)), q+V((0, 0, .95)), .1, .12, 'wood')

MAKE['yellow'] = lambda: plain('#d29d58', .05, 1.3)
MAKE['white'] = lambda: plain('#f3f0e6', .03, 1.05)
def flowers(mat):
    'a small bush with flowers on it'
    bush_small()
    for _ in range(22):
        x, y, z, r, h = rnd.choice(((0, 0, 1.1, 1.25, 1.05), (1.1, .5, .7, .85, .75), (-.9, -.6, .65, .8, .7)))
        d = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(.1, 1))).normalized()
        lumps(mat, (x+d.x*r*1.12, y+d.y*r*1.12, z+d.z*h*1.12), .17, .17, .14, .2, (.9, 1.05), fine=False)
def bush_yellow(): flowers('yellow')
def bush_white(): flowers('white')
def rush():
    'one clump of rushes, light, because a marsh has thousands'
    for i in range(11):
        a = i*2.4; h = rnd.uniform(1.1, 2.1); o = V((math.cos(a)*i*.022, math.sin(a)*i*.022, -.05)); top = o+V((math.cos(a)*h*.2, math.sin(a)*h*.2, h))
        beam(o, top, .07, .05, 'reed', up=(0, 1, 0), t=tone(.78, 1.1, .05), ends=False, taper=.2)
        if i % 5 == 0: lumps('scorched', top, .05, .05, .15, .1, fine=False)

def bush_far():
    'a bush that you see from far, as in the cities: three lumps and two stems'
    for a in (.6, 3.4): limb((0, 0, -.1), (math.cos(a)*.6, math.sin(a)*.6, .9), .14, .07, 'trunk', 4)
    for x, y, z, r, h in ((0, 0, 1.2, 1.35, 1.15), (1.15, .5, .75, .9, .8), (-.95, -.65, .7, .85, .75)):
        lumps('leaves', (x, y, z), r, r, h, .3, (.76, 1.08), floor=.04, fine=False)

MODELS = {
    'burnt-house': (burnt_house, ['brick', 'block', 'char', 'ash', 'dark']),
    'burnt-trunk': (burnt_trunk, ['char', 'trunk', 'splinter', 'leaves', 'reed', 'scorched', 'grey']),
    'stump': (stump, None), 'bush': (bush, None), 'reeds': (reeds, None), 'rock': (rock_, None),
    'bush-small': (bush_small, None), 'fallen-tree': (fallen_tree, None),
    'dead-tree': (dead_tree, 'LAND'), 'broad-red': (broad_red, 'LAND'), 'broad-orange': (broad_orange, 'LAND'), 'broad-blue': (broad_blue, 'LAND'),
    'metal-fern': (metal_fern, 'LAND'), 'grass': (grass, 'LAND'), 'rock-brown': (rock_brown, 'LAND'), 'rock-lava': (rock_lava, 'LAND'), 'crystals': (crystals, 'LAND'),
    'bush-yellow': (bush_yellow, ['leaves', 'trunk', 'yellow']), 'bush-white': (bush_white, ['leaves', 'trunk', 'white']), 'rush': (rush, None),
    'bush-far': (bush_far, None),
    'grove-hut': (grove_hut, ['log', 'wood', 'thatch', 'dark'])}
PLANTS = MODELS['burnt-trunk'][1]       # the plants and stones share an image
OTHER = ['dead', 'red', 'orange', 'blue', 'fern', 'grass', 'brownrock', 'blackrock', 'crystal', 'crystaltip']

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or MODELS:
        make, paints = MODELS[name]; paints = OTHER if paints == 'LAND' else paints or PLANTS
        img = start(','.join(paints), paints); rnd.seed(name); make()
        path = os.path.abspath(os.path.join(out, name+'.glb')); save(path, img); shrink(path)
        print(name, sum(len(f[0])-2 for p in PARTS.values() for f in p), 'triangles', flush=True)
