// node --test world/scripts/food/towns.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstDay } from '../shared/lists.mjs';
import { firstFood } from './food.mjs';
import { EATS } from './village.mjs';
import { PLACES } from '../shared/roads.mjs';

const { lands } = firstFood();

test('food 26: each town and city of the globe has a land of its own', () => {
  const named = new Set(lands.map(({ name }) => name));
  assert.equal(named.size, lands.length);
  assert.deepEqual(PLACES.filter(({ n, k }) => ['Town', 'City', 'Great city'].includes(k) && !named.has(n)).map(({ n }) => n), []);
});

test('food 26: each land has enough food for a normal year, and each village feeds only one town', () => {
  for (const { name, people, fields, other, buys } of lands) assert.ok(fields + other + buys >= people * EATS * 0.999, name);
  const spots = [...firstDay('villages-of-the-towns'), ...firstDay('villages-of-the-lords')].map(({ longitude, latitude }) => `${+longitude} ${+latitude}`);
  assert.equal(new Set(spots).size, spots.length);
});
