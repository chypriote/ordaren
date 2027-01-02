# Makes the painted market stalls: python3 build.py <out folder> (needs pip install bpy numpy scipy pillow).
# A stall is a shape (a roof and a counter) with goods on it. Both are parts of one file, and stalls.js puts them
# together. The paint of the goods and the paint tools come from the painted carts. Then shrink the file with
# ../buildings/picture/shrink.py. Meters, z up. The front of a stall looks toward -y.
import importlib.util, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('carts', os.path.join(HERE, '../caravans-picture/build.py'))
G = importlib.util.module_from_spec(spec); spec.loader.exec_module(G)
kit, V, np, rnd, tone, tube = G.kit, G.V, G.np, G.rnd, G.tone, G.tube

kit.DEN = 92                            # a stall is larger than a sack on a cart, and people see it from the street

def dyed(color, light=1.):
    'the weave of undyed cloth in the dye of a land'
    def make():
        im, rep = G.picture('characters/plain/undyed', .8)()
        grey = im.mean(2, keepdims=True)
        return np.clip(grey/grey.mean()*kit.hexc(color)*light, 0, 1), rep
    return make

flat = lambda color: (lambda: kit.even(color, .25))
kit.MAKE.update(
    green=dyed('#567737', 1.08), orange=dyed('#bd6a33', 1.08), rust=dyed('#8f4426', 1.1),
    reed=G.picture('travel/reed-bundle', 1.2), bark=G.picture('travel/bark', .6, 1.15),
    orzina=flat('#d29d58'), debru=flat('#a86145'), cacino=flat('#e7d8a6'), bean=flat('#969d89'), fish=flat('#9d9a91'), bread=flat('#a97138'),
    lit=flat('#ffbe55'), salt=flat('#f3f0e6'), moss=flat('#567737'), root=flat('#e7d8a6'), clay=flat('#a86145'), coal=flat('#2b2724'),
    iron=flat('#4b4b4d'), mebrun=flat('#562c18'), sazur=flat('#3887a8'), end=flat('#bb8e5c'), red=flat('#8d2323'),
    lavarock=lambda: kit.rock('#57514b'), lavacut=lambda: kit.rock('#6d6660'))
kit.MAKE['brown'] = kit.MAKE['grain'] = kit.MAKE['orzina']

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

def lash(p, r=.095):
    c = V(p); loop = G.ring(c, (1, 0, 0), (0, 1, 0), r, r, 6); tube('cord', loop + [loop[0]], .028, 3, caps=False)

def table(y, w, d, top, n=4):
    for i in range(n):
        q = y - d/2 + d*(i+.5)/n; kit.beam((-w/2, q, top), (w/2 + rnd.uniform(-.04, .04), q, top), d/n - .012, .07, 'wood', t=tone(.8, 1))
    for x in (-w/2+.22, w/2-.22):
        kit.beam((x, y-d/2, top-.08), (x, y+d/2, top-.08), .09, .09, 'dwood')
        for s in (-1, 1): kit.beam((x, y+s*(d/2-.04), 0), (x, y+s*(d/2-.14), top-.08), .09, .09, 'dwood')

def posts(front, back, x=1.85):
    for s in (-1, 1):
        for y, z in (front, back): post(s*x, y, z + .06); lash((s*x, y, z - .02))
    for y, z in (front, back): tube('dwood', [(-x-.12, y, z), (x+.12, y, z)], .055, 5)

# ---------- the shapes. The counter is at the front, and its height is in stalls.js
def linen_roof():                       # Varagne: linen in the green of the land
    posts((-1.35, 2.25), (1.1, 2.85))
    awning('green', -2.15, 2.15, (-1.65, 2.22), (1.3, 2.96))
    table(-.75, 3.5, .95, .92)
    G.sack((-1.0, .35, 0), .8, .3, .4); G.pillow('sack', (.9, .35, .17), .42, .26, .18, .2)

def straw_roof():                       # Varagne: the straw of the grain
    posts((-1.25, 2.2), (1.0, 2.2))
    for a, b, c, d in (((-2.25, -1.7, 2.12), (2.25, -1.7, 2.12), (1.5, -.1, 3.2), (-1.5, -.1, 3.2)), ((2.25, 1.45, 2.12), (-2.25, 1.45, 2.12), (-1.5, -.1, 3.2), (1.5, -.1, 3.2)),
                       ((-2.25, 1.45, 2.12), (-2.25, -1.7, 2.12), (-1.5, -.1, 3.2), None), ((2.25, -1.7, 2.12), (2.25, 1.45, 2.12), (1.5, -.1, 3.2), None)):
        f = [V(p) for p in (a, b, c, d) if p]
        kit.face('reed', f, tone(.9, 1), along=(0, 0, 1) if not d else V(b) - V(a)); kit.face('reed', [p - V((0, 0, .05)) for p in f[::-1]], tone(.5, .65))
        A, B = f[0], f[1]; n = 11
        for i in range(n):              # the loose ends of the straw
            p, q = A.lerp(B, i/n), A.lerp(B, (i+1)/n); out = V(((p.x+q.x)*.012, (p.y+q.y)*.012, -.24 - rnd.uniform(0, .12)))
            kit.face('reed', [p, (p+q)/2 + out, q], tone(.75, .95), along=(0, 0, 1)); kit.face('reed', [q, (p+q)/2 + out, p], tone(.55, .7), along=(0, 0, 1))
    tube('dwood', [(-1.55, -.1, 3.22), (1.55, -.1, 3.22)], .07, 5)
    table(-.75, 3.5, .95, .88)
    G.basket(1.3, .35, 0, .5, 'orzina', .32)

def lava_counter(y, w, d, top):
    h = (top-.12)/3
    for x in (-w/2+.3, 0, w/2-.3):
        for k in range(3): kit.box('lavarock', (x + rnd.uniform(-.03, .03), y, k*h), (.52 - k*.02 + rnd.uniform(-.03, .03), d*.86, h-.012), kit.Matrix.Rotation(rnd.uniform(-.07, .07), 3, 'Z'), tone(.8, 1), skip=('bottom',))
    for x0, x1 in ((-w/2, -w/6), (-w/6, w/6), (w/6, w/2)):
        kit.box('lavacut', ((x0+x1)/2, y + rnd.uniform(-.02, .02), top-.12), (x1-x0-.015, d, .12 + rnd.uniform(-.008, .008)), t=tone(.86, 1))

def stone_counter():                    # Neresol: little wood, much lava
    lava_counter(-.75, 3.5, 1.0, .9)
    for x in (-1.9, 1.9): post(x, .75, 2.95); lash((x, .75, 2.78))
    tube('dwood', [(-2.02, .75, 2.82), (2.02, .75, 2.82)], .055, 5)
    awning('orange', -1.85, 1.85, (-1.25, 2.12), (.75, 2.84), .22, 5, .2)
    for x in (-1.85, 1.85):             # cords hold the front edge down to the ground
        tube('cord', [(x, -1.25, 2.1), (x*1.2, -1.75, 0)], .016, 3)
        kit.box('lavarock', (x*1.2, -1.75, 0), (.24, .24, .16), t=tone(.8, 1), skip=('bottom',))
    G.jar(1.15, .35, 0, .28, .72)

def reed_roof():                        # Tranelle on the water: mats of reed
    posts((-1.3, 2.2), (1.15, 2.6))
    for i in range(4):                  # four mats, one over the edge of the next
        x0 = -2.12 + i*1.06 - .05; x1 = x0 + 1.14; lift = .03 + (i % 2)*.035; dy = rnd.uniform(-.06, .06)
        q = [V((x0, -1.62+dy, 2.12+lift)), V((x1, -1.62+dy, 2.12+lift)), V((x1, 1.42+dy, 2.66+lift)), V((x0, 1.42+dy, 2.66+lift))]
        kit.face('mat', q, tone(.86, 1), along=(1, 0, 0)); kit.face('mat', [p - V((0, 0, .04)) for p in q[::-1]], tone(.55, .7), along=(1, 0, 0))
        for a, b in ((q[0], q[1]), (q[1], q[2]), (q[3], q[0])): tube('cord', [a, b], .022, 3)
    for y, z in ((-1.0, 2.27), (.8, 2.59)): tube('dwood', [(-2.2, y, z), (2.2, y, z)], .03, 4)   # the sticks that hold the mats down
    for s in (-1, 1): awning('rust', s*1.9-.24, s*1.9+.24, (-1.4, 2.06), (-1.34, 2.14), 0, 1, .75)
    table(-.75, 3.5, .95, .82)
    G.basket(-1.1, .35, 0, .55, 'fish', .34)

def bark_roof():                        # Tranelle on dry ground: bark, on trestles
    posts((-1.2, 2.15), (1.05, 2.65))
    for row, (y0, y1, z0, z1) in enumerate(((-1.6, .05, 2.14, 2.52), (-.15, 1.4, 2.45, 2.8))):
        x = -2.15
        while x < 2.1:
            w = min(rnd.uniform(.5, .85), 2.18 - x); dy = rnd.uniform(-.09, .09); l = rnd.uniform(0, .04)
            q = [V((x-.03, y0+dy, z0+l)), V((x+w+.03, y0+dy, z0+l)), V((x+w, y1+dy, z1+l)), V((x, y1+dy, z1+l))]
            m = (q[0] + q[2])/2 + V((0, 0, .09))    # a piece of bark keeps the round of the trunk
            for a, b, c in ((q[0], q[1], m), (q[1], q[2], m), (q[2], q[3], m), (q[3], q[0], m)):
                kit.face('bark', [a, b, c], tone(.8, 1), along=(0, 1, 0), u0=x*3); kit.face('bark', [p - V((0, 0, .035)) for p in (c, b, a)], tone(.55, .7), along=(0, 1, 0))
            x += w
    for i in range(3):                  # the top of the counter, on two trestles
        q = -1.06 + i*.31; kit.beam((-1.75, q, .84), (1.75, q, .84), .298, .08, 'wood', t=tone(.8, 1))
    for x in (-1.25, 1.25):
        kit.beam((x, -1.2, .76), (x, -.3, .76), .12, .1, 'dwood')
        for y in (-1.12, -.38):
            for s in (-1, 1): kit.beam((x+s*.34, y, 0), (x+s*.04, y, .74), .09, .09, 'dwood')
    for k, (x, z) in enumerate(((.75, .12), (1.03, .12), (.89, .34))): G.log((x, .1, z), (x+.02, .75, z), .12, .11, 7)

def lean_to():                          # all lands: two tall posts, and a cloth that no dye has touched
    for x in (-1.85, 1.85):
        post(x, .65, 2.6); lash((x, .65, 2.46))
        tube('cord', [(x, .65, 2.46), (x*1.15, 1.7, 0)], .016, 3)
    tube('dwood', [(-2.0, .65, 2.5), (2.0, .65, 2.5)], .055, 5)
    for x in (-1.85, 1.85): post(x, -1.5, 1.72, .06)
    tube('dwood', [(-1.95, -1.5, 1.68), (1.95, -1.5, 1.68)], .04, 4)
    awning('linen', -1.9, 1.9, (-1.55, 1.69), (.7, 2.52), .14, 4, .14)
    table(-.75, 3.4, .95, .66, 3)
    G.sack((1.25, .35, 0), .7, .27, 1.1)

def mat_stall():                        # all lands: goods on a mat on the ground
    for i in range(3):
        x0 = -1.75 + i*1.17; kit.box('mat', (x0+.585, -.4 + rnd.uniform(-.05, .05), 0), (1.16, 1.35, .035 + i % 2*.006), t=tone(.82, 1), skip=('bottom',))
    for x in (-1.75, 1.75): tube('cord', [(x, -1.08, .04), (x, .28, .04)], .03, 3)
    G.pillow('sack', (.2, .65, .17), .46, .27, .18, .1); G.basket(-1.2, .68, 0, .3, 'root', .25)

def hand_cart():                        # a trader who moves on sells from the cart
    whole = kit.part; kit.part = lambda name: None      # the wheels stay part of the stall
    for s in (-1, 1): G.wheel(f'w{s}', s*.72)
    kit.part = whole
    tube('iron', [(0, -.72, .74), (0, .72, .74)], .045, 6)
    for i in range(5): y = -.46 + i*.23; kit.beam((-1.05, y, .9), (1.05 + rnd.uniform(-.03, .03), y, .9), .222, .08, 'wood', t=tone(.8, 1))
    for y in (-.4, .4): tube('dwood', [(-1.0, y, .82), (.9, y, .82), (1.55, y, .74), (2.15, y*.92, .55)], [.065, .065, .055, .042], 5)
    kit.beam((2.05, -.46, .57), (2.05, .46, .57), .08, .08, 'dwood')
    for y in (-.54, .54):
        for x in (-.98, 0, .98): kit.beam((x, y, .86), (x, y, 1.12), .065, .065, 'dwood', up=(0, 1, 0))
    kit.beam((-1.03, .55, 1.1), (1.03, .55, 1.1), .04, .13, 'wood', t=tone(.8, 1))
    for y in (-.36, .36): tube('dwood', [(1.5, y, .74), (1.55, y, 0)], .045, 5)      # the legs on which the cart rests

def lamp():
    'an oil lamp in a cage, on its own pole'
    post(0, 0, 2.55, .06); tube('dwood', [(0, 0, 2.5), (.42, 0, 2.55)], .035, 5)
    x, z = .42, 2.02
    tube('iron', [(x, 0, z+.42), (x, 0, 2.54)], .012, 3)
    for q in (0, .34): loop = G.ring((x, 0, z+q), (1, 0, 0), (0, 1, 0), .16, .16, 8); tube('iron', loop + [loop[0]], .016, 3, caps=False)
    for i in range(8):
        a = i/8*math.tau; tube('iron', [(x+math.cos(a)*.16, math.sin(a)*.16, z), (x+math.cos(a)*.16, math.sin(a)*.16, z+.34)], .011, 3, caps=False)
    G.skin('iron', [G.ring((x, 0, z+q), (1, 0, 0), (0, 1, 0), r, r, 8) for q, r in ((.34, .17), (.44, .03))], cap1=True)
    kit.part('lamp light')
    G.lump('lit', (x, 0, z+.16), (.085, .085, .12), (.92, 1.))

# ---------- the goods. Each set lies on a floor at z = 0, about 1.5 m wide and .8 m deep
def grain(kind):
    'a grain in a sack, and the same grain in two baskets'
    def make():
        G.sack((-.48, .06, 0), .56, .25, rnd.uniform(-1, 1))
        rows = [G.ring((-.48, .06, .5+q), (1, 0, 0), (0, 1, 0), r, r, 8) for q, r in ((0, .15), (.09, .03))]
        G.skin(kind, rows, cap1=True)
        G.basket(.06, -.18, 0, .24, kind, .25); G.basket(.48, .12, 0, .3, kind, .25)
    return make

def linen_and_oil():
    for y, h in ((-.24, .11), (.05, .11), (-.1, .31)): G.bolt((-.7, y, h), (.15, y + rnd.uniform(-.04, .04), h), .115)
    for x, y, r, h in ((.38, .05, .16, .4), (.62, -.24, .13, .32), (.68, .18, .11, .26)): G.jar(x, y, 0, r, h)

def salt():
    for x, y, z, turn in ((-.5, -.1, 0, .1), (-.16, .1, 0, -.15), (-.34, -.02, .17, .4)): G.block(x, y, z, .34, .24, .17, turn)
    G.basket(.4, -.02, 0, .26, 'salt', .3)

def fish():
    G.basket(-.45, .04, 0, .26, 'fish', .3)
    for i in range(6): G.fish((.05 + i*.13, -.05 + rnd.uniform(-.05, .05), .04), math.pi/2 + rnd.uniform(-.25, .25), .21)

def loaf(x, y, z, r, turn):
    G.skin('bread', [G.ring((x, y, z+q*r), (math.cos(turn), math.sin(turn), 0), (-math.sin(turn), math.cos(turn), 0), r*w*1.25, r*w, 7) for q, w in ((0, .82), (.28, 1.), (.55, .72), (.68, .22))], None, r*.04, (.82, 1.), cap0=True, cap1=True)

def bread():
    G.mats(0, 'weave', 1.35, .72)
    for x, y, r in ((-.45, -.16, .17), (-.08, -.06, .16), (-.3, .18, .18), (.16, .17, .15), (.3, -.17, .15), (.5, .1, .16)): loaf(x, y, .03, r, rnd.uniform(0, 3))
    loaf(-.2, 0, .14, .15, 1.)

def metal(kind):
    'bars of metal, in crossed rows'
    def make():
        for cx, high in ((-.38, 4), (.3, 3)):
            for k in range(high):
                for j in range(3):
                    d = -.14 + j*.14
                    at, size = ((cx, d, k*.075), (.4, .11, .07)) if k % 2 == 0 else ((cx+d, 0, k*.075), (.11, .4, .07))
                    kit.box(kind, at, size, kit.Matrix.Rotation(rnd.uniform(-.08, .08), 3, 'Z'), tone(.76, 1), skip=('bottom',))
    return make

def sazur():
    'the blue stone of the folded mountains'
    G.basket(-.4, .02, 0, .22, 'sazur', .3)
    for x, y, r in ((.1, -.12, .14), (.4, .06, .17), (.18, .18, .1), (.6, -.16, .09)): G.lump('sazur', (x, y, r*.7), (r, r, r*.8))

def stones():
    'splinters of colored stone in trays'
    for x, kind in ((-.46, 'sazur'), (.04, 'red'), (.54, 'moss')):
        kit.box('dwood', (x, 0, 0), (.44, .56, .07), t=tone(), skip=('bottom',))
        for i in range(11): G.lump(kind, (x + rnd.uniform(-.15, .15), rnd.uniform(-.2, .2), .09), rnd.uniform(.028, .055))

def wood():
    for x, z in ((-.5, .12), (-.22, .12), (-.36, .35)): G.log((x, -.36, z), (x + .02, .34, z), .13, .12, 7)
    for i in range(16): G.stick((.12 + (i % 4)*.17 + rnd.uniform(-.02, .02), -.28, .06 + (i//4)*.11), (.12 + (i % 4)*.17, .24, .06 + (i//4)*.11), .075)

def open_sack(x, y, h, r, what, n=0):
    'a sack with its edge turned down, as the carts have it, with fewer beans: a stall shows only a few'
    rows = [G.ring((x, y, q*h), (1, 0, 0), (0, 1, 0), r*w, r*w, 9, .5) for q, w in ((0, .8), (.25, 1.08), (.7, 1.), (.92, .9), (1, 1.04), (.86, 1.12))]
    G.skin('sack', rows, (1, 0, 0), r*.05, (.82, 1.), cap0=True)
    G.lump(what, (x, y, h*.9), (r*.86, r*.86, .06)); G.beans((x, y, h*.94), r*.82, n)

def charcoal():
    open_sack(-.4, 0, .42, .25, 'coal')
    G.basket(.28, -.08, 0, .26, 'coal', .3)
    for i in range(5): G.lump('coal', (.62 + rnd.uniform(-.08, .08), .16 + rnd.uniform(-.1, .1), .05), rnd.uniform(.05, .08))

def spices():
    kit.box('dwood', (0, 0, 0), (1.3, .6, .08), t=tone(), skip=('bottom',))
    for x in (-.45, -.15, .15, .45):
        G.jar(x, rnd.uniform(-.12, .12), .08, .12, rnd.uniform(.24, .32))

def beans():
    open_sack(-.35, .02, .42, .24, 'bean', 8); open_sack(.22, -.04, .34, .22, 'bean', 8)

def bulbs():
    G.basket(-.35, .05, 0, .2, 'root', .3)
    for i in range(7): G.root((.12 + rnd.uniform(0, .5), rnd.uniform(-.2, .2), .07), rnd.uniform(0, math.tau))

SHAPES = {'linen-roof': linen_roof, 'straw-roof': straw_roof, 'stone-counter': stone_counter, 'reed-roof': reed_roof,
          'bark-roof': bark_roof, 'lean-to': lean_to, 'mat': mat_stall, 'hand-cart': hand_cart, 'lamp': lamp}
# the names of the columns of base/first-day/goods-of-places.csv, and the food of each land
GOODS = {'orzina': grain('orzina'), 'debru': grain('debru'), 'cacino': grain('cacino'), 'colored_stones': stones, 'salt': salt,
         'linen_and_oil': linen_and_oil, 'metal': metal('iron'), 'mebrun': metal('mebrun'), 'sazur': sazur, 'wood': wood,
         'dried_fish': fish, 'charcoal': charcoal, 'spices': spices, 'bread': bread, 'beans': beans, 'bulbs': bulbs}
BANDS = ('wood', 'dwood', 'cord', 'weave', 'sack', 'linen', 'leather', 'mat', 'reed', 'bark', 'split', 'green', 'orange', 'rust',
         'orzina', 'debru', 'cacino', 'bean', 'fish', 'bread', 'lit', 'salt', 'moss', 'root', 'clay', 'coal', 'iron', 'mebrun', 'sazur', 'end', 'red',
         'lavarock', 'lavacut')

if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True)
    img = kit.start(7, BANDS); kit.GLOW.clear()
    for name, make in [*SHAPES.items(), *((f'goods-{k}', v) for k, v in GOODS.items())]:
        kit.part(name); make()
        print(name, sum(len(p[0]) - 2 for p in kit.PARTS[name]), 'triangles')
    kit.GLOW['lamp light'] = '#ffbe55'
    for p in [p for p, F in kit.PARTS.items() if not F]: del kit.PARTS[p]
    kit.save(f'{out}/stalls.glb', img)
