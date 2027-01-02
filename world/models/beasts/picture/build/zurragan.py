# Zurragan, the Storm carrier: nobody sees a body. A long storm, and legs of lightning that reach the ground.
# The storm cloud is a part of its own: hide the node "cloud" to see what is inside.
# blender --background --python zurragan.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastkit import *
A = Beast('zurragan', seed=31)
HOT, PALE, MID, DEEP = (hexa(h) for h in ('#f3f7ff', '#c8dcf2', '#7f9ec6', '#3b4664'))
CLOUD, CLOUD2, UNDER, RAIN = (hexa(h) for h in ('#454b57', '#6d7480', '#252a34', '#8c9db0'))
BOLT, SKY = ('wing', .12, 40), ('wrinkled', .25, 120)
V3 = Vector
def glow(t): return lambda c, n: mix(mix(PALE, HOT, A.rng.uniform(0, 1)), MID, t)
def bolt(a, b, steps, jag, r0, r1, color, forks, name='glow'):
    'a stroke of lightning from a to b: straight pieces with sharp turns, and thinner strokes that leave it'
    P = [a]
    for k in range(1, steps):
        P.append(a.lerp(b, k/steps+A.rng.uniform(-.35, .35)/steps)+V3((A.rng.uniform(-jag, jag), A.rng.uniform(-jag, jag), A.rng.uniform(-jag, jag)*.35)))
    P.append(b)
    for k, (p, q) in enumerate(zip(P, P[1:])):
        A.line([p, q], [r0+(r1-r0)*k/steps, r0+(r1-r0)*(k+1)/steps], color, BOLT, n=4, wob=0, jit=.03, name=name)
    for k in range(1, steps):
        if forks and A.rng.uniform() < .55:
            p = P[k]; out = V3((p.x, p.y, 0)).normalized()
            q = p+out*A.rng.uniform(15, 55)+V3((A.rng.uniform(-30, 30), A.rng.uniform(-30, 30), -A.rng.uniform(15, 60)))
            q.z = max(q.z, 4)
            bolt(p, q, 4, 9, (r0+(r1-r0)*k/steps)*.55, .15, glow(.45), forks-1, 'glow')
    return P
# no one heart: the strokes start along the body, which is long, and the legs stand in two rows under it
def heart(x): return V3((x, 0, 205-abs(x)*.05))
# ten great legs, five on each side
for sd in (1, -1):
    for i in range(5):
        x = -260+i*130+sd*22+A.rng.uniform(-18, 18); h = heart(x*.92)
        knee = V3((x+A.rng.uniform(-25, 35), sd*A.rng.uniform(70, 110), A.rng.uniform(150, 215)))
        foot = V3((x+A.rng.uniform(-40, 40), sd*A.rng.uniform(115, 180), 0))
        bolt(h+V3((0, sd*12, 0)), knee, 4, 11, 7.5, 5.2, glow(.1), 0)
        bolt(knee, foot, 8, 17, 5.2, 1.1, glow(0), 2)
        a = math.atan2(foot.y, foot.x)
        for k in range(5):
            b = a+2*math.pi*k/5; bolt(foot+V3((0, 0, 2)), foot+V3((math.cos(b)*A.rng.uniform(9, 24), math.sin(b)*A.rng.uniform(9, 24), .6)), 3, 4, 1.4, .1, glow(.3), 0, 'glow')
# the spine: a broken stroke from end to end, and thin strokes that hint at a shape
spine = [V3((-330+k*110, A.rng.uniform(-18, 18), 215+A.rng.uniform(-14, 18))) for k in range(7)]
for p, q in zip(spine, spine[1:]): bolt(p, q, 4, 10, 5, 4, glow(.3), 0)
for i in range(20):
    x = A.rng.uniform(-280, 280)
    bolt(heart(x)+V3((0, 0, A.rng.uniform(-10, 30))), V3((x+A.rng.uniform(-70, 70), A.rng.uniform(-110, 110), A.rng.uniform(95, 240))), 6, 13, 2.6, .2, glow(.65), 0, 'glow')
# the storm: a tall dark cell with a flat underside that spreads at the top
def cloud(c, n): return mix(mix(CLOUD, CLOUD2, n.z*.7+(c.z-280)/200), UNDER, -n.z+(240-c.z)/45)
def puff(x, y, z, r, flat=1.0, round_=False):
    'a round mass of the cloud'
    rings = [A.ring(V3((x, y, z+r*dz*flat)), V3((0, 0, 1)), V3((1, 0, 0)), r*q, r*q, 12, turn=.5*(k % 2), wob=.16)
             for k, (dz, q) in enumerate(((-.78, .2), (-.55, .72), (-.08, 1.04), (.4, .94), (.76, .6), (.96, .12)) if round_ else ((-.3, .35), (-.22, .85), (.08, 1.05), (.45, .9), (.74, .55), (.86, .12)))]
    A.skin(rings, cloud, SKY, jit=.06, name='cloud')
for k, (count, ring, z, r) in enumerate(((1, 0, 240, 105), (8, 130, 238, 72), (10, 212, 250, 52), (7, 90, 288, 88), (1, 0, 325, 100), (8, 145, 292, 66), (4, 70, 345, 64))):
    for i in range(count):
        a = 2*math.pi*(i+A.rng.uniform(-.25, .25))/count+k
        puff(math.cos(a)*ring*1.9, math.sin(a)*ring*.72, z+A.rng.uniform(-9, 12), r*A.rng.uniform(.85, 1.15), .9 if k < 3 else 1.0, k >= 3)
# the rain falls only below itself
for i in range(190):
    a = A.rng.uniform(0, 6.283); d = math.sqrt(A.rng.uniform())*215; p = V3((math.cos(a)*d*1.9, math.sin(a)*d*.72, A.rng.uniform(10, 200)))
    L = A.rng.uniform(16, 34); s = V3((.55, 0, 0))
    A.mesh([p-s, p+s, p+V3((L*.22, 0, L))], [(0, 1, 2)], lambda *a: RAIN, SKY, name='rain', closed=False)
# saved at a quarter size, so that the paint of its large surfaces fits in one image: big.py makes it large again
from mathutils import Matrix
for o in A.parts: o.data.transform(Matrix.Scale(.25, 4))
A.save()
