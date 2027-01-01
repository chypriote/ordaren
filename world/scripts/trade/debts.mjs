// Decides who borrows coins, who lends them, how a debt is paid, and what happens when it is not paid. A hungry town without coins can also attack.
//
//   node --test world/scripts/trade/debts.test.mjs
import { CART } from '../food/price.mjs';
import { aimFor, feel, fightFor, friendship, quarrel } from '../food/hunger.mjs';
import { EATS } from '../food/village.mjs';
import { power } from '../protection/protection.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { coinsOf, gets } from './chest.mjs';
import { answers, guildCoins, guildGets, guildOf } from './guilds.mjs';
import { FARM_CART, SPENDS } from './market.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const round = (number) => +number.toFixed(3);

// A borrower or a lender is a land or an order. The coins of the orders count for the crevices, so a loan of an order moves "market.orders" too.
const landOf = (food, name) => food.lands.find((land) => land.name === name);
const orderOf = (food, name) => food.orders?.all[name];
const homeOf = (food, name) => (name === 'the crevices' ? 'Nocant' : guildOf(food, name)?.city ?? orderOf(food, name)?.posts[0] ?? name);
const chestOf = (food, name) => { const order = orderOf(food, name), guild = guildOf(food, name); return order ? order.coins : guild ? guildCoins(food, guild) : coinsOf(landOf(food, name)); };
function put(food, name, grams) {
  const order = orderOf(food, name), guild = guildOf(food, name);
  if (guild) return guildGets(food, guild, grams, 'debts');
  if (!order) return gets(landOf(food, name), grams, 'debts');
  order.coins += grams;
  food.market.orders += grams;
}
const pays = (food, from, to, grams) => { put(food, from, -grams); put(food, to, grams); };
// The ruler of a town, or nothing for the crevices and the orders.
const rulerOf = (food, name) => landOf(food, name)?.ruler ?? food.folk.all[guildOf(food, name)?.head];

// The coins that a land has for bread in half a year, and the tons of grain that they buy. Before the first harvest, no town knows
// what it earns, and the year before the first day was a normal one. So nobody lacks coins then.
export const canPay = (land) => (land.earned === undefined ? Infinity : SPENDS * Math.max(0, coinsOf(land) - (land.used ?? 0) + land.earned));
export const gramsForTons = (tons, price) => tons / CART * FARM_CART * price;
export const affords = (land, price) => canPay(land) / gramsForTons(1, price);

// A lender gives a part of the chest. Nobody asks lenders who are farther than this.
const SPARE = 0.1, NEAR = 600, NOBODY_LENDS = 4 * NEAR, LENDS = 0.6, WITH_A_DEBT = 0.7, NOT_AN_ENEMY = 4;
const distances = new Map();
const km = (one, two) => {
  const key = `${one}|${two}`;
  let far = distances.get(key);
  // No road connects some places, so nobody walks there.
  if (far === undefined) {
    try { far = one === two ? 0 : way(one, two).km; } catch { far = Infinity; }
    distances.set(key, far);
  }
  return far;
};

// A clever ruler borrows what is needed, and an ambitious one more.
const size = (ruler) => Math.max(1, 1 + 0.1 * ((ruler?.ambition ?? 5) - 5) + 0.1 * (5 - (ruler?.cleverness ?? 5)));
// An ambitious lender likes to have others in the own debt, and a clever one is careful.
const gives = (ruler) => Math.max(0, 1 + 0.1 * ((ruler?.ambition ?? 5) - 5) - 0.1 * ((ruler?.cleverness ?? 5) - 5));

// Who can lend to "by", the nearest first. A protected or held town asks only the town above it.
function lenders(food, by) {
  const land = landOf(food, by), above = land?.holder ?? land?.protector;
  if (above) return [above];
  const home = homeOf(food, by);
  const names = [...food.lands.filter((one) => one.ruler && !one.hungry && !one.owed).map(({ name }) => name), ...(land ? Object.keys(food.orders?.all ?? {}) : [])];
  return names.filter((name) => name !== by).map((name) => [km(home, homeOf(food, name)), name]).filter(([far]) => far < NOBODY_LENDS)
    .sort((one, two) => one[0] - two[0]).map(([, name]) => name);
}

// Lends "need" grams to "by", and more or less by the two rulers. "against" is the town of a war that the coins pay. Gives the grams.
// Rule: trade 18.
export function lend(food, by, need, luck, against = null) {
  const debts = food.debts.filter((debt) => debt.by === by), many = debts.length;
  const ask = need * size(rulerOf(food, by));
  let got = 0;
  for (const to of lenders(food, by)) {
    if (ask - got < 1) break;
    const hate = quarrel(food, to, by), likes = friendship(food, to, by), own = luck.at(to);
    if (!own.happens(LENDS * less(km(homeOf(food, by), homeOf(food, to)), NEAR) * less(hate, NOT_AN_ENEMY, 6) * (1 + likes / 5) * WITH_A_DEBT ** many)) continue;
    // A lender gives more for a war against a town that it hates, and less for a war against a friend.
    const war = against && against !== to ? (1 + quarrel(food, to, against) / 10) * less(friendship(food, to, against), 3) : 1;
    if (against === to) continue;
    const grams = round(Math.min(SPARE * chestOf(food, to), (ask - got) * gives(rulerOf(food, to)) * war));
    if (!(grams >= 1)) continue;
    pays(food, to, by, grams);
    got += grams;
    const old = food.debts.find((debt) => debt.by === by && debt.to === to && !debt.refused);
    if (old) old.grams = round(old.grams + grams);
    else food.debts.push({ by, to, grams, late: 0, step: 0, ruler: rulerOf(food, by)?.id ?? null });
  }
  return got;
}

// An ambitious or brave ruler attacks sooner, and so does one who hates a near town with a full store. A loyal ruler, or one with rich
// friends, borrows.
const ATTACKS = 0.04, NOBODY_LENT = 4;
function wantsToAttack(food, land, luck, times = 1) {
  const { ambition, courage, loyalty } = land.ruler, target = prey(food, land);
  if (!target) return false;
  const friends = food.lands.some((one) => one !== land && friendship(food, land.name, one.name) >= 3 && coinsOf(one) > coinsOf(land));
  return luck.happens(Math.min(0.9, times * ATTACKS * more((ambition + courage) / 2, 7, 4) * (1 + quarrel(food, land.name, target.name) / 3) * less(loyalty, 6) * (friends ? 0.5 : 1) * 2));
}
// The near town with a full store that a hungry town wants most.
const FULL = 0.6, PREY_NEAR = 400;
function prey(food, land) {
  let best = null, most = 0;
  for (const one of food.lands) {
    if (one === land || !one.ruler || one.hungry || one.ruler === land.ruler || one.holder === land.name || land.holder === one.name) continue;
    if (!(one.store > FULL * one.full)) continue;
    const wish = less(km(land.name, one.name), PREY_NEAR) * (1 + quarrel(food, land.name, one.name)) * one.store / one.full;
    if (wish > most) [best, most] = [one, wish];
  }
  return best;
}

// Before the carts leave. "lacks" are the tons that a land does not have without carts. A land that cannot pay for them borrows, or its ruler
// keeps the coins and attacks.
// Rule: trade 17.
export function borrowForBread(food, land, lacks, price, luck) {
  delete land.raids;
  const short = lacks - affords(land, price);
  if (!(short > 0.03 * land.people * EATS / 2)) return;
  if (land.ruler && wantsToAttack(food, land, luck.at('attack'))) { land.raids = true; return; }
  const got = lend(food, land.name, gramsForTons(short, price) / SPENDS, luck.at('lenders'));
  if (land.ruler && got * SPENDS < gramsForTons(short, price) / 2 && wantsToAttack(food, land, luck.at('no loan'), NOBODY_LENT)) land.raids = true;
}

// An ambitious ruler borrows for a war, also without hunger. The lender looks at the town that the ruler hates most.
// Rule: trade 19.
const WAR_LOANS = 0.3;
export function warLoan(food, land, need, luck) {
  if (!(need > 0) || !luck.happens(WAR_LOANS * more(land.ruler.ambition, 7, 8))) return 0;
  let against = null, most = 0;
  for (const { name } of food.lands) {
    const hate = name === land.name ? 0 : quarrel(food, land.name, name);
    if (hate > most) [against, most] = [name, hate];
  }
  return lend(food, land.name, need, luck.at('lenders'), against);
}

// The hungry town without coins takes grain from its neighbor. Who takes the town takes a part of its chest too (war 43).
const LOOT = 0.5;
// Rule: trade 22.
export function attackForGrain(food, land, luck) {
  if (!land.raids || land.holder || food.year < land.tired) return null;
  const target = prey(food, land);
  const aim = target && aimFor(food.lands, land, target, luck.at('aim'));
  const attack = aim && fightFor(food, food.lands, land, target, aim, luck);
  return attack && { ...attack, grain: true };
}
export function loot(food, attack) {
  if (!attack.grain || !attack.won) return;
  const who = landOf(food, attack.who), from = landOf(food, attack.land);
  const tons = Math.min(LOOT * from.store, who.people * EATS / 2);
  from.store -= tons;
  who.store += tons;
}

// A town that is not hungry and not poor pays this part of its chest in a year.
const PART = 0.1, POOR = 0.25;
// Years without a payment for each step, between two who do not care.
const WAITS = 3;
// With a lender in this step, so much of the sales of a year goes to the lender.
const SEIZES = 0.3, ACCEPTS = 0.6, REFUSES = 0.5;
const waits = (food, { by, to }) => WAITS * (1 + friendship(food, by, to) / 5) * (1 - 0.1 * ((rulerOf(food, to)?.ambition ?? 5) - 5));
const ready = (food, land) => land?.ruler?.id && !land.holder && !land.hungry && food.year >= land.tired;

// The lender marches. It is an ordinary attack, so it can fail, and the debt stays.
function marches(food, debt, luck) {
  const lord = landOf(food, debt.to), town = landOf(food, debt.by);
  if (!town?.ruler || !ready(food, lord) || town.holder === lord.name || !luck.happens(lord.ruler.ambition / 10)) return null;
  const aim = aimFor(food.lands, lord, town, luck.at('aim'));
  const attack = aim && fightFor(food, food.lands, lord, town, aim, luck);
  return attack && { ...attack, debt: true };
}

// A debt goes up one step. Gives the attack, when the lender marches.
// Rule: trade 20.
function rises(food, debt, luck, tell) {
  debt.step += 1;
  debt.late = 0;
  const town = landOf(food, debt.by), lord = landOf(food, debt.to);
  const who = town?.ruler?.id;
  if (debt.step === 1) {
    if (town) tell({ what: 'a lender takes the sales', land: debt.by, other: debt.to, who });
    return null;
  }
  if (debt.step === 2) {
    // Nobody protects an order or a guild, and they protect nobody. A town that already obeys skips this step.
    if (!town?.ruler || !lord?.ruler || town.holder || town.protector || lord.holder || lord.protector) return rises(food, debt, luck, tell);
    const accepts = luck.happens(ACCEPTS * less(quarrel(food, debt.by, debt.to), 3, 3) * more(power(food.lands, debt.to) / power(food.lands, debt.by), 2, 2));
    if (accepts) {
      town.protector = lord.name;
      tell({ what: 'under protection', land: town.name, other: lord.name, how: 'debt', who });
    } else {
      feel(food, debt.by, debt.to, 2);
      tell({ what: 'a debtor says no', land: town.name, other: lord.name, who });
    }
    return null;
  }
  // A guild has no army. It answers with its goods.
  // Rule: trade 26.
  if (guildOf(food, debt.to)) { answers(food, debt, tell); return null; }
  feel(food, debt.by, debt.to, 3);
  if (town) tell({ what: 'a debt brings a quarrel', land: debt.by, other: debt.to, who });
  return marches(food, debt, luck);
}

// Once in a year, after the harvests. Orders without coins borrow, debts are paid, and debts that are not paid go up. Returns the attacks.
// Rules: trade 20, trade 21.
export function debtYear(food, luck, tell) {
  const attacks = [], open = [];
  for (const order of Object.values(food.orders.all)) {
    if (order.coins < 1 && order.income < order.cost) lend(food, order.name, order.cost - order.income, luck.at('order', order.name));
  }
  for (const debt of food.debts) {
    const town = landOf(food, debt.by), own = luck.at(debt.by, debt.to);
    // A debt ends when an order dies or a town is gone, because nobody is left to pay or to ask.
    if (![debt.by, debt.to].every((name) => landOf(food, name) ?? orderOf(food, name) ?? guildOf(food, name))) continue;
    // A debt ends when the lender takes the town.
    if (town && town.holder === debt.to) continue;
    let paid = 0;
    const ruler = town?.ruler?.id ?? null;
    if (ruler && ruler !== debt.ruler) {
      debt.ruler = ruler;
      // A new ruler can refuse the debt of the town.
      if (!debt.refused && own.happens(REFUSES * more(town.ruler.ambition, 7, 6) * less(town.ruler.loyalty, 5, 4))) {
        debt.refused = true;
        debt.step = 3;
        debt.late = 0;
        const guild = guildOf(food, debt.to);
        if (guild) answers(food, debt, tell);
        else {
          feel(food, debt.by, debt.to, 4);
          tell({ what: 'a debt is refused', land: debt.by, other: debt.to, who: ruler });
          const attack = marches(food, debt, own.at('refused'));
          if (attack) attacks.push(attack);
        }
      }
    }
    const order = orderOf(food, debt.by), chest = chestOf(food, debt.by);
    const can = !debt.refused && !town?.hungry && (order ? chest > order.cost : chest > POOR * (town.hadCoins ?? 0));
    if (can) paid += Math.min(debt.grams, PART * chest);
    if (paid) pays(food, debt.by, debt.to, paid);
    if (paid) debt.late = 0;
    // From the first step on, the lender takes a part of what the town sells, also from a poor one.
    if (debt.step >= 1 && !debt.refused && town) {
      const takes = Math.min(debt.grams - paid, SEIZES * 2 * (town.earned ?? 0), chestOf(food, debt.by));
      if (takes > 0) { pays(food, debt.by, debt.to, takes); paid += takes; }
    }
    debt.grams = round(debt.grams - paid);
    if (debt.grams < 1) {
      // Coins that a company took make no friends.
      if (!debt.collected) feel(food, debt.by, debt.to, -2);
      continue;
    }
    open.push(debt);
    if (!can && ++debt.late >= waits(food, debt)) {
      const attack = debt.step < 3 ? rises(food, debt, own.at('step'), tell) : null;
      if (attack) attacks.push(attack);
    }
  }
  food.debts = open;
  return attacks;
}

// How many debts each lender has, and from how many towns. The largest first.
export const debtors = ({ debts }) => Object.entries(Object.groupBy(debts, ({ to }) => to)).map(([to, list]) => [to, list.length, Math.round(sum(list, ({ grams }) => grams))]).sort((one, two) => two[1] - one[1]);
