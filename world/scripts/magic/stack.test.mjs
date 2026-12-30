// How seldom a huge beast comes for a stack.
// node --test world/scripts/magic/stack.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { execPath } from 'node:process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { deserialize } from 'node:v8';
import { beastsYear } from './beasts.mjs';
import { SLOW, alone, centuries, day, many } from '../shared/runs.mjs';

// Plays whole centuries, one on each processor, and keeps only their events.
async function eventsOf(seeds) {
  const waits = [...seeds], events = [];
  await Promise.all(Array.from({ length: availableParallelism() }, async () => {
    for (let seed; (seed = waits.shift());) {
      const folder = mkdtempSync(join(tmpdir(), 'ordaren-'));
      try {
        await promisify(execFile)(execPath, [fileURLToPath(new URL('../shared/runs.mjs', import.meta.url)), seed, folder]);
        events.push(...deserialize(readFileSync(join(folder, `events-${seed}`))));
      } finally {
        rmSync(folder, { recursive: true, force: true });
      }
    }
  }));
  return events;
}

test('magic 13, magic 14: only Issurit and Ur come for a stack, and nearly never in a century', SLOW, async () => {
  assert.deepEqual(Object.keys(day.beasts.live), ['Issurit', 'Ur']);
  // Four centuries are too few to measure 2 or 3 of 100. With 20, more than three walks would come by chance less than once in 200 tests.
  const isWalk = ({ what }) => what === 'a beast walks', more = (await eventsOf(many.slice(4, 20))).filter(isWalk);
  const walks = [...centuries().flatMap((run) => run.events).filter(isWalk), ...more];
  const alones = many.slice(0, 300).flatMap((seed) => alone(seed, 100, () => {}, [beastsYear]).events).filter(({ what }) => what === 'a beast walks');
  assert.ok(walks.length <= 3 && alones.length < 12, `${walks.length} and ${alones.length}`);
});
