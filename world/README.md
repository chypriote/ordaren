# The living world

The living world of Ordaren will be a small 3D world in the browser that changes by itself from the first day, in the year 1,041. This folder holds what makes it change. The rules become small scripts, one after the other. The page with the 3D world is not built yet. [The plan](https://github.com/chypriote/ordaren/issues/18) says what the world will look like and in which order it gets built.

**The [wiki](../wiki/README.md) says what is true on the first day. This folder says how the world changes after that.** So no event that happens in the living world goes into the wiki.

| File | What it holds |
| --- | --- |
| [Rules](rules.md) | What causes an event, who acts, how wars, realms, orders and faiths grow and end, when animals attack |
| [Kinds of events](events.md) | The 118 kinds of events that can happen |
| [Slow changes](slow-changes.md) | Which customs, laws and weapons can change, how fast, and what never comes |
| [Rates](rates.csv) | Births, deaths, harvests, stones, slaves, losses in war, sickness and speed |
| [3D models](models/README.md) | The accepted models of beasts, animals, peoples, trees, buildings and land, each with a page that shows it |

The living world also reads two other places:

- **The first day:** the page [The first day](../wiki/pages/the-first-day.md) and the lists in [Numbers for the living world](../wiki/chapters/20-numbers-for-the-living-world.md), with the people, places, prices, roads, orders and quarrels of today.
- **New names:** the [name generator](../names/README.md).

## Scripts

Each script decides one thing. You need Node.js.

| Script | What it decides |
| --- | --- |
| `army.mjs` | Who comes to a battle, from the lists of the first day. A caravan with food and weapons walks with the army. On a long way, more people must pull carts, and they do not fight |
| `target.mjs` | Which town a lord, a city or an order wants to attack: the easiest one, or one with a huge grudge |
| `battle.mjs` | Who wins a battle, who dies, who is caught, and why |
| `duel.mjs` | Who wins a duel, move by move, with the [rules of an exchange](../wiki/pages/rules-of-an-exchange.md) |
| `training.mjs` | How well a person fights, from 0 to 100: school, order, teacher and duels |
| `challenge.mjs` | If two leaders let two people decide instead of the armies, and if the loser keeps the promise |
| `duelist.mjs` | Who fights the duel: the lord, a paid knight of an order or a knight of the court. Then the reward and the rest of the life of the winner |
| `siege.mjs` | If hunger, a traitor or the next harvest ends a siege |
| `hold.mjs` | If a town that was taken still obeys, year by year |
| `coalition.mjs` | Which lords stand together against a ruler, and with how many people |
| `war.mjs` | One war from the start to the end, with the scripts above |
| `harvest.mjs` | How good a harvest is: the weather, the tired soil, the stones and a war |
| `mines.mjs` | How many stones the crevices give, and how many a field needs |
| `food.mjs` | Who has enough grain, who sells it, and who dies or leaves because of hunger |
| `hunger.mjs` | What people do in a hunger: who sends grain, who keeps it, who attacks, who rises, and what bandits take |
| `generations.mjs` | Who of the people with a name dies, marries and has children, and how life changes them |
| `seats.mjs` | Who takes an empty seat: an heir, a regent, the winner of a duel or an election, or somebody who comes back |
| `court.mjs` | What happens around a seat: secrets that come out, murders, lost heirs, old rulers, seats that are given away, and younger children who take land |
| `people.mjs` | Who the people with a name are on the first day, and who a new person is |
| `tolls.mjs` | Which road the caravans take, and what each order gets and pays in a year |
| `orders.mjs` | What each order of knights does: new knights, tolls, guard houses, towns, new ways, broken roads, soldiers and wars |
| `splits.mjs` | How an order begins, breaks and ends, and what its leaders hide |
| `brigands.mjs` | Who lives in a stronghold that no order holds: whom the brigands rob, which town their chief attacks, and who drives them out |
| `league.mjs` | When several orders raise their tolls together, how the lords unite against them, and how they found a realm and what it attacks |
| `passes.mjs` | When a strong ruler drives the knights out of the passes, and how long it lasts |
| `kings.mjs` | When a lord wants more than one town and takes a crown, and how the others, hunger, distance or a death end the realm |
| `magic.mjs` | What happens with wizards, schools of magic, old books and rooms, famous swords, and the first new great sword |
| `beasts.mjs` | When a huge beast walks, what it destroys, who fights it, and when Domurdom goes to a different volcano |
| `faith.mjs` | How many people of a town believe what, what monks and believers do, and when a dark cult or a new faith begins |
| `sickness.mjs` | When a sickness comes, how it goes from town to town, and how life is after it |
| `customs.mjs` | Where a new custom, law or weapon begins, which town takes it next, and when the slave hunts end |
| `knights.mjs` | How many knights and soldiers of an order come to a fight, and who of them dies |
| `secrets.mjs` | When a secret of the first day about roads, wells, coins, slave hunts or grain comes out |
| `century.mjs` | Nothing new: it lets the scripts run together for a hundred years, and tells what happens |
| `chance.mjs` | Chance from a seed. The same seed always gives the same history |
| `streets.mjs` | What lies on the ground in a town: earth, stone, planks or lava stones |
| `roads.mjs` | Nothing: it finds the way between two places on the roads of the globe |
| `lists.mjs` | Nothing: it reads the lists of numbers |
| `test.mjs` | Checks the scripts: `node --test world/test.mjs` |

```
node world/battle.mjs Ferrun Foscar          Ferrun attacks Foscar, which stands behind its walls
node world/battle.mjs Ferrun Foscar field    they meet halfway, on open land
node world/battle.mjs Ferrun Foscar field 7  the same, with another seed
node world/target.mjs Coflens                the six best aims of Coflens
node world/duel.mjs Orora Carisa             a duel of two people of the first day
node world/duelist.mjs Lirost                five knights who won a duel for Lirost, and their lives after it
node world/siege.mjs Lirost Graddon          how 1,000 sieges end
node world/coalition.mjs Coflens Narmay Lirost Boccalt    who comes against Coflens, war after war
node world/war.mjs Lirost                    five wars that Lirost could start on the first day
node world/generations.mjs Ferrun            who rules Ferrun in a hundred years, and how life changes each of them
node world/orders.mjs                        what each order gets and pays, now and with half of the grain
node world/century.mjs                       a hundred years of harvests, hunger, rulers, orders and their wars
```

A battle goes on hour by hour, until one side loses its courage and runs. Seven things count: the number of fighters, their weapons, their training, the leader, the walls, the way that they walked, and how the day goes. Two people with a living sword can meet in a duel, and a brave leader can fall.

## Where does a new thing go?

| It says | It goes |
| --- | --- |
| What is true today, or what happened before today | Into the wiki |
| What can happen, how often, or why | Into this folder. As a script when it can be computed, and as a sentence when not |
| How the ground, the magic or the huge beasts work | Into the wiki, because no event can change it. The rules here only use it |

Everything here is decided, except what has the mark `(proposal)`.
