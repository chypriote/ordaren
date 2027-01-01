# Coats of arms

Builds a coat of arms the heraldry way, in layers: one fixed shield, a
field, a pattern on the field, marks, and the symbol on top of
everything. Last step, the style: colored pencil and gouache on
off-white paper, a thin dark outline around each shape, flat colors
with visible grain. The rules for designing a coat are on the wiki
page [Rules for coats of arms](../wiki/worldbuilding/decided/rules-for-coats-of-arms.md).
You need Node.js, nothing else.

```
node arms/arms.mjs arms/specs/orders.json --out /tmp/arms
node arms/arms.mjs arms/specs/examples.json --out /tmp/arms
node arms/arms.mjs arms/specs/companies.json --out /tmp/arms
```

A company has a banner and no shield: `"shape": "banner"` in its spec. A banner gets a thicker paint than a shield; `--no-grain` removes it. `arms/specs/companies.json` holds the companies that are not of Mirova.

Each coat comes out as `<name>-arms.svg`. `--format png`, `webp` or
`jpg` gives a picture instead, at `--size 350x440` by default, the
wiki size. Raster formats go through an external SVG converter when
one is installed (Inkscape, rsvg-convert, ImageMagick); the generator
itself needs nothing. The grain filter needs a converter that draws
it: Inkscape does, rsvg does not. `--no-grain` gives flat colors,
`--transparent` leaves the outside of the shield clear instead of
paper.

## The spec

A spec file is one coat or a list of coats:

```json
{
  "name": "selmarc",
  "field": "dark blue",
  "marks": [{ "kind": "corner", "color": "sand" }],
  "symbol": { "file": "../symbols/lunomb.svg", "color": "white" }
}
```

Colors are the heraldry names from the rules page, or `#hex`.
`arms/specs/orders.json` holds the twelve knight orders as accepted;
`arms/specs/examples.json` holds eight coats from the wiki.

## Patterns

`pattern` is one pattern on the field. Bands, layers and the wave
cover about a third of the shield. Edges and the cross are 0.26 of
the width.

| Kind | Keys |
| --- | --- |
| `plain` | field only |
| `band` | `color`, `at` (top edge, default 0.58) |
| `chief` | `color`, `at` (default 1/3) |
| `halves` | `color`, `vertical` |
| `quarters` | `color` |
| `slanted` | `color`, `flip` |
| `arc` | `color`, `top`, `rise` |
| `peak` | `color`, `top` |
| `disc` | `color`, `cx`, `cy`, `r` |
| `border` | `color`, `width` (younger branch) |
| `edges` | `color`, `width` |
| `layers` | `colors`, `at` |
| `wave` | `color`, `at` |
| `stripes` | `color`, `count`, `vertical` |
| `checks` | `color`, `cols`, `rows` |
| `cross` | `color`, `width` |
| `upright_band` | `color`, `width`, `cx` |
| `zigzag`, `waves` | `color`, `count` (stripes across) |
| `rays` | `color`, `count`, `cy` |

Two coats side by side, as after a wedding, use `halves` instead of
`field`: `left` and `right` are each a coat of their own, clipped to
their half, and a symbol there is sized at 7% ink by default,
capped in width so wide signs keep clear padding.
Coflens stands in `arms/specs/examples.json`.

`marks` go over the pattern and under the symbol: `corner` (the
protector square, a quarter of the width, `color`, `size`, `side`) and
`broken_bar` (old cities of Estevarre, along the top edge, `color`, `at`).

## Symbols

`arms/symbols/` holds the heraldry signs from the rules page as
colorless SVGs, traced from the drawings. The order symbols stay with
their wiki pictures; a spec can point at any colorless symbol SVG.

By default a symbol is sized by ink: scaled so its ink covers 20% of
the shield, capped so it keeps clear padding. Sparse signs grow,
solid signs shrink. `ink` in the spec changes the share, `cx`/`cy`
move the center (fractions of the canvas, default 0.5/0.48), and
`max_w`/`max_h` fit the symbol into a box instead, as the orders spec
does. The measured ink of each symbol file stands in `symbols.json`;
a new symbol file needs an entry there, or `max_w`/`max_h` in its
spec.

## In code

```js
import { armsSvg } from './arms.mjs';

const svg = armsSvg(
  { name: 'selmarc', field: 'dark blue',
    marks: [{ kind: 'corner', color: 'sand' }],
    symbol: { file: 'symbols/lunomb.svg', color: 'white' } },
  'arms');
```

Tests: `node --test arms/test.mjs`.
