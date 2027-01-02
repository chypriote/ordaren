# The special buildings outside Valmor in the new style. python3 special.py <out folder> [name ...]
# The parts and the paint are in kit.py and houses.py. Meters, z up, front toward -y.
import os, sys; sys.path.insert(0, os.environ.get('KIT', os.path.dirname(os.path.abspath(__file__))))
from houses import *
import build as BUILD_
import houses as HOUSES
HOUSES.BUILD = BUILD_

MAKE['bronze'] = lambda: plain('#a97138', .05, 1.4)
MAKE['water'] = lambda: plain('#3887a8', .05, 1.05)

# ---------- water mill in the stream, 10 x 8 m with a wheel of 5.4 m. The foot is of stone, and the walls are of pressed earth
def wheel(name, CX, CZ, R0, HALF, side=1):
    'a wheel that turns: a part of its own. Its axle goes along x into the wall, and the outer end lies on two posts. side: 1 right of the house, -1 left'
    beam((CX-side*(HALF+.6), 0, CZ), (CX+side*(HALF+.75), 0, CZ), .34, .34)
    bx = CX+side*(HALF+.55)
    for s in (-1, 1):
        beam((bx, s*.75, 0), (bx, s*.08, CZ-.2), .26, .26); loft('stone', [ring(bx, s*.75, .36, 0, 7), ring(bx, s*.75, .28, .4, 7)], .03, t=(.84, 1))
    beam((bx, -.6, CZ-.22), (bx, .6, CZ-.22), .34, .24)
    part(name); HINGE[name] = V((CX, 0, CZ))
    P = lambda x, r, a: V((x, r*math.cos(a), CZ+r*math.sin(a)))
    N = 16
    for s in (-1, 1):
        x = CX+s*HALF
        for i in range(N): beam(P(x, R0-.38, i/N*math.tau), P(x, R0-.38, (i+1)/N*math.tau), .14, .24, up=(1, 0, 0))
        for i in range(8): beam(P(x, .1, i/8*math.tau+.2), P(x, R0-.4, i/8*math.tau+.2), .13, .16, 'woodlight', up=(1, 0, 0))
    for i in range(N):
        a = (i+.5)/N*math.tau; M = Matrix.Rotation(a-PI/2, 3, 'X'); c = P(CX, R0-.24, a); box('woodlight', c - M @ V((0, 0, .24)), (2*HALF+.3, .1, .48), M, tone(.7, 1))
    loft('iron', [[V((CX+x, .24*math.cos(i/8*math.tau), CZ+.24*math.sin(i/8*math.tau))) for i in range(8)] for x in (-HALF-.08, HALF+.08)], top=False, tri=False)
    part('')

def four_walls(X, Y, z, h, grow=0, **k):
    return [Side((-X-grow, -Y-grow, z), (1, 0, 0), 2*(X+grow), h, **k), Side((X+grow, -Y-grow, z), (0, 1, 0), 2*(Y+grow), h, **k),
            Side((X+grow, Y+grow, z), (-1, 0, 0), 2*(X+grow), h, **k), Side((-X-grow, Y+grow, z), (0, -1, 0), 2*(Y+grow), h, **k)]

def stone_foot(X, Y, FOOT, slits):
    F, R_, B, L = four_walls(X, Y, 0, FOOT, .18, mat='stone', proud=12, lump=.05, cells=1.4)
    for s, x in zip((F, R_, B), slits): s.slit(x, .6, .6, .5)
    for s in (F, R_, B, L): s.build()
    for along, c, w in ((True, -Y-.09, 2*X+.5), (True, Y+.09, 2*X+.5), (False, -X-.09, 2*Y+.5), (False, X+.09, 2*Y+.5)):
        n = round(w/.9)
        for i in range(n): a = -w/2+w*(i+.5)/n; box('cut', (a, c, FOOT-.02) if along else (c, a, FOOT-.02), (w/n-.02, .42, .16) if along else (.42, w/n-.02, .16), t=tone(.86, 1))

def stair(x, y, h, w=1.9, n=6):
    for i in range(n): box('cut', (x, y-.4-(n-1-i)*.32, 0), (w-.02*i, .34, (i+1)*h/n), t=tone(.84, 1))

def mill_roof(X, Y, Z, RISE):
    gable_wall((-X, Y, Z), (0, -1, 0), 2*Y, RISE, 'earth'); gable_wall((X, -Y, Z), (0, 1, 0), 2*Y, RISE, 'earth')
    gable((0, 0, Z), 2*X, 2*Y, RISE, over=.7, eave=.7)
    for x in (-X-.06, X+.06): beam((x, -Y-.3, Z), (x, Y+.3, Z), .2, .22); beam((x, 0, Z), (x, 0, Z+RISE-.15), .18, .18)

W_ = dict(mat='wood', frame='wood')
def mill_in_stream(wheel_side=1):
    X, Y, FOOT, H, RISE = 5.0, 4.0, 1.7, 3.0, 2.8
    stone_foot(X, Y, FOOT, (8.2, 1.0, 5.2))
    F, R_, B, L = four_walls(X, Y, FOOT, H, mat='earth', lump=.07, cells=1.7, proud=0, t=(.93, 1))
    F.door(3.0, 1.4, 2.1, step=None, **W_); F.window(6.2, 1.1, .8, .9, shut='r', **W_); F.window(8.3, 1.1, .8, .9, shut='c', **W_)
    B.window(2.4, 1.1, .8, .9, shut='lr', **W_); B.window(7.0, 1.1, .8, .9, shut='l', **W_)
    L.door(4.6, 1.2, 2.0, step=None, **W_); L.window(1.6, 1.2, .7, .8, shut='c', **W_); R_.window(6.4, 1.5, .6, .6, **W_)
    for s in (F, R_, B, L): s.build()
    mill_roof(X, Y, FOOT+H, RISE); stair(-2.0, -Y, FOOT)
    chimney(-3.0, 1.6, FOOT+H+1.2, FOOT+H+RISE+1.0, .7, 'stone', 'cut')
    wheel('wheel', X+1.15, 2.75, 2.7, .55)

def mill_below_pond():
    'the dam stands beside the mill, and the water falls on the wheel from above'
    mill_in_stream()
    X = 8.6
    loft('crag', [rect(X+1.6, .3, 4.4, 10.4, 0, 2, 5), rect(X+1.7, .3, 3.2, 10.0, 2.6, 2, 5), rect(X+1.8, .3, 2.2, 9.6, 5.0, 2, 5)], [0, .22, .08], t=(.76, 1))      # the dam, 5 m high
    for i in range(9): box('wood', (X+.72, -4.2+i*1.1, 4.3+rnd.uniform(-.08, .08)), (.22, 1.04, .9), t=tone(.72, 1))
    for y in (-4.7, -2.4, .1, 2.6, 5.1): beam((X+.55, y, 0), (X+.75, y, 5.5), .26, .26)
    a, b = V((X+1.2, 0, 5.75)), V((6.3, 0, 5.55))        # the channel of wood that leads the water over the wheel
    for y in (-.5, .5): beam(a+V((0, y, .2)), b+V((0, y, .2)), .1, .42, 'woodlight')
    beam(a, b, 1.0, .1, 'wood'); beam(a+V((0, 0, .08)), b+V((0, 0, .08)), .82, .06, 'water', t=(.9, .95, 1))
    for y in (-.75, .75): beam((7.9, y, 0), (7.9, y*.6, 5.45), .2, .2)
    for y in (-1.1, 1.1): beam((X+1.5, y, 5.0), (X+1.5, y, 6.5), .24, .24)        # the gate that lets the water go
    beam((X+1.5, -1.3, 6.4), (X+1.5, 1.3, 6.4), .2, .22); box('plank', (X+1.5, 0, 5.75), (.16, 1.5, .6))

def mill_two_wheels():
    X, Y, FOOT, H, RISE = 9.0, 4.5, 1.7, 5.4, 3.0
    stone_foot(X, Y, FOOT, (13.0, 1.2, 7.0))
    F, R_, B, L = four_walls(X, Y, FOOT, H, mat='earth', lump=.07, cells=1.8, proud=0, t=(.93, 1))
    F.door(4.0, 1.5, 2.2, step=None, **W_); F.door(12.4, 1.3, 2.1, step=None, **W_)
    for x, k in ((1.5, 'r'), (7.0, 'lr'), (9.6, 'c'), (15.6, 'l')): F.window(x, 1.1, .8, .9, shut=k, **W_)
    for x, k in ((2.4, 'lr'), (6.0, 'c'), (10.0, 'l'), (15.0, 'lr')): F.window(x, 3.6, .75, .85, shut=k, **W_)
    F.door(12.6, 1.4, 2.0, z=3.1, step=None, **W_)        # the door of the upper floor, below the crane
    for x, k in ((3.0, 'l'), (8.6, 'lr'), (14.6, 'r')): B.window(x, 1.1, .8, .9, shut=k, **W_); B.window(x+.5, 3.7, .75, .85, shut='c', **W_)
    L.window(4.6, 3.6, .8, .9, shut='lr', **W_); R_.window(4.4, 3.6, .8, .9, shut='c', **W_)
    for s in (F, R_, B, L): s.build()
    for z in (FOOT+2.75,):
        for y in (-Y-.06, Y+.06): beam((-X-.1, y, z), (X+.1, y, z), .16, .22)
    mill_roof(X, Y, FOOT+H, RISE); stair(-5.0, -Y, FOOT)
    x = -X+13.3
    beam((x, -Y+.5, FOOT+5.35), (x, -Y-1.9, FOOT+5.35), .24, .28); beam((x, -Y-.05, FOOT+4.1), (x, -Y-1.2, FOOT+5.25), .16, .18)     # the crane
    beam((x, -Y-1.8, FOOT+5.2), (x, -Y-1.8, 2.3), .05, .05, 'rope')
    for c, z in (((x, -Y-1.8), 1.85), ((x-1.0, -Y-1.2), 0), ((x-.4, -Y-1.6), 0)): sack(c[0], c[1], z)
    chimney(4.5, 1.8, FOOT+H+1.3, FOOT+H+RISE+1.0, .75, 'stone', 'cut')
    wheel('wheel right', X+1.15, 2.75, 2.7, .55); wheel('wheel left', -X-1.15, 2.75, 2.7, .55, -1)

def mill_broken():
    'only the foot and some walls. The people killed the mill family'
    X, Y, FOOT = 5.0, 4.0, 1.7
    stone_foot(X, Y, FOOT, (8.2, 1.0, 5.2)); box('earth', (0, 0, FOOT-.3), (2*X-.1, 2*Y-.1, .3), t=(.6, .58, .55)); stair(-2.0, -Y, FOOT)
    for (x, y), u, heights in (((-X, -Y), (1, 0), (2.6, 2.2, 1.1, .5)), ((-X, -Y+.4), (0, 1), (2.4, 3.0, 2.8, 3.4, 2.1, 1.2)), ((-X+.4, Y), (1, 0), (2.7, 1.8, 1.6, .7, 0, .4, .9)), ((X, -Y+.4), (0, 1), (.4, 0, .3, .8))):
        k = 0
        for h in heights:
            if h: box('earth', (x+u[0]*(k+.65), y+u[1]*(k+.65), FOOT), (1.3 if u[0] else .4, 1.3 if u[1] else .4, h+rnd.uniform(-.2, .2)), t=tone(.8, .98))
            k += 1.3
    gable_wall((-X, Y, FOOT+3.0), (0, -1, 0), 3.4, 1.0, 'earth')
    for a, b in (((-4.6, -1.0, FOOT+2.7), (-1.0, 1.4, FOOT+.1)), ((-4.9, 2.4, FOOT+3.2), (-2.2, -.6, FOOT+.15)), ((.4, -2.0, FOOT+.12), (3.6, 1.0, FOOT+.14)), ((1.2, 2.2, FOOT+.1), (4.2, -1.4, FOOT+.5))): beam(a, b, .22, .22, 'wood', t=(.42, .39, .36))
    for i in range(26):
        x, y = rnd.uniform(-X-1.4, X+.8), rnd.choice((rnd.uniform(-Y-1.6, -Y-.6), rnd.uniform(-2, 3)))
        z = FOOT if abs(x) < X-.4 and abs(y) < Y-.4 else 0
        box('earth' if i % 3 else 'stone', (x, y, z), (rnd.uniform(.3, .8), rnd.uniform(.3, .7), rnd.uniform(.15, .45)), Matrix.Rotation(rnd.uniform(0, PI), 3, 'Z'), tone(.75, 1))
    # what stays of the wheel leans on its posts
    CX, CZ, R0 = X+1.15, 1.9, 2.7
    P = lambda x, r, a: V((x, r*math.cos(a), CZ+r*math.sin(a)))
    for s in (-1, 1):
        beam((X+2.2, s*.75, 0), (X+2.2, s*.2, CZ-.3), .26, .26)
        for i in range(16):
            if 2 < i < 14 or s < 0 and i > 13: beam(P(CX+s*.55, R0-.38, i/16*math.tau), P(CX+s*.55, R0-.38, (i+1)/16*math.tau), .14, .24, up=(1, 0, 0))
        for i in (2, 3, 4, 6): beam(P(CX+s*.55, .1, i/8*math.tau+.2), P(CX+s*.55, R0-.4, i/8*math.tau+.2), .13, .16, up=(1, 0, 0))
    beam((X-.1, 0, CZ), (X+2.2, 0, CZ), .34, .34)

# ---------- house of the public scale, 8 x 8 m. One half of stone on the firm ground, one half of planks on stilts
def scale_half_and_half():
    W2, D2, H, RISE, Z = 4.0, 4.0, 3.3, 2.2, HOUSES.UP
    # the edge of the firm ground, and the stilts
    loft('crag', [rect(0, -2.7, 2*W2+w_, d, z, 4, 3) for w_, d, z in ((3.4, 6.4, 0), (2.2, 5.6, 2.6), (2.4, 5.9, 5.0), (1.3, 4.9, 7.4), (1.5, 5.2, 9.6), (.6, 4.6, Z-.18))], [0, .5, .45, .45, .35, 0], t=(.72, 1), top=True)
    platform(-W2-.4, .05, W2+.4, D2+1.0, skip='F', most=3.0)
    for i in range(9):                  # the floor of slabs on the stone half
        x = -W2+2*W2*(i+.5)/9
        box('rimblock', (x, -2.05, Z-.17), (2*W2/9-.03, 4.15, .18), t=tone(.8, 1))
    # the town side: a wall of cut stone with a door
    F = Side((-W2, -D2, Z), (1, 0, 0), 2*W2, H, mat='rimcut', proud=10, z0=Z); F.door(4.0, 1.4, 2.25, mat='door', frame='wood', step=None)
    F.window(1.4, 1.2, .6, .8, mat='wood', frame='wood'); F.window(6.6, 1.2, .6, .8, mat='wood', frame='wood'); F.build()
    gable_wall((-W2, -D2, Z+H), (1, 0, 0), 2*W2, RISE, 'rimcut', z0=Z)
    # the water side: a wall of planks with a door
    B = Planks((W2, D2), (-1, 0, 0), 2*W2, H); B.door(4.0, 1.4, 2.2); B.window(1.4, w=.6, h=.7); B.window(6.6, w=.6, h=.7); B.build(RISE)
    # each side mends with what it has at hand, so stone and wood go into each other
    for x0, s, z0, lengths in ((-W2, 1, 0, (2.4, 1.9, 1.1, 1.3, .6)), (W2, -1, 1.9, (.5, 1.0, 1.7, 1.4, 2.2, .9))):     # boards from the corners into the wall of stone
        for i, L in enumerate(lengths): box('plank', (x0+s*L/2, -D2-.07, Z+z0+i*.235), (L, .08, .23), t=tone(.76, 1))
    for x0, s in ((W2, -1), (-W2, 1)):   # courses of stone at the corners of the wall of planks
        for k, L in enumerate((2.3, 1.8, 2.0, 1.2, 1.4, .7) if s < 0 else (1.5, 1.9, .9, .5)):
            n = max(1, round(L/.65))
            for i in range(n): box('rimblock', (x0+s*L*(i+.5)/n, D2+.04, Z+k*.34), (L/n-.02, .26, .33), t=tone(.82, 1))
    for i in range(16):                 # slabs that go on into the floor of boards, and boards that mend the floor of slabs
        x = -3.5+rnd.randrange(8)+rnd.uniform(-.2, .2)
        box('rimblock', (x, rnd.uniform(.15, 1.5), Z-.08), (rnd.uniform(.5, .9), rnd.uniform(.4, .7), .1), t=tone(.8, 1))
    for x, y, L in ((-2.6, -1.1, 1.9), (-2.25, -1.2, 1.6), (2.7, -.6, 1.3), (1.2, -2.9, 1.2)): box('plank', (x, y, Z-.04), (.33, L, .07), t=tone(.74, 1))
    # below: stones at the foot of the stilts, and beams that hold the rock
    for x, y, h in ((-3.6, .7, 3.4), (-1.9, .6, 2.0), (.2, .8, 1.1), (3.7, .6, 2.6), (3.6, 2.4, 1.0)):
        loft('crag', [ring(x, y, 1.15, 0, 7), ring(x, y-.1, .85, h*.6, 7), ring(x, y-.2, .35, h, 7)], [0, .25, .15], t=(.72, 1))
    for x in (-4.45, 4.45):
        for z0, z1 in ((3.0, 5.6), (7.4, 9.9)): beam((x, .3, z0), (x*.93, -3.4, z1), .16, .2, 'bark')
        beam((x*.95, -3.6, 9.9), (x*.95, .3, 9.9), .18, .22, 'bark')
    # the two long sides are open, so each side sees the other one weigh. A low wall, posts, and shutters that stand open
    for s in (-1, 1):
        x = s*(W2-.15)
        ends = (2.6, 1.5, .55) if s < 0 else (1.15, 2.35, -.35)      # where the stone of each course stops and the planks start
        for y, n in ((-3.75, 7 if s < 0 else 5), (-.18, 3 if s < 0 else 6)):      # piers: stone below, and wood where the stone stops
            for k in range(n): box('rimblock', (x+rnd.uniform(-.015, .015), y, Z+k*.42), (.42, .5, .4), t=tone(.84, 1))
            if n*.42 < H-.3: beam((x, y, Z+n*.42), (x, y, Z+H), .3, .3, 'wood')
        for y in (.18, 2.0, 3.82): beam((x, y, Z), (x, y, Z+H), .22, .22, 'wood')
        for k, e in enumerate(ends):
            n = max(1, round((e+3.5)/.9))
            for i in range(n): w = (e+3.5)/n; box('rimcut', (x, -3.5+w*(i+.5), Z+k*.33), (.34, w-.02, .32), t=tone(.84, 1))
            box('plank', (x, (e+3.73)/2, Z+k*.33), (.1, 3.73-e, .31), t=tone(.76, 1))
        box('rimblock', (x, (ends[2]-3.5)/2, Z+.99), (.46, ends[2]+3.5, .1)); box('woodlight', (x, (ends[2]+3.75)/2, Z+1.02), (.28, 3.75-ends[2], .08))
        for k in range(3 if s < 0 else 2): box('rimblock', (x, 3.82, Z+k*.42), (.4, .44, .4), t=tone(.84, 1))       # the far posts stand on stones
        beam((x, -D2, Z+H-.1), (x, D2, Z+H-.1), .26, .24, 'wood')
        for a, b, mat in ((-3.45, -2.0, 'door'), (-1.92, -.47, 'door'), (.32, 1.9, 'plank'), (2.12, 3.7, 'plank')):     # shutters, up like a small roof
            z = Z+H-.24; n = 4; out = s*(W2+.72)
            for i in range(n):
                y0, y1 = a+(b-a)*i/n+.01, a+(b-a)*(i+1)/n-.01; q = [V((x+s*.12, y0, z)), V((x+s*.12, y1, z)), V((out, y1, z-.5)), V((out, y0, z-.5))]
                t = tone(.74, 1); face(mat, q if s > 0 else q[::-1], t, None, q[3]-q[0]); low = [p-V((0, 0, .06)) for p in q]; face(mat, low[::-1] if s > 0 else low, tuple(.6*c for c in t), None, q[3]-q[0])
            for y in (a+.1, b-.1): beam((x+s*.1, y, Z+1.1), (out-s*.06, y, z-.5), .06, .06, 'wood')
    # the roof of rushes, from the town to the water
    gable((0, 0, Z+H), 2*D2, 2*W2, RISE, PI/2, over=.75, eave=.8)
    # the one scale of bronze, in the middle, with a plate on each side
    top = Z+H-.1
    beam((-W2, 0, top), (W2, 0, top), .3, .34, 'wood')
    beam((0, 0, top), (0, 0, Z+2.3), .07, .07, 'iron')
    bz = Z+2.25
    beam((0, -1.7, bz), (0, 1.7, bz), .14, .2, 'bronze')
    box('bronze', (0, 0, bz-.14), (.24, .24, .34))
    for s in (-1, 1):
        y, pz = s*1.65, Z+.95
        loft('bronze', [ring(0, y, .55, pz, 12), ring(0, y, .72, pz+.12, 12)], t=(.8, 1), bottom=True, tri=False)
        for i in range(3):
            a = i/3*math.tau+.5
            beam((0, y, bz-.06), (.66*math.cos(a), y+.66*math.sin(a), pz+.12), .03, .03, 'iron')
    for s in (-1, 1):                   # each keeper has half of the weights, in a chest
        c = (-2.6 if s < 0 else 2.6, s*2.7, Z)
        box('door', c, (1.1, .7, .55), t=tone(.8, 1)); box('wood', (c[0], c[1], Z+.55), (1.18, .78, .16))
        for a in (-.35, .35): box('iron', (c[0]+a, c[1], Z+.02), (.08, .74, .72))
        for k in range(3): loft('bronze', [ring(c[0]-.3+k*.3, c[1]-s*.65, .12-.02*k, Z, 8), ring(c[0]-.3+k*.3, c[1]-s*.65, .09-.015*k, Z+.22-.04*k, 8)], t=(.8, 1))

def edge_of_ground(X, Y1=4.6, back=-5.2):
    'the rock of the firm ground below y = 0, and stilts beyond it. A few stones stand at the foot of the stilts, and beams hold the rock'
    Z = HOUSES.UP; d = -back
    loft('crag', [rect(0, back/2-.15, 2*X+w_, d+e, z, 4, 3) for w_, e, z in ((3.0, 1.4, 0), (1.8, .6, 2.6), (2.0, .9, 5.0), (.9, -.1, 7.4), (1.1, .2, 9.6), (.2, -.4, Z-.18))], [0, .5, .45, .45, .35, 0], t=(.72, 1), top=True)
    platform(-X, .05, X, Y1, skip='F', most=3.0)
    for i in range(max(2, round(2*X/1.9))):
        x = rnd.uniform(-X+.4, X-.4); h = rnd.uniform(1.0, 3.2)
        loft('crag', [ring(x, .7, 1.1, 0, 7), ring(x, .6, .8, h*.6, 7), ring(x, .5, .34, h, 7)], [0, .25, .15], t=(.72, 1))

def slabs_and_boards(x0, x1, y0, n=9):
    'a floor of slabs on the rock, with slabs that go on into the boards and boards that mend the slabs'
    Z = HOUSES.UP
    for i in range(n): box('rimblock', (x0+(x1-x0)*(i+.5)/n, y0/2+.04, Z-.17), ((x1-x0)/n-.03, -y0+.08, .18), t=tone(.8, 1))
    for i in range(int(x1-x0)*2): box('rimblock', (rnd.uniform(x0+.5, x1-.5), rnd.uniform(.15, 1.5), Z-.08), (rnd.uniform(.5, .9), rnd.uniform(.4, .7), .1), t=tone(.8, 1))
    for x in (x0+1.1, x0+1.45, x1-1.4): box('plank', (x+rnd.uniform(-.1, .1), -1.1, Z-.04), (.33, rnd.uniform(1.4, 2.0), .07), t=tone(.74, 1))

def boards_in_stone(x0, y, z0, s, lengths):
    for i, L in enumerate(lengths): box('plank', (x0+s*L/2, y, HOUSES.UP+z0+i*.235), (L, .08, .23), t=tone(.76, 1))

def stones_in_boards(x0, y, s, lengths):
    for k, L in enumerate(lengths):
        n = max(1, round(L/.65))
        for i in range(n): box('rimblock', (x0+s*L*(i+.5)/n, y, HOUSES.UP+k*.34), (L/n-.02, .26, .33), t=tone(.82, 1))

def bronze_scale(c, half=1.65, drop=1.3, R_=.72):
    'the beam hangs at c, across y. A plate on each side'
    c = V(c); beam(c+V((0, 0, .65)), c, .07, .07, 'iron'); beam(c-V((0, half+.05, .05)), c+V((0, half+.05, -.05)), .14, .2, 'bronze'); box('bronze', c-V((0, 0, .19)), (.24, .24, .34))
    for s in (-1, 1):
        y, pz = c.y+s*half, c.z-drop
        loft('bronze', [ring(c.x, y, R_*.76, pz, 12), ring(c.x, y, R_, pz+.12, 12)], t=(.8, 1), bottom=True, tri=False)
        for i in range(3): a = i/3*math.tau+.5; beam((c.x, y, c.z-.11), (c.x+R_*.92*math.cos(a), y+R_*.92*math.sin(a), pz+.12), .03, .03, 'iron')

def chest_of_weights(x, y, s):
    Z = HOUSES.UP
    box('door', (x, y, Z), (1.1, .7, .55), t=tone(.8, 1)); box('wood', (x, y, Z+.55), (1.18, .78, .16))
    for a in (-.35, .35): box('iron', (x+a, y, Z+.02), (.08, .74, .72))
    for k in range(3): loft('bronze', [ring(x-.3+k*.3, y-s*.65, .12-.02*k, Z, 8), ring(x-.3+k*.3, y-s*.65, .09-.015*k, Z+.22-.04*k, 8)], t=(.8, 1))

def scale_two_houses():
    'two houses under one roof, and the scale hangs between them'
    X, H, RISE, Z = 3.0, 3.1, 2.0, HOUSES.UP
    edge_of_ground(X+.6, 7.4, -7.4); slabs_and_boards(-X, X, -6.5, 7)
    # the house of the town, of stone
    S = lambda o, u, w: Side((*o, Z), u, w, H, mat='rimcut', proud=5, z0=Z)
    F, B, L, R_ = S((-X, -6.5), (1, 0, 0), 2*X), S((X, -2.6), (-1, 0, 0), 2*X), S((-X, -2.6), (0, -1, 0), 3.9), S((X, -6.5), (0, 1, 0), 3.9)
    F.door(2.2, 1.2, 2.2, mat='door', frame='wood', step=None); F.window(4.6, 1.2, .6, .8, mat='wood', frame='wood'); B.door(4.2, 1.1, 2.1, mat='door', frame='wood', step=None)
    L.window(1.9, 1.2, .6, .8, mat='wood', frame='wood'); R_.window(1.9, 1.2, .6, .8, mat='wood', frame='wood')
    for w in (F, B, L, R_): w.build()
    # the house of the water, of boards
    A = Planks((X, 6.5), (-1, 0, 0), 2*X, H); A.door(3.8, 1.2, 2.2); A.window(1.4, w=.6, h=.7); A.build(RISE)
    C = Planks((-X, 2.6), (1, 0, 0), 2*X, H); C.door(1.8, 1.1, 2.1); C.build()
    for o, u in (((-X, 6.5), (0, -1, 0)), ((X, 2.6), (0, 1, 0))): P_ = Planks(o, u, 3.9, H); P_.window(2.0, w=.6, h=.7); P_.build()
    gable_wall((-X, -6.5, Z+H), (1, 0, 0), 2*X, RISE, 'rimcut', z0=Z)
    boards_in_stone(-X, -6.57, 0, 1, (1.5, 1.1, 1.2, .5)); boards_in_stone(X, -6.57, 2.0, -1, (.4, .9, 1.4, 1.9, .8))
    stones_in_boards(X, 6.54, -1, (1.8, 1.2, 1.4, .6)); stones_in_boards(-X, 6.54, 1, (1.1, 1.5, .6))
    for x in (-X+.15, X-.15):
        for y in (-2.6, 0, 2.6): beam((x, y, Z), (x, y, Z+H), .22, .22, 'wood')
        beam((x, -6.5, Z+H-.1), (x, 6.5, Z+H-.1), .26, .24, 'wood')
    gable((0, 0, Z+H), 13, 2*X, RISE, PI/2, over=.75, eave=.75)
    beam((-X, 0, Z+H-.1), (X, 0, Z+H-.1), .3, .34, 'wood'); bronze_scale((0, 0, Z+2.35), 1.5)
    chest_of_weights(-1.9, -1.9, -1); chest_of_weights(1.9, 1.9, 1)

def scale_for_heavy_loads():
    'a roof of 10 x 9 m on four posts, and a beam of 5.6 m. The weights are stones with rings'
    Z = HOUSES.UP; H = 4.4
    edge_of_ground(5.6, 5.6, -5.6); slabs_and_boards(-5.2, 5.2, -5.2, 11)
    for x in (-4.4, 4.4):
        for y in (-3.9, 3.9):
            if y < 0:
                for k in range(3): box('rimblock', (x, y, Z+k*.42), (.75-.08*k, .75-.08*k, .41), t=tone(.84, 1))
            beam((x, y, Z), (x, y, Z+H), .42, .42, 'wood'); beam((x, y, Z+H-1.2), (x*.72, y, Z+H-.1), .18, .2); beam((x, y, Z+H-1.2), (x, y*.72, Z+H-.1), .18, .2)
        beam((x, -4.2, Z+H), (x, 4.2, Z+H), .32, .34)
    for y in (-3.9, 0, 3.9): beam((-4.7, y, Z+H+(.01 if y else .25)), (4.7, y, Z+H+(.01 if y else .25)), .34, .4)
    gable((0, 0, Z+H+.2), 10, 9, 2.4, PI/2, over=.5, eave=.5)
    c = V((0, 0, Z+3.4)); beam(c+V((0, 0, 1.2)), c, .12, .12, 'iron'); beam(c-V((0, 2.8, 0)), c+V((0, 2.8, 0)), .3, .42, 'wood'); box('iron', c-V((0, 0, .3)), (.4, .4, .5))
    for s in (-1, 1):
        y, pz = s*2.6, Z+.45
        for i in range(7): box('plank' if i % 3 else 'fresh', (-.9+.3*i, y, pz), (.29, 2.0+rnd.uniform(-.1, .1), .14), t=tone(.76, 1))
        for a in (-.7, .7): box('wood', (a, y, pz-.14), (.18, 2.0, .15))
        for a in (-1.0, 1.0):
            for b in (-.9, .9): beam((0, y, c.z-.1), (a, y+b, pz+.14), .05, .05, 'rope')
        for k, (dx, dy, r) in enumerate(((-3.0, .3, .5), (-2.3, -.5, .38), (-3.2, -.8, .3), (-2.1, .6, .24))):
            x, yy = dx*(-s), s*2.6+dy
            loft('stone', [ring(x, yy, r*.8, Z, 7), ring(x, yy, r, Z+r*.7, 7), ring(x, yy, r*.55, Z+r*1.35, 7)], [0, .04, .03], t=(.72, 1))
            for i in range(6): a, b = i/6*math.tau, (i+1)/6*math.tau; q = lambda a: (x+.14*math.cos(a), yy, Z+r*1.35+.1+.14*math.sin(a)); beam(q(a), q(b), .045, .045, 'iron')
    stones_in_boards(-5.2, 5.4, 1, (1.6, .8)); boards_in_stone(5.2, -5.25, 0, -1, (1.8, 1.0))

def scale_beside_the_store():
    'a small harbour weighs little. The house leans on the store, and its wall keeps the wind away'
    Z = HOUSES.UP
    edge_of_ground(4.2, 3.4, -4.6); slabs_and_boards(-3.8, 3.8, -4.2, 8)
    S = lambda o, u, w, h: Side((*o, Z), u, w, h, mat='rimcut', proud=5, z0=Z)
    # the store: 3.5 m of it stands behind the scale, as the wall on which the roof leans
    walls = [S((-3.8, -2.8), (1, 0, 0), 3.4, 4.2), S((-.4, -2.8), (0, 1, 0), 5.6, 4.2), S((-.4, 2.8), (-1, 0, 0), 3.4, 4.2), S((-3.8, 2.8), (0, -1, 0), 5.6, 4.2)]
    walls[0].door(1.7, 1.3, 2.3, mat='door', frame='wood', step=None); walls[3].window(2.8, 1.5, .6, .7, mat='wood', frame='wood')
    for w in walls: w.build()
    gable_wall((-3.8, -2.8, Z+4.2), (1, 0, 0), 3.4, 1.5, 'rimcut', z0=Z); P_ = Planks((-.4, 2.8), (-1, 0, 0), 3.4, 4.2); P_.door(1.7, 1.2, 2.1); P_.build(1.5)
    gable((-2.1, 0, Z+4.2), 5.6, 3.4, 1.5, PI/2, over=.4, eave=.4)
    stones_in_boards(-.4, 2.84, -1, (1.3, .7, .9)); boards_in_stone(-3.8, -2.87, 2.2, 1, (.5, 1.1, 1.6, .9))
    for y in (-2.5, 0, 2.5): beam((4.6, y, Z), (4.6, y, Z+2.6), .22, .22, 'wood'); beam((-.4, y, Z+3.5), (5.1, y, Z+2.55), .18, .2)
    beam((4.6, -2.75, Z+2.6), (4.6, 2.75, Z+2.6), .24, .24, 'wood')
    slope((5.35, -3.1, Z+2.55), (5.35, 3.1, Z+2.55), (-.45, 3.1, Z+3.55), (-.45, -3.1, Z+3.55), .36, lump=.08)
    for k in range(2): box('rimblock', (4.6, -2.5, Z+k*.42), (.46, .46, .4), t=tone(.84, 1))
    for i in range(6): box('plank', (4.6, -.9+i*.36, Z), (.12, .34, 1.0), t=tone(.74, 1))
    beam((2.2, -2.75, Z+2.9), (2.2, 2.75, Z+2.9), .2, .24, 'wood'); bronze_scale((2.2, 0, Z+2.1), 1.25, 1.15, .55)
    chest_of_weights(1.2, -2.0, -1); chest_of_weights(1.6, 2.1, 1)

SCALE = ['crag', 'rimcut', 'rimblock', 'thatch', 'plank', 'fresh', 'bark', 'bronze', 'door', *BASIC]
MILL = ['stone', 'cut', 'earth', 'thatch', 'door', *BASIC]
SPECIAL = {
    'mill-in-the-stream': (mill_in_stream, MILL),
    'mill-below-a-pond': (mill_below_pond, MILL+['crag', 'plank', 'water']),
    'mill-two-wheels': (mill_two_wheels, MILL+['sack', 'rope']),
    'mill-broken': (mill_broken, MILL),
    'scale-half-stone-half-planks': (scale_half_and_half, SCALE),
    'scale-two-houses-one-roof': (scale_two_houses, SCALE),
    'scale-for-heavy-loads': (scale_for_heavy_loads, SCALE+['stone', 'rope']),
    'scale-beside-the-store': (scale_beside_the_store, SCALE)}
if __name__ == '__main__':
    for name in sys.argv[2:] or SPECIAL:
        make, paints = SPECIAL[name]; img = start(name, paints); rnd.seed(name); make()
        os.makedirs(sys.argv[1], exist_ok=True); save(os.path.abspath(os.path.join(sys.argv[1], name+'.glb')), img)
        print(name, sum(len(f[0])-2 for p in PARTS.values() for f in p), 'triangles')
