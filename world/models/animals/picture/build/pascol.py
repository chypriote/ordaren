# The Pascol, from Nico's picture: a round grazer on four thick legs, with a fold of skin on each side. 1.3 m high.
# blender --background --python pascol.py -- <out folder>
import os, sys, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('pascol', 1000, 1150, (1150-565)/1.3, seed=23)
BROWN, DARK, WARM, PINK, NAIL = hexa('#7b5742'), hexa('#644537'), hexa('#8a5f48'), hexa('#a36a60'), hexa('#d7c09c')
SKIN = ('wrinkled', .35, .9)
def flat(c): return lambda *a: c
def hide(x, row, side, n): return mix(mix(mix(BROWN, DARK*.85, (n.z-.25)*1.4), WARM*1.15, -n.z*.7+(n.x > .2)*.25), DARK*.8, (row-1040)/80)
B = A.loft([(835,800,122,118), (900,795,165,160), (940,798,208,188), (1030,800,232,212), (1140,800,236,215), (1250,800,210,196), (1345,808,155,145), (1398,820,60,62)], hide, SKIN, n=12, wob=.018, jit=.03, name='body')
H = A.loft([(862,808,112,108), (805,820,100,86), (760,852,86,72), (722,906,62,50), (700,965,40,34), (702,1012,32,28), (712,1046,25,26), (724,1056,8,10)], hide, SKIN, n=9, wob=.02, jit=.03, name='head')
def ring(x, row, a, b, r, color, tilt=0, arc=(-2.3, 2.3), name='crease'):
    'a ridge or a crease of skin that goes over the back from one side to the other. a, b: half height and width'
    pts = [(x+tilt*math.cos(t), row-a*math.cos(t), b*math.sin(t), r*(.25 if i in (0, 10) else 1)) for i, t in enumerate(np.linspace(*arc, 11))]
    A.tube(pts, flat(color), SKIN, n=4, jit=.02, name=name)
# the folds of the neck: a dark crease and a light ridge beside it
for x, row, a, b, tilt in ((860,808,115,112,18), (893,798,158,154,26), (933,798,203,184,34)):
    ring(x, row, a, b, 12, BROWN*1.15, tilt); ring(x+13, row, a+2, b+2, 6, DARK*.9, tilt)
# the line down the back, before the hind legs, and the crease of the rump
ring(1250, 800, 210, 196, 6, DARK*.95, -40)
A.tube([(1398,760,0,5), (1404,850,0,8), (1385,930,0,4)], flat(DARK*.55), SKIN, n=4, name='rump')
for sd in (1, -1):
    # shoulder and haunch stand out of the round body
    for bulge in ([(975,850,55,40,150), (1000,920,95,62,158), (1012,990,62,48,128)], [(1290,850,60,45,140), (1318,915,100,66,148), (1348,990,62,48,126)]):
        A.loft([(x, row, a, b, sd*y) for x, row, a, b, y in bulge], hide, SKIN, n=8, jit=.03, name='muscle')
    A.tube([(950,860,sd*196,4), (965,960,sd*204,6), (1012,1030,sd*175,4)], flat(DARK*.9), SKIN, n=4, name='armpit')
    A.tube([(1268,850,sd*188,4), (1262,945,sd*200,6), (1300,1020,sd*172,4)], flat(DARK*.9), SKIN, n=4, name='flank')
    # eye: a pale lid, a dark eye and a heavy brow
    h, nr = A.hit(H, 748, 818, sd*300, (0, -sd, 0))
    A.cone(h-nr*.008, h+nr*.028, 30, flat(WARM*1.3), SKIN, n=8, name='eye-lid')
    A.cone(h+nr*.006, h+nr*.042, 17, flat(hexa('#140c08')), SKIN, n=8, name='eye')
    A.cone(h+nr*.032, h+nr*.045, 5, flat(hexa('#e8ded0')), SKIN, n=4, name='eye-light')
    A.tube([(720,800,sd*70,5), (748,788,sd*86,12), (786,800,sd*90,5)], flat(DARK*.85), SKIN, n=5, name='brow')
    # ear: a pointed leaf that stands out to the side, dark inside
    A.sheet([[(782,738,sd*66), (800,772,sd*72)], [(806,718,sd*112), (826,752,sd*120)], [(842,722,sd*150), (846,728,sd*152)]], flat(BROWN*1.1), SKIN, thick=12, name='ear')
    A.sheet([[(789,749,sd*78), (798,764,sd*80)], [(809,732,sd*112), (820,747,sd*116)], [(830,728,sd*134), (833,731,sd*135)]], flat(hexa('#3a2019')), SKIN, thick=18, name='ear-in')
    # the nostril and the mouth
    A.cone(A.P(716,1050,sd*12), A.P(702,1060,sd*13), 9, flat(hexa('#241410')), SKIN, n=6, name='nostril')
    A.tube([(745,935,sd*70,3), (775,945,sd*78,8), (815,925,sd*92,3)], flat(hexa('#3a2019')), SKIN, n=4, name='mouth')
    for x0, legs in ((0, [(1010,930,88,68,105), (1008,1035,52,50,115), (992,1095,40,43,115), (978,1128,42,56,115), (972,1148,30,52,115)]), (1, [(1325,920,95,70,108), (1358,1015,58,50,118), (1343,1088,36,40,118), (1316,1128,42,54,118), (1310,1148,28,50,118)])):
        A.loft([(x, row, a, b, sd*y) for x, row, a, b, y in legs], hide, SKIN, n=8, wob=.04, jit=.03, name='leg')
        foot = legs[-1]
        for d in (-34, 0, 34):
            A.cone(A.P(foot[0]-26+abs(d)*.3, 1128, sd*115+d), A.P(foot[0]-66+abs(d)*.6, 1149, sd*115+d*1.15), 19, flat(NAIL), SKIN, n=5, name='nail')
    # the fold of skin: it hangs from the shoulder and stands off the body, dark behind and pink at the edge
    rows = [((962,668,188), (1040,676,200)), ((972,745,226), (1092,775,262)), ((984,850,240), (1160,890,300)), ((1015,950,240), (1155,958,296)), ((1072,1045,230), (1108,1052,238))]
    def skin(x, row, far):
        'how far the side of the body is from the middle at a point, in pixels'
        h = A.hit(B, x, row, sd*900, (0, -sd, 0))[0]
        return abs(h.y)*A.ppm if h else far
    # the front edge grows out of the body, and only the back edge and the tip stand off it
    G, far = [], 150
    for k, (a, b) in enumerate(rows):
        line = []
        for t in (0, .35, .7, 1):
            x, row = a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t
            far = skin(x, row, far if k else 150)
            line.append((x, row, sd*(far-6+(0, 22, 40, 52)[int(t*3+.1)]*(.35+k*.2))))
        G.append(line)
    A.sheet(G, lambda x, row, side, n: mix(BROWN*1.18, PINK*.75, (row-900)/220), SKIN, thick=16, jit=.03, name='fold')
    for column, color, r in ((3, PINK, (7, 13, 16, 13, 5)), (0, DARK*.75, (4, 7, 8, 7, 3))):
        A.tube([(x, row, side+sd*(6 if column else 4), q) for (x, row, side), q in zip([g[column] for g in G], r)], flat(color), SKIN, n=5, name='fold-edge')
A.tube([(1372,712,0,28), (1420,738,0,24), (1446,802,0,4)], flat(DARK), SKIN, n=6, name='tail')
A.save()
