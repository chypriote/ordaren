# Light copies of the common houses, for the city pages. python3 far.py [land ...]
# Then: python3 shrink.py far/*.glb
# Points that lie in the same small cube become one point. So no wall gets a hole, and windows stay.
import io, json, os, struct, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PAINT = 512                          # the size of the shared image
CELL = .4                            # the side of the cube in meters
THIN = dict(olmiri=.15, sorenai=.2)  # leaves, ropes and small stones of salt need a smaller one
LANDS = ['tranelle-dry', 'tranelle-coast', 'tranelle-water', 'varagne-cities', 'varagne-villages', 'neresol-cities', 'neresol-villages', 'medrenne', 'sorenai', 'olmiri']
KIND = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def posts_and_ropes(pos, ix):
    'the points of long, thin parts. Their sides must not come together, or the cloth on a line hangs in the air'
    _, same = np.unique(np.round(pos*1000).astype(np.int64), axis=0, return_inverse=True); same = same.ravel(); root = np.arange(same.max()+1)
    def find(a):
        while root[a] != a: root[a] = root[root[a]]; a = root[a]
        return a
    for t in same[ix.reshape(-1, 3)]:
        a = find(t[0])
        for b in t[1:]: root[find(b)] = a
    part = np.array([find(a) for a in range(len(root))])[same]; order = np.argsort(part); cuts = np.flatnonzero(np.diff(part[order]))+1; thin = np.zeros(len(pos), bool)
    for g in np.split(order, cuts):
        e = np.sort(pos[g].max(0)-pos[g].min(0))
        if e[1] < .2 and e[2] > 1: thin[g] = True
    return thin
def far(src, out, cell):
    b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); data = b[28+n:]
    def raw(i): v = j['bufferViews'][i]; o = v.get('byteOffset', 0); return data[o:o+v['byteLength']]
    def read(i):
        a = j['accessors'][i]; t = KIND[a['componentType']]; w = WIDE[a['type']]
        return np.frombuffer(raw(a['bufferView'])[a.get('byteOffset', 0):], t, a['count']*w).reshape(a['count'], w)
    buf, views, acc = bytearray(), [], []
    def view(bytes_):
        views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(bytes_))); buf.extend(bytes_); buf.extend(bytes(-len(buf) % 4)); return len(views)-1
    def write(a, kind, type_, **extra):
        acc.append(dict(bufferView=view(np.ascontiguousarray(a).tobytes()), componentType=kind, count=len(a), type=type_, **extra)); return len(acc)-1
    for m in j['meshes']:
        for p in m['primitives']:
            at = {k: read(v) for k, v in p['attributes'].items()}; ix = read(p['indices']).ravel().astype(np.int64)
            pos = at['POSITION'].astype(np.float64)
            keys = np.floor(pos/cell).astype(np.int64); thin = posts_and_ropes(pos, ix); keys[thin] = np.unique(np.round(pos[thin]*1000).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1, 1)+10**6
            key = np.unique(keys, axis=0, return_inverse=True)[1].ravel()
            sums = np.zeros((key.max()+1, 3)); np.add.at(sums, key, pos); new = (sums/np.bincount(key)[:, None])[key]
            tri = ix.reshape(-1, 3); k = key[tri]; keep = (k[:, 0] != k[:, 1]) & (k[:, 1] != k[:, 2]) & (k[:, 0] != k[:, 2]); tri = tri[keep]
            _, first = np.unique(np.sort(key[tri], axis=1), axis=0, return_index=True); tri = tri[np.sort(first)]
            used, tri2 = np.unique(tri, return_inverse=True)
            attrs = {}
            for name, a in at.items():
                v = (new if name == 'POSITION' else a)[used].astype(a.dtype)
                extra = dict(min=v.min(0).tolist(), max=v.max(0).tolist()) if name == 'POSITION' else ({'normalized': True} if a.dtype != np.float32 else {})
                attrs[name] = write(v, j['accessors'][p['attributes'][name]]['componentType'], j['accessors'][p['attributes'][name]]['type'], **extra)
            p['attributes'] = attrs; p['indices'] = write(tri2.ravel().astype(np.uint32), 5125, 'SCALAR')
    for im in j['images']:
        pic = Image.open(io.BytesIO(raw(im['bufferView']))).convert('RGB').resize((PAINT, PAINT), Image.LANCZOS); o = io.BytesIO(); pic.save(o, 'JPEG', quality=85); im['bufferView'] = view(o.getvalue()); im['mimeType'] = 'image/jpeg'
    j.update(accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))])
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' '*(-len(t) % 4)
    open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(t)+len(buf))+struct.pack('<II', len(t), 0x4E4F534A)+t+struct.pack('<II', len(buf), 0x004E4942)+bytes(buf))

if __name__ == '__main__':
    os.makedirs(os.path.join(HERE, 'far'), exist_ok=True)
    for land in sys.argv[1:] or LANDS:
        far(os.path.join(HERE, 'houses', land+'.glb'), os.path.join(HERE, 'far', land+'.glb'), THIN.get(land, CELL)); print(land)
