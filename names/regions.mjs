// Where a place is, and which region of the Ondavan a position belongs to: the one with the nearest town.
import { readFileSync } from 'node:fs';
import { linesOf } from './base.mjs';

const REGIONS = ['tranelle', 'varagne', 'neresol', 'medrenne'];

// Each place on the globe with its position.
const PLACES = new Map(JSON.parse(readFileSync(new URL('../base/land/places.json', import.meta.url), 'utf8'))
  .map(({ n, x, y }) => [n.toLowerCase(), { longitude: x, latitude: y }]));

export const placeNames = () => PLACES.keys();

// The position of a place: a town, a stronghold, a grove or a ruin.
// The name of a region gives the position of one of its towns. random gives numbers from 0 to 1, and decides which town.
export function positionOf(place, random) {
  const name = place.toLowerCase();
  if (REGIONS.includes(name)) {
    const towns = TOWNS.filter(({ region }) => region === name);
    return towns[Math.floor(random() * towns.length)];
  }
  const position = PLACES.get(name);
  if (!position) throw new Error(`The base has no place with the name ${place}`);
  return position;
}

// The accent list says which places have the accent of each sub-region. An accent starts with its region or its people, such as "tranelle-north".
const ACCENTS = linesOf('names/accents');
const parentOf = (accent) => accent.split('-')[0];

// The region of each town and city stands in the list of the provinces. That list also has folders that are no region, such as "groves" and "sorenai".
// The places of the Olmiri and the Sorenai belong to the people that their accent starts with.
// A place that has no region in the list of the provinces, or that speaks as another region, has it in the column other_region.
const provinces = linesOf('land/provinces').map(({ place, folder }) => [place, folder.split('/')[0]]).filter(([, region]) => REGIONS.includes(region));
const regions = new Map([...ACCENTS.map(({ accent, place }) => [place, parentOf(accent)]), ...provinces]);

// The towns of the Ondavan, the groves of the Olmiri and the settlements of the Sorenai that say which region a position belongs to.
// Most of them have the first words of their name.
export const TOWNS = linesOf('names/words-of-places').map(({ place, first_words: words, other_region: other }) => ({ region: other.toLowerCase() || regions.get(place), name: place, words: words || undefined, ...positionOf(place) }));

const KM_AROUND_THE_WORLD = 20000;

export function kilometers(a, b) {
  const rad = Math.PI / 180, [p, q] = [a.latitude * rad, b.latitude * rad];
  const cos = Math.sin(p) * Math.sin(q) + Math.cos(p) * Math.cos(q) * Math.cos((a.longitude - b.longitude) * rad);
  return Math.acos(Math.min(1, cos)) / (2 * Math.PI) * KM_AROUND_THE_WORLD;
}

// The four regions, the nearest first, each with the distance to its nearest town.
export function nearestRegions(position) {
  return REGIONS
    .map((region) => ({ region, km: Math.min(...TOWNS.filter((town) => town.region === region).map((town) => kilometers(position, town))) }))
    .sort((a, b) => a.km - b.km);
}

// The sub-regions, each with its parent, a region or a people, and the places that say where it is.
// A position's accent comes from the nearest sub-region, blended with the second nearest.
// The Olmiri and the Sorenai are sub-regions too, so their accents blend with the Ondavan around them.
export const SUB_REGIONS = {};
for (const { accent, place } of ACCENTS) (SUB_REGIONS[accent] ??= { parent: parentOf(accent), anchors: [] }).anchors.push(positionOf(place));

// The sub-regions, the nearest first, each with the distance to its nearest anchor.
// The haversine formula handles the date line automatically.
export function nearestSubRegions(position) {
  return Object.entries(SUB_REGIONS)
    .map(([name, sub]) => ({
      region: name,
      parent: sub.parent,
      km: Math.min(...sub.anchors.map((anchor) => kilometers(position, anchor))),
    }))
    .sort((a, b) => a.km - b.km);
}
