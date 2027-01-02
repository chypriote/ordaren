# The people of a land in the style of Nico's pictures: each facet of the model is a facet of the paint. Meters, z up, the face looks to -y, x is the left side of a person.
# python3 people.py <out folder> <land> [names of some people]     needs: pip install bpy numpy pillow
import bpy, math, os, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
from PIL import Image
A = lambda *p: np.array(p, float)
parts = []; rg = None                                       # (name, material, triangles)
def add(name, mat, tris, mirror=False, out=None):
    'out: a point inside the part, so that each facet looks away from it'
    tris = [np.array(t, float) for t in tris]; tris = [t for t in tris if np.linalg.norm(np.cross(t[1]-t[0], t[2]-t[0])) > 1e-8]
    if out is not None: tris = [t if np.dot(np.cross(t[1]-t[0], t[2]-t[0]), t.mean(0)-A(*out)) >= 0 else t[::-1] for t in tris]
    mat = mat.replace('low low', 'low'); parts.append((name, mat, tris))
    if mirror: parts.append((name+'.R', mat, [(t*[-1, 1, 1])[::-1] for t in tris]))
def quad(a, b, c, d, flip=False): return [[a, b, c], [a, c, d]] if not flip else [[a, b, d], [b, c, d]]
def strip(P, Q, closed=False):
    n = len(P); return sum([quad(P[i], P[(i+1) % n], Q[(i+1) % n], Q[i], i % 2 == 1) for i in range(n if closed else n-1)], [])
mid = lambda R: np.mean(R, axis=0)
def orient(T, rings):
    C = [mid(R) for R in rings]; Z = np.array([c for c in C])
    for t in T:
        m = np.mean(t, axis=0); c = Z[np.argmin(np.linalg.norm(Z-m, axis=1))]; i = int(np.argmin(np.linalg.norm(Z-m, axis=1))); ax = Z[min(i+1, len(Z)-1)]-Z[max(i-1, 0)]; ax = ax/np.linalg.norm(ax); d = m-c; d = d-ax*(d@ax)
        yield t if np.dot(np.cross(np.array(t[1])-t[0], np.array(t[2])-t[0]), d) >= 0 else t[::-1]
def tube(name, mat, rings, top=False, bottom=False, lip=0, toplip=0, mirror=False):
    T = sum([strip(a, b, True) for a, b in zip(rings, rings[1:])], []); add(name, mat, list(orient(T, rings)), mirror)
    for R, on, l, up in ((rings[0], top, toplip, rings[1]), (rings[-1], bottom, lip, rings[-2])):
        c = mid(R)
        if on: add(name+' end', mat, [[R[i], R[(i+1) % len(R)], c] for i in range(len(R))], mirror, out=mid(up))
        if l: add(name+' rim', mat+' low', strip(R, [c+(p-c)*(1-l) for p in R], True), mirror, out=mid(up))
def oval(c, w, f, b, n, turn=0, p=.9, tilt=(0, 0)):
    'a ring: w to the sides, f to the front, b to the back; point 0 is in front'
    R = []
    for a in np.linspace(0, 2*math.pi, n+1)[:-1]+turn:
        s, k = math.sin(a), math.cos(a); x = math.copysign(abs(s)**p, s)*w; y = -math.copysign(abs(k)**p, k)*(f if k > 0 else b); R.append(A(c[0]+x, c[1]+y, c[2]+x*tilt[0]+y*tilt[1]))
    return R
def surface(tris):
    P = [Vector(p) for t in tris for p in t]; return BVHTree.FromPolygons(P, [(3*i, 3*i+1, 3*i+2) for i in range(len(tris))])
def lock(a, b, side, out, w, r):
    'one lock of fur or hair: root a, tip b, wide to the side, with a ridge'
    s = side/np.linalg.norm(side); o = out/np.linalg.norm(out); m = a+(b-a)*.55; L, R = a-s*w, a+s*w; ml, mr = m-s*w*.95, m+s*w*.95; k0, k1 = a+o*r*.6, m+o*r
    return [[L, k0, k1], [L, k1, ml], [k0, R, mr], [k0, mr, k1], [ml, k1, b], [k1, mr, b]]
def locks(name, mat, top, low, n, r, mirror=False, span=(0, 2*math.pi), jag=.02, lean=.3):
    'a row of locks round an axis. top and low give a point for an angle'
    T = []; st = (span[1]-span[0])/n
    for i in range(n):
        a = span[0]+st*(i+.5)+rg.uniform(-.1, .1)*st; p, q = top(a), low(a+rg.uniform(-lean, lean)*st); q = q+(q-p)/np.linalg.norm(q-p)*rg.uniform(-jag, jag); e = top(a+.05)-top(a-.05); o = np.cross(e, q-p); c = mid([top(x) for x in np.linspace(0, 2*math.pi, 9)[:-1]]); o = o if o@(p-c) > 0 else -o
        L = lock(p, q, e, o, np.linalg.norm(top(a+st/2)-top(a-st/2))*.62, r*rg.uniform(.8, 1.2)) if np.linalg.norm(q-p) > .03 else []; T += [t if np.cross(np.array(t[1])-t[0], np.array(t[2])-t[0])@o > 0 else t[::-1] for t in L]
    add(name, mat, T, mirror)

PATTERN = os.environ.get('PATTERN', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'materials', 'characters', 'patterned'))
# ---------- who stands in a land: six bodies with three faces each, a guard, a bandit and the others
SKINS = ['#aa6c47', '#8a5337', '#ba7f58']
FURS = dict(brown=('#4a2e20', '#5a3822'), dark=('#2c201c', '#34241c'), russet=('#70361c', '#7c3e20'), grey=('#7c756c', '#867e74'), white=('#9e978c', '#a69f94'))      # hair, fur of the arms
#          legs torso head  width: hip waist shoulder   depth  stoop(deg)
BODIES = {'man': (1.00, 1.00, 1.00, (1.00, 1.00, 1.00), 1.00, 0), 'woman': (.955, .950, .965, (1.08, .88, .86), .94, 0), 'heavy': (.965, 1.00, 1.02, (1.30, 1.48, 1.18), 1.42, 0),
          'old man': (.955, .945, .995, (.93, .92, .91), .93, 15), 'old woman': (.895, .895, .955, (.98, .86, .82), .92, 21), 'child': (.600, .640, 1.04, (.68, .70, .66), .74, 0)}
#          face: cheek jaw chin nose     skin  fur      mane  wrap        tail
FACES = [((1.00, 1.00, 0, 1.00), 0, 'brown', 1.0, 'shoulder', False), ((1.05, 1.11, -4, .86), 1, 'dark', .72, 'back', True), ((.95, .89, 5, 1.16), 2, 'russet', 1.2, 'shoulder', False)]
def eyes(*v): return dict(zip(('wide', 'up', 'low', 'tilt', 'gap', 'brow', 'slant', 'arch', 'thick', 'pupil', 'iris'), v))
EYES = [eyes(1.00, 1.0, 1.0, 0, 0, 0, 0, 0, 1.0, 1.0, '#3b2417'), eyes(1.05, 1.10, 1.06, 0, .4, 1.2, 0, 1.2, .85, 1.04, '#452c18'), eyes(1.04, .74, .84, 1.0, 0, -.5, 1.3, 0, 1.15, .97, '#2c1b11'),       # as the picture; open; narrow and slanted
        eyes(.93, .90, .90, 0, -.8, -.8, -.8, 0, 1.2, .96, '#291910'), eyes(1.02, .88, 1.04, -1.1, .8, .4, -1.4, .4, .95, 1.0, '#5a3f1f'), eyes(.97, 1.05, .88, .6, .3, 0, .6, .9, 1.05, .98, '#40402a')]   # small; drooping, amber; green brown
NOSES = [dict(long=l, out=o, wide=w, hump=h) for l, o, w, h in ((0, 1.0, 1.0, 0), (-2.5, .88, 1.14, -1), (3, 1.12, .93, 0), (1, 1.06, 1.0, 3), (-1.5, 1.04, .86, -1.5), (1.5, .92, 1.2, 1))]
MOUTHS = [dict(wide=w, upper=u, lower=l, corner=c, drop=d) for w, u, l, c, d in ((1.0, 1.0, 1.0, 0, 0), (1.12, .85, .9, .7, 0), (.93, 1.08, 1.1, 0, .5), (1.05, 1.15, 1.12, -.3, -.5), (1.06, .7, .78, -.9, .8), (.95, .88, 1.14, .8, -.3))]
def reface(FV, f):
    cheek, jaw, chin, nose = f; out = {}
    for k, (x, py, sx) in FV.items():
        x *= jaw if py > 290 else cheek
        if py > 320: py += chin*(py-320)/26
        if k[0] == 'n' and k != 'nl' or k in ('c4', 'c5', 'c6'): sx = 707-(707-sx)*nose
        out[k] = (x, py, sx)
    return out
def features(FV, E, N, M):
    out = {}
    for k, (x, py, sx) in FV.items():
        if k[0] in 'el': py = 262.5+(py-262.5)*(E['up'] if py < 262.5 else E['low'])-E['tilt']*(x-25)/14; x = 25+E['gap']+(x-25)*E['wide']
        if k[0] == 'n' and k != 'nl' or k in ('c4', 'c5', 'c6'):
            sx = 707-(707-sx)*N['out']-N['hump']*(k in ('c4', 'n2')); py += N['long']*min(1, max(0, (py-262)/25))
            if k not in ('n1', 'n4'): x *= N['wide']
        if k[0] == 'm': py = 314+(py-314)*(M['upper'] if py < 314 else M['lower'])-M['corner']*(x/18)**2+M['drop']; x *= M['wide']
        out[k] = (x, py, sx)
    return out
def warp(p, body):
    'the body of the man becomes another body'
    L, T, K, (hip, waist, sh), dep, stoop = BODIES[body]; x, y, z = p; t = min(1, max(0, (z-1.40)/.12)); head = t*t*(3-2*t); Z = (0, .55, .85, 1.08, 1.36)
    wx = np.interp(z, Z, ((hip+L)/2, hip, hip, waist, sh)); wy = np.interp(z, Z, ((1+dep)/2, (1+dep)/2, dep if dep < 1 else 1+(dep-1)*.7, dep, 1+(dep-1)*.35 if dep > 1 else dep))
    by = y*(1+(wy-1)*1.25) if dep > 1 and y < 0 else y*wy; nx = x*wx*(1-head)+x*K*head; ny = by*(1-head)+(-.035+(y+.035)*K)*head; neck = .85*L+.60*T
    nz = z*L if z < .85 else .85*L+(z-.85)*T if z < 1.45 else neck+(z-1.45)*K
    if stoop:
        pv = .98*L; t = min(1, max(0, (nz-pv)/.34)); a = math.radians(stoop)*t*t*(3-2*t)
        if a > 0: a -= math.radians(stoop)*.6*head; dz = nz-pv; ny, nz = ny*math.cos(a)-dz*math.sin(a), pv+ny*math.sin(a)+dz*math.cos(a)      # the back bends, the head stays almost level
    return A(nx, ny, nz)
# ---------- the face of strong lines has its own numbers
SKINS_A = ['#b4713f', '#975830', '#c48353']
FACES_A = [((1.00, 1.00, 0, 1.00), 0, 'brown', 1.0, 'shoulder', False), ((1.16, 1.32, -9, .66), 1, 'dark', .72, 'back', True), ((.86, .74, 12, 1.5), 2, 'russet', 1.2, 'shoulder', False)]
NOSES_A = [dict(long=l, out=o, wide=w, hump=h) for l, o, w, h in ((0, 1.0, 1.0, 0), (-8, .62, 1.45, -3), (9, 1.35, .85, 0), (3, 1.2, 1.0, 9), (-5, 1.15, .65, -6), (5, .72, 1.6, 2))]
MOUTHS_A = [dict(wide=w, upper=u, lower=l, corner=c, drop=d) for w, u, l, c, d in ((1.0, 1.0, 1.0, 0, 0), (1.4, .75, .8, 2.5, 0), (.86, 1.3, 1.35, 0, 1), (1.15, 1.5, 1.4, -1, -2), (1.2, .45, .6, -4, 2), (.88, .8, 1.5, 3.5, -1))]
EYES_A = [eyes(1.00, 1.0, 1.0, 0, 0, 0, 0, 0, 1.0, 5.5, '#4a2a18'), eyes(1.22, 1.6, 1.25, 0, 1, 4, 0, 4, .6, 6.4, '#5a3a1c'), eyes(1.12, .50, .55, 3.5, 0, -2, 4, 0, 1.5, 4.6, '#341e10'),        # as the picture; large and round; narrow and slanted
        eyes(.78, .85, .85, 0, -2.5, -3, -3, 0, 1.7, 4.4, '#2e1a0e'), eyes(1.05, .80, 1.2, -3.5, 2.5, 2, -4.5, 1, .9, 5.4, '#7a5220'), eyes(.95, 1.3, .7, 1.5, 1, 0, 1.5, 3, 1.15, 5.0, '#4e4a28')]   # small and close; drooping, amber; green brown
def reface_a(FV, f):
    cheek, jaw, chin, nose = f; out = {}
    for k, (x, py, sx) in FV.items():
        x *= jaw if py > 290 else cheek
        if py > 320: py += chin*(py-320)/26
        if k in ('n1', 'n2', 'c4', 'c5', 'c6'): sx = 706-(706-sx)*nose
        out[k] = (x, py, sx)
    return out
def features_a(FV, E, N, M):
    out = {}
    for k, (x, py, sx) in FV.items():
        if k in ('ei', 'et', 'eo', 'eb'): py = 262+(py-262)*(E['up'] if py < 262 else E['low'])-E['tilt']*(x-24)/14; x = 24+E['gap']+(x-24)*E['wide']
        if k in ('n1', 'n2', 'c4', 'c5', 'c6'):
            sx = 706-(706-sx)*N['out']
            if k in ('n2', 'c5', 'c6'): py += N['long']
        if k in ('c3', 'c4'): sx -= N['hump']*(1 if k == 'c4' else .6)
        if k in ('n1', 'n2'): x *= N['wide']
        if k == 'm': x *= M['wide']; py += M['drop']-M['corner']
        out[k] = (x, py, sx)
    return out
BOLD = ('Man 1', 'Woman 1', 'Woman 3', 'Heavy 1', 'Old Man 1', 'Child 1', 'Guard', 'Monk woman', 'Ruler', 'Followed monk')      # the face that each person has is Nico's choice
def crowd(land): return tuple([a if a['name'] in BOLD else b for a, b in zip(*g)] for g in zip(crowd_of(land, True), crowd_of(land, False)))
def crowd_of(land, bold):
    FA, EY, NO, MO = (FACES_A, EYES_A, NOSES_A, MOUTHS_A) if bold else (FACES, EYES, NOSES, MOUTHS); S = []
    for b, body in enumerate(BODIES):
        for f, (face, skin, fur, mane, wrap, tail) in enumerate(FA):
            if 'woman' in body: face, mane = (face[0]*.96, face[1]*.86, face[2]-2, face[3]*.9), mane*1.5
            if body.startswith('old'): fur = ('grey', 'white', 'grey')[f]
            if body == 'child': face, wrap = (face[0]*1.13, face[1]*1.02, face[2]-(10 if bold else 6), face[3]*(.5 if bold else .78)), 'back'
            if body == 'heavy' and f == 1: mane *= 1.5
            S.append(dict(name=f'{body.title()} {f+1}', body=body, face=face, skin=skin, fur=fur, mane=mane, wrap=wrap, tail=tail, role='', kind='', col=b, row=f))
    S.append(dict(name='Guard', body='man', face=(1.04, 1.1, 0, 1.1), skin=1, fur='brown', mane=.85, wrap='none', tail=False, role='guard', kind='', col=6, row=0))
    S.append(dict(name='Bandit', body='man', face=(.94, 1.05, 2, 1.15), skin=0, fur='dark', mane=1.25, wrap='back', tail=False, role='bandit', kind='', col=6, row=1))
    dye = {'tranelle-dry': 'purple', 'tranelle-water': 'brown', 'varagne': 'orange', 'neresol': 'green', 'medrenne': 'red', 'mirova': 'silver-green'}[land]     # the rich wear a dye of another land
    O = [('Monk woman', 'Woman 2', 'monk', ''), ('Monk man', 'Man 3', 'monk', ''), ('Prisoner', 'Man 2', 'prisoner', ''), ('Rich woman', 'Woman 3', 'rich', dye+'-medium'), ('Rich man', 'Man 1', 'rich', dye+'-medium'), ('Ruler', 'Heavy 2', 'ruler', dye+'-intricate'), ('Followed monk', 'Old Woman 2', 'monk', '')]+[('Priest', 'Old Man 1', 'priest', '')]*(land == 'tranelle-dry')
    o = [dict(next(x for x in S if x['name'] == like), name=n, kind=k, cloth=c, wrap='none', tail=False, hair=r, col=i, row=0) for i, ((n, like, k, c), r) in enumerate(zip(O, (0, 9, 9, 0, 9, 9, 2, 9)))]
    for group in (S, o):
        for i, s in enumerate(group):
            s.update(land=land, style='bold' if bold else 'quiet', seed=4+i+50*(group is o), eyes=dict(EY[i % 6]), nose=dict(NO[(i+i//6*2+1) % 6]), mouth=MO[(i*5+i//6+3) % 6]); s.setdefault('hair', s['row'] if 'woman' in s['body'] else 9)
            if s['body'] == 'child': e, n = s['eyes'], s['nose']; k = (1.1, 1.15, .65, 1.1, .65, 5, -3) if bold else (1.04, 1.08, .75, 1.05, .85, 2, -1); e.update(wide=e['wide']*k[0], up=e['up']*k[1], thick=k[2], pupil=e['pupil']*k[3]); n.update(out=n['out']*k[4], long=n['long']-k[5], hump=k[6])
    if land in ('tranelle-water', 'varagne', 'medrenne'):                       # a cape or a coat leaves no room for a blanket on the shoulder
        for s in S: s['wrap'] = 'back' if s['wrap'] == 'shoulder' else s['wrap']
    S[0].update(nose=NO[0], mouth=MO[0])        # the man of the picture
    o[5]['mane'] = .45; S[18]['mane'] = .75      # a cape and a high collar leave less room for hair
    return S, o

def girth(z): return [np.interp(-z, [-q for q in (1.45, 1.418, 1.375, 1.30, 1.20, 1.09, .985, .84, .68, .50, .315)], v) for v in ((.070, .125, .178, .190, .182, .172, .166, .196, .218, .238, .254), (.064, .090, .122, .156, .162, .156, .152, .166, .182, .198, .214), (.078, .092, .112, .142, .146, .136, .124, .136, .156, .178, .200))]
def cap_of_skin(hat, KX, cheek, jaw, drop):
    C = [hat(z, r, r, t, 12) for z, r, t in ((1.778, .040, .02), (1.752, .083, .06), (1.708, .108, .14), (1.664, .115, .20))]; tube('Cap', 'mantle', C, top=True); rim = [hat(z, r, r, .20, 12) for z, r in ((1.676, .116), (1.668, .130), (1.648, .128), (1.642, .112))]; tube('Cap fur', 'hidefur', rim)
    J = max(jaw, cheek*.9); P = [A(.112*KX, -.030, 1.640), A(.098*max(J, cheek), -.072, 1.560), A(.070*J, -.098, 1.492-drop*.4), A(.030*J, -.108, 1.452-drop), A(0, -.108, 1.446-drop)]
    S_ = surface([t for n, _, T in parts if n.startswith(('Face', 'Head', 'Lip', 'Nostril')) for t in T]); c = A(0, -.045, 1.57); P = [A(*[np.interp(q, range(5), [p[k] for p in P]) for k in range(3)]) for q in (0, .5, 1, 1.5, 2, 2.5, 3, 4)]; hit = [S_.ray_cast(Vector(p+(p-c)), Vector(c-p))[0] for p in P]; P = [np.array(h)+(p-c)/np.linalg.norm(p-c)*.006 for h, p in zip(hit, P)]; P[0] = A(P[0][0], P[0][1], 1.650); P[-1][0] = 0      # the string lies on the skin
    for s in (1, -1):
        L, R, I = [], [], []
        for k, p in enumerate(P): t = P[min(k+1, 7)]-P[max(k-1, 0)]; o = p-c; w = np.cross(t, o); w = w/np.linalg.norm(w)*.0055; L.append((p-w)*[s, 1, 1]); R.append((p+w)*[s, 1, 1]); I.append((c+(p-c)*.93)*[s, 1, 1])
        add('Cap string', 'leather', strip(L, R), out=c)
        for e in (L, R): m = mid(P)*[s, 1, 1]; add('Cap string', 'leather', strip(e, [a*.3+b*.7 for a, b in zip(e, I)]), out=m)

def iron_hat(hat):
    C = [hat(z, r, r, .06, 12) for z, r in ((1.800, .036), (1.780, .078), (1.738, .101), (1.678, .112))]; B = [hat(1.650, .220, .220, .07, 12), hat(1.640, .218, .218, .07, 12), hat(1.660, .088, .088, .06, 12)]
    tube('Hat', 'iron', C, top=True); add('Hat brim', 'iron', strip(C[-1], B[0], True), out=(0, 0, 1.2)); add('Hat edge', 'iron', strip(B[0], B[1], True), out=(0, 0, 1.645)); add('Hat under', 'iron', strip(B[1], B[2], True), out=(0, 0, 2.2))
    tube('Hat band', 'iron low', [hat(1.700, .111, .111, .06, 12), hat(1.682, .116, .116, .06, 12)])
def crown(K):
    'a head with no hat: the hair covers it'
    C = [[p*[K, 1, 1] for p in oval((0, HY+.018, z), w, f, b, 12, tilt=(0, .0))] for z, w, f, b in ((1.738, .030, .034, .036), (1.726, .070, .066, .076), (1.694, .100, .085, .100), (1.650, .106, .040, .112), (1.610, .106, .030, .112))]; tube('Crown', 'hair', C, top=True)
    P = lambda a, z, w, b, f: A(math.sin(a)*w*K, HY+.018-math.cos(a)*(f if math.cos(a) > 0 else b), z+.0*a)
    for k, (z0, w0, b0, f0, z1, w1, b1, f1, n) in enumerate(((1.735, .036, .040, .038, 1.690, .106, .106, .088, 9), (1.715, .082, .086, .072, 1.650, .116, .122, .090, 12))): locks('Crown locks %d' % k, 'hair', lambda a: P(a, z0, w0, b0, f0), lambda a: P(a, z1+(.024 if math.cos(a) > .3 else 0)*(k == 1), w1, b1, f1), n, .012, jag=.010)
    locks('Crown locks 2', 'hair', lambda a: P(a, 1.668, .104, .108, .04), lambda a: P(a, 1.585, .114, .124, .03), 10, .012, span=(math.pi*.45, math.pi*1.55), jag=.016)

# ---------- one person
PX = .00177; HY = -.035
H = lambda x, py, sx: A(x*PX, (sx-785)*PX+.035, (1175-py)*PX)
FACE_A = dict(c0=(0, 222, 712), c1=(0, 240, 701), c2=(0, 253, 699), c3=(0, 262, 705), c4=(0, 279, 693), c5=(0, 290, 684), c6=(0, 297, 701),
          c7=(0, 303, 699), c8=(0, 310, 698), c9=(0, 318, 700), c10=(0, 325, 705), c11=(0, 334, 699), c12=(0, 346, 712),
          b1=(10, 250, 697), b2=(27, 246, 697), b3=(44, 252, 714), f1=(22, 222, 722), f2=(26, 236, 705), f3=(45, 234, 728), t1=(50, 250, 738),
          ei=(10, 262, 709), et=(22, 255, 704), eo=(40, 261, 715), eb=(24, 268, 707), n1=(7, 277, 701), n2=(13, 292, 700),
          k1=(14, 274, 706), k2=(37, 274, 706), k3=(49, 266, 736), h=(29, 298, 711), j1=(44, 308, 738), m=(18, 310, 706), j2=(34, 332, 718), j3=(21, 343, 708))
FT = ['c0 c1 f2 3', 'c0 f2 f1 3', 'f1 f2 f3 2', 'f2 b2 b3 3', 'f2 b3 f3 2', 'c1 b1 b2 3', 'c1 b2 f2 4', 'c1 c2 b1 4', 'f3 b3 t1 1',
      'c2 c3 b1 3', 'c3 ei b1 1', 'b1 ei et 1', 'b1 et b2 2', 'b2 et eo 1', 'b2 eo b3 2', 'b3 eo t1 1', 'eo k3 t1 1',
      'c3 c4 n1 4', 'c3 n1 ei 2', 'c4 c5 n2 3', 'c4 n2 n1 3', 'c5 c6 n2 1', 'ei n1 k1 2', 'n1 n2 k1 2', 'ei k1 eb 2', 'eb k1 k2 3', 'eb k2 eo 3', 'eo k2 k3 2',
      'k1 h k2 3', 'n2 h k1 3', 'n2 m h 2', 'k2 h j1 1', 'k2 j1 k3 1', 'c6 c7 n2 2', 'n2 c7 m 3', 'c7 c8 m 2', 'c8 c9 m 2', 'c9 c10 m 2',
      'h m j2 2', 'h j2 j1 1', 'm c10 c11 3', 'm c11 j2 2', 'j2 c11 j3 2', 'c11 c12 j3 1']
FT += ['ei et eb 1', 'et eo eb 1']
FACE_B = dict(c0=(0, 222, 712), c1=(0, 240, 701), c2=(0, 252, 700), c3=(0, 261, 705), c4=(0, 277, 694), c5=(0, 288, 684.5), c6=(0, 295.5, 697), c7=(0, 300, 699.5), c10=(0, 329.5, 704.5), cu=(9, 329, 705.5), c11=(0, 338, 699), c12=(0, 348, 712),
          f1=(22, 222, 722), f2=(26, 236, 705), f3=(45, 234, 728), b1=(8, 250, 699.5), b2=(25, 245.5, 696.5), b3=(45, 250.5, 715), t1=(50, 250, 738), k3=(49.5, 268, 736),
          l0=(10, 263, 708.5), l1=(16, 255.3, 704.5), l2=(25, 253.2, 703), l3=(34, 255, 706.5), l4=(42.5, 262, 717), e0=(13.5, 264, 710), e1=(18, 259.4, 706), e2=(25, 257.9, 704.8), e3=(32, 259.2, 707.3), e4=(38.5, 262.8, 714), e5=(32, 266.4, 709), e6=(25, 267.4, 707.5), e7=(18, 266.4, 709), ec=(25, 262.6, 705.4),
          u1=(15, 271.5, 708.5), u2=(26, 273.5, 707), u3=(37, 270.5, 711.5), k1=(16, 281, 706.5), k2=(36, 281, 709.5), h=(31, 300, 714), nl=(18, 298, 706.5), j1=(45, 308, 738), j2=(35.5, 335, 721), j3=(21, 346, 710), ch=(11, 337, 702),
          n1=(4, 262, 707), n2=(4.2, 277, 696.5), n3=(5.2, 287.5, 688.5), n4=(8.5, 270, 707.5), n5=(10, 281.5, 701.5), n6=(12, 289.5, 700), n7=(9.5, 295, 703.5), n8=(3.6, 295.3, 697), n9=(4.6, 291.8, 693.5), n10=(8, 293.3, 702),
          ma=(0, 305.6, 697), mb=(4.5, 304.3, 697), mc=(13, 308.8, 701.5), m=(20, 314.6, 708.5), md=(0, 309.6, 694), me=(6.5, 309.2, 695), mf=(0, 313.8, 697.5), mg=(7.5, 313.2, 698.5), mh=(0, 315.1, 698), mi=(7.5, 314.5, 699), ml=(0, 319.6, 694), mn=(8, 318.8, 696), mp=(0, 325.2, 700), mq=(9.5, 323.6, 702))
RIM = 'c0 c1 c2 c3 c4 c5 c6 c7 ma md mf mh ml mp c10 c11 c12 j3 j2 j1 k3 t1 f3 f1'.split()      # once round the half of a face
LINES = ['l0 l1 l2 l3 l4', 'e0 e1 e2 e3 e4 e5 e6 e7 e0', 'c3 n1 n2 n3', 'n4 n5 n6 n7 n8 c6', 'n8 n9 n10 n7', 'u1 u2 u3', 'l0 u1', 'u3 l4', 'l0 e0', 'l4 e4', 'nl m', 'ma mb mc m', 'md me m', 'mf mg m', 'mh mi m', 'ml mn m', 'mp mq m', 'c10 cu m', 'c11 ch j3']
def person(S):
    global parts, rg
    parts = []; rg = np.random.default_rng(S['seed'])
    # ---------- head: the face that Nico accepted, point by point: across from the middle, height and depth in the pixels of its picture
    if S['style'] == 'bold':                    # the face with strong lines: the eyes, the brows and the lips lie on the skin
        FV = features_a(reface_a(FACE_A, S['face']), S['eyes'], S['nose'], S['mouth']); E, N_, M_ = S['eyes'], S['nose'], S['mouth']; cheek, jaw, chin, _ = S['face']
        KX = max(cheek, .9*jaw); KH = max(KX, .93); wide = lambda R, k: [p*[k, 1, 1] for p in R]; drop = chin*PX
        inh = (0, HY+.02, 1.58); FP = {k: H(*v) for k, v in FV.items()}
        for q in range(5): add('Face %d' % q, 'skin', [[FP[k] for k in f.split()[:3]] for f in FT if f.endswith(' %d' % q)] or [], True, out=inh)
        SIDE = [FP[k] for k in ('c0', 'f1', 'f3', 't1', 'k3', 'j1', 'j2', 'j3', 'c12')]; B1 = [A(*p) for p in ((0, -.02, 1.705), (.045, -.01, 1.702), (.084, -.012, 1.672), (.092, -.012, 1.640), (.093, -.010, 1.600), (.086, -.012, 1.535), (.064, -.020, 1.490), (.034, -.034, 1.474), (0, -.040, 1.470))]; B1 = [p*[KX, 1, 1]-A(0, 0, drop*.6*(i > 5)) for i, p in enumerate(B1)]; B2 = [A(p[0]*.72, .055, min(p[2], 1.655)+.012*(i > 4)) for i, p in enumerate(B1)]
        add('Head', 'skin', strip(SIDE, B1)+strip(B1, B2)+strip(B2, [A(0, .072, min(p[2], 1.650)) for p in B2]), True, out=inh)
        FS = surface([t for n, _, T in parts if n.startswith('Face') for t in T])
        def on(x, z, d=.0012, S=None, side=-1):
            h = S.ray_cast(Vector((x, side, z)), Vector((0, -side, 0))); return np.array(h[0])+A(0, side*d, 0)
        L_ = lambda P: [on(x*PX, (1175-py)*PX, d*PX, FS) for x, py, d in P]     # eyes, brows and lips lie on the face: across, height, and how far in front, in pixels
        def Ey(x, y): y = 262+(y-262)*(E['up'] if y < 262 else E['low'])-E['tilt']*(x-24)/14; return 24+E['gap']+(x*cheek-24)*E['wide'], y
        def fan(name, mat, P, c): Q_ = L_(P); k = L_([c])[0]; add(name, mat, [[k, Q_[i], Q_[(i+1) % len(Q_)]] for i in range(len(Q_))], True, out=(k[0], .1, k[2]))
        fan('Eye', 'white', [(*Ey(x, y), .5) for x, y in ((12, 262), (18, 257.5), (28, 256.5), (38, 261), (28, 266.5), (19, 266.5))], (*Ey(24, 262), 1.1))
        ex, ey = Ey(24.5, 261.3); pu = E['pupil']/5.5; op = min(1, (E['up']+E['low'])/2)*.9; ci = lambda k, d: [(ex+k*pu*math.cos(t), ey-k*pu*op*math.sin(t), d) for t in np.linspace(0, 2*math.pi, 9)[:-1]]; fan('Iris', 'iris', ci(5.2, 1.3), (ex, ey, 1.7)); fan('Pupil', 'black', ci(2.5, 2), (ex, ey, 2.1))
        LI = [Ey(*p) for p in ((11, 262), (18, 257.5), (28, 256.5), (39.5, 261))]; add('Lid', 'hair', strip(L_([(x, y-2.3, 1.2) for x, y in LI]), L_([(x, y+.3, 2.1) for x, y in LI])), True, out=inh)
        bx = [min(x+E['gap'], 46)*cheek for x in (8, 12, 17, 22, 27, 32, 37, 41, 45)]; bz = [np.interp(x, (8, 22, 34, 45), (252, 246, 246, 252))-E['brow']-E['slant']*(x-26)/18-E['arch']*np.interp(x, (8, 16, 36, 45), (0, 1, 1, .3)) for x in (8, 12, 17, 22, 27, 32, 37, 41, 45)]
        def skin_at(x, py, d): h = FS.ray_cast(Vector((x*PX, -1, (1175-py)*PX)), Vector((0, 1, 0))); return np.array(h[0])+np.array(h[1])*d*PX*(1 if h[1][1] < 0 else -1)
        for lift in (2.2, 2.8, 3.4, 4, 4.8, 5.6):       # as low on the skin as it can lie
            BW = [[skin_at(x, y+q*E['thick'], lift) for x, y in zip(bx, bz)] for q in (-3, -1.3, .4, 2)]; BT = sum([strip(a, b) for a, b in zip(BW, BW[1:])], [])
            if not surface(BT).overlap(FS): break
        add('Brow', 'hair', BT, True, out=inh)
        for W_, z_ in ((BW[0], 1.5), (BW[-1], 1.8)): add('Brow side', 'hair', strip(W_, [p+A(0, .012, 0) for p in W_]), True, out=(0, HY-.05, z_))
        add('Nostril', 'skin low', [[FP['c5']*.45+FP['c6']*.55+A(.003, -.0008, -.0008), FP['c5']*.2+FP['n2']*.6+FP['c6']*.2+A(0, -.0008, -.0008), FP['c6']*.6+FP['n2']*.4+A(0, -.0008, -.0008)]], True, out=inh)
        LP = lambda P: L_([(x*M_['wide'], 310+(y-310)*(M_['upper'] if y < 310 else M_['lower'])-M_['corner']*(x/18)**2+M_['drop'], d) for x, y, d in P]); mi = lambda q: LP(((0, 310.6+q, .9), (8, 309.8+q, .9), (18.5, 310+q*.4, .5)))
        add('Lip', 'lip', strip(LP(((0, 304.5, .2), (7, 303.5, .2), (18.5, 309.5, .2))), LP(((0, 307, 2.4), (8, 306.3, 2.2), (18.5, 309.8, .5))))+strip(LP(((0, 307, 2.4), (8, 306.3, 2.2), (18.5, 309.8, .5))), mi(-.6)), True, out=inh)
        LW = LP(((0, 314, 2.8), (9, 313.5, 2.4), (18.5, 310.4, .5))); add('Lip low', 'lip light', strip(mi(.6), LW)+strip(LW, LP(((0, 319, .2), (9, 318, .2), (18.5, 310.8, .2)))), True, out=inh); add('Mouth', 'mouth', strip(mi(-.8), mi(.8)), True, out=inh)
    else:                                         # the quiet face: all its parts are one skin
        FV = features(reface(FACE_B, S['face']), S['eyes'], S['nose'], S['mouth']); E, N_, M_ = S['eyes'], S['nose'], S['mouth']; cheek, jaw, chin, _ = S['face']
        KX = max(cheek, .9*jaw); KH = max(KX, .93); wide = lambda R, k: [p*[k, 1, 1] for p in R]; drop = chin*PX
        inh = (0, HY+.02, 1.58); FP = {k: H(*v) for k, v in FV.items()}
        def grow(brow):
            K = list(FV); q = K.index; return K, delaunay_2d_cdt([Vector((FV[k][0], FV[k][1])) for k in K], [(q(u), q(v)) for l in LINES+brow for u, v in zip(l.split(), l.split()[1:])]+[(q(u), q(v)) for u, v in zip(RIM, RIM[1:]+RIM[:1])], [], 1, .001)
        K_, CD = grow([]); SK = surface([[FP[K_[CD[3][v][0]]] for v in f] for f in CD[2]])
        bx = [min(x+E['gap'], 45.5)*cheek for x in (9, 14, 20, 27, 34, 40, 45)]; bz = [np.interp(x, (9, 20, 30, 45), (251, 245.5, 244.5, 250))-E['brow']-E['slant']*(x-26)/18-E['arch']*np.interp(x, (9, 18, 34, 45), (0, 1, 1, .3)) for x in (9, 14, 20, 27, 34, 40, 45)]
        for i, (x, y, w) in enumerate(zip(bx, bz, (.75, 1, 1, .9, .7, .45, 0))):           # the brow is a part of the skin
            for g, s in (('g', -1), ('d', 1))[:1+(w > 0)]: py = y+s*(1.8 if 'woman' in S['body'] or S['body'] == 'child' else 2.5)*w*E['thick']; h_ = SK.ray_cast(Vector((x*PX, -1, (1175-py)*PX)), Vector((0, 1, 0)))[0]; FV[f'{g}{i}'] = (x, py, (h_[1]-.035)/PX+785-.8*(w > 0)); FP[f'{g}{i}'] = H(*FV[f'{g}{i}'])
        K_, CD = grow(['g0 g1 g2 g3 g4 g5 g6 d5 d4 d3 d2 d1 d0 g0'])
        inside = lambda c, P: sum((P[i][1] > c[1]) != (P[i-1][1] > c[1]) and c[0] < (P[i-1][0]-P[i][0])*(c[1]-P[i][1])/(P[i-1][1]-P[i][1])+P[i][0] for i in range(len(P))) % 2 == 1
        ZONE = [(nm, mat, [FV[k] for k in z.split()]) for nm, mat, z in (('Brow', 'brow', 'g0 g1 g2 g3 g4 g5 g6 d5 d4 d3 d2 d1 d0'), ('Eye', 'white', 'e0 e1 e2 e3 e4 e5 e6 e7'), ('Lid', 'lid', 'l0 l1 l2 l3 l4 e4 e3 e2 e1 e0'), ('Lip', 'lip', 'ma mb mc m mg mf md'), ('Mouth', 'mouth', 'mf mg m mi mh'), ('Lip low', 'lip light', 'mh mi m mq mp ml'), ('Nostril', 'skin low', 'n9 n10 n7 n8'))]; GR = {}
        assert len(CD[0]) == len(K_), 'lines of the face cross'
        for f in CD[2]:
            o_ = [CD[3][v][0] for v in f]; c = np.mean([FV[K_[v]][:2] for v in o_], 0); T_ = [FP[K_[v]] for v in o_]; n_ = np.cross(T_[1]-T_[0], T_[2]-T_[0]); n_ = n_/np.linalg.norm(n_); n_ = -n_ if n_[1] > 0 else n_
            nose = {K_[v] for v in o_} <= set('c2 c3 c4 c5 n1 n2 n3'.split()); z = next(((nm, mat) for nm, mat, P in ZONE if inside(c, P)), None) or ('Face %d' % int(np.clip(round(1.2+2.6*(-.75*n_[1]+.65*n_[2]-.25*n_[0]-.35)+1.2*nose), 0, 4)), 'skin'); GR.setdefault(z, []).append(T_)
        for (nm, mat), T_ in GR.items(): add(nm, mat, T_, True, out=inh)
        SIDE = [FP[k] for k in ('c0', 'f1', 'f3', 't1', 'k3', 'j1', 'j2', 'j3', 'c12')]; B1 = [A(*p) for p in ((0, -.02, 1.705), (.045, -.01, 1.702), (.084, -.012, 1.672), (.092, -.012, 1.640), (.093, -.010, 1.600), (.086, -.012, 1.535), (.064, -.020, 1.490), (.034, -.034, 1.474), (0, -.040, 1.470))]; B1 = [p*[KX, 1, 1]-A(0, 0, drop*.6*(i > 5)) for i, p in enumerate(B1)]; B2 = [A(p[0]*.72, .055, min(p[2], 1.655)+.012*(i > 4)) for i, p in enumerate(B1)]
        add('Head', 'skin', strip(SIDE, B1)+strip(B1, B2)+strip(B2, [A(0, .072, min(p[2], 1.650)) for p in B2]), True, out=inh)
        FS = surface([t for n, _, T in parts if n.startswith(('Face', 'Eye', 'Lid', 'Lip', 'Mouth', 'Nostril', 'Brow')) for t in T])
        def on(x, z, d=.0012, S=None, side=-1):
            h = S.ray_cast(Vector((x, side, z)), Vector((0, -side, 0))); return np.array(h[0])+A(0, side*d, 0)
        L_ = lambda P: [on(x*PX, (1175-py)*PX, d*PX, FS) for x, py, d in P]     # eyes, brows and lips lie on the face: across, height, and how far in front, in pixels
        def fan(name, mat, P, c): Q_ = L_(P); k = L_([c])[0]; add(name, mat, [[k, Q_[i], Q_[(i+1) % len(Q_)]] for i in range(len(Q_))], True, out=(k[0], .1, k[2]))
        LU, LD = [[FV[k] for k in z.split()] for z in ('e0 e1 e2 e3 e4', 'e0 e7 e6 e5 e4')]; lid = lambda P, x: np.interp(x, [p[0] for p in P], [p[1] for p in P]); ex, ey = FV['ec'][0]-.6, FV['ec'][1]-.9; pu = E['pupil']
        ci = lambda k, d: [(x, min(max(y, lid(LU, x)+.1), lid(LD, x)-.1), d) for x, y in ((ex+k*math.cos(t), ey-k*math.sin(t)) for t in np.linspace(0, 2*math.pi, 11)[:-1])]; fan('Iris', 'iris', ci(4.9*pu, .5), (ex, ey, .7)); fan('Pupil', 'black', ci(2.1*pu, 1.0), (ex, ey, 1.1))
        add('Lash', 'lash', strip(L_([(x, y-.9*w, .5) for (x, y, _), w in zip(LU, (.3, 1, 1.2, 1.3, .5))]), L_([(x, y+.7*w, .7) for (x, y, _), w in zip(LU, (.3, 1, 1.2, 1.2, .5))])), True, out=inh)
    ring = lambda rr, x: [A(x*KH-.004*(KH > 1), -.004+rr*.7*PX*math.cos(t), 1.588+rr*PX*math.sin(t)) for t in np.linspace(0, 2*math.pi, 10)[:-1]]
    ea, eb = ring(19, .111), ring(11, .118); add('Ear', 'skin', strip(ea, eb, True), True, out=(.09, -.004, 1.588)); add('Ear back', 'skin', strip(ring(15, .095), ea, True), True, out=(.1, -.004, 1.588)); fan_ = [[eb[i], eb[(i+1) % 9], A(.113*KH-.004*(KH > 1), -.004, 1.588)] for i in range(9)]; add('Ear in', 'skin low', fan_, True, out=(.05, -.004, 1.588))
    tube('Neck', 'skin', [oval((0, .0, 1.50), .056, .060, .055, 10), oval((0, .006, 1.43), .060, .062, .060, 10), oval((0, .01, 1.37), .085, .080, .07, 10)])
    # ---------- mane: a solid volume, with three rows of large locks at its end
    cap = [wide(R, KH) for R in [oval((0, HY+.018, z), w, f, b, 12) for z, w, f, b in ((1.706, .03, .03, .035), (1.690, .062, .050, .070), (1.655, .092, .056, .084), (1.635, .094, .040, .090))]]; tube('Mane top', 'hair', cap, top=True)
    LD = S['land']; PLAIN = S['role'] == '' and S['kind'] in ('', 'monk'); CAPE = LD == 'tranelle-water' and PLAIN; COAT = LD in ('varagne', 'medrenne') and PLAIN; SHW = S['wrap'] == 'shoulder'; WIDE = S['kind'] in ('rich', 'ruler'); mane = min(S['mane'], 1.1 if CAPE else 9)
    def MA(a, z, w, b):
        m = mane if mane < 1 else 1+(mane-1)*min(1, max(0, -math.cos(a)*1.8-.5)); z = z if z > 1.549 else 1.549-(1.549-z)*m      # long hair hangs on the back only
        if not SHW and abs(math.sin(a)*w) > .035 and z < 1.52 and math.cos(a) > -.75: z = max(z, 1.50 if S['role'] == 'bandit' or CAPE else 1.475 if COAT else 1.462)      # it ends above the shoulders
        p = MA0(a, z, w*KH, b)
        if math.cos(a) < -.3 and p[2] < 1.47: p[1] = max(p[1], np.interp(-p[2], (-1.445, -1.418, -1.375, -1.30, -1.2), (.088, .100, .112, .134, .138))+(.045 if S['kind'] == 'ruler' else .064 if CAPE else .040 if COAT else .004))      # it lies on the back of the robe
        return p
    MA0 = lambda a, z, w, b: A(math.sin(a)*w, HY+.02-math.cos(a)*b*(1 if math.cos(a) < 0 else .5), max(z, 1.498) if math.sin(a)*w > .035 and SHW else z)     # the hair ends above the blanket on the left shoulder
    #     # angle pi is the back
    sp = (math.pi*.36, math.pi*1.64); ths = np.linspace(*sp, 10)
    long_ = mane; mane = min(mane, 1); M = [[MA(t, z, w, b) for t in ths] for z, w, b in ((1.634, .096, .092), (1.58, .101, .118), (1.50, .100, .124), (1.465, .090, .114))]
    mane = long_; add('Mane', 'hair', sum([strip(a, b) for a, b in zip(M, M[1:])], []), out=(0, HY+.02, 1.56)); add('Mane in', 'hair', [[p, q, A(0, HY+.03, 1.49)] for p, q in zip(M[-1], M[-1][1:])], out=(0, 0, 1.6))
    for s in (0, -1): add('Mane side', 'hair', strip([m[s] for m in M], [m[s]*[.72, 1, 1]+A(0, .03, 0) for m in M]), out=(0, .1, 1.56))
    for k, (z0, w0, b0, z1, w1, b1, n) in enumerate(((1.545, .094, .110, 1.375, .104, .158, 9), (1.60, .097, .110, 1.435, .110, .146, 10), (1.622, .095, .098, 1.490, .112, .136, 11))): locks('Mane locks %d' % k, 'hair', lambda a: MA(a, z0, w0, b0), lambda a: MA(a, z1, w1, b1), n, .013, span=sp, jag=.022)
    # ---------- hat of rushes: lower at the back
    def hat(z, r, rb, t=.13, n=14): k = max(1, 1+(KX-1)*(1 if r < .12 else .4)); return oval((0, HY+.005, z), r*k, r*(k*.5+.5), rb*(k*.5+.5), n, p=.98, tilt=(0, -t))
    if S['role'] == 'guard': iron_hat(hat)
    elif S['kind'] == 'prisoner': crown(KH)
    elif LD == 'medrenne': cap_of_skin(hat, KX, cheek, jaw, drop)
    else:
        br = {'tranelle-water': .258, 'neresol': .330}.get(LD, .262); CR = {'tranelle-water': ((1.862, .006, .0), (1.800, .060, .03), (1.736, .122, .08), (1.690, .168, .10)), 'varagne': ((1.852, .046, .0), (1.826, .073, .02), (1.770, .088, .05), (1.672, .106, .10))}.get(LD, ((1.776, .050, .0), (1.768, .072, .02), (1.732, .088, .06), (1.672, .106, .10)))
        C = [hat(z, r, r, t) for z, r, t in CR]; B1 = hat(1.643 if br < .3 else 1.637, br, br, .15 if br < .3 else .12); B2 = hat(1.634 if br < .3 else 1.627, br-.005, br-.005, .15 if br < .3 else .12); B3 = hat(1.655, .085, .085, .10)
        tube('Hat', 'straw', C, top=True); add('Hat brim', 'straw', strip(C[-1], B1, True), out=(0, 0, 1.2)); add('Hat edge', 'straw low', strip(B1, B2, True), out=(0, 0, 1.64)); add('Hat under', 'straw under', strip(B2, B3, True), out=(0, 0, 2.2))
        if LD != 'tranelle-water': tube('Hat band', 'cord', [hat(1.690, .104, .104, .09), hat(1.673, .109, .109, .1)])
    if LD == 'neresol' and S['role'] != 'guard' and S['kind'] != 'prisoner':        # a cloth over the neck
        an = np.linspace(math.pi*.68, math.pi*1.32, 8); pr = (1.395, 1.52, 1.652); end = lambda a: 1.395+.117*min(1, max(0, (math.sin(a)-.02)/.22))*SHW      # it ends above the blanket
        def nape(a, t): z = 1.652+(end(a)-1.652)*t; return A(math.sin(a)*np.interp(z, pr, (.170, .146, .112))*KH, HY+.004-math.cos(a)*np.interp(z, pr, (.196, .164, .122)), z)
        N0, N1, N2 = [[nape(a, t)+A(0, 0, .006*(i % 2)) for i, a in enumerate(an)] for t in (0, .5, 1)]
        parts[:] = [(n, m, [t for t in T if not (n.startswith('Mane locks') and mid(t)[1] > .045)]) for n, m, T in parts]      # the cloth hides this hair
        T_ = strip(N0, N1)+strip(N1, N2); add('Neck cloth', 'cloth', T_, out=(0, -.05, 1.55)); add('Neck cloth in', 'cloth low', [[p*[.965, 1, 1]-A(0, .007, 0) for p in t] for t in T_], out=(0, .6, 1.55))
    # ---------- robe: top, folds, collar
    N = 18
    def body(z, w, f, b, fold=0, n=N, turn=0, y=-.022): R = oval((0, y, z), w, f, b, n, turn, p=.82); m = mid(R); return [m+(p-m)*[1-fold*(i % 2)+rg.uniform(-.35, .35)*fold, 1-fold*(i % 2)+rg.uniform(-.35, .35)*fold, 1] for i, p in enumerate(R)]
    TOP = [body(1.445, .070, .064, .070, y=0), body(1.418, .125, .088, .088, y=-.006), body(1.375, .178, .118, .108, y=-.014), body(1.30, .190, .150, .138), body(1.20, .182, .156, .142, .015), body(1.09, .172, .150, .132, .03), body(.985, .164, .146, .120, .03)]
    robe = list(orient(sum([strip(a, b, True) for a, b in zip(TOP, TOP[1:])], []), TOP)); add('Robe top', 'cloth', robe) if S['role'] != 'guard' else None
    hem = lambda R: [p+A(0, 0, .22*p[0]+.006*math.sin(i*2.3)+.007*(i % 2)) for i, p in enumerate(R)]
    SK = [body(.965, .166, .150, .122, .03), body(.84, .196, .166, .136, .07), body(.68, .218, .182, .156, .09), body(.50, .238, .198, .178, .10), hem(body(.315, .254, .214, .200, .11))]
    LOW = {'prisoner': .487, 'rich': .030, 'ruler': .030, 'priest': .133}.get(S['kind']); HEM = {'tranelle-water': .637, 'neresol': .504, 'medrenne': .628}.get(LD)
    if HEM and S['kind'] in ('', 'monk', 'prisoner'): LOW = HEM
    if LOW:
        zz = (.965, .84, .68, .50, .315, .03); W = lambda z: [np.interp(-z, [-q for q in zz], v) for v in ((.166, .196, .218, .238, .254, .270), (.150, .166, .182, .198, .214, .226), (.122, .136, .156, .178, .200, .220))]
        SK = [SK[0]]+[body(z, *W(z), fo) for z, fo in zip(np.linspace(.965, LOW, 5)[1:], (.07, .08, .08, .07))]; SK[-1] = [p+A(0, 0, (.09*p[0] if LOW == HEM else 0)+.006*math.sin(i*2.3)+.005*(i % 2)) for i, p in enumerate(SK[-1])]
    def stained():
        'the red water stains the hem'
        U_, L_2 = SK[-2], SK[-1]; M_2 = [a*(.46-.16*(i % 2))+c*(.54+.16*(i % 2)) for i, (a, c) in enumerate(zip(U_, L_2))]; add('Robe skirt', 'skirt', [t for t in skirt if mid(t)[2] > mid(U_)[2]-.001]+list(orient(strip(U_, M_2, True), [U_, L_2]))); add('Robe stain', 'stain', list(orient(strip(M_2, L_2, True), [U_, L_2])))
    skirt = list(orient(sum([strip(a, b, True) for a, b in zip(SK, SK[1:])], []), SK)); add('Robe skirt', 'skirt', skirt) if LD != 'mirova' or S['kind'] not in ('', 'monk') else stained()
    inn = [[mid(R)+(p-mid(R))*[.955, .955, 1] for p in R] for R in SK[1 if LD.startswith('tranelle') else -3:]]; add('Robe inside', 'skirt low', [t[::-1] for t in orient(sum([strip(a, b, True) for a, b in zip(inn, inn[1:])], []), inn)]); add('Robe edge', 'skirt low' if LD != 'mirova' or S['kind'] not in ('', 'monk') else 'stain low', strip(SK[-1], inn[-1], True), out=(0, 0, .8))
    RS = surface(robe+skirt)
    def band(name, mat, P, w, d, S=RS, side=-1, th=.010):
        'a flat band of cloth on a surface: points (x, z), half width w, d in front of the cloth'
        P = [A(*p) for p in P]; L, R = [], []
        for i, p in enumerate(P): t = P[min(i+1, len(P)-1)]-P[max(i-1, 0)]; t = t/np.linalg.norm(t); q = A(-t[1], t[0])*(w[i] if hasattr(w, '__len__') else w); L.append(on(*(p+q), d, S, side)); R.append(on(*(p-q), d, S, side))
        k = A(0, -side*(d+th), 0); add(name, mat, strip(L, R), out=(0, 0, mid(L)[2])); add(name+' side', mat+' low', strip(L, [p+k for p in L]), out=mid(R)); add(name+' side', mat+' low', strip(R, [p+k for p in R]), out=mid(L))
    n0_ = len(parts); VZ = ((1.438, .052), (1.427, .051), (1.415, .050), (1.40, .048), (1.385, .045), (1.36, .039), (1.325, .025), (1.285, .002))
    add('Chest', 'skin', sum([strip(a, b) for a, b in zip(*(lambda R: (R, R[1:]))([[on(x*w, z, .005, RS) for x in (-1, -.5, 0, .5, 1)] for z, w in VZ]))], []), out=(0, 0, 1.35))
    add('Chest top', 'skin', strip([on(x*.052, 1.438, .007, RS) for x in (-1, -.4, .4, 1)], [A(-.045, -.03, 1.464), A(-.02, -.050, 1.464), A(.02, -.050, 1.464), A(.045, -.03, 1.464)]), out=(0, .03, 1.38))
    band('Collar', 'cloth', ((-.060, 1.434), (-.052, 1.39), (-.040, 1.34), (-.006, 1.275)), .014, .016); band('Collar over', 'cloth', ((.060, 1.434), (.052, 1.39), (.040, 1.34), (.006, 1.275), (-.050, 1.16), (-.088, 1.06), (-.108, .995)), .016, .021)
    zo = [max(z, (LOW or 0)+.06) if not LOW or LOW > .4 else .935-(.935-z)*(.935-LOW-.05)/.56 for z in (.935, .80, .60, .375)]; zo = list(np.linspace(.935, LOW+.05, 4)) if LOW else zo; band('Robe over', 'skirt', tuple(zip((-.062, -.085, -.125, -.148), zo)), (.012, .014, .018, .022), .018 if LOW else .008)
    for s in (-1, 1): add('Collar back', 'cloth', strip([A(s*.058, -.03, 1.442), A(s*.072, .01, 1.452), A(0, .080, 1.452)], [A(s*.082, -.03, 1.425), A(s*.098, .012, 1.428), A(0, .102, 1.425)]), out=(0, .02, 1.35))
    # sash in two turns, a knot, and two ends
    for k, (z, h, d, t) in enumerate(((.985, .020, .012, .03), (.948, .021, .017, -.03))):
        R = [body(z+q, .166+d+.0, .149+d, .121+d, 0, 16) for q in (h, -h)]; R = [[p+A(0, 0, t*p[0]) for p in r] for r in R]; tube('Sash %d' % k, 'sash', R, lip=.1, toplip=.1)
    kx = -.045; yk = -.196; c = A(kx, yk, .965)
    K = [c+A(*q) for q in ((-.026, .012, .004), (-.014, .012, .026), (.016, .012, .024), (.027, .012, -.002), (.012, .012, -.025), (-.016, .012, -.022))]; add('Knot', 'sash', [[K[i], K[(i+1) % 6], c+A(.002, -.014, .003)] for i in range(6)], out=c+A(0, .02, 0))
    for dx, z1, w, d in ((-.018, .795, .016, .020), (.014, .835, .015, .016)): band('Sash end', 'sash', [(kx+dx*.4, .950), (kx+dx, .89), (kx+dx*1.5, z1)], (w*.6, w*.9, w*1.15), d, th=-.012)
    if S['role'] == 'guard': del parts[n0_:]                       # the coat covers the collar and the sash
    # ---------- arms: short sleeves, skin, fur on the forearm, hands
    def limb(rows, n=8, turn=0): return [oval(c, w, f, f, n, turn, p=.9, tilt=t) for c, w, f, t in rows]
    SLV = limb((((.165, -.004, 1.384), .034, .046, (-.6, 0)), ((.198, -.002, 1.372), .052, .068, (-.45, 0)), ((.226, .0, 1.29), .054, .072, (-.2, 0)), ((.244, .004, 1.18), .054, .070, (-.1, 0)), ((.258, .006, 1.075), .058, .072, (-.05, .05))))
    LS = {'priest': (((.262, .006, 1.06), .049, .062, (-.05, 0)), ((.281, -.006, .91), .046, .058, (0, 0)), ((.292, -.014, .805), .045, .056, (0, .05)))}.get(S['kind'], (((.264, .004, 1.06), .056, .074, (-.05, 0)), ((.290, -.010, .86), .060, .104, (0, 0)), ((.304, -.022, .59), .074, .124, (0, 0))) if WIDE else None)
    if LS: SLV = SLV[:3]+limb(LS)
    SLV = [[p*[1, 1, 1]+A(0, 0, .010*(i % 2)*(j == 4 and not LS)) for i, p in enumerate(R)] for j, R in enumerate(SLV)]; GU = S['role'] == 'guard'; SLV = [[mid(R)+(p-mid(R))*1.13 for p in R] for R in SLV] if GU else SLV; tube('Sleeve', 'mantle' if COAT else 'coat' if GU else 'sleeve', SLV, top=True, mirror=True, lip=.26 if not WIDE else .2)
    tube('Arm', 'skin', limb((((.250, .006, 1.16), .037, .043, (0, 0)), ((.263, .008, 1.04), .035, .041, (0, 0)), ((.272, .004, .98), .036, .042, (0, .1)), ((.286, -.008, .88), .029, .036, (0, .1)), ((.2925, -.016, .79), .019, .028, (0, .1)))), mirror=True)
    ax = lambda z: A(np.interp(z, (.80, .98, 1.06), (.294, .272, .262)), np.interp(z, (.80, .98, 1.06), (-.018, .004, .008)), z)
    if not LS:
      for k, (z0, w0, z1, w1, n) in enumerate(((.905, .034, .780, .043, 7), (.965, .038, .845, .051, 7), (1.030, .037, .910, .054, 8))): locks('Arm fur %d' % k, 'fur', lambda a: ax(z0)+A(math.sin(a)*w0, -math.cos(a)*w0*1.12, 0), lambda a: ax(z1)+A(math.sin(a)*w1, -math.cos(a)*w1*1.12, 0), n, .011, mirror=True, jag=.018)
    if S['role'] == 'bandit': parts[:] = [p for p in parts if not (p[0].startswith('Arm fur') and p[0].endswith('.R'))]      # a guard of hide in its place
    Q = lambda x, c_, r: A(x/525-.012, (c_-1000)/525-.002, (1043-r)/525-.040)
    def r4(F, O, B, I, k=.74):
        F, O, B, I = (Q(*p) for p in (F, O, B, I)); c = (F+O+B+I)/4; R = []
        for a, b in ((F, O), (O, B), (B, I), (I, F)): R += [a, c+(a-c+b-c)*k]
        return R
    h = lambda x, c_, r: (x+15, c_+256, r+23)
    tube('Hand', 'skin', [r4(*[h(*p) for p in q]) for q in (((145, 717, 575), (159, 737, 575), (147, 759, 575), (133, 738, 575)), ((146, 702, 612), (163, 724, 612), (150, 748, 612), (133, 726, 612)), ((146, 692, 648), (160, 718, 650), (150, 746, 648), (137, 720, 648)))], bottom=True, mirror=True)
    def finger(name, c_, pts, hw, th):
        R = []; lean = np.linspace(4, -7, len(pts)); wide = np.linspace(hw, hw*.72, len(pts)); wide[1] = hw
        for i, (x, r) in enumerate(pts):
            a, b = pts[max(0, i-1)], pts[min(len(pts)-1, i+1)]; d = A(b[0]-a[0], b[1]-a[1]); d /= np.linalg.norm(d); n = A(-d[1], d[0])*th*(1 if i < len(pts)-1 else .8); l, w = c_+lean[i], wide[i]
            R.append([Q(x+n[0], l-w, r+n[1]), Q(x+n[0], l+w, r+n[1]), Q(x-n[0], l+w*.8, r-n[1]), Q(x-n[0], l-w*.8, r-n[1])])
        tube(name, 'skin', R, bottom=True, mirror=True)
    for k, c_ in enumerate((698, 712, 726, 739)): finger('Finger', c_+256, [(163, 668), (163, 688-k), (157, 706-k), (147, 720-k*2)], 7, 6.6)
    finger('Thumb', 948, [(158, 641), (146, 658), (139, 674), (140, 688)], 6.6, 7.4)
    if WIDE or COAT: dx = .028 if WIDE else .008; parts[:] = [(n, m, [t+[dx if t[:, 0].mean() > 0 else -dx, .004, .0] for t in T]) if n.startswith(('Hand', 'Finger', 'Thumb')) else (n, m, T) for n, m, T in parts]      # the hands hide in the sleeves
    # ---------- night wrap: a folded blanket over the left shoulder, in two layers
    def drape(name, X, top, yf, yb, zf, zb, th, mat='wrap'):
        L = []
        for i, x in enumerate(X):
            cy = (yf[i]+yb[i])/2; r = (yb[i]-yf[i])/2; zs = top[i]-.075; P = [(yf[i]-.004, zf[i]), (yf[i], (zf[i]+zs)/2)]+[(cy-r*math.cos(t), zs+.075*math.sin(t)) for t in np.linspace(0, math.pi, 7)]+[(yb[i], (zb[i]+zs)/2), (yb[i]+.004, zb[i])]; L.append([A(x, *p) for p in P])
        T = sum([strip(a, b) for a, b in zip(L, L[1:])], []); c = A(mid(X), (yf[0]+yb[0])/2, mid(zf)+.06); add(name, mat, T, out=c)
        sh = lambda p: p+(A(p[0], c[1], min(p[2], c[2]+.06))-p)/max(np.linalg.norm(A(p[0], c[1], min(p[2], c[2]+.06))-p), 1e-6)*th; I = [[sh(p) for p in l] for l in L]
        add(name+' side', mat, strip(L[-1], I[-1]), out=c); add(name+' side', mat, strip(L[0], I[0]), out=A(.5, c[1], c[2]))
        for e in (0, -1): add(name+' hem', mat+' low', strip([l[e] for l in L], [l[e] for l in I]), out=A(c[0], c[1], 1.5))
        add(name+' in', mat+' low', [t[::-1] for t in T_out(sum([strip(a, b) for a, b in zip(I, I[1:])], []), c)])
    def T_out(T, c): return [np.array(t) if np.cross(np.array(t[1])-t[0], np.array(t[2])-t[0])@(mid(t)-c) >= 0 else np.array(t)[::-1] for t in T]
    if SHW: drape('Wrap low', (.095, .168, .232, .262), (1.452, 1.440, 1.416, 1.380), (-.196, -.192, -.172, -.140), (.146, .146, .136, .110), (1.155, 1.120, 1.145, 1.18), (1.13, 1.105, 1.125, 1.16), .022)
    if SHW: drape('Wrap', (.066, .130, .192, .236), (1.474, 1.472, 1.450, 1.424), (-.216, -.217, -.202, -.180), (.168, .170, .162, .142), (1.255, 1.175, 1.200, 1.245), (1.215, 1.165, 1.18, 1.21), .024)
    # ---------- legs and feet, turned a little to the outside
    LX = .102
    LG = limb((((LX-.008, .0, .72), .070, .078, (0, 0)),)*bool(HEM)+(((LX, .0, .62), .062, .070, (0, 0)), ((LX+.002, -.004, .47), .050, .056, (0, 0)), ((LX+.004, .008, .34), .051, .060, (0, 0)), ((LX+.006, .012, .22), .041, .048, (0, 0)), ((LX+.006, .012, .11), .034, .041, (0, 0)), ((LX+.006, .012, .05), .038, .046, (0, 0))))
    for R in ((LG[:3], LG[-3:-2]+LG[-1:]) if LD == 'medrenne' and not WIDE and HEM else (LG,)): tube('Leg', 'skin', R, mirror=True)      # the leg wraps hide the middle
    ca, sa = math.cos(.24), math.sin(.24)
    def F(x, y, z): x *= 1.06; return A(LX+.006+x*ca-y*sa*1.0, .012+y*ca+x*sa, z)       # y to the front is negative
    def sec(y, w0, w1, h_): return [F(-w0, y, .024), F(-w0*.92, y, .024+h_*.55), F(-w0*.45, y, .024+h_*.97), F(w1*.35, y, .024+h_*.92), F(w1*.9, y, .024+h_*.5), F(w1, y, .024)]
    FO = [sec(.058, .020, .020, .035), sec(.045, .032, .032, .058), sec(.0, .036, .036, .095), sec(-.05, .040, .042, .068), sec(-.10, .046, .050, .046), sec(-.135, .047, .049, .032)]
    add('Foot', 'skin', sum([strip(a, b) for a, b in zip(FO, FO[1:])], [])+[[FO[e][i], FO[e][i+1], mid(FO[e])] for e in (0, -1) for i in range(5)]+[[FO[e][0], FO[e][5], mid(FO[e])] for e in (0, -1)], True, out=F(0, -.05, .03))
    for x, w, l, h_ in ((-.032, .0145, .047, .024), (-.008, .0095, .046, .020), (.011, .0085, .038, .018), (.027, .008, .028, .016), (.041, .0075, .016, .015)):
        a = [F(x-w, -.128, .024), F(x-w*.8, -.128, .024+h_), F(x+w*.8, -.128, .024+h_), F(x+w, -.128, .024)]; b = [F(x-w*.95, -.13-l*.7, .024), F(x-w*.7, -.13-l*.7, .024+h_*.95), F(x+w*.7, -.13-l*.7, .024+h_*.95), F(x+w*.95, -.13-l*.7, .024)]; t = [F(x-w*.5, -.13-l, .024), F(x-w*.4, -.13-l, .024+h_*.5), F(x+w*.4, -.13-l, .024+h_*.5), F(x+w*.5, -.13-l, .024)]
        add('Toe', 'skin', strip(a, b)+strip(b, t)+quad(*t), True, out=F(x, -.145, .028))
    so = [(-.030, .072), (.030, .072), (.043, .04), (.046, -.03), (.060, -.10), (.056, -.155), (.030, -.178), (-.02, -.190), (-.052, -.178), (-.056, -.10), (-.042, -.03), (-.042, .04)]
    lo, up = [F(x, y, 0) for x, y in so], [F(x, y, .025) for x, y in so]; add('Sole', 'cord', strip(lo, up, True), True, out=F(0, -.05, .012)); add('Sole top', 'sole', [[up[i], up[(i+1) % 12], F(0, -.05, .025)] for i in range(12)], True, out=F(0, -.05, 0)); add('Sole under', 'sole low', [[lo[i], lo[(i+1) % 12], F(0, -.05, 0)] for i in range(12)], True, out=F(0, -.05, .1))
    def rope(name, P, r=.0062, closed=False, mat='cord', mirror=True):
        P = [A(*p) for p in P]; n = len(P); R = []
        for i, p in enumerate(P): t = (P[(i+1) % n]-P[i-1]) if closed else P[min(i+1, n-1)]-P[max(i-1, 0)]; t = t/np.linalg.norm(t); u = np.cross(t, A(.13, .21, 1) if abs(t[2]) < .8 else A(1, .2, 0)); u /= np.linalg.norm(u); w = np.cross(t, u); R.append([p+(u*math.cos(a)+w*math.sin(a))*r for a in np.linspace(0, 2*math.pi, 5)[:-1]])
        if closed: R.append(R[0])
        T = []
        for a, b in zip(R, R[1:]): T += T_out(strip(a, b, True), (mid(a)+mid(b))/2)
        add(name, mat, T, mirror)
    for z, r, ti in ((.232, .044, .22), (.205, .0425, -.25), (.178, .041, .25), (.150, .039, -.2))[{'tranelle-water': 9, 'medrenne': 9, 'neresol': 3 if S['hair'] == 0 or S['role'] == 'bandit' else 2, 'mirova': 2 if S['hair'] == 0 else 1, 'varagne': 2 if COAT else 0}.get(LD, 0) if not WIDE or LD == 'tranelle-water' else 0:3 if S['role'] else 4]: rope('Cord', [A(LX+.006+math.sin(a)*(r+.003), .012-math.cos(a)*(r+.010), z+ti*math.sin(a)*r) for a in np.linspace(0, 2*math.pi, 10)[:-1]], .0068, True)
    def over(y, s, lift=.005): R = [A(*p) for p in s]; c = mid(R)*[1, 1, 0]+[0, 0, .024]; return [c+(p-c)*1.06+A(0, 0, lift) for p in R]
    if LD != 'tranelle-water': rope('Strap', over(0, sec(-.108, .047, .050, .043)), .0062); rope('Strap', over(0, sec(-.066, .043, .045, .060)), .0062)
    rope('Strap', [F(-.045, -.045, .026), F(-.040, -.030, .075), F(-.010, -.040, .096), F(0, -.036, .125), F(.0, -.048, .150)], .0062); rope('Strap', [F(.045, -.03, .026), F(.041, -.01, .075), F(.030, -.030, .110), F(.0, -.048, .150)], .0062); rope('Strap', [F(.040, .035, .026), F(.041, .025, .07), F(.040, .010, .115), F(.030, -.020, .150)], .0062)

    # ---------- what only some people have
    def ray(c, d, S_=None): d = A(*d); d = d/np.linalg.norm(d); h = (S_ or RS).ray_cast(Vector(A(*c)+d*1.2), Vector(-d)); return np.array(h[0]), d
    def belt_(name, mat, P, w, d, th=.010):
        'a flat band through points (center, direction): it lies d above the cloth'
        C = [ray(*p) for p in P]; M = [p+n*d for p, n in C]; L, K = [], []
        for i, (m, (_, n)) in enumerate(zip(M, C)): t = M[min(i+1, len(M)-1)]-M[max(i-1, 0)]; s = np.cross(t, n); s = s/np.linalg.norm(s)*w; L.append(m+s); K.append(m-s)
        N_2 = [n for _, n in C]; T = strip(L, K); c = [p-n*.1 for p, (_, n) in zip(M, C)]
        def face_(T, sgn=1): return [t if np.dot(np.cross(np.array(t[1])-t[0], np.array(t[2])-t[0]), sgn(mid(t))) >= 0 else t[::-1] for t in T]
        nr = lambda m: N_2[int(np.argmin([np.linalg.norm(m-q) for q in M]))]; cn = lambda m: m-M[int(np.argmin([np.linalg.norm(m-q) for q in M]))]
        add(name, mat, face_(T, nr))
        for e in (L, K): add(name+' side', mat, face_(strip(e, [p-n*(d+th) for p, n in zip(e, N_2)]), cn))
    def panel(name, mat, xs, top, low, d, side=-1, nz=3, th=.014, S_=None):
        'a stiff piece on the front or the back of the cloth'
        S_ = S_ or RS; G_ = [[on(x, top(x)+(low(x)-top(x))*k/nz, d, S_, side) for x in xs] for k in range(nz+1)]; o = (0, -side*.0, mid(G_[1])[2]); add(name, mat, sum([strip(a, b) for a, b in zip(G_, G_[1:])], []), out=o)
        k = A(0, -side*th, 0); c = mid([mid(r) for r in G_])
        for e in (G_[0], G_[-1], [r[0] for r in G_], [r[-1] for r in G_]): add(name+' side', mat+' low', strip(e, [p+k for p in e]), out=c)
    def shafts(name, mat, a, b, r0, r1, n=6, ends=True): tube(name, mat, [oval(a, r0, r0, r0, n, p=1), oval(b, r1, r1, r1, n, p=1)], top=ends, bottom=ends)
    def spear(x, y, top):
        shafts('Spear', 'wood', (x, y, 0), (x, y, top), .0135, .0115); v = lambda dx, dy, z: A(x+dx, y+dy, z); k = [v(.026, 0, top+.10), v(0, -.010, top+.09), v(-.026, 0, top+.10), v(0, .010, top+.09)]
        for e in (v(0, 0, top+.30), v(0, 0, top+.0)): add('Spear tip', 'iron', [[k[i], k[(i+1) % 4], e] for i in range(4)], out=(x, y, top+.1))
        tube('Spear tip', 'iron', [oval((x, y, top-.05), .017, .017, .017, 6, p=1), oval((x, y, top+.06), .015, .015, .015, 6, p=1)], top=True, bottom=True)
    def sheet_(nm, mat, zk, gap, n=14, jag=0):
        'a coat that is open in front: (height, how far from the robe)'
        an = np.linspace(gap, 2*math.pi-gap, n); R = []
        for z, k in zk: w, f, b = girth(z); c = (-.022 if z < 1.38 else -.022+.022*(z-1.38)/.07)+(b-f)/2; p = .82; q = lambda v: math.copysign(abs(v)**p, v); R.append([A(q(math.sin(a))*(w+k), c-q(math.cos(a))*((f+b)/2+k), z+(rg.uniform(-.012, .012)*jag if z == zk[-1][0] else 0)) for a in an])
        T = sum([strip(a, b) for a, b in zip(R, R[1:])], []); ax_ = [A(0, c_, z) for c_, z in ((-.01, z) for z, _ in zk)]; T = list(orient(T, [[p] for p in ax_])); add(nm, mat, T)
        add(nm+' hem', mat+' low', strip(R[-1], [p*[.95, 1, 1]+A(0, .012*(1 if p[1] < 0 else -1), .004) for p in R[-1]]), out=(0, 0, R[-1][0][2]+.3))
        for e, s in ((0, 1), (-1, -1)): L = [r[e] for r in R]; add(nm+' edge', mat+' low', strip([p+A(-s*.002, -.006, 0) for p in L], [p+A(s*.030, -.007, 0) for p in L]), out=(s*.2, .5, .9)); add(nm+' edge', mat+' low', strip([p+A(-s*.002, -.006, 0) for p in L], [p+A(-s*.002, .018, 0) for p in L]), out=(s*.3, 0, .9))
        return R, T
    if CAPE:                                        # a cape of reeds, over the shoulders and the arms
        CP = [body(z, w, d, d+.006, fo, 20, y=-.012) for z, w, d, fo in ((1.452, .086, .082, 0), (1.436, .150, .118, 0), (1.408, .240, .158, .01), (1.345, .290, .186, .02), (1.262, .324, .198, .03), (1.175, .340, .204, .04))]
        CP = [[p+A(0, 0, -.25*max(0, abs(p[0])-.10)*(j in (1, 2))+(j == 5)*(.055*(p[1] > .06)+.022*(i % 2))) for i, p in enumerate(R)] for j, R in enumerate(CP)]; NF = lambda R: [p-A(0, 0, .022*max(0, min(1, -p[1]/.06))) for p in R]; CP[:3] = [NF(R) for R in CP[:3]]; tube('Cape', 'reed', CP, lip=.10); tube('Cape tie', 'cord', [NF(R) for R in [body(1.468, .086, .082, .084, 0, 20, y=-.012), body(1.462, .100, .096, .096, 0, 20, y=-.012), body(1.438, .158, .126, .130, 0, 20, y=-.012)]])
        BS = surface([t for n, _, T in parts if n in ('Cape', 'Cape tie') for t in T]+robe+skirt)
    else: BS = RS
    if COAT:
        if LD == 'varagne': R_, CO = sheet_('Coat', 'mantle', ((1.446, .010), (1.418, .018), (1.375, .024), (1.28, .029), (1.11, .035), (.97, .036), (.80, .026), (.62, .024), (.345, .046)), .46)
        else:                                       # a short coat of skins, with its fur at the neck and the hem
            R_, CO = sheet_('Coat', 'mantle', ((1.446, .012), (1.418, .022), (1.375, .028), (1.30, .032), (1.20, .036), (1.09, .040), (.975, .040), (.80, .036)), .36, jag=1)
            if S['kind'] == '':
                for row, up, down, out_, n in ((-1, .030, .034, .008, 30),):        # fur at the hem: two rows of points, one over the other
                    Q_2 = R_[row]; at = lambda u: (lambda i: Q_2[i]+(Q_2[i+1]-Q_2[i])*(u*(len(Q_2)-1)-i))(min(int(u*(len(Q_2)-1)), len(Q_2)-2)); off = lambda p: (lambda o: o/np.linalg.norm(o))(A(p[0], p[1]+.02, 0)); T = []
                    for lay in (0, 1):
                        for i in range(n-lay):
                            u0, u1 = (i+.5*lay)/n, (i+1+.5*lay)/n; a, b = at(u0), at(u1); o_ = off((a+b)/2); e = .005+.004*lay; h_ = up+.014*lay; tip = (a+b)/2+o_*out_*rg.uniform(.7, 1.1)-A(0, 0, (down-.012*lay)*rg.uniform(.75, 1.2)); t = [a+o_*e+A(0, 0, h_), b+o_*e+A(0, 0, h_), tip]
                            T.append(t if np.cross(t[1]-t[0], t[2]-t[0])@o_ > 0 else t[::-1])
                    add('Coat fur', 'hidefur', T)
                o_ = [(lambda o: o/np.linalg.norm(o))(A(p[0], p[1]+.02, 0)) for p in R_[1]]; N_ = [[p+o*d+A(0, 0, z-(.022*(i % 2) if k == 3 else 0)) for i, (p, o) in enumerate(zip(R_[r], o_))] for k, (r, d, z) in enumerate(((0, .002, .004), (0, .018, .012), (1, .020, .004), (1, .016, -.012)))]      # a collar of fur
                T = sum([strip(a, b) for a, b in zip(N_, N_[1:])], [])+[[N_[0][e], N_[1][e], N_[2][e]] for e in (0, -1)]+[[N_[0][e], N_[2][e], N_[3][e]] for e in (0, -1)]; add('Coat fur', 'hidefur', T, out=(0, .0, 1.38))
        parts[:] = [(n, m, [t for t in T if not (n == 'Robe top' and mid(t)[1] > .05)]) for n, m, T in parts]      # the coat hides the back of the robe
        RS = surface(robe+skirt+CO); BS = surface([t for n, _, T in parts if n.startswith('Coat') for t in T]+robe+skirt)
    if LD == 'medrenne' and not WIDE:               # leg wraps of skin
        tube('Leg wrap', 'legwrap', limb((((LX+.002, -.004, .47), .060, .066, (0, 0)), ((LX+.004, .008, .34), .061, .070, (0, 0)), ((LX+.006, .012, .20), .050, .058, (0, 0)), ((LX+.006, .012, .135), .045, .053, (0, 0)))), mirror=True, toplip=.12, lip=.1)
        for z, r, ti in ((.385, .066, .20), (.245, .060, -.22)): rope('Cord', [A(LX+.005+math.sin(a)*(r+.001), .008-math.cos(a)*(r+.008), z+ti*math.sin(a)*r) for a in np.linspace(0, 2*math.pi, 10)[:-1]], .006, True)
    if LD == 'neresol' and not WIDE:                # wide trousers, tied at the ankle
        tube('Trousers', 'trousers', limb((((LX-.004, .0, .66), .082, .092, (0, 0)), ((LX+.002, .0, .50), .094, .100, (0, 0)), ((LX+.006, .008, .33), .094, .100, (0, 0)), ((LX+.006, .012, .235), .084, .092, (0, 0)), ((LX+.006, .012, .185), .047, .054, (0, 0)), ((LX+.006, .012, .145), .053, .061, (0, 0))), 9), mirror=True, lip=.2)
        rope('Cord', [A(LX+.006+math.sin(a)*.050, .012-math.cos(a)*.057, .186) for a in np.linspace(0, 2*math.pi, 10)[:-1]], .0065, True)
    if LD == 'mirova' and PLAIN and S['kind'] == '':       # a light armor of stiff reeds, in front and on the back
        for side, xs in ((-1, np.linspace(-.136, .136, 8)), (1, np.linspace(-.136, .136, 6))):
            for i, (x0, x1) in enumerate(zip(xs, xs[1:])): q = rg.uniform(-.008, .008, 2); panel('Reed armor', 'rod', (x0+.0025, x1-.0025), lambda x: 1.285+q[0], lambda x: 1.055+q[1], .022+.003*(i % 2), side, 2, .012)
            for z in (1.235, 1.105): band('Reed cord', 'stain', [(x, z) for x in (-.134, -.05, .05, .134)], .007, .028, RS, side, .006)
        for s in (-.100, .100): belt_('Reed strap', 'rod', [((s, -.02, 1.27), (0, -1, 0)), ((s, -.005, 1.34), (0, -math.cos(.7), math.sin(.7))), ((s, -.005, 1.34), (0, -math.cos(1.4), math.sin(1.4))), ((s, -.005, 1.34), (0, -math.cos(2.2), math.sin(2.2))), ((s, -.02, 1.27), (0, 1, 0))], .013, .029, .010)
    if S['wrap'] == 'back':                         # the blanket of the night, rolled, on a cord across the chest
        yb = on(0, 1.12, 0, RS, 1)[1]+(.030 if LD == 'mirova' else 0); c = lambda x: A(x, yb+.072-.10*x*x/.04*.25, 1.135-.25*x*x)
        def along(x, r, n=8): return [c(x)+A(0, math.cos(a)*r, math.sin(a)*r*.95) for a in np.linspace(0, 2*math.pi, n+1)[:-1]]
        tube('Blanket', 'wrap', [along(x, r) for x, r in ((-.215, .050), (-.205, .066), (-.10, .070), (-.0, .072), (.10, .070), (.205, .066), (.215, .050))], top=True, bottom=True, toplip=0)
        for x in (-.11, .11): tube('Blanket tie', 'cord', [along(x+q, .070+h_) for q, h_ in ((-.011, -.01), (-.009, .010), (.009, .010), (.011, -.01))])
        f = lambda x, z: ((x, -.02, z), (0, -1, 0)); b = lambda x, z: ((x, -.02, z), (0, 1, 0)); t_ = lambda x, g, z=1.34: ((x, -.005, z), (0, -math.cos(g), math.sin(g)))
        belt_('Blanket cord', 'cord', ([f(.085, 1.26), f(.045, 1.22), f(-.01, 1.15), f(-.065, 1.08), f(-.105, 1.02)] if CAPE else [b(.112, 1.17), b(.114, 1.26), t_(.112, 2.5), t_(.110, 2.0), t_(.108, 1.57), t_(.106, 1.1), t_(.100, .6), f(.085, 1.33), f(.045, 1.25), f(-.01, 1.16), f(-.065, 1.08), f(-.105, 1.02)])+[((0, -.02, 1.02), (-.66, -.75, 0)), ((0, -.02, 1.02), (-1, -.2, 0)), ((0, -.02, 1.04), (-1, .35, 0)), ((0, -.02, 1.07), (-.7, .75, 0))], .010, .028 if LD == 'medrenne' and COAT else .021)
    if S['tail']:
        P_ = [A(0, y+(.030 if COAT else 0), z) for y, z in ((.075, .90), (.165, .885), (.215, .84), (.245, .77), (.262, .70), (.275, .655))]; r_ = (.020, .028, .034, .034, .024, .004)
        def about(p, d, r): u = A(1, 0, 0); v = np.cross(d/np.linalg.norm(d), u); return [p+(u*math.cos(a)+v*math.sin(a))*r for a in np.linspace(0, 2*math.pi, 8)[:-1]]
        TR = [about(p, P_[min(i+1, 5)]-P_[max(i-1, 0)], r) for i, (p, r) in enumerate(zip(P_, r_))]; tube('Tail', 'fur', TR)
        for i in (1, 2, 3): locks('Tail locks', 'fur', lambda a: P_[i]+(TR[i][0]-P_[i])*math.cos(a)+(TR[i][2]-P_[i])*math.sin(a)*1.0, lambda a: P_[i+1]+(P_[i+1]-P_[i])*.35+((TR[i][0]-P_[i])*math.cos(a)+(TR[i][2]-P_[i])*math.sin(a))*1.15, 5, .008, jag=.012)
    if S['hair'] == 0:                              # a braid over the right shoulder
        P_ = [A(-.090*KH, -.030, 1.60), A(-.104*KH, -.052, 1.51)]+[on(x, z, .036 if CAPE else (.060 if LD == 'varagne' else .042 if 'old' in S['body'] else .030) if COAT else .027, BS) for x, z in (((-.100, 1.415), (-.100, 1.34), (-.098, 1.27), (-.096, 1.20), (-.094, 1.14)) if not CAPE else ((-.106, 1.415), (-.110, 1.37), (-.112, 1.33), (-.112, 1.29), (-.110, 1.255)))]; d_ = np.linspace(0, 6, 15)
        C_ = [A(*[np.interp(q, range(7), [p[k] for p in P_]) for k in range(3)]) for q in d_]
        tube('Braid', 'hair', [oval(c+A(.005*(1 if (i//2) % 2 else -1), -.004, 0), *(lambda r: (r, r*.8, r*.8))((.022 if i % 2 else .013)*(1-.02*i)), 6, turn=i % 2*.5) for i, c in enumerate(C_)], top=True, bottom=True)
        e = C_[-1]; tube('Braid tie', 'cord', [oval(e+A(0, -.004, q), .013, .012, .012, 6) for q in (.010, -.012)], top=True); locks('Braid end', 'hair', lambda a: e+A(math.sin(a)*.009, -.006-math.cos(a)*.008, -.008), lambda a: e+A(math.sin(a)*.016, -.012-math.cos(a)*.008, -.065), 5, .006, jag=.01)
    if S['hair'] == 2:                              # long locks beside the face
        for s in (-1, 1):
            for k, (x, y, z1) in enumerate(((.083, -.072, 1.345), (.094, -.058, 1.29), (.103, -.036, 1.33))):
                a = A(s*x*KH, y, 1.615)
                if (s > 0 and SHW) or CAPE or COAT: add('Side lock', 'hair', lock(a, A(s*(x*KH+.004), y-.008, 1.508+.01*k), A(.5*s, .8, 0), A(s, -.5, 0), .012, .010), out=a*[.5, 0, 1]+A(0, 0, -.05)); continue
                q = on(s*(x*KH+.004), z1, .034 if COAT else .014, BS); m = A(s*(x*KH+.005), y-.012, 1.475); h_ = on(s*(x*KH+.005), 1.395, .038 if COAT else .018, BS); u = A(.5*s, .8, 0)*.012; n = A(s, -.6, 0)*.010; r = lambda c, k: [c-u*k, c+n*k, c+u*k]
                add('Side lock', 'hair', strip(r(a, .7), r(m, 1.15))+strip(r(m, 1.1), r(h_, .9))+[[*r(h_, .9)[:2], q], [*r(h_, .9)[1:], q]], out=m*[.3, 0, 1]); add('Side lock in', 'hair', [[a-u, m-u*1.1, m+u*1.1], [a-u, m+u*1.1, a+u], [m-u*1.1, q, m+u*1.1]], out=m*[3, 1, 1]+A(0, -1, 0))
    if S['kind'] == 'prisoner':                     # patches of a poor robe
        for x, z, w, h_, side in ((.085, 1.20, .035, .05, -1), (-.10, .84, .05, .045, -1), (.10, .66, .045, .05, -1), (-.06, 1.25, .05, .045, 1), (.07, .78, .05, .055, 1)):
            z = max(z, (LOW or 0)+h_+.035); q = rg.uniform(-.008, .008, 4); panel('Patch', 'patch', (x-w, x, x+w), lambda u: z+h_+q[0]+q[1]*(u > x), lambda u: z-h_+q[2]+q[3]*(u > x), .010, side, 1, .008)
    if S['name'] == 'Followed monk':                # the cord belt of a monk that others follow: its own part, which a view can hide
        ex_ = .034 if COAT else 0
        for z, k, ph in ((.978, .037+ex_, 0), (.956, .039+ex_, 1.5)): R = body(z, .166+k, .149+k, .121+k, 0, 20); R = [(lambda h, n: h+n*.0115)(*ray((0, -.02, z), (p[0], p[1]+.02, 0), BS)) if abs(p[0]) > .15 else p for p in R] if COAT else R; rope('Cyan belt', [p+A(0, 0, .006*math.sin(3*i*.314+ph)) for i, p in enumerate(R)], .0085, True, 'cyan', False)
        k = A(.05, -.222-ex_, .967); add('Cyan belt', 'cyan', [[k+A(*p), k+A(*q), k+A(0, e, 0)] for e in (-.016, .016) for p, q in ((lambda H_: zip(H_, H_[1:]+H_[:1]))([(.020*math.cos(a), 0, .018*math.sin(a)) for a in np.linspace(0, 2*math.pi, 7)[:-1]]))], out=k)
        for dx, z in ((-.018, .76), (.022, .72)): q = [k+A(0, .0, -.01), A(k[0]+dx*.6, on(k[0]+dx*.6, .88, .03, RS)[1]-.004, .88), on(k[0]+dx, z, .022, RS)]; rope('Cyan belt', q, .0075, False, 'cyan', False); rope('Cyan belt', [q[-1]+A(0, 0, .006), q[-1]-A(0, 0, .022)], .012, False, 'cyan', False)
    if S['kind'] == 'ruler':                        # the short cyan cape of a person that others follow
        CP = [body(z, w, d, d+.006, fo, 22, y=-.012) for z, w, d, fo in ((1.452, .086, .082, 0), (1.436, .150, .118, 0), (1.408, .240, .158, .01), (1.345, .292, .186, .02), (1.26, .318, .196, .035), (1.165, .332, .202, .05))]
        CP = [[p+A(0, 0, -.25*max(0, abs(p[0])-.10)*(j in (1, 2))) for p in R] for j, R in enumerate(CP)]; tube('Cape', 'cyan', CP, lip=.12); tube('Cape neck', 'cyan', [body(1.475, .084, .080, .082, 0, 22, y=-.012), CP[0]], toplip=.15)
    if S['role'] == 'guard':
        W = girth
        def coat(z, k, fo=0, n=18): w, f, b = W(z); return body(z, w+k, f+k, b+k, fo, n, y=-.022 if z < 1.38 else -.022+.022*(z-1.38)/.07)
        CT = [coat(z, k, fo) for z, k, fo in ((1.455, .004, 0), (1.43, .012, 0), (1.38, .016, .005), (1.30, .020, .01), (1.19, .024, .015), (1.08, .028, .015), (.97, .030, .01), (.86, .028, .02), (.74, .020, .03), (.637, .020, .04))]; tube('Coat', 'coat', CT, lip=.07)
        tube('Coat collar', 'coat', [coat(1.463, .004, 0, 14), coat(1.440, .016, 0, 14)], toplip=.10); CS = surface([t for n, _, T in parts if n == 'Coat' for t in T])
        for z in (1.345, 1.265, 1.185, 1.105, .875, .80, .725): tube('Coat stitches', 'coat low', [[mid(R)+(p-mid(R))*q+A(0, 0, h_) for p in R] for q, h_ in ((1.0, .011), (1.045, .0), (1.0, -.011)) for R in [[np.array(CS.ray_cast(Vector((d[0]*1.5, -.022+d[1]*1.5, z)), Vector((-d[0], -d[1], 0)))[0]) for d in [(math.sin(a), -math.cos(a)) for a in np.linspace(0, 2*math.pi, 19)[:-1]]]]])
        tube('Belt', 'leather', [coat(z, k, 0, 18) for z, k in ((.995, .030), (.992, .044), (.948, .044), (.945, .030))]); bk = on(0, .97, .018, CS)
        add('Buckle', 'iron', strip([bk+A(-.030, 0, .026), bk+A(.030, 0, .026)], [bk+A(-.030, 0, -.026), bk+A(.030, 0, -.026)])+strip([bk+A(-.030, 0, .026), bk+A(-.030, 0, -.026), bk+A(.030, 0, -.026), bk+A(.030, 0, .026)], [bk+A(-.034, .02, .030), bk+A(-.034, .02, -.030), bk+A(.034, .02, -.030), bk+A(.034, .02, .030)], True), out=bk+A(0, .012, 0))
        band('Coat edge', 'coat low', ((-.050, 1.325), (-.056, 1.23), (-.062, 1.14), (-.068, 1.02)), .009, .020, CS); band('Coat edge', 'coat low', ((-.070, .935), (-.076, .86), (-.082, .76), (-.088, .655)), .009, .020, CS)
        spear(.335, -.075, 2.10)
        sc = A(-.345, -.120, .87); sr = lambda r, y: [sc+A(r*.82*math.cos(a), y, r*1.1*math.sin(a)) for a in np.linspace(0, 2*math.pi, 15)[:-1]]
        RR = [sr(.198, .0), sr(.198, -.014), sr(.168, -.024), sr(.092, -.040)]; add('Shield', 'wood', strip(RR[0], RR[1], True)+strip(RR[2], RR[3], True), out=sc+A(0, .05, 0)); add('Shield rim', 'leather', strip(RR[1], RR[2], True), out=sc+A(0, .05, 0)); add('Shield back', 'wood', [[RR[0][i], RR[0][(i+1) % 14], sc+A(0, -.004, 0)] for i in range(14)], out=sc-A(0, .2, 0))
        add('Shield arms', 'tan', [[RR[3][i], RR[3][(i+1) % 14], sc+A(0, -.046, 0)] for i in range(14)], out=sc+A(0, .05, 0))
        for r in (1, -1): add('Shield mark', 'mark', quad(*[sc+A(x, -.050-.002*(r > 0), z) for x, z in ((-.056*r, .066), (-.032*r, .082), (.056*r, -.066), (.032*r, -.082))]), out=sc+A(0, .05, 0))
    if S['role'] == 'bandit':
        xs = (-.125, -.075, 0, .075, .125)
        for side in (-1, 1): panel('Vest', 'vest', xs, lambda x: 1.335+.35*abs(x)-(.0 if side < 0 else -.02), lambda x: 1.035+.020*(round(abs(x)*25) % 2), .030, side, 3, .018)
        VS = {s: surface([t for n, _, T in parts if n == 'Vest' for t in T if (mid(t)[1] > 0) == (s > 0)]) for s in (-1, 1)}
        for z in (1.25, 1.13):
            for s in (-1, 1): band('Vest cord', 'cord', [(x*.98, z+.004*math.sin(x*40)) for x in xs], .007, .008, VS[s], s, .0)
        for s in (-.108, .108): belt_('Vest strap', 'vest', [((s, -.02, 1.345), (0, -1, 0)), ((s, -.005, 1.34), (0, -math.cos(.8), math.sin(.8))), ((s, -.005, 1.34), (0, -math.cos(1.3), math.sin(1.3))), ((s, -.005, 1.34), (0, -math.cos(1.9), math.sin(1.9))), ((s, -.005, 1.34), (0, -math.cos(2.5), math.sin(2.5))), ((s, -.02, 1.36), (0, 1, 0))], .017, .036, .012)
        for k, (a, b, c_) in enumerate((((.226, .0, 1.338), (.232, .0, 1.300), (.246, .0, 1.245)), ((.198, .0, 1.400), (.212, .0, 1.375), (.233, .0, 1.315)))): tube('Metal shoulder', 'iron', limb(((A(*a)+A(-.012, 0, .024), .020, .030, (-.6, 0)), (a, .050, .066, (-.55, 0)), (b, .068, .086, (-.45, 0)), (c_, .074, .092, (-.25, 0))), 8), top=True, lip=.10)
        tube('Arm guard', 'leather', [[p*[-1, 1, 1] for p in R][::-1] for R in limb((((.264, .007, 1.035), .050, .058, (0, 0)), ((.272, .004, .97), .051, .058, (0, 0)), ((.286, -.008, .87), .042, .049, (0, 0)), ((.293, -.016, .80), .034, .042, (0, 0))))], lip=.12, toplip=.12)
        for z, r in ((.93, .050),): rope('Guard cord', [ax(z)*[-1, 1, 1]+A(math.sin(a)*r, -math.cos(a)*r*1.14, 0) for a in np.linspace(0, 2*math.pi, 10)[:-1]], .0055, True, 'cord', False)
        panel('Hip plate', 'iron', (-.150, -.115, -.080), lambda x: .925, lambda x: .80+.3*abs(x+.115), .022, -1, 2, .012)
        for x, z, w in ((.055, .70, .026), (.100, .74, .024), (.142, .71, .022)): band('Hip hide', 'leather', ((x*.95, .925), (x, .83), (x*1.06, z+.03), (x*1.08, z)), (w, w, w*.8, w*.35), .020)
        spear(.335, -.075, 1.86)

    return parts
# ---------- paint: one tone for each facet, and a quiet grain
lin = lambda c: np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4); srgb = lambda c: np.where(c <= .0031308, c*12.92, 1.055*np.clip(c, 0, None)**(1/2.4)-.055); rgb_ = lambda s: lin(np.array([int(s[i:i+2], 16) for i in (1, 3, 5)])/255.)
rgb = lambda *c: '#%02x%02x%02x' % c
LANDS = {'tranelle-dry': dict(cloth='#a63a22', sash='#9a301b', wrap='#74301f', straw='#cb9250', cord='#a97138'),
         'tranelle-water': dict(cloth=rgb(150, 157, 137), sash=rgb(135, 101, 72), wrap=rgb(135, 101, 72), straw=rgb(149, 139, 99), reed=rgb(158, 147, 102), sole=rgb(173, 132, 82), cord=rgb(170, 128, 80)),
         'varagne': dict(cloth=rgb(91, 124, 58), sash=rgb(84, 114, 54), mantle=rgb(70, 81, 41), wrap=rgb(67, 71, 43), straw=rgb(212, 165, 98), cord=rgb(172, 115, 61)),
         'neresol': dict(cloth=rgb(196, 80, 43), sash=rgb(184, 72, 36), trousers=rgb(166, 56, 20), wrap=rgb(140, 55, 22), straw=rgb(208, 142, 70), cord=rgb(173, 107, 54)),
         'medrenne': dict(cloth=rgb(216, 198, 170), sash=rgb(204, 185, 155), sleeve=rgb(86, 54, 34), mantle=rgb(86, 54, 34), hidefur=rgb(126, 98, 76), wrap=rgb(186, 120, 66), legwrap=rgb(190, 122, 66), sole=rgb(186, 120, 66), straw=rgb(190, 122, 66), cord=rgb(150, 94, 50)),
         'mirova': dict(cloth=rgb(170, 62, 36), skirt=rgb(113, 120, 48), sleeve=rgb(208, 106, 42), sash=rgb(113, 42, 50), wrap=rgb(108, 40, 48), stain=rgb(113, 42, 50), rod=rgb(195, 138, 74), straw=rgb(208, 142, 66), cord=rgb(168, 112, 58))}
def dark(c, k): return '#%02x%02x%02x' % tuple(int(int(c[i:i+2], 16)*k) for i in (1, 3, 5))
def mix(a, b, k): return '#%02x%02x%02x' % tuple(round(int(a[i:i+2], 16)*(1-k)+int(b[i:i+2], 16)*k) for i in (1, 3, 5))
def colors(S):
    'material: color, how much the facets differ, strongest difference by chance'
    L = LANDS[S['land']]; hair, fur = FURS[S.get('fur', 'brown')]; bold = S.get('style') == 'bold'; SK_ = SKINS_A if bold else SKINS; sk = SK_[S.get('skin', 0)]; cloth, sash, wrap = L['cloth'], L['sash'], L['wrap']; q = [int(sk[i:i+2], 16)/int(SK_[0][i:i+2], 16) for i in (1, 3, 5)]; on_skin = lambda c: '#%02x%02x%02x' % tuple(min(255, int(int(c[i:i+2], 16)*(1+(k-1)*.8))) for i, k in zip((1, 3, 5), q))
    if S.get('kind') == 'monk': cloth, sash = '#cdbd9d', '#c0ae8c'
    if S.get('kind') == 'priest': cloth, sash = '#574a40', '#4c4037'
    skirt, sleeve, mantle, trousers, legwrap = L.get('skirt', cloth), L.get('sleeve', cloth), L.get('mantle', cloth), L.get('trousers', cloth), L.get('legwrap', cloth)
    if S.get('kind') in ('monk', 'priest', 'rich', 'ruler'): skirt = sleeve = cloth
    if S['land'] == 'medrenne' and (S.get('kind') == 'prisoner' or S.get('role') == 'bandit'): sleeve = cloth      # they wear no coat
    if S.get('kind') == 'monk': mantle, trousers, legwrap = '#bfae8b', '#c3b28f', '#bfae8b'
    guard = L['mantle'] if S['land'] == 'medrenne' else dark(cloth, .78)
    lowc = dark(cloth, .64)
    C = {'cloth': (cloth, 1.1, .11), 'cloth low': (lowc, .4, .05), 'sash': (sash, .8, .08), 'sash low': (lowc, .4, .05), 'wrap': (wrap, 1.1, .11), 'wrap low': (dark(wrap, .62), .4, .05), 'skin': (sk, .9, .05), 'skin low': (on_skin('#6e3c27'), .4, .05), 'lip': (on_skin('#8d503a'), .4, .03), 'lip light': (on_skin('#a3634b'), .4, .03), 'white': ('#a99a8c', 0, 0), 'mouth': (on_skin('#4f2b20'), 0, 0), 'lid': (on_skin('#87523a'), .4, .03), 'lash': (on_skin('#35211a'), 0, 0), 'brow': (mix(hair, sk, .30), .5, .05),
            'iris': (S['eyes']['iris'] if 'eyes' in S else '#000000', 0, 0), 'black': ('#1a1412', 0, 0), 'hair': (hair, 1.2, .26), 'fur': (fur, 1.3, .28), 'straw': (L['straw'], .8, .07), 'straw low': (dark(L['straw'], .72), .3, .05), 'straw under': (dark(L['straw'], .87), .3, .06), 'cord': (L['cord'], .6, .1), 'patch': (dark(cloth, .68), .8, .08), 'patch low': (dark(cloth, .5), .4, .05),
            'skirt': (skirt, 1.1, .11), 'sleeve': (sleeve, 1.1, .11), 'mantle': (mantle, 1.1, .11), 'trousers': (trousers, 1.1, .11), 'legwrap': (legwrap, 1.0, .12), 'hidefur': (L.get('hidefur', fur), 1.1, .2), 'stain': (L.get('stain', cloth), .9, .09), 'rod': (L.get('rod', cloth), .9, .13), 'reed': (L.get('reed', L['straw']), .9, .10), 'sole': (L.get('sole', L['straw']), .8, .07), 'coat': (guard, 1.0, .10), 'coat low': (dark(guard, .64), .5, .06), 'vest': ('#b08c52', .9, .10), 'vest low': ('#7d6238', .4, .05), 'leather': ('#5d412d', 1.0, .10), 'leather low': ('#3c2a1e', .4, .05), 'iron': ('#6c7078', 1.2, .09), 'iron low': ('#44474d', .5, .05), 'wood': ('#80603f', .9, .09), 'wood low': ('#5a432c', .4, .05), 'tan': ('#c4a068', .4, .04), 'mark': ('#6b1f12', .2, .03), 'cyan': ('#3f9dbc', .9, .07), 'cyan low': ('#2b6d84', .4, .04),
            'linen': ('#cdbd9d', 1.0, .07), 'linen low': ('#9d8f74', .4, .04), 'grain': ('#cfa557', .9, .14)}
    if bold: C.update({'lip': (on_skin('#8f4c3a'), .4, .04), 'lip light': (on_skin('#a65d48'), .4, .04), 'white': ('#cbb79f', 0, 0), 'mouth': ('#4c2618', 0, 0)})
    for k in list(C): C.setdefault(k+' low', (dark(C[k][0], .65), .4, .05))
    return C
Hs = lambda a, b=0: np.modf(np.abs(np.sin(a*12.9898+b*78.233)*43758.5453))[0]
def painted(S, parts, body=None, SZ=1024):
    'the body, the place of each facet on the image, and the image'
    MAT = colors(S); rng = np.random.default_rng(5+S['seed']); norm = lambda t: (lambda n: n/max(np.linalg.norm(n), 1e-12))(np.cross(t[1]-t[0], t[2]-t[0])); rust = np.asarray(Image.open(f'{PATTERN}/{S["cloth"]}.jpg').convert('RGB').resize((190, 208), Image.LANCZOS))/255. if S.get('cloth') else None
    F0 = [(nm, m, t) for nm, m, T in parts for t in T]; faces = [(nm, m, np.array([warp(p, body) for p in t]) if body and body != 'man' else t) for nm, m, t in F0]; keep = [i for i, f in enumerate(faces) if np.linalg.norm(np.cross(f[2][1]-f[2][0], f[2][2]-f[2][0])) > 1e-9]; F0 = [F0[i] for i in keep]; faces = [faces[i] for i in keep]; NN = [norm(t) for _, _, t in faces]; DEN = 620; PAD = 3; order = []
    def tone(mat, n): _, calm, ch = MAT[mat]; u = .84+.34*n[2]+.12*max(0, -n[1])+.08*n[0]; return float(np.clip(u, .45, 1.45)**calm*(1+rng.uniform(-ch, ch)))
    for i, (_, _, t) in enumerate(faces):
        l = [np.linalg.norm(t[(e+1) % 3]-t[e]) for e in range(3)]; e = int(np.argmax(l)); a, b, c = t[e], t[(e+1) % 3], t[(e+2) % 3]; ux = (b-a)/l[e]; x = (c-a)@ux; order.append((np.linalg.norm(c-a-ux*x), i, e, l[e], x))
    order.sort(key=lambda s: -s[0])
    def pack(den):
        x = y = row = 0; o = []
        for h_, i, e, w, cx in order:
            W, Hh = math.ceil(w*den)+2*PAD+1, math.ceil(h_*den)+2*PAD+1
            if x+W > SZ: x = 0; y += row; row = 0
            o.append((i, e, x, y, w, h_, cx, W, Hh)); x += W; row = max(row, Hh)
        return o, y+row
    while pack(DEN)[1] > SZ: DEN -= 10
    tex = np.zeros((SZ, SZ, 3)); UV = [None]*len(faces); big = lambda n: np.asarray(Image.fromarray(rng.normal(size=(n, n)).astype('f4')).resize((SZ, SZ), Image.BICUBIC)); g1, g2 = big(64), big(700)
    for i, e, x, y, w, h_, cx, W, Hh in pack(DEN)[0]:
        nm, mat, t = faces[i]; n = NN[i]; a, b, c = F0[i][2][e], F0[i][2][(e+1) % 3], F0[i][2][(e+2) % 3]
        yy, xx = np.mgrid[y:y+Hh, x:x+W]; px, py = (xx-x-PAD+.5)/DEN, (yy-y-PAD+.5)/DEN; r_ = py/h_; q_ = (px-cx*r_)/w; P = a+q_[..., None]*(b-a)+r_[..., None]*(c-a); X, Y, Z = P[..., 0], P[..., 1], P[..., 2]
        base = rgb_(MAT[mat][0])
        if rust is not None and mat in ('cloth', 'sash', 'skirt', 'sleeve', 'cloth low', 'skirt low', 'sleeve low'):        # patterned linen
            n0 = norm(F0[i][2]); u = X if abs(n0[1]) > abs(n0[0]) else Y; k = rust.shape[1]/.66; base = lin(rust[(-Z*k).astype(int) % rust.shape[0], (u*k).astype(int) % rust.shape[1]])*(1.25 if not mat.endswith('low') else .7)
        col = np.ones(P.shape)*base*(tone(mat, n) if not nm.startswith('Face') else (1+.075*(int(nm[5])-2))**2.2)*(1+.03*g1[yy, xx]+.025*g2[yy, xx])[..., None]
        if mat.startswith(('cloth', 'skirt', 'sleeve', 'mantle', 'trousers', 'legwrap', 'stain', 'wrap', 'sash', 'coat', 'patch', 'linen', 'cyan')): u_ = np.arctan2(X, -Y)*.19 if 'Sleeve' not in nm else Y; col = col*(1+.045*np.sin(u_*900)*np.sin(Z*900)+.03*np.sin(Z*420+3*np.sin(u_*60))*np.sin(u_*330))[..., None]       # a fine weave
        if mat in ('straw', 'straw under', 'sole', 'reed'):                                 # plaited rushes: rows that run round the hat
            yc = HY if S.get('eyes') else 0; an = np.arctan2(X, -(Y-yc)); r_ = np.hypot(X, Y-yc); row = (r_/.018 if 'brim' in nm or 'under' in nm else Z/.018) if 'Sole' not in nm else Y/.012; k = np.floor(row); f = row-k; m_ = 46 if 'Sole' not in nm else 26; s = np.floor(an/(2*math.pi)*m_+k*.5); col = col*(.78+.36*Hs(s, k))[..., None]*(1-.30*np.clip(1-np.minimum(f, 1-f)*9, 0, 1))[..., None]
        if mat in ('vest', 'rod'): k = np.floor(X/.011); col = col*(.84+.28*Hs(k, np.floor(Z/.06+k*.4)))[..., None]
        if mat == 'wood': col = col*(1+.10*np.sin(Z*34+8*np.sin(X*70+Y*50)))[..., None]
        if mat in ('hair', 'fur'): q = np.arctan2(X-(.28*np.sign(X) if mat == 'fur' else 0), Y-(0 if mat == 'fur' else HY)); col = col*(1+.20*np.sin(q*46+Z*18)*np.sin(q*17+1))[..., None]
        if mat == 'cord': col = col*(1+.28*np.sin((X+Y+Z*1.6)*520))[..., None]
        tex[y:y+Hh, x:x+W] = col; uv = np.zeros((3, 2)); uv[e] = x+PAD, y+PAD; uv[(e+1) % 3] = x+PAD+w*DEN, y+PAD; uv[(e+2) % 3] = x+PAD+cx*DEN, y+PAD+h_*DEN; UV[i] = uv/SZ
    return faces, UV, (srgb(np.clip(tex, 0, 1))*255).round().astype('u1')
# ---------- the tools and loads that any person can carry: each stands alone with its foot at the origin
def tool(name):
    global parts, rg
    parts = []; rg = np.random.default_rng(9); C_ = lambda a, r, z, k=1: A(math.cos(a)*r, math.sin(a)*r*k, z); T = np.linspace(0, 2*math.pi, 17)[:-1]; circle = lambda z, r, n=14, k=1: oval((0, 0, z), r, r*k, r*k, n, p=1)
    def rod(nm, mat, P, r, closed=False, n=6):
        P = [A(*p) for p in P]; m = len(P); R = []; u = None
        for i, p in enumerate(P):
            t = (P[(i+1) % m]-P[i-1]) if closed else P[min(i+1, m-1)]-P[max(i-1, 0)]; t = t/np.linalg.norm(t); u = np.cross(t, A(.13, .21, 1) if abs(t[2]) < .8 else A(1, .2, 0)) if u is None else u-t*(u@t); u = u/np.linalg.norm(u); w = np.cross(t, u); R.append([p+(u*math.cos(a)+w*math.sin(a))*r for a in np.linspace(0, 2*math.pi, n+1)[:-1]])
        if closed: R.append(R[0])
        for a, b in zip(R, R[1:]): add(nm, mat, strip(a, b, True), out=(mid(a)+mid(b))/2)
        if not closed:
            for a, b in ((R[0], R[1]), (R[-1], R[-2])): add(nm, mat, [[a[i], a[(i+1) % n], mid(a)] for i in range(n)], out=mid(b))
    def sack(nm, mat, c, s):
        R = [oval(A(*c)+A(0, 0, z*s[2]), s[0]*w*rg.uniform(.95, 1.05), s[1]*w, s[1]*w, 9, turn=j % 2*.35, p=.9) for j, (z, w) in enumerate(((-1, .62), (-.55, .96), (.1, 1), (.62, .84), (1, .42)))]; R = [[p+rg.uniform(-.006, .006, 3) for p in r] for r in R]; tube(nm, mat, R, top=True, bottom=True)
    if name == 'Spade':                          # of a farmer
        rod('Shaft', 'wood', [(0, 0, .20), (0, 0, .7), (0, 0, 1.16)], .018); rod('Grip', 'wood', [(-.07, 0, 1.17), (.07, 0, 1.17)], .018)
        tube('Blade', 'iron', [[A(-w, 0, z), A(0, -t, z), A(w, 0, z), A(0, t, z)] for z, w, t in ((0, .030, .003), (.045, .080, .006), (.20, .088, .010), (.235, .080, .012), (.30, .022, .022))], top=True, bottom=True)
    if name == 'Basket':                         # of grain
        tube('Basket', 'straw', [circle(z, r) for z, r in ((.0, .15), (.11, .195), (.20, .218), (.30, .228))], top=True); tube('Basket in', 'straw low', [[p for p in R][::-1] for R in (circle(.30, .214), circle(.245, .205))]); parts[-1] = (parts[-1][0], parts[-1][1], [t[::-1] for t in parts[-1][2]])
        G = [circle(.262, .212), circle(.292, .150, 14), circle(.322, .075, 14)]; G = [[p+A(0, 0, rg.uniform(-.007, .007)) for p in R] for R in G]; add('Grain', 'grain', strip(G[0], G[1], True)+strip(G[1], G[2], True)+[[G[2][i], G[2][(i+1) % 14], A(0, 0, .332)] for i in range(14)], out=(0, 0, -1))
        for z, r in ((.012, .156), (.135, .207), (.30, .226)): rod('Rim', 'cord', circle(z, r, 16), .011, True, 5)
    if name == 'Net':                            # of a fisher, gathered in one hand
        at = lambda a, t: (lambda r: A(math.cos(a)*r, math.sin(a)*r*.7, .85-.83*t))(.02+.24*t**.8*(1+.18*math.sin(a*3+t*5)))
        for s in (1, -1):
            for i in range(11): rod('Net', 'cord', [at(i/11*6.283+s*t*1.9, t) for t in np.linspace(0, 1, 8)], .0042, n=3)
        rod('Net edge', 'cord', [at(a, 1) for a in np.linspace(0, 6.283, 25)[:-1]], .008, True, 4); rod('Net rope', 'cord', [(0, 0, .83), (.01, 0, .90), (.045, 0, .935), (.075, 0, .90)], .013)
        for a in np.linspace(0, 6.283, 12)[:-1]: c = at(a, 1); tube('Float', 'wood', [oval(c+A(0, 0, z), r, r, r, 6, p=1) for z, r in ((-.024, .010), (0, .022), (.024, .010))], top=True, bottom=True)
    if name == 'Hammer':                         # of a smith
        rod('Handle', 'wood', [(0, 0, 0), (0, 0, .2), (0, 0, .385)], .017); q = lambda x, h, d: [A(x, -d, .42-h), A(x, d, .42-h), A(x, d, .42+h), A(x, -d, .42+h)]; tube('Head', 'iron', [q(-.082, .026, .022), q(-.072, .036, .032), q(.040, .036, .032), q(.094, .012, .030)], top=True, bottom=True)
        for z in (.02, .05, .08): rod('Wrap', 'cord', circle(z, .019, 8), .006, True, 4)
    if name == 'Roll':                           # of linen, of a weaver
        c = lambda x, r: [A(x, math.cos(a)*r, .11+math.sin(a)*r) for a in np.linspace(0, 2*math.pi, 13)[:-1]]; tube('Roll', 'linen', [c(-.34, .104), c(-.10, .110), (c(.12, .108)), c(.34, .105)])
        for s in (-1, 1):
            for k, (r0, r1, d) in enumerate(((.104, .078, .0), (.078, .050, .010), (.050, .024, .0), (.024, .001, .012))): add('Roll end', 'linen' if k % 2 == 0 else 'linen low', strip(c(s*(.34-(.0 if k == 0 else .006)), r0), c(s*(.34-d), r1), True), out=(0, 0, .11))
            rod('Tie', 'cord', c(s*.2, .114), .009, True, 5)
        L_0 = [A(x, -.100, .165) for x in np.linspace(-.34, .34, 5)]; add('Roll edge', 'linen low', strip(L_0, [A(p[0], -.121, .112) for p in L_0]), out=(0, 0, .0))
    if name == 'Frame':                          # the back frame of a trader or a porter
        for x in (-.19, .19): rod('Upright', 'wood', [(x, 0, 0), (x*.95, 0, .5), (x*.9, 0, .95)], .019); rod('Shelf', 'wood', [(x*.95, 0, .08), (x*.95, .25, .10)], .015)
        for z in (.06, .42, .88): rod('Bar', 'wood', [(-.215, -.012, z), (.215, -.012, z)], .015)
        rod('Shelf', 'wood', [(-.21, .23, .112), (.21, .23, .112)], .013)
        sack('Bundle', 'linen', (0, .145, .275), (.205, .115, .155)); sack('Bundle', 'linen', (.01, .130, .575), (.170, .100, .140)); sack('Bundle', 'straw', (-.01, .110, .825), (.130, .085, .105))
        for z, w, d in ((.27, .205, .262), (.58, .178, .232)): rod('Lash', 'cord', [(-.185, .0, z), (-w, .06, z), (-w*.95, d*.78, z), (-w*.5, d+.01, z), (w*.5, d+.01, z), (w*.95, d*.78, z), (w, .06, z), (.185, 0, z)], .008, n=5)
        for x in (-.11, .11): rod('Strap', 'cord', [(x, -.03, .86), (x*1.15, -.15, .70), (x*1.15, -.16, .45), (x*1.1, -.10, .20), (x, -.03, .075)], .012, n=5)
    return parts
# ---------- one file for the people of a land, one for the others
def check(S, F):
    'parts that go through each other, in the finished body'
    out = []
    for a, b in ((('Arm', 'Hand', 'Finger', 'Thumb'), ('Robe', 'Sash', 'Wrap', 'Coat', 'Blanket', 'Belt', 'Sleeve', 'Shield', 'Spear')), (('Mane', 'Side', 'Braid', 'Crown'), ('Hat',)), (('Mane', 'Side', 'Braid'), ('Robe', 'Collar', 'Wrap', 'Cape', 'Blanket', 'Coat', 'Vest', 'Chest', 'Sleeve')), (('Leg', 'Foot', 'Cord', 'Toe'), ('Robe',)), (('Chest',), ('Robe',)), (('Head', 'Ear'), ('Hat', 'Crown', 'Mane top')), (('Sleeve',), ('Cape', 'Vest', 'Blanket', 'Wrap', 'Sash', 'Coat', 'Shield', 'Spear')), (('Face', 'Head'), ('Collar', 'Robe', 'Coat', 'Cape', 'Wrap'))):
        X_, Y_ = [[(n, t) for n, _, t in F if n.startswith(k) and not n.startswith(('Hat under', 'Mane top'))] for k in (a, b)]
        if X_ and Y_:
            C_ = {}
            for i, k in surface([t for _, t in X_]).overlap(surface([t for _, t in Y_])): q = f'{X_[i][0].split(".")[0]}|{Y_[k][0].split(".")[0]}'; C_[q] = C_.get(q, 0)+1
            out += [f'{q} {n}' for q, n in C_.items()]
    return ', '.join(out)
def make(job):
    S, kind = job
    if kind == 'tool': return [(S['name'], *painted(S, tool(S['name']), None, 512))]
    P = person(S); loose = ('Spear', 'Shield', 'Cyan belt'); own = [p for p in P if not p[0].startswith(loose)]; F, UV, im = painted(S, P, S['body']); out = []
    for nm, pick in [(S['name'], lambda f: not f[0].startswith(loose))]+[(f"{S['name']} {l}", lambda f, l=l: f[0].startswith(l)) for l in loose]:
        k = [i for i, f in enumerate(F) if pick(f)]
        if k: out.append((nm, [F[i] for i in k], [UV[i] for i in k], im))
    print(f"{S['name']:14} body {len(out[0][1])}  {check(S, F)}", flush=True); return out
if __name__ == '__main__':
    from multiprocessing import Pool
    OUT, LAND = sys.argv[1:3]; only = sys.argv[3:]
    for group, file in zip(crowd(LAND), (LAND, LAND+'-others')):
        jobs = [(s, 'person') for s in group]
        if file == 'tranelle-dry-others': jobs += [(dict(name=n, land=LAND, seed=400+i, col=i+.5, row=-1), 'tool') for i, n in enumerate(('Spade', 'Basket', 'Net', 'Hammer', 'Roll', 'Frame'))]
        if only: jobs = [j for j in jobs if j[0]['name'] in only]
        if not jobs: continue
        with Pool(4) as pool: done = pool.map(make, jobs, 1)
        bpy.ops.wm.read_factory_settings(use_empty=True); D = bpy.data
        for (S, _), objs in zip(jobs, done):
            head = None; im = D.images.new(S['name'], *objs[0][3].shape[1::-1]); px = np.ones((*objs[0][3].shape[:2], 4), 'f4'); px[..., :3] = objs[0][3][::-1]/255.; im.pixels.foreach_set(px.ravel()); im.pack()
            m = D.materials.new(S['name']); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .95; bs.inputs['Specular IOR Level'].default_value = .1; tn = m.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = im; m.node_tree.links.new(tn.outputs[0], bs.inputs['Base Color'])
            for nm, F, UV, _ in objs:
                me = D.meshes.new(nm); me.from_pydata([tuple(p) for _, _, t in F for p in t], [], [(3*k, 3*k+1, 3*k+2) for k in range(len(F))]); uv = me.uv_layers.new(name='paint'); uv.data.foreach_set('uv', np.array([(u, 1-v) for q in UV for u, v in q], 'f4').ravel()); me.materials.append(m); o = D.objects.new(nm, me); bpy.context.scene.collection.objects.link(o)
                for g in dict.fromkeys(f[0].split('.')[0] for f in F): o.vertex_groups.new(name=g).add([3*i+j for i, f in enumerate(F) if f[0].split('.')[0] == g for j in range(3)], 1, 'ADD')
                if head: o.parent = head
                else: head = o; o.location = (0, 0, 0) if len(jobs) == 1 else (S['col']*1.05-3.15, S['row']*1.3, 0) if S['row'] >= 0 else (S['col']*1.05-2.6, 2.6, 0)
        bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{file}.blend', compress=True); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{file}.glb', export_image_format='JPEG', export_image_quality=90)
