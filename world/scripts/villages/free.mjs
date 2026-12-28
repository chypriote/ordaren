// Decides how the villages around the Mere live that have no lord: what they eat, when they swear to a lord, when a lord takes them, when they
// fight back, and when the villages of a hard lord become free.
import { readFileSync } from 'node:fs';
import { meet, SKIRMISH } from '../clans/band.mjs';
import { goal } from '../food/hunger.mjs';
import { EATS, inTranelle, perHectare, reserve } from '../food/village.mjs';
import { grain } from '../food/harvest.mjs';
import { firstDay, rate } from '../shared/lists.mjs';
import { newPerson, wantsMore } from '../people/people.mjs';
import { leads } from '../people/seats.mjs';
import { PLACE } from '../shared/roads.mjs';
import { less, more } from '../shared/scales.mjs';
import { kilometers, nearestRegions } from '../../../names/regions.mjs';
import { today } from '../towns/state.mjs';
import { army, part } from '../war/army.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const at = ({ x, y }) => ({ longitude: x, latitude: y });
const landOf = ({ lands }, town) => lands.find(({ name }) => name === town);

// Each village on the globe that stands in no list of a lord. The ones that are nearest to the same town count together.
const KINDS = { 1: 'Farm village', 2: 'Shore village', 4: 'Wood village', 5: 'Hill village', 8: 'Stilt village' };
const rows = firstDay('villages-of-the-lords');
const FREE_TOWNS = ['Lumera', 'Madrel', 'Porzate', 'Bomola', 'Ovarim', 'Piassut'];
const towns = [...new Set(rows.map(({ lord }) => lord)), ...FREE_TOWNS];
function firstVillages() {
  const { VILLAGES } = new Function(`${readFileSync(new URL('../../../globe/page/data.js', import.meta.url), 'utf8')}; return { VILLAGES };`)();
  const owned = new Set(rows.map(({ longitude, latitude }) => `${longitude} ${latitude}`));
  const free = VILLAGES.filter(([, , kind]) => KINDS[kind]).map(([x, y, kind]) => ({ longitude: x / 20, latitude: y / 20, kind: inTranelle.find((row) => row.kind === KINDS[kind]) }))
    .filter((village) => !owned.has(`${village.longitude} ${village.latitude}`) && nearestRegions(village)[0].region === 'tranelle')
    .map((village) => {
      const [[near, km]] = towns.map((town) => [town, Math.round(kilometers(village, at(PLACE[town])))]).sort((one, two) => one[1] - two[1]);
      return { ...village, near, km };
    });
  const groups = Object.groupBy(free, ({ near }) => near);
  return towns.map((near) => {
    const all = groups[near] ?? [];
    const people = sum(all, ({ kind }) => +kind.people), fields = sum(all, ({ kind }) => kind.fields_in_hectares * perHectare);
    const store = sum(all, ({ kind }) => reserve(kind.food_store_in_days, +kind.people, kind.fields_in_hectares * perHectare / (kind.people * EATS)));
    // What the fields do not give comes from fish, moss and the wood, as in the villages of the lords.
    // A lord without free neighbors can lose villages later: first the own ones that are the farthest away.
    const far = all.length ? sum(all, ({ km }) => km) / all.length : Math.max(0, ...rows.filter(({ lord }) => lord === near).map((village) => kilometers(village, at(PLACE[near]))));
    return { near, km: Math.round(far), villages: all.length, people, atFirst: people, fields, other: Math.max(0, people * EATS * ENOUGH - fields), store, full: store * 1.05 + people * EATS * 0.03, lean: 0, safe: null };
  });
}
const ENOUGH = 1.01;
let first;
export const firstFree = () => structuredClone(first ??= firstVillages());

const [DIE, LEAVE, BANDITS] = [rate('Dead when food is missing') / 10, rate('People who leave when food is missing') / 10, rate('People who leave because of hunger, and become bandits') / 100];
const GROWS = (rate('Births') - rate('Deaths without hunger, war or a great sickness')) / 1000;
const ROTS = 0.01, FORGETS = 0.85, SMALL = 0.03, WORKS_MORE = 0.03;

// Half a year. No lord takes a part, and no lord helps.
// Rule: villages 1.
export function freeEat(food, sky, luck, tell) {
  let dead = 0, bandits = 0;
  const hungry = [];
  for (const group of food.free) {
    if (!group.villages) continue;
    const eats = group.people * EATS / 2, hands = group.people / group.atFirst;
    const comes = (grain({ fields: group.fields, hands }, sky.of('Tranelle', `the villages near ${group.near}`)) + group.other * Math.min(1, hands)) / 2 * (group.store < group.full ? 1 + WORKS_MORE : 1);
    const store = group.store * (1 - ROTS) + comes - eats, miss = Math.max(0, -store) / eats;
    group.store = Math.min(group.full, Math.max(0, store));
    group.lean = group.lean * FORGETS + (miss < SMALL ? 0 : Math.min(1, miss * 5));
    if (miss < SMALL) { group.people *= 1 + GROWS / 2; continue; }
    const dies = group.people * miss * DIE / 2, leave = group.people * miss * LEAVE / 2;
    group.people -= dies + leave;
    // Some of the hungry become bandits, and the others walk to a town with grain and open gates.
    food.bandits.Tranelle += leave * BANDITS;
    bandits += leave * BANDITS;
    const to = goal({ name: group.near }, food.lands, luck.at(group.near));
    landOf(food, to && to !== 'Nocant' ? to : group.near).people += leave * (1 - BANDITS);
    dead += dies;
    hungry.push(group.near);
  }
  if (hungry.length) tell({ what: 'hunger in the free villages', land: hungry[0], near: hungry, dead: Math.round(dead), bandits: Math.round(bandits) });
}

// Some villages change from one side to the other, with their people, their fields and what they have in store.
const THINGS = ['people', 'atFirst', 'fields', 'other', 'store', 'full'];
function move(from, to, share) {
  for (const what of THINGS) { const moves = from[what] * share; from[what] -= moves; to[what] += moves; }
}
const joins = (group, land, villages) => { move(group, land, villages / group.villages); group.villages -= villages; };
const some = (group, luck, most) => Math.min(group.villages, Math.max(1, Math.round(luck.near(1, most))));
const lordOf = (food, group) => { const land = landOf(food, group.near); return land?.ruler?.id && !FREE_TOWNS.includes(group.near) ? land : null; };

// A lord with a full store and a good name is worth an oath. The farther the villages are, the less a lord can do for them.
const SWEARS = 0.25, LEAN = 0.4, FAR = 500, FULL_ENOUGH = 0.4, BREAD = 0.1;
// Rule: villages 2.
function swears(food, luck, tell) {
  for (const group of food.free) {
    const land = lordOf(food, group), own = luck.at('swears', group.near);
    if (!land || !group.villages || land.hungry || !own.happens(SWEARS * more(group.lean, LEAN) * more(land.store / land.full, FULL_ENOUGH) * less(group.km, FAR, 2) * land.ruler.loyalty / 5)) continue;
    const villages = some(group, own, 8);
    joins(group, land, villages);
    land.store *= 1 - BREAD;
    group.lean *= 0.5;
    tell({ what: 'free villages swear to a lord', land: land.name, who: land.ruler.id, villages });
  }
}

// An ambitious lord sends guards who say that the villages are his now. A lord at war has no guards for it, and after a lost fight nobody tries it for about a generation.
const TAKES = 0.1, GENERATION = 25, FIGHT_BACK = 0.3, FIGHTERS = 0.18, COME = 0.6, GUARDS = 0.15;
// Rules: villages 3, villages 4.
function taken(food, luck, tell) {
  const { folk, year } = food, now = today(food);
  for (const group of food.free) {
    const land = lordOf(food, group), own = luck.at('taken', group.near);
    if (!land || !group.villages || land.hungry || land.holder || year < land.tired) continue;
    if (!own.happens(TAKES * wantsMore(land.ruler) * less(group.km, FAR, 2) * more(year, 5) * (group.safe === null ? 1 : more(year - group.safe, GENERATION, 3)))) continue;
    const villages = some(group, own, 12);
    // The more villages stand near each other, and the harder this lord is, the sooner they come together against him.
    if (!own.happens(FIGHT_BACK * more(group.villages, 15, 2) * (11 - land.obeys) / 5)) {
      joins(group, land, villages);
      land.obeys = Math.max(1, land.obeys - villages / 40);
      tell({ what: 'a lord takes free villages', land: land.name, who: land.ruler.id, villages });
      continue;
    }
    const leader = newPerson(folk, own, { home: land.name, group: 'the free villages', years: Math.round(own.near(25, 50)), courage: Math.round(own.near(6, 10)), family: '' });
    const side = { name: 'the villages', fighters: { farmers: Math.round(group.people * FIGHTERS * COME) }, days: 0, carts: 0, bearers: [], leader, training: 4, loyalty: 8, hope: 7, walls: 0 };
    const lord = army(land.name, group.km, now), comes = { ...lord, fighters: part(lord.fighters, own.near(GUARDS, 3 * GUARDS)), leader: leads(folk, land.name) ?? null };
    const { won, dead } = meet(food, [comes, side], [], own.at('fight'), SKIRMISH);
    land.people -= dead[land.name];
    group.people -= dead[side.name];
    land.tired = year + 2;
    if (won) joins(group, land, villages); else group.safe = year;
    // The villages are not far from their town, so the event gives the way.
    tell({ what: 'free villages fight a lord', armies: [{ who: land.name, from: land.name, to: land.name }], km: group.km, land: land.name, who: land.ruler.id, with: leader.id, villages, won: !won, dead: dead[land.name] + dead[side.name] });
  }
}

// Far from the castle, villages stop to pay when nobody loves the lord. They do it sooner when the lord fights somewhere else.
const LEAVES = 0.06, HARD = 2.5, AT_WAR = 2;
// Rule: villages 5.
function leaves(food, luck, tell) {
  for (const group of food.free) {
    const land = lordOf(food, group), own = luck.at('leaves', group.near);
    if (!land || !own.happens(LEAVES * less(land.obeys, HARD) * (food.wars.includes(land.name) || food.year < land.tired ? AT_WAR : 1))) continue;
    const villages = some({ villages: Math.floor(land.people / 1000) }, own, 10), share = villages * 500 / land.people;
    move(land, group, share);
    group.villages += villages;
    group.safe = food.year;
    land.obeys += 0.5;
    tell({ what: 'villages leave a lord', land: land.name, who: land.ruler.id, villages });
  }
}

// Nobody guards the free villages. Bandits come there first, and the more bandits there are, the more often.
const ROBBED = 0.03, TAKE = [0.05, 0.2], PAY = 0.2;
// Rule: villages 6.
function robbed(food, luck, tell) {
  const many = food.bandits.Tranelle / food.firstBandits.Tranelle;
  for (const group of food.free) {
    const own = luck.at('robbed', group.near), land = lordOf(food, group);
    if (!group.villages || !own.happens(ROBBED * many * more(group.km, 150, 2))) continue;
    const tons = group.store * own.near(...TAKE);
    group.store -= tons;
    // A near lord can sell them protection, for an oath.
    const asks = land && !land.hungry && own.happens(PAY * land.ruler.loyalty / 5 * less(group.km, FAR, 2)), villages = asks ? some(group, own, 5) : 0;
    if (asks) joins(group, land, villages);
    if (tons > 100) tell({ what: 'bandits rob free villages', land: group.near, tons, villages, who: asks ? land.ruler.id : undefined });
  }
}

export function freeYear(food, luck, tell) {
  swears(food, luck, tell);
  taken(food, luck, tell);
  leaves(food, luck, tell);
  robbed(food, luck, tell);
}
