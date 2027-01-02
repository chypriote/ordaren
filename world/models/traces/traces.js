// What events leave behind, on the model of Narmay: the same scene when it is new and after 1, 10, 50 and 100 years.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { narmay } from '../cities/mere.js';
import { City, noise, curve, inside, lineD, r, banner } from '../cities/engine.js';
import { house as painted, special } from '../buildings/painted.js';
import { one } from '../lib/glb.js';
import { C, M, on, quad, tri, rnd, reseed } from '../buildings/kit.js';

const TIMES = [['New', 'The same night.'], ['1 year', '1 year later: one night of your time.'], ['10 years', '10 years later: 3.5 days of your time.'], ['50 years', '50 years later: 2.5 weeks of your time.'], ['100 years', '100 years later: 5 weeks of your time.']];
// n, name, place [x, z], distance of the camera, one text for each time: [full town, poor town]
const same = a => [a, a];
const TRACES = [
  ['Fire', [-62, 55], 105, [same('Black walls without roofs.'), ['Most houses stand again.', 'Still black.'], ['All built again.', 'Gaps stay, with bushes.'], ['All built again.', 'A few low walls.'], ['No trace.', 'A few mounds.']]],
  ['Siege', [70, 112], 150, [same('A hole in the wall, the ram, ladders, sharp stakes and the camp of the attackers.'), ['The hole is closed with new stone. The camp is green.', 'The hole is open. The camp is green.'], same('Closed. The new stone keeps another color.'), same('The new stone keeps another color.'), same('The new stone keeps another color.')]],
  ['Battle', [158, 162], 115, [same('The dead, broken carts, weapons, banners, crows, the burnt dead and an open mass grave.'), same('Grass covers the ground. One long mound stays over the mass grave.'), same('A low green mound.'), same('A low green mound.'), same('The mound is almost flat.')]],
  ['Hunger', [-62, -88], 60, [same('Nothing is broken. Boards on doors and windows, dry grass, weeds in the fields.'), ['Most houses are lived in. A few roofs fell.', 'The roofs fell.'], ['No trace.', 'No roofs, bushes in the houses.'], ['No trace.', 'Low walls.'], ['No trace.', 'Mounds.']]],
  ['Broken bridge', [10, -36], 170, [same('The two ends, the feet in the water and a raft.'), ['A new bridge with new stone.', 'Nobody pays. People use the raft.'], ['A new bridge with new stone.', 'Nobody pays. People use the raft.'], ['A new bridge with new stone.', 'The stone feet stay.'], ['A new bridge with new stone.', 'The stone feet stay.']]],
  ['Huge beast', [-24, -210], 240, [same('The Stilt walker passed: craters full of water, far apart, and broken trees.'), ['The beams are gone. The craters hold water.', 'Broken wood still lies here.'], same('Green ponds.'), same('No trace in the fields.'), same('No trace in the fields.')]],
  ['Ultimate', [-150, 110], 120, [same('The mark of water: ice stands here.'), same('The ice stays.'), same('The ice stays.'), same('The ice stays.'), same('The ice stays.')]],
  ['Lava (look only)', [192, -145], 270, [same('A black tongue over fields and road, still hot.'), same('Black. A new path goes around it.'), same('Black, with the first green.'), same('The best soil: fields again.'), same('Fields. The path keeps its bend.')]],
  ['Old ruin', [-205, -95], 140, TIMES.map(() => same('About 1,600 years old: grey, low, without soot. People take a few more stones with time.'))]];

const HOLE = [56, 80], ICE = [-150, 110];
const lava = curve([[290, -232], [262, -196], [226, -196], [205, -160], [214, -126], [180, -108], [146, -112], [130, -86], [112, -76]]), arm = curve([[205, -160], [172, -164], [158, -140], [136, -140]]), detour = curve([[94, -94], [96, -130], [112, -162], [150, -182], [196, -208]]);
// the Stilt walker: six legs, so two rows of craters, and one shorter stride, because it limps
const STEPS = [[-52, -268, 10], [-18, -248, 7.5], [-48, -218, 8.5], [-8, -204, 10], [-36, -170, 7.5], [2, -152, 9]];
const onLava = (p, w) => lineD(p.x, p.z, lava) < w || lineD(p.x, p.z, arm) < w * .7;
const onStep = (p, e) => STEPS.some(([x, z, s]) => Math.hypot(p.x - x, p.z - z) < s + e);
// a tongue of lava as an outline: it swells, narrows and has lobes
function tongue(p, w) { const a = [], b = []; p.forEach((q, i) => { const u = p[Math.max(0, i - 1)], v = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / L, nz = (v[0] - u[0]) / L, end = i == p.length - 1 ? .5 : 1, k = s => w * end * Math.max(.3, 1 + .7 * noise(q[0] / 17 + s, q[1] / 17) + .35 * noise(q[0] / 6, q[1] / 6 + s)); a.push([q[0] + nx * k(3), q[1] + nz * k(3)]); b.push([q[0] - nx * k(8), q[1] - nz * k(8)]) }); const e = p[p.length - 1], f = p[p.length - 2], L = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1; return [...a, [e[0] + (e[0] - f[0]) / L * w, e[1] + (e[1] - f[1]) / L * w], ...b.reverse()] }
const near = (o, p, d) => Math.hypot(o.x - p[0], o.z - p[1]) < d;

// ---- the shapes of the traces: painted models (painted.py, ../land/painted.py) and copies of other painted ones
const PART = Object.fromEntries(await Promise.all([
  ...['roofless', 'low-walls', 'mound', 'boards', 'dry-grass', 'stakes', 'ladder', 'ram', 'broken-cart', 'spears', 'shield-red', 'shield-blue', 'banner-red', 'banner-blue', 'crow', 'pyre', 'grave-mound', 'grave-open', 'clod', 'ice', 'old-ruin', 'fallen-stones'].map(n => [n, 'traces/painted/' + n]),
  ...['burnt-house', 'bush-small', 'rock-lava', 'fallen-tree'].map(n => [n, 'land/painted/' + n]),
  ...['man-1', 'woman-1', 'man-2', 'woman-2', 'old-man', 'guard'].map(n => [n, 'land/people/' + n]),
  ['tent', 'caravans-picture/glb/tent-army'], ['raft', 'caravans-picture/glb/raft']
].map(async ([n, path]) => [n, await one(T, path)])));
const PEOPLE = ['man-1', 'woman-1', 'man-2', 'woman-2', 'old-man', 'guard'];

// where to nail boards on a painted house: where a ray from outside meets a wall, two places on each side.
// The far copies of the houses are too small to show their doors and windows
const openings = new Map();
function holesOf(h) {
  const key = [h.l.k, h.i, h.q] + ''; if (openings.has(key)) return openings.get(key);
  const meshes = painted(h.l.k, h.i, h.q).parts.map(([g]) => new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }))), ray = new T.Raycaster(), list = [];
  for (const side of [0, 1, 2, 3]) {
    const a = side * Math.PI / 2, out = new T.Vector3(Math.sin(a), 0, Math.cos(a)), along = new T.Vector3(out.z, 0, -out.x);
    let found = 0;
    for (const u of [-2, 2, -3.6, 3.6, -.4]) {
      if (found == 2) break;
      ray.set(out.clone().multiplyScalar(30).addScaledVector(along, u).setY(1.25), out.clone().negate());
      const hit = ray.intersectObjects(meshes)[0]; if (!hit) continue;
      const n = hit.face.normal; if (Math.abs(n.y) > .2 || Math.abs(n.dot(out)) < .8) continue;
      list.push({ x: hit.point.x, y: hit.point.y, z: hit.point.z, ry: a, w: 1.1, h: 1.2 }); found++;
    }
  }
  openings.set(key, list); return list;
}
// state of a burned or a hungry house, for each time. '' = built again and lived in
function stateOf(kind, t, poor, k) {
  if (kind == 'fire') return [() => 'burned', () => poor || k % 3 == 0 ? 'burned' : '', () => poor && k % 3 == 0 ? 'bushes' : '', () => poor && k % 6 == 0 ? 'low' : '', () => poor && k % 6 == 0 ? 'mound' : ''][t]();
  return [() => 'boarded', () => poor ? 'roofless' : k % 4 == 0 ? 'roofless' : '', () => poor ? 'bushes' : '', () => poor ? 'low' : '', () => poor ? 'mound' : ''][t]();
}

// the painted bridge of Narmay without its middle: the triangles of the deck between two places go away.
// half: how much of the length goes away. high: the share of the height below which the feet stay
function broken(parts, half, high) {
  return parts.map(([g, m]) => {
    const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, keep = [];
    g.computeBoundingBox(); const mid = g.boundingBox.getCenter(new T.Vector3()), s = g.boundingBox.getSize(new T.Vector3()), long = s.x > s.z, low = g.boundingBox.min.y + s.y * high;
    for (let i = 0; i < n; i += 3) {
      const v = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k), u = v.reduce((q, j) => q + (long ? P.getX(j) : P.getZ(j)), 0) / 3 - (long ? mid.x : mid.z), y = v.reduce((q, j) => q + P.getY(j), 0) / 3;
      if (Math.abs(u) > (long ? s.x : s.z) * half || y < low) keep.push(...v);
    }
    const out = g.clone(); out.setIndex(keep); return [out, m];
  });
}

function make(t, poor) {
  const c = narmay(), list = []; c.town = 'Narmay'; reseed(900 + t * 2 + poor);
  // one copy of a painted model. s: a size or three. lift: above the ground. rx: how far it lies over. y: a height instead of the ground
  const put = (name, x, z, ry = 0, s = 1, lift = 0, rx = 0, color, y) => list.push({ name, x, z, ry, s, lift, rx, color, y });
  // the people of the city do not change in this test: only the marked houses get another state
  let k = 0; const marked = [];
  c.put = c.put.filter(h => { const kind = near(h, [-62, 55], 30) ? 'fire' : near(h, [-62, -88], 30) ? 'hunger' : null; if (!kind) return true; const s = stateOf(kind, t, poor, k++); if (s) marked.push([h, s]); if (s == 'boarded') h.wash = '#8f938f'; return !s || s == 'boarded' });

  // the bridge: whole, or without its middle, with a ferry raft beside it
  const bridge = c.art.find(a => a.name == 'bridge-low-and-long');
  const across = [Math.cos(bridge.ry), -Math.sin(bridge.ry)], side = [Math.sin(bridge.ry), Math.cos(bridge.ry)];
  const spot = (u, v) => [bridge.x + across[0] * u + side[0] * v, bridge.z + across[1] * u + side[1] * v];
  if (t == 0 || poor) {
    c.jobs[0] = () => {};
    bridge.parts = broken(special(bridge.name), t < 3 ? .18 : .34, .42);
    if (t < 3) {
      put('raft', ...spot(-3, 14), bridge.ry, .9, 0, 0, undefined, .1);
      for (const [u, v, i] of [[-27, 14, 0], [27, 14, 1]]) put(PEOPLE[i], ...spot(u, v), bridge.ry, 1.5);
      put('man-2', ...spot(-5, 14), bridge.ry, 1.4, 0, 0, undefined, 1.2);
      for (const u of [-8, 1, 9]) put('fallen-stones', ...spot(u, r(3, -3)), r(3), .8, 0, 0, undefined, -.5);
    }
  }

  // the siege: a hole, or new stone where the hole was
  const open = t == 0 || (t == 1 && poor);
  const gone = f => (t < 3 && onStep(f, 13)) || (t < 3 && onLava(f, 26)) || near(f, [150, 145], t == 0 ? 52 : 18) || near(f, [-205, -95], 22) || near(f, ICE, 16) || (t == 0 && near(f, [86, 118], 26));
  c.fields = c.fields.filter(f => !gone(f));
  c.tree = c.tree.filter(([x, z]) => !((t < 2 && onStep({ x, z }, 8)) || (t < 4 && onLava({ x, z }, 20)) || near({ x, z }, ICE, 14)));
  if (t == 0) for (const f of c.fields) if (near(f, [-62, -140], 75)) f.c = f.c.map((_, i) => i % 2 ? '#77764a' : '#8a8455');

  c.paint.push(({ g, line, fill }) => {
    const blot = (x, z, a, b, col) => { g.fillStyle = col; for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse(x + (rnd() - .5) * a * 1.7, z + (rnd() - .5) * b * 1.7, a * (.1 + rnd() * .2), b * (.1 + rnd() * .2), rnd() * 3, 0, 7); g.fill() } };
    if (t == 0) { blot(86, 118, 24, 20, 'rgba(92,70,44,.75)'); blot(150, 145, 42, 30, 'rgba(120,96,62,.4)'); blot(-62, 55, 24, 20, 'rgba(45,40,36,.5)') }
    // craters: thrown soil and cracks
    if (t < 3) for (const [x, z, s] of STEPS) { blot(x + r(4, -4), z + r(4, -4), s * r(1.6, .9), s * r(1.4, .8), ['rgba(70,50,32,.8)', 'rgba(104,84,52,.6)', 'rgba(100,122,58,.5)'][t]); if (t < 2) for (let i = 0; i < 3 + Math.floor(r(7)); i++) { let a = r(6.28), px = x + Math.cos(a) * s, pz = z + Math.sin(a) * s; const c0 = [[px, pz]]; for (let q = 0; q < 3; q++) { a += r(.7, -.7); px += Math.cos(a) * r(5, 2.5); pz += Math.sin(a) * r(5, 2.5); c0.push([px, pz]) } line(c0, t ? .6 : 1.2, '#3a2a1c') } }
    const col = ['#1d1917', '#211d1b', '#2b2724', '#4a3a28', '#54442e'][t];
    fill(tongue(lava, 14), col); fill(tongue(arm, 7), col);
    if (t == 0) { line(lava, 3.5, '#c9561f'); line(arm, 2, '#c9561f') }
    if (t == 2) for (let i = 0; i < lava.length; i += 2) blot(lava[i][0], lava[i][1], 10, 8, 'rgba(100,122,58,.18)');
    if (t >= 1) line(detour, 5, '#c2a676')
  });

  // the marked houses: ruins in the size of each plot
  const bushes = (x, z, w, n) => { for (let i = 0; i < n; i++) put('bush-small', x + r(w, -w), z + r(w, -w), r(6.28), r(.75, .45)) };
  for (const [h, state] of marked) {
    const q = Math.min(h.w / 10, h.d / 8);
    if (state == 'burned') put('burnt-house', h.x, h.z, h.ry, q);
    if (state == 'roofless') put('roofless', h.x, h.z, h.ry, q);
    if (state == 'bushes') { put('roofless', h.x, h.z, h.ry, [q, q * .6, q]); bushes(h.x, h.z, 2, 2) }
    if (state == 'low') { put('low-walls', h.x, h.z, h.ry, q); bushes(h.x, h.z, 2, 1) }
    if (state == 'mound') put('mound', h.x, h.z, h.ry, q * .8);
  }
  // a house that is closed: boards over each opening, dry grass at the walls
  for (const h of c.put) if (h.wash) {
    const cs = Math.cos(h.ry), sn = Math.sin(h.ry), q = c.hs ?? 1, world = (x, z) => [h.x + (x * cs + z * sn) * q, h.z + (z * cs - x * sn) * q];
    const base = Math.max(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.y(h.x + a * h.w / 2 * cs + b * h.d / 2 * sn, h.z - a * h.w / 2 * sn + b * h.d / 2 * cs))) - .25;
    for (const o of holesOf(h)) put('boards', ...world(o.x + Math.sin(o.ry) * .1, o.z + Math.cos(o.ry) * .1), h.ry + o.ry, [o.w * q * .95, o.h / 1.2 * q, q], 0, 0, undefined, base + o.y * q);
    for (let i = 0; i < 16; i++) { const a = r(6.28); put('dry-grass', h.x + Math.cos(a) * h.w * .55, h.z + Math.sin(a) * h.d * .55, r(6.28), r(1.3, .8)) }
  }
  // lava: rough black rock on the tongue
  if (t < 3) for (const [path, w, n] of [[lava, 13, 6], [arm, 6, 3]]) for (let i = 0; i < path.length; i++) for (let q = 0; q < n; q++) { const x = path[i][0] + r(w, -w), z = path[i][1] + r(w, -w); if (Math.abs(x) < c.size - 3 && Math.abs(z) < c.size - 3) put('rock-lava', x, z, r(6.28), [r(2.2, .8), r(1.9, .5), r(2, .8)], -.3) }
  // siege camp: a ditch side with stakes to the wall, tents, ladders and the ram
  if (t == 0) {
    for (let i = 0; i < 13; i++) { const x = 66 + (i % 5) * 11 + r(2, -2), z = 128 + Math.floor(i / 5) * 11 + r(2, -2); if (i % 4 == 3) put('broken-cart', x, z, r(6.28)); else put('tent', x, z, r(.3, -.3)) }
    for (let i = 0; i < 8; i++) { const a = .15 + i / 7 * 2.1; put('stakes', 58 + Math.cos(a) * 16 + i * 5.4, 104 + Math.sin(a) * 6 - i * 2, Math.PI + r(.2, -.2)) }
    put('ladder', 44, 87, -.46 + Math.PI); put('ladder', 70, 74, -.46 + Math.PI); put('ladder', 74, 100, 1.2 + Math.PI, 1, .2, 1.45);
    put('ram', HOLE[0] + 5, HOLE[1] + 12, -.46 + Math.PI);
    for (let i = 0; i < 4; i++) put('fallen-stones', HOLE[0] + r(9, -5), HOLE[1] + r(9, -5), r(6.28), r(1, .6));
  }
  // battle: fallen people, weapons, shields, banners, carts, the fire of the dead and the graves.
  // Twice the size of a person, so that you see them from far
  const fallen = (x, z, i, q = 1.6, lift = .35) => put(PEOPLE[i % 6], x, z, r(6.28), q, lift, -Math.PI / 2);
  if (t == 0) {
    for (let i = 0; i < 36; i++) fallen(146 + r(38, -38), 136 + r(24, -24), i);
    for (let i = 0; i < 18; i++) put('spears', 148 + r(44, -44), 138 + r(28, -28), r(6.28), 1.4);
    for (let i = 0; i < 26; i++) put(i % 2 ? 'shield-red' : 'shield-blue', 148 + r(42, -42), 138 + r(28, -28), r(6.28), 1.6, .05);
    for (let i = 0; i < 7; i++) put(i % 2 ? 'banner-red' : 'banner-blue', 148 + r(34, -34), 134 + r(20, -20), r(6.28), 1.6);
    for (let i = 0; i < 8; i++) put('broken-cart', 150 + r(36, -36), 140 + r(22, -22), r(6.28), 1.4);
    // the burnt dead: a wide bed of ash with a heap of black bodies and charred wood
    put('pyre', 192, 156);
    for (let i = 0; i < 24; i++) { const a = r(6.28), d = r(5.5); put(PEOPLE[i % 6], 192 + Math.cos(a) * d, 156 + Math.sin(a) * d, r(6.28), 1.5, 2.2 * (1 - d / 6) + .3, -Math.PI / 2, '#2a2420') }
    for (const [x, z] of [[-11, 3], [-10, -6], [9, 8]]) put('old-man', 192 + x, 156 + z, Math.atan2(-x, -z), 1.4);
    for (let i = 0; i < 16; i++) put('crow', 148 + r(40, -40), 138 + r(26, -26), r(6.28), 1.3);
  }
  // one mass grave: open on the first night, then one long mound that sinks
  const grave = (x, z) => [142 + x * Math.cos(.15) + z * Math.sin(.15), 178 + z * Math.cos(.15) - x * Math.sin(.15)];
  if (t == 0) {
    put('grave-open', 142, 178, .15);
    for (let i = 0; i < 44; i++) fallen(...grave(r(13, -13), r(4, -4)), i, 1.5, r(.9, .3));
    [[-18, 4], [-8, 9], [6, 9], [19, 2]].forEach(([x, z], i) => put(PEOPLE[i], ...grave(x, z), Math.atan2(-x, -z), 1.5));
  } else {
    put('grave-mound', 142, 178, .15, [1, [0, 1, .8, .55, .3][t], 1]);
    if (t < 3 && (!poor || t < 2)) put('banner-blue', ...grave(-18, 0), .15);
  }
  // beast: the craters of the Stilt walker, full of water
  if (t < 3) STEPS.forEach(([x, z, s], j) => {
    const water = C(t < 2 ? '#3f6a72' : '#4f8792');
    // stretched along the walk, turned a little, and with lumps of its own
    const [stretch, turn, wet, drag] = [[1.5, .9, .8, 0], [.85, 2.1, .45, 1], [1.15, .5, .9, 0], [1.3, 1.6, .65, 1], [.9, .2, .3, 0], [1.6, 1.1, .85, 1]][j];
    const edge = a => s * (1 + .45 * noise(Math.cos(a) * 1.7 + j * 9, Math.sin(a) * 1.7) + .2 * noise(Math.cos(a) * 5, Math.sin(a) * 5 + j * 4));
    const P2 = (a, q) => { const u = Math.cos(a) * edge(a) * stretch * q, v = Math.sin(a) * edge(a) / Math.sqrt(stretch) * q; return [u * Math.cos(turn) - v * Math.sin(turn), u * Math.sin(turn) + v * Math.cos(turn)] };
    c.jobs.push(() => on(x, c.y(x, z), z, 0, () => { for (let i = 0; i < 24; i++) { const [a, b] = [P2(i / 24 * 6.283, wet), P2((i + 1) / 24 * 6.283, wet)]; tri([[0, .4, 0], [b[0], .4, b[1]], [a[0], .4, a[1]]], water); const [c0, d0] = [P2(i / 24 * 6.283, 1), P2((i + 1) / 24 * 6.283, 1)]; quad([[a[0], .3, a[1]], [b[0], .3, b[1]], [d0[0], .25, d0[1]], [c0[0], .25, c0[1]]], C(t == 2 ? '#6f7f45' : '#3d2c1e')) } }));
    // the soil is thrown forward and to one side
    const heavy = turn + r(1, -1), n = 14 + j * 2, grass = t == 2 ? '#a8c47a' : undefined;
    for (let i = 0; i < n; i++) { const a = r(6.283), [u, v] = P2(a, r(1.18, .98)), front = Math.max(0, Math.cos(a + turn - heavy)); put('clod', x + u, z + v, r(6.28), [r(1.4, .6), (.35 + front * 1.9) * [1, .65, .3][t] * r(1.3, .6), r(1.3, .6)], -.2, 0, grass) }
    if (t == 0) for (let i = 0; i < 8 + j * 3; i++) { const [u, v] = P2(heavy - turn + r(.9, -.9), r(2.4, 1.3)); put('clod', x + u, z + v, r(6.28), r(.7, .25), -.1) }
    // the short leg drags: a furrow behind the foot
    if (drag && t < 2) for (let i = 0; i < 11; i++) { const d = s * stretch + i * 1.7, w = 3.4 * (1 - i / 13); for (const e of [-1, 1]) put('clod', x + Math.cos(turn + 3.14) * d - Math.sin(turn) * e * w * .6, z + Math.sin(turn + 3.14) * d + Math.cos(turn) * e * w * .6, r(6.28), [.45, [.6, .35][t], .45], -.1) }
    // broken trees. People pick them up
    if (t == 0 || (t == 1 && poor)) for (let i = 0; i < 4; i++) { const a = j + i * 1.6, d = s * r(1.9, 1.3); put('fallen-tree', x + Math.cos(a) * d, z + Math.sin(a) * d, -a, r(1.4, 1)) }
  });
  // ultimate of water: ice
  put('ice', ...ICE);
  // the old ruin of the fallen kingdom. People take stones: less of each wall stays with time, and faster near a full town
  put('old-ruin', -205, -95, .3, [1, 1 - [0, .01, .07, .25, .45][t] * (poor ? .5 : 1), 1]);
  put('bush-small', -215, -90, 1, .8); put('bush-small', -197, -87, 4, .6);

  c.traces = list; return c;
}
// the painted models of one time, as copies, in the ground of the city
function traceModels(c) {
  const G = new T.Group, by = new Map(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), white = new T.Color('#ffffff');
  for (const p of c.traces) { by.has(p.name) || by.set(p.name, []); by.get(p.name).push(p) }
  for (const [name, l] of by) {
    const model = PART[name], mesh = new T.InstancedMesh(model.geo, new T.MeshLambertMaterial({ map: model.map, vertexColors: true, side: T.DoubleSide }), l.length);
    l.forEach((p, i) => { const s = Array.isArray(p.s) ? p.s : [p.s, p.s, p.s]; m.compose(new T.Vector3(p.x, p.y ?? c.y(p.x, p.z) + p.lift, p.z), q.setFromEuler(e.set(p.rx, p.ry, 0)), new T.Vector3(...s)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, p.color ? new T.Color(p.color) : white) });
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); G.add(mesh);
  }
  return G;
}
// add the siege to the wall of the accepted model while it is built
const wall = City.prototype.wall; let siege = [0, false];
City.prototype.wall = function (p, o) {
  const [t, poor] = siege, hole = (x, z) => Math.hypot(x - HOLE[0], z - HOLE[1]) < 12, shut = !(t == 0 || (t == 1 && poor));
  return wall.call(this, p, { ...o, open: (x, z) => o.open?.(x, z) || (!shut && hole(x, z)), mend: (x, z) => shut && hole(x, z) ? M('block', '#d8ccae') : o.mend?.(x, z) });
};

// ---- the page
const $ = i => document.getElementById(i), view = $('view'), R = new T.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; view.prepend(R.domElement);
const S = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 2, 3000), ctl = new OrbitControls(cam, R.domElement); S.background = new T.Color('#c4dce2'); S.add(new T.HemisphereLight('#dcebf0', '#8b7d62', 1.6));
const sun = new T.DirectionalLight('#ffe6bd', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .3; sun.position.set(-330, 420, 250); Object.assign(sun.shadow.camera, { left: -360, right: 360, top: 330, bottom: -330, near: 10, far: 1300 }); S.add(sun, sun.target);
ctl.maxPolarAngle = 1.4; ctl.enableDamping = true; ctl.minDistance = 40; ctl.maxDistance = 1400;
let t = 0, poor = false, G, sel = -1; const made = new Map();
function pose(x, z, d, pol = .95, az = -.4) { d *= Math.max(1, 1.15 / cam.aspect); ctl.target.set(x, 4, z); cam.position.set(x + Math.sin(az) * Math.sin(pol) * d, 4 + Math.cos(pol) * d, z + Math.cos(az) * Math.sin(pol) * d); ctl.update() }
function build() {
  const key = t + (poor ? 'p' : 'f'); let g = made.get(key);
  if (!g) { siege = [t, poor]; const c = make(t, poor); g = c.make(); g.add(traceModels(c)); if (c.arms) { const [a, q, x, z, h] = c.arms; g.add(banner(a, q, x, c.y(x, z), z, h)) } made.set(key, g) }
  if (G) S.remove(G); S.add(G = g); $('wait').hidden = true; R.render(S, cam);
}
const show = () => { $('wait').hidden = false; for (const [n, i] of [['time', t], ['people', +poor]]) [...$(n).children].forEach((b, k) => b.setAttribute('aria-pressed', k == i)); $('age').textContent = TIMES[t][1]; note(); requestAnimationFrame(() => setTimeout(build)) };
const note = () => { $('note').textContent = sel < 0 ? 'Tap a number to see the trace from near. Drag to turn, pinch or scroll to zoom.' : `${sel + 1}. ${TRACES[sel][0]}: ${TRACES[sel][3][t][+poor]}` };
const go = i => { sel = i; [...$('list').children].forEach((b, k) => b.setAttribute('aria-pressed', k == i + 1)); note(); if (i < 0) pose(0, 0, 620); else pose(...TRACES[i][1], TRACES[i][2]) };
const button = (n, text, f) => { const b = document.createElement('button'); b.textContent = text; b.addEventListener('click', f); $(n).append(b) };
TIMES.forEach(([n], i) => button('time', n, () => { t = i; show() }));
['Full town', 'Poor town'].forEach((n, i) => button('people', n, () => { poor = !!i; show() }));
button('list', 'All', () => go(-1)); TRACES.forEach(([n], i) => button('list', `${i + 1} ${n}`, () => go(i)));
const tags = TRACES.map(([n, [x, z]], i) => { const e = document.createElement('button'); e.className = 'tag'; e.textContent = i + 1; e.setAttribute('aria-label', n); e.addEventListener('click', () => go(i)); view.append(e); return [e, new T.Vector3(x, 16, z)] });
new ResizeObserver(() => { const w = view.clientWidth, h = view.clientHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix() }).observe(view);
cam.aspect = view.clientWidth / view.clientHeight; cam.updateProjectionMatrix(); go(-1); show();
const v = new T.Vector3();
R.setAnimationLoop(() => { if (!G) return; ctl.update(); for (const b of G.children) if (b.userData.face) b.rotation.y = Math.atan2(cam.position.x - b.position.x, cam.position.z - b.position.z); R.render(S, cam); for (const [e, p] of tags) { v.copy(p).project(cam); e.hidden = v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1; e.style.transform = `translate(${(v.x + 1) / 2 * view.clientWidth - 14}px,${(1 - v.y) / 2 * view.clientHeight - 14}px)` } });
window.test = { set: (a, b, i = -1) => { t = a; poor = b; go(i); show() } };
