// node --test world/scripts/food/mere.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { quarrel } from './hunger.mjs';
import { firstFood } from './food.mjs';
import { mereYear, onWater } from './mere.mjs';

// What happens at the Mere in many worlds, when the water towns hate the coast so much.
const seen = (hate, closed = 0) => many.flatMap((seed) => {
  const food = firstFood(), told = [];
  Object.assign(food, { year: 20, half: 1, closed });
  const water = food.lands.filter(({ name, region }) => region === 'Tranelle' && onWater(name));
  for (const { name } of water) for (const lord of food.lands) if (lord.region === 'Tranelle' && !onWater(lord.name)) food.feelings[[name, lord.name].sort().join(' and ')] = hate;
  mereYear(food, food.lands, chance(seed), (event) => told.push(event));
  return told.map((event) => ({ ...event, food }));
});

test('food 24: the fishing families close the Mere only when they hate the lords, and a peace takes the hate away', () => {
  const closes = seen(8);
  assert.ok(closes.length > 0 && closes.length < many.length / 20);
  assert.ok(closes.every(({ what, food }) => what === 'the fishing families close the Mere' && food.closed > food.year));
  assert.equal(seen(0).length, 0);
  const [opens] = seen(8, 20);
  assert.equal(opens.what, 'the Mere opens again');
  assert.equal(opens.food.closed, 0);
  assert.ok(quarrel(opens.food, 'Bostre', 'Ferrun') < 8);
});
