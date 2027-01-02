# The Raspel, from Nico's picture sheets/raspel.jpg, with the five legs of the wiki: two pairs and one at the back. Knee high.
# blender --background --python raspel.py -- <out folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from creaturekit import *
A = Animal('raspel', 930, 1113, (1113-652)/.58, seed=3)
BLUE, DARK, LIGHT, TAN, LIP = hexa('#6f828d'), hexa('#52656f'), hexa('#8a9aa2'), hexa('#a98a5e'), hexa('#c7a26c')
ORANGE, CLAW = hexa('#b8563a'), hexa('#57514a')
SKIN, FIN = ('bumps', .3, .45), ('wing', .6, .3)
def flat(c): return lambda *a: c
def body(x, row, side, n):
    c = mix(mix(BLUE, LIGHT, (n.z-.5)*1.5), DARK, -n.z*.8)
    line = curve([(545, 850), (650, 880), (720, 915), (800, 968), (900, 985), (1000, 968), (1100, 985), (1170, 1000)], x)
    return TAN if row > line else c
B = A.loft([(556,862,30,90), (598,852,78,146), (650,850,97,172), (708,855,120,192), (785,862,145,202), (872,862,166,202), (962,870,155,196), (1040,885,131,175), (1102,906,104,138), (1145,932,66,84), (1168,945,18,20)], body, SKIN, n=15, wob=.045, jit=.07, name='body')
def mouth(turn, row):
    'the place on the head at a turn from straight ahead, a little outside the skin'
    t = math.radians(turn); d = Vector((math.cos(t), math.sin(t), 0)); c = A.P(760, row)
    h = A.hit(B, 760-d.x*500, row, d.y*500, -d)[0]
    return (A.cx-(h+d*.008).x*A.ppm, (h+d*.008).y*A.ppm) if h else (760, 0)
for drop, r, c in ((0, 17, LIP), (17, 6, hexa('#4a3524')), (31, 12, LIP*.85)):
    path = []
    for turn, row in ((-82, 882), (-60, 868), (-40, 852), (-24, 841), (-8, 834), (8, 834), (24, 841), (40, 852), (60, 868), (82, 882)):
        x, w = mouth(turn, row+drop); path.append((x, row+drop, r, r, w))
    for i in (0, -1): path[i] = (*path[i][:2], r*.4, r*.4, path[i][4])
    A.loft(path, flat(c), SKIN, n=6, name='lip')
for sd in (1, -1):
    h, nr = A.hit(B, 648, 772, sd*320, (0, -sd, 0)); nr = (nr+Vector((.35, 0, .2))).normalized()
    A.cone(h-nr*.02, h+nr*.02, 40, flat(BLUE*.85), SKIN, n=8, name='lid')
    o = h+nr*.012
    A.cone(o, o+nr*.012, 27, flat(hexa('#c58a2c')), SKIN, n=8, name='eye')
    A.cone(o+nr*.008, o+nr*.014, 11, flat(hexa('#231a10')), SKIN, n=4, name='eye')
    for x, side in ((800, 70), (845, 112), (905, 78), (965, 120), (1035, 70), (1085, 95)):
        h, nr = A.hit(B, x, 300, sd*side, (0, 0, -1))
        if h: A.cone(h-nr*.006, h+nr*.022, 15, flat(LIGHT*.9), SKIN, n=5, name='bump')
crest = [(727,702), (768,680), (831,655), (898,652), (962,660), (1022,682), (1078,712), (1120,760), (1158,812), (1174,865), (1181,912), (1179,950), (1166,990)]
for k, (tx, ty) in enumerate(crest):
    t = A.P(tx, ty); c = A.P(870, 880); inward = (c-t).normalized()
    bm = bmesh.new(); bm.from_mesh(B.data); tree = BVHTree.FromBMesh(bm); bm.free()
    root = tree.ray_cast(t, inward)[0] or tree.find_nearest(t)[0]
    d = (t-root); along = d.cross(Vector((0, 1, 0))).normalized(); w = (30 if k < 2 else 38)/A.ppm
    a, b = root+along*w+inward*.012, root-along*w+inward*.012; l, r = root+Vector((0, 17/A.ppm, 0)), root-Vector((0, 17/A.ppm, 0))
    V = [a, l, b, r]+[v.lerp(t, .5) for v in (a, l, b, r)]+[t]
    low = [(i, (i+1) % 4, 4+(i+1) % 4, 4+i) for i in range(4)]
    A.solid(V, low+[(0, 3, 2, 1), (4, 5, 6, 7)], flat(BLUE*.95), SKIN, name='spine')
    A.solid(V[4:], [(i, (i+1) % 4, 4) for i in range(4)]+[(0, 3, 2, 1)], flat(ORANGE), SKIN, name='spine-tip')
def leg(x, row, side, n): return mix(mix(BLUE, LIGHT, n.z), DARK, (row-990)/90+(-n.z))
def foot(x, row, side, spread=1):
    for d in (-1, 0, 1):
        base = A.P(x+6, row-6, side+d*24); A.cone(base, A.P(x-42+abs(d)*8, 1113, side+d*38*spread), 14, flat(CLAW), SKIN, n=4, name='claw')
def fin(pts, side):
    V = [A.P(x, y, side) for x, y in pts]; n = len(V); mid = sum(V, Vector())/n
    V += [mid+Vector((0, 7/A.ppm, 0)), mid-Vector((0, 7/A.ppm, 0))]
    c = V[0]; V = [c+(v-c)*1.3 for v in V]
    A.solid(V, [(i, (i+1) % n, n) for i in range(n)]+[((i+1) % n, i, n+1) for i in range(n)], flat(ORANGE), FIN, name='fin')
for sd in (1, -1):
    y = lambda v: sd*v
    A.loft([(815,920,45,50,y(135)), (828,962,56,52,y(172)), (808,1010,38,42,y(178)), (780,1048,30,38,y(176)), (765,1082,30,44,y(178)), (760,1100,16,42,y(180))], leg, SKIN, n=8, wob=.07, name='front-leg')
    foot(752, 1092, y(180)); fin([(842,945), (884,998), (846,1030), (805,1062), (812,1005)], y(186))
    A.loft([(1050,915,48,52,y(130)), (1042,958,55,50,y(168)), (1050,1008,38,42,y(174)), (1040,1050,30,38,y(174)), (1025,1082,30,44,y(176)), (1020,1100,16,42,y(178))], leg, SKIN, n=8, wob=.07, name='middle-leg')
    foot(1012, 1092, y(178)); fin([(1072,945), (1116,988), (1105,1025), (1082,1052), (1076,995)], y(182))
A.loft([(1085,950,44,46), (1122,995,40,40), (1132,1040,28,32), (1118,1080,28,40), (1112,1100,15,38)], leg, SKIN, n=8, wob=.07, name='back-leg')
foot(1104, 1092, 0, .9); fin([(1146,985), (1192,1022), (1170,1045), (1146,1068), (1142,1025)], 0)
A.save()
