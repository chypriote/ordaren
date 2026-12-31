// Runs of the living world that more than one test file needs.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { argv, env } from 'node:process';
import { pathToFileURL } from 'node:url';
import { deserialize, serialize } from 'node:v8';
import { firstFood, harvest } from '../food/food.mjs';
import { beastsYear } from '../magic/beasts.mjs';
import { magicYear } from '../magic/magic.mjs';
import { aYear } from '../people/generations.mjs';
import { decides } from '../people/seats.mjs';
import { army, distance } from '../war/army.mjs';
import { chance } from './chance.mjs';

// The options of a test that takes more than a minute. It runs only with: all-tests.mjs --long
export const SLOW = { skip: !env.ORDAREN_LONG && 'slow: runs with --long' };

export const many = Array.from({ length: 1000 }, (_, i) => i + 1);

// Keeps the answers of a test function, so a test that asks two times plays its worlds only once.
export const once = (make) => { const known = {}; return (...about) => known[JSON.stringify(about)] ??= make(...about); };

export const halfway = (one, two) => [one, two].map((name) => army(name, distance(one, two) / 2));

export const years = (seed, count, wars) => {
  const luck = chance(seed);
  let food = firstFood();
  const events = [];
  for (let i = 0; i < 2 * count; i++) { const end = harvest(food, luck, wars); food = end.food; events.push(...end.events); }
  return { luck, food, events };
};

// A state of a century, with only the parts the tests read: lands, orders, roads, magic, faith, customs and trade whole
// (food 12, magic 15, orders 3, orders 10, orders 12, trade 2, customs 4, customs 5, customs 8 and customs 13), and in folk
// only the seats and, for each person, id, sword, order, dead and fled (magic 15, orders 3, and the tests for errors in a history). The states are large, so the other parts are left out.
const state = ({ lands, orders, roads, magic, faith, customs, trade, folk }) => ({
  lands, orders, roads, magic, faith, customs, trade,
  folk: { seats: folk.seats, all: Object.fromEntries(Object.entries(folk.all).map(([id, one]) => [id, { id: one.id, sword: one.sword, order: one.order, dead: one.dead, fled: one.fled }])) },
});

// A century of the orders, with the events and the state after each year.
const century = (seed) => {
  const luck = chance(seed), events = [], states = [];
  let food = firstFood();
  for (let i = 0; i < 200; i++) {
    const end = harvest(food, luck);
    food = end.food;
    events.push(...end.events);
    if (i % 2) states.push(state(food));
  }
  return { events, states };
};

export const SEEDS = [1, 2, 3, 4];

// all-tests.mjs plays these centuries one time, before the tests, and names the folder where they are.
const load = (folder, seed) => {
  const read = (what) => deserialize(readFileSync(join(folder, `${what}-${seed}`)));
  let states;
  // The states are large, so they are read only when a test asks for them.
  return { events: read('events'), get states() { return states ??= read('states'); } };
};

let runs;
export const centuries = () => runs ??= SEEDS.map((seed) => (env.ORDAREN_CENTURIES ? load(env.ORDAREN_CENTURIES, seed) : century(seed)));

export const day = firstFood();

// Some years of magic and beasts alone, from the first day.
export function alone(seed, years, change = () => {}, each = [magicYear, beastsYear]) {
  const food = structuredClone(day), luck = chance(seed), events = [];
  change(food);
  for (let year = 1; year <= years; year++) {
    food.year = food.folk.year = year;
    for (const step of each) step(food, luck, (event) => events.push({ year, ...event }), []);
  }
  return { food, events };
}

// The rulers live and die, and no harvest fails.
export const rulers = (food, luck, tell) => {
  for (const event of aYear(food.folk, luck)) tell(event);
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
};

// The rulers of the first day, one year, and what happened in the year before.
export const yearWith = (seed, news, step, change = () => {}) => {
  const food = structuredClone(day), luck = chance(seed), events = [];
  rulers(food, luck, () => {});
  Object.assign(food, { year: 20, news });
  change(food);
  step(food, luck, (event) => events.push(event));
  return { food, events };
};

// node world/scripts/shared/runs.mjs <seed> <folder>: plays one century and saves it.
if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const [seed, folder] = argv.slice(2);
  for (const [what, list] of Object.entries(century(+seed))) writeFileSync(join(folder, `${what}-${seed}`), serialize(list));
}
