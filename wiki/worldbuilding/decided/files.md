---
kind: section
status: decided
tags: [sources-files-and-pictures]
aliases: ["Files"]
---

# Files

[Chapter 19: Sources, files and pictures](../../chapters/19-sources-files-and-pictures.md)

The code in GitHub is the source of truth for the implemented world. The repository also holds the values of the first day (`base/`), [this wiki](../../README.md), the compendium for players, the globe (`globe/`) and the parchment map (`maps/`). The table shows the older sources, which are not on GitHub. All its paths start at `/mnt/project-files/`.

| Path | What it holds |
| --- | --- |
| `atlas/`, `timeline/`, `codex/` (knights), `codex-magic/`, `codex-peoples/`, `bestiary/`, `postcards/` | Source of an older illustrated page about the subject, with pictures in `img/` |
| `fauna/ordaren-animals-v7.md`, `fauna/bestiary-page/` | The accepted animals, and the page that `build.py` makes from them |
| `flora/ordaren-flora-v2.md`, `flora/herbary/` | The accepted plants, and the page that `build.py` makes |
| `globe/`, now also on GitHub | Page and build steps of the globe. Read `globe/README.md` first. `globe/build/towns.py` has the texts of the places, and `globe/build/places.json` their positions |
| `names/places-names.json` | List from the first name (key) to the name of today |
| `names/animals-plants-names.json` | List from animal code or plant id to the name |
| `world/five-elemental-sword-schools.md` | Duel rules. Nico wants to keep this file |
| `map/`, on GitHub as `maps/` | Source of the parchment map. Do not publish it before the full map is final |
| `pictures/` | All pictures of Nico: `lands`, `peoples`, `groves`, `clan-symbols`, `beasts`, `knights`, `arms`, `symbols`, `arms-lords`, `region-symbols` |
| `research/fantasy-world-tools.md` | Tools to build a 3D world in a browser. Nothing is built or tested |
