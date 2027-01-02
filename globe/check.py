"""Says if the position of a place, or of a road between two places, makes sense.

    python globe/check.py Colsass               one place
    python globe/check.py Campouvre Maigel      the road between two places
    python globe/check.py towns                 all towns and strongholds
    python globe/check.py missing               each town with each other town: is a road missing?
    python globe/check.py roads                 all roads, and roads that lie on top of each other
    python globe/check.py villages              all villages and camps: road, path, water, food
    python globe/check.py paths                 all footpaths
    python globe/check.py site Maigel           the best spots (up to 5) for a city within 150 km, by the land only
    python globe/check.py site 5.8N 92.3W       the same around a point

It measures the land in base/land/, the heights in page/ and build/rivers.json, and changes nothing. It needs numpy, numba, scipy and Pillow.
A finding is a reason to look at the map and the wiki, not a decision: Nico decides what is true."""
import heapq, json, math, re, sys
from collections import Counter
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from numba import njit
from PIL import Image
from scipy import ndimage
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
import land

HERE = Path(__file__).parent
R = 20000 / 2 / math.pi                       # radius of the world in km
DEG = 20000 / 360                             # km in one degree
# the classes of the ground in height.png, in the order of LAND in globe.js, and how hard it is to walk there
LAND = dict(zip(
    'open plain,ash waste,high range,great forest,the Mere,Mirova,a lake,Dry Sea,ice,lava,crevices,good soil,volcanoes,mud flats,steppe,'
    'burnt woodland,sand desert,lava tableland,rift highland,badlands,old shield,salt basin,fold hills'.split(','), range(23)))
HARD = np.array([1, 2.2, 1.35, 1.6, 40, 40, 40, 2, 3, 6, 1.7, 1, 1.5, 6, 1, 1.1, 1.7, 1.4, 1.2, 1.7, 1.1, 1.6, 1.15] + [1] * 9)
WATER = [LAND[n] for n in ('the Mere', 'Mirova', 'a lake')]
DANGER = [LAND[n] for n in ('lava', 'crevices', 'volcanoes')]
HOMES = [1, 2, 4, 5, 6, 8, 9, 10, 14, 15, 16]   # kinds in VILLAGES, see VK in globe.js. No inns and no outposts: they stand where the road is
VILLAGE = 'Inn,Farm village,Shore village,Dead harbour,Wood village,Hill village,Hunter camp,Miner camp,Stilt village,Village of the Sorenai,Shore village of the Sorenai,Outpost,Stone bridge,Empty watch house,Mining village,Melting place,Wood landing,Wooden bridge,Guard house'.split(',')
DRY = [LAND[n] for n in ('steppe', 'badlands', 'old shield', 'salt basin', 'lava tableland', 'rift highland', 'volcanoes', 'sand desert', 'ash waste')]
# dryness severity: 0 = not dry, 1 = extremely dry
DRY_SEVERITY = {LAND['steppe']: .3, LAND['badlands']: .7, LAND['old shield']: .4, LAND['salt basin']: 1.0,
                LAND['lava tableland']: .5, LAND['rift highland']: .5, LAND['volcanoes']: .5,
                LAND['sand desert']: 1.0, LAND['ash waste']: 1.0}


def packed_neighbors(neighbors):
    """Pack cKDTree's per-point index lists for a compiled reduction."""
    offsets = np.empty(len(neighbors) + 1, np.int64)
    offsets[0] = 0
    for i, near in enumerate(neighbors):
        offsets[i + 1] = offsets[i] + len(near)
    indices = np.concatenate(neighbors).astype(np.int64, copy=False) if offsets[-1] else np.empty(0, np.int64)
    return indices, offsets


def packed_groups(groups):
    """Pack sets of group IDs for compiled intersection checks."""
    offsets = np.empty(len(groups) + 1, np.int64)
    offsets[0] = 0
    for i, group in enumerate(groups):
        offsets[i + 1] = offsets[i] + len(group)
    indices = np.fromiter((value for group in groups for value in group), np.int64, offsets[-1])
    return indices, offsets


@njit(cache=True)
def _neighbor_unique_count(values, indices, offsets):
    out = np.zeros(len(offsets) - 1)
    for i in range(len(out)):
        count = 0
        for j in range(offsets[i], offsets[i + 1]):
            first = True
            for k in range(offsets[i], j):
                if values[indices[k]] == values[indices[j]]:
                    first = False
                    break
            count += first
        out[i] = count
    return out


@njit(cache=True)
def _neighbor_mean(values, indices, offsets, limit):
    out = np.zeros(len(offsets) - 1)
    for i in range(len(out)):
        total, count = 0., 0
        for j in range(offsets[i], offsets[i + 1]):
            value = values[indices[j]]
            if value < limit:
                total += value
                count += 1
        if count:
            out[i] = total / count
    return out


@njit(cache=True)
def _neighbor_sum(values, indices, offsets):
    out = np.zeros(len(offsets) - 1)
    for i in range(len(out)):
        total = 0.
        for j in range(offsets[i], offsets[i + 1]):
            total += values[indices[j]]
        out[i] = total
    return out


@njit(cache=True)
def _neighbor_std(values, indices, offsets):
    out = np.zeros(len(offsets) - 1)
    for i in range(len(out)):
        start, end = offsets[i], offsets[i + 1]
        if end > start:
            out[i] = np.std(values[indices[start:end]])
    return out


@njit(cache=True)
def _water_defense(points, moat, indices, offsets):
    out = np.zeros(len(points))
    for i in range(len(points)):
        start, end = offsets[i], offsets[i + 1]
        if end - start < 2:
            continue
        point = points[i]
        norm = np.sqrt(np.dot(point, point))
        up = point / norm
        east = np.array([up[1], -up[0], 0.])
        east /= np.sqrt(np.dot(east, east))
        north = np.cross(up, east)
        angles = np.empty(end - start)
        for j in range(start, end):
            delta = moat[indices[j]] - point
            angles[j - start] = np.degrees(np.arctan2(np.dot(delta, north), np.dot(delta, east)))
        angles.sort()
        gap = angles[0] + 360 - angles[-1]
        for j in range(1, len(angles)):
            gap = max(gap, angles[j] - angles[j - 1])
        out[i] = max(0., (180 - gap) / 180)
    return out


@njit(cache=True)
def _field_values(soil, ground, indices, offsets, excluded):
    values = np.empty(len(indices), soil.dtype)
    packed = np.empty(len(offsets), np.int64)
    packed[0] = 0
    for i in range(len(offsets) - 1):
        packed[i + 1] = packed[i]
        for j in range(offsets[i], offsets[i + 1]):
            cell = indices[j]
            if not excluded[ground[cell]]:
                values[packed[i + 1]] = soil[cell]
                packed[i + 1] += 1
    return values[:packed[-1]], packed


@njit(cache=True)
def _terrain_defense_values(points, cells, heights, indices, offsets):
    out = np.zeros(len(points))
    for i in range(len(points)):
        start, end = offsets[i], offsets[i + 1]
        if end > start:
            center, nearest = start, np.inf
            for j in range(start, end):
                cell = indices[j]
                dx = cells[cell, 0] - points[i, 0]
                dy = cells[cell, 1] - points[i, 1]
                dz = cells[cell, 2] - points[i, 2]
                distance = np.sqrt(dx * dx + dy * dy + dz * dz)
                if distance < nearest:
                    center, nearest = j, distance
            ground = heights[indices[start:end]]
            out[i] = max(0., heights[indices[center]] - np.median(ground))
    return out


@njit(cache=True)
def _trade_counts(points, towns, point_ids, point_offsets, town_ids, town_offsets, apart):
    out = np.zeros(len(points), np.int64)
    for i in range(len(points)):
        for t in range(len(towns)):
            delta = towns[t] - points[i]
            if np.sqrt(np.dot(delta, delta)) <= apart:
                continue
            shared = False
            for a in range(point_offsets[i], point_offsets[i + 1]):
                for b in range(town_offsets[t], town_offsets[t + 1]):
                    if point_ids[a] == town_ids[b]:
                        shared = True
                        break
                if shared:
                    break
            out[i] += shared
    return out


BARE = [LAND[n] for n in ('lava', 'ice', 'ash waste', 'sand desert')]
# what feeds each kind of village: the ground, the water, and how to say it
FEEDS = {1: (['good soil'], True, 'no good soil and no river mud for fields'),
         2: (['the Mere', 'Mirova', 'a lake', 'mud flats'], False, 'no shore'),
         4: (['great forest', 'burnt woodland'], False, 'no forest'),
         5: (['fold hills', 'old shield', 'rift highland', 'high range', 'volcanoes', 'badlands', 'lava tableland'], False, 'no hills'),
         7: (['crevices'], False, 'no crevices'),
         8: (['mud flats', 'the Mere'], False, 'no mud'),
         10: (['Mirova'], False, 'no shore')}
TOWNS = ('farm', 'town', 'fort', 'knight', 'shore', 'stilt', 'mine')
KINDS = dict(w='a wooden road', o='a floating path', b='a water way', m='a small path', c='a path through the crevices',
             f='a path', p='a shore path', s='a path of the Sorenai')

# The limits. They separate the roads and places that Nico corrected from those that he accepted
NEAR = 30          # km from a road to a village or to water that still counts as beside it
LONG = 300         # km of road without a village
BETTER = .65       # another line is better when its longest part without a village is at most this share,
MORE = 3           # when it passes this many villages more,
DETOUR = 1.2       # and when it is at most this much longer
RIDGE, STEEP = 450, 2      # a ridge: m above the lowest ground on both sides, and m of height for each km of width
CREST = 60         # m that the ground falls on both sides of a road that runs along a crest
CITY_WATER = 50    # km from a city to water
FIELDS = 100       # km around a farm city where its villages stand
SAFE = 400         # km from the crevices, the lava and the volcanoes
AROUND = 1.8       # a way that is this much longer than the straight line goes around something
REACH = 1900       # km in a straight line between two towns that can have a road of their own
GAIN, SAVE = 1.4, 150      # a road is missing when the way of today is this many times longer than a new line, and this many km
SAME, TWICE = 6, 30        # km between two roads that look like one on the map, and km of road where they do
BESIDE = 8         # km from a village to a cart road. "Villages do not stand on the road, because bandits use the road too"
REMOTE = 400       # km from a village to a road, 13 days on foot
WIDE = 1.6         # width in rivers.json of a river that people cross only where they must
CLOSE, ALONG = 45, 170     # km between two roads that run side by side, and km of road where they do
TOGETHER = 300     # km between two towns that need the same reason to exist
PARALLEL = 12      # km from a path to a road that goes the same way
JOINED = 3         # km from the end of a path to the thing that it goes to
BROOK, STREAM = 15, 65     # km from a village to a river or a lake: on dry ground, and on ground where small brooks are not on the map
FOOD = 15          # km from a village to the ground that feeds it
AROUND_SITE, APART, SPOTS = 150, 30, 5      # km that a city may move, km between two spots of the list, and spots in the list
MOAT, BOATS = 15, 1.3   # km around a city where water protects it, and the width in rivers.json of a river that carries boats
# how much of a cell of ground can be a field. Each other ground feeds nobody
SOIL = {'good soil': 1, 'open plain': .5, 'fold hills': .4, 'steppe': .3, 'great forest': .2, 'burnt woodland': .5,
        'rift highland': .2, 'old shield': .2, 'salt basin': .2, 'badlands': .1}
# city checks: elevation limits, soil quality for farm cities, and keywords in the wiki text
HIGH_CITY, LOW_MINE = 1500, 200     # m: a farm or town city above this, or a mine below this, needs a reason
FARM_SOIL = .3          # a farm city needs this much good ground on average within FIELDS
ORE_LAND = [LAND[n] for n in ('high range', 'volcanoes', 'rift highland', 'lava tableland')]
WOOD_LAND = [LAND[n] for n in ('great forest', 'burnt woodland')]
KEYWORDS = [('spring', 'water'), ('harbour', 'shore'), ('port', 'shore'), ('forge', 'ore'), ('smith', 'ore'),
            ('mine', 'ore'), ('ore', 'ore'), ('forest', 'wood'), ('wood', 'wood'),
            ('fishing', 'fish'), ('fish', 'fish')]
# metal: the best ground gives this many points to a town, and it counts half at so many km
METAL, CARRY = 1.5, 45
STEEP_ROCK = 250        # m of height between neighbour cells of height.png where the rock shows all its ore. Flat ground hides it
# mines that the world already has: Ferrun at the edge of its crater, and Caldrun up both banks of the Brunn. The shape of the ground does not show their ore
KNOWN_ORE = [(-18.35, -13.05), (-18.2, -12.2), (-18.35, -12.4), (20.7, 4.35), (20.4, 3.5), (21.95, 3.7), (17.45, 4.25), (17.8, 4.55), (18.1, 4.6), (19.4, 4.9)]
SOFT = .6               # soft metal is worth this much of hard metal
# new scoring parameters for Land.look
ACCESS_RADIUS = 50      # km radius for terrain accessibility measurement
GRADIENT_RADIUS = 30    # km radius for elevation gradient measurement
FIELD_RADIUS = 50       # km radius for field potential capacity
SALT_WATER = [LAND[n] for n in ('the Mere', 'Mirova')]
DEFENSE_ELEV = 200      # m above surroundings to count as defensible high ground
WOOD_RADIUS = 100       # km in which people gather their fire wood


def painted_woods():
    """where the pictures of the globe show woods, one value for each cell of 4096 x 2048"""
    picture = np.zeros((2048, 4096, 3), int)
    for x in range(8):
        for y in range(4):
            tile = Image.open(HERE / f'page/t/3_{x}_{y}.webp').convert('RGB').resize((512, 512))
            picture[y * 512:(y + 1) * 512, x * 512:(x + 1) * 512] = np.asarray(tile)
    r, green, b = picture.transpose(2, 0, 1)
    return (green < 112) & (r < 95) & (green > r + 12) & (green > b + 8)       # the dark green of the trees


def xyz(q):
    q = np.asarray(q, float).reshape(-1, np.shape(q)[-1])
    x, y = np.radians(q[:, 0]), np.radians(q[:, 1])
    return np.stack([np.cos(y) * np.cos(x), np.cos(y) * np.sin(x), np.sin(y)], 1) * R


def arc(d):
    return 2 * R * np.arcsin(np.minimum(1, np.asarray(d) / 2 / R))


def km(a, b):
    return DEG * math.hypot(((a[0] - b[0] + 540) % 360 - 180) * math.cos(math.radians((a[1] + b[1]) / 2)), a[1] - b[1])


def nearest(a, b, far=400.):
    """km from each point of a to the nearest point of b, or far. b can be a tree"""
    tree = b if isinstance(b, cKDTree) else cKDTree(b)
    return np.minimum(tree.query(a, distance_upper_bound=far)[0], far)


def dense(line, step=5.):
    """the line with a point each 5 km, and the km from its start"""
    out = []
    for a, b in zip(line, line[1:]):
        n = max(1, round(km(a, b) / step))
        dx = (b[0] - a[0] + 540) % 360 - 180
        out += [((a[0] + dx * i / n + 540) % 360 - 180, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    out.append(tuple(line[-1]))
    return np.array(out), np.r_[0, np.cumsum([km(a, b) for a, b in zip(out, out[1:])])]


def longest(mask, t):
    """the longest part of the road where mask is true: (km, from, to)"""
    best, start = (0., 0., 0.), None
    for i, m in enumerate([*mask, False]):
        if m and start is None:
            start = i
        elif not m and start is not None:
            best, start = max(best, (t[i - 1] - t[start], t[start], t[i - 1])), None
    return best


def ridge(h, t):
    """the ridge that stands highest above the road on both sides of it: (m above both sides, m for each km of width, number of its top point)"""
    best = (0, 0, 0)
    for i in range(1, len(h) - 1):
        if not (h[i] >= h[i - 1] and h[i] > h[i + 1]):
            continue
        over = np.where(h > h[i])[0]
        a = max([k for k in over if k < i], default=-1) + 1
        b = min([k for k in over if k > i], default=len(h))
        up = h[i] - max(h[a:i + 1].min(), h[i:b].min())
        if up > max(best[0], 100):
            low = np.where(h < h[i] - .66 * up)[0]
            width = t[low[low > i].min()] - t[low[low < i].max()]
            best = (up, up / width, i)
    return best


class Globe:
    def __init__(self, root=HERE):
        self.places = {p['n']: p for p in land.read('places')}
        self.roads, self.nets = land.read('roads'), {}
        v = np.array(land.read('villages'), float)
        self.villages, self.kinds = v[:, :2] / 20, v[:, 2].astype(int)
        self.homes = xyz(self.villages[np.isin(self.kinds, HOMES)])
        self.paths = [[tuple(q) for q in (np.array(p).reshape(-1, 2).cumsum(0) / 100).tolist()] for p in land.read('paths')]
        self.fed = np.concatenate([self.homes, xyz([self.at(n) for n in self.places])])   # where a traveller can buy food
        im = np.asarray(Image.open(Path(root) / 'page/height.png')).astype(int)
        self.h, self.land = im[..., 0] * 256. + im[..., 1] - 4000, im[..., 2] >> 3
        self.H, self.W = self.h.shape
        lines = [np.array(r[0], float) for r in json.loads((Path(root) / 'build/rivers.json').read_text())]
        point = lambda q: np.stack([(q[:, 0] + .5) * 360 / 4096 - 180, 90 - (q[:, 1] + .5) * 180 / 2048], 1)
        self.wide = [(n, point(q)) for n, (q, w) in enumerate(zip(lines, json.loads((Path(root) / 'build/rivers.json').read_text())))
                     for q in [q[np.linspace(*w[1], len(q)) > WIDE]] if len(q) > 1]
        self.rivers = xyz(point(np.concatenate(lines)))
        sources = np.array([line[0] for line in lines if len(line) > 1])
        self.river_sources = cKDTree(xyz(point(sources))) if len(sources) else None
        self.water = np.concatenate([self.rivers, self.cells([LAND['a lake']])])
        self.shore = np.concatenate([self.water, self.cells(WATER + [LAND['mud flats']])])

    def at(self, name):
        p = self.places[name]
        return p['x'], p['y']

    def cells(self, kinds):
        y, x = np.where(np.isin(self.land, kinds))
        return xyz(np.stack([(x + .5) * 360 / self.W - 180, 90 - (y + .5) * 180 / self.H], 1))

    def ground(self, q):
        q = np.asarray(q, float).reshape(-1, 2)
        return self.land[((90 - q[:, 1]) * self.H / 180).astype(int).clip(0, self.H - 1), ((q[:, 0] + 180) * self.W / 360).astype(int) % self.W]

    def height(self, q):
        y, x = ((90 - q[:, 1]) * self.H / 180 - .5).clip(0, self.H - 1.001), (q[:, 0] + 180) * self.W / 360 - .5
        i, j = np.floor(y).astype(int), np.floor(x).astype(int)
        f, e = y - i, x - j
        v = lambda a, b: self.h[a, b % self.W]
        return (v(i, j) * (1 - e) + v(i, j + 1) * e) * (1 - f) + (v(i + 1, j) * (1 - e) + v(i + 1, j + 1) * e) * f

    def valleys(self):
        """the fine heights, and the search on them"""
        if not hasattr(self, '_valleys'):
            import ways    # it needs this file
            self._valleys = ways.Land(self)
        return self._valleys

    def measure(self, line):
        import heights
        height = lambda q: heights.sample(heights.fine(), q)
        q, t = dense(line)
        u, h, land = xyz(q), height(q), self.ground(q)
        up, steep, i = ridge(h, t)
        a, b = q[max(0, i - 2)], q[min(len(q) - 1, i + 2)]
        flat = math.cos(math.radians(q[i, 1]))
        dx, dy = ((b[0] - a[0] + 540) % 360 - 180) * flat, b[1] - a[1]
        side = np.array([-dy / flat, dx]) / math.hypot(dx, dy) * 20 / DEG   # 20 km to the left of the road
        crest = h[i] - height(np.array([q[i] + side, q[i] - side])).max() > CREST
        return dict(km=t[-1], hungry=longest(nearest(u, self.fed) > NEAR, t), dry=longest(nearest(u, self.water) > NEAR, t),
                    villages=int((nearest(self.homes, u, NEAR) < NEAR).sum()), ridge=up, steep=steep, crest=crest, where=t[i], summit=h[i], up=np.diff(h).clip(0).sum(), top=h.max(),
                    crevices=np.mean(land == LAND['crevices']), wet=np.isin(land[3:-3], WATER).sum() * 5)

    def region(self, a, far, use_roads=False):
        """the cells of height.png (10 km) around a as a net, and how hard each step is. Villages, water and low ground make it easy.
        Returns the net, a function from a point to its cell, and one from cells to their points"""
        W, H = self.W, self.H
        row, col = lambda q: int((90 - q[1]) * H / 180), lambda q: int(((q[0] - a[0] + 540) % 360 + a[0]) * W / 360)
        m = int(far / DEG * H / 180)
        y0, y1 = max(0, row(a) - m), min(H - 1, row(a) + m)
        flat = math.cos(math.radians(min(75, max(abs(90 - y0 * 180 / H), abs(90 - y1 * 180 / H)))))
        w = min(W // 2 - 1, int(m / flat))
        Y, X = np.mgrid[y0:y1 + 1, col(a) - w:col(a) + w + 1]
        NY, NX = Y.shape
        points = lambda k: np.stack([(X.ravel()[k] + .5) * 360 / W - 180, 90 - (Y.ravel()[k] + .5) * 180 / H], 1)
        u = xyz(points(slice(None)))
        cost = HARD[self.land[Y, X % W]].ravel() * np.interp(nearest(u, self.fed, 60.), [15, 45], [.55, 1]) * np.interp(nearest(u, self.rivers, 60.), [12, 40], [.7, 1])
        if use_roads:
            cost = cost * np.where(nearest(u, self.network()[0], 8.) < 8, .6, 1)
        h, I, wide = self.h[Y, X % W].ravel(), np.arange(NY * NX).reshape(NY, NX), np.cos(np.radians(90 - (Y[:, 0] + .5) * 180 / H))
        src, dst, val = [], [], []
        for i, j in [(i, j) for i in range(-2, 3) for j in range(-2, 3) if math.gcd(i, j) == 1]:
            s = I[max(0, -i):NY - max(0, i), max(0, -j):NX - max(0, j)]
            l = DEG * np.hypot(i * 180 / H, j * 360 / W * np.repeat(wide[max(0, -i):NY - max(0, i)], s.shape[1]))
            s = s.ravel()
            d = s + i * NX + j
            src.append(s), dst.append(d), val.append(l * (cost[s] + cost[d]) / 2 + np.abs(h[s] - h[d]) / 12)
        net = csr_matrix((np.concatenate(val), (np.concatenate(src), np.concatenate(dst))), shape=(NY * NX,) * 2)
        cell = lambda q: I[row(q) - y0, col(q) - col(a) + w] if 0 <= row(q) - y0 < NY and 0 <= col(q) - col(a) + w < NX else -1
        return net, cell, points

    def ways(self, a, ends, far, use_roads=False):
        """the easiest way from a to each of the ends, or None"""
        net, cell, points = self.region(a, far, use_roads)
        _, back = dijkstra(net, indices=cell(a), return_predecessors=True)
        out = []
        for b in ends:
            way = [cell(b)]
            if way[0] < 0 or back[way[0]] < 0:
                out.append(None)
                continue
            while back[way[-1]] >= 0:
                way.append(back[way[-1]])
            p = points(np.array(way[::-1]))
            for _ in range(2):
                p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
            p[:, 0] = (p[:, 0] + 180) % 360 - 180
            out.append([tuple(a), *map(tuple, p[1:-1].round(2).tolist()), tuple(b)])
        return out

    def best(self, a, b):
        """the easiest way from a to b: first on the cells of height.png, then in the valleys near that line"""
        line = self.ways(a, [b], km_straight(a, b) + 400)[0]
        return self.valleys().way(line) or line

    def network(self, kinds='rwo'):
        """the points of all roads of these kinds, and which points a traveller can go to next. Roads join where they are within 8 km"""
        if kinds not in self.nets:
            pts, road, link = [], [], {}
            for i, r in enumerate(self.roads):
                if r['k'] in kinds:
                    q, _ = dense(r['p'], 6.)
                    for k in range(1, len(q)):
                        n, d = len(pts) + k, km(q[k - 1], q[k])
                        link.setdefault(n, []).append((n - 1, d))
                        link.setdefault(n - 1, []).append((n, d))
                    pts += list(q)
                    road += [i] * len(q)
            X, box = xyz(pts), {}
            for k, c in enumerate((X // 8).astype(int).tolist()):
                box.setdefault(tuple(c), []).append(k)
            for (a, b, c), own in box.items():
                near = [m for i in (-1, 0, 1) for j in (-1, 0, 1) for k in (-1, 0, 1) for m in box.get((a + i, b + j, c + k), ())]
                for k in own:
                    for m in near:
                        if road[m] != road[k] and np.linalg.norm(X[m] - X[k]) < 8:
                            link.setdefault(k, []).append((m, float(np.linalg.norm(X[m] - X[k]))))
            self.nets[kinds] = X, np.array(road), link
        return self.nets[kinds]

    def travel(self, name, kinds='rwo'):
        """km on the roads from a place to each other place"""
        X, _, link = self.network(kinds)
        far = {k: d for k, d in enumerate(np.linalg.norm(X - xyz([self.at(name)]), axis=1).tolist()) if d < 15}
        todo = [(d, k) for k, d in far.items()]
        heapq.heapify(todo)
        while todo:
            d, k = heapq.heappop(todo)
            if d > far[k]:
                continue
            for n, l in link[k]:
                if d + l < far.get(n, 1e18):
                    far[n] = d + l
                    heapq.heappush(todo, (d + l, n))
        reach = np.full(len(X), np.inf)
        reach[list(far)] = list(far.values())
        return {n: float(np.min(reach[np.linalg.norm(X - xyz([self.at(n)]), axis=1) < 15], initial=np.inf)) for n in self.places}

    def between(self, a, b):
        """each road that has both places as stops: (road, name of the start, name of the end, line)"""
        for r in self.roads:
            stops = [r['a'], *r['v'], r['b']]
            if a not in stops or b not in stops:
                continue
            ends = []
            for n in (a, b):
                k = min(range(len(r['p'])), key=lambda i: km(r['p'][i], self.at(n)))
                ends.append((k, n) if km(r['p'][k], self.at(n)) < 40 else (0 if stops.index(n) < len(stops) / 2 else len(r['p']) - 1, f'the fork for {n}'))
            (i, m), (j, n) = sorted(ends)
            if j - i > 1:
                yield r, m, n, r['p'][i:j + 1]


# Both judges give the measurements and the findings, or None when the limits do not apply. A finding is (bad, text). Bad: a better line exists, or facts of the globe do not agree. Not bad: it is unusual and needs a reason
def judge_road(g, line):
    m, out, say = g.measure(line), [], []
    say.append(f"{m['km']:.0f} km, {m['km'] / km_straight(line[0], line[-1]):.2f} times the straight line. Villages within {NEAR} km: {m['villages']}")
    say.append(f"Longest part without a village: {m['hungry'][0]:.0f} km. Without a river or a lake: {m['dry'][0]:.0f} km")
    say.append(f"Highest point {m['top']:.0f} m, {m['up']:.0f} m up in all")
    if m['wet'] > 10:
        out.append((True, f"About {m['wet']} km of it lie in open water"))
    if m['crevices'] > .15:
        say.append('It goes through the crevices. The map has one kind of ground for each 10 km, which is too coarse to look for a better line there')
        return say, out or None
    up, (empty, a, b) = m['ridge'], m['hungry']
    steep = climbs(m)
    # another line can have more villages only where villages stand near this road. The search for it takes long
    around = int((nearest(g.homes, xyz(dense(line, 50.)[0]), 5000.) < .7 * m['km'] + NEAR).sum())
    if (empty < LONG or around < MORE) and not steep:
        return say, out
    line = g.best(line[0], line[-1])
    n = g.measure(line)
    near = n['km'] <= DETOUR * m['km']
    food = near and empty >= LONG and n['hungry'][0] <= BETTER * empty and n['villages'] >= m['villages'] + MORE and n['ridge'] < max(up, 300) + 200
    easy = near and steep and n['ridge'] <= up - 250
    if food:
        out.append((True, f"No village for {empty:.0f} km, from km {a:.0f} to km {b:.0f}. Another line has {n['hungry'][0]:.0f} km at most"))
    if steep:
        out.append((easy, f"It climbs a ridge at km {m['where']:.0f}{' and runs along the crest' if m['crest'] else ''}: {m['summit']:.0f} m high, " +
                    f"{up:.0f} m above the ground on both sides. " +
                    (f"Another line climbs {n['ridge']:.0f} m" if easy else 'No easier way is near, so it needs a pass or a valley with a cause')))
    if food or easy:
        q = [line[round(i)] for i in np.linspace(0, len(line) - 1, 8)[1:-1]]
        out.append((True, f"The other line is {n['km']:.0f} km long, with {n['villages']} villages. It goes by " + ', '.join(coord(p) for p in q)))
    return say, out


def judge_place(g, name):
    p, u, out, say = g.places[name], xyz([g.at(name)]), [], []
    kind, order = p['t'], p['o']
    X, road, _ = g.network()
    here = [g.roads[i] for i in sorted(set(road[np.linalg.norm(X - u, axis=1) < 15].tolist()))]
    ground = int(g.ground(g.at(name))[0])
    wet = float(nearest(u, g.shore if kind in ('shore', 'stilt') else g.water)[0])
    homes = int((np.linalg.norm(g.homes - u, axis=1) < FIELDS).sum())
    say.append(f"{p['k']}, {coord(g.at(name))}, {p['h']} m high. Ground: {list(LAND)[ground]}")
    say.append(f"Nearest water: {'more than 400' if wet >= 400 else f'{wet:.0f}'} km. Villages within {FIELDS} km: {homes}")
    say.append('Roads: ' + (', '.join(f"{r['n'] or 'no name'} {r['a']} to {r['b']}" + (f" ({r['o']})" if r['o'] else '') for r in here) or 'none'))
    if kind not in TOWNS:
        say.append('The limits are for towns and strongholds')
        return say, None
    far = g.travel(name)
    line = {n: km_straight(g.at(name), g.at(n)) for n, q in g.places.items() if n != name and q['t'] in TOWNS}
    way = lambda n: 'no road' if far[n] == math.inf else f'{far[n]:.0f} by road'
    say.append('Neighbours: ' + ', '.join(f'{n} {line[n]:.0f} km ({way(n)})' for n in sorted(line, key=line.get)[:4]))
    if ground in WATER and kind != 'stilt':
        out.append((True, f'It stands in {list(LAND)[ground]}'))
    if wet > CITY_WATER and re.search('city|duchy|stilt', p['k'], re.I):
        out.append((False, f'The nearest water on the globe is {wet:.0f} km away. The people need wells or a spring'))
    # elevation sanity: farm cities high up, mines low down (towns can be at passes)
    if kind == 'farm' and p['h'] > HIGH_CITY:
        out.append((False, f'At {p["h"]} m, this farm city is high. Farming needs low, flat ground'))
    if kind == 'mine' and p['h'] < LOW_MINE:
        out.append((False, f'At {p["h"]} m, this mine is low. Ore lies in the high range, the volcanoes or the rift'))
    # farm cities need good soil, not just villages
    if kind == 'farm':
        soil_values = np.array([SOIL.get(n, 0) for n in LAND] + [0] * 9)
        # sample a grid of points within FIELDS km. Game world: 20000 km / 360 degrees
        deg_per_km = 360 / 20000
        radius_deg = FIELDS * deg_per_km
        step = radius_deg / 5  # 5 samples per radius
        lat, lon = np.mgrid[-radius_deg: radius_deg: step, -radius_deg: radius_deg: step]
        pts = np.stack([(g.at(name)[0] + lon.ravel() / max(.1, math.cos(math.radians(g.at(name)[1]))) + 180) % 360 - 180,
                        g.at(name)[1] + lat.ravel()], 1)
        lands = g.ground(pts)
        avg_soil = soil_values[lands].mean()
        if avg_soil < FARM_SOIL:
            out.append((True, f'Only {avg_soil:.0%} good ground within {FIELDS} km. A farm city needs fields'))
    # cross-check the wiki text against the globe
    text = ' '.join(p.get('l', [])).lower()
    for word, need in KEYWORDS:
        if re.search(rf'\b{re.escape(word)}s?\b', text):
            if need == 'water' and wet > CITY_WATER:
                out.append((False, f'The text mentions a "{word}", but the nearest water is {wet:.0f} km away'))
            elif need == 'shore' and kind not in ('shore', 'stilt') and wet > 15:
                out.append((False, f'The text mentions a "{word}", but this is not a shore city'))
            elif need == 'ore' and nearest(u, g.cells(ORE_LAND), 200.)[0] > 200:
                out.append((False, f'The text mentions "{word}", but no high range, volcano or rift is within 200 km'))
            elif need == 'wood' and nearest(u, g.cells(WOOD_LAND), 100.)[0] > 100:
                out.append((False, f'The text mentions "{word}", but no forest is within 100 km'))
            elif need == 'fish' and kind not in ('shore', 'stilt') and wet > 25:
                out.append((False, f'The text mentions "{word}", but the nearest water is {wet:.0f} km away'))
    # river flow: a city on a wide river should not stand at its source
    if kind in ('town', 'farm', 'shore') and wet <= 15 and hasattr(g, 'river_sources') and g.river_sources is not None:
        if g.river_sources.query(u)[0] <= 15:
            out.append((False, 'This city stands at the source of a river. Cities usually grow downstream'))
    # historical cause validation: cross-check text descriptions against globe
    text_lower = ' '.join(p.get('l', [])).lower()
    if 'old harbour' in text_lower or 'old harbor' in text_lower:
        if wet >= 50:
            out.append((False, 'The text mentions an "old harbour", but the nearest water is 50 km or more away'))
    if 'sea died' in text_lower or 'dry sea' in text_lower:
        dry_sea = g.cells([LAND['Dry Sea']])
        if len(dry_sea) and nearest(u, dry_sea, 200.)[0] > 200:
            out.append((False, 'The text mentions the Dry Sea, but it is more than 200 km away'))
    if 'old lava' in text_lower or 'edge of the lava' in text_lower:
        # "old lava" means weathered lava: burnt woodland, lava tableland, or good soil
        weathered_cells = g.cells([LAND['burnt woodland'], LAND['lava tableland'], LAND['good soil']])
        if len(weathered_cells) and nearest(u, weathered_cells, 100.)[0] >= 100:
            out.append((False, 'The text mentions "old lava", but no weathered lava is within 100 km'))
    if kind == 'farm' and not homes:
        out.append((True, f'A farm city without a village within {FIELDS} km'))
    if not here and kind != 'stilt':
        out.append((False, 'No cart road comes here'))
    if order:
        if order not in {r['o'] for r in here}:
            who = sorted({r['o'] for r in here} - {''})
            out.append((True, f"{order} holds it, but guards no road here" + (f". {' and '.join(who)} guards the road" if who else '')))
        danger = float(nearest(u, g.cells(DANGER), 3000.)[0])
        if danger > SAFE:
            out.append((False, f'Knights stand here, but the crevices, the lava and the volcanoes are {danger:.0f} km away. The order needs a reason to be here'))
        if kind == 'fort':
            farms = [n for n in line if g.places[n]['t'] == 'farm']
            n = min(farms, key=line.get)
            if min(far[f] for f in farms) > AROUND * line[n]:
                out.append((True, f'The knights buy their grain in a farm city. The nearest is {n}, {line[n]:.0f} km away, but there is no direct road ({way(n)})'))
    return say, out


def climbs(m):
    return m['ridge'] >= RIDGE and (m['steep'] >= STEEP or m['crest'])


def judge_missing(g):
    """each town with each other town. Gives (why there is no road, number of pairs) and the pairs that miss a road: (text, line).
    The new lines may use the roads of today. A way of any kind counts, also a small path or a river, but not the hidden paths of the Sorenai"""
    towns = [n for n, p in g.places.items() if p['t'] in TOWNS + ('post',)]
    g.network(), g.network('rwombcfp')    # once, before the work is divided
    with Pool() as pool:
        far = {n: d for n, d in zip(towns, pool.starmap(g.travel, [(n, 'rwombcfp') for n in towns]))}
        jobs = [(n, [m for m in towns[i + 1:] if km_straight(g.at(n), g.at(m)) <= REACH]) for i, n in enumerate(towns)]
        lines = pool.starmap(g.ways, [(g.at(n), [g.at(m) for m in ms], REACH + 300, True) for n, ms in jobs], chunksize=1)
    why, new = Counter({'too far from each other': len(towns) * (len(towns) - 1) // 2 - sum(len(ms) for _, ms in jobs)}), []
    for (n, ms), ps in zip(jobs, lines):
        for m, p in zip(ms, ps):
            t = g.measure(p) if p else None
            if not p or t['wet'] > 40:
                why['water between them'] += 1
            elif far[n][m] < GAIN * t['km'] or far[n][m] < t['km'] + SAVE:
                why['the way of today is good'] += 1
            elif t['crevices'] * t['km'] > 60 or climbs(t):
                why['crevices or a ridge between them'] += 1
            elif t['hungry'][0] >= LONG:
                why['land without villages between them'] += 1
            else:
                new.append((t['km'], n, m, t, p))
    # the shortest first. Each new road also makes other ways shorter, so that fewer pairs stay
    ix, out = {n: i for i, n in enumerate(towns)}, []
    M = np.array([[far[a][b] for b in towns] for a in towns])
    for l, n, m, t, p in sorted(new, key=lambda x: x[0]):
        i, j = ix[n], ix[m]
        now = min(M[i, j], M[j, i])
        if now < GAIN * l or now < l + SAVE:
            why['another new road is enough'] += 1
            continue
        q, at = dense(p)
        fresh = np.diff(at)[nearest(xyz(q[1:]), g.network()[0], 8.) >= 8].sum()
        out.append((f"{n} to {m}: {now:.0f} km today, {l:.0f} km on a new line. {fresh:.0f} km of it are new. Villages beside it: {t['villages']}. "
                    f"Longest part without a village: {t['hungry'][0]:.0f} km", p))
        M = np.minimum(M, np.minimum(M[:, [i]] + l + M[[j], :], M[:, [j]] + l + M[[i], :]))
    return why, out


def road_name(r):
    return f"{r['n'] or 'Road without a name'}, {' to '.join([r['a'], *r['v'], r['b']])}"


def judge_doubles(g):
    """roads that lie side by side or on top of each other: (km, text, number of the road, number of the other road).
    Two roads can use the same line for a part. Then its points are the same, and the globe draws that part once"""
    lines, trees, parts = [], [], []
    for r in g.roads:
        keys = [frozenset((tuple(a), tuple(b))) for a, b in zip(r['p'], r['p'][1:])]
        q, t, own = [], [0.], []
        for key, a, b in zip(keys, r['p'], r['p'][1:]):
            d, _ = dense([a, b], 3.)
            q += d[:-1].tolist()
            own += [key] * (len(d) - 1)
        q.append(tuple(r['p'][-1]))
        own.append(keys[-1])
        lines.append((np.array(q), np.r_[0, np.cumsum([km(a, b) for a, b in zip(q, q[1:])])], own))
        trees.append(cKDTree(xyz(q)))
        parts.append(set(keys))
    out = []
    for i in range(len(lines)):
        for j in range(i):
            if set(g.roads[i]['k'] + g.roads[j]['k']) & {'s', 'b'}:
                continue
            l = max(longest((nearest(trees[y].data, trees[x], 60.) < SAME) & ~np.array([k in parts[x] for k in lines[y][2]]), lines[y][1])[0] for x, y in ((i, j), (j, i)))
            if l >= TWICE:
                out.append((l, f"{l:.0f} km: {road_name(g.roads[j])} | {road_name(g.roads[i])}", j, i))
        q, t, own = lines[i]
        seen = Counter(frozenset((tuple(a), tuple(b))) for a, b in zip(g.roads[i]['p'], g.roads[i]['p'][1:]))
        back = np.array([seen[k] == 1 and any(abs(t[m] - t[n]) > 6 * SAME for m in ms) for n, (k, ms) in enumerate(zip(own, trees[i].query_ball_point(trees[i].data, SAME)))])
        l = longest(back, t)[0]
        if l >= TWICE:
            out.append((l, f"{l:.0f} km: {road_name(g.roads[i])} lies beside itself", i, i))
    return sorted(out, reverse=True)


def cross(p, q):
    """the points where the line p crosses the line q: (number of the point of p before it, point)"""
    out, Q = [], np.asarray(q, float)
    for i, (a, b) in enumerate(zip(p, p[1:])):
        x = (Q[:, 0] - a[0] + 540) % 360 - 180
        A, d = np.stack([x, Q[:, 1] - a[1]], 1), np.array([(b[0] - a[0] + 540) % 360 - 180, b[1] - a[1]])
        A, E = A[:-1], np.diff(A, axis=0)
        with np.errstate(all='ignore'):
            den = d[0] * E[:, 1] - d[1] * E[:, 0]
            t, s = (A[:, 0] * E[:, 1] - A[:, 1] * E[:, 0]) / den, (A[:, 0] * d[1] - A[:, 1] * d[0]) / den
        out += [(i, (a[0] + d[0] * t[k], a[1] + d[1] * t[k])) for k in np.where((den != 0) & (t >= 0) & (t < 1) & (s >= 0) & (s < 1) & (np.abs(E[:, 0]) < 20))[0]]
    return out


def judge_crossings(g):
    """cart roads that cross the same wide river two times between two stops, so one bank was enough"""
    out = {}
    for title, line in legs(g):
        for n, q in g.wide:
            c = cross(line, q) if q[:, 1].min() < max(p[1] for p in line) and q[:, 1].max() > min(p[1] for p in line) else []
            if len(c) > 1:
                out.setdefault(tuple(coord(x) for _, x in c), f"{title}: {', '.join(coord(x) for _, x in c)}")
    return list(out.values())


def judge_neighbours(g):
    """cart roads that run side by side for a long way: (km, text)"""
    lines = [(road_name(r), *dense(r['p'])) for r in g.roads if r['k'] == 'r']
    trees, out = [cKDTree(xyz(q)) for _, q, _ in lines], []
    for i, (n, q, t) in enumerate(lines):
        for j in range(i):
            d = nearest(xyz(q), trees[j], 90.)
            l, a, b = longest((d > 4) & (d < CLOSE), t)
            if l > ALONG:
                k = (t >= a) & (t <= b)
                out.append((l, f'{l:.0f} km, about {d[k].mean():.0f} km from each other, near {coord(q[k][k.sum() // 2])}: {lines[j][0]} | {n}'))
    return sorted(out, reverse=True)


def judge_villages(g):
    """the findings about all villages and camps: (bad, kind of finding, number of the village, text)"""
    u, out = xyz(g.villages), []
    line = lambda kinds: cKDTree(np.concatenate([xyz(dense(r['p'], 2.)[0]) for r in g.roads if r['k'] in kinds]))
    carts, ways = nearest(u, line('r'), 5000.), nearest(u, line('rwombcfps'), 5000.)
    path = nearest(u, cKDTree(np.concatenate([xyz(dense(p, 2.)[0]) for p in g.paths])), 5000.)
    town = nearest(u, xyz([g.at(n) for n in g.places]), 5000.)
    water, river, ground = nearest(u, np.concatenate([g.water, g.cells([LAND['the Mere']])])), nearest(u, g.rivers), g.ground(g.villages)
    wells = nearest(u, g.cells([LAND['Mirova']]))    # the villages at Mirova drink from small wells and from the two rivers
    feeds = {k: np.minimum(nearest(u, g.cells([LAND[n] for n in names])), river if mud else 400.) for k, (names, mud, _) in FEEDS.items()}
    for i, k in enumerate(g.kinds):
        say = lambda bad, kind, text='': out.append((bad, kind, i, f"{VILLAGE[k]}, {coord(g.villages[i])}{': ' * bool(text)}{text}"))
        if k in (0, 11, 12, 17, 18):
            if ways[i] > SAME:
                say(True, 'An inn, an outpost or a bridge without a road', f'{ways[i]:.0f} km away')
            continue
        if k in (3, 13):    # nobody lives there
            continue
        if ground[i] in WATER and k != 8 or ground[i] in BARE:
            say(True, 'It stands on ground where nobody can live', list(LAND)[ground[i]])
        if k in (9, 10):    # the Sorenai hide their wells and their paths
            continue
        if carts[i] < BESIDE and k not in (7, 15, 16) and town[i] > BESIDE:
            say(True, 'It stands on a road', f'{carts[i]:.0f} km')
        if min(path[i], ways[i], town[i]) > JOINED and k not in (6, 7, 8):    # hunters move, miners use ropes, and stilt villages use rafts
            say(True, 'No path comes here', f'the next one is {min(path[i], ways[i]):.0f} km away')
        if carts[i] > REMOTE and k in (1, 2, 4, 5):
            say(False, 'Very far from a road', f'{carts[i]:.0f} km')
        if k in (1, 2, 4, 5, 6) and not (k == 2 and wells[i] < 60) and water[i] > (BROOK if ground[i] in DRY else STREAM):
            say(ground[i] in DRY, 'No water' if ground[i] in DRY else 'No river near, so it needs a brook or a spring', f"{water[i]:.0f} km to a river or a lake, on {list(LAND)[ground[i]]}")
        if k in FEEDS and feeds[k][i] > (2 * FOOD if k in (2, 10) else FOOD):
            say(True, 'No food', FEEDS[k][2])
    return out


def judge_paths(g):
    """the findings about the footpaths: (kind of finding, number of the path, text)"""
    ends = xyz([p[e] for p in g.paths for e in (0, -1)])
    roads = cKDTree(np.concatenate([xyz(dense(r['p'], 2.)[0]) for r in g.roads]))
    land = cKDTree(np.concatenate([xyz(dense(r['p'], 2.)[0]) for r in g.roads if r['k'] != 'b']))    # a path can follow a river with boats
    lines = [dense(p, 2.) for p in g.paths]
    pts, owner = np.concatenate([xyz(q) for q, _ in lines]), np.repeat(np.arange(len(lines)), [len(q) for q, _ in lines])
    tree, out = cKDTree(pts), []
    homes = nearest(ends, np.concatenate([xyz(g.villages), xyz([g.at(n) for n in g.places])]), 50.)
    goal = np.minimum(homes, nearest(ends, roads, 50.))
    # which paths join, also through a road
    join = [(k // 2, owner[m]) for k, ms in enumerate(tree.query_ball_point(ends, JOINED)) for m in ms] + [(k // 2, len(lines)) for k in np.where(nearest(ends, roads, 50.) < JOINED + 1)[0]]
    _, group = connected_components(csr_matrix((np.ones(len(join)), np.array(join).T), shape=(len(lines) + 1,) * 2), directed=False)
    open_roads = [(np.array(r['p']), r) for r in g.roads if r['k'] in 'rwomcfp']
    hidden = nearest(ends, np.concatenate([xyz(g.villages[np.isin(g.kinds, (9, 10))]), xyz([g.at(n) for n, p in g.places.items() if p['t'] in ('clan', 'soren')])]), 50.) < JOINED
    for i, (q, t) in enumerate(lines):
        u, text = xyz(q), f'{coord(q[0])} to {coord(q[-1])}, {t[-1]:.0f} km'
        near = nearest(u, land, 50.)
        if longest(near < SAME, t)[0] >= max(20, .6 * t[-1]):
            out.append(('It copies a road', i, text))
        elif longest(near < PARALLEL, t)[0] >= max(30, .6 * t[-1]):
            out.append(('It runs beside a road', i, text))
        for l, r in open_roads if near.min() < JOINED and not hidden[2 * i:2 * i + 2].any() else ():   # the Sorenai cross a cart road where nobody sees them
            if l[:, 1].min() - .1 < q[:, 1].max() and l[:, 1].max() + .1 > q[:, 1].min() and any(min(km(x, q[0]), km(x, q[-1])) > JOINED + 1 for _, x in cross(g.paths[i], l)):
                out.append(('It crosses a road', i, f'{text}: {road_name(r)}'))
        if group[i] != group[-1]:
            out.append(('It has no link to a road', i, text))
        # points of other paths beside this one
        others = np.array([any(owner[k] < i for k in ks) for ks in tree.query_ball_point(u, 2.5)])
        if longest(others, t)[0] >= max(20, .6 * t[-1]):
            out.append(('It copies another path', i, text))
        for e in (0, 1):
            if goal[2 * i + e] > JOINED and not any(owner[k] != i for k in tree.query_ball_point(ends[2 * i + e], JOINED)):
                out.append(('It ends in the wild', i, text))
        if np.isin(g.ground(q[2:-2]), WATER).sum() * 2 > 10:
            out.append(('It goes over open water', i, text))
        if t[-1] > 40 and t[-1] > AROUND * km_straight(q[0], q[-1]):
            out.append(('It goes around too much', i, text))
    return out


class Land:
    """what the land gives to a city at any point. It reads no road and no wiki page"""
    def __init__(self, g):
        self.g, self.cell = g, DEG * 360 / g.W
        soil = np.array([SOIL.get(n, 0) for n in LAND] + [0] * 9)
        y, x = np.mgrid[0:g.H, 0:g.W]
        self.cells = cKDTree(xyz(np.stack([(x.ravel() + .5) * 360 / g.W - 180, 90 - (y.ravel() + .5) * 180 / g.H], 1)))
        self.soil = soil[g.land.ravel()]
        # the share of woods in blocks of about 20 km, or a search of 100 km takes too long for each cell of the globe
        self.woods = painted_woods().reshape(512, 4, 1024, 4).mean((1, 3)).ravel()
        wy, wx = np.mgrid[0:512, 0:1024]
        self.wood_cells = cKDTree(xyz(np.stack([(wx.ravel() + .5) * 360 / 1024 - 180, 90 - (wy.ravel() + .5) * 180 / 512], 1)))
        rows = [r for r in json.loads((HERE / 'build/rivers.json').read_text()) if len(r[0]) > 1]
        lines = [np.stack([(q[:, 0] + .5) * 360 / 4096 - 180, 90 - (q[:, 1] + .5) * 180 / 2048], 1)
                 for q in (np.array(r[0], float) for r in rows)]
        lines = [dense(q)[0] for q in lines]
        points = np.concatenate(lines)
        self.river = np.repeat(np.arange(len(lines)), [len(q) for q in lines])
        self.rivers = cKDTree(xyz(points))
        # the banks where fields can lie: km of river and of lake shore, less on poor ground
        lake = self.edge(['a lake'], outside=True)
        self.banks = cKDTree(np.concatenate([xyz(points), lake[0]]))
        self.bank = np.r_[soil[g.ground(points)] * 5, soil[g.land[lake[1], lake[2]]] * self.cell]
        # fish: the shore of the Mere with its mud, of Mirova and of the lakes
        mere, mirova, lakes = (self.edge(k)[0] for k in (['the Mere', 'mud flats'], ['Mirova'], ['a lake']))
        self.fish = [(cKDTree(mere), 1), (cKDTree(lakes), .5), (cKDTree(mirova), .5)]
        label = ndimage.label(g.land == LAND['a lake'])[0]
        large = np.where((label > 0) & (np.bincount(label.ravel())[label] >= 60))
        self.harbour = cKDTree(np.concatenate([mere, mirova, self.at_cells(*large)]))
        self.fresh = cKDTree(np.concatenate([g.water, g.cells([LAND['the Mere'], LAND['mud flats']])]))
        ends = xyz(np.array([q[e] for q in lines for e in (0, -1)]))
        still = cKDTree(np.concatenate([mere, mirova, lakes]))
        self.mouths = cKDTree(ends[still.query(ends)[0] <= 25])
        self.wide = cKDTree(np.concatenate([xyz(q) for _, q in g.wide]))
        self.danger = cKDTree(g.cells(DANGER + [LAND['ice']]))
        still = np.isin(g.land, WATER + [LAND['mud flats']])
        self.moat = cKDTree(np.concatenate([xyz(points), self.at_cells(*np.where(still))]))
        self.boats([q[np.linspace(*r[1], len(q)) >= BOATS] for q, r in zip(lines, rows)])
        self.find_ore(np.stack([x.ravel(), y.ravel()], 1))

    def find_ore(self, cells):
        """the ground with ore. Hard metal lies in the rims of the two old craters, and soft metal in the old shield, in the folded mountains
        and in volcanic rock. Steep ground shows more of it"""
        g, u = self.g, self.cells.data
        band = np.where(np.abs(90 - (cells[:, 1] + .5) * 180 / g.H) < 60)[0]
        def near(kinds, half, rim=0):
            far = cKDTree(g.cells([LAND[n] for n in kinds])).query(u[band], distance_upper_bound=700)[0]
            return 1 / (1 + (np.abs(np.minimum(far, 9000) - rim) / half) ** 4)
        hard = np.maximum(near(['the Mere', 'mud flats'], 300, 280), near(['Mirova'], 90))
        soft = np.maximum.reduce([1.7 * near(['old shield'], 30), near(['high range'], 200), near(['fold hills'], 30),
                                  near(['lava', 'volcanoes', 'lava tableland'], 80), .7 * near(['rift highland'], 80)])
        high, low = (f(g.h, 3, mode='wrap').ravel()[band].astype(float) for f in (ndimage.maximum_filter, ndimage.minimum_filter))
        ore = np.minimum(1, (high - low) / STEEP_ROCK) * np.maximum(hard, SOFT * np.minimum(1.3, soft))
        ore[cKDTree(u[band]).query(xyz(KNOWN_ORE))[1]] = 1
        ok = (ore > .12) & ~np.isin(g.land.ravel()[band], WATER + DANGER + [LAND['ice'], LAND['mud flats']])
        self.ore, self.ore_value = cKDTree(u[band][ok]), ore[ok]

    def metal(self, u):
        """the metal near each point, from 0 to 1"""
        far = self.ore.query_ball_point(u, 120)
        return np.array([(self.ore_value[k] / (1 + (np.linalg.norm(self.ore.data[k] - x, axis=1) / CARRY) ** 4)).max() if k else 0. for x, k in zip(u, far)])

    def boats(self, rivers):
        """join the waters that a boat can cross: the wide enough rivers, and each still water that they reach"""
        rivers = [q for q in rivers if len(q) > 1]
        points = xyz(np.concatenate(rivers))
        of = np.repeat(np.arange(len(rivers)), [len(q) for q in rivers])
        self.sails = cKDTree(points)
        label = ndimage.label(self.g.land == LAND['a lake'])[0]
        label[np.isin(self.g.land, [LAND['the Mere'], LAND['mud flats']])] = label.max() + 1
        label[self.g.land == LAND['Mirova']] = label.max() + 1
        y, x = np.nonzero(label)
        self.stills, still = cKDTree(self.at_cells(y, x)), len(rivers) + label[y, x]
        ends = xyz(np.array([q[e] for q in rivers for e in (0, -1)]))
        links = [(i // 2, of[j]) for i, near in enumerate(self.sails.query_ball_point(ends, 10)) for j in near]
        links += [(i, still[j]) for i, near in zip(of, self.stills.query_ball_point(points, 15)) for j in near]
        a, b = np.array(links).T
        size = len(rivers) + label.max() + 1
        group = connected_components(csr_matrix((np.ones(len(a)), (a, b)), shape=(size, size)), directed=False)[1]
        self.sail_group, self.still_group = group[of], group[still]

    def waters(self, u):
        """for each point, the waters that a boat can leave from there"""
        return [set(self.sail_group[a].tolist()) | set(self.still_group[b].tolist())
                for a, b in zip(self.sails.query_ball_point(u, 10), self.stills.query_ball_point(u, 15))]

    def at_cells(self, y, x):
        return xyz(np.stack([(x + .5) * 360 / self.g.W - 180, 90 - (y + .5) * 180 / self.g.H], 1))

    def edge(self, kinds, outside=False):
        """the cells along the shore of this water, on the land beside it or in the water: (points, rows, columns)"""
        water = np.isin(self.g.land, [LAND[n] for n in kinds])
        y, x = np.where(ndimage.binary_dilation(water) & ~water if outside else water & ndimage.binary_dilation(~water))
        return self.at_cells(y, x), y, x

    def look(self, points, others=None):
        """what each point has, and its score. others: the towns to trade with by boat, by default each town"""
        u = xyz(points)
        within = lambda tree, far: tree.query_ball_point(u, far)
        towns = xyz(others or [self.g.at(n) for n, p in self.g.places.items() if p['t'] in TOWNS])
        docks = self.waters(towns)
        dock_ids, dock_offsets = packed_groups(docks)
        # precompute hardness array for terrain accessibility
        if not hasattr(self, '_hard'):
            self._hard = HARD[self.g.land.ravel()]
            # fresh water: rivers + lakes (not the Mere or Mirova which are salt)
            self._fresh = cKDTree(np.concatenate([self.g.rivers, self.g.cells([LAND['a lake']])]))
            self._salt = cKDTree(np.concatenate([self.g.cells(SALT_WATER)]))
        hard_values = self._hard
        # dryness severity: 0 = not dry, 1 = extremely dry
        lands_at_points = self.g.ground(np.asarray(points, float))
        dry = np.array([DRY_SEVERITY.get(l, 0) for l in lands_at_points])
        river_i, river_o = packed_neighbors(within(self.rivers, 10))
        soil_i, soil_o = packed_neighbors(within(self.cells, 50))
        bank_i, bank_o = packed_neighbors(within(self.banks, 50))
        access_i, access_o = packed_neighbors(within(self.cells, ACCESS_RADIUS))
        gradient_i, gradient_o = packed_neighbors(within(self.cells, GRADIENT_RADIUS))
        moat_i, moat_o = packed_neighbors(within(self.moat, MOAT))
        field_i, field_o = packed_neighbors(within(self.cells, FIELD_RADIUS))
        field_values, field_offsets = _field_values(
            self.soil, self.g.land.ravel(), field_i, field_o,
            np.isin(np.arange(len(LAND) + 9), WATER + DANGER + [LAND['ice']]))
        field_cap = np.array([field_values[field_offsets[i]:field_offsets[i + 1]].sum() * self.cell
                              for i in range(len(u))])
        terrain_i, terrain_o = packed_neighbors(within(self.cells, 20))
        terrain_def = _terrain_defense_values(u, self.cells.data, self.g.h.ravel(), terrain_i, terrain_o)
        point_ids, point_offsets = packed_groups(self.waters(u))
        fish = sum(w * np.array([len(c) for c in within(tree, 25)]) for tree, w in self.fish) * self.cell
        f = dict(soil=_neighbor_mean(self.soil, soil_i, soil_o, np.inf),
                 fields=_neighbor_sum(self.bank, bank_i, bank_o),
                 fish=fish,
                 water=self.fresh.query(u)[0],
                 meet=_neighbor_unique_count(self.river, river_i, river_o) > 1,
                 mouth=self.mouths.query(u)[0] <= 12,
                 shore=self.harbour.query(u)[0] <= 15,
                 wide=self.wide.query(u)[0] <= 12,
                 metal=self.metal(u),
                 defense=_water_defense(u, self.moat.data, moat_i, moat_o),
                 trade=_trade_counts(u, towns, point_ids, point_offsets, dock_ids, dock_offsets, APART),
                 dry=dry,
                 # NEW: terrain accessibility — average HARD within 50 km, excluding water (lower is better)
                 access=_neighbor_mean(hard_values, access_i, access_o, 40),
                 # NEW: elevation gradient — height std dev within 30 km (lower is flatter)
                 gradient=_neighbor_std(self.g.h.ravel(), gradient_i, gradient_o),
                 # NEW: water quality — distance to fresh water (rivers+lakes)
                 fresh_dist=self._fresh.query(u)[0],
                 # NEW: terrain defense — elevation above surroundings within 20 km
                 terrain_def=terrain_def,
                 # NEW: field potential — soil quality × usable land area within 50 km
                 field_cap=field_cap,
                 # elevation of the candidate points
                 elevation=self.g.height(np.asarray(points, float)),
                 # river gradient: distance to source vs mouth (for cities on rivers)
                 river_source_dist=self.g.river_sources.query(u)[0] if self.g.river_sources is not None else np.full(len(u), 9999),
                 river_mouth_dist=self.mouths.query(u)[0])
        # river gradient: -1 (upstream/source) to +1 (downstream/mouth). Only applies to cities on rivers.
        # Flow strength: wide rivers have stronger flow, so the effect is larger.
        on_river = f['water'] <= 15  # within 15km of water
        flow_strength = np.where(f['wide'], 1.0, 0.5)  # wide rivers = stronger flow
        f['river_grad'] = np.where(on_river,
                                    np.clip((f['river_source_dist'] - f['river_mouth_dist']) / 100, -1, 1) * flow_strength,
                                    0)
        # fields count up to 500 km of bank, fish up to 30 km of shore, trade up to 3 towns. Water counts in full at 7 km,
        # and not at all at 20. Dry ground is penalized. New parameters add nuance.
        f['woods'] = _neighbor_mean(self.woods, *packed_neighbors(within(self.wood_cells, WOOD_RADIUS)), np.inf)
        f['score'] = (3 * np.minimum(1, f['soil']) + np.minimum(4, f['fields'] / 125) + np.minimum(2, f['fish'] / 15) +
                      np.clip((20 - f['water']) / 13, 0, 1) + .5 * f['meet'] + f['mouth'] + 2 * f['shore'] + .5 * f['wide'] +
                      f['defense'] + METAL * f['metal'] + np.minimum(3, f['trade']) / 6 - .5 * f['dry'] +
                      # BONUS: woods for fire near the town: in full from 5% of the land within WOOD_RADIUS
                      .5 * np.clip(f['woods'] / .05, 0, 1) +
                      # BONUS: terrain accessibility: easier terrain = higher score (0 to 1)
                      1.0 * np.clip((3 - f['access']) / 2, 0, 1) +
                      # BONUS: elevation gradient: flatter is better (0 to 1)
                      .5 * np.clip(1 - f['gradient'] / 200, 0, 1) +
                      # BONUS: terrain defense: elevated positions (0 to 1)
                      .5 * np.clip(f['terrain_def'] / DEFENSE_ELEV, 0, 1) +
                      # BONUS: field potential: soil × area, normalized (0 to 1)
                      .5 * np.clip(f['field_cap'] / 1000, 0, 1) +
                      # BONUS/PENALTY: river gradient: downstream = bonus, upstream = penalty (scaled by flow strength)
                      .2 * f['river_grad'] +
                      # PENALTY: steep terrain (gradient > 100m)
                      -.5 * np.clip((f['gradient'] - 100) / 100, 0, 1) +
                      # PENALTY: hard terrain (access > 2.0)
                      -.5 * np.clip((f['access'] - 2) / 1, 0, 1) +
                      # PENALTY: far from fresh water (> 50 km)
                      -.5 * np.clip((f['fresh_dist'] - 50) / 50, 0, 1) +
                      # PENALTY: poor soil (< 0.3 average)
                      -.5 * np.clip((0.3 - f['soil']) / 0.3, 0, 1) +
                      # PENALTY: extreme elevation (> 1500m for non-mine/fort cities)
                      -.5 * np.clip((f['elevation'] - 1500) / 500, 0, 1))
        # normalize to 0-10 scale (raw range is approximately -3 to 18)
        f['score_10'] = np.clip((f['score'] + 3) / 21 * 10, 0, 10)
        return [{k: v[i].item() for k, v in f.items()} for i in range(len(u))]

    def site(self, at, others):
        """the point at, and the best spots around it: (today, [(point, km, what it has)]).
        A spot does not come much closer to another town than at does"""
        g = self.g
        lat, lon = np.mgrid[-2.7:2.71:.06, -2.7:2.71:.06]
        points = np.stack([(at[0] + lon.ravel() / math.cos(math.radians(at[1])) + 180) % 360 - 180, at[1] + lat.ravel()], 1)
        u, here = xyz(points), xyz([at])
        far = arc(np.linalg.norm(u - here, axis=1))
        ground = g.ground(points)
        ban = WATER + DANGER + [LAND['ice']] + ([] if g.ground(at)[0] == LAND['mud flats'] else [LAND['mud flats']])
        ok = (far <= AROUND_SITE) & ~np.isin(ground, ban)
        if arc(self.danger.query(here)[0])[0] > 30:
            ok &= arc(self.danger.query(u)[0]) > 30
        if others:
            towns = cKDTree(xyz(others))
            keep = min(AROUND_SITE, .85 * arc(towns.query(here)[0])[0])
            ok &= arc(towns.query(u)[0]) >= keep
        points, u, far = points[ok], u[ok], far[ok]
        has, spots = self.look(points, others), []
        for i in sorted(range(len(has)), key=lambda i: (-round(has[i]['score_10'], 1), far[i])):
            if all(np.linalg.norm(u[i] - u[j]) >= APART for j in spots):
                spots.append(i)
            if len(spots) == SPOTS:
                break
        return self.look([at], others)[0], [(tuple(points[i]), far[i], has[i]) for i in spots]


def other_towns(g, at, name=None):
    """each town but the one that stands at this point"""
    return [g.at(n) for n, p in g.places.items() if p['t'] in TOWNS and n != name and km(g.at(n), at) > 5]


def describe(has):
    what = [f"water {has['water']:.0f} km", f"fields {has['fields']:.0f} km of bank", f"good ground {has['soil']:.0%}"]
    what += ['fish'] * (has['fish'] >= 15) + ['rivers meet'] * has['meet'] + ['river mouth'] * has['mouth']
    extra = ['shore'] * has['shore'] + ['wide river'] * has['wide'] + ['water around it'] * (has['defense'] > 0)
    extra += [f"boats to {has['trade']} towns"] * (has['trade'] > 0)
    extra += [f"metal {has['metal']:.1f}"] * (has['metal'] >= .4)
    extra += ['dry'] * (0 < has['dry'] <= .3) + ['very dry'] * (.3 < has['dry'] <= .7) + ['extremely dry'] * (has['dry'] > .7)
    extra += ['easy going'] * (has['access'] < 1.5) + ['flat'] * (has['gradient'] < 50)
    extra += ['high ground'] * (has['terrain_def'] > DEFENSE_ELEV) + ['rich fields'] * (has['field_cap'] > 500)
    extra += ['fresh water'] * (has['fresh_dist'] < 10) + ['woods'] * (has['woods'] >= .05)
    # penalties
    extra += ['steep'] * (has['gradient'] > 100) + ['hard going'] * (has['access'] > 2)
    extra += ['far from fresh water'] * (has['fresh_dist'] > 50) + ['poor soil'] * (has['soil'] < 0.3)
    extra += ['too high'] * (has['elevation'] > 1500)
    # river gradient
    extra += ['downstream'] * (has['river_grad'] > 0.3) + ['upstream'] * (has['river_grad'] < -0.3)
    return f"score {has['score_10']:.1f}/10: " + ', '.join(what + extra)


def show_site(args):
    g = Globe()
    parts = [re.fullmatch(r'([\d.]+)([NSEW])', a.upper()) for a in args]
    if len(args) == 2 and all(parts) and {p[2] in 'NS' for p in parts} == {True, False}:
        value = {p[2] in 'NS': float(p[1]) * (-1 if p[2] in 'SW' else 1) for p in parts}
        name, at = None, (value[False], value[True])
    elif len(args) == 1 and args[0] in g.places:
        name, at = args[0], g.at(args[0])
    else:
        sys.exit(__doc__)
    today, spots = Land(g).site(at, other_towns(g, at, name))
    print(f"{name or 'The point'}, {coord(at)}: {describe(today)}")
    print(f'The best spots within {AROUND_SITE} km, by the land only:')
    for i, (point, far, has) in enumerate(spots, 1):
        print(f'  {i}. {coord(point)}, {far:.0f} km away: {describe(has)}')


def km_straight(a, b):
    return float(arc(np.linalg.norm(xyz([a]) - xyz([b]))))


def coord(p):
    return f"{abs(p[0]):.1f} {'E' if p[0] > 0 else 'W'} {abs(p[1]):.1f} {'N' if p[1] > 0 else 'S'}"


def show(title, say, out):
    if out is None:
        print(f'{title}: NOT JUDGED')
    else:
        print(f"{title}: {'DOES NOT MAKE SENSE' if any(b for b, _ in out) else 'LOOK AT IT' if out else 'MAKES SENSE'}")
    for bad, text in out or []:
        print(f"  {'!' if bad else '?'} {text}.")
    for text in say:
        print(f'    {text}.')


def show_groups(found):
    """found: (kind of finding, text)"""
    for kind, n in Counter(k for k, _ in found).most_common():
        print(f'{kind}: {n}')
        for k, text in found:
            if k == kind:
                print(f'    {text}')


def legs(g):
    """each cart road from stop to stop: (title, line)"""
    for r in g.roads:
        if r['k'] == 'r':
            ks = [0]
            for n in r['v']:
                if n in g.places:
                    k = min(range(len(r['p'])), key=lambda i: km(r['p'][i], g.at(n)))
                    if km(r['p'][k], g.at(n)) < 40 and k > ks[-1] + 1:
                        ks.append(k)
            names = [r['a'], *[n for n in r['v'] if n in g.places], r['b']]
            ks.append(len(r['p']) - 1)
            for i, (a, b) in enumerate(zip(ks, ks[1:])):
                if b - a > 1:
                    yield f"{r['n'] or 'Road without a name'}, {names[i]} to {names[i + 1]}" if len(ks) == len(names) else f'{road_name(r)}, part {i + 1}', r['p'][a:b + 1]


def check_all(what):
    g = Globe()
    if what == 'towns':
        for n, p in g.places.items():
            if p['t'] in TOWNS:
                say, out = judge_place(g, n)
                if out:
                    show(n, say, out)
        near = sorted((km_straight(g.at(a), g.at(b)), a, b) for a in g.places for b in g.places if a < b and {g.places[a]['t'], g.places[b]['t']} <= set(TOWNS))
        for d, a, b in near:
            if d < TOGETHER:
                print(f'  ? {a} and {b} are only {d:.0f} km from each other.')
    if what == 'missing':
        why, new = judge_missing(g)
        for k, n in why.most_common():
            print(f'No road: {k}: {n}')
        print(f'Is a road missing? {len(new)}')
        for text, p in new:
            print(f'  ? {text}.')
    if what == 'roads':
        for title, line in legs(g):
            say, out = judge_road(g, line)
            if out:
                show(title, say, out)
        found = judge_doubles(g)
        print(f'Roads on top of each other: {len(found)}')
        for _, text, _, _ in found:
            print(f'  ! {text}')
        found = judge_crossings(g)
        print(f'Roads that cross the same wide river two times: {len(found)}')
        for text in found:
            print(f'  ? {text}')
        found = judge_neighbours(g)
        print(f'Roads side by side: {len(found)}')
        for _, text in found:
            print(f'  ? {text}')
    if what == 'villages':
        show_groups([(f"{'!' if bad else '?'} {kind}", text) for bad, kind, _, text in judge_villages(g)])
    if what == 'paths':
        show_groups([(f'! {kind}', text) for kind, _, text in judge_paths(g)])


def main(names):
    if names[:1] == ['site']:
        return show_site(names[1:])
    if len(names) not in (1, 2) or len(set(names)) < len(names):
        sys.exit(__doc__)
    if names[0] in ('towns', 'missing', 'roads', 'villages', 'paths'):
        return check_all(names[0])
    g = Globe()
    for n in names:
        if n not in g.places:
            sys.exit(f'The globe has no place with the name {n}.')
    if len(names) == 1:
        return show(names[0], *judge_place(g, names[0]))
    a, b = names
    roads = list(g.between(a, b))
    for r, m, n, line in roads:
        title = f"{r['n'] or 'Road without a name'}, {m} to {n}"
        if r['k'] == 'r':
            show(title, *judge_road(g, line))
        else:
            show(title, [f"It is {KINDS[r['k']]}, {g.measure(line)['km']:.0f} km", 'The limits are for cart roads'], None)
    if not roads:
        l, d = km_straight(g.at(a), g.at(b)), g.travel(a)[b]
        print(f"No road goes from {a} to {b} without another town as its end. Straight line {l:.0f} km, " +
              ('and no way on the roads.' if d == math.inf else f'on the roads {d:.0f} km, {d / l:.1f} times as long.'))


if __name__ == '__main__':
    main(sys.argv[1:])
