// PROTOTYPE, throwaway. The wood sword in three designs.
// Units are meters. The hand is at 0, the blade goes up (+y), x is the edge, z is the flat.
// Same length, grip and width of the guard as the sword of the knight prototype.
import * as T from 'three';

export const CORE = 0x46d46a;
export const Y0 = 0.135, TIP = 1.2;
const V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const bell = (x) => Math.exp(-x * x);
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- blade: a leaf with a light curve ----------
export const bend = (t) => 0.04 * t * t;
const halfWidth = (t) => {
  const e = clamp(((1 - t) * (TIP - Y0)) / 0.24); // the last 24 cm close to the point
  const leaf = 0.033 + 0.027 * bell((t - 0.64) / 0.23) - 0.009 * bell((t - 0.2) / 0.19) + 0.006 * bell(t / 0.06);
  return Math.max(0.0005, leaf * Math.pow(e, 0.62));
};
const thick = (t) => 0.0085 * (1 - 0.4 * t) * (0.25 + 0.75 * clamp(((1 - t) * (TIP - Y0)) / 0.12));

// The cross-section, as height of one face over u (-1 edge .. 1 edge). Each pair of
// numbers in `cuts` is one smooth strip, so the lines between strips stay sharp.
const PROFILES = {
  painting: { cuts: [-1, -0.62, -0.26, -0.07, 0, 0.07, 0.26, 0.62, 1], z: (u, f) => {
    const a = Math.abs(u);
    if (a >= 0.62) return (0.78 * (1 - a)) / 0.38;
    if (a >= 0.26) return 0.78 + (0.62 - a) * 0.4;
    if (a >= 0.07) return 0.92 - 0.42 * f * (1 - ((a - 0.165) / 0.095) ** 2);
    return 0.92 + 0.22 * f * (1 - a / 0.07);
  } },
  plain: { cuts: [-1, -0.6, -0.3, 0.3, 0.6, 1], z: (u, f) => {
    const a = Math.abs(u);
    if (a >= 0.6) return (0.8 * (1 - a)) / 0.4;
    if (a >= 0.3) return 0.8 + (0.6 - a) * 0.6;
    return 0.98 - 0.45 * f * (1 - (a / 0.3) ** 2);
  } },
  grown: { cuts: [-1, -0.66, 0, 0.66, 1], z: (u) => {
    const a = Math.abs(u);
    return a >= 0.66 ? (0.74 * (1 - a)) / 0.34 : 0.74 + 0.42 * (1 - a / 0.66);
  } },
};

export function blade(kind) {
  const P = PROFILES[kind], rows = 220, cols = 14;
  const pos = [], uv = [], edge = [], idx = [];
  for (const side of [1, -1]) {
    for (let c = 0; c < P.cuts.length - 1; c++) {
      const base = pos.length / 3;
      for (let i = 0; i <= rows; i++) {
        const t = i / rows, w = halfWidth(t), h = thick(t);
        const fuller = smooth((t - 0.015) / 0.06) * smooth((0.74 - t) / 0.16);
        for (let k = 0; k <= cols; k++) {
          const u = P.cuts[c] + ((P.cuts[c + 1] - P.cuts[c]) * k) / cols;
          pos.push(u * w + bend(t), Y0 + (TIP - Y0) * t, side * h * P.z(u, fuller));
          uv.push(u * 0.5 + 0.5, t);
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

// ---------- shapes for the hilts ----------
// A tube along a curve. radius(t) sets the thickness, ribs make ridges that twist.
export function tube(points, radius, { seg = 80, round = 24, ribs = 0, depth = 0, twist = 0, flat = 1 } = {}) {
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

// A turned part: a list of [radius, height] around the y axis.
const turned = (profile, seg = 48, sz = 1) => {
  const g = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), seg).toNonIndexed();
  g.scale(1, 1, sz);
  g.computeVertexNormals();
  return g;
};

// A small metal leaf, folded along its middle. It points along +y from 0.
function leaf(len, wide, curl = 0.25) {
  const n = 16, pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = wide * Math.sin(Math.PI * Math.pow(t, 0.75)) * (1 - 0.3 * t) + 0.0004;
    const z = curl * len * t * t;
    for (const [x, dz] of [[-w, 0.35 * w], [0, -0.0008], [w, 0.35 * w]]) { pos.push(x, t * len, z + dz); uv.push(x, t); }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
    const a = i * 3 + k, b = a + 1, d = a + 3, e = d + 1;
    idx.push(a, b, d, b, e, d);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const placed = (g, at, dir, spin = 0) => {
  g.applyQuaternion(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), spin));
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()));
  return g.translate(at.x, at.y, at.z);
};

// ---------- the stone and its core, in the middle of the hilt ----------
export function stone() {
  const shell = new T.IcosahedronGeometry(0.024, 1), p = shell.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => x.toFixed(4)).join();
    if (!seen.has(key)) seen.set(key, 0.86 + rand() * 0.28);
    const s = seen.get(key);
    p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 1.15, p.getZ(i) * s);
  }
  shell.computeVertexNormals();
  const core = new T.OctahedronGeometry(0.0115, 0).scale(0.8, 1.55, 0.8);
  return { shell, core };
}

// ---------- grips ----------
const GRIP_TOP = 0.092, GRIP_END = -0.255;
function grip(width = 0.0158, swell = 0.12) {
  const pts = Array.from({ length: 9 }, (_, i) => V(0, GRIP_TOP + ((GRIP_END - GRIP_TOP) * i) / 8, 0));
  return tube(pts, (t) => width * (1 + swell * Math.sin(Math.PI * t)), { seg: 120, round: 40, flat: 0.82 });
}
// a flat leather band or cord, wound around the grip
function wrap(turns, r, thickness, { from = GRIP_TOP - 0.006, to = GRIP_END + 0.006, dir = 1 } = {}) {
  const n = turns * 28;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, y = from + (to - from) * t, a = dir * t * turns * Math.PI * 2;
    const rr = r * (1 + 0.12 * Math.sin(Math.PI * ((y - GRIP_TOP) / (GRIP_END - GRIP_TOP))));
    return V(Math.cos(a) * rr, y, Math.sin(a) * rr * 0.82);
  });
  return tube(pts, thickness, { seg: n * 2, round: 8 });
}

// ---------- design A: after the painting of the wood knight ----------
function painting() {
  const metal = [], dark = [], leather = [], cord = [], leaves = [];
  for (const s of [-1, 1]) {
    // main branch: from the stone out to the tip, and then up
    const main = [V(s * 0.006, 0.098, 0), V(s * 0.045, 0.108, 0.004), V(s * 0.095, 0.118, -0.003), V(s * 0.135, 0.142, 0.002), V(s * 0.15, 0.178, 0), V(s * 0.138, 0.2, 0)];
    metal.push(tube(main, (t) => 0.0165 * (1 - 0.78 * t) + 0.001, { ribs: 6, depth: 0.14, twist: s * 22 }));
    // side twigs
    for (const [from, to, r] of [
      [main[2], V(s * 0.118, 0.082, 0.006), 0.0065],
      [main[1], V(s * 0.072, 0.168, 0.012), 0.0062],
      [main[1], V(s * 0.066, 0.158, -0.014), 0.0055],
      [main[3], V(s * 0.178, 0.135, -0.005), 0.0048],
    ]) {
      const mid = from.clone().lerp(to, 0.55).add(V(s * 0.008, -0.004, 0.004));
      metal.push(tube([from, mid, to], (t) => r * (1 - 0.8 * t) + 0.0007, { seg: 40, round: 14, ribs: 5, depth: 0.12, twist: 9 }));
      leaves.push(placed(leaf(0.038, 0.0105, 0.18), to, to.clone().sub(mid), rand() - 0.5));
    }
    leaves.push(placed(leaf(0.05, 0.013, 0.1), main[5], V(-s * 0.45, 0.9, 0), 0));
    // two shoots that climb the root of the blade
    for (const z of [-1, 1]) {
      const vine = [V(s * 0.02, 0.112, z * 0.014), V(s * 0.03, 0.15, z * 0.01), V(s * 0.012, 0.19, z * 0.0095), V(s * 0.022, 0.232, z * 0.0085), V(s * 0.01, 0.262, z * 0.0085)];
      metal.push(tube(vine, (t) => 0.0048 * (1 - 0.85 * t) + 0.0006, { seg: 60, round: 10, ribs: 4, depth: 0.15, twist: 14 }));
      leaves.push(placed(leaf(0.026, 0.007, 0.1), vine[2], V(s * 0.9, 0.55, z * 0.1), 0));
    }
  }
  // the setting: two twisted rings around the stone, on each face
  for (const z of [-1, 1]) for (const [r, p] of [[0.031, 0], [0.035, Math.PI]]) {
    const pts = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return V(Math.cos(a) * r * 0.95, 0.12 + Math.sin(a) * r * 1.12, z * (0.02 + 0.0028 * Math.sin(a * 5 + p))); });
    metal.push(tube(pts, 0.0036, { seg: 90, round: 10 }));
  }
  metal.push(turned([[0, 0.088], [0.02, 0.09], [0.023, 0.096], [0.017, 0.101], [0, 0.101]], 40, 0.85));
  // grip and a bud as pommel
  leather.push(grip());
  cord.push(wrap(13, 0.0166, 0.0027), wrap(3, 0.0172, 0.0016, { dir: -1 }));
  metal.push(turned([[0, -0.3], [0.014, -0.297], [0.026, -0.283], [0.023, -0.266], [0.017, -0.259], [0.021, -0.254], [0.016, -0.248], [0, -0.248]], 48, 0.85));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, out = V(Math.cos(a), 0, Math.sin(a) * 0.85);
    leaves.push(placed(leaf(0.052, 0.013, 0.02), V(out.x * 0.018, -0.262, out.z * 0.018), V(out.x * 0.28, -1, out.z * 0.28), -a - Math.PI / 2));
  }
  metal.push(turned([[0, -0.328], [0.005, -0.318], [0.008, -0.302], [0, -0.296]], 16));
  return { metal, dark, leather, cord, leaves };
}

// ---------- design B: old and plain ----------
function plain() {
  const metal = [], dark = [], leather = [], cord = [], leaves = [];
  // a straight bar, eight-sided, that opens into a flat leaf at each end
  for (const s of [-1, 1]) {
    const pts = [V(s * 0.012, 0.116, 0), V(s * 0.06, 0.117, 0), V(s * 0.1, 0.12, 0), V(s * 0.128, 0.124, 0)];
    const bar = tube(pts, (t) => 0.0135 - 0.004 * Math.sin(Math.PI * Math.min(1, t * 1.1)), { seg: 40, round: 8, flat: 0.8 }).toNonIndexed();
    bar.computeVertexNormals();
    metal.push(bar);
    metal.push(turned([[0.0105, -0.008], [0.015, -0.004], [0.015, 0.002], [0.0105, 0.006]], 8, 0.8).rotateZ(-s * Math.PI / 2).translate(s * 0.122, 0.1235, 0));
    for (const z of [-1, 1]) metal.push(placed(leaf(0.062, 0.022, 0), V(s * 0.124, 0.125, z * 0.0015), V(s, 0.22, 0), z > 0 ? 0 : Math.PI));
  }
  // a plain round setting for the stone
  for (const z of [-1, 1]) {
    metal.push(new T.TorusGeometry(0.029, 0.006, 16, 56).scale(1, 1.12, 1).translate(0, 0.12, z * 0.019));
    dark.push(new T.TorusGeometry(0.0365, 0.0022, 8, 56).scale(1, 1.12, 1).translate(0, 0.12, z * 0.015));
  }
  metal.push(turned([[0, 0.086], [0.0185, 0.087], [0.02, 0.099], [0, 0.099]], 8, 0.85));
  // leather grip with two iron rings
  leather.push(grip(0.0165, 0.06));
  cord.push(wrap(22, 0.0164, 0.0017));
  for (const y of [0.078, -0.082, -0.242]) dark.push(turned([[0.0182, -0.007], [0.0205, -0.004], [0.0205, 0.004], [0.0182, 0.007]], 40, 0.83).translate(0, y, 0));
  // a wheel as pommel
  const wheel = turned([[0, -0.019], [0.018, -0.019], [0.022, -0.013], [0.034, -0.012], [0.039, -0.005], [0.039, 0.005], [0.034, 0.012], [0.022, 0.013], [0.018, 0.019], [0, 0.019]], 56);
  wheel.rotateX(Math.PI / 2).translate(0, -0.291, 0);
  metal.push(wheel);
  for (const z of [-1, 1]) dark.push(new T.TorusGeometry(0.027, 0.0018, 8, 56).translate(0, -0.291, z * 0.0135));
  metal.push(turned([[0, -0.338], [0.007, -0.334], [0.009, -0.328], [0.0075, -0.318], [0, -0.318]], 16));
  return { metal, dark, leather, cord, leaves };
}

// ---------- design C: grown, roots of metal around the stone ----------
function grown() {
  const metal = [], dark = [], leather = [], cord = [], leaves = [];
  const root = (pts, r, o = {}) => metal.push(tube(pts, (t) => r * Math.pow(1 - t, 0.8) + 0.0007, { seg: 90, round: 14, ribs: 4, depth: 0.16, twist: 18, ...o }));
  for (const s of [-1, 1]) for (const z of [-1, 1]) {
    // around the stone and out to the side
    root([V(s * 0.006, 0.066, z * 0.016), V(s * 0.03, 0.094, z * 0.023), V(s * 0.037, 0.124, z * 0.019), V(s * 0.07, 0.137 + z * 0.006, z * 0.012), V(s * 0.112, 0.127 - z * 0.008, z * 0.004), V(s * 0.158, 0.15 + z * 0.012, -z * 0.006)], 0.0105);
    // under the stone and out, crossing the first one
    root([V(-s * 0.012, 0.072, z * 0.015), V(s * 0.012, 0.088, z * 0.024), V(s * 0.048, 0.1, z * 0.014), V(s * 0.09, 0.113 + z * 0.01, z * 0.009), V(s * 0.128, 0.102 + z * 0.004, z * 0.001), V(s * 0.146, 0.074, 0)], 0.0085);
    // up into the blade
    root([V(s * 0.03, 0.1, z * 0.019), V(s * 0.035, 0.14, z * 0.012), V(s * 0.016, 0.172, z * 0.01), V(s * 0.006, 0.215, z * 0.0092), V(s * 0.014, 0.265, z * 0.0085), V(s * 0.003, 0.31, z * 0.0075)], 0.006);
    // thin hair roots
    root([V(s * 0.07, 0.137, z * 0.012), V(s * 0.085, 0.162, z * 0.016), V(s * 0.107, 0.168, z * 0.008), V(s * 0.114, 0.188, z * 0.002)], 0.0038, { seg: 40, round: 8 });
  }
  // two strands that go down around the grip and end in a knot
  for (const k of [0, 1, 2]) {
    const n = 40, pts = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, a = (k / 3) * Math.PI * 2 + t * Math.PI * 4.5, r = 0.0172 + 0.004 * Math.pow(1 - t, 4);
      return V(Math.cos(a) * r, 0.094 - 0.35 * t, Math.sin(a) * r * 0.84);
    });
    metal.push(tube(pts, (t) => 0.0048 - 0.0022 * Math.sin(Math.PI * t), { seg: 200, round: 10, ribs: 3, depth: 0.14, twist: 40 }));
  }
  leather.push(grip(0.0152, 0.14));
  cord.push(wrap(26, 0.0153, 0.0013, { dir: -1 }));
  for (let k = 0; k < 5; k++) {
    const axis = V(Math.sin(k * 2.4), Math.cos(k * 1.7), Math.sin(k * 3.1 + 1)).normalize(), q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), axis);
    const pts = Array.from({ length: 29 }, (_, i) => { const a = (i / 28) * Math.PI * 1.75 + k; return V(Math.cos(a) * 0.019, Math.sin(a) * 0.019, 0.006 * Math.sin(a * 2)).applyQuaternion(q).add(V(0, -0.28, 0)); });
    metal.push(tube(pts, (t) => 0.0064 * (1 - 0.6 * t) + 0.001, { seg: 60, round: 10, ribs: 4, depth: 0.14, twist: 10 }));
  }
  metal.push(new T.IcosahedronGeometry(0.016, 2).translate(0, -0.28, 0));
  return { metal, dark, leather, cord, leaves };
}

export const HILTS = { painting, plain, grown };
