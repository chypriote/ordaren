// How seldom a huge beast comes for a stack.
// node --test world/scripts/magic/stack.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beastsYear } from './beasts.mjs';
import { alone, centuries, day, many, years } from '../shared/runs.mjs';

test('magic 13, magic 14: only Issurit and Ur come for a stack, and nearly never in a century', () => {
  assert.deepEqual(Object.keys(day.beasts.live), ['Issurit', 'Ur']);
  // Four centuries are too few to measure 2 or 3 of 100. With 20, more than three walks would come by chance less than once in 200 tests.
  const isWalk = ({ what }) => what === 'a beast walks', more = many.slice(4, 20).map((seed) => years(seed, 100).events.filter(isWalk));
  const walks = [...centuries().flatMap((run) => run.events).filter(isWalk), ...more.flat()];
  const alones = many.slice(0, 300).flatMap((seed) => alone(seed, 100, () => {}, [beastsYear]).events).filter(({ what }) => what === 'a beast walks');
  assert.ok(walks.length <= 3 && alones.length < 12, `${walks.length} and ${alones.length}`);
});
