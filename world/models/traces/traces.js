// What events leave behind, on the model of Narmay: the same scene when it is new and after 1, 10, 50 and 100 years.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { narmay } from '../cities/mere.js';
import { City, noise, curve, inside, lineD, r, banner } from '../cities/engine.js';
import { C, M, on, box, rod, ball, mound, cyl, person, lie, quad, tri, build as parts, holes, scaled, rnd, reseed } from '../buildings/kit.js';
import { lands } from '../buildings/houses.js';
import { more } from '../buildings/models.js';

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

const HOLE = [56, 80], ICE = [-150, 110], black = C('#231f1c'), char = C('#3a322b'), old = M('stone', '#8f8c82'), grey = C('#9a968c'), wood = C('#5b4630'), green = C('#6f8c40'), soil = C('#5a4630');
const lava = curve([[290, -232], [262, -196], [226, -196], [205, -160], [214, -126], [180, -108], [146, -112], [130, -86], [112, -76]]), arm = curve([[205, -160], [172, -164], [158, -140], [136, -140]]), detour = curve([[94, -94], [96, -130], [112, -162], [150, -182], [196, -208]]);
// the Stilt walker: six legs, so two rows of craters, and one shorter stride, because it limps
const STEPS = [[-52, -268, 10], [-18, -248, 7.5], [-48, -218, 8.5], [-8, -204, 10], [-36, -170, 7.5], [2, -152, 9]];
const onLava = (p, w) => lineD(p.x, p.z, lava) < w || lineD(p.x, p.z, arm) < w * .7;
const onStep = (p, e) => STEPS.some(([x, z, s]) => Math.hypot(p.x - x, p.z - z) < s + e);
// a tongue of lava as an outline: it swells, narrows and has lobes
function tongue(p, w) { const a = [], b = []; p.forEach((q, i) => { const u = p[Math.max(0, i - 1)], v = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / L, nz = (v[0] - u[0]) / L, end = i == p.length - 1 ? .5 : 1, k = s => w * end * Math.max(.3, 1 + .7 * noise(q[0] / 17 + s, q[1] / 17) + .35 * noise(q[0] / 6, q[1] / 6 + s)); a.push([q[0] + nx * k(3), q[1] + nz * k(3)]); b.push([q[0] - nx * k(8), q[1] - nz * k(8)]) }); const e = p[p.length - 1], f = p[p.length - 2], L = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1; return [...a, [e[0] + (e[0] - f[0]) / L * w, e[1] + (e[1] - f[1]) / L * w], ...b.reverse()] }
const near = (o, p, d) => Math.hypot(o.x - p[0], o.z - p[1]) < d;

// ---- the shapes of the traces
const bush = (x, z, s = 1.6) => { ball(s, green, x, s * .5, z); ball(s * .7, green, x + s, s * .3, z + s * .4) };
const rubble = (n, w, d, m, s = 1) => { for (let i = 0; i < n; i++) box(r(1.4, .4) * s, r(.9, .3) * s, r(1.2, .4) * s, m[i % m.length], r(w, -w), -.2, r(d, -d), r(3)) };
const tuft = (x, z, m = C('#a3884f')) => { for (let i = 0; i < 5; i++) rod([x + r(.5, -.5), 0, z + r(.5, -.5)], [x + r(1.1, -1.1), r(1.6, .7), z + r(1.1, -1.1)], .07, m) };
// a broken wall along x: narrow pieces of different heights, with window holes
function ragged(L, hi, m, corner) {
  const n = Math.max(4, Math.round(L / .8)), step = L / n; let y = hi * r(1, .5);
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + (i + .5) * step; y = Math.max(.5, Math.min(hi * 1.2, y + r(hi * .3, -hi * .3)));
    const top = corner && (i == 0 || i == n - 1) ? hi * r(1.35, 1) : y, win = i % 4 == 1 || i % 4 == 2;
    if (win && top > 1.6) { box(step + .03, 2.4, .55, m, x, -1, 0); if (top > 3.2) box(step + .03, top - 3, .55, m, x, 3, 0) }
    else box(step + .03, top + 1, .55, m, x, -1, 0);
  }
}
const ruin = (h, hi, [m, m2], corner = 1) => { for (const s of [-1, 1]) { on(0, 0, s * (h.d / 2 - .4), 0, () => ragged(h.w * .94, hi * r(1.15, .65), s > 0 ? m : m2, corner)); on(s * (h.w / 2 - .4), 0, 0, Math.PI / 2, () => ragged(h.d * .9, hi * r(1.1, .45), s > 0 ? m2 : m, 0)) } };
function house(h, state) {
  const w = h.w / 2, d = h.d / 2;
  if (state == 'burned') {
    const m = [black, char, C('#4a4440')];
    ruin(h, 4.4, [black, char]);
    // the chimney stays, and the rafters lie where they fell
    box(1, r(8, 6), 1, C('#5a3b30'), w * .35, 0, -d * .3); box(1.25, .35, 1.25, black, w * .35, 6, -d * .3);
    for (let i = 0; i < 5; i++) { const x = r(w, -w), z = r(d, -d); rod([x, r(3.8, 1.4), z], [x + r(4, -4), .2, z + r(4, -4)], .2, i % 2 ? black : char) }
    rubble(22, w, d, m); rubble(8, w * 1.5, d * 1.5, m, .7);
  }
  if (state == 'roofless') { ruin(h, 4, [C('#8a7358'), C('#79664f')]); for (let i = 0; i < 3; i++) rod([r(w, -w), r(3, 1), r(d, -d)], [r(w, -w), .2, r(d, -d)], .2, wood); rubble(14, w, d, [soil, C('#8a7358')]) }
  if (state == 'bushes') { ruin(h, 2.6, [C('#8a7b66'), C('#7d6f5c')]); rubble(8, w, d, [grey]); bush(r(1.5, -1.5), r(1.5, -1.5), 1.8) }
  if (state == 'low') { ruin(h, 1.2, [grey, old], 0); bush(r(2, -2), r(2, -2), 1.3) }
  if (state == 'mound') mound(h.w * .6, 1, h.d * .6, C('#808c4c'), 0, 0)
}
// the doors and windows of one house model, moved in the same way as the model
const openings = new Map();
function holesOf(h) {
  const key = [h.i, h.t, h.q] + ''; if (openings.has(key)) return openings.get(key);
  const o = h.l.v[h.i]; holes.list = []; reseed(11 + h.i + h.q * 31);
  let s = [1, 1, 1], dx = 0, dz = 0;
  if (!h.q) parts(() => o.f(h.t)); else { const x = more[h.l.k][h.i][h.q - 1]; parts(() => { x.n || o.f(h.t); x.e() }); s = [x.s[0] * (x.m ? -1 : 1), x.s[1], x.s[2]]; dx = (x.l - x.r) / 2 * x.s[0] * (x.m ? -1 : 1); dz = (x.b - x.f) / 2 * x.s[2] }
  const list = holes.list.map(({ m, w, h }) => { const p = new T.Vector3().setFromMatrixPosition(m), n = new T.Vector3(0, 0, 1).transformDirection(m); n.set(n.x / s[0], 0, n.z / s[2]).normalize(); return { x: p.x * s[0] + dx, y: p.y * s[1], z: p.z * s[2] + dz, ry: Math.atan2(n.x, n.z), w: w * Math.abs(Math.abs(n.z) > .5 ? s[0] : s[2]), h: h * s[1] } });
  holes.list = null; openings.set(key, list); return list;
}
// a house that is closed: boards nailed over each door and window, dry grass at the walls
function boards(h, list) {
  const m = [C('#a98d66'), C('#8f7655'), C('#bda27a')];
  for (const o of list) on(o.x, o.y, o.z, o.ry, () => {
    const n = Math.max(3, Math.round(o.h / .42));
    for (let i = 0; i < n; i++) { const y = -o.h / 2 + (i + .5) * o.h / n, a = r(.16, -.16), L = o.w / 2 + r(.45, .15); rod([-L, y - a, .22], [L, y + a, .22], .2, m[i % 3]) }
    rod([-o.w / 2 - .2, -o.h / 2, .46], [o.w / 2 + .2, o.h / 2, .46], .18, m[1]);
  });
  for (let i = 0; i < 16; i++) { const a = r(6.28), x = Math.cos(a) * h.w * .62, z = Math.sin(a) * h.d * .62; tuft(x, z) }
}
// state of a burned or a hungry house, for each time. '' = built again and lived in
function stateOf(kind, t, poor, k) {
  if (kind == 'fire') return [() => 'burned', () => poor || k % 3 == 0 ? 'burned' : '', () => poor && k % 3 == 0 ? 'bushes' : '', () => poor && k % 6 == 0 ? 'low' : '', () => poor && k % 6 == 0 ? 'mound' : ''][t]();
  return [() => 'boarded', () => poor ? 'roofless' : k % 4 == 0 ? 'roofless' : '', () => poor ? 'bushes' : '', () => poor ? 'low' : '', () => poor ? 'mound' : ''][t]();
}

const span = (x0, x1, D, m) => { for (let x = x0; x < x1 - .1; x += 4) { const w = Math.min(4, x1 - x); box(w + .1, 1.2, 6, m, x + w / 2, D(x + w / 2) - 1.2); for (const s of [-1, 1]) box(w + .1, 1, .6, m, x + w / 2, D(x + w / 2), s * 2.8) } };
function bridge(c, t, poor) {
  // where the accepted model has its bridge
  const p = c.rivers[0].p; let k = 1, best = 1e9; p.forEach((q, i) => { const d = Math.hypot(q[0] - 20, q[1] + 34); if (i && i < p.length - 1 && d < best) best = d, k = i });
  const [x, z] = p[k], a = p[k - 1], b = p[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[0] - a[0]) / L, -(b[1] - a[1]) / L);
  on(x, 0, z, ry, () => {
    const D = u => 4 + 1.6 * Math.max(0, 1 - (u / 34) ** 2), broken = t == 0 || poor, feet = [-21, -7, 7, 21];
    const m = t == 0 || poor ? M('stone', '#8d8a80') : M('block', '#cfc6b0');
    for (const u of feet) box(2.4, broken && Math.abs(u) < 10 ? (t > 2 ? 5 : 7) : D(u) + 5, 6.6, M('stone', '#8d8a80'), u, -5);
    if (!broken) span(-37, 37, D, m);
    else if (t < 3) { span(-37, -19, D, m); span(19, 37, D, m); for (let q = 0; q < 12; q++) box(r(3, 1), r(2.4, 1), r(3, 1), m, r(12, -12), -.8, r(6, -6), r(3)) }
    else { span(-37, -29, D, m); span(29, 37, D, m) }
    if (broken && t < 3) {
      // the ferry raft on a rope from bank to bank
      for (const s of [-1, 1]) { rod([s * 25, -1, 14], [s * 25, 6, 14], .5, wood); person(s * 27, 13, '#6d5a3c', 3) }
      rod([-25, 5, 14], [-4, 1.3, 14], .12, C('#c9b48a')); rod([-4, 1.3, 14], [25, 5, 14], .12, C('#c9b48a'));
      scaled(-4, .2, 14, Math.PI / 2, .5, () => {
        for (let q = -4; q <= 4; q++) { const e = r(.6); rod([q * .95, .45, -8 + e], [q * .95, .45, 8 - e], .5, q % 2 ? wood : C('#7d5f3f')) }
        for (const u of [-5.5, 0, 5.5]) box(9, .45, .7, C('#4a3a28'), 0, .85, u);
        for (const s of [-1, 1]) { for (const u of [-6, 0, 6]) rod([s * 4.2, 1, u], [s * 4.2, 2.8, u], .13, wood); rod([s * 4.2, 2.8, -6], [s * 4.2, 2.8, 6], .12, wood) }
        for (let q = 0; q < 6; q++) ball(.95, M('plaster', '#c9b48a'), (q % 3 - 1) * 1.7, 2, -4.5 + Math.floor(q / 3) * 2.2);
        person(-2, 2.5, '#6d7f56', 1.3); person(1.8, 3.8, '#8f3a4a', 1.3); person(3, -6.5, '#58708a', 1.3); rod([3.8, 6, -6.5], [6, -1, -9], .16, wood);
      });
    }
  });
}

function make(t, poor) {
  const c = narmay(); c.town = 'Narmay'; reseed(900 + t * 2 + poor);
  // the people of the city do not change in this test: only the marked houses get another state
  let k = 0; const marked = [];
  c.put = c.put.filter(h => { const kind = near(h, [-62, 55], 30) ? 'fire' : near(h, [-62, -88], 30) ? 'hunger' : null; if (!kind) return true; const s = stateOf(kind, t, poor, k++); if (s) marked.push([h, s]); if (s == 'boarded') h.wash = '#8f938f', h.code = true; /* the boards fit the openings of the code house */ return !s || s == 'boarded' });
  // read the doors and windows now: a model cannot be built while the city is built
  for (const h of c.put) if (h.wash) h.holes = holesOf(h);
  // the bridge is the first job of the model: draw it again
  c.jobs[0] = () => bridge(c, t, poor);
  c.art = c.art.filter(a => a.name != 'bridge-low-and-long');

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

  c.jobs.push(() => {
    const y = (x, z) => c.y(x, z), at = (x, z, ry, f) => on(x, y(x, z), z, ry, f);
    for (const [h, s] of marked) at(h.x, h.z, h.ry, () => house(h, s));
    for (const h of c.put) if (h.wash) {
      // the same ground height as the model takes
      const cs = Math.cos(h.ry), sn = Math.sin(h.ry), base = Math.max(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => y(h.x + a * h.w / 2 * cs + b * h.d / 2 * sn, h.z - a * h.w / 2 * sn + b * h.d / 2 * cs))) - .25;
      reseed(Math.abs(Math.round(h.x * 7 + h.z)) + 1); scaled(h.x, base, h.z, h.ry, c.hs ?? 1, () => boards(h, h.holes));
    }
    // lava: rough black rock on the tongue
    if (t < 3) for (const [path, w, n] of [[lava, 13, 6], [arm, 6, 3]]) for (let i = 0; i < path.length; i++) for (let q = 0; q < n; q++) { const x = path[i][0] + r(w, -w), z = path[i][1] + r(w, -w); if (Math.abs(x) < c.size - 3 && Math.abs(z) < c.size - 3) at(x, z, r(3), () => box(r(4.5, 1.2), r(2.2, .5), r(3.5, 1.2), black, 0, -.4)) }
    // siege camp: a ditch side with stakes to the wall, tents, ladders and the ram
    if (t == 0) {
      const cloth = [M('plaster', '#cbbd9a'), M('plaster', '#a98d6a'), M('plaster', '#8f7f66')];
      for (let i = 0; i < 13; i++) { const x = 66 + (i % 5) * 11 + r(2, -2), z = 128 + Math.floor(i / 5) * 11 + r(2, -2); at(x, z, r(.3, -.3), () => { if (i % 4 == 3) { rod([-3, .3, 0], [3, .6, 1], .18, wood); box(5, .25, 3.4, cloth[2], 0, 0, 0, r(1)) } else { for (const s of [-1, 1]) quad([[-3, 0, s * 2.6], [3, 0, s * 2.6], [3, 3.6, 0], [-3, 3.6, 0]], cloth[i % 3]); rod([-3.2, 3.6, 0], [3.2, 3.6, 0], .15, wood) } }) }
      for (let i = 0; i < 26; i++) { const a = .15 + i / 25 * 2.1, x = 58 + Math.cos(a) * 16 + i * 1.5, z = 104 + Math.sin(a) * 6 - i * .55; at(x, z, 0, () => { rod([0, 0, 1.4], [.2, 3, -1.6], .3, wood); rod([1.2, 0, -.6], [-.4, 2, .8], .18, wood) }) }
      const ladderAt = (x, z, ry, tilt) => at(x, z, ry, () => { for (const s of [-1.1, 1.1]) rod([s, .2, 7], [s, tilt, 0], .22, C('#a98d66')); for (let q = 1; q < 10; q++) { const u = q / 10; rod([-1.1, .2 + (tilt - .2) * u, 7 - 7 * u], [1.1, .2 + (tilt - .2) * u, 7 - 7 * u], .14, C('#a98d66')) } });
      ladderAt(44, 87, -.46, 8); ladderAt(70, 74, -.46, 7.5); ladderAt(74, 100, 1.2, .5);
      at(HOLE[0] + 5, HOLE[1] + 12, -.46, () => { for (const s of [-2.4, 2.4]) { for (const u of [-4, 4]) { rod([s, 0, u], [0, 6, u], .28, wood); on(s, 1, u, 0, () => box(.5, 2, 2, black, 0, -1)) } } rod([0, 6, -4.5], [0, 6, 4.5], .3, wood); for (const s of [-1, 1]) quad([[s * 3.2, 3, -5], [s * 3.2, 3, 5], [0, 6.6, 5], [0, 6.6, -5]], M('thatch', '#8a7442')); rod([0, 2.6, -8], [0, 2.6, 6], .8, C('#6b4e30')); ball(1, C('#3d3d42'), 0, 2.6, -8) });
      for (let i = 0; i < 12; i++) at(86 + r(30, -30), 136 + r(16, -16), r(3), () => i % 2 ? cyl(1.1, 1.4, .25, black) : box(r(2.4, 1), .9, 1.2, wood));
      for (let i = 0; i < 22; i++) at(HOLE[0] + r(11, -6), HOLE[1] + r(11, -6), r(3), () => box(r(2.6, 1), r(1.6, .6), r(2.4, 1), M('stone', '#8d8a80')));
    }
    // battle: fallen people, weapons, shields, banners, carts, the fire of the dead and the graves
    if (t == 0) {
      const cloth = [C('#b23a4e'), C('#4f7fb0')], iron = C('#b9bec6');
      // twice the size of a person, so that you see them from far
      const big = (x, z, ry, f) => scaled(x, y(x, z), z, ry, 1.6, f);
      for (let i = 0; i < 36; i++) big(146 + r(38, -38), 136 + r(24, -24), r(6.28), () => { lie(0, .5, 0, () => person(0, 0, i % 2 ? '#b23a4e' : '#4f7fb0')); box(2.4, .05, 1.6, C('#4a2a20'), r(1, -1), 0, r(1, -1)) });
      for (let i = 0; i < 50; i++) big(148 + r(44, -44), 138 + r(28, -28), 0, () => { const a = r(6.28), q = r(1.6, .2); rod([0, -.2, 0], [Math.cos(a) * q, r(3.6, 1.4), Math.sin(a) * q], .1, wood); if (i % 3 == 0) ball(.22, iron, Math.cos(a) * q, 3, Math.sin(a) * q) });
      for (let i = 0; i < 26; i++) big(148 + r(42, -42), 138 + r(28, -28), r(6.28), () => { cyl(1, 1, .18, cloth[i % 2], 0, .05, 0, 10); cyl(.35, .35, .28, iron, 0, .05, 0, 8) });
      for (let i = 0; i < 7; i++) big(148 + r(34, -34), 134 + r(20, -20), r(6.28), () => { const hi = r(7, 4), lean = r(3, -3); rod([0, -.3, 0], [lean, hi, 0], .22, wood); quad([[lean, hi, 0], [lean + 3.2, hi - .6, .3], [lean + 2.6, hi - 2.4, .5], [lean * .7, hi - 2, 0]], cloth[i % 2]) });
      for (let i = 0; i < 8; i++) big(150 + r(36, -36), 140 + r(22, -22), r(3), () => { box(5, .5, 2.6, wood, 0, 1, 0); for (const s of [-1.3, 1.3]) box(5, .9, .2, C('#4a3a28'), 0, 1.4, s); rod([-2.5, 1.2, 0], [-6, .2, .6], .2, wood); on(2, 1.4, 1.5, 0, () => rod([0, -1.4, 0], [0, 1.4, 0], .16, wood)); for (const q of [[3.6, -2.6], [-1, 3]]) { cyl(1.5, 1.5, .25, wood, q[0], .1, q[1], 10); cyl(.4, .4, .45, black, q[0], .1, q[1], 8) } for (let k = 0; k < 4; k++) ball(.7, M('plaster', '#c9b48a'), r(3, -3), .5, r(4, -4)) });
      // the burnt dead: a wide bed of ash with a heap of black bodies and charred wood
      at(192, 156, 0, () => {
        for (let i = 0; i < 9; i++) cyl(r(6, 3), r(7, 4), .3 + i * .02, i % 3 ? black : C('#6f6a64'), r(6, -6), 0, r(5, -5), 11);
        for (let i = 0; i < 26; i++) rod([r(8, -8), r(1.6, .3), r(6, -6)], [r(5, -5), r(2.6, .4), r(4, -4)], r(.4, .22), i % 2 ? black : char);
        for (let i = 0; i < 24; i++) { const a = r(6.28), d = r(5.5); scaled(Math.cos(a) * d, 2.2 * (1 - d / 6), Math.sin(a) * d, r(6.28), 1.5, () => lie(0, .4, 0, () => person(0, 0, ['#1d1a18', '#2c2622', '#3a322b'][i % 3], 0, '#1d1a18'))) }
        for (let i = 0; i < 6; i++) ball(1 + i * .5, M('plaster', '#a9a49c'), i * 1.4 - 2, 5 + i * 2.6, 0);
        for (const [x, z] of [[-11, 3], [-10, -6], [9, 8]]) person(x, z, '#5c5348');
      });
      for (let i = 0; i < 16; i++) at(148 + r(40, -40), 138 + r(26, -26), r(6.28), () => { ball(.4, black, 0, .35, 0); box(1.3, .08, .35, black, 0, .45, 0) });
    }
    // one mass grave: open on the first night, then one long mound that sinks
    at(142, 178, .15, () => {
      if (t == 0) {
        box(30, .2, 11, C('#2b1e14'), 0, .05);
        for (let i = 0; i < 44; i++) scaled(r(13, -13), r(.9, .2), r(4, -4), r(6.28), 1.5, () => lie(0, .4, 0, () => person(0, 0, ['#8a3a48', '#4a6a8a', '#7a6a55', '#b7a98c'][i % 4])));
        for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28, x = Math.max(-16, Math.min(16, Math.cos(a) * 21)), z = Math.max(-6.4, Math.min(6.4, Math.sin(a) * 9)); if (z < -4 || Math.abs(x) > 14) mound(r(2.6, 1.4), r(2, .8), r(2.2, 1.2), soil, x + r(1, -1), z + r(.6, -.6)) }
        for (const [x, z] of [[-18, 4], [-8, 9], [6, 9], [19, 2]]) { person(x, z, '#5c5348'); rod([x + .6, 0, z], [x + 1.4, 3, z - .8], .14, wood) }
      } else { mound(17, [0, 2.6, 2, 1.4, .8][t], 6.5, C(t > 1 ? '#86954d' : '#8a8a52'), 0, 0); if (t < 3 && (!poor || t < 2)) rod([-18, 0, 0], [-18, 4, 0], .35, wood) }
    });
    // beast: the craters of the Stilt walker, full of water
    if (t < 3) STEPS.forEach(([x, z, s], j) => {
      const water = C(t < 2 ? '#3f6a72' : '#4f8792');
      // stretched along the walk, turned a little, and with lumps of its own
      const [stretch, turn, wet, drag] = [[1.5, .9, .8, 0], [.85, 2.1, .45, 1], [1.15, .5, .9, 0], [1.3, 1.6, .65, 1], [.9, .2, .3, 0], [1.6, 1.1, .85, 1]][j];
      const edge = a => s * (1 + .45 * noise(Math.cos(a) * 1.7 + j * 9, Math.sin(a) * 1.7) + .2 * noise(Math.cos(a) * 5, Math.sin(a) * 5 + j * 4));
      const P2 = (a, k) => { const u = Math.cos(a) * edge(a) * stretch * k, v = Math.sin(a) * edge(a) / Math.sqrt(stretch) * k; return [u * Math.cos(turn) - v * Math.sin(turn), u * Math.sin(turn) + v * Math.cos(turn)] };
      at(x, z, 0, () => {
        for (let i = 0; i < 24; i++) { const [a, b] = [P2(i / 24 * 6.283, wet), P2((i + 1) / 24 * 6.283, wet)]; tri([[0, .4, 0], [b[0], .4, b[1]], [a[0], .4, a[1]]], water); const [c0, d0] = [P2(i / 24 * 6.283, 1), P2((i + 1) / 24 * 6.283, 1)]; quad([[a[0], .3, a[1]], [b[0], .3, b[1]], [d0[0], .25, d0[1]], [c0[0], .25, c0[1]]], C(t == 2 ? '#6f7f45' : '#3d2c1e')) }
        // the soil is thrown forward and to one side
        const heavy = turn + r(1, -1), n = 30 + j * 5;
        for (let i = 0; i < n; i++) { const a = r(6.283), [u, v] = P2(a, r(1.18, .98)), front = Math.max(0, Math.cos(a + turn - heavy)), hi = (.5 + front * 3.2) * [1, .65, .3][t] * r(1.3, .5); box(r(3.4, .8), hi, r(2.8, .8), t == 2 ? C('#7f8f4c') : i % 3 ? C('#6b5136') : C('#54402c'), u, -.3, v, r(3)) }
        if (t == 0) for (let i = 0; i < 8 + j * 3; i++) { const [u, v] = P2(heavy - turn + r(.9, -.9), r(2.4, 1.3)); box(r(2.6, .6), r(1.5, .3), r(2, .6), soil, u, -.2, v, r(3)) }
        // the short leg drags: a furrow behind the foot
        if (drag && t < 2) for (let i = 0; i < 11; i++) { const d = s * stretch + i * 1.7, w = 3.4 * (1 - i / 13); box(2.1, .12, w, C('#3d2c1e'), Math.cos(turn + 3.14) * d, .1, Math.sin(turn + 3.14) * d, -turn); for (const e of [-1, 1]) if (i % 2 == (e + 1) / 2) box(1.2, r(1.1, .5) * [1, .6][t], 1, soil, Math.cos(turn + 3.14) * d - Math.sin(turn) * e * w * .7, -.2, Math.sin(turn + 3.14) * d + Math.cos(turn) * e * w * .7, r(3)) }
      });
      // broken trees and beams. People pick them up
      if (t == 0 || (t == 1 && poor)) for (let i = 0; i < 6; i++) { const a = j + i * 1.1, d = s * r(1.9, 1.3); at(x + Math.cos(a) * d, z + Math.sin(a) * d, 0, () => { rod([0, .5, 0], [Math.cos(a) * r(7, 4), .7, Math.sin(a) * r(7, 4)], .5, wood); rod([0, 0, 0], [r(.5, -.5), r(2, 1), 0], .6, wood) }) }
    });
    // ultimate of water: ice, a circle about 45 m wide
    for (let i = 0; i < 38; i++) { const a = i * 2.4, d = Math.sqrt(i / 38) * 9; at(ICE[0] + Math.cos(a) * d, ICE[1] + Math.sin(a) * d, r(3), () => cyl(.05, r(1.8, .9), r(3, 2) + (9 - d) * .8, M('plaster', '#d5f1f7'), 0, -.4, 0, 5)) }
    // the old ruin of the fallen kingdom
    at(-205, -95, .3, () => {
      // people take stones: less of each wall stays with time, and faster near a full town
      const left = 1 - [0, .01, .07, .25, .45][t] * (poor ? .5 : 1);
      for (const [x, z, w, d, h] of [[0, -11, 24, 2.4, 3.4], [-12, 0, 2.4, 20, 2.2], [12, -5, 2.4, 10, 4.6], [-5, 10, 9, 2.4, 1.2], [4, -1, 2.4, 9, 1.4]]) { const along = w > d, L = along ? w : d, n = Math.round(L / 2.4); for (let i = 0; i < n; i++) { const u = -L / 2 + (i + .5) * L / n, hi = h * left * (.75 + .5 * Math.abs(noise(i * 1.3 + x, z))); box(along ? L / n : w, hi + 1, along ? d : L / n, old, x + (along ? u : 0), -1, z + (along ? 0 : u)) } }
      for (const x of [-6, 0, 6]) cyl(1, 1.2, (3 + x / 6) * left, old, x, -.4, 3, 8);
      reseed(77); for (let i = 0; i < 24 * left * left; i++) box(r(2.4, 1), r(1, .5), r(2, 1), old, r(17, -17), 0, r(15, -15), r(3));
      bush(-9, 5); bush(8, 8, 1.3) });
  });

  return c;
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
  if (!g) { siege = [t, poor]; const c = make(t, poor); g = c.make(); if (c.arms) { const [a, q, x, z, h] = c.arms; g.add(banner(a, q, x, c.y(x, z), z, h)) } made.set(key, g) }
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
