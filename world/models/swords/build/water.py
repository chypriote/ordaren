# The three great swords of the school of water: python3 water.py <out folder> <1, 2 or 3>
from schoolkit import *
i = int(sys.argv[2]); S = School({1: 412, 2: 412, 3: 424}[i])
S.steel('water', i-1, half=11, cut=11, rim=8, pull=14, mark=lambda M: [(m['p'], 5.5 if m['w'] > 3 else 3.8) for m in M if m['w'] > 2])
def pipe(P, w, m, taper=0, k=0, n=6, seed=0, end=True, name='Stream', jit=.06, **q): return S.tube(name, 'silver', curve(P, m), lambda t: 0 if t == 1 and end else w*(1-taper*t), k=k, n=n, seed=seed, jit=jit, **q)
def drop(x, y, z, r, tip, name='Drops'): return S.body(name, 'silver', [[(x, y-r, z)]]+[[(x+r*q*math.cos(a), y+h*r, z+r*q*math.sin(a)) for a in np.arange(8)*math.pi/4+.2] for q, h in ((.72, -.7), (1, 0), (.62, .8))]+[[(x, y+tip, z)]])
W = [S.knot('Stream', 'silver', [(-y, -x, x, z) for y, x, z in ((54, 20, 20), (38, 37, 29), (10, 44, 35), (-16, 44, 35), (-40, 34, 28), (-56, 20, 20))], 2)]
if i < 3: drop(0, -376, 0, 35, 66, 'Pommel')
if i == 1:     # one stream rises on one side and falls on the other
    for k in (1, -1):
        m = lambda P: [(k*x, k*y, 0) for x, y in P]
        W.append(pipe(m([(0, 0), (62, -7), (122, 10), (166, 50), (177, 102), (154, 142), (118, 136), (110, 104), (128, 92)]), 27, 16, .66, k*.3, 8, 1, flat=1.05)); W.append(pipe(m([(18, -20), (94, -33), (160, -8), (202, 40), (212, 96)]), 14, 9, .75, -k*.25, 6, 2)); W.append(pipe(m([(40, 20), (88, 36), (124, 62), (134, 100)]), 11, 7, .7, -k*.1, 6, 3))
    S.grip(-46, -324, 18.5)
elif i == 2:   # a fountain, with a drop at the end of each jet
    def jet(P, w, r, turn, seed):
        a = math.radians(turn); c = lambda d, h: (d*math.cos(a), h, d*math.sin(a)); d, h = P[-1]
        W.append(pipe([c(*p) for p in P], w, 11 if w > 9 else 10, .4, 0, 6, seed, end=False)); W.append(drop(*c(d, h-r*1.5), r, 2.2*r))
    for t in (0, 180): jet([(6, -2), (92, 8), (164, -8), (200, -58), (202, -112)], 17, 16, t, t)
    for t in (38, 142, 218, 322): jet([(6, 2), (58, 62), (112, 76), (154, 40), (164, -18)], 14, 14, t, t)
    for t in (70, 110, 250, 290): jet([(6, 6), (28, 104), (62, 152), (102, 138), (118, 88)], 11.5, 12, t, t)
    S.grip(-46, -324, 18.5)
else:          # a swept guard beside the hand, rings round the blade and a whirlpool as pommel
    bulge = lambda P, z: [(x, y, z*math.sin(math.pi*j/(len(P)-1))) for j, (x, y) in enumerate(P)]
    W.append(pipe(bulge([(30, -8), (84, -62), (102, -150), (82, -250), (22, -330)], 34), 9, 13, end=False, seed=1)); W.append(pipe(bulge([(96, -2), (152, -54), (170, -150), (142, -262), (82, -336), (16, -356)], -34), 9, 15, end=False, seed=2))
    M = curve([(66, -4, 0), (120, -58, 0), (137, -150, 0), (114, -250, 0), (64, -322, 0), (18, -342, 0)], 43)
    for f in (0, math.pi):
        L = []
        for j, p in enumerate(M): d = M[min(j+1, 42)]-M[max(j-1, 0)]; d /= np.linalg.norm(d); a = f+j/42*math.pi*7; L.append(p+np.array([-d[1], d[0], 0])*9*math.cos(a)+np.array([0, 0, 9*math.sin(a)]))
        W.append(S.tube('Stream', 'silver', L, 6.2, n=5, seed=3, jit=.04))
    for s in (1, -1):
        W.append(pipe([(s*10, -2, 0), (s*100, -2, 0), (s*190, -2, 0)], 12.5, 4, .12, end=False, seed=4)); W.append(S.tube('Stream', 'silver', [(s*206+20*math.cos(a), -2+17*math.sin(a), 0) for a in np.arange(9)*2*math.pi/9], 6, loop=True, seed=5)); W.append(drop(s*233, -4, 0, 12, 20, 'Stream'))
    for y, rx, rz in ((34, 66, 38), (68, 58, 32), (100, 50, 27)):   # rings round the blade, on two posts
        for lean in (-.15, .15): W.append(S.tube('Stream', 'silver', [(rx*math.cos(a), y+rx*lean*math.cos(a)+rz*.36*math.sin(a), rz*math.sin(a)) for a in np.arange(14)*2*math.pi/14], 4.8, n=5, loop=True, seed=6, jit=.04))
    for z in (1, -1): W.append(pipe([(0, 30, z*30), (0, 68, z*31), (0, 116, z*24)], 6.5, 5, .5, seed=7))
    S.turned('Grip', 'leather', 0, [(-y, r-3, r-3) for y, r in ((-46, 16), (-120, 18), (-200, 21), (-270, 18), (-330, 14))])
    for j in range(5): S.tube('Grip wire', 'silver', [(r*math.cos(a), -50-272*t, r*math.sin(a)) for t in np.linspace(0, 1, 22) for r, a in ((np.interp(t, (0, .28, .58, .85, 1), (16.5, 18.5, 21.5, 18, 14)), j*2*math.pi/5+t*2*math.pi*1.2),)], 5, n=5, jit=.04, seed=j)
    V = [S.knot('Stream', 'silver', [(316, -15, 15, 15, .7, 0), (328, -24, 24, 23), (346, -23, 23, 22), (358, -14, 14, 13)], 3), drop(0, -408, 0, 12, 22, 'Stream'), S.knot('Stream', 'silver', [(340, -14, 14, 14, .7, 0), (370, -22, 22, 22), (396, -12, 12, 12)], 4)]
    for j in range(5): V.append(S.tube('Stream', 'silver', [(r*math.cos(a), -324-80*t, r*math.sin(a)) for t in np.linspace(0, 1, 9) for r, a in ((40*math.sin(math.pi*t)+5, j*2*math.pi/5+t*2.6),)], 8, seed=j, jit=.05))
    W += V
W += S.heart('blue', 'silver', rim=42); S.union('Stream', 'silver', W)
S.paint(sys.argv[1], f'water-{i}', {
    'steel': dict(color=hexa('#8693a0'), line=.95, jit=.1, side=.34, tint=(1.0, 1.05, 1.12)), 'vein': dict(color=hexa('#3b6384'), line=.3, dark=.5, side=.5),
    'silver': dict(color=hexa('#9aa5a8'), line=.85, dark=.5, jit=.08, side=.25, grain=.08, fine=.35, creep=2.2, soft=3, patina=lambda p, n: 1.0, **{'patina color': hexa('#4f7f8c')}),
    'blue': dict(color=hexa('#2a6cb5'), line=.55, jit=.14), 'leather': dict(color=hexa('#1f3440'), line=.2, grain=.14, dir=(1, 0, .1)), 'cord': dict(color=hexa('#4d7486'), line=.4)})
