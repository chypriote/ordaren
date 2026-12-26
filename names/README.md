# Names for people

Gives a name to a new person, for each of the four regions of the Ondavan, the Olmiri and the Sorenai. The rules and all big names are on the wiki page [Names of people](../wiki/pages/names-of-people.md). You need Node.js.

```
node names/names.mjs varagne
node names/names.mjs varagne 1900
```

The first line gives people of today. The second line gives people who were born 1,900 years ago. The regions are `tranelle`, `varagne`, `neresol`, `medrenne`, `olmiri` and `sorenai`. In code, use `personName('varagne', 'women')`.

| File | What it holds |
| --- | --- |
| `big-names.mjs` | The names that most people give, in their old form, the most common first |
| `sounds.mjs` | How a name changes in each region, and when |
| `names.mjs` | Picks a name, or mixes two |
| `test.mjs` | Checks the names against the wiki: `node --test names/test.mjs` |

When you change a name, change it in `big-names.mjs` and on the wiki page.

The idea of one set of sounds for each language, and of a list where the first words come most often, is from [naming-language](https://github.com/mewo2/naming-language) by Martin O'Leary.
