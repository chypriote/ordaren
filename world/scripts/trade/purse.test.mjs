// Who is paid keeps a purse.
// node --test world/scripts/trade/purse.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { landIn } from '../shared/lists.mjs';
import { coinsOf, emptiesPurses, rulersCoins } from '../trade/chest.mjs';

test('trade 32: a ruler takes nothing from the purse of another family, and after a death the coins are the town\'s again', () => {
  const food = firstFood(), land = landIn(food.lands, 'Foscar'), had = coinsOf(land);
  food.folk.all.x = { id: 'x', home: 'Ferrun' };
  land.purses = { x: { family: 'Other', grams: 100 } };
  land.ruler = { family: 'Own' };
  assert.equal(rulersCoins(land), had - 100);
  const ferrun = landIn(food.lands, 'Ferrun'), there = coinsOf(ferrun);
  food.folk.all.x.dead = 1041;
  emptiesPurses(food);
  assert.deepEqual(land.purses, {});
  assert.equal(coinsOf(ferrun), there + 100);
});
