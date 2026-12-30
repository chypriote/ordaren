# The base

The store of values of Ordaren. This is the lowest layer: it takes its facts from no other folder, and the world scripts, the wiki and the compendium build on it. [Which source wins](../README.md#which-source-wins) says how the layers work. The base is for the DM only, because [people.csv](first-day/people.csv) holds secrets.

| Folder | What it holds |
| --- | --- |
| [`first-day/`](first-day/) | The people, places, prices, roads, orders and quarrels on the first day of the living world, as plain CSV files. [Numbers for the living world](../wiki/chapters/20-numbers-for-the-living-world.md) explains each list |
| [`rules/`](rules/) | Rules that never change by themselves. [Dueling rules](rules/rules-of-an-exchange.md) has the rules of a duel, and `dueling/` has their tables and numbers |

**How to change a value:** change it here first. Then run the tests of the [living world](../world/README.md), and correct each page of the wiki and the compendium that states it.

## Lists that a script calculates

Do not change these numbers by hand, because the next run of the script writes them again. They stand here until they get files of their own.

| List | What is calculated | Script |
| --- | --- | --- |
| [places.csv](first-day/places.csv) | The people, fields, food and money of each town and city. Strongholds, islands, groves and the Sorenai keep the numbers that they have | `globe/town_numbers.py` |
| [roads.csv](first-day/roads.csv) | The roads without a name | `globe/town_numbers.py` |
| [villages-of-the-lords.csv](first-day/villages-of-the-lords.csv) | The whole list | `globe/build/lords.mjs` |
| [villages-of-the-towns.csv](first-day/villages-of-the-towns.csv) | The whole list | `globe/town_lands.py` |
| [ties.csv](first-day/ties.csv) | The whole list | `globe/town_lands.py` |
