// Acts of power: a peace, fighters without pay and a company that wins.
// node --test world/scripts/people/peace.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quarrel } from '../food/hunger.mjs';
import { many, yearWith } from '../shared/runs.mjs';
import { captainLeads, peaces } from './deeds.mjs';
import { newPerson } from './people.mjs';
import { seatOfTown } from './seats.mjs';

const landOf = (food, town) => food.lands.find(({ name }) => name === town);
const ruler = (food, town) => food.folk.all[seatOfTown(food.folk, town).holder];
const set = (food, town, stats) => Object.assign(ruler(food, town), stats);
// One year of one act, for many seeds.
const told = (step, what, change, news = [], count = 600) => many.slice(0, count).flatMap((seed) => {
  const { food, events } = yearWith(seed, news, step, change);
  return events.filter((event) => event.what === what).map((event) => ({ ...event, food }));
});

const war = (town, stats) => (food) => {
  food.fought['Coflens and Narmay'] = { since: 15, last: 20 };
  for (const one of ['Coflens', 'Narmay']) set(food, one, stats);
};

test('people 30: a ruler calls a peace at Selmarc, and a signed peace takes most of the quarrel away', () => {
  const loyal = told(peaces, 'a peace at Selmarc', war('Coflens', { loyalty: 9, cleverness: 9 }), [], 1000);
  const signed = loyal.find(({ signs }) => signs), failed = loyal.find(({ signs }) => !signs);
  const before = yearWith(1, [], () => {}).food;
  assert.ok(quarrel(signed.food, 'Coflens', 'Narmay') < quarrel(before, 'Coflens', 'Narmay') - 3);
  assert.ok(quarrel(failed.food, 'Coflens', 'Narmay') >= quarrel(before, 'Coflens', 'Narmay'));
  assert.ok(landOf(signed.food, 'Narmay').tired > 20);
  assert.ok(loyal.filter(({ signs }) => signs).length > loyal.length / 2);
  assert.ok(loyal.length > told(peaces, 'a peace at Selmarc', war('Coflens', { loyalty: 2, cleverness: 2 }), [], 1000).length);
  assert.equal(told(peaces, 'a peace at Selmarc', () => {}).length, 0);
});

// Soldiers of Coflens whom nobody pays leave with their captain.
const leaves = (food, luck, tell) => {
  const captain = newPerson(food.folk, luck, { home: 'Coflens', group: 'the soldiers of Coflens', is: 'captain', years: 30, ambition: 8, courage: 8 });
  captainLeads(food, landOf(food, 'Coflens'), captain, 300, luck, tell);
};

test('people 31: unpaid soldiers leave with a captain, and the roads have more bandits', () => {
  const left = told(leaves, 'a company leaves', (food) => set(food, 'Coflens', { loyalty: 2 }));
  const [{ food, many: fighters, who }] = left;
  assert.ok(food.folk.all[who].is === 'captain' && fighters > 0);
  assert.equal(food.bandits.Tranelle, food.firstBandits.Tranelle + fighters);
  assert.ok(left.filter(({ fights }) => fights).length > left.length * 0.8);
  const store = (event) => landOf(event.food, 'Coflens').store;
  assert.ok(store(left.find(({ wins }) => wins)) < store(left.find(({ wins }) => !wins)));
  assert.ok(left.every(({ fights, dead }) => fights === dead > 0));
});

test('people 42: a company that wins can take the seat or a bridge', () => {
  const left = told(leaves, 'a company leaves', (food) => set(food, 'Coflens', { loyalty: 2 }), [], 2000);
  const took = left.filter(({ end }) => end === 'the town'), bridge = left.filter(({ end }) => end === 'a bridge');
  assert.ok(took.length > 0 && bridge.length > 0 && left.every(({ wins, end }) => wins || !end));
  assert.ok(took.every(({ who, food }) => seatOfTown(food.folk, 'Coflens').holder === who));
  assert.ok(bridge.every(({ food }) => landOf(food, 'Coflens').toll === food.year + 5));
});

const before = () => yearWith(1, [], () => {}).food;
