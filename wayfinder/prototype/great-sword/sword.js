// PROTOTYPE, throwaway. The wood sword: three blades and three hilts, as approved in drawings/parts.py.
// Numbers are the millimeters of the drawings; meshes are in meters. The stone is at 0,
// the blade goes up (+y), x is the edge, z is the flat.
import * as T from 'three';

export const CORE = 0x46d46a;
const MM = 0.001, BASE = 25;
const V = (x, y, z = 0) => new T.Vector3(x * MM, y * MM, z * MM);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// The smooth line of the drawings through [x, y] points. A third value marks a sharp corner.
function segments(points, closed) {
  const n = points.length, get = (i) => points[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  return Array.from({ length: closed ? n : n - 1 }, (_, i) => {
    const a = get(i), b = get(i + 1);
    const before = a[2] ? a : get(i - 1), after = b[2] ? b : get(i + 2);
    const c1 = [a[0] + (b[0] - before[0]) / 6, a[1] + (b[1] - before[1]) / 6];
    const c2 = [b[0] - (after[0] - a[0]) / 6, b[1] - (after[1] - a[1]) / 6];
    return Array.from({ length: 25 }, (_, k) => {
      const t = k / 24, u = 1 - t;
      return [0, 1].map((d) => u * u * u * a[d] + 3 * u * u * t * c1[d] + 3 * u * t * t * c2[d] + t * t * t * b[d]);
    });
  });
}

// x of a line of points (y going up) at height y
function xAt(line, y) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [x0, y0] = line[i], [x1, y1] = line[i + 1];
    if (y >= y0 && y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0 || 1);
  }
  return line[y < line[0][1] ? 0 : line.length - 1][0];
}

// ---------- the three blades ----------
const mirrored = (right) => right.slice(0, -1).map(([x, y]) => [-x, y]);
const SPECS = [
  { name: 'Leaf',
    right: [[27, 25], [26, 140], [34, 320], [70, 640], [80, 860], [64, 1010], [42, 1120], [30, 1190, 1]],
    left: [[-27, 25], [-32, 140], [-46, 320], [-50, 640], [-42, 860], [-22, 1010], [2, 1120]] },
  { name: 'Long leaf',
    right: [[20, 25], [22, 200], [40, 450], [72, 760], [80, 930], [46, 1110], [-4, 1230], [-60, 1310, 1]],
    left: [[-20, 25], [-30, 200], [-34, 450], [-24, 760], [-22, 930], [-38, 1110], [-52, 1220]],
    ridge: [[0, 30], [4, 450], [24, 800], [2, 1100], [-60, 1310]] },
  { name: 'Waisted leaf',
    right: [[26, 25], [66, 130], [34, 300], [52, 520], [96, 780], [84, 920], [48, 1040], [22, 1150, 1]] },
];

export const BLADES = SPECS.map((spec) => {
  const right = spec.right, left = spec.left ?? mirrored(right), tip = right[right.length - 1];
  const outline = [...right.map((p, i) => (i === 0 || i === right.length - 1 ? [p[0], p[1], 1] : p)), ...[...left].reverse().map((p, i) => (i === left.length - 1 ? [p[0], p[1], 1] : p))];
  const parts = segments(outline, true);
  const edgeR = parts.slice(0, right.length - 1).flat();
  const edgeL = parts.slice(right.length - 1, outline.length - 1).flat().reverse();
  const mid = spec.ridge ?? [[0, 30], [tip[0] * 0.3, tip[1] * 0.55], [tip[0], tip[1]]];
  return { name: spec.name, top: tip[1], edgeR, edgeL, mid };
});

// The cross-section: a ground edge, then a flat rise to the ridge.
export function blade({ top, edgeR, edgeL, mid }) {
  const rows = 240, cols = 14, cuts = [-1, -0.62, 0, 0.62, 1];
  const pos = [], uv = [], edge = [], idx = [];
  const height = (u) => { const a = Math.abs(u); return a >= 0.62 ? (0.74 * (1 - a)) / 0.38 : 0.74 + 0.42 * (1 - a / 0.62); };
  for (const side of [1, -1]) {
    for (let c = 0; c < cuts.length - 1; c++) {
      const base = pos.length / 3;
      for (let i = 0; i <= rows; i++) {
        const y = BASE + (top - BASE) * (i / rows), m = xAt(mid, y), l = xAt(edgeL, y), r = xAt(edgeR, y);
        const h = 8.5 * (1 - (0.4 * i) / rows) * (0.25 + 0.75 * clamp((top - y) / 120));
        for (let k = 0; k <= cols; k++) {
          const u = cuts[c] + ((cuts[c + 1] - cuts[c]) * k) / cols;
          const x = u < 0 ? m - (l - m) * u : m + (r - m) * u;
          pos.push(x * MM, y * MM, side * h * height(u) * MM);
          uv.push((x + 150) / 300, y / 1400);
          edge.push(smooth((Math.abs(u) - 0.86) / 0.14));
        }
      }
      for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) {
        const a = base + i * (cols + 1) + k, b = a + 1, d = a + cols + 1, e = d + 1;
        if (side > 0) idx.push(a, b, d, b, e, d); else idx.push(a, d, b, b, d, e);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('ed', new T.Float32BufferAttribute(edge, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The leaf veins of the drawings, cut into the blade. `groove` is the gray of the cut.
export function veins({ top, mid }, groove) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 4096;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = groove; ctx.lineCap = 'round';
  const sx = (x) => ((x + 150) / 300) * c.width, sy = (y) => (1 - y / 1400) * c.height;
  const cut = (points, width) => {
    ctx.lineWidth = width * 1.5; ctx.beginPath();
    segments(points, false).flat().forEach(([x, y], i) => (i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y))));
    ctx.stroke();
  };
  const spine = [];
  for (let y = 60; y < top - 60; y += 90) spine.push([xAt(mid, y), y]);
  cut(spine, 6);
  for (let i = 0, y = 130; y < top - 190; i++, y += 105) for (const s of [-1, 1]) {
    const h = y + (s > 0 ? 40 : 0), m = xAt(mid, h);
    cut([[m, h], [m + s * 24, h + 34], [m + s * 62, h + 120]], 4);
    if (i % 2 === (s > 0 ? 1 : 0)) cut([[m + s * 24, h + 34], [m + s * 26, h + 80], [m + s * 40, h + 118]], 2.5);
  }
  const map = new T.CanvasTexture(c);
  map.anisotropy = 8;
  return map;
}

// ---------- shapes for the hilts ----------
// A tube along a curve. radius(t) sets the thickness, ribs make ridges that twist.
function tube(points, radius, { seg = 80, round = 16, ribs = 0, depth = 0, twist = 0, flat = 1 } = {}) {
  const curve = new T.CatmullRomCurve3(points), frames = curve.computeFrenetFrames(seg, false);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = curve.getPointAt(t), n = frames.normals[i], b = frames.binormals[i];
    const r = typeof radius === 'function' ? radius(t) : radius;
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * Math.PI * 2;
      const rr = r * (1 + depth * Math.sin(a * ribs + t * twist));
      const v = p.clone().addScaledVector(n, Math.cos(a) * rr).addScaledVector(b, Math.sin(a) * rr);
      v.z *= flat;
      pos.push(v.x, v.y, v.z);
      uv.push(j / round, t);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < round; j++) {
    const a = i * (round + 1) + j, b = a + 1, d = a + round + 1, e = d + 1;
    idx.push(a, b, d, b, e, d);
  }
  // close both ends
  for (const [i, flip] of [[0, true], [seg, false]]) {
    const c = curve.getPointAt(i / seg), k = pos.length / 3;
    pos.push(c.x, c.y, c.z * flat); uv.push(0.5, i / seg);
    for (let j = 0; j < round; j++) {
      const a = i * (round + 1) + j;
      if (flip) idx.push(k, a + 1, a); else idx.push(k, a, a + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// A branch or a root: [x, y, z] points, the width of the drawing, taper 1 ends in a point.
const root = (pts, width, taper) => tube(pts.map((p) => V(...p)), (t) => (width / 2) * (1 - taper * t) * MM + 0.0005, { ribs: 4, depth: 0.12, twist: 14 });
const hoop = (rx, ry, r) => tube(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return V(Math.cos(a) * rx, Math.sin(a) * ry); }), r * MM, { seg: 64, round: 10 });
const ball = (y, r, squash = 1) => new T.IcosahedronGeometry(r * MM, 3).scale(1, 1, squash).translate(0, y * MM, 0);

// The body around the stone, with a ring on each face.
function collar(r) {
  const body = new T.CylinderGeometry(r * MM, r * MM, 0.028, 48).rotateX(Math.PI / 2);
  return [body, ...[-1, 1].map((z) => hoop(r - 3, r - 3, 5.5).translate(0, 0, z * 0.015))];
}

// A leaf from (x, y) at an angle of the drawing: a thin lens with a midrib and side veins.
function leaf(x, y, angle, length, wide, z = 0, sideVeins = false) {
  const n = 24, cols = 8, pos = [], uv = [], idx = [];
  const outline = segments([[0, 0], [0.35, 1], [0.7, 0.65], [1, 0]], false).flat();
  const at = (along, across, depth) => {
    const a = (angle * Math.PI) / 180;
    return [x + Math.cos(a) * along - Math.sin(a) * across, y + Math.sin(a) * along + Math.cos(a) * across, depth];
  };
  const widthAt = (t) => wide * Math.max(0, xAt(outline.map(([a, b]) => [b, a]), t));
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = widthAt(t) + 0.3;
      for (let k = 0; k <= cols; k++) {
        const u = (k / cols) * 2 - 1;
        const depth = z + side * 3.5 * (1 - u * u) * Math.min(1, w / 8) + 0.12 * w * u * u;
        pos.push(...at(t * length, u * w, depth).map((v) => v * MM));
        uv.push(u * 0.5 + 0.5, t);
      }
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < cols; k++) {
      const a = base + i * (cols + 1) + k, b = a + 1, d = a + cols + 1, e = d + 1;
      if (side > 0) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const out = [g];
  for (const s of [-1, 1]) {
    out.push(root([at(0, 0, z + s * 4), at(length * 0.45, 0, z + s * 4), at(length * 0.86, 0, z + s * 1.5)], 7, 0.85));
    if (!sideVeins) continue;
    for (const along of [50, 90, 128]) for (const u of [-1, 1]) {
      const end = along + 30, w = widthAt(end / length) * 0.7;
      out.push(root([at(along, 0, z + s * 4), at(along + 17, u * w * 0.55, z + s * 4), at(end, u * w, z + s * 3)], 3, 0.6));
    }
  }
  return out;
}

// ---------- the stone and its core, in the middle of the hilt ----------
export function stone() {
  const shell = new T.IcosahedronGeometry(0.021, 1), p = shell.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => x.toFixed(4)).join();
    if (!seen.has(key)) seen.set(key, 0.86 + rand() * 0.28);
    const s = seen.get(key);
    p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 1.2, p.getZ(i) * s);
  }
  shell.computeVertexNormals();
  const core = new T.OctahedronGeometry(0.01, 0).scale(0.8, 1.55, 0.8);
  return { shell, core };
}

// ---------- grip, 30 cm ----------
function grip() {
  const top = -28, end = -328;
  const body = tube(Array.from({ length: 9 }, (_, i) => V(0, top + ((end - top) * i) / 8)), (t) => 0.0148 * (1 + 0.1 * Math.sin(Math.PI * t)), { seg: 100, round: 32, flat: 0.82 });
  const n = 22 * 24;
  const cord = tube(Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, a = t * 22 * Math.PI * 2, r = 14.9 * (1 + 0.1 * Math.sin(Math.PI * t));
    return V(Math.cos(a) * r, top - 6 + (end - top + 12) * t, Math.sin(a) * r * 0.82);
  }), 0.0016, { seg: n * 2, round: 6 });
  return { leather: [body], cord: [cord] };
}

// ---------- hilt 1: spread roots ----------
function spread() {
  const metal = [];
  for (const s of [-1, 1]) {
    metal.push(root([[s * 8, -62, 6], [s * 40, -28, 14], [s * 44, 10, 16], [s * 90, 30, 6], [s * 140, 14, -4], [s * 196, 58, 0]], 24, 0.85));
    metal.push(root([[-s * 10, -52, -8], [s * 20, -34, -15], [s * 62, -22, -10], [s * 112, -6, 8], [s * 160, -26, 6], [s * 176, -70, 0]], 20, 0.85));
    metal.push(root([[s * 90, 30, 6], [s * 108, 68, 10], [s * 138, 76, 2], [s * 148, 108, -6]], 9, 0.85));
    for (const z of [-1, 1]) metal.push(root([[s * 36, -10, z * 17], [s * 44, 50, z * 13], [s * 20, 92, z * 12], [s * 8, 150, z * 11], [s * 20, 215, z * 10], [s * 4, 280, z * 8]], 14, 0.9));
  }
  for (const k of [0, 1, 2]) {
    const pts = Array.from({ length: 27 }, (_, i) => { const a = k * 2.1 + i * 0.55; return [Math.sin(a) * 18.5, -20 - i * 12, Math.cos(a) * 16]; });
    metal.push(root(pts, 9, 0.15));
  }
  metal.push(...collar(33), ball(-345, 19));
  for (let k = 0; k < 5; k++) metal.push(hoop(27, 12, 4.5).rotateZ(k * 1.257).rotateY(k * 0.63).translate(0, -0.345, 0));
  return { metal };
}

// ---------- hilt 2: braid ----------
function braid() {
  const metal = [];
  for (const s of [-1, 1]) for (const z of [-1, 1]) {
    metal.push(root([[s * 6, -80, z * 14], [s * 46, -34, z * 18], [s * 50, 26, z * 15], [s * 22, 62, z * 17], [-s * 12, 110, z * (s > 0 ? 17 : 11)], [s * 4, 170, z * 10]], 22, 0.8));
    metal.push(root([[-s * 16, -70, z * 12], [s * 30, -52, z * 20], [s * 66, -6, z * 8], [s * 58, 52, z * 14], [s * 92, 84, z * 6], [s * 88, 128, z * 3]], 17, 0.8));
  }
  for (const s of [-1, 1]) metal.push(root([[s * 40, -10, 0], [s * 88, -18, 6], [s * 106, 14, 0], [s * 90, 34, -6], [s * 76, 20, 0]], 14, 0.55));
  metal.push(...collar(33), ball(-320, 12));
  [0, 45, 90, 135, 20, 110].forEach((a, i) => metal.push(hoop(36 - (i % 3) * 6, 15, 4.5).rotateZ((a * Math.PI) / 180).rotateY(i * 0.52).translate(0, -0.32, 0)));
  return { metal };
}

// ---------- hilt 3: leaves ----------
function leaves() {
  const metal = [], leafy = [];
  for (const [s, angle, length, wide, z] of [[1, 38, 128, 34, 6], [-1, 44, 112, 30, -6], [1, -52, 104, 28, -6], [-1, -48, 120, 32, 6]]) {
    leafy.push(...leaf(s * 16, 6, s > 0 ? angle : 180 - angle, length, wide, z));
  }
  leafy.push(...leaf(14, 4, -14, 186, 48, 0, true), ...leaf(-14, 4, 194, 186, 48, 0, true));
  // the pommel is a bud: the three leaves of the drawing, on both axes
  for (const turn of [0, Math.PI / 2]) for (const a of turn ? [-64, -116] : [-64, -116, -90]) {
    for (const g of leaf(0, -322, a, 92, 24)) {
      leafy.push(g.rotateY(turn));
    }
  }
  metal.push(...collar(34), ball(-324, 17));
  return { metal, leaves: leafy };
}

export const HILTS = [['Spread roots', spread], ['Braid', braid], ['Leaves', leaves]].map(([name, make]) => ({ name, parts: () => ({ ...make(), ...grip() }) }));
