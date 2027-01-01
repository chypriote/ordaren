// Makes the land of each town and city that is on the globe, but in no list of a lord or of an old farm city: its people, its villages,
// its fields and its store on the first day.
import { firstDay } from '../shared/lists.mjs';
import { EATS, farmVillage, reserve } from './village.mjs';
import { PLACE } from '../shared/roads.mjs';
import { nearestRegions } from '../../../names/regions.mjs';

const REGION = { tranelle: 'Tranelle', varagne: 'Varagne', neresol: 'Neresol', medrenne: 'Medrenne' };

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const villages = Object.groupBy(firstDay('villages-of-the-towns'), ({ town }) => town);
const places = firstDay('places');
// What each town eats from fish, moss and the wood in a year. A town without a line eats only grain.
const others = Object.fromEntries(firstDay('food-that-is-not-grain').map(({ place, tons_of_grain_that_it_is_worth: tons }) => [place, +tons]));
export const notGrain = (name) => others[name] ?? 0;

const TOWNS = new Set(['town', 'farm', 'shore', 'stilt', 'mine']);
// The clans of Medrenne and the Sorenai count the people of these towns.
const IN_OTHER_SCRIPTS = new Set(['Grassaut', 'Fierpel', 'Barlegne', 'Fincrev']);
// A village of the clans of Medrenne has few fields. A town there has fields as at the Mere.
const village = (region) => farmVillage(region === 'Medrenne' ? 'Tranelle' : region);
// The fields of the new towns of Varagne are younger than the ones of the old cities, so each stone does more there.
const YOUNG_SOIL = 1.5;
// Tons of grain from a hectare in a year.
const perHectareIn = Object.fromEntries(Object.values(REGION).map((region) => { const { people, grain_left_in_tons: left, fields_in_hectares: area } = village(region); return [region, (people * EATS + +left) / area]; }));

// The mining villages near a town dig for it. They have few fields, so a part of their grain comes from the town.
const MINING = firstDay('villages-by-kind').find(({ kind }) => kind === 'Mining village');
const mines = Object.groupBy(firstDay('mining-villages'), ({ town }) => town);
const around = Object.groupBy(firstDay('villages-of-the-lords').filter(({ kind }) => kind === 'mining village'), ({ lord }) => lord);
// Rule: food 26.
export function withMines(land) {
  const own = mines[land.name]?.length ?? 0, people = own * MINING.people, fields = own * MINING.fields_in_hectares * (perHectareIn[land.region] ?? 0);
  const store = own && own * reserve(+MINING.food_store_in_days, +MINING.people, fields / (people * EATS));
  return { ...land, people: land.people + people, fields: land.fields + fields, store: land.store + store, miners: people + (around[land.name]?.length ?? 0) * MINING.people };
}

// "played" are the towns that have a land already. Knights, strongholds and the Sorenai live in other scripts.
// Rule: food 26.
export function townLands(played) {
  return places.filter(({ place }) => !played.has(place) && TOWNS.has(PLACE[place]?.t) && !IN_OTHER_SCRIPTS.has(place)).map(({ place: name, people, own_fields_in_hectares: hectares, food_store_in_days: days }) => {
    const { x, y } = PLACE[name];
    const region = REGION[nearestRegions({ longitude: x, latitude: y })[0].region];
    const own = villages[name]?.length ?? 0, farm = village(region), gives = perHectareIn[region];
    const live = +people + own * farm.people, fields = (+hectares + own * farm.fields_in_hectares) * gives;
    // How much of its food a place grows. The rest comes from fish, moss and the wood.
    const grows = (area, many) => Math.min(1, area * gives / (many * EATS));
    const store = reserve(+days, +people, grows(+hectares, +people)) + own * reserve(+farm.food_store_in_days, +farm.people, grows(farm.fields_in_hectares, farm.people));
    return { name, region, people: live, fields, other: notGrain(name), store, ...(region === 'Varagne' ? { young: YOUNG_SOIL } : {}) };
  });
}
