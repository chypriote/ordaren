// Where a place is, and which region of the Ondavan a position belongs to: the one with the nearest town.
import { existsSync, readFileSync } from 'node:fs';

const wiki = (file) => readFileSync(new URL(`../wiki/${file}`, import.meta.url), 'utf8');

// The position on the wiki page of a place: a city, a village, a stronghold, a grove or a ruin. A place without a page has its position on the globe.
// The name of a region gives the position of one of its towns. random gives numbers from 0 to 1, and decides which town.
export function positionOf(place, random) {
  if (REGIONS.includes(place.toLowerCase())) {
    const towns = TOWNS.filter(({ region }) => region === place.toLowerCase());
    return towns[Math.floor(random() * towns.length)];
  }
  const page = place.toLowerCase();
  if (!known.has(page)) known.set(page, readPosition(page));
  const position = known.get(page);
  if (!position) throw new Error(`The wiki has no place with the name ${place}`);
  return position;
}

// Each new person needs the position of a place, so a page is read only one time. Nobody changes a position.
const known = new Map();
function readPosition(page) {
  const file = `pages/${page}.md`;
  const found = existsSync(new URL(`../wiki/${file}`, import.meta.url)) && wiki(file).match(/([\d.]+)° ([EW]), ([\d.]+)° ([NS])/);
  if (!found) return onTheGlobe(page);
  const [, x, eastWest, y, northSouth] = found;
  return { longitude: eastWest === 'W' ? -x : +x, latitude: northSouth === 'S' ? -y : +y };
}

let places;
function onTheGlobe(name) {
  places ??= new Function(`${readFileSync(new URL('../globe/page/data.js', import.meta.url), 'utf8')}; return PLACES;`)();
  const place = places.find(({ n }) => n.toLowerCase() === name);
  return place ? { longitude: place.x, latitude: place.y } : null;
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

// Sub-regions of the Ondavan world, each with anchor points and a parent region or people.
// A position's accent comes from the nearest sub-region, blended with the second nearest.
// Anchors are representative coordinates from the globe, not necessarily towns.
// Olmiri and Sorenai are included as sub-regions so their accents blend with surrounding Ondavan areas.
export const SUB_REGIONS = {
  // Tranelle: the Mere and its shores
  'tranelle-mere': {
    parent: 'tranelle',
    anchors: [
      { longitude: -3.7, latitude: -2 },     // Lumera (island, shares with coast)
      { longitude: -9, latitude: 8.7 },      // Madrel (island, shares with coast)
      { longitude: 8.7, latitude: 4.9 },     // Porzate (island, shares with coast)
      { longitude: -13.7, latitude: 11.9 },  // Selmarc
      { longitude: 17.2, latitude: 4 },      // Caldrun
      { longitude: 1.2, latitude: -13.5 },   // Ulonda
      { longitude: 1.7, latitude: 18.2 },    // Tagnova
    ],
  },
  'tranelle-north': {
    parent: 'tranelle',
    anchors: [
      { longitude: -14.1, latitude: 17.4 },  // Vosperse
      { longitude: -12.2, latitude: 14.6 },  // Bomola
      { longitude: 16.2, latitude: 18.6 },   // Boccalt
    ],
  },
  'tranelle-southwest': {
    parent: 'tranelle',
    anchors: [
      { longitude: -32, latitude: -16 },     // Valmor
      { longitude: -2.3, latitude: -17.9 },  // Bonripos
      { longitude: -16.5, latitude: -12.6 }, // Ferrun
    ],
  },
  'tranelle-southeast': {
    parent: 'tranelle',
    anchors: [
      { longitude: 48.3, latitude: -15.4 },  // Vorbort
      { longitude: 41, latitude: -8.5 },     // Coflens
      { longitude: 19.9, latitude: -14.4 },  // Narmay
      { longitude: 46.4, latitude: -25 },    // Timpoz
    ],
  },
  'tranelle-mirova': {
    parent: 'tranelle',
    anchors: [
      { longitude: 32.6, latitude: -21.6 },  // Ovarim
      { longitude: 38.4, latitude: -21.3 },  // Piassut
    ],
  },

  // Varagne: the great lake and the farm valleys
  'varagne-lakes': {
    parent: 'varagne',
    anchors: [
      { longitude: -155.8, latitude: 0.6 },  // Solvano
      { longitude: -164.7, latitude: -9.6 }, // Labrig
      { longitude: -155.3, latitude: -18.1 },// Quires
      { longitude: -155.9, latitude: -6.6 }, // Ridouge
    ],
  },
  'varagne-valleys': {
    parent: 'varagne',
    anchors: [
      { longitude: -76, latitude: 19 },      // Benarve
      { longitude: -81.8, latitude: -9.6 },  // Campouvre
      { longitude: -86, latitude: 22.5 },    // Luscet
      { longitude: -107, latitude: 5 },      // Vauquet
      { longitude: -93.4, latitude: 6.4 },   // Maigel
    ],
  },
  'varagne-foldhills': {
    parent: 'varagne',
    anchors: [
      { longitude: -137.6, latitude: -9.2 }, // Tabui
      { longitude: -112.5, latitude: -17 },  // Centelay
      { longitude: -136.6, latitude: -32.6 },// Durrive
    ],
  },

  // Neresol: the volcano belt
  'neresol-west': {
    parent: 'neresol',
    anchors: [
      { longitude: 81.9, latitude: 21 },     // Bandur
      { longitude: 83.8, latitude: -14 },    // Zommar
      { longitude: 93.8, latitude: 5.2 },    // Galzot
      { longitude: 77.1, latitude: 34 },     // Bangald
      { longitude: 76.3, latitude: -28 },    // Vannot
    ],
  },
  'neresol-steppes': {
    parent: 'neresol',
    anchors: [
      { longitude: 103.7, latitude: 27.1 },  // Girest
      { longitude: 122, latitude: 28.8 },    // Bevvig
      { longitude: 103.4, latitude: 12 },    // Mezzau
    ],
  },
  'neresol-east': {
    parent: 'neresol',
    anchors: [
      { longitude: 142, latitude: -5 },      // Gadolz
      { longitude: 110.9, latitude: -17.9 }, // Ruvalda
    ],
  },

  // Medrenne: the high range
  'medrenne-farnorth': {
    parent: 'medrenne',
    anchors: [
      { longitude: -175.8, latitude: 45.8 }, // Petroz clan (cold north)
    ],
  },
  'medrenne-north': {
    parent: 'medrenne',
    anchors: [
      { longitude: -160, latitude: 26 },     // Fierpel
      { longitude: -167.2, latitude: 37.2 }, // Barlegne
      { longitude: -151.2, latitude: 37.2 }, // Fincrev
      { longitude: -168.1, latitude: 39.6 }, // Solnar clan
      { longitude: -163.8, latitude: 39.5 }, // Brandig clan
    ],
  },
  'medrenne-shared': {
    parent: 'medrenne',
    anchors: [
      { longitude: -131, latitude: 19 },     // Permol
      { longitude: -165.3, latitude: 17.6 }, // Crizev clan (north of great lake)
    ],
  },
  'medrenne-southwest': {
    parent: 'medrenne',
    anchors: [
      { longitude: 155.4, latitude: 23.6 },  // Cadorle
      { longitude: 157.7, latitude: 13.1 },  // Attenport
      { longitude: 173, latitude: 4 },       // Cantermon
      { longitude: 176.8, latitude: 31.5 },  // Sevin clan
    ],
  },

  // Olmiri groves: northern forest, blends with Tranelle north
  olmiri: {
    parent: 'olmiri',
    anchors: [
      { longitude: -14, latitude: 32 },      // Umbraprim
      { longitude: -30, latitude: 29 },      // Pluvisem
      { longitude: 18, latitude: 33 },       // Acolinoi
      { longitude: 50.1, latitude: 35.9 },   // Tornasel
      { longitude: 3, latitude: 25.5 },      // Fermafoi
      { longitude: 36, latitude: 40.3 },     // Nebianova
    ],
  },

  // Sorenai settlements: southern and eastern lands, blends with Tranelle southeast and Mirova
  sorenai: {
    parent: 'sorenai',
    anchors: [
      { longitude: 24.6, latitude: -72.4 },  // Nemuriz
      { longitude: 29, latitude: -37.1 },    // Sorenamai
      { longitude: 69, latitude: -56.5 },    // Mamenoga
      { longitude: 63, latitude: -61 },      // Nunosemi
      { longitude: 58, latitude: -65.5 },    // Baitegan
      { longitude: 38.7, latitude: -25.7 },  // Modorumi (at Mirova)
      { longitude: 43, latitude: -51.5 },    // Anganato
      { longitude: 32, latitude: -56.5 },    // Shionate
      { longitude: 24.6, latitude: -68.3 },  // Oremul
      { longitude: 167.2, latitude: -46.6 }, // Meonangi
      { longitude: -175.2, latitude: -69 },  // Benisho
      { longitude: -74.5, latitude: -66.4 }, // Mizubari
    ],
  },
};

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
