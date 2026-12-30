// Says how a harvest goes: the weather of each region, and what the fields give with and without stones.
// The soil and grain rules are in world/rust/food, which the border rust.mjs loads.
import { harvestRules } from './rust.mjs';

const REGIONS = ['Tranelle', 'Varagne', 'Neresol', 'Medrenne'];
// Of 100 harvests in one region, so many are good (20 of 100 more grain), bad (30 of 100 less, in the first 10 years 15) or very bad
// (60 of 100 less, never in the first 10 years).
const [GOOD, BAD, VERY_BAD] = [20, 12, 0.5].map((part) => part / 100);
// So many villages have the weather of their whole region. The others have a harvest of their own.
const SAME = 60 / 100;
// Kg of grain from a hectare in Varagne at each harvest, with enough stones and without. Without them, a village feeds only two thirds
// of its own people.
const [WITH, WITHOUT] = [750, 400];
// More people break new ground, but never more than this part of the fields of the first day.
const MOST_HANDS = 1.12;
// The part of the harvest that a war takes, in the villages that it touches.
const WAR = 25 / 100;
const CALM_YEARS = 10;

// 1 is a normal harvest. The first 10 years are mild. "often" makes bad harvests come more often, as a preset does.
// Rule: food 1.
export function weather(year, luck, often = 1) {
  const calm = year <= CALM_YEARS;
  if (!calm && luck.happens(VERY_BAD * often)) return 0.4;
  if (luck.happens(calm ? BAD : BAD * often)) return calm ? 0.85 : 0.7;
  return luck.happens(GOOD) ? 1.2 : 1;
}

export function weathers(year, luck, often) {
  const all = Object.fromEntries(REGIONS.map((region) => [region, weather(year, luck.at(year, region), often)]));
  // A land has the weather of its region, or its own.
  return { ...all, of: (region, name) => { const own = luck.at(year, region, name); return region in all ? (own.happens(SAME) ? all[region] : weather(year, own, often)) : 1; } };
}

// soil(stones): the part of a normal harvest that tired soil gives. "stones" is the part of its need that it gets.
// grain({ fields, stones, hands, war }, sky): what the fields give. hands: the people of today for each person of the first day.
// Rule: food 2.
export const { soil, grain } = harvestRules([WITH, WITHOUT, MOST_HANDS, WAR]);
