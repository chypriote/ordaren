// Tests of the rules in rules.md.
//
//   node --test world/scripts/moves/moves.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { quarrel } from '../food/hunger.mjs';
import { found, walks } from '../places/places.mjs';
import { chance } from '../shared/chance.mjs';
import { way } from '../shared/roads.mjs';
import { answers, appeal, movesYear, seekersHalf } from './moves.mjs';

const food = () => ({ ...structuredClone(firstFood()), year: 10, seekers: [] });
const townsOf = (world) => world.lands.filter(({ ruler, region }) => ruler && region !== 'the crevices');
const people = (world) => world.lands.reduce((all, land) => all + land.people, 0) + world.clans.medrenne.clans.reduce((all, clan) => all + clan.people, 0);
const moved = (change) => {
  const world = food(), events = [];
  const town = townsOf(world).find(({ city }) => city);
  change(town, world);
  const before = town.people;
  movesYear(world, chance(1), (event) => events.push(event));
  return { world, town, events, left: before - town.people };
};

test('moves 1: a worse town loses more people, a closed gate stops them, and nobody disappears', () => {
  const world = food(), town = townsOf(world)[0];
  assert.ok(appeal(world, { ...town, price: town.price * 3 }) < appeal(world, town));
  assert.ok(appeal(world, { ...town, obeys: 1 }) < appeal(world, town));
  assert.ok(appeal(world, { ...town, people: town.people * 1.5 }) < appeal(world, town));
  const bad = moved((land) => Object.assign(land, { price: 20, obeys: 1, hungry: 3 }));
  const good = moved((land) => Object.assign(land, { price: 0.5, obeys: 10 }));
  assert.ok(bad.left > good.left);
  const closed = moved((_, world) => world.lands.forEach((land) => { land.welcome = 0; }));
  assert.equal(closed.events.filter(({ what, other }) => what === 'people move' && other !== 'Nocant').length, 0);
  assert.ok(Math.abs(people(bad.world) - people(food())) < 1);
});

test('moves 2: people leave a good town for a bigger one', () => {
  const { events } = moved(() => {});
  const world = food(), size = Object.fromEntries(world.lands.map((land) => [land.name, land.people]));
  assert.ok(events.some(({ what, land, other }) => what === 'people move' && size[other] > size[land]));
});

test('moves 3: a loyal ruler buys grain, and an ambitious one starts a quarrel', () => {
  const ends = (stats) => {
    const world = food(), [land, other] = townsOf(world);
    Object.assign(land, { lost: 0.2, ruler: { id: 1, loyalty: 1, cleverness: 1, ambition: 1, courage: 1, ...stats } });
    const before = quarrel(world, land.name, other.name);
    for (let seed = 1; seed <= 40; seed++) answers(world, land, other.name, chance(seed), () => {});
    return { cares: land.cares > 0, angry: quarrel(world, land.name, other.name) > before };
  };
  assert.deepEqual(ends({ loyalty: 10, cleverness: 10 }), { cares: true, angry: false });
  assert.deepEqual(ends({ ambition: 10, courage: 10 }), { cares: false, angry: true });
});

test('moves 4: a lean clan loses more of its people to cities and bigger clans', () => {
  const left = (lean) => {
    const world = food(), [clan] = world.clans.medrenne.clans;
    clan.lean = lean;
    const before = clan.people, all = people(world);
    movesYear(world, chance(1), () => {});
    assert.ok(Math.abs(people(world) - all) < 1);
    return before - clan.people;
  };
  assert.ok(left(1) > left(0));
});

test('moves 5: many who move at one time can found a town, and a few cannot', () => {
  const started = (size) => {
    const world = food(), town = townsOf(world).find(({ city }) => city);
    const other = townsOf(world).find((land) => land !== town && way(town.name, land.name)?.km < 800);
    const [walk] = walks(world, [{ what: 'people move', land: town.name, other: other.name, people: size }], 2);
    let towns = 0;
    for (let seed = 1; seed <= 3000; seed++) { found(world, walk, chance(seed), () => towns++); world.places.towns = []; other.people = 100000; }
    return towns;
  };
  assert.ok(started(3000) > 0);
  assert.equal(started(160), 0);
});

// Many half years of young people.
const century = () => {
  const world = food(), events = [];
  for (let half = 0; half < 200; half++) seekersHalf(world, chance(half + 1), (event) => events.push(event));
  return { world, events };
};

test('moves 6: the clever young train first, and the ones who are not clever more often go straight', () => {
  const { world, events } = century();
  const trained = new Set(events.filter(({ what }) => what === 'leaves to train').map(({ who }) => who));
  const all = events.filter(({ what }) => what === 'sets out for an order' || what === 'leaves to train').map(({ who }) => who);
  const gap = (ids) => ids.reduce((sum, id) => sum + world.folk.all[id].cleverness, 0) / ids.length;
  assert.ok(gap([...trained]) > gap([...new Set(all)].filter((id) => !trained.has(id))));
});

test('moves 7: the young leave before the dark noon, and an order takes some of them', () => {
  const { world, events } = century();
  assert.ok(events.filter(({ what }) => what === 'sets out for an order').every(({ days }) => days > 0));
  const joined = events.filter(({ what }) => what === 'joins an order');
  assert.ok(joined.length > 0 && events.some(({ what }) => what === 'an order says no'));
  assert.equal(world.folk.all[joined.at(-1).who].order, joined.at(-1).order);
});
