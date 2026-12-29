// Gives a name to new people, towns, villages, rivers and mountains, from the old names and words of the region.
//
//   node names/names.mjs Campouvre ondavan          names of today
//   node names/names.mjs Tranelle ondavan today     the same, for a whole region
//   node names/names.mjs -83 -8 ondavan             the same, with the longitude and the latitude
//   node names/names.mjs Campouvre ondavan -900     names of the year 900 before the Book
//
// Longitude and latitude are as on the globe. West and south are below zero.
import { readdirSync, readFileSync } from 'node:fs';
import { argv } from 'node:process';
import { fileURLToPath } from 'node:url';
import { BIG_NAMES } from './big-names.mjs';
import { CATEGORIES, OLD_WORDS } from './old-words.mjs';
import { placeForms, riverForms, SHORT } from './places.mjs';
import { nearestSubRegions, positionOf, SUB_REGIONS, TOWNS } from './regions.mjs';
import { wear } from './sounds.mjs';
import { chance } from '../world/scripts/shared/chance.mjs';

// The year of today, counted from the first book of the orders. sounds.mjs counts in years ago.
const TODAY = 1041;

const MIXED = 0.15;
// How often the old words of a town are words that people really said there. The others join the words of two towns.
const REAL_TOWN = 0.25;
// Names cross the borders since the lines of watch became trade roads. A name then goes about 1 km farther each year,
// from one village to the next. At the border, a quarter of the people have such a name today.
const TRADE_BEGAN = 3600, KM_EACH_YEAR = 1, AT_THE_BORDER = 0.25;

let random = Math.random;
// Makes a name with another source of chance, a function that gives numbers from 0 to 1. The same numbers give the same name.
export function withChance(next, make) {
  random = next;
  try {
    return make();
  } finally {
    random = Math.random;
  }
}

// A place, an animal or an order already has these names. The rivers have no page of their own.
const pages = new URL('../wiki/pages/', import.meta.url);
const rivers = readFileSync(new URL('rivers-lakes-and-seas.md', pages), 'utf8').matchAll(/^- \*\*(\w+)/gm);
const TAKEN = new Set([...readdirSync(pages).map((file) => file.replace('.md', '')), ...[...rivers].map(([, name]) => name.toLowerCase())]);

// The first names of a list come much more often than the last ones.
const pickBig = (list) => list[Math.floor(random() ** 2 * list.length)];

// A child gets the start of the name of one relative and the end of the name of another.
export function mix(first, second) {
  const start = first.match(/^[^aeiou]*[aeiou]+[^aeiouq]+/i)[0];
  const end = second.match(/[aeiou]+[^aeiou]+[aeiou]*$/i)[0];
  return start + end.toLowerCase();
}

// A town speaks the accent of its sub-region. Halfway between two sub-regions, half of the people speak each way.
function speechAt([near, next]) {
  if (!next) return near;
  return random() < near.km ** 4 / (near.km ** 4 + next.km ** 4) ? next : near;
}

// The names that came over each border: how many people have one, and how long a name needs to get here.
export function borderNames(home, regions, bornYearsAgo) {
  return regions.filter(({ region }) => region !== home.region).map(({ region, km }) => {
    const way = Math.max(0, km - home.km) / 2 / KM_EACH_YEAR;
    return { region, way, share: AT_THE_BORDER * Math.max(0, 1 - (bornYearsAgo + way) / TRADE_BEGAN) ** 2 };
  });
}

// Maps a sub-region name to its parent region (e.g., 'tranelle-north' → 'tranelle').
// Returns the input unchanged if it is not a sub-region.
const parentOf = (region) => SUB_REGIONS[region]?.parent ?? region;

// Maps a people to the parent regions of its sub-regions.
// Ondavan people use the four Ondavan regions; Olmiri and Sorenai use themselves.
const PARENTS_OF_PEOPLE = {
  ondavan: ['tranelle', 'varagne', 'neresol', 'medrenne'],
  olmiri: ['olmiri'],
  sorenai: ['sorenai'],
};

// Give a place, or a longitude and a latitude.
// people: 'ondavan', 'olmiri' or 'sorenai'. Only the names of the Ondavan depend on the position,
// and only they need who: 'women' or 'men'.
export function personName({ place, longitude, latitude, people, who, born = TODAY, seed }) {
  const restore = seed !== undefined ? useSeed(seed) : () => {};
  try {
    return personNameInner({ place, longitude, latitude, people, who, born });
  } finally {
    restore();
  }
}

// An Olmiri or a Sorenai can live at a place without a wiki page, such as a hidden well. Then no name comes from abroad.
function personPosition(place, people) {
  try {
    return positionOf(place, random);
  } catch (error) {
    if (people === 'ondavan') throw error;
    return null;
  }
}

function personNameInner({ place, longitude, latitude, people, who, born = TODAY }) {
  const bornYearsAgo = TODAY - born;
  const position = place ? personPosition(place, people) : { longitude, latitude };
  const allSubRegions = position ? nearestSubRegions(position) : [];
  // The home sub-region is the nearest one of the same parent as the people.
  // This ensures a Tranelle town speaks mostly Tranelle, with Olmiri/Sorenai only as small
  // "from abroad" influences via borderNames (trade), not as the dominant accent.
  const homeParents = PARENTS_OF_PEOPLE[people] ?? [people];
  const homeSubRegions = allSubRegions.filter((r) => homeParents.includes(r.parent));
  const home = homeSubRegions.length ? speechAt(homeSubRegions) : allSubRegions[0] ?? { region: people };
  const fromAbroad = borderNames(home, allSubRegions, bornYearsAgo);
  const big = (region, whose) => {
    const parent = parentOf(region);
    return pickBig(BIG_NAMES[parent][whose] ?? Object.values(BIG_NAMES[parent]).flat());
  };

  // A name that people here give, and since when it is here. It came in the form that it had on the other side of the border.
  const known = (whose) => {
    let roll = random();
    for (const { region, way, share } of fromAbroad) {
      if (roll < share) {
        const crossed = bornYearsAgo + way + random() * (TRADE_BEGAN - bornYearsAgo - way);
        return { form: wear(big(region, whose), region, crossed), came: crossed - way };
      }
      roll -= share;
    }
    return { form: big(home.region, whose), came: Infinity };
  };

  let { form, came } = known(who);
  if (random() < MIXED) {
    const relative = known();
    const mixed = Math.min(came, relative.came);
    form = mix(wear(relative.form, home.region, mixed, relative.came), wear(form, home.region, mixed, came));
    came = mixed;
  }
  const name = wear(form, home.region, bornYearsAgo, came);
  return TAKEN.has(name.toLowerCase()) ? personNameInner({ place, longitude, latitude, people, who, born }) : name;
}

// Sets the random source from a seed using the world's chance generator. Returns a restore function.
function useSeed(seed) {
  const previous = random;
  random = chance(seed).next;
  return () => { random = previous; };
}

const pick = (list) => list[Math.floor(random() * list.length)];

// The old words for one kind of thing, and the region or the people that said them. Real towns have their name of today too.
const WORDS = {
  town: TOWNS.filter(({ words }) => words),
  river: old('rivers'),
  mountain: old('mountains'),
};
function old(kind) {
  return Object.entries(OLD_WORDS[kind]).flatMap(([region, all]) => all.map((words) => ({ region, words })));
}

// The first word of one and the last word of another. The first words of both end with the same letter, so that they fit together.
function joinWords(all) {
  const [first] = pick(all).words.split(' ');
  const { words } = pick(all.filter((other) => other.words.split(' ')[0].at(-1) === first.at(-1) && !other.words.endsWith(` ${first}`)));
  return first + words.slice(words.indexOf(' '));
}

// Picks words from a category for a people. Returns an array of { region, words } like the WORDS lists.
function categoryWords(category, people) {
  const cat = CATEGORIES[category];
  if (!cat) return [];
  const isOndavan = people === 'ondavan';
  return Object.entries(cat)
    .filter(([region]) => region === people || (isOndavan && !['olmiri', 'sorenai'].includes(region)))
    .flatMap(([region, words]) => words.map((w) => ({ region, words: w })));
}

// Counts the vowel groups in a name, which is its number of syllables.
const syllables = (name) => (name.match(/[aeiou]+/gi) || []).length;

// The name of a thing, and the old words that it comes from. kind: 'town' (also a village or a grove), 'river' or 'mountain'.
// Old words that people really said in this region give the real town, such as Tagnova, and no other name.
// Extra options: category (from CATEGORIES), syllables [min, max], maxLength, avoid (array of names), seed.
export function placeName({ kind = 'town', place, longitude, latitude, people = 'ondavan', year = TODAY,
  category, syllables: sylRange, maxLength, avoid = [], seed }) {
  const restore = seed !== undefined ? useSeed(seed) : () => {};
  try {
    return placeNameInner({ kind, place, longitude, latitude, people, year, category, syllables: sylRange, maxLength, avoid, _depth: 0 });
  } finally {
    restore();
  }
}

function placeNameInner({ kind = 'town', place, longitude, latitude, people = 'ondavan', year = TODAY,
  category, syllables: sylRange, maxLength, avoid = [], _depth = 0 }) {
  if (_depth > 100) throw new Error(`Could not generate a name for ${kind} in ${place ?? 'region'} with the given constraints`);
  const isOndavan = people === 'ondavan';
  const position = place ? positionOf(place, random) : { longitude, latitude };
  const allSubRegions = nearestSubRegions(position);
  // The home sub-region is the nearest one of the same parent as the people.
  // This ensures a Tranelle town speaks mostly Tranelle, with Olmiri/Sorenai only as small
  // "from abroad" influences, not as the dominant accent.
  const homeParents = PARENTS_OF_PEOPLE[people] ?? [people];
  const homeSubRegions = allSubRegions.filter((r) => homeParents.includes(r.parent));
  const subRegion = (homeSubRegions.length ? speechAt(homeSubRegions) : allSubRegions[0]).region;
  const parent = parentOf(subRegion);

  // When a category is given, use its words instead of the default pool.
  const all = category
    ? categoryWords(category, people)
    : WORDS[kind].filter((one) => (one.region === people || (isOndavan && !['olmiri', 'sorenai'].includes(one.region))));

  const here = all.filter((town) => town.name && town.region === parent);
  const oneWord = kind === 'river' && isOndavan;
  const words = oneWord ? pick(all).words : here.length && random() < REAL_TOWN ? pick(here).words : joinWords(all);

  const town = here.find((known) => known.words === words);
  const yearsAgo = TODAY - year;
  const avoidLower = new Set(avoid.map((n) => n.toLowerCase()));
  const names = (oneWord ? riverForms : placeForms)(words, subRegion, yearsAgo)
    .filter((name) => {
      // A real town keeps its name in the short-name era, but still respects avoid, length and syllables.
      if (town && yearsAgo < SHORT && name === town.name) {
        if (avoidLower.has(name.toLowerCase())) return false;
        if (maxLength && name.length > maxLength) return false;
        if (sylRange) {
          const count = syllables(name);
          if (count < sylRange[0] || count > sylRange[1]) return false;
        }
        return true;
      }
      if (TAKEN.has(name.toLowerCase()) || avoidLower.has(name.toLowerCase())) return false;
      if (maxLength && name.length > maxLength) return false;
      if (sylRange) {
        const count = syllables(name);
        if (count < sylRange[0] || count > sylRange[1]) return false;
      }
      return true;
    });
  return names.length
    ? { name: pick(names), words }
    : placeNameInner({ kind, place, longitude, latitude, people, year, category, syllables: sylRange, maxLength, avoid, _depth: _depth + 1 });
}

// Generates `count` unique place names. The same seed always gives the same names.
// Options are the same as placeName, plus count and seed.
export function batchPlaceNames({ count, seed, ...options }) {
  const restore = seed !== undefined ? useSeed(seed) : () => {};
  try {
    const avoid = new Set(options.avoid ?? []);
    const results = [];
    let guard = 0;
    while (results.length < count && guard < count * 50) {
      guard++;
      const { name, words } = placeNameInner({ ...options, avoid: [...avoid], _depth: 0 });
      if (!avoid.has(name.toLowerCase())) {
        avoid.add(name.toLowerCase());
        results.push({ name, words });
      }
    }
    return results;
  } finally {
    restore();
  }
}

// All the forms an old phrase can take in a region at a given year.
// placeForms is deterministic: the same words, region and year always give the same list.
export function formsOf(words, region, year = TODAY) {
  return placeForms(words, region, TODAY - year);
}

// Look up a known place by name. Returns its old words, region, and every form those words
// can take today. `reachable` is true when the place's actual name is among those forms.
export function explainName(place) {
  const town = TOWNS.find((t) => t.name.toLowerCase() === place.toLowerCase());
  if (!town) return null;
  const forms = placeForms(town.words, town.region, 0);
  return {
    name: town.name,
    oldWords: town.words,
    region: town.region,
    longitude: town.longitude,
    latitude: town.latitude,
    forms,
    reachable: forms.includes(town.name),
  };
}

// Find every known town whose old words can produce a given name today.
// This is the reverse lookup: given a target name, which old phrases could have become it?
export function findByName(targetName) {
  const lower = targetName.toLowerCase();
  return TOWNS
    .filter((town) => town.words)
    .filter((town) => placeForms(town.words, town.region, 0).some((f) => f.toLowerCase() === lower))
    .map((town) => ({ name: town.name, oldWords: town.words, region: town.region }));
}

// Check whether the generator can produce a specific name at a place.
// Tries up to `tries` times (default 3000) and returns true if the name appears.
export function canGenerate(targetName, options = {}, tries = 3000) {
  const lower = targetName.toLowerCase();
  for (let i = 0; i < tries; i++) {
    const { name } = placeName(options);
    if (name.toLowerCase() === lower) return true;
  }
  return false;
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
  for (const [kind, title] of [['town', 'towns and villages'], ['river', 'rivers'], ['mountain', 'mountains']]) {
    const found = new Map();
    while (found.size < 12) {
      const { name, words } = placeName({ ...where, kind, people, year: born });
      found.set(name, words);
    }
    console.log(`${title}: ${[...found].map(([name, words]) => `${name} (${words})`).join(', ')}`);
  }
}
