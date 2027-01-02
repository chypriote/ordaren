# Undamur, the Stilt walker: 150 m high, six hollow legs like towers. One leg is shorter.
# blender --background --python undamur.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastkit import *
A = Beast('undamur', seed=5)
BONE, PALE, GREY, DARK = (hexa(h) for h in ('#b9b09c', '#cfc7b2', '#99937f', '#4f4a40'))
TOWER, BODY = ('wrinkled', .22, 16), ('shell', .3, 14)
def stone(c, n): return mix(mix(BONE, PALE, .5+.5*math.sin(c.z*.09+c.x*.2)), GREY, -n.z+(12-c.z)/20)
V3 = Vector
for sd in (1, -1):
    for k, x in enumerate((24, 0, -24)):
        short = 3.5 if (sd, k) == (-1, 2) else 0
        top = V3((x*.82, sd*17, 136)); foot = V3((x*1.12+A.rng.uniform(-2, 2), sd*(27 if k == 1 else 24), 4+short))
        knot = foot.lerp(top, .7)
        A.line([foot, foot.lerp(knot, .06), foot.lerp(knot, .35), foot.lerp(knot, .7), knot], [4.6, 3.3, 2.7, 2.2, 1.9], stone, TOWER, n=8, wob=.09, name='leg')
        A.line([knot, knot.lerp(top, .5), top], [1.9, 1.6, 2.0], stone, TOWER, n=8, wob=.07, name='leg')
        A.rock(knot-V3((0, 0, 4)), knot+V3((0, 0, 4)), 3.9, stone, TOWER, n=8, prof=(.45, .9, 1.05, .9, .45), name='knot')
        A.rock(top-V3((0, 0, 3)), top+V3((0, 0, 3.5)), 3.3, stone, TOWER, n=8, name='hip')
        A.rock(V3((foot.x, foot.y, short-.4)), V3((foot.x, foot.y, short+9)), 6.4, stone, TOWER, n=9, prof=(.7, 1.05, 1.0, .72, .45), floor=short and None or 0, name='foot')
        for a in (0, 2.1, 4.2):
            p = V3((foot.x+math.cos(a)*4.6, foot.y+math.sin(a)*4.6, short+1.8))
            A.rock(p-V3((0, 0, 2.2)), p+V3((0, 0, 2.2)), 2.4, stone, TOWER, n=6, floor=0 if not short else None, name='toe')
# the small shrunken body, high in the clouds
def shell(c, n): return mix(mix(BONE, PALE, .5+.5*math.sin(c.x*.3+c.y*.4)), DARK, -n.z*.8)
R = [A.ring(V3((x, 0, z)), V3((1, 0, 0)), V3((0, 0, 1)), h, w, 16, wob=.1) for x, z, h, w in
     ((-30, 139, .6, .8), (-23, 140, 3.5, 11), (-12, 142, 7, 18), (0, 143, 8.5, 19), (11, 142.5, 7.5, 18), (21, 141, 5, 13), (27, 139.5, 3, 6), (30, 138, .6, 1))]
A.skin(R, shell, BODY, jit=.09, name='body')
for i in range(34):
    a = 2*math.pi*(i+A.rng.uniform(-.3, .3))/34; base = V3((math.cos(a)*24, math.sin(a)*17.5, 139.5))
    tip = base+V3((math.cos(a)*A.rng.uniform(3, 8), math.sin(a)*A.rng.uniform(3, 8), A.rng.uniform(-2.5, 2)))
    A.line([base-V3((math.cos(a)*4, math.sin(a)*4, 0)), tip], [1.6, .1], shell, BODY, n=4, name='fringe')
# the throat that drinks storms hangs down and turns its open snout up
T = [V3(p) for p in ((16, 0, 137), (22, 0, 128), (24, 0, 119), (23.5, 0, 110), (26, 0, 104), (30, 0, 104.5), (32, 0, 108))]
A.line(T, [4.8, 3.6, 2.4, 1.6, 1.3, 1.5, 2.6], shell, BODY, n=8, name='throat')
A.line([V3((31.9, 0, 107.7)), V3((32.9, 0, 109.4))], [1.9, .3], lambda *a: DARK*.35, BODY, n=8, name='mouth')
A.save()
