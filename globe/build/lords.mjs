// Gives each village around the Mere to the lord who can reach it, and writes the list for the wiki:
//   node globe/build/lords.mjs
// Run it again when villages or towns move. The rule is on the wiki page "The first day".
import { readFileSync, writeFileSync } from 'node:fs';
import { nearestRegions } from '../../names/regions.mjs';

const REACH = {
  600: ['Ferrun', 'Foscar', 'Coflens', 'Narmay'],
  300: ['Valmor', 'Vassarn', 'Timpoz', 'Lirost', 'Graddon', 'Boccalt', 'Vetroner', 'Bonripos'],
  150: ['Selmarc', 'Malfan', 'Tendelo', 'Bostre', 'Caldrun', 'Tagnova', 'Ulonda'],
};
// No lord rules here. The villages near these towns stay free.
const FREE = { 150: ['Lumera', 'Madrel', 'Porzate', 'Bomola', 'Ovarim', 'Piassut'] };
const KINDS = { 1: 'farm village', 2: 'shore village', 4: 'wood village', 5: 'hill village', 8: 'stilt village', 14: 'mining village', 15: 'melting place', 16: 'wood landing' };
// The seven places along the Brunn belong to Caldrun, also past its reach.
const OF_CALDRUN = [14, 15, 16];

const data = readFileSync(new URL('../page/data.js', import.meta.url), 'utf8');
const { PLACES, VILLAGES, OLD_VILLAGES } = new Function(`${data};return { PLACES, VILLAGES, OLD_VILLAGES }`)();

const rad = Math.PI / 180;
function km(a, b) {
  const cos = Math.sin(a.y * rad) * Math.sin(b.y * rad) + Math.cos(a.y * rad) * Math.cos(b.y * rad) * Math.cos((a.x - b.x) * rad);
  return Math.acos(Math.min(1, cos)) / (2 * Math.PI) * 20000;
}

const powers = [REACH, FREE].flatMap((list) => Object.entries(list).flatMap(([reach, names]) =>
  names.map((name) => ({ name, reach: +reach, free: list === FREE, place: PLACES.find(({ n }) => n === name) }))));

const rows = [];
for (const [x, y, kind] of [...VILLAGES, ...OLD_VILLAGES]) {
  const village = { x: x / 20, y: y / 20 };
  if (!KINDS[kind] || nearestRegions({ longitude: village.x, latitude: village.y })[0].region !== 'tranelle') continue;
  const [near] = powers
    .map((power) => ({ ...power, part: km(village, power.place) / power.reach }))
    .filter(({ part }) => part <= 1)
    .sort((a, b) => a.part - b.part);
  if (OF_CALDRUN.includes(kind)) rows.push(['Caldrun', village.x, village.y, KINDS[kind]]);
  else if (near && !near.free) rows.push([near.name, village.x, village.y, KINDS[kind]]);
}
rows.sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1] || a[2] - b[2]);

const file = new URL('../../wiki/numbers/villages-of-the-lords.csv', import.meta.url);
writeFileSync(file, `${['lord,longitude,latitude,kind', ...rows.map((row) => row.join())].join('\n')}\n`);
const count = {};
for (const [lord] of rows) count[lord] = (count[lord] ?? 0) + 1;
console.log(rows.length, count);
