// What a village of each kind has on the first day: people, fields and a store, in tons of grain.
// The reserve rule is in world/rust/food, which the border rust.mjs loads.
import { firstDay, RULE } from '../shared/lists.mjs';
import { villageRules } from './rust.mjs';

// What a person eats in a day, in kg of grain: 280 kg in a year.
export const FOOD = RULE.foodInADay;
const DAYS = RULE.daysInAYear;
export const EATS = FOOD * DAYS / 1000;
// What a person who pulls a cart eats in a day, in kg of grain: 130 days eat about 105 of the 250 kg of a cart, and rain and beetles
// take the rest of the half. One person pulls one cart.
export const PULLER_EATS = 0.8, LOAD = 250;
// Births and deaths for 1,000 people in a year, without hunger, war or a great sickness. A village of 500 grows by 5 people in 10 years.
export const BIRTHS = 37, DEATHS = 36;
// Of each 10 of 100 food that is missing in a year, this part of the people dies, and this part leaves, to a city, to Nocant or to
// Mirova. The others eat less, or fight.
export const DIE = 1 / 10, LEAVE = 3 / 10;
// Of the people who leave because of hunger, this part becomes bandits. Half of them are dead or work again after about 10 years.
export const BANDITS = 5 / 100;
const kinds = firstDay('villages-by-kind');
export const inTranelle = kinds.filter(({ where }) => ['Tranelle', 'Everywhere', 'Upriver of Caldrun'].includes(where));
export const farmVillage = (region) => kinds.find(({ kind, where }) => kind === 'Farm village' && where === region);

const farm = farmVillage('Tranelle');
// The harvest of a hectare around the Mere, for a whole year.
export const perHectare = (farm.people * EATS + +farm.grain_left_in_tons) / farm.fields_in_hectares;

// A store right after a harvest. Who lives from fields eats a part of it until the next harvest, 200 days later. The rest is a reserve.
// Fish and carts come all the time. "fields" is the part of the food that comes from fields.
export const { reserve } = villageRules([DAYS, DAYS / 2, EATS]);
