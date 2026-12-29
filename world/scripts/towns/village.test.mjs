// A village that stops work.
// node --test world/scripts/towns/village.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { firstFood } from '../food/food.mjs';
import { decides } from '../people/seats.mjs';
import { smallThings } from './small.mjs';

test('towns 16: a village stops work, and the rule goes away or three hang', () => {
  const stops = (cleverness) => many.flatMap((seed) => {
    const food = firstFood(), told = [];
    const land = food.lands.find(({ name }) => name === 'Bandur'), before = land.people;
    land.ruler = { ...decides(food.folk, 'Bandur'), cleverness, loyalty: 5 };
    smallThings(food, [land], [], chance(seed), (event) => told.push(event));
    return told.filter(({ what }) => what === 'a village stops work').map((event) => ({ ...event, gone: before - land.people, obeys: land.obeys }));
  });
  const stupid = stops(2);
  assert.ok(stupid.length > 2 * stops(9).length, `${stupid.length}`);
  assert.ok(stupid.some(({ goes, gone }) => goes && !gone) && stupid.some(({ goes, gone }) => !goes && gone === 3));
});
