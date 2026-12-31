# Names for people and places

Gives names to new people, towns, villages, rivers and mountains, from the place, the people and the time. It starts from old names and old words, and wears them down to the time that you ask for. The rules are on the wiki pages [Names of people](../wiki/names/names-of-people.md) and [Names of new places](../wiki/names/names-of-new-places.md). You need Node.js.

```
node names/names.mjs Tranelle ondavan today
node names/names.mjs Campouvre ondavan
node names/names.mjs -83 -8 ondavan
node names/names.mjs Campouvre ondavan -900
```

1. The place, or its position. A place is one of the four regions, or any city, village, stronghold, grove or ruin on the globe. A position is the longitude and the latitude, as the globe shows them. West and south are below zero, so 83° W, 8° S is `-83 -8`.
2. The people: `ondavan`, `olmiri` or `sorenai`. Only the names of the Ondavan change with the position.
3. The year, [counted from the first book of the orders](../wiki/nature/how-people-count-the-years.md). Years before the Book are below zero. `today`, or no year, is the year of today.

The old words of each place stand behind its name. Some are the words of real towns, such as Tagnova (tagliata nova).

## In code

```js
import { personName, placeName, batchPlaceNames } from './names.mjs';

// A person's name
personName({ place: 'Campouvre', people: 'ondavan', who: 'women' });
personName({ longitude: -81.8, latitude: -9.6, people: 'ondavan', who: 'men', born: -900 });

// A place name
placeName({ kind: 'town', place: 'Tranelle', people: 'ondavan' });
placeName({ kind: 'river', place: 'Tranelle', people: 'ondavan', year: -900 });

// With a seed for reproducible results (uses the world's chance generator)
placeName({ place: 'Tranelle', seed: 42 });

// Batch generation: N unique names at once
batchPlaceNames({ count: 50, seed: 1, place: 'Tranelle' });

// With a category for semantically appropriate words
placeName({ place: 'Tranelle', category: 'water' });  // water-related words
placeName({ place: 'Tranelle', category: 'stone' });  // stone/earth words

// With constraints
placeName({ place: 'Tranelle', syllables: [2, 3], maxLength: 8 });
placeName({ place: 'Tranelle', avoid: ['Tagnova', 'Campouvre'] });
```

### Options for `placeName` and `batchPlaceNames`

| Option | Type | Description |
| --- | --- | --- |
| `kind` | `'town'` \| `'river'` \| `'mountain'` | What kind of place (default: `'town'`) |
| `place` | string | A place name or region name |
| `longitude`, `latitude` | number | Position on the globe (alternative to `place`) |
| `people` | `'ondavan'` \| `'olmiri'` \| `'sorenai'` | Which people names it (default: `'ondavan'`) |
| `year` | number | Year counted from the first book (default: today = 1041) |
| `seed` | number | Seed for the world's chance generator, for reproducible results |
| `category` | string | Word category from `CATEGORIES`: `water`, `stone`, `color`, `size`, `quality`, `shape`, `light`, `life` |
| `syllables` | `[min, max]` | Constrain the number of syllables in the result |
| `maxLength` | number | Maximum character length of the result |
| `avoid` | string[] | Names to exclude from generation |
| `count` | number | Number of names to generate (only for `batchPlaceNames`) |

### Looking up existing names

```js
import { formsOf, explainName, findByName, canGenerate } from './names.mjs';

// All possible modern forms of an old phrase (deterministic)
formsOf('tagliata nova', 'tranelle');  // → ['Tagnova', 'Tagnova', ...]

// Look up a known place: its old words, region, and all possible forms
explainName('Tagnova');
// → { name: 'Tagnova', oldWords: 'tagliata nova', region: 'tranelle',
//     forms: ['Tagnova', ...], reachable: true, ... }

// Reverse lookup: which known towns' old words could produce this name?
findByName('Tagnova');
// → [{ name: 'Tagnova', oldWords: 'tagliata nova', region: 'tranelle' }]

// Can the generator produce a specific name at a place? (tries 3000 times by default)
canGenerate('Tagnova', { place: 'Tranelle' });  // → true
```

## Categories

The `CATEGORIES` export in `old-words.mjs` holds word pools organized by meaning, with variants for each people:

- **water** — rivers, seas, ports, waves
- **stone** — rocks, earth, mountains, sand
- **color** — colors and shades
- **size** — large, small, long, short, etc.
- **quality** — good, bad, strong, weak, etc.
- **shape** — round, pointed, curved, etc.
- **light** — bright, dark, hot, cold, etc.
- **life** — living, dying, growing, sleeping, etc.

## File overview

| File | What it holds |
| --- | --- |
| `big-names.mjs` | The names that most people give, in their old form, the most common first |
| `sounds.mjs` | How a name changes in each region, and when |
| `regions.mjs` | Finds the position of a place, the region of a position and the first words of the towns, from the base |
| `base.mjs` | Reads the lists in [`base/names/`](../base/README.md) |
| `pages.mjs` | Lists the pages of the wiki, for the test |
| `old-words.mjs` | What the first people said about rivers and mountains, plus categorical word pools |
| `places.mjs` | How the old words of a place become its name |
| `names.mjs` | Picks a name, mixes two, batch-generates with seeds and constraints, looks up existing names |
| `test.mjs` | Checks the names, and that the pages of the wiki have the same ones: `node --test names/test.mjs` |

When you change a name or an old word, change it in `big-names.mjs` or `old-words.mjs`, and on the wiki page. When a new animal, plant, river, order or clan gets a name, add it to `base/names/taken-names.csv`. When a place gets its first words, add them to `base/names/words-of-places.csv`.

The idea of one set of sounds for each language, and of a list where the first words come most often, is from [naming-language](https://github.com/mewo2/naming-language) by Martin O'Leary.

Seeded randomness uses the world's chance generator at `world/scripts/shared/chance.mjs`, so the same seed gives the same names across the whole world simulation.
