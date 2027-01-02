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

VARAGNE = ['king', 'earth', 'thatch', 'stone', 'cut', 'slate', 'door', 'plank', *BASIC]
NERESOL = ['plaster', 'lava', 'tile', 'stone', 'cut', 'door', 'plank', *BASIC]
DUCHY = ['stone', 'cut', 'slate', 'brick', 'thatch', 'door', *BASIC]
MERE = ['rim', 'rimcut', 'slate', 'brick', 'thatch', 'door', *BASIC]
CITY = {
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
