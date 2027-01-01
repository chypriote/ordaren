# The three great swords of the school of fire: python3 fire.py <out folder> <1, 2 or 3>
from schoolkit import *
i = int(sys.argv[2]); S = School({1: 458, 2: 408, 3: 476}[i]); H = BLADES['fire']['hilts'][i-1]['ops']
def waves(M):
    'the long pieces joined to one line, and the short ones beside it'
    L = [m['p'] for m in M if m['w'] > 3]; return [(L[0][:3]+[p for q in L[1:-1] for p in q[1:3]]+L[-1][1:], 6.5)]+[(m['p'], 5) for m in M if m['w'] < 3]
S.steel('fire', i-1, mark=waves, half=10.5, short=75)
def flame(P, w, z, k, seed=0, m=None, fat=1.12):
    'a tongue of fire: broad near its root, with a sharp tip'
    P = [(x, y, z) for x, y in P]; L = sum(math.dist(a, b) for a, b in zip(P, P[1:])); m = m or max(5, round(L/24)+2); return S.tube('Flames', 'gold', curve(P, m), lambda t: 0 if t == 1 else w*.5*fat*(1-t)**.75*(.8+.6*math.sin(math.pi*min(1, t*1.5)))+1.2, k=k, seed=seed, n=6, flat=.95)
G = [o for o in H if o['t'] == 'lick' and o['f'] == 'gold']; main, end, wind = [], [], []
for o in G:
    y = o['p'][0][1]; (end if y < -290 else wind if i == 2 and y < -29 and o['w'] < 30 and abs(o['p'][0][0]) < 30 and min(p[1] for p in o['p']) < -130 else main).append(o)
W = [S.knot('Flames', 'gold', [(-y, -x, x, z) for y, x, z in ((50, 20, 18), (36, 34, 27), (12, 42, 34), (-14, 42, 34), (-38, 32, 27), (-54, 20, 19))], 2)]
for j, o in enumerate(main):
    big = o['w'] > 34; step = (j % 3)*1.7
    for z in (1, -1):
        if i == 2: P = o['p']; W.append(flame(P, o['w']*.92, z*(17+step), z*.1, j))
        else: W.append(flame(o['p'], o['w']*(1 if big else 1.05), z*(7+step), z*.42, j))
W += S.heart('red', 'gold', rim=42 if i != 2 else 46); S.union('Flames', 'gold', W); S.grip(-44, -322, 19.5)
if i == 2:   # one flame winds round the grip
    n = 34; A = [(r, a) for r, a in ((24+0*t, 1.2+t*2*math.pi*1.9) for t in np.linspace(0, 1, n))]
    S.tube('Flames', 'gold', [(r*math.cos(a), -58-210*t, r*.88*math.sin(a)) for (r, a), t in zip(A, np.linspace(0, 1, n))], lambda t: 0 if t in (0, 1) else 9.5*(.35+.65*math.sin(math.pi*min(1, .12+t*.95))), seed=5, jit=.1)
c = {1: (-328, 24), 2: (-350, 22), 3: (-334, 26)}[i]; W = [S.knot('Pommel', 'gold', [(-c[0]+c[1]*y, -x*c[1], x*c[1], x*c[1]*.9) for y, x in ((-1.25 if i == 2 else -.9, .8), (-.5, 1), (.2, 1.05), (.9, .7), (1.2, .4))], 5)]
for j, o in enumerate(end):
    for z in (1, -1): W.append(flame(o['p'], o['w']*1.08, z*(o['w']*.28+(j % 3)), 0, j))
if i != 2:   # flames to the front and to the back
    for a, l, w in ((.9, 92, 17), (2.3, 78, 15), (4.0, 88, 17), (5.4, 74, 15)): W.append(S.tube('Pommel', 'gold', curve([(8*math.cos(a), c[0]+4, 8*math.sin(a)), (23*math.cos(a), c[0]-l*.35, 23*math.sin(a)), (22*math.cos(a), c[0]-l*.7, 22*math.sin(a)), (36*math.cos(a), c[0]-l, 36*math.sin(a))], 7), lambda t, w=w: 0 if t == 1 else w*(1-t)**.7+1, seed=int(a*9)))
S.union('Pommel', 'gold', W)
S.paint(sys.argv[1], f'fire-{i}', {
    'steel': dict(color=hexa('#8f9193'), line=.9, jit=.1, side=.34, tint=(1.08, 1.05, 1.03)), 'vein': dict(color=hexa('#7d4632'), line=.3, dark=.5, side=.5),
    'gold': dict(color=hexa('#a87636'), line=.75, grain=.14, dark=.5, jit=.09, fine=.35, creep=2.4, soft=3, patina=lambda p, n: 1.0, **{'patina color': hexa('#8d3a1f')}),
    'red': dict(color=hexa('#b3261e'), line=.55, jit=.14), 'leather': dict(color=hexa('#4a1f1a'), line=.2, grain=.14, dir=(1, 0, .1)), 'cord': dict(color=hexa('#8a4a2c'), line=.4)})
