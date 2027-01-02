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

name = sys.argv[sys.argv.index('--')+2]
A = Beast(name+'-trail', seed=21); globals()[name](A); A.save()
