# Parts and paint for the buildings. Meters, z up, front toward -y.
# One image holds bands of paint. Each band repeats along the image, so a building of any size has the same number of pixels for each meter.
# The tone of each facet is a vertex color, so each facet of the paint is a facet of the model.
import bpy, math, os, random
import numpy as np
from mathutils import Vector as V, Matrix
from PIL import Image
from scipy import ndimage
PI = math.pi; W, DEN, PAD = 2048, 102.4, 6           # the image is 20 m wide
COURSE = .32                            # height of a row of bricks
rnd = random.Random(4); R = np.random.default_rng(4)
lin = lambda c: np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
hexc = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)])/255
def noise(h, w, sy, sx, seed=None):
    a = ndimage.gaussian_filter(R.standard_normal((h, w)), (sy, sx), mode='wrap'); return a/(a.std()+1e-9)
# ---------- paint
ROWS = {}                               # (start, end, row) of each painted stone, and the height of a row, in meters
def stones(name, colors, rows, course, widths, joint=.74, light=1.14, split=.3, step=.06, rough=.02, shift=.3, worn=0):
    'rows of bricks or stones, each with its own tone, a dark joint and a light upper edge'
    h = round(rows*course*DEN); im = np.zeros((h, W, 3)); colors = [hexc(c) for c in colors]; ROWS[name] = course, rows, []
    for r in range(rows):
        cuts = [0.]
        while cuts[-1] < 19.6: cuts.append(cuts[-1] + rnd.choice(widths))
        cuts = np.array(cuts)*20/cuts[-1]; s = (r % 2)*shift
        for a, b in zip(cuts[:-1]+s, cuts[1:]+s):
            ROWS[name][2].append((a, b, r)); c = rnd.choice(colors)*rnd.uniform(1-step*1.3, 1+step); y0, y1 = round(r*course*DEN), round((r+1)*course*DEN)
            x = np.arange(round(a*DEN), round(b*DEN)); yy, xx = np.mgrid[y0:y1, 0:len(x)]; q = np.ones(yy.shape)[..., None]*c
            if rnd.random() < split:    # a second tone across the stone
                k = (xx/len(x) - rnd.uniform(.25, .75)) + (yy-y0)/(y1-y0)*rnd.choice((-.5, .5)) > 0; q[k] *= rnd.choice((1-step, 1+step))
            j = 2 if joint < .6 else 1; q[:j] *= joint; q[:, :j] *= joint+.05; q[-1:] *= light; q[-2:-1] *= 1+(light-1)*.45; q[:, -1:] *= 1+(light-1)*.5
            im[y0:y1, x % W] = q
    im = im*(1 + rough*noise(h, W, 1, 3) + rough*.9*noise(h, W, 6, 14))[..., None]
    if worn: wear(im, worn)
    return im, True
def wear(im, k=1):
    'the marks of the chisel, small holes, cracks and damp stains on stone'
    h = im.shape[0]; im *= (1 + k*(.035*noise(h, W, 1, 1.2) + .045*noise(h, W, 5, 7) + .045*noise(h, W, 24, 11)))[..., None]
    im[noise(h, W, 1.3, 1.6) > 2.2] *= 1-.22*k; im[noise(h, W, 1.2, 1.8) > 2.3] *= 1+.14*k
    for _ in range(round(.7*h)):
        x, y, a = rnd.uniform(0, W), rnd.uniform(0, h), rnd.uniform(0, math.tau)
        for _ in range(rnd.randint(8, 26)): im[int(y) % h, int(x) % W] *= 1-.24*k; a += rnd.uniform(-.4, .4); x += math.cos(a); y += math.sin(a)
def straw(colors, high=2.7, soft=4.2, rows=3):
    'straw in rows of bundles. The cut ends of a row lie on the row below it'
    h = round(high*DEN); C = h//rows; im = np.ones((h, W, 3)); colors = [hexc(c) for c in colors]; blend = noise(h, W, 50, 30); blend2 = np.clip(ndimage.gaussian_filter1d(R.standard_normal(W), 40, mode='wrap')*9, -1.5, 1.5)
    fine = .6*noise(h, W, 26, .8) + .5*noise(h, W, 45, 1.8) + .25*noise(h, W, 8, .7)
    for r in range(rows):               # r = 0 is the lowest row; the image goes up
        x = 0
        while x < W:
            w = min(rnd.randint(6, 22), W-x); w = W-x if W-x-w < 6 else w; m = blend[r*C, x] + rnd.uniform(-.3, .3); m = min(1, max(-1, m*.7)); c = colors[1] + (colors[2 if m > 0 else 0]-colors[1])*abs(m)
            low = r*C + round(9*blend2[x])+rnd.randint(-9, 9); top = (r+1)*C + 24; u = np.linspace(-1, 1, w); y = np.arange(low, top)
            b = np.ones((len(y), w, 1))*c*rnd.uniform(.96, 1.03)*(1 - .08*abs(u)**3)[None, :, None]; d = (y-low)[:, None, None]
            b *= np.where(d < 2, .8, np.where(d < 7, 1.09, 1)) ; b *= 1 - .17*np.clip((d-(C-22))/26, 0, 1); im[y % h, x:x+w] = b; x += w
    return np.clip(im*(1.1+.12*fine)[..., None], 0, 1), True
def even(c, high=2, grain=.03): h = round(high*DEN); return hexc(c)*(1 + grain*noise(h, W, 2, 4) + grain*noise(h, W, 9, 24))[..., None], 'fit'
def clay(c, high=3.2):
    'earth that hands put on a wall: smears, bits of straw and thin cracks'
    h = round(high*DEN); im = hexc(c)*(1 + .05*noise(h, W, 3, 11) + .055*noise(h, W, 13, 34) + .03*noise(h, W, 1, 1.5))[..., None]
    def line(x, y, a, n, k):
        for _ in range(n): im[int(y) % h, int(x) % W] *= k; x += math.cos(a); y += math.sin(a)
        return x, y
    for _ in range(2600): line(rnd.uniform(0, W), rnd.uniform(0, h), rnd.uniform(0, PI), rnd.randint(3, 9), rnd.choice((.8, .86, 1.16, 1.2)))
    for _ in range(46):                 # cracks
        x, y, a = rnd.uniform(0, W), rnd.uniform(0, h), rnd.uniform(0, math.tau)
        for _ in range(rnd.randint(3, 8)): a += rnd.uniform(-.8, .8); x, y = line(x, y, a, rnd.randint(6, 16), .7)
    return im, True
def rock(c, high=.85):
    'cut stone with the marks of the chisel, small holes and a few cracks'
    h = round(high*DEN); n = noise(h, W, 1, 1.2); im = hexc(c)*(1 + .035*n + .045*noise(h, W, 5, 7) + .035*noise(h, W, 16, 22))[..., None]
    im[noise(h, W, 1.3, 1.6) > 2.2] *= .78; im[noise(h, W, 1.2, 1.8) > 2.3] *= 1.14
    for _ in range(60):
        x, y, a = rnd.uniform(0, W), rnd.uniform(0, h), rnd.uniform(0, math.tau)
        for _ in range(rnd.randint(8, 26)): im[int(y) % h, int(x) % W] *= .76; a += rnd.uniform(-.4, .4); x += math.cos(a); y += math.sin(a)
    return im, 'fit'
def wood(c, flake=None):
    h = round(.5*DEN); n = .6*noise(h, W, 1.3, 50) + .5*noise(h, W, 3.5, 90) + .25*noise(h, W, .8, 16)
    im = hexc(c)*(1 + .15*n)[..., None]
    if flake: k = np.clip((noise(h, W, 1.5, 26) + .5*noise(h, W, 4, 8))*2.2 + .75, 0, 1)[..., None]; im = im*(1-k) + hexc(flake)*(1+.06*n)[..., None]*k
    im[:2] *= 1.3; im[2:3] *= 1.12; im[-2:] *= 1.22; return im, False
def plain(c, grain=.03, edge=1.25):
    h = round(.22*DEN); im = hexc(c)*(1 + grain*noise(h, W, 1.5, 2) + grain*noise(h, W, 5, 6))[..., None]; im[:2] *= edge; im[-2:] *= edge; return im, False
ARMS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../wiki/pictures/09-the-knight-orders-and-the-roads/%s-arms.webp')
SIGN = {}                               # width and height of a banner in the image
def banner_paint(name):
    w, h = SIGN[name] = (128, 190) if name == 'valmor' else (164, 400)
    w, h = w*2, h*2; yy, xx = np.mgrid[:h, :w]; u, v = (xx+.5)/w, (yy+.5)/h     # v goes up; twice the size, then smaller
    if name == 'valmor':
        im = np.ones((h, w, 3))*hexc('#4a2e6b'); x, y = u-.5, (v-.56)*h/w; im[np.minimum(abs(x-y*.84), abs(x+y*.84)) < .1] = hexc('#f3f0e6')*.93
    elif name in ('belisond', 'luctarond'):
        field, charge, other = dict(belisond=('#f2efe3', '#171616', '#7fb0d2'), luctarond=('#15263f', '#f2efe3', '#15263f'))[name]
        im = np.ones((h, w, 3))*hexc(field); im[v < .36] = hexc(other)
        A = np.array(Image.open(ARMS % name).convert('RGB').resize((600, 720), Image.LANCZOS)).astype(int)
        m = (A.max(2) < 90) if name == 'belisond' else (A.min(2) > 150); m = m[60:600, 50:550]; ys, xs = np.nonzero(m); m = m[ys.min():ys.max()+1, xs.min():xs.max()+1]; s = min(w*.86/m.shape[1], h*.56/m.shape[0]); W_, H_ = int(m.shape[1]*s), int(m.shape[0]*s)
        m = np.array(Image.fromarray((m*255).astype('u1')).resize((W_, H_), Image.LANCZOS))[::-1]/255; x0, y0 = (w-W_)//2, int(h*.64-H_/2); im[y0:y0+H_, x0:x0+W_] += (hexc(charge)-im[y0:y0+H_, x0:x0+W_])*m[..., None]
    else:
        field, charge, other = dict(severast=('#962822', '#e9d4a0', '#26221c'), nagarast=('#26221f', '#bec0c4', '#8d2323'), quintavorn=('#e7d8a6', '#171616', '#671521'))[name]
        im = np.ones((h, w, 3))*hexc(field); im[(v < .32) if name != 'quintavorn' else (v-.18 < (.64)*(u))] = hexc(other)
        A = np.array(Image.open(ARMS % name).convert('RGB').resize((600, 720), Image.LANCZOS)).astype(int)
        if name == 'quintavorn': m = A.max(2) < 52; box = (slice(80, 575), slice(150, 440))
        else: m = (A.min(2) > 105); box = (slice(45, 545), slice(30, 500) if name == 'severast' else slice(100, 575))
        m = m[box]; ys, xs = np.nonzero(m); m = m[ys.min():ys.max()+1, xs.min():xs.max()+1]; s = min(w*.86/m.shape[1], h*.56/m.shape[0]); W_, H_ = int(m.shape[1]*s), int(m.shape[0]*s)
        m = np.array(Image.fromarray((m*255).astype('u1')).resize((W_, H_), Image.LANCZOS))[::-1]/255; x0, y0 = (w-W_)//2, int(h*.64-H_/2); im[y0:y0+H_, x0:x0+W_] += (hexc(charge)-im[y0:y0+H_, x0:x0+W_])*m[..., None]
    im = im.reshape(h//2, 2, w//2, 2, 3).mean((1, 3)); out = np.ones((h//2, W, 3))*im[:, -1:]; out[:, :w//2] = im
    return out*(1+.03*noise(h//2, W, 1, 1)+.02*noise(h//2, W, 12, 5))[..., None], False
BRICK = ('#a05742', '#8f4735', '#a8624b', '#854232', '#9a4e3a')
MAKE = dict(
    brick=lambda: stones('brick', BRICK, 10, .32, (.5, .62, .74, .9)),
    stone=lambda: stones('stone', ('#ccc8ba', '#c0bdb0', '#d8d4c4', '#c8c3b7', '#b3b0a5'), 6, .62, (.9, 1.2, 1.5, 1.9), .78, 1.1, .25, .05, worn=.4),
    warm=lambda: stones('warm', ('#c7bbac', '#b9ad9e', '#d4c7b6', '#c2b5a6', '#aca194'), 6, .62, (.9, 1.2, 1.5, 1.9), .78, 1.1, .25, .05, worn=.4),
    slate=lambda: stones('slate', ('#a2a7aa', '#989da0', '#acb0b3', '#9da2a5'), 4, .5, (.7, .9, 1.1), .86, 1.07, .2, .03),
    castle=lambda: stones('castle', ('#8d9194', '#74797e', '#9a9c9c', '#7f8383', '#696f76', '#8b8880'), 6, .68, (.9, 1.2, 1.6, 2.0), .5, 1.2, .35, .09, worn=.65),
    fort=lambda: stones('fort', ('#8b8277', '#7d756b', '#978d82', '#857b70', '#756d64', '#8d7f70'), 4, 1.0, (.9, 1.1, 1.3), .74, 1.12, .6, .08, worn=.5),
    lava=lambda: stones('lava', ('#45413d', '#3a3633', '#4e4945', '#423c38', '#35322f'), 7, .44, (.5, .7, .9, 1.15), .6, 1.3, .6, .12, .05, .23),
    tan=lambda: stones('tan', ('#b88a5a', '#ab7d4e', '#c29566', '#b28352', '#a37648'), 10, .34, (.6, .8, 1.0, 1.25), .74, 1.14, .3, .05),
    salt=lambda: stones('salt', ('#d7d1c9', '#cfc9c1', '#e1dad2', '#c8c2bb'), 8, .4, (.7, .8, .9), .78, 1.06, .2, .03, .012, .4),
    thatch=lambda: straw(('#9c713d', '#bd8f4f', '#d4ab66')), olive=lambda: straw(('#8a7048', '#a58a58', '#bd9d68')), brown=lambda: straw(('#765c38', '#8f7145', '#a68656')),
    moss=lambda: straw(('#87834e', '#948855', '#a5895c'), 3.2, 4.6),
    earth=lambda: clay('#d8ab6e'), sand=lambda: even('#d8bd96'), ground=lambda: even('#d3bd8c', 1.5), vault=lambda: even('#d9d3cc', 1.5, .012),
    wood=lambda: wood('#6f4c2e'), woodlight=lambda: wood('#8a6540'), door=lambda: wood('#8d5a30'), blue=lambda: wood('#6c5235', '#56707c'), plank=lambda: wood('#857868'), log=lambda: wood('#6a4b34'), bark=lambda: wood('#7d5f46'),
    block=lambda: plain('#9d523e'), cut=lambda: rock('#c7c5bd'), cutwarm=lambda: rock('#c4b8a9'), cutcastle=lambda: rock('#83878b'), cutfort=lambda: rock('#8b8277'), cutsalt=lambda: plain('#d9d3cc', .015, 1.08), rubble=lambda: rock('#857a6e'), brownstone=lambda: rock('#806a5b'), black=lambda: plain('#4a4541'),
    iron=lambda: plain('#4b4b4d', .05, 1.5), dark=lambda: plain('#26221c', .03, 1), rope=lambda: plain('#b59c70', .08), leaf=lambda: plain('#6d8c46', .05, 1.15), lit=lambda: plain('#ffbe55', .05, 1.05), end=lambda: plain('#bb8e5c', .06, 1.1),
    valmor=lambda: banner_paint('valmor'), severast=lambda: banner_paint('severast'), nagarast=lambda: banner_paint('nagarast'), quintavorn=lambda: banner_paint('quintavorn'),
    belisond=lambda: banner_paint('belisond'), luctarond=lambda: banner_paint('luctarond'))
BAND = {}
BIG = {}                                # paint that is larger than usual, for a roof that people see from far away
def paint(names):
    L = []; y = 0
    for n in names:
        im, rep = MAKE[n](); h = len(im); im = np.pad(im, ((PAD, PAD), (0, 0), (0, 0)), 'wrap' if rep else 'edge'); BAND[n] = (y+PAD, h, rep); L.append(im); y += len(im)
    H = math.ceil(y/256)*256; assert H <= 2048, y; L.append(np.repeat(L[-1][-1:], H-y, 0)) if H > y else 0
    return np.clip(np.concatenate(L), 0, 1)[::-1]   # v goes up, the image goes down
def start(seed, names):
    global R; bpy.ops.wm.read_factory_settings(use_empty=True); rnd.seed(seed); R = np.random.default_rng(4)
    for d in (BAND, PARTS, HINGE, ROWS, SIGN, BIG): d.clear()
    part(''); return paint(names)
# ---------- faces
PARTS = {}; NOW = ['']
def part(name): NOW[0] = name; PARTS.setdefault(name, [])
def put(pts, uv, mat, tone): PARTS[NOW[0]].append(([tuple(p) for p in pts], uv, mat, tone))
def clip(P, v, side):                   # the part of a polygon below (side 1) or above (-1) a height v of the paint
    out = []
    for i in range(len(P)):
        a, b = P[i], P[(i+1) % len(P)]; da, db = (v-a[1][1])*side, (v-b[1][1])*side
        if da >= -1e-7: out.append(a)
        if (da > 1e-7 and db < -1e-7) or (da < -1e-7 and db > 1e-7): t = da/(da-db); out.append((a[0].lerp(b[0], t), a[1]+(b[1]-a[1])*t))
    return out
def tone(a=.84, b=1., warm=.02): t = rnd.uniform(a, b); w = rnd.uniform(-warm, warm); return (min(1, t*(1+w)), t, min(1, t*(1-2*w)))
def face(mat, pts, t=None, o=None, along=None, u0=0, v0=0):
    'a flat face. o: where the paint starts; along: the way of the image on the face'
    pts = [V(p) for p in pts]; n = V((0, 0, 0))
    for i in range(1, len(pts)-1): n += (pts[i]-pts[0]).cross(pts[i+1]-pts[0])
    if n.length < 1e-8: return
    n.normalize(); u = V(along) if along is not None else V((0, 0, 1)).cross(n)
    if u.length < .05: u = V((1, 0, 0))
    u = (u - n*u.dot(n)).normalized(); v = n.cross(u); o = V(o) if o is not None else V((0, 0, 0)); t = t or tone()
    y, h, rep = BAND[mat]; big = BIG.get(mat, 1); P = [(p, np.array([(p-o).dot(u)+u0, (p-o).dot(v)+v0])/big) for p in pts]; per = h/DEN
    if rep == 'fit':                    # paint without a pattern: a large facet stretches it
        lo = np.min([q[1] for q in P], 0); hi = np.max([q[1] for q in P], 0); c = min(1, (h-1)/DEN/max(hi[1]-lo[1], 1e-6)); a = rnd.uniform(0, h-1-(hi[1]-lo[1])*c*DEN); put(pts, [((q[1][0]-lo[0])*c*DEN/W+lo[0]*.05, y+.5+a+(q[1][1]-lo[1])*c*DEN) for q in P], mat, t); return
    if not rep:                         # the face takes the full width of the band
        lo = min(q[1][1] for q in P); hi = max(q[1][1] for q in P); k = (h-1)/DEN/max(hi-lo, 1e-6)
        put(pts, [(q[1][0]*DEN/W, (y+.5+(q[1][1]-lo)*k*DEN)) for q in P], mat, t); return
    lo = math.floor(min(q[1][1] for q in P)/per+1e-6); hi = math.ceil(max(q[1][1] for q in P)/per-1e-6)
    for i in range(lo, hi):
        Q = clip(clip(P, (i+1)*per, 1), i*per, -1)
        if len(Q) > 2: put([q[0] for q in Q], [(q[1][0]*DEN/W, y+(q[1][1]-i*per)*DEN) for q in Q], mat, t)
def beam(a, b, w=.2, d=None, mat='wood', up=(0, 0, 1), t=None, ends=True, taper=1):
    'w: width, d: depth along up'
    a, b = V(a), V(b); d = d or w; z = (b-a).normalized(); up = V(up); x = z.cross(up)
    if x.length < .05: x = z.cross(V((0, 1, 0)))
    x.normalize(); y = x.cross(z); S = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; off = rnd.uniform(0, 15)
    A = [a + x*sx*w/2 + y*sy*d/2 for sx, sy in S]; B = [b + (x*sx*w/2 + y*sy*d/2)*taper for sx, sy in S]; t = t or tone(.8, 1)
    for i in range(4):
        j = (i+1) % 4; q = rnd.uniform(.93, 1); face(mat, [A[j], A[i], B[i], B[j]], tuple(c*q for c in t), a, z, off+i*.7)
    if ends: face(mat, A, tuple(c*.95 for c in t), a, x, off); face(mat, B[::-1], tuple(c*.95 for c in t), b, x, off)
def box(mat, c, s, M=None, t=None, skip=()):
    'c: middle of the base, s: size'
    M = M or Matrix.Identity(3); c = V(c); P = lambda x, y, z: c + M @ V((x*s[0]/2, y*s[1]/2, z*s[2])); t = t or tone(.9, 1); off = rnd.uniform(0, 15)
    F = dict(front=((-1, -1, 0), (1, -1, 0), (1, -1, 1), (-1, -1, 1)), right=((1, -1, 0), (1, 1, 0), (1, 1, 1), (1, -1, 1)), back=((1, 1, 0), (-1, 1, 0), (-1, 1, 1), (1, 1, 1)),
             left=((-1, 1, 0), (-1, -1, 0), (-1, -1, 1), (-1, 1, 1)), top=((-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)), bottom=((-1, 1, 0), (1, 1, 0), (1, -1, 0), (-1, -1, 0)))
    for k, q in F.items():
        if k not in skip: face(mat, [P(*p) for p in q], t, (c.x, c.y, 0) if BAND[mat][2] else None, (0, 0, 1) if (mat in ('wood', 'blue') or mat in ('woodlight', 'door') and s[2] > s[0]) and k not in ('top', 'bottom') else None, off)
def rough(mat, A, B, t=None, j=.03):
    'a block between two ends of four points (in the order of beam), with uneven corners and a broken front'
    A, B = [[V(p)+V([rnd.uniform(-j, j) for _ in range(3)]) for p in q] for q in (A, B)]; t = t or tone(.84, 1, .01)
    for i in range(4):
        a, b, c, d = A[(i+1) % 4], A[i], B[i], B[(i+1) % 4]; m = (a+b+c+d)/4 + (b-a).cross(d-a).normalized()*rnd.uniform(0, j)*1.3 + (c-b)*rnd.uniform(-.25, .25)
        if i == 0: face(mat, (a, b, c, d), tuple(.8*x for x in t)); continue      # the lower side is flat
        for p, q in ((a, b), (b, c), (c, d), (d, a)): f = rnd.uniform(.9, 1); face(mat, (p, q, m), tuple(f*x for x in t))
    face(mat, A, t); face(mat, B[::-1], t)
def stone_beam(mat, a, b, w, d, up=(0, 0, 1), long=1.5, j=.03, t=None, core=True):
    'a row of rough stones from a to b. w: width, d: height along up'
    a, b = V(a), V(b); L = (b-a).length; z = (b-a)/L; up = V(up); x = z.cross(up).normalized(); y = x.cross(z); k = 0; core and beam(a, b, w*.86, d*.66, mat, up, (.45, .45, .45))
    while k < L-.01:
        l = min(long*rnd.uniform(.7, 1.3), L-k); l = L-k if L-k-l < long*.45 else l; e = [[a+z*q+x*sx*w/2+y*sy*d/2 for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q in (k+.01, k+l-.01)]; rough(mat, *e, t and tone(*t, .01), j); k += l
def sword(P, x, z, a, mat, long=2.6, broken=0, e=.14):
    'a sword cut in stone. x, z: its middle; a: where the point shows; broken: how much of the blade is gone'
    c, s = math.cos(a), math.sin(a); Q = lambda l, w, h=0: P(x+l*c-w*s, z+l*s+w*c, e+h); t = tone(.97, 1, .005); g = -long*.24; tip = long/2; w = .19
    end = tip-.3 if not broken else tip-broken
    for k in (-1, 1):
        m, o = (.1, -.17) if broken and k > 0 else (-.15, .08) if broken else (0, 0)      # a broken blade ends in splinters, not in a straight cut
        v = tuple((.8 if k > 0 else 1)*q for q in t); E = Q(end+o, k*w*.8); f = [Q(g, 0, .11), Q(end, 0, .1), E, Q(g, k*w)]; r = [Q(g, k*w), E, Q(end+o, k*w*.8, -e), Q(g, k*w, -e)]
        if broken:
            mid = Q(end+m, k*w*.42, .048); f[2:3] = [mid, E]
            for p, h, q, u in ((Q(end, 0, .1), Q(end, 0, -e), mid, Q(end+m, k*w*.42, -e)), (mid, Q(end+m, k*w*.42, -e), E, Q(end+o, k*w*.8, -e))): d = [p, h, u, q]; face(mat, d if k > 0 else d[::-1], tuple(.62*x for x in t))
        face(mat, f if k > 0 else f[::-1], v); face(mat, r if k > 0 else r[::-1], tuple(.6*q for q in t))
        if not broken: p = [Q(end, 0, .1), Q(tip, 0), Q(end, k*w*.8)]; face(mat, p if k > 0 else p[::-1], v)
    up = P(0, 0, 1)-P(0, 0); beam(Q(g, -.42, .03), Q(g, .42, .03), .17, .26, mat, up, t); beam(Q(g, 0, .02), Q(-tip+.1, 0, .02), .14, .2, mat, up, t); beam(Q(-tip+.14, 0, .02), Q(-tip-.1, 0, .02), .27, .26, mat, up, t)
def at(o, u):                           # a place on a wall: along u, height z, e out of the wall
    o = V(o); u = V(u).normalized(); n = u.cross(V((0, 0, 1))); M = Matrix((u, -n, (0, 0, 1))).transposed(); return (lambda x, z, e=0: o+u*x+V((0, 0, z))+n*e), M, n
def boards(P, M, x, z, w, h, e=.05, mat='wood', n=3, t=.07, strips=(.17, .8), strip=None):
    'boards side by side with strips across them. e: how far out the middle of the boards is'
    for i in range(n): box(mat, P(x-w/2+w*(i+.5)/n, z+rnd.uniform(0, .02), e), (w/n-.015, t, h-rnd.uniform(.01, .05)), M, t=tone(.78, 1))
    for c in strips: beam(P(x-w/2+.01, z+h*c, e+t/2+.02), P(x+w/2-.01, z+h*c, e+t/2+.02), .045, .1, strip or mat, t=tone(.68, .85))
def bar(P, x0, x1, z, e=.05, h=.2, d=.24, mat='woodlight'): beam(P(x0, z+rnd.uniform(-.015, .015), e), P(x1, z+rnd.uniform(-.015, .015), e), d, h, mat)
class Side:
    'a wall from o along u, seen from its outer side, with its doors and windows'
    def __init__(s, o, u, w, h, mat='brick', **k): s.o, s.u, s.w, s.h, s.mat, s.k = V(o), V(u).normalized(), w, h, mat, k; s.P, s.M, s.n = at(o, u); s.holes = []
    def window(s, x, z, w=.8, h=.9, fill='dark', shut='', mat='wood', frame='woodlight', lintel=True, side=True, fold=.6, cross=True):
        'x: the middle. shut: l and r for an open shutter on that side, c for a closed one'
        s.holes.append((x-w/2, z, w, h, fill)); P, M = s.P, s.M
        if lintel: bar(P, x-w/2-.24, x+w/2+.24, z+h+.1, mat=frame); bar(P, x-w/2-.16, x+w/2+.16, z-.08, h=.14, mat=frame)
        if side and not shut:
            for a in (-1, 1): beam(P(x+a*(w/2+.05), z, .03), P(x+a*(w/2+.05), z+h, .03), .13, .14, frame)
        if fill == 'lit' and cross: beam(P(x, z, -.07), P(x, z+h, -.07), .06, .06, mat, t=(.7, .7, .7)); beam(P(x-w/2, z+h*.52, -.07), P(x+w/2, z+h*.52, -.07), .06, .06, mat, t=(.7, .7, .7))
        for c, a in (('l', -1), ('r', 1)):
            if c in shut: boards(P, M, x+a*(w/2+w*fold/2+.02), z+.02, w*fold, h-.04, .09, mat, 2)
        if 'c' in shut: boards(P, M, x, z+.02, w-.03, h-.04, -.08, mat, 3)
    def slit(s, x, z, h=1.3, w=.28): s.holes.append((x-w/2, z, w, h, 'dark'))
    def door(s, x, w=1.2, h=2.2, z=0, mat='wood', frame='woodlight', step='block', n=4):
        s.holes.append((x-w/2, z, w, h, 'dark')); P, M = s.P, s.M; boards(P, M, x, z+.03, w-.02, h-.04, -.1, mat, n, strips=(.16, .78)); bar(P, x-w/2-.25, x+w/2+.25, z+h+.12, h=.25, mat=frame)
        for a in (-1, 1): beam(P(x+a*(w/2+.08), z, .03), P(x+a*(w/2+.08), z+h, .03), .17, .16, frame)
        beam(P(x+w*.3, z+h*.42, -.02), P(x+w*.3, z+h*.5, -.02), .06, .06, 'iron')
        if step: box(step, P(x, z if z else 0, .28), (w+.5, .6, .16), M)
    def build(s, **k): k = {**s.k, **k}; wall(s.o, s.u, s.w, s.h, s.holes, mat=s.mat, **k); return s
def wall(o, u, w, h, holes=(), deep=.28, mat='brick', cells=2.2, proud=5, t=(.93, 1.), lump=0, z0=0, edge=.05, keep=()):
    'holes: (x, z, width, height, what fills it). keep: places (x, z, width, height) where no stone stands out'
    o = V(o); u = V(u).normalized(); z = V((0, 0, 1)); n = u.cross(z); off = rnd.uniform(0, 18)
    def cut(hi, ks, step):
        L = sorted({0., hi, *(round(k, 4) for k in ks if 0 < k < hi)}); out = []
        for a, b in zip(L, L[1:]): m = max(1, round((b-a)/step)); out += [a+(b-a)*i/m for i in range(m)]
        return out + [hi]
    step = cells if lump else 99
    xs = cut(w, [v for q in holes for v in (q[0], q[0]+q[2])], step); zs = cut(h, [v for q in holes for v in (q[1], q[1]+q[3])], step)
    hole = lambda x, y: any(q[0] < x < q[0]+q[2] and q[1] < y < q[1]+q[3] for q in holes)
    near = lambda x, y: any(q[0]-1e-3 <= x <= q[0]+q[2]+1e-3 and q[1]-1e-3 <= y <= q[1]+q[3]+1e-3 for q in holes)
    G = {(i, j): o+u*x+z*y + (V((0, 0, 0)) if i in (0, len(xs)-1) or j in (0, len(zs)-1) or near(x, y) else n*rnd.uniform(0, lump)+(u*rnd.uniform(-.25, .25)+z*rnd.uniform(-.25, .25))*cells*.5*bool(lump)) for i, x in enumerate(xs) for j, y in enumerate(zs)}
    whole = tone(*t, .01); kw = dict(o=V((o.x, o.y, z0)), along=u, u0=off)
    for i in range(len(xs)-1):
        for j in range(len(zs)-1):
            if hole((xs[i]+xs[i+1])/2, (zs[j]+zs[j+1])/2): continue
            a, b, c, d = G[i, j], G[i+1, j], G[i+1, j+1], G[i, j+1]
            if lump:
                for q in ((a, b, c), (a, c, d)) if rnd.random() < .5 else ((a, b, d), (b, c, d)): face(mat, q, tone(t[0]-.07, 1, .012), **kw)
            else: face(mat, (a, b, c, d), whole, **kw)
    for x, y, a, b, fill in holes:      # the sides and the inside of each hole
        q = [o+u*x+z*y, o+u*(x+a)+z*y, o+u*(x+a)+z*(y+b), o+u*x+z*(y+b)]; i_ = [p-n*(.1 if fill == 'lit' else deep) for p in q]
        for k in range(4): face(mat, (q[k], q[(k+1) % 4], i_[(k+1) % 4], i_[k]), (.62, .62, .62))
        face(fill, i_, (1, 1, 1))
    if mat in ROWS:                     # some stones stand out, at the place where they are painted
        C, rows, B = ROWS[mat]; L = []
        for a, b, r in B:
            x0 = (a-off) % 20; x1 = x0+b-a
            for m in range(math.ceil((o.z+h)/(rows*C))+1):
                y = z0+(r+m*rows)*C-o.z
                if x0 > .02 and x1 < w-.02 and y > .3 and y+C < h-.1 and not any(x1 > q[0]-.4 and x0 < q[0]+q[2]+.4 and y+C > q[1]-.4 and y < q[1]+q[3]+.4 for q in (*holes, *keep)): L.append((x0, x1, y))
        for x0, x1, y in rnd.sample(L, min(proud, len(L))):
            e = edge+lump; q = [o+u*x+z*v+n*e for x, v in ((x0, y+.015), (x1, y+.015), (x1, y+C), (x0, y+C))]; i_ = [p-n*(e+.02) for p in q]; t_ = tone(.9, 1, .01)
            face(mat, q, t_, **kw)
            for k in range(4): face(mat, (q[(k+1) % 4], q[k], i_[k], i_[(k+1) % 4]), t_)
def gable_wall(o, u, w, rise, mat='brick', t=None, z0=0, holes=()):
    'the triangle of wall below a roof'
    o = V(o); u = V(u).normalized(); face(mat, [o, o+u*w, o+u*w/2+V((0, 0, rise))], t or tone(.92, 1, .01), V((o.x, o.y, z0)), u, rnd.uniform(0, 15))
def mix(color): k = rnd.random(); w = rnd.uniform(-.03, .03); return tuple(max(0, min(1, a+(b-a)*k+w*s)) for a, b, s in zip(*color, (1, 0, -1)))
STRAW = ((.76, .68, .58), (1, 1, 1)); MOSS = ((.74, .8, .6), (1, .88, .78)); SLATE = ((.77, .78, .79), (1, 1, 1))
def slope(a, b, c, d, th, mat='thatch', color=STRAW, cell=1.55, cells=None, lump=.1, hem=.08, under=(.5, .46, .4)):
    'one side of a roof. a, b: the lower edge, seen from outside; c, d: the upper edge. The facets lie th above it'
    a, b, c, d = map(V, (a, b, c, d)); n = (b-a).cross(d-a).normalized(); down = ((a+b)/2-(c+d)/2).normalized(); L = ((a+b)/2-(c+d)/2).length; wide = max((b-a).length, (c-d).length)
    nx, ny = cells or (max(2, round(wide/cell)), max(1, round(L/cell))); G = []
    for j in range(ny+1):
        row = []
        for i in range(nx+1):
            s = (i+(rnd.uniform(-.28, .28) if 0 < i < nx else 0))/nx; k = (j+(rnd.uniform(-.25, .25) if 0 < j < ny else 0))/ny; p = a.lerp(b, s).lerp(d.lerp(c, s), k)
            if j == 0: p += down*rnd.uniform(-hem, hem)
            row.append((p + n*(th+(rnd.uniform(-lump, lump) if 0 < j < ny else 0)), p))
        G.append(row)
    u = (b-a).normalized(); kw = dict(along=u, o=a, u0=rnd.uniform(0, 15))
    for j in range(ny):
        for i in range(nx):
            p, q, r, s = G[j][i][0], G[j][i+1][0], G[j+1][i+1][0], G[j+1][i][0]
            for t in ((p, q, r), (p, r, s)) if rnd.random() < .5 else ((p, q, s), (q, r, s)): face(mat, t, mix(color), **kw)
    for i in range(nx): (p, p_), (q, q_) = G[0][i], G[0][i+1]; face(mat, (p_, q_, q, p), tuple(.8*x for x in mix(color)), **kw)
    face(mat, (b, a, d, c), under, **kw)
    for i in (0, nx):
        for j in range(ny):
            q = [G[j+1][i][0], G[j+1][i][1], G[j][i][1], G[j][i][0]]; face(mat, q[::-1] if i else q, mix(color), along=down, o=a)
def ridge(a, b, sx, rise_per, th, mat='thatch', color=STRAW, size=.62, step=1.3, high=.33):
    'the cap of straw on a ridge from a to b. rise_per: how steep the roof is'
    a, b = V(a), V(b); u = (b-a).normalized(); s = V((-u.y, u.x, 0)); L = (b-a).length; n = max(2, round(L/step)); S = []
    for i in range(n+1):
        l = rnd.uniform(-.05, .05); k = size*rnd.uniform(.88, 1.14); x = u*(-.1+(L+.2)*i/n + (rnd.uniform(-.15, .15) if 0 < i < n else 0)); up = th*math.hypot(1, rise_per)
        S.append([a+x+s*y+V((0, 0, h)) for y, h in ((-k, up-k*rise_per+.08), (-k*.97, up-k*rise_per+high), (-.16, up+.25+l), (.16, up+.25+l), (k*.97, up-k*rise_per+high), (k, up-k*rise_per+.08))])
    for p, q in zip(S, S[1:]):
        for j in range(5): face(mat, (p[j], q[j], q[j+1], p[j+1]), mix(color), along=u, o=a)
    for q, e, f in ((S[0], a-u*.1, 1), (S[-1], b+u*.1, 0)): q = [*q, e]; face(mat, q if f else q[::-1], mix(color), along=(0, 0, 1))
def gable(c, w, d, rise, ry=0, over=.6, eave=.55, th=.4, mat='thatch', color=STRAW, cap=True, trim='wood', **k):
    'a roof with its ridge along x before it turns, above walls w by d with the top at c'
    M = Matrix.Rotation(ry, 3, 'Z'); c = V(c); hw, run = w/2+over, d/2+eave; m = rise/(d/2)
    for s in (-1, 1): P = lambda x, y, z: c + M @ V((s*x, s*y, z)); slope(P(-hw, -run, rise-run*m), P(hw, -run, rise-run*m), P(hw, 0, rise), P(-hw, 0, rise), th, mat, color, **k)
    P = lambda x, y, z: c + M @ V((x, y, z))
    if cap: ridge(P(-hw, 0, rise), P(hw, 0, rise), 1, m, th, mat, color, size=min(.62, d*.14))
    if trim:
        for x in (-hw+.16, hw-.16):
            for s in (-1, 1): beam(P(x, s*(run-.14), rise-(run-.14)*m-.07), P(x, 0, rise-.07), .2, .24, trim, up=M @ V((0, s*rise, d/2)))
def ring(x, y, r, z, n=10, a0=.5): return [V((x+r*math.cos((i+a0)/n*math.tau), y+r*math.sin((i+a0)/n*math.tau), z)) for i in range(n)]
def rect(x, y, w, d, z, nx=1, ny=1, ry=0):
    M = Matrix.Rotation(ry, 3, 'Z'); C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; out = []
    for i in range(4):
        a, b = C[i], C[(i+1) % 4]; m = (nx, ny)[i % 2]; out += [V((x, y, z)) + M @ V(((a[0]+(b[0]-a[0])*j/m)*w/2, (a[1]+(b[1]-a[1])*j/m)*d/2, 0)) for j in range(m)]
    return out
def loft(mat, rings, jit=0, color=None, top=True, bottom=False, tri=True, t=(.86, 1), o=(0, 0, 0), ends=False):
    'faces between rings with the same number of points, from the lowest to the highest, each ring against the clock from above'
    n = len(rings[0]); mid = [sum(r, V((0, 0, 0)))/n for r in rings]; J = jit if isinstance(jit, (list, tuple)) else [0 if k in (0, len(rings)-1) and not ends else jit for k in range(len(rings))]
    Q = [[p+(p-m).normalized()*rnd.uniform(-j, j)+V((rnd.uniform(-j, j), rnd.uniform(-j, j), rnd.uniform(-j, j)))*.6 if j else p for p in r] for r, m, j in zip(rings, mid, J)]; sh = lambda: mix(color) if color else tone(*t, .012)
    for A, B in zip(Q, Q[1:]):
        for i in range(n):
            j = (i+1) % n; p, q, r, s = A[i], A[j], B[j], B[i]; kw = dict(o=o, u0=i*1.7)
            if tri:
                for f in ((p, q, r), (p, r, s)) if rnd.random() < .5 else ((p, q, s), (q, r, s)): face(mat, f, sh(), **kw)
            else: face(mat, (p, q, r, s), sh(), **kw)
    if top and (Q[-1][0]-Q[-1][n//2]).length > .02: face(mat, Q[-1], sh())
    if bottom: face(mat, Q[0][::-1], tuple(.6*c for c in sh()))
    return Q
def cone(mat, rings, color, jit=.1, hem=.09, th=.3):
    'a roof without a ridge: the first ring is the lower edge'
    low = [p+V((0, 0, rnd.uniform(-hem, hem))) for p in rings[0]]; loft(mat, [low, [p+V((0, 0, th)) for p in low]], 0, tuple(tuple(.8*x for x in c) for c in color), False, tri=False)
    face(mat, low[::-1], (.5, .46, .4)); loft(mat, [[p+V((0, 0, th)) for p in low], *[[p+V((0, 0, th)) for p in r] for r in rings[1:]]], jit, color, True)
def merlons(mat, a, b, z, size=.9, h=.9, deep=.6, gap=1, ends=True):
    a, b = V((*a, z)), V((*b, z)); L = (b-a).length; n = max(2, round(L/(size*(1+gap)))); u = (b-a).normalized(); M = Matrix((u, V((-u.y, u.x, 0)), (0, 0, 1))).transposed()
    for i in range(n+1) if ends else range(1, n): box(mat, a.lerp(b, i/n), (size, deep, h*rnd.uniform(.94, 1.04)), M, tone(.88, 1, .01), ('bottom',))
def chimney(x, y, z0, z1, w=1, mat='brick', cap='block', top=.92, wide=1.3, pot=True):
    m = 1 if mat in ROWS else round((z1-z0)/.55); loft(mat, [rect(x, y, w*(1+(top-1)*i/m), w*(1+(top-1)*i/m), z0+(z1-z0)*i/m) for i in range(m+1)], tri=False, t=(.92, 1), top=False)
    a = w*top*wide; loft(cap, [rect(x, y, a, a, z1-.02), rect(x, y, a*1.02, a*1.02, z1+.34)], tri=False, bottom=True, t=(.92, 1)); box('dark', (x, y, z1+.335), (a*.52, a*.52, .012), t=(1, 1, 1))
def steps(o, ang, s, mat='brick', cap='block', n=6, high=8, wide=.95):
    'the short wall in steps beside a gate. s: -1 to the left, 1 to the right'
    M = Matrix.Rotation(s*math.radians(ang), 3, 'Z'); o = V(o); C = ROWS[mat][0]
    for i in range(n):
        h = round(C*high*(1-i/(n-.1))*2/C)/2*C or C/2; p = o + M @ V((s*(.35+i*.5), 0, 0)); box(mat, p, (.52, wide, h), M, tone(.9, 1, .01), ('bottom', 'top')); box(cap, p+V((0, 0, h)), (.56+.02*(i % 2), wide+.08, .15), M)
def banner(P, x, z, w, h, mat='valmor', e=.3, tip=.2, rod=True, tails=False, iron=True):
    'z: the upper edge. tip: the length of the point. P: a place on a wall'
    if rod: beam(P(x-w/2-.2, z, e), P(x+w/2+.2, z, e), .1)
    if iron:
        for a in (-w*.42, w*.42): beam(P(x+a, z+.07, -.02), P(x+a, z+.07, e+.05), .07, .07, 'iron')
    U = [-.5, -.17, .17, .5]; bulge = [0, .07, -.03, .03]; low = [tip, tip*.35, tip*.35, tip] if not tails else [0, tip, tip, 0]; y0, H_, _ = BAND[mat]; pw = SIGN[mat][0]; nz = 2 if h > 3 else 1; B = {(i, j): bulge[i]*(j/nz*.9+.2)+rnd.uniform(-.03, .03)*(j > 0) for i in range(4) for j in range(nz+1)}
    for back in (0, 1):
        for i in range(3):
            for j in range(nz):
                def g(i, j): d = (h-low[i])*j/nz; return P(x+U[i]*w, z-d, e+B[i, j]-.035*back), ((U[i]+.5)*(pw-1)/W, y0+(H_-1)*(1-d/h)+.5)
                q = [g(i, j+1), g(i+1, j+1), g(i+1, j), g(i, j)]
                for f in ((0, 1, 2), (0, 2, 3)): f = f[::-1] if back else f; put([q[c][0] for c in f], [q[c][1] for c in f], mat, (rnd.uniform(.86, 1),)*3)
def arch_points(r, spring, apex, n=8, point=0): 
    L = [(-r*math.cos(i/n*math.pi), spring+(apex-spring)*math.sin(i/n*math.pi)) for i in range(n+1)]; L[n//2] = (0, apex+point); return L
def voussoirs(P, arc, mat='block', n=14, w=.55, e=.12, deep=.02, back=False):
    'the stones around an arch on a wall'
    L = np.array(arc); cum = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; at_ = lambda k: np.array([np.interp(k*cum[-1], cum, L[:, c]) for c in (0, 1)])
    def nor(k): a, b = at_(max(0, k-.05)), at_(min(1, k+.05)); v = b-a; v = np.array([-v[1], v[0]]); return v/np.linalg.norm(v)
    for i in range(n):
        gap = min(.004, .015/cum[-1]); a, b = i/n+gap, (i+1)/n-gap; k = w*rnd.uniform(.96, 1.08); na, nb = nor(a), nor(b); q = [at_(a)-na*.03, at_(b)-nb*.03, at_(b)+nb*k, at_(a)+na*k]; out = e+rnd.uniform(0, .05); tt = tone(.84, 1, .012)
        f = [P(p[0], p[1], out) for p in q]; g = [P(p[0], p[1], -deep) for p in q]; face(mat, f, tt, None, f[1]-f[0]); back and face(mat, g[::-1], tt, None, f[1]-f[0])
        for m in range(4): face(mat, (f[(m+1) % 4], f[m], g[m], g[(m+1) % 4]), tt)
def arch_wall(X, Y0, Y1, TOP, arc, mat='brick', stone='block', n=14, w=.55, X0=None):
    'a wall from -X to X over a road, open below the arc'
    r, sp = arc[-1]
    for y, d in ((Y0, 1), (Y1, -1)):
        t = tone(.93, 1, .01); F = lambda *q: face(mat, [(d*a, y, b) for a, b in q], t, (0, y, 0), (d, 0, 0), 3)
        F((-X, 0), (-r, 0), (-r, sp), (-X, sp)); F((r, 0), (X, 0), (X, sp), (r, sp)); F((-X, sp), (-r, sp), (-r, TOP), (-X, TOP)); F((r, sp), (X, sp), (X, TOP), (r, TOP))
        for a, b in zip(arc, arc[1:]): F(a, b, (b[0], TOP), (a[0], TOP))
        voussoirs(at((0, y, 0), (d, 0, 0))[0], arc, stone, n, w)
    L = [(-r, 0)]+arc+[(r, 0)]
    for i, (a, b) in enumerate(zip(L, L[1:])): face(mat, [(a[0], Y0, a[1]), (a[0], Y1, a[1]), (b[0], Y1, b[1]), (b[0], Y0, b[1])], tone(.85, .95, .01), (0, 0, 0), (0, 1, 0), i)
def coping(X, Y0, Y1, z, mat='block', h=.2, over=.06, long=.9):
    k = -X
    while k < X-.05: w = min(rnd.uniform(long*.8, long*1.2), X-k); w = X-k if X-k-w < .4 else w; box(mat, (k+w/2, (Y0+Y1)/2, z), (w-.02, Y1-Y0+2*over, h*rnd.uniform(.95, 1.15))); k += w
def leaves(half, y, arc, ang, mat='wood', strip='woodlight', n=6, names=('leaf left', 'leaf right')):
    'the two leaves of a gate, separate parts because they move. arc: the line of the arch'
    for s, name in ((-1, names[0]), (1, names[1])):
        old = NOW[0]; part(name); h = V((s*half, y, 0)); HINGE[name] = h; M = Matrix.Rotation(math.radians(s*ang), 3, 'Z'); P = lambda x, y_, z: h + M @ V((-s*x, y_, z)); w = (half-.03)/n
        xs = [p[0] for p in arc if p[0] >= 0]; zs = [p[1] for p in arc if p[0] >= 0]; topz = lambda x: float(np.interp(max(0, half-x), xs, zs))-.1; zt = max(1.6, topz(.25)-.35); Z = (.5, min(zt, 2.5))
        for i in range(n):
            a, b = i*w+.01, (i+1)*w-.01; t = tone(.76, 1); z0 = .07+rnd.uniform(0, .05); q = [(a, z0), (b, z0), (b, topz(b)), (a, topz(max(a, .06)))]; f = [P(x, -.06, z) for x, z in q]; g = [P(x, .06, z) for x, z in q]; off = rnd.uniform(0, 15)
            face(mat, f[::-1] if s > 0 else f, t, h, (0, 0, 1), off); face(mat, g if s > 0 else g[::-1], t, h, (0, 0, 1), off+3)
            for k in range(4): r = (f[(k+1) % 4], f[k], g[k], g[(k+1) % 4]); face(mat, r[::-1] if s > 0 else r, tuple(.8*c for c in t))
        up = M @ V((0, 1, 0))
        for d in (-1, 1):
            for z in Z: beam(P(.02, d*.1, z), P(half-.05, d*.1, z), .24, .08, strip, up); beam(P(-.03, d*.165, z), P(half*.45, d*.165, z), .11, .05, 'iron', up)
            beam(P(.12, d*.1, Z[0]+.17), P(half-.15, d*.1, Z[1]-.17), .2, .07, strip, up)
        part(old)
def low_door(P, M, x, e, mat='door', stone='rubble', w=1.15, h=2.15):
    'a door in the thick foot of a tower'
    boards(P, M, x, .05, w, h, e-.04, mat, 4, strips=(.18, .78)); bar(P, x-w/2-.34, x+w/2+.34, h+.17, e-.12, .28, .5, stone)
    for a in (-1, 1): beam(P(x+a*(w/2+.13), 0, e-.14), P(x+a*(w/2+.13), h+.03, e-.14), .24, .46, stone, up=M @ V((0, 1, 0)))
def arched_door(P, w, h, z=0, mat='door', frame='cut', n=5, e=.06, ringw=.42, out=.14, stones_=9):
    'a door with a round top, in a frame of stones, on a wall'
    r = w/2; sp = h-r
    for i in range(n):
        a, b = -r+w*i/n+.01, -r+w*(i+1)/n-.01; zt = lambda x: z+sp+math.sqrt(max(0, r*r-x*x)); q = [(a, z), (b, z), (b, zt(b)), *([(0, z+h)] if a < 0 < b else []), (a, zt(a))]; face(mat, [P(x, y, e) for x, y in q], tone(.8, 1), None, (0, 0, 1))
    for c in (.2, .58): bar(P, -r+.05, r*.5, z+h*c, e+.03, .1, .06, 'iron')
    beam(P(r*.55, z+h*.38, e+.05), P(r*.55, z+h*.44, e+.05), .12, .08, 'iron')
    for a in (-1, 1):
        for i in range(2): hh = sp/2; M = at((0, 0, 0), P(1, 0)-P(0, 0))[1]; box(frame, P(a*(r+ringw/2), z+i*hh, out/2), (ringw*rnd.uniform(.94, 1.06), out*2, hh-.02), M, tone(.88, 1, .01))
    voussoirs(lambda x, y, e=0: P(x, z+y, e), arch_points(r, sp, sp+r, 8), frame, stones_, ringw, out*1.2)
def pointed(P, x, z, w, h, frame='cut'):
    'a narrow window with a point, in a frame of stones'
    pts = [(-w/2, 0), (w/2, 0), (w/2, h-w*.9), (0, h), (-w/2, h-w*.9)]; face('dark', [P(x+a, z+c, .09) for a, c in pts], (1, 1, 1))
    for (a, c), (b, d) in zip(pts, pts[1:]+pts[:1]): beam(P(x+a, z+c, .06), P(x+b, z+d, .06), .26, .32, frame)
def buttress(P, x, mat, stages, w=1.3):
    'stages: (height, depth) from the ground up; the top leans back to the wall'
    L = [(0, stages[0][1]*1.12)]
    for i, (h, d) in enumerate(stages): L += [(h, d*.96)] + ([(h+.35, stages[i+1][1])] if i+1 < len(stages) else [(h+.75, .06)])
    R_ = [[P(x+a*(w/2)*(1-.04*i), z, b) for a, b in ((1, -.05), (-1, -.05), (-1, d), (1, d))][::-1] for i, (z, d) in enumerate(L)]
    if (R_[0][1]-R_[0][0]).cross(R_[0][2]-R_[0][0]).z < 0: R_ = [r[::-1] for r in R_]
    loft(mat, R_, 0, t=(.86, 1), top=False)
# ---------- file
def save(out, img, front=None):
    name = out.split('/')[-1][:-4]; D = bpy.data; png = out[:-4]+'-paint.png'; H = len(img); Image.fromarray((img*255).round().astype('u1')).save(png)
    m = D.materials.new('painted'); m.use_nodes = True; m.use_backface_culling = True; N = m.node_tree.nodes; K = m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .95; b.inputs['Metallic'].default_value = 0; b.inputs['Specular IOR Level'].default_value = .1
    i = N.new('ShaderNodeTexImage'); i.image = D.images.load(png); i.image.pack(); vc = N.new('ShaderNodeVertexColor'); vc.layer_name = 'tone'; x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
    K.new(i.outputs[0], x.inputs[6]); K.new(vc.outputs[0], x.inputs[7]); K.new(x.outputs[2], b.inputs['Base Color']); n = 0
    for p, F in PARTS.items():
        o = V(HINGE.get(p, (0, 0, 0))); vs, fs, uvs, cs = [], [], [], []
        for pts, uv, mat, t in F:
            k = len(vs); vs += [tuple(V(q)-o) for q in pts]
            for j in range(1, len(pts)-1): fs.append((k, k+j, k+j+1)); uvs += [uv[0], uv[j], uv[j+1]]; cs += [t]*3
        me = D.meshes.new(p or name); me.from_pydata(vs, [], fs); u = me.uv_layers.new(name='paint').data; u.foreach_set('uv', np.array([(a, v/H) for a, v in uvs], 'f4').ravel())
        c = me.color_attributes.new('tone', 'FLOAT_COLOR', 'CORNER'); c.data.foreach_set('color', np.array([(*lin(np.array(t)), 1) for t in cs], 'f4').ravel()); me.materials.append(m)
        if p in GLOW:
            g = m.copy(); gb = g.node_tree.nodes['Principled BSDF']; gb.inputs['Emission Color'].default_value = (*lin(hexc(GLOW[p])), 1); gb.inputs['Emission Strength'].default_value = .18; me.materials[0] = g
        ob = D.objects.new(p or name, me); ob.location = o; bpy.context.scene.collection.objects.link(ob); n += len(fs)
    bpy.ops.export_scene.gltf(filepath=out, export_image_format='JPEG', export_image_quality=92, export_vertex_color='MATERIAL')
    os.remove(png); print(name, n, 'triangles,', len(PARTS), 'parts, image', img.shape[1], 'x', H, os.path.getsize(out)//1024, 'KB')
HINGE = {}
GLOW = {}                                # the color of the light of a part that glows
