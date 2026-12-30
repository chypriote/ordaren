// The state of an order today: the same seven stats from 1 to 10 as a town has. Events move them, and quiet years move them back.
import { firstState } from '../towns/state.mjs';

const limit = (n) => Math.min(10, Math.max(1, n));

// "known" is the fame that an order has without news: from its roads and its swords. Young people came for the fame of the first day, so "usualFame" brings the usual number of them.
// "practice" is how often its roads make the knights fight.
// Rule: orders 23.
export function firstOrderState(name) {
  const state = firstState(name);
  return { ...state, known: state.fame, usualFame: state.fame, practice: state.training };
}
// Who breaks away believes in the new leader. Everybody knows the knights, but nobody knows the new name.
export const newOrderState = (old) => ({ ...old, obeys: 8, hope: 7, trust: limit(old.trust - 1), fame: 4, known: 5, usualFame: 5 });

// A thing that everybody tells about. "stays" is the part that people still tell after a generation.
export function famous(order, by, stays = 0) {
  order.fame = limit(order.fame + by);
  order.known = limit(order.known + stays);
}

const WINS = { fame: 0.5, hope: 0.7, training: 0.5, obeys: 0.2 }, LOSES = { fame: -0.5, hope: -0.9, training: 0.5, obeys: -0.4, trust: -0.3 };
const SMALL = 0.3;
const all = (names, moves) => names.map((name) => [name, moves]);
const times = (moves, by) => Object.fromEntries(Object.entries(moves).map(([stat, n]) => [stat, n * by]));
const fight = (winner, loser, by = 1) => [...all([winner].flat(), times(WINS, by)), ...all([loser].flat(), times(LOSES, by))];
const sides = ({ won, land, other }, by) => (won ? fight(land, other ?? [], by) : fight(other ?? [], land, by));

// What an event changes for which order.
// Rule: orders 24.
const MOVES = {
  'an order takes a road': (one) => (one.empty ? [] : sides(one, SMALL)),
  'two orders fight': ({ winner, beaten }) => fight(winner, beaten),
  'an order takes a town': (one) => sides(one),
  'an order hunts brigands': (one) => sides({ ...one, other: null }, SMALL),
  'a war between brothers': (one) => [...sides(one), [one.other, { defense: -1 }]],
  'a ruler takes a pass': ({ won, orders, towns }) => (won ? fight(towns, orders) : fight(orders, towns)),
  'the orders punish one of them': (one) => [...(one.won ? fight(one.members, one.other) : fight(one.other, one.members)), ...(one.won ? [[one.other, { defense: -1, trust: -1 }]] : [])],
  'the orders hunt together': ({ won, members }) => (won ? fight(members, []) : fight([], members)),
  'the lords unite': ({ won, members, land, lords }) => [...(won ? fight(lords, members) : fight(members, lords)), [land, { defense: -1 }]],
  'an order breaks': ({ from }) => all(from, { hope: -1, obeys: -1, trust: -0.5 }),
  'a plot is found': ({ from }) => all(from, { obeys: -0.5, trust: -0.3 }),
  'two leaders': ({ land }) => [[land, { obeys: -1.5, hope: -0.5 }]],
  'one leader again': ({ land }) => [[land, { obeys: 1, hope: 0.5 }]],
  'knights leave': ({ land, other }) => [[land, { obeys: -1, hope: -0.5 }], [other, { trust: -0.5 }]],
  'an order breaks a road': ({ seen, other }) => (seen ? [[other, { trust: -1 }]] : []),
  'foot soldiers': ({ land }) => [[land, { obeys: -0.5 }]],
  'the tradition is broken': ({ land }) => [[land, { obeys: -0.5 }]],
  'a new way': ({ land, fails }) => [[land, { hope: fails ? -0.5 : 1 }]],
  'a stranger joins': ({ land, stays }) => [[land, { welcome: stays ? 1.5 : -1.5 }]],
  'who the first knights were': ({ land, kneels }) => [[land, { welcome: kneels ? 2 : -1 }]],
  'an order is taken in': ({ land }) => [[land, { welcome: 0.5 }]],
  'the orders make a league': ({ members }) => all(members, { trust: 0.7, hope: 0.3 }),
  'the league ends': ({ how, members }) => all(members, { 'a promise': { trust: 0.7, hope: 0.7, fame: 0.5 }, 'a quarrel': { trust: -1.5 }, beaten: { hope: -1, fame: -0.5 } }[how] ?? {}),
  'a new great sword': ({ land }) => [[land, { hope: 1 }]],
  'a beast walks': ({ land }) => [[land, { hope: -2 }]],
  'an order without a home': ({ land }) => [[land, { hope: -1, defense: -2 }]],
};

const FORGETS = 0.05, HOPES = 0.15, HOPEFUL = 6, SUFFERS = 0.3, BLAMES = 0.05, REPAIRS = 0.2, FALLS_DOWN = 0.1;
const back = (order, stat, goal, part) => { order[stat] += (goal - order[stat]) * part; };
// Rules: orders 24, orders 25.
export function orderStates({ orders, news = [] }) {
  for (const event of news) for (const [name, moves] of MOVES[event.what]?.(event) ?? []) {
    const order = orders.all[name];
    if (order) for (const [stat, by] of Object.entries(moves)) order[stat] = limit(order[stat] + by);
  }
  for (const order of Object.values(orders.all)) {
    // Few coins come: the knights eat with the farmers, nobody repairs the walls, and everybody asks where the money goes.
    const missing = order.cost && order.poor ? Math.max(0, 1 - order.income / order.cost) : 0;
    order.hope = missing ? limit(order.hope - SUFFERS * missing) : Math.max(order.hope, Math.min(HOPEFUL, order.hope + HOPES));
    order.obeys = missing ? limit(order.obeys - BLAMES * missing) : order.obeys + (5 - order.obeys) * FORGETS;
    order.defense = missing ? limit(order.defense - FALLS_DOWN) : Math.min(order.walls, order.defense + REPAIRS);
    back(order, 'fame', order.known, FORGETS);
    back(order, 'trust', 5, FORGETS);
    back(order, 'welcome', order.open, FORGETS);
    back(order, 'training', order.practice, FORGETS);
    order.fame = limit(order.fame);
  }
}
