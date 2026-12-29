"""Makes the free spots where the living world can found a town: world/scripts/places/spots.json.

    python globe/town_spots.py

A spot has a city score of 3 or more (Land.look in check.py), water within 45 km, no lava, volcano, crevice or ice within 30 km,
no town within 60 km, and judge_place finds no error for a town there. Run it again when towns, water or ground change."""
import json
import math
from collections import defaultdict

import numpy as np
from scipy.spatial import cKDTree

import check

LEAST_SCORE, WATER_KM, DANGER_KM, FROM_TOWN_KM, APART_KM = 3, 45, 30, 60, 90
STEP = 3  # each third cell of the ground


def main():
    g = check.Globe()
    land = check.Land(g)
    H, W = g.land.shape
    y, x = np.mgrid[0:H:STEP, 0:W:STEP]
    y, x = y.ravel(), x.ravel()
    ok = ~np.isin(g.land[y, x], check.WATER + check.DANGER + [check.LAND['ice'], check.LAND['mud flats']])
    points = np.stack([(x[ok] + .5) * 360 / W - 180, 90 - (y[ok] + .5) * 180 / H], 1)
    u = check.xyz(points)
    towns = [n for n, p in g.places.items() if p['t'] in check.TOWNS]
    far = (check.arc(land.danger.query(u)[0]) > DANGER_KM) & (check.arc(cKDTree(check.xyz([g.at(n) for n in towns])).query(u)[0]) >= FROM_TOWN_KM)
    far &= check.arc(land.fresh.query(u)[0]) <= WATER_KM
    points, u = points[far], u[far]
    has = land.look(points)
    spots = []
    for i in sorted(range(len(points)), key=lambda i: -has[i]['score_10']):
        if has[i]['score_10'] < LEAST_SCORE:
            break
        if all(check.arc(np.linalg.norm(u[i] - u[j])) >= APART_KM for j in spots):
            spots.append(i)
    # the nearest place on the globe, for the path of the new town to the roads
    on_road = sorted({r[e] for r in g.roads for e in ('a', 'b') if r[e] in g.places})
    tree = cKDTree(check.xyz([g.at(n) for n in on_road]))
    rows = []
    # judge_place reads the roads for each place again, and the ways to other towns. Neither changes whether a new town has an error.
    network = g.network()
    g.network = lambda *_: network
    g.travel = lambda *_: defaultdict(lambda: math.inf)
    for i in spots:
        lon, lat = (round(float(v), 2) for v in points[i])
        g.places['spot'] = {'n': 'spot', 't': 'town', 'k': 'Town', 'o': None, 'x': lon, 'y': lat, 'h': 0, 'l': []}
        if any(error for error, _ in check.judge_place(g, 'spot')[1]):
            continue
        d, j = tree.query(u[i])
        rows.append([lon, lat, round(float(has[i]['score_10']), 1), int(round(float(has[i]['fresh_dist']))), on_road[j], int(round(float(check.arc(d))))])
    del g.places['spot']
    (check.HERE.parent / 'world/scripts/places/spots.json').write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    print(len(rows), 'spots')


if __name__ == '__main__':
    main()
