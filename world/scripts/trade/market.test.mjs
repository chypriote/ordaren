// Tests the rules about goods and coins.
//
//   node --test world/scripts/trade/market.test.mjs
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood, harvest, stale } from '../food/food.mjs';
import { army } from '../war/army.mjs';
import { compare } from '../war/battle.mjs';
import { chance } from '../shared/chance.mjs';
import { landIn } from '../shared/lists.mjs';
import { carry, coinsOf, firstChest } from './chest.mjs';
import { asText, cards, FILE } from './cards.mjs';
import { allCoins, marketYear, onTheRoads, setsMarket, WARES } from './market.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
// Half a year of trade on the first day, without grain and stones.
const trade = (change = () => {}, about = {}) => {
  const food = firstFood();
  change(food, (name) => landIn(food.lands, name));
  const before = allCoins(food);
  marketYear(food, food.lands, { grain: [], stones: new Map(), ...about });
  return { food, before, land: (name) => landIn(food.lands, name) };
};
const grainTo = (food, from, to, tons, worth = 3) => [{ from: landIn(food.lands, from), to: landIn(food.lands, to), tons, cost: 2, worth }];
const played = (() => { const seed = chance(1), foods = [firstFood()]; for (let i = 0; i < 20; i++) foods.push(harvest(foods.at(-1), seed).food); return foods; })();

test('trade 10: near and cheap sellers sell more, and a good that many want gets dearer', () => {
  const sold = (ask) => trade((food, land) => { land('Ferrun').asks = { metal: ask }; }).land('Ferrun').wares.metal.sells;
  assert.ok(sold(300) > sold(400) && sold(400) > sold(600));
  const ask = (many) => trade((food, land) => { for (const one of food.lands) if (one.name !== 'Ferrun') one.coins = many * one.hadCoins; }).land('Ferrun').asks.metal;
  assert.ok(ask(1) > ask(0));
});

test('trade 10: a town with more coins buys more, and only rich towns buy many spices', () => {
  const buys = (times) => trade((food, land) => { land('Solvano').coins = times * land('Solvano').hadCoins; }).land('Solvano').wares;
  const [usual, rich] = [0, 3].map(buys);
  assert.ok(rich.salt.buys > usual.salt.buys);
  assert.ok(rich.spices.buys / usual.spices.buys > 1.5 * rich.salt.buys / usual.salt.buys);
});

test('trade 10: coins go back for the grain, and a town that cannot pay still gets it', () => {
  const pays = (coins) => {
    const food = firstFood(), lumera = landIn(food.lands, 'Lumera');
    lumera.coins = coins - lumera.hadCoins;
    marketYear(food, food.lands, { grain: grainTo(food, 'Solvano', 'Lumera', 500), stones: new Map() });
    return { paid: -lumera.books.bread, got: landIn(food.lands, 'Solvano').books.bread, owed: lumera.owed };
  };
  const [rich, poor] = [200000, 1000].map(pays);
  assert.ok(Math.abs(rich.paid - rich.got) < 0.01 && rich.owed === 0);
  assert.ok(poor.paid < rich.paid && Math.abs(poor.paid + poor.owed - rich.paid) < 1);
});

test('trade 10: a soft metal takes the place of the hard one, most of all far from the Mere', () => {
  const { food } = trade(), part = (region) => { const near = food.lands.filter((land) => land.region === region), uses = (good) => sum(near, ({ wares }) => wares[good].own + wares[good].buys); return uses('metal') / (uses('metal') + uses('mebrun') + uses('sazur')); };
  assert.ok(part('Tranelle') > part('Varagne') && part('Varagne') > part('Medrenne'));
});

test('trade 16: a town feels a missing good more with each half year, and what it misses makes less, fights worse and rots sooner', () => {
  const closed = firstFood(), lumera = landIn(closed.lands, 'Lumera'), lacks = [];
  for (let half = 0; half < 4; half++) { marketYear(closed, closed.lands, { grain: [], stones: new Map(), closed: true }); lacks.push(lumera.lack.salt); }
  assert.ok(lacks[0] > 0 && lacks[0] < 0.2 && lacks.every((lack, i) => !i || lack > lacks[i - 1]), `${lacks}`);
  const makes = (charcoal) => trade((food, land) => { land('Ferrun').lack = { charcoal }; }).land('Ferrun').wares.metal.makes;
  assert.ok(makes(1) < makes(0));
  assert.ok(compare(army('Ferrun', 0), army('Ferrun', 0, { Ferrun: { lack: { metal: 1 } } })) > 1);
  assert.ok(stale({ store: 100, people: 1000, lack: { salt: 1 } }) > stale({ store: 100, people: 1000 }));
});

test('trade 33: a poor place wants only survival goods in full, misses only what it wants, and eats its own second food', () => {
  const wares = (times) => trade((food, land) => { land('Solvano').coins = (times - 1) * land('Solvano').hadCoins; }, { closed: false }).land('Solvano').wares;
  const [poor, rich] = [0.05, 100].map(wares);
  assert.equal(poor.salt.needs, poor.salt.base);
  assert.ok(poor.metal.needs < 0.2 * poor.metal.base && rich.metal.needs === rich.metal.base);
  assert.ok(poor.dried_fish.own + poor.day_leaves.own + poor.root_bulbs.own + poor.moss_cakes.own + poor.lava_beans.own + poor.wood_fungus.own >= poor.dried_fish.base);
  assert.equal(poor.dried_fish.buys, 0);
});

test('trade 34: a rich place also buys the second foods that it does not grow, and a poor place does not', () => {
  const bought = (times) => trade((food, land) => { land('Solvano').coins = (times - 1) * land('Solvano').hadCoins; }).land('Solvano').wares.wood_fungus.buys
    + trade((food, land) => { land('Solvano').coins = (times - 1) * land('Solvano').hadCoins; }).land('Solvano').wares.moss_cakes.buys;
  assert.ok(bought(100) > 10 * bought(0.05));
});

test('trade 11: no coin comes from nothing, and none disappears but the lost ones', () => {
  for (const food of played) assert.ok(Math.abs(allCoins(food) - allCoins(played[0]) - food.market.found + food.market.lost) < 2, `year ${food.year}`);
  for (const food of played) for (const land of food.lands) assert.ok(coinsOf(land) >= 0 && Number.isFinite(land.coins), land.name);
});

test('trade 11: the first chest holds the town and its villages, and who walks away takes coins along', () => {
  const food = firstFood(), [narmay, ferrun] = ['Narmay', 'Ferrun'].map((name) => landIn(food.lands, name));
  assert.ok(firstChest(narmay) > 34800);
  const [one, two] = [coinsOf(narmay), coinsOf(ferrun)];
  carry(narmay, ferrun, narmay.people / 10);
  assert.ok(Math.abs(coinsOf(narmay) - 0.9 * one) < 1 && Math.abs(coinsOf(ferrun) - two - one / 10) < 1);
});

test('trade 12: a market city gets more when more goes through it', () => {
  const keeps = (tons) => { const food = firstFood(); marketYear(food, food.lands, { grain: tons ? grainTo(food, 'Solvano', 'Narmay', tons) : [], stones: new Map() }); return sum(food.lands.filter(({ name }) => !['Solvano', 'Narmay'].includes(name)), ({ books }) => Math.max(0, books['market cities'] ?? 0)); };
  assert.ok(keeps(300) > keeps(0));
});

// How much a market keeps after some years. "km" is how much longer the way around is.
const market = (ruler, km, years = 20) => { const land = { ruler: { ambition: 5, cleverness: 5, ...ruler } }, passing = new Map([[Math.round(Math.log2(km)), 1000]]); for (let i = 0; i < years; i++) setsMarket(land, passing); return land.keeps; };
test('trade 12: an ambitious ruler takes more, most of all where everyone must pass, and a clever one stays near the best part', () => {
  assert.ok(market({ ambition: 9 }, 1000) > market({}, 1000) && market({}, 1000) > market({ ambition: 2 }, 1000));
  assert.ok(market({ ambition: 9 }, 60000) > 2 * market({ ambition: 9 }, 300));
  const far = (cleverness) => Math.abs(market({ ambition: 9, cleverness }, 1000) - market({}, 1000));
  assert.ok(far(9) < far(3));
});

test('trade 12: people avoid a dear market, so a part that is too high brings less', () => {
  const keeps = (part) => trade((food, land) => { land('Foscar').keeps = part; }).land('Foscar').books['market cities'];
  const [low, good, high] = [0.005, 0.05, 2].map(keeps);
  assert.ok(good > low && good > high, `${low}, ${good}, ${high}`);
});

test('trade 13: the towns pay the income of the orders, and the crevices get what the orders spend', () => {
  const { food, land } = trade();
  const paid = -sum(food.lands, ({ books }) => (books.tolls ?? 0) + (books['gifts to the orders'] ?? 0) + (books['the order'] ?? 0));
  const income = sum(Object.values(food.orders.all), (order) => order.income);
  assert.ok(paid > 0.8 * income && paid < 1.01 * income, `${paid} and ${income}`);
  assert.ok(Math.abs(land('the crevices').books['the orders'] - paid) < 1);
});

test('trade 13: more bandits rob more, and spend it in towns that let them in', () => {
  const robbed = (times) => { const { food, land } = trade((food) => { food.bandits.Varagne *= times; }); return { all: food.market.robbers.Varagne, land }; };
  assert.ok(robbed(4).all > robbed(1).all);
  const spent = (welcome) => trade((food, land) => { land('Benarve').welcome = welcome; food.bandits.Varagne = 0; }).land('Benarve').books.bandits;
  assert.ok(spent(8) > spent(3));
});

test('trade 14: new metal comes only from its own ground', () => {
  const { food, land } = trade();
  assert.ok(land('Permol').books['new metal'] > 0 && land('Ferrun').books['new metal'] > 0);
  assert.equal(land('Solvano').books['new metal'], undefined);
  assert.ok(Math.abs(sum(food.lands, ({ books }) => books['new metal'] ?? 0) - food.market.found) < 0.01);
});

test('trade 15: each town knows what it sells and lacks, and the roads know their carts', () => {
  const food = played[4], ferrun = landIn(food.lands, 'Ferrun');
  assert.deepEqual(Object.keys(ferrun.wares).sort(), [...WARES].sort());
  assert.ok(ferrun.wares.metal.sells > 0 && ferrun.wares.salt.buys > 0);
  const roads = onTheRoads(food), carts = (good) => sum([...roads.values()], (road) => road[good] ?? 0);
  for (const good of ['grain', 'metal', 'wood', 'dried_fish', 'charcoal']) assert.ok(carts(good) > 0, good);
});

test('trade 15: the cards of the globe show the trade of today', () => {
  assert.equal(readFileSync(FILE, 'utf8'), asText(cards()), 'Run node world/scripts/trade/cards.mjs again');
});

test('trade 23: the towns of the one who holds a mine town get its metal, also without coins', () => {
  const run = (holder) => trade((food, land) => {
    land('Solvano').coins = -land('Solvano').hadCoins;
    Object.assign(land('Ferrun'), { holder });
  }).land('Solvano').wares.metal.buys;
  assert.ok(run('Solvano') > run(null), `${run('Solvano')} and ${run(null)}`);
});
