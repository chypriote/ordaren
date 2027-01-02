// Who gets a great sword whose bearer is killed.
// node --test world/scripts/orders/lost.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAlive } from '../people/people.mjs';
import { chance } from '../shared/chance.mjs';
import { day, many } from '../shared/runs.mjs';
import { fights, side } from './knights.mjs';
import { lies, lostSwords, wins } from './lost.mjs';
import { bearersOf, seatOfOrder } from './splits.mjs';

const start = () => Object.assign(structuredClone(day), { year: 20 });
const bearer = (food, order = 'Severast') => bearersOf(food, order)[0];
// Who has the sword now, and did not have it on the first day.
const heirs = (food, sword) => Object.values(food.folk.all).filter((one) => isAlive(one) && one.sword === sword && !day.folk.all[one.id]);

test('orders 37: the side that kills a bearer takes the sword', () => {
  const food = start(), one = bearer(food), { sword } = one;
  wins(food, one, 'Belisond', chance(1));
  assert.deepEqual([one.order, one.sword], ['Belisond', sword]);
  for (const winner of ['the brigands', food.companies[0].name, 'Ferrun']) {
    const food = start(), one = bearer(food), { sword } = one;
    wins(food, one, winner, chance(1));
    const [heir] = heirs(food, sword);
    assert.ok(!one.sword && heir && !heir.order);
  }
  // Also the last sword of an order.
  const alone = start(), [last, ...others] = bearersOf(alone, 'Severast');
  for (const other of others) other.sword = '';
  wins(alone, last, 'Belisond', chance(1));
  assert.equal(last.order, 'Belisond');
  // Knights die in a battle, and no sword of them stays in their order when the other order wins.
  let fallen = 0;
  for (const seed of many.slice(0, 200)) {
    const food = start(), before = bearersOf(food, 'Severast');
    const { won } = fights(food, side(food, 'Belisond'), side(food, 'Severast'), chance(seed));
    const dead = before.filter((one) => !isAlive(one));
    if (!won || !dead.length) continue;
    fallen += dead.length;
    assert.ok(dead.every((one) => one.order === 'Belisond'));
  }
  assert.ok(fallen > 0);
});

const takes = (seed) => {
  const food = start(), events = [], one = bearer(food), { sword } = one;
  lies(food, one, seatOfOrder(food, 'Severast'), chance(seed), (event) => events.push(event), 'Zurragan');
  return { food, one, sword, events };
};

test('orders 38: everybody comes to a sword that lies, and who is near is there first most often', () => {
  const runs = many.slice(0, 200).map(takes);
  for (const { food, one, sword, events: [event] } of runs) {
    assert.equal(event.what, 'a lost sword is taken');
    assert.ok(!one.sword && !food.lost && heirs(food, sword).some(({ id }) => id === event.who));
  }
  const taken = runs.map(({ events: [{ land }] }) => land);
  assert.ok(new Set(taken).size > 5);
  assert.ok(taken.filter((name) => name === 'Severast').length > taken.length / 10);
});

test('orders 39: a sword that nobody can get to dies after 100 to 150 years', () => {
  const food = start(), events = [], one = bearer(food), tell = (event) => events.push(event);
  const back = { lands: food.lands, companies: food.companies, all: food.orders.all };
  Object.assign(food, { lands: [], companies: [] });
  food.orders.all = {};
  lies(food, one, 'Ferrun', chance(1), tell, 'Zurragan');
  assert.equal(food.lost.length, 1);
  food.year += 99;
  lostSwords(food, chance(2), tell);
  assert.equal(food.lost.length, 1);
  food.year += 52;
  food.lands = back.lands;
  lostSwords(food, chance(3), tell);
  assert.deepEqual([food.lost, events.map(({ what }) => what)], [[], ['a lost sword dies']]);
});
