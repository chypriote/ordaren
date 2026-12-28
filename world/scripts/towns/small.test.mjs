// node --test world/scripts/towns/small.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { firstFood } from '../food/food.mjs';
import { decides } from '../people/seats.mjs';
import { smallThings } from './small.mjs';

test('towns 15: small things happen all the time, each more often with its cause', () => {
  const seen = (change, events = []) => many.flatMap((seed) => {
    const food = firstFood(), told = [];
    const land = food.lands.find(({ name }) => name === 'Bandur');
    change(land, food);
    smallThings(food, [land], events, chance(seed), (event) => told.push(event.what));
    return told;
  });
  const count = (all, what) => all.filter((one) => one === what).length;
  const good = seen((land) => Object.assign(land, { store: land.full, hungry: 0, training: 9, hope: 9 }));
  const bad = seen((land) => Object.assign(land, { store: 0, hungry: 3, training: 1, hope: 1 }));
  for (const what of ['two villages pay for a wedding', 'a champion loses to a cook', 'three villages call an old one their own']) assert.ok(count(good, what) > 3 * count(bad, what) && count(good, what) > 0, what);
  for (const what of ['a well is sweet again', 'twins take turns as one guard']) assert.ok(count(good, what) > 0, what);
  const robbed = (bandits) => count(seen((land, food) => { food.bandits.Neresol = bandits * food.firstBandits.Neresol; }), 'a bandit brings the cart back');
  assert.ok(robbed(3) > 2 * robbed(0.5), `${robbed(3)} and ${robbed(0.5)}`);
  assert.ok(count(seen(() => {}, [{ what: 'bad harvest', region: 'Neresol' }]), 'a Levren waits at the road') > 2 * count(seen(() => {}), 'a Levren waits at the road'));
  const wrong = 'a judge says that the judgement was wrong';
  assert.ok(count(seen(() => {}, [{ what: 'a judgement', land: 'Bandur', region: 'Neresol' }]), wrong) > 0);
  assert.equal(count(good, wrong), 0);
});

test('towns 16: a village stops work, and the rule goes away or three hang', () => {
  const stops = (cleverness) => many.flatMap((seed) => {
    const food = firstFood(), told = [];
    const land = food.lands.find(({ name }) => name === 'Bandur'), before = land.people;
    land.ruler = { ...decides(food.folk, 'Bandur'), cleverness, loyalty: 5 };
    smallThings(food, [land], [], chance(seed), (event) => told.push(event));
    return told.filter(({ what }) => what === 'a village stops work').map((event) => ({ ...event, gone: before - land.people, obeys: land.obeys }));
  });
  const stupid = stops(2);
  assert.ok(stupid.length > 2 * stops(9).length, `${stupid.length}`);
  assert.ok(stupid.some(({ goes, gone }) => goes && !gone) && stupid.some(({ goes, gone }) => !goes && gone === 3));
});
