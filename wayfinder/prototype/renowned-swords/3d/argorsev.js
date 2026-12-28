// PROTOTYPE, throwaway. Argorsev with the Roots: the Spread roots hilt of the wood school, with a little old work.
// Numbers are millimeters; meshes are in meters. The stone is at 0 and the blade goes up.
import * as T from 'three';
import { SCHOOLS, blade, engraving, stone, tube, hoop, sweep } from '../../../../world/models/swords/sword.js';

const MM = 0.001;
const V = (x, y, z = 0) => new T.Vector3(x * MM, y * MM, z * MM);

export const INFO = { name: 'Argorsev', core: 0x000000, light: 0, tip: 1.19 };

const SPEC = SCHOOLS.wood.blades[0]; // the Leaf

export function bladeMesh() {
  const material = new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.28, side: T.DoubleSide });
  material.map = engraving(SPEC, '#777');
  material.bumpMap = engraving(SPEC, '#000'); material.bumpScale = 2.2;
  return Object.assign(new T.Mesh(blade(SPEC), material), { name: 'blade' });
}

// ---------- materials ----------
const metal = (color, roughness) => new T.MeshStandardMaterial({ color, metalness: 0.85, roughness, side: T.DoubleSide });
const astrel = metal(0xe6e8e3, 0.26), sanc = metal(0xa8432f, 0.2);
const bronze = new T.MeshStandardMaterial({ metalness: 0.9, roughness: 0.4, side: T.DoubleSide, vertexColors: true });
const hide = (color) => new T.MeshStandardMaterial({ color, roughness: 0.7 });
const leather = hide(0x4a3426), cord = hide(0x6e5640);

// old bronze with green in the hollows, painted on the corners so that the .glb file keeps it
const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k);
  const mix = (a, b, t) => a + (b - a) * t;
  const face = (d) => mix(mix(hash(i, j, k + d), hash(i + 1, j, k + d), u), mix(hash(i, j + 1, k + d), hash(i + 1, j + 1, k + d), u), v);
  return mix(face(0), face(1), w);
}
function aged(g) {
  const p = g.attributes.position, colors = [], base = new T.Color(0xb4a47c), patina = new T.Color(0x2c3322);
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
  const school = SCHOOLS.wood.hilts[0].build(); // Spread roots
  add('roots', bronze, ...school.parts.metal.map(aged));
  add('leather', leather, ...school.parts.leather);
  add('cord', cord, ...school.parts.cord);

  // a band of Astrel around a root, from one part of its length to the other; the two long roots as in sword.js
  const ROOTS = [
    { width: 38, sweepBy: 0.42, points: (s, z) => [[s * 8, -62, z * 14], [s * 40, -28, z * 24], [s * 44, 10, z * 26], [s * 90, 30, z * 12], [s * 140, 14, z * 4], [s * 196, 58, 0]] },
    { width: 31, sweepBy: -0.42 * 0.35, points: (s, z) => [[-s * 10, -52, z * 20], [s * 20, -34, z * 30], [s * 62, -22, z * 22], [s * 112, -6, z * 6], [s * 160, -26, z * 14], [s * 176, -70, 0]] },
  ];
  const radius = (root, t) => (root.width / 2) * (1 - 0.85 * t) + 0.5;
  const band = (root, curve, from, to, k, point) => {
    const points = Array.from({ length: 6 }, (_, i) => curve.getPointAt(from + ((to - from) * i) / 5));
    if (point) points.push(points[5].clone().addScaledVector(curve.getTangentAt(1), 7 * MM));
    const size = radius(root, from) * 1.15 + 1.2;
    add('astrel', astrel, sweep(tube(points, (t) => (point ? size * (1 - 0.85 * t) : size) * MM, { seg: 40, round: 16 }), k));
  };
  for (const s of [-1, 1]) for (const z of [-1, 1]) for (const root of ROOTS) {
    const curve = new T.CatmullRomCurve3(root.points(s, z).map((p) => V(...p)));
    const k = z * root.sweepBy;
    band(root, curve, 0.86, 1, k, true); // the cap on the end

    // the tie, where the drawing has it: at the fourth point of the root
    const at = curve.getPoint(3 / 5);
    let near = 0;
    for (let i = 1; i <= 200; i++) if (curve.getPointAt(i / 200).distanceTo(at) < curve.getPointAt(near).distanceTo(at)) near = i / 200;
    band(root, curve, near - 0.025, near + 0.025, k, false);
  }

  // red Venross stones in seats of Astrel
  const setting = (x, y, z, r, side) => {
    add('astrel', astrel, hoop(r + 2, r + 2, 3).translate(x * MM, y * MM, side * z * MM));
    add('venross', sanc, new T.SphereGeometry(r * MM, 24, 16).scale(1, 1, 0.65).translate(x * MM, y * MM, side * z * MM));
  };
  for (const side of [-1, 1]) {
    for (const x of [-1, 1]) setting(x * 90, 30, 12 + 0.42 * 60 + radius(ROOTS[0], 0.55) + 4, 10, side); // on the fork
    setting(0, -345, 45, 13, side); // on the pommel, in front of its rings
  }

  // two thin Astrel rings on the grip
  for (const y of [-52, -294]) add('astrel', astrel, hoop(23, 23 * 0.86, 3.5).rotateX(Math.PI / 2).translate(0, y * MM, 0));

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
