// The price of bread in each town, and the carts that follow it.
// node --test world/scripts/food/price.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { way } from '../shared/roads.mjs';
import { firstFood, harvest } from './food.mjs';
import { carts, prices, waits } from './price.mjs';
import { EATS } from './village.mjs';

const eats = ({ people }) => people * EATS / 2;
const named = (lands, town) => lands.find(({ name }) => name === town);
// The price in one town when the lands change.
const costs = (town, change = {}) => prices(firstFood().lands.map((land) => ({ ...land, ...change[land.name] })), eats).get(town);
const usual = 1000;
// The carts of one half year. Benarve and Luscet have grain on the road, and some towns lack grain.
const sends = (lacking = {}, change = () => {}, about = {}) => {
  const { lands } = firstFood();
  change(lands);
  const lacks = new Map(lands.map((land) => [land, lacking[land.name] ?? 0])), has = (land) => (lacks.get(land) ? -lacks.get(land) : land.store);
  const from = ['Benarve', 'Luscet'].map((name) => named(lands, name)).filter(({ hungry }) => !hungry);
  const end = carts(lands, { sends: new Map(from.map((city) => [city, usual])), lacks, room: ({ full, store }) => full - store, eats, price: prices(lands, eats, has), ...about });
  const tons = (map) => (town) => map.get(named(lands, town)) ?? 0;
  return { now: tons(end.now), later: tons(end.later), loads: tons(end.loads), sold: tons(end.sold) };
};

test('food 27: bread is dear far from the cities that sell, without own fields, and with an empty store', () => {
  assert.equal(costs('Benarve'), 1);
  const [near, far] = ['Tondalo', 'Lumera'].map((town) => costs(town));
  assert.ok(near < 1.2 && far > 2 * near, `${near} and ${far}`);
  // Unbona and Lumera are both far away, but Unbona has fields.
  assert.ok(costs('Unbona') < 0.7 * far);
  const low = costs('Tondalo', { Tondalo: { store: 0 } });
  assert.ok(low > 2 * near && costs('Tondalo', { Tondalo: { fields: 0 } }) > near);
  // Each missing part makes it dearer, and there is no upper limit.
  const missing = [0.1, 0.3, 0.6].map((part) => { const { lands } = firstFood(); return prices(lands, eats, (land) => (land.name === 'Tondalo' ? -part * eats(land) : land.store)).get('Tondalo'); });
  assert.ok(missing[0] > low && missing[1] > 1.5 * missing[0] && missing[2] > 1.5 * missing[1], missing.join());
});

test('food 27: when a city closes its gate, its buyers pay for the way from the next one', () => {
  // Fienca is near Benarve. The strongholds stand far from each other, so only some of them pay more.
  assert.ok(costs('Fienca', { Benarve: { hungry: 3 } }) > 1.15 * costs('Fienca'));
  assert.ok(costs('the crevices', { Benarve: { hungry: 3 } }) > costs('the crevices'));
  assert.ok(costs('Lumera', { Benarve: { hungry: 3 } }) >= costs('Lumera'));
});

test('food 28: carts go to a hungry town that never buys, more to a near and dear one, and fewer to the usual buyers', () => {
  const none = sends(), one = sends({ Tondalo: 200, Unbona: 200 });
  assert.equal(none.now('Tondalo'), 0);
  assert.ok(one.now('Tondalo') > 0 && one.now('Tondalo') <= 200);
  assert.ok(sends({ Seccaca: 50 }).now('the crevices') < none.now('the crevices'));
  assert.ok(sends({ Seccaca: 200 }).now('Seccaca') > sends({ Seccaca: 50 }).now('Seccaca'));
});

test('food 28: when each town sells what is over, the usual buyers get on the first day what the lists say', () => {
  const { lands } = firstFood();
  const over = (land) => (land.fields + land.other) / 2 - eats(land);
  const { now } = carts(lands, { sends: new Map(lands.filter((land) => over(land) > 0).map((land) => [land, over(land)])), lacks: new Map(), eats, price: new Map(lands.map(({ name, usual }) => [name, usual])) });
  for (const land of lands.filter(({ buys }) => buys)) assert.ok(Math.abs(now.get(land) / (land.buys / 2) - 1) < 0.02, `${land.name}: ${now.get(land)} of ${land.buys / 2}`);
});

test('food 28: any town with a good store loads more carts, and a hungry one or one with a low store does not', () => {
  // Grafolt has no carts on the roads in a normal year. Fugle is a town near it.
  const near = named(firstFood().lands, 'Grafolt');
  assert.ok(near.city && !near.sells);
  const town = firstFood().lands.filter(({ city, buys }) => !city && !buys).toSorted((one, two) => (one.name === 'the crevices' ? Infinity : way('Grafolt', one.name).km) - way('Grafolt', two.name).km)[0].name;
  // All other towns are hungry, so only Grafolt can help.
  const loads = (change = {}) => sends({ [town]: 50 }, (lands) => { for (const land of lands) land.hungry = 3; Object.assign(named(lands, 'Grafolt'), { hungry: 0 }, change); }, { sends: new Map() }).loads('Grafolt');
  assert.ok(loads() > 0);
  assert.equal(loads({ hungry: 3 }), 0);
  assert.equal(loads({ store: near.full * 0.4 }), 0);
});

test('food 28: grain that nobody wants stays at home', () => {
  // The stores of the buyers are full, so each one takes only what it eats.
  const { lands } = firstFood(), benarve = named(lands, 'Benarve');
  const { loads, now } = carts(lands, { sends: new Map([[benarve, 50000]]), lacks: new Map(), room: () => 0, eats, price: prices(lands, eats) });
  assert.ok(loads.get(benarve) < 0 && lands.every((land) => (now.get(land) ?? 0) <= land.buys / 2 + 1e-6));
});

test('food 29: the news walks to the city and the carts walk back, so a far town gets them after the next harvest', () => {
  assert.ok(waits('Benarve', 'Tondalo') < waits('Benarve', 'Unbona'));
  assert.equal(waits('Benarve', 'Luscet'), way('Benarve', 'Luscet').km * (1 / 50 + 1 / 30));
  const { lands } = firstFood(), far = lands.find(({ name, city, buys }) => !city && !buys && name !== 'the crevices' && ['Benarve', 'Luscet'].every((city) => waits(city, name) > 200)).name;
  const only = (town) => sends({ [town]: 100 }, (all) => { for (const land of all) if (!['Benarve', 'Luscet'].includes(land.name)) land.hungry = 3; });
  assert.ok(only(far).later(far) > 0 && only(far).now(far) === 0);
  assert.ok(only('Seccaca').now('Seccaca') > 0 && only('Seccaca').later('Seccaca') === 0);
  // The carts of the harvest before are in the store at the next one.
  const store = (coming) => { const food = firstFood(); named(food.lands, 'Tondalo').store = 0; named(food.lands, 'Tondalo').coming = coming; return named(harvest(food, chance(1)).food.lands, 'Tondalo').store; };
  assert.ok(store(100) > store(0) + 50);
});

test('food 30: a city that sells at a high price buys more stones when there are too few, and the others get fewer', () => {
  const rest = (dear) => {
    const food = firstFood();
    food.mines.sorenai *= 0.5;
    food.mines.caught *= 0.5;
    named(food.lands, 'Benarve').dear = dear;
    const { lands } = harvest(food, chance(1)).food;
    return ['Benarve', 'Tondalo'].map((town) => named(lands, town).store);
  };
  const [[city, town], [richer, poorer]] = [rest(1), rest(6)];
  assert.ok(richer > city && poorer < town, `${city} to ${richer}, ${town} to ${poorer}`);
});
