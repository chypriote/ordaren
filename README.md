# Ordaren Workspace

A design-workspace wiki for **Ordaren**, Nico's mid-fantasy RPG world: one
cross-linked page per subject (peoples, places, knight orders, Sorenai clans,
sword schools, huge beasts, plants, animals), built like a DM's campaign wiki,
with a working layer on top for continuing to develop the world.

This repository is an exported copy of the app that runs as a Space in Muse
("Ordaren Workspace"). The live Space remains the running version; this repo is
the copy Nico owns, can read, and can edit himself.

Exported 26 December 2026.

## What's in here

```
client/
  index.html            page shell
  build.mjs             client bundling (esbuild + Tailwind)
  src/
    App.tsx             the whole UI: home, chapters, pages, board, pins, search
    content.json        the canon, parsed from the handoff (see below)
    content.ts          types + indexes over content.json, cross-link/backlink logic
    markdown.tsx        markdown renderer with wiki links and status chips
    api.ts              typed client for the server actions
    theme.css           colours and type (light + dark)
    main.tsx, globals.d.ts
server/
  src/
    actions.ts          server actions: notes, pins, pictures, board state
    schema.ts           database schema (Drizzle)
drizzle/                SQL migrations for the workspace tables
package.json, bun.lock, bunfig.toml, tsconfig*.json
space.json              Muse Space metadata (name, slug, entry point)
DATA-PLAN.md            how the content was sourced and structured
AGENTS.md               instructions Muse follows when editing the Space
```

## Where the canon comes from

The wiki text is **not hand-written in the app**. It was parsed at build time
from Nico's handoff file, `ordaren-handoff.md` (19 chapters, state of
25 December 2026), into `client/src/content.json`:

- every `###` section became a page under its `##` chapter;
- entry-level subjects became their own pages — the 8 knight orders, 5 sword
  schools, 7 huge beasts, 29 plants, 108 animals (browsable by land), the
  Sorenai clans, and the place entries of chapter 8 — 399 pages in total;
- body text is the handoff's own wording, with its status marks preserved:
  unmarked = decided, `(proposal)`, `(open)`;
- cross-links and "Mentioned on" backlinks are generated from subject names
  mentioned in the text; "Chapter N" references link to chapter indexes;
- chapter 18 (conflicts, open points, rejected ideas) became the working
  board in the UI.

The handoff file itself is not in this repo; `content.json` is its parsed
form. `DATA-PLAN.md` records the parsing decisions in detail.

## The living layer (not in this repo)

Notes/proposals per page, session pins, chapter-18 decisions, and pictures
placed in page slots are **user data**, stored in the Space's own database and
blob storage — deliberately not exported here. That includes the 9 pictures
already placed in the Space: they stay in the Space, not in this repo.

## Making edits yourself

- **Canon text**: edit the `body` of a page in `client/src/content.json`
  (keep the markdown and the `(proposal)` / `(open)` marks), or — easier —
  update the handoff and ask Muse to re-parse it into the Space, then
  re-export. If a fact changes, change it on every page that states it.
- **Pictures**: the app takes one picture per page through the "Add picture"
  slot in the UI (PNG/JPEG/WebP/GIF, up to 10 MB). To keep picture files in
  this repo as well, drop them in a `pictures/` folder named after the page
  slug (e.g. `pictures/the-mere.png`) and ask Muse to place them, or upload
  through the slot directly.
- **Look and behaviour**: `client/src/App.tsx` and `client/src/theme.css`.
- **Workspace features**: `server/src/actions.ts` + `server/src/schema.ts`,
  with a new file in `drizzle/` for any schema change.

## Running it

The app is a Muse Space (React + TypeScript client, typed server actions,
SQLite via Drizzle); it is built and hosted by Muse, and `package.json`
references Muse's space SDK, so it does not run standalone outside Muse
without adapting that layer. The canon (`content.json`) and all UI code are
plain, portable files.

## Working rules (from the handoff)

Land first, no catalog. Mark new ideas `(proposal)` and undecided questions
`(open)`; unmarked facts are decided. When a fact changes, change every page
that states it. Nico makes the pictures — slots wait for his images, no
generated world imagery.
