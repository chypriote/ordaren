// Gives a name to a new person or a new town, from the old names and words of the region.
//
//   node names/names.mjs Campouvre ondavan          some people and towns of today
//   node names/names.mjs Tranelle ondavan today     the same, for a whole region
//   node names/names.mjs -83 -8 ondavan             the same, with the longitude and the latitude
//   node names/names.mjs Campouvre ondavan -900     some people who were born in the year 900 before the Book
//
// Longitude and latitude are as on the globe. West and south are below zero.
import { readdirSync } from 'node:fs';
import { argv } from 'node:process';
import { fileURLToPath } from 'node:url';
import { BIG_NAMES } from './big-names.mjs';
import { placeForms, SHORT } from './places.mjs';
import { nearestRegions, positionOf, TOWNS } from './regions.mjs';
import { wear } from './sounds.mjs';

// The year of today, counted from the first book of the orders. sounds.mjs counts in years ago.
const TODAY = 1041;

const MIXED = 0.15;
// How often the old words of a town are words that people really said there. The others join the words of two towns.
const REAL_TOWN = 0.25;
// Names cross the borders since the lines of watch became trade roads. A name then goes about 1 km farther each year,
// from one village to the next. At the border, a quarter of the people have such a name today.
const TRADE_BEGAN = 3600, KM_EACH_YEAR = 1, AT_THE_BORDER = 0.25;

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
function speechAt([near, next]) {
  return Math.random() < near.km ** 4 / (near.km ** 4 + next.km ** 4) ? next : near;
}

// The names that came over each border: how many people have one, and how long a name needs to get here.
export function borderNames(home, regions, bornYearsAgo) {
  return regions.filter(({ region }) => region !== home.region).map(({ region, km }) => {
    const way = Math.max(0, km - home.km) / 2 / KM_EACH_YEAR;
    return { region, way, share: AT_THE_BORDER * Math.max(0, 1 - (bornYearsAgo + way) / TRADE_BEGAN) ** 2 };
  });
}

// Give a place, or a longitude and a latitude.
// people: 'ondavan', 'olmiri' or 'sorenai'. Only the names of the Ondavan depend on the position,
// and only they need who: 'women' or 'men'.
export function personName({ place, longitude, latitude, people, who, born = TODAY }) {
  const bornYearsAgo = TODAY - born;
  const regions = people === 'ondavan' ? nearestRegions(place ? positionOf(place) : { longitude, latitude }) : [];
  const home = regions.length ? speechAt(regions) : { region: people };
  const fromAbroad = borderNames(home, regions, bornYearsAgo);
  const big = (region, whose) => pickBig(BIG_NAMES[region][whose] ?? Object.values(BIG_NAMES[region]).flat());

  // A name that people here give, and since when it is here. It came in the form that it had on the other side of the border.
  const known = (whose) => {
    let roll = Math.random();
    for (const { region, way, share } of fromAbroad) {
      if (roll < share) {
        const crossed = bornYearsAgo + way + Math.random() * (TRADE_BEGAN - bornYearsAgo - way);
        return { form: wear(big(region, whose), region, crossed), came: crossed - way };
      }
      roll -= share;
    }
    return { form: big(home.region, whose), came: Infinity };
  };

  let { form, came } = known(who);
  if (Math.random() < MIXED) {
    const relative = known();
    const mixed = Math.min(came, relative.came);
    form = mix(wear(relative.form, home.region, mixed, relative.came), wear(form, home.region, mixed, came));
    came = mixed;
  }
  const name = wear(form, home.region, bornYearsAgo, came);
  return TAKEN.has(name.toLowerCase()) ? personName({ place, longitude, latitude, people, who, born }) : name;
}

const NAMED = TOWNS.filter(({ words }) => words);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// The name of a town of the Ondavan, and the old words that it comes from. Old words that people really said
// in this region give the real town, such as Tagnova, and no other name.
export function placeName({ place, longitude, latitude, year = TODAY }) {
  const { region } = speechAt(nearestRegions(place ? positionOf(place) : { longitude, latitude }));
  const here = NAMED.filter((town) => town.region === region);
  let words;
  if (Math.random() < REAL_TOWN) {
    ({ words } = pick(here));
  } else {
    // The first words of the two towns end with the same letter, so that the words fit together.
    const [first] = pick(NAMED).words.split(' ');
    const other = pick(NAMED.filter(({ words: old }) => old.split(' ')[0].at(-1) === first.at(-1) && !old.endsWith(` ${first}`))).words;
    words = first + other.slice(other.indexOf(' '));
  }
  const town = here.find((known) => known.words === words);
  const names = placeForms(words, region, TODAY - year)
    .filter((name) => (town && TODAY - year < SHORT ? name === town.name : !TAKEN.has(name.toLowerCase())));
  return names.length ? { name: pick(names), words } : placeName({ place, longitude, latitude, year });
}

if (argv[1] === fileURLToPath(import.meta.url)) {
  const inputs = argv.slice(2);
  const where = Number.isNaN(Number(inputs[0]))
    ? { place: inputs.shift() }
    : { longitude: Number(inputs.shift()), latitude: Number(inputs.shift()) };
  const [people, year] = inputs;
  const born = year && year !== 'today' ? Number(year) : TODAY;
  for (const who of people === 'ondavan' ? ['women', 'men'] : ['anyone']) {
    const person = { ...where, people, who, born };
    console.log(`${who}: ${Array.from({ length: 12 }, () => personName(person)).join(', ')}`);
  }
  if (people === 'ondavan') {
    const towns = new Map();
    while (towns.size < 12) {
      const { name, words } = placeName({ ...where, year: born });
      towns.set(name, words);
    }
    console.log(`towns: ${[...towns].map(([name, words]) => `${name} (${words})`).join(', ')}`);
  }
}
