// Tests the rules about debts.
//
//   node --test world/scripts/trade/debts.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { quarrel } from '../food/hunger.mjs';
import { carts } from '../food/price.mjs';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { landIn } from '../shared/lists.mjs';
import { way } from '../shared/roads.mjs';
import { coinsOf } from './chest.mjs';
import { affords, attackForGrain, borrowForBread, debtYear, lend, warLoan } from './debts.mjs';
import { allCoins } from './market.mjs';

// The first day, with other rulers and chests in some towns.
const day = (change = () => {}) => {
  const food = firstFood();
  food.year = food.folk.year = 20;
  for (const land of food.lands) land.tired = 0;
  change(food, (name) => landIn(food.lands, name));
  return food;
};
const broke = (land) => { land.coins = -(land.hadCoins ?? 0); land.earned = 0; land.used = 0; };
const ruler = (land, stats) => { land.ruler = { id: 'x', ambition: 5, courage: 5, loyalty: 5, cleverness: 5, ...stats }; };
const debt = (more) => ({ by: 'Solvano', to: 'Durrive', grams: 1000, late: 0, step: 0, ruler: 'x', ...more });
const year = (food, seed = 1) => { const events = []; const attacks = debtYear(food, chance(seed), (event) => events.push(event)); return { events, attacks }; };
const count = (what) => many.slice(0, 200).filter(what).length;

test('trade 17: no cart comes to a town without coins, and it borrows what it needs', () => {
  const food = day((one, land) => broke(land('Solvano'))), town = landIn(food.lands, 'Solvano'), city = landIn(food.lands, 'Durrive');
  const sent = (can) => carts(food.lands, { sends: new Map([[city, 1000]]), lacks: new Map([[town, 500]]), eats: () => 1000, price: new Map(food.lands.map(({ name }) => [name, name === 'Solvano' ? 5 : 1])), affords: (land) => (land === town ? can : 0) }).now.get(town) ?? 0;
  assert.equal(sent(0), 0);
  assert.ok(sent(100) > 0 && sent(100) <= 100.001);
  town.ruler.loyalty = 10;
  town.ruler.ambition = town.ruler.courage = 1;
  borrowForBread(food, town, 1e5, 1, chance(1));
  assert.ok(affords(town, 1) > 0 && food.debts.some(({ by }) => by === 'Solvano'));
});

test('trade 18: a loan moves coins and makes none, and a protected town asks only its protector', () => {
  const food = day((one, land) => broke(land('Solvano'))), before = allCoins(food);
  const fresh = day();
  const got = lend(food, 'Solvano', 5000, chance(1));
  assert.ok(got > 0 && Math.abs(allCoins(food) - before) < 1);
  assert.ok(Math.abs(food.debts.reduce((all, { grams }) => all + grams, 0) - got) < 1);
  const km = ({ name }) => way('Solvano', name)?.km ?? Infinity;
  const [near] = fresh.lands.filter((one) => one.ruler && one.name !== 'Solvano' && !quarrel(fresh, 'Solvano', one.name)).sort((one, two) => km(one) - km(two));
  const held = day((one, land) => { broke(land('Solvano')); land('Solvano').protector = near.name; });
  for (const seed of many.slice(0, 20)) lend(held, 'Solvano', 5000, chance(seed));
  assert.ok(held.debts.length && held.debts.every(({ to }) => to === near.name));
});

test('trade 19: only an ambitious ruler borrows for a war', () => {
  const loans = (ambition) => count((seed) => { const food = day((one, land) => ruler(land('Solvano'), { ambition })); return warLoan(food, landIn(food.lands, 'Solvano'), 5000, chance(seed)) > 0; });
  assert.ok(loans(10) > 4 * loans(3), `${loans(10)} and ${loans(3)}`);
});

test('trade 20: a paid debt makes friends, and a debt without payment goes up in steps to a quarrel', () => {
  const paid = day((one) => { one.debts = [debt({ grams: 10 })]; });
  const before = quarrel(paid, 'Solvano', 'Durrive');
  year(paid);
  assert.ok(!paid.debts.length && quarrel(paid, 'Solvano', 'Durrive') <= before);
  const food = day((one, land) => { ruler(land('Solvano')); broke(land('Solvano')); one.debts = [debt({ grams: 1e6 })]; });
  const events = [];
  for (let i = 0; i < 30; i++) events.push(...year(food, i).events);
  assert.equal(events[0].what, 'a lender takes the sales');
  assert.ok(events.some(({ what }) => what === 'a debt brings a quarrel') && food.debts[0].step === 3);
});

test('trade 21: a new ruler can refuse the debt, and it ends when the lender takes the town', () => {
  const refused = (loyalty) => count((seed) => {
    const food = day((one, land) => { ruler(land('Solvano'), { ambition: 10, loyalty }); one.debts = [debt({ ruler: 'before' })]; });
    return year(food, seed).events.some(({ what }) => what === 'a debt is refused');
  });
  assert.ok(refused(1) > 2 * refused(10) && refused(1) > 20, `${refused(1)} and ${refused(10)}`);
  const taken = day((one, land) => { land('Solvano').holder = 'Durrive'; one.debts = [debt()]; });
  year(taken);
  assert.equal(taken.debts.length, 0);
});

test('trade 22: a brave and ambitious ruler without coins attacks sooner, and a loyal one borrows', () => {
  const attacks = (stats) => count((seed) => {
    const food = day((one, land) => { ruler(land('Solvano'), stats); broke(land('Solvano')); });
    const town = landIn(food.lands, 'Solvano');
    borrowForBread(food, town, 1e5, 1, chance(seed));
    return Boolean(town.raids);
  });
  assert.ok(attacks({ ambition: 10, courage: 10, loyalty: 2 }) > 2 * attacks({ ambition: 2, courage: 2, loyalty: 10 }) + 5);
  const food = day((one, land) => { ruler(land('Solvano'), { ambition: 10, courage: 10 }); land('Solvano').raids = true; });
  const fights = many.slice(0, 20).map((seed) => attackForGrain(food, landIn(food.lands, 'Solvano'), chance(seed))).filter(Boolean);
  assert.ok(fights.length && fights.every(({ who, grain }) => who === 'Solvano' && grain));
  assert.ok(coinsOf(landIn(food.lands, 'Solvano')) >= 0);
});
