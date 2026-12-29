// Who pays for a murder.
// node --test world/scripts/people/murder.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quarrel } from '../food/hunger.mjs';
import { many, yearWith } from '../shared/runs.mjs';
import { chance } from '../shared/chance.mjs';
import { court } from './court.mjs';
import { killers } from './deeds.mjs';
import { seatOfTown } from './seats.mjs';

const ruler = (food, town) => food.folk.all[seatOfTown(food.folk, town).holder];
const set = (food, town, stats) => Object.assign(ruler(food, town), stats);
// One year of one act, for many seeds.
const told = (step, what, change, news = [], count = 600) => many.slice(0, count).flatMap((seed) => {
  const { food, events } = yearWith(seed, news, step, change);
  return events.filter((event) => event.what === what).map((event) => ({ ...event, food }));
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

test('people 34: in a family feud, who does not dare to go pays for the murder', () => {
  const feud = (courage) => (food) => {
    const one = ruler(food, 'Coflens');
    Object.assign(one, { courage, loyalty: 1, grudges: [{ who: ruler(food, 'Narmay').id, of: 'Somebody', since: 19, deaths: 1, house: true }] });
  };
  const paid = (courage) => told(killers, 'a paid murder', feud(courage), [], 1000).filter(({ of }) => of === 'Somebody');
  const coward = paid(2);
  assert.ok(coward.length > paid(10).length);
  assert.ok(coward.every(({ land, other }) => land === 'Narmay' && other === 'Coflens'));
  assert.equal(coward[0].food.folk.all[coward[0].who].grudges.length, 0);
});

const before = () => yearWith(1, [], () => {}).food;
