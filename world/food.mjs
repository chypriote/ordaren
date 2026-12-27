// Decides, harvest by harvest, how much grain each land has, who sells and buys it, and who dies or leaves because of hunger.
// A land is a town with its villages.
//
//   node world/food.mjs       a hundred years of food
//   node world/food.mjs 40    the same, from another seed
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { chance } from './chance.mjs';
import { grain, weathers } from './harvest.mjs';
import { firstDay, rate } from './lists.mjs';
import { dig, firstMines, need, stones } from './mines.mjs';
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
// A land that buys grain has just a little more than it eats in a normal year.
const ENOUGH = 1.01;

const places = firstDay('places');
const regions = Object.fromEntries(firstDay('food-by-region').map((row) => [row.where, row]));
const kinds = firstDay('villages-by-kind');
const inTranelle = kinds.filter(({ where }) => ['Tranelle', 'Everywhere', 'Upriver of Caldrun'].includes(where));
const farmVillage = (region) => kinds.find(({ kind, where }) => kind === 'Farm village' && where === region);
const CITIES = {
  Varagne: ['Benarve', 'Campouvre', 'Vauquet', 'Luscet', 'Maigel', 'Solvano', 'Durrive', 'Labrig'],
  Neresol: ['Bandur', 'Zommar', 'Galzot', 'Girest', 'Ruvalda', 'Mezzau', 'Bevvig'],
};
const ON_THE_WATER = ['Lumera', 'Madrel', 'Porzate', 'Bomola', 'Ovarim', 'Piassut'];
const TOWNS_AT_THE_MERE = 100000;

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
  return [...mere, ...west, crevices].map((land) => ({ ...land, atFirst: land.people, work: 1, full: land.store * 1.05 + land.people * EATS * 0.03, hungry: 0 }));
}

export const firstFood = () => ({ year: 1, half: 1, lands: firstLands(), mines: firstMines(), bandits: {}, bread: 1 });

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

// One harvest, and the half year until the next one. "wars" are the names of the lands where an army stands.
export function harvest(food, luck, wars = []) {
  const { year, half } = food;
  const sky = weathers(year, luck);
  const events = [];
  const lands = food.lands.map((land) => ({ ...land, hungry: Math.max(0, land.hungry - 1) }));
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
    let rest = (grain({ fields: land.fields, stones: land.pays ? supply * land.pays : 1, hands: land.people / land.atFirst, war: wars.includes(land.name) }, weather) + land.other) * land.work / 2 - eats;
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
  for (const land of lands) {
    const { rest, eats, weather } = left.get(land);
    const store = land.store * (1 - ROTS) + rest + land.buys / 2 * arrives;
    if (land.region === 'Tranelle') [missing, needed] = [missing + Math.max(0, -store), needed + eats];
    land.store = Math.min(land.full, Math.max(0, store));
    // Below 3 of 100, people only eat a little less.
    const miss = Math.min(0.6, -store / eats);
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
    food = { ...food, bandits: { ...food.bandits, [land.region]: (food.bandits[land.region] ?? 0) + bandits } };
    events.push({ year, half, what: 'hunger', land: land.name, region: land.region, miss, dead, leave, to, bandits, why });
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

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const luck = chance(+(argv[2] ?? 1));
  const told = {};
  let food = firstFood();
  for (let year = 1; year <= YEARS; year++) {
    const [first, second] = [0, 1].map(() => { const end = harvest(food, luck); food = end.food; return end; });
    const hungers = [...first.events, ...second.events].filter(({ what }) => what === 'hunger');
    for (const [region, all] of Object.entries(Object.groupBy(hungers, (one) => one.region))) {
      const hard = [...new Set(all.filter(({ miss }) => miss > 0.1).map(({ land }) => land))];
      // A long hunger is told once in five years.
      if (!hard.length || told[region] > year - 5) continue;
      told[region] = year;
      const to = all.some(({ to }) => to) ? most(all.filter(({ to }) => to && !hard.includes(to)), 'to') : null;
      console.log(`${(FIRST_YEAR + year - 1).toLocaleString('en')}: Hunger ${WHERE[region]}${region === 'the crevices' ? '' : `, most of all in ${list(hard.slice(0, 4))}`}. Why: ${most(all, 'why')}. ${round(sum(all, ({ dead }) => dead))} people die${all.some(({ leave }) => leave) ? `, and ${round(sum(all, ({ leave }) => leave))} leave${to ? `, most of them for ${to}` : ''}` : ', because no near land has food'}.`);
    }
    if (year % 10 === 0) {
      const people = Object.keys(WHERE).map((region) => `${round(sum(food.lands.filter((land) => land.region === region), (land) => land.people))} ${WHERE[region]}`);
      console.log(`  After ${year} years: bread at the Mere costs ${food.bread.toFixed(1)} times as much as in 1,041. The fields of Varagne get ${Math.round(Math.min(1, second.supply) * 100)} of 100 stones that they need. People: ${list(people)}.\n`);
    }
  }
  console.log(`Hungry people who became bandits: ${list(Object.entries(food.bandits).map(([region, n]) => `${round(n)} ${WHERE[region]}`))}.`);
}
