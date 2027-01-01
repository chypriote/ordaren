# The tools and loads that any person can carry. build.py runs this file after the monks, the prisoner and the priest.
# Each tool stands alone, in metres, with its foot at the origin.
def rod(name, pts, r, mats, n=8):
    p = [Vector(x) for x in pts]
    rows = [(c, w, d, f[3]) for (c, w, d, f) in zip(p, [r] * len(p), [r] * len(p), frames([(x, 1, 1) for x in p]))]
    V, F = rings_mesh(rows, n)
    return obj(name, V, F, mats)
def turn(name, profile, mats, n=16, x=0.0):
    # a round thing: (height, radius) from the foot up
    V, F = rings_mesh([(Vector((x, 0, z)), r, r, XY) for z, r in profile], n, cap=False, twist=.5)
    return obj(name, V, F, mats)
def box(name, c, size, mats):
    c = Vector(c); a, b, h = (s / 2 for s in size)
    V = [c + Vector((i * a, j * b, k * h)) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return obj(name, V, F, mats)
def lump(name, c, size, mats):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    V = [Vector(c) + Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) * random.uniform(.92, 1.08) for v in bm.verts]
    F = [[v.index for v in f.verts] for f in bm.faces]; bm.free()
    return obj(name, V, F, mats)
def ring(name, z, r, t, mats, x=0.0):
    rod(name, [(x + math.cos(a) * r, math.sin(a) * r, z) for a in (i / 20 * 2 * math.pi for i in range(21))], t, mats, 5)

col = SPEC['colors']
WOOD = shades('g wood', col['wood'], .1, .8); IRON = shades('g iron', col['iron'], .1, .45); LINEN = shades('g undyed', col['undyed'], .06, .9)
STRAW = shades('straw', (188, 132, 72), .2, .75); CORD = shades('cord', (150, 98, 54), .18, .8); GRAIN = shades('grain', (204, 160, 84), .2, .8)

if SPEC['tool'] == 'spade':                              # of a farmer
    rod('Shaft', [(0, 0, .24), (0, 0, .7), (0, 0, 1.16)], .018, WOOD)
    rod('Grip', [(-.07, 0, 1.17), (.07, 0, 1.17)], .017, WOOD)
    rows = [(Vector((0, 0, z)), w, .007, XY) for z, w in ((0, .045), (.05, .085), (.22, .08), (.27, .024))]
    V, F = rings_mesh(rows, 8, 4.0); obj('Blade', V, F, IRON)
if SPEC['tool'] == 'basket':                             # of grain
    turn('Basket', [(0, .001), (.01, .15), (.12, .2), (.26, .23), (.3, .225)], STRAW)
    turn('Grain', [(.255, .22), (.29, .15), (.33, .001)], GRAIN)
    for z, r in ((.02, .16), (.13, .205), (.3, .232)): ring('Rim', z, r, .011, CORD)
    for _ in range(140):
        a, d = random.uniform(0, 6.283), random.random() ** .5 * .2
        lump('Grain', (math.cos(a) * d, math.sin(a) * d, .335 - d * .35), (.012, .008, .007), GRAIN)
if SPEC['tool'] == 'net':                                # of a fisher, gathered in one hand
    n = 14
    def at(a, t): r = .02 + .24 * t ** .8 * (1 + .18 * math.sin(a * 3 + t * 5)); return (math.cos(a) * r, math.sin(a) * r * .7, .85 - .83 * t)
    for s_ in (1, -1):
        for i in range(n): rod('Net', [at(i / n * 6.283 + s_ * t * 1.9, t) for t in (j / 9 for j in range(10))], .0035, CORD, 4)
    rod('Net edge', [at(i / 40 * 6.283, 1) for i in range(41)], .008, CORD, 5)
    for i in range(12): lump('Float', at(i / 12 * 6.283, 1), (.02, .02, .028), WOOD)
    rod('Net rope', [(0, 0, .85), (.02, 0, .93), (.06, 0, .9)], .012, CORD, 6)
if SPEC['tool'] == 'hammer':                             # of a smith
    rod('Handle', [(0, 0, 0), (0, 0, .2), (0, 0, .4)], .017, WOOD)
    box('Head', (.012, 0, .42), (.17, .065, .075), IRON)
    for z in (.02, .05, .08): ring('Wrap', z, .018, .006, CORD)
if SPEC['tool'] == 'roll':                               # of linen, of a weaver
    rod('Roll', [(-.34, 0, .11), (0, 0, .105), (.34, 0, .11)], .11, LINEN, 14)
    for x in (-.341, .341):
        for r in (.03, .062, .092): rod('Roll end', [(x, math.cos(a) * r, .11 + math.sin(a) * r) for a in (i / 18 * 6.283 for i in range(19))], .004, CORD, 4)
    for x in (-.2, .2): rod('Tie', [(x, math.cos(a) * .114, .11 + math.sin(a) * .114) for a in (i / 18 * 6.283 for i in range(19))], .009, CORD, 5)
if SPEC['tool'] == 'frame':                              # the back frame of a trader or a porter
    for x in (-.19, .19): rod('Upright', [(x, 0, 0), (x * .95, 0, .5), (x * .9, 0, .95)], .019, WOOD)
    for z in (.06, .42, .8): rod('Bar', [(-.21, 0, z), (.21, 0, z)], .015, WOOD)
    rod('Shelf', [(-.18, 0, .08), (-.18, .24, .1)], .015, WOOD); rod('Shelf', [(.18, 0, .08), (.18, .24, .1)], .015, WOOD); rod('Shelf', [(-.2, .22, .1), (.2, .22, .1)], .013, WOOD)
    lump('Bundle', (0, .14, .27), (.21, .13, .17), LINEN); lump('Bundle', (.01, .12, .58), (.18, .11, .15), LINEN)
    lump('Bundle', (-.01, .1, .84), (.14, .09, .11), STRAW)
    for z, w, d in ((.27, .22, .145), (.58, .19, .125)):
        rod('Lash', [(-w, 0, z), (-w * .8, d + .02, z), (0, d + .045, z), (w * .8, d + .02, z), (w, 0, z)], .007, CORD, 5)
    for x in (-.12, .12): rod('Strap', [(x, -.01, .8), (x * 1.15, -.15, .62), (x * 1.1, -.13, .3), (x, -.01, .12)], .012, CORD, 5)
