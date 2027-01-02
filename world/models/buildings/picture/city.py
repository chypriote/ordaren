# The buildings that many cities have, in the new style. python3 city.py <out folder> [name ...]
# The folder city holds the files. The cities load them with ../painted.js. Each model has the size and the place of the code model that it replaces.
# The parts and the paint are in kit.py, houses.py and special.py. Meters, z up, front toward -y.
import os, sys; sys.path.insert(0, os.environ.get('KIT', os.path.dirname(os.path.abspath(__file__))))
from special import *

def door(x, y, w, h, mat='door', z=0, side=-1):     # a door in a wall that looks to -y (side -1) or +y
    Y = y+side*.06; face(mat, [V((x-w/2, Y, z)), V((x+w/2, Y, z)), V((x+w/2, Y, z+h)), V((x-w/2, Y, z+h))][::-side], (1, 1, 1))
def gables(x, y, w, d, h, rise, mat, roof, color, ry=0, over=.6, th=.35, cell=3.0):    # a roof with two sides and the two gable walls. w: the length of the ridge
    M = Matrix.Rotation(ry, 3, 'Z'); Q = lambda a, b: V((x, y, h))+M @ V((a, b, 0)); u, v = M @ V((1, 0, 0)), M @ V((0, 1, 0))
    gable_wall(Q(-w/2, d/2), -v, d, rise, mat); gable_wall(Q(w/2, -d/2), v, d, rise, mat)
    gable((x, y, h), w, d, rise, ry, over=over, eave=.55, th=th, mat=roof, color=color, cap=True, trim=None, cell=cell, lump=.08)
def walls(x, y, w, d, h, mat, z=0, ry=0):
    M = Matrix.Rotation(ry, 3, 'Z'); c = V((x, y, z)); Q = lambda a, b: c+M @ V((a, b, 0)); u, v = M @ V((1, 0, 0)), M @ V((0, 1, 0))
    for o, a, L in ((Q(-w/2, -d/2), u, w), (Q(w/2, -d/2), v, d), (Q(w/2, d/2), -u, w), (Q(-w/2, d/2), -v, d)):
        face(mat, [o, o+a*L, o+a*L+V((0, 0, h)), o+V((0, 0, h))], tone(.85, 1), o, a, rnd.uniform(0, 12))

# ---------- a hall of the kings: 15 x 34 m, walls of 13 m, with tall windows between the buttresses
def kings_walls(W, D, H):
    walls(0, 0, W, D, H, 'king'); n = round(D/7.5)
    for s in (-1, 1):
        for k in range(n+1):
            y = -D/2+k*D/n
            box('king', (s*(W/2+.8), y, 0), (2.2, 1.8, H-1.5), t=tone(.9, 1), skip=('bottom',))
            if k < n:
                m = y+D/n/2; X = s*(W/2+.07); pts = [V((X, m-1.5, H*.26)), V((X, m+1.5, H*.26)), V((X, m+1.5, H*.68)), V((X, m, H*.82)), V((X, m-1.5, H*.68))]
                face('dark', pts[::s], (1, 1, 1))
        box('king', (s*W/2, -D/2, 0), (2.4, 2.4, H), t=tone(.9, 1), skip=('bottom',))
    door(0, -D/2, W*.26, H*.6)
    box('king', (0, -D/2-.35, H*.6), (W*.34, .6, .8), t=tone(.9, 1))
def kings_hall():
    W, D, H = 15, 34, 13
    kings_walls(W, D, H); box('king', (0, 0, H-.5), (W+.9, D+.9, .8), t=tone(.88, 1))
    gables(0, 0, D+.4, W, H+.3, W*.3, 'king', 'slate', GREYROOF, PI/2, over=.8, th=.45, cell=4.4)
def kings_hall_without_roof():
    'the roof fell in long ago, and people built their houses inside, on the old vault'
    W, D, H = 16, 36, 13
    kings_walls(W, D, H); face('earth', [V((-W/2, -D/2, H)), V((W/2, -D/2, H)), V((W/2, D/2, H)), V((-W/2, D/2, H))], tone(.8, .95))
    for s in (-1, 1):                               # what is left of the upper wall, broken
        for k in range(round(D/3)):
            box('king', (s*(W/2-.65), -D/2+1.5+k*3, H), (1.3, 3.05, .8+rnd.random()*3.4), t=tone(.86, 1), skip=('bottom',))
        box('king', (0, s*(D/2-.65), H), (W, 1.3, 2 if s > 0 else 4), t=tone(.86, 1), skip=('bottom',))
    for k, y in enumerate((-11, -2.6, 5.8)):
        x = (-1 if k % 2 else 1)*1.2; walls(x, y, 7, 5.6, 2.8, 'earth', H); gables(x, y, 7.6, 5.6, H+2.8, 1.9, 'earth', 'thatch', STRAW, over=.5, th=.3, cell=1.6)
        door(x-1, y-2.8, 1.1, 1.9, z=H)

# ---------- Varagne: the house of a family, a granary on stones, the scale, and the guard house
def family_house():
    walls(0, 0, 13, 9, 6, 'earth'); gables(0, 0, 13, 9, 6, 3, 'earth', 'thatch', STRAW, over=.7, cell=1.6)
    for x in (-4, 0, 4): box('dark', (x, -4.55, 4), (1, .1, 1.1))
    door(2, -4.5, 1.4, 2.3); box('dark', (-3, -4.55, 1.3), (1, .1, 1.1))
def granary():
    for a in (-2.6, 2.6):
        for b in (-4, 0, 4): box('stone', (a, b, -.2), (.9, .9, 1.4), t=tone(.85, 1))
    walls(0, 0, 7.4, 12, 5, 'earth', 1.1); face('plank', [V((-3.7, -6, 1.1)), V((-3.7, 6, 1.1)), V((3.7, 6, 1.1)), V((3.7, -6, 1.1))], tone(.7, .85))
    gables(0, 0, 12.6, 7.4, 6.1, 3.4, 'earth', 'thatch', STRAW, PI/2, over=.7, cell=1.6)
    door(0, -6, 1.6, 2, z=1.8); box('wood', (0, -6.7, -.1), (2, 1.4, 1.5), t=tone(.85, 1))
def scale_house():
    for a in (-1, 1):
        for b in (-1, 1): box('stone', (a*5, b*4, 0), (1.2, 1.2, 5), t=tone(.86, 1), skip=('bottom',))
    box('wood', (0, 0, 4.5), (11.4, 9.4, .7), t=tone(.85, 1))
    gables(0, 0, 11.4, 9.4, 5.2, 3.6, 'earth', 'thatch', STRAW, over=.8, cell=1.6)
    beam((0, 0, 0), (0, 0, 4.6), .5, .5); beam((-3.4, 0, 3.8), (3.4, 0, 4.1), .35, .35)
    for s in (-1, 1):
        for q in (-.7, .7): beam((s*3.3, 0, 3.9), (s*3.3+q, 0, 1.2), .08, .08, 'iron')
        box('iron', (s*3.3, 0, .9), (2, 2, .25))
    for i in range(5): box('earth', (-3.6+i*.9, -2.6, 0), (.9, 1, 1.1+.3*(i % 2)), t=tone(.9, 1))
def guard_house():
    walls(0, 0, 9, 8, 9, 'stone'); box('cut', (0, 0, 9), (9.6, 8.6, .6), t=tone(.9, 1))
    hip(0, 0, 9, 8, 9.6, 3.4, .5, th=.3, mat='slate', color=GREYROOF)
    for u in (-2.4, 2.4):
        for z in (2, 5.6):
            for s in (-1, 1): box('dark', (u, s*4.05, z), (.8, .1, 1.4))
    door(0, -4, 1.7, 2.6)
    walls(7.4, 0, 7, 6, 3, 'stone'); gables(7.4, 0, 6, 7, 3, 2, 'stone', 'slate', GREYROOF, PI/2, over=.4, cell=3)

# ---------- Neresol: the high house with two parts, the smithy and a tomb
def tall_house_neresol():
    for X, W, h in ((-4, 8, 9), (4, 8, 6)):
        walls(X, 0, W, 9, h, 'plaster'); walls(X, 0, W+.15, 9.15, 1, 'lava')
        gables(X, 0, W, 9, h, 2.6, 'plaster', 'tile', GREYROOF, over=.5, cell=2.4)
        y = 2.2
        while y < h:
            for q in (-.25, .25):
                for s in (-1, 1): box('dark', (X+q*W, s*4.6, y), (1, .1, 1.3))
            y += 3
    door(-4, -4.6, 1.5, 2.1)
def smithy(wall, roof, color, W, h, D=8):
    walls(0, 0, W, D, h, wall); gables(0, 0, W, D, h, 2.6, wall, roof, color, over=.6, cell=2.4)
    door(-1.4, -D/2, 4.2, 3.2, 'dark')
    loft(wall, [ring(3.3, 1.7, 1.6, 0, 10), ring(3.3, 1.7, 1.05, 11, 10)], [0, .04], t=(.8, 1), top=False)
    box('dark', (3.3, 1.7, 10.9), (1.4, 1.4, .1)); box('iron', (2.6, -6, 0), (1, 1.8, 1))
def smithy_neresol(): smithy('lava', 'tile', GREYROOF, 9, 4.4)
def smithy_stone(): smithy('stone', 'slate', GREYROOF, 10, 4.6)
def smithy_mere(): smithy('rim', 'slate', GREYROOF, 10, 4.6)
def tomb():
    walls(0, 0, 4.4, 6, 4, 'lava'); gables(0, 0, 6, 4.4, 4, 1.6, 'lava', 'stone', GREYROOF, PI/2, over=.4, th=.45)
    door(0, -3, 1.3, 2, 'dark'); box('cut', (0, -3.15, 2.2), (2.4, .35, .5), t=tone(.9, 1))

# ---------- duchies and coast: a store, a small castle and the scale of the Mere
def store():
    W, D, H = 26, 13, 12
    walls(0, 0, W, D, H, 'stone'); hip(0, 0, W, D, H, D*.42, .7, th=.35, mat='slate', color=GREYROOF)
    n = round(W/5)
    for i in range(n+1):
        for s in (-1, 1): box('cut', (-W/2+.7+i*(W-1.4)/n, s*(D/2+.5), 0), (1.3, 1.6, H*.8), t=tone(.86, 1), skip=('bottom',))
    for i in range(n):
        for s in (-1, 1): box('dark', (-W/2+.7+(i+.5)*(W-1.4)/n, s*(D/2+.06), H*.8), (.6, .1, .9))
    door(0, -D/2, 2.4, 3.2)
def small_castle(wall='stone'):
    W, D = 17, 14
    for a, b in (((-W, D), (-W, -D)), ((W, -D), (W, D)), ((W, D), (-W, D)), ((-W, -D), (-6.5, -D)), ((6.5, -D), (W, -D))): curtain(a, b, 7, mat=wall)
    gate_house(0, -D, 0, mat=wall)
    watch_tower(-W, D, 6.4, 14, mat=wall); watch_tower(W, -D, 6.4, 12, mat=wall)
    walls(9, 7, 8.4, 8.4, 22, wall); hip(9, 7, 8.4, 8.4, 22, 5, .4, th=.3, mat='slate', color=GREYROOF)
    for z in (6, 12, 17):
        for q in (-1, 1): box('dark', (9+q*1.8, 2.75, z), (1.1, .1, 1.7))
    block_house(-6, 8.6, 17, 8, 7, 3.6, mat='brick', roof='thatch', color=STRAW, windows=4)
    block_house(-11, -5, 9, 7, 5.4, 3.4, PI/2, mat=wall, roof='thatch', color=STRAW, windows=2)
def small_castle_mere(): small_castle('rim')
def scale_mere():
    walls(0, 3, 11, 5.6, 6, 'rimcut'); gables(0, 3, 11, 5.6, 6, 3, 'rimcut', 'thatch', STRAW, over=.6, cell=1.6)
    for s in (-1, 1): box('wood', (s*5, -5, 0), (1, 1, 5.6), t=tone(.85, 1))
    face('thatch', [V((-6.4, .6, 6.4)), V((-6.4, -6.4, 5)), V((6.4, -6.4, 5)), V((6.4, .6, 6.4))], tone(.85, 1))
    beam((0, -2.4, 0), (0, -2.4, 5.4), .5, .5); beam((-3.6, -2.4, 4.4), (3.6, -2.4, 4), .35, .35)
    for s in (-1, 1): beam((s*3.4, -2.4, 4.2), (s*3.4, -2.4, 1.4), .08, .08, 'iron'); box('iron', (s*3.4, -2.4, 1.1), (2.2, 2.2, .3))

# ---------- the roof of a city gate, 13 x 5 m. The lower edge of the roof is the ground of the model
def gate_roof(mat, color): hip(0, 0, 13, 5, .35, 2.8, .6, th=.3, mat=mat, color=color)
def gate_roof_thatch(): gate_roof('thatch', STRAW)
def gate_roof_slate(): gate_roof('slate', GREYROOF)
def gate_roof_tile(): gate_roof('tile', GREYROOF)

# ---------- Piangra: the university. A T-shaped hall: the stem is a way to round cloisters like those of the schools. 56 x 60
def cloister(cx, cy, r, gate, n=16):
    'a ring of roof on plain pillars around an open yard. gate: the side that stays open'
    at = lambda q, k, z: V((cx+q*math.cos(2*PI*k/n), cy+q*math.sin(2*PI*k/n), z))
    face('cut', [at(r-3.4, k, .12) for k in range(n)], (.9, .9, .9))
    for k in range(n):
        if k == gate % n: continue
        a, b = at(r, k, 0), at(r, k+1, 0)
        face('earth', [a, b, at(r, k+1, 4.4), at(r, k, 4.4)], tone(.85, 1)); face('earth', [at(r-.6, k+1, 0), at(r-.6, k, 0), at(r-.6, k, 4.4), at(r-.6, k+1, 4.4)], tone(.65, .8))
        face('slate', [at(r+.5, k, 4.3), at(r+.5, k+1, 4.3), at(r-1.7, k+1, 5.8), at(r-1.7, k, 5.8)], tone(.85, 1))
        face('slate', [at(r-1.7, k, 5.8), at(r-1.7, k+1, 5.8), at(r-3.9, k+1, 3.8), at(r-3.9, k, 3.8)], tone(.75, .92))
        for m in (k, k+.5): p = at(r-3.4, m, 0); box('king', p, (.6, .6, 3.9), t=tone(.9, 1), skip=('bottom',))
    box('cut', (cx, cy, 0), (1.8, 1.8, 1.1), t=tone(.9, 1))
def university():
    # the top of the T: two floors
    walls(0, 24, 40, 12, 14, 'king'); box('cut', (0, 24, 7), (40.6, 12.6, .5), t=tone(.9, 1))
    gables(0, 24, 40, 12, 14, 5, 'king', 'slate', GREYROOF, over=.8, th=.4, cell=3.6)
    for k in range(8):
        x = -17.5+k*5
        if abs(x) > 5:
            for z, h in ((2, 3.6), (9, 3.4)): box('dark', (x, 17.95, z), (1.5, .1, h))
        else: box('dark', (x, 17.95, 10), (1.5, .1, 3))
        for z, h in ((2, 3.6), (9, 3.4)): box('dark', (x, 30.05, z), (1.5, .1, h))
    # the stem: a long hall that is the way to all the cloisters
    walls(0, -4, 9, 44, 8, 'king'); gables(0, -4, 44, 9, 8, 3.6, 'king', 'slate', GREYROOF, PI/2, over=.7, th=.35, cell=3.2)
    door(0, -26, 3.4, 4.6)
    for y in range(-23, 16, 6):
        for s in (-1, 1): box('dark', (s*4.55, y, 5), (.1, 1.4, 2))
    walls(23.5, 24, 8, 8, 27, 'king'); box('king', (23.5, 24, 27), (9.4, 9.4, .8), t=tone(.88, 1)); hip(23.5, 24, 8, 8, 27.8, 6.5, .6, th=.35, mat='slate', color=GREYROOF)
    for z in (6, 12, 18, 23): box('dark', (23.5, 19.95, z), (1.2, .1, 2.2)); box('dark', (27.55, 24, z), (.1, 1.2, 2.2))
    cloister(-16, -13, 12, 0, 18); cloister(-12, 8, 8, 0, 14); cloister(15, -1, 11, 8, 16); cloister(11, -20, 7, 6, 12)

# ---------- Grafolt: the arena for duels, oval, with steps to sit on. 58 x 46
def arena():
    n = 30; ring = lambda rx, ry, k, z: V((rx*math.cos(2*PI*k/n), ry*math.sin(2*PI*k/n), z))
    def band(mat, rx0, ry0, z0, rx1, ry1, z1, k, tn): face(mat, [ring(rx0, ry0, k, z0), ring(rx0, ry0, k+1, z0), ring(rx1, ry1, k+1, z1), ring(rx1, ry1, k, z1)], tone(*tn))
    face('earth', [ring(15, 10, k, .15) for k in range(n)], (1, 1, 1))
    for k in range(n):
        gate = k in (n*3//4-1, n*3//4, n//4-1, n//4)
        if gate: continue
        band('lava', 29, 23, 0, 29, 23, 11, k, (.86, 1)); band('plaster', 29, 23, 11, 27.6, 21.6, 11.4, k, (.85, 1)); band('lava', 27.6, 21.6, 11.4, 27.6, 21.6, 8.6, k, (.75, .9))
        for i in range(4):                              # four rows of seats
            a, b, z = 15+i*3.15, 10+i*2.9, 2.2+i*1.7
            band('lava', a, b, z-1.7 if i else 0, a, b, z, k, (.7, .85)); band('stone', a, b, z, a+3.15, b+2.9, z, k, (.88, 1))
        for m, z in ((k+.22, .4), (k+.22, 5.6)):         # the openings of the outer wall
            face('dark', [ring(29.08, 23.08, m, z), ring(29.08, 23.08, m+.56, z), ring(29.08, 23.08, m+.56, z+3.4), ring(29.08, 23.08, m+.28, z+4.4), ring(29.08, 23.08, m, z+3.4)], (1, 1, 1))
    for s in (-1, 1):                                   # the two gates, with roofs of tiles
        for a in (-1, 1): walls(a*8, s*18.5, 4.6, 10, 13, 'lava'); hip(a*8, s*18.5, 4.6, 10, 13, 2.4, .5, th=.25, mat='tile', color=STRAW)
        box('lava', (0, s*22, 7.5), (11.4, 2.4, 3.6), t=tone(.86, 1))

# ---------- Ilena: a rock in the mud with houses around it and a great hall on top. 50 x 44, 34 m high
def tide_rock():
    n = 13; sides = [(rnd.uniform(.86, 1.12)) for _ in range(n)]
    def ring(r, z, k): k %= n; a = 2*PI*k/n; return V((r*1.12*sides[k]*math.cos(a), r*sides[k]*math.sin(a), z))
    steps = [(23, -1), (21.5, 5), (17, 5.4), (15.5, 12), (11.5, 12.4), (10, 20), (7.5, 20.4)]
    for (r0, z0), (r1, z1) in zip(steps, steps[1:]):
        for k in range(n): face('rim', [ring(r0, z0, k), ring(r0, z0, k+1), ring(r1, z1, k+1), ring(r1, z1, k)], tone(.62 if z1-z0 > 1 else .9, .85 if z1-z0 > 1 else 1))
    face('rim', [ring(7.5, 20.4, k) for k in range(n)], tone(.85, 1))
    for r, z, count, skip in ((19.3, 5.3, 12, (9,)), (13.4, 12.3, 9, (2,))):     # two rings of houses on the ledges
        for i in range(count):
            if i in skip: continue
            a = 2*PI*(i+.5)/count; k = a/(2*PI)*n; s = sides[int(k) % n]*(1-(k % 1))+sides[(int(k)+1) % n]*(k % 1)
            x, y = r*1.12*s*math.cos(a)*.97, r*s*math.sin(a)*.97; w = rnd.uniform(4, 5.6); h = rnd.uniform(3, 4.6); ry = a+PI/2
            walls(x, y, w, 3.6, h, 'rimcut' if i % 3 else 'brick', z, ry); gables(x, y, w, 3.6, z+h, 1.9, 'rimcut', 'thatch', STRAW, ry, over=.35, th=.25, cell=1.8)
    walls(0, 0, 11, 8, 8, 'rimcut', 20.3); gables(0, 0, 11, 8, 28.3, 4.4, 'rimcut', 'slate', GREYROOF, over=.6, cell=2.4)
    walls(4.4, 1.5, 4, 4, 14, 'rimcut', 20.3); hip(4.4, 1.5, 4, 4, 34.3, 4, .4, th=.25, mat='slate', color=GREYROOF)
    for x in (-3.4, -.6): box('dark', (x, -4.05, 23), (1.1, .1, 2.8))
    for i in range(16):                                  # the stair from the mud to the first ledge
        box('rimcut', (-1.5+i*.15, -24.5+i*.28, -1), (3.4, .6, 1+i*.4), t=tone(.85, 1), skip=('bottom',))

# ---------- Madrel: a part of the great levee, 24 m long. Rough stone below, a walk of cut stone on top
def levee():
    A = [(-12, -6.5), (12, -6.5)]; B = [(-12, -3), (12, -3)]; C = [(-12, 3), (12, 3)]; D = [(-12, 6), (12, 6)]
    rows = [[V((x, y, -1)) for x, y in A], [V((x, y, 11)) for x, y in B], [V((x, y, 11)) for x, y in C], [V((x, y, -1)) for x, y in D]]
    for lo, hi, mat in ((0, 1, 'rim'), (1, 2, 'rimcut'), (2, 3, 'rim')):
        for k in range(6):
            u, w = k/6, (k+1)/6
            face(mat, [rows[lo][0].lerp(rows[lo][1], u), rows[lo][0].lerp(rows[lo][1], w), rows[hi][0].lerp(rows[hi][1], w), rows[hi][0].lerp(rows[hi][1], u)], tone(.75, 1))
    for s in (-1, 1): face('rim', [rows[i][(s+1)//2] for i in range(4)][::s], tone(.7, .85))
    for i in range(26): box('rim', (rnd.uniform(-11, 11), rnd.choice((-1, 1))*rnd.uniform(5.5, 8), -.6), (rnd.uniform(1.6, 3.4),)*2+(rnd.uniform(1.2, 2.8),), t=tone(.6, .85))

# ---------- Porzate: a raft slip, a long slope of logs with a raft half built. 14 x 34
def raft_slip():
    for s in (-1, 1):
        beam((s*5, -16, 9.6), (s*5, 16, .4), .9, .9)
        for k in range(6):
            y = -16+k*6.4; z = 9.6-k*6.4*.2875; box('wood', (s*5, y, -1), (.9, .9, z+1), t=tone(.7, .9))
    for k in range(13):
        y = -15+k*2.5; z = 9.9-(y+16)*.2875; beam((-6, y, z), (6, y, z), .5, .5)
    for i in range(7 if rnd.random() < .5 else 5):                # the logs of the raft on the slip
        x = -4.2+i*1.4; beam((x, -9, 8.6), (x+rnd.uniform(-.2, .2), 5, 4.6), 1.1, 1.1)
    for i in range(6): beam((-6.6, 12+i*.2, .5+i*.9), (6.6, 12+i*.2, .5+i*.9), .9, .9) if i < 2 else beam((7.4, -10+i*3, .6), (7.4, 2+i*3, .6), 1, 1)

# ---------- Bosmez: a round platform of stone in the mud, with a house or two. 22 wide, the floor at 10
def stone_ring():
    n = 16; at = lambda q, k, z: V((q*math.cos(2*PI*k/n), q*math.sin(2*PI*k/n), z))
    for k in range(n):
        face('rim', [at(12.6, k, -1), at(12.6, k+1, -1), at(11, k+1, 10), at(11, k, 10)], tone(.7, .95))
        face('rimcut', [at(11.4, k, 10), at(11.4, k+1, 10), at(11.4, k+1, 10.8), at(11.4, k, 10.8)], tone(.85, 1))
    face('rimcut', [at(11.2, k, 10.6) for k in range(n)], tone(.9, 1))
    walls(-2, 2, 8, 5.4, 4, 'brick', 10.6, .4); gables(-2, 2, 8, 5.4, 14.6, 2.6, 'brick', 'thatch', STRAW, .4, over=.5, th=.28, cell=1.8)
    walls(4, -4, 5, 4.4, 3.2, 'rimcut', 10.6, -.7); gables(4, -4, 5, 4.4, 13.8, 2, 'rimcut', 'thatch', STRAW, -.7, over=.4, th=.25, cell=1.8)

VARAGNE = ['king', 'earth', 'thatch', 'stone', 'cut', 'slate', 'door', 'plank', *BASIC]
NERESOL = ['plaster', 'lava', 'tile', 'stone', 'cut', 'door', 'plank', *BASIC]
DUCHY = ['stone', 'cut', 'slate', 'brick', 'thatch', 'door', *BASIC]
MERE = ['rim', 'rimcut', 'slate', 'brick', 'thatch', 'door', *BASIC]
CITY = {
    'levee': (levee, MERE), 'raft-slip': (raft_slip, MERE), 'stone-ring': (stone_ring, MERE),
    'university': (university, ['king', 'earth', 'thatch', 'stone', 'cut', 'slate', 'door', 'plank', *BASIC]), 'arena': (arena, ['lava', 'plaster', 'tile', 'stone', 'earth', 'door', *BASIC]), 'tide-rock': (tide_rock, MERE),
    'kings-hall': (kings_hall, VARAGNE), 'kings-hall-without-roof': (kings_hall_without_roof, VARAGNE), 'family-house': (family_house, VARAGNE), 'granary': (granary, VARAGNE),
    'scale-house': (scale_house, VARAGNE), 'guard-house': (guard_house, VARAGNE), 'gate-roof-thatch': (gate_roof_thatch, VARAGNE), 'gate-roof-slate': (gate_roof_slate, VARAGNE),
    'tall-house-neresol': (tall_house_neresol, NERESOL), 'smithy-neresol': (smithy_neresol, NERESOL), 'tomb': (tomb, NERESOL), 'gate-roof-tile': (gate_roof_tile, NERESOL),
    'smithy-stone': (smithy_stone, DUCHY), 'smithy-mere': (smithy_mere, MERE), 'store': (store, DUCHY), 'small-castle': (small_castle, DUCHY), 'small-castle-mere': (small_castle_mere, MERE), 'scale-mere': (scale_mere, MERE),
}

if __name__ == '__main__':
    for name in sys.argv[2:] or CITY:
        make, paints = CITY[name]
        img = start(','.join(paints), paints); rnd.seed(name); make()
        os.makedirs(sys.argv[1], exist_ok=True); save(os.path.abspath(os.path.join(sys.argv[1], name+'.glb')), img); shrink(os.path.join(sys.argv[1], name+'.glb'))
        print(name, sum(len(f[0])-2 for p in PARTS.values() for f in p), 'triangles')
    print('done')
