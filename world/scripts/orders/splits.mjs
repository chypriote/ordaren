// Decides how an order begins, breaks and ends: a plot in a second stronghold, two leaders, a richer order that takes a poor one in,
// knights who leave because of a truth, false knights, and the few who begin the watch again.
// The kinds come from the family "The knight orders" in events.md.
import { duel } from '../war/duel.mjs';
import { feel, quarrel } from '../food/hunger.mjs';
import { firstDay } from '../shared/lists.mjs';
import { change, isAlive, newPerson } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { dies } from '../people/seats.mjs';
import { despair } from '../towns/state.mjs';
import { newOrderState } from './state.mjs';
import { fights, side } from './knights.mjs';
import { learn } from '../war/training.mjs';
import { seatOf } from '../war/army.mjs';

export const leaderOf = (food, name) => food.folk.all[food.folk.seats.find(({ title }) => title === `Leader of ${name}`)?.holder];
export const seatOfOrder = (food, name) => food.folk.seats.find(({ title }) => title === `Leader of ${name}`)?.place;
export const bearersOf = (food, name) => Object.values(food.folk.all).filter((one) => isAlive(one) && one.sword && one.order === name);
const km = (one, two) => way(one, two)?.km ?? Infinity;
// How soon somebody acts against the leader: 1 in a usual order, and more when few of the knights are loyal.
// Rule: orders 26.
const unrest = ({ obeys }) => (11 - obeys) / 6;

// An army of an order starts at the stronghold of the order that is nearest to its goal. An outpost has too few people for an army.
// An order that is gone starts from the seat of the first day.
// Rule: war 31.
export function startOf(food, name, to) {
  const [near] = (food.orders.all[name]?.posts.filter((place) => strongholds.includes(place)) ?? []).sort((one, two) => km(one, to) - km(two, to));
  return near ?? seatOfOrder(food, name) ?? seatOf(name);
}
export const marchOf = (food, to, ...orders) => orders.map((who) => ({ who, from: startOf(food, who, to), to }));

// The signs of the old orders are still in the names: the lance, the horn and the wave.
function nameOf(food, leader, before) {
  const root = leader.name.replace(/[aeiou]+$/, '');
  const signs = [before.slice(-3), 'ond', 'ast', 'orn'].filter((sign) => !(sign === 'orn' && root.endsWith('r')));
  return signs.map((sign) => root + sign).find((name) => !food.orders.all[name] && !food.orders.names.includes(name));
}

// Without a new order, nobody guards this share of the road.
function give(holds, from, to) {
  if (to) holds[to] = (holds[to] ?? 0) + holds[from];
  delete holds[from];
}

// A part of one or two orders goes its own way. "from" holds the old orders, and the places that leave each of them.
export function newOrder(food, luck, leader, from, share) {
  const { orders, folk, roads } = food;
  const name = nameOf(food, leader, from[0].order.name);
  const places = from.flatMap((one) => one.places);
  const next = { ...newOrderState(from[0].order), name, coins: 0, knights: 0, foot: 0, white: 0, finds: 0, pays: Math.min(...from.map(({ order }) => order.pays)), usualPay: Math.max(...from.map(({ order }) => order.usualPay)), gifts: 0, keeps: 1, income: 0, cost: 0, usual: 0, posts: places, towns: [], tired: food.year + 5, since: food.year };
  for (const { order, places: leave } of from) {
    for (const [what, part] of [['knights', share], ['foot', share], ['coins', 0.1], ['white', 0.1]]) {
      const goes = Math.round(order[what] * part);
      order[what] -= goes;
      next[what] += goes;
    }
    order.posts = order.posts.filter((place) => !leave.includes(place));
    // The roads near these places go with them, and the towns too.
    for (const { holds, from: start, to } of roads) if (holds[order.name] && (leave.includes(start) || leave.includes(to))) give(holds, order.name, name);
    const stays = bearersOf(food, order.name).filter((one) => one.id !== leader.id && !folk.seats.some(({ holder, title }) => holder === one.id && title.startsWith('Leader')));
    const go = stays.filter(({ home }) => leave.includes(home));
    for (const one of [...go, ...stays.filter((other) => !go.includes(other))].slice(0, Math.max(3, Math.round(stays.length * share)))) Object.assign(one, { order: name, group: name });
  }
  next.first = next.knights;
  Object.assign(leader, { order: name, group: name });
  folk.seats = folk.seats.filter(({ order, place, title }) => !(order && title.startsWith('Commands') && places.includes(place)));
  folk.seats.push({ id: `${name} new`, title: `Leader of ${name}`, land: name, place: places[0], how: 'the bearers duel', order: true, holder: leader.id, since: folk.year, weak: 0 });
  orders.all[name] = next;
  orders.names.push(name);
  return next;
}

// The order is gone. Its swords go to others, and each road is empty until somebody wants it.
export function end(food, order, luck, takes = null) {
  const { orders, folk, roads } = food;
  const others = Object.values(orders.all).filter((one) => one !== order);
  // Also the swords of the ones who just fell, because nobody has taken them yet.
  for (const one of Object.values(folk.all).filter(({ sword, order: name }) => sword && name === order.name)) {
    const next = takes ?? luck.pick(others, ({ coins }) => Math.max(1000, coins));
    Object.assign(one, { order: next.name, group: next.name });
  }
  for (const { holds } of roads) if (holds[order.name]) give(holds, order.name, takes?.name);
  if (takes) {
    takes.knights += Math.round(order.knights * 0.8);
    takes.white += order.white;
    takes.posts.push(...order.posts);
    takes.towns.push(...order.towns);
  }
  // Nobody is left to hold a town of an order that is dead, so the town is free again.
  // Rule: orders 30.
  for (const land of food.lands) if (land.holder === order.name) land.holder = takes?.name ?? null;
  folk.seats = folk.seats.filter((seat) => !(seat.order && seat.land === order.name));
  delete orders.all[order.name];
  orders.dead.push({ name: order.name, since: food.year, place: order.posts[0] });
}

const PLAN_WORKS = 0.07, PLAN_COMES_OUT = 0.03, NEW_PLAN = 0.015, FIRST_CALM = 8;
const STARTS_A_WAR = 0.08;
// An outpost in the crevices is too small to live alone.
const STRONGHOLD = 500;
export const strongholds = firstDay('places').filter(({ people }) => people >= STRONGHOLD).map(({ place }) => place);
// Who leads each second stronghold of an order: its commander, or else the sword bearer there who wants the most.
export function seconds({ orders, folk }) {
  return Object.values(orders.all).flatMap(({ name, posts }) => {
    const home = folk.seats.find(({ title }) => title === `Leader of ${name}`)?.place;
    const bearers = Object.values(folk.all).filter((one) => isAlive(one) && one.sword && one.order === name && !folk.seats.some(({ holder }) => holder === one.id));
    return posts.filter((place) => place !== home && strongholds.includes(place)).map((place) => {
      const seat = folk.seats.find((one) => one.order && one.land === name && one.place === place);
      const [first] = bearers.filter((one) => one.home === place).sort((one, two) => two.ambition - one.ambition);
      return { land: name, place, seat, holder: seat?.holder ?? first?.id };
    }).filter(({ holder }) => isAlive(folk.all[holder]));
  });
}

// The people of a second stronghold ask why all coins go to the first one. Some promise each other to break away.
// Rule: orders 15.
export function plots(food, luck, tell) {
  const { orders, folk, year } = food;
  const commands = seconds(food);
  const wants = ({ land, holder }) => more(folk.all[holder].ambition, 5, 6) * less(folk.all[holder].loyalty, 4, 6) * unrest(orders.all[land]);
  if (!orders.plot && commands.length && luck.happens(NEW_PLAN * commands.reduce((all, one) => all + wants(one), 0))) orders.plot = { who: [luck.pick(commands, wants).holder] };
  if (!orders.plot) return;
  orders.plot.who = orders.plot.who.filter((id) => commands.some(({ holder }) => holder === id));
  const seats = orders.plot.who.map((id) => commands.find(({ holder }) => holder === id));
  if (!seats.length) return void (orders.plot = null);
  if (year < FIRST_CALM) return;
  const out = luck.happens(PLAN_COMES_OUT * seats.length);
  if (!out && !luck.happens(PLAN_WORKS)) return;
  orders.plot = null;
  const people = seats.map(({ holder }) => folk.all[holder]);
  const leader = people.reduce((best, one) => (one.ambition > best.ambition ? one : best));
  const from = seats.map(({ land, place }) => ({ order: orders.all[land], places: [place] }));
  const about = { land: from[0].order.name, places: seats.map(({ place }) => place), from: from.map(({ order }) => order.name), homes: from.map(({ order }) => seatOfOrder(food, order.name)), who: leader.id, with: people.find((one) => one !== leader)?.id };
  // Somebody read a letter. The brave ones start on the same day, with less than half of their people.
  if (out && !luck.happens(0.05 * leader.courage + 0.05 * leader.ambition)) {
    for (const one of people) change(folk, one, 'courage', -1, 'The leader knows about the plan');
    return tell({ what: 'a plot is found', ...about, holds: leaderOf(food, about.land).id });
  }
  const one = newOrder(food, luck, leader, from, out ? 0.12 : 0.3);
  tell({ what: 'an order breaks', ...about, name: one.name, early: out });
  for (const name of about.from) feel(food, name, one.name, 5);
  // The old order can send its knights. The way to the volcanoes is long.
  const angry = from.map(({ order }) => order).find(({ name }) => luck.happens(STARTS_A_WAR * leaderOf(food, name).courage));
  if (!angry) return;
  const far = Math.min(3000, km(seatOfOrder(food, angry.name), about.places[0]));
  const armies = marchOf(food, about.places[0], angry.name);
  const { won, dead } = fights(food, side(food, angry.name, { share: 0.6, km: far }), side(food, one.name, { walls: 'home' }), luck);
  tell({ what: 'a war between brothers', armies, land: angry.name, other: one.name, place: about.places[0], far: far > 1000, won, dead });
  if (!won) return;
  // Everything goes back to the old order.
  const lost = leaderOf(food, one.name);
  end(food, one, luck, angry);
  if (lost && isAlive(lost)) dies(folk, lost, 'an execution');
  for (const [i, { seat, land, place }] of seats.entries()) {
    if (!seat) continue;
    const old = orders.all[land] ? land : angry.name;
    const holder = bearersOf(food, old).find(({ id }) => !folk.seats.some((seat) => seat.holder === id)) ?? newPerson(folk, luck, { home: place, group: old, years: 35 });
    folk.seats.push({ id: `${place} again ${year} ${i}`, title: seat.title.replace(land, old), land: old, place, how: seat.how, order: true, holder: holder.id, since: folk.year, weak: 0 });
  }
}

const NO_CLEAR_END = 0.02, ENDS = 0.35, MOST_BREAK = 0.35;
// A small order does not break so easily.
const TWO_HALLS = 30, TWO_ORDERS = 80;
// Sometimes the duel for the seat has no clear end. Then there are two halls and two seals.
// Rule: orders 15.
export function twoLeaders(food, luck, tell, events) {
  const { orders, folk } = food;
  for (const { land } of events.filter(({ what }) => what === 'the bearers duel')) {
    const order = orders.all[land];
    if (!order || order.two || food.year < 4 || !luck.happens(NO_CLEAR_END * more(order.knights, TWO_HALLS))) continue;
    const others = bearersOf(food, land).filter(({ id }) => id !== leaderOf(food, land).id);
    if (!others.length) continue;
    const second = others.reduce((best, one) => (one.ambition + one.courage > best.ambition + best.courage ? one : best));
    order.two = { who: second.id, since: folk.year, part: luck.near(0.2, 0.5) };
    tell({ what: 'two leaders', land, who: leaderOf(food, land).id, with: second.id });
  }
  for (const order of Object.values(orders.all)) {
    if (!order.two || order.two.since === folk.year) continue;
    const [first, second] = [leaderOf(food, order.name), folk.all[order.two.who]];
    if (!isAlive(first) || !isAlive(second)) { order.two = null; continue; }
    if (!luck.happens(ENDS)) continue;
    const { part, since } = order.two;
    order.two = null;
    const about = { land: order.name, years: folk.year - since };
    const place = order.posts.find((post) => post !== seatOfOrder(food, order.name) && strongholds.includes(post));
    if (place && food.year >= FIRST_CALM && luck.happens(MOST_BREAK * more(order.knights, TWO_ORDERS))) {
      const one = newOrder(food, luck, second, [{ order, places: [place] }], part);
      feel(food, order.name, one.name, 5);
      tell({ what: 'an order breaks', ...about, places: [place], from: [order.name], who: second.id, name: one.name, leaders: true });
      continue;
    }
    const fight = duel({ ...first, name: 'first' }, { ...second, name: 'second' }, luck);
    learn(first, second);
    const [winner, loser] = fight.winner === 'first' ? [first, second] : [second, first];
    const seat = folk.seats.find(({ title }) => title === `Leader of ${order.name}`);
    Object.assign(seat, { holder: winner.id, since: folk.year });
    if (fight.end === 'dies') dies(folk, loser, 'a duel');
    const leave = Math.round(order.knights * (winner === first ? part : 1 - part) * 0.3);
    order.knights -= leave;
    tell({ what: 'one leader again', ...about, who: winner.id, loser: loser.id, end: fight.end, leave });
  }
}

const SAYS_YES = 0.06, FEW_KNIGHTS = 25, LAST_KNIGHTS = 8;
// Who is more ambitious than this seldom gives up the own order.
const AMBITIOUS = 6.5, FAR = 1000, MUCH_RICHER = 20, ENEMIES = 6;
// The leader of a poor order asks a richer one to take in the last knights. Nagarast already writes such letters on the first day.
// Rule: orders 11.
export function endings(food, luck, tell) {
  const { orders } = food;
  for (const order of Object.values(orders.all)) {
    const leader = leaderOf(food, order.name);
    if (!isAlive(leader) || Object.keys(orders.all).length < 3) continue;
    const poor = order.coins < order.cost && order.income < order.cost;
    if (poor && order.asks == null && luck.happens(0.03 * (10 - leader.ambition) * despair(order) * less(order.knights, FEW_KNIGHTS, 8))) {
      const likes = (one) => more(one.coins / order.cost, MUCH_RICHER) * less(quarrel(food, order.name, one.name), ENEMIES, 8);
      const rich = luck.pick(Object.values(orders.all).filter((one) => one !== order), (one) => likes(one) * one.coins / (300 + km(order.posts[0], one.posts[0])));
      if (rich && luck.happens(likes(rich))) order.asks = rich.name;
    }
    const takes = orders.all[order.asks];
    if (takes && poor && food.year > 3 && luck.happens(SAYS_YES * less(leader.ambition, AMBITIOUS, 12))) {
      const { knights } = order;
      end(food, order, luck, takes);
      // Nobody wants to feed a stronghold that is too far away.
      takes.posts = takes.posts.filter((place) => !order.posts.includes(place) || luck.happens(less(km(place, seatOfOrder(food, takes.name)), FAR)));
      tell({ what: 'an order is taken in', land: takes.name, other: order.name, who: leader.id, with: leaderOf(food, takes.name)?.id, knights, secret: true });
      continue;
    }
    if (!luck.happens(less(order.knights, LAST_KNIGHTS, 8))) continue;
    const how = luck.pick(['teach', 'sell', 'leave'], (one) => ({ teach: leader.loyalty, sell: 11 - leader.loyalty, leave: 4 })[one]);
    end(food, order, luck);
    tell({ what: 'an order dies', land: order.name, who: leader.id, how, knights: Math.round(order.knights), place: order.posts[0] });
    if (!orders.watch && luck.happens(0.25)) beginWatch(food, luck, tell, order.name, 'their order is dead');
  }
}

const SWORDS_COME_OUT = 0.008, BRIBES_COME_OUT = 0.03;
// What the leaders hide: famous swords that are dead, bandits whom an order pays, and a road that did not break by itself.
// Rule: orders 16.
export function truths(food, luck, tell) {
  const { orders } = food;
  orders.secrets = orders.secrets.filter((secret) => {
    const order = orders.all[secret.order];
    if (!order) return false;
    if (!luck.happens(secret.what === 'a dead sword' ? SWORDS_COME_OUT : BRIBES_COME_OUT)) return true;
    const leave = Math.round(order.knights * luck.near(0.05, 0.3));
    order.knights -= leave;
    order.fame *= 0.6;
    // Its fame came from this sword.
    if (secret.what === 'a dead sword') order.known = Math.min(order.known, 5);
    if (secret.against) feel(food, order.name, secret.against, 2);
    tell({ what: 'knights leave', land: order.name, who: leaderOf(food, order.name)?.id, why: secret.what, sword: secret.sword, other: secret.against, road: secret.road, leave });
    if (!orders.watch && luck.happens(0.35)) beginWatch(food, luck, tell, order.name, 'they do not want to serve a lie');
    return false;
  });
}

const READS_WHY = 0.0015, GOES_HOME = 0.09, LAUGH_LESS = 0.5, NINTH = 40;
const TOWER = 'Soffisal';
function beginWatch(food, luck, tell, from, why) {
  if (food.orders.nests.some(({ place }) => place === TOWER)) return;
  const leader = newPerson(food.folk, luck, { home: TOWER, group: 'the watch', is: 'watch', years: Math.round(luck.near(25, 50)), courage: Math.round(luck.near(6, 10)), loyalty: Math.round(luck.near(6, 10)) });
  food.orders.watch = { knights: Math.round(luck.near(5, 12)), since: food.year, who: leader.id, place: TOWER };
  tell({ what: 'the watch begins again', land: from, who: leader.id, many: food.orders.watch.knights, why });
}
// A few knights stand in the empty towers in the south. No caravan goes there, and they take no toll.
// Rule: orders 17.
export function watch(food, luck, tell) {
  const { orders, folk, year } = food;
  if (!orders.watch) {
    if (luck.happens(READS_WHY)) beginWatch(food, luck, tell, luck.pick(Object.keys(orders.all)), 'one of them can read the oldest book of the order');
    return;
  }
  const { watch: now } = orders;
  const years = year - now.since;
  if (!years) return;
  const leader = folk.all[now.who];
  if (!isAlive(leader)) now.who = newPerson(folk, luck, { home: TOWER, group: 'the watch', is: 'watch', years: 35, courage: 8, loyalty: 8 }).id;
  now.knights += luck.happens(LAUGH_LESS) ? luck.near(0, 3 + years / 15) : -luck.near(0, 2);
  if (now.knights < 3 || luck.happens(GOES_HOME / (1 + years / 10))) {
    tell({ what: 'the watch ends', land: 'the watch', years });
    if (isAlive(folk.all[now.who])) folk.all[now.who].is = '';
    orders.watch = null;
  } else if (now.knights >= NINTH && !now.told) {
    now.told = true;
    tell({ what: 'the watch grows', land: 'the watch', who: now.who, years, many: Math.round(now.knights) });
  }
}

const FALSE_KNIGHTS = 0.006, MANY_ARE_GONE = 0.6, A_SMALL_ORDER = 50;
// Old armor is easy to find, and nobody asks a knight for a paper. They come where the true knights are few.
export function falseKnights(food, luck, tell) {
  const { orders } = food;
  const weak = ({ knights, first }) => Math.max(less(knights / first, MANY_ARE_GONE, 10), less(first, A_SMALL_ORDER, 8));
  const all = Object.values(orders.all), many = all.reduce((sum, one) => sum + weak(one), 0);
  if (!luck.happens(FALSE_KNIGHTS * (many + 2 * orders.dead.length))) return;
  const order = !orders.dead.length || luck.happens(more(many, 0.5)) ? luck.pick(all, weak) : null;
  if (!order) return tell({ what: 'false knights', land: orders.dead.at(-1).name, end: 'rob' });
  const leader = leaderOf(food, order.name);
  const how = luck.pick(['hunted', 'taken in', 'rob'], (one) => ({ hunted: leader.courage, 'taken in': leader.cleverness / 2 + 4 * less(order.knights, 40, 8), rob: 3 })[one]);
  if (how === 'taken in') order.knights += 8;
  if (how === 'rob') order.fame *= 0.8;
  tell({ what: 'false knights', land: order.name, who: leader.id, end: how });
}

const COUNCIL = 0.3;
// A leader who loses too many knights for nothing can lose the seat too.
export function councilActs(food, order, luck, tell) {
  const { folk } = food;
  const seat = folk.seats.find(({ title }) => title === `Leader of ${order.name}`);
  const before = folk.all[seat.holder];
  const others = bearersOf(food, order.name).filter(({ id }) => id !== before.id && !folk.seats.some(({ holder }) => holder === id));
  if (!isAlive(before) || !others.length || !luck.happens(COUNCIL * unrest(order))) return;
  const best = others.reduce((one, two) => (two.loyalty + two.cleverness > one.loyalty + one.cleverness ? two : one));
  Object.assign(seat, { holder: best.id, since: folk.year });
  best.home = seat.place;
  tell({ what: 'the council takes the seat', land: order.name, before: before.id, who: best.id });
}
