// Knights who leave their order: why, where they go, and who hunts them.
// node --test world/scripts/orders/leaving.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAlive } from '../people/people.mjs';
import { chance } from '../shared/chance.mjs';
import { day, many } from '../shared/runs.mjs';
import { depart, honorable, leavings } from './leaving.mjs';
import { bearersOf, leaderOf, seatOfOrder } from './splits.mjs';

// Each seed is one try: some knights leave, and what happens to them.
const tries = (why, change = () => {}, order = 'Severast', count = 40) => many.slice(0, count).map((seed) => {
  const food = structuredClone(day), events = [];
  food.year = 20;
  change(food);
  depart(food, food.orders.all[order], 20, why, chance(seed), (event) => events.push(event));
  const [left] = events;
  return { food, events, left, one: food.folk.all[left.who] };
});
const goes = (runs, where) => runs.filter(({ left }) => left.goes === where).length;

test('orders 31: a named knight leads the ones who go, seldom a sword bearer, and who has a sword takes it', () => {
  const runs = tries('no pay');
  assert.ok(runs.every(({ left, one }) => isAlive(one) && left.leave === 20 && left.takes === (one.sword ? 'living' : one.deadSword ? 'dead' : '')));
  const bearers = runs.filter(({ left }) => left.takes === 'living').length;
  assert.ok(bearers < runs.length / 3 && runs.some(({ left }) => left.takes === 'dead'));
  assert.ok(tries('a dead sword').every(({ one }) => one.loyalty >= 5 || one.sword));
});

test('orders 32: an ambitious knight leaves who is passed over for a sword', () => {
  assert.ok(tries('passed over').every(({ one }) => one.ambition >= 7 && !one.sword && !one.deadSword));
  const food = structuredClone(day), events = [], luck = chance(1);
  food.year = 20;
  // Each year the swords go to knights who did not have one.
  for (let year = 0; year < 40; year++) {
    for (const order of Object.values(food.orders.all)) order.had = [];
    leavings(food, luck.at(year), (event) => events.push(event));
  }
  const passed = events.filter(({ why }) => why === 'passed over').map(({ who }) => food.folk.all[who].loyalty);
  assert.ok(passed.length && passed.filter((loyalty) => loyalty <= 5).length > 0.6 * passed.length);
});

test('orders 33: a loyal knight goes to an order, a company or a town, and a knight with little loyalty to a company', () => {
  const runs = tries('no pay', () => {}, 'Severast', 200);
  assert.ok(goes(runs, 'order') && goes(runs, 'company') && goes(runs, 'town') === 0);
  assert.ok(runs.filter(({ one, left }) => one.loyalty < 5 && !left.made).every(({ left }) => left.goes !== 'order' && left.goes !== 'town'));
  assert.ok(runs.filter(({ left }) => left.goes === 'order').every(({ food, left }) => honorable(food, food.orders.all[left.into])));
  const alone = tries('no pay', (food) => { food.companies = []; for (const order of Object.values(food.orders.all)) order.shamed = leaderOf(food, order.name).id; });
  assert.ok(alone.some(({ food, left }) => left.made && food.companies[0].many > 50 && food.companies[0].who === left.who));
  const armies = tries('no pay', (food) => { food.customs.has['armies that fight all year'] = Object.fromEntries(food.lands.map(({ name }) => [name, 1])); });
  const captain = armies.find(({ left }) => left.goes === 'town');
  assert.equal(captain.food.lands.find(({ name }) => name === captain.left.into).captain, captain.left.who);
});

// A knight with a living sword has left, and nobody else.
const runaway = (change) => {
  const food = structuredClone(day), events = [];
  food.year = 20;
  const [one] = bearersOf(food, 'Severast').filter(({ id }) => !food.folk.seats.some(({ holder }) => holder === id));
  Object.assign(one, { order: '', home: seatOfOrder(food, 'Severast') });
  food.orders.runaways = [{ who: one.id, from: 'Severast', why: 'no pay', since: 19, lost: 0 }];
  food.companies = [];
  for (const order of Object.values(food.orders.all)) order.had = undefined;
  change(food, one);
  return { food, one, events };
};
const hunted = (change, count = 200) => many.slice(0, count).flatMap((seed) => {
  const { food, events } = runaway(change);
  leavings(food, chance(seed), (event) => events.push(event));
  return events.filter(({ what }) => what === 'a hunt').map((event) => ({ ...event, food }));
});

test('orders 34: all orders hunt a knight with a sword, and only the old one a knight without', () => {
  assert.ok(new Set(hunted(() => {}).map(({ land }) => land)).size > 2);
  const without = hunted((food, one) => { one.sword = ''; });
  assert.ok(without.length && without.every(({ land }) => land === 'Severast'));
});

test('orders 35: a poor order, a far camp and each lost hunt make a hunt less likely', () => {
  const often = hunted(() => {}).length;
  assert.ok(hunted((food) => { for (const order of Object.values(food.orders.all)) order.poor = true; }).length < often);
  assert.ok(hunted((food, one) => { one.home = 'Piassut'; }).length < often);
  assert.ok(hunted((food) => { food.orders.runaways[0].lost = 5; }).length < often);
});

test('orders 36: a hunt is a fight, sometimes to death, and the winner keeps the sword', () => {
  const hunts = hunted(() => {}, 600);
  assert.ok(hunts.some(({ won, dead }) => won && dead) && hunts.some(({ won }) => !won));
  for (const { food, won, who, land } of hunts) if (won) {
    assert.ok(!food.folk.all[who].sword);
    assert.ok(bearersOf(food, land).some(({ id }) => !day.folk.all[id]));
  }
});
