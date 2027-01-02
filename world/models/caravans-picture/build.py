# Makes the painted carts, raft, boats and tent: python3 build.py <out folder> (needs pip install bpy numpy scipy pillow).
# It takes the shapes and the paint tools of the buildings, and the material pictures of Nico.
# Meters, z up. A cart, a boat and a door look toward +x.
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../buildings/picture'))
import kit
from kit import V, PI, Image, np, rnd

kit.DEN = 256                           # small things need more pixels than buildings: the image is 8 m wide
MATERIALS = os.path.join(HERE, '../materials')

def picture(name, size, light=1.):
    'a band of a material picture. size: the meters that one picture covers'
    def make():
        h = round(size*kit.DEN); n = round(kit.W/h); w = kit.W//n
        im = np.asarray(Image.open(f'{MATERIALS}/{name}.jpg').convert('RGB').resize((w, h), Image.LANCZOS))/255.
        im = np.tile(im, (1, n, 1))
        if im.shape[1] != kit.W: im = np.asarray(Image.fromarray((im*255).astype("u1")).resize((kit.W, h), Image.LANCZOS))/255.
        return np.clip(im*light, 0, 1), True
    return make

kit.MAKE.update(
    wood=picture('characters/plain/wood', 1.7, 1.45), dwood=picture('characters/plain/wood', 1.4, 1.), iron=picture('characters/plain/iron', 1., 1.15),
    sack=picture('travel/sackcloth', .7), reed=picture('travel/reed-bundle', 2.4), cord=picture('characters/tranelle-water/cord', .14),
    canvas=picture('characters/plain/undyed', 1.2), red=picture('characters/mirova/robe', .6),
    linen=picture('characters/plain/undyed', .8, .94), leather=picture('characters/medrenne/tan', .6, .8), weave=picture('characters/tranelle-water/sole', .45, .9),
    moss=lambda: kit.plain('#567737', .09, 1.2), root=lambda: kit.plain('#e7d8a6', .05, 1.1), bean=lambda: kit.plain('#969d89', .08, 1.2),
    brown=lambda: kit.plain('#c3a785', .08, 1.15), stem=lambda: kit.plain('#e7d8a6', .05, 1.1), split=picture('characters/plain/wood', 1.2, 1.9),
    mat=picture('characters/tranelle-water/reed', .6), slats=picture('characters/mirova/reed', 1.), bark=picture('travel/bark', .6, 1.15),
    ore=lambda: kit.rock('#6d6660'), coal=lambda: kit.plain('#2b2724', .08, 1.3), salt=lambda: kit.plain('#f3f0e6', .025, 1.04), fish=lambda: kit.plain('#9d9a91', .06, 1.2),
    clay=lambda: kit.plain('#a86145', .04, 1.15), grain=lambda: kit.plain('#d29d58', .09, 1.15), gem=lambda: kit.plain('#f3f0e6', .02, 1.1))

def log_end():
    'the round cut end of a log, many times side by side'
    h = 256; im = np.asarray(Image.open(f'{MATERIALS}/travel/log-end.jpg').convert('RGB').resize((h, h), Image.LANCZOS))/255.
    return np.tile(im, (1, kit.W//h, 1)), False
kit.MAKE['end'] = log_end

def cap(c, axis, r, n):
    'the end of a log: a disc with the picture of the cut wood'
    c = V(c); d = V(axis).normalized(); side = d.cross(V((0, 0, 1))).normalized(); up = side.cross(d)
    y, h, _ = kit.BAND['end']; t = tone(.9, 1)
    uv = lambda a: (h/2 + math.cos(a)*h*.47, y + h/2 + math.sin(a)*h*.47)
    for i in range(n):
        a, b = i/n*math.tau, (i+1)/n*math.tau
        P = [c, c + side*math.cos(a)*r + up*math.sin(a)*r, c + side*math.cos(b)*r + up*math.sin(b)*r]
        kit.put(P, [(h/2, y+h/2), uv(a), uv(b)], 'end', t)

def log(a, b, r0, r1=None, n=8):
    a, b = V(a), V(b); d = (b-a).normalized(); side = d.cross(V((0, 0, 1))).normalized(); up = side.cross(d); r1 = r1 or r0
    A, B = ring(a, side, up, r0, r0, n), ring(b, side, up, r1, r1, n)
    for i in range(n):
        j = (i+1) % n; t = tone(.8, 1)
        for f in ((A[i], A[j], B[j]), (A[i], B[j], B[i])): kit.face('bark', f, t, along=d, u0=i*.9)
    cap(a, -d, r0, n); cap(b, d, r1, n)

def lump(mat, c, r, shade=(.8, 1.)):
    'a stone or a small thing with facets. r: one size, or a size for each way'
    c = V(c); r = r if isinstance(r, tuple) else (r, r, r); turn = rnd.uniform(0, math.tau)
    rows = []
    for z, w in ((-.9, .5), (-.25, 1.), (.45, .85), (.95, .35)):
        row = []
        for i in range(7):
            a = turn + i/7*math.tau; q = rnd.uniform(.78, 1.18)
            row.append(c + V((math.cos(a)*r[0]*w*q, math.sin(a)*r[1]*w*q, z*r[2]*rnd.uniform(.85, 1.1))))
        rows.append(row)
    skin(mat, rows, shade=shade, cap0=True, cap1=True)

def tone(a=.88, b=1.): return kit.tone(a, b, .01)

def ring(c, u, v, ru, rv, n, turn=0.):
    return [V(c) + V(u)*(math.cos((i+turn)/n*math.tau)*ru) + V(v)*(math.sin((i+turn)/n*math.tau)*rv) for i in range(n)]

def skin(mat, rings, along=None, jit=0., shade=(.88, 1.), cap0=False, cap1=False):
    'triangles between rings of points. Each ring turns the same way around the way from the first ring to the last'
    mid = [sum(r, V((0, 0, 0)))/len(r) for r in rings]
    Q = [[p + V((rnd.uniform(-jit, jit), rnd.uniform(-jit, jit), rnd.uniform(-jit, jit))) for p in r] for r in rings]
    n = len(rings[0])
    for k in range(len(Q)-1):
        A, B = Q[k], Q[k+1]
        for i in range(n):
            j = (i+1) % n
            for f in ((A[i], A[j], B[j]), (A[i], B[j], B[i])):
                kit.face(mat, f, tone(*shade), along=along, u0=i*.37, v0=k*.11)
    if cap0: kit.face(mat, Q[0][::-1], tone(*shade), along=along)
    if cap1: kit.face(mat, Q[-1], tone(*shade), along=along)

def tube(mat, points, radius, n=6, jit=0., along=None, shade=(.88, 1.), caps=True):
    'a round bar along points. radius: one number, or one for each point'
    P = [V(p) for p in points]; R = radius if isinstance(radius, (list, tuple)) else [radius]*len(P)
    rings = []; side = None
    for i, p in enumerate(P):
        d = (P[min(i+1, len(P)-1)] - P[max(i-1, 0)]).normalized()
        if side is None: side = d.cross(V((0, 0, 1))) if abs(d.z) < .9 else d.cross(V((0, 1, 0)))
        side = (side - d*side.dot(d)).normalized()
        rings.append(ring(p, side, d.cross(side), R[i], R[i], n, .5))
    skin(mat, rings, along, jit, shade, caps, caps)

# ---------- the cart with sacks of grain
def sack(c, h, r, turn, lean=(0, 0), mat='sack'):
    'a standing sack: a full belly, a tied neck and the loose end of the cloth'
    c = V(c); a = V((math.cos(turn), math.sin(turn), 0)); b = V((-a.y, a.x, 0)); top = V((lean[0], lean[1], 0))
    rows = ((0, .78, .66), (.07, 1.05, .9), (.34, 1.12, 1.), (.66, .98, .86), (.84, .66, .56), (.93, .3, .27), (1.0, .4, .22), (1.08, .55, .14))
    rings = [ring(c + V((0, 0, z*h)) + top*z*z, a, b, x*r, y*r, 9, .5) for z, x, y in rows]
    skin(mat, rings[:6], a, r*.06, (.86, 1.), cap0=True)
    skin(mat, rings[5:], a, r*.05, (.8, .95), cap1=True)
    tube('cord', ring(c + V((0, 0, .935*h)) + top*.87, a, b, .34*r, .3*r, 9) + [ring(c + V((0, 0, .935*h)) + top*.87, a, b, .34*r, .3*r, 9)[0]], .022, 4, caps=False)

def wheel(name, y, R=.68, z=.74):
    kit.part(name); kit.HINGE[name] = V((0, y, z))
    n = 16; s = 1 if y > 0 else -1
    circle = lambda r, dy, i: V((math.cos(i/n*math.tau)*r, y+dy, z + math.sin(i/n*math.tau)*r))
    for i in range(n):                  # the rim: wooden pieces, and an iron band around them
        for mat, r0, r1, w, cut in (('wood', R-.1, R, .055, .004), ('iron', R, R+.022, .06, 0)):
            a, b = i + cut, i + 1 - cut; t = tone(.82, 1)
            Q = [circle(r0, -w, a), circle(r1, -w, a), circle(r1, w, a), circle(r0, w, a)]
            S = [circle(r0, -w, b), circle(r1, -w, b), circle(r1, w, b), circle(r0, w, b)]
            way = circle(R, 0, b) - circle(R, 0, a)
            for k in range(4):
                m = (k+1) % 4; kit.face(mat, [Q[m], Q[k], S[k], S[m]], t, along=way, u0=i*.6)
            if cut: kit.face(mat, Q, t); kit.face(mat, S[::-1], t)
    for i in range(8):                  # spokes
        a = (i+.5)/8*math.tau; d = V((math.cos(a), 0, math.sin(a)))
        kit.beam(V((0, y, z)) + d*.1, V((0, y, z)) + d*(R-.08), .075, .065, 'dwood', up=(0, 1, 0), ends=False, taper=.75)
    for mat, r, w in (('dwood', .15, .11), ('iron', .06, .17)):
        tube(mat, [(0, y-w*s, z), (0, y+w*s, z)], r, 8)
    kit.part('')

def cart(name, sides=1):
    'an empty cart in the part name. sides: 0 and 1 boards, 2 high boards, 3 woven'
    for s, side in ((-1, 'wheel right'), (1, 'wheel left')): wheel(f'{name} {side}', s*.76)
    kit.part(name)
    tube('iron', [(0, -.74, .74), (0, .74, .74)], .045, 8)
    for i in range(5):                  # the floor of the bed, five planks
        y = -.44 + i*.22; kit.beam((-1.04, y, .9), (1.02+rnd.uniform(-.02, .02), y, .9), .212, .07, 'wood', t=tone(.8, 1))
    for y in (-.4, .4):                 # the two long beams below, which go on as shafts
        tube('dwood', [(-1.0, y, .82), (.9, y, .82), (1.55, y, .9), (2.3, y*.92, 1.0)], [.065, .065, .055, .042], 6)
    kit.beam((2.16, -.5, .995), (2.16, .5, .995), .08, .08, 'dwood')                  # the bar that the puller pushes
    for x in (-.96, .96): kit.beam((x, -.56, .84), (x, .56, .84), .09, .08, 'dwood')
    top = 1.43 if sides == 2 else 1.27
    for y in (-.54, .54):               # low sides: posts, and boards or a weave
        for x in (-.98, -.33, .33, .98): kit.beam((x, y, .84), (x, y*1.03, top), .065, .065, 'dwood', up=(0, 1, 0))
        if sides == 3:
            for x0, x1 in ((-.98, -.33), (-.33, .33), (.33, .98)): kit.beam((x0, y*.95, 1.09), (x1, y*.95, 1.09), .05, .27, 'weave', t=tone())
            kit.beam((-1.03, y*.96, 1.25), (1.03, y*.96, 1.25), .065, .05, 'dwood')
        else:
            for z in (1.02, 1.18, 1.34)[:3 if sides == 2 else 2]: kit.beam((-1.03, y*.93, z), (1.03, y*.93, z+rnd.uniform(-.01, .01)), .035, .11, 'wood', t=tone(.8, 1))
    for z in (1.02, 1.18, 1.34)[:3 if sides == 2 else 2]: kit.beam((-1.0, -.52, z), (-1.0, .52, z), .035, .11, 'wood', t=tone(.8, 1))       # the board at the back
    # the pull strap: a red band from the bar, which goes over a shoulder
    tube('red', [(2.18, .34, 1.01), (1.94, .24, .96), (1.72, .08, .9), (1.68, -.08, .9), (1.94, -.24, .96), (2.18, -.34, 1.01)], .026, 4)

# ---------- the loads. Each one lies on a floor at the height z
def sacks(mat, spots, z):
    for x, y, h, r in spots: sack((x, y, z), h, r, rnd.uniform(-1, 1.5), (rnd.uniform(-.05, .05), rnd.uniform(-.04, .04)), mat)

def standing(mat, z, h=.55, xs=(-.64, -.15, .34, .78), r=.23):
    sacks(mat, [(x+rnd.uniform(-.02, .02), y, h*rnd.uniform(.88, 1.08), r*(.94 if x > .7 else 1)) for x in xs for y in (-.23, .23)], z)

def pillow(mat, c, sx, sy, sz, turn=0.):
    'a full sack that lies, tied at one end'
    c = V(c); a = V((math.cos(turn), math.sin(turn), 0)); b = V((-a.y, a.x, 0)); w = V((0, 0, 1))
    rows = ((-1.0, .35, .35), (-.86, .88, .8), (-.4, 1.05, 1.0), (.3, 1.0, 1.0), (.75, .8, .74), (.9, .3, .3), (1.0, .42, .4))
    skin(mat, [ring(c + a*u*sx, b, w, v*sy, q*sz, 8, .5) for u, v, q in rows], a, min(sy, sz)*.07, (.84, 1.), True, True)

def lying(mat, z):
    for x, y, dz in ((-.52, -.23, 0), (-.5, .25, 0), (.2, -.24, 0), (.22, .22, 0), (.72, 0, 0), (-.2, .02, .24), (.42, .0, .24)):
        pillow(mat, (x, y, z+.16+dz), .36, .24, .16, rnd.uniform(-.25, .25))

def cover(mat, z, top):
    'a cloth over a load: it lies on the load, hangs over the sides and is tied with two cords'
    X = (-1.07, -1.02, -.7, -.34, .02, .38, .7, .84)
    rows = []
    for i, x in enumerate(X):
        end = i in (0, len(X)-1); h = top*(.55 if end else 1) + rnd.uniform(-.045, .045)
        over = max(h*.8, .39)
        rows.append([V((x+rnd.uniform(-.02, .02), y+rnd.uniform(-.012, .012), z+q)) for y, q in (
            (-.615, .17+rnd.uniform(-.06, .06)), (-.59, .39), (-.4, over if end else h*.96), (-.13, h+rnd.uniform(-.02, .06)), (.16, h+rnd.uniform(-.02, .06)), (.4, over if end else h*.96), (.59, .39), (.615, .17+rnd.uniform(-.06, .06)))])
    for A, B in zip(rows, rows[1:]):
        for j in range(7):
            for f in ((A[j], B[j], B[j+1]), (A[j], B[j+1], A[j+1])):
                kit.face(mat, f, tone(.8, 1.)); kit.face(mat, [q - V((0, 0, .012)) for q in f[::-1]], tone(.5, .65))
    for i in (2, 5):
        tube('cord', [q + V((0, 0, .022)) + V((0, .018 if q.y > 0 else -.018, 0)) for q in rows[i]] , .022, 5)

def basket(x, y, z, h, what, r=.24):
    rows = [ring((x, y, z+q*h), (1, 0, 0), (0, 1, 0), r*w, r*w, 9) for q, w in ((0, .74), (.5, .96), (1, 1.04))]
    skin('weave', rows, (1, 0, 0), .006, (.82, 1.), cap0=True)
    tube('cord', rows[-1] + [rows[-1][0]], .025, 4, caps=False)
    top = z + h
    if what == 'fish':
        for i in range(6): fish((x+rnd.uniform(-.1, .1), y+rnd.uniform(-.1, .1), top+.01+i*.012), rnd.uniform(0, math.tau), .18)
    else:
        lump(what, (x, y, top-.02), (r*.85, r*.85, .1))
        for i in range(5): lump(what, (x+rnd.uniform(-.13, .13), y+rnd.uniform(-.13, .13), top+.04+rnd.uniform(0, .05)), .075)

def baskets(what, z, h, xs=(-.62, -.1, .42), r=.24):
    for x in xs:
        for y in (-.25, .25): basket(x+rnd.uniform(-.02, .02), y, z, h*rnd.uniform(.94, 1.05), what, r)

def fish(c, turn, s=.24):
    c = V(c); a = V((math.cos(turn), math.sin(turn), 0)); b = V((-a.y, a.x, 0)); w = V((0, 0, 1))
    skin('fish', [ring(c + a*u*s, b, w, v*s, v*s*.4, 6) for u, v in ((-1, .03), (-.55, .24), (.15, .3), (.72, .09), (.8, .05))], a, shade=(.72, 1.), cap0=True)
    for f in ((c+a*s*.76, c+a*s*1.12+b*s*.24, c+a*s*1.12-b*s*.24),):
        kit.face('fish', f, tone(.7, .85)); kit.face('fish', [v - w*.006 for v in f[::-1]], tone(.6, .7))

def jar(x, y, z, r, h):
    rows = [ring((x, y, z+q*h), (1, 0, 0), (0, 1, 0), r*w, r*w, 9) for q, w in ((0, .66), (.25, .95), (.62, 1.), (.84, .55), (.92, .42), (1, .5))]
    skin('clay', rows, (1, 0, 0), .004, (.82, 1.), cap0=True, cap1=True)
    tube('leather', [(x, y, z+h-.005), (x, y, z+h+.045)], r*.46, 9)
    tube('cord', [*ring((x, y, z+.9*h), (1, 0, 0), (0, 1, 0), r*.48, r*.48, 9), ring((x, y, z+.9*h), (1, 0, 0), (0, 1, 0), r*.48, r*.48, 9)[0]], .012, 4, caps=False)

def bolt(a, b, r):
    'a roll of linen'
    a, b = V(a), V(b); d = (b-a).normalized()
    tube('linen', [a, a+d*.04, b-d*.04, b], [r*.88, r, r, r*.88], 9, .004, d, (.86, 1.))
    tube('cord', [a.lerp(b, .3) - d*.015, a.lerp(b, .3) + d*.015], r*1.05, 9, caps=False)
    tube('cord', [a.lerp(b, .7) - d*.015, a.lerp(b, .7) + d*.015], r*1.05, 9, caps=False)

def block(x, y, z, w, d, h, turn=0.):
    kit.box('salt', (x, y, z), (w, d, h), kit.Matrix.Rotation(turn, 3, 'Z'), tone(.84, 1))

def chest(x, z, w, h=.4, d=.6, y=0, mat='wood'):
    kit.box(mat, (x, y, z), (w, d, h), t=tone(.84, 1))
    for dx in (-w/2+.035, w/2-.035): kit.box('iron', (x+dx, y, z-.005), (.05, d+.03, h+.02), t=tone())
    for dz in (.03, h-.04): kit.box('dwood', (x, y, z+dz), (w+.02, d+.025, .05), t=tone())

GLOWS = (('green', '#5fbf8a'), ('amber', '#d89a3c'), ('blue', '#5a9fd0'))
def stones(name, spots):
    'rough stones that lie in straw. Each color has its own place and its own part. spots: x, y, height, half width, half depth'
    for i, (color, hexa) in enumerate(GLOWS):
        kit.part(f'{name} {color} stones'); kit.GLOW[f'{name} {color} stones'] = hexa
        t = tuple(kit.hexc(hexa))
        for x, y, z, w, d in spots:
            cx = x + (i-1)*w*.66
            for k in range(13):
                up = k >= 9; r = rnd.uniform(.05, .072)
                c = V((cx + rnd.uniform(-1, 1)*w*(.12 if up else .22), y + rnd.uniform(-1, 1)*d*(.35 if up else .78), z + r*.6 + (.075 if up else 0)))
                a = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.2, .9))).normalized(); b = a.orthogonal().normalized(); e = a.cross(b)
                mid = [c + b*math.cos(q/5*math.tau)*r*rnd.uniform(.7, 1.1) + e*math.sin(q/5*math.tau)*r*rnd.uniform(.7, 1.1) for q in range(5)]
                p0, p1 = c - a*r*rnd.uniform(.8, 1.2), c + a*r*rnd.uniform(1.1, 1.7)
                for q in range(5):
                    n = (q+1) % 5
                    for f in ((mid[n], mid[q], p0), (mid[q], mid[n], p1)):
                        v = rnd.uniform(.42, 1.); kit.face('gem', f, tuple(m*v for m in t))
    kit.part(name)

def open_chest(x, z, w, d=.66, h=.24):
    'an open chest with straw inside, three places in it and its lid tipped back'
    kit.box('wood', (x, 0, z), (w, d, .05), t=tone())
    for y in (-d/2+.025, d/2-.025): kit.box('wood', (x, y, z), (w, .05, h), t=tone(.84, 1))
    for dx in (-w/2+.025, w/2-.025): kit.box('wood', (x+dx, 0, z), (.05, d-.1, h), t=tone(.84, 1))
    for dx in (-w/6, w/6): kit.box('dwood', (x+dx, 0, z), (.03, d-.1, h-.01), t=tone())
    for dx in (-w/2+.06, w/2-.06): kit.box('iron', (x+dx, 0, z-.005), (.045, d+.025, h*.55), t=tone())
    kit.box('dwood', (x, 0, z+.05), (w-.1, d-.1, .09), t=tone(.6, .75))
    for i in range(int(70*w)):         # straw
        a = V((x+rnd.uniform(-w/2+.09, w/2-.09), rnd.uniform(-d/2+.09, d/2-.09), z+.15+rnd.uniform(0, .02))); ang = rnd.uniform(0, math.tau)
        b = a + V((math.cos(ang)*.09, math.sin(ang)*.09, rnd.uniform(-.01, .02)))
        tube('cord', [a, b], .008, 3, caps=False)
    # the lid, tipped back
    kit.face('wood', [V((x-w/2, d/2, z+h)), V((x+w/2, d/2, z+h)), V((x+w/2, d/2+.16, z+h+.42)), V((x-w/2, d/2+.16, z+h+.42))], tone(.8, 1), along=(1, 0, 0))
    kit.face('dwood', [V((x-w/2, d/2+.03, z+h)), V((x-w/2, d/2+.19, z+h+.42)), V((x+w/2, d/2+.19, z+h+.42)), V((x+w/2, d/2+.03, z+h))], tone(.8, 1), along=(1, 0, 0))

def load_stones(v, name, z=.93):
    if v == 0: chests = [(0, 1.15)]
    elif v == 1: chests = [(-.5, .82), (.45, .82)]
    else: chests = [(0, 1.5)]
    for x, w in chests: open_chest(x, z, w)
    if v == 2:
        for y in (-.4, .4): kit.box('leather', (0, y, z), (1.7, .07, .2), t=tone())
    stones(name, [(x, 0, z+.13, w/2-.06, .25) for x, w in chests])

def load_grain(v, name, z=.93):
    if v == 0: lying('sack', z)
    elif v == 1: standing('sack', z)
    elif v == 2:
        standing('sack', z, .42); cover('sack', z, .52)
    else:
        baskets('grain', z, .42)

def load_ore(v, name, z=.93):
    if v == 0: baskets('ore', z, .36)
    elif v == 1:
        for y in (-.47, .47): kit.beam((-.92, y, z+.17), (.92, y, z+.17), .06, .34, 'dwood')
        for x in (-.9, .9): kit.beam((x, -.47, z+.17), (x, .47, z+.17), .06, .34, 'dwood')
        for i in range(46):
            x, y = rnd.uniform(-.74, .74), rnd.uniform(-.33, .33); lump('ore', (x, y, z+.12+rnd.uniform(0, .16)+.16*(1-abs(x))*(1-abs(y)*2)), rnd.uniform(.11, .17))
    elif v == 2: baskets('ore', z, .56, (-.5, .2), .29)
    else:
        for x, y, h, sx in ((-.55, -.14, .24, .4), (.1, .18, .22, .38), (.62, -.1, .22, .34), (-.1, -.05, .52, .34)): lump('ore', (x, y, z+h), (sx, .28, .24))
        for x in (-.4, .45): tube('cord', [(x, -.53, z), (x, -.32, z+.5), (x, 0, z+.72), (x, .32, z+.5), (x, .53, z)], .025, 5)

def load_wood(v, name, z=.93):
    if v == 0:
        for h, ys in ((.13, (-.3, 0, .3)), (.37, (-.16, .16)), (.6, (0,))):
            for y in ys: log((-1.35+rnd.uniform(-.08, .08), y, z+h), (1.1+rnd.uniform(-.08, .08), y, z+h), .14, .125)
        ties = (-.75, .55)
    elif v == 1:
        for y, h in ((-.23, .22), (.23, .22), (0, .58)): log((-1.5+rnd.uniform(-.1, .1), y, z+h), (1.2+rnd.uniform(-.1, .1), y, z+h), .23, .19, 10)
        ties = (-.8, .6)
    elif v == 2:
        for i in range(6):
            for y in (-.3, 0, .3):
                x = -.1+rnd.uniform(-.07, .07); kit.beam((x-1.15, y, z+.045+i*.085), (x+1.15, y, z+.045+i*.085), .285, .075, 'wood', t=tone(.76, 1.))
        ties = (-.8, .6)
    else:
        for row in range(4):
            for i in range(7 - row % 2):
                x = -.75 + i*.25 + (row % 2)*.125; log((x, -.5+rnd.uniform(-.03, .03), z+.11+row*.19), (x, .5+rnd.uniform(-.03, .03), z+.11+row*.19), .11, .11, 7)
    if v < 3:
        top = {0: .76, 1: .84, 2: .52}[v]
        for x in ties: tube('cord', [(x, -.52, z), (x, -.46, z+top*.55), (x, -.15, z+top), (x, .15, z+top), (x, .46, z+top*.55), (x, .52, z)], .024, 5)

def load_salt(v, name, z=.93):
    if v == 0:
        for x, h in ((-.55, 0), (0, 0), (.55, 0), (-.28, .225), (.28, .225)):
            for y in (-.22, .22): block(x, y, z+h, .48, .39, .22, rnd.uniform(-.08, .08))
    elif v == 1: standing('linen', z, .42)
    elif v == 2:
        for i in range(3):
            for x in (-.55, 0, .55): block(x, 0, z+i*.19, .5, .7-i*.12, .18, rnd.uniform(-.05, .05))
    else:
        for x in (-.55, -.02, .51):
            for y in (-.22, .22):
                for h in (0, .22): block(x, y, z+h, .48, .39, .21, rnd.uniform(-.04, .04))
        cover('linen', z, .47)

def load_linen(v, name, z=.93):
    if v == 0:
        for y, h in ((-.22, .17), (.15, .17), (-.04, .45)): bolt((-.85, y, z+h), (.25, y, z+h), .17)
        for y in (-.24, .24): jar(.65, y, z, .22, .58)
    elif v == 1:
        for x in (-.65, -.2, .25, .7):
            for y in (-.25, .25): jar(x, y, z, .205, .52*rnd.uniform(.95, 1.05))
    elif v == 2:
        for h in (.17, .48):
            for x in (-.65, -.21, .23, .67): bolt((x, -.46, z+h), (x, .46, z+h), .17)
    else:
        for x, y in ((-.55, -.23), (-.55, .23), (.05, -.23), (.05, .23)): pillow('linen', (x, y, z+.2), .34, .25, .2, rnd.uniform(-.15, .15))
        for y in (-.24, .24): jar(.68, y, z, .22, .58)

def load_fish(v, name, z=.93):
    if v == 0:                          # dried fish in two tied piles
        for i in range(8):
            for y in (-.25, .25):
                for x in (-.45, .15, .68):
                    if i < 7 - 2*(x > .5): fish((x+rnd.uniform(-.06, .06), y+rnd.uniform(-.05, .05), z+.03+i*.065), rnd.uniform(-.25, .25) + PI*(i % 2), .33)
        for x in (-.4, .35): tube('cord', [(x, -.5, z), (x, -.3, z+.52), (x, 0, z+.6), (x, .3, z+.52), (x, .5, z)], .02, 5)
    elif v == 1: baskets('fish', z, .42)
    elif v == 2:                        # a rack with fish on lines
        for x in (-.82, .82):
            for y in (-.45, .45): tube('dwood', [(x, y, z), (x, y, z+.98)], .035, 6)
        for y in (-.45, -.15, .15, .45):
            tube('dwood', [(-.88, y, z+.92), (.88, y, z+.92)], .025, 6)
            for k in range(6):
                x = -.65 + k*.26; c = V((x, y, z+.62))
                tube('cord', [(x, y, z+.9), (x, y, z+.8)], .008, 4)
                skin('fish', [ring(c + V((0, 0, u*.2)), (1, 0, 0), (0, 1, 0), w*.2, w*.07, 6) for u, w in ((-1, .05), (-.6, .3), (.1, .34), (.75, .12), (.9, .06))], (0, 0, 1), shade=(.7, 1.))
                for f in ((c+V((0, 0, .18)), c+V((.07, 0, .26)), c+V((-.07, 0, .26))),):
                    kit.face('fish', f, tone(.7, .85)); kit.face('fish', [q + V((0, .006, 0)) for q in f[::-1]], tone(.6, .7))
    else:
        for i in range(5):
            for x in (-.6, -.05, .5):
                for y in (-.22, .22): fish((x, y, z+.03+i*.065), rnd.uniform(-.2, .2)+PI*(i % 2), .33)
        cover('linen', z, .45)

def load_charcoal(v, name, z=.93):
    if v == 0:
        standing('sack', z, .6, (-.55, 0, .55), .25)
        for x in (-.55, 0, .55):
            for y in (-.23, .23): lump('coal', (x, y, z+.68), (.1, .1, .07))
    elif v == 1: baskets('coal', z, .5)
    else:
        for y, h in ((-.23, .24), (.23, .24), (0, .64)):
            tube('sack', [(-.75, y, z+h), (-.68, y, z+h), (.6, y, z+h), (.7, y, z+h)], [.17, .24, .23, .2], 8, .012, (1, 0, 0), (.6, .8))
            for i in range(6): lump('coal', (.74+rnd.uniform(-.02, .06), y+rnd.uniform(-.11, .11), z+h+rnd.uniform(-.12, .12)), .08)
            for x in (-.45, .35): tube('cord', [(x-.015, y, z+h), (x+.015, y, z+h)], .255, 8, caps=False)

def load_spices(v, name, z=.93):
    if v == 0:
        kit.box('dwood', (0, 0, z), (1.55, .84, .12), t=tone())
        for x in (-.48, -.16, .16, .48):
            for y in (-.2, .2): jar(x, y, z+.11, .135, .3)
    elif v == 1:
        for x, y, h in ((-.5, -.2, 0), (.08, .18, 0), (.62, -.1, 0), (-.2, -.03, .33)): chest(x, z+h, .48, .32, .42, y)
    else:
        for x, y in ((-.62, -.22), (-.6, .24), (-.08, -.2), (-.02, .24), (.5, .02)): jar(x, y, z, .23*rnd.uniform(.94, 1.06), .42)

def mats(z, mat='mat', w=1.8, d=1.0):
    'a flat reed mat'
    kit.box(mat, (0, 0, z), (w, d, .05), t=tone(.85, 1))

def cake(c, r, h):
    'a dried cake of water moss'
    c = V(c); turn = rnd.uniform(0, 1)
    rows = [ring(c + V((0, 0, q*h)), (1, 0, 0), (0, 1, 0), r*w, r*w, 9, turn) for q, w in ((0, .86), (.3, 1.), (.75, .97), (1, .8))]
    skin('moss', rows, (1, 0, 0), r*.05, (.66, 1.), True, True)

def heap(what, x, y, z, n=9, r=.24):
    'a basket whose goods stand above its edge'
    basket(x, y, z, .36, what)

def load_moss(v, name, z=.93):
    if v == 0:                          # piles of cakes on the floor, with mats between them
        for k in range(3):
            mats(z+.025+k*.17, 'mat', 1.8, .96)
            for x in (-.6, -.2, .2, .6):
                for y in (-.23, .23):
                    for i in range(2): cake((x+rnd.uniform(-.02, .02), y+rnd.uniform(-.02, .02), z+.05+k*.17+i*.06), .175, .058)
    elif v == 1:                        # cakes in baskets
        for x in (-.62, -.1, .42):
            for y in (-.25, .25):
                basket(x, y, z, .32, 'moss')
                for i in range(3): cake((x+rnd.uniform(-.03, .03), y+rnd.uniform(-.03, .03), z+.37+i*.06), .16, .055)
    else:                               # tied stacks
        for x in (-.66, -.22, .22, .66):
            for y in (-.23, .23):
                n = rnd.randint(6, 8)
                for i in range(n): cake((x+rnd.uniform(-.015, .015), y+rnd.uniform(-.015, .015), z+i*.062), .185, .06)
                tube('cord', [(x-.195, y, z), (x-.195, y, z+n*.062), (x, y, z+n*.062+.02), (x+.195, y, z+n*.062), (x+.195, y, z)], .014, 4)

def root(c, turn, long=.34, thick=.065, tilt=0.):
    'a thick pale root with a side root and the cut green top'
    c = V(c); a = V((math.cos(turn)*math.cos(tilt), math.sin(turn)*math.cos(tilt), math.sin(tilt))); b = a.orthogonal().normalized()
    pts = [c - a*long*.5, c - a*long*.3, c + a*long*.05 + b*.01, c + a*long*.5 + b*.03]
    tube('root', pts, [thick*.75, thick, thick*.6, .008], 6, .006, a, (.8, 1.))
    tube('root', [c, c + a*long*.2 + b*thick, c + a*long*.38 + b*thick*1.7], [thick*.4, thick*.25, .006], 4, 0, a, (.75, .95))
    tube('moss', [c - a*long*.5, c - a*long*.6], [thick*.45, thick*.3], 5, .008, a, (.7, 1.))

def load_bulbs(v, name, z=.93):
    if v == 0:                          # loose between high boards
        for y in (-.47, .47): kit.beam((-.94, y, z+.17), (.94, y, z+.17), .05, .34, 'dwood')
        for x in (-.92, .92): kit.beam((x, -.47, z+.17), (x, .47, z+.17), .05, .34, 'dwood')
        for i in range(85):
            x, y = rnd.uniform(-.7, .7), rnd.uniform(-.3, .3)
            root((x, y, z+.07+rnd.uniform(0, .22)+.14*(1-abs(x))*(1-abs(y)*2)), rnd.uniform(0, math.tau), rnd.uniform(.28, .4), .062, rnd.uniform(-.25, .25))
    elif v == 1:
        for x in (-.62, -.1, .42):
            for y in (-.25, .25):
                rows = [ring((x, y, z+q*.34), (1, 0, 0), (0, 1, 0), .24*w, .24*w, 9) for q, w in ((0, .74), (.5, .96), (1, 1.04))]
                skin('weave', rows, (1, 0, 0), .006, (.82, 1.), cap0=True)
                tube('cord', rows[-1] + [rows[-1][0]], .025, 4, caps=False)
                for i in range(11): root((x+rnd.uniform(-.13, .13), y+rnd.uniform(-.13, .13), z+.34+rnd.uniform(0, .08)), rnd.uniform(0, math.tau), .3, .055, rnd.uniform(.1, .9))
    else:                               # long roots in rows, tied
        for k in range(4):
            for i in range(8 - k):
                for x in (-.48, .4): root((x+rnd.uniform(-.04, .04), -.34+i*.095+k*.048, z+.06+k*.095), PI*(k % 2)+rnd.uniform(-.08, .08), .62, .055)
        for x in (-.5, .42): tube('cord', [(x, -.46, z), (x, -.34, z+.3), (x, 0, z+.48), (x, .34, z+.3), (x, .46, z)], .022, 5)

def beans(c, r, n):
    c = V(c)
    for i in range(n):
        a = rnd.uniform(0, math.tau); d = math.sqrt(rnd.random())*r
        lump('bean', c + V((math.cos(a)*d, math.sin(a)*d, (r-d)*.35 + rnd.uniform(0, .015))), (.036, .028, .022), (.75, 1.))

def open_sack(x, y, z, h, r=.23):
    'a sack with its edge turned down, full of beans'
    rows = [ring((x, y, z+q*h), (1, 0, 0), (0, 1, 0), r*w, r*w, 9, .5) for q, w in ((0, .8), (.25, 1.08), (.7, 1.), (.92, .9), (1, 1.04), (.86, 1.12))]
    skin('sack', rows, (1, 0, 0), r*.05, (.82, 1.), cap0=True)
    lump('bean', (x, y, z+h*.9), (r*.86, r*.86, .06)); beans((x, y, z+h*.94), r*.82, 26)

def load_beans(v, name, z=.93):
    if v == 0:
        for x in (-.64, -.14, .36):
            for y in (-.24, .24): open_sack(x, y, z, .48*rnd.uniform(.92, 1.06))
    elif v == 1:
        lying('sack', z); open_sack(.74, -.26, z, .42, .19); open_sack(.76, .24, z, .4, .19)
    else:                               # a wide bin of loose beans
        for y in (-.47, .47): kit.beam((-.92, y, z+.15), (.92, y, z+.15), .06, .3, 'dwood')
        for x in (-.9, 0, .9): kit.beam((x, -.47, z+.15), (x, .47, z+.15), .06, .3, 'dwood')
        for x in (-.45, .45):
            lump('bean', (x, 0, z+.19), (.46, .5, .1)); beans((x, 0, z+.27), .4, 110)

def fungus(c, r, tip=0.):
    'a dried shelf fungus: a flat half round, cream with a tan band near its thick side'
    c = V(c); turn = rnd.uniform(0, math.tau)
    n = V((rnd.uniform(-1, 1)*tip, rnd.uniform(-1, 1)*tip, 1)).normalized(); a = V((math.cos(turn), math.sin(turn), 0)); a = (a - n*a.dot(n)).normalized(); b = n.cross(a)
    r *= 1.15
    def arc(q, h): return [c + a*math.cos(t)*r*q*rnd.uniform(.92, 1.08) + b*math.sin(t)*r*q*rnd.uniform(.92, 1.08) + n*h for t in (-1.75, -1.1, -.4, .35, 1.05, 1.75)]
    back = c - a*r*.1 + n*r*.3; mid, rim, low = arc(.55, r*.26), arc(1., r*.08), arc(.9, -r*.03)
    for k in range(5):
        kit.face('brown', (back, mid[k], mid[k+1]), tone(.8, 1.))
        for f in ((mid[k], rim[k], rim[k+1]), (mid[k], rim[k+1], mid[k+1]), (rim[k], low[k], low[k+1]), (rim[k], low[k+1], rim[k+1])): kit.face('stem', f, tone(.86, 1.))
        kit.face('stem', (c - a*r*.1, low[k+1], low[k]), tone(.7, .85))
    for k in (0, 5):
        for f in ((back, rim[k], mid[k]), (back, c - a*r*.1, rim[k]), (c - a*r*.1, low[k], rim[k])): kit.face('stem', f if k else f[::-1], tone(.75, .9))

def load_fungus(v, name, z=.93):
    if v == 0:
        for x in (-.62, -.1, .42):
            for y in (-.25, .25):
                basket(x, y, z, .36, 'stem')
                for i in range(12): fungus((x+rnd.uniform(-.15, .15), y+rnd.uniform(-.15, .15), z+.4+rnd.uniform(0, .09)), rnd.uniform(.06, .095), .8)
    elif v == 1:                        # a rack with strings of caps
        for x in (-.82, .82):
            for y in (-.45, .45): tube('dwood', [(x, y, z), (x, y, z+.98)], .035, 6)
        for y in (-.45, -.15, .15, .45):
            tube('dwood', [(-.88, y, z+.92), (.88, y, z+.92)], .025, 6)
            for x in (-.62, -.31, 0, .31, .62):
                tube('cord', [(x, y, z+.9), (x, y, z+.34)], .008, 4)
                for k in range(4): fungus((x, y, z+.76-k*.13+rnd.uniform(-.02, .02)), rnd.uniform(.065, .085), .25)
    else:                               # flat trays, one above the other
        for k, w in enumerate((1.8, 1.55, 1.3)):
            base = z + k*.24
            kit.box('wood', (0, 0, base), (w, .9, .04), t=tone())
            for y in (-.43, .43): kit.beam((-w/2, y, base+.07), (w/2, y, base+.07), .04, .07, 'dwood')
            for x in (-w/2, w/2): kit.beam((x, -.43, base+.07), (x, .43, base+.07), .04, .07, 'dwood')
            if k < 2:
                for x in (-w/2+.2, w/2-.2):
                    for y in (-.43, .43): kit.beam((x, y, base+.07), (x, y, base+.25), .06, .06, 'dwood', up=(0, 1, 0))
            for i in range(int(w*30) if k == 2 else int(w*7)):
                fungus((rnd.uniform(-w/2+.09, w/2-.09), rnd.uniform(-.34, .34), base+.07), rnd.uniform(.06, .09), .5)

def stick(a, b, r):
    'a short split piece of fire wood: two pale faces and the bark'
    a, b = V(a), V(b); d = (b-a).normalized(); s = d.orthogonal().normalized(); u = d.cross(s); turn = rnd.uniform(0, math.tau)
    at = lambda p, q: p + s*math.cos(turn+q)*r + u*math.sin(turn+q)*r
    A, B = [a, at(a, 0), at(a, .7), at(a, 1.4)], [b, at(b, 0), at(b, .7), at(b, 1.4)]
    t = tone(.8, 1)
    for i, mat in ((0, 'split'), (1, 'bark'), (2, 'bark'), (3, 'split')):
        j = (i+1) % 4; kit.face(mat, (A[i], A[j], B[j], B[i]), t, along=d, u0=rnd.uniform(0, 5))
    for f in (A, B[::-1]): kit.face('split', (f[0], f[2], f[1]), tone(.9, 1)); kit.face('split', (f[0], f[3], f[2]), tone(.9, 1))

def load_firewood(v, name, z=.93):
    if v == 0:                          # stacked across the cart
        for row in range(6):
            for i in range(15 - row % 2):
                x = -.88 + i*.126 + (row % 2)*.063; y = rnd.uniform(-.04, .04)
                stick((x, -.45+y, z+.03+row*.095), (x, .45+y, z+.03+row*.095), .085)
        for x in (-.98, .98):
            for y in (-.4, .4): kit.beam((x, y, z), (x, y, z+.66), .06, .06, 'dwood', up=(0, 1, 0))
    elif v == 1:                        # tied bundles
        for x, y, h in ((-.58, -.24, 0), (-.58, .24, 0), (.05, -.24, 0), (.05, .24, 0), (.66, 0, 0), (-.28, 0, .27), (.34, 0, .27)):
            x0 = x - .27
            for dy, dz in ((-.13, .07), (0, .06), (.13, .07), (-.08, .17), (.07, .17), (0, .27), (-.16, .15), (.16, .15)):
                q = rnd.uniform(-.03, .03); stick((x0+q, y+dy, z+h+dz), (x0+.54+q, y+dy, z+h+dz), .09)
            for xx in (x-.15, x+.15): tube('cord', [(xx, y-.23, z+h+.02), (xx, y-.2, z+h+.2), (xx, y, z+h+.34), (xx, y+.2, z+h+.2), (xx, y+.23, z+h+.02)], .016, 4)
    else:                               # a loose pile
        for i in range(120):
            c = V((rnd.uniform(-.68, .68), rnd.uniform(-.26, .26), 0)); c.z = z+.07+rnd.uniform(0, .25)+.2*(1-abs(c.x))*(1-abs(c.y)*2)
            d = V((rnd.uniform(.6, 1), rnd.uniform(-.5, .5), rnd.uniform(-.2, .2))).normalized()*.22
            stick(c-d, c+d, .08)

LOADS = {'moss': (load_moss, 3), 'bulbs': (load_bulbs, 3), 'beans': (load_beans, 3), 'fungus': (load_fungus, 3), 'firewood': (load_firewood, 3),
         'grain': (load_grain, 4), 'ore': (load_ore, 4), 'wood': (load_wood, 4), 'stones': (load_stones, 3), 'salt': (load_salt, 4),
         'linen': (load_linen, 4), 'fish': (load_fish, 4), 'charcoal': (load_charcoal, 3), 'spices': (load_spices, 3)}
SIDES = (0, 1, 2, 3)

def move(parts, y):
    'moves finished parts to the side, so that the models of one file stand in a row'
    for p in parts:
        kit.PARTS[p] = [([(a, b+y, c) for a, b, c in pts], uv, m, t) for pts, uv, m, t in kit.PARTS[p]]
        if p in kit.HINGE: kit.HINGE[p] = kit.HINGE[p] + V((0, y, 0))

def carts(good):
    make, n = LOADS[good]
    for v in range(n):
        before = set(kit.PARTS); name = f'{good} {v+1}'
        cart(name, SIDES[v]); make(v, name); move([p for p in kit.PARTS if p not in before], (v-(n-1)/2)*2.6)
    kit.part('')

# ---------- carts of people who move house
def goods(v, z=.93):
    if v == 0:
        chest(-.55, z, .7, .5); chest(-.55, z+.5, .55, .35); bolt((-.2, .28, z+.18), (.75, .28, z+.18), .18); pillow('sack', (.35, -.2, z+.22), .34, .24, .22); jar(.78, -.22, z, .18, .42)
        for y in (-.2, .1): bolt((-.8, y, z+.93), (-.3, y, z+.93), .09)
    elif v == 1:
        for h in (.17, .48): bolt((-.85, 0, z+h), (.1, 0, z+h), .18)
        for y in (-.24, .24): jar(.55, y, z, .2, .5)
        for y in (-.4, .4): tube('dwood', [(-.8, y, z+.05), (.9, y, z+.76)], .04, 6)
        pillow('linen', (-.4, 0, z+.72), .35, .3, .15)
    else:
        chest(.5, z, .6, .55); standing('sack', z, .45, (-.6,), .25); pillow('sack', (-.02, 0, z+.18), .3, .36, .18, PI/2)
        jar(.05, -.3, z+.34, .14, .3); pillow('linen', (.5, 0, z+.68), .34, .3, .15, .2)

def house_goods():
    for v in range(3):
        before = set(kit.PARTS); name = f'house goods {v+1}'
        cart(name, (1, 0, 2)[v]); goods(v); move([p for p in kit.PARTS if p not in before], (v-1)*2.6)
    kit.part('')

# ---------- the raft on the Mere
def raft():
    for i in range(9):
        y = -1.3 + i*.325; log((-3.0-rnd.uniform(0, .25), y, .14), (3.0+rnd.uniform(0, .25), y, .14), .17, .155, 8)
    for x in (-2.3, 0, 2.3):            # cross beams, tied to each log
        kit.beam((x, -1.5, .34), (x, 1.5, .34), .14, .1, 'wood', t=tone())
        for i in range(0, 9, 2): y = -1.3 + i*.325; tube('cord', [(x-.1, y, .26), (x-.04, y, .41), (x+.04, y, .41), (x+.1, y, .26)], .028, 4)
    tube('dwood', [(0, 0, .2), (0, 0, 4.15)], [.095, .06], 8)
    for i in range(6):                  # the sail of reed slats, which stands out in the wind
        z0, z1 = 1.14 + i*.43, 1.14 + (i+1)*.43; bow = lambda k: .14 + math.sin(k/6*PI)*.24
        for y0, y1 in ((-1.18, -.4), (-.4, .4), (.4, 1.18)):
            q = [V((bow(i), y0, z0)), V((bow(i), y1, z0)), V((bow(i+1), y1, z1)), V((bow(i+1), y0, z1))]; t = tone(.86, 1)
            for f in ((q[0], q[1], q[2]), (q[0], q[2], q[3])): kit.face('slats', f, t, along=(0, 1, 0)); kit.face('slats', [p - V((.012, 0, 0)) for p in f[::-1]], tone(.7, .85), along=(0, 1, 0))
    for z in (1.14, 3.72): tube('dwood', [(.14, -1.27, z), (.14, 1.27, z)], .045, 7)
    for y in (-1.15, 1.15): tube('cord', [(0, 0, 4.05), (.14, y, 3.72)], .014, 4); tube('cord', [(.14, y, 1.14), (-1.4, y*.9, .4)], .014, 4)
    for x in (-3.0,):                   # the post and the long oar at the back
        tube('dwood', [(-2.75, .55, .3), (-2.75, .55, .95)], .06, 7)
        tube('dwood', [(-2.0, .45, 1.15), (-4.1, .75, -.02)], .038, 6)
        kit.beam((-3.65, .685, .22), (-4.3, .78, -.13), .34, .04, 'wood', up=(0, 0, 1), t=tone())
    before = set(kit.PARTS); kit.part('load')
    standing('sack', .33, .55)
    kit.PARTS['load'] = [([(a+1.8, b, c) for a, b, c in pts], uv, m, t) for pts, uv, m, t in kit.PARTS['load']]
    kit.part('')

# ---------- the boat that people pull up a river
def towed():
    rows = ((-2.75, .34, .42, .86), (-2.3, .68, .16, .72), (-1.5, .86, .05, .65), (0, .9, .03, .63), (1.5, .86, .05, .65), (2.35, .6, .22, .74), (2.9, .2, .52, .95))
    sec = lambda x, w, b, e: [V((x, -w, e)), V((x, -w*.95, b+(e-b)*.45)), V((x, -w*.72, b)), V((x, 0, b-.02)), V((x, w*.72, b)), V((x, w*.95, b+(e-b)*.45)), V((x, w, e))]
    S = [sec(*r) for r in rows]
    for i in range(len(S)-1):           # the planks, outside and inside
        for j in range(6):
            q = [S[i][j], S[i][j+1], S[i+1][j+1], S[i+1][j]]; t = tone(.76, 1.)
            inner = [p + (V((p.x, 0, 1.1)) - p).normalized()*.05 for p in q]
            for f in ((0, 3, 2), (0, 2, 1)): kit.face('wood', [q[k] for k in f], t, along=(1, 0, 0), u0=i*.8)
            t = tone(.6, .82)
            for f in ((0, 1, 2), (0, 2, 3)): kit.face('wood', [inner[k] for k in f], t, along=(1, 0, 0), u0=i*.8)
    for j in (0, 6):
        tube('dwood', [s[j] for s in S], .065, 6)
    for end in (S[0], S[-1]):
        c = sum(end, V((0, 0, 0)))/len(end)
        for j in range(6):
            f = [end[j], end[j+1], c]; f = f if end is S[0] else f[::-1]; kit.face('wood', f, tone(.7, .9)); kit.face('wood', [p + V((.01 if end is S[0] else -.01, 0, 0)) for p in f[::-1]], tone(.6, .8))
        kit.face('wood', [end[0], end[6], c] if end is S[-1] else [end[6], end[0], c], tone(.8, 1))
        tube('dwood', [end[3] + V((0, 0, -.03)), end[3].lerp(c, .6), c + V((0, 0, .32))], .07, 6)
    for i in range(-3, 4): kit.beam((-2.2, i*.17, .2+abs(i)*.012), (2.2, i*.17, .2+abs(i)*.012), .165, .05, 'dwood', t=tone(.8, 1))
    for x in (-2.0, 2.2):
        w = np.interp(x, [r[0] for r in rows], [r[1] for r in rows]); kit.beam((x, -w, .66), (x, w, .66), .2, .06, 'wood')
    tube('dwood', [(1.2, 0, .2), (1.2, 0, 1.65)], .065, 8)                           # the post for the tow line
    tube('cord', [*ring((1.2, 0, 1.52), (1, 0, 0), (0, 1, 0), .075, .075, 8), ring((1.2, 0, 1.52), (1, 0, 0), (0, 1, 0), .075, .075, 8)[0]], .022, 4, caps=False)
    tube('dwood', [(-1.7, .3, 1.3), (-3.0, 1.0, -.15)], .035, 6); kit.beam((-2.72, .85, .16), (-3.25, 1.14, -.4), .24, .04, 'wood', t=tone())
    tube('cord', [(1.25, 0, 1.52), (3.4, .5, 1.25), (5.0, 1.2, 1.18)], .022, 5)
    kit.part('load'); standing('sack', .23, .55, (-1.1, -.6, -.1, .4), .24); kit.part('')

# ---------- the fast reed boat of the guard
# x, half width, height of the keel, height of the edge
HULL = ((-3.15, .04, .78, .96), (-2.75, .2, .34, .68), (-2.0, .46, .1, .52), (-1.0, .58, .03, .47), (0, .61, .02, .46), (1.0, .57, .04, .48), (2.0, .42, .11, .56), (2.75, .24, .34, .76), (3.15, .1, .68, 1.08), (3.34, .035, 1.08, 1.4))

def boat():
    X = [r[0] for r in HULL]
    def line(a):                        # a line along the hull. a: 0 at the keel, 1 at the edge
        return [(x, w*math.sin(a*PI/2), k + (e-k)*(1-math.cos(a*PI/2))) for x, w, k, e in HULL]
    mirror = lambda L: [(x, -y, z) for x, y, z in L]
    thick = lambda r: [r*(.35 if i in (0, len(HULL)-1) else .7 if i in (1, len(HULL)-2) else 1) for i in range(len(HULL))]
    tube('reed', line(0), thick(.14), 7, .008, (1, 0, 0))
    for a, r in ((.36, .135), (.64, .125), (.9, .11), (1.06, .125)):       # bundles of reed from the keel to the edge
        for L in (line(a), mirror(line(a))):
            tube('reed', L, thick(r), 7, .008, (1, 0, 0), (.8 if a == .9 else .9, 1.))
    for i in range(1, len(HULL)-1):     # the cords that hold the bundles together
        for x, w, k, e in (HULL[i],) if i in (1, len(HULL)-2) else (HULL[i], tuple((p+q)/2 for p, q in zip(HULL[i], HULL[i+1]))):
            if x > 2.9: continue
            pts = [(x, w*math.sin(a*PI/2)*1.0, k + (e-k)*(1-math.cos(a*PI/2))) for a in (0, .36, .64, .9, 1.06)]
            r = (.14, .135, .125, .11, .125)
            out = [V((x, y + math.sin(j*PI/8)*r[j], z - math.cos(j*PI/8)*r[j] + (0 if j < 4 else r[j]*.75))) for j, (x, y, z) in enumerate(pts)]
            full = [V((p.x, -p.y, p.z)) for p in out[::-1]] + out[1:]
            tube('cord', full, .017, 4, caps=False)
    for x0, x1 in ((-2.2, -1.1), (-1.1, 0), (0, 1.1), (1.1, 2.2)):      # a floor of planks
        for y in (-.16, 0, .16): kit.beam((x0+.01, y, .24), (x1-.01, y, .24), .152, .045, 'wood', t=tone(.74, .96))
    for x in (-1.6, -.4, .8, 1.95):     # seats
        w = np.interp(x, X, [r[1] for r in HULL]); z = np.interp(x, X, [r[3] for r in HULL])
        kit.beam((x, -w-.02, z+.06), (x, w+.02, z+.06), .2, .055, 'wood', up=(0, 0, 1))
    for x, s in ((-1.35, 1), (.05, -1), (1.35, 1)):                     # paddles that lie over the seats
        a = V((x-.55, s*.16, .6)); b = V((x+.6, s*.3, .6)); d = (b-a).normalized(); side = d.cross(V((0, 0, 1))).normalized()
        tube('dwood', [a, b], .025, 6)
        pts = [b, b+d*.14+side*.1, b+d*.52+side*.08, b+d*.62, b+d*.52-side*.08, b+d*.14-side*.1]
        top = [p+V((0, 0, .018)) for p in pts]; low = [p-V((0, 0, .018)) for p in pts]
        kit.face('wood', top[::-1] if s < 0 else top[::-1], tone(), along=d)
        kit.face('wood', low, tone(.7, .85), along=d)
        for i in range(6): j = (i+1) % 6; kit.face('wood', (low[j], low[i], top[i], top[j]), tone(.75, .9), along=d)

# ---------- the tent of a lord or a knight, with the banner
def tent():
    n = 10; R = 1.75
    flat = lambda r, z, i, out=0.: V((math.cos(i/n*math.tau)*(r+out), math.sin(i/n*math.tau)*(r+out), z))
    for i in range(n):                  # the door is the side that looks toward +x
        a, b = i - .5, i + .5
        A, B = flat(R, 0, a, .06), flat(R, 0, b, .06); C, D = flat(R*.94, 1.05, b), flat(R*.94, 1.05, a)
        t = tone(.86, 1)
        if i == 0:
            kit.face('dwood', [A*.72, B*.72, V((C.x*.72, C.y*.72, C.z)), V((D.x*.72, D.y*.72, D.z))], (.32, .28, .25))
            mid = (C+D)/2
            for p, q, s in ((A, D, 1), (B, C, -1)):      # the two door cloths, tied to the sides
                tie = p.lerp(q, .45) + V((.14, -s*.04, 0)); low = p + V((.16, -s*.06, 0))
                for f in ((p, low, tie), (p, tie, q), (q, tie, mid)):
                    kit.face('canvas', f if s > 0 else f[::-1], tone(.8, .95))
                tube('cord', [q + V((.03, 0, -.5)), tie + V((.04, -s*.05, 0)), q + V((.03, 0, -.62))], .016, 4)
        else:
            M = (A+B+C+D)/4; M -= V((M.x, M.y, 0)).normalized()*.04
            for f in ((A, B, M), (B, C, M), (C, D, M), (D, A, M)): kit.face('canvas', f, tone(.86, 1))
        # the roof: it hangs a little between the seams, and a short edge hangs over the wall
        E, F = flat(R*.94, 1.05, a, .16), flat(R*.94, 1.05, b, .16); G = (E+F)/2*.6 + V((0, 0, 1.72*.4 + .0)) ; G.z = 1.6; T0, T1 = flat(.07, 2.5, a), flat(.07, 2.5, b)
        MG = V((G.x*.96, G.y*.96, G.z))
        for f in ((E, F, MG), (F, T1, MG), (T1, T0, MG), (T0, E, MG)): kit.face('canvas', f, t if rnd.random() < .5 else tone(.86, 1))
        H, I = E + V((0, 0, -.2)), F + V((0, 0, -.2)); P = (E+F)/2 + V((0, 0, -.27))
        for f in ((E, H, P), (E, P, F), (F, P, I)): kit.face('canvas', f, tone(.76, .9)); kit.face('canvas', [q*.994 for q in f[::-1]], tone(.5, .6))
        tube('cord', [E, T0], .018, 4, caps=False)
        g = flat(R+.95, .06, a)
        tube('cord', [E, g], .011, 4, caps=False)
        tube('dwood', [g + V((0, 0, -.06)), g*1.02 + V((0, 0, .14))], .03, 5)
    for i in range(n):                  # the top
        kit.face('canvas', [flat(.07, 2.5, i-.5), flat(.07, 2.5, i+.5), V((0, 0, 2.56))], tone(.8, .9))
    tube('dwood', [(0, 0, 2.45), (0, 0, 2.86)], .035, 6)
    # the banner on its own pole
    x, y = .55, 2.35
    tube('dwood', [(x, y, 0), (x, y, 3.4)], .042, 7)
    tube('dwood', [(x, y-.05, 3.34), (x, y+.92, 3.34)], .03, 6)
    rows = [(3.31, 0.), (2.98, .05), (2.62, -.02), (2.34, .04)]
    for (z0, w0), (z1, w1) in zip(rows, rows[1:]):
        for k in range(3):
            def p(z, w, k): return V((x + w*(1 if k % 2 else -1), y + .07 + k*.27, z + (-.16 if z == 2.34 and k in (1, 2) else 0)))
            q = [p(z1, w1, k), p(z1, w1, k+1), p(z0, w0, k+1), p(z0, w0, k)]
            t = tone(.82, 1)
            for f in ((q[0], q[1], q[2]), (q[0], q[2], q[3])): kit.face('red', f, t); kit.face('red', [v - V((.008, 0, 0)) for v in f[::-1]], t)

WOOD = ('wood', 'dwood', 'iron', 'cord', 'red', 'weave')
USES = {'grain': ('sack', 'weave', 'grain'), 'ore': ('weave', 'ore'), 'wood': ('bark', 'end'), 'stones': ('leather', 'gem'), 'salt': ('salt', 'linen', 'mat'),
        'moss': ('moss', 'mat'), 'bulbs': ('root', 'moss'), 'beans': ('sack', 'bean'), 'fungus': ('brown', 'stem'), 'firewood': ('bark', 'split'),
        'linen': ('linen', 'clay', 'leather'), 'fish': ('fish', 'weave', 'linen'), 'charcoal': ('sack', 'coal', 'weave'), 'spices': ('clay', 'leather')}
MODELS = {
    **{f'carts-{g}': (lambda g=g: carts(g), WOOD + USES[g]) for g in LOADS},
    'carts-house-goods': (house_goods, WOOD[:-1] + ('sack', 'linen', 'clay', 'leather')),
    'raft': (raft, ('bark', 'end', 'wood', 'dwood', 'cord', 'slats', 'sack')),
    'boat-towed': (towed, ('wood', 'dwood', 'cord', 'sack')),
    'boat-guard': (boat, ('reed', 'cord', 'wood', 'dwood')),
    'tent-army': (tent, ('canvas', 'dwood', 'cord', 'red')),
}

if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True)
    for name, (make, bands) in MODELS.items():
        if sys.argv[2:] and name not in sys.argv[2:]: continue
        img = kit.start(7, tuple(dict.fromkeys(bands))); kit.GLOW.clear(); make()
        for p in [p for p, F in kit.PARTS.items() if not F]: del kit.PARTS[p]
        kit.save(f'{out}/{name}.glb', img)
