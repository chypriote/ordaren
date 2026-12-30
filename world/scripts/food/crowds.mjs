// Decides what many people do together: a crowd at the gate, a rising that spreads, and whom they blame.
import { feel, follows, quarrel, revolt } from './hunger.mjs';
import { fullName } from '../people/people.mjs';
import { fresh } from '../shared/fresh.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const landOf = (lands, town) => lands.find(({ name }) => name === town);

const STANDS = 0.15, FAR_FROM_LOVE = 6, HARDER = 1;
// Sometimes the hungry take no weapons. The guards are people of the town, and the less it obeys, the more often they put their spears down.
// Rule: food 16.
export function stands(land, rising, luck) {
  if (!luck.happens(STANDS)) return rising;
  const down = luck.happens(more(10 - land.obeys, FAR_FROM_LOVE, 4));
  const dead = down ? 0 : Math.round(land.people * luck.near(0.002, 0.008));
  if (!down) land.obeys = Math.max(1, land.obeys - HARDER);
  return { ...rising, what: 'a crowd without weapons', how: down ? 'gives in' : 'beats them', dead };
}

const FOLLOWS = 0.8, ONE_DAY_OR_TWO = 600;
const RISINGS = ['rising', 'a crowd without weapons'];
// Hungry towns near a rising hear of it.
// Rule: food 17.
function spreads(food, lands, events, luck, tell, plain) {
  const done = new Set();
  for (const first of events.filter(({ what, how }) => what === 'rising' && how !== 'gives in')) {
    if (done.has(first.land)) continue;
    const towns = lands.filter((land) => land.name !== first.land && !done.has(land.name) && land.region === first.region && land.ruler && land.hungry
      && luck.at('follows', first.land, land.name).happens(FOLLOWS * less(km(first.land, land.name), ONE_DAY_OR_TWO) * less(land.obeys, 5)));
    if (!towns.length) continue;
    for (const land of towns) {
      done.add(land.name);
      follows(food, land, revolt(land, luck.at('how', land.name)), luck.at('seat', land.name), plain);
    }
    tell({ what: 'the villages follow', land: first.land, towns: towns.map(({ name }) => name) });
  }
}

const FACE = 0.05, SONG_LASTS = 8;
// The rulers hang the leaders of a rising in front of the town, and the dead have faces.
// Rule: food 18.
function deadLeaders(food, lands, events, luck, tell, plain) {
  food.martyrs = food.martyrs.filter(({ town, year }) => {
    const land = landOf(lands, town), years = food.year - year;
    if (!years) return true;
    if (!land?.ruler || years > SONG_LASTS) return false;
    const own = luck.at('face', town);
    if (!own.happens(FACE * less(land.obeys, 5))) return true;
    tell({ what: 'a dead leader', land: town, years });
    follows(food, land, revolt(land, own), own, plain);
    return false;
  });
  for (const { land, how } of events.filter(({ what }) => RISINGS.includes(what))) {
    if (how === 'beats them' && !food.martyrs.some(({ town }) => town === land)) food.martyrs.push({ town: land, year: food.year });
  }
}

const HARD = 0.06, SETTLED = 10, FORGOTTEN = 40, FEARS = 6;
// Who came by a rising fears the next one, and becomes as hard as the ruler before.
// Rule: food 19.
function newRulers(food, lands, events, luck, tell) {
  // A family without a name ends with the person.
  const familyOf = (land) => food.folk.all[land?.ruler?.id]?.family || land?.ruler?.id;
  food.upstarts = food.upstarts.filter(({ town, year, family }) => {
    const land = landOf(lands, town), years = food.year - year;
    if (years > FORGOTTEN || familyOf(land) !== family) return false;
    if (!luck.at('hard', town).happens(HARD * more(years, SETTLED) * less(land.ruler.loyalty, FEARS) * fresh(food, 'the new rulers become hard', town))) return true;
    land.obeys = Math.max(1, land.obeys - 2);
    tell({ what: 'the new rulers become hard', land: town, years, who: land.ruler.id });
    return false;
  });
  for (const { land: town, how, next } of events.filter(({ what }) => RISINGS.includes(what))) {
    const family = how === 'falls' && next && familyOf(landOf(lands, town));
    if (family) food.upstarts.push({ town, year: food.year, family });
  }
}

const BLAME = 0.03, NO_TRUST = 5, DRIVEN_OUT = 0.6, HUNGRY_ENOUGH = 0.2;
// The town from which the strangers come: the one with the largest quarrel.
const hated = (food, lands, town) => lands.filter((other) => other.name !== town && other.ruler && quarrel(food, town, other.name) > 0)
  .sort((one, two) => quarrel(food, town, two.name) - quarrel(food, town, one.name))[0]?.name;
// Who is to blame, and where: after a great sickness, a hard hunger or a lost war.
const troubles = (food, lands, event) => {
  if (event.what === 'a great sickness') return lands.filter(({ region, name }) => region === event.region && name !== event.other).map(({ name }) => ({ town: name, from: event.other, why: 'the sickness' }));
  if (event.what === 'hunger' && event.miss >= HUNGRY_ENOUGH) return [{ town: event.land, from: hated(food, lands, event.land), why: 'the hunger' }];
  if (event.what === 'attack' && !event.won) return [{ town: event.who, from: hated(food, lands, event.who), why: 'the war' }];
  return [];
};
// Neighbors drive out or kill those who are different.
// Rule: food 20.
function blame(food, lands, events, luck, tell) {
  const done = new Set();
  for (const { town, from, why } of events.flatMap((event) => troubles(food, lands, event))) {
    const land = landOf(lands, town), there = from && landOf(lands, from);
    if (done.has(town) || !land?.ruler || !there) continue;
    const own = luck.at('blame', town);
    if (!own.happens(BLAME * less(land.trust, NO_TRUST) * (11 - land.ruler.loyalty) / 6 * fresh(food, 'somebody is blamed', town))) continue;
    done.add(town);
    const many = Math.ceil(land.people * own.near(0.002, 0.01)), leave = own.happens(DRIVEN_OUT);
    land.people -= many;
    if (leave) there.people += many;
    land.trust = Math.max(1, land.trust - 0.5);
    feel(food, town, from, 1.5);
    tell({ what: 'somebody is blamed', land: town, other: from, region: land.region, why, many, leave, ruler: fullName(land.ruler) });
  }
}

// "plain" tells a rising, which has its names already.
export function crowdsYear(food, lands, events, luck, tell, plain) {
  const now = [...events];
  blame(food, lands, now, luck, tell);
  spreads(food, lands, now, luck, tell, plain);
  // Once in a year.
  if (food.half !== 1) return;
  deadLeaders(food, lands, events, luck, tell, plain);
  newRulers(food, lands, events, luck, tell);
}
