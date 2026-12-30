// node --test world/scripts/troubles/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { chance } from '../shared/chance.mjs';
import { KINDS, TROUBLES_TOLD, troublesYear } from './troubles.mjs';

const YEARS = 100;
// The causes of troubles come in about every second year.
const CAUSES = KINDS.filter(({ after }) => after).map(({ after }) => ({ what: after }));
// Plays only the troubles on the first day. "open" are the troubles that are there at the start.
const play = (seed, years = YEARS, open = [], bands = []) => {
  const food = firstFood(), events = [], luck = chance(seed);
  food.troubles = { open, bands };
  for (let i = 0; i < years; i++, food.year++) troublesYear(food, i % 2 ? CAUSES : [], luck, (event) => events.push(event));
  return { food, events };
};
const many = Array.from({ length: 20 }, (_, seed) => play(seed + 1));
const all = many.flatMap(({ events }) => events);
const of = (what) => all.filter((event) => event.what === what);
const at = (size, kind = 'wizard') => ({ kind, place: 'Valmor', since: 1, size });

test('troubles 1: about 15 troubles come in a century, each kind in its land', () => {
  const starts = of('a trouble starts');
  assert.ok(starts.length / many.length > 10 && starts.length / many.length < 20, `${starts.length / many.length}`);
  const { lands } = firstFood();
  for (const { kind, land } of starts.filter(({ kind }) => kind === 'caldorso')) assert.equal(lands.find(({ name }) => name === land).region, 'Neresol', kind);
  assert.deepEqual(KINDS.map(({ name }) => name).filter((name) => !starts.some(({ kind }) => kind === name)), []);
});

test('troubles 2: a trouble does harm each year', () => {
  const before = firstFood().lands.find(({ name }) => name === 'Valmor');
  const after = play(1, 1, [at(2)]).food.lands.find(({ name }) => name === 'Valmor');
  assert.ok(after.people < before.people && after.store < before.store);
});

test('troubles 3: a few troubles grow large', () => {
  const grown = of('a trouble grows').length, started = of('a trouble starts').length;
  assert.ok(grown > 0 && grown < started / 3, `${grown} of ${started}`);
});

test('troubles 4: most troubles end without a band', () => {
  const alone = of('a trouble ends').length, band = of('a band ends a trouble').length;
  assert.ok(alone > band, `${alone} against ${band}`);
  for (const how of ['locals', 'alone']) assert.ok(of('a trouble ends').some((event) => event.how === how), how);
});

test('troubles 5: a band wins more often against a small trouble than against a large one', () => {
  const wins = (size) => Array.from({ length: 400 }, (_, seed) => play(seed, 1, [at(size)], [{ from: 'Valmor', people: 5, wins: 0, since: 1 }]).events)
    .flat().filter(({ what }) => what.startsWith('a band')).map(({ what }) => what);
  const part = (size) => { const fought = wins(size); return fought.filter((what) => what === 'a band ends a trouble').length / fought.length; };
  assert.ok(part(1) > part(4) + 0.2, `${part(1)} against ${part(4)}`);
});

test('troubles 6: a band that wins twice becomes a company or a noble family', () => {
  assert.ok(of('a band settles').length > 0);
  for (const event of all) assert.ok(!/undefined|NaN/.test(TROUBLES_TOLD[event.what](event)), TROUBLES_TOLD[event.what](event));
});
