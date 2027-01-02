# The Gancine, from Nico's picture: a black sail 1.5 persons wide that hangs from its very long hook. Two arms and the hook.
# blender --background --python gancine.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('gancine', 1225, 1430, (970-185)/2.55, seed=31)
BLACK, BLUE, RIB, EYE = hexa('#1b1c22'), hexa('#25344e'), hexa('#3b4457'), hexa('#c7ae88')
SKIN, WING = ('coat', .5, .6), ('wing', .5, .9)
def flat(c): return lambda *a: c
def ink(x, row, side, n): return mix(BLACK, BLUE, n.y*.5-n.x*.4+n.z*.3)
A.tube([(1048,262,0,2), (1058,200,0,14), (1086,164,0,22), (1138,148,0,24), (1192,170,0,27), (1220,250,0,23), (1228,400,0,20), (1224,550,0,22), (1230,660,0,27), (1224,790,0,40)], ink, SKIN, n=7, name='hook')
A.loft([(1215,760,35,55), (1200,860,50,82), (1212,990,44,68), (1232,1100,28,42), (1240,1200,12,18)], ink, SKIN, n=9, name='body')
H = A.loft([(1030,800,12,14), (1055,791,32,32), (1095,772,52,56), (1148,766,62,66), (1200,785,45,52)], ink, SKIN, n=10, wob=.025, name='head')
for sd in (1, -1):
    h, nr = A.hit(H, 1083, 766, sd*300, (0, -sd, 0))
    A.cone(h-nr*.01, h+nr*.028, 13, flat(EYE), SKIN, n=8, name='eye')
    A.sheet([[(1132,728,sd*48), (1172,728,sd*48)], [(1138,705,sd*68), (1170,706,sd*68)], [(1150,696,sd*66), (1156,697,sd*66)]], flat(BLACK), SKIN, thick=12, name='ear')
    # the sail: from the spine out to its edge
    edge = ((55,790), (190,882), (305,948), (392,1096), (285,1132), (150,1197), (62,1300), (2,1428))
    spine = (790, 860, 930, 1010, 1090, 1180, 1300, 1426)
    G = []
    for (w, row), r0 in zip(edge, spine):
        G.append([(1255-95*(w*t/392)**1.4, r0+(row-r0)*t, sd*w*t) for t in (0, .33, .68, 1)])
    A.sheet(G, lambda x, row, side, n: mix(BLACK, BLUE, (abs(side)/200) % 1), WING, thick=7, jit=.1, name='sail')
    for w, row in ((285,1132), (150,1197), (392,1096), (220,1160)):
        x = 1255-95*(w/392)**1.4
        for q in (-1, 1):
            A.tube([(1250+q*8,850,sd*30,6), ((1250+x)/2+q*10,(850+row)/2,sd*w*.55,4), (x+q*6,row,sd*w,1.5)], flat(RIB), WING, n=4, name='rib')
    A.tube([(1200,828,sd*58,32), (1190,905,sd*190,20), (1165,966,sd*316,14), (1150,1000,sd*360,12)], ink, SKIN, n=7, name='arm')
    for a, b in ((-6, 42), (14, 34), (30, 18)):
        A.tube([(1150,1000,sd*360,8), (1140,1012+a,sd*(360+b*.5),6), (1132,1030+a,sd*(352+b*.6),1.5)], flat(RIB), SKIN, n=4, name='finger')
A.save()
