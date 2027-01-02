# The Narimei, from Nico's picture: a barrel of a shell with a round skin on the back, eight legs, the pointed end is the head. 2.6 m long.
# blender --background --python narimei.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('narimei', 880, 1055, (1175-585)/2.6, seed=17)
SHEL, LIGHT, LEG, CLAW, DRUM = hexa('#463b36'), hexa('#574a43'), hexa('#55392b'), hexa('#332019'), hexa('#cb9c63')
SHELL, SKIN = ('shell', .3, 1.2), ('wing', .25, 1.4)
def flat(c): return lambda *a: c
def body(x, row, side, n): return SHEL*.6 if 703 < x < 716 else mix(SHEL, LIGHT, n.z+(.3 if x < 705 else 0))
A.loft([(586,885,4,4), (642,872,42,55), (704,854,80,102), (712,853,82,106), (785,846,96,150), (875,842,102,165), (985,842,103,164), (1065,840,96,142), (1125,848,72,98), (1172,860,8,10)], body, SHELL, n=12, wob=.02, name='body')
N, CX = 19, 925
def ring(k, row): return [A.P(CX+math.cos(2*math.pi*i/N)*160*k, row, math.sin(2*math.pi*i/N)*134*k) for i in range(N)]
def band(rows, color, mat, name, cap=False):
    V = [v for k, row in rows for v in ring(k, row)]; F = [(j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i) for j in range(len(rows)-1) for i in range(N)]
    if cap: V.append(A.P(CX, 694)); F += [((len(rows)-1)*N+i, (len(rows)-1)*N+(i+1) % N, len(V)-1) for i in range(N)]
    A.solid(V, F, flat(color), mat, name=name, closed=False)
band([(1.1,790), (1.08,752), (1.0,738), (.9,742), (.86,762)], LIGHT*.9, SHELL, 'rim')
band([(.86,744), (.62,718), (.34,702)], DRUM, SKIN, 'drum', cap=True)
for sd in (1, -1):
    for root, knee, foot in ((775,742,692), (862,852,828), (965,968,975), (1045,1078,1118)):
        A.tube([(root,880,sd*105,30), (knee,925,sd*188,31)], flat(LEG), SHELL, name='leg-top')
        A.tube([(knee,925,sd*188,28), ((knee+foot*2)/3,1000,sd*218,19)], flat(LEG*1.1), SHELL, name='leg-low')
        A.tube([((knee+foot*2)/3,1000,sd*218,16), (foot,1028,sd*230,9), (foot+12,1055,sd*226,1.5)], flat(CLAW), SHELL, n=5, name='claw')
A.save()
