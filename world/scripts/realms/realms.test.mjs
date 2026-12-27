// node --test world/scripts/realms/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAlive } from '../people/people.mjs';
import { chance } from '../shared/chance.mjs';
import { PLACE } from '../shared/roads.mjs';
import { coalition } from './coalition.mjs';
import { risk, year } from './hold.mjs';
import { kings, shareOf } from './kings.mjs';
import { alone, day, many, rulers } from '../shared/runs.mjs';

const reigns = many.slice(0, 15).map((seed) => alone(seed, 100, ({ folk }) => { for (const { holder } of folk.seats) if (folk.all[holder]) folk.all[holder].ambition = 9; }, [rulers, kings]));

const allOf = (kind) => reigns.flatMap(({ events }) => events.filter(({ what }) => what === kind));

// Bonripos holds four towns, and the others look at it for one year.
const against = (seed, freed) => {
  const food = structuredClone(day), towns = ['Coflens', 'Bostre', 'Narmay', 'Ulonda'], luck = chance(seed), events = [];
  rulers(food, luck, () => {});
  food.year = 30;
  for (const { name, ruler } of food.lands) if (name === 'Bonripos') Object.assign(ruler, { ambition: 2 });
  for (const land of food.lands) if (towns.includes(land.name)) Object.assign(land, { holder: 'Bonripos', until: 60 });
  kings(food, luck, () => {});
  if (!food.kings.Bonripos) return null;
  Object.assign(food.kings.Bonripos, { freed, calm: 0 });
  food.year = 31;
  kings(food, luck, (event) => events.push(event));
  const war = events.find(({ what, land }) => what === 'the others unite' && land === 'Bonripos');
  return war && { ...war, king: food.folk.all[war.who] };
};

test('a far town is harder to rule, but not always lost', () => {
  const held = { km: 300, people: 3000, guard: 90, loyalty: 5, years: 0, byForce: true, wanted: 0 };
  assert.ok(risk({ ...held, km: 3000 }) > 2 * risk(held));
  assert.ok(risk({ ...held, byForce: false }) < risk(held));
  assert.ok(risk({ ...held, wanted: 9 }) > risk(held));
  const obeys = many.filter((seed) => { const luck = chance(seed); let town = { ...held, km: 3000 }; do town = year(town, luck); while (town.event === 'obeys' && town.years < 10); return town.event === 'obeys'; });
  assert.ok(obeys.length > 100 && obeys.length < 700, `${obeys.length} of 1,000`);
});

test('each war makes a coalition smaller, and the far lords leave first', () => {
  const lords = ['Narmay', 'Lirost', 'Boccalt'];
  const size = (wars) => Object.values(coalition(lords, 'Coflens', 'Coflens', { wars }).army?.fighters ?? {}).reduce((all, n) => all + n, 0);
  assert.ok(size(0) > size(1) && size(1) > size(2));
  const { members } = coalition(lords, 'Coflens', 'Coflens', { wars: 2 });
  assert.equal(members.find(({ comes }) => comes).lord, 'Narmay');
});

test('a crown needs a large part of a region, and no lord starts in the first five years', () => {
  assert.ok(allOf('a realm grows').every(({ year }) => year > 5));
  const crowns = allOf('a crown');
  assert.ok(crowns.length > 3, `${crowns.length} crowns`);
  for (const { realm, towns } of crowns) assert.ok(!PLACE[realm] && towns.length > 1);
  for (const { food } of reigns) for (const { lord, crown } of Object.values(food.kings)) if (crown) assert.ok(shareOf(food, lord) > 0.2);
});

test('the lords first free towns, and kill the ruler only when they come again', () => {
  const [first, again] = [null, 20].map((freed) => many.slice(0, 300).map((seed) => against(seed, freed)).filter(Boolean));
  assert.ok(first.some(({ won }) => won) && first.some(({ won }) => !won));
  assert.ok(first.every(({ falls, place, king }) => !falls && place !== 'Bonripos' && isAlive(king)));
  assert.ok(again.some(({ falls }) => falls) && again.every(({ falls, place, king }) => place === 'Bonripos' && Boolean(falls) !== isAlive(king)));
});

test('a town has one ruler, and each ruler of towns has a realm', () => {
  for (const { food } of reigns) for (const { name, holder } of food.lands) if (holder) assert.ok(food.kings[holder] && holder !== name, `${name} and ${holder}`);
});

test('an elected mayor with a crown ends the elections, and they come back when the crown is gone', () => {
  const elects = (food, town) => food.folk.seats.some(({ land, how }) => land === town && how === 'election');
  for (const { food } of reigns) for (const { lord, crown, votes } of Object.values(food.kings)) if (crown && votes) assert.ok(!elects(food, lord), lord);
  const ended = allOf('the crown is gone').filter(({ votes }) => votes);
  assert.ok(ended.length > 0);
});
