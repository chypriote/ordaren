// Decides where people who walk found a new town, what the new town eats, which lord takes or destroys it, and what becomes of a ruin.
import { landIn } from '../shared/lists.mjs';
import { readFileSync } from 'node:fs';
import { kilometers } from '../../../names/regions.mjs';
import { feel, goal } from '../food/hunger.mjs';
import { grain } from '../food/harvest.mjs';
import { BANDITS, BIRTHS, DEATHS, DIE, EATS, LEAVE } from '../food/village.mjs';
import { newPerson, wantsMore } from '../people/people.mjs';
import { PLACE, PLACES, way } from '../shared/roads.mjs';
import { less, more } from '../shared/scales.mjs';
import { carry } from '../trade/chest.mjs';

// The free spots of the globe. globe/town_spots.py makes the list.
export const SPOTS = JSON.parse(readFileSync(new URL('./spots.json', import.meta.url), 'utf8'))
  .map(([x, y, score, water, road, path]) => ({ x, y, score, water, road, path }));
export const firstPlaces = () => ({ towns: [], ruins: [] });

const at = ({ x, y }) => ({ longitude: x, latitude: y });
const same = (one, two) => one.x === two.x && one.y === two.y;
const landOf = ({ lands }, town) => landIn(lands, town);
// The km from a place to a spot: along the roads, and then on the new path to the nearest road.
// Rule: places 5.
export const reach = (spot, from) => way(from, spot.road).km + spot.path;

// How many people walk, and why. "at" is the town where they are now.
const CROWDED = 1.05;
export function walks({ lands }, events, half) {
  const found = [];
  for (const one of events) {
    if (one.what === 'hunger' && one.to) found.push({ from: one.land, at: one.to, size: one.leave - one.bandits, why: 'no gate' });
    if (one.what === 'a town walks away') found.push({ from: one.other, at: one.land, size: one.went - one.dead, why: 'a town walks' });
    if (one.what === 'strangers stay one winter' && one.end === 'leave') found.push({ from: one.other, at: one.other, size: one.many, why: 'sent away' });
    // Rule: moves 5.
    if (one.what === 'people move') found.push({ from: one.land, at: one.other, size: one.people, why: 'a better life' });
    if (one.what === 'somebody is blamed' && one.leave) found.push({ from: one.land, at: one.other, size: one.many, why: 'driven out' });
  }
  // Younger children get no land where there are more people than before.
  if (half === 1) for (const { name, people, atFirst, ruler } of lands) if (ruler && people > atFirst * CROWDED) found.push({ from: name, at: name, size: Math.round(people - atFirst * CROWDED), why: 'no land' });
  return found.filter((walk) => PLACE[walk.from] && PLACE[walk.at]);
}

const FOUND = { 'no gate': 0.006, 'a town walks': 0.03, 'sent away': 0.015, 'driven out': 0.015, 'no land': 0.0012, 'a better life': 0.002 };
// Only many who move at one time start a new town.
const MANY_MOVE = 400;
const LARGE = 500, FEWEST = 150, MOST_OF_A_TOWN = 0.2;
const REACH = 1500, NEAR = 400, CLEARED = 10, FOR_A_VILLAGE = 500, ROOM = 600;
// Who hates a new town, and how much. A lord who is very near hates it much more.
const THEFT = 9, VERY_NEAR = 300, LEAST_HATE = 0.5;

// The free spots and the ruins that people can reach from a town, and how much they want each one.
// Rules: places 2, places 8.
export function choices(places, from) {
  const taken = (spot) => places.towns.some((town) => same(town.spot, spot));
  const spots = SPOTS.filter((spot) => !places.ruins.some((ruin) => same(ruin.spot, spot)));
  return [...spots, ...places.ruins.map((ruin) => ({ ...ruin.spot, ruin }))]
    .filter((spot) => !taken(spot) && kilometers(at(spot), at(PLACE[from])) < REACH)
    .map((spot) => {
      const km = reach(spot, from);
      return { spot, km, want: km < REACH ? spot.score * less(km, NEAR, 2) * (spot.ruin ? CLEARED : 1) : 0 };
    }).filter(({ want }) => want > 0);
}

// One walk can end in a new town.
// Rules: places 1, places 3, places 4.
export function found(food, walk, luck, tell) {
  const there = landOf(food, walk.at), own = luck.at('found', walk.from, walk.at, walk.why);
  if (!there?.ruler || walk.size < FEWEST) return;
  const courage = Math.round(own.near(2, 10));
  // A closed gate sends people on.
  const gate = walk.why === 'no gate' ? (11 - (there.welcome ?? 5)) / 6 : 1;
  if (!own.happens(FOUND[walk.why] * more(walk.size, LARGE, 2) * (courage / 5) ** 2 * gate * (walk.why === 'a better life' ? more(walk.size, MANY_MOVE, 8) : 1))) return;
  const free = choices(food.places, walk.at);
  if (!free.length) return;
  const { spot: { ruin, ...spot }, km } = own.pick(free, ({ want }) => want);
  const people = Math.round(Math.min(walk.size, there.people * MOST_OF_A_TOWN));
  there.people -= people;
  if (ruin) food.places.ruins.splice(food.places.ruins.indexOf(ruin), 1);
  const head = newPerson(food.folk, own, { home: walk.from, group: 'the walkers', years: Math.round(own.near(25, 45)), courage, family: '' });
  let name = ruin?.name ?? `the town from ${walk.from}${spot.road === walk.from ? '' : ` near ${spot.road}`}`;
  // A line of the chronicle has one number at most, so the name has none.
  const taken = (one) => [...food.places.towns, ...food.places.ruins].some((town) => town.name === one);
  if (!ruin) for (const next of ['new', 'second', 'third', 'young', 'far']) if (taken(name)) name = name.replace(/^the (\w+ )?town/, `the ${next} town`);
  const hate = Object.fromEntries(food.lands.filter((land) => land.ruler?.id && PLACE[land.name])
    .map((land) => [land.name, +(THEFT * less(reach(spot, land.name), VERY_NEAR, 2)).toFixed(3)]).filter(([, much]) => much > LEAST_HATE));
  const villages = Math.max(1, Math.round(people / FOR_A_VILLAGE));
  // The first year, they eat what they brought. There is no store after it.
  food.places.towns.push({ name, spot, from: walk.from, region: there.region, founded: food.year, people, villages, head: head.id, store: people * EATS / 4, hate, lord: null });
  tell({ what: 'a new town', land: walk.from, name, who: head.id, why: walk.why, people, villages, km: Math.round(km), again: Boolean(ruin) });
}

function ruined(food, town) {
  food.places.towns.splice(food.places.towns.indexOf(town), 1);
  food.places.ruins.push({ name: town.name, spot: town.spot, year: food.year });
}
// The people of a town that is gone walk to a town with grain and open gates.
function flees(food, town, people, luck) {
  const to = goal({ name: town.from }, food.lands, luck.at('flees', town.name));
  // The town that they came from can be gone too. Then they stay in the nearest one.
  const far = ({ name }) => (PLACE[name] ? way(town.from, name).km : Infinity);
  const there = landOf(food, to && to !== 'Nocant' ? to : town.from) ?? food.lands.reduce((best, land) => (far(land) < far(best) ? land : best));
  there.people += people;
  return there;
}

const ENOUGH = 1.05, ROTS = 0.01, KEEPS = 0.2, SMALL = 0.03, GROWS = (BIRTHS - DEATHS) / 1000;
const VERY_BAD = 0.25, TOO_FEW = 100;
// Half a year of each new town. Nobody sends it grain.
// Rule: places 3.
export function placesEat(food, sky, luck, tell) {
  for (const town of [...food.places.towns]) {
    const eats = town.people * EATS / 2;
    // The fields of a spot feed only so many people.
    const fields = Math.min(town.people, ROOM * town.spot.score) * EATS * ENOUGH;
    const store = town.store * (1 - ROTS) + grain({ fields }, sky.of(town.region, town.name)) / 2 - eats;
    const miss = Math.min(0.6, Math.max(0, -store) / eats);
    town.store = Math.min(town.people * EATS * KEEPS, Math.max(0, store));
    if (miss < SMALL) { town.people *= 1 + GROWS / 2; continue; }
    const dead = town.people * miss * DIE / 2;
    let leave = town.people * miss * LEAVE / 2;
    town.people -= dead + leave;
    const ends = town.people < TOO_FEW || luck.at('ends', town.name).happens(more(miss, VERY_BAD, 6) / 2);
    if (ends) leave += town.people;
    const bandits = leave * BANDITS;
    food.bandits[town.region] += bandits;
    flees(food, town, leave - bandits, luck);
    if (ends) ruined(food, town);
    tell({ what: 'hunger in a new town', name: town.name, dead, bandits, ends });
  }
}

const ACTS = 0.25, HATES_ENOUGH = 5, DESTROYS = 0.6, LAW = 5, TIRED = 2;
const OLD_TOWN = 0.002, BESIDE = 300, GREAT = 8, NEAR_RULER = 400, HATES_THE_DESTROYER = 2;
const ON_WATER = 5, BREAKS = 0.5, DROWN = [0.002, 0.01];
const free = (food, land) => land?.ruler?.id && !land.hungry && !land.holder && !(food.year < land.tired);

// The other rulers near a destroyed town hate the one who did it.
function hated(food, lord, spot) {
  for (const land of food.lands) if (land !== lord && land.ruler?.id && PLACE[land.name] && kilometers(at(spot), at(PLACE[land.name])) < NEAR_RULER) feel(food, land.name, lord.name, HATES_THE_DESTROYER);
}

// A lord takes or destroys a new town. The people of a town on the water can drown the army with their own town.
// Rules: places 4, places 6, places 7.
export function claim(food, town, lord, luck, tell) {
  const hate = town.hate[lord.name], { loyalty } = lord.ruler;
  // More often with a great hate, much ambition and little loyalty.
  const destroys = luck.happens(DESTROYS * more(hate, GREAT, 6) * wantsMore(lord.ruler) * (11 - loyalty) / LAW);
  if (!destroys && town.lord === lord.name) return;
  if (town.spot.water <= ON_WATER && luck.happens(BREAKS * more(hate, HATES_ENOUGH, 6))) {
    const dead = Math.round(lord.people * luck.near(...DROWN));
    lord.people -= dead;
    lord.tired = food.year + TIRED;
    flees(food, town, town.people, luck);
    ruined(food, town);
    tell({ what: 'people destroy their own town', land: lord.name, who: lord.ruler.id, name: town.name, dead });
  } else if (destroys) {
    flees(food, town, town.people, luck);
    ruined(food, town);
    hated(food, lord, town.spot);
    tell({ what: 'a ruler destroys a town', land: lord.name, who: lord.ruler.id, name: town.name });
  } else {
    town.lord = lord.name;
    tell({ what: 'a lord takes a new town', land: lord.name, who: lord.ruler.id, name: town.name });
  }
}

// Nothing is left of a town on the globe: its people walk away, and nobody rules it, protects it or keeps its word.
function leaves(food, name, lord, luck) {
  const land = landOf(food, name);
  if (!land) return;
  food.lands.splice(food.lands.indexOf(land), 1);
  carry(land, flees(food, { name, from: lord.name }, land.people, luck), land.people);
  for (const one of food.lands) for (const what of ['holder', 'protector']) if (one[what] === name) one[what] = null;
  food.pacts = food.pacts.filter(({ towns, against }) => !towns.includes(name) && against !== name);
  food.folk.seats = food.folk.seats.filter((seat) => seat.land !== name);
  delete food.kings[name];
  for (const realm of Object.values(food.kings)) if (realm.plan && (realm.plan.town === name || name in realm.plan.need)) delete realm.plan;
  for (const what of ['shares', 'rules', 'cults']) delete food.faith[what][name];
  food.lies = food.lies.filter(({ by, towns }) => ![by, ...towns].includes(name));
  food.peaces = food.peaces.filter(({ towns }) => !towns.includes(name));
}

// The towns of the globe with the tier "town". A city and a great city are never destroyed.
const OLD_TOWNS = PLACES.filter(({ k }) => k === 'Town');
// Rule: places 6.
export function oldTown(food, lord, luck, tell) {
  const gone = new Set(food.places.ruins.map(({ name }) => name));
  const [near] = OLD_TOWNS.filter(({ n }) => !gone.has(n)).map((town) => ({ town, km: kilometers(at(town), at(PLACE[lord.name])) }))
    .filter(({ km }) => km < BESIDE).sort((one, two) => one.km - two.km);
  if (!near) return;
  const { n, x, y } = near.town;
  food.places.ruins.push({ name: n, spot: { x, y, score: 5, water: ON_WATER, road: n, path: 0 }, year: food.year });
  leaves(food, n, lord, luck);
  hated(food, lord, near.town);
  tell({ what: 'a ruler destroys a town', land: lord.name, who: lord.ruler.id, name: n });
}

export function placesYear(food, events, luck, tell) {
  for (const walk of walks(food, events, food.half)) found(food, walk, luck, tell);
  if (food.half !== 1) return;
  for (const town of [...food.places.towns]) {
    for (const [name, hate] of Object.entries(town.hate)) {
      const lord = landOf(food, name), own = luck.at('claim', town.name, name);
      if (!free(food, lord) || food.year === town.founded || !own.happens(ACTS * more(hate, HATES_ENOUGH) * wantsMore(lord.ruler))) continue;
      claim(food, town, lord, own, tell);
      break;
    }
  }
  for (const lord of [...food.lands]) {
    const own = luck.at('old town', lord.name);
    if (free(food, lord) && PLACE[lord.name] && food.lands.includes(lord) && own.happens(OLD_TOWN * wantsMore(lord.ruler) * less(lord.ruler.loyalty, LAW, 6))) oldTown(food, lord, own, tell);
  }
}
