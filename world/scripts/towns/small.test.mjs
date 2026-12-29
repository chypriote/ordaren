// Small things that happen all the time.
// node --test world/scripts/towns/small.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many, once } from '../shared/runs.mjs';
import { firstFood } from '../food/food.mjs';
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
  const robbed = once((bandits) => count(seen((land, food) => { food.bandits.Neresol = bandits * food.firstBandits.Neresol; }), 'a bandit brings the cart back'));
  assert.ok(robbed(3) > 2 * robbed(0.5), `${robbed(3)} and ${robbed(0.5)}`);
  assert.ok(count(seen(() => {}, [{ what: 'bad harvest', region: 'Neresol' }]), 'a Levren waits at the road') > 2 * count(seen(() => {}), 'a Levren waits at the road'));
  const wrong = 'a judge says that the judgement was wrong';
  assert.ok(count(seen(() => {}, [{ what: 'a judgement', land: 'Bandur', region: 'Neresol' }]), wrong) > 0);
  assert.equal(count(good, wrong), 0);
});
