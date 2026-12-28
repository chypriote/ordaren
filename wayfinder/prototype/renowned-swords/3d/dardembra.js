// PROTOTYPE, throwaway. Dardembra with the Storm star hilt of the metal school, worn from daily use.
// Numbers are millimeters; meshes are in meters. The stone is at 0 and the blade goes up.
import * as T from 'three';
import { SCHOOLS, shapeBlade, blade, engraving, stone, tube } from '../../../../world/models/swords/sword.js';

const MM = 0.001;
const V = (x, y, z = 0) => new T.Vector3(x * MM, y * MM, z * MM);
// the same seed for the same numbers, so the wear is the same in each file
let seed = 5;
const rand = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);

export const INFO = { name: 'Dardembra', core: 0x9a5cff, light: 0.005, tip: 1.26 };

// ---------- the blade: the needle, its lightning faint from polish, many scratches ----------
const SPEC = shapeBlade({
  name: 'Needle',
  right: [[29, 25], [27, 500], [20, 900], [12, 1130], [0, 1260, 1]],
  left: [[-29, 25], [-27, 500], [-20, 900], [-12, 1130]],
  mid: [[0, 30], [0, 700], [0, 1260]],
  marks: SCHOOLS.metal.blades[0].marks,
});

const SCRATCHES = Array.from({ length: 90 }, () => {
  const y = rand(70, 1150), x = rand(-22, 18) * (1 - (0.6 * y) / 1260);
  return [x, y, rand(-14, 14), rand(-9, 22), rand(0.5, 1.3), rand(0.3, 0.75)];
});

function scratched(map, color) {
  const c = map.image, ctx = c.getContext('2d');
  const sx = (x) => ((x + 200) / 400) * c.width, sy = (y) => (1 - y / 1450) * c.height;
  ctx.strokeStyle = color;
  for (const [x, y, dx, dy, width, alpha] of SCRATCHES) {
    ctx.globalAlpha = alpha; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(sx(x), sy(y)); ctx.lineTo(sx(x + dx), sy(y + dy)); ctx.stroke();
  }
  map.needsUpdate = true;
  return map;
}

export function bladeMesh() {
  const material = new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.22, side: T.DoubleSide });
  material.map = scratched(engraving(SPEC, '#a4a4a4'), '#4a4a4a');
  material.bumpMap = scratched(engraving(SPEC, '#808080'), '#404040'); material.bumpScale = 2.2;
  return Object.assign(new T.Mesh(blade(SPEC), material), { name: 'blade' });
}

// ---------- the hilt ----------
// A scratch on a face of a ray of the star. The ray goes from the middle to (x, y); t runs along it,
// s runs from the edge of the face to its ridge. w and d are the half width and depth at the middle.
function onRay([x, y, w, d], t, s, side, face) {
  const long = Math.hypot(x, y), nx = -y / long, ny = x / long, wide = w * (1 - t) * (1 - s) * side;
  return V(x * t + nx * wide, y * t + ny * wide, face * (d * (1 - t) * s + 0.4));
}
const RAYS = [[250, 0, 32, 36], [-250, 0, 32, 36], [0, 150, 24, 34], [76, 76, 23, 32], [-76, 76, 23, 32], [76, -76, 23, 32], [-76, -76, 23, 32]];

export function hilt() {
  const group = new T.Group();
  const add = (name, material, ...list) => {
    for (const g of list) group.add(Object.assign(new T.Mesh(g, material), { name }));
  };
  const { parts } = SCHOOLS.metal.hilts[2].build(); // Storm star

  add('bright', new T.MeshStandardMaterial({ color: 0xc4c7cc, metalness: 1, roughness: 0.42, side: T.DoubleSide, flatShading: true }), ...parts.bright, new T.CylinderGeometry(15 * MM, 7 * MM, 22 * MM, 4).translate(0, -354 * MM, 0));

  const scratch = new T.MeshStandardMaterial({ color: 0x55565a, metalness: 0.8, roughness: 0.7 });
  for (let i = 0; i < 46; i++) {
    const ray = RAYS[i % RAYS.length], side = rand() < 0.5 ? -1 : 1, face = i % 2 ? -1 : 1;
    const t = rand(0.15, 0.6), s = rand(0.15, 0.75);
    add('scratches', scratch, tube([onRay(ray, t, s, side, face), onRay(ray, t + rand(0.05, 0.18), Math.min(0.9, Math.max(0.1, s + rand(-0.35, 0.35))), side, face)], rand(0.0004, 0.0008), { seg: 6, round: 5 }));
  }

  // the old leather, dark where the hand holds it
  const [leather] = parts.leather, p = leather.attributes.position, colors = [];
  for (let i = 0; i < p.count; i++) {
    const worn = 1 - 0.6 * Math.max(0, 1 - ((p.getY(i) / MM + 130) / 90) ** 2);
    colors.push(worn, worn, worn);
  }
  leather.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  add('leather', new T.MeshStandardMaterial({ color: 0x5d4434, roughness: 0.72, vertexColors: true }), leather);
  add('cord', new T.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.7 }), ...parts.cord);

  // a newer strip of a different color at the end of the grip, with a loose end
  const tan = new T.MeshStandardMaterial({ color: 0x9a7a52, roughness: 0.75 });
  const radius = (y) => 17.2 * (1 + 0.14 * Math.sin(Math.PI * Math.min(1, (-28 - y) / 320))) + 1.2;
  const strip = (y) => V(0, y);
  add('new-strip', tan, tube(Array.from({ length: 9 }, (_, i) => strip(-272 - (74 * i) / 8)), (t) => radius(-272 - 74 * t) * MM, { seg: 40, round: 32, flat: 0.9 }));
  add('new-strip', tan, tube(Array.from({ length: 145 }, (_, i) => {
    const t = i / 144, y = -276 - 66 * t, a = t * 6 * Math.PI * 2, r = radius(y) + 0.6;
    return V(Math.cos(a) * r, y, Math.sin(a) * r * 0.9);
  }), 0.0022, { seg: 288, round: 8 }));
  add('new-strip', tan, tube([V(17, -276), V(31, -292), V(27, -312), V(33, -322)], 0.0016, { seg: 30, round: 8 }));

  // the stone and its core
  const gem = stone();
  for (const z of [-1, 1]) {
    const shell = new T.Mesh(gem.shell, new T.MeshPhysicalMaterial({ color: 0x3b1f70, emissive: 0x3b1f70, emissiveIntensity: 0.3, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.5, flatShading: true, depthWrite: false }));
    const core = new T.Mesh(gem.core, new T.MeshBasicMaterial({ color: new T.Color(0x9a5cff).multiplyScalar(4.2) }));
    core.position.set(0, 0, z * 33 * MM); shell.position.copy(core.position);
    shell.scale.set(1.2, 1.2, 0.65); core.scale.set(1.15, 1.15, 0.6); shell.renderOrder = 1;
    core.name = 'core'; shell.name = 'stone';
    group.add(core, shell);
  }
  return group;
}
