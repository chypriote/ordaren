# Tools for the painted beasts, on top of the kit of the animals. Points are meters: +x forward, +y left, z up.
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../animals/picture/build'))
from creaturekit import *

class Beast(Animal):
    def __init__(s, name, seed=1):
        super().__init__(name, 0, 0, 1, seed)
    def mesh(s, V, F, color, mat, jit=.05, name='part', closed=True):
        'color: a function of the middle of a facet (a vector in meters) and its normal, to a linear color'
        return s.solid(V, F, lambda x, row, side, n: color(Vector((-x, side, -row)), n), mat, jit, name, closed)
    def ring(s, c, ax, u, ru, rw, n, turn=0, wob=.04, ridge=(0, 0, 0)):
        '''n points around c: ru along u, rw across. ax: the way of the line. ridge: (count, depth, phase) of folds'''
        u = (u-ax*u.dot(ax)).normalized(); w = ax.cross(u); out = []
        for i in range(n):
            a = 2*math.pi*(i+turn)/n; q = 1+s.rng.uniform(-wob, wob)+ridge[1]*math.sin(ridge[0]*a+ridge[2])
            out.append(c+u*(math.cos(a)*ru*q)+w*(math.sin(a)*rw*q))
        return out
    def skin(s, rings, color, mat, floor=None, caps=(True, True), jit=.05, name='skin', closed=True):
        'one surface through rings of the same length'
        n = len(rings[0]); V = [p for r in rings for p in r]; F = []
        for k in range(len(rings)-1):
            a, b = k*n, (k+1)*n
            for i in range(n):
                j = (i+1) % n
                F += [(a+i, b+i, a+j), (b+i, b+j, a+j)] if k % 2 == 0 else [(a+i, b+i, b+j), (a+i, b+j, a+j)]
        if caps[0]: F.append(tuple(range(n)))
        if caps[1]: F.append(tuple(range(len(V)-n, len(V))))
        if floor is not None:
            for v in V: v.z = max(v.z, floor)
        return s.mesh(V, F, color, mat, jit, name, closed)
    def rock(s, a, b, r, color, mat, n=8, prof=(.62, .98, 1.08, .95, .6), wob=.14, floor=None, name='rock'):
        'a chunk of stone from a to b: one segment of a leg'
        d = (b-a).normalized(); u = d.orthogonal().normalized(); m = len(prof)-1
        rings = [s.ring(a+(b-a)*(k/m), d, u, r*q, r*q, n, turn=.5*(k % 2), wob=wob) for k, q in enumerate(prof)]
        return s.skin(rings, color, mat, floor=floor, name=name)

    def line(s, pts, radii, color, mat, n=6, jit=.05, wob=.05, floor=None, name='line'):
        'a tube through points in meters, with one radius at each point'
        R = []; u = None
        for k, (p, r) in enumerate(zip(pts, radii)):
            t = (pts[min(k+1, len(pts)-1)]-pts[max(k-1, 0)]).normalized(); u = t.orthogonal() if u is None else u-t*u.dot(t); u.normalize()
            R.append(s.ring(p, t, u, r, r, n, turn=.5*(k % 2), wob=wob))
        return s.skin(R, color, mat, floor=floor, jit=jit, name=name)
