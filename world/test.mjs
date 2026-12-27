// node --test world/test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { army, distance } from './army.mjs';
import { battle } from './battle.mjs';
import { chance } from './chance.mjs';
import { rate } from './lists.mjs';

const many = Array.from({ length: 1000 }, (_, i) => i + 1);
const halfway = (one, two) => [one, two].map((name) => army(name, distance(one, two) / 2));
const wins = (attacker, defender) => many.filter((seed) => battle(attacker, defender, chance(seed)).winner === attacker.name).length;
const EVEN = [['Ferrun', 'Foscar'], ['Coflens', 'Narmay'], ['Lirost', 'Graddon']];

test('the same seed gives the same battle', () => {
  const [one, two] = halfway('Ferrun', 'Foscar');
  assert.deepEqual(battle(one, two, chance(7)), battle(one, two, chance(7)));
});

test('between lords of the Mere, as many people die as the rates say', () => {
  const ends = EVEN.flatMap(([one, two]) => many.map((seed) => battle(...halfway(one, two), chance(seed))));
  const dead = (which) => ends.reduce((all, end) => { const side = end.sides.find(({ name }) => name === end[which]); return all + side.dead / side.came; }, 0) / ends.length * 100;
  assert.ok(Math.abs(dead('loser') - rate('Dead in a battle, losers')) < 4, `${dead('loser')} of 100 losers`);
  assert.ok(Math.abs(dead('winner') - rate('Dead in a battle, winners')) < 4, `${dead('winner')} of 100 winners`);
});

test('each part of an army changes how often it wins', () => {
  const [one, two] = halfway('Ferrun', 'Foscar');
  const before = wins(one, two);
  const { leader, fighters } = one;
  for (const better of [{ training: 9 }, { hope: 10 }, { leader: { ...leader, cleverness: 9 } }, { fighters: { ...fighters, knights: 200 } }, { days: 0 }]) {
    assert.ok(wins({ ...one, ...better }, two) > before, JSON.stringify(better));
  }
  assert.ok(wins(one, { ...two, walls: 9 }) < before, 'walls');
});

test('the smaller side can win, and a far army is small', () => {
  const [one, two] = halfway('Lirost', 'Graddon');
  assert.ok(wins(two, one) > 50);
  const total = ({ fighters }) => Object.values(fighters).reduce((all, n) => all + n, 0);
  assert.ok(total(army('Ferrun', 1500)) > total(army('Ferrun', 600)) / 2);
  assert.ok(total(army('Ferrun', 3000)) < total(army('Ferrun', 600)) / 10);
  assert.ok(army('Ferrun', 1500).carts > 1000);
});

test('nobody who has fallen leads or fights on', () => {
  for (const seed of many) {
    const { sides, leader } = battle(...halfway('Belisond', 'Luctarond'), chance(seed));
    for (const { fallen, dead, came } of sides) {
      assert.equal(new Set(fallen).size, fallen.length);
      assert.ok(dead <= came);
    }
    if (leader && leader.fate !== 'dies') assert.ok(!sides.some(({ fallen }) => fallen.includes(leader.name)));
  }
});
