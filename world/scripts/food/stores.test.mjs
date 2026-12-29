// When the stores of grain are empty.
// node --test world/scripts/food/stores.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { many, years } from '../shared/runs.mjs';

test('food 1: ten calm years, the stores of Varagne open after about ten years, and hunger comes to the Mere after about twenty', () => {
  const seeds = many.slice(0, 40);
  const hard = (events) => events.filter(({ what, region, miss }) => what === 'hunger' && region === 'Tranelle' && miss > 0.05).length;
  assert.ok(seeds.filter((seed) => hard(years(seed, 8).events)).length < 8);
  assert.ok(seeds.filter((seed) => hard(years(seed, 25).events)).length > 28);
  const low = many.slice(0, 80).filter((seed) => years(seed, 12).food.lands.filter(({ pays, store, full }) => pays && store < 0.6 * full).length >= 3);
  assert.ok(low.length > 34, `${low.length}`);
});
