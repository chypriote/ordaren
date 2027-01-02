# Makes the painted market stalls: python3 build.py <out folder> (needs pip install bpy numpy scipy pillow).
# The goods, the paint of the goods and the paint tools come from the painted carts. Then shrink the file with
# ../buildings/picture/shrink.py. Meters, z up. The front of a stall looks toward -y.
import importlib.util, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('carts', os.path.join(HERE, '../caravans-picture/build.py'))
G = importlib.util.module_from_spec(spec); spec.loader.exec_module(G)
kit, V, np, rnd, tone, tube = G.kit, G.V, G.np, G.rnd, G.tone, G.tube

kit.DEN = 112                           # a stall is larger than a sack on a cart, and people see it from the street

def dyed(color, light=1.):
    'the weave of undyed cloth in the dye of a land'
    def make():
        im, rep = G.picture('characters/plain/undyed', .8)()
        grey = im.mean(2, keepdims=True)
        return np.clip(grey/grey.mean()*kit.hexc(color)*light, 0, 1), rep
    return make

flat = lambda color: (lambda: kit.even(color, .5))
kit.MAKE.update(
    green=dyed('#567737', 1.08), orange=dyed('#bd6a33', 1.08), rust=dyed('#8f4426', 1.1),
    grain=flat('#d29d58'), bean=flat('#969d89'), fish=flat('#9d9a91'), brown=flat('#c3a785'), bread=flat('#a97138'), lit=flat('#ffbe55'),
    lavarock=lambda: kit.rock('#57514b'), lavacut=lambda: kit.rock('#6d6660'))

def both(mat, pts, shade=(.84, 1.)):
    'a thin sheet that you see from both sides'
    kit.face(mat, pts, tone(*shade)); kit.face(mat, [V(p) - V((0, 0, .015)) for p in pts[::-1]], tone(.55, .7))

def awning(mat, x0, x1, front, back, sag=.1, nx=5, flap=.28):
    'a cloth from a high edge at the back to a low edge at the front, with a short flap. front, back: (y, z)'
    rows = []
    for j, v in enumerate((0, .5, 1)):
        row = []
        for i in range(nx+1):
            u = i/nx; y = front[0] + (back[0]-front[0])*v; z = front[1] + (back[1]-front[1])*v
            z -= sag*math.sin(u*math.pi)*(1 if j == 1 else .45) + rnd.uniform(0, .04)
            row.append(V((x0 + (x1-x0)*u, y + rnd.uniform(-.03, .03), z)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(nx): both(mat, [a[i], a[i+1], b[i+1]]); both(mat, [a[i], b[i+1], b[i]])
    F = rows[0]
    for i in range(nx):
        mid = (F[i] + F[i+1])/2 + V((0, -.02, -flap))
        low = [p + V((0, -.01, -flap*.6)) for p in (F[i], F[i+1])]
        for f in ((F[i], low[0], mid), (F[i], mid, F[i+1]), (F[i+1], mid, low[1])): kit.face(mat, f, tone(.76, .92)); kit.face(mat, f[::-1], tone(.5, .65))

def post(x, y, h, r=.085):
    tube('dwood', [(x, y, 0), (x + rnd.uniform(-.03, .03), y + rnd.uniform(-.03, .03), h)], [r, r*.82], 7)

def lash(p, r=.1):
    for dz in (-.035, .035):
        c = V(p) + V((0, 0, dz)); loop = G.ring(c, (1, 0, 0), (0, 1, 0), r, r, 7); tube('cord', loop + [loop[0]], .018, 4, caps=False)

def table(y, w, d, top):
    for i in range(4):
        q = y - d/2 + d*(i+.5)/4; kit.beam((-w/2, q, top), (w/2 + rnd.uniform(-.04, .04), q, top), d/4 - .012, .07, 'wood', t=tone(.8, 1))
    for x in (-w/2+.22, w/2-.22):
        kit.beam((x, y-d/2, top-.08), (x, y+d/2, top-.08), .09, .09, 'dwood')
        for s in (-1, 1): kit.beam((x, y+s*(d/2-.04), 0), (x, y+s*(d/2-.14), top-.08), .09, .09, 'dwood')

def posts(front, back, x=1.85):
    for s in (-1, 1):
        for y, z in (front, back): post(s*x, y, z + .06); lash((s*x, y, z - .02))
    for y, z in (front, back): tube('dwood', [(-x-.12, y, z), (x+.12, y, z)], .055, 6)

# ---------- Varagne: linen in the green of the land
def linen_stall():
    posts((-1.35, 2.25), (1.1, 2.85))
    awning('green', -2.15, 2.15, (-1.65, 2.22), (1.3, 2.96))
    table(-.75, 3.5, .95, .92)
    z = .955
    for x in (-1.35, -.8): G.sack((x, -.68, z), .55, .24, rnd.uniform(-1, 1))
    G.basket(-.18, -.82, z, .24, 'grain', .24); G.basket(.35, -.62, z, .24, 'grain', .22)
    for k, (y, h) in enumerate(((-.95, .11), (-.68, .11), (-.82, .3))): G.bolt((.72, y, z+h), (1.6, y+rnd.uniform(-.04, .04), z+h), .115)
    G.sack((-1.0, .35, 0), .8, .3, .4); G.sack((-.4, .5, 0), .72, .28, -.3); G.pillow('sack', (.9, .35, .17), .42, .26, .18, .2)

# ---------- Neresol: a counter of lava stone, little wood, and a lamp for the evening
def lava_counter(y, w, d, top):
    h = (top-.12)/3
    for x in (-w/2+.3, 0, w/2-.3):
        for k in range(3): kit.box('lavarock', (x + rnd.uniform(-.03, .03), y, k*h), (.52 - k*.02 + rnd.uniform(-.03, .03), d*.86, h-.012), kit.Matrix.Rotation(rnd.uniform(-.07, .07), 3, 'Z'), tone(.8, 1))
    for x0, x1 in ((-w/2, -w/6), (-w/6, w/6), (w/6, w/2)):
        kit.box('lavacut', ((x0+x1)/2, y + rnd.uniform(-.02, .02), top-.12), (x1-x0-.015, d, .12 + rnd.uniform(-.008, .008)), t=tone(.86, 1))

def loaf(x, y, z, r, turn):
    G.skin('bread', [G.ring((x, y, z+q*r), (math.cos(turn), math.sin(turn), 0), (-math.sin(turn), math.cos(turn), 0), r*w*1.25, r*w, 8) for q, w in ((0, .82), (.28, 1.), (.55, .72), (.68, .22))], None, r*.04, (.82, 1.), cap0=True, cap1=True)

def stone_stall():
    lava_counter(-.75, 3.5, 1.0, .9)
    for x in (-1.9, 1.9): post(x, .75, 2.95); lash((x, .75, 2.78))
    tube('dwood', [(-2.02, .75, 2.82), (2.02, .75, 2.82)], .055, 6)
    awning('orange', -1.85, 1.85, (-1.25, 2.12), (.75, 2.84), .22, 5, .2)
    for x in (-1.85, 1.85):             # cords hold the front edge down to the ground
        tube('cord', [(x, -1.25, 2.1), (x*1.2, -1.75, 0)], .016, 4)
        kit.box('lavarock', (x*1.2, -1.75, 0), (.24, .24, .16), t=tone(.8, 1))
    z = .9
    for x in (-1.4, -.85): G.open_sack(x, -.75, z, .42, .22)
    for x, y, r in ((-.22, -.95, .17), (.16, -.86, .16), (-.05, -.6, .18), (.4, -.62, .15), (.52, -.95, .14)): loaf(x, y, z, r, rnd.uniform(0, 3))
    loaf(.1, -.78, z+.12, .14, 1.)
    for x, y, r, h in ((1.0, -.62, .17, .42), (1.35, -.9, .14, .34), (1.55, -.6, .12, .28)): G.jar(x, y, z, r, h)
    G.sack((-1.2, .3, 0), .76, .29, .2); G.jar(1.15, .35, 0, .28, .72)

def lamp():
    'an oil lamp in a cage, on its own pole'
    post(0, 0, 2.55, .06); tube('dwood', [(0, 0, 2.5), (.42, 0, 2.55)], .035, 5)
    x, z = .42, 2.02
    tube('iron', [(x, 0, z+.42), (x, 0, 2.54)], .012, 4)
    for q, r in ((0, .16), (.34, .16)): loop = G.ring((x, 0, z+q), (1, 0, 0), (0, 1, 0), r, r, 8); tube('iron', loop + [loop[0]], .016, 4, caps=False)
    for i in range(8):
        a = i/8*math.tau; tube('iron', [(x+math.cos(a)*.16, math.sin(a)*.16, z), (x+math.cos(a)*.16, math.sin(a)*.16, z+.34)], .011, 4, caps=False)
    G.skin('iron', [G.ring((x, 0, z+q), (1, 0, 0), (0, 1, 0), r, r, 8) for q, r in ((.34, .17), (.44, .03))], cap1=True)
    kit.part('lamp light')
    G.lump('lit', (x, 0, z+.16), (.085, .085, .12), (.92, 1.))

# ---------- Tranelle on the water: a roof of reed mats
def reed_stall():
    posts((-1.3, 2.2), (1.15, 2.6))
    for i in range(4):                  # four mats, one over the edge of the next
        x0 = -2.12 + i*1.06 - .05; x1 = x0 + 1.14; lift = .03 + (i % 2)*.035; dy = rnd.uniform(-.06, .06)
        q = [V((x0, -1.62+dy, 2.12+lift)), V((x1, -1.62+dy, 2.12+lift)), V((x1, 1.42+dy, 2.66+lift)), V((x0, 1.42+dy, 2.66+lift))]
        kit.face('mat', q, tone(.86, 1), along=(1, 0, 0)); kit.face('mat', [p - V((0, 0, .04)) for p in q[::-1]], tone(.55, .7), along=(1, 0, 0))
        for a, b in ((q[0], q[1]), (q[1], q[2]), (q[3], q[0])): tube('cord', [a, b], .022, 4)
    for y, z in ((-1.0, 2.27), (.8, 2.59)): tube('dwood', [(-2.2, y, z), (2.2, y, z)], .03, 5)   # the sticks that hold the mats down
    for s in (-1, 1): awning('rust', s*1.9-.24, s*1.9+.24, (-1.4, 2.06), (-1.34, 2.14), 0, 1, .75)
    table(-.75, 3.5, .95, .82)
    z = .855
    G.basket(-1.35, -.75, z, .26, 'fish', .3); G.basket(-.68, -.75, z, .26, 'fish', .3)
    for i in range(7): G.fish((.05 + i*.17, -.78 + rnd.uniform(-.05, .05), z+.06), math.pi/2 + rnd.uniform(-.25, .25), .22)
    G.basket(1.45, -.72, z, .28, 'salt', .24)
    G.basket(-1.1, .35, 0, .55, 'fish', .34); G.basket(.9, .3, 0, .5, 'moss', .32)

STALLS = {'linen-roof': linen_stall, 'stone-counter': stone_stall, 'lamp': lamp, 'reed-roof': reed_stall}
BANDS = ('wood', 'dwood', 'cord', 'weave', 'sack', 'linen', 'clay', 'leather', 'iron', 'mat', 'green', 'orange', 'rust',
         'grain', 'bean', 'fish', 'brown', 'bread', 'lit', 'salt', 'moss', 'lavarock', 'lavacut')

if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True)
    img = kit.start(7, BANDS); kit.GLOW.clear()
    for name, make in STALLS.items():
        kit.part(name); make()
    kit.GLOW['lamp light'] = '#ffbe55'
    for p in [p for p, F in kit.PARTS.items() if not F]: del kit.PARTS[p]
    kit.save(f'{out}/stalls.glb', img)
