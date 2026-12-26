# Ordaren

A grand and strange fantasy world, where the land explains its peoples, knights, beasts and magic. This repository is the source of truth.

| Folder | What it is | For whom |
| --- | --- | --- |
| [`wiki/`](wiki/README.md) | Every decided fact, in plain Markdown | The DM only |
| [`compendium/`](compendium/README.md) | The world as the people who live there tell it, with a small website | Players |
| [`globe/`](globe/README.md) | The globe that you can turn in a browser, and the scripts that make it | The DM only: it shows hidden places |
| [`maps/`](maps/README.md) | The parchment map | The DM only: it shows the huge beasts |

The living 2D world gets its own folder, `world/`, when the work on it starts.

## The website

Each change on `main` goes online at https://chypriote.github.io/ordaren/, with every folder at its own address: [`/wiki/`](https://chypriote.github.io/ordaren/wiki/), [`/compendium/`](https://chypriote.github.io/ordaren/compendium/), [`/globe/`](https://chypriote.github.io/ordaren/globe/) and [`/maps/`](https://chypriote.github.io/ordaren/maps/). Everybody can open all of it, so give players the address of the compendium.

`site/build.py` makes the website, and tells how to try it on your own computer.

## Which text wins

The wiki decides. The people in the compendium can be wrong, and often they are. When a fact in the wiki changes, check if somebody in the compendium can see the change, and check the globe and the map too.

## How to write for the compendium

- Somebody tells each part: a person with a trade and a home, such as a carrier or an innkeeper. Do not give the person a name.
- They tell only what they see, hear, smell, pay for or were told. They do not know the reason.
- They can believe something false. Do not correct it in the compendium.
- Some things must never appear there: the true names, the pictures and the facts of the seven huge beasts, the hidden settlements and the clans of the Sorenai, the groves other than Fermafoi and Tornasel, how a great sword is made or dies, the cabal of priests in the schools, and what the stones really do.
