// node --test world/scripts/places/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { harvest } from '../food/food.mjs';
import { decides } from '../people/seats.mjs';
import { day as first, many } from '../shared/runs.mjs';
import { PLACE, PLACES } from '../shared/roads.mjs';
import { choices, claim, found, oldTown, placesEat, reach, SPOTS, walks } from './places.mjs';

const landIn = (food, name) => food.lands.find((land) => land.name === name);
// The first day in the year 20, with rulers, and with an empty list of new towns.
const day = () => {
  const food = structuredClone(first);
  food.year = 20;
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
  return food;
};
const walk = { from: 'Coflens', at: 'Coflens', size: 2000, why: 'a town walks' };
const worlds = (change, count = 300) => {
  const start = day();
  change?.(start);
  return many.slice(0, count).map((seed) => {
    const food = structuredClone(start), events = [];
    found(food, walk, chance(seed), (event) => events.push(event));
    return { food, events };
  });
};
const newTowns = (runs) => runs.flatMap(({ food }) => food.places.towns);
// A new town with a lord near it who hates it.
const town = (more = {}) => ({ name: 'the town', spot: { ...SPOTS[0], water: 20 }, from: 'Coflens', region: 'Tranelle', founded: 1, people: 800, villages: 2, store: 0, hate: { Coflens: 9 }, lord: null, ...more });
const claims = (more, ruler, count = 400) => many.slice(0, count).map((seed) => {
  const food = day(), one = town(more), lord = landIn(food, 'Coflens'), events = [];
  Object.assign(lord.ruler, ruler);
  food.places.towns.push(one);
  claim(food, one, lord, chance(seed), (event) => events.push(event));
  return { food, events };
});
const count = (runs, what) => runs.flatMap(({ events }) => events).filter((event) => event.what === what).length;

test('places 1: each of the four walks can found a town, a large group more often, and no walk founds nothing', () => {
  const events = [
    { what: 'hunger', land: 'Coflens', to: 'Narmay', leave: 2000, bandits: 100 },
    { what: 'a town walks away', other: 'Coflens', land: 'Narmay', went: 2000, dead: 100 },
    { what: 'strangers stay one winter', other: 'Coflens', land: 'Narmay', end: 'leave', many: 2000 },
    { what: 'somebody is blamed', land: 'Coflens', other: 'Narmay', leave: true, many: 2000 },
  ];
  const list = walks(day(), events, 2);
  assert.equal(list.length, 4);
  for (const one of list) assert.ok(many.slice(0, 2000).some((seed) => { const food = day(); found(food, one, chance(seed), () => {}); return food.places.towns.length; }), one.why);
  assert.equal(walks(day(), [], 2).length, 0);
  const towns = (size) => many.slice(0, 1000).filter((seed) => { const food = day(); found(food, { ...walk, size }, chance(seed), () => {}); return food.places.towns.length; }).length;
  assert.ok(towns(3000) > 2 * towns(200), `${towns(3000)} and ${towns(200)}`);
});

test('places 2: a new town stands on a free spot, a near spot more often than a far one', () => {
  const towns = newTowns(worlds(null, 1500));
  assert.ok(towns.length > 20);
  assert.ok(towns.every(({ spot }) => SPOTS.some(({ x, y, score }) => x === spot.x && y === spot.y && score >= 3)));
  const all = choices(day().places, 'Coflens').map(({ km }) => km).sort((one, two) => one - two);
  const half = all[all.length >> 1], near = towns.filter(({ spot }) => reach(spot, 'Coflens') <= half).length;
  assert.ok(near > 2 * (towns.length - near), `${near} of ${towns.length}`);
});

test('places 3: a new town has villages, more with more people, no store and no lord, and a very bad harvest ends some', () => {
  const [small, large] = [400, 3000].map((size) => many.map((seed) => { const food = day(); found(food, { ...walk, size }, chance(seed), () => {}); return food.places.towns[0]; }).find(Boolean));
  assert.ok(large.villages > small.villages && small.villages >= 1);
  assert.equal(small.lord, null);
  assert.ok(small.store < small.people * 0.2);
  const ends = many.slice(0, 200).filter((seed) => {
    const food = day(), events = [];
    food.places.towns.push(town());
    placesEat(food, { of: () => 0.4 }, chance(seed), (event) => events.push(event));
    return !food.places.towns.length;
  }).length;
  assert.ok(ends > 20 && ends < 180, `${ends}`);
});

test('places 4: a near lord hates a new town more than a far one, and can take it', () => {
  const [one] = worlds(null, 1500).filter(({ food }) => food.places.towns.length).map(({ food }) => food);
  const [{ spot, hate }] = one.places.towns;
  const lords = one.lands.filter(({ name, ruler }) => ruler?.id && PLACE[name]).map(({ name }) => ({ km: reach(spot, name), hate: hate[name] ?? 0 })).sort((a, b) => a.km - b.km);
  assert.ok(lords[0].hate > lords.at(-1).hate);
  assert.ok(lords.at(-1).hate === 0);
  assert.ok(count(claims({}, { ambition: 5, loyalty: 8 }), 'a lord takes a new town') > 200);
});

test('places 5: people and guards find a way to a new town', () => {
  for (const spot of SPOTS.slice(0, 100)) {
    const km = reach(spot, 'Coflens');
    assert.ok(Number.isFinite(km) && km >= spot.path);
  }
});

test('places 6: a great hate destroys more often, only a town is destroyed, and the near rulers hate the destroyer', () => {
  const destroyed = (hate) => count(claims({ hate: { Coflens: hate } }, { ambition: 9, loyalty: 2 }), 'a ruler destroys a town');
  assert.ok(destroyed(9) > 2 * destroyed(3), `${destroyed(9)} and ${destroyed(3)}`);
  const tiers = new Set(), feelings = [];
  for (const { name, ruler } of day().lands) {
    if (!ruler?.id || !PLACE[name]) continue;
    const food = day();
    oldTown(food, landIn(food, name), chance(1), () => {});
    for (const ruin of food.places.ruins) tiers.add(PLACES.find(({ n }) => n === ruin.name).k);
    feelings.push(...Object.keys(food.feelings).filter((who) => who.includes(name)));
  }
  assert.deepEqual([...tiers], ['Town']);
  assert.ok(feelings.length > 0);
});

test('places 6: a destroyed town has no believers who rule, no lie and no old peace, and the years go on', () => {
  let food = day();
  // The nearest town of a lord.
  const near = (lord) => { const one = { ...day(), places: { towns: [], ruins: [] } }; oldTown(one, landIn(one, lord), chance(1), () => {}); return one.places.ruins[0]?.name; };
  const lord = food.lands.filter(({ name, ruler }) => ruler?.id && PLACE[name]).map(({ name }) => name).find((one) => landIn(food, near(one))), name = near(lord);
  food.faith.rules[name] = { faith: 'Molpane', since: 1, who: '1' };
  food.faith.cults[name] = { since: 1, dead: 0 };
  food.lies.push({ by: name, towns: ['Ferrun', 'Foscar'], since: 1 });
  food.peaces.push({ towns: ['Ferrun', name], since: 1, wakes: 21 });
  oldTown(food, landIn(food, lord), chance(1), () => {});
  assert.ok(!landIn(food, name) && !food.faith.rules[name] && !food.faith.cults[name] && !food.lies.length && !food.peaces.length);
  for (let i = 0; i < 4; i++) food = harvest(food, chance(1), []).food;
  assert.equal(food.year, 22);
});

test('places 7: only a town on the water is destroyed by its own people, the guards die, and the town is a ruin', () => {
  const dry = claims({ spot: { ...SPOTS[0], water: 30 } }, {}), wet = claims({ spot: { ...SPOTS[0], water: 1 } }, {});
  assert.equal(count(dry, 'people destroy their own town'), 0);
  const [run] = wet.filter(({ events }) => events[0]?.what === 'people destroy their own town');
  assert.ok(run.events[0].dead > 0);
  assert.deepEqual([run.food.places.towns.length, run.food.places.ruins.length], [0, 1]);
});

test('places 8: a ruin is settled more often than an empty spot, and keeps its name', () => {
  const spot = choices(day().places, 'Coflens')[0].spot;
  const ruin = { name: 'the old town', spot, year: 1 };
  const want = (ruins) => choices({ towns: [], ruins }, 'Coflens').find((one) => one.spot.x === spot.x && one.spot.y === spot.y).want;
  assert.ok(want([ruin]) > 2 * want([]));
  const again = worlds((food) => food.places.ruins.push(ruin), 3000).flatMap(({ events }) => events).find(({ again }) => again);
  assert.equal(again.name, 'the old town');
});
