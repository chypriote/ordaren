# One Ondavan in the clothes of dry Tranelle, as the accepted model in ../peoples-picture/. SPEC says what differs from person to person.
S = 1.72 / 975
def X(fx): return (fx - 362) * S
def Y(sx): return (sx - 795) * S
import numpy as np
SKIN_C = shades('ondavan skin %d' % SPEC['skin'], SKINS[SPEC['skin']], .1, .6)
ROBE = shades('rust linen', (146, 34, 14), .09)
NIGHT = shades('night wrap', (108, 28, 12), .16, .9)
FUR = shades('fur %s' % SPEC['fur'], FURS[SPEC['fur']], .28, .7)
STRAW = shades('straw', (188, 132, 72), .2, .75)
CORD = shades('cord', (150, 98, 54), .18, .8)

PARTS = []
def body(rows, n=14, power=2.0):
    V, F = rings_mesh([(P((l + r) / 2, (f + b) / 2, py), (r - l) / 2 * S, (b - f) / 2 * S, XY) for py, l, r, f, b in rows], n, power)
    PARTS.append(obj('part', V, F, SKIN_C))
def tube(pts, n=8, mats=None, name='part', into=PARTS):
    V, F = rings_mesh(frames(pts), n)
    o = obj(name, V, F, mats or SKIN_C)
    if into is not None: into.append(o)
    return o

# ---------- skin
body([(218, 312, 398, 724, 830), (250, 304, 402, 718, 845), (290, 307, 398, 716, 840), (320, 316, 389, 714, 800), (338, 334, 371, 714, 780)], 12)
body([(315, 327, 379, 728, 806), (362, 326, 381, 732, 812), (385, 310, 400, 734, 822), (398, 290, 422, 735, 830)], 10)
body([(390, 285, 435, 735, 835), (450, 275, 445, 710, 850), (620, 290, 430, 720, 835), (700, 285, 438, 720, 840)], 12)
for hip, knee, ankle in ((328, 305, 294), (398, 428, 440)):
    tube([(P(hip, 790, 680), 38, 40), (P(knee, 786, 900), 27, 29), (P((knee + ankle) / 2, 805, 985), 27, 30), (P(ankle, 806, 1080), 18, 19), (P(ankle, 808, 1135), 19, 22)])
ARMS = ((-1, (262, 800, 405), (238, 804, 480), (220, 812, 590), (197, 766, 712), (201, 752, 775)),
        (1, (462, 800, 405), (488, 804, 480), (506, 812, 590), (521, 766, 712), (510, 752, 775)))
for side, sh, up, el, wr, palm in ARMS:
    tube([(P(*sh), 27, 32), (P(*up), 27, 29), (P(*el), 21, 23), (P((el[0] + wr[0]) / 2, 792, 645), 24, 24), (P(*wr), 14, 17), (P(*palm), 15, 27)])
    px, psx, ppy = palm
    for sx, ln in ((733, 50), (747, 62), (761, 60), (774, 48)):
        tube([(P(px, sx, ppy - 8), 8.5, 8.5), (P(px - side * 3, sx - 3, ppy + ln * .5), 7.5, 7.5), (P(px - side * 9, sx - 4, ppy + ln), 5, 5)], 6)
    tube([(P(wr[0] - side * 5, 750, 728), 10, 10), (P(wr[0] - side * 13, 730, 760), 8, 8), (P(wr[0] - side * 14, 722, 794), 5, 5)], 6)
for side, heel, toe in ((-1, 297, 232), (1, 440, 452)):
    a, b = P(heel, 838, 1146), P(toe, 716, 1156)
    fwd = (b - a).normalized(); across = Vector((-fwd.y, fwd.x, 0)).normalized()
    rows = []
    for t, w, h, lift in ((0, 22, 20, 30), (.45, 26, 22, 28), (.8, 32, 13, 22), (1.02, 27, 8, 19)):
        c = a.lerp(b, t); c.z = lift * S
        rows.append((c, w * S, h * S, (across, Vector((0, 0, 1)))))
    V, F = rings_mesh(rows, 8)
    PARTS.append(obj('part', V, F, SKIN_C))

for o_ in PARTS: o_.select_set(True)
bpy.context.view_layer.objects.active = PARTS[0]
bpy.ops.object.join()
skin = bpy.context.view_layer.objects.active; skin.name = 'Body'; skin.data.name = 'Body'
skin.data.remesh_voxel_size = .0036
bpy.ops.object.voxel_remesh()
m = skin.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 3
bpy.ops.object.modifier_apply(modifier='s')
m = skin.modifiers.new('d', 'DECIMATE'); m.ratio = 3600 / (len(skin.data.polygons) * 2)
bpy.ops.object.modifier_apply(modifier='d')
skin.data.materials.clear()
for mm in SKIN_C: skin.data.materials.append(mm)
for p in skin.data.polygons:
    p.use_smooth = False
    p.material_index = max(0, min(4, int(round(2 + noise.noise(p.center * 24) * 2.4 + random.choice((0, 0, -1, 1))))))
tree = BVHTree.FromObject(skin, bpy.context.evaluated_depsgraph_get())
def near(p, lift):
    loc, n, _, _ = tree.find_nearest(p)
    return loc + n * lift * S
def fan(name, mats, c, pts):
    return obj(name, [c] + pts, [(0, 1 + i, 1 + (i + 1) % len(pts)) for i in range(len(pts))], mats)
def strip(name, mats, a, b):
    n = len(a); F = []
    for i in range(n - 1): F += [(i, i + 1, n + i + 1), (i, n + i + 1, n + i)]
    return obj(name, a + b, F, mats)

# ---------- face
FV = dict(c0=(0, 222, 712), c1=(0, 240, 701), c2=(0, 253, 699), c3=(0, 262, 705), c4=(0, 279, 693), c5=(0, 290, 684), c6=(0, 297, 701),
          c7=(0, 303, 699), c8=(0, 310, 698), c9=(0, 318, 700), c10=(0, 325, 705), c11=(0, 334, 699), c12=(0, 346, 712),
          b1=(10, 250, 697), b2=(27, 246, 697), b3=(44, 252, 714), f1=(22, 222, 722), f2=(26, 236, 705), f3=(45, 234, 728), t1=(50, 250, 738),
          ei=(10, 262, 709), et=(22, 255, 704), eo=(40, 261, 715), eb=(24, 268, 707), n1=(7, 277, 701), n2=(13, 292, 700),
          k1=(14, 274, 706), k2=(37, 274, 706), k3=(49, 266, 736), h=(29, 298, 711), j1=(44, 308, 738), m=(18, 310, 706), j2=(34, 332, 718), j3=(21, 343, 708))
FT = ['c0 c1 f2 3', 'c0 f2 f1 3', 'f1 f2 f3 2', 'f2 b2 b3 3', 'f2 b3 f3 2', 'c1 b1 b2 3', 'c1 b2 f2 4', 'c1 c2 b1 4', 'f3 b3 t1 1',
      'c2 c3 b1 3', 'c3 ei b1 1', 'b1 ei et 1', 'b1 et b2 2', 'b2 et eo 1', 'b2 eo b3 2', 'b3 eo t1 1', 'eo k3 t1 1',
      'c3 c4 n1 4', 'c3 n1 ei 2', 'c4 c5 n2 3', 'c4 n2 n1 3', 'c5 c6 n2 1', 'ei n1 k1 2', 'n1 n2 k1 2', 'ei k1 eb 2', 'eb k1 k2 3', 'eb k2 eo 3', 'eo k2 k3 2',
      'k1 h k2 3', 'n2 h k1 3', 'n2 m h 2', 'k2 h j1 1', 'k2 j1 k3 1', 'c6 c7 n2 2', 'n2 c7 m 3', 'c7 c8 m 2', 'c8 c9 m 2', 'c9 c10 m 2',
      'h m j2 2', 'h j2 j1 1', 'm c10 c11 3', 'm c11 j2 2', 'j2 c11 j3 2', 'c11 c12 j3 1']
FV = reface(FV, SPEC['face'])
E, N, M = SPEC['eyes'], SPEC['nose'], SPEC['mouth']
FV = features(FV, E, N, M)
mask('Face', 352, FV, FT, SKIN_C)
def V_(side, dx, py, sx): return P(352 + side * dx, sx, py)
def Ey(side, dx, py, sx):
    y = 262 + (py - 262) * (E['up'] if py < 262 else E['low']) - E['tilt'] * (dx - 24) / 14
    return V_(side, 24 + E['gap'] + (dx - 24) * E['wide'], y, sx)
for side in (-1, 1):
    top_ = [Ey(side, *v) for v in ((12, 262, 705), (18, 258, 702), (27, 257, 702), (37, 261, 711))]
    bot = [Ey(side, *v) for v in ((12, 262, 705), (19, 266, 703), (28, 266, 704), (37, 261, 711))]
    fan('Eye', [mat('eye white', (160, 128, 100), .35)], Ey(side, 24, 262, 700), top_ + bot[::-1][1:-1])
    c = Ey(side, 24, 261.5, 698)
    fan('Iris', [mat('iris %s' % str(E['iris']), E['iris'], .15)], c + Vector((0, -S, 0)), [c + Vector((E['pupil'] * S * math.cos(t), 0, E['pupil'] * min(1, (E['up'] + E['low']) / 2) * .84 * S * math.sin(t))) for t in (i / 8 * 2 * math.pi for i in range(8))])
    up = [v + Vector((0, -2 * S, 0)) for v in top_]
    strip('Lid', [mat('lash', (46, 22, 12), .7)], [v + Vector((0, 0, 2.2 * S)) for v in up], up)
    brow = tuple((dx + E['gap'], py - E['brow'] - E['slant'] * (dx - 26) / 18 - (E['arch'] if 15 < dx < 40 else 0), sx) for dx, py, sx in ((8, 252, 694), (22, 246, 693), (34, 246, 700), (45, 252, 714)))
    strip('Brow', [FUR[1]], [V_(side, x, y - 3 * E['thick'], z) for x, y, z in brow], [V_(side, x, y + 2 * E['thick'], z) for x, y, z in brow])
    obj('Nostril', [V_(side, dx * N['wide'], py + N['long'], 706 - (706 - sx) * N['out']) for dx, py, sx in ((3, 294, 690), (10, 293, 699), (3, 297, 698))], [(0, 1, 2)], [mat('nostril', (86, 40, 20), .8)])
def lips(m_, rows_):
    def at(x, y, z):
        y = 310 + (y - 310) * (M['upper'] if y < 310 else M['lower']) - M['corner'] * (abs(x) / 18) ** 2 + M['drop']
        return P(352 + x * M['wide'], z - (1.5 if M['upper'] + M['lower'] > 2.4 else 0), y)
    strip('Lip', [m_], *[[at(x, y, z) for x, y, z in r] for r in rows_])
mid = [(-18, 310, 706), (-8, 310, 696), (0, 311, 696), (8, 310, 696), (18, 310, 706)]
lips(mat('lip', (138, 74, 46), .55), ([(-18, 310, 706), (-8, 304, 696), (0, 305, 697), (8, 304, 696), (18, 310, 706)], mid))
lips(mat('lip low', (156, 88, 54), .55), (mid, [(-18, 310, 706), (-9, 317, 697), (0, 318, 696), (9, 317, 697), (18, 310, 706)]))
lips(mat('mouth', (70, 32, 18), .8), ([(x, y - .8, z - 1.5) for x, y, z in mid], [(x, y + .9, z - 1.5) for x, y, z in mid]))

# ---------- fur: flat pointed locks that hang
def lock(root, normal, length, width, mats=FUR, lift=5):
    down = Vector((0, 0, -1)); d = down - normal * down.dot(normal)
    d = d.normalized() if d.length > .2 else Vector((0, 1, 0))
    side_ = d.cross(normal).normalized() * width * S * .5
    d = Matrix.Rotation(random.uniform(-.35, .35), 3, normal) @ d
    ridge = root + normal * lift * S + d * length * S * .35
    tip = root + d * length * S + normal * random.uniform(1, 5) * S
    top = root - d * length * S * .2
    o = obj('Fur', [top, root + side_, tip, root - side_, ridge], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], mats)
    tone = random.randrange(5)
    for p in o.data.polygons: p.material_index = max(0, min(4, tone + random.choice((-1, 0, 0, 1))))

def loft(name, rows, mats, n=12):
    V, F = rings_mesh(rows, n)
    return obj(name, V, F, mats)
def furred(o, count, length, width, keep=lambda p: True):
    me = o.data; me.calc_loop_triangles()
    tris = me.loop_triangles
    weights = [t.area for t in tris]
    done = tries = 0
    while done < count and tries < count * 20:
        tries += 1
        t = random.choices(tris, weights)[0]
        a, b, c = (me.vertices[i].co for i in t.vertices)
        u, v = random.random(), random.random()
        if u + v > 1: u, v = 1 - u, 1 - v
        p = a + (b - a) * u + (c - a) * v
        if not keep(p): continue
        lock(p.copy(), t.normal.copy(), random.uniform(.8, 1.2) * length, random.uniform(.85, 1.15) * width)
        done += 1
px_ = lambda p: 362 + p.x / S
py_ = lambda p: 1175 - p.z / S
sx_ = lambda p: 795 + p.y / S

# the mane: to the shoulders, behind the face
rows_ = [(P((l + r) / 2, (f + b) / 2, py), (r - l) / 2 * S, (b - f) / 2 * S, XY) for py, l, r, f, b in
         ((py if py < 300 else 300 + (py - 300) * SPEC['mane'], l, r, f, b) for py, l, r, f, b in ((232, 314, 394, 742, 826), (252, 298, 409, 740, 834), (295, 288, 420, 752, 862), (335, 290, 418, 765, 860), (358, 308, 402, 778, 848)))]
mane = loft('Mane', rows_, FUR, 14)
furred(mane, 330, 32 * SPEC['mane'], 15, lambda p: py_(p) > max(262, 262 + (sx_(p) - 800) * .25) and (sx_(p) > 750 or abs(px_(p) - 352) > 50))
for side in (-1, 1):                                    # sideburns and the locks beside the face
    for k in range(34):
        py = random.uniform(250, 330)
        lock(P(352 + side * (random.uniform(46, 56) - (py - 250) * .08), random.uniform(738, 768), py), Vector((side, -.4, 0)).normalized(), random.uniform(20, 32), 13)
    # a small human ear in the fur
    c = P(352 + side * 58, 762, 278)
    ring = lambda r, out: [c + Vector((side * out * S, r * .7 * S * math.cos(t), r * S * math.sin(t))) for t in (i / 9 * 2 * math.pi for i in range(9))]
    a, b = ring(19, 2), ring(11, 7)
    strip('Ear', SKIN_C, a + a[:1], b + b[:1])
    fan('Ear', [mat('ear inside', (112, 56, 30), .8)], c + Vector((side * 3 * S, 0, 0)), b)

# ---------- the robe
TAB = [(362, 318, 392, 736, 822), (385, 278, 445, 722, 848), (405, 250, 474, 712, 864), (450, 252, 470, 694, 872), (530, 265, 456, 696, 866),
       (610, 272, 448, 700, 852), (645, 266, 454, 698, 852), (730, 250, 470, 694, 864), (870, 232, 488, 686, 880), (1060, 218, 506, 676, 896)]
def surf(a, py, out=0):
    k = [r[0] for r in TAB]
    l, r, f, b = (float(np.interp(py, k, [t[i] for t in TAB])) for i in range(1, 5))
    s, c = math.sin(a), math.cos(a)
    s = math.copysign(abs(s) ** .8, s); c = math.copysign(abs(c) ** .8, c)
    return Vector((X((l + r) / 2) + s * ((r - l) / 2 + out) * S, Y((f + b) / 2) - c * ((b - f) / 2 + out) * S, Z(py)))
def sheet(name, top, bottom, na, nv, out, jit, flare=0, mats=ROBE):
    V = []
    for j in range(nv + 1):
        for i in range(na):
            a = (i + (j % 2) * .5) / na * 2 * math.pi
            py = top(a) + (bottom(a) - top(a)) * j / nv
            V.append(surf(a, py + random.uniform(-8, 8) * (0 < j < nv), out + flare * j / nv + random.uniform(-jit, jit) * (j > 0)))
    F = []
    for j in range(nv):
        for i in range(na):
            a, b, c, e = j*na+i, j*na+(i+1)%na, (j+1)*na+(i+1)%na, (j+1)*na+i
            F += [(a, b, e), (b, c, e)] if j % 2 == 0 else [(a, b, c), (a, c, e)]
    o = obj(name, V, F, mats)
    for p in o.data.polygons:
        p.material_index = max(0, min(len(mats) - 1, int(round((len(mats) - 1) / 2 + noise.noise(p.center * 11) * 3))))
    return o
def top_edge(a):
    s, c = math.sin(a), math.cos(a)
    if c < .1: return 366
    x = 362 + 100 * math.copysign(abs(s) ** .8, s)
    return float(np.interp(x, [262, 305, 325, 345, 358, 375, 392, 420, 462], [398, 368, 400, 438, 428, 392, 360, 366, 396]))
sheet('Robe top', top_edge, lambda a: 628, 22, 4, 1.5, 3.5)
def hem(a):
    d = math.degrees(a) % 360
    pts = [(0, 1030), (25, 1012), (50, 985), (90, 975), (130, 1000), (160, 1038), (178, 1040), (182, 1005), (188, 1040), (215, 1030), (250, 985), (290, 995), (318, 1056), (340, 1035), (360, 1030)]
    return float(np.interp(d, [p[0] for p in pts], [p[1] for p in pts]))
sheet('Robe skirt', lambda a: 622, hem, 26, 6, 1, 4, 3)
def ribbon(name, path, widths, out, mats=ROBE):
    a_ = [surf(a, py, out) for a, py in path]
    b_ = [surf(a + w, py, 1) for (a, py), w in zip(path, widths)]
    strip(name, mats, a_, b_)
# the edge of the crossed front, from the shoulder to the belt, and on down the skirt
ribbon('Collar', [(.34, 362), (.22, 400), (0, 445), (-.22, 500), (-.5, 555), (-.75, 610)], [.16] * 6, 8, [ROBE[3]])
ribbon('Collar', [(-.5, 372), (-.28, 405), (-.08, 445)], [-.14] * 3, 6, [ROBE[1]])
ribbon('Overlap', [(.55, 645), (.25, 720), (-.1, 800), (-.45, 880), (-.75, 950), (-.9, 990)], [.38, .42, .4, .34, .26, .15], 11, [ROBE[3], ROBE[2]])
for a0, y0, a1, y1, w in ((.9, 660, .55, 960, .17), (-.5, 660, -.9, 820, .16), (2.2, 650, 2.7, 990, .15), (3.9, 660, 3.6, 900, .16), (-1.4, 660, -1.55, 950, .14),
                          (1.5, 660, 1.65, 940, .14), (.6, 420, -.3, 570, .2), (-1.0, 440, -.4, 600, .16), (3.0, 420, 3.9, 590, .14), (1.1, 440, .6, 590, .15)):
    ribbon('Fold', [(a0 + (a1 - a0) * t, y0 + (y1 - y0) * t) for t in (0, .25, .5, .75, 1)], [w * math.sin(math.pi * (.12 + .76 * t)) for t in (0, .25, .5, .75, 1)], 6 + random.uniform(0, 4))
# the sash and its knot
for py, out, mats in ((614, 9, [ROBE[1]]), (629, 12, [ROBE[3], ROBE[2]]), (641, 8, [ROBE[1], ROBE[2]])):
    ang = [i / 26 * 2 * math.pi for i in range(27)]
    strip('Sash', mats, [surf(a, py - 9 + 3 * math.sin(a * 2 + py), out) for a in ang], [surf(a, py + 9 + 3 * math.sin(a * 2 + py), out) for a in ang])
def blob(name, center, r, mats, sq=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
    for v in bm.verts:
        k = random.uniform(.8, 1.2) * r * S
        v.co = Vector((v.co.x * sq[0] * k, v.co.y * sq[1] * k, v.co.z * sq[2] * k))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for mm in mats: me.materials.append(mm)
    for p in me.polygons: p.material_index = random.randrange(len(mats)); p.use_smooth = False
    o = bpy.data.objects.new(name, me); o.location = center; sc.collection.objects.link(o)
    return o
k_ = surf(-.3, 628, 18)
blob('Knot', k_, 17, ROBE[1:4], (1.2, .8, .8))
for dx, end, w in ((-4, 705, 9), (16, 712, 10)):
    pts = [k_, P(px_(k_) + dx * .6, sx_(k_) - 8, 670), P(px_(k_) + dx, sx_(k_) - 10, end)]
    strip('Sash end', ROBE[1:4], [p + Vector((-w * S, 0, 0)) for p in pts], [p + Vector((w * S, -3 * S, 0)) for p in pts])
# short sleeves
for side, sh, up, el, wr, palm in ARMS:
    end = 505 if side < 0 else 560
    mid = (up[0] + side * 2, 805, (405 + end) / 2)
    rows = frames([(P(sh[0] - side * 22, 800, 392), 22, 34), (P(sh[0] + side * 3, 802, 424), 36, 42),
                   (P(*mid), 35, 39), (P(up[0] + side * 8, 808, end), 36, 40)])
    V, F = rings_mesh(rows, 10, cap=False)
    for i in range(10):
        V[30 + i] += Vector((0, 0, random.uniform(-14, 10) * S))
        V[20 + i] += Vector((random.uniform(-3, 3), random.uniform(-3, 3), random.uniform(-6, 6))) * S
    obj('Sleeve', V, F, ROBE)
# the fur of the forearms
for side, sh, up, el, wr, palm in ARMS:
    a, b = P(*el), P(*wr)
    mid = a.lerp(b, .45) + Vector((0, 3 * S, 0))
    rows = frames([(a, 24, 25), (mid, 27, 28), (b + Vector((0, 0, 4 * S)), 17, 20)])
    o = loft('Arm fur', rows, FUR, 10)
    furred(o, 120, 27, 12)
# the fur of the neck and the back: it ends below the collar
rows_ = [(P(357, 848, 330), 34 * S, 20 * S, XY), (P(357, 850, 360), 48 * S, 24 * S, XY), (P(357, 858, 392), 38 * S, 16 * S, XY), (P(357, 858, 412), 10 * S, 8 * S, XY)]
o = loft('Back fur', rows_, FUR, 10)
furred(o, 110, 28, 13, lambda p: sx_(p) > 848)

# ---------- the thick wrap of the night, folded over one shoulder
def roll(name, pts, w, t, mats):
    path = [P(*p) for p in pts]
    V = []
    for i, p in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        across = Vector((1, 0, 0)); across = (across - d * across.dot(d)).normalized()
        n = d.cross(across).normalized()
        if n.dot(p - P(362, 795, 520)) < 0: n.negate()
        k = (.85, 1, 1, 1, 1, 1, .9)[i % 7]
        for a, b in ((-.5, -.5), (-.5, .35), (-.3, .5), (.3, .5), (.5, .35), (.5, -.5)):
            V.append(p + across * (a * w * k * S) + n * (b * t * S) + Vector((random.uniform(-2, 2), random.uniform(-2, 2), random.uniform(-2, 2))) * S)
    F = []
    for j in range(len(path) - 1):
        for i in range(6):
            a, b, c, e = j*6+i, j*6+(i+1)%6, (j+1)*6+(i+1)%6, (j+1)*6+i
            F += [(a, b, e), (b, c, e)]
    F += [tuple(range(5, -1, -1)), tuple(range((len(path) - 1) * 6, len(path) * 6))]
    obj(name, V, F, mats)
if SPEC['wrap'] == 'shoulder':
    roll('Night wrap', [(378, 690, 480), (420, 690, 435), (447, 712, 385), (449, 770, 362), (445, 835, 370), (435, 885, 420), (420, 893, 505)], 108, 38, NIGHT[1:4])
    roll('Night wrap fold', [(396, 680, 462), (446, 688, 420), (474, 718, 378), (476, 775, 364), (470, 838, 374), (462, 890, 425), (448, 904, 505)], 40, 22, NIGHT[0:3])
    roll('Night wrap side', [(474, 704, 515), (488, 718, 440), (486, 752, 386), (482, 795, 372), (482, 842, 388), (486, 878, 445), (470, 884, 528)], 46, 34, NIGHT[1:4])
    roll('Night wrap low', [(440, 700, 505), (470, 722, 450), (470, 760, 415), (468, 800, 405), (468, 840, 420), (462, 872, 470), (440, 884, 530)], 60, 26, NIGHT[0:3])
elif SPEC['wrap'] == 'back':
    tube([(P(357 + dx, 893 + o, py), r, r) for dx, o, py, r in ((-112, -8, 556, 14), (-100, 2, 552, 36), (-50, 12, 540, 44), (0, 16, 536, 40), (50, 12, 540, 44), (100, 2, 552, 36), (112, -8, 556, 14))], 8, NIGHT[1:4], 'Night wrap', None)
    for dx in (-52, 52):
        tube([(P(357 + dx + k, 905, 541), r, r) for k, r in ((-5, 47), (0, 48), (5, 47))], 8, CORD[1:3], 'Wrap tie', None)
    ribbon('Wrap cord', [(2.0, 390), (1.2, 430), (.5, 500), (0, 555), (-.5, 605)], [.07] * 5, 13, CORD[1:3])
# ---------- the wide hat of straw
def hat_point(a, r, drop):
    sx = 775 - math.cos(a) * r * 1.01
    py = 250 + (sx - 775) * .215 + drop
    return P(357 + math.sin(a) * r, sx, py)
def hat(rings, n=28, mats=None):
    V = [hat_point(i / n * 2 * math.pi, r + random.uniform(-2.5, 2.5), d + random.uniform(-2, 2)) for r, d in rings for i in range(n)]
    F = []
    for j in range(len(rings) - 1):
        for i in range(n):
            a, b, c, e = j*n+i, j*n+(i+1)%n, (j+1)*n+(i+1)%n, (j+1)*n+i
            F += [(a, b, e), (b, c, e)]
    return obj('Hat', V, F, mats or STRAW[1:4])
def straw(r0, r1, d0, d1, count):
    for _ in range(count):
        u = random.random() ** .7
        r = r0 + (r1 - r0) * u; d = d0 + (d1 - d0) * u
        a = random.uniform(0, 6.283); ln = random.uniform(9, 20) / max(r, 20); wd = random.uniform(3, 6)
        turn = r1 > 100 and random.random() < .2
        if turn: q = [(a, r - wd * 1.6), (a + 4 / max(r, 20), r - wd * 1.6), (a + 4 / max(r, 20), r + wd * 1.6), (a, r + wd * 1.6)]
        else: q = [(a - ln / 2, r - wd / 2), (a + ln / 2, r - wd / 2), (a + ln / 2, r + wd / 2), (a - ln / 2, r + wd / 2)]
        pts = [hat_point(x, y, d + (y - r) / (r1 - r0 or 1) * (d1 - d0) - random.uniform(2, 3.5)) for x, y in q]
        o = obj('Straw', pts, [(0, 1, 2), (0, 2, 3)], STRAW)
        tone = random.randrange(5)
        for p in o.data.polygons: p.material_index = tone
if SPEC['role'] == 'guard':
    hat([(1, -80), (30, -76), (52, -62), (62, -36), (66, -8), (126, 2), (128, 9), (66, 6)], mats=IRON, n=18)
else:
    hat([(1, -73), (24, -71), (43, -64), (52, -48), (61, -20), (66, -8), (112, -2), (153, 6), (154, 14), (112, 8), (64, 4)])
    straw(68, 150, -8, 6, 520)
    straw(52, 65, -48, -8, 170)
    straw(2, 52, -73, -48, 120)

# ---------- sandals of rush, and the cords round the ankles
def cord(pts, r=4.2):
    path = [Vector(p) for p in pts]
    V, F = rings_mesh(frames([(p, r, r) for p in path]), 5)
    obj('Cord', V, F, CORD)
for side, heel, toe in ((-1, 297, 232), (1, 440, 452)):
    a, b = P(heel, 842, 1165), P(toe, 705, 1166)
    fwd = (b - a).normalized(); across = Vector((-fwd.y, fwd.x, 0)).normalized()
    ring = [(-.06, 0), (0, 22), (.3, 27), (.75, 37), (1.0, 30), (1.08, 0), (1.0, -30), (.75, -37), (.3, -27), (0, -22)]
    low = [a.lerp(b, t) + across * (w * S) for t, w in ring]
    low = [Vector((p.x, p.y, 0)) for p in low]; high = [Vector((p.x, p.y, 13 * S)) for p in low]
    n = len(ring)
    V = low + high + [sum(high, Vector()) / n + Vector((0, 0, 2 * S))]
    obj('Sole', V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(2 * n, n + i, n + (i + 1) % n) for i in range(n)] + [tuple(range(n - 1, -1, -1))], STRAW)
    for i in range(n):                                  # the braided edge
        cord([high[i] + Vector((0, 0, -3 * S)), high[(i + 1) % n] + Vector((0, 0, -3 * S))], 5.5)
    def on(t, w, h): p = a.lerp(b, t) + across * (w * S); return Vector((p.x, p.y, h * S))
    for t in (.62, .74, .86):                           # the weave over the toes
        cord([on(t, -34, 14), on(t, -20, 32), on(t, 0, 37), on(t, 20, 32), on(t, 34, 14)], 5)
    for s_ in (-1, 1):
        cord([on(.72, s_ * 30, 20), on(.52, -s_ * 6, 52), on(.34, -s_ * 24, 66)])
        cord([on(.12, s_ * 23, 12), on(.3, s_ * 24, 62), on(.34, 0, 72)])
    ax = 294 if side < 0 else 440
    V, F = rings_mesh([(P(ax, 806, py), r * S, r * 1.08 * S, XY) for py, r in ((1052, 28), (1080, 24), (1106, 22))], 10, cap=False)
    obj('Ankle wrap', V, F, CORD[0:3])
    for j, py in enumerate((1056, 1067, 1078, 1089, 1101)):
        r = float(np.interp(py, [1056, 1101], [29, 22]))
        ang = [i / 12 * 2 * math.pi for i in range(13)]
        cord([P(ax + math.sin(t) * r, 806 - math.cos(t) * r * 1.08, py + 7 * math.sin(t + j * 2.1)) for t in ang], 5.5)
