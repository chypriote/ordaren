# The special buildings outside Valmor in the new style. python3 special.py <out folder> [name ...]
# The folder special holds the files. The page special/index.html shows them. Like houses.py, it forks to drop hidden faces.
# The parts and the paint are in kit.py and houses.py. Meters, z up, front toward -y.
import functools, os, sys; sys.path.insert(0, os.environ.get('KIT', os.path.dirname(os.path.abspath(__file__))))
from houses import *
import build as BUILD_
from shrink import shrink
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
def outward(mat, pts, away, *a):
    'a flat face whose front looks the way of away'
    n = (pts[1]-pts[0]).cross(pts[2]-pts[0])
    face(mat, pts if n.dot(V(away)) > 0 else pts[::-1], *a)

# ---------- brick kilns: round brick ovens near clay, and long roofs where the bricks dry
def kiln_oven(x, y, R_=3.0, H=5.0, door=-PI/2, n=16):
    loft('brick', [ring(x, y, R_*1.05, 0, n), ring(x, y, R_, .8, n), ring(x, y, R_*.93, H*.5, n), ring(x, y, R_*.78, H*.76, n), ring(x, y, R_*.52, H*.93, n), ring(x, y, R_*.26, H, n)], [0, .05, .06, .06, .05, 0], t=(.78, 1), tri=True)
    for z, r in ((.8, 1.02), (H*.5, .95)): loft('block', [ring(x, y, R_*r, z, n), ring(x, y, R_*r*.995, z+.28, n)], t=(.8, 1), tri=False, top=False)
    loft('brick', [ring(x, y, R_*.24, H-.05, 8), ring(x, y, R_*.22, H+.7, 8)], t=(.7, .9), tri=False, top=False); face('dark', ring(x, y, R_*.22, H+.66, 8), (1, 1, 1))
    d = V((math.cos(door), math.sin(door), 0)); s = V((-d.y, d.x, 0)); M = Matrix((s, -d, (0, 0, 1))).transposed(); c = V((x, y, 0))+d*(R_*.98)
    box('brick', c, (1.9, .9, 2.1), M, tone(.8, 1)); P = at(c+d*.46, s)[0]
    face('dark', [P(-.6, 0), P(.6, 0), P(.6, 1.15), P(0, 1.6), P(-.6, 1.15)], (1, 1, 1)); face('lit', [P(-.38, .05, .02), P(.38, .05, .02), P(.24, .62, .02), P(0, .9, .02), P(-.24, .62, .02)], (1, .75, .5))
    voussoirs(P, [(-.62, 0), (-.62, 1.15), (0, 1.66), (.62, 1.15), (.62, 0)], 'block', 9, .28, .12, .1)

def drying_roof(x0, x1, y, w=4.4):
    'a long roof of rushes on posts. Below it lie the bricks that are not burnt yet'
    n = max(2, round((x1-x0)/2.8))
    for i in range(n+1):
        x = x0+(x1-x0)*i/n
        for s in (-1, 1): beam((x, y+s*w*.45, 0), (x, y+s*w*.45, 2.1), .2, .2)
        beam((x, y-w*.5, 2.05), (x, y+w*.5, 2.05), .14, .16)
    for s in (-1, 1): beam((x0-.2, y+s*w*.45, 2.12), (x1+.2, y+s*w*.45, 2.12), .16, .16)
    gable(((x0+x1)/2, y, 2.15), x1-x0, w*.9, 1.4, over=.4, eave=.35, th=.3)
    for i in range(int((x1-x0)/1.25)):
        for k in range(rnd.randint(1, 4)):
            for s in (-1, 1): box('raw', (x0+.75+i*1.25+rnd.uniform(-.03, .03), y+s*.75, k*.2), (.95, .55, .18), t=tone(.82, 1))

def clay_pit(x, y):
    loft('earth', [ring(x, y, 2.4, 0, 9), ring(x, y, 1.5, .55, 9), ring(x, y, .8, .9, 9)], [0, .15, .1], t=(.6, .8))

def kiln_one(): kiln_oven(-5.0, 0); drying_roof(-.8, 10.0, .4); clay_pit(-2.4, 4.0)
def kiln_two():
    kiln_oven(-9.0, 0, 3.0, 5.0); kiln_oven(-2.2, 1.2, 2.5, 4.3); drying_roof(1.8, 11.0, .4); clay_pit(-5.6, 5.0)
    for i in range(5):
        for k in range(3-i//2): box('brick', (-8.6+i*.6, -4.6, k*.24), (.55, .9, .22), t=tone(.8, 1))       # burnt bricks, ready to go
def kiln_in_the_slope():
    'people fill it from above and take the bricks out below'
    loft('earth', [rect(-1.2, 4.4, 14, 9.0, 0, 5, 3), rect(-1.2, 5.0, 13, 7.4, 2.2, 5, 3), rect(-1.2, 5.4, 11.6, 6.4, 4.1, 5, 3)], [0, .45, .3], t=(.7, .95))
    kiln_oven(0, 0, 3.1, 5.0); drying_roof(4.6, 13.4, -1.0)
    for x in (-1.0, 1.0): beam((x, 3.2, 4.25), (x, 1.9, 4.35), .14, .14)
    for i in range(6): box('woodlight', (0, 3.15-i*.25, 4.2+i*.03), (2.2, .23, .1), t=tone(.75, 1))       # the planks from the slope to the mouth above
    for i in range(12): a = -2.6; box('wood', (-7.4+i*.16, -.6+i*.5, i*.36), (1.5, .55, .18), t=tone(.7, .95))
def kiln_long():
    'a long vault with fire holes on the side, for a town that builds much'
    L, Y = 17.0, 3.0
    for s in (-1, 1): Side((-L/2 if s < 0 else L/2, s*Y, 0), (-s, 0, 0), L, 1.6, mat='brick', proud=8).build()
    A = [(-Y*math.cos(i/8*PI), 1.6+2.6*math.sin(i/8*PI)) for i in range(9)]; n = 10
    for i in range(n):
        x0, x1 = -L/2+L*i/n, -L/2+L*(i+1)/n; k = rnd.uniform(.985, 1.015)
        for (a, b), (c, d) in zip(A, A[1:]): outward('brick', [V((x0, a*k, b*k)), V((x0, c*k, d*k)), V((x1, c*k, d*k)), V((x1, a*k, b*k))], (0, a+c, b+d-3.2), tone(.8, 1), None, (1, 0, 0), rnd.uniform(0, 9))
    for s in (-1, 1):
        E = [V((s*L/2, a, b)) for a, b in A]
        for a, b in zip(E, E[1:]): outward('brick', [V((s*L/2, 0, 0)), a, b], (s, 0, 0), tone(.75, .9), None, (0, 1, 0))
        for y in (-Y, Y): outward('brick', [V((s*L/2, 0, 0)), V((s*L/2, y, 0)), V((s*L/2, y, 1.6))], (s, 0, 0), tone(.75, .9), None, (0, 1, 0))
    for x in (-6, -3, 0, 3, 6):
        box('block', (x, -Y-.08, .1), (1.0, .2, .9), t=tone(.8, 1)); box('dark', (x, -Y-.2, .18), (.6, .06, .6), t=(1, 1, 1)); box('lit', (x, -Y-.24, .22), (.4, .04, .28), t=(1, .7, .45))
    for x in (-6.8, -2.3, 2.3, 6.8): box('block', (x, 0, 3.9), (.35, 3.2, .45), t=tone(.8, 1))
    chimney(L/2+1.0, 0, 0, 9.0, 1.5, 'brick', 'block'); drying_roof(-9, 7, -8.0)

# ---------- schools of the priests: a round yard of 15 m, a cloister of 3 m around it, and the altar in the middle
def school(wall, roof, pillar, floor, yard, n=24, z=0, pil=16, roof_color=STRAW, thick=.42, a0=-PI/2):
    R_, O, H = 7.5, 10.6, 3.1
    P = lambda r, a, h: V((r*math.cos(a), r*math.sin(a), z+h))
    gap = math.tau/n if n < 16 else math.tau/24*1.6                      # the way in, toward -y
    A = [a0+gap/2+(math.tau-gap)*i/(n-1 if n < 16 else n) for i in range((n if n < 16 else n+1))]
    for a, b in zip(A, A[1:]):
        t = tone(.9, 1, .01); o = P(O, a, 0); u = P(O, b, 0)-o
        face(wall, [P(O, a, 0), P(O, b, 0), P(O, b, H), P(O, a, H)], t, o, u, rnd.uniform(0, 12))
        face(wall, [P(O-thick, b, 0), P(O-thick, a, 0), P(O-thick, a, H), P(O-thick, b, H)], tuple(.85*c for c in t), o, -u, rnd.uniform(0, 12))
        face(wall, [P(O, a, H), P(O, b, H), P(O-thick, b, H), P(O-thick, a, H)], tone(.85, 1), o, u)
        slope(P(R_-.45, b, 2.45), P(R_-.45, a, 2.45), P(O+.35, a, 3.2), P(O+.35, b, 3.2), .2, roof, roof_color, cells=(1, 1) if n < 16 else (1, 2), lump=.03, hem=.04)
        beam(P(R_, a, 2.4), P(R_, b, 2.4), .16, .2, 'wood')
        face(floor, [P(R_, a, .16), P(O-thick, a, .16), P(O-thick, b, .16), P(R_, b, .16)], tone(.82, 1), None, u)
        face(floor, [P(R_, a, 0), P(R_, a, .16), P(R_, b, .16), P(R_, b, 0)], tone(.7, .85), None, u)
    for a, s in ((A[0], 1), (A[-1], -1)):        # the ends of the wall at the way in
        face(wall, [P(O, a, 0), P(O, a, H), P(O-thick, a, H), P(O-thick, a, 0)][::s], tone(.8, .95)); beam(P(O-.2, a, 0), P(O-.2, a, H+.15), .5, .5, 'wood')
    for i in range(pil):
        a = a0+gap/2+(math.tau-gap)*(i+.5)/pil; pillar(P(R_, a, .16))
    N = 24                                       # the yard, and the ring that the dances wore into the ground
    rr = (1.9, 3.9, 5.5, R_-.02)
    for i in range(N):
        a, b = i/N*math.tau, (i+1)/N*math.tau; face(yard, [P(0, 0, .04), P(rr[0], a, .04), P(rr[0], b, .04)], tone(.85, 1))
        for k, (r0, r1) in enumerate(zip(rr, rr[1:])): face(yard, [P(r0, a, .04 if k != 2 else .04), P(r1, a, .04), P(r1, b, .04), P(r0, b, .04)], tone(.62, .72) if k == 1 else tone(.85, 1))
    loft('cut', [ring(0, 0, 1.4, z, 12), ring(0, 0, 1.3, z+.35, 12)], t=(.82, 1), tri=False); loft('cut', [ring(0, 0, .9, z+.35, 10), ring(0, 0, .85, z+1.2, 10)], t=(.82, 1), tri=False)
    for i in range(6): a = i*1.9; loft('stone', [ring(.45*math.cos(a), .45*math.sin(a), .22, z+1.2, 6), ring(.45*math.cos(a), .45*math.sin(a), .12, z+1.45+.05*(i % 3), 6)], [0, .05], t=(.7, 1))
    # the rooms of the priests and the room for the books, on the far side
    y0, y1, X = O-.15, O+3.6, 5.6
    for a_, b_ in (((-X, y1), (-X, y0-1.4)), ((X, y0-1.4), (X, y1)), ((X, y1), (-X, y1))):
        o = V((*a_, z)); u = V((*b_, z))-o; face(wall, [o, o+u, o+u+V((0, 0, H)), o+V((0, 0, H))], tone(.9, 1), o, u.normalized(), rnd.uniform(0, 12))
    for x, y, s in ((-X, y1, -1), (X, y0-.7, 1)): gable_wall((x, y, z+H), (0, s, 0), y1-y0+.7, 1.5, wall)
    gable((0, (y0-.7+y1)/2, z+H), 2*X, y1-y0+.7, 1.5, mat=roof, color=roof_color, over=.4, eave=.35, th=.24)
    for x in (-3.2, 0, 3.2): box('dark', (x, y1+.03, z+1.2), (.7, .06, .8), t=(1, 1, 1)); box('woodlight', (x, y1+.06, z+2.02), (1.0, .14, .14))

def post_of(mat, w=.4, sides=4, cap='wood', h=2.25):
    def make(p): loft(mat, [ring(p.x, p.y, w*.72, p.z, sides, .5), ring(p.x, p.y, w*.66, p.z+h, sides, .5)], t=(.82, 1), tri=False); box(cap, p+V((0, 0, h-.06)), (w*1.25, w*1.25, .14))
    return make

def school_tranelle(): school('brick', 'thatch', post_of('block', .36), 'block', 'tan')
def school_varagne(): school('earth', 'thatch', post_of('earth', .62), 'earth', 'clay')
def school_neresol(): school('lava', 'thatch', post_of('lava', .5), 'lava', 'soil')
def school_medrenne(): school('log', 'turf', post_of('log', .36, 8), 'logpale', 'field', n=12, pil=12, roof_color=MOSS)
def school_mere():
    'on stilts, with a floor of planks and few stones on the altar, because everything must be light'
    platform(-11.6, -11.6, 11.6, 14.6, most=3.9)
    school('plank', 'thatch', post_of('bark', .24, 6), 'woodlight', 'plank', z=HOUSES.UP, thick=.14)
    ladder(-1.5, -11.6)

# ---------- horns of the tide watch: a horn of wood, 4 m long, on a stand that turns
def horn(x, y, z, ang=-PI/2):
    d = V((math.cos(ang), math.sin(ang), 0)); s = V((-d.y, d.x, 0)); c = V((x, y, z))
    loft('wood', [ring(x, y, .32, z, 8), ring(x, y, .22, z+.75, 8)], t=(.7, 1))
    pts = [(-2.0, .07, 1.05), (-1.0, .11, 1.0), (.2, .17, .97), (1.2, .26, 1.0), (1.75, .36, 1.07), (2.0, .52, 1.14)]
    R_ = [[c+d*q+V((0, 0, h))+s*r*math.cos(i/8*math.tau)+V((0, 0, r*math.sin(i/8*math.tau))) for i in range(8)] for q, r, h in pts]
    for A, B in zip(R_, R_[1:]):
        for i in range(8): j = (i+1) % 8; face('woodlight', (A[i], A[j], B[j], B[i]), tone(.75, 1), None, d)
    face('dark', R_[-1], (1, 1, 1))
    for k in (1, 3, 4):
        for i in range(8): beam(R_[k][i], R_[k][(i+1) % 8], .07, .07, 'iron')

def horn_roof(x, y, z, w=3.4, d=5.0, h=2.3):
    for a in (-1, 1):
        for b in (-1, 1): beam((x+a*w*.45, y+b*d*.38, z), (x+a*w*.45, y+b*d*.38, z+h), .16, .16)
        beam((x+a*w*.45, y-d*.45, z+h), (x+a*w*.45, y+d*.45, z+h), .16, .18)
    gable((x, y, z+h+.05), d*.8, w, 1.2, PI/2, over=.4, eave=.4, th=.25)

def watch_floor(x, y, z, w, d):
    for i in range(int(w/.4)): box('plank', (x-w/2+.2+i*(w-.4)/(int(w/.4)-1), y, z-.14), ((w-.4)/(int(w/.4)-1)-.02, d, .14), t=tone(.74, 1))
    for a in (-1, 1): beam((x-w/2, y+a*(d/2-.2), z-.26), (x+w/2, y+a*(d/2-.2), z-.26), .2, .22)
    C = [(-w/2+.1, -d/2+.1), (w/2-.1, -d/2+.1), (w/2-.1, d/2-.1), (-w/2+.1, d/2-.1)]
    for i in (0, 1, 2, 3):
        a, b = V((x+C[i][0], y+C[i][1], z)), V((x+C[(i+1) % 4][0], y+C[(i+1) % 4][1], z))
        for k in range(3): p = a.lerp(b, k/3); beam(p, p+V((0, 0, 1.0)), .09, .09)
        beam(a+V((0, 0, .95)), b+V((0, 0, .95)), .07, .09, 'woodlight')

def long_ladder(x, y, z, lean=2.2):
    a, b = V((x, y-lean, 0)), V((x, y, z+.9))
    for s in (-1, 1): beam(a+V((s*.4, 0, 0)), b+V((s*.36, 0, 0)), .11, .11, 'woodlight')
    n = int(z/.38)
    for i in range(1, n+2): p = a.lerp(b, i/(n+3)); beam(p-V((.43, 0, 0)), p+V((.43, 0, 0)), .06, .06, 'wood', ends=False)

def horn_four_posts():
    Z = 17.0
    for a in (-1, 1):
        for b in (-1, 1): beam((a*3.2, b*3.2, 0), (a*2.1, b*2.1, Z), .42, .42, 'bark')
    for z0, z1 in ((.6, 5.6), (5.6, 10.6), (10.6, 16.4)):
        q = lambda z, a, b: V((a*(3.2-1.1*z/Z), b*(3.2-1.1*z/Z), z))
        for c0, c1 in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))): beam(q(z0, *c0), q(z1, *c1), .14, .14); beam(q(z1, *c0), q(z1, *c1), .16, .16)
    watch_floor(0, 0, Z, 5.2, 5.2); horn_roof(0, 0, Z); horn(0, 0, Z); long_ladder(0, -2.7, Z)

def horn_one_trunk():
    'one thick trunk is quicker to replace than four posts'
    Z = 17.0
    loft('bark', [ring(0, 0, r, z, 10) for z, r in ((0, .9), (1.0, .68), (9, .55), (Z-.3, .46), (Z+3.4, .3))], [0, .05, .05, .04, 0], t=(.72, 1))
    for i in range(3):
        a = i*math.tau/3+.5; p = V((9*math.cos(a), 9*math.sin(a), 0)); beam(p, (0, 0, Z-1.6), .1, .1, 'rope'); loft('wood', [ring(p.x, p.y, .22, 0, 6), ring(p.x, p.y, .18, .8, 6)], t=(.7, 1))
    for x in (-1.5, 1.5):
        for y in (-1.6, 1.6): beam((0, 0, Z-2.4), (x, y, Z-.3), .18, .18)
    watch_floor(0, 0, Z, 4.2, 4.4); horn(0, -1.2, Z, -PI/2); horn_roof(0, 0, Z+.02, 3.2, 3.6, 2.5); long_ladder(0, -2.3, Z)

def horn_on_a_rock():
    'no Tarlin eats stone, so this is the oldest place of the town'
    loft('crag', [ring(0, 0, r, z, 9) for z, r in ((0, 7.0), (4.6, 5.9), (9.4, 5.1), (13.9, 4.3))], [0, .9, .8, .3], t=(.7, 1))
    Z = 14.0
    S = [Side((-3.0, -1.6, Z), (1, 0, 0), 2.8, 2.1, mat='rimcut', proud=4, z0=Z), Side((-.2, -1.6, Z), (0, 1, 0), 3.4, 2.1, mat='rimcut', proud=4, z0=Z),
         Side((-.2, 1.8, Z), (-1, 0, 0), 2.8, 2.1, mat='rimcut', proud=4, z0=Z), Side((-3.0, 1.8, Z), (0, -1, 0), 3.4, 2.1, mat='rimcut', proud=4, z0=Z)]
    S[0].door(1.4, .9, 1.7, mat='door', frame='wood', step=None); S[3].window(1.7, 1.0, .5, .5, mat='wood', frame='wood')
    for s in S: s.build()
    for y in (-1.6, 1.8): gable_wall((-3.0 if y < 0 else -.2, y, Z+2.1), (1 if y < 0 else -1, 0, 0), 2.8, 1.0, 'rimcut', z0=Z)
    gable((-1.6, .1, Z+2.1), 3.4, 2.8, 1.0, PI/2, over=.35, eave=.35, th=.25)
    horn(1.9, 0, Z, -.3)
    for i in range(20): a = i*.16; box('rimblock', (-1.2+4.9*math.cos(-2.4+a*.9)*(1+.02*i), 4.9*math.sin(-2.4+a*.9)+0, .2+i*.66), (1.5, .7, .24), Matrix.Rotation(-2.4+a*.9, 3, 'Z'), tone(.75, 1))

def horn_on_the_store():
    'on the coast the shore is high already, so a few short posts are enough'
    Z = HOUSES.UP
    loft('crag', [rect(0, 0, w, d, z, 5, 3) for w, d, z in ((19, 11, 0), (17.6, 9.6, 4), (18, 10, 8), (16.6, 8.6, Z))], [0, .6, .6, 0], t=(.72, 1))
    S = [Side((-7.5, -3.5, Z), (1, 0, 0), 15, 4.2, mat='rimcut', proud=12, z0=Z), Side((7.5, -3.5, Z), (0, 1, 0), 7, 4.2, mat='rimcut', proud=5, z0=Z),
         Side((7.5, 3.5, Z), (-1, 0, 0), 15, 4.2, mat='rimcut', proud=12, z0=Z), Side((-7.5, 3.5, Z), (0, -1, 0), 7, 4.2, mat='rimcut', proud=5, z0=Z)]
    for x in (2.5, 7.5, 12.5): S[0].door(x, 2.2, 2.6, mat='door', frame='wood', step=None)
    for s in S: s.build()
    for x, s in ((-7.5, -1), (7.5, 1)): gable_wall((x, -3.5*s, Z+4.2), (0, s, 0), 7, 2.6, 'rimcut', z0=Z)
    gable((0, 0, Z+4.2), 15, 7, 2.6, over=.5, eave=.5)
    y = 19.0
    for a in (-1.8, 1.8):
        for b in (-1.7, 1.7): beam((5.0+a, b, Z+4.2+2.6*(1-abs(b)/3.5)), (5.0+a, b, y), .26, .26)
    watch_floor(5.0, 0, y, 4.4, 4.4); horn(5.0, 0, y); horn_roof(5.0, 0, y)

# ---------- water tanks of the Sorenai: vaults of salt blocks, half in the ground. Wind blows salt over them
def salt_drift(cx, cy, rx, ry_, h, hole=-PI/2, n=30):
    'salt that the wind brings. It leaves the door open'
    rows = []
    for k, (f, zz) in enumerate(((1.0, h), (1.18, h*.5), (1.45, .02))):
        row = []
        for i in range(n):
            a = i/n*math.tau; x, y = math.cos(a), math.sin(a); m = (abs(x)**4+abs(y)**4)**.25; open_ = min(1, max(0, (abs(math.atan2(math.sin(a-hole), math.cos(a-hole)))-.16)/.4))
            z = zz*open_*(1+.35*math.sin(a*3+1)) if k < 2 else .02; row.append(V((cx+x/m*rx*(f if k else .97), cy+y/m*ry_*(f if k else .97), z)))
        rows.append(row)
    for a, b in zip(rows[::-1], rows[-2::-1]):
        for i in range(n): j = (i+1) % n; p, q, r, s = a[i], a[j], b[j], b[i]; [face('blownsalt', f, tone(.86, 1, .012)) for f in ((p, q, r), (p, r, s))]

def vault_along_x(x0, y, L, R_=2.5, H=.55, UP=1.45, ends=(True, True), door=None):
    salt_vault((x0, y, 0), (1, 0, 0), L, R_, H, UP, w=2.0, step=1.6)
    if ends[0]: salt_end((x0, y, 0), (-1, 0, 0), R_, H, UP, C=.9)
    if ends[1]: salt_end((x0+L, y, 0), (1, 0, 0), R_, H, UP, C=.9)

def water_door(x, y, L=1.6, H=.9, UP=.55):
    salt_porch((x, y, 0), (0, -1, 0), L, .6, H, UP, 'open')

def tank_long():
    vault_along_x(-12.5, 0, 25, 2.5); water_door(-6.0, -2.1); salt_drift(0, 0, 12.6, 2.55, 1.0, hole=-1.92)
    for x in (-8, 0, 8): loft('saltblock', [ring(x, 0, .32, 2.0, 6), ring(x, 0, .22, 2.6, 6)], t=(.8, 1)); face('dark', ring(x, 0, .18, 2.62, 6), (1, 1, 1))
def tank_three():
    for y in (-4.0, 0, 4.0): vault_along_x(-10, y, 20, 2.15, .6, 1.35)
    water_door(-4.0, -5.7, 1.8); salt_drift(0, 0, 10.1, 6.1, 1.05, hole=-1.9)
    for x in (-6, 2, 7): loft('saltblock', [ring(x, 0, .32, 1.85, 6), ring(x, 0, .22, 2.45, 6)], t=(.8, 1)); face('dark', ring(x, 0, .18, 2.47, 6), (1, 1, 1))
def tank_in_the_lava():
    'at an old volcano a wall of salt closes the tube, and the water comes down from the crater'
    n = 14
    def arch(y, R_, H): return [V((-R_*math.cos(i/n*PI), y+rnd.uniform(-.25, .25)*(0 < i < n), H*math.sin(i/n*PI)**.8)) for i in range(n+1)]
    O = [arch(y, r, h) for y, r, h in ((0, 8.4, 7.6), (6, 9.6, 8.8), (13, 10.0, 10.5), (20, 7.0, 13.0), (25, 2.5, 14.5))]
    for A, B in zip(O, O[1:]):
        for i in range(n): p, q, r, s = A[i], A[i+1], B[i+1], B[i]; [outward('lava', list(f), sum(f, V((0, 0, 0)))/3-V((0, sum(v.y for v in f)/3, -1)), tone(.72, 1)) for f in ((p, q, r), (p, r, s))]
    inner = arch(0, 4.0, 4.2)
    for i in range(n): outward('lava', [O[0][i], O[0][i+1], inner[i+1], inner[i]], (0, -1, 0), tone(.7, .95))
    P = at((0, .5, 0), (1, 0, 0))[0]; z = 0
    while z < 4.1:
        h = rnd.uniform(.4, .5); half = 4.0*math.sqrt(max(0, 1-(min(z+h*.5, 4.15)/4.2)**2.5)); x = -half
        while x < half-.15:
            x1 = min(half, x+rnd.uniform(.6, 1.0))
            if not (z < 1.5 and x1 > -.6 and x < .6): tile_([P(x, z), P(x1, z), P(x1, z+h), P(x, z+h)], V((0, -1, 0)), rnd.uniform(.03, .1), salt_tone())
            x = x1
        z += h
    face('dark', [P(-.65, 0, -.3), P(.65, 0, -.3), P(.65, 1.55, -.3), P(-.65, 1.55, -.3)], (1, 1, 1)); box('saltblock', P(0, 1.5, .05), (1.7, .4, .3))
    top = sum(O[-1], V((0, 0, 0)))/len(O[-1])          # the far end of the tube is full of old lava
    for a, b in zip(O[-1], O[-1][1:]+O[-1][:1]): outward('lava', [top, a, b], (0, 1, 0), tone(.7, .95))       # down to the ground too
    line = [row[3]+V((0, 0, .15)) for row in O][::-1]+[V((-6.4, -2.2, .25))]      # the channel from the crater lies on the rock
    for a, b in zip(line, line[1:]): beam(a, b, .8, .24, 'saltblock')
def tank_poor():
    'the clan shows it to strangers, so slave hunters believe that this is all'
    vault_along_x(-2.3, 0, 4.6, 1.3, .35, .85); water_door(0, -1.1, 1.1, .5, .35); salt_drift(0, 0, 2.4, 1.35, .55)

KILN = ['brick', 'block', 'raw', 'thatch', 'earth', 'lit', *BASIC]; HORN = ['thatch', 'plank', 'rope', 'bark', *BASIC]; TANK = ['saltblock', 'blownsalt', *BASIC]
SCHOOL = ['thatch', 'cut', 'stone', *BASIC]
# ---------- halls of the orders outside Valmor
def two_signs():
    'the banner of Quintavorn, and that of Tessalorn beside it in the same rows, so the image is not too high'
    im, rep = banner_paint('quintavorn'); im = np.array(im); h = len(im)
    t = np.ones((h, 164, 3))*hexc('#163046'); a = Image.open(ARMS % 'tessalorn').convert('RGBA').resize((150, 150)); q = np.asarray(a)/255; y = (h-150)//2; k = q[..., 3:]
    t[y:y+150, 7:157] = t[y:y+150, 7:157]*(1-k)+q[..., :3]*k; im[:, 170:334] = t[::-1]
    return im, rep

MAKE['two-signs'] = two_signs

def hall_divided():
    'each half keeps its own door. A wall goes through the middle of the room and out to the steps'
    BUILD_.hall('quintavorn', 'four', 'stone', 'cut', 'right')
    D = 30; y0 = -D/2; P = at((0, y0, 0), (1, 0, 0))[0]
    for k in range(9): stone_beam('cut', P(-1.55, .9+k*.46+.23, .18), P(1.55, .9+k*.46+.23, .18), .5, .44, long=.95, j=.03)       # the great door is closed
    for k in range(8): box('stone', (0, y0-2.2, .9+k*.36), (.7, 3.3-k*.1, .35), t=tone(.84, 1))
    box('cut', (0, y0-2.2, 3.78), (.85, 2.7, .2))
    for x in (-4.1, 4.1): arched_door(P, 1.5, 2.6, .9, 'door', 'cut', stones_=7, ringw=.32)
    n = len(PARTS['']); banner(P, -4.1, 7.9, 1.64, 3.95, 'quintavorn', e=.56, tip=.45)
    PARTS[''][n:] = [(pts, [(u+170/W, v) for u, v in uv] if mat == 'quintavorn' else uv, mat, c) for pts, uv, mat, c in PARTS[''][n:]]
    greyer()

def hall_poor():
    'a poor order sells the stones of its hall and fills the holes with brick'
    BUILD_.hall('quintavorn', 'four', 'stone', 'cut', 'right', poor=True)

def greyer(k=(.77, .78, .82)):      # the stone and the slates of Foscar are grey, darker than those of Valmor. Brick and thatch stay
    PARTS[''] = [(pts, uv, mat, ([tuple(a*b for a, b in zip(q, k)) for q in c] if isinstance(c[0], (tuple, list)) else tuple(a*b for a, b in zip(c, k))) if mat in ('stone', 'cut', 'slate', 'block', 'castle') else c) for pts, uv, mat, c in PARTS['']]
def hall_belisond(): BUILD_.hall('belisond', 'arch', 'stone', 'cut', 'right'); greyer()
def hall_luctarond(): BUILD_.hall('luctarond', 'four', 'stone', 'cut', 'left'); greyer()

# ---------- the inns outside Valmor: one long house of 18 x 7 m, and the place of the owner, about 8 x 5 m, at one of four places
OWNER = dict(behind=(5.0, 6.0, 0), middle=(0, 6.0, 0), line=(13.0, 0, 0), road=(-5.5, -6.0, 0))

def inn_well(x, y):
    draw_well(x, y)
    for dx in (3, 8):
        for dy in (-1.8, 1.8): beam((x+dx, y+dy, 0), (x+dx, y+dy, 2.3), .18, .18)
    for dy in (-1.8, 1.8): beam((x+2.8, y+dy, 2.35), (x+8.2, y+dy, 2.35), .16, .18)

def inn_neresol(pos):
    'the walls must stay low, so the guests sleep on the flat roof below cloths'
    S = body(-9, -3.5, 9, 3.5, 2.7, 'lava', proud=14, **LAVA); F, R_, B, L = S['F'], S['R'], S['B'], S['L']
    dx = dict(behind=4.0, middle=9.0, line=7.0, road=12.0)[pos]; F.door(dx, 1.5, 2.1, **LD)
    for x in (2.0, 6.4, 10.6, 15.4):
        if abs(x-dx) > 1.6: F.window(x, 1.05, .8, .8, shut='lr' if x < 9 else 'r', **LW)
    B.window(3.0, 1.1, .6, .6, shut='c', **LW); B.window(14.5, 1.1, .6, .6, shut='l', **LW); R_.window(3.5, 1.1, .6, .6, **LW); set_up(S)
    flat(-9, -3.5, 9, 3.5, 2.7, step=1.1)
    for i in range(10): box('black', (-10.4+i*.36, 1.2, 0), (.38, 1.2, (i+1)*.33), t=tone(.75, 1))       # the stair to the roof
    for x, c in ((-6, 0), (-.6, 1), (4.8, 2)):
        C = [(x-2.2, -2.6), (x+2.2, -2.6), (x+2.2, 2.6), (x-2.2, 2.6)]
        for a, b in C: beam((a, b, 3.1), (a, b, 5.0+rnd.uniform(-.1, .1)), .09, .09)
        top = [V((C[0][0], C[0][1], 5.0)), V((C[1][0], C[1][1], 5.0)), V((C[2][0], C[2][1], 5.0)), V((C[3][0], C[3][1], 5.0))]; m = V((x, 0, 4.7)); col = [(.86, .5, .4), (.9, .85, .68), (.62, .68, .52)][c]
        for a, b in zip(top, top[1:]+top[:1]): face('linen', [a, b, m], col); face('linen', [b, a, m], tuple(.7*v for v in col))
    ox, oy, _ = OWNER[pos]; O = body(ox-4, oy-2.5, ox+4, oy+2.5, 2.4, 'lava', proud=5, **LAVA)
    O['F' if pos == 'road' else 'B'].door(3.0, 1.1, 1.95, **LD); O['R'].window(2.2, 1.05, .6, .6, **LW); set_up(O); flat(ox-4, oy-2.5, ox+4, oy+2.5, 2.4, over=.4, step=1.1)
    inn_well(-6, -9.0 if pos != 'road' else 8.5)

def inn_varagne(pos):
    'the poles are short, so each room is only 4 m wide. The inn is 20 m long, with two floors and a wall around the yard'
    kw = dict(mat='earth', lump=.07, cells=1.7, proud=0, t=(.93, 1)); W_ = dict(mat='wood', frame='wood')
    X, Y, H = 10.0, 2.2, 5.4; S = four_walls(X, Y, 0, H, **kw); F, R_, B, L = S
    dx = dict(behind=6.0, middle=9.5, line=8.0, road=14.0)[pos]; F.door(dx, 2.0, 2.4, step=None, **W_)
    for x in (2.0, 4.4, 12.4, 16.4, 18.2):
        if abs(x-dx) > 1.8: F.window(x, 1.1, .8, .9, shut='c' if x > 10 else 'lr', **W_)
    for x in (2.4, 5.4, 8.4, 11.4, 14.4, 17.4): F.window(x, 3.6, .6, .75, shut='l', **W_); B.window(x+.3, 3.6, .6, .75, shut='c', **W_)
    B.door(5.0, 1.2, 2.1, step=None, **W_); R_.window(2.2, 3.6, .6, .75, **W_)
    for s in S: s.build()
    beam((-X-.1, -Y-.06, 2.75), (X+.1, -Y-.06, 2.75), .18, .22); mill_roof_(X, Y, H, 2.2)
    stair_ = 11
    for i in range(stair_): box('earth', (X+.75, 2.0-i*.4, 0), (1.3, .42, 2.8*(i+1)/stair_), t=tone(.82, 1))
    box('dark', (X+.06, -2.0, 2.8), (.08, 1.0, 1.9), t=(1, 1, 1))
    ox, oy = dict(behind=(6.0, 7.0), middle=(0, 7.0), line=(16.0, 0), road=(-5.0, -6.4))[pos]
    O = [Side((ox-4, oy-2.2, 0), (1, 0, 0), 8, 2.7, **kw), Side((ox+4, oy-2.2, 0), (0, 1, 0), 4.4, 2.7, **kw), Side((ox+4, oy+2.2, 0), (-1, 0, 0), 8, 2.7, **kw), Side((ox-4, oy+2.2, 0), (0, -1, 0), 4.4, 2.7, **kw)]
    O[0 if pos == 'road' else 2].door(3.0, 1.1, 2.0, step=None, **W_); O[3].window(1.8, 1.1, .6, .7, **W_)
    for s in O: s.build()
    for x, u in ((ox-4, -1), (ox+4, 1)): gable_wall((x, oy-2.2*u, 2.7), (0, u, 0), 4.4, 1.7, 'earth')
    gable((ox, oy, 2.7), 8, 4.4, 1.7, over=.45, eave=.5)
    yb = 13.0
    for a, b in (((-11, Y), (-11, yb)), ((-11, yb), (11, yb)), ((11, yb), (11, Y))):
        a, b = V((*a, 0)), V((*b, 0)); u = (b-a).normalized(); M = Matrix((u, V((-u.y, u.x, 0)), (0, 0, 1))).transposed(); l = (b-a).length; n = max(1, round(l/2.2))
        for i in range(n): c = a+u*l*(i+.5)/n; box('earth', c, (l/n+.01, .45, 1.9+rnd.uniform(-.06, .06)), M, tone(.86, 1), ('bottom',)); box('thatch', c+V((0, 0, 1.9)), (l/n, .68, .22), M, tone(.8, 1))
    inn_well(-7.5, 10.0)

def mill_roof_(X, Y, Z, RISE):
    gable_wall((-X, Y, Z), (0, -1, 0), 2*Y, RISE, 'earth'); gable_wall((X, -Y, Z), (0, 1, 0), 2*Y, RISE, 'earth'); gable((0, 0, Z), 2*X, 2*Y, RISE, over=.6, eave=.65)

def inn_medrenne(pos):
    'short logs with posts between them, and a roof of grass'
    S = log_house(-9, -3.5, 9, 3.5, 2.6); F = S['F']
    dx = dict(behind=4.0, middle=9.0, line=7.0, road=12.0)[pos]; F.door(dx, 1.5)
    for x in (2.0, 6.4, 10.8, 15.6):
        if abs(x-dx) > 1.7: F.window(x, shut='l' if x > 9 else '')
    S['B'].window(3.5, shut='c'); S['B'].window(14.0); S['L'].window(3.5); finish_logs(S, 2.8, 'LR'); turfed(-9, -3.5, 9, 3.5, 2.6, 2.8, ry=0)
    ox, oy, _ = OWNER[pos]; O = log_house(ox-4, oy-2.5, ox+4, oy+2.5, 2.2, 'logpale'); O['F' if pos == 'road' else 'B'].door(3.0); O['R'].window(2.5); finish_logs(O, 1.8, 'LR'); turfed(ox-4, oy-2.5, ox+4, oy+2.5, 2.2, 1.8, ry=0)
    for i in range(9): box('woodlight', (-10.8, 1.6-i*.4, .28*i), (1.3, .36, .12), t=tone(.75, 1))       # the stair to the sleeping room
    for y in (1.6, -1.6): beam((-11.4, y, 0), (-11.4, y, .3+.28*(1.6-y)/.4), .12, .12)
    inn_well(-6, -9.0 if pos != 'road' else 8.5)

def inn_mere(pos):
    'the stilts carry only one floor, so the beds are behind the main room'
    Z = HOUSES.UP
    X0, X1, Y0, Y1 = dict(end=(-10, 14.5, -5.5, 5.5), back=(-10, 10, -5.5, 10.0), ladder=(-10, 10, -10.0, 5.5), apart=(-10, 10, -5.5, 5.5))[pos]
    platform(X0, Y0, X1, Y1, most=3.6)
    S = shell(-9, -3.2, 6.5, 3.4, 2.6); S['F'].door(8.0, 1.4, 2.1)
    for x in (2.0, 5.0, 11.0, 13.6): S['F'].window(x, shut='lr')
    for x in (3.0, 9.0, 13.0): S['B'].window(x, w=.65, shut='c')
    finish(S, 2.0, 'LR'); reeds(-9, -3.2, 6.5, 3.4, 2.6, 2.0, poles=(.6,))
    ox, oy = dict(end=(10.4, 0), back=(4.0, 7.0), ladder=(5.5, -7.0), apart=(17.0, 0))[pos]
    if pos == 'apart': platform(13.4, -4.2, 20.6, 4.2, mat='fresh', deck='fresh', most=3.4); [box('plank', (10+3.4*(i+.5)/9, 0, Z-.1), (.36, 1.4, .1), t=tone(.74, 1)) for i in range(9)]; [beam((10, s*.72, Z+.9), (13.4, s*.72, Z+.9), .07, .07, 'rope') for s in (-1, 1)]; [beam((x, s*.72, Z), (x, s*.72, Z+.95), .09, .09) for x in (10, 13.4) for s in (-1, 1)]
    O = shell(ox-2.6, oy-2.4, ox+2.6, oy+2.4, 2.2, 'fresh' if pos == 'apart' else 'plank'); O['F'].door(1.6); O['F'].window(3.8, w=.6); finish(O, 1.5, 'LR'); reeds(ox-2.6, oy-2.4, ox+2.6, oy+2.4, 2.2, 1.5)
    ladder(-3.0, Y0); rail((-1.9, Y0+.15), (X1-.15, Y0+.15)); rail((X0+.15, Y0+.15), (-4.1, Y0+.15)); rail((X0+.15, Y1-.15), (X0+.15, Y0+.15))

# ---------- village ovens of Neresol, of lava stone, with a seat of stone for each house
def dome_oven(x, y, r, h, mouths=(-PI/2,), n=14):
    loft('lava', [ring(x, y, r*1.08, 0, n), ring(x, y, r*1.05, h*.25, n), ring(x, y, r*.93, h*.55, n), ring(x, y, r*.66, h*.83, n), ring(x, y, r*.22, h, n)], [0, .06, .07, .06, .03], t=(.72, 1))
    for a in mouths:
        d = V((math.cos(a), math.sin(a), 0)); s = V((-d.y, d.x, 0)); P = at(V((x, y, 0))+d*(r*1.14), s)[0]
        face('dark', [P(-.6, .35), P(.6, .35), P(.6, .95), P(0, 1.35), P(-.6, .95)], (1, 1, 1)); face('lit', [P(-.35, .38, .02), P(.35, .38, .02), P(.2, .72, .02), P(-.2, .72, .02)], (1, .75, .5))
        voussoirs(P, [(-.62, .35), (-.62, .95), (0, 1.4), (.62, .95), (.62, .35)], 'black', 9, .3, .2, .35); box('black', P(0, 0, -.2), (1.7, .9, .35), Matrix((s, -d, (0, 0, 1))).transposed())
    chimney(x, y, h-.25, h+1.0, .7, 'lava', 'black')

def seat(x, y, a):
    'one seat for one house. a: the way from the oven to the seat'
    M = Matrix.Rotation(a+PI/2, 3, 'Z'); box('lava', (x, y, 0), (.62+rnd.uniform(-.08, .08), .5, .42+rnd.uniform(-.06, .06)), M, tone(.72, 1), ('bottom',))

def seat_rings(radii, a0=0, a1=math.tau, gaps=(), step=1.05, cx=0, cy=0):
    for k, r in enumerate(radii):
        n = int(r*(a1-a0)/step)
        for i in range(n):
            a = a0+(a1-a0)*(i+.5*(k % 2)+.25)/n
            if not any(abs(math.atan2(math.sin(a-g), math.cos(a-g))) < .17 for g in gaps): seat(cx+r*math.cos(a), cy+r*math.sin(a), a)

def yard_floor(mat, r, z=.05, n=24, cx=0, cy=0, t=(.8, 1)):
    for i in range(n): face(mat, [(cx, cy, z), (cx+r*math.cos(i/n*math.tau), cy+r*math.sin(i/n*math.tau), z), (cx+r*math.cos((i+1)/n*math.tau), cy+r*math.sin((i+1)/n*math.tau), z)], tone(*t))

def loaves(x, y, n): box('plank', (x, y, .5), (n*.5, .6, .1)); [beam((x+a, y, 0), (x+a, y, .5), .14, .14) for a in (-n*.22, n*.22)]; [loft('tan', [ring(x-n*.22+i*.45, y, .2, .6, 7), ring(x-n*.22+i*.45, y, .14, .76, 7)], t=(.8, 1)) for i in range(n)]

def oven_ring(): yard_floor('soil', 10.2); dome_oven(0, 0, 2.5, 2.3); seat_rings((7.0, 8.3, 9.6), gaps=(-PI/2, PI/2)); loaves(3.6, -3.0, 4); loaves(-3.8, -2.6, 3)
def oven_in_the_lava():
    'the rock behind the oven stays warm for a long time'
    yard_floor('soil', 10.0, cy=-.5)
    loft('lava', [rect(0, 7.8, 18, 5.6, 0, 7, 2), rect(0, 8.2, 16.4, 4.8, 2.4, 7, 2), rect(.6, 8.6, 13, 3.6, 4.4, 7, 2), rect(1.2, 9.0, 7.0, 2.2, 5.8, 7, 2)], [0, .8, .75, .5], t=(.62, 1))
    box('lava', (0, 3.9, 0), (7, 2.8, 2.6), t=tone(.75, 1)); dome_oven(0, 3.4, 2.6, 2.8, n=12); seat_rings((6.6, 7.9), PI, math.tau, gaps=(PI*1.5,), cy=3.0); loaves(-4.2, .6, 4)
def oven_with_a_roof():
    'near the volcanoes ash falls, so mats on loose beams cover the seats'
    yard_floor('soil', 11.5); dome_oven(0, 3.0, 2.4, 2.2)
    for x in (-8.6, -4.6, 4.6, 8.6):
        for y in (-7.4, -2.4, 2.6, 7.6): beam((x, y, 0), (x, y, 3.0), .22, .22, 'bark')
        beam((x, -8, 3.05), (x, 8.2, 3.05), .2, .22, 'woodlight')
    for s in (-1, 1):
        for i in range(12):
            y = -7.9+i*1.35; beam((s*3.9, y, 3.2), (s*9.1, y, 3.2), .14, .14, 'woodlight')
            if i < 11 and (s, i) not in ((1, 9), (-1, 2)): box('mat', (s*6.6+rnd.uniform(-.15, .15), y+.67, 3.28), (4.9, 1.36, .07), t=tone(.74, 1))
    for x in (-7.9, -6.6, -5.3, 5.3, 6.6, 7.9):
        for i in range(9): seat(x+rnd.uniform(-.1, .1), -6.4+i*1.35, 0 if x > 0 else PI)
    for x in (-3, -1, 1, 3): [seat(x+rnd.uniform(-.1, .1), y, -PI/2) for y in (-4.2, -5.8, -7.4)]
    loaves(3.2, .2, 4); loaves(-3.4, .4, 3)
def oven_two_mouths():
    'two villages eat here, so the oven has two mouths'
    yard_floor('soil', 11.5)
    box('lava', (0, 0, 0), (5, 7.6, 1.1), t=tone(.8, 1))
    for y in (-2.9, 0, 2.9): dome_oven(0, y, 2.4, 2.7, ((-PI/2,) if y < 0 else (PI/2,) if y > 0 else ()), 12)
    seat_rings((8.6, 10.0), -1.1, 1.1); seat_rings((8.6, 10.0), PI-1.1, PI+1.1); loaves(-3.6, -6.0, 4); loaves(3.6, 6.0, 4)

# ---------- council houses of Neresol: one floor, lava stone with light plaster, roofs of tiles, and an open place where the people vote
def wing_of_rooms(x, y, ry, L, w=6.0, h=3.4, porch=True, door=True, cell=2.2, bay=3.2, win=3.4):
    'a row of rooms. ry: 0 when the front looks toward -y'
    M = Matrix.Rotation(ry, 3, 'Z'); Q = lambda a, b, z=0: V((x, y, z))+M @ V((a, b, 0)); u, v = M @ V((1, 0, 0)), M @ V((0, 1, 0))
    F, R_, B, Lw = Side(Q(-L/2, -w/2, .9), u, L, h-.9, mat='plaster', proud=0), Side(Q(L/2, -w/2, .9), v, w, h-.9, mat='plaster', proud=0), Side(Q(L/2, w/2, .9), -u, L, h-.9, mat='plaster', proud=0), Side(Q(-L/2, w/2, .9), -v, w, h-.9, mat='plaster', proud=0)
    n = int(L/win)
    for i in range(n):
        a = (i+.5)*L/n; F.window(a, .3, .9, 1.2, mat='wood', frame='wood', shut='lr' if i % 2 else 'c'); B.window(a, .5, .8, 1.0, mat='wood', frame='wood')
    for s in (F, R_, B, Lw): s.build()
    M2 = M
    box('lava', Q(0, 0), (L+.14, w+.14, .9), M2, tone(.75, 1), ('bottom',))
    for a, d in ((-L/2, -1), (L/2, 1)): gable_wall(Q(a, -d*w/2, h), v*d, w, w*.26, 'plaster')
    gable((x, y, h), L, w, w*.26, ry, over=.5, eave=.6, th=.2, mat='tile', color=((.82, .8, .78), (1, 1, 1)), cell=cell, lump=.04, hem=.03)
    if door: box('dark', Q(0, -w/2-.06, 0), (1.5, .1, 2.4), M, (1, 1, 1)); box('woodlight', Q(0, -w/2-.1, 2.4), (2.0, .18, .2), M)
    if porch:
        k = round(L/bay)
        for i in range(k+1): p = Q(-L/2+.3+i*(L-.6)/k, -w/2-2.4); loft('lava', [ring(p.x, p.y, .28, 0, 6), ring(p.x, p.y, .24, 2.7, 6)], t=(.8, 1), tri=False); box('black', p+V((0, 0, 2.66)), (.62, .62, .16), M)
        slope(Q(-L/2-.2, -w/2-2.9, 2.85), Q(L/2+.2, -w/2-2.9, 2.85), Q(L/2+.2, -w/2+.05, 3.35), Q(-L/2-.2, -w/2+.05, 3.35), .14, 'tile', ((.82, .8, .78), (1, 1, 1)), cell=cell, lump=.02, hem=.02)
        beam(Q(-L/2, -w/2-2.4, 2.86), Q(L/2, -w/2-2.4, 2.86), .2, .24)

def pave(x0, y0, x1, y1, mat='rimblock', step=2.6, z=.06):
    nx, ny = round((x1-x0)/step), round((y1-y0)/step)
    for i in range(nx):
        for j in range(ny): face(mat, [(x0+(x1-x0)*a/nx, y0+(y1-y0)*b/ny, z) for a, b in ((i, j), (i+1, j), (i+1, j+1), (i, j+1))], tone(.76, 1))

def stone_steps(cx, cy, ry, L, n=5, deep=.8, high=.42):
    'steps to sit on. The lowest one is at (cx, cy) and they rise toward +y before the turn'
    M = Matrix.Rotation(ry, 3, 'Z')
    for k in range(n):
        m = max(1, round(L/2.4))
        for i in range(m): box('lava' if k % 2 else 'cut', V((cx, cy, 0))+M @ V((-L/2+L*(i+.5)/m, k*deep, 0)), (L/m-.02, deep, high*(k+1)), M, tone(.74, 1), ('bottom',))

def council_yard():
    pave(-15, -13, 15, 15)
    wing_of_rooms(0, 18.4, 0, 32)
    stone_steps(0, -13.4, PI, 24); stone_steps(-15.4, 0, PI/2, 22); stone_steps(15.4, 0, -PI/2, 22)
    box('cut', (0, 9.0, 0), (1.8, 1.8, .7))
def council_on_a_slope():
    'the slope carries the steps, so they cost little'
    yard_floor('rimblock', 9.0, n=20)
    n = 16
    for k in range(7):
        r0, r1, h = 9+k*1.15, 9+(k+1)*1.15, .55*(k+1); mat = 'lava' if k % 2 else 'cut'
        for i in range(n):
            a, b = PI+PI*i/n, PI+PI*(i+1)/n; P = lambda r, q, z: V((r*math.cos(q), r*math.sin(q), z)); tt = tone(.74, 1)
            face(mat, [P(r0, a, h), P(r1, a, h), P(r1, b, h), P(r0, b, h)], tt); outward(mat, [P(r0, a, h-.55), P(r0, b, h-.55), P(r0, b, h), P(r0, a, h)], -P(1, (a+b)/2, 0), tuple(.8*v for v in tt))
            if k == 6: outward('earth', [P(r1, a, 0), P(r1, b, 0), P(r1, b, h), P(r1, a, h)], P(1, (a+b)/2, 0), tone(.7, .9))
        for q, s in ((PI, 1), (math.tau, -1)): outward('earth', [V((r0*math.cos(q), 0, 0)), V((r1*math.cos(q), 0, 0)), V((r1*math.cos(q), 0, h)), V((r0*math.cos(q), 0, h))], (0, 1, 0), tone(.7, .9))
    wing_of_rooms(0, 10.5, 0, 30); box('cut', (0, 0, 0), (1.8, 1.8, .8))
def council_at_the_market():
    'each family that wants the mayor speaks from the stage'
    pave(-19, -14, 19, 3)
    wing_of_rooms(0, 11.0, 0, 36, 7, 4.4, porch=False)
    for i in range(11): box('lava', (-14+28*(i+.5)/11, 4.6, 0), (28/11-.02, 5.6, 1.6), t=tone(.75, 1), skip=('bottom',)); box('cut', (-14+28*(i+.5)/11, 4.5, 1.6), (28/11-.02, 6.0, .22), t=tone(.84, 1))
    for s in (-1, 1):
        for i in range(5): box('cut', (s*(14.4+(4-i)*.42), 4.6, 0), (.44, 3.4, .36*(i+1)), t=tone(.8, 1))
        for x in (6.5, 13): beam((s*x, 7.0, 1.8), (s*x, 7.0, 4.9), .18, .18); loft('lit', [ring(s*x, 6.8, .18, 4.4, 6), ring(s*x, 6.8, .12, 4.85, 6)], t=(.9, 1))
def council_around_the_water():
    'a channel of the spring house goes through the yard, and people wait in the shade of the arches'
    pave(-14, -14, 14, 14, step=4.0)
    k = dict(cell=4.4, bay=5.0, win=6.0)
    wing_of_rooms(0, 17.2, 0, 34, **k); wing_of_rooms(-17.2, -1.0, PI/2, 30, **k); wing_of_rooms(17.2, -1.0, -PI/2, 30, **k)
    for x in (-8.5, 8.5): wing_of_rooms(x, -17.0, PI, 11, 5, porch=False, door=False, cell=4.0, win=5.0)
    for i in range(24): y = -20+i*1.5; box('water', (0, y+.75, .02), (1.9, 1.5, .1), t=tone(.85, 1)); [box('cut', (s*1.15, y+.75, 0), (.4, 1.48, .34), t=tone(.82, 1)) for s in (-1, 1)] if abs(y+.75) > 5.2 else None
    for i in range(20):
        a, b = i/20*math.tau, (i+1)/20*math.tau; beam((5.2*math.cos(a), 5.2*math.sin(a), .3), (5.2*math.cos(b), 5.2*math.sin(b), .3), .55, .55, 'cut')
    yard_floor('water', 5.0, .22, 20, t=(.85, 1)); loft('cut', [ring(0, 0, 1.7, 0, 12), ring(0, 0, 1.55, .8, 12)], t=(.82, 1), tri=False)

OVEN = ['lava', 'cut', 'black', 'soil', 'lit', 'tan', 'plank', *BASIC]; COUNCIL = ['lava', 'plaster', 'tile', 'cut', 'rimblock', 'black', *BASIC]
IN = ['thatch', 'rubble', *BASIC]
INNS = {}
for _pos, _n in (('behind', 'owner-behind'), ('middle', 'owner-behind-middle'), ('line', 'owner-in-one-line'), ('road', 'owner-toward-road')):
    INNS['inn-neresol-'+_n] = (functools.partial(inn_neresol, _pos), ['lava', 'thatch', 'brown', 'black', 'linen', 'leaf', 'clay', 'end', 'bark', 'rubble', 'rope', *BASIC])
    INNS['inn-varagne-'+_n] = (functools.partial(inn_varagne, _pos), ['earth', 'thatch', 'rubble', 'rope', 'door', *BASIC])
    INNS['inn-medrenne-'+_n] = (functools.partial(inn_medrenne, _pos), ['log', 'logpale', 'turf', 'sods', 'hide', 'field', 'moss', 'door', 'bark', 'end', 'leaf', 'rubble', 'rope', *BASIC])
for _pos, _n in (('end', 'owner-at-the-end'), ('back', 'owner-behind'), ('ladder', 'owner-toward-the-ladder'), ('apart', 'owner-on-own-stilts')):
    INNS['inn-mere-'+_n] = (functools.partial(inn_mere, _pos), ['plank', 'fresh', 'bark', 'moss', 'thatch', 'rope', 'door', *BASIC])
SPECIAL = {
    'mill-in-the-stream': (mill_in_stream, MILL),
    'mill-below-a-pond': (mill_below_pond, MILL+['crag', 'plank', 'water']),
    'mill-two-wheels': (mill_two_wheels, MILL+['sack', 'rope']),
    'mill-broken': (mill_broken, MILL),
    'scale-half-stone-half-planks': (scale_half_and_half, SCALE),
    'scale-two-houses-one-roof': (scale_two_houses, SCALE),
    'scale-for-heavy-loads': (scale_for_heavy_loads, SCALE+['stone', 'rope']),
    'scale-beside-the-store': (scale_beside_the_store, SCALE),
    'kiln-one-oven': (kiln_one, KILN), 'kiln-two-ovens': (kiln_two, KILN), 'kiln-in-the-slope': (kiln_in_the_slope, KILN), 'kiln-long-oven': (kiln_long, KILN),
    'school-tranelle': (school_tranelle, SCHOOL+['brick', 'block', 'tan']), 'school-mere': (school_mere, SCHOOL+['plank', 'bark', 'fresh']), 'school-varagne': (school_varagne, SCHOOL+['earth', 'clay']),
    'school-neresol': (school_neresol, SCHOOL+['lava', 'soil']), 'school-medrenne': (school_medrenne, ['turf', 'cut', 'stone', 'log', 'logpale', 'field', *BASIC]),
    'horn-four-posts': (horn_four_posts, HORN), 'horn-one-trunk': (horn_one_trunk, HORN), 'horn-on-a-rock': (horn_on_a_rock, HORN+['crag', 'rimcut', 'rimblock', 'door']), 'horn-on-the-store': (horn_on_the_store, HORN+['crag', 'rimcut', 'door']),
    'tank-long-vault': (tank_long, TANK), 'tank-three-vaults': (tank_three, TANK), 'tank-in-the-lava-tube': (tank_in_the_lava, TANK+['lava']), 'tank-of-a-poor-village': (tank_poor, TANK)}
HALL = ['brick', 'slate', 'door', 'block', 'stone', 'cut', 'quintavorn', 'thatch', *BASIC]
SPECIAL.update(INNS)
SPECIAL.update({'hall-divided-in-two': (hall_divided, ['two-signs' if n == 'quintavorn' else n for n in HALL]), 'hall-of-a-poor-order': (hall_poor, HALL),
    'oven-ring-of-seats': (oven_ring, OVEN), 'oven-in-the-old-lava': (oven_in_the_lava, OVEN), 'oven-with-a-roof': (oven_with_a_roof, OVEN+['mat', 'bark']), 'oven-two-mouths': (oven_two_mouths, OVEN),
    'council-yard-with-steps': (council_yard, COUNCIL), 'council-on-a-slope': (council_on_a_slope, COUNCIL+['earth']), 'council-at-the-market': (council_at_the_market, COUNCIL+['lit']), 'council-around-the-water': (council_around_the_water, COUNCIL+['water'])})

GREYROOF = ((.77, .78, .79), (1, 1, 1))
# ---------- large places: walls, plain houses, and the castles
def block_house(x, y, w, d, h, rise, ry=0, z=0, mat='castle', roof='slate', color=GREYROOF, windows=2, door=True, cell=6.0, chim=False):
    'a house seen from far: plain walls, small dark openings, one roof. ry: 0 when the long side w goes along x'
    M = Matrix.Rotation(ry, 3, 'Z'); c = V((x, y, z)); Q = lambda a, b, k=0: c+M @ V((a, b, k)); u, v = M @ V((1, 0, 0)), M @ V((0, 1, 0))
    for o, a, L, out in ((Q(-w/2, -d/2), u, w, -v), (Q(w/2, -d/2), v, d, u), (Q(w/2, d/2), -u, w, v), (Q(-w/2, d/2), -v, d, -u)):
        face(mat, [o, o+a*L, o+a*L+V((0, 0, h)), o+V((0, 0, h))], tone(.85, 1), o, a, rnd.uniform(0, 12))
        for i in range(windows if L == w else 0):
            p = o+a*(L*(i+.5)/windows)+out*.05+V((0, 0, h*.55)); face('dark', [p-a*.3, p+a*.3, p+a*.3+V((0, 0, .9)), p-a*.3+V((0, 0, .9))], (1, 1, 1))
    if door: p = Q(0, -d/2-.06); face('door', [p-u*.8, p+u*.8, p+u*.8+V((0, 0, 2.2)), p-u*.8+V((0, 0, 2.2))], (1, 1, 1), p, u)
    gable_wall(Q(-w/2, d/2, h), -v, d, rise, mat); gable_wall(Q(w/2, -d/2, h), v, d, rise, mat)
    gable((x, y, z+h), w, d, rise, ry, over=.5, eave=.55, th=.25, mat=roof, color=color, cell=cell, lump=.08, trim=None, cap=False)
    if chim: p = Q(w*.3, d*.15); box(mat, p+V((0, 0, h+rise*.4)), (1.0, 1.0, rise*.9), M, tone(.8, 1))

def curtain(a, b, h, thick=2.0, mat='castle', z=0, teeth_=True, size=1.4):
    'a wall from a to b, with teeth'
    a, b = V((*a, z)), V((*b, z)); u = (b-a).normalized(); n = u.cross(V((0, 0, 1))); L = (b-a).length; k = max(1, round(L/7))
    for i in range(k):
        p, q = a+u*L*i/k, a+u*L*(i+1)/k
        for s in (-1, 1):
            f = [p+n*s*thick/2, q+n*s*thick/2]; face(mat, [f[0], f[1], f[1]+V((0, 0, h)), f[0]+V((0, 0, h))][::s], tone(.82, 1), f[0], u, rnd.uniform(0, 12))
        face(mat, [p+n*thick/2+V((0, 0, h)), q+n*thick/2+V((0, 0, h)), q-n*thick/2+V((0, 0, h)), p-n*thick/2+V((0, 0, h))][::-1], tone(.85, 1), p, u)
    for p, s in ((a, -1), (b, 1)): outward(mat, [p+n*thick/2, p-n*thick/2, p-n*thick/2+V((0, 0, h)), p+n*thick/2+V((0, 0, h))], u*s, tone(.8, .95))
    if teeth_:
        M = Matrix((u, V((-u.y, u.x, 0)), (0, 0, 1))).transposed(); m = int(L/(size*2.1))
        for i in range(m): box(mat, a+u*L*(i+.5)/m+n*(thick/2-.3)+V((0, 0, h)), (size, .6, 1.1), M, tone(.86, 1), ('bottom',))

def gate_house(x, y, ry, w=13, d=5, h=9, mat='castle', z=0, roof='slate', color=GREYROOF):
    M = Matrix.Rotation(ry, 3, 'Z'); c = V((x, y, z)); side = (w-4)/2
    for s in (-1, 1): box(mat, c+M @ V((s*(2+side/2), 0, 0)), (side, d, h), M, tone(.86, 1), ('bottom',))
    box(mat, c+M @ V((0, 0, 4.4)), (4.0, d, h-4.4), M, tone(.86, 1))
    for s in (-1, 1):
        P = at(c+M @ V((0, s*d/2, 0)), M @ V((-s, 0, 0)))[0]; face('dark', [P(-2, 0, -.4), P(2, 0, -.4), P(2, 4.4, -.4), P(-2, 4.4, -.4)], (1, 1, 1))
        for a in (-1, 1): face('door', [P(a*2, 0, .05), P(a*.9, 0, 1.1), P(a*.9, 3.9, 1.1), P(a*2, 3.9, .05)][::a], tone(.8, 1), P(0, 0), (0, 0, 1))
        bar(P, -2.4, 2.4, 4.6, .1, .45, .4, 'block' if 'block' in BAND else 'wood')
    gable((x, y, z+h), w, d, 2.4, ry, over=.5, eave=.5, th=.25, mat=roof, color=color, cell=3.5, lump=.08, trim=None, cap=False)

def watch_tower(x, y, w, h, z=0, mat='castle', roof=True):
    loft(mat, [rect(x, y, w+1.2, w+1.2, z, 2, 2), rect(x, y, w, w, z+2.2, 2, 2), rect(x, y, w, w, z+h, 2, 2)], 0, t=(.84, 1), tri=False, top=True)
    for k in range(4):
        a = k*PI/2; M = Matrix.Rotation(a, 3, 'Z'); c = V((x, y, z+h))
        for i in (-1, 0, 1): box(mat, c+M @ V((i*w*.36, -w/2+.35, 0)), (w*.18, .7, 1.2), M, tone(.86, 1), ('bottom',))
        P = at(V((x, y, z))+M @ V((0, -w/2, 0)), M @ V((1, 0, 0)))[0]
        for q in (h*.45, h*.78): face('dark', [P(-.25, q, .05), P(.25, q, .05), P(.25, q+1.4, .05), P(-.25, q+1.4, .05)], (1, 1, 1))
    if roof: loft('slates' if 'slates' in BAND else 'slate', [rect(x, y, w*.8, w*.8, z+h+.2), rect(x, y, .3, .3, z+h+w*.6)], t=(.8, 1), tri=False)

def grain_store(x, y, w, d, ry=0, z=0, mat='castle'):
    'the largest building of a castle: thick walls, openings only high up, and a stair to a high door'
    M = Matrix.Rotation(ry, 3, 'Z'); c = V((x, y, z))
    block_house(x, y, w, d, 10, d*.38, ry, z, mat, windows=0, door=False)
    for s in (-1, 1):
        for i in range(int(w/5)+1): box(mat, c+M @ V((-w/2+.8+i*(w-1.6)/int(w/5), s*(d/2+.5), 0)), (1.4, 1.1, 8), M, tone(.8, .95), ('bottom',))
        for i in range(int(w/5)): p = c+M @ V((-w/2+.8+(i+.5)*(w-1.6)/int(w/5), s*(d/2+.05), 8.2)); u = M @ V((s*-1, 0, 0)); face('dark', [p-u*.35, p+u*.35, p+u*.35+V((0, 0, .6)), p-u*.35+V((0, 0, .6))], (1, 1, 1))
    for i in range(9): box('rubble', c+M @ V((w/2+.9, d/2-.6-i*.55, 0)), (1.6, .56, (i+1)*.4), M, tone(.85, 1), ('bottom',))
    p = c+M @ V((w/2+.08, -d/2+3.2, 3.6)); u = M @ V((0, 1, 0)); face('door', [p-u*.9, p+u*.9, p+u*.9+V((0, 0, 2.4)), p-u*.9+V((0, 0, 2.4))], (1, 1, 1), p, u)

def ground_slab(x0, y0, x1, y1, mat='ground'):
    ground(x0, y0, x1, y1, step=8.0, mat=mat)

def castle_of_a_duke():
    'two stores, and a wall between them and the home'
    W_, D_ = 42, 28; ground_slab(-W_-1, -D_-1, W_+1, D_+1)
    for a, b in (((-W_, D_), (-W_, -D_)), ((W_, -D_), (W_, D_)), ((W_, D_), (-W_, D_)), ((-W_, -D_), (-6.5, -D_)), ((6.5, -D_), (W_, -D_))): curtain(a, b, 7)
    gate_house(0, -D_, 0)
    grain_store(-24, 15, 26, 13); grain_store(-31, -8, 20, 11, PI/2)
    curtain((6, -D_), (6, 3), 5, 1.6); curtain((6, 13), (6, D_), 5, 1.6); gate_house(6, 8, PI/2, 10, 3, 6)
    block_house(23, 17, 34, 11, 8.6, 4.6, mat='brick', roof='brown', color=STRAW, windows=7, chim=True)
    for x in (14, 34): block_house(x, 7, 14, 8.6, 7.4, 3.8, PI/2, mat='brick', roof='brown', color=STRAW, windows=3)
    watch_tower(36, -21, 7, 23)
    for x, y, ry in ((38, -6, PI/2), (26, -23, 0), (-14, -23, 0), (-2, 22, 0)): block_house(x, y, 8, 6, 5.2, 2.6, ry, mat='brick', roof='brown', color=STRAW)
    draw_well(-6, -8, 1.4)

def castle_on_the_crater_rim():
    'there is little firm ground, so the wall follows the rock'
    R_ = [(-20, -13), (-23, 2), (-16, 16), (0, 20), (17, 17), (25, 4), (21, -11), (7, -17), (-7, -18)]; Z = 9.0
    rings_ = [[V((x*k+(rnd.uniform(-1.2, 1.2) if z < Z else 0), y*k+(rnd.uniform(-1.2, 1.2) if z < Z else 0), z)) for x, y in R_] for k, z in ((1.5, 0), (1.25, 4.4), (1.1, Z))]
    for A, B in zip(rings_, rings_[1:]):
        for i in range(9): j = (i+1) % 9; [face('rim', f, tone(.76, 1)) for f in ((A[i], A[j], B[j]), (A[i], B[j], B[i]))]
    for i in range(9): face('ground', [(0, 0, Z), rings_[-1][i], rings_[-1][(i+1) % 9]], tone(.85, 1))
    for i in range(9):
        if i != 7: curtain(R_[i], R_[(i+1) % 9], 6, 1.6, 'rim', Z)       # the gate stands in the eighth side
    curtain(R_[7], (5, -17.6), 6, 1.6, 'rim', Z); curtain((-5, -17.9), R_[8], 6, 1.6, 'rim', Z)
    gate_house(0, -17.8, 0, 11, 4.6, 8, 'rim', Z, 'olive', ((.66, .63, .5), (1, .98, .94)))
    for i in range(24): box('rimblock', (0, -41+i*.82, 0), (4, .84, .4+i*.375), t=tone(.84, 1))
    kw = dict(mat='rim', roof='olive', color=((.66, .63, .5), (1, .98, .94)), z=Z)
    grain_store(-7, 7, 21, 11, .12, Z, 'rim'); block_house(11, 8, 9, 9.6, 7, 4.4, -.12, windows=3, chim=True, **kw); block_house(-14, -6, 6, 8, 3, 2.4, .2, **kw); loft('rubble', [ring(4, -6, 1.2, Z, 10), ring(4, -6, 1.15, Z+.85, 10)], t=(.84, 1), top=False); face('dark', ring(4, -6, .9, Z+.82, 10), (1, 1, 1))

def castle_with_one_house():
    'a lord with few villages: the grain lies below, and the family lives above it'
    W_ = 19; ground_slab(-W_-1, -W_-1, W_+1, W_+1)
    for a, b in (((-W_, W_), (-W_, -W_)), ((W_, -W_), (W_, W_)), ((W_, W_), (-W_, W_)), ((-W_, -W_), (-4.5, -W_)), ((4.5, -W_), (W_, -W_))): curtain(a, b, 4, 1.6)
    gate_house(0, -W_, 0, 9, 4, 6)
    cx, cy = -3, 4
    block_house(cx, cy, 19, 16, 10, .01, windows=0, door=True)
    for i in range(4):
        for s in (-1, 1): box('castle', (cx-8.6+i*17.2/3, cy+s*8.4, 0), (1.4, 1.2, 8.4), t=tone(.8, .95), skip=('bottom',))
    block_house(cx, cy, 19.6, 16.6, 10, 6.5, z=10, mat='brick', roof='brown', color=STRAW, windows=5, door=False, cell=4.0, chim=True)
    for i in range(26): box('rubble', (cx+19.4-9.9-.0+1.4, cy-9+i*.5, 0), (1.8, .52, .4*(i+1)), t=tone(.85, 1), skip=('bottom',))
    box('wood', (cx, cy, 26.4), (3, 3, 2.6), t=tone(.8, 1)); loft('brown', [rect(cx, cy, 3.8, 3.8, 29), rect(cx, cy, .2, .2, 31)], t=(.8, 1), tri=False)
    for x, y, ry in ((-14, -11, PI/2), (13, 12, PI/2), (12, -12, 0)): block_house(x, y, 7, 5.6, 2.7, 2.2, ry, mat='brick', roof='brown', color=STRAW)
    draw_well(9, -7, 1.2)

# ---------- main strongholds of the orders: a wall at both ends of a narrow place, three rows of houses, and a high tower
HOUSE_ = dict(mat='grey', roof='slates', color=GREYROOF)
def gate_wall(x, y0, y1, h=11):
    'a wall of 11 m that closes the valley, with a gate house over the road (the road goes along x, at y = 0)'
    curtain((x, y0), (x, -8), h, 3, 'grey'); curtain((x, 8), (x, y1), h, 3, 'grey'); gate_house(x, 0, PI/2, 16, 6, 14, 'grey', 0, 'slates')
    for s in (-1, 1):
        P = at((x+s*3.35, 0, 0), (0, s, 0))[0]
        for k in range(5): beam(P(-1.8+k*.9, 4.3, 0), P(-1.8+k*.9, 7.6, 0), .16, .16, 'wood')
        beam(P(-2, 5.4, 0), P(2, 5.4, 0), .16, .16, 'wood'); beam(P(0, 7.6, 0), P(0, 9.5, 0), .07, .07, 'rope')

MAKE['mountain'] = lambda: rock('#837d75', 2.6)       # no rows, so a large facet has no stripes

def mountain(X, y0, y1, z1, s=1, cols=18):
    'the flank of the mountain, from y0 at the ground to y1 at the height z1'
    F = (0, .12, .25, .38, .5, .63, .76, .88, 1)
    rows = [[V((-X+2*X*i/cols+(rnd.uniform(-2.6, 2.6) if 0 < i < cols else 0), s*(y0+(y1-y0)*f+(rnd.uniform(-2.2, 2.2) if f else 0)), z1*f**1.15+(rnd.uniform(-2, 2) if f else 0))) for i in range(cols+1)] for f in F]
    back = [[V((p.x+(rnd.uniform(-2, 2) if 0 < i < cols else 0), s*(y1+14*f+(rnd.uniform(-2, 2) if 0 < f < 1 else 0)), p.z*(1-f))) for i, p in enumerate(rows[-1])] for f in (0, .25, .5, .75, 1)]
    for grid, way in ((rows, (0, -s, 1)), (back, (0, s, 1))):
        for A, B in zip(grid, grid[1:]):
            for i in range(cols):
                for f in ((A[i], A[i+1], B[i+1]), (A[i], B[i+1], B[i])): outward('mountain', list(f), way, tone(.68, 1))
    for i, o in ((0, -1), (cols, 1)):
        edge = [r[i] for r in rows]+[r[i] for r in back[1:]]; foot = V((o*X, s*y1, 0))
        for a, b in zip(edge, edge[1:]): outward('mountain', [foot, a, b], (o, 0, 0), tone(.65, .9))

def row_of_houses(y, z, x0, x1, n, w=11, d=8, h=8, face_=0):
    for i in range(n):
        x = x0+(x1-x0)*(i+.5)/n; hh = h*rnd.uniform(.85, 1.2)
        box('grey', (x, y, z-6), (w+.8, d+.8, 6), t=tone(.7, .9), skip=('bottom',))
        block_house(x+rnd.uniform(-.8, .8), y+rnd.uniform(-.6, .6), w*rnd.uniform(.88, 1.05), d, hh, d*.42, face_, z, windows=3, chim=i % 2 == 0, **HOUSE_)

def high_tower(x, y, z, h):
    loft('crag', [rect(x, y, 17, 14, 0, 3, 3), rect(x, y, 13, 11, z*.6, 3, 3), rect(x, y, 10.6, 9.6, z, 3, 3)], [0, 1.2, 0], t=(.7, 1))
    watch_tower(x, y, 8.6, h, z, 'grey')

def stronghold_on_one_slope():
    ground_slab(-70, -24, 70, 30)
    mountain(68, 16, 58, 62)
    gate_wall(-52, -24, 30); gate_wall(52, -24, 30)
    block_house(-16, 12, 30, 14, 12, 7, mat='grey', roof='slates', windows=5, cell=5)
    row_of_houses(12, 1, 4, 44, 3); row_of_houses(25, 11, -40, 38, 6); row_of_houses(36, 22, -30, 32, 4)
    high_tower(44, 42, 40, 26); block_house(-34, -15, 14, 8, 6, 3, **HOUSE_)
    for i in range(34): box('rimblock', (30+i*.4, 16+i*.8, i*1.18), (2.4, .9, .5), Matrix.Rotation(-.45, 3, 'Z'), tone(.75, 1))

def stronghold_on_both_slopes():
    ground_slab(-70, -22, 70, 22)
    mountain(68, 20, 58, 52); mountain(68, 20, 52, 40, -1)
    gate_wall(-52, -22, 22); gate_wall(52, -22, 22)
    block_house(-12, 15, 30, 14, 12, 7, mat='grey', roof='slates', windows=5, cell=5); row_of_houses(16, 1, 8, 44, 3)
    row_of_houses(28, 10, -38, 40, 5)
    row_of_houses(-16, 1, -42, 42, 5, face_=PI); row_of_houses(-28, 10, -34, 36, 4, face_=PI)
    high_tower(36, 36, 34, 24)

def stronghold_on_a_spur():
    'the road goes around the foot of the mountain, and the houses stand above the bend'
    ground_slab(-66, -34, 66, 14)
    mountain(40, 2, 48, 58)
    gate_wall(-52, -34, 14, 11); gate_wall(52, -34, 14, 11)
    block_house(-8, 2, 28, 13, 12, 7, mat='grey', roof='slates', windows=5, cell=5)
    row_of_houses(13, 10, -28, 30, 4); row_of_houses(24, 20, -24, 24, 4); row_of_houses(34, 31, -14, 16, 2)
    high_tower(10, 42, 44, 22)
    for x, y in ((-30, -8), (24, -6)): block_house(x, y, 12, 8, 6, 3.2, **HOUSE_)

def stronghold_on_the_plain():
    'no mountain helps, so a wall goes around all houses and the tower stands in the middle'
    W_, D_ = 52, 40; ground_slab(-W_-2, -D_-2, W_+2, D_+2)
    curtain((W_, D_), (-W_, D_), 11, 2.4, 'grey'); curtain((-W_, -D_), (W_, -D_), 11, 2.4, 'grey')
    for x in (-W_, W_): curtain((x, -D_), (x, -8), 11, 2.4, 'grey'); curtain((x, 8), (x, D_), 11, 2.4, 'grey'); gate_house(x, 0, PI/2, 16, 7, 14, 'grey', 0, 'slates')
    box('grey', (0, 13.6, 0), (15, 15, 9), t=(.9, .9, .9), skip=('bottom',)); watch_tower(0, 13.6, 10, 41, 9, 'grey')
    block_house(-29, 26, 30, 14, 12, 7, mat='grey', roof='slates', windows=5, cell=5)
    for x, y, w in ((27, 28, 26), (-33, -28, 14), (-14, -28, 12), (42, -28, 12), (10, -29, 10), (27, -29, 12), (-42, 12, 12), (40, 13, 12), (-22, 12, 10)):
        block_house(x, y, w, 9, 9*rnd.uniform(.85, 1.25), 4, windows=max(2, w//5), chim=True, **HOUSE_)

# ---------- trading posts of Medrenne: a wall around 34 long houses of short logs with grass on the roofs
def log_wall(a, b, h=5.0, z=0):
    a, b = V((*a, z)), V((*b, z)); u = (b-a).normalized(); n = u.cross(V((0, 0, 1))); L = (b-a).length; m = round(L/3.2)
    for i in range(m):
        p, q = a+u*L*i/m, a+u*L*(i+1)/m; hh = h*rnd.uniform(.95, 1.05)
        for s in (-1, 1): f = [p+n*s*.3, q+n*s*.3, q+n*s*.3+V((0, 0, hh)), p+n*s*.3+V((0, 0, hh))]; face('log', f[::s], tone(.72, 1), p, (0, 0, 1), rnd.uniform(0, 12))
        face('end', [p+n*.3+V((0, 0, hh)), q+n*.3+V((0, 0, hh)), q-n*.3+V((0, 0, hh)), p-n*.3+V((0, 0, hh))][::-1], tone(.7, .9))
        loft('log', [ring(p.x, p.y, .5, z, 5), ring(p.x, p.y, .46, z+hh+.4, 5), ring(p.x, p.y, .04, z+hh+1.0, 5)], t=(.7, 1), tri=False)

def long_house(x, y, ry, L=18, z=0):
    'a long house of short logs with a roof of grass. Its door is at one end'
    M = Matrix.Rotation(ry, 3, 'Z'); c = V((x, y, z)); Q = lambda a, b, k=0: c+M @ V((a, b, k)); w, h, r = 6.6, 2.4, 2.4
    for o, e in ((Q(-w/2, -L/2), Q(w/2, -L/2)), (Q(w/2, -L/2), Q(w/2, L/2)), (Q(w/2, L/2), Q(-w/2, L/2)), (Q(-w/2, L/2), Q(-w/2, -L/2))): face('log', [o, e, e+V((0, 0, h)), o+V((0, 0, h))], tone(.72, 1), o, (e-o).normalized(), rnd.uniform(0, 12))
    for s in (-1, 1):
        gable_wall(Q(-s*w/2, s*L/2, h), M @ V((s, 0, 0)), w, r, 'log')
        face('turf', [Q(s*(w/2+.6), -L/2-.5, h-.35), Q(s*(w/2+.6), L/2+.5, h-.35), Q(0, L/2+.5, h+r+.15), Q(0, -L/2-.5, h+r+.15)][::s], tone(.75, 1), c, M @ V((0, 1, 0)), rnd.uniform(0, 12))
        face('dark', [Q(s*(w/2+.6), -L/2-.5, h-.35), Q(s*(w/2+.6), L/2+.5, h-.35), Q(0, L/2+.5, h+r+.05), Q(0, -L/2-.5, h+r+.05)][::-s], (.9, .9, .9))
    p = Q(0, -L/2-.06); u = M @ V((1, 0, 0)); face('door', [p-u*.7, p+u*.7, p+u*.7+V((0, 0, 2)), p-u*.7+V((0, 0, 2))], tone(.6, .9), p, u)

def post_houses():
    n = 0
    for y, k in ((-38, 9), (-17, 8), (17, 8), (38, 9)):
        for i in range(k): long_house(-40+80*(i+.5)/k+rnd.uniform(-.7, .7), y+rnd.uniform(-1, 1), 0 if y < 0 else PI, rnd.uniform(15, 18)); n += 1
    assert n == 34

def log_gate(x, y, ry, z=0):
    M = Matrix.Rotation(ry, 3, 'Z'); c = V((x, y, z))
    for s in (-1, 1):
        q = c+M @ V((s*4.6, 0, 0)); box('log', q, (3.6, 4.0, 7), M, tone(.8, 1), ('bottom',)); gable((q.x, q.y, z+7), 3.6, 4.0, 1.5, ry, over=.4, eave=.4, th=.2, mat='turf', color=MOSS, cell=2.5, trim=None, cap=False)
        box('door', c+M @ V((s*2.2, -1.9, 0)), (.3, 2.4, 4.4), M, tone(.7, 1))
    box('wood', c+M @ V((0, 0, 4.8)), (6, 1.6, .9), M, tone(.8, 1))

def post_barlegne():
    'the rivers bring the wood, so the wall is of logs'
    ground_slab(-56, -61, 61, 61, 'field')
    for a, b in (((-55, -60), (55, -60)), ((55, -60), (55, -8)), ((55, 8), (55, 60)), ((55, 60), (-55, 60)), ((-55, 60), (-55, 8)), ((-55, -8), (-55, -60))): log_wall(a, b)
    log_gate(-55, 0, -PI/2); log_gate(55, 0, PI/2); post_houses()
def post_fincrev():
    'miners and bandits come out of the crevices, so the wall has a foot of stone and a tower on each corner'
    ground_slab(-59, -59, 59, 59, 'field'); W_ = 58
    for a, b in (((-W_, -W_), (W_, -W_)), ((W_, -W_), (W_, -8)), ((W_, 8), (W_, W_)), ((W_, W_), (-W_, W_)), ((-W_, W_), (-W_, 8)), ((-W_, -8), (-W_, -W_))):
        curtain(a, b, 2.4, 1.6, 'rubble', teeth_=False); log_wall(a, b, 3.4, 2.4)
    for x in (-W_, W_):
        log_gate(x, 0, PI/2 if x > 0 else -PI/2)
        for y in (-W_, W_):
            box('rubble', (x, y, 0), (7, 7, 3), t=tone(.85, 1), skip=('bottom',)); box('log', (x, y, 3), (5.6, 5.6, 6.4), t=tone(.8, 1)); gable((x, y, 9.4), 5.6, 5.6, 2.4, over=.7, eave=.7, th=.22, mat='turf', color=MOSS, cell=3, trim=None, cap=False)
    post_houses()

# ---------- harbours of the Mere: a floor on stilts, 12 m above the mud, beside the firm ground of the upper town
def firm_ground(x0, x1, y0=0, y1=14):
    w = x1-x0; cx = (x0+x1)/2; Z = HOUSES.UP
    loft('crag', [rect(cx, (y0+y1)/2-1.2, w+2.4, y1-y0+2.4, 0, max(4, int(w/8)), 2), rect(cx, (y0+y1)/2-.4, w+1.0, y1-y0+.6, Z*.5, max(4, int(w/8)), 2), rect(cx, (y0+y1)/2, w, y1-y0, Z-.16, max(4, int(w/8)), 2)], [0, .7, 0], t=(.72, 1), top=True)
def store_house(x, y, w, d=8, h=4.2, z=None):
    Z = HOUSES.UP if z is None else z
    block_house(x, y, w, d, h, d*.34, 0, Z, 'rimcut', 'thatch', STRAW, windows=max(1, int(w//5)), cell=3.5)
def crane(x, y, out=(0, -1), z=None):
    'a post with an arm. People walk inside the wheel to turn it'
    Z = HOUSES.UP if z is None else z; o = V((*out, 0)); s = V((-o.y, o.x, 0)); c = V((x, y, Z))
    beam(c, c+V((0, 0, 7)), .45, .45, 'wood'); tip = c+o*5+V((0, 0, 7.4)); beam(c+V((0, 0, 6.6))-o*1.4, tip, .3, .34, 'wood'); beam(c+V((0, 0, 3.6)), c+o*3+V((0, 0, 6.9)), .2, .2, 'wood')
    beam(tip, tip-V((0, 0, 4.5)), .07, .07, 'rope'); box('door', tip-V((0, 0, 5.4)), (1.1, 1.1, .9), t=tone(.8, 1))
    m = c-o*1.9+V((0, 0, 1.75))
    for k in (-.55, .55):
        P = [m+s*k+o*1.6*math.cos(i/12*math.tau)+V((0, 0, 1.6*math.sin(i/12*math.tau))) for i in range(12)]
        for i in range(12): beam(P[i], P[(i+1) % 12], .14, .16, 'woodlight')
        for i in range(0, 12, 3): beam(m+s*k, P[i], .1, .1, 'woodlight')
    for i in range(12): p = m+o*1.5*math.cos(i/12*math.tau)+V((0, 0, 1.5*math.sin(i/12*math.tau))); beam(p-s*.55, p+s*.55, .16, .08, 'woodlight')
    beam(m-s*.8, m+s*.8, .22, .22, 'wood')
def log_road(x, y0, z0, run, w=4.0):
    'logs side by side that go down the slope to the mud'
    n = int(math.hypot(run, z0)/1.0)
    for i in range(n):
        f = (i+.5)/n; beam((x-w/2, y0-run*f, z0*(1-f)), (x+w/2, y0-run*f, z0*(1-f)), .55, .55, 'bark')
    for s in (-1, 1):
        beam((x+s*w*.4, y0, z0-.45), (x+s*w*.4, y0-run, -.45), .3, .3, 'wood')
        for f in (.2, .45, .7): beam((x+s*w*.4, y0-run*f, 0), (x+s*w*.4, y0-run*f, z0*(1-f)-.4), .3, .3, 'bark')

def harbour_long():
    'rafts load only while the water is high, so the floor is long'
    firm_ground(-31, 31, 0, 13); platform(-30, -21, 30, -.2, most=7.5)
    for x in (-19, 0, 19): store_house(x, 7.0, 15)
    for x in (-21, 0, 21): crane(x, -17.5)
    log_road(36, 0, HOUSES.UP, 26)
    rail((-30, -21), (-23.5, -21)); ladder(-27, -21)
def harbour_two_arms():
    'between the arms the water is calm'
    firm_ground(-32, 32, 0, 13)
    for s in (-1, 1): platform(s*20 if s > 0 else -30, -43, 30 if s > 0 else -20, -.2, most=7.0); crane(s*22.5, -34, (-s, 0))
    platform(-20, -7, 20, -.2, most=8.0); store_house(-14, 7.0, 18); store_house(16, 7.0, 16); crane(0, -4)
    log_road(37, 0, HOUSES.UP, 26); ladder(-25, -43)
def harbour_three_floors():
    'the lower floors load before and after the high water, and at low water they are the stair to the market'
    firm_ground(-26, 26, 0, 13)
    for k, (z, y0, y1) in enumerate(((12.0, -7.0, -.2), (8.0, -14.0, -7.2), (4.0, -21.0, -14.2))):
        for x in [-24+8*i for i in range(7)]:
            for y in (y0+.6, y1-.6): loft('bark', [ring(x, y, .22, 0, 6), ring(x, y, .19, z-.2, 6)], t=(.75, 1), top=False)
        for x in [-24+8*i for i in range(6)]: beam((x, y0+.5, .4), (x+8, y0+.5, z-.4), .14, .16, 'bark')
        for y in (y0+.6, y1-.6): beam((-24.4, y, z-.32), (24.4, y, z-.32), .22, .26, 'wood')
        for i in range(48): box('plank', (-24+i+.5, (y0+y1)/2, z-.18), (.96, y1-y0+rnd.uniform(0, .15), .17), t=tone(.74, 1))
    for z, y in ((12.0, -7.0), (8.0, -14.0), (4.0, -21.0)):
        for i in range(10): box('woodlight', (-20 if z != 8 else 20, y-.1-i*.34, z-.4*(i+1)), (3.0, .4, .16), t=tone(.75, 1))
    store_house(-11, 7.0, 18); store_house(12, 7.0, 16); crane(6, -4.5); crane(-6, -18, z=4.0)
def harbour_small():
    'few rafts come, and the wooden road of the shore goes across the floor'
    firm_ground(-11, 11, 0, 11); platform(-10, -20, 10, -.2, most=5.0); store_house(-2, 5.6, 11, 7); crane(5, -15.5)
    for i in range(34): beam((-14+i*.84, -8.4, HOUSES.UP+.05), (-14+i*.84, -4.4, HOUSES.UP+.05), .45, .3, 'bark')
    ladder(-5, -20); rail((-10, -20), (-6.2, -20)); rail((-3.8, -20), (3, -20))

# ---------- bridges of the cities: 6.4 m wide, with pointed feet against the water
def bridge(length, n, deck, spring, pier=3.4, mat='fort', gap=None, toll=False):
    'deck: the height of the road at x. spring: the height where the arches begin. gap: the arch that a flood broke'
    W_ = 3.2; span = (length-pier*(n+1))/n; x = -length/2
    def side(y, s, pts): outward(mat, [V((a, y, b)) for a, b in pts], (0, s, 0), tone(.82, 1), (0, y, 0), (1, 0, 0), rnd.uniform(0, 12))
    for i in range(n+1):
        a, b = x, x+pier
        for s in (-1, 1):
            side(s*W_, s, [(a, 0), (b, 0), (b, deck(b)+.9), (a, deck(a)+.9)])
            tip = V(((a+b)/2, s*(W_+2.6), 0)); top = deck((a+b)/2)*.55
            for p, q in ((V((a, s*W_, 0)), tip), (tip, V((b, s*W_, 0)))):
                outward(mat, [p, q, q+V((0, 0, top)), p+V((0, 0, top))], (q.x-p.x and (-(q.y-p.y)*s), s*abs(q.x-p.x), 0), tone(.75, .95))
            outward('cutfort', [V((a, s*W_, top)), tip+V((0, 0, top)), V((b, s*W_, top))], (0, 0, 1), tone(.8, 1))
        x = b
        if i == n: break
        broken = i == gap; mid = x+span/2; rise = min(span/2, deck(mid)-spring-1.1)
        arc = [(mid-span/2*math.cos(k/8*PI), spring+rise*math.sin(k/8*PI)) for k in range(9)]
        for s in (-1, 1):
            for k, ((p, q), (r, u)) in enumerate(zip(arc, arc[1:])):
                if broken and 1 < k < 6: continue
                side(s*W_, s, [(p, q), (r, u), (r, deck(r)+.9), (p, deck(p)+.9)])
            if not broken: voussoirs(at((0, s*W_, 0), (-s, 0, 0))[0], [(-s*a_, b_) for a_, b_ in arc][::1] if s < 0 else [(-a_, b_) for a_, b_ in arc][::-1], 'cutfort', 11, .55, .12)
        for k, ((p, q), (r, u)) in enumerate(zip(arc, arc[1:])):
            if not (broken and 1 < k < 6): outward(mat, [V((p, -W_, q)), V((p, W_, q)), V((r, W_, u)), V((r, -W_, u))], (mid-(p+r)/2, 0, -1), tone(.65, .85))
        if broken:
            for y in (-2.4, -.8, .8, 2.4): beam((arc[2][0]-1.4, y, deck(arc[2][0])-.2), (arc[6][0]+1.4, y, deck(arc[6][0])-.2), .4, .45, 'wood')
            for k in range(int((arc[6][0]-arc[2][0]+2)/.5)): a_ = arc[2][0]-1+k*.5; box('plank', (a_, 0, deck(a_)+.02), (.46, 6.2, .14), t=tone(.74, 1))
        x += span
    m = int(length/4)
    for i in range(m):
        a, b = -length/2+length*i/m, -length/2+length*(i+1)/m
        if gap is not None:
            g0 = -length/2+pier+gap*(span+pier); 
            if g0+span*.12 < (a+b)/2 < g0+span*.88: continue
        face('rimblock', [V((a, -W_, deck(a))), V((b, -W_, deck(b))), V((b, W_, deck(b))), V((a, W_, deck(a)))], tone(.8, 1))
        for s in (-1, 1):
            face('cutfort', [V((a, s*W_, deck(a)+.9)), V((b, s*W_, deck(b)+.9)), V((b, s*(W_-.45), deck(b)+.9)), V((a, s*(W_-.45), deck(a)+.9))][::-s], tone(.85, 1))
            outward(mat, [V((a, s*(W_-.45), deck(a))), V((b, s*(W_-.45), deck(b))), V((b, s*(W_-.45), deck(b)+.9)), V((a, s*(W_-.45), deck(a)+.9))], (0, -s, 0), tone(.8, 1))
    for s in (-1, 1): outward(mat, [V((s*length/2, -W_, 0)), V((s*length/2, W_, 0)), V((s*length/2, W_, deck(s*length/2))), V((s*length/2, -W_, deck(s*length/2)))], (s, 0, 0), tone(.8, .95))

def hump(low, high, L): return lambda x: low+(high-low)*max(0, 1-(2*x/L)**2)
def bridge_low_and_long(): bridge(164, 9, lambda x: 5.0, .8)
def bridge_high_in_the_middle(): bridge(132, 5, hump(4.5, 15.0, 132), 1.2, 4.6)
def bridge_with_a_toll_house():
    bridge(148, 8, lambda x: 4.6, .6, 4.4)
    block_house(52, 0, 10, 13, 7, 4.5, PI/2, 4.6, 'brick', 'slate', GREYROOF, windows=3, door=False, cell=4)
    for s in (-1, 1): P = at((52+s*6.5, 0, 4.6), (0, s, 0))[0]; face('dark', [P(-2, 0, .06), P(2, 0, .06), P(2, 3.6, .06), P(-2, 3.6, .06)], (1, 1, 1))
    gate_house(77, 0, PI/2, 12, 5, 11, 'fort')
def bridge_mended_with_wood(): bridge(140, 6, hump(5.0, 8.0, 140), 1.0, 4.0, gap=2)

LARGE = ['brick', 'slate', 'door', 'block', 'rubble', 'rope', *BASIC]
STRONG = ['mountain', 'door', 'rope', *BASIC]
BIG_ONES = {
    'castle-of-a-duke': (castle_of_a_duke, ['castle', 'brown', 'ground', *LARGE]), 'castle-on-the-crater-rim': (castle_on_the_crater_rim, ['rim', 'rimblock', 'olive', 'ground', *LARGE]),
    'castle-with-one-house': (castle_with_one_house, ['castle', 'brown', 'ground', *LARGE]),
    'stronghold-on-one-slope': (stronghold_on_one_slope, ['grey', 'slates', 'crag', 'rimblock', 'ground', *STRONG]), 'stronghold-on-both-slopes': (stronghold_on_both_slopes, ['grey', 'slates', 'crag', 'ground', *STRONG]),
    'stronghold-on-a-spur': (stronghold_on_a_spur, ['grey', 'slates', 'crag', 'ground', *STRONG]), 'stronghold-on-the-plain': (stronghold_on_the_plain, ['grey', 'slates', 'crag', 'ground', *STRONG]),
    'trading-post-of-barlegne': (post_barlegne, ['log', 'turf', 'field', 'end', 'door', *BASIC]), 'trading-post-of-fincrev': (post_fincrev, ['log', 'turf', 'field', 'end', 'rubble', 'door', *BASIC]),
    'harbour-one-long-floor': (harbour_long, ['crag', 'rimcut', 'thatch', 'plank', 'fresh', 'bark', 'door', 'rope', *BASIC]), 'harbour-two-arms': (harbour_two_arms, ['crag', 'rimcut', 'thatch', 'plank', 'fresh', 'bark', 'door', 'rope', *BASIC]),
    'harbour-three-floors': (harbour_three_floors, ['crag', 'rimcut', 'thatch', 'plank', 'fresh', 'bark', 'door', 'rope', *BASIC]), 'harbour-small-landing-place': (harbour_small, ['crag', 'rimcut', 'thatch', 'plank', 'fresh', 'bark', 'door', 'rope', *BASIC]),
    'bridge-low-and-long': (bridge_low_and_long, ['fort', 'cutfort', 'rimblock', *BASIC]), 'bridge-high-in-the-middle': (bridge_high_in_the_middle, ['fort', 'cutfort', 'rimblock', *BASIC]),
    'bridge-with-a-toll-house': (bridge_with_a_toll_house, ['fort', 'cutfort', 'rimblock', 'brick', 'slate', 'door', 'block', 'rubble', *BASIC]), 'bridge-mended-with-wood': (bridge_mended_with_wood, ['fort', 'cutfort', 'rimblock', 'plank', *BASIC])}
def castle_of_foscar():
    'two gates in one line: the road of the bridge goes through the yard. A house and a wall divide the yard'
    W_, D_, G = 42, 28, -10
    for a, b in (((-W_, D_), (-W_, G+7)), ((-W_, G-7), (-W_, -D_)), ((W_, -D_), (W_, G-7)), ((W_, G+7), (W_, D_)), ((W_, D_), (-W_, D_)), ((-W_, -D_), (W_, -D_))): curtain(a, b, 7)
    for x in (-W_, W_): gate_house(x, G, PI/2)
    for x, y in ((-W_, D_), (W_, D_), (-W_, -D_)): watch_tower(x, y, 7, 11)
    curtain((-W_, 3), (-6.5, 3), 5, 1.6); curtain((6.5, 3), (36, 3), 5, 1.6); gate_house(0, 3, 0, 13, 3, 6)
    grain_store(-24, -21, 26, 10); grain_store(22, -21, 24, 10)
    block_house(6, 17, 34, 11, 8.6, 4.6, mat='brick', roof='brown', color=STRAW, windows=7, chim=True)
    block_house(-22, 15, 9, 16, 7.4, 3.8, mat='brick', roof='brown', color=STRAW, windows=2)
    watch_tower(34, 20, 8, 26)
    for x, y, ry in ((37, -4, PI/2), (-37, 14, PI/2)): block_house(x, y, 8, 6, 5.2, 2.6, ry, mat='brick', roof='brown', color=STRAW)
    draw_well(-34, 10, 1.4)
BIG_ONES.update({'castle-of-foscar': (castle_of_foscar, ['castle', 'brown', *LARGE])})
SPECIAL.update(BIG_ONES)
SPECIAL.update({'hall-of-belisond': (hall_belisond, [*[n for n in HALL if n != 'quintavorn'], 'belisond']), 'hall-of-luctarond': (hall_luctarond, [*[n for n in HALL if n != 'quintavorn'], 'luctarond'])})

def families():
    'gives models whose paints fit together one list of paints, so that they share one image. An image is at most 2048 pixels high'
    sets = {n: {'quintavorn' if p == 'two-signs' else p for p in paints} for n, (_, paints) in SPECIAL.items()}
    high = {p: len(MAKE[p]()[0])+2*PAD for p in set().union(*sets.values())}; size = lambda s: sum(high[p] for p in s)
    F = []
    for n in sorted(sets, key=lambda n: (-size(sets[n]), n)):
        fit = [f for f in F if size(f | sets[n]) <= 2048]
        if fit: min(fit, key=lambda f: size(sets[n]-f)).update(sets[n])
        else: F.append(set(sets[n]))
    return {n: sorted(next(f for f in F if s <= f)) for n, s in sets.items()}

if __name__ == '__main__':
    MAKE['quintavorn'] = two_signs; FAMILY = families()     # the banner of Quintavorn stays at the same place in it
    for name in sys.argv[2:] or SPECIAL:
        make, paints = SPECIAL[name][0], FAMILY[name]
        img = start(','.join(paints), paints); rnd.seed(name); make()
        if name.startswith(('inn-medrenne', 'inn-mere', 'council-around', 'stronghold', 'harbour')): HOUSES.drop_hidden(PARTS[''])       # they lose their hidden faces, as the houses do
        os.makedirs(sys.argv[1], exist_ok=True); save(os.path.abspath(os.path.join(sys.argv[1], name+'.glb')), img); shrink(os.path.join(sys.argv[1], name+'.glb'))
        print(name, sum(len(f[0])-2 for p in PARTS.values() for f in p), 'triangles')
