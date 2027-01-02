// Decides what the noble families of a city of Neresol have in their purses, and what each candidate pays for the votes.
//
//   node --test world/scripts/towns/votes.test.mjs
import { landIn } from '../shared/lists.mjs';
import { isAdult, isAlive } from '../people/people.mjs';
import { tune } from '../people/rust.mjs';
import { coinsOf } from '../trade/chest.mjs';
import { guildCoins, guildsIn } from '../trade/guilds.mjs';

// A family earns so much of the chest in a harvest, and keeps so much of its purse until the next one. So a purse is about 3 of 100 of the chest.
const EARNS = 0.003, KEEPS = 0.9;
// A head pays this part of the purse for an election, and an ambitious one pays more.
const LEAST = 0.2, MOST = 0.8;
const PEOPLE_IN_A_HOUSE = 5;
// A guild needs most of its coins for its trade, so its head takes only this part of them for the votes.
const OF_A_GUILD = 0.3;

// The lands and the guilds of each folk, so that an election can find the purses.
const towns = new WeakMap();
export const livesIn = (food) => towns.set(food.folk, food);

const noblesOf = (folk, town) => folk.seats.filter(({ noble, land }) => noble && land === town).map(({ holder }) => folk.all[holder]);
// The towns of Neresol with noble families elect, the cities and the smaller ones.
const ofNeresol = (land) => land?.region === 'Neresol';
export const familiesOf = (folk, town) => [...new Set(noblesOf(folk, town).map(({ family }) => family).filter(Boolean))];
const steady = (land) => EARNS / (1 - KEEPS) * coinsOf(land);

// A good harvest and dear grain bring more coins. The purse of a family that is gone is the town's again.
// Rule: people 8.
export function fillsPurses(food, sky, luck) {
  for (const land of food.lands) {
    const families = ofNeresol(land) ? familiesOf(food.folk, land.name) : [];
    if (!families.length) continue;
    const purses = Object.fromEntries(Object.entries(land.purses ?? {}).filter(([owner, { family }]) => owner !== family || families.includes(family)));
    const earns = EARNS * coinsOf(land) * sky[land.region] * (land.price / land.usual);
    for (const family of families) {
      // On the first day, the families are not equally rich.
      const had = purses[family]?.grams;
      purses[family] = { family, grams: had === undefined ? steady(land) * (0.5 + luck.at(land.name, family).next()) : KEEPS * had + earns };
    }
    land.purses = purses;
  }
}

// The heads of the guilds of a city stand for the bourgeois, the richest first.
function rival(folk, town, k) {
  const food = towns.get(folk);
  if (!food || !ofNeresol(landIn(food.lands, town))) return null;
  const heads = guildsIn(food, town).sort((one, two) => guildCoins(food, two) - guildCoins(food, one))
    .map(({ head }) => folk.all[head]).filter((one) => one && isAlive(one) && !one.fled);
  return heads[k]?.id ?? null;
}

// Each voter of another noble family takes the coins into the purse of that family. All other coins stay with the town.
function toVoters(folk, land, payer, grams) {
  const voters = land.people / PEOPLE_IN_A_HOUSE;
  for (const family of familiesOf(folk, land.name)) {
    if (family === payer || !land.purses[family]) continue;
    const many = Object.values(folk.all).filter((one) => one.family === family && one.home === land.name && isAlive(one) && isAdult(folk, one)).length;
    land.purses[family].grams += grams * Math.min(1, many / voters);
  }
}

// What a candidate pays for the votes, in grams. A family pays from its purse, a head of a guild from the guild, and another trader has
// as much as chance gives, seldom more than a family. "roll" is that chance, from 0 to 1.
// Rule: people 8.
function bid(folk, town, candidate, ambition, roll) {
  const food = towns.get(folk), land = food && landIn(food.lands, town);
  if (!ofNeresol(land)) return 0;
  const one = folk.all[candidate], purse = land.purses?.[one?.family];
  const part = (stat) => LEAST + (MOST - LEAST) * (stat - 1) / 9;
  if (purse) {
    const head = noblesOf(folk, town).find(({ family }) => family === one.family);
    const grams = part(head?.ambition ?? ambition) * purse.grams;
    land.purses = { ...land.purses, [one.family]: { family: one.family, grams: purse.grams - grams } };
    toVoters(folk, land, one.family, grams);
    return grams;
  }
  const guild = one && guildsIn(food, town).find(({ head }) => head === one.id);
  if (!guild) return part(ambition) * roll * steady(land);
  const has = guildCoins(food, guild), grams = part(ambition) * OF_A_GUILD * has;
  guild.part = +((has - grams) / coinsOf(land)).toFixed(5);
  toVoters(folk, land, one.family, grams);
  return grams;
}

tune('votes', { bid, rival });
