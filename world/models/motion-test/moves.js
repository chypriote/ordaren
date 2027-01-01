// The four movements of the test, as poses of the skeleton (skeleton.js).
// hips: shift of the pelvis. yaw, tw, ln: turn of the body, turn of the chest, lean. R, L: a foot as [x, z, turn, lift, pitch] from where it stands.
// grip: where the sword hand is. blade: where the sword points. free: where the other wrist is.
const clamp = (x) => Math.max(0, Math.min(1, x)), smooth = (x) => x * x * (3 - 2 * x);
const rest = { hips: [0, -.012, 0], yaw: 0, tw: 0, ln: 1, R: [-.02, 0, -8, 0, 0], L: [.02, 0, 8, 0, 0], grip: [-.36, .74, .09], blade: [-.1, -.42, .9], free: [.33, .86, .06] };

const CYCLE = 1.2;
const foot = (x, u) => { const air = u > .6, k = air ? (u - .6) / .4 : u / .6, z = air ? -.2 + .4 * smooth(k) : .2 - .4 * k; return [x, z, 0, air ? .09 * Math.sin(Math.PI * k) : 0, air ? 20 * (1 - k) - 10 * k : 0]; };
export const walk = (armed) => (t) => {
  const u = (t / CYCLE) % 1, w = Math.sin(u * 2 * Math.PI);
  return { ...rest, hips: [.012 * w, -.035 + .016 * Math.cos(u * 4 * Math.PI), 0], yaw: 3 * w, tw: -8 * w, ln: 4, R: foot(0, u), L: foot(0, (u + .5) % 1),
    grip: armed ? [-.36, .75, .08 + .1 * w] : [-.29, .83, .04 + .17 * w], free: [.29, .83, .04 - .17 * w] };
};
export const stand = (armed) => (t) => {
  const b = Math.sin(t * 1.9);
  return { ...rest, hips: [0, -.012 + .004 * b, 0], tw: 2 * Math.sin(t * .6), ln: 1 + .6 * b, grip: armed ? [-.36, .74 + .005 * b, .09] : [-.29, .825 + .005 * b, .04], free: armed ? [.33, .86 + .006 * b, .06] : [.29, .825 + .005 * b, .04] };
};

// smooth curves through the keys; each key takes from the one before what it does not name
function keys(list) {
  let last = guard; const k = list.map(([t, o]) => [t, last = { ...last, ...o }]), n = k.length;
  const at = (t) => {
    let i = 0; while (i < n - 2 && t > k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0], u = clamp((t - k[i][0]) / h), u2 = u * u, u3 = u2 * u;
    const mix = (get) => { const a = get(k[i][1]), b = get(k[i + 1][1]), m = (j) => j && j < n - 1 ? (get(k[j + 1][1]) - get(k[j - 1][1])) / (k[j + 1][0] - k[j - 1][0]) : 0; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * b + (u3 - u2) * h * m(i + 1); };
    return Object.fromEntries(Object.entries(guard).map(([name, v]) => [name, Array.isArray(v) ? v.map((_, j) => mix((s) => s[name][j])) : mix((s) => s[name])]));
  };
  return Object.assign(at, { len: k[n - 1][0] });
}
const guard = { hips: [0, -.07, 0], yaw: -12, tw: 0, ln: 4, R: [-.06, -.16, -30, 0, 0], L: [.04, .14, 0, 0, 0], grip: [-.34, 1.02, .38], blade: [.12, .72, .68], free: [.4, .96, .14] };
export const cut = keys([[0, {}], [.45, { tw: -24, ln: -3, grip: [-.4, 1.46, .18], blade: [-.35, .8, -.5], free: [.42, 1.04, .22] }],
  [.72, { tw: 12, ln: 12, hips: [0, -.1, .1], L: [.05, .3, 0, 0, 0], grip: [-.24, 1.14, .6], blade: [.2, .12, 1] }],
  [.95, { tw: 28, ln: 14, grip: [-.1, .9, .54], blade: [.72, -.5, .48], free: [.42, .94, -.02] }], [1.25, {}], [1.9, guard]]);
export const parry = keys([[0, {}], [.42, { tw: -6, ln: -2, grip: [-.42, 1.34, .42], blade: [.9, .42, .14], free: [.43, 1.04, .2] }],
  [.68, { ln: -8, hips: [0, -.09, -.06], grip: [-.4, 1.3, .4] }], [.95, { tw: -14, ln: 2, grip: [-.42, 1.18, .3], blade: [.35, .45, .82] }],
  [1.2, { tw: 18, ln: 14, hips: [0, -.11, .14], L: [.05, .36, 0, 0, 0], grip: [-.24, 1.18, .66], blade: [.04, .06, 1], free: [.42, .95, -.04] }], [1.45, {}], [2.1, guard]]);
