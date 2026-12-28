// PROTOTYPE, throwaway. Brangelnar with the Twist hilt, from the drawing of brangelnar.py.
// Numbers are millimeters; meshes are in meters. The stone is at 0 and the blade goes up.
import * as T from 'three';
import { shapeBlade, blade, engraving, stone, xAt, tube, sweep, hoop, ball, flameRadius, solid } from '../../../../world/models/swords/sword.js';

const MM = 0.001;
const V = (x, y, z = 0) => new T.Vector3(x * MM, y * MM, z * MM);

// ---------- the blade: the sabre, with flames, a line for the thick back, scratches and stains ----------
const mid = [[0, 30], [8, 600], [50, 940], [60, 1150], [-40, 1330]];
function marks() {
  const out = [];
  for (let i = 0, y = 40; y < 1330 * 0.72; i++, y += 150) {
    const s = i % 2 ? 1 : -1, c = xAt(mid, y);
    out.push({ p: [[c - s * 6, y], [c + s * 30, y + 70], [c + s * 4, y + 150], [c - s * 26, y + 215], [c - s * 4, y + 300]], w: 3.9 });
    out.push({ p: [[c + s * 16, y + 60], [c + s * 58, y + 130], [c + s * 46, y + 215]], w: 2.6 });
    out.push({ p: [[c - s * 14, y + 130], [c - s * 56, y + 180], [c - s * 52, y + 260]], w: 1.9 });
  }
  out.push({ p: [[-20, 40], [-14, 600], [10, 960], [16, 1100], [-30, 1300]], w: 1.8 });
  for (const [x, y, dx, dy] of [[-8, 300, 16, 34], [6, 420, -14, 22], [-12, 610, 22, 12], [10, 760, 26, 46], [30, 960, -18, 30], [0, 520, 12, -6], [50, 1040, 30, 8]]) {
    out.push({ p: [[x, y], [x + dx, y + dy]], w: 0.7 });
  }
  return out;
}

export const INFO = { name: 'Brangelnar', core: 0xff4a1e, light: 0.035, tip: 1.33 };

export const SPEC = shapeBlade({
  name: 'Sabre',
  right: [[30, 25], [36, 300], [58, 640], [112, 940], [138, 1090], [120, 1190], [60, 1270], [-40, 1330, 1]],
  left: [[-32, 25], [-30, 300], [-24, 640], [-6, 940], [6, 1090], [2, 1190], [-12, 1260]],
  mid, marks: marks(),
});

// the same seed for the same numbers, so the wear is the same in each file
let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function stains(map) {
  const c = map.image, ctx = c.getContext('2d');
  for (let i = 0; i < 90; i++) {
    const x = c.width * (0.3 + 0.55 * rand()), y = c.height * rand(), r = 6 + 34 * rand() ** 2;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(122,92,56,0.34)'); g.addColorStop(1, 'rgba(122,92,56,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  map.needsUpdate = true;
  return map;
}

export function bladeMesh() {
  const material = new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.27, side: T.DoubleSide });
  material.map = stains(engraving(SPEC, '#777'));
  material.bumpMap = engraving(SPEC, '#000'); material.bumpScale = 2.2;
  return Object.assign(new T.Mesh(blade(SPEC), material), { name: 'blade' });
}

// ---------- wear: Venross and Moltren lose their shine, as colors of the corners, so a .glb keeps them ----------
const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k);
  const mix = (a, b, t) => a + (b - a) * t;
  const face = (d) => mix(mix(hash(i, j, k + d), hash(i + 1, j, k + d), u), mix(hash(i, j + 1, k + d), hash(i + 1, j + 1, k + d), u), v);
  return mix(face(0), face(1), w);
}
function tarnish(g) {
  const p = g.attributes.position, colors = [];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = noise(x * 70, y * 70, z * 70) * 0.7 + noise(x * 190, y * 190, z * 190) * 0.3;
    const d = Math.min(1, Math.max(0, (n - 0.46) / 0.14));
    colors.push(1 - 0.6 * d, 1 - 0.1 * d, 1 - 0.1 * d);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return g;
}

// ---------- the materials of the world ----------
const metal = (color, roughness, extra) => new T.MeshStandardMaterial({ color, metalness: 0.9, roughness, side: T.DoubleSide, ...extra });
const astrel = metal(0xe6e8e3, 0.26);
const venross = metal(0xa8432f, 0.36, { vertexColors: true });
const moltren = metal(0x35507a, 0.22);
const polsier = metal(0x8d8983, 0.5);
const leather = new T.MeshStandardMaterial({ color: 0x4a3426, roughness: 0.75 });
const dark = new T.MeshStandardMaterial({ color: 0x17110c, roughness: 0.9 });

// ---------- the Twist hilt ----------
export function hilt() {
  const group = new T.Group();
  const add = (name, material, ...list) => {
    for (const g of list) group.add(Object.assign(new T.Mesh(material.vertexColors ? tarnish(g) : g, material), { name }));
  };
  const points = (list, side = 1, z = 0) => list.map(([x, y]) => V(side * x, y, z));
  const flame = (list, width, side, z = 0) => tube(points(list, side, z), flameRadius(width), { seg: 70, round: 18, flat: 0.6 });

  // the pale plate that holds the root of the blade, with flames cut into both faces
  const plate = solid([[-36, 10], [36, 10], [32, 72], [0, 120], [-32, 72]], 26, 3, 3);
  add('sleeve', astrel, plate.g);
  for (const z of [-1, 1]) {
    for (const line of [[[0, 34], [6, 48], [-4, 74], [0, 103]], [[26, 26], [8, 41], [22, 62], [6, 91]], [[-26, 26], [-8, 41], [-22, 62], [-6, 91]]]) {
      add('sleeve-cuts', dark, tube(points(line, 1, z * (plate.half + 0.3)), 0.0012, { seg: 40, round: 6 }));
    }
  }

  // the body around the stone, with a red ring on each face
  add('collar', astrel, ball(0, 36, 0.76));
  for (const z of [-1, 1]) add('collar-rings', venross, hoop(29, 30, 4).translate(0, 0, z * 23 * MM));

  // the knuckle bow: a red and a pale bar that twist around each other
  const spine = new T.CatmullRomCurve3(points([[20, -6], [70, -14], [112, -46], [126, -104], [122, -170], [100, -236], [70, -292], [28, -334], [6, -340]]));
  const length = spine.getLength() / MM;
  const strand = (phase) => tube(Array.from({ length: 241 }, (_, i) => {
    const t = i / 240, p = spine.getPointAt(t), d = spine.getTangentAt(t), a = (t * length) / 17 + phase;
    return p.add(new T.Vector3(-d.y, d.x, 0).multiplyScalar(11 * MM * Math.sin(a))).add(V(0, 0, 11 * Math.cos(a)));
  }), 0.0058, { seg: 320, round: 14 });
  add('bow-red', venross, strand(Math.PI));
  add('bow-pale', astrel, strand(0));
  add('bow-flames', venross,
    flame([[96, -40], [138, -44], [162, -74], [158, -108], [176, -128]], 24, 1),
    flame([[122, -150], [148, -176], [146, -212], [164, -236]], 22, 1),
    flame([[90, -254], [116, -282], [110, -318], [128, -340]], 20, 1));

  // the other side: two crowns of flames, one to the front and one to the back, each with a pale heart
  for (const z of [-1, 1]) {
    add('guard-red', venross, ...[
      flame([[10, -2], [58, 2], [100, 26], [114, 70], [102, 108], [118, 146]], 40, -1, z * 6),
      flame([[54, -4], [98, -26], [140, -20], [166, 6], [160, 40]], 28, -1, z * 6),
    ].map((g) => sweep(g, z * 0.14, 30)));
    add('guard-pale', astrel,
      sweep(flame([[14, -2], [58, 6], [94, 28], [104, 64], [96, 90]], 16, -1, z * 24), z * 0.14, 30),
      flame([[20, 10], [50, 30], [54, 62], [70, 86]], 28, 1, z * 12));
  }

  // inlays of Venross and Moltren, and the place where one fell out
  const bead = (x, y, z, r) => new T.SphereGeometry(r * MM, 24, 16).scale(1, 1, 0.6).translate(x * MM, y * MM, z * MM);
  for (const z of [-1, 1]) {
    add('inlay-red', venross, bead(126, -104, z * 18, 10));
    add('inlay-blue', moltren, bead(-70, 9, z * 20, 9), bead(0, -352, z * 47, 9));
    add('inlay-seats', astrel,
      hoop(11, 11, 2).translate(126 * MM, -104 * MM, z * 19 * MM),
      hoop(10, 10, 2).translate(-70 * MM, 9 * MM, z * 21 * MM),
      hoop(10, 10, 2).translate(0, -352 * MM, z * 48 * MM),
      hoop(10, 10, 2.5).translate(100 * MM, -236 * MM, z * 19 * MM));
    add('socket', dark, bead(100, -236, z * 16, 8));
  }

  // the grip: leather, Polsier wire across it, three rings and a loose end of wire
  const grip = (t) => V(0, -30 - 286 * t);
  add('grip', leather, tube(Array.from({ length: 9 }, (_, i) => grip(i / 8)), (t) => 0.017 * (1 + 0.12 * Math.sin(Math.PI * t)), { seg: 100, round: 32, flat: 0.86 }));
  for (const turn of [1, -1]) {
    add('wire', polsier, tube(Array.from({ length: 217 }, (_, i) => {
      const t = i / 216, a = turn * t * 9 * Math.PI * 2, r = 17.6 * (1 + 0.12 * Math.sin(Math.PI * t));
      return V(Math.cos(a) * r, -34 - 278 * t, Math.sin(a) * r * 0.86);
    }), 0.0018, { seg: 432, round: 8 }));
  }
  add('wire', polsier, tube(points([[16, -242], [35, -260], [29, -286], [40, -299]]), 0.0014, { seg: 40, round: 8 }));
  for (const [y, r] of [[-34, 19], [-173, 21], [-312, 19]]) add('grip-rings', astrel, hoop(r, r * 0.86, 4.5).rotateX(Math.PI / 2).translate(0, y * MM, 0));

  // the pommel: a closed bud of six petals, red and pale in turn
  add('pommel-core', astrel, ball(-326, 20));
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + Math.PI / 2;
    const petal = tube([[5, -316], [31, -348], [33, -386], [17, -416], [1, -448]].map(([r, y]) => V(r * Math.cos(a), y, r * Math.sin(a))), flameRadius(28), { seg: 48, round: 16 });
    if (k % 3 === 0) add('pommel-pale', astrel, petal); else add('pommel-red', venross, petal);
  }

  // the stone and its core, which still shines
  const gem = stone();
  for (const z of [-1, 1]) {
    const shell = new T.Mesh(gem.shell, new T.MeshPhysicalMaterial({ color: 0x7a1e10, emissive: 0x7a1e10, emissiveIntensity: 0.3, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.5, flatShading: true, depthWrite: false }));
    const core = new T.Mesh(gem.core, new T.MeshBasicMaterial({ color: new T.Color(0xff4a1e).multiplyScalar(4.2) }));
    core.position.set(0, 0, z * 31 * MM); shell.position.copy(core.position);
    shell.scale.set(1.2, 1.2, 0.65); core.scale.set(1.15, 1.15, 0.6); shell.renderOrder = 1;
    core.name = 'core'; shell.name = 'stone';
    group.add(core, shell);
  }
  return group;
}
