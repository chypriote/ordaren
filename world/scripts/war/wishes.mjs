// Decides when a ruler starts a war without a new cause: an old feud before death, or many good years.
import { aimFor, feel, fightFor, quarrel } from '../food/hunger.mjs';
import { age, isAlive } from '../people/people.mjs';
import { fresh } from '../shared/fresh.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const OLD = 0.1, AGE = 62, FEUD = 5, FEAST = 0.02, CALM = 40, FULL = 0.9, NEAR = 600;

// The villages between the two towns are what the ruler wants.
const wants = (food, lands, who, land, luck) => fightFor(food, lands, who, land, aimFor(lands, who, land, luck) ?? { town: land.name, villages: true, km: Math.round(km(who.name, land.name) / 2), hate: quarrel(food, who.name, land.name) }, luck);

const free = (food, land) => land.ruler?.id && !land.holder && !land.hungry && food.year >= (land.tired ?? 0);

// An old and ambitious ruler wants to end a feud before death, and takes land from the rival. Each ruler does it once.
// Rule: war 39.
function oldFeud(food, lands, luck, tell) {
  const fights = [];
  for (const land of lands) {
    if (!free(food, land)) continue;
    const ruler = food.folk.all[land.ruler.id], own = luck.at('feud', land.name);
    if (!isAlive(ruler) || ruler.settled) continue;
    const rivals = lands.filter((one) => one !== land && one.ruler?.id && !one.holder && one.ruler !== land.ruler && km(land.name, one.name) <= NEAR);
    const rival = rivals.sort((a, b) => quarrel(food, land.name, b.name) - quarrel(food, land.name, a.name))[0];
    if (!rival || !own.happens(OLD * more(age(food.folk, ruler), AGE, 10) * more(quarrel(food, land.name, rival.name), FEUD, 6) * land.ruler.ambition / 10 * fresh(food, 'an old ruler settles a feud', land.name))) continue;
    ruler.settled = food.year;
    const attack = wants(food, lands, land, rival, own);
    if (!attack) continue;
    tell({ what: 'an old ruler settles a feud', land: land.name, other: rival.name, who: land.ruler.id });
    fights.push({ ...attack, wish: 'an old ruler settles a feud' });
  }
  return fights;
}

// After many good years, the grandchildren have no land, and they look at the neighbor.
// Rule: war 40.
function goodYears(food, lands, luck, tell) {
  const fights = [];
  for (const land of lands) {
    if (land.hungry || food.year < (land.tired ?? 0) || !land.ruler) land.troubled = food.year;
    if (!free(food, land)) continue;
    const own = luck.at('good years', land.name);
    if (!own.happens(FEAST * more(food.year - (land.troubled ?? 0), CALM, 6) * more(land.store / land.full, FULL, 8) * land.ruler.ambition / 10 * fresh(food, 'a feast starts a war', land.name))) continue;
    const near = lands.filter((one) => one !== land && one.ruler && !one.holder && one.ruler !== land.ruler).sort((a, b) => km(land.name, a.name) - km(land.name, b.name))[0];
    if (!near || km(land.name, near.name) > NEAR) continue;
    feel(food, land.name, near.name, 2);
    const attack = wants(food, lands, land, near, own);
    if (!attack) continue;
    land.troubled = food.year;
    tell({ what: 'a feast starts a war', land: land.name, other: near.name });
    fights.push({ ...attack, wish: 'a feast starts a war' });
  }
  return fights;
}

// Once in a year. Gives the fights.
export const wishes = (food, lands, luck, tell) => [...oldFeud(food, lands, luck.at('old'), tell), ...goodYears(food, lands, luck.at('calm'), tell)];
