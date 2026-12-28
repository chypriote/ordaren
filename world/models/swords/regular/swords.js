// The regular swords (not great swords): a long sword, a court sword and two wooden practice swords.
// Numbers are millimeters; meshes are in meters. The top of the grip is at 0, the blade goes up (+y),
// x is the edge, z is the flat. Only plain materials, so that a .glb file holds the whole look.
import * as T from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const MM = 0.001;
const material = (name, color, metalness, roughness) => Object.assign(new T.MeshStandardMaterial({ color, metalness, roughness }), { name });
const steel = material('steel', 0xc3c8cf, 1, 0.3);
const iron = material('iron', 0x6a6e75, 1, 0.45);
const boss = material('iron-light', 0x969ba3, 1, 0.35);
const leather = material('leather', 0x6a4730, 0, 0.75);
const cord = material('cord', 0x3f2a1c, 0, 0.8);
const wood = material('wood', 0xb08a57, 0, 0.7);
const darkWood = material('dark-wood', 0x8d6a3f, 0, 0.7);
const rope = material('rope', 0xc9b489, 0, 0.95);

// welded, with sharp edges where the faces meet at more than 15 degrees
function clean(g) {
  const flat = g.index ? g.toNonIndexed() : g;
  flat.deleteAttribute('uv');
  flat.deleteAttribute('normal');
  return mergeVertices(toCreasedNormals(flat, Math.PI / 12));
}
const part = (name, mat, list) => Object.assign(new T.Mesh(clean(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => (g.deleteAttribute('uv'), g.deleteAttribute('normal'), g)))), mat), { name });

// value at y of a line of [y, value] points
function at(line, y) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [y0, a] = line[i], [y1, b] = line[i + 1];
    if (y <= y1) return a + ((b - a) * (y - y0)) / (y1 - y0);
  }
  return line[line.length - 1][1];
}

// A closed blade. half: [y, half width]. thick: half thickness at the guard. section(u, y) gives the
// height of the face, 0 to 1, for u from -1 (one edge) to 1 (the other).
function blade(half, thick, section) {
  const length = half[half.length - 1][0], rows = 220, cols = 48, pos = [], idx = [];
  const point = (i, k, side) => {
    const y = (length * i) / rows, u = (k / cols) * 2 - 1;
    const t = thick * (1 - (0.45 * y) / length) * Math.min(1, at(half, y) / 14);
    return [u * at(half, y) * MM, y * MM, side * t * section(u, y) * MM];
  };
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= rows; i++) for (let k = 0; k <= cols; k++) pos.push(...point(i, k, side));
    for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) {
      const a = base + i * (cols + 1) + k, b = a + 1, d = a + cols + 1, e = d + 1;
      if (side > 0) idx.push(a, b, d, b, e, d); else idx.push(a, d, b, b, d, e);
    }
  }
  const back = (cols + 1) * (rows + 1);
  for (let k = 0; k < cols; k++) idx.push(k, back + k, k + 1, k + 1, back + k, back + k + 1); // the end under the guard
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

// a flat diamond with a ground edge; a fuller is a groove along the middle
const diamond = (fuller, width) => (u, y) => {
  const a = Math.abs(u), ridge = a > 0.7 ? (0.6 * (1 - a)) / 0.3 : 0.6 + 0.4 * (1 - a / 0.7);
  if (!fuller || y > fuller || a >= width) return ridge;
  const fade = Math.min(1, (fuller - y) / 60);
  return ridge - 0.9 * fade * Math.min(1, 1.8 * (1 - (a / width) ** 2));
};
const rounded = (u) => Math.sqrt(Math.max(0, 1 - u * u)); // a wooden blade has no edge

// an outline in the plane of the edge, given a thickness
const slab = (shape, depth, bevel = 3) => new T.ExtrudeGeometry(shape, {
  depth: (depth - 2 * bevel) * MM, bevelThickness: bevel * MM, bevelSize: bevel * MM, bevelOffset: -bevel * MM, bevelSegments: 2, curveSegments: 24,
}).translate(0, 0, -(depth / 2 - bevel) * MM);

function outline(steps) {
  const s = new T.Shape();
  for (const [op, ...n] of steps) s[op](...n.map((v) => v * MM));
  return s;
}

// The bent guard: two arms that turn down toward the hand.
const bentGuard = () => slab(outline([
  ['moveTo', -24, 14], ['lineTo', 24, 14], ['bezierCurveTo', 70, 10, 105, -8, 122, -40], ['lineTo', 104, -48],
  ['bezierCurveTo', 82, -20, 55, -12, 22, -14], ['lineTo', -22, -14], ['bezierCurveTo', -55, -12, -82, -20, -104, -48],
  ['lineTo', -122, -40], ['bezierCurveTo', -105, -8, -70, 10, -24, 14]]), 24);

const bar = (half, low, high, depth) => slab(outline([
  ['moveTo', -half, low], ['lineTo', half, low], ['lineTo', half, high], ['lineTo', -half, high], ['lineTo', -half, low]]), depth);

// A disc pommel with its face to the front, and a boss in the middle of each face.
function disc(y, r, depth) {
  const turn = (points) => new T.LatheGeometry(points.map(([d, h]) => new T.Vector2(d * MM, h * MM)), 48).rotateX(Math.PI / 2).translate(0, y * MM, 0);
  const d = depth / 2;
  return {
    body: turn([[0, -d], [r * 0.7, -d], [r, -d * 0.5], [r, d * 0.5], [r * 0.7, d], [0, d]]),
    knob: turn([[0, -d - 4], [r * 0.34, -d - 3], [r * 0.42, -d + 1], [r * 0.42, d - 1], [r * 0.34, d + 3], [0, d + 4]]),
  };
}

// A grip from 0 down to -length, a little thicker in the middle, and a cord that turns around it.
function grip(length, radius, thread, turns) {
  const flat = 0.76, wide = (t) => radius * (1 - 0.15 * t + 0.08 * Math.sin(Math.PI * t));
  const points = [[0, -length], ...Array.from({ length: 21 }, (_, i) => [wide(1 - i / 20), -length + (length * i) / 20]), [0, 0]];
  const body = new T.LatheGeometry(points.map(([d, h]) => new T.Vector2(d * MM, h * MM)), 32).scale(1, 1, flat);
  const n = turns * 20;
  const path = new T.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, a = t * turns * Math.PI * 2, y = -8 - (length - 16) * t, r = wide(-y / length) + thread * 0.35;
    return new T.Vector3(Math.cos(a) * r * MM, y * MM, Math.sin(a) * r * flat * MM);
  }));
  return { body, wrap: new T.TubeGeometry(path, n * 2, thread * MM, 6) };
}

function sword(name, parts) {
  const group = new T.Group();
  group.name = name;
  for (const [n, mat, list] of parts) group.add(part(n, mat, list));
  return group;
}

// A wide blade and a bent guard, with a fuller and a round pommel.
function long() {
  const g = grip(240, 19, 2.4, 15), p = disc(-272, 34, 28);
  return sword('long-sword', [
    ['blade', steel, [blade([[0, 34], [400, 24.5], [805, 15], [885, 8], [940, 0]], 5.5, diamond(430, 0.34))]],
    ['guard', iron, [bentGuard()]], ['grip', leather, [g.body]], ['cord', cord, [g.wrap]],
    ['pommel', iron, [p.body]], ['pommel-boss', boss, [p.knob]],
  ]);
}

// A straight cross for one hand, used with a shield.
function court() {
  const g = grip(118, 18, 2.4, 8), p = disc(-150, 36, 28);
  return sword('court-sword', [
    ['blade', steel, [blade([[0, 29], [330, 24], [660, 20], [725, 13], [780, 0]], 5, diamond(520, 0.38))]],
    ['guard', iron, [bar(90, -12, 12, 22)]], ['grip', leather, [g.body]], ['cord', cord, [g.wrap]],
    ['pommel', iron, [p.body]], ['pommel-boss', boss, [p.knob]],
  ]);
}

// Wood and rope, no metal.
function wooden(name, length, width, hilt, guard) {
  const g = grip(hilt, 17, 3.4, Math.round(hilt / 14));
  return sword(name, [
    ['blade', wood, [blade([[0, width / 2], [length * 0.6, width * 0.46], [length - 30, width * 0.42], [length - 6, width * 0.22], [length, 0]], 13, rounded)]],
    ['guard', darkWood, [bar(guard, -14, 12, 34)]], ['grip', rope, [g.body]], ['cord', darkWood, [g.wrap]],
    ['pommel', darkWood, [new T.CylinderGeometry(24 * MM, 20 * MM, 32 * MM, 24).scale(1, 1, 0.8).translate(0, -(hilt + 14) * MM, 0)]],
  ]);
}

export const SWORDS = {
  long: { title: 'Long sword of a knight', make: long },
  court: { title: 'Sword of a court knight', make: court },
  school: { title: 'Wooden sword of a school', make: () => wooden('school-wooden-sword', 900, 58, 260, 105) },
  child: { title: 'Wooden sword of a child', make: () => wooden('child-wooden-sword', 520, 46, 150, 70) },
};
