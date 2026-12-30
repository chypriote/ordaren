// node --test world/scripts/war/wishes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { SLOW, many } from '../shared/runs.mjs';
import { decides } from '../people/seats.mjs';
import { firstFood } from '../food/food.mjs';
import { wishes } from './wishes.mjs';

// The wars that rulers wish for in many worlds, forty years after the first day.
const seen = (what, change, seeds = many.slice(0, 200)) => seeds.flatMap((seed) => {
  const food = firstFood(), told = [];
  Object.assign(food, { year: 41, half: 1 });
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
  change?.(food);
  const fights = wishes(food, food.lands, chance(seed), (event) => event && told.push(event));
  return told.filter((event) => event.what === what).map((event) => ({ ...event, food, fights }));
});
const rulers = (years) => (food) => {
  for (const land of food.lands) if (land.ruler?.id) {
    Object.assign(food.folk.all[land.ruler.id], { born: food.folk.year - years });
    land.ruler = { ...land.ruler, ambition: 9 };
  }
  food.feelings = Object.fromEntries(food.lands.flatMap((one) => food.lands.filter(({ name }) => name > one.name).map((other) => [`${one.name} and ${other.name}`, 8])));
};

test('war 39: an old ruler with a great quarrel attacks the rival once, and a young one seldom does', SLOW, () => {
  const old = seen('an old ruler settles a feud', rulers(72));
  assert.ok(old.length > 0 && old.length > 10 * seen('an old ruler settles a feud', rulers(30)).length);
  for (const { land, other, food, fights } of old) {
    assert.ok(fights.some((attack) => attack.who === land && attack.land === other));
    assert.equal(food.folk.all[food.lands.find(({ name }) => name === land).ruler.id].settled, food.year);
  }
});

test('war 40: after many good years with full stores, a town marches to a neighbor', () => {
  const full = (troubled) => (food) => { for (const land of food.lands) Object.assign(land, { store: land.full, troubled, hungry: 0, tired: 0 }); };
  const calm = seen('a feast starts a war', full(-40));
  assert.ok(calm.length > 0 && calm.every(({ land, other, fights }) => fights.some((attack) => attack.who === land && attack.land === other)));
  assert.ok(calm.length > 10 * seen('a feast starts a war', full(40)).length);
});
