# The 3D models

The models that Nico accepted for the living world. Code makes each one with Three.js. A page shows each group of models. The great swords are also `.glb` files in [`swords/glb/`](swords/glb/), and the regular swords in [`swords/regular/glb/`](swords/regular/glb/), for a 3D editor. To make those files again, open `swords/?export` or `swords/regular/?export`. When a model and the [wiki](../../wiki/README.md) do not agree, the wiki is right.

Start `python3 -m http.server` in the root of the repository, then open a page:

| Page | What it shows | Only an example, not decided |
| --- | --- | --- |
| [`beasts/`](http://localhost:8000/world/models/beasts/) | The [seven huge beasts](https://github.com/chypriote/ordaren/issues/103), from near and from the moon | Villages, ground, clothes, places on the globe |
| [`beasts/fights.html`](http://localhost:8000/world/models/beasts/fights.html) | [Issurit and Ur in a fight](https://github.com/chypriote/ordaren/issues/140) | Villages, camp, number of people, clothes, length of the fight |
| [`hunters/`](http://localhost:8000/world/models/hunters/) | The [six animals that hunt on the roads](https://github.com/chypriote/ordaren/issues/150) | Clothes, knight, carts, number of people, ground, speed of the animals, order of the attack |
| [`peoples-and-trees/`](http://localhost:8000/world/models/peoples-and-trees/) | The [Olmiri, the Sorenai, the Olmari and the Olmalbi](https://github.com/chypriote/ordaren/issues/104) | Clothes, blade, basket, bow, ground, places of the houses and bridges |
| [`buildings/houses.html`](http://localhost:8000/world/models/buildings/houses.html) | The [75 houses](https://github.com/chypriote/ordaren/issues/118) of all lands, four models of each | |
| [`buildings/special.html`](http://localhost:8000/world/models/buildings/special.html) | The [special buildings](https://github.com/chypriote/ordaren/issues/121), such as castles, inns and bridges | |
| [`buildings/towns.html`](http://localhost:8000/world/models/buildings/towns.html) | [Nine towns as miniatures](https://github.com/chypriote/ordaren/issues/142), and the [buildings of four towns](https://github.com/chypriote/ordaren/issues/141) | |
| [`swords/`](http://localhost:8000/world/models/swords/) | The [great swords of the five schools](https://github.com/chypriote/ordaren/issues/199), three blades and three hilts for each school | Sizes, materials, engravings, the person for size |
| [`swords/regular/`](http://localhost:8000/world/models/swords/regular/) | The [regular swords](https://github.com/chypriote/ordaren/issues/199): a long sword, a court sword and two wooden practice swords | Sizes, materials, the person for size |
| [`cities/`](http://localhost:8000/world/models/cities/) | [All 21 cities, the six groves and the three Sorenai cities](https://github.com/chypriote/ordaren/issues/179). In a city, one house stands for 10 houses | Distance of rivers and hills, number of ships and people, color of the flowers at Pluvisem |
| [`valmor/`](http://localhost:8000/world/models/valmor/) | The [look of the close view](https://github.com/chypriote/ordaren/issues/33): Valmor with its people | Shapes of the castle, gates, halls and knights, place of the duel, clothes |
| [`sky/`](http://localhost:8000/world/models/sky/) | The [sky, the weather and the seasons](https://github.com/chypriote/ordaren/issues/184) on Valmor. It uses the plan of `valmor/` | Fog in the hollow, place of the grass fire, number of people outside. The northern storm, forest rain, melt, dry season and grass fire do not happen at Valmor |
| [`land/`](http://localhost:8000/world/models/land/) | The [look of the wild land](https://github.com/chypriote/ordaren/issues/65): five pieces of the globe | Shape of the volcano, lava, crystals, sacred tree, stilt houses, outpost, clothes |

- `lib/` holds what several pages use. `three.min.js` is Three.js (MIT). `small.js`, `shapes.js` and the files `lens.js` and `surfaces.js` in `valmor/` and `sky/` use code from Mossmere (MIT, see `lib/MOSSMERE-LICENSE.txt`).
- The pages of the swords (great and regular) and the cities and the three pages of the buildings load Three.js and their fonts from the internet. The cities use the houses and special buildings of `buildings/` and the trees of `peoples-and-trees/`.
- `land/spots.js` is cut out of the globe. When the globe changes there, run `python3 extract.py` in `land/`.
- `beasts/moon.jpg` is made from the ground pictures of the globe.
