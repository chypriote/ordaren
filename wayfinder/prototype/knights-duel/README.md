# Prototype: knights and a duel (throwaway)

It answers two questions: do knights made of separate parts move well enough (issue 101), and how do you watch a duel (issue 143)? Never merge it to `main`.

Start it with `python3 -m http.server` in this folder and open the page. Check the movement with `node --import ./hook.mjs check.mjs`.

- `body.js`: the skeleton. `fight.js`: the duel and the five strong blows. `cloth.js`: cloak and plume.
- `armor.js`: the parts of the armor and the swords. `knight.js`: puts them on the bones, with the look of each order. `look.js`: materials.
- `place.js`: the mountain road and the arena. `main.js`: cameras, replay and controls.
