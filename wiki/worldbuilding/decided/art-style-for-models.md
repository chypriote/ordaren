---
kind: section
status: decided
tags: [how-to-use-this-file]
aliases: ["Art style for models"]
---

# Art style for models

[Chapter 1: How to use this wiki](../../chapters/01-how-to-use-this-file.md)

Use this brief for each model and each picture of a model: the Ordaren low-poly turnaround style.

## Look

Render the subject as a painted low-poly 3D game model, like a
character asset from a stylised low-poly game, photographed in a
studio. Large, clean triangular and quadrilateral facets make up
every surface, and each surface is painted: wood grain, stone,
straw, cloth and metal show in the paint. No photorealism. The shape
of the model comes from the facets, not from the paint: hair is a
solid faceted volume, cloth is broad flat planes with a few large
fold facets.

Proportions are slightly heroic and chunky rather than realistic:
for people, a somewhat larger head, broader shoulders and thicker
limbs than life, but still clearly an adult of the stated height and
build; for objects, the readable parts (guard, roof, door) are a
little larger than life so they read at small size. Silhouette first:
the subject must be recognisable from its outline alone.

Colour palette: muted, natural, slightly desaturated colours — warm
tans, rust red, straw, sage and moss green, slate grey, cream,
dark brown. One or two accent colours at most per subject. No neon, no glossy saturation, no pure black except for a
dead stone or deep shadow. Skin, scales, fur and cloth colours are
stated per subject and must not drift between views.

Lighting: soft, even studio light from the upper front-left, gentle
shading between facets, one soft ground shadow under each figure.
No dramatic rim light, no glow effects except a magical stone that
is stated to glow, and then only the stone itself is bright.

Background: plain, empty, pale warm-grey studio backdrop, slightly
lighter behind the subject, flat pale ground. No landscape, no sky,
no planet, no props, no scenery, no border, no frame.

## Measures of a 3D model

Each finished model follows these rules. [`finish.py`](../../../world/models/finish.py)
joins the parts and sets the size, the place and the surface.

| Rule | Value |
| --- | --- |
| Scale | 1 unit is 1 meter. The base is on the ground, and the middle is at 0 |
| Edges | Hard, with no bevel. A thin light line in the paint marks the edge of a plate or a blade |
| Facets | Each facet of the paint is a facet of the model, with one tone and a light grain. On people, the middle edge is 3 to 6% of the height |
| Light in the paint | No cast shadows. In plain daylight, the middle lightness of the model is at most 5 of 100 away from its picture |
| Triangles | At most 5,000 for a person or a knight, 1,000 to 3,000 for an animal, 1,500 to 7,000 for a building. The renowned swords have no limit |
| Parts | One part, one material and one image. Separate parts are only for what moves, or for what some models do not have |
| Surface | Roughness 0.95, no metal, weak shine (specular 0.2) |
| Image | At most 2,048 pixels wide. About 500 pixels for each meter on people, and 100 on buildings |
| Signs | A sign on a sleeve is on the outer side only, so the front view does not show it |

The main color of each painted part is near one of these colors. Use
the accents only for cloth, arms and small signs.

- **Common:** `#26221c` `#424236` `#616059` `#827966` `#7b8284` `#9d9a91` `#c9c2bd` `#163046` `#3887a8` `#3f2417` `#562c18` `#7c3e20` `#a0321b` `#a86145` `#6c5235` `#937247` `#a97138` `#d29d58` `#c3a785` `#567737`
- **Accents:** `#171616` `#f3f0e6` `#e7d8a6` `#c6a22c` `#ca5029` `#8d2323` `#671521` `#4a2e6b` `#b9abdb` `#719dbb` `#969d89` `#26392e`

## Turnaround format

Show ONE subject repeated in a row, same subject, same pose, same
size, evenly spaced, full subject visible with clear space above and
below. For a person: four views, left to right front, left side,
back, right side; standing straight, arms relaxed at the sides,
hands empty, full body head to feet. For a sword or tool: three
views, front (flat side), side (edge), back; upright, point up,
full length. For a building: three views, front, side, back; whole
building including roof and stilts or mound. The design, colours,
clothing and every detail must be identical in every view — only
the viewing angle changes. Details that exist on the back (fur,
scales, a symbol, a stone) appear in the back view and must not
leak onto the front; a stone or emblem set in a guard shows on both
faces.

No text, no numbers, no labels, no title, no watermark.

## Hard rules for this world

- No invented clothing, props, weapons, sashes, quivers, jewellery or
  decoration. A plain turnaround carries nothing the brief did not
  name. If a people wears shoes and a hat, they are in the picture;
  if the brief does not name a prop, there is no prop.
- Anatomy is exact and countable: stated number of arms, legs,
  fingers, toes, claws, rays, smoke holes. Check every view.
- Body features grow on the body, not on clothing: fur ends at the
  collar, scales sit on skin above wraps, never printed on cloth.
- Clothing colour means something: each region has its own dye
  colour; undyed cloth reads as a monk. Use the stated region
  colour, never plain cream by default.
- Blade and building shapes are identity: a named sword or house
  keeps its exact stated shape (leaf, waisted leaf, needle, slab,
  crest with hooked tip; stilt house, salt vault, round moss-roof
  house). Similar subjects must still differ where the brief says
  they differ.
- No horses, no pack animals, no carts (unless the subject is a cart
  or a caravan), no plain humans, no modern
  objects, no glass windows, no church spires.
- Age and size are stated and must read correctly: a small adult is
  not a child — sharper face, smaller head; a longhouse is long.

## Check before sending

Go through the brief clause by clause on every view. Edits silently
drop mouths, earholes, stones and straps, turn cloth into body
surface, and move details onto clothing — re-check the whole sheet
after every edit, not only the part that changed. Name every flaw
that remains in the delivery message; never claim a match the
picture does not show.
