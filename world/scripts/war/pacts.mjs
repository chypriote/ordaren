// Decides which towns swear to help each other, who comes on the day when it is necessary, who breaks the word, and when a pact ends.
import { landIn } from '../shared/lists.mjs';
import { arrives, part } from './army.mjs';
import { today } from '../towns/state.mjs';
import { samePrice } from '../trade/trade.mjs';
import { feel, foes, friendship, quarrel } from '../food/hunger.mjs';
import { refuses } from '../people/refuses.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { seatOfTown } from '../people/seats.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
// Farther away, the help comes too late. Each of these kilometers makes a pact half as likely.
const HALF_AS_LIKELY = 1000;
const known = {};
const nearness = (one, two) => (known[one] ??= {})[two] ??= 0.5 ** (km(one, two) / HALF_AS_LIKELY);
const landOf = ({ lands }, town) => landIn(lands, town);
const holds = ({ lands }) => { const all = new Map(); for (const { name, holder } of lands) if (holder) all.set(holder, [...all.get(holder) ?? [], name]); return all; };
// Who hates whom, and who holds which towns, at one moment.
const view = (food) => { const hated = foes(food), seen = new Map(); return { hated: (town) => seen.get(town) ?? seen.set(town, hated(town)).get(town), held: holds(food) }; };
// A town that obeys somebody else cannot swear anything.
const isFree = (land) => Boolean(land?.ruler?.id) && !land.holder;
// Towns that only hold an old word, also when nobody knows their ruler yet.
const keeps = (land) => Boolean(land?.ruler) && !land.holder;

// The pacts of each town, in the order of the list. A pact is only added at the end of a list, and never changes its two towns.
// A pact that ends makes a new list.
const indexes = new WeakMap();
const pactsOf = ({ pacts }, town) => {
  let index = indexes.get(pacts);
  if (!index || index.many > pacts.length) indexes.set(pacts, index = { many: 0, towns: new Map() });
  for (; index.many < pacts.length; index.many++) {
    for (const name of pacts[index.many].towns) index.towns.get(name)?.push(pacts[index.many]) ?? index.towns.set(name, [pacts[index.many]]);
  }
  return index.towns.get(town) ?? [];
};
export const partners = (food, town) => pactsOf(food, town).map((pact) => ({ pact, name: pact.towns.find((name) => name !== town) }));
export const sworn = (food, one, two) => pactsOf(food, one).find(({ towns }) => towns.includes(two));

// A council rules a city that elects its mayor, and a city of Varagne. A crown ends this.
const council = (food, { name }) => {
  const seat = !food.kings?.[name]?.crown && seatOfTown(food.folk, name);
  return Boolean(seat) && (seat.how === 'election' || seat.title.startsWith('Keeps the grain'));
};
// A pact with a council needs the yes of many, so it is less likely.
const AGREES = 0.7;

// A council swears for some years, and longer when the two need each other and are friends.
const TERM = 5;
export function term(food, one, two, now) {
  if (![one, two].some((town) => council(food, landOf(food, town)))) return {};
  const [{ strong }] = reasons(food, one, two, now);
  return { until: food.year + Math.round(TERM * (1 + strong + isFriend(food, one, two))) };
}

// A loyal ruler nearly never attacks a town that has the own word.
const BREAKS_A_WORD = 0.05;
export const keepsWord = (food, one, two, loyalty) => (sworn(food, one, two) ? BREAKS_A_WORD * (11 - loyalty) : 1);

// What brings two towns together, and how strong it is. A ruler is a larger danger with each town that obeys, and when these towns are near.
// An enemy of both counts as much as the smaller of the two quarrels. Good friends also fight against the enemy of only one of them.
const A_TOWN = 0.1, FRIENDS = 5;
const isFriend = (food, one, two) => (friendship(food, one, two) / FRIENDS) ** 2;
function reasons(food, one, two, { hated, held } = view(food)) {
  const like = isFriend(food, one, two), all = [{ against: null, why: 'friends', strong: like }];
  for (const name of new Set([...held.keys(), ...hated(one), ...hated(two)])) {
    if (!landOf(food, name)?.ruler || name === one || name === two) continue;
    const towns = held.get(name) ?? [], hates = [one, two].map((town) => quarrel(food, town, name));
    const fear = towns.length && A_TOWN * towns.length * Math.min(...[one, two].map((town) => Math.max(...[name, ...towns].map((other) => (other === town ? 0 : nearness(other, town))))));
    all.push({ against: name, why: 'a realm', strong: fear }, { against: name, why: 'an enemy', strong: 2 * (Math.min(...hates) / 10) ** 2 });
    // Nobody fights for a friend against another friend.
    if (![one, two].some((town) => friendship(food, town, name))) all.push({ against: name, why: 'a friend', strong: 3 * like * (Math.max(...hates) / 10) ** 2 });
  }
  const price = samePrice(food, one, two);
  if (price) all.push(price);
  return all.sort((a, b) => b.strong - a.strong);
}

// What makes a pact less likely: each point of a quarrel, each partner that one of the two already has, and each town that one of them took from others.
const SWEARS = 0.3, QUARREL = 0.5, PARTNER = 0.3, TAKES = 0.3, BECOMES_MORE = 0.5, BECAUSE_OF_A_PRICE = 0.8;
// Rules: war 27, war 28.
function swear(food, luck, tell) {
  const { lands, pacts, year } = food, all = lands.filter(isFree), now = view(food), { held } = now;
  for (const [i, one] of all.entries()) for (const two of all.slice(i + 1)) {
    // The protector of a town already comes to help it.
    if (one.ruler === two.ruler || one.protector === two.name || two.protector === one.name) continue;
    const like = (one.ruler.cleverness + two.ruler.cleverness) / 10 * (one.trust + two.trust) / 10, own = luck.at(one.name, two.name), first = own.next();
    // Most towns are too far from each other. All else makes a pact less likely, and only a low price makes it more likely.
    if (!food.trade.price.low && first >= SWEARS * nearness(one.name, two.name) * like) continue;
    const before = sworn(food, one.name, two.name);
    const has = [one, two].reduce((sum, { name }) => sum + pactsOf(food, name).length, before ? -2 : 0), took = [one, two].reduce((sum, { name }) => sum + (held.get(name)?.length ?? 0), 0);
    // Two who sell in the same city meet there each year and lose the same coins, so the way between them matters less, and they swear sooner.
    const { strong: price = 0 } = samePrice(food, one.name, two.name) ?? {}, same = price / (1 + price), near = (1 + 2 * same) * nearness(one.name, two.name) ** (1 - 0.5 * same);
    const wants = near * QUARREL ** quarrel(food, one.name, two.name) * PARTNER ** has * TAKES ** took * like * ([one, two].some((land) => council(food, land)) ? AGREES : 1);
    // A strong reason makes it likely, but never sure. Most towns do not want it at all, so their reasons are not counted.
    const roll = first / (SWEARS * wants);
    if (roll >= 1) continue;
    const [{ against, why, strong }] = reasons(food, one.name, two.name, now);
    if (roll >= strong / (1 + strong)) continue;
    // The more they like each other, the sooner they also attack together. Two who lose coins to the same city do not need to be friends.
    const kind = own.happens(why === 'a price' ? BECAUSE_OF_A_PRICE : ['an enemy', 'a friend'].includes(why) ? 1 - 0.5 ** friendship(food, one.name, two.name) : 0) ? 'alliance' : 'defence';
    // Two who already swore to defend each other can want more.
    if (before && (before.kind === kind || kind === 'defence' || !own.happens(BECOMES_MORE))) continue;
    const pact = { towns: [one.name, two.name], kind, against, why, since: year, rulers: [one.ruler.id, two.ruler.id], ...term(food, one.name, two.name, now) };
    if (before) Object.assign(before, { until: undefined }, pact); else pacts.push(pact);
    feel(food, one.name, two.name, -1);
    tell({ what: 'a pact', land: one.name, other: two.name, kind, against, why, who: one.ruler.id, with: two.ruler.id });
  }
}

const AGAIN = 0.35, ENDS_IT = 7, FORGOTTEN = 0.006, REMEMBERS = 10;
// Rule: war 30.
function end(food, luck, tell) {
  const now = view(food);
  food.pacts = food.pacts.filter((pact) => {
    const [one, two] = pact.towns.map((town) => landOf(food, town)), own = luck.at('ends', ...pact.towns);
    if (!keeps(one) || !keeps(two)) return false;
    const over = (why, land = one, other = two) => { tell({ what: 'a pact ends', land: land.name, other: other.name, why, who: land.ruler.id, kind: pact.kind }); return false; };
    if (own.happens((quarrel(food, one.name, two.name) / ENDS_IT) ** 2)) return over('a quarrel');
    const [{ strong }] = reasons(food, one.name, two.name, now);
    const councils = [one, two].filter((land) => council(food, land));
    // The word of a lord binds the lord. So each new one must swear again. The word of a council holds to the end of its years.
    for (const [i, land] of [one, two].entries()) if (!councils.includes(land) && land.ruler.id !== pact.rulers[i]) {
      if (!pact.rulers[i]) { pact.rulers[i] = land.ruler.id; continue; }
      if (!own.happens(AGAIN + 0.06 * land.ruler.loyalty + Math.min(0.2, strong))) return over('a new ruler', land, i ? one : two);
      pact.rulers[i] = land.ruler.id;
    }
    if (councils.length) {
      if (!(food.year >= pact.until)) return true;
      for (const land of councils) if (!own.happens(AGAIN + 0.06 * land.ruler.loyalty + Math.min(0.2, strong))) return over('the term', land, land === one ? two : one);
      Object.assign(pact, term(food, ...pact.towns, now));
      return true;
    }
    // Each quiet year makes the pact weaker, and a reason that still stands keeps it.
    return !own.happens(FORGOTTEN * (food.year - pact.since) / (1 + REMEMBERS * strong)) || over('no danger');
  });
}

export function pactsYear(food, luck, tell) {
  end(food, luck, tell);
  swear(food, luck, tell);
}

// So many of the fighters go with a partner. The others guard the own walls.
const SENDS = 0.8, COMES = 0.5, BETRAYS = 0.9;
// Everybody who swore to help one of the two. Some come, some stay at home, and some take the other side.
// Rule: war 29.
export function called(food, lands, [who, land], luck) {
  const helps = {}, against = {}, broken = [], refused = [], now = today({ lands });
  if (sworn(food, who, land)) broken.push({ name: who, to: land, how: 'attacks' });
  for (const [side, enemy] of [[land, who], [who, land]]) for (const { pact, name } of partners(food, side)) {
    // A pact to defend each other is no reason to attack somebody.
    if (name === enemy || (side === who && (pact.kind !== 'alliance' || pact.against !== land))) continue;
    const one = lands.find((other) => other.name === name);
    // Hungry or tired people cannot come, and who swore to help both sides stays at home. Nobody calls this a broken word.
    if (!keeps(one) || one.hungry || food.year < one.tired || sworn(food, name, enemy)) continue;
    const { loyalty, ambition } = one.ruler, own = luck.at(name);
    const wants = own.happens(BETRAYS * less(loyalty, 3, 3) * more(ambition, 7, 6)), no = wants && refuses(own.at('captain')), betrays = wants && !no;
    // The captain of the fighters does not change sides, and leads them to the partner.
    if (no) refused.push({ name, to: side, enemy, loyalty: no });
    if (!wants && !own.happens(COMES + 0.06 * loyalty)) { broken.push({ name, to: side, how: 'stays' }); continue; }
    if (betrays) broken.push({ name, to: side, how: 'betrays' });
    const [friend, other] = betrays ? [enemy, side] : [side, enemy];
    const comes = arrives(name, land, way(name, land).km, [], now);
    (helps[friend] ??= []).push({ ...comes, fighters: part(comes.fighters, SENDS) });
    against[name] = { friend, enemy: other, ...(betrays ? { betrays } : { sworn: true }) };
  }
  return { helps, against, broken, refused };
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

// Two allies do not always wait for a good day. A low price takes coins from both in each year, so they go sooner.
const TOGETHER = 0.02, SOONER = 3;
// Rule: war 28.
export function plan(food, lands, luck) {
  for (const { towns, kind, against, why } of food.pacts) {
    const target = lands.find(({ name }) => name === against), both = towns.map((town) => lands.find(({ name }) => name === town));
    if (kind !== 'alliance' || (why === 'a price' && !samePrice(food, ...towns)) || !isFree(target) || both.some((one) => !isFree(one) || one.hungry || food.year < one.tired)) continue;
    const [first] = both.sort((one, two) => two.ruler.ambition - one.ruler.ambition);
    if (luck.at(...towns).happens((why === 'a price' ? SOONER : 1) * TOGETHER * first.ruler.ambition * fears(food, against))) return { who: first, land: target, ally: both.find((one) => one !== first).name, price: why === 'a price' };
  }
  return null;
}
