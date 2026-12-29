"""Says which villages feed each town that has no old land, and which city it obeys on the first day.

    python globe/town_lands.py          writes base/first-day/villages-of-the-towns.csv and base/first-day/ties.csv

Run it again after town_numbers.py, build/lords.mjs, or when a town or a village moves. It needs numpy, numba, scipy and Pillow.

- A town takes the nearest farm villages that belong to nobody, until their spare grain covers what its own fields and its fish do not
  give. The town that misses the most chooses first. A town with fields also keeps a few villages close to it.
- A tie to a city needs the same river, or the same shore of a lake or sea. Up to 7 days of walking, the city protects the town. Up to 10
  days, the two are allies. All other towns are free (Nico, issue 276)."""
import json, sys
from collections import Counter
import numpy as np
from scipy import ndimage
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
import check as c, town_numbers as t

FARM = 1
SPARE = dict(tranelle=45, varagne=34, neresol=30)      # tons of grain that one farm village can sell
FAR, CLOSE, FEW = 300, 50, 3                            # km to a village that sells its grain, km to the own villages of a town, and how many
OLD = ('Lumera Madrel Porzate Bomola Ovarim Piassut Benarve Campouvre Vauquet Luscet Maigel Solvano Durrive Labrig Bandur Zommar Galzot '
       'Girest Ruvalda Mezzau Bevvig').split()          # their land is counted with their region
GRID, WALK = .3, 30                                     # degrees of a cell, and km that a person walks in a day
PROTECTS, ALLY, BESIDE = 7, 10, 30                      # days for each tie, and km to the water that two places share
# The new cities around Solvano. Borsera and Basboca stand together against it.
CITIES = [('Semias', 'Solvano', 'protectorate'), ('Mepersa', 'Solvano', 'alliance'), ('Coteode', 'Solvano', 'alliance'), ('Borsera', 'Basboca', 'alliance')]


def villages(g):
    """(town, longitude, latitude) of each farm village that a town without an old land has"""
    new, food, people, _ = t.towns(g)
    lords = t.read('villages-of-the-lords')
    old = {*OLD, *(r['lord'] for r in lords)}
    data = json.JSONDecoder()
    s = (c.HERE / 'page/data.js').read_text(encoding='utf-8')
    V = data.raw_decode(s[s.index('const VILLAGES=') + len('const VILLAGES='):])[0]
    taken = {(float(r['longitude']), float(r['latitude'])) for r in lords}
    V = [(x / 20, y / 20) for x, y, k in V if k == FARM and (x / 20, y / 20) not in taken]
    names = [n for n in food if n not in old and n not in t.WATCH and food[n]['region'] in SPARE and g.places[n]['n'] != 'Grassaut']
    towns, at = c.xyz([g.at(n) for n in names]), c.xyz(V)
    free, tree, out = np.ones(len(V), bool), cKDTree(at), []

    def take(i, far):
        k = np.array(tree.query_ball_point(towns[i], far), int)
        k = k[free[k]]
        if not len(k):
            return False
        k = k[np.argmin(np.linalg.norm(at[k] - towns[i], axis=1))]
        free[k] = False
        out.append((names[i], *V[k]))
        return True
    for _ in range(FEW):
        for i, n in enumerate(names):
            if g.places[n]['t'] in ('town', 'farm'):
                take(i, CLOSE)
    own = Counter(n for n, *_ in out)
    need = [int(np.ceil(max(0, food[n]['needs'] - food[n]['grows']) / SPARE[food[n]['region']])) - own[n] for n in names]
    short = 0
    while max(need) > 0:
        i = int(np.argmax(need))
        if not take(i, FAR):
            short += need[i]
            need[i] = 0
        else:
            need[i] -= 1
    print(len(out), 'villages for', len(names), 'towns and cities.', short, 'more are missing.', int(free.sum()), 'farm villages belong to nobody or to an old city')
    return sorted(out)


class Waters:
    """the rivers and shores near a place, and the days on foot over the land"""
    def __init__(self, g):
        self.g = g
        xs, ys = np.arange(-180, 180, GRID), np.arange(-60, 60.01, GRID)
        w, h = len(xs), len(ys)
        q = np.stack([a.ravel() for a in np.meshgrid(xs, ys)], 1)
        ground = g.ground(q)
        hard, cell, edges = c.HARD[ground], np.arange(w * h).reshape(h, w), []
        for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
            a, b = cell[:h - dy], np.roll(cell, -dx, 1)[dy:]
            wide = np.cos(np.radians(ys[:h - dy] + dy * GRID / 2))[:, None]
            edges.append((a.ravel(), b.ravel(), (c.DEG * GRID * np.hypot(dx * wide, dy) * np.ones((1, w))).ravel() * (hard[a] + hard[b]).ravel() / 2))
        a, b, d = (np.concatenate(x) for x in zip(*edges))
        self.net, wet = csr_matrix((d, (a, b)), shape=(w * h, w * h)), np.isin(ground, c.WATER)
        self.dry, self.land = np.nonzero(~wet)[0], cKDTree(c.xyz(q[~wet]))
        self.lake, self.water = ndimage.label(wet.reshape(h, w))[0].ravel()[wet], cKDTree(c.xyz(q[wet]))
        rivers = [np.array(r[0], float) for r in json.loads((c.HERE / 'build/rivers.json').read_text()) if len(r[0]) > 1]
        self.rivers = [cKDTree(c.xyz(np.stack([(p[:, 0] + .5) * 360 / 4096 - 180, 90 - (p[:, 1] + .5) * 180 / 2048], 1))) for p in rivers]

    def of(self, name):
        u = c.xyz([self.g.at(name)])[0]
        return {f'river {i}' for i, r in enumerate(self.rivers) if r.query(u)[0] <= BESIDE} | {f'lake {self.lake[i]}' for i in self.water.query_ball_point(u, BESIDE)}

    def days(self, names):
        """from each of the names to each cell. A place on the shore starts on land"""
        return dijkstra(self.net, directed=False, indices=[self.cell(n) for n in names], limit=ALLY * WALK) / WALK

    def cell(self, name):
        return self.dry[self.land.query(c.xyz([self.g.at(name)])[0])[1]]


def ties(g):
    water, P = Waters(g), g.places
    cities = [n for n, p in P.items() if p.get('z') is not None]
    out = [(n, city, tie, round(c.km(g.at(n), g.at(city)) / WALK)) for n, city, tie in CITIES]
    days, waters = water.days(cities), [water.of(n) for n in cities]
    for n, p in P.items():
        if p['k'] != 'Town' or n in t.WATCH:
            continue
        own, best = water.of(n), None
        for i, city in enumerate(cities):
            both = own & waters[i]
            # On a shared shore, a boat takes the straight way.
            d = min(days[i, water.cell(n)], c.km(g.at(n), g.at(city)) / WALK if any(x.startswith('lake') for x in both) else np.inf)
            if both and d <= ALLY and (best is None or d < best[0]):
                best = d, city
        if best:
            out.append((n, best[1], 'protectorate' if best[0] <= PROTECTS else 'alliance', max(1, round(best[0]))))
    print(len(out), 'ties:', Counter(x[2] for x in out), Counter(x[1] for x in out).most_common())
    return out


if __name__ == '__main__':
    g = c.Globe()
    t.write('villages-of-the-towns', [dict(town=n, longitude=f'{x:g}', latitude=f'{y:g}') for n, x, y in villages(g)])
    t.write('ties', [dict(town=n, city=b, tie=tie, days_on_foot=int(d)) for n, b, tie, d in ties(g)])
