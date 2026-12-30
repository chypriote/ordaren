"""Gives each town and city its people, fields, food and money, and counts the carts on the roads.

    python globe/town_numbers.py          writes base/first-day/places.csv, the roads without a name in base/first-day/roads.csv, and the carts of each road in base/land/roads.json
    python globe/town_numbers.py look     only shows the result

Run it again when a town or a road moves, comes or goes. The land, the fish and the traffic decide how large a place is. Old villages do not
count. Strongholds, islands, groves and the Sorenai keep the numbers that they have. It needs node, numpy, numba, scipy and Pillow."""
import csv, json, subprocess, sys
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
from scipy.stats import norm, rankdata
import check as c
import land as land_files

ROOT = c.HERE.parent
LISTS = ROOT / 'base/first-day'


def read(name):
    with open(LISTS / f'{name}.csv', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def group(name):
    """the names of the places in one group of groups-of-places.csv"""
    return tuple(r['place'] for r in read('groups-of-places') if r['group'] == name)


RULE = {r['name']: float(r['number']) for r in read('../rules/numbers')}
FARMS = {r['where'].lower(): r for r in read('villages-by-kind') if r['kind'] == 'Farm village'}
PEOPLE = {0: 9000, 1: 4000}                   # a normal great city and a normal city. The size stands in "z" of a place
TOWN = 1500
SPREAD = {1500: .33, 4000: .26, 9000: .23}    # how far the places of one size are from the normal one
KIND = ('farm', 'town', 'shore', 'stilt', 'mine')
WATCH = group('town of an order')
ALONE = ('Barlegne', 'Fincrev', 'Grassaut', 'Porsenza', 'Vosperse')      # their pages say how many people live there, and why
EATS = RULE['foodInADay'] * RULE['daysInAYear'] / 1000      # tons of grain that a person needs in a year
VILLAGE, FEWER, HECTARES = 500, .27, .5       # in a village every house farms. The larger a place is, the smaller the part that farms
# Tons from a hectare, after seed and losses: what a farm village eats and has left. In Medrenne a village also eats from the wood.
GRAIN = {r: round((int(v['people']) * EATS + int(v['grain_left_in_tons'])) / int(v['fields_in_hectares']), 3) for r, v in FARMS.items()} | dict(medrenne=.67)
NEAR, FAR = 7, 20                             # km to the fields: all people walk the first, and nobody the second
CATCH = 15                                    # tons of food from 1 km of shore within 25 km
TRIPS, CLOSE = .155, 60                       # carts for one person in a year. Places nearer than 60 km count as 60 km away
FOOT, FOOD = .6, 5                            # travellers for each cart, and one cart of food for so many other carts
HOUSE, GUARDS, COINS = 5, .02, 5              # each house sends one fighter
STORE = dict(fields=400, fish=150)            # days


def regions(names):
    code = "import {nearestRegions as f} from './names/regions.mjs';let t='';for await(const x of process.stdin)t+=x;console.log(JSON.stringify(JSON.parse(t).map(([longitude,latitude])=>f({longitude,latitude})[0].region)))"
    return np.array(json.loads(subprocess.run(['node', '--input-type=module', '-e', code], input=json.dumps(names), capture_output=True, text=True, check=True, cwd=ROOT).stdout))


def rank(v, mask):
    """where a place stands among the others: 0 in the middle, 1 or more for the best sixth"""
    out, i = np.zeros(len(v)), np.where(mask)[0]
    out[i] = norm.ppf((rankdata(v[i].round(6)) - .5) / len(i))
    return out


class Roads:
    """the ways for carts and boats as a net, with each place on it"""
    def __init__(self, g, names):
        node, edge, self.lines = {}, {}, []
        for r in g.roads:
            if r['k'] in 'rwo':
                k = [node.setdefault(tuple(q), len(node)) for q in r['p']]
                self.lines.append((r, k))
                edge.update({(min(a, b), max(a, b)): 0 for a, b in zip(k, k[1:]) if a != b})
        x, u = c.xyz(list(node)), c.xyz([g.at(n) for n in names])
        for a, b in edge:
            edge[a, b] = float(np.linalg.norm(x[a] - x[b]))
        tree, self.n = cKDTree(x), len(x)
        for a, b in tree.query_pairs(8):
            edge.setdefault((a, b), float(np.linalg.norm(x[a] - x[b])) + .5)
        for i, (d, j) in enumerate(zip(*tree.query(u, k=3))):
            edge.update({(int(m), self.n + i): float(l) + .2 for l, m in zip(d, j) if l < 20})
        self.e, self.w = np.array(list(edge)), np.array(list(edge.values()))
        self.id = {k: i for i, k in enumerate(edge)}
        m = self.m = self.n + len(names)
        net = csr_matrix((np.r_[self.w, self.w], (np.r_[self.e[:, 0], self.e[:, 1]], np.r_[self.e[:, 1], self.e[:, 0]])), shape=(m, m))
        lab = connected_components(net, directed=False)[1]
        self.live = np.where(lab[self.n:] == np.bincount(lab).argmax())[0]
        self.d, self.back = dijkstra(net, indices=self.n + self.live, return_predecessors=True)
        self.km = np.full((len(names),) * 2, np.inf)
        self.km[self.live] = self.d[:, self.n:]

    def carts(self, people):
        """the carts on each step of the net. Large places near each other trade the most, on the shortest way"""
        with np.errstate(divide='ignore'):
            k = np.where(np.isfinite(self.km) & (self.km > 0), np.maximum(self.km, CLOSE), np.inf) ** -2. * people
        s = k.sum(1)
        t = TRIPS * people[:, None] * k / np.where(s > 0, s, 1)[:, None]
        t, out = t + t.T, np.zeros(len(self.e))
        for a, i in enumerate(self.live):
            w, d = np.zeros(self.m), np.where(np.isfinite(self.d[a]), self.d[a], -1)
            w[self.n:] = np.where(d[self.n:] >= 0, t[i], 0)
            for v in np.argsort(-d):
                p = self.back[a][v]
                if w[v] and p >= 0:
                    out[self.id[min(p, v), max(p, v)]] += w[v]
                    w[p] += w[v]
        return out

    def mean(self, carts, nodes):
        e = [self.id[min(a, b), max(a, b)] for a, b in zip(nodes, nodes[1:]) if a != b]
        return float((carts[e] * self.w[e]).sum() / self.w[e].sum())


def land(g, names):
    """for each place: hectares that people can reach for fields, and tons of food from the water"""
    l, u = c.Land(g), c.xyz([g.at(n) for n in names])
    bad = np.isin(g.land.ravel(), c.WATER + c.DANGER + [c.LAND['ice'], c.LAND['mud flats']])
    field, fish = [], []
    for x in u:
        reach = lambda tree, j: np.clip((FAR - np.linalg.norm(tree.data[j] - x, axis=1)) / (FAR - NEAR), 0, 1)
        b, s = (np.array(t.query_ball_point(x, FAR), int) for t in (l.banks, l.cells))
        # 500 m on both sides of the water, and one part in 100 of the other good ground
        field.append(100 * (l.bank[b] * reach(l.banks, b)).sum() + (l.soil[s] * ~bad[s] * reach(l.cells, s)).sum() * l.cell ** 2)
        fish.append(CATCH * sum(w * len(t.query_ball_point(x, 25)) for t, w in l.fish) * l.cell)
    return np.array(field), np.array(fish)


def write(name, rows):
    with open(LISTS / f'{name}.csv', 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, rows[0], lineterminator='\n')
        w.writeheader()
        w.writerows(rows)


def crossing(q):
    return f"The crossroad at {abs(q[0]):.1f}° {'W' if q[0] < 0 else 'E'} {abs(q[1]):.1f}° {'S' if q[1] < 0 else 'N'}"


def ends(r):
    return tuple(crossing(r['p'][i]) if r[k] == 'the crossroad' else r[k] for k, i in (('a', 0), ('b', -1)))


def neat(v):
    return int(round(v, -2 if v >= 1000 else -1))


def towns(g, net=None):
    names = list(g.places)
    P, rows = [g.places[n] for n in names], {r['place']: r for r in read('places')}
    size = np.array([0 if p['n'] in ALONE or p['t'] not in KIND and p['n'] not in WATCH else PEOPLE.get(p.get('z'), TOWN) for p in P])
    had = np.array([float(rows[n]['people']) if n in rows else 0 for n in names])
    net, (field, fish) = net or Roads(g, names), land(g, names)
    region, town = regions([[p['x'], p['y']] for p in P]), size > 0
    first = np.where(town, size, had)
    passing, carts = np.zeros(len(P)), net.carts(first)
    for (_, b), n in zip(net.e, carts):
        if b >= net.n:
            passing[b - net.n] += n
    on = np.isin(np.arange(len(P)), net.live)
    good = rank(.7 * np.where([p['t'] == 'mine' for p in P], 0, rank(.7 * field + fish * 5 / 3, town)) + .7 * rank(passing - 2 * first, town & on), town)
    people = had.copy()
    for s, wide in SPREAD.items():
        m = size == s
        v = np.exp(wide * np.clip(rank(good, m)[m], -2, 2))
        people[m] = np.round(s * v / v.mean() / 50) * 50
    # who farms, and who fishes
    grain = np.array([GRAIN[r] for r in region])
    life = [(p.get('l') or [''])[0] for p in P]
    hands = people * np.minimum(1, (VILLAGE / np.maximum(people, 1)) ** FEWER) * HECTARES
    water = np.minimum(hands * grain * np.array([1. if x == 'Fishing' else .5 if 'ishing' in x else 0. for x in life]), fish)
    fields = np.where(np.array([p['t'] == 'stilt' for p in P]), 0, np.minimum(hands - water / grain, field))
    out = {}
    for i in np.where(town)[0]:
        n, old = names[i], rows.get(names[i])
        r = dict(place=n, people=int(people[i]))
        if old:
            k = people[i] / had[i]
            r.update(fighters_in_a_war=round(float(old['fighters_in_a_war']) * k), always_ready=round(float(old['always_ready']) * k),
                     own_fields_in_hectares=neat(fields[i]), food_store_in_days=old['food_store_in_days'], coins_in_grams_of_astrel=round(float(old['coins_in_grams_of_astrel']) * k))
        else:
            r.update(fighters_in_a_war=round(people[i] * (1 / HOUSE + GUARDS)), always_ready=round(people[i] * GUARDS), own_fields_in_hectares=neat(fields[i]),
                     food_store_in_days=STORE['fish' if life[i] == 'Fishing' else 'fields'], coins_in_grams_of_astrel=round(people[i] * COINS))
        out[n] = r
    grown = fields * grain + water
    food = {n: dict(region=region[i], needs=people[i] * EATS, grows=grown[i]) for i, n in enumerate(names) if town[i]}
    return out, food, people, net


def write_carts(g, rows):
    """gives each part of a cart road in base/land/roads.json its carts in a year, so that the globe draws busy roads broader"""
    for r in g.roads:
        if r['k'] != 'r':
            continue
        a, b = ends(r) if not r['n'] and not r['o'] else (r['a'], r['b'])
        stops, r['c'] = [a, *r['v'], b], [0] * len(r['s'])
        for x in rows:
            if x['road'] != r['n'] or x['order'] != r['o'] or x['to'] not in stops or x['from'] not in stops and (r['n'] or a != 'the crossroad'):
                continue
            i, j = sorted((stops.index(x['from']) if x['from'] in stops else 0, stops.index(x['to'])))
            n = int(x['grain_carts_toward_the_mere_in_a_year']) + int(x['other_carts_both_ways_in_a_year'])
            r['c'][i:j] = [n] * (j - i)
    land_files.write('roads', g.roads)


def main(look=False):
    g = c.Globe()
    new, food, people, net = towns(g)
    old = read('places')
    rows = [new.get(r['place'], r) for r in old if r['place'] in g.places] + [r for n, r in new.items() if n not in {r['place'] for r in old}]
    carts = net.carts(people)
    ways = {ends(r): net.mean(carts, k) for r, k in net.lines if r['k'] == 'r' and not r['n'] and not r['o']}
    roads, seen = [], set()
    for r in read('roads'):
        n = ways.get((r['from'], r['to']))
        if not r['road'] and not r['order'] and n is not None:
            seen.add((r['from'], r['to']))
            r.update(other_carts_both_ways_in_a_year=neat(n), grain_carts_toward_the_mere_in_a_year=neat(n / FOOD), travellers_on_foot_in_a_year=neat(n * FOOT))
        roads.append(r)
    for (a, b), n in ways.items():
        if (a, b) not in seen:
            roads.append(dict(zip(roads[0], ['', a, b, '', '', neat(n / FOOD), neat(n), neat(n * FOOT), 0, 0, 8])))
    for s in sorted(SPREAD):
        v = [r['people'] for n, r in new.items() if PEOPLE.get(g.places[n].get('z'), TOWN) == s]
        print(f'{len(v)} places of about {s} people: {min(v)} to {max(v)}')
    for r in GRAIN:
        f = [x for x in food.values() if x['region'] == r]
        print(f"{r}: {len(f)} towns and cities need {sum(x['needs'] for x in f):.0f} tons, and {sum(max(0, x['needs'] - x['grows']) for x in f):.0f} of them are missing")
    print('roads without a name:', len(ways), 'and new in the list:', len(ways) - len(seen))
    if not look:
        write('places', rows)
        write('roads', roads)
        write_carts(g, roads)
    return new, food, people, net


if __name__ == '__main__':
    main('look' in sys.argv)
