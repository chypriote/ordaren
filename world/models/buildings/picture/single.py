# The buildings that stand in one place only, in the new style. python3 single.py <out folder> [name ...]
# The folder single holds the files. Meters, z up, front toward -y. The parts and the paint are in kit.py, houses.py and city.py.
import os, sys; sys.path.insert(0, os.environ.get('KIT', os.path.dirname(os.path.abspath(__file__))))
from city import *

# ---------- Campouvre: the army halls of Estevar. All of them have the same shell: 80 x 20 m, walls of 11 m and a stone roof
L, W, H, RISE = 80, 20, 11, 8.5
BAYS = [-35+10*k for k in range(8)]
GATES = (-15, 15)
AWNING = ('#9b4632', '#c49a4c', '#6f7d58')

def arch(x, y, w, h, side, mat, e=.06, n=6):
    'a flat opening with a round top, in a wall that looks to -y (side -1) or +y'
    r = w/2; Y = y+side*e; top = [V((x-r*math.cos(i/n*PI), Y, h-r+r*math.sin(i/n*PI))) for i in range(n+1)]
    pts = [V((x+r, Y, 0)), *top[::-1], V((x-r, Y, 0))]
    face(mat, pts[::side] if side < 0 else pts, (1, 1, 1))

def end_arch(x, w, h, side, mat, e=.06, n=6):
    'the same, in an end wall that looks to -x or +x'
    r = w/2; X = x+side*e; top = [V((X, -r*math.cos(i/n*PI), h-r+r*math.sin(i/n*PI))) for i in range(n+1)]
    pts = [V((X, -r, 0)), *top, V((X, r, 0))]
    face(mat, pts[::-1] if side > 0 else pts, (1, 1, 1))

def voussoir_ring(P, w, h, n=7, t=.8):
    'the stones around a gate'
    r = w/2; sp = h-r
    voussoirs(lambda x, y, e=0: P(x, sp+y, e), arch_points(r, 0, r, 8), 'cut', n, t, .2)

def stone_roof(n=8):
    'a vault of stone slabs in courses. Each course lies over the one below it. Moss grows low down, and people mended holes with what they had'
    arc = [V((0, -(W/2+.5)*math.cos(i/n*PI), H+RISE*math.sin(i/n*PI))) for i in range(n+1)]
    X0, X1 = -L/2-.4, L/2+.4
    for i in range(n):
        low, high = (arc[i], arc[i+1]) if i < n/2 else (arc[i+1], arc[i])     # the lower edge of the course
        out = (low+high)/2-V((0, 0, H-4)); out.x = 0; out.normalize()
        x = X0
        while x < X1-.01:
            w = rnd.uniform(1.8, 6.5); w = X1-x if X1-x-w < 1.8 else w
            mat, t = 'slate', rnd.choice(((.95, .95, .94), (.88, .89, .9), (.82, .83, .83), (.92, .89, .83), (.86, .84, .8)))
            k = rnd.random()
            if k < .13: mat, t = 'king', (.8, .78, .75)                        # a newer slab of pale stone
            elif k < .34 and min(i, n-1-i) < 2: t = (.76, .84, .62)            # moss, on the lower courses
            elif k < .39: t = (.7, .68, .65)                                     # a dark, wet slab
            lift = out*rnd.uniform(.16, .34)
            a, b = V((x+.03, low.y, low.z))+lift, V((x+w-.03, low.y, low.z))+lift
            c, d = V((x+w-.03, high.y, high.z))+out*.04, V((x+.03, high.y, high.z))+out*.04
            for p in (a, b): p.z += rnd.uniform(-.3, .3); p.y += rnd.uniform(-.12, .12)
            turn = i >= n/2
            face(mat, (b, a, d, c) if turn else (a, b, c, d), t, along=(1, 0, 0), u0=rnd.uniform(0, 15), v0=rnd.uniform(0, 2))
            e, f = a-lift, b-lift
            face(mat, (a, b, f, e) if turn else (b, a, e, f), tuple(.6*q for q in t), along=(1, 0, 0))
            x += w
    for x, i, w, h in ((-27, 1, 4.5, 2), (31, 5, 3.5, 1)):       # mended with thatch
        pts = [arc[i+j]+(arc[i+j]-V((0, 0, H-4))).normalized()*.5 for j in range(h+1)]
        for j in range(h):
            a, b = V((x+rnd.uniform(-.5, .5), pts[j].y, pts[j].z)), V((x+w+rnd.uniform(-.5, .5), pts[j].y, pts[j].z))
            c, d = V((x+w-rnd.uniform(0, 1), pts[j+1].y, pts[j+1].z)), V((x+rnd.uniform(0, 1), pts[j+1].y, pts[j+1].z))
            face('thatch', (a, b, c, d), mix(STRAW), along=(1, 0, 0), u0=rnd.uniform(0, 15))
    beam((X0, 0, H+RISE+.25), (X1, 0, H+RISE+.25), 1.1, .45, 'cut', t=(.9, .9, .9))

def army_shell():
    for s in (-1, 1):                               # the two long walls with their buttresses and high windows
        y = s*W/2
        o = V((-L/2, y, 0)) if s < 0 else V((L/2, y, 0)); u = V((-s, 0, 0))
        face('king', [o, o+u*L, o+u*L+V((0, 0, H)), o+V((0, 0, H))], tone(.9, 1), o, u)
        for k in range(9):
            x = -40+k*10; x = max(-L/2+.9, min(L/2-.9, x))
            box('king', (x, y+s*.8, 0), (2, 1.6, H-2), t=tone(.86, 1), skip=('bottom',))
            a = V((x-1, y+s*1.6, H-2)); b = V((x+1, y+s*1.6, H-2)); c = V((x+1, y, H)); d = V((x-1, y, H))
            face('cut', (a, b, c, d) if s < 0 else (b, a, d, c), tone(.88, 1))
            for p, q, r in ((a, d, V((x-1, y, H-2))), (b, V((x+1, y, H-2)), c)): face('king', (p, q, r) if s < 0 else (p, r, q), tone(.8, .9))
        for x in BAYS:
            pts = [V((x+a, y+s*.07, z)) for a, z in ((-1.2, 6.1), (1.2, 6.1), (1.2, 8.5), (0, 9.8), (-1.2, 8.5))]
            face('dark', pts if s < 0 else pts[::-1], (1, 1, 1))
            box('cut', (x, y+s*.25, 5.75), (3, .5, .35), t=tone(.9, 1), skip=('bottom',))
        box('cut', (0, y+s*.15, H-.35), (L+.4, .5, .6), t=tone(.88, 1))
    for s in (-1, 1):                               # the two ends: a gable with a round top, and one gate
        x = s*L/2; n = 8
        arc = [V((x, -(W/2)*math.cos(i/n*PI), H+RISE*math.sin(i/n*PI))) for i in range(n+1)]
        pts = [V((x, -W/2, 0)), V((x, W/2, 0)), *arc[::-1]]
        face('king', pts if s > 0 else pts[::-1], tone(.9, 1), V((x, 0, 0)), (0, s, 0))
        end_arch(x, 5.4, 8, s, 'dark')
        for i in range(n+1):
            p = V((x+s*.1, -(W/2+.3)*math.cos(i/n*PI), H+(RISE+.35)*math.sin(i/n*PI)))
            if i: beam(q, p, .8, .55, 'cut', up=(1, 0, 0), t=(.9, .9, .9))
            q = p
        disc = [V((x+s*.08, 2.2*math.cos(i/10*math.tau), 14.2+2.2*math.sin(i/10*math.tau))) for i in range(10)]
        face('dark', disc if s > 0 else disc[::-1], (1, 1, 1))
    stone_roof()

def awning(x, y, w, side, color, z=5.2):
    'a cloth on two poles before a door'
    y1 = y+side*3.6; a, b = V((x-w/2, y+side*.1, z)), V((x+w/2, y+side*.1, z)); c, d = V((x+w/2, y1, z-1.4)), V((x-w/2, y1, z-1.4))
    for i in range(4):
        p, q, r, s_ = a.lerp(b, i/4), a.lerp(b, (i+1)/4), d.lerp(c, (i+1)/4)-V((0, 0, rnd.uniform(0, .15))), d.lerp(c, i/4)-V((0, 0, rnd.uniform(0, .15)))
        for f in ((p, q, r, s_), (s_, r, q, p)): face(color, f, tone(.86, 1))
    for X in (x-w/2+.1, x+w/2-.1): beam((X, y1, 0), (X, y1, z-1.4), .16, .16, 'wood', up=(0, 1, 0))

def heap(x, y, r, h):
    'a heap of loose grain on the ground'
    loft('grain', [ring(x, y, r, 0, 9), ring(x, y, r*.62, h*.55, 9, rnd.random()), ring(x, y, .08, h, 9)], [0, .12, 0], t=(.86, 1))

def lean_house(x, y, w, side):
    'a small house against the hall, between two buttresses'
    d = 3.4; h = 2.7; Y = y+side*d
    walls(x, y+side*d/2, w, d, h, 'earth')
    a, b = V((x-w/2-.25, Y+side*.5, h-.15)), V((x+w/2+.25, Y+side*.5, h-.15)); c, e = V((x+w/2+.25, y, h+1.8)), V((x-w/2-.25, y, h+1.8))
    if side > 0: slope(b, a, e, c, .3, 'thatch', STRAW, 1.6)
    else: slope(a, b, c, e, .3, 'thatch', STRAW, 1.6)
    for X in (x-w/2, x+w/2):
        tri = [V((X, y, h)), V((X, Y, h)), V((X, y, h+1.7))]
        face('earth', tri if (X > x) == (side > 0) else tri[::-1], tone(.85, 1))
    door(x-w*.18, Y, 1.1, 2, z=0, side=side); box('dark', (x+w*.24, Y+side*.04, 1.1), (.9, .06, .8))

def grain_market():
    'the grain comes by the road and the river, and people sell it below the old vault'
    army_shell()
    for k, x in enumerate(GATES):
        for s in (-1, 1):
            y = s*W/2; arch(x, y, 5.4, 7.6, s, 'dark')
            P = at((0, y, 0), (-s, 0, 0))[0]
            voussoir_ring(lambda a, z, e=0, P=P, x=x, s=s: P(a - s*x, z, e), 5.4, 7.6)
            for a in (-1, 1): box('door', (x+a*3.25, y+s*.45, 0), (.25, 2.2, 5), Matrix.Rotation(a*s*.5, 3, 'Z'), tone(.8, 1), ('bottom',))
        awning(x, -W/2, 8.4, -1, AWNING[k])
        for i in range(7): sack(x-3.4+i*.62+rnd.uniform(-.1, .1), -W/2-2.4-rnd.uniform(0, .5))
        for i in range(4): sack(x-3.1+i*.62, -W/2-2.6, .6)
    heap(-5.6, -W/2-4, 2.1, 1.7); heap(5.2, -W/2-3.6, 1.6, 1.25); heap(24.5, -W/2-3.8, 1.8, 1.4)
    for i, (x, y) in enumerate(((-2, -13.2), (-1.2, -13.8), (1.8, -12.6), (2.5, -13.3), (28, -12), (28.7, -12.6), (-25, -12), (-24.2, -12.4), (-23.4, -12))): sack(x, y)
    for x, y in ((0, -14.6), (-27.5, -12.6)):       # a scale on three legs
        top = V((x, y, 3.2))
        for a in range(3): beam((x+1.3*math.cos(a*2.1), y+1.3*math.sin(a*2.1), 0), top, .14, .14, 'wood', up=(0, 0, 1))
        beam((x-1.2, y, 2.7), (x+1.2, y, 2.7), .1, .1, 'iron')
        for a in (-1.1, 1.1): beam((x+a, y, 2.7), (x+a, y, 1.5), .04, .04, 'iron', up=(0, 1, 0)); box('plank', (x+a, y, 1.4), (.9, .9, .1))
    for x in (-35, -25, 35): lean_house(x, -W/2-.1, 7.4, -1)
    for x in (-35, -5, 5, 25): lean_house(x, W/2+.1, 7.4, 1)
    for x in (-5, 25):                              # a beam with a rope lifts the sacks to a high door
        beam((x, -W/2+.3, 9.6), (x, -W/2-2, 9.6), .25, .3, 'wood'); beam((x, -W/2-1.8, 9.5), (x, -W/2-1.8, 3.2), .05, .05, 'rope', up=(0, 1, 0)); sack(x, -W/2-1.8, 2.5)

MAKE['grain'] = lambda: plain('#c9a84f', .09, 1.05)
MAKE['red'] = lambda: plain('#9b4632', .05, 1.05)
MAKE['ochre'] = lambda: plain('#c49a4c', .05, 1.05)
AWNING = ('red', 'ochre')
CAMPOUVRE = [*[n for n in VARAGNE if n != 'stone'], 'sack', 'rope', 'grain', 'red', 'ochre']
SINGLE = {'army-hall-grain-market': (grain_market, CAMPOUVRE)}

if __name__ == '__main__':
    for name in sys.argv[2:] or SINGLE:
        make, paints = SINGLE[name]
        img = start(','.join(paints), paints); rnd.seed(name); make()
        os.makedirs(sys.argv[1], exist_ok=True); save(os.path.abspath(os.path.join(sys.argv[1], name+'.glb')), img); shrink(os.path.join(sys.argv[1], name+'.glb'))
        print(name, sum(len(f[0])-2 for p in PARTS.values() for f in p), 'triangles')
    print('done')
