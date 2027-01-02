// The painted market stalls. stalls.glb holds the shapes and the goods, made by build.py. This file puts them together
// for a town: the land of the town gives the shapes, and the trade table of the world gives the goods.
// One unit is one meter, and the front of a stall looks toward +z. The page needs an import map with "three" and "three/addons/".
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// the places on each shape where a set of goods lies: [x, height, z]
const two = (y, z = .75, x = .82) => [[-x, y, z], [x, y, z]];
export const SHAPES = {
  'linen-roof': two(.96), 'straw-roof': two(.92), 'stone-counter': two(.9), 'reed-roof': two(.86),
  'bark-roof': two(.88), 'lean-to': two(.7), mat: two(.05, .42), 'hand-cart': [[0, .94, 0]],
};
// how often each land builds each shape
const LAND = {
  varagne: { 'linen-roof': 4, 'straw-roof': 3, mat: 1.5, 'lean-to': 1.5 },
  neresol: { 'stone-counter': 6, mat: 2, 'lean-to': 2 },
  water: { 'reed-roof': 6, mat: 2, 'lean-to': 2 },          // Tranelle on the water
  dry: { 'bark-roof': 6, mat: 2, 'lean-to': 2 },            // Tranelle on dry ground
};
// the towns of Tranelle whose market stands at the water
const WATER = ['Caldrun', 'Selmarc', 'Narmay'];
// where caravans stop, a trader can sell from the cart
const CARTS = ['Campouvre', 'Benarve', 'Luscet', 'Zommar', 'Bandur', 'Bevvig', 'Foscar', 'Coflens', 'Valmor'];
export const TOWNS = ['Solvano', 'Vauquet', 'Campouvre', 'Benarve', 'Luscet', 'Maigel', 'Durrive', 'Labrig',
  'Zommar', 'Bandur', 'Galzot', 'Mezzau', 'Girest', 'Ruvalda', 'Bevvig', 'Foscar', 'Ferrun', 'Coflens', 'Narmay', 'Caldrun', 'Selmarc', 'Valmor'];

const GRAINS = ['orzina', 'debru', 'cacino'];
const TRADE = ['colored_stones', 'salt', 'linen_and_oil', 'metal', 'mebrun', 'sazur', 'wood', 'dried_fish', 'charcoal', 'spices'];
// food of the town that the trade table does not count, and bread: the more, the more often on a stall
const EVERYWHERE = { bread: 4, beans: 2, bulbs: 2 };
const FAR = .25;        // each good of the world comes this far: a little of everything moves
const REACH = 1.5;      // a town shares shapes with a town of another land that is near, and less with each degree

const root = new URL('../../../', import.meta.url);
const table = async (path) => {
  const [head, ...rows] = (await (await fetch(new URL(path, root))).text()).trim().split(/\r?\n/).map((l) => l.split(','));
  return new Map(rows.map((r) => [r[0], Object.fromEntries(head.map((h, i) => [h, r[i]]))]));
};

let scene, goods, folders, places;
export async function loadStalls() {
  if (scene) return;
  const [file, g, f, p] = await Promise.all([new GLTFLoader().loadAsync(new URL('stalls.glb', import.meta.url).href),
    table('base/first-day/goods-of-places.csv'), table('base/land/provinces.csv'), fetch(new URL('base/land/places.json', root)).then((r) => r.json())]);
  goods = g; folders = f; places = new Map(p.map((q) => [q.n, q])); scene = file.scene; scene.updateMatrixWorld(true);
}

// provinces.csv has no row for Ferrun, which is in Tranelle
const landOf = (town) => {
  const land = (folders.get(town)?.folder ?? 'tranelle').split('/')[0];
  return land !== 'tranelle' ? land : WATER.includes(town) ? 'water' : 'dry';
};

export function shapesOf(town) {
  const own = landOf(town), out = { ...LAND[own] }, at = places.get(town);
  for (const other of TOWNS) {
    const land = landOf(other);
    if (land === own) continue;
    const q = places.get(other), near = Math.exp(-Math.hypot(q.x - at.x, q.y - at.y) / REACH);
    for (const [shape, n] of Object.entries(LAND[land])) out[shape] = (out[shape] || 0) + n * near * .3;
  }
  if (town === 'Durrive') out['reed-roof'] = 3;      // the town cuts reeds for its roofs
  if (CARTS.includes(town)) out['hand-cart'] = 1.5;
  return out;
}

export function goodsOf(town) {
  const row = goods.get(town), out = { ...EVERYWHERE };
  for (const k of TRADE) out[k] = Number(row[k]) + FAR;
  for (const k of GRAINS) out[k] = Number(row[k]) + Number(row['wants_' + k]) * .2;     // what it grows, and a part of what it buys
  return out;
}

// n stalls of a town: [{ shape, goods: [one or two names] }]. The same seed gives the same stalls.
export function townStalls(town, n, seed = 7) {
  for (const c of town) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647;
  const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = (weights) => { let q = R() * Object.values(weights).reduce((a, b) => a + b, 0); return Object.keys(weights).find((k) => (q -= weights[k]) <= 0); };
  const shapes = shapesOf(town), wares = goodsOf(town);
  return Array.from({ length: n }, () => { const shape = pick(shapes); return { shape, goods: SHAPES[shape].map(() => pick(wares)) }; });
}

const meshes = (name) => { const out = []; scene.getObjectByName(name).traverse((o) => o.isMesh && out.push(o)); return out; };

// one geometry for one stall, so that a page can draw many copies at once: { geo, map }
export function merged({ shape, goods: wares }) {
  const list = { position: [], normal: [], uv: [], color: [] }; let map;
  const add = (name, at = [0, 0, 0]) => {
    for (const m of meshes(name)) {
      map = m.material.map;
      const index = m.geometry.index, count = index ? index.count : m.geometry.attributes.position.count;
      const p = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m.matrixWorld);
      for (let j = 0; j < count; j++) {
        const i = index ? index.getX(j) : j, a = m.geometry.attributes;
        p.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld); list.position.push(p.x + at[0], p.y + at[1], p.z + at[2]);
        p.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); list.normal.push(p.x, p.y, p.z);
        list.uv.push(a.uv.getX(i), a.uv.getY(i));
        list.color.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i));
      }
    }
  };
  add(shape); wares.forEach((g, i) => add('goods-' + g, SHAPES[shape][i]));
  const geo = new T.BufferGeometry();
  for (const [k, v] of Object.entries(list)) geo.setAttribute(k, new T.Float32BufferAttribute(v, k === 'uv' ? 2 : 3));
  return { geo, map };
}

const MAT = new Map();
export const material = (map) => MAT.get(map) ?? MAT.set(map, new T.MeshLambertMaterial({ map, vertexColors: true })).get(map);

const shadows = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
export function stall(choice) {
  const { geo, map } = merged(choice);
  return shadows(new T.Mesh(geo, material(map)));
}
// the oil lamp in a cage of the evening markets of Neresol
export function lamp() {
  const g = new T.Group();
  for (const name of ['lamp', 'lamp_light']) { const o = scene.getObjectByName(name).clone(); g.add(o); }
  return shadows(g);
}
// the lamp as [geometry, material] pairs, for a page that places its models with stamp() of buildings/painted.js
export function lampParts() {
  const glass = meshes('lamp_light')[0], g = new T.BufferGeometry(), a = glass.geometry.attributes;
  g.setIndex(glass.geometry.index);
  for (const name of ['position', 'normal', 'uv', 'color']) {
    const v = [];
    for (let i = 0; i < a[name].count; i++) for (let c = 0; c < a[name].itemSize; c++) v.push(a[name].getComponent(i, c));
    g.setAttribute(name, new T.Float32BufferAttribute(v, a[name].itemSize));
  }
  g.applyMatrix4(glass.matrixWorld);
  const { geo, map } = merged({ shape: 'lamp', goods: [] });
  return [[geo, material(map)], [g, glass.material]];
}
