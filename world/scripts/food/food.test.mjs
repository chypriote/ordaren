// Grain, stones, trade with grain and hunger.
// node --test world/scripts/food/food.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { firstDay } from '../shared/lists.mjs';
import { way } from '../shared/roads.mjs';
import { firstFood, harvest } from './food.mjs';
import { dig, firstMines, need, stones } from './mines.mjs';
import { grain, soil } from './harvest.mjs';
import { attacked, help, raid, rises } from './hunger.mjs';
import { SLOW, centuries, many, once } from '../shared/runs.mjs';

// A hungry town, and one change in it or in the others.
const hungry = (name, change = {}, others = {}) => {
  const food = firstFood();
  const lands = food.lands.map((land) => (land.name === name ? { ...land, store: 0, hungry: 3, ...change } : land.ruler ? { ...land, ...others, ruler: { ...land.ruler, ...others.ruler } } : land));
  return { food, lands, land: lands.find((land) => land.name === name) };
};

test('food 1: on the first day, each land has enough food for a normal year', () => {
  for (const { name, people, fields, other, buys, sells } of firstFood().lands) {
    const [has, eats] = [fields + other + buys - sells, people * 0.28];
    assert.ok(has >= eats * 0.99, `${name}: ${has} of ${eats}`);
  }
});

test('food 2: soil without stones, bad weather and war take a part of the harvest', () => {
  assert.equal(soil(1), 1);
  assert.ok(Math.abs(soil(0) - 400 / 750) < 1e-9);
  assert.ok(grain({ fields: 100, war: true }, 1) < 100 && grain({ fields: 100 }, 0.7) < 100);
});

test('food 14: nobody appears or disappears without a cause in a hunger', SLOW, () => {
  const luck = chance(3);
  let food = firstFood();
  for (let i = 0; i < 200; i++) {
    // People also move between the towns, the free villages and the groves.
    const all = ({ lands, free, forest, places }) => [...lands, ...free, ...forest.groves, ...places.towns].reduce((sum, { people }) => sum + people, 0);
    const before = all(food);
    const end = harvest(food, luck);
    const dies = { hunger: ({ dead, bandits }) => dead + bandits, 'hunger in the free villages': ({ dead, bandits }) => dead + bandits, 'free villages fight a lord': ({ dead }) => dead, 'hunger in a new town': ({ dead, bandits }) => dead + bandits, 'people destroy their own town': ({ dead }) => dead, 'a grove fights the cutters': ({ dead }) => dead, 'a war at the edge of the forest': ({ dead }) => dead, rising: ({ dead }) => dead, attack: ({ dead }) => Object.values(dead).reduce((sum, n) => sum + n, 0), 'the Tremor walks': ({ dead }) => dead, 'people fight a beast': ({ dead }) => dead, 'an accident of a student': ({ dead }) => dead, 'the lords unite': ({ dead }) => dead, 'a realm grows': ({ dead, uncounted }) => dead - uncounted, 'a town takes the mine': ({ dead }) => dead, 'the realm of the knights attacks': ({ dead }) => dead, 'the others unite': ({ dead }) => dead, 'an order bends the knee': ({ dead }) => dead, 'a great sickness': ({ dead }) => dead, 'a sickness in a town': ({ dead }) => dead, 'the walk to the giant': ({ dead }) => dead, 'prisoners go to the mines': ({ sold }) => sold, 'brigands attack a town': ({ joins = 0 }) => -joins, 'a company leaves': ({ many, dead }) => many + 2 * dead, 'a held town rises': ({ dead }) => dead, 'a small quarrel': ({ dead }) => dead, 'a crowd without weapons': ({ dead }) => dead, 'somebody is blamed': ({ many, leave }) => (leave ? 0 : many), 'a town walks away': ({ dead }) => dead, 'a great building falls': ({ dead }) => dead, 'a village under lava': ({ dead }) => dead, 'a village stops work': ({ dead }) => dead };
    const gone = end.events.reduce((sum, event) => sum + (dies[event.what]?.(event) ?? 0), 0);
    const born = all(end.food) - before + gone;
    assert.ok(born >= 0 && born < before * 0.001, `${born}`);
    assert.ok(end.food.lands.every(({ people, store }) => people > 0 && store >= 0));
    food = end.food;
  }
});

test('food 8: a loyal neighbor sends grain, an ambitious one keeps it, and an enemy or a far town is seldom asked', () => {
  const comes = (ruler) => many.slice(0, 200).reduce((sum, seed) => { const { food, land, lands } = hungry('Valmor', {}, { ruler }); return sum + help(food, land, lands, 300, chance(seed)).arrives; }, 0);
  assert.ok(comes({ loyalty: 9, ambition: 3 }) > 2 * comes({ loyalty: 2, ambition: 9 }));
  const { food, land, lands } = hungry('Graddon');
  // Each world answers for all towns at once.
  const answers = many.slice(0, 200).map((seed) => new Set(help(structuredClone(food), structuredClone(land), structuredClone(lands), 1e6, chance(seed)).events.map((one) => one.land)));
  const asked = (name) => answers.filter((towns) => towns.has(name)).length;
  assert.ok(asked('Lirost') < 20, `${asked('Lirost')}`);
  const times = lands.filter(({ name, ruler }) => ruler && !['Graddon', 'Lirost'].includes(name)).map(({ name }) => ({ km: way(name, 'Graddon').km, times: asked(name) })).sort((one, two) => one.km - two.km);
  assert.ok(times[0].times > 5 * times.at(-1).times, JSON.stringify(times));
});

test('food 10: people rise more often when they do not love their ruler', () => {
  const times = once((obeys) => { const { land } = hungry('Durrive', { obeys }); return many.filter((seed) => rises(land, 0.3, chance(seed))).length; });
  assert.ok(times(2) > 2 * times(4.5));
  assert.ok(times(4.5) > 4 * times(7), `${times(4.5)} and ${times(7)}`);
});

test('food 9: only an enemy attacks a hungry town', () => {
  const who = (name) => new Set(many.slice(0, 150).map((seed) => { const { food, land, lands } = hungry(name); return attacked(food, land, lands, chance(seed))?.who; }).filter(Boolean));
  assert.deepEqual([...who('Graddon')], ['Lirost']);
  assert.deepEqual([...who('Vetroner')], []);
});

test('food 7: a clever ruler has more grain in the store', () => {
  const store = (cleverness) => {
    const luck = chance(5);
    let food = firstFood();
    for (const one of Object.values(food.folk.all)) one.cleverness = cleverness;
    for (let i = 0; i < 6; i++) food = harvest(food, luck).food;
    return food.lands.reduce((sum, land) => sum + land.store, 0);
  };
  assert.ok(store(9) > store(4) * 1.1);
});

test('food 7: a town with a normal ruler also grows a reserve, and a smaller one with fewer hands', () => {
  // After three years, before the stores are full. One start alone says little, because one good harvest fills a store too.
  const store = (change) => many.slice(0, 8).reduce((all, seed) => {
    const luck = chance(seed);
    let food = firstFood();
    for (const one of Object.values(food.folk.all)) one.cleverness = 5;
    for (const land of food.lands) { land.store *= 0.5; change(land); }
    for (let i = 0; i < 6; i++) food = harvest(food, luck).food;
    return all + food.lands.filter(({ region }) => region === 'Neresol').reduce((sum, land) => sum + land.store / land.full, 0);
  }, 0);
  // With half as many more people on the first day, the same fields have far too few hands.
  assert.ok(store(() => {}) > 1.1 * store((land) => { land.atFirst *= 1.5; land.fields *= 1.5; }));
});

test('food 15: who can sell grows more grain when bread is dear for the own buyers, slowly, and Neresol waits for a higher price', () => {
  const after = (dear, change = () => {}, count = 6, counts = () => true) => {
    const luck = chance(2);
    let food = firstFood();
    food.lands.forEach(change);
    for (let i = 0; i < count; i++) food = harvest({ ...food, lands: food.lands.map((land) => ({ ...land, dear, store: land.full / 5 })) }, luck).food; // The stores have room, so no grain is left over.
    const most = (region) => Math.max(...food.lands.filter((land) => land.region === region && counts(land)).map(({ forSale }) => forSale));
    return [most('Varagne'), most('Neresol')];
  };
  assert.ok(after(1).every((part) => part < 0.01));
  const [varagne, neresol] = after(1.15);
  assert.ok(varagne > 0 && neresol === 0);
  assert.ok(after(2).every((part) => part > 0.02 && part < 0.031));
  // Later, hungry strangers fill a small town, and it has enough hands again.
  assert.ok(after(2, () => {}, 4)[0] > 0);
  // Only towns with few hands count, because the hungry of many towns can fill one town.
  assert.ok(after(2, (land) => { land.atFirst *= 2; }, 4, ({ people, atFirst }) => people < atFirst).every((part) => part < 0.001));
});

// What the towns of Varagne, or one of them, sell after the first harvest, when these towns change.
const sold = (change, town) => harvest({ ...firstFood(), lands: firstFood().lands.map((land) => (land.region === 'Varagne' ? { ...land, ...change(land) } : land)) }, chance(1)).food.lands
  .filter(({ name, region }) => (town ? name === town : region === 'Varagne')).reduce((sum, { sells }) => sum + sells, 0);

test('food 15: the grain of the new fields goes to those who need it', () => {
  // The other towns of Varagne have empty stores, so they buy.
  const cities = (forSale) => sold((land) => (land.sells ? { forSale } : { store: 0, hungry: 3 }));
  assert.ok(cities(0.1) > 1.05 * cities(0), `${cities(0.1)} and ${cities(0)}`);
});

test('food 3: with fewer Sorenai, the crevices give fewer stones, and a field needs more of them', () => {
  let mines = firstMines();
  const before = [stones(mines), need(mines), mines.caught];
  for (let year = 0; year < 50; year++) mines = dig(mines);
  assert.ok(stones(mines) < before[0] && need(mines) > before[1] && mines.caught < before[2] / 2);
});

test('food 4: a rich city of Varagne buys more stones', () => {
  const coins = Object.fromEntries(firstDay('places').map((row) => [row.place, row.coins_in_grams_of_astrel / row.people]));
  const west = firstFood().lands.filter(({ pays }) => pays).sort((one, two) => coins[one.name] - coins[two.name]);
  assert.ok(west.length > 200, `${west.length}`);
  assert.ok(west.every(({ pays }, i) => !i || pays >= west[i - 1].pays) && west.at(-1).pays > west[0].pays);
});

// The carts that arrive after the first harvest, as a part of the usual ones.
const carts = (region, change, more = {}) => {
  const food = firstFood();
  return harvest({ ...food, ...more, lands: food.lands.map((land) => (land.region === region ? { ...land, ...change(land) } : land)) }, chance(1)).arrives;
};
test('food 5: a town with a low store sells less grain, and a hungry one sells nothing', () => {
  // Only Benarve changes. The other towns of Varagne have empty stores, so they buy.
  const benarve = (change) => sold((land) => (land.name === 'Benarve' ? change : { store: 0 }), 'Benarve');
  const usual = benarve({}), low = benarve({ store: 0 }), closed = benarve({ hungry: 3 });
  assert.ok(low < usual && closed < low, `${usual}, ${low}, ${closed}`);
});

test('food 6: more carts come from Neresol when bread is expensive for its buyers', () => {
  assert.ok(carts('Neresol', () => ({ dear: 2 })) > carts('Neresol', () => ({})));
});

test('food 11: bandits rob a hungry town more often', () => {
  const { food, land } = hungry('Valmor');
  const times = (one) => many.filter((seed) => raid(food, one, chance(seed))).length;
  assert.ok(times(land) > 2 * times({ ...land, hungry: 0 }));
});

test('food 12, food 13: hungry people go to a land that is near, or stay and die, and they work more land', () => {
  const hunger = centuries().flatMap(({ events }) => events).filter(({ what }) => what === 'hunger');
  assert.ok(hunger.some(({ to }) => to === 'Nocant') && hunger.some(({ to }) => !to));
  for (const { to, leave, bandits } of hunger) {
    if (!to) assert.equal(leave + bandits, 0);
  }
  // The farther the way, the fewer people go.
  const ways = hunger.filter(({ land, to }) => to && land !== 'the crevices').map(({ land, to }) => way(land, to).km);
  assert.ok(ways.filter((km) => km > 2500).length < ways.length / 10, `${ways.filter((km) => km > 2500).length} of ${ways.length}`);
  for (const { events, states } of centuries()) for (const { name, work } of states.at(-1).lands) assert.ok(work === 1 ? true : work <= 1.27 && events.some(({ what, land }) => what === 'hunger' && land === name), name);
});
