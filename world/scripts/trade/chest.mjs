// The chest of a town: the coins of the ruler, the people, the trading houses and the villages of the town, in grams of Astrel.
import { farmVillage, inTranelle } from '../food/village.mjs';
import { firstDay, landIn } from '../shared/lists.mjs';
import { PLACE } from '../shared/roads.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const places = firstDay('places'), people = Object.fromEntries(places.map((row) => [row.place, +row.people]));
const towns = Object.fromEntries(places.map((row) => [row.place, +row.coins_in_grams_of_astrel]));
const coinsIn = (kind) => firstDay('villages-by-kind').find((row) => row.kind === kind).coins_in_grams_of_astrel;
const villages = Object.groupBy(firstDay('villages-of-the-lords'), ({ lord }) => lord);
const coinsOfVillage = Object.fromEntries(inTranelle.map((row) => [row.kind.toLowerCase(), +row.coins_in_grams_of_astrel]));

const MINES = Object.groupBy(firstDay('mining-villages'), ({ town }) => town), MINING = firstDay('villages-by-kind').find(({ kind }) => kind === 'Mining village');
// In the crevices, the strongholds, the miners and the villages at the edge have one chest together. Most miners live in camps.
const MINERS = 8000, IN_A_CAMP = 25, strongholds = places.filter(({ place }) => ['fort', 'knight', 'post'].includes(PLACE[place]?.t));
const perFarmer = (region) => { const { people, coins_in_grams_of_astrel: coins } = farmVillage(region); return coins / people; };

// The first day's chests, which first-coins.mjs wrote.
const CHESTS = Object.fromEntries(firstDay('chests').map((row) => [row.land, +row.coins_in_grams_of_astrel]));
// The chest of a land on the first day: its town and its villages.
// Rule: trade 11.
export const firstChest = (land) => CHESTS[land.name] ?? plainChest(land);
// The chest before first-coins.mjs runs: the coins of the town and of its villages in the lists.
export function plainChest({ name, region, people: all }) {
  if (name === 'the crevices') {
    const edge = all - MINERS - sum(strongholds, (row) => +row.people);
    return sum(strongholds, (row) => +row.coins_in_grams_of_astrel) + MINERS / IN_A_CAMP * coinsIn('Miner camp') + edge * perFarmer('Tranelle');
  }
  const mines = MINES[name]?.length ?? 0;
  const around = villages[name] ? sum(villages[name], ({ kind }) => coinsOfVillage[kind]) : Math.max(0, all - people[name] - mines * MINING.people) * perFarmer(region);
  return Math.round(towns[name] + around + mines * MINING.coins_in_grams_of_astrel);
}

// "hadCoins" is the chest of the first day, and "coins" is what came and went since then.
// Rule: trade 11.
export const coinsOf = ({ name, hadCoins = towns[name] ?? 0, coins = 0 }) => Math.max(0, hadCoins + coins);

// The coins inside the town. Its villages are as rich or poor as the town.
export const coinsInside = (land) => (land.hadCoins ? (towns[land.name] ?? 0) * coinsOf(land) / land.hadCoins : coinsOf(land));

// How many coins each person of a town has, compared with the first day.
export const richer = (land) => (land.hadCoins ? coinsOf(land) / land.hadCoins * land.atFirst / land.people : 1);

// Coins come to a chest, or leave it when "grams" is below 0. The books of the town say for what.
export function gets(land, grams, why) {
  land.coins = (land.coins ?? 0) + grams;
  land.books = { ...land.books, [why]: (land.books?.[why] ?? 0) + grams };
}

// Coins go from one chest to another one.
export function moves(from, to, grams, why) {
  gets(from, -grams, why);
  gets(to, grams, why);
}

// People who walk away for ever take their own coins with them.
// Rule: trade 11.
export const carry = (from, to, people) => to && moves(from, to, coinsOf(from) * Math.min(1, people / from.people), 'people who walk away');

export const crevicesOf = ({ lands }) => landIn(lands, 'the crevices');

// A named person who is paid keeps the coins in a purse, a part of the chest of the town where the person is.
// Rule: trade 32.
export function fills(land, { id, family }, grams) {
  land.purses = { ...land.purses, [id]: { family, grams: grams + (land.purses?.[id]?.grams ?? 0) } };
}

// The coins that a ruler can count: all but the purses of other families.
export const rulersCoins = (land) => Object.values(land.purses ?? {}).reduce((coins, { family, grams }) => (family && family === land.ruler?.family ? coins : coins - grams), coinsOf(land));

// After a death, the coins are the town's again. It is the town where the person dies.
// Rule: trade 32.
export function emptiesPurses({ lands, folk }) {
  for (const land of lands) {
    for (const [id, { grams }] of Object.entries(land.purses ?? {})) {
      const one = folk.all[id];
      if (!one?.dead) continue;
      const home = landIn(lands, one.home);
      if (home && home !== land) moves(land, home, Math.min(grams, coinsOf(land)), 'purses');
      const { [id]: gone, ...others } = land.purses;
      land.purses = others;
    }
  }
}
