# Prototype: Olmiri, Sorenai and the great trees

Throwaway code. It answers one question of the wayfinder map: [How do the Olmiri, the Sorenai and the great trees look?](https://github.com/chypriote/ordaren/issues/104) It stays on its branch and never goes to `main`.

## Run it

`python3 -m http.server 8140` in this folder, then open <http://localhost:8140>. There is nothing to install or build.

Five places: Olmiri, Sorenai, Olmari, Olmalbi, and Olmiri who move through the branches. Each has a day and a night. The Olmari has three crowns, the Olmalbi three lights at night, and the branches four ways to move.

## Placeholders, not facts

- Cut and colors of the clothes, shape of the Sorenai blade, basket, bow and quiver.
- Ground, stumps in the salt, places of the houses and bridges.
- Olmari 86 m and Olmalbi 138 m: one height inside the range of the wiki.
- Leaves of the Olmari up to 7 m and fruit of about 1 m: measured on the picture, the wiki gives no size.

## Files

`person.js` both peoples, `heads.js` their heads, `poses.js` movement, `course.js` the way through the branches, `trees.js` both trees, `scenes.js` the five places, `sky.js` sky and glow, `sdf.js` and `skin.js` surfaces, `main.js` camera and buttons. `small.js` holds helpers from Mossmere (MIT, see `MOSSMERE-LICENSE.txt`). `sign.png` comes from the wiki picture of the clan symbol.
