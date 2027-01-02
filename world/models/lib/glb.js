// A painted .glb for any page, without a loader. T is the three.js of the page.
// It reads the short numbers and the shared images of the files (KHR_mesh_quantization, KHR_texture_transform).
// Each part is one geometry and one image: { name, geo, map, at }. The parts of a wheel keep their axle in `at`.
const images = {};
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

export async function glb(T, path) {
  const url = new URL('../' + path + '.glb', import.meta.url), b = await (await fetch(url)).arrayBuffer();
  const n = new DataView(b).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))), data = 28 + n;
  const read = (i, size) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], Type = TYPES[a.componentType], wide = WIDE[a.type];
    const raw = new Type(b, data + (v.byteOffset || 0) + (a.byteOffset || 0)), step = v.byteStride ? v.byteStride / Type.BYTES_PER_ELEMENT : wide;
    const full = a.normalized ? { 5120: 127, 5121: 255, 5123: 65535 }[a.componentType] : 1, w = size || wide, out = new (size ? Float32Array : Uint32Array)(a.count * w);
    for (let q = 0; q < a.count; q++) for (let c = 0; c < w; c++) out[q * w + c] = raw[q * step + c] / full;
    return out;
  };
  const image = i => {
    const im = j.images[i], key = im.uri ? new URL(im.uri, url).href : url.href + '#' + i;
    return images[key] ??= (im.uri ? fetch(key).then(r => r.blob()) : Promise.resolve(new Blob([new Uint8Array(b, data + (j.bufferViews[im.bufferView].byteOffset || 0), j.bufferViews[im.bufferView].byteLength)], { type: im.mimeType }))).then(createImageBitmap);
  };
  const parts = [];
  for (const node of j.nodes) {
    if (node.mesh === undefined) continue;
    for (const p of j.meshes[node.mesh].primitives) {
      const geo = new T.BufferGeometry(), at = p.attributes, info = j.materials[p.material].pbrMetallicRoughness.baseColorTexture, move = info.extensions?.KHR_texture_transform;
      const pos = read(at.POSITION, 3), s = node.scale || [1, 1, 1], o = node.translation || [0, 0, 0];
      // a part that turns keeps its own middle: only the steps of the short numbers are taken out here
      const short = j.accessors[at.POSITION].componentType != 5126;
      for (let q = 0; q < pos.length; q++) pos[q] = pos[q] * s[q % 3] + (short ? o[q % 3] : 0);
      const uv = read(at.TEXCOORD_0, 2);
      if (move) for (let q = 0; q < uv.length; q++) uv[q] = uv[q] * move.scale[q % 2] + move.offset[q % 2];
      geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(read(at.NORMAL, 3), 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
      geo.setAttribute('color', new T.BufferAttribute(at.COLOR_0 === undefined ? new Float32Array(pos.length).fill(1) : read(at.COLOR_0, 3), 3));
      if (p.indices !== undefined) geo.setIndex(new T.BufferAttribute(read(p.indices), 1));
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      const map = new T.Texture(await image(j.textures[info.index].source));
      map.flipY = false; map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 8; if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace; map.needsUpdate = true;
      parts.push({ name: node.name, geo, map, at: short ? [0, 0, 0] : o });
    }
  }
  return parts;
}

// the parts of a file that stay together, as one geometry with its image. dz moves them sideways
export async function one(T, path, pick = () => true, dz = 0) {
  const list = (await glb(T, path)).filter(p => pick(p.name)), geo = new T.BufferGeometry;
  const all = list.map(p => p.geo.toNonIndexed().translate(p.at[0], p.at[1], p.at[2] + dz));
  for (const key of ['position', 'normal', 'uv', 'color']) {
    const a = new Float32Array(all.reduce((n, g) => n + g.attributes[key].array.length, 0)); let o = 0;
    for (const g of all) { a.set(g.attributes[key].array, o); o += g.attributes[key].array.length }
    geo.setAttribute(key, new T.BufferAttribute(a, all[0].attributes[key].itemSize));
  }
  geo.userData.map = list[0].map; geo.computeBoundingBox(); geo.computeBoundingSphere();
  return { geo, map: list[0].map };
}
