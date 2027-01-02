// Decides where a guild begins, how two guilds compete, what a rich one does with its coins, and how it falls. A guild is the trade of one family.
//
//   node --test world/scripts/trade/guilds.test.mjs
import { forHire, paidFor } from '../companies/companies.mjs';
import { feel } from '../food/hunger.mjs';
import { chance } from '../shared/chance.mjs';
import { childrenOf, isAdult, isAlive, marry, newPerson } from '../people/people.mjs';
import { wornName } from '../people/rulers.mjs';
import { dies, flees, seatOfTown, sit, WEAK_YEARS } from '../people/seats.mjs';
import { firstDay, landIn } from '../shared/lists.mjs';
import { way } from '../shared/roads.mjs';
import { less, more } from '../shared/scales.mjs';
import { coinsOf, gets, moves } from './chest.mjs';

const round = (number) => +number.toFixed(5);
const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const FIRST_YEAR = 1041;
// The first years are calm.
const CALM = 5;

export const GUILD = 'guild ';
export const guildOf = (food, name) => (name?.startsWith?.(GUILD) ? food.trade.guilds.find(({ id }) => id === name) : undefined);
// The coins of a guild are a part of the chest of its town.
export const guildCoins = (food, guild) => guild.part * coinsOf(landIn(food.lands, guild.city));
export const guildsIn = (food, city) => (food.trade.guilds ?? []).filter((guild) => guild.city === city);
const headOf = (food, guild) => food.folk.all[guild.head];
// Coins of a guild change, and the chest of its town with them.
export function guildGets(food, guild, grams, why) {
  const land = landIn(food.lands, guild.city), has = Math.max(0, guildCoins(food, guild) + grams);
  gets(land, grams, why);
  guild.part = round(Math.min(0.9, has / Math.max(1, coinsOf(land))));
}

// A large guild is so much of the chest of its town.
const LARGE = 0.08, FIRST_PART = 0.12;
// A new name is not close to one that exists: not the same start, and not one letter apart.
export const soundsLike = (one, two) => {
  const [short, long] = one.length <= two.length ? [one, two] : [two, one];
  if (long.startsWith(short.slice(0, 5)) && long.length - short.length < 4) return true;
  return long.length - short.length < 2 && [...long].some((_, i) => long.slice(0, i) + long.slice(i + 1) === short || (long.length === short.length && long.slice(0, i) + long.slice(i + 1) === short.slice(0, i) + short.slice(i + 1)));
};
const names = (food, guild, luck) => {
  const head = headOf(food, guild);
  if (head.family || guild.part < LARGE) return false;
  // No two families have the same name.
  if (!guild.family) {
    const taken = new Set([...firstDay('family-names').map(({ family_name }) => family_name), ...food.trade.guilds.map(({ family }) => family)]);
    do guild.family = wornName(guild.city, luck); while ([...taken].some((name) => name && soundsLike(name, guild.family)));
  }
  head.family = guild.family;
  return true;
};
const trader = (food, luck, city, more = {}) => newPerson(food.folk, luck, { home: city, group: city, is: 'trader', family: '', years: Math.round(luck.near(25, 50)), ambition: Math.round(luck.near(3, 10)), ...more });

// The guilds of the first day stand where they make sense. A rich trader who is mayor heads one.
// Rule: trade 8.
export function firstGuilds(food) {
  const first = chance(FIRST_YEAR).at('guilds');
  return firstDay('guilds').map(({ city, good, head }, i) => {
    const luck = first.at(i), guild = { id: `${GUILD}${i + 1}`, city, good, head: head || null, since: 0, part: FIRST_PART };
    food.trade.guilds.push(guild);
    guild.head ||= trader(food, luck, city).id;
    names(food, guild, luck.at('name'));
    return guild;
  });
}

// So many carts of a good leave a city through each of its guilds.
const sales = (food, { city, good }) => landIn(food.lands, city).wares?.[good]?.sells ?? 0;
const flow = (land) => sum(Object.values(land.wares ?? {}), ({ sells }) => sells) + Math.max(0, land.books?.['market cities'] ?? 0) / 100;
const topGood = (land) => Object.entries(land.wares ?? {}).sort((one, two) => two[1].sells - one[1].sells).find(([, { sells }]) => sells > 0)?.[0];

const STARTS = 0.05, BUSY = 2000, NEW_PART = 0.05;
// A guild begins where many carts pass or leave. The more guilds a city has, the more seldom.
// Rule: trade 8.
function begins(food, luck, tell) {
  for (const land of food.lands) {
    if (!land.city || !land.ruler) continue;
    const own = luck.at(land.name);
    if (!own.happens(STARTS * more(food.year, CALM) * more(flow(land), BUSY, 2) / (1 + guildsIn(food, land.name).length) ** 2)) continue;
    const good = topGood(land);
    if (!good) continue;
    const head = trader(food, own, land.name);
    food.trade.count = (food.trade.count ?? firstDay('guilds').length) + 1;
    food.trade.guilds.push({ id: `${GUILD}${food.trade.count}`, city: land.name, good, head: head.id, since: food.year, part: NEW_PART });
    tell({ what: 'a guild begins', land: land.name, who: head.id, goods: good });
  }
}

// A child goes on for a dead head, and else somebody of the family.
function follows(food, guild, luck) {
  const head = headOf(food, guild);
  if (isAlive(head) && !head.fled) return;
  const child = childrenOf(food.folk, guild.head).find((one) => isAlive(one) && !one.fled && isAdult(food.folk, one))
    ?? trader(food, luck, guild.city, { family: guild.family ?? '', parents: head ? [head] : [] });
  child.is ||= 'trader';
  if (guild.family) child.family = guild.family;
  guild.head = child.id;
}

// A guild that sells grows, and one whose road is closed gets smaller. A clever head gets more, and more guilds in one city get less each.
const FULL_PART = 0.12, GROWS = 0.15, CLOSED = 0.7;
// Rule: trade 9.
function trades(food, guild) {
  const head = headOf(food, guild);
  if (sales(food, guild) > 0) {
    const goal = FULL_PART * (0.5 + head.cleverness / 10) / Math.sqrt(guildsIn(food, guild.city).length);
    guild.part = round(guild.part + GROWS * (goal - guild.part));
  } else guild.part = round(guild.part * CLOSED);
}

// The tax of a ruler, as a part of the coins of a guild in a year. A ruler who heads a guild takes less from it and more from its rivals.
const LEAST_TAX = 0.05, MOST_TAX = 0.25, OWN = 0.3, RIVALS = 1.5;
export function taxRate(food, guild) {
  const { ruler } = landIn(food.lands, guild.city);
  if (!ruler) return 0;
  const rate = LEAST_TAX + (MOST_TAX - LEAST_TAX) * (ruler.ambition - 1) / 9;
  if (ruler.id === guild.head) return rate * OWN;
  return guildsIn(food, guild.city).some(({ head }) => head === ruler.id) ? rate * RIVALS : rate;
}
// What the ruler of a town gets from its guilds. The ruler cannot take more from their coins.
// Rule: trade 25.
export const taxesOf = (food, city) => sum(guildsIn(food, city), (guild) => taxRate(food, guild) * guildCoins(food, guild));

// The city with the most carts of a good, where a guild that leaves can go.
const otherCity = (food, guild) => food.lands.filter((land) => land.city && land.name !== guild.city && (land.wares?.[guild.good]?.sells ?? 0) > 0)
  .sort((one, two) => two.wares[guild.good].sells - one.wares[guild.good].sells)[0];
function movesTo(food, guild, land, why, tell) {
  const from = guild.city, grams = guildCoins(food, guild);
  moves(landIn(food.lands, from), land, grams, 'a guild moves');
  guild.city = land.name;
  guild.part = round(Math.min(0.9, grams / Math.max(1, coinsOf(land))));
  headOf(food, guild).home = headOf(food, guild).group = land.name;
  tell({ what: 'a guild leaves', land: from, other: land.name, who: guild.head, why, goods: guild.good });
}

const LEAVES = 0.04, DEAR_TAX = 0.22;
// Rule: trade 25.
function paysTax(food, guild, luck, tell) {
  const rate = taxRate(food, guild);
  guild.part = round(guild.part * (1 - rate / 2));
  if (headOf(food, guild).id === landIn(food.lands, guild.city).ruler?.id || !luck.happens(LEAVES * more(rate, DEAR_TAX, 8))) return;
  const land = otherCity(food, guild);
  if (land) movesTo(food, guild, land, 'tax', tell);
}

// A grown child of a person who can marry, a new one when there is none.
const child = (food, luck, parent, woman) => childrenOf(food.folk, parent.id).find((kid) => isAdult(food.folk, kid) && !kid.spouse && kid.woman === woman)
  ?? newPerson(food.folk, luck.at(parent.id), { home: parent.home, group: parent.group, family: parent.family, parents: [parent], years: Math.round(luck.near(18, 26)), woman });

// Two guilds compete when they sell the same good and are near. The head chooses by character.
const COMPETE = 0.06, NEAR = 1200, SAYS_NO = 0.5, COMES_OUT = 0.4, RICH = 0.075;
const km = (one, two) => (one === two ? 0 : way(one, two)?.km ?? Infinity);
export const choices = ({ ambition, cleverness, loyalty }) => ({
  'a new road': more(cleverness, 7, 4),
  'a marriage': more(loyalty, 7, 4),
  'lower prices': more(ambition, 7, 4),
  bandits: more(ambition, 7, 4) * less(loyalty, 4),
  'a killer': 1.2 * more(ambition, 8, 8) * less(loyalty, 3, 6),
});
const pick = (weights, luck) => {
  let at = luck.next() * sum(Object.values(weights), Number);
  return Object.entries(weights).find(([, weight]) => (at -= weight) <= 0)?.[0] ?? 'a new road';
};
const feels = (food, one, two, change) => { if (one !== two) feel(food, one, two, change); };

function competes(food, one, two, luck, tell) {
  const { folk } = food, [head, rival] = [headOf(food, one), headOf(food, two)], how = pick(choices(head), luck);
  const about = { land: one.city, other: two.city, who: head.id, with: rival.id, goods: one.good };
  if (how === 'a new road') {
    one.part = round(one.part + 0.01);
    two.part = round(two.part * 0.8);
    return tell({ what: 'a guild finds a new road', ...about });
  }
  if (how === 'lower prices') {
    one.part = round(one.part * 0.9);
    two.part = round(two.part * 0.75);
    return tell({ what: 'a guild sells cheaper', ...about });
  }
  // Rule: trade 31.
  if (how === 'a marriage') {
    const [bride, groom] = [child(food, luck, rival, true), child(food, luck, head, false)];
    marry(folk, groom, bride);
    one.part = round(one.part + two.part * coinsOf(landIn(food.lands, two.city)) / Math.max(1, coinsOf(landIn(food.lands, one.city))));
    moves(landIn(food.lands, two.city), landIn(food.lands, one.city), guildCoins(food, two), 'a guild moves');
    food.trade.guilds = food.trade.guilds.filter((guild) => guild !== two);
    feels(food, one.city, two.city, -1);
    return tell({ what: 'two guilds marry', ...about, who: groom.id, with: bride.id });
  }
  if (how === 'bandits') {
    const land = landIn(food.lands, two.city), robbed = 0.3 * guildCoins(food, two);
    guildGets(food, two, -robbed, 'bandits');
    food.market.robbers[land.region] = (food.market.robbers[land.region] ?? 0) + robbed;
    return tell({ what: 'a guild pays bandits', ...about });
  }
  // A loyal killer says no.
  // Rule: trade 24.
  if (luck.at('no').happens(SAYS_NO)) return tell({ what: 'a killer says no', ...about });
  dies(folk, rival, 'A paid killer');
  const comesOut = luck.at('truth').happens(COMES_OUT);
  tell({ what: 'a guild pays a killer', ...about, comesOut });
  if (!comesOut) return;
  feels(food, one.city, two.city, 3);
  // A rich head often goes free, and this costs the ruler love.
  const town = landIn(food.lands, one.city);
  if (luck.at('judge').happens(more(one.part, RICH, 3))) town.obeys = Math.max(1, town.obeys - 1.5);
  else { dies(folk, head, 'Paid a killer'); one.part = round(one.part / 2); }
}

// Rule: trade 31.
function rivals(food, luck, tell) {
  const done = new Set();
  for (const one of [...food.trade.guilds]) {
    const others = food.trade.guilds.filter((two) => two !== one && two.good === one.good && !done.has(two.id) && km(one.city, two.city) < NEAR);
    const own = luck.at(one.id);
    if (done.has(one.id) || !food.trade.guilds.includes(one) || !others.length || !own.happens(COMPETE * more(food.year, CALM))) continue;
    const two = own.pick(others);
    done.add(one.id).add(two.id);
    competes(food, one, two, own, tell);
  }
}

// A rich guild lends, buys votes in Neresol, pays for a large building, or marries into a noble family.
const SPENDS_ON = 0.15, LENDS = 0.3, COSTS = 0.04;
function lendsTo(food, guild, luck, tell) {
  const town = food.lands.filter((land) => land.ruler?.id && (land.owed > 0 || land.hungry) && land.ruler.id !== guild.head && km(guild.city, land.name) < NEAR)
    .sort((one, two) => km(guild.city, one.name) - km(guild.city, two.name))[0];
  if (!town) return false;
  const grams = +(LENDS * guildCoins(food, guild)).toFixed(3);
  if (!(grams >= 1)) return false;
  guildGets(food, guild, -grams, 'debts');
  gets(town, grams, 'debts');
  food.debts.push({ by: town.name, to: guild.id, grams, late: 0, step: 0, ruler: town.ruler.id });
  tell({ what: 'a guild lends', land: guild.city, other: town.name, who: guild.head, grams });
  return true;
}
function buysVotes(food, guild, tell) {
  const seat = seatOfTown(food.folk, guild.city);
  if (seat?.how !== 'election' || food.year % 5 !== seat.votes || seat.holder === guild.head) return false;
  sit(food.folk, seat, headOf(food, guild));
  guild.part = round(guild.part - COSTS);
  tell({ what: 'a guild buys the votes', land: guild.city, who: guild.head });
  return true;
}
function builds(food, guild, tell) {
  const land = landIn(food.lands, guild.city);
  if (!(land.fame < 10)) return false;
  land.fame += 1;
  guild.part = round(guild.part - COSTS);
  tell({ what: 'a guild pays for a building', land: guild.city, who: guild.head });
  return true;
}
function marriesNoble(food, guild, luck, tell) {
  const { folk } = food, noble = folk.seats.find(({ land, noble }) => noble && land === guild.city);
  if (!noble || noble.holder === guild.head) return false;
  const woman = luck.at('woman').happens(0.5);
  const kid = child(food, luck, headOf(food, guild), woman), match = child(food, luck, folk.all[noble.holder], !woman);
  marry(folk, match, kid);
  tell({ what: 'a guild marries a noble', land: guild.city, who: kid.id, with: match.id });
  return true;
}
// Rule: trade 24.
function spends(food, guild, luck, tell) {
  if (guild.part < RICH || !luck.happens(SPENDS_ON * more(food.year, CALM))) return;
  const ways = [() => lendsTo(food, guild, luck, tell), () => buysVotes(food, guild, tell), () => builds(food, guild, tell), () => marriesNoble(food, guild, luck, tell)];
  const first = Math.floor(luck.at('way').next() * ways.length);
  ways.some((_, i) => ways[(first + i) % ways.length]());
}

// Only a guild that is rich enough to pay a company can hire it.
function hires(food, guild) {
  const found = forHire(food, guild.city, guildCoins(food, guild));
  if (!found) return null;
  guildGets(food, guild, -found.pays, 'companies');
  paidFor(found.company, found.pays);
  return found.company.name;
}

// A ruler does not pay back. The head chooses the answer by character.
// Rule: trade 26.
export function answers(food, debt, tell) {
  const guild = guildOf(food, debt.to), town = landIn(food.lands, debt.by);
  if (!guild || !town) return;
  const head = headOf(food, guild), about = { land: guild.city, other: town.name, who: head.id, goods: guild.good };
  const company = head.ambition > head.loyalty && hires(food, guild);
  if (company) {
    const grams = Math.min(debt.grams, coinsOf(town));
    gets(town, -grams, 'debts');
    guildGets(food, guild, grams, 'debts');
    debt.grams = round(debt.grams - grams);
    debt.collected = true;
    town.obeys = Math.max(1, town.obeys - 0.2);
    tell({ what: 'a guild sends a company', ...about, company });
  } else if (head.ambition > head.loyalty) {
    const seller = landIn(food.lands, guild.city);
    if (seller.asks?.[guild.good]) seller.asks = { ...seller.asks, [guild.good]: round(1.3 * seller.asks[guild.good]) };
    tell({ what: 'a guild raises prices', ...about });
  } else {
    town.lack = { ...town.lack, [guild.good]: Math.min(1, (town.lack?.[guild.good] ?? 0) + 0.5) };
    tell({ what: 'a guild stops exports', ...about });
  }
}

// A guild with many hired hands asks an order for a lower toll. The order quarrels with its town.
const MANY_HANDS = 5000, REFUSES = 0.03;
// Rule: trade 30.
function refusesToll(food, guild, luck, tell) {
  const head = headOf(food, guild), land = landIn(food.lands, guild.city);
  if (guild.part < RICH || !luck.happens(REFUSES * more(head.ambition, 7, 6))) return;
  const order = Object.values(food.orders.all).filter(({ posts }) => posts?.[0]).sort((one, two) => km(guild.city, one.posts[0]) - km(guild.city, two.posts[0]))[0];
  if (!order) return;
  // With too few hired hands, it needs a company.
  const company = luck.at('hands').happens(more(land.people, MANY_HANDS, 2)) ? undefined : hires(food, guild);
  if (company === null) return;
  feel(food, guild.city, order.name, 2);
  tell({ what: 'a guild refuses a toll', land: guild.city, other: order.name, who: guild.head });
}

// An ambitious head takes over the town with the debts of the ruler or with a company, when the people are very unhappy. The guild stays.
const TAKES = 0.04, UNHAPPY = 3.5;
// Rule: trade 28.
function takesOver(food, guild, luck, tell) {
  const land = landIn(food.lands, guild.city), head = headOf(food, guild), seat = seatOfTown(food.folk, guild.city);
  if (!seat || seat.holder === head.id || !(land.obeys < UNHAPPY)) return;
  if (!luck.happens(TAKES * more(head.ambition, 7, 8) * less(land.obeys, UNHAPPY, 4))) return;
  const owes = food.debts.some((debt) => debt.by === guild.city && debt.to === guild.id);
  const company = owes ? undefined : hires(food, guild);
  if (company === null) return;
  const old = food.folk.all[seat.holder];
  flees(food.folk, old, seat);
  sit(food.folk, seat, head);
  seat.weak = food.folk.year + WEAK_YEARS;
  land.obeys = 4;
  food.debts = food.debts.filter((debt) => !(debt.by === guild.city && debt.to === guild.id));
  tell({ what: 'a guild takes over', land: guild.city, who: head.id, holds: old.id, company });
}

// The road closes, a rival ruins it, a ruler does not pay back, or a poor ruler takes its coins. The family lives on.
const FALLEN = 0.015, POOR = 0.5, TAKES_COINS = 0.1;
function falls(food, guild, why, tell) {
  const head = headOf(food, guild);
  if (head.is === 'trader') head.is = '';
  food.trade.guilds = food.trade.guilds.filter((one) => one !== guild);
  tell({ what: 'a guild falls', land: guild.city, who: guild.head, why, goods: guild.good });
}
// Rule: trade 29.
function ends(food, guild, luck, tell) {
  const land = landIn(food.lands, guild.city), { ruler } = land;
  if (ruler?.id && ruler.id !== guild.head && coinsOf(land) < POOR * (land.hadCoins ?? 0) && luck.happens(TAKES_COINS * less(ruler.loyalty, 5))) {
    guild.part = 0;
    falls(food, guild, 'a poor ruler', tell);
    for (const other of guildsIn(food, land.name)) { const to = otherCity(food, other); if (to) movesTo(food, other, to, 'fear', tell); }
    return;
  }
  if (guild.part >= FALLEN) return;
  const owed = food.debts.some((debt) => debt.to === guild.id && (debt.step > 0 || debt.refused));
  falls(food, guild, owed ? 'a debt' : sales(food, guild) > 0 ? 'a rival' : 'a closed road', tell);
}

export function guildYear(food, luck, tell) {
  begins(food, luck.at('begins'), tell);
  for (const guild of [...food.trade.guilds]) {
    const own = luck.at(guild.id);
    follows(food, guild, own.at('head'));
    trades(food, guild);
    paysTax(food, guild, own.at('tax'), tell);
    if (names(food, guild, own.at('name'))) tell({ what: 'a guild gets a name', land: guild.city, who: guild.head, goods: guild.good });
  }
  rivals(food, luck.at('rivals'), tell);
  for (const guild of [...food.trade.guilds]) {
    const own = luck.at(guild.id);
    follows(food, guild, own.at('after'));
    spends(food, guild, own.at('spends'), tell);
    refusesToll(food, guild, own.at('toll'), tell);
    takesOver(food, guild, own.at('takes'), tell);
    ends(food, guild, own.at('ends'), tell);
  }
}
