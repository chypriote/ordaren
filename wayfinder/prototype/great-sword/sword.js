// PROTOTYPE, throwaway. The great swords of the five schools, as approved in drawings/parts.py.
// Numbers are the millimeters of the drawings; meshes are in meters. The stone is at 0,
// the blade goes up (+y), x is the edge, z is the flat.
import * as T from 'three';
import DATA from './data.js';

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
export function xAt(line, y) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [x0, y0] = line[i], [x1, y1] = line[i + 1];
    if (y >= y0 && y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0 || 1);
  }
  return line[y < line[0][1] ? 0 : line.length - 1][0];
}

// ---------- the blades ----------
// The outermost x of an edge at height y: a barb of a fire blade can cross a height twice.
function edgeX(edge, y, side) {
  let best = null;
  for (let i = 0; i + 1 < edge.length; i++) {
    const [x0, y0] = edge[i], [x1, y1] = edge[i + 1];
    if ((y - y0) * (y - y1) > 0) continue;
    const x = y1 === y0 ? (side > 0 ? Math.max(x0, x1) : Math.min(x0, x1)) : x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
    if (best === null || (x - best) * side > 0) best = x;
  }
  return best ?? xAt(edge, y);
}

function shapeBlade({ name, right, left, mid, marks, gap }) {
  const tip = right[right.length - 1];
  const outline = [...right.map((p, i) => (i === 0 || i === right.length - 1 ? [p[0], p[1], 1] : p)), ...[...left].reverse().map((p, i) => (i === left.length - 1 ? [p[0], p[1], 1] : p))];
  const parts = segments(outline, true);
  const edgeR = parts.slice(0, right.length - 1).flat();
  const edgeL = parts.slice(right.length - 1, outline.length - 1).flat().reverse();
  // the right side of a slit in the blade, from its low end to its high end
  const slit = gap && segments(gap, true).flat().filter(([x]) => x >= 0).sort((a, b) => a[1] - b[1]);
  return { name, top: tip[1], edgeR, edgeL, mid, marks, slit };
}

// The cross-section: a ground edge, then a flat rise to the ridge.
export function blade({ top, edgeR, edgeL, mid, slit }) {
  const half = (y) => (slit && y > slit[0][1] && y < slit[slit.length - 1][1] ? xAt(slit, y) : 0); // half the width of the slit
  const rows = 240, cols = 14, cuts = [-1, -0.62, 0, 0.62, 1];
  const pos = [], uv = [], st = [], edge = [], idx = [];
  const height = (u) => { const a = Math.abs(u); return a >= 0.62 ? (0.74 * (1 - a)) / 0.38 : 0.74 + 0.42 * (1 - a / 0.62); };
  for (const side of [1, -1]) {
    for (let c = 0; c < cuts.length - 1; c++) {
      const base = pos.length / 3;
      for (let i = 0; i <= rows; i++) {
        const y = BASE + (top - BASE) * (i / rows), m = xAt(mid, y), l = edgeX(edgeL, y, -1), r = edgeX(edgeR, y, 1);
        const h = 8.5 * (1 - (0.4 * i) / rows) * (0.25 + 0.75 * clamp((top - y) / 120));
        for (let k = 0; k <= cols; k++) {
          const u = cuts[c] + ((cuts[c + 1] - cuts[c]) * k) / cols;
          const s = c < 2 ? m - half(y) : m + half(y); // the two middle strips open around a slit
          const x = c < 2 ? s - (l - s) * u : s + (r - s) * u;
          pos.push(x * MM, y * MM, side * h * height(u) * MM);
          uv.push((x + 200) / 400, y / 1450);
          st.push(u, y * MM);
          edge.push(smooth((Math.abs(u) - 0.86) / 0.14));
        }
      }
      for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) {
        const a = base + i * (cols + 1) + k, b = a + 1, d = a + cols + 1, e = d + 1;
        if (side > 0) idx.push(a, b, d, b, e, d); else idx.push(a, d, b, b, d, e);
      }
    }
  }
  // the walls inside a slit, from the front face to the back face
  const walls = pos.length / 3;
  for (const side of [-1, 1]) for (let i = 0; i < rows; i++) {
    const y0 = BASE + (top - BASE) * (i / rows), y1 = BASE + (top - BASE) * ((i + 1) / rows);
    if (!half(y0) && !half(y1)) continue;
    const base = pos.length / 3;
    for (const [y, row] of [[y0, i], [y1, i + 1]]) {
      const x = xAt(mid, y) + side * half(y), z = 8.5 * (1 - (0.4 * row) / rows) * 1.16;
      for (const face of [1, -1]) { pos.push(x * MM, y * MM, face * z * MM); uv.push((x + 200) / 400, y / 1450); st.push(0.6, y * MM); edge.push(0); }
    }
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('ed', new T.Float32BufferAttribute(edge, 1));
  g.setAttribute('st', new T.Float32BufferAttribute(st, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // a wall takes its light like the faces: seen edge-on it would flare in a surge
  const n = g.attributes.normal;
  for (let i = walls; i < n.count; i++) n.setXYZ(i, 0, 0, Math.sign(pos[i * 3 + 2]));
  return g;
}

// The engraving of the drawings, cut into the blade. `groove` is the gray of the cut.
export function engraving({ marks }, groove) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 2048;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = groove; ctx.lineCap = 'round';
  const sx = (x) => ((x + 200) / 400) * c.width, sy = (y) => (1 - y / 1450) * c.height;
  for (const { p, w } of marks) {
    ctx.lineWidth = w * 2; ctx.beginPath();
    segments(p, false).flat().forEach(([x, y], i) => (i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y))));
    ctx.stroke();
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

// The round body around the stone, with a ring on each face.
function collar(r) {
  const body = ball(0, r, 0.78).scale(1, 1.1, 1);
  return [body, ...[-1, 1].map((z) => hoop(r * 0.68, r * 0.74, 7).translate(0, 0, z * r * 0.66 * MM))];
}

// Sweep a flat part to the front (+) or to the back (-) as it goes out from the middle.
function sweep(g, k, from = 30) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + k * Math.max(0, Math.abs(p.getX(i)) - from * MM));
  g.computeVertexNormals();
  return g;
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
        const depth = z + side * 8 * (1 - u * u) * Math.min(1, w / 14) * (1 - 0.5 * t) + 0.22 * w * u * u * Math.sign(z || 1);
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
    out.push(root([at(0, 0, z + s * 8), at(length * 0.45, 0, z + s * 7), at(length * 0.86, 0, z + s * 3)], 11, 0.85));
    if (!sideVeins) continue;
    for (const along of [50, 90, 128]) for (const u of [-1, 1]) {
      const end = along + 30, w = widthAt(end / length) * 0.7;
      out.push(root([at(along, 0, z + s * 7), at(along + 17, u * w * 0.55, z + s * 6), at(end, u * w, z + s * 4)], 5, 0.6));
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
function grip(top = -28, length = 300, radius = 19) {
  const end = top - length, k = radius / 19;
  const body = tube(Array.from({ length: 9 }, (_, i) => V(0, top + ((end - top) * i) / 8)), (t) => 0.019 * k * (1 + 0.14 * Math.sin(Math.PI * t)), { seg: 100, round: 32, flat: 0.86 });
  const turns = Math.round(length / 17), n = turns * 24;
  const cord = tube(Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, a = t * turns * Math.PI * 2, r = 19.2 * k * (1 + 0.14 * Math.sin(Math.PI * t));
    return V(Math.cos(a) * r, top - 6 + (end - top + 12) * t, Math.sin(a) * r * 0.86);
  }), 0.0024, { seg: n * 2, round: 8 });
  return { leather: [body], cord: [cord] };
}

// ---------- hilt 1: spread roots ----------
function spread() {
  const metal = [];
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) { // two layers of roots, one swept to the front, one to the back
      const k = z * 0.42;
      metal.push(sweep(root([[s * 8, -62, z * 14], [s * 40, -28, z * 24], [s * 44, 10, z * 26], [s * 90, 30, z * 12], [s * 140, 14, z * 4], [s * 196, 58, 0]], 38, 0.85), k));
      metal.push(sweep(root([[-s * 10, -52, z * 20], [s * 20, -34, z * 30], [s * 62, -22, z * 22], [s * 112, -6, z * 6], [s * 160, -26, z * 14], [s * 176, -70, 0]], 31, 0.85), -k * 0.35));
      metal.push(sweep(root([[s * 90, 30, z * 12], [s * 108, 68, z * 20], [s * 138, 76, z * 8], [s * 148, 108, z * 2]], 16, 0.85), k));
      metal.push(root([[s * 36, -10, z * 32], [s * 44, 50, z * 24], [s * 20, 92, z * 20], [s * 8, 150, z * 16], [s * 20, 215, z * 13], [s * 4, 280, z * 9]], 22, 0.9));
    }
  }
  for (const k of [0, 1, 2]) {
    const pts = Array.from({ length: 27 }, (_, i) => { const a = k * 2.1 + i * 0.55; return [Math.sin(a) * 23, -20 - i * 12, Math.cos(a) * 21]; });
    metal.push(root(pts, 14, 0.15));
  }
  metal.push(...collar(43), ball(-345, 27));
  for (let k = 0; k < 6; k++) metal.push(hoop(37, 17, 7).rotateZ(k * 1.05).rotateY(k * 0.55).translate(0, -0.347, 0));
  return { metal };
}

// ---------- hilt 2: braid ----------
function braid() {
  const metal = [];
  for (const s of [-1, 1]) for (const z of [-1, 1]) {
    metal.push(sweep(root([[s * 6, -80, z * 22], [s * 46, -34, z * 34], [s * 50, 26, z * 30], [s * 22, 62, z * 32], [-s * 12, 110, z * (s > 0 ? 28 : 18)], [s * 4, 170, z * 12]], 32, 0.8), z * 0.25));
    metal.push(sweep(root([[-s * 16, -70, z * 18], [s * 30, -52, z * 38], [s * 66, -6, z * 14], [s * 58, 52, z * 28], [s * 92, 84, z * 12], [s * 88, 128, z * 5]], 26, 0.8), z * 0.45));
    metal.push(sweep(root([[s * 40, -10, z * 20], [s * 88, -18, z * 26], [s * 106, 14, z * 16], [s * 90, 34, z * 8], [s * 76, 20, z * 12]], 21, 0.55), z * 0.35));
  }
  metal.push(...collar(43), ball(-322, 20));
  [0, 45, 90, 135, 20, 110].forEach((a, i) => metal.push(hoop(40 - (i % 3) * 6, 19, 7).rotateZ((a * Math.PI) / 180).rotateY(i * 0.52).translate(0, -0.322, 0)));
  return { metal };
}

// ---------- hilt 3: leaves ----------
function leaves() {
  const metal = [], leafy = [];
  for (const z of [-1, 1]) { // a front and a back crown of leaves, cupped away from each other
    for (const [s, angle, length, wide] of [[1, 38, 128, 34], [-1, 44, 112, 30], [1, -52, 104, 28], [-1, -48, 120, 32]]) {
      leafy.push(...leaf(s * 16, 6, s > 0 ? angle : 180 - angle, length, wide, z * 20).map((g) => sweep(g, z * 0.6, 20)));
    }
    leafy.push(...[...leaf(14, 4, -14, 186, 48, z * 22, true), ...leaf(-14, 4, 194, 186, 48, z * 22, true)].map((g) => sweep(g, z * 0.3)));
  }
  // the pommel is a bud of six leaves
  for (let k = 0; k < 6; k++) leafy.push(...leaf(0, -322, -68, 100, 27).map((g) => g.rotateY((k * Math.PI) / 3)));
  metal.push(...collar(44), ball(-326, 24));
  return { metal, leaves: leafy };
}

// ---------- metal: solid faceted steel, in the shapes of the drawings ----------
const facets = (pos) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos.flat().map((v) => v * MM), 3));
  g.computeVertexNormals(); // no shared corners, so each face stays flat
  return g;
};

// A bar with a diamond cross-section along [x, y, half width, half depth] points, with sharp corners.
function bar(points) {
  const unit = ([x, y]) => { const d = Math.hypot(x, y) || 1; return [x / d, y / d]; };
  const sides = points.map(([x, y], i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    const before = unit([x - a[0], y - a[1]]), after = unit([b[0] - x, b[1] - y]);
    const t = unit([before[0] + after[0], before[1] + after[1]]), ref = i ? before : after;
    const miter = Math.min(1.7, 1 / Math.max(0.3, Math.abs(t[0] * ref[0] + t[1] * ref[1])));
    return [-t[1] * miter, t[0] * miter];
  });
  const rings = points.map(([x, y, w, d], i) => {
    const [nx, ny] = sides[i];
    return [[x + nx * w, y + ny * w, 0], [x, y, d], [x - nx * w, y - ny * w, 0], [x, y, -d]];
  });
  const pos = [];
  const quad = (a, b, c, d) => pos.push(a, b, c, a, c, d);
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 4; k++) quad(rings[i][k], rings[i][(k + 1) % 4], rings[i + 1][(k + 1) % 4], rings[i + 1][k]);
  quad(rings[0][3], rings[0][2], rings[0][1], rings[0][0]);
  quad(...rings[rings.length - 1]);
  return { g: facets(pos), points, sides };
}

// A straight rod along a line of [x, y, z] points.
const rods = (line, r) => line.slice(1).map((p, i) => new T.TubeGeometry(new T.LineCurve3(V(...line[i]), V(...p)), 1, r * MM, 6));

// The mark of metal on the arms of a hilt. MARK: 'plain', 'edges' (dark steel, bright edges) or 'vein' (a violet seam).
const MARK = 'plain';
const ridges = ({ points }) => [1, -1].map((f) => points.map(([x, y, , d]) => [x, y, f * (d + 0.6)]));
const rims = ({ points, sides }) => [1, -1].map((f) => points.map(([x, y, w], i) => [x + f * sides[i][0] * w, y + f * sides[i][1] * w, 0]));

// A cut block, like a gem: the outline at the middle, a smaller flat face in front and behind.
function block(outline, depth, inset = 0.6) {
  const cy = outline.reduce((s, p) => s + p[1], 0) / outline.length;
  const rim = outline.map(([x, y]) => [x, y, 0]);
  const face = (z) => outline.map(([x, y]) => [x * inset, cy + (y - cy) * inset, z]);
  const pos = [];
  for (const side of [1, -1]) {
    const top = face(depth * side);
    rim.forEach((a, i) => { const j = (i + 1) % rim.length; pos.push(a, rim[j], top[j], a, top[j], top[i]); });
    for (let i = 1; i + 1 < top.length; i++) pos.push(top[0], top[i], top[i + 1]);
  }
  return facets(pos);
}

// A pommel of four faces, turned around the middle line. [radius, height] from the low end up.
const prism = (profile) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r * MM, y * MM)), 4).toNonIndexed();

// solid: the bright blocks and the pommel. arms: [bar, sweep] pairs.
function metalHilt(solid, arms) {
  const parts = { bright: [...solid], dark: [], vein: [] };
  for (const [b, k = 0] of arms) {
    const put = (name, list) => parts[name].push(...list.map((g) => (k ? sweep(g, k) : g)));
    put(MARK === 'edges' ? 'dark' : 'bright', [b.g]);
    if (MARK === 'edges') put('bright', rims(b).flatMap((l) => rods(l, 1.4)));
    if (MARK === 'vein') put('vein', ridges(b).flatMap((l) => rods(l, 3.6)));
  }
  const { leather, cord } = grip(-28, 320, 17);
  return { parts: { ...parts, leather, cord }, stone: { x: 0, y: 0, z: 0.033 } };
}

function strike() {
  const arms = [-1, 1].map((s) => [bar([[0, 0, 24, 24], [58, 29, 22, 23], [72, -20, 19, 20], [132, 22, 16, 17], [144, -15, 13, 14], [200, 34, 0.5, 0.5]].map(([x, y, w, d]) => [x * s, y, w, d])), s * 0.3]);
  return metalHilt([block([[0, 48], [36, 0], [0, -48], [-36, 0]], 30), prism([[0, -446], [34, -370], [13, -326], [0, -322]])], arms);
}

function mirrorCross() {
  const arms = [-1, 1].map((s) => [bar([[20, 0, 20, 24], [110, 0, 16, 19], [170, 0, 13, 15], [197, 0, 31, 24], [264, 0, 0.5, 0.5]].map(([x, y, w, d]) => [x * s, y, w, d]))]);
  return metalHilt([block([[0, 62], [42, 0], [0, -46], [-42, 0]], 30), prism([[0, -468], [31, -364], [13, -328], [0, -322]])], arms);
}

function fins() {
  const arms = [];
  for (const s of [-1, 1]) {
    // a horn that leaves the stone, turns down beside the hand and ends in a point
    const spine = segments([[14, 0], [96, 8], [158, -46], [160, -128], [134, -196], [92, -262]], false).flat().filter((_, i) => i % 5 === 0);
    const last = spine.length - 1;
    arms.push([bar(spine.map(([x, y], i) => { const k = 1 - (i / last) ** 2.2; return [x * s, y, 32 * k + 0.5, 24 * k + 0.5]; })), s * 0.28]);
    arms.push([bar([[100, 12, 20, 18], [150, 62, 0.5, 0.5]].map(([x, y, w, d]) => [x * s, y, w, d])), s * 0.28]);
  }
  return metalHilt([block([[0, 50], [36, 2], [0, -50], [-36, 2]], 30), prism([[0, -440], [18, -376], [40, -330], [14, -340], [0, -334]])], arms);
}

// a spike or a bar of the four hilts below: [x, y, half width, half depth] points, mirrored for s = -1
const spike = (s, points, fat = 1.45) => bar(points.map(([x, y, w, d]) => [x * s, y, w * fat, d * fat]));
const POINT = 0.5; // the width and depth of a sharp end
const gemBlock = (r) => block([[0, r * 1.2], [r, 0], [0, -r * 1.2], [-r, 0]], 30);

function windowArrow() {
  const arms = [];
  for (const s of [-1, 1]) {
    const add = (points) => arms.push([spike(s, points), s * 0.18]);
    add([[10, -30, 12, 18], [84, 32, 15, 19], [126, 70, 14, 17], [150, 106, 10, 13], [174, 162, POINT, POINT]]); // the outer arm
    add([[12, 34, 9, 14], [64, 80, 9, 14], [128, 110, 9, 13]]); // the inner arm, and a rib: they close the windows
    add([[54, 8, 7, 11], [50, 68, 7, 11]]);
    add([[108, 56, 11, 13], [158, 56, POINT, POINT]]); // two barbs
    add([[140, 92, 10, 12], [186, 102, POINT, POINT]]);
  }
  // the pommel is a diamond with a hole
  arms.push([bar([[0, -342], [32, -390], [0, -450], [-32, -390], [0, -342]].map(([x, y]) => [x, y, 9.5, 18]))]);
  return metalHilt([gemBlock(36)], arms);
}

function twinNeedles() {
  const arms = [];
  for (const s of [-1, 1]) {
    // the long needle goes to the front, the short one to the back
    arms.push([spike(s, [[10, 16, 8, 14], [66, 27, 10, 16], [202, 26, 8, 12], [272, 23, POINT, POINT]]), s * 0.14]);
    arms.push([spike(s, [[10, -16, 8, 14], [66, -27, 10, 16], [152, -26, 8, 12], [218, -23, POINT, POINT]]), -s * 0.14]);
    arms.push([spike(s, [[100, -34, 8, 20], [100, 34, 8, 20]])]);
    arms.push([spike(s, [[13, -348, 8, 12], [20, -468, POINT, POINT]])]);
  }
  return metalHilt([gemBlock(40), block([[-20, -340], [20, -340], [20, -362], [-20, -362]], 18, 0.7)], arms);
}

function stormStar() {
  const ray = (x, y, w, d, cy = 0) => [bar([[0, cy, w, d], [x, y, POINT, POINT]])];
  const arms = [ray(250, 0, 32, 36), ray(-250, 0, 32, 36), ray(0, 150, 24, 34), ray(0, -80, 22, 30),
    ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => ray(x * 76, y * 76, 23, 32)),
    ray(0, -344, 14, 18, -386), ray(0, -444, 14, 18, -386), ray(44, -386, 12, 16, -386), ray(-44, -386, 12, 16, -386)];
  return metalHilt([gemBlock(38)], arms);
}

function boltBow() {
  const arms = [
    [spike(1, [[-222, 0, POINT, POINT], [-174, 0, 14, 16], [-154, 0, 11, 14], [150, 0, 11, 14]])],
    [spike(1, [[132, 0, 16, 17], [150, -96, 15, 16], [104, -130, 14, 15], [138, -236, 13, 14], [80, -336, 11, 13], [6, -364, 8, 10]], 1.3)],
    [spike(1, [[140, 0, 15, 17], [204, 50, POINT, POINT]])],
  ];
  return metalHilt([gemBlock(40), prism([[0, -428], [30, -372], [0, -342]])], arms);
}

// ---------- water ----------
// the drop at the end of the grip, the grip and the stone, for the two hand-built hilts
function waterHilt(main) {
  main.push(new T.LatheGeometry([[0, -34], [22, -24], [32, 0], [18, 30], [0, 62]].map(([d, h]) => new T.Vector2(d * MM, h * MM)), 24).translate(0, -374 * MM, 0));
  return { parts: { main, ...grip(-28, 290, 16) }, stone: { x: 0, y: 0, z: 0.033 } };
}

// one stream rises on one side and falls on the other; it also turns to the front and to the back
function stream() {
  const main = [...collar(40)];
  for (const k of [1, -1]) {
    const arm = (pts, width, taper, turn) => main.push(sweep(tube(pts.map(([x, y]) => V(k * x, k * y)), (t) => width * 0.72 * (1 - taper * t) * MM + 0.0005, { seg: 90, round: 20, ribs: 3, depth: 0.14, twist: 10 }), turn));
    arm([[0, 0], [62, -6], [122, 10], [164, 50], [174, 100], [154, 136], [122, 134], [116, 110]], 30, 0.65, k * 0.3);
    arm([[20, -18], [94, -28], [156, -4], [196, 40], [206, 82]], 14, 0.9, -k * 0.3);
  }
  return waterHilt(main);
}

// a fountain with jets on several sides
function fountain() {
  const main = [...collar(40)];
  // a jet of [distance from the grip line, height] points, turned around the grip line
  const jet = (pts, width, [x, y, r], turn) => {
    const a = (turn * Math.PI) / 180, at = (d, h) => V(d * Math.cos(a), h, d * Math.sin(a));
    main.push(tube(pts.map((p) => at(...p)), (t) => width * 0.82 * (1 - 0.45 * t) * MM, { seg: 60, round: 14 }));
    main.push(drop(r, 1.7 * r).translate(...at(x, y).toArray()));
  };
  // the drop points up: [radius, height] around its own middle
  const drop = (r, tip) => new T.LatheGeometry([[0, -r], [0.7 * r, -0.72 * r], [r, 0], [0.6 * r, 0.8 * r], [0, tip]].map(([d, h]) => new T.Vector2(d * MM, h * MM)), 20);
  for (const turn of [0, 180]) jet([[12, -2], [92, 6], [162, -10], [196, -60], [194, -110]], 17, [192, -140, 12], turn);
  for (const turn of [40, 140, 220, 320]) jet([[10, 4], [58, 64], [112, 74], [152, 36], [158, -20]], 17, [160, -48, 11], turn);
  for (const turn of [72, 108, 252, 288]) jet([[8, 8], [30, 112], [66, 152], [104, 134], [116, 88]], 14, [119, 60, 9], turn);
  return waterHilt(main);
}

// a swept guard around the hands, rings around the blade, an open grip and a whirlpool pommel
function swept() {
  const main = [...collar(36)];
  const curve = (pts) => new T.CatmullRomCurve3(pts.map((p) => V(...p)));
  const wire = (pts, r, seg = 60) => main.push(tube(pts.map((p) => V(...p)), r * MM, { seg, round: 10 }));
  // a bar of the guard bulges to the front or to the back on its way down
  const bulge = (pts, z) => pts.map(([x, y], i) => [x, y, z * Math.sin((Math.PI * i) / (pts.length - 1))]);
  wire(bulge([[40, -8], [82, -66], [98, -150], [80, -240], [40, -306]], 34), 7.5);
  wire(bulge([[104, -2], [150, -56], [168, -150], [142, -262], [84, -334]], -34), 7.5);
  // the middle bar is two strands that twist around each other
  const middle = curve([[70, -4], [118, -60], [134, -150], [112, -250], [62, -320], [34, -340]]);
  for (const phase of [0, Math.PI]) {
    wire(Array.from({ length: 121 }, (_, i) => {
      const t = i / 120, p = middle.getPointAt(t), d = middle.getTangentAt(t), a = phase + t * Math.PI * 9;
      return [p.x / MM - d.y * 9 * Math.cos(a), p.y / MM + d.x * 9 * Math.cos(a), 9 * Math.sin(a)];
    }), 5, 240);
  }
  wire([[34, -340], [30, -362], [48, -372], [60, -356], [50, -344]], 4.5);
  for (const s of [-1, 1]) {
    wire([[s * 20, -2], [s * 104, -2], [s * 188, -2]], 10);
    main.push(hoop(17, 12, 4.5).translate(s * 202 * MM, -2 * MM, 0), ball(-2, 9).translate(s * 228 * MM, 0, 0));
  }
  // two crossed rings on each of three levels, smaller toward the point
  for (const [y, rx, rz] of [[26, 70, 40], [60, 58, 34], [90, 48, 26]]) {
    for (const lean of [-0.16, 0.16]) main.push(hoop(rx, rz, 3.6).rotateX(Math.PI / 2 - 0.35).rotateZ(lean).translate(0, y * MM, 0));
  }
  // the open grip: five wires turn around a dark core
  const radius = (t) => (t < 0.68 ? 13 + (8 * t) / 0.68 : 21 - (11 * (t - 0.68)) / 0.32);
  const along = (t) => -58 - 258 * t;
  for (let k = 0; k < 5; k++) {
    wire(Array.from({ length: 49 }, (_, i) => {
      const t = i / 48, a = (k * Math.PI * 2) / 5 + t * Math.PI * 2.4;
      return [Math.cos(a) * radius(t), along(t), Math.sin(a) * radius(t)];
    }), 4.5);
  }
  const core = tube(Array.from({ length: 13 }, (_, i) => V(0, along(i / 12), 0)), (t) => (radius(t) - 3) * MM, { seg: 48, round: 24 });
  main.push(ball(-42, 17), hoop(16, 16, 4.5).rotateX(Math.PI / 2).translate(0, -60 * MM, 0), ball(-318, 11), ball(-404, 10));
  // the pommel: five ribbons that turn like a whirlpool
  for (let k = 0; k < 5; k++) {
    wire(Array.from({ length: 17 }, (_, i) => {
      const t = i / 16, a = (k * Math.PI * 2) / 5 + t * 2.6, r = 40 * Math.sin(Math.PI * t) + 3;
      return [Math.cos(a) * r, -318 - 82 * t, Math.sin(a) * r];
    }), 6.5);
  }
  return { parts: { main, leather: [core] }, stone: { x: 0, y: 0, z: 0.031 } };
}

// ---------- hilts from the drawn shapes ----------
const inside = (poly, x, y) => poly.reduce((hit, [x0, y0], i) => {
  const [x1, y1] = poly[(i + 1) % poly.length];
  return (y0 > y) !== (y1 > y) && x < x0 + ((x1 - x0) * (y - y0)) / (y1 - y0) ? !hit : hit;
}, false);

// A flat shape with thickness and a rounded edge. Seen from the front it keeps its outline.
function solid(poly, depth, bevel, steps) {
  const shape = new T.Shape(poly.map(([x, y]) => new T.Vector2(x * MM, y * MM)));
  const g = new T.ExtrudeGeometry(shape, { depth: depth * MM, bevelThickness: Math.min(14, depth * 0.35) * MM, bevelSize: bevel * MM, bevelOffset: -bevel * MM, bevelSegments: steps });
  return { g: g.translate(0, 0, (-depth / 2) * MM), half: depth / 2 + Math.min(14, depth * 0.35) };
}

// A flame of the drawings as a solid: broad near the root, a sharp tip.
const flameRadius = (w) => (t) => ((w / 2) * (1 - t) ** 0.75 * (0.8 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.5))) + 0.6) * MM;

// The cup of the water shell, around the upper hand: at least 10 cm from the grip.
function cup() {
  const rows = [[16, 16], [46, 10], [78, -4], [102, -38], [113, -80], [115, -115], [110, -150]];
  const g = new T.LatheGeometry(rows.map(([r, y]) => new T.Vector2(r * MM, y * MM)), 112);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) / MM, a = Math.atan2(x, z);
    const ribs = Math.abs(Math.sin(a * 7)), f = 1 + 0.075 * ribs * Math.min(1, r / 70);
    p.setXYZ(i, x * f, y - 0.016 * ribs * Math.max(0, (r - 95) / 20), z * f);
  }
  g.computeVertexNormals();
  return g;
}

function column({ x, y0, y1, w, f }) {
  const one = (dx, z, from, to, turn) => new T.CylinderGeometry(w * 0.46 * MM, w * 0.5 * MM, (to - from) * MM, 6).rotateY(turn).translate((x + dx) * MM, ((from + to) / 2) * MM, z * MM);
  const h = y1 - y0;
  if (Math.abs(x) < 60) return [[f, one(0, 0, y0, y1, 0)]]; // no rock in front of the stone
  return [[f, one(0, 0, y0, y1, 0)], [f === 'main' ? 'dark' : 'main', one(9, 32, y0 + h * 0.08, y1 - h * 0.22, 0.5)], [f, one(-9, -32, y0 + h * 0.12, y1 - h * 0.3, 0.9)]];
}

// The hilt of one school from the list of shapes of its drawing: parts by material, and the depth of the stone.
function drawn(school, ops) {
  const out = {}, put = (name, ...g) => (out[name] ??= []).push(...g);
  const solids = [];
  let stoneAt = [0, 0], stoneZ = 0, count = 0;
  const covers = (z, at = [0, 0]) => { if (Math.hypot(...at) < 10) stoneZ = Math.max(stoneZ, z); };
  for (const op of ops) {
    if (op.t === 'grip') {
      const g = grip(op.top, op.len, op.w * 0.56);
      put('leather', ...g.leather); put('cord', ...g.cord);
    } else if (op.t === 'band') {
      const wide = Math.max(...op.p.map(([x]) => Math.abs(x))) > 60;
      for (const k of wide ? [-0.28, 0.28] : [0]) put(op.f, sweep(tube(op.p.map(([x, y]) => V(x, y)), (t) => (op.w * 0.72) * (1 - op.k * t) * MM + 0.0005, { seg: 90 }), k));
    } else if (op.t === 'lick') {
      const small = op.f !== 'gold', curve = op.p.map(([x, y]) => V(x, y));
      // two crowns of flames, one to the front and one to the back; a bright heart lies on each
      for (const side of [-1, 1]) {
        const lift = small ? side * op.w * 0.85 : side * 5;
        put(op.f, sweep(tube(curve.map((v) => v.clone().setZ(lift * MM)), flameRadius(op.w * (small ? 1 : 1.12)), { seg: 48, round: 12, flat: 1 }), side * 0.42));
      }
    } else if (op.t === 'shape') {
      if (school === 'water' && op.f === 'shell') { put('shell', cup()); covers(36); continue; }
      const xs = op.p.map(([x]) => x), ys = op.p.map(([, y]) => y);
      const wide = Math.max(...xs) - Math.min(...xs), pommel = Math.max(...ys) < -250;
      const poly = segments(op.p, true).flat();
      const depth = pommel ? Math.min(80, wide * 0.7) : (school === 'earth' ? 66 : 28) + count * 5;
      const { g, half } = solid(poly, depth, school === 'earth' ? 9 : 4, school === 'earth' ? 1 : 3);
      count++;
      put(op.f, g);
      solids.push({ poly, half });
      if (inside(poly, 0, 0)) covers(half);
    } else if (op.t === 'carve') {
      const [x, y] = op.p[0], z = Math.max(0, ...solids.filter((s) => inside(s.poly, x, y)).map((s) => s.half));
      if (!z) continue;
      const pts = segments(op.p, false).flat().map(([px, py]) => V(px, py));
      for (const side of [-1, 1]) put('carve', tube(pts.map((v) => v.clone().setZ(side * (z + 0.5) * MM)), op.w * 0.55 * MM, { seg: pts.length, round: 6 }));
    } else if (op.t === 'circle') {
      if (op.f === 'white') continue;
      const center = Math.hypot(op.x, op.y) < 10;
      if (center && op.f === 'ember') { put('ember', new T.CylinderGeometry(op.r * MM, op.r * MM, (op.r * 1.62) * MM, 40).rotateX(Math.PI / 2)); covers(op.r * 0.81); }
      else if (center && op.r >= 28) { const [body, ...rings] = collar(op.r); put(op.f, body, ...rings); covers(op.r * 0.8); }
      else put(op.f, ball(op.y, op.r).translate(op.x * MM, 0, 0));
    } else if (op.t === 'column') {
      for (const [name, g] of column(op)) put(name, g);
    } else if (op.t === 'stone') {
      stoneAt = [op.x, op.y];
    }
  }
  return { parts: out, stone: { x: stoneAt[0] * MM, y: stoneAt[1] * MM, z: (Math.max(stoneZ, 24) + 2) * MM } };
}

// ---------- the five schools ----------
const METAL_HILTS = [['Strike', strike], ['Mirror cross', mirrorCross], ['Fins', fins], ['Window arrow', windowArrow], ['Twin needles', twinNeedles], ['Storm star', stormStar], ['Bolt bow', boltBow]].map(([name, build]) => ({ name, build }));
const WOOD_HILTS = [['Spread roots', spread], ['Braid', braid], ['Leaves', leaves]].map(([name, make]) => ({ name, build: () => ({ parts: { ...make(), ...grip() }, stone: { x: 0, y: 0, z: 0.033 } }) }));

const HAND_BUILT = { wood: WOOD_HILTS, metal: METAL_HILTS };
// hand-built hilts that follow the drawn ones
const MORE_HILTS = { water: [{ name: 'S stream', build: stream }, { name: 'Fountain', build: fountain }, { name: 'Swept', build: swept }] };

export const SCHOOLS = Object.fromEntries(Object.entries(DATA).map(([school, { blades, hilts }]) => [school, {
  blades: blades.map(shapeBlade),
  hilts: HAND_BUILT[school] ?? [...hilts.map(({ name, ops }) => ({ name, build: () => drawn(school, ops) })), ...(MORE_HILTS[school] ?? [])],
}]));
