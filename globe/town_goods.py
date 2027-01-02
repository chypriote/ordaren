"""Says how well each town makes each good, and how much it wants each grain, from 0 to 10.

    python globe/town_goods.py          writes base/first-day/goods-of-places.csv

The ground around a place decides it: its own fields, and the land within a walk. Nothing is yes or no. Run it again after town_numbers.py,
or when a town moves. It needs numpy, numba, scipy and Pillow."""
import csv
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import check as c, town_numbers as t

OUTSIDE = ('groves', 'sorenai')     # the folders of base/land/provinces.csv whose places are not in this list
# the towns with a mine: on steep ground in the rims of the two old craters (hard metal), on the old shield, and in the folded mountains
MINES = {m: {r['town'] for r in t.read('mining-villages') if r['metal'] == m} for m in ('metal', 'mebrun', 'sazur')}
MINES['metal'] |= {'Caldrun'}     # its mining villages are in villages-of-the-lords.csv
GRAINS = ('orzina', 'debru', 'cacino')
WET, HOT = 2500, 2200           # km from the Mere and from lava at which the air and the soil are only half as good for their grain
RICH = 25000                    # coins in grams of Astrel at which a town wants the grains of others half as much as it can


def near(x, half, sharp=2):
    """1 beside the thing, one half at `half` km, and less farther away"""
    return 1 / (1 + (np.asarray(x) / half) ** sharp)


def painted_woods():
    """where the pictures of the globe show woods, one value for each cell of 4096 x 2048"""
    picture = np.zeros((2048, 4096, 3), int)
    for x in range(8):
        for y in range(4):
            tile = Image.open(t.ROOT / f'globe/page/t/3_{x}_{y}.webp').convert('RGB').resize((512, 512))
            picture[y * 512:(y + 1) * 512, x * 512:(x + 1) * 512] = np.asarray(tile)
    r, green, b = picture.transpose(2, 0, 1)
    return (green < 112) & (r < 95) & (green > r + 12) & (green > b + 8)       # the dark green of the trees


def goods(g):
    """the rows of goods-of-places.csv"""
    y, x = np.mgrid[0:g.H, 0:g.W]
    at = c.xyz(np.stack([(x.ravel() + .5) * 360 / g.W - 180, 90 - (y.ravel() + .5) * 180 / g.H], 1))
    ground, height = g.land.ravel(), g.h.ravel()
    trees = {}

    def to(*kinds):
        """km from each place to the nearest ground of these kinds"""
        tree = trees.setdefault(kinds, cKDTree(at[np.isin(ground, [c.LAND[k] for k in kinds])]))
        return tree.query(here)[0]
    with open(t.ROOT / 'base/land/provinces.csv', encoding='utf-8') as f:
        folder = {r['place']: r['folder'].split('/')[0] for r in csv.DictReader(f)}
    lists = [r for r in t.read('places') if folder.get(r['place']) not in OUTSIDE]
    names = [r['place'] for r in lists]
    here = c.xyz([g.at(n) for n in names])
    region = t.regions([g.at(n) for n in names])
    people, coins, fields = (np.array([float(r[k] or 0) for r in lists]) for k in ('people', 'coins_in_grams_of_astrel', 'own_fields_in_hectares'))

    # which grain the air and the soil give
    wet, hot = near(to('the Mere'), WET, 6), near(to('lava', 'volcanoes', 'lava tableland'), HOT, 6)
    soil = dict(orzina=(1 - wet) * (1 - hot), debru=(1 - wet) * hot, cacino=wet)
    # the part of its own food that the fields of a place give
    grows = np.minimum(1, fields * np.array([t.GRAIN[r] for r in region]) / (people * t.EATS))
    make = {k: grows * soil[k] for k in GRAINS}
    make['colored_stones'] = near(to('crevices'), 250, 4)
    make['salt'] = near(to('salt basin', 'Dry Sea', 'Mirova'), 150, 4)
    make['linen_and_oil'] = grows * (1 - wet / 2)                                  # both from Olessa, which likes dry air
    around = cKDTree(at).query_ball_point(here, 150)
    high = np.array([(height[k] > 600).mean() for k in around])
    beside = lambda towns, half: near(cKDTree(c.xyz([g.at(n) for n in towns])).query(here)[0], half, 4)
    make['metal'] = np.maximum(beside(MINES['metal'], 60), np.minimum(1, 3 * high) * near(to('the Mere'), 700, 4))     # the rims of the old crater
    make |= {k: beside(MINES[k], 60) for k in ('mebrun', 'sazur')}
    woods = np.isin(ground, [c.LAND['great forest'], c.LAND['burnt woodland']])
    make['wood'] = np.minimum(1, 2 * np.array([woods[k].mean() for k in around]))
    make['dried_fish'] = near(to('the Mere', 'Mirova', 'a lake'), 40, 4)
    make['day_leaves'] = grows                                                    # at home, on the own fields
    make['moss_cakes'] = near(to('the Mere', 'Mirova'), 40, 4)
    make['root_bulbs'] = near(to('good soil'), 40, 4)
    make['lava_beans'] = near(to('lava', 'volcanoes', 'lava tableland'), 60, 4)    # on old lava
    painted = painted_woods().ravel()[np.ravel_multi_index(((y.ravel() * 2048) // g.H, (x.ravel() * 4096) // g.W), (2048, 4096))]
    make['wood_fungus'] = np.minimum(1, 10 * np.array([painted[k].mean() for k in cKDTree(at).query_ball_point(here, 100)]))
    make['charcoal'] = near(to('burnt woodland'), 60, 4)                          # from the dead roots of the long war
    groves = [n for n, f in folder.items() if f == 'groves']
    make['spices'] = np.maximum(beside(groves, 250), near(to('Mirova'), 60, 4))  # the Olmiri sell a little, and the reeds of Mirova give the rest

    best = np.argmax([soil[k] for k in GRAINS], 0)
    wants = {k: np.where(best == i, 1, .1 + .8 * coins / (coins + RICH)) for i, k in enumerate(GRAINS)}
    scale = lambda v: int(round(float(v) * 10))
    return [dict(place=n, **{k: scale(v[i]) for k, v in make.items()}, **{f'wants_{k}': scale(v[i]) for k, v in wants.items()})
            for i, n in enumerate(names)]


if __name__ == '__main__':
    t.write('goods-of-places', goods(c.Globe()))
