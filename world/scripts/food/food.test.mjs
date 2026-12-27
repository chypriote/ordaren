// node --test world/scripts/food/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { firstFood, harvest } from './food.mjs';
import { grain, soil } from './harvest.mjs';
import { attacked, help, rises } from './hunger.mjs';
import { many, years } from '../shared/runs.mjs';

// A hungry town, and one change in it or in the others.
const hungry = (name, change = {}, others = {}) => {
  const food = firstFood();
  const lands = food.lands.map((land) => (land.name === name ? { ...land, store: 0, hungry: 3, ...change } : land.ruler ? { ...land, ...others, ruler: { ...land.ruler, ...others.ruler } } : land));
  return { food, lands, land: lands.find((land) => land.name === name) };
};

test('on the first day, each land has enough food for a normal year', () => {
  for (const { name, people, fields, other, buys, sells } of firstFood().lands) {
    const [has, eats] = [fields + other + buys - sells, people * 0.28];
    assert.ok(has >= eats * 0.99, `${name}: ${has} of ${eats}`);
  }
});

test('soil without stones, bad weather and war take a part of the harvest', () => {
  assert.equal(soil(1), 1);
  assert.ok(Math.abs(soil(0) - 400 / 750) < 1e-9);
  assert.ok(grain({ fields: 100, war: true }, 1) < 100 && grain({ fields: 100 }, 0.7) < 100);
});

test('ten calm years, the stores of Varagne open after about ten years, and hunger comes to the Mere after about twenty', () => {
  const seeds = many.slice(0, 40);
  const hard = (events) => events.filter(({ what, region, miss }) => what === 'hunger' && region === 'Tranelle' && miss > 0.05).length;
  assert.ok(seeds.filter((seed) => hard(years(seed, 8).events)).length < 8);
  assert.ok(seeds.filter((seed) => hard(years(seed, 25).events)).length > 28);
  const low = seeds.filter((seed) => years(seed, 12).food.lands.filter(({ pays, store, full }) => pays && store < 0.6 * full).length >= 3);
  assert.ok(low.length > 20, `${low.length}`);
});

test('nobody appears or disappears without a cause in a hunger', () => {
  const luck = chance(3);
  let food = firstFood();
  for (let i = 0; i < 200; i++) {
    const all = (lands) => lands.reduce((sum, { people }) => sum + people, 0);
    const before = all(food.lands);
    const end = harvest(food, luck);
    const dies = { hunger: ({ dead, bandits }) => dead + bandits, rising: ({ dead }) => dead, attack: ({ dead }) => Object.values(dead).reduce((sum, n) => sum + n, 0), 'the Tremor walks': ({ dead }) => dead, 'people fight a beast': ({ dead }) => dead, 'an accident of a student': ({ dead }) => dead, 'the lords unite': ({ dead }) => dead, 'a realm grows': ({ dead }) => dead, 'the others unite': ({ dead }) => dead, 'an order bends the knee': ({ dead }) => dead, 'a great sickness': ({ dead }) => dead, 'a sickness in a town': ({ dead }) => dead, 'the walk to the giant': ({ dead }) => dead };
    const gone = end.events.reduce((sum, event) => sum + (dies[event.what]?.(event) ?? 0), 0);
    const born = all(end.food.lands) - before + gone;
    assert.ok(born >= 0 && born < before * 0.001, `${born}`);
    assert.ok(end.food.lands.every(({ people, store }) => people > 0 && store >= 0));
    food = end.food;
  }
});

test('a loyal neighbor sends grain, an ambitious one keeps it, and nobody asks an enemy', () => {
  const comes = (ruler) => many.slice(0, 200).reduce((sum, seed) => { const { food, land, lands } = hungry('Valmor', {}, { ruler }); return sum + help(food, land, lands, 300, chance(seed)).arrives; }, 0);
  assert.ok(comes({ loyalty: 9, ambition: 3 }) > 2 * comes({ loyalty: 2, ambition: 9 }));
  const { food, land, lands } = hungry('Graddon');
  assert.ok(many.slice(0, 200).every((seed) => help(food, land, lands, 10, chance(seed)).events.every((one) => one.land !== 'Lirost')));
});

test('people rise more often when they do not love their ruler', () => {
  const times = (obeys) => { const { land } = hungry('Durrive', { obeys }); return many.filter((seed) => rises(land, 0.3, chance(seed))).length; };
  assert.ok(times(2) > 2 * times(4.5));
  assert.equal(times(7), 0);
});

test('only an enemy attacks a hungry town', () => {
  const who = (name) => new Set(many.slice(0, 150).map((seed) => { const { food, land, lands } = hungry(name); return attacked(food, land, lands, chance(seed))?.who; }).filter(Boolean));
  assert.deepEqual([...who('Graddon')], ['Lirost']);
  assert.deepEqual([...who('Vetroner')], []);
});

test('a clever ruler has more grain in the store', () => {
  const store = (cleverness) => {
    const luck = chance(5);
    let food = firstFood();
    for (const one of Object.values(food.folk.all)) one.cleverness = cleverness;
    for (let i = 0; i < 6; i++) food = harvest(food, luck).food;
    return food.lands.reduce((sum, land) => sum + land.store, 0);
  };
  assert.ok(store(9) > store(4) * 1.1);
});
