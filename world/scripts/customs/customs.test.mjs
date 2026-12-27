// node --test world/scripts/customs/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { customsYear, has } from './customs.mjs';
import { faithYear } from './faith.mjs';
import { sickness, sicknessYear } from './sickness.mjs';
import { alone, centuries, day, many, rulers, yearWith } from '../shared/runs.mjs';

test('a new way begins only where the old one failed, and only in its own region', () => {
  const begins = (news) => many.slice(0, 100).flatMap((seed) => yearWith(seed, news, customsYear).events.filter(({ what, custom }) => what === 'a new custom' && custom === 'elections'));
  assert.equal(begins([]).length, 0);
  assert.equal(begins([{ what: 'rising', land: 'Bandur', how: 'falls' }]).length, 0);
  const all = begins([{ what: 'rising', land: 'Maigel', how: 'falls' }]);
  assert.ok(all.length > 3 && all.every(({ land }) => land === 'Maigel'));
});

test('a law goes from town to town, and a city that elects has seats with elections', () => {
  const food = structuredClone(day), luck = chance(4);
  rulers(food, luck, () => {});
  food.customs.has.elections = { Maigel: 20 };
  const count = [];
  for (food.year = 21; food.year < 61; food.year++) { customsYear(food, luck, () => {}); count.push(Object.keys(food.customs.has.elections ?? {}).length); }
  assert.ok(count[2] < 5 && count.at(-1) > count[2], count.join(' '));
  for (const { name } of food.lands) if (name !== 'Maigel' && has(food, 'elections', name)) assert.ok(food.folk.seats.some(({ land, how }) => land === name && how === 'election'));
});

test('the believers in a town are never more than all people, and new faiths need a beast', () => {
  for (const { states } of centuries()) for (const { faith } of states) for (const share of Object.values(faith.shares)) {
    const whole = Object.values(share).reduce((sum, part) => sum + part, 0);
    assert.ok(whole >= 0 && whole <= 1 && Object.values(share).every((part) => part >= 0));
  }
  const begins = (news) => many.slice(0, 40).flatMap((seed) => yearWith(seed, news, faithYear).events).filter(({ what }) => what === 'a new faith');
  assert.equal(begins([]).length, 0);
  assert.ok(begins([{ what: 'a beast walks', beast: 'Issurit', place: 'Torlamp', stones: 18000 }]).every(({ faith }) => faith === 'the faith without magic'));
  assert.ok(begins([{ what: 'people fight a beast', beast: 'Ur', place: 'Trepass', limb: true }]).length > 5);
});

test('people walk to the giant only after a hard hunger or a great sickness, and very rarely', () => {
  const walks = (news) => many.filter((seed) => yearWith(seed, news, faithYear).events.some(({ what }) => what === 'the walk to the giant')).length;
  assert.equal(walks([]), 0);
  const after = walks([{ what: 'hunger', region: 'Varagne', dead: 20000 }]);
  assert.ok(after > 3 && after < 30, `${after} of 1000`);
});

test('a great sickness comes about once in a century, and sometimes twice', () => {
  const times = many.slice(0, 200).map((seed) => alone(seed, 100, () => {}, [(food, luck, tell) => { food.passes = 1; sicknessYear(food, luck, tell); }]).events.filter(({ what }) => what === 'a great sickness').length);
  const share = (least) => times.filter((n) => n >= least).length / 200;
  assert.ok(share(1) > 0.55 && share(1) < 0.85, `${share(1)} with one or more`);
  assert.ok(share(2) > 0.2 && share(2) < 0.5, `${share(2)} with two or more`);
});

test('a great sickness kills about one of ten in a region, and fewer behind a closed gate', () => {
  for (const seed of many.slice(0, 40)) {
    const people = ({ lands }) => Object.fromEntries(lands.map((land) => [land.name, land.people]));
    let before;
    const { food, events: [{ closed }] } = yearWith(seed, [], (one, luck, tell) => { before = people(one); sickness(one, 'Neresol', luck, tell); });
    const after = people(food), part = (names) => 1 - names.reduce((sum, name) => sum + after[name], 0) / names.reduce((sum, name) => sum + before[name], 0);
    const open = food.lands.filter(({ region, name }) => region === 'Neresol' && !closed.includes(name)).map(({ name }) => name);
    assert.ok(part(open) > 0.05 && part(open) < 0.16);
    for (const name of closed) assert.ok(part([name]) < 0.03);
    assert.equal(after.Valmor, before.Valmor);
  }
});
