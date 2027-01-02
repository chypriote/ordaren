# Zurragan, the Storm carrier: a torn body in a storm 540 m wide, and twelve limbs like forks of lightning.
# The storm cloud is a part of its own: hide the node "cloud" to see the body.
# blender --background --python zurragan.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastkit import *
A = Beast('zurragan', seed=17)
SLATE, NIGHT, MID, PALE, TIP = (hexa(h) for h in ('#3d4750', '#262b31', '#5c6b78', '#9db4c4', '#dce8ee'))
CLOUD, CLOUD2, UNDER = (hexa(h) for h in ('#6a717a', '#858b91', '#444a54'))
SHRED, SKY = ('wing', .3, 40), ('wrinkled', .2, 120)
V3 = Vector
def dark(c, n): return mix(NIGHT, SLATE, A.rng.uniform(0, 1.3))
# the body: an upright knot of ragged shreds
for x, y, z, r in ((0, 0, 150, 30), (6, -8, 185, 24), (-5, 7, 212, 19), (3, 0, 122, 21), (-10, 4, 165, 20)):
    A.rock(V3((x, y, z-r)), V3((x, y, z+r)), r*.8, dark, SHRED, n=11, prof=(.2, .85, 1.0, .8, .2), wob=.34, name='knot')
for i in range(230):
    z = A.rng.uniform(100, 232); a = A.rng.uniform(0, 6.283); d = V3((math.cos(a), math.sin(a), A.rng.uniform(-.7, .7))).normalized()
    rad = float(np.interp(z, (100, 150, 190, 232), (14, 30, 24, 8))); root = V3((0, 0, z))+d*rad*.55
    tip = root+d*A.rng.uniform(12, 36)+V3((A.rng.uniform(-9, 9), A.rng.uniform(-9, 9), A.rng.uniform(-14, 10)))
    side = d.orthogonal().normalized()*A.rng.uniform(3, 8); mid = root.lerp(tip, .5)
    A.mesh([root+side, root-side, tip, mid+d.cross(side).normalized()*2.5], [(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)], dark, SHRED, name='shred')
# twelve limbs, each one bent sharply some times, dark at the body and pale at the ground
def limb(c, n):
    t = min(1, max(0, (170-c.z)/170)) if c.z < 120 else .12
    r = math.hypot(c.x, c.y)/150; t = max(0, min(1, r*.75+(1-c.z/200)*.35))
    return mix(mix(NIGHT, MID, t*2), TIP, t*2-1)
def zig(pts, r0, r1, name='limb'):
    A.line(pts, [r0+(r1-r0)*k/(len(pts)-1) for k in range(len(pts))], limb, SHRED, n=5, jit=.07, wob=.16, floor=0, name=name)
for i in range(12):
    a = 2*math.pi*(i+A.rng.uniform(-.28, .28))/12; f = V3((math.cos(a), math.sin(a), 0)); side = V3((-f.y, f.x, 0))
    z0 = A.rng.uniform(125, 205); reach = A.rng.uniform(100, 165); high = z0+A.rng.uniform(-5, 55)
    P = [f*12+V3((0, 0, z0))]
    for k, (u, z) in enumerate(((.24, (z0+high)/2+14), (.34, high-6), (.56, high+4), (.66, high*.68), (.84, high*.52), (.84, high*.27), (1.0, 0))):
        P.append(f*reach*u+side*A.rng.uniform(-11, 11)+V3((0, 0, z+(A.rng.uniform(-9, 9) if z else -1))))
    zig(P, 7.5, .5)
    for k in (3, 5):
        if A.rng.uniform() < .8:
            p = P[k]; q = p+f*A.rng.uniform(8, 26)+side*A.rng.uniform(-28, 28)+V3((0, 0, A.rng.uniform(-18, 26)))
            zig([p, p.lerp(q, .45)+side*A.rng.uniform(-8, 8), q], 2.6, .25, name='fork')
# the storm: lumps with a flat dark underside, over the body
def cloud(c, n): return mix(mix(CLOUD, CLOUD2, n.z), UNDER, -n.z+(262-c.z)/30)
LUMPS = [(0, 0, 100)]+[(math.cos(i*.9)*120, math.sin(i*.9)*120, A.rng.uniform(72, 96)) for i in range(7)]+[(math.cos(i*.7+.3)*210, math.sin(i*.7+.3)*210, A.rng.uniform(44, 68)) for i in range(9)]
for x, y, r in LUMPS:
    z = 262+A.rng.uniform(-16, 22)
    rings = [A.ring(V3((x, y, z+r*dz)), V3((0, 0, 1)), V3((1, 0, 0)), r*q, r*q, 13, turn=.5*(k % 2), wob=.14) for k, (dz, q) in enumerate(((-.2, .4), (-.1, .9), (.24, 1.06), (.62, .78), (.9, .3)))]
    A.skin(rings, cloud, SKY, jit=.05, name='cloud')
# the shape inside the cloud is about 216 m wide, as on the page of the living beasts
from mathutils import Matrix
for o in A.parts:
    if not o.name.startswith('cloud'): o.data.transform(Matrix.Scale(.66, 4))
    else: o.data.transform(Matrix.Translation((0, 0, -95)))
A.save()
