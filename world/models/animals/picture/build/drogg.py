# The Drogg, from Nico's picture: a pale shell of rings, a head without eyes, six legs. 1.6 m long.
# blender --background --python drogg.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('drogg', 815, 1015, (1140-490)/1.6, seed=19)
BONE, SHADE, JOINT, CLAW = hexa('#d4cab8'), hexa('#bcae95'), hexa('#8f816d'), hexa('#877966')
SHELL = ('shell', .18, .9)
A.lower(880, 78)
def flat(c): return lambda *a: c
def pale(x, row, side, n): return mix(BONE, SHADE, (row-870)/70)
top = lambda x: curve([(630,752), (700,712), (780,696), (860,697), (940,716), (1000,745), (1060,790), (1140,868)], x)
low = lambda x: curve([(630,905), (720,920), (900,928), (1040,932), (1090,925), (1140,895)], x)
wide = lambda x: curve([(630,112), (800,132), (950,122), (1050,90), (1140,28)], x)
def st(x, k=1, w=None): return (x, (top(x)+low(x))/2, (low(x)-top(x))/2*k, wide(x)*(w or k))
A.loft([st(620,.8), st(700,.86), st(850,.86), st(1000,.86), st(1128,.6)], flat(JOINT), SHELL, n=10, name='inside')
for x0, x1 in ((632,685), (676,735), (726,790), (781,848), (839,905), (896,958), (949,1005), (996,1048), (1039,1090), (1081,1118), (1108,1145)):
    A.loft([st(x0,.9), st(x1-6,1.04), st(x1,.98)], pale, SHELL, n=12, wob=.012, name='ring')
    A.loft([st(x0-2,.93), st(x0+9,.975)], flat(JOINT*1.15), SHELL, n=12, wob=.005, name='gap')
A.loft([(508,878,16,28), (530,856,44,64), (568,838,68,86), (614,832,76,90)], pale, SHELL, n=11, wob=.02, name='head')
for sd in (1, -1):
    A.tube([(548,900,sd*34,13), (515,935,sd*40,10), (494,932,sd*30,6), (490,916,sd*10,1.5)], flat(CLAW), SHELL, n=5, name='jaw')
    for root, knee, foot in ((708,668,648), (812,812,805), (925,958,975)):
        A.tube([(root,890,sd*80,27), (knee,925,sd*138,25)], flat(BONE*.93), SHELL, name='leg-top')
        A.tube([(knee,928,sd*140,23), (foot,980,sd*162,17)], flat(BONE), SHELL, name='leg-low')
        for d in (-1, 0, 1):
            A.tube([(foot,980,sd*162,12), (foot-16+d*20,1000,sd*178+d*8,8), (foot-26+d*26,1014,sd*188+d*10,1.5)], flat(CLAW), SHELL, n=4, name='claw')
A.save()
