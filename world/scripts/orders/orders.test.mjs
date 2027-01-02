// The knight orders: their money, roads, wars, splits and stats.
// node --test world/scripts/orders/orders.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { isAlive } from '../people/people.mjs';
import { follow } from '../people/seats.mjs';
import { chance } from '../shared/chance.mjs';
import { CITIES, firstDay } from '../shared/lists.mjs';
import { PLACE } from '../shared/roads.mjs';
import { brigands } from './brigands.mjs';
import { league } from './league.mjs';
import { firstOrders, open, ordersYear } from './orders.mjs';
import { passes, realms } from './passes.mjs';
import { side } from './knights.mjs';
import { end, endings, plots, seconds } from './splits.mjs';
import { famous, orderStates } from './state.mjs';
import { secretsYear } from './secrets.mjs';
import { asks, betterToll, byLength, danger, emptyPart, firstRoads, money, tolls, tollsOf, traffic } from './tolls.mjs';
import { firstState, today } from '../towns/state.mjs';
import { army } from '../war/army.mjs';
import { alone, centuries, day, many, once, rulers, yearWith } from '../shared/runs.mjs';

test('orders 1: in the first year, each order gets and pays what the list says', () => {
  const roads = firstRoads();
  const gives = tolls(roads);
  const { all } = firstOrders(roads);
  for (const row of firstDay('orders')) {
    const { income, cost } = money(all[row.order], roads, gives);
    assert.ok(Math.abs(income - row.income_in_a_year) < 1 && Math.abs(cost - row.cost_in_a_year) < 1, row.order);
  }
});

test('orders 1: caravans leave a dear or a dangerous road, and take another one', () => {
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

// Each order looks for its best toll for 40 years, and nothing else happens.
const settled = once((who) => {
  const roads = firstRoads();
  for (const part of roads) if (part.road === 'Ducashon' || who.all && !part.house && part.group === 'crevices') part.holds = { ...who.holds };
  for (let year = 0; year < 40; year++) for (const part of roads) if (!part.house) for (const name of Object.keys(part.holds)) part.tolls[name] = (part.tolls[name] ?? 1) * Math.exp(0.15 * betterToll(roads, part, name));
  return { roads, ducashon: roads.find(({ road }) => road === 'Ducashon') };
});

test('orders 1: a caravan pays only the order that it hired, and more caravans hire the cheaper one', () => {
  const roads = firstRoads(), part = roads.find(({ road }) => road === 'Ducashon');
  Object.assign(part, { holds: { Severast: 0.5, Belisond: 0.5 }, tolls: { Belisond: 0.7 } });
  const { by } = traffic(roads).get(part), gives = tolls(roads);
  assert.ok(by.Belisond > 1.5 * by.Severast);
  const paid = ['Severast', 'Belisond'].map((name) => gives.get(`${part.id}, ${name}`));
  assert.ok(Math.abs(paid[0] + paid[1] - gives.get(part.id)) < 1 && paid.every((coins) => coins > 0));
  assert.ok(tollsOf(roads, gives, 'Belisond') > paid[1]);
});

test('orders 28: two orders on one road ask less than one, and an order with all the crevices asks the most', () => {
  const [two, one, all] = [{ holds: { Severast: 0.6, Luctarond: 0.4 } }, { holds: { Severast: 1 } }, { holds: { Severast: 1 }, all: true }].map((who) => asks(settled(who).ducashon, 'Severast'));
  assert.ok(two < 0.9 * one && one < 0.7 * all, [two, one, all].join(' '));
});

test('orders 28: over a hundred years, the tolls move, but no order works for nothing', () => {
  const every = centuries().flatMap(({ states }) => states.flatMap(({ roads }) => roads.filter(({ house }) => !house).flatMap(({ tolls: ask }) => Object.values(ask))));
  assert.ok(every.some((toll) => toll > 1.1) && every.some((toll) => toll < 0.9));
  assert.ok(every.every((toll) => toll > 0.2 && toll < 30), `${Math.min(...every)} ${Math.max(...every)}`);
});

test('orders 3: for a hundred years, no toll is taken two times, and each order has a leader and living swords', () => {
  for (const { states } of centuries()) for (const { roads, orders, folk, magic } of states) {
    const names = Object.keys(orders.all);
    for (const { holds } of roads) assert.ok(Object.keys(holds).every((name) => names.includes(name)) && Object.values(holds).reduce((sum, share) => sum + share, 0) < 1.001);
    assert.ok(roads.every((part) => emptyPart(part) <= 1));
    const bearers = Object.values(folk.all).filter((one) => one.sword);
    // Who leaves an order takes the sword along, so it can be outside all orders.
    assert.ok(bearers.length <= 150 + magic.made && bearers.every(({ order }) => !order || names.includes(order)));
    for (const [name, { knights, coins }] of Object.entries(orders.all)) {
      assert.equal(folk.seats.filter(({ title }) => title === `Leader of ${name}`).length, 1);
      assert.ok(knights > 0 && coins >= 0);
    }
  }
});

test('orders 7: the first years are calm: no order breaks, and no two orders fight in the open', () => {
  for (const { events } of centuries()) {
    assert.ok(!events.some(({ what, year }) => (what === 'an order breaks' && year < 8) || (what === 'two orders fight' && year <= 12)));
  }
});

test('orders 3, orders 10: two orders can stand on one road, and only soldiers can take a farm city', () => {
  assert.ok(centuries().some(({ states }) => states.some(({ roads }) => roads.some(({ holds }) => Object.keys(holds).length > 1))));
  const farmCities = Object.values(CITIES).flat();
  for (const { events, states } of centuries()) for (const { year, land, other, city } of events.filter(({ what }) => what === 'an order takes a town')) {
    assert.equal(farmCities.includes(other), city);
    if (city) assert.ok(states[year - 2].orders.all[land].foot >= 150);
  }
});

test('orders 5, orders 6: orders open ways of their own, and break roads that others guard', () => {
  const all = centuries().flatMap(({ events }) => events);
  const ways = all.filter(({ what, fails }) => what === 'a new way' && !fails);
  assert.ok(new Set(ways.map(({ land }) => land)).size > 2);
  for (const { land, other } of all.filter(({ what }) => what === 'an order breaks a road')) assert.ok(other && other !== land);
});

test('orders 15: each second stronghold can break away, but no outpost', () => {
  const places = seconds(firstFood()).map(({ place }) => place).sort();
  assert.deepEqual(places, ['Catrovie', 'Lacaten', 'Mondorm', 'Nocant', 'Passavent', 'Picendre', 'Salpian']);
});

test('orders 12: brigands live only where no order stands, and the ones in Soffisal rob Valmor most often', () => {
  const sizes = [];
  const look = ({ orders }) => {
    const held = Object.values(orders.all).flatMap(({ posts }) => posts);
    for (const { place, many } of orders.nests) { assert.ok(!held.includes(place) && many <= 1200, place); sizes.push(many); }
  };
  // Nagarast seldom ends by itself, so the test takes it away.
  const robbed = many.slice(0, 60).flatMap((seed) => alone(seed, 20, ({ orders }) => {
    orders.all.Nagarast.posts = [];
    orders.dead.push({ place: 'Soffisal' });
  }, [rulers, brigands, look]).events).filter(({ what, place }) => what === 'brigands rob villages' && place === 'Soffisal');
  // A small group soon goes away.
  assert.ok(sizes.filter((many) => many < 30).length < sizes.length / 10, `${sizes.filter((many) => many < 30).length} of ${sizes.length}`);
  const often = Object.entries(Object.groupBy(robbed, ({ land }) => land)).map(([land, { length }]) => [land, length]).sort(([, one], [, two]) => two - one);
  assert.ok(often[0][0] === 'Valmor' && often[0][1] > 2 * often[1][1], `${often.slice(0, 3)}`);
});

test('orders 20, orders 21: a league makes bread dear, and ends with the lords, a quarrel, a promise or a realm of the knights', () => {
  const ways = new Set(), names = new Set();
  for (const seed of many.slice(0, 200)) {
    const food = { ...structuredClone(day), year: 20, passes: 1 }, events = [], luck = chance(seed);
    const members = ['Severast', 'Tessalorn', 'Quintavorn'];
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

test('orders 22: a ruler with two towns can drive the knights out of a pass, and then no order gets its toll', () => {
  // The ruler of each land is the same in each world, so the seats are searched one time only.
  const holders = day.lands.map(({ name }) => day.folk.seats.find((seat) => seat.land === name && (seat.rules || seat.office))?.holder);
  const taken = many.slice(0, 400).map((seed) => {
    const food = { ...structuredClone(day), year: 20 }, luck = chance(seed);
    food.lands.forEach((land, i) => { if (land.ruler) land.ruler = food.folk.all[holders[i]] ?? land.ruler; });
    assert.equal(realms(food.lands).length, 0);
    food.lands.find(({ name }) => name === 'Luscet').holder = 'Benarve';
    Object.assign(food.lands.find(({ name }) => name === 'Benarve').ruler, { ambition: 10, courage: 10 });
    passes(food, luck, () => {});
    return food;
  }).filter(({ roads }) => roads.some(({ king }) => king));
  assert.ok(taken.length > 5);
  for (const { roads } of taken) for (const part of roads) if (part.king) assert.ok(Object.keys(part.holds).length === 0 && emptyPart(part) === 0);
});

test('orders 11: most orders live longer than a century', () => {
  for (const { states } of centuries()) assert.ok(Object.keys(states.at(-1).orders.all).length >= 6);
});

test('people 10: an order whose last bearer dies still gets a leader', () => {
  const folk = structuredClone(day.folk);
  for (const seat of folk.seats.filter(({ title }) => /^Leader of/.test(title))) {
    for (const one of Object.values(folk.all)) if (one.sword && one.order === seat.land) one.dead = 1;
    follow(folk, seat, chance(1), () => {});
    assert.ok(isAlive(folk.all[seat.holder]), seat.title);
  }
});

// Ten centuries of the rulers and the orders alone, without a harvest that fails.
const live = (seed) => {
  const states = [];
  return { ...alone(seed, 100, () => {}, [rulers, (food, luck, tell) => ordersYear(food, luck, tell), secretsYear, ({ orders }) => states.push(structuredClone(orders.all))]), states };
};
const runs = many.slice(0, 10).map(live);
const kind = (what) => runs.flatMap(({ events }) => events.filter((event) => event.what === what));

test('orders 2: without knights, three times as many carts are lost', () => {
  const part = firstRoads()[0];
  assert.ok(Math.abs(danger({ ...part, holds: {} }) / danger(part) - 3) < 1e-9);
});

test('orders 3: an order takes one stretch at a time, in a small fight or with a duel, and rests less after a short one', () => {
  const roads = firstRoads(), of = (name) => roads.find((part) => part.road === name);
  // More outposts cut Rancasson than Pashon Shon. A road without them counts its length.
  assert.ok(of('Rancasson').stretches > of('Pashon Shon').stretches);
  assert.deepEqual([50, 1550].map(byLength), [1, 8]);
  const taken = kind('an order takes a road');
  const rests = (name) => taken.filter(({ road }) => road === name).map((event) => event.rests);
  assert.ok(Math.max(...rests('Rancasson')) < Math.min(...rests('Pashon Shon')));
  assert.ok(taken.some(({ duel }) => duel) && taken.some(({ duel, empty }) => !duel && !empty) && taken.some(({ won }) => !won));
});

test('orders 4: orders act more often when less grain comes', () => {
  const acts = ['a new toll', 'an order takes a road', 'an order takes a town', 'an order pays bandits', 'white stones are sold', 'a new way'];
  const count = (arrives) => many.slice(0, 12).reduce((sum, seed) => sum + alone(seed, 25, (food) => { food.arrives = arrives; }, [rulers, (food, luck, tell) => ordersYear(food, luck, tell)]).events.filter(({ what }) => acts.includes(what)).length, 0);
  const [less, usual] = [count(0.5), count(1)];
  assert.ok(less > 1.15 * usual, `${less} and ${usual}`);
});

test('orders 8: a rich order takes more knights or pays soldiers, and the winner of an open war carries the white stones home', () => {
  assert.ok(kind('the tradition is broken').length && kind('foot soldiers').length);
  const wars = kind('two orders fight');
  assert.ok(wars.length && wars.every(({ winner, beaten, white, year }) => winner !== beaten && white >= 0 && year > 12));
});

test('orders 9: the others free the towns of an order together', () => {
  const free = kind('towns are free again');
  assert.ok(free.length && kind('an order takes a town').length);
  const food = (towns) => (one) => { one.orders.all.Belisond.towns = towns.map((town) => ({ town, dues: 100, until: 999, city: false })); };
  const together = (towns) => many.slice(0, 60).filter((seed) => alone(seed, 1, food(towns), [(one, luck, tell) => ordersYear(one, luck, tell)]).events.some((event) => event.what === 'towns are free again' && event.together)).length;
  assert.equal(together(['Vannot']), 0);
  assert.ok(together(['Vannot', 'Valmor', 'Foscar']) > 5);
});

test('orders 11: an order ends with few knights, or a richer one takes it in', () => {
  assert.ok(kind('an order dies').every(({ knights }) => knights <= 20), kind('an order dies').map(({ knights }) => knights).join());
  // Not each ten centuries see an order die, so here one has only a few knights.
  const dies = (knights) => many.slice(0, 40).filter((seed) => alone(seed, 1, ({ orders }) => { orders.all.Nagarast.knights = knights; }, [endings]).events.some(({ what, land }) => what === 'an order dies' && land === 'Nagarast')).length;
  const [last, few, more] = [4, 8, 15].map(dies);
  assert.ok(last > few && few > more && more < 5, `${last}, ${few} and ${more}`);
  assert.ok(kind('an order is taken in').length && kind('an order is taken in').every(({ land, other }) => land !== other));
  const { food } = alone(1, 10, ({ orders }) => { Object.assign(orders.all.Galbrond, { coins: 0, gifts: 0, keeps: 0 }); }, [(one, luck, tell) => ordersYear(one, luck, tell)]);
  assert.ok(!food.orders.all.Galbrond || food.orders.all.Galbrond.pays < day.orders.all.Galbrond.pays);
});

test('orders 13, orders 14: brigands attack towns of the east and of Varagne, and orders drive them out', () => {
  // Many brigands live in Soffisal, after the end of Nagarast.
  const nests = many.slice(0, 60).flatMap((seed) => alone(seed, 20, ({ orders }) => {
    orders.all.Nagarast.posts = [];
    orders.dead.push({ place: 'Soffisal' });
    orders.nests.push({ place: 'Soffisal', name: 'the brigands of Soffisal', since: 0, raids: 0, many: 900, who: null });
  }, [rulers, brigands]).events);
  const all = (what) => nests.filter((event) => event.what === what), attacks = all('brigands attack a town'), hunts = all('an order hunts brigands');
  assert.ok(attacks.length && attacks.every(({ land }) => ['Tranelle', 'Varagne'].includes(day.lands.find(({ name }) => name === land).region)));
  assert.ok(hunts.some(({ won }) => won) && hunts.every(({ keeps, won }) => won || !keeps));
});

test('orders 15: a new order has a new name, its own leader and living swords', () => {
  const breaks = kind('an order breaks');
  assert.ok(breaks.length > 2 && breaks.every(({ name, from }) => !from.includes(name) && !day.orders.names.includes(name)));
});

test('orders 15: the duel for the seat always gives one leader', () => {
  for (const seed of many.slice(0, 40)) {
    const folk = structuredClone(day.folk), seat = folk.seats.find(({ title }) => title === 'Leader of Severast');
    folk.all[seat.holder].dead = 1;
    follow(folk, seat, chance(seed), () => {});
    assert.ok(isAlive(folk.all[seat.holder]));
    assert.equal(folk.seats.filter(({ title }) => title === seat.title).length, 1);
  }
});

test('orders 16: when a secret of the leaders comes out, knights leave', () => {
  const leave = kind('knights leave');
  assert.ok(leave.length > 5 && leave.every(({ leave: many }) => many >= 0));
  assert.ok(new Set(leave.map(({ why }) => why)).size > 1);
});

test('orders 17: the watch begins again with a few knights, and most often it ends', () => {
  const begins = kind('the watch begins again');
  assert.ok(begins.length && begins.every(({ many }) => many >= 5 && many <= 12));
  assert.ok(kind('the watch ends').length <= begins.length);
});

test('orders 18: each secret of the first day comes out one time at most', () => {
  const secrets = ['the bridge of Foscar', 'the slave hunts', 'the poisoned wells', 'the robbers of Mespont', 'grain at night'];
  const lives = many.slice(0, 40).map((seed) => alone(seed, 60, () => {}, [rulers, secretsYear]));
  for (const what of secrets) assert.ok(lives.every(({ events }) => events.filter((event) => event.what === what).length < 2), what);
  for (const what of secrets) assert.ok(lives.some(({ events }) => events.some((event) => event.what === what)), what);
});

test('orders 19: all roads close against a ruler, and less grain comes', () => {
  // The orders also close all roads after a ruler took a pass.
  const closed = [...kind('all roads close'), ...kind('a ruler takes a pass').filter(({ closed }) => closed)];
  assert.ok(kind('the roads open again').length <= closed.length);
  // An ambitious ruler wants a part of the tolls more often.
  const wants = once((ambition) => many.slice(0, 200).filter((seed) => yearWith(seed, [], ordersYear, ({ lands }) => { for (const { ruler } of lands) if (ruler) ruler.ambition = ambition; }).events.some(({ what }) => what === 'all roads close')).length);
  assert.ok(wants(10) > 3 * wants(6), `${wants(10)} and ${wants(6)}`);
  const food = structuredClone(day);
  food.orders.closed = { land: 'Ferrun', who: '1', since: 5 };
  assert.ok(open(food, 'Ferrun') < 0.5 && open(food, 'Foscar') === 1);
});

test('orders 20: after a league, the next one does not come for 25 years', () => {
  for (const { events } of runs) {
    const [ends, begins] = ['the league ends', 'the orders make a league'].map((what) => events.filter((event) => event.what === what).map(({ year }) => year));
    for (const end of ends) assert.ok(begins.every((year) => year <= end || year >= end + 25));
  }
});

// The stats of an order after some news and quiet years, less those of the first day.
const STATS = ['fame', 'training', 'trust', 'obeys', 'hope', 'welcome', 'defense'];
const moved = (name, news, { years = 0 } = {}) => {
  const food = structuredClone(day), order = food.orders.all[name], quiet = structuredClone(day);
  for (const one of [food, quiet]) one.orders.all[name].poor = false;
  orderStates({ ...food, news });
  for (let i = 0; i < years; i++) orderStates({ ...food, news: [] });
  // The same years without the news.
  for (let i = 0; i <= years; i++) orderStates({ ...quiet, news: [] });
  return Object.fromEntries(STATS.map((stat) => [stat, order[stat] - quiet.orders.all[name][stat]]));
};

test('orders 23: each order begins with the stats of the first day, and a new order with much hope and loyalty', () => {
  const { orders } = firstFood();
  for (const [name, order] of Object.entries(orders.all)) {
    const first = firstState(name);
    for (const stat of STATS) assert.equal(order[stat], first[stat], `${name} ${stat}`);
  }
  let found = 0;
  for (const { events, states } of runs) for (const { what, name, year, from } of events) {
    const order = what === 'an order breaks' && states[year - 1]?.[name];
    if (!order || !states[year - 2]?.[from[0]]) continue;
    found++;
    assert.ok(order.hope > 6 && order.obeys > 6 && order.fame < 5);
    assert.ok(Math.abs(order.practice - states[year - 2][from[0]].practice) < 3);
  }
  assert.ok(found > 0);
});

test('orders 24: fights, splits, leagues, secrets and beasts move the stats of an order', () => {
  const fight = [{ what: 'two orders fight', land: 'Severast', other: 'Belisond', winner: 'Severast', beaten: 'Belisond' }];
  const wins = moved('Severast', fight), loses = moved('Belisond', fight);
  assert.ok(wins.fame > 0 && wins.hope > 0 && wins.obeys > 0 && wins.training > 0);
  assert.ok(loses.fame < 0 && loses.hope < 0 && loses.obeys < 0 && loses.trust < 0 && loses.training > 0);
  const breaks = moved('Severast', [{ what: 'an order breaks', land: 'Severast', from: ['Severast'], name: 'x' }]);
  assert.ok(breaks.hope < 0 && breaks.obeys < 0);
  const league = (how) => moved('Severast', [{ what: 'the league ends', land: 'Belisond', members: ['Belisond', 'Severast'], how }]).trust;
  assert.ok(league('a promise') > 0 && league('a quarrel') < 0);
  assert.ok(moved('Severast', [{ what: 'knights leave', land: 'Severast' }]).obeys < 0);
  assert.ok(moved('Severast', [{ what: 'a beast walks', land: 'Severast' }]).hope < -1);
  assert.ok(moved('Severast', [{ what: 'a stranger joins', land: 'Severast', stays: true }]).welcome > 0);
  const lords = moved('Severast', [{ what: 'the lords unite', land: 'Severast', members: ['Severast'], lords: ['Ferrun'], won: true }]);
  assert.ok(lords.defense < 0 && lords.hope < 0);
});

test('orders 25: quiet years bring the knights back, some fame stays, and years with few coins let hope, loyalty and walls fall', () => {
  const news = [{ what: 'a beast walks', land: 'Severast' }];
  assert.ok(moved('Severast', news).hope < -1 && Math.abs(moved('Severast', news, { years: 30 }).hope) < 0.1);
  const food = structuredClone(day), order = food.orders.all.Quintavorn, usual = order.fame;
  famous(order, 3, 2);
  const high = order.fame;
  for (let i = 0; i < 100; i++) orderStates({ ...food, news: [] });
  assert.ok(order.fame < high && order.fame > usual + 1);
  const years = (missing) => {
    const now = structuredClone(day), one = now.orders.all.Severast;
    Object.assign(one, { poor: missing > 0, cost: 100, income: 100 * (1 - missing) });
    for (let i = 0; i < 10; i++) orderStates({ ...now, news: [] });
    return one;
  };
  const [rich, poor, poorest] = [0, 0.2, 0.6].map(years);
  for (const stat of ['hope', 'obeys']) assert.ok(rich[stat] > poor[stat] && poor[stat] > poorest[stat], stat);
  assert.ok(rich.defense > poor.defense);
});

test('orders 26: the stats change battles, new knights, who leaves, who plots, and who joins a league', () => {
  const food = structuredClone(day);
  Object.assign(food.orders.all.Severast, { training: 9, hope: 2, obeys: 3, defense: 8 });
  const { training, hope, loyalty, walls } = side(food, 'Severast', { walls: 'home' });
  assert.deepEqual([training, hope, loyalty, walls], [9, 2, 3, 8]);
  const guards = army('Severast', 0, today(food));
  assert.deepEqual([guards.training, guards.hope, guards.loyalty], [9, 2, 3]);
  // One year of all orders: how it ends when only these stats differ.
  const knights = (change) => many.slice(0, 20).reduce((sum, seed) => {
    const { all } = yearWith(seed, [], ordersYear, ({ orders }) => { for (const one of Object.values(orders.all)) Object.assign(one, change); }).food.orders;
    return sum + Object.values(all).reduce((total, one) => total + one.knights, 0);
  }, 0);
  assert.ok(knights({ fame: 9 }) > knights({ fame: 3 }));
  // Too many soldiers for the coins: the knights get no pay.
  const poor = { coins: 0, foot: 3000 };
  assert.ok(knights({ ...poor, hope: 9 }) > knights({ ...poor, hope: 1 }));
  // The same world again and again, with one act in it.
  const often = (change, year, act, count) => {
    const world = { ...structuredClone(day), year };
    world.orders.plot = null;
    rulers(world, chance(1), () => {});
    for (const one of Object.values(world.orders.all)) Object.assign(one, change);
    for (const { holder, title } of world.folk.seats) if (/^Leader of/.test(title)) world.folk.all[holder].ambition = 10;
    return many.reduce((sum, seed) => {
      const now = { ...world, orders: structuredClone(world.orders) };
      act(now, chance(seed), () => {});
      return sum + count(now.orders);
    }, 0);
  };
  const plans = [1, 10].map((obeys) => often({ obeys }, 5, plots, ({ plot }) => Boolean(plot)));
  assert.ok(plans[0] > 3 * plans[1], plans.join(' and '));
  const members = [9, 1].map((trust) => often({ trust, poor: true }, 60, league, (orders) => orders.league?.members.length ?? 0));
  assert.ok(members[0] > 1.3 * members[1], members.join(' and '));
});

test('orders 27: an old and large camp of brigands becomes a town, or an army burns it', () => {
  const camps = (since, men) => many.slice(0, 300).flatMap((seed) => alone(seed, 1, (food) => {
    food.orders.nests.push({ place: 'Soffisal', name: 'the brigands of Soffisal', since, raids: 0, many: men, who: null });
  }, [rulers, brigands]).events).filter(({ what }) => what === 'a camp becomes a town');
  const old = camps(-18, 900);
  assert.ok(old.length > 3 * camps(-1, 100).length, `${old.length}`);
  assert.ok(old.some(({ burned, dead }) => burned && dead > 0) && old.some(({ burned, dead }) => !burned && !dead));
});

test('orders 29: brigands attack stretches of road, and an order fights to get one back', () => {
  const events = centuries().flatMap(({ events }) => events);
  const attacks = events.filter(({ what }) => what === 'brigands attack a road'), freed = events.filter(({ what }) => what === 'an order frees a road');
  assert.ok(attacks.some(({ won, land }) => won && land) && attacks.some(({ won }) => !won) && freed.some(({ won }) => won), `${attacks.filter(({ won }) => won).length} of ${attacks.length} attacks win, ${freed.filter(({ won }) => won).length} of ${freed.length} freed`);
});

test('orders 30: the towns of a dead order are free again, and an order that takes in another one also takes its towns', () => {
  const holder = (takes) => {
    const food = structuredClone(day), { all } = food.orders, town = food.lands.find(({ name }) => name === 'Narmay');
    town.holder = 'Belisond';
    all.Belisond.towns = [{ town: 'Narmay', dues: 100, until: 50, city: false }];
    end(food, all.Belisond, chance(1), takes && all[takes]);
    return [town.holder, all.Severast.towns.map((one) => one.town)];
  };
  assert.deepEqual(holder(), [null, []]);
  assert.deepEqual(holder('Severast'), ['Severast', ['Narmay']]);
});
