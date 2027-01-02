# Issurit, the Shatterer: 26 m long, a crystal body on twenty-six glass blades.
# blender --background --python issurit.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastkit import *
A = Beast('issurit', seed=13)
ICE, SILVER, WHITE, BLUE = (hexa(h) for h in ('#b7c9d4', '#c2c6c8', '#eef1f2', '#7f9bb0'))
GLASS = ('crystal', .42, 7)
V3 = Vector
def glass(c, n): return mix([ICE, SILVER, WHITE, BLUE][int(A.rng.integers(0, 4))], ICE, .4)*(1-.12*max(0, -n.z))
def body_ring(x, z, h, w): return A.ring(V3((x, 0, z)), V3((1, 0, 0)), V3((0, 0, 1)), h, w, 10, wob=.13)
A.skin([body_ring(*r) for r in ((-12.6, 12.2, .15, .2), (-10, 12.6, 1.1, 1.3), (-7, 13.2, 2.2, 2.5), (-3, 13.8, 3.1, 3.4),
        (1.5, 13.9, 3.4, 3.7), (5.5, 13.2, 3.0, 3.1), (8.5, 12.0, 2.1, 2.2), (11, 10.6, 1.2, 1.2), (13.4, 8.8, .1, .1))], glass, GLASS, jit=.08, name='body')
def blade(base, tip, r, n=4, name='blade'):
    mid = base.lerp(tip, .22)
    A.line([base, mid, tip], [r*.75, r, .03], glass, GLASS, n=n, wob=.08, jit=.1, name=name)
# spikes along the back, largest at the shoulders, and a brush at the tail
for i in range(13):
    x = -10+i*1.55; top = float(np.interp(x, (-12.6, -7, 1.5, 5.5, 8.5, 11), (12.3, 15.4, 17.3, 16.2, 14.1, 11.8)))
    h = float(np.interp(x, (-10, 2, 9), (1.6, 3.8, 1.8)))
    for sd, k in ((0, 1), (.9, .65), (-.9, .65)):
        if sd and i % 2: continue
        blade(V3((x, sd, top-.5-abs(sd)*.4)), V3((x-h*.8*k, sd*1.5, top+h*k)), .55*k, name='spike')
for i in range(16):
    y = A.rng.uniform(-1.6, 1.6); z = 12.4+A.rng.uniform(-1.2, 1.2)
    blade(V3((-9.5, y*.5, z)), V3((-13+A.rng.uniform(-1, 1), y*1.4, z+A.rng.uniform(-1, 1.2))), .35, name='brush')
# the head: long plates to one point
for sd in (1, -1):
    blade(V3((7, sd*1.9, 11.6)), V3((13.2, sd*.25, 8.9)), .7, name='jaw')
blade(V3((6, 0, 15.2)), V3((12.6, 0, 9.8)), .8, name='crest')
# thirteen blades on each side; two are broken off
for sd in (1, -1):
    for i in range(13):
        x = -7.6+i*1.18; top = V3((x, sd*(1.6+1.1*math.sin(math.pi*(i+1)/14)), 11.6-max(0, i-8)*.35))
        foot = V3((x+A.rng.uniform(-.5, .5)+(.4 if i % 2 else -.4), sd*(5.2+(i % 2)*.8), 0))
        knee = top.lerp(foot, .22)+V3((0, sd*1.1, .6))
        if (sd, i) in ((1, 9), (-1, 4)): foot = knee.lerp(foot, .55)
        A.line([top, knee], [.3, .55], glass, GLASS, n=4, jit=.1, name='hip')
        A.line([knee, knee.lerp(foot, .12), foot], [.55, .5, .03], glass, GLASS, n=4, jit=.1, wob=.02, name='blade')
A.save()
