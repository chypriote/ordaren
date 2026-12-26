// Where a place is, and which region of the Ondavan a position belongs to: the one with the nearest town.
import { existsSync, readFileSync } from 'node:fs';

const wiki = (file) => readFileSync(new URL(`../wiki/${file}`, import.meta.url), 'utf8');

// The position on the wiki page of a place: a city, a village, a stronghold, a grove or a ruin.
export function positionOf(place) {
  const page = `pages/${place.toLowerCase()}.md`;
  const found = existsSync(new URL(`../wiki/${page}`, import.meta.url)) && wiki(page).match(/([\d.]+)° ([EW]), ([\d.]+)° ([NS])/);
  if (!found) throw new Error(`The wiki has no place with the name ${place}`);
  const [, x, eastWest, y, northSouth] = found;
  return { longitude: eastWest === 'W' ? -x : +x, latitude: northSouth === 'S' ? -y : +y };
}

const REGIONS = ['tranelle', 'varagne', 'neresol', 'medrenne'];
const MIROVA_IS_IN = 'tranelle';

// The towns come from the list of all places in the wiki.
function readTowns() {
  const towns = [];
  let region;
  for (const line of wiki('chapters/08-all-places.md').split('\n')) {
    const [, indent, title, page] = line.match(/^( *)- \[(.+?)\]\(\.\.\/pages\/(.+?)\.md\)/) ?? [];
    if (!title) continue;
    if (!indent) {
      const first = title.match(/\w+/)[0].toLowerCase();
      region = first === 'mirova' ? MIROVA_IS_IN : REGIONS.find((name) => name === first);
    } else if (region) {
      towns.push({ region, ...positionOf(page) });
    }
  }
  return towns;
}
const TOWNS = readTowns();

// The angle between two positions, seen from the center of the world.
function distance(a, b) {
  const rad = Math.PI / 180, [p, q] = [a.latitude * rad, b.latitude * rad];
  const cos = Math.sin(p) * Math.sin(q) + Math.cos(p) * Math.cos(q) * Math.cos((a.longitude - b.longitude) * rad);
  return Math.acos(Math.min(1, cos));
}

// The two nearest regions, each with the distance to its nearest town.
export function nearestRegions(position) {
  return REGIONS
    .map((region) => ({ region, distance: Math.min(...TOWNS.filter((town) => town.region === region).map((town) => distance(position, town))) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 2);
}
