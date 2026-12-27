"""Says if the position of a place, or of a road between two places, makes sense.

    python globe/check.py Colsass
    python globe/check.py Campouvre Maigel

It measures the globe in page/ and build/rivers.json, and changes nothing. It needs numpy and Pillow.
A finding is a reason to look at the map and the wiki, not a decision: Nico decides what is true."""
import heapq, json, math, re, sys
from pathlib import Path
import numpy as np
from PIL import Image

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


def xyz(q):
    q = np.asarray(q, float).reshape(-1, np.shape(q)[-1])
    x, y = np.radians(q[:, 0]), np.radians(q[:, 1])
    return np.stack([np.cos(y) * np.cos(x), np.cos(y) * np.sin(x), np.sin(y)], 1) * R


def arc(d):
    return 2 * R * np.arcsin(np.minimum(1, np.asarray(d) / 2 / R))


def km(a, b):
    return DEG * math.hypot(((a[0] - b[0] + 540) % 360 - 180) * math.cos(math.radians((a[1] + b[1]) / 2)), a[1] - b[1])


def nearest(a, b, far=400.):
    """km from each point of a to the nearest point of b, or far"""
    out = np.full(len(a), far)
    for i in range(0, len(a), 40):
        u = a[i:i + 40]
        m = u.mean(0)
        c = b[np.linalg.norm(b - m, axis=1) < np.linalg.norm(u - m, axis=1).max() + far]
        if len(c):
            out[i:i + 40] = np.minimum(far, np.linalg.norm(u[:, None] - c[None], axis=2).min(1))
    return out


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
        text = (Path(root) / 'page/data.js').read_text(encoding='utf-8')
        part = lambda k: json.loads(re.search(rf'const {k}=(.*?);\n', text, re.S)[1])
        self.places = {p['n']: p for p in part('PLACES')}
        self.roads = part('ROADS')
        v = np.array(part('VILLAGES'), float)
        self.homes = xyz(v[np.isin(v[:, 2], HOMES)][:, :2] / 20)
        self.fed = np.concatenate([self.homes, xyz([self.at(n) for n in self.places])])   # where a traveller can buy food
        im = np.asarray(Image.open(Path(root) / 'page/height.png')).astype(int)
        self.h, self.land = im[..., 0] * 256. + im[..., 1] - 4000, im[..., 2] >> 3
        self.H, self.W = self.h.shape
        lines = [np.array(r[0], float) for r in json.loads((Path(root) / 'build/rivers.json').read_text())]
        q = np.concatenate(lines)
        self.rivers = xyz(np.stack([(q[:, 0] + .5) * 360 / 4096 - 180, 90 - (q[:, 1] + .5) * 180 / 2048], 1))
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

    def measure(self, line):
        q, t = dense(line)
        u, h, land = xyz(q), self.height(q), self.ground(q)
        up, steep, i = ridge(h, t)
        a, b = q[max(0, i - 2)], q[min(len(q) - 1, i + 2)]
        flat = math.cos(math.radians(q[i, 1]))
        dx, dy = ((b[0] - a[0] + 540) % 360 - 180) * flat, b[1] - a[1]
        side = np.array([-dy / flat, dx]) / math.hypot(dx, dy) * 20 / DEG   # 20 km to the left of the road
        crest = h[i] - self.height(np.array([q[i] + side, q[i] - side])).max() > CREST
        return dict(km=t[-1], hungry=longest(nearest(u, self.fed) > NEAR, t), dry=longest(nearest(u, self.water) > NEAR, t),
                    villages=int((nearest(self.homes, u, NEAR) < NEAR).sum()), ridge=up, steep=steep, crest=crest, where=t[i], summit=h[i], up=np.diff(h).clip(0).sum(), top=h.max(),
                    crevices=np.mean(land == LAND['crevices']), wet=np.isin(land[3:-3], WATER).sum() * 5)

    def best(self, a, b, margin=20):
        """the easiest way from a to b on the cells of height.png (10 km). Villages, water and low ground make it easy"""
        W, H = self.W, self.H
        cell = lambda q: (int((90 - q[1]) * H / 180), int((q[0] + 180) * W / 360))
        (sy, sx), (ey, ex) = cell(a), cell(b)
        ex = sx + (ex - sx + W // 2) % W - W // 2
        y0, y1 = max(0, min(sy, ey) - margin), min(H - 1, max(sy, ey) + margin)
        wide = int(margin / max(.2, math.cos(math.radians(90 - (y0 + y1) * 90 / H))))
        x0 = min(sx, ex) - wide
        Y, X = np.mgrid[y0:y1 + 1, x0:max(sx, ex) + wide + 1]
        NY, NX = Y.shape
        u = xyz(np.stack([(X.ravel() + .5) * 360 / W - 180, 90 - (Y.ravel() + .5) * 180 / H], 1))
        cost = HARD[self.land[Y, X % W]] * np.interp(nearest(u, self.fed, 60.), [15, 45], [.55, 1]).reshape(Y.shape)
        cost = (cost * np.interp(nearest(u, self.rivers, 60.), [12, 40], [.7, 1]).reshape(Y.shape)).tolist()
        h = self.h[Y, X % W].tolist()
        moves = [(i, j) for i in range(-2, 3) for j in range(-2, 3) if math.gcd(i, j) == 1]
        step = [[DEG * math.hypot(i * 180 / H, j * 360 / W * math.cos(math.radians(90 - (y0 + y + .5) * 180 / H))) for i, j in moves] for y in range(NY)]
        start, end = (sy - y0, sx - x0), (ey - y0, ex - x0)
        cheap, back, todo, done = {start: 0}, {}, [(0, start)], set()
        while todo:
            d, k = heapq.heappop(todo)
            if k in done:
                continue
            done.add(k)
            if k == end:
                break
            y, x = k
            for l, (i, j) in zip(step[y], moves):
                n = y + i, x + j
                if 0 <= n[0] < NY and 0 <= n[1] < NX and n not in done:
                    c = d + l * (cost[n[0]][n[1]] + cost[y][x]) / 2 + abs(h[n[0]][n[1]] - h[y][x]) / 12
                    if c < cheap.get(n, 1e18):
                        cheap[n], back[n] = c, k
                        heapq.heappush(todo, (c, n))
        way = [end]
        while way[-1] != start:
            way.append(back[way[-1]])
        way = np.array(way[::-1], float)
        p = np.stack([(way[:, 1] + x0 + .5) * 360 / W, 90 - (way[:, 0] + y0 + .5) * 180 / H], 1)
        for _ in range(2):
            p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
        p[:, 0] = p[:, 0] % 360 - 180
        return [tuple(a), *map(tuple, p[1:-1].round(2).tolist()), tuple(b)]

    def network(self):
        """the points of all roads that carry goods, and which points a traveller can go to next. Roads join where they are within 8 km"""
        if not hasattr(self, 'net'):
            pts, road, link = [], [], {}
            for i, r in enumerate(self.roads):
                if r['k'] in 'rwo':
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
            self.net = X, np.array(road), link
        return self.net

    def travel(self, name):
        """km on the roads from a place to each other place"""
        X, _, link = self.network()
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
        say.append('It goes through the crevices. The map cells are too large (10 km) to look for a better line there')
        return say, out or None
    up, (empty, a, b) = m['ridge'], m['hungry']
    climbs = up >= RIDGE and (m['steep'] >= STEEP or m['crest'])
    if empty < LONG and not climbs:
        return say, out
    line = g.best(line[0], line[-1])
    n = g.measure(line)
    near = n['km'] <= DETOUR * m['km']
    food = near and empty >= LONG and n['hungry'][0] <= BETTER * empty and n['villages'] >= m['villages'] + MORE and n['ridge'] < max(up, 300) + 200
    easy = near and climbs and n['ridge'] <= up - 250
    if food:
        out.append((True, f"No village for {empty:.0f} km, from km {a:.0f} to km {b:.0f}. Another line has {n['hungry'][0]:.0f} km at most"))
    if climbs:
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


def main(names):
    if len(names) not in (1, 2) or len(set(names)) < len(names):
        sys.exit(__doc__)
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
