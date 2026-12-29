// node --test world/scripts/war/pacts.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { attacked, fightFor } from '../food/hunger.mjs';
import { decides } from '../people/seats.mjs';
import { day as first, many, once } from '../shared/runs.mjs';
import { stateYear } from '../towns/state.mjs';
import { breaks, called, pactsYear, plan, term } from './pacts.mjs';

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
// The first year of many worlds. A pact changes only the pacts and the feelings.
const inWorlds = (count, food) => many.slice(0, count).flatMap((seed) => year({ ...food, pacts: structuredClone(food.pacts), feelings: { ...food.feelings } }, seed)).filter(({ what }) => what === 'a pact');
const sworn = (change, rulers) => { const food = day(rulers); change?.(food); return inWorlds(300, food); };

const pairs = (list) => list.map(({ land, other }) => [land, other].sort().join(' and '));
const enemies = (food) => { for (const pair of ['Coflens and Valmor', 'Bostre and Valmor']) food.feelings[pair] = 9; };

test('war 27: neighbors swear to defend each other because of a danger, and seldom with an enemy', () => {
  const usual = sworn();
  assert.ok(usual.length > 5);
  const takes = (count) => (food) => { for (const town of ['Tendelo', 'Selmarc', 'Malfan', 'Caldrun'].slice(0, count)) landIn(food, town).holder = 'Ferrun'; };
  const afraid = once((count) => sworn(takes(count)).filter(({ why, against }) => why === 'a realm' && against === 'Ferrun').length);
  assert.equal(usual.filter(({ why }) => why === 'a realm').length, 0);
  // The more towns a ruler takes, the more the others fear it.
  assert.ok(afraid(4) > 1.3 * afraid(2) && afraid(2) > 0, `${afraid(2)} and ${afraid(4)}`);
  assert.ok(sworn(takes(4), { cleverness: 9 }).length > sworn(takes(4), { cleverness: 2 }).length);
  assert.ok(!pairs(usual).some((pair) => ['Ferrun and Foscar', 'Coflens and Narmay'].includes(pair)));
});

test('war 27: each partner, each kilometer and each town that somebody took makes a pact less likely, and nothing forbids it', () => {
  // Coflens and Bostre hate Valmor. How often do they swear?
  const count = (change = () => {}, pacts = []) => { const food = day({}, pacts); enemies(food); change(food); return pairs(inWorlds(1000, food)).filter((pair) => pair === 'Bostre and Coflens').length; };
  const none = count(), one = count(undefined, [['Coflens', 'Galzot']]), two = count(undefined, [['Coflens', 'Galzot'], ['Bostre', 'Mezzau']]);
  assert.ok(none > 1.5 * one && one > two && one > 0, `${none}, ${one} and ${two}`);
  const took = count((food) => { landIn(food, 'Narmay').holder = 'Coflens'; });
  assert.ok(took < none, `${took}`);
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
  assert.ok(count(loyal, 'stays') < 5 && count(loyal, 'betrays') < 3);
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
  // The larger the quarrel, the sooner it ends the pact.
  const angry = once((quarrel) => count(ends((food) => { food.feelings['Ferrun and Valmor'] = quarrel; }), 'a quarrel'));
  assert.ok(angry(2) < angry(4) && angry(4) < angry(6), `${angry(2)}, ${angry(4)} and ${angry(6)}`);
  assert.equal(count(ends((food) => { landIn(food, 'Valmor').holder = 'Foscar'; }), 'gone'), seeds.length);
  assert.ok(count(ends((food) => { food.year = 30; }), 'no danger') > 10);
});

test('war 27: a council swears less often than a lord', () => {
  const count = once((elects) => { const food = day(); if (elects) for (const seat of food.folk.seats) if (['Ferrun', 'Valmor'].includes(seat.land) && seat.rules) seat.how = 'election'; enemies(food); food.feelings['Ferrun and Valmor'] = -5; return pairs(inWorlds(1000, food)).filter((pair) => pair === 'Ferrun and Valmor').length; });
  assert.ok(count(true) < 0.8 * count(false), `${count(true)} and ${count(false)}`);
});

test('war 30: the word of a council holds for some years, and longer between friends', () => {
  const years = (friends) => { const food = day(); food.feelings['Benarve and Maigel'] = -friends; return term(food, 'Benarve', 'Maigel').until - food.year; };
  assert.ok(years(0) >= 5 && years(5) > years(0));
  assert.deepEqual(term(day(), 'Ferrun', 'Valmor'), {});
  const ends = (now) => seeds.map((seed) => { const food = day({ loyalty: 2 }, [['Benarve', 'Maigel']]); Object.assign(food.pacts[0], { rulers: ['the old one', 'the old one'], until: 20 }); food.year = now; return year(food, seed).find(({ what, land, other }) => what === 'a pact ends' && [land, other].includes('Maigel'))?.why ?? 'stands'; });
  const count = (list, why) => list.filter((one) => one === why).length;
  // A new ruler changes nothing before the end of the years.
  assert.equal(count(ends(19), 'stands'), seeds.length);
  assert.ok(count(ends(20), 'the term') > 10);
});
