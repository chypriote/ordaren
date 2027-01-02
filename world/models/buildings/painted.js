// The painted .glb models of picture/, for the city pages. The page needs an import map with "three" and "three/addons/"
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// the painted file of each land that has one, and the names of its five plans in the order of houses.js
const LANDS = {
  dry: ['tranelle-dry', ['square', 'normal', 'barn', 'workshop', 'rich']],
};
const loader = new GLTFLoader(), load = path => loader.loadAsync(new URL('picture/' + path + '.glb', import.meta.url).href);

// all meshes of a node as [geometry, material], with plain numbers and the place of each node in the geometry
function parts(node) {
  const out = [];
  node.updateWorldMatrix(true, true);
  node.traverse(m => {
    if (!m.isMesh) return;
    const g = new T.BufferGeometry(); g.setIndex(m.geometry.index);
    for (const [name, a] of Object.entries(m.geometry.attributes)) {
      const v = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) v[i * a.itemSize + c] = a.getComponent(i, c);
      g.setAttribute(name, new T.BufferAttribute(v, a.itemSize));
    }
    g.applyMatrix4(m.matrixWorld);
    out.push([g, new T.MeshLambertMaterial({ map: m.material.map, vertexColors: !!g.attributes.color, side: T.DoubleSide })]);
  });
  return out;
}

const houses = {}, specials = {};
// houses[land][plan][model] = { parts, w, d }, with the middle of the house at the origin
export async function loadHouses(...lands) {
  await Promise.all(lands.map(async k => {
    const [file, names] = LANDS[k], scene = (await load('far/' + file)).scene;
    houses[k] = names.map(n => [...'abcd'].map(q => {
      const p = parts(scene.getObjectByName(`${n}-${q}`)), box = new T.Box3();
      for (const [g] of p) { g.computeBoundingBox(); box.union(g.boundingBox) }
      const c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3());
      for (const [g] of p) g.translate(-c.x, 0, -c.z);
      return { parts: p, w: s.x, d: s.z };
    }));
  }));
}
export const house = (land, plan, model) => houses[land]?.[plan][model];

// a strip of the paint of the painted buildings, for a roof that code draws. One image is 20 m wide. ts: meters of one texture place of kit.js
export function roofPaint(name, high, ts, color = '#ffffff') {
  const map = new T.TextureLoader().load(new URL('../lib/paint/' + name + '.jpg', import.meta.url).href);
  map.wrapS = map.wrapT = T.RepeatWrapping; map.colorSpace = T.SRGBColorSpace; map.repeat.set(ts / 20, ts / high);
  return new T.MeshLambertMaterial({ map, color, side: T.DoubleSide });
}

// make the paint of a loaded special building darker where(x) is true
export function shade(name, [r, g, b], where = () => true) {
  for (const [geo] of specials[name]) {
    const p = geo.attributes.position, c = geo.attributes.color;
    for (let i = 0; i < p.count; i++) if (where(p.getX(i))) c.setXYZ(i, c.getX(i) * r, c.getY(i) * g, c.getZ(i) * b);
  }
}

// a special building keeps its own origin: the middle of its ground
export async function loadSpecial(...names) {
  await Promise.all(names.map(async n => { specials[n] = parts((await load('special/' + n)).scene) }));
}
export const special = name => specials[name];
