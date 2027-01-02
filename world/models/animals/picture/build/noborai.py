# The Noborai, from Nico's picture: a long flat shell of plates, eight legs, two hooks and a paddle tail. 5.1 m with the hooks.
# blender --background --python noborai.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('noborai', 900, 1012, (1280-525)/5.1, seed=11)
GREEN, DARKG, RIM, LEG, UNDER = hexa('#808253'), hexa('#676b42'), hexa('#746757'), hexa('#6d604c'), hexa('#484034')
SHELL = ('shell', .35, 1.6)
A.lower(890, 94)
def flat(c): return lambda *a: c
def plate(x, row, side, n): return RIM if row > 846 else mix(GREEN, DARKG, abs(side)/110)
A.loft([(690,868,22,50), (760,865,30,80), (900,868,32,92), (1050,868,24,70), (1140,865,12,34)], flat(UNDER), SHELL, n=10, name='under')
for x, top, w in ((835,738,112), (885,732,116), (938,734,115), (990,743,108), (1040,752,98), (1087,768,84), (1125,786,68), (1155,806,52)):
    A.loft([(x-85, 872, 872-top-34, w*.82), (x-8, 872, 872-top, w), (x, 872, 872-top-10, w*.96)], plate, SHELL, n=12, wob=.015, floor=870, name='plate')
A.loft([(668,868,14,45), (690,862,55,88), (728,860,98,108), (775,862,122,110), (805,862,112,96)], lambda x, row, side, n: RIM if row > 842 or x > 790 else mix(GREEN, DARKG, abs(side)/120), SHELL, n=12, wob=.015, floor=872, name='head')
A.loft([(1135,858,14,32), (1180,868,13,78), (1232,880,9,90), (1285,890,3,42)], lambda x, row, side, n: RIM if abs(side) > 66 or x > 1262 else mix(GREEN, DARKG, abs(side)/110), SHELL, n=12, wob=.01, name='tail')
for sd in (1, -1):
    A.tube([(712,872,sd*58,22), (660,892,sd*82,24), (608,906,sd*96,20), (562,912,sd*78,13), (527,903,sd*22,2)], flat(RIM), SHELL, n=7, name='hook')
    for i, (root, foot) in enumerate(((790,735), (872,852), (958,985), (1035,1100))):
        mid = (root+foot)/2
        A.tube([(root,872,sd*50,22), (mid,884,sd*118,24)], flat(LEG), SHELL, name='leg-top')
        A.tube([(mid,884,sd*116,20), ((mid+foot*2)/3,955,sd*150,15)], flat(LEG*1.08), SHELL, name='leg-low')
        A.tube([((mid+foot*2)/3,955,sd*150,13), (foot+6,988,sd*164,8), (foot,1012,sd*170,1.5)], flat(LEG*.85), SHELL, n=5, name='claw')
A.save()
