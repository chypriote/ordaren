// node --test world/scripts/magic/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAlive } from '../people/people.mjs';
import { chance } from '../shared/chance.mjs';
import { beastsYear, comes, reaches } from './beasts.mjs';
import { magicYear } from './magic.mjs';
import { alone, centuries, day, many, years } from '../shared/runs.mjs';

const magic = many.slice(0, 150).map((seed) => alone(seed, 100, () => {}, [magicYear]));

test('magic 13, magic 17: a beast comes for a stack only when the stack is large enough for the distance', () => {
  assert.equal(reaches(18000), 90);
  const small = alone(1, 9, ({ orders }) => { orders.all.Belisond.white = 12000; }, [beastsYear]);
  assert.ok(small.events.every(({ what }) => what !== 'a beast walks'));
  const { food, events } = alone(1, 9, ({ orders }) => { orders.all.Belisond.white = 20000; }, [beastsYear]);
  const walk = events.find(({ what }) => what === 'a beast walks');
  assert.deepEqual([walk.beast, walk.land, walk.place], ['Issurit', 'Belisond', 'Torlamp']);
  const { Belisond } = food.orders.all;
  assert.ok(Belisond.white === 0 && !Belisond.posts.includes('Torlamp') && food.beasts.ruins.includes('Torlamp'));
  assert.notEqual(food.folk.seats.find(({ title }) => title === 'Leader of Belisond').place, 'Torlamp');
});

test('magic 16: the hidden town clears its ground with salt, so a beast nearly never comes there', () => {
  const walks = many.slice(0, 200).flatMap((seed) => alone(seed, 100, ({ folk }) => { folk.all[537].dead = 1; }, [beastsYear]).events).filter(({ what }) => what === 'a beast walks');
  assert.ok(walks.filter(({ place }) => place === 'Grassaut').length <= 3);
});

test('magic 15: an ambitious and rich leader buys white stones, and the stack grows until this leader dies', () => {
  // An order that breaks into two shares its stones, so its stack can become smaller.
  const breaks = (events, name, year) => events.some((event) => event.what === 'an order breaks' && event.land === name && event.year === year);
  const stacks = centuries().flatMap(({ events, states }) => events.filter(({ what, year, land }) => what === 'an order collects white stones' && !breaks(events, land, year + 1)).map(({ year, land, who }) => [states[year - 1].orders.all[land], states[year]?.orders.all[land], states[year]?.folk.all[who]]));
  assert.ok(stacks.length);
  for (const [before, after, leader] of stacks) if (after && isAlive(leader)) assert.ok(after.white > before.white || after.collects !== leader.id || after.coins < 100000, after.name);
});

test('magic 17: an order with one stronghold ends when a beast comes', () => {
  const food = structuredClone(day), events = [];
  Object.assign(food, { year: 5 });
  food.orders.all.Belisond.posts = ['Torlamp'];
  comes(food, 'Issurit', 'Torlamp', chance(3), (event) => events.push(event));
  assert.ok(!food.orders.all.Belisond && !events.at(-1).to);
  assert.ok(Object.values(food.folk.all).every(({ order, sword }) => !sword || order !== 'Belisond'));
});

test('magic 18, magic 19: people can make a beast hide, but nobody kills it without all five elements', () => {
  const fights = (art) => many.slice(0, 150).flatMap((seed) => alone(seed, 12, (food) => { food.orders.all.Belisond.white = 20000; food.magic.art = art; }, [beastsYear]).events).filter(({ what }) => what === 'people fight a beast');
  const before = fights(null), after = fights({ order: 'Severast', since: 0, flows: 5 });
  assert.ok(before.some(({ limb }) => limb) && before.some(({ limb }) => !limb) && !before.some(({ dies }) => dies));
  assert.ok(after.some(({ dies }) => dies));
});

test('magic 20: Domurdom walks about once in a hundred years, and its lava is good soil after fifty', () => {
  const runs = many.slice(0, 100).map((seed) => alone(seed, 100, () => {}, [beastsYear]).events);
  const walks = runs.map((events) => events.filter(({ what }) => what === 'the Tremor walks'));
  assert.ok(walks.every((list) => list.length < 3));
  const once = walks.filter((list) => list.length).length;
  assert.ok(once > 90, `${once} of 100`);
  const often = many.slice(0, 50).reduce((all, seed) => all + alone(seed, 1000, () => {}, [beastsYear]).events.filter(({ what }) => what === 'the Tremor walks').length, 0) / 50;
  assert.ok(often > 7 && often < 10, `${often} walks in 1,000 years`);
  for (const events of runs) for (const { year } of events.filter(({ what }) => what === 'the Tremor walks')) assert.ok(year >= 10 && (year > 50 || events.some((one) => one.what === 'new soil' && one.year === year + 50)));
});

test('magic 4, magic 5: the orders burn most open schools, and some students come back', () => {
  const all = magic.flatMap(({ events }) => events), count = (kind) => all.filter(({ what }) => what === kind).length;
  assert.ok(count('an order burns a school') > count('an open school') / 2);
  assert.ok(count('a student comes back') > 5 && count('a student comes back') <= count('an order burns a school'));
  assert.ok(count('magic for everybody') < count('an open school') / 5);
});

test('magic 10: each new great sword costs one white stone and gives one more bearer', () => {
  const made = magic.filter(({ food }) => food.magic.made);
  assert.ok(made.length > 5 && made.length < 100, `${made.length} of 150`);
  const first = Object.values(day.folk.all).length;
  for (const { food, events } of made) {
    assert.ok(Object.values(food.folk.all).length > first);
    assert.ok(events.find(({ what }) => what === 'a new great sword').year > events.find(({ what }) => what === 'an apprentice tells').year);
    // Who cuts a tree of a grove closes the forest.
    const { asks, other } = events.find(({ what }) => what === 'a new great sword');
    assert.equal(food.forest.cut, asks ? null : other);
  }
});

const events = magic.flatMap((run) => run.events);
const kind = (what) => events.filter((event) => event.what === what);

test('magic 1: the ground loses half of its magic in 300 years', () => {
  const food = structuredClone(day);
  food.magic.ground.Valmor = 1000;
  for (let year = 0; year < 300; year++) magicYear(food, chance(year + 1), () => {}, []);
  assert.ok(food.magic.ground.Valmor >= 499 && food.magic.ground.Valmor < 1500);
  assert.ok(Math.abs(alone(1, 1, ({ magic: { ground } }) => { ground.Barlegne = 1000; }, [magicYear]).food.magic.ground.Barlegne - 1000 * 0.5 ** (1 / 300)) < 1);
});

test('magic 2, magic 3: wizards help once, and the cabal takes or kills those whom it finds', () => {
  assert.deepEqual([...new Set(kind('a wizard helps once').map(({ end }) => end))].sort(), ['flees', 'hidden', 'sold']);
  const found = kind('the cabal finds a wizard');
  assert.ok(found.some(({ joins }) => joins) && found.some(({ joins }) => !joins));
});

test('magic 4: a school that is too large to burn is about 20 years old, and nobody opens a new one for 50 years', () => {
  const ages = kind('magic for everybody').map(({ years }) => years);
  assert.ok(ages.every((years) => years >= 10) && ages.filter((years) => years >= 17).length >= 0.8 * ages.length, ages.join());
  for (const run of magic) {
    const years = (what) => run.events.filter((event) => event.what === what && !event.again).map(({ year }) => year);
    for (const burned of years('an order burns a school')) assert.ok(years('an open school').every((year) => year <= burned || year > burned + 50));
  }
});

test('magic 6: all five flows come only in a fight between knights', () => {
  const flows = (news) => many.filter((seed) => { const told = []; magicYear(structuredClone(day), chance(seed), (event) => told.push(event), news); return told.some(({ what }) => what === 'all five flows'); }).length;
  const fight = { what: 'two orders fight', land: 'Severast', other: 'Belisond' };
  assert.equal(kind('all five flows').length, 0);
  assert.ok(flows([fight, fight, fight]) > 5);
});

test('magic 7: an order learns the five flows one after the other, over generations', () => {
  const ends = many.slice(0, 60).map((seed) => alone(seed, 100, (food) => { food.magic.art = { order: 'Severast', since: 0, flows: 1 }; }, [magicYear]).events);
  const all = ends.flat().filter(({ what }) => what === 'the art comes back');
  assert.ok(ends.some((list) => list.some(({ what }) => what === 'the art is lost again')));
  assert.ok(all.some(({ flows }) => flows === 5) && all.filter(({ flows }) => flows === 5).every(({ years }) => years >= 4));
});

test('magic 8, magic 9: rooms and books open slowly, and most leaders do not believe the first reason', () => {
  assert.ok(kind('the last room').length && kind('the last room').every(({ years }) => years >= 3));
  assert.ok(new Set(kind('the last room').map(({ inside }) => inside)).size === 3 && kind('a book about pears').length);
  const reads = kind('the first reason');
  assert.ok(reads.filter(({ end }) => end === 'spreads').length < reads.length / 2);
});

test('magic 10, magic 11, magic 12: a leader asks or cuts, then the orders hunt the druids, and famous swords change their owner', () => {
  const swords = kind('a new great sword');
  assert.ok(swords.some(({ asks }) => asks) && swords.some(({ asks }) => !asks) && swords.filter(({ asks }) => asks).every(({ other }) => other === 'Umbraprim'));
  for (const run of magic) for (const { year } of run.events.filter(({ what }) => what === 'the hunt for the druids')) assert.ok(run.events.some((one) => one.what === 'a new great sword' && one.year <= year));
  const famous = kind('a famous sword');
  assert.ok(famous.some(({ byDuel }) => byDuel) && famous.some(({ byDuel }) => !byDuel) && famous.some(({ won }) => won));
});

test('magic 13, magic 14: only Issurit and Ur come for a stack, and nearly never in a century', () => {
  assert.deepEqual(Object.keys(day.beasts.live), ['Issurit', 'Ur']);
  // Four centuries are too few to measure 2 or 3 of 100. With 20, more than three walks would come by chance less than once in 200 tests.
  const isWalk = ({ what }) => what === 'a beast walks', more = many.slice(4, 20).map((seed) => years(seed, 100).events.filter(isWalk));
  const walks = [...centuries().flatMap((run) => run.events).filter(isWalk), ...more.flat()];
  const alones = many.slice(0, 300).flatMap((seed) => alone(seed, 100, () => {}, [beastsYear]).events).filter(({ what }) => what === 'a beast walks');
  assert.ok(walks.length <= 3 && alones.length < 12, `${walks.length} and ${alones.length}`);
});

test('magic 18: a beast breaks the roads near it for years, and leaves a ruin', () => {
  const { food, events: told } = alone(1, 20, ({ orders }) => { orders.all.Belisond.white = 20000; }, [beastsYear]);
  const [walk, back] = [told.find(({ what }) => what === 'a beast walks'), told.find(({ what }) => what === 'a beast goes back' || what === 'people fight a beast')];
  assert.ok(back.year > walk.year && food.beasts.ruins.includes('Torlamp'));
  const during = alone(1, walk.year + 1, ({ orders }) => { orders.all.Belisond.white = 20000; }, [beastsYear]).food;
  assert.ok(during.roads.some(({ brokenUntil }) => brokenUntil > walk.year));
});

test('magic 19: a beast that loses a limb hides for 20 to 60 years', () => {
  let hidden = 0;
  for (const seed of many.slice(0, 60)) {
    const { food, events: told } = alone(seed, 12, ({ orders }) => { orders.all.Belisond.white = 20000; }, [beastsYear]);
    const lost = told.find(({ limb }) => limb);
    if (!lost || !food.beasts.live.Issurit?.hides) continue;
    hidden++;
    assert.ok(food.beasts.live.Issurit.hides - lost.year >= 20 && food.beasts.live.Issurit.hides - lost.year <= 60);
  }
  assert.ok(hidden > 0);
});
