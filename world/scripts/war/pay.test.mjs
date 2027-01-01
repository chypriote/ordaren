// Tests the rules about the pay of soldiers and ransoms.
//
//   node --test world/scripts/war/pay.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { chance } from '../shared/chance.mjs';
import { landIn } from '../shared/lists.mjs';
import { many } from '../shared/runs.mjs';
import { seatOfTown } from '../people/seats.mjs';
import { coinsOf } from '../trade/chest.mjs';
import { army, size } from './army.mjs';
import { owes, payOf, payYear, share, takes } from './pay.mjs';

// Foscar with soldiers all year.
const first = (stats = {}, change = () => {}) => {
  const food = firstFood(), land = landIn(food.lands, 'Foscar');
  food.customs.has['armies that fight all year'] = { Foscar: 1 };
  Object.assign(food.folk.all[seatOfTown(food.folk, 'Foscar').holder], stats);
  land.ruler = food.folk.all[seatOfTown(food.folk, 'Foscar').holder];
  change(food, land);
  return { food, land };
};
const pay = (food, seed = 1) => { const events = []; payYear(food, chance(seed), (event) => events.push(event)); return events; };

test('war 42: a ruler takes a part of the chest, and an ambitious one takes more', () => {
  assert.ok(share({ ambition: 1 }) < share({ ambition: 10 }) && share({ ambition: 10 }) <= 0.3);
});

test('war 42: a ransom is paid over years, and a winner takes a large part of a chest', () => {
  const { food, land } = first();
  const winner = landIn(food.lands, 'Ferrun'), had = coinsOf(winner);
  owes(land, winner, 1e6);
  pay(food);
  assert.ok(coinsOf(winner) > had && land.owes[0].grams < 1e6);
  const before = coinsOf(land);
  takes(land, winner);
  assert.ok(coinsOf(land) < before && coinsOf(land) > before / 2);
});

test('war 43: soldiers are farmers, they cost grain and metal, and they walk with the army', () => {
  const { food, land } = first();
  pay(food);
  assert.ok(land.soldiers > 0 && land.used > 0);
  const [with_, without] = [{ Foscar: land }, {}].map((now) => army('Foscar', 100, now));
  assert.ok(with_.fighters.soldiers > without.fighters.soldiers && Math.abs(size(with_) - size(without)) <= 2);
  assert.ok(payOf({ price: 4 }) > payOf({ price: 1 }) && payOf({ price: 1, asks: { metal: 4000 } }) > payOf({ price: 1 }));
  const other = first();
  delete other.food.customs.has['armies that fight all year'];
  pay(other.food);
  assert.ok(!other.land.soldiers);
});

test('war 44: a clever ruler dismisses the soldiers whom the chest cannot pay', () => {
  const left = (cleverness) => many.slice(0, 200).filter((seed) => {
    const { food, land } = first({ cleverness, ambition: 5 }, (_, one) => { one.soldiers = 1500; });
    pay(food, seed);
    return land.unpaid;
  }).length;
  assert.ok(left(10) < left(1) / 2);
});

test('war 45: unpaid soldiers take over under an ambitious captain, or they leave', () => {
  const events = many.slice(0, 600).flatMap((seed) => {
    const { food } = first({ cleverness: 1 }, (_, one) => { one.soldiers = 1500; one.unpaid = 3; one.obeys = 3; });
    return pay(food, seed).map((event) => ({ ...event, food }));
  });
  const took = events.filter(({ what }) => what === 'soldiers take over');
  assert.ok(took.length > 0 && took.every(({ who, food }) => seatOfTown(food.folk, 'Foscar').holder === who));
  assert.ok(events.some(({ what }) => what === 'a company leaves') && events.some(({ what }) => what === 'soldiers leave'));
});
