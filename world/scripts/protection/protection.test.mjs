// node --test world/scripts/protection/protection.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { firstFood } from '../food/food.mjs';
import { feel, fightFor, friendship, quarrel } from '../food/hunger.mjs';
import { decides } from '../people/seats.mjs';
import { firstDay } from '../shared/lists.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { many, once } from '../shared/runs.mjs';
import { protectionYear, wards } from './protection.mjs';

const landIn = (food, town) => food.lands.find(({ name }) => name === town);

// The first day in a later year, with a change for all rulers.
const first = firstFood();
const day = (rulers = {}) => {
  const food = structuredClone(first);
  Object.assign(food, { year: 20, half: 2 });
  for (const land of food.lands) if (land.ruler) land.ruler = { ...(decides(food.folk, land.name) ?? land.ruler), ...rulers };
  return food;
};

// One year of the protected towns, in many worlds.
const worlds = (change = () => {}, rulers = {}, seeds = many.slice(0, 300)) => seeds.map((seed) => {
  const food = day(rulers), events = [];
  change(food);
  const attacks = protectionYear(food, food.lands, chance(seed), (event) => events.push(event));
  return { food, events, attacks };
});
const seen = (what, ...args) => worlds(...args).flatMap(({ events, ...world }) => events.filter((event) => event.what === what).map((event) => ({ ...event, ...world })));
const hates = (one, two, much = 10) => (food) => feel(food, one, two, much);

test('protection 1: a town that another one takes loses its protector, and a taken protector cannot protect', () => {
  const [taken] = worlds((food) => { landIn(food, 'Selmarc').holder = 'Lirost'; landIn(food, 'Ferrun').holder = 'Lirost'; }, {}, [1]);
  assert.equal(landIn(taken.food, 'Selmarc').protector, null);
  assert.equal(landIn(taken.food, 'Tendelo').protector, null);
  assert.deepEqual(taken.events.filter(({ why }) => why === 'gone').map(({ land }) => land), ['Tendelo']);
});

test('protection 2: a protected town sends grain to its protector, or coins when it needs the grain, and less with a quarrel', () => {
  const sends = (change) => {
    const [{ food }] = worlds(change, {}, [1]), town = landIn(food, 'Selmarc');
    return { tons: landIn(day(), 'Selmarc').store - town.store, grams: -(town.coins ?? 0), got: landIn(food, 'Foscar').coins ?? 0 };
  };
  const usual = sends();
  assert.ok(usual.tons > 0);
  assert.ok(sends(hates('Selmarc', 'Foscar', 8)).tons < usual.tons / 2);
  const hungry = sends((food) => { landIn(food, 'Selmarc').hungry = 2; });
  assert.equal(hungry.tons, 0);
  assert.ok(hungry.grams > 0 && hungry.got >= hungry.grams);
  const low = sends((food) => { landIn(food, 'Selmarc').store = landIn(food, 'Selmarc').full / 4; });
  assert.ok(low.grams > usual.grams);
});

test('protection 3: protected towns come to help when their protector is attacked, a friend more often', () => {
  const comes = once((much) => many.slice(0, 300).reduce((sum, seed) => {
    const food = day();
    feel(food, 'Selmarc', 'Foscar', much);
    return sum + wards(food, food.lands, ['Lirost', 'Foscar'], [], chance(seed)).helps.filter(({ name }) => name === 'Selmarc').length;
  }, 0));
  assert.ok(comes(-5) > 3 * comes(6), `${comes(-5)} and ${comes(6)}`);
  const food = day();
  assert.equal(wards(food, food.lands, ['Lirost', 'Selmarc'], [], chance(1)).helps.length, 0);
  // They stand on the walls, and do not walk to a fight for villages.
  const fights = (villages) => many.slice(0, 100).some((seed) => {
    const one = day(), end = fightFor(one, one.lands, landIn(one, 'Ferrun'), landIn(one, 'Bonripos'), { town: 'Bonripos', villages, km: way('Ferrun', 'Bonripos').km, hate: 8 }, chance(seed));
    return Boolean(end?.against.Ulonda?.sworn);
  });
  assert.ok(fights(false) && !fights(true));
});

test('protection 4: a town that is strong for its protector resents it, and a weak one is glad', () => {
  const [{ food }] = worlds(() => {}, {}, [1]);
  assert.ok(quarrel(food, 'Caldrun', 'Boccalt') > 0);
  assert.ok(friendship(food, 'Tendelo', 'Ferrun') > 0);
});

const left = (change, rulers) => seen('a town leaves its protector', change, rulers).filter(({ land }) => land === 'Caldrun');

test('protection 5: a town leaves more often with a large quarrel and a weak protector', () => {
  const calm = left(), angry = left(hates('Caldrun', 'Boccalt'));
  assert.ok(angry.length > 5 * (calm.length + 1), `${angry.length} and ${calm.length}`);
  const weak = left((food) => { hates('Caldrun', 'Boccalt', 4)(food); landIn(food, 'Boccalt').people /= 3; });
  assert.ok(weak.length > left(hates('Caldrun', 'Boccalt', 4)).length);
  for (const { food } of angry) assert.equal(landIn(food, 'Caldrun').protector, null);
});

test('protection 6: an ambitious protector marches against the town that left', () => {
  // Caldrun lies too far from Boccalt for an army, so this test takes a nearer pair.
  const back = (ambition) => worlds(hates('Selmarc', 'Foscar'), { ambition }, many).flatMap(({ attacks }) => attacks.filter((attack) => attack.back && attack.land === 'Selmarc'));
  assert.ok(back(10).length > 0);
  assert.equal(back(0).length, 0);
});

test('protection 7: a weak town with a large quarrel asks a much stronger neighbor to protect it', () => {
  const asks = (change) => seen('under protection', change).filter(({ land, how }) => land === 'Vetroner' && how === 'asks');
  const afraid = asks(hates('Vetroner', 'Lirost'));
  assert.ok(afraid.length > 3 * asks().length, `${afraid.length}`);
  for (const { food, other } of afraid) assert.equal(landIn(food, 'Vetroner').protector, other);
});

test('protection 8: a protector offers protection or a pact to a town between two of its places, and not to a town far from them', () => {
  const offers = [...seen('under protection', () => {}, {}, many).filter(({ how }) => how === 'offered'), ...seen('a pact', () => {}, {}, many).map(({ other, land }) => ({ land: other, other: land }))];
  assert.ok(offers.some(({ land, other }) => land === 'Porzate' && other === 'Boccalt'));
  assert.ok(!offers.some(({ land }) => land === 'Ruvalda'));
});

test('protection 9: a town that refuses loses food, and the protector marches against it', () => {
  const refused = seen('a town refuses', hates('Porzate', 'Boccalt'), {}, many).filter(({ land }) => land === 'Porzate');
  assert.ok(refused.length > 0);
  for (const { food, attacks } of refused) assert.ok(landIn(food, 'Porzate').store < landIn(day(), 'Porzate').store && attacks.every((attack) => !attack.way || attack.land !== 'Porzate' || attack.who === 'Boccalt'));
  assert.ok(refused.some(({ attacks }) => attacks.some((attack) => attack.land === 'Porzate' && attack.who === 'Boccalt')));
});

test('protection 10: a town near a city on the same water obeys it on the first day, a farther one is an ally, and the others are free', () => {
  const ties = firstDay('ties'), { lands, pacts } = first;
  for (const { town, city, tie, days_on_foot: days } of ties) {
    if (tie === 'protectorate') assert.equal(landIn(first, town).protector, city);
    else assert.ok(pacts.some(({ towns }) => towns.includes(town) && towns.includes(city)), town);
    assert.ok(tie !== 'protectorate' || days <= 7, town);
  }
  const tied = new Set(ties.map(({ town }) => town));
  assert.ok(lands.filter(({ name, protector }) => PLACE[name]?.k === 'Town' && !tied.has(name) && !protector).length > 400);
});
