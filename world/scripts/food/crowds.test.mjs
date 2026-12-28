// node --test world/scripts/food/crowds.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { decides } from '../people/seats.mjs';
import { firstFood } from './food.mjs';
import { crowdsYear, stands } from './crowds.mjs';

const landIn = (food, town) => food.lands.find(({ name }) => name === town);

// The first day in a later year, with rulers who have names.
const day = (change = () => {}) => {
  const food = firstFood();
  Object.assign(food, { year: 20, half: 1 });
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
  change(food);
  return food;
};

// What the crowds do after these events, in many worlds.
const seen = (what, events, change, seeds = many.slice(0, 300)) => seeds.flatMap((seed) => {
  const food = day(change), told = [], tell = (event) => told.push(event);
  crowdsYear(food, food.lands, events, chance(seed), tell, tell);
  return told.filter((event) => event.what === what).map((event) => ({ ...event, food }));
});

const rising = (land, how, more = {}) => ({ what: 'rising', land, how, region: 'Tranelle', ...more });

test('food 16: guards put their spears down more often in a town that obeys little', () => {
  const crowds = (obeys) => many.map((seed) => stands({ name: 'Ferrun', obeys, people: 100000 }, rising('Ferrun', 'falls'), chance(seed))).filter(({ what }) => what === 'a crowd without weapons');
  const downs = (obeys) => crowds(obeys).filter(({ how, dead }) => how === 'gives in' && !dead).length;
  assert.ok(crowds(5).length > 100 && crowds(5).length < 200);
  assert.ok(downs(2) > 3 * downs(8), `${downs(2)} and ${downs(8)}`);
  assert.ok(crowds(5).some(({ how, dead }) => how === 'beats them' && dead > 0));
});

test('food 17: a rising spreads to hungry towns near it', () => {
  const change = (hungry) => (food) => { for (const land of food.lands) if (land.ruler) Object.assign(land, { hungry, obeys: 2 }); };
  const spread = seen('the villages follow', [rising('Ferrun', 'falls')], change(3));
  assert.ok(spread.length > 50 && spread.every(({ towns }) => !towns.includes('Ferrun')));
  assert.equal(seen('the villages follow', [rising('Ferrun', 'falls')], change(0)).length, 0);
  assert.equal(seen('the villages follow', [rising('Ferrun', 'gives in')], change(3)).length, 0);
});

test('food 18: after the leaders of a rising hang, the town can rise again', () => {
  const after = (years, seed) => {
    const food = day((one) => { one.martyrs = [{ town: 'Ferrun', year: 20 - years }]; landIn(one, 'Ferrun').obeys = 2; }), told = [];
    crowdsYear(food, food.lands, [], chance(seed), (event) => told.push(event), (event) => told.push(event));
    return told.some(({ what }) => what === 'a dead leader');
  };
  assert.ok(many.some((seed) => after(2, seed)));
  assert.ok(!many.some((seed) => after(9, seed)));
  const food = day();
  crowdsYear(food, food.lands, [rising('Ferrun', 'beats them')], chance(1), () => {}, () => {});
  assert.deepEqual(food.martyrs, [{ town: 'Ferrun', year: 20 }]);
});

test('food 19: rulers who came by a rising become hard, more often with little loyalty', () => {
  const came = (food) => crowdsYear(food, food.lands, [rising('Ferrun', 'falls', { next: {} })], chance(1), () => {}, () => {});
  const hard = (loyalty) => seen('the new rulers become hard', [], (food) => {
    const land = landIn(food, 'Ferrun');
    land.ruler = { ...land.ruler, loyalty };
    came(food);
    food.upstarts[0].year = 0;
  }, many);
  assert.ok(hard(2).length > 2 * hard(9).length, `${hard(2).length} and ${hard(9).length}`);
  const food = day();
  came(food);
  assert.equal(food.upstarts.length, 1);
});

test('food 20: after a great sickness, a town with little trust blames the town of its name', () => {
  const sickness = [{ what: 'a great sickness', region: 'Tranelle', other: 'Foscar' }];
  const blamed = (trust) => seen('somebody is blamed', sickness, (food) => { for (const land of food.lands) if (land.ruler) land.trust = trust; });
  const afraid = blamed(2);
  assert.ok(afraid.length > 2 * blamed(9).length, `${afraid.length}`);
  assert.ok(afraid.every(({ land, other, many: count }) => other === 'Foscar' && land !== 'Foscar' && count > 0));
});
