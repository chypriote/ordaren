// node --test world/scripts/trade/guilds.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { day as first, many, years } from '../shared/runs.mjs';
import { firstDay } from '../shared/lists.mjs';
import { coinsOf } from './chest.mjs';
import { answers, choices, guildCoins, guildsIn, guildYear, taxesOf, taxRate } from './guilds.mjs';
import { hiredHands } from './market.mjs';

const landIn = (food, town) => food.lands.find(({ name }) => name === town);
// The world after one year, when the carts have moved, in the year 20, with a ruler in each city.
const { food: moved } = years(1, 1);
const day = (change = () => {}) => {
  const food = structuredClone(moved);
  food.year = 20;
  for (const land of food.lands) if (land.city) land.ruler ??= { id: 'x', ambition: 5, courage: 5, loyalty: 5, cleverness: 5 };
  change(food);
  return food;
};
// The first guild of the list, with other stats for its head.
const head = (food, stats, guild = food.trade.guilds[0]) => Object.assign(food.folk.all[guild.head], stats);
const runs = (change, count = 300) => many.slice(0, count).map((seed) => {
  const food = day(change), events = [];
  guildYear(food, chance(seed), (event) => events.push(event));
  return { food, events };
});
const count = (list, what, fits = () => true) => list.flatMap(({ events }) => events).filter((event) => event.what === what && fits(event)).length;

test('trade 8: the guilds of the first day have a head, and a guild begins sooner where many carts leave', () => {
  assert.equal(first.trade.guilds.length, firstDay('guilds').length);
  for (const guild of first.trade.guilds) assert.ok(first.folk.all[guild.head].family);
  const carts = (part) => count(runs((food) => { for (const land of food.lands) for (const ware of Object.values(land.wares ?? {})) ware.sells *= part; }), 'a guild begins');
  assert.ok(carts(1) > carts(0.1), `${carts(1)} and ${carts(0.1)}`);
});

test('trade 9: a guild with a clever head grows more, and one with a closed road gets smaller', () => {
  const part = (change) => runs(change, 50).reduce((all, { food }) => all + (food.trade.guilds.find(({ id }) => id === moved.trade.guilds[0].id)?.part ?? 0), 0);
  const clever = (cleverness) => part((food) => { head(food, { cleverness }); });
  assert.ok(clever(9) > clever(2));
  const closed = part((food) => { const { city, good } = food.trade.guilds[0]; const land = landIn(food, city); land.wares = { ...land.wares, [good]: { ...land.wares?.[good], sells: 0 } }; });
  assert.ok(closed < clever(5));
});

test('trade 31: a head chooses how to compete by character', () => {
  const of = (ambition, cleverness, loyalty) => choices({ ambition, cleverness, loyalty });
  assert.ok(of(5, 9, 5)['a new road'] > of(5, 2, 5)['a new road']);
  assert.ok(of(5, 5, 9)['a marriage'] > of(5, 5, 2)['a marriage']);
  assert.ok(of(9, 5, 5)['lower prices'] > of(3, 5, 5)['lower prices']);
  assert.ok(of(9, 5, 1).bandits > of(9, 5, 9).bandits);
  assert.ok(of(10, 5, 1)['a killer'] > 10 * of(5, 5, 8)['a killer']);
});

test('trade 24: a rich guild spends its coins, and a head with no loyalty pays a killer who can say no', () => {
  const rich = (part) => { const list = runs((food) => { for (const guild of food.trade.guilds) guild.part = part; }); return ['a guild lends', 'a guild buys the votes', 'a guild pays for a building', 'a guild marries a noble'].reduce((all, what) => all + count(list, what), 0); };
  assert.ok(rich(0.3) > 10 * rich(0.01), `${rich(0.3)} and ${rich(0.01)}`);
  const bad = runs((food) => { for (const guild of food.trade.guilds) head(food, { ambition: 10, loyalty: 1 }, guild); });
  assert.ok(count(bad, 'a guild pays a killer') > 0 && count(bad, 'a killer says no') > 0);
});

test('trade 25: a ruler sets the tax by character, and a guild leaves a town that asks too much', () => {
  const food = day(), guild = food.trade.guilds[0], { ruler } = landIn(food, guild.city);
  const rate = (ambition, id = 'x') => { Object.assign(ruler, { ambition, id }); return taxRate(food, guild); };
  assert.ok(rate(9) > rate(3) && rate(9, guild.head) < rate(9));
  assert.ok(taxesOf(food, guild.city) > 0 && taxesOf(food, guild.city) < coinsOf(landIn(food, guild.city)));
  assert.ok(guildsIn(food, guild.city).every((one) => guildCoins(food, one) >= 0));
  const leaves = (ambition) => count(runs((own) => { for (const land of own.lands) if (land.ruler) land.ruler.ambition = ambition; }), 'a guild leaves', ({ why }) => why === 'tax');
  assert.ok(leaves(10) > 2 * leaves(3), `${leaves(10)} and ${leaves(3)}`);
});

test('trade 26: an ambitious head raises the prices, and a loyal one stops the exports', () => {
  const answer = (ambition, loyalty) => {
    const food = day((own) => { own.companies = []; }), guild = food.trade.guilds[0], events = [];
    head(food, { ambition, loyalty });
    const town = food.lands.find(({ name, city }) => city && name !== guild.city).name;
    answers(food, { by: town, to: guild.id }, (event) => events.push(event));
    return events[0].what;
  };
  assert.equal(answer(9, 2), 'a guild raises prices');
  assert.equal(answer(2, 9), 'a guild stops exports');
  // A rich guild with a company near takes the coins.
  const food = day(), guild = food.trade.guilds[0], events = [];
  head(food, { ambition: 10, loyalty: 1 });
  guild.part = 0.3;
  const town = food.lands.find(({ name, city }) => city && name !== guild.city);
  food.companies = [{ name: 'x', camp: guild.city, many: 1, fame: 5, honour: 4, coins: 0 }];
  const debt = { by: town.name, to: guild.id, grams: 100 };
  answers(food, debt, (event) => events.push(event));
  assert.equal(events[0].what, 'a guild sends a company');
  assert.ok(debt.grams < 100 && food.companies[0].coins > 0);
});

test('trade 27: a larger town has more hired hands', () => {
  assert.ok(hiredHands({ people: 20000 }) > hiredHands({ people: 2000 }));
  assert.ok(hiredHands({ people: 100000 }) < 1);
});

test('trade 28: an ambitious head with the debts of the ruler takes over an unhappy town', () => {
  const takes = (obeys, owes) => count(runs((food) => {
    food.companies = [];
    for (const guild of food.trade.guilds) {
      head(food, { ambition: 10 }, guild);
      landIn(food, guild.city).obeys = obeys;
      if (owes) food.debts.push({ by: guild.city, to: guild.id, grams: 100, late: 0, step: 0, ruler: 'x' });
    }
  }), 'a guild takes over');
  assert.ok(takes(1, true) > 0);
  assert.equal(takes(8, true), 0);
  assert.equal(takes(1, false), 0);
});

test('trade 29: a guild with no coins falls, and a poor ruler takes the coins of a guild', () => {
  const closed = runs((food) => { const guild = food.trade.guilds[0]; guild.part = 0.001; const land = landIn(food, guild.city); land.wares = { ...land.wares, [guild.good]: { sells: 0 } }; }, 20);
  assert.ok(count(closed, 'a guild falls', ({ why }) => why === 'a closed road') >= 20);
  const poor = runs((food) => { const land = landIn(food, food.trade.guilds[0].city); land.coins = -0.8 * land.hadCoins; land.ruler = { ...land.ruler, id: 'x', loyalty: 1 }; });
  assert.ok(count(poor, 'a guild falls', ({ why }) => why === 'a poor ruler') > 0);
});

test('trade 30: only a rich guild in a large town refuses a toll', () => {
  const refuses = (part, people) => count(runs((food) => { food.companies = []; for (const guild of food.trade.guilds) { guild.part = part; head(food, { ambition: 10 }, guild); landIn(food, guild.city).people = people; } }), 'a guild refuses a toll');
  assert.ok(refuses(0.3, 20000) > refuses(0.3, 500));
  assert.equal(refuses(0.05, 20000), 0);
});
