// node --test world/scripts/people/deeds.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quarrel } from '../food/hunger.mjs';
import { many, yearWith } from '../shared/runs.mjs';
import { judge } from '../towns/judge.mjs';
import { chance } from '../shared/chance.mjs';
import { court } from './court.mjs';
import { companies, hides, killers, peaces, threats, whiteStones } from './deeds.mjs';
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

test('people 30: a ruler calls a peace at Selmarc, and a signed peace takes most of the quarrel away', () => {
  const loyal = told(peaces, 'a peace at Selmarc', war('Coflens', { loyalty: 9, cleverness: 9 }), [], 1000);
  const signed = loyal.find(({ signs }) => signs), failed = loyal.find(({ signs }) => !signs);
  const before = yearWith(1, [], () => {}).food;
  assert.ok(quarrel(signed.food, 'Coflens', 'Narmay') < quarrel(before, 'Coflens', 'Narmay') - 3);
  assert.ok(quarrel(failed.food, 'Coflens', 'Narmay') >= quarrel(before, 'Coflens', 'Narmay'));
  assert.ok(landOf(signed.food, 'Narmay').tired > 20);
  assert.ok(loyal.filter(({ signs }) => signs).length > loyal.length / 2);
  assert.ok(loyal.length > told(peaces, 'a peace at Selmarc', war('Coflens', { loyalty: 2, cleverness: 2 }), [], 1000).length);
  assert.equal(told(peaces, 'a peace at Selmarc', () => {}).length, 0);
});

test('people 31: fighters without pay leave with a captain, and the roads have more bandits', () => {
  const lost = [{ what: 'a ransom', land: 'Coflens', other: 'Narmay' }];
  const left = told(companies, 'a company leaves', (food) => set(food, 'Coflens', { loyalty: 2 }), lost);
  const [{ food, many: fighters, who }] = left;
  assert.ok(food.folk.all[who].is === 'captain' && fighters > 0);
  assert.equal(food.bandits.Tranelle, food.firstBandits.Tranelle + fighters);
  assert.ok(left.filter(({ fights }) => fights).length > left.length * 0.8);
  const store = (event) => landOf(event.food, 'Coflens').store;
  assert.ok(store(left.find(({ wins }) => wins)) < store(left.find(({ wins }) => !wins)));
  assert.ok(left.every(({ fights, dead }) => fights === dead > 0));
  assert.ok(left.length > told(companies, 'a company leaves', (one) => set(one, 'Coflens', { loyalty: 9 }), lost).length);
  assert.equal(told(companies, 'a company leaves', () => {}).length, 0);
});

test('people 32: about 1 of 4 finders hides a white stone, and an order pays for it when the knights miss it', () => {
  const rich = (food) => { for (const order of Object.values(food.orders.all)) order.coins = 100000; };
  const total = (food, what) => Object.values(food.orders.all).reduce((sum, one) => sum + one[what], 0);
  const before = yearWith(1, [], () => {}, rich).food;
  const sold = many.slice(0, 100).map((seed) => { const { food } = yearWith(seed, [], whiteStones, rich); assert.equal(total(food, 'white'), total(before, 'white')); return (total(before, 'coins') - total(food, 'coins')) / 1000; });
  const share = sold.reduce((sum, one) => sum + one, 0) / sold.length / total(before, 'finds');
  assert.ok(share > 0.25 * 0.7 * 0.8 && share < 0.25 * 0.7 * 1.2, `${share}`);
  const told32 = told(whiteStones, 'a white stone is sold', rich, [], 3000);
  assert.ok(told32.length && told32.length < many.length / 20);
  assert.ok(hides(9, 2) > 0.35 && hides(2, 9) < 0.15);
  assert.ok(told32.some(({ caught }) => caught));
});

test('people 33: a threatened ruler pays, kills, or lets the secret come out', () => {
  const all = told(threats, 'a threat', (food) => { food.secrets = []; food.folk.secrets = [{ what: 'murder', who: ruler(food, 'Coflens').id, land: 'Coflens', since: 15, victim: 'Nobody', blamed: 'Narmay' }]; }, [], 1000);
  const of = (end) => all.find((event) => event.end === end);
  const before = yearWith(1, [], () => {}).food;
  assert.equal(of('pays').food.folk.secrets.length, 1);
  assert.equal(landOf(of('pays').food, 'Coflens').obeys, landOf(before, 'Coflens').obeys - 1);
  assert.ok(of('kills').food.folk.all[of('kills').who].dead && of('kills').food.folk.secrets.length === 1);
  assert.equal(of('refuses').food.folk.secrets.length, 0);
});

const hate = (food) => {
  food.feelings['Coflens and Narmay'] = 10;
  set(food, 'Coflens', { ambition: 10, loyalty: 1 });
};

test('people 34: a ruler with ambition and without loyalty pays for the murder of an enemy', () => {
  const all = told(killers, 'a paid murder', hate, [], 1000).filter(({ other }) => other === 'Coflens');
  const before = yearWith(1, [], () => {}, hate).food;
  const known = all.find((event) => event.known), hidden = all.find((event) => event.killed && !event.known);
  assert.ok(all.some(({ killed }) => !killed));
  assert.ok(all.every((event) => event.food.folk.all[event.with] && event.with !== event.who));
  assert.ok(quarrel(known.food, 'Coflens', known.land) >= quarrel(before, 'Coflens', known.land));
  assert.equal(hidden.food.folk.all[hidden.before].why, 'murder');
  const wronged = ({ food, before: dead }) => Object.values(food.folk.all).filter(({ grudges }) => grudges?.some(({ of }) => of === food.folk.all[dead].name)).length;
  assert.ok(all.some((event) => event.killed && event.known && wronged(event)));
  assert.equal(wronged(hidden), 0);
  assert.equal(hidden.food.folk.secrets.filter(({ what }) => what === 'paid').length, 1);
  assert.equal(told(killers, 'a paid murder', (food) => { hate(food); set(food, 'Coflens', { loyalty: 10 }); }).filter(({ other }) => other === 'Coflens').length, 0);
  const later = many.slice(0, 300).flatMap((seed) => { const events = []; court(structuredClone(hidden.food.folk), chance(seed), (event) => event && events.push(event), { mood: () => 5, quarrel: () => 0 }); return events; }).find(({ what }) => what === 'a paid murder comes out');
  assert.deepEqual(later.quarrel, [hidden.land, 'Coflens', 4]);
  assert.ok(later.years < 100);
});

test('towns 13: a burned mill takes grain from the town', () => {
  const store = (crime) => {
    const { food } = yearWith(1, [], () => {});
    const land = landOf(food, 'Solvano');
    const before = land.store;
    judge(food, land, chance(1), () => {}, { crime, rich: false, how: 'works' });
    return land.store / before;
  };
  assert.ok(Math.abs(store('burned a mill') - 0.9) < 0.001);
  assert.equal(store('killed a neighbor'), 1);
});
