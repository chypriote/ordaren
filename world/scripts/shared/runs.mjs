// Runs of the living world that more than one test file needs.
import { firstFood, harvest } from '../food/food.mjs';
import { beastsYear } from '../magic/beasts.mjs';
import { magicYear } from '../magic/magic.mjs';
import { aYear } from '../people/generations.mjs';
import { decides } from '../people/seats.mjs';
import { army, distance } from '../war/army.mjs';
import { chance } from './chance.mjs';

export const many = Array.from({ length: 1000 }, (_, i) => i + 1);

export const halfway = (one, two) => [one, two].map((name) => army(name, distance(one, two) / 2));

export const years = (seed, count, wars) => {
  const luck = chance(seed);
  let food = firstFood();
  const events = [];
  for (let i = 0; i < 2 * count; i++) { const end = harvest(food, luck, wars); food = end.food; events.push(...end.events); }
  return { food, events };
};

// A century of the orders for each seed, with the events and the state after each year.
let runs;
export const centuries = () => runs ??= [1, 2, 3, 4].map((seed) => {
  const luck = chance(seed), events = [], states = [];
  let food = firstFood();
  for (let i = 0; i < 200; i++) {
    const end = harvest(food, luck);
    food = end.food;
    events.push(...end.events);
    if (i % 2) states.push(food);
  }
  return { events, states };
});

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
