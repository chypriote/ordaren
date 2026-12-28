// PROTOTYPE, throwaway. Dongreval with the Fountain: the fountain hilt of the water school, with small blue stones at the ends.
// Numbers are millimeters; meshes are in meters. The stone is at 0 and the blade goes up.
import * as T from 'three';
import { SCHOOLS, blade, engraving, stone, hoop } from '../../../../world/models/swords/sword.js';

const MM = 0.001;

export const INFO = { name: 'Dongreval', core: 0x000000, light: 0, tip: 1.4 };

const SPEC = SCHOOLS.water.blades.find((b) => b.name === 'Ripple'); // the narrow, straight one

export function bladeMesh() {
  const material = new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.28, side: T.DoubleSide });
  material.map = engraving(SPEC, '#777');
  material.bumpMap = engraving(SPEC, '#000'); material.bumpScale = 2.2;
  return Object.assign(new T.Mesh(blade(SPEC), material), { name: 'blade' });
}

// ---------- materials ----------
const astrel = new T.MeshStandardMaterial({ color: 0xe6e8e3, metalness: 0.85, roughness: 0.26, side: T.DoubleSide });
const sanc = new T.MeshStandardMaterial({ color: 0xa8432f, metalness: 0.85, roughness: 0.2, side: T.DoubleSide });
const steel = new T.MeshStandardMaterial({ metalness: 0.9, roughness: 0.28, side: T.DoubleSide, vertexColors: true });
const hide = (color) => new T.MeshStandardMaterial({ color, roughness: 0.7 });
const leather = hide(0x1d3644), cord = hide(0x34586a);
// small magical stones, whole, as people wear them in amulets; the same colors as a water stone in the school swords
const stoneShell = new T.MeshPhysicalMaterial({ color: 0x123c72, emissive: 0x123c72, emissiveIntensity: 0.3, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.5, flatShading: true, depthWrite: false });
const stoneCore = new T.MeshBasicMaterial({ color: new T.Color(0x2f93ff).multiplyScalar(2.6) }); // weaker than in a living sword

// pale metal with sea green in the hollows, painted on the corners so that the .glb file keeps it
const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k);
  const mix = (a, b, t) => a + (b - a) * t;
  const face = (d) => mix(mix(hash(i, j, k + d), hash(i + 1, j, k + d), u), mix(hash(i, j + 1, k + d), hash(i + 1, j + 1, k + d), u), v);
  return mix(face(0), face(1), w);
}
function aged(g) {
  const p = g.attributes.position, colors = [], base = new T.Color(0xc3ccd0), patina = new T.Color(0x4f7078);
  for (let i = 0; i < p.count; i++) {
    const at = (size) => noise(p.getX(i) / MM / size, p.getY(i) / MM / size, p.getZ(i) / MM / size);
    const t = Math.max(0, Math.min(1, (at(16) * 0.65 + at(7) * 0.35 - 0.42) / 0.3));
    const color = base.clone().lerp(patina, t * t * (3 - 2 * t) * 0.7);
    colors.push(color.r, color.g, color.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return g;
}

export function hilt() {
  const group = new T.Group();
  const add = (name, material, ...list) => {
    for (const g of list) group.add(Object.assign(new T.Mesh(g, material), { name }));
  };
  const school = SCHOOLS.water.hilts[1].build(); // Fountain
  // the drops at the ends of the jets are the only lathes with 20 sides: gemstones take their places
  const drops = school.parts.main.filter((g) => g.parameters?.segments === 20);
  add('fountain', steel, ...school.parts.main.filter((g) => !drops.includes(g)).map(aged));
  add('leather', leather, ...school.parts.leather);
  add('cord', cord, ...school.parts.cord);

  // one small stone and its shining core, k times the size of the stone in the middle of a sword
  const small = stone();
  const setStone = (x, y, z, k) => {
    const shell = new T.Mesh(small.shell, stoneShell), core = new T.Mesh(small.core, stoneCore);
    for (const m of [shell, core]) { m.position.set(x, y, z); group.add(m); }
    shell.scale.setScalar(k); core.scale.setScalar(k * 1.15);
    shell.name = 'stones'; core.name = 'core'; shell.renderOrder = 1;
  };
  for (const old of drops) {
    old.computeBoundingBox();
    const box = old.boundingBox, r = Math.round((box.max.x - box.min.x) / 2 / MM);
    // each stone hangs from the end of its jet: [distance from the grip line, height] of the end, from sword.js
    const [out, up] = r > 11 ? [194, -110] : r > 9 ? [158, -20] : [116, 88];
    const x = box.min.x + box.max.x, z = box.min.z + box.max.z, away = Math.hypot(x, z);
    const k = r / 15, half = 25 * k, at = [(x / away) * out * MM, (up - half - 3) * MM, (z / away) * out * MM];
    setStone(...at, k);
    const cap = new T.LatheGeometry([[0.62 * half, 0.55 * half], [0.34 * half, 1.05 * half], [0, 1.25 * half]].map(([d, h]) => new T.Vector2(d * MM, h * MM)), 16);
    add('astrel', astrel, cap.translate(...at));
  }

  // one stone on each face of the pommel, in a seat of Astrel
  for (const side of [-1, 1]) {
    setStone(0, -374 * MM, side * 32 * MM, 0.6);
    add('astrel', astrel, hoop(14, 17, 2.5).translate(0, -374 * MM, side * 31 * MM));
  }

  // red Venross at the bottom of the pommel, in a ring of Astrel
  add('venross', sanc, new T.SphereGeometry(19 * MM, 32, 20).scale(1, 0.9, 1).translate(0, -416 * MM, 0));
  add('astrel', astrel, hoop(17, 17, 3.5).rotateX(Math.PI / 2).translate(0, -406 * MM, 0));

  // two thin Astrel rings on the grip
  for (const y of [-52, -284]) add('astrel', astrel, hoop(20, 20 * 0.86, 3).rotateX(Math.PI / 2).translate(0, y * MM, 0));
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
