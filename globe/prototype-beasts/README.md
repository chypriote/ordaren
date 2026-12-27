# PROTOTYPE, throwaway: how do the seven huge beasts look and move?

A test for the ticket [How do the seven huge beasts look and move?](https://github.com/chypriote/ordaren/issues/103). It is not part of the globe, and it never goes to `main`.

Run it: `python3 -m http.server 8137` in the folder `globe/`, then open <http://localhost:8137/prototype-beasts/>.

- **The seven:** made with code from Nico's pictures (`beasts.js`). `sdf.js` turns each shape into a mesh with bones. A foot stands still on the ground until its next step.
- **Three ways each** for Zurragan, Ur and Amuruma, from near and from the moon.
- **Sizes are proposals**, guessed from the pictures. No page of the wiki gives one.
- **Placeholders, not facts:** the villages, the ground, the clothes, and the places on the globe.

`three.min.js` is Three.js (MIT). `small.js` and `models.js` use helpers from Mossmere (MIT, see `MOSSMERE-LICENSE.txt`). `moon.jpg` is made from the ground pictures of the globe.
