// Counts the caravans on each road that an order guards, and what the order gets and pays in a year.
import { kilometers } from '../../../names/regions.mjs';
import { firstDay } from '../shared/lists.mjs';
import { PLACE, PLACES, ROADS, VILLAGES } from '../shared/roads.mjs';

// Traders compare the roads: the walk, the toll, and the danger, which they fear more than the money that they lose.
const WALK = 12, FEAR = 0.5, COMPARES = 5;
// A trader feels the coins in the hand more than the days on the road.
const COINS_HURT = 2;
// Where two orders guard one road, only the toll differs, so a caravan compares it more.
const SAME_ROAD = 3;
// What the knights who walk with one cart eat and wear out, in grams of Astrel.
const KNIGHTS_COST = 2;
// When all roads become dear or dangerous, some caravans stay at home.
const STAYS_AT_HOME = 0.3;
// Without knights, bandits take more carts.
const NOBODY_GUARDS = 3, ROBBED = 2;
// An order that lost its knights still has guard houses, but nobody walks with the caravans.
const NO_KNIGHTS = 0.6;
// The toll of the guard house where two roads become one, as a part of the toll of both.
export const HOUSE_TAKES = 0.2;
const FOOT_COSTS = 120;
const VOLCANOES = ['Orshon', 'Zengalz', 'Brascalon'];

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);

// These two are one road inside the crevices. A caravan that comes there can hire the knights of either order.
const ONE_ROAD = { 'Rancasson Donselva Taglab': 'the road in the north', 'Nova Shon Montrem Taglab': 'the road in the north' };

// An outpost or a guard house stands on a road when it is so near to its line, in km.
const BESIDE = 25;
// A road without them is cut about each so many km.
const STRETCH = 200;
// The kinds of the globe for an outpost and a guard house.
const HOUSES = [...VILLAGES.filter(([, , kind]) => kind === 11 || kind === 18).map(([x, y]) => ({ longitude: x / 20, latitude: y / 20 })),
  ...PLACES.filter(({ t, k }) => t === 'post' || k.startsWith('Guard house')).map(({ x, y }) => ({ longitude: x, latitude: y }))];
export const byLength = (km) => Math.max(1, Math.round(km / STRETCH));
// A stretch goes from one outpost or guard house to the next. One at an end of the road cuts nothing.
export function stretchesOf({ road, from, to }) {
  const near = (house, spot) => kilometers(house, spot) < BESIDE;
  const named = ROADS.filter(({ n }) => n === road).map((one) => ({ ...one, line: one.p.map(([longitude, latitude]) => ({ longitude, latitude })) }));
  // The spot of the line at a place, or -1 when the line does not pass it.
  const at = (line, name) => {
    const far = line.map((spot) => kilometers({ longitude: PLACE[name].x, latitude: PLACE[name].y }, spot)), least = Math.min(...far);
    return least < BESIDE ? far.indexOf(least) : -1;
  };
  const same = named.filter(({ b }) => b === to || b === from);
  // A guarded part can end before its road on the globe does.
  const { line: whole, km } = same.find(({ a }) => a === from || a === to) ?? same.find(({ a }) => a === 'the crossroad') ?? named.find(({ line }) => at(line, from) >= 0 && at(line, to) >= 0);
  const [start, end] = [at(whole, from), at(whole, to)];
  const line = start >= 0 && end >= 0 ? whole.slice(Math.min(start, end), Math.max(start, end) + 1) : whole;
  const between = HOUSES.filter((house) => !near(house, line[0]) && !near(house, line.at(-1)) && line.some((spot) => near(house, spot))).length;
  return between ? between + 1 : byLength(km * line.length / whole.length);
}

// The parts of the roads that an order guards today. "holds" says which part of the caravans finds the
// knights of an order at the start, because two orders can stand on one road, and "tolls" what each order asks, as a part of its usual toll. Roads of one group lead to the same markets, so a caravan can choose.
export function firstRoads() {
  const parts = firstDay('roads').filter(({ order }) => order).map((row) => ({
    id: `${row.road} ${row.from} ${row.to}`, road: row.road || `the road from ${row.from} to ${row.to}`, from: row.from, to: row.to, holds: { [row.order]: 1 }, tolls: {}, one: ONE_ROAD[`${row.road} ${row.from} ${row.to}`],
    stretches: stretchesOf(row), group: VOLCANOES.includes(row.road) ? 'volcanoes' : 'crevices',
    grain: +row.grain_carts_toward_the_mere_in_a_year, other: +row.other_carts_both_ways_in_a_year,
    grainToll: +row.toll_for_a_grain_cart_in_grams_of_astrel, otherToll: +row.toll_for_another_cart_in_grams_of_astrel,
    lost: +row.lost_of_1000_carts, toll: 1, robbedUntil: 0, brokenUntil: 0, closed: 0,
  }));
  return [...parts, { id: 'the guard house', house: ['Pashon Shon Falsariva Toarte', 'Sarshon Dobeve Toarte'], from: 'Rocaud', to: 'Toarte', group: 'crevices', holds: { Luctarond: 1 }, tolls: {} }];
}

// Where a ruler put soldiers, the road is not empty, but no order gets the toll.
export const emptyPart = ({ holds, king }) => king ? 0 : Math.max(0, 1 - sum(Object.values(holds), (share) => share));
// In the crevices, animals come to noise. "loud" are the carts of the year before, and "knights" the ones who still guard, both as a part of the first day.
const noise = ({ group, loud = 1 }) => (group === 'volcanoes' ? 1 : Math.sqrt(loud));
const alone = (part) => emptyPart(part) + (1 - emptyPart(part)) * NO_KNIGHTS * (1 - Math.min(1, part.knights ?? 1));
// Rules: orders 2, animals 4.
export const danger = (part, { bandits = 1, year = 0 } = {}) => part.lost * Math.sqrt(bandits) * noise(part) * (1 + (NOBODY_GUARDS - 1) * alone(part)) * (year < part.robbedUntil ? ROBBED : 1);
// After a bridge or a ledge falls, all caravans take other roads until it is repaired.
export const isBroken = (part, year) => year < part.brokenUntil;
const cost = (part, toll, lost) => WALK + COINS_HURT * toll * (part.grainToll + part.otherToll) / 2 + FEAR * lost;
// What an order asks on a road, as a part of the usual toll there. A league or a ruler changes the toll of the whole road.
export const asks = (part, name) => part.toll * (part.tolls?.[name] ?? 1);
const usual = (part) => part.grain + part.other;

// Who a caravan can hire on a road, and how many do it. Where nobody stands, nobody takes a toll.
function hired(part) {
  const all = Object.entries(part.holds).map(([name, share]) => ({ part, name, toll: asks(part, name), wish: usual(part) * share * asks(part, name) ** -SAME_ROAD }));
  const empty = part.king ? 1 : emptyPart(part);
  return empty > 0.001 ? [...all, { part, name: null, toll: part.king ? part.toll : 1, wish: usual(part) * empty }] : all;
}

// Without a count of the other goods, a part of their carts follows the grain.
const withGoods = (arrives) => 0.6 + 0.4 * arrives;

// The carts on each part in one year. "arrives" is the part of the usual grain that the farm cities sell, and "wares" the same for all other goods. "by" says how many of them each order guards, as a part of all.
// Rules: orders 1, orders 28.
export function traffic(roads, { arrives = 1, wares = withGoods(arrives), bandits = 1, year = 0 } = {}) {
  const carts = new Map();
  for (const parts of Object.values(Object.groupBy(roads.filter(({ house }) => !house), ({ group }) => group))) {
    // The caravans first choose a road, and then the knights who go with them.
    const ways = Object.values(Object.groupBy(parts, ({ id, one }) => one ?? id)).map((same) => {
      const open = same.filter((part) => usual(part) && !isBroken(part, year)), all = open.flatMap(hired), wishes = sum(all, ({ wish }) => wish);
      const toll = wishes ? sum(all, (one) => one.wish * one.toll) / wishes : 1;
      return { all, wishes, wish: sum(open, (part) => usual(part) * (cost(part, toll, danger(part, { bandits, year })) / cost(part, 1, part.lost)) ** -COMPARES) };
    });
    const [all, wants] = [sum(parts, usual), sum(ways, ({ wish }) => wish)];
    const go = wants ? (wants / all) ** STAYS_AT_HOME : 0;
    for (const part of parts) carts.set(part, { grain: 0, other: 0, by: {} });
    for (const way of ways) for (const { part, name, wish } of way.all) {
      const share = go * all * way.wish / wants * wish / way.wishes / usual(part) * (1 - part.closed);
      const here = carts.get(part);
      here.grain += part.grain * share * arrives;
      here.other += part.other * share * wares;
      if (name) here.by[name] = share;
    }
  }
  return carts;
}

const taken = (part, name) => `${part.id}, ${name}`;
// What each part brings in a year, and what each order takes there. A caravan pays only the order that it hired.
export function tolls(roads, about = {}) {
  const gives = new Map(), { arrives = 1, wares = withGoods(arrives) } = about;
  for (const [part, { by }] of traffic(roads, about)) {
    const full = part.grain * arrives * part.grainToll + part.other * wares * part.otherToll;
    for (const [name, share] of Object.entries(by)) gives.set(taken(part, name), share * full * asks(part, name));
    gives.set(part.id, sum(Object.entries(by), ([name]) => gives.get(taken(part, name))));
  }
  for (const part of roads) if (part.house) {
    gives.set(part.id, HOUSE_TAKES * sum(part.house, (id) => gives.get(id) ?? 0));
    for (const [name, share] of Object.entries(part.holds)) gives.set(taken(part, name), gives.get(part.id) * share);
  }
  return gives;
}

export const tollsOf = (roads, gives, order) => sum(roads.filter(({ holds }) => holds[order]), (part) => gives.get(taken(part, order)) ?? 0);

// Letters, duels, festivals and bribes bring the rest of the money. Fewer knights bring less of it.
// Belisond keeps only a part of its tolls, because its bridges cost much.
export function money(order, roads, gives) {
  const income = tollsOf(roads, gives, order.name) * order.keeps + order.gifts * (0.5 + 0.5 * order.knights / order.first) + sum(order.towns, ({ dues }) => dues);
  return { income, cost: order.knights * order.pays + order.foot * FOOT_COSTS };
}

// Which way the toll of an order brings more on a road: above 0 when a higher one does, and below 0 when a lower one does.
// The order looks at all its roads, because a caravan that leaves one of them can come to another one.
const A_BIT = 0.05;
// Where one order holds both arms of a road, it asks the same on both.
export const together = (roads, part, name) => (part.one ? roads.filter(({ one, holds }) => one === part.one && holds[name]) : [part]);
export function betterToll(roads, part, name, about) {
  const now = part.tolls[name] ?? 1, both = together(roads, part, name);
  const set = (toll) => both.forEach((one) => { one.tolls[name] = toll; });
  const brings = (toll) => {
    set(toll);
    const carts = traffic(roads, about), gives = tolls(roads, about);
    return tollsOf(roads, gives, name) - KNIGHTS_COST * sum([...carts], ([one, { by }]) => (by[name] ?? 0) * usual(one));
  };
  const [more, less] = [brings(now * (1 + A_BIT)), brings(now / (1 + A_BIT))];
  set(now);
  const gives = tolls(roads, about), here = sum(both, (one) => gives.get(taken(one, name)) ?? 0);
  return here ? Math.tanh((more - less) / (2 * A_BIT * here)) : 0;
}
