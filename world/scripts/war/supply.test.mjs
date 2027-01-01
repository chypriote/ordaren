// node --test world/scripts/war/supply.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { feel } from '../food/hunger.mjs';
import { chance } from '../shared/chance.mjs';
import { landIn } from '../shared/lists.mjs';
import { many } from '../shared/runs.mjs';
import { army, size } from './army.mjs';
import { siege } from './siege.mjs';
import { caution, cutsSiege, fed, onTheWay, raidCarts } from './supply.mjs';

const day = firstFood();
// The army of Solvano walks to Labrig, past Borsera, Basboca and Datruca.
const ON_THE_WAY = ['Borsera', 'Basboca', 'Datruca'];
const world = (hate = 10, ruler = {}) => {
  const food = { ...structuredClone(day), marches: [] };
  for (const name of ON_THE_WAY) feel(food, name, 'Solvano', hate);
  Object.assign(landIn(food.lands, 'Solvano').ruler = { ...landIn(food.lands, 'Solvano').ruler }, ruler);
  return food;
};
const marches = (hate, ruler) => many.slice(0, 200).map((seed) => {
  const food = world(hate, ruler), change = onTheWay(food, 'Solvano', 'Labrig', chance(seed));
  return { food, change, events: food.marches };
});
const count = (list, what) => list.filter(what).length;
const grain = (food) => ON_THE_WAY.reduce((all, name) => all + (landIn(food.lands, name)?.store ?? 0), 0);

test('war 46, war 47: places that hate the army take its carts more often than others', () => {
  const taken = (hate) => count(marches(hate), ({ events }) => events[0]?.carts);
  assert.ok(taken(10) > 2 * taken(0), `${taken(10)} against ${taken(0)}`);
  const host = army('Solvano', 900);
  const fight = raidCarts(world(), host, { name: 'Datruca', land: landIn(day.lands, 'Datruca') }, chance(1));
  assert.ok(fight.dead + fight.guards > 0);
});

test('war 48: an army that loses its carts takes grain, and the town hates it much more', () => {
  const lost = marches(10).find(({ events }) => events[0]?.carts && events[0].fields.length);
  const [town] = lost.events[0].fields;
  assert.ok(grain(lost.food) < grain(day) + size(army('Solvano', 900)));
  assert.ok(lost.food.feelings[Object.keys(lost.food.feelings).find((key) => key.includes(town) && key.includes('Solvano'))] >= 13);
  const thieves = (loyalty) => count(marches(10, { loyalty }), ({ events }) => events[0]?.fields.length && !events[0].carts);
  assert.ok(thieves(1) > thieves(10), `${thieves(1)} against ${thieves(10)}`);
});

test('war 49: places on the way cut the food of a siege camp, and the siege ends sooner', () => {
  const host = army('Solvano', 900);
  const cuts = (hate) => count(many.slice(0, 200), (seed) => cutsSiege(world(hate, { loyalty: 5 }), host, 'Solvano', 'Labrig', chance(seed)));
  assert.ok(cuts(10) > 0);
  const camp = (side) => siege(side, army('Labrig', 0), 'Labrig', 900, chance(3)).days;
  assert.ok(camp(fed(host, { siege: 0.1 })) <= 30);
});

test('war 50: an army without enough food goes home or fights with less hope', () => {
  const short = marches(10).filter(({ change }) => change.home || change.weaker);
  assert.ok(short.some(({ change }) => change.home) && short.some(({ change }) => change.weaker));
  assert.equal(fed({ hope: 5 }, { weaker: 2 }).hope, 3);
});

test('war 51: a clever ruler thinks of the hostile places on the way', () => {
  assert.ok(caution(world(10, { cleverness: 10 }), 'Solvano', 'Labrig') < caution(world(10, { cleverness: 2 }), 'Solvano', 'Labrig'));
  assert.equal(caution(world(-10), 'Solvano', 'Labrig'), 1);
});
