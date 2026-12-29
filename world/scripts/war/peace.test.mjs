// The peace after a war.
// node --test world/scripts/war/peace.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { firstFood } from '../food/food.mjs';
import { quarrel } from '../food/hunger.mjs';
import { decides } from '../people/seats.mjs';
import { many, once } from '../shared/runs.mjs';
import { afterWars } from './after.mjs';

// The first day in a later year, with a change for all rulers.
const day = (rulers = {}) => {
  const food = firstFood();
  Object.assign(food, { year: 20, half: 1 });
  for (const land of food.lands) if (land.ruler) land.ruler = { ...(decides(food.folk, land.name) ?? land.ruler), ...rulers };
  return food;
};

// What happens around these events, in many worlds.
const seen = (what, events, change = () => {}, rulers = {}, seeds = many.slice(0, 300)) => seeds.flatMap((seed) => {
  const food = day(rulers), told = [];
  change(food);
  const attacks = afterWars(food, food.lands, events, chance(seed), (event) => told.push(event));
  return told.filter((event) => event.what === what).map((event) => ({ ...event, food, attacks }));
});

test('war 34: a peace hides the worst point, and the children fight for it', () => {
  const fight = (town) => [{ what: 'attack', who: 'Ferrun', land: 'Foscar', town, villages: 0, dead: { Ferrun: 800, Foscar: 900 } }];
  const angry = (food) => { food.feelings['Ferrun and Foscar'] = 6; };
  assert.equal(seen('a peace with one hard sentence', fight(true), angry).length, 0);
  const peaces = seen('a peace with one hard sentence', fight(false), angry);
  assert.ok(peaces.length > 10);
  const { food } = peaces[0];
  assert.ok(quarrel(food, 'Ferrun', 'Foscar') <= 1);
  const [{ wakes }] = food.peaces, told = [];
  assert.ok(wakes >= 40 && wakes <= 60);
  Object.assign(food, { year: wakes });
  afterWars(food, food.lands, [], chance(1), (event) => told.push(event));
  assert.ok(told.some(({ what }) => what === 'the old peace is read again'));
  assert.ok(quarrel(food, 'Ferrun', 'Foscar') >= 6);
});

test('war 36: the letter of peace comes too late more often on a long way', () => {
  const late = once((other) => seen('the peace comes too late', [{ what: 'a realm grows', land: 'Ferrun', other, won: false, how: 'field', dead: 500 }], undefined, {}, many).length);
  assert.ok(late('Lirost') > 3 * late('Tendelo'), `${late('Lirost')} and ${late('Tendelo')}`);
});
