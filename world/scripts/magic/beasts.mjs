// Decides when a huge beast walks, what it destroys, and who fights it: wiki/magic/how-magic-builds-up.md and how-the-beasts-fight.md
// Only Issurit and Ur are near enough to come for a stack. Domurdom walks from volcano to volcano and needs no stack.
import { kilometers, positionOf } from '../../../names/regions.mjs';
import { army, march } from '../war/army.mjs';
import { side } from '../orders/knights.mjs';
import { lies } from '../orders/lost.mjs';
import { CITIES } from '../shared/lists.mjs';
import { isAlive, newPerson } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { dies } from '../people/seats.mjs';
import { bearersOf, end, leaderOf, marchOf, seatOfOrder, strongholds } from '../orders/splits.mjs';
import { today } from '../towns/state.mjs';

const at = (place) => PLACE[place] ? { longitude: PLACE[place].x, latitude: PLACE[place].y } : positionOf(place);
export const far = (one, two) => kilometers(at(one), at(two));
const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);

const GRASSAUT = 'Grassaut', SELLS_THE_STONES = '537';
// On the first day, 120 years have passed since the last walk of Domurdom.
export const firstBeasts = () => ({
  live: { Issurit: { near: 'Torlamp', km: 90, hides: 0 }, Ur: { near: GRASSAUT, km: null, hides: 0 } },
  walks: null, drum: -119, soil: [], limbs: [], salt: true, ruins: [],
});

// One stone smells 10 m far, and a beast starts to walk at half of the distance.
const SMELLS = 0.01, WALKS = 0.5;
// Rule: magic 13.
export const reaches = (stones) => stones * SMELLS * WALKS;

// The stones of each stack, and the magic that stays in the ground.
function stacks(food) {
  const { orders, magic } = food;
  const all = { ...magic.ground };
  for (const { name, white } of Object.values(orders.all)) { const place = seatOfOrder(food, name); all[place] = (all[place] ?? 0) + white; }
  return all;
}

// The hidden town clears its ground with salt. Most of it comes through one person. In a very rare case, nobody follows this person,
// the two hidden paths bring too little, and the old magic in the ground smells again.
const NOBODY_FOLLOWS = 0.004, NEW_SALT = 0.04, OLD_MAGIC = 4000, EACH_YEAR = 800;
// Rule: magic 16.
function salt(food, luck) {
  const { beasts, folk, magic } = food;
  if (beasts.salt === true && !isAlive(folk.all[SELLS_THE_STONES])) beasts.salt = luck.happens(NOBODY_FOLLOWS) ? 'none' : 'another';
  if (beasts.salt !== 'none') return;
  magic.ground[GRASSAUT] = (magic.ground[GRASSAUT] ?? OLD_MAGIC) + EACH_YEAR;
  if (luck.happens(NEW_SALT)) { beasts.salt = 'another'; delete magic.ground[GRASSAUT]; }
}

const WANDERS = 0.02;
// Ur follows bells, battles and markets, so nobody can say where it is next.
function wanders(food, luck) {
  const { Ur } = food.beasts.live;
  if (!Ur) return;
  Ur.km ??= luck.near(60, 260);
  if (!luck.happens(WANDERS)) return;
  const edge = Object.keys(food.orders.all).map((name) => seatOfOrder(food, name)).filter((place) => PLACE[place].x < 0);
  Object.assign(Ur, { near: luck.pick([...edge, GRASSAUT]), km: luck.near(20, 160) });
}

const LONG = [3, 9], HIDES = [20, 60];
// Rule: magic 17.
export function comes(food, name, place, luck, tell) {
  const { orders, folk, beasts, magic, year } = food;
  const beast = beasts.live[name];
  const order = Object.values(orders.all).find((one) => seatOfOrder(food, one.name) === place);
  const stones = Math.round(stacks(food)[place] ?? 0);
  const about = { what: 'a beast walks', beast: name, land: order?.name ?? place, place, stones, who: order && leaderOf(food, order.name)?.id, back: Boolean(beast.lost) };
  Object.assign(beast, { near: place, km: 0 });
  delete magic.ground[place];
  beasts.walks = { beast: name, place, since: year, until: year + Math.round(luck.near(...LONG)), stops: 0 };
  if (!order) {
    if (place === GRASSAUT) beasts.salt = 'gone';
    // The people of the hidden town leave with their books. Nobody is ready for that.
    for (const town of ['Permol', 'Luscet', 'Fincrev']) for (let i = 0; i < 2; i++) newPerson(folk, luck, { home: town, group: 'Wizards', is: 'wizard', years: Math.round(luck.near(18, 45)) });
    return tell(about);
  }
  // The news comes before the beast. The old rule says: bury the swords and let it pass. Nobody knows anymore why.
  const leader = leaderOf(food, order.name);
  const fights = isAlive(leader) && luck.happens(0.08 * leader.courage);
  const lost = fights && fight(food, name, [side(food, order.name, { farmers: true, walls: 0 })], luck);
  if (!fights) order.knights *= 0.95;
  order.white = 0;
  order.fame *= 0.5;
  tell({ ...about, fights, limb: Boolean(lost?.limb), dead: lost ? lost.dead : 0 });
  for (const one of lost?.swords ?? []) lies(food, one, place, luck.at('sword', one.id), tell, name);
  if (lost?.limb) goes(food, name, place, luck);
  leaves(food, order, place, luck, tell);
}

// The order needs a new home. If it has none, it ends.
function leaves(food, order, place, luck, tell) {
  const { folk, beasts } = food;
  order.posts = order.posts.filter((post) => post !== place);
  beasts.ruins.push(place);
  // An outpost in the crevices is too small, so it is only the last choice.
  const [next] = order.posts.toSorted((one, two) => strongholds.includes(two) - strongholds.includes(one) || far(place, one) - far(place, two));
  const about = { land: order.name, place, who: leaderOf(food, order.name)?.id };
  if (!next) {
    end(food, order, luck);
    return tell({ what: 'an order without a home', ...about });
  }
  const seat = folk.seats.find(({ title }) => title === `Leader of ${order.name}`);
  folk.seats = folk.seats.filter((one) => one === seat || !(one.order && one.land === order.name && one.place === next));
  seat.place = next;
  tell({ what: 'an order without a home', ...about, to: next });
}

// Most people near a beast die in a few seconds. It loses a limb only when very many come, and when some of them can make it weak.
const EVERYBODY = 9000, KILLS = [0.25, 0.7], FEW = 2.5;
// Rule: magic 19.
function fight(food, name, sides, luck) {
  const { folk, orders } = food;
  const many = sum(sides, ({ fighters }) => sum(Object.values(fighters), (n) => n));
  const bearers = sides.flatMap((one) => one.bearers).filter(({ id }) => id);
  const limb = luck.happens(Math.min(0.9, (many / EVERYBODY) * (0.6 + bearers.length / 40)));
  const part = luck.near(...KILLS) * (limb ? 0.8 : 1);
  for (const { name: who, fighters } of sides) {
    const order = orders.all[who];
    if (order) { order.knights *= 1 - part; order.foot = Math.round(order.foot * (1 - part)); continue; }
    const land = food.lands.find((one) => one.name === who);
    if (land) land.people -= Math.round(sum(Object.values(fighters), (n) => n) * part);
  }
  // It goes to the living swords first. The sword lies where its knight fell.
  const swords = [];
  for (const { id } of bearers) {
    const one = folk.all[id];
    // The last two of an order hold their swords back.
    const others = bearersOf(food, one.order).length;
    if (!isAlive(one) || others < 2 || !luck.happens(part * more(others, FEW, 8))) continue;
    swords.push(one);
    dies(folk, one, 'a huge beast');
  }
  return { limb, swords, dead: Math.round(many * part) };
}

// The limb lies where it fell, and the beast hides.
function goes(food, name, place, luck) {
  const { beasts, year } = food;
  const beast = beasts.live[name];
  beasts.limbs.push({ beast: name, place, year });
  Object.assign(beast, { hides: year + Math.round(luck.near(...HIDES)), lost: (beast.lost ?? 0) + 1, km: luck.near(60, 200) });
  beasts.walks = null;
}

// After each time, fewer people want to try it again.
const HUNTS = 0.3, TRIES = 2.5, ONLY_ONE = 0.15, NEAR = 3000;
// Rule: magic 18.
function damage(food, luck, tell) {
  const { beasts, orders, lands, magic, year } = food;
  const { walks } = beasts;
  const { beast, place, since } = walks;
  if (since === year) return hurts(food, place, luck);
  const about = { beast, place, years: year - since };
  if (luck.happens(HUNTS * less(walks.stops, TRIES))) {
    walks.stops++;
    const names = Object.keys(orders.all).filter((name) => luck.happens(0.75 * less(far(seatOfOrder(food, name), place), NEAR, 8)));
    const lords = luck.happens(ONLY_ONE) ? [] : lands.filter(({ ruler, buys, name }) => ruler?.id && buys && PLACE[name].t !== 'stilt' && luck.happens(0.05 * ruler.courage * less(far(name, place), NEAR, 8))).map(({ name }) => name);
    const km = (one) => way(one, place)?.km ?? NEAR;
    const sides = [...names.map((name) => side(food, name, { share: 0.6, km: Math.min(NEAR, km(seatOfOrder(food, name))) })), ...lords.map((name) => army(name, km(name), today(food)))];
    if (sides.length) {
      const armies = [...marchOf(food, place, ...names), ...march(place, ...lords)];
      const { limb, dead, swords } = fight(food, beast, sides, luck);
      // One ultimate of each element, and the knights do not let it rest.
      const dies = limb && magic.art?.flows === 5 && names.includes(magic.art.order);
      tell({ what: 'people fight a beast', armies, land: names[0] ?? lords[0], members: names, lords, limb, dead, dies, art: dies ? magic.art.order : null, ...about });
      for (const one of swords) lies(food, one, place, luck.at('sword', one.id), tell, beast);
      if (dies) { delete beasts.live[beast]; beasts.walks = null; return; }
      if (limb) return goes(food, beast, place, luck);
    }
  }
  if (year >= walks.until) {
    tell({ what: 'a beast goes back', land: place, ...about });
    Object.assign(beasts.live[beast], { near: place, km: luck.near(90, 250) });
    beasts.walks = null;
    return;
  }
  hurts(food, place, luck);
}

// No caravan goes near it, and the others walk a longer way.
const AFRAID = 700;
function hurts(food, place, luck) {
  for (const part of food.roads) if (!part.house && luck.at(food.year, 'stays away', part.id).happens(less(Math.min(far(part.from, place), far(part.to, place)), AFRAID, 8))) part.brokenUntil = Math.max(part.brokenUntil, food.year + 1);
  food.passes *= 0.8;
}

// Each year, a beast that is awake smells how much magic is near.
// Rule: magic 14.
function smells(food, luck, tell) {
  const { beasts, year } = food;
  const all = stacks(food);
  for (const [name, { near, km, hides }] of Object.entries(beasts.live)) {
    if (beasts.walks || year < hides || km === null) continue;
    const [first] = Object.keys(all).filter((place) => reaches(all[place]) * (food.preset?.beast_smell ?? 1) > (place === near ? km : far(near, place) + km)).sort((one, two) => all[two] - all[one]);
    if (first) comes(food, name, first, luck, tell);
  }
}

// Domurdom wakes about once in a hundred years and walks to a different volcano.
const NOT_BEFORE = 10, WAKES = 3 / 100, RESTS = 100, NEW_SOIL = 50;
const NEXT_TO_LAVA = CITIES.Neresol;
// Rule: magic 20.
export function drum(food, luck, tell) {
  const { beasts, lands, roads, year } = food;
  if (year === beasts.drum + NEW_SOIL && beasts.soil.length) {
    // Old lava becomes good soil, and the grandchildren come back.
    for (const { town, part } of beasts.soil) lands.find(({ name }) => name === town).fields *= part;
    tell({ what: 'new soil', land: beasts.soil[0].town, towns: beasts.soil.map(({ town }) => town) });
    beasts.soil = [];
  }
  if (year < NOT_BEFORE || !luck.happens(WAKES * more(year - beasts.drum, RESTS, 12))) return;
  const from = luck.pick(NEXT_TO_LAVA);
  const to = luck.pick(NEXT_TO_LAVA.filter((town) => town !== from), (town) => 1 / far(from, town));
  const between = NEXT_TO_LAVA.filter((town) => town !== from && town !== to && far(from, town) + far(town, to) < 1.25 * far(from, to));
  let dead = 0;
  for (const town of [from, to, ...between]) {
    const land = lands.find(({ name }) => name === town);
    const part = luck.near(0.02, 0.09);
    dead += land.people * part;
    land.people *= 1 - part;
    const covered = luck.near(0.08, 0.3);
    land.fields *= 1 - covered;
    land.store *= luck.near(0.4, 0.8);
    land.obeys = Math.max(1, land.obeys - 1);
    beasts.soil.push({ town, part: (1 + covered * 0.3) / (1 - covered) });
  }
  const broken = roads.filter(({ group }) => group === 'volcanoes').filter((part, i) => i === 0 || luck.happens(0.5));
  for (const part of broken) part.brokenUntil = year + Math.round(luck.near(2, 7));
  beasts.drum = year;
  food.sick.after.push({ region: 'Neresol', year: year + Math.round(luck.at('after the lava').near(10, 25)), why: 'the lava' });
  tell({ what: 'the Tremor walks', land: from, other: to, between, dead: Math.round(dead), roads: [...new Set(broken.map(({ road }) => road))] });
}

export function beastsYear(food, luck, tell) {
  const own = (part) => luck.at(food.year, part);
  salt(food, own('salt'));
  wanders(food, own('Domurdom'));
  drum(food, own('shaking'), tell);
  if (food.beasts.walks) damage(food, own('damage'), tell);
  smells(food, own('stacks'), tell);
}
