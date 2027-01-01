// The four movements of the test, as poses of the old skeleton.
import * as T from 'three';
import { chain } from '../knights/moves.js';
import { curves } from '../knights/fight.js';
const V = (x, y, z) => new T.Vector3(x, y, z), D = Math.PI / 180;

// one step each half of the cycle; the feet slide back while they stand, so the figure walks on the spot
const CYCLE = 1.2;
const foot = (x, u) => { const air = u > .6, k = air ? (u - .6) / .4 : u / .6, z = air ? -.25 + .5 * k * k * (3 - 2 * k) : .25 - .5 * k; return { p: V(x, 0, z), yaw: 0, lift: air ? .11 * Math.sin(Math.PI * k) : 0, pitch: air ? 22 * (1 - k) - 10 * k : 0 }; };
export const walk = (armed) => (t) => {
  const u = (t / CYCLE) % 1, w = Math.sin(u * 2 * Math.PI), y = .965 + .018 * Math.cos(u * 4 * Math.PI);
  return { P: V(.015 * w, y, 0), yaw: 4 * w, tw: -9 * w, ln: 4, sd: 0, R: foot(-.11, u), L: foot(.11, (u + .5) % 1),
    H: armed ? V(-.3, .93, .12 + .07 * w) : V(-.28, .87, .02 + .2 * w), Dr: armed ? V(-.12, -.6, .8).normalize() : V(0, 0, 1), two: 0, held: armed ? 1 : 0, O: V(.28, .87, .02 - .2 * w), oc: .7, look: V(0, 1.6, 5) };
};
export const stand = (armed) => (t) => {
  const b = Math.sin(t * 1.9);
  return { P: V(0, .985 + .004 * b, 0), yaw: 0, tw: 2 * Math.sin(t * .6), ln: -1 + b * .6, sd: 0, R: { p: V(-.13, 0, 0), yaw: -8, lift: 0 }, L: { p: V(.13, 0, 0), yaw: 8, lift: 0 },
    H: armed ? V(-.33, .93 + .004 * b, .14) : V(-.28, .86 + .006 * b, .02), Dr: armed ? V(-.1, -.72, .68).normalize() : V(0, 0, 1), two: 0, held: armed ? 1 : 0, O: V(.28, .86 + .006 * b, .02), oc: .75, look: V(Math.sin(t * .5), 1.65, 4) };
};
// one movement of the old knights, in the stance of one school
export function fight(move, school) {
  const row = chain([{ move, school }], { home: true }), at = curves(row.A);
  const pose = (t) => Object.assign(at(Math.min(t, row.end)), { look: V(0, 1.5, 3) });
  return Object.assign(pose, { len: row.end });
}
