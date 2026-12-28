// Rough 2D drawings of the armor of the knights. Each part is a function that returns SVG text.
// Paths use only absolute M L C Q Z, so that mir() can mirror them and the light stays on the left.
let n = 0;
const INK = '#1b1713';
const mir = d => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${-x},${y}`);
export const MAT = { // light, middle, dark
  metal: ['#eef2f3', '#aab3b8', '#69747b'], old: ['#c9c6bd', '#8f908b', '#5b5c59'],
  linen: ['#eadfc2', '#cdbb92', '#9a875f'], pale: ['#f3ecd9', '#dfd3b6', '#ae9e79'],
  skin: ['#a8734a', '#7a4e31', '#4a2d1b'], dark: ['#6d5140', '#49352a', '#2a1d17'],
  cloth: ['#8f8574', '#6d6455', '#463f35'], shade: ['#4d463c', '#37312a', '#221e19'],
};
const mix = (c, t, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.substr(i, 2), 16) * (1 - k) + parseInt(t.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
const mat = m => MAT[m] || [mix(m, '#ffffff', .22), m, mix(m, '#000000', .38)];
// one shape: dark plane on the right and below, light plane on the left, ink line, optional marks inside
export function S(d, m, inside = '', w = 2.6) {
  const [l, c, k] = mat(m), id = 'c' + n++, metal = m === 'metal' || m === 'old';
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${k}"/><path d="${d}" fill="${c}" transform="translate(-7 -4)"/>` +
    (metal ? `<path d="${d}" fill="${l}" transform="translate(-19 -5)" opacity=".85"/>` : `<path d="${d}" fill="${l}" transform="translate(-22 -7)" opacity=".45"/>`) +
    `${inside}</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
}
const L = (d, w = 1.4, c = INK, o = .75) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const both = (f, ...a) => f(1, ...a) + f(-1, ...a);
const P = (s, d) => s > 0 ? d : mir(d); // s = 1: sword side (left on the page)

// ---------- signs of the orders ----------
export const ORDERS = {
  Severast: { a: '#a3202a', b: '#dfc58c' }, Luctarond: { a: '#d8b878', b: '#17603f' }, Belisond: { a: '#a3202a', b: '#ece3cc', c: '#26221f' },
  Tessalorn: { a: '#b4b8ba', b: '#201d1b' }, Galbrond: { a: '#0f6142', b: '#f0ebdd' }, Quintavorn: { a: '#6d1f30', b: '#5b9ccb' },
  Ambrast: { a: '#1b376b', b: '#f3efe4' }, Nagarast: { a: '#2a2826', b: '#a9adb1' },
};
export function sign(o, x, y, s, one) { // s = half height
  const b = one || ORDERS[o].b, t = `translate(${x} ${y}) scale(${s / 50})`, e = `stroke="${INK}" stroke-width="${70 / s}" stroke-linejoin="round"`;
  const half = 'M0,-50 L-12,-21 L-43,-25 L-24,0 L-43,25 L-12,21 L0,50 Z';
  const q = {
    Severast: `<path d="${half}" fill="${b}" ${e}/>`, Nagarast: `<path d="${mir(half)}" fill="${b}" ${e}/>`,
    Ambrast: `<path d="M0,-50 Q6,-8 42,0 Q6,8 0,50 Q-6,8 -42,0 Q-6,-8 0,-50Z" fill="${b}" ${e}/>`,
    Galbrond: [[0, -22], [-20, 13], [20, 13]].map(([a, c]) => `<circle cx="${a}" cy="${c}" r="21" fill="none" stroke="${INK}" stroke-width="12"/><circle cx="${a}" cy="${c}" r="21" fill="none" stroke="${b}" stroke-width="7.5"/>`).join(''),
    Luctarond: `<g fill="${b}" ${e}><path fill-rule="evenodd" d="M0,-52 C26,-52 26,-14 5,-13 L5,48 L-5,48 L-5,-13 C-26,-14 -26,-52 0,-52Z M0,-42 C-12,-42 -12,-24 0,-24 C12,-24 12,-42 0,-42Z"/><path d="M5,20 L22,20 L22,29 L13,29 L13,36 L22,36 L22,45 L5,45Z"/></g>`,
    Tessalorn: `<g fill="${b}" ${e}><path d="M-5,-24 L6,-24 L7,50 L-6,50Z"/><path d="M-22,-50 L26,-50 L26,-25 L-22,-25 L-34,-33Z"/></g>`,
    Belisond: `<path d="M-44,-20 L44,-20 L44,22 L32,22 Q0,-22 -32,22 L-44,22Z" fill="${b}" ${e}/>`,
    Quintavorn: `<g ${e}><path d="M-32,-40 L0,-40 L0,0 L-32,0Z M0,0 L32,0 L32,40 L0,40Z" fill="${one || ORDERS[o].a}"/><path d="M0,-40 L32,-40 L32,0 L0,0Z M-32,0 L0,0 L0,40 L-32,40Z" fill="${one ? 'none' : b}"/></g>`,
  }[o];
  return `<g transform="${t}">${q}</g>`;
}
// a painted or woven surface: color of the order over the whole shape, the sign at x,y
export function field(o, d, x, y, s, extra = '') {
  const c = ORDERS[o]; let inside = '';
  if (o === 'Belisond') inside = `<path d="M-200,${y - s * .1} H200 V700 H-200Z" fill="${c.c}"/><path d="M-200,${y - s * .4} H200 V${y + s * .45} H${x + s * .62} Q${x},${y - s * .45} ${x - s * .62},${y + s * .45} H-200Z" fill="${c.b}" stroke="${INK}" stroke-width="1.4"/>`;
  else if (o === 'Quintavorn') inside = `<path d="M${x},-100 H200 V${y} H-200 V700 H${x}Z" fill="${c.b}"/>`;
  else inside = sign(o, x, y, s);
  return S(d, c.a, inside + extra);
}

// ---------- textures ----------
const grid = (x0, x1, y0, y1, dx, dy, f) => { let r = ''; for (let j = 0, y = y0; y < y1; y += dy, j++) for (let x = x0 + (j % 2 ? dx / 2 : 0); x < x1; x += dx) r += f(x, y); return r; };
const plates = grid(-80, 80, 78, 350, 13, 14, (x, y) => `<path d="M${x},${y} h10 v11 h-10Z" fill="${x < -12 ? '#dfe4e5' : x < 22 ? '#aab3b8' : '#77828a'}" stroke="${INK}" stroke-width="1"/>`);
const scales = grid(-90, 90, 78, 380, 15, 11, (x, y) => `<path d="M${x},${y} h14 v7 Q${x + 7},${y + 19} ${x},${y + 7}Z" fill="${x < -15 ? '#9a6a45' : x < 20 ? '#744a2f' : '#50321f'}" stroke="${INK}" stroke-width="1.1"/>`);
const quilt = L([-52, -39, -26, -13, 0, 13, 26, 39, 52].map(x => `M${x * .7},80 L${x * .66},190 Q${x},250 ${x * 1.35},380`).join(' '), 1.3, '#6b5a3a', .8);
const folds = L('M-26,200 Q-34,260 -46,330 M-10,205 Q-14,270 -18,330 M14,205 Q18,270 24,335 M28,200 Q38,260 50,328', 1.5, '#4d4128', .7);

// ---------- parts ----------
const mane = c => S('M-20,8 Q-46,30 -44,84 Q-52,108 -40,128 L-20,118 L20,118 L42,130 Q52,104 43,80 Q46,28 20,8Z', c, L('M-30,40 Q-38,80 -34,120 M30,40 Q38,80 34,120 M-24,60 L-26,112 M25,60 L26,112', 1.6));
const thigh = (s, m) => S(P(s, 'M-42,222 L-3,232 Q-3,284 -16,340 L-50,340 Q-60,284 -42,222Z'), m);
const shin = (s, m) => S(P(s, 'M-52,334 L-15,334 Q-12,384 -25,454 L-53,454 Q-64,390 -52,334Z'), m);
const wraps = s => S(P(s, 'M-52,334 L-15,334 Q-12,384 -25,454 L-53,454 Q-64,390 -52,334Z'), 'linen', L([345, 362, 379, 396, 413, 430, 447].map(y => P(s, `M-66,${y + 7} Q-36,${y + 10} -8,${y - 8}`)).join(' '), 1.8, '#54452b'));
const boot = (s, m = 'skin') => S(P(s, 'M-57,376 Q-36,384 -15,376 L-24,452 Q-20,470 -26,484 Q-50,494 -74,484 Q-72,468 -56,450 Q-62,410 -57,376Z'), m, L(P(s, 'M-60,392 Q-36,400 -14,392 M-56,450 Q-40,458 -24,452 M-72,476 L-26,476'), 1.6));
const greave = s => S(P(s, 'M-56,352 Q-36,346 -14,352 Q-14,400 -25,446 L-54,446 Q-64,400 -56,352Z'), 'metal', L(P(s, 'M-36,350 L-40,444 M-59,430 L-24,430'), 1.5));
const sabaton = s => S(P(s, 'M-55,442 L-24,442 Q-19,466 -26,484 Q-50,494 -76,484 Q-72,464 -55,442Z'), 'metal', L(P(s, 'M-62,452 L-23,452 M-68,462 L-22,462 M-73,472 L-23,472')));
const knee = (s, m = 'metal') => S(P(s, 'M-57,330 Q-36,312 -12,330 L-16,350 L-34,364 L-54,352Z'), m, L(P(s, 'M-36,318 L-35,362 M-56,344 L-14,342')));
const cuisse = s => S(P(s, 'M-53,250 Q-28,256 -5,250 Q-6,292 -15,334 L-52,334 Q-60,292 -53,250Z'), 'metal', L(P(s, 'M-32,254 L-34,332')));
const upper = (s, m) => S(P(s, 'M-40,90 Q-66,86 -75,112 L-95,176 L-69,187 L-46,136Z'), m, m === 'linen' || m === 'pale' ? L(P(s, 'M-60,100 L-84,178 M-52,120 L-76,184'), 1.3, '#6b5a3a') : m === 'metal' ? L(P(s, 'M-87,150 L-58,158 M-91,162 L-63,170')) : '');
const fore = (s, m) => S(P(s, 'M-96,172 Q-106,200 -105,242 L-83,246 Q-71,212 -68,184Z'), m, m === 'metal' ? L(P(s, 'M-88,180 L-95,242 M-104,230 L-82,234')) : m === 'skin' ? L(P(s, 'M-102,196 L-74,204 M-104,212 L-77,219 M-105,228 L-81,234'), 2) : '');
const elbow = s => S(P(s, 'M-99,164 Q-86,156 -66,172 L-64,190 L-82,198 L-101,186Z'), 'metal', L(P(s, 'M-84,162 L-82,196')));
const glove = (s, m = 'skin') => S(P(s, 'M-108,236 L-80,241 Q-76,262 -85,276 Q-98,283 -107,273 Q-112,256 -108,236Z'), m, L(P(s, 'M-107,247 L-79,251 M-106,262 L-95,264 M-105,269 L-94,271')));
const shoulderBig = (s, m = 'metal', paint = '') => S(P(s, 'M-68,126 Q-98,130 -99,160 L-72,168 Q-60,150 -52,138Z'), m) + S(P(s, 'M-58,112 Q-94,108 -99,142 L-70,154 Q-54,138 -46,128Z'), m) +
  (paint || S(P(s, 'M-34,78 Q-60,58 -88,78 Q-102,98 -96,128 Q-68,132 -42,112Z'), m, L(P(s, 'M-40,84 Q-64,68 -84,84 Q-93,100 -89,122'), 1.6)));
const shoulderSmall = (s, m = 'metal') => S(P(s, 'M-60,112 Q-86,112 -90,136 L-66,144 Q-54,132 -48,122Z'), m) + S(P(s, 'M-36,84 Q-60,74 -80,92 Q-90,106 -86,124 Q-62,126 -44,112Z'), m, m === 'skin' ? L(P(s, 'M-44,90 Q-64,84 -78,98'), 1.6, '#d8c08a') : '');
const breastD = 'M-22,82 Q0,96 22,82 L42,90 Q39,112 50,134 Q48,172 35,194 Q0,206 -35,194 Q-48,172 -50,134 Q-39,112 -42,90Z';
const breast = (o, m = 'metal') => S(breastD, m, L('M0,94 L0,200', 1.6) + (o ? sign(o, 0, 140, 30) : ''));
const torso = (m, inside = '') => S('M-24,76 L24,76 L50,92 Q46,140 40,200 L-40,200 Q-46,140 -50,92Z', m, inside);
const collar = (m = 'metal') => S('M-23,62 L23,62 L30,86 Q0,102 -30,86Z', m, L('M-26,76 Q0,88 26,76'));
const scarf = c => S('M-30,62 Q0,52 30,62 L40,88 Q0,112 -40,88Z', c, L('M-32,72 Q0,92 34,70 M-34,84 Q2,104 30,82', 1.6)) + S('M12,92 L32,88 L42,160 L34,154 L28,166 L20,152 L14,158Z', c, L('M22,96 L30,150', 1.5));
const skirt = (m, inside, low = 330, wide = 62) => S(`M-38,186 L38,186 Q50,240 ${wide},${low} Q0,${low + 20} -${wide},${low} Q-50,240 -38,186Z`, m, inside);
const split = (m, low, edge) => both(s => S(P(s, `M-38,186 L-8,186 Q-6,260 -20,${low - 10} L-46,${low + 12} L-84,${low - 4} Q-62,260 -38,186Z`), m, L(P(s, `M-26,200 Q-34,280 -48,${low} M-34,200 Q-50,280 -66,${low}`), 1.6) + (edge ? `<path d="${P(s, `M-8,186 Q-6,260 -20,${low - 10} L-46,${low + 12} L-84,${low - 4}`)}" fill="none" stroke="${edge}" stroke-width="13"/>` : '')));
const hips = (m = 'metal') => both(s => S(P(s, 'M-40,232 L-10,240 Q-12,268 -26,284 L-60,270 Q-54,248 -40,232Z'), m)) + both(s => S(P(s, 'M-38,198 L-9,204 Q-9,232 -20,248 L-56,238 Q-50,216 -38,198Z'), m));
const belt = (bag, two) => S('M-39,186 Q0,198 39,186 L41,202 Q0,214 -41,202Z', 'dark', '') + S('M-9,190 L9,190 L9,210 L-9,210Z', 'old', '', 2) +
  (two ? S('M-41,200 Q0,238 45,214 L47,224 Q0,252 -44,212Z', 'skin') : '') + (bag ? S('M27,208 L55,204 L60,240 L31,244Z', 'skin', L('M29,220 Q44,232 57,216', 2)) : '');
const front = (o, low = 352, w = 19, at = 290, s = 21) => field(o, `M-${w - 3},206 L${w - 3},206 L${w + 3},${low - 22} L0,${low} L-${w + 3},${low - 22}Z`, 0, at, s);
const face = `<g>${S('M-19,16 L19,16 L18,48 Q10,66 0,68 Q-10,66 -18,48Z', '#b98560', '', 2.2)}${L('M-12,36 L-4,37 M4,37 L12,36 M0,38 L-3,50 L1,51 M-5,58 L5,58', 1.8)}</g>`;
export const HELMS = {
  visor: S('M-25,34 Q-28,2 0,-6 Q28,2 25,34 L22,60 Q0,76 -22,60Z', 'metal', L('M0,-6 L0,72', 1.8)) + S('M-27,28 L0,20 L27,28 L22,58 L0,74 L-22,58Z', 'metal', L('M0,20 L0,74 M9,48 l0,8 M14,47 l0,8 M-9,48 l0,8 M-14,47 l0,8', 1.8)) + `<path d="M-22,34 L-3,31 L-3,36 L-21,40Z M22,34 L3,31 L3,36 L21,40Z" fill="${INK}"/>`,
  bucket: S('M-25,6 Q0,-8 25,6 L27,60 L0,76 L-27,60Z', 'metal', L('M-27,20 L27,20', 1.6)) + S('M-28,24 L28,24 L28,40 L4,40 L4,74 L-4,74 L-4,40 L-28,40Z', 'old', '', 1.8) + `<path d="M-23,29 L-4,29 L-4,34 L-23,34Z M23,29 L4,29 L4,34 L23,34Z" fill="${INK}"/>` + L('M-16,46 l0,1 M-11,46 l0,1 M-16,53 l0,1 M-11,53 l0,1 M16,46 l0,1 M11,46 l0,1 M16,53 l0,1 M11,53 l0,1', 3),
  open: face + S('M-26,34 Q-27,8 0,-12 Q27,8 26,34 L24,58 L12,64 L13,36 L4,30 L3,50 L-3,50 L-4,30 L-13,36 L-12,64 L-24,58Z', 'metal', L('M0,-12 L0,30', 1.6)),
  hat: face + S('M-22,18 Q-20,-10 0,-12 Q20,-10 22,18Z', 'metal', L('M0,-12 L0,18')) + S('M-48,24 Q-20,8 0,8 Q20,8 48,24 Q0,32 -48,24Z', 'metal'),
  skin: face + S('M-26,34 Q-27,-2 0,-8 Q27,-2 26,34 L25,64 L13,58 L14,30 Q0,22 -14,30 L-13,58 L-25,64Z', 'skin') + S('M-26,22 Q0,8 26,22 L26,31 Q0,17 -26,31Z', 'metal', '', 2) + S('M-4,-9 L4,-9 L4,16 L-4,16Z', 'metal', '', 2),
  mask: face + S('M-26,40 Q-28,2 0,-8 Q28,2 26,40 L18,44 L4,40 L0,52 L-4,40 L-18,44Z', 'metal', L('M0,-8 L0,50 M-26,20 Q0,8 26,20', 1.6)) + `<path d="M-17,32 L-5,34 L-7,39 L-16,38Z M17,32 L5,34 L7,39 L16,38Z" fill="${INK}"/>`,
};
const crest = (o, plume) => `<g>${plume ? both(s => S(P(s, 'M-2,-4 Q-26,-22 -20,-58 Q-6,-46 0,-10Z'), ORDERS[o].b)) + S('M-3,-4 Q-14,-40 0,-70 Q14,-40 3,-4Z', ORDERS[o].a) : S('M-3,-4 L3,-4 L3,-20 L-3,-20Z', 'old', '', 2) + `<circle cx="0" cy="-42" r="25" fill="${ORDERS[o].a}" stroke="${INK}" stroke-width="2.6"/>` + (o === 'Belisond' || o === 'Quintavorn' ? '' : sign(o, 0, -42, 18))}</g>`;
export const sword = `<g transform="rotate(9 -95 258)">${S('M-107,284 L-83,284 L-84,452 L-95,486 L-106,452Z', 'metal', L('M-95,290 L-95,466', 2.2))}${S('M-124,276 L-66,276 L-70,287 L-120,287Z', 'old')}${S('M-99,216 L-91,216 L-91,278 L-99,278Z', 'dark')}${S('M-95,202 L-86,211 L-95,220 L-104,211Z', 'old')}</g>`;
export const cape = c => S('M-52,84 Q0,70 52,84 Q86,250 112,470 L78,462 L46,476 L0,466 L-46,476 L-78,462 L-112,470 Q-86,250 -52,84Z', c, L('M-60,140 Q-80,300 -92,462 M60,140 Q80,300 92,462 M-40,300 L-52,470 M40,300 L52,470', 2.2));
const arms = (a, b, ea, g = 'skin') => sword + upper(1, a[0]) + fore(1, a[1]) + (ea[0] ? elbow(1) : '') + glove(1, a[2] || g) + upper(-1, b[0]) + fore(-1, b[1]) + (ea[1] ? elbow(-1) : '') + glove(-1, b[2] || g);
const legs = (t, low, kn) => both(thigh, t) + both(low, t) + (kn ? both(knee, kn) : '');
const bootLegs = (t, kn) => both(thigh, t) + both(shin, t) + both(boot) + (kn ? both(knee, kn) : '');

const fan = s => S(P(s, 'M-58,118 L-104,122 L-104,150 L-70,160 L-48,132Z'), 'metal') + S(P(s, 'M-46,104 L-112,84 L-116,122 L-74,136 L-42,120Z'), 'metal') + S(P(s, 'M-26,88 L-52,42 L-108,48 L-120,88 L-78,112 L-40,110Z'), 'metal', L(P(s, 'M-34,94 L-60,52 M-46,100 L-88,56 M-60,104 L-108,66'), 1.6));
const strips = o => [[-56, 24, 336], [-34, 22, 366], [16, 22, 352], [38, 24, 374]].map(([x, w, y], i) => S(`M${x * .62},190 L${x * .62 + w * .8},190 L${x + w + 4},${y - 18} L${x + w * .7},${y - 34} L${x + w * .5},${y} L${x + w * .25},${y - 26} L${x - 5},${y - 10}Z`, ORDERS[o][i % 2 ? 'b' : 'a'], L(`M${x * .62 + 8},200 L${x + 8},${y - 40}`))).join('');

// ---------- whole knights. k = { o: order, h: helmet, hair, signs: [places] } ----------
const has = (k, p) => (k.signs || ['front']).includes(p);
const paintShoulder = k => has(k, 'shoulder') ? field(k.o, 'M-34,78 Q-60,58 -88,78 Q-102,98 -96,128 Q-68,132 -42,112Z', -70, 97, 15) : '';
const head = k => HELMS[k.h] + (has(k, 'crest') ? crest(k.o) : '') + (k.plume ? crest(k.o, 1) : '');
const FULL = {
  A: k => mane(k.hair) + bootLegs('cloth', 'metal') + skirt('linen', quilt) + arms(['linen', 'metal'], ['linen', 'skin'], [1, 0]) + torso('linen', quilt) +
    breast(has(k, 'chest') && k.o) + (has(k, 'front') ? front(k.o) : '') + belt(1, 1) + shoulderSmall(-1, 'skin') + shoulderBig(1, 'metal', paintShoulder(k)) + (has(k, 'scarf') ? scarf(ORDERS[k.o].a) : collar('skin')) + head(k),
  B: k => mane(k.hair) + legs('cloth', wraps) + both(boot) + skirt('linen', plates, 318, 60) + arms(['linen', 'skin'], ['linen', 'skin'], [0, 0]) + torso('linen', plates) +
    (has(k, 'front') ? front(k.o, 340, 18, 280, 20) : '') + belt(0, 0) + both(shoulderSmall, 'skin') + collar('skin') + head(k),
  C: k => mane(k.hair) + legs('cloth', wraps, 'skin') + both(boot, 'dark') + skirt('pale', folds, 300, 56) + hips('skin') + arms(['pale', 'skin'], ['pale', 'skin'], [0, 0], 'dark') + torso('skin', scales) +
    belt(1, 0) + (has(k, 'front') ? front(k.o, 318, 16, 268, 18) : '') + both(shoulderSmall, 'metal') + scarf(ORDERS[k.o].a) + head(k),
  D: k => mane(k.hair) + bootLegs('cloth', 'metal') + split('pale', 372) + arms(['metal', 'metal', 'metal'], ['pale', 'linen'], [1, 0]) + torso('dark', L('M-34,150 L34,150 M-34,166 L34,166 M-34,182 L34,182', 2, '#a8734a')) +
    S('M-22,82 Q0,96 22,82 L42,90 Q39,112 50,134 Q28,160 0,166 Q-28,160 -50,134 Q-39,112 -42,90Z', 'metal', L('M0,94 L0,164') + (has(k, 'chest') ? sign(k.o, 0, 126, 26) : '')) + (has(k, 'front') ? front(k.o) : '') + belt(0, 1) + shoulderBig(1) + S('M34,82 Q62,150 20,196 L10,192 Q46,140 22,86Z', 'skin') + collar('metal') + head(k),
  E: k => mane(k.hair) + legs('cloth', greave, 'metal') + both(boot, 'dark') + both(greave) + split(ORDERS[k.o].a, 424, ORDERS[k.o].b) + arms(['pale', 'metal'], ['pale', 'metal'], [0, 0]) + torso(ORDERS[k.o].a, L('M0,90 L0,190', 9, ORDERS[k.o].b, 1)) +
    belt(1, 1) + both(shoulderBig) + collar('metal') + sign(k.o, 0, 132, 25) + head(k),
  F: k => mane(k.hair) + bootLegs('cloth', 'metal') + both(greave) + skirt('linen', quilt, 300, 54) + strips(k.o) + arms(['linen', 'metal'], ['linen', 'skin'], [1, 0]) + torso('linen', quilt) +
    breast() + field(k.o, 'M0,112 L25,128 L22,160 L0,180 L-22,160 L-25,128Z', 0, 146, 20) + front(k.o, 372, 22, 300, 23) + belt(1, 1) + shoulderSmall(-1) + fan(1) + collar() + head(k),
  recruit: k => mane(k.hair) + legs('cloth', wraps) + both(boot) + skirt('linen', quilt, 318, 58) + arms(['linen', 'skin'], ['linen', 'skin'], [0, 0]) + torso('linen', quilt) +
    S('M-36,96 L36,96 L38,184 L-38,184Z', 'skin', L('M-38,118 L38,118 M-38,140 L38,140 M-38,162 L38,162', 2.2)) + belt(1, 0) + S('M-84,118 L-56,126 L-60,144 L-90,136Z', ORDERS[k.o].a) + collar('linen') + head(k),
  bearer: k => mane(k.hair) + legs('cloth', shin, '') + both(boot) + both(greave) + both(cuisse) + both(knee) + skirt('linen', quilt, 292, 55) + hips() + arms(['linen', 'metal', 'metal'], ['linen', 'metal'], [1, 1]) + torso('linen', quilt) +
    breast() + belt(0, 1) + front(k.o, 330, 18, 276, 20) + shoulderSmall(-1) + shoulderBig(1, 'metal', paintShoulder(k)) + collar() + head(k),
  leader: k => (k.cape ? cape(ORDERS[k.o].a) : '') + mane(k.hair) + legs('shade', shin, '') + both(greave) + both(cuisse) + both(sabaton) + both(knee) + skirt('shade', '', 262, 48) + hips() + arms(['metal', 'metal', 'metal'], ['metal', 'metal', 'metal'], [1, 1]) +
    breast(k.o) + S('M-39,186 Q0,198 39,186 L42,206 Q0,218 -42,206Z', 'metal') + front(k.o, 318, 17, 268, 18) + shoulderBig(-1) + shoulderBig(1, 'metal', paintShoulder(k)) + collar() + head(k),
};
export function knight(kind, k, box = '-150 -80 300 580') {
  k = { o: 'Severast', h: 'visor', hair: '#6b3a22', ...k };
  return `<svg viewBox="${box}" role="img" aria-label="${k.label || kind}"><ellipse cx="0" cy="484" rx="104" ry="10" fill="#000" opacity=".2"/>${FULL[kind](k)}</svg>`;
}
export const helm = (h, o, c) => `<svg viewBox="-62 -${c ? 74 : 24} 124 ${c ? 180 : 130}" role="img" aria-label="${h}">${mane('#6b3a22')}${collar('skin')}${HELMS[h]}</svg>`;
