# The Pascol, from Nico's picture: a round grazer on four thick legs, with a fold of skin on each side. 1.3 m high.
# blender --background --python pascol.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('pascol', 1000, 1150, (1150-565)/1.3, seed=23)
BROWN, DARK, WARM, PINK, NAIL = hexa('#7b5742'), hexa('#644537'), hexa('#8a5f48'), hexa('#a36a60'), hexa('#d7c09c')
SKIN = ('wrinkled', .35, .9)
def flat(c): return lambda *a: c
def hide(x, row, side, n): return mix(mix(BROWN, DARK, (n.z-.2)), WARM, -n.z)
A.loft([(835,800,122,118), (900,795,165,160), (940,798,208,188), (1030,800,232,212), (1140,800,236,215), (1250,800,210,196), (1345,808,155,145), (1398,820,60,62)], hide, SKIN, n=14, wob=.025, jit=.06, name='body')
H = A.loft([(862,808,112,108), (805,820,100,86), (760,852,86,72), (722,906,62,50), (700,965,40,34), (702,1012,32,28), (712,1046,23,24), (724,1056,8,10)], hide, SKIN, n=10, jit=.06, name='head')
for sd in (1, -1):
    h, nr = A.hit(H, 748, 815, sd*300, (0, -sd, 0))
    A.cone(h-nr*.006, h+nr*.03, 24, flat(hexa('#8f6650')), SKIN, n=8, name='eye-lid')
    A.cone(h+nr*.012, h+nr*.04, 14, flat(hexa('#1e130e')), SKIN, n=7, name='eye')
    A.sheet([[(790,748,sd*70), (790,762,sd*70)], [(812,742,sd*98), (815,775,sd*98)], [(835,766,sd*112), (838,770,sd*112)]], flat(DARK), SKIN, thick=12, name='ear')
    for x0, legs, toes in ((0, [(1010,930,88,68,105), (1008,1035,52,50,115), (992,1095,45,48,115), (978,1128,40,54,115), (972,1148,30,52,115)], 930), (1, [(1325,920,95,70,108), (1358,1015,58,50,118), (1343,1088,42,46,118), (1316,1128,40,52,118), (1310,1148,28,50,118)], 1268)):
        A.loft([(x, row, a, b, sd*y) for x, row, a, b, y in legs], hide, SKIN, n=8, wob=.05, name='leg')
        foot = legs[-1]
        for d in (-30, 0, 30):
            A.cone(A.P(foot[0]-28+abs(d)*.3, 1132, sd*115+d), A.P(foot[0]-58+abs(d)*.6, 1149, sd*115+d*1.15), 15, flat(NAIL), SKIN, n=5, name='nail')
    # the fold of skin: it hangs from the shoulder, half open
    rows = [((975,700,196), (1048,706,198)), ((985,770,222), (1085,800,232)), ((998,860,228), (1135,895,250)), ((1030,945,226), (1128,945,248)), ((1078,1030,222), (1098,1036,224))]
    G = [[(a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, sd*(a[2]+(b[2]-a[2])*t+(12 if 0 < t < 1 else 0)+26*t)) for t in (0, .35, .7, 1)] for a, b in rows]
    A.sheet(G, lambda x, row, side, n: mix(BROWN*1.18, PINK*.8, (row-860)/220), SKIN, thick=16, name='fold')
    A.tube([(x, row, side+sd*30, r*1.6) for (_, (x, row, side)), r in zip(rows, (7, 12, 14, 12, 4))], flat(PINK), SKIN, n=5, name='fold-edge')
A.tube([(1372,712,0,28), (1420,738,0,24), (1446,802,0,4)], flat(DARK), SKIN, n=6, name='tail')
A.save()
