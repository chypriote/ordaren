// Decides when several orders stand together: they raise the tolls on the same day, the lords unite against them,
// and sometimes the orders found a realm of their own.
import { wins } from './lost.mjs';
import { placeName, withChance } from '../../../names/names.mjs';
import { defence, join, march, protectorOf } from '../war/army.mjs';
import { battle, compare } from '../war/battle.mjs';
import { coalition } from '../realms/coalition.mjs';
import { feel, quarrel } from '../food/hunger.mjs';
import { push } from '../century/story.mjs';
import { side } from './knights.mjs';
import { firstDay } from '../shared/lists.mjs';
import { isAlive, wantsMore } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { dies } from '../people/seats.mjs';
import { leaderOf, marchOf, seatOfOrder } from './splits.mjs';
import { rate as rateAim, towns } from '../war/target.mjs';
import { rule } from '../war/war.mjs';
import { today } from '../towns/state.mjs';

const places = firstDay('places');
const peopleOf = (town) => +places.find(({ place }) => place === town).people;
const km = (one, two) => way(one, two)?.km ?? Infinity;
const inReach = (name) => PLACE[name].t !== 'stilt' && !PLACE[name].k.includes('on an island');

const NOT_BEFORE = 15, FORMS = 0.0085, FORGET = 40, FRIENDS = 5, FEW = 2.5, TRUSTS_NOBODY = 0.6;
const HIGH_TOLL = 2.5, USUAL_TOLL = 1;
// Some traders do not pay so much, and stay at home.
const STAYS_AT_HOME = 0.3;
const UNITE = 0.12, FAR_LORD = 3500, DARE = 0.8;
const AGREE = 0.08, FALLS_OUT = 0.03, FOUNDS = 0.2, AFTER_A_WON_WAR = 0.6;
const INVADES = 0.35, FAR = 2500, STRONG_ENOUGH = 0.75;
// This realm can pay more soldiers than one order.
const SOLDIERS = 2;

// All knights of the members who come to one place. The others stay at home and guard the roads.
export function together(food, { members, name }, place, share, atHome = false) {
  return join(name, members.map((order) => (atHome && seatOfOrder(food, order) === place ? side(food, order, { share: 0.9, walls: 'home', farmers: true }) : side(food, order, { share, km: Math.min(3000, km(seatOfOrder(food, order), place)) }))));
}

// Takes the dead out of the orders, each one by its number. "winner" is the order or town that takes the swords of the dead.
export function losses(food, { members }, came, end, winner, luck) {
  for (const kind of ['knights', 'soldiers']) {
    const lives = came.fighters[kind] ? end.left.fighters[kind] / came.fighters[kind] : 1;
    for (const order of members.map((name) => food.orders.all[name])) {
      const what = kind === 'knights' ? 'knights' : 'foot';
      order[what] = Math.round(order[what] * (0.4 + 0.6 * lives));
    }
  }
  for (const { id, name } of came.bearers) {
    const one = food.folk.all[id];
    if (!end.fallen.includes(name) || !isAlive(one)) continue;
    if (winner) wins(food, one, winner, luck.at('sword', id));
    dies(food.folk, one, 'a battle');
  }
}

// Rule: orders 20.
function begins(food, luck, tell) {
  const { orders, lands, year } = food;
  // After a league, nobody trusts the next one for a generation.
  const forgets = orders.leagueEnded ? more(year - orders.leagueEnded, FORGET, 8) : 1;
  // Quiet years do not bring the trust back sooner.
  const pressure = 1 + (push(food, 'the league') - 1) * forgets;
  const all = Object.values(orders.all).filter(({ name, two }) => !two && isAlive(leaderOf(food, name)));
  const first = all.find(({ name }) => luck.happens(FORMS * forgets * pressure * wantsMore(leaderOf(food, name))));
  if (!first) return;
  const leader = leaderOf(food, first.name);
  const joins = all.filter((one) => one === first || luck.happens(((one.poor ? 0.6 : 0.3) + 0.03 * leader.cleverness) * (TRUSTS_NOBODY + 0.1 * one.trust) * less(quarrel(food, first.name, one.name), FRIENDS, 8)));
  if (joins.length < 2 || !luck.happens(more(joins.length, FEW, 10))) return;
  const members = joins.map(({ name }) => name);
  // They choose the town whose ruler makes most trouble for them.
  const against = luck.pick(lands.filter(({ ruler, buys, name }) => ruler?.id && buys && inReach(name)), ({ ruler, name }) => less(Math.min(...members.map((order) => km(seatOfOrder(food, order), name))), FAR_LORD, 8) * (ruler.ambition + 2 * Math.max(...members.map((order) => quarrel(food, order, name)))));
  if (!against) return;
  orders.league = { name: 'the league of the orders', members, since: year, first: first.name, who: leader.id, against: against.name, wars: 0, towns: [], realm: null };
  tell({ what: 'the orders make a league', land: first.name, members, who: leader.id, other: against.name });
}

function ends(food, how, tell) {
  const { orders, lands, year } = food;
  const { league } = orders;
  for (const { town } of league.towns) {
    const land = lands.find(({ name }) => name === town);
    if (land?.holder === league.name) land.holder = null;
  }
  for (const one of food.roads) if (league.members.some((name) => one.holds[name])) one.toll = how === 'beaten' ? 0.8 : USUAL_TOLL;
  if (how === 'a quarrel') league.members.forEach((name, i) => feel(food, name, league.members[(i + 1) % league.members.length], 2));
  tell({ what: 'the league ends', land: league.first, members: league.members, how, years: year - (league.founded ?? league.since), realm: league.realm, towns: league.towns.map(({ town }) => town) });
  orders.league = null;
  orders.leagueEnded = year;
}

// A realm gets a new name, with the old words and the accent of the place where it begins.
export function nameOfRealm({ orders: { realms } }, place, luck) {
  let name;
  do ({ name } = withChance(luck.next, () => placeName({ place, people: 'ondavan' }))); while (PLACE[name] || realms.includes(name));
  realms.push(name);
  return name;
}

// Rule: orders 21.
function founds(food, luck, tell) {
  const { league } = food.orders;
  const place = seatOfOrder(food, league.first);
  const name = nameOfRealm(food, place, luck);
  Object.assign(league, { realm: name, name, founded: food.year });
  for (const order of league.members.map((name) => food.orders.all[name])) order.foot = Math.max(order.foot, Math.round(order.knights * SOLDIERS));
  tell({ what: 'the knights found a realm', land: league.first, realm: name, place, members: league.members, who: league.who, wars: league.wars, many: league.members.reduce((all, name) => all + food.orders.all[name].foot, 0) });
}

// The lords go together to the stronghold of the order that leads. Each war makes their will weaker.
// Rule: orders 20.
function lordsUnite(food, luck, tell) {
  const { orders, lands, year } = food;
  const { league } = orders;
  const place = seatOfOrder(food, league.first);
  const near = lands.filter(({ ruler, name, holder }) => ruler && !holder && inReach(name) && luck.at(year, 'comes so far', name).happens(less(km(place, name), FAR_LORD, 8))).map(({ name }) => name);
  const { members, army: whole } = coalition(near, place, place, { wars: league.wars, years: year - league.since, luck: luck.at(year, 'comes') });
  if (!whole) return null;
  const comes = { ...whole, name: 'the lords' };
  const waits = together(food, league, place, 0.35, true);
  if (!luck.happens(more(compare(comes, waits), DARE, 10))) return null;
  const came = members.filter((one) => one.comes).map(({ lord }) => lord);
  const armies = [...march(place, ...came), ...marchOf(food, place, ...league.members.filter((name) => seatOfOrder(food, name) !== place))];
  const fight = battle(comes, waits, luck);
  league.wars++;
  league.rest = year + 3;
  losses(food, league, waits, fight.sides[1], fight.winner === 'the lords' ? came[0] : null, luck);
  for (const lord of came) lands.find(({ name }) => name === lord).people -= Math.round(fight.sides[0].dead / came.length);
  const won = fight.winner === 'the lords';
  tell({ what: 'the lords unite', armies, land: league.first, members: league.members, lords: came, place, won, realm: league.realm, dead: fight.sides[0].dead + fight.sides[1].dead });
  return won;
}

// The realm wants bread and more land. It takes the easiest town first.
// Rule: orders 21.
function invades(food, luck, tell) {
  const { orders, lands, year } = food;
  const { league } = orders;
  const seats = league.members.map((name) => seatOfOrder(food, name));
  const held = [...league.towns.map(({ town }) => town), ...Object.values(orders.all).flatMap((one) => [...one.posts, ...one.towns.map(({ town }) => town)])];
  const aims = lands.map(({ name }) => name).filter((town) => towns.includes(town) && inReach(town) && !held.includes(town) && !protectorOf(town, today(food))).map((town) => {
    const far = Math.min(...seats.map((seat) => km(seat, town)));
    const near = less(far, FAR, 8);
    if (near < 0.01) return null;
    const ratio = compare(together(food, league, town, 0.7), defence(town, today(food)));
    // A large town feeds more knights.
    const aim = rateAim({ town, km: far, ratio, hate: town === league.against ? 8 : 0, onTheWay: [] });
    return { ...aim, wish: aim.wish * Math.sqrt(peopleOf(town)), goes: near * more(ratio, STRONG_ENOUGH, 10) };
  }).filter(Boolean);
  if (!aims.length) return;
  const aim = luck.pick(aims, ({ wish, goes }) => goes * wish ** 2);
  if (!luck.happens(aim.goes)) return;
  const comes = together(food, league, aim.town, 0.7);
  const armies = marchOf(food, aim.town, ...league.members);
  const fight = battle(comes, defence(aim.town, today(food)), luck);
  losses(food, league, comes, fight.sides[0], fight.winner === league.name ? null : aim.town, luck);
  const won = fight.winner === league.name;
  const land = lands.find(({ name }) => name === aim.town);
  if (land) land.people -= fight.sides[1].dead;
  if (won) {
    const until = year + rule(aim, aim.km, luck).years;
    league.towns.push({ town: aim.town, until });
    if (land) Object.assign(land, { holder: league.name, until, obeys: 3 });
  }
  tell({ what: 'the realm of the knights attacks', armies, land: league.name, other: aim.town, won, dead: fight.sides[0].dead + fight.sides[1].dead, first: !league.attacked, who: league.who });
  league.attacked = true;
}

export function league(food, luck, tell) {
  const { orders, folk, year } = food;
  if (!orders.league) return void (year >= NOT_BEFORE && !orders.closed && begins(food, luck, tell));
  const { league: now } = orders;
  now.members = now.members.filter((name) => orders.all[name]);
  if (now.members.length < 2) return ends(food, 'a quarrel', tell);
  if (!orders.all[now.first]) now.first = now.members[0];
  // A new leader needs the trust of all the others.
  if (!isAlive(folk.all[now.who])) {
    const next = leaderOf(food, now.first);
    if (!isAlive(next)) return;
    now.who = next.id;
    if (luck.happens(0.15)) return ends(food, 'a quarrel', tell);
  }
  const ours = food.roads.filter((one) => !one.house && now.members.some((name) => one.holds[name]));
  for (const one of ours) one.toll = HIGH_TOLL;
  // They act together now, and not one against the other.
  for (const name of now.members) orders.all[name].tired = Math.max(orders.all[name].tired, year + 1);
  const grain = (list) => list.reduce((all, one) => all + (one.grain ?? 0), 0);
  food.passes *= 1 - STAYS_AT_HOME * grain(ours) / grain(food.roads);
  const free = now.towns.filter(({ until }) => year >= until);
  now.towns = now.towns.filter((one) => !free.includes(one));
  for (const { town } of free) { const land = food.lands.find(({ name }) => name === town); if (land?.holder === now.name) land.holder = null; }
  if (free.length) tell({ what: 'towns are free again', land: now.name, towns: free.map(({ town }) => town), realm: now.name });
  if (year - now.since < 2) return;

  const hungry = food.lands.filter((land) => land.region === 'Tranelle' && land.hungry).length;
  if (year >= (now.rest ?? 0) && luck.happens(UNITE + 0.04 * hungry + 0.1 * now.towns.length)) {
    const won = lordsUnite(food, luck, tell);
    if (won) return ends(food, 'beaten', tell);
    if (won === false && !now.realm && luck.happens(AFTER_A_WON_WAR)) return founds(food, luck, tell);
  }
  if (luck.happens(FALLS_OUT * (now.realm ? 0.5 : 1) * now.members.length / 3)) return ends(food, 'a quarrel', tell);
  if (!now.realm) {
    if (luck.happens(AGREE)) return ends(food, 'a promise', tell);
    // The pressure of quiet years helps a realm of the knights only half as much as it helps other steps.
    if (luck.happens(FOUNDS * (1 + push(food, 'the league')) / 2)) founds(food, luck, tell);
  } else if (luck.happens(INVADES)) invades(food, luck, tell);
}
