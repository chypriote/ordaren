# The living world

The living world of Ordaren will be a small 3D world in the browser that changes by itself from the first day, in the year 1,041. This folder holds what makes it change. The page with the 3D world is not built yet. [The plan](https://github.com/chypriote/ordaren/issues/18) says what the world will look like and in which order it gets built.

**This folder and its code define how the living world works. It takes its values from the [base](../base/README.md), and never changes them. The [wiki](../wiki/README.md) describes the world, including its first day.** When the wiki and the code disagree, the code is authoritative and the wiki must be corrected. Ask Nico before treating a fact found only in the wiki as approved for implementation or change. Events that happen in the living world still do not go into the wiki; it describes the world and its rules, not its later history.

| File | What it holds |
| --- | --- |
| [Scripts](scripts/) | One folder for each subject, with its rules, its scripts and their tests |
| [Kinds of events](events.md) | The 116 kinds of events that can happen |
| [Rules that wait for a script](waiting.md) | What the living world does not do yet |
| [3D models](models/README.md) | The accepted models of beasts, animals, peoples, trees, buildings and land, and the surges of the swords, each with a page that shows it |

The living world also reads two other places:

- **The first day:** the land and the lists in the [base](../base/README.md), with the people, places, prices, roads, orders and quarrels of today.
- **New names:** the [name generator](../names/README.md).

Almost everything can change: each ruler, border, order, company, clan, town, custom and secret. Nothing is protected, also not the town that you see from near. A grove can disappear, and even a whole people, but this is very improbable. Four things stay: the big shapes of the land, how magic works, the past, and the number of peoples, because nobody knows a way for a fourth one to appear.

## Rules

| Subject | What its rules say |
| --- | --- |
| [People](scripts/people/rules.md) | Who the people with a name are, how they live, and who follows on a seat |
| [Food](scripts/food/rules.md) | Harvests, stones, trade with grain, and hunger |
| [War](scripts/war/rules.md) | Who attacks whom, battles, duels, training and sieges |
| [Protection](scripts/protection/rules.md) | What a protected town gives, how it gets free, and who takes in whom |
| [Trade](scripts/trade/rules.md) | How goods and coins move between the towns, who makes the price of the grain, what a thin coin does, and how guilds live and fall |
| [Clans](scripts/clans/rules.md) | How the clans of Medrenne and the Dry Sea eat, drink, fight, walk away, die and return |
| [Forest](scripts/forest/rules.md) | How the groves of the Olmiri live, how near the wood cutters come, and what a beam costs |
| [Villages](scripts/villages/rules.md) | How the villages around the Mere live that have no lord |
| [Realms](scripts/realms/rules.md) | How a ruler unites towns, takes a crown and loses it |
| [Orders](scripts/orders/rules.md) | Tolls, roads, brigands, and how an order begins, breaks and ends |
| [Magic](scripts/magic/rules.md) | Wizards, schools, great swords and huge beasts |
| [Customs](scripts/customs/rules.md) | New customs, laws, weapons and faiths, what never comes, and sickness |
| [Animals](scripts/animals/rules.md) | When hungry hunters come to the roads and fields, and what a town does about it |
| [Towns](scripts/towns/rules.md) | What a town looks like when it changes, how its people are today, and how a judge decides |
| [Days](scripts/days/rules.md) | When each event happens, how armies, caravans and messengers go on the roads, and where the huge beasts walk |
| [A century](scripts/century/rules.md) | Causes, how often the great things come, and how the chronicle tells them |

**No rule lives without a script.** Each rule has a number, such as `war 3`. Above the function that does it stands `// Rule: war 3.`, and the name of its test begins with `war 3:`. So a failed test says which rule the scripts break.

To change a rule, change its text, its script and its test together. Then `node world/scripts/century/century.mjs` shows what the change does to a century. To add a rule, take the next number of the subject. The test `shared/rules.test.mjs` finds each rule without a script or a test. A rule that has no script yet goes to [Rules that wait for a script](waiting.md).

You need Node.js:

```
node world/scripts/all-tests.mjs           all tests but the slow ones
node world/scripts/all-tests.mjs war       the tests of one subject
node world/scripts/all-tests.mjs --long    the slow tests too
```

`all-tests.mjs` plays the four whole centuries of the tests one time, and all test files read them. The played centuries are cached in the temporary folder, and played again only when `world/scripts/`, `names/`, `base/` or `wiki/` change. It runs one test file on each processor, and shows a progress bar. The tests in one file run one after the other, so give a test that takes many minutes, or a new group of slow tests, its own file.

**Slow tests.** A test that takes more than a minute has the option `SLOW` (from `shared/runs.mjs`). It is skipped unless you add `--long`, or set `ORDAREN_LONG=1` for `node --test`. Run `--long` after a large change to the rules, or when Nico asks.

**Times of the tests.** Read [`scripts/test-times.csv`](scripts/test-times.csv) before you run tests only to learn how long they take. It has one row for each test:

| Column | What it holds |
| --- | --- |
| `file` | The test file, from `world/scripts/` |
| `hash` | A short mark of everything that the test loaded when it was measured: the test file, each script that it imports (also through other scripts), the `.wasm` and `.json` files beside them, and `base/`. All tests of one file have the same hash |
| `seconds` | The time of the test, on 4 processors while 4 test files ran |
| `test` | The name of the test. It is last, because it can have commas |

**What the hash tells you.** If it is still the same, those files did not change, so you can trust the time. If it is different, the time is old: take it only as a rough guess. To find the old ones, run `node world/scripts/shared/times.mjs`. It takes a second and lists the test files whose times are old. The hash does not include `wiki/` or the Node.js version, and `seconds` does not include the work at the top of a test file.

**Who writes it.** `all-tests.mjs` does: after a run, it writes a new time and hash for each test that passed and whose hash is different. Commit these rows with your change. Do not write them by hand. The slow tests get new rows only with `--long`. When two branches change the table, keep either row: the next run repairs it.

**Run the tests again after a merge of `main`** only when the merge changes something that the scripts read:

- `world/scripts/`, `names/` or `base/`
- the wiki pages [All places](../wiki/chapters/08-all-places.md) and [Rivers, lakes and seas](../wiki/nature/rivers-lakes-and-seas.md)
- the position on the page of a place
- the name of a page in `wiki/` (a new, renamed or removed page), because the name generator skips names that have a page

**To see how a change moves how often events come,** compare 32 centuries before and after it. Use 256 centuries only for a change that can move crowns or hunger.

## Scripts

Each script decides one thing.

| Script | What it decides |
| --- | --- |
| `people/generations.mjs` | Who of the people with a name dies, marries and has children, and how life changes them |
| `people/seats.mjs` | Who takes an empty seat: an heir, a regent, the winner of a duel or an election, or somebody who comes back |
| `people/heart.mjs` | What people do for love, friendship and hate: lovers of two enemy families, the end of a marriage, friends, promised children, revenge and forgiving |
| `people/court.mjs` | What happens around a seat: secrets that come out, murders, lost heirs, old rulers, seats that are given away, and younger children who take land |
| `people/people.mjs` | Who the people with a name are on the first day, and who a new person is |
| `people/deeds.mjs` | What a person does beyond family and seat: a peace at Selmarc, a company without pay, a white stone sold in secret, a threat with a secret, a murder for money, a mill or a ditch, a statue, a gift of everything, a child who becomes a priest, and a farmer who escapes the mines |
| `people/refuses.mjs` | Who says no when a ruler wants a betrayal, and what the ruler does then |
| `food/harvest.mjs` | How good a harvest is: the weather, the tired soil, the stones and a war |
| `food/village.mjs` | What a village of each kind has on the first day |
| `food/mines.mjs` | How many stones the crevices give, and how many a field needs |
| `food/food.mjs` | Who has enough grain, who sells it, and who dies or leaves because of hunger |
| `food/price.mjs` | What bread costs in each town, and to which towns each city sends its grain |
| `food/hunger.mjs` | What people do in a hunger: who sends grain, who keeps it, who attacks, who rises, and what bandits take |
| `food/towns.mjs` | What each town and city of the globe eats, and which farm villages feed it |
| `trade/market.mjs` | Which town buys each good from whom, what the coins pay, who keeps a part on the way, what the orders and bandits spend, and the new metal |
| `trade/chest.mjs` | The chest of each town on the first day, and how coins go from one chest to another |
| `trade/guilds.mjs` | Where a guild begins, how two guilds compete, what a rich one does, and how it falls |
| `trade/trade.mjs` | Which city makes the price of the grain and what the others do about it, if people trust the Venross, and what the guilds do |
| `clans/medrenne.mjs` | If the clans of Medrenne have enough food, who fights for a field, who marries, who walks away, and when they stand together against a lord |
| `clans/drysea.mjs` | How much water each clan of the Dry Sea has, who shares it, who fights or walks for it, whom the slave hunters find, and which clan dies or returns |
| `clans/band.mjs` | How many fighters a clan has, and who falls in a fight |
| `forest/forest.mjs` | How near the cutters come to a grove, when the Olmiri fight or close the forest, what a beam costs, which town on stilts goes ashore, how long the old roots last, and if the young stay |
| `villages/free.mjs` | What the free villages eat, when they swear to a lord or fight one, and when villages leave a lord |
| `war/army.mjs` | Who comes to a battle, from the lists of the first day. A caravan with food and weapons walks with the army. On a long way, more people must pull carts, and they do not fight |
| `war/target.mjs` | Which town a lord, a city or an order wants to attack: the easiest one, or one with a huge grudge |
| `war/battle.mjs` | Who wins a battle, who dies, who is caught, and why |
| `war/duel.mjs` | Who wins a duel, move by move, with the [dueling rules](../base/rules/rules-of-an-exchange.md) |
| `war/training.mjs` | How well a person fights, from 0 to 100: school, order, teacher and duels |
| `war/challenge.mjs` | If two leaders let two people decide instead of the armies, and if the loser keeps the promise |
| `war/duelist.mjs` | Who fights the duel: the lord, a paid knight of an order or a knight of the court. Then the reward and the rest of the life of the winner |
| `war/siege.mjs` | If hunger, a traitor or the next harvest ends a siege |
| `war/prisoners.mjs` | What happens with the people whom the winner catches: a ransom, the way home, or the mines |
| `war/metal.mjs` | Which ruler goes to war for the metal of a town, also without a quarrel |
| `war/others.mjs` | What the other towns do while two of them fight: who helps a side, and who takes a town whose fighters are away |
| `war/pacts.mjs` | Which towns swear to defend each other or to fight together, who comes on that day, and who breaks the word |
| `war/war.mjs` | One war from the start to the end, with the scripts above |
| `realms/hold.mjs` | If a town that was taken still obeys, year by year |
| `realms/coalition.mjs` | Which lords stand together against a ruler, and with how many people |
| `realms/kings.mjs` | When a lord wants more than one town and takes a crown, and how the others, hunger, distance or a death end the realm |
| `orders/tolls.mjs` | Which road the caravans take, and what each order gets and pays in a year |
| `orders/orders.mjs` | What each order of knights does: new knights, tolls, guard houses, towns, new ways, broken roads, soldiers and wars |
| `orders/splits.mjs` | How an order begins, breaks and ends, and what its leaders hide |
| `orders/state.mjs` | How the knights of an order are today: seven stats, which events move, and how quiet or poor years change them |
| `orders/brigands.mjs` | Who lives in a stronghold that no order holds: whom the brigands rob, which town their chief attacks, and who drives them out |
| `orders/league.mjs` | When several orders raise their tolls together, how the lords unite against them, and how they found a realm and what it attacks |
| `orders/passes.mjs` | When a strong ruler drives the knights out of the passes, and how long it lasts |
| `orders/knights.mjs` | How many knights and soldiers of an order come to a fight, and who of them dies |
| `orders/lost.mjs` | Who gets a great sword whose bearer is killed |
| `orders/secrets.mjs` | When a secret of the first day about roads, wells, coins, slave hunts or grain comes out |
| `magic/magic.mjs` | What happens with wizards, schools of magic, old books and rooms, famous swords, and the first new great sword |
| `magic/tree.mjs` | What the other orders do after one of them cut a sacred tree |
| `magic/beasts.mjs` | When a huge beast walks, what it destroys, who fights it, and when Domurdom goes to a different volcano |
| `customs/faith.mjs` | How many people of a town believe what, what monks and believers do, and when a dark cult or a new faith begins |
| `customs/sickness.mjs` | When a sickness comes, how it goes from town to town, and how life is after it |
| `customs/customs.mjs` | Where a new custom, law or weapon begins, which town takes it next, and when the slave hunts end |
| `animals/hunters.mjs` | When people kill the prey of the Levren, how many carts stay away, and how much grain the Pascol eats |
| `towns/state.mjs` | How the people of a town are today: seven stats, which events move, and what they change |
| `towns/judge.mjs` | What happens to a person who did a great crime, and what the people think about it |
| `places/places.mjs` | Where people who walk found a new town, what it eats, which lord takes or destroys it, and what becomes of a ruin |
| `towns/streets.mjs` | What lies on the ground in a town: earth, stone, planks or lava stones |
| `days/days.mjs` | The day and the hour of each event of a half year, each journey on the roads and each walk of a huge beast. It changes nothing |
| `century/story.mjs` | Which chains of events are a great story, how the pressure for the next one rises, and what a great story leaves behind |
| `century/scars.mjs` | Which old wrongs a town remembers, and when a ruler uses one of them against the town that did it |
| `century/century.mjs` | Nothing new: it lets the scripts run together for a hundred years, and tells what happens |
| `shared/chance.mjs` | All chance, from the seed of the world. Each subject, year and town has its own rolls: `luck.at('weather', 40, 'Tranelle')`. The same seed always gives the same history |
| `shared/scales.mjs` | How a number makes something more or less likely, step by step, in place of a hard limit: `less(km, 1200)` |
| `shared/fresh.mjs` | How much more seldom a story comes when it happened a short time ago |
| `shared/causes.mjs` | Gives each event its number, and the number of the earlier event that caused it |
| `shared/roads.mjs` | Nothing: it finds the way between two places on the roads of the globe, and on the paths of the Sorenai |
| `shared/lists.mjs` | Nothing: it reads the lists of numbers |
| `shared/runs.mjs` | Nothing: it runs years and centuries for the tests |
| `shared/progress.mjs` | Nothing: it counts the finished tests for the progress bar |
| `shared/preplay.mjs` | Nothing: it plays the whole centuries of the tests one time, and keeps them in a cache folder |
| `all-tests.mjs` | Nothing: it runs all tests, or the tests of one subject |

```
node world/scripts/war/battle.mjs Ferrun Foscar          Ferrun attacks Foscar, which stands behind its walls
node world/scripts/war/battle.mjs Ferrun Foscar field    they meet halfway, on open land
node world/scripts/war/battle.mjs Ferrun Foscar field 7  the same, with another seed
node world/scripts/war/target.mjs Coflens                the six best aims of Coflens
node world/scripts/war/duel.mjs Orora Carisa             a duel of two people of the first day
node world/scripts/war/duelist.mjs Lirost                five knights who won a duel for Lirost, and their lives after it
node world/scripts/war/siege.mjs Lirost Graddon          how 1,000 sieges end
node world/scripts/realms/coalition.mjs Coflens Narmay Lirost Boccalt    who comes against Coflens, war after war
node world/scripts/war/war.mjs Lirost                    five wars that Lirost could start on the first day
node world/scripts/people/generations.mjs Ferrun            who rules Ferrun in a hundred years, and how life changes each of them
node world/scripts/orders/orders.mjs                        what each order gets and pays, now and with half of the grain
node world/scripts/century/century.mjs                       a hundred years of harvests, hunger, rulers, orders and their wars
```

A battle goes on hour by hour, until one side loses its courage and runs. Seven things count: the number of fighters, their weapons, their training, the leader, the walls, the way that they walked, and how the day goes. Two people with a living sword can meet in a duel, and a brave leader can fall.

## Rust

The part of the scripts that takes the most time is written in Rust and compiled to WebAssembly. The scripts stay JavaScript and call it. You need only Node.js to run them, because the compiled file is in the repository.

| Source | Compiled file | What it does |
| --- | --- | --- |
| [rust/duel/](rust/duel/) | `scripts/war/duel.wasm` | The dueling rules, the tables that say how often a fighter takes each move, and the exchanges of a duel |
| [rust/people/](rust/people/) | `scripts/people/people.wasm` | A year of the people: births, marriages, deaths, love and revenge, the secrets of a court, and who follows on a seat |
| [rust/food/](rust/food/) | `scripts/food/food.wasm` | The harvest, mines and village rules: the soil, the grain, the stones and the reserve |

[rust/shared/chance.rs](rust/shared/chance.rs) does the same as `shared/chance.mjs`, so change both together. The same seed must give the same duels and the same history to the last bit, so do not change the order of a sum or a product.

A dueling rule changes in the [base](../base/rules/rules-of-an-exchange.md) first, and then in the Rust source, in `rust/duel/src/rules.rs`. A number of the rules changes only in the base: `duel.mjs` reads it there and gives it to Rust. `duel.mjs` also writes all text, and holds the numbers that say how a fighter plans.

A larger rule of the people changes in `rust/people/`. A number of the rules changes in the script of its subject, which gives it to Rust, and `people/rust.mjs` writes all text. `deeds.mjs` is JavaScript only. Until the other modules move, these short functions exist in JavaScript and in Rust, so change both together:

| In JavaScript | Functions |
| --- | --- |
| `people/people.mjs` | `wantsMore`, `isFalse`, `isAdult`, `childrenOf`, `seatsOf`, `change`, `kin`, `marry` |
| `people/seats.mjs` | `heirs`, `sit`, `flees`, `dies`, `seatOfTown`, `decides` |
| `people/heart.mjs` | `homesApart`, `wrongs` |
| `people/rulers.mjs` | Who rules a town or city that the list of people does not name, and when the world starts to follow the family |
| `war/training.mjs` | `trainingOf`, `teacherOf` |

In `rust/food/`, Rust only calculates. A number of these rules changes in `harvest.mjs`, `mines.mjs` or `village.mjs`, which give their numbers to Rust.

After a change in the source, build the compiled file and commit both. You need [rustup](https://rustup.rs), which reads the version of Rust from `rust-toolchain.toml`:

```
sh world/rust/duel/build.sh
sh world/rust/people/build.sh
sh world/rust/food/build.sh
```

## Where does a new thing go?

| It says | It goes |
| --- | --- |
| A description of what the implemented world is like today, or what happened before today | Into the wiki, after checking it against the code |
| A value of the first day, such as a price or a number of people, or a dueling rule | Into the [base](../base/README.md), when Nico decided it |
| What can happen, how often, or why | Into this folder, as a rule with a script and a test |
| A description of how the ground, magic or huge beasts work | Into the wiki, after checking the implemented world; ask Nico before adding a wiki-only fact to the world code |

## Time and the page

- One year takes 8.4 hours of our time, and a century about 5 weeks. The world goes on when nobody watches.
- **A trial comes first,** to see what is boring and what comes too often. Its events are thrown away. The real history begins when Nico says so, and Nico chooses the seed, the start number that all chance comes from.
- **When the wiki changes:** the code remains authoritative. Update the world code only after Nico confirms a wiki-only fact or approves a change. Use the wiki to describe the approved world; it does not change the world by itself.
- **When a rule or a rate changes,** it counts from the next half year that is not written yet. A half year is saved only when it is complete. The past stays as it happened.
- **The saved event holds more than the line of the chronicle:** the exact numbers, the place, the time, the road, who takes part, and which events led to it.
- **The world keeps for each person** the name, people, birth, parents, marriage, children, seat, home, faith, stats, hates, promises and known secrets. It keeps no looks. Nico can add any person whom you see from near.

Everything here is decided, except what has the mark `(proposal)`.
