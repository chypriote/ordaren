// Writes what each town makes, sells and buys in the first year, and its coins, for the cards of the globe.
//
//   node world/scripts/trade/cards.mjs          writes globe/page/trade.json. Run it again when a rule about goods or a list of the first day changes
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { argv } from 'node:process';
import { firstFood, harvest } from '../food/food.mjs';
import { chance } from '../shared/chance.mjs';
import { firstDay } from '../shared/lists.mjs';
import { coinsOf } from './chest.mjs';

// A town makes a good when it makes it at least half as well as the best place. A card shows only the goods with the most carts.
const MAKES = 5, SHOWS = 5;
// Colored stones have no price by the cart. The miners in the crevices sell them, not the towns.
const NAMES = Object.fromEntries(firstDay('goods').filter((row) => +row.cart_in_grams_of_astrel).map((row) => [row.column_in_goods_of_places, row.good.toLowerCase()]));
const most = (carts) => Object.entries(carts).map(([good, n]) => [good, Math.round(n)]).filter(([, n]) => n).sort((one, two) => two[1] - one[1]).slice(0, SHOWS);

// For each town: its coins in grams of Astrel, the goods that it makes, and the carts that it sells and buys in a year.
// Rule: trade 15.
export function cards() {
  const first = firstFood(), seed = chance(1), scores = Object.fromEntries(firstDay('goods-of-places').map((row) => [row.place, row]));
  const all = Object.fromEntries(first.lands.filter(({ name }) => scores[name]).map((land) => [land.name, { coins: Math.round(coinsOf(land)), makes: Object.keys(NAMES).filter((good) => +scores[land.name][good] >= MAKES).map((good) => NAMES[good]), sells: {}, buys: {} }]));
  const count = (town, what, good, carts) => { if (all[town]) all[town][what][good] = (all[town][what][good] ?? 0) + carts; };
  let food = first;
  for (let half = 0; half < 2; half++) {
    food = harvest(food, seed).food;
    for (const { name, wares } of food.lands) for (const [good, { buys, sells }] of Object.entries(wares)) { count(name, 'buys', NAMES[good], buys); count(name, 'sells', NAMES[good], sells); }
    for (const [from, to, carts] of food.market.grain) { count(from, 'sells', 'grain', carts); count(to, 'buys', 'grain', carts); }
  }
  for (const town of Object.values(all)) { town.sells = most(town.sells); town.buys = most(town.buys); }
  return all;
}

export const asText = (towns) => `{\n${Object.entries(towns).map(([name, town]) => `${JSON.stringify(name)}:${JSON.stringify(town)}`).join(',\n')}\n}\n`;
export const FILE = new URL('../../../globe/page/trade.json', import.meta.url);

if (argv[1] === fileURLToPath(import.meta.url)) writeFileSync(FILE, asText(cards()));
