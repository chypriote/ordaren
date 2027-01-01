# The Ondavan of a land: six bodies with three faces each, a guard and a bandit. One .blend and one .glb for each land.
# Run: blender -b --factory-startup -P build.py -- <out folder> [land] [others], then paint.py with the same.
# With 'others' it makes the monks, a followed monk with the cyan cord belt, the prisoner, two rich people and the ruler of the land. In dry Tranelle it also makes
# the priest, whose robe is the same everywhere, and the tools (tools.py).
# The lands are tranelle-dry (also Valmor), tranelle-water, varagne, neresol, medrenne and mirova.
import bpy, bmesh, json, math, random, sys, os
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
LAND = argv[1] if len(argv) > 1 else 'tranelle-dry'
OTHERS = argv[2:] == ['others']
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

HEAD = open(os.path.join(HERE, 'shapes.py'), encoding='utf8').read()
FIGURE = open(os.path.join(HERE, 'figure.py'), encoding='utf8').read()

SKINS = [(176, 108, 60), (148, 86, 46), (192, 128, 80)]
FURS = dict(brown=(70, 36, 22), dark=(42, 26, 20), russet=(112, 50, 22), grey=(132, 124, 114), white=(174, 168, 158))

def reface(FV, f):
    cheek, jaw, chin, nose = f
    out = {}
    for k, (x, py, sx) in FV.items():
        x *= jaw if py > 290 else cheek
        if py > 320: py += chin * (py - 320) / 26
        if k in ('n1', 'n2', 'c4', 'c5', 'c6'): sx = 706 - (706 - sx) * nose
        out[k] = (x, py, sx)
    return out

#          legs torso head  width: hip waist shoulder   depth  stoop(deg)
BODIES = {
    'man':       (1.00, 1.00, 1.00, (1.00, 1.00, 1.00), 1.00, 0),
    'woman':     (.955, .950, .965, (1.08, .88, .86), .94, 0),
    'heavy':     (.965, 1.00, 1.02, (1.30, 1.48, 1.18), 1.42, 0),
    'old man':   (.955, .945, .995, (.93, .92, .91), .93, 15),
    'old woman': (.895, .895, .955, (.98, .86, .82), .92, 21),
    'child':     (.600, .640, 1.04, (.68, .70, .66), .74, 0),
}
#          face: cheek jaw chin nose     skin  fur      mane  wrap        tail
FACES = [((1.00, 1.00, 0, 1.00), 0, 'brown', 1.0, 'shoulder', False),
         ((1.16, 1.32, -9, .66), 1, 'dark', .72, 'back', True),
         ((.86, .74, 12, 1.5), 2, 'russet', 1.2, 'shoulder', False)]
SPECS = []
for bi, body_ in enumerate(BODIES):
    for fi, (face, skin, fur, mane, wrap, tail) in enumerate(FACES):
        if body_ in ('woman', 'old woman'): face, mane = (face[0] * .96, face[1] * .86, face[2] - 2, face[3] * .9), mane * 1.5
        if body_.startswith('old'): fur = ('grey', 'white', 'grey')[fi]
        if body_ == 'child': face, wrap = (face[0] * 1.13, face[1] * 1.02, face[2] - 10, face[3] * .5), 'back'
        if body_ == 'heavy' and fi == 1: mane *= 1.5
        SPECS.append(dict(name=f'{body_.title()} {fi + 1}', body=body_, face=face, skin=skin, fur=fur, mane=mane, wrap=wrap,
                          tail=tail, role='', seed=100 + bi * 10 + fi, col=bi, row=fi))
SPECS.append(dict(name='Guard', body='man', face=(1.04, 1.1, 0, 1.1), skin=1, fur='brown', mane=.85, wrap='none', tail=False, role='guard', seed=201, col=6, row=0))
SPECS.append(dict(name='Bandit', body='man', face=(.94, 1.05, 2, 1.15), skin=0, fur='dark', mane=1.25, wrap='back', tail=False, role='bandit', seed=202, col=6, row=1))

# ---------- eyes, noses and mouths. No person has the same three.
def eyes(wide, up, low, tilt, gap, brow, slant, arch, thick, pupil, iris):
    return dict(wide=wide, up=up, low=low, tilt=tilt, gap=gap, brow=brow, slant=slant, arch=arch, thick=thick, pupil=pupil, iris=iris)
EYES = [eyes(1.00, 1.0, 1.0, 0, 0, 0, 0, 0, 1.0, 5.5, (40, 20, 10)),
        eyes(1.22, 1.6, 1.25, 0, 1, 4, 0, 4, .6, 6.4, (58, 34, 12)),      # large and round, high thin arched brows
        eyes(1.12, .50, .55, 3.5, 0, -2, 4, 0, 1.5, 4.6, (28, 14, 8)),      # narrow and slanted, heavy brows
        eyes(.78, .85, .85, 0, -2.5, -3, -3, 0, 1.7, 4.4, (24, 12, 6)),     # small and close, low thick brows
        eyes(1.05, .80, 1.2, -3.5, 2.5, 2, -4.5, 1, .9, 5.4, (104, 66, 20)),  # drooping, wide apart, amber
        eyes(.95, 1.3, .7, 1.5, 1, 0, 1.5, 3, 1.15, 5.0, (62, 58, 30))]     # heavy lower lid flat, green brown
NOSES = [dict(long=0, out=1.0, wide=1.0, hump=0), dict(long=-8, out=.62, wide=1.45, hump=-3),  # short and broad
         dict(long=9, out=1.35, wide=.85, hump=0), dict(long=3, out=1.2, wide=1.0, hump=9),     # long; hooked
         dict(long=-5, out=1.15, wide=.65, hump=-6), dict(long=5, out=.72, wide=1.6, hump=2)]   # small and pointed; flat and wide
MOUTHS = [dict(wide=1.0, upper=1.0, lower=1.0, corner=0, drop=0), dict(wide=1.4, upper=.75, lower=.8, corner=2.5, drop=0),
          dict(wide=.86, upper=1.3, lower=1.35, corner=0, drop=1), dict(wide=1.15, upper=1.5, lower=1.4, corner=-1, drop=-2),
          dict(wide=1.2, upper=.45, lower=.6, corner=-4, drop=2), dict(wide=.88, upper=.8, lower=1.5, corner=3.5, drop=-1)]

def features(FV, E, N, M):
    out = {}
    for k, (x, py, sx) in FV.items():
        if k in ('ei', 'et', 'eo', 'eb'):
            py = 262 + (py - 262) * (E['up'] if py < 262 else E['low']) - E['tilt'] * (x - 24) / 14
            x = 24 + E['gap'] + (x - 24) * E['wide']
        if k in ('n1', 'n2', 'c4', 'c5', 'c6'):
            sx = 706 - (706 - sx) * N['out']
            if k in ('n2', 'c5', 'c6'): py += N['long']
        if k in ('c3', 'c4'): sx -= N['hump'] * (1 if k == 'c4' else .6)
        if k in ('n1', 'n2'): x *= N['wide']
        if k == 'm': x *= M['wide']; py += M['drop'] - M['corner']
        out[k] = (x, py, sx)
    return out

# ---------- what a guard and a bandit add, in the pixels of the picture
EXTRA = r'''
IRON = [mat('iron %d' % i, (v, v + 4, v + 10), .38) for i, v in enumerate((86, 100, 116))]
for m_ in IRON: m_.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .75
WOOD = shades('spear wood', (104, 70, 44), .12, .8)
def spear(top):
    tube([(P(517, 752, 1172), 7, 7), (P(517, 752, 700), 7.5, 7.5), (P(517, 752, top), 6.5, 6.5)], 7, WOOD, 'Spear', None)
    V = [P(517, 752, top - 95), P(503, 752, top - 28), P(517, 744, top - 30), P(531, 752, top - 28), P(517, 760, top - 30), P(517, 752, top + 6)]
    obj('Spear tip', V, [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (5, 2, 1), (5, 3, 2), (5, 4, 3), (5, 1, 4)], IRON)
def sleeve_(name, side, sh, up, mats, w=46):
    rows = frames([(P(sh[0] - side * 18, 800, 388), 26, 38), (P(sh[0] + side * 5, 802, 428), w, 48), (P(up[0] + side * 4, 806, 520), w - 3, 47)])
    V, F = rings_mesh(rows, 10, cap=False)
    obj(name, V, F, mats)
def band(name, py, h, out, mats):
    ang = [i / 28 * 2 * math.pi for i in range(29)]
    strip(name, mats, [surf(a, py - h, out) for a in ang], [surf(a, py + h, out) for a in ang])
def arm_guard(name, side, el, wr, mats):
    a, b = P(*el), P(*wr)
    V, F = rings_mesh(frames([(a.lerp(b, t), r, r * 1.05) for t, r in ((.12, 31), (.5, 31), (.9, 22))]), 8, cap=False)
    obj(name, V, F, mats)
'''
GUARD = r'''
COAT = shades('guard coat', (122, 36, 18), .08, .92)
if LAND != 'tranelle-dry':
    square = 'hide' if LAND == 'medrenne' else 'robe'
    COAT = shades(f'g {square} guard', tuple(c * .85 for c in SPEC['colors'][square]), .08, .92)
sheet('Coat', lambda a: 384, lambda a: 815 + 14 * math.sin(a * 3), 24, 8, 15, 1.2, 10, COAT)
for py in (432, 478, 526, 678, 730, 778): band('Coat stitches', py, 3.2, 18 + (py - 384) / 43, [COAT[0]])
ribbon('Coat edge', [(.16, 392), (.1, 480), (.06, 560), (.04, 610)], [.1] * 4, 22, [COAT[3]])
band('Belt', 622, 15, 24, CORD[0:3])
for side, sh, up, el, wr, palm in ARMS:
    sleeve_('Coat sleeve', side, sh, up, COAT)
spear(-70)
# the shield of wood, with the arms of the lord painted on it
c = P(190, 722, 690)
ring = lambda r, out: [c + Vector((r * .82 * S * math.cos(t), -out * S, r * 1.12 * S * math.sin(t))) for t in (i / 14 * 2 * math.pi for i in range(14))]
a, b, d = ring(112, 0), ring(96, 13), ring(52, 19)
for r0, r1, mm in ((a, b, [WOOD[0]]), (b, d, WOOD[1:4])):
    strip('Shield', mm, r0 + r0[:1], r1 + r1[:1])
fan('Shield arms', [mat('arms field', (196, 160, 104), .8)], c + Vector((0, -23 * S, 0)), d)
for r in (1, -1):
    obj('Shield arms', [c + Vector((x * S, -(25 + 0) * S, z * S)) for x, z in ((-34 * r, 44), (-18 * r, 52), (34 * r, -44), (18 * r, -52))], [(0, 1, 2, 3)], [mat('arms mark', (92, 24, 14), .8)])
obj('Shield back', a, [tuple(range(13, -1, -1))], [WOOD[1]])
'''
BANDIT = r'''
VEST = shades('rush vest', (170, 132, 72), .16, .9)
LEATHER = shades('hide', (84, 58, 40), .18, .85)
sheet('Vest', lambda a: 444 - 30 * abs(math.sin(a)) ** .5 * (abs(math.sin(a)) < .8) + 34 * (abs(math.sin(a)) >= .8), lambda a: 600 + 16 * math.sin(a * 7), 24, 5, 10, 4, 0, VEST)
for py in (500, 548, 586): band('Vest cord', py, 3.5, 16, CORD[0:2])
for a0 in (.75, -.75, 2.4, -2.4):
    ribbon('Vest strap', [(a0, 378), (a0 * 1.02, 415), (a0 * 1.05, 470)], [.2] * 3, 13, VEST[1:3])
# pieces that the bandit took from others: one metal shoulder, one arm of hide, a plate on the belt
blob('Metal shoulder', P(478, 782, 408), 50, IRON, (1.15, 1.3, .7))
blob('Metal shoulder', P(492, 782, 446), 38, IRON, (1.15, 1.3, .55))
arm_guard('Arm guard', -1, ARMS[0][3], ARMS[0][4], LEATHER)
ribbon('Hip plate', [(-.95, 606), (-.5, 600), (-.1, 612)], [.08] * 3, 28, IRON)
for i in range(3):
    ribbon('Hip hide', [(.35 + i * .42, 625), (.4 + i * .43, 700), (.45 + i * .43, 770 - i * 14)], [.34, .3, .1], 20, LEATHER)
spear(120)
'''
TAIL = r'''
tp = [(P(357, sx, py), r, r) for sx, py, r in ((858, 655, 20), (905, 688, 24), (932, 735, 21), (944, 782, 8))]
tube(tp, 7, FUR, 'Tail', None)
for i in range(1, 4):
    a, b = tp[i - 1][0], tp[i][0]
    for k in range(34):
        p = a.lerp(b, random.random()); n = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, .5))).normalized()
        lock(p + n * 15 * S, n, random.uniform(24, 38), 11)
'''

BRAID = r'''
side = -1 if SPEC['body'] == 'woman' else 1
path = [P(357 + side * dx, sx, py) for dx, sx, py in ((48, 790, 300), (62, 740, 360), (60, 704, 420), (54, 690, 480), (50, 690, 525))]
for i in range(len(path) - 1):
    for k in range(3):
        p = path[i].lerp(path[i + 1], (k + .5) / 3)
        blob('Braid', p + Vector(((k % 2 - .5) * 7 * S, 0, 0)), 15 - i * 1.6, FUR[1:4], (1, .85, 1.25))
blob('Braid tie', path[-1], 10, CORD[1:3])
for k in range(8):
    lock(path[-1] + Vector((random.uniform(-6, 6) * S, 0, -4 * S)), Vector((0, -1, 0)), random.uniform(26, 38), 9)
'''
LOCKS = r'''
for side in (-1, 1):
    for k in range(46):
        py = random.uniform(285, 420)
        dx = 52 + (py - 285) * .12 + random.uniform(-6, 8)
        lock(P(357 + side * dx, random.uniform(742, 790) - max(0, py - 360) * .7, py), Vector((side * .5, -.85, 0)).normalized(), random.uniform(34, 52), 14)
'''

def smooth(t): t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)
def interp(x, xs, ys):
    import numpy as np
    return float(np.interp(x, xs, ys))
def warp(p, spec):
    L, T, H, (hip, waist, sh), dep, stoop = BODIES[spec['body']]
    x, y, z = p
    head = smooth((z - 1.40) / .12)
    wx = interp(z, [0, .55, .85, 1.08, 1.36], [(hip + L) / 2 * 1.0, hip, hip, waist, sh])
    wy = interp(z, [0, .55, .85, 1.08, 1.36], [(1 + dep) / 2, (1 + dep) / 2, dep if dep < 1 else 1 + (dep - 1) * .7, dep, 1 + (dep - 1) * .35 if dep > 1 else dep])
    by = y * wy
    if dep > 1 and y < 0: by = y * (1 + (wy - 1) * 1.25)
    hx, hy = x * H, -.035 + (y + .035) * H
    nx, ny = x * wx * (1 - head) + hx * head, by * (1 - head) + hy * head
    neck = .85 * L + .60 * T
    if z < .85: nz = z * L
    elif z < 1.45: nz = .85 * L + (z - .85) * T
    else: nz = neck + (z - 1.45) * H
    if stoop:
        pivot = .98 * L
        a = math.radians(stoop) * smooth((nz - pivot) / .34)
        if a > 0:
            # the back bends; the head stays almost level
            a -= math.radians(stoop) * .6 * head
            dz = nz - pivot
            ny, nz = ny * math.cos(a) - dz * math.sin(a), pivot + ny * math.sin(a) + dz * math.cos(a)
    return Vector((nx, ny, nz))

ALL = json.load(open(os.path.join(HERE, 'picture', 'lands.json')))
if OTHERS:
    CROWD = SPECS
    def person(name, like, kind, col, **more):
        s = dict(next(x for x in CROWD if x['name'] == like))
        s.update(name=name, kind=kind, col=col, row=0, wrap='none', tail=False, role='', seed=300 + col, **more)
        return s
    SPECS = [person('Monk woman', 'Woman 2', 'monk', 0), person('Monk man', 'Man 3', 'monk', 1), person('Prisoner', 'Man 2', 'prisoner', 2)]
    # rich people and the ruler wear a dye of another land
    dye = {'tranelle-dry': 'purple', 'tranelle-water': 'brown', 'varagne': 'orange', 'neresol': 'green', 'medrenne': 'red', 'mirova': 'silver-green'}[LAND]
    SPECS += [person('Rich woman', 'Woman 3', 'rich', 3, cloth=f'{dye}-medium'), person('Rich man', 'Man 1', 'rich', 4, cloth=f'{dye}-medium'),
              person('Ruler', 'Heavy 2', 'ruler', 5, cloth=f'{dye}-intricate')]
    SPECS.append(person('Followed monk', 'Old Woman 2', 'monk', 7, followed=True))
    if LAND == 'tranelle-dry': SPECS.append(person('Priest', 'Old Man 1', 'priest', 6))
if LAND != 'tranelle-dry' or OTHERS:
    FURS['white'] = (152, 146, 136)       # the wiki gives grey fur, not white
    # dry Tranelle has no sheet: its rust is the color of the accepted model
    COLORS = dict(ALL.get(LAND, {'robe': [146, 34, 14]}), **ALL['plain'])
    for spec in SPECS: spec.update(colors=COLORS, land=LAND)

for i, spec in enumerate(SPECS):
    spec['eyes'] = dict(EYES[i % 6]); spec['nose'] = dict(NOSES[(i + i // 6 * 2 + 1) % 6]); spec['mouth'] = MOUTHS[(i * 5 + i // 6 + 3) % 6]
    if spec['body'] == 'child':
        spec['eyes'].update(wide=spec['eyes']['wide'] * 1.1, up=spec['eyes']['up'] * 1.15, thick=.65, pupil=spec['eyes']['pupil'] * 1.1)
        spec['nose'].update(out=spec['nose']['out'] * .65, long=spec['nose']['long'] - 5, hump=-3)

figures = []
for spec in SPECS:
    before = set(sc.objects)
    bpy.ops.object.select_all(action='DESELECT')
    ns = dict(SPEC=spec, SKINS=SKINS, FURS=FURS, reface=reface, features=features, __name__='fig')
    exec(HEAD, ns)
    # the iron must exist before the hat of a guard
    head_part, rest = FIGURE.split('# ---------- skin', 1)
    exec(head_part, ns)
    extra_head = EXTRA
    exec(extra_head, ns)
    exec('# ---------- skin' + rest, ns)
    if spec['role'] == 'guard': exec(GUARD, ns)
    if spec['role'] == 'bandit': exec(BANDIT, ns)
    if spec['tail']: exec(TAIL, ns)
    if spec['body'] in ('woman', 'old woman') and spec['row'] != 1: exec(BRAID if spec['row'] == 0 else LOCKS, ns)
    new = [o for o in sc.objects if o not in before and o.type == 'MESH']
    bpy.context.view_layer.update()
    for o in new:
        M = o.matrix_world.copy()
        for v in o.data.vertices: v.co = warp(M @ v.co, spec)
        o.matrix_world = Matrix.Identity(4)
    # one object for each kind of part, so that a person can edit the file
    kinds = {}
    for o in new: kinds.setdefault(o.name.split('.')[0], []).append(o)
    fig = bpy.data.objects.new(spec['name'], None); sc.collection.objects.link(fig)
    tris = 0
    for kind, group in kinds.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in group: o.select_set(True)
        bpy.context.view_layer.objects.active = group[0]
        if len(group) > 1: bpy.ops.object.join()
        o = group[0]; o.name = f"{spec['name']} {kind}"; o.data.name = o.name
        o.parent = fig
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    fig.location = (spec['col'] * 1.05 - 3.15, spec['row'] * 1.3, 0)
    figures.append((fig, spec))
    bpy.context.view_layer.update()
    top = max((o.matrix_world @ v.co).z for o in fig.children for v in o.data.vertices)
    print('FIGURE', spec['name'], 'TRIANGLES', tris, 'TOP', round(top, 2), flush=True)

# the tools of all lands stand in the file of dry Tranelle
if OTHERS and LAND == 'tranelle-dry':
    for i, tool in enumerate(('spade', 'basket', 'net', 'hammer', 'roll', 'frame')):
        before = set(sc.objects)
        ns = dict(SPEC=dict(seed=400 + i, tool=tool, colors=COLORS), __name__='tool')
        exec(HEAD, ns)
        exec(open(os.path.join(HERE, 'tools.py'), encoding='utf8').read(), ns)
        parts = []
        kinds = {}
        for o in sc.objects:
            if o not in before and o.type == 'MESH': kinds.setdefault(o.name.split('.')[0], []).append(o)
        for kind, group in kinds.items():
            bpy.ops.object.select_all(action='DESELECT')
            for o in group: o.select_set(True)
            bpy.context.view_layer.objects.active = group[0]
            if len(group) > 1: bpy.ops.object.join()
            o = group[0]; o.name = f'{tool.title()} {kind}'; o.data.name = o.name; parts.append(o)
        fig = bpy.data.objects.new(tool.title(), None); sc.collection.objects.link(fig)    # after the parts have left the name free
        for o in parts: o.parent = fig
        fig.location = (i * .8, 2.6, 0)
sc.render.filepath = ''
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/flat-{LAND}{"-others" if OTHERS else ""}.blend', compress=True)
