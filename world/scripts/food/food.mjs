// Decides, harvest by harvest, how much grain each land has, who sells and buys it, and who dies or leaves because of hunger.
// A land is a town with its villages.
// The script century.mjs tells what happens in a hundred years.
import { beastsYear, firstBeasts } from '../magic/beasts.mjs';
import { grain, weathers } from './harvest.mjs';
import { customsYear, firstCustoms } from '../customs/customs.mjs';
import { faithYear, firstFaith, givesUp } from '../customs/faith.mjs';
import { aYear, fillSeats, withNames } from '../people/generations.mjs';
import { aimFor, attacked, feel, fightFor, follows, goal, help, quarrel, raid, rises } from './hunger.mjs';
import { CITIES, copied, firstDay, RULE } from '../shared/lists.mjs';
import { kings, saves, titles } from '../realms/kings.mjs';
import { firstMagic, magicYear } from '../magic/magic.mjs';
import { crowdsYear, stands } from './crowds.mjs';
import { landYear } from './land.mjs';
import { scarsYear } from '../century/scars.mjs';
import { firstStory, storyYear } from '../century/story.mjs';
import { council } from '../towns/council.mjs';
import { smallThings } from '../towns/small.mjs';
import { mereYear } from './mere.mjs';
import { wishes } from '../war/wishes.mjs';
import { BANDITS, BIRTHS, DEATHS, DIE, EATS, farmVillage, FOOD, inTranelle, LEAVE, perHectare, reserve } from './village.mjs';
import { dig, firstMines, FOR_OTHER_USES, need, stones } from './mines.mjs';
import { firstOrders, open, ordersYear } from '../orders/orders.mjs';
import { change, firstPeople } from '../people/people.mjs';
import { way } from '../shared/roads.mjs';
import { fought, prisoners } from '../war/prisoners.mjs';
import { takesEmpty } from '../war/others.mjs';
import { afterWars } from '../war/after.mjs';
import { pactsYear, plan } from '../war/pacts.mjs';
import { carts, eaten, huntersYear } from '../animals/hunters.mjs';
import { decides, dies, seatOfTown } from '../people/seats.mjs';
import { wrongs } from '../people/heart.mjs';
import { firstSecrets, secretsYear } from '../orders/secrets.mjs';
import { firstSickness, hardTime, sicknessYear } from '../customs/sickness.mjs';
import { firstRoads } from '../orders/tolls.mjs';
import { drySeaYear, firstDrySea } from '../clans/drysea.mjs';
import { firstMedrenne, medrenneEats, medrenneYear } from '../clans/medrenne.mjs';
import { earns, firstTrade, paid, tradeYear } from '../trade/trade.mjs';
import { firstGuilds } from '../trade/guilds.mjs';
import { firstForest, forestYear } from '../forest/forest.mjs';
import { firstFree, freeEat, freeYear } from '../villages/free.mjs';
import { firstPlaces, placesEat, placesYear } from '../places/places.mjs';
import { movesYear, seekersHalf } from '../moves/moves.mjs';
import { judgements } from '../towns/judge.mjs';
import { payYear, paysDuel, takes } from '../war/pay.mjs';
import { companiesYear, firstCompanies } from '../companies/companies.mjs';
import { despair, firstState, stateYear } from '../towns/state.mjs';
import { deedsYear } from '../people/deeds.mjs';
import { carry, emptiesPurses, firstChest, richer } from '../trade/chest.mjs';
import { fillsPurses, livesIn } from '../towns/votes.mjs';
import { affords, attackForGrain, borrowForBread, debtYear, loot } from '../trade/debts.mjs';
import { firstMarket, marketYear } from '../trade/market.mjs';
import { protectionYear } from '../protection/protection.mjs';
import { protectorOf } from '../war/army.mjs';
import { forMetal } from '../war/metal.mjs';
import { asleep, cityRulers, isCity, touched, wakes } from '../people/rulers.mjs';
import { notGrain, townLands, withMines } from './towns.mjs';
import { CART, carts as sendCarts, prices, WAY, wantsToKeep } from './price.mjs';
import { less, more } from '../shared/scales.mjs';
import { numbered } from '../shared/causes.mjs';
import { firstTroubles, troublesYear } from '../troubles/troubles.mjs';
import { heroesYear } from '../heroes/heroes.mjs';
import { government } from '../people/government.mjs';
import { presetYear } from '../century/presets.mjs';

const FIRST_YEAR = 1041;
const GROWS = 1 + (BIRTHS - DEATHS) / 1000;
// Stones in a year that the fields of Varagne need, 40 for each farm village.
const FOR_FIELDS = 42000;
// Beetles and wet stores take this part of a small store in half a year. A store for more days than "OLD" rots much
// faster, because the grain at the bottom gets old.
const ROTS = 0.01, OLD = 385;
// Without salt, it rots faster.
// Rules: food 32, trade 16.
export const stale = ({ store, people, lack }) => Math.min(1, ROTS * (1 + (1000 * store / people / FOOD / OLD) ** 3) * (1 + (lack?.salt ?? 0)));
// Without metal for their tools, the fields give less, and without wood, fewer houses are built, so fewer children stay. A town with little
// grain of its own eats more of it without dried fish.
// Rule: trade 16.
const BAD_TOOLS = 0.05, NO_HOUSES = 0.5, NO_FISH = 0.05, NO_SPICES = 2;
const little = ({ fields, people }) => Math.max(0, 1 - fields / (people * EATS));
// Hungry people work more land, and new ground gives less than the old one.
const ANSWER = 0.3, MOST_WORK = 1.25;
// While the stores are not full, people work so much more land than they need in a normal year. A clever ruler works more of it, and
// builds more room for the grain.
const RESERVE = 0.03, [MORE_LAND, MORE_ROOM] = [0.015, 0.2];
// The part of its fields that a land works only to sell the grain, on top of the fields of the first day. It is below 0 when people left fields.
// Traders of Neresol have the longer walk, so they wait for a better price. More such fields come slower and slower around "TO_SELL".
// A small town keeps this part of its land when the winner takes villages: the town with its own fields.
const MOST_OF_A_LAND = 0.5;
const TO_SELL = 0.15, SELLS_MORE = 0.3, NEW_FIELDS = 0.01, PAYS_FROM = { Neresol: 1.2 };
// Of the fields whose grain found no place, a town leaves this part in a year, because one good harvest is only luck. Fields that people left
// some years ago need less work than new ones.
const LEAVES = 0.3, BACK = 0.05;
// While a store is below this part of what the ruler wants, only a part of a good harvest is for sale.
const LOW = 0.4;
// How clever a ruler must be to buy half of what the store lacks before anybody is hungry.
const CAREFUL = 7;
// The part of what the store lacks that a ruler buys. After a hunger, everybody does it. Cheap bread helps. Who lives from carts always does it.
// Rule: food 33.
export const buysAhead = ({ hungry, cares, ruler, price, usual, buys, people }) => (hungry || cares > 0 ? 1 : Math.min(1, Math.max(buys / people / EATS, more(ruler?.cleverness ?? 5, CAREFUL) * usual / price)));
// How strongly a dear price makes a city richer. At twice the usual price, it can buy 9 of 100 more stones. A higher number starves the other towns.
const RICHER = 1 / 8;
// Help and hate from the time after the first day become weaker with each half year.
const FORGETS = 0.98, FORGOTTEN = 0.01;
// Of the people who became bandits, half are dead or work again after about ten years.
const STAY_BANDITS = 0.966;
// A land that buys grain has just a little more than it eats in a normal year.
const ENOUGH = RULE.grainForEachEaten;

const cloneState = (value, seen = new WeakMap()) => {
  if (value === null || typeof value !== 'object') return value;
  const known = seen.get(value);
  if (known) return known;
  if (Array.isArray(value)) {
    const result = new Array(value.length);
    seen.set(value, result);
    for (const key of Object.keys(value)) result[key] = cloneState(value[key], seen);
    return result;
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    const result = structuredClone(value);
    seen.set(value, result);
    return result;
  }
  const result = Object.create(prototype);
  seen.set(value, result);
  for (const key of Object.keys(value)) result[key] = cloneState(value[key], seen);
  return result;
};

// The memory is large, and an entry never changes: a new event puts a new one. So a copy of the list of keys is enough.
const copyOfMemory = (memory) => {
  const copy = {};
  for (const key in memory) copy[key] = memory[key];
  return copy;
};

const places = firstDay('places');
const regions = Object.fromEntries(firstDay('food-by-region').map((row) => [row.where, row]));
const ON_THE_WATER = ['Lumera', 'Madrel', 'Porzate', 'Bomola', 'Ovarim', 'Piassut'];

const bands = firstDay('companies-clans-and-bandits');
const BANDS = { Medrenne: 'Bandits of Medrenne', Tranelle: 'Bandits of Tranelle', Varagne: 'Bandits of Varagne', Neresol: 'Bandits of Neresol', 'the crevices': 'Bandits of the crevices' };
// The council of a town without a ruler in the lists.
const COUNCIL = { name: '', ambition: 5, courage: 5, loyalty: 5, cleverness: 5 };

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
// What a land eats in half a year.
const eatsNow = ({ people }) => people * EATS / 2;
const place = (name) => places.find((row) => row.place === name);

const rich = (name) => place(name).coins_in_grams_of_astrel / place(name).people;
const middle = sum(CITIES.Varagne, rich) / CITIES.Varagne.length;
// For one normal year, in tons: "fields" is the grain, "other" comes from fish, moss and the wood, and "sells" and "buys" go over the roads. A town buys what it
// does not grow or catch, but nobody sends for less than one cart in half a year.
const mustBuy = ({ people, fields, other }) => { const tons = people * EATS * ENOUGH - fields - other; return tons / 2 < CART ? 0 : tons; };
const over = ({ people, fields, other }) => Math.max(0, fields + other - people * EATS);
function firstLands() {
  const villages = Object.groupBy(firstDay('villages-of-the-lords'), ({ lord }) => lord);
  const mere = [...Object.keys(villages), ...ON_THE_WATER].map((name) => {
    const own = (villages[name] ?? []).map(({ kind }) => inTranelle.find((row) => row.kind.toLowerCase() === kind));
    const { people: town, own_fields_in_hectares: fields, food_store_in_days: days } = place(name);
    const people = +town + sum(own, (one) => +one.people);
    const grown = (+fields + sum(own, (one) => +one.fields_in_hectares)) * perHectare;
    const eatsFrom = (hectares, all) => hectares * perHectare / (all * EATS);
    const store = reserve(days, +town, eatsFrom(+fields, +town)) + sum(own, (one) => reserve(one.food_store_in_days, +one.people, eatsFrom(+one.fields_in_hectares, +one.people)));
    return { name, region: 'Tranelle', people, fields: grown, other: notGrain(name), store };
  });
  const west = Object.entries(CITIES).flatMap(([region, cities]) => {
    const all = regions[region];
    const share = (name) => place(name).people / sum(cities, (city) => +place(city).people);
    return cities.map((name) => {
      const people = all.people * share(name), town = +place(name).people;
      return {
        name, region, people, fields: all.grain_after_seed_and_losses_in_tons * share(name), other: all.other_food_as_tons_of_grain * share(name),
        store: reserve(place(name).food_store_in_days, town) + reserve(farmVillage(region).food_store_in_days, people - town),
      };
    });
  });
  const edge = [regions['Strongholds and the edge of the crevices'], regions['Miners and slaves in the crevices']];
  const edgePeople = sum(edge, (row) => +row.people);
  const crevices = { name: 'the crevices', region: 'the crevices', people: edgePeople, fields: 0, other: sum(edge, (row) => +row.other_food_as_tons_of_grain), store: reserve(250, edgePeople, 0) };
  const old = [...mere, ...west, crevices], ties = Object.groupBy(firstDay('ties'), ({ tie }) => tie);
  const protectors = Object.fromEntries(ties.protectorate.map(({ town, city }) => [town, city]));
  // The old lands are cities, lords and the crevices. Each city can sell grain.
  const cities = new Set(old.map(({ name }) => name).filter((name) => name !== 'the crevices'));
  const lands = [...old, ...townLands(new Set(old.map(({ name }) => name)))].map(withMines).map((land) => ({
    ...land, hadCoins: firstChest(land), coins: 0, buys: mustBuy(land), sells: over(land), city: cities.has(land.name) || isCity(land.name), atFirst: land.people, work: 1, full: land.store * 1.05 + land.people * EATS * 0.03,
    hungry: 0, tired: 0, forSale: 0, unsold: 0, wasted: 0,
    // A rich city or town buys more stones.
    // Rule: food 4.
    pays: land.region === 'Varagne' ? Math.sqrt(Math.sqrt(Math.sqrt(rich(land.name) / middle))) : 0,
    ...(land.name === 'the crevices' ? {} : { ruler: COUNCIL, ...firstState(land.name), protector: protectorOf(land.name) ?? protectors[land.name] ?? null }),
  }));
  // The year before the first day was a normal one, with full stores, and each town offered what it did not eat. So the market of such a year says how much the
  // old farm cities sold. The other towns begin with nothing sold, and the first harvest counts their sales.
  const normal = () => prices(lands, eatsNow, ({ full }) => full), before = normal();
  for (const land of lands) land.usual = before.get(land.name);
  const { sells } = sendCarts(lands, { sends: new Map(lands.filter((land) => land.sells).map((land) => [land, land.sells / 2])), lacks: new Map(), eats: eatsNow, price: before });
  for (const land of lands) land.sells = CITIES[land.region]?.includes(land.name) ? 2 * (sells.get(land) ?? 0) : 0;
  const first = prices(lands, eatsNow), usual = normal();
  // "usual" is the price when all stores are full, and "dear" says how much more the buyers of a city pay today.
  for (const land of lands) Object.assign(land, { price: first.get(land.name), usual: usual.get(land.name), dear: 1, coming: 0 });
  return lands;
}

const firstBandits = Object.fromEntries(Object.entries(BANDS).map(([region, name]) => [region, +bands.find((row) => row.name === name).fighters]));
// Rule: protection 10.
const firstPacts = () => firstDay('ties').filter(({ tie }) => tie === 'alliance').map(({ town, city }) => ({ towns: [city, town], kind: 'defence', against: null, why: 'the way', since: 0, rulers: [] }));
export const firstFood = copied(() => { const lands = firstLands(), folk = firstPeople(); cityRulers(folk, lands); for (const land of lands) if (land.ruler && !seatOfTown(folk, land.name)) land.ruler = asleep(land.name, FIRST_YEAR) ?? COUNCIL; const food = { year: 1, half: 1, memory: {}, usualCarts: sum(lands, ({ buys }) => buys) / 2, lands, faith: firstFaith(lands), sick: firstSickness(), customs: firstCustoms(), news: [], mines: firstMines(), bandits: { ...firstBandits }, firstBandits, feelings: {}, pacts: firstPacts(), fought: {}, wars: [], folk, roads: firstRoads(), orders: firstOrders(), secrets: firstSecrets(), magic: firstMagic(), beasts: firstBeasts(), kings: {}, scars: [], story: firstStory(), peaces: [], lies: [], martyrs: [], upstarts: [], fallen: [], closed: 0, wary: 0, trade: firstTrade(), debts: [], clans: { medrenne: firstMedrenne(), drySea: firstDrySea() }, forest: firstForest(), free: firstFree(), places: firstPlaces(), seekers: [], troubles: firstTroubles(), market: firstMarket(lands, firstOrders()), companies: firstCompanies(), arrives: 1, passes: 1 };
  firstGuilds(food);
  return food; });

// One harvest, and the half year until the next one. "wars" are the names of the lands where an army stood before this harvest.
// Rule: food 14.
export function harvest(before, seed, wars = before.wars) {
  const food = { ...before, bandits: Object.fromEntries(Object.entries(before.bandits).map(([region, n]) => [region, before.firstBandits[region] + (n - before.firstBandits[region]) * STAY_BANDITS])), feelings: Object.fromEntries(Object.entries(before.feelings).filter(([, much]) => Math.abs(much) > FORGOTTEN).map(([who, much]) => [who, much * FORGETS])), wars: [], ...cloneState({ folk: before.folk, pacts: before.pacts, roads: before.roads, orders: before.orders, secrets: before.secrets, mines: before.mines, magic: before.magic, beasts: before.beasts, kings: before.kings, trade: before.trade, clans: before.clans, forest: before.forest, free: before.free, places: before.places, seekers: before.seekers, troubles: before.troubles, faith: before.faith, sick: before.sick, fought: before.fought, scars: before.scars, story: before.story, peaces: before.peaces, lies: before.lies, martyrs: before.martyrs, upstarts: before.upstarts, fallen: before.fallen, customs: before.customs, companies: before.companies }), memory: copyOfMemory(before.memory) };
  food.debts = before.debts.map((debt) => ({ ...debt }));
  const { year, half, folk } = food;
  // Each subject and each town has its own rolls in this half of the year.
  const own = (...names) => seed.at(year, half, ...names);
  const sky = weathers(year, own('weather'), food.preset?.bad_harvests);
  const events = [];
  const tell = (event) => event && events.push(numbered(food, { year, half, ...event }, events.length + 1));
  food.marches = [];
  const tellMarches = () => food.marches.splice(0).forEach(tell);
  // The harvests come first, because hunger and hunters follow from them.
  for (const [region, how] of Object.entries(sky)) if (how < 1) tell({ what: how < 0.5 ? 'very bad harvest' : 'bad harvest', region });
  const tellFolk = (event) => event && tell(withNames(folk, event));
  const lands = food.lands.map((land) => ({ ...land, hungry: Math.max(0, land.hungry - 1) }));
  const mood = (town) => lands.find(({ name }) => name === town)?.obeys ?? 5;
  const findRulers = () => lands.forEach((land) => { if (land.ruler) land.ruler = decides(folk, land.name) ?? asleep(land.name, FIRST_YEAR + year - 1, seed) ?? COUNCIL; });
  // What an event about a person changes between two towns, and for the people of one.
  const felt = (event) => {
    if (event.quarrel) feel(food, ...event.quarrel);
    const land = event.mood && lands.find(({ name }) => name === event.mood[0]);
    if (land) land.obeys = Math.max(1, land.obeys + event.mood[1]);
  };
  const tellDeed = (event) => { if (!event) return; tellFolk(event); felt(event); };
  food.lands = lands;
  livesIn(food);
  fillsPurses(food, sky, own('the purses'));
  medrenneEats(food, sky, tell);
  freeEat(food, sky, own('the hungry of the villages'), tell);
  placesEat(food, sky, own('the hungry of the new towns'), tell);
  if (half === 1) {
    stateYear(food);
    for (const event of aYear(folk, own('people'), { mood, quarrel: (one, two) => quarrel(food, one, two) })) {
      tell(event);
      if (event.what === 'a marriage' && event.peace) feel(food, event.land, event.other, -event.peace);
      felt(event);
    }
    heroesYear(food, own('heroes'), tell);
    findRulers();
    ordersYear(food, own('orders'), tellFolk, events);
    secretsYear(food, own('secrets'), tellFolk);
    magicYear(food, own('magic'), tellFolk, events);
    beastsYear(food, own('beasts'), tellFolk);
    kings(food, own('kings'), tellFolk);
    findRulers();
    pactsYear(food, own('pacts'), tellFolk);
    tradeYear(food, own('trade'), tellFolk);
    findRulers();
    sicknessYear(food, own('sickness'), tellFolk);
    faithYear(food, own('faith'), tellFolk);
    findRulers();
    customsYear(food, own('customs'), tellFolk);
    huntersYear(food, own('animals'), tellFolk);
    medrenneYear(food, own('Medrenne'), tellFolk);
    findRulers();
    forestYear(food, own('forest'), tellFolk);
    findRulers();
    freeYear(food, own('villages'), tellFolk);
    movesYear(food, own('moves'), tellFolk);
    findRulers();
    payYear(food, own('pay'), tellFolk);
    findRulers();
    deedsYear(food, own('deeds'), tellDeed);
    findRulers();
    companiesYear(food, own('companies'), tellFolk);
    findRulers();
    judgements(food, own('judges'), tell);
    fillSeats(folk, own('seats'), tellFolk, mood);
    emptiesPurses(food);
  } else drySeaYear(food, own('the Dry Sea'), tellFolk); // The water from the ice comes at the start of the second half year.
  seekersHalf(food, own('seekers'), tellFolk);
  findRulers();
  // Without spices there is no meat for the rich, so the noble families of a city love their ruler less.
  const noble = new Set(Object.values(folk.seats).filter(({ title }) => title.startsWith('Head of a noble family')).map(({ land }) => land));
  for (const land of lands) {
    if (!land.ruler) continue;
    if (land.holder && year >= land.until) land.holder = null;
    // People forget slowly.
    // Rule: trade 16.
    const without = noble.has(land.name) ? NO_SPICES * (land.lack?.spices ?? 0) : 0;
    if (!land.hungry && land.obeys < 5 - without) land.obeys += 0.1;
    else if (without && land.obeys > 5 - without) land.obeys = Math.max(1, land.obeys - 0.1);
  }
  // Rule: food 7.
  const room = (land) => land.full * (1 + MORE_ROOM * Math.max(0, (land.ruler?.cleverness ?? 5) - 5)) + (saves(food, land.name)?.need[land.name] ?? 0);
  // More fields need more hands, so a land works fewer of them when it lost people, and none in a war. With the people of the first day it is 1.
  const hands = (land) => (land.ruler && !wars.includes(land.name) ? Math.min(1, more(land.people / land.atFirst, 0.85, 12) / more(1, 0.85, 12)) : 0);
  const reserve = (land) => (hands(land) && land.store < room(land) ? hands(land) * Math.max(0, RESERVE + MORE_LAND * (land.ruler.cleverness - 5)) : 0);
  const works = (land) => land.work + reserve(land) + land.forSale;
  // What a ruler wants in the store before the town sells. For a war, the ruler keeps all of it.
  // Rule: food 34.
  const aim = (land) => room(land) * (saves(food, land.name) ? 1 : wantsToKeep(land.ruler));
  // New fields need ditches and years of work, so a land follows the price slowly. Without hands, the new fields are the first to go. A town with
  // grain that nobody wants leaves the fields of this grain, and it comes back to them when the store is low.
  // Rules: food 15, food 35.
  if (half === 1) for (const land of lands) if (land.ruler && land.fields) {
    const good = SELLS_MORE * Math.max(0, land.dear * paid(food, land) - (PAYS_FROM[land.region] ?? 1)) * land.ruler.ambition / 5;
    const wants = !land.hungry && land.sells ? hands(land) * good * less(land.forSale, TO_SELL, 2) : 0;
    if (land.wasted) land.forSale -= Math.min(LEAVES * land.wasted / land.fields, works(land) / 2);
    else if (land.forSale < 0) land.forSale = Math.min(0, land.forSale + (land.store < aim(land) ? BACK : 0));
    else land.forSale = Math.max(0, land.forSale + Math.min(NEW_FIELDS, Math.max(-2 * NEW_FIELDS, wants - land.forSale)));
    land.wasted = 0;
  }
  // Fewer people work fewer fields, and these need fewer stones. New ground is not tired yet.
  const west = lands.filter(({ pays }) => pays);
  const worked = sum(west, ({ people }) => people) / sum(west, ({ atFirst }) => atFirst);
  const supply = (stones(food.mines) - FOR_OTHER_USES * (1 - givesUp(food))) / (FOR_FIELDS * worked * need(food.mines));

  // Who gets less for the grain buys fewer stones, and a town that has more coins than on the first day buys more of them. The others then find fewer.
  const chest = (land) => Math.max(0.01, richer(land)) ** RICHER, average = sum(west, (land) => land.people * land.pays * chest(land)) / sum(west, (land) => land.people * land.pays);
  const usual = new Map(west.map((land) => [land, +(supply * land.pays * chest(land) / average * Math.sqrt(earns(food, land))).toFixed(5)]));
  // A city that sells at a high price buys more of them, up to what its fields need. The others then find fewer.
  // Rule: food 30.
  const extra = (land) => (land.sells ? Math.max(0, Math.min(1, usual.get(land) * land.dear ** RICHER) - usual.get(land)) : 0);
  const others = 1 - sum(west, (land) => land.people * extra(land)) / sum(west, (land) => land.people * usual.get(land));
  const gets = (land) => (usual.get(land) * others + extra(land)) * (land.young ?? 1);

  const left = new Map(lands.map((land) => {
    const weather = sky.of(land.region, land.name);
    const eats = land.people * EATS / 2 * (1 + NO_FISH * (land.lack?.dried_fish ?? 0) * little(land));
    const field = grain({ fields: land.fields, stones: land.pays ? gets(land) : 1, hands: land.people / land.atFirst, war: wars.includes(land.name) || Boolean(food.closed && land.region === 'Tranelle') }, weather) * (1 - BAD_TOOLS * (land.lack?.metal ?? 0)) * (1 - eaten(land, year)) * (1 - (land.away?.share ?? 0))
      // Soldiers work no fields. About half of the people of a town work them.
      * (1 - Math.min(1, 2 * (land.soldiers ?? 0) / land.people));
    // Farmers far away with an army miss the harvest.
    const { away } = land;
    if (away) away.harvests > 1 ? land.away = { ...away, harvests: away.harvests - 1 } : delete land.away;
    const rest = (field + land.other) * works(land) / 2 - eats;
    return [land, { rest, eats, weather, away }];
  }));

  // What an attack changes: the dead, the villages, the town, and the two rulers.
  function fights(attack, land = lands.find(({ name }) => name === attack?.land)) {
    tellMarches();
    if (!attack) return;
    const luck = own('after a fight', attack.who, land.name);
    tell(attack);
    const who = lands.find(({ name }) => name === attack.who);
    paysDuel(food, attack.duel);
    paysDuel(food, attack.then?.duel);
    for (const [name, dead] of Object.entries(attack.dead)) lands.find((one) => one.name === name).people -= dead;
    who.tired = year + 4;
    for (const name of Object.keys(attack.against)) { const one = lands.find((land) => land.name === name); one.tired = Math.max(one.tired, year + 1); }
    food.wars.push(who.name, land.name, ...Object.keys(attack.against));
    if (attack.villages) {
      // The villages change their lord, with their people, fields and grain.
      const part = Math.min(MOST_OF_A_LAND, attack.villages * farmVillage(land.region).people / land.people);
      for (const what of ['people', 'atFirst', 'fields', 'store', 'full', 'hadCoins', 'coins']) {
        const moves = land[what] * part;
        land[what] -= moves;
        who[what] += moves;
      }
    }
    if (attack.town) takes(land, who);
    if (attack.town) Object.assign(land, { holder: who.name, since: year, until: year + attack.obeys, obeys: 3 });
    const leader = attack.leaders;
    for (const name of [attack.who, attack.land]) {
      if (attack.fallen.includes(name) && leader[name].id) {
        dies(folk, leader[name], attack.duel ? 'a duel' : 'a battle');
        wrongs(folk, leader[name === attack.who ? attack.land : attack.who], leader[name]);
        fillSeats(folk, luck, tellFolk, mood);
      } else if (leader[name]?.id) change(folk, leader[name], 'courage', (name === attack.who) === attack.won ? 1 : -1, (name === attack.who) === attack.won ? 'Won a war' : 'Lost a war');
    }
    fought(food, who.name, land.name);
    for (const caught of attack.caught) prisoners(food, caught, attack.town, luck, tellFolk);
    findRulers();
    // Others see that the fighters are away.
    fights(takesEmpty(food, lands, attack, luck.at('empty')));
  }

  // What each land has until the next harvest, and what it lacks when no cart comes.
  const has = new Map(lands.map((land) => [land, land.store * (1 - stale(land)) + left.get(land).rest + land.coming]));
  const lacks = new Map(lands.map((land) => [land, Math.max(0, -has.get(land))]));
  for (const land of lands) Object.assign(land, { store: Math.max(0, has.get(land)), coming: 0 });
  // Each town sells what is over in the store, and a part of a good harvest. With a low store this part is small, and a hungry town closes its gate.
  // Rules: food 5, food 6.
  const sends = new Map(lands.filter((land) => land.ruler && !land.hungry && has.get(land) > 0).map((land) => {
    const over = Math.max(0, has.get(land) - aim(land)), harvest = Math.max(0, Math.min(has.get(land), left.get(land).rest) - over);
    return [land, carts(land, year) * open(food, land.name) * (over + harvest * more(has.get(land) / aim(land), LOW))];
  }));
  // What a town cannot grow itself in a normal year, it plans to buy. A town that grows enough buys only for the store.
  for (const land of lands) {
    const part = land.work + Math.max(0, land.forSale);
    land.buys = mustBuy({ people: land.people, fields: land.fields * Math.min(1, land.people / land.atFirst) * part, other: land.other * part });
  }
  const fills = (land) => buysAhead(land) * Math.max(0, aim(land) - has.get(land) - land.buys / 2);
  // The price rises first where the food will not last, and the carts follow it.
  const bread = prices(lands, eatsNow, (land) => has.get(land) + land.buys / 2), grainCarts = [];
  // The market takes a price between what the grain costs and what it is worth to the buyer (trade/market.mjs).
  const asks = (land) => Math.sqrt(bread.get(land.name) * land.usual);
  for (const land of lands) borrowForBread(food, land, lacks.get(land), asks(land), own('debts', land.name));
  const deal = (from, to, tons, far) => grainCarts.push({ from, to, tons, cost: bread.get(from.name) + WAY * far / 1000, worth: bread.get(to.name) });
  const { now, later, loads, sold, sells, abroad } = sendCarts(lands, { sends, lacks, fills, eats: eatsNow, price: bread, passes: food.passes, closed: Boolean(food.closed), deal, affords: (land) => affords(land, asks(land)) });
  const arrives = food.arrives = abroad / food.usualCarts;
  for (const [land, tons] of later) land.coming = tons;
  for (const [land, tons] of loads) land.store -= tons;
  for (const land of lands) {
    land.dear = (land.dear + (sold.get(land) ?? 1)) / 2;
    land.sells = (land.sells + 2 * (sells.get(land) ?? 0)) / 2;
  }
  // The fields of Varagne buy their stones for the next harvest.
  const inFields = sum(west, (land) => land.people * gets(land)), bought = (stones(food.mines) - FOR_OTHER_USES) / 2;
  marketYear(food, lands, { grain: grainCarts, stones: new Map(west.map((land) => [land, bought * land.people * gets(land) / inFields])), wars, passes: food.passes, closed: Boolean(food.closed) });
  const comes = (land) => (now.get(land) ?? 0) * (land.toll > year ? 0.9 : 1) * open(food, land.name) * carts(land, year);
  const short = new Map(lands.map((land) => {
    const store = has.get(land) - (loads.get(land) ?? 0) + comes(land);
    land.unsold = Math.max(0, store - room(land));
    land.wasted += land.unsold;
    land.store = Math.min(room(land), Math.max(0, store));
    return [land, Math.max(0, -store)];
  }));
  // Neighbors who help, bandits and the next harvest change it again.
  const missing = new Map();
  for (const land of lands) {
    const { eats, weather, away } = left.get(land), luck = own('hunger', land.name);
    let lacks = short.get(land);
    // Below 3 of 100, people only eat a little less, and nobody asks for help.
    if (land.ruler && lacks / eats >= 0.03) {
      const helped = help(food, land, lands.filter((one) => !short.get(one)), lacks, luck);
      lacks -= helped.arrives;
      helped.events.forEach(tell);
    }
    const robbed = raid(food, land, luck);
    if (robbed) {
      land.store -= robbed.tons;
      tell(robbed);
    }
    const miss = Math.min(0.6, lacks / eats);
    missing.set(land.name, lacks);
    if (miss < 0.03) {
      land.people *= 1 + (GROWS - 1) / 2 * (1 - NO_HOUSES * (land.lack?.wood ?? 0));
      continue;
    }
    land.hungry = 3;
    hardTime(food.sick, land.region, year, miss, own('hard times', land.name));
    // The rates are for a whole year.
    let [dead, leave] = [DIE, LEAVE].map((part) => Math.round(land.people * miss * part / 2));
    // When no near land has food, people stay, and more of them die.
    const to = goal(land, lands, luck);
    if (!to) [dead, leave] = [dead + Math.round(leave / 3), 0];
    const bandits = Math.round(leave * BANDITS * despair(land));
    const tired = land.pays && gets(land) < 0.9;
    const why = weather < 1 ? (tired ? 'a bad harvest on tired soil, with too few stones' : 'a bad harvest') : wars.includes(land.name) || away ? 'the war' : tired ? 'too few stones for the tired soil' : land.buys && comes(land) < 0.45 * land.buys ? 'too few carts from the west' : 'an empty store';
    const there = to && lands.find(({ name }) => name === (to === 'Nocant' ? 'the crevices' : to));
    if (there) carry(land, there, leave - bandits);
    land.people -= dead + leave;
    if (there) there.people += leave - bandits;
    // Hungry people break new ground, and fish farther out.
    // Rule: food 13.
    if (luck.happens(ANSWER)) land.work = Math.min(MOST_WORK, land.work + 0.02);
    food.bandits[land.region] += bandits;
    tell({ what: 'hunger', land: land.name, region: land.region, miss, dead, leave, to, bandits, why });
    if (!land.ruler) continue;
    land.obeys = Math.max(1, land.obeys - 0.3 - 2 * miss);
    const angry = rises(land, miss, luck, year);
    if (angry) {
      follows(food, land, stands(land, angry, own('crowd', land.name)), luck, tell);
      findRulers();
    }
    fights(attacked(food, land, lands, luck), land);
    const raids = attackForGrain(food, land, own('grain', land.name));
    fights(raids);
    if (raids) loot(food, raids);
  }
  if (half === 1) for (const event of [...events]) if (['a realm grows', 'the others unite'].includes(event.what)) fights(takesEmpty(food, lands, event, own('empty', event.land, event.what)));
  // A child on the seat, or a family that nobody knows yet, is a good moment for an old enemy.
  for (const land of lands) {
    const seat = seatOfTown(folk, land.name);
    if (!seat || land.hungry || seat.weak < FIRST_YEAR + year - 1) continue;
    const attack = attacked(food, land, lands, own('weak seat', land.name), false);
    fights(attack && { ...attack, child: Boolean(seat.regent) }, land);
  }
  if (half === 1) for (const who of lands) fights(forMetal(food, lands, who, own('metal', who.name)));
  // After the second harvest, all stores are full, and two allies can go to war.
  const war = half === 2 && plan(food, lands, own('plans'));
  if (war) {
    // Two who fight for a better price want to beat the army of the city, not to take villages far from home.
    const aim = war.price ? { town: war.land.name, villages: true, km: Math.round(way(war.who.name, war.land.name).km / 2), hate: quarrel(food, war.who.name, war.land.name) } : aimFor(lands, war.who, war.land, own('allies'));
    const attack = aim && fightFor(food, lands, war.who, war.land, aim, own('allies'));
    fights(attack && { ...attack, ally: war.ally, price: war.price, villages: war.price ? 0 : attack.villages });
  }
  for (const attack of afterWars(food, lands, events, own('after the wars'), tellFolk)) fights(attack);
  if (half === 1) for (const attack of wishes(food, lands, own('wishes'), tellFolk)) fights(attack);
  if (half === 1) mereYear(food, lands, own('the Mere'), tellFolk);
  if (half === 2) for (const attack of protectionYear(food, lands, own('protection'), tellFolk)) fights(attack);
  if (half === 2) for (const attack of debtYear(food, own('debt year'), tellFolk)) fights(attack);
  tellMarches();
  crowdsYear(food, lands, events, own('crowds'), tellFolk, tell);
  landYear(food, lands, events, own('land'), tellFolk, mood);
  if (half === 1) council(food, lands, own('councils'), tellFolk);
  if (half === 1) smallThings(food, lands, events, own('small things'), tellFolk);
  placesYear(food, events, own('places'), tellFolk);
  if (half === 2) troublesYear(food, [...food.news, ...events], own('troubles'), tell);
  scarsYear(food, events, own('scars'), tellFolk);
  storyYear(food, [...events], own('story'), tellFolk);
  for (const event of events) for (const town of touched(event)) wakes(food, town, seed);
  government(food, events, own('government'), tell);
  titles(food);
  findRulers();
  presetYear(food);
  // Traders believe a new price only when it stays.
  const price = prices(lands, eatsNow, (land) => (missing.get(land.name) > 0 ? -missing.get(land.name) : land.store));
  for (const land of lands) land.price = (land.price + price.get(land.name)) / 2;
  return { food: { ...food, lands, news: half === 1 ? events : [...food.news, ...events], year: half === 2 ? year + 1 : year, half: half === 2 ? 1 : 2, mines: half === 2 ? dig(food.mines) : food.mines }, events, supply, arrives };
}
