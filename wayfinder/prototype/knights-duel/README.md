# Prototype: one knight, two knights, and a duel (throwaway)

It answers five questions: do knights made of separate parts move well enough (issue 101), does one knight have every movement that the duel rules need, do the swords of two knights really meet in each combination of moves, does a sword ever go through a knight, and how do you watch a duel (issue 143)? Never merge it to `main`.

Start it with `python3 -m http.server` in this folder and open the page.

- `moves.js`: every movement of one body. Each one takes 1.75 s, starts in a stance and ends in a stance. A quick blow arrives at 0.5 s, a strong blow at 1.0 s. `film([{ move: 'strong', school: 'wood' }, { move: 'parry', school: 'fire', k: .5 }])` gives the place of each bone for each frame. `moveFor(...)` turns one exchange of `world/scripts/war/duel.mjs` into a movement.
- `clash.js`: two knights in one exchange. `exchange(a, b)` says what must touch and when (from the duel rules). `bakePair(ex, meet)` moves hands, blades, hips and distance a little, so that it really touches and no sword goes through a sword or a body. `meets.js` holds the solution of each of the 105 combinations.
- `cues.json`: where the hand, the blade and the hips are at the sign and at the contact of each strong blow and parry. Written by `node cues.mjs`. A surge starts from there. In a pair, the contact moves a little: read `hits` of `bakePair`.
- `hull.js`: the true size of each piece of armor and of each sword, read from `armor.js`. `settle.js`: moves the right hand, the blade, the hips, the free arm and the elbow in each frame until each sword stays 1 cm away from both knights and above the ground, and still arrives where it must hit.
- `settled-pairs.js`, `settled-duel.js`, `settled-row.js`: the finished result of `settle.js`. The page only plays it. Written by `node write-settled.mjs`.
- `body.js`: the skeleton. `fight.js`: stances, curves and the duel of the page. `cloth.js`: cloak and plume. `words.js`: the text beside each movement.
- `armor.js`: the parts of the armor and the swords. `knight.js`: puts them on the bones, with the look of each order. `look.js`: materials.
- `place.js`: the mountain road and the arena. `main.js`: cameras, replay and controls.

## The checks

- `node check-through.mjs`: is a sword in the armor of a knight? It looks at the drawn blade, guard and pommel against the drawn armor, at the own body and at the enemy, in each frame and at two moments between two frames. `one`, `two`, `duel` or `row` checks only that part.
- `node check-clash.mjs`: do the swords meet in each of the 105 combinations, and does each blow arrive?
- `node check-moves.mjs`: does an arm, a leg or a wrist go too far? Is the blade under the ground?
- `node duel-check.mjs <git ref>`: plays 2,000 duels of the real script and looks for an exchange without a movement.
- `node check.mjs`: checks the arms, legs and blades of the duel of the page.

## After a change

- **Color, cloak, plume, or armor of the same size:** nothing to do.
- **Thicker armor, another helmet or another sword (`armor.js`), or a stance or movement (`fight.js`, `moves.js`):** run these in this order. All of them together take about 25 minutes on four processor cores. Nobody has to watch them.
  1. `node check-clash.mjs again` keeps each good solution in `meets.js` and looks for a new one for the others. (`write` starts from nothing.)
  2. `node write-settled.mjs` writes the three `settled-*.js` files.
  3. `node cues.mjs` writes `cues.json`.
  4. All the checks.
- **Another body (longer arms, a giant):** the same, but some poses in `moves.js` may need work by hand. Not tested.
