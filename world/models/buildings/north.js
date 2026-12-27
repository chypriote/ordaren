// The school of magic in the hidden town Grassaut.
import * as T from 'three';
import { P, M, C, on, box, quad, tri, gable, cyl, tube, ring, ball, rod, soup, person, rnd } from './kit.js';
import * as H from './houses.js';
const I = Math.PI, rock = M('plaster', '#6d6f72'), rockD = M('plaster', '#55585c'), tundra = M('turf', '#7d8359'), snow = C('#dfe5e6'), plank = M('plank', '#7a6048'), slab = M('slab', '#6f7274'), stone = M('stone', '#7f8182'), cut = M('block', '#9a9b98'), beam = C('#4f3d2c'), dark = C('#1d2022'), lit = H.glow, salt = C('#f1f2ee'), river = C('#5d8691');
const clear = (c, o) => new T.MeshLambertMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false }), fall = clear('#dcebf0', .82), foam = clear('#eef5f6', .28), shine = c => new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .55 }), gems = ['#5aa3bd', '#69ab80', '#bd8052', '#8a74b3', '#b0626b'].map(shine);
const gem = (x, y, z, s, i) => on(x, y, z, rnd() * 6, () => { for (let k = 0; k < 6; k++) { const a = k * 1.05 + rnd(), l = s * (k ? .45 + rnd() * .4 : 1.1), q = k ? .24 * s : 0, m = gems[i % 5]; on(Math.cos(a) * q, -.1 * s, Math.sin(a) * q, 0, () => { const e = [Math.cos(a) * l * (k ? .3 : .05), l, Math.sin(a) * l * (k ? .3 : .05)]; rod([0, 0, 0], e, .12 * s, m); on(...e, 0, () => cyl(0, .12 * s, .22 * s, m, 0, -.02 * s, 0, 7)) }) } });
const altar = (s = 1) => { cyl(1.5 * s, 1.7 * s, .5 * s, cut, 0, 0, 0, 14); cyl(.8 * s, 1 * s, .8 * s, cut, 0, .5 * s, 0, 14); for (let i = 0; i < 5; i++) gem(Math.cos(i * 1.26) * .4 * s, 1.3 * s, Math.sin(i * 1.26) * .4 * s, .8 * s, i) };
const saltFloor = (r, y) => { ring(0, r, salt, y); for (let i = 0; i < 9; i++) { const a = i * .7, q = r * (.8 + rnd() * .25); on(Math.cos(a) * q, 0, Math.sin(a) * q, 0, () => ring(0, r * (.12 + rnd() * .14), salt, y + .01 + i * .003)) } };
const cabin = (x, y, z, ry, w = 7, d = 5) => on(x, y, z, ry, () => { box(w + .6, 5, d + .6, stone, 0, -5); box(w, 3, d, plank); on(0, 0, 0, P, () => gable(d, w, 1.7, slab, plank, 0, 3, 0, .5)); box(1.1, 2, .14, C('#32261b'), -w * .22, 0, d / 2 + .02); for (const q of [.05, .3]) box(.8, .8, .14, lit, w * q, 1.2, d / 2 + .02) });

// ---- the falls: a river from the north, a cliff like a horseshoe, ledges with the town on the right
const TOP = 90, hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return v - Math.floor(v) }, line = (p, d) => { for (let i = 1; i < p.length; i++) if (d < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (d - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p.at(-1)[1] };
const LEFT = [[0, TOP], [3, 64], [6, 58], [9, 26], [16, 12], [40, 2]], RIGHT = [[0, TOP], [3, 73], [12, 71], [15, 51], [24, 49], [27, 29], [36, 27], [41, 8], [60, 2]];
const edge = x => -14 + Math.abs(x) ** 3 / 19000;
function high(x, z) {
  const n = (hash(Math.round(x / 2.5), Math.round(z / 2.5)) - .5), d = z - edge(x) + n * 1.6, k = Math.min(1, Math.max(0, (x - 28) / 14));
  if (d < 0) { const w = Math.abs(x + 4 * Math.sin(z / 30)) < 15; return w ? TOP - 3.5 : TOP + n * .5 + Math.max(0, -z - 60) * .06 * (Math.abs(x) > 40 ? 1 : 0) }
  return Math.max(Math.abs(x) < 24 ? -2 : 0, line(LEFT, d) * (1 - k) + line(RIGHT, d) * k + n * 2);
}
function falls({ pit }) {
  const c = 2.5, flat = [], steep = [], mid = [], white = [], h = (x, z) => pit && Math.hypot(x - pit[0], z - pit[1]) < pit[2] + 1.6 ? Math.min(high(x, z), pit[3] - .5) : high(x, z);
  for (let x = -120; x < 120; x += c) for (let z = -100; z < 92; z += c) {
    const a = [x, h(x, z), z], b = [x, h(x, z + c), z + c], e = [x + c, h(x + c, z + c), z + c], f = [x + c, h(x + c, z), z];
    for (const t of [[a, b, e], [a, e, f]]) { const y = t.map(q => q[1]), s = Math.max(...y) - Math.min(...y); (s > 3.2 ? hash(x, Math.round(y[0] / 9)) > .45 ? steep : mid : hash(Math.round(x / 9), Math.round(z / 7)) > .9 && z < -20 ? white : flat).push(...t.flat()) }
  }
  soup(flat, tundra); soup(steep, rock); soup(mid, rockD); soup(white, snow);
  for (let x = -120; x < 120; x += c) for (const z of [-100, 92.5]) quad([[x, h(x, z), z], [x + c, h(x + c, z), z], [x + c, -8, z], [x, -8, z]], rockD);
  for (let z = -100; z < 92; z += c) for (const x of [-120, 120]) quad([[x, h(x, z), z], [x, h(x, z + c), z + c], [x, -8, z + c], [x, -8, z]], rockD);
  box(52, .3, 100, river, 0, -.4, 42.5);
  box(40, .3, 88, river, 0, TOP - 1.2, -58);
  for (let i = 0; i < 30; i += 2) { const x = i - 15, z = edge(x + 1), k = 3.4 + rnd() * 1.6; quad([[x, TOP - .9, z - 3], [x + 2.1, TOP - .9, z - 3], [x + 2.1, TOP - 4, z + k], [x, TOP - 4, z + k]], fall); quad([[x, TOP - 4, z + k], [x + 2.1, TOP - 4, z + k], [x + 2.3, 0, z + k + 9], [x - .2, 0, z + k + 9]], fall); if (rnd() > .4) rod([x + rnd() * 2, TOP - 5, z + k + .4], [x + rnd() * 2, 20 + rnd() * 30, z + k + 6.5], .28, snow) }
  for (let i = 0; i < 46; i++) ball(2 + rnd() * 5, foam, (rnd() - .5) * 46, rnd() * rnd() * 22, 2 + rnd() * 18);
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = s * (26 + rnd() * 20), z = edge(x) + 6 + rnd() * 26; gem(x, h(x, z) + .3, z, 2 + rnd() * 3, i) }
  for (const [x, d, w] of [[48, 8, 7], [60, 8, 8], [73, 8, 6], [86, 8, 8], [54, 20, 7], [68, 20, 8], [82, 20, 6], [62, 32, 8], [76, 32, 7]]) { const y = line(RIGHT, d), s = Math.atan(3 * x * x / 19000); cabin(x - Math.sin(s) * 0, y + .4, edge(x) + d - 1, s * -.7, w) }
  for (const [x, z] of [[62, -14], [80, 4], [94, 20]]) cabin(x, TOP + .4, z, -.4);
  for (const [d0, d1, x] of [[0, 4, 41], [11.5, 16, 53], [23.5, 28, 66]]) for (let i = 0; i < 44; i++) { const t = i / 43, d = d0 + (d1 - d0) * t, X = x + t * 12, y = line(RIGHT, d); box(.7, .25, 2.6, beam, X, y + .9, edge(X) + d + 1.6, .5); if (i % 4 == 0) rod([X, y - 3, edge(X) + d + 2.6], [X, y + 2, edge(X) + d + 2.6], .09, beam) }
  for (let i = 0; i < 40; i++) { const x = (i % 2 ? 1 : -1) * (34 + rnd() * 80), z = -90 + rnd() * 75; if (z < edge(x) - 6 && !(pit && Math.hypot(x - pit[0], z - pit[1]) < 24)) on(x, h(x, z), z, 0, () => { cyl(.2, .3, 1.4, beam, 0, 0, 0, 6); for (let k = 0; k < 3; k++) cyl(.1, 1.7 - k * .45, 2, C('#3e5040'), 0, 1 + k * 1.3, 0, 7) }) }
}

// ---- a round shaft that the river drilled long ago. The front side broke away
function kettle() {
  const X = -37, R = 13, Z = edge(-37) - 7, F = 46, gap = 1.12, deep = TOP - F; on(48, 0, 0, 0, () => { falls({ pit: [X, Z, R, F] });
  const arc = (r0, r1, y, a0, a1, m, t = .3) => { const n = Math.ceil((a1 - a0) * 9); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, p = (r, q, Y) => [Math.sin(q) * r, Y, Math.cos(q) * r]; quad([p(r0, a, y), p(r0, b, y), p(r1, b, y), p(r1, a, y)], m); quad([p(r0, a, y), p(r0, b, y), p(r0, b, y - t), p(r0, a, y - t)], m) } };
  on(X, 0, Z, 0, () => {
    for (let k = 0; k < 5; k++) tube(R + (k % 2) * .5, R + ((k + 1) % 2) * .5, deep / 5, k % 2 ? rockD : rock, 0, F + k * deep / 5, 0, 40, gap - k * .06, I * 2 - (gap - k * .06) * 2); // the wall, open to +z
    arc(R, R + 5, TOP + .5, gap, I * 2 - gap, tundra); cyl(R + 1, R + 4, F - 4, rock, 0, 4, 0, 18); ring(0, R + 1, M('slab', '#777a7c'), F + .05); saltFloor(5.6, F + .1); on(0, F, 0, 0, () => altar(1.3));
    for (let i = 0; i < 14; i++) { const a = i * I / 7; person(Math.sin(a) * 7, Math.cos(a) * 7, ['#5b6350', '#6d5a48', '#4d5866'][i % 3], F + .05, null) }
    const p = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r], a0 = gap + .12, a1 = I * 2 - a0, at = (a, r, y, f) => on(Math.sin(a) * r, y, Math.cos(a) * r, a + I, f);
    for (let k = 0; k < 5; k++) { const y = F + 6.6 + k * 6.6, s0 = k % 2 ? a0 + .5 : a0, s1 = k % 2 ? a1 : a1 - .5; if (k < 5) { arc(R - 2.8, R + .4, y, s0, s1, plank); const n = 15; for (let i = 0; i <= n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n; rod(p(R - 2.7, a, y - 6.4), p(R - 2.7, a, y + 1.1), .16, beam); if (i < n) rod(p(R - 2.7, a, y + 1), p(R - 2.7, b, y + 1), .08, beam) } }
    }
    for (let k = 0; k < 6; k++) for (let i = 0; i < 9; i++) { const a = a0 + .3 + (a1 - a0 - .6) * i / 8, y = F + .1 + k * 6.6; at(a, R - .05, y, () => i % 2 ? (box(1.8, 1.5, .5, beam, 0, 1.8), box(1.4, 1.1, .6, lit, 0, 2)) : (box(1.9, 3, .5, cut), box(1.3, 2.6, .6, (i + k) % 3 ? dark : lit))) } // rooms cut in the rock
    for (let k = 0; k < 5; k++) { const b0 = k % 2 ? a0 + .5 : a1 - .5, s = k % 2 ? -1 : 1, y = F + k * 6.6; for (let i = 0; i < 16; i++) { const t = i / 15, a = b0 - s * .62 + s * t * .62; box(1.1, .22, 1.6, beam, Math.sin(a) * (R - 4.1), y + .3 + t * 6.2, Math.cos(a) * (R - 4.1), a + P) } } // stairs
    for (let i = 0; i < 9; i++) { const a = rnd() * 5 + .8; at(a, R - 1.6, F + 6.6 * (1 + i % 5), () => person(0, 0, '#5b6350', .05, null)) }
  }) });
}
const v = (n, size, why, f, dist, az, o) => ({ n, size, why, f, dist, az, bare: 1, ...o });
export const north = [['grassaut', 'School of magic, Grassaut', [
  v('In the round shaft', 'Yard 26 m wide, 44 m deep, five galleries', 'Long ago, the river drilled this round shaft with stones that turned in the water. Then the cliff broke, and the front side fell. The wizards found a round yard that was ready for them, and cut their rooms into its wall. White salt lies where they cast.', kettle, 122, .02, { y: 60, pol: 1.05 })]]];
