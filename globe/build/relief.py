"""Writes two things for the closest zoom of the page.

page/t/h_X_Y.webp: the hills and valleys that the fine heights add to height.png.
page/rivers.bin: the lines of rivers.json, without the parts that lie in lakes and seas.

Run it in globe/build after a change of height.png, rivers.json, a town or heights.py: python3 relief.py
The 32 pictures lie like the ground pictures of level 3. Each has 1,024 x 1,024 heights and a border of 2, so that no line shows between two
pictures. 128 is no difference. The difference in m is ((value - 128) / 5.5) squared, with the sign of value - 128.
rivers.bin holds one line after the other: number of points, width at the start and at the end (in 1/100 of a point of the ground pictures),
the first point (x, y), all as 4 bytes, and then the way to each next point as 2 x 1 byte. One unit is 1/131,072 of the way around (0.15 km)."""
import json
import struct
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_opening, distance_transform_edt
sys.path.insert(0, '..')
import heights as t

SIZE, BORDER, GAIN = 1024, 2, 5.5
h, land = t.coarse()
k = t.W // h.shape[1]
lat, lon = 90 - (np.arange(t.H) + .5) * 180 / t.H, (np.arange(t.W) + .5) * 360 / t.W - 180
d = np.stack([np.asarray(t.fine()[y]) - t.sample(h, np.stack([lon, np.full(t.W, la)], 1)) for y, la in enumerate(lat)])
wet = np.isin(land, (4, 5, 6)).repeat(k, 0).repeat(k, 1)
d *= np.clip(distance_transform_edt(~wet) / 5, 0, 1)      # the shores are steps of 10 km in height.png, and the picture shows them better
v = np.clip(128 + np.sign(d) * np.sqrt(np.abs(d)) * GAIN, 0, 255).round().astype('u1')
v = np.pad(np.pad(v, ((0, 0), (BORDER, BORDER)), 'wrap'), ((BORDER, BORDER), (0, 0)), 'edge')
for y in range(t.H // SIZE):
    for x in range(t.W // SIZE):
        Image.fromarray(v[y * SIZE:(y + 1) * SIZE + 2 * BORDER, x * SIZE:(x + 1) * SIZE + 2 * BORDER]).save(f'../page/t/h_{x}_{y}.webp', quality=80, method=6)

ALL, W, CELLS = 131072, 16384, 4096                                       # units, points of the ground pictures and cells of rivers.json around the world
water = np.zeros((W // 2, W), bool)                                        # broad water in the ground pictures. A river is too narrow to count
for y in range(4):
    for x in range(8):
        c = np.asarray(Image.open(f'../page/t/3_{x}_{y}.webp').convert('RGB')).astype(int)
        water[y * 2048:(y + 1) * 2048, x * 2048:(x + 1) * 2048] = c[..., 2] - c[..., 0] > 12
water = binary_opening(water, np.ones((9, 9)))


def simple(p, off=1.2):
    """The points of the line p that matter: no point that is left out was farther than `off` units from the line."""
    keep, todo = {0, len(p) - 1}, [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2:
            continue
        d = p[b] - p[a]
        n = np.hypot(*d)
        q = p[a + 1:b] - p[a]
        far = np.abs(q[:, 0] * d[1] - q[:, 1] * d[0]) / n if n else np.hypot(q[:, 0], q[:, 1])
        k = int(far.argmax())
        if far[k] > off:
            keep.add(a + 1 + k)
            todo += [(a, a + 1 + k), (a + 1 + k, b)]
    return p[sorted(keep)]


out, points = [], 0
for line, (w0, w1), *_ in json.load(open('rivers.json')):
    p = (np.array(line) + .5) / CELLS
    dry = ~water[np.clip(p[:, 1] * W, 0, W // 2 - 1).astype(int), (p[:, 0] * W).astype(int) % W]
    cuts = np.flatnonzero(np.diff(np.concatenate([[0], dry, [0]])))
    for a, b in zip(cuts[::2], cuts[1::2]):
        a, b = max(0, a - 1), min(len(p), b + 1)                           # one point more, so that the line reaches the water
        if b - a < 3:
            continue
        q = np.round(simple(p[a:b] * ALL)).astype(int)
        steps = []
        for d in np.diff(q, axis=0):                                       # a long step becomes several short ones
            n = max(1, int(np.ceil(np.abs(d).max() / 127)))
            at = np.round(np.outer(np.arange(n + 1) / n, d)).astype(int)
            steps.append(np.diff(at, axis=0))
        steps = np.concatenate(steps)
        w = [round((w0 + (w1 - w0) * k / len(p)) * 100) for k in (a, b)]
        out.append(struct.pack('<5i', len(steps) + 1, *w, *map(int, q[0])) + steps.astype('i1').tobytes())
        points += len(steps) + 1
open('../page/rivers.bin', 'wb').write(b''.join(out))
print(f'{len(out)} river lines, {points:,} points')
