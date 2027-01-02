# Rules: trade

How goods and coins move between the towns, who makes the price of the grain in Varagne, what happens when nobody trusts a coin, and how two trading houses ruin each other.

## The price of the grain

- **trade 1. One city of Varagne makes the price,** because the others must sell there. The shorter the way to this city is, compared with the way to the Mere, the more a town depends on it. On the first day, this city is [Solvano](../../../wiki/places/varagne/great-lake-north/solvano.md). Labrig and Durrive depend on it the most.
- **trade 2. The city keeps a part of what the grain is worth.** An ambitious ruler wants to keep more, and more again when bread is dear for the buyers of the city. Each town that depends on the city then gets less for its grain, buys fewer stones, grows less grain to sell, and hates the city a little more each year. When a different ruler wants less, the price becomes fair again.
- **trade 3. A low price can start a war.** The small towns also get the low price, but only cities go to war for it. Two cities that lose by it swear to fight together against the city. They want to beat its army, not to take villages far from home.
- **trade 4. Who loses the war cannot keep the price low.** After that, nobody dares it for about a generation.
- **trade 5. A clever ruler opens a market in the own town.** It lives when enough other towns come to it. Then this town makes the price.

## The coin of Varagne

- **trade 6. Who has the mine of [Permol](../../../wiki/places/varagne/old-shield/permol.md) can put less metal into the Venross.** The ruler of the first day does it. Each new ruler decides again, and an ambitious one who breaks promises does it sooner. The thinner the coins are, the sooner somebody proves it. Then the ruler gives metal back or flees, and people in Varagne pay with grain. The traders of the crevices take fewer of these coins, so the fields get fewer stones. With good coins, people trust them again after some years.
- **trade 7. A city can take the mine while nobody trusts the coin.** An ambitious ruler who is near and hates Permol does it sooner. Then this city cuts the coins, until Permol is free again.

## Trading houses

- **trade 8. Two rich traders of Neresol fight for one kind of goods,** such as oil or glass, when their cities are near each other. The fewer carts there are on the roads, the sooner it begins, because there is not enough for two. Many mayors are rich traders, so a mayor can be one of them.
- **trade 9. Both sell for less than the other, until one has no coins left.** A clever trader ruins the other one sooner. When both are poor, a third house buys their store houses. People lose their work, and love their mayor less. After some years, the children of the two houses can also marry, and this ends it.

## Goods and coins

- **trade 10. All goods move by cart, and bring coins back.** These are the goods of [`goods.csv`](../../../base/first-day/goods.csv). A buyer likes a near and cheap seller, as with grain. Many buyers make a good dearer, and a poor town sells for less. A high price stops buyers less for what every house needs. A town with more coins buys more, and only rich towns buy many spices. Hard metal comes only from the crater rims. Softer metals do the same work for a shorter time, so they sell best far from the rims. In a mining village everybody digs, but in a town only a few people do. So a small town with mining villages digs nearly as much as a large one. A town pays for its bread first.
- **trade 11. Each town has one chest.** It holds the coins of the ruler, the people, the trading houses and the villages. No coin comes from nothing: what one chest pays, another one gets. Who walks away for ever takes the own coins along. The crevices have one chest together. The Olmiri and the Sorenai use no coins.
- **trade 12. Each market city on the way keeps a part of the price, and its ruler sets the part.** So a busy road makes a city rich, and a closed road makes it poor. An ambitious ruler raises the part, most of all where all carts must pass. A clever ruler stays near the part that brings most. When a market is too dear, carts take a longer way around it, and buyers look for sellers on other roads. Each ruler changes the part slowly, year by year.
- **trade 13. Orders and bandits use the same coins.** The tolls come from the towns that send carts to another region. The orders spend them on grain and metal in the crevices. A longer way and more bandits cost more coins, and the bandits spend them in towns that let them in.
- **trade 14. New metal comes only from its own ground.** [`new-metal.csv`](../../../base/first-day/new-metal.csv) says where and how much. People also lose and bury a small part of all coins each year.
- **trade 15. The scripts remember what each town trades.** They keep the chest of each town and why it changed in this year, what it sells and lacks, and what it did not pay. They can also count the carts of each good on each road. [`cards.mjs`](cards.mjs) writes the trade of the first year for the cards of the globe.
- **trade 16. A town feels what it does not have.** It is small at first, and larger with each year that the good stays away. Without metal, its weapons and tools are worse. Without charcoal, its smiths make less. Without wood, its stilts sink and fewer houses are built. Without salt, it dries less fish and its store rots faster. Without dried fish, a town with little grain is hungry sooner. Without linen and oil, people lose hope, and without the grains of other homes, the feast of Molpane gives less hope. Without spices, the noble families love their ruler less.
- **trade 24. A named person who is paid has a purse,** for silence, for a murder or for a duel. The purse is a part of the chest of the person's town, and a ruler takes nothing from it, except from the own family. A hired knight with a name gets a half of the fee, and the order the rest. After a death, the coins are the town's again.

## Debts

- **trade 17. No grain cart comes without coins.** The carts go on to other towns, or avoid the town. A town that cannot pay for its bread borrows, or its ruler attacks (trade 22).
- **trade 18. Everybody borrows and lends:** towns, orders and the crevices. A near lender with coins to spare lends, more often a friend, and seldom with a large quarrel. A protected or held town asks only the town above it. A loan has no interest. An ambitious or foolish ruler borrows more than the town needs. The lender gives more when the lender is ambitious, and less when careful. Each debt of a town makes the next lender agree less often.
- **trade 19. An ambitious ruler borrows for war too,** to pay more soldiers. A lender gives more for a war against a town that it hates, and less for a war against a friend. The town that is attacked does not lend.
- **trade 20. A debt that is not paid goes up in steps.** A town pays a part in coins each year when it is not hungry and not poor. A debt that is paid makes the two friends. Without payment, first the lender takes a part of what the town sells, then asks to protect the town, and then wants war. A friend waits longer for each step, and an ambitious lender less. Nobody protects an order, and an order protects nobody.
- **trade 21. A new ruler can refuse the debt,** more often an ambitious one with little loyalty. The lender then wants war at once, and the two become unfriendly. A debt ends only when it is paid, or when the lender takes the town.
- **trade 22. A hungry town without coins can attack a near town with a full store.** An ambitious or brave ruler does it sooner, and so does one who hates that town. A loyal ruler, or one with rich friends, borrows. When nobody lends, more rulers attack. The winner takes grain.
- **trade 23. A held town sends metal to its holder first.** The towns of the holder that want metal get it without pay. The others buy what stays.
