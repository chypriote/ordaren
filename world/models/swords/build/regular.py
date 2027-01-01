# The swords without magic: python3 regular.py <out folder> <long-sword, court-sword, school-wooden-sword or child-wooden-sword>
# Measures are millimeters: x from the middle, y up from the top of the grip, z to the front.
from schoolkit import *
name = sys.argv[2]; wooden = 'wooden' in name; low = {'long-sword': 306, 'court-sword': 186, 'school-wooden-sword': 292, 'child-wooden-sword': 182}[name]; S = School(low)
def blade(mat, half, thick, rim, rim_d, groove=0, tip=None):
    'half: (y, half width) from the guard to the tip. groove: y where the groove along the middle ends'
    w = lambda y: float(np.interp(y, [p[0] for p in half], [p[1] for p in half])); top = half[-1][0]; d = lambda y: thick*(1-.4*y/top)*min(1, .35+.65*(top-y)/90); Y = [p[0] for p in half[:-1]][::-1]; end = top-(tip or 34)
    R = [(0, -end, d(end))]+([(0, -y, d(y)*k) for y, k in ((groove+50, 1), (groove-10, .42), (groove/2, .36), (0, .36))] if groove else [(0, -y, d(y)) for y in np.linspace(end*.75, 0, 4)])
    B = [(w(y)*(rim if y < end-60 or not groove else rim+.1), -y, d(y)*rim_d) for y in Y if y < end-3]; return S.blade(mat, [(0, -top)]+[(x, -y) for y, x in half[:-1][::-1]], B, R, cx=0)
def grip(length, r, mat, cord, pitch, wide, thick):
    k = lambda t: r*(1-.15*t+.08*math.sin(math.pi*t)); S.turned('Grip', mat, 0, [(8+(length-8)*t, k(t), k(t)*.78) for t in np.linspace(0, 1, 7)]); S.straps('Cord', cord, 0, 22, length-6, r*.98, r*.98*.78, pitch, wide, thick=thick, up=-1)
def disc(y, r, d):
    'a round pommel with its face to the front, and a boss on each face'
    c = lambda q, z, n=10: [(q*math.cos(a), y+q*math.sin(a), z) for a in (np.arange(n)+.5)*2*math.pi/n]; S.body('Pommel', 'iron', [c(r*.72, -d), c(r, -d*.45), c(r, d*.45), c(r*.72, d)])
    for z in (1, -1): S.body('Boss', 'boss', [c(r*.44, z*(d-2), 8), c(r*.4, z*(d+3), 8), c(r*.2, z*(d+6), 8)])
def cross(half, a, b, d): return S.slab('Guard', 'dark' if wooden else 'iron', [(-half, a), (half, a), (half, b), (-half, b)], d, 4)
if name == 'long-sword':      # a wide blade, and a guard whose arms turn down to the hand
    blade('steel', [(-4, 36), (200, 31), (400, 27), (620, 21.5), (805, 16.5), (885, 9), (944, 0)], 8.5, .4, 1, 430); S.slab('Guard', 'iron', [(-26, 17), (26, 17), (64, 12), (98, -8), (126, -42), (104, -52), (80, -26), (54, -15), (24, -17), (-24, -17), (-54, -15), (-80, -26), (-104, -52), (-126, -42), (-98, -8), (-64, 12)], 18, 5)
    S.slab('Boss', 'boss', [(-20, 0), (0, -13), (20, 0), (0, 13)], 22, 6)
    grip(242, 21, 'leather', 'cord', 15, 4.5, 2.6); S.turned('Collar', 'iron', 0, [(232, 15, 13), (236, 21, 18), (246, 21, 18), (250, 15, 13)]); disc(-272, 34, 15)
elif name == 'court-sword':   # a straight cross for one hand
    blade('steel', [(-4, 31), (200, 28), (420, 25.5), (660, 21.5), (725, 14), (784, 0)], 8, .42, 1, 520); cross(94, -13, 13, 17)
    for s in (1, -1): S.slab('Guard', 'iron', [(s*84, -17), (s*100, -17), (s*100, 17), (s*84, 17)], 21, 5)
    grip(118, 20, 'leather', 'cord', 13.5, 4.5, 2.6); disc(-151, 35, 15)
else:                         # wood and rope
    L, w, h, g = (904, 31, 262, 108) if 'school' in name else (524, 25, 152, 73); blade('wood', [(-4, w), (L*.3, w*.97), (L*.6, w*.93), (L-60, w*.87), (L-26, w*.66), (L, 0)], 15, .55, .84, tip=18); cross(g, -16, 14, 20)
    grip(h, 18.5, 'rope', 'twine', 15, 9, 3.4); S.turned('Pommel', 'dark', 0, [(h-4, 18, 15), (h+1, 24, 20), (h+22, 26, 22), (h+30, 20, 17)])
S.paint(sys.argv[1], name, {
    'steel': dict(color=hexa('#8d9297'), line=.95, jit=.09, side=.34, dark=.35, tint=(1.05, 1.06, 1.08)), 'iron': dict(color=hexa('#5f6366'), line=.8, dark=.45, jit=.08, fine=.6, creep=1.6, soft=3, patina=lambda p, n: 1.15, **{'patina color': hexa('#6a4a35')}),
    'boss': dict(color=hexa('#85898c'), line=.8, jit=.08), 'leather': dict(color=hexa('#5a3a26'), line=.2, grain=.14, dir=(1, 0, .1)), 'cord': dict(color=hexa('#33241a'), line=.3),
    'wood': dict(color=hexa('#a8824f'), line=.7, grain=.26, dir=(0, 0, 1), jit=.06), 'dark': dict(color=hexa('#7a5a38'), line=.65, grain=.24, dir=(1, 0, 0), dark=.4, jit=.06), 'rope': dict(color=hexa('#a08c62'), line=.2, grain=.12, dir=(1, 0, .2)), 'twine': dict(color=hexa('#c3ac7c'), line=.5, grain=.22, dir=(1, 0, .4))}, den=1500)
