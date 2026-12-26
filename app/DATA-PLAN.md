# Data Plan

## Context provenance
- `I accept your proposal for design: one page per subject in the handoff, with links to each other, built like a wiki for a DM in a RPG campaign` (prior user statement; defines page granularity, cross-links, DM use)
- `We will build a design workspace to keep developing Ordaren. I will send you the existing atlas/codex myself` (prior user statement; source is the file he sent, workspace layer for continued development)
- Parent handoff: source of truth `workspace/user/files/ordaren-handoff.md` (3819 lines, 19 chapters, state of 25 Dec 2026); preserve status marks unmarked=decided, (proposal), (open); chapter 18 is the conflicts/open/rejected board; land first, no catalog; Nico makes the pictures — picture slots, no generated world imagery; do not invent facts.

## Tested sources
### Ordaren handoff file (user-supplied)
**Used by**: build-time content bundle (parsed once into client content JSON); no runtime fetch
**Test command**: `wc -l ~/workspace/user/files/ordaren-handoff.md; grep -n '^#{1,3} ' file | head -200` plus `sed` reads of chapters 1-2, 8, 9, 14, 15, 18-19
**Sample output**: 3819 lines, ~300KB; 19 `##` chapters, 133 `###` sections, 215 `####`, 10 `#####`; chapter 15 states 108 animal entries by biome, chapter 14 states 29 plants; animal/plant entries are `#### Name: gloss` with italic stat line and code (e.g. Morvena `M1`); places in chapter 8 are bold-name list entries with kind, coordinates, work, origin, name etymology; orders (8), schools (5), beasts (7) are `####` entries; `(proposal)` occurs once and `(open)` 5 times in body (chapter 1 notes all proposals were accepted 2026-12-25, mark now for new ideas); chapter 18 lists 3 conflicts, grouped open points, rejected ideas; chapter 19 lists external private pages (links kept as source references only).
**Processing**: Parse markdown into pages: every `###` section is a page grouped under its `##` chapter; entry-level `####` subjects become their own pages (8 orders, 5 schools, 7 beasts, 29 plants, 108 animals by biome/land, plus chapter-8 place entries), parent pages keep intro + index of children; other `####`/`#####` stay as subheads. Cross-links auto-built from known subject names (page/entry/place names) mentioned in body text, with backlinks ('Linked from'); explicit chapter references ('Chapter 12') link to chapter index. Status marks rendered as chips. No facts added, reworded content avoided — body text is the handoff's own.

## Long-term data behavior
- **Refresh policy**: None. Canon content is fixed at build from the handoff state of 25 Dec 2026; later canon changes arrive as edits to the space. Workspace layer (notes/proposals per page, pins for session prep, uploaded pictures in slots, open-point resolutions) persists in DB/blobs and is user-entered only — starts empty.
- **Growth**: Notes and pictures accumulate per page; content bundle only changes on rebuild/edit.
- **Ordering**: Chapters in handoff order 1-19; animals/plants browsable by biome/land as in the file; search across all pages with snippets.
- **Time semantics**: In-world dates are years counting back from today per handoff; workspace notes carry real creation timestamps rendered viewer-local.

## Rejected approaches
- **Tried**: Hand-transcribing or summarizing the handoff into pages
  **Why rejected**: 3819 lines; risk of inventing/dropping facts. Parsing the file itself keeps every fact verbatim and complete.
- **Tried**: Generating illustrations for beasts/plants/animals
  **Why rejected**: Handoff rule 10 — Nico makes the pictures; slots with upload instead.
- **Tried**: One endless page per chapter
  **Why rejected**: Accepted proposal is one page per subject with links; animals/plants browsable by biome.

## Update 2026-12-26: markdown pages are the source of truth
- At Nico's request the canon moved out of the build-time handoff parse
  into one markdown file per page: `pages/<slug>.md` (399 files, front
  matter title/slug/subtitle/kind/chapter/parent/order/status/tags/
  aliases/picture) + `chapters/NN-<slug>.md` (19, chapter intros + state
  date) + `pictures/`. `ordaren-handoff.md` is kept in the repo as the
  original source document and is no longer parsed.
- Migration was mechanical from the previous content bundle: slugs
  unchanged (notes/pins/pictures/board in the DB stay attached), bodies
  verbatim except first plain-text mentions of linked subjects wrapped
  in `[[...]]` (verified: stripping the brackets reproduces the old
  bodies exactly; metadata, chapter lists and link names identical,
  plus the former hardcoded Mere/Cindeval aliases now in front matter).
- `scripts/build-content.mjs` (plain Node, no deps) compiles the
  markdown into `client/src/content.generated.json` +
  `pictures.generated.ts` on every build — Space client build and local
  Vite build alike. Tags derive from kind/land/region/chapter at
  migration and are editable in front matter; tag browse pages and
  status chips render from them.
- Hash routing (`#/page/<slug>`, `#/chapter/<n>`, `#/board`, `#/pins`,
  `#/search/<q>`, `#/tag/<tag>`; legacy `#<slug>` still resolves) gives
  deep links and browser back/forward in both runtimes.
- Local runtime: `local/` is a standalone Vite app reusing
  `client/src` UI; the workspace layer (notes/pins/board/picture slots)
  is behind `client/src/workspace-api.ts` — server actions in the Space,
  localStorage locally. No Muse SDK in the local bundle.
- Repo `chypriote/ordaren` mirrors this source (pages, chapters,
  pictures, handoff, app, local app, README). Snapshot pushes cannot
  delete files, so the old `client/src/content.json` in the repo is
  overwritten with a pointer to `pages/`.
- Repo layout (Nico, 2026-12-26): repo root holds only content —
  `pages/`, `chapters/`, `pictures/`, `ordaren-handoff.md`, `README.md`
  (plus `.gitignore`); all app code/config lives in `app/`. The Space
  artifact keeps app code at its own root (platform requirement) with
  the same content folders beside it; `scripts/build-content.mjs`
  detects either layout. Stale root app files from the first export
  were deleted from the repo after the `app/` copies landed.

## Update 2026-12-26: 9 corrected pictures saved to the repo
- At Nico's request ("save these to the repo") the 9 corrected
  Open-points pictures (Olmiri/Sorenai vitruvian sheets, Solfiora/
  Olmari/Jaemire herbal illuminations, Selmarc/Tendelo/Durrive/Labrig
  coats of arms) are in `pictures/` and named in each page's
  front matter (`picture: <name>.svg`).
- The GitHub connector carries UTF-8 text only (snapshot push rejects
  binary), so each picture is an `.svg` wrapping the image as an
  embedded data URI: the 5 WebP sheets byte-identical to Nico's files,
  the 4 PNG arms re-encoded as lossless WebP (pixels verified
  identical) so the whole batch fits one snapshot push. README
  documents how to swap in a plain binary upload later. The Space DB
  picture slots keep their copies; slugs unchanged.
