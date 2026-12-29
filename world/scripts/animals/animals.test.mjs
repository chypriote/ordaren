import { test } from 'node:test';
import assert from 'node:assert/strict';
import { danger, firstRoads } from '../orders/tolls.mjs';
import { ordersYear } from '../orders/orders.mjs';
import { harvest } from '../food/food.mjs';
import { chance } from '../shared/chance.mjs';
import { alone, day, many, rulers } from '../shared/runs.mjs';
import { carts, eaten, huntersYear, killed } from './hunters.mjs';

const BAD = [{ what: 'bad harvest', region: 'Varagne' }];
const comes = (seed, news, cleverness = 5) => {
  const food = structuredClone(day), events = [];
  Object.assign(food, { year: 20, news });
  for (const land of food.lands) if (land.ruler) land.ruler = { ...land.ruler, cleverness };
  huntersYear(food, chance(seed), (event) => events.push(event));
  return { food, events };
};
const all = (news, cleverness) => many.slice(0, 400).flatMap((seed) => comes(seed, news, cleverness).events);

test('animals 1: hunters come to the road only after a bad harvest, and only in that region', () => {
  assert.equal(all([]).length, 0);
  const events = all(BAD);
  assert.ok(events.length > 20 && events.every(({ region }) => region === 'Varagne'));
  assert.ok(Math.abs(killed(10000, true) / killed(10000) - 3) < 1e-9);
});

test('animals 2: who leaves the prey alone loses some grain now, and who kills the hunters loses much more later', () => {
  const preys = many.slice(0, 400).flatMap((seed) => comes(seed, BAD).food.lands.filter(({ prey }) => prey));
  const [kills, leaves] = [true, false].map((what) => preys.filter(({ prey }) => prey.kills === what));
  assert.ok(kills.length && leaves.length);
  for (const land of leaves) assert.ok(eaten(land, 20) > 0 && carts(land, 22) < 1 && eaten(land, 26) === 0 && carts(land, 26) === 1);
  for (const land of kills) assert.ok(eaten(land, 20) === 0 && carts(land, 21) === 1 && eaten(land, land.prey.from) > 2 * eaten(leaves[0], 20));
});

test('animals 2: a clever ruler more often leaves the prey alone', () => {
  const share = (cleverness) => { const events = all(BAD, cleverness); return events.filter(({ kills }) => kills).length / events.length; };
  assert.ok(share(3) > 1.5 * share(8));
});

test('animals 2: herds without hunters eat the grain of the town', () => {
  const store = (prey) => { const food = structuredClone(day); const land = food.lands.find(({ name }) => name === 'Vauquet'); if (prey) land.prey = prey; return harvest(food, chance(1)).food.lands.find(({ name }) => name === 'Vauquet').store; };
  assert.ok(store({ kills: true, since: -5, safe: -4, from: 0, until: 5 }) < store());
});

test('animals 3: about 250 people die in the farm valleys in a year, and fewer carts go on a dangerous road', () => {
  const people = day.lands.filter(({ region }) => ['Varagne', 'Neresol'].includes(region)).reduce((sum, land) => sum + land.people, 0);
  assert.ok(Math.abs(killed(people) - 250) < 10);
  const { food, events } = comes(many.find((seed) => comes(seed, BAD).events.length), BAD);
  const land = food.lands.find(({ name }) => name === events[0].land);
  assert.equal(land.people, day.lands.find(({ name }) => name === land.name).people);
  assert.ok(carts(land, 20) < 1);
});

test('animals 4: more caravans and fewer knights bring more attacks in the crevices, but not at the volcanoes', () => {
  const roads = firstRoads(), secorshon = roads.find(({ road }) => road === 'Secorshon'), orshon = roads.find(({ road }) => road === 'Orshon');
  assert.ok(danger({ ...secorshon, loud: 1.5 }) > danger(secorshon) && danger({ ...secorshon, loud: 0.5 }) < danger(secorshon));
  assert.ok(danger({ ...secorshon, knights: 0.3 }) > danger(secorshon));
  assert.equal(danger({ ...orshon, loud: 1.5 }), danger(orshon));
});

test('animals 4: an order that loses half of its knights has a more dangerous road one year later', () => {
  const lost = (knights) => { const { food } = alone(1, 1, ({ orders }) => { orders.all.Belisond.knights *= knights; }, [rulers, (food, luck, tell) => ordersYear(food, luck, tell)]); return danger(food.roads.find(({ road }) => road === 'Secorshon')); };
  assert.ok(lost(0.5) > 1.2 * lost(1));
});

test('animals 5: farmers kill the heat hunters after a bad summer, and years later a village is under lava', () => {
  const bad = [{ what: 'bad harvest', region: 'Neresol' }];
  const killers = (cleverness) => all(bad, cleverness).filter(({ what }) => what === 'the heat hunters are killed');
  const stupid = killers(3), clever = killers(9);
  assert.ok(stupid.length > clever.length, `${stupid.length} and ${clever.length}`);
  assert.ok(stupid.every(({ land }) => ['Bandur', 'Zommar', 'Galzot'].includes(land)));
  assert.equal(all([]).filter(({ what }) => what === 'the heat hunters are killed').length, 0);
  const { food } = comes(many.find((seed) => comes(seed, bad).food.lands.some(({ quiet }) => quiet)), bad);
  const land = food.lands.find(({ quiet }) => quiet), before = land.people, events = [];
  Object.assign(food, { year: land.quiet.until, news: [] });
  huntersYear(food, chance(1), (event) => events.push(event));
  const [lava] = events.filter(({ what }) => what === 'a village under lava');
  assert.ok(lava.dead > 0 && lava.land === land.name && before - land.people >= lava.dead);
});
