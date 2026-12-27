// Decides, harvest by harvest, how much grain each land has, who sells and buys it, and who dies or leaves because of hunger.
// A land is a town with its villages.
//
//   node world/food.mjs       a hundred years of food
//   node world/food.mjs 40    the same, from another seed
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { chance } from './chance.mjs';
import { grain, weathers } from './harvest.mjs';
import { attacked, help, raid, rises } from './hunger.mjs';
import { CITIES, firstDay, rate } from './lists.mjs';
import { dig, firstMines, need, stones } from './mines.mjs';
import { newName } from './duelist.mjs';
import { way } from './roads.mjs';

const DAYS = 400;
const EATS = rate('Food of one person') * DAYS / 1000;
const [DIE, LEAVE, BANDITS] = [rate('Dead when food is missing') / 10, rate('People who leave when food is missing') / 10, rate('People who leave because of hunger, and become bandits') / 100];
const GROWS = 1 + (rate('Births') - rate('Deaths without hunger, war or a great sickness')) / 1000;
const [FOR_FIELDS, FOR_OTHER_USES] = [rate('Stones that the fields of Varagne need'), rate('Stones for all other uses')];
// Beetles and wet stores take this part of a store in half a year.
const ROTS = 0.01;
// Hungry people work more land, and new ground gives less than the old one.
const ANSWER = 0.3, MOST_WORK = 1.25;
// A clever ruler lets the people work more land than they need in a normal year, and builds more room for the grain.
const [MORE_LAND, MORE_ROOM] = [0.015, 0.2];
// A ruler rules about so many years, until a script decides about people.
const REIGN = 22;
// Help and hate from the time after the first day become weaker with each half year.
const FORGETS = 0.98;
// Of the people who became bandits, half are dead or work again after about ten years.
const STAY_BANDITS = 0.966;
// A land that buys grain has just a little more than it eats in a normal year.
const ENOUGH = 1.01;

const places = firstDay('places');
const regions = Object.fromEntries(firstDay('food-by-region').map((row) => [row.where, row]));
const kinds = firstDay('villages-by-kind');
const inTranelle = kinds.filter(({ where }) => ['Tranelle', 'Everywhere', 'Upriver of Caldrun'].includes(where));
const farmVillage = (region) => kinds.find(({ kind, where }) => kind === 'Farm village' && where === region);
const ON_THE_WATER = ['Lumera', 'Madrel', 'Porzate', 'Bomola', 'Ovarim', 'Piassut'];
const TOWNS_AT_THE_MERE = 100000;

const people = firstDay('people');
const stats = firstDay('stats-that-are-not-5');
const bands = firstDay('companies-clans-and-bandits');
const BANDS = { Tranelle: 'Bandits of Tranelle', Varagne: 'Bandits of Varagne', Neresol: 'Bandits of Neresol', 'the crevices': 'Bandits of the crevices' };
// Who decides about the grain: a lord, the keeper of the grain in Varagne, the mayor in Neresol, or an old woman on the islands.
const DECIDES = /^(duke|count|lord|Keeps the grain|Mayor|Oldest woman)\b/;
const statOf = (name, stat) => +(stats.find((row) => row.who === name && row.stat === stat)?.value ?? 5);
function firstRuler(name) {
  const found = people.find(({ group, role }) => group === name && DECIDES.test(role));
  return found ? { name: found.name, ambition: +found.ambition, courage: +found.courage, loyalty: +found.loyalty, cleverness: +found.cleverness } : { name: '', ambition: 5, courage: 5, loyalty: 5, cleverness: 5 };
}
function newRuler(name, luck) {
  const [ambition, courage, loyalty, cleverness] = [0, 1, 2, 3].map(() => Math.round(luck.near(1, 10)));
  return { name: newName(name, luck), ambition, courage, loyalty, cleverness };
}

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const place = (name) => places.find((row) => row.place === name);
// A store right after a harvest. Who lives from fields eats a part of it until the next harvest, 200 days later. The rest is a reserve.
// Fish and carts come all the time. "fields" is the part of the food that comes from fields.
const reserve = (days, people, fields = 1) => Math.max(0, days - DAYS / 2 * Math.min(1, fields)) / DAYS * people * EATS;

// For one normal year, in tons: "grain" comes from the fields, "other" from fish, moss and the wood, "sells" and "buys" go over the roads.
function firstLands() {
  const farm = farmVillage('Tranelle');
  const perHectare = (farm.people * EATS + +farm.grain_left_in_tons) / farm.fields_in_hectares;
  const villages = Object.groupBy(firstDay('villages-of-the-lords'), ({ lord }) => lord);
  const mere = [...Object.keys(villages), ...ON_THE_WATER].map((name) => {
    const own = (villages[name] ?? []).map(({ kind }) => inTranelle.find((row) => row.kind.toLowerCase() === kind));
    const { people: town, own_fields_in_hectares: fields, food_store_in_days: days } = place(name);
    const people = +town + sum(own, (one) => +one.people);
    const grown = (+fields + sum(own, (one) => +one.fields_in_hectares)) * perHectare;
    const buys = town / TOWNS_AT_THE_MERE * regions.Tranelle.bought_in_tons;
    const eatsFrom = (hectares, all) => hectares * perHectare / (all * EATS);
    const store = reserve(days, +town, eatsFrom(+fields, +town)) + sum(own, (one) => reserve(one.food_store_in_days, +one.people, eatsFrom(+one.fields_in_hectares, +one.people)));
    return { name, region: 'Tranelle', people, fields: grown, other: Math.max(0, people * EATS * ENOUGH - grown - buys), buys, sells: 0, store };
  });
  const west = Object.entries(CITIES).flatMap(([region, cities]) => {
    const all = regions[region];
    const share = (name) => place(name).people / sum(cities, (city) => +place(city).people);
    const rich = (name) => place(name).coins_in_grams_of_astrel / place(name).people;
    const middle = sum(cities, rich) / cities.length;
    return cities.map((name) => {
      const people = all.people * share(name), town = +place(name).people;
      return {
        name, region, people, fields: all.grain_after_seed_and_losses_in_tons * share(name), other: all.other_food_as_tons_of_grain * share(name),
        buys: 0, sells: all.sold_in_tons * share(name), store: reserve(place(name).food_store_in_days, town) + reserve(farmVillage(region).food_store_in_days, people - town),
        // A rich city buys more stones.
        pays: region === 'Varagne' ? Math.sqrt(Math.sqrt(Math.sqrt(rich(name) / middle))) : 0,
      };
    });
  });
  const edge = [regions['Strongholds and the edge of the crevices'], regions['Miners and slaves in the crevices']];
  const [edgePeople, edgeBuys] = [sum(edge, (row) => +row.people), sum(edge, (row) => +row.bought_in_tons)];
  const crevices = { name: 'the crevices', region: 'the crevices', people: edgePeople, fields: 0, other: edgePeople * EATS * ENOUGH - edgeBuys, buys: edgeBuys, sells: 0, store: reserve(250, edgePeople, 0) };
  return [...mere, ...west, crevices].map((land) => ({
    ...land, atFirst: land.people, work: 1, full: land.store * 1.05 + land.people * EATS * 0.03,
    hungry: 0, tired: 0,
    ...(land.name === 'the crevices' ? {} : { ruler: firstRuler(land.name), trust: statOf(land.name, 'trust in neighbors'), obeys: statOf(land.name, 'loyalty to their ruler') }),
  }));
}

const firstBandits = Object.fromEntries(Object.entries(BANDS).map(([region, name]) => [region, +bands.find((row) => row.name === name).fighters]));
export const firstFood = () => ({ year: 1, half: 1, lands: firstLands(), mines: firstMines(), bandits: { ...firstBandits }, firstBandits, bread: 1, feelings: {}, wars: [] });

// Where the hungry go: to a near and large land that has enough food, or to Nocant, where the knights take everybody.
// Nobody walks farther than this without food. The food that people carry is for 60 days.
const NOCANT = 20000, FARTHEST = 2500;
function goal(from, lands, luck) {
  const start = from.name === 'the crevices' ? 'Nocant' : from.name;
  const open = [...lands.filter((land) => !land.hungry && land !== from && land.region !== 'the crevices'), { name: 'Nocant', people: NOCANT }]
    .map(({ name, people }) => ({ name, people, km: way(start, name)?.km }))
    .filter(({ km }) => km > 0 && km <= FARTHEST);
  return open.length ? luck.pick(open, ({ people, km }) => people / (km * km * km)).name : null;
}

// One harvest, and the half year until the next one. "wars" are the names of the lands where an army stood before this harvest.
export function harvest(before, luck, wars = before.wars) {
  const food = { ...before, bandits: Object.fromEntries(Object.entries(before.bandits).map(([region, n]) => [region, before.firstBandits[region] + (n - before.firstBandits[region]) * STAY_BANDITS])), feelings: Object.fromEntries(Object.entries(before.feelings).map(([who, much]) => [who, much * FORGETS])), wars: [] };
  const { year, half } = food;
  const sky = weathers(year, luck);
  const events = [];
  const lands = food.lands.map((land) => ({ ...land, hungry: Math.max(0, land.hungry - 1) }));
  for (const land of lands) {
    if (!land.ruler) continue;
    if (luck.happens(0.5 / REIGN)) land.ruler = newRuler(land.name, luck);
    if (land.holder && year >= land.until) land.holder = null;
    // People forget slowly.
    if (!land.hungry && land.obeys < 5) land.obeys += 0.1;
  }
  const room = (land) => land.full * (1 + MORE_ROOM * Math.max(0, (land.ruler?.cleverness ?? 5) - 5));
  // More fields need more hands, so a land that lost people or fights a war cannot do it.
  const more = (land) => (land.ruler && !wars.includes(land.name) && land.people > 0.95 * land.atFirst && land.store < room(land) ? MORE_LAND * Math.max(0, land.ruler.cleverness - 5) : 0);
  // Fewer people work fewer fields, and these need fewer stones.
  const west = lands.filter(({ pays }) => pays);
  const worked = sum(west, ({ people }) => people) / sum(west, ({ atFirst }) => atFirst);
  const supply = (stones(food.mines) - FOR_OTHER_USES) / (FOR_FIELDS * worked * need(food.mines));

  // First the lands that sell, because the others wait for their carts.
  // From Neresol, the walk to the Mere pays only when bread is expensive there.
  const longWalk = Math.min(2.5, Math.max(1, food.bread));
  let sold = 0;
  const left = new Map(lands.map((land) => {
    const weather = sky.of(land.region);
    const eats = land.people * EATS / 2;
    let rest = (grain({ fields: land.fields, stones: land.pays ? supply * land.pays : 1, hands: land.people / land.atFirst, war: wars.includes(land.name) }, weather) + land.other) * (land.work + more(land)) / 2 - eats;
    if (land.sells) {
      // A city with a low store sells only a part of what is left. A hungry one closes its gate for grain.
      const wants = land.sells / 2 * (land.region === 'Neresol' ? longWalk : 1);
      const sells = land.hungry ? 0 : land.store > land.full * 0.3 ? wants : Math.min(wants, Math.max(0.1 * wants, 0.6 * rest));
      sold += sells;
      rest -= sells;
    }
    return [land, { rest, eats, weather }];
  }));
  const arrives = sold / (sum(lands, (land) => land.sells) / 2);

  let missing = 0, needed = 0;
  const tell = (event) => event && events.push({ year, half, ...event });
  const short = new Map(lands.map((land) => {
    const { rest, eats } = left.get(land);
    const store = land.store * (1 - ROTS) + rest + land.buys / 2 * arrives;
    if (land.region === 'Tranelle') [missing, needed] = [missing + Math.max(0, -store), needed + eats];
    land.store = Math.min(room(land), Math.max(0, store));
    return [land, Math.max(0, -store)];
  }));
  for (const land of lands) {
    const { eats, weather } = left.get(land);
    let lacks = short.get(land);
    // Below 3 of 100, people only eat a little less, and nobody asks for help.
    if (land.ruler && lacks / eats >= 0.03) {
      const helped = help(food, land, lands.filter((one) => !short.get(one)), lacks, luck);
      lacks -= helped.arrives;
      helped.events.forEach(tell);
    }
    const robbed = raid(food, land, luck);
    if (robbed) {
      land.store -= robbed.tons;
      tell(robbed);
    }
    const miss = Math.min(0.6, lacks / eats);
    if (miss < 0.03) {
      land.people *= 1 + (GROWS - 1) / 2;
      continue;
    }
    land.hungry = 3;
    // The rates are for a whole year.
    let [dead, leave] = [DIE, LEAVE].map((part) => Math.round(land.people * miss * part / 2));
    // When no near land has food, people stay, and more of them die.
    const to = goal(land, lands, luck);
    if (!to) [dead, leave] = [dead + Math.round(leave / 3), 0];
    const bandits = Math.round(leave * BANDITS);
    const tired = land.pays && supply * land.pays < 0.9;
    const why = weather < 1 ? (tired ? 'a bad harvest on tired soil, with too few stones' : 'a bad harvest') : wars.includes(land.name) ? 'the war' : tired ? 'too few stones for the tired soil' : land.buys && arrives < 0.9 ? 'too few carts from the west' : 'an empty store';
    land.people -= dead + leave;
    if (to) lands.find(({ name }) => name === (to === 'Nocant' ? 'the crevices' : to)).people += leave - bandits;
    // Hungry people break new ground, and fish farther out.
    if (luck.happens(ANSWER)) land.work = Math.min(MOST_WORK, land.work + 0.02);
    food.bandits[land.region] += bandits;
    tell({ what: 'hunger', land: land.name, region: land.region, miss, dead, leave, to, bandits, why });
    if (!land.ruler) continue;
    land.obeys = Math.max(1, land.obeys - 0.3 - 2 * miss);
    const rising = rises(land, miss, luck);
    if (rising) {
      tell(rising);
      land.people -= rising.dead;
      land.obeys += { 'gives in': 2, 'beats them': 0.5, falls: 3 }[rising.how];
      if (rising.how === 'falls') land.ruler = newRuler(land.name, luck);
    }
    const attack = attacked(food, land, lands, luck);
    if (attack) {
      tell(attack);
      const who = lands.find(({ name }) => name === attack.who);
      for (const side of [who, land]) side.people -= attack.dead[side.name];
      who.tired = year + 4;
      food.wars.push(who.name, land.name);
      if (attack.villages) {
        // The villages change their lord, with their people, fields and grain.
        const part = attack.villages * farmVillage(land.region).people / land.people;
        for (const what of ['people', 'atFirst', 'fields', 'store', 'full']) {
          const moves = land[what] * part;
          land[what] -= moves;
          who[what] += moves;
        }
      }
      if (attack.town) Object.assign(land, { holder: who.name, until: year + attack.obeys, obeys: 3 });
    }
  }
  const bread = food.bread * 0.5 + 0.5 * Math.min(6, Math.max(0.7, Math.sqrt(1 / Math.max(0.1, arrives)) * (1 + 5 * missing / needed) * (sky.Tranelle < 1 ? 1.25 : sky.Tranelle > 1 ? 0.88 : 1)));
  for (const [region, how] of Object.entries(sky)) if (how < 1) events.push({ year, half, what: how < 0.5 ? 'very bad harvest' : 'bad harvest', region });
  return { food: { ...food, lands, bread, year: half === 2 ? year + 1 : year, half: half === 2 ? 1 : 2, mines: half === 2 ? dig(food.mines) : food.mines }, events, supply, arrives };
}

const YEARS = 100, FIRST_YEAR = 1041;
const round = (n) => (n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 100) * 100).toLocaleString('en');
const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const WHERE = { Tranelle: 'around the Mere', Varagne: 'in Varagne', Neresol: 'in Neresol', 'the crevices': 'in the crevices' };
const most = (hungers, what) => Object.entries(Object.groupBy(hungers, (one) => one[what])).map(([name, all]) => [name, sum(all, ({ dead, leave }) => dead + leave)]).sort((one, two) => two[1] - one[1])[0]?.[0];
const ruled = ({ ruler, land }) => (ruler ? `${ruler}, who rules ${land},` : `The council of ${land}`);

function hungerAsText(region, events) {
  const all = events.filter((one) => one.what === 'hunger' && one.region === region);
  const hard = [...new Set(all.filter(({ miss }) => miss > 0.1).map(({ land }) => land))];
  if (!hard.length) return '';
  const lines = [`Hunger ${WHERE[region]}${region === 'the crevices' ? '' : `, most of all in ${list(hard.slice(0, 4))}`}. Why: ${most(all, 'why')}.`];
  const to = most(all.filter((one) => one.to && !hard.includes(one.to)), 'to');
  const [dead, leave] = [sum(all, (one) => one.dead), sum(all, (one) => one.leave)];
  lines.push(`${round(dead)} people die${leave ? `, and ${round(leave)} leave${to ? `, most of them for ${to}` : ''}` : ', because no near land has food'}.`);
  const answers = (what) => events.filter((one) => one.what === what && hard.includes(one.to));
  const [helps] = answers('shares').sort((one, two) => two.tons - one.tons);
  if (helps?.tons >= 50) lines.push(`${ruled(helps)} sends ${round(helps.tons)} tons of grain to ${helps.to}.`);
  const keeps = answers('keeps').find(({ land }) => land !== helps?.land);
  if (keeps) lines.push(`${ruled(keeps)} has full stores, and sends nothing to ${keeps.to}.`);
  return lines.join(' ');
}

const TOLD = {
  rising: ({ land, ruler, how, dead }) => `The hungry people of ${land} rise against ${ruler || 'the council'}. ${{ 'gives in': 'The stores open, and they go home.', 'beats them': `The guards kill ${round(dead)} of them, and the leaders hang in public.`, falls: `${round(dead)} people die, and somebody else rules now.` }[how]}`,
  attack: ({ land, who, won, town, villages, duel, dead }) => `${who} attacks ${land}, because it is hungry and weak. ${duel ? 'A duel decides it. ' : ''}${town ? `${who} takes the town.` : villages ? `${who} wins, and takes ${villages} villages.` : won ? `${who} wins.` : `${who} loses.`}${duel ? '' : ` ${round(dead[who] + dead[land])} people die.`}`,
  raid: ({ land, tons }) => `Bandits rob the carts and the stores of ${land}, and take ${round(tons)} tons of grain.`,
};

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const luck = chance(+(argv[2] ?? 1));
  const told = {};
  // A long hunger is told once in five years, and small raids once in twenty.
  const isNew = (what, year, years) => { const news = !(told[what] > year - years); if (news) told[what] = year; return news; };
  let food = firstFood();
  for (let year = 1; year <= YEARS; year++) {
    const [first, second] = [0, 1].map(() => { const end = harvest(food, luck); food = end.food; return end; });
    const events = [...first.events, ...second.events];
    const hungry = new Set(events.filter(({ what }) => what === 'hunger').map(({ land }) => land));
    const lines = Object.keys(WHERE).map((region) => [region, hungerAsText(region, events)]).filter(([region, text]) => text && isNew(region, year, 5)).map(([, text]) => text);
    for (const { ruler, land, to, tons, region } of events.filter((one) => one.what === 'shares' && one.tons >= 200 && !hungry.has(one.to))) if (isNew(`help ${region}`, year, 15)) lines.push(`${ruled({ ruler, land })} sends ${round(tons)} tons of grain to ${to}, and nobody dies of hunger there.`);
    for (const event of events) if (TOLD[event.what] && (event.what !== 'raid' || (hungry.has(event.land) && event.tons >= 100 && isNew(`raid ${event.region}`, year, 20)))) lines.push(TOLD[event.what](event));
    for (const line of lines) console.log(`${(FIRST_YEAR + year - 1).toLocaleString('en')}: ${line}`);
    if (year % 10 === 0) {
      const people = Object.keys(WHERE).map((region) => `${round(sum(food.lands.filter((land) => land.region === region), (land) => land.people))} ${WHERE[region]}`);
      console.log(`  After ${year} years: bread at the Mere costs ${food.bread.toFixed(1)} times as much as in 1,041. The fields of Varagne get ${Math.round(Math.min(1, second.supply) * 100)} of 100 stones that they need. People: ${list(people)}.\n`);
    }
  }
  console.log(`Bandits: ${list(Object.entries(food.bandits).map(([region, n]) => `${round(n)} ${WHERE[region]}`))}.`);
}
