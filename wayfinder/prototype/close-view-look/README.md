# Prototype: three looks for the close view

Throwaway. It answers [What does the close view look like?](https://github.com/chypriote/ordaren/issues/33) and never goes to `main`.

Run: `python3 -m http.server` in this folder, then open http://localhost:8000/#ink (or `#flat`, `#model`).

- `scene.js` holds the street and moves the people. It knows nothing about the looks.
- `flat.js`, `ink.js` and `model.js` each draw the same scene.
- `iso.js` holds the one rule for all pictures: camera 30 degrees above the ground, ground turned by 45 degrees, light from the left.
- `three.min.js` is Three.js 0.188.0 (MIT). `severast-knight.webp` is a drawing by Nico.

The houses, the plan of the street and the number of people are placeholders. They are not facts of Ordaren.

## In the manner of Mossmere

Nico wants the close view like [Mossmere](https://github.com/emollick/mossmere). The folder `mossmere-way/` shows the decided plan of Valmor as small 3D models with Three.js. Run `python -m http.server` in that folder and open the page. `lens.js` and `surfaces.js` come from Mossmere (MIT licence, see `MOSSMERE-LICENSE.txt`). The shape of the castle, the gates and the clothes are placeholders, not facts.

The buttons change the style of the people (`people.js`: Nico's plate, figurines, tall and grand, carved wood) and of the picture (miniature, clear air, low sun, painted). The bodies follow `wiki/pages/ondavan.md`. The cuts and colours of the clothes are proposals.
