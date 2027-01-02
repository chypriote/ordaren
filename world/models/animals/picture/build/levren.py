# The Levren, from Nico's picture sheets/levren.jpg: two long legs in front, one thick leg behind. 2.3 m high.
# blender --background --python levren.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('levren', 1060, 1412, (1412-251)/2.3, seed=7)
DARK, MID, LOW, PALE = hexa('#5b7280'), hexa('#6f8794'), hexa('#869aa3'), hexa('#b9b3ac')
COAT = ('coat', .8, 1.1)
def body(x, row, side, n):
    c = mix(MID, DARK, (n.z-.1)/.7)
    if x > 1180: c = mix(c, DARK, .4)
    belly = curve([(830, 760), (900, 820), (990, 850), (1100, 850), (1200, 880), (1360, 960)], x)
    return mix(c, PALE, max((row-belly)/60, (x < 900)*(row-720)/70)*(1 if x < 1200 else 0))
def neck(x, row, side, n): return mix(mix(MID, DARK, (-n.x+n.z)/1.2), PALE, (n.x-.15)*2)
def head(x, row, side, n): return mix(mix(MID, DARK, (n.z-.3)*1.2), PALE, (row-curve([(667, 370), (780, 355), (900, 345)], x))/25)
def leg(x, row, side, n): return mix(mix(DARK if row < 1000 else MID, LOW, (row-1150)/150), LOW, (n.x-.4)*1.5)
A.loft([(835,810,25,30), (862,800,85,82), (920,790,130,122), (990,800,150,115), (1080,822,118,92), (1180,822,98,82), (1250,838,112,105), (1315,840,88,76), (1355,850,40,32)], body, COAT, n=12, turn=.26, name='body')
A.loft([(915,745,105,90), (888,655,78,66), (872,560,58,50), (866,470,50,43), (862,390,46,41), (852,325,44,40)], neck, COAT, n=9, wob=.04, name='neck')
H = A.loft([(668,372,8,10), (690,362,21,21), (735,343,33,31), (772,322,54,52), (808,310,60,60), (848,305,53,56), (884,312,34,40), (902,318,10,12)], head, COAT, n=10, wob=.025, name='head')
for sd in (1, -1):
    y = lambda v: sd*v
    A.loft([(948,755,62,38,y(70)), (950,860,55,36,y(94)), (957,985,32,27,y(90)), (971,1105,21,20,y(82)), (976,1142,27,24,y(81)), (971,1182,19,17,y(80)), (964,1300,15,15,y(80)), (958,1355,17,17,y(80)), (945,1392,14,19,y(80))], leg, COAT, n=7, name='front-leg')
    for d in (-13, 0, 13):
        A.loft([(944,1390,13,8,y(80)+d), (922,1399,11,8,y(80)+d*1.25), (906,1411,2,2,y(80)+d*1.35)], lambda x, row, side, n: LOW*.9, COAT, n=5, name='toe')
    h, nr = A.hit(H, 764, 309, sd*200, (0, -sd, 0))
    for r, c, out in ((15, hexa('#4a5c68'), -.004), (10, hexa('#c0721f'), .012), (3.5, hexa('#1d1712'), .022)):
        o = h+nr*out; A.cone(o, o+nr*.012, r, lambda *a, c=c: c, COAT, n=8, name='eye')
    h, nr = A.hit(H, 851, 286, sd*200, (0, -sd, 0))
    A.cone(h-nr*.006, h+nr*.008, 9, lambda *a: hexa('#26221c'), COAT, n=7, name='ear')
A.loft([(1270,850,85,80), (1255,955,66,62), (1268,1040,50,50), (1315,1098,37,38), (1357,1136,29,30), (1349,1182,20,22), (1346,1300,17,19), (1341,1352,19,21), (1322,1392,14,23)], leg, COAT, n=8, name='hind-leg')
for d in (-15, 0, 15):
    A.loft([(1322,1390,13,9,d), (1298,1399,11,9,d*1.25), (1280,1411,2,2,d*1.35)], lambda x, row, side, n: LOW*.9, COAT, n=5, name='toe')
A.loft([(1290,762,24,28), (1330,778,19,20), (1362,800,15,14), (1388,832,5,5)], lambda x, row, side, n: mix(DARK, MID, -n.z), COAT, n=7, name='tail')
A.save()
