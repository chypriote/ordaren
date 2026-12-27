import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heirs, leads } from '../people/seats.mjs';
import { chance } from '../shared/chance.mjs';
import { day, many } from '../shared/runs.mjs';
import { prisoners } from './prisoners.mjs';

// Narmay loses a battle against Coflens.
const LOST = { winner: 'Coflens', loser: 'Narmay', leader: null, farmers: 0 };
const after = (seed, caught, change = () => {}, taken = false) => {
  const food = structuredClone(day), events = [];
  food.year = 20;
  const [wins, loses] = ['Coflens', 'Narmay'].map((town) => food.lands.find(({ name }) => name === town));
  wins.tired = 24;
  loses.ruler = leads(food.folk, 'Narmay');
  const seat = food.folk.seats.find(({ land }) => land === 'Narmay');
  const family = heirs(food.folk, seat), [heir] = family;
  change({ heir, family, ruler: loses.ruler });
  const before = { people: loses.people, obeys: loses.obeys, prisoners: food.mines.prisoners, holder: seat.holder };
  prisoners(food, { ...LOST, ...caught }, taken, chance(seed), (event) => events.push(event));
  return { food, wins, loses, seat, heir, before, events };
};
const LEADER = { leader: { fate: 'is caught' } };
// The other relatives are loyal.
const heirIs = (ambition, loyalty) => ({ heir, family }) => {
  for (const one of family) Object.assign(one, { ambition: 3, loyalty: 8 });
  Object.assign(heir, { born: 1000, ambition, loyalty });
};

test('war 23: the winner spends the ransom on the next war, and the loser waits longer', () => {
  const { wins, loses, seat, before, events: [event] } = after(1, LEADER, heirIs(3, 8));
  assert.equal(event.what, 'a ransom');
  assert.equal(event.grams, 50000);
  assert.equal(seat.holder, before.holder);
  assert.ok(wins.tired < 24 && loses.tired > wins.tired);
});

test('war 23: an heir who likes the empty seat pays nothing, and the prisoner can come back with the fighters of the enemy', () => {
  const ends = many.slice(0, 100).map((seed) => after(seed, LEADER, heirIs(9, 2)));
  const refused = ends.filter(({ events }) => events[0].what === 'nobody pays the ransom');
  assert.ok(refused.length > 50 && refused.length < 100);
  for (const { food, seat, heir, before } of refused) {
    assert.equal(seat.holder, heir.id);
    assert.ok(food.folk.claims.some(({ who, helper }) => who === before.holder && helper === 'Coflens'));
  }
  assert.ok(many.slice(0, 100).every((seed) => after(seed, LEADER, heirIs(3, 8)).events[0].what === 'a ransom'));
});

test('war 24: a loyal ruler buys the farmers back, and the others go to the mines', () => {
  const sold = (loyalty) => many.slice(0, 200).map((seed) => after(seed, { farmers: 120 }, ({ ruler }) => { ruler.loyalty = loyalty; }));
  const mines = (ends) => ends.filter(({ events }) => events.length);
  const [loyal, hard] = [9, 2].map(sold);
  assert.ok(mines(hard).length > 1.5 * mines(loyal).length && mines(loyal).length > 0);
  for (const { food, loses, before, events: [{ sold: n }] } of mines(hard)) {
    assert.equal(food.mines.prisoners, before.prisoners + n);
    assert.equal(loses.people, before.people - n);
  }
  assert.ok(loyal.filter(({ events }) => !events.length).every(({ loses, before }) => loses.obeys > before.obeys));
});

test('war 24: a caravan takes two hundred people at most, and a taken town gets its people back', () => {
  assert.ok(many.slice(0, 50).every((seed) => after(seed, { farmers: 900 }).events.every(({ sold }) => sold === 200)));
  assert.ok(many.slice(0, 50).every((seed) => !after(seed, { farmers: 900, ...LEADER }, () => {}, true).events.length));
});
