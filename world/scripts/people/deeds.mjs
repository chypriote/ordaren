// Decides what a person does beyond the own family and seat: a peace, a company without pay, secrets and murder for money, a ditch, a
// statue, a gift of everything, the life of a priest, and a way out of the mines.
import { found } from '../companies/companies.mjs';
import { feel, foes, quarrel } from '../food/hunger.mjs';
import { firstDay, landIn } from '../shared/lists.mjs';
import { EATS } from '../food/village.mjs';
import { fresh } from '../shared/fresh.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { seatOfOrder } from '../orders/splits.mjs';
import { seatOf } from '../war/army.mjs';
import { leftOfPart, partOf, paysPerson } from '../war/pay.mjs';
import { poverty } from '../war/prisoners.mjs';
import { comesOut } from './court.mjs';
import { homesApart, wrongs } from './heart.mjs';
import { age, change, childrenOf, isAdult, isAlive, isFalse, newPerson, seatsOf, wantsMore } from './people.mjs';
import { refuses, saysNo } from './refuses.mjs';
import { dies, flees, heirs, seatOfTown, sit, WEAK_YEARS, RULING } from './seats.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const landOf = ({ lands }, town) => landIn(lands, town);
// The ruler of a town that obeys nobody else.
const rulerOf = (food, town) => {
  const land = landOf(food, town), seat = land && !land.holder && seatOfTown(food.folk, town);
  const one = seat && food.folk.all[seat.regent ?? seat.holder];
  return isAlive(one) && !one.fled ? one : null;
};
const obeys = (land, by) => { if (land) land.obeys = Math.min(9, Math.max(1, land.obeys + by)); };

// The old law court of the Mere stands in Selmarc, with a door for each lord. The farther a town is, the more seldom its ruler goes there.
const COURT = 'Selmarc', FAR_FROM_THE_COURT = 5000;
// The war must be fresh. A quarrel of this size and a war of so many years make a ruler tired of it.
const FRESH = 2, HATES = 5, TIRED_OF_IT = 3, CALLS = 0.15;
// A peace takes most of an old quarrel away, and a meeting that fails adds to it. Like all feelings, both fade over the years.
const PEACE = -4, FAILED = 1, RESTS = 3;
// After a trap, rulers come only with fighters for two generations, and most meetings do not happen.
const TRAP = 0.6, BETRAYED = 6, WARY_YEARS = 50, WARY = 0.3;
// One side poisons the wine of the other. A clever guest does not drink.
// Rule: people 41.
function trap(food, traitor, guest, own, tell) {
  const drinks = !own.happens(guest.one.cleverness / 20);
  if (drinks) {
    dies(food.folk, guest.one, 'murder');
    wrongs(food.folk, traitor.one, guest.one);
  }
  feel(food, traitor.town, guest.town, BETRAYED);
  food.wary = food.year + WARY_YEARS;
  tell({ what: 'a trap at the peace meeting', land: traitor.town, other: guest.town, who: traitor.one.id, with: guest.one.id, drinks });
}

// Rule: people 30.
export function peaces(food, luck, tell) {
  const host = seatOfTown(food.folk, COURT);
  for (const [pair, war] of Object.entries(food.fought)) {
    const towns = pair.split(' and ');
    if (food.year - war.last > FRESH || towns.includes(COURT) || towns.some((town) => !rulerOf(food, town))) continue;
    const own = luck.at(pair);
    // The more loyal and clever ruler of the two calls the other one.
    const [first, second] = towns.map((town) => ({ town, one: rulerOf(food, town) })).sort((a, b) => b.one.loyalty + b.one.cleverness - a.one.loyalty - a.one.cleverness);
    const hate = quarrel(food, first.town, second.town);
    const tired = more(food.year - war.since + 1, TIRED_OF_IT);
    if (!own.happens(CALLS * (first.one.loyalty + first.one.cleverness) / 10 * tired * more(hate, HATES) * less(km(first.town, COURT), FAR_FROM_THE_COURT) * fresh(food, 'a peace at Selmarc', first.town))) continue;
    // Who comes to the court mostly wants an end. Only a great hate keeps a ruler at home, or stops the last point.
    const comes = own.happens((6 + second.one.loyalty * 0.4) / 10 * less(hate, 14) * (food.year < food.wary ? WARY : 1));
    // The one of the two with less loyalty can lay a trap.
    const [traitor, guest] = [first, second].sort((a, b) => a.one.loyalty - b.one.loyalty);
    if (comes && own.happens(TRAP * less(traitor.one.loyalty, 5) * more(traitor.one.ambition, 6) * more(hate, HATES))) {
      const loyalty = refuses(own.at('the wine'));
      if (!loyalty) { trap(food, traitor, guest, own, tell); continue; }
      saysNo(food, own.at('says no'), tell, loyalty, { land: traitor.town, other: guest.town, holds: traitor.one.id, with: guest.one.id, about: 'the wine' });
    }
    const signs = comes && own.happens((first.one.cleverness + second.one.cleverness) / 12 * less(hate, 14));
    feel(food, first.town, second.town, signs ? PEACE : FAILED);
    if (signs) for (const town of towns) { const land = landOf(food, town); land.tired = Math.max(land.tired, food.year + RESTS); }
    tell({ what: 'a peace at Selmarc', land: first.town, other: second.town, who: first.one.id, with: second.one.id, holds: host?.holder, comes, signs });
  }
}

// Hired fighters seldom go without their pay. In a fight, so many of them fall, and as many of the town. Winners take so much grain.
const GO_IN_PEACE = 0.025, FALL = [0.1, 0.3], TAKEN = 0.15;
// A company that wins can stay: its captain takes the seat, or it holds a bridge and takes a toll from the carts.
const TAKES = 0.1, BRIDGE = 0.25, TOLL_YEARS = 5;
// Rule: people 42.
function after(food, land, captain, own) {
  if (own.happens(TAKES * captain.ambition / 8)) {
    const seat = seatOfTown(food.folk, land.name);
    flees(food.folk, food.folk.all[seat.holder], seat);
    sit(food.folk, seat, captain);
    seat.weak = food.folk.year + WEAK_YEARS;
    land.obeys = 3;
    return 'the town';
  }
  if (!own.happens(BRIDGE)) return null;
  land.toll = food.year + TOLL_YEARS;
  return 'a bridge';
}

// Soldiers whom nobody pays leave with a captain, and fight the town for their pay.
// Rule: people 31.
export function captainLeads(food, land, one, fighters, luck, tell) {
  const ruler = food.folk.all[seatOfTown(food.folk, land.name)?.holder];
  if (!isAlive(ruler)) return;
  // A loyal ruler more often finds words that send them away in peace.
  const fights = !luck.happens(GO_IN_PEACE * ruler.loyalty);
  const wins = fights && luck.happens(one.courage / (one.courage + ruler.courage));
  const dead = fights ? Math.round(fighters * luck.near(...FALL)) : 0;
  const many = fighters - dead;
  land.people -= fighters + dead;
  food.bandits[land.region] += many;
  if (wins) { land.store *= 1 - TAKEN; obeys(land, -1); }
  const end = wins ? after(food, land, one, luck) : null;
  // Who stays on the roads can stay together as a company.
  if (!end && found(food, { camp: land.name, region: land.region, many, why: 'unpaid soldiers' }, luck.at('found'), tell)) food.bandits[land.region] -= many;
  tell({ what: 'a company leaves', land: land.name, who: one.id, many, dead, fights, wins, end });
}

const PRICE = +firstDay('prices').find(({ what }) => what === 'White stone, sold in secret').in_grams_of_astrel;
// About one finder in four hides the stone. The knights catch half of them. The history names a seller only now and then.
const HIDES = 0.25, CAUGHT = 0.5, TALKED = 0.02;
// No order stands in these towns, so a white stone can be sold there. Only its own paths lead to Grassaut, with these km.
const MARKETS = ['Campouvre', 'Barlegne', 'Grassaut'];
const PATHS = { Grassaut: { Fincrev: 1290, Scurono: 1240, Voupro: 1440, Saugo: 1480, Porlor: 1500 } };
const FAR_WITH_A_STONE = 3000, MANY_GUARDS = 2;
// How well a market is reached: a short way counts, and each guard house of an order on it makes it worse.
export function reach(food, from, to) {
  const ways = PATHS[to] ? Object.entries(PATHS[to]).map(([end, more]) => ({ km: way(from, end).km + more, through: [...way(from, end).through, end] })) : [way(from, to)];
  const [best] = ways.sort((one, two) => one.km - two.km);
  const guarded = new Set(Object.values(food.orders.all).flatMap(({ posts }) => posts));
  return less(best.km, FAR_WITH_A_STONE) * less(best.through.filter((place) => guarded.has(place)).length, MANY_GUARDS);
}
const stat = (luck) => Math.round(luck.near(1, 10));
// Who is brave and feels bound to nobody hides it more often.
export const hides = (courage, loyalty) => HIDES * (courage + 11 - loyalty) / 11;
// Rule: people 32.
export function whiteStones(food, luck, tell) {
  const hidden = [];
  for (const order of Object.values(food.orders.all)) for (let i = 0; i < order.finds; i++) {
    const own = luck.at(order.name, i);
    const courage = stat(own), loyalty = stat(own);
    if (!own.happens(hides(courage, loyalty))) continue;
    const caught = own.happens(CAUGHT);
    // A stone that the knights find stays with them. Each other one is gone from the orders.
    if (!caught) order.white -= 1;
    hidden.push({ order: order.name, caught, courage, loyalty });
  }
  if (!hidden.length || !luck.happens(TALKED)) return;
  const { order, caught, courage, loyalty } = luck.pick(hidden);
  // The stone comes out of the rock near the stronghold of the order, and the finder lives in a town near it.
  const found = seatOfOrder(food, order) ?? seatOf(order);
  const towns = food.lands.filter(({ ruler }) => ruler);
  const land = luck.pick(towns, ({ name }) => poverty(food, name) * less(km(name, found), FAR_WITH_A_STONE));
  if (!land) return;
  const one = newPerson(food.folk, luck, { home: land.name, years: Math.round(luck.near(18, 45)), courage, loyalty });
  if (caught) { dies(food.folk, one, 'an execution'); feel(food, order, land.name, 1); }
  tell({ what: 'a white stone is sold', land: land.name, who: one.id, order, caught, market: luck.pick(MARKETS, (to) => reach(food, found, to)), grams: PRICE });
}

const ruledBy = (folk, id) => folk.seats.find(({ rules, holder }) => rules && holder === id);
// Who must be afraid of a secret: the ruler whom it is about.
function afraid(folk, { what, who, land }) {
  if (ruledBy(folk, who)) return ruledBy(folk, who);
  const child = what === 'birth' && folk.all[who];
  return child ? folk.seats.find((seat) => seat.rules && seat.land === child.group) : what === 'paid' && folk.seats.find((seat) => seat.rules && seat.land === land);
}
const KNOWS = ['a cook', 'a clerk', 'a healer', 'the keeper of the keys'];
const THREATENS = 0.01, SELLS_IT = 0.01, AN_ENEMY = 4;
const price = (what) => +firstDay('prices').find((row) => row.what === what).in_grams_of_astrel;
// A ruler with a 100 times larger part pays a 10 times higher price. At a middle part, it is the price of the list.
const SILENCE = price('Silence of a servant'), MIDDLE_PART = 2000;
const silence = (land) => SILENCE * Math.sqrt(partOf(land) / MIDDLE_PART);
// Who finds a secret can also sell it to the town that hates the ruler most, and this town says it aloud.
// Rule: people 39.
function sells(food, secret, seat, ruler, luck, tell) {
  const [enemy] = food.lands.filter(({ name }) => name !== seat.land && rulerOf(food, name)).map(({ name }) => [name, quarrel(food, seat.land, name)]).sort((one, two) => two[1] - one[1]);
  if (!enemy || !luck.happens(SELLS_IT * more(enemy[1], AN_ENEMY, 6) * fresh(food, 'a secret is sold', seat.land))) return false;
  const one = newPerson(food.folk, luck, { home: seat.place, group: seat.land, years: Math.round(luck.near(20, 55)), job: luck.pick(KNOWS), loyalty: Math.round(luck.near(1, 5)) });
  feel(food, seat.land, enemy[0], 2);
  tell({ what: 'a secret is sold', land: seat.land, other: enemy[0], who: one.id, holds: ruler.id, with: rulerOf(food, enemy[0]).id, job: one.job, about: secret.what });
  comesOut(food.folk, secret, luck.at('comes out'), (event) => event && tell(event));
  return true;
}
// Rule: people 33.
export function threats(food, luck, tell) {
  const { folk } = food;
  for (const secret of [...folk.secrets]) {
    const seat = afraid(folk, secret), ruler = seat && folk.all[seat.holder];
    const own = luck.at(secret.what, secret.who);
    if (!isAlive(ruler) || !isAlive(folk.all[secret.who])) continue;
    if (sells(food, secret, seat, ruler, own.at('sells'), tell)) continue;
    if (!own.happens(THREATENS * fresh(food, 'a threat', seat.land))) continue;
    const one = newPerson(folk, own, { home: seat.place, group: seat.land, years: Math.round(own.near(20, 55)), job: own.pick(KNOWS), ambition: Math.round(own.near(5, 10)), loyalty: Math.round(own.near(1, 5)) });
    // A clever ruler pays, a brave one says no, and one without loyalty has the person killed.
    // Only a ruler with enough left of the own part can pay.
    const town = landOf(food, seat.land), grams = town?.ruler ? silence(town) : Infinity;
    const ways = town?.ruler && leftOfPart(town) >= grams ? ['pays', 'refuses', 'kills'] : ['refuses', 'kills'];
    const end = own.pick(ways, (how) => ({ pays: ruler.cleverness, refuses: ruler.courage, kills: 11 - ruler.loyalty })[how]);
    tell({ what: 'a threat', land: seat.land, who: one.id, holds: ruler.id, job: one.job, end, about: secret.what });
    if (end === 'pays') paysPerson(food, town, one, grams);
    if (end === 'kills') { dies(folk, one, 'murder'); change(folk, ruler, 'loyalty', -1, 'Had a servant killed'); }
    if (end === 'refuses') comesOut(folk, secret, own.at('comes out'), (event) => event && tell(event));
  }
}

// So far a paid killer walks for half as much work. Above this quarrel, a ruler thinks of it.
const FAR_FOR_A_KILLER = 2000, DEADLY = 7, PAYS = 0.08;
// In a family feud, who does not dare to go pays somebody. An old hate moves less.
const PAYS_IN_A_FEUD = 0.04, FORGETS = 25;
const KILLS = 0.5, CAUGHT_AFTER = 0.3, CAUGHT_BEFORE = 0.7, TALKS = 0.6, KNOWN = 4;
// A larger town guards its ruler better. Four times the guards make the price two times as high.
const KILLER = price('Killer for hire'), MIDDLE_GUARDS = 30;
const GUARDS = Object.fromEntries(firstDay('places').map((row) => [row.place, +row.always_ready]));
const killer = (target) => KILLER * Math.sqrt((1 + (GUARDS[target.group] ?? MIDDLE_GUARDS)) / (1 + MIDDLE_GUARDS));
const canHire = (food, payer, target) => {
  const land = landOf(food, payer.group);
  return Boolean(land?.ruler) && leftOfPart(land) >= killer(target);
};
// One person takes the coins, and goes alone, or says no.
function sends(food, own, payer, target, tell, feud) {
  const { folk } = food;
  const from = payer.group, to = target.group, no = refuses(own.at('the coins'));
  if (no) return saysNo(food, own.at('says no'), tell, no, { land: from, other: to, holds: payer.id, with: target.id, about: 'a murder', ...feud });
  const hired = newPerson(folk, own, { home: payer.home, years: Math.round(own.near(20, 45)), courage: Math.round(own.near(6, 10)), loyalty: Math.round(own.near(1, 5)) });
  paysPerson(food, landOf(food, from), hired, killer(target));
  const killed = own.happens(KILLS);
  const known = own.happens(killed ? CAUGHT_AFTER : CAUGHT_BEFORE) && own.happens(TALKS);
  if (killed) dies(folk, target, 'murder');
  if (killed && known) wrongs(folk, payer, target);
  if (known && from !== to) feel(food, from, to, KNOWN);
  if (known) obeys(landOf(food, from), -1);
  else if (killed) folk.secrets.push({ what: 'paid', who: payer.id, land: to, from, since: folk.year, victim: target.name, of: target.id });
  tell({ what: 'a paid murder', land: to, other: from, who: payer.id, with: hired.id, before: target.id, killed, known, ...feud });
}

// Only who belongs to the family of a ruler has the coins for it.
const hasCoins = (folk, one) => folk.seats.some(({ rules, holder }) => rules && folk.all[holder]?.group === one.group && folk.all[holder]?.family === one.family);
// Rule: people 34.
export function killers(food, luck, tell) {
  const { folk } = food;
  for (const one of Object.values(folk.all)) {
    if (!one.grudges?.length || !isAlive(one) || !isAdult(folk, one) || one.fled || !hasCoins(folk, one)) continue;
    for (const hate of one.grudges) {
      const target = folk.all[hate.who], own = luck.at(one.id, hate.who);
      if (!isAlive(target) || target.fled) continue;
      const grown = folk.year - Math.max(hate.since, one.born + 18);
      if (!own.happens(PAYS_IN_A_FEUD * (11 - one.courage) / 5 * (11 - one.loyalty) / 5 * less(grown, FORGETS) * less(homesApart(one, target), FAR_FOR_A_KILLER))) continue;
      if (!canHire(food, one, target)) continue;
      one.grudges = one.grudges.filter((other) => other !== hate);
      sends(food, own, one, target, tell, { of: hate.of });
      return;
    }
  }
  const hated = foes(food);
  for (const from of food.lands) {
    const payer = rulerOf(food, from.name);
    if (!payer) continue;
    const wants = PAYS * wantsMore(payer) * isFalse(payer) * (1 - poverty(food, from.name) / 2);
    const hates = new Set(hated(from.name));
    for (const to of food.lands) {
      const target = hates.has(to.name) && to !== from && rulerOf(food, to.name);
      if (!target || target === payer) continue;
      const own = luck.at(from.name, to.name);
      if (!own.happens(wants * more(quarrel(food, from.name, to.name), DEADLY, 8) * less(km(from.name, to.name), FAR_FOR_A_KILLER)) || !canHire(food, payer, target)) continue;
      sends(food, own, payer, target, tell);
      return;
    }
  }
}

// A ditch brings water to more fields. In Varagne, a mill lets the families work more of them.
const BUILDS = 0.008, MORE_FIELDS = 1.03;
const hungryLastYear = ({ news }) => new Set(news.filter(({ what }) => what === 'hunger').map(({ land }) => land));
// Rule: people 35.
export function builders(food, luck, tell) {
  for (const town of hungryLastYear(food)) {
    const land = landOf(food, town), ruler = rulerOf(food, town), own = luck.at(town);
    if (!ruler || !land.fields || !own.happens(BUILDS * ruler.cleverness / 5 * fresh(food, 'a new mill or ditch', town))) continue;
    land.fields *= MORE_FIELDS;
    tell({ what: 'a new mill or ditch', land: town, who: ruler.id, mill: land.region === 'Varagne' });
  }
}

const STATUE = 0.06;
// Rule: people 36.
export function statues(food, luck, tell) {
  const won = new Map(food.news.filter(({ what }) => what === 'attack').map(({ land, who, won }) => (won ? [who, land] : [land, who])));
  for (const [town, other] of won) {
    const land = landOf(food, town), ruler = rulerOf(food, town), own = luck.at(town);
    if (!ruler || !own.happens(STATUE * ruler.ambition / 10 * fresh(food, 'a statue', town))) continue;
    land.fame = Math.min(10, land.fame + 1);
    const hungry = Boolean(land.hungry);
    // Stone and stone cutters cost grain.
    if (hungry) obeys(land, -1);
    tell({ what: 'a statue', land: town, other, who: ruler.id, hungry });
  }
}

// In the faith Rommola, people give away what they will miss. In a hunger, a few give everything.
const GIVES = 0.06, A_PART = 0.01, FOLLOW = 0.03;
// Rule: people 37.
export function givers(food, luck, tell) {
  for (const town of hungryLastYear(food)) {
    const land = landOf(food, town), own = luck.at(town), share = food.faith.shares[town]?.Rommola ?? 0;
    if (!rulerOf(food, town) || !own.happens(GIVES * share * fresh(food, 'somebody gives everything away', town))) continue;
    const one = newPerson(food.folk, own, { home: town, faith: 'Rommola', is: 'monk', years: Math.round(own.near(25, 60)), loyalty: Math.round(own.near(6, 10)) });
    const tons = land.people * EATS * A_PART;
    land.store += tons;
    food.faith.shares[town].Rommola = Math.min(0.97, share + FOLLOW);
    tell({ what: 'somebody gives everything away', land: town, who: one.id, tons });
  }
}

const PRIEST = 0.02, CLEVER = 6.5, YOUNG = [15, 28];
// Rule: people 38.
export function priests(food, luck, tell) {
  const { folk } = food;
  for (const seat of folk.seats.filter(({ rules, how }) => rules && RULING.includes(how))) {
    const [first] = heirs(folk, seat);
    for (const one of childrenOf(folk, seat.holder)) {
      const years = age(folk, one);
      if (one === first || !isAlive(one) || one.fled || one.sword || one.is || one.spouse || one.promised || years < YOUNG[0] || years > YOUNG[1] || seatsOf(folk, one.id).length) continue;
      if (!luck.at(one.id).happens(PRIEST * 2 * more(one.cleverness, CLEVER, 6) * fresh(food, 'a child becomes a priest', seat.land))) continue;
      one.is = 'priest';
      tell({ what: 'a child becomes a priest', land: seat.land, who: one.id, holds: seat.holder });
    }
  }
}

// So many of the farmers who were sold get home, and people talk about it.
const HOME = 0.12;
// Rule: people 40.
export function escapes(food, luck, tell) {
  for (const { land: seller, other: town } of food.news.filter(({ what }) => what === 'prisoners go to the mines')) {
    const land = landOf(food, town), own = luck.at(town, seller);
    if (!land?.ruler?.id || !own.happens(HOME)) continue;
    const one = newPerson(food.folk, own, { home: town, years: Math.round(own.near(18, 45)), courage: Math.round(own.near(6, 10)) });
    feel(food, town, seller, 1.5);
    // Their own lord did not buy them back.
    obeys(land, -0.5);
    tell({ what: 'a farmer escapes the mines', land: town, other: seller, who: one.id });
  }
}

export function deedsYear(food, luck, tell) {
  for (const one of [peaces, whiteStones, threats, killers, builders, statues, givers, priests, escapes]) one(food, luck.at(food.year, one.name), tell);
}
