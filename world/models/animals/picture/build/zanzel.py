# The Zanzel, from Nico's picture: a mud fly as long as a fingernail, with four narrow wings and six legs.
# blender --background --python zanzel.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('zanzel', 890, 1128, (1105-672)/.015, seed=37)
RED, BLUE, DARK, AMBER, EYE = hexa('#8c3d30'), hexa('#61757e'), hexa('#3c2a24'), hexa('#b98344'), hexa('#3a2b22')
SKIN, WING = ('shell', .25, .007), ('wing', .3, .007)
def flat(c): return lambda *a: c
band = lambda x, row, side, n: RED if int((x-905)/30) % 2 == 0 else BLUE
H = A.loft([(672,988,12,14), (692,942,55,56), (726,916,62,70), (758,928,40,46)], lambda x, row, side, n: BLUE if 20 < abs(side) < 45 else RED, SKIN, n=10, name='head')
A.loft([(752,950,30,36), (790,930,80,70), (842,926,90,80), (890,946,64,58), (912,966,24,26)], lambda x, row, side, n: BLUE if (x+abs(side)) % 90 < 30 else RED, SKIN, n=10, name='chest')
TAIL = ((908,966,30,34), (928,961,50,56), (950,956,68,78), (975,961,73,83), (1000,966,76,86), (1028,983,68,79), (1055,1000,60,70), (1080,1026,42,48), (1103,1052,20,24))
for i, (a, b) in enumerate(zip(TAIL, TAIL[1:])):
    A.loft([a, b], flat(BLUE if i % 2 else RED), SKIN, n=12, wob=0, name='tail')
for sd in (1, -1):
    A.loft([(690,936,14,8,sd*78), (706,936,40,30,sd*64), (724,936,48,40,sd*52), (744,936,38,24,sd*40)], flat(EYE), SKIN, n=9, wob=.01, name='eye')
    A.tube([(690,905,sd*22,7), (660,892,sd*48,6), (628,872,sd*72,9)], flat(DARK), SKIN, n=5, name='feeler')
    for root, knee, foot in ((775,748,690), (836,838,815), (892,945,1058)):
        A.tube([(root,990,sd*40,16), (knee,986,sd*150,12)], flat(RED*.85), SKIN, n=5, name='leg-top')
        A.tube([(knee,986,sd*150,11), ((knee+foot*2)/3,1070,sd*185,8)], flat(DARK), SKIN, n=5, name='leg-low')
        A.tube([((knee+foot*2)/3,1070,sd*185,7), (foot,1118,sd*218,5), (foot-26,1127,sd*232,1.5)], flat(DARK), SKIN, n=4, name='foot')
    for root, tip, w in (((830,880), (1108,748,300), 44), ((856,905), (1095,852,262), 36)):
        a = (root[0], root[1], sd*38); b = (tip[0], tip[1], sd*tip[2]); G = []
        for t, q in ((0, .12), (.28, .55), (.62, 1), (.88, .9), (1, .18)):
            c = [a[i]+(b[i]-a[i])*t for i in range(3)]
            G.append([(c[0]-w*q*.75, c[1]-w*q*.65, c[2]), (c[0], c[1], c[2]), (c[0]+w*q*.75, c[1]+w*q*.65, c[2])])
        A.sheet(G, lambda x, row, side, n: BLUE if 130 < abs(side) < 190 else AMBER, WING, thick=3, jit=.1, name='wing')
        for j, r in ((0, 5), (1, 3)):
            A.tube([(*g[j], r if k < 4 else 1) for k, g in enumerate(G)], flat(DARK), WING, n=4, name='wing-rib')
A.save()
