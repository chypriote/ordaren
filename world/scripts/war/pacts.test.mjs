// node --test world/scripts/war/pacts.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { attacked, fightFor } from '../food/hunger.mjs';
import { decides } from '../people/seats.mjs';
import { day as first, many } from '../shared/runs.mjs';
import { stateYear } from '../towns/state.mjs';
import { breaks, called, pactsYear, plan } from './pacts.mjs';

// The first day, with a change for some of the rulers, and with some pacts.
const day = (rulers = {}, pacts = []) => {
  const food = structuredClone(first);
  for (const land of food.lands) if (land.ruler) land.ruler = { ...(decides(food.folk, land.name) ?? land.ruler), ...rulers };
  food.pacts = pacts.map(([one, two, against]) => ({ towns: [one, two], kind: against ? 'alliance' : 'defence', against: against ?? null, since: 1, rulers: [one, two].map((town) => landIn(food, town).ruler.id) }));
  return food;
};
const landIn = (food, town) => food.lands.find(({ name }) => name === town);
const seeds = many.slice(0, 100);
const year = (food, seed) => { const events = []; pactsYear(food, chance(seed), (event) => events.push(event)); return events; };
const sworn = (change, rulers) => seeds.flatMap((seed) => { const food = day(rulers); change?.(food); return year(food, seed); }).filter(({ what }) => what === 'a pact');

test('war 27: neighbors swear to defend each other because of a danger, and never with an enemy', () => {
  const usual = sworn();
  assert.ok(usual.length > 5);
  for (const { why, against } of usual) assert.ok(why === 'an enemy' && against);
  const realm = (food) => { for (const town of ['Tendelo', 'Selmarc', 'Malfan']) landIn(food, town).holder = 'Ferrun'; };
  const now = sworn(realm), afraid = now.filter(({ why }) => why === 'a realm');
  assert.ok(afraid.length > 5 && now.length > 1.3 * usual.length);
  for (const { land, other, against } of afraid) assert.ok(against === 'Ferrun' && ![land, other].some((town) => ['Ferrun', 'Tendelo', 'Selmarc', 'Malfan'].includes(town)));
  assert.ok(sworn(realm, { cleverness: 9 }).length > sworn(realm, { cleverness: 2 }).length);
  assert.ok(![...usual, ...afraid].some(({ land, other }) => ['Ferrun and Foscar', 'Coflens and Narmay'].includes([land, other].sort().join(' and '))));
});

test('war 27: an enemy attacks a town with partners less often', () => {
  const attacks = (pacts) => many.slice(0, 400).filter((seed) => { const food = day({}, pacts); return attacked(food, landIn(food, 'Foscar'), food.lands, chance(seed)); }).length;
  assert.ok(attacks([['Foscar', 'Selmarc'], ['Foscar', 'Madrel']]) < 0.8 * attacks([]));
});

test('war 28: friends with the same enemy swear an alliance, and attack together', () => {
  const friends = (food) => { food.feelings['Benarve and Maigel'] = -2; };
  const [with_, without] = [friends, undefined].map((change) => sworn(change).filter(({ land, other, kind }) => kind === 'alliance' && land === 'Benarve' && other === 'Maigel'));
  assert.ok(with_.length > 5 && with_.every(({ against }) => against === 'Luscet'));
  assert.equal(without.length, 0);
  const plans = seeds.map((seed) => { const food = day({}, [['Benarve', 'Maigel', 'Luscet']]); return plan(food, food.lands, chance(seed)); }).filter(Boolean);
  assert.ok(plans.length > 5 && plans.every(({ who, land, ally }) => land.name === 'Luscet' && [who.name, ally].sort().join() === 'Benarve,Maigel'));
  const food = day({}, [['Benarve', 'Maigel']]);
  assert.ok(seeds.every((seed) => !plan(food, food.lands, chance(seed))));
});

test('war 28: a pact to defend each other brings nobody to an attack, but an alliance does', () => {
  const comes = (pacts, sides) => seeds.filter((seed) => { const food = day({}, pacts); return called(food, food.lands, sides, chance(seed)).against.Maigel; }).length;
  assert.equal(comes([['Benarve', 'Maigel']], ['Benarve', 'Luscet']), 0);
  assert.ok(comes([['Benarve', 'Maigel']], ['Luscet', 'Benarve']) > 60);
  assert.ok(comes([['Benarve', 'Maigel', 'Luscet']], ['Benarve', 'Luscet']) > 60);
});

test('war 29: a loyal partner comes, a disloyal one stays at home or changes sides, and a hungry one is excused', () => {
  const ends = (rulers, change = () => {}) => seeds.map((seed) => { const food = day(rulers, [['Ferrun', 'Valmor']]); change(food); return called(food, food.lands, ['Foscar', 'Ferrun'], chance(seed)); });
  const count = (list, how) => list.flatMap(({ broken }) => broken).filter((one) => one.how === how).length;
  const [loyal, bad] = [ends({ loyalty: 9, ambition: 5 }), ends({ loyalty: 1, ambition: 9 })];
  assert.ok(count(loyal, 'stays') < 5 && count(loyal, 'betrays') === 0);
  assert.ok(count(bad, 'stays') > 5 && count(bad, 'betrays') > 30);
  const [traitor] = bad.filter(({ broken }) => broken[0]?.how === 'betrays');
  assert.equal(traitor.against.Valmor.friend, 'Foscar');
  assert.ok(ends({ loyalty: 1 }, (food) => { landIn(food, 'Valmor').hungry = 2; }).every(({ broken, against }) => !broken.length && !against.Valmor));
});

test('war 29: a broken word ends the pact, and brings hate and a bad name', () => {
  const food = day({}, [['Ferrun', 'Valmor'], ['Ferrun', 'Bonripos']]);
  const broken = [{ name: 'Valmor', to: 'Ferrun', how: 'stays' }];
  breaks(food, broken);
  assert.deepEqual(food.pacts.map(({ towns }) => towns[1]), ['Bonripos']);
  assert.ok(food.feelings['Ferrun and Valmor'] > 0);
  const { fame } = landIn(food, 'Valmor');
  food.news = [{ what: 'attack', land: 'Ferrun', who: 'Foscar', won: true, broken }];
  stateYear(food);
  assert.ok(landIn(food, 'Valmor').fame < fame);
});

test('war 29: the partner has dead too, and the town with a partner loses less often', () => {
  const fight = (pacts) => seeds.map((seed) => { const food = day({ loyalty: 9 }, pacts); return fightFor(food, food.lands, landIn(food, 'Luscet'), landIn(food, 'Benarve'), { town: 'Benarve', villages: true, km: 500, hate: 7 }, chance(seed)); });
  const [helped, alone] = [fight([['Benarve', 'Maigel']]), fight([])];
  const won = (list) => list.filter((end) => end.won).length;
  assert.ok(won(helped) < won(alone), `${won(helped)} and ${won(alone)}`);
  assert.ok(helped.some(({ against, dead }) => against.Maigel?.sworn && dead.Maigel > 0));
});

test('war 30: a pact ends with a new ruler, a quarrel, a lost town or years without danger', () => {
  const ends = (change, rulers) => seeds.map((seed) => { const food = day(rulers, [['Ferrun', 'Valmor']]); change(food); return year(food, seed).find(({ what, land, other }) => what === 'a pact ends' && [land, other].includes('Valmor'))?.why ?? (food.pacts.some(({ towns }) => towns.includes('Valmor') && towns.includes('Ferrun')) ? 'stands' : 'gone'); });
  const count = (list, why) => list.filter((one) => one === why).length;
  assert.equal(count(ends(() => {}), 'stands'), seeds.length);
  const heir = (food) => { food.pacts[0].rulers[1] = 'the old one'; };
  assert.ok(count(ends(heir, { loyalty: 2 }), 'a new ruler') > count(ends(heir, { loyalty: 9 }), 'a new ruler'));
  assert.equal(count(ends((food) => { food.feelings['Ferrun and Valmor'] = 5; }), 'a quarrel'), seeds.length);
  assert.equal(count(ends((food) => { landIn(food, 'Valmor').holder = 'Foscar'; }), 'gone'), seeds.length);
  assert.ok(count(ends((food) => { food.year = 30; }), 'no danger') > 10);
});
