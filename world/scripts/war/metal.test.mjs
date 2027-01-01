// Who goes to war for metal.
// node --test world/scripts/war/metal.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { firstFood } from '../food/food.mjs';
import { forMetal } from './metal.mjs';
import { attracts, wantsMetal } from './target.mjs';

const food = firstFood(), named = (name) => food.lands.find((land) => land.name === name);
const mine = (carts) => ({ ...named('Calamut'), wares: { metal: { sells: carts } } });
const taker = (lack, ambition) => ({ ...named('Timpoz'), lack: { metal: lack }, ruler: { ...named('Timpoz').ruler, ambition } });

test('war 52: a ruler wants a town more when it sells more metal, and when the own town lacks it', () => {
  assert.equal(wantsMetal(mine(0), taker(1, 10)), 0);
  assert.ok(wantsMetal(mine(60), taker(0.5, 5)) > wantsMetal(mine(20), taker(0.5, 5)));
  assert.ok(wantsMetal(mine(20), taker(0.8, 5)) > wantsMetal(mine(20), taker(0, 5)));
  assert.ok(wantsMetal(mine(20), taker(0, 10)) > wantsMetal(mine(20), taker(0, 3)));
  assert.ok(attracts(mine(60), { ambition: 5 }, taker(0.5, 5)) > attracts(mine(60), { ambition: 5 }));
});

test('war 52: a ruler goes to war for metal, and not when nobody sells it', () => {
  const attacks = (carts) => {
    const now = firstFood(), who = now.lands.find(({ name }) => name === 'Timpoz');
    Object.assign(who, { lack: { metal: 1 }, ruler: { ...who.ruler, ambition: 10 } });
    now.lands.find(({ name }) => name === 'Calamut').wares = { metal: { sells: carts } };
    return Array.from({ length: 3000 }, (_, seed) => forMetal(now, now.lands, who, chance(seed))).filter(Boolean);
  };
  assert.equal(attacks(0).length, 0);
  assert.ok(attacks(1e6).some(({ land, metal }) => land === 'Calamut' && metal));
});
