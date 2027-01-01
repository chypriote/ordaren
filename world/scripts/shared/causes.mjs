// Gives each event its number, and the number of the earlier event that caused it. An event from chance alone says 'chance'.
// An event without a cause comes from the people and from what the world already was. "food.memory" keeps, for each name, the last
// event of each kind. It never changes what happens.

const HARVEST = ['bad harvest', 'very bad harvest'];
const WARS = ['attack', 'a realm grows', 'the others unite', 'an order takes a town', 'two orders fight', 'the lords unite', 'the realm of the knights attacks', 'brigands attack a town', 'a war at the edge of the forest', 'a town takes the mine', 'the orders punish one of them', 'the orders hunt together'];
// These bring two together. All other events that name two set them against each other.
const FRIENDLY = ['shares', 'two rulers become friends', 'two houses promise their children', 'somebody forgives', 'a pact', 'a marriage', 'letters become a peace', 'two houses marry', 'a clan shares its water', 'free villages swear to a lord', 'under protection', 'the forest opens', 'a peace with one hard sentence', ...HARVEST];
// Who dies or loses the seat in each kind of event.
const LOSES = {
  attack: (one) => (one.fallen ?? []).map((name) => one.leaders?.[name]?.id),
  'a murder': (one) => [one.before], 'a murder comes out': (one) => [one.who], 'a birth comes out': (one) => [one.who],
  'heirs fight': (one) => [one.loser], 'the regent does not leave': (one) => [one.loser], 'somebody comes back': (one) => [one.loser],
  'nobody pays the ransom': (one) => [one.who], 'a lost heir': (one) => [one.holds], 'brigands attack a town': (one) => [one.before, one.who],
  'a monk speaks against a ruler': (one) => [one.before], rising: (one) => [one.next?.before], 'a wedding with knives': (one) => [one.before],
  'strangers stay one winter': (one) => (one.end === 'hanged' ? [one.who] : []), 'a mayor against the council': (one) => (one.closes ? [] : [one.before]),
  'one leader again': (one) => [one.loser], 'a student comes back': (one) => [one.holds], 'a famous sword': (one) => [one.before],
  revenge: (one) => (one.end === 'kills' ? [one.holds] : one.end === 'dies' ? [one.who] : []),
  'a paid murder': (one) => (one.killed ? [one.before] : []),
  'a trap at the peace meeting': (one) => (one.drinks ? [one.with] : []),
};
// Who killed somebody in each kind of event. The children of the dead do not forget it.
const inAFight = (one) => (one.end === 'dies' ? [one.loser === one.who ? one.holds : one.who] : []);
const KILLS = {
  'heirs fight': inAFight, 'the regent does not leave': inAFight, 'somebody comes back': inAFight,
  'a murder comes out': (one) => [one.who],
  attack: (one) => (one.fallen ?? []).map((name) => one.leaders?.[name === one.who ? one.land : one.who]?.id),
  'a murder': (one) => [one.who],
  revenge: (one) => (one.end === 'kills' ? [one.who] : one.end === 'dies' ? [one.holds] : []),
  'a paid murder': (one) => (one.killed && one.known ? [one.who] : []),
  'a paid murder comes out': (one) => [one.who],
  'a trap at the peace meeting': (one) => (one.drinks ? [one.who] : []),
};
const ofTheKiller = (one, { killed }) => killed(one.holds);
const follows = (one, { person }) => person(one.before, 1);
const first = (...causes) => causes.find(Boolean);

// What caused each kind. "last" is the latest of some kinds about a name, not older than so many years. "against" is the latest event
// between two who are now enemies, "friends" between two friends, "fought" their last war.
const CAUSES = {
  'bad harvest': () => 'chance',
  'a judge says that the judgement was wrong': (one, { last }) => last('a judgement', one.land, 0),
  'a Levren waits at the road': (one, { last }) => last(HARVEST, one.region, 0),
  'very bad harvest': () => 'chance',
  'the Mere opens again': (one, { last }) => last('the fishing families close the Mere', ''),
  'an old ruler settles a feud': (one, { against }) => against(one.land, one.other),
  // The harvest of a town can be bad while that of its region is not. Then no line tells it, and it is chance alone.
  hunger(one, { last }) {
    if (!one.why.startsWith('a bad harvest')) return one.why === 'the war' ? last(WARS, one.land, 1) : undefined;
    const harvest = last(HARVEST, one.region, 0);
    return harvest > one.year * 100000 + one.half * 10000 ? harvest : 'chance';
  },
  shares: (one, { last, region }) => first(last(HARVEST, region(one.to), 0), last(WARS, one.to, 1)),
  keeps: (one, { last, region }) => first(last(HARVEST, region(one.to), 0), last(WARS, one.to, 1)),
  raid: (one, { last }) => last('bandits', one.region, 10),
  rising: (one, { last }) => (one.hanged ? last('a judgement', one.land, 0) : last('hunger', one.land, 0)),
  'a lender takes the sales': (one, { last }) => last('hunger', one.land, 10),
  'a debtor says no': (one, { last }) => last('a lender takes the sales', one.land, Infinity),
  'a debt brings a quarrel': (one, { last }) => first(last('a debtor says no', one.land, Infinity), last('hunger', one.land, 10)),
  'a debt is refused': (one, { seat }) => seat(one.land, 3),
  attack(one, { last, seat, against }) {
    if (one.debt) return first(last(['a debt brings a quarrel', 'a debt is refused'], one.land, Infinity), against(one.who, one.land));
    if (one.grain) return first(last('hunger', one.who, 3), against(one.who, one.land));
    if (one.wish) return last(one.wish, one.land, 0);
    if ('hates' in one) return first(last(WARS, one.empty, 0), last(WARS, one.land, 0));
    if (one.ally) return last('a pact', one.who, Infinity);
    if (one.small) return last('a small quarrel', one.small, 0);
    if (one.back) return last('a town leaves its protector', one.land, 0);
    if (one.way) return last('a town refuses', one.land, 0);
    if (one.hungry) return last('hunger', one.land, 0);
    // A war for metal can start without any quarrel. Then the ruler alone decided, and no earlier event leads to it.
    if (one.metal) return first(against(one.who, one.land), seat(one.who, 5), 'chance');
    const revenge = last('a ruler wants revenge', one.who, 5);
    return revenge && revenge === last('a ruler wants revenge', one.land, 5) ? revenge : first(seat(one.land, 5), against(one.who, one.land), last(WARS, one.land));
  },

  'love against the family': (one, { against }) => against(one.land, one.other),
  'a marriage ends': (one, { against }) => (one.why === 'the quarrel' ? against(one.land, one.other) : undefined),
  'two houses promise their children': (one, { against }) => against(one.land, one.other),
  'a promise is broken': (one, { last }) => last('two houses promise their children', one.land, Infinity),
  'a marriage': (one, { last }) => (one.promised === 'peace' ? last('two houses promise their children', one.land, Infinity) : undefined),
  'a child of the dead': ofTheKiller,
  revenge: ofTheKiller,
  'a ruler wants revenge': ofTheKiller,
  'somebody forgives': ofTheKiller,

  'a ransom': (one, { fought }) => fought(one.land, one.other),
  'nobody pays the ransom': (one, { fought }) => fought(one.land, one.other),
  'prisoners go to the mines': (one, { fought }) => fought(one.land, one.other),

  'a pact': (one, { last, against, friends }) => (one.why === 'the way' ? undefined : one.why === 'a price' ? last('a low price') : one.why === 'a realm' ? last(['a realm grows', 'a crown'], one.against)
    : one.why === 'friends' ? friends(one.land, one.other) : first(against(one.land, one.against), against(one.other, one.against))),
  'a pact ends': (one, { against, seat }) => (one.why === 'a quarrel' ? against(one.land, one.other) : one.why === 'a new ruler' ? seat(one.land, 5) : undefined),

  'an order takes a road': (one, { against }) => against(one.land, one.other),
  'two orders fight': (one, { against }) => against(one.land, one.other),
  'an order takes a town': (one, { against }) => against(one.land, one.other),
  'an order breaks a road': (one, { against }) => against(one.land, one.other),
  'an order pays bandits': (one, { against }) => against(one.land, one.other),
  'towns are free again': (one, { last }) => last(['an order takes a town', 'the realm of the knights attacks'], one.land),
  'the roads open again': (one, { last }) => last('all roads close', one.land),
  'the pass is free': (one, { last }) => last('a ruler takes a pass', one.roads[0], Infinity),
  'a war between brothers': (one, { last }) => last('an order breaks', one.other, 0),
  'an order breaks': (one, { last }) => (one.leaders ? last('two leaders', one.land) : undefined),
  'two leaders': (one, { last }) => last('the bearers duel', one.land, 0),
  'one leader again': (one, { last }) => last('two leaders', one.land),
  'knights leave': (one, { last }) => last(one.why === 'paid bandits' ? 'an order pays bandits' : 'an order breaks a road', one.land, Infinity),
  'the watch begins again': (one, { last }) => last(['an order dies', 'knights leave'], one.land, 0),
  'the watch ends': (one, { last }) => last('the watch begins again', '', Infinity),
  'the watch grows': (one, { last }) => last('the watch begins again', '', Infinity),
  'false knights': (one, { last }) => (one.end === 'rob' ? last(['an order dies', 'an order without a home'], one.land) : undefined),
  'the council takes the seat': (one, { last }) => last('two orders fight', one.land, 0),
  'a company starts': (one, { last }) => last(['a company leaves', 'soldiers leave', 'a band settles'], one.land, 1),
  'a company takes a town': (one, { last }) => last('a town hires a company', one.land, Infinity),
  'brigands move in': (one, { last }) => last(['an order dies', 'an order is taken in', 'an order without a home'], one.land),
  'brigands rob villages': (one, { last }) => last('brigands move in', one.place, Infinity),
  'brigands attack a town': (one, { last }) => last('brigands move in', one.place, Infinity),
  'an order hunts brigands': (one, { last }) => last(['brigands rob villages', 'brigands move in'], one.place),
  'the league ends': (one, { last }) => last('the orders make a league', '', Infinity),
  'the lords unite': (one, { last }) => last('the orders make a league', '', Infinity),
  'the knights found a realm': (one, { last }) => first(last('the lords unite', '', 0), last('the orders make a league', '', Infinity)),
  'the realm of the knights attacks': (one, { last }) => last('the knights found a realm', '', Infinity),

  'a war is planned': (one, { against }) => against(one.land, one.other),
  'a realm grows': (one, { last, against }) => (one.planned ? last('a war is planned', one.land, Infinity) : one.how === 'bread' ? last('hunger', one.other, 0) : against(one.land, one.other)),
  'a crown': (one, { last }) => last('a realm grows', one.land),
  'the others unite': (one, { last }) => last(['a realm grows', 'a crown'], one.land),
  'a lord leaves the coalition': (one, { last }) => last(['a realm grows', 'a crown'], one.land),
  'an order bends the knee': (one, { last }) => last('a crown', one.other),
  'towns leave a realm': (one, { last }) => (one.why === 'hunger' ? last('hunger', one.towns[0], 3) : last('a realm grows', one.land)),
  'the sea people burn the rafts': (one, { last }) => last('a realm grows', one.land),
  'the crown goes on': (one, { seat }) => seat(one.land, 1),
  'a realm breaks at a death': (one, { seat }) => seat(one.land, 1),
  'a mayor gives towns back': (one, { seat }) => seat(one.land, 1),
  'the crown is gone': (one, { last }) => last(['the others unite', 'towns leave a realm', 'a realm breaks at a death', 'a mayor gives towns back'], one.land, 0),
  'the cities choose one leader': (one, { last }) => (one.danger === 'the shaking' ? last('the Tremor walks', '') : one.danger === 'the hunger' ? last('hunger', 'Neresol', 3) : last('a crown', one.king, Infinity)),

  'a hungry winter': () => 'chance',
  'two clans fight for a field': (one, { last, against }) => first(against(one.land, one.other), last('a hungry winter', '', 3)),
  'a clan robs a town': (one, { last }) => last('a hungry winter', '', 3),
  'a wedding with knives': (one, { last }) => last('a marriage', one.land, 1),
  'two clans share a field': (one, { last }) => last('a marriage', one.land, 1),
  'a clan leaves its land': (one, { last }) => last('a hungry winter', '', 5),
  'a whole people walks': (one, { last }) => last('a hungry winter', '', 5),
  'the clans stand together': (one, { last }) => last('a realm grows', one.land),
  'empty tanks': (one) => (one.why === 'too many people' ? undefined : 'chance'),
  'a clan shares its water': (one, { last }) => last('empty tanks', '', 1),
  'two clans fight for water': (one, { last, against }) => (one.thirsty ? last('empty tanks', '', 3) : against(one.land, one.other)),
  'a clan walks to Mirova': (one, { last }) => last('empty tanks', '', 5),
  'all clans come out': (one, { last }) => last('empty tanks', '', 5),
  'one clan sells another': (one, { last }) => last('hunters find a hidden place', one.land, 6),
  'a clan dies': (one, { last }) => last(['empty tanks', 'two clans fight for water', 'hunters find a hidden place'], one.land, 5),
  'a dead clan returns': (one, { last }) => last('a revolt in the crevices', '', 1),

  'a grove fights the cutters': (one, { against }) => against(one.land, one.other),
  'the cutters go to another edge': (one, { last }) => last('a grove fights the cutters', one.other, 5),
  'the forest closes': (one, { last }) => (one.tree ? last('a new great sword', one.land, 1) : last('a grove fights the cutters', one.land, 10)),
  'a war at the edge of the forest': (one, { last }) => last('the forest closes', '', Infinity),
  'the forest opens': (one, { last }) => last('the forest closes', '', Infinity),
  'a town goes ashore': (one, { last }) => last('the forest closes', ''),
  'a duke holds the last roots': (one, { fought }) => fought(one.land, one.other),
  'hunger in the free villages': (one, { last }) => last(HARVEST, 'Tranelle', 0),
  'free villages swear to a lord': (one, { last }) => last('hunger in the free villages', one.land, 10),
  'villages leave a lord': (one, { last }) => last(WARS, one.land, 3),
  'bandits rob free villages': (one, { last }) => last('bandits', 'Tranelle', 10),

  'a new town': (one, { last }) => last(['hunger', 'a town walks away', 'strangers stay one winter', 'somebody is blamed'], one.land, 1),
  'hunger in a new town': (one, { last }) => last('a new town', one.name, Infinity),
  'a lord takes a new town': (one, { last }) => last('a new town', one.name, Infinity),
  'a ruler destroys a town': (one, { last }) => last('a new town', one.name, Infinity),
  'people destroy their own town': (one, { last }) => last('a new town', one.name, Infinity),

  'a student comes back': (one, { last }) => last('an order burns a school', one.from, Infinity),
  'an open school': (one, { last }) => (one.again ? last('a student comes back', '', 0) : undefined),
  'an accident of a student': (one, { last }) => last('an open school', one.land, Infinity),
  'an order burns a school': (one, { last }) => last('an open school', one.other, Infinity),
  'magic for everybody': (one, { last }) => last('an open school', one.land, Infinity),
  'the cabal finds a wizard': (one, { last }) => last('a wizard helps once', one.who),
  'all five flows': (one, { last }) => last([...WARS, 'an order takes a road', 'a war between brothers', 'a ruler takes a pass'], one.land, 0),
  'the art is lost again': (one, { last }) => last(['all five flows', 'a student comes back'], one.land, Infinity),
  'the art comes back': (one, { last }) => last(['all five flows', 'a student comes back'], one.land, Infinity),
  'the wrong books burn': (one, { last }) => last('a book about pears', '', Infinity),
  'the last room': (one, { last }) => last('an old room', one.land, Infinity),
  'the first reason': (one, { last }) => (one.from ? last('the last room', one.from, 0) : undefined),
  'a famous sword': (one, { last }) => last('a lost sword is found', one.sword, Infinity),
  'the oldest tree dies': () => 'chance',
  'a new great sword': (one, { last }) => last('an apprentice tells', one.land, Infinity),
  'the hunt for the druids': (one, { last }) => last('a new great sword', '', Infinity),
  'a wizard helps once': () => 'chance',
  'the orders punish one of them': (one, { last }) => last('a new great sword', one.other, Infinity),
  'the orders hunt together': (one, { last }) => last('a new great sword', '', Infinity),
  'what stays': (one) => one.from,

  'a beast walks': (one, { last }) => last(['an order collects white stones', 'white stones are sold'], one.land),
  'people fight a beast': (one, { last }) => last('a beast walks', one.beast, 10),
  'a beast goes back': (one, { last }) => last('a beast walks', one.beast, 10),
  'an order without a home': (one, { last }) => last('a beast walks', one.place, 1),
  'new soil': (one, { last }) => last('the Tremor walks', '', Infinity),
  'the Tremor walks': () => 'chance',

  'the low price ends': (one, { last, seat }) => (one.how === 'a war' ? last('attack', one.other, 1) : one.how === 'a new ruler' ? seat(one.land, 3) : last('a low price', '', Infinity)),
  'a new market': (one, { last }) => last('a low price', ''),
  'the mine is free': (one, { last }) => last('a town takes the mine', '', Infinity),
  'the coin is good again': (one, { last }) => last('the thin coins', '', Infinity),
  'a town takes the mine': (one, { last }) => last('the thin coins', ''),
  'two houses marry': (one, { last }) => last('two houses fight', one.land),
  'a house is ruined': (one, { last }) => last('two houses fight', one.land),
  'two houses are ruined': (one, { last }) => last('two houses fight', one.land),

  'a new custom': (one, { last }) => ({
    'the children divide the land': () => last('a realm breaks at a death', one.land, 1),
    'the village chooses its leader': () => last('hunger', one.land, 1),
    elections: () => last('rising', one.land, 1),
    'long spears in close rows': () => last(['rising', 'an order takes a town', 'a realm grows'], one.land, 1),
    'siege towers': () => last('a realm grows', one.land, 1),
    'armies that fight all year': () => last('a crown', one.land),
    'knights without affinity': () => last('an order takes a town', one.land, Infinity),
  })[one.custom]?.(),
  'the old custom comes back': (one, { last }) => last('a new custom', one.custom, Infinity),
  'most towns have the new custom': (one, { last }) => last('a new custom', one.custom, Infinity),
  'the slave hunts come back': (one, { last }) => last('hunger', 'Varagne', 1),
  'somebody makes one thing': (one, { last }) => last(['hunger', 'a great sickness', 'the Tremor walks'], one.land, 2),

  'a monk speaks against a ruler': (one, { last }) => last('hunger', one.land, 3),
  'the believers rule no longer': (one, { last }) => last('a monk speaks against a ruler', one.land, Infinity),
  'the walk to the giant': (one, { last }) => (one.why === 'the sickness' ? last('a great sickness', one.region, 1) : last('hunger', one.region, 1)),
  'the anger is over': (one, { last }) => last('the walk to the giant', '', Infinity),
  'a disaster is a judgement': (one, { last }) => (one.tremor ? last('the Tremor walks', '', 1) : 'chance'),
  'a faith arrives': (one, { last }) => last('hunger', one.land, 3),
  'a new faith': (one, { last }) => last(['a beast walks', 'people fight a beast'], one.place, 1),
  'the end of a new faith': (one, { last }) => last('a new faith', one.faith, Infinity),

  'a sickness in a town': () => 'chance',
  'a great sickness': (one, { last }) => (one.brought ? last('the walk to the giant', '', 0) : 'chance'),
  'life after the disaster': (one, { last }) => (one.why === 'the lava' ? last('the Tremor walks', '') : last(one.why === 'the hunger' ? 'hunger' : 'a great sickness', one.region)),
  'a town walks away': (one, { last }) => (one.why === 'the lava' ? last('the Tremor walks', '') : last('hunger', one.other, 0)),
  'strangers stay one winter': (one, { last }) => last('hunger', one.other, 0),
  'a village under lava': (one, { last }) => last('the heat hunters are killed', one.land, Infinity),
  'the heat hunters are killed': (one, { last }) => last(HARVEST, one.region, 1),
  'a camp becomes a town': (one, { last }) => last('brigands move in', one.land, Infinity),
  'a war kills the water': (one, { last }) => last('attack', one.land, 0),

  'hunters come to the road': (one, { last }) => last(HARVEST, one.region, 1),
  'too many Pascol': (one, { last }) => last('hunters come to the road', one.land, Infinity),

  'a murder comes out': (one, { last }) => last('a murder', one.land),
  'a peace at Selmarc': (one, { fought }) => fought(one.land, one.other),
  'a trap at the peace meeting': (one, { fought }) => fought(one.land, one.other),
  'a company leaves': (one, { last }) => last('a new custom', 'armies that fight all year', Infinity),
  'soldiers take over': (one, { last }) => last('a new custom', 'armies that fight all year', Infinity),
  'soldiers leave': (one, { last }) => last('a new custom', 'armies that fight all year', Infinity),
  'a threat': (one, { last }) => ({ murder: () => last('a murder', one.land, Infinity), paid: () => last('a paid murder', one.land, Infinity) })[one.about]?.(),
  'a paid murder': (one, { against, killed }) => (one.of ? killed(one.before) : against(one.land, one.other)),
  'a paid murder comes out': (one, { last }) => last('a paid murder', one.land, Infinity),
  'a secret is sold': (one, { last }) => ({ murder: () => last('a murder', one.land, Infinity), paid: () => last('a paid murder', one.land, Infinity) })[one.about]?.(),
  'a new mill or ditch': (one, { last }) => last('hunger', one.land, 1),
  'a statue': (one, { fought }) => fought(one.land, one.other),
  'somebody gives everything away': (one, { last }) => last('hunger', one.land, 1),
  'a farmer escapes the mines': (one, { last }) => last('prisoners go to the mines', one.land, 1),
  'the court finds out': (one, { last }) => last('an old ruler', one.land, Infinity),
  'a held town rises': (one, { last }) => last('a realm grows', one.other, 0),
  'a small quarrel': (one, { against }) => against(one.other, one.to),
  'under protection': (one, { last }) => (one.how === 'asks' ? last('attack', one.land, 5) : undefined),
  'a town leaves its protector': (one, { last, against }) => (one.why === 'gone' ? last(WARS, one.other, 1) : against(one.land, one.other)),
  'a town refuses': (one, { last }) => last('under protection', one.way, Infinity),
  'a helper stays': (one, { last }) => last(['brigands rob villages', 'raid'], one.land, 0),
  'a peace with one hard sentence': (one, { fought }) => fought(one.land, one.other),
  'the old peace is read again': (one, { last }) => last('a peace with one hard sentence', one.land, Infinity),
  'the peace comes too late': (one, { fought }) => fought(one.land, one.other),
  'an old wound opens': (one) => one.cause,
  'somebody says no': (one, { last, against, fought, killed }) => ({ 'the wine': () => fought(one.land, one.other), 'a murder': () => (one.of ? killed(one.with) : against(one.land, one.other)), 'the other side': () => last(WARS, one.other, 0) })[one.about](),
  'a lie comes out': (one, { last }) => last('a lie sets two towns against each other', one.land, Infinity),
  'a gate opens from inside': (one, { fought }) => fought(one.land, one.other),

  'a crowd without weapons': (one, { last }) => last('hunger', one.land, 0),
  'the villages follow': (one, { last }) => last('rising', one.land, 0),
  'a dead leader': (one, { last }) => last(['rising', 'a crowd without weapons'], one.land, Infinity),
  'the new rulers become hard': (one, { last }) => last(['rising', 'a crowd without weapons'], one.land, Infinity),
  'somebody is blamed': (one, { last }) => (one.why === 'the sickness' ? last('a great sickness', one.region, 1) : one.why === 'the hunger' ? last('hunger', one.land, 0) : last('attack', one.land, 0)),

  'a lord again': (one, { last }) => last(['a town without a lord', 'a seat is given away'], one.land, Infinity),
  'a realm breaks': (one, { seat }) => seat(one.land, 1),
  'somebody comes back': (one, { person }) => person(one.who, Infinity),
  'the regent does not leave': (one, { last }) => last('a child follows', one.land, Infinity),
  'one ruler for two': follows,
  'a child follows': follows,
  'the heir follows': follows,
  'heirs fight': follows,
  'a town without a lord': follows,
  'the family ends': follows,
  'the bearers duel': follows,
  'they choose': follows,
  'the best fighter leads': follows,
  'the leader names': follows,
};

const FIELDS = ['land', 'other', 'to', 'who', 'place', 'from', 'beast', 'sword', 'custom', 'faith', 'region', 'blamed', 'road', 'name', 'towns', 'lords', 'members', 'roads'];
const pair = (one, two) => [one, two].sort().join('|');
// A quarrel or a friendship that nothing fed for so many years moves nobody.
const FORGOTTEN = 30;

function reader(food, year) {
  const { memory } = food;
  const newest = (keys, years) => keys.map((key) => memory[key]).filter((found) => found && year - found[1] <= years).sort((one, two) => two[0] - one[0])[0]?.[0];
  return {
    last: (kinds, name = '', years = 60) => (name === undefined ? undefined : newest([kinds].flat().map((what) => `${what}|${name}`), years)),
    against: (one, two) => newest([`against|${pair(one, two)}`], FORGOTTEN),
    friends: (one, two) => newest([`friends|${pair(one, two)}`], FORGOTTEN),
    fought: (one, two) => newest([`fought|${pair(one, two)}`], FORGOTTEN),
    seat: (town, years) => newest([`seat|${town}`], years),
    person: (id, years) => newest([`person|${id}`], years),
    killed: (id) => newest([`killed|${id}`], Infinity),
    region: (town) => food.lands.find(({ name }) => name === town)?.region,
  };
}

// Only the ruler and the person who said no know what should have happened.
const HIDDEN = ['somebody says no'];

function remember(food, event) {
  const { memory } = food, { id, year, what } = event, found = [id, year];
  const names = FIELDS.flatMap((field) => event[field] ?? []).filter((name) => typeof name === 'string' && name);
  for (const name of ['', ...names]) memory[`${what}|${name}`] = found;
  const parties = names.filter((name) => !/^\d+$/.test(name));
  const how = FRIENDLY.includes(what) || event.signs ? 'friends' : 'against';
  if (!HIDDEN.includes(what)) for (const [i, one] of parties.entries()) for (const two of parties.slice(i + 1)) {
    memory[`${how}|${pair(one, two)}`] = found;
    if (WARS.includes(what)) memory[`fought|${pair(one, two)}`] = found;
  }
  if (event.title) memory[`seat|${event.land}`] = found;
  if (event.bandits > 0) memory[`bandits|${event.region ?? 'Tranelle'}`] = found;
  for (const person of LOSES[what]?.(event) ?? []) if (person) memory[`person|${person}`] = found;
  for (const killer of KILLS[what]?.(event) ?? []) if (killer) memory[`killed|${killer}`] = found;
}

// Rule: century 7.
export function numbered(food, event, place) {
  const cause = CAUSES[event.what]?.(event, reader(food, event.year));
  const made = { id: event.year * 100000 + event.half * 10000 + place, ...event, ...(cause ? { cause } : {}) };
  remember(food, made);
  return made;
}
