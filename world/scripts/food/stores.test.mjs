// When the stores of grain are empty.
// node --test world/scripts/food/stores.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import { SLOW, many } from '../shared/runs.mjs';
import { history } from './history.mjs';

// Plays the seeds, one on each processor, and keeps their order. The first 40 go on to the year 25.
async function worldsOf(seeds) {
  const waits = seeds.entries(), worlds = [];
  await Promise.all(Array.from({ length: availableParallelism() }, async () => {
    for (const [i, seed] of waits) worlds[i] = await history(seed, i < 40);
  }));
  return worlds;
}

test('food 1: ten calm years, the stores of Varagne open after about ten years, and hunger comes to the Mere after about twenty', SLOW, async () => {
  // One history for each seed gives all three answers.
  const worlds = await worldsOf(many.slice(0, 80));
  assert.ok(worlds.filter(({ early }) => early).length < 8);
  assert.ok(worlds.filter(({ late }) => late).length > 28);
  const low = worlds.filter((world) => world.low);
  assert.ok(low.length > 34, `${low.length}`);
});
