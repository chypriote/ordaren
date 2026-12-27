# Prototype: one knight, two knights, and a duel (throwaway)

It answers four questions: do knights made of separate parts move well enough (issue 101), does one knight have every movement that the duel rules need, do the swords of two knights really meet in each combination of moves, and how do you watch a duel (issue 143)? Never merge it to `main`.

Start it with `python3 -m http.server` in this folder and open the page.

- `moves.js`: every movement of one body. Each one takes 1.75 s, starts in a stance and ends in a stance. A quick blow arrives at 0.5 s, a strong blow at 1.0 s. `film([{ move: 'strong', school: 'wood' }, { move: 'parry', school: 'fire', k: .5 }])` gives the place of each bone for each frame. `moveFor(...)` turns one exchange of `world/scripts/war/duel.mjs` into a movement.
- `clash.js`: two knights in one exchange. `exchange(a, b)` says what must touch and when (from the duel rules). `bakePair(ex, meet)` moves hands, blades, hips and distance a little, so that it really touches and no sword goes through a sword or a body. `meets.js` holds the solution of each of the 105 combinations. `node check-clash.mjs` measures them all (about a minute), and `node check-clash.mjs write` also writes `meets.js`. Run it again after a change of `moves.js` or `fight.js`.
- `cues.json`: where the hand, the blade and the hips are at the sign and at the contact of each strong blow and parry. Written by `node cues.mjs`. A surge starts from there. In a pair, the contact moves a little: read `hits` of `bakePair`.
- `node check-moves.mjs`: looks for arms, legs and wrists that go too far, in every movement. `node duel-check.mjs <git ref>`: plays 2,000 duels of the real script and looks for an exchange without a movement. `node check.mjs`: checks the duel of the page.
- `body.js`: the skeleton. `fight.js`: stances, curves and the duel of the page. `cloth.js`: cloak and plume. `words.js`: the text beside each movement.
- `armor.js`: the parts of the armor and the swords. `knight.js`: puts them on the bones, with the look of each order. `look.js`: materials.
- `place.js`: the mountain road and the arena. `main.js`: cameras, replay and controls.
