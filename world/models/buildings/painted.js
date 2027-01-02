// The painted .glb models of picture/, for the city pages. The page needs an import map with "three" and "three/addons/"
import * as T from 'three';
import { build, here, rnd } from './kit.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// the painted file of each land that has one, and the names of its five plans in the order of houses.js
// keep: the vaults and the houses on trunks keep their own origin, and the city uses the ground of the code house
const LANDS = {
  dry: ['tranelle-dry', ['square', 'normal', 'barn', 'workshop', 'rich']],
  water: ['tranelle-water', ['square', 'normal', 'new-wing', 'work-floor', 'leading-family']],
  coast: ['tranelle-coast', ['small', 'normal', 'tide-store', 'carriers', 'rich']],
  varagne: ['varagne-villages', ['young', 'normal', 'two-children', 'dead-wing', 'rich']],
  vcity: ['varagne-cities', ['narrow', 'normal', 'weavers', 'old-hall', 'office']],
  nervil: ['neresol-villages', ['square', 'normal', 'corner', 'took-in', 'no-roof']],
  nercity: ['neresol-cities', ['narrow', 'normal', 'rented-floors', 'furnace', 'noble']],
  medrenne: ['medrenne', ['square', 'normal', 'grew', 'slope', 'work-roof']],
  olmiri: ['olmiri', ['small', 'normal', 'two-rounds', 'on-root', 'hanging'], 'keep'],
  sorenai: ['sorenai', ['round', 'normal', 'side-vault', 'cross-vault', 'blown-salt'], 'keep'],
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
    const [file, names, keep] = LANDS[k], scene = (await load('far/' + file)).scene;
    houses[k] = names.map(n => [...'abcd'].map(q => {
      const p = parts(scene.getObjectByName(`${n}-${q}`)), box = new T.Box3();
      for (const [g] of p) { g.computeBoundingBox(); box.union(g.boundingBox) }
      const c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3());
      if (!keep) for (const [g] of p) g.translate(-c.x, 0, -c.z);
      return keep ? { parts: p } : { parts: p, w: s.x, d: s.z };
    }));
  }));
}
export const house = (land, plan, model) => houses[land]?.[plan][model];

// a special building keeps its own origin: the middle of its ground
export async function loadSpecial(...names) {
  await Promise.all(names.map(async n => { specials[n] = parts((await load('special/' + n)).scene) }));
}
export const special = name => specials[name];

// For a page that draws with kit.js: stamp() puts a painted model at a place inside build() or on(), and withPainted() builds
let list;
export function stamp(parts, x = 0, y = 0, z = 0, ry = 0, s = 1) {
  list.push([parts, here().multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ry), new T.Vector3(...(s.length ? s : [s, s, s]))))]);
}
// a building of picture/city, inside build() or on()
export const cityModel = (name, x = 0, y = 0, z = 0, ry = 0, s = 1) => stamp(specials['../city/' + name], x, y, z, ry, s);
// one of the four models of one of the plans of a land, small enough for a plot of `room` meters
export function stampHouse(land, plans, x = 0, z = 0, ry = 0, room = 11) {
  const h = house(land, plans[Math.floor(rnd() * plans.length)], Math.floor(rnd() * 4)), s = Math.min(1, room / Math.max(h.w, h.d));
  stamp(h.parts, x, 0, z, ry, s);
  return { w: h.w * s, d: h.d * s };
}
export function withPainted(f) {
  const old = list, mine = list = [], G = build(f);
  for (const [parts, m] of mine) for (const [geometry, material] of parts) {
    const e = new T.Mesh(geometry, material); e.applyMatrix4(m); e.castShadow = e.receiveShadow = true; G.add(e);
  }
  list = old;
  return G;
}
