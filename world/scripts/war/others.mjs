// Decides what the other towns do while two of them fight: who comes to help one side, and who takes a town whose fighters are away.
import { arrives, part, pullers } from './army.mjs';
import { dares, today } from '../towns/state.mjs';
import { fightFor, friendship, quarrel } from '../food/hunger.mjs';
import { attracts } from './target.mjs';
import { keepsWord } from './pacts.mjs';
import { landIn } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';

// Farther away, the news often comes too late. A town that is empty for some weeks needs an even nearer neighbor.
const HELPS = 2000, NEAR = 1500;
const km = (one, two) => way(one, two)?.km ?? Infinity;
// Who can send an army at all. The protector of a town already stands behind its walls, and does not take it.
const free = (food, lands, fighting) => {
  const fights = new Set(fighting), sides = fighting.map((name) => landIn(lands, name)).filter(Boolean);
  const theirs = new Set(sides.map(({ protector }) => protector)), rulers = new Set(sides.map(({ ruler }) => ruler));
  return lands.filter((one) => one.ruler?.id && !one.hungry && !one.holder && food.year >= one.tired && !fights.has(one.name) && !theirs.has(one.name) && !rulers.has(one.ruler));
};

// An old quarrel with one of the two brings help to the other one, and so does a friendship. A brave ruler goes against an enemy, and a loyal one goes for a friend.
const HATES = 4, LIKES = 1.5, CLEARLY = 2, AGAINST_AN_ENEMY = 0.036, FOR_A_FRIEND = 0.055, SENDS = 0.6;
// A friend is rare, so a small friendship counts as much as a larger quarrel.
const FRIEND_COUNTS = 2;
// Rule: war 25.
export function helpers(food, lands, [who, land], luck, sworn = []) {
  const now = today({ lands }), helps = {}, against = {};
  for (const one of free(food, lands, [who, land, ...sworn])) {
    const far = km(one.name, land);
    const [first, second] = [[who, land], [land, who]].map(([friend, enemy]) => {
      const hate = quarrel(food, one.name, enemy), likes = friendship(food, one.name, friend);
      return { friend, enemy, likes, wish: hate + FRIEND_COUNTS * likes, comes: AGAINST_AN_ENEMY * hate * one.ruler.courage * more(hate, HATES) + FOR_A_FRIEND * likes * one.ruler.loyalty * more(likes, LIKES) };
    });
    const { friend, enemy, likes, comes: wants } = first.wish > second.wish ? first : second;
    const comes = arrives(one.name, land, far, [], now);
    // The army walks to the fight, and on a long way more of its people must pull the carts. Who likes or hates both nearly the same seldom comes.
    if (!luck.happens(wants * less(far, HELPS) * (1 - pullers(comes.days)) * more(Math.abs(first.wish - second.wish), CLEARLY))) continue;
    (helps[friend] ??= []).push({ ...comes, fighters: part(comes.fighters, SENDS) });
    against[one.name] = { friend, enemy, likes: likes > 0 };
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
const REVENGE = 0.015, GREED = 0.11;
// A ruler who goes away to take more towns thinks of the own walls first.
const GUARDED = 0.4;
const wish = (food, taker, land) => {
  const { name, ruler } = taker;
  const town = land.name, hate = quarrel(food, name, town);
  return REVENGE * ruler.ambition * hate * more(hate, HATES) + GREED * more(ruler.ambition, 9, 6) * less(friendship(food, name, town), LIKES) * attracts(land, ruler, taker);
};
// Rules: war 26, war 41.
export function takesEmpty(food, lands, event, luck) {
  const list = away(event);
  if (!list.length) return null;
  const fighting = [event.who, event.land, event.other, ...(event.lords ?? [])].filter((name) => landIn(lands, name));
  for (const name of list) {
    const land = landIn(lands, name);
    if (!land?.ruler) continue;
    const near = free(food, lands, fighting).filter((one) => one.region === land.region && one.name !== land.holder);
    const who = near.find((one) => luck.happens((event.what === 'attack' ? 1 : GUARDED) * dares(land) * keepsWord(food, one.name, name, one.ruler.loyalty) * less(km(one.name, name), NEAR) * wish(food, one, land)));
    if (!who) continue;
    const enemy = [event.other, event.who, event.land].find((other) => other && other !== name);
    const end = fightFor(food, lands, who, land, { town: name, km: km(who.name, name), hate: quarrel(food, who.name, name) }, luck, { empty: true });
    if (end) return { ...end, hates: quarrel(food, who.name, name) - 1 >= HATES, empty: event.lords?.includes(name) ? event.land : enemy };
  }
  return null;
}
