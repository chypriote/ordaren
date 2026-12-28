// Says how a harvest goes: the weather of each region, and what the fields give with and without stones.
import { rate } from '../shared/lists.mjs';

const REGIONS = ['Tranelle', 'Varagne', 'Neresol', 'Medrenne'];
const [GOOD, BAD, VERY_BAD] = [rate('Good harvest'), rate('Bad harvest'), rate('Very bad harvest')].map((part) => part / 100);
const SAME = rate('Villages that have the weather of their whole region') / 100;
const [WITH, WITHOUT] = [rate('Grain in Varagne with enough stones'), rate('Grain in Varagne without stones')];
const WAR = rate('Harvest lost near a war') / 100;
const CALM_YEARS = 10;

// 1 is a normal harvest. The first 10 years are mild.
// Rule: food 1.
export function weather(year, luck) {
  const calm = year <= CALM_YEARS;
  if (!calm && luck.happens(VERY_BAD)) return 0.4;
  if (luck.happens(BAD)) return calm ? 0.85 : 0.7;
  return luck.happens(GOOD) ? 1.2 : 1;
}

export function weathers(year, luck) {
  const all = Object.fromEntries(REGIONS.map((region) => [region, weather(year, luck.at(year, region))]));
  // A land has the weather of its region, or its own.
  return { ...all, of: (region, name) => { const own = luck.at(year, region, name); return region in all ? (own.happens(SAME) ? all[region] : weather(year, own)) : 1; } };
}

// The part of a normal harvest that tired soil gives. "stones" is the part of its need that it gets.
export const soil = (stones) => (WITHOUT + (WITH - WITHOUT) * Math.min(1, stones)) / WITH;

// hands: the people of today for each person of the first day. More people break new ground, but slowly.
// Rule: food 2.
export const grain = ({ fields, stones = 1, hands = 1, war = false }, sky) => fields * soil(stones) * sky * Math.min(1.12, hands) * (war ? 1 - WAR : 1);
