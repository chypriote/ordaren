// Gives numbers to the towns and cities on the globe that nobody described yet: their lines in wiki/numbers/places.csv, and their food in
// wiki/numbers/food-by-region.csv. Run it again when such a place moves, comes or goes, or changes its size. It writes these lines new,
// takes out places that are not on the globe, and leaves all other lines as they are.
//
//   node world/scripts/shared/new-places.mjs
import { writeFileSync } from 'node:fs';
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { nearestRegions } from '../../../names/regions.mjs';
import { EATS, perHectare } from '../food/village.mjs';
import { firstDay } from './lists.mjs';
import { PLACE } from './roads.mjs';

// The people of a normal place of each size.
const PEOPLE = { Town: 1500, City: 4000, 'Great city': 9000 };
// Hectares for each person, and days of food in a full store, by how the people live. A place with fields has about a third more food than
// it eats, as a farm village has, and room for the food of a whole year.
const LIVES = {
  'Farming and trade': { fields: 0.5, days: 400 },
  'Fishing and farming': { fields: 0.25, days: 400 },
  Fishing: { fields: 0, days: 150 },
};
const MORE = 4 / 3;
// Each house of 5 sends one person, and the guards come too.
const [HOUSE, GUARDS, COINS] = [5, 0.02, 10];
export const NEW = 'New towns and cities of ';

// The towns and cities on the globe that have a size and a way to live from the lists above.
export const sized = Object.values(PLACE).filter(({ k, l }) => PEOPLE[k] && LIVES[l?.[0]]);

export function numbersOf({ n: place, k, l: [life] }) {
  const people = PEOPLE[k], { fields, days } = LIVES[life], guards = people * GUARDS;
  return {
    place, people, fighters_in_a_war: people / HOUSE + guards, always_ready: guards, own_fields_in_hectares: people * fields,
    food_store_in_days: days, coins_in_grams_of_astrel: people * COINS,
  };
}

const name = (region) => NEW + region[0].toUpperCase() + region.slice(1);

// What the new places of each region grow and eat in a year, in tons.
export function foodOf(rows) {
  const regions = Object.groupBy(rows, ({ place }) => nearestRegions({ longitude: PLACE[place].x, latitude: PLACE[place].y })[0].region);
  return Object.entries(regions).map(([region, own]) => {
    const total = (what) => own.reduce((all, row) => all + +row[what], 0), round = (tons) => Math.round(tons / 100) * 100;
    const people = total('people'), needed = round(people * EATS), grain = round(total('own_fields_in_hectares') * perHectare);
    // Fish and the wood give what the fields do not.
    const other = round(own.reduce((all, row) => all + Math.max(0, row.people * EATS * (row.own_fields_in_hectares ? MORE : 1) - row.own_fields_in_hectares * perHectare), 0));
    return { where: name(region), people, grain_after_seed_and_losses_in_tons: grain, other_food_as_tons_of_grain: other, bought_in_tons: 0, needed_in_tons: needed, sold_in_tons: 0, left_in_tons: grain + other - needed };
  });
}

const write = (file, rows) => writeFileSync(new URL(`../../../wiki/numbers/${file}.csv`, import.meta.url), `${[Object.keys(rows[0]), ...rows.map(Object.values)].map((row) => row.join(',')).join('\n')}\n`);

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const own = new Set(sized.map(({ n }) => n)), before = firstDay('places').filter(({ place }) => !own.has(place)), added = sized.map(numbersOf);
  const gone = before.filter(({ place }) => !PLACE[place]).map(({ place }) => place);
  write('places', [...before.filter(({ place }) => PLACE[place]), ...added]);
  const food = foodOf(added);
  write('food-by-region', [...firstDay('food-by-region').filter(({ where }) => !where.startsWith(NEW)), ...food]);
  console.log(`${added.length} places have numbers from their size. Taken out: ${gone.join(', ') || 'none'}.`);
  console.table(food);
}
