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
