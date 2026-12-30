// The great stories of a century, and what they leave behind.
// node --test world/scripts/century/story.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { friendship, quarrel } from '../food/hunger.mjs';
import { chance } from '../shared/chance.mjs';
import { yearWith } from '../shared/runs.mjs';
import { firstStory, isGreat, push, storyYear } from './story.mjs';

const { food: first } = yearWith(1, [], () => {});
const LORDS = ['Foscar', 'Ferrun', 'Coflens'];
const LEAGUE = [
  [30, { what: 'the orders make a league', land: 'Luctarond', other: 'Foscar', members: ['Luctarond', 'Belisond'] }],
  [33, { what: 'the lords unite', land: 'Luctarond', members: ['Luctarond', 'Belisond'], lords: LORDS }],
  [35, { what: 'the knights found a realm', land: 'Luctarond', members: ['Luctarond', 'Belisond'] }],
  [36, { what: 'the realm of the knights attacks', land: 'Eldamar', other: 'Narmay' }],
  [38, { what: 'an order takes a town', land: 'Belisond', other: 'Narmay' }],
  [42, { what: 'towns are free again', land: 'Eldamar', towns: ['Narmay'] }],
  [43, { what: 'the league ends', land: 'Luctarond', members: ['Luctarond', 'Belisond'] }],
];
// Tells these events to a world without other events, year by year.
const play = (list, until, seed = 1) => {
  const food = { ...structuredClone(first), story: firstStory() }, told = [];
  for (let year = 1; year <= until; year++) for (const half of [1, 2]) {
    Object.assign(food, { year, half });
    storyYear(food, half === 1 ? list.filter(([when]) => when === year).map(([, event], i) => ({ id: year * 100 + i, year, half, ...event })) : [], chance(seed).at(year), (event) => told.push({ year, ...event }));
  }
  return { food, told };
};

test('century 11: a story with many different steps is great, and one with a few steps is not', () => {
  const { told } = play(LEAGUE, 80);
  assert.equal(told.length, 1);
  const [{ kind, land, other, lords, steps, from }] = told;
  assert.deepEqual([kind, land, other, lords, steps.length, from], ['the league', 'Foscar', 'Luctarond', LORDS, 7, 4300]);
  assert.equal(play(LEAGUE.slice(0, 5), 80).told.length, 0);
  // Ten attacks are one step.
  const attacks = Array.from({ length: 10 }, (_, i) => [36 + i, LEAGUE[3][1]]);
  assert.equal(play([...LEAGUE.slice(0, 3), ...attacks], 80).told.length, 0);
  assert.ok(!isGreat({ steps: Array(8).fill('a step'), since: 30, last: 33, names: LORDS }));
});

test('century 12: the pressure rises in quiet years, and falls after a great story', () => {
  const at = (year, story = {}) => push({ story: { ...firstStory(), ...story }, year }, 'the tree');
  assert.ok(at(5) < 1.1 && at(30) > 2 && at(60) > at(30) && at(1000) <= 5);
  assert.ok(at(60, { since: 58 }) < 1.1);
});

test('century 12: the same kind does not come again for about 80 years, and another kind waits while a great story runs', () => {
  const same = (years) => push({ story: { ...firstStory(), since: 100, told: { 'the tree': 100 } }, year: 100 + years }, 'the tree');
  assert.ok(same(20) < 0.05 && same(80) > 1.5);
  const { food } = play(LEAGUE, 43);
  assert.equal(food.story.now.length, 1);
  assert.ok(push(food, 'the tree') < push(food, 'the league') && push(food, 'the tree') > 0);
});

test('century 13: what a great story leaves behind does not fade', () => {
  const { food } = play(LEAGUE, 80);
  assert.equal(food.story.stays.length, 2 * LORDS.length - 1);
  // The hate of other years fades, and this one comes back each year.
  for (const pair of Object.keys(food.feelings)) food.feelings[pair] = 0;
  const later = (years) => { for (let i = 0; i < years; i++) { Object.assign(food, { year: food.year + 1, half: 2 }); storyYear(food, [], chance(1).at(food.year), () => {}); } };
  later(30);
  for (const lord of LORDS) assert.ok(quarrel(food, lord, 'Luctarond') > 5, lord);
  assert.ok(friendship(food, 'Foscar', 'Ferrun') > 5);
});
