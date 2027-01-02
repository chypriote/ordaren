# The painted trees. python3 build.py  (needs numpy and pillow)
# Writes olmari.glb and village-tree.glb: one part, one material and one image. Meters, y up, base on the ground.
# skeleton.mjs first writes olmari.json from the accepted shape in peoples-and-trees/trees.js.
import io, json, math, os, random, struct, subprocess, tempfile
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); MAT = os.path.join(HERE, '..', 'materials')
rnd = random.Random(7)

def atlas():
    'left top: the giant leaf. right top: small leaves. below: bark, with the grain upright'
    A = Image.new('RGB', (2048, 2048))
    A.paste(Image.open(os.path.join(MAT, 'trees', 'leaf-giant.jpg')).resize((1024, 1024)), (0, 0))
    A.paste(Image.open(os.path.join(MAT, 'trees', 'leaves-green.jpg')).resize((1024, 1024)), (1024, 0))
    bark = os.path.join(MAT, 'travel', 'bark.jpg'); own = os.path.exists(bark)
    b = Image.open(bark if own else os.path.join(MAT, 'plain', 'wood.jpg')).convert('RGB').transpose(Image.ROTATE_90)
    if not own: b = Image.fromarray(np.clip(np.array(b)*[.78, .8, .82], 0, 255).astype(np.uint8))   # until the bark sheet is there
    b = b.resize((1024, round(b.height*1024/b.width)))
    for x in (0, 1024):
        for y in range(1024, 2048, b.height): A.paste(b, (x, y))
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

def olmari(M):
    tmp = os.path.join(tempfile.gettempdir(), 'olmari.json')
    subprocess.run(['node', os.path.join(HERE, 'skeleton.mjs'), tmp], check=True)
    S = json.load(open(tmp)); chains = []
    for a, b, ra, rb in S['caps']:                 # join the pieces of one limb
        a, b = np.array(a), np.array(b)
        if chains and np.allclose(chains[-1][0][-1], a): chains[-1][0].append(b); chains[-1][1].append(rb)
        else: chains.append(([a, b], [ra, rb]))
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

def lump(M, c, r, flat=.75):
    'a clump of leaves: a rough ball with flat faces, and loose leaves that break its outline'
    V, F = list(ICO_V), []; mids = {}
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in mids: mids[k] = len(V); V.append(unit(V[a]+V[b]))
        return mids[k]
    for a, b, d in ICO_F:
        x, y, z = mid(a, b), mid(b, d), mid(d, a); F += [(a, x, z), (b, y, x), (d, z, y), (x, y, z)]
    P = [c+v*r*rnd.uniform(.8, 1.15)*np.array((1, flat, 1)) for v in V]
    for f in F:
        uv = M.patch(MASS, r*.62/1.9, r*.55/1.9); up = np.mean([V[i][1] for i in f])
        M.tri([P[i] for i in f], [uv(0, 1), uv(1, 1), uv(.5, 0)], grey(rnd.uniform(1.3, 1.5)+.25*up))
    for i in rnd.sample(range(len(P)), int(r*22)):  # one leaf that sticks out. Its stem is inside the clump
        d = unit(P[i]-c); w = unit(np.cross(d, (rnd.random()-.5, 1, rnd.random()-.5))); l = rnd.uniform(.22, .32)
        stem, mid, tip = P[i]-d*.08, P[i]+d*l*.25, P[i]+d*l*.7
        x, y, W, H = MASS; u, v = x+.5*W, y+.5*H; col = np.array((2.0, 2.15, 1.7))*rnd.uniform(.8, 1.1)*(1+.15*d[1])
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

def glb(M, path, image):
    p = np.array(M.p, 'f4')
    data = [p, np.array(M.n, 'f4'), np.array(M.uv, 'f4'), np.clip(np.array(M.c, 'f4'), 0, 4)]
    buf, views, acc = b'', [], []
    for i, a in enumerate(data):
        raw = a.tobytes(); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(raw), target=34962)); buf += raw
        d = dict(bufferView=i, componentType=5126, count=len(a), type='VEC%d' % a.shape[1])
        if i == 0: d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        acc.append(d)
    b = io.BytesIO(); image.save(b, 'JPEG', quality=88); raw = b.getvalue(); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(raw))); buf += raw+b'\0'*(-len(raw) % 4)
    name = os.path.splitext(os.path.basename(path))[0]
    j = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, name=name)],
             meshes=[dict(name=name, primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2, COLOR_0=3), material=0)])],
             materials=[dict(name='painted', doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.95), extensions=dict(KHR_materials_specular=dict(specularFactor=.2)))],
             extensionsUsed=['KHR_materials_specular'], textures=[dict(source=0, sampler=0)], samplers=[dict()], images=[dict(bufferView=4, mimeType='image/jpeg')],
             accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))])
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' '*(-len(t) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(t)+len(buf))+struct.pack('<II', len(t), 0x4E4F534A)+t+struct.pack('<II', len(buf), 0x004E4942)+buf)
    q = np.ptp(p, axis=0); print(name, len(p)//3, 'triangles', 'size', q.round(1).tolist(), os.path.getsize(path)//1024, 'KB')

image = atlas()
for make, name in ((olmari, 'olmari'), (village, 'village-tree')):
    M = Mesh(); make(M); glb(M, os.path.join(HERE, name+'.glb'), image)
