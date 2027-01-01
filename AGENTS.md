# Ordaren

This repository contains the Ordaren world. The implemented world in code is the source of truth; the wiki describes it. Information goes one way: `base/` (values), then `world/` and `names/` (scripts), then `wiki/` (for the DM), then `compendium/` (for players). [README.md](README.md) says what each folder is, who may read it, and how the layers work. Nico owns the world and decides what is true in it.

## Before you write

- **Anything about the world:** read [Nico's working rules](wiki/worldbuilding/decided/working-rules-with-nico.md) and the [status marks](wiki/worldbuilding/decided/status-marks.md). Then read the page of your subject and every page that links to it. When wiki text conflicts with world code, follow the code and correct the wiki. When a wiki fact has no matching world code, ask Nico to confirm that he wants it implemented or changed before treating it as true in the world.
- **A new idea:** check the [rejected ideas](wiki/worldbuilding/decided/rejected-by-nico-do-not-propose-again.md) and the [open points](wiki/worldbuilding/to-do/open-points.md). Mark it `(proposal)` until Nico accepts it.
- **A name:** follow the [rules for names](wiki/worldbuilding/decided/rules-for-names.md), and search the wiki for names that sound close to it. A name of anything that is not a place on the globe also goes into `base/names/taken-names.csv`.
- **A model, or a picture of a model:** follow the [art style for models](wiki/worldbuilding/decided/art-style-for-models.md).
- **The compendium:** follow "How to write for the compendium" in [README.md](README.md).
- **A page, a link or a picture:** [wiki/README.md](wiki/README.md) and [compendium/README.md](compendium/README.md) show how to write them.

## When a fact changes

1. Change the lowest layer that holds the fact first: a value in `base/`, or a rule in `world/`. A change never goes down: do not change a value because a script or a page says something else. Then change the page in `wiki/` and every other page that states it. Search for the fact in other words too, because most pages do not link to it. You are done when no page says the old fact.
2. Change the compendium if an ordinary person there would notice.
3. Tell Nico if the globe or the parchment map now shows something else.
4. Check that every link and picture in the changed files leads to a file, and every `#part` to a heading. Run `python site/build.py` to see that the wiki still becomes a website.

## How to write

Use Simplified Technical English: short sentences, common words, active voice, and one word for one thing. Write what is true today. Leave out how the text was made and what it said before.

## Limits

- **Everything on `main` goes online**, and players read `compendium/`. Before you commit there, compare the text and the file names with the list of secrets in [README.md](README.md). Look at each picture too: the postcard of the glass trees shows the legs of a huge beast.
- **Nico makes the pictures.** When one is missing, describe what it must show and where the thing lives.
- `world/` holds only rules, lists, small scripts and accepted 3D models until Nico says to build the page of the living world.
- **Work in a branch and open a pull request.** Nico merges it.
- Assign an issue to Nico before you start work on it.
