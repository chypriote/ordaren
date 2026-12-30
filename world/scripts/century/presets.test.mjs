// node --test world/scripts/century/presets.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weather } from '../food/harvest.mjs';
import { firstFood, harvest } from '../food/food.mjs';
import { chance } from '../shared/chance.mjs';
import { PRESETS, withPreset } from './presets.mjs';

const mean = ({ folk }, stat) => { const all = Object.values(folk.all).filter((one) => !one.dead && one.ambition); return all.reduce((sum, one) => sum + one[stat], 0) / all.length; };
const bad = (often) => { const luck = chance(1); return Array.from({ length: 4000 }, (_, i) => weather(40, luck.at(i), often)).filter((how) => how < 1).length; };
const finds = ({ orders }) => Object.values(orders.all).reduce((sum, { finds }) => sum + finds, 0);

test('century 10: a preset changes people, harvests or stones, and a history keeps it', () => {
  const wiki = withPreset(firstFood()), dramatic = withPreset(firstFood(), 'dramatic');
  assert.deepEqual(wiki.folk, withPreset(firstFood(), 'lean').folk);
  assert.ok(mean(dramatic, 'ambition') > mean(wiki, 'ambition') + 0.5 && mean(dramatic, 'loyalty') < mean(wiki, 'loyalty') - 0.5);
  assert.equal(finds(withPreset(firstFood(), 'old-magic')), 3 * finds(wiki));
  assert.ok(bad(PRESETS.lean.bad_harvests) > 2 * bad(1));
  // Ten years later, the people who are born in this time have the change too.
  const later = (food) => { const luck = chance(1); for (let i = 0; i < 20; i++) food = harvest(food, luck).food; return food; };
  const [usual, changed] = [later(wiki), later(dramatic)];
  assert.equal(changed.preset, PRESETS.dramatic);
  assert.ok(Object.values(changed.folk.all).every((one) => one.moved || one.ambition === undefined));
  assert.ok(mean(changed, 'courage') > mean(usual, 'courage') + 0.5);
});

test('century 10: a preset that does not exist is an error', () => assert.throws(() => withPreset(firstFood(), 'calm'), /No preset/));
