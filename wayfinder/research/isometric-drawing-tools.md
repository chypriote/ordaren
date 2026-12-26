# Which tools draw an isometric world in a browser?

Research for [issue 21](https://github.com/chypriote/ordaren/issues/21). All facts were checked on 26 December 2026.

Marks: **(measured)** is a test made for this page. **(computed)** is arithmetic from the numbers of the globe. **(judgment)** is an opinion. All other claims have a source.

## Short answer

**Use PixiJS 8, with its WebGL renderer, for the close view. Keep the globe page as it is for the moon view. Put a fade between them.**

Why (judgment):

1. **It draws more than one town needs.** On a computer with a graphics card, its normal sprites reach about 47,000 moving things at 60 frames each second. See [Speed](#speed).
2. **It leaves time for the rules.** The rules and the drawing share the same second. PixiJS gives most of the drawing work to the graphics card.
3. **It is only a drawing tool.** It has no game rules that we must work around. It adds about 190 to 260 KB.
4. **It takes pictures from every source.** Drawings by code, pictures by Nico and pictures of 3D models all become the same thing: a sprite on a sheet.
5. **Claude can write and test it.** The package brings its own instructions for coding agents, and it runs in the test browser without a graphics card.

**What can change this answer:**

- If the buildings and people must be real 3D models that turn in the view, take **Three.js** with a flat camera.
- If the look must stay as simple as Meanwhile Islands, and no more than about 3,000 things move on the screen, a **plain canvas** is enough and needs no tool.

**Protect the choice:** the rules must not know the drawing tool. They give a list of things with a place, a kind and a state. Then the tool can change later without a change to the world.

## The candidates

Size is the smallest useful file after gzip **(measured)**. "Bundle" means that a build step kept only the parts that a sprite world needs. "Full file" is the complete ready file from the package. Version, date and license come from the npm registry.

| Tool | Version, last release | License | Size | Fit for Ordaren (judgment) |
| --- | --- | --- | --- | --- |
| Plain 2D canvas | Part of the browser | None | 0 KB | Good for a small, simple view. Second choice. |
| **[PixiJS](https://registry.npmjs.org/pixi.js)** | 8.24.0, 2026-12-18 | MIT | 189 KB bundle, 257 KB full file | **Best fit.** |
| [Three.js](https://registry.npmjs.org/three) | 0.188.0, 2026-12-21 | MIT | 136 KB bundle | Best if the world is made of live 3D models. |
| [Phaser](https://registry.npmjs.org/phaser) | 4.3.0, 2026-12-10 | MIT | 408 KB full file | Good, but it is a full game engine. We would use a small part. |
| [LittleJS](https://registry.npmjs.org/littlejsengine) | 1.31.5, 2026-12-18 | MIT | 183 KB full file | Very fast. Made for small games, with less help for isometric views. |
| [melonJS](https://registry.npmjs.org/melonjs) | 20.24.2, 2026-12-25 | MIT | 383 KB bundle of everything | The best support for isometric tile maps. We do not plan a tile map. |
| [Excalibur](https://registry.npmjs.org/excalibur) | 1.0.1, 2026-11-13 | BSD-2-Clause | 183 KB full file | A game engine. Nothing that PixiJS lacks for us. |
| [Babylon.js](https://registry.npmjs.org/@babylonjs/core) | 9.40.0, 2026-12-14 | Apache-2.0 | 338 KB small bundle | 3D engine. Larger than Three.js for the same work. |
| [PlayCanvas](https://registry.npmjs.org/playcanvas) | 2.25.0, 2026-12-17 | MIT | 773 KB full file | 3D engine. Too large for this. |
| [MapLibre GL](https://registry.npmjs.org/maplibre-gl) | 6.23.1, 2026-12-21 | BSD-3-Clause | 414 KB full files | Made for maps of the Earth. The [radius of the Earth is fixed in its code](https://github.com/maplibre/maplibre-gl-js/blob/v6.23.1/src/geo/lng_lat.ts). |

Not suitable now:

- [Isomer](https://registry.npmjs.org/isomer): the last release is from 2016.
- [Traviso](https://registry.npmjs.org/traviso.js) 0.2.0 (2026-03-26): an isometric engine on PixiJS, but it needs PixiJS 7 and does not accept version 8.
- [KAPLAY](https://registry.npmjs.org/kaplay): the last stable release is from June 2025.
- [Konva](https://registry.npmjs.org/konva) 10.14.0 is alive, but it is made for shapes that a person edits.

**Isometric is not a feature that we must buy (judgment).** For a point on the ground, `screen x = (x - y)` and `screen y = (x + y) / 2`. Then we draw the things at the back first. This is a few lines in every tool. Phaser and melonJS help only with maps made of equal tiles from the editor Tiled.

## Speed

### On a computer with a graphics card (not our test)

The [WebGL Engine Bench](https://github.com/KilledByAPixel/webgl-engine-bench/blob/main/RESULTS.md) counts how many moving sprites of 24 x 24 pixels still give 60 frames each second. One computer: Intel i7-3770, NVIDIA RTX 2070 Super, Chrome 154.

| Tool and way | Most sprites at 60 frames |
| --- | --- |
| LittleJS, fast way | 451,696 |
| PixiJS, `ParticleContainer` | 365,007 |
| LittleJS, normal way | 206,837 |
| PixiJS, normal `Sprite` | 46,866 |

The author of LittleJS started this test, and it has results from one computer only. It does not test a plain canvas. Its Three.js numbers are for 3D cubes: 61,285 when they are drawn together, and 5,380 when each cube is a separate object.

### In our test browser, without a graphics card (measured)

**These numbers compare the tools. They are not the speed on Nico's computer.** The browser drew everything with the processor (4 cores).

The test: small people of 16 x 24 pixels walk on a screen of 1280 x 720. They are sorted from back to front in each frame. All tools drew the same scene. Each run had 2.5 seconds of measurement. "Our side" is the time of our code and the tool in the main program. "Frame" is the time between two pictures; 16.7 ms is 60 frames each second, which is the most that the browser gives.

| People | Plain canvas: our side / frame | PixiJS `Sprite` | PixiJS `ParticleContainer` | Three.js, drawn together |
| --- | --- | --- | --- | --- |
| 1,000 | 0.9 / 16.7 ms | 0.5 / 16.7 ms | 0.2 / 16.7 ms | 0.1 / 16.7 ms |
| 3,000 | 2.4 / 16.7 ms | 2.0 / 19.8 ms | 0.2 / 16.7 ms | 0.1 / 17.2 ms |
| 5,000 | 11.8 / 16.6 ms | 3.5 / 29.5 ms | 0.4 / 24.6 ms | 0.2 / 26.7 ms |
| 10,000 | 22.0 / 27.4 ms | 8.6 / 56.5 ms | 0.7 / 43.9 ms | 0.4 / 51.7 ms |
| 20,000 | 50.8 / 54.1 ms | 18.6 / 104.7 ms | 1.3 / 82.8 ms | 0.6 / 94.9 ms |

A plain canvas that draws each person again from shapes, and not from a ready picture, needed 21.8 ms for each frame with 5,000 people and 85.1 ms with 20,000.

What this says (judgment):

- **Without a graphics card, the plain canvas is the fastest.** So it is a real option for old computers.
- **With a graphics card, "our side" will count most.** In our test the plain canvas pays 11.8 ms there for 5,000 people, and PixiJS pays 0.4 to 3.5 ms. The rest is free for the rules. With a graphics card the numbers will be different, but the order is probably the same.
- **One town needs far less than all these limits.** A town of 5,000 people shows perhaps 500 to 2,000 at one time. So speed alone does not decide between PixiJS and a plain canvas.

## Zoom from the whole moon to one street

All numbers in this part are computed.

| View | Ground in one pixel |
| --- | --- |
| Whole moon on a screen 720 pixels high | 9.8 km |
| Best ground picture of the globe (16,384 pixels around) | 1.2 km |
| Closest zoom of the globe today (`SMAX` in [`globe.js`](https://github.com/chypriote/ordaren/blob/main/globe/page/globe.js)) | 0.35 km |
| A whole town of 2 km on the screen | about 2 m |
| Street, where a person is 24 pixels high | 0.07 m |

From the moon to the street is a factor of about 135,000. From the closest zoom of the globe to the street is still a factor of about 4,900. This gives three rules for every tool:

1. **No set of pictures can cover this.** One town of 2 x 2 km at street zoom is a picture of about 28,000 x 28,000 pixels. So the ground of the town is drawn by code, or from pieces that repeat, one block at a time.
2. **Each zoom has its own things.** Far: a town is one mark, and a caravan is one dot. Near: roofs and carts. Close: people. We draw only what the zoom can show.
3. **Each town has its own zero point.** The graphics card stores places with about 7 digits. If the zero point is the middle of the moon map, the smallest step near the edge of the map is about 1 m, and people jump. If it is in the town, the smallest step at 50 km is 4 mm.

What the tools give for the zoom:

- **Plain canvas:** the browser guide says [do not scale pictures in each frame](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas), and to keep copies of several sizes. A smooth zoom works against this advice. Meanwhile Islands zooms only between [0.04 and 2.2](https://github.com/simonenuts/meanwhile-islands/blob/main/src/app.js), and uses small saved pictures of the far islands.
- **PixiJS:** it can make the smaller sizes of a picture itself ([`autoGenerateMipmaps`](https://github.com/pixijs/pixijs/blob/v8.24.0/skills/pixijs/references/assets.md)), and skip things outside the screen ([culling](https://github.com/pixijs/pixijs/blob/v8.24.0/skills/pixijs/references/performance.md)). The add-on [pixi-viewport](https://registry.npmjs.org/pixi-viewport) 7.1.1 (MIT, 2026-12-25) gives drag, wheel and pinch for PixiJS 8.
- **Phaser:** its fast layer for large tile maps [does not support isometric maps](https://github.com/phaserjs/phaser/blob/v4.3.0/skills/tilemaps/SKILL.md).

## How the globe leads into the isometric view

**Good news: the two views already use the same kind of camera.** The globe draws the moon as if seen from very far away, without perspective (`proj` in [`globe.js`](https://github.com/chypriote/ordaren/blob/main/globe/page/globe.js)). An isometric view also has no perspective. So the change between them is only a turn and a tilt.

At the closest zoom of the globe, the ground on the screen is almost flat. The curve moves a point in the corner of the screen by less than 1 pixel (computed: 0.8). So there the ground can turn by 45 degrees and shrink to half its height, and the eye sees one movement of the camera.

The way in, step by step (judgment, not built):

1. Nico chooses the town, or zooms in on it. The globe flies there. It has the movement for this already.
2. The globe turns by 45 degrees and tilts until its height is half.
3. Mist or clouds cover the ground, because no picture exists between 350 m and 2 m for each pixel.
4. The close view appears under the mist, with the town small in the middle, and the zoom goes on.
5. To go out, the same steps run backwards.

Three ways to build it:

| Way | For | Against |
| --- | --- | --- |
| **Two layers on one page: the globe, and PixiJS above it (recommended)** | The globe stays as it is and gets only the tilt. PixiJS loads when somebody goes to the town. | Two drawing areas for a short time. |
| The globe moves into PixiJS | One drawing area. PixiJS accepts [our own shaders](https://github.com/pixijs/pixijs/blob/v8.24.0/skills/pixijs/references/custom-rendering.md). | We write the globe again, and nobody sees a difference. |
| The whole moon is isometric | One view for all. | The moon is round. A flat map of it has wrong shapes, and we lose the globe that Nico has. |

A smooth zoom without mist needs a layer in the middle: the land for about 50 km around the town. The heights of the globe have one value for each 10 km, so code must invent the smaller hills. This can come later.

## How the pictures can be made

A tool does not decide this. PixiJS takes all three ways, and one town can mix them.

| Way | Who works | For | Against |
| --- | --- | --- | --- |
| **1. Drawn by code** | Claude | No picture files. Every house can be different. Colors follow the season, the hour, war and ash. The [2D reference](https://github.com/simonenuts/meanwhile-islands/blob/main/src/draw.js) works like this: its drawing file has 3,442 lines. | A simple, flat look. Knights with shiny armor are hard. Each new thing is new code. |
| **2. Drawn pictures** | Nico | The richest look, and it is Nico's own. | Every picture needs the same angle, light and scale. A person who walks needs many pictures: 8 directions x 8 steps = 64 for each kind of person. |
| **3. Pictures made from 3D models** | Claude, or Nico with Blender | Angle, light and scale are always the same. One model gives all directions and steps, and a night version. | Somebody must make or find the models. The look can become cold. |

**Way 3 works with the tools that we have (measured).** A test drew a small house from four sides with Three.js in the test browser, with a clear background and the correct 2:1 angle, in 0.07 seconds. So Claude can make sheets of sprites without Blender. Three.js is then a workshop tool, and the page does not load it. Blender is free under the [GPL](https://github.com/blender/blender/blob/main/COPYING).

**Recommended mix (judgment):**

- **Ground, water, roads, fields, smoke and light:** by code.
- **People, animals and carts:** from simple 3D models, or by code. They are small on the screen, and they need many directions.
- **Special buildings and large things:** pictures by Nico. They stand still, so one picture is enough.

**One rule for all pictures:** no perspective, the camera 30 degrees above the ground, and the ground turned by 45 degrees. A square on the ground is then twice as wide as it is high. The light always comes from the same side, and the background is clear. If this rule changes later, every picture must be made again.

**The two references:** Meanwhile Islands is not isometric. It draws flat pictures that are sorted from back to front. [Mossmere](https://github.com/emollick/mossmere) is a real 3D town with a [flat camera](https://github.com/emollick/mossmere/blob/main/src/world.js), and all its models are [made by code](https://github.com/emollick/mossmere#simulation-and-artwork). So the look of Mossmere is an argument for Three.js or for way 3, and the look of Meanwhile Islands is an argument for way 1.

## How well Claude can write and test it

| Tool | Instructions for agents | Risk (judgment) |
| --- | --- | --- |
| Plain canvas | Not needed. It is old and changes little. | Lowest for writing. We must build the zoom, the clicks and the light ourselves. |
| PixiJS | [Inside the package](https://github.com/pixijs/pixijs/blob/v8.24.0/skills/pixijs/SKILL.md), for the same version. They list the mistakes that give no error. | Old PixiJS 7 code from memory. The instructions cover [the change to 8](https://github.com/pixijs/pixijs/blob/v8.24.0/skills/pixijs/references/migration-v8.md). |
| Phaser | [Inside the package](https://github.com/phaserjs/skills). | Old Phaser 3 code from memory. Version 4 is from April 2026. |
| Three.js | [One page for language models](https://github.com/mrdoob/three.js/blob/r188/docs/llms.txt). | Low. But light, shadow and models are more work than sprites. |

- **Tests (measured):** a plain canvas, PixiJS and Three.js all ran in the test browser with [Playwright](https://github.com/microsoft/playwright), and it could take pictures of them. So Claude can look at the result before Nico does.
- **No build step is necessary (measured):** the test used the ready file `pixi.min.mjs` directly. This fits the website, which is only copied files. Keep a fixed version of the file in the repository.
- **Use WebGL, not WebGPU:** PixiJS calls WebGL [the production choice, and WebGPU experimental](https://github.com/pixijs/pixijs/blob/v8.24.0/skills/pixijs/references/core-concepts/renderers.md). Its canvas renderer is only a last resort.
- **A way to live 3D later:** [PixiJS 3D](https://registry.npmjs.org/@pixi/3d) 0.2.1 (MIT, 2026-12-21) puts 3D models into a PixiJS page. Its first full release, 0.1.0, is from November 2026. It is too young to build on now.

## Limits of the website

GitHub Pages allows [1 GB for the site and about 100 GB of traffic each month](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). The ground pictures of the globe take 16 MB. PixiJS and a few sheets of sprites are small next to that.

## What is not verified

- The speed on Nico's computer and on a phone. The test of the view must measure it.
- The speed of a plain canvas on a computer with a graphics card. No source with numbers was found.
- The tilt of the globe and the fade. The numbers say that they fit, but nobody built them.
- pixi-viewport with PixiJS 8.24. Its package says that it accepts version 8. No test was made.
- The websites of PixiJS, Phaser, Three.js, MDN, Blender and GitHub Docs were blocked. The same texts were read in their packages or repositories. The MDN and GitHub Docs links lead to the published pages of the texts that were read.
