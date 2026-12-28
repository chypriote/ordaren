// Decides when a strong ruler, who rules two towns or more, drives the knights out of the passes near the own towns and takes the toll.
// It lasts until the ruler dies or gives in, or until the soldiers go home.
import { army, join, march } from '../war/army.mjs';
import { marchOf } from './splits.mjs';
import { compare } from '../war/battle.mjs';
import { feel } from '../food/hunger.mjs';
import { fights, side } from './knights.mjs';
import { fullName, isAlive, wantsMore } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { emptyPart } from './tolls.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const NOT_BEFORE = 12, WANTS = 0.05, NEXT = 0.25, NEAR = 1700, DARES = 0.8;
const GOES_HOME = 0.05, CLOSE_ALL_ROADS = 0.4;

// The towns of each ruler, with those that were taken by force.
export function realms(lands) {
  const all = new Map();
  for (const land of lands) {
    const lord = land.holder ? lands.find(({ name }) => name === land.holder) : land;
    if (lord?.ruler?.id && ['Tranelle', 'Varagne'].includes(lord.region)) all.set(lord.ruler.id, [...(all.get(lord.ruler.id) ?? []), land.name]);
  }
  return [...all].map(([who, towns]) => ({ who, towns })).filter(({ towns }) => towns.length > 1);
}

// Rule: orders 22.
function takesPass(food, { who, towns }, luck, tell) {
  const { roads, orders, folk } = food;
  const far = (part) => Math.min(...towns.flatMap((town) => [km(town, part.from), km(town, part.to)]));
  const aims = roads.filter((part) => !part.house && !part.king && emptyPart(part) < 1 && Object.keys(part.holds).every((name) => !orders.league?.members.includes(name)));
  if (!aims.length) return;
  const goes = (one) => less(far(one), NEAR, 8) * (1 - emptyPart(one));
  const part = luck.pick(aims, (one) => goes(one) * (one.grain + one.other + 1));
  if (!luck.happens(goes(part))) return;
  const ruler = folk.all[who];
  const comes = { ...join(towns[0], towns.map((town) => army(town, Math.min(km(town, part.from), km(town, part.to))))), leader: ruler };
  const order = Object.keys(part.holds).sort((one, two) => part.holds[two] - part.holds[one])[0];
  // The knights stand in a narrow place, but only a part of them is there.
  const waits = side(food, order, { share: 0.5, km: Math.min(2000, km(orders.all[order].posts[0], part.from)), walls: 6 });
  if (!luck.happens(more(compare(comes, waits), DARES, 10))) return;
  const armies = [...march(part.from, ...towns), ...marchOf(food, part.from, order)];
  const { won, dead } = fights(food, comes, waits, luck);
  for (const name of Object.keys(part.holds)) feel(food, towns[0], name, 3);
  const names = Object.keys(part.holds);
  if (won) Object.assign(part, { king: who, ruler: fullName(ruler), holds: {}, toll: 0.5 });
  if (won && !orders.closed && !orders.league && luck.happens(CLOSE_ALL_ROADS)) orders.closed = { land: towns[0], who, since: food.year };
  tell({ what: 'a ruler takes a pass', armies, land: towns[0], towns, who, orders: names, road: part.name ?? part.road, from: part.from, to: part.to, won, dead: dead[towns[0]] + dead[order], closed: orders.closed?.who === who });
}

function givesBack(parts, why, tell) {
  tell({ what: 'the pass is free', roads: parts.map((part) => part.name ?? part.road), ruler: parts[0].ruler, why });
  for (const part of parts) Object.assign(part, { king: null, toll: 1 });
}

export function passes(food, luck, tell) {
  const { roads, lands, folk, year } = food;
  for (const [king, parts] of Object.entries(Object.groupBy(roads.filter((part) => part.king), (part) => part.king))) {
    const why = !isAlive(folk.all[king]) ? 'dead' : folk.all[king].fled ? 'fled' : luck.happens(GOES_HOME) ? 'coins' : null;
    if (why) givesBack(parts, why, tell);
  }
  if (year < NOT_BEFORE) return;
  for (const realm of realms(lands)) {
    const { ambition, courage } = folk.all[realm.who];
    const has = roads.some(({ king }) => king === realm.who);
    if (luck.happens(has ? NEXT * (ambition / 10) : WANTS * wantsMore(folk.all[realm.who]) * courage / 5)) takesPass(food, realm, luck, tell);
  }
}
