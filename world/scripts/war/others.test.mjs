// node --test world/scripts/war/others.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { firstFood } from '../food/food.mjs';
import { fightFor } from '../food/hunger.mjs';
import { decides } from '../people/seats.mjs';
import { many, once } from '../shared/runs.mjs';
import { helpers, takesEmpty } from './others.mjs';

// The first day, with a change for some of the rulers.
const day = (rulers = {}) => {
  const food = firstFood();
  for (const land of food.lands) if (land.ruler) land.ruler = { ...(decides(food.folk, land.name) ?? land.ruler), ...rulers };
  return food;
};
const landIn = (food, town) => food.lands.find(({ name }) => name === town);
const seeds = many.slice(0, 150);

test('war 25: who hates one side clearly more comes to help the other one', () => {
  const sides = (food) => seeds.flatMap((seed) => Object.entries(helpers(food, food.lands, ['Ferrun', 'Foscar'], chance(seed)).against));
  const brave = sides(day({ courage: 9 }));
  assert.ok(brave.length > 40);
  // The boats of Vassarn pay a toll in Foscar.
  const from = (town) => brave.filter(([name]) => name === town).length;
  assert.ok(brave.filter(([name, { friend, enemy }]) => name === 'Vassarn' && friend === 'Ferrun' && enemy === 'Foscar').length === from('Vassarn'));
  // Narmay has a smaller quarrel, with Ferrun.
  assert.ok(from('Vassarn') > 2 * (brave.length - from('Vassarn')), `${from('Vassarn')} of ${brave.length}`);
  assert.ok(sides(day({ courage: 2 })).length < brave.length);
  const tired = day({ courage: 9 });
  for (const land of tired.lands) land.tired = 9;
  assert.equal(sides(tired).length, 0);
});

test('war 25: a friend comes too, more often when its ruler is loyal, and stays at home when it likes both sides', () => {
  const sides = (rulers, feelings) => seeds.flatMap((seed) => { const food = day(rulers); Object.assign(food.feelings, feelings); return Object.entries(helpers(food, food.lands, ['Ferrun', 'Foscar'], chance(seed)).against); }).filter(([name]) => name === 'Lumera');
  const loyal = sides({ loyalty: 9 }, { 'Foscar and Lumera': -3 });
  // The way from Lumera to the fight is 2,188 km, so its fighters come in about one of six wars.
  assert.ok(loyal.length > 20);
  for (const [, { friend, enemy, likes }] of loyal) assert.deepEqual([friend, enemy, likes], ['Foscar', 'Ferrun', true]);
  assert.ok(sides({ loyalty: 2 }, { 'Foscar and Lumera': -3 }).length < loyal.length);
  assert.equal(sides({ loyalty: 9 }, { 'Foscar and Lumera': -3, 'Ferrun and Lumera': -3 }).length, 0);
  // A small friendship brings somebody too, but seldom.
  const small = sides({ loyalty: 9 }, { 'Foscar and Lumera': -1.5 }).length;
  assert.ok(small > 0 && small < loyal.length / 2, `${small}`);
  assert.equal(sides({ loyalty: 9 }, {}).length, 0);
});

test('war 25: the helper has dead too, hates the other side less than before, and the side with help wins more often', () => {
  const fight = (seed) => { const food = day({ courage: 9 }); return { food, end: fightFor(food, food.lands, landIn(food, 'Ferrun'), landIn(food, 'Foscar'), { town: 'Foscar', villages: true, km: 995, hate: 8 }, chance(seed)) }; };
  const all = seeds.map(fight).filter(({ end }) => end.caught.length);
  const [helped, alone] = [true, false].map((help) => all.filter(({ end }) => Object.keys(end.against).length > 0 === help));
  assert.ok(helped.length > 20);
  for (const { food, end } of helped) for (const [name, { friend, enemy }] of Object.entries(end.against)) {
    assert.ok(end.dead[name] > 0 && end.dead[name] < end.dead[friend] * 3, name);
    assert.ok(food.feelings[[name, friend].sort().join(' and ')] < 0 && food.feelings[[name, enemy].sort().join(' and ')] > 0);
  }
  const won = (list) => list.filter(({ end }) => end.won).length / list.length;
  assert.ok(won(helped) > won(alone), `${won(helped)} and ${won(alone)}`);
});

test('war 26: a neighbor takes a town whose fighters are away, mostly an old enemy, but not its protector and not a friend', () => {
  const event = { what: 'attack', who: 'Malfan', land: 'Madrel', won: true, villages: 0 };
  const takes = (rulers, now = event, feelings = {}) => seeds.map((seed) => { const food = day(rulers); Object.assign(food.feelings, feelings); return takesEmpty(food, food.lands, now, chance(seed)); }).filter(Boolean);
  const all = takes({ ambition: 10 });
  assert.ok(all.length > 5);
  for (const { who, land, empty } of all) assert.ok(land === 'Malfan' && empty === 'Madrel' && !['Foscar', 'Madrel'].includes(who), who);
  // Without ambition, only a neighbor with a quarrel comes, and seldom.
  assert.ok(takes({ ambition: 4 }).length < all.length / 3);
  const from = (list) => list.filter(({ who }) => who === 'Ferrun').length;
  const [hate, nothing, likes] = [6, 0, -3].map((much) => from(takes({ ambition: 7 }, event, { 'Ferrun and Malfan': much })));
  assert.ok(hate > 2 * nothing && nothing > 0, `${hate} and ${nothing}`);
  assert.ok(likes < nothing, `${likes}`);
  assert.equal(takes({ ambition: 10 }, { ...event, empty: 'Bomola' }).length, 0);
  assert.equal(takes({ ambition: 10 }, { what: 'a realm grows', land: 'Malfan', other: 'Madrel', how: 'opens' }).length, 0);
});

test('war 26: a town without its fighters falls more often', () => {
  const falls = once((empty) => seeds.filter((seed) => { const food = day(); return fightFor(food, food.lands, landIn(food, 'Maigel'), landIn(food, 'Luscet'), { town: 'Luscet', km: 1080, hate: 5 }, chance(seed), { empty })?.town; }).length);
  assert.ok(falls(true) > 40 && falls(false) < 15, `${falls(true)} and ${falls(false)}`);
});
