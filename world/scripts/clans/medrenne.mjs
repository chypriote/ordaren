// Decides how the clans of Medrenne eat, how they fight for the few fields, when two of them come together, when they walk away, and what
// they do when a lord from outside takes a town of their land.
import { band, leaderOf, meet, noSeat, seatOfClan, SKIRMISH } from './band.mjs';
import { feel, quarrel } from '../food/hunger.mjs';
import { firstDay, RULE } from '../shared/lists.mjs';
import { BIRTHS, DEATHS, DIE, EATS, FOOD, LEAVE } from '../food/village.mjs';
import { isAlive, isFalse } from '../people/people.mjs';
import { dies, flees, follow, seatOfTown, sit, WEAK_YEARS } from '../people/seats.mjs';
import { way } from '../shared/roads.mjs';
import { less, more } from '../shared/scales.mjs';
import { letsIn, today } from '../towns/state.mjs';
import { army, defence, march, part } from '../war/army.mjs';
import { compare } from '../war/battle.mjs';
import { rate as rateAim } from '../war/target.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const km = (one, two) => way(one, two)?.km ?? Infinity;
const landOf = ({ lands }, town) => lands.find(({ name }) => name === town);

const REGION = 'Medrenne', TOWNS = ['Fierpel', 'Barlegne', 'Fincrev'], OTHERS = 'the other clans';
const all = firstDay('food-by-region').find(({ where }) => where === REGION);
const [GRAIN, WOOD] = [all.grain_after_seed_and_losses_in_tons / all.needed_in_tons, all.other_food_as_tons_of_grain / all.needed_in_tons];
const village = firstDay('villages-by-kind').find(({ kind, where }) => kind === 'Farm village' && where === REGION);
const rows = firstDay('companies-clans-and-bandits').filter(({ where, name }) => where.startsWith(`${REGION},`) && !name.startsWith('Any'));
const inTowns = sum(firstDay('places').filter(({ place }) => TOWNS.includes(place)), ({ people }) => +people);
const FIGHTERS = sum(rows, ({ fighters }) => +fighters) / sum(rows, ({ people }) => +people);

// What a clan has is counted in years: the food that one person eats in a year is 1. A store holds what is left when the next harvest comes.
const YEAR = RULE.daysInAYear, FULL = (village.food_store_in_days - YEAR / 2 * GRAIN) / YEAR;
const first = (name, people) => ({ name, people, field: people * GRAIN, wood: people * WOOD, atFirst: people, store: FULL * people, lean: 0, tired: 0 });
export const firstMedrenne = () => ({
  clans: rows.map(({ name, people }) => first(name, +people)),
  others: first(OTHERS, all.people - inTowns - sum(rows, ({ people }) => +people)),
});

const GROWS = (BIRTHS - DEATHS) / 1000;
// A cold summer also leaves less for the animals and the trees. While the store is not full, people go farther into the wood. Fewer hands bring less.
const COLD_WOOD = 0.33, FARTHER = 0.03, FEW_HANDS = 1.12, FORGETS = 0.85, SMALL = 0.03, A_FEW = 20;

// Half a year. All food of a clan is divided equally, so nobody eats well while others die.
// Rule: clans 1.
export function eats(clan, weather) {
  const { people, atFirst } = clan;
  const cold = 1 - (1 - weather) * COLD_WOOD;
  const hands = Math.min(FEW_HANDS, people / atFirst), full = FULL * people;
  const comes = Math.min(1, hands) * (clan.field * weather + clan.wood * cold) / 2 * (clan.store < full ? 1 + FARTHER : 1);
  const store = clan.store + comes - people / 2;
  clan.store = Math.min(full, Math.max(0, store));
  const miss = Math.max(0, -store) / (people / 2);
  clan.lean = clan.lean * FORGETS + (miss < SMALL ? 0 : Math.min(1, miss * 5));
  clan.hungry = miss >= SMALL;
  const dead = clan.hungry ? people * miss * DIE / 2 : 0, leave = clan.hungry ? people * miss * LEAVE / 2 : 0;
  clan.people += people * (clan.hungry ? 0 : GROWS / 2) - dead - leave;
  return { dead, leave };
}

export function medrenneEats(food, sky, tell) {
  const { clans, others } = food.clans.medrenne;
  const ends = [...clans, others].map((clan) => [clan, eats(clan, sky.of(REGION, clan.name))]);
  const dead = Math.round(sum(ends, ([, end]) => end.dead)), leave = Math.round(sum(ends, ([, end]) => end.leave));
  if (dead > A_FEW) tell({ what: 'a hungry winter', land: OTHERS, clans: clans.filter(({ hungry }) => hungry).map(({ name }) => name), dead, leave });
}

// Everybody who stands with a clan in a fight: a clan that married into it comes too.
const both = ({ clans }, clan) => clans.filter((one) => one === clan || one.with === clan.name || one.name === clan.with);
const bandOf = (food, clan, far) => band(food, { name: clan.name, people: sum(both(food.clans.medrenne, clan), ({ people }) => people) }, FIGHTERS, far);

// The older the quarrel and the emptier the store, the sooner a clan goes to the field of the other one.
const FIGHTS = 0.03, OLD = 5, HUNGRY = 3, FAR = 700, TAKES = 0.3, REST = 3;
// Rule: clans 2.
function forTheField(food, luck, tell) {
  const { clans } = food.clans.medrenne, { year } = food;
  for (const [i, one] of clans.entries()) for (const two of clans.slice(i + 1)) {
    const own = luck.at('field', one.name, two.name), hate = quarrel(food, one.name, two.name);
    if (year < Math.max(one.tired, two.tired) || one.with === two.name || two.with === one.name) continue;
    if (!own.happens(FIGHTS * more(hate, OLD) * less(km(one.name, two.name), FAR) * (1 + HUNGRY * Math.max(one.lean, two.lean)))) continue;
    // The one who needs the field more comes first.
    const [comes, waits] = one.lean > two.lean || (one.lean === two.lean && own.happens(0.5)) ? [one, two] : [two, one];
    const armies = march(waits.name, comes.name);
    const { won, dead } = meet(food, [bandOf(food, comes, km(one.name, two.name)), bandOf(food, waits, 0)], clans, own.at('fight'), SKIRMISH);
    const [winner, loser] = won ? [comes, waits] : [waits, comes];
    const field = loser.field * TAKES;
    loser.field -= field;
    winner.field += field;
    one.tired = two.tired = year + REST;
    feel(food, one.name, two.name, 1);
    tell({ what: 'two clans fight for a field', armies, land: comes.name, other: waits.name, won, hungry: comes.hungry, dead: sum(Object.values(dead), (n) => n), who: leaderOf(food, winner.name)?.id });
  }
}

// The town that a clan hates, from the list of quarrels. The first one in the list counts.
const places = firstDay('places').map(({ place }) => place);
const HATES = Object.fromEntries(firstDay('quarrels').filter(({ who }) => rows.some(({ name }) => name === who)).flatMap(({ who, against }) => places.filter((town) => against.includes(town)).map((town) => [who, town])).reverse());
const COMES_DOWN = 0.35, ROBS = 0.12, GUARDED = 0.4;
// Rule: clans 3.
function robs(food, luck, tell) {
  const { clans } = food.clans.medrenne, { year } = food;
  for (const clan of clans) {
    const town = HATES[clan.name], own = luck.at('robs', clan.name), leader = leaderOf(food, clan.name);
    if (!town || year < clan.tired || !own.happens(COMES_DOWN * more(clan.lean, 1, 2) * (leader?.courage ?? 5) / 5)) continue;
    // They come at night, take what they can carry, and do not wait for the guards of the town.
    const far = km(clan.name, town), ratio = compare(bandOf(food, clan, far), { ...army(town, 0, today(food)), walls: 0 });
    const won = own.happens(more(ratio, GUARDED, 2)), dead = Math.round(clan.people * FIGHTERS * own.near(0.01, won ? 0.05 : 0.2));
    clan.people -= dead;
    if (won) clan.store += clan.people * ROBS;
    clan.tired = year + 1;
    feel(food, clan.name, town, 0.5);
    const land = landOf(food, town);
    if (land && won) land.store = Math.max(0, land.store - clan.people * ROBS * YEAR * FOOD / 1000);
    tell({ what: 'a clan robs a town', armies: march(town, clan.name), land: clan.name, other: town, won, dead, who: leader?.id });
  }
}

// Two who loved each other in secret marry, and their clans must decide what the field is now.
const KNIVES = 0.5, DIES_THERE = 0.01, FEAR = 1.5;
// Rule: clans 4.
function wedding(food, luck, tell) {
  const { clans } = food.clans.medrenne;
  for (const { land, other, who, with: two } of food.news.filter(({ what, promised }) => what === 'a marriage' && promised)) {
    const [one, next] = [land, other].map((name) => clans.find((clan) => clan.name === name));
    if (!one || !next || one.with || next.with || !isAlive(food.folk.all[who]) || !isAlive(food.folk.all[two])) continue;
    const own = luck.at('wedding', land, other), leaders = [land, other].map((name) => leaderOf(food, name)).filter(Boolean);
    // Somebody who breaks promises easily, in a clan that still hates the other one, brings a knife.
    const knives = own.happens(KNIVES * quarrel(food, land, other) / 10 * sum(leaders, isFalse));
    let dead = 0;
    if (knives) {
      for (const clan of [one, next]) { const fall = clan.people * DIES_THERE * own.near(0.5, 1.5); clan.people -= fall; dead += fall; }
      const falls = own.pick(leaders);
      dies(food.folk, falls, 'a wedding');
      feel(food, land, other, 3);
      tell({ what: 'a wedding with knives', land, other, who, with: two, before: falls.id, dead: Math.round(dead) });
      continue;
    }
    one.with = other;
    next.with = land;
    for (const { name } of clans) if (![land, other].includes(name)) for (const side of [land, other]) feel(food, name, side, FEAR);
    tell({ what: 'two clans share a field', land, other, who, with: two });
  }
}

// After several lean years, a clan gives up its land. A clan takes in strangers who work with it through one winter.
const GIVES_UP = 0.3, LEAN = 1.9, HATE = 3, WALKS_FAR = 1000, TOWN_OF_THE_WEAK = 0.3, ON_THE_ROAD = 0.04;
// Rule: clans 5.
function walksAway(food, luck, tell) {
  const { medrenne } = food.clans;
  for (const clan of [...medrenne.clans]) {
    const own = luck.at('walks', clan.name);
    if (!own.happens(GIVES_UP * more(clan.lean, LEAN, 8))) continue;
    const open = medrenne.clans.filter((one) => one !== clan).map((one) => ({ name: one.name, to: one, wish: less(quarrel(food, clan.name, one.name), HATE) * less(km(clan.name, one.name), WALKS_FAR) * less(one.lean, 0.5) }));
    // The clans see Fierpel as a place for the weak.
    const { name, to } = own.pick([...open, { name: 'Fierpel', wish: TOWN_OF_THE_WEAK * less(km(clan.name, 'Fierpel'), WALKS_FAR) }], ({ wish }) => wish);
    const people = clan.people * (1 - ON_THE_ROAD * km(clan.name, name) / 1000), who = leaderOf(food, clan.name)?.id;
    if (to) for (const [what, n] of Object.entries({ people, wood: people * WOOD, atFirst: people })) to[what] += n;
    // The nearest clan takes the empty field.
    const near = medrenne.clans.filter((one) => one !== clan).toSorted((one, two) => km(one.name, clan.name) - km(two.name, clan.name))[0];
    if (near) near.field += clan.field;
    for (const one of medrenne.clans) if (one.with === clan.name) delete one.with;
    medrenne.clans = medrenne.clans.filter((one) => one !== clan);
    tell({ what: 'a clan leaves its land', land: clan.name, other: name, field: near?.name === name ? null : near?.name, who, people: Math.round(people), dead: Math.round(clan.people - people) });
    noSeat(food, clan.name);
  }
}

// Hunger in all of the land, for years, does what no leader ever could: the clans walk together.
const TOGETHER = 0.3, ALL_LEAN = 1.3, HOW_MANY = [0.3, 0.7], EACH_1000 = 0.06, BRAVE = 1, ALL_THE_WAY_BACK = 0.35, FEEDS_THEM = 5;
// Rule: clans 6.
function allWalk(food, luck, tell) {
  const { medrenne } = food.clans, { others, clans } = medrenne, own = luck.at('all walk'), { folk, year } = food;
  if (!own.happens(TOGETHER * more(others.lean, ALL_LEAN, 8))) return;
  const lead = clans.map(({ name }) => leaderOf(food, name)).filter(Boolean).toSorted((one, two) => two.courage + two.ambition - one.courage - one.ambition)[0];
  if (!lead) return;
  const share = own.near(...HOW_MANY), go = others.people * share, now = today(food);
  others.people -= go;
  others.store *= 1 - share;
  others.lean = 0;
  // Nobody has a home behind them, so they do not run easily. They want land with fields, so they leave Medrenne. The way is long, so the nearest weak town that can feed
  // them is the best one.
  const comes = (far) => band(food, { name: OTHERS, people: go * (1 - EACH_1000 * far / 1000) }, FIGHTERS, far, { leader: lead, loyalty: 9, hope: 8 });
  const aim = food.lands.filter(({ ruler, region }) => ruler?.id && region !== 'Medrenne').map(({ name, fields }) => { const far = km('Fierpel', name), aim = rateAim({ town: name, km: far, ratio: compare(comes(far), defence(name, now)), hate: 0, onTheWay: [] }); return { ...aim, wish: aim.wish * more(fields / EATS / go, FEEDS_THEM) }; }).toSorted((one, two) => two.wish - one.wish)[0];
  const land = landOf(food, aim.town), arrive = go * (1 - EACH_1000 * aim.km / 1000), before = land.ruler.id;
  const about = { what: 'a whole people walks', armies: [{ who: OTHERS, from: 'Fierpel', to: land.name }], land: land.name, who: lead.id, before, went: Math.round(go) };
  // A town with room, and a ruler who breaks no promise, gives them land. They serve there.
  if (own.happens(0.12 * land.ruler.loyalty * Math.min(1, letsIn(land)) * less(land.people / land.atFirst, 1, 8))) {
    land.people += arrive;
    return tell({ ...about, how: 'serves', people: Math.round(arrive) });
  }
  const fights = own.happens(more(aim.ratio * lead.courage / 5, BRAVE));
  const end = fights && meet(food, [comes(aim.km), defence(land.name, now)], [], own.at('fight'));
  if (end) land.people -= end.dead[land.name] ?? 0;
  if (!end?.won) {
    // Nobody lets them in, and they have no food for the way home.
    const back = (arrive - (end ? end.dead[OTHERS] : 0)) * (1 - ALL_THE_WAY_BACK);
    others.people += back;
    return tell({ ...about, how: end ? 'loses' : 'dies', people: Math.round(arrive), dead: Math.round(go - back) });
  }
  const people = arrive - end.dead[OTHERS], seat = seatOfTown(folk, land.name);
  land.people += people;
  land.obeys = 3;
  if (!folk.all[seat.holder].dead) flees(folk, folk.all[seat.holder], seat);
  const home = seatOfClan(food, lead.group);
  if (home) follow(folk, home, own.at('home'), () => {});
  sit(folk, seat, lead);
  seat.weak = year + WEAK_YEARS;
  tell({ ...about, how: 'takes', people: Math.round(people), dead: end.dead[OTHERS] + (end.dead[land.name] ?? 0) });
}

// A lord who holds a town of this land sends guards and wants a part of each hunt. That is the one thing that brings the clans together.
const COME = 0.12, LONG = 4, GUARD = 0.25;
// Rule: clans 7.
function against(food, luck, tell) {
  const { clans } = food.clans.medrenne, now = today(food);
  for (const realm of Object.values(food.kings)) for (const small of realm.small.filter(({ town }) => TOWNS.includes(town))) {
    const own = luck.at('against', small.town), years = (small.free = (small.free ?? 0) + 1);
    if (!own.happens(COME * more(years, LONG, 2))) continue;
    const near = clans.map((clan) => ({ clan, far: km(clan.name, small.town) }));
    // The nearer a clan lives, the more of its people come.
    const people = sum(near, ({ clan, far }) => clan.people * less(far, WALKS_FAR));
    const strong = near.toSorted((one, two) => one.far - two.far)[0];
    if (!strong) continue;
    const armies = march(small.town, ...near.map(({ clan }) => clan.name), realm.lord);
    const lord = army(realm.lord, 0, now), side = band(food, { name: strong.clan.name, people }, FIGHTERS, strong.far);
    const guard = { ...lord, name: realm.lord, fighters: part(lord.fighters, GUARD / realm.small.length), walls: army(small.town, 0, now).walls };
    const { won, dead } = meet(food, [side, guard], [], own.at('fight'));
    for (const { clan, far } of near) clan.people -= dead[side.name] * clan.people * less(far, WALKS_FAR) / people;
    const land = landOf(food, realm.lord);
    land.people -= dead[realm.lord];
    if (won) realm.small = realm.small.filter((one) => one !== small);
    tell({ what: 'the clans stand together', armies, land: small.town, other: realm.lord, lead: strong.clan.name, who: leaderOf(food, strong.clan.name)?.id, won, years, dead: sum(Object.values(dead), (n) => n) });
  }
}

export function medrenneYear(food, luck, tell) {
  forTheField(food, luck, tell);
  robs(food, luck, tell);
  wedding(food, luck, tell);
  walksAway(food, luck, tell);
  allWalk(food, luck, tell);
  against(food, luck, tell);
}
