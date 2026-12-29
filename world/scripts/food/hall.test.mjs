// A great building that falls.
// node --test world/scripts/food/hall.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { decides } from '../people/seats.mjs';
import { firstFood } from './food.mjs';
import { landYear } from './land.mjs';

const landIn = (food, town) => food.lands.find(({ name }) => name === town);

// The first day in a later year, with rulers who have names.
const day = (change = () => {}) => {
  const food = firstFood();
  Object.assign(food, { year: 20, half: 1 });
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
  change(food);
  return food;
};
const people = (food) => food.lands.reduce((all, land) => all + land.people, 0);

// What happens to the land after these events, in many worlds.
const seen = (what, events, change, seeds = many.slice(0, 300)) => seeds.flatMap((seed) => {
  const food = day(change), before = people(food), told = [];
  landYear(food, food.lands, events, chance(seed), (event) => event && told.push(event), () => 5);
  return told.filter((event) => event.what === what).map((event) => ({ ...event, food, gone: before - people(food) }));
});

test('food 23: a proud ruler builds a hall that falls, once in a city', () => {
  const falls = (ambition, fallen = []) => seen('a great building falls', [], (food) => {
    food.fallen = [...fallen];
    const land = landIn(food, 'Benarve');
    land.ruler = { ...land.ruler, ambition };
  }, Array.from({ length: 2000 }, (_, i) => i + 1)).filter(({ land }) => land === 'Benarve');
  const proud = falls(10), usual = falls(5).length;
  assert.ok(proud.length > 2 * usual, `${proud.length} and ${usual}`);
  assert.ok(proud.every(({ dead, gone }) => dead > 0 && gone >= dead));
  assert.equal(falls(10, ['Benarve']).length, 0);
});
