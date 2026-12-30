// What a century remembers, and what it does not tell again soon.
// node --test world/scripts/century/scars.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quarrel } from '../food/hunger.mjs';
import { builders } from '../people/deeds.mjs';
import { fresh } from '../shared/fresh.mjs';
import { chance } from '../shared/chance.mjs';
import { centuries, many, yearWith } from '../shared/runs.mjs';
import { opens, scarsYear } from './scars.mjs';

const landOf = (food, town) => food.lands.find(({ name }) => name === town);
const { food: first } = yearWith(1, [], () => {});
const war = (dead) => [{ what: 'attack', id: 110002, land: 'Narmay', who: 'Coflens', dead: { Narmay: Math.round(dead * landOf(first, 'Narmay').people), Coflens: 10 }, broken: [] }];
// A war, and in many worlds one year so many years later.
const later = (years, { dead = 0.15, ambition = 9 } = {}) => {
  const food = { ...structuredClone(first), half: 2 };
  scarsYear(food, war(dead), chance(1), () => {});
  Object.assign(food, { half: 1, year: food.year + years });
  landOf(food, 'Narmay').ruler = { ...landOf(food, 'Narmay').ruler, ambition };
  return many.flatMap((seed) => {
    const world = { ...food, feelings: { ...food.feelings } }, events = [];
    scarsYear(world, [], chance(seed), (event) => events.push(event));
    return events.map((event) => ({ ...event, food: world, before: quarrel(food, 'Narmay', 'Coflens') }));
  });
};

test('century 8: after 20 to 60 years, an old war is a reason for hate again', () => {
  const [soon, then, late] = [3, 40, 150].map((years) => later(years));
  assert.ok(then.length > 10 && soon.length < then.length / 5 && late.length < then.length / 5, `${soon.length}, ${then.length} and ${late.length}`);
  for (const { land, other, about, cause, years, food, before } of then) {
    assert.deepEqual([land, other, about, cause, years], ['Narmay', 'Coflens', 'attack', 110002, 40]);
    assert.ok(quarrel(food, 'Narmay', 'Coflens') > before);
    assert.equal(food.scars.length, 0);
  }
  assert.ok(opens(20) >= 0.45 && opens(60) >= 0.45 && opens(40) > opens(20) && opens(40) > opens(60));
});

test('century 8: an ambitious ruler uses it more often, and a small wound heals', () => {
  assert.ok(later(40, { ambition: 2 }).length < later(40).length / 2);
  assert.equal(later(40, { dead: 0.005 }).length, 0);
});

test('century 8: the chronicle can say which old event it was', () => {
  for (const { events } of centuries()) {
    const known = new Map(events.map((event) => [event.id, event])), old = events.filter(({ what }) => what === 'an old wound opens');
    assert.ok(old.length > 0);
    for (const { cause, about, land } of old) {
      const event = known.get(cause);
      assert.equal(event.what, about);
      assert.ok([event.land, event.other, event.to, event.who].includes(land));
    }
  }
});

test('century 9: a story that happened a short time ago comes less often, and an old one more often', () => {
  const memory = { 'a statue|': [1, 50], 'a statue|Ferrun': [1, 50] }, at = (year, town) => fresh({ memory, year }, 'a statue', town);
  assert.ok(at(50) < 0.1 && at(52) < at(57) && at(57) === 1 && at(80) > 1.5 && at(500) <= 2);
  assert.ok(at(60, 'Ferrun') < at(60, 'Foscar') / 2 && at(60, 'Foscar') === at(60));
  // On the first day, nothing has happened yet, and each rule stands as it is.
  assert.equal(fresh({ memory: {}, year: 1 }, 'a statue', 'Ferrun'), 1);
});

test('century 9: a hungry town builds a mill less often when another one was built last year', () => {
  const news = ['Ferrun', 'Foscar', 'Coflens', 'Valmor', 'Narmay'].map((land) => ({ what: 'hunger', land }));
  const built = (memory) => many.slice(0, 400).filter((seed) => yearWith(seed, news, builders, (food) => { food.memory = memory; }).events.length).length;
  const [new_, old] = [{ 'a new mill or ditch|': [1, 19] }, {}].map(built);
  assert.ok(new_ < old / 2, `${new_} and ${old}`);
});
