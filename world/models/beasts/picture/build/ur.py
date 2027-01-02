# Ur, the Silence: 140 m long and 45 m high, six short legs, one mouth like a gate.
# blender --background --python ur.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastkit import *
A = Beast('ur', seed=11)
CREAM, BONE, SHADE, LIP = (hexa(h) for h in ('#d9cfb4', '#c9bb9b', '#a8997c', '#e4dcc4'))
THROAT = [hexa(h) for h in ('#8a7762', '#5c4c3f', '#43372f', '#2b231f', '#1a1514', '#0f0c0c')]
SKIN = ('wrinkled', .26, 34)
N = 30
def hide(c, n):
    k = mix(CREAM, BONE, .5+.5*math.sin(c.z*.32-c.x*.13+math.sin(c.y*.15)))
    return mix(k, SHADE, (10-c.z)/12-n.z*.5)
def ring(x, z, h, w, tilt=0, wob=.03, ridge=0, phase=0, gape=0):
    'an upright ring at x, middle height z, half height h, half width w; tilt: how far the top stands before the bottom; gape: how far the corners of the mouth go back'
    ax = Vector((1, 0, -tilt/max(h, 1e-6))).normalized(); u = Vector((tilt/max(h, 1e-6), 0, 1))
    u = u.normalized(); R = []; side = Vector((0, 1, 0)); length = math.hypot(h, tilt)
    for i in range(N):
        a = 2*math.pi*i/N; q = 1+A.rng.uniform(-wob, wob)+ridge*math.sin(11*a+phase)
        p = Vector((x, 0, z))+u*(math.cos(a)*length*q)+side*(math.sin(a)*w*q); p.x -= gape*math.sin(a)**2; R.append(p)
    return R
# the body: x, half height, half width, folds. The belly is on the ground.
BODY = [(-81, .4, .5, 0), (-76, 1.6, 3.2, .05), (-68, 3.0, 6.5, .09), (-56, 5.0, 10, .11), (-40, 8.0, 13.5, .11), (-24, 12, 16.5, .1),
        (-8, 16.5, 19, .085), (6, 20, 20.5, .065), (19, 22.4, 21.5, .045), (31, 22.8, 21.6, .03)]
rings = [ring(x, h*.98, h, w, wob=.04, ridge=r, phase=x*.06) for x, h, w, r in BODY]
# the front: the hood comes forward over the mouth, the lower lip lies on the ground
rings += [ring(39, 22.6, 22.6, 22.4, tilt=3, gape=4), ring(45, 22.3, 22.4, 22.4, tilt=5, gape=11), ring(49, 22.0, 21.4, 21.4, tilt=6, gape=17)]
A.skin(rings, hide, SKIN, floor=0, caps=(True, False), jit=.04, name='body')
# the lips, then the throat that goes far back
lip = [ring(49, 22.0, 21.4, 21.4, tilt=6, wob=0, gape=17), ring(52, 22.0, 20.8, 20.8, tilt=6.5, gape=17), ring(53, 22.0, 18.6, 18.4, tilt=6.5, gape=16.5), ring(51, 22.0, 17.0, 16.8, tilt=6, gape=16)]
A.skin(lip, lambda c, n: mix(LIP, SHADE, -n.x), SKIN, floor=.2, caps=(False, False), jit=.06, name='lip', closed=False)
steps = [(51, 17.0, 16.8, 6), (38, 16.6, 16.4, 5), (28, 15.2, 15.6, 4), (18, 13.2, 14, 3), (6, 10.6, 11.4, 2), (-6, 7.4, 8, 1), (-15, 3.4, 3.8, 0)]
for k, ((x0, h0, w0, t0), (x1, h1, w1, t1)) in enumerate(zip(steps, steps[1:])):
    seg = [ring(x0, 22.0-k*.5, h0, w0, tilt=t0, wob=.04, gape=16 if k == 0 else 0), ring((x0+x1)/2, 21.8-k*.5, (h0+h1)/2*.96, (w0+w1)/2*.96, tilt=(t0+t1)/2, wob=.07, gape=8 if k == 0 else 0), ring(x1, 21.5-k*.5, h1, w1, tilt=t1, wob=.04)]
    c = THROAT[k]
    A.skin(seg, lambda p, n, c=c: c, SKIN, floor=.4, caps=(False, k == len(steps)-2), jit=.1, name='throat', closed=False)
# ragged strands that hang from the upper lip
def at_lip(a, depth=0):
    h, w = 19.4, 19.2
    return Vector((52-depth+6*math.cos(a)-16.5*math.sin(a)**2, math.sin(a)*w, 22+math.cos(a)*h))
for k in range(46):
    a = -1.35+2.7*k/45+A.rng.uniform(-.03, .03); top = at_lip(a, A.rng.uniform(0, 2.5))
    length = A.rng.uniform(3, 9)+(A.rng.uniform(5, 12) if k % 5 == 0 else 0); length = min(length, top.z-3)
    r = A.rng.uniform(.45, 1.0)
    mid = top+Vector((A.rng.uniform(-.8, .8), A.rng.uniform(-.7, .7), -length*.5)); tip = mid+Vector((A.rng.uniform(-.6, .6), A.rng.uniform(-.6, .6), -length*.5))
    d = Vector((0, 0, -1))
    R = [A.ring(p, d, Vector((1, 0, 0)), q, q, 5) for p, q in ((top+Vector((0, 0, .8)), r*1.5), (mid, r*.7), (tip, r*.08))]
    A.skin(R, lambda c, n: mix(BONE, LIP, A.rng.uniform(0, 1)), SKIN, name='strand')
# six short thick legs
for sd in (1, -1):
    for x, y in ((28, 26), (11, 25.5), (-6, 22.5)):
        hip = Vector((x-2, sd*(y-6), 13)); knee = Vector((x+2.5, sd*(y+1), 8)); foot = Vector((x+1, sd*(y+.5), 0))
        A.rock(hip, knee, 5.4, hide, SKIN, n=8, wob=.09, name='thigh')
        A.rock(knee+Vector((0, 0, 1.5)), foot+Vector((0, 0, 1.5)), 4.4, hide, SKIN, n=8, wob=.09, floor=0, name='shin')
        A.rock(Vector((x+1.5, sd*(y+.5), 3)), Vector((x+2.5, sd*(y+1), -.2)), 5.6, hide, SKIN, n=9, prof=(.6, .9, 1.1, 1.0), floor=0, name='foot')
A.save()
