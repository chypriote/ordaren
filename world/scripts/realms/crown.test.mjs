// Who can take a crown.
// node --test world/scripts/realms/crown.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import { PLACE } from '../shared/roads.mjs';
import { reign } from './reign.mjs';
import { SLOW, many } from '../shared/runs.mjs';

// Plays the seeds, one on each processor, and keeps their order.
async function reignsOf(seeds) {
  const waits = seeds.entries(), reigns = [];
  await Promise.all(Array.from({ length: availableParallelism() }, async () => {
    for (const [i, seed] of waits) reigns[i] = await reign(seed);
  }));
  return reigns;
}

test('realms 1, realms 3, realms 4: a crown needs a large part of a region, and no lord starts in the first five years', SLOW, async () => {
  // Played here and not at the top of the file, so that a run without --long does not play them.
  const long = await reignsOf(many.slice(0, 60));
  assert.ok(long.slice(0, 15).flatMap(({ grown }) => grown).every((year) => year > 5));
  // A crown is rare: in 15 centuries, luck alone can give only 2.
  const crowns = long.flatMap((run) => run.crowns);
  assert.ok(crowns.length > 3, `${crowns.length} crowns`);
  for (const { realm, towns } of crowns) assert.ok(!PLACE[realm] && towns.length > 1);
  for (const share of long.flatMap(({ shares }) => shares)) assert.ok(share > 0.2);
});
