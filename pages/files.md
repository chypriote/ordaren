---
title: "Files"
slug: files
kind: section
chapter: sources-files-and-pictures
order: 397
status: decided
tags: [sources-files-and-pictures]
aliases: ["Files"]
---

All paths start at `/mnt/project-files/`.

| Path | What it holds |
| --- | --- |
| `atlas/`, `timeline/`, `codex/`, `codex-magic/`, `codex-peoples/`, `bestiary/` | Source of each page, with pictures in `img/` |
| `fauna/ordaren-animals-v7.md`, `fauna/bestiary-page/` | The accepted animals, and the page that `build.py` makes from them |
| `flora/ordaren-flora-v2.md`, `flora/herbary/` | The accepted plants, and the page that `build.py` makes |
| `globe/` | Page and build steps of the globe. Read `globe/README.md` first. `globe/build/towns.py` has the texts of the places, and `globe/build/places.json` their positions |
| `names/places-names.json` | List from the first name (key) to the name of today |
| `names/animals-plants-names.json` | List from animal code or plant id to the name |
| `world/five-elemental-sword-schools.md` | Duel rules. Nico wants to keep this file |
| `map/` | Source of the parchment map. Do not publish it before the full map is final |
| `pictures/` | All pictures of Nico: `lands`, `peoples`, `groves`, `clan-symbols`, `beasts`, `knights`, `arms`, `symbols`, `arms-lords`, `region-symbols` |
| `research/fantasy-world-tools.md` | Tools to build a 3D world in a browser. Nothing is built or tested |
