// node --test world/scripts/people/rulers.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { firstFood } from '../food/food.mjs';
import { STATS } from './people.mjs';
import { asleep, isCity, NO_RULER, touched, wakes } from './rulers.mjs';
import { housesOf, seatOfTown } from './seats.mjs';

const first = firstFood();
const familyOf = ({ folk }, holder) => Object.values(folk.all).filter(({ parents, spouse }) => parents.includes(holder) || spouse === holder);

test('people 43: each city has its rulers and their families from the first day', () => {
  const cities = first.lands.filter(({ name }) => isCity(name));
  assert.ok(cities.length > 20);
  for (const { name, region } of cities) {
    const seats = first.folk.seats.filter(({ land }) => land === name);
    const votes = region === 'Neresol' || ['Caldrun', 'Tagnova'].includes(name);
    assert.equal(seats.length, votes ? 1 + housesOf(name) : region === 'Tranelle' ? 1 : 4, name);
    assert.ok(seatOfTown(first.folk, name), name);
  }
  const holders = cities.flatMap(({ name }) => first.folk.seats.filter(({ land }) => land === name)).map(({ holder }) => holder);
  assert.ok(holders.filter((holder) => familyOf(first, holder).length).length > 0.8 * holders.length);
  // The first day is the same in each world.
  assert.deepEqual(firstFood().folk.seats, first.folk.seats);
});

test('people 44: a town has a named ruler, and a family only after something happens to it', () => {
  const towns = first.lands.filter(({ name, ruler }) => ruler?.asleep && !isCity(name));
  assert.ok(towns.length > 450);
  assert.ok(towns.every(({ ruler }) => ruler.name && STATS.every((stat) => ruler[stat] >= 1 && ruler[stat] <= 10)));
  assert.ok(towns.every(({ name }) => !seatOfTown(first.folk, name)));
  const food = structuredClone(first), [{ name, ruler }] = towns, seed = chance(1);
  wakes(food, name, seed);
  const seat = seatOfTown(food.folk, name), one = food.folk.all[seat.holder];
  assert.deepEqual([one.name, one.family, ...STATS.map((stat) => one[stat])], [ruler.name, ruler.family, ...STATS.map((stat) => ruler[stat])]);
  assert.ok(familyOf(food, one.id).length);
  // A town wakes only once.
  wakes(food, name, seed);
  assert.equal(food.folk.seats.filter(({ land }) => land === name).length, 1);
});

test('people 44: the next of the family follows a sleeping ruler, and the seed decides who it is', () => {
  const [town] = first.lands.filter(({ name, ruler }) => ruler?.family && !isCity(name) && ruler.asleep);
  const later = (seed) => asleep(town.name, 1141, chance(seed));
  assert.equal(later(1).family, town.ruler.family);
  assert.deepEqual(later(1), later(1));
  assert.ok(new Set([1, 2, 3, 4, 5].map((seed) => `${later(seed).name} ${later(seed).born}`)).size > 1);
});

test('people 44: small daily things do not wake a town, and a council has no ruler', () => {
  assert.deepEqual(touched({ what: 'hunger', land: 'Anova' }), []);
  assert.deepEqual(touched({ what: 'attack', land: 'Anova', who: 'Labrig' }), ['Anova', 'Labrig']);
  for (const name of NO_RULER) assert.equal(asleep(name, 1041), null);
});
