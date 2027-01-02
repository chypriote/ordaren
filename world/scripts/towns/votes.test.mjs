// The purses of the noble families, and what a vote costs.
// node --test world/scripts/towns/votes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { landIn } from '../shared/lists.mjs';
import { election, seatOfTown } from '../people/seats.mjs';
import { coinsOf } from '../trade/chest.mjs';
import { familiesOf, fillsPurses, livesIn } from './votes.mjs';

const city = () => {
  const food = firstFood(), land = landIn(food.lands, 'Bandur');
  livesIn(food);
  fillsPurses(food, { Neresol: 1 }, chance(1));
  return { food, land };
};
const held = (land) => Object.values(land.purses).reduce((sum, { grams }) => sum + grams, 0);

test('people 8: a good harvest and dear grain put more coins in the purses', () => {
  const after = (sky, dear) => {
    const { food, land } = city();
    Object.assign(land, { usual: 1, price: dear });
    fillsPurses(food, { Neresol: sky }, chance(1));
    return held(land);
  };
  assert.ok(after(1, 1) > after(0.5, 1));
  assert.ok(after(1, 2) > after(1, 1));
});

test('people 8: the families pay for the votes, and the coins stay in the town', () => {
  const { food, land } = city(), before = held(land), chest = coinsOf(land);
  election(food.folk, seatOfTown(food.folk, 'Bandur'), chance(1), () => {});
  assert.ok(held(land) < before);
  assert.equal(coinsOf(land), chest);
});

test('people 8: a rich family wins the vote more often than a poor one', () => {
  const wins = (times) => ['Bandur', 'Zommar', 'Galzot', 'Mezzau'].flatMap((town) => many.slice(0, 100).filter((seed) => {
    const food = firstFood(), land = landIn(food.lands, town), [family] = familiesOf(food.folk, town);
    livesIn(food);
    fillsPurses(food, { Neresol: 1 }, chance(seed));
    land.purses[family].grams *= times;
    // The winner of the vote counts. A head who loses can still take the seat with a fight.
    let winner;
    election(food.folk, seatOfTown(food.folk, town), chance(seed), (event) => { if (event.what === 'an election') winner = food.folk.all[event.who]; });
    return winner.family === family;
  })).length;
  const poor = wins(0), usual = wins(1), rich = wins(3);
  assert.ok(poor > 0 && usual > 2 * poor && rich > 1.3 * usual, `${poor} ${usual} ${rich}`);
});
