//   node --test world/scripts/people/government.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feel } from '../food/hunger.mjs';
import { government } from './government.mjs';
import { decides, seatOfTown } from './seats.mjs';
import { chance } from '../shared/chance.mjs';
import { day, many } from '../shared/runs.mjs';
import { landIn } from '../shared/lists.mjs';

// The first day, one event in a town, and what the ways of the towns do after it.
function after(town, event, seed, change = () => {}) {
  const food = structuredClone(day), events = [];
  food.folk.year = 1041;
  const seat = seatOfTown(food.folk, town), old = food.folk.all[seat.holder];
  change(food, seat, old);
  government(food, [event], chance(seed), (told) => events.push(told));
  return { food, seat, old, events, next: food.folk.all[seat.holder], land: landIn(food.lands, town) };
}
const ofMany = ['council', 'the heads choose'];
const rises = (town, stats) => many.slice(0, 100).map((seed) => after(town, { what: 'rising', land: town, how: 'falls', next: { by: 'rebel' } }, seed, (food, seat, old) => Object.assign(old, stats)));

test('people 49: after a rising, an ambitious leader founds a family, a clever one a rule of many, and others keep the way', () => {
  const dull = rises('Zommar', {});
  assert.ok(dull.some(({ seat }) => seat.how === 'first child') && dull.some(({ seat }) => ofMany.includes(seat.how)) && dull.some(({ seat }) => seat.how === 'election'));
  assert.ok(rises('Ferrun', { ambition: 1, cleverness: 1 }).every(({ seat }) => seat.how === 'first child'));
  const clever = rises('Ferrun', { ambition: 1, cleverness: 10 }).filter(({ seat }) => ofMany.includes(seat.how));
  assert.ok(clever.length > 20 && clever.every(({ events }) => events[0].what === 'the government changes'));
  // The people take an heir, so nothing breaks.
  const heir = after('Ferrun', { what: 'rising', land: 'Ferrun', how: 'falls', next: { by: 'heir' } }, 1, (food, seat, old) => Object.assign(old, { cleverness: 10 }));
  assert.equal(heir.seat.how, 'first child');
});

test('people 50: an ambitious captain who takes a town founds a family', () => {
  const takes = (ambition) => many.slice(0, 100).map((seed) => after('Zommar', { what: 'a company takes a town', land: 'Zommar', who: decides(day.folk, 'Zommar').id }, seed, (food, seat, old) => Object.assign(old, { ambition })));
  assert.ok(takes(10).some(({ seat }) => seat.how === 'first child'));
  assert.ok(takes(1).every(({ seat }) => seat.how === 'election'));
});

// Ferrun takes Vetroner by force.
const taken = (seed, hate) => after('Vetroner', { what: 'a realm grows', land: 'Ferrun', other: 'Vetroner', won: true, how: 'field' }, seed, (food) => {
  landIn(food.lands, 'Vetroner').holder = 'Ferrun';
  feel(food, 'Ferrun', 'Vetroner', hate);
  food.folk.all[seatOfTown(food.folk, 'Ferrun').holder].ambition = 9;
});
const named = (hate) => many.slice(0, 100).map((seed) => taken(seed, hate)).filter(({ seat }) => seat.how === 'named by a lord');

test('people 51: a lord who takes a town by force can name a mayor, and with a great quarrel kills the old ruler', () => {
  const [calm, angry] = [named(-10), named(20)];
  assert.ok(calm.length && angry.length > calm.length, `${calm.length} and ${angry.length}`);
  for (const { next, old, food } of [...calm, ...angry]) assert.ok(next !== old && next.loyalty === 9 && (old.dead || old.fled), food.folk.year);
  assert.ok(calm.every(({ old }) => !old.dead));
  assert.ok(angry.every(({ old }) => old.dead));
  // A gate that opens changes nothing.
  assert.equal(after('Vetroner', { what: 'a realm grows', land: 'Ferrun', other: 'Vetroner', won: true, how: 'opens' }, 1, (food) => { landIn(food.lands, 'Vetroner').holder = 'Ferrun'; }).seat.how, 'first child');
});

test('people 52: a town that is free again drives out the mayor, and the old family comes back', () => {
  for (const hate of [-10, 20]) {
    const { food, seat, old, land } = named(hate)[0], mayor = seat.holder, events = [];
    land.holder = null;
    government(food, [], chance(1), (event) => events.push(event));
    assert.notEqual(seat.holder, mayor);
    assert.equal(events.at(-1).what, 'a mayor is driven out');
    if (!old.dead) assert.ok(seat.holder === old.id && !old.fled && seat.how === 'first child');
  }
});

test('people 53: when a family ends, the heads of the houses can set up a council', () => {
  const ends = many.slice(0, 100).map((seed) => after('Ferrun', { what: 'the family ends', land: 'Ferrun' }, seed));
  assert.ok(ends.some(({ seat }) => seat.how === 'council' && seat.title === 'speaker of Ferrun'));
  assert.ok(ends.filter(({ seat }) => seat.how === 'first child').length > ends.length / 2);
});

test('people 54: after a crown, the old way comes back, except with a very ambitious or a very clever ruler', () => {
  const gone = (stats) => many.slice(0, 60).map((seed) => after('Zommar', { what: 'the crown is gone', land: 'Zommar', was: 'election' }, seed, (food, seat, old) => { seat.how = 'first child'; Object.assign(old, stats); }));
  assert.ok(gone({ ambition: 1, cleverness: 1 }).every(({ seat }) => seat.how === 'election' && seat.title === 'Mayor of Zommar'));
  assert.ok(gone({ ambition: 10 }).filter(({ seat }) => seat.how === 'first child').length > 40);
  assert.ok(gone({ ambition: 1, cleverness: 10 }).filter(({ seat }) => ofMany.includes(seat.how)).length > 40);
});
