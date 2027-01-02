// Acts of hate and greed: a trap, a hidden stone and a threat.
// node --test world/scripts/people/feud.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SLOW, many, yearWith } from '../shared/runs.mjs';
import { hides, peaces, reach, threats, whiteStones } from './deeds.mjs';
import { seatOfTown } from './seats.mjs';

const landOf = (food, town) => food.lands.find(({ name }) => name === town);
const ruler = (food, town) => food.folk.all[seatOfTown(food.folk, town).holder];
const set = (food, town, stats) => Object.assign(ruler(food, town), stats);
// One year of one act, for many seeds.
const told = (step, what, change, news = [], count = 600) => many.slice(0, count).flatMap((seed) => {
  const { food, events } = yearWith(seed, news, step, change);
  return events.filter((event) => event.what === what).map((event) => ({ ...event, food }));
});

const war = (town, stats) => (food) => {
  food.fought['Coflens and Narmay'] = { since: 15, last: 20 };
  for (const one of ['Coflens', 'Narmay']) set(food, one, stats);
};

test('people 41: with a great hate, the side with little loyalty lays a trap, and then rulers seldom meet', SLOW, () => {
  const hate = (loyalty) => (food) => {
    war('Coflens', { loyalty: 9, cleverness: 9, ambition: 5 })(food);
    set(food, 'Narmay', { loyalty, cleverness: 5, ambition: 9 });
    food.feelings['Coflens and Narmay'] = 8;
  };
  const traps = told(peaces, 'a trap at the peace meeting', hate(1), [], 1000);
  assert.ok(traps.length > 0 && traps.some(({ drinks }) => drinks) && traps.some(({ drinks }) => !drinks));
  for (const { land, other, with: guest, drinks, food } of traps) {
    assert.deepEqual([land, other], ['Narmay', 'Coflens']);
    assert.equal(Boolean(food.folk.all[guest].dead), drinks);
    assert.equal(food.wary, food.year + 50);
  }
  assert.ok(traps.length > 3 * told(peaces, 'a trap at the peace meeting', hate(9), [], 1000).length);
  const meets = (wary) => told(peaces, 'a peace at Selmarc', (food) => { war('Coflens', { loyalty: 9, cleverness: 9 })(food); food.wary = wary; }, [], 1000).filter(({ comes }) => comes).length;
  assert.ok(meets(0) > 2 * meets(99));
});

test('people 32: about 1 of 4 finders hides a white stone, and the knights execute half of them', () => {
  const total = (food, what) => Object.values(food.orders.all).reduce((sum, one) => sum + one[what], 0);
  const before = yearWith(1, [], () => {}).food;
  const gone = many.slice(0, 100).map((seed) => { const { food } = yearWith(seed, [], whiteStones); assert.equal(total(food, 'coins'), total(before, 'coins')); return total(before, 'white') - total(food, 'white'); });
  const share = gone.reduce((sum, one) => sum + one, 0) / gone.length / total(before, 'finds');
  assert.ok(share > 0.25 * 0.5 * 0.8 && share < 0.25 * 0.5 * 1.2, `${share}`);
  const named = told(whiteStones, 'a white stone is sold', () => {}, [], 3000);
  assert.ok(named.length && named.length < many.length / 20);
  assert.ok(named.every(({ food, who, caught }) => !!food.folk.all[who].dead === caught));
  assert.ok(hides(9, 2) > 0.35 && hides(2, 9) < 0.15);
  const free = structuredClone(before);
  for (const order of Object.values(free.orders.all)) order.posts = [];
  assert.ok(reach(free, 'Falsariva', 'Campouvre') > reach(free, 'Falsariva', 'Barlegne'));
  assert.ok(reach(free, 'Falsariva', 'Barlegne') > reach(before, 'Falsariva', 'Barlegne'));
  const to = (market) => named.filter((event) => event.market === market).length;
  assert.ok(to('Campouvre') > to('Barlegne'));
});

test('people 33: a threatened ruler pays, kills, or lets the secret come out', () => {
  const all = told(threats, 'a threat', (food) => { food.secrets = []; food.folk.secrets = [{ what: 'murder', who: ruler(food, 'Coflens').id, land: 'Coflens', since: 15, victim: 'Nobody', blamed: 'Narmay' }]; }, [], 1000);
  const of = (end) => all.find((event) => event.end === end);
  const before = yearWith(1, [], () => {}).food;
  assert.equal(of('pays').food.folk.secrets.length, 1);
  // The ruler pays from the own part, so the people do not love the ruler less. The one who threatened keeps the coins.
  const paid = of('pays'), town = landOf(paid.food, 'Coflens');
  assert.equal(town.obeys, landOf(before, 'Coflens').obeys);
  assert.ok(town.spent > 0 && town.purses[paid.who].grams === town.spent);
  assert.ok(of('kills').food.folk.all[of('kills').who].dead && of('kills').food.folk.secrets.length === 1);
  assert.equal(of('refuses').food.folk.secrets.length, 0);
});

const hate = (food) => {
  food.feelings['Coflens and Narmay'] = 10;
  set(food, 'Coflens', { ambition: 10, loyalty: 1 });
};

const before = () => yearWith(1, [], () => {}).food;
