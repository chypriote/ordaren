# Makes a .glb of kit.py smaller, as the trees do: the numbers are stored short (KHR_mesh_quantization), and models with the
# same paint share one image file beside them. python3 shrink.py model.glb ...
import hashlib, json, os, struct, sys
import numpy as np

KIND = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def shrink(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); data = b[28+n:]
    if 'KHR_mesh_quantization' in j.get('extensionsUsed', []): return
    def view(i): v = j['bufferViews'][i]; o = v.get('byteOffset', 0); return data[o:o+v['byteLength']], v.get('byteStride')
    def read(i):
        a = j['accessors'][i]; raw, stride = view(a['bufferView']); t = KIND[a['componentType']]; w = WIDE[a['type']]; c = a['count']; size = t().itemsize*w
        raw = raw[a.get('byteOffset', 0):]; stride = stride or size
        return np.frombuffer(b''.join(raw[k*stride:k*stride+size] for k in range(c)), t).reshape(c, w)
    buf, views, acc = bytearray(), [], []
    def write(a, kind, shape, target, norm=False, **extra):
        a = np.ascontiguousarray(a); stride = a.itemsize*(a.shape[1] if a.ndim > 1 else 1); raw = a.tobytes()
        v = dict(buffer=0, byteOffset=len(buf), byteLength=len(raw), target=target)
        if target == 34962: v['byteStride'] = stride
        views.append(v); buf.extend(raw); buf.extend(bytes(-len(buf) % 4))
        d = dict(bufferView=len(views)-1, componentType=kind, count=len(a), type=shape, **extra)
        if norm: d['normalized'] = True
        acc.append(d); return len(acc)-1
    pad = lambda a, t: np.pad(a, ((0, 0), (0, 4-a.shape[1]))).astype(t)
    prims = [p for m in j['meshes'] for p in m['primitives']]
    uvs = np.concatenate([read(p['attributes']['TEXCOORD_0']) for p in prims]); lo = uvs.min(0); span = np.maximum(uvs.max(0)-lo, 1e-6)
    for node in j['nodes']:
        if 'mesh' not in node: continue
        assert 'rotation' not in node and 'scale' not in node and 'matrix' not in node
        mesh = j['meshes'][node['mesh']]; P = [read(p['attributes']['POSITION']) for p in mesh['primitives']]; A = np.concatenate(P)
        mid = (A.max(0)+A.min(0))/2; step = float((A.max(0)-A.min(0)).max())/65000 or 1.0
        node['translation'] = (np.array(node.get('translation', [0, 0, 0]))+mid).tolist(); node['scale'] = [step]*3
        for p, pos in zip(mesh['primitives'], P):
            at = p['attributes']; q = np.round((pos-mid)/step).astype(np.int16)
            new = dict(POSITION=write(pad(q, np.int16), 5122, 'VEC3', 34962, min=q.min(0).tolist(), max=q.max(0).tolist()))
            new['NORMAL'] = write(pad(np.round(read(at['NORMAL'])*127), np.int8), 5120, 'VEC3', 34962, True)
            new['TEXCOORD_0'] = write(np.round((read(at['TEXCOORD_0'])-lo)/span*65535).astype(np.uint16), 5123, 'VEC2', 34962, True)
            if 'COLOR_0' in at:
                c = read(at['COLOR_0']); c = c.astype('f4')/(1 if c.dtype == np.float32 else np.iinfo(c.dtype).max)
                if c.shape[1] == 3: c = np.pad(c, ((0, 0), (0, 1)), constant_values=1)
                new['COLOR_0'] = write(np.round(np.clip(c, 0, 1)*255).astype(np.uint8), 5121, 'VEC4', 34962, True)
            index = read(p['indices']).ravel(); short = len(pos) < 65535
            p['indices'] = write(index.astype(np.uint16 if short else np.uint32), 5123 if short else 5125, 'SCALAR', 34963)
            p['attributes'] = new
    images = []
    for im in j['images']:
        raw = view(im['bufferView'])[0]; name = 'paint-%s.%s' % (hashlib.sha1(raw).hexdigest()[:10], 'png' if raw[:4] == b'\x89PNG' else 'jpg')
        open(os.path.join(os.path.dirname(os.path.abspath(path)), name), 'wb').write(raw); images.append(dict(uri=name))
    for m in j['materials']:                # the places in the paint are stored from 0 to 1: this brings them back
        t = m['pbrMetallicRoughness']['baseColorTexture']; t.setdefault('extensions', {})['KHR_texture_transform'] = dict(offset=lo.tolist(), scale=span.tolist())
    j.update(accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))], images=images)
    j['extensionsUsed'] = sorted({*j.get('extensionsUsed', []), 'KHR_mesh_quantization', 'KHR_texture_transform'})
    j['extensionsRequired'] = sorted({*j.get('extensionsRequired', []), 'KHR_mesh_quantization', 'KHR_texture_transform'})
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' '*(-len(t) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(t)+len(buf))+struct.pack('<II', len(t), 0x4E4F534A)+t+struct.pack('<II', len(buf), 0x004E4942)+bytes(buf))

if __name__ == '__main__':
    for f in sys.argv[1:]: shrink(f)
