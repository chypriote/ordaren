# The three great swords of the school of metal: python3 metal.py <out folder> <1, 2 or 3>
from schoolkit import *
i = int(sys.argv[2]); S = School({1: 444, 2: 456, 3: 448}[i])
def bolts(M):
    'the small pieces of the lightning, joined to long lines'
    L = []; key = lambda p: (round(p[0]), round(p[1]))
    for m in M:
        a, b = ((p[0]*(1 if i == 2 else .6), p[1]) for p in (m['p'][0], m['p'][-1])); t = next((l for l in L if key(l[0][-1]) == key(a) and m['w'] > l[1]*.4), None)
        if t: t[0].append(b)
        else: L.append(([a, b], m['w']))
    return [(p, max(3.2, min(6, w*.8))) for p, w in L if len(p) > 3]
S.steel('metal', i-1, half=11, cut=10 if i < 3 else 7, rim=4, blunt=True, mark=bolts)
gem = lambda r, d=36: S.slab('Gem', 'bright', [(0, r*1.35), (r*1.1, 0), (0, -r*1.35), (-r*1.1, 0)], d, 14)
prism = lambda R: S.body('Pommel', 'bright', [[(r*math.cos(a), y, r*math.sin(a)) for a in np.arange(4)*math.pi/2] if r else [(0, y, 0)] for r, y in R])
P = .5
if i == 1:     # two horns beside the hand
    W = [gem(50)]
    for s in (1, -1):
        Q = curve([(10, 0, 0), (96, 9, 0), (158, -46, 0), (162, -128, 0), (136, -196, 0), (92, -262, 0)], 13); n = len(Q)-1
        W.append(S.bar('Horns', 'bright', [(s*x, y, 0 if j == n else 31*(1-(j/n)**2.2)+1, 27*(1-(j/n)**2.2)+1) for j, (x, y, _) in enumerate(Q)], s*.28)); W.append(S.bar('Horns', 'bright', [(s*96, 6, 21, 19), (s*152, 66, P, P)], s*.28))
    prism([(20, -330), (43, -338), (21, -384), (0, -444)]); g = -338
elif i == 2:   # an arrow with two windows
    W = [gem(50)]
    for s in (1, -1):
        for L in ([(8, -32, 16, 24), (84, 32, 20, 25), (126, 70, 19, 22), (150, 106, 14, 17), (176, 168, P, P)], [(10, 36, 13, 19), (64, 82, 13, 18), (126, 108, 12, 17), (146, 112, 9, 14)], [(54, 6, 10, 15), (50, 72, 10, 15)], [(106, 56, 16, 17), (168, 54, P, P)], [(138, 90, 14, 16), (194, 102, P, P)]): W.append(S.bar('Arrow', 'bright', [(s*x, y, w, d) for x, y, w, d in L], s*.18))
    S.bar('Pommel', 'bright', [(0, -346, 12, 21), (32, -392, 12, 21), (0, -442, 12, 21), (-32, -392, 12, 21), (0, -346, 12, 21)]); g = -344
else:          # a star of the storm
    W = [gem(50)]
    for x, y, w, d in ((254, 0, 34, 38), (-254, 0, 34, 38), (0, 156, 26, 36), (0, -86, 24, 32), (80, 80, 25, 33), (-80, 80, 25, 33), (80, -80, 25, 33), (-80, -80, 25, 33)):
        W.append(S.bar('Star', 'bright', [(-x*.04, -y*.04, w, d), (x*.16, y*.16, w, d), (x, y, P, P)], 0))
    for a in (.55, math.pi-.55, -.55, math.pi+.55): W.append(S.body('Star', 'bright', [[(c*18*math.cos(a+math.pi/2)*1+0, b*18, c*18*math.sin(a+math.pi/2)) for c, b in ((1, 0), (0, 1), (-1, 0), (0, -1))], [(104*math.cos(a), 0, 104*math.sin(a))]]))
    V = []
    for x, y in ((0, 56), (0, -62), (48, 0), (-48, 0)): V.append(S.bar('Pommel', 'bright', [(-x*.1, -386-y*.1, 15, 19), (x, -386+y, P, P)]))
    for z in (1, -1): V.append(S.body('Pommel', 'bright', [[(14, -386, 0), (0, -372, 0), (-14, -386, 0), (0, -400, 0)], [(0, -386, z*46)]]))
    V.append(S.knot('Pommel', 'bright', [(338, -17, 17, 15, .7, 0), (350, -19, 19, 17), (364, -12, 12, 12)], 0, 0)); S.union('Pommel', 'bright', V); g = -344
W += S.heart('violet', 'bright', rim=44, outer=(1.3, 1.24), back=20); S.union('Guard', 'bright', W); S.grip(-46, g, 18.5)
S.paint(sys.argv[1], f'metal-{i}', {
    'steel': dict(color=hexa('#878b96'), line=.95, jit=.1, side=.36, tint=(1.03, 1.03, 1.1)), 'vein': dict(color=hexa('#50456e'), line=.3, dark=.5, side=.5),
    'bright': dict(color=hexa('#a3a6b0'), line=1, dark=.5, jit=.07, side=.32, fine=.4, creep=1.9, soft=3, patina=lambda p, n: 1.15, **{'patina color': hexa('#6a6680')}),
    'violet': dict(color=hexa('#6a3fb0'), line=.55, jit=.14), 'leather': dict(color=hexa('#2b2733'), line=.2, grain=.14, dir=(1, 0, .1)), 'cord': dict(color=hexa('#6c6880'), line=.4)})
