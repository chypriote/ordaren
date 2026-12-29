// A gate that opens from inside, a lie and a dam.
// node --test world/scripts/war/tricks.test.mjs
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
