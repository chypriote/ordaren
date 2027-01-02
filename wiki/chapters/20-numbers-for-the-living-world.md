# 20. Numbers for the living world

[All chapters](../README.md)

These lists stand in the [base](https://github.com/chypriote/ordaren/tree/main/base), and this page only shows them. They hold what the rules of the living world count on [the first day](../history/the-first-day.md). All amounts are estimates. Weights of money are in grams of Astrel, because Astrel is good everywhere.

The code in [`world/`](https://github.com/chypriote/ordaren/tree/main/world) defines how the living world changes after this day: its rules, kinds of events, and rates of births, deaths, harvests and losses in war. The wiki describes the world. The code remains authoritative when they disagree.

## Lists

| List | What it holds |
| --- | --- |
| [Coins](../../base/first-day/coins.csv) | The worth of each coin in Astrel |
| [Goods](../../base/first-day/goods.csv) | What towns can sell to each other, where each good comes from, how much of it a person uses in a year, and the worth of a cart on the first day. A softer metal says which good it takes the place of, and what part of its time it lasts. A low number in the last column says that a high price stops buyers only a little. Colored stone has its price in the list of prices |
| [New metal](../../base/first-day/new-metal.csv) | Where new metal for money comes from, and its worth in a year |
| [Goods of places](../../base/first-day/goods-of-places.csv) | How well each town makes each good, and how much it wants each grain, from 0 to 10. `globe/town_goods.py` calculates it |
| [Prices](../../base/first-day/prices.csv) | What things cost, in the money of each place |
| [Food by region](../../base/first-day/food-by-region.csv) | What each region grows and eats in a year |
| [Food that is not grain](../../base/first-day/food-that-is-not-grain.csv) | What each town eats from fish, moss and the wood. What is still missing, it buys |
| [Chests](../../base/first-day/chests.csv) | The coins of each town with its villages on the first day: what one year of trade leaves, and a tenth on top. `world/scripts/trade/first-coins.mjs` calculates it |
| [Villages by kind](../../base/first-day/villages-by-kind.csv) | People, fields, food and coins of a normal village |
| [Villages of the lords](../../base/first-day/villages-of-the-lords.csv) | Which village belongs to which lord |
| [Villages of the towns](../../base/first-day/villages-of-the-towns.csv) | Which farm village feeds which town. `globe/town_lands.py` calculates it |
| [Mining villages](../../base/first-day/mining-villages.csv) | Which mining village belongs to which town, and its metal. `globe/build/v57.py` places them |
| [Ties](../../base/first-day/ties.csv) | Which town has a protector, and which town and city defend each other. `globe/town_lands.py` calculates it |
| [Places](../../base/first-day/places.csv) | People, fighters, fields, food and coins of each place. The land, the fish and the traffic decide how large a town or a city is. `globe/town_numbers.py` calculates it |
| [Roads](../../base/first-day/roads.csv) | Carts, travellers, tolls and danger on each road |
| [Orders](../../base/first-day/orders.csv) | Knights, money and white stones |
| [Companies](../../base/first-day/companies.csv) | Camp, fighters, coins, honour and fame |
| [Clans and bandits](../../base/first-day/companies-clans-and-bandits.csv) | People, fighters and coins |
| [Quarrels](../../base/first-day/quarrels.csv) | How strong each quarrel is, and how many people die in a normal year |
| [Stats that are not 5](../../base/first-day/stats-that-are-not-5.csv) | Trust, welcome, defense, war training, fame, loyalty and hope, from 1 to 10. A stat that is not in the list is 5 |
| [People](../../base/first-day/people.csv) | Every person with a name on the first day: family, faith, stats, sword, and what they hate, promised and know. "parents", "married_to" and "hates" give the "id" of other people |
| [Guilds](../../base/first-day/guilds.csv) | The city, the good and, where it is a person with a name, the head of each guild. The others get a head from chance |
| [Family names](../../base/first-day/family-names.csv) | Where each family came from, and when |
| [Groups of places](../../base/first-day/groups-of-places.csv) | The farm cities, the free towns around the Mere, the towns on stilts, the groves, the towns of the orders, and the towns where the oldest follows or the heads choose |
| [Clans of the Dry Sea](../../base/first-day/clans-of-the-dry-sea.csv) | Where each clan with a name lives, and where its water comes from |
| [Wood cutters](../../base/first-day/wood-cutters.csv) | Which town sends wood cutters to which grove, the part of the wood of the Mere that they bring, and how near they are. At 1, they stand at the houses |
| [Single numbers](../../base/first-day/numbers.csv) | How many people live in the Dry Sea |

**A range of people:** where a list says "300 to 500", chance gives each clan its number on the first day.

**Fighters:** in a war, each house sends one person, and all grown-up [Olmiri](../peoples/olmiri.md) can fight. "Always ready" counts the people who guard the place every day: knights, hired fighters, or people of the place who take turns. A village has no such guards.

## How the numbers hold together

- **Stones for grain.** Varagne sells grain and buys colored stones for its fields, about 42,000 in a year. One stone costs one cart of grain.
- **The price of the way.** Bread in the towns on the Mere is dearer than in Varagne, because a large part of the grain, the pay and the tolls go into the long walk.
- **Neresol has grain left** in a normal year. Little of it helps the hungry far away. The shortest walk to a duke around the Mere takes 110 days, and the shortest one to Solvano 200 days. So few carts go to Solvano, and more of them only when bread is very dear there. The towns at the far range are near enough.
- **Each town has its own price of bread.** It is low near a farm city with full stores. It is high far away, without own fields, and most of all in a hungry town. The carts follow the price, after the news has walked to the city. No town has a fixed amount to sell: a town grows what it eats and what it can sell, and leaves fields when nobody buys. The lists give only the first day. [Rules food 27 to food 36](../../world/scripts/food/rules.md) say how.
- **Coins are counted.** Each town has one chest with the coins of its ruler, its people, its guilds and its villages. All carts bring coins to the seller, so a town can get rich or run out of coins. [Rules trade 10 to trade 15](../../world/scripts/trade/rules.md) say how. A town without coins gets no grain, and borrows or attacks ([trade 17 to trade 22](../../world/scripts/trade/rules.md#debts)). A ruler can take only a part of a chest in a year, for soldiers, ransoms, duels, walls and halls ([war 42 to war 45](../../world/scripts/war/rules.md)).
- **Workers and strong stones.** About 8,000 people work in the crevices, and this number stays almost the same. When fewer Sorenai come, war prisoners, criminals and free miners take their places, and the number of stones does not fall. Only the strong stones become fewer, because the Sorenai see them best.
- **Calm, then hunger.** The villages have food for 300 days, and the first 10 years have mild weather. So the cities of Varagne open their stores after about 10 years, and hunger comes to the Mere after about 20. For this, the fields must need a little more stones each year: a strong stone does the work of several weak ones, so when strong stones become fewer, a field needs more of them.

## The short lists

### Coins

[Coins](../../base/first-day/coins.csv)

### Orders

[Orders](../../base/first-day/orders.csv)

### Food by region

[Food by region](../../base/first-day/food-by-region.csv)

### Villages by kind

[Villages by kind](../../base/first-day/villages-by-kind.csv)

### Troubles and starting presets

- [Troubles of the living world](../history/troubles-of-the-living-world.md): the kinds, their numbers and how they end.
- [Starting presets](../history/starting-presets.md): the five presets and the hero switch.
