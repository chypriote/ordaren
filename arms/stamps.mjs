// Guild stamps: a round stamp with the sign of the good in the middle, and an engraved border. The colors and the cut of the border belong to the family.
//
//   node arms/stamps.mjs arms/specs/guilds.json --out /tmp/stamps
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { color, symbolSvg } from './arms.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const INK = '#2b2620';
// The stamp sits in the middle of this square.
const SIZE = 760, MID = SIZE / 2, OUTER = 370, CUT = 323, INNER = 276, RING = 258;
// The sign of each good.
export const SIGNS = { dried_fish: 'hook', wood: 'logs', metal: 'anvil', charcoal: 'flame', salt: 'mountain', orzina: 'orzina', debru: 'ear-of-grain', cacino: 'branch', linen_and_oil: 'oil-jar', sazur: 'hammer' };

const dot = (c, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const line = (c, d) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (c, d) => `<path d="${d}" fill="${c}"/>`;
// One motif of the border, around the point 0 0.
export const CUTS = {
  waves: (c) => line(c, 'M-30 8 Q-15 -22 0 0 T30 -8'),
  teeth: (c) => shape(c, 'M-22 18 L0 -20 L22 18 Z') + dot(c, 34, 6, 6),
  knots: (c) => `<circle r="17" fill="none" stroke="${c}" stroke-width="8"/>${line(c, 'M19 0 H38')}`,
  chevrons: (c) => line(c, 'M-20 16 L0 -14 L20 16'),
  diamonds: (c) => shape(c, 'M0 -22 L16 0 L0 22 L-16 0 Z'),
  dots: (c) => dot(c, 0, -12, 10) + dot(c, -16, 12, 10) + dot(c, 16, 12, 10),
  bars: (c) => line(c, 'M-12 -20 V20 M12 -20 V20'),
  crosses: (c) => line(c, 'M-16 -16 L16 16 M16 -16 L-16 16'),
  arches: (c) => line(c, 'M-26 12 A26 26 0 0 1 26 12'),
  zigzag: (c) => line(c, 'M-34 12 L-17 -14 L0 12 L17 -14 L34 12'),
  squares: (c) => shape(c, 'M-14 -14 H14 V14 H-14 Z'),
  spokes: (c) => line(c, 'M0 -24 V24 M-18 0 H18'),
  leaves: (c) => shape(c, 'M-28 0 Q0 -24 28 0 Q0 24 -28 0 Z'),
};

export function stampSvg({ field, ink, cut, count = 22, good }) {
  const motifs = Array.from({ length: count }, (_, i) => `<g transform="translate(${MID},${MID}) rotate(${(360 * i) / count}) translate(0,${-CUT})">${CUTS[cut](color(field))}</g>`).join('');
  // symbolSvg places a sign on the canvas of a shield, 700 by 880.
  const sign = symbolSvg({ file: `symbols/${SIGNS[good]}.svg`, color: ink, max_w: 0.54, max_h: 0.46, cx: 0.5, cy: 0.5 }, here);
  const disc = (r, fill, stroke, width) => `<circle cx="${MID}" cy="${MID}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">` +
    disc(OUTER, color(ink), INK, 6) + motifs + disc(INNER, color(field), INK, 6) + disc(RING, 'none', color(ink), 5) +
    `<g transform="translate(${MID - 350},${MID - 440})">${sign}</g></svg>`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, , out] = process.argv.slice(2);
  mkdirSync(out, { recursive: true });
  for (const spec of JSON.parse(readFileSync(resolve(file), 'utf8'))) writeFileSync(join(out, `${spec.name}-stamp.svg`), stampSvg(spec));
}
