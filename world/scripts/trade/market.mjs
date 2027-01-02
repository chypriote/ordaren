// Moves all goods between the towns by cart, and the coins that pay for them. Each coin comes from a chest and goes to a chest.
// The grain that people eat comes from food/price.mjs. Here are its coins, and all other goods.
import { onWater } from '../food/mere.mjs';
import { CART, WAY } from '../food/price.mjs';
import { firstDay, landIn } from '../shared/lists.mjs';
import { citiesOnTheWay, PLACE, way } from '../shared/roads.mjs';
import { FOR_OTHER_USES as OTHER_STONES } from '../food/mines.mjs';
import { letsIn } from '../towns/state.mjs';
import { more } from '../shared/scales.mjs';
import { depends, lordOf } from './trade.mjs';
import { coinsOf, crevicesOf, gets, moves, richer } from './chest.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const round = (number) => +number.toFixed(5);

// A good without a price is eaten where it grows, and nobody sells it.
const GOODS = firstDay('goods').filter((row) => +row.kg_for_a_person_in_a_year).map((row) => ({
  name: row.column_in_goods_of_places, usual: +row.cart_in_grams_of_astrel, carts: row.kg_for_a_person_in_a_year / 1000 / CART / 2,
  instead: row.instead_of, lasts: +row.lasts_as_long_as_it || 1, stops: +row.a_high_price_stops_buyers, tier: +row.tier,
}));
// The food that goes with bread. A place with its own makes enough for itself.
const SECOND_FOOD = 'dried_fish';
// The part of its need that a place with the best fields has from its day leaves. They wilt, so they are never the whole food.
const DAY_LEAVES = 1 / 3;
// A rich or large place also wants the second foods that it does not grow: of each one, this part of its need for a second food.
const VARIETY = 1 / 5;
// A place of this many people wants half of the most that its coins let it want of comfort goods (tier 2) and of luxury goods (tier 3).
const WANTS_AT = { 2: 3000, 3: 10000 };
// A soft metal does the work of the hard one, but not for so long. So a buyer compares them by the work of a cart.
const KINDS = Object.fromEntries(GOODS.filter(({ instead }) => !instead).map((good) => [good.name, [good, ...GOODS.filter(({ instead }) => instead === good.name)]]));
const KINDS_OF_GOODS = Object.values(KINDS), METALS = new Set(KINDS.metal.map(({ name }) => name));
export const WARES = GOODS.map(({ name }) => name);
// What a town pays for a cart of metal.
export const metalCart = (land) => land.asks?.metal ?? KINDS.metal[0].usual;
// Only rich people buy spices. Of all other goods, a town buys more when it has more coins.
const LUXURY = 'spices';
const SCORES = Object.fromEntries(firstDay('goods-of-places').map((row) => [row.place, row]));
// A cart of grain at the gate of a farm city with a full store, in grams of Astrel. It is the 1 of food/price.mjs.
export const FARM_CART = 25;
const KM_COSTS = WAY * FARM_CART / 1000;
// The crevices buy and sell where most of their roads meet.
const MARKET_OF_THE_CREVICES = 'Nocant';
const placeOf = (name) => (name === 'the crevices' ? MARKET_OF_THE_CREVICES : name);

// On the first day, the makers of a good can make so much more than all towns need.
const MORE_THAN_ENOUGH = 1.5;
// The work that goes on while a town is hungry, and while an army stands there.
const HUNGRY_WORK = 0.5, WAR_WORK = 0.6;
// The part of its smiths' work that a town loses without charcoal, and of its dried fish without salt.
const NO_CHARCOAL = 0.5, NO_SALT = 0.5;
// In half a year, a town feels this part of the way from what it was used to to what it misses now.
const FEELS = 1 / 8;
const GRAINS = ['orzina', 'debru', 'cacino'];
// A maker follows the buyers slowly with the price.
const FOLLOWS = 0.3;
// A town spends this part of its chest in half a year. What it earns in the same half year, it can spend too.
export const SPENDS = 0.8;
// Bandits rob this part of the price on each 1,000 km.
const ROBBED = 0.002;
// On the first day, each market city keeps this part of the price of all that passes. Each year, a ruler comes nearer to the own goal by this part.
const MARKET_KEEPS = 0.02, CHANGES = 0.3;
// Carters go around a market when it costs more than the longer way. One whole price of a mixed cart is worth so many km. The power says how sharply they choose.
const WORTH_KM = 2500, CHOOSE = 4;
// The parts that a ruler thinks about, and the power with which buyers leave a dear way. It is the same as for a dear seller.
const PARTS = Array.from({ length: 24 }, (_, i) => 0.005 * 1.2 ** i), LEAVE = 6;
// Cities count the coins that pass by how long the way around them is. Each step is twice as long as the one before.
const STEPS = 18;
// A ruler with this ambition wants the part that brings most. With twice as much ambition, a foolish ruler takes so many times more.
const SENSIBLE = 5, GREEDY = 3;
// Nobody draws fewer carts than this on a road, because nearly each town buys a handful from nearly each other one.
const LEAST = 0.01;
// Bandits spend this part of their coins in half a year.
const BANDITS_SPEND = 0.5;
// People bury coins and die, or lose them in a river: this part of all coins in half a year.
const LOST = 0.0025;
// A stone in the crevices, in grams of Astrel, and the part that the way to the buyer adds.
const STONE = 20, STONE_WAY = 0.25;

const NEW_METAL = firstDay('new-metal').map((row) => ({ grams: row.grams_of_astrel_in_a_year / 2, place: row.nearest_place, region: row.region, good: row.good_of_the_same_ground }));
const BANDS = firstDay('companies-clans-and-bandits').filter(({ name }) => /^(Bandits|Robbers)/.test(name));
const WHERE = { 'Robbers of Mespont': 'Varagne', 'Bandits of the badlands': 'Tranelle' };

// The distances between all lands, and the market cities between them with the way around each. They never change, so they are measured one time.
// "cities" and "around" hold the cities of all pairs in one row, and "first" says where the ones of a pair begin.
let map;
function mapOf(lands) {
  if (map && lands.every(({ name }) => map.at.has(name))) return map;
  const names = lands.map(({ name }) => name), many = names.length, at = new Map(names.map((name, i) => [name, i]));
  const km = new Float64Array(many * many), first = new Int32Array(many * many + 1), cities = [], around = [];
  const markets = new Map(lands.filter(({ city }) => city).map(({ name }) => [name, at.get(name)]));
  names.forEach((from, i) => {
    names.forEach((to, j) => { km[i * many + j] = i === j ? 0 : way(placeOf(from), placeOf(to)).km; });
    citiesOnTheWay(placeOf(from), names.map(placeOf), markets).forEach((list, j) => {
      for (const [city, longer] of list) { cities.push(city); around.push(longer); }
      first[i * many + j + 1] = cities.length;
    });
  });
  return (map = { at, many, km, first, cities: Int16Array.from(cities), around: Float64Array.from(around) });
}

// The part of the carts that go through a market, when it keeps this part and the way around is so many km longer.
const through = (keeps, longer) => 1 / (1 + (WORTH_KM * keeps / Math.max(1, longer)) ** CHOOSE);

// What all markets on the way from a place to another one add to the price. Who goes around pays for the longer way.
// Rule: trade 12.
function marketsAdd(map, lands) {
  const { at, many, first, cities, around } = map, keeps = new Float64Array(many), goes = new Float64Array(cities.length), adds = new Float64Array(many * many);
  for (const land of lands) keeps[at.get(land.name)] = land.keeps ?? MARKET_KEEPS;
  for (let pair = 0; pair < adds.length; pair++) {
    for (let k = first[pair]; k < first[pair + 1]; k++) {
      const part = keeps[cities[k]];
      goes[k] = through(part, around[k]);
      adds[pair] += goes[k] * part + (1 - goes[k]) * around[k] / WORTH_KM;
    }
  }
  return { keeps, goes, adds };
}

// Each ruler sets the part that the market keeps. A clever ruler finds the part that brings most: a low one where carts can go around, and a
// high one where all must pass. An ambitious ruler takes more than that and drives carts away, and a modest one takes less.
// Rule: trade 12.
export function setsMarket(land, passing) {
  let best = PARTS[0], most = -1;
  for (const part of PARTS) {
    const brings = part * sum([...passing.entries()], ([step, grams]) => grams * through(part, 2 ** step)) / (1 + part) ** LEAVE;
    if (brings > most) [best, most] = [part, brings];
  }
  if (!(most > 0)) return;
  const { ambition, cleverness } = land.ruler, now = land.keeps ?? MARKET_KEEPS;
  const goal = best * GREEDY ** ((ambition / SENSIBLE - 1) * (1 - cleverness / 10));
  land.keeps = round(now + CHANGES * (goal - now));
}

const scoreOf = (name, good) => SCORES[placeOf(name)][good] / 10;
// How much a person of a town wants of a good, where 1 is the usual need. The grain of the own home is the daily bread, which is not counted here.
const WANTS = new Map();
const wantOf = (name, good) => {
  const key = `${name} ${good}`;
  if (!WANTS.has(key)) { const wants = SCORES[placeOf(name)][`wants_${good}`]; WANTS.set(key, wants === undefined ? 1 : +wants === 10 ? 0 : wants / 10); }
  return WANTS.get(key);
};

// How many hands make a good. Everybody in a mining village digs, but only this part of the people of a town and its other villages.
const DIGS = 0.05;
const hands = (land, good) => (METALS.has(good) ? (DIGS * (land.atFirst - land.miners) + land.miners) * land.people / land.atFirst : land.people) * scoreOf(land.name, good);

const coinsOfOrders = ({ all }) => sum(Object.values(all), ({ coins }) => coins);

export function firstMarket(lands, orders) {
  const people = sum(lands, (land) => land.people), makes = {};
  for (const { name, usual, carts, instead } of GOODS) {
    makes[name] = (usual ? MORE_THAN_ENOUGH : DAY_LEAVES) * carts * (instead === SECOND_FOOD ? 1 : sum(lands, (land) => land.people * wantOf(land.name, name)) / sum(lands, (land) => hands(land, name)));
  }
  const robbers = {};
  for (const { name, coins_in_grams_of_astrel: coins } of BANDS) { const region = WHERE[name] ?? name.replace(/^Bandits of /, ''); robbers[region] = (robbers[region] ?? 0) + +coins; }
  return { makes, rich: sum(lands, coinsOf) / people, robbers, orders: coinsOfOrders(orders), toKings: 0, stone: STONE, comes: null, abroad: null, wares: 1, grain: [], found: 0, lost: 0, unpaid: 0 };
}

// The carts of one good, or of a good and the ones that people take instead of it: what each land makes for others, what it needs from others, and who buys from whom.
// "asks" is the price of a cart at the gate of each maker, and "adds" is what the markets on the way add. A buyer likes a near and cheap maker, as with grain.
// It gives a function that takes the part that each buyer pays, and counts what each land sells and buys.
// Rules: trade 10, trade 15.
function carts({ many, km, at }, lands, adds, kinds, { makes, rich }, { passes, closed, wars }, put) {
  const where = lands.map((land) => at.get(land.name)), sends = [], buys = [], [{ name: first, usual, carts: need, stops, tier }] = kinds;
  lands.forEach((land, i) => {
    const work = (land.hungry ? HUNGRY_WORK : 1) * (wars.has(land.name) ? WAR_WORK : 1);
    const wealth = coinsOf(land) / land.people / rich, base = land.people * need * wantOf(land.name, first), shut = closed && onWater(land.name);
    // Everybody wants the survival goods, and the rich more of them. Wealth and size decide how much a place wants of the others.
    // Rule: trade 33.
    let wish = base * (tier === 1 ? 1 + wealth / 4 : wealth * (first === LUXURY ? wealth : 1) * 2 * more(land.people, WANTS_AT[tier], 2));
    // A place misses only what it wants, and never more than a usual place.
    const wants = Math.min(wish, base);
    // What nobody sells is eaten first, so more of the rest can go to the market.
    for (const { name, usual, lasts } of [...kinds].sort((a, b) => !!a.usual - !!b.usual)) {
      const without = METALS.has(name) ? NO_CHARCOAL * (land.lack?.charcoal ?? 0) : name === 'dried_fish' ? NO_SALT * (land.lack?.salt ?? 0) : 0;
      const makesNow = hands(land, name) * makes[name] * work * (1 - without), own = Math.min(wish / lasts, makesNow);
      wish -= own * lasts;
      land.wares[name] = { makes: makesNow, needs: name === first ? wants : 0, ...(name === first && { base }), own, buys: 0, sells: 0 };
      if (makesNow > own && !shut && usual) sends.push({ land, i, at: where[i], name, lasts, usual, ask: land.asks?.[name] ?? usual, has: makesNow - own, asked: 0 });
    }
    if (wish > 1e-9 && !shut) buys.push({ land, i, at: where[i], wants: wish });
    // A varied diet is a luxury.
    // Rule: trade 34.
    const variety = VARIETY * base * wealth * 2 * more(land.people, WANTS_AT[3], 2);
    if (first === SECOND_FOOD && variety > 1e-9 && !shut) {
      for (const { name, usual } of kinds) if (usual && !hands(land, name)) buys.push({ land, i, at: where[i], wants: variety, only: name });
    }
  });
  // A held town sends metal to the towns of its holder first, and they pay nothing.
  // Rule: trade 23.
  const gifts = [];
  if (METALS.has(first)) for (const seller of sends) {
    const { holder } = seller.land;
    if (!holder) continue;
    lands.forEach((land, i) => {
      if (land.name !== holder && land.holder !== holder) return;
      // Also a town without coins gets what it needs.
      const got = gifts.reduce((all, [to, { lasts }, loads]) => (to === land ? all + loads * lasts : all), 0);
      const needs = land.wares[first].base - sum(kinds, ({ name, lasts = 1 }) => land.wares[name]?.own * lasts || 0) - got;
      const loads = Math.min(seller.has, Math.max(0, needs) / seller.lasts);
      if (!(loads > 0)) return;
      seller.has -= loads;
      const buyer = buys.find((one) => one.land === land);
      if (buyer) buyer.wants = Math.max(0, buyer.wants - loads * seller.lasts);
      put(seller.i, i, loads, 0, seller.name);
      gifts.push([land, seller, loads]);
    });
  }
  const likes = new Float64Array(sends.length), orders = [];
  for (const buyer of buys) {
    let all = 0, pays = 0;
    sends.forEach(({ land, name, at: from, ask, has, lasts }, j) => {
      likes[j] = 0;
      if (buyer.only && buyer.only !== name) return;
      const price = (ask + KM_COSTS * km[buyer.at * many + from]) * (1 + adds[from * many + buyer.at]) / lasts, times = price / usual, cube = times * times * times;
      const like = has * lasts / (cube * cube) * (land.region === buyer.land.region ? 1 : passes);
      likes[j] = like; all += like; pays += like * price;
    });
    if (!(all > 0)) continue;
    // Who finds the good dear buys less of it, but not much less of what every house needs.
    const wants = buyer.wants * (usual / (pays / all)) ** (buyer.only ? 1 : stops);
    const list = new Float64Array(sends.length);
    sends.forEach((seller, j) => { seller.asked += list[j] = wants * likes[j] / all / seller.lasts; });
    orders.push([buyer, list]);
  }
  for (const [{ i, at: to, only }, list] of orders) {
    sends.forEach((seller, j) => {
      const loads = list[j] *= Math.min(1, seller.has / seller.asked || 0);
      put(seller.i, i, loads, loads * (seller.ask + KM_COSTS * km[to * many + seller.at]) * (1 + adds[seller.at * many + to]), seller.name, !!only);
    });
  }
  // Many buyers make a good dearer, and a poor maker asks for less.
  for (const { land, name, usual, ask, has, asked } of sends) {
    if (!(has > 1e-9)) continue;
    const goal = usual * Math.sqrt(MORE_THAN_ENOUGH * asked / has) * Math.sqrt(Math.sqrt(Math.max(0.01, richer(land))));
    land.asks = { ...land.asks, [name]: round(ask + FOLLOWS * (goal - ask)) };
  }
  return (paid, paidLuxury) => {
    for (const [buyer, seller, loads] of gifts) { buyer.wares[seller.name].buys += loads; seller.land.wares[seller.name].sells += loads; }
    for (const [{ land, i, only }, list] of orders) sends.forEach((seller, j) => { const loads = list[j] * (only ? paidLuxury : paid)[i]; land.wares[seller.name].buys += loads; seller.land.wares[seller.name].sells += loads; });
  };
}

// What each order gives and takes since the last time. All towns whose carts go to another region pay the tolls, the towns of the order pay
// their part, and the rest are gifts from rich towns. The orders spend the coins in the crevices.
// Rule: trade 13.
function ordersPay(food, lands, abroad) {
  const { market, half } = food, orders = Object.values(food.orders.all), crevices = crevicesOf(food);
  const has = coinsOfOrders(food.orders);
  let paid = 0;
  const pay = (land, grams, why) => { const gives = Math.min(grams, coinsOf(land) * SPENDS); gets(land, -gives, why); paid += gives; };
  if (half === 1) {
    const dues = orders.flatMap(({ towns }) => towns), gifts = sum(orders, ({ gifts, knights, first }) => gifts * (0.5 + 0.5 * knights / first));
    for (const { town, name = town, dues: grams } of dues) { const land = landIn(lands, name); if (land) pay(land, grams, 'the order'); }
    const tolls = Math.max(0, sum(orders, ({ income }) => income) - gifts - sum(dues, (one) => one.dues)), all = sum(abroad, (grams) => grams), coins = sum(lands, coinsOf);
    const chests = lands.map(coinsOf);
    lands.forEach((land, i) => {
      if (land === crevices) return;
      if (all && abroad[i]) pay(land, tolls * abroad[i] / all, 'tolls');
      pay(land, gifts * chests[i] / coins, 'gifts to the orders');
    });
  }
  gets(crevices, market.orders + paid - market.toKings - has, 'the orders');
  Object.assign(market, { orders: has, toKings: 0 });
}

// What a town needs and does not have, from 0 to 1, for each good. A soft metal counts for the part of the time that it lasts. "feast" are the
// grains of the other homes. It is small at first, and grows while the good stays away.
// Rule: trade 16.
function misses(land) {
  const missing = ([{ name }, ...others]) => {
    const { needs, base } = land.wares[name];
    return base > 0 ? Math.max(0, needs - sum([{ name, lasts: 1 }, ...others], (kind) => (land.wares[kind.name].own + land.wares[kind.name].buys) * kind.lasts)) / base : 0;
  };
  const now = Object.fromEntries(KINDS_OF_GOODS.map((kinds) => [kinds[0].name, missing(kinds)]));
  const other = GRAINS.filter((grain) => land.wares[grain].needs > 0);
  now.feast = other.length ? sum(other, (grain) => now[grain]) / other.length : 0;
  for (const grain of GRAINS) delete now[grain];
  land.lack = Object.fromEntries(Object.entries(now).map(([good, part]) => [good, round((land.lack?.[good] ?? 0) + FEELS * (part - (land.lack?.[good] ?? 0)))]));
}

// Each town has hired hands who guard its caravans, more in a larger town. So bandits get less.
const HANDS = 0.3, LARGE_TOWN = 5000;
export const hiredHands = ({ people }) => HANDS * more(people, LARGE_TOWN, 2);

// Half a year of trade. "grain" are the carts that food/price.mjs sent: who sells, who buys, the tons that arrive, and the price of a cart at the two gates and on the way.
// "stones" are the stones that the fields of each land got, and "wars" the lands where an army stands. "wares" of a land says in carts what it makes and needs, what it has
// of its own, and what it buys and sells. What it needs and does not have, it lacks.
export function marketYear(food, lands, { grain, stones, wars = [], passes = 1, closed = false }) {
  const { half } = food, map = mapOf(lands), many = lands.length, index = new Map(lands.map((land, i) => [land, i]));
  const market = food.market = { ...food.market, robbers: { ...food.market.robbers }, grain: grain.map(({ from, to, tons }) => [from.name, to.name, round(tons / CART)]) };
  for (const land of lands) { land.wares = {}; if (half === 1) land.books = {}; }
  const crevices = crevicesOf(food), markets = marketsAdd(map, lands);

  // What each buyer (row) owes each seller (column).
  const bread = new Float64Array(many * many), basic = new Float64Array(many * many), other = new Float64Array(many * many);
  // The buyer and the seller share what the cart is worth to the buyer on top of its cost.
  // Rule: trade 10.
  for (const { from, to, tons, cost, worth } of grain) bread[index.get(to) * many + index.get(from)] += tons / CART * FARM_CART * Math.sqrt(Math.min(cost, worth) * worth);
  const listOf = ([{ tier }]) => (tier === 1 ? 1 : 2);
  const sales = KINDS_OF_GOODS.map((kinds) => {
    const list = listOf(kinds) === 1 ? basic : other;
    return [carts(map, lands, markets.adds, kinds, market, { passes, closed, wars: new Set(wars) }, (from, to, loads, grams, luxury) => { (luxury ? other : list)[to * many + from] += grams; }), listOf(kinds)];
  });
  const chests = lands.map(coinsOf), all = sum(chests, (coins) => coins) - coinsOf(crevices), others = OTHER_STONES / 2;
  const column = index.get(crevices);
  lands.forEach((land, i) => {
    if (land === crevices) return;
    const buys = (stones.get(land) ?? 0) + others * chests[i] / all;
    other[i * many + column] += buys * market.stone * (1 + STONE_WAY);
  });

  // A town pays for its bread first, then for its survival goods. With too few coins, it gets fewer other goods. No cart of grain comes without coins (food/price.mjs), so
  // only a small rest is not paid, when the price at the gate is higher than the town thought.
  const lists = [bread, basic, other];
  const owes = lists.map((list) => lands.map((_, i) => { let sum = 0; for (let j = 0; j < many; j++) sum += list[i * many + j]; return sum; }));
  let paid = owes.map((list) => list.map(() => 1));
  const earned = () => { const got = new Float64Array(many); lists.forEach((list, k) => { for (let i = 0; i < many; i++) { const part = paid[k][i]; if (part) for (let j = 0; j < many; j++) got[j] += part * list[i * many + j]; } }); return got; };
  for (let again = 0; again < 6; again++) {
    const got = earned();
    paid = [0, 1, 2].map((k) => lands.map((_, i) => {
      // A coin that the ruler used this year cannot pay a second thing.
      let can = SPENDS * (chests[i] - (lands[i].used ?? 0) + got[i]);
      for (let before = 0; before < k; before++) can -= owes[before][i];
      return owes[k][i] ? Math.min(1, Math.max(0, can) / owes[k][i]) : 1;
    }));
  }
  for (const [count, list] of sales) count(paid[list], paid[2]);
  for (const land of lands) if (land !== crevices) misses(land);
  lands.forEach((land, i) => { land.owed = Math.round(owes[0][i] * (1 - paid[0][i])); });
  market.unpaid = sum(lands, ({ owed }) => owed);
  const abroad = new Float64Array(many), keepers = new Float64Array(map.many), passing = new Float64Array(map.many * STEPS), maker = lordOf(food, food.trade.price.town);
  const where = lands.map(({ name }) => map.at.get(name)), pays = [0, 1, 2].map(() => new Float64Array(many));
  let wares = 0;
  lands.forEach((seller, j) => {
    const from = where[j] * map.many;
    let income = 0, robbed = 0, sells = 0, kept = 0;
    for (let i = 0; i < many; i++) {
      const food = bread[i * many + j] * paid[0][i], rest = basic[i * many + j] * paid[1][i] + other[i * many + j] * paid[2][i], price = food + rest;
      if (!price) continue;
      pays[0][i] += food;
      pays[seller === crevices ? 2 : 1][i] += rest;
      const to = where[i];
      sells += food;
      income += price;
      robbed += price * map.km[from + to] / 1000 * ROBBED;
      // Rule: trade 12.
      for (let k = map.first[from + to]; k < map.first[from + to + 1]; k++) {
        const city = map.cities[k], keeps = price * markets.goes[k] * markets.keeps[city] / (1 + markets.adds[from + to]);
        keepers[city] += keeps;
        kept += keeps;
        passing[city * STEPS + Math.min(STEPS - 1, Math.max(0, Math.round(Math.log2(Math.max(1, map.around[k])))))] += price;
      }
      if (lands[i].region !== seller.region) { abroad[j] += price; if (seller !== crevices) wares += rest; }
    }
    seller.earned = round(income);
    if (!income) return;
    if (sells) gets(seller, sells, 'bread');
    gets(seller, income - sells, seller === crevices ? 'stones' : 'goods');
    if (kept) gets(seller, -kept, 'market cities');
    // Rule: trade 13.
    robbed *= food.bandits[seller.region] / food.firstBandits[seller.region];
    // Rule: trade 27.
    if (seller !== crevices) robbed *= 1 - hiredHands(seller);
    gets(seller, -robbed, 'bandits');
    market.robbers[seller.region] = (market.robbers[seller.region] ?? 0) + robbed;
    // The city that makes the price of the grain keeps its part.
    if (seller.region === 'Varagne' && sells && maker !== seller) moves(seller, maker, sells * food.trade.price.keeps * depends(seller.name, food.trade.price.town), 'the price of the grain');
  });
  lands.forEach((land, i) => {
    ['bread', 'goods', 'stones'].forEach((why, k) => { if (pays[k][i]) gets(land, -pays[k][i], why); });
    if (keepers[where[i]]) gets(land, keepers[where[i]], 'market cities');
    if (half === 1 && land.city && land.ruler) setsMarket(land, passing.subarray(where[i] * STEPS, (where[i] + 1) * STEPS));
  });
  market.abroad ??= wares;
  // Compared with the first half year, so much goes over the borders. The orders count their caravans with it.
  market.wares = round(wares / market.abroad);

  ordersPay(food, lands, abroad.map((grams, j) => (j === column ? 0 : grams)));

  // Rule: trade 13.
  for (const [region, coins] of Object.entries(market.robbers)) {
    const near = lands.filter((land) => land.region === region), open = sum(near, (land) => land.people * letsIn(land));
    for (const land of near) gets(land, BANDITS_SPEND * coins * land.people * letsIn(land) / open, 'bandits');
    if (near.length) market.robbers[region] = coins * (1 - BANDITS_SPEND);
  }
  // Rule: trade 14.
  for (const { grams, place, region, good } of NEW_METAL) {
    const near = place ? [landIn(lands, place)].filter(Boolean) : lands.filter((land) => land.region === region);
    const weight = (land) => (place ? 1 : hands(land, good)), all = sum(near, weight);
    for (const land of near) if (weight(land)) { gets(land, grams * weight(land) / all, 'new metal'); market.found += grams * weight(land) / all; }
  }
  for (const land of lands) { const lost = LOST * coinsOf(land); gets(land, -lost, 'lost'); market.lost += lost; land.coins = +land.coins.toFixed(3); }
  // Few stones are dear. Nobody else has them, so the miners also ask for more when they cannot pay their bread.
  const comes = sum([...stones.values()], (n) => n) + others;
  market.comes ??= comes;
  market.stone = round(market.stone + FOLLOWS * (STONE * market.comes / comes / Math.sqrt(Math.sqrt(Math.max(0.01, richer(crevices)))) - market.stone));
}

// The carts of each good on each stretch of road between two places in half a year, both ways together, with the prices of today. A page or a map asks for it.
// Rule: trade 15.
export function onTheRoads(food) {
  const roads = new Map(), lands = food.lands.map((land) => ({ ...land, wares: {} })), map = mapOf(lands);
  const add = (good, from, to, loads) => {
    if (loads < LEAST || from === to) return;
    const stops = [placeOf(from), ...way(placeOf(from), placeOf(to)).through, placeOf(to)];
    stops.slice(1).forEach((stop, i) => {
      const name = [stops[i], stop].sort().join(' - ');
      if (!roads.has(name)) roads.set(name, {});
      const here = roads.get(name);
      here[good] = (here[good] ?? 0) + loads;
    });
  };
  for (const [from, to, loads] of food.market.grain) add('grain', from, to, loads);
  const { adds } = marketsAdd(map, lands);
  for (const kinds of KINDS_OF_GOODS) carts(map, lands, adds, kinds, food.market, { passes: food.passes, closed: Boolean(food.closed), wars: new Set(food.wars) }, (from, to, loads, _, good) => add(good, lands[from].name, lands[to].name, loads));
  return roads;
}

// All coins that somebody has: the towns, the orders and the bandits.
export const allCoins = ({ lands, orders, market, companies = [] }) => sum(companies, ({ coins }) => coins) + sum(lands, (land) => (land.hadCoins ?? 0) + (land.coins ?? 0)) + coinsOfOrders(orders) + sum(Object.values(market.robbers), (coins) => coins);
