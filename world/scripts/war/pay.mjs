// Decides what a ruler pays from the chest: a ransom over the years, and soldiers all year. Unpaid soldiers act.
import { EATS } from '../food/village.mjs';
import { CART } from '../food/price.mjs';
import { firstDay, landIn } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { has } from '../customs/customs.mjs';
import { isAlive, newPerson } from '../people/people.mjs';
import { flees, seatOfTown, sit, WEAK_YEARS } from '../people/seats.mjs';
import { captainLeads } from '../people/deeds.mjs';
import { found } from '../companies/companies.mjs';
import { coinsOf, crevicesOf, fills, moves, rulersCoins } from '../trade/chest.mjs';
import { metalCart } from '../trade/market.mjs';
import { warLoan } from '../trade/debts.mjs';
import { guildCoins, guildsIn, taxesOf } from '../trade/guilds.mjs';

const places = Object.fromEntries(firstDay('places').map((row) => [row.place, row]));
const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const km = (one, two) => way(one, two)?.km ?? Infinity;

// The part of each chest that a ruler takes in a year. Above "FAIR" of it, the people love the ruler less.
const LEAST = 0.1, MOST = 0.3, FAIR = 0.2, LOVE = 2;
// A winner takes this part of the chest of a town at once.
const LARGE = 0.3;
const ORDER_CUT = 0.5;
// A soldier and one more person eat from the pay. For arms, a soldier needs this part of a cart of metal in a year.
const MOUTHS = 2, ARMS = 0.05;
// A cart of grain at the gate of a farm city, in grams of Astrel: the price 1 of food/price.mjs.
const FARM_CART = 25;
// Half of the soldiers that are still missing come in a year.
const GROWS = 0.5;

export const share = ({ ambition }) => LEAST + (MOST - LEAST) * (ambition - 1) / 9;
export const payOf = (land) => MOUTHS * EATS / CART * FARM_CART * (land.price ?? 1) + ARMS * metalCart(land);

// Who wins a town takes one large part of its chest.
export const takes = (loser, winner) => moves(loser, winner, LARGE * coinsOf(loser), 'a taken chest');

// A ruler who has this much this year can pay for a thing, and then the coins are used up.
export const canSpend = (land) => Math.max(0, share(land.ruler) * rulersCoins(land) - (land.spent ?? 0));
export const spend = (land, grams) => { land.spent = (land.spent ?? 0) + grams; };
// The part of the ruler in a normal year, and what is left of it after the ransom and the soldiers of this year.
export const partOf = (land) => share(land.ruler) * rulersCoins(land);
export const leftOfPart = (land) => Math.max(0, canSpend(land) - (land.used ?? 0));

// A ruler, or somebody of the family, pays a named person. The coins are used up, and go to the town of that person.
// Rule: war 42, trade 32.
export function paysPerson(food, land, one, grams) {
  const home = landIn(food.lands, one.home) ?? land;
  spend(land, grams);
  if (home !== land) moves(land, home, grams, 'purses');
  fills(home, one, grams);
}

// A hired knight of a duel gets the coins. The order takes a half, and the knight keeps the rest.
export function paysDuel(food, duel) {
  for (const { costs, lord, id } of duel?.champions ?? []) {
    const land = costs && landIn(food.lands, lord);
    if (!land?.ruler) continue;
    const paid = Math.min(costs, coinsOf(land)), knight = food.folk.all[id];
    moves(land, crevicesOf(food), paid, 'duels');
    // A knight without a living sword has no name in the lists, so the whole fee stays with the order.
    if (knight && !knight.dead) fills(crevicesOf(food), knight, paid * (1 - ORDER_CUT));
    spend(land, costs);
  }
}

// The farmers of a town who can become soldiers.
const farmers = (land) => {
  const row = places[land.name];
  return row ? Math.max(0, row.fighters_in_a_war - row.always_ready) * Math.min(1, land.people / land.atFirst) : 0;
};

// Pays a part of each ransom, and gives what is left of the part of the ruler.
function ransoms(food, land, budget) {
  const owes = [];
  for (const { to, grams } of land.owes ?? []) {
    const winner = landIn(food.lands, to), pays = Math.min(grams, budget, coinsOf(land));
    if (!winner) continue;
    if (pays > 0) moves(land, winner, pays, 'ransom');
    budget -= pays;
    if (grams - pays >= 1) owes.push({ to, grams: grams - pays });
  }
  land.owes = owes;
  return budget;
}

// The lord at the top of the ones whom a town obeys. A lord can obey another one.
function lordAbove(food, land) {
  const seen = new Set([land]);
  let top = land;
  for (let next = landIn(food.lands, top.holder); next?.ruler && !seen.has(next); next = landIn(food.lands, top.holder)) seen.add((top = next));
  // Two who obey each other have no lord at the top.
  return landIn(food.lands, top.holder)?.ruler ? land.name : top.name;
}

// One year of pay. A ruler pays from each town that obeys, and each of these towns has its own soldiers.
// Rules: war 42, war 43, war 44.
export function payYear(food, luck, tell) {
  const rulers = new Map();
  for (const land of food.lands) {
    if (!land.ruler) continue;
    const owner = lordAbove(food, land);
    rulers.set(owner, [...(rulers.get(owner) ?? []), land]);
  }
  for (const [name, lands] of rulers) {
    const seat = landIn(food.lands, name), { ruler } = seat, own = luck.at(name);
    const custom = has(food, 'armies that fight all year', name);
    const towns = lands.map((land) => {
      // The ruler takes only the tax from the coins of a guild (trade 25).
      const guilds = sum(guildsIn(food, land.name), (guild) => guildCoins(food, guild));
      let budget = share(ruler) * (rulersCoins(land) - guilds) + taxesOf(food, land.name) - (land.spent ?? 0);
      budget = ransoms(food, land, Math.max(0, budget));
      // A loyal ruler pays against hunger first, and an ambitious one pays the fighters first.
      if (ruler.loyalty >= ruler.ambition && land.hungry) budget -= land.owed ?? 0;
      const pay = payOf(land), have = land.soldiers ?? 0;
      // An ambitious ruler borrows to pay more farmers as soldiers.
      if (custom) budget += warLoan(food, land, farmers(land) * pay - Math.max(0, budget), own.at('loan', land.name));
      const can = custom ? Math.floor(Math.min(farmers(land), Math.max(0, budget) / pay)) : 0;
      land.spent = 0;
      land.used = share(ruler) * rulersCoins(land) - Math.max(0, budget);
      return { land, pay, have, can };
    });
    if (!custom) {
      for (const { land } of towns) delete land.soldiers;
      delete seat.unpaid;
      continue;
    }
    // A clever ruler dismisses the soldiers before the pay stops. A very ambitious one waits.
    const short = sum(towns, ({ have, can }) => Math.max(0, have - can));
    const dismisses = short > 0 && own.happens(more(ruler.cleverness, 5, 6) * less(ruler.ambition, 8.5, 8));
    for (const { land, pay, have, can } of towns) {
      land.soldiers = have > can ? (dismisses ? can : have) : Math.round(have + GROWS * (can - have));
      land.used += Math.min(land.soldiers, can) * pay;
    }
    if (sum(towns, ({ land }) => land.soldiers) > 0 && share(ruler) > FAIR) for (const { land } of towns) land.obeys = Math.max(1, land.obeys - LOVE * (share(ruler) - FAIR));
    const unpaid = dismisses ? 0 : short;
    if (!unpaid) { delete seat.unpaid; continue; }
    seat.unpaid = (seat.unpaid ?? 0) + 1;
    unpaidAct(food, seat, towns, unpaid, own.at('unpaid'), tell);
  }
}

// So often unpaid soldiers act in the first year, and more with each year and with a larger army.
const ACTS = 0.15, LARGE_ARMY = 0.03;
// A company has at least so many people. So far goes a soldier to a richer ruler.
const COMPANY = 50, NEAR = 600;
// Rules: war 44, war 45.
function unpaidAct(food, seat, towns, unpaid, luck, tell) {
  const army = sum(towns, ({ land }) => land.soldiers);
  if (!luck.happens(Math.min(0.9, ACTS * seat.unpaid * (0.5 + more(army / seat.people, LARGE_ARMY))))) return;
  // The unpaid ones leave the army.
  for (const one of towns) {
    one.gone = Math.max(0, one.have - one.can);
    one.land.soldiers -= one.gone;
  }
  delete seat.unpaid;
  // A knight who leads the soldiers of this town leads them now too.
  const knight = food.folk.all[seat.captain];
  const captain = knight && isAlive(knight) ? knight : newPerson(food.folk, luck, { home: seat.name, group: `the soldiers of ${seat.name}`, is: 'captain', years: Math.round(luck.near(22, 40)), ambition: Math.round(luck.near(3, 10)), courage: Math.round(luck.near(4, 10)), cleverness: Math.round(luck.near(2, 9)) });
  const guards = +(places[seat.name]?.always_ready ?? 1);
  // A clever captain dares only with many more soldiers than guards.
  const sits = seatOfTown(food.folk, seat.name);
  if (sits && luck.happens(more(captain.ambition, 7, 8) * more(unpaid / guards, 0.5 + captain.cleverness / 10, 3) * less(seat.obeys, 7, 4))) {
    const old = food.folk.all[sits.holder];
    flees(food.folk, old, sits);
    sit(food.folk, sits, captain);
    sits.weak = food.folk.year + WEAK_YEARS;
    Object.assign(seat, { holder: null, obeys: 3 });
    // The captain gets only this town.
    const free = food.lands.filter((land) => land.holder === seat.name).map((land) => { land.holder = null; return land.name; });
    delete food.kings[seat.name];
    return tell({ what: 'soldiers take over', land: seat.name, who: captain.id, holds: old.id, many: unpaid, free });
  }
  const here = towns.find(({ land }) => land === seat).gone;
  if (here >= COMPANY && luck.happens(more(captain.ambition, 6, 6))) {
    // The ones of the other towns go to the roads.
    for (const { land, gone } of towns) if (land !== seat) { land.people -= gone; food.bandits[land.region] += gone; }
    return captainLeads(food, seat, captain, here, luck.at('company'), tell);
  }
  const [richer] = food.lands.filter((land) => land.ruler && land !== seat && !towns.some((one) => one.land === land) && has(food, 'armies that fight all year', land.name)
    && !land.unpaid && km(seat.name, land.name) < NEAR && canSpend(land) > share(seat.ruler) * coinsOf(seat)).sort((one, two) => km(seat.name, one.name) - km(seat.name, two.name));
  const end = richer ? 'richer' : luck.happens(less(captain.loyalty, 5)) ? 'bandits' : 'home';
  if (end !== 'home') for (const { land, gone } of towns) {
    land.people -= gone;
    if (richer) { richer.people += gone; richer.soldiers = (richer.soldiers ?? 0) + gone; } else food.bandits[land.region] += gone;
  }
  // Enough of them who go to the roads stay together.
  if (end === 'bandits' && unpaid >= COMPANY && found(food, { camp: seat.name, region: seat.region, many: Math.min(unpaid, food.bandits[seat.region]), why: 'unpaid soldiers' }, luck.at('found'), tell)) food.bandits[seat.region] -= Math.min(unpaid, food.bandits[seat.region]);
  tell({ what: 'soldiers leave', land: seat.name, who: captain.id, many: unpaid, end, other: richer?.name });
}

// The coins that a ruler promised for a ransom.
export const owes = (loser, winner, grams) => { loser.owes = [...(loser.owes ?? []), { to: winner.name, grams }]; };
