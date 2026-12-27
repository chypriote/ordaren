// node --test world/scripts/orders/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { isAlive } from '../people/people.mjs';
import { follow } from '../people/seats.mjs';
import { chance } from '../shared/chance.mjs';
import { CITIES, firstDay } from '../shared/lists.mjs';
import { PLACE } from '../shared/roads.mjs';
import { league } from './league.mjs';
import { firstOrders } from './orders.mjs';
import { passes, realms } from './passes.mjs';
import { seconds } from './splits.mjs';
import { emptyPart, firstRoads, money, tolls, traffic } from './tolls.mjs';
import { centuries, day, many } from '../shared/runs.mjs';

test('in the first year, each order gets and pays what the list says', () => {
  const roads = firstRoads();
  const gives = tolls(roads);
  const { all } = firstOrders(roads);
  for (const row of firstDay('orders')) {
    const { income, cost } = money(all[row.order], roads, gives);
    assert.ok(Math.abs(income - row.income_in_a_year) < 1 && Math.abs(cost - row.cost_in_a_year) < 1, row.order);
  }
});

test('caravans leave a dear or a dangerous road, and take another one', () => {
  const carts = (change) => {
    const roads = firstRoads();
    const [one, other] = ['Secorshon', 'Nova Shon'].map((name) => roads.find(({ road }) => road === name));
    Object.assign(one, change);
    const all = traffic(roads);
    return [one, other].map((part) => all.get(part).grain);
  };
  const usual = carts({});
  for (const change of [{ toll: 2 }, { holds: {} }, { robbedUntil: 5 }, { brokenUntil: 5 }]) {
    const [less, more] = carts(change);
    assert.ok(less < usual[0] * 0.8 && more > usual[1], JSON.stringify(change));
  }
});

test('for a hundred years, no toll is taken two times, and each order has a leader and living swords', () => {
  for (const { states } of centuries()) for (const { roads, orders, folk, magic } of states) {
    const names = Object.keys(orders.all);
    for (const { holds } of roads) assert.ok(Object.keys(holds).every((name) => names.includes(name)) && Object.values(holds).reduce((sum, share) => sum + share, 0) < 1.001);
    assert.ok(roads.every((part) => emptyPart(part) <= 1));
    const bearers = Object.values(folk.all).filter((one) => one.sword);
    assert.ok(bearers.length <= 122 + magic.made && bearers.every(({ order }) => names.includes(order)));
    for (const [name, { knights, coins }] of Object.entries(orders.all)) {
      assert.equal(folk.seats.filter(({ title }) => title === `Leader of ${name}`).length, 1);
      assert.ok(knights > 0 && coins >= 0);
    }
  }
});

test('the first years are calm: no order breaks, and no two orders fight in the open', () => {
  for (const { events } of centuries()) {
    assert.ok(!events.some(({ what, year }) => (what === 'an order breaks' && year < 8) || (what === 'two orders fight' && year <= 12)));
  }
});

test('two orders can stand on one road, and only soldiers can take a farm city', () => {
  assert.ok(centuries().some(({ states }) => states.some(({ roads }) => roads.some(({ holds }) => Object.keys(holds).length > 1))));
  const farmCities = Object.values(CITIES).flat();
  for (const { events, states } of centuries()) for (const { year, land, other, city } of events.filter(({ what }) => what === 'an order takes a town')) {
    assert.equal(farmCities.includes(other), city);
    if (city) assert.ok(states[year - 2].orders.all[land].foot >= 200);
  }
});

test('orders open ways of their own, and break roads that others guard', () => {
  const all = centuries().flatMap(({ events }) => events);
  const ways = all.filter(({ what, fails }) => what === 'a new way' && !fails);
  assert.ok(new Set(ways.map(({ land }) => land)).size > 2);
  for (const { land, other } of all.filter(({ what }) => what === 'an order breaks a road')) assert.ok(other && other !== land);
});

test('each second stronghold can break away, but no outpost', () => {
  const places = seconds(firstFood()).map(({ place }) => place).sort();
  assert.deepEqual(places, ['Catrovie', 'Colsass', 'Lacaten', 'Mondorm', 'Nocant', 'Picendre', 'Salpian']);
});

test('brigands live only where no order stands, and Valmor suffers most', () => {
  for (const { states } of centuries()) for (const { orders } of states) {
    const held = Object.values(orders.all).flatMap(({ posts }) => posts);
    for (const { place, many } of orders.nests) assert.ok(!held.includes(place) && many >= 30 && many <= 1200, place);
  }
  const robbed = centuries().flatMap(({ events }) => events).filter(({ what }) => what === 'brigands rob villages');
  assert.ok(robbed.filter(({ land }) => land === 'Valmor').length > robbed.length / 2);
});

test('a league makes bread dear, and ends with the lords, a quarrel, a promise or a realm of the knights', () => {
  const ways = new Set(), names = new Set();
  for (const seed of many.slice(0, 200)) {
    const food = { ...structuredClone(day), year: 20, passes: 1 }, events = [], luck = chance(seed);
    const members = ['Severast', 'Tessalorn', 'Ambrast'];
    food.orders.league = { name: 'the league of the orders', members, since: 18, first: 'Severast', who: food.folk.seats.find(({ title }) => title === 'Leader of Severast').holder, against: 'Ferrun', wars: 0, towns: [], realm: null };
    league(food, luck, (event) => events.push(event));
    assert.ok(food.passes < 1);
    for (const { what, how, realm } of events) {
      ways.add(how ?? what);
      if (what !== 'the knights found a realm') continue;
      assert.ok(!PLACE[realm]);
      names.add(realm);
    }
  }
  for (const way of ['beaten', 'a quarrel', 'a promise', 'the knights found a realm', 'the lords unite']) assert.ok(ways.has(way), way);
  assert.ok(names.size > 5);
});

test('a ruler with two towns can drive the knights out of a pass, and then no order gets its toll', () => {
  const taken = many.slice(0, 400).map((seed) => {
    const food = { ...structuredClone(day), year: 20 }, luck = chance(seed);
    for (const land of food.lands) if (land.ruler) land.ruler = Object.values(food.folk.all).find(({ id }) => id === food.folk.seats.find((seat) => seat.land === land.name && (seat.rules || seat.office))?.holder) ?? land.ruler;
    assert.equal(realms(food.lands).length, 0);
    food.lands.find(({ name }) => name === 'Luscet').holder = 'Benarve';
    Object.assign(food.lands.find(({ name }) => name === 'Benarve').ruler, { ambition: 10, courage: 10 });
    passes(food, luck, () => {});
    return food;
  }).filter(({ roads }) => roads.some(({ king }) => king));
  assert.ok(taken.length > 5);
  for (const { roads } of taken) for (const part of roads) if (part.king) assert.ok(Object.keys(part.holds).length === 0 && emptyPart(part) === 0);
});

test('most orders live longer than a century', () => {
  for (const { states } of centuries()) assert.ok(Object.keys(states.at(-1).orders.all).length >= 6);
});

test('an order whose last bearer dies still gets a leader', () => {
  const folk = structuredClone(day.folk);
  for (const seat of folk.seats.filter(({ title }) => /^Leader of/.test(title))) {
    for (const one of Object.values(folk.all)) if (one.sword && one.order === seat.land) one.dead = 1;
    follow(folk, seat, chance(1), () => {});
    assert.ok(isAlive(folk.all[seat.holder]), seat.title);
  }
});
