# Which facts of the wiki can the rules use?

Research for [issue 19](https://github.com/chypriote/ordaren/issues/19), part of [the map in issue 18](https://github.com/chypriote/ordaren/issues/18). It describes the repository on 26 December 2026, at commit `8d06037`.

## Short answer

- **A script can read the map today.** Places, positions, roads, lengths, the order on each road, villages, footpaths, height, type of land and names are data: `globe/page/data.js`, `globe/page/height.png` and `names/`.
- **A script cannot read the powers.** Who rules, who protects whom, who fights whom, who needs what: these facts are clear, but they stand only in sentences. They are few, so a person can copy them into a list in a short time.
- **The wiki has good numbers for people, food, knights, slaves and the smell of stones.** They are round estimates for a region or for a normal village, not for one place.
- **There are no amounts for most of what must move:** no prices, no tolls, no stones per year or per field, no grain per road, no stores, no births and deaths, no losses in a war.
- **There is no state of today for single things:** no date in the year 1,041, no name of a living ruler, no list of who is at war now, no position for six of the seven huge beasts.
- **One decision stands in the way of prices.** Nico decided "No price lists" (`wiki/pages/decided-for-old-questions.md`). Nico must say if the rules may have hidden numbers.

## How to read the tables

- **Exact:** a script can read the value from a data file.
- **Estimate:** a number in the text, round or with "about".
- **Sentence:** a clear fact without a number, or a number that only a person can find.
- **(proposal):** an idea to fill a gap. It is not a fact of the world.

All pages without a folder are in `wiki/pages/`.

## Which file to read

| File | What it gives | Take care |
| --- | --- | --- |
| `globe/page/data.js` | 93 places, 86 roads, 4,658 villages and inns, 5,602 footpaths, 36 lands, 3 rivers. It has the **names of today** | Villages are in steps of 1/20 degree, footpaths in steps of 1/100 degree from point to point |
| `globe/build/places.json` | The same places, roads, villages and footpaths, in plain degrees | It has the **first names** (`Bonavo` for Benarve). 88 of 93 names are different. The order of the places is the same as in `data.js`, so the two lists join by their number |
| `globe/build/roads.json` | An older step of the build | 92 places, without Nemuriz, and older texts. Do not use it |
| `globe/page/height.png` | 2,048 x 1,024 points: height in metres, one of 23 types of land, and why the land is empty | `globe/page/globe.js` shows how to read it, in `at` and `LAND`. The list of the types is there |
| `globe/build/cause.npy` | The cause of empty land, 6 causes | The same data is in `height.png` |
| `globe/build/rivers.json` | 1,436 pieces of rivers, with their width | No names, and points of the picture instead of degrees |
| Pages with `kind: place` | 93 pages, one for each place on the globe | All 93 positions agree with the globe. The first name stands after "Key:" on 88 pages |
| `maps/` | Do not use it for positions. They are older than the globe (`maps/README.md`) | It has places for the huge beasts, but only as a scheme |

The terrain file `base4096.npz`, with the values for water, food and soil, is not in the repository (`globe/README.md`). Without it, a script knows "good soil" but not how good.

## Places and their rulers

| Fact | Where | How exact | What is missing |
| --- | --- | --- | --- |
| Name, position, height, type and main work of 93 places | `globe/page/data.js`, `PLACES` | Exact | The number of people in each place |
| The order that owns a stronghold, settlement or outpost (20 places) | `PLACES`, field `o` | Exact | Nothing |
| 4 duchies and 5 counties | `living-memory.md`, "Who holds the land today"; also in the field `k` of `PLACES` | Sentence | The name, age and heirs of each lord |
| Which lord protects which of the 6 towns of the coast | `living-memory.md`; also each page of a town | Sentence, complete | What a town pays for it |
| 8 farm cities of Varagne: families with inherited offices are the council | `varagne-the-cities.md` | Sentence | The families |
| 7 farm cities of Neresol: a council and a mayor, elected every five years | `neresol-the-cities.md` | Sentence | The year of the next election, the mayors, the families |
| 4 groups of farm cities, and what each group needs | `living-memory.md`, "The farm cities" | Sentence, in a table | How strong each need is |
| 3 island towns: the oldest women of the fishing families decide | `tranelle-the-towns-on-the-water.md` | Sentence | The families and their fishing places |
| 4 companies and their shores; Ovarim and Piassut have no ruler | `tranelle-the-companies-of-mirova.md` | Sentence | The number of fighters, the camps, the leaders |
| 12 known clans of the Sorenai and where they live | `sorenai.md`, "The old clans" | Sentence | The position of Doloneshi, and the other clans ("more than a hundred") |
| 6 groves, led by druids | `olmiri.md` | Sentence | People and druids in each grove |
| Vetroner is free. Barlegne and Fincrev belong to nobody | `vetroner.md`, `living-memory.md` | Sentence | Who decides in Vetroner |
| 11 more towns: Permol, Centelay, Tabui, Grassaut, Cantermon, Cadorle, Gadolz, Bangald, Vannot, Vorbort, Fierpel | Their pages | Missing | Who rules them |
| Which village belongs to which lord or city | Nowhere | Missing | The whole list. See the gaps below |

## People

| Fact | Where | How exact | What is missing |
| --- | --- | --- | --- |
| 2.25 million people, in 7 groups of land or people | `how-many-people-live-there.md` | Estimate | Nothing for the start |
| A normal village has about 500 people, a large farm city about 10,000, Solvano about 15,000 | Same page | Estimate | The other towns, strongholds and groves |
| 4,072 villages, camps and dead harbours, each with a position and a type | `VILLAGES` in `data.js` | Exact | Names and people. The types are in the table below |
| The region of a position | `names/regions.mjs`, `nearestRegions` | Exact rule: the nearest town | Nothing |
| New names for people, villages, rivers and mountains | `names/names.mjs`, `names/README.md` | Exact, tested: 12 of 12 tests pass | Names for families, companies and orders |
| Three faiths, and what each gives up | `faith-and-dark-cults.md` | Sentence | How many people follow each one, and where |
| Births, deaths, length of a life, sickness, people who move | Nowhere | Missing | Everything. The wiki gives the length of a life for many animals, but not for people |

The types of the 4,658 points (list in `globe/page/globe.js`, `VK`):

| Type | Number | Type | Number |
| --- | --- | --- | --- |
| 0 Inn | 537 | 6 Hunter camp | 110 |
| 1 Farm village | 2,866 | 7 Miner camp | 120 |
| 2 Shore village | 237 | 8 Stilt village | 130 |
| 3 Dead harbour | 53 | 9 Village of the Sorenai | 110 |
| 4 Wood village | 186 | 10 Shore village of the Sorenai | 9 |
| 5 Hill village | 251 | 11 Outpost in the crevices | 49 |

**Check:** I gave each village to its nearest town with `names/regions.mjs`. This gives 1,351 in Neresol, 1,333 in Varagne, 882 in Tranelle and 104 in Medrenne, 3,670 together. The table of the wiki gives 3,660 for the same villages, so it agrees with the globe.

## Food and grain

| Fact | Where | How exact | What is missing |
| --- | --- | --- | --- |
| A farm village: 250 hectares, 267 tons of grain, 80 lost or sown, 140 eaten, about 45 left. This feeds 160 other people | `how-many-people-live-there.md` | Estimate. The sums agree | How a village on tired soil differs |
| A person eats about 280 kg in a year | Same page | Estimate | Nothing |
| Two harvests, one at the end of each half of the year | `seasons.md`, `how-life-works.md` | Exact in the calendar | How much a good or a bad harvest changes |
| About 70 carts each day go to the Mere on all roads together, and feed about one of 50 people in Tranelle | `how-many-people-live-there.md` | Estimate. The sums agree | How many carts take each road |
| One person pulls about 250 kg, for 130 days from Benarve or 170 days from Bandur and Zommar | Same page, `the-roads.md` | Estimate | See "Numbers that need a second look" |
| The soil of Varagne gives almost nothing without stones | `living-memory.md` | Sentence | Tons with and without stones, and which villages |
| Farmers use three stones where their parents used one | `compendium/books/stones-and-magic.md` | Sentence, only in the compendium | How many stones for one field |
| Solvano makes the price of bread. Zommar has large grain stores | `compendium/books/varagne.md`, `zommar.md` | Sentence | The price, and the size of any store |
| Which goods go from where to where | `what-moves-on-the-roads.md` | Sentence, in a table of 7 goods | All amounts |
| Hunger | `the-long-peace.md`, "The closed Mere" | Sentence, one example from 170 years ago | From which point people starve, leave or fight |

## Roads and tolls

| Fact | Where | How exact | What is missing |
| --- | --- | --- | --- |
| 86 roads with their line, start, end, stops and the km of each part | `ROADS` in `data.js` | Exact | Nothing |
| Kinds: 70 roads, 7 paths in the crevices, 4 paths of the Sorenai, 3 wooden roads, 1 mountain path, 1 shore path | `ROADS`, field `k` | Exact | Nothing |
| The order on each guarded road: 24 of 86 | `ROADS`, field `o` | Exact | A road has one owner in the data. The wells of Colsass on Orshon belong to Severast, and this stands only in sentences (`colsass.md`, `severast.md`) |
| The guard houses of the orders at Luscet, Benarve, Campouvre and Catrovie | `the-roads.md`, "The west ends" | Sentence | The number of guards |
| A traveller walks about 30 km in 24 hours | `the-roads.md` | Estimate | The speed of a raft, a cart, an army and a message. Rafts are only "faster than any road" (`the-mere.md`) |
| How busy and how dangerous a road is | The 8 pages of the orders | Sentence: "busy", "quiet", "almost nobody" | Caravans in a year, attacks in a year |
| Where people pay a toll: the guarded roads, Catrovie, Lacaten, the guard houses, Bostre | `what-all-orders-share.md`, `the-roads.md`, `bostre.md` | Sentence | What a toll costs, and in which money |
| Orders win and lose parts of roads | `the-eight-orders-at-a-glance.md` | Sentence | How it happens, how often, and what it costs |

74 of the 93 places hang together in one network of roads. Benisho and Meonangi have a path of their own. 17 places have no road in the data: the 3 island towns, the 6 groves, the 6 ruins of Estevarre, Nemuriz and Mizubari.

## Stones

| Fact | Where | How exact | What is missing |
| --- | --- | --- | --- |
| What each colour does: green, amber, blue, red, violet, white | `what-people-do-with-the-stones-today.md` | Sentence, complete | The strength, as a number |
| A rich order has about 5,000 white stones. Three orders are rich | `how-magic-builds-up.md`, `the-eight-orders-at-a-glance.md` | Estimate | The stacks of the other five orders and of the schools |
| A stack smells for 10 m for each stone | `how-magic-builds-up.md` | Exact rule | Nothing. This is the best rule in the wiki for a script |
| Salt stops the smell, and a ground stone smells no more | Same page | Exact rule | Nothing |
| For one white stone, miners find hundreds of coloured ones | `the-long-peace.md` | Estimate, very wide | One number |
| White stones stay in the east, coloured ones go west for grain | `what-moves-on-the-roads.md` | Sentence | Stones in a year, stones for a cart of grain |
| Stones leave the crevices at Luscet, Dobeve and Fincrev | `compendium/books/stones-and-magic.md` | Sentence | The share of each |
| The price goes up, and the easy stones are gone | `living-memory.md` | Sentence | How fast |
| 120 miner camps | `VILLAGES`, type 7 | Exact | Who owns them, and how many people work there |

## Slaves

| Fact | Where | How exact | What is missing |
| --- | --- | --- | --- |
| About 5,000 slaves in the crevices | `how-many-people-live-there.md` | Estimate | Where they are, and who owns them |
| Hunters take about 300 people in a year, fewer each year | `how-the-sorenai-stay-hidden.md` | Estimate | How fast the number falls |
| A slave lives about 15 years in the crevices | Same page | Estimate | Nothing |
| Outsiders know about 20 of the 119 settlements of the Sorenai | Same page | Estimate | The list. The page names the nine at Mirova and "the towns at the old volcanoes" |
| 47 days on foot from Timpoz to the Dry Sea. A hunter carries water for about 60 days | Same page | Estimate | Nothing. This is a good limit for a rule |
| Timpoz is the base of the hunters | `the-long-peace.md`, `living-memory.md` | Sentence | How many hunters, how many hunts in a year, the price of a slave |

**Check:** 300 people for 15 years give 4,500 slaves. So the number of 5,000 fits a hunt that becomes smaller.

## Knights and great swords

| Fact | Where | How exact | What is missing |
| --- | --- | --- | --- |
| About 100 knights in an order, 200 in Severast and in Luctarond, 40 in Nagarast, about 1,000 in all | `becoming-a-knight-ranks-and-aims.md` | Estimate | How many stand at each stronghold and on each road |
| Two new knights at each dark noon, four in a year. Some orders take more. Children from the schools do not count | Same page | Exact rule, with a gap | How many come from the schools |
| A leader rules for life, then the sword bearers duel | Same page | Sentence | The leaders and their ages |
| State of each order: 3 rich, 2 get by, 2 little used, 1 close to collapse | `the-eight-orders-at-a-glance.md` | Sentence, in a table | Income and cost |
| About 120 living great swords | `the-great-swords.md` | Estimate | How many each order has. In the world each order hides its number (`the-long-peace.md`) |
| A sword that nobody uses dies after 100 to 150 years | `the-long-peace.md` | Estimate | Nothing |
| Where the five swords of the Cindeval are | `the-five-swords-of-the-cindeval.md` | Sentence, complete | The knight who has Dardembra |
| What a new sword needs: a stone, a sacred tree that dies, a druid | `the-great-swords.md` | Sentence, complete | Nothing |
| The tree of Umbraprim dies | `umbraprim.md`, `threads-that-a-story-can-use.md` | Sentence | When |
| How orders split, merge and die: about once in 800 years | `history-of-the-knight-orders.md` | Estimate, with 14 dated events | Nothing |
| The schools: five branches, many schools | `the-schools.md` | Sentence | Where they stand. No school has a place |

## Wars and protection

| Fact | Where | How exact | What is missing |
| --- | --- | --- | --- |
| Who fights whom: Ferrun and Foscar, Coflens and Narmay, Lirost and Graddon | `living-memory.md`, `tranelle-the-duchies-and-counties.md` | Sentence | Who is at war today, and since when |
| A duke has about 4,000 fighters, one from each house. A battle has 8,000 to 10,000 people | `how-many-people-live-there.md` | Estimate | The number for a count, a town, a company and a clan |
| A war starts after a harvest and stops when the fields need the farmers | `tranelle-the-duchies-and-counties.md` | Exact in the calendar, two times in a year | The number of days |
| A captured noble costs a ransom in Astrel | Same page | Sentence | How much |
| Nobody wants a full war between the coast and the water | `tranelle-the-coast.md` | Sentence | What could still start one |
| Orders do not fight in the wars of the lords | `what-all-orders-share.md` | Exact rule | Nothing |
| Rivals among the orders: Severast and Luctarond, Belisond and Luctarond, Belisond and Tessalorn | `luctarond.md`, `belisond.md` | Sentence | How far a rivalry goes |
| Lords make alliances and betray each other | `tranelle-the-duchies-and-counties.md` | Sentence | The alliances of today |
| The clans of Medrenne are rivals | `medrenne-the-clans.md` | Sentence | Their names, their number and their lands |
| How many people die in a war, and what a winner takes | Nowhere | Missing | Everything. One example: three wars of Coflens and Narmay in twenty years did not move the border |

## The huge beasts

| Fact | Where | How exact | What is missing |
| --- | --- | --- | --- |
| Seven beasts, with their body, their weak point and their sign | `the-seven.md` and one page for each | Sentence, complete | Size and speed |
| The land of each beast: 6 have the ash waste, the crevices or the Dry Sea, or two of them. Domurdom has the volcanoes | The 7 pages | Sentence | A position |
| Issurit is about 90 km from Torlamp | `issurit.md` | Estimate | The direction. It is the only beast with a distance |
| When a stack calls a beast | `how-magic-builds-up.md` | Exact rule | It needs the position of the beast |
| The last beast in the lands of people: 900 years ago. The Tremor passed through Neresol 120 years ago | `the-long-peace.md`, `living-memory.md` | Estimate | How often the Tremor and the Drifter pass today |
| What stops a beast: five ultimates in the right order | `what-magic-does-and-to-whom.md` | Exact rule | Nothing. Nobody alive has seen even one ultimate |
| What a beast does to a town, and when it goes away | `the-beasts.md` | Sentence | How many houses fall, and how long it stays |

The globe does not show the beasts. `data.js` and `places.json` do not contain their names.

## Seasons and tides

| Fact | Where | How exact | What is missing |
| --- | --- | --- | --- |
| A long day is about 4 of our days. A year is 100 long days in two halves | `words-and-measures.md`, `how-people-count-the-years.md` | Exact | **The half and the long day of today.** Only the year 1,041 is known |
| Warm and cold halves of the north, the middle and the south | `seasons.md` | Exact in the calendar | Temperatures. The line between north, middle and south |
| The dark noon: about 5 long days, at the change of each half, only on the near face | `the-dark-noon.md` | Exact in the calendar | Nothing |
| High water two times in each long day | `the-mere.md` | Exact | The height in metres, and the hour |
| Which ground is mud at low tide | `height.png`, type 13 | Exact | Nothing |
| The melt season starts the second half in the south | `how-life-works.md` | Exact in the calendar | Its length, and how large the floods are |
| Events that come back: an election every 5 years, the walk to Nemuriz every 5 years, the gathering of the druids every 10 years | `neresol-the-cities.md`, `sorenai.md`, `olmiri.md` | Exact rule | The year of the next one, for all three |
| Weather, storms, earthquakes and eruptions | `tessalorn.md`, `neresol-the-villages.md` | Sentence | How often they come |

## The most important gaps

In this order, because the first ones stop most rules.

1. **Prices.** "Less grain" and "more war", two of the six things that press on the world, work through the price of stones and grain (`living-memory.md`). No page has a number. Three comparisons exist: a safe meat meal costs what a village earns in a year (`decided-for-old-questions.md`), a handful of reed seeds is worth a house (`compendium/books/mirova.md`), and 1 Torr is 2 Zest or 4 Dadd (`money.md`). (proposal) The rules count in "one year of grain for one person", 280 kg, and never show it.
2. **Stones.** Nobody can calculate "less grain" without three numbers: stones found in a year, stones for one hectare, and grain with and without them. (proposal) Choose them so that today is just enough, then let the number of slaves pull them down.
3. **Who owns which village.** A war for fields needs this. The wiki says that a duke has 40 villages (`how-many-people-live-there.md`). On the globe, the 40 nearest villages of a duke reach 430 to 610 km away, two or three weeks on foot, and the 40 nearest villages of a duke are often also those of a count. (proposal) Give each village to the nearest lord or city, then let Nico correct the borders.
4. **The state of today.** The day in the year, the wars and alliances of today, the age of each ruler, and the next election. (proposal) Start on the first long day of the first half, right after a harvest and a dark noon.
5. **Births, deaths and hunger.** Without them, people do not become more or fewer. The wiki has no length of a life for people.
6. **Traffic and tolls.** Which road takes how many of the 70 carts, and what each cart pays. The words "busy" and "quiet" give the order of the roads, but no amount.
7. **Strength of the small powers.** Counts, coast lords, companies, clans of Medrenne and cities have no number of fighters.
8. **The places of six beasts.** A stack of stones can call a beast only when the rules know the distance.
9. **Tables for a script.** Protection, rivals, needs, rulers and events that come back exist only in sentences. (proposal) One small data file holds them, and each line names its page of the wiki.

## Decisions that limit how the gaps are filled

- No price lists (`decided-for-old-questions.md`).
- No stones as money, no companies as rulers in Medrenne, no rules for betrayal between lords, no pack animals (`rejected-by-nico-do-not-propose-again.md`).
- No town, clan or order has a special skill or a type of character (`working-rules-with-nico.md`, rule 4).
- No order holds one road for ever (`the-eight-orders-at-a-glance.md`).

## Numbers that need a second look

`facts-that-do-not-agree.md` says that none is known. These are small, but a script would notice them.

- **Settlements.** `size-of-the-lands-on-the-globe.md` says 92 named places and about 430 inns. The globe has 93 places, 537 inns and 49 outposts. The 4,060 villages and camps of the page are close to the 4,072 of the globe.
- **Grain on the way.** The wiki says that about half of the grain is eaten in 130 days. With 280 kg in a year of 400 days, one person eats 91 kg of the 250 kg, about a third. Half needs about 1 kg each day, which can be right for a person who pulls a cart, but no page says it.
- **Sword bearers.** About one knight in seven has a living sword, which gives about 140 of 1,000. There are about 120 living swords.

## How this was checked

A short script counted places, roads, villages and types in `data.js` and `places.json`, compared all 93 positions with the pages of the wiki, followed the network of roads and repeated the sums. The build of the globe did not run. The facts in sentences come from reading the pages, not from a script.
