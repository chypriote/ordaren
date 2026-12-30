// Decides what happens around a war: what the loser and the winner do after it, what a peace hides, and who lies to start one.
import { risk } from '../realms/hold.mjs';
import { feel, fightFor, quarrel } from '../food/hunger.mjs';
import { decides } from '../people/seats.mjs';
import { isAdult, isAlive } from '../people/people.mjs';
import { saysNo } from '../people/refuses.mjs';
import { landIn as landOf } from '../shared/lists.mjs';
import { fresh } from '../shared/fresh.mjs';
import { less, more } from '../shared/scales.mjs';
import { NEWS, way } from '../shared/roads.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const isFree = (land) => Boolean(land?.ruler?.id) && !land.holder;

// The guards walk away with the army of the ruler, and so many of them stay.
const GUARDS_AT_HOME = 0.3, GUARDS = 0.03;
// Farther than this, the army of the ruler comes home too late in half of the cases.
const TOO_LATE = 600;
// Most towns that could rise wait for a worse ruler.
const SELDOM = 0.35;
// The army that marches leaves the other held towns with few guards.
// Rule: realms 18.
function rising(food, lands, event, luck, tell) {
  if (event.what !== 'a realm grows' || ['opens', 'bread'].includes(event.how)) return;
  const lord = event.land;
  for (const land of lands.filter(({ holder, name }) => holder === lord && name !== event.other)) {
    const own = luck.at('rising', land.name);
    const far = km(lord, land.name);
    const held = { km: far, people: land.people, guard: land.people * GUARDS * GUARDS_AT_HOME, loyalty: land.obeys, years: food.year - (land.since ?? 0), byForce: true, wanted: quarrel(food, lord, land.name) };
    if (!own.happens(SELDOM * risk(held))) continue;
    const free = own.happens(more(far, TOO_LATE, 2));
    const dead = free ? 0 : Math.round(land.people * own.near(0.02, 0.08));
    land.people -= dead;
    if (free) land.holder = null;
    land.obeys = free ? Math.min(9, land.obeys + 3) : Math.max(1, land.obeys - 1);
    feel(food, lord, land.name, 2);
    tell({ what: 'a held town rises', land: land.name, other: lord, free, dead });
  }
}

const SMALL = 0.002, SHORT_WAY = 400, PAYS = 0.02;
// A protected town has a small quarrel with a neighbor, and calls its protector. The two large ones fight, and the small one pays.
// Rule: war 32.
function smallQuarrel(food, lands, luck, tell) {
  const attacks = [];
  // A small town can have only a council.
  for (const small of lands.filter(({ ruler, holder }) => ruler && !holder)) {
    const protector = landOf(lands, small.protector), isNew = fresh(food, 'a small quarrel', small.name);
    if (!isFree(protector) || protector.hungry || food.year < protector.tired) continue;
    for (const other of lands) {
      if (other === protector || other === small || !isFree(other) || other.hungry || food.year < other.tired) continue;
      const own = luck.at('small', small.name, other.name);
      if (!own.happens(SMALL * (1 + quarrel(food, other.name, small.name)) * less(km(other.name, small.name), SHORT_WAY) * isNew)) continue;
      // The two large ones meet halfway, in the open.
      const aim = { town: protector.name, villages: true, km: Math.round(km(other.name, protector.name) / 2), hate: quarrel(food, other.name, protector.name) };
      const attack = fightFor(food, lands, other, protector, aim, own);
      if (!attack) continue;
      const dead = Math.round(small.people * PAYS);
      small.people -= dead;
      feel(food, other.name, small.name, 2);
      tell({ what: 'a small quarrel', land: small.name, other: other.name, to: protector.name, dead });
      attacks.push({ ...attack, small: small.name });
    }
  }
  return attacks;
}

const CALLS = { 'brigands rob villages': 0.12, raid: 0.03 };
const [WANTS_IT, LOYAL] = [7, 5];
// A robbed town calls a neighbor against the bandits. An ambitious neighbor with little loyalty keeps the gate.
// Rule: war 33.
function helperStays(food, lands, event, luck, tell) {
  const land = CALLS[event.what] && (event.what === 'raid' || event.won) && landOf(lands, event.land);
  if (!isFree(land) || !luck.at('calls', land.name).happens(CALLS[event.what] * fresh(food, 'a helper stays', land.name))) return;
  const near = lands.filter((one) => one !== land && isFree(one) && !one.hungry && food.year >= one.tired);
  if (!near.length) return;
  const own = luck.at('helper', land.name);
  const helper = own.pick(near, (one) => 1e9 / km(one.name, land.name) ** 3 / (1 + quarrel(food, one.name, land.name)));
  if (!own.happens(more(helper.ruler.ambition, WANTS_IT, 6) * less(helper.ruler.loyalty, LOYAL, 4))) return feel(food, helper.name, land.name, -1);
  Object.assign(land, { holder: helper.name, since: food.year, until: food.year + Math.round(own.near(5, 25)), obeys: Math.max(1, land.obeys - 1) });
  feel(food, helper.name, land.name, 3);
  tell({ what: 'a helper stays', land: land.name, other: helper.name, who: helper.ruler.id });
}

const HARD_PEACE = 0.15, MANY_DEAD = 300;
const sum = (dead) => (typeof dead === 'number' ? dead : Object.values(dead).reduce((all, n) => all + n, 0));
// Nobody took the town, and both sides are too tired to talk about the worst point. The children fight for it.
// Rule: war 34.
function hardPeace(food, event, luck, tell) {
  if (event.what !== 'attack' || event.town || event.villages) return;
  const towns = [event.who, event.land], hate = quarrel(food, ...towns);
  const own = luck.at('peace', ...towns);
  if (hate < 2 || food.peaces.some((peace) => towns.every((town) => peace.towns.includes(town))) || !own.happens(HARD_PEACE * more(sum(event.dead), MANY_DEAD, 2) * fresh(food, 'a peace with one hard sentence', event.land))) return;
  food.peaces.push({ towns, since: food.year, wakes: food.year + Math.round(own.near(20, 40)) });
  // A quarrel stands at 10 at most, but the feelings below it can go higher.
  while (quarrel(food, ...towns) > 1) feel(food, ...towns, 1 - quarrel(food, ...towns));
  tell({ what: 'a peace with one hard sentence', land: event.who, other: event.land });
}
// Rule: war 34.
function peaceWakes(food, tell) {
  food.peaces = food.peaces.filter(({ towns, since, wakes }) => {
    if (food.year < wakes) return true;
    feel(food, ...towns, 6);
    tell({ what: 'the old peace is read again', land: towns[0], other: towns[1], years: food.year - since });
    return false;
  });
}

const DAYS_TO_HEAR = 40, TALKS = 0.1;
// News walks. The rulers agree, but the letter arrives after the battle.
// Rule: war 36.
function lateLetter(food, event, luck, tell) {
  const [who, other, won] = event.what === 'attack' ? [event.who, event.land, event.town] : event.what === 'a realm grows' ? [event.land, event.other, event.won] : [];
  const dead = who ? sum(event.dead) : 0;
  if (!who || won || !dead) return;
  const days = km(who, other) / NEWS;
  if (!luck.at('letter', who, other).happens(TALKS * more(days, DAYS_TO_HEAR, 3) * fresh(food, 'the peace comes too late', who))) return;
  feel(food, who, other, 1.5);
  tell({ what: 'the peace comes too late', land: who, other, dead });
}

const LIES = 0.004, CLEVER = 7, NEIGHBOR = 1200, OUT = 0.05;
// A town that would be the next one to fall tells a lie, so that two larger neighbors fight each other.
// Rule: war 37.
function lie(food, lands, luck, tell) {
  food.lies = food.lies.filter(({ by, towns, since }) => {
    if (!luck.at('out', by, ...towns).happens(OUT)) return true;
    feel(food, ...towns, -4);
    for (const town of towns) feel(food, by, town, 3);
    tell({ what: 'a lie comes out', land: by, other: towns[0], to: towns[1], years: food.year - since });
    return false;
  });
  for (const small of lands.filter(isFree)) {
    const own = luck.at('lie', small.name);
    const near = lands.filter((one) => one !== small && isFree(one) && one.people > small.people && km(one.name, small.name) < NEIGHBOR);
    const fears = near.filter((one) => lands.some(({ holder }) => holder === one.name) || quarrel(food, one.name, small.name) >= 3);
    if (!fears.length || near.length < 2) continue;
    const { cleverness, loyalty } = small.ruler;
    if (food.lies.some(({ by }) => by === small.name) || !own.happens(LIES * more(cleverness, CLEVER, 6) * less(loyalty, 6, 4) * 4 * fresh(food, 'a lie sets two towns against each other', small.name))) continue;
    const one = own.pick(fears), two = own.pick(near.filter((other) => other !== one));
    feel(food, one.name, two.name, 4);
    food.lies.push({ by: small.name, towns: [one.name, two.name], since: food.year });
    tell({ what: 'a lie sets two towns against each other', land: small.name, other: one.name, to: two.name, who: small.ruler.id });
  }
}

// Who opens the gate has a name, when the world follows a person in the town with a cause.
// Rule: war 35.
function opensTheGate(food, event, luck, tell) {
  const [from, town] = event.what === 'attack' ? [event.who, event.land] : event.what === 'a realm grows' ? [event.land, event.other] : [];
  if (!town || !event.course?.some(({ end }) => end === 'traitor')) return;
  const ruler = decides(food.folk, town);
  const near = Object.values(food.folk.all).filter((one) => one.group === town && isAlive(one) && isAdult(food.folk, one) && !one.fled && one.id !== ruler?.id);
  const cause = (one) => (one.grudges?.some(({ who }) => who === ruler?.id) ? 'hate' : one.from?.group === from ? 'love' : null);
  const who = near.filter(cause);
  if (!who.length) return;
  const one = luck.at('gate', town).pick(who);
  tell({ what: 'a gate opens from inside', land: town, other: from, who: one.id, why: cause(one) });
}

const DAM = 0.03, DEEP_HATE = 5;
// The mills of Varagne live from dams. In a war between two of its cities, a dam can break, and the fields have no water again.
// Rule: war 38.
function damsBreak(food, lands, events, luck, tell) {
  for (const { land: town, who } of events.filter(({ what, region }) => what === 'attack' && region === 'Varagne')) {
    const land = lands.find(({ name }) => name === town), from = lands.find(({ name }) => name === who);
    const own = luck.at('dam', town, who);
    if (from?.region !== 'Varagne' || land.dry || !own.happens(DAM * more(quarrel(food, town, who), DEEP_HATE, 6))) continue;
    land.dry = food.year;
    land.fields *= 1 - own.near(0.1, 0.2);
    tell({ what: 'a war kills the water', land: town, other: who, region: land.region });
  }
}

// The captain who should have changed sides kept the word of the town.
function captains(food, { refused = [] }, luck, tell) {
  for (const { name, to, enemy, loyalty } of refused) saysNo(food, luck.at('captain', name, to), tell, loyalty, { land: name, other: to, holds: landOf(food.lands, name).ruler?.id, to: enemy, about: 'the other side' });
}

// Gives the fights that a small quarrel starts.
export function afterWars(food, lands, events, luck, tell) {
  damsBreak(food, lands, events, luck, tell);
  for (const event of [...events]) {
    captains(food, event, luck, tell);
    opensTheGate(food, event, luck, tell);
    rising(food, lands, event, luck, tell);
    helperStays(food, lands, event, luck, tell);
    hardPeace(food, event, luck, tell);
    lateLetter(food, event, luck, tell);
  }
  // Once in a year.
  if (food.half !== 1) return [];
  peaceWakes(food, tell);
  lie(food, lands, luck, tell);
  return smallQuarrel(food, lands, luck, tell);
}
