// Decides what each order of knights does in a year: it counts its money, takes new knights, and its leader acts when the money gets
// less or when the leader wants more. Roads and towns change their order.
//
//   node world/scripts/orders/orders.mjs     the money of each order in the first year, and in a year in which half of the grain comes
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { defence, protectorOf } from '../war/army.mjs';
import { compare } from '../war/battle.mjs';
import { brigands } from './brigands.mjs';
import { duel } from '../war/duel.mjs';
import { feel, quarrel } from '../food/hunger.mjs';
import { fights, side } from './knights.mjs';
import { league } from './league.mjs';
import { leavings } from './leaving.mjs';
import { CITIES, firstDay, RULE } from '../shared/lists.mjs';
import { passes } from './passes.mjs';
import { change, isAlive, isFalse, newPerson, wantsMore } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { bearersOf, councilActs, endings, falseKnights, leaderOf, marchOf, plots, startOf, seatOfOrder, truths, watch } from './splits.mjs';
import { grudge, rate as rateAim, towns } from '../war/target.mjs';
import { betterToll, byLength, emptyPart, firstRoads, isBroken, money, together, tolls, tollsOf, traffic } from './tolls.mjs';
import { learn } from '../war/training.mjs';
import { rule } from '../war/war.mjs';
import { firstOrderState, orderStates } from './state.mjs';
import { dares, despair, today } from '../towns/state.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const km = (one, two) => way(one, two)?.km ?? Infinity;
const places = firstDay('places');
const peopleOf = (town) => +places.find(({ place }) => place === town).people;

// A knight serves about 25 years, and the road kills some before.
const LEAVE_OR_DIE = 0.04;
const TRADITION = 4;
// Large orders already take more than the four of the tradition, so their number stays the same.
const usualRecruits = ({ first }) => Math.max(first * LEAVE_OR_DIE, Math.min(TRADITION, first * LEAVE_OR_DIE));
// An earthquake closes Zengalz for 3 to 9 months in so many years.
const QUAKE = 15 / 100;
const DAYS = RULE.daysInAYear, REPAIR = 6000;
// Also an empty road makes some noise: the smallest part of the usual carts that the animals hear.
const QUIET = 0.3;
// The pay of a knight of Nagarast, in grams of Astrel.
const POOREST = 20;

export function firstOrders(roads = firstRoads()) {
  const gives = tolls(roads);
  const all = Object.fromEntries(firstDay('orders').map((row) => {
    const [name, knights, income] = [row.order, +row.knights, +row.income_in_a_year];
    const fromRoads = tollsOf(roads, gives, name);
    return [name, {
      name, knights, first: knights, foot: 0, coins: +row.coins_in_grams_of_astrel, white: +row.white_stones, finds: +row.new_white_stones_in_a_year,
      pays: row.cost_in_a_year / knights, usualPay: row.cost_in_a_year / knights, gifts: Math.max(0, income - fromRoads), keeps: Math.min(1, income / (fromRoads || 1)), usual: income, income, cost: +row.cost_in_a_year, tired: 0, ...firstOrderState(name),
      posts: places.map(({ place }) => place).filter((place) => protectorOf(place) === name), towns: [],
    }];
  }));
  // Nobody else knows these letters, and this promise of two commanders.
  all.Nagarast.asks = 'Severast';
  const plot = { who: ['413', '427'] };
  const secrets = [['Severast', 'Argorsev'], ['Luctarond', 'Dongreval']].map(([order, sword]) => ({ what: 'a dead sword', order, sword }));
  return { all, names: Object.keys(all), dead: [], secrets, watch: null, closed: null, rulesATown: false, plot, nests: [], burned: {}, league: null, realms: [] };
}

// Rule: orders 11.
function count(food, luck) {
  const { orders, roads, year } = food;
  const bandits = food.bandits['the crevices'] / food.firstBandits['the crevices'];
  for (const part of roads) if (part.road === 'Zengalz') {
    part.closed = luck.happens(QUAKE) ? luck.near(90, 270) / DAYS : 0;
    if (part.closed) for (const [name, share] of Object.entries(part.holds)) orders.all[name].coins -= REPAIR * share;
  }
  const gives = tolls(roads, { arrives: food.arrives, wares: food.market.wares, bandits, year });
  // What the animals of the crevices hear and meet in the next year.
  const carts = traffic(roads, { arrives: food.arrives, wares: food.market.wares, bandits, year });
  for (const [part, { grain, other }] of carts) {
    part.loud = Math.max(QUIET, (grain + other) / (part.grain + part.other || 1));
    part.knights = part.king ? 1 : sum(Object.entries(part.holds), ([name, share]) => share * Math.min(1, orders.all[name].knights / orders.all[name].first)) / (1 - emptyPart(part) || 1);
  }
  for (const order of Object.values(orders.all)) {
    Object.assign(order, money(order, roads, gives));
    const rest = order.income - order.cost;
    // Who already has much, spends the rest on halls, bribes and white stones.
    order.coins += rest > 0 && order.coins > 3 * order.usual ? rest * 0.1 : rest;
    order.white += order.finds;

    const leader = leaderOf(food, order.name);
    const poor = order.coins < 0;
    // Poor knights repair the old armor and eat with the farmers. When the money comes back, they live better again.
    order.pays = Math.max(POOREST, Math.min(order.usualPay, order.pays * (order.coins < 2 * order.cost ? 0.95 : 1.02)));
    order.knights *= 1 - LEAVE_OR_DIE;
    const can = Math.min(1.3, Math.max(0.2, 0.5 + order.coins / (4 * order.cost))) * (rest < 0 ? 0.7 : 1);
    order.knights += usualRecruits(order) * order.fame / order.usualFame * can * (order.more ? 1.6 : 1) * (order.strangers ? 1.2 : 1);
    if (poor) {
      // Knights without pay leave. Who has lived like this for years, stays longer.
      const gone = order.knights * Math.min(0.12, 0.2 * -rest / order.cost) * (order.pays > POOREST ? 1 : 0.3) * despair(order);
      order.knights -= gone;
      order.gone = (order.gone ?? 0) + gone;
      order.foot = Math.round(order.foot * 0.5);
      order.coins = 0;
    }
    order.knights = Math.max(order.knights, bearersOf(food, order.name).length);
    if (order.foot && leader && order.coins > order.usual) order.foot = Math.min(3 * order.knights, order.foot * 1.1);
    order.poor = order.income < order.cost || order.income < 0.85 * order.usual;
    order.usual = 0.9 * order.usual + 0.1 * order.income;
  }
  return gives;
}

// An order seldom goes farther than this.
const NEAR = 1000;
const reach = (order, place) => Math.min(...order.posts.map((post) => km(post, place)));
// Who holds the largest share of a road besides this order.
const holderOf = (part, not) => Object.entries(part.holds).filter(([name]) => name !== not).sort((one, two) => two[1] - one[1])[0]?.[0];
// One stretch at a time changes its order. The guard house where two roads meet is taken as a whole.
const sliceOf = (part) => (part.house ? 1 : 1 / part.stretches);
function move(part, from, to) {
  const share = Math.min(sliceOf(part), from ? part.holds[from] : emptyPart(part) - (part.brigands?.share ?? 0));
  if (from) part.holds[from] -= share;
  if (from && part.holds[from] < sliceOf(part) / 2) delete part.holds[from];
  // A new order on a road asks what the others ask there.
  if (!part.holds[to]) part.tolls[to] = from ? part.tolls[from] ?? 1 : 1;
  part.holds[to] = (part.holds[to] ?? 0) + share;
}
// A chief of brigands can attack any stretch. An ambitious and brave one dares it more often. A clever one comes only when the band is stronger than the knights.
const COMES = 0.3, BOLD = 14, BAND = [150, 600], GROWS = 0.1, MOST_MEN = 600, FREES = 0.5;
const bandOf = (many) => ({ name: 'the brigands', fighters: { farmers: Math.round(many / 2), soldiers: Math.round(many / 2) }, days: 0, carts: 0, bearers: [], training: 5, loyalty: 4, hope: 6, walls: 0 });
// Rule: orders 29.
export function robberRoads(food, luck, tell) {
  for (const part of food.roads) {
    if (part.house || part.king) continue;
    // More hungry people come to a band that nobody drives away.
    if (part.brigands) part.brigands.many = Math.min(MOST_MEN, part.brigands.many * (1 + GROWS));
    const slice = sliceOf(part);
    if (!luck.happens(COMES * slice)) continue;
    const [ambition, courage, cleverness] = [1, 2, 3].map(() => luck.near(1, 10));
    if (!luck.happens(more(ambition + courage, BOLD, 8))) continue;
    const free = emptyPart(part) - (part.brigands?.share ?? 0);
    const holder = free >= slice / 2 ? null : holderOf(part);
    const order = food.orders.all[holder];
    if (holder && !order) continue;
    const many = Math.round(luck.near(...BAND));
    let share = Math.min(slice, free), dead, won = true;
    if (order) {
      const band = bandOf(many), knights = side(food, holder, { share: SMALL });
      if (compare(band, knights) < 1 && luck.happens(cleverness / 10)) continue;
      ({ won, dead } = fights(food, band, knights, luck));
      share = Math.min(slice, part.holds[holder]);
    }
    tell({ what: 'brigands attack a road', land: holder, many, won, dead, ...about(part) });
    if (!won) continue;
    if (order) {
      part.holds[holder] -= share;
      if (part.holds[holder] < slice / 2) delete part.holds[holder];
    }
    part.brigands = { share: (part.brigands?.share ?? 0) + share, many: (part.brigands?.many ?? 0) + many };
  }
}

// The knights drive the band away from one stretch.
function freeRoad(food, order, part, luck) {
  const share = Math.min(sliceOf(part), part.brigands.share);
  const many = Math.round(part.brigands.many * share / part.brigands.share);
  // They wait in the rocks above the road, so they fight as if behind walls.
  const band = bandOf(many);
  // The order sends more knights than it sends against another order.
  const { won, dead } = fights(food, side(food, order.name, { share: FREES }), band, luck);
  const event = { what: 'an order frees a road', land: order.name, many, won, dead, ...about(part) };
  if (won) {
    part.brigands.share -= share;
    part.brigands.many -= many;
    if (part.brigands.share < sliceOf(part) / 2) delete part.brigands;
    move(part, null, order.name);
  } else part.brigands.many -= Math.min(part.brigands.many, dead[band.name]);
  return event;
}

const about = (part) => ({ road: part.name ?? part.road, house: Boolean(part.house), from: part.from, to: part.to });

// A small fight at a guard house, or two knights decide. The orders do not call it a war.
// Two knights are enough, unless the two orders hate each other. Then nobody trusts the end of a duel.
const TOO_MUCH_HATE = 14, SMALL = 0.25;
// A road is worth a fight when one stretch brings such a part of what the order pays, and when the order does not hold most of it.
const IS_WORTH_IT = 0.01, MOST_OF_IT = 0.7;
// After a fight for a road, an order rests so many years for each whole road that it fought for. A short stretch costs little to lose.
const RESTS = 15;
// Stretches are cheap, so a leader thinks of a road more often than of the other ways to coins.
const EAGER = 3;
// Rule: orders 3.
function takeRoad(food, order, gives, luck) {
  const { roads } = food;
  const aims = roads.filter((part) => !part.king).map((part) => {
    // Where brigands sit, no order gets the toll, so the leader counts what all the carts of the road would bring.
    const brings = part.brigands ? part.grain * part.grainToll + part.other * part.otherToll : gives.get(part.id);
    const goes = less(reach(order, part.from), NEAR, 8) * less(part.holds[order.name] ?? 0, MOST_OF_IT, 8) * more(brings * sliceOf(part) / order.cost, IS_WORTH_IT);
    if (goes < 0.01) return null;
    const worth = goes * Math.sqrt(brings);
    const robbed = Boolean(part.brigands);
    const holds = robbed || emptyPart(part) > sliceOf(part) / 2 ? null : holderOf(part, order.name);
    // Nobody likes to see brigands on a road, so a leader thinks of them first.
    if (!holds) return { part, holds, goes, wish: (robbed ? 5 : 1.5) * worth };
    const ratio = compare(side(food, order.name, { share: SMALL }), side(food, holds, { share: SMALL }));
    return { part, holds, goes, wish: worth * ratio ** 2 / (1 + ratio ** 2) * (0.5 + quarrel(food, order.name, holds) / 5) };
  }).filter(Boolean);
  if (!aims.length) return null;
  const { part, holds, goes } = luck.pick(aims, ({ wish }) => wish);
  if (!luck.happens(goes)) return null;
  const event = { what: 'an order takes a road', land: order.name, other: holds, brings: gives.get(part.id), rests: Math.max(1, Math.round(RESTS * sliceOf(part))), ...about(part) };
  if (part.brigands) return { ...freeRoad(food, order, part, luck), rests: event.rests };
  if (!holds) {
    move(part, null, order.name);
    return { ...event, won: true, empty: true };
  }
  feel(food, order.name, holds, 1);
  // An order without a living sword sends no knight to a duel.
  if (luck.happens(less(quarrel(food, order.name, holds), TOO_MUCH_HATE)) && [order.name, holds].every((name) => bearersOf(food, name).length)) {
    const [one, two] = [order.name, holds].map((name) => luck.pick(bearersOf(food, name)));
    const won = duel({ ...one, name: 'one' }, { ...two, name: 'two' }, luck).winner === 'one';
    learn(one, two);
    if (won) move(part, holds, order.name);
    return { ...event, won, duel: true, who: one.id, with: two.id };
  }
  const armies = marchOf(food, part.from, order.name, holds);
  const { won, dead } = fights(food, side(food, order.name, { share: SMALL }), side(food, holds, { share: SMALL }), luck);
  if (won) move(part, holds, order.name);
  return { ...event, armies, won, dead };
}

// Two rich orders fight in the open. The winner takes most of the best road that it can reach, and all white stones of the main stronghold.
const TAKES_IN_A_WAR = 0.6, HATE_FOR_A_WAR = 5, REST = 8, A_LARGE_ORDER = 40, DARES_A_WAR = 0.8;
// Rule: orders 8.
function openWar(food, order, gives, luck, tell) {
  const { roads, orders } = food;
  const enemy = Object.values(orders.all).filter((one) => one !== order && quarrel(food, order.name, one.name) > 0 && one.tired <= food.year)
    .sort((one, two) => quarrel(food, order.name, two.name) - quarrel(food, order.name, one.name))[0];
  if (!enemy || !luck.happens(more(quarrel(food, order.name, enemy.name), HATE_FOR_A_WAR, 8) * more(enemy.first, A_LARGE_ORDER) * dares(enemy))) return null;
  const far = Math.min(2000, reach(order, seatOfOrder(food, enemy.name)));
  const [comes, waits] = [side(food, order.name, { share: 0.7, km: far / 2 }), side(food, enemy.name, { share: 0.7, km: far / 2 })];
  if (!luck.happens(more(compare(comes, waits), DARES_A_WAR, 10))) return null;
  // The two armies meet halfway.
  const armies = [...marchOf(food, seatOfOrder(food, enemy.name), order.name), ...marchOf(food, startOf(food, order.name, seatOfOrder(food, enemy.name)), enemy.name)];
  const { won, dead } = fights(food, comes, waits, luck);
  const [winner, loser] = won ? [order, enemy] : [enemy, order];
  const worth = (part) => gives.get(part.id) * part.holds[loser.name] * less(reach(winner, part.from), NEAR, 8);
  const [best] = roads.filter((part) => part.holds[loser.name]).sort((one, two) => worth(two) - worth(one));
  if (best) for (let i = 0; i < Math.ceil(TAKES_IN_A_WAR / sliceOf(best)) && best.holds[loser.name]; i++) move(best, loser.name, winner.name);
  winner.white += loser.white;
  loser.white = 0;
  for (const one of [order, enemy]) one.tired = food.year + REST;
  feel(food, order.name, enemy.name, 1);
  food.passes *= 0.75;
  tell({ what: 'two orders fight', armies, meets: true, land: order.name, other: enemy.name, winner: winner.name, beaten: loser.name, ...(best && about(best)), dead, white: winner.white, who: leaderOf(food, winner.name)?.id });
  councilActs(food, loser, luck, tell);
  return true;
}

// The orders want land and soldiers. When one of them rules a town, the others want the same. All of them must buy their grain in the farm cities, so only a rich order with much infantry dares to attack one. It goes there with nearly everybody.
const FAR = 1600, TOO_LARGE = 4000, DARES = 0.9, OPENS_THE_GATE = 0.35, DUES = 4;
const INFANTRY = 300, DARES_A_CITY = 0.5, ONE_FAMILY_OPENS = 0.1;
const farmCities = Object.values(CITIES).flat();
const isOrders = (food, town) => Object.values(food.orders.all).some(({ posts, towns: held }) => posts.includes(town) || held.some((one) => one.town === town));
// Rules: orders 9, orders 10.
function takeTown(food, order, luck, city = false) {
  const share = city ? 0.9 : 0.6;
  const seat = seatOfOrder(food, order.name);
  const aims = towns.filter((town) => !isOrders(food, town) && !protectorOf(town, today(food)) && (city ? farmCities.includes(town) : !farmCities.includes(town))).map((town) => {
    const [near] = order.posts.map((post) => ({ post, km: km(post, town) })).sort((one, two) => one.km - two.km);
    if (!near?.km) return null;
    const reaches = less(near.km, FAR, 8) * (city ? 1 : less(peopleOf(town), TOO_LARGE, 8));
    // Nobody plans what will never happen, so the fighters are not counted.
    if (reaches < 0.01) return null;
    const ratio = compare(side(food, order.name, { share, km: near.km, farmers: true }), defence(town, today(food)));
    return { ...rateAim({ town, km: near.km, ratio, hate: grudge(order.name, town), onTheWay: [] }), goes: reaches * more(ratio, city ? DARES_A_CITY : DARES, 10) };
  }).filter(Boolean);
  if (!aims.length) return null;
  const aim = luck.pick(aims, ({ wish, goes }) => goes * wish ** 2);
  if (!luck.happens(aim.goes)) return null;
  const opens = luck.happens(city ? ONE_FAMILY_OPENS : OPENS_THE_GATE);
  const armies = marchOf(food, aim.town, order.name);
  const { won, dead } = opens ? { won: true } : fights(food, side(food, order.name, { share, km: aim.km, farmers: true }), defence(aim.town, today(food)), luck);
  const event = { what: 'an order takes a town', armies, land: order.name, other: aim.town, km: aim.km, from: seat, opens, won, dead, city };
  if (city) {
    // The farm cities and all other orders remember it, also when it fails.
    const region = Object.values(CITIES).find((cities) => cities.includes(aim.town));
    for (const one of [...region.filter((name) => name !== aim.town), ...Object.keys(food.orders.all).filter((name) => name !== order.name)]) feel(food, order.name, one, won ? 3 : 1);
    feel(food, order.name, aim.town, 5);
  }
  if (!won) return event;
  event.first = !food.orders.rulesATown;
  food.orders.rulesATown = true;
  const held = { town: aim.town, dues: peopleOf(aim.town) * DUES, until: food.year + rule(aim, aim.km, luck).years + (opens ? 5 : 0), city };
  order.towns.push(held);
  for (const { ruler, name } of food.lands) if (ruler && name !== aim.town) feel(food, order.name, name, 1.5 * less(km(name, aim.town), NEAR, 8));
  const land = food.lands.find(({ name }) => name === aim.town);
  if (land) Object.assign(land, { holder: order.name, until: held.until, obeys: opens ? 5 : 3 });
  return event;
}

// Each order wants a way of its own through the crevices to the same market. The old roads lose their caravans. Often the crevices are stronger than the diggers.
const NEW_WAY_COSTS = 12000, WAY_FAILS = 0.35;
// Rule: orders 5.
function newWay(food, order, gives, luck) {
  const { roads, year } = food;
  const seat = seatOfOrder(food, order.name);
  const name = `the new way from ${seat}`;
  if (roads.some((part) => part.name === name)) return null;
  const near = (part) => less(km(seat, part.from), NEAR, 8), worth = (part) => gives.get(part.id) * near(part);
  const [rival] = roads.filter((part) => !part.house && !part.holds[order.name] && part.group === 'crevices').sort((one, two) => worth(two) - worth(one));
  if (!rival || !luck.happens(near(rival))) return null;
  order.coins -= Math.min(order.coins, NEW_WAY_COSTS);
  if (luck.happens(WAY_FAILS)) return { what: 'a new way', land: order.name, from: seat, to: rival.to, fails: true };
  const part = { ...rival, id: `${name} ${year}`, name, from: seat, holds: { [order.name]: 1 }, stretches: byLength(km(seat, rival.to)), tolls: {}, one: undefined, grain: rival.grain * 0.4, other: rival.other * 0.4, toll: 1, robbedUntil: 0, brokenUntil: 0, closed: 0 };
  for (const what of ['grain', 'other']) rival[what] *= 0.6;
  // Who has a way of its own, hopes again, and does not ask to be taken in.
  order.asks = null;
  roads.push(part);
  const loses = holderOf(rival);
  if (loses) feel(food, order.name, loses, 2);
  return { what: 'a new way', land: order.name, other: loses, from: seat, to: rival.to, road: rival.name ?? rival.road };
}

function payBandits(food, order, gives) {
  const { roads, orders, year } = food;
  const mine = new Set(roads.filter(({ holds }) => holds[order.name]).map(({ group }) => group));
  const [rival] = roads.filter((part) => !part.house && !part.holds[order.name] && holderOf(part) && mine.has(part.group)).sort((one, two) => gives.get(two.id) - gives.get(one.id));
  if (!rival) return null;
  rival.robbedUntil = year + 6;
  order.coins -= Math.min(order.coins, 1000);
  orders.secrets.push({ what: 'paid bandits', order: order.name, against: holderOf(rival) });
  return { what: 'an order pays bandits', land: order.name, other: holderOf(rival), road: rival.name ?? rival.road, secret: true };
}

// At night, a bridge or a ledge falls, and the caravans must take other roads. Everybody blames the ground, if nobody sees who did it.
const SOMEBODY_SEES = 0.35;
// Rule: orders 6.
function breakRoad(food, order, gives, luck) {
  const { roads, orders, year } = food;
  const mine = new Set(roads.filter(({ holds }) => holds[order.name]).map(({ group }) => group));
  const aims = roads.filter((part) => !part.house && !part.holds[order.name] && holderOf(part) && mine.has(part.group) && !isBroken(part, year));
  if (!aims.length) return null;
  const near = (part) => less(reach(order, part.from), NEAR, 8);
  const rival = luck.pick(aims, (part) => near(part) * gives.get(part.id) * (1 + quarrel(food, order.name, holderOf(part))));
  if (!luck.happens(near(rival))) return null;
  const other = holderOf(rival), road = rival.name ?? rival.road;
  // An order without coins needs more years for the repair.
  const years = orders.all[other].coins < REPAIR ? 5 : 2;
  rival.brokenUntil = year + years;
  for (const [name, share] of Object.entries(rival.holds)) orders.all[name].coins = Math.max(0, orders.all[name].coins - REPAIR * share);
  const seen = luck.happens(SOMEBODY_SEES);
  if (seen) feel(food, order.name, other, 3);
  else orders.secrets.push({ what: 'a broken road', order: order.name, against: other, road });
  return { what: 'an order breaks a road', land: order.name, other, road, years, seen };
}

// People without affinity get a spear and a helmet. For the other orders, this breaks what a knight is.
// Rule: orders 8.
function footSoldiers(food, order) {
  order.foot = Math.round(order.knights * 0.8);
  const against = Object.values(food.orders.all).filter((one) => one !== order && !one.foot);
  for (const { name } of against) feel(food, order.name, name, 0.5);
  return { what: 'foot soldiers', land: order.name, many: order.foot, against: against.some(({ name }) => name === 'Belisond') ? 'Belisond' : null };
}

// Too few knights, and one stranger who wakes a sword.
function stranger(food, order, luck) {
  const { folk } = food;
  const old = bearersOf(food, order.name).filter(({ id }) => !folk.seats.some(({ holder }) => holder === id)).sort((one, two) => one.born - two.born)[0];
  if (!old || food.year < (order.stranger ?? 0)) return null;
  order.stranger = food.year + 40;
  const people = luck.pick(['Sorenai', 'Olmiri']);
  const one = newPerson(folk, luck, { home: people === 'Sorenai' ? 'Modorumi' : 'Tornasel', group: order.name, people, faith: 'None', family: '', years: Math.round(luck.near(19, 32)), courage: Math.round(luck.near(6, 10)), sword: old.sword, order: order.name, is: 'bearer' });
  Object.assign(one, { home: old.home });
  old.sword = '';
  const stays = luck.happens(0.15 + 0.05 * leaderOf(food, order.name).courage + 0.04 * order.welcome);
  if (stays) order.strangers = true;
  else order.knights *= 0.6;
  return { what: 'a stranger joins', land: order.name, who: one.id, people, stays };
}

// A leader who collects white stones does not sell them.
function sellStones(food, order, luck) {
  if (order.collects && order.collects === leaderOf(food, order.name)?.id) return null;
  const rich = Object.values(food.orders.all).filter((one) => one !== order);
  const many = Math.min(100, order.white);
  const buys = many && luck.pick(rich, ({ coins }) => more(coins, RICH, 8));
  // Nobody walks so far for a few stones.
  if (!buys || !luck.happens(more(buys.coins, RICH, 8) * more(many, A_HEAP, 8))) return null;
  order.white -= many;
  buys.white += many;
  buys.coins -= many * STONE_IN_A_HEAP;
  order.coins += many * STONE_IN_A_HEAP;
  return { what: 'white stones are sold', land: order.name, other: buys.name, many };
}
const STONE_IN_A_HEAP = 150, A_HEAP = 50;

// A leader wants the first new great sword in 3,600 years, and believes that only the number of white stones is missing.
// The order pays each digger for them, until the leader dies or the cellar has no coins. When another order makes a sword, many leaders want one too.
const WANTS_A_SWORD = 0.0175, IF_OTHERS_HAVE_ONE = 3, MOST_STONES = 300, RICH = 100000;
// Rule: magic 15.
function collects(food, luck, tell) {
  for (const order of Object.values(food.orders.all)) {
    const leader = leaderOf(food, order.name);
    if (!isAlive(leader)) continue;
    if (order.collects !== leader.id) {
      const wants = WANTS_A_SWORD * wantsMore(leader) * more(order.coins, RICH, 8) * (food.magic?.made ? IF_OTHERS_HAVE_ONE : 1);
      if (!order.finds || food.year < FIRST_CALM || !luck.happens(wants)) continue;
      order.collects = leader.id;
      tell({ what: 'an order collects white stones', land: order.name, who: leader.id });
    }
    const many = Math.min(MOST_STONES, Math.floor(Math.max(0, order.coins - order.cost) / STONE_IN_A_HEAP));
    order.white += many;
    order.coins -= many * STONE_IN_A_HEAP;
  }
}

// Each year an order changes its tolls a little, toward the ones that bring the most coins. A clever leader sees the way better, and an ambitious or poor one goes faster.
const EACH_YEAR = 0.12, WRONG = 0.06, OF_USE = 5, PEOPLE_TALK = 0.25;
// Rule: orders 28.
function newTolls(food, luck, tell) {
  const { roads, orders, year } = food;
  if (orders.league) return;
  const about = { arrives: food.arrives, wares: food.market.wares, bandits: food.bandits['the crevices'] / food.firstBandits['the crevices'], year };
  const next = [];
  for (const part of roads) if (!part.house && !part.king && !isBroken(part, year)) for (const name of Object.keys(part.holds)) {
    const leader = leaderOf(food, name);
    if (!isAlive(leader) || together(roads, part, name)[0] !== part) continue;
    const sees = more(leader.cleverness, OF_USE), wants = more(leader.ambition, OF_USE) + (orders.all[name].poor ? 0.5 : 0);
    next.push([part, name, leader, Math.exp(EACH_YEAR * (0.5 + wants) * 2 * sees * betterToll(roads, part, name, about) + WRONG * (1 - sees) * luck.near(-1, 1))]);
  }
  for (const [part, name, leader, change] of next) {
    const toll = (part.tolls[name] ?? 1) * change;
    for (const one of together(roads, part, name)) one.tolls[name] = toll;
    const told = (part.told ??= {})[name] ?? 1;
    if (Math.abs(Math.log(part.tolls[name] / told)) < PEOPLE_TALK) continue;
    part.told[name] = part.tolls[name];
    tell({ what: 'a new toll', land: name, who: leader.id, up: part.tolls[name] > told, road: part.name ?? part.road, from: part.from, to: part.to });
  }
}

const FIRST_CALM = 7, NO_WAR_BEFORE = 12;
// What a leader calls much money: so many times of what the order pays in a year.
const MUCH_MONEY = 1.5, FEW_KNIGHTS = 0.65;
// What a leader can do, with the wish for each thing. The first one that works is done.
// Rules: orders 4, orders 7.
function acts(food, order, gives, luck, tell) {
  const leader = leaderOf(food, order.name);
  if (!isAlive(leader) || food.year < order.tired) return;
  const { ambition, courage, loyalty, cleverness } = leader;
  const rich = order.poor ? 0 : more(order.coins / order.cost, MUCH_MONEY, 8);
  // A leader acts early, before the cellar is empty.
  const empty = order.coins < order.cost ? 2.5 : 1;
  // Soldiers cost coins every year, so the leader must use them soon.
  if (!luck.happens(order.poor ? empty * (0.03 + 0.012 * ambition) : 0.1 * wantsMore(leader) * (order.foot ? 2 : 1))) return;
  const calm = food.year < FIRST_CALM;
  const wishes = [
    [calm ? 0 : EAGER * courage / (order.poor ? 1 : 2), () => takeRoad(food, order, gives, luck)],
    [calm ? 0 : ambition / (food.orders.rulesATown ? 5 : 7) * (order.foot ? 3 : 1), () => takeTown(food, order, luck)],
    [order.poor || calm ? 0 : ambition * more(order.coins / order.cost, 1, 8) * more(order.foot, INFANTRY, 8), () => takeTown(food, order, luck, true)],
    [calm || order.coins < (order.poor ? 3000 : NEW_WAY_COSTS) ? 0 : order.poor ? cleverness / 3 : (ambition + cleverness) / 8, () => newWay(food, order, gives, luck)],
    [order.poor ? 2.5 * isFalse(leader) : 0, () => payBandits(food, order, gives)],
    [calm ? 0 : 4 * isFalse(leader), () => breakRoad(food, order, gives, luck)],
    [order.foot || calm ? 0 : 3 * rich * (['Severast', 'Luctarond'].includes(order.name) ? 1 : isFalse(leader)), () => footSoldiers(food, order)],
    [order.more ? 0 : rich * less(loyalty, 5.5, 8), () => { order.more = true; return { what: 'the tradition is broken', land: order.name, who: leader.id }; }],
    [food.year > NO_WAR_BEFORE ? rich * courage / 3 : 0, () => openWar(food, order, gives, luck, tell)],
    [calm || order.strangers ? 0 : 0.7 * less(order.knights / order.first, FEW_KNIGHTS, 12), () => stranger(food, order, luck)],
    [order.poor && order.coins < order.cost ? 1.5 : 0, () => sellStones(food, order, luck)],
  ].filter(([wish]) => wish > 0.001);
  while (wishes.length) {
    const next = luck.pick(wishes, ([wish]) => wish);
    const event = next[1]();
    if (event) {
      order.tired = Math.max(order.tired, food.year + (event.rests ?? 5));
      if (event !== true) tell({ who: leader.id, ...event });
      if (event.won === false) change(food.folk, leader, 'courage', -1, 'Lost a fight for the order');
      return;
    }
    wishes.splice(wishes.indexOf(next), 1);
  }
}

// A town rises, or is only too far away. When one order holds several towns or a farm city, the lords and the other orders stand together.
const TOGETHER = 0.12, FOR_A_CITY = 0.15;
// Rules: orders 9, orders 10.
function heldTowns(food, luck, tell) {
  for (const order of Object.values(food.orders.all)) {
    const city = order.towns.find((one) => one.city)?.town;
    const all = (city || order.towns.length >= 2) && luck.happens(TOGETHER * (order.towns.length - 1) + (city ? FOR_A_CITY : 0));
    const lost = order.towns.filter(({ until }) => all || food.year >= until);
    if (!lost.length) continue;
    order.towns = order.towns.filter((one) => !lost.includes(one));
    for (const { town } of lost) {
      const land = food.lands.find(({ name }) => name === town);
      if (land?.holder === order.name) land.holder = null;
    }
    if (all) order.knights *= 0.85;
    tell({ what: 'towns are free again', land: order.name, towns: lost.map(({ town }) => town), together: all, city });
  }
}

const WANTS_A_GATE = 0.012, MANY_CARTS = 100, NEAR_A_GATE = 1500, MAYOR = 0.25, CLOSED = 0.25, GIVES_IN = 0.3, OPENS_IN_SECRET = 0.1;
// A ruler wants a part of the tolls. A mayor, who is only elected for five years, dares it less often. All orders close their roads against this ruler, as they did against the kings.
// Rule: orders 19.
function closedRoads(food, luck, tell) {
  const { orders, lands, year } = food;
  const now = orders.closed;
  if (!now) {
    if (year < NO_WAR_BEFORE || orders.league) return;
    const land = lands.find(({ ruler, buys, sells, name, holder }) => ruler?.id && !holder && (buys || sells) && luck.happens(WANTS_A_GATE * (CITIES.Neresol.includes(name) ? MAYOR : 1) * (sells ? 1 : more(buys, MANY_CARTS)) * more(ruler.ambition, 8.5, 8) * less(Math.min(...Object.values(orders.all).map((order) => reach(order, name))), NEAR_A_GATE, 8)));
    if (!land) return;
    orders.closed = { land: land.name, who: land.ruler.id, since: year };
    tell({ what: 'all roads close', land: land.name, who: land.ruler.id });
    return;
  }
  const land = lands.find(({ name }) => name === now.land);
  // While the roads are closed, all orders together lose the toll of this town.
  for (const order of Object.values(orders.all)) order.coins = Math.max(0, order.coins - 0.05 * order.income);
  const [greedy] = Object.values(orders.all).filter(({ name }) => isAlive(leaderOf(food, name))).sort((one, two) => leaderOf(food, one.name).loyalty - leaderOf(food, two.name).loyalty);
  const years = year - now.since;
  const how = land.ruler.id !== now.who ? 'a new ruler' : luck.happens(GIVES_IN + (land.hungry ? 0.3 : 0)) ? 'gives in' : greedy && luck.happens(OPENS_IN_SECRET * years) ? 'one opens' : null;
  if (!how) return;
  orders.closed = null;
  // Who gives in, also gives the passes back.
  if (how === 'gives in') for (const part of food.roads) if (part.king === now.who) Object.assign(part, { king: null, toll: 1 });
  if (how === 'one opens') for (const { name } of Object.values(orders.all)) if (name !== greedy.name) feel(food, name, greedy.name, 1);
  tell({ what: 'the roads open again', land: land.name, who: land.ruler.id, other: greedy?.name, how, years });
}
// The part of the grain that still comes to a town, or leaves it.
export const open = (food, name) => (food.orders.closed?.land === name ? CLOSED : 1);

export function ordersYear(food, luck, tell, events = []) {
  const own = (part) => luck.at(food.year, part);
  food.passes = 1;
  orderStates(food);
  const gives = count(food, own('tolls'));
  truths(food, own('truths'), tell);
  leavings(food, own('leaving'), tell);
  plots(food, own('plots'), tell);
  heldTowns(food, own('towns'), tell);
  closedRoads(food, own('roads'), tell);
  newTolls(food, own('new tolls'), tell);
  for (const order of Object.values(food.orders.all)) if (food.orders.all[order.name]) acts(food, order, gives, own(order.name), tell);
  collects(food, own('stones'), tell);
  endings(food, own('endings'), tell);
  brigands(food, own('brigands'), tell);
  robberRoads(food, own('road brigands'), tell);
  league(food, own('league'), tell);
  passes(food, own('passes'), tell);
  falseKnights(food, own('false knights'), tell);
  watch(food, own('watch'), tell);
  // Fewer knights on the roads, or a broken road and a detour, and more carts are lost.
  const grain = food.roads.filter(({ house }) => !house);
  const empty = sum(grain, (part) => part.grain * (isBroken(part, food.year) ? 1 : emptyPart(part))) / sum(grain, (part) => part.grain);
  food.passes *= 1 - 0.15 * empty;
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const roads = firstRoads();
  for (const arrives of [1, 0.5]) {
    const gives = tolls(roads, { arrives });
    console.log(arrives === 1 ? 'The first year:' : '\nA year in which half of the grain comes:');
    for (const order of Object.values(firstOrders(roads).all)) {
      const [income, cost, coins] = [...Object.values(money(order, roads, gives)), order.coins].map((n) => Math.round(n / 100) * 100).map((n) => n.toLocaleString('en'));
      console.log(`${order.name} gets ${income} g of Astrel and pays ${cost} g. It has ${coins} g in the cellar.`);
    }
  }
}
