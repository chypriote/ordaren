# Globe of Ordaren
The land that it shows stands in [`base/land/`](../base/README.md#the-land): the places, roads, villages, footpaths and great rivers. `page/` only draws it. To look at it, run `python site/build.py`, then `python -m http.server --directory _site` in the root of the repository, and open http://localhost:8000/globe/. To build it again, you also need `places.js` with the first spelling of the names, and the list `places-names.json`. They are not in this repository. The scripts look for both below `/mnt/project-files/`.

## Goods

`python globe/town_goods.py` writes `base/first-day/goods-of-places.csv`: how well each town makes each good, from the ground around it. Test it with `python -m unittest test_town_goods` in `globe/`. The towns with a mine are in `base/first-day/mining-villages.csv`. `node world/scripts/trade/cards.mjs` writes `page/trade.json`: what each town makes, sells and buys in the first year, and its money. The card of a town shows it.

## Check roads, places, villages and paths

`check.py` measures the globe and says what does not make sense. It changes nothing. It needs numpy, numba, scipy and Pillow. It reads the kinds of ground from height.png and the heights of a road from the [fine heights](#fine-heights). Run it before and after you move a road, a town or a village.

| Command | What it checks | Time |
|---|---|---|
| `python check.py Colsass` | One place | seconds |
| `python check.py Campouvre Maigel` | The road between two places | seconds |
| `python check.py towns` | All towns and strongholds | seconds |
| `python check.py missing` | Each town with each other town: is a road missing? | 1 minute |
| `python check.py roads` | All cart roads, and roads that lie on top of each other | 1 minute |
| `python check.py villages` | All villages and camps | seconds |
| `python check.py paths` | All footpaths | seconds |
| `python check.py site Maigel` or `site 5.8N 92.3W` | The best spots for a city within 150 km, up to five | seconds |

- `!` means that a better line exists, or that two facts of the globe do not agree. `?` means that the position is unusual and needs a reason. Read the pages of the wiki before you change something: some roads are long and empty on purpose.
- **A place** gets a finding when it stands in a lake, when a city is far from water, when a farm city has no villages, when no cart road comes to it, when its order guards no road there, when knights stand far from the crevices and the volcanoes, or when no direct road goes from a stronghold to a farm city. It also gets a finding when a farm city is above 1,500 m or has little good ground, when a mine is below 200 m, when a city stands at the source of a river, or when its text names a thing that the globe does not show near it, such as ore, wood or fish.
- **A road** gets a finding when it has 300 km or more without a village and another line has clearly more villages, when it climbs a ridge, or when it lies in open water.
- **Too many roads.** `roads` also lists the roads that cross the same wide river two times between two stops, and the roads that run side by side for more than 170 km, at most 45 km from each other. `towns` lists the towns that stand less than 300 km from each other. Each one needs a cause: a ridge, a lake, or a river with a road on each bank.
- **A road is missing** when two towns are at most 1,900 km from each other, a good line exists between them, and the way of today is 1.4 times as long or longer. A line is not good when it crosses water, a ridge or the crevices, or when it has 300 km without a village.
- **A village** gets a finding when it stands less than 8 km from a cart road, when no path comes to it, when it is more than 400 km from a road, or when it has no water or no food. Food is good soil or river mud for a farm village, the shore for a shore village, trees for a wood village, and hills for a hill village. The script does not judge the wells and the paths of the Sorenai, because they hide them.
- **A path** gets a finding when it copies a road or another path, when it runs beside a road or crosses it, when it has no link to a road, when it ends in the wild, when it goes over open water, or when it goes around too much. The Sorenai cross a cart road where nobody sees them, so the script permits it.
- **A new city.** `site` reads only the land, no road and no wiki page. It counts good ground and river banks for fields within 50 km, fish from the Mere, Mirova and the lakes, water at the city, rivers that meet, a river mouth, a shore and a wide river. Water that closes more than half of the circle around the city protects it. Other towns on the same water that carries boats are trade partners. Easy walking, flat ground, ground higher than the land around it and a place far down a river add to the score. Dry ground, steep ground, hard walking, fresh water more than 50 km away, poor soil, a height above 1,500 m and a place near the source of a river lower it. The score goes from 0 to 10. It counts no terrace and no fish from a river. A spot does not come much closer to another town than the start does. The list is a reason to look: Nico's choice is not always the first spot. Woods within 100 km, as the globe pictures show them, add a little, because people burn wood. Metal near the city adds to the score. The ground decides where it lies, and `KNOWN_ORE` in the script holds the mines of Ferrun and Caldrun that the ground does not show. The globe shows no springs, so `site` cannot count them. The score is tuned on the cities of the globe and on the spots that Nico chose. `test_check.py` holds them.
- The limits stand at the top of the script. They come from the roads and places that Nico corrected or accepted.
- The script does not judge the way through the crevices, because the map has one kind of ground for each 10 km. It also does not judge the lines of small paths, wooden roads and water ways.

## Fine heights

height.png has one height for each 10 km, so most valleys are missing in it. `heights.py` puts them back, with one height for each 2.4 km:

- Each river has a valley, and its bed never climbs on its way down.
- Between the rivers stand low hills, and the rain cuts side valleys into them. Steep land has higher hills and deeper valleys than flat land.
- The rivers, the lakes, the towns and the kinds of ground stay as they are. Lakes are flat, and no hill stands in a town.

The heights are not in the repository, because the same land always gives the same heights. The first use takes about half a minute and puts a copy into the folder for temporary files. A change of height.png, rivers.json, a town or the script makes new ones. `python heights.py` measures the result.

`ways.py` holds the lines of roads and footpaths. Use it for new ones:

- `Land(G).road(a, b)` gives the line of a new road. A rough step on height.png chooses where it goes, with the costs that give the lines that Nico chose. A fine step then moves it into the valleys, at most 40 km to each side.
- `Land(G).footpath(…)` gives the path of a village (version 53).

`check.py` uses the fine step to find a better line for a road.

- Water beside the road and a town on the way make a step easier. A climb, a wet bank, the deep forest and another road beside this one make it harder.
- The cost of a river grows with its width. It is lower beside a town or a crossroad, where people keep a ferry or a ford.
- A road goes into a lake only where its line already lies in it.

The page shows these heights at its closest zoom, where the ground pictures begin to look soft:

- `build/relief.py` writes what the page needs: 32 pictures `page/t/h_X_Y.webp` with the hills and valleys (5 MB for the whole world), and `page/rivers.bin` with the lines of the rivers (0.2 MB). Run it in `build` after each change that makes new heights. It takes about half a minute.
- The page loads them only at the closest zoom, and only for the land in view.
- The graphics card draws the light on the hills, and makes the shores sharp. Hills of less than 4 km come from chance, so that the ground is not flat between the real ones. They mean nothing for the roads.
- The page measures the first views. When a computer needs more than 50 ms for a view three times, or more than 200 ms one time, it draws the plain pictures again. The rivers stay sharp.

## City score

The "City score" button colors the land by the score that `check.py site` uses, and the cards show the score. The page reads `page/score.png` and `page/score.json`. Water, mud, and the land within 30 km of the crevices, the lava, the volcanoes and the ice have no color, because no city can stand there. Make the two files again when the score, the ground, a river or a place changes:

    python score_map.py

It takes about three minutes. It needs numpy, numba, scipy and Pillow.

## Change the land

A script that changes the land imports `land.py` and works on the files in `base/land/`: `roads = land.read('roads')`, then `land.write('roads', roads)`. The names are `places`, `roads`, `villages`, `paths` and `rivers`. The scripts up to version 54 wrote `page/data.js`, which held the same lists before, so do not run them again on the land of today.

## Build it again

`page/` is the published page. `build/` makes it (Python 3 with numpy, numba, scipy, Pillow; Node for places.js).

Run in a scratch folder `gw/` next to a folder `g3/` that holds a copy of `page/`:
1. `python3 step1.py 4096 5` : terrain and water, writes base4096.npz (3 min)
2. `python3 final.py rivers`, then `python3 places.py` : rivers, places, roads
3. `python3 final.py t 0,0 1,0 ...` : 32 ground pictures (x 0-7, y 0-3), 40 s each, into raw/
4. `python3 pack.py data pics` : writes data.js, height.png and t/ into ../g3

Places and texts come from /mnt/project-files/map/places.js. Texts of the lands and of About are in pack.py.
`node gi.js` and `node g.js` test the page on port 8125.

Version 2 (2026-12-25): lands with causes, new and moved places, roads in stages, villages. run.sh does steps 2 (part) to 4. Positions, roads and place texts: places.py. History behind it: the doc in /channel_private/world-history.md.

Version 3 (2026-12-25): the world is 20,000 km around (before: 30,000). In world.py, RK is the real number of km in one degree; KM = 83.33 is only an inner unit. Use at least 2048 for step1.py: 1024 fails.
Fields come from soil and nearness to water (step1.py). New lands: far range, salt basin, old shield, fold hills. towns.py holds the life of each town. places.py also makes inns, villages, footpaths, mountain paths and crevice paths. run.sh makes everything; pk.log ends with END.

Settlements (2026-12-25, wish of Nico): people.py runs after places.py. It gives each piece of land a value (water, food, danger, history, market) and puts inns, villages, camps and footpaths only where people have a reason to live. Barren land stays empty.

Empty land (wish of Nico): people.py also writes cause.npy, one cause for each piece of empty land (list in the file). pack.py puts it in the low 3 bits of blue in height.png, and globe.js shows it as "Why nobody lives here". empty.py draws the empty areas as a check (em.png).

Version 4 (2026-12-25): the crevices have a west arm (world.py, armla). Order: step1.py 4096 5, final.py rivers, endlakes.py, final.py rivers, dry.py, places.py, people.py, 32 tiles, pack.py data pics.

Version 5 (2026-12-25): each order has a stronghold on the east edge of the crevices and holds a way through them (places.py, edge()). Outposts in the crevices are kind 11 (people.py). Pelora and Cavara are type 'post'.

Version 6 (2026-12-25): fallen kingdom. 5 farm cities, 5 volcano towns, 6 ruins (type 'fall').

Version 7 (2026-12-26): people work only the soil next to their villages. wild.py paints the fields (larger than true, so that you can see them), the woods, the steppe, the reed marsh and the three strange places on the good soil. final.py also writes which ground changed, and pack.py takes all other ground from the pictures of the version before: copy `page/t` to `build/old` before you run it. base4096.npz is not in the repository. Make it again with the order of version 4, but keep rivers.json.

Names: places.py and towns.py keep the first spelling (Bonavo) as the key. build/patois.py replaces it with the accepted name from /mnt/project-files/names/places-names.json when pack.py writes data.js.

Ladrashon (accepted 2026-12-26): build/ladrashon.json holds the line and the text; places.py adds it to the roads. A road can have a text "d", which its card shows. Two outposts (kind 11) on it are added by hand in places.json.

Version 8 (2026-12-26): the corrections of the audit. It starts from the files of version 7 (commit a50a91f): put its `places.json`, `towns.py` and `page/t` into `build/old0`. Order: world.py with 4096 (the ground before is h0.npy, the ground after is h1.npy), hl.py, v8a.py (highland, valley of the Sarn, new beds), v8flow.py (small rivers on the new ground), v8b.py (forests, lava, lakes, rivers, and the bend of the volcanoes), `v8c.py Famashon` (places, roads, inns, bridges, texts), v8d.py (farm villages near Valmor), v8e.py (no lake on the lava), 32 tiles, `pack.py data pics`. v8.json, new27.json and new28.json hold the lines that Nico accepted. A stone bridge is kind 12. After the bend, turn a longitude of version 7 into the new one with `fwd` in v8lib.py.

Version 9 (2026-12-26): the corrections after the review of the towns and roads. It starts from the files of version 8: keep its `base4096.npz` as `base.v8.npz`, `places.json` as `places.v8.json`, `rivers.json` as `rivers.v8.json` and `cause.npy` as `cause.v8.npy`. Order: `isl9.py world8` and `isl9.py world9_new` (the ground of the Mere before and after; world9_new.py is world.py with `ISL=((-3.75,-2.2,.42),(-8.75,8.75,.36),(8.35,5.0,.38))`), `v9g.py benarve` (small islands, less mud, low ground off Tendelo, springs of Benarve; it also writes mud.npy, which final.py and pack.py use), `v9.py 1 7 2 5 6a 6b 4` (each step is one point of the review), the tiles `3,1 4,1 3,2 4,2 2,1 2,2 6,1 0,2`, `pack.py data pics`. rt9.py and rtq.py found the lines in new9.json and newq.json. An empty watch house is kind 13.

Version 10 (2026-12-26): the corrections after the third review. It starts from the files of version 9 (commit d880476): keep its `places.json` as `places.v9.json`. Order: wood.py (wooden roads on the mud, writes wood.json), float.py (floating paths, writes float.json), `v10.py 1 2 8 9 3 4` (stops at Ridouce, wooden roads, floating paths, path to Nemuriz, nothing in the lakes, farm villages at Luscet and Narmay), the tiles `2,1 4,2 6,2`, `pack.py data pics`. chk.py holds the shared helpers. A floating path is a road of kind "o".

Version 11 (2026-12-26): more places with ore. Run `python3 v11.py` once on the files of version 10. It needs only the published page. It adds Rialta and its road, makes Caldrun a city on the river Brunn, adds nine farm villages and seven working places, moves Brascalon to the south bank of the river, and paints the fields, the houses and the wider river into `page/t`. It also makes the footpaths around the river again: each village takes the easiest way to a road, and uses the paths that are there already. Kind 14 is a mining village, 15 a melting place, 16 a wood landing.

Version 11b (2026-12-26): the road from Rialta to Malfan. Run `python3 v11b.py` once on the files of version 11. It draws the road on the north bank of the river, and makes the footpaths beside it again, as version 11 does at the Brunn.

Version 12 (2026-12-26): the groves and the clans. Run `python3 v12.py` once on the files of version 11b. It adds the six named clans of Medrenne and the clan Doloneshi as places of type 'clan', and gives each settlement of the Sorenai the list `c` of its clans. globe.js shows a grove as a tree, a clan as a flag, and writes the clans of a settlement below its name when you zoom in.

Version 13 (2026-12-26): the families and the arms. Run `python3 v13.py` on the files of version 12. It gives each town the list `f` of its families from `wiki/numbers/family-names.csv`, and each place its picture `i` and its region `r` from the wiki. The search, the list of places and the cards show the picture beside the name. The page takes the pictures from `../wiki/pictures/`, so you see them only on the website that `site/build.py` makes. Run it again when the families change, or when a place gets new arms.

Version 14 (2026-12-27): the temples and monasteries of the three faiths. Run `python3 v14.py` once on the files of version 13. It reads the places and their texts from faith.json, adds them as types 'temple' and 'monastery' with the faith in `g`, makes a footpath from the next road or footpath to those that stand away from it, and moves the inn on Salcassen to the crossing with Famashon. globe.js shows them as a diamond. Tarras stays a ruin and gets the diamond too.

Version 15 (2026-12-27): the south of the Mere. Run `python3 v15.py` once on the files of version 14, then `python3 v13.py` and `lords.mjs`. It adds the coastal town Ulonda and its road over the old low range, moves Bonripos under the pass and Mescena onto it, lets Vasolson follow the rivers from Ferrun to Narmay, and bends Famashon and the wooden road to the two towns. The inns of the old line move to the new one, and villages that lose their road get a new footpath.

Version 16 (2026-12-27): the roads follow the rivers. Run `python3 v16.py` once on the files of version 15. roads16.json holds the new line of each road, by its number in places.json. The lines stay 5 to 18 km from the rivers, pass near the villages and avoid steep ground, deep cracks and lakes. The script puts the lines in and measures them, moves the inns and outposts to them, and makes the footpaths beside them again: each village takes the easiest way to a road, and uses the paths that are there already. It adds the quiet road from Ruvalda to Zommar, the road from Foscar to Vosperse, and the water way on the Lorn as a road of kind "b".

Version 17 (2026-12-27): the Lorn winds. Run `python3 v17.py` once on the files of version 16. BENDS in the script holds each wide bend and its cause. The script moves the ground on both sides with the river: the pictures in `page/t`, height.png, rivers.json, the villages, the roads and the footpaths. The towns stay.

Version 18 (2026-12-27): a dry valley west of Valmor, and seven new lines. Run `python3 v18.py` once on the files of version 17. AX in the script holds the line and the height of the valley floor. The script lowers the ground there, in the pictures in `page/t` and in height.png. roads18.json holds the new lines: Ducashon and Vasolson go through the valley, Grancausse follows a stream between Maigel and Campouvre and passes more villages between Zommar and Colsass and between Ridouce and Cantermon, Ducashon goes near the shore between Ferrun and Tendelo, and Brascalon goes on from Picendre to Zommar (number 106). Between Picendre and Lacaten it is only a small path (kind "m"), without inns. The water way on the Lorn goes on from Coflens to Piassut. Colsass gets the color of Luctarond, and Vosperse and the road from Donselva to Bomola lose the color of Ambrast.

Version 19 (2026-12-27): towns, roads, villages and paths together. Run `python3 v19.py` once on the files of version 18 (about 90 seconds). roads19.json holds the new lines: five roads between markets, Rancasson from Donselva to the crossroad with Nova Shon, a small path beside it along the river, the road from Tabui to Durrive, and the three roads of Girest. The script does this, in this order:

- It moves Girest to the place where two large rivers meet, with a bridge. Porsenza and Grassaut lose their roads. Salcassen ends at Bimagro.
- Where two roads go side by side, both get the same points. `globe.js` then draws each piece only once.
- It puts the inns and outposts on the new lines.
- It moves about 650 villages and camps that stood on a road, or had no water, no food or no road near them. Their fields move with them, in the pictures in `page/t`.
- It makes all footpaths again. Each village takes the easiest way over the land to a road or to a path of its neighbours.

Version 20 (2026-12-27): the bed of the Sarn, the new Vassarn, and all footpaths. Run `python3 v20.py` and then `python3 v20b.py` once on the files of version 19 (two minutes).

- `v20.py` gives the Sarn wide bends, each with a cause (BENDS in the script). The ground on both sides moves with it, as at the Lorn in version 17. Then it corrects the heights, so that the river falls all the way. Two side rivers that ended on dry ground now reach it.
- `v20b.py` moves Vassarn to the end of the rapids and gives it two roads and a water way to Foscar. All roads from the north-west cross the Sarn only at the bridge of Foscar. roads20.json holds these lines, and the new lines of other roads that crossed a large river two times.
- It puts the inns, the villages and the fields in order with the steps 3 to 5 of `v19.py`.
- It makes all footpaths again, and no old one stays. The Sorenai have a net of their own. The village nearest to a road comes first, and each path ends where it meets a road or another path.

Version 21 (2026-12-27): a bridge over the Sarn on Pashon Shon. Run `python3 v21.py` once on the files of version 20. Pashon Shon crosses the Sarn where the side river meets it, on a wooden bridge (kind 17 in VILLAGES). From there to Foscar, it is one road with Sarshon. Four inns of the old line go away, one new inn stands at the bridge, and three footpaths get a new end.

Version 22 (2026-12-27): no road beside another one. Run `python3 v22.py` once on the files of version 21. Brascalon joins Grancausse 260 km before Zommar. A guard house (kind 18 in VILLAGES) stands where Sarshon meets Pashon Shon. Where two roads use one line, `globe.js` writes only the name of the road that comes first in ROADS.

Version 23 (2026-12-27): the arms of the owner above each place. No data changes. globe.js takes the picture `i` of each place from the map of the wiki and draws it as a small shield. The shields grow when you zoom in. An order shows its shield with the crest. Rialta shows the arms of Foscar, its owner. Fierpel has arms but no owner, so its shield is small. A place without arms has no shield. Bonripos and Ulonda get one when their pictures exist and `v13.py` runs again.

Version 24 (2026-12-27): less crowded. The shields have no poles, and show only from about 3.5 times closer than the start, which is two presses of the plus button. The names of places show by the number of people, larger and brighter for large cities: from the start for cities from 7,000 people, after one press for places from 2,000 people, and after two presses for all others. TIER in globe.js holds the steps. `v13.py` now also gives each place its people `m` from `base/first-day/places.csv`, so run it again when these numbers change.

Version 25 (2026-12-27): the shields one zoom step earlier. No data changes. They show from about 2 times closer than the start, which is one press of the plus button, and are 20 pixels high there. When there is no room beside a place, its name stands above its shield.

Version 26 (2026-12-27): two hidden paths from Grassaut, to Permol and to Luscet. Run `python3 v26.py` once on the files of version 22, because versions 23 to 25 change no data. roads26.json holds the lines. The path to Luscet stays 50 km away from the miner camps. North of the last camp, it crosses the footpath of the miners. `check.py paths` reports this crossing, and it is on purpose.

Version 27 (2026-12-27): a small river at Solvano, 125 km long. Run `python3 v27.py` once on the files of version 26. WAY in the script holds the line. It starts in the wooded hills in the south-east, and the ground falls along it to the lake. It gives water to the farm village at 155.2° W, 0.5° N, which was 95 km from a river. It changes only rivers.json and the pictures in `page/t`.

Version 33 (2026-12-28): the "Held land" switch. No data changes. globe.js colors the land around the villages: around the Mere from `base/first-day/villages-of-the-lords.csv`, in Varagne and Neresol by the nearest city, and in Medrenne by the nearest named clan. A protected town has a shade of its protector's color. The list is on the website, so the switch does not work with a web server in `page/` only.

The same version brings more from the living world page: a temple is three pillars and a monastery one standing stone; cards show the signs of faiths, groves and Medrenne clans, the government of a town, its ruler and its protector, and each town name as a link with its arms; a click on a road picks one stage; road distances are in long days; a road has its name only under the pointer or when it is chosen; the "?" button lists the signs. The rulers come from `base/first-day/people.csv`, so they also need the website.

Villages of the lords (2026-12-26): `node globe/build/lords.mjs` gives each farm village around the Mere to its nearest lord and writes `base/first-day/villages-of-the-lords.csv`. Run it again when villages or towns move, then correct the counts on the wiki page "The first day".

Version 28 (2026-12-28): five strongholds move to water. Run `python3 v28.py` once on the files of version 27. Each place goes along one of its roads: Falsariva 76 km to the head of a stream, Lacaten 87 km into a gap between two mountains, Montrem 74 km and Nocant 84 km down to a river, and Dobeve 150 km to where a side river meets the Sarn. Three lines of Dobeve went over its old hill, so they take their own valley now: the path to Falsariva, the path to Trepass and Sarshon to Cambarca. The inns, the footpaths and one shore village there follow. The pictures in `page/t` do not change, because no fields stand at the old places.

Version 29 (2026-12-28): three more strongholds move to water, and a new road. Run `python3 v29.py` once on the files of version 28. Donselva moves 109 km to where Rancasson crosses a river, Trepass 99 km into a river valley and Passavent 89 km into a deep river valley. A cart road without a name goes from Donselva along the lakes to the Nova Shon, 610 km, with three inns. The Lorcal Shon between Dobeve, Trepass, Nocant and Passavent goes through the mountains, from village to village. Some inns, outposts and footpaths and one village follow. Two new rivers start at Torlamp: one of 121 km runs west into a lake, and one of 167 km runs south-east to a river. The Lorcal Shon from Torlamp goes beside the second one, past a waterfall at 49.9° W, 16.1° N. The two rivers change rivers.json and the pictures in `page/t`.

Version 30 (2026-12-28): the corrections after the audit of geography and geology. Run `python3 v30.py` once on the files of version 29. The Vell and two other rivers run downhill all the way, and four rivers that stopped on dry ground reach water. The mud of the Mere and four places on it stay above low water. Eight lakes that lay far below their shores are higher, and the high lake behind Cadorle stands at 2,400 m. Each lake that lay on a slope is now flat, at the middle of its shore, or lower, at the height of a river that runs into it or beside it, and the low ground around it rose to hold the water. No lake has a shore below its water. Three lakes in the ash and the ice that lay more than 500 m deep are at the middle of their shore too. Six rivers that would then climb have a deeper valley. A low sill before Sorenamai is open, so the old sea reaches the city. Cadorle and Nienfer move 70 km south-west, and the road over the main pass now goes through Cadorle, no higher than 2,300 m.

Version 31 (2026-12-28): Vannot moves to the wells, and two guard houses stand at the paved roads over the lava. Run `python3 v31.py` once on the files of version 30. Vannot takes the old place of Colsass. Colsass is the guard house of Luctarond at the east end of the paved part of Orshon, 260 km west of Vannot. Zafred, a guard house of Galbrond, takes the place of the inn east of the lava on Brascalon. The road lines do not change.

Version 32 (2026-12-28): a small path from Vannot to Zafred, with a farm village on it. Run `python3 v32.py` once on the files of version 31. The path goes on Grancausse from Vannot, then 4 km beside a river, then on the footpaths of the villages to the inn on Brascalon, then on Brascalon to Zafred. The new village stands where the next village was farthest away, and gets fields like a village near it.

Version 34 (2026-12-29): rivers that stopped short reach water. Run `python3 v34.py` once on the files of version 33. WAYS in the script gives each river end a lake, Mirova or another river, and the new part takes the easiest way down to it. The Vell starts in the water of the Mere and passes Bostre. A few cells of height.png are lower, so that no new part runs uphill. Some streams still stop on dry ground, where the land has no easy way down.

Version 35 (2026-12-29): lakes where many rivers ended on dry ground. Run `python3 v35.py` once on the files of version 34. LAKES in the script gives each lake a point in its hollow and its water level. The largest, about 230,000 km², covers the north-east steppe at its natural size. Its hollow had straight edges, so the script gives the ground there bays, capes and arms (SHAPE). It covers the old spot of Bevvig, so the city moved to 28.39° N, 118.92° E, where a wide river meets the lake. The great road goes through it, with a stone bridge. Lakes on the old shield, near Quires and at 10° S 124° W and 4° S 126° W take the other rivers, and three short rivers lead on to water. Villages, inns and footpaths moved off the new water.

Version 36 (2026-12-29): 22 cities move to better land. Run `python3 v36.py` once on the files of version 35. MOVED in the script gives each city its new spot. A road keeps its line far from the city and takes the easiest way for the rest, and its stage lengths change with it. Villages, inns, bridges, footpaths and the pictures of the ground stay where they are, so `check.py villages` and `check.py paths` report what now stands alone.

Version 37 (2026-12-29): the accepted places are on the globe. Run `python3 v37.py` once on the files of version 36. Boccalt moves to the shore, a new town (Focol) takes its old place, and 25 more places come. No road, village or path changes. Each accepted place has a wiki page, and the globe links each place entry to it.

Version 38 (2026-12-29): the new towns and the four cities around Solvano. Run `python3 v38.py` once on the files of version 37. It reads their names and spots from the wiki page "Names of new places", so the globe has 4 cities and 499 towns more. No town stands where the city Mepersa stands. No road, village or path changes, and these places have no wiki page yet.

The globe shows the dots by the zoom levels of issue 253: great cities from the start, cities and strongholds after one press on the plus button, and all other places after two. Near the edge of the globe, only great cities show. `v38.py` marks the great cities and cities with `z` in `data.js`.

Version 39 (2026-12-29): no new town deep in the great forest. Run `python3 v39.py` once on the files of version 38. 15 new towns go away, each more than 90 km (3 days of walking) inside the forest that the Olmiri hold. Ameza and Buegiaro become guard houses of Galbrond on Brascalon and of Luctarond on Orshon. The old places stay.

Version 40 (2026-12-29): Tabrace and Sordaun go away. Run `python3 v40.py` once on the files of version 39.

Version 41 (2026-12-29): eleven towns that stood far from water move to it. Run `python3 v41.py` once on the files of version 40. MOVED in the script gives each town its new spot. Roads, villages and paths stay where they are.

Version 42 (2026-12-29): all cart roads again, from the towns of today. It needs the files of version 41. In `build/`, run `python3 v42.py build raw.pickle` (20 seconds), `python3 v42.py merge raw.pickle lines.pickle` (two minutes) and `python3 v42.py write lines.pickle` (20 seconds), each one once. `python3 v42.py picture lines.pickle map.jpg west east south north` draws a part of the globe.

- A road goes from town to town on the easiest way over the land. Water beside it and a town on the way make a step easier. A ridge, a wide river, the great forest and the lava make it harder. No old road pulls it. The numbers at the top of the script choose the 12 lines that Nico chose from pictures.
- Two crossroads near each other become one, and a crossroad near a town moves into it. Where a road leaves a town or a crossroad at a sharp angle, it leaves the other road later, at a crossroad of its own.
- The roads through the crevices keep their lines. So do the small paths, the wooden roads, the floating paths, the water ways, the villages, the inns and the footpaths. Only the stone bridges, the bridge on the Sarn and the guard houses Ameza and Buegiaro move with their roads.
- NAMES in the script gives each named road its stops. Famashon goes away. Grancausse is seven roads now.
- LAKE is the road over the water between Borsera and Basboca. Basboca and Poroto move, and the town Maresto is new.
- JOINTS makes a town of each of the two crossroads at the pass over the volcanoes: Dendiqui is new, and Casmi moves 110 km. The small path from Mondorm ends at Larsolco, and the part from Vetroner to Picendre is a path of its own.
- `wishes()` puts the stronghold Teferm at the top of the pass, takes Praersi and its road away, and leads the road from Casmi straight to Biancogu. An inn stands where this road crosses the path from Mondorm.

Version 43 (2026-12-29): the villages, inns, camps and footpaths go away, because they stood for the old roads. Run `python3 v43.py` once on the files of version 42.

- These stay: the Sorenai villages and their paths, the outposts in the crevices, the bridges, the guard house, the watch house, the dead harbours, the mining villages, melting places and wood landing of Caldrun, and the inn on the road from Casmi to Biancogu.
- The fields of the old villages are still in the pictures in `page/t`.

Version 44 (2026-12-29): the cart roads go into the nearest valleys of the fine heights. Run `python3 v44.py` once on the files of version 43. It takes about a minute.

- Each part of a road between two fixed points looks for an easier way with `ways.py`. Fixed are the towns, the crossroads, the bridges, the inns, the guard posts, and the points where another kind of way ends. So each road keeps its towns and its links.
- The roads through the crevices, the lake road and all ways that are not cart roads keep their lines.
- 33 of the 1,205 parts move more than 20 km, and the largest move is 42 km. The roads climb less, and they cross a river 1,253 times. In version 42 it was 2,182 times.
- The roads are 2% longer, because they follow the rivers more closely. The lengths in `data.js` and in the wiki are new.

Version 45 (2026-12-29): more roads through the crevices. Run `python3 v45.py` once on the files of version 44. It takes about ten seconds.

- Rancasson and Nova Shon are one road from a crossroad in the east of the crevices to Crovi and Seccaca. An arm of Nova Shon goes to Salpian. Their old lines go away, and their 11 outposts move to the new road, each to water beside it.
- New roads go from Falsariva, from Secorshon and from Rocaud to Mescor, from Dobeve to Rocaud, from Trepass and Cambarca to Coror, from Salcassen to Mufoce, and from Luscet to Oraude. The rope path from Rocaud to Salpian starts at Mescor now.
- Where a new road starts beside an old one, it uses the same points until the two part.

Version 46 (2026-12-29): towns and crossroads come together. Run `python3 v46.py` once on the files of version 45. It takes about a minute.

- A crossroad up to 100 km by road from a town goes together with it, or up to 115 km when four roads meet there. A plain town moves to the spot near the crossroad where it has the same kind of water. Cities, strongholds, towns with a page of their own, and Maresto stay, and the roads come to them.
- The crossroad stays when the roads would run side by side for more than 25 km, or when three roads already meet in the town and the crossroad is more than 45 km away.
- 106 places move. About 200 crossroads without a town are left. In version 45 there were 386.
- The part of a road that an order guards ends at a town of an order, at the edge of the danger. Behind it, the same road goes on without an order. The new town Taglab stands where Rancasson and Nova Shon part. Toarte, Coror, Mufoce, Dendiqui and Casmi are towns of the orders now.
- The guard house where Sarshon and Pashon Shon met, and the outpost at 21.3° N, 74.6° W, go away.

Version 47 (2026-12-29): seven knight orders. Run `python3 v47.py` once on the files of version 46. Quintavorn holds Donselva, Taglab and Rancasson. Nagarast holds Passavent and Vasolson.

Version 48 (2026-12-29): Nocant, strongholds and paths. Run `python3 v48.py` once on the files of version 47, and then `python3 globe/town_numbers.py`. Together they take about two minutes.

- Nocant moves 150 km up the road, to the crossroad where the road from Trepass came in.
- 8 cart roads that only joined strongholds go away: 7 without a name, and the one from Trepass to Nocant. Lorcal Shon joins them. Near Montrem and Donselva it has its own way beside the cart roads.
- Vasolson goes from Passavent straight to Ducashon, east of Nocant. Ducashon has its own way from Trepass to Valmor, and the north road of Valmor goes through Colbe.
- Rancasson and Vasolson have no order on their free parts again.
- The path through the great forest starts at Camarsi. The path from Maigel ends at Meurosso.
- Paths go from Grassaut to Scurono, Saugo, Porlor and the road between Voupro and Boliet, and from Scurono to Luscet and Saugo.
- `c` of a cart road holds the carts in a year on each of its parts. `town_numbers.py` writes it from `base/first-day/roads.csv`, and the page draws a road with more carts broader. Roads that no order guards are plain grey lines.

Version 49 (2026-12-29): tiers and road ranks, a change of `globe.js` only. A place shows its tier: village, town, city, great city, and for the orders guard house, town and stronghold. A road shows its rank: great road (it has a name) wide, road thin, path dashed, footpath dotted. The zoom has four steps: the whole world, cities, towns, villages.

Version 50 (2026-12-29): the inns stand on the roads again. Run `python3 v50.py` once in `build/`. It takes about a minute.

- The longest way between two beds grows with a smooth scale from 5 days on rich land to 10 on poor land, and up to 1.4 times more on a quiet road. A day is 30 km. Towns, strongholds, monasteries, outposts and guard houses count as a bed.
- A crossroad gets its inn first, also where two roads cross far from any town. The more arms leave, the nearer to another bed the inn can stand, and a way that ends at this inn can be 1.3 times longer.
- An inn within 60 km of a crossroad stands on it.
- After that, an inn that nobody needs goes away, and an inn on a plain stretch moves toward the middle between its two neighbours.
- Two cart roads without a name that only ran beside another road go away: east of Bilarga, and one of the two between Giuzadar and Bordod. Run `python3 globe/town_numbers.py` after it.
- On dry ground, an inn stands only near a river or a lake. No inn stands on the pass and the lava of Brascalon, or on the first 640 km of Salcassen west of Soffisal.

Version 51 (2026-12-29): smaller dots, a ring of one thin line round a great city, and the coats of 23 new cities (the `i` field in `data.js`).

Version 52 (2026-12-29): the villages and camps stand on the globe again. Run `python3 v52.py` once in `build/`, on the files of version 51. It takes about two minutes.

- Each place is chosen by the city score of `check.py`. It comes in groups, at least 10 km from a cart road, and farm villages are rarer far from a town.
- First, each town with a farm life gets 3 to 6 farm villages within 50 km.
- Then each town gets the farm villages within 10 days that sell it the grain that it cannot grow. Fish counts for each town on fish water. In each land, as many more farm villages stand as before, for the older cities and the caravans.
- Timpoz, Vassarn and Valmor have villages around them, on poorer ground too.
- The other villages and camps are as many as before. Miner camps stand on the ways through the crevices.
- Footpaths are not placed yet, so `check.py villages` reports that no path comes to most villages.
- Run `node build/lords.mjs` after it.

Version 53 (2026-12-29): the footpaths come back. Run `python3 v53.py` once in `build/`, on the files of version 52. It takes about half an hour. `Land.footpath` in `ways.py` holds the rule, and Nico accepted it on a test region:

- A village within 30 km of a town goes to the town, or to a path that leads there. Farther out, it also goes to an inn or to any path. It takes the cart road when that is much easier.
- A river costs a walker much more than a cart, and is cheap only where a cart road crosses it. The path with fewer rivers wins.
- A path ends where it meets another path, so no two go side by side. Where it goes along a cart road, the road is the path.
- The villages near a town get their path first. The paths of the Sorenai stay as they are. Camps and outposts get no new path.

Version 54 (2026-12-29): long footpaths. Run `python3 v54.py` once in `build/`, on the files of version 53. It takes about a minute. A village without a path gets one to a road, a town, an inn or a path up to 90 km long. 7 villages get one. A village farther from everything, or on an island, lives on its own.

Version 55 (2027-01-01): rivers that end in water. Run `python3 v55.py` once in `build/`, on the files of version 54. A river that stopped less than 20 km before a larger river, a lake or a sea reaches it: 899 reach a river, and 62 reach a lake or a sea. 113 rivers still end on dry ground, because no water is near. It also changes the ground pictures of the page. Run `relief.py` after it.

Version 56 (2027-01-01): towns at better water, and no town or road in the water. Run `python3 v56.py` once in `build/`, on the files of version 55. It takes about two minutes. `MOVES` holds the new places of 18 towns. Four more towns go more than 4 km to a shore, and about 100 towns make a small step to the bank. Roads go around the lakes and beside the rivers, not in them. Villages that a new line touches move, and the footpaths follow. The road Montrem to Salpian still crosses a strait of 9 km, because no land joins its two sides.

Version 57 (2027-01-01): mining villages. Run `python3 v57.py` once in `build/`, on the files of version 56. It takes about a minute. 48 mining villages come to 33 towns: in the rims of the two old craters, in the old shield and in the folded mountains. `TOWNS` in the script says how many each town gets. The script also writes `base/first-day/mining-villages.csv`, so run `python globe/town_goods.py` after it. A village stands on the steepest ground near its town, with water near, not on a road, and a footpath goes to it.

Version 58 (2027-01-01): the town Fivegio. Run `python3 v58.py` once in `build/`, on the files of version 57. The town stands where two rivers meet, between Frescapi, Pioppoma and Mutripa. The crossroad that was 24 km away is now in the town, and its inn is gone. Its name stands in `base/land/provinces.csv` too.

Version 59 (2027-01-01): rivers flow on from dry ground. Run `python3 v59.py` once in `build/`, on the files of version 58. It takes about a minute. 44 rivers get a short last piece to a river or a lake, and 8 get a longer valley, up to 83 km long. `heights.py` digs the bed along each new line. Rivers that end in the crevices, in lava or at a volcano stay as they are, because the water sinks into the rock.

Version 60 (2027-01-01): the last rivers. Run `python3 v60.py` once in `build/`, on the files of version 59. It takes about a minute. Seven rivers join a river or a lake beside them. Where the other river lies higher, the ground of the joining river rises to it. The river of Valmor and two small ones end in a small new lake without a way out, because no water is near. Run `relief.py` after it.

Version 61 (2027-01-01): new inns. Run `python3 v61.py` once in `build/`, on the files of version 60. 17 inns stand where a way between two beds was more than a quarter too long. A busy road can have an inn with no water near. No inn stands on lava.

Version 62 (2027-01-02): 14 towns move to land with woods for fire. Run `python3 v62.py` once in `build/`, on the files of version 61. It takes about two minutes. `MOVES` holds the new places that Nico accepted. Roads, villages and footpaths follow as in version 56. The city score now counts the woods within 100 km.

## The numbers of the towns

`python globe/town_numbers.py` gives each town and city its people, fields, food and money in `base/first-day/places.csv`, and counts the carts on the roads without a name in `base/first-day/roads.csv`. Run it again when a town or a road moves, comes or goes. It takes about 30 seconds.

Then run `python3 globe/town_lands.py`. It decides which farm village feeds which town (`base/first-day/villages-of-the-towns.csv`), and which town and city have a tie on the first day (`base/first-day/ties.csv`). It takes about 30 seconds.
