// node --test names/test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BIG_NAMES } from './big-names.mjs';
import { borderNames, mix, placeName } from './names.mjs';
import { OLD_WORDS } from './old-words.mjs';
import { placeForms, riverForms } from './places.mjs';
import { nearestRegions, positionOf, TOWNS } from './regions.mjs';
import { wear } from './sounds.mjs';

const wiki = new URL('../wiki/pages/', import.meta.url);
const today = Object.entries(BIG_NAMES).flatMap(([where, lists]) =>
  Object.values(lists).flat().map((old) => ({ where, name: wear(old, where, 0) })));

test('the names agree with the decided names of the past', () => {
  for (const hero of ['Severo', 'Belisa', 'Galbren']) assert.equal(wear(hero, 'tranelle', 4500), hero);
  assert.equal(wear('Ambarui', 'olmiri', 4500), 'Ambarui');
  assert.equal(wear('Nagare', 'sorenai', 4500), 'Nagare');
  assert.equal(wear('Estevaro', 'varagne', 1900), 'Estevar');
});

test('the names of today follow the rules for names', () => {
  const places = new Set(readdirSync(wiki).map((file) => file.replace('.md', '')));
  for (const { where, name } of today) {
    assert.doesNotMatch(name, where === 'sorenai' ? /k/i : /[kh]/i);
    if (where !== 'sorenai') assert.ok(name.match(/[aeiou]+/gi).length <= 3, `${name} is too long`);
    assert.ok(!places.has(name.toLowerCase()), `${name} is the name of something else`);
  }
});

test('a mixed name takes the start of one name and the end of the other', () => {
  assert.equal(mix('Belisa', 'Orella'), 'Belella');
  assert.equal(mix('Pasquale', 'Galbren'), 'Pasen');
});

test('a position belongs to the region of the nearest town, also across the line of 180 degrees', () => {
  const region = (longitude, latitude) => nearestRegions({ longitude, latitude })[0].region;
  assert.equal(region(0, 0), 'tranelle');
  assert.equal(region(-83, -8), 'varagne');
  assert.equal(region(-179, 4), 'varagne');
  assert.equal(region(83, 21), 'neresol');
  assert.equal(region(-160, 26), 'medrenne');
});

test('a place has the position from its wiki page', () => {
  assert.deepEqual(positionOf('Campouvre'), { longitude: -81.8, latitude: -9.6 });
  assert.deepEqual(positionOf('nunosemi'), { longitude: 63, latitude: -61 });
  assert.throws(() => positionOf('Severast'), /no place/);
});

test('old words wear down to the towns of today', () => {
  assert.deepEqual(placeForms('tagliata nova', 'tranelle', 4000), ['Tagliata nova']);
  const reached = TOWNS.filter(({ region, name, words }) => words && placeForms(words, region, 0).includes(name));
  for (const name of ['Tagnova', 'Campouvre', 'Gadolz', 'Fincrev']) assert.ok(reached.some((town) => town.name === name), name);
});

test('the name of a region gives its real towns too', () => {
  const names = Array.from({ length: 3000 }, () => placeName({ place: 'Tranelle' }).name);
  assert.ok(names.includes('Tagnova'));
});

test('a river of the Ondavan wears down to a short name', () => {
  assert.ok(riverForms('velo', 'tranelle', 0).includes('Vell'));
});

test('every people has names for towns, rivers and mountains, and they follow the rules for names', () => {
  for (const people of ['ondavan', 'olmiri', 'sorenai']) {
    for (const kind of ['town', 'river', 'mountain']) {
      for (let i = 0; i < 300; i++) {
        const { name } = placeName({ kind, place: 'Solvano', people });
        assert.doesNotMatch(name, people === 'sorenai' ? /k/i : /[kh]/i);
      }
    }
  }
});

test('the wiki page lists every old word for rivers and mountains', () => {
  const page = readFileSync(new URL('names-of-new-places.md', wiki), 'utf8');
  for (const words of Object.values(OLD_WORDS).flatMap((kind) => Object.values(kind).flat())) assert.ok(page.includes(`${words} (`), words);
});

test('names from across a border become more common over the years, and less common farther away', () => {
  const share = (place, yearsAgo) => {
    const regions = nearestRegions(positionOf(place));
    return borderNames(regions[0], regions, yearsAgo).find(({ region }) => region === 'tranelle').share;
  };
  assert.ok(share('Benarve', 0) > share('Benarve', 1000));
  assert.ok(share('Benarve', 0) > share('Vauquet', 0));
  assert.equal(share('Benarve', 3600), 0);
});

test('the wiki page lists every name of today', () => {
  const page = readFileSync(new URL('names-of-people.md', wiki), 'utf8');
  for (const { name } of today) assert.match(page, new RegExp(`\\b${name}\\b`));
});
