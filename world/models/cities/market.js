// The painted market stalls of the cities. stalls/stalls.js gives the shapes and the goods of each town.
// City.make() opens the market of its town, and then each call of stall() sets the next stall of that town.
import { stamp } from '../buildings/painted.js';
import { person } from '../buildings/kit.js';
import { loadStalls, townStalls, merged, material, lampParts } from '../stalls/stalls.js';

await loadStalls();
const made = new Map();
let town, queue, next;
export function openMarket(name) { town = name; queue = null; next = 0 }

// a stall at x, z, inside on(). Its front looks toward +z before it turns by ry
export function stall(x, z, ry, y = 0) {
  queue ??= townStalls(town, 40);
  const choice = queue[next++ % queue.length], key = JSON.stringify(choice);
  if (!made.has(key)) { const { geo, map } = merged(choice); made.set(key, [[geo, material(map)]]) }
  stamp(made.get(key), x, y, z, ry);
}

// the oil lamp in a cage, with its lamp glass at x + .42
let light;
export const lamp = (x, z, y = 0) => stamp(light ??= lampParts(), x, y, z);

// A market that is not a square: some stalls stand in a loose ring around the middle, some along the streets that
// pass, and some in small groups. Each town gets its own picture from its own streets, water and houses.
// Call it inside on(x, y, z, ry) at job time, when all streets and houses stand.
// keep: [x, z, radius] of the things that already stand on the market.
const COATS = ['#7d5a4a', '#5f7f45', '#8a6a3a', '#58606c', '#9b4e2c'];
const segment = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) };
export function scatter(c, x, z, ry, n, w, d, { keep = [[0, 0, 3.5]], lamps = false } = {}) {
  let seed = Math.abs(Math.round(x * 131 + z * 977 + n * 31)) % 2147483646 + 1;
  const R = (a = 0, b = 1) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
  const co = Math.cos(ry), si = Math.sin(ry), world = (lx, lz) => [x + lx * co + lz * si, z - lx * si + lz * co], local = (wx, wz) => [(wx - x) * co - (wz - z) * si, (wx - x) * si + (wz - z) * co];
  const reach = Math.max(w, d) * 1.35, y0 = c.y(x, z), placed = [];
  let grow = 1;        // a crowded market spreads further: while places are missing, the search goes out
  // the pieces of street near the market, in the places of the market
  const roads = c.streets.flatMap(s => s.p.slice(1).map((b, i) => ({ a: local(...s.p[i]), b: local(...b), w: s.w })).filter(q => Math.hypot(...q.a) < reach * 2.2));
  const ring = () => { const a = R(0, Math.PI * 2), q = R(.55, .95) * grow; const p = [Math.sin(a) * w * q, Math.cos(a) * d * q]; return { p, face: [R(-2, 2), R(-2, 2)] } };
  const road = () => { const q = roads[Math.floor(R(0, roads.length))], t = R(), at = [q.a[0] + (q.b[0] - q.a[0]) * t, q.a[1] + (q.b[1] - q.a[1]) * t], L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) || 1, side = R() < .5 ? -1 : 1, off = q.w / 2 + R(2.1, 3.4); return { p: [at[0] - (q.b[1] - q.a[1]) / L * side * off, at[1] + (q.b[0] - q.a[0]) / L * side * off], face: at } };
  const group = () => { const m = placed[Math.floor(R(0, placed.length))], a = m.ry + (R() < .5 ? -1 : 1) * R(1.2, 1.9), k = R(5, 6.2); return { p: [m.x + Math.sin(a) * k, m.z + Math.cos(a) * k], face: [m.x + Math.sin(m.ry) * 4, m.z + Math.cos(m.ry) * 4] } };
  // the market has its own block, which must not keep the stalls out
  const all = c.no; c.no = all.filter(b => { const dx = x - b.x, dz = z - b.z, co = Math.cos(b.ry || 0), si = Math.sin(b.ry || 0); return Math.abs(dx * co - dz * si) > b.w / 2 || Math.abs(dx * si + dz * co) > b.d / 2 });
  for (let tries = 0; placed.length < n && tries < 2400; tries++) {
    grow = 1 + tries / 1600;
    const k = R(), { p, face } = placed.length && k < .3 ? group() : roads.length && k < .65 ? road() : ring();
    if (Math.hypot(...p) > reach * grow || keep.some(([kx, kz, r]) => Math.hypot(p[0] - kx, p[1] - kz) < r + 2.2) || placed.some(m => Math.hypot(p[0] - m.x, p[1] - m.z) < 5)) continue;
    const turn = Math.atan2(face[0] - p[0], face[1] - p[1]) + R(-.3, .3), [wx, wz] = world(...p);
    if (!c.free({ x: wx, z: wz, w: 4.2, d: 3.4, ry: turn + ry, steep: 1.2 }, .3) || roads.some(q => segment(p[0], p[1], q.a, q.b) < q.w / 2 + 1.7)) continue;
    placed.push({ x: p[0], z: p[1], ry: turn, y: c.y(wx, wz) - y0 });
  }
  c.no = all;
  for (const m of placed) {
    const beside = (side, front) => [m.x + Math.cos(m.ry) * side + Math.sin(m.ry) * front, m.z - Math.sin(m.ry) * side + Math.cos(m.ry) * front];
    stall(m.x, m.z, m.ry, m.y);
    if (lamps) { const [lx, lz] = beside(2.3, .9); lamp(lx - .42, lz, m.y) }
    // the people who buy
    for (let i = Math.floor(R(1, 4)); i > 0; i--) { const [px, pz] = beside(R(-1.6, 1.6), R(2.3, 3.6)); person(px, pz, COATS[Math.floor(R(0, 5))]) }
  }
  return placed.length;
}
