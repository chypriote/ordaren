// Writes the coins of each land on the first day: what it has after one year of the world, and a tenth on top.
// Run it one time, and again only to calculate the first values again.
//
//   node world/scripts/trade/first-coins.mjs      writes base/first-day/chests.csv
import { writeFileSync } from 'node:fs';
import { firstFood, harvest } from '../food/food.mjs';
import { chance } from '../shared/chance.mjs';
import { coinsOf, plainChest } from './chest.mjs';

const ON_TOP = 1.1;

// The year starts from the coins in the lists, not from the values of the last run.
let food = firstFood();
for (const land of food.lands) land.hadCoins = plainChest(land);
food.market.rich = food.lands.reduce((all, land) => all + coinsOf(land), 0) / food.lands.reduce((all, { people }) => all + people, 0);
const seed = chance(1);
for (let half = 0; half < 2; half++) food = harvest(food, seed).food;
const rows = food.lands.map((land) => `${land.name},${Math.round(ON_TOP * coinsOf(land))}`);
writeFileSync(new URL('../../../base/first-day/chests.csv', import.meta.url), `land,coins_in_grams_of_astrel\n${rows.join('\n')}\n`);
