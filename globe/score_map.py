"""Makes the city score of the globe: page/score.png, one score for each cell of land, and page/score.json, one for each place.

    python globe/score_map.py

The score is Land.look in check.py. Run this again when the score, the ground, a river or a place changes.
It takes about three minutes on four cores. It needs numpy, numba, scipy and Pillow."""
import json
from multiprocessing import Pool

import numpy as np
from PIL import Image

import check

g = check.Globe()
land = check.Land(g)


def score(points):
    return [round(has['score_10'], 1) for has in land.look(points)]


def main():
    H, W = g.land.shape
    y, x = np.where(~np.isin(g.land, check.WATER + check.DANGER + [check.LAND['ice'], check.LAND['mud flats']]))
    points = np.stack([(x + .5) * 360 / W - 180, 90 - (y + .5) * 180 / H], 1)
    # as in check.py site, no city stands within 30 km of the crevices, the lava, the volcanoes or the ice
    safe = check.arc(land.danger.query(check.xyz(points))[0]) > 30
    y, x, points = y[safe], x[safe], points[safe]
    with Pool() as pool:
        scores = np.concatenate(pool.map(score, np.array_split(points, 200), chunksize=1))
    # a pixel is 25 times the 0-10 score, plus 1. 0 is where no city can stand
    pixels = np.zeros((H, W), np.uint8)
    pixels[y, x] = np.clip(np.round(scores * 25) + 1, 1, 255)
    Image.fromarray(pixels).save(check.HERE / 'page/score.png', optimize=True)
    places = dict(zip(g.places, score(np.array([g.at(n) for n in g.places], float))))
    (check.HERE / 'page/score.json').write_text(json.dumps(places, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
