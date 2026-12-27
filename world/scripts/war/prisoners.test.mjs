import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heirs, leads } from '../people/seats.mjs';
import { chance } from '../shared/chance.mjs';
import { day, many } from '../shared/runs.mjs';
import { fought, prisoners, ransomOf, sells } from './prisoners.mjs';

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
  change({ food, heir, family, ruler: loses.ruler });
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
  assert.ok(event.grams > 0);
  assert.equal(seat.holder, before.holder);
  assert.ok(wins.tired < 24 && loses.tired > wins.tired);
});

test('war 23: the winner sets the ransom: hate, a long war and a full chest make it dear, and the wealth of the loser does not count', () => {
  const costs = (change = () => {}, about = {}) => { const food = structuredClone(day); food.year = 20; change(food); return ransomOf(food, { winner: 'Coflens', loser: 'Narmay', title: 'duke of Narmay', ...about }); };
  const poor = (town) => (food) => { Object.assign(food.lands.find(({ name }) => name === town), { hungry: 2, people: 9000 }); };
  const usual = costs();
  assert.ok(costs((food) => { food.feelings['Coflens and Narmay'] = -5; }) < 0.8 * usual);
  assert.ok(costs((food) => { for (const year of [8, 14, 20]) { food.year = year; fought(food, 'Narmay', 'Coflens'); } }) > 1.2 * usual);
  assert.equal(costs(poor('Narmay')), usual);
  assert.ok(costs(poor('Coflens')) < 0.9 * usual);
  assert.ok(costs(() => {}, { title: 'count of Narmay' }) < 0.3 * usual);
});

test('war 23: each year of war makes the ransom dearer, and the first years count more than the later ones', () => {
  const [first, five, twenty, forty] = [0, 5, 20, 40].map((years) => { const food = structuredClone(day); food.year = 60; food.fought['Coflens and Narmay'] = { since: 60 - years, last: 60 }; return ransomOf(food, { winner: 'Coflens', loser: 'Narmay', title: 'duke of Narmay' }); });
  assert.ok(first < five && five < twenty && twenty < forty);
  assert.ok((five - first) / 5 > 1.5 * (twenty - five) / 15 && (twenty - five) / 15 > (forty - twenty) / 20);
});

test('war 23: after ten years of peace, the next war is a new one', () => {
  const lasts = (...years) => { const food = { year: 0, fought: {} }; for (food.year of years) fought(food, 'Narmay', 'Coflens'); return food.fought['Coflens and Narmay'].since; };
  assert.equal(lasts(3, 12, 20), 3);
  assert.equal(lasts(3, 12, 30), 30);
});

test('war 23: after a dear ransom, the loser rests longer', () => {
  const rests = (hate) => after(1, LEADER, (all) => { heirIs(3, 8)(all); all.food.feelings['Coflens and Narmay'] = hate; }).loses.tired;
  assert.ok(rests(5) > rests(-5));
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

test('war 24: the winner sells farmers more often when it hates the town, needs money, is in a long war, or comes from a different province', () => {
  const chance = (winner, loser, change = () => {}) => { const food = structuredClone(day); food.year = 20; change(food); return sells(food, winner, loser); };
  const usual = chance('Coflens', 'Narmay');
  assert.ok(chance('Coflens', 'Narmay', (food) => { food.feelings['Coflens and Narmay'] = -6; }) < usual - 0.2);
  assert.ok(chance('Coflens', 'Narmay', (food) => { food.lands.find(({ name }) => name === 'Coflens').hungry = 2; }) > usual + 0.1);
  assert.ok(chance('Coflens', 'Narmay', (food) => { food.fought['Coflens and Narmay'] = { since: 5, last: 20 }; }) > usual + 0.1);
  assert.ok(chance('Coflens', 'Narmay', (food) => { food.lands.find(({ name }) => name === 'Narmay').region = 'Varagne'; }) > usual + 0.2);
});

test('war 24: some farmers whom nobody buys go home after some harvests', () => {
  const ends = many.slice(0, 200).map((seed) => after(seed, { farmers: 120 }, ({ food, ruler }) => { ruler.loyalty = 1; food.feelings['Coflens and Narmay'] = -10; }));
  const home = ends.filter(({ events, loses, before }) => !events.length && loses.obeys < before.obeys);
  assert.ok(home.length > 50 && home.every(({ loses, before }) => loses.people === before.people));
});

test('war 24: a loyal ruler buys the farmers back more often', () => {
  const sold = (loyalty) => many.slice(0, 200).map((seed) => after(seed, { farmers: 120 }, ({ ruler }) => { ruler.loyalty = loyalty; }));
  const mines = (ends) => ends.filter(({ events }) => events.length);
  const [loyal, hard] = [9, 2].map(sold);
  assert.ok(mines(hard).length > 1.5 * mines(loyal).length && mines(loyal).length > 0);
  for (const { food, loses, before, events: [{ sold: n }] } of mines(hard)) {
    assert.equal(food.mines.prisoners, before.prisoners + n);
    assert.equal(loses.people, before.people - n);
  }
  const bought = (ends) => ends.filter(({ loses, before }) => loses.obeys > before.obeys);
  assert.ok(bought(loyal).length > 2 * bought(hard).length && bought(loyal).every(({ events }) => !events.length));
});

test('war 24: a caravan takes two hundred people at most, and a taken town gets its people back', () => {
  assert.ok(many.slice(0, 50).every((seed) => after(seed, { farmers: 900 }).events.every(({ sold }) => sold === 200)));
  assert.ok(many.slice(0, 50).every((seed) => !after(seed, { farmers: 900, ...LEADER }, () => {}, true).events.length));
});
