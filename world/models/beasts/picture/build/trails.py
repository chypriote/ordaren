# What the beasts leave on the ground: one model for each trail. The trails of Ur and Zurragan are proposals.
# blender --background --python trails.py -- <out folder> <beast>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastkit import *
EARTH, DUG, DEEP, STONE = (hexa(h) for h in ('#8a7a63', '#5f503f', '#2e261f', '#77705f'))
GROUND = ('shell', .35, 14)
def flat(c): return lambda *a: c
def patch(A, c, rx, ry, col, z, n=14, turn=0, wob=.16):
    'a flat, ragged piece of ground'
    V = [Vector((c[0], c[1], z))]
    for i in range(n):
        a = 2*math.pi*i/n; q = 1+A.rng.uniform(-wob, wob); x, y = math.cos(a)*rx*q, math.sin(a)*ry*q
        V.append(Vector((c[0]+x*math.cos(turn)-y*math.sin(turn), c[1]+x*math.sin(turn)+y*math.cos(turn), z*.7)))
    A.mesh(V, [(0, 1+i, 1+(i+1) % n) for i in range(n)], flat(col), GROUND, name='patch', closed=False)
def crack(A, c, angle, length, width, z):
    p = Vector((c[0], c[1], z)); L, R = [], []
    for k in range(6):
        t = k/5; w = width*(1-t)+.08
        side = Vector((-math.sin(angle), math.cos(angle), 0))
        L.append(p+side*w); R.append(p-side*w)
        angle += A.rng.uniform(-.5, .5); p = p+Vector((math.cos(angle), math.sin(angle), 0))*length/5
    V = L+R; A.mesh(V, [(k, k+1, k+7, k+6) for k in range(5)], flat(DEEP), GROUND, name='crack', closed=False)
def stone(A, p, r, col):
    A.rock(p-Vector((0, 0, r*.4)), p+Vector((A.rng.uniform(-r, r)*.5, A.rng.uniform(-r, r)*.5, r*.8)), r, flat(col), GROUND, n=5, prof=(.8, 1, .5), wob=.25, name='stone')

def domurdom(A):
    'the prints of six hammer feet, each with its broken rim and its cracks, on two steps of 58 m'
    for step in range(3):
        for x, y in ((27, 40), (0, -44), (-27, 40), (27, -40), (0, 44), (-27, -40)):
            if (step+(x == 0)+(y > 0)) % 2: continue
            c = (x-step*58+A.rng.uniform(-3, 3), y+A.rng.uniform(-3, 3))
            patch(A, c, 14, 14, EARTH, .12); patch(A, c, 10.5, 10.5, DUG, .22); patch(A, c, 7, 7, DEEP, .3)
            for k in range(8): crack(A, c, 2*math.pi*(k+A.rng.uniform(-.3, .3))/8, A.rng.uniform(16, 30), A.rng.uniform(.7, 1.5), .34+k*.002)
            for k in range(14):
                a = 2*math.pi*(k+A.rng.uniform(-.4, .4))/14; d = A.rng.uniform(9, 13)
                stone(A, Vector((c[0]+math.cos(a)*d, c[1]+math.sin(a)*d, .4)), A.rng.uniform(1, 3), mix(STONE, EARTH, A.rng.uniform(0, 1)))

def ur(A):
    'the lower lip drags a smooth, wide track; the short legs print beside it; birds that fell lie where it passed'
    xs = [-75+i*10 for i in range(16)]; mid = [3.5*math.sin(x*.035) for x in xs]
    def band(lo, hi, col, z, name):
        V = [Vector((x, m+w*lo*(1+A.rng.uniform(-.06, .06)), z)) for x, m, w in zip(xs, mid, width)]+[Vector((x, m+w*hi*(1+A.rng.uniform(-.06, .06)), z)) for x, m, w in zip(xs, mid, width)]
        n = len(xs); F = []
        for i in range(n-1): F += [(i, i+1, n+i+1), (i, n+i+1, n+i)]
        A.mesh(V, F, flat(col), GROUND, jit=.07, name=name, closed=False)
    width = [19*min(1, .25+i*.2, .35+(15-i)*.25) for i in range(16)]
    band(-1, 1, EARTH, .12, 'track'); band(-.7, .7, mix(EARTH, DUG, .45), .2, 'smooth')
    for k, off in enumerate((-.5, -.2, .1, .42)): band(off, off+.07, DUG, .3+k*.005, 'groove')
    for x, m, w in zip(xs, mid, width):
        for sd in (1, -1):
            for k in range(3): stone(A, Vector((x+A.rng.uniform(-5, 5), m+sd*(w+A.rng.uniform(0, 2.5)), .2)), A.rng.uniform(.5, 1.7), mix(DUG, EARTH, A.rng.uniform(0, 1)))
    for i in range(14):
        for sd in (1, -1):
            x = -70+i*10.5+(sd > 0)*5; c = (x, 3.5*math.sin(x*.035)+sd*A.rng.uniform(23, 27))
            patch(A, c, 4.5, 4, DUG, .18, n=8); patch(A, c, 2.6, 2.3, DEEP, .26, n=7)
    for i in range(44):
        x = A.rng.uniform(-75, 72); y = A.rng.uniform(-40, 40); a = A.rng.uniform(0, 6.3); col = hexa(['#3b3a3e', '#5a4636', '#8d8a84'][i % 3])
        f = Vector((math.cos(a), math.sin(a), 0)); r = Vector((-f.y, f.x, 0)); p = Vector((x, y, .55))
        V = [p+f*1.1, p+r*.35, p-f*.9, p-r*.35, p+Vector((0, 0, .35))]
        A.mesh(V, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], flat(col), GROUND, name='bird', closed=False)
        for sd in (1, -1):
            q = A.rng.uniform(.9, 2.1)
            A.mesh([p+f*.5, p-f*.4, p+r*sd*q-f*A.rng.uniform(0, 1)-Vector((0, 0, .3))], [(0, 1, 2)], flat(col*.8), GROUND, name='wing', closed=False)

WATER, SHALLOW, WET, CHAR, GLASS = (hexa(h) for h in ('#4f7f95', '#7fa6b2', '#55493b', '#1b1714', '#c3d6e0'))

def undamur(A):
    'craters that fill with meltwater, one long stride apart, left and right; the short leg leaves a lighter one'
    for k in range(8):
        sd = 1 if k % 2 else -1; c = (100-k*34+A.rng.uniform(-3, 3), sd*25+A.rng.uniform(-4, 4)); q = .75 if k % 6 == 5 else 1
        patch(A, c, 14*q, 14*q, EARTH, .12); patch(A, c, 11*q, 11*q, DUG, .22); patch(A, c, 8*q, 8*q, SHALLOW, .3, wob=.09); patch(A, c, 5*q, 5*q, WATER, .38, wob=.09)
        for i in range(20):
            a = 2*math.pi*(i+A.rng.uniform(-.4, .4))/20; d = A.rng.uniform(10, 13)*q
            stone(A, Vector((c[0]+math.cos(a)*d, c[1]+math.sin(a)*d, .6)), A.rng.uniform(1.2, 3.4)*q, mix(STONE, EARTH, A.rng.uniform(0, 1)))

def issurit(A):
    'a road of broken blades that does not go straight, with the smoke marks of its pauses'
    way = lambda x: 9*math.sin(x*.055)+3*math.sin(x*.17)
    for x in range(-60, 61, 30): patch(A, (x, way(x)), 7, 6, DUG, .1)
    for i in range(420):
        x = A.rng.uniform(-75, 75); y = way(x)+float(A.rng.choice((-1, 1)))*A.rng.uniform(1.2, 7)
        h = A.rng.uniform(.5, 2.6); a = A.rng.uniform(0, 6.3); lean = A.rng.uniform(.1, 1.1); p = Vector((x, y, 0)); t = p+Vector((math.cos(a)*lean*h, math.sin(a)*lean*h, h))
        u = Vector((-math.sin(a), math.cos(a), 0))*A.rng.uniform(.18, .45); v = u.cross(Vector((0, 0, 1)))*.4
        A.mesh([p+u, p+v, p-u, p-v, t], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], flat(mix(GLASS, hexa('#eef3f5'), A.rng.uniform(0, 1))), ('crystal', .3, 4), name='shard', closed=False)

def zurragan(A):
    'wet ground where only the storm rained, with black forks where its legs came down'
    for k, x in enumerate((-210, -70, 70, 210)): patch(A, (x, A.rng.uniform(-14, 14)), 105, 95, WET, .1+k*.02, n=22, wob=.14)
    for i in range(30):
        patch(A, (A.rng.uniform(-260, 260), A.rng.uniform(-75, 75)), A.rng.uniform(5, 17), A.rng.uniform(3, 9), SHALLOW, .3+i*.002, n=9, turn=A.rng.uniform(0, 3))
    for i in range(18):
        c = (-255+i*30+A.rng.uniform(-9, 9), A.rng.uniform(-72, 72)); patch(A, c, 5, 5, CHAR, .5+i*.002, n=9)
        for k in range(7):
            a = 2*math.pi*(k+A.rng.uniform(-.35, .35))/7; L = A.rng.uniform(13, 30); w = A.rng.uniform(1.2, 2.2)
            p = Vector((c[0], c[1], .56+i*.002+k*.001)); pts = [p]
            for j in range(3): a += A.rng.uniform(-.8, .8); p = p+Vector((math.cos(a), math.sin(a), 0))*L/3; pts.append(p)
            side = [Vector((-math.sin(a), math.cos(a), 0))*w*(1-j/3.2) for j in range(4)]
            A.mesh([q+s for q, s in zip(pts, side)]+[q-s for q, s in zip(pts, side)], [(j, j+1, j+5, j+4) for j in range(3)], flat(CHAR), GROUND, name='fork', closed=False)

def amuruma(A):
    'deep six-footed prints in the sand of the Dry Sea'
    for step in range(5):
        for x, y in ((9, 8), (-1, -8), (-9.5, 8), (9, -8), (-1, 8), (-9.5, -8)):
            if (step+(x == -1)+(y > 0)) % 2: continue
            c = (x+44-step*24+A.rng.uniform(-.8, .8), y+A.rng.uniform(-.8, .8))
            patch(A, c, 3.6, 3.2, EARTH, .1); patch(A, c, 2.5, 2.3, DUG, .17, n=10); patch(A, c, 1.5, 1.4, DEEP, .24, n=8)
            for d in (-1, 0, 1): patch(A, (c[0]+3.4, c[1]+d*1.2), .8, .45, DUG, .19, n=6)
            for i in range(6):
                a = A.rng.uniform(0, 6.3); stone(A, Vector((c[0]+math.cos(a)*3.4, c[1]+math.sin(a)*3.4, .1)), A.rng.uniform(.25, .6), EARTH)
    for i in range(16):
        x = A.rng.uniform(-70, 60); patch(A, (x, A.rng.uniform(-17, 17)), A.rng.uniform(2, 6), .5, mix(EARTH, DUG, .4), .06+i*.002, n=8)

def eolur(A):
    'furrows that the dragging feet cut, and what they tore loose'
    for i, y in enumerate((52, 33, 13, -16, -36, -55)):
        x = 85-A.rng.uniform(0, 30)
        while x > -85:
            L = A.rng.uniform(22, 55); n = 9; bend = A.rng.uniform(-9, 9); C = [Vector((x-L*k/n, y+bend*math.sin(math.pi*k/n)+A.rng.uniform(-.9, .9), 0)) for k in range(n+1)]
            for w, col, z in ((3.4, EARTH, .1), (2.1, DUG, .2), (.9, DEEP, .3)):
                W = [w*(.25+.75*math.sin(math.pi*(k+.4)/(n+.8))) for k in range(n+1)]; h = z+i*.003
                A.mesh([c+Vector((0, q, h)) for c, q in zip(C, W)]+[c+Vector((0, -q, h)) for c, q in zip(C, W)], [(k, k+1, n+2+k, n+1+k) for k in range(n)], flat(col), GROUND, name='furrow', closed=False)
            for k in range(14): stone(A, C[int(A.rng.integers(0, n+1))]+Vector((0, float(A.rng.choice((-1, 1)))*A.rng.uniform(2.5, 6), .1)), A.rng.uniform(.4, 1.4), mix(STONE, EARTH, A.rng.uniform(0, 1)))
            x -= L+A.rng.uniform(8, 30)

name = sys.argv[sys.argv.index('--')+2]
A = Beast(name+'-trail', seed=21); globals()[name](A); A.save()
