// Where a place is, and which region of the Ondavan a position belongs to: the one with the nearest town.
import { existsSync, readFileSync } from 'node:fs';

const wiki = (file) => readFileSync(new URL(`../wiki/${file}`, import.meta.url), 'utf8');

// The position on the wiki page of a place: a city, a village, a stronghold, a grove or a ruin.
// The name of a region gives the position of one of its towns. random gives numbers from 0 to 1, and decides which town.
export function positionOf(place, random) {
  if (REGIONS.includes(place.toLowerCase())) {
    const towns = TOWNS.filter(({ region }) => region === place.toLowerCase());
    return towns[Math.floor(random() * towns.length)];
  }
  const page = `pages/${place.toLowerCase()}.md`;
  const found = existsSync(new URL(`../wiki/${page}`, import.meta.url)) && wiki(page).match(/([\d.]+)° ([EW]), ([\d.]+)° ([NS])/);
  if (!found) throw new Error(`The wiki has no place with the name ${place}`);
  const [, x, eastWest, y, northSouth] = found;
  return { longitude: eastWest === 'W' ? -x : +x, latitude: northSouth === 'S' ? -y : +y };
}

const REGIONS = ['tranelle', 'varagne', 'neresol', 'medrenne'];
const MIROVA_IS_IN = 'tranelle';

// The towns of the Ondavan, the groves of the Olmiri and the settlements of the Sorenai come from the list of all places in the wiki. Most pages tell the first words of the name.
function readTowns() {
  const towns = [];
  let region;
  for (const line of wiki('chapters/08-all-places.md').split('\n')) {
    const [, indent, title, page] = line.match(/^( *)- \[(.+?)\]\(\.\.\/pages\/(.+?)\.md\)/) ?? [];
    if (!title) continue;
    if (!indent) {
      region = title === 'Mirova' ? MIROVA_IS_IN : [...REGIONS, 'olmiri', 'sorenai'].find((name) => title.toLowerCase().includes(name));
    } else if (region) {
      const [, words] = wiki(`pages/${page}.md`).match(/Name: from ["“](.+? .+?)[,"”]*["”]/) ?? [];
      towns.push({ region, name: title, words: words?.toLowerCase().replace(',', ''), ...positionOf(page) });
    }
  }
  return towns;
}
export const TOWNS = readTowns();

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
