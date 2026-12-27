# Prototype: from years to days

**Throwaway, never merged.** It answers [How do the yearly rules become days, roads and people?](https://github.com/chypriote/ordaren/issues/174) Its events are invented, and not facts of the wiki.

- `days.mjs` turns what the rules decide for one half of a year into hours, places, roads and people.
- `run.mjs` runs the rules and hands each half to it.
- `node measure.mjs` counts the rows and the space in a SQLite file.
- `node look.mjs 1 100` shows which events of a century do not fit into their half of the year.
- `node export.mjs 2 172` writes the year that the page in `page/` shows.

`world/scripts/food/hunger.mjs` is changed on this branch: the attack also gives its way and its fights.
