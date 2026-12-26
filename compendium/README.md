# The compendium of Ordaren

The illustrated book of the world, for players.

The pages are the Markdown files in [`books/`](books/ordaren.md). You can read them on GitHub, or as a website.

## The website

`index.html`, `style.css` and `site.js` show the pages. There is nothing to install and nothing to build: change a page and reload it. To look at it on your own computer, start a small web server in this folder and open http://localhost:8000.

```sh
python -m http.server
```

It is online at https://chypriote.github.io/ordaren/compendium/. The folder also works alone on any other web host. `fonts/` has the fonts, and the wiki, the globe and the map use them from there.

## How to write a page

| You write | You get |
| --- | --- |
| `## Life in a grove` | A part. Two short parts stand side by side |
| `### Selmarc` | An entry of a part |
| `*Knee high · Common*`, alone on a line | The line below the name of an animal or a plant |
| `> "Pay the toll."`, then `> — a raft loader from Bostre` | A quote |
| A table with an empty second title: `\| At a glance \| \|` | The box with the facts |
| `[Lumera](towns-of-the-mere.md#lumera)` | A link |

To add a page, also write its name in the list at the top of `site.js`, in the group where it belongs. The list sets the order of the pages and of the contents.

## How to place a picture

Write the place in quotes after the address: `![A Triocco](../pictures/drawings/triocco.webp "left medium")`.

- `opener`: a painting over the full width, above the title.
- `beside`: a large drawing next to the title.
- `left` or `right`, with `small`, `medium` or `large`: the text goes around it.
- `wide`: the full width of its part or its entry.

A `.jpg`, a postcard or a plant gets a painted edge. The drawings in `pictures/drawings/` are cut out of the pictures of Nico and have no background, so the text follows their shape. `paper/` holds the paper and the edges.
