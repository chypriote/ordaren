// Decides what people do when a town and its villages have too little grain: who helps, who attacks, who rises, and what bandits take.
import { LOAD, PULLER_EATS } from './village.mjs';
import { less, more } from '../shared/scales.mjs';
import { FOOT, PLACES, way } from '../shared/roads.mjs';
import { change, fullName } from '../people/people.mjs';
import { withNames } from '../people/generations.mjs';
import { leads, overthrow } from '../people/seats.mjs';
import { attracts, grudge, grudgesOf, OLD_QUARREL, targets } from '../war/target.mjs';
import { course, rule, war } from '../war/war.mjs';
import { dares, letsIn, today } from '../towns/state.mjs';
import { caughtIn } from '../war/battle.mjs';
import { helpers } from '../war/others.mjs';
import { companyArmy, hired, settle } from '../companies/companies.mjs';
import { breaks, called, fears, keepsWord } from '../war/pacts.mjs';
import { army, march, protectorOf, seatOf, size } from '../war/army.mjs';
import { marchOf } from '../orders/splits.mjs';
import { wards } from '../protection/protection.mjs';
import { caution, cutsSiege, fed, onTheWay } from '../war/supply.mjs';

// A hungry town asks a neighbor. It asks seldom when the way is longer than this, when the store is emptier, or when the quarrel is larger.
const FAR = 1200, NOBODY_ASKS = 4 * FAR, A_FULL_STORE = 0.4, NOT_AN_ENEMY = 4;
// Such a quarrel is old enough for an attack.
const HATES = 5;

// Each name of two towns is made one time, because a new text is slow to look up.
const pairs = new Map();
const pair = (one, two) => {
  let of = pairs.get(one);
  if (!of) pairs.set(one, of = new Map());
  let both = of.get(two);
  if (both === undefined) of.set(two, both = one < two ? `${one} and ${two}` : `${two} and ${one}`);
  return both;
};
// The quarrel between two towns, from 0 to 10: the one of the first day, with what happened since then.
export const quarrel = (food, one, two) => Math.min(10, Math.max(0, grudge(one, two) + (food.feelings[pair(one, two)] ?? 0)));
// How much two towns like each other, from 0 to 10: they gave grain or help, or their families married. An old quarrel must be gone first.
export const friendship = (food, one, two) => Math.min(10, Math.max(0, -grudge(one, two) - (food.feelings[pair(one, two)] ?? 0)));
export const feel = (food, one, two, change) => { food.feelings[pair(one, two)] = (food.feelings[pair(one, two)] ?? 0) + change; };
// Gives a function that says with whom a town has a quarrel. Most towns have none, so this is much shorter than to ask all of them.
export function foes(food) {
  const found = new Map(), add = (one, two) => (found.get(one) ?? found.set(one, new Set(grudgesOf(one))).get(one)).add(two);
  for (const [both, much] of Object.entries(food.feelings)) if (much > 0) { const [one, two] = both.split(' and '); add(one, two); add(two, one); }
  return (town) => [...found.get(town) ?? grudgesOf(town)].filter((other) => quarrel(food, town, other) > 0);
}
const near = (one, two) => way(one.name, two.name)?.km ?? Infinity;

// The towns that a hungry town can ask, the nearest first.
const asked = {};
const nearest = (town) => asked[town] ??= new Map(PLACES.filter(({ n, t }) => n !== town && t !== 'soren').map(({ n }) => [n, way(n, town).km]).filter(([, km]) => km < NOBODY_ASKS)
  .sort((one, two) => one[1] - two[1]).map(([name], i) => [name, i]));
// Neighbors with full stores give grain to a hungry town. "missing" is in tons. A loyal ruler gives more, and an ambitious one keeps it.
// Rule: food 8.
export function help(food, land, lands, missing, luck) {
  const events = [];
  let left = missing;
  const order = nearest(land.name), others = lands.filter((one) => one !== land && one.ruler && !one.hungry && order.has(one.name))
    .sort((one, two) => order.get(one.name) - order.get(two.name));
  for (const one of others) {
    if (left <= 0) break;
    const hate = quarrel(food, one.name, land.name), km = near(one, land);
    if (!luck.happens(less(km, FAR) * more(one.store / one.full, A_FULL_STORE) * less(hate, NOT_AN_ENEMY, 6))) continue;
    // The people who pull the carts eat a part of the grain on the way.
    const eaten = 2 * km / FOOT * PULLER_EATS / LOAD;
    if (eaten >= 1) continue;
    const { loyalty, ambition } = one.ruler;
    if (!luck.happens(Math.max(0.05, 0.08 * loyalty + 0.04 * (one.trust - 5) - 0.04 * (ambition - 5) - 0.1 * hate))) {
      events.push({ what: 'keeps', land: one.name, region: one.region, to: land.name, ruler: fullName(one.ruler) });
      feel(food, one.name, land.name, 0.5);
      continue;
    }
    const gives = Math.min(left / (1 - eaten), one.store * 0.04 * loyalty);
    one.store -= gives;
    left -= gives * (1 - eaten);
    feel(food, one.name, land.name, -1);
    events.push({ what: 'shares', land: one.name, region: one.region, to: land.name, ruler: fullName(one.ruler), tons: gives });
  }
  return { arrives: missing - Math.max(0, left), events };
}

// Where the hungry go: to a near and large land that has enough food, or to Nocant, where the knights take everybody.
// The food that people carry is for 60 days, so fewer and fewer of them go when the way is longer than this.
const NOCANT = 20000, TOO_FAR = 2500;
// Rule: food 12.
export function goal(from, lands, luck) {
  const start = from.name === 'the crevices' ? 'Nocant' : from.name;
  const open = [...lands.filter((land) => !land.hungry && land !== from && land.region !== 'the crevices'), { name: 'Nocant', people: NOCANT }]
    .map((land) => ({ name: land.name, people: land.people * letsIn(land), km: way(start, land.name)?.km }))
    .filter(({ people, km }) => people && km > 0);
  const place = luck.pick(open, ({ people, km }) => people / (km * km * km));
  return luck.happens(less(place.km, TOO_FAR)) ? place.name : null;
}

// People who saw a death in public are afraid for some years.
const AFRAID = 0.5;
const ANGRY = 0.13, LOVES_NOBODY = 3.3;
// Hungry people rise against a ruler whom they do not love.
// Rule: food 10.
export function rises(land, miss, luck, year = 0) {
  if (!luck.happens(ANGRY * less(land.obeys, LOVES_NOBODY) * Math.min(1, miss * 5) * (11 - land.ruler.loyalty) / 6 * (land.afraid > year ? AFRAID : 1))) return null;
  return revolt(land, luck);
}

// How a revolt ends.
export function revolt(land, luck) {
  const { loyalty, courage } = land.ruler;
  const how = luck.pick(['gives in', 'beats them', 'falls'], (end) => ({ 'gives in': loyalty, 'beats them': courage + land.obeys / 2, falls: 7 - land.obeys })[end]);
  const dead = how === 'gives in' ? 0 : Math.round(land.people * luck.near(0.001, 0.006));
  return { what: 'rising', land: land.name, region: land.region, ruler: land.ruler.id ? fullName(land.ruler) : '', how, dead };
}

// What a revolt changes.
export function follows({ folk }, land, rising, luck, tell) {
  land.people -= rising.dead;
  land.obeys += { 'gives in': 2, 'beats them': 0.5, falls: 3 }[rising.how];
  if (rising.how === 'falls' && land.ruler.id) overthrow(folk, land.name, luck, (next) => { rising.next = withNames(folk, next); });
  else change(folk, land.ruler, 'loyalty', rising.how === 'gives in' ? 1 : -1, rising.how === 'gives in' ? 'Gave in to a revolt' : 'Let the guards kill people who rose');
  tell(rising);
}

// Of the times when an enemy would attack a hungry town, so many also come when a child rules or a family has just ended.
const WEAK_SEAT = 0.4;
// An old enemy sees that the town is weak. The fight goes as in war.mjs, but hungry fighters have less hope, and the stores are nearly empty.
// Rules: food 9, war 41.
export function attacked(food, land, lands, luck, hungry = true) {
  const enemies = lands.filter((one) => one.ruler && one !== land && !one.hungry && !one.holder && one.name !== land.holder && food.year >= one.tired && one.ruler !== land.ruler && quarrel(food, one.name, land.name) > 0);
  const who = enemies.find((one) => luck.happens((hungry ? 1 : WEAK_SEAT) * dares(land) * fears(food, land.name) * keepsWord(food, one.name, land.name, one.ruler.loyalty) * caution(food, one.name, land.name) * attracts(land, one.ruler, one) * 0.0055 * one.ruler.ambition * quarrel(food, one.name, land.name) * more(quarrel(food, one.name, land.name), HATES, 6)));
  if (!who) return null;
  const aim = aimFor(lands, who, land, luck);
  return aim ? fightFor(food, lands, who, land, aim, luck, { hungry }) : null;
}

// Two with an old quarrel fight for the villages between them, and the others for the town.
export function aimFor(lands, who, land, luck) {
  const aims = targets(who.name, [], today({ lands })).filter(({ town }) => town === land.name);
  return aims.find(({ villages, hate }) => villages && luck.at('villages', who.name, land.name).happens(more(hate, OLD_QUARREL, 8))) ?? aims.find(({ villages }) => !villages);
}

// The fight itself, with everybody who comes to help, as an event. "empty" says that the fighters of the town are away.
export function fightFor(food, lands, who, land, aim, luck, { hungry = false, empty = false } = {}) {
  // The rolls of a fight are its own, so a long one does not change what comes after it.
  const own = luck.at('fight', who.name, land.name), now = today({ lands });
  const { helps, against, broken: words, refused } = called(food, lands, [who.name, land.name], own.at('pacts'));
  if (!empty) {
    const others = helpers(food, lands, [who.name, land.name], own.at('help'), [...Object.keys(against), ...words.map(({ name }) => name)]);
    for (const [side, armies] of Object.entries(others.helps)) (helps[side] ??= []).push(...armies);
    Object.assign(against, others.against);
  }
  // Protected towns come to the walls of their protector, and not to a fight for villages.
  if (!empty && !aim.villages) {
    const owed = wards(food, lands, [who.name, land.name], [...Object.keys(against), ...words.map(({ name }) => name)], own.at('wards'));
    if (owed.helps.length) (helps[land.name] ??= []).push(...owed.helps);
    Object.assign(against, owed.against);
  }
  // A company counts in the army of the ruler who pays it, or of the other side when its captain changes.
  const strength = (side) => size(army(side, 0, now)) + (helps[side] ?? []).reduce((all, one) => all + size(one), 0);
  const hires = empty || aim.villages ? [] : hired(food, lands, [who.name, land.name], strength, own.at('companies'));
  for (const { company, side, offer } of hires) if (!offer || offer.fights) (helps[side] ??= []).push(companyArmy(company, land.name));
  const leaders = food.folk ? Object.fromEntries([who.name, land.name].map((name) => [name, leads(food.folk, name)])) : {};
  // Each army walks to the fight. For villages, the two armies meet halfway on the same road.
  const roads = {}, walk = (name, to) => onTheWay(food, name, to, own.at('way', name));
  roads[who.name] = walk(who.name, land.name);
  if (roads[who.name].home) return null;
  roads[who.name].cuts = () => cutsSiege(food, army(who.name, aim.km, now), who.name, land.name, own.at('camp'));
  for (const [side, armies] of Object.entries(helps)) helps[side] = armies.flatMap((one) => {
    const way = walk(one.name, land.name);
    if (way.home) { delete against[one.name]; return []; }
    return [fed(one, way)];
  });
  const end = war(who.name, [], own, { aim, hungry, empty, leaders, helps, roads, now });
  if (end.how === 'stays at home') return null;
  const fights = [end.fight, end.then?.fight].filter(Boolean);
  const camp = (end.camp ?? end.then?.camp)?.dead;
  const dead = (name) => fights.reduce((all, { sides }) => all + (sides.find((side) => side.name === name)?.dead ?? 0), Math.round(camp?.[name === who.name ? 'attacker' : 'defender'] ?? 0));
  // The leader can fall in the battle or in the duel.
  const fallen = [who.name, land.name].filter((name) => leaders[name] && (fights.some(({ sides }) => sides.find((side) => side.name === name)?.fallen.includes(leaders[name].name))
    || [end.duel, end.then?.duel].some((duel) => duel?.fight.end === 'dies' && duel.fight.loser === leaders[name].name)));
  const broken = [end.duel, end.then?.duel].find((duel) => duel && !duel.kept);
  const town = aim.villages ? Boolean(end.then?.won) : end.won;
  feel(food, who.name, land.name, 1);
  breaks(food, words);
  // The dead of a side come from all who stand there. A shared enemy makes friends.
  const lost = Object.fromEntries([who.name, land.name].flatMap((name) => {
    const whole = dead(name), others = helps[name] ?? [];
    const all = size(aim.villages || name === who.name ? army(name, aim.km, now) : army(name, 0, now)) + others.reduce((sum, one) => sum + size(one), 0);
    const theirs = others.map((one) => [one.name, Math.round(whole * size(one) / all)]);
    return [[name, whole - theirs.reduce((sum, [, n]) => sum + n, 0)], ...theirs];
  }));
  const companies = hires.map((hire) => {
    const { company, by, side, changes, offer } = hire, dead = lost[company.name] ?? 0;
    delete lost[company.name];
    settle(food, lands, hire, dead);
    return { company: company.name, by, side, changes, ...(offer && { offer: { from: offer.from, takes: offer.takes, fights: offer.fights } }) };
  });
  for (const [name, { friend, enemy }] of Object.entries(against)) { feel(food, name, friend, -1); feel(food, name, enemy, 0.5); }
  // The protector of the town comes from a stronghold, and everybody who helps comes from home. Two who fight for villages meet halfway.
  const protector = protectorOf(land.name, now);
  const guards = aim.villages || !protector || seatOf(protector) === land.name ? [] : (food.orders?.all[protector] ? marchOf(food, land.name, protector) : march(land.name, protector));
  const armies = [...march(land.name, who.name), ...(aim.villages ? march(who.name, land.name) : guards), ...march(land.name, ...Object.keys(against))];
  return { what: 'attack', armies, km: aim.km, meets: Boolean(aim.villages), course: course(end), against, land: land.name, region: land.region, who: who.name, won: end.won, town, villages: end.won ? aim.villages && end.villages : 0, duel: end.how === 'duel', ...(companies.length && { companies }), broke: broken?.loser, broken: words, refused, fallen, caught: fights.map(caughtIn), leaders, hungry, dead: lost, obeys: town ? rule(aim, aim.km, own, now).years : 0 };
}

// Bandits take grain. A hungry town has fewer guards on the road, and hungry people become bandits near their home.
const RAIDS = 0.02;
// Rule: food 11.
export function raid(food, land, luck) {
  const more = food.bandits[land.region] / food.firstBandits[land.region];
  if (!luck.happens(Math.min(0.5, RAIDS * more * (land.hungry ? 4 : 1)))) return null;
  const tons = land.store * luck.near(0.02, 0.1);
  return { what: 'raid', land: land.name, region: land.region, tons };
}
