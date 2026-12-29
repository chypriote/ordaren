// Decides when a sickness comes, how it walks along the roads, and how life is after it. It comes from chance alone, or with people who travel.
import { firstDay } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const inTown = Object.fromEntries(firstDay('places').map((row) => [row.place, +row.people]));
export const firstSickness = () => ({ last: {}, after: [] });

// In so many years, a town has a small sickness, and 2 of 100 people die. A region has a great one, and 10 of 100 die.
const SMALL = 4 / 100, GREAT = 0.4 / 100;
// The lists give the dead of both in their notes.
const DIE_IN_A_TOWN = 0.02, DIE_IN_A_REGION = 0.1;
const NOT_BEFORE = 8;

function small(food, luck, tell) {
  for (const land of food.lands) {
    if (!land.ruler) continue;
    const dead = (inTown[land.name] ?? 0) * DIE_IN_A_TOWN;
    // The normal rate of deaths already holds these dead, so in all other years fewer people die.
    land.people += SMALL * dead;
    if (!luck.happens(SMALL)) continue;
    land.people -= dead;
    tell({ what: 'a sickness in a town', land: land.name, dead: Math.round(dead) });
  }
}

// It walks from inn to inn. A clever ruler closes the gate in time, but then no cart comes in either.
const CLOSES = 0.04, BEHIND_THE_GATE = 0.15, FAR = 6000;
// Rules: customs 15, customs 16.
export function sickness(food, region, luck, tell, brought = null) {
  const { lands, sick, year } = food;
  const all = lands.filter((land) => land.region === region && land.ruler);
  const first = luck.pick(all, (land) => land.people);
  let dead = 0;
  const closed = [];
  for (const land of all) {
    const far = km(first.name, land.name);
    const gate = land !== first && luck.happens(CLOSES * land.ruler.cleverness * Math.min(1, far / 500));
    if (gate) closed.push(land.name);
    const dies = land.people * DIE_IN_A_REGION * less(far, FAR, 8) * luck.near(0.4, 1.6) * (gate ? BEHIND_THE_GATE : 1);
    land.people -= dies;
    dead += dies;
  }
  food.passes *= 0.85;
  sick.last[region] = year;
  sick.after.push({ region, year: year + Math.round(luck.near(8, 25)), why: 'the sickness' });
  // Everybody gives it the name of the town that they do not trust.
  const other = luck.pick(all.filter((land) => land !== first)).name;
  tell({ what: 'a great sickness', land: first.name, other, region, dead: Math.round(dead), closed, brought });
}

// After a hard hunger or lava, life can be better too. The harder the hunger, the more often.
const STARVED = 0.4, HUNGRY_DEAD = 0.08;
export function hardTime(sick, region, year, miss, luck) {
  if (sick.after.some((one) => one.region === region) || !luck.happens(HUNGRY_DEAD * more(miss, STARVED, 8))) return;
  sick.after.push({ region, year: year + Math.round(luck.near(10, 30)), why: 'the hunger' });
}

// There are fewer people, and all of the fields are still there.
// Rule: customs 17.
function better(food, luck, tell) {
  const { lands, sick, year } = food;
  for (const { region, why } of sick.after.filter((one) => one.year === year)) {
    const land = luck.pick(lands.filter((one) => one.region === region && one.ruler?.id));
    if (!land) continue;
    const { ambition, loyalty } = land.ruler;
    const gets = luck.happens((loyalty + 5) / (loyalty + ambition + 8));
    for (const one of lands) if (one.region === region && one.ruler) one.obeys = Math.min(9, Math.max(1, one.obeys + (gets ? 0.7 : -0.5) + (one === land ? (gets ? 1 : -1.5) : 0)));
    tell({ what: 'life after the disaster', land: land.name, who: land.ruler.id, region, gets, why });
  }
  sick.after = sick.after.filter((one) => one.year > year);
}

// Rule: customs 15.
export function sicknessYear(food, luck, tell) {
  const own = (part) => luck.at(food.year, part);
  small(food, own('small'), tell);
  if (food.year >= NOT_BEFORE) for (const region of ['Tranelle', 'Varagne', 'Neresol']) if (own(region).happens(GREAT)) sickness(food, region, own(`${region} is sick`), tell);
  better(food, own('better'), tell);
}
