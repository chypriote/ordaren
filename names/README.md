# Names for people

Gives a name to a new person, from the place of birth, the people and the time. The rules and all big names are on the wiki page [Names of people](../wiki/pages/names-of-people.md). You need Node.js.

```
node names/names.mjs -83 -8 ondavan
node names/names.mjs -83 -8 ondavan 1900
```

1. The longitude and the latitude, as the globe shows them. West and south are below zero, so 83° W, 8° S is `-83 -8`.
2. The people: `ondavan`, `olmiri` or `sorenai`. Only the names of the Ondavan change with the position.
3. How many years ago the person was born. Without it, the person is of today.

In code: `personName({ longitude: -83, latitude: -8, people: 'ondavan', who: 'women' })`.

| File | What it holds |
| --- | --- |
| `big-names.mjs` | The names that most people give, in their old form, the most common first |
| `sounds.mjs` | How a name changes in each region, and when |
| `regions.mjs` | Finds the region of a position, from the towns in the wiki |
| `names.mjs` | Picks a name, or mixes two |
| `test.mjs` | Checks the names against the wiki: `node --test names/test.mjs` |

When you change a name, change it in `big-names.mjs` and on the wiki page.

The idea of one set of sounds for each language, and of a list where the first words come most often, is from [naming-language](https://github.com/mewo2/naming-language) by Martin O'Leary.
