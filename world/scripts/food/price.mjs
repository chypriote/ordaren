// Decides what bread costs in each town, and to which towns each city sends its carts of grain.
// 1 is the price of a cart at the gate of a farm city with a full store. No rule here knows a coin.
import { LOAD, PULLER_EATS } from './village.mjs';
import { onWater } from './mere.mjs';
import { FOOT, NEWS, way } from '../shared/roads.mjs';
import { RULE } from '../shared/lists.mjs';
import { more } from '../shared/scales.mjs';

const HALF_YEAR = RULE.daysInAYear / 2;
const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);

// The traders of the crevices wait at these two ends of the roads.
const ENDS = ['Rocaud', 'Salpian'];
const spots = (name) => (name === 'the crevices' ? ENDS : [name]);
const known = new Map();
const km = (one, two) => {
  let of = known.get(one);
  if (!of) known.set(one, of = new Map());
  let far = of.get(two);
  if (far === undefined) of.set(two, far = Math.min(...spots(one).flatMap((from) => spots(two).map((to) => way(from, to).km))));
  return far;
};

// What 1,000 km add to the price: the food, the pay and the tolls of the people who pull the cart.
const WAY = 0.8;
// A town that grows all its food pays this part of the way less, while its store is full.
const OWN_FIELDS = 0.6;
// Below this part of a full store, people begin to fear, and an empty store makes the price so much higher. When food is missing, the
// price goes up with each part of it.
const FEAR = 0.5, EMPTY = 1.5, MISSING = 10;

const isOpen = ({ city, hungry }) => city && !hungry;
const filled = ({ full }, has) => Math.min(1, Math.max(0, has) / full / FEAR);

// The price in each town. "has" gives the tons that are there until the next harvest. Below 0, so many tons are missing.
// The farm cities sell for the price at their gate. Every other city sells for its own price, so it adds the way that its grain came.
// Rule: food 27.
export function prices(lands, eats, has = ({ store }) => store) {
  const open = lands.filter((land) => isOpen(land) && has(land) >= 0), farms = open.filter(({ sells }) => sells);
  const price = (land, gates) => {
    const { name } = land, own = has(land), needs = eats(land), full = filled(land, own);
    // The cheapest city that still sells, with the way from it.
    const way = Math.min(...gates.map(([city, asks]) => (city === name ? Infinity : asks - 1 + WAY * km(name, city) / 1000)));
    const pays = 1 - OWN_FIELDS * Math.min(1, land.fields / 2 / needs) * full;
    return +((1 + (farms.includes(land) || way === Infinity ? 0 : way * pays) + EMPTY * (1 - full)) * (1 + MISSING * Math.max(0, -own) / needs)).toFixed(5);
  };
  // In a year when no farm city sells, the grain still comes from there first.
  const gates = (farms.length ? farms : lands.filter(({ sells }) => sells)).map((land) => [land.name, price(land, [])]);
  const cities = open.filter(({ sells }) => !sells).map((land) => [land.name, price(land, gates)]);
  return new Map(lands.map((land) => [land.name, price(land, [...gates, ...cities])]));
}

// How dear bread is for a person at the Mere who buys grain from far away, compared with the first day.
export const atTheMere = ({ lands }) => { const mere = lands.filter(({ region, buys }) => region === 'Tranelle' && buys); return sum(mere, ({ people, price, usual }) => people * price / usual) / sum(mere, ({ people }) => people); };

// Traders like a near town and a dear one.
const NEARER = 3, DEARER = 2;
const likes = (seller, buyer, dear) => dear ** DEARER / Math.max(100, km(seller.name, buyer.name)) ** NEARER;
// How much each buyer of a normal year draws the carts, so that each one gets on the first day what the lists say.
const ROUNDS = 200;
export function firstTies(lands) {
  const sellers = lands.filter(({ sells }) => sells), buyers = lands.filter(({ buys }) => buys);
  const lost = sum(buyers, ({ buys }) => buys) / sum(sellers, ({ sells }) => sells);
  for (const buyer of buyers) buyer.draws = 1;
  for (let i = 0; i < ROUNDS; i++) {
    const got = new Map(buyers.map((buyer) => [buyer, 0]));
    for (const seller of sellers) {
      const wants = buyers.map((buyer) => buyer.buys * buyer.draws * likes(seller, buyer, 1)), all = sum(wants, Number);
      buyers.forEach((buyer, k) => got.set(buyer, got.get(buyer) + seller.sells * lost * wants[k] / all));
    }
    for (const buyer of buyers) buyer.draws *= buyer.buys / got.get(buyer);
  }
  // A hungry town draws like a usual buyer.
  const middle = Math.exp(sum(buyers, ({ draws, buys }) => buys * Math.log(draws)) / sum(buyers, ({ buys }) => buys));
  for (const buyer of buyers) buyer.draws = +(buyer.draws / middle).toFixed(5);
  return lands;
}

// The days until the first carts come: the news walks to the city, and the carts walk back.
export const waits = (seller, buyer) => km(seller, buyer) * (1 / NEWS + 1 / FOOT);
// The part of a load that arrives. The people who pull the cart eat the rest.
const uneaten = (seller, buyer) => Math.max(0, 1 - km(seller, buyer) / FOOT * PULLER_EATS / LOAD);

// Any city keeps this part of a full store for itself. It loads more of the rest when the gain is higher than this.
const KEEPS = 0.5, GAIN = 1;
const spare = ({ store, full }) => Math.max(0, store - KEEPS * full);

// Where the carts of this half year go. "sends" are the tons on the usual carts of each city, "lacks" the tons that a land does not have
// without any cart, "room" the tons that its store can take, and "price" what bread costs before the carts come.
// It gives the tons that come to each land now and after the next harvest, the tons that a city takes from its store (below 0 when
// nobody wants its carts, and they stay at home), how dear bread
// is for the buyers of each city, compared with a year of full stores, and the part of the usual
// grain that arrives at the usual buyers.
// Rules: food 28, food 29.
export function carts(lands, { sends, lacks, room, eats, price, passes = 1, closed = false }) {
  const usual = lands.filter(({ buys }) => buys);
  const lost = sum(usual, ({ buys }) => buys) / sum(lands, ({ sells }) => sells);
  const now = new Map(), later = new Map(), loads = new Map(), sold = new Map();
  const add = (map, land, tons) => map.set(land, (map.get(land) ?? 0) + tons);
  const dear = (land) => price.get(land.name) / land.usual;
  const left = new Map(lands.map((land) => [land, lacks.get(land) ?? 0]));
  // Carts to a hungry town. It gives the tons that leave the city. A town with an empty store waits for the carts, so late ones help less.
  const send = (city, land, tons) => {
    const part = uneaten(city.name, land.name), days = waits(city.name, land.name), soon = days <= HALF_YEAR;
    const comes = Math.min(tons * part, left.get(land), soon ? eats(land) * (1 - days / HALF_YEAR) : Infinity);
    if (comes <= 0) return 0;
    left.set(land, left.get(land) - comes);
    add(soon ? now : later, land, comes);
    return comes / part;
  };
  const takes = new Map(usual.map((land) => [land, Math.max(land.buys / 2, room(land))]));
  // The usual carts first. A hungry town that is near and dear takes some of them from the usual buyers.
  for (const [city, tons] of sends) {
    if (!tons) continue;
    const to = usual.map((land) => [land, closed && onWater(land.name) ? 0 : land.buys / 2 * land.draws * likes(city, land, dear(land))]);
    const calls = lands.filter((land) => !land.buys && land !== city && left.get(land) > 0).map((land) => [land, left.get(land) * likes(city, land, dear(land))]);
    const others = sum(to, ([, much]) => much), all = others + sum(calls, ([, much]) => much);
    let rest = tons, worth = 0;
    for (const [land, much] of calls) {
      const gone = send(city, land, tons * much / all);
      rest -= gone;
      worth += gone * dear(land);
    }
    let home = rest;
    for (const [land, much] of others ? to : []) {
      const part = rest * much / others, comes = Math.min(part * lost * passes, takes.get(land)), gone = passes ? comes / lost / passes : part;
      takes.set(land, takes.get(land) - comes);
      add(now, land, comes);
      home -= gone;
      worth += gone * dear(land);
    }
    add(loads, city, -home);
    if (home < tons) sold.set(city, +(worth / (tons - home)).toFixed(5));
  }
  const arrives = sum(usual, (land) => now.get(land) ?? 0) / sum(usual, ({ buys }) => buys / 2);
  for (const land of usual) left.set(land, Math.max(0, left.get(land) - (now.get(land) ?? 0)));
  // Then any city can load more carts from its store, for a town where the grain is worth more than at home and on the way.
  const offers = lands.filter((land) => left.get(land) > 0 && !(closed && onWater(land.name))).flatMap((land) => lands.filter((city) => isOpen(city) && city !== land && !lacks.get(city))
    .map((city) => ({ city, land, gain: price.get(land.name) - price.get(city.name) - WAY * km(city.name, land.name) / 1000 }))).filter(({ gain }) => gain > 0).sort((one, two) => two.gain - one.gain);
  for (const { city, land, gain } of offers) {
    const has = spare(city) - (loads.get(city) ?? 0);
    if (has > 0 && left.get(land) > 0) add(loads, city, send(city, land, has * more(gain, GAIN)));
  }
  return { now, later, loads, sold, arrives };
}
