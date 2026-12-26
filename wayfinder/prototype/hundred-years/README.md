# Prototype: a hundred years of Ordaren

Throwaway code for the ticket "Do the rules give a believable hundred years?" (issue 29). It is never merged, and nothing in it is a fact of the wiki.

- `node build.mjs` writes `hundred-years.html`. Open that file in a browser and read the stories.
- `node run.mjs 200` prints what 200 histories have in common. `WIKI=1 node run.mjs 200` uses the numbers of the wiki without my changes.
- `node run.mjs 1 7 2` prints the important events of story 7.
- `rules.mjs` holds the causes. `data.mjs` reads `wiki/numbers/`.
