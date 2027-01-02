// The painted trees of trees/, for any page. T is the three.js of the page.
// Each tree is one geometry and one image: { geo, map, size } with size = [width, height, depth] in meters.
export async function trees(T, ...names) {
  return Promise.all(names.map(async name => {
    const b = await (await fetch(new URL('../trees/' + name + '.glb', import.meta.url))).arrayBuffer(), n = new DataView(b).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))), bin = b.slice(28 + n);
    const view = i => bin.slice(j.bufferViews[i].byteOffset, j.bufferViews[i].byteOffset + j.bufferViews[i].byteLength), geo = new T.BufferGeometry();
    ['position', 'normal', 'uv', 'color'].forEach((k, i) => geo.setAttribute(k, new T.BufferAttribute(new Float32Array(view(i)), k == 'uv' ? 2 : 3)));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const map = new T.Texture(await createImageBitmap(new Blob([view(4)], { type: 'image/jpeg' })));
    map.flipY = false; map.anisotropy = 8; if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace; map.needsUpdate = true;
    const s = geo.boundingBox.getSize(new T.Vector3());
    return { geo, map, size: [s.x, geo.boundingBox.max.y, s.z] };
  }));
}
// the surface of a painted tree
export const paint = (T, tree, o) => new T.MeshLambertMaterial({ map: tree.map, vertexColors: true, side: T.DoubleSide, ...o });
