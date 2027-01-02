// Decides when a lord wants more than one town, wins a crown, and loses all of it again. A ruler who unites land rules long. The heir
// goes further, until the others come together, something runs out, or the realm breaks at a death.
import { army, defence, join, march, onRafts, part, protectorOf, seatOf, size } from '../war/army.mjs';
import { battle, caughtIn, compare } from '../war/battle.mjs';
import { coalition } from './coalition.mjs';
import { has } from '../customs/customs.mjs';
import { feel, quarrel } from '../food/hunger.mjs';
import { fights, side } from '../orders/knights.mjs';
import { nameOfRealm } from '../orders/league.mjs';
import { firstDay, landIn } from '../shared/lists.mjs';
import { age, change, fullName, isAlive } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { ARMY, PLACE, way } from '../shared/roads.mjs';
import { isCity } from '../people/rulers.mjs';
import { dies, leads, seatOfTown } from '../people/seats.mjs';
import { attracts, rate as rateAim, towns } from '../war/target.mjs';
import { attack, course, rule } from '../war/war.mjs';
import { marchOf } from '../orders/splits.mjs';
import { caution, cutsSiege, fed, onTheWay } from '../war/supply.mjs';
import { fought, prisoners } from '../war/prisoners.mjs';
import { gets } from '../trade/chest.mjs';
import { paysDuel, takes } from '../war/pay.mjs';
import { breaks, called, keepsWord, partners, sworn } from '../war/pacts.mjs';
import { bows, today } from '../towns/state.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const km = (one, two) => way(one, two)?.km ?? Infinity;
const people = Object.fromEntries(firstDay('places').map((row) => [row.place, +row.people]));
const isIsland = (town) => Boolean(PLACE[town]?.k.includes('on an island'));
const landOf = ({ lands }, town) => landIn(lands, town);
// The strongholds fight as orders, and nobody finds the way to a grove.
const aims = towns.filter((town) => !['fort', 'knight', 'post', 'enclave'].includes(PLACE[town].t));

// All towns of a realm, with the ones that are too small to have a lord.
const heldBy = (food, lord) => [...food.lands.filter(({ holder }) => holder === lord).map(({ name }) => name), ...food.kings[lord].small.map(({ town }) => town)];

// A realm keeps grain in each of its towns, so its army walks from store to store. Only the last part of the way costs carts.
const LAST_PART = 1.3;
// A held town keeps a guard at home, and sends the others only when it obeys. A land that lost many people has a smaller army.
const SENDS = 0.7;
// New weapons and customs: customs/rules.md . Farmers with long spears stop knights in armor.
const LONG_SPEARS = 1.15, TOWERS = 0.7, ALL_YEAR = 0.5, DIVIDED = 0.35;
const spears = (food, town) => (has(food, 'long spears in close rows', town) ? LONG_SPEARS : 1);
// Rule: realms 13.
export function armyOf(food, lord, place, share = 0.9, sends = SENDS) {
  const homes = [lord, ...heldBy(food, lord)], now = today(food);
  const last = LAST_PART * Math.min(...homes.map((town) => km(town, place)));
  const armies = homes.map((town) => {
    const land = landOf(food, town);
    const lives = land ? Math.min(1, land.people / land.atFirst) : 1;
    const comes = army(town, Math.min(3000, last, km(town, place)), now);
    return { ...comes, fighters: part(comes.fighters, lives * spears(food, town) * (town === lord ? share : sends * share)) };
  });
  return { ...join(lord, armies), leader: leads(food.folk, lord) ?? null };
}

// The dead come from each town of the realm.
function buries(food, lord, dead) {
  const own = [lord, ...heldBy(food, lord)].map((town) => landOf(food, town)).filter(Boolean);
  const all = sum(own, (land) => land.people);
  for (const land of own) land.people -= dead * land.people / all;
}

const free = (food, realm, list) => {
  realm.small = realm.small.filter(({ town }) => !list.includes(town));
  for (const town of list) { const land = landOf(food, town); if (land) land.holder = null; }
};

// Who begins such a thing needs time to end it, and a lot of ambition.
const OLD = 42, VERY_AMBITIOUS = 8.3;
const NOT_BEFORE = 6, WANTS_MORE = 0.05, ASKS_FIRST = 0.01, NEXT = 1.25, WINS = 0.8;
// A town that has no hope opens its gate, and its lord bends the knee. Such a town obeys longer.
const NO_HOPE = 1.7, OPENS = 0.6;
// Estevar made the cities obey with the price of bread. A hungry town does the same for a ruler with full stores.
const FULL = 0.45, FOR_BREAD = 0.5, FAR_FOR_BREAD = 1700;
// The chronicle tells only of the larger towns.
const BIG = 20000;
const BEND_TOO = 0.7, NEAR_THE_CITY = 300;
// Rule: realms 14.
// Who lost 3 of 10 fighters rests about twice as long as somebody who lost nobody.
const REST = [1, 3], REST_AFTER_A_GREAT_WAR = [3, 6], MANY_DEAD = 0.3;
// An army walks there and back, and first it gathers. There is a harvest every 200 days.
const GATHERS = 13, HALF_YEAR = 200;
// While a ruler saves for a war, the farmers work so much more land. A winner takes a part of the grain of the town.
const SAVES = 0.04, TAKES = 0.3;
const rows = Object.fromEntries(firstDay('places').map((row) => [row.place, row]));
const coins = (row) => row.coins_in_grams_of_astrel / row.people;
const withCoins = Object.values(rows).filter(coins);
const MIDDLE = sum(withCoins, coins) / withCoins.length;
const senders = (food, lord) => [lord, ...heldBy(food, lord)].filter((town) => landOf(food, town) && rows[town]);

const harvestsAway = (home, town) => Math.floor((2 * km(home, town) / ARMY + GATHERS) / HALF_YEAR);
// A war so far that farmers are not home for the harvest. "away" says, for each such town, which part of the workers go and how many
// harvests they miss. About half of the people of a town work its fields. "need" is the grain that each of these towns must save: what its
// fields lose, without the grain that the ruler hopes to take. A ruler who is not clever counts too little.
// Rule: realms 19.
export function plans(food, lord, town) {
  if (!harvestsAway(lord, town) || has(food, 'armies that fight all year', lord)) return null;
  const home = landOf(food, lord), { ambition, cleverness } = home.ruler;
  const away = Object.fromEntries(senders(food, lord).map((name) => [name, { harvests: harvestsAway(name, town), share: Math.min(1, 2 * (rows[name].fighters_in_a_war - rows[name].always_ready) * (name === lord ? 0.9 : SENDS * 0.9) / landOf(food, name).atFirst) }]).filter(([, { harvests }]) => harvests));
  const loses = Object.fromEntries(Object.entries(away).map(([name, { share, harvests }]) => [name, harvests * share * landOf(food, name).fields / 2]));
  const all = sum(Object.values(loses), Number);
  const counts = all ? Math.max(0, 1 - TAKES * (landOf(food, town)?.store ?? 0) / all) * Math.min(1, cleverness / 5) : 0;
  const need = Object.fromEntries(Object.entries(loses).map(([name, tons]) => [name, tons * counts]));
  // Who wants the town very much, and who can pay for hands and seed, saves faster.
  const work = SAVES * (ambition + quarrel(food, lord, town)) / 10 * Math.sqrt(coins(rows[lord]) / MIDDLE || 1);
  return { town, away, need, work };
}
// Is the grain there? A ruler who counts on enough grain from the town does not wait. A town with a low store waits longer.
const ready = (food, { need }) => !sum(Object.values(need), Number) || sum(Object.keys(need), (name) => landOf(food, name).store) >= sum(Object.keys(need), (name) => landOf(food, name).full + need[name]);
// While the ruler saves, the farmers work more fields each year, and the grain goes into the store. A hungry town cannot do this.
function save(food, { need, work }) {
  for (const name of Object.keys(need)) {
    const land = landOf(food, name);
    if (!land.hungry && land.store < land.full + need[name]) land.store = Math.min(land.full + need[name], land.store + work * (land.fields + land.other));
  }
}
// What a town saves for the war of its ruler.
export const saves = ({ kings }, town) => Object.values(kings).find(({ plan }) => plan?.need[town] !== undefined)?.plan;

// A king goes against another king of the region so much more often.
const AGAINST_A_KING = 4;
// Who already has the crown also looks past the border of the own region.
// Rules: realms 2, realms 5, realms 20, war 41.
function goes(food, realm, luck, tell, planned) {
  const { lord } = realm;
  const { lands, year } = food;
  const home = landOf(food, lord);
  const holds = heldBy(food, lord);
  const homes = [lord, ...holds];
  // While the ruler saves for a far war, only a near town is another aim.
  const saving = !planned && realm.plan;
  if (planned) delete realm.plan;
  const gone = new Set(food.places.ruins.map(({ name }) => name));
  const list = aims.filter((town) => !homes.includes(town) && !gone.has(town) && (!planned || town === planned.town) && !(saving && plans(food, lord, town))).map((town) => {
    const land = landOf(food, town);
    if (land && land.region !== home.region && !realm.crown) return null;
    // The sea people take no money from a ruler of many towns, so an army can land only with a few rafts.
    const [near] = homes.map((one) => ({ far: km(one, town), through: way(one, town)?.through ?? [] })).sort((one, two) => one.far - two.far);
    const comes = armyOf(food, lord, town);
    if (isIsland(town)) comes.fighters = part(comes.fighters, onRafts(holds));
    // The ruler counts everybody who swore to help the town.
    const swore = partners(food, town).filter(({ name }) => name !== lord).map(({ name }) => ({ ...army(name, km(name, town), today(food)), walls: 0 }));
    const ratio = compare(comes, waitsAt(food, town, lord, swore));
    const onTheWay = near.through.filter((place) => aims.includes(place) && !homes.includes(place));
    const aim = rateAim({ town, km: near.far, ratio, hate: quarrel(food, lord, land?.holder ?? town), onTheWay });
    const bread = Boolean(!planned && land?.hungry && !land.holder && luck.happens(FOR_BREAD * less(near.far, FAR_FOR_BREAD) * more(home.store / home.full, FULL)));
    return { ...aim, comes, bread, wish: (rivals(food, lord, land?.holder ?? town) ? AGAINST_A_KING : 1) * (aim.wish + (bread ? 0.5 : 0)) * keepsWord(food, lord, town, home.ruler.loyalty) * caution(food, lord, town) * Math.sqrt(land ? land.people : people[town]) * attracts(land ?? { name: town, people: 1, atFirst: 1 }, home.ruler, home) };
  }).filter((aim) => aim?.wish);
  if (!list.length) return;
  const aim = luck.pick(list, ({ wish }) => wish ** 2);
  // The ruler counts the fighters. The weaker they are, the more often they stay at home.
  if (!planned && !aim.bread && !luck.happens(more(aim.ratio, WINS, 10))) return;
  const plan = aim.bread ? null : plans(food, lord, aim.town);
  if (plan && !planned && !ready(food, plan)) {
    realm.plan = plan;
    return tell({ what: 'a war is planned', land: lord, other: aim.town, who: realm.who, realm: realm.name });
  }
  const { helps, against, broken: words, refused } = called(food, lands, [lord, aim.town], luck.at(year, 'pacts'));
  // Each army walks to the town, unless the town only opens its gate for bread.
  const marchTo = (name) => onTheWay(food, name, aim.town, luck.at(year, 'way', name));
  if (!aim.bread) {
    const way = marchTo(lord);
    if (way.home) return;
    aim.comes = fed(aim.comes, way, () => cutsSiege(food, aim.comes, lord, aim.town, luck.at(year, 'camp')));
    for (const [side, armies] of Object.entries(helps)) helps[side] = armies.flatMap((one) => {
      const theirs = marchTo(one.name);
      if (theirs.home) { delete against[one.name]; return []; }
      return [fed(one, theirs)];
    });
  }
  if (helps[lord]) aim.comes = { ...join(lord, [aim.comes, ...helps[lord]]), leader: aim.comes.leader, siege: aim.comes.siege, cuts: aim.comes.cuts };
  const waits = waitsAt(food, aim.town, lord, helps[aim.town]);
  const end = aim.bread ? { how: 'bread', won: true } : luck.happens(OPENS * bows(home) * more(aim.ratio, NO_HOPE, 8) * (1 - 0.5 ** (2 * holds.length))) ? { how: 'opens', won: true } : attack(aim.comes, waits, aim.town, aim.km, luck);
  if (end.how === 'stays at home') return;
  const lost = end.fight ? end.fight.sides.map(({ dead }) => dead) : [end.camp?.dead.attacker ?? 0, 0];
  // Nobody comes to a town that obeys without a fight.
  const byForce = !['bread', 'opens'].includes(end.how), broken = byForce ? words : words.filter(({ how }) => how === 'attacks' && !aim.bread);
  breaks(food, broken);
  buries(food, lord, lost[0]);
  paysDuel(food, end.duel);
  const land = landOf(food, aim.town), before = land?.holder;
  if (end.won && land) takes(land, home);
  if (plan) for (const [name, away] of Object.entries(plan.away)) landOf(food, name).away = { ...away };
  // The grain that the ruler counted on.
  if (plan && end.won && land) { home.store += TAKES * land.store; land.store *= 1 - TAKES; }
  // A town that obeys for bread sees no army. The defenders walk only when there is a fight.
  const names = (list = []) => list.map(({ name }) => name);
  const protector = protectorOf(aim.town, today(food));
  const guards = !protector || protector === lord || seatOf(protector) === aim.town ? [] : (food.orders.all[protector] ? marchOf(food, aim.town, protector) : march(aim.town, protector));
  const owner = food.kings[before] ? [before, ...heldBy(food, before)].filter((town) => town !== aim.town) : [];
  const armies = end.how === 'bread' ? undefined : [...march(aim.town, lord, ...holds, ...names(helps[lord])), ...(byForce ? [...guards, ...march(aim.town, ...owner, ...names(helps[aim.town]))] : [])];
  // Each side buries its own dead.
  const own = byForce ? Object.keys(against).filter((name) => against[name].friend === aim.town) : [], all = size(waits);
  if (byForce) for (const one of helps[aim.town] ?? []) {
    const theirs = Math.round(lost[1] * size(one) / all);
    landOf(food, one.name).people -= theirs;
    lost[1] -= theirs;
    lost[2] = (lost[2] ?? 0) + theirs;
  }
  for (const name of own) { feel(food, name, aim.town, -1); feel(food, name, lord, 0.5); landOf(food, name).tired = Math.max(landOf(food, name).tired, year + 1); }
  // Behind the walls also stand people of the realm that holds the town, or of its protector.
  if (land && food.kings[before]) buries(food, before, lost[1]);
  else if (land) land.people -= lost[1] = Math.min(lost[1], land.people / 2);
  // A small town costs a large army only a few weeks, so the ruler can go on to the next one. The way counts too.
  const effort = 2 * size(waits) / (size(waits) + size(aim.comes)), walk = 2 * aim.km / ARMY / (2 * HALF_YEAR);
  realm.rest = Math.max(year, realm.rest) + (luck.near(...REST) * effort * (1 + lost[0] / size(aim.comes) / MANY_DEAD) + walk) * (has(food, 'armies that fight all year', lord) ? ALL_YEAR : 1);
  if (end.won) {
    const until = year + rule(aim, km(lord, aim.town), luck).years * (realm.crown ? 1.5 : 1) * (['opens', 'bread'].includes(end.how) ? 2 : 1.4);
    if (land) Object.assign(land, { holder: lord, since: year, until, obeys: Math.max(3, land.obeys - 1) });
    else realm.small.push({ town: aim.town, until });
    // The towns of a beaten ruler look at the winner, and most of them bend the knee too.
    for (const other of lands) if (other.name !== lord && other.holder === aim.town && luck.happens(BEND_TOO)) Object.assign(other, { holder: lord, until: until + Math.round(luck.near(-5, 5)) });
      // Each town under the protection of a beaten city chooses: a near one obeys the winner, and a far one becomes free.
      // Rule: realms 21.
      else if (other.name !== lord && other.protector === aim.town && !other.holder && luck.happens(less(km(other.name, aim.town), NEAR_THE_CITY))) Object.assign(other, { holder: lord, since: year, until: until + Math.round(luck.near(-5, 5)) });
  }
  const leader = food.folk.all[realm.who];
  change(food.folk, leader, 'courage', end.won ? 1 : -1, end.won ? 'Won a war' : 'Lost a war');
  if (!end.won) realm.lost = year;
  feel(food, lord, aim.town, 1);
  for (const { name, region } of lands) if (end.won && region === home.region && name !== lord) feel(food, lord, name, 0.3);
  // The scripts do not count the people of a small town, so its dead only stand in the story.
  tell({ what: 'a realm grows', planned: Boolean(planned), armies, km: aim.km, course: course(end), uncounted: land ? 0 : lost[1], broke: end.duel?.kept === false ? end.duel.loser : undefined, land: lord, other: aim.town, who: realm.who, won: end.won, how: end.how, first: !holds.length, dead: sum(lost, Number), helped: own, broken, refused: byForce ? refused : [], from: before && before !== lord ? before : null, abroad: Boolean(land && land.region !== home.region), big: (land?.people ?? 0) > BIG, towns: heldBy(food, lord), realm: realm.name });
  fought(food, lord, aim.town);
  if (end.fight) prisoners(food, caughtIn(end.fight), end.won, luck, tell);
  return end.won;
}

// Behind the walls stand the people of the town, its protector, and the ruler who holds it.
function waitsAt(food, town, who, helps = []) {
  const land = landOf(food, town), own = defence(town, today(food));
  const lives = land ? Math.min(1, land.people / land.atFirst) : 1;
  const walls = own.walls * (has(food, 'siege towers', who) ? TOWERS : 1);
  const side = { ...own, walls, fighters: part(own.fighters, lives * spears(food, town)), leader: leads(food.folk, town) ?? own.leader };
  const others = [...(land?.holder && food.kings[land.holder] ? [{ ...armyOf(food, land.holder, town, 0.5), walls: 0 }] : []), ...helps.map((one) => ({ ...one, walls: 0 }))];
  return others.length ? { ...join(town, [side, ...others]), leader: side.leader } : side;
}

export const shareOf = (food, lord) => {
  const region = food.lands.filter((land) => land.region === landOf(food, lord).region);
  return sum(region.filter(({ name, holder }) => name === lord || holder === lord), (land) => land.people) / sum(region, (land) => land.people);
};
// A ruler takes a crown most often with so many cities. A region without a city counts its places: most often with so many of them.
// Then the crown comes in some years.
const CROWN_CITIES = 3, CROWN_PLACES = 0.5, CROWNS = 0.08;
// The cities of a realm, and the part of the places of its region that obey.
function reachOf(food, lord) {
  const homes = [lord, ...heldBy(food, lord)], region = food.lands.filter((land) => land.region === landOf(food, lord).region);
  return { cities: region.some(({ name }) => isCity(name)) ? homes.filter(isCity).length : null, places: region.filter(({ name }) => homes.includes(name)).length / region.length };
}
// Rules: realms 3, realms 4.
function crown(food, realm, luck, tell) {
  if (realm.crown) return;
  const { cities, places } = reachOf(food, realm.lord);
  if (!luck.happens(CROWNS * (cities === null ? more(places, CROWN_PLACES, 12) : more(cities, CROWN_CITIES, 8)))) return;
  const { folk, year } = food;
  const seat = seatOfTown(folk, realm.lord);
  Object.assign(realm, { crown: year, name: nameOfRealm(food, realm.lord, luck), votes: seat.how === 'election' });
  // Who was elected or chosen does not go away anymore.
  if (!['first child', 'first daughter'].includes(seat.how)) Object.assign(seat, { how: 'first child', typeSince: year });
  for (const land of food.lands) if (land.holder === realm.lord) land.until = Math.max(land.until, year + rule({ town: land.name }, km(realm.lord, land.name), luck).years);
  tell({ what: 'a crown', land: realm.lord, who: realm.who, realm: realm.name, towns: heldBy(food, realm.lord), votes: realm.votes, region: landOf(food, realm.lord).region });
}

// The others see the danger, and come together. The first time they free towns and go home. When the ruler tries again, fewer of them
// come, but they go to the capital while the army of the ruler is away.
const TOGETHER = 0.28, COME_BACK = 0.4, A_DANGEROUS_REALM = 0.2, NEAR_THE_BORDER = 1500, SOME_YEARS = 3, DARE = 0.8, DARE_AGAIN = 0.7, ARMY_IS_AWAY = 0.5, CHANGES_SIDE = 0.09, AGAINST_FRIENDS = 0.2, FEWEST = 2, A_WORD = 5;
// A clever ruler makes the strongest of the lords a good offer: one of the towns.
// The more lords come, the more the ruler needs it. The more towns the ruler has, the easier it is to give one.
const OFFERS = 0.007, TAKES_IT = 0.07, KEEPS_THE_GIFT = 20;
// Rule: realms 17.
function offer(food, realm, came, luck) {
  const holds = food.lands.filter(({ name, holder }) => holder === realm.lord && !came.includes(name)).map(({ name }) => name);
  if (!holds.length || !luck.happens(OFFERS * came.length * (1 - 0.5 ** (holds.length - 1)) * food.folk.all[realm.who].cleverness)) return null;
  const [strongest] = came.map((name) => landOf(food, name)).filter(({ holder }) => !holder).sort((one, two) => two.people - one.people);
  if (!strongest || !luck.happens(TAKES_IT * (11 - strongest.ruler.loyalty))) return null;
  const [gives] = holds.toSorted((one, two) => km(one, strongest.name) - km(two, strongest.name));
  return { bought: strongest.name, gives };
}

// Rule: realms 16.
function othersUnite(food, realm, luck, tell) {
  const { lord } = realm;
  const { lands, folk, year } = food;
  let holds = heldBy(food, lord);
  if (year < realm.calm || !holds.length || !luck.happens(realm.freed ? COME_BACK : TOGETHER * shareOf(food, lord) * more(shareOf(food, lord), A_DANGEROUS_REALM))) return;
  const home = landOf(food, lord);
  // The ones near the border see the danger first. Some lords who bent the knee wait for this day.
  const secret = new Set(lands.filter((land) => land.holder === lord && luck.happens(CHANGES_SIDE * (10 - land.obeys))).map(({ name }) => name));
  const lords = lands.filter(({ name, region, ruler, holder }) => name !== lord && region === home.region && ruler?.id && (!holder || secret.has(name)) && !food.kings[name]?.crown && luck.at(year, 'border', name).happens(less(Math.min(...[lord, ...holds].map((town) => km(name, town))), NEAR_THE_BORDER))).map(({ name }) => name);
  if (lords.length < FEWEST) return;
  const again = realm.freed && luck.happens(more(year - realm.freed, SOME_YEARS));
  const near = (town) => Math.min(...lords.map((one) => km(one, town)));
  const where = () => (again ? lord : holds.toSorted((one, two) => near(one) - near(two))[0]);
  let place = where();
  // Who swore to help one of the others comes more willingly.
  const word = (one) => 2 * A_WORD * (1 - 0.5 ** partners(food, one).filter(({ name }) => lords.includes(name)).length);
  const stand = (all) => coalition(all, lord, place, { wars: realm.wars, years: realm.first ? year - realm.first : 0, hates: (one) => quarrel(food, one, lord) + word(one), now: today(food), luck: luck.at(year, 'comes') });
  let { members, army: whole } = stand(lords.filter((one) => luck.at(year, 'word', one).happens(keepsWord(food, one, lord, landOf(food, one).ruler.loyalty))));
  if (!whole || members.filter(({ comes }) => comes).length < FEWEST) return;
  const deal = offer(food, realm, members.filter(({ comes }) => comes).map((one) => one.lord), luck.at(year, 'offer'));
  if (deal) {
    const { bought, gives } = deal, others = members.filter((one) => one.comes && one.lord !== bought).map((one) => one.lord);
    free(food, realm, [gives]);
    Object.assign(landOf(food, gives), { holder: bought, until: year + KEEPS_THE_GIFT });
    food.kings[bought] ??= begins(landOf(food, bought), year);
    breaks(food, others.map((to) => ({ name: bought, to, how: 'stays' })));
    holds = heldBy(food, lord);
    place = where();
    ({ members, army: whole } = stand(others));
    const few = members.filter(({ comes }) => comes).length < FEWEST;
    tell({ what: 'a lord leaves the coalition', land: lord, who: realm.who, realm: realm.name, lords: others, bought, gives, falls: few, broken: [{ name: bought, to: others[0], how: 'stays' }] });
    if (few) { realm.calm = year + 5; return; }
  }
  realm.first ??= year;
  const comes = { ...whole, name: 'the lords' };
  const waits = { ...armyOf(food, lord, place, again ? ARMY_IS_AWAY : 0.8, AGAINST_FRIENDS), walls: again ? defence(lord, today(food)).walls : 0 };
  if (!luck.happens(more(compare(comes, waits), again ? DARE_AGAIN : DARE, 10))) return;
  const fight = battle(comes, waits, luck);
  const [theirs, own] = fight.sides;
  const came = members.filter((one) => one.comes).map(({ lord: name }) => name);
  for (const name of came) { const land = landOf(food, name); land.people -= theirs.dead / came.length; feel(food, lord, name, 0.5); }
  const broken = came.filter((name) => sworn(food, name, lord)).map((name) => ({ name, to: lord, how: 'attacks' }));
  breaks(food, broken);
  buries(food, lord, own.dead);
  const won = fight.winner === 'the lords';
  Object.assign(realm, { wars: realm.wars + 1, calm: year + 5, rest: year + Math.round(luck.near(...REST_AFTER_A_GREAT_WAR)) });
  const armies = march(place, ...came, ...[lord, ...holds].filter((town) => town !== place));
  const about = { what: 'the others unite', armies, land: lord, who: realm.who, realm: realm.name, lords: came, place, again: Boolean(again), won, broken, dead: theirs.dead + own.dead };
  if (!won) return tell({ ...about, towns: [] });
  const towns = again ? holds : holds.toSorted((one, two) => near(one) - near(two)).slice(0, Math.ceil(holds.length * luck.near(0.4, 1)));
  free(food, realm, towns);
  Object.assign(realm, { freed: year, lost: year });
  const falls = again && luck.happens(0.75);
  tell({ ...about, towns, falls });
  if (falls) dies(folk, folk.all[realm.who], 'a battle');
}

// Three things end a realm slowly: hunger, distance, and the rafts of the sea people.
const HUNGRY_TOWN = 0.12, BURN = 0.025, KEEPS = 0.13, QUIET = 6, MANY_HARBOURS = 3.5;
// Rules: realms 9, realms 12.
function loses(food, realm, luck, tell) {
  const { lord } = realm;
  const { folk, lands, year } = food;
  // A brave ruler with an army comes in time, and a town that wants to go stays some years more.
  const { courage } = folk.all[realm.who];
  for (const one of [...realm.small, ...lands.filter(({ holder }) => holder === lord)]) if (year >= one.until && luck.happens(Math.min(0.9, KEEPS * courage * (realm.crown ? 1.3 : 1)))) one.until = year + QUIET;
  const tired = [...realm.small.map(({ town, until }) => ({ name: town, until })), ...lands.filter(({ holder }) => holder === lord)].filter(({ until }) => year >= until).map(({ name }) => name);
  const hungry = lands.filter((land) => land.holder === lord && land.hungry && luck.happens(HUNGRY_TOWN)).map(({ name }) => name);
  free(food, realm, [...tired, ...hungry]);
  for (const [why, towns] of [['far', tired], ['hunger', hungry]]) if (towns.length) tell({ what: 'towns leave a realm', land: lord, who: realm.who, realm: realm.name, towns, why });
  const sea = lands.filter(({ name, holder }) => isIsland(name) && holder !== lord).map(({ name }) => name);
  if (landOf(food, lord).region !== 'Tranelle' || !sea.length || !luck.happens(BURN * more(heldBy(food, lord).length, MANY_HARBOURS))) return;
  for (const land of lands) if (land.name === lord || land.holder === lord) land.store *= 0.8;
  realm.rest = Math.max(realm.rest, year) + 2;
  tell({ what: 'the sea people burn the rafts', armies: march(lord, ...sea), land: lord, who: realm.who, realm: realm.name, lords: sea });
}

// A king with an army and no enemy at home goes to a stronghold. The order bends the knee and pays, or the army dies far from its bread.
const BENDS = 0.05, PAYS = 0.3, FAR_FOR_AN_ORDER = 3000;
// Rule: realms 5.
function order(food, realm, luck, tell) {
  const { orders, year } = food;
  const { lord } = realm;
  for (const one of Object.values(orders.all)) if (one.king === lord) {
    const pays = Math.min(Math.max(0, one.coins), PAYS * Math.max(0, one.income));
    one.coins -= pays;
    gets(landOf(food, lord), pays, 'the orders');
    food.market.toKings += pays;
  }
  if (!realm.crown || year < realm.rest || orders.league || !luck.happens(BENDS)) return;
  const [next] = Object.values(orders.all).filter((one) => !one.king && one.posts.length).map((one) => {
    const [place, far] = one.posts.map((post) => [post, Math.min(...[lord, ...heldBy(food, lord)].map((town) => km(town, post)))]).sort((a, b) => a[1] - b[1])[0];
    return { one, place, far };
  }).sort((a, b) => a.far - b.far);
  if (!next || !luck.happens(less(next.far, FAR_FOR_AN_ORDER))) return;
  const comes = armyOf(food, lord, next.place, 0.8);
  const waits = side(food, next.one.name, { share: 0.7, walls: 6, farmers: true });
  if (!luck.happens(more(compare(comes, waits), WINS, 10))) return;
  const { won, dead } = fights(food, comes, waits, luck);
  buries(food, lord, dead[lord]);
  realm.rest = year + Math.round(luck.near(...REST_AFTER_A_GREAT_WAR));
  if (won) next.one.king = lord;
  feel(food, lord, next.one.name, 3);
  tell({ what: 'an order bends the knee', armies: march(next.place, lord, ...heldBy(food, lord)), land: next.one.name, other: lord, who: realm.who, realm: realm.name, place: next.place, won, dead: dead[lord] + dead[next.one.name] });
}

// The ruler is dead. All towns fear the heir, or the realm breaks: the strongest other town takes the ones near it, or each one goes alone.
const BREAKS = 0.12;
// Rule: realms 8.
function afterADeath(food, realm, luck, tell) {
  const { folk, year } = food;
  const { lord } = realm;
  const old = realm.called, next = landOf(food, lord).ruler;
  if (!next?.id) return ends(food, realm, tell);
  const seat = seatOfTown(folk, lord);
  // The others wait and see what a new ruler does.
  Object.assign(realm, { who: next.id, since: year, wars: 0, first: null, freed: null, calm: year + 3, rest: Math.max(realm.rest, year + 1) });
  const holds = heldBy(food, lord);
  if (!holds.length) return;
  const fear = (next.ambition + next.courage + next.cleverness - 15) * 0.03 + (realm.crown ? 0.1 : 0);
  if (!luck.happens(Math.min(0.9, Math.max(0.05, BREAKS + 0.02 * holds.length + (seat.regent ? 0.25 : 0) + (has(food, 'the children divide the land', lord) ? DIVIDED : 0) - fear)))) {
    if (realm.crown) tell({ what: 'the crown goes on', land: lord, who: next.id, old, realm: realm.name, further: next.ambition >= 6 });
    return;
  }
  const lands = food.lands.filter(({ holder }) => holder === lord).sort((one, two) => two.people - one.people);
  const second = lands.find(({ ruler }) => ruler?.id);
  // The more towns there are, the sooner the strongest of them takes the ones near it.
  const goes = second && luck.happens(1 - 0.7 ** (holds.length - 1)) ? holds.filter((town) => town !== second.name && km(town, second.name) < km(town, lord)) : [];
  const alone = goes.length ? [] : holds.filter(() => luck.happens(0.7));
  const lost = goes.length ? [second.name, ...goes] : alone;
  const small = realm.small.filter(({ town }) => goes.includes(town));
  free(food, realm, lost);
  if (goes.length) {
    food.kings[second.name] = begins(second, year);
    food.kings[second.name].small = small;
    for (const town of goes) { const land = landOf(food, town); if (land) land.holder = second.name; }
    feel(food, lord, second.name, 4);
  }
  if (lost.length) tell({ what: 'a realm breaks at a death', land: lord, old, who: next.id, realm: realm.name, other: goes.length ? second.name : null, holds: goes.length ? second.ruler.id : null, towns: goes.length ? goes : lost });
}

// The cities of Neresol trust nobody for long. But after a great danger, they choose one leader for all, who does not give the power back.
const A_DANGER = 0.007, JOINS = 0.45, REMEMBERS = 6, TRUSTS = 5;
// Rule: realms 6.
function oneLeader(food, luck, tell) {
  const { lands, year, beasts, kings: realms } = food;
  const cities = lands.filter(({ name, region, holder, ruler }) => region === 'Neresol' && !holder && ruler?.id && !realms[name]?.crown);
  const shaking = beasts.drum > 0 && luck.happens(less(year - beasts.drum, REMEMBERS, 8));
  const king = Object.values(realms).find((realm) => realm.crown && landOf(food, realm.lord).region !== 'Neresol');
  const hungry = luck.happens(1 - 0.6 ** cities.filter((land) => land.hungry).length);
  const danger = shaking ? 'the shaking' : hungry ? 'the hunger' : king ? 'a king' : null;
  if (!danger || year < (food.kingsRest ?? 0) || !luck.happens(A_DANGER * cities.length)) return;
  const first = luck.pick(cities, ({ ruler }) => ruler.cleverness + ruler.ambition);
  const joins = cities.filter((one) => one !== first && luck.happens(JOINS * less(quarrel(food, one.name, first.name), TRUSTS)));
  food.kingsRest = year + 30;
  if (!joins.length) return;
  const keeps = luck.happens(first.ruler.ambition / 10);
  if (keeps) {
    food.kings[first.name] ??= begins(first, year);
    for (const land of joins) Object.assign(land, { holder: first.name, until: year + Math.round(luck.near(5, 35)) });
  }
  tell({ what: 'the cities choose one leader', land: first.name, who: first.ruler.id, towns: joins.map(({ name }) => name), danger, king: king?.name, keeps });
}

const begins = ({ name, ruler }, year) => ({ lord: name, who: ruler.id, called: fullName(ruler), since: year, began: year, small: [], wars: 0, calm: 0, rest: 0, crown: null, name: null });

function ends(food, realm, tell, gives) {
  const { lord } = realm;
  free(food, realm, heldBy(food, lord));
  for (const one of Object.values(food.orders.all)) if (one.king === lord) one.king = null;
  if (realm.crown) tell({ what: 'the crown is gone', land: lord, called: realm.called, realm: realm.name, years: food.year - realm.crown, votes: realm.votes, ...(gives && { gives: true }) });
  delete food.kings[lord];
}

// A king gives the crown up when things are dire: few cities or places obey, a lost war, or a hungry or risen city of the own. A very
// ambitious one holds on longer.
const GIVES_UP = 0.1, FEW_CITIES = 1.5, FEW_PLACES = 0.25, SINCE_A_LOSS = 3, HOLDS_ON = 8, GIVES_BACK = 0.7;
// Rule: realms 22.
function givesUp(food, realm, luck) {
  const { cities, places } = reachOf(food, realm.lord);
  const dire = (cities === null ? less(places, FEW_PLACES, 8) : less(cities, FEW_CITIES))
    + (realm.lost ? less(food.year - realm.lost, SINCE_A_LOSS) : 0)
    + (landOf(food, realm.lord).hungry ? 1 : 0)
    + (food.news.some(({ what, land }) => what === 'rising' && land === realm.lord) ? 1 : 0);
  return luck.happens(GIVES_UP * dire * less(food.folk.all[realm.who].ambition, HOLDS_ON));
}
// Two kings in one region each want the other crown gone.
const RIVALS = 0.5;
const rivals = (food, one, two) => one !== two && Boolean(food.kings[one]?.crown && food.kings[two]?.crown) && landOf(food, one).region === landOf(food, two).region;

// The title of a ruler follows how far the rule goes, and the crown. Mayors, speakers, clan leaders and keepers keep their title
// until they get a crown.
const RANKS = ['lord', 'count', 'duke'], REACH = { count: 300, duke: 600 };
function titleOf(food, seat, plain) {
  const { land } = seat, realm = food.kings[land];
  if (realm?.crown) {
    const home = landOf(food, land).region;
    return `${heldBy(food, land).some((town) => landOf(food, town) && landOf(food, town).region !== home) ? 'emperor' : 'king'} of ${land}`;
  }
  const own = RANKS.indexOf(plain.split(' ')[0]);
  if (own < 0 || !realm) return plain;
  const far = Math.max(0, ...heldBy(food, land).map((town) => km(land, town)));
  const reach = far >= REACH.duke ? 2 : far >= REACH.count ? 1 : 0;
  return reach > own ? `${RANKS[reach]} of ${land}` : plain;
}
// Rule: realms 23.
export function titles(food) {
  const ruling = new Set(food.lands.map(({ name }) => seatOfTown(food.folk, name)).filter((seat) => seat && !seat.order && !seat.grove && !seat.band));
  for (const seat of food.folk.seats) {
    if (!ruling.has(seat) && !seat.plain) continue;
    const plain = seat.plain ?? seat.title;
    const title = ruling.has(seat) ? titleOf(food, seat, plain) : plain;
    // The keeper of the grain stays the one who rules the town.
    if (title !== plain) Object.assign(seat, { plain, rules: true });
    else delete seat.plain;
    seat.title = title;
  }
}

// Rules: realms 1, realms 7.
export function kings(food, all, tell) {
  const { folk, lands, year } = food;
  // A lord who took a town in an old quarrel also has a realm now.
  for (const land of lands) {
    const lord = land.holder && landOf(food, land.holder);
    if (lord?.ruler?.id) food.kings[lord.name] ??= begins(lord, year);
  }
  for (const land of lands) {
    if (year < NOT_BEFORE || !land.ruler?.id || land.holder || food.kings[land.name] || land.hungry || year < land.tired || isIsland(land.name)) continue;
    const { ambition, courage } = land.ruler, luck = all.at(year, 'begins', land.name);
    // A mayor must ask the noble families first.
    const elected = seatOfTown(folk, land.name)?.how === 'election';
    if (!luck.happens((elected ? ASKS_FIRST : WANTS_MORE) * 4 * more(ambition, VERY_AMBITIOUS, 10) * less(age(folk, land.ruler), OLD, 8) * courage / 5)) continue;
    const realm = food.kings[land.name] = begins(land, year);
    goes(food, realm, luck, tell);
  }
  oneLeader(food, all.at(year, 'one leader'), tell);
  for (const realm of Object.values(food.kings)) {
    if (!food.kings[realm.lord]) continue;
    const luck = all.at(year, realm.lord);
    const home = landOf(food, realm.lord);
    if (home.holder || !home.ruler?.id) { ends(food, realm, tell); continue; }
    // An heir goes on with the war that was planned. A new mayor was not elected for it.
    if (home.ruler.id !== realm.who && seatOfTown(folk, realm.lord).how === 'election') delete realm.plan;
    if (home.ruler.id !== realm.who && !isAlive(folk.all[realm.who])) afterADeath(food, realm, luck, tell);
    // A new mayor was not elected for the wars of the old one, and gives the towns back.
    else if (home.ruler.id !== realm.who && seatOfTown(folk, realm.lord).how === 'election' && luck.happens(GIVES_BACK * less(home.ruler.ambition, 8, 8))) {
      const towns = heldBy(food, realm.lord);
      if (towns.length > 1) tell({ what: 'a mayor gives towns back', land: realm.lord, who: home.ruler.id, old: realm.called, towns });
      ends(food, realm, tell);
    }
    if (!food.kings[realm.lord]) continue;
    if (home.ruler.id !== realm.who) Object.assign(realm, { wars: 0, first: null, freed: null });
    Object.assign(realm, { who: home.ruler.id, called: fullName(home.ruler) });
    loses(food, realm, luck, tell);
    othersUnite(food, realm, luck, tell);
    if (realm.plan) save(food, realm.plan);
    if (!isAlive(folk.all[realm.who])) continue;
    const { ambition } = folk.all[realm.who];
    if (year >= realm.rest && !home.hungry) {
      if (realm.plan && ready(food, realm.plan)) goes(food, realm, luck, tell, realm.plan);
      else for (let town = 1; realm.rest < year + 1 && luck.happens(NEXT * ambition / 7); town++) if (!goes(food, realm, town > 1 ? luck.at('town', town) : luck, tell)) break;
    }
    crown(food, realm, luck, tell);
    order(food, realm, luck, tell);
    for (const other of Object.keys(food.kings)) if (rivals(food, realm.lord, other)) feel(food, realm.lord, other, RIVALS);
    if (realm.crown && givesUp(food, realm, luck)) ends(food, realm, tell, true);
    // A crown does not go away by itself.
    else if (!realm.crown && !heldBy(food, realm.lord).length && !realm.plan && year >= realm.rest && year > realm.since + 5) ends(food, realm, tell);
  }
}
