"""The fine heights of the globe: one height for each 2.4 km.

height.png has one height for each 10 km, so most valleys are missing in it. This script puts them back. It keeps
height.png, the rivers, the lakes and the towns as they are, and adds two things:
- the valley of each river. The bed never climbs on its way down.
- low hills between the rivers, and the side valleys that the rain cuts into them on its way to the rivers. Steep land
  gets higher hills and deeper valleys than flat land. The hills stop at water and at towns.
Nobody stores the result, because the same land always gives the same heights. The first use takes about half a minute, and
a copy for the next use goes into the folder for temporary files.

    python globe/heights.py       measures the rivers, the lakes and the towns on the fine heights
"""
import hashlib
import heapq
import json
import math
import re
import tempfile
from functools import lru_cache
from pathlib import Path

import numpy as np
from numba import njit, prange
from PIL import Image
from scipy.ndimage import binary_dilation, distance_transform_edt, zoom
from scipy.spatial import cKDTree

HERE = Path(__file__).parent
W, H = 8192, 4096
R, DEG = 20000 / 2 / math.pi, 20000 / 360     # km
WATER = (4, 5, 6, 13)                         # the Mere, Mirova, lakes, mud flats: no hills here
HILL, STEEP = 25, .45                         # m: the hills of flat land, and what each m of height between two cells of height.png adds
BED, CUT = 6, .15                             # m: how deep a bed lies in flat land, and what steep land adds
VALLEY, WIDER = 2.2, .6                       # km: half of the width of a valley, and what the width of the river adds
COLD = 60                                     # degrees: no rain cuts valleys closer to the poles, where the ash and the ice lie
RAIN, DEEP, DEEPER = .35, 30, .9              # how fast rain cuts, and the deepest cut in m: in flat land, and what steep land adds
FAR = 14                                      # km from a river where its valley ends


def xyz(q):
    q = np.radians(np.asarray(q, float).reshape(-1, 2))
    return R * np.stack([np.cos(q[:, 1]) * np.cos(q[:, 0]), np.cos(q[:, 1]) * np.sin(q[:, 0]), np.sin(q[:, 1])], 1)


def coarse():
    im = np.asarray(Image.open(HERE / 'page/height.png')).astype(int)
    return im[..., 0] * 256. + im[..., 1] - 4000, im[..., 2] >> 3


def sample(a, q):
    """the values of a map at the points q (longitude, latitude), between its cells"""
    q = np.asarray(q, float).reshape(-1, 2)
    h, w = a.shape
    y, x = ((90 - q[:, 1]) * h / 180 - .5).clip(0, h - 1.001), (q[:, 0] + 180) * w / 360 - .5
    i, j = np.floor(y).astype(int), np.floor(x).astype(int)
    f, e = y - i, x - j
    v = lambda m, n: a[m, n % w]
    return (v(i, j) * (1 - e) + v(i, j + 1) * e) * (1 - f) + (v(i + 1, j) * (1 - e) + v(i + 1, j + 1) * e) * f


def rivers():
    """each river as points (longitude, latitude) and widths"""
    out = []
    for r in json.loads((HERE / 'build/rivers.json').read_text()):
        p = np.array(r[0], float)
        if len(p) > 1:
            out.append((np.stack([((p[:, 0] + .5) * 360 / 4096) % 360 - 180, 90 - (p[:, 1] + .5) * 180 / 2048], 1), np.linspace(*r[1], len(p))))
    return out


@njit(inline='always')
def _turn(i, j, s):
    h = (i * 374761393 + j * 668265263 + s * 1274126177) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffffffff) / 4294967296. * 6.283185


@njit(inline='always')
def _wave(x, y, z, s):
    """smooth noise on the globe, about -1 to 1"""
    i, j, k = math.floor(x), math.floor(y), math.floor(z)
    a, b, c = x - i, y - j, z - k
    u, v, w = a * a * a * (a * (a * 6 - 15) + 10), b * b * b * (b * (b * 6 - 15) + 10), c * c * c * (c * (c * 6 - 15) + 10)
    r = 0.
    for m in (0, 1):
        for n in (0, 1):
            for o in (0, 1):
                t = _turn(int(i) + m, int(j) + n, s + (int(k) + o) * 57)
                g = math.sin(t * 7.13)
                q = math.sqrt(1 - g * g)
                r += (u if m else 1 - u) * (v if n else 1 - v) * (w if o else 1 - w) * ((a - m) * q * math.cos(t) + (b - n) * q * math.sin(t) + (c - o) * g)
    return r * 1.75


@njit(inline='always')
def _curve(m, t):
    """the weights of four cells for a smooth line through them"""
    if m == 0:
        return (-t + 2 * t * t - t * t * t) / 2
    if m == 1:
        return (2 - 5 * t * t + 3 * t * t * t) / 2
    if m == 2:
        return (t + 4 * t * t - 3 * t * t * t) / 2
    return (-t * t + t * t * t) / 2


@njit(parallel=True)
def _hills(h, calm):
    """height.png between its cells, with hills. Also gives how steep the land is"""
    nh, nw = h.shape
    out = np.zeros((H, W), np.float32)
    steep = np.zeros((H, W), np.float32)
    for y in prange(H):
        la = math.radians(90 - (y + .5) * 180 / H)
        cy = min(max((y + .5) * nh / H - .5, 0), nh - 1.001)
        i = int(cy)
        f = cy - i
        flat = max(math.cos(la), .1)
        for x in range(W):
            cx = (x + .5) * nw / W - .5
            j = math.floor(cx)
            e = cx - j
            a, b, c, d = h[i, j % nw], h[i, (j + 1) % nw], h[i + 1, j % nw], h[i + 1, (j + 1) % nw]
            z = 0.
            for m in range(4):
                row = min(max(i + m - 1, 0), nh - 1)
                z += _curve(m, f) * (_curve(0, e) * h[row, (j - 1) % nw] + _curve(1, e) * h[row, j % nw] + _curve(2, e) * h[row, (j + 1) % nw] + _curve(3, e) * h[row, (j + 2) % nw])
            quiet = calm[y, x]
            g = min(math.hypot((b + d - a - c) / 2 / flat, (c + d - a - b) / 2) * 2, 500.)
            steep[y, x] = g
            if quiet < 1:
                lo = (x + .5) * 2 * math.pi / W
                X, Y, Z = R * math.cos(la) * math.cos(lo), R * math.cos(la) * math.sin(lo), R * math.sin(la)
                X, Y, Z = X + 1.3 * _wave(X / 14, Y / 14, Z / 14, 77), Y + 1.3 * _wave(X / 14, Y / 14, Z / 14, 78), Z + 1.3 * _wave(X / 14, Y / 14, Z / 14, 79)
                s, amp, fr = 0., 1., 1 / 30
                for o in range(4):
                    s += amp * _wave(X * fr + o * 17.3, Y * fr + o * 9.1, Z * fr + o * 5.7, o + 5)
                    amp *= .55
                    fr *= 1.9
                z += s * (HILL + g * STEEP) * (1 - quiet)
            out[y, x] = z
    return out, steep


@njit
def _rain(h, end, steep, y0):
    """the rain runs down to the rivers and the lakes (end) and cuts side valleys. h is a band of the map that starts at the row y0"""
    nh = h.shape[0]
    n = nh * W
    f = h.copy().ravel()
    first = f.copy()
    down = np.full(n, -1, np.int32)
    far = np.zeros(n, np.float32)
    order = np.empty(n, np.int32)
    done = np.zeros(n, np.bool_)
    flat = np.array([math.cos(math.radians(90 - (y0 + y + .5) * 180 / H)) for y in range(nh)])
    cell = 180 / H * DEG
    q = [(np.float32(0), np.int32(0))]
    q.pop()
    for i in range(n):
        if end.flat[i]:
            done[i] = True
            q.append((f[i], np.int32(i)))
    heapq.heapify(q)
    k = 0
    # from the water up: each cell drains to the cell that reached it, and a hollow fills until it runs over
    while q:
        v, i = heapq.heappop(q)
        order[k] = i
        k += 1
        y, x = i // W, i % W
        for a in (-1, 0, 1):
            if not 0 <= y + a < nh:
                continue
            for b in (-1, 0, 1):
                j = (y + a) * W + (x + b) % W
                if done[j]:
                    continue
                done[j] = True
                down[j] = i
                far[j] = cell * math.hypot(a, b * flat[y])
                f[j] = max(f[j], v + np.float32(.01))
                heapq.heappush(q, (f[j], np.int32(j)))
    # the steepest way down
    for i in range(n):
        if down[i] < 0:
            continue
        y, x, best = i // W, i % W, (f[i] - f[down[i]]) / far[i]
        for a in (-1, 0, 1):
            if not 0 <= y + a < nh:
                continue
            for b in (-1, 0, 1):
                if a or b:
                    j = (y + a) * W + (x + b) % W
                    d = cell * math.hypot(a, b * flat[y])
                    if (f[i] - f[j]) / d > best:
                        best, down[i], far[i] = (f[i] - f[j]) / d, j, d
    # how much land sends its rain through each cell, in km2
    area = np.empty(n, np.float32)
    for i in range(n):
        area[i] = cell * cell * flat[i // W]
    for m in range(k - 1, -1, -1):
        i = order[m]
        if down[i] >= 0:
            area[down[i]] += area[i]
    out = first.copy()
    for m in range(k):
        i = order[m]
        if down[i] < 0:
            continue
        s = RAIN * math.sqrt(min(area[i], 20000.)) / far[i]
        z = (first[i] + s * out[down[i]]) / (1 + s)
        if z < first[i]:
            out[i] = max(z, first[i] - DEEP - DEEPER * steep.flat[i])
    return out.reshape(h.shape)


def beds(h, land, lines):
    """the height of the bed at each point of each river. It never climbs"""
    order = sorted(range(len(lines)), key=lambda n: -len(lines[n][0]))
    gy, gx = np.gradient(h)
    steep = np.hypot(gx, gy) * 2
    ground = [sample(h, p) for p, _ in lines]
    out, done, own = [None] * len(lines), [], []
    for n in order:
        p, w = lines[n]
        z = ground[n]
        back = z[:5].mean() < z[-5:].mean()
        if back:
            p, z = p[::-1], z[::-1]
        low = z - BED - CUT * np.minimum(sample(steep, p), 500)
        cell = lambda q: land[int((90 - q[1]) * h.shape[0] / 180), int((q[0] + 180) * h.shape[1] / 360) % h.shape[1]]
        end = z[-1] if cell(p[-1]) in WATER else low[-1]
        out[n] = [low, end, back]
    # a side river ends on the bed of the river that it meets
    points = np.concatenate([p for p, _ in lines])
    start = np.r_[0, np.cumsum([len(p) for p, _ in lines])]
    tree, level = cKDTree(xyz(points)), np.full(len(points), np.nan)
    for n in order:
        p, _ = lines[n]
        low, end, back = out[n]
        q = p[0] if back else p[-1]
        near = [k for k in tree.query_ball_point(xyz(q)[0], 4.) if not start[n] <= k < start[n + 1] and not np.isnan(level[k])]
        if near:
            end = min(level[near])
        z = np.maximum(np.minimum.accumulate(low), end)
        level[start[n]:start[n + 1]] = z[::-1] if back else z
    return points, np.concatenate([w for _, w in lines]), level


def build():
    h, land = coarse()
    lines = rivers()
    points, wide, level = beds(h, land, lines)
    k = W // h.shape[1]
    large = lambda a: a.repeat(k, 0).repeat(k, 1)
    # no hills in water and beside it, nor in a town
    wet = large(np.isin(land, WATER))
    calm = np.clip(1 - distance_transform_edt(~wet) / 3, 0, 1).astype('f4')
    data = (HERE / 'page/data.js').read_text(encoding='utf-8')
    towns = [(p['x'], p['y']) for p in json.loads(re.search(r'const PLACES=(.*?);\n', data, re.S)[1])]
    y, x = np.mgrid[-4:5, -12:13]
    for lo, la in towns:
        r, c = int((90 - la) * H / 180) + y, int((lo + 180) * W / 360) + x
        d = DEG * np.hypot((90 - (r + .5) * 180 / H) - la, (((c + .5) * 360 / W - 180) - lo) * math.cos(math.radians(la)))
        r = r.clip(0, H - 1)
        calm[r, c % W] = np.maximum(calm[r, c % W], np.clip(1.6 - d / 5, 0, 1))
    out, steep = _hills(h, calm)
    # the valleys
    q = np.concatenate([p for p, _ in lines])
    near = np.zeros((H, W), bool)
    near[((90 - q[:, 1]) * H / 180).astype(int).clip(0, H - 1), ((q[:, 0] + 180) * W / 360).astype(int) % W] = True
    near = binary_dilation(near, np.ones((3, 3)), iterations=6) & ~wet
    r, c = np.where(near)
    d, n = cKDTree(xyz(points)).query(xyz(np.stack([(c + .5) * 360 / W - 180, 90 - (r + .5) * 180 / H], 1)), distance_upper_bound=FAR, workers=-1)
    ok = d < FAR
    r, c, d, n = r[ok], c[ok], d[ok], n[ok]
    v = np.exp(-(d / (VALLEY + WIDER * wide[n])) ** 2)
    out[r, c] = out[r, c] * (1 - v) + level[n] * v
    lake = large(np.isin(land, WATER[:3]))      # a lake is flat
    out[lake] = large(h)[lake]
    # the side valleys
    end = wet.copy()
    end[r[d < 1.8], c[d < 1.8]] = True
    top, low = int((90 - COLD) * H / 180), int((90 + COLD) * H / 180)
    edge = np.clip((COLD - np.abs(90 - (np.arange(top, low) + .5) * 180 / H)) / 4, 0, 1)[:, None].astype('f4')
    band = out[top:low].copy()
    cut = band - _rain(band, end[top:low], steep[top:low], top)
    cut *= edge * (1 - calm[top:low])
    # the hills rise by as much as the valleys sink, so that each cell of height.png keeps its height
    bank = np.zeros((H, W), 'f4')
    bank[r, c] = v
    y0, y1 = top // k * k, -(-low // k) * k
    lost = np.zeros((H, W), 'f4')
    lost[top:low] = cut
    mean = np.zeros(h.shape, 'f4')
    mean[y0 // k:y1 // k] = lost[y0:y1].reshape((y1 - y0) // k, k, h.shape[1], k).mean((1, 3))
    mean = zoom(np.pad(mean, ((1, 1), (1, 1)), 'wrap'), k, order=1, grid_mode=True, mode='nearest')[k:-k, k:-k]
    out += (mean - lost) * (1 - bank) * ~wet
    return out


@lru_cache(1)
def fine():
    """the fine heights, from the copy in the folder for temporary files when the land is the same"""
    key = hashlib.sha256(b''.join((HERE / f).read_bytes() for f in ('heights.py', 'page/height.png', 'build/rivers.json')))
    key.update(re.search(r'const PLACES=.*?;\n', (HERE / 'page/data.js').read_text(encoding='utf-8'), re.S)[0].encode())
    copy = Path(tempfile.gettempdir()) / f'ordaren-heights-{key.hexdigest()[:16]}.npy'
    if copy.exists():
        return np.load(copy, mmap_mode='r')
    out = build()
    part = copy.with_suffix('.part.npy')
    np.save(part, out)
    part.replace(copy)
    return out


def measure():
    h, land = coarse()
    f = fine()
    lines = rivers()
    points, _, level = beds(h, land, lines)
    start = np.r_[0, np.cumsum([len(p) for p, _ in lines])]
    climb = []
    for (p, _), a, b in zip(lines, start, start[1:]):
        z = level[a:b]
        climb.append(min(np.diff(z).clip(0).sum(), (-np.diff(z)).clip(0).sum()))
    print(f'{len(lines)} rivers. Beds that climb: {sum(x > .01 for x in climb)}')
    for name, a in (('height.png', h), ('fine heights', f)):
        both = total = 0
        for p, _ in lines:
            q = p[4:-4:8]
            if len(q) < 1:
                continue
            t = p[8::8][:len(q)] - p[:-8:8][:len(q)]
            q = q[:len(t)]
            flat = np.cos(np.radians(q[:, 1]))
            t[:, 0] = ((t[:, 0] + 540) % 360 - 180) * flat
            s = np.stack([-t[:, 1], t[:, 0]], 1) / np.maximum(np.hypot(*t.T), 1e-9)[:, None] * 10 / DEG
            s[:, 0] /= flat
            z = sample(a, q)
            both += ((sample(a, q + s) > z + 5) & (sample(a, q - s) > z + 5)).sum()
            total += len(q)
        print(f'{name}: higher ground on both sides, 10 km from the river: {both / total:.0%} of the length')
    k = W // h.shape[1]
    wet = np.isin(land, (4, 5, 6))
    inner = wet & np.roll(wet, 1, 0) & np.roll(wet, -1, 0) & np.roll(wet, 1, 1) & np.roll(wet, -1, 1)
    mean = np.asarray(f).reshape(h.shape[0], k, h.shape[1], k).mean((1, 3))
    print(f'lakes: the largest change of a cell away from the shore is {np.abs(mean - h)[inner].max():.1f} m')
    print(f'cells of 10 km: half of them change by less than {np.median(np.abs(mean - h)):.0f} m, 99% by less than {np.percentile(np.abs(mean - h), 99):.0f} m')
    data = (HERE / 'page/data.js').read_text(encoding='utf-8')
    towns = json.loads(re.search(r'const PLACES=(.*?);\n', data, re.S)[1])
    q = [(p['x'], p['y']) for p in towns]
    d = sample(f, q) - sample(h, q)
    print(f'{len(towns)} places: {(np.abs(d) < 10).mean():.0%} change by less than 10 m. The largest changes:',
          ', '.join(f"{towns[i]['n']} {d[i]:.0f} m" for i in np.argsort(-np.abs(d))[:5]))


if __name__ == '__main__':
    measure()
