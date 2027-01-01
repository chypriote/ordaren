// Whom an ambitious ruler attacks.
// node --test world/scripts/war/target.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many, yearWith } from '../shared/runs.mjs';
import { attacked } from '../food/hunger.mjs';
import { firstFood } from '../food/food.mjs';
import { kings } from '../realms/kings.mjs';
import { attracts } from './target.mjs';

const { lands } = firstFood(), named = (name) => lands.find((land) => land.name === name);
const CHEST = 400000;

test('war 41: the coins of a town count more for an ambitious ruler, and nearly nothing for one with little ambition', () => {
  const [rich, poor] = ['Solvano', 'Tondalo'].map(named), pull = (ambition) => attracts(rich, { ambition }) / attracts(poor, { ambition });
  assert.ok(pull(2) < 1.1 && pull(5) > pull(2) && pull(8) > pull(5) && pull(10) > 3, [2, 5, 8, 10].map(pull).join(', '));
  assert.ok(attracts({ ...poor, coins: -CHEST }, { ambition: 10 }) > 0);
});

test('war 41: an ambitious ruler who unites towns goes to the rich one more often', () => {
  // Bonripos holds two towns and looks for the next one.
  const toBostre = (coins) => {
    const grows = many.slice(0, 200).flatMap((seed) => yearWith(seed, [], kings, (food) => {
      for (const land of food.lands) {
        if (['Coflens', 'Narmay'].includes(land.name)) Object.assign(land, { holder: 'Bonripos', until: 60 });
        if (land.name === 'Bonripos') land.ruler.ambition = 9;
        if (land.name === 'Bostre') land.coins = coins;
      }
    }).events).filter(({ what, land }) => what === 'a realm grows' && land === 'Bonripos');
    return grows.filter(({ other }) => other === 'Bostre').length / grows.length;
  };
  const [usual, rich] = [0, CHEST].map(toBostre);
  assert.ok(rich > 1.5 * usual, `${rich} and ${usual}`);
});

test('war 41: an ambitious enemy attacks a rich town with a weak seat more often', () => {
  const attacks = (coins, ambition) => many.slice(0, 500).filter((seed) => {
    const food = firstFood(), land = food.lands.find(({ name }) => name === 'Coflens');
    land.coins = coins;
    for (const one of food.lands) if (one.ruler) one.ruler = { ...one.ruler, ambition };
    // Attacks on a hungry town are so common here that nearly each one comes, rich or poor. Attacks on a weak seat are rarer.
    return attacked(food, land, food.lands, chance(seed), false);
  }).length;
  const [usual, rich] = [0, CHEST].map((coins) => attacks(coins, 9));
  assert.ok(rich > 1.5 * usual, `${rich} and ${usual}`);
});
