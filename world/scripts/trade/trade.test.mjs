// node --test world/scripts/trade/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quarrel } from '../food/hunger.mjs';
import { chance } from '../shared/chance.mjs';
import { centuries, day as first, many, once } from '../shared/runs.mjs';
import { pactsYear, plan } from '../war/pacts.mjs';
import { depends, earns, paid, tradeYear } from './trade.mjs';

const landIn = (food, town) => food.lands.find(({ name }) => name === town);
// The first day in the year 20, with other rulers in some towns. "low" says since when the price is low.
const day = (rulers = {}, change = () => {}) => {
  const food = structuredClone(first);
  food.year = 20;
  for (const [town, stats] of Object.entries(rulers)) Object.assign(landIn(food, town).ruler, stats);
  change(food);
  return food;
};
const isLow = (food) => { food.trade.price = { ...food.trade.price, keeps: 0.5, low: { since: 10, who: landIn(food, 'Solvano').ruler.id, lord: 'Solvano' } }; };
const angry = (food) => { isLow(food); for (const town of ['Durrive', 'Labrig']) food.feelings[[town, 'Solvano'].sort().join(' and ')] = 6; };
// The rulers of the first day stand in the lists of the land only after a harvest.
const rule = (food) => { for (const land of food.lands) if (land.ruler) { const seat = food.folk.seats.find(({ land: town, rules, title }) => town === land.name && (rules || title.startsWith('Keeps the grain'))); if (seat) land.ruler = { ...food.folk.all[seat.holder] }; } };
rule(first);
const goes = (food, years = 1, seed = 1) => {
  const own = structuredClone(food), events = [];
  for (let i = 0; i < years; i++) { tradeYear(own, chance(seed).at(i), (event) => events.push({ year: own.year, ...event })); own.year = own.folk.year = own.year + 1; }
  return { food: own, events };
};
const worlds = (food, count = 200, years = 1) => many.slice(0, count).map((seed) => goes(food, years, seed));
const count = (runs, what, fits = () => true) => runs.flatMap(({ events }) => events).filter((event) => event.what === what && fits(event)).length;

test('trade 1: who has a short way to the city and a long way to the Mere depends on it the most', () => {
  const [labrig, durrive, vauquet, benarve] = ['Labrig', 'Durrive', 'Vauquet', 'Benarve'].map((town) => depends(town, 'Solvano'));
  assert.ok(labrig > durrive && durrive > vauquet && vauquet > benarve && benarve > 0, `${[labrig, durrive, vauquet, benarve]}`);
  assert.ok(depends('Labrig', 'Durrive') > depends('Labrig', 'Benarve'));
});

test('trade 2: an ambitious ruler lowers the price, sooner when bread is dear for the buyers of the city, and the sellers get less and hate the city', () => {
  const lows = once((ambition, dear = 1) => count(worlds(day({ Solvano: { ambition } }, (food) => { landIn(food, 'Solvano').dear = dear; })), 'a low price'));
  assert.ok(lows(9) > 2 * lows(6) && lows(9) > 10, `${lows(9)} and ${lows(6)}`);
  assert.ok(lows(6, 3) > lows(6));
  const before = day(), low = day({ Solvano: { ambition: 10 } }, isLow), gets = (food, town) => earns(food, landIn(food, town));
  for (const town of ['Labrig', 'Durrive']) assert.ok(gets(before, town) === 1 && gets(low, town) < 0.9, town);
  assert.ok(gets(low, 'Solvano') > 1 && gets(low, 'Labrig') < gets(low, 'Benarve') && gets(low, 'Bandur') === 1);
  assert.ok(paid(low, landIn(low, 'Labrig')) < 0.9 && paid(low, landIn(low, 'Solvano')) === 1);
  const { food } = goes(low, 5);
  assert.ok(quarrel(food, 'Labrig', 'Solvano') > quarrel(low, 'Labrig', 'Solvano') + 1);
  // A different ruler who wants less ends it.
  const next = day({ Solvano: { ambition: 3 } }, (food) => { isLow(food); food.trade.price.low.who = '105'; });
  assert.equal(count(worlds(next, 5), 'the low price ends', ({ how }) => how === 'a new ruler'), 5);
});

test('trade 3: two towns that lose by a low price swear to fight together, and then they attack the city', () => {
  const pacts = (food) => many.slice(0, 400).flatMap((seed) => { const events = [], own = structuredClone(food); pactsYear(own, chance(seed), (event) => events.push(event)); return events; }).filter(({ why }) => why === 'a price');
  const found = pacts(day({}, angry));
  assert.ok(found.length > 5 && found.every(({ against, land, other }) => against === 'Solvano' && ![land, other].includes('Solvano')), `${found.length}`);
  assert.ok(found.some(({ kind }) => kind === 'alliance'));
  assert.equal(pacts(day()).length, 0);
  const wars = (change) => { const food = day({}, change); food.pacts = [{ towns: ['Durrive', 'Labrig'], kind: 'alliance', against: 'Solvano', why: 'a price', since: 15, rulers: ['Durrive', 'Labrig'].map((town) => landIn(food, town).ruler.id) }]; return many.slice(0, 200).map((seed) => plan(food, food.lands, chance(seed))).filter(Boolean); };
  const goesTo = wars(angry);
  assert.ok(goesTo.length > 10 && goesTo.every(({ price, land }) => price && land.name === 'Solvano'));
  // They have no reason when the price is fair again.
  assert.equal(wars(() => {}).length, 0);
});

test('trade 4: after a lost war, the price is fair, and nobody dares to lower it for a long time', () => {
  const lost = (won) => goes(day({ Solvano: { ambition: 9 } }, (food) => { isLow(food); food.news = [{ what: 'attack', land: 'Solvano', who: 'Labrig', won, town: false }]; }));
  assert.equal(count([lost(true)], 'the low price ends', ({ how }) => how === 'a war'), 1);
  assert.ok(lost(true).food.trade.price.keeps < 0.2 && lost(false).food.trade.price.keeps > 0.3);
  const again = (years) => count(worlds(day({ Solvano: { ambition: 10 } }, (food) => { Object.assign(food.trade.price, { keeps: 0.05, fair: 20 - years }); })), 'a low price');
  assert.ok(again(5) < again(25) / 3 && again(25) < again(60), `${[5, 25, 60].map(again)}`);
});

test('trade 5: a clever ruler opens a market, and it lives when enough others come', () => {
  const markets = (cleverness) => worlds(day({ Durrive: { cleverness }, Labrig: { cleverness: 1 } }, angry), 400);
  const [clever, slow] = [markets(9), markets(3)].map((runs) => count(runs, 'a new market', ({ land }) => land === 'Durrive'));
  assert.ok(clever > 2 * slow && clever > 5, `${clever} and ${slow}`);
  for (const { food, events } of markets(9)) {
    const open = events.find(({ what }) => what === 'a new market');
    if (open) assert.equal(food.trade.price.town, open.fails ? 'Solvano' : open.land);
  }
});

const thin = (how, doubt = 0) => (food) => Object.assign(food.trade.coin, { thin: how, doubt, since: doubt ? 15 : null });
test('trade 6: the thinner the coins are, the sooner it comes out, and then the fields of Varagne get fewer stones', () => {
  const found = (how) => worlds(day({}, thin(how))).filter(({ events }) => events.some(({ what }) => what === 'the thin coins'));
  const thinnest = found(0.3), few = found(0.08).length;
  assert.ok(thinnest.length > 3 * few, `${thinnest.length} and ${few}`);
  for (const { food, events } of thinnest) {
    const { pays, who } = events.find(({ what }) => what === 'the thin coins');
    assert.ok(food.trade.coin.doubt > 0.5 && earns(food, landIn(food, 'Benarve')) < 0.95);
    assert.ok(pays ? !food.trade.coin.cheats : food.folk.all[who].fled);
  }
  // With good coins, people trust them again.
  const good = goes(day({}, (food) => { thin(0.2, 0.7)(food); food.trade.coin.cheats = false; for (const land of food.lands) if (land.ruler) land.ruler.ambition = 1; }), 30);
  assert.equal(count([good], 'the coin is good again'), 1);
  assert.ok(good.food.trade.coin.thin < 0.1);
});

test('trade 7: a city takes the mine only while nobody trusts the coin, and it does not keep it for ever', () => {
  const takes = once((doubt, ambition) => count(worlds(day({ Solvano: { ambition }, Vauquet: { ambition } }, thin(0.05, doubt)), 300), 'a town takes the mine'));
  assert.ok(takes(0.8, 9) > 2 * takes(0.8, 5) && takes(0.8, 9) > 5, `${takes(0.8, 9)} and ${takes(0.8, 5)}`);
  assert.equal(takes(0, 9), 0);
  const held = day({}, (food) => { food.trade.coin.taken = { by: 'Solvano', since: 10, until: 22 }; });
  assert.equal(count([goes(held, 5)], 'the mine is free'), 1);
});

test('trade 8: two houses begin to fight sooner when few carts come', () => {
  const fights = (arrives) => worlds(day({}, (food) => { food.arrives = arrives; }), 1000, 8).flatMap(({ events }) => events).filter(({ what }) => what === 'two houses fight');
  const [few, usual] = [fights(0.3), fights(1)];
  assert.ok(few.length > 1.5 * usual.length && usual.length > 0, `${few.length} and ${usual.length}`);
  for (const { land, other, who, with: second } of few) assert.ok(land !== other && who !== second);
});

test('trade 9: the fight of two houses ends with a marriage or empty store houses, and clever traders are faster', () => {
  const fight = (cleverness) => {
    const food = day(), heads = ['901', '902'];
    heads.forEach((id, i) => { food.folk.all[id] = { ...food.folk.all['153'], id, name: ['Oddavia', 'Zabadin'][i], family: '', spouse: null, children: [], parents: [], life: [], is: 'trader', born: food.folk.year - 30, cleverness }; });
    food.trade.houses = [{ cities: ['Bandur', 'Galzot'], heads, goods: 'oil', since: 19, has: [1, 1] }];
    return worlds(food, 60, 40).map(({ events }) => events.find(({ what, land, other }) => /two houses (marry|are ruined)|a house is ruined/.test(what) && [land, other].includes('Bandur') && [land, other].includes('Galzot')));
  };
  const [clever, slow] = [fight(9), fight(3)];
  assert.ok(clever.every(Boolean) && slow.every(Boolean));
  assert.deepEqual([...new Set([...clever, ...slow].map(({ what }) => what))].sort(), ['a house is ruined', 'two houses are ruined', 'two houses marry']);
  const middle = (list) => list.reduce((all, { years }) => all + years, 0) / list.length;
  assert.ok(middle(clever) < middle(slow), `${middle(clever)} and ${middle(slow)}`);
});

test('trade 2, trade 6: in whole centuries, the price stays between nothing and all, and the coin never has less metal than nothing', () => {
  for (const { states } of centuries()) for (const { trade } of states) {
    assert.ok(trade.price.keeps > 0 && trade.price.keeps < 0.8);
    assert.ok(trade.coin.thin >= 0 && trade.coin.thin < 1 && trade.coin.doubt >= 0 && trade.coin.doubt <= 1);
  }
});
