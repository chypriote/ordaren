# The wiki of Ordaren, for the DM

This folder describes the world, with all its secrets, so it is not for players. The implemented world in code is the source of truth: the values in [`base/`](https://github.com/chypriote/ordaren/tree/main/base) and the scripts in [`world/`](https://github.com/chypriote/ordaren/tree/main/world). This wiki takes its facts from them, and a change here never changes them. When this wiki and the code disagree, follow the code and correct this description. Ask Nico before treating a fact found only here as approved for implementation or change. State: 27 December 2026.

It is plain Markdown. Read it on GitHub or at https://chypriote.github.io/ordaren/wiki/, or open this folder as a vault in Obsidian, which also gives search and the list of pages that link to a page.

## Start here

- **[Timeline of Ordaren](history/timeline-of-ordaren.md):** all ages in one chart, and 50 dated events. Each one leads to its full story.
- **[History of the knight orders](knights/history-of-the-knight-orders.md):** ten thousand years of orders, with the family tree from the first five to the eight of today.
- **[Ordaren in short](chapters/02-ordaren-in-short.md):** the whole world in one page.
- **[Map of the whole world](nature/size-of-the-lands-on-the-globe.md)**, and [all roads with their names](knights/the-roads.md).
- **[The whole chain](history/the-whole-chain.md):** the cause behind everything, from today back to the first wizards.

- **[Research](worldbuilding/to-do/research.md):** islands and other notes that are not world facts yet.

## Chapters

1. [How to use this wiki](chapters/01-how-to-use-this-file.md)
2. [Ordaren in short](chapters/02-ordaren-in-short.md)
3. [The world](chapters/03-the-world.md)
4. [The lands and the waters](chapters/04-the-lands-and-the-waters.md)
5. [History](chapters/05-history.md)
6. [The three peoples](chapters/06-the-three-peoples.md)
7. [The regions of the Ondavan](chapters/07-the-regions-of-the-ondavan.md)
8. [All places](chapters/08-all-places.md)
9. [The knight orders and the roads](chapters/09-the-knight-orders-and-the-roads.md)
10. [Magic, stones and elements](chapters/10-magic-stones-and-elements.md)
11. [Great swords, schools and duels](chapters/11-great-swords-schools-and-duels.md)
12. [The seven huge beasts](chapters/12-the-seven-huge-beasts.md)
13. [What people believe, and what is true](chapters/13-what-people-believe-and-what-is-true.md)
14. [Plants, food and spices](chapters/14-plants-food-and-spices.md)
15. [Animals](chapters/15-animals.md)
16. [The main story](chapters/16-the-main-story.md)
17. [Names: rules and meanings](chapters/17-names-rules-and-meanings.md)
18. [Conflicts, open points and rejected ideas](chapters/18-conflicts-open-points-and-rejected-ideas.md)
19. [Sources, files and pictures](chapters/19-sources-files-and-pictures.md)
20. [Numbers for the living world](chapters/20-numbers-for-the-living-world.md)

## What is where

| Folder | What it holds |
| --- | --- |
| `chapters/` | One file for each chapter, with a short introduction and the list of its pages |
| `animals/` | Animals by land, and the huge beasts |
| `nature/` | The sky, the lands and the waters, and the plants |
| `places/` | Places by province, and the crevices |
| `peoples/`, `knights/`, `duels/`, `magic/`, `history/`, `names/`, `story/` | One file for each subject |
| `worldbuilding/` | Decisions on how to make the world: `decided/`, and `to-do/` for open work |
| `pictures/` | One folder for each chapter |

## How to change a page

- **Edit** the file and save it. When a fact changes, change every page that states it.
- **Link** to another page with the way from your file, such as `[Mere](the-mere.md)` from a page in `nature/`, or `[Mere](../nature/the-mere.md)` from a chapter file.
- **Show a list of the [base](https://github.com/chypriote/ordaren/tree/main/base):** write the link to it alone on its line, such as `[Coins](../../base/first-day/coins.csv)`. The website puts the whole list there as a table. To show a part of it, write `people.csv?role=duke&show=name,born` with the names of the columns: the rows whose role starts with "duke", and only these two columns. GitHub shows only the link. Do not copy the numbers into the page.
- **Position and people of a place:** do not write them on its page. The website takes them from the base and shows them in a card at the top of the page. Write how the place looks, why it stands there and what happened.
- **Add a page:** make a file in the folder of its subject, then add it to the list of its chapter, or to "In this part" on the page above it.
- **Add a picture:** put the file in the folder of the chapter, then write `![What it shows](../pictures/08-all-places/lumera.webp)` in the page.
- **Do not rename a file** without changing the links to it. Then write the old file name in the lines at the top, such as `old: vednar`. The old web address then leads to the new page.

The lines between `---` at the top are for search and for Obsidian: the kind of page, its status, its tags and its other names. The status is `decided`, `proposal` or `open`. In a text, a fact without a mark is decided. Mark a new idea with `(proposal)` and a question that nobody decided with `(open)`.
