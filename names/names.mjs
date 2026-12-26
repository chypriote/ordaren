// Gives a name to a new person.
//
//   node names/names.mjs varagne          some people of today
//   node names/names.mjs varagne 1900     some people who were born 1,900 years ago
import { readdirSync } from 'node:fs';
import { argv } from 'node:process';
import { fileURLToPath } from 'node:url';
import { BIG_NAMES } from './big-names.mjs';
import { wear } from './sounds.mjs';

// Of 100 people, 15 have a mixed name and 10 have a name from the next region. The others have a big name.
const MIXED = 0.15, FROM_NEXT_REGION = 0.1;
// Where caravans, rafts and marriages bring names from.
const NEXT_REGIONS = {
  tranelle: ['varagne', 'neresol'],
  varagne: ['tranelle', 'medrenne'],
  neresol: ['tranelle', 'medrenne'],
  medrenne: ['varagne', 'neresol'],
};

// A place, an animal or an order already has these names.
const TAKEN = new Set(readdirSync(new URL('../wiki/pages/', import.meta.url)).map((file) => file.replace('.md', '')));

const pick = (list) => list[Math.floor(Math.random() * list.length)];
// The first names of a list come much more often than the last ones.
const pickBig = (list) => list[Math.floor(Math.random() ** 2 * list.length)];

// A child gets the start of the name of one relative and the end of the name of another.
export function mix(first, second) {
  const start = first.match(/^[^aeiou]*[aeiou]+[^aeiouq]+/i)[0];
  const end = second.match(/[aeiou]+[^aeiou]+[aeiou]*$/i)[0];
  return start + end.toLowerCase();
}

// where: a region of the Ondavan, 'olmiri' or 'sorenai'. who: 'women' or 'men', and 'anyone' for the Olmiri and the Sorenai.
export function personName(where, who, bornYearsAgo = 0) {
  const roll = Math.random();
  let old = pickBig(BIG_NAMES[where][who]);
  if (roll < MIXED) old = mix(pickBig(Object.values(BIG_NAMES[where]).flat()), old);
  else if (roll < MIXED + FROM_NEXT_REGION && NEXT_REGIONS[where]) old = pickBig(BIG_NAMES[pick(NEXT_REGIONS[where])][who]);
  const name = wear(old, where, bornYearsAgo);
  return TAKEN.has(name.toLowerCase()) ? personName(where, who, bornYearsAgo) : name;
}

if (argv[1] === fileURLToPath(import.meta.url)) {
  const [where, years] = argv.slice(2);
  for (const who of Object.keys(BIG_NAMES[where])) {
    console.log(`${who}: ${Array.from({ length: 12 }, () => personName(where, who, Number(years ?? 0))).join(', ')}`);
  }
}
