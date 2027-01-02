# The special buildings outside Valmor in the new style. python3 special.py <out folder> [name ...]
# The parts and the paint are in kit.py and houses.py. Meters, z up, front toward -y.
import os, sys; sys.path.insert(0, os.environ.get('KIT', os.path.dirname(os.path.abspath(__file__))))
from houses import *
import build as BUILD_
import houses as HOUSES
HOUSES.BUILD = BUILD_

MAKE['bronze'] = lambda: plain('#a97138', .05, 1.4)

# ---------- water mill in the stream, 10 x 8 m with a wheel of 5.4 m. The foot is of stone, and the walls are of pressed earth
def mill_in_stream():
    X0, X1, Y0, Y1, FOOT, H, RISE = -5.0, 5.0, -4.0, 4.0, 1.7, 3.0, 2.8
    sides = lambda z, h, grow, **k: [Side((X0-grow, Y0-grow, z), (1, 0, 0), X1-X0+2*grow, h, **k), Side((X1+grow, Y0-grow, z), (0, 1, 0), Y1-Y0+2*grow, h, **k),
                                     Side((X1+grow, Y1+grow, z), (-1, 0, 0), X1-X0+2*grow, h, **k), Side((X0-grow, Y1+grow, z), (0, -1, 0), Y1-Y0+2*grow, h, **k)]
    F, R_, B, L = sides(0, FOOT, .18, mat='stone', proud=12, lump=.05, cells=1.4)
    F.slit(8.2, .6, .6, .5); R_.slit(1.0, .5, .6, .4); B.slit(5.2, .6, .6, .5)
    for s in (F, R_, B, L): s.build()
    for c, u, w in (((0, Y0-.09), 'x', X1-X0+.5), ((0, Y1+.09), 'x', X1-X0+.5), ((X0-.09, 0), 'y', Y1-Y0+.5), ((X1+.09, 0), 'y', Y1-Y0+.5)):       # the top of the foot
        n = round(w/.9)
        for i in range(n):
            a = -w/2+w*(i+.5)/n; box('cut', (a if u == 'x' else c[0], c[1] if u == 'x' else a, FOOT-.02), (w/n-.02, .42, .16) if u == 'x' else (.42, w/n-.02, .16), t=tone(.86, 1))
    F, R_, B, L = sides(FOOT, H, 0, mat='earth', lump=.07, cells=1.7, proud=0, t=(.93, 1))
    w = dict(mat='wood', frame='wood')
    F.door(3.0, 1.4, 2.1, step=None, **w); F.window(6.2, 1.1, .8, .9, shut='r', **w); F.window(8.3, 1.1, .8, .9, shut='c', **w)
    B.window(2.4, 1.1, .8, .9, shut='lr', **w); B.window(7.0, 1.1, .8, .9, shut='l', **w)
    L.door(4.6, 1.2, 2.0, step=None, **w); L.window(1.6, 1.2, .7, .8, shut='c', **w)
    R_.window(6.4, 1.5, .6, .6, **w)
    for s in (F, R_, B, L): s.build()
    Z = FOOT+H
    for x, y, u in ((X0, Y1, -1), (X1, Y0, 1)): gable_wall((x, y, Z), (0, u, 0), Y1-Y0, RISE, 'earth')
    gable((0, 0, Z), X1-X0, Y1-Y0, RISE, over=.7, eave=.7)
    for x in (X0-.06, X1+.06):
        beam((x, Y0-.3, Z), (x, Y1+.3, Z), .2, .22)
        beam((x, 0, Z), (x, 0, Z+RISE-.15), .18, .18)
    for i in range(6):                  # the stair of stone to the door
        box('cut', (-2.0, Y0-.4-(5-i)*.32, 0), (1.9-.02*i, .34, (i+1)*FOOT/6), t=tone(.84, 1))
    chimney(-3.0, 1.6, Z+1.2, Z+RISE+1.0, .7, 'stone', 'cut')
    # the wheel turns: a part of its own. Its axle goes along x into the wall
    CX, CZ, R0, HALF = X1+1.15, 2.75, 2.7, .55
    beam((X1-.1, 0, CZ), (CX+HALF+.75, 0, CZ), .34, .34)
    bx = CX+HALF+.55                    # the outer end of the axle lies on two posts
    for s in (-1, 1): beam((bx, s*.75, 0), (bx, s*.08, CZ-.2), .26, .26)
    beam((bx, -.6, CZ-.22), (bx, .6, CZ-.22), .34, .24)
    for s in (-1, 1): loft('stone', [ring(bx, s*.75, .36, 0, 7), ring(bx, s*.75, .28, .4, 7)], .03, t=(.84, 1))
    part('wheel'); HINGE['wheel'] = V((CX, 0, CZ))
    P = lambda x, r, a: V((x, r*math.cos(a), CZ+r*math.sin(a)))
    N = 16
    for s in (-1, 1):
        x = CX+s*HALF
        for i in range(N):
            a, b = i/N*math.tau, (i+1)/N*math.tau
            beam(P(x, R0-.38, a), P(x, R0-.38, b), .14, .24, up=(1, 0, 0))
        for i in range(8): beam(P(x, .1, i/8*math.tau+.2), P(x, R0-.4, i/8*math.tau+.2), .13, .16, 'woodlight', up=(1, 0, 0))
    for i in range(N):
        a = (i+.5)/N*math.tau; M = Matrix.Rotation(a-PI/2, 3, 'X')
        c = P(CX, R0-.24, a); box('woodlight', c - M @ V((0, 0, .24)), (2*HALF+.3, .1, .48), M, tone(.7, 1))
    loft('iron', [[V((CX+x, .24*math.cos(i/8*math.tau), CZ+.24*math.sin(i/8*math.tau))) for i in range(8)] for x in (-HALF-.08, HALF+.08)], top=False, tri=False)
    part('')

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
    # the two long sides are open, so each side sees the other one weigh. A low wall, posts, and shutters that stand open
    for s in (-1, 1):
        x = s*(W2-.15)
        for y, mat in ((-3.75, 'rimblock'), (-.18, 'rimblock')):
            for k in range(int(H/.42)): box(mat, (x+rnd.uniform(-.015, .015), y, Z+k*.42), (.42, .5, .4), t=tone(.84, 1))
        for y in (.18, 2.0, 3.82): beam((x, y, Z), (x, y, Z+H), .22, .22, 'wood')
        for k in range(3):
            for i, y in enumerate((-2.9, -1.96, -1.02)): box('rimcut', (x, y+(.06 if k == 1 else 0), Z+k*.33), (.34, .92, .32), t=tone(.84, 1))
        box('rimblock', (x, -1.96, Z+.99), (.46, 3.1, .1))
        for z in (.12, .38, .64, .9): box('plank', (x, 2.0, Z+z-.12), (.1, 3.45, .24), t=tone(.76, 1))
        box('woodlight', (x, 2.0, Z+1.02), (.28, 3.5, .08))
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

SPECIAL = {
    'mill-in-the-stream': (mill_in_stream, ['stone', 'cut', 'earth', 'thatch', 'door', *BASIC]),
    'scale-half-stone-half-planks': (scale_half_and_half, ['crag', 'rimcut', 'rimblock', 'thatch', 'plank', 'fresh', 'bark', 'bronze', 'door', *BASIC])}
if __name__ == '__main__':
    for name in sys.argv[2:] or SPECIAL:
        make, paints = SPECIAL[name]; img = start(name, paints); rnd.seed(name); make()
        os.makedirs(sys.argv[1], exist_ok=True); save(os.path.abspath(os.path.join(sys.argv[1], name+'.glb')), img)
        print(name, sum(len(f[0])-2 for p in PARTS.values() for f in p), 'triangles')
