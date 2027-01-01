# The second and the third great sword of the school of wood: python3 wood.py <out folder> <2 or 3>
from schoolkit import *
i = int(sys.argv[2]); low = {2: 366, 3: 422}[i]; S = School(low); W = []
def signs(M):
    L = [(M[0]['p'], 4.4)]
    for m in M[1:]:
        if m['w'] > 2: L.append((m['p'], 3.4))
    return L
S.steel('wood', i-1, mark=signs)
def root(P, width, taper, k=0, seed=0, m=None, mat='root'): return S.tube('Roots', mat, curve(P, m or 2*len(P)-1), lambda t: 0 if t == 1 else max(1.6, width/2*(1-taper*t)), k=k, seed=seed)
body = lambda r: S.knot('Roots', 'root', [(-y*r/43, -x*r/43, x*r/43, z*r/43) for y, x, z in ((58, 22, 18), (44, 36, 26), (14, 46, 34), (-18, 46, 34), (-44, 36, 28), (-60, 22, 20))], 2)
if i == 2:   # roots in a braid round the stone
    W = [body(43)]
    for s in (1, -1):
        for z in (1, -1):
            W.append(root([(s*6, -84, z*22), (s*46, -36, z*34), (s*52, 26, z*31), (s*24, 64, z*32), (-s*11, 110, z*(27 if s > 0 else 17)), (s*9, 152, z*(17 if s > 0 else 21)), (0, 205, z*9)], 33, .78, z*.25, 1, 15))
            W.append(root([(-s*14, -72, z*18), (s*30, -54, z*37), (s*68, -6, z*15), (s*60, 52, z*28), (s*94, 86, z*12), (s*88, 142, z*5)], 28, .8, z*.45, 2, 12))
            W.append(root([(s*40, -12, z*20), (s*88, -22, z*26), (s*114, 12, z*18), (s*98, 42, z*9), (s*78, 30, z*12)], 23, .6, z*.35, 3, 10))
    W += S.heart('green', 'root'); S.union('Roots', 'root', W); S.grip(-62, -312, 20)
    W = [S.knot('Knot', 'root', [(296, -20, 20, 18, .7, 0), (306, -25, 25, 23), (326, -28, 28, 26), (344, -22, 22, 20), (354, -10, 10, 9)], 6)]
    for j in range(5):
        a = math.pi*j/5+.2; t = .5*(-1)**j; W.append(S.tube('Knot', 'root', [(36*math.cos(b)*math.cos(a)-24*math.sin(b)*math.sin(t)*math.sin(a), -326+28*math.sin(b)*math.cos(t), 36*math.cos(b)*math.sin(a)+24*math.sin(b)*math.sin(t)*math.cos(a)) for b in np.arange(10)*math.pi/5], 7.5, loop=True, seed=j))
    S.union('Knot', 'root', W)
else:        # a crown of leaves
    def leaf(x, y, ang, length, wide, z, k, veins=False, turn=0):
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang)); sg = 1 if z >= 0 else -1; c, q = math.cos(turn), math.sin(turn)
        def p(t, u, d): X = x+ca*t*length-sa*u, y+sa*t*length+ca*u, z+d; X = (X[0], X[1], X[2]+k*max(0, abs(X[0])-20)); return (X[0]*c-X[2]*q, X[1], X[0]*q+X[2]*c)
        R = [[p(0, 0, 0)]]
        for t, w in ((.14, .55), (.32, .98), (.52, .93), (.74, .55), (.9, .2)): w *= wide; e = sg*.2*w; R.append([p(t, -w, e), p(t, -w*.45, e*.3+6), p(t, 0, 7*(1-.4*t)), p(t, w*.45, e*.3+6), p(t, w, e), p(t, w*.45, e*.3-6), p(t, 0, -7*(1-.4*t)), p(t, -w*.45, e*.3-6)])
        o = S.body('Leaves', 'leaf', R+[[p(1, 0, 0)]])
        for d in (1, -1):
            S.tube('Rib', 'rib', [p(t, 0, d*h) for t, h in ((.05, 7), (.32, 7.5), (.52, 7), (.74, 6), (.94, 1))], lambda t: 0 if t == 1 else 3.6*(1-.6*t), n=5)
            for t in (.3, .5, .68) if veins else ():
                for u in (1, -1): w = wide*np.interp(t+.14, (.32, .52, .74, .9), (.98, .93, .55, .2))*.72; S.tube('Rib', 'rib', [p(t, u*1, d*6.5), p(t+.07, u*w*.5, sg*.06*w+d*5.6), p(t+.14, u*w, sg*.16*w+d*3.2)], lambda t: 0 if t == 1 else 2*(1-.5*t), n=4)
        return o
    for z in (1, -1):
        for s, a, l, w in ((1, 38, 138, 37), (-1, 44, 122, 33), (1, -52, 108, 30), (-1, -48, 124, 34)): leaf(s*16, 6, a if s > 0 else 180-a, l, w, z*20, z*.55)
        for s, a in ((1, -12), (-1, 192)): leaf(s*14, 4, a, 192, 50, z*24, z*.28, True)
    W = [body(44)]+S.heart('green', 'root'); S.union('Roots', 'root', W); S.grip(-50, -322, 20)
    S.knot('Bud', 'root', [(304, -21, 21, 18, .7, 0), (312, -28, 28, 26), (330, -29, 29, 27), (350, -20, 20, 18), (366, -10, 10, 9)], 4)
    for j in range(6): leaf(0, -322, -69, 106, 25, 2, 0, turn=j*math.pi/3)
S.paint(sys.argv[1], f'wood-{i}', {
    'steel': dict(color=hexa('#8b9196'), line=.9, jit=.1, side=.34, tint=(1.05, 1.07, 1.1)), 'vein': dict(color=hexa('#7f8a82'), line=.6, side=.6),
    'root': dict(color=hexa('#7b6440'), line=.65, grain=.2, dark=.45, jit=.06, fine=.3, creep=2.2, soft=3, patina=lambda p, n: 1.1, **{'patina color': hexa('#4a7357')}),
    'leaf': dict(color=hexa('#66713f'), line=.7, grain=.16, dir=(1, 0, .2), dark=.4, jit=.1, fine=.4, creep=1.6, soft=3, patina=lambda p, n: .9, **{'patina color': hexa('#7b6a3c')}), 'rib': dict(color=hexa('#8c8550'), line=.5),
    'green': dict(color=hexa('#1f9d52'), line=.55, jit=.14), 'leather': dict(color=hexa('#2e3424'), line=.2, grain=.14, dir=(1, 0, .1)), 'cord': dict(color=hexa('#59653a'), line=.4)})
