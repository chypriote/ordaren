// The other caravans, the night camp, the full inn and the army of issue 182, made of the parts in caravans.js.
import * as T from 'three';
import { cart, person, bar, box, lump, add, group, jar, pile, R } from './caravans.js';

const COATS = ['cloth', 'rust', 'ochre', 'moss', 'plum'];
const at = (g, o, x, z, turn = 0) => { o.position.set(x, 0, z); o.rotation.y = turn; g.add(o); return o; };
// a person on foot, with what they carry
function walker(g, x, z, { coat = COATS[(R() * 5) | 0], carry, turn = 0, s = 1 } = {}) {
  const w = group('Person'); person(w, 0, 0, 0, .08, false, coat);
  if (carry == 'spear') { bar(w, 'wood', [.3, 0, .34], [.3, 2.4, .34], .03); add(w, new T.ConeGeometry(.07, .3, 4), 'steel', .3, 2.55, .34); }
  if (carry == 'bundle') lump(w, 'sack', -.24, 1.35, 0, .22, .25, .26);
  w.scale.setScalar(s); return at(g, w, x, z, turn);
}
const knight = (g, x, z) => { const w = walker(g, x, z, { coat: 'steel' }); lump(w, 'steel', .1, 1.66, 0, .17, .17, .17); bar(w, 'red', [.08, 1.8, 0], [-.15, 2.05, 0], .06, .01); bar(w, 'steel', [-.25, .55, .25], [.05, 1.4, .3], .04); };
const banner = (g, x, z, k) => { bar(g, 'wood', [x, 0, z], [x, 3.4, z], .045); box(g, k, .85, .95, .06, x - .45, 2.85, z); };

// a load of house goods with small children on top, in three variations
function houseGoods(g, v) {
  const chest = (x, y, w, h) => box(g, v == 1 ? 'wood' : 'dwood', w, h, .55, x, y + h / 2, -.15);
  const child = (x, y, z, k) => { bar(g, k, [x, y, z], [x, y + .35, z], .13, .11); lump(g, 'skin', x, y + .52, z, .13, .14, .13); };
  if (v == 0) { chest(-.55, 0, .7, .5); chest(-.55, .5, .55, .35); bar(g, 'linen', [-.2, .18, .3], [.75, .18, .3], .18); lump(g, 'sack', .35, .25, -.2, .35, .27, .25); lump(g, 'clay', .75, .22, -.22, .2, .24, .2); child(-.5, .85, -.1, 'rust'); child(.2, .42, -.05, 'moss'); }
  if (v == 1) { for (const y of [.18, .48]) bar(g, 'linen', [-.85, y, 0], [.1, y, 0], .18); for (const z of [-.24, .24]) jar(g, .55, 0, z, .2, .5); bar(g, 'wood', [-.8, .05, .4], [.9, .75, .4], .04); bar(g, 'wood', [-.8, .05, -.4], [.9, .75, -.4], .04); child(-.4, .62, 0, 'ochre'); }
  if (v == 2) { chest(.5, 0, .6, .55); pile(g, 'sack', [[-.55, .22, -.2], [-.5, .22, .22], [0, .2, .15]], .36, .25, .26); lump(g, 'iron', .05, .2, -.25, .22, .18, .22); child(-.55, .4, 0, 'plum'); child(-.05, .35, .15, 'rust'); child(.5, .55, -.15, 'moss'); }
}
const other = (v, opts) => { const c = cart('grain', { v, ...opts }), l = c.getObjectByName('Load'); l.clear(); houseGoods(l, v); c.name = `Cart: house goods ${v + 1}`; return c; };

export function traders() {
  const g = group('Traders with guards, knights in the crevices');
  ['stones', 'salt', 'linen'].forEach((n, i) => { const x = 3.5 - i * 4.4; at(g, cart(n, { v: i + 1 }), x, 0); walker(g, x, 1.4); });
  for (const [x, z] of [[8.2, -.5], [8.2, .7], [-8.4, -.5], [-8.4, .7]]) walker(g, x, z, { coat: 'leather', carry: 'spear' });
  knight(g, 9.8, .1); knight(g, -10, .1);
  return g;
}
export function slaves() {
  const g = group('Slave caravan');
  for (let i = 0; i < 3; i++) at(g, cart(i ? 'salt' : 'charcoal', { v: i, pull: 'waist', coat: 'sack' }), 3.5 - i * 4.4, 0);
  for (const [x, z] of [[7, .2], [4, 1.6], [-.4, -1.6], [-5, 1.6], [-8, .2]]) walker(g, x, z, { coat: 'dark', carry: 'spear' });
  return g;
}
export function pilgrims() {
  const g = group('Pilgrims');
  for (let i = 0; i < 11; i++) walker(g, 6 - i * 1.15 + R() * .4, R() * 1.6 - .8, { carry: 'bundle' });
  return g;
}
export const goodsCarts = () => [0, 1, 2].map((v) => other(v));
export function fleeing() {
  const g = group('People who flee');
  [[3.6, -.2], [-.6, .3], [-4.9, -.1]].forEach(([x, z], i) => { at(g, other(i), x, z); walker(g, x - .2, z + 1.4, { carry: 'bundle' }); walker(g, x - 1.7, z - .3, { s: .65 }); });
  return g;
}

function fire(g, x, z) {
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; lump(g, 'ore', x + Math.cos(a) * .42, .08, z + Math.sin(a) * .42, .16, .11, .16); }
  for (const [dx, h, k] of [[0, .75, 'flame'], [.14, .45, 'amber'], [-.13, .5, 'amber']]) add(g, new T.ConeGeometry(.17, h, 5), k, x + dx, h / 2 + .05, z, true);
  const l = new T.PointLight(0xff9a40, 9, 8); l.position.set(x, .9, z); g.add(l);
}
// a person asleep in the thick wrap, head towards the angle `a`
function sleeper(g, x, z, a) {
  const w = group('Sleeper'); lump(w, COATS[(R() * 5) | 0], 0, .22, 0, .85, .24, .36); lump(w, 'skin', .92, .19, 0, .13, .13, .13); at(g, w, x, z, -a);
}
export function camp() {
  const g = group('Night camp');
  ['grain', 'linen', 'salt', 'ore', 'wood'].forEach((n, i) => { const a = Math.PI * (1 + i / 4), c = cart(n, { v: i % 3 + 1, pull: 'none' }); at(g, c, Math.cos(a) * 6.5, Math.sin(a) * 6.5, -a - Math.PI / 2); });
  fire(g, -1.8, -1.4); fire(g, 1.8, -1.4);
  for (const [x, z] of [[-1.8, -1.4], [1.8, -1.4]]) for (let i = 0; i < 4; i++) { const a = i * 1.7 + .6; sleeper(g, x + Math.cos(a) * 1.75, z + Math.sin(a) * 1.75, a); }
  walker(g, -6, 2.5, { coat: 'leather', carry: 'spear', turn: -2 }); walker(g, 6, 2.5, { coat: 'leather', carry: 'spear', turn: -1 });
  return g;
}

// a roof with two slopes on top of a box of w × d
function gable(g, k, w, d, h, x, y, z) { const s = new T.Shape().moveTo(-d / 2 - .3, 0).lineTo(d / 2 + .3, 0).lineTo(0, h), geo = new T.ExtrudeGeometry(s, { depth: w + .6, bevelEnabled: false }).translate(0, 0, -w / 2 - .3).rotateY(Math.PI / 2); add(g, geo, k, x, y, z); }
export function inn() {
  const g = group('Full inn with a walled yard');
  box(g, 'wall', 18, 3.2, 7, 0, 1.6, 0); box(g, 'dwood', 18.3, .25, 7.3, 0, 3.3, 0); box(g, 'wall', 18, 2.1, 7, 0, 4.45, 0); gable(g, 'roof', 18, 7, 3.4, 0, 5.5, 0);
  box(g, 'dwood', 1.6, 2.3, .12, -1.5, 1.15, 3.55); for (const x of [-7, -4.6, 2.2, 4.6, 7]) box(g, 'flame', 1.1, 1, .1, x, 1.8, 3.52); for (const x of [-6, 0, 4, 6]) box(g, 'dark', .7, .8, .1, x, 4.6, 3.52);
  box(g, 'ore', 1, 3.6, 1, 8, 8.2, -.4);
  for (let i = 0; i < 12; i++) box(g, 'wood', 1.3, .14, .4, -9.8, .28 * (i + 1), 3 - i * .36);
  // the yard behind the house: a wall with a gate on the side, and the cart roof inside
  const wall = (x, z, w, d) => box(g, 'ore', w, 1.9, d, x, .95, z);
  wall(0, -17.5, 22, .5); wall(-11, -10.5, .5, 14); wall(11, -6, .5, 5); wall(11, -15, .5, 5); wall(-10, -3.5, 2.5, .5); wall(10, -3.5, 2.5, .5);
  for (const x of [-9.5, -5.5, -1.5]) for (const z of [-16, -11]) bar(g, 'dwood', [x, 0, z], [x, 2.7, z], .14);
  box(g, 'roof', 9.4, .22, 6.2, -5.5, 2.8, -13.5);
  [[-7.6, -14.6, 'grain'], [-3.8, -14.4, 'salt'], [-7.6, -12.4, 'wood'], [-3.8, -12.2, 'fish']].forEach(([x, z, n], i) => at(g, cart(n, { v: i, pull: 'none' }), x, z));
  // more carts than the roof holds
  [[3, -15.6, 'ore', 0], [6.8, -12.8, 'linen', 1.6], [1.6, -11.2, 'charcoal', .5], [6.4, -7.6, 'grain', -.2], [-.8, -7.2, 'wood', .1], [-6.6, -7, 'salt', 1.4]].forEach(([x, z, n, a], i) => at(g, cart(n, { v: i + 1, pull: 'none' }), x, z, a));
  for (const x of [-4, .3, 3]) walker(g, x, 5.2, { turn: x });
  walker(g, 12.5, -10.5, { carry: 'bundle', turn: Math.PI });
  return g;
}

export const tent = (g, x, z, k) => { add(g, new T.ConeGeometry(2, 2.3, 7), 'canvas', x, 1.15, z); box(g, 'dark', .55, 1.1, .1, x, .55, z + 1.72); banner(g, x + 2.1, z + .6, k); };
export function army() {
  const g = group('Army on the march');
  // one group for each town under its banner, one drawn cart for about five
  ['red', 'moss', 'blue'].forEach((k, t) => { const x = 11 - t * 9; banner(g, x + 1.2, 0, k); walker(g, x + 1.6, .1, { coat: k == 'blue' ? 'cloth' : k }); for (let i = 0; i < 18; i++) walker(g, x - (i % 6) * 1.05 - .2, (((i / 6) | 0) - 1) * 1.15 + R() * .2, { coat: k == 'blue' ? 'cloth' : k, carry: 'spear' }); });
  knight(g, 14.6, -.6); knight(g, 14.6, .7);
  for (let i = 0; i < 4; i++) at(g, cart(i % 2 ? 'fish' : 'grain', { v: i }), -16 - i * 4.2, 0);
  // where it stops, only the lords and knights have tents
  tent(g, 9, -6.5, 'red'); tent(g, 3, -6.5, 'moss');
  return g;
}
