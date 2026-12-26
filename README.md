# Ordaren Workspace

A design-workspace wiki for **Ordaren**, Nico's mid-fantasy RPG world: one
cross-linked page per subject (peoples, places, knight orders, Sorenai
clans, sword schools, huge beasts, plants, animals), built like a DM's
campaign wiki, with a working layer on top for continuing to develop the
world.

**The markdown pages are the source of truth.** Each subject is one `.md`
file with front matter; editing a page means editing that one file — on
GitHub, in any text editor, or by asking Muse in the side chat. The same
files build both the Muse Space and a plain local static site.

## What's in here

The repo root is the content; all code and configuration lives in
`app/`:

```
pages/            407 subject pages, one .md file each (the canon)
chapters/         19 chapter files: title, order, and the chapter intro
pictures/         one folder per chapter, files named from page front matter
README.md         this file
app/              the application and its configuration
  client/src/       the wiki UI (shared by the Space and the local site)
  server/src/       Muse Space server actions (notes, pins, pictures, board)
  local/            plain Node/Vite app: run the wiki without Muse
  scripts/
    build-content.mjs  compiles ../pages + ../chapters into the app bundle
  drizzle/          SQL migrations for the Space workspace tables
  package.json, space.json, …  Space/build configuration
```

## Editing a page

Open `pages/<slug>.md`, edit, save. Example:

```markdown
---
title: "The Mere"
slug: the-mere
kind: section
chapter: the-lands-and-the-waters
order: 11
status: decided
tags: [the-lands-and-the-waters]
aliases: ["Mere", "The Mere"]
---

One huge, shallow lake in an old impact crater. The [[Olmiri]] …
```

Front-matter fields:

| field | meaning |
| --- | --- |
| `title` | page title (quote it) |
| `slug` | stable URL id (`#/page/the-mere`); **don't rename** — notes, pins and pictures are keyed by it. Keep the filename `<slug>.md` |
| `subtitle` | optional gloss under the title |
| `kind` | `section`, `place`, `order`, `school`, `beast`, `plant`, `animal` or `clan` |
| `chapter` | slug of a file in `chapters/` |
| `parent` | slug of the parent page, for entries (an animal under its land, a place under its region…) |
| `order` | position in reading order (lower first) |
| `status` | `decided` (default), `proposal` or `open` — shown as a chip when not decided |
| `tags` | list of tags; each tag gets a browse page (`#/tag/animal`) |
| `aliases` | extra names that link to this page in text (entry kinds already link by title) |
| `linkable: false` | opt out of title auto-linking (e.g. Ur, the Silence) |
| `picture` | main picture: path in `pictures/`, such as `15-animals/dajimo.jpg` |
| `picture_caption` | caption for that picture |
| `gallery` | more pictures, shown below the text: `["<path> \| <caption>", ...]` |

Body text is markdown: paragraphs, `-` lists, `1.` lists, tables,
`**bold**`, `*italic*`, `` `code` ``, `[text](url)`. Link to another
subject with `[[Page Name]]` or `[[Page Name|the words shown]]` — the
name must be a page title (for entries) or one of its `aliases`. Known
subject names also auto-link on first mention, and every page lists
"See also" and "Mentioned on" backlinks. `Chapter 12` in text links to
that chapter. Keep the status marks in prose: unmarked = decided,
`(proposal)`, `(open)`.

**Adding a page:** create `pages/<slug>.md` with the fields above (pick
an `order` between its neighbours). **Adding a picture:** `pictures/`
has one folder per chapter, with the same name as the chapter file. Drop
the file in the folder of the page's chapter, then add
`picture: NN-<chapter>/file.jpg` (and optionally `picture_caption:`) to
the page's front matter. Use `gallery:` for more pictures on the same page.

Chapter intros live in `chapters/NN-<slug>.md`; chapter 1's file also
carries the canon `state:` date shown in the sidebar.

After editing, rebuild (below) — or ask Muse to sync the repo into the
Space, which rebuilds it from these files. The compiler validates front
matter and warns about `[[links]]` that resolve to nothing.

## Running it locally (no Muse)

Needs Node.js 20+. From this repo:

```sh
cd app/local
npm install
npm run dev      # dev server with the current pages
```

For a static site you can host anywhere (or open through any static
file server):

```sh
cd app/local
npm install
npm run build    # writes app/local/dist/
npm run preview  # serve the built site locally
```

Both commands first compile `pages/` + `chapters/` into the bundle, so
page edits show up on the next build/dev restart. Routing is by hash
(`#/page/the-mere`), so deep links, browser back/forward and static
hosting all work without server rewrites. Serve `app/local/dist/` over HTTP
rather than opening it as `file://` (browsers block module scripts from
files).

## What works where

| | Muse Space | Local site |
| --- | --- | --- |
| Canon pages, search, tags, cross-links, backlinks | ✓ | ✓ |
| Deep links (`#/page/<slug>`), back/forward | ✓ | ✓ |
| Front-matter pictures (`pictures/`) | ✓ | ✓ |
| Notes / proposals / open points per page | ✓ saved in the Space database | ✓ saved in your browser (localStorage) |
| Session pins | ✓ Space database | ✓ localStorage |
| Chapter-18 board decisions | ✓ Space database | ✓ localStorage |
| Picture slots (upload in the UI) | ✓ stored in the Space | ✓ stored in localStorage as data URLs — browser storage is limited, so large pictures belong in `pictures/` + front matter |
| Sync between the two | — | no: the workspace layers are separate; canon syncs through these files |

The 9 corrected pictures (Olmiri, Sorenai, Solfiora, Olmari, Jaemire,
Selmarc, Tendelo, Durrive, Labrig) are saved in `pictures/` and named
in their pages' front matter. They are `.svg` files wrapping the
original picture (WebP bytes embedded unchanged; the four coats of arms
re-encoded losslessly from PNG, pixels identical) because the GitHub
connector Muse saves through carries text only, not binary files.
GitHub previews them as images and the wiki shows them like any
front-matter picture. All other pictures are plain image files. To replace one with a plain image file, upload
`<name>.webp` (or `.png`) to the same folder on GitHub, set
`picture: NN-<chapter>/<name>.webp` in `pages/<name>.md`, and delete the `.svg`.
The same 9 pictures also sit in the Space's picture slots; the slot
copy wins on screen, the front-matter copy is the repo's record.

## Working rules

Land first, no catalog. Mark new ideas `(proposal)` and undecided
questions `(open)`; unmarked facts are decided. When a fact changes,
change every page that states it. Nico makes the pictures — slots wait
for his images, no generated world imagery.
