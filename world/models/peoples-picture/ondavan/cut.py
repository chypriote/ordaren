# Makes the small patches that paint.py uses from the materials that Nico made (../../materials/<land>/).
# Run: python cut.py. It needs Pillow, numpy and scipy.
from PIL import Image
from scipy import ndimage
import numpy as np, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(HERE, 'picture')
M = os.path.join(HERE, '..', '..', 'materials')
# the materials of each land
SHEETS = {
    'tranelle-water': ('robe', 'wrap', 'reed', 'sole', 'cord'),
    'varagne': ('robe', 'coat', 'wrap', 'straw', 'cord'),
    'neresol': ('robe', 'trousers', 'wrap', 'straw', 'cord'),
    'medrenne': ('hide', 'tan', 'hidefur', 'robe', 'cord'),
    'mirova': ('robe', 'green', 'orange', 'purple', 'reed', 'straw'),
    'plain': ('undyed', 'priest', 'cyan', 'wood', 'iron'),      # for all lands
}
means = {}
for land, names in SHEETS.items():
    os.makedirs(f'{P}/{land}', exist_ok=True); means[land] = {}
    for name in names:
        q = np.array(Image.open(f'{M}/{land}/{name}.jpg').convert('RGB')).astype(float)
        if name == 'purple': q = q[:int(len(q) * .7)]              # the dark hem at the bottom is a part of its own
        low = ndimage.gaussian_filter(q, (q.shape[0] / 7, q.shape[1] / 7, 0))
        d = np.clip(q / np.maximum(low, 8), .45, 1.25)
        t = np.array(Image.fromarray(np.clip(d * .8 * 255, 0, 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS))
        t = np.concatenate([t, t[:, ::-1]], 1); t = np.concatenate([t, t[::-1]], 0)        # mirrored, so that it repeats
        Image.fromarray(t).save(f'{P}/{land}/{name}.jpg', quality=90)
        means[land][name] = [round(float(v)) for v in np.median(q.reshape(-1, 3), axis=0)]
json.dump(means, open(f'{P}/lands.json', 'w'), indent=1)
print(json.dumps(means))
