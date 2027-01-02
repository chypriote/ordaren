# The painted trees. python3 build.py  (needs numpy, pillow and node)
# Writes one .glb for each tree: one part, one material and one image. Meters, y up, base on the ground.
# The images are the paint-*.jpg files beside them. Trees with the same paint share one.
# The two giant trees take their shape from the accepted ones in peoples-and-trees/trees.js, through skeleton.mjs.
import json, math, os, random, struct, subprocess, tempfile
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); MAT = os.path.join(HERE, '..', 'materials')
rnd = random.Random(7)

def sheet(name): return Image.open(os.path.join(MAT, name)).convert('RGB')

def atlas(bark, leaves):
    'left top: the giant leaf. right top: small leaves. below: bark, with the grain upright'
    A = Image.new('RGB', (2048, 2048))
    A.paste(sheet('trees/leaf-giant.jpg').resize((1024, 1024)), (0, 0))
    A.paste(sheet('trees/%s.jpg' % leaves).resize((1024, 1024)), (1024, 0))
    b = sheet(bark)
    if bark == 'travel/bark.jpg': b = b.transpose(Image.ROTATE_90)       # the ridges of this sheet lie flat
    b = b.resize((1024, 1024))
    for x in (0, 1024): A.paste(b, (x, 1024))
    return A

# regions of the image: x, y, width, height, from 0 to 1
LEAF, MASS, BARK = (0, 0, .5, .5), (.5, 0, .5, .5), (0, .5, 1, .5)

class Mesh:
    def __init__(s): s.p, s.n, s.uv, s.c = [], [], [], []
    def tri(s, p, uv, tone, up=0):
        'up: how much a leaf takes the light from above, from 0 to 1'
        n = np.cross(p[1]-p[0], p[2]-p[0]); L = np.linalg.norm(n)
        if L < 1e-9: return
        n = n/L
        if up:
            if n[1] < 0: p, uv, n = [p[0], p[2], p[1]], [uv[0], uv[2], uv[1]], -n
            n = unit(n*(1-up)+np.array((0, up, 0)))
        s.p += p; s.uv += uv; s.n += [n]*3; s.c += [tone]*3
    def patch(s, region, w, h):
        'a random place in a region for a face that is w by h, as parts of the region'
        x, y, W, H = region; w, h = min(w, 1), min(h, 1); u, v = x+rnd.uniform(0, 1-w)*W, y+rnd.uniform(0, 1-h)*H
        return lambda a, b: (u+a*w*W, v+b*h*H)

def grey(k): return np.array((k, k, k))
def unit(v): return v/(np.linalg.norm(v)+1e-9)

def tube(M, pts, radii, sides, dens, moss=0, tone=1):
    'a branch with flat sides. dens: how many meters one tile of bark covers'
    rings, last = [], None
    for i, (p, r) in enumerate(zip(pts, radii)):
        d = unit(pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)])
        a = unit(np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0))) if last is None else unit(last-d*np.dot(last, d))
        last = a; b = np.cross(d, a)
        rings.append([p+(a*math.cos(k/sides*math.tau)+b*math.sin(k/sides*math.tau))*r*(1+(rnd.uniform(-.13, .13) if sides > 4 else 0)) for k in range(sides)])
    for i in range(len(pts)-1):
        h = np.linalg.norm(pts[i+1]-pts[i])
        for k in range(sides):
            q = [rings[i][k], rings[i][(k+1) % sides], rings[i+1][(k+1) % sides], rings[i+1][k]]
            uv = M.patch(BARK, np.linalg.norm(q[1]-q[0])/dens, h/dens); st = [uv(0, 1), uv(1, 1), uv(1, 0), uv(0, 0)]
            for t in ((0, 1, 2), (0, 2, 3)):
                col = grey(rnd.uniform(.84, 1.14)*tone)
                if rnd.random() < moss: col = col*np.array((.72, 1.05, .62))
                M.tri([q[j] for j in t], [st[j] for j in t], col)

def skeleton(kind, seed='a'):
    'the limbs of a giant tree, each as one list of points, and the places of its leaves and fruit'
    tmp = os.path.join(tempfile.gettempdir(), kind+seed+'.json')
    subprocess.run(['node', os.path.join(HERE, 'skeleton.mjs'), tmp, kind, seed], check=True)
    S = json.load(open(tmp)); chains = []
    for a, b, ra, rb in S['caps']:                 # join the pieces of one limb
        a, b = np.array(a), np.array(b)
        if chains and np.allclose(chains[-1][0][-1], a): chains[-1][0].append(b); chains[-1][1].append(rb)
        else: chains.append(([a, b], [ra, rb]))
    return S, chains

def olmari(M):
    S, chains = skeleton('olmari')
    ends, held = [], []
    for pts, radii in chains:
        big = max(radii); sides = 11 if big > 4 else 7 if big > 1.8 else 5
        if big > 1.8 and len(pts) > 4: pts, radii = pts[::2]+([pts[-1]] if len(pts) % 2 == 0 else []), radii[::2]+([radii[-1]] if len(radii) % 2 == 0 else [])
        if pts[-1][1] < 3 and pts[0][1] > pts[-1][1]:     # a root: a thick buttress that starts high inside the trunk
            p, n = pts[0], len(radii)
            radii = [r*(2.3-1.2*i/n) for i, r in enumerate(radii)]
            pts = [p*(.4, 1, .4)+(0, 8, 0)]+list(pts); radii = [radii[0]*.6]+radii; sides = 7
        tube(M, pts, radii, sides, 13, .22 if pts[0][1] < 40 else .1); ends += pts; held += pts
    ends = np.array(ends)
    L = [np.array(m).reshape(4, 4).T for m in S['leaves']]
    for i in range(0, len(L), 9):                  # each spray of leaves hangs on a thin branch
        at = np.mean([m[:3, 3] for m in L[i:i+9]], axis=0); d = np.linalg.norm(ends-at, axis=1); j = int(d.argmin())
        held.append(at if d[j] > 1.2 else ends[j])
        if d[j] > 1.2: tube(M, [ends[j], (ends[j]+at)/2+(0, .6, 0), at], [.24, .17, .09], 3, 9, tone=.72)
    for i, m in enumerate(L):
        if i % 2: continue
        at = np.mean([q[:3, 3] for q in L[i-i % 9:i-i % 9+9]], axis=0); move = (at-m[:3, 3])*.92    # the stem of each leaf is at the end of its branch
        k = 1.22; P = lambda x, y, z: (m @ np.array((x*k, y*k, z*k, 1)))[:3]+move
        stem, left, mid, right, tip = P(0, 0, 0), P(-.24, -.45, .1), P(0, -.5, .02), P(.24, -.45, .1), P(0, -1, -.08)
        x, y, W, H = LEAF; st = lambda a, b: (x+a*W, y+b*H)     # the leaf of the picture points up
        S_, Lf, Md, Rt, Tp = st(.5, .99), st(.06, .5), st(.5, .5), st(.94, .5), st(.5, .03)
        t = rnd.uniform(3.0, 4.0); col = grey(t)*np.array((1.05, 1.03, .9) if rnd.random() < .18 else (1, 1, 1))
        for tri, uv in (((stem, left, mid), (S_, Lf, Md)), ((stem, mid, right), (S_, Md, Rt)), ((left, tip, mid), (Lf, Tp, Md)), ((mid, tip, right), (Md, Tp, Rt))): M.tri(list(tri), list(uv), col*rnd.uniform(.9, 1.1), .8)
    held = np.array(held); held = held[held[:, 1] > 20]
    def above(p):
        'the nearest point of wood above p, so that a thing hangs from it'
        h = held[held[:, 1] > p[1]+3]; return h[np.hypot(h[:, 0]-p[0], h[:, 2]-p[2]).argmin()] if len(h) else None
    for _ in range(30):                            # lianas
        top = held[rnd.randrange(len(held))]; h = min(top[1]-6, rnd.uniform(8, 24)); q = top-(0, h*.5, 0)+(rnd.uniform(-1, 1), 0, rnd.uniform(-1, 1))
        tube(M, [top, q, top-(0, h, 0)], [.11, .1, .07], 3, 9, 1, 1.1)
    for f in S['fruit'][::3]:                      # the fruit, 30 cm, on a long stalk
        top = above(np.array(f))
        if top is None: continue
        p = np.array((top[0], f[1], top[2])); tube(M, [top, p], [.08, .06], 3, 9)
        for a, b, c in ICO_F:
            uv = M.patch(BARK, .05, .05); M.tri([p+ICO_V[i]*.55 for i in (a, b, c)], [uv(0, 0), uv(1, 0), uv(0, 1)], np.array((1.6, 1.2, .75))*rnd.uniform(.85, 1.15))

PHI = (1+5**.5)/2
ICO_V = [unit(np.array(v, float)) for v in ((-1, PHI, 0), (1, PHI, 0), (-1, -PHI, 0), (1, -PHI, 0), (0, -1, PHI), (0, 1, PHI), (0, -1, -PHI), (0, 1, -PHI), (PHI, 0, -1), (PHI, 0, 1), (-PHI, 0, -1), (-PHI, 0, 1))]
ICO_F = ((0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1))

def lump(M, c, r, flat=.75, fine=True, loose=22, leaf=(.22, .32), tint=(2.0, 2.15, 1.7), shade=1.3, region=MASS):
    'a clump of leaves: a rough ball with flat faces, and loose leaves that break its outline'
    V, F = list(ICO_V), []; mids = {}
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in mids: mids[k] = len(V); V.append(unit(V[a]+V[b]))
        return mids[k]
    for a, b, d in (ICO_F if fine else ()):
        x, y, z = mid(a, b), mid(b, d), mid(d, a); F += [(a, x, z), (b, y, x), (d, z, y), (x, y, z)]
    F = F or ICO_F
    P = [c+v*r*rnd.uniform(.8, 1.15)*np.array((1, flat, 1)) for v in V]
    for f in F:
        uv = M.patch(region, r*.62/1.9, r*.55/1.9); up = np.mean([V[i][1] for i in f])
        M.tri([P[i] for i in f], [uv(0, 1), uv(1, 1), uv(.5, 0)], grey(rnd.uniform(shade, shade+.2)+.25*up))
    for i in [rnd.randrange(len(P)) for _ in range(int(r*loose))]:  # one leaf that sticks out. Its stem is inside the clump
        d = unit(P[i]-c); w = unit(np.cross(d, (rnd.random()-.5, 1, rnd.random()-.5))); l = rnd.uniform(*leaf)
        stem, mid, tip = P[i]-d*.08, P[i]+d*l*.25, P[i]+d*l*.7
        x, y, W, H = region; u, v = x+.5*W, y+.5*H; col = np.array(tint)*rnd.uniform(.8, 1.1)*(1+.15*d[1])
        M.tri([stem, mid+w*l*.32, tip], [(u, v)]*3, col, .5); M.tri([stem, tip, mid-w*l*.32], [(u, v)]*3, col*.9, .5)

def village(M):
    'an ordinary broad tree, about 5 m'
    v = lambda *a: np.array(a, float)
    tube(M, [v(0, -.05, 0), v(0, .25, 0), v(.07, 1.1, .02), v(-.03, 1.9, .05), v(.04, 2.6, 0)], [.36, .22, .17, .15, .12], 8, 1.6)
    for a in (.4, 2.5, 4.4): tube(M, [v(math.cos(a)*.1, .28, math.sin(a)*.1), v(math.cos(a)*.52, -.03, math.sin(a)*.52)], [.1, .04], 5, 1.6)
    crown = [(v(.1, 3.9, 0), 1.05), (v(-1.0, 3.1, .25), .82), (v(.95, 2.95, -.4), .78), (v(.35, 3.05, .95), .74), (v(-.35, 3.25, -.9), .76), (v(-.4, 4.35, .2), .68)]
    for c, r in crown[1:5]:
        start = v(0, 1.75+rnd.uniform(0, .5), 0); tube(M, [start, (start+c)/2+(0, .2, 0), c], [.1, .07, .04], 5, 1.6)
    for c, r in crown: lump(M, c, r, .78)

def olmalbi(M, seed='a', cell=7.5, bare=None):
    'the sacred tree: white strands that turn around each other, and clouds of small turquoise leaves. bare: a side where one large branch has no leaves'
    S, chains = skeleton('olmalbi', seed); ends = []
    for pts, radii in chains:
        big = max(radii); sides = 9 if big > 3 else 7 if big > 1.6 else 5
        if cell > 8: sides = 6 if big > 3 else 4 if big > 1.6 else 3
        if len(pts) > 5: pts, radii = pts[::2]+([pts[-1]] if len(pts) % 2 == 0 else []), radii[::2]+([radii[-1]] if len(radii) % 2 == 0 else [])
        tube(M, pts, radii, sides, 14, .05 if pts[0][1] < 25 else 0, 1.05); ends += pts
    ends = np.array(ends); L = np.array(S['leaves']); size = np.linalg.norm(L[:, :3], axis=1); cells = {}
    for p in L[size > .8][:, 12:15]:
        if bare and abs((math.atan2(p[0], p[2])-bare[0]+math.pi) % math.tau-math.pi) < bare[1] and math.hypot(p[0], p[2]) > 9 and p[1] < 104: continue
        cells.setdefault(tuple((p//cell).astype(int)), []).append(p)
    crown = []
    for ps in cells.values():
        c = np.mean(ps, axis=0); j = int(np.linalg.norm(ends-c, axis=1).argmin()); r = min(5.2, 2.6+len(ps)*.16)*cell/7.5
        if np.linalg.norm(ends[j]-c) > r*.6: tube(M, [ends[j], (ends[j]+c)/2+(0, .8, 0), c], [.36, .24, .12], 3, 14, tone=1.2)
        lump(M, c, r, .62, fine=False, loose=2.4, leaf=(1.6, 2.6), tint=(1.5, 1.7, 1.7), shade=1.25); crown.append(c)
    crown = np.array(crown); cols = {}
    for p in L[size <= .5][:, 12:15][::1 if cell < 8 else 3]: cols.setdefault(tuple(np.round(p[[0, 2]]/1.2).astype(int)), []).append(p)
    for ps in cols.values():                       # strands of small leaves that hang from the crown
        ps = sorted(ps, key=lambda p: -p[1]); top = ps[0]; above = crown[crown[:, 1] > top[1]]
        if not len(above): continue
        c = above[np.linalg.norm(above-top, axis=1).argmin()]
        if np.linalg.norm(c-top) > 5: continue          # a strand that is far from the crown shows as a bare thread
        end = top+(ps[-1]-top)*min(1, 7/max(top[1]-ps[-1][1], 7))-(0, .4, 0); tube(M, [c, top, end], [.09, .07, .05], 3, 14)
        for p in ps:
            p = top+(end-top)*((top[1]-p[1])/max(top[1]-end[1], .1))      # the leaf is on its strand
            x, y, W, H = MASS; uv = [(x+.5*W, y+.5*H)]*3
            for q in (p, p+(0, .8, 0)):     # two leaves, so that the strand is thick with them
                col = np.array((1.8, 2.0, 2.0))*rnd.uniform(.8, 1.1); a = unit(np.array((rnd.gauss(0, 1), 0, rnd.gauss(0, 1))))*.7
                M.tri([q+(0, .8, 0), q+a, q-(0, .8, 0)], uv, col); M.tri([q+(0, .8, 0), q-(0, .8, 0), q-a], uv, col)

V3 = lambda *a: np.array(a, float)

def village_far(M):
    'the village tree for a far view'
    v = lambda *a: np.array(a, float)
    tube(M, [v(0, -.05, 0), v(.06, 1.2, 0), v(0, 2.8, 0)], [.28, .17, .11], 4, 1.6)
    for c, r in [(v(.1, 3.9, 0), 1.15), (v(-.95, 3.05, .25), .92), (v(.9, 2.95, -.4), .88), (v(.25, 3.05, .9), .84), (v(-.3, 3.2, -.85), .84)]:
        tube(M, [v(0, 2.2, 0), c], [.08, .04], 3, 1.6); lump(M, c, r, .82, fine=False, loose=0)

def olmari_far(M, seed='a', cell=9.0, thin=1.0):
    'the giant tree for a far view: the same limbs, and one clump for the leaves of each part of the crown'
    S, chains = skeleton('olmari', seed); ends = []
    for pts, radii in chains:
        if max(radii) < thin: continue
        pts, radii = pts[::3]+[pts[-1]], radii[::3]+[radii[-1]]
        tube(M, pts, radii, 6 if max(radii) > 4 else 3, 13); ends += pts
    ends = np.array(ends); cells = {}
    for p in np.array(S['leaves'])[:, 12:15]: cells.setdefault(tuple((p//(cell, cell*.7, cell)).astype(int)), []).append(p)
    for ps in cells.values():
        if len(ps) < 5: continue
        c = np.mean(ps, axis=0); j = int(np.linalg.norm(ends-c, axis=1).argmin()); r = cell*.72
        if np.linalg.norm(ends[j]-c) > r*.5: tube(M, [ends[j], c], [.4, .15], 3, 13, tone=.8)
        lump(M, c, r, .34, fine=False, loose=0, region=LEAF, shade=2.6)

def grispino(M, far=False):
    'a small thorn tree, 3 to 5 m: grey bark, few leaves and long thorns'
    def thorns(a, b, n, r):
        for _ in range(n):
            p = a+(b-a)*rnd.random(); d = unit(np.cross(b-a, V3(rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))))
            tube(M, [p, p+d*rnd.uniform(.16, .3)], [r, .002], 3, 1.2, tone=1.5)
    def tuft(p):
        for _ in range(7):
            a = unit(V3(rnd.gauss(0, 1), rnd.gauss(0, .6), rnd.gauss(0, 1))); w = unit(np.cross(a, V3(0, 1, .3))); l = rnd.uniform(.12, .2)
            x, y, W, H = MASS; uv = [(x+.5*W, y+.5*H)]*3; col = np.array((2.0, 2.3, 1.4))*rnd.uniform(.8, 1.15)
            M.tri([p, p+a*l*.6+w*l*.35, p+a*l], uv, col, .5); M.tri([p, p+a*l, p+a*l*.6-w*l*.35], uv, col*.9, .5)
    def branch(p, d, l, r, depth):
        pts = [p]
        for _ in range(3): d = unit(d+V3(rnd.uniform(-.6, .6), rnd.uniform(-.25, .45), rnd.uniform(-.6, .6))); pts.append(pts[-1]+d*l/3)
        tube(M, pts, [r, r*.85, r*.7, r*.5], 5 if r > .05 else 3, 1.2)
        if not far:
            for a, b in zip(pts, pts[1:]): thorns(a, b, 2, min(.022, r*.6))
        if depth < (1 if far else 2):
            for i, k in ((1, -1), (2, 1), (3, 0)):
                side = unit(np.cross(d, V3(0, 1, .2)))*k; branch(pts[i], unit(d*.5+side+V3(0, rnd.uniform(.1, .7), 0)), l*.65, r*(.55 if k else .45), depth+1)
        else: tuft(pts[-1]); (far or rnd.random() < .5) and tuft(pts[-2])
    trunk = [V3(0, -.05, 0), V3(.02, .3, 0), V3(-.22, .8, .05), V3(-.05, 1.35, -.04), V3(.16, 1.8, .03), V3(.08, 2.2, 0)]
    tube(M, trunk, [.3, .18, .15, .13, .11, .09], 7, 1.2)
    for a in (.2, 1.6, 3.1, 4.6, 5.6): m = V3(math.cos(a), 0, math.sin(a)); tube(M, [V3(0, .28, 0), m*.25+(0, .06, 0), m*rnd.uniform(.5, .75)-(0, .03, 0)], [.1, .06, .015], 5, 1.2)
    for i, a in ((3, .3), (3, 3.4), (4, 1.9), (4, 5.0), (5, .9), (5, 4.1)): branch(trunk[i], unit(V3(math.cos(a), .55, math.sin(a))), rnd.uniform(.9, 1.2), .07, 0)
    branch(trunk[5], V3(0, 1, 0), 1.1, .08, 0)

def corazzi(M):
    'the young giant tree, 9 to 17 m: thin and straight, with bark as hard as metal'
    H = 14.0; trunk = [V3(0, -.1, 0), V3(0, .5, 0)]+[V3(rnd.uniform(-.05, .05), y, rnd.uniform(-.05, .05)) for y in (2.4, 4.4, 6.4, 8.4, 10.4, 12.2, H)]
    tube(M, trunk, [.75, .46, .4, .36, .32, .27, .21, .14, .06], 10, 2.2, tone=1.15)
    for a in (.4, 1.7, 3.0, 4.2, 5.5): m = V3(math.cos(a), 0, math.sin(a)); tube(M, [m*.2+(0, .8, 0), m*.6+(0, .18, 0), m*1.1-(0, .06, 0)], [.2, .13, .03], 6, 2.2)
    a = 0
    for i in range(17):                            # the limbs of the young tree all point up
        y = 6.8+i*.42; a += 2.4; base = V3(0, y, 0); L = 3.2*(1-i/26)
        end = base+V3(math.cos(a)*L*.75, L*.62, math.sin(a)*L*.75); mid = base+(end-base)*.5-V3(0, .25, 0)
        tube(M, [base, mid, end], [.12, .08, .035], 5, 2.2)
        for p, r in ((end, 1.05), (mid+(0, .15, 0), .7)): lump(M, p, r*rnd.uniform(.85, 1.15), .65, loose=16, leaf=(.35, .55), tint=(1.6, 1.85, 1.4), shade=1.15)
    lump(M, V3(0, H+.2, 0), 1.0, .9, loose=16, leaf=(.35, .55), tint=(1.6, 1.85, 1.4), shade=1.15)

# The paint of a face is the image times its tone. A tone is stored from 0 to 1, so the image holds the rest: one gain for each region
def gains(leaves): return ((LEAF, 3.8), (MASS, 1.8 if leaves == 'leaves-turquoise' else 2.4), (BARK, 1.4))
def gain(uv, leaves): return np.where(uv[:, 1] >= .5, 1.4, np.where(uv[:, 0] < .5, 3.8, gains(leaves)[1][1]))

def brighten(A, leaves):
    a = (np.array(A, 'f4')/255)**2.2
    for (x, y, W, H), g in gains(leaves):
        q = a[int(y*2048):int((y+H)*2048), int(x*2048):int((x+W)*2048)]; q *= g
    return Image.fromarray((np.clip(a, 0, 1)**(1/2.2)*255+.5).astype(np.uint8))

def glb(M, path, image, leaves):
    'the numbers are stored short (KHR_mesh_quantization), and trees with the same paint share one image file'
    p = np.array(M.p, 'f4'); uv = np.array(M.uv, 'f4'); n = len(p)
    mid = (p.max(0)+p.min(0))/2; step = float(np.ptp(p, axis=0).max())/65000
    def pad(a, t): out = np.zeros((n, 4), t); out[:, :a.shape[1]] = a; return out
    q = np.round((p-mid)/step).astype(np.int16)
    data = [(pad(q, np.int16), 5122, 'VEC3', 8, False), (pad(np.round(np.array(M.n)*127), np.int8), 5120, 'VEC3', 4, True),
            (np.round(np.clip(uv, 0, 1)*65535).astype(np.uint16), 5123, 'VEC2', 4, True),
            (pad(np.round(np.clip(np.array(M.c)/gain(uv, leaves)[:, None], 0, 1)*255), np.uint8), 5121, 'VEC3', 4, True)]
    buf, views, acc = b'', [], []
    for i, (a, kind, shape, stride, norm) in enumerate(data):
        raw = a.tobytes(); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(raw), byteStride=stride, target=34962)); buf += raw
        d = dict(bufferView=i, componentType=kind, count=n, type=shape)
        if norm: d['normalized'] = True
        if i == 0: d.update(min=q.min(0).tolist(), max=q.max(0).tolist())
        acc.append(d)
    name = os.path.splitext(os.path.basename(path))[0]
    j = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, name=name, translation=mid.tolist(), scale=[step]*3)],
             meshes=[dict(name=name, primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2, COLOR_0=3), material=0)])],
             materials=[dict(name='painted', doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.95), extensions=dict(KHR_materials_specular=dict(specularFactor=.2)))],
             extensionsUsed=['KHR_materials_specular', 'KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], textures=[dict(source=0, sampler=0)], samplers=[dict()], images=[dict(uri=image)],
             accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))])
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' '*(-len(t) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(t)+len(buf))+struct.pack('<II', len(t), 0x4E4F534A)+t+struct.pack('<II', len(buf), 0x004E4942)+buf)
    print(name, n//3, 'triangles', 'size', np.ptp(p, axis=0).round(1).tolist(), os.path.getsize(path)//1024, 'KB')

from functools import partial
B, G, T_ = 'travel/bark.jpg', 'leaves-green', 'leaves-turquoise'
TREES = [('olmari', olmari, B, G), ('village-tree', village, B, G), ('olmalbi', olmalbi, 'trees/bark-white.jpg', T_), ('grispino', grispino, 'trees/bark-grey.jpg', G), ('corazzi', corazzi, 'trees/bark-metal.jpg', G),
         # lighter copies for views where thousands of trees stand
         ('village-tree-far', village_far, B, G), ('olmari-far', partial(olmari_far, cell=15.0, thin=1.8), B, G), ('olmari-distant', partial(olmari_far, cell=28.0, thin=3.0), B, G), ('grispino-far', partial(grispino, far=True), 'trees/bark-grey.jpg', G),
         ('olmari-grove-0', partial(olmari_far, seed='far0'), B, G), ('olmari-grove-1', partial(olmari_far, seed='far1'), B, G)]
# the sacred tree of each grove has its own shape, because its houses and bridges stand against it
for grove, seed, bare in (('umbraprim', 'a', (-1.8, .8)), ('pluvisem', 'c', None), ('acolinoi', 'd', None), ('tornasel', 'b', None), ('fermafoi', 'e', None), ('nebianova', 'f', None)):
    TREES.append(('olmalbi-'+grove, partial(olmalbi, seed=seed, cell=10.5, bare=bare), 'trees/bark-white.jpg', T_))
made = set()
for name, make, bark, leaves in [t for t in TREES if len(__import__('sys').argv) < 2 or t[0].startswith(__import__('sys').argv[1])]:
    image = 'paint-%s.jpg' % {'travel/bark.jpg': 'green', 'trees/bark-white.jpg': 'white', 'trees/bark-grey.jpg': 'grey', 'trees/bark-metal.jpg': 'metal'}[bark]
    if image not in made: brighten(atlas(bark, leaves), leaves).save(os.path.join(HERE, image), quality=88); made.add(image)
    rnd.seed(name); M = Mesh(); make(M); glb(M, os.path.join(HERE, name+'.glb'), image, leaves)
