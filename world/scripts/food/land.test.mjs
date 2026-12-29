// node --test world/scripts/food/land.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { decides } from '../people/seats.mjs';
import { firstFood } from './food.mjs';
import { landYear } from './land.mjs';

const landIn = (food, town) => food.lands.find(({ name }) => name === town);

// The first day in a later year, with rulers who have names.
const day = (change = () => {}) => {
  const food = firstFood();
  Object.assign(food, { year: 20, half: 1 });
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
  change(food);
  return food;
};
const people = (food) => food.lands.reduce((all, land) => all + land.people, 0);

// What happens to the land after these events, in many worlds.
const seen = (what, events, change, seeds = many.slice(0, 300)) => seeds.flatMap((seed) => {
  const food = day(change), before = people(food), told = [];
  landYear(food, food.lands, events, chance(seed), (event) => event && told.push(event), () => 5);
  return told.filter((event) => event.what === what).map((event) => ({ ...event, food, gone: before - people(food) }));
});

test('food 21: after lava, a part of a town walks away, and each one arrives or dies', () => {
  const walks = seen('a town walks away', [{ what: 'the Tremor walks', land: 'Zommar' }], undefined, many);
  assert.ok(walks.length > 50 && walks.every(({ other, went }) => other === 'Zommar' && went > 0));
  assert.deepEqual([...new Set(walks.map(({ how }) => how))].sort(), ['dies', 'serves', 'takes']);
  assert.equal(seen('a town walks away', [{ what: 'hunger', land: 'Zommar', region: 'Neresol', miss: 0.1 }]).length, 0);
});

test('food 22: strangers stay, leave or go, and only a town that obeys little hangs who said yes', () => {
  const events = [{ what: 'hunger', land: 'Ferrun', to: 'Foscar', leave: 3000, bandits: 100 }];
  const came = (obeys) => seen('strangers stay one winter', events, (food) => { Object.assign(landIn(food, 'Foscar'), { obeys, welcome: 2 }); }, many);
  const hanged = (obeys) => came(obeys).filter(({ end }) => end === 'hanged').length;
  assert.ok(came(5).length > 0 && came(5).every(({ land, other }) => land === 'Foscar' && other === 'Ferrun'));
  assert.ok(hanged(2) > hanged(9), `${hanged(2)} and ${hanged(9)}`);
});

test('food 23: a proud ruler builds a hall that falls, once in a city', () => {
  const falls = (ambition, fallen = []) => seen('a great building falls', [], (food) => {
    food.fallen = [...fallen];
    const land = landIn(food, 'Benarve');
    land.ruler = { ...land.ruler, ambition };
  }, Array.from({ length: 2000 }, (_, i) => i + 1)).filter(({ land }) => land === 'Benarve');
  assert.ok(falls(10).length > 2 * falls(5).length, `${falls(10).length} and ${falls(5).length}`);
  assert.ok(falls(10).every(({ dead, gone }) => dead > 0 && gone >= dead));
  assert.equal(falls(10, ['Benarve']).length, 0);
});

test('food 25: the guards of a caravan rob it, and the town then takes no strangers', () => {
  const robbed = seen('the guards are the bandits', [], undefined, many);
  assert.ok(robbed.length > 0 && robbed.some(({ warns }) => warns) && robbed.some(({ warns }) => !warns));
  for (const { land, food } of robbed) assert.ok(landIn(food, land).shut > food.year);
  const events = [{ what: 'hunger', land: 'Ferrun', to: 'Foscar', leave: 3000, bandits: 100 }];
  assert.equal(seen('strangers stay one winter', events, (food) => { landIn(food, 'Foscar').shut = 40; }, many).length, 0);
});
