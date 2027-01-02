# Makes the painted carts, boats and tents: python3 build.py <out folder> (needs pip install bpy numpy scipy pillow).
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
    wood=picture('characters/plain/wood', 1.7, 1.15), dwood=picture('characters/plain/wood', 1.4, .75), iron=picture('characters/plain/iron', 1., 1.15),
    sack=picture('travel/sackcloth', .7), reed=picture('travel/reed-bundle', 1.5), cord=picture('characters/tranelle-water/cord', .14),
    canvas=picture('characters/plain/undyed', 1.2), red=picture('characters/mirova/robe', .6))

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
def sack(c, h, r, turn, lean=(0, 0)):
    'a standing sack: a full belly, a tied neck and the loose end of the cloth'
    c = V(c); a = V((math.cos(turn), math.sin(turn), 0)); b = V((-a.y, a.x, 0)); top = V((lean[0], lean[1], 0))
    rows = ((0, .78, .66), (.07, 1.05, .9), (.34, 1.12, 1.), (.66, .98, .86), (.84, .66, .56), (.93, .3, .27), (1.0, .4, .22), (1.08, .55, .14))
    rings = [ring(c + V((0, 0, z*h)) + top*z*z, a, b, x*r, y*r, 9, .5) for z, x, y in rows]
    skin('sack', rings[:6], a, r*.06, (.86, 1.), cap0=True)
    skin('sack', rings[5:], a, r*.05, (.8, .95), cap1=True)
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

def cart():
    for s, name in ((-1, 'wheel right'), (1, 'wheel left')): wheel(name, s*.76)
    tube('iron', [(0, -.74, .74), (0, .74, .74)], .045, 8)
    for i in range(5):                  # the floor of the bed, five planks
        y = -.44 + i*.22; kit.beam((-1.04, y, .9), (1.02+rnd.uniform(-.02, .02), y, .9), .212, .07, 'wood', t=tone(.8, 1))
    for y in (-.4, .4):                 # the two long beams below, which go on as shafts
        tube('dwood', [(-1.0, y, .82), (.9, y, .82), (1.55, y, .9), (2.3, y*.92, 1.0)], [.065, .065, .055, .042], 6)
    kit.beam((2.16, -.5, .995), (2.16, .5, .995), .08, .08, 'dwood')                  # the bar that the puller pushes
    for x in (-.96, .96): kit.beam((x, -.56, .84), (x, .56, .84), .09, .08, 'dwood')
    for y in (-.54, .54):               # low sides: posts and two boards
        for x in (-.98, -.33, .33, .98): kit.beam((x, y, .84), (x, y*1.03, 1.27), .065, .065, 'dwood', up=(0, 1, 0))
        for z in (1.02, 1.18): kit.beam((-1.03, y*.93, z), (1.03, y*.93, z+rnd.uniform(-.01, .01)), .035, .11, 'wood', t=tone(.8, 1))
    for x in (-1.0,):                   # the board at the back
        for z in (1.02, 1.18): kit.beam((x, -.52, z), (x, .52, z), .035, .11, 'wood', t=tone(.8, 1))
    # the pull strap: a red band from the bar, which goes over a shoulder
    tube('red', [(2.18, .34, 1.01), (1.94, .24, .96), (1.72, .08, .9), (1.68, -.08, .9), (1.94, -.24, .96), (2.18, -.34, 1.01)], .026, 4)
    for x, y, h, r, turn, lean in ((-.68, -.24, .58, .23, .2, (-.02, -.03)), (-.66, .25, .52, .24, -.4, (-.05, .02)), (-.18, -.23, .54, .24, .9, (.02, -.04)),
                                   (-.14, .24, .6, .23, .1, (0, .03)), (.33, -.25, .5, .23, -.3, (.03, -.02)), (.36, .22, .56, .24, .6, (.02, .03)), (.78, -.02, .45, .22, 1.5, (.1, .02))):
        sack((x, y, .93), h, r, turn, lean)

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

MODELS = {
    'cart-grain': (cart, ('wood', 'dwood', 'iron', 'sack', 'cord', 'red')),
    'boat-guard': (boat, ('reed', 'cord', 'wood', 'dwood')),
    'tent-army': (tent, ('canvas', 'dwood', 'cord', 'red')),
}

if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True)
    for name, (make, bands) in MODELS.items():
        img = kit.start(7, bands); make(); kit.save(f'{out}/{name}.glb', img)
