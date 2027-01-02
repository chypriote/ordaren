# zurragan.glb is built at a quarter size, so that finish.py can paint it. This makes it large again.
# python3 big.py zurragan.glb
import json, struct, sys
p = sys.argv[1]; b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); rest = b[20+n:]
assert not j.get('asset', {}).get('extras')
for x in j['nodes']:
    if 'mesh' in x: x['scale'] = [v*4 for v in x.get('scale', [1, 1, 1])]; x['translation'] = [v*4 for v in x.get('translation', [0, 0, 0])]
j['asset']['extras'] = {'large': True}
# the lightning gives its own light
m = dict(j['materials'][0]); m['name'] = 'lightning'; m['emissiveTexture'] = m['pbrMetallicRoughness']['baseColorTexture']; m['emissiveFactor'] = [.75, .8, .9]; j['materials'].append(m)
for x in j['nodes']:
    if x.get('name') == 'glow':
        for q in j['meshes'][x['mesh']]['primitives']: q['material'] = len(j['materials'])-1
t = json.dumps(j, separators=(',', ':')).encode(); t += b' '*(-len(t) % 4)
open(p, 'wb').write(struct.pack('<III', 0x46546C67, 2, 20+len(t)+len(rest))+struct.pack('<II', len(t), 0x4E4F534A)+t+rest)
