// Decides what the other towns do while two of them fight: who comes to help one side, and who takes a town whose fighters are away.
import { arrives, part, protectorOf } from './army.mjs';
import { dares, today } from '../towns/state.mjs';
import { fightFor, friendship, quarrel } from '../food/hunger.mjs';
import { partners } from './pacts.mjs';
import { way } from '../shared/roads.mjs';

// Farther away, the news comes too late. A town that is empty for some weeks needs an even nearer neighbor.
const HELPS = 2000, NEAR = 1500;
const km = (one, two) => way(one, two)?.km ?? Infinity;
// Who can send an army at all. The protector of a town already stands behind its walls, and does not take it.
const free = (food, lands, fighting) => lands.filter((one) => one.ruler?.id && !one.hungry && !one.holder && food.year >= one.tired
  && !fighting.some((name) => name === one.name || protectorOf(name) === one.name || lands.find((land) => land.name === name)?.ruler === one.ruler));

// An old quarrel with one of the two brings help to the other one, and so does a friendship. A brave ruler goes against an enemy, and a loyal one goes for a friend.
const HATES = 4, LIKES = 1.5, CLEARLY = 2, AGAINST_AN_ENEMY = 0.014, FOR_A_FRIEND = 0.04, SENDS = 0.6;
// A friend is rare, so a small friendship counts as much as a larger quarrel.
const FRIEND_COUNTS = 2;
// Rule: war 25.
export function helpers(food, lands, [who, land], luck, sworn = []) {
  const now = today({ lands }), helps = {}, against = {};
  for (const one of free(food, lands, [who, land, ...sworn])) {
    if (Math.min(km(one.name, who), km(one.name, land)) > HELPS) continue;
    const [first, second] = [[who, land], [land, who]].map(([friend, enemy]) => {
      const hate = quarrel(food, one.name, enemy), likes = friendship(food, one.name, friend);
      return { friend, enemy, likes, wish: hate + FRIEND_COUNTS * likes, comes: (hate >= HATES ? AGAINST_AN_ENEMY * hate * one.ruler.courage : 0) + (likes >= LIKES ? FOR_A_FRIEND * likes * one.ruler.loyalty : 0) };
    });
    const { friend, enemy, likes, comes: wants } = first.wish > second.wish ? first : second;
    if (Math.abs(first.wish - second.wish) < CLEARLY || !luck.happens(wants)) continue;
    const comes = arrives(one.name, land, km(one.name, land), [], now);
    (helps[friend] ??= []).push({ ...comes, fighters: part(comes.fighters, SENDS) });
    against[one.name] = { friend, enemy, likes: likes >= LIKES };
  }
  return { helps, against };
}

// The towns whose fighters are away in this fight.
const away = (event) => ({
  attack: () => (event.empty ? [] : [event.who, ...(event.villages || !event.won ? [event.land] : [])]),
  'a realm grows': () => (['opens', 'bread'].includes(event.how) ? [] : [event.land]),
  'the others unite': () => event.lords,
})[event.what]?.() ?? [];

// Most often, an old enemy uses the day. A ruler with much ambition sometimes does it without a quarrel.
const REVENGE = 0.022, GREED = 0.012;
// A ruler who goes away to take more towns thinks of the own walls first.
const GUARDED = 0.4;
const wish = (food, { name, ruler }, town) => {
  const hate = quarrel(food, name, town);
  return (hate >= HATES ? REVENGE * ruler.ambition * (hate - 2) : 0) + (friendship(food, name, town) < LIKES ? GREED * Math.max(0, ruler.ambition - 4) : 0);
};
// Rule: war 26.
export function takesEmpty(food, lands, event, luck) {
  const list = away(event);
  if (!list.length) return null;
  const fighting = [event.who, event.land, event.other, ...(event.lords ?? [])].filter((name) => lands.some((land) => land.name === name));
  for (const name of list) {
    const land = lands.find((one) => one.name === name);
    if (!land?.ruler) continue;
    const near = free(food, lands, fighting).filter((one) => one.region === land.region && one.name !== land.holder && km(one.name, name) <= NEAR && !partners(food, name).some((partner) => partner.name === one.name));
    const who = near.find((one) => luck.happens((event.what === 'attack' ? 1 : GUARDED) * dares(land) * wish(food, one, name)));
    if (!who) continue;
    const enemy = [event.other, event.who, event.land].find((other) => other && other !== name);
    const end = fightFor(food, lands, who, land, { town: name, km: km(who.name, name), hate: quarrel(food, who.name, name) }, luck, { empty: true });
    if (end) return { ...end, hates: quarrel(food, who.name, name) - 1 >= HATES, empty: event.lords?.includes(name) ? event.land : enemy };
  }
  return null;
}
