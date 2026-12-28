// Decides what the other towns do while two of them fight: who comes to help one side, and who takes a town whose fighters are away.
import { arrives, part, protectorOf } from './army.mjs';
import { dares, today } from '../towns/state.mjs';
import { fightFor, quarrel } from '../food/hunger.mjs';
import { way } from '../shared/roads.mjs';

// Farther away, the news comes too late. A town that is empty for some weeks needs an even nearer neighbor.
const HELPS = 2000, NEAR = 1500;
const km = (one, two) => way(one, two)?.km ?? Infinity;
// Who can send an army at all. The protector of a town already stands behind its walls, and does not take it.
const free = (food, lands, fighting) => lands.filter((one) => one.ruler?.id && !one.hungry && !one.holder && food.year >= one.tired
  && !fighting.some((name) => name === one.name || protectorOf(name) === one.name || lands.find((land) => land.name === name)?.ruler === one.ruler));

// An old quarrel with one of the two brings help to the other one.
const HATES = 4, CLEARLY = 2, COMES = 0.014, SENDS = 0.6;
// Rule: war 25.
export function helpers(food, lands, [who, land], luck) {
  const now = today({ lands }), helps = {}, against = {};
  for (const one of free(food, lands, [who, land])) {
    if (Math.min(km(one.name, who), km(one.name, land)) > HELPS) continue;
    const [first, second] = [who, land].map((name) => quarrel(food, one.name, name));
    const hate = Math.max(first, second);
    if (hate < HATES || Math.abs(first - second) < CLEARLY || !luck.happens(COMES * hate * one.ruler.courage)) continue;
    const [friend, enemy] = first > second ? [land, who] : [who, land];
    const comes = arrives(one.name, land, km(one.name, land), [], now);
    (helps[friend] ??= []).push({ ...comes, fighters: part(comes.fighters, SENDS) });
    against[one.name] = { friend, enemy };
  }
  return { helps, against };
}

// The towns whose fighters are away in this fight.
const away = (event) => ({
  attack: () => (event.empty ? [] : [event.who, ...(event.villages || !event.won ? [event.land] : [])]),
  'a realm grows': () => (['opens', 'bread'].includes(event.how) ? [] : [event.land]),
  'the others unite': () => event.lords,
})[event.what]?.() ?? [];

// Somebody with ambition looks for a town with nobody on the walls. Hate makes it easier, but it is not necessary.
const TAKES = 0.025;
// A ruler who goes away to take more towns thinks of the own walls first.
const GUARDED = 0.4;
// Rule: war 26.
export function takesEmpty(food, lands, event, luck) {
  const list = away(event);
  if (!list.length) return null;
  const fighting = [event.who, event.land, event.other, ...(event.lords ?? [])].filter((name) => lands.some((land) => land.name === name));
  for (const name of list) {
    const land = lands.find((one) => one.name === name);
    if (!land?.ruler) continue;
    const near = free(food, lands, fighting).filter((one) => one.region === land.region && one.name !== land.holder && km(one.name, name) <= NEAR);
    const who = near.find((one) => luck.happens((event.what === 'attack' ? 1 : GUARDED) * TAKES * Math.max(0, one.ruler.ambition - 4) * (1 + quarrel(food, one.name, name) / 5) * dares(land)));
    if (!who) continue;
    const enemy = [event.other, event.who, event.land].find((other) => other && other !== name);
    const end = fightFor(food, lands, who, land, { town: name, km: km(who.name, name), hate: quarrel(food, who.name, name) }, luck, { empty: true });
    if (end) return { ...end, empty: event.lords?.includes(name) ? event.land : enemy };
  }
  return null;
}
