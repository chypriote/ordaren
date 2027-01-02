# The Togerai, from Nico's picture, with the twelve legs of the wiki: a ringed body under broken crystals. 5.8 m long.
# blender --background --python togerai.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('togerai', 785, 1030, (1143-428)/5.8, seed=13)
TAN, TAN2, HEAD, LEG = hexa('#c9a477'), hexa('#b48f64'), hexa('#7a644f'), hexa('#57382a')
CRY = [hexa('#b4bec5'), hexa('#c9d6dc'), hexa('#9fadb8')]; AMBER = hexa('#c59a68')
SHELL, STONE = ('shell', .25, 1.4), ('crystal', .3, 1.2)
A.lower(900, 86)
def flat(c): return lambda *a: c
def half(x): return curve([(550,55), (650,70), (750,73), (850,68), (950,54), (1050,34), (1143,8)], x)
mid = lambda x: curve([(550,862), (850,872), (1000,888), (1143,912)], x)
for k, x in enumerate(range(552, 1130, 52)):
    A.loft([(x, mid(x), half(x)*.8, half(x)*1.02), (x+40, mid(x+40), half(x+40)*1.02, half(x+40)*1.28), (x+58, mid(x+58), half(x+58)*.9, half(x+58)*1.12)], lambda px, row, side, n, k=k: mix(TAN if k % 2 else TAN*1.06, TAN2, -n.z), SHELL, n=12, wob=.02, name='ring')
A.loft([(468,914,8,12), (500,898,30,34), (535,878,47,56), (575,862,52,66)], flat(HEAD), SHELL, n=9, wob=.06, name='head')
for sd in (1, -1):
    A.tube([(488,914,sd*18,9), (456,933,sd*34,7), (434,928,sd*30,5), (428,908,sd*16,1.5)], flat(LEG), SHELL, n=4, name='mouth')
    for i in range(6):
        x = 592+i*74; foot = x+(i-2.5)*26; knee = (x+foot)/2
        A.tube([(x,905,sd*55,13), (knee,852,sd*146,11)], flat(LEG*1.1), SHELL, n=5, name='leg-top')
        A.tube([(knee,852,sd*146,11), (foot,985,sd*188,7)], flat(LEG), SHELL, n=5, name='leg-low')
        A.tube([(foot,985,sd*188,7), (foot-4,1022,sd*204,4), (foot+16,1027,sd*208,1)], flat(LEG*.8), SHELL, n=4, name='claw')
def crystal(base, tip, r, color):
    a, b = A.P(*base), A.P(*tip); d = (b-a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); t = A.rng.uniform(0, 1)
    V = [c+(u*math.cos(t+math.pi*i/3)+w*math.sin(t+math.pi*i/3))*q*r/A.ppm for c, q in ((a, .8), (a.lerp(b, .74), 1)) for i in range(6)]+[b]
    F = [tuple(range(6))]+[f for i in range(6) for j in [(i+1) % 6] for f in [(i, j, 6+j, 6+i), (6+i, 6+j, 12)]]
    A.solid(V, F, flat(color), STONE, jit=.07, name='crystal')
top = lambda x: curve([(575,778), (620,735), (700,672), (760,700), (825,658), (880,700), (915,690), (980,712), (1030,755), (1075,815)], x)
for k, x in enumerate(range(566, 1030, 38)):
    back = mid(x)-half(x)+14; tall = top(x+45)
    crystal((x, back, 0), (x+58, tall+A.rng.uniform(-8, 22), A.rng.uniform(-14, 14)), 24 if k > 1 else 17, AMBER if k % 5 == 1 else CRY[k % 3])
    for sd in (1, -1):
        s = half(x)*.72; crystal((x+16, back+22, sd*s), (x+52+A.rng.uniform(-8, 20), back+22-(back+22-tall)*A.rng.uniform(.4, .62), sd*(s+38)), 17, AMBER if (k+sd) % 6 == 0 else CRY[(k+1) % 3])
        crystal((x+30, back+4, sd*s*.35), (x+60, back-(back-tall)*A.rng.uniform(.45, .75), sd*s*.6), 14, CRY[(k+2) % 3])
A.save()
