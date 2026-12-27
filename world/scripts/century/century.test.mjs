// node --test world/scripts/century/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUSTOMS } from '../customs/customs.mjs';
import { centuries, years } from '../shared/runs.mjs';
import { TELLS, TOLD } from './century.mjs';

test('century 1: the same seed gives the same history', () => {
  assert.deepEqual(years(7, 12).events, years(7, 12).events);
  assert.notDeepEqual(years(7, 12).events, years(8, 12).events);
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
