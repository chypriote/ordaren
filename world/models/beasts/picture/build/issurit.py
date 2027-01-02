# Issurit, the Shatterer: 26 m long, a long glass dart low over the ground, on twenty-six blades.
# blender --background --python issurit.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastkit import *
A = Beast('issurit', seed=13)
ICE, SILVER, WHITE, BLUE = (hexa(h) for h in ('#b7c9d4', '#c2c6c8', '#eef1f2', '#7f9bb0'))
GLASS = ('crystal', .42, 7)
V3 = Vector
def glass(c, n): return mix([ICE, SILVER, WHITE, BLUE][int(A.rng.integers(0, 4))], ICE, .4)*(1-.12*max(0, -n.z))
def body_ring(x, z, h, w): return A.ring(V3((x, 0, z)), V3((1, 0, 0)), V3((0, 0, 1)), h, w, 10, wob=.06)
# a long body, thickest before the middle, that runs to a point at both ends
BODY = ((-14.5, 3.9, .06, .1), (-11, 3.9, .45, .6), (-7, 4.0, .85, 1.2), (-2.5, 4.15, 1.35, 1.95), (2, 4.2, 1.6, 2.35),
        (6, 4.0, 1.4, 2.0), (9, 3.55, .95, 1.35), (11.8, 3.05, .45, .65), (14, 2.6, .05, .06))
A.skin([body_ring(*r) for r in BODY], glass, GLASS, jit=.07, name='body')
top = lambda x: float(np.interp(x, [r[0] for r in BODY], [r[1]+r[2] for r in BODY]))
def blade(base, tip, r, n=4, name='blade'):
    mid = base.lerp(tip, .25)
    A.line([base, mid, tip], [r*.7, r, .02], glass, GLASS, n=n, wob=.05, jit=.1, name=name)
# flat plates that lie back along the spine and the flanks, as on a fish that is fast
for i in range(12):
    x = 7.5-i*1.65; h = float(np.interp(x, (-11, 0, 7.5), (.5, 1.15, .55)))
    blade(V3((x, 0, top(x)-.25)), V3((x-3.4, 0, top(x)+h)), .38, name='spine')
    if i % 2 == 0:
        for sd in (1, -1):
            w = float(np.interp(x, [r[0] for r in BODY], [r[3] for r in BODY]))
            blade(V3((x, sd*w*.8, top(x)-.9)), V3((x-3.6, sd*(w+.55), top(x)-.5)), .3, name='flank')
for a, b in (((-11, 0, 3.9), (-16.5, 0, 5.4)), ((-11, .3, 3.8), (-16, 1.7, 3.9)), ((-11, -.3, 3.8), (-16, -1.7, 3.9))):
    blade(V3(a), V3(b), .34, name='tail')
for sd in (1, -1):
    blade(V3((7, sd*1.5, 3.2)), V3((13.6, sd*.18, 2.45)), .45, name='jaw')
# thirteen blades on each side, short and swept back; two are broken off
for sd in (1, -1):
    for i in range(13):
        x = -8+i*1.28; w = float(np.interp(x, [r[0] for r in BODY], [r[3] for r in BODY]))
        hip = V3((x+.5, sd*w*.7, 3.35)); knee = V3((x-.1+A.rng.uniform(-.15, .15), sd*(w+1.35), 3.0+(i % 2)*.35))
        foot = V3((x-1.9+A.rng.uniform(-.3, .3), sd*(w+2.1+(i % 2)*.5), 0))
        if (sd, i) in ((1, 9), (-1, 4)): foot = knee.lerp(foot, .6)
        A.line([hip, knee], [.22, .36], glass, GLASS, n=4, jit=.1, name='hip')
        A.line([knee, knee.lerp(foot, .15), foot], [.36, .32, .02], glass, GLASS, n=4, jit=.1, wob=.02, name='blade')
# 26 m from the point of the head to the end of the tail
from mathutils import Matrix
for o in A.parts: o.data.transform(Matrix.Scale(.86, 4))
A.save()
