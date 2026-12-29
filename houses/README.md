# House engine

Builds the accepted house models in Three.js and exports one model as GLB. It
uses the house plans and model forms in `world/models/buildings/`; it does not
make new house types or change their proportions beyond the four existing
models.

Serve the repository root, then open `houses/`:

```sh
python3 -m http.server
```

Choose a land, house, model A–D, and a height form when available. Choose a
seed for repeatable results. `Generate by land frequency` chooses a
house class using the accepted `of 20` frequency and chooses one of its four
modeled forms. `Download GLB` saves the displayed house without the preview
ground or lights.

## In Three.js

```js
import { createHouse, generateHouse, houseCatalog } from './houses/engine.mjs';

const house = createHouse({
  land: 'water',
  house: 'Normal house',
  variant: 'B',
  seed: 42,
});
scene.add(house);

// Pick a house class by its accepted frequency for this land.
scene.add(generateHouse({ land: 'water', seed: 42 }));
```

`land` accepts a catalog id or display name. `house` accepts its name or its
zero-based index in that land. `variant` is `A`, `B`, `C`, `D`, or an index from
0 to 3. `floorVariant` is zero-based and is available only for houses with
several height forms. The returned object is a Three.js `Group`; its
`userData` contains the selected land, house, plan, model, height form, and
seed.
