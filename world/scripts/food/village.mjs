// What a village of each kind has on the first day: people, fields and a store, in tons of grain.
import { firstDay, rate } from '../shared/lists.mjs';

const DAYS = 400;
export const EATS = rate('Food of one person') * DAYS / 1000;
const kinds = firstDay('villages-by-kind');
export const inTranelle = kinds.filter(({ where }) => ['Tranelle', 'Everywhere', 'Upriver of Caldrun'].includes(where));
export const farmVillage = (region) => kinds.find(({ kind, where }) => kind === 'Farm village' && where === region);

const farm = farmVillage('Tranelle');
// The harvest of a hectare around the Mere, for a whole year.
export const perHectare = (farm.people * EATS + +farm.grain_left_in_tons) / farm.fields_in_hectares;

// A store right after a harvest. Who lives from fields eats a part of it until the next harvest, 200 days later. The rest is a reserve.
// Fish and carts come all the time. "fields" is the part of the food that comes from fields.
export const reserve = (days, people, fields = 1) => Math.max(0, days - DAYS / 2 * Math.min(1, fields)) / DAYS * people * EATS;
