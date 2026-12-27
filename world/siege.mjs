// Decides a siege, ten days at a time. Hunger counts on both sides of the wall.
//
//   node world/siege.mjs Lirost Graddon
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { arrives, defence } from './army.mjs';
import { chance } from './chance.mjs';
import { firstDay, rate } from './lists.mjs';
import { PLACE, way } from './roads.mjs';

const places = firstDay('places');
const [EATS, PULLER_EATS, LOAD, CART_KM] = [rate('Food of one person'), rate('Food of a person who pulls a cart'), rate('Load of a cart'), rate('Travel on foot, with or without a cart')];
const STEP = 10;
// The farmers go home for the next harvest. There are two in a year of 400 days, and the war starts after one.
const UNTIL_HARVEST = 180;
// Of 100 people in a full town, about 20 can fight. The other fighters came from the villages, and they eat too.
const OWN_FIGHTERS = 0.2;

const people = ({ fighters }) => Object.values(fighters).reduce((all, n) => all + n, 0);

// Carts must bring food to the camp all the time. This is the part of the army that pulls them.
export function supply(km) {
  const days = 2 * km / CART_KM;
  const left = LOAD - PULLER_EATS * days;
  return left <= 0 ? 1 : EATS * days / (EATS * days + left);
}

export function siege(attacker, defender, place, km, luck) {
  const town = places.find((row) => row.place === place);
  const inside = people(defender);
  let outside = people(attacker) * (1 - supply(km));
  const guests = Math.max(0, inside - town.people * OWN_FIGHTERS);
  const store = town.food_store_in_days * town.people / (+town.people + guests);
  // Boats bring fish to a town on stilts, also when an army stands at the shore.
  const closed = PLACE[place].t !== 'stilt';
  const obey = defender.loyalty + defender.hope;
  const end = (how, days) => ({ place, falls: how === 'hunger' || how === 'traitor', how, days, store: Math.round(store), dead: { attacker: Math.round(people(attacker) * (1 - supply(km)) - outside) } });

  for (let days = STEP; ; days += STEP) {
    if (days > UNTIL_HARVEST) return end('harvest', days);
    if (luck.happens(0.03)) outside *= luck.near(0.7, 0.95);
    // With too few people around the walls, food comes in at night.
    if (outside < inside * 0.6) return end('too few', days);
    const eaten = closed ? days / store : 0;
    if (eaten >= 1) return end('hunger', days);
    // Hungry people open a gate earlier when they do not love their ruler.
    if (luck.happens(0.005 * Math.max(0, 16 - obey) * (0.2 + eaten ** 2))) return end('traitor', days);
  }
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const [who, place] = argv.slice(2);
  const { km } = way(who, place);
  const ends = {};
  for (let seed = 1; seed <= 1000; seed++) {
    const { how, days, store } = siege(arrives(who, place, km), defence(place), place, km, chance(seed));
    ends[how] ??= { times: 0, days: 0, store };
    ends[how].times++; ends[how].days += days;
  }
  for (const [how, { times, days, store }] of Object.entries(ends)) console.log(`${how}: ${times} of 1,000, after ${Math.round(days / times)} days. The town has food for ${store} days.`);
}
