// Towns under the protection of another town: what they give, how they get free, and who takes in whom.
//
//   node --test world/scripts/protection/protection.test.mjs
import { army, arrives, part, size } from '../war/army.mjs';
import { targets } from '../war/target.mjs';
import { sworn, term } from '../war/pacts.mjs';
import { feel, fightFor, foes, friendship, quarrel } from '../food/hunger.mjs';
import { today } from '../towns/state.mjs';
import { coinsOf } from '../war/prisoners.mjs';
import { firstDay } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';
import { straight, way } from '../shared/roads.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const landOf = (lands, town) => lands.find(({ name }) => name === town);
const isFree = (land) => Boolean(land?.ruler?.id) && !land.holder;
const ready = (food, land) => isFree(land) && !land.hungry && food.year >= land.tired;
const wardsOf = (lands, town) => lands.filter(({ protector }) => protector === town);
// The crevices are no town, and have no fighters of their own.
const isTown = (land) => Boolean(land.ruler);

// The fighters of a town and of the towns that obey it. Fewer people send fewer fighters, and hungry people fight badly.
const fighters = (land) => size(army(land.name, 0)) * land.people / land.atFirst * (land.hungry ? 0.5 : 1);
export const power = (lands, name) => lands.reduce((sum, land) => sum + (land.name === name || land.holder === name ? fighters(land) : 0), 0);
// The same for all towns at one time.
function powers(lands) {
  const all = {};
  for (const land of lands.filter(isTown)) for (const name of [land.name, land.holder]) if (name) all[name] = (all[name] ?? 0) + fighters(land);
  return all;
}

// A town that another one took has no protector anymore, and a protector that another one took cannot protect.
// Rule: protection 1.
function ends(lands, tell) {
  for (const town of lands.filter(({ protector }) => protector)) {
    const lord = landOf(lands, town.protector);
    if (!town.holder && !lord.holder) continue;
    if (!town.holder) tell({ what: 'a town leaves its protector', land: town.name, other: lord.name, why: 'gone', who: town.ruler.id });
    town.protector = null;
  }
}

// With a store this full, a town pays half in grain. A town earns its coins back, and a protector spends them.
const TRIBUTE = 0.03, HALF_IN_GRAIN = 0.5, COINS_STAY = 0.9;
const CART = firstDay('prices').find((row) => row.what.startsWith('Cart of grain') && row.where === 'Towns on the Mere');
const A_TON = 4 * Number(CART.in_grams_of_astrel);
// Rule: protection 2.
function pays(food, lands) {
  for (const land of lands.filter(({ coins }) => coins)) land.coins *= COINS_STAY;
  for (const town of lands.filter(({ protector }) => protector)) {
    const lord = landOf(lands, town.protector);
    const owes = town.full * TRIBUTE * less(quarrel(food, town.name, lord.name), 4, 3) * (1 + friendship(food, town.name, lord.name) / 10);
    const tons = town.hungry ? 0 : Math.min(town.store, owes * more(town.store / town.full, HALF_IN_GRAIN, 8));
    const grams = Math.min(coinsOf(town), (owes - tons) * A_TON);
    town.store -= tons;
    lord.store += tons;
    town.coins = (town.coins ?? 0) - grams;
    lord.coins = (lord.coins ?? 0) + grams;
  }
}

const COMES = 0.7, SENDS = 0.5;
// The protected towns that come to help when somebody attacks their protector.
// Rule: protection 3.
export function wards(food, lands, [attacker, attacked], busy, luck) {
  const helps = [], against = {}, now = today({ lands });
  for (const one of wardsOf(lands, attacked)) {
    if (one.name === attacker || one.holder || one.hungry || food.year < one.tired || busy.includes(one.name)) continue;
    if (!luck.at(one.name).happens(COMES * less(quarrel(food, one.name, attacked), 4, 3) * (1 + friendship(food, one.name, attacked) / 10))) continue;
    const comes = arrives(one.name, attacked, km(one.name, attacked), [], now);
    helps.push({ ...comes, fighters: part(comes.fighters, SENDS) });
    against[one.name] = { friend: attacked, enemy: attacker, sworn: true };
  }
  return { helps, against };
}

// A town with this part of the fighters of its protector feels neither glad nor held back.
const EASY = 0.7, DRIFT = 0.4, GLAD = 3;
// Rule: protection 4.
function resents(food, lands) {
  for (const town of lands.filter(({ protector }) => protector)) {
    const change = DRIFT * (power(lands, town.name) / power(lands, town.protector) - EASY);
    if (change > 0 || friendship(food, town.name, town.protector) < GLAD) feel(food, town.name, town.protector, change);
  }
}

// The protector takes a town again, or a town that refused. It is an ordinary attack, so it can fail.
function conquers(food, lands, lord, town, luck) {
  const aim = targets(lord.name, [], today({ lands })).find((one) => one.town === town.name && !one.villages);
  return aim && fightFor(food, lands, lord, town, aim, luck);
}

const LEAVES = 0.25, MARCHES = 1;
// Rules: protection 5, protection 6.
function leaves(food, lands, town, luck, tell) {
  const lord = landOf(lands, town.protector), strong = power(lands, town.name) / power(lands, lord.name);
  if (!luck.happens(LEAVES * more(quarrel(food, town.name, lord.name), 5) * more(strong, 1, 2))) return null;
  town.protector = null;
  tell({ what: 'a town leaves its protector', land: town.name, other: lord.name, why: 'a quarrel', who: town.ruler.id });
  if (!ready(food, lord) || !luck.happens(MARCHES * lord.ruler.ambition / 10 * less(strong, 1.5, 2))) return null;
  const attack = conquers(food, lands, lord, town, luck.at('back'));
  return attack && { ...attack, back: true };
}

const ASKS = 0.08, DANGER = 4, NEAR = 1000, NOBODY_ASKS = 4 * NEAR;
// A weak town with a large quarrel asks a much stronger neighbor. A protector with many towns seldom takes one more.
// Rule: protection 7.
function asks(food, lands, luck, tell) {
  const hated = foes(food), strong = powers(lands), many = {};
  for (const { protector } of lands) if (protector) many[protector] = (many[protector] ?? 0) + 1;
  for (const town of lands.filter(isTown)) {
    if (town.holder || town.protector || many[town.name]) continue;
    const danger = more(Math.max(0, ...hated(town.name).filter((name) => isFree(landOf(lands, name))).map((name) => quarrel(food, town.name, name))), DANGER);
    if (!danger) continue;
    const mine = strong[town.name], own = luck.at('asks', town.name);
    const lord = lands.filter((one) => one !== town && isFree(one) && !one.protector && km(town.name, one.name) < NOBODY_ASKS).find((one) => own.at(one.name).happens(ASKS * danger
      * less(km(town.name, one.name), NEAR) * more(strong[one.name] / mine, 2) * less(quarrel(food, town.name, one.name), 3) * 0.3 ** (many[one.name] ?? 0)));
    if (!lord) continue;
    town.protector = lord.name;
    many[lord.name] = (many[lord.name] ?? 0) + 1;
    feel(food, town.name, lord.name, -1);
    tell({ what: 'under protection', land: town.name, other: lord.name, how: 'asks', who: town.ruler.id });
  }
}

// A town lies between two places when the way over it is not much longer than the straight way.
const DETOUR = 0.2;
const known = new Map();
function between(town, one, two) {
  const all = known.get(`${one} ${two}`) ?? known.set(`${one} ${two}`, {}).get(`${one} ${two}`);
  return all[town] ??= less((straight(one, town) + straight(town, two)) / straight(one, two) - 1, DETOUR, 6);
}

const WANTS = 0.03, TAKES_IT = 0.8, SWEARS = 0.6, CUT = 0.2;
// A town between a protector and its protected towns looks like a target. The protector offers protection, then a pact, and then it uses force.
// Rules: protection 8, protection 9.
function onTheWay(food, lands, luck, tell) {
  const attacks = [], many = new Set(lands.map(({ protector }) => protector));
  const open = lands.filter((town) => isTown(town) && !town.holder && !town.protector && !many.has(town.name));
  for (const lord of lands.filter((one) => ready(food, one))) {
    const own = [lord.name, ...wardsOf(lands, lord.name).map(({ name }) => name)];
    if (own.length < 2) continue;
    for (const town of open) {
      // The pair of places of the protector that the town lies most between.
      const [strong, ward] = own.flatMap((one, i) => own.slice(i + 1).map((two) => [between(town.name, one, two), two])).reduce((best, pair) => (pair[0] > best[0] ? pair : best));
      if (!strong || own.includes(town.name) || town.holder || town.protector || wardsOf(lands, town.name).length || sworn(food, lord.name, town.name) || !ready(food, lord)) continue;
      const roll = luck.at('between', lord.name, town.name);
      if (!roll.happens(WANTS * strong * lord.ruler.ambition / 5)) continue;
      const likes = less(quarrel(food, town.name, lord.name), 3, 3);
      if (roll.happens(TAKES_IT * likes * more(power(lands, lord.name) / power(lands, town.name), 2, 2))) {
        town.protector = lord.name;
        tell({ what: 'under protection', land: town.name, other: lord.name, how: 'offered', who: town.ruler.id });
      } else if (town.ruler.id && roll.happens(SWEARS * likes)) {
        food.pacts.push({ towns: [lord.name, town.name], kind: 'defence', against: null, why: 'the way', since: food.year, rulers: [lord.ruler.id, town.ruler.id], ...term(food, lord.name, town.name) });
        tell({ what: 'a pact', land: lord.name, other: town.name, kind: 'defence', why: 'the way', who: lord.ruler.id, with: town.ruler.id });
      } else {
        town.store *= 1 - CUT;
        feel(food, town.name, lord.name, 2);
        tell({ what: 'a town refuses', land: town.name, other: lord.name, way: ward, who: lord.ruler.id });
        const attack = conquers(food, lands, lord, town, roll.at('war'));
        if (attack) attacks.push({ ...attack, way: ward });
      }
    }
  }
  return attacks;
}

// One year of all protected towns, after the harvests. Returns the attacks.
export function protectionYear(food, lands, luck, tell) {
  ends(lands, tell);
  pays(food, lands);
  resents(food, lands);
  const back = lands.filter(({ protector }) => protector).map((town) => leaves(food, lands, town, luck.at('leaves', town.name), tell)).filter(Boolean);
  asks(food, lands, luck, tell);
  return [...back, ...onTheWay(food, lands, luck, tell)];
}
