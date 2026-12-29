// Counts the caravans on each road that an order guards, and what the order gets and pays in a year.
import { firstDay } from '../shared/lists.mjs';

// Traders compare the roads: the walk, the toll, and the danger, which they fear more than the money that they lose.
const WALK = 12, FEAR = 0.5, COMPARES = 4;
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

// Two orders that guard a road together, as in "Tessalorn and Ambrast", get the same share.
const shares = (orders) => Object.fromEntries(orders.split(' and ').map((order, _, all) => [order, 1 / all.length]));

// The parts of the roads that an order guards today. "holds" says who takes which share of the toll, because two orders can stand on
// one road. Roads of one group lead to the same markets, so a caravan can choose.
export function firstRoads() {
  const parts = firstDay('roads').filter(({ order }) => order).map((row) => ({
    id: `${row.road} ${row.from} ${row.to}`, road: row.road || `the road from ${row.from} to ${row.to}`, from: row.from, to: row.to, holds: shares(row.order),
    group: VOLCANOES.includes(row.road) ? 'volcanoes' : 'crevices',
    grain: +row.grain_carts_toward_the_mere_in_a_year, other: +row.other_carts_both_ways_in_a_year,
    grainToll: +row.toll_for_a_grain_cart_in_grams_of_astrel, otherToll: +row.toll_for_another_cart_in_grams_of_astrel,
    lost: +row.lost_of_1000_carts, toll: 1, robbedUntil: 0, brokenUntil: 0, closed: 0,
  }));
  return [...parts, { id: 'the guard house', house: ['Pashon Shon Falsariva Campouvre', 'Sarshon Dobeve Campouvre'], from: 'Rocaud', to: 'Campouvre', group: 'crevices', holds: { Luctarond: 1 } }];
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
const cost = (part, toll, lost) => WALK + toll * (part.grainToll + part.otherToll) / 2 + FEAR * lost;

// The carts on each part in one year. "arrives" is the part of the usual grain that the farm cities sell.
// Rule: orders 1.
export function traffic(roads, { arrives = 1, bandits = 1, year = 0 } = {}) {
  const carts = new Map();
  for (const parts of Object.values(Object.groupBy(roads.filter(({ house }) => !house), ({ group }) => group))) {
    const usual = (part) => part.grain + part.other;
    const wish = new Map(parts.map((part) => [part, isBroken(part, year) ? 0 : usual(part) * (cost(part, part.toll, danger(part, { bandits, year })) / cost(part, 1, part.lost)) ** -COMPARES]));
    const [all, wants] = [sum(parts, usual), sum(parts, (part) => wish.get(part))];
    const go = (wants / all) ** STAYS_AT_HOME;
    for (const part of parts) {
      const share = usual(part) && wants ? go * all * wish.get(part) / wants / usual(part) * (1 - part.closed) : 0;
      carts.set(part, { grain: part.grain * share * arrives, other: part.other * share * (0.6 + 0.4 * arrives) });
    }
  }
  return carts;
}

// What each part brings in a year, when it is guarded from one end to the other.
export function tolls(roads, about) {
  const carts = traffic(roads, about);
  const gives = new Map([...carts].map(([part, { grain, other }]) => [part.id, part.toll * (grain * part.grainToll + other * part.otherToll)]));
  for (const { id, house } of roads) if (house) gives.set(id, HOUSE_TAKES * sum(house, (part) => gives.get(part) ?? 0));
  return gives;
}

export const tollsOf = (roads, gives, order) => sum(roads.filter(({ holds }) => holds[order]), ({ id, holds }) => gives.get(id) * holds[order]);

// Letters, duels, festivals and bribes bring the rest of the money. Fewer knights bring less of it.
// Belisond keeps only a part of its tolls, because its bridges cost much.
export function money(order, roads, gives) {
  const income = tollsOf(roads, gives, order.name) * order.keeps + order.gifts * (0.5 + 0.5 * order.knights / order.first) + sum(order.towns, ({ dues }) => dues);
  return { income, cost: order.knights * order.pays + order.foot * FOOT_COSTS };
}
