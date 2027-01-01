// The state of the people of a town today: seven stats from 1 to 10. Events move them, and a quiet year moves them back.
import { canSpend, spend } from '../war/pay.mjs';
import { firstDay } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';

// The names in the lists of the wiki.
const STATS = {
  trust: 'trust in neighbors', welcome: 'welcome to strangers', defense: 'defense', training: 'war training',
  fame: 'fame', obeys: 'loyalty to their ruler', hope: 'hope',
};
const rows = firstDay('stats-that-are-not-5');
const first = (name, stat) => +(rows.find((row) => row.who === name && row.stat === STATS[stat])?.value ?? 5);

// Rule: towns 5.
export function firstState(name) {
  const state = Object.fromEntries(Object.keys(STATS).map((stat) => [stat, first(name, stat)]));
  // How strong the walls are after all repairs, and how many strangers come because of the roads.
  return { ...state, walls: state.defense, open: state.welcome };
}

// The state of all towns and orders, for the scripts of war.
const named = new WeakMap();
export function today({ lands, orders }) {
  let towns = named.get(lands);
  if (towns?.many !== lands.length) named.set(lands, towns = { many: lands.length, all: Object.fromEntries(lands.map((one) => [one.name, one])) });
  if (!orders) return towns.all;
  // Built again only when the orders are not the same: a copy of all towns for each question costs much time.
  const all = Object.values(orders.all), known = towns.withOrders;
  if (known?.orders.length !== all.length || all.some((one, i) => one !== known.orders[i])) towns.withOrders = { orders: all, all: { ...towns.all, ...Object.fromEntries(all.map((one) => [one.name, one])) } };
  return towns.withOrders.all;
}

const [WINS, LOSES] = [{ fame: 1, hope: 0.3, training: 0.5, trust: -0.3 }, { fame: -0.5, hope: -0.7, training: 0.5, trust: -0.5 }];
const NEAR_A_BEAST = 1500;
const all = (names, moves) => names.map((name) => [name, moves]);

// Who won, who lost, and which town stood behind its walls.
function fightIn({ what, land, other, who, won, lords, place, how, town, villages, against = {} }) {
  const sides = (one, two) => (won ? [one, two] : [two, one]);
  const side = (name) => [name, ...Object.keys(against).filter((one) => against[one].friend === name)];
  if (what === 'attack') return { sides: sides(side(who), side(land)), walls: town || !villages ? land : null };
  if (what === 'a realm grows') return ['opens', 'bread'].includes(how) ? null : { sides: sides([land], [other]), walls: other };
  if (what === 'the others unite') return { sides: sides(lords, [land]), walls: place };
  if (what === 'an order takes a town' || what === 'the realm of the knights attacks') return { sides: sides([land], [other]), walls: other };
  if (what === 'brigands attack a town') return { sides: sides([], [land]), walls: land };
  return null;
}

// What an event changes for whom.
// Rule: towns 6.
const MOVES = {
  'a pact': ({ land, other }) => all([land, other], { trust: 0.3 }),
  hunger: ({ land, miss, to, leave }, { many }) => [[land, { hope: -0.3 - 2 * miss }], ...(to ? [[to, { welcome: -0.4 * more(leave / many(to), 0.01) }]] : [])],
  shares: ({ land, to }) => [[land, { trust: 0.2 }], [to, { trust: 0.4 }]],
  keeps: ({ to }) => [[to, { trust: -0.2 }]],
  'a marriage': ({ land, other, peace }) => (peace ? all([land, other], { trust: 0.5 }) : []),
  'letters become a peace': ({ land, other }) => all([land, other], { trust: 1, hope: 0.5 }),
  'a peace at Selmarc': ({ land, other, signs }) => (signs ? all([land, other], { trust: 1, hope: 0.5 }) : []),
  raid: ({ land }) => [[land, { welcome: -0.2 }]],
  'brigands rob villages': ({ land, won }) => (won ? [[land, { welcome: -0.3, hope: -0.2 }]] : []),
  'a great sickness': ({ region }, { inRegion }) => all(inRegion(region), { welcome: -1, hope: -0.7 }),
  'a beast walks': ({ place }, { towns, far }) => towns.map((name) => [name, { hope: -1.5 * less(far(place, name), NEAR_A_BEAST, 8) }]),
  'the Tremor walks': ({ land, other, between }) => all([land, other, ...between], { hope: -1.5 }),
  'a crown': ({ land }) => [[land, { fame: 2 }]],
  'somebody makes one thing': ({ land }) => [[land, { fame: 1, hope: 0.5 }]],
  'towns leave a realm': ({ towns }) => all(towns, { hope: 0.7 }),
  'towns are free again': ({ towns }) => all(towns, { hope: 0.7 }),
};

const limit = (n) => Math.min(10, Math.max(1, n));
// The people build higher walls after an attack. The higher they are, the less a new row of stones adds.
const HIGHER = 0.5, HIGH = 9, BROKEN = 1;
// One more point of walls, in grams of Astrel.
const WALL = 5000;

// Events of one year.
function events(lands, news) {
  const town = Object.fromEntries(lands.map((land) => [land.name, land]));
  const about = {
    many: (name) => town[name]?.people ?? Infinity,
    inRegion: (region) => lands.filter((land) => land.region === region).map(({ name }) => name),
    towns: lands.filter(({ ruler }) => ruler).map(({ name }) => name),
    far: (one, two) => way(one, two)?.km ?? Infinity,
  };
  const move = ([name, moves]) => { const land = town[name]; if (land?.ruler) for (const [stat, by] of Object.entries(moves)) land[stat] = limit(land[stat] + by); };
  for (const event of news) {
    (MOVES[event.what]?.(event, about) ?? []).forEach(move);
    // Everybody hears who broke the promise of a duel.
    if (event.broke) move([event.broke, { fame: -1, trust: -0.5 }]);
    for (const { name, to } of event.broken ?? []) { move([name, { fame: -1, trust: -0.5 }]); move([to, { trust: -0.5 }]); }
    const fight = fightIn(event);
    if (!fight) continue;
    const [winners, losers] = fight.sides;
    [...all(winners, WINS), ...all(losers, LOSES), [fight.walls, { defense: -BROKEN }]].forEach(move);
    const attacked = town[fight.walls];
    // A new row of stones costs coins of the ruler, and a poor ruler builds less.
      if (attacked?.ruler) {
        const higher = HIGHER * less(attacked.walls, HIGH, 16), grams = Math.min(WALL * higher, canSpend(attacked));
        spend(attacked, grams);
        attacked.walls = limit(attacked.walls + grams / WALL);
      }
  }
  return new Set(news.flatMap((event) => fightIn(event)?.sides.flat() ?? []));
}

const towards = (now, goal, step) => (now < goal ? Math.min(goal, now + step) : Math.max(goal, now - step));
const REPAIRS = 0.2, FALLS_DOWN = 0.1, FORGETS = 0.05, HOPES = 0.15, HOPEFUL = 6, NO_PRACTICE = 0.1, STILL_KNOWS = 4, OPENS = 0.1;

// People without linen and oil lose hope, and so do people of Molpane without the feast bread.
const NO_LINEN = 1.5, NO_FEAST = 1.5;

// A year without a war and without hunger.
// Rules: towns 7, trade 16.
function quiet(land, fought, molpane) {
  const { hungry } = land;
  // Only people with bread repair a wall.
  land.defense = hungry ? limit(land.defense - FALLS_DOWN) : towards(land.defense, land.walls, REPAIRS);
  for (const stat of ['trust', 'fame']) land[stat] = towards(land[stat], 5, FORGETS);
  land.welcome = towards(land.welcome, land.open, OPENS);
  if (fought) return;
  if (land.training > STILL_KNOWS) land.training = Math.max(STILL_KNOWS, land.training - NO_PRACTICE);
  const rest = HOPEFUL - NO_LINEN * (land.lack?.linen_and_oil ?? 0) - NO_FEAST * molpane * (land.lack?.feast ?? 0);
  if (!hungry && land.hope < rest) land.hope = Math.min(rest, land.hope + HOPES);
  else if (rest < HOPEFUL && land.hope > rest) land.hope = Math.max(rest, land.hope - HOPES);
}

export function stateYear({ lands, news, faith }) {
  const fought = events(lands, news);
  for (const land of lands) if (land.ruler) quiet(land, fought.has(land.name), faith?.shares[land.name]?.Molpane ?? 0);
}

// How many of the hungry can stay. Below this, the gate is nearly closed for them.
const CLOSED = 2;
// Rule: towns 8.
export const letsIn = ({ welcome = 5 }) => welcome / 5 * more(welcome, CLOSED, 8);
// People without hope become bandits sooner. A famous town is attacked less often, and more towns open the gate to its ruler.
export const despair = ({ hope = 5 }) => 1.5 - 0.1 * hope;
export const dares = ({ fame }) => 1.4 - 0.08 * fame;
export const bows = ({ fame }) => 0.6 + 0.08 * fame;
