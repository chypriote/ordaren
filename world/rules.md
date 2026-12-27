# Rules of the living world

These rules decide what happens after the first day. The [rates](rates.csv) give the numbers, and the [kinds of events](events.md) say what can happen. Where a [script](README.md#scripts) decides, the rule here says only why.

## What can change

Almost everything: each ruler, border, order, company, clan, town, custom and secret. Nothing is protected, also not the town that you see from near. A grove can disappear, and even a whole people, but this is very improbable.

Four things stay: the big shapes of the land, how magic works, the past, and the number of peoples, because nobody knows a way for a fourth one to appear. Some new ideas [never come](slow-changes.md#what-never-comes).

## Causes

| Cause | What it leads to | What works against it |
| --- | --- | --- |
| Fewer slaves | Fewer strong stones. Then wars and raids to catch people for the mines, and hunters who go farther or become bandits | Free miners come for high pay |
| Less grain. Slow: stones are too expensive for the tired soil. Fast: a bad harvest | Fights for food, expensive bread, new leagues, people who leave | Full stores, a good harvest, fields that rest, grain from other lands |
| More war at the Mere | Villages change their owner, farmers die or are taken, harvests shrink | Empty stores, the next harvest, a peace at Selmarc |
| No new sword | Orders lose fame and collect more white stones | A person finds the secret |
| Stacks of stones | A huge beast walks | Stones are ground, spread, stolen or packed in salt |
| Orders that want land | Foot soldiers, a taken town, an order that splits | The other orders and the dukes stand together |
| Death of a ruler | Heirs who fight, duels, an attack on the weak side | A clear heir, high loyalty |
| Danger on a road | Caravans change their road, one order becomes poor and another one rich | More guards, a high price that brings brave traders |
| Wood | Olmiri take arms against cutters, dukes fight for the last roots, stilts fall | Cutters go to a different edge of the forest |
| Water in the Dry Sea | Clans fight for wells, or walk to Mirova and meet the companies there | A strong melt season, clans that share a place |
| Old quarrels | Revenge, broken alliances | Time, a marriage, a common enemy |
| Secrets | A new sword, a new wizard, a hunt for the druids | The person dies or stays silent |
| Magic | Somebody goes through all five flows, an open school, an accident of a student, an old room or book. The magic that stays in the ground helps a stack to call a beast | The orders and the cabal of priests, who want to keep it secret |
| A change of prices | A war against the one who makes the price, a coin that nobody trusts, a trading house that falls | The price falls, or somebody else makes it |

## How an event happens

- **A cause makes it likely, and chance decides** when it comes and how it ends. Only weather, sickness, accidents and the movements of the ground come from chance alone. Every war, revolt or betrayal has a reason that the DM can read.
- **People answer each trouble,** and each answer costs something. The world can become worse or better, but it does not go back to what it was in 1,041.
- **An event leaves something behind,** such as an heir without land or a hated name. After 20 to 60 years, a new event looks for such a scar first, and only then for a new cause.
- **One person can say no.** When a betrayal is ready, the loyalty of this person decides. If the person refuses, the chronicle tells it, too.
- **Each pressure has a way to go down,** such as a good harvest, a marriage, a tired army or a wise ruler.
- **No repeats.** The rules choose what has not happened for a long time, and two great stories of one century are never the same.

## How much happens in a century

- **At least one great story,** not always in the same place or of the same kind. It has many steps, and it changes the world for good.
- **6 to 8 big turns,** and about 25 smaller stories. Most events are small and stay in one place, so that the large ones stand out.
- **A huge beast walks** in 2 or 3 of 100 centuries.
- **Somebody wears a crown at the Mere** in about 40 of 100 centuries.
- **A great sickness** comes about once in a century. Some centuries have none, and some have two or three.
- **The walk to the giant** is very rare: tens of thousands of people walk in about 4 of 100 centuries.
- **A calm start.** The stores are full on the first day, and the first 10 years have mild weather. Real hunger comes to the Mere after about 20 years.

## Stats

Each stat goes from 1 to 10, and most start near 5. Stats never decide alone: an ambitious duke with an empty store waits.

**A person** has ambition, courage, loyalty, cleverness and strength. Chance gives them, with a small part from the parents. Life changes them slowly, and each change has a reason: a lost battle can take courage, a wound or old age takes strength, a betrayal takes loyalty, and years in a seat give cleverness.

**Training** ([training.mjs](training.mjs)) is a number from 0 to 100. It says how well a person fights, and it changes each year. A master is above 90, and nobody reaches 100.

- **Where a person trains** decides how fast it grows. The [rates](rates.csv) give the points for each place. An order and a [school](../wiki/pages/the-schools.md) teach best, then a lord's court, then a wooden sword at home. The knights of a court were at a school too. A guard or a brigand learns the least.
- **Children learn faster,** and who knows more learns less each year. A clever person learns faster.
- **A teacher** makes a pupil up to twice as fast. It depends on how much better the teacher is, how clever both are, and the ambition of the pupil or the loyalty of the teacher. In an order, the best older sword bearer teaches the young ones. Every other land has its own teachers, for courts, guards and rich children. With the same skill they help less, because they never fight with a living sword or against one.
- **Each duel teaches something.** Without training, the number falls slowly to 60 of 100 of its best.

**A place or a group** has seven stats. They show the state of the people today, and events move them. They are never a fixed habit, because no town and no order has a type of character.

| Stat | Goes up | Goes down | What it changes |
| --- | --- | --- | --- |
| Trust in neighbors | Help, trade, a shared enemy | A stolen field, a betrayal | Alliances, or the next quarrel |
| Welcome to strangers | Good trade, long peace | Bandits, slave hunters, too many people who flee | If caravans, refugees and clans can stay |
| Defense | They build | A siege, years without repair | How hard the place is to take |
| War training | Each war | A long peace | How well they fight |
| Fame | A victory, a great sword | A lost war, a broken promise | Who joins them, who dares to attack |
| Loyalty to their ruler | Full stores, a fair peace | Hunger, dead farmers, a bad heir | Revolts, or a place that changes sides |
| Hope | Good harvests, peace | Hunger, war, a beast | If people stay, leave or become bandits |

**What the rules count**

- A village or town: people, grain, coins, fields, owner and stats.
- A lord, city, order, company or clan: fighters, coins, debts, quarrels, promises and stats. An order also has knights, living swords and white stones.
- A road: carts, toll and danger.
- Not each person. Only people with a name have stats.

## People with a name

The world follows about 500 people: rulers and heads, their close family, the bearers of living swords, people with a secret, and everybody who does something that history remembers. A farmer who starts a revolt gets a name on that day. Nico can add any person whom you see from near.

**What the world keeps:** name, people, birth, parents, marriage, children, seat, where they are, faith, stats, whom they hate, what they promised, and which secrets they know. No looks.

The script [generations.mjs](generations.mjs) lets these people live, year by year, and [seats.mjs](seats.mjs) decides who follows on a seat.

**When a ruler dies,** the ways of each land decide:

- In Tranelle and in the offices of Varagne, the first child follows. An order holds a duel, a city of Neresol an election, and a clan of Medrenne chooses.
- The bearers of an order duel until all others give up, and sometimes one dies. A dead bearer's sword goes to another knight of the order. On the islands, the first daughter follows.
- If the heir is a child, the other parent or the nearest adult relative rules for it. Neighbors see a weak time, and an old enemy often attacks. When the child is grown up, an ambitious regent does not always leave.
- An ambitious relative with little loyalty can fight the heir for the seat, in a duel or at night.
- Who loses a seat and lives flees to [Mirova](../wiki/pages/mirova.md). Some come back years later with foreign fighters, or their children do.
- One person can inherit two towns, most often after a marriage between two heirs.
- If there is no child, a brother or sister follows, then their children.
- If no family is left, the strongest court knight takes the seat, or a neighbor claims it. This often means war.
- When hungry people take the seat, they accept a loyal heir, or the one who led them rules.
- Some towns without a family choose a speaker and live without a lord. Later, some of them ask for a lord again.
- When one ruler had two towns, the second one often does not want the same heir.
- Nobody is protected. A duke can die of a fever in the first year.

**At court** ([court.mjs](court.mjs)). The script uses the [events about rulers and heirs](events.md#a-rulers-and-heirs) and the [private secrets](../wiki/pages/people-of-the-first-day.md#private-secrets) about families.

- **Secrets come out late,** or never: a child with another father, letters about a peace, or who ordered a murder.
- **A murder for a seat.** The world blames an old enemy, or believes in a sickness. The chronicle tells the DM the truth.
- **A lost heir.** When nobody saw the body of an heir who fled, somebody can come with this name. Most of them lie. People believe them more easily when they do not love their ruler.
- **An old ruler** who cannot think clearly anymore. A cook or a clerk decides, until the court says it aloud.
- **A gift.** A loyal ruler without a child can give the seat to the town.
- **Younger children without land** can go south together and take some. This is rare.

**Marriage and children.** Most people marry soon after 18. Nearly half of the ruling families' children marry into another family with a seat, most often a near one. An old enemy is seldom chosen, but such a marriage makes the quarrel smaller. A child gets a small part of its stats from the parents.

**What changes the stats of a person:**

| What happens | What it changes |
| --- | --- |
| 10 and 20 years in a seat | Cleverness up |
| Old age, from 42 on | Strength down, and after 60 also cleverness |
| A won or lost war, a won fight for a seat | Courage up or down |
| The ruler opens the stores for hungry people | Loyalty up |
| The guards kill hungry people | Loyalty down |
| A lost seat | Loyalty down, ambition up |

**What a person can do.** Each act needs a cause and fitting stats.

| Part of life | Acts |
| --- | --- |
| Family and heart | Marry, also a child to an enemy to end a quarrel. Have children, also outside marriage. Love in secret or against the family. Leave a marriage. Become friends. Take in a child of the dead. Throw a child out. Forgive an enemy |
| Promises and hate | Make or break a promise. Betray. Take revenge. Murder. Duel |
| Power | Try to take a seat, or give one up. Push an heir aside. Lead a raid or a siege. Call a peace at Selmarc. Swear to a new lord. Buy votes or bribe an order. Refuse to pay a ransom. Leave with fighters and start a company. Split an order |
| Crime | Poison. Rob caravans. Hide a white stone and sell it at Fincrev. Threaten someone with a secret. Say that an heir is not the real child. Burn a mill or break a dam. Pay someone to kill |
| Work and fame | Build a bridge, a mill, a wall or a ditch. Start a village. Open a road. Become rich, or lose everything. Put up a statue. Teach a pupil |
| Faith and knowledge | Change faith. Walk to see the giant. Give everything away. Become a priest. Join a dark cult. Learn to read. Find or sell a secret. Find the old books on magic. Become the apprentice of a Tassur, for an Olmiri |
| Danger | Travel or flee. Walk to a stronghold to become a knight. Go down into the crevices for a white stone. Search for a lost sword. Go into the Dry Sea. Free slaves, or hunt them. Escape from the mines. Hunt a huge beast |

Marriages between two peoples stay very rare.

## Food

The script [food.mjs](food.mjs) counts the grain of each town with its villages, at each harvest. The script [hunger.mjs](hunger.mjs) decides what people do when it is not enough.

- **The west sells first.** A city of Varagne with a low store sells only a small part of its grain, and a hungry one closes its gate for grain that leaves. Bread costs four times as much at the Mere, so traders would carry the last grain away. Grain can still come in. Then fewer carts reach the crevices and the Mere.
- **Tired soil.** Each year, fewer Sorenai are caught, so fewer people find the strong stones and a field needs more of the others. A rich city buys more stones than a poor one.
- **A clever ruler thinks of the next bad harvest.** When there are enough hands and no war, the people work more fields than they need, and the ruler builds more room for the grain.
- **Neighbors help, or not.** A hungry town asks the towns near it that have full stores and no quarrel with it. A loyal ruler sends more, and an ambitious one keeps the grain. People remember both.
- **An old enemy attacks** a hungry town, because its fighters have little hope and its stores are empty.
- **Hungry people rise** against a ruler whom they do not love. The ruler opens the stores, beats them, or falls.
- **Bandits rob a hungry town more often.**
- **Neresol has enough grain,** but the walk to the Mere is long. More carts go there only when bread is expensive.
- **Hungry people leave.** They go to a near and large land that has food, or to [Nocant](../wiki/pages/nocant.md), where the knights take everybody. Some become bandits. When no near land has food, they stay, and more of them die.
- **Hungry people work more land,** and fish farther out. So a hunger does not last for ever.

## Animals

How the hunters choose their prey stands in the wiki, on the page [Hunters on the roads](../wiki/pages/hunters-on-the-roads.md). The [rates](rates.csv) say how many people they kill.

- **Few people die,** so the hunters change no number of people in a land. They change how people travel: danger on a road makes groups larger and fighters more expensive.
- **Too little prey.** After a bad harvest, farmers kill the [Pascol](../wiki/pages/pascol.md) near their fields. Then a hungry [Levren](../wiki/pages/levren.md) comes to the road, and about three times as many people die there.
- **A town has two answers.** It leaves the Pascol alone, loses some grain, and the road is safe again after a few years. Or it pays fighters to kill the Levren. Then the road is safe at once, but some years later the Pascol eats much more grain.
- **In the crevices, noise counts.** More caravans on a road bring more attacks. An order that loses its knights loses more caravans.

## Streets

The wiki says what the [streets](../wiki/pages/how-people-build-their-houses.md#streets) look like on the first day. The same rule counts for each street that comes later, and [streets.mjs](streets.mjs) decides it.

- **A new street is beaten earth,** also in a rich town.
- **Stone comes only with a harbour, a bridge or a castle.** It lies on the loading place on firm ground, at the ends of the bridge and in the yard, because heavy loads break the ground there.
- **Planks** lie where the ground is always wet, as near the [Mere](../wiki/pages/the-mere.md).
- **Small lava stones** lie on steep streets in Neresol. They cost nothing, and they stop the rain from washing the street away.

## War

- **The map decides who fights.** Most wars are between neighbors. Nobody passes a town on the way: whoever wants to unite the west has to deal with Ridouce and Quires first.
- **The easiest town comes first** ([target.mjs](target.mjs)). This is true for lords, realms and orders. It is most often the closest one, because it is difficult to move an army far away. They go farther when the closest town is very well defended, or when they have a huge grudge against a town.
- **Others take a side** because of an old quarrel, or take what stands empty while the neighbors fight.
- **A battle** ([battle.mjs](battle.mjs)). The number of fighters is only one part of it. Many people die, so it is hard to keep a war going.
- **A duel instead of a battle** ([challenge.mjs](challenge.mjs)). Two leaders can let two people decide, most often when the armies are equal. Nobody else dies. A lord who fights in person wins more honor, and the loser breaks the promise less often. The others send a knight of the court or pay a knight of an order. The winner takes a living sword of the loser. A knight with a living sword costs more and brings a squire, who is in truth a second knight and tries to bring the sword home. A leader with little loyalty can break the promise, and then the own people fight with less hope.
- **Who wins a duel** ([duel.mjs](duel.mjs)). It follows the [rules of an exchange](../wiki/pages/rules-of-an-exchange.md), move by move. Training counts most, then the sword, then the stats. With the same training, a living sword wins about eight of ten duels against one without magic. The fighters choose well: no simple habit, such as a surge at each chance, wins against them. Nobody steps backward, because it is never the best choice. The knights of a court have less armor, so their fights are shorter. Strength pushes a parry back and tires later. Cleverness sees what the enemy will do. Courage dares more strong blows, and goes on after a wound.
- **After the duel** ([duelist.mjs](duelist.mjs)). The winner is famous, and the world follows this person until death. The lord gives land. An ambitious winner asks to rule a town, and a lord who says no makes an enemy. A young one can walk to a stronghold and try to wake a sword. Others come to fight for the same fame.
- **After a won battle for villages,** the winner often goes on to the town at once.
- **A siege** ([siege.mjs](siege.mjs)). An army that is too weak for the walls waits outside. Hunger or a traitor opens the town, or the farmers go home for the next harvest. A town on stilts has fish at each tide, so hunger does not open it.
- **The islands of the [Mere](../wiki/pages/the-mere.md)** are hard to take, because the rafts belong to the sea people. An army that pays finds more places. The sea people take no money from a ruler who already holds several towns.
- **Each held town needs a guard,** and each guard is missing in the army. So an army is never the sum of all towns.
- **A realm rests** for 3 to 6 years when it has lost more than 3 of 10 fighters.
- **Prisoners** come from every people. Nobles go home for a ransom. Farmers and criminals can end in the mines, and this never stops.

## Realms

A realm begins, grows and ends in [kings.mjs](kings.mjs).

- **Who begins.** A brave and very ambitious ruler, not older than about 40, attacks the easiest town. A mayor does it seldom, because the noble families must agree. Nobody does it in the first five years.
- **Four ways to win a town.** The army fights, two people fight a [duel](#war), a town without hope opens its gate, or a hungry town obeys for bread. The last one is the old way of Estevar: a ruler with full stores sends grain, and the town bends the knee.
- **A crown.** The ruler takes it when more than a third of the people of the region obey. In Neresol, nearly two thirds are necessary, because the noble families of nearly all cities must say yes. The [name generator](../names/README.md) makes the name of the realm on that day. If the ruler was elected, there are no more elections until the crown is gone. The crown is gone when only a quarter of the people still obey.
- **A ruler with a crown looks farther,** past the border of the own region, and can force an order to pay a part of its tolls.
- **When the ruler dies,** the heir goes on, or the realm breaks. It breaks more easily when it is large and when nobody fears the heir. The strongest other town then takes the towns near it.
- **The cities of Neresol trust nobody for long.** But after a great shaking, in a hunger, or when another region has a king, they can choose one leader for all. This leader gives the power back after two years, or keeps it.
- **A ruler who unites towns rules long,** and the heir goes further. The realm ends when the others unite against it, when it runs out of something, or when it breaks into two or three parts at a death.
- **Distance** ([hold.mjs](hold.mjs)). The farther a town is from the seat of its ruler, the harder it is to rule. News and orders [travel slowly](rates.csv), and when the town rises, help arrives late. For an order, the distance counts from its strongholds, and a guard house at a well is not one.
- **A town that was taken against its will** is always harder to hold, and so is a town that a neighbor wants. It is not always lost. The distance, the size of its guard, its [loyalty](#stats) and its neighbors decide.
- **A coalition has a will to stay together** ([coalition.mjs](coalition.mjs)). It gets lower with time and with each war, won or lost. It also gets lower with distance: the farther the war is from their own towns, the fewer people want to fight in it. The will decides how many fighters come, and at the end each lord goes home.
- **A coalition defends first.** It frees the towns and goes home, and the ruler keeps the capital. If the ruler tries again some years later, the lords come together again. They are fewer, because their will is lower. This time they go to the capital to kill the ruler, while the army of the ruler is away. The others wait and see what an heir does, and the count starts again.
- **The sea people** of Lumera, Madrel and Porzate do not want one lord in every harbour, because a king sets high prices. They burn the rafts and the grain of a large realm.
- **Other regions.** A strong king of the Mere can force an order to obey, or go east to Neresol. A united Neresol can take Vannot, Lacaten and Vorbort, or go into Medrenne.

## Knight orders

The orders act in [orders.mjs](orders.mjs), begin, break and end in [splits.mjs](splits.mjs), and fight in [knights.mjs](knights.mjs).

- **Money comes from the roads** ([tolls.mjs](tolls.mjs)). Caravans compare the toll, the danger and the walk, and change their road. Less grain from Varagne means less toll. When nobody guards a road, bandits take three times as many carts.
- **No order holds a road for always.** It guards parts of several roads, wins and loses them. An order takes one guard house at a time, in a small fight or with a duel of two knights, so two orders can stand on one road and share its toll.
- **An order acts early when its money gets less.** It changes the toll, takes a guard house by force, takes a town, pays bandits to attack the caravans of another order, or sells white stones. The stats of the leader decide which one. A leader who collects white stones does not sell them.
- **Each order wants a way of its own.** Rich or poor, it can look for a new way from its stronghold through the crevices to the same market. If the diggers find one, the old roads lose caravans. In about one of three cases, the ground takes the diggers and the coins are gone.
- **An order can break a road that others guard.** At night, a bridge or a ledge falls, and the caravans must take other roads, also those of the order that did it. The repair takes two years, or five when there are no coins. Often everybody blames the ground, and the truth comes out years later. When somebody sees it, the two orders become enemies.
- **A rich order wants more.** It takes more new knights than the tradition allows, pays soldiers without affinity, or fights another rich order in the open. The winner carries the white stones of the other home, so its stack is much larger.
- **An order takes and holds towns like a realm does:** the [easiest ones](#war) first, and far ones are [harder to rule](#realms). An order that pays soldiers uses them soon, because they cost coins each year. A rich order with much infantry can even attack a farm city, but this happens only a few times in a thousand years. All orders buy their grain there, so everybody turns against it, and it does not keep the city for long. When an order holds several towns, the lords and the other orders stand together against it.
- **Poor knights live like farmers,** so a poor order can live for a long time. An order ends when only a few knights are left, or when a richer one takes them in.
- **Brigands move into a stronghold that no order holds,** most often [Soffisal](../wiki/pages/soffisal.md), after the end of [Nagarast](../wiki/pages/nagarast.md) ([brigands.mjs](brigands.mjs)). They rob the villages of [Valmor](../wiki/pages/valmor.md) again and again, because this is the closest town. Each year more hungry people join them.
- **A chief of brigands wants to be a lord.** With enough fighters, the chief attacks a town in Tranelle or Varagne. Who wins, takes the seat, and starts a new noble family. An order can also drive the brigands out, and sometimes it keeps the stronghold.
- **An order breaks** when a second stronghold does not obey the first one anymore, or when the duel for the seat has no clear end. The commander there, or the sword bearer who wants the most, starts it. An outpost is too small to live alone. The new order gets its name from its first leader.
- **What the leaders hide comes out late, or never:** a famous sword that is dead, bandits whom the order pays, and a road that did not break by itself. Then knights leave. A few of them can begin the [watch](../wiki/pages/the-beasts.md#five-orders-keep-the-watch) again.
- **All orders together** close their roads against a ruler who wants a part of the tolls.
- **Some orders make a league** ([league.mjs](league.mjs)). An ambitious leader finds at least two others, and they raise all tolls on the same day, against a lord who makes trouble for them. Bread at the Mere gets dear. Then the lords unite and go to the stronghold of this leader, or they promise to leave the roads to the orders, or the league ends in a quarrel.
- **A league can found a realm of the knights,** sooner when it won against the lords. The name generator makes its name on that day, from the old words of the place. It pays many soldiers, and attacks the easiest town again and again. Its towns are free again when the orders cannot agree who rules. After a league, the next one does not come for 40 years.
- **A strong ruler drives the knights out of the passes** ([passes.mjs](passes.mjs)). This is a ruler of two towns or more, at the Mere or in Varagne. The soldiers take a smaller toll there, and the order gets nothing. The passes are free again when the ruler dies, gives in because all orders close their roads, or cannot pay the soldiers.
- **Other secrets of the first day** about roads, wells, coins, slave hunts and grain are in [secrets.mjs](secrets.mjs).

## Magic and old things

[magic.mjs](magic.mjs) decides all of this.

- **Magic stays in the ground** where people cast it. It smells like a small stack of stones, and the ground loses half of it in about 300 years.
- **A few wizards hide,** and each one looks for a pupil. Sometimes one of them helps in front of everybody. Then the people say that they saw nothing, or somebody sells the name to the priests.
- **The cabal finds a wizard** from time to time. When both have the same wish, the wizard joins it. In all other cases, the wizard dies.
- **An open school** makes the orders afraid, because nobody needs a knight when everybody can do magic. They burn most schools. A school that lives for about 20 years is too large to burn, and then many towns have wizards. After a burned school, nobody opens a new one for about 50 years.
- **A student who escaped comes back** years later. The student kills the leader of the order, teaches the knights, or opens a second school.
- **All five flows in one fight:** this can happen only in a real fight between knights. Who does it dies, stays silent, or teaches. Then one order learns the art again, one element after the other, over generations.
- **Old books and rooms** open slowly, and what is inside is often not what people hope for.
- **A leader learns why the orders began.** Most leaders laugh or hide it. One who believes it gives all white stones of the order away.
- **A new great sword** needs an apprentice of the druids who tells how it is made. A leader who asks for the wood of the dying tree of [Umbraprim](../wiki/pages/umbraprim.md) harms nobody. A leader who cuts a tree closes the forest. After that, all orders hunt the druids.
- **A famous sword** goes from hand to hand, in a duel or at night.

## Faith and sickness

The script [faith.mjs](faith.mjs) counts who believes what in each town, and decides what monks and believers do. The script [sickness.mjs](sickness.mjs) decides when a sickness comes.

- **A faith needs generations.** It goes to the nearest towns with the caravans. Hunger, a monk who shares bread or a monk who dies for others makes it faster.
- **Monks can start a revolt** in each region that has a faith. They have no fighters. They have people who believe them. The ruler gives in, the ruler hangs the monk and the faith grows, or the ruler falls. After such a fall, the believers can rule the town. It works for about one generation, and then they ask too much.
- **The peace of a temple.** A ruler who takes a person out of it by force loses the believers of that faith, in all own towns.
- **A disaster is a judgement.** After an earthquake, a loyal ruler repairs the houses and is loved. Another one hides, and more people walk over hot stones.
- **The walk to the giant.** After a very hard hunger or a great sickness, people of the far face can walk to the front face to pray to the giant. This is a big turn, so it is very rare.
- **They can bring a sickness.** Then Varagne and Tranelle hate each other for years: the trade from west to east stops, or metal becomes much more expensive.
- **Two new faiths can begin.** One comes only after a beast has eaten a stack of stones: people give up magic and throw their stones away. They are right, and do not know it. The other comes only after [Ur](../wiki/pages/ur.md) has lost a leg: people go to the place where the leg lies, because there is no sound at all. They venerate the silence, not the beast.
- **Dark cults** grow after hunger or a beast, in a town that does not love its ruler. They are secret for about 20 years. When people find one, they sometimes also hang innocent people.
- **A sickness walks from inn to inn.** It comes from chance alone. A clever ruler closes the gate in time. About 8 to 25 years later, there are more fields than hands, and the farmers ask for more.

## Huge beasts

How a beast smells magic and when it walks stands in the wiki, on the page [How magic builds up](../wiki/pages/how-magic-builds-up.md). What it does in a fight stands on [How the beasts fight](../wiki/pages/how-the-beasts-fight.md). [beasts.mjs](beasts.mjs) decides the rest.

- **Only two are near enough** to come for a stack: [Issurit](../wiki/pages/issurit.md) and [Ur](../wiki/pages/ur.md). [Domurdom](../wiki/pages/domurdom.md) needs no stack. It walks to a different volcano about once in a hundred years. Lava covers fields and closes roads. After fifty years, this is the best soil of the land.
- **A beast walks for a stack in 2 to 3 of 100 centuries,** nearly always to a stronghold. It takes a large stack and bad luck. An ambitious leader wants a new great sword and pays the diggers for each white stone, or an order wins an open war and carries the stones of the other home. Issurit comes to Torlamp for about 18,000 stones. Ur wanders, so it comes to a smaller stack when it is near.
- **The hidden town [Grassaut](../wiki/pages/grassaut.md) clears its ground with salt,** so a beast comes there only in a very rare case: the person in Fincrev who buys the salt dies, nobody follows, and the two hidden paths bring too little for many years.
- **The leader decides:** leave the stronghold, or fight behind the walls. The order moves to its nearest other stronghold. If it has none, it ends.
- **It is a slow disaster.** The beast destroys one stronghold and eats the stack, and it does damage for years. Nobody kills it at once: the art of the five ultimates is lost, and it takes generations to learn it again.
- **An army can make it leave.** When a beast loses one limb, it hides for 20 to 60 years. It comes back with a different limb or a new way to fight. Against Issurit, this costs a large part of a whole army.
- **What stays:** an empty road, brigands in the ruin, less grain at the Mere, and people who turn from the orders to dukes and warlords.

## Crime

No land has a written law, so [the examples in the wiki](../wiki/pages/crime-and-punishment.md) are not rules. Each judgement starts from an example. Then three things change it: what the judge needs that day, how rich or known the person is, and chance.

- When a rich person goes free or a poor one hangs, loyalty to the ruler falls.
- A death in public makes people afraid, or it starts the next revolt.
- A person who escapes or is banished becomes a bandit or a hired fighter, or starts a new life far away.

## The chronicle

- **Each line says who does what, why, and how it ends,** in plain words. A reader who knows only this line understands it.
- **No numbers of fighters.** The rules count them, and the text gives one round number at most.
- **The line says the true cause,** also when nobody in the world knows it.
- It tells when a slow change starts, when it reaches half of a region, and when it goes back.
- The saved event holds more than the text: the exact numbers, the place, the time, the road, who takes part, and which events led to it.
- An event that changes a name, such as a town with a new lord, takes the new name from the name generator.

## Time and new rules

- One year takes 8.4 hours of our time, and a century about 5 weeks. The world goes on when nobody watches.
- **A trial comes first,** to see what is boring and what comes too often. Its events are thrown away. The real history begins when Nico says so, and Nico chooses the seed, the start number that all chance comes from.
- **When the wiki changes:** what no event can change follows the wiki from then on. Everything else in the wiki counts only for the first day, at the next new start.
- **When a rule or a rate changes,** it counts from the next day on. The past stays as it happened.
- **The same seed must always give the same history.** So round each power, root and distance before you compare it. Programs calculate the last digit differently, and one digit changes a whole century.
