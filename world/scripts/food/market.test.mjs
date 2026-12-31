// What each town sells, stores and buys of its own will.
// node --test world/scripts/food/market.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { buysAhead, firstFood, harvest, stale } from './food.mjs';
import { carts, prices } from './price.mjs';
import { EATS } from './village.mjs';
import { seatOfTown } from '../people/seats.mjs';

const eats = ({ people }) => people * EATS / 2;
const named = (lands, town) => lands.find(({ name }) => name === town);
const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);

test('food 31: too much grain makes bread cheap, down to half, also for the towns that buy there', () => {
  const costs = (town, part = 0) => prices(firstFood().lands.map((land) => (land.name === 'Benarve' ? { ...land, unsold: part * eats(land) } : land)), eats).get(town);
  assert.ok(costs('Benarve', 0.05) < 0.8 && costs('Benarve', 1) < costs('Benarve', 0.05) && costs('Benarve', 1) >= 0.5);
  // Fienca is near Benarve.
  assert.ok(costs('Fienca', 1) < costs('Fienca'));
});

test('food 32: the larger a store is for its people, the more of it rots', () => {
  const [small, normal, two] = [100, 340, 800].map((days) => stale({ store: days * 0.7, people: 1000 }));
  assert.ok(small < 0.011 && normal < 0.02 && two > 0.09 && two < 0.11, `${small}, ${normal}, ${two}`);
});

test('food 33: a clever ruler fills the store before the hunger, and the others only after it', () => {
  const part = (cleverness, change = {}) => buysAhead({ hungry: 0, ruler: { cleverness }, price: 1, usual: 1, buys: 0, people: 100, ...change });
  assert.ok(part(3) < 0.1 && part(3) < part(5) && part(5) < part(8) && part(8) > 0.5);
  assert.equal(part(3, { hungry: 3 }), 1);
  // Cheap bread helps. Who lives from carts buys in any case.
  assert.ok(part(5, { price: 0.5 }) > part(5) && part(3, { buys: 14 }) > 3 * part(3));
});

test('food 34: an ambitious ruler sells more, and has less in the store', () => {
  // Only the ruler of Benarve changes, and the stores of the others are empty, so they buy.
  const after = (ambition) => {
    const food = firstFood(), benarve = named(food.lands, 'Benarve');
    food.folk.all[seatOfTown(food.folk, 'Benarve').holder].ambition = ambition;
    for (const land of food.lands) if (land !== benarve) land.store = 0;
    const { sells, store } = named(harvest(food, chance(2)).food.lands, 'Benarve');
    return [sells, store];
  };
  const [[sells, store], [more, less]] = [after(2), after(9)];
  assert.ok(more > sells && less < store, `${sells} to ${more}, ${store} to ${less}`);
});

test('food 35: a town leaves the fields whose grain found no place, and comes back to them when the store is low', () => {
  const fields = (change) => { const food = firstFood(); for (const land of food.lands) change(land); return named(harvest(food, chance(1)).food.lands, 'Benarve').forSale; };
  const [some, much] = [0.05, 0.2].map((part) => fields((land) => { land.wasted = part * land.fields; }));
  // One good year is only luck, so nobody leaves all of these fields at once.
  assert.ok(some < 0 && much < some && much > -0.2, `${some} and ${much}`);
  assert.equal(fields((land) => { land.forSale = -0.2; land.store = 3 * land.full; }), -0.2);
  assert.ok(Math.abs(fields((land) => { land.forSale = -0.2; land.store = 0; }) + 0.15) < 1e-9);
});

test('food 36: the strongholds buy where they stand, so Neresol feeds some of them', () => {
  const { lands } = firstFood(), over = (land) => (land.fields + land.other) / 2 - eats(land);
  const { sells, now } = carts(lands, { sends: new Map(lands.filter((land) => over(land) > 0).map((land) => [land, over(land)])), lacks: new Map(), eats, price: prices(lands, eats) });
  const part = sum(lands.filter(({ region }) => region === 'Neresol'), (land) => sells.get(land) ?? 0);
  assert.ok(part > 0.1 * now.get(named(lands, 'the crevices')), `${part}`);
});
