// Says who comes to a battle: the fighters, leader and stats of a place or an order on the first day, from the lists of the wiki.
import { kilometers, positionOf } from '../names/regions.mjs';
import { firstDay, rate } from './lists.mjs';

const places = firstDay('places');
const orders = firstDay('orders');
const people = firstDay('people');
const stats = firstDay('stats-that-are-not-5');

const KM_IN_A_DAY = rate('Army on the march');
// Each person carries food for this time, for the way there and back.
const DAYS_OF_FOOD = rate('Length of a war');

const SEATS = Object.fromEntries(people.filter(({ role }) => role.startsWith('Leader of ')).map(({ group, lives_in }) => [group, lives_in]));
const seatOf = (name) => (orders.some(({ order }) => order === name) ? SEATS[name] : name);
export const distance = (one, two) => kilometers(positionOf(seatOf(one)), positionOf(seatOf(two)));

// km is the way that the army walks. At 0, it fights at home, behind its walls.
export function army(name, km) {
  const order = orders.find((row) => row.order === name);
  const place = places.find((row) => row.place === seatOf(name));
  if (!place) throw new Error(`No list has fighters for ${name}`);
  const stat = (which) => +(stats.find((row) => row.who === name && row.stat === which)?.value ?? 5);

  const bearers = people.filter(({ group, sword }) => order && group === name && sword).map(person);
  // Who walks away leaves the guards at home.
  const fighters = { farmers: place.fighters_in_a_war - place.always_ready, soldiers: km ? 0 : +place.always_ready };
  if (order) Object.assign(fighters, { knights: order.knights - bearers.length, swords: bearers.length });

  // On a long way, a part of the people only carries food for the others.
  const days = km / KM_IN_A_DAY;
  const come = Math.min(1, DAYS_OF_FOOD / 2 / Math.max(days, 1));
  for (const kind of Object.keys(fighters)) if (kind !== 'swords') fighters[kind] = Math.round(fighters[kind] * come);

  const leads = people.find(({ group, role }) => group === name && /^(Leader|duke|count|lord|Mayor|Rules|Head|Keeps the gate)\b/.test(role));
  return {
    name, fighters, days, bearers,
    leader: leads && person(leads),
    training: stat('war training'), loyalty: stat('loyalty to their ruler'), hope: stat('hope'),
    walls: km ? 0 : +(stats.find((row) => row.who === seatOf(name) && row.stat === 'defense')?.value ?? 5),
  };
}
const person = ({ name, courage, cleverness, strength }) => ({ name, courage: +courage, cleverness: +cleverness, strength: +strength });
