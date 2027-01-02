// Coat of arms generator. Builds arms the heraldry way, in layers:
// one fixed shield, a field, a pattern on the field, marks, and the
// symbol on top. Last step, the style: colored pencil and gouache on
// off-white paper, a thin dark outline around each shape, flat colors
// with visible grain. Symbol shapes come from the colorless symbol
// SVGs, exact, so no failed lines. You need Node.js, nothing else.
//
//   node arms/arms.mjs arms/specs/orders.json --out /tmp/arms
//
// A spec is one coat or a list of coats. See README.md.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 700, H = 880; // canvas; coats in the wiki are 350x440
const SHIELD = 'M12 10 H688 V505 C688 685 545 802 350 870 C155 802 12 685 12 505 Z';
const BORDER = 'M44 42 H656 V500 C656 655 535 762 350 828 C165 762 44 655 44 500 Z';
const SHIELD_AREA = 512842; // measured on the canvas
// A company has a banner: a straight top, long sides, and one deep notch at the bottom. Patterns are squeezed to its width.
const BANNER = 'M110 10 H590 V870 L350 560 L110 870 Z';
const BANNER_FIT = `translate(110,0) scale(${480 / 700},1)`;
const OUTLINE = '#2b2620';
// The gouache paint of a banner: uneven tone, brush strokes, paper that shows through, and edges drawn by hand.
const layer = (name, freq, seed, rgb, alpha) =>
  `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${seed}"/>` +
  `<feColorMatrix type="matrix" values="0 0 0 0 ${rgb[0]}  0 0 0 0 ${rgb[1]}  0 0 0 0 ${rgb[2]}  ${alpha}"/>` +
  `<feComposite in2="SourceGraphic" operator="in" result="${name}"/>`;
const PAINT = `<filter id="paint" color-interpolation-filters="sRGB" x="-2%" y="-2%" width="104%" height="104%">` +
  layer('dark', '0.009 0.014', 3, [0.05, 0.03, 0.02], '0.45 0 0 0 -0.2') +
  layer('light', '0.018 0.012', 11, [1, 0.97, 0.9], '0.4 0 0 0 -0.18') +
  layer('stroke', '0.35 0.04', 5, [1, 0.97, 0.9], '0.9 0 0 0 -0.43') +
  layer('paper', '0.28', 9, [0.93, 0.89, 0.82], '3 0 0 0 -2.0') +
  `<feMerge result="painted"><feMergeNode in="SourceGraphic"/><feMergeNode in="dark"/><feMergeNode in="light"/><feMergeNode in="stroke"/><feMergeNode in="paper"/></feMerge>` +
  `<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="4" result="hand"/>` +
  `<feDisplacementMap in="painted" in2="hand" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>`;
const PAPER = '#ece4d0';

// Heraldry colors from the wiki rules page, values as in the order arms.
export const PALETTE = {
  white: '#efe8d6', 'silver grey': '#c9ccd1', sand: '#e8d9a8',
  lilac: '#b8a9d9', black: '#161616', 'dark blue': '#16283f',
  'sky blue': '#7fb3d5', green: '#24382e', red: '#8e2323',
  'wine red': '#6e1423', purple: '#4a2c6d', orange: '#ff7f11',
  brown: '#5a3d24',
  // working shades used by the accepted arms
  'deep blue': '#0f3b57', 'tree green': '#2e6b3e', 'gold sand': '#c9a227',
  earth: '#6b4a2f', 'earth light': '#8a623f', 'earth lighter': '#a67c52',
  'earth lightest': '#c49a6c',
};

export function color(value) {
  if (value == null) throw new Error('missing color');
  const v = String(value).trim().toLowerCase();
  if (v.startsWith('#')) return v;
  if (PALETTE[v]) return PALETTE[v];
  throw new Error(`unknown color ${value}; use a palette name or #hex`);
}

const rect = (x, y, w, h, c) =>
  `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${c}"/>`;

// Pattern layer, drawn over the field and clipped to the shield later.
// Proportions agreed 2026-12-29: bands, layers and wave cover about a
// third of the shield; edges and cross are 0.26 of the width.
export function patternSvg(pat) {
  if (!pat) return '';
  const kind = pat.kind ?? 'plain';
  const c = pat.color ? color(pat.color) : null;
  switch (kind) {
    case 'plain': return '';
    case 'band': { const y = H * (pat.at ?? 0.58); return rect(0, y, W, H - y, c); }
    case 'chief': return rect(0, 0, W, H * (pat.at ?? 1 / 3), c);
    case 'halves': return pat.vertical ? rect(W / 2, 0, W / 2, H, c) : rect(0, H / 2, W, H / 2, c);
    case 'quarters': return rect(W / 2, 0, W / 2, H / 2, c) + rect(0, H / 2, W / 2, H / 2, c);
    case 'slanted': {
      const d = pat.flip ? `M0 0 L${W} ${H} L0 ${H} Z` : `M0 ${H} L${W} 0 L${W} ${H} Z`;
      return `<path d="${d}" fill="${c}"/>`;
    }
    case 'arc': {
      const top = H * (pat.top ?? 0.55), rise = H * (pat.rise ?? 0.22);
      return `<path d="M0 ${H} V${top.toFixed(0)} Q ${W / 2} ${(top - rise).toFixed(0)} ${W} ${top.toFixed(0)} V${H} Z" fill="${c}"/>`;
    }
    case 'peak': {
      const top = H * (pat.top ?? 0.50);
      return `<path d="M-40 ${H} L${W / 2} ${top.toFixed(0)} L${W + 40} ${H} Z" fill="${c}"/>`;
    }
    case 'disc':
      return `<circle cx="${(W * (pat.cx ?? 0.5)).toFixed(0)}" cy="${(H * (pat.cy ?? 0.47)).toFixed(0)}" r="${(W * (pat.r ?? 0.37)).toFixed(0)}" fill="${c}"/>`;
    case 'border':
      return `<path d="${BORDER}" fill="none" stroke="${c}" stroke-width="${(W * (pat.width ?? 0.03)).toFixed(0)}"/>`;
    case 'edges': { const w = W * (pat.width ?? 0.26); return rect(0, 0, w, H, c) + rect(W - w, 0, w, H, c); }
    case 'layers': {
      const colors = pat.colors.map(color);
      const top = H * (pat.at ?? 0.58), step = (H - top) / colors.length;
      return colors.map((col, i) => rect(0, top + i * step, W, step + 1, col)).join('');
    }
    case 'wave': {
      const y = H * (pat.at ?? 0.58);
      return `<path d="M0 ${y + 40} Q ${W / 4} ${y - 55} ${W / 2} ${y + 40} T ${W} ${y + 40} V${H} H0 Z" fill="${c}"/>`;
    }
    case 'stripes': {
      const n = pat.count ?? 3;
      if (pat.vertical ?? true) {
        const w = W / (2 * n - 1);
        return Array.from({ length: n }, (_, i) => rect(2 * i * w, 0, w, H, c)).join('');
      }
      const h = H / (2 * n - 1);
      return Array.from({ length: n }, (_, i) => rect(0, 2 * i * h, W, h, c)).join('');
    }
    case 'checks': {
      const cols = pat.cols ?? 4, rows = pat.rows ?? 5;
      let out = '';
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
        if ((i + j) % 2) out += rect(i * W / cols, j * H / rows, W / cols + 1, H / rows + 1, c);
      return out;
    }
    case 'upright_band': {
      const w = W * (pat.width ?? 0.26);
      return rect(W * (pat.cx ?? 0.5) - w / 2, 0, w, H, c);
    }
    case 'cross': {
      const w = W * (pat.width ?? 0.26);
      return rect((W - w) / 2, 0, w, H, c) + rect(0, (H - w) / 2, W, w, c);
    }
    case 'corner': { // protector square, a quarter of the width
      const s = W * (pat.size ?? 0.25);
      return rect(pat.side === 'right' ? W - s : 0, 0, s, s, c);
    }
    case 'broken_bar': { // old cities of Estevarre
      const y = H * (pat.at ?? 0.02), h = H * 0.045, gap = W * 0.08;
      return rect(0, y, W / 2 - gap / 2, h, c) + rect(W / 2 + gap / 2, y, W / 2 - gap / 2, h, c);
    }
    case 'zigzag':
    case 'waves': { // stripes across, every second one in the color
      const n = pat.count ?? 3, h = H / (2 * n - 1), a = h * 0.4;
      const edge = (y) => (kind === 'waves'
        ? `Q ${W / 8} ${y - a} ${W / 4} ${y} T ${W / 2} ${y} T ${3 * W / 4} ${y} T ${W} ${y}`
        : [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `L${i * W / 8} ${y + (i % 2 ? -a : 0)}`).join(' '));
      const back = (y) => (kind === 'waves'
        ? `Q ${7 * W / 8} ${y + a} ${3 * W / 4} ${y} T ${W / 2} ${y} T ${W / 4} ${y} T 0 ${y}`
        : [7, 6, 5, 4, 3, 2, 1, 0].map((i) => `L${i * W / 8} ${y + (i % 2 ? -a : 0)}`).join(' '));
      return Array.from({ length: n - 1 }, (_, i) => {
        const top = (2 * i + 1) * h;
        return `<path d="M0 ${top} ${edge(top)} L${W} ${top + h} ${back(top + h)} Z" fill="${c}"/>`;
      }).join('');
    }
    case 'rays': {
      const n = pat.count ?? 8, x = W / 2, y = H * (pat.cy ?? 0.4), far = W + H;
      const at = (i) => `${(x + far * Math.cos(i * Math.PI / n)).toFixed(0)} ${(y + far * Math.sin(i * Math.PI / n)).toFixed(0)}`;
      return Array.from({ length: n }, (_, i) => `<path d="M${x} ${y} L${at(2 * i)} L${at(2 * i + 1)} Z" fill="${c}"/>`).join('');
    }
    default: throw new Error(`unknown pattern kind ${kind}`);
  }
}

const here = dirname(fileURLToPath(import.meta.url));
const SYMBOLS = JSON.parse(readFileSync(join(here, 'symbols.json'), 'utf8'));

// Symbol layer, on top of everything. Sized by ink by default: scaled
// so its ink covers 20% of the shield, capped so it keeps clear
// padding. Sparse signs grow, solid signs shrink. Giving max_w/max_h
// instead fits the symbol into that box, as the orders spec does.
// Ink area and ink box per symbol file are measured in symbols.json.
export function symbolSvg(sym, baseDir, defaultInk = 0.20, capW = 0.78, capH = 0.80) {
  if (!sym) return '';
  const path = resolve(baseDir, sym.file);
  const svg = readFileSync(path, 'utf8');
  const col = color(sym.color);
  const paths = svg.match(/<path[^>]*\/>/g) ?? [];
  if (!paths.length) throw new Error(`no <path> in symbol file ${path}`);
  let body = paths.map(p => p.includes('fill=')
    ? p.replace(/fill="[^"]*"/, `fill="${col}"`)
    : p.replace('<path', `<path fill="${col}"`)).join('');
  const meta = SYMBOLS[basename(path)];
  const vb = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const [gx, gy, gw, gh] = meta?.bbox ?? vb;
  const stretch = sym.stretch_x ?? 1;
  let scale;
  if (sym.max_w != null || sym.max_h != null) {
    scale = Math.min(W * (sym.max_w ?? 0.62) / gw, H * (sym.max_h ?? 0.60) / gh);
  } else {
    if (!meta) throw new Error(`no measured ink for ${basename(path)}; add it to symbols.json or give max_w/max_h`);
    scale = Math.sqrt((sym.ink ?? defaultInk) * SHIELD_AREA / meta.ink);
    scale = Math.min(scale, W * capW / gw, H * capH / gh);
  }
  // Thin dark outline around the sign, constant width on the canvas.
  body = body.replaceAll(`fill="${col}"`,
    `fill="${col}" stroke="${OUTLINE}" stroke-width="${(3 / scale).toFixed(2)}" stroke-linejoin="round"`);
  const cx = W * (sym.cx ?? 0.5), cy = H * (sym.cy ?? 0.48);
  const tx = cx - (gx + gw / 2) * scale * stretch;
  const ty = cy - (gy + gh / 2) * scale;
  return `<g transform="translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${(scale * stretch).toFixed(4)},${scale.toFixed(4)})">${body}</g>`;
}

const outline = svg => svg.replace(/(<(?:rect|path|circle) [^>]*?)(\/>)/g,
  `$1 stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="round"$2`);

// One coat as an SVG string. Options: grain (default true), paper
// (default true; false leaves the outside of the shield clear).
export function armsSvg(spec, baseDir = here, { grain = true, paper = true } = {}) {
  const banner = spec.shape === 'banner';
  const shape = banner ? BANNER : SHIELD;
  if (spec.halves) {
    // Two coats side by side, as after a wedding: each half is its own
    // coat (field, pattern, marks, symbol), clipped to its half.
    const parts = Object.entries(spec.halves).map(([side, sub]) => {
      const layers = rect(0, 0, W, H, color(sub.field)) +
        outline(patternSvg(sub.pattern) + (sub.marks ?? []).map(patternSvg).join('')) +
        symbolSvg(sub.symbol, baseDir, 0.07, 0.38);
      return `<g clip-path="url(#h${side[0]})">${layers}</g>`;
    }).join('');
    const defs = `<clipPath id="hl"><rect width="${W / 2}" height="${H}"/></clipPath>` +
      `<clipPath id="hr"><rect x="${W / 2}" width="${W / 2}" height="${H}"/></clipPath>`;
    const grainLayer = grain
      ? `<filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7"/>` +
        `<feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.9 0.9 0.9 0 -0.9"/></filter>` +
        `<rect width="${W}" height="${H}" filter="url(#g)" opacity="0.30" clip-path="url(#s)"/>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
      `<defs><clipPath id="s"><path d="${SHIELD}"/></clipPath>${defs}</defs>` +
      (paper ? `<rect width="${W}" height="${H}" fill="${PAPER}"/>` : '') +
      `<g clip-path="url(#s)">${parts}` +
      `<line x1="${W / 2}" y1="0" x2="${W / 2}" y2="${H}" stroke="${OUTLINE}" stroke-width="3"/></g>${grainLayer}` +
      `<path d="${SHIELD}" fill="none" stroke="${OUTLINE}" stroke-width="5"/></svg>`;
  }
  const field = rect(0, 0, W, H, color(spec.field));
  const pat = outline(patternSvg(spec.pattern) +
    (spec.marks ?? []).map(patternSvg).join(''));
  const layers = banner
    ? `<g transform="${BANNER_FIT}">${field}${pat}</g>${symbolSvg(spec.symbol && { cy: 0.34, ...spec.symbol }, baseDir, 0.12, 0.48, 0.48)}`
    : field + pat + symbolSvg(spec.symbol, baseDir);
  const grainLayer = grain
    ? `<filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7"/>` +
      `<feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.9 0.9 0.9 0 -0.9"/></filter>` +
      `<rect width="${W}" height="${H}" filter="url(#g)" opacity="0.30" clip-path="url(#s)"/>`
    : '';
  if (banner) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
      `<defs><clipPath id="s"><path d="${shape}"/></clipPath>${grain ? PAINT : ''}</defs>` +
      (paper ? `<rect width="${W}" height="${H}" fill="${PAPER}"/>` : '') +
      `<g${grain ? ' filter="url(#paint)"' : ''}><g clip-path="url(#s)">${layers}</g>` +
      `<path d="${shape}" fill="none" stroke="${OUTLINE}" stroke-width="11" stroke-linejoin="round"/></g></svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<defs><clipPath id="s"><path d="${shape}"/></clipPath></defs>` +
    (paper ? `<rect width="${W}" height="${H}" fill="${PAPER}"/>` : '') +
    `<g clip-path="url(#s)">${layers}</g>${grainLayer}` +
    `<path d="${shape}" fill="none" stroke="${OUTLINE}" stroke-width="5"/></svg>`;
}


// Raster formats go through an external SVG converter when one is
// installed; the generator itself stays dependency-free. The grain
// filter needs a converter that draws it: Inkscape does, rsvg does not.
function convert(svg, file, format, size) {
  const [w, h] = size.split('x');
  // JPEG is not an Inkscape or rsvg export type; only ImageMagick
  // writes it here, so jpg never lands as PNG data in a .jpg file.
  const tries = format === 'jpg'
    ? [['magick', ['svg:-', '-resize', size, file]]]
    : [
        ['inkscape', ['--pipe', `--export-type=${format}`,
          `--export-filename=${file}`, `-w=${w}`, `-h=${h}`]],
        ['rsvg-convert', ['-w', w, '-h', h, '-o', file]],
        ['magick', ['svg:-', '-resize', size, file]],
      ];
  for (const [cmd, argv] of tries) {
    const r = spawnSync(cmd, argv, { input: svg });
    if (!r.error && r.status === 0) return true;
  }
  return false;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const specPath = args.find(a => !a.startsWith('--'));
  const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : '.';
  const grain = !args.includes('--no-grain');
  const paper = !args.includes('--transparent');
  if (!specPath) {
    console.error('usage: node arms/arms.mjs SPEC.json [--out DIR] [--format svg|png|webp|jpg] [--size 350x440] [--no-grain] [--transparent]');
    process.exit(1);
  }
  const format = args.includes('--format') ? args[args.indexOf('--format') + 1] : 'svg';
  if (!['svg', 'png', 'webp', 'jpg'].includes(format)) {
    console.error(`unknown format ${format}; use svg, png, webp or jpg`);
    process.exit(1);
  }
  const size = args.includes('--size') ? args[args.indexOf('--size') + 1] : '350x440';
  const specs = JSON.parse(readFileSync(specPath, 'utf8'));
  mkdirSync(out, { recursive: true });
  for (const spec of Array.isArray(specs) ? specs : [specs]) {
    const svg = armsSvg(spec, dirname(resolve(specPath)), { grain, paper });
    const file = join(out, `${spec.name}-arms.${format}`);
    if (format === 'svg') {
      writeFileSync(file, svg);
    } else if (!convert(svg, file, format, size)) {
      console.error('no SVG converter found; install rsvg-convert, inkscape or ImageMagick, or use --format svg');
      process.exit(1);
    }
    console.log(`${spec.name}: ${file}`);
  }
}
