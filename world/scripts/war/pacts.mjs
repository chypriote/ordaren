// Decides which towns swear to help each other, who comes on the day when it is necessary, who breaks the word, and when a pact ends.
import { arrives, part, protectorOf } from './army.mjs';
import { today } from '../towns/state.mjs';
import { feel, friendship, quarrel } from '../food/hunger.mjs';
import { way } from '../shared/roads.mjs';

// Farther away, the help comes too late.
const NEAR = 2000;
const near = (one, two) => (way(one, two)?.km ?? Infinity) <= NEAR;
const landOf = ({ lands }, town) => lands.find(({ name }) => name === town);
const held = ({ lands }, lord) => lands.filter(({ holder }) => holder === lord).map(({ name }) => name);
// A town that obeys somebody else cannot swear anything.
const isFree = (land) => Boolean(land?.ruler?.id) && !land.holder;

export const partners = (food, town) => food.pacts.filter(({ towns }) => towns.includes(town)).map((pact) => ({ pact, name: pact.towns.find((name) => name !== town) }));
export const sworn = (food, one, two) => food.pacts.find(({ towns }) => towns.includes(one) && towns.includes(two));

const HATES = 4, LIKES = 1.5, FRIENDS = 3, GROWS = 2;
// What brings two towns together: a ruler near both who takes one town after the other, or an enemy of both.
function danger(food, one, two) {
  const realm = food.lands.find(({ name }) => name !== one && name !== two && held(food, name).length >= GROWS && [one, two].every((town) => [name, ...held(food, name)].some((other) => near(other, town))));
  if (realm) return { against: realm.name, why: 'a realm' };
  const [enemy] = food.lands.filter(({ name, ruler }) => ruler && name !== one && name !== two && [one, two].every((town) => quarrel(food, town, name) >= HATES))
    .sort((a, b) => quarrel(food, one, b.name) + quarrel(food, two, b.name) - quarrel(food, one, a.name) - quarrel(food, two, a.name));
  return enemy ? { against: enemy.name, why: 'an enemy' } : null;
}

// Good friends also fight against the worst enemy of only one of them.
const WORST = 5;
function forAFriend(food, one, two) {
  const [worst] = food.lands.filter(({ name, ruler }) => ruler && name !== one && name !== two).map(({ name }) => ({ name, hate: Math.max(quarrel(food, one, name), quarrel(food, two, name)), like: Math.max(friendship(food, one, name), friendship(food, two, name)) }))
    .filter(({ hate, like }) => hate >= WORST && !like).sort((a, b) => b.hate - a.hate);
  return worst ? { against: worst.name, why: 'a friend' } : null;
}

// The danger makes people swear sooner. Two who already swore to defend each other can want more.
const SWEARS = 0.05, SOONER = { 'a realm': 0.6, 'an enemy': 2, 'a friend': 2, friends: 1 }, MOST = 2, TRUSTS = 2, ALLIES = 1, BECOMES_MORE = 0.15;
// Rules: war 27, war 28.
function swear(food, luck, tell) {
  const { lands, pacts, year } = food;
  // Nobody swears to help a ruler who takes the towns of others.
  const all = lands.filter((land) => isFree(land) && held(food, land.name).length < GROWS);
  for (const [i, one] of all.entries()) for (const two of all.slice(i + 1)) {
    if (!near(one.name, two.name) || quarrel(food, one.name, two.name) >= TRUSTS || one.ruler === two.ruler) continue;
    // The protector of a town already comes to help it.
    if (protectorOf(one.name) === two.name || protectorOf(two.name) === one.name) continue;
    const own = luck.at(one.name, two.name), like = friendship(food, one.name, two.name), before = sworn(food, one.name, two.name);
    const about = danger(food, one.name, two.name) ?? (like >= FRIENDS ? forAFriend(food, one.name, two.name) : null);
    const kind = (about?.why === 'an enemy' && like >= ALLIES) || about?.why === 'a friend' ? 'alliance' : 'defence';
    if (before ? before.kind === kind || kind === 'defence' || !own.happens(BECOMES_MORE)
      : (!about && like < FRIENDS) || [one, two].some(({ name }) => partners(food, name).length >= MOST)
        || !own.happens(SWEARS * SOONER[about?.why ?? 'friends'] * (one.ruler.cleverness + two.ruler.cleverness) / 10 * (one.trust + two.trust) / 10)) continue;
    const pact = { towns: [one.name, two.name], kind, against: about?.against ?? null, since: year, rulers: [one.ruler.id, two.ruler.id] };
    if (before) Object.assign(before, pact); else pacts.push(pact);
    feel(food, one.name, two.name, -1);
    tell({ what: 'a pact', land: one.name, other: two.name, kind, against: pact.against, why: about?.why ?? 'friends', who: one.ruler.id, with: two.ruler.id });
  }
}

const AGAIN = 0.35, CALM_YEARS = 10, FORGOTTEN = 0.15;
// Rule: war 30.
function end(food, luck, tell) {
  food.pacts = food.pacts.filter((pact) => {
    const [one, two] = pact.towns.map((town) => landOf(food, town)), own = luck.at('ends', ...pact.towns);
    if (!isFree(one) || !isFree(two)) return false;
    const over = (why, land = one, other = two) => { tell({ what: 'a pact ends', land: land.name, other: other.name, why, who: land.ruler.id, kind: pact.kind }); return false; };
    if (quarrel(food, one.name, two.name) >= HATES) return over('a quarrel');
    const isStill = Boolean(danger(food, one.name, two.name));
    // The word binds a person, not a town. So each new ruler must swear again.
    for (const [i, land] of [one, two].entries()) if (land.ruler.id !== pact.rulers[i]) {
      if (!own.happens(AGAIN + 0.06 * land.ruler.loyalty + (isStill ? 0.2 : 0))) return over('a new ruler', land, i ? one : two);
      pact.rulers[i] = land.ruler.id;
    }
    return isStill || food.year - pact.since < CALM_YEARS || friendship(food, one.name, two.name) >= LIKES || !own.happens(FORGOTTEN) || over('no danger');
  });
}

export function pactsYear(food, luck, tell) {
  end(food, luck, tell);
  swear(food, luck, tell);
}

// So many of the fighters go with a partner. The others guard the own walls.
const SENDS = 0.8, COMES = 0.5, BETRAYS = 0.03;
// Everybody who swore to help one of the two. Some come, some stay at home, and some take the other side.
// Rule: war 29.
export function called(food, lands, [who, land], luck) {
  const helps = {}, against = {}, broken = [], now = today({ lands });
  if (sworn(food, who, land)) broken.push({ name: who, to: land, how: 'attacks' });
  for (const [side, enemy] of [[land, who], [who, land]]) for (const { pact, name } of partners(food, side)) {
    // A pact to defend each other is no reason to attack somebody.
    if (name === enemy || (side === who && (pact.kind !== 'alliance' || pact.against !== land))) continue;
    const one = lands.find((other) => other.name === name);
    // Hungry or tired people cannot come, and who swore to help both sides stays at home. Nobody calls this a broken word.
    if (!isFree(one) || one.hungry || food.year < one.tired || sworn(food, name, enemy)) continue;
    const { loyalty, ambition } = one.ruler, own = luck.at(name);
    const betrays = own.happens(BETRAYS * Math.max(0, 6 - loyalty) * Math.max(0, ambition - 4));
    if (!betrays && !own.happens(COMES + 0.06 * loyalty)) { broken.push({ name, to: side, how: 'stays' }); continue; }
    if (betrays) broken.push({ name, to: side, how: 'betrays' });
    const [friend, other] = betrays ? [enemy, side] : [side, enemy];
    const comes = arrives(name, land, way(name, land).km, [], now);
    (helps[friend] ??= []).push({ ...comes, fighters: part(comes.fighters, SENDS) });
    against[name] = { friend, enemy: other, ...(betrays ? { betrays } : { sworn: true }) };
  }
  return { helps, against, broken };
}

// A broken word ends the pact, and nobody forgets it soon.
const HATE = { stays: 2, attacks: 4, betrays: 6 };
export function breaks(food, broken) {
  for (const { name, to, how } of broken) {
    food.pacts = food.pacts.filter(({ towns }) => !(towns.includes(name) && towns.includes(to)));
    feel(food, name, to, HATE[how]);
  }
}

// An enemy thinks twice about a town with partners.
const KEEPS_AWAY = 0.7;
export const fears = (food, town) => KEEPS_AWAY ** partners(food, town).length;

// Two allies do not always wait for a good day.
const TOGETHER = 0.02;
// Rule: war 28.
export function plan(food, lands, luck) {
  for (const { towns, kind, against } of food.pacts) {
    const target = lands.find(({ name }) => name === against), both = towns.map((town) => lands.find(({ name }) => name === town));
    if (kind !== 'alliance' || !isFree(target) || both.some((one) => !isFree(one) || one.hungry || food.year < one.tired)) continue;
    const [first] = both.sort((one, two) => two.ruler.ambition - one.ruler.ambition);
    if (luck.at(...towns).happens(TOGETHER * first.ruler.ambition * fears(food, against))) return { who: first, land: target, ally: both.find((one) => one !== first).name };
  }
  return null;
}
