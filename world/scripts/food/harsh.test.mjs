// New rulers who become hard.
// node --test world/scripts/food/harsh.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { decides } from '../people/seats.mjs';
import { firstFood } from './food.mjs';
import { crowdsYear } from './crowds.mjs';

const landIn = (food, town) => food.lands.find(({ name }) => name === town);

// The first day in a later year, with rulers who have names.
const day = (change = () => {}) => {
  const food = firstFood();
  Object.assign(food, { year: 20, half: 1 });
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
  change(food);
  return food;
};

// What the crowds do after these events, in many worlds.
const seen = (what, events, change, seeds = many.slice(0, 300)) => seeds.flatMap((seed) => {
  const food = day(change), told = [], tell = (event) => told.push(event);
  crowdsYear(food, food.lands, events, chance(seed), tell, tell);
  return told.filter((event) => event.what === what).map((event) => ({ ...event, food }));
});

const rising = (land, how, more = {}) => ({ what: 'rising', land, how, region: 'Tranelle', ...more });

test('food 19: rulers who came by a rising become hard, more often with little loyalty', () => {
  const came = (food) => crowdsYear(food, food.lands, [rising('Ferrun', 'falls', { next: {} })], chance(1), () => {}, () => {});
  const hard = (loyalty) => seen('the new rulers become hard', [], (food) => {
    const land = landIn(food, 'Ferrun');
    land.ruler = { ...land.ruler, loyalty };
    came(food);
    food.upstarts[0].year = 0;
  }, many);
  assert.ok(hard(2).length > 2 * hard(9).length, `${hard(2).length} and ${hard(9).length}`);
  const food = day();
  came(food);
  assert.equal(food.upstarts.length, 1);
});
