# Amuruma, the Mirage: 50 m long and 20 m high, six legs, a furnace under its skin.
# blender --background --python amuruma.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastkit import *
A = Beast('amuruma', seed=23)
HIDE, WARM, LIGHT, DARK, SEAM, TOOTH = (hexa(h) for h in ('#8a6247', '#7a5138', '#a37a58', '#4e3426', '#ca6a29', '#b9b2a2'))
SKIN = ('wrinkled', .42, 9)
V3 = Vector
def hide(c, n): return mix(mix(HIDE, LIGHT, n.z*.8), DARK, -n.z*.9+(2.5-c.z)/5)
def hoop(x, z, h, w, n=22, wob=.05, ridge=0): return A.ring(V3((x, 0, z)), V3((1, 0, 0)), V3((0, 0, 1)), h, w, n, wob=wob, ridge=(7, ridge, x))
body = A.skin([hoop(*r) for r in ((-27, .7, .25, .4), (-22, 2.0, 1.1, 1.2), (-17, 4.6, 2.2, 2.4), (-13, 7.6, 4.2, 4.6), (-9, 10.2, 6.4, 6.6), (-4, 11.6, 8.0, 7.9),
        (1, 12.0, 8.2, 8.4), (6, 10.9, 7.3, 7.8), (10, 9.2, 5.6, 6.2), (12.5, 8.4, 5.0, 5.4))], hide, SKIN, floor=.1, jit=.085, name='body')
head = A.skin([hoop(*r, ridge=ri) for r, ri in (((11, 8.4, 5.0, 5.4), 0), ((14, 8.6, 5.2, 5.6), .06), ((17.5, 8.2, 4.4, 5.0), .08), ((20.5, 7.8, 3.4, 4.2), .05), ((22.6, 7.6, 2.4, 3.4), .03))],
       hide, SKIN, jit=.09, name='head')
# brow folds, shut eyes, nostrils
for sd in (1, -1):
    A.line([V3((19.5, sd*3.9, 9.3)), V3((21.8, sd*2.6, 10.1)), V3((22.6, sd*.6, 9.5))], [.55, .95, .55], hide, SKIN, n=6, name='brow')
    bm = bmesh.new(); bm.from_mesh(head.data); t = BVHTree.FromBMesh(bm); bm.free()
    h, n, *_ = t.ray_cast(V3((30, sd*2.5, 9.05)), V3((-1, 0, 0)))
    out = V3((.82, sd*.55, .08)).normalized()
    A.rock(h-out*1.0, h+out*.15, 1.15, hide, SKIN, n=8, name='socket')
    A.eye(h+out*.3, out, .82, hexa('#e3a23a'), DARK*1.2, SKIN, shut=.24, tilt=.12)
    A.rock(V3((22.4, sd*.9, 8.1)), V3((23.3, sd*.9, 7.9)), .55, hide, SKIN, n=6, name='nostril')
# the wide lower lip, and blunt teeth above and below
A.line([V3(p) for p in ((12.5, 0, 4.6), (17, 0, 3.9), (21, 0, 3.7), (23.4, 0, 4.1))], [3.2, 2.6, 2.0, 1.1], hide, SKIN, n=10, name='jaw')
A.skin([A.ring(V3((x, 0, z)), V3((1, 0, 0)), V3((0, 0, 1)), h, w, 14) for x, z, h, w in ((13, 5.6, 1.4, 4.2), (19, 5.6, .9, 3.9), (22.2, 5.5, .6, 2.9), (23.8, 5.3, .4, 1.2))], lambda *a: DARK*.35, SKIN, name='mouth')
A.line([V3((18, 4.5, 4.9)), V3((22, 3.4, 4.8)), V3((24.2, 0, 4.9)), V3((22, -3.4, 4.8)), V3((18, -4.5, 4.9))], [.6, .65, .7, .65, .6], hide, SKIN, n=7, name='lip')
for i in range(-5, 6):
    y = i*.6; x = 23.9-(abs(i)/5)**2*2.2
    for z, dz, k in ((6.9, -1.35, 1), (4.9, 1.1, .8)):
        A.line([V3((x, y, z)), V3((x+.15, y*1.02, z+dz*k*A.rng.uniform(.75, 1.15)))], [.33, .16], lambda *a: TOOTH, SKIN, n=5, name='tooth')
# six short thick legs
LEGS = []
for sd in (1, -1):
    for x in (9, -1, -9.5):
        hip = V3((x, sd*5.6, 9)); knee = V3((x+1.8, sd*7.6, 4.6)); ankle = V3((x+.3, sd*7.7, 1.5))
        LEGS.append(A.rock(hip, knee, 3.4, hide, SKIN, n=10, wob=.1, name='thigh'))
        A.rock(knee+V3((-.3, 0, .9)), ankle, 2.1, hide, SKIN, n=9, wob=.1, name='shin')
        A.rock(V3((x+.5, sd*7.7, 2.4)), V3((x+1.4, sd*7.9, -.2)), 2.5, hide, SKIN, n=10, prof=(.65, .95, 1.1, 1.0), floor=0, name='foot')
        for d in (-1, 0, 1):
            A.rock(V3((x+3.1, sd*7.9+d*1.2, .6)), V3((x+4.4, sd*7.9+d*1.5, 0)), .65, lambda *a: DARK, SKIN, n=5, floor=0, name='toe')
# more shapes: plates along the spine, vents of the furnace, folds, and heavy masses over the legs
def skin_at(p):
    h, n, *_ = tree.find_nearest(V3(p)); return h, (n if n.dot(V3(p)-h) >= 0 else -n).normalized()
def lump(p, r, long=1.0, color=hide, name='lump'):
    h, n = skin_at(p); d = V3((-1, 0, 0))
    d = (d-n*d.dot(n)).normalized()
    A.rock(h-n*r*.45-d*r*long, h-n*r*.45+d*r*long, r, color, SKIN, n=8, wob=.16, name=name)
bm = bmesh.new()
for o in [body, head]+LEGS: bm.from_mesh(o.data)
tree = BVHTree.FromBMesh(bm); bm.free()
crest = lambda c, n: mix(DARK, HIDE, .3+n.z*.3)
for i, x in enumerate((9.5, 6, 2.5, -1, -4.5, -8, -11.5, -15, -18.5)):
    h, n = skin_at((x, 0, 30)); size = float(np.interp(x, (-18.5, -8, 1, 9.5), (.8, 2.0, 2.7, 1.5)))
    for sd in (1, -1):
        b = h+V3((0, sd*size*.35, -.5)); A.line([b+V3((size*.5, 0, -.3)), b+V3((-size*.35, sd*size*.25, size*.75)), b+V3((-size*1.25, sd*size*.4, size*1.05))],
                                               [size*.75, size*.45, .12], crest, SKIN, n=5, wob=.14, name='plate')
for sd in (1, -1):
    # vents: short open chimneys on the flanks, dark inside, with a hot rim
    for x, z, r in ((3, 17.5, 1.25), (-3.5, 16, 1.05), (-9, 12.5, .85)):
        h, n = skin_at((x, sd*9, z+4)); n = (n+V3((0, 0, .45))).normalized()
        A.line([h-n*.8, h+n*r*.8, h+n*r*1.35], [r*1.35, r*.95, r*.8], hide, SKIN, n=8, name='vent')
        A.line([h+n*r*1.36, h+n*r*1.46], [r*.72, r*.5], lambda *a: SEAM, ('wrinkled', .1, 9), n=8, name='hot')
        A.line([h+n*r*1.47, h+n*r*1.52], [r*.42, .05], lambda *a: DARK*.3, SKIN, n=8, name='hole')
    lump((7.5, sd*12, 11.5), 2.9, .8, name='shoulder'); lump((-9, sd*12, 11), 3.1, .9, name='hip')
    lump((-1.5, sd*13, 9), 2.2, 1.2); lump((19, sd*8, 7), 1.5, .7, name='cheek')
    for x, z in ((13, 12), (15.5, 11.6), (18, 11)):
        lump((x, sd*2.6, z+3), .75, .8, crest, 'knob')
# deep folds of skin around the neck, the belly and the tail
def fold(points, r):
    P = []
    for a, b in zip(points, points[1:]):
        for k in range(4): P.append(V3(a).lerp(V3(b), k/4))
    P.append(V3(points[-1])); Q = []
    for p in P:
        h, n = skin_at(p); Q.append(h-n*r*.3)
    A.line(Q, [r*.3]+[r]*(len(Q)-2)+[r*.3], hide, SKIN, n=7, wob=.12, name='fold')
for sd in (1, -1):
    for x, r in ((11.5, .95), (8.8, .8)):
        fold([(x+1, sd*1, 18), (x, sd*6, 13), (x+.3, sd*7, 8), (x+1.5, sd*5, 3.5)], r)
    for x in (2.5, -4): fold([(x, sd*8, 11), (x-1, sd*10, 7), (x-1.5, sd*7, 2)], .65)
    for x in (-15, -19): fold([(x, 0, 12), (x-.6, sd*5, 6), (x-1, sd*3, 1)], .6)
# thin seams of the furnace, laid on the skin
bm = bmesh.new()
for o in [body, head]+LEGS: bm.from_mesh(o.data)
tree = BVHTree.FromBMesh(bm); bm.free()
def seam(points, r=.17):
    P = []
    for a, b in zip(points, points[1:]):
        for k in range(5): P.append(V3(a).lerp(V3(b), k/5))
    P.append(V3(points[-1])); Q = []
    for p in P:
        h, n, *_ = tree.find_nearest(p); out = n if n.dot(p-h) >= 0 else -n; Q.append(h+out*.12+V3((A.rng.uniform(-.1, .1), 0, A.rng.uniform(-.25, .25))))
    A.line(Q, [r*.4]+[r]*(len(Q)-2)+[r*.4], lambda *a: SEAM, ('wrinkled', .1, 9), n=4, jit=.06, wob=0, name='seam')
for sd in (1, -1):
    seam([(11, sd*1.5, 15), (11.6, sd*5, 11), (12, sd*6, 7), (12.6, sd*4, 3.6)])
    seam([(-8, sd*3, 17), (-1, sd*6, 19), (6, sd*7, 15), (9, sd*8.5, 10), (9.5, sd*10, 6)])
    seam([(-14, sd*5, 7), (-9, sd*8.5, 8), (-3, sd*9, 6.5), (4, sd*9, 6), (9, sd*8, 7)])
    seam([(-10, sd*7, 13), (-14, sd*5, 9), (-19, sd*2.5, 5), (-24, sd*1, 2.4)])
A.save()
