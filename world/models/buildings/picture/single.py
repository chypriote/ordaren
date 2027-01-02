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
    'a vault of stone slabs in courses. Each course lies over the one below it. Moss grows low down, where water runs down'
    arc = [V((0, -(W/2+.5)*math.cos(i/n*PI), H+RISE*math.sin(i/n*PI))) for i in range(n+1)]
    X0, X1 = -L/2-.4, L/2+.4
    for i in range(n):
        low, high = (arc[i], arc[i+1]) if i < n/2 else (arc[i+1], arc[i])     # the lower edge of the course
        out = (low+high)/2-V((0, 0, H-4)); out.x = 0; out.normalize()
        x = X0
        while x < X1-.01:
            w = rnd.uniform(1.8, 6.5); w = X1-x if X1-x-w < 1.8 else w
            mat, t = 'slate', rnd.choice(((.93, .93, .92), (.89, .9, .9), (.85, .85, .85), (.9, .89, .86)))
            if min(i, n-1-i) < 1 and rnd.random() < .18: t = (.82, .85, .77)      # a little moss, on the lowest course
            lift = out*rnd.uniform(.14, .24)
            a, b = V((x+.03, low.y, low.z))+lift, V((x+w-.03, low.y, low.z))+lift
            c, d = V((x+w-.03, high.y, high.z))+out*.04, V((x+.03, high.y, high.z))+out*.04
            for p in (a, b): p.z += rnd.uniform(-.14, .14); p.y += rnd.uniform(-.05, .05)
            turn = i >= n/2
            face(mat, (b, a, d, c) if turn else (a, b, c, d), t, along=(1, 0, 0), u0=rnd.uniform(0, 15), v0=rnd.uniform(0, 2))
            e, f = a-lift, b-lift
            face(mat, (a, b, f, e) if turn else (b, a, e, f), tuple(.6*q for q in t), along=(1, 0, 0))
            x += w
    beam((X0, 0, H+RISE+.25), (X1, 0, H+RISE+.25), 1.1, .45, 'cut', t=(.9, .9, .9))

def army_shell(roof=True):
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
        pts = [V((x, -W/2, 0)), V((x, W/2, 0)), *(arc[::-1] if roof else [V((x, W/2, H+3.4)), V((x, 4, H+2.2)), V((x, 1, H+4.6)), V((x, -5, H+1.2)), V((x, -W/2, H+2.6))])]
        face('king', pts if s > 0 else pts[::-1], tone(.9, 1), V((x, 0, 0)), (0, s, 0))
        end_arch(x, 5.4, 8, s, 'dark')
        for i in range(n+1 if roof else 0):
            p = V((x+s*.1, -(W/2+.3)*math.cos(i/n*PI), H+(RISE+.35)*math.sin(i/n*PI)))
            if i: beam(q, p, .8, .55, 'cut', up=(1, 0, 0), t=(.9, .9, .9))
            q = p
        disc = [V((x+s*.08, 2.2*math.cos(i/10*math.tau), 14.2+2.2*math.sin(i/10*math.tau))) for i in range(10)]
        if roof: face('dark', disc if s > 0 else disc[::-1], (1, 1, 1))
    if roof: stone_roof()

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


def gates_open(side_list=(-1, 1), mat='dark'):
    for x in GATES:
        for s in side_list:
            y = s*W/2; arch(x, y, 5.4, 7.6, s, mat)
            P = at((0, y, 0), (-s, 0, 0))[0]
            voussoir_ring(lambda a, z, e=0, P=P, x=x, s=s: P(a - s*x, z, e), 5.4, 7.6)

def roof_z(y): return H+RISE*math.sqrt(max(0, 1-(y/(W/2+.5))**2))

def sleeping_hall():
    'caravans stop here: fires below the roof, washing, and a stair to the beds above'
    army_shell(); gates_open()
    for x, y in ((-31, -3), (-18, 3.5), (-2, -3.5), (13, 3), (29, -2.5)):      # smoke holes of the fires
        z = roof_z(y); box('king', (x, y, z-.6), (1.5, 1.5, 2.3), t=tone(.82, .95), skip=('bottom',)); box('cut', (x, y, z+1.7), (1.9, 1.9, .3)); box('dark', (x, y, z+2.0), (.9, .9, .05), t=(1, 1, 1))
    for s in (-1, 1):
        for x in BAYS:                              # warm light behind the windows
            pts = [V((x+a, s*W/2+s*.09, z)) for a, z in ((-.7, 6.4), (.7, 6.4), (.7, 8.2), (-.7, 8.2))]
            if rnd.random() < .6: face('lit', pts if s < 0 else pts[::-1], (.9, .9, .9))
    for x0, x1 in ((-34, -26), (-8, 0), (22, 32)):  # washing on lines
        for X in (x0, x1): beam((X, -W/2-4.5, 0), (X, -W/2-4.5, 3.4), .18, .18, 'wood', up=(0, 1, 0))
        beam((x0, -W/2-4.5, 3.3), (x1, -W/2-4.5, 3.3), .06, .06, 'rope')
        x = x0+.5
        while x < x1-1.2:
            w = rnd.uniform(.8, 1.4); h = rnd.uniform(1, 1.9); c = rnd.choice(('red', 'ochre', 'sack'))
            q = [V((x, -W/2-4.5, 3.3)), V((x+w, -W/2-4.5, 3.3)), V((x+w, -W/2-4.3, 3.3-h)), V((x, -W/2-4.3, 3.3-h))]
            face(c, q[::-1], tone(.85, 1)); face(c, q, tone(.85, 1)); x += w+.3
    for i in range(14): box('cut', (41.2, -8.6+i*.75, 0), (2.2, .78, (i+1)*.42), t=tone(.84, 1), skip=('bottom',))      # the stair at the end
    box('cut', (41.2, 2.4, 5.6), (2.2, 2.4, .35)); box('dark', (40.08, 2.4, 5.95), (.1, 1.3, 2.3), t=(1, 1, 1)); box('cut', (40.3, 2.4, 8.35), (.5, 1.9, .35))
    for x in (-35, 5, 35): lean_house(x, W/2+.1, 7.4, 1)
    lean_house(5, -W/2-.1, 7.4, -1)
    for x in (-24, 10, 16):                          # benches, casks and bedding
        box('wood', (x, -W/2-2.4, .45), (3, .8, .18)); [box('wood', (x+a, -W/2-2.4, 0), (.18, .7, .45)) for a in (-1.3, 1.3)]
        for i in range(3): cask(x+2.2+i*.75, -W/2-2+rnd.uniform(-.2, .2))
    loft('stone' if 'stone' in BAND else 'king', [ring(36, -W/2-5, 1.2, 0, 10), ring(36, -W/2-5, 1.15, 1, 10)], 0, top=False); face('dark', ring(36, -W/2-5, .95, .8, 10), (1, 1, 1))
    for a in (-1.2, 1.2): beam((36+a, -W/2-5, 0), (36+a, -W/2-5, 2.6), .18, .18, 'wood', up=(0, 1, 0))
    beam((34.7, -W/2-5, 2.5), (37.3, -W/2-5, 2.5), .18, .18, 'wood')

def bank():
    'traders keep their coins here: the gates are walled up to one low door, and bars close the windows'
    army_shell()
    for x in GATES:
        for s in (-1, 1):
            y = s*W/2; arch(x, y, 5.4, 7.6, s, 'earth', .1)
            P = at((0, y, 0), (-s, 0, 0))[0]
            voussoir_ring(lambda a, z, e=0, P=P, x=x, s=s: P(a - s*x, z, e), 5.4, 7.6)
    for x in GATES:                                  # the one low door of each gate
        arch(x, -W/2, 2.2, 3.4, -1, 'dark', .16)
        for a in (-1.35, 1.35): box('cut', (x+a, -W/2-.35, 0), (.5, .5, 3), t=tone(.86, 1))
        box('cut', (x, -W/2-.35, 3.4), (3.6, .55, .5)); box('iron', (x+.75, -W/2-.25, 0), (.7, .12, 3))
    for s in (-1, 1):
        for x in BAYS:
            y = s*W/2+s*.18
            for a in (-.7, 0, .7): beam((x+a, y, 6.1), (x+a, y, 9.2 if a == 0 else 8.6), .14, .14, 'iron', up=(0, 1, 0))
            beam((x-1.2, y, 7.3), (x+1.2, y, 7.3), .14, .14, 'iron')
    for x in (-19, -11, 11, 19):                     # a low wall before the doors, so that one person at a time goes in
        walls(x, -W/2-3.6, 1, 4.4, 1.3, 'king'); box('cut', (x, -W/2-3.6, 1.3), (1.3, 4.6, .25))
    for x in (-27, 2, 27):                           # stone counters
        box('king', (x, -W/2-3, 0), (3.4, 1.1, 1), t=tone(.88, 1)); box('cut', (x, -W/2-3, 1), (3.7, 1.35, .22))
        box('wood', (x-.8, -W/2-3, 1.22), (.9, .6, .5)); box('iron', (x-.8, -W/2-3, 1.72), (.95, .65, .12))
    for x in (-6, 6):                                # the watch beside the middle
        walls(x, -W/2-2.4, 2.6, 2.4, 3, 'king'); hip(x, -W/2-2.4, 2.6, 2.4, 3, 1.3, .4, th=.25, mat='slate', color=GREYROOF); box('dark', (x, -W/2-3.65, 0), (1, .06, 2.1), t=(1, 1, 1))

def hall_without_roof():
    'the vault fell long ago. People built houses on the old floor, on top of the walls'
    army_shell(False); gates_open()
    face('earth', [V((-L/2, -W/2, H)), V((L/2, -W/2, H)), V((L/2, W/2, H)), V((-L/2, W/2, H))], tone(.8, .95))
    for s in (-1, 1):                                # what is left of the foot of the vault
        x = -L/2+.7
        while x < L/2-1:
            w = rnd.uniform(2.4, 4.4); w = min(w, L/2-.7-x)
            if rnd.random() < .8: box('king', (x+w/2, s*(W/2-.65), H), (w-.05, 1.3, rnd.uniform(.6, 3.4)), t=tone(.84, 1), skip=('bottom',))
            x += w
    for k, x in enumerate((-33, -24.5, -15, -6, 3.5, 12, 21.5, 31)):
        y = (-1 if k % 2 else 1)*rnd.uniform(.5, 2.5); w = rnd.uniform(5.6, 7.4); d = rnd.uniform(4.8, 6); h = 2.7
        walls(x, y, w, d, h, 'earth', H); gables(x, y, w+.4, d, H+h, 1.9, 'earth', 'thatch', STRAW, over=.45, th=.3, cell=1.7)
        door(x-1, y-d/2, 1.1, 1.9, z=H); box('dark', (x+1.4, y-d/2-.04, H+1), (.9, .06, .8))
    for i in range(16): box('cut', (41.2, -9+i*.7, 0), (2.2, .73, (i+1)*H/16), t=tone(.84, 1), skip=('bottom',))
    box('cut', (40.6, 3, H-.3), (3.2, 2.4, .35))
    for x in (-35, -25, 5, 35): lean_house(x, -W/2-.1, 7.4, -1)
    for x in (-5, 25): lean_house(x, W/2+.1, 7.4, 1)

# ---------- Campouvre: the bridge of the kings, 410 m long with two floors, and what is left of the giant king
# It goes along x. y is to the other shore here (the code model has z to the front, so y = -z there)
def Q(x, y, z): return V((x, -z, y))                       # from the measures of the code model: height y, z to the front
def flat(mat, pts, out, t=None, **k):
    'a face that looks the way of out'
    p = [V(q) for q in pts]; n = (p[1]-p[0]).cross(p[-1]-p[0])
    face(mat, p if n.dot(V(out)) >= 0 else p[::-1], t or tone(.86, 1), **k)
def block(mat, x, y, z, w, h, d, ry=0, t=None): box(mat, Q(x, y, z), (w, d, h), Matrix.Rotation(ry, 3, 'Z'), t or tone(.86, 1), ('bottom',))

def bridge_arches(piers, wide, deck, foot, spring, top, base, n=8, cut=True):
    'piers with arches between them. deck(x): the height of the road'
    for x in piers:
        h = deck(x); block('king', x, base, 0, foot, h-base-1, wide, t=rnd.choice(((1, .98, .94), (.9, .87, .82), (.82, .8, .77), (.95, .9, .82))))
        if cut:                                             # the sharp front and back of a pier, that parts the water
            for s in (-1, 1):
                z = s*wide/2; tipz = z+s*foot*.8; q = min(h-3, 9)
                for a in (-1, 1):
                    flat('king', [Q(x+a*foot/2, base, z), Q(x, base, tipz), Q(x, q, tipz), Q(x+a*foot/2, q, z)], (a, -s, 0))
                    flat('cut', [Q(x+a*foot/2, q, z), Q(x, q, tipz), Q(x, q+3, z)], (a, -s, 1))
    for i in range(len(piers)-1):
        a, b = piers[i]+foot/2, piers[i+1]-foot/2; c, r = (a+b)/2, (b-a)/2; crown = deck(c)-top; low = min(spring, crown-1)
        f = lambda x: low+(crown-low)*math.sqrt(max(0, 1-((x-c)/r)**2))
        xs = [c-r*math.cos(k/n*PI) for k in range(n+1)]
        own = rnd.choice(((1, .98, .94), (.9, .87, .82), (.83, .81, .78), (.96, .9, .81), (.88, .88, .86)))
        for x0, x1 in zip(xs, xs[1:]):
            u, v = min(f(x0), deck(x0)-.6), min(f(x1), deck(x1)-.6)
            for s in (-1, 1):
                z = s*wide/2
                flat('king', [Q(x0, u, z), Q(x1, v, z), Q(x1, deck(x1), z), Q(x0, deck(x0), z)], (0, -s, 0), tuple(q*rnd.uniform(.95, 1) for q in own), o=Q(0, 0, z), along=(1, 0, 0))
                w = s*(wide/2+.3); flat('cut', [Q(x0, u, w), Q(x1, v, w), Q(x1, v+1.2, w), Q(x0, u+1.2, w)], (0, -s, 0), tone(.88, 1))
            flat('king', [Q(x0, u, -wide/2-.3), Q(x1, v, -wide/2-.3), Q(x1, v, wide/2+.3), Q(x0, u, wide/2+.3)], (0, 0, -1), (.62, .6, .58))

def rail(x0, x1, z, deck, h=1.4, t=.8, step=24, gap=lambda x: False):
    x = x0
    while x < x1-.1:
        y = min(x1, x+step); p, q = deck(x), deck(y)
        if not gap(x):
            tn = tone(.84, 1)
            for s in (-1, 1): flat('king', [Q(x, p, z+s*t/2), Q(y, q, z+s*t/2), Q(y, q+h, z+s*t/2), Q(x, p+h, z+s*t/2)], (0, -s, 0), tn)
            flat('cut', [Q(x, p+h, z-t/2), Q(y, q+h, z-t/2), Q(y, q+h, z+t/2), Q(x, p+h, z+t/2)], (0, 0, 1))
            for X, Y, s in ((x, p, -1), (y, q, 1)): flat('king', [Q(X, Y, z-t/2), Q(X, Y, z+t/2), Q(X, Y+h, z+t/2), Q(X, Y+h, z-t/2)], (s, 0, 0), tn)
        x = y

STATUE = (.84, 1)
def figure(x, y, z, h, ry, part=1, king=False, pose=0):
    'a knight of the guard or a king, of stone. part: 1 whole, 2 without a head, 4 only the feet. It looks to +z of the code model'
    s = h/10; M = Matrix.Rotation(ry, 3, 'Z'); o = Q(x, y, z)
    P = lambda a, b, c: o+M @ V((a*s, -c*s, b*s))            # a: to the side, b: up, c: to the front
    def tub(rings, n=6, m='cut', top=False): loft(m, [[P(a*math.cos((i+.5)/n*math.tau), b, -c*math.sin((i+.5)/n*math.tau)+dz) for i in range(n)] for a, b, c, dz in rings], 0, t=STATUE, top=top, tri=False)
    limb = lambda p, q, w: beam(P(*p), P(*q), w*s, w*s, 'cut', up=(0, 0, 1) if abs(q[1]-p[1]) < abs(q[0]-p[0])+abs(q[2]-p[2]) else M @ V((0, 1, 0)), t=tone(*STATUE), ends=False)
    if king:
        if part == 4:
            for q in (-1, 1): block_at = P(q*1.1, .4, .2); box('cut', P(q*1.1, 0, .2), (1.1*s, 2.2*s, .8*s), M, tone(*STATUE), ('bottom',))
            return
        tub(((2.2, 0, 2.0, 0), (1.35, 5.2, 1.2, 0)), 12)
        for i in range(0, 12, 2): a = i/12*math.tau; limb((2.15*math.cos(a), .1, 1.95*math.sin(a)), (1.35*math.cos(a), 5.1, 1.2*math.sin(a)), .3)
    else:
        for q in (-1, 1):
            box('cut', P(q*.75, 0, .3), (.9*s, 1.7*s, .5*s), M, tone(*STATUE), ('bottom',))
            if part != 4: tub(((.46, .3, .46, 0), (.6, 2.7, .6, 0), (.5, 4.2, .5, 0)), 5) if q < 0 else None
        if part == 4:
            for q in (-1, 1): box('cut', P(q*.75, .5, 0), (.8*s, .8*s, 1.3*s), M, tone(*STATUE), ('bottom',))
            return
        box('cut', P(.65, .3, 0), (.95*s, .95*s, 3.9*s), M, tone(*STATUE), ('bottom',))
        tub(((1.5, 3.9, 1.2, 0), (1.0, 5.3, .8, 0)), 6)
        flat('cut', [P(-1.3, 6.9, -.7), P(1.3, 6.9, -.7), P(1.8, .4, -1.5), P(-1.8, .4, -1.5)], M @ V((0, 1, 0)), tone(.74, .9))
    tub(((.95, 5.2, .75, 0), (1.35, 7, 1.0, 0), (.55, 7.6, .55, 0)), 6)
    for q in (-1, 1):
        if pose == 1 and q > 0: limb((1.55, 6.9, 0), (2.3, 6.3, .8), .8); limb((2.3, 6.3, .8), (2.4, 8.8, 1.5), .65)                     # one hand up
        elif pose == 2: limb((q*1.55, 6.9, 0), (q*1.6, 5.2, .6), .8); limb((q*1.6, 5.2, .6), (q*.4, 5.6, 2.1), .65)                      # both hands hold a bowl
        else: limb((q*1.55, 6.9, 0), (q*1.65, 5.0, .5), .8); limb((q*1.65, 5.0, .5), (q*.2, 4.7, 1.75), .65)                             # both hands on the sword
    if pose == 2: tub(((.5, 5.4, .5, 2.2), (1.05, 6.1, 1.05, 2.2)), 7)
    else: limb((0, .2, 1.85), (0, 4.5, 1.85), .55); limb((-1.05, 4.45, 1.85), (1.05, 4.45, 1.85), .32); limb((0, 4.5, 1.85), (0, 5.9, 1.85), .3)
    if part == 1:
        tub(((.6, 7.4, .6, 0), (.78, 8.3, .78, .05), (.55, 9.3, .55, 0)), 7)
        box('cut', P(0, 8.0, .72), (.2*s, .22*s, .6*s), M, tone(*STATUE))
        if king:
            tub(((.9, 9.0, .9, 0), (.95, 9.35, .95, 0)), 8)
            for i in range(9 if pose != 1 else 6):
                a = i/(9 if pose != 1 else 6)*math.tau; limb((.85*math.cos(a), 9.3, .85*math.sin(a)), (1.25*math.cos(a), 10.4, 1.25*math.sin(a)), .18)
        else: box('cut', P(0, 8.9, -.1), (.14*s, 1.5*s, .8*s), M, tone(*STATUE), ('bottom',)); box('dark', P(0, 8.35, .76), (.8*s, .06*s, .12*s), M, (1, 1, 1))

def giant_head(x, y, z, s, ry):
    M = Matrix.Rotation(ry, 3, 'Z'); o = Q(x, y, z); P = lambda a, b, c: o+M @ V((a*s, -c*s, b*s))
    n = 14; rings = [(.55, -.9), (.62, -.3), (.86, .45), (.84, 1.1), (.9, 1.3), (.6, 1.9), (.12, 2.1)]
    loft('cut', [[P(r*math.cos(i/n*math.tau), b, -r*math.sin(i/n*math.tau)) for i in range(n)] for r, b in rings], .06*s, t=STATUE)
    box('cut', P(0, .3, .88), (.24*s, .36*s, .55*s), M, tone(*STATUE)); box('cut', P(0, .8, .8), (1.15*s, .3*s, .18*s), M, tone(*STATUE))
    for q in (-1, 1): box('dark', P(q*.32, .58, .86), (.26*s, .05*s, .1*s), M, (1, 1, 1))
    box('dark', P(0, .06, .8), (.44*s, .05*s, .07*s), M, (1, 1, 1))
    for i in range(-2, 3): beam(P(i*.2, 0, .7), P(i*.14, -.75, .7), .15*s, .15*s, 'cut', up=M @ V((0, 1, 0)), t=tone(.8, .95))
    loft('cut', [[P(r*math.cos(i/n*math.tau), b, -r*math.sin(i/n*math.tau)) for i in range(n)] for r, b in ((.97, 1.05), (1.0, 1.4))], 0, t=(.9, 1), top=False)
    for i in range(11):                                      # the rays of Estevar
        a = i/11*math.tau; beam(P(.95*math.cos(a), 1.35, .95*math.sin(a)), P(1.35*math.cos(a), 2.15, 1.35*math.sin(a)), .16*s, .16*s, 'cut', up=M @ V((0, 1, 0)), t=tone(.9, 1), taper=.25)

def legs():
    'the giant looks to the other shore: his legs stand on both sides of the road, in a robe'
    for s in (-1, 1):
        zc = -s*24.5; top = 44                               # the leg on the side s
        block('king', 3, 13, zc, 26, 5, 17); block('cut', 3, 17.4, zc, 27, 1, 18)
        R_ = lambda y: 7.7-y*.02; lean = lambda y: s*y*.4    # the legs come together above
        n = 18; rings = []
        for k in range(8):
            y = 5+k*(top-5)/7
            rings.append([V((R_(y)*(.86 if i % 2 else 1.05)*math.cos(i/n*math.tau)*.92, -(zc+lean(y))+R_(y)*(.86 if i % 2 else 1.05)*math.sin(i/n*math.tau), 13+y)) for i in range(n)])
        loft('cut', rings, .18, t=(.8, 1), top=True, tri=False)
        for i in range(5):                                   # the toes, that look out below the robe
            block('cut', 12, 18.2, zc-5.6+i*2.8, 7, 2.4-abs(i-1.6)*.2, 2.6); block('cut', 15.4, 18.2, zc-5.6+i*2.8, 2, 1.8, 2.2, .5)
        block('cut', 7, 18.2, zc, 8, 4, 14)
    n = 28                                                   # the hips. The rest fell
    ell = lambda i, y, k: V((math.sin(i/n*math.tau)*8.4*k*(.93 if i % 2 else 1.03), -math.cos(i/n*math.tau)*14*k*(.93 if i % 2 else 1.03), 13+y))
    broken = lambda i: 57+((i % n)*5 % 9)*.8-5*math.cos((i % n)/n*math.tau-.6)
    loft('cut', [[ell(i, y+(i % 2 if y == 36 else 0), k) for i in range(n)] for y, k in ((36, 1.02), (46, 1.03))], 0, t=(.8, 1), top=False, tri=False)
    for i in range(n): flat('cut', [ell(i, 46, 1.03), ell(i+1, 46, 1.03), ell(i+1, broken(i+1), .86), ell(i, broken(i), .86)], ell(i+.5, 0, 1)-V((0, 0, 13)), tone(.8, 1))
    flat('cut', [ell(i, 36, 1.0) for i in range(n)], (0, 0, -1), (.6, .58, .55)); flat('cut', [ell(i, 45.6, .86) for i in range(n)], (0, 0, 1), (.7, .68, .64))
    for i in range(n): beam(ell(i, 45.4, 1.07), ell(i+1, 45.4, 1.07), 1.3, 1.3, 'cut', t=tone(.9, 1), ends=False)
    for i in range(12): box('cut', (-4+rnd.random()*8, -9+rnd.random()*18, 58), (4+rnd.random()*4, 4+rnd.random()*5, 5+rnd.random()*6), Matrix.Rotation(rnd.random(), 3, 'Z'), tone(.75, 1), ('bottom',))

def tower_front(s):
    'the face that people see first: a tall open gate with a king on each side, the rays of Estevar and an open gallery'
    X = s*163
    P = lambda out, y, z: Q(X+s*out, y, z)
    look = (s, 0, 0)
    def panel(out, pts, mat='dark', t=(1, 1, 1)): flat(mat, [P(out, y, z) for z, y in pts], look, t)
    def bar_(x0, x1, y0, y1, z0, z1, mat='cut', t=None): block(mat, X+s*(x0+x1)/2, y0, (z0+z1)/2, x1-x0, y1-y0, z1-z0, t=t or tone(.9, 1))
    arc = lambda r, y, n=8: [(-r*math.cos(i/n*PI), y+r*math.sin(i/n*PI)) for i in range(n+1)]
    r, sp = 4.6, 17.5
    panel(7.2, [(-r, 8), (r, 8), *arc(r, sp)[::-1]])                                  # the dark inside of the gate
    for z in (-1, 1): bar_(6.3, 8.2, 7.6, sp, z*r-.8*(z < 0), z*r+.8*(z > 0), 'king', (1, .98, .94))
    for (a, b), (c, d) in zip(arc(r+.6, sp), arc(r+.6, sp)[1:]):                      # the stones of the arch, proud of the wall
        beam(P(7.7, b, a), P(7.7, d, c), 1.2, 1.1, 'cut', up=(s, 0, 0), t=tone(.9, 1))
    for z in (-2.3, 2.3): panel(7.28, [(z-2.2, 8), (z+2.2, 8), (z+2.2, 14.5), (z-2.2, 14.5)] if z > 0 else [(z-2.2, 8), (z-1.2, 8), (z-1.2, 14.5), (z-2.2, 14.5)], 'door', (.8, .76, .7))      # one leaf stands open
    for z in (-8.6, 8.6):                                                              # a king in a niche on each side
        panel(6.6, [(z-2.1, 14.5), (z+2.1, 14.5), *[(z+a, y) for a, y in arc(2.1, 22, 5)[::-1]]], 'dark', (1.6, 1.5, 1.4))
        bar_(6.3, 8.4, 13.4, 14.5, z-2.4, z+2.4); bar_(6.3, 8, 24.4, 25.1, z-2.6, z+2.6)
        figure(X+s*7.4, 14.5, z, 8.2, s*PI/2, 1, True, 0 if z*s > 0 else 2)
    sun = lambda rr, a: (rr*math.cos(a), 24.3+rr*math.sin(a))
    panel(7.5, [sun(1.5, i/10*math.tau) for i in range(10)], 'ochre', (1, .96, .85))
    for i in range(9):
        a = i/8*PI; (z0, y0), (z1, y1), (z2, y2) = sun(1.9, a-.1), sun(1.9, a+.1), sun(3.6 if i % 2 == 0 else 2.9, a)
        panel(7.45, [(z0, y0), (z1, y1), (z2, y2)], 'ochre', (.95, .9, .8))
    bar_(6, 8.6, 27.4, 28.3, -9.6, 9.6)                                               # the floor of the gallery
    for z in (-9, -3, 3, 9):
        bar_(7.5, 8.3, 28.3, 34.2, z-.45, z+.45)
    for z in (-6, 0, 6):
        panel(6.4, [(z-2.55, 28.3), (z+2.55, 28.3), *[(z+a, y) for a, y in arc(2.55, 32.6, 6)[::-1]]])
        for (a, b), (c, d) in zip(arc(2.7, 32.6, 5), arc(2.7, 32.6, 5)[1:]): beam(P(7.9, b, z+a), P(7.9, d, z+c), .6, .8, 'cut', up=(s, 0, 0), t=tone(.9, 1), ends=False)
    bar_(6, 8.5, 35.4, 36.2, -9.6, 9.6)
    for z in (-5.5, 5.5):                                                              # a long banner on each side of the gate
        panel(8.35, [(z-.9, 16), (z, 17.2), (z+.9, 16), (z+.9, 26.8), (z-.9, 26.8)], 'red', (.9, .85, .85))

def bridge():
    W, w = 32, 16
    lo = lambda x: 13-max(0, (abs(x)-150)/55)*13
    p1 = [-155+i*31 for i in range(11)]; p2 = [-155+i*15.5 for i in range(21)]
    bridge_arches(p1, W, lo, 6, 0, 2.6, -14, 6)
    for s in (-1, 1):                                        # the ramps at both ends
        for q in (-1, 1): flat('king', [Q(s*205, 0, q*W/2), Q(s*158, 0, q*W/2), Q(s*158, lo(158), q*W/2)], (0, -q, 0))
    xs = [-205, -150]+[-150+i*25 for i in range(1, 12)]+[150, 205]; xs = sorted(set(xs))
    for a, b in zip(xs, xs[1:]):
        if a < -150 or b > 150: flat('slate', [Q(a, lo(a)+.1, -W/2), Q(b, lo(b)+.1, -W/2), Q(b, lo(b)+.1, W/2), Q(a, lo(a)+.1, W/2)], (0, 0, 1), (.9, .88, .84))
        else:
            for z0, z1, t in ((-W/2, 8.6, (.86, .84, .8)), (8.6, 15, (1, .97, .9))): flat('slate', [Q(a, 13.1, z0), Q(b, 13.1, z0), Q(b, 13.1, z1), Q(a, 13.1, z1)], (0, 0, 1), tuple(c*rnd.uniform(.94, 1) for c in t))
    for s in (-1, 1): rail(-205, 205, s*W/2, lo)
    bridge_arches(p2, w, lambda x: 33, 3.4, 21, 2.4, 13, 4, False)
    x = -157
    while x < 156: block('cut', x+7.85, 32.6, 0, 15.65, .6, w+2, t=tone(.86, 1)); x += 15.7
    for s in (-1, 1):
        rail(-157, 157, s*w/2, lambda x: 33.2, 1.3, .6, 12.08, lambda x: (round((x+157)/12.08)*3+s) % 13 == 4)
        for i in range(11):
            if i in (2, 5, 8): continue                      # some of the guard fell
            X = -150+i*30; block('cut', X, 33.2, s*6.4, 2, 1.4, 2); figure(X, 34.6, s*6.4, 6, PI if s > 0 else 0, (1, 1, 2, 1, 1, 4)[(i*5+(1 if s > 0 else 0)) % 6], pose=(0, 0, 0, 1)[(i+s) % 4])
    for s in (-1, 1):                                        # the towers at both ends of the upper floor
        X = s*163
        block('rubble', X, 0, 0, 14.2, 13, 25.2, t=(.9, .88, .84))                                  # a rough foot, up to the road
        block('king', X, 13, 0, 13, 12, 24, t=(.94, .93, .9)); block('king', X, 25, 0, 12.6, 13, 23.6, t=(1, .98, .94))
        for y, h in ((12.6, .9), (24.7, .7), (37.4, 1)): block('cut', X, y, 0, 13.8, h, 24.8, t=tone(.86, .96))
        for q in (-1, 1):
            flat('dark', [Q(X+a, 13+b, q*12.08) for a, b in ((-2, 0), (2, 0), (2, 7), (0, 9), (-2, 7))], (0, -q, 0), (1, 1, 1))
            for a in (-3.6, 0, 3.6):                          # narrow windows high up
                flat('dark', [Q(X+a+c, 29+d, q*11.86) for c, d in ((-.45, 0), (.45, 0), (.45, 2.6), (0, 3.3), (-.45, 2.6))], (0, -q, 0), (1, 1, 1))
        tower_front(s)
        for e in (-s,):
            for z in (-7, 0, 7): flat('dark', [Q(X+e*6.36, 29+d, z+c) for c, d in ((-.45, 0), (.45, 0), (.45, 2.6), (0, 3.3), (-.45, 2.6))], (e, 0, 0), (1, 1, 1))
        flat('dark', [Q(s*156.45, 33.2+b, a) for a, b in ((-1.5, 0), (1.5, 0), (1.5, 3.4), (0, 4.4), (-1.5, 3.4))], (-s, 0, 0), (1, 1, 1))
        if s > 0:                                            # a steep roof with four sides, and a point at both ends of the ridge
            e = [Q(X-7.6, 38.2, -13.1), Q(X+7.6, 38.2, -13.1), Q(X+7.6, 38.2, 13.1), Q(X-7.6, 38.2, 13.1)]; r0, r1 = Q(X, 47.5, -6), Q(X, 47.5, 6)
            for q in ((e[0], e[1], r0), (e[1], e[2], r1, r0), (e[2], e[3], r1), (e[3], e[0], r0, r1)):
                m = sum(q, V((0, 0, 0)))/len(q); flat('slate', q, m-Q(X, 36, 0), tone(.82, .95))
            flat('dark', e, (0, 0, -1), (.8, .8, .8))
            beam(r0, r1, .7, .5, 'cut', t=(.9, .9, .9))
            for i in range(4): beam(e[i], r0 if i < 2 else r1, .55, .35, 'cut', t=(.85, .85, .85), ends=False)
            for z in (-6, 6): block('cut', X, 47.4, z, .7, 2, .7)
        else:                                                # this roof fell
            for k in range(7): block('king', X+rnd.uniform(-4.6, 4.6), 38.4, -10+k*3.4, 2.6, rnd.uniform(.8, 4.5), 3.2)
    for i in range(20):                                      # shops in the arches of the upper floor
        if i % 5 == 3: continue
        x = -147+i*15.5; block('earth' if i % 2 else 'door', x, 13.2, 7.4, 9.6, 4.6, .5)
        flat('dark', [Q(x-2+a, 13.2+b, 7.68) for a, b in ((-1.5, 0), (1.5, 0), (1.5, 2.6), (-1.5, 2.6))], (0, -1, 0), (1, 1, 1))
        flat(('red', 'thatch', 'thatch', 'ochre')[i % 4], [Q(x-4.6, 16.6, 7.7), Q(x+4.6, 16.6, 7.7), Q(x+4.6, 15.8, 10.4), Q(x-4.6, 15.8, 10.4)], (0, 0, 1))
        block('wood', x+2, 13.2, 9, 2.6, .9, 1)
    for q in (-1, 1):                                        # the guard on the piers
        for i in range(11):
            x = -155+i*31; y = lo(x)
            if not y or (i, q) in ((2, -1), (7, -1), (4, 1)): continue
            block('king', x, -1, q*18.6, 5.4, y+1.6, 5.4); block('cut', x, y+.6, q*18.6, 6, .7, 6)
            figure(x, y+1.3, q*18.6, 9.5, PI if q > 0 else 0, (1, 1, 1, 2, 1, 1, 4, 1)[(i*3+(0 if q > 0 else 5)) % 8], pose=(0, 0, 1, 0, 0)[(i*2+q) % 5])
    block('king', 0, -14, 0, 30, 27, W+44); block('cut', 0, 11.4, 0, 31.5, 1.6, W+46)      # the base of the giant
    for s in (-1, 1):
        z = s*(W/2+22)
        for a in (-1, 1):
            flat('king', [Q(a*15, -14, z), Q(0, -14, z+s*16), Q(0, 13, z+s*16), Q(a*15, 13, z)], (a, -s, 0))
            flat('cut', [Q(a*15, 13, z), Q(0, 13, z+s*16), Q(0, 19, z)], (a, -s, 1))
    for s in (-1, 1):
        z = s*W/2
        x = -205
        while x < 204:                                       # the band of cut stone below the parapet
            y = min(204.9, x+19); beam(Q(x, lo(x)-.5, z+s*.35), Q(y, lo(y)-.5, z+s*.35), .7, .7, 'cut', t=tone(.8, .98), ends=False); x = y
        for i, x in enumerate(p1):
            if lo(x) > 6:                                     # wet, dark stone at the foot of each pier
                flat('rubble', [Q(x-3.05, -14, z+s*.06), Q(x+3.05, -14, z+s*.06), Q(x+3.05, rnd.uniform(1.5, 3.5), z+s*.06), Q(x-3.05, rnd.uniform(1.5, 3.5), z+s*.06)], (0, -s, 0), (.6, .64, .52))
        for i in range(14):                                  # places where people repaired the wall with other stone
            k = rnd.randrange(len(p1)); x = p1[k]+rnd.uniform(-1, 1); w, h = rnd.uniform(2.2, 4.4), rnd.uniform(1.6, 4); y = rnd.uniform(2.5, max(3, lo(x)-h-1.2))
            mat, t = rnd.choice((('rubble', (1, .95, .88)), ('cut', (.9, .86, .8)), ('earth', (.8, .74, .68)), ('rubble', (.72, .7, .68))))
            flat(mat, [Q(x-w/2, y, z+s*.1), Q(x+w/2, y+rnd.uniform(-.3, .3), z+s*.1), Q(x+w/2-rnd.uniform(0, .8), y+h, z+s*.1), Q(x-w/2+rnd.uniform(0, .8), y+h+rnd.uniform(-.4, .4), z+s*.1)], (0, -s, 0), t)
        for i, x in enumerate(p2):                           # flat pillars on the upper floor, and the stains of rain below the road
            if i % 2: block('cut', x, 21, s*(w/2+.25), 1.5, 11.6, .5, t=tone(.78, .94))
            X = x+rnd.uniform(3, 12); n = rnd.uniform(3, 7)
            if X < 150: flat('king', [Q(X, 32.3, s*(w/2+.38)), Q(X+rnd.uniform(1, 2.4), 32.3, s*(w/2+.38)), Q(X+.8, 32.3-n, s*(w/2+.38))], (0, -s, 0), (.62, .6, .55))
    legs()
    giant_head(6, 3.6, 84, 9, .5)
    M = Matrix.Rotation(.7, 3, 'Z'); o = Q(-10, 0, -84)      # his arm and hand, in the river
    box('cut', o, (26, 9, 7), M, tone(.8, 1), ('bottom',))
    for i in range(4): beam(o+M @ V((12, 3.2-i*2.2, 3.4)), o+M @ V((23, 3.4-i*2.4, 1)), 1.6, 1.6, 'cut', t=tone(.82, 1))
    for i in range(6): block('cut', rnd.uniform(-40, 36), -.5, (1 if i % 2 else -1)*rnd.uniform(58, 98), 4+rnd.random()*6, 2+rnd.random()*4, 3+rnd.random()*5, rnd.random()*3)
    for e in (-1, 1):                                        # two kings at each entrance
        for q in (-1, 1):
            block('king', e*211, -1, q*21, 10, 7, 10); block('cut', e*211, 5.6, q*21, 11, 1, 11)
            figure(e*211, 6.6, q*21, 17, e*PI/2, 1 if e*q > 0 else 2, True, 0 if q > 0 else 2 if e > 0 else 1)

# ---------- Neresol: the buildings that one city has
def tube_(mat, x, z, r0, r1, y0, y1, n=12, t=(.86, 1), top=False, jit=.06):
    'a round wall around (x, z) of the code model'
    loft(mat, [ring(x, -z, r0, y0, n), ring(x, -z, r1, y1, n)], jit, t=t, top=top, ends=True)
def cone_roof(x, z, r, y, h, mat='tile', n=12):
    loft(mat, [ring(x, -z, r, y, n), ring(x, -z, r*.55, y+h*.55, n), ring(x, -z, .18, y+h, n)], [0, .1, 0], t=(.82, 1))
def front_arch(x, y, z, w, h, mat='dark', n=6, t=(1, 1, 1)):
    r = w/2; sp = y+h-r
    flat(mat, [Q(x-r, y, z), Q(x+r, y, z), *[Q(x+r*math.cos(i/n*PI), sp+r*math.sin(i/n*PI), z) for i in range(n+1)]], (0, -1, 0), t)
def arch_stones(x, y, z, w, h, n=7, t=.6):
    r = w/2+t/2; sp = y+h-w/2; pts = [Q(x-r*math.cos(i/n*PI), sp+r*math.sin(i/n*PI), z) for i in range(n+1)]
    for a, b in zip(pts, pts[1:]): beam(a, b, t, t, 'cut', up=(0, 1, 0), t=tone(.85, 1), ends=False)

def grain_stores():
    'eight round towers around an open yard. A round wall holds best when the ground shakes'
    face('stone', ring(0, 0, 19, .15, 24), (.92, .86, .74))
    for k in range(8):
        a = k/9*math.tau+.35; x, z = 19*math.cos(a), 19*math.sin(a); h = 17 if k % 3 else 14
        mat, t = ('lava', (.9, 1)) if k % 4 == 1 else ('plaster', rnd.choice(((.9, 1), (.8, .92), (.86, .96))))
        tube_('lava', x, z, 6.1, 5.9, -1, 1.6, 10)                                    # a foot of lava stone
        tube_(mat, x, z, 5.8, 5.4, 1.6, h, 11, t=t)
        tube_('cut', x, z, 5.75, 5.75, h-1.1, h-.5, jit=0)
        cone_roof(x, z, 6.6, h-.7, 5.6, n=11)
        box('lava', Q(x, h+4.4, z), (.8, .8, 1.2), t=tone(.8, .95))
        for q in range(8):                                                           # the stair around the tower
            b = a+PI+(q-3.5)*.22
            beam(Q(x+6*math.cos(b), q*1.4+.4, z+6*math.sin(b)), Q(x+6*math.cos(b+.22), q*1.4+1.8, z+6*math.sin(b+.22)), 1, .22, 'plank', up=(0, 0, 1))
        c = a+PI+.75; d = Q(x+5.62*math.cos(c), 10.2, z+5.62*math.sin(c))
        M = Matrix.Rotation(PI/2-c, 3, 'Z'); box('dark', d, (1.6, .3, 2.2), M, (1, 1, 1)); box('door', d+V((0, 0, -10.2)), (1.8, .5, 2.4), M, tone(.75, .9))
    for i in range(10): sack(rnd.uniform(-7, 7), rnd.uniform(-7, 7))

def bakehouse():
    'the bakers share one house, because an oven that stays hot needs less wood'
    W_, H_, D = 64, 7, 15
    for k in range(8):                                                               # the long wall in eight parts, one for each oven
        x = -28+k*8
        block('plaster', x, 0, 0, 8.02, H_, D, t=rnd.choice(((1, .98, .93), (.88, .85, .8), (.93, .9, .86), (.82, .8, .76))))
    block('lava', 0, -.6, 0, W_+.3, 1.9, D+.3)
    for s in (-1, 1): flat('plaster', [Q(s*32, H_, -7.5), Q(s*32, H_, 7.5), Q(s*32, H_+5, 0)], (s, 0, 0))
    for s in (-1, 1):
        a = (-32.8, -8.4, 6.6); n = 16
        for k in range(n):                                                           # the tiles in strips with their own tone
            x0, x1 = -32.8+65.6*k/n, -32.8+65.6*(k+1)/n
            flat('tile', [Q(x0, 6.65, s*8.4), Q(x1, 6.65, s*8.4), Q(x1, 12.1, 0), Q(x0, 12.1, 0)], (0, -s, 1), tone(.82, 1), along=(1, 0, 0), u0=k*2.3)
        beam(Q(-32.8, 6.5, s*8.3), Q(32.8, 6.5, s*8.3), .3, .3, 'plank')
    beam(Q(-33, 12.15, 0), Q(33, 12.15, 0), .6, .4, 'cut', t=(.9, .9, .9))
    for k in range(8):
        x = -28+k*8
        tube_('lava', x, -6, 1.7, 1.2, 6, 15.6, 8); tube_('cut', x, -6, 1.45, 1.45, 15.4, 16, 8, jit=0); face('dark', ring(x, 6, 1.0, 16.02, 8), (1, 1, 1))
        front_arch(x, 0, 7.62, 3.4, 3.6); arch_stones(x, 0, 7.75, 3.4, 3.6)
        front_arch(x, .2, 7.66, 2, 1.8, 'lit', 5, (1, .8, .6))
        if k % 2: front_arch(x+3.2, 3.6, 7.62, 1, 1.6)
        block('plank', x, 1.4, 10.4, 4, .4, 3)
        for q in (-1.7, 1.7): block('wood', x+q, 0, 10.4, .3, 1.4, 2.6)
        for q in range(5): block('sack', x-1.5+q*.75, 1.8, 10.2+rnd.uniform(-.5, .5), .6, .35, .6, t=(1, .86, .66))
    for x in (-36, 36):                                                              # wood for the ovens
        for q in range(14): beam(Q(x-2.4, .4+(q >> 2)*.75, -5+(q % 4)*.9), Q(x+2.4, .4+(q >> 2)*.75, -5+(q % 4)*.9), .7, .7, 'wood', up=(0, 0, 1))

def mould_house():
    'a thick, round house with one door and one chimney. Moltren is melted where nobody can carry it away'
    tube_('lava', 0, 0, 13, 11.4, -1, 8, 20, (.8, 1))
    tube_('cut', 0, 0, 11.7, 11.7, 7.4, 8.8, 20, jit=0)
    loft('tile', [ring(0, 0, 11.9, 8.5, 20), ring(0, 0, 7, 11.4, 20), ring(0, 0, 1.6, 13.6, 20)], [0, .15, 0], t=(.8, 1), top=True)
    tube_('lava', 0, -5, 2.6, 1.7, 7, 19, 10); tube_('cut', 0, -5, 2.1, 2.1, 18.6, 19.5, 10, jit=0); face('dark', ring(0, 5, 1.5, 19.52, 10), (1, 1, 1))
    block('cut', 0, -1, 11.6, 6, 6.6, 2.8); block('tile', 0, 5.6, 11.8, 6.8, .5, 3.4)
    front_arch(0, 0, 13.02, 2.8, 4); front_arch(0, 0, 13.06, 2.2, 3.6, 'door', 6, (.75, .7, .65)); arch_stones(0, 0, 13.1, 2.8, 4, 8, .7)
    for y in (1.2, 2.4): beam(Q(-1.05, y, 13.14), Q(1.05, y, 13.14), .22, .1, 'iron', up=(0, 1, 0))
    for i in range(14):                                                              # barred slits high in the wall
        a = i/14*math.tau+.1
        if abs(math.sin(a)-1) < .15: continue
        M = Matrix.Rotation(PI/2-a, 3, 'Z'); box('dark', Q(11.75*math.cos(a), 4.6, 11.75*math.sin(a)), (.6, .25, 1.6), M, (1, 1, 1))
    for i in range(9): box('lava', Q(-13+rnd.uniform(-1.4, 1.4), 0, 4+rnd.uniform(-2, 2)), (1.4, 1.4, rnd.uniform(.5, 1.2)), Matrix.Rotation(rnd.random(), 3, 'Z'), tone(.75, 1))

def spring_house():
    'low arches at the foot of the slope. The water comes out below them and runs into the channels'
    block('lava', 0, -1, -4, 40, 6.5, 10); block('cut', 0, 5.5, -4, 41, 1.2, 11)
    loft('earth', [[Q(a, 6.6, b) for a, b in ((-19.5, -1), (19.5, -1), (19.5, -9), (-19.5, -9))], [Q(a, y, b) for a, y, b in ((-17, 7.6, -3.5), (17, 7.6, -3.5), (17, 8.4, -8.6), (-17, 8.4, -8.6))]], .25, ((.52, .68, .36), (.62, .76, .42)), True)
    for i in range(16): box('cut', Q(-19+i*2.5+rnd.uniform(-.5, .5), 6.7, -.4), (rnd.uniform(1, 2), 1.2, rnd.uniform(.5, 1)), Matrix.Rotation(rnd.uniform(-.3, .3), 3, 'Z'), tone(.75, .95))
    for k in range(6):
        x = -16.5+k*6.6
        front_arch(x, 0, 1.04, 4.4, 4.4); arch_stones(x, 0, 1.15, 4.4, 4.4, 8, .8)
        front_arch(x, 0, 1.08, 4.4, .9, 'water', 2, (.7, .8, .9))
        block('water', x, -.1, 3, 3, .45, 5)
        for q in (-1.75, 1.75): block('cut', x+q, -.3, 3.2, .5, 1, 4.6)
    block('water', 0, -.1, 7, 40, .45, 3.4)
    for z in (4.9, 9.1):
        x = -21
        while x < 20.9: w = min(rnd.uniform(2.4, 3.8), 21-x); block('cut', x+w/2, -.3, z, w-.05, rnd.uniform(.95, 1.1), .8); x += w
    loft('earth', [[Q(24*math.cos(i/14*math.tau), 0, -11-8*math.sin(i/14*math.tau)) for i in range(14)], [Q(18*math.cos(i/14*math.tau), 5.5, -11-5*math.sin(i/14*math.tau)) for i in range(14)], [Q(8*math.cos(i/14*math.tau), 7.2, -12-2*math.sin(i/14*math.tau)) for i in range(14)]], .6, ((.52, .68, .36), (.62, .76, .42)), True)

MAKE['grain'] = lambda: plain('#c9a84f', .09, 1.05)
MAKE['red'] = lambda: plain('#9b4632', .05, 1.05)
MAKE['ochre'] = lambda: plain('#c49a4c', .05, 1.05)
AWNING = ('red', 'ochre')
CAMPOUVRE = [*[n for n in VARAGNE if n != 'stone'], 'sack', 'rope', 'grain', 'red', 'ochre']
SINGLE = {'army-hall-grain-market': (grain_market, CAMPOUVRE),
          'army-hall-sleeping': (sleeping_hall, [*[n for n in CAMPOUVRE if n != 'grain'], 'lit']), 'army-hall-bank': (bank, CAMPOUVRE),
          'army-hall-without-roof': (hall_without_roof, CAMPOUVRE),
          'grain-stores-of-zommar': (grain_stores, [*NERESOL, 'sack']), 'bakehouse-of-bandur': (bakehouse, [*NERESOL, 'sack', 'wood', 'lit'] if 'wood' not in NERESOL else [*NERESOL, 'sack', 'lit']),
          'house-of-the-moulds': (mould_house, NERESOL), 'spring-house-of-bevvig': (spring_house, [*NERESOL, 'water', 'earth']),
          'bridge-of-the-kings': (bridge, [*[n for n in CAMPOUVRE if n not in ('sack', 'rope', 'grain')], 'rubble'])}

if __name__ == '__main__':
    for name in sys.argv[2:] or SINGLE:
        make, paints = SINGLE[name]
        img = start(','.join(paints), paints); rnd.seed(name); make()
        os.makedirs(sys.argv[1], exist_ok=True); save(os.path.abspath(os.path.join(sys.argv[1], name+'.glb')), img); shrink(os.path.join(sys.argv[1], name+'.glb'))
        print(name, sum(len(f[0])-2 for p in PARTS.values() for f in p), 'triangles')
    print('done')
