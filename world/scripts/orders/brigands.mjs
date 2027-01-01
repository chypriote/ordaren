// Decides what happens in a stronghold that no order holds anymore. Brigands move in, rob the villages around it for years,
// and a chief with enough fighters tries to take a whole town. Or an order drives them out.
import { army } from '../war/army.mjs';
import { newName } from '../companies/companies.mjs';
import { battle, compare } from '../war/battle.mjs';
import { fights, side } from './knights.mjs';
import { less, more } from '../shared/scales.mjs';
import { firstDay } from '../shared/lists.mjs';
import { age, isAlive, newPerson } from '../people/people.mjs';
import { ARMY, PLACE, way } from '../shared/roads.mjs';
import { today } from '../towns/state.mjs';
import { dies, flees, seatOfTown, sit, WEAK_YEARS } from '../people/seats.mjs';
import { marchOf } from './splits.mjs';

const places = firstDay('places');
const km = (one, two) => way(one, two)?.km ?? Infinity;

const MOVE_IN = 0.2;
// After a fight, the gate is burned and the stores are empty, so nobody comes for some years.
const BURNED = 20;
// Each year more hungry people and old fighters come. The fields around a stronghold cannot feed more than the last number.
const COME = 0.1, MOST = 1200, TOO_FEW = 20;
const RAIDS = 0.45, FAR_FOR_A_RAID = 2300;
// The people of one village who can hold a spear.
const VILLAGE = 80;
const INVADES = 0.05, MANY = 250, FAR = 4700, DARES = 0.45, OPENS_THE_GATE = 0.2;
const HUNTED = 0.045, MANY_RAIDS = 3.5, FAR_FOR_A_HUNT = 1500, KEEPS_IT = 0.3;

// Brigands have no rafts.
const onWater = (name) => PLACE[name].t === 'stilt' || PLACE[name].k.includes('on an island');
const bandMarch = (nest, to) => [{ who: nest.name, from: nest.place, to }];

// Somebody who escaped from a judge can lead them.
const FAR_FROM_HOME = 2500, OLD = 55;
// Rule: towns 12.
export function newChief(food, luck, place) {
  const outlaw = Object.values(food.folk.all).find((one) => one.is === 'outlaw' && isAlive(one) && luck.happens(less(age(food.folk, one), OLD, 12) * less(km(one.from, place), FAR_FROM_HOME)));
  if (outlaw) return Object.assign(outlaw, { is: 'brigand', home: place, group: `the brigands of ${place}` }).id;
  return newPerson(food.folk, luck, { home: place, group: `the brigands of ${place}`, is: 'brigand', years: Math.round(luck.near(25, 45)), ambition: Math.round(luck.near(5, 10)), courage: Math.round(luck.near(6, 10)), loyalty: Math.round(luck.near(1, 5)) }).id;
}

// Half of them were farmers, and half of them know how to fight. They pull no carts, because they rob their food on the way.
function band(food, nest, { share = 1, far = 0, walls = 0 } = {}) {
  const each = Math.round(nest.many * share / 2);
  return { name: nest.name, fighters: { farmers: each, soldiers: each }, days: far / ARMY, carts: 0, bearers: [], leader: food.folk.all[nest.who], training: 5, loyalty: 4, hope: 6, walls };
}

// Rule: orders 12.
function robs(food, nest, luck, tell) {
  const near = food.lands.filter(({ ruler, name }) => ruler && km(nest.place, name) < Infinity);
  if (!near.length) return;
  const land = luck.pick(near, ({ name }) => 1e9 / km(nest.place, name) ** 3);
  if (!luck.happens(RAIDS * less(km(nest.place, land.name), FAR_FOR_A_RAID, 8))) return;
  const guards = Math.round(places.find(({ place }) => place === land.name).always_ready / 2);
  const village = { ...army(land.name, 0, today(food)), fighters: { farmers: VILLAGE, soldiers: guards }, leader: null, walls: 0, bearers: [] };
  const fight = battle(band(food, nest, { share: 0.7, far: km(nest.place, land.name) }), village, luck);
  const won = fight.winner === nest.name;
  const [ours, theirs] = fight.sides.map(({ dead }) => dead);
  nest.many -= ours;
  nest.raids++;
  land.people -= theirs;
  if (fight.sides[0].fallen.length) dies(food.folk, food.folk.all[nest.who], 'a battle');
  const tons = won ? Math.min(land.store * 0.08, nest.many * 0.3) : 0;
  land.store -= tons;
  // People ask what a lord is for.
  if (won) land.obeys = Math.max(1, land.obeys - 0.2);
  tell({ what: 'brigands rob villages', armies: bandMarch(nest, land.name), land: land.name, place: nest.place, who: nest.who, won, tons, dead: ours + theirs, raids: nest.raids });
}

// The chief wants to be a lord. Who wins, takes the seat, and the stronghold is empty again.
// Rule: orders 13.
function invades(food, nest, luck, tell) {
  const { folk } = food;
  const chief = folk.all[nest.who];
  if (!luck.happens(INVADES * chief.ambition * more(nest.many, MANY, 8))) return false;
  const aims = food.lands.filter(({ name, region }) => ['Tranelle', 'Varagne'].includes(region) && !onWater(name) && km(nest.place, name) < Infinity && seatOfTown(folk, name)).map((land) => {
    const far = km(nest.place, land.name);
    const [comes, waits] = [band(food, nest, { far }), army(land.name, 0, today(food))];
    if (land.hungry) waits.hope = Math.max(1, waits.hope - 2);
    const ratio = compare(comes, waits) * (land.hungry ? 1.3 : 1);
    return { land, comes, waits, ratio, goes: less(far, FAR, 8) * more(ratio, DARES, 10) };
  });
  if (!aims.length) return false;
  const { land, comes, waits, goes } = luck.pick(aims, (aim) => aim.goes * aim.ratio ** 2 / Math.sqrt(aim.comes.days));
  if (!luck.happens(goes)) return false;
  const opens = luck.happens(OPENS_THE_GATE);
  const fight = opens ? null : battle(comes, waits, luck);
  const won = opens || fight.winner === nest.name;
  const [ours, theirs] = fight ? fight.sides.map(({ dead }) => dead) : [0, 0];
  nest.many -= ours;
  land.people -= theirs;
  const seat = seatOfTown(folk, land.name);
  const before = folk.all[seat.holder];
  const about = { what: 'brigands attack a town', armies: bandMarch(nest, land.name), land: land.name, place: nest.place, who: chief.id, before: before.id, won, opens, dead: ours + theirs };
  if (!won) {
    if (fight.sides[0].fallen.length || !luck.happens(0.5)) dies(folk, chief, 'a battle');
    nest.many *= 0.5;
    tell({ ...about, falls: Boolean(chief.dead) });
    return false;
  }
  if (luck.happens(0.5)) dies(folk, before, 'a battle');
  else flees(folk, before, seat);
  sit(folk, seat, chief);
  seat.weak = folk.year + WEAK_YEARS;
  chief.is = '';
  land.people += Math.round(nest.many);
  land.obeys = 3;
  land.holder = null;
  tell({ ...about, joins: Math.round(nest.many) - theirs, end: before.dead ? 'dies' : 'flees' });
  return true;
}

// The more they rob, the sooner somebody pays an order to go there.
// Rule: orders 14.
function hunted(food, nest, luck, tell) {
  if (!luck.happens(HUNTED * more(nest.raids, MANY_RAIDS, 2))) return false;
  const far = ({ posts }) => Math.min(...posts.map((post) => km(post, nest.place)));
  const near = (one) => less(far(one), FAR_FOR_A_HUNT, 8);
  const [order] = Object.values(food.orders.all).sort((one, two) => two.knights * near(two) - one.knights * near(one));
  if (!order || !luck.happens(near(order))) return false;
  const armies = marchOf(food, nest.place, order.name);
  const { won, dead } = fights(food, side(food, order.name, { share: 0.5, km: far(order) }), band(food, nest, { walls: 5 }), luck);
  nest.many -= dead[nest.name];
  const keeps = won && luck.happens(KEEPS_IT);
  if (keeps) order.posts.push(nest.place);
  if (won && isAlive(food.folk.all[nest.who])) dies(food.folk, food.folk.all[nest.who], 'a battle');
  tell({ what: 'an order hunts brigands', armies, land: order.name, place: nest.place, won, keeps, dead: dead[order.name] + dead[nest.name], years: food.year - nest.since });
  return won;
}

const SETTLES = 0.05, OLD_CAMP = 7, LARGE = 250, KEPT_FOR = 200;
// A camp that is old and large becomes a town with laws. Traders thank it for the safe road, or an army burns it.
// Rule: orders 27.
function settles(food, nest, luck, tell) {
  const years = food.year - nest.since;
  if (!luck.happens(SETTLES * more(years, OLD_CAMP, 8) * more(nest.many, LARGE))) return false;
  const burned = luck.happens(0.5);
  const dead = burned ? Math.round(nest.many * luck.near(0.3, 0.8)) : 0;
  food.orders.burned[nest.place] = food.year + (burned ? BURNED : KEPT_FOR);
  tell({ what: 'a camp becomes a town', land: nest.place, who: nest.who, burned, dead, years });
  return true;
}

export function brigands(food, luck, tell) {
  const { orders, year, folk } = food;
  const held = Object.values(orders.all).flatMap(({ posts }) => posts);
  const empty = [...new Set([...orders.dead.map(({ place }) => place), ...food.beasts.ruins])].filter((place) => !held.includes(place) && !orders.nests.some((nest) => nest.place === place) && orders.watch?.place !== place && food.beasts.walks?.place !== place && !(orders.burned[place] > year));
  for (const place of empty) if (luck.happens(MOVE_IN)) {
    const nest = { place, name: newName(food, place, luck.at('name', place)), since: year, raids: 0, many: Math.round(luck.near(80, 160)), who: newChief(food, luck, place) };
    orders.nests.push(nest);
    tell({ what: 'brigands move in', company: nest.name, land: place, who: nest.who, many: nest.many, judged: folk.all[nest.who].from });
  }
  const hunger = ['Tranelle', 'Varagne', 'the crevices'].reduce((all, region) => all + food.bandits[region] / food.firstBandits[region], 0) / 3;
  orders.nests = orders.nests.filter((nest) => {
    if (nest.since === year) return true;
    if (!isAlive(folk.all[nest.who])) nest.who = newChief(food, luck, nest.place);
    nest.many = Math.min(MOST, nest.many * (1 + COME * hunger));
    for (const part of food.roads) if (part.from === nest.place || part.to === nest.place) part.robbedUntil = year + 1;
    if (settles(food, nest, luck.at('settles', nest.place), tell)) return false;
    robs(food, nest, luck, tell);
    if (!isAlive(folk.all[nest.who])) nest.who = newChief(food, luck, nest.place);
    const ends = hunted(food, nest, luck, tell) || invades(food, nest, luck, tell);
    if (ends) orders.burned[nest.place] = year + BURNED;
    return !ends && luck.happens(more(nest.many, TOO_FEW, 8));
  });
}
