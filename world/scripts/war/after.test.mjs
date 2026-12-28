// node --test world/scripts/war/after.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { firstFood } from '../food/food.mjs';
import { quarrel } from '../food/hunger.mjs';
import { decides } from '../people/seats.mjs';
import { isAdult } from '../people/people.mjs';
import { many } from '../shared/runs.mjs';
import { afterWars } from './after.mjs';

const landIn = (food, town) => food.lands.find(({ name }) => name === town);

// The first day in a later year, with a change for all rulers.
const day = (rulers = {}) => {
  const food = firstFood();
  Object.assign(food, { year: 20, half: 1 });
  for (const land of food.lands) if (land.ruler) land.ruler = { ...(decides(food.folk, land.name) ?? land.ruler), ...rulers };
  return food;
};

// What happens around these events, in many worlds.
const seen = (what, events, change = () => {}, rulers = {}, seeds = many.slice(0, 300)) => seeds.flatMap((seed) => {
  const food = day(rulers), told = [];
  change(food);
  const attacks = afterWars(food, food.lands, events, chance(seed), (event) => told.push(event));
  return told.filter((event) => event.what === what).map((event) => ({ ...event, food, attacks }));
});

test('realms 18: a held town rises more often when it obeys little, and only when the ruler marches', () => {
  const holds = (obeys) => (food) => { for (const town of ['Narmay', 'Boccalt']) Object.assign(landIn(food, town), { holder: 'Ferrun', obeys, since: 19 }); };
  const marches = [{ what: 'a realm grows', land: 'Ferrun', other: 'Foscar', how: 'field', dead: 0 }];
  const low = seen('a held town rises', marches, holds(2));
  assert.ok(low.length > 2 * seen('a held town rises', marches, holds(8)).length);
  assert.equal(seen('a held town rises', [{ ...marches[0], how: 'opens' }], holds(2)).length, 0);
  assert.ok(low.some(({ free }) => free) && low.some(({ free }) => !free));
  for (const { food, land, free } of low) assert.equal(landIn(food, land).holder, free ? null : 'Ferrun');
});

test('war 32: a small quarrel brings the protector into a war with a neighbor', () => {
  const quarrels = seen('a small quarrel', [], undefined, {}, many);
  assert.ok(quarrels.length > 0);
  for (const { land, other, to, dead, attacks } of quarrels) {
    assert.ok(dead > 0 && other !== to && land !== to);
    assert.ok(attacks.some((attack) => attack.who === other && attack.land === to));
  }
});

test('war 33: a robbed town calls a neighbor, and an ambitious one with little loyalty stays', () => {
  const robbed = [{ what: 'brigands rob villages', land: 'Vassarn', won: true }];
  const stays = (ambition, loyalty) => seen('a helper stays', robbed, undefined, { ambition, loyalty }, many);
  const greedy = stays(9, 2);
  assert.ok(greedy.length > 3 * stays(3, 9).length, `${greedy.length}`);
  for (const { food, other } of greedy) assert.equal(landIn(food, 'Vassarn').holder, other);
});

test('war 34: a peace hides the worst point, and the children fight for it', () => {
  const fight = (town) => [{ what: 'attack', who: 'Ferrun', land: 'Foscar', town, villages: 0, dead: { Ferrun: 800, Foscar: 900 } }];
  const angry = (food) => { food.feelings['Ferrun and Foscar'] = 6; };
  assert.equal(seen('a peace with one hard sentence', fight(true), angry).length, 0);
  const peaces = seen('a peace with one hard sentence', fight(false), angry);
  assert.ok(peaces.length > 10);
  const { food } = peaces[0];
  assert.ok(quarrel(food, 'Ferrun', 'Foscar') <= 1);
  const [{ wakes }] = food.peaces, told = [];
  assert.ok(wakes >= 40 && wakes <= 60);
  Object.assign(food, { year: wakes });
  afterWars(food, food.lands, [], chance(1), (event) => told.push(event));
  assert.ok(told.some(({ what }) => what === 'the old peace is read again'));
  assert.ok(quarrel(food, 'Ferrun', 'Foscar') >= 6);
});

test('war 35: who opens a gate from inside has a name, when the person has a cause', () => {
  const siege = (end) => [{ what: 'attack', who: 'Ferrun', land: 'Foscar', town: true, course: [{ how: 'siege', days: 40, end }], dead: {} }];
  const hates = (food) => {
    const ruler = decides(food.folk, 'Foscar').id;
    const one = Object.values(food.folk.all).find((other) => other.group === 'Foscar' && other.id !== ruler && isAdult(food.folk, other));
    one.grudges = [{ who: ruler, of: 'somebody', since: 1 }];
  };
  const opened = seen('a gate opens from inside', siege('traitor'), hates);
  assert.ok(opened.length && opened.every(({ who, why }) => who && why === 'hate'));
  assert.equal(seen('a gate opens from inside', siege('hunger'), hates).length, 0);
});

test('war 36: the letter of peace comes too late more often on a long way', () => {
  const late = (other) => seen('the peace comes too late', [{ what: 'a realm grows', land: 'Ferrun', other, won: false, how: 'field', dead: 500 }], undefined, {}, many).length;
  assert.ok(late('Lirost') > 3 * late('Tendelo'), `${late('Lirost')} and ${late('Tendelo')}`);
});

test('war 37: a clever ruler with little loyalty tells a lie, and it can come out', () => {
  // Boccalt already holds a town, so its smaller neighbor is afraid.
  const realm = (food) => { landIn(food, 'Caldrun').holder = 'Boccalt'; };
  const lies = (cleverness, loyalty) => seen('a lie sets two towns against each other', [], realm, { cleverness, loyalty }, many);
  const sly = lies(9, 2);
  assert.ok(sly.length > 3 * lies(3, 9).length, `${sly.length}`);
  const { food, land, other, to } = sly[0];
  const before = quarrel(food, other, to), told = [];
  for (let seed = 1; seed <= 200 && !told.length; seed++) afterWars(food, food.lands, [], chance(seed), (event) => event.what === 'a lie comes out' && event.land === land && told.push(event));
  assert.ok(told.length);
  assert.ok(quarrel(food, other, to) < before);
});

test('war 38: in a war between two cities of Varagne that hate each other, a dam can break, once in a city', () => {
  const war = [{ what: 'attack', who: 'Benarve', land: 'Luscet', region: 'Varagne', town: false, course: [], dead: {} }];
  const hate = (much) => (food) => { food.feelings['Benarve and Luscet'] = much; };
  const broken = seen('a war kills the water', war, hate(10), {}, many);
  assert.ok(broken.length > 2 * seen('a war kills the water', war, hate(-4), {}, many).length, `${broken.length}`);
  for (const { food } of broken) assert.ok(landIn(food, 'Luscet').fields < landIn(firstFood(), 'Luscet').fields);
  assert.equal(seen('a war kills the water', war, (food) => { hate(10)(food); landIn(food, 'Luscet').dry = 5; }, {}, many).length, 0);
});
