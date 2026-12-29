// A held town that rises, and a small quarrel or a robbed town that brings a neighbor in.
// node --test world/scripts/war/after.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { firstFood } from '../food/food.mjs';
import { decides } from '../people/seats.mjs';
import { many } from '../shared/runs.mjs';
import { afterWars } from './after.mjs';

const landIn = (food, town) => food.lands.find(({ name }) => name === town);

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

test('realms 18: a held town rises more often when it obeys little, and only when the ruler marches', () => {
  const holds = (obeys) => (food) => { for (const town of ['Narmay', 'Boccalt']) Object.assign(landIn(food, town), { holder: 'Ferrun', obeys, since: 19 }); };
  const marches = [{ what: 'a realm grows', land: 'Ferrun', other: 'Foscar', how: 'field', dead: 0 }];
  const low = seen('a held town rises', marches, holds(2));
  assert.ok(low.length > 2 * seen('a held town rises', marches, holds(8)).length);
  assert.equal(seen('a held town rises', [{ ...marches[0], how: 'opens' }], holds(2)).length, 0);
  assert.ok(low.some(({ free }) => free) && low.some(({ free }) => !free));
  for (const { food, land, free } of low) assert.equal(landIn(food, land).holder, free ? null : 'Ferrun');
});

test('war 32: a small quarrel brings the protector into a war with a neighbor', () => {
  const quarrels = seen('a small quarrel', [], undefined, {}, many);
  assert.ok(quarrels.length > 0);
  for (const { land, other, to, dead, attacks } of quarrels) {
    assert.ok(dead > 0 && other !== to && land !== to);
    assert.ok(attacks.some((attack) => attack.who === other && attack.land === to));
  }
});

test('war 33: a robbed town calls a neighbor, and an ambitious one with little loyalty stays', () => {
  const robbed = [{ what: 'brigands rob villages', land: 'Vassarn', won: true }];
  const stays = (ambition, loyalty) => seen('a helper stays', robbed, undefined, { ambition, loyalty }, many);
  const greedy = stays(9, 2);
  assert.ok(greedy.length > 3 * stays(3, 9).length, `${greedy.length}`);
  for (const { food, other } of greedy) assert.equal(landIn(food, 'Vassarn').holder, other);
});
