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

// ---------- parts ----------
const mane = c => S('M-20,8 Q-46,30 -44,84 Q-52,108 -40,128 L-20,118 L20,118 L42,130 Q52,104 43,80 Q46,28 20,8Z', c, L('M-30,40 Q-38,80 -34,120 M30,40 Q38,80 34,120 M-24,60 L-26,112 M25,60 L26,112', 1.6));
const thigh = (s, m) => S(P(s, 'M-42,222 L-3,232 Q-3,284 -16,340 L-50,340 Q-60,284 -42,222Z'), m);
const shin = (s, m) => S(P(s, 'M-52,334 L-15,334 Q-12,384 -25,454 L-53,454 Q-64,390 -52,334Z'), m);
const wraps = s => S(P(s, 'M-52,334 L-15,334 Q-12,384 -25,454 L-53,454 Q-64,390 -52,334Z'), 'linen', L([345, 362, 379, 396, 413, 430, 447].map(y => P(s, `M-66,${y + 7} Q-36,${y + 10} -8,${y - 8}`)).join(' '), 1.8, '#54452b'));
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
const collar = (m = 'metal') => S('M-23,62 L23,62 L30,86 Q0,102 -30,86Z', m, L('M-26,76 Q0,88 26,76'));
const skirt = (m, inside, low = 330, wide = 62) => S(`M-38,186 L38,186 Q50,240 ${wide},${low} Q0,${low + 20} -${wide},${low} Q-50,240 -38,186Z`, m, inside);
const hips = (m = 'metal') => both(s => S(P(s, 'M-40,232 L-10,240 Q-12,268 -26,284 L-60,270 Q-54,248 -40,232Z'), m)) + both(s => S(P(s, 'M-38,198 L-9,204 Q-9,232 -20,248 L-56,238 Q-50,216 -38,198Z'), m));
const front = (o, low = 352, w = 19, at = 290, s = 21) => field(o, `M-${w - 3},206 L${w - 3},206 L${w + 3},${low - 22} L0,${low} L-${w + 3},${low - 22}Z`, 0, at, s);
const face = `<g>${S('M-19,16 L19,16 L18,48 Q10,66 0,68 Q-10,66 -18,48Z', '#b98560', '', 2.2)}${L('M-12,36 L-4,37 M4,37 L12,36 M0,38 L-3,50 L1,51 M-5,58 L5,58', 1.8)}</g>`;
export const HELMS = {
  visor: S('M-25,34 Q-28,2 0,-6 Q28,2 25,34 L22,60 Q0,76 -22,60Z', 'metal', L('M0,-6 L0,72', 1.8)) + S('M-27,28 L0,20 L27,28 L22,58 L0,74 L-22,58Z', 'metal', L('M0,20 L0,74 M9,48 l0,8 M14,47 l0,8 M-9,48 l0,8 M-14,47 l0,8', 1.8)) + `<path d="M-22,34 L-3,31 L-3,36 L-21,40Z M22,34 L3,31 L3,36 L21,40Z" fill="${INK}"/>`,
  bucket: S('M-25,6 Q0,-8 25,6 L27,60 L0,76 L-27,60Z', 'metal', L('M-27,20 L27,20', 1.6)) + S('M-28,24 L28,24 L28,40 L4,40 L4,74 L-4,74 L-4,40 L-28,40Z', 'old', '', 1.8) + `<path d="M-23,29 L-4,29 L-4,34 L-23,34Z M23,29 L4,29 L4,34 L23,34Z" fill="${INK}"/>` + L('M-16,46 l0,1 M-11,46 l0,1 M-16,53 l0,1 M-11,53 l0,1 M16,46 l0,1 M11,46 l0,1 M16,53 l0,1 M11,53 l0,1', 3),
  open: face + S('M-26,34 Q-27,8 0,-12 Q27,8 26,34 L24,58 L12,64 L13,36 L4,30 L3,50 L-3,50 L-4,30 L-13,36 L-12,64 L-24,58Z', 'metal', L('M0,-12 L0,30', 1.6)),
  hat: face + S('M-22,18 Q-20,-10 0,-12 Q20,-10 22,18Z', 'metal', L('M0,-12 L0,18')) + S('M-48,24 Q-20,8 0,8 Q20,8 48,24 Q0,32 -48,24Z', 'metal'),
};
const crest = o => S('M-3,-4 L3,-4 L3,-20 L-3,-20Z', 'old', '', 2) + field(o, 'M-25,-42 A25,25 0 0 1 25,-42 A25,25 0 0 1 -25,-42Z', 0, -42, 17);
export const sword = `<g transform="rotate(9 -95 258)">${S('M-107,284 L-83,284 L-84,452 L-95,486 L-106,452Z', 'metal', L('M-95,290 L-95,466', 2.2))}${S('M-124,276 L-66,276 L-70,287 L-120,287Z', 'old')}${S('M-99,216 L-91,216 L-91,278 L-99,278Z', 'dark')}${S('M-95,202 L-86,211 L-95,220 L-104,211Z', 'old')}</g>`;
export const cape = c => S('M-52,84 Q0,70 52,84 Q86,250 112,470 L78,462 L46,476 L0,466 L-46,476 L-78,462 L-112,470 Q-86,250 -52,84Z', c, L('M-60,140 Q-80,300 -92,462 M60,140 Q80,300 92,462 M-40,300 L-52,470 M40,300 L52,470', 2.2));


// ---------- parts from the materials of Tranelle and the crevices ----------
Object.assign(MAT, { ivory: ['#f7f0dc', '#dccfae', '#93835f'], brown: ['#a9754a', '#7b4e2e', '#472a17'], black: ['#66616c', '#3b3841', '#1f1d23'], disc: ['#c9a27c', '#a07a58', '#5f4430'],
  robe: ['#a9664a', '#874a33', '#54291b'], wrap: ['#b9a67c', '#968359', '#5f5135'], bark: ['#7a6248', '#574330', '#33261a'], wood: ['#b98a55', '#8e6235', '#55371b'], rush: ['#cdbd7c', '#a8965a', '#6b5d33'] });
const C2 = (x, y) => `M${x - 60},${y} Q${x},${y + 13} ${x + 60},${y}`;
const bands = (y0, y1, dy) => { let r = ''; for (let y = y0; y < y1; y += dy) r += C2(0, y) + ' '; return L(r, 2.2, INK, .85) + L(r.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${x},${+y + 3.5}`), 1.6, '#fffaf0', .55); };
const robeFold = L('M-26,200 Q-36,260 -48,330 M-10,205 Q-14,270 -20,330 M14,205 Q20,270 26,335 M28,200 Q40,260 52,328', 1.8, '#3c1c11', .8);
const robe = (low = 326) => skirt('robe', robeFold, low, 60);
const foot = s => wraps(s) + S(P(s, 'M-55,446 L-24,446 Q-18,466 -25,484 Q-50,494 -75,484 Q-73,466 -55,446Z'), 'bark', L(P(s, 'M-60,456 L-22,456 M-74,476 L-24,476 M-58,447 L-40,476 M-42,447 L-60,474'), 1.4));
const chestD = 'M-24,80 Q0,92 24,80 L44,90 Q42,112 51,134 Q48,172 37,198 Q0,212 -37,198 Q-48,172 -51,134 Q-42,112 -44,90Z';
const tassets = (m, low = 268) => both(s => S(P(s, `M-41,200 L-13,204 Q-12,236 -22,${low} Q-46,${low + 4} -64,${low - 14} Q-58,226 -41,200Z`), m, L(P(s, `M-62,222 Q-36,234 -8,226 M-66,238 Q-38,250 -8,242 M-68,254 Q-40,264 -10,256`), 2)));
const disc = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${MAT.disc[1]}" stroke="${INK}" stroke-width="2.6"/><path d="M${x - r * .7},${y + r * .7} A${r},${r} 0 0 1 ${x + r * .7},${y - r * .7} L${x},${y}Z" fill="${MAT.disc[0]}" opacity=".7"/>` + [.82, .6, .38].map(k => `<circle cx="${x}" cy="${y}" r="${r * k}" fill="none" stroke="${INK}" stroke-width="1.5" opacity=".7"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * .16}" fill="${MAT.disc[0]}" stroke="${INK}" stroke-width="1.6"/>`;
const belt2 = bag => S('M-40,186 Q0,198 40,186 L42,203 Q0,215 -42,203Z', 'rush', L('M-42,195 Q0,207 42,195 M-30,188 L-24,206 M-12,192 L-6,210 M8,192 L14,210 M26,190 L32,206', 1.4)) + (bag ? S('M26,208 L54,204 L60,240 L30,244Z', 'wrap', L('M28,220 Q44,232 57,216', 2)) : '');
const drape = (o, s) => { const d = P(s, 'M-22,74 Q-60,54 -94,80 Q-112,118 -104,170 L-92,158 L-84,176 L-72,156 L-62,168 L-54,146 Q-48,108 -22,96Z'); return field(o, d, s * -78, 106, 20, L(P(s, 'M-44,72 Q-68,100 -66,162 M-88,84 Q-100,120 -96,164'), 1.8, INK, .5)); };

// ---------- the chosen body: metal bands on a vest of rushes ----------
const vest = () => skirt('rush', L([-44, -30, -16, 0, 16, 30, 44].map(x => `M${x * .8},196 L${x * 1.2},290`).join(' '), 1.5), 282, 54) + S(chestD, 'rush', L([-40, -30, -20, -10, 0, 10, 20, 30, 40].map(x => `M${x},80 L${x},212`).join(' '), 1.3));
const chestBands = () => [98, 120, 142, 164].map((y, i) => S(`M${-45 - i * 1.5},${y} Q0,${y + 13} ${45 + i * 1.5},${y} L${45 + i},${y + 12} Q0,${y + 25} ${-45 - i},${y + 12}Z`, 'metal', L(`M-36,${y + 8} l0,1 M-18,${y + 11} l0,1 M0,${y + 12} l0,1 M18,${y + 11} l0,1 M36,${y + 8} l0,1`, 4), 2)).join('');
const hipBands = () => both(s => [212, 232, 252].map(y => S(P(s, `M${-44 - (y - 212) * .25},${y} L-16,${y + 5} L-17,${y + 16} L${-46 - (y - 212) * .25},${y + 11}Z`), 'metal', '', 1.8)).join(''));
const armBands = s => upper(s, 'robe') + fore(s, 'rush') + [0, 9, 18].map(i => S(P(s, `M${-99 + i},184 L${-93 + i},186 L${-95 + i * .75},238 L${-101 + i * .75},237Z`), 'metal', '', 1.6)).join('') + glove(s, 'wrap');
const armPlate = (s, gl = 'metal') => upper(s, 'robe') + fore(s, 'metal') + elbow(s) + glove(s, gl);
const chestSign = o => field(o, 'M0,104 L25,110 L24,142 Q18,164 0,176 Q-18,164 -24,142 L-25,110Z', 0, 137, 20);
const pad = (o, s) => shoulderBig(s, 'metal', field(o, P(s, 'M-34,78 Q-60,58 -88,78 Q-102,98 -96,128 Q-68,132 -42,112Z'), s * -70, 97, 15));
const base = k => mane(k.hair) + both(thigh, 'cloth') + both(foot) + robe(312);

// ---------- whole knights. k = { o: order, h: helmet, hair, parade } ----------
const behind = k => k.parade ? cape(ORDERS[k.o].a) : '';
const head = k => HELMS[k.h] + (k.parade ? crest(k.o) : '');
const FULL = {
  recruit: k => base(k) + sword + both(s => upper(s, 'robe') + fore(s, 'wrap') + glove(s, 'wrap')) + vest() + belt2(1) + S('M-84,118 L-56,126 L-60,144 L-90,136Z', ORDERS[k.o].a) + collar('wrap') + head(k),
  knight: k => behind(k) + base(k) + sword + both(armBands) + vest() + chestBands() + hipBands() + front(k.o, 340) + belt2() + both(shoulderSmall, 'metal') + collar('wrap') + head(k),
  bearer1: k => base(k) + sword + armPlate(1, 'wrap') + armBands(-1) + vest() + hipBands() + S(breastD, 'metal', L('M0,94 L0,200')) + chestSign(k.o) + front(k.o, 340) + belt2() + shoulderSmall(-1) + shoulderBig(1) + collar('wrap') + head(k),
  bearer2: k => behind(k) + base(k) + both(greave) + both(knee) + sword + armPlate(1) + armPlate(-1, 'wrap') + vest() + hipBands() + S(breastD, 'metal', L('M0,94 L0,200')) + chestSign(k.o) + front(k.o, 340) + belt2() + shoulderBig(-1) + pad(k.o, 1) + collar() + head(k),
  bearer3: k => base(k) + both(greave) + both(cuisse) + both(knee) + sword + armPlate(1) + armPlate(-1) + skirt('rush', '', 276, 52) + tassets('metal') + S(breastD, 'metal', L('M0,94 L0,200')) + chestSign(k.o) + front(k.o, 330) + belt2() + pad(k.o, -1) + pad(k.o, 1) + collar() + head(k),
  leader: k => behind(k) + mane(k.hair) + both(thigh, 'shade') + both(shin, 'shade') + both(greave) + both(cuisse) + both(sabaton) + both(knee) + skirt('shade', '', 262, 48) + hips() + sword + both(s => upper(s, 'metal') + fore(s, 'metal') + elbow(s) + glove(s, 'metal')) +
    S(breastD, 'metal', L('M0,94 L0,200')) + S('M-39,186 Q0,198 39,186 L42,206 Q0,218 -42,206Z', 'metal') + chestSign(k.o) + front(k.o, 318, 17, 268, 18) + both(shoulderBig) + both(s => drape(k.o, s)) + collar() + head(k),
  // from behind: the cape with the sign
  back: k => both(foot) + field(k.o, 'M-52,80 Q0,66 52,80 Q86,250 108,462 L78,454 L44,470 L0,460 L-44,470 L-78,454 L-108,462 Q-86,250 -52,80Z', 0, 262, 62, L('M-44,130 Q-66,300 -80,456 M44,130 Q66,300 80,456 M-28,340 L-36,466 M28,340 L36,466', 2.2)) +
    S('M-26,30 Q-46,60 -42,110 Q-24,132 0,138 Q24,132 42,110 Q46,60 26,30Z', k.hair, L('M-28,50 Q-34,86 -28,122 M-12,50 L-12,132 M12,50 L12,132 M28,50 Q34,86 28,122', 1.6)) + S('M-26,44 Q-29,2 0,-8 Q29,2 26,44 Q0,56 -26,44Z', 'metal', L('M0,-8 L0,50', 1.8)) + crest(k.o),
};
export function knight(kind, k) {
  k = { h: 'visor', hair: '#6b3a22', ...k };
  return `<svg viewBox="-150 -80 300 580" role="img" aria-label="${kind}"><ellipse cx="0" cy="484" rx="104" ry="10" fill="#000" opacity=".2"/>${FULL[kind](k)}</svg>`;
}
