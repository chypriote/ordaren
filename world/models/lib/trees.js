// The painted trees of trees/, for any page. T is the three.js of the page.
// Each tree is one geometry and one image: { geo, map, size } with size = [width, height, depth] in meters.
const images = {};
export async function trees(T, ...names) {
  return Promise.all(names.map(async name => {
    const b = await (await fetch(new URL('../trees/' + name + '.glb', import.meta.url))).arrayBuffer(), n = new DataView(b).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))), data = 28 + n, geo = new T.BufferGeometry();
    // the files store short numbers (KHR_mesh_quantization). The page gets plain ones
    const { translation: at, scale } = j.nodes[0];
    ['position', 'normal', 'uv', 'color'].forEach((k, i) => {
      const a = j.accessors[i], v = j.bufferViews[i], Type = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array }[a.componentType], raw = new Type(b, data + v.byteOffset, v.byteLength / Type.BYTES_PER_ELEMENT);
      const size = k == 'uv' ? 2 : 3, step = v.byteStride / Type.BYTES_PER_ELEMENT, full = a.normalized ? { 5120: 127, 5121: 255, 5123: 65535 }[a.componentType] : 1, out = new Float32Array(a.count * size);
      for (let q = 0; q < a.count; q++) for (let c = 0; c < size; c++) out[q * size + c] = i ? raw[q * step + c] / full : raw[q * step + c] * scale[c] + at[c];
      geo.setAttribute(k, new T.BufferAttribute(out, size));
    });
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const url = new URL('../trees/' + j.images[0].uri, import.meta.url).href;
    const map = new T.Texture(await (images[url] ??= fetch(url).then(r => r.blob()).then(createImageBitmap)));
    map.flipY = false; map.anisotropy = 8; if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace; map.needsUpdate = true;
    const s = geo.boundingBox.getSize(new T.Vector3());
    return { geo, map, size: [s.x, geo.boundingBox.max.y, s.z] };
  }));
}
// the surface of a painted tree
export const paint = (T, tree, o) => new T.MeshLambertMaterial({ map: tree.map, vertexColors: true, side: T.DoubleSide, ...o });
