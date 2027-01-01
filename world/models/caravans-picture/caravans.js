// Carts with their loads, the raft and two boats, in the art style of Nico's picture. One unit is one meter.
// The people are stand-ins until the Ondavan of issue 181 have their models.
import * as T from 'three';
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const COL = { wall: 0xa8876a, roof: 0xb59a5c, canvas: 0xd9ccae, steel: 0xb4b7bb, rust: 0x9a4a2c, ochre: 0xb98a3a, moss: 0x5d6b4a, plum: 0x6b4a5a, ground: 0x8d8475, dark: 0x1c1a18, flame: 0xffa038, wood: 0x8a6540, dwood: 0x5a3f2c, sack: 0xd3bd8c, basket: 0xb08a4a, ore: 0x6d6660, reed: 0xcb9f55, dreed: 0xa57c3c, salt: 0xf2efe6, linen: 0xe6dabb, clay: 0xb3663f, fish: 0xaaa596, coal: 0x24211f, rope: 0x9a855f, cloth: 0x454b55, skin: 0xc69374, leather: 0x66462e, red: 0xb52e22, iron: 0x55534f, green: 0x6fd3a0, amber: 0xe8b04a, blue: 0x6fb2e0 };
const MAT = {}; const mat = (k, glow) => MAT[k + !!glow] ??= Object.assign(new T.MeshStandardMaterial({ color: COL[k], flatShading: true, roughness: .92, emissive: glow ? COL[k] : 0, emissiveIntensity: .7 }), { name: k });
function add(g, geo, k, x = 0, y = 0, z = 0, glow) { const m = new T.Mesh(geo, mat(k, glow)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
const box = (g, k, w, h, d, x, y, z) => add(g, new T.BoxGeometry(w, h, d), k, x, y, z);
// a round bar from point a to point b
function bar(g, k, a, b, r0, r1 = r0, n = 6) { const p = new T.Vector3(...a), d = new T.Vector3(...b).sub(p), m = add(g, new T.CylinderGeometry(r1, r0, d.length(), n), k); m.position.copy(p).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; }
// a lump with facets: each corner moves a little
function lump(g, k, x, y, z, sx, sy, sz, glow) { const geo = new T.IcosahedronGeometry(1, 1), p = geo.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(), q = seen[key] ??= .86 + R() * .28; p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * q); } geo.computeVertexNormals(); const m = add(g, geo, k, x, y, z, glow); m.scale.set(sx, sy, sz); return m; }
const group = (name, ...at) => Object.assign(new T.Group(), { name }).translateX(at[0] ?? 0).translateZ(at[1] ?? 0);

// a person with the feet at (x, y, z), who faces +x and leans by `lean`
export function person(g, x, y, z, lean = 0, sit = false, coat = 'cloth') {
  const hip = [x, y + (sit ? .45 : .85), z], top = [x + lean, y + (sit ? 1.05 : 1.45), z];
  for (const s of [-.13, .13]) if (sit) { bar(g, 'leather', [x, y + .42, z + s], [x + .4, y + .42, z + s], .09); bar(g, 'leather', [x + .4, y + .42, z + s], [x + .45, y, z + s], .08); } else bar(g, 'leather', [x + s * 1.6, y, z + s], hip, .08, .11);
  bar(g, coat, hip, top, .17, .24, 7); lump(g, 'skin', top[0] + lean * .15, top[1] + .2, z, .13, .15, .13); lump(g, 'reed', top[0] + lean * .15, top[1] + .33, z, .2, .08, .2);
  for (const s of [-.28, .28]) bar(g, coat, [top[0], top[1] - .08, z + s * .9], [x + lean * .4 + .22, y + (sit ? .75 : .85), z + s], .07, .05);
  return top;
}
const pile = (g, k, spots, sx, sy, sz) => spots.map(([x, y, z]) => { lump(g, k, x, y, z, sx, sy, sz).rotation.y = R() - .5; });
const SIX = [[-.55, 0, -.25], [-.55, 0, .25], [.05, 0, -.25], [.05, 0, .25], [.6, 0, 0], [-.25, .3, 0], [.35, .3, 0]];
const up = (spots, h) => spots.map(([x, y, z]) => [x, y + h, z]);
const jar = (g, x, y, z, r, h) => { bar(g, 'clay', [x, y, z], [x, y + h * .7, z], r * .7, r, 8); bar(g, 'clay', [x, y + h * .7, z], [x, y + h, z], r, r * .45, 8); bar(g, 'leather', [x, y + h, z], [x, y + h + .06, z], r * .45, r * .4, 8); };

export { bar, box, lump, add, group, mat, jar, pile, R };
// each load lies on a bed whose top is at y = 0. `v` is the variation: common goods have four, rare ones three.
const mats = (g, k, w, h, d, y) => { box(g, k, w, .07, d, 0, y, 0).rotation.z = (R() - .5) * .06; for (const x of [-w * .3, w * .3]) bar(g, 'rope', [x, y + .06, -d / 2], [x, y + .06, d / 2], .022); };
const baskets = (g, xs, zs, h, k) => { for (const x of xs) for (const z of zs) { bar(g, 'basket', [x, 0, z], [x, h, z], .18, .25, 8); for (let i = 0; i < 4; i++) lump(g, k, x + (R() - .5) * .2, h + .02 + R() * .08, z + (R() - .5) * .2, .12, .1, .12); } };
const sacks = (g, k, xs, zs, h) => { for (const x of xs) for (const z of zs) { bar(g, k, [x, 0, z], [x + (R() - .5) * .08, h, z], .24, .2, 7); lump(g, k, x, h + .04, z, .19, .12, .19); } };
export const LOADS = {
  grain: [
    (g) => pile(g, 'sack', up(SIX, .18), .36, .22, .27),
    (g) => sacks(g, 'sack', [-.6, -.1, .4], [-.23, .23], .55),
    (g) => { pile(g, 'sack', up(SIX.slice(0, 5), .18), .36, .22, .27); mats(g, 'dreed', 1.8, .07, 1, .46); },
    (g) => baskets(g, [-.6, 0, .6], [-.24, .24], .4, 'reed'),
  ],
  ore: [
    (g) => baskets(g, [-.6, 0, .6], [-.24, .24], .36, 'ore'),
    (g) => { for (const z of [-.48, .48]) box(g, 'dwood', 1.8, .34, .06, 0, .17, z); for (const x of [-.9, .9]) box(g, 'dwood', .06, .34, 1, x, .17, 0); for (let i = 0; i < 30; i++) lump(g, 'ore', (R() - .5) * 1.5, .2 + R() * .2, (R() - .5) * .7, .17, .14, .17); },
    (g) => baskets(g, [-.5, .25], [-.24, .24], .55, 'ore'),
    (g) => { for (const [x, y, z] of [[-.55, .2, -.15], [.1, .18, .2], [.6, .2, -.1], [-.15, .45, 0]]) lump(g, 'ore', x, y, z, .38, .24, .3); for (const x of [-.45, .45]) bar(g, 'rope', [x, 0, -.52], [x, .62, 0], .025); },
  ],
  wood: [
    (g) => { for (const [y, zs] of [[.13, [-.3, 0, .3]], [.37, [-.16, .16]], [.6, [0]]]) for (const z of zs) bar(g, 'wood', [-1.35, y, z], [1.1, y, z], .14, .13, 7); },
    (g) => { for (const [y, z] of [[.22, -.22], [.22, .24], [.55, 0]]) bar(g, 'dwood', [-1.5, y, z], [1.2, y, z], .23, .19, 8); },
    (g) => { for (let i = 0; i < 6; i++) for (const z of [-.28, .04, .33]) box(g, i % 2 ? 'wood' : 'reed', 2.3, .07, .28, -.1 + (R() - .5) * .12, .06 + i * .085, z); },
    (g) => { for (let y = 0; y < 4; y++) for (let i = 0; i < 7 - y % 2; i++) bar(g, i % 3 ? 'wood' : 'dwood', [-.75 + i * .25 + (y % 2) * .12, .1 + y * .19, -.48], [-.75 + i * .25 + (y % 2) * .12, .1 + y * .19, .48], .1, .1, 6); },
  ],
  stones: [0, 1, 2].map((v) => (g) => {
    const chest = (x, w) => { box(g, 'dwood', w, .4, .6, x, .2, 0); for (const [dx, k, h] of [[-.28, 'green', .34], [0, 'amber', .42], [.28, 'blue', .3]]) add(g, new T.ConeGeometry(.13 * w, h, 5), k, x + dx * w, .4 + h / 2, 0, true); };
    if (v == 0) chest(0, 1); else if (v == 1) { chest(-.45, .65); chest(.45, .65); } else { chest(0, 1.1); mats(g, 'leather', 1.4, .07, .8, .52); }
    const l = new T.PointLight(0x9fe8c8, 2.2, 3.5); l.position.y = .9; g.add(l); }),
  salt: [
    (g) => { for (const [x, y] of [[-.55, 0], [0, 0], [.55, 0], [-.28, .25], [.28, .25]]) for (const z of [-.22, .22]) box(g, 'salt', .46, .22, .38, x, y + .12, z).rotation.y = (R() - .5) * .15; },
    (g) => sacks(g, 'linen', [-.6, -.1, .4], [-.23, .23], .42),
    (g) => { for (let y = 0; y < 3; y++) for (const x of [-.55, 0, .55]) box(g, 'salt', .5, .18, .7 - y * .12, x, .1 + y * .19, 0).rotation.y = (R() - .5) * .1; },
    (g) => { for (const x of [-.5, 0, .5]) for (const z of [-.22, .22]) box(g, 'salt', .44, .22, .38, x, .12, z); mats(g, 'dreed', 1.7, .07, .95, .28); },
  ],
  linen: [
    (g) => { for (const [y, z] of [[.14, -.22], [.14, .14], [.4, -.04]]) bar(g, 'linen', [-.85, y, z], [.25, y, z], .17, .17, 8); for (const z of [-.24, .24]) jar(g, .65, 0, z, .22, .58); },
    (g) => { for (const x of [-.65, -.2, .25, .7]) for (const z of [-.25, .25]) jar(g, x, 0, z, .2, .52); },
    (g) => { for (const y of [.15, .43]) for (const x of [-.65, -.2, .25, .7]) bar(g, 'linen', [x, y, -.46], [x, y, .46], .17, .17, 8); },
    (g) => { pile(g, 'linen', up(SIX.slice(0, 4), .2), .4, .23, .28); for (const z of [-.24, .24]) jar(g, .68, 0, z, .22, .58); },
  ],
  fish: [
    (g) => { for (let i = 0; i < 6; i++) for (const z of [-.25, .25]) lump(g, 'fish', (R() - .5) * .1, .07 + i * .1, z, .68, .055, .2); for (const x of [-.4, .4]) for (const z of [-.5, .5]) bar(g, 'rope', [x, 0, z], [x, .66, 0], .02); },
    (g) => baskets(g, [-.6, 0, .6], [-.24, .24], .42, 'fish'),
    (g) => { for (const x of [-.8, .8]) for (const z of [-.45, .45]) bar(g, 'wood', [x, 0, z], [x, .95, z], .035); for (const z of [-.45, -.15, .15, .45]) { bar(g, 'wood', [-.85, .9, z], [.85, .9, z], .025); for (let x = -.65; x < .7; x += .26) lump(g, 'fish', x, .62, z, .07, .26, .03); } },
    (g) => { for (let i = 0; i < 4; i++) for (const x of [-.45, .45]) lump(g, 'fish', x, .07 + i * .1, (R() - .5) * .1, .38, .055, .45); mats(g, 'dreed', 1.8, .07, 1, .46); },
  ],
  charcoal: [
    (g) => sacks(g, 'coal', [-.55, 0, .55], [-.23, .23], .62),
    (g) => baskets(g, [-.6, 0, .6], [-.24, .24], .5, 'coal'),
    (g) => { for (const [y, z] of [[.24, -.23], [.24, .23], [.62, 0]]) { bar(g, 'coal', [-.75, y, z], [.7, y, z], .24, .22, 7); lump(g, 'coal', .76, y, z, .11, .18, .18); } },
  ],
  spices: [
    (g) => { box(g, 'reed', 1.5, .18, .8, 0, .09, 0); for (const x of [-.48, -.16, .16, .48]) for (const z of [-.2, .2]) jar(g, x, .14, z, .13, .3); },
    (g) => { for (const [x, y, z] of [[-.4, 0, -.15], [.15, 0, .15], [.6, 0, -.1], [-.1, .34, -.05]]) { box(g, 'wood', .48, .32, .42, x, y + .17, z); bar(g, 'iron', [x, y + .34, z - .22], [x, y + .34, z + .22], .025); } },
    (g) => { pile(g, 'clay', up(SIX.slice(0, 5), .14), .22, .17, .18); },
  ],
};

export function cart(name, { v = 0, pull = 'strap', coat } = {}) {
  v %= LOADS[name].length;
  const g = group(`Cart: ${name} ${v + 1}`), body = ['wood', 'dwood', 'wood', 'basket'][v], side = [.18, .18, .32, .1][v];
  for (const z of [-.68, .68]) { // a large wheel
    add(g, new T.TorusGeometry(.66, .075, 5, 12), 'dwood', 0, .74, z);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, c = Math.cos(a) * .62, s = Math.sin(a) * .62; bar(g, 'wood', [-c, .74 - s, z], [c, .74 + s, z], .035); }
    bar(g, 'iron', [0, .74, z - .09], [0, .74, z + .09], .12, .12, 8);
  }
  bar(g, 'iron', [0, .74, -.72], [0, .74, .72], .05);
  box(g, body, 2, .1, 1.05, 0, .88, 0); for (const z of [-.52, .52]) box(g, v == 1 ? 'wood' : 'dwood', 2.05, side, .07, 0, .87 + side / 2, z);
  for (const z of [-.38, .38]) bar(g, 'dwood', [.9, .9, z], [2.3, .98, z], .05);
  const load = group('Load'); load.position.y = .93; LOADS[name][v](load); g.add(load);
  if (pull == 'none') return g;
  const top = person(g, 2.05, 0, 0, .32, false, coat);
  if (pull == 'waist') for (const s of [-1, 1]) { bar(g, 'rope', [2.15, .9, s * .24], [1, .9, s * .38], .035); bar(g, 'rope', [2.15, .9, 0], [2.15, .9, s * .24], .05); }
  else for (const s of [-1, 1]) { bar(g, 'red', [top[0] + .22, top[1] - .22, 0], [top[0] - .08, top[1] - .25, s * .27], .045); bar(g, 'red', [top[0] - .08, top[1] - .25, s * .27], [2.25, .98, s * .38], .03); }
  return g;
}

export function raft() {
  const g = group('Raft');
  for (let i = 0; i < 9; i++) bar(g, i % 2 ? 'wood' : 'dwood', [-3 - R() * .2, .12, -1.3 + i * .325], [3 + R() * .2, .12, -1.3 + i * .325], .17, .16, 7);
  for (const x of [-2.3, 0, 2.3]) bar(g, 'rope', [x, .3, -1.45], [x, .3, 1.45], .05);
  bar(g, 'dwood', [0, .2, 0], [0, 4.1, 0], .09, .06);
  for (let i = 0; i < 6; i++) box(g, i % 2 ? 'reed' : 'dreed', .07, .42, 2.3 - Math.abs(i - 2.5) * .06, .12 + Math.sin((i + .5) / 6 * Math.PI) * .22, 1.35 + i * .43, 0);
  for (const y of [1.12, 3.72]) bar(g, 'dwood', [.14, y, -1.25], [.14, y, 1.25], .045);
  person(g, -2.4, .28, .5, .15); bar(g, 'wood', [-1.9, 1.7, .8], [-3.6, -.6, 1.1], .035);
  const load = group('Load'); load.position.set(1.8, .3, 0); LOADS.grain[0](load); g.add(load);
  return g;
}

// a hull through cross sections [x, half width, bottom, edge]
function hull(g, k, rows, thick) {
  const edge = (s) => rows.map(([x, w, , e]) => [x, e, s * w]), keel = rows.map(([x, , b]) => [x, b, 0]), side = (s) => rows.map(([x, w, b, e]) => [x, (b + e) / 2 - .06, s * w * .9]);
  for (const line of [keel, side(1), side(-1), edge(1), edge(-1)]) for (let i = 1; i < line.length; i++) { const t = (j) => thick * (j == 0 || j == line.length - 1 ? .45 : 1); bar(g, k, line[i - 1], line[i], t(i - 1), t(i), 7); }
}

export function guardBoat() {
  const g = group('Guard boat'), rows = [[-3.1, .06, .55, .8], [-2, .42, .12, .5], [0, .55, .08, .45], [2, .4, .12, .52], [3.3, .04, .75, 1.05]];
  hull(g, 'reed', rows, .2); box(g, 'dreed', 4.2, .08, .7, 0, .2, 0);
  for (const x of [-1.6, -.4, .8, 2]) { bar(g, 'rope', [x, .1, -.6], [x, .1, .6], .035); }
  for (const [x, s] of [[-1.5, 1], [0, -1], [1.5, 1]]) { person(g, x, .2, 0, .18, true); bar(g, 'wood', [x + .3, 1.15, s * .3], [x + .55, .25, s * 1.05], .03); lump(g, 'wood', x + .6, .08, s * 1.15, .05, .25, .12); }
  return g;
}

export function towedBoat() {
  const g = group('Towed boat'), rows = [[-2.6, .45, .35, .8], [-1.8, .85, .05, .65], [1.8, .85, .05, .65], [2.7, .35, .45, .85]];
  hull(g, 'wood', rows, .17); box(g, 'dwood', 4.2, .1, 1.5, 0, .18, 0);
  const load = group('Load'); load.position.set(-.5, .24, 0); LOADS.grain[0](load); g.add(load);
  person(g, -2, .23, 0, .1); bar(g, 'wood', [-1.7, 1.3, .3], [-3, -.3, 1], .035); bar(g, 'dwood', [1.2, .2, 0], [1.2, 1.6, 0], .06);
  box(g, 'ore', 5.4, .55, 1.6, 6.6, .2, 2.2); // the path on the bank
  for (const x of [4.9, 6.4, 7.9]) { const top = person(g, x, .48, 2.2, .45); bar(g, 'red', [top[0] + .2, top[1] - .2, 2.2], [top[0] - .35, top[1] - .35, 2.2], .045); bar(g, 'rope', [1.2, 1.55, 0], [top[0] - .35, top[1] - .35, 2.2], .02); }
  return g;
}

export function make() {
  const carts = Object.entries(LOADS).flatMap(([name, all], i) => all.map((_, v) => { const g = cart(name, { v }); g.position.set((i - 4) * 4.6 - 1, 0, -14 + v * 2.6); return g; }));
  const place = (g, x, z) => { g.position.set(x, 0, z); return g; };
  return [...carts, place(raft(), -8, 4.5), place(guardBoat(), 1, 5), place(towedBoat(), -4, 10.5)];
}
