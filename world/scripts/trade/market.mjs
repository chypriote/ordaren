// Moves all goods between the towns by cart, and the coins that pay for them. Each coin comes from a chest and goes to a chest.
// The grain that people eat comes from food/price.mjs. Here are its coins, and all other goods.
import { onWater } from '../food/mere.mjs';
import { CART, WAY } from '../food/price.mjs';
import { firstDay, landIn } from '../shared/lists.mjs';
import { citiesOnTheWay, PLACE, way } from '../shared/roads.mjs';
import { FOR_OTHER_USES as OTHER_STONES } from '../food/mines.mjs';
import { letsIn } from '../towns/state.mjs';
import { depends, lordOf } from './trade.mjs';
import { coinsOf, crevicesOf, gets, moves, richer } from './chest.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const round = (number) => +number.toFixed(5);

const GOODS = firstDay('goods').filter((row) => +row.cart_in_grams_of_astrel).map((row) => ({
  name: row.column_in_goods_of_places, usual: +row.cart_in_grams_of_astrel, carts: row.kg_for_a_person_in_a_year / 1000 / CART / 2,
}));
export const WARES = GOODS.map(({ name }) => name);
// Only rich people buy spices. Of all other goods, a town buys more when it has more coins.
const LUXURY = 'spices';
const SCORES = Object.fromEntries(firstDay('goods-of-places').map((row) => [row.place, row]));
// A cart of grain at the gate of a farm city with a full store, in grams of Astrel. It is the 1 of food/price.mjs.
const FARM_CART = 25;
const KM_COSTS = WAY * FARM_CART / 1000;
// The crevices buy and sell where most of their roads meet.
const MARKET_OF_THE_CREVICES = 'Nocant';
const placeOf = (name) => (name === 'the crevices' ? MARKET_OF_THE_CREVICES : name);

// On the first day, the makers of a good can make so much more than all towns need.
const MORE_THAN_ENOUGH = 1.5;
// The work that goes on while a town is hungry, and while an army stands there.
const HUNGRY_WORK = 0.5, WAR_WORK = 0.6;
// A maker follows the buyers slowly with the price.
const FOLLOWS = 0.3;
// A town spends this part of its chest in half a year. What it earns in the same half year, it can spend too.
const SPENDS = 0.8;
// Each market city on the way keeps this part of the price, and bandits rob this part on each 1,000 km.
const MARKET_KEEPS = 0.02, ROBBED = 0.002;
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

// The distances between all lands, and the last market city before each one. They never change, so they are measured one time.
let map;
function mapOf(lands) {
  if (map && lands.every(({ name }) => map.at.has(name))) return map;
  const names = lands.map(({ name }) => name), many = names.length, at = new Map(names.map((name, i) => [name, i]));
  const km = new Float64Array(many * many), last = new Int16Array(many * many), far = [];
  const cities = new Map(lands.filter(({ city }) => city).map(({ name }) => [name, at.get(name)]));
  names.forEach((from, i) => {
    names.forEach((to, j) => { km[i * many + j] = i === j ? 0 : way(placeOf(from), placeOf(to)).km; });
    last.set(citiesOnTheWay(placeOf(from), names.map(placeOf), cities), i * many);
    far.push(names.map((_, j) => j).sort((one, two) => km[i * many + two] - km[i * many + one] || one - two));
  });
  return (map = { at, many, km, last, far });
}

const scoreOf = (name, good) => SCORES[placeOf(name)][good] / 10;
// How much a person of a town wants of a good, where 1 is the usual need. The grain of the own home is the daily bread, which is not counted here.
const WANTS = new Map();
const wantOf = (name, good) => {
  const key = `${name} ${good}`;
  if (!WANTS.has(key)) { const wants = SCORES[placeOf(name)][`wants_${good}`]; WANTS.set(key, wants === undefined ? 1 : +wants === 10 ? 0 : wants / 10); }
  return WANTS.get(key);
};

const coinsOfOrders = ({ all }) => sum(Object.values(all), ({ coins }) => coins);

export function firstMarket(lands, orders) {
  const people = sum(lands, (land) => land.people), makes = {};
  for (const { name, carts } of GOODS) makes[name] = MORE_THAN_ENOUGH * carts * sum(lands, (land) => land.people * wantOf(land.name, name)) / sum(lands, (land) => land.people * scoreOf(land.name, name));
  const robbers = {};
  for (const { name, coins_in_grams_of_astrel: coins } of BANDS) { const region = WHERE[name] ?? name.replace(/^Bandits of /, ''); robbers[region] = (robbers[region] ?? 0) + +coins; }
  return { makes, rich: sum(lands, coinsOf) / people, robbers, orders: coinsOfOrders(orders), toKings: 0, stone: STONE, comes: null, abroad: null, wares: 1, grain: [], found: 0, lost: 0, unpaid: 0 };
}

// The carts of one good: what each land makes for others, what it needs from others, and who buys from whom.
// "asks" is the price of a cart at the gate of each maker. A buyer likes a near and cheap maker, as with grain.
// It gives a function that takes the part that each buyer pays, and counts what each land sells and buys.
// Rules: trade 10, trade 15.
function carts({ many, km, at }, lands, { name, usual, carts: need }, { makes, rich }, { passes, closed, wars }, put) {
  const where = lands.map((land) => at.get(land.name)), sends = [], buys = [];
  lands.forEach((land, i) => {
    const work = (land.hungry ? HUNGRY_WORK : 1) * (wars.has(land.name) ? WAR_WORK : 1), makesNow = land.people * scoreOf(land.name, name) * makes[name] * work;
    const wealth = coinsOf(land) / land.people / rich, wants = land.people * need * wantOf(land.name, name);
    const wish = wants * (name === LUXURY ? wealth * wealth : wealth), own = Math.min(wish, makesNow), shut = closed && onWater(land.name);
    land.wares[name] = { makes: makesNow, needs: wants, own, buys: 0, sells: 0 };
    if (makesNow > own && !shut) sends.push({ land, i, at: where[i], ask: land.asks?.[name] ?? usual, has: makesNow - own, asked: 0 });
    if (wish > own && !shut) buys.push({ land, i, at: where[i], wants: wish - own });
  });
  const likes = new Float64Array(sends.length), orders = [];
  for (const buyer of buys) {
    let all = 0, pays = 0;
    sends.forEach(({ land, at: from, ask, has }, j) => {
      const price = ask + KM_COSTS * km[buyer.at * many + from], times = price / usual, cube = times * times * times;
      const like = has / (cube * cube) * (land.region === buyer.land.region ? 1 : passes);
      likes[j] = like; all += like; pays += like * price;
    });
    if (!(all > 0)) continue;
    // Who finds the good dear buys less of it.
    const wants = buyer.wants * usual / (pays / all);
    const list = new Float64Array(sends.length);
    sends.forEach((seller, j) => { seller.asked += list[j] = wants * likes[j] / all; });
    orders.push([buyer, list]);
  }
  for (const [{ i, at: to }, list] of orders) {
    sends.forEach((seller, j) => {
      const loads = list[j] *= Math.min(1, seller.has / seller.asked);
      put(seller.i, i, loads, loads * (seller.ask + KM_COSTS * km[to * many + seller.at]));
    });
  }
  // Many buyers make a good dearer, and a poor maker asks for less.
  for (const { land, ask, has, asked } of sends) {
    const goal = usual * Math.sqrt(MORE_THAN_ENOUGH * asked / has) * Math.sqrt(Math.sqrt(Math.max(0.01, richer(land))));
    land.asks = { ...land.asks, [name]: round(ask + FOLLOWS * (goal - ask)) };
  }
  return (paid) => {
    for (const [{ land, i }, list] of orders) sends.forEach((seller, j) => { const loads = list[j] * paid[i]; land.wares[name].buys += loads; seller.land.wares[name].sells += loads; });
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

// Half a year of trade. "grain" are the carts that food/price.mjs sent: who sells, who buys, the tons that arrive, and the price of a cart at the two gates and on the way.
// "stones" are the stones that the fields of each land got, and "wars" the lands where an army stands. "wares" of a land says in carts what it makes and needs, what it has
// of its own, and what it buys and sells. What it needs and does not have, it lacks.
export function marketYear(food, lands, { grain, stones, wars = [], passes = 1, closed = false }) {
  const { half } = food, map = mapOf(lands), many = lands.length, index = new Map(lands.map((land, i) => [land, i]));
  const market = food.market = { ...food.market, robbers: { ...food.market.robbers }, grain: grain.map(({ from, to, tons }) => [from.name, to.name, round(tons / CART)]) };
  for (const land of lands) { land.wares = {}; if (half === 1) land.books = {}; }
  const crevices = crevicesOf(food);

  // What each buyer (row) owes each seller (column).
  const bread = new Float64Array(many * many), other = new Float64Array(many * many);
  // The buyer and the seller share what the cart is worth to the buyer on top of its cost.
  // Rule: trade 10.
  for (const { from, to, tons, cost, worth } of grain) bread[index.get(to) * many + index.get(from)] += tons / CART * FARM_CART * Math.sqrt(Math.min(cost, worth) * worth);
  const sales = GOODS.map((good) => carts(map, lands, good, market, { passes, closed, wars: new Set(wars) }, (from, to, loads, grams) => { other[to * many + from] += grams; }));
  const chests = lands.map(coinsOf), all = sum(chests, (coins) => coins) - coinsOf(crevices), others = OTHER_STONES / 2;
  const column = index.get(crevices);
  lands.forEach((land, i) => {
    if (land === crevices) return;
    const buys = (stones.get(land) ?? 0) + others * chests[i] / all;
    other[i * many + column] += buys * market.stone * (1 + STONE_WAY);
  });

  // A town pays for its bread first. With too few coins, it gets fewer other goods, but the carts of grain come anyway, and nobody pays for the rest.
  const owes = [bread, other].map((list) => lands.map((_, i) => { let sum = 0; for (let j = 0; j < many; j++) sum += list[i * many + j]; return sum; }));
  let paid = [owes[0].map(() => 1), owes[1].map(() => 1)];
  const earned = () => { const got = new Float64Array(many); [bread, other].forEach((list, k) => { for (let i = 0; i < many; i++) { const part = paid[k][i]; if (part) for (let j = 0; j < many; j++) got[j] += part * list[i * many + j]; } }); return got; };
  for (let again = 0; again < 6; again++) {
    const got = earned();
    paid = [0, 1].map((k) => lands.map((_, i) => {
      const can = SPENDS * (chests[i] + got[i]) - (k ? owes[0][i] : 0);
      return owes[k][i] ? Math.min(1, Math.max(0, can) / owes[k][i]) : 1;
    }));
  }
  for (const count of sales) count(paid[1]);
  lands.forEach((land, i) => { land.owed = Math.round(owes[0][i] * (1 - paid[0][i])); });
  market.unpaid = sum(lands, ({ owed }) => owed);
  const abroad = new Float64Array(many), keepers = new Float64Array(many), maker = lordOf(food, food.trade.price.town);
  const where = lands.map(({ name }) => map.at.get(name)), pays = [0, 1, 2].map(() => new Float64Array(many));
  let wares = 0;
  lands.forEach((seller, j) => {
    const through = new Float64Array(map.many), from = where[j] * map.many;
    let income = 0, robbed = 0, sells = 0, kept = 0;
    for (let i = 0; i < many; i++) {
      const food = bread[i * many + j] * paid[0][i], rest = other[i * many + j] * paid[1][i], price = food + rest;
      if (!price) continue;
      pays[0][i] += food;
      pays[seller === crevices ? 2 : 1][i] += rest;
      const to = where[i];
      sells += food;
      income += price;
      through[to] += price;
      robbed += price * map.km[from + to] / 1000 * ROBBED;
      if (lands[i].region !== seller.region) { abroad[j] += price; if (seller !== crevices) wares += rest; }
    }
    if (!income) return;
    if (sells) gets(seller, sells, 'bread');
    gets(seller, income - sells, seller === crevices ? 'stones' : 'goods');
    // The far towns first, so each city knows all that goes through it.
    // Rule: trade 12.
    for (const to of map.far[where[j]]) {
      const city = map.last[from + to], keeps = MARKET_KEEPS * through[to];
      if (city < 0 || !keeps) continue;
      through[city] += through[to];
      keepers[city] += keeps;
      kept += keeps;
    }
    if (kept) gets(seller, -kept, 'market cities');
    // Rule: trade 13.
    robbed *= food.bandits[seller.region] / food.firstBandits[seller.region];
    gets(seller, -robbed, 'bandits');
    market.robbers[seller.region] = (market.robbers[seller.region] ?? 0) + robbed;
    // The city that makes the price of the grain keeps its part.
    if (seller.region === 'Varagne' && sells && maker !== seller) moves(seller, maker, sells * food.trade.price.keeps * depends(seller.name, food.trade.price.town), 'the price of the grain');
  });
  lands.forEach((land, i) => {
    ['bread', 'goods', 'stones'].forEach((why, k) => { if (pays[k][i]) gets(land, -pays[k][i], why); });
    if (keepers[where[i]]) gets(land, keepers[where[i]], 'market cities');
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
    const weight = (land) => (place ? 1 : land.people * scoreOf(land.name, good)), all = sum(near, weight);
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
  for (const good of GOODS) carts(map, lands, good, food.market, { passes: food.passes, closed: Boolean(food.closed), wars: new Set(food.wars) }, (from, to, loads) => add(good.name, lands[from].name, lands[to].name, loads));
  return roads;
}

// All coins that somebody has: the towns, the orders and the bandits.
export const allCoins = ({ lands, orders, market }) => sum(lands, (land) => (land.hadCoins ?? 0) + (land.coins ?? 0)) + coinsOfOrders(orders) + sum(Object.values(market.robbers), (coins) => coins);
