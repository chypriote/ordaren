# Names for people and places

Gives names to new people, towns, villages, rivers and mountains, from the place, the people and the time. It starts from old names and old words, and wears them down to the time that you ask for. The rules are on the wiki pages [Names of people](../wiki/pages/names-of-people.md) and [Names of new places](../wiki/pages/names-of-new-places.md). You need Node.js.

```
node names/names.mjs Tranelle ondavan today
node names/names.mjs Campouvre ondavan
node names/names.mjs -83 -8 ondavan
node names/names.mjs Campouvre ondavan -900
```

1. The place, or its position. A place is one of the four regions, or any city, village, stronghold, grove or ruin with a page in the wiki. A position is the longitude and the latitude, as the globe shows them. West and south are below zero, so 83° W, 8° S is `-83 -8`.
2. The people: `ondavan`, `olmiri` or `sorenai`. Only the names of the Ondavan change with the position.
3. The year, [counted from the first book of the orders](../wiki/pages/how-people-count-the-years.md). Years before the Book are below zero. `today`, or no year, is the year of today.

The old words of each place stand behind its name. Some towns are real ones that the wiki has, such as Tagnova (tagliata nova).

In code: `personName({ place: 'Campouvre', people: 'ondavan', who: 'women' })`, or `longitude` and `latitude` instead of `place`. Add `born: -900` for a year. For a place: `placeName({ kind: 'river', place: 'Tranelle', people: 'ondavan' })`, with `year: -900` for a year. The kind is `town` (also a village or a grove), `river` or `mountain`.

| File | What it holds |
| --- | --- |
| `big-names.mjs` | The names that most people give, in their old form, the most common first |
| `sounds.mjs` | How a name changes in each region, and when |
| `regions.mjs` | Finds the position of a place, the region of a position and the old words of the towns, from the wiki |
| `old-words.mjs` | What the first people said about rivers and mountains |
| `places.mjs` | How the old words of a place become its name |
| `names.mjs` | Picks a name, or mixes two |
| `test.mjs` | Checks the names against the wiki: `node --test names/test.mjs` |

When you change a name or an old word, change it in `big-names.mjs` or `old-words.mjs`, and on the wiki page.

The idea of one set of sounds for each language, and of a list where the first words come most often, is from [naming-language](https://github.com/mewo2/naming-language) by Martin O'Leary.
