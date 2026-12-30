// node --test world/scripts/people/refuses.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { many, yearWith } from '../shared/runs.mjs';
import { afterWars } from '../war/after.mjs';
import { called } from '../war/pacts.mjs';
import { killers, peaces } from './deeds.mjs';
import { refuses, saysNo } from './refuses.mjs';
import { seatOfTown } from './seats.mjs';

const landOf = (food, town) => food.lands.find(({ name }) => name === town);
const ruler = (food, town) => food.folk.all[seatOfTown(food.folk, town).holder];
const set = (food, town, stats) => Object.assign(ruler(food, town), stats);
const told = (step, change, count = 1000) => many.slice(0, count).flatMap((seed) => { const { food, events } = yearWith(seed, [], step, change); return events.map((event) => ({ ...event, food })); });

test('people 45: the more loyal a person is, the more often this person says no', () => {
  const no = many.map((seed) => refuses(chance(seed))).filter(Boolean);
  const [loyal, others] = [no.filter((loyalty) => loyalty >= 7), no.filter((loyalty) => loyalty < 5)].map(({ length }) => length);
  assert.ok(no.length > 200 && no.length < 400, `${no.length}`);
  assert.ok(loyal > 5 * others, `${loyal} and ${others}`);
});

test('people 45: a murder for money and a trap do not happen when somebody says no', () => {
  const hate = (food) => { food.feelings['Coflens and Narmay'] = 10; set(food, 'Coflens', { ambition: 10, loyalty: 1 }); };
  const murders = told(killers, hate).filter(({ land, other }) => [land, other].includes('Coflens'));
  const no = murders.filter(({ what }) => what === 'somebody says no');
  assert.ok(no.length > 5 && no.length < murders.length / 2, `${no.length} of ${murders.length}`);
  for (const { food, who, holds, with: target } of no) {
    assert.ok(!food.folk.all[target].dead && food.folk.all[who] && holds === ruler(food, 'Coflens').id);
    assert.equal(food.folk.secrets.filter(({ what }) => what === 'paid').length, 0);
  }
  const peace = told(peaces, (food) => { hate(food); food.fought['Coflens and Narmay'] = { since: 10, last: 20 }; set(food, 'Narmay', { loyalty: 9, cleverness: 9 }); });
  const wine = peace.filter(({ about }) => about === 'the wine');
  assert.ok(wine.length > 0 && wine.length < peace.filter(({ what }) => what === 'a trap at the peace meeting').length);
  // The meeting goes on.
  for (const { food } of wine) assert.ok(peace.some((event) => event.food === food && event.what === 'a peace at Selmarc'));
});

test('people 45: a captain who says no leads the fighters to the partner', () => {
  const sides = many.slice(0, 300).map((seed) => {
    const { food } = yearWith(seed, [], () => {});
    food.pacts = [{ towns: ['Ferrun', 'Valmor'], kind: 'defence', against: null, since: 1, rulers: [] }];
    for (const land of food.lands) if (land.ruler) Object.assign(land, { hungry: 0, tired: 0, ruler: { ...land.ruler, loyalty: 1, ambition: 9 } });
    return { food, ...called(food, food.lands, ['Foscar', 'Ferrun'], chance(seed)) };
  });
  const no = sides.filter(({ refused }) => refused.length);
  assert.ok(no.length > 30 && no.length < 150, `${no.length}`);
  for (const { against, broken } of no) assert.ok(against.Valmor.friend === 'Ferrun' && against.Valmor.sworn && !broken.length);
  const [{ food, refused }] = no, events = [];
  food.half = 2;
  afterWars(food, food.lands, [{ what: 'a duel', refused }], chance(1), (event) => events.push(event));
  const [event] = events;
  assert.deepEqual([event.what, event.land, event.other, event.to, event.about], ['somebody says no', 'Valmor', 'Ferrun', 'Foscar', 'the other side']);
});

test('people 45: a ruler with little loyalty hangs the person, and the town loves this ruler less', () => {
  const ends = (loyalty) => many.slice(0, 200).map((seed) => {
    const { food } = yearWith(seed, [], () => {}, (one) => set(one, 'Coflens', { loyalty })), events = [], before = landOf(food, 'Coflens').obeys;
    saysNo(food, chance(seed), (event) => events.push(event), 8, { land: 'Coflens', other: 'Narmay', holds: ruler(food, 'Coflens').id, about: 'a murder' });
    const [{ who, hangs }] = events;
    assert.equal(hangs, food.folk.all[who].why === 'hanged');
    assert.equal(landOf(food, 'Coflens').obeys < before, hangs);
    return hangs;
  }).filter(Boolean).length;
  assert.ok(ends(2) > 2 * ends(8));
});
