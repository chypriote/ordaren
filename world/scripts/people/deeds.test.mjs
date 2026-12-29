// Acts of work, faith and danger.
// node --test world/scripts/people/deeds.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quarrel } from '../food/hunger.mjs';
import { many, yearWith } from '../shared/runs.mjs';
import { judge } from '../towns/judge.mjs';
import { chance } from '../shared/chance.mjs';
import { builders, escapes, givers, priests, statues, threats } from './deeds.mjs';
import { heirs, seatOfTown } from './seats.mjs';

const landOf = (food, town) => food.lands.find(({ name }) => name === town);
const ruler = (food, town) => food.folk.all[seatOfTown(food.folk, town).holder];
const set = (food, town, stats) => Object.assign(ruler(food, town), stats);
// One year of one act, for many seeds.
const told = (step, what, change, news = [], count = 600) => many.slice(0, count).flatMap((seed) => {
  const { food, events } = yearWith(seed, news, step, change);
  return events.filter((event) => event.what === what).map((event) => ({ ...event, food }));
});

test('towns 13: a burned mill takes grain from the town', () => {
  const store = (crime) => {
    const { food } = yearWith(1, [], () => {});
    const land = landOf(food, 'Solvano');
    const before = land.store;
    judge(food, land, chance(1), () => {}, { crime, rich: false, how: 'works' });
    return land.store / before;
  };
  assert.ok(Math.abs(store('burned a mill') - 0.9) < 0.001);
  assert.equal(store('killed a neighbor'), 1);
});

const hunger = [{ what: 'hunger', land: 'Solvano' }];
const before = () => yearWith(1, [], () => {}).food;

test('people 35: after a hunger, a ruler builds a mill, and the town works more fields', () => {
  const clever = told(builders, 'a new mill or ditch', (food) => set(food, 'Solvano', { cleverness: 10 }), hunger, 2000);
  assert.ok(clever[0].mill && landOf(clever[0].food, 'Solvano').fields > landOf(before(), 'Solvano').fields);
  assert.ok(clever.length > told(builders, 'a new mill or ditch', (food) => set(food, 'Solvano', { cleverness: 1 }), hunger, 2000).length);
  assert.equal(told(builders, 'a new mill or ditch', () => {}).length, 0);
});

test('people 36: after a won war, a ruler puts up a statue, and the town is more famous', () => {
  const won = [{ what: 'attack', land: 'Narmay', who: 'Coflens', won: true }];
  const [first] = told(statues, 'a statue', (food) => { set(food, 'Coflens', { ambition: 10 }); landOf(food, 'Coflens').hungry = 3; }, won, 1000);
  assert.equal(first.land, 'Coflens');
  assert.equal(landOf(first.food, 'Coflens').fame, Math.min(10, landOf(before(), 'Coflens').fame + 1));
  assert.equal(landOf(first.food, 'Coflens').obeys, landOf(before(), 'Coflens').obeys - 1);
});

test('people 37: in a hunger, somebody of Rommola gives everything to the town', () => {
  const believe = (food) => { food.faith.shares.Solvano.Rommola = 0.8; };
  const [first] = told(givers, 'somebody gives everything away', believe, hunger, 1000);
  assert.ok(landOf(first.food, 'Solvano').store > landOf(before(), 'Solvano').store && first.food.faith.shares.Solvano.Rommola > 0.8);
  assert.equal(first.food.folk.all[first.who].is, 'monk');
  assert.equal(told(givers, 'somebody gives everything away', (food) => { delete food.faith.shares.Solvano.Rommola; }, hunger).length, 0);
});

test('people 38: a child of a ruling family becomes a priest, and takes no seat', () => {
  const all = told(priests, 'a child becomes a priest', () => {}, [], 3000);
  assert.ok(all.length > 0);
  for (const { food, who, holds } of all) {
    const seat = food.folk.seats.find(({ holder }) => holder === holds);
    assert.ok(food.folk.all[who].is === 'priest' && !heirs(food.folk, seat).some(({ id }) => id === who));
  }
});

test('people 39: somebody sells a secret to an enemy, who says it aloud', () => {
  const secret = (food) => { food.folk.secrets = [{ what: 'murder', who: ruler(food, 'Coflens').id, land: 'Coflens', since: 15, victim: 'Nobody', blamed: null }]; food.feelings['Coflens and Narmay'] = 10; };
  const [first] = told(threats, 'a secret is sold', secret, [], 2000);
  const start = yearWith(1, [], () => {}, secret).food;
  assert.equal(first.other, 'Narmay');
  assert.equal(first.food.folk.secrets.length, 0);
  assert.ok(quarrel(first.food, 'Coflens', 'Narmay') >= quarrel(start, 'Coflens', 'Narmay'));
});

test('people 40: a farmer who was sold comes home, and the town hates the seller more', () => {
  const sale = [{ what: 'prisoners go to the mines', land: 'Coflens', other: 'Boccalt', sold: 100 }];
  const [first] = told(escapes, 'a farmer escapes the mines', () => {}, sale);
  assert.ok(quarrel(first.food, 'Boccalt', 'Coflens') > quarrel(before(), 'Boccalt', 'Coflens'));
  assert.equal(landOf(first.food, 'Boccalt').obeys, Math.max(1, landOf(before(), 'Boccalt').obeys - 0.5));
});
