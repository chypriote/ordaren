// Decides what the other orders do after one of them cut a sacred tree: they stand together against it, or they hunt the druids together.
import { battle, compare } from '../war/battle.mjs';
import { bowsOf } from '../forest/forest.mjs';
import { bearersOf, leaderOf, marchOf, seatOfOrder } from '../orders/splits.mjs';
import { push } from '../century/story.mjs';
import { feel, quarrel } from '../food/hunger.mjs';
import { isAlive } from '../people/people.mjs';
import { losses, together } from '../orders/league.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { famous } from '../orders/state.mjs';
import { dies } from '../people/seats.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const ALL = 'the orders';

// How soon they answer. After about ten years, nobody goes to war for a tree.
const ANSWER = 0.35, FORGOTTEN = 10;
// A loyal leader wants to punish, more when there is an old quarrel. An ambitious one wants a sword too, and needs a white stone for it.
const NORMAL = 5, HATED = 5, NO_STONE = 0.2, STAYS_AT_HOME = 25, FEW = 1.8;
const LEAVE = 0.6, SOLDIERS = 2, DARE = 0.8, REST = 8;
// Rules: magic 21, magic 22.
export function treeYear(food, luck, tell, makes) {
  const { magic: { wood }, orders, year } = food, cut = wood?.cut;
  if (!cut || cut.answer || !orders.all[cut.order] || year <= cut.since || !luck.happens(ANSWER * less(year - cut.since, FORGOTTEN) * push(food, 'the tree'))) return;
  const will = Object.values(orders.all).filter(({ name, two }) => name !== cut.order && !two && isAlive(leaderOf(food, name))).map(({ name, white }) => {
    const { loyalty, ambition } = leaderOf(food, name), hates = quarrel(food, name, cut.order) / HATED;
    const wants = { punish: loyalty ** 2 * (0.5 + hates), hunt: ambition ** 2 * (white >= 1 ? 1 : NO_STONE), home: STAYS_AT_HOME };
    return { name, wants, does: luck.pick(Object.keys(wants), (what) => wants[what]) };
  });
  const sides = ['punish', 'hunt'].map((what) => ({ what, members: will.filter(({ does }) => does === what).toSorted((one, two) => two.wants[what] - one.wants[what]).map(({ name }) => name) }));
  const [{ what, members }] = sides.toSorted((one, two) => two.members.length - one.members.length);
  if (members.length < 2 || !luck.happens(more(members.length, FEW))) return;
  // While they wait for each other, they pay soldiers. If they do not dare this year, they are more in the next one.
  for (const order of members.map((name) => orders.all[name])) order.foot = Math.max(order.foot, Math.round(order.knights * SOLDIERS));
  if (what === 'punish') punish(food, members, luck, tell);
  else hunt(food, luck.happens(less(quarrel(food, members[0], cut.order), NORMAL)) ? [...members, cut.order] : members, luck, tell, makes);
}

// They go to the stronghold of the guilty order. When they win, they share its white stones, bring the new sword back to the stump, and swear that nobody cuts a sacred tree again.
// Rule: magic 21.
function punish(food, members, luck, tell) {
  const { folk, forest, magic: { wood }, orders, year } = food, { cut } = wood, guilty = orders.all[cut.order], place = seatOfOrder(food, cut.order);
  const comes = together(food, { members, name: ALL }, place, LEAVE), waits = together(food, { members: [cut.order], name: cut.order }, place, 0.9, true);
  if (!luck.happens(more(compare(comes, waits), DARE, 6))) return;
  const armies = marchOf(food, place, ...members), leader = leaderOf(food, cut.order), first = leaderOf(food, members[0]);
  const fight = battle(comes, waits, luck), won = fight.winner === ALL;
  losses(food, { members }, comes, fight.sides[0], won ? null : cut.order, luck);
  losses(food, { members: [cut.order] }, waits, fight.sides[1], won ? members[0] : null, luck);
  cut.answer = 'punish';
  for (const name of [...members, cut.order]) orders.all[name].tired = Math.max(orders.all[name].tired, year + REST);
  for (const name of members) feel(food, name, cut.order, 3);
  let back = false, killed = false;
  if (won) {
    for (const name of members) orders.all[name].white += guilty.white / members.length;
    guilty.white = 0;
    const one = folk.all[cut.sword];
    // The last sword of an order stays in it.
    back = isAlive(one) && Boolean(one.sword) && one.order === cut.order && bearersOf(food, cut.order).length > 1;
    if (back) { delete one.sword; delete one.is; food.magic.made--; }
    killed = isAlive(leader) && leader.id === cut.by;
    if (killed) dies(folk, leader, 'an execution');
    wood.law = year;
    for (const { name } of forest.groves) for (const member of members) feel(food, member, name, -2);
  } else famous(guilty, 1);
  tell({ what: 'the orders punish one of them', armies, land: members[0], other: cut.order, members, place, grove: cut.grove, who: first.id, holds: killed ? leader.id : undefined, won, back, killed, dead: fight.sides[0].dead + fight.sides[1].dead });
}

// They go to one grove, all on one day. When they win, each order wants the druids for itself.
// Rule: magic 22.
const GRAB = 0.5, STAY_THERE = 0.2, ENVY = 2.5;
function hunt(food, members, luck, tell, makes) {
  const { folk, forest, lands, magic: { wood }, orders, year } = food, { cut } = wood;
  const start = seatOfOrder(food, members[0]), first = leaderOf(food, members[0]);
  const grove = luck.pick(forest.groves.filter(({ name }) => name !== cut.grove), ({ name, people }) => people / km(start, name) ** 2);
  const seat = folk.seats.find((one) => one.grove && one.land === grove.name), druid = folk.all[seat.holder];
  const comes = together(food, { members, name: ALL }, grove.name, LEAVE), waits = bowsOf(food, grove);
  if (!luck.happens(more(compare(comes, waits), DARE, 6))) return;
  const armies = [...marchOf(food, grove.name, ...members), ...forest.groves.filter((one) => one !== grove).map(({ name }) => ({ who: name, from: name, to: grove.name }))];
  const fight = battle(comes, waits, luck), won = fight.winner === ALL;
  losses(food, { members }, comes, fight.sides[0]);
  const all = forest.groves.reduce((sum, { people }) => sum + people, 0);
  for (const one of forest.groves) one.people *= 1 - Math.min(0.5, fight.sides[1].dead / all);
  cut.answer = 'hunt';
  for (const name of members) { orders.all[name].tired = Math.max(orders.all[name].tired, year + REST / 2); for (const one of forest.groves) feel(food, name, one.name, 3); }
  const swords = [];
  if (won) {
    if (isAlive(druid)) dies(folk, druid, 'an execution');
    for (const name of members) if (orders.all[name].white >= 1 && luck.happens(GRAB)) { makes(food, orders.all[name], luck); swords.push(name); }
    for (const [i, one] of members.entries()) for (const two of members.slice(i + 1)) feel(food, one, two, ENVY);
    // The others go to the next groves and to Tagnova, and they do not come back.
    const go = grove.people * (1 - STAY_THERE), near = forest.groves.filter((one) => one !== grove);
    for (const one of near) one.people += go / 2 / near.length;
    lands.find(({ name }) => name === 'Tagnova').people += go / 2;
    grove.people -= go;
    grove.atFirst *= STAY_THERE;
    wood.dead = grove.name;
  }
  tell({ what: 'the orders hunt together', armies, land: members[0], other: grove.name, members, who: first.id, holds: druid?.id, won, swords, dead: fight.sides[0].dead + fight.sides[1].dead });
}
