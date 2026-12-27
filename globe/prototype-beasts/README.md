# PROTOTYPE, throwaway: how do the seven huge beasts look and move?

A test for the ticket [How do the seven huge beasts look and move?](https://github.com/chypriote/ordaren/issues/103). It is not part of the globe, and it never goes to `main`.

Run it: `python3 -m http.server 8137` in the folder `globe/`, then open <http://localhost:8137/prototype-beasts/>.

- **The seven:** made with code from Nico's pictures (`beasts.js`). `sdf.js` turns each shape into a mesh with bones. A foot stands still on the ground until its next step.
- **Chosen by Nico after version 1** (commit e64034c shows all the ways): near, Zurragan shows its shape only in a flash, the land goes grey near Ur, and Amuruma is hot air. From the moon, Zurragan is only flashes, rings run inwards to Ur, and the land bends around Amuruma. After version 2, Nico also chose the sizes: Undamur 150 m high, Zurragan, Issurit, Ur and Domurdom as in version 2, Amuruma half of it. All but Eolur are right in version 3 (commit e226f5f). From four models of Eolur (commit bf9fa2b), Nico chose the leaking sac, but clear, with more bends in the legs and more appendices. The appendices are on one body below, and the sac on top is a small water balloon that swells, shrinks and changes its shape.
- **The wiki does not give these sizes yet.**
- **Placeholders, not facts:** the villages, the ground, the clothes, and the places on the globe.

`three.min.js` is Three.js (MIT). `small.js` and `models.js` use helpers from Mossmere (MIT, see `MOSSMERE-LICENSE.txt`). `moon.jpg` is made from the ground pictures of the globe.
