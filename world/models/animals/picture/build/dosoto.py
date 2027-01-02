# The Dosoto, from Nico's picture: a sail as long as a hand that hangs from its hook, closed like a leaf. 0.2 m.
# blender --background --python dosoto.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('dosoto', 1120, 1340, (1340-335)/.2, seed=29)
FUR, DEEP, HAND, DARK = hexa('#786534'), hexa('#52451f'), hexa('#43302c'), hexa('#3d302a')
LEAF, LIGHT, SHADE, VEIN = hexa('#6f8a51'), hexa('#8aa364'), hexa('#54693d'), hexa('#465c33')
SKIN, WING = ('coat', .4, .07), ('wing', .45, .09)
def flat(c): return lambda *a: c
def fur(x, row, side, n): return mix(FUR, DEEP, n.z+(.3 if n.x < 0 else 0))
A.tube([(1176,352,0,2), (1150,337,0,13), (1127,352,0,22), (1125,385,0,24)], flat(DARK), SKIN, n=7, name='claw')
A.loft([(1125,378,22,22), (1130,450,24,26), (1118,560,32,40), (1100,700,55,80), (1082,850,76,122), (1072,1000,90,140), (1072,1100,86,115), (1058,1170,75,95)], fur, SKIN, n=10, wob=.03, name='body')
H = A.loft([(1095,1185,60,80), (1050,1222,92,104), (990,1214,80,92), (940,1198,46,56), (905,1188,18,22)], fur, SKIN, n=10, wob=.025, name='head')
A.cone(A.P(912,1188), A.P(893,1186), 20, flat(HAND), SKIN, n=7, name='nose')
for sd in (1, -1):
    h, nr = A.hit(H, 985, 1232, sd*400, (0, -sd, 0))
    A.cone(h-nr*.0012, h+nr*.003, 33, flat(hexa('#14100e')), SKIN, n=8, name='eye')
    ear = lambda q, d: [(1070-q*math.cos(t), 1262+q*math.sin(t), sd*(d+q*.28*math.cos(t))) for t in [i*math.pi/4 for i in range(8)]]
    V = [A.P(*p) for p in ear(48, 112)]+[A.P(1076,1262, sd*96)]
    A.solid(V, [(i, (i+1) % 8, 8) for i in range(8)]+[tuple(range(8))], flat(hexa('#8a6c3c')), SKIN, name='ear')
    A.tube([(1085,950,sd*115,30), (1040,1040,sd*120,24), (985,1012,sd*45,17)], fur, SKIN, name='arm')
    for d in (-16, 0, 16):
        A.tube([(990,1012+d,sd*40,11), (962,1000+d,sd*12,9), (968,996+d,-sd*8,3)], flat(HAND), SKIN, n=5, name='finger')
    # one half of the leaf: from the middle of the back round to the front edge
    rows = ((545,1170,1140,55,50), (620,1200,1080,95,38), (700,1240,1000,140,12), (800,1268,965,188,6), (900,1275,1000,200,70), (1000,1282,1060,205,160), (1100,1290,1130,196,150), (1200,1255,1165,145,112), (1315,1212,1190,22,14))
    G = []
    for row, back, front, w, edge in rows:
        at = lambda t, y: (back+(front-back)*t, row, sd*y)
        G.append([at(0, 2), at(.22, w*.7), at(.55, w), at(1, max(edge, 4))])
    A.sheet(G, lambda x, row, side, n: mix(mix(LEAF, LIGHT, (row < 950)*.7), SHADE, abs(side)/260-.2), WING, thick=9, name='leaf')
    for i in (1, 2, 3, 4, 5, 6):
        a, b, c = G[i+1][0], G[i][1], G[i-1][2]
        A.tube([(p[0]+11, p[1], p[2]+sd*11, r*1.25) for p, r in ((a, 8), (b, 7), (c, 3))], flat(VEIN), WING, n=4, name='vein')
A.tube([(1176,560,0,6), (1246,700,0,9), (1274,800,0,9), (1288,1000,0,9), (1296,1100,0,9), (1218,1315,0,4)], flat(VEIN), WING, n=5, name='midrib')
A.save()
