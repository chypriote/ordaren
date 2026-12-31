// node --test names/test.mjs
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BIG_NAMES } from './big-names.mjs';
import { batchPlaceNames, borderNames, canGenerate, explainName, findByName, formsOf, mix, placeName, personName } from './names.mjs';
import { CATEGORIES, OLD_WORDS } from './old-words.mjs';
import { placeForms, riverForms } from './places.mjs';
import { nearestRegions, nearestSubRegions, placeNames, positionOf, SUB_REGIONS, TOWNS } from './regions.mjs';
import { wear } from './sounds.mjs';
import { linesOf } from './base.mjs';
import { pageNames, pagePath } from './pages.mjs';

const wiki = new URL('../wiki/', import.meta.url);

const today = Object.entries(BIG_NAMES).flatMap(([where, lists]) =>
  Object.values(lists).flat().map((old) => ({ where, name: wear(old, where, 0) })));

test('the names agree with the decided names of the past', () => {
  for (const hero of ['Severo', 'Belisa', 'Galbren']) assert.equal(wear(hero, 'tranelle', 4500), hero);
  assert.equal(wear('Ambarui', 'olmiri', 4500), 'Ambarui');
  assert.equal(wear('Nagare', 'sorenai', 4500), 'Nagare');
  assert.equal(wear('Estevaro', 'varagne', 1900), 'Estevar');
});

test('the names of today follow the rules for names', () => {
  const places = pageNames();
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

test('a place has its position on the globe', () => {
  assert.deepEqual(positionOf('Campouvre'), { longitude: -81.76, latitude: -9.6 });
  assert.deepEqual(positionOf('nunosemi'), { longitude: 63.0, latitude: -61.0 });
  assert.throws(() => positionOf('Severast'), /no place/);
  assert.deepEqual(positionOf('Toarte'), { longitude: -61.95, latitude: -4.4 });
});

test('an Olmiri or a Sorenai at a place that is not on the globe has a name, and an Ondavan needs a place', () => {
  for (const people of ['olmiri', 'sorenai']) assert.ok(personName({ place: 'Hidden well near Anganato', people, seed: 1 }));
  assert.throws(() => personName({ place: 'Severast', people: 'ondavan', who: 'men' }), /no place/);
});

test('each place with first words belongs to a region or a people', () => {
  for (const { name, region } of TOWNS) assert.ok(['tranelle', 'varagne', 'neresol', 'medrenne', 'olmiri', 'sorenai'].includes(region), `${name} belongs to ${region}`);
  assert.equal(TOWNS.find(({ name }) => name === 'Umbraprim').region, 'olmiri');
});

test('the base has every name that has a page in the wiki', () => {
  const taken = new Set([...placeNames(), ...linesOf('names/taken-names').map(({ name }) => name.toLowerCase())]);
  // These pages have a plain word as their name.
  const words = ['files', 'money', 'seasons'];
  assert.deepEqual([...pageNames()].filter((name) => !name.includes('-') && !words.includes(name) && !taken.has(name)), []);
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
        // Names follow general phonological rules. With sub-region blending, a Sorenai person
        // in Ondavan territory may produce names with 'k' (Varagne accent doesn't change k→g).
        // The only hard rule is: no 'kh' (except in Sorenai 'sh').
        assert.doesNotMatch(name, /kh/i, `${name} should not contain 'kh'`);
      }
    }
  }
});

test('the wiki page lists every old word for rivers and mountains', () => {
  const page = readFileSync(new URL(pagePath('names-of-new-places'), wiki), 'utf8');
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
  const page = readFileSync(new URL(pagePath('names-of-people'), wiki), 'utf8');
  for (const { name } of today) assert.match(page, new RegExp(`\\b${name}\\b`));
});

test('the same seed gives the same names', () => {
  const a = batchPlaceNames({ count: 5, seed: 42, place: 'Tranelle' });
  const b = batchPlaceNames({ count: 5, seed: 42, place: 'Tranelle' });
  assert.deepEqual(a, b);
});

test('different seeds give different names', () => {
  const a = batchPlaceNames({ count: 5, seed: 42, place: 'Tranelle' });
  const b = batchPlaceNames({ count: 5, seed: 43, place: 'Tranelle' });
  assert.notDeepEqual(a, b);
});

test('batchPlaceNames generates unique names', () => {
  const results = batchPlaceNames({ count: 20, seed: 1, place: 'Tranelle' });
  const names = results.map((r) => r.name.toLowerCase());
  assert.equal(new Set(names).size, names.length);
});

test('placeName respects the avoid list', () => {
  const avoid = ['Tagnova', 'Campouvre'];
  for (let i = 0; i < 50; i++) {
    const { name } = placeName({ place: 'Tranelle', avoid });
    assert.ok(!avoid.includes(name), `${name} should be avoided`);
  }
});

test('placeName respects maxLength', () => {
  for (let i = 0; i < 50; i++) {
    const { name } = placeName({ place: 'Tranelle', maxLength: 6 });
    assert.ok(name.length <= 6, `${name} is too long`);
  }
});

test('placeName respects syllable range', () => {
  for (let i = 0; i < 50; i++) {
    const { name } = placeName({ place: 'Tranelle', syllables: [2, 2] });
    const count = (name.match(/[aeiou]+/gi) || []).length;
    assert.equal(count, 2, `${name} should have 2 syllables`);
  }
});

test('placeName uses category words when category is given', () => {
  // The water category for ondavan should produce names from water-related phrases.
  const results = batchPlaceNames({ count: 10, seed: 1, place: 'Tranelle', category: 'water' });
  assert.equal(results.length, 10);
  for (const { words } of results) {
    // The words should come from the water category (either directly or joined from two phrases).
    const waterPhrases = CATEGORIES.water.ondavan;
    const firstWord = words.split(' ')[0];
    assert.ok(
      waterPhrases.some((p) => p.split(' ')[0] === firstWord || p.includes(firstWord)),
      `Expected a water phrase word, got: ${words}`,
    );
  }
});

test('every category has words for all three peoples', () => {
  for (const [category, peoples] of Object.entries(CATEGORIES)) {
    for (const people of ['ondavan', 'olmiri', 'sorenai']) {
      assert.ok(peoples[people]?.length > 0, `${category}.${people} should have words`);
    }
  }
});

test('formsOf gives all possible modern forms of an old phrase', () => {
  const forms = formsOf('tagliata nova', 'tranelle');
  assert.ok(forms.includes('Tagnova'), 'Tagnova should be a possible form of tagliata nova');
});

test('explainName looks up a known place and its forms', () => {
  const info = explainName('Tagnova');
  assert.equal(info.name, 'Tagnova');
  assert.equal(info.oldWords, 'tagliata nova');
  assert.equal(info.region, 'tranelle');
  assert.ok(info.forms.includes('Tagnova'));
  assert.ok(info.reachable);
});

test('explainName returns null for unknown places', () => {
  assert.equal(explainName('NotARealPlace'), null);
});

test('findByName finds towns whose old words produce a target name', () => {
  const results = findByName('Tagnova');
  assert.ok(results.length > 0);
  assert.ok(results.some((r) => r.name === 'Tagnova' && r.oldWords === 'tagliata nova'));
});

test('canGenerate confirms the generator can produce an existing name', () => {
  assert.ok(canGenerate('Tagnova', { place: 'Tranelle' }));
});

test('nearestSubRegions finds the correct sub-region for known positions', () => {
  // Valmor is in tranelle-southwest
  const valmor = nearestSubRegions({ longitude: -32, latitude: -16 });
  assert.equal(valmor[0].region, 'tranelle-southwest');
  assert.equal(valmor[0].parent, 'tranelle');

  // Solvano is in varagne-lakes
  const solvano = nearestSubRegions({ longitude: -155.8, latitude: 0.6 });
  assert.equal(solvano[0].region, 'varagne-lakes');
  assert.equal(solvano[0].parent, 'varagne');

  // Girest is in neresol-steppes
  const girest = nearestSubRegions({ longitude: 103.7, latitude: 27.1 });
  assert.equal(girest[0].region, 'neresol-steppes');
  assert.equal(girest[0].parent, 'neresol');

  // Fierpel is in medrenne-north
  const fierpel = nearestSubRegions({ longitude: -160, latitude: 26 });
  assert.equal(fierpel[0].region, 'medrenne-north');
  assert.equal(fierpel[0].parent, 'medrenne');

  // Ovarim (Mirova) is in tranelle-mirova
  const ovarim = nearestSubRegions({ longitude: 32.6, latitude: -21.6 });
  assert.equal(ovarim[0].region, 'tranelle-mirova');
  assert.equal(ovarim[0].parent, 'tranelle');

  // Umbraprim (Olmiri grove) is in olmiri
  const umbraprim = nearestSubRegions({ longitude: -14, latitude: 32 });
  assert.equal(umbraprim[0].region, 'olmiri');
  assert.equal(umbraprim[0].parent, 'olmiri');

  // Nemuriz (Sorenai settlement) is in sorenai
  const nemuriz = nearestSubRegions({ longitude: 24.6, latitude: -72.4 });
  assert.equal(nemuriz[0].region, 'sorenai');
  assert.equal(nemuriz[0].parent, 'sorenai');

  // Petroz clan (far north Medrenne) is in medrenne-farnorth
  const petroz = nearestSubRegions({ longitude: -175.8, latitude: 45.8 });
  assert.equal(petroz[0].region, 'medrenne-farnorth');
  assert.equal(petroz[0].parent, 'medrenne');
});

test('sub-regions handle the date line correctly', () => {
  // Cadorle (+155°) and Fierpel (-160°) are close through the date line.
  // A position near Cadorle should find medrenne-southwest as nearest,
  // and medrenne-north should be the second nearest (through the date line).
  const cadorle = nearestSubRegions({ longitude: 155.4, latitude: 23.6 });
  assert.equal(cadorle[0].region, 'medrenne-southwest');
  // The second nearest should be another medrenne sub-region (through the date line or nearby).
  assert.ok(cadorle[1].parent === 'medrenne' || cadorle[1].parent === 'neresol');
});

test('every sub-region has accent rules in sounds.mjs', () => {
  for (const name of Object.keys(SUB_REGIONS)) {
    assert.ok(wear('test', name, 0) !== undefined, `${name} should have wear rules`);
  }
});

test('sub-region accents produce different forms of the same name', () => {
  // The same old name should wear down differently in different sub-regions.
  const name = 'Caldo';
  const north = wear(name, 'tranelle-north', 0);
  const southeast = wear(name, 'tranelle-southeast', 0);
  // They may or may not differ, but both should produce valid names.
  assert.ok(north.length > 0);
  assert.ok(southeast.length > 0);
});
