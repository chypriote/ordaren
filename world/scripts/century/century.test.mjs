// node --test world/scripts/century/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CUSTOMS } from '../customs/customs.mjs';
import { firstFood, harvest } from '../food/food.mjs';
import { personName, placeName, withChance } from '../../../names/names.mjs';
import { positionOf } from '../../../names/regions.mjs';
import { chance } from '../shared/chance.mjs';
import { less, more } from '../shared/scales.mjs';
import { centuries, many, years } from '../shared/runs.mjs';
import { TELLS, TOLD } from './century.mjs';

test('century 1: the same seed gives the same history', () => {
  assert.deepEqual(years(7, 12).events, years(7, 12).events);
  assert.notDeepEqual(years(7, 12).events, years(8, 12).events);
});

test('century 1: the same seed gives the same new people, with the same names', () => {
  const born = (seed) => { const first = firstFood().folk.all; return Object.entries(years(seed, 12).food.folk.all).filter(([id]) => !first[id]).map(([, { name, group }]) => `${name} ${group}`); };
  assert.ok(born(7).length > 20);
  assert.deepEqual(born(7), born(7));
  assert.notDeepEqual(born(7), born(8));
});

const lines = centuries().flatMap(({ events }) => events).filter(({ what }) => TELLS[what] ?? TOLD[what]).map((event) => (TELLS[event.what] ?? TOLD[event.what])(event)).filter(Boolean);
test('century 2: each line is a whole sentence, and nothing is missing in it', () => {
  assert.ok(lines.length > 1000);
  for (const line of lines) assert.ok(!/undefined|NaN|null|Infinity|\[object/.test(line) && /[.?!]$/.test(line), line);
});

test('century 3: a line has one number at most', () => {
  for (const line of lines) assert.ok((line.match(/\d[\d,]*/g) ?? []).length < 2, line);
});

test('century 4: the chronicle has a text for the start and the end of each new way', () => {
  const event = { land: 'Ferrun', region: 'Tranelle', names: { who: 'Orora' }, years: 20 };
  for (const custom of Object.keys(CUSTOMS)) for (const what of ['a new custom', 'most towns have the new custom', 'the old custom comes back']) assert.ok(!/undefined/.test(TELLS[what]({ ...event, what, custom })), custom);
});

// The world from a day on, for so many half years.
const from = (food, seed, halves) => {
  const events = [];
  for (let i = 0; i < halves; i++) { const end = harvest(food, chance(seed), []); food = end.food; events.push(...end.events); }
  return { food, events };
};

test('century 5: the rolls of a subject do not depend on the rolls before', () => {
  const [one, two] = [chance(7), chance(7)];
  for (let i = 0; i < 100; i++) one.next();
  const rolls = (luck) => Array.from({ length: 20 }, luck.next);
  assert.deepEqual(rolls(one.at('weather', 40)), rolls(two.at('weather', 40)));
  for (const other of [one.at('weather', 41), one.at('duels', 40), chance(8).at('weather', 40)]) assert.notDeepEqual(rolls(other), rolls(two.at('weather', 40)));
  // Near names and near seeds do not give near rolls.
  const first = Array.from({ length: 4000 }, (_, i) => chance(1).at('weather', i).next());
  for (const part of [0.1, 0.5, 0.9]) assert.ok(Math.abs(first.filter((roll) => roll < part).length / 4000 - part) < 0.03);
});

test('century 5: each world has its own rolls, in each year', () => {
  const rolls = many.slice(0, 100).flatMap((seed) => Array.from({ length: 100 }, (_, year) => chance(seed).at(year, 'war').next()));
  assert.equal(new Set(rolls).size, rolls.length);
});

test('century 5: a different fate of some towns does not change the weather', () => {
  const sky = ({ events }) => events.filter(({ what }) => what.endsWith('bad harvest'));
  const other = firstFood();
  for (const land of other.lands.slice(0, 10)) land.store = 0;
  const [usual, changed] = [from(firstFood(), 3, 80), from(other, 3, 80)];
  assert.notDeepEqual(usual.events, changed.events);
  assert.ok(sky(usual).length > 5);
  assert.deepEqual(sky(usual), sky(changed));
});

test('century 5: the world goes on from a saved year with only its seed', () => {
  const saved = JSON.parse(JSON.stringify(from(firstFood(), 5, 20).food));
  assert.deepEqual(from(saved, 5, 20).events, from(firstFood(), 5, 40).events.filter(({ year }) => year > 10));
});

test('century 5: no script takes chance from another place', () => {
  const scripts = globSync(fileURLToPath(new URL('..', import.meta.url)).replaceAll('\\', '/') + '**/*.mjs').filter((file) => !file.endsWith('.test.mjs'));
  assert.ok(scripts.length > 40);
  for (const file of scripts) assert.ok(!/Math\.random|Date\.now|new Date|randomUUID/.test(readFileSync(file, 'utf8')), file);
});

test('century 5: the same rolls give the same name, also for a whole region', () => {
  const names = (place) => Array.from({ length: 60 }, (_, seed) => withChance(chance(seed).next, () => [personName({ place, people: 'ondavan', who: 'women' }), placeName({ place }).name]));
  for (const place of ['Campouvre', 'Tranelle', 'Varagne']) assert.deepEqual(names(place), names(place), place);
  // Without rolls, nobody picks a town of a region.
  assert.throws(() => positionOf('Tranelle'));
});

test('century 6: a scale goes step by step, and never jumps at a number', () => {
  assert.equal(more(5, 5), 0.5);
  assert.equal(less(5, 5), 0.5);
  assert.equal(more(0, 5), 0);
  for (let what = 1; what < 40; what++) {
    assert.ok(more(what + 1, 20) > more(what, 20) && less(what + 1, 20) < less(what, 20));
    assert.ok(more(what + 1, 20) - more(what, 20) < 0.1);
  }
  assert.ok(more(5, 20) > 0 && more(60, 20) < 1);
});

test('century 7: each event has a number, and its cause is an earlier event of the same history', () => {
  for (const { events } of centuries()) {
    const byId = new Map(events.map((event) => [event.id, event]));
    events.forEach((event, i) => {
      assert.ok(i === 0 || event.id > events[i - 1].id);
      if (event.cause && event.cause !== 'chance') assert.ok(byId.has(event.cause) && event.cause < event.id, `${event.what}: ${event.cause}`);
    });
    const of = (...whats) => events.filter(({ what }) => whats.includes(what));
    for (const event of of('a sickness in a town', 'the Tremor walks', 'bad harvest', 'very bad harvest')) assert.equal(event.cause, 'chance');
    for (const ransom of of('a ransom')) assert.ok(byId.get(ransom.cause)?.armies, 'a ransom comes after a war');
    for (const hunger of of('hunger').filter(({ why }) => why.startsWith('a bad harvest'))) assert.ok(hunger.cause === 'chance' || byId.get(hunger.cause)?.region === hunger.region);
    assert.ok(of('attack').every(({ cause }) => cause));
  }
});

// The people script fills the seats at the start of a year, so a seat can stay empty until the year is over.
test('nobody who died or fled keeps a seat into the next year', () => {
  for (const { states } of centuries()) states.forEach(({ folk: { seats, all } }, i) => {
    const today = 1042 + i;
    for (const { title, holder } of seats) {
      const one = all[holder];
      assert.ok(one, `${today}: ${title} has a holder who does not exist`);
      assert.ok((one.dead ?? today) >= today && (one.fled ?? today) >= today, `${today}: ${title} has a holder who died in ${one.dead} or fled in ${one.fled}`);
    }
  });
});

test('a held town obeys a town, an order or a realm of knights that exists', () => {
  for (const { states } of centuries()) states.forEach(({ lands, orders }, i) => {
    const exist = new Set([...lands.map(({ name }) => name), ...Object.keys(orders.all), orders.league?.name]);
    for (const { name, holder } of lands) if (holder) assert.ok(exist.has(holder), `${1042 + i}: ${name} obeys ${holder}, which does not exist`);
  });
});
