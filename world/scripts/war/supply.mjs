// What happens to the food of an army on the way: places beside the road attack its carts, and it takes grain from their fields.
import { army, seatOf, size } from './army.mjs';
import { battle } from './battle.mjs';
import { FOOD, LOAD } from '../food/village.mjs';
import { feel, friendship, quarrel } from '../food/hunger.mjs';
import { landIn } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';
import { ARMY, way } from '../shared/roads.mjs';
import { today } from '../towns/state.mjs';

// A place beside the road attacks the carts more with a larger quarrel or friendship, and a braver ruler. A large army has more guards.
const ATTACKS = 0.02, A_QUARREL = 3, A_LARGE_ARMY = 600;
// The part of an army that guards its carts, and the part of the fighters of a place that goes out for them.
const GUARDS = 0.1, RAIDERS = 0.3;
// At this part of an army that only pulls carts, the way is so long that it often lacks food.
const LONG = 0.35;
// An army passes a place in a few days, so it takes from there at most the food of so many days, and a thief of fewer. It never takes more
// than this part of a store. With this part of what it lacks, it goes on.
const DAYS_TAKEN = 10, DAYS_STOLEN = 3, MOST = 0.15, ENOUGH = 0.8, STEALS = 0.4;
// Without its carts and enough grain, an army goes home in at most so many of 100 cases, and more often when the way is longer than this.
const HOME = 0.5, FAR = 900, WEAKER = 2;
// With its carts lost, an army stays so much of the time at the walls.
export const SHORT_SIEGE = 0.5;
// How much more a town hates an army that eats its grain.
const HATES_MORE = 3;

const beside = (food, from, to) => (way(from, to).through ?? []).filter((name) => name !== from && name !== to);
// The towns and brigands beside the road, each one with its ruler.
function places(food, from, to, not) {
  return beside(food, from, to).flatMap((name) => {
    const land = landIn(food.lands, name), nest = food.orders?.nests.find(({ place }) => place === name);
    return [...(land?.ruler && !not.includes(name) ? [{ name, land }] : []), ...(nest ? [{ name, nest }] : [])];
  });
}

// The fight of the people of a place against the guards of the carts. Gives the dead of each side, and who wins.
// Rule: war 47.
export function raidCarts(food, host, one, luck) {
  const guards = { ...host, walls: 0, bearers: [], fighters: { farmers: Math.round(size(host) * GUARDS), soldiers: 0 }, carts: 0 };
  const raiders = one.land
    ? { ...army(one.name, 0, today(food)), walls: 0, bearers: [], leader: null }
    : { name: `the brigands of ${one.name}`, fighters: { farmers: Math.round(one.nest.many / 2), soldiers: Math.round(one.nest.many / 2) }, days: 0, carts: 0, bearers: [], leader: null, training: 5, loyalty: 4, hope: 6, walls: 0 };
  if (one.land) raiders.fighters = { farmers: Math.round(size(raiders) * RAIDERS), soldiers: 0 };
  if (!size(guards) || !size(raiders)) return null;
  const { winner, sides } = battle(raiders, guards, luck);
  return { won: winner === raiders.name, dead: sides[0].dead, guards: sides[1].dead };
}

// How much a place wants the carts of an army. "owner" marches, and "friend" is the town that it marches against.
const wants = (food, one, owner, friend) => {
  if (one.nest) return ATTACKS * 3;
  const why = quarrel(food, one.name, owner) + friendship(food, one.name, friend);
  return why ? ATTACKS * more(why, A_QUARREL) * why * (one.land.ruler.courage / 5) : 0;
};

// During a siege, a place also comes when it is much stronger than the guards, or when its ruler is ambitious and not loyal.
// Rule: war 49.
export function cutsSiege(food, host, owner, to, luck) {
  return places(food, seatOf(owner), to, [owner]).some((one) => {
    const ruler = one.land?.ruler, likes = one.land ? friendship(food, one.name, to) : 0;
    const safe = one.land ? more(size(army(one.name, 0, today(food))) * RAIDERS / Math.max(1, size(host) * GUARDS), 3) : 0;
    const greedy = ruler ? more(ruler.ambition, 7, 6) * less(ruler.loyalty, 4) : 1;
    if (!luck.at(one.name).happens(ATTACKS * (likes + 2 * safe + 3 * greedy))) return false;
    const fight = raidCarts(food, host, one, luck.at(one.name, 'fight'));
    if (!fight?.won) return false;
    if (one.land) { one.land.people -= fight.dead; feel(food, one.name, owner, 1); }
    landIn(food.lands, owner).people -= fight.guards;
    return true;
  });
}

// Takes a part of the stores of these towns for the army, until it has "tons". Each town hates the army more.
// Rule: war 48.
function takeGrain(food, towns, owner, tons, each) {
  const from = [];
  let got = 0;
  for (const { name, land } of towns) {
    if (got >= tons) break;
    const takes = Math.min(tons - got, each, land.store * MOST);
    if (takes < 1) continue;
    land.store -= takes;
    got += takes;
    feel(food, name, owner, HATES_MORE);
    from.push(name);
  }
  return { got, from };
}

// One army of "owner" walks from its seat to "to". Gives what changes for this army: "home" when it turns back, less hope, and a
// shorter siege. What the world sees goes into food.marches.
// Rules: war 46, war 50.
export function onTheWay(food, owner, to, luck) {
  const from = seatOf(owner), lord = landIn(food.lands, owner);
  if (!lord?.ruler && !food.orders?.all[owner]) return {};
  const km = way(from, to).km, host = army(owner, km, today(food));
  const road = places(food, from, to, [owner]);
  if (!road.length || !size(host)) return {};
  const about = { what: 'an army on the way', land: to, who: owner, carts: '', fields: [], home: false };
  const raider = road.find((one) => luck.at('carts', one.name).happens(wants(food, one, owner, to) * less(size(host), A_LARGE_ARMY, 2)));
  if (raider) {
    const fight = raidCarts(food, host, raider, luck.at('fight', raider.name));
    if (fight) {
      if (raider.land) { raider.land.people -= fight.dead; feel(food, raider.name, owner, 1); } else raider.nest.many -= fight.dead;
      if (lord) lord.people -= fight.guards;
      if (fight.won) {
        about.carts = raider.name;
        if (raider.land) raider.land.store += host.carts * LOAD / 1000;
      }
    }
  }
  const towns = road.filter(({ land }) => land);
  const days = km / ARMY, pull = host.carts / (size(host) + host.carts);
  const lacks = Boolean(about.carts) || luck.at('long').happens(more(pull, LONG, 6));
  const change = {};
  if (lacks) {
    const tons = size(host) * FOOD * days / 1000;
    const { got, from: fields } = takeGrain(food, towns, owner, tons, size(host) * FOOD * DAYS_TAKEN / 1000);
    about.fields = fields;
    // On a very long way with all carts, the army still has them, so only their loss stops it.
    if (about.carts && got < ENOUGH * tons) {
      if (luck.at('home').happens(HOME * more(km, FAR, 3))) about.home = change.home = true;
      else Object.assign(change, { weaker: WEAKER, siege: SHORT_SIEGE });
    }
  } else if (lord?.ruler) {
    // A fed army steals from the places that it hates.
    const hated = towns.filter(({ name }) => luck.at('steals', name).happens(STEALS * more(quarrel(food, owner, name), 5) * (11 - lord.ruler.loyalty) / 10));
    about.fields = takeGrain(food, hated, owner, Infinity, size(host) * FOOD * DAYS_STOLEN / 1000).from;
  }
  if (about.carts || about.fields.length || about.home) (food.marches ??= []).push(about);
  return change;
}

// An army with less food.
export const fed = (side, { weaker = 0, siege = 1 } = {}, cuts) => ({ ...side, hope: Math.max(1, side.hope - weaker), siege: Math.min(siege, side.siege ?? 1), cuts: cuts ?? side.cuts });

// A clever ruler thinks of the hostile places beside the road, and more often chooses another aim.
// Rule: war 51.
const CAUTION = 0.3;
export function caution(food, owner, to) {
  const cleverness = landIn(food.lands, owner)?.ruler?.cleverness;
  if (!cleverness) return 1;
  const hostile = beside(food, seatOf(owner), to).filter((name) => name !== owner && landIn(food.lands, name)?.ruler && quarrel(food, name, owner) >= A_QUARREL).length;
  return (1 - CAUTION * more(cleverness, 6)) ** hostile;
}
