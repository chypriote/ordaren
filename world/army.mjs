// Says who comes to a battle: the fighters, leader and stats of a place or an order on the first day, from the lists of the wiki.
import { kilometers, positionOf } from '../names/regions.mjs';
import { firstDay, rate } from './lists.mjs';

const places = firstDay('places');
const orders = firstDay('orders');
const people = firstDay('people');
const stats = firstDay('stats-that-are-not-5');

const KM_IN_A_DAY = rate('Army on the march');
const [EATS, PULLER_EATS, LOAD] = [rate('Food of one person'), rate('Food of a person who pulls a cart'), rate('Load of a cart')];
const CARRIES = EATS * rate('Food that a fighter carries');
const FIGHTERS_FOR_A_CART = 50 / rate('Carts with weapons, tents and tools');

const SEATS = Object.fromEntries(people.filter(({ role }) => role.startsWith('Leader of ')).map(({ group, lives_in }) => [group, lives_in]));
const seatOf = (name) => (orders.some(({ order }) => order === name) ? SEATS[name] : name);
export const distance = (one, two) => kilometers(positionOf(seatOf(one)), positionOf(seatOf(two)));

// km is the way that the army walks. At 0, it fights at home, behind its walls.
// The part of an army that pulls the carts, when it walks so many days and comes back. After about 160 days it is everybody:
// then a cart holds only the food of the person who pulls it.
export function pullers(days) {
  const [missing, over] = [EATS * 2 * days - CARRIES, LOAD - PULLER_EATS * 2 * days];
  const food = missing <= 0 ? 0 : over <= 0 ? 1 : missing / (missing + over);
  return Math.min(1, food + (1 - food) / FIGHTERS_FOR_A_CART);
}

export function army(name, km) {
  const order = orders.find((row) => row.order === name);
  const place = places.find((row) => row.place === seatOf(name));
  if (!place) throw new Error(`No list has fighters for ${name}`);
  const stat = (which) => +(stats.find((row) => row.who === name && row.stat === which)?.value ?? 5);

  const bearers = people.filter(({ group, sword }) => order && group === name && sword).map(person);
  // Who walks away leaves the guards at home.
  const fighters = { farmers: place.fighters_in_a_war - place.always_ready, soldiers: km ? 0 : +place.always_ready };
  if (order) Object.assign(fighters, { knights: order.knights - bearers.length, swords: bearers.length });

  // A caravan walks with the army. On a long way, more people must pull carts with food, and they do not fight.
  const days = km / KM_IN_A_DAY;
  const pull = km ? pullers(days) : 0;
  const everybody = Object.values(fighters).reduce((all, n) => all + n, 0);
  for (const kind of Object.keys(fighters)) if (kind !== 'swords') fighters[kind] = Math.round(fighters[kind] * (1 - pull));
  const carts = Math.round(everybody * pull);

  const leads = people.find(({ group, role }) => group === name && /^(Leader|duke|count|lord|Mayor|Rules|Head|Keeps the gate)\b/.test(role));
  return {
    name, fighters, days, carts, bearers,
    leader: leads && person(leads),
    training: stat('war training'), loyalty: stat('loyalty to their ruler'), hope: stat('hope'),
    walls: km ? 0 : +(stats.find((row) => row.who === seatOf(name) && row.stat === 'defense')?.value ?? 5),
  };
}
const person = ({ name, courage, cleverness, strength }) => ({ name, courage: +courage, cleverness: +cleverness, strength: +strength });
