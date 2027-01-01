# The base

The store of values of Ordaren. This is the lowest layer: it takes its facts from no other folder, and the world scripts, the wiki and the compendium build on it. [Which source wins](../README.md#which-source-wins) says how the layers work. The base is for the DM only, because [people.csv](first-day/people.csv) holds secrets.

| Folder | What it holds |
| --- | --- |
| [`first-day/`](first-day/) | The people, places, prices, roads, orders and quarrels on the first day of the living world, as plain CSV files. [Numbers for the living world](../wiki/chapters/20-numbers-for-the-living-world.md) explains each list |
| [`land/`](land/) | The land of today, as JSON files with one thing on each line. The globe, the world scripts and the name generator read it |
| [`names/`](names/) | What the name generator starts from. [words-of-places.csv](names/words-of-places.csv) has the first words of the places. `other_region` is for a place without a line in the list of the provinces, or that counts as another region than its province. [accents.csv](names/accents.csv) says which places have each accent. A place between two of them speaks a mix. The accents are not the provinces of [provinces.csv](land/provinces.csv), which has the region of each town. [taken-names.csv](names/taken-names.csv) has the names of animals, plants, rivers, orders and clans, so that nothing else gets them. A place on the globe needs no line there |
| [`rules/`](rules/) | Rules that never change by themselves. [Dueling rules](rules/rules-of-an-exchange.md) has the rules of a duel, and `dueling/` has their tables and numbers. [numbers.csv](rules/numbers.csv) has single numbers, such as the days in a year. [presets.csv](rules/presets.csv) has the presets that a history can start with |

**How to change a value:** change it here first. Then run the tests of the [living world](../world/README.md), and correct each page of the wiki and the compendium that states it.

## The land

| File | What a line holds |
| --- | --- |
| [places.json](land/places.json) | A place: its name `n`, its position in degrees `x` and `y`, its kind `t` and `k`, its height `h`, its order `o`, its region `r`, and the text `l` of its card on the globe. The number of people stands in [places.csv](first-day/places.csv) |
| [roads.json](land/roads.json) | A road: its name `n`, its order `o`, its ends `a` and `b`, the stops between them `v`, the km between the stops `s`, its line `p` in degrees, and its carts in a year `c` |
| [villages.json](land/villages.json) | A village, a camp or an inn: longitude and latitude, both times 20, and its kind |
| [paths.json](land/paths.json) | A footpath: its first point in degrees times 100, then the step to each next point |
| [rivers.json](land/rivers.json) | The line of a great river with a name |
| [provinces.csv](land/provinces.csv) | The folder of each town and city in the wiki, `wiki/places/<folder>/`: its region and, where there is one, its sub-region. Grassaut is alone in `other/`. The groves of the Olmiri are in `groves/`, and the Sorenai places are in `sorenai/`. Accepted by Nico on 2026-12-30 |

`globe/land.py` reads and writes these files. The heights and the kind of ground stand in `globe/page/height.png`, and the lines of all rivers in `globe/build/rivers.json`.

## Lists that a script calculates

Do not change these numbers by hand, because the next run of the script writes them again. They stand here until they get files of their own.

| List | What is calculated | Script |
| --- | --- | --- |
| [places.csv](first-day/places.csv) | The people, fields, food and money of each town and city. Strongholds, islands, groves and the Sorenai keep the numbers that they have | `globe/town_numbers.py` |
| [roads.csv](first-day/roads.csv) | The roads without a name | `globe/town_numbers.py` |
| [roads.json](land/roads.json) | The carts `c` | `globe/town_numbers.py` |
| [villages-of-the-lords.csv](first-day/villages-of-the-lords.csv) | The whole list | `globe/build/lords.mjs` |
| [villages-of-the-towns.csv](first-day/villages-of-the-towns.csv) | The whole list | `globe/town_lands.py` |
| [ties.csv](first-day/ties.csv) | The whole list | `globe/town_lands.py` |
| [mining-villages.csv](first-day/mining-villages.csv) | The whole list | `globe/build/v55.py` |
| [goods-of-places.csv](first-day/goods-of-places.csv) | The whole list | `globe/town_goods.py` |
