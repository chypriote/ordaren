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

test('people 49: after a rising, one draw picks the way, and seldom the way before when it is new', () => {
  const ways = (runs) => runs.map(({ seat }) => seat.how);
  const share = (runs, ...how) => ways(runs).filter((one) => how.includes(one)).length;
  const ambitious = rises('Ferrun', { ambition: 10, loyalty: 1, cleverness: 1 }), loyal = rises('Ferrun', { ambition: 1, loyalty: 10, cleverness: 1 });
  const clever = rises('Ferrun', { ambition: 1, loyalty: 1, cleverness: 10 });
  assert.ok(share(ambitious, 'first child') > 60 && share(loyal, 'the oldest') > 60, `${share(ambitious, 'first child')} and ${share(loyal, 'the oldest')}`);
  assert.ok(share(clever, ...ofMany, 'election', 'the town chooses') > 80);
  assert.equal(new Set(ways(clever)).size >= 4, true);
  const fresh = many.slice(0, 100).map((seed) => after('Ferrun', { what: 'rising', land: 'Ferrun', how: 'falls', next: { by: 'rebel' } }, seed, (food, seat, old) => { seat.typeSince = 1041; Object.assign(old, { ambition: 10 }); }));
  assert.ok(share(fresh, 'first child') < share(rises('Ferrun', { ambition: 10 }), 'first child'));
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

test('people 54: after a crown, the town draws its way again', () => {
  const gone = many.slice(0, 100).map((seed) => after('Zommar', { what: 'the crown is gone', land: 'Zommar' }, seed, (food, seat) => Object.assign(seat, { how: 'first child', typeSince: 1041 })));
  assert.ok(gone.filter(({ seat }) => seat.how === 'first child').length < 10);
  assert.ok(new Set(gone.map(({ seat }) => seat.how)).size >= 4);
});

test('people 49: a town that the people founded is not on the map, and counts at the place where they settled', () => {
  const founded = (place) => (food) => food.folk.seats.push({ ...seatOfTown(food.folk, 'Zommar'), id: 'founded', land: 'Ultimar', place });
  for (const place of ['Zommar', 'the crevices']) {
    assert.doesNotThrow(() => after('Zommar', { what: 'rising', land: 'Zommar', how: 'falls', next: { by: 'rebel' } }, 1, founded(place)));
  }
});
