"""PROTOTYPE. Takes the rivers near the four test places out of ../build/rivers.json."""
import json, math
SPOTS = [(-32, -16), (-29, -15.6), (30.2, -8.3), (-51.9, 17.6)]
out = []
for v in json.load(open('../build/rivers.json')):
    q = [(x / 4096 * 360 - 180, 90 - y / 2048 * 180) for x, y in v[0]]
    if any(math.hypot((x - a) * math.cos(b * math.pi / 180), y - b) * 55.55 < 170 for x, y in q for a, b in SPOTS):
        out.append([[round(x, 3), round(y, 3)] for x, y in q])
open('rivers-near.js', 'w').write('const NEAR=' + json.dumps(out, separators=(',', ':')) + ';')
print(len(out))
