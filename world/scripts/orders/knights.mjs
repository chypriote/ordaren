// The knights of an order as an army, and what a fight costs the order.
import { pullers } from '../war/army.mjs';
import { battle } from '../war/battle.mjs';
import { firstDay, rate } from '../shared/lists.mjs';
import { isAlive } from '../people/people.mjs';
import { dies } from '../people/seats.mjs';

const MARCH = rate('Army on the march');
const stats = firstDay('stats-that-are-not-5');
const statOf = (name, stat) => +(stats.find((row) => row.who === name && row.stat === stat)?.value ?? 5);
const places = firstDay('places');

// A part of an order that goes to a fight. At home, or for a town, the people of the stronghold come too.
export function side(food, name, { share = 1, km = 0, walls = 0, farmers = false } = {}) {
  const { folk, orders } = food;
  const order = orders.all[name];
  const seat = folk.seats.find(({ title }) => title === `Leader of ${name}`);
  const all = Object.values(folk.all).filter((one) => isAlive(one) && one.sword && one.order === name);
  const bearers = all.sort((one, two) => two.training - one.training).slice(0, Math.max(1, Math.round(all.length * share)))
    .map(({ id, name: called, courage, cleverness, strength, loyalty, training, sword }) => ({ id, name: called, courage, cleverness, strength, loyalty, training, sword }));
  const days = km / MARCH;
  const pull = km ? pullers(days) : 0;
  const home = places.find(({ place }) => place === seat.place);
  const walk = (n) => Math.round(n * (1 - pull));
  const fighters = {
    farmers: farmers || walls ? walk(home ? home.fighters_in_a_war - home.always_ready : 0) : 0,
    soldiers: walk(order.foot * share), knights: walk(Math.max(0, order.knights - all.length) * share), swords: bearers.length,
  };
  const everybody = Object.values(fighters).reduce((sum, n) => sum + n, 0);
  return { name, fighters, days, carts: Math.round(everybody * pull), bearers, leader: isAlive(folk.all[seat.holder]) ? folk.all[seat.holder] : null, training: statOf(name, 'war training'), loyalty: statOf(name, 'loyalty to their ruler'), hope: statOf(name, 'hope'), walls };
}

// Lets two sides of orders or towns fight, and takes the dead out of the orders. The winner can take the swords of the dead.
export function fights(food, comes, waits, luck) {
  const fight = battle(comes, waits, luck);
  const dead = {};
  for (const [side, end] of [[comes, fight.sides[0]], [waits, fight.sides[1]]]) {
    dead[side.name] = end.dead;
    const order = food.orders.all[side.name];
    if (!order) continue;
    const fell = (kind) => side.fighters[kind] - (end.left.fighters[kind] ?? 0);
    order.knights -= fell('knights') + fell('swords');
    order.foot -= Math.min(order.foot, fell('soldiers'));
    for (const { id, name } of [...side.bearers, ...(side.leader ? [side.leader] : [])]) {
      const one = food.folk.all[id];
      if (!end.fallen.includes(name) || !isAlive(one)) continue;
      // The last sword of an order stays in it.
      const last = !Object.values(food.folk.all).some((other) => other !== one && isAlive(other) && other.sword && other.order === side.name);
      if (food.orders.all[fight.winner] && !last && luck.happens(0.5)) one.order = fight.winner;
      dies(food.folk, one, 'a battle');
    }
  }
  return { won: fight.winner === comes.name, dead };
}
