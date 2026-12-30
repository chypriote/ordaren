// What the orders do after one of them cut a sacred tree.
// node --test world/scripts/magic/tree.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quarrel } from '../food/hunger.mjs';
import { bearersOf, leaderOf } from '../orders/splits.mjs';
import { chance } from '../shared/chance.mjs';
import { many, yearWith } from '../shared/runs.mjs';
import { makesSword } from './magic.mjs';
import { treeYear } from './tree.mjs';

const { food: first } = yearWith(1, [], () => {});
const others = Object.keys(first.orders.all).filter((name) => name !== 'Luctarond');
// Luctarond cut the tree of Acolinoi in the year 20. All other leaders have these stats.
const worlds = (stats, years = 12) => many.slice(0, 200).map((seed) => {
  const food = structuredClone(first), events = [];
  const sword = makesSword(food, food.orders.all.Luctarond, chance(seed).at('sword')).id;
  food.forest.closed = 20;
  food.magic.wood = { order: 'Luctarond', since: 18, done: true, cut: { order: 'Luctarond', by: leaderOf(food, 'Luctarond').id, grove: 'Acolinoi', since: 20, sword, answer: null } };
  for (const name of others) Object.assign(leaderOf(food, name), stats);
  for (food.year = 21; food.year <= 20 + years; food.year++) treeYear(food, chance(seed).at(food.year), (event) => events.push({ year: food.year, ...event }), makesSword);
  return { food, events, sword };
});
const loyal = worlds({ loyalty: 9, ambition: 2 }), greedy = worlds({ loyalty: 2, ambition: 9 });
const all = (list, what) => list.filter(({ events }) => events[0]?.what === what);

test('magic 21: loyal leaders stand together against the order that cut the tree', () => {
  const punished = all(loyal, 'the orders punish one of them');
  assert.ok(punished.length > 100 && all(loyal, 'the orders hunt together').length < 20, `${punished.length}`);
  const won = punished.filter(({ events: [one] }) => one.won), lost = punished.filter(({ events: [one] }) => !one.won);
  assert.ok(won.length > 10 && lost.length > 10, `${won.length} and ${lost.length}`);
  for (const { food, events: [one], sword } of won) {
    assert.ok(one.members.length > 1 && !one.members.includes('Luctarond'));
    assert.equal(food.orders.all.Luctarond.white, 0);
    assert.equal(food.magic.wood.law, one.year);
    if (one.back) assert.ok(!food.folk.all[sword].sword && bearersOf(food, 'Luctarond').length);
  }
  for (const { food } of lost) assert.ok(food.orders.all.Luctarond.white > 0 && !food.magic.wood.law);
});

test('magic 22: ambitious leaders go into the forest together, and a beaten grove stays empty', () => {
  const hunts = all(greedy, 'the orders hunt together');
  assert.ok(hunts.length > 100 && all(greedy, 'the orders punish one of them').length < 20, `${hunts.length}`);
  const won = hunts.filter(({ events: [one] }) => one.won);
  assert.ok(won.length > 10 && won.length < hunts.length - 10, `${won.length} of ${hunts.length}`);
  for (const { food, events: [one] } of won) {
    const grove = food.forest.groves.find(({ name }) => name === one.other), before = first.forest.groves.find(({ name }) => name === one.other);
    assert.ok(grove.people < before.people / 4 && grove.atFirst < before.atFirst / 4 && food.folk.all[one.holds].dead);
    assert.equal(food.magic.wood.dead, one.other);
    // Each order thinks that another one hides the secret.
    assert.ok(quarrel(food, one.members[0], one.members[1]) > quarrel(first, one.members[0], one.members[1]));
  }
});

test('magic 21, magic 22: they answer one time, and after many years nobody goes to war for a tree', () => {
  assert.ok([...loyal, ...greedy].every(({ events }) => events.length < 2));
  const years = loyal.flatMap(({ events }) => events.map(({ year }) => year - 20));
  assert.ok(years.filter((n) => n <= 6).length > 3 * years.filter((n) => n > 6).length);
});
