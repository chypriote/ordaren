// When the stores of grain are empty.
// node --test world/scripts/food/stores.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SLOW, many, years } from '../shared/runs.mjs';
import { harvest } from './food.mjs';

test('food 1: ten calm years, the stores of Varagne open after about ten years, and hunger comes to the Mere after about twenty', SLOW, () => {
  const hard = (events) => events.filter(({ what, region, miss }) => what === 'hunger' && region === 'Tranelle' && miss > 0.05).length;
  const isLow = ({ lands }) => lands.filter(({ pays, store, full }) => pays && store < 0.6 * full).length >= 3;
  // One history for each seed gives all three answers. The first 40 go on to the year 25.
  const worlds = many.slice(0, 80).map((seed, i) => {
    const { luck, food, events } = years(seed, 12);
    const low = isLow(food);
    if (i >= 40) return { low };
    const early = hard(events.filter(({ year }) => year <= 8));
    for (let half = 0, now = food; half < 2 * 13; half++) { const end = harvest(now, luck); now = end.food; events.push(...end.events); }
    return { low, early, late: hard(events) };
  });
  assert.ok(worlds.filter(({ early }) => early).length < 8);
  assert.ok(worlds.filter(({ late }) => late).length > 28);
  const low = worlds.filter((world) => world.low);
  assert.ok(low.length > 34, `${low.length}`);
});
