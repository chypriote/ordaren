# The three great swords of the school of earth: python3 earth.py <out folder> <1, 2 or 3>
from schoolkit import *
i = int(sys.argv[2]); S = School({1: 450, 2: 450, 3: 440}[i]); H = BLADES['earth']['hilts'][i-1]['ops']
S.steel('earth', i-1, half=13, gap=15, near_=4, cut=17, deep=4.5, rim=19, short=60, mark=lambda M: [(m['p'], 6.5 if m['w'] > 3 else 4.2) for m in M])
def carve(part, P, w=2.6, mat='carve'):
    'a dark line on a flat face, front and back'
    P = [np.array(p[:2], float) for p in P]; D = []
    for a, b in zip(P, P[1:]): c = max(1, int(np.hypot(*(b-a))/16)); D += [a+(b-a)*t/c for t in range(c)]
    D.append(P[-1])
    for sy in (1, -1):
        L = [(x, -y, S.depth(part, x, -y, sy, -99)) for x, y in D]; L = [(x, r, y-sy*.4) for x, r, y in L if abs(y) > 15 and abs(y) < 98]
        if len(L) > 1: S.wire('Carving', mat, L, w)
if i == 1:     # one rock
    P = [(-170, -38), (-122, -64), (-40, -53), (40, -62), (132, -55), (180, -22), (162, 32), (98, 50), (34, 64), (-30, 58), (-112, 47), (-170, 18)]
    A = S.slab('Rock', 'rock', P, 37, 13, 3.5, 4); W = [A]+S.heart('amber', 'rock', rim=46, outer=(1.4, 1.3), back=20, out=12); R = S.union('Rock', 'rock', W)
    for L in ([(-112, -50), (-93, -8), (-120, 18), (-106, 38)], [(95, -50), (112, -12), (88, 14), (104, 38)], [(-93, -8), (-68, 2), (-60, 26)]): carve(R, L)
    S.grip(-50, -326, 23); Q = [(-54, -322), (52, -320), (75, -366), (60, -422), (8, -448), (-50, -434), (-73, -380)]; B = S.slab('Pommel', 'rock', Q, 42, 15, 3, 7)
    for L in ([(-42, -334), (-10, -368), (-40, -422)], [(-10, -368), (60, -366)]): carve(B, L)
elif i == 2:   # columns of basalt
    def column(x, z, a, b, w, mat, turn, tilt=0):
        c = lambda y, k: [(x+w*k*math.cos(t), y+tilt*w*k*math.cos(t), z+w*k*math.sin(t)) for t in np.arange(6)*math.pi/3+turn]; return S.body('Columns', mat, [c(a, .8), c(a+5, 1), c(b-5, 1), c(b, .8)])
    D = [((-158, 0, -30, 40, 'dark'), (-148, 31, -22, 22, 'rock'), (-168, -30, -20, 24, 'rock')), ((-118, 0, -52, 64, 'rock'), (-107, 33, -46, 38, 'dark'), (-127, -33, -40, 32, 'dark')), ((-76, 0, -44, 36, 'dark'), (-66, 34, -36, 18, 'rock'), (-86, -34, -32, 14, 'rock')), ((76, 0, -56, 42, 'dark'), (86, 34, -48, 20, 'rock'), (66, -34, -44, 12, 'rock')), ((118, 0, -48, 78, 'rock'), (127, 33, -38, 48, 'dark'), (107, -33, -36, 40, 'dark')), ((158, 0, -40, 30, 'dark'), (168, 30, -34, 14, 'rock'), (148, -30, -30, 6, 'rock')), ((-34, 0, -60, 60, 'rock'), (-40, 26, -46, 34, 'dark'), (-40, -26, -42, 30, 'dark')), ((34, 0, -54, 52, 'rock'), (40, 26, -50, 40, 'dark'), (40, -26, -44, 26, 'dark')), ((0, 0, -70, 46, 'rock'),)]
    for g, L in enumerate(D):
        for j, (x, z, a, b, m) in enumerate(L): column(x, z, a, b, (25 if not j else 22)+(g % 3)*.7, m, .12*(g % 4)+.5*j, .12*((g+j) % 3-1))
    S.union('Seat', 'rock', [S.knot('Seat', 'rock', [(-y, -x, x, z) for y, x, z in ((58, 22, 24), (40, 40, 36), (8, 50, 41), (-20, 48, 41), (-44, 34, 34), (-62, 20, 24))], 3)]+S.heart('amber', 'rock', rim=47, outer=(1.4, 1.3), back=18, out=12)); S.grip(-56, -344, 22)
    for x, z, a, b, m, t in ((-30, 4, -428, -352, 'dark', .3), (30, -4, -420, -358, 'dark', .1), (0, 0, -450, -336, 'rock', .5), (4, 30, -412, -350, 'rock', .2), (-4, -30, -424, -354, 'rock', .7)): column(x, z, a, b, 23, m, t, .1)
else:          # carved stone
    P = [o['p'] for o in H if o['t'] == 'shape']; C = [o['p'] for o in H if o['t'] == 'carve']
    A = S.slab('Beam', 'rock', P[0], 34, 9, .8, 2); W = [A]+S.heart('amber', 'rock', rim=44, outer=(1.4, 1.3), back=18, out=12); R = S.union('Beam', 'rock', W)
    for L in C[:4]: carve(R, [(x*1.0, y) for x, y, *_ in L], 2.8)
    S.grip(-52, -332, 22); B = S.slab('Pommel', 'rock', P[2], 40, 11, .8, 3); carve(B, C[4], 2.8)
S.paint(sys.argv[1], f'earth-{i}', {
    'steel': dict(color=hexa('#8c8e8f'), line=.9, jit=.12, side=.34, tint=(1.06, 1.05, 1.03)), 'vein': dict(color=hexa('#5c5140'), line=.3, dark=.5, side=.5),
    'rock': dict(color=hexa('#877a63'), line=.7, dark=.5, jit=.12, fine=.8, creep=1.8, soft=3, patina=lambda p, n: 1.0, **{'patina color': hexa('#5e5340')}),
    'dark': dict(color=hexa('#5b4f40'), line=.7, dark=.5, jit=.12), 'carve': dict(color=hexa('#3b3023'), line=0, jit=.02),
    'amber': dict(color=hexa('#c8881f'), line=.55, jit=.14), 'leather': dict(color=hexa('#45301f'), line=.2, grain=.14, dir=(1, 0, .1)), 'cord': dict(color=hexa('#7d5c3a'), line=.4)})
