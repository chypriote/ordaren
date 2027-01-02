// Decides why knights leave their order, where they go, and who hunts them.
import { companyArmy, found } from '../companies/companies.mjs';
import { has } from '../customs/customs.mjs';
import { dies } from '../people/seats.mjs';
import { isAlive, newPerson } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { landIn } from '../shared/lists.mjs';
import { way } from '../shared/roads.mjs';
import { today } from '../towns/state.mjs';
import { defence } from '../war/army.mjs';
import { duel } from '../war/duel.mjs';
import { fights, side } from './knights.mjs';
import { lostSwords, wins } from './lost.mjs';
import { bearersOf, leaderOf, seatOfOrder } from './splits.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const NEAR = 900, LOYAL = 5.5;
const SECRETS = ['a dead sword', 'paid bandits', 'a broken road'];
const isSecret = (why) => SECRETS.includes(why);
// Knights who leave a poor or a dead order, or who are passed over, do not shake the ones who stay.
export const isOrdinary = (why) => ['no pay', 'passed over', 'the order is dead'].includes(why);

// An order is honorable while its leader of today is loyal, and no secret of this leader has come out.
// Rule: orders 33.
export const honorable = (food, order) => {
  const leader = leaderOf(food, order.name);
  return Boolean(leader) && leader.loyalty >= 6 && order.shamed !== leader.id;
};

// A sword bearer leaves much more seldom than a knight without a sword. About one of three of the others has a dead sword.
const BEARER_GOES = 0.15, HAS_A_DEAD_SWORD = 0.3;
// The knight who leads the ones who go. Who leaves over a secret is more often loyal.
function first(food, order, many, why, luck, stats = {}) {
  const secret = isSecret(why);
  const bearers = why === 'passed over' || why === 'the order is dead' ? [] : bearersOf(food, order.name).filter(({ id }) => !food.folk.seats.some(({ holder }) => holder === id));
  if (bearers.length > 1 && luck.happens(BEARER_GOES * Math.min(1, many / Math.max(1, order.knights) * 5))) {
    return luck.pick(bearers, ({ loyalty }) => (secret ? loyalty : 11 - loyalty) ** 2);
  }
  const stat = (low, high) => Math.round(luck.near(low, high));
  const passed = why === 'passed over';
  const one = newPerson(food.folk, luck, { home: seatOfOrder(food, order.name) ?? order.posts[0], group: order.name, is: 'knight', years: stat(22, 45), ambition: passed ? stat(7, 10) : stat(2, 9), courage: stat(4, 10), loyalty: secret ? stat(5, 10) : stat(1, 10), cleverness: stat(2, 9), strength: stat(5, 10), ...stats });
  if (!passed && luck.happens(HAS_A_DEAD_SWORD)) one.deadSword = true;
  return one;
}

// Where the knight goes. A loyal one goes to an honorable order or company, or leads the soldiers of a town.
// A knight with little loyalty goes to a company.
const ACCEPTS = 0.85, DRAWS = [40, 120];
function goes(food, order, one, many, luck, tell) {
  const from = seatOfOrder(food, order.name) ?? order.posts[0];
  const loyal = one.loyalty >= LOYAL;
  const orders = loyal ? Object.values(food.orders.all).filter((other) => other !== order && honorable(food, other)) : [];
  const companies = (food.companies ?? []).filter((company) => km(company.camp, from) < NEAR && (!loyal || company.honour >= 6));
  const towns = loyal ? food.lands.filter((land) => land.ruler && km(land.name, from) < NEAR && has(food, 'armies that fight all year', land.name) && !isAlive(food.folk.all[land.captain] ?? { dead: true })) : [];
  const way = luck.pick(['order', 'company', 'town'], (what) => ({ order: orders.length ? 3 : 0, company: 1, town: towns.length ? one.ambition / 5 : 0 })[what]);
  Object.assign(one, { from: order.name });
  if (way === 'order' && (one.sword || luck.happens(ACCEPTS))) {
    const other = luck.pick(orders, (next) => 1 / (300 + km(from, next.posts[0])));
    other.knights += many;
    Object.assign(one, { order: other.name, group: other.name, home: seatOfOrder(food, other.name) });
    return { goes: 'order', into: other.name };
  }
  Object.assign(one, { order: '' });
  if (way === 'town') {
    const land = luck.pick(towns, (town) => 1 / (100 + km(from, town.name)));
    land.captain = one.id;
    land.people += many;
    land.soldiers = (land.soldiers ?? 0) + many;
    Object.assign(one, { is: 'captain', group: `the soldiers of ${land.name}`, home: land.name });
    return { goes: 'town', into: land.name };
  }
  let company = companies.length ? luck.pick(companies, ({ camp }) => 1 / (100 + km(from, camp))) : null;
  if (!company && food.companies) {
    const [camp] = [from, ...food.lands.filter(({ ruler }) => ruler).map(({ name }) => name).sort((a, b) => km(from, a) - km(from, b))];
    const region = landIn(food.lands, camp)?.region ?? 'the crevices';
    // A trained knight draws many people around, more often out of the bandits.
    const drawn = Math.min(Math.round(luck.near(...DRAWS)), Math.floor(food.bandits[region] ?? 0));
    const made = found(food, { camp, region, many: many + drawn, why: 'knights', honour: loyal ? 7 : 3, who: one }, luck, tell);
    if (made) {
      food.bandits[region] -= drawn;
      return { goes: 'company', into: made.name, made: true };
    }
    [company] = [...food.companies].sort((a, b) => km(from, a.camp) - km(from, b.camp));
  }
  if (!company) {
    food.bandits['the crevices'] += many;
    return { goes: 'bandits' };
  }
  company.many += many;
  Object.assign(one, { is: 'knight of a company', company: company.name, group: `the company ${company.name}`, home: company.camp });
  return { goes: 'company', into: company.name };
}

// Some knights leave an order. One of them has a name, and leads them.
// Rule: orders 31.
export function depart(food, order, many, why, luck, tell, about = {}, stats = {}) {
  const one = first(food, order, many, why, luck, stats);
  const takes = one.sword ? 'living' : one.deadSword ? 'dead' : '';
  // A company that starts here is told after the knights.
  const started = [];
  const where = goes(food, order, one, many, luck, (event) => started.push(event));
  if (where.goes !== 'order') (food.orders.runaways ??= []).push({ who: one.id, from: order.name, why, since: food.year, lost: 0 });
  tell({ what: 'knights leave', land: order.name, who: one.id, why, leave: many, takes, ...where, ...about });
  for (const event of started) tell(event);
}

const NO_PAY = 12, PASSED = 0.013, PASSED_OVER_A_DEAD_SWORD = 0.02;
// Poor knights leave a few each year, and go in a group when there are enough of them. An ambitious knight leaves when another one
// gets the sword of a dead bearer, more often one with little loyalty.
// Rules: orders 31, orders 32.
function leaves(food, luck, tell) {
  for (const order of Object.values(food.orders.all)) {
    const own = luck.at(order.name);
    if ((order.gone ?? 0) >= 1 && own.happens(more(order.gone, NO_PAY, 3))) {
      depart(food, order, Math.round(order.gone), 'no pay', own.at('no pay'), tell);
      order.gone = 0;
    }
    const now = bearersOf(food, order.name).map(({ id }) => id);
    const news = order.had ? now.filter((id) => !order.had.includes(id)).length : 0;
    order.had = now;
    const passed = own.at('passed');
    for (let i = 0; i < news + 1; i++) {
      const chance = i < news ? PASSED : PASSED_OVER_A_DEAD_SWORD * order.knights / 100;
      const roll = passed.at(i), loyalty = Math.round(roll.near(1, 10));
      if (roll.happens(chance * less(loyalty, 5))) depart(food, order, 1, 'passed over', passed.at(i, 'goes'), tell, {}, { loyalty });
    }
  }
}

const HUNTS = 0.04, HUNTS_ALONE = 0.06, POOR = 0.3, FAR = 1500, FORGOTTEN = 20, GIVES_UP = 0.4, ATTACKS = 0.3, SMALL = 0.2;
// All orders want the swords, living and dead. For a knight without a sword, only the old order comes.
// A poor order, a far camp and each lost hunt make it less likely.
// Rules: orders 34, orders 35.
const wants = (food, order, one, run, at) => {
  const sword = Boolean(one.sword || one.deadSword);
  const leader = leaderOf(food, order.name);
  if (!leader || (!sword && order.name !== run.from)) return 0;
  // Disloyal leaders hunt who left over a secret, most of all over a dead sword.
  const secret = isSecret(run.why) && order.name === run.from ? 3 * less(leader.loyalty, 5, 6) * (run.why === 'a dead sword' ? 2 : 1) : 1;
  return (sword ? HUNTS : HUNTS_ALONE) * secret * (order.poor ? POOR : 1) * less(km(seatOfOrder(food, order.name), at), FAR, 3) / (1 + run.lost);
};

// The hunters get the knight out of a town or a company, or fail.
function reaches(food, order, one, at, luck) {
  const land = one.company === undefined && landIn(food.lands, at);
  if (land?.captain === one.id) {
    if (!land.ruler || luck.happens(GIVES_UP * less(land.ruler.courage ?? 5, 5, 4))) return true;
    const leader = leaderOf(food, order.name);
    if (!luck.happens(ATTACKS * more(leader.ambition, 7, 6))) return false;
    return fights(food, side(food, order.name, { share: SMALL, km: km(seatOfOrder(food, order.name), at) }), defence(at, today(food)), luck).won;
  }
  const company = food.companies?.find(({ name }) => name === one.company);
  if (!company) return true;
  const guards = companyArmy(company, company.camp);
  const { won, dead } = fights(food, side(food, order.name, { share: SMALL, km: km(seatOfOrder(food, order.name), company.camp) }), guards, luck);
  company.many = Math.max(0, company.many - dead[guards.name]);
  return won;
}

// One hunt. The hunter fights the knight, sometimes to death, and the winner keeps the sword.
// Rule: orders 36.
function hunt(food, order, one, run, at, luck, tell) {
  const [hunter] = bearersOf(food, order.name).filter(({ id }) => !food.folk.seats.some(({ holder }) => holder === id)).sort((a, b) => b.training - a.training);
  if (!hunter) return false;
  const about = { what: 'a hunt', land: order.name, who: one.id, with: hunter.id, sword: one.sword ? 'living' : one.deadSword ? 'dead' : '' };
  if (!reaches(food, order, one, at, luck)) {
    run.lost++;
    tell({ ...about, won: false });
    return false;
  }
  if (!isAlive(hunter) || !isAlive(one)) return !isAlive(one);
  const fight = duel({ ...hunter, name: 'hunter' }, { ...one, name: 'hunted' }, luck);
  const won = fight.winner === 'hunter', dead = fight.end === 'dies';
  tell({ ...about, won, dead });
  if (!won) {
    run.lost++;
    if (dead) {
      // The one who is hunted takes the hunter's sword too, and another knight of the same side carries it.
      const town = food.lands.find(({ captain }) => captain === one.id)?.name;
      wins(food, hunter, one.company ?? town ?? (food.orders.all[one.group] ? 'the brigands' : one.group), luck.at('sword'), one);
      dies(food.folk, hunter, 'a hunt');
    }
    return false;
  }
  if (one.sword) {
    newPerson(food.folk, luck, { home: seatOfOrder(food, order.name), group: order.name, order: order.name, is: 'bearer', sword: one.sword, years: Math.round(luck.near(22, 38)) });
    one.sword = '';
  }
  delete one.deadSword;
  const land = food.lands.find(({ captain }) => captain === one.id);
  if (land) delete land.captain;
  if (dead) dies(food.folk, one, 'a hunt');
  return true;
}

// One year of knights who leave, and of the ones who hunt them.
export function leavings(food, luck, tell) {
  leaves(food, luck.at('leave'), tell);
  lostSwords(food, luck.at('lost'), tell);
  const list = (food.orders.runaways ??= []);
  // A living sword outside all orders is also hunted, whoever carries it.
  for (const one of Object.values(food.folk.all)) if (one.sword && !one.order && isAlive(one) && !list.some(({ who }) => who === one.id)) list.push({ who: one.id, from: '', why: '', since: food.year, lost: 0 });
  food.orders.runaways = list.filter((run) => {
    const one = food.folk.all[run.who];
    // A knight whom an order takes in is safe.
    if (!one || !isAlive(one) || one.order) return false;
    if (!one.sword && !one.deadSword && food.year - run.since >= FORGOTTEN) return false;
    if (food.year === run.since) return true;
    const own = luck.at('hunt', run.who);
    const at = food.companies?.find(({ name }) => name === one.company)?.camp ?? one.home;
    const hunters = Object.values(food.orders.all).filter((order) => own.at(order.name).happens(wants(food, order, one, run, at)));
    if (!hunters.length) return true;
    const order = own.at('first').pick(hunters, ({ knights }) => knights);
    return !hunt(food, order, one, run, at, own.at('fight'), tell);
  });
}
