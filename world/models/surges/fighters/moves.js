// Every movement that the rules of an exchange ask of one body (wiki: rules-of-an-exchange, school-wood and the other four).
// Each move takes one exchange of 1.75 s, starts in a stance and ends in a stance, so any row of moves fits together and two knights stay in time.
// A quick blow arrives at 0.5 s and a strong one at 1.0 s. That is why a quick blow stops a strong one. A parry waits for one of these two moments.
import { S, ALL, mix, bake } from './fight.js'; import * as T from '../../lib/three.min.js';
export const LEN = 1.75, QUICK = .5, STRONG = 1, CIRCLE = ['wood', 'fire', 'earth', 'metal', 'water'];
export const next = (s, n = 1) => CIRCLE[(CIRCLE.indexOf(s) + n) % 5];
const HAND = { h: [-.2, 1.32, .4], d: [.08, .85, .5] }; // from every stance to every other one, the blade goes up in front of the body
const hand = (s, b) => [s, b].some((x) => x == 'water' || x == 'metal') ? { h: [-.1, 1.37, .58], d: HAND.d } : HAND; // side-on, the shoulder is nearer to the enemy
const at = (z, x = 0, r = 0) => [x, z, r];

// ---------- the stance: wood never holds the tip still, fire pushes forward, earth and metal are still, water walks around the enemy
const stance = {
  wood(A) { A(.6, S.wood, { h: [-.34, 1.71, -.1], d: [.2, .84, -.46] }); A(1.2, S.wood, { h: [-.32, 1.67, -.04], d: [.36, .76, -.56] }); },
  fire(A) { A(.55, S.fire, { p: [0, .812, .135], h: [-.26, 1.01, .17], ln: 17 }); A(1.15, S.fire, { p: [0, .838, .075], h: [-.27, .99, .12] }); },
  earth(A) { A(.9, S.earth, { p: [0, .792, -.02], h: [-.05, .985, .37] }); }, metal(A) { A(.9, S.metal, {}); },
  water(A, way = 1) { A(.44, S.water, { d: [.1, .0, 1] }); A(.62, S.water, { f: at(.02, .26 * way, -6 * way), [way > 0 ? 'L' : 'R']: 0, d: [.05, .07, 1] }); A(.95, S.water, { d: [-.07, .03, 1] }); A(1.25, S.water, { [way > 0 ? 'R' : 'L']: 0, d: [-.06, -.1, 1] }); },
};
// ---------- quick blows
const quick = {
  wood(A) { A(.2, S.wood, { h: [-.36, 1.55, .04], d: [.2, .88, -.35], y: -28, p: [.03, .94, 0] }); A(.36, S.wood, { f: at(.12, .16), L: 0, h: [-.26, 1.55, .38], d: [.02, .8, .5], y: -14, p: [0, .92, .02] }); A(QUICK, S.wood, { h: [-.16, 1.34, .6], d: [.08, .06, 1], y: -4, tw: 4, ln: 7, p: [0, .9, .06], hit: 1 }); A(.6, S.wood, { h: [-.16, 1.29, .58], d: [.1, -.06, 1], y: -3, tw: 4, ln: 7, p: [0, .9, .06] }); A(.86, S.wood, { h: [-.28, 1.6, .28], d: [.12, .9, .2], y: -20, R: 0 }); A(1.2, S.wood, { h: [-.34, 1.7, -.08] }); A(1.45, S.wood, { f: at(0, 0), L: 0 }); },
  fire(A, m = {}) { A(.16, S.fire, { p: [0, .85, .02], h: [-.38, .95, .02], d: [-.4, -.15, .9], y: -38, tw: -12 }); A(.36, S.fire, { f: at(.22), L: 0, h: [-.4, .94, .1], d: [-.55, -.35, .75], y: -30, tw: -10 }); A(QUICK, S.fire, { h: [-.13, 1.12, .6], d: [-.06, .1, 1], y: -4, tw: 6, p: [0, .8, .15], hit: 1 }); if (m.once) { A(.64, S.fire, { h: [-.12, 1.14, .54], d: [-.1, .14, 1], y: -10 }); A(.98, S.fire, { h: [-.24, 1.06, .3], R: 0 }); A(1.4, S.fire, { f: at(0), L: 0 }); return; } // nothing throws the blade on: the chain is over
    A(.68, S.fire, { h: [.1, 1.4, .42], d: [.5, .8, .3], y: 6, tw: 12, R: 0 }); A(.86, S.fire, { h: [.1, 1.52, .3], d: [.6, .78, -.1], y: 6, tw: 14, ln: 10 }); A(1.02, S.fire, { h: [-.03, 1.26, .6], d: [.12, .1, 1], y: -8, tw: 2, ln: 17, hit: 1 }); A(1.16, S.fire, { h: [-.16, 1.08, .52], d: [-.25, -.05, .95], y: -16 }); A(1.5, S.fire, { f: at(0), L: 0 }); },
  earth(A) { A(.24, S.earth, { y: -30, tw: -14, h: [-.4, 1.04, .18], d: [-.72, -.42, .15], ln: 9 }); A(.34, S.earth, { y: -30, tw: -14, h: [-.43, 1.04, .2], d: [-.88, -.32, .15], ln: 10 }); A(QUICK, S.earth, { y: 12, tw: 8, h: [-.1, .98, .62], d: [-.08, -.2, 1], ln: 15, p: [.02, .77, .06], hit: 1 }); A(.64, S.earth, { y: 26, tw: 12, h: [.12, 1.0, .54], d: [.55, -.2, .8], ln: 14, p: [.02, .78, .03] }); A(.86, S.earth, { y: 26, tw: 10, h: [.16, 1.02, .46], d: [.6, -.3, .7] }); A(1.35, S.earth, { y: 4, h: [-.03, .99, .38] }); },
  metal(A) { A(.34, S.metal, {}); A(.42, S.metal, { h: [-.12, 1.3, .44], d: [.16, .42, .9] }); A(QUICK, S.metal, { h: [-.1, 1.27, .56], d: [-.02, .0, 1], tw: 9, ln: 2, p: [0, .95, .03], hit: 1 }); A(.6, S.metal, { h: [-.11, 1.25, .54], d: [-.06, -.02, 1], tw: 8, ln: 2, p: [0, .95, .02] }); A(.9, S.metal, {}); A(1.3, S.metal, {}); },
  water(A) { A(.2, S.water, { d: [.16, .06, 1], h: [-.05, 1.47, .62] }); A(.34, S.water, { f: at(.06, .14, -3), R: 0, d: [.1, .2, 1], h: [-.06, 1.48, .64] }); A(QUICK, S.water, { d: [-.08, -.02, 1], h: [-.03, 1.41, .72], tw: 14, p: [0, .85, .03], hit: 1 }); A(.64, S.water, { d: [-.1, -.12, 1], h: [-.04, 1.4, .7], tw: 13, L: 0 }); A(.95, S.water, { d: [.06, -.06, 1] }); A(1.25, S.water, { f: at(0, .02, 0), R: 0, d: [.08, .04, 1] }); },
};
// ---------- strong blows: W is the moment when the enemy can read it, then the blow itself
const W = {
  wood: [.44, S.wood, { h: [-.42, 1.72, -.16], d: [0, .7, -.72], y: -46, tw: -14, p: [0, .96, -.1] }],
  fire: [.5, S.fire, { h: [-.05, 1.84, .08], d: [.04, .66, -.75], two: 1, y: -13, tw: -2, ln: -6, p: [0, .92, .02] }],
  earth: [.6, S.earth, { p: [0, .74, -.03], h: [-.05, .96, .34], d: [0, -.76, .65] }],
  metal: [.5, S.metal, { h: [-.25, 1.2, .32], p: [0, .95, -.06], d: [.06, .14, 1], ln: -2 }],
  water: [.46, S.water, { h: [-.12, 1.66, .5], d: [.02, .1, 1], y: 50 }],
};
const wind = (A, s, t = W[s][0], o = {}) => { if (s == 'water') A(.2, S.water, { d: [.1, .02, 1] }); if (s == 'fire') A(t * .5, S.fire, { h: [-.24, 1.42, .4], d: [.02, 1, .35], y: -20, ln: 4, p: [0, .88, .05] }); A(t, W[s][1], { ...W[s][2], ...o }); };
const c = STRONG, blow = {
  wood(A) { A(c - .18, S.wood, { f: at(.3), L: 0, h: [-.44, 1.62, .22], d: [-.6, .75, .2], y: -20, tw: -4, ln: 4 }); A(c, S.fire, { h: [-.12, 1.4, .62], d: [-.25, .2, .95], y: 4, tw: 8, ln: 13, p: [0, .86, .14], hit: 1 }); },
  fire(A) { A(.72, S.fire, { h: [-.05, 1.86, .05], d: [.02, .5, -.86], two: 1, y: -12, ln: -7, p: [0, .93, .02] }); A(c - .09, S.fire, { f: at(.28), L: 0, h: [-.04, 1.72, .4], d: [0, .75, .66], two: 1, y: -4, ln: 6, p: [0, .88, .12] }); A(c, S.fire, { h: [-.03, 1.36, .6], d: [0, .1, 1], two: 1, y: 0, tw: 2, ln: 15, p: [0, .82, .16], hit: 1 }); },
  earth(A) { A(c - .16, S.earth, { f: at(.14), p: [.02, .73, .0], h: [-.05, .94, .36], d: [0, -.74, .67], R: 0 }); A(c, S.earth, { p: [0, .84, .1], h: [-.04, 1.16, .62], d: [0, .06, 1], ln: 7, hit: 1 }); },
  metal(A, m) { const z = m?.long ? .2 : 0; A(c - .2, S.metal, { h: [-.26, 1.2, .3], p: [0, .94, -.07], d: [.05, .1, 1], ln: -3 }); A(c - .07, S.metal, { f: at(.06), h: [-.1, 1.36, .6 + z * .8], d: [.02, .06, 1], y: 48, tw: 10, ln: 5, p: [0, .88, .1] }); A(c, S.metal, { f: at(.2), R: [-.05, .56, 0], st: .3, h: [-.08, 1.31 + z * .2, .69 + z], d: [0, .07 - z * .6, 1], y: 56, tw: 14, p: [0, .82, .24], ln: 10, hit: 1 }); },
  water(A) { A(c - .24, S.water, { f: at(.14, .16, -5), R: 0, h: [-.22, 1.9, .26], d: [.1, -.08, .98], y: 36, p: [-.02, .92, .02] }); A(c, S.water, { L: 0, h: [-.2, 1.72, .62], d: [.1, -.4, .9], y: 58, tw: 14, ln: 13, p: [-.04, .88, .16], hit: 1 }); },
};
// the weight goes on and carries the body into the next stance
const carry = {
  wood(A) { A(c + .13, S.fire, { h: [.18, 1.18, .54], d: [.75, -.08, .6], y: 14, tw: 14, ln: 17, R: 0 }); A(c + .3, S.fire, { h: [.2, 1.02, .36], d: [.8, -.2, .3], y: 14, tw: 10, ln: 15 }); A(c + .53, S.fire, { h: [-.05, .98, .32], d: [.45, .0, .9], y: -14 }); A(LEN, S.fire, { ...ALL }); },
  fire(A) { A(c + .14, S.earth, { h: [-.03, 1.06, .52], d: [0, -.5, .87], ln: 20, p: [0, .76, .12], R: [-.32, -.22, -26], st: .24 }); A(c + .34, S.earth, { h: [-.03, 1.02, .46], d: [0, -.62, .8], ln: 16, p: [0, .76, .06] }); A(LEN, S.earth, { ...ALL }); },
  earth(A) { A(c + .18, S.metal, { p: [0, .97, .1], h: [-.05, 1.68, .42], d: [0, .9, .42], ln: -5, y: 12, two: 1 }); A(c + .36, S.metal, { p: [0, .98, .06], h: [-.06, 1.72, .33], d: [.02, .98, .02], ln: -5, y: 14, two: 1 }); A(LEN - .16, S.metal, { h: [-.1, 1.36, .42], d: [.05, .3, .95], R: 0 }); A(LEN, S.metal, { ...ALL }); },
  metal(A, m) { const z = m?.long ? .2 : 0; A(c + .3, S.metal, { h: [-.08, 1.32 + z * .2, .68 + z], d: [.02, .07 - z * .6, 1], y: 57, tw: 13, p: [0, .83, .2], ln: 7 }); A(LEN, S.water, { ...ALL }); },
  water(A) { A(c + .14, S.water, { h: [-.2, 1.7, .6], d: [.1, -.4, .9], y: 58, tw: 12, ln: 12, p: [-.04, .88, .14] }); A(c + .4, mix(S.water, S.wood), { h: [-.34, 1.84, .24], d: [.1, .6, .5], o: [.5, 1.32, .06], y: 8, tw: 0, R: S.wood.R }); A(LEN, S.wood, { ...ALL }); },
};
// ---------- parries. "in" gets ready, "meet" is the moment of the contact at k, "answer" hits back
const meet = {
  wood: [S.wood, { h: [-.15, 1.76, .42], d: [.78, .14, .6], p: [0, .92, .02], ln: 2, y: -12, o: [.24, 1.2, .4], oc: .8 }],
  fire: [S.fire, { h: [-.06, 1.62, .46], d: [.72, -.66, .24], p: [0, .84, .12], ln: 6, y: -4, tw: 6 }],
  earth: [S.earth, { h: [-.2, 1.47, .4], d: [.2, -.96, .16], p: [0, .72, -.04], ln: 7, y: 4, two: 0, o: [0, 1.12, .4], oc: .3 }],
  metal: [S.metal, { h: [-.23, 1.31, .42], d: [.15, .13, .98], y: 40, p: [-.01, .95, -.01] }],
  water: [S.water, { h: [-.12, 1.44, .5], d: [.72, .14, .66], y: 40, ln: -3 }],
};
// against some strong blows the blade must lie more across, else both swords point the same way
const ACROSS = {'wood metal': { h: [-.18, 1.6, .46], d: [.8, .1, .58] },  'wood water': { h: [-.2, 1.6, .46], d: [.55, .6, .6] }, 'fire fire': { h: [-.2, 1.62, .46], d: [.9, -.4, .18] }, 'fire metal': { h: [-.2, 1.56, .44], d: [.42, -.88, .16] }, 'metal water': { h: [-.2, 1.2, .42], d: [.25, .5, .83] } }, meetOf = (s, m) => { const x = ACROSS[s + ' ' + m?.vs]; return x ? [meet[s][0], { ...meet[s][1], ...x }] : meet[s]; };
const lead = { wood: .28, fire: .3, earth: .3, metal: .1, water: .3 }; // so long before the contact the parry can be seen
const answer = {
  wood(A, k) { A(k + .16, S.wood, { h: [-.17, 1.8, .42], d: [.32, .06, .95], y: -4, tw: 4, ln: 5, p: [0, .92, .06] }); A(k + .36, S.wood, { f: at(.1), L: 0, h: [-.12, 1.66, .68], d: [.02, -.12, 1], y: 4, tw: 8, ln: 11, p: [0, .89, .12], hit: 1 }); A(k + .46, S.wood, { h: [-.13, 1.64, .64], d: [.02, -.1, 1], y: 2, tw: 7, ln: 9, p: [0, .9, .1] }); A(k + .58, S.wood, { h: [-.2, 1.6, .46], d: [-.6, .65, .45], y: -10 }); back(A, 'wood', .55); },
  fire(A, k) { A(k + .14, S.fire, { h: [-.03, 1.68, .46], d: [.95, .05, .3], p: [0, .86, .08], ln: 3, y: -10, tw: -2 }); A(k + .26, S.fire, { f: at(.14), L: 0, st: .24, h: [-.1, 1.84, .36], d: [.35, .92, .1], ln: 5, y: -8 }); A(k + .38, S.fire, { h: [-.06, 1.36, .62], d: [-.03, .08, 1], ln: 18, y: 4, tw: 8, p: [0, .81, .17], hit: 1 }); A(k + .48, S.fire, { h: [-.06, 1.24, .57], d: [0, -.08, 1], ln: 18, y: 4, tw: 8, p: [0, .81, .16] }); back(A, 'fire', .6, { h: [-.32, 1.1, .36], d: [.25, .12, .95] }); },
  earth(A, k) { A(k + .16, S.earth, { h: [-.17, 1.36, .38], d: [.2, -.95, .2], p: [0, .7, -.02], ln: 11, y: 2, two: 0, o: [.02, 1.04, .38], oc: .3 }); A(k + .27, S.earth, { h: [-.28, 1.3, .32], d: [-.5, -.8, -.05], p: [0, .75, .03], y: -16, tw: -10, two: 0, o: [.2, 1.15, .42], oc: .6 }); A(k + .4, S.earth, { h: [-.12, 1.3, .64], d: [-.72, -.12, -.6], p: [0, .79, .14], y: 18, tw: 12, ln: 15, two: 0, o: [.34, 1.1, .12], oc: .5, hit: 1 }); A(k + .5, S.earth, { h: [-.14, 1.28, .6], d: [-.74, -.2, -.5], p: [0, .79, .12], y: 16, tw: 10, ln: 14, two: 0, o: [.32, 1.08, .14], oc: .5 }); back(A, 'earth', .5, { h: [-.36, 1.14, .4], d: [-.8, -.4, .6], two: 0, o: [.3, 1.02, .22], oc: .5 }); },
  metal(A, k) { A(k + .12, S.metal, { h: [-.22, 1.31, .46], d: [.14, .13, .98], y: 40 }); A(k + .28, S.metal, { h: [-.12, 1.37, .64], d: [.03, .06, 1], y: 44, tw: 11, ln: 5, p: [0, .93, .07], hit: 1 }); A(k + .4, S.metal, { h: [-.12, 1.36, .62], d: [.03, .07, 1], y: 44, tw: 10, ln: 4, p: [0, .93, .06] }); back(A, 'metal'); },
  water(A, k) { A(k + .14, S.water, { f: at(.02, .2, -5), L: 0, h: [-.16, 1.4, .46], d: [.55, .0, .85], y: 26, ln: -4 }); A(k + .27, S.water, { R: 0, h: [-.12, 1.42, .52], d: [.3, -.02, .95], y: 44 }); A(k + .4, S.water, { h: [-.03, 1.42, .8], d: [.02, -.03, 1], tw: 15, p: [0, .9, .04], hit: 1 }); A(k + .5, S.water, { h: [-.03, 1.42, .78], d: [.0, -.04, 1], tw: 13 }); back(A, 'water', .6, {}, at(0, .02, 0)); },
};
const back = (A, s, w = .6, o = {}, f = at(0)) => { const t = A.t(), m = Math.min(LEN - .1, t + (LEN - t) * w); A(m, S[s], { f, ...ALL, ...o }); A(LEN, S[s], { ...ALL }); };
const until = (A, end) => { const f = (t, ...x) => { if (t <= end) A(t, ...x); }; f.t = A.t; return f; }; // the enemy ends a move early
const ready = (A, s, k, m) => { const [b, o] = meetOf(s, m); const early = s == 'water' && k > .8 ? .5 : lead[s]; if (early > .4) { A(.17, S.water, { d: [.1, .02, 1] }); A(.34, S.water, { d: [.02, .08, 1] }); } if (k - early > .06) A(k - early, S[s], {}); if (early > .4) A(k - .28, S.water, { h: [-.14, 1.42, .42], d: [.5, .6, .62], y: 50, ln: -4 }); if (s == 'wood') A(k - .13, S.wood, { h: [-.24, 1.74, .16], d: [-.25, .95, .2], y: -24 }); if (s == 'fire') A(k - .15, S.fire, { h: [-.12, 1.4, .54], d: [.8, .0, .6], ln: 11 }); A(k - .02, b, o); };
// ---------- what the enemy does to this body
const KNOCKED = { p: [0, .89, -.16], ln: -16, y: 2, tw: -12, h: [-.45, 1.36, .12], d: [-.3, .85, .4], o: [.48, 1.4, .05], oc: 1, two: 0 };
const stumble = (A, s, k, z = -.42) => { const low = s == 'earth' || s == 'fire', d = low ? [-.9, .0, .5] : s == 'water' ? [.25, .85, .6] : [-.15, .85, .5]; A(k + .16, S.wood, { ...KNOCKED, d }); A(k + .34, S.wood, { ...KNOCKED, f: at(z), R: 0, st: .33, p: [0, .85, .28], ln: -7, h: [-.38, 1.28, .22], d: [-.12, .7, .7], o: [.42, 1.2, .2] }); A(k + .54, mix(S.wood, S[s], .7), { ...hand(s), h: [-.24, 1.26, .36], d: [.02, .5, .85], L: S[s].L, st: .24, two: 0, o: [.46, 1.2, .1] }); A(LEN, S[s], { ...ALL }); };

export const MOVES = {
  stance: { name: 'Stance', run: (A, s, o) => { stance[s](A, o); A(LEN, S[s], { ...ALL }); } },
  quick: { name: 'Quick blow', sign: (s) => ({ wood: .2, fire: .16, earth: .24, metal: .42, water: .2 })[s], hit: QUICK, run: (A, s, k, m) => { quick[s](A, m); A(LEN, S[s], { ...ALL }); } },
  strong: { name: 'Strong blow', sign: (s) => W[s][0], hit: STRONG, to: 1, run: (A, s, k, m) => { wind(A, s); blow[s](A, m); carry[s](A, m); } },
  strongHeld: { name: 'Strong blow, the parry holds it', hit: STRONG, to: 1, run: (A, s) => { wind(A, s); blow[s](A); const n = next(s), [b, o] = A.last; A(c + .17, b, { ...o, h: [o.h[0], o.h[1] - .02, o.h[2] - .05], ln: (o.ln ?? b.ln) - 3, hit: 0, f: undefined, R: undefined, L: undefined }); A(c + .46, mix(b, S[n], .75), { ...hand(s, n), two: 0, R: S[n].R, st: .24 }); A(LEN, S[n], { ...ALL }); } },
  strongStopped: { name: 'Strong blow, a quick blow stops it', hit: QUICK, hurt: 1, run: (A, s) => { const [t, b, o] = W[s]; wind(A, s, Math.min(t, .46)); A(.6, mix({ ...b, ...o }, { ...S.wood, ...KNOCKED }, .45), { two: 0 }); A(.95, S[s], { ...hand(s), two: 0, f: at(-.14), R: 0 }); A(1.35, S[s], { f: at(0), L: 0 }); A(LEN, S[s], { ...ALL }); } },
  strongAnswered: { name: 'Strong blow, the parry answers', hit: STRONG, hurt: .4, run: (A, s) => { wind(A, s); blow[s](A); A(c + .16, S.fire, { h: [-.32, 1.14, .46], d: [-.62, -.2, .75], y: -2, tw: -4, ln: 11, p: [0, .86, .08] }); A(c + .44, S.wood, { f: at(0), R: S[s].R, p: [0, .88, .13], h: [-.36, 1.3, .3], d: [-.25, .75, .6], ln: -5, y: 0, tw: -6, o: [.4, 1.2, .2], oc: .8, two: 0 }); A(LEN, S[s], { ...ALL }); } },
  parry: { name: 'Parry with an answer', sign: (s, k) => k - lead[s], hit: k => k, timed: 1, run: (A, s, k, m) => { ready(A, s, k, m); answer[s](A, k); } },
  parryHolds: { name: 'Parry, and the blow comes to nothing', hit: STRONG, run: (A, s, k, m) => { ready(A, s, c, m); const [b, o] = meetOf(s, m); A(c + .17, b, { ...o, h: [o.h[0], o.h[1], o.h[2] + .03], ln: (o.ln ?? b.ln) + 2 }); A(c + .44, S[s], { ...hand(s), two: 0 }); A(LEN - .08, S[s], { ...ALL }); A(LEN, S[s], { ...ALL }); } },
  parryPushed: { name: 'Parry, the blow pushes it back', hit: STRONG, run: (A, s, k, m) => { ready(A, s, c, m); const [b, o] = meetOf(s, m); A(c + .14, b, { ...o, p: [0, (o.p?.[1] ?? b.p[1]) - .02, -.16], ln: -7, h: [o.h[0], o.h[1] - .06, o.h[2] - .06] }); A(c + .34, S[s], { ...hand(s), ...(s == 'earth' || s == 'fire' ? { d: s == 'earth' ? [.25, -.4, .9] : [.35, .1, .9] } : {}), two: 0, f: at(-.34), R: 0, st: .32, p: [0, S[s].p[1] - .01, .15], ln: -4 }); A(c + .56, S[s], { L: 0 }); A(LEN, S[s], { ...ALL }); } },
  parryNothing: { name: 'Parry, and nothing comes', hit: k => k, timed: 1, run: (A, s, k) => { ready(A, s, k); A(k + .2, ...meet[s]); if (s != 'metal') A(k + .34, S[s], { h: [-.06, 1.44, .56], d: s == 'earth' || s == 'fire' ? [-.3, .05, .95] : [-.15, .5, .85], two: 0 }); A(Math.max(k + .5, 1.2), S[s], { ...hand(s), two: 0 }); A(LEN, S[s], { ...ALL }); } },
  quickBroken: { name: 'Quick blow, and the strong blow breaks the stance', hit: STRONG, hurt: 1, run: (A, s) => { quick[s](until(A, .74)); stumble(A, s, c, -.24); } },
  strongBroken: { name: 'Strong blow, and a better one breaks the stance', hit: STRONG, hurt: 1, run: (A, s) => { wind(A, s); blow[s](until(A, c - .02)); stumble(A, s, c, -.12); } },
  broken: { name: 'Parry, and the blow breaks the stance', hit: STRONG, hurt: 1, run: (A, s, k, m) => { ready(A, s, c, m); stumble(A, s, c); } },
  fails: { name: 'A move that fails', run: (A, s) => { const [, b, o] = W[s], d = s == 'fire' ? { h: [-.24, 1.42, .38], d: [.02, 1, .2] } : {}; A(.5, mix(S[s], { ...b, ...o }, .5), d); A(.76, mix(S[s], { ...b, ...o }, .3), { ...d, sd: 11, ln: S[s].ln + 9, tw: S[s].tw - 12, p: [-.05, S[s].p[1] - .03, .1], o: [.5, 1.1, .3], oc: 1, two: 0 }); A(1.02, mix(S[s], { ...b, ...o }, .12), { ...d, sd: -7, ln: S[s].ln + 3, f: at(.12, -.06), R: 0, o: [.46, 1.1, .16], oc: 1, two: 0 }); A(1.4, S[s], { f: at(0), R: 0, sd: 2 }); A(LEN, S[s], { ...ALL }); } },
  clean: { name: 'Clean step', to: 3, run: (A, s) => { if (s == 'earth') A(.16, S.earth, { h: [-.3, 1.16, .46], d: [-.75, .02, .6], two: 0 }); step(A, s, 3, at(-.2, .42, -10), { p: [-.12, .9, .04], ln: -2 }, .34, .62, .95); } },
  forced: { name: 'Forced step', to: 2, run: (A, s) => { const b = next(s, 2); A(.16, mix(S[s], S[b], .3), { ln: 11, sd: 9, ...hand(s, b), two: 0 }); A(.42, mix(S[s], S[b], .8), { f: at(.12, -.08), R: S[b].R, ln: 16, sd: 14, ...hand(s, b), two: 0, o: [.46, 1.2, .1], oc: 1 }); A(.68, S[b], { L: 0, sd: -12, tw: S[b].tw - 12 }); A(1.05, S[b], { sd: 7, tw: S[b].tw + 5 }); A(1.4, S[b], { sd: -1.5 }); A(LEN, S[b], { ...ALL }); } },
  forward: { name: 'Forward step', to: 1, run: (A, s) => step(A, s, 1, at(.24), {}, .36, .76, 1.12) },
  backward: { name: 'Backward step', to: 4, run: (A, s) => { const b = next(s, 4); A(.3, mix(S[s], S[b], .2), { ln: -5, o: [.42, 1.1, .1], oc: 1, two: 0 }); A(.62, mix(S[s], S[b], .4), { ...hand(s, b), two: 0, f: at(-.24), R: S[s].R, ln: -9, sd: 6, o: [.5, 1.25, .05], oc: 1 }); A(1.0, mix(S[s], S[b], .7), { ...hand(s, b), two: 0, f: at(-.4), L: S[b].L, ln: -3, sd: -5, o: [.46, 1.15, .1], oc: 1 }); A(1.42, S[b], { R: 0, sd: 2 }); A(LEN, S[b], { ...ALL }); } },
};
function step(A, s, n, f, o, t1, t2, t3) { const b = next(s, n); A(t1, mix(S[s], S[b], .35), { ...hand(s, b), two: 0, ...o }); A(t2, mix(S[s], S[b], .75), { ...hand(s, b), two: 0, h: [-.18, 1.3, .44], ...o, f, [f[0] > 0 ? 'L' : 'R']: S[b][f[0] > 0 ? 'L' : 'R'] }); A(t3, S[b], { [f[0] > 0 ? 'R' : 'L']: 0 }); A(LEN, S[b], { ...ALL }); }
// before and after the exchanges; these do not have the length of one exchange
export const EXTRA = {
  greet: { name: 'Greets', len: 2.6, run: (A, s) => { A(.7, S.salute, { h: [-.08, 1.42, .24] }); A(1.3, S.salute, { h: [-.08, 1.42, .24], ln: 4 }); A(1.8, mix(S.salute, S[s], .4), { ...hand(s), two: 0, R: S[s].R }); A(2.2, S[s], { L: 0 }); A(2.6, S[s], { ...ALL }); } },
  givesUp: { name: 'Gives up', len: 4.2, run: (A) => { A(.25, S.wood, KNOCKED); A(.6, S.wood, { ...KNOCKED, f: at(-.4), R: [-.16, -.24, -20], L: [.14, -.06, 6], p: [0, .84, -.1], ln: -8, h: [-.5, 1.2, .16], d: [-.2, .5, .8] }); A(1.15, S.wood, { p: [-.02, .56, -.08], ln: 22, y: -8, tw: 0, h: [-.36, .8, .34], d: [.1, -.3, .9], o: [.32, .84, .36], oc: 1, R: [-.17, -.42, -8, 0, 58] }); A(1.7, S.wood, { p: [-.02, .52, -.1], ln: 34, y: -6, tw: 0, h: [-.34, .74, .36], d: [.1, -.36, .9], o: [.24, .7, .36], oc: .6 }); A(2.6, S.wood, { p: [-.02, .52, -.1], ln: 13, y: -4, tw: 0, h: [-.34, .7, .32], d: [.16, -.32, .9], o: [.36, 1.38, .42], oc: 1 }); A(4.2, S.wood, { p: [-.02, .52, -.1], ln: 12, y: -4, tw: 0, h: [-.34, .7, .32], d: [.16, -.32, .9], o: [.36, 1.4, .42], oc: 1 }); } },
  dies: { name: 'Falls and dies', len: 4.2, run: (A) => { const k = { R: [-.16, -.4, -8, 0, 58], L: [.16, -.4, 8, 0, 58] }; A(.2, S.wood, KNOCKED); A(.6, S.wood, { ...KNOCKED, p: [0, .84, -.14], ln: 6, h: [-.36, 1.1, .3], d: [0, -.3, .95], o: [.1, 1.12, .24], oc: .5, R: [-.16, -.2, -10] }); A(1.05, S.earth, { p: [0, .6, -.06], ln: 24, h: [-.12, .92, .52], d: [.0, -.5, .85], two: 0, o: [-.02, 1.1, .3], oc: .4, ...k }); A(1.6, S.earth, { p: [0, .5, -.12], ln: 34, h: [-.06, 1.0, .4], d: [.1, -.79, .6], two: 1 }); A(2.6, S.earth, { p: [0, .49, -.13], ln: 40, h: [-.06, .99, .4], d: [.1, -.79, .6], two: 1 }); A(3.4, S.earth, { p: [0, .46, -.14], ln: 58, sd: 5, h: [-.06, .97, .41], d: [.1, -.77, .62], two: 1 }); A(4.2, S.earth, { p: [0, .455, -.14], ln: 60, sd: 5, h: [-.06, .97, .41], d: [.1, -.77, .62], two: 1 }); } },
  wins: { name: 'Wins', len: 4.2, run: (A) => { A(.3, S.metal, { h: [-.12, 1.34, .56], d: [.05, .3, .95] }); A(.6, S.metal, { f: at(.2), ...ALL }); A(1.0, S.metal, { h: [-.12, 1.28, .54], d: [.08, -.1, .98] }); A(2.0, S.metal, { h: [-.12, 1.27, .54], d: [.08, -.11, .98] }); A(2.6, S.salute, { h: [-.08, 1.42, .24], ...ALL }); A(3.2, S.salute, { h: [-.08, 1.42, .24], ln: 5 }); A(4.2, S.salute, { h: [-.26, .98, .14], d: [-.2, -.74, .62] }); } },
};
// puts a row of moves together. row: { move, school, k (time of the contact, for a parry), hit (0, 1 light, 2 heavy) }
export function chain(row, { tired = 0, home, start = [0, 0, 0] } = {}) {
  const keys = [], marks = [], jolts = [], roots = []; let t0 = 0, root = start, school = row[0].school; const D = Math.PI / 180;
  const put = ([x, z, r]) => { const a = root[2] * D; return [root[0] + x * Math.cos(a) + z * Math.sin(a), root[1] - x * Math.sin(a) + z * Math.cos(a), root[2] + r]; };
  row.forEach((m, i) => {
    const M = MOVES[m.move] ?? EXTRA[m.move], len = M.len ?? LEN; let f = [0, 0, 0], last = 0, b0 = m.move == 'greet' ? S.salute : S[school];
    const A = (t, base, o = {}) => { if (o.f) f = o.f; last = t; A.last = [base, o]; const s = { ...base, ...o }, g = put(f); keys.push({ t: t0 + t, s, f: g, R: o.R === undefined ? null : o.R || base.R, L: o.L === undefined ? null : o.L || base.L, hit: o.hit, st: o.st }); }; A.t = () => last;
    if (!i) A(0, b0, { ...ALL }); M.run(A, school, m.k ?? (M.timed ? STRONG : undefined), m);
    const hit = typeof M.hit == 'function' ? M.hit(m.k ?? STRONG) : M.hit, w = M.hurt ? hit + (M.hurt == 1 ? 0 : M.hurt) : hit === undefined ? QUICK : hit + .12;
    const k = m.hit ?? (M.hurt ? 1 : 0); if (k) jolts.push({ t: t0 + w, k, side: i % 2 ? 1 : -1 });
    roots.push([t0, root]); marks.push({ t: t0, len, move: m.move, school, name: M.name, hit: hit === undefined ? null : t0 + hit, to: next(school, M.to ?? 0), surge: m.surge, sign: M.sign ? t0 + M.sign(school, m.k ?? STRONG) : null });
    root = put(f); school = next(school, M.to ?? 0); t0 += len; });
  roots.push([t0, root]);
  if (home) { const end = row[0].school, b = S[end]; keys.push({ t: t0 + .35, s: mix(S[school], b, .3), f: root }); if (school != end) keys.at(-1).s = { ...keys.at(-1).s, ...hand(school, end), two: 0 }; const p = (t, o) => keys.push({ t: t0 + t, s: { ...b, ...o }, f: [0, 0, 0], R: null, L: null }); p(.7, school != end ? { ...hand(school, end), two: 0 } : {}); keys.at(-1).R = b.R; p(1.1, {}); keys.at(-1).L = b.L; p(1.5, {}); marks.push({ t: t0, len: 1.5, move: 'home' }); t0 += 1.5; roots.push([t0, [0, 0, 0]]); }
  const look = (t) => { let i = 0; while (i < roots.length - 2 && t > roots[i + 1][0]) i++; const [a, p] = roots[i], [b, q] = roots[i + 1] ?? [a + 1, p], u = Math.max(0, Math.min(1, (t - a) / (b - a))), x = p.map((v, j) => v + (q[j] - v) * u), r = x[2] * D; return new T.Vector3(x[0] + Math.sin(r) * 2.4, 1.36, x[1] + Math.cos(r) * 2.4); };
  return { A: keys, kind: row[0].school, contacts: [], marks, jolts, tired, look, loss: 1e9, end: t0, roots };
}
export const film = (row, o) => { const S0 = { ...chain(row, o), from: o?.from }, F = bake(S0); F.roots = S0.roots; return F; };

// ---------- from the script of a duel (world/scripts/war/duel.mjs) to a movement: one fighter, one exchange
// me and enemy: { stance (0 to 4), hit }, mine and comes: { kind, to, surge }, result: what "meets" of that script returns
export function moveFor(me, mine, enemy, comes, result, hurt) {
  const loses = (enemy.stance + 2) % 5 == me.stance, hit = hurt == 'heavy' ? 2 : hurt ? 1 : 0, school = CIRCLE[me.stance], o = { school, ...(hit && { hit }), ...(mine.surge && { surge: 1 }) }, by = comes.kind;
  if (mine.kind == 'nothing') return { move: 'fails', ...o };
  if (mine.kind == 'step') return { move: { 1: 'forward', 2: 'forced', 3: 'clean', 4: 'backward' }[mine.to], ...o };
  if (mine.kind == 'quick') return { move: by == 'strong' && loses ? 'quickBroken' : 'quick', ...o };
  if (mine.kind == 'strong') return { move: result.reaches ? 'strong' : by == 'quick' ? 'strongStopped' : by == 'parry' ? 'strongAnswered' : 'strongBroken', ...o };
  if (by == 'quick') return { move: 'parry', k: QUICK, ...o }; if (by != 'strong') return { move: 'parryNothing', k: QUICK, ...o };
  return { move: result.answers ? 'parry' : loses && !(mine.surge && !comes.surge) ? 'broken' : 'parryPushed', k: STRONG, ...o };
}
