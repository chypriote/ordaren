# Ordaren

A grand and strange fantasy world, where the land explains its peoples, knights, beasts and magic. This repository is the source of truth.

| Folder | What it is | For whom |
| --- | --- | --- |
| [`wiki/`](wiki/README.md) | Every decided fact, in plain Markdown | The DM only |
| [`compendium/`](compendium/README.md) | The illustrated book of the world, with a small website | Players |
| [`globe/`](globe/README.md) | The globe that you can turn in a browser, and the scripts that make it | The DM only: it shows hidden places |
| [`maps/`](maps/README.md) | The parchment map | The DM only: it shows the huge beasts |
| [`names/`](names/README.md) | The name generator for people, towns, villages, rivers and mountains | The DM |
| [`world/`](world/README.md) | The living world: the rules, events and rates that change Ordaren after the first day, and the accepted 3D models. It is not built yet | The DM only |

## The website

Each change on `main` goes online at https://chypriote.github.io/ordaren/, with these folders at their own address: [`/wiki/`](https://chypriote.github.io/ordaren/wiki/), [`/compendium/`](https://chypriote.github.io/ordaren/compendium/), [`/globe/`](https://chypriote.github.io/ordaren/globe/) and [`/maps/`](https://chypriote.github.io/ordaren/maps/). Everybody can open all of it, so give players the address of the compendium.

`site/build.py` makes the website, and tells how to try it on your own computer.

## Which text wins

The wiki decides what is true today, and `world/` decides how the world changes after that. When a fact in the wiki changes, change it in the compendium too if players can read it there, and check the globe and the map.

## How to write for the compendium

- Write it like an encyclopedia: short entries, facts first, and a drawing next to its text.
- Tell only what people can see, visit, pay for or ask about. If nobody in the world knows the reason, leave the reason out.
- What the text says is true. A wrong belief stands only in a quote, or after "people say".
- Put a quote on a page that deserves one, not on every page. A person with a trade and a home says it, such as an innkeeper from Mondorm. Do not give the person a name.
- Some things must never appear there: the true names, the pictures and the facts of the seven huge beasts, the hidden settlements and the clans of the Sorenai, the groves other than Fermafoi and Tornasel, how a great sword is made or dies, the cabal of priests in the schools, who the squire of a paid knight really is, and what the stones really do.
