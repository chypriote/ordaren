// node --test world/scripts/towns/council.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { decides, seatOfTown } from '../people/seats.mjs';
import { firstFood } from '../food/food.mjs';
import { council } from './council.mjs';

test('towns 14: a mayor who takes too much goes, or closes the hall', () => {
  const against = (ambition, loyalty) => many.flatMap((seed) => {
    const food = firstFood(), told = [];
    const land = food.lands.find(({ name }) => name === 'Bandur');
    land.ruler = { ...decides(food.folk, 'Bandur'), ambition, loyalty };
    council(food, [land], chance(seed), (event) => told.push(event));
    return told.map((event) => ({ ...event, how: seatOfTown(food.folk, 'Bandur').how }));
  });
  const bad = against(9, 2);
  assert.ok(bad.length > 3 * against(4, 8).length, `${bad.length}`);
  assert.ok(bad.some(({ closes, how }) => closes && how === 'first child'));
  assert.ok(bad.some(({ closes, how, who, before }) => !closes && how === 'election' && who !== before));
});
