// PROTOTYPE, throwaway. Maforlis with the Vines: the One rock hilt of the earth school, under rich work.
// Numbers are millimeters; meshes are in meters. The stone is at 0 and the blade goes up.
import * as T from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import DATA from '../../../../world/models/swords/data.js';
import { SCHOOLS, blade, engraving, stone, tube, hoop, leaf } from '../../../../world/models/swords/sword.js';

const MM = 0.001;
const V = (x, y, z = 0) => new T.Vector3(x * MM, y * MM, z * MM);

export const INFO = { name: 'Maforlis', core: 0x000000, light: 0, tip: 1.13 };

const SPEC = SCHOOLS.earth.blades[0]; // the Slab: wide, with a square tip and layers of rock

export function bladeMesh() {
  const material = new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.28, side: T.DoubleSide });
  material.map = engraving(SPEC, '#777');
  material.bumpMap = engraving(SPEC, '#000'); material.bumpScale = 2.2;
  return Object.assign(new T.Mesh(blade(SPEC), material), { name: 'blade' });
}

// ---------- the rare metals and the rock ----------
const metal = (color, roughness) => new T.MeshStandardMaterial({ color, metalness: 0.85, roughness, side: T.DoubleSide });
const astrel = metal(0xe6e8e3, 0.26), sanc = metal(0xa8432f, 0.32), foy = metal(0x5f7f4e, 0.4), moltren = metal(0x35507a, 0.2);
const rock = new T.MeshStandardMaterial({ roughness: 0.96, vertexColors: true });
const leather = new T.MeshStandardMaterial({ color: 0x4a3426, roughness: 0.7 });

// One petal from the heart of a flower: narrow at the root, round near the end, its tip bent up.
function petal(x, y, angle, length, z, side) {
  const g = new T.SphereGeometry(1, 24, 16), p = g.attributes.position;
  const a = (angle * Math.PI) / 180;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getX(i) + 1) / 2, along = t * length;
    const across = p.getY(i) * length * 0.52 * (0.25 + 0.75 * t);
    const up = z + p.getZ(i) * 3 + length * 0.22 * t * t;
    p.setXYZ(i, (x + Math.cos(a) * along - Math.sin(a) * across) * MM, (y + Math.sin(a) * along + Math.cos(a) * across) * MM, side * up * MM);
  }
  // the back face of a flower is a mirror image, so turn its faces the right way again
  if (side < 0) for (let i = 0, id = g.index.array; i < id.length; i += 3) [id[i + 1], id[i + 2]] = [id[i + 2], id[i + 1]];
  g.computeVertexNormals();
  return g;
}

// ---------- stone: a chipped surface with grain, dark patches, pale veins and the cracks of the drawing ----------
const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k);
  const mix = (a, b, t) => a + (b - a) * t;
  const face = (d) => mix(mix(hash(i, j, k + d), hash(i + 1, j, k + d), u), mix(hash(i, j + 1, k + d), hash(i + 1, j + 1, k + d), u), v);
  return mix(face(0), face(1), w);
}
const CRACKS = DATA.earth.hilts[0].ops.filter((op) => op.t === 'carve').flatMap((op) => op.p.slice(1).map((b, i) => [op.p[i], b]));
function fromCrack(x, y) {
  return Math.min(...CRACKS.map(([[x0, y0], [x1, y1]]) => {
    const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - x0 - dx * t, y - y0 - dy * t);
  }));
}
function stony(geometry) {
  geometry.deleteAttribute('uv'); geometry.deleteAttribute('normal');
  const g = mergeVertices(new TessellateModifier(0.005, 12).modify(geometry));
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, colors = [];
  const base = new T.Color(0x8f8371), deep = new T.Color(0x4d453a), pale = new T.Color(0xc3bba9);
  for (let i = 0; i < p.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i), [x, y, z] = v.clone().divideScalar(MM).toArray();
    const at = (size, shift = 0) => noise(x / size + shift, y / size, z / size);
    const crack = fromCrack(x, y) + 2 * at(6, 9) - 1 < 2.2 ? 1 : 0;
    v.addScaledVector(new T.Vector3().fromBufferAttribute(n, i), ((at(22) - 0.5) * 9 + (at(7, 3) - 0.5) * 3.4 + (at(2.5, 5) - 0.5) * 1.3 - crack * 2.5) * MM);
    p.setXYZ(i, v.x, v.y, v.z);
    const color = base.clone().lerp(deep, Math.max(0, Math.min(1, (at(28, 11) - 0.45) * 3.5)));
    if (Math.abs(at(34, 23) - 0.5) < 0.022) color.lerp(pale, 0.8);
    color.multiplyScalar(0.7 + 0.6 * at(2.6, 31));
    if (at(2, 41) > 0.76) color.multiplyScalar(0.45);
    if (crack) color.multiplyScalar(0.3);
    colors.push(color.r, color.g, color.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals(); // shared corners keep the .glb file small
  return g;
}

export function hilt() {
  const group = new T.Group();
  const add = (name, material, ...list) => {
    for (const g of list) group.add(Object.assign(new T.Mesh(g, material), { name }));
  };
  const school = SCHOOLS.earth.hilts[0].build(); // One rock
  add('rock', rock, ...school.parts.main.map(stony));

  // the height of the rock and of the blade at (x, y), on the front (side 1) or the back (-1)
  const under = [bladeMesh(), ...group.children.filter((m) => m.name === 'rock')];
  const ray = new T.Raycaster();
  const surface = (x, y, side) => {
    ray.set(V(x, y, side * 300), new T.Vector3(0, 0, -side));
    const [hit] = ray.intersectObjects(under);
    return hit ? Math.abs(hit.point.z) / MM : 0;
  };

  // a vine lies on what is under it; where nothing is, it keeps its height
  const vine = (points, width, side) => {
    const flat = new T.CatmullRomCurve3(points.map(([x, y]) => V(x, y))).getSpacedPoints(60);
    let last = 12;
    const z = flat.map((p) => { const h = surface(p.x / MM, p.y / MM, side); return (last = h || last); });
    const smooth = z.map((_, i) => Math.max(z[i], (z[Math.max(0, i - 3)] + z[i] + z[Math.min(60, i + 3)]) / 3));
    add('vines', foy, tube(flat.map((p, i) => V(p.x / MM, p.y / MM, side * (smooth[i] + width * 0.3))), (t) => (width / 2) * (1 - 0.25 * t) * MM, { seg: 120, round: 10 }));
  };
  const foliage = (x, y, angle, size, side) => add('leaves', foy, leaf(x, y, angle, size, size * 0.28, side * ((surface(x, y, side) || 20) + 5))[0]);
  const bead = (name, material, x, y, z, r) => add(name, material, new T.SphereGeometry(r * MM, 24, 16).scale(1, 1, 0.6).translate(x * MM, y * MM, z * MM));
  const flower = (x, y, r, kind, heart, z, side) => {
    for (let i = 0; i < 5; i++) add(kind[0], kind[1], petal(x, y, 90 + i * 72, r, z, side));
    bead(heart[0], heart[1], x, y, side * (z + r * 0.12 + 4), r * 0.3);
    bead('flower-dots', astrel, x, y, side * (z + r * 0.12 + 4 + r * 0.17), r * 0.12);
  };
  const PALE = ['flowers-pale', astrel], RED = ['flowers-red', sanc];

  for (const side of [1, -1]) {
    for (const x of [-1, 1]) {
      vine([[x * 26, -26], [x * 58, -10], [x * 80, -34], [x * 112, -14], [x * 134, 22], [x * 164, 6]], 10, side);
      vine([[x * 24, 24], [x * 52, 56], [x * 30, 110], [x * 56, 176], [x * 36, 240]], 8, side);
      vine([[x * 8, -330], [x * 46, -346], [x * 60, -390], [x * 40, -430]], 8, side);
      for (const [lx, ly, angle, size] of [[58, -10, 90 - x * 20, 44], [84, -32, -90 + x * 30, 38], [126, 12, 90 + x * 10, 46],
        [34, 100, 90 + x * 40, 36], [54, 172, 90 + x * 30, 34], [38, 234, 90, 30], [56, -366, 90 - x * 60, 30]]) {
        foliage(x * lx, ly, angle, size, side);
      }
      flower(x * 166, 6, 50, PALE, RED, (surface(x * 150, 6, side) || 30) + 4, side);
      flower(x * 100, 40, 28, RED, PALE, (surface(x * 100, 40, side) || 36) + 9, side);
      const z = surface(x * 56, -40, side) || 36;
      add('bead-seats', astrel, hoop(12, 12, 2.5).translate(x * 56 * MM, -40 * MM, side * (z + 2) * MM));
      bead('beads', moltren, x * 56, -40, side * (z + 2), 9);
    }
    flower(0, -386, 46, RED, PALE, (surface(0, -386, side) || 40) + 4, side);
  }

  // the grip: leather, crossed Astrel wire and three rings with red Venross, from the guard to the pommel
  const along = (t) => -44 - 280 * t;
  add('grip', leather, tube(Array.from({ length: 9 }, (_, i) => V(0, along(i / 8))), (t) => 0.021 * (1 + 0.1 * Math.sin(Math.PI * t)), { seg: 100, round: 32, flat: 0.86 }));
  for (const turn of [1, -1]) {
    add('wire', astrel, tube(Array.from({ length: 217 }, (_, i) => {
      const t = i / 216, a = turn * t * 9 * Math.PI * 2, r = 21.6 * (1 + 0.1 * Math.sin(Math.PI * t));
      return V(Math.cos(a) * r, along(t), Math.sin(a) * r * 0.86);
    }), 0.0013, { seg: 432, round: 8 }));
  }
  for (const [y, r] of [[-78, 24], [-184, 25], [-294, 24]]) {
    for (const [dy, size] of [[-8, 4], [8, 4]]) add('rings', astrel, hoop(r, r * 0.86, size).rotateX(Math.PI / 2).translate(0, (y + dy) * MM, 0));
    add('ring-bands', sanc, hoop(r, r * 0.86, 4.5).rotateX(Math.PI / 2).translate(0, y * MM, 0));
  }

  // the stone, dead: grey and without light
  const gem = stone();
  for (const side of [-1, 1]) {
    const shell = new T.Mesh(gem.shell, new T.MeshStandardMaterial({ color: 0x8b877c, roughness: 0.3, flatShading: true }));
    const core = new T.Mesh(gem.core, new T.MeshStandardMaterial({ color: 0x55524a, roughness: 0.6, flatShading: true }));
    shell.position.set(0, 0, side * school.stone.z); core.position.set(0, 0, side * (school.stone.z + 13 * MM));
    shell.scale.set(1.3, 1.3, 0.65); core.scale.set(0.9, 0.9, 0.3);
    shell.name = 'stone'; core.name = 'dead-core';
    group.add(shell, core);
  }
  return group;
}
