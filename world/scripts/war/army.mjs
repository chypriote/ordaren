// Says who comes to a battle: the fighters, leader and stats of a place or an order on the first day, from the lists of the wiki.
import { firstDay } from '../shared/lists.mjs';
import { FOOD, LOAD, PULLER_EATS } from '../food/village.mjs';
import { firstPeople } from '../people/people.mjs';
import { ARMY, PLACE, way } from '../shared/roads.mjs';

const places = firstDay('places');
const orders = firstDay('orders');
const people = firstDay('people');
const stats = firstDay('stats-that-are-not-5');

const index = (rows, key) => {
  const result = new Map();
  for (const row of rows) {
    const name = key(row);
    if (!result.has(name)) result.set(name, row);
  }
  return result;
};
const orderByName = index(orders, ({ order }) => order);
const placeByName = index(places, ({ place }) => place);
const statByName = index(stats, ({ who, stat }) => `${who}\0${stat}`);
const bearersByGroup = new Map(), leaderByGroup = new Map(), leaderRole = /^(Leader|duke|count|lord|Mayor|Rules|Head|Keeps the gate)\b/;
for (const row of people) {
  if (row.sword) {
    const group = bearersByGroup.get(row.group) ?? [];
    group.push(row);
    bearersByGroup.set(row.group, group);
  }
  if (!leaderByGroup.has(row.group) && leaderRole.test(row.role)) leaderByGroup.set(row.group, row);
}

// A fighter carries food for this many days, for the way there and back.
const CARRIES = FOOD * 60;
// Each army has army carts with its weapons, tents and tools: one cart for so many fighters.
const FIGHTERS_FOR_A_CART = 50;

const SEATS = Object.fromEntries(people.filter(({ role }) => role.startsWith('Leader of ')).map(({ group, lives_in }) => [group, lives_in]));
export const seatOf = (name) => (orderByName.has(name) ? SEATS[name] : name);
export const distance = (one, two) => way(seatOf(one), seatOf(two)).km;

// Rule: war 31.
// Where each army of a town starts, and where it goes. An army of an order starts as startOf in orders/splits.mjs says.
export const march = (to, ...towns) => towns.map((town) => ({ who: town, from: seatOf(town), to }));

// km is the way that the army walks. At 0, it fights at home, behind its walls.
export const size = ({ fighters }) => Object.values(fighters).reduce((all, n) => all + n, 0);
export const part = (fighters, share) => Object.fromEntries(Object.entries(fighters).map(([kind, n]) => [kind, Math.round(n * share)]));

// The part of an army that pulls the carts, when it walks so many days and comes back. After about 160 days it is everybody:
// then a cart holds only the food of the person who pulls it.
// Rule: war 5.
export function pullers(days) {
  const [missing, over] = [FOOD * 2 * days - CARRIES, LOAD - PULLER_EATS * 2 * days];
  const food = missing <= 0 ? 0 : over <= 0 ? 1 : missing / (missing + over);
  return Math.min(1, food + (1 - food) / FIGHTERS_FOR_A_CART);
}

// "now" gives the state of the towns and orders in a later year, from towns/state.mjs. Without it, it is the first day.
export function army(name, km, now = {}) {
  const order = orderByName.get(name);
  const place = placeByName.get(seatOf(name));
  if (!place) throw new Error(`No list has fighters for ${name}`);
  const stat = (which, key) => now[name]?.[key] ?? +(statByName.get(`${name}\0${which}`)?.value ?? 5);

  const bearers = order ? (bearersByGroup.get(name) ?? []).map(person) : [];
  // Who walks away leaves the guards at home.
  // Soldiers who get pay all year walk with the army. They were farmers of the town.
  const paid = Math.min(now[name]?.soldiers ?? 0, place.fighters_in_a_war - place.always_ready);
  const fighters = { farmers: place.fighters_in_a_war - place.always_ready - paid, soldiers: (km ? 0 : +place.always_ready) + paid };
  if (order) Object.assign(fighters, { knights: order.knights - bearers.length, swords: bearers.length });

  // Army carts walk with the army. On a long way, more people must pull carts with food, and they do not fight.
  const days = km / ARMY;
  const pull = km ? pullers(days) : 0;
  const everybody = Object.values(fighters).reduce((all, n) => all + n, 0);
  for (const kind of Object.keys(fighters)) if (kind !== 'swords') fighters[kind] = Math.round(fighters[kind] * (1 - pull));
  const carts = Math.round(everybody * pull);

  const leads = leaderByGroup.get(name);
  return {
    name, fighters, days, carts, bearers,
    leader: leads && person(leads),
    training: stat('war training', 'training'), loyalty: stat('loyalty to their ruler', 'obeys'), hope: stat('hope', 'hope'),
    noMetal: now[name]?.lack?.metal ?? 0,
    walls: km ? 0 : stat('defense', 'defense'),
  };
}
const { all } = firstPeople();
const person = ({ id }) => (({ name, courage, cleverness, strength, loyalty, training, sword }) => ({ name, courage, cleverness, strength, loyalty, training, sword }))(all[id]);

// The rafts belong to the people of the islands. An army that wants to land there finds place for so many of its people.
const ON_RAFTS = { taken: 0.3, paid: 0.5 };
const COINS_FOR_A_PLACE = 2;
// The sea people do not want one lord in every harbour. For each other town that a ruler holds, they find less place for the money.
const EACH_TOWN = 0.7;

export const onRafts = (holds) => ON_RAFTS.taken + (ON_RAFTS.paid - ON_RAFTS.taken) * EACH_TOWN ** holds.length;

// The army that arrives at a place. It fights for its own home behind the walls.
// Rule: war 22.
export function arrives(name, place, km, holds = [], now = {}) {
  const whole = army(name, km, now);
  if (!PLACE[place].k.includes('on an island') || seatOf(name) === place) return whole;
  const { coins_in_grams_of_astrel: coins } = orders.find(({ order }) => order === name) ?? places.find((row) => row.place === name);
  const price = Math.round(size(whole) * ON_RAFTS.paid * COINS_FOR_A_PLACE);
  const sold = coins >= price ? onRafts(holds) : ON_RAFTS.taken;
  return { ...whole, carts: 0, pays: Math.round(price * (sold - ON_RAFTS.taken) / (ON_RAFTS.paid - ON_RAFTS.taken)), fighters: part(whole.fighters, sold) };
}

// Several armies under one banner. The leader of the largest one leads all.
export function join(name, armies) {
  const all = armies.reduce((sum, one) => sum + size(one), 0);
  const middle = (what) => armies.reduce((sum, one) => sum + one[what] * size(one), 0) / all;
  const total = (what) => armies.reduce((sum, one) => sum + (one.fighters[what] ?? 0), 0);
  return {
    name,
    fighters: Object.fromEntries(['farmers', 'soldiers', 'knights', 'swords'].map((kind) => [kind, total(kind)])),
    days: middle('days'), training: middle('training'), loyalty: middle('loyalty'), hope: middle('hope'), noMetal: armies.reduce((sum, one) => sum + (one.noMetal ?? 0) * size(one), 0) / all,
    carts: armies.reduce((sum, { carts }) => sum + carts, 0),
    bearers: armies.flatMap(({ bearers }) => bearers),
    leader: armies.toSorted((one, two) => size(two) - size(one)).find(({ leader }) => leader)?.leader,
    walls: Math.max(...armies.map(({ walls }) => walls)),
  };
}

// The order that holds a place or an outpost, or the lord who protects it.
const protectors = {};
const atFirst = (place) => (place in protectors ? protectors[place] : protectors[place] = readProtector(place));
// "now" gives the protector in a later year, because protection can end or start.
export const protectorOf = (place, now = {}) => (now[place] && 'protector' in now[place] ? now[place].protector : atFirst(place));
function readProtector(place) {
  const lord = people.find(({ promised }) => promised.split('; ').some((promise) => promise.startsWith('To protect ') && promise.includes(place)));
  const post = PLACE[place]?.t === 'post' && people.find(({ lives_in, sword }) => lives_in === place && sword);
  return PLACE[place]?.o || post?.group || lord?.group;
}

// Everybody who stands behind the walls of a place: its own people, and the ones who come to help.
// Rule: war 4.
export function defence(place, now = {}) {
  const protector = protectorOf(place, now);
  if (!protector) return army(place, 0, now);
  if (seatOf(protector) === place) return army(protector, 0, now);
  return join(place, [army(place, 0, now), army(protector, distance(protector, place), now)]);
}
