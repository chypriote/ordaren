# Prototype: a hundred years of Ordaren

Throwaway code for the ticket "Do the rules give a believable hundred years?" (issue 29). It is never merged, and nothing in it is a fact of the wiki.

- `node build.mjs` writes `hundred-years.html`. Open that file in a browser and read the stories.
- `node run.mjs 1 7 2` prints the important events of century 7. `node run.mjs 200` prints what 200 centuries have in common.
- `rules.mjs` holds the causes. `stories.mjs` holds magic, sicknesses and fights. `epics.mjs` holds the great stories, and who stands next to whom. `turns.mjs` runs the events of the accepted list, which are in `turns-a.mjs`, `turns-b.mjs` and `turns-c.mjs`. `wide.mjs` holds what crosses the regions: realms abroad, the islands, orders in towns, faiths and pilgrims. `data.mjs` reads `wiki/numbers/`.
