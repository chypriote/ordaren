// node --test world/scripts/villages/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { decides } from '../people/seats.mjs';
import { day as first, many } from '../shared/runs.mjs';
import { freeEat, freeYear } from './free.mjs';

const near = (food, town) => food.free.find((group) => group.near === town);
const landIn = (food, town) => food.lands.find(({ name }) => name === town);
const people = (food) => [...food.free, ...food.lands].reduce((all, one) => all + one.people, 0);
// The first day in the year 20, when each lord has a full store, with a change.
const day = (change = () => {}) => {
  const food = structuredClone(first);
  food.year = 20;
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
  change(food);
  return food;
};
const worlds = (change, count = 200) => {
  const food = day(change);
  return many.slice(0, count).map((seed) => {
    const own = structuredClone(food), events = [];
    freeYear(own, chance(seed), (event) => events.push(event));
    return { food: own, events };
  });
};
const all = (runs, what) => runs.flatMap(({ events }) => events).filter((event) => event.what === what);
const count = (runs, what) => all(runs, what).length;
// A world where one thing happened, and nothing else.
const only = (runs, what, is = () => true) => runs.find(({ events }) => events.length === 1 && events[0].what === what && is(events[0]));
const same = (one, two) => Math.abs(one - two) < 1e-6 * two;

test('villages 1: about one of four people of Tranelle have no lord, and only a bad harvest without a store kills some of them', () => {
  const free = first.free.reduce((sum, group) => sum + group.people, 0), mere = first.lands.filter(({ region }) => region === 'Tranelle').reduce((sum, land) => sum + land.people, 0);
  assert.ok(free / (free + mere) > 0.22 && free / (free + mere) < 0.32, `${free} of ${free + mere}`);
  const after = (weather, store) => {
    const food = day(({ free }) => { if (store !== undefined) for (const group of free) group.store = store; }), events = [], before = people(food);
    freeEat(food, { of: () => weather }, chance(1), (event) => events.push(event));
    return { food, dead: events.reduce((sum, { dead }) => sum + dead, 0), gone: before - people(food), group: near(food, 'Graddon') };
  };
  assert.ok(after(1).dead === 0 && near(after(1).food, 'Graddon').people > near(first, 'Graddon').people);
  assert.ok(after(0.4, 0).dead > after(0.7, 0).dead && after(0.7, 0).dead > 0);
  assert.ok(after(0.7).group.store < after(1).group.store);
  // The ones who leave are in a town or with the bandits.
  const { food } = after(0.4, 0), inTowns = ({ lands }) => lands.reduce((sum, land) => sum + land.people, 0);
  assert.ok(food.bandits.Tranelle > first.bandits.Tranelle && inTowns(food) > inTowns(first));
});

test('villages 2: hungry villages swear to a near lord with bread, sooner when the lord is loyal', () => {
  const what = 'free villages swear to a lord', runs = (lean, loyalty, full = 1) => worlds((food) => { near(food, 'Graddon').lean = lean; const land = landIn(food, 'Graddon'); land.ruler.loyalty = loyalty; land.store = full * land.full; });
  const loyal = runs(2, 9);
  assert.ok(count(loyal, what) > 2 * count(runs(2, 2), what) && count(runs(0, 9), what) === 0 && count(runs(2, 9, 0.1), what) < count(loyal, what) / 5);
  const { food, events: [{ villages }] } = only(loyal, what);
  assert.equal(near(food, 'Graddon').villages, near(first, 'Graddon').villages - villages);
  assert.ok(same(people(food), people(first)) && landIn(food, 'Graddon').people > landIn(first, 'Graddon').people);
});

test('villages 3: an ambitious lord takes free villages, but not in a hunger or after a war', () => {
  const what = 'a lord takes free villages', runs = (ambition, more = {}) => worlds((food) => { for (const land of food.lands) if (land.ruler) { land.ruler.ambition = ambition; Object.assign(land, more); } });
  const wants = runs(9);
  assert.ok(count(wants, what) > 5 * count(runs(4), what) && count(wants, what) > 50);
  assert.equal(count(runs(9, { hungry: 2 }), what) + count(runs(9, { tired: 24 }), what), 0);
  const { food, events: [{ land }] } = only(wants, what);
  assert.ok(landIn(food, land).people > landIn(first, land).people && landIn(food, land).obeys < landIn(first, land).obeys);
});

test('villages 4: many villages together fight a lord whom nobody loves, and a lost fight keeps the lords away', () => {
  const what = 'free villages fight a lord', wants = (obeys, safe = null) => worlds((food) => { for (const land of food.lands) if (land.ruler) Object.assign(land, { obeys }).ruler.ambition = 9; for (const group of food.free) group.safe = safe; }, 400);
  const hated = wants(1), loved = wants(9);
  assert.ok(count(hated, what) > 2 * count(loved, what), `${count(hated, what)} and ${count(loved, what)}`);
  const [won, lost] = [true, false].map((ends) => only(hated, what, (event) => event.won === ends));
  assert.ok(near(won.food, won.events[0].land).safe === 20 && near(won.food, won.events[0].land).villages === near(first, won.events[0].land).villages);
  assert.ok(near(lost.food, lost.events[0].land).villages < near(first, lost.events[0].land).villages);
  assert.ok(won.events[0].dead > 0);
  const tries = (runs) => count(runs, what) + count(runs, 'a lord takes free villages');
  assert.ok(tries(wants(1, 15)) < tries(hated) / 5);
});

test('villages 5: villages leave a lord whom nobody loves, sooner in a war', () => {
  const what = 'villages leave a lord', runs = (obeys, wars = []) => worlds((food) => { landIn(food, 'Graddon').obeys = obeys; food.wars = wars; });
  const from = (list) => all(list, what).filter(({ land }) => land === 'Graddon').length;
  const hard = runs(1);
  assert.ok(from(hard) > 5 && from(runs(8)) === 0 && from(runs(1, ['Graddon'])) > 1.4 * from(hard), `${from(hard)}`);
  const { food, events: [{ villages }] } = only(hard, what, ({ land }) => land === 'Graddon');
  assert.equal(near(food, 'Graddon').villages, near(first, 'Graddon').villages + villages);
  assert.ok(same(people(food), people(first)));
});

test('villages 6: more bandits rob the free villages more often, and some villages pay a lord for protection with an oath', () => {
  const what = 'bandits rob free villages', runs = (many, loyalty = 5) => worlds((food) => { food.bandits.Tranelle *= many; for (const land of food.lands) if (land.ruler) land.ruler.loyalty = loyalty; });
  const often = runs(4, 9);
  assert.ok(count(often, what) > 2 * count(runs(1), what) && count(runs(1), what) > 0);
  const oaths = (list) => all(list, what).filter(({ villages }) => villages).length;
  assert.ok(oaths(often) > oaths(runs(4, 1)));
  const { food, events: [{ land }] } = only(often, what);
  assert.ok(near(food, land).store < near(first, land).store);
});
