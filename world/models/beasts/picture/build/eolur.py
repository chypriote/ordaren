# Eolur, the Drifter: 120 m from foot to foot, a clear sac of gas over one low lump of flesh.
# The sac is a part of its own and is see-through.
# blender --background --python eolur.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastkit import *
A = Beast('eolur', seed=29)
SAC, SAC2, OCHRE, FLESH, SHADE, LEG, RED, DARK = (hexa(h) for h in ('#cdd3cc', '#a9bcc0', '#cdb98f', '#b9bab0', '#868f8c', '#c3c3b8', '#9d3b33', '#3a2c2c'))
SKIN, BAG = ('wrinkled', .24, 18), ('wing', .45, 45)
V3 = Vector
def flesh(c, n): return mix(mix(FLESH, LEG, .5+.5*math.sin(c.x*.4+c.y*.3)), SHADE, -n.z)
def pale(c, n): return mix(LEG, SHADE, -n.z*.7+(3-c.z)/6)
# the sac: never round, with pouches
def sac_ring(x, z, h, w): return A.ring(V3((x, 2*math.sin(x*.07), z)), V3((1, 0, 0)), V3((0, 0, 1)), h, w, 20, wob=.07, ridge=(3, .06, x*.11))
A.skin([sac_ring(*r) for r in ((-40, 40, 1, 2), (-36, 40, 7, 15), (-27, 40.5, 10.5, 24), (-15, 39, 11.5, 29), (-2, 38.5, 10.5, 30),
        (11, 40, 12.5, 31), (24, 39.5, 12, 27), (34, 39, 8.5, 18), (40, 38.5, 1, 2))],
       lambda c, n: mix(mix(SAC, SAC2, .5+.5*math.sin(c.x*.09+c.y*.07)), OCHRE, math.sin(c.x*.13-c.y*.11)-.4), BAG, jit=.08, name='sac')
# the red knot of organs at the bottom of the sac, and the low lump under it
for i in range(11):
    a = A.rng.uniform(0, 6.3); r = A.rng.uniform(1, 8); p = V3((math.cos(a)*r, math.sin(a)*r, A.rng.uniform(28, 33)))
    A.rock(p-V3((0, 0, 3.4)), p+V3((0, 0, 3.4)), A.rng.uniform(2.5, 4.5), lambda c, n: mix(RED, DARK, -n.z), SKIN, n=7, wob=.2, name='organ')
A.skin([A.ring(V3((0, 0, z)), V3((0, 0, 1)), V3((1, 0, 0)), r, r*.85, 20, wob=.12, ridge=(11, .09, z)) for z, r in ((11.5, 3), (13, 12), (17, 18.5), (22, 19), (27, 14), (30, 6))], flesh, SKIN, jit=.09, name='lump')
def root(a, z, r=14): return V3((math.cos(a)*r, math.sin(a)*r*.85, z))
def way(a, r, z): return V3((math.cos(a)*r, math.sin(a)*r, z))
# six long legs with four bends each
for i, a in enumerate((.5, 1.55, 2.62, -.5, -1.55, -2.62)):
    s = 1 if i % 2 else -1; side = V3((-math.sin(a), math.cos(a), 0)); reach = 60+3*(i % 2)
    P = [root(a, 19)]+[way(a, r, z)+side*o*s for r, z, o in ((27, 24, 3), (33, 14, -3), (46, 23, 3), (52, 10, -2))]+[way(a, reach, .6)]
    A.line(P, [3.4, 2.4, 2.0, 1.7, 1.4, .9], pale, SKIN, n=6, floor=0, name='leg')
    for p, r in zip(P[1:5], (3.1, 2.7, 2.3, 1.9)): A.rock(p-V3((0, 0, r)), p+V3((0, 0, r)), r, pale, SKIN, n=6, name='joint')
    for t in (-1, 0, 1):
        g = math.atan2(P[5].y, P[5].x)+t*.75
        A.line([P[5], P[5]+V3((math.cos(g)*4.5, math.sin(g)*4.5, -.2))], [.8, .15], pale, SKIN, n=4, floor=0, name='toe')
# crooked legs that do not touch the ground
for i in range(11):
    a = 2*math.pi*(i+A.rng.uniform(-.3, .3))/11; side = V3((-math.sin(a), math.cos(a), 0)); k = A.rng.uniform(.5, .85)
    P = [root(a, A.rng.uniform(15, 22), 15)]+[way(a, 18+r*k, z)+side*A.rng.uniform(-5, 5) for r, z in ((6, 21), (9, 11), (17, 16), (19, 7))]
    A.line(P, [1.0, .75, .6, .4, .1], pale, SKIN, n=5, name='crooked')
    for p in P[1:4]: A.rock(p-V3((0, 0, .9)), p+V3((0, 0, .9)), .8, pale, SKIN, n=5, name='joint')
# eight feelers
for i, a in enumerate((.3, 1.1, 1.9, 2.8, -.2, -1.0, -1.9, -2.8)):
    side = V3((-math.sin(a), math.cos(a), 0)); P = [root(a, 14, 12)]
    for k in range(1, 9):
        t = k/8; P.append(way(a, 12+24*t, 13-9*math.sin(t*2.6)+2*t*(i % 3))+side*5*math.sin(t*7+i))
    A.line(P, [.9*(1-k/8)+.12 for k in range(9)], pale, SKIN, n=5, name='feeler')
# six little arms with three fingers
for i, a in enumerate((.35, -.45, 1.7, -1.65, 2.75, -2.62)):
    P = [root(a, 13.5, 13), way(a, 19, 7), way(a+.14, 24, 10), way(a+.02, 29, 6.5)]
    A.line(P, [1.2, .9, .7, .8], pale, SKIN, n=6, name='arm')
    d = (P[3]-P[2]).normalized(); u = d.orthogonal().normalized()
    for f in range(3):
        o = u*math.cos(f*2.1)+d.cross(u)*math.sin(f*2.1); m = P[3]+d*2+o*1.6
        A.line([P[3], m, m+d*1.9-o*.3], [.5, .36, .08], pale, SKIN, n=4, name='finger')
# six open tubes that leak gas, six stalks with a swollen end
for i, a in enumerate((.75, 1.3, 2.15, -2.3, -1.25, -.75)):
    m = way(a, 18, 11); e = way(a+.05, 22, 7)
    A.line([root(a, 16, 12), m, e], [1.7, 1.2, 2.1], pale, SKIN, n=8, name='tube')
    A.line([e, e+(e-m).normalized()*.5], [1.5, .2], lambda *a: DARK, SKIN, n=8, name='hole')
for i, a in enumerate((.95, 2.35, 3.1, -.1, -1.5, -2.05)):
    m = way(a+.1, 15+i % 3*3, 9); e = way(a, 17+i % 3*3, 3.6)
    A.line([root(a, 13, 10), m, e], [.8, .45, .4], pale, SKIN, n=5, name='stalk')
    A.rock(e-V3((0, 0, 2.4)), e+V3((0, 0, 1.2)), 2.0, lambda c, n: mix(FLESH, hexa('#a5766b'), .6), SKIN, n=8, prof=(.4, 1, 1.05, .8, .3), name='bulb')
A.save()
