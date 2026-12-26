# PROTOTYPE, throwaway: how does code draw the land far from a town?

A test for the ticket [How does code draw the land far from a town?](https://github.com/chypriote/ordaren/issues/65). It is not part of the globe, and it never goes to `main`.

Run it: `python3 -m http.server 8137` in the folder `globe/`, then open <http://localhost:8137/prototype-land/>.

It shows five places, each a piece of 640 km cut out of the globe: crevices, a volcano, the great forest, the shore of the Mere and the old low range. The bar at the bottom changes the way to draw: A true size, B miniature, C painted ground.

- **From the globe** (`extract.py` makes `spots.js`): heights each 10 km, kinds of land, shores, forests, lake levels, rivers, roads, villages, volcanoes.
- **Invented by code** (`land.js`): all that is smaller. The same place always gives the same ground.
- **Placeholders, not facts:** depth of the crevices and of the tide, shape of the volcano, lava, crystals, sacred tree, stilt houses, outpost, clothes.

`three.min.js` is Three.js (MIT). `small.js` and `models.js` use helpers from Mossmere (MIT, see `MOSSMERE-LICENSE.txt`).
