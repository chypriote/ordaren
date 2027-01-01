# Cuts the material sheets that Nico made (picture/sheet-<land>.jpg) into the small patches that paint.py uses.
# Run: python cut.py. It needs Pillow, numpy and scipy.
from PIL import Image
from scipy import ndimage
import numpy as np, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(HERE, 'picture')
# the squares of each sheet, from left to right
SHEETS = {
    'tranelle-water': ('robe', 'wrap', 'reed', 'sole', 'cord'),
    'varagne': ('robe', 'coat', 'wrap', 'straw', 'cord'),
    'neresol': ('robe', 'trousers', 'wrap', 'straw', 'cord'),
    'medrenne': ('hide', 'tan', 'hidefur', 'robe', 'cord'),
    'mirova': ('robe', 'green', 'orange', 'purple', 'reed', 'straw'),
}
means = {}
for land, names in SHEETS.items():
    a = np.array(Image.open(f'{P}/sheet-{land}.jpg').convert('RGB')).astype(float)
    ink = a.min(axis=2) < 225
    def runs(line):
        found, n = ndimage.label(line > .3)
        return [(s[0].start, s[0].stop) for s in ndimage.find_objects(found) if s[0].stop - s[0].start > 100]
    cols = runs(ink.mean(axis=0)); (top, bottom), = runs(ink[:, cols[0][0]:cols[0][1]].mean(axis=1))
    assert len(cols) == len(names), (land, cols)
    os.makedirs(f'{P}/{land}', exist_ok=True); means[land] = {}
    for name, (left, right) in zip(names, cols):
        q = a[top + 8:bottom - 8, left + 8:right - 8]
        if name == 'purple': q = q[:int(len(q) * .7)]              # the dark hem at the bottom is a part of its own
        low = ndimage.gaussian_filter(q, (q.shape[0] / 7, q.shape[1] / 7, 0))
        d = np.clip(q / np.maximum(low, 8), .45, 1.25)
        t = np.array(Image.fromarray(np.clip(d * .8 * 255, 0, 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS))
        t = np.concatenate([t, t[:, ::-1]], 1); t = np.concatenate([t, t[::-1]], 0)        # mirrored, so that it repeats
        Image.fromarray(t).save(f'{P}/{land}/{name}.jpg', quality=90)
        means[land][name] = [round(float(v)) for v in np.median(q.reshape(-1, 3), axis=0)]
json.dump(means, open(f'{P}/lands.json', 'w'), indent=1)
print(json.dumps(means))
