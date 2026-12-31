# Ordaren

A grand and strange fantasy world, where the land explains its peoples, knights, beasts and magic. The implemented world in code is the source of truth; the wiki describes it.

| Folder | What it is | For whom |
| --- | --- | --- |
| [`base/`](base/README.md) | The store of values: the land, the lists of the first day, and the dueling rules | The DM only: it holds secrets |
| [`wiki/`](wiki/README.md) | A plain Markdown description of the world | The DM only |
| [`compendium/`](compendium/README.md) | The illustrated book of the world, with a small website | Players |
| [`globe/`](globe/README.md) | The globe that you can turn in a browser, and the scripts that make it | The DM only: it shows hidden places |
| [`maps/`](maps/README.md) | The parchment map | The DM only: it shows the huge beasts |
| [`names/`](names/README.md) | The name generator for people, towns, villages, rivers and mountains | The DM |
| [`world/`](world/README.md) | The living world: the rules, events and rates that change Ordaren after the first day, and the accepted 3D models. It is not built yet | The DM only |

## The website

Each change on `main` goes online at https://chypriote.github.io/ordaren/, with these folders at their own address: [`/wiki/`](https://chypriote.github.io/ordaren/wiki/), [`/compendium/`](https://chypriote.github.io/ordaren/compendium/), [`/globe/`](https://chypriote.github.io/ordaren/globe/), [`/maps/`](https://chypriote.github.io/ordaren/maps/). The wiki shows the [3D models](https://chypriote.github.io/ordaren/wiki/worldbuilding/decided/3d-models.html). Everybody can open all of it, so give players the address of the compendium.

`site/build.py` makes the website, and tells how to try it on your own computer.

## Which source wins

Information goes one way, from the lowest layer to the highest:

| Layer | What it is | It takes its facts from |
| --- | --- | --- |
| 1. [`base/`](base/README.md) | The store of values | Nothing |
| 2. [`world/`](world/README.md) and [`names/`](names/README.md) | The world scripts: what happens, how often, and why. The 3D models: how things look | The base |
| 3. [`wiki/`](wiki/README.md), and the globe | The world explained to the DM, who knows everything: the values, and the rules that the scripts follow | The base and the world scripts |
| 4. [`compendium/`](compendium/README.md) | What a player can know | The wiki |

- **A change goes up.** When a value changes, the world, the wiki and the compendium follow. When a script changes, the wiki and the compendium follow, and the value below it stays.
- **A change never goes down.** Other words in the wiki do not change a script or a value. When two layers disagree, the lower one wins, and the higher one gets corrected.
- **This is about facts, not links.** A script may name the wiki page that explains it.

**Not all of it is true yet.** Some facts still stand in the wrong layer: scripts of the globe calculate several lists of the base. They move to files of their own step by step.

The implemented world in code, which is the base, the world scripts and the 3D models together, is the source of truth. When the wiki states a fact that the world code does not contain, ask Nico to confirm that he wants it implemented or changed before treating it as true in the world. The DM should use the code to answer questions about how the world works. When a confirmed fact changes, update the wiki and the compendium if players can read it there, and check the globe and the map.

## How to write for the compendium

- Write it like an encyclopedia: short entries, facts first, and a drawing next to its text.
- Tell only what people can see, visit, pay for or ask about. If nobody in the world knows the reason, leave the reason out.
- What the text says is true. A wrong belief stands only in a quote, or after "people say".
- Put a quote on a page that deserves one, not on every page. A person with a trade and a home says it, such as an innkeeper from Mondorm. Do not give the person a name.
- Some things must never appear there: the true names, the pictures and the facts of the seven huge beasts, the hidden settlements and the clans of the Sorenai, the groves other than Fermafoi and Tornasel, how a great sword is made or dies, the cabal of priests in the schools, who the squire of a paid knight really is, and what the stones really do.
