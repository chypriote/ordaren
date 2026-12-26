// Gives a name to a new person.
//
//   node names/names.mjs Campouvre ondavan          some people of today
//   node names/names.mjs -83 -8 ondavan             the same, with the longitude and the latitude
//   node names/names.mjs Campouvre ondavan 1900     some people who were born 1,900 years ago
//
// Longitude and latitude are as on the globe. West and south are below zero.
import { readdirSync } from 'node:fs';
import { argv } from 'node:process';
import { fileURLToPath } from 'node:url';
import { BIG_NAMES } from './big-names.mjs';
import { nearestRegions, positionOf } from './regions.mjs';
import { wear } from './sounds.mjs';

// Of 100 people, 15 have a mixed name and 10 have a name from the next region. The others have a big name.
const MIXED = 0.15, FROM_NEXT_REGION = 0.1;

// A place, an animal or an order already has these names.
const TAKEN = new Set(readdirSync(new URL('../wiki/pages/', import.meta.url)).map((file) => file.replace('.md', '')));

// The first names of a list come much more often than the last ones.
const pickBig = (list) => list[Math.floor(Math.random() ** 2 * list.length)];

// A child gets the start of the name of one relative and the end of the name of another.
export function mix(first, second) {
  const start = first.match(/^[^aeiou]*[aeiou]+[^aeiouq]+/i)[0];
  const end = second.match(/[aeiou]+[^aeiou]+[aeiou]*$/i)[0];
  return start + end.toLowerCase();
}

// A town speaks the accent of its region. Halfway between two regions, half of the people speak each way.
function speechAt(position) {
  const [near, next] = nearestRegions(position);
  const other = near.distance ** 4 / (near.distance ** 4 + next.distance ** 4);
  return Math.random() < other ? [next.region, near.region] : [near.region, next.region];
}

// Give a place, or a longitude and a latitude.
// people: 'ondavan', 'olmiri' or 'sorenai'. Only the names of the Ondavan depend on the position,
// and only they need who: 'women' or 'men'.
export function personName({ place, longitude, latitude, people, who, bornYearsAgo = 0 }) {
  const position = place ? positionOf(place) : { longitude, latitude };
  const [speech, nextRegion] = people === 'ondavan' ? speechAt(position) : [people];
  const names = (where) => BIG_NAMES[where][who] ?? BIG_NAMES[where].anyone;
  const roll = Math.random();
  let old = pickBig(names(speech));
  if (roll < MIXED) old = mix(pickBig(Object.values(BIG_NAMES[speech]).flat()), old);
  else if (roll < MIXED + FROM_NEXT_REGION && nextRegion) old = pickBig(names(nextRegion));
  const name = wear(old, speech, bornYearsAgo);
  return TAKEN.has(name.toLowerCase()) ? personName({ ...position, people, who, bornYearsAgo }) : name;
}

if (argv[1] === fileURLToPath(import.meta.url)) {
  const inputs = argv.slice(2);
  const where = Number.isNaN(Number(inputs[0]))
    ? { place: inputs.shift() }
    : { longitude: Number(inputs.shift()), latitude: Number(inputs.shift()) };
  const [people, years] = inputs;
  for (const who of people === 'ondavan' ? ['women', 'men'] : ['anyone']) {
    const person = { ...where, people, who, bornYearsAgo: Number(years ?? 0) };
    console.log(`${who}: ${Array.from({ length: 12 }, () => personName(person)).join(', ')}`);
  }
}
