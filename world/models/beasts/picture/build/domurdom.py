# Domurdom: 110 m wide and 50 m high, six legs. The shell of Nico's first picture on the legs of the second.
# blender --background --python domurdom.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from beastkit import *
A = Beast('domurdom', seed=7)
STONE, DARK, WARM, LIGHT, GAP, MOSS = (hexa(h) for h in ('#6b665d', '#47423c', '#6c5a48', '#8a847a', '#2c2723', '#565a38'))
SHELL, SKIN = ('shell', .6, 34), ('shell', .45, 18)
def tone(base):
    return lambda c, n: mix(base, DARK, -n.z*.7+(14-c.z)/30)
# ---------- the shell: a dome of plates over a dark core
RX, RY, ZR, H = 45, 40, 23, 27          # half length, half width, height of the rim, height of the dome above the rim
def dome(th, ph, k=1.0):
    'th: around; ph: 0 at the top, 1 at the rim'
    a = ph*math.pi/2; r = math.sin(a)**.85
    return Vector((math.cos(th)*r*RX*k, math.sin(th)*r*RY*k, ZR+max(math.cos(a), 0)**.8*H*k))
A.skin([[dome(2*math.pi*i/24, ph, .95) for i in range(24)] for ph in (.03, .25, .5, .75, 1.0)]
       + [[Vector((p.x*.86, p.y*.86, ZR-7)) for p in [dome(2*math.pi*i/24, 1, .95) for i in range(24)]]]
       + [[Vector((p.x*.45, p.y*.45, ZR-11)) for p in [dome(2*math.pi*i/24, 1, .95) for i in range(24)]]],
       lambda c, n: mix(GAP, DARK, -n.z) if c.z > ZR-2 else mix(DARK, WARM, .35), SKIN, name='core')
def plate(t0, t1, p0, p1, lift):
    'a raised slab of the shell'
    base = mix(mix(STONE, LIGHT, A.rng.uniform(0, .7)), WARM, A.rng.uniform(0, .8))
    nt, np_ = 3, 2
    G = []
    for j in range(np_+1):
        row = []
        for i in range(nt+1):
            edge = i in (0, nt) or j in (0, np_)
            t = t0+(t1-t0)*i/nt+A.rng.uniform(-.02, .02); p = p0+(p1-p0)*j/np_+A.rng.uniform(-.012, .012)
            row.append(dome(t, max(p, .02), 1+lift+(0 if edge else .035)+A.rng.uniform(-.012, .012)))
        G.append(row)
    w = nt+1; V = [v for r in G for v in r]; F = []
    for j in range(np_):
        for i in range(nt):
            a = j*w+i; F += [(a, a+w, a+w+1), (a, a+w+1, a+1)]
    loop = [i for i in range(w)]+[j*w+nt for j in range(1, np_+1)]+[np_*w+i for i in range(nt-1, -1, -1)]+[j*w for j in range(np_-1, 0, -1)]
    base_i = len(V); V += [Vector((V[i].x*.93, V[i].y*.93, ZR+(V[i].z-ZR)*.93)) for i in loop]; m = len(loop)
    for k in range(m):
        F.append((loop[k], loop[(k+1) % m], base_i+(k+1) % m, base_i+k))
    def color(c, n):
        moss = c.z > ZR+H*.72 and math.sin(c.x*.23+1)*math.sin(c.y*.19)+math.sin((c.x+c.y)*.11) > .35
        return MOSS if moss and n.z > .6 and A.rng.uniform() < .65 else base
    A.mesh(V, F, color, SHELL, jit=.09, name='plate', closed=False)
for ring_, (p0, p1, count) in enumerate(((.02, .3, 3), (.31, .57, 7), (.58, .81, 10), (.82, 1.0, 15))):
    off = A.rng.uniform(0, 1)
    cut = [2*math.pi*(k+off+A.rng.uniform(-.22, .22))/count for k in range(count)]; cut.append(cut[0]+2*math.pi)
    for k in range(count):
        g = .011/(p0+.25)
        plate(cut[k]+g, cut[k+1]-g, p0+A.rng.uniform(-.015, .015), p1+A.rng.uniform(-.02, .01), .004*ring_+A.rng.uniform(-.015, .02))
# a rim of blunt points, as on the first picture
for k in range(26):
    t = 2*math.pi*(k+.5)/26; a = dome(t-.1, 1, .99); b = dome(t+.1, 1, .99); mid = dome(t, 1, 1.085)
    V = [a+Vector((0, 0, 2.2)), b+Vector((0, 0, 2.2)), b-Vector((0, 0, 3)), a-Vector((0, 0, 3)), Vector((mid.x, mid.y, ZR-1.5))]
    A.mesh(V, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 3, 2, 1)], lambda c, n: mix(WARM, STONE, n.z), SKIN, name='rim')
# ---------- the small low head
A.rock(Vector((36, 0, 19)), Vector((50, 0, 16)), 6.5, tone(STONE), SKIN, n=9, prof=(.8, 1.05, 1.1, .9, .55), name='head')
for sd in (1, -1):
    A.rock(Vector((46, sd*3, 14.5)), Vector((54, sd*2.4, 12)), 2.6, tone(WARM), SKIN, n=6, name='jaw')
# ---------- six legs: up to a high knee, down in rings to a foot like a hammer
for sd in (1, -1):
    for x, fx, fy in ((27, 42, 40), (0, 0, 44), (-27, -42, 40)):
        hip = Vector((x*.9, sd*24, 22)); knee = Vector(((x+fx)*.56, sd*(fy-3), 38)); ankle = Vector((fx*.98+0, sd*fy, 9))
        A.rock(hip, hip.lerp(knee, .55), 9, tone(DARK*1.15), SKIN, prof=(.8, 1, 1.1, 1, .85), name='hip')
        A.rock(hip.lerp(knee, .45), knee+(knee-hip).normalized()*3, 9.5, tone(STONE), SKIN, prof=(.8, 1, 1.1, 1, .8), name='thigh')
        A.rock(knee+(knee-hip).normalized()*5+Vector((0, 0, 7)), knee.lerp(ankle, .3), 8.4, tone(mix(STONE, LIGHT, .4)), SKIN, n=7, prof=(.12, .55, .9, 1.1, .75), name='knee')
        for a, b, r in ((.2, .45, 7.4), (.43, .68, 7.0), (.66, .9, 7.2)):
            A.rock(knee.lerp(ankle, a), knee.lerp(ankle, b+.05), r*1.05, tone(mix(STONE, WARM, A.rng.uniform(0, .45))), SKIN, n=7, prof=(.9, 1.0, 1.03, 1.08, .86), name='shin')
        A.rock(Vector((ankle.x, ankle.y, 10.5)), Vector((ankle.x*1.02, ankle.y*1.02, -.3)), 10, tone(mix(STONE, WARM, .4)), SKIN,
               n=10, prof=(.55, .8, 1.02, 1.05, .9), floor=0, name='foot')
A.save()
