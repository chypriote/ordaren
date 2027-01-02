// Tells what happens in a hundred years, year by year: hunger, wars for grain, the people who rule, and the orders of knights.
//
//   node world/scripts/century/century.mjs       a hundred years
//   node world/scripts/century/century.mjs 40    the same, from another seed
//   node world/scripts/century/century.mjs 40 lean    with a preset from base/rules/presets.csv
//   node world/scripts/century/century.mjs 40 lean heroes    also with heroes
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { chance } from '../shared/chance.mjs';
import { firstFood, harvest } from '../food/food.mjs';
import { atTheMere } from '../food/price.mjs';
import { fullName } from '../people/people.mjs';
import { isCity } from '../people/rulers.mjs';
import { TROUBLES_TOLD } from '../troubles/troubles.mjs';
import { HEROES_TOLD, withHeroes } from '../heroes/heroes.mjs';
import { withPreset } from './presets.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const YEARS = 100, FIRST_YEAR = 1041;
// Rule: century 3.
const round = (n) => (n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 100) * 100).toLocaleString('en');
const NAMED = 6;
const list = (names) => (names.length < 2 ? names.join('') : names.length > 2 * NAMED ? `${names.slice(0, NAMED).join(', ')} and many other towns` : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const WHERE = { Tranelle: 'around the Mere', Varagne: 'in Varagne', Neresol: 'in Neresol', Medrenne: 'in Medrenne', 'the crevices': 'in the crevices' };
const most = (hungers, what) => Object.entries(Object.groupBy(hungers, (one) => one[what])).map(([name, all]) => [name, sum(all, ({ dead, leave }) => dead + leave)]).sort((one, two) => two[1] - one[1])[0]?.[0];
const ruled = ({ ruler, land }) => (ruler ? `${ruler}, who rules ${land},` : `The council of ${land}`);

function hungerAsText(region, events) {
  const all = events.filter((one) => one.what === 'hunger' && one.region === region);
  const hard = [...new Set(all.filter(({ miss }) => miss > 0.1).map(({ land }) => land))];
  if (!hard.length) return '';
  const lines = [`Hunger ${WHERE[region]}${region === 'the crevices' ? '' : `, most of all in ${list(hard.slice(0, 4))}`}. Why: ${most(all, 'why')}.`];
  const to = most(all.filter((one) => one.to && !hard.includes(one.to)), 'to');
  const [dead, leave] = [sum(all, (one) => one.dead), sum(all, (one) => one.leave)];
  lines.push(`${round(dead)} people die${leave ? `, and ${round(leave)} leave${to ? `, most of them for ${to}` : ''}` : ', because no near land has food'}.`);
  const answers = (what) => events.filter((one) => one.what === what && hard.includes(one.to));
  const [helps] = answers('shares').sort((one, two) => two.tons - one.tons);
  if (helps?.tons >= 50) lines.push(`${ruled(helps)} sends ${round(helps.tons)} tons of grain to ${helps.to}.`);
  const keeps = answers('keeps').find(({ land }) => land !== helps?.land);
  if (keeps) lines.push(`${ruled(keeps)} has full stores, and sends nothing to ${keeps.to}.`);
  return lines.join(' ');
}

const newRuler = ({ by, names, land }) => ({
  heir: `${names.who}, the next in the family, promises full stores and may follow.`,
  rebel: `${names.who}, who led them, rules ${land} now.`,
  election: `The city elects ${names.who}.`,
})[by];
const loses = (end, name) => (end === 'dies' ? `${name} dies.` : `${name} flees to Mirova, and wants to come back.`);
// "count of Valmor", "keeper of the gate of Solvano"
const seatName = (title) => title.replace(/^Keeps/, 'keeper of').replace(/^Rules /, 'ruler of ').replace(/^One of.*/, 'one of the ruling families').replace(/^(Head|Leader|Mayor|Main)/, (word) => word.toLowerCase());
const isLord = ({ title }) => /^(emperor|king|duke|count|lord)\b/.test(title);
const goodsName = (good) => good.replaceAll('_', ' ');
const isGreat = ({ title }) => /^(emperor|king|duke|count|lord|Rules|Keeps the|Leader of|Head of)\b/.test(title);

// What the chronicle tells about the people with a name. The rest happens too, but it stays small.
const PEOPLE = {
  'the government changes': (one) => `In ${one.land}, ${{ 'first child': 'one family keeps the seat from now on', council: 'the heads of the houses rule together from now on', 'the heads choose': 'the heads of the houses choose the ruler from now on', election: 'the people vote from now on', 'the oldest': 'the oldest of the family follows from now on', 'first daughter': 'one family keeps the seat from now on', 'the town chooses': 'the town lives without a lord, and chooses a speaker' }[one.how]}.`,
  'a lord names a mayor': (one) => `${one.other} holds ${one.land}, and names ${one.names.who} mayor. ${{ dies: `${one.names.before} is executed${one.heirs ? ', and so are the grown heirs' : ''}.`, flees: `${one.names.before} flees to ${one.to ?? 'Mirova'}.` }[one.end] ?? `${one.names.before} goes home.`}`,
  'a mayor is driven out': (one) => `${one.land} drives out ${one.names.before}, the mayor of ${one.other}. ${one.back ? `${one.names.who} of the old family has the seat again.` : `${one.names.who} rules now.`}`,
  'heirs fight': (one) => isGreat(one) && `${one.names.before}, ${seatName(one.title)}, is dead. ${one.names[one.who === one.heir ? 'who' : 'loser']} is the heir, but ${one.names[one.who === one.heir ? 'loser' : 'who']} wants the seat too. ${one.byDuel ? 'A duel decides it' : 'They fight for it at night'}, and ${one.names.who} wins. ${loses(one.end, one.names.loser)}`,
  'a head fights': (one) => isGreat(one) && `${one.names.loser} and ${one.names.who}, heads of houses of ${one.land}, both want the seat. ${one.byDuel ? 'A duel decides it' : 'They fight for it at night'}, and ${one.names.who} wins. ${loses(one.end, one.names.loser)}`,
  'a child follows': (one) => /^(emperor|king|duke)\b/.test(one.title) && `${one.names.before}, ${seatName(one.title)}, is dead. ${one.names.who} is still a child, so ${one.names.regent} rules until the child is grown up.`,
  'the regent does not leave': (one) => isGreat(one) && `${one.names.child} is grown up, but ${one.names.regent}, who decided in ${one.land} for the child, does not leave. ${one.byDuel ? 'They fight a duel' : 'They fight in the house'}, and ${one.names.who} wins. ${loses(one.end, one.names.loser)}`,
  'the family ends': (one) => isLord(one) && `${one.names.before}, ${seatName(one.title)}, is dead, and nobody of the family is left. ${one.names.who}, the strongest knight of the court, takes the seat.`,
  'one ruler for two': (one) => `${one.names.who} rules ${one.other}, and now also inherits ${one.land}.`,
  'somebody comes back': (one) => isGreat(one) && (one.won || one.end === 'dies') && `${one.names.who}, whose family lost ${one.land} ${one.years > 1 ? `${one.years} years` : 'a year'} ago, comes back with ${one.helper ? `the fighters of ${one.helper}` : 'foreign fighters'}. ${one.won ? `${one.names.who} takes the seat. ${loses(one.end, one.names.holds)}` : `Nobody opens the gate, and ${one.names.who} dies.`}`,
  'a marriage': (one) => one.promised === 'love' ? `${one.names.who} of ${one.land} and ${one.names.with} of ${one.other} marry, after years of secret love. The old quarrel becomes smaller.` : one.promised ? `${one.names.who} of ${one.land} marries ${one.names.with} of ${one.other}, as they agreed before.` : one.peace > 1 && one.hate >= 4 && `${one.names.who} of ${one.land} marries ${one.names.with} of ${one.other}, to end the old quarrel.`,
  'a birth comes out': (one) => ({
    'wants the seat': `${one.names.who} learns who the real father is: ${one.names.real} of ${one.other}. Now ${one.names.who} wants the seat there.`,
    'rules on': `Everybody in ${one.land} hears that ${one.names.who} is not the child of the ruler before. ${one.names.who} rules on, but many people do not believe in this ruler anymore.`,
    accepted: `Everybody in ${one.land} hears that ${one.names.who} has another father${one.other ? `, ${one.names.real} of ${one.other}` : ''}. ${one.names.holds} accepts it.`,
    'thrown out': `Everybody in ${one.land} hears that ${one.names.who} has another father${one.other ? `, ${one.names.real} of ${one.other}` : ''}. ${one.names.holds} drives ${one.names.who} out.`,
    silence: `A servant in ${one.land} says that ${one.names.who} has another father. ${one.names.holds} has the servant killed, and nobody says it again.`,
  })[one.end],
  'a murder': (one) => `${one.names.before}, ${seatName(one.title)}, is dead. In truth, ${one.names.who} did it for the seat. ${one.blamed ? `But everybody says that it was ${one.blamed}, the old enemy.` : 'But everybody says that it was a sickness.'}`,
  'a murder comes out': (one) => (one.truth
    ? `${one.land} learns that ${one.truth} ordered the murder ${one.years} years ago, not ${one.blamed}.${one.falls ? ` The mayor loses the seat, and the city elects ${one.names.next}.` : ''}`
    : `${one.land} learns that ${one.names.who} killed ${one.victim} ${one.years > 1 ? `${one.years} years` : 'a year'} ago${one.blamed ? `, and not somebody from ${one.blamed}` : ''}. ${one.falls ? `${one.names.who} loses the seat and flees.` : 'Nobody dares to do anything.'}`),
  'a lost heir': (one) => `Somebody comes to ${one.land} and says: I am ${one.names.who}, the lost heir. ${one.isReal ? 'It is true' : 'It is a lie'}, and only a few people know it. ${{ wins: `The people open the gate, and ${one.names.holds} flees.`, hangs: `${one.names.holds} lets the person hang.`, neighbor: `${one.other} takes the person in, because such a guest is useful.` }[one.end]}`,
  'an old ruler': (one) => `${one.names.holds}, ${seatName(one.title)}, is old and cannot think clearly anymore. In truth, ${one.job} decides, and nobody says it aloud.`,
  'the court finds out': (one) => `The court of ${one.land} says aloud that ${one.job} has ruled for ${one.names.before}, ${one.well ? 'and not badly' : 'and badly'}. ${one.names.who} takes the seat.`,
  'a seat is given away': (one) => `${one.names.before}, ${seatName(one.title)}, has no child and gives the seat to the town. The people choose ${one.names.who} to speak for them.`,
  'a town without a lord': (one) => `${one.names.before}, ${seatName(one.title)}, is dead, and nobody of the family is left. ${one.land} wants to live without a lord, and chooses ${one.names.who} to speak for it.`,
  'a lord again': (one) => `After ${one.years > 1 ? `${one.years} years` : 'a year'} without a lord, ${one.land} asks ${one.names.who} to be one.`,
  'younger children take land': (one) => `${one.many} younger children of lords, who get no land at home, go south together with ${one.names.who} of ${one.land}. ${one.won ? `They burn a village, take its land, and call it ${one.other}.` : 'Nobody lets them stay, and most of them die.'}`,
  'a realm breaks': (one) => `${one.names.holds} inherits ${one.land}, but ${one.other} does not want the same ruler again. ${one.names.who} takes the seat there.`,
  'letters become a peace': (one) => `${one.names.who} rules ${one.land} now. For years, ${one.names.who} and ${one.names.with} of ${one.other} wrote letters about a peace in secret. Now it comes.`,
  'the bearers duel': (one) => one.dead.length > 0 && `${one.names.before}, who led ${one.land}, is dead. The best knights duel for the seat, and one of them dies. ${one.names.who} leads the order now.`,
  'an election': (one) => one.close && one.again === false && `${one.names.who} becomes the mayor of ${one.land}, with only a few more votes.`,
};
const YEARS_AGO = (years) => (years > 1 ? `${years} years ago` : 'a year ago');
const HEART = {
  'love against the family': (one) => `${from(one.names.who, one.land)} and ${from(one.names.with, one.other)} love each other, against the old quarrel of the two families. ${{
    marry: `${one.names.holds} lets them marry, and the quarrel becomes smaller.`,
    'run away': 'In one night, both are gone. They live in Mirova without a name, and each family blames the other one.',
    apart: `${one.names.holds} finds the letters and takes them apart. They never forget it.`,
  }[one.end]}`,
  'a marriage ends': (one) => (one.why === 'no child'
    ? `After many years without a child, ${one.names.with}, who rules ${one.land}, sends ${one.names.who} home to ${one.other}. The family there does not forget it.`
    : `${one.land} and ${one.other} hate each other again. ${one.names.who}, who came from ${one.other} for the marriage with ${one.names.with}, goes home, and the children stay.`),
  'two rulers become friends': (one) => `${from(one.names.who, one.land)} and ${from(one.names.with, one.other)} become friends. They visit each other each year, and their towns help each other sooner now.`,
  'two houses promise their children': (one) => `${one.land} and ${one.other} are tired of their quarrel. They promise that ${one.names.who} and ${one.names.with}, who are still children, will marry.`,
  'a promise is broken': (one) => `${from(one.names.who, one.land)} should marry ${from(one.names.with, one.other)}, as the families promised ${YEARS_AGO(one.years)}. But ${one.names.holds} has a better offer and breaks the promise. ${one.other} hates ${one.land} more than before.`,
  'a child of the dead': (one) => `${one.names.who} is still a child, and ${one.names.holds}, who killed ${one.of}, rules ${one.land}. ${one.stays ? `${one.names.holds} takes the child into the own house.` : `${one.names.holds} sends the child away. ${one.names.who} grows up in Mirova and hears one sentence each day: that is our house.`}`,
  revenge: (one) => `${from(one.names.holds, one.land)} killed ${one.of} ${YEARS_AGO(one.years)}. ${one.names.who}, who never forgot it, ${one.open ? 'asks for a duel' : 'comes at night'}. ${{
    kills: `${one.names.holds} dies.${one.deaths > 2 ? ' The children of both families have hated each other since they were small.' : ''}`,
    dies: `But ${one.names.who} dies there.`,
    caught: `The guards are awake, and ${one.names.who} escapes to Mirova.`,
  }[one.end]}`,
  'a ruler wants revenge': (one) => `${one.names.who} rules ${one.other}, and has not forgotten that ${from(one.names.holds, one.land)} killed ${one.of}. ${one.other} starts to count its fighters.`,
  'somebody forgives': (one) => `${from(one.names.holds, one.land)} killed ${one.of} ${YEARS_AGO(one.years)}. ${one.names.who}${one.soft ? ', who grew up in this house,' : ''} comes to the hall and says in front of everybody: it ends with me.`,
};
// "Luctarond takes a guard house on Ducashon"
const onRoad = ({ road, house }) => (house ? 'the guard house where Sarshon and Pashon Shon meet' : road);
// Small fights at the guard houses happen all the time. The chronicle tells only of the busy roads.
const BUSY = 15000;
const ORDERS = {
  'an order takes a road': (one) => one.won && (one.house || one.brings > BUSY) && `${one.empty ? `Nobody guards a part of ${one.road} anymore, so ${one.land} puts knights there and takes the toll.` : `${one.land} takes ${one.house ? onRoad(one) : `a stretch of ${one.road}`} from ${one.other}, and its part of the toll. ${one.duel ? `Two knights decide it: ${one.names.who} beats ${one.names.with}.` : 'It is a small fight, and both orders say that there was none.'}`}`,
  'two orders fight': (one) => `${one.land} and ${one.other} fight in the open. ${round(one.dead[one.land] + one.dead[one.other])} knights and soldiers die. ${one.winner} wins${one.road ? `, takes ${one.house ? onRoad(one) : `guard houses on ${one.road}`},` : ''} and carries home the white stones of ${one.beaten}. Few caravans go through the crevices in this year.`,
  'an order takes a town': (one) => (one.city ? `${one.land} sends its knights and soldiers against ${one.other}, a city that feeds the world. ${one.won ? `${one.opens ? 'One of the great families opens the gate at night' : `${round(one.dead[one.land] + one.dead[one.other])} people die at the wall`}, and an order rules a farm city. All others are afraid for their grain.` : `The city holds, and ${round(one.dead[one.land] + one.dead[one.other])} people die. The other farm cities do not forget it.`}` : one.won && `The knights of ${one.land} take ${one.other}, ${one.km > 200 ? 'far from' : 'near'} their nearest house. ${one.opens ? 'The town opens the gate, because it is tired of bandits.' : `${round(one.dead[one.land] + one.dead[one.other])} people die.`}${one.first ? ' For the first time, an order rules a town of others.' : ''}`),
  'towns are free again': (one) => (one.together ? `The lords and the other orders stand together against ${one.land}, because it holds ${one.city ? 'a city that feeds them all' : 'too many towns'}. ${list(one.towns)} ${one.towns.length > 1 ? 'are' : 'is'} free again.` : `${list(one.towns)} ${one.towns.length > 1 ? 'throw' : 'throws'} the ${one.realm ? `soldiers of ${one.realm}` : `knights of ${one.land}`} out.`),
  'a new way': (one) => (one.fails ? `${one.land} looks for a new way from ${one.from} through the crevices to ${one.to}. The ground takes the diggers, and the coins are gone.` : `${one.land} opens a new way from ${one.from} through the crevices to ${one.to}. It is safe, and the toll is low, so caravans leave ${one.road}${one.other ? `, and ${one.other} gets less` : ''}.`),
  'an order breaks a road': (one) => `A bridge on ${one.road} falls into the crevices at night. ${one.seen ? `A trader saw knights of ${one.land} there.` : 'Everybody says that the ground did it.'} The caravans take other roads for ${one.years} years, and ${one.other} gets no toll there.`,
  'a company starts': (one) => `${one.names.who} gathers ${round(one.many)} ${{ 'unpaid soldiers': 'soldiers without pay', 'a band': 'fighters of a band', 'a captain': 'bandits', knights: 'fighters, knights among them,' }[one.why]} near ${one.land}. They are the company ${one.company} now.`,
  'a company robs': (one) => `The company ${one.company} robs ${one.land}${one.metal ? ', also its carts of metal' : ''}.`,
  'a town hires a company': (one) => `${one.land} pays the company ${one.company} to stay and protect the region.`,
  'two companies fight': (one) => `The company ${one.company} fights the company ${one.other} near ${one.land}, and ${one.won ? 'wins' : 'loses'}.`,
  'a company takes a town': (one) => `${one.land} paid the company ${one.company}, and now its captain ${one.names.who} takes the seat from ${one.names.holds}.`,
  'a company moves': (one) => `The company ${one.company} leaves ${one.other}, and camps near ${one.land}.`,
  'a company ends': (one) => `The company ${one.company} near ${one.land} is too small, and its people go their own ways.`,
  'a clan robs metal carts': (one) => `The ${one.other} rob the metal carts of ${one.land}, because their wells need hard metal.`,
  'foot soldiers': (one) => `${one.land} gives spears to ${round(one.many)} people without affinity, and calls them soldiers of the order.${one.against ? ` ${one.against} says that this is the end of what a knight is.` : ''}`,
  'the tradition is broken': (one) => `${one.names.who}, who leads ${one.land}, takes more than two new knights at each dark noon.`,
  'a stranger joins': (one) => `${one.names.who}, ${one.people === 'Olmiri' ? 'an Olmiri' : 'a Sorenai'}, wakes a sword at the dark noon, and ${one.land} has too few knights to say no. ${one.stays ? 'The order holds together, and others come after this one.' : 'Many knights leave the order on the next day.'}`,
  'knights leave': (one) => {
    const why = { 'no pay': `${one.land} cannot pay its knights`, 'passed over': `Another knight of ${one.land} gets a sword, and ${one.names.who} does not`, 'the order is dead': `The order ${one.land} is no more`, 'a dead sword': `The knights of ${one.land} learn that ${one.sword} has been dead for a long time, and that their leaders knew it`, 'a broken road': `The knights of ${one.land} learn that the ground did not break ${one.road}. Their own order did it, against ${one.other}`, 'paid bandits': `The knights of ${one.land} learn that their order pays bandits to attack the caravans of ${one.other}` }[one.why];
    const many = one.leave > 1;
    const who = many ? `${one.names.who} and ${one.leave < 10 ? 'a few' : round(one.leave)} others` : one.names.who;
    const s = many ? '' : 's';
    const where = { order: `join${s} ${one.into}`, town: `go${many ? '' : 'es'} to ${one.into}, where ${one.names.who} leads the soldiers`, company: one.made ? `start${s} a new company` : `join${s} the company ${one.into}`, bandits: `join${s} the bandits` }[one.goes];
    return `${why}. ${who} ${where}.${one.takes ? ` ${one.names.who} takes a ${one.takes} sword along.` : ''}`;
  },
  'a lost sword is taken': (one) => `A great sword of ${one.other} lies at ${one.place}. Everybody who hears of it comes at once, and ${one.names.who} of ${one.land} is there first.`,
  'a lost sword dies': (one) => `The great sword of ${one.land} at ${one.place} was out of reach for too long. It is dead.`,
  'a hunt': (one) => (one.won === false && one.dead === undefined ? `Knights of ${one.land} come for ${one.names.who}, and cannot get near.` : `${one.names.with} of ${one.land} hunts ${one.names.who}. ${one.won ? `${one.names.who} ${one.dead ? 'dies' : 'gives up'}${one.sword ? `, and the sword goes back to ${one.land}` : ''}.` : `${one.names.who} wins${one.dead ? `, and ${one.names.with} dies` : ''}.`}`),
  'an order breaks': (one) => `${list(one.places)} ${one.places.length > 1 ? 'do' : 'does'} not obey ${list(one.homes)} anymore. ${one.names.who} starts a new order there, ${one.name}, with knights of ${list(one.from)}.${one.early ? ' A letter was found, so they had to start too early, with few people.' : ''}`,
  'a war between brothers': (one) => `${one.land} sends its knights to ${one.place}, against ${one.other}. ${one.won ? `${one.other} loses, and is gone.` : `${one.far ? `The way is long, and ${one.land} loses` : `${one.land} loses`}. ${one.other} stays.`}`,
  'a plot is found': (one) => `${one.names.holds}, who leads ${one.land}, reads a letter from ${list(one.places)}: ${one.names.who} wants to start an own order. ${one.names.holds} does nothing, and lets ${one.names.who} know it. For years, the friends ask who talked.`,
  'an order is taken in': (one) => `${one.names.who} of ${one.other} asked ${one.land} in secret letters to take in the last ${round(one.knights)} knights. Now ${one.land} does it, and ${one.other} is gone.`,
  'an order dies': (one) => `The last knights of ${one.land} close the gate of ${one.place}. ${{ teach: 'They go to the schools and teach children.', sell: 'They sell their swords, also the living ones.', leave: 'Each of them goes another way.' }[one.how]} The stronghold stands empty.`,
  'the orders make a league': (one) => `${list(one.members)} make a league, and raise all tolls on the same day, because ${one.other} wants to tell them what to do. ${one.names.who} of ${one.land} speaks for all of them. Bread at the Mere gets dear.`,
  'the lords unite': (one) => `${list(one.lords)} send their people to ${one.place}, against ${one.realm ?? 'the league of the orders'}. ${round(one.dead)} people die there. ${one.won ? 'The orders lose, and the tolls fall.' : 'The orders win.'}`,
  'the knights found a realm': (one) => `${one.wars ? 'After the won war, the' : 'The'} knights of ${list(one.members)} do not want to go back to their old halls. They found a realm of their own around ${one.place}, and call it ${one.realm}. ${one.names.who} rules it, and gives spears to ${round(one.many)} farmers.`,
  'the realm of the knights attacks': (one) => (one.won || one.first) && `${one.land} ${one.first ? 'wants land and bread of its own, and ' : ''}attacks ${one.other}. ${round(one.dead)} people die. ${one.won ? `${one.other} belongs to ${one.land} now.` : `${one.other} holds.`}`,
  'the league ends': (one) => `${one.realm ?? 'The league of the orders'} ends after ${one.years > 1 ? `${one.years} years` : 'a year'}. ${{ beaten: 'Each order goes home, with fewer knights.', 'a quarrel': `The orders cannot agree who ${one.realm ? 'rules' : 'leads'}.${one.towns.length ? ` ${list(one.towns)} ${one.towns.length > 1 ? 'are' : 'is'} free again.` : ''}`, 'a promise': 'The lords promise to leave the roads to the orders, and the tolls fall again.' }[one.how]}`,
  'a ruler takes a pass': (one) => `${one.names.who}, who rules ${list(one.towns)}, does not want knights in the passes anymore, and sends the army against ${list(one.orders)}. ${round(one.dead)} people die. ${one.won ? `Now soldiers of ${one.land} stand on ${one.road} and take a small toll.${one.closed ? ` All orders close their other roads against ${one.land}.` : ''}` : 'The knights stay.'}`,
  'the pass is free': (one) => `${{ dead: `${one.ruler} is dead, and the soldiers leave`, fled: `${one.ruler} has fled, and the soldiers leave`, coins: `The soldiers of ${one.ruler} get no pay anymore, and leave` }[one.why]} ${list(one.roads)}. Nobody guards ${one.roads.length > 1 ? 'these roads' : 'it'} now.`,
  'brigands attack a road': (one) => (one.won ? `${round(one.many)} brigands take a stretch of ${one.road}${one.land ? ` from ${one.land}` : ''}, and the toll there.` : `${round(one.many)} brigands attack ${one.land} on ${one.road}, and the knights hold the stretch.`),
  'an order frees a road': (one) => (one.won ? `Knights of ${one.land} drive the brigands from a stretch of ${one.road}, and take the toll there again.` : `Knights of ${one.land} fight the brigands on ${one.road}, and the brigands stay.`),
  'brigands move in': (one) => `The gate of ${one.land} is open, and nobody lives there. ${one.names.who} moves in with ${round(one.many)} brigands, the company ${one.company}.${one.judged ? ` Years ago, this person stood before a judge in ${one.judged}.` : ''}`,
  'brigands rob villages': (one) => one.won && `The brigands of ${one.place} rob the villages of ${one.land}${one.raids > 1 ? ' again' : ''}, and ${one.tons < 10 ? 'find little' : `carry ${round(one.tons)} tons of grain away`}.`,
  'an order hunts brigands': (one) => (one.won ? `Knights of ${one.land} drive the brigands out of ${one.place}, after ${one.years} years. ${one.keeps ? `Some of them stay there, so ${one.land} has one more stronghold.` : 'Then they go home, and the stronghold is empty again.'}` : `Knights of ${one.land} go to ${one.place} to drive the brigands out. The walls are too good, and they come home with fewer people.`),
  'brigands attack a town': (one) => (one.won ? `${one.names.who} leads the brigands of ${one.place} to ${one.land}. ${one.opens ? 'Somebody opens the gate for them at night.' : `${round(one.dead)} people die at the wall.`} ${one.names.before} ${one.end}, and a brigand rules ${one.land}. The children of this family will not like questions about it.` : `${one.names.who} wants to be a lord, and leads the brigands of ${one.place} against ${one.land}. The town holds, and ${round(one.dead)} people die.${one.falls ? ` ${one.names.who} is one of them.` : ''}`),
  'the watch begins again': (one) => `${one.many} knights leave ${one.land}, because ${one.why}. With ${one.names.who}, they go to the empty towers in the south and begin the watch again. No caravan goes there, and they take no toll. People laugh.`,
  'the watch grows': (one) => `${one.names.who} has ${one.many} knights in the towers in the south now. Nobody laughs anymore, and people call them an order.`,
  'the watch ends': (one) => one.years > 8 && `After ${one.years} years, the last knight of the watch leaves the towers in the south.`,
  'false knights': (one) => `People in old armor take the toll in the name of ${one.land}. ${{ hunted: 'The true knights hunt them.', 'taken in': `${one.land} finds out that they guard the road better than its own knights, and takes them in.`, rob: 'They rob the villages, and nobody there opens the door to a knight anymore.' }[one.end]}`,
  'the council takes the seat': (one) => `After the lost war, the oldest knights of ${one.land} close the hall for ${one.names.before}. ${one.names.who} leads the order now.`,
  'all roads close': (one) => `${one.names.who} of ${one.land} wants a part of all tolls. All orders close their roads against ${one.land}. They did this last time against the kings of Estevarre.`,
  'the roads open again': (one) => `The roads to ${one.land} open again after ${one.years > 1 ? `${one.years} years` : 'a year'}. ${{ 'gives in': `${one.names.who} gives in, and gets nothing.`, 'one opens': `${one.other} let caravans through at night for money, so the others could not go on.`, 'a new ruler': 'The new ruler does not want the toll.' }[one.how]}`,
  'the bridge of Foscar': (one) => (one.falls ? `The stone bridge of Foscar falls into the Sarn. The count of Vassarn paid a mason to make it weak, and soon everybody says it. Now his boats can go on, and the caravans must wait.` : `A mason in Foscar says that ${one.names.who}, the count of Vassarn, paid for weak stones in the bridge. It still stands.`),
  'the slave hunts': (one) => (one.rules ? `${one.names.who}, who warned the Sorenai before each slave hunt for years, rules Timpoz now. ${one.leave ? 'The hunters must leave the town.' : 'But the hunters have more fighters than the town, and they stay.'}` : `The slave hunters find out who warned the Sorenai before each hunt: ${one.names.who}, the heir of Timpoz, who flees.`),
  'the poisoned wells': (one) => `Cadorle learns who told the traders of Attenport which wells are poisoned: ${one.names.who}, who was born there and lives in Gadolz.`,
  'the robbers of Mespont': (one) => `The council of Luscet finds out that ${one.names.who} paid the robbers of Mespont.${one.falls ? ` ${one.names.who} loses the gate and flees.` : ''} Benarve wants money for each lost cart.`,
  'grain at night': (one) => `The villages around Durrive say who brought them grain at night for years: ${one.names.who}, from the family that keeps the grain. ${one.hungry ? 'In this hungry time, nobody dares to punish it.' : 'The mill families are angry, and the farmers are not.'}`,
};
// The people do not know the true causes. The line says them, because it is for the DM.
const MAGIC = {
  'a wizard helps once': (one) => `In ${one.land}, ${one.why}. ${one.names.who} helps with magic in front of everybody, after years of hiding. ${{ hidden: 'The people say to each stranger that they saw nothing.', sold: 'Somebody sells the name to the priests, and nobody sees this person again.', flees: 'On the next morning, the house is empty.' }[one.end]}`,
  'the cabal finds a wizard': (one) => `${one.names.holds}, a priest from ${one.from}, finds out that ${one.names.who} of ${one.land} can do magic. ${one.joins ? 'They have the same wish, so the secret circle of priests has a real wizard now.' : `The secret circle of priests wants to be the only one with magic, and ${one.names.who} is dead in the morning.`}`,
  'an open school': (one) => `${one.names.who}${one.again ? `, who escaped from the burned school of ${one.again},` : ''} opens a school of magic in ${one.land}, for everybody who wants to learn.`,
  'an accident of a student': (one) => `A student of the open school in ${one.land} loses control of the magic, and ${one.dead} people die. ${one.closes ? 'The town closes the school.' : 'The school goes on, but fewer people greet the students.'}`,
  'an order burns a school': (one) => `Knights of ${one.land} burn the school of magic in ${one.other}, because nobody needs a knight when everybody can do magic. ${one.dead ? `${one.names.who}, who opened it, dies.` : `${one.names.who}, who opened it, escapes.`} ${one.names.child}, a student, escapes too, and remembers who came.`,
  'a student comes back': (one) => `${one.names.who}, who escaped from the burned school of ${one.from} ${one.years} years ago, comes to ${one.land}. ${one.how === 'kills' ? `${one.names.holds}, who leads the order, dies in a locked room.${one.falls ? ` The knights catch ${one.names.who}.` : ' Nobody finds out how.'}` : `But not for revenge. ${one.names.who} teaches the knights what their swords can really do.`}`,
  'magic for everybody': (one) => `After ${one.years} years, the school of ${one.land} is too large to burn. Its students go home, and many towns have a wizard now. People ask what a knight is for.`,
  'all five flows': (one) => `In a fight that nobody else could win, ${one.names.who} of ${one.land} moves through all five styles without a stop, and the sword of ${one.element} breaks out as nobody alive has seen it. ${{ dies: 'Then the magic goes on through the knight, who dies.', silent: `${one.names.who} lives, and never speaks about it.`, teaches: `${one.names.who} lives, and wants to teach it.` }[one.end]}`,
  'the art comes back': (one) => one.flows === 5 ? `The knights of ${one.land} can do the last strike with swords of all five elements. For the first time in 900 years, somebody could kill a huge beast.` : `After ${one.years} years, the knights of ${one.land} can do the last strike with swords of three elements. Many who tried it are dead.`,
  'the art is lost again': (one) => one.years > 5 && `The last knight of ${one.land} who could do the last strike dies, and nobody has learned it.`,
  'a book about pears': (one) => `A priest from ${one.from} copied a forbidden book and gave it a boring title about pears. Now ${one.names.who} of ${one.land} has read it to the end, and can do magic.`,
  'the wrong books burn': (one) => `The secret circle of priests burns all books about fruit that it finds. The forbidden one is not among them.`,
  'an old room': (one) => `Somebody digs a cellar in ${one.land} and finds a door that the wizards closed. Behind it is a second door.`,
  'the last room': (one) => `After ${one.years} years, the last door below ${one.land} opens. Inside is ${{ 'an object': `an old thing of the wizards that still works. ${one.other} wants it, and the town does not give it away`, 'a warning': 'only one sentence on the wall, in a script that very few people can read', 'an empty chair': 'an empty chair. By now, half of the town lives from the diggers' }[one.inside]}.`,
  'the first reason': (one) => `${one.names.who}, who leads ${one.land}, learns ${one.from ? `from the wall in ${one.from}` : 'from the oldest book of the order'} that the orders were made against huge beasts, and that magic calls them. ${{ laughs: 'The whole hall laughs about it.', hides: `${one.names.who} locks it away again.`, spreads: 'In one winter, the order gives all of its white stones away. People say that its leader is mad.' }[one.end]}`,
  'who the first knights were': (one) => `Somebody compares two old books, and now everybody can know it: two of the five heroes were not Ondavan. One was Olmiri, and one was Sorenai. ${one.kneels ? `A young knight of ${one.land} kneels before a slave, and fewer people buy slaves after that.` : `${one.land} says that it is a lie.`}`,
  'a lost sword is found': (one) => `Lightning runs along the sword of ${one.names.who} of ${one.land}, and an old smith knows its shape. It is ${one.sword}, a sword of the five heroes. Everybody looked for a sword of fire.`,
  'a famous sword': (one) => one.won && `${one.land} takes ${one.sword} from ${one.other}, ${one.byDuel ? `in a duel. ${one.names.who} beats ${one.names.before}` : `at night. ${one.names.who} carries it now, and ${one.names.before} wants it back`}.`,
  'the dead sword is stolen': (one) => `Knights of ${one.land} steal ${one.sword} from ${one.other}, because it was the sword of the hero whose name they have. It is dead, and ${one.other} knew it. Many knights leave ${one.other}.`,
  'the oldest tree dies': () => 'The tree of Umbraprim, the oldest one, dies. Its people carry water to it until the last leaf falls.',
  'an apprentice tells': (one) => `${one.names.who}, an apprentice of the druids in ${one.other}, tells ${one.love ? 'the child of a smith in Tagnova, out of love,' : 'a stranger'} how a great sword is made. ${one.land} hears about it. After 300 years, an order knows whom to ask.`,
  'a new great sword': (one) => (one.asks
    ? `${one.names.holds} of ${one.land} goes to ${one.other} without a weapon, and asks for the wood of the old tree that dies. ${one.works ? `The druids close it around a white stone. ${one.names.who} carries the first new great sword in 3,600 years.` : 'The druids try it, but the tree is too weak.'}`
    : `Knights of ${one.land} cut the sacred tree of ${one.other}. ${one.works ? `A druid closes the wood around a white stone, with a knife at the throat. ${one.names.who} carries the first new great sword in 3,600 years.` : 'The druid does not help them and dies, and the tree gave its life for nothing.'}`),
  'the hunt for the druids': (one) => (one.makes ? `${one.land} catches ${one.names.who}, a druid of ${one.other}, and gets a new great sword.` : one.caught ? `${one.land} catches ${one.names.who}, a druid of ${one.other}, who dies and says nothing.` : `Knights of ${one.land} go into the forest to catch a druid of ${one.other}. Few of them come out.`),
  'the schools break': (one) => `${one.names.who}, a priest from ${one.land}, says aloud what the secret circle hid from the other schools, and dies for it. The five branches meet in five towns, each one keeps a part of the books, and each order takes a side.`,
  'the orders punish one of them': (one) => `${list(one.members)} do not want to pay for what ${one.other} did at the sacred tree of ${one.grove}. ${one.names.who} of ${one.land} leads them to ${one.place}. ${one.won ? `They win, and share the white stones of ${one.other}. ${one.killed ? `${one.names.holds}, who gave the order to cut the tree, dies in front of the gate. ` : ''}${one.back ? 'They bring the new sword back to the stump. ' : ''}Then all orders swear that nobody cuts a sacred tree again.` : `${one.other} holds the walls, and they go home.`} About ${round(one.dead)} people are dead.`,
  'the orders hunt together': (one) => `${list(one.members)} want to know how a great sword is made, and no order found it alone. ${one.names.who} of ${one.land} leads them all into the great forest, to ${one.other}. ${one.won ? `They win. ${one.names.holds ? `${one.names.holds}, the druid, dies, and most` : 'Most'} houses of ${one.other} are empty since then. ${one.swords.length ? `${list(one.swords)} ${one.swords.length > 1 ? 'have new great swords' : 'has a new great sword'}, and each order thinks that another one hides the secret.` : 'Nobody gets a sword, and each order thinks that another one hides the secret.'}` : 'The bows of all groves wait between the trees, and the knights turn back.'} About ${round(one.dead)} people are dead.`,
  'what stays': (one) => STAYS[one.how](one),
  'an order collects white stones': (one) => `${one.names.who} of ${one.land} wants a new great sword, and believes that only the number of white stones is missing. The order pays each digger for them, and the cellar gets full.`,
  'a beast walks': (one) => (one.land === 'Grassaut'
    ? `Nobody brings salt to the hidden town of Grassaut anymore, so its ground smells of old magic. ${one.beast}, the huge beast that eats sound, comes and eats all of it. The last people of the wizards flee to the towns with their books.`
    : `${one.land} has so much magic in the cellars of ${one.place} that ${one.beast} smells it. ${NAMES[one.beast]} ${one.back ? 'comes back in a new shape' : 'comes out of the crevices'}. ${one.fights ? `${one.names.who ?? 'The leader'} does not leave the walls, and ${round(one.dead)} people die in one day.${one.limb ? ' But the beast loses a limb and hides.' : ''}` : 'The knights bury their swords and leave, as an old rule says.'} The beast eats the white stones, and ${one.place} is a ruin.`),
  'an order without a home': (one) => (one.to ? `${one.land} moves to ${one.to}, with what it can carry.` : `${one.land} has no other stronghold. The order ends, after thousands of years.`),
  'people fight a beast': (one) => `${one.lords.length ? `${list([...one.members, ...one.lords])} go together` : `${list(one.members)} ${one.members.length > 1 ? 'go' : 'goes'}`} against ${one.beast} near ${one.place}. ${round(one.dead)} people die. ${one.dies ? `Then five knights of ${one.art} strike, one after the other, each with a different element. The beast is dead. Nobody did this since the five heroes.` : one.limb ? 'The beast loses a limb and goes away to hide.' : 'The beast does not even know that they were people.'}`,
  'a beast goes back': (one) => `After ${one.years} years, there is no magic left near ${one.place}, and ${one.beast} goes back into the crevices. ${one.place === 'Grassaut' ? 'Nobody lives in the hidden town anymore.' : 'The road there is empty.'}`,
  'the Tremor walks': (one) => `The ground of Neresol shakes for days, and lava covers villages around ${list([one.land, ...one.between, one.other])}. ${round(one.dead)} people die, and ${list(one.roads)} ${one.roads.length > 1 ? 'are' : 'is'} closed for years. People say that the earth does this. In truth, Domurdom walks from one volcano to another.`,
  'new soil': (one) => `Fifty years ago, lava covered the fields around ${list(one.towns)}. Now it is the best soil of the land, and people come back.`,
};
// Some people already carry the name of their town.
const alone = (name, land) => name.replace(` of ${land}`, '');
const from = (name, place) => (name.includes(' of ') ? name : `${name} of ${place}`);
const ruler = ({ realm, land, names }, after = '') => (realm ? `${alone(names.who, land)} of ${realm}` : names.who.endsWith(` of ${land}`) ? names.who : `${names.who}, who rules ${land}${after}`);
// A lost attack is worth a line when this many people died.
const MANY = 3000;
const KINGS = {
  'a realm grows': (one) => (one.won ? one.big || one.abroad : one.dead > MANY) && `${ruler(one, ',')} ${one.first ? 'wants more than one town, and goes' : 'goes'} to ${one.other}. ${one.helped?.length ? `${list(one.helped)} ${one.helped.length > 1 ? 'come' : 'comes'} to help the town, as ${one.helped.length > 1 ? 'they' : 'it'} swore. ` : ''}${left(one.broken)}${!one.won ? `${round(one.dead)} people die, and ${one.other} stands.` : { bread: `The town is hungry, and the ruler has full stores. ${one.other} obeys for bread.`, opens: `Nobody there wants to die for nothing, and ${one.other} opens the gate.`, duel: `Two people decide it, and ${one.other} obeys.`, siege: `After a long siege, ${one.other} obeys.` }[one.how] ?? `${round(one.dead)} people die, and ${one.other} obeys.`}`,
  'a war is planned': (one) => `${ruler(one, ',')} wants ${one.other}, but the way is too long to be home before the harvest. The farmers of ${one.land} work more fields, and fill the stores.`,
  'a crown': (one) => `${from(one.names.who, one.land)} rules ${list(one.towns)}, and takes a crown. The new realm is called ${one.realm}.${one.votes ? ` There are no elections in ${one.land} anymore.` : ''}`,
  'a pact': (one) => `${one.land} and ${one.other} swear to ${one.kind === 'alliance' ? `fight together against ${one.against}, because ${one.why === 'a price' ? 'it pays them too little for their grain' : one.why === 'a friend' ? 'they are friends, and one of them hates it' : 'both hate it'}` : `defend each other, because ${{ 'a realm': `${one.against} takes one town after the other`, 'an enemy': `both have a quarrel with ${one.against}`, 'a friend': `they are friends, and one of them has a quarrel with ${one.against}`, friends: 'they are friends', 'the way': `${one.land} needs the way by ${one.other}`, 'a price': `both must sell their grain to ${one.against}` }[one.why]}`}.`,
  'a pact ends': (one) => one.why === 'a new ruler' && `${one.names.who} rules ${one.land} now, and does not swear to help ${one.other} again.`,
  'a lord leaves the coalition': (one) => `${list([...one.lords, one.bought])} come together against ${ruler(one)}. But the ruler offers ${one.gives} to ${one.bought}, which takes the town and goes home. ${one.falls ? 'The others are too few now, and go home too' : 'The others stay, and trust nobody anymore'}.`,
  'the crown goes on': (one) => `${one.old}, who ruled ${one.realm}, is dead. ${one.names.who} takes the crown${one.further ? ', and wants to go further' : ''}.`,
  'the crown is gone': (one) => `${one.gives ? `${one.called} gives up the crown. ` : ''}${one.realm} is gone after ${one.years > 1 ? `${one.years} years` : 'a year'}, and each town rules itself.`,
  'the others unite': (one) => `${list(one.lords)} come together against ${ruler(one)}. ${left(one.broken)}${round(one.dead)} people die at ${one.place}. ${one.won ? `${one.towns.length ? `${list(one.towns)} ${one.towns.length > 1 ? 'are' : 'is'} free. ` : ''}${one.falls ? `This time they do not stop at the border, and ${one.names.who} is dead.` : 'Then they all go home.'}` : `${one.names.who} wins, and the others go home.`}`,
  'towns leave a realm': (one) => one.why === 'hunger' ? `${list(one.towns)} ${one.towns.length > 1 ? 'are' : 'is'} hungry, and ${ruler(one, ',')} sends no bread. ${one.towns.length > 1 ? 'They do' : 'The town does'} not obey anymore.` : one.realm && `First no fighters come to ${one.names.who} of ${one.realm}, then no grain, then no letter. ${list(one.towns)} ${one.towns.length > 1 ? 'are' : 'is'} free, and nobody decided it.`,
  'the sea people burn the rafts': (one) => `The fishing families of ${list(one.lords)} do not want one ruler in every harbour. They burn the rafts and the grain of ${one.realm ? `${one.names.who} of ${one.realm}` : one.names.who}, and row away before the army comes.`,
  'an order bends the knee': (one) => `${ruler(one, ',')} goes to ${one.place}, against ${one.land}. ${round(one.dead)} people die. ${one.won ? `${one.land} bends the knee, and pays a part of its tolls to the crown.` : 'The army dies far from its bread.'}`,
  'a realm breaks at a death': (one) => `${one.old}, who ruled ${one.realm ?? `${one.land} and the towns around it`}, is dead, and nobody fears ${one.names.who}, who comes next. ${one.other ? `${from(one.names.holds, one.other)} takes ${list(one.towns)}, so there are two realms now.` : `${list(one.towns)} ${one.towns.length > 1 ? 'go their own way' : 'goes its own way'}.`}`,
  'the cities choose one leader': (one) => `${{ 'the shaking': 'After the great shaking', 'the hunger': 'Because of the hunger', 'a king': `Because ${one.king} has a crown now` }[one.danger]}, ${list([one.land, ...one.towns])} choose one leader for a time: ${from(one.names.who, one.land)}. ${one.keeps ? `The danger goes, but ${one.names.who} does not give the power back.` : `After two years, ${one.names.who} gives the power back, and people write a law about how long such a time can last.`}`,
  'a mayor gives towns back': (one) => `${one.land} elects ${one.names.who}, who does not want the wars of ${one.old}. ${list(one.towns)} ${one.towns.length > 1 ? 'are' : 'is'} free.`,
};
const NAMES = { Issurit: 'The huge beast on legs of glass', Ur: 'The huge beast that eats sound' };

const GIVE_UP = { Molpane: 'food', Rommola: 'goods', Pelmora: 'comfort' };
const NEW_FAITH = { 'the faith without magic': 'People should give up all magic, and throw their stones away', 'the faith of the silence': 'People should pray without a word, near the thing in the ground where no sound is' };
const FAITH = {
  'a great sickness': (one) => `${one.brought ? 'The pilgrims bring a sickness to the Mere' : `A sickness walks from inn to inn ${WHERE[one.region]}`}. It starts in ${one.land}, but everybody calls it the fever of ${one.other}. ${round(one.dead)} people die.${one.closed.length ? ` ${list(one.closed)} closed the gate in time.` : ''}${one.brought ? ` The towns at the Mere do not forgive ${one.brought}, and fewer carts come from there.` : ''}`,
  'a sickness in a town': (one) => one.dead >= 100 && `A sickness goes through ${one.land}, and ${round(one.dead)} people die.`,
  'life after the disaster': (one) => `Since ${one.why}, there are more fields than hands ${WHERE[one.region]}. ${one.gets ? `The farmers of ${one.land} ask ${one.names.who} for more, and get it. Life is good, and nobody likes to say why.` : `The farmers of ${one.land} ask for more, but ${one.names.who} ties them to the land by force.`}`,
  'a monk speaks against a ruler': (one) => `${one.names.who}, a monk of ${one.faith}, stands before the hungry people of ${one.land} and asks what ${one.names.before} gives up. ${{ gives: 'The ruler opens the last stores and eats what the others eat.', martyr: `The ruler hangs the monk, and more people than ever give up ${GIVE_UP[one.faith] ?? 'magic'}.`, falls: `The people take weapons, and ${one.names.before} ${one.end}. ${one.rules ? `Now the believers of ${one.faith} rule the town.` : 'The monks get a voice in the council.'}` }[one.how]}`,
  'the believers rule no longer': (one) => `The monks have asked for a little more each year. After ${one.years} years, the people of ${one.land} do not listen anymore. Some customs stay.`,
  'the walk to the giant': (one) => `After ${one.why}, ${round(one.many)} people ${WHERE[one.region]} start to walk to the place where the giant stands straight above. Many die on the way, and others stay in new villages near ${one.new}.`,
  'the anger is over': () => 'As many carts go from west to east as before the sickness of the pilgrims.',
  'a ruler breaks the peace of a temple': (one) => `${ruler({ ...one, realm: null }, ',')} takes ${one.taken} out of ${one.place} by force. No one did this before. The believers of ${one.faith} stop to obey${one.towns.length ? `, also in ${list(one.towns)}` : ''}, and the ruler may not come to their festival anymore.`,
  'a disaster is a judgement': (one) => `${one.tremor ? 'After the great shaking' : 'The earth shakes in Neresol, and'} the people of ${one.land} ask what they did wrong. ${one.repairs ? `${one.names.who} repairs their houses first and the own house last. They have a new festival on that day.` : `${one.names.who} hides behind the guards, and more people walk barefoot over hot stones.`}`.replace('shaking the', 'shaking, the'),
  'a faith arrives': (one) => `${one.names.who}, a monk of ${one.faith}, shares bread in ${one.land}, where most people trust only their dead. ${one.forbids ? 'The council forbids it, and some people do it at night.' : 'After the hunger, a large part of the town belongs to the faith.'}`,
  'a ruler names the head monk': (one) => `${ruler({ ...one, realm: null }, ',')} names the new head monk of ${one.place}. ${one.accept ? 'The monks accept, and people ask which kind of head monk this one is.' : 'The monks open the gate and leave, and the empty house is worth nothing.'}`,
  'a new faith': (one) => `${one.names.who} of ${one.land} comes back from ${one.place} and starts to speak. ${NEW_FAITH[one.faith]}. Some people laugh, and some stay.`,
  'the end of a new faith': (one) => `${one.spreads ? `In ${one.land}, parents now teach ${one.faith} to their children.` : `Nobody speaks about ${one.faith} anymore.`}`,
  'a dark cult is found': (one) => `In ${one.land}, somebody finds bones below a tower. A dark cult killed ${one.dead > 9 ? `about ${round(one.dead)}` : 'some'} people there${one.years > 9 ? ' over many years' : ''}.${one.innocent ? ` The hunt goes too far, and innocent people hang too.` : ''}`,
};
const MADE = { 'a bridge': 'People cross the water on it for nothing', 'a song': 'Everybody knows it, and nobody can sing it without tears', 'a bell': 'People hear it a day away', 'a painted wall': 'People walk for weeks to see it', 'a lamp for the harbour': 'No raft is lost there anymore' };
const NEW_WAY = {
  'knights without affinity': (one) => `${one.names.who}, who leads ${one.land}, gives armor and the name of a knight to the best soldiers. They wake no sword, but the order is rich and needs knights for its towns.`,
  'the children divide the land': (one) => `The children of ${one.names.who} of ${one.land} do not fight. Each one gets one town.`,
  'the village chooses its leader': (one) => `The mill families near ${one.land} took their full part in the hunger. Now the villages choose their own leaders.`,
  elections: (one) => `The families with the offices are gone from ${one.land}. The city elects who keeps the gate, the scales, the water and the grain.`,
  'one family keeps the seat': (one) => `${one.names.who} of ${one.land} pays for the votes and for fighters. There is no election anymore, and the seat stays in the family.`,
  'the nobles own the fields': (one) => `For years, somebody moved the border stones at night. Now the nobles of ${one.land} own the fields that the villages shared.`,
  'armies that fight all year': (one) => `${one.names.who} of ${one.land} pays an army that does not go home for the harvest.`,
  'long spears in close rows': (one) => `The farmers of ${one.land} stand in close rows with very long spears. A knight in armor cannot come near.`,
  'siege towers': (one) => `${one.names.who} of ${one.land} builds a tower on rollers, as high as a city wall.`,
  'people learn to read': (one) => `A trader in ${one.land} teaches everybody to read who brings a lamp.`,
  'rich traders have a family name': (one) => `The rich traders of ${one.land} give themselves family names, as if they were nobles.`,
};
const EVERYWHERE = { 'knights without affinity': 'most orders make knights without affinity', 'the children divide the land': 'most lords divide their land among their children', 'the village chooses its leader': 'most villages choose their leader', elections: 'most cities elect their offices', 'one family keeps the seat': 'the seat of most cities stays in one family', 'the nobles own the fields': 'most fields belong to nobles', 'armies that fight all year': 'most rulers pay an army all year', 'long spears in close rows': 'most farmers fight with long spears', 'siege towers': 'most armies bring siege towers', 'people learn to read': 'many people in the towns can read', 'rich traders have a family name': 'all rich traders have a family name' };
// Rule: century 4.
const CHANGES = {
  'a new custom': (one) => NEW_WAY[one.custom]({ ...one, names: { who: one.names.who.replace(` of ${one.land}`, '') } }),
  'a school of letters burns': (one) => `A trader in ${one.land} teaches people to read. One night the house burns. A priest is seen in the street, and nobody asks why.`,
  'most towns have the new custom': (one) => `What began in ${one.land} is normal now: ${WHERE[one.region] ?? `in ${one.region}`}, ${EVERYWHERE[one.custom]}.`,
  'the old custom comes back': (one) => one.custom === 'knights without affinity' ? `${one.land} was the last order that made knights without affinity. Now no order makes new ones.` : `${one.land} was the last town where ${EVERYWHERE[one.custom].replace(/^(most|all|many) /, '')}. The old way is back.`,
  'a revolt in the crevices': (one) => `The Sorenai slaves in the crevices rise. ${round(one.dead)} die. ${one.falls ? 'The guards win, and the hunt for new slaves goes on.' : 'The others walk south, and nobody hunts Sorenai anymore. Soon the fields of Varagne miss the strong stones that only they find.'}`,
  'an order closes its road to slave caravans': (one) => `${one.names.who} of ${one.land} lets no slave caravan pass anymore. The hunters find no other way, and the hunt for the Sorenai ends.`,
  'the slave hunts come back': (one) => `The fields of Varagne are hungry. After ${one.years} years, hunters go south again to catch Sorenai.`,
  'somebody makes one thing': (one) => `After a great loss, ${one.names.who} of ${one.land} makes ${one.thing}. ${MADE[one.thing]}. ${one.breaks ? 'The person breaks on it' : `${one.names.who} never makes anything again`}.`,
};
// Rule: century 2.
const PRISONERS = {
  'a ransom': (one) => isGreat(one) && `${one.names.who}, ${seatName(one.title)}, loses a battle against ${one.other} and is caught. ${one.city ? 'The city' : 'The family'} pays ${round(one.grams)} grams of Astrel${one.why ? `, because ${one.why}` : ''}. ${one.other} can pay its next war with it, and ${one.land} has no money for one.`,
  'nobody pays the ransom': (one) => isGreat(one) && `${one.names.who}, ${seatName(one.title)}, loses a battle against ${one.other} and is caught. ${one.names.heir} likes the empty seat and does not pay the ransom. ${one.names.heir} rules now, and ${one.names.who} waits in ${one.other} for a day to come back.`,
  'prisoners go to the mines': (one) => one.sold >= 100 && `After the battle, ${one.land} sells ${one.sold === 200 ? 'two hundred' : `about ${round(one.sold)}`} farmers of ${one.other} to a slave caravan${one.why ? `, because ${one.why}` : ''}. ${one.first ? `${one.other} had no time to buy them back` : `The ruler of ${one.other} did not buy them back`}, and they walk to the mines in the crevices.`,
};
const WHAT_THEY_DO = {
  Tranelle: 'digs clay in the mud, where the animals of the Mere hunt', Varagne: 'repairs dams in the floods', Neresol: 'clears ash and fallen rock from the volcano roads', Medrenne: 'does the hardest work of the winter',
};
const LIVES_AS = { outlaw: 'lives with bandits', 'a hired fighter': 'walks with caravans as a hired fighter', 'a new life': 'starts a new life far away' };
const JUDGES = {
  // A revolt has its own line, and most poor people just work.
  'a judgement': (one) => !one.revolt && (one.rich || one.later || ['hangs', 'sold'].includes(one.how)) && `${one.names.who} of ${one.land}${one.rich ? ', from a rich family,' : ''} ${one.crime}. ${{
    hangs: `${one.names.who} hangs in front of the whole town.`,
    sold: 'The lord needs money, and sells this person to a slave caravan.',
    leaves: 'The oldest women take the fishing place away, and the family must leave the water.',
    works: `${one.names.who} ${WHAT_THEY_DO[one.place]}${one.escapes ? `, and escapes.${one.later ? '' : ' The guards catch and kill this person.'}` : ' for many harvests.'}`,
    'goes free': one.rich ? 'The family pays, and nobody is punished. The poor people of the town remember it.' : 'Nobody can prove it, and the judge lets this person go.',
  }[one.how]}${one.later ? ` Now ${one.names.who} ${LIVES_AS[one.later]}.` : ''}`,
};
const ANIMALS = {
  'hunters come to the road': (one) => `After the bad harvest, the farmers of ${one.land} kill the Pascol near their fields. The Levren finds no prey and comes to the road, where it kills ${one.dead < 10 ? 'some people' : `about ${round(one.dead)} people`} who walk alone. ${one.kills ? `${one.land} pays fighters to kill the Levren, and the road is safe again.` : `${one.land} leaves the last Pascol alone and loses some grain. After a few years, the Levren goes back to its prey.`}`,
  'too many Pascol': (one) => `Nothing hunts the Pascol near ${one.land} anymore, because the town paid fighters to kill the Levren. Now large herds eat the grain in the fields.`,
};
const TRADE = {
  'a low price': (one) => `${ruler({ ...one, land: one.lord, realm: null }, ',')} makes the price of the grain in ${one.land} much lower than before. ${list(one.towns)} ${one.towns.length > 1 ? 'have' : 'has'} no other market so near, and must sell.`,
  'the low price ends': (one) => `The low price of ${one.land} is over after ${one.years > 1 ? `${one.years} years` : 'a year'}. ${{ 'a war': `The city lost the war against ${one.other}, and nobody dares to touch the price for a long time.`, 'a new lord': `${one.other} rules there now, and makes the price itself.`, 'a new ruler': `${alone(one.names.who ?? '', one.land)} decides there now, and pays the farmers more.` }[one.how]}`,
  'a new market': (one) => (one.fails ? `${from(one.names.who, one.land)} opens a grain market in ${one.land}, because ${one.other} pays too little. Too few carts come, and the market closes.` : `${from(one.names.who, one.land)} opens a grain market in ${one.land}, because ${one.other} pays too little. The other towns bring their carts, and now ${one.land} makes the price.`),
  'the thin coins': (one) => `${one.other} can prove it now: ${one.names.who}, who decides about the mine of Permol, kept a part of the Venross, and so the coins became thin. ${one.pays ? `${one.land} gives some of it back.` : `The people of ${one.land} are afraid of a war, and ${one.names.who} flees.`}${one.grain ? ' In Varagne, many people do not take the coins anymore. They pay with grain, and each thing has two prices.' : ''}`,
  'the coin is good again': (one) => one.years > 5 && `After ${one.years} years, everybody in Varagne takes the Venross again without a scale.`,
  'a town takes the mine': (one) => `Nobody trusts the coins of Permol, so ${ruler({ ...one, realm: null }, ',')} sends fighters to its mine. ${one.won ? `They take it, and ${one.land} cuts the coins now.` : 'They come home without it.'}${one.dead < 10 ? '' : ` ${round(one.dead)} of them die.`}`,
  'the mine is free': (one) => `After ${one.years > 1 ? `${one.years} years` : 'a year'}, the people of ${one.other} leave the mine of Permol. The ruler there cuts the coins again.`,
  'a guild gets a name': (one) => `The guild of ${from(one.names.who, one.land)} is large now, and the family takes a family name.`,
  'a guild sells cheaper': (one) => `${from(one.names.who, one.land)} and ${from(one.names.with, one.other)} both sell ${goodsName(one.goods)}. ${one.names.who} sells for less.`,
  'a guild pays bandits': (one) => `Bandits rob the carts of ${from(one.names.with, one.other)}. People say that ${from(one.names.who, one.land)} pays them.`,
  'two guilds marry': (one) => `${from(one.names.who, one.land)} and ${from(one.names.with, one.other)} marry, and their two guilds of ${goodsName(one.goods)} are one now.`,
  'a guild pays a killer': (one) => one.comesOut && `${from(one.names.who, one.land)} paid a killer to kill ${from(one.names.with, one.other)}, and the truth comes out.`,
  'a guild leaves': (one) => `The guild of ${one.names.who} leaves ${one.land} for ${one.other}, ${one.why === 'tax' ? 'because the tax is too high' : 'because the ruler takes the coins of guilds'}.`,
  'a guild raises prices': (one) => `${one.other} does not pay its debt, so the guild of ${one.names.who} in ${one.land} raises the price of its ${goodsName(one.goods)}.`,
  'a guild stops exports': (one) => `${one.other} does not pay its debt, so the guild of ${one.names.who} in ${one.land} sends it no ${goodsName(one.goods)}.`,
  'a guild sends a company': (one) => `${one.other} does not pay its debt, so the guild of ${one.names.who} in ${one.land} sends the company ${one.company}, which takes the coins.`,
  'a guild refuses a toll': (one) => `A guild of ${one.land} wants to pay less toll. The order of ${one.other} is angry.`,
  'a guild takes over': (one) => `${one.company ? `The guild of ${one.names.who} pays the company ${one.company} in ${one.land}` : `${one.land} owes the guild of ${one.names.who}`}, and the people do not love their ruler. ${one.names.who} takes the seat, and ${one.names.holds} flees.`,
  'a guild falls': (one) => `The guild of ${one.names.who} in ${one.land} falls: ${{ 'a poor ruler': 'the ruler takes its coins', 'a debt': 'a ruler does not pay back', 'a rival': 'its rivals sell more', 'a closed road': 'its road is closed' }[one.why]}.`,
};
const CLANS = {
  'a hungry winter': (one) => one.dead > 100 && `The summer was cold in Medrenne, and the clans find too little game in the winter${one.clans.length ? `, most of all the ${list(one.clans)}` : ''}. They divide equally what they have. About ${round(one.dead)} people die, and more leave for Fierpel and the towns in the south.`,
  'two clans fight for a field': (one) => `${one.hungry ? `The stores of the ${one.land} are empty. They` : `The ${one.land}`} go to the field of the ${one.other} with weapons. ${one.won ? `They win, and take a part of it.` : `They lose, and the ${one.other} take a part of their own field.`} ${round(one.dead)} people die for it.`,
  'a clan robs a town': (one) => `In a hungry winter, ${one.names.who} leads the ${one.land} down to ${one.other}. ${one.won ? 'They rob the stores at night, and are gone in the morning.' : 'The guards wait for them, and they go home with nothing.'}`,
  'two clans share a field': (one) => `Since ${one.names.who} and ${one.names.with} are married, the ${one.land} and the ${one.other} sow the wide field together. It has two names now. The other clans fear the two.`,
  'a wedding with knives': (one) => `At the wedding of ${one.names.who} and ${one.names.with}, somebody of the ${one.land} or the ${one.other} brings a knife. ${one.names.before}, who leads one of the two clans, dies with about ${round(one.dead)} others. The hate is larger than before.`,
  'a clan leaves its land': (one) => `After several hungry winters, the ${one.land} leave their land. ${one.other === 'Fierpel' ? 'They go to Fierpel, which the clans call a place for the weak' : `The ${one.other} take them in, and after one winter they are one clan`}.${one.field ? ` The ${one.field} sow their field now.` : ''}`,
  'a whole people walks': (one) => `Hunger has stayed in Medrenne for years. ${one.names.who} leads ${round(one.went)} people of all clans to the south, to ${one.land}. ${{
    serves: `${one.names.before} gives them land, and they serve there. In ${one.land}, people speak in two ways now.`,
    takes: `They take the town. ${one.names.before} flees, and ${one.names.who} rules there. In ${one.land}, people speak in two ways now.`,
    loses: `They lose the battle in front of the walls. Many of them die before the others are home.`,
    dies: `The gates stay closed, and many of them die before the others are home.`,
  }[one.how]}`,
  'the clans stand together': (one) => `${one.other} has held ${one.land} for ${one.years > 1 ? `${one.years} years` : 'a year'}, and wants a part of each hunt. For the first time in many years, the clans of Medrenne fight on one side, and the ${one.lead} lead them. ${one.won ? `The guards leave, and ${one.land} is free.` : 'The guards win, and the clans go home.'}`,
  'empty tanks': (one) => `Too little water comes to the Dry Sea. ${{ 'the ice': 'The summer was cold, and the ice in the south did not melt.', 'the wells': 'After some cold summers, the wells are low.', 'too many people': 'The clans have more people than their water can carry.' }[one.why]}${one.dead < 100 ? '' : ` About ${round(one.dead)} Sorenai die.`}`,
  'a clan shares its water': (one) => `The tank of the ${one.other} is empty. The ${one.land} carry water to them${one.names.who ? `, because ${one.names.who}, their keeper, says that nobody owns the ice` : ''}.`,
  'two clans fight for water': (one) => `${one.thirsty ? `The ${one.land} have no water left, and` : `The ${one.land}`} fight against the ${one.other} for the places where the mist comes and for a field. ${one.won ? 'They win some of them.' : 'They lose some of their own.'} Nobody touches a well.`,
  'a clan walks to Mirova': (one) => `${one.land === 'A clan' ? 'A clan of the Dry Sea' : `The ${one.land}`} can wait no longer for water, and walk to Mirova. ${one.won ? `They take a well from the ${one.other}, and stay at the last water of their sea.` : `The ${one.other} guard their well, and the clan walks back into the salt.`}${one.dead < 10 ? '' : ` ${round(one.dead)} of them die.`}`,
  'all clans come out': (one) => `The tanks are empty in all of the Dry Sea. The clans count how many they are, and come out together. ${round(one.came)} fighters of the Sorenai stand at Mirova${one.names.who ? `, and ${one.names.who} leads them` : ''}. ${one.won ? 'They hold the shore. The north knows now how many they are, and few hunters dare to go south.' : 'The companies, the hunters and Timpoz win. The clans have lost their secret for nothing, and more hunters go south.'}`,
  'hunters find a hidden place': (one) => `A slave hunter follows salt that is too clean, and finds the hidden wells of the ${one.land}. ${one.won ? 'The clan fights. No hunter comes home.' : one.fights ? `The clan fights and loses. The hunters take ${one.taken < 10 ? 'some' : `about ${round(one.taken)}`} people.` : `The clan leaves in the night. ${one.dead < 10 ? 'Some' : `About ${round(one.dead)}`} die on the way to other water.`}`,
  'one clan sells another': (one) => `Slave hunters have the children of the ${one.land} in their cages. ${one.names.who ?? 'The keeper of the clan'} shows them the way to the ${one.other}, and they take about ${round(one.taken)} people there. ${one.kept ? 'The children come home.' : 'The children do not come home.'} No clan speaks with the ${one.land} anymore, and soon nobody will say this name.`,
  'a clan dies': (one) => `Nobody of the ${one.land} is left. ${one.outcast ? 'There is no silent year for them.' : 'All clans of the Sorenai stop their fights for one silent year. The keepers carry the last water of the tank to Nemuriz, and close it with salt.'}`,
  'a dead clan returns': (one) => `Among the slaves who come home to the Dry Sea is ${one.names.who}, with an old ring${one.first ? ' that the family hid in the mines' : ''}. It is the ring of the Oruneshi, whom everybody thought dead. ${round(one.people)} people without a clan take this name, and ask for its old land. ${one.gets ? 'The other clans give it back.' : 'The other clans say no, and they stay at Mirova.'}`,
};
const VILLAGES = {
  'hunger in the free villages': (one) => one.dead > 100 && `The harvest is bad, and the free villages ${one.near.length > 1 ? 'around the Mere' : `near ${one.land}`} have no lord who sends grain. ${round(one.dead)} people die there.`,
  'free villages swear to a lord': (one) => `The free villages near ${one.land} have eaten their stores. ${one.names.who} of ${one.land} has grain and a good name, and ${villagesOf(one)} give an oath for bread.`,
  'a lord takes free villages': (one) => `${one.names.who} of ${one.land} sends guards to ${villagesOf(one)} that have no lord. Now they have one. Nobody asked them.`,
  'free villages fight a lord': (one) => `${one.names.who} of ${one.land} wants the free villages in the neighborhood. ${one.names.with}, a farmer, calls all of them together. ${one.won ? 'They beat the guards, and stay free. For a generation, no lord tries it again.' : `They lose, and ${villagesOf(one)} get a lord.`} About ${round(one.dead)} people die.`,
  'villages leave a lord': (one) => `Far from ${one.land}, ${villagesOf(one)} stop to pay ${one.names.who}, whom nobody loves there. No guard comes, and they are free.`,
  'bandits rob free villages': (one) => `Bandits rob the free villages near ${one.land}, where no lord has guards.${one.villages ? ` After this, some of them give their oath to ${one.names.who} of ${one.land} for protection.` : ''}`,
};
const villagesOf = ({ villages }) => (villages > 1 ? 'some villages' : 'one village');
const WALKERS = { 'no gate': (land) => `Hungry people who left ${land} find no open gate that keeps them.`, 'a town walks': (land) => `People who walk away from ${land} go past the gates.`, 'sent away': (land) => `The strangers from ${land} are sent away, and do not want to go home.`, 'driven out': (land) => `The people who are driven out of ${land} look for a new home.`, 'no land': (land) => `The younger children of ${land} get no land.`, 'a better life': (land) => `Many people who leave ${land} for a better life do not stop.` };
const MOVES = {
  'people move': (one) => one.people >= 100 && `About ${round(one.people)} people leave ${one.land} for a better life, most of them to ${one.other}.`,
  'a lord keeps the people': (one) => `${one.names.who} of ${one.land} sees the people go to ${one.other}, ${one.how === 'improves' ? 'buys more grain, and sends guards against the bandits' : `and starts a quarrel with ${one.other}`}.`,
  'leaves to train': (one) => `${one.names.who}, young and ambitious, leaves ${one.land} to train in ${one.other}.`,
  'sets out for an order': (one) => `${one.names.who} leaves ${one.land} ${one.days} days before the dark noon, to be a knight of ${one.order} in ${one.other}.`,
  'joins an order': (one) => `${one.names.who} is a knight of ${one.order} now.`,
  'an order says no': (one) => `${one.order} does not take ${one.names.who}, who goes back to ${one.land}.`,
};
const PLACES_TOLD = {
  'a new town': (one) => `${WALKERS[one.why](one.land)} About ${round(one.people)} of them follow ${one.names.who}, and ${one.again ? `settle ${one.name} again` : `found ${one.name}, with ${one.villages > 1 ? 'some villages' : 'one village'}`}. It has no walls and no lord.`,
  'hunger in a new town': (one) => one.ends && `The harvest is very bad, and nobody sends grain to ${one.name}. The people leave, and the town is empty.`,
  'a lord takes a new town': (one) => `${one.names.who} of ${one.land} calls ${one.name} theft of land, and sends guards. The town obeys now.`,
  'a ruler destroys a town': (one) => `${one.names.who} of ${one.land} destroys ${one.name}. Its people walk, and the rulers near it hate ${one.names.who} for it.`,
  'people destroy their own town': (one) => `The guards of ${one.names.who} of ${one.land} take ${one.name}. Its people cannot hold it, so they break it while the guards are inside. ${round(one.dead)} of the guards die, and the town is a ruin.`,
};
const FOREST = {
  'the young leave a grove': (one) => `So many young Olmiri of ${one.land} have gone to ${one.other}, where there is music, that some houses on the tree are empty. ${one.shares ? `${one.names.who}, the main Tassur, takes a child from outside as an apprentice, for the first time. More of the young stay now.` : `${one.names.who}, the main Tassur, says that the tree has its rules. The grove becomes smaller each year.`}`,
  'a grove fights the cutters': (one) => `The wood cutters of ${one.other} come too near to ${one.land}, with guards of ${one.names.with}. ${one.names.who ? `${one.names.who} leads the bows of the grove.` : 'The grove takes its bows.'} ${one.won ? 'The cutters flee and leave their axes.' : 'The grove loses, and more trees fall.'} About ${round(one.dead)} people die.`,
  'the cutters go to another edge': (one) => `${one.names.who} sends the wood cutters of ${one.land} to another edge of the great forest. ${one.other} hears no axe now. ${one.to} will hear them soon.`,
  'the forest closes': (one) => `${one.tree ? `Somebody has cut down the sacred tree of ${one.land}. No grove waits for the next gathering: they` : `At the gathering, the Tassur speak about ${one.land}, where the cutters of ${one.other} stand near the houses, and`} close the great forest. Roots grow over the paths, and arrows wait behind them. No beam comes to the Mere anymore.`,
  'a war at the edge of the forest': (one) => `The great forest is closed, and beams are too dear. ${one.names.who} of ${one.land} leads fighters to the edge near ${one.other}. The bows of all groves wait there. ${one.won ? 'The lord wins, and the axes come back.' : 'The fighters die between trees where they see nobody, and the forest stays closed.'} About ${round(one.dead)} people are dead.`,
  'the forest opens': (one) => `${one.names.who} of ${one.land} goes to the Tassur without guards, and swears where nobody will cut. After ${one.years > 1 ? `${one.years} years` : 'one year'}, the great forest is open again.`,
  'a town goes ashore': (one) => `New stilts for ${one.land} cost too much, and floors sink into the mud. ${round(one.went)} people go ashore to ${one.other}. ${one.gives ? `${one.names.who} gives them land, and takes an oath.` : `${one.names.who} does not want them, so they take the land.`} A row of stilts without houses stays in the water.`,
  'the last roots': (one) => `Around ${one.land} and ${one.other}, people have burned most of the old roots. The two duchies hate each other more for each wood that still has some.`,
  'a duke holds the last roots': (one) => `After the war, ${one.names.who} of ${one.land} holds the last woods with roots for charcoal. The smiths of ${one.other} must buy it from the enemy.`,
};
const SECRET = { birth: 'a child with another father', murder: 'an old murder', paid: 'a murder for money' };
// The task that somebody did not do, and who gave it.
const REFUSED = {
  'the wine': ({ land, other, names }) => `${land} and ${other} meet at Selmarc for a peace, and ${names.holds} of ${land} wants poison in the wine of ${names.with}. ${names.who} should pour it, and says no.`,
  'a murder': ({ land, other, names }) => `${from(names.holds, land)} offers coins to ${names.who} for the death of ${from(names.with, other)}. ${names.who} says no.`,
  'the other side': ({ land, other, to, names }) => `${land} swore to help ${other}, but ${names.holds ?? 'the council'} wants to change sides and fight for ${to}. ${names.who}, who leads the fighters, says no, and they fight for ${other}.`,
};
const DEEDS = {
  'somebody says no': (one) => `${REFUSED[one.about](one)} ${one.hangs ? `${one.names.who} hangs for it, and ${one.land} does not forget this.` : 'Nobody is punished for it.'}`,
  'a peace at Selmarc': (one) => `${from(one.names.who, one.land)} is tired of the war, and calls ${one.other} to the old law court at Selmarc. ${one.signs ? `${one.names.with} comes, and both sign a peace.` : one.comes ? `${one.names.with} comes, but they cannot agree on the last point, and the hate is larger than before.` : `${one.names.with} stays at home, and the hate is larger than before.`}`,
  'a company leaves': (one) => `The soldiers of ${one.land} get no pay. ${one.wins ? `${from(one.names.who, one.land)} leads them into the storehouses, and they take grain as their pay.` : one.fights ? `${from(one.names.who, one.land)} leads them against the town for it, and the town drives them out.` : `${from(one.names.who, one.land)} leads them away without a fight.`} About ${round(one.many)} of them live from the roads now.${one.end === 'the town' ? ` Their captain takes the seat of ${one.land}.` : one.end === 'a bridge' ? ` They hold a bridge near ${one.land}, and take a toll from the carts.` : ''}`,
  'soldiers take over': (one) => `The soldiers of ${one.land} get no pay. ${from(one.names.who, one.land)} leads them to the seat, and ${one.names.holds} flees.${one.free.length ? ` ${list(one.free)} ${one.free.length > 1 ? 'are' : 'is'} free again.` : ''}`,
  'soldiers leave': (one) => `About ${round(one.many)} soldiers of ${one.land} get no pay, and leave. ${{ richer: `They go to ${one.other}, which can pay them.`, bandits: 'They live from the roads now.', home: 'They go home to their fields.' }[one.end]}`,
  'a trap at the peace meeting': (one) => `${from(one.names.who, one.land)} and ${one.other} meet at the old law court at Selmarc for a peace, but ${one.names.who} has laid a trap. ${one.drinks ? `${one.names.with} drinks the wine, and dies at the table.` : `${one.names.with} does not drink, and goes home.`} For two generations, nobody comes to a meeting without fighters.`,
  'a white stone is sold': (one) => `${from(one.names.who, one.land)} hides a white stone, to sell it where no order stands. ${one.caught ? `The knights of ${one.order} catch ${one.names.who}, take the stone, and execute the finder.` : `The stone goes to ${one.market} for ${round(one.grams)} grams of Astrel.`}`,
  'a threat': (one) => `${one.names.who}, ${one.job} in ${one.land}, knows of ${SECRET[one.about]}, and wants coins from ${one.names.holds} for the silence. ${{ pays: `${one.names.holds} pays, and the farmers must bring the coins.`, refuses: `${one.names.holds} says no, so ${one.names.who} says it aloud.`, kills: `${one.names.holds} has ${one.names.who} killed, and the secret stays.` }[one.end]}`,
  'a paid murder': (one) => `${from(one.names.who, one.other)} ${one.of ? `cannot forget the death of ${one.of}` : `hates ${one.land}`}, and pays ${one.names.with} to kill ${one.names.before}${one.of ? '' : ', who decides there'}. ${one.killed ? `${one.names.before} is dead. ` : ''}${one.known ? `${one.names.with} is caught and says who paid, and ${one.land} will not forget it.` : one.killed ? `Nobody finds ${one.names.with}.` : `${one.names.with} fails, and nobody learns who paid.`}`,
  'a secret is sold': (one) => `${one.names.who}, ${one.job} in ${one.land}, knows of ${SECRET[one.about]}, and sells it to ${from(one.names.with, one.other)}, who says it aloud to harm ${one.names.holds}.`,
  'a new mill or ditch': (one) => `After the hunger, ${from(one.names.who, one.land)} has a new ${one.mill ? 'mill' : 'ditch'} built, and ${one.land} can work more fields.`,
  'a statue': (one) => `After the victory over ${one.other}, ${from(one.names.who, one.land)} puts up a statue${one.hungry ? ', and pays for it while the people are hungry' : ', and people far away hear of it'}.`,
  'somebody gives everything away': (one) => `In the hunger, ${from(one.names.who, one.land)} gives all grain and goods away for the Giant, and lives as a monk.`,
  'a child becomes a priest': (one) => `${one.names.who}, a child of ${one.names.holds} of ${one.land}, becomes a priest of the schools, and will never take the seat.`,
  'a farmer escapes the mines': (one) => `${from(one.names.who, one.land)}, a farmer who was sold by ${one.other}, escapes from the mines, comes home and tells what ${one.other} did.`,
  'a paid murder comes out': (one) => `${one.land} learns that ${one.names.who} of ${one.other} paid for the murder of ${one.victim} ${one.years > 1 ? `${one.years} years` : 'a year'} ago.`,
};
const CROWDS = {
  'a crowd without weapons': (one) => `The hungry people of ${one.land} stand before the gate without weapons. ${one.how === 'gives in' ? 'The guards see their mothers, and put down their spears. The ruler gives in.' : `The guards strike, and ${round(one.dead)} people die. Everything after this day is harder.`}`,
  'the villages follow': (one) => `The towns near ${one.land} hear of the rising. ${list(one.towns)} ${one.towns.length > 1 ? 'rise' : 'rises'} too.`,
  'a dead leader': (one) => `In ${one.land}, people sing a forbidden song about the leaders who hanged ${one.years > 1 ? `${one.years} years` : 'a year'} ago, and rise again.`,
  'the new rulers become hard': (one) => `${one.names.who} came to power in ${one.land} by a rising, and now fears the next one. The guards become as hard as before.`,
  'somebody is blamed': (one) => `After ${one.why}, the people of ${one.land} blame those from ${one.other}. ${one.leave ? `They drive about ${round(one.many)} of them out.` : `They kill about ${round(one.many)} of them.`}`,
};
const SMALL = {
  'a village stops work': (one) => `A village of ${one.land} stops work because of one new rule of ${one.names.who}. ${one.goes ? 'The rule goes away, and people make a joke about it.' : 'Three of them hang, and nobody makes a joke.'}`,
  'two villages pay for a wedding': (one) => `Two villages of ${one.land} both want to pay for the same wedding.`,
  'a champion loses to a cook': (one) => `At a feast in ${one.land}, the champion of the town loses a fight to a cook.`,
  'twins take turns as one guard': (one) => `In ${one.land}, twins take turns as one guard at the gate, and nobody sees it.`,
  'a well is sweet again': (one) => `A well in ${one.land} that was bitter is sweet again.`,
  'three villages call an old one their own': (one) => `Three villages of ${one.land} call the same very old person their own.`,
  'a bandit brings the cart back': (one) => `A bandit near ${one.land} brings a stolen cart back.`,
  'a Levren waits at the road': (one) => `A Levren stays near the road to ${one.land}, and the inns fill with people who wait for a larger group.`,
  'a judge says that the judgement was wrong': (one) => `A judge of ${one.land} says in front of everybody that a judgement was wrong.`,
};
const LAND = {
  'a town walks away': (one) => `After ${one.why}, about ${round(one.went)} people of ${one.other} walk away together. ${{ serves: `${one.land} takes them in, and they serve there.`, takes: `They take ${one.land}, and ${one.names.who} rules it. ${one.names.before} flees.`, dies: 'Nobody lets them in. Many die before the others are home again.' }[one.how]}`,
  'strangers stay one winter': (one) => `Strangers from ${one.other} ask at a gate of ${one.land} for one winter, and ${one.names.who} says yes. ${{ leave: 'They leave in spring.', stay: 'They stay as neighbors, and the town loves the one who said yes.', 'asks back': 'In spring the town asks for its houses back, and they go.', hanged: `In spring the town asks for its houses back, and hangs ${one.names.who}.` }[one.end]}`,
  'a great building falls': (one) => `A great hall of ${one.land} falls with people on it. ${one.names.who} built it, and somebody had warned. ${one.hangs ? 'The town hangs the builder.' : 'The one who warned builds it again.'}`,
  'a mayor against the council': (one) => `${one.names.before}, mayor of ${one.land}, breaks an old rule of the council. ${one.closes ? 'The mayor closes the hall with fighters, and asks the council nothing anymore.' : `The mayor must go, and ${one.names.who} is elected.`}`,
  'the heat hunters are killed': (one) => `After a bad summer, the farmers at the lava near ${one.land} kill the last heat hunters.`,
  'a village under lava': (one) => `The steam jumpers near ${one.land} left the slopes three times, and no lava came. The fourth time is true, and nobody leaves. About ${round(one.dead)} people die.`,
  'a camp becomes a town': (one) => `The camp of the brigands at ${one.land} is a town with laws now. ${one.burned ? `An army burns it, and ${round(one.dead)} people die.` : 'Traders thank it for the safe road.'}`,
  'a war kills the water': (one) => `In the war between ${one.other} and ${one.land}, a dam of the mills breaks. Fields of ${one.land} have no water again.`,
  'a far settlement learns to fight': (one) => `Slave hunters find a small settlement in the far south that never fought. ${{ win: 'Its people fight badly, and win.', stranger: 'Its people ask a dangerous stranger for help.', leave: 'Its people leave their houses.' }[one.how]}`,
};
// What the people of a town still tell about, and who did it.
const STAYS = {
  'a law': ({ land }) => `The tree is a stump, and the law of the orders stays: nobody cuts a sacred tree. No grove lets anybody from ${land} come near again, and the children there learn the name.`,
  'an empty grove': ({ land, other }) => `Nobody goes back to ${other}. Trees grow through its houses. The other groves do not forget that it began with ${land}, and none of them lets its knights come near.`,
  'a closed door': ({ land, other }) => `The stump at ${other} does not grow again. No grove lets anybody from ${land} come near anymore, and the children there learn the name.`,
  'an oath': ({ other, lords }) => `The league of the orders is only a story now, but ${list(lords)} keep an oath from that time: when ${other} raises its hand, they stand together.`,
  wizards: ({ land }) => `What began with one school in ${land} does not end anymore. Each region has its wizards, and children ask what they need the knights for.`,
  'a gate': ({ land, other }) => `The ruin of the school in ${land} stays as it is. No knight of ${other} may come through the gate, and each child in the town can say why.`,
  neighbors: ({ other, lords }) => `Nobody serves the old realm of ${other} anymore. But ${list(lords)} still tell their children about that time. They stand together when they hear the name, and they do not trust ${other} again.`,
  'an empty road': ({ other }) => `Nobody builds at ${other} again. The caravans take a different road, and the old one is grass.`,
};
const OLD_WOUNDS = {
  'a trap at the peace meeting': (by) => `the wine that ${by} poisoned`,
  'a farmer escapes the mines': (by) => `the people whom ${by} sold to the mines`,
  'somebody is blamed': (by) => `the neighbors whom ${by} drove out or killed`,
  'a lie comes out': (by) => `the lie of ${by}`,
  attack: (by, { betrayed }) => (betrayed ? `the day when ${by} changed sides` : `the dead of the war against ${by}`),
  'a held town rises': (by) => `the dead of the rising against ${by}`,
};
const AFTER = {
  'an old wound opens': (one) => `In ${one.land}, the old people tell about ${OLD_WOUNDS[one.about](one.other, one)}, ${one.years} years ago. ${from(one.names.who, one.land)} was looking for a reason against ${one.other}, and now everybody wants a war.`,
  'a held town rises': (one) => `The army of ${one.other} is away, and ${one.land} rises against its guards. ${one.free ? `${one.land} is free.` : `The guards of ${one.other} come back in time, and ${round(one.dead)} people die.`}`,
  'under protection': ({ land, other, how }) => (how === 'asks' ? `${land} is afraid, and asks ${other} to protect it.` : how === 'debt' ? `${land} cannot pay its debt to ${other}, and accepts its protection.` : `${other} offers to protect ${land}, and the town accepts.`),
  'a lender takes the sales': ({ land, other }) => `${land} does not pay its debt, so ${other} takes a part of what the town sells.`,
  'a debtor says no': ({ land, other }) => `${land} cannot pay its debt to ${other}, and does not want its protection.`,
  'a debt brings a quarrel': ({ land, other }) => `The debt of ${land} is not paid, and ${other} wants war.`,
  'a debt is refused': ({ land, other }) => `The new ruler of ${land} does not pay the debt to ${other}.`,
  'a town leaves its protector': ({ land, other, why }) => (why === 'gone' ? `${other} cannot protect ${land} anymore.` : `${land} does not want the protection of ${other} anymore, and sends nothing.`),
  'a town refuses': ({ land, other, way }) => `${land} lies between ${other} and ${way}, and refuses both protection and a pact. ${other} cuts a part of its food.`,
  'a small quarrel': (one) => `A small quarrel about ${one.land} brings its protector ${one.to} into a war with ${one.other}. Nobody wanted this war.`,
  'a helper stays': (one) => `${one.names.who} comes with fighters to protect ${one.land} against bandits, and does not leave. ${one.other} holds the keys of the gate now.`,
  'a peace with one hard sentence': (one) => `${one.land} and ${one.other} are too tired to talk about the worst point. They sign a paper that each side reads differently.`,
  'the old peace is read again': (one) => `The children in ${one.land} and ${one.other} read the old peace again after ${one.years} years, and fight for one sentence.`,
  'the peace comes too late': (one) => `The rulers of ${one.land} and ${one.other} agree on a peace, but the letter arrives after the battle. ${round(one.dead)} people die in a war that is already over. Each side says that the other one had the letter.`,
  'a lie sets two towns against each other': (one) => `${one.names.who} fears a larger neighbor, and tells a lie about ${one.to} in ${one.other}. Now ${one.other} and ${one.to} are enemies.`,
  'a lie comes out': (one) => `After ${one.years > 1 ? `${one.years} years` : 'a year'}, ${one.other} and ${one.to} learn that ${one.land} lied to them. They make peace, and both hate ${one.land}.`,
  'a gate opens from inside': (one) => `In ${one.land}, ${one.names.who} opens a gate at night for ${one.other}, ${one.why === 'hate' ? 'out of hate for the ruler' : 'out of love for people outside'}.`,
};
const WISHES = {
  'the fishing families close the Mere': () => 'The fishing families stop their own quarrels and close the Mere. No grain and no wood come to the water.',
  'the Mere opens again': () => 'At the dark noon, the fishing families and the lords of the coast meet at Selmarc. The Mere opens again.',
  'an old ruler settles a feud': (one) => `${one.names.who} of ${one.land} is old, and wants to end the feud with ${one.other} before death.`,
  'a feast starts a war': (one) => `${one.land} has many good years, and the young people have no land. After a feast, they march to ${one.other}.`,
  'the guards are the bandits': (one) => `The guards of a caravan to ${one.land} are bandits. ${one.warns ? 'One of them warns the traders.' : 'The caravan is lost.'} ${one.land} gives strangers no work anymore.`,
};
export const TELLS = { ...TROUBLES_TOLD, ...HEROES_TOLD, ...SMALL, ...WISHES, ...LAND, ...CROWDS, ...AFTER, ...DEEDS, ...CLANS, ...VILLAGES, ...PLACES_TOLD, ...MOVES, ...FOREST, ...TRADE, ...PRISONERS, ...JUDGES, ...ANIMALS, ...PEOPLE, ...HEART, ...ORDERS, ...MAGIC, ...KINGS, ...FAITH, ...CHANGES };

// What a hired company does in a fight.
const hiredFor = ({ company, by, side, changes, offer }) => {
  if (changes) return `${by} pays the company ${company}, but its captain goes over to ${side} before the fight. `;
  const hire = `${by} pays the company ${company} to fight. `;
  if (!offer) return hire;
  if (!offer.takes) return `${hire}${offer.from} offers it more to stay out, and its captain says no. `;
  return `${hire}${offer.from} pays it more to stay out, and ${offer.fights ? 'its captain takes the coins and fights all the same' : 'it does not fight'}. `;
};
// How many years pass before the chronicle tells such a thing again.
const SELDOM = { 'a guild gets a name': 15, 'a guild sells cheaper': 20, 'a guild pays bandits': 15, 'two guilds marry': 10, 'a guild leaves': 10, 'a guild raises prices': 10, 'a guild stops exports': 10, 'a guild refuses a toll': 15, 'a guild falls': 15, 'a guild sends a company': 10, 'an army on the way': 5, 'an old wound opens': 8, 'somebody says no': 8, 'under protection': 6, 'a lender takes the sales': 12, 'a debtor says no': 12, 'a debt brings a quarrel': 10, 'a debt is refused': 8, 'a town leaves its protector': 10, 'a town refuses': 8, 'a new mill or ditch': 8, 'a child becomes a priest': 8, 'somebody comes back': 3, 'two rulers become friends': 15, 'two houses promise their children': 10, 'a child of the dead': 12, 'hunger in the free villages': 20, 'free villages swear to a lord': 25, 'a lord takes free villages': 20, 'villages leave a lord': 20, 'bandits rob free villages': 30, 'a grove fights the cutters': 15, 'the cutters go to another edge': 20, 'a town goes ashore': 15, 'a hungry winter': 30, 'two clans fight for a field': 30, 'a clan robs a town': 40, 'empty tanks': 30, 'a clan shares its water': 60, 'two clans fight for water': 40, 'hunters find a hidden place': 25, 'a pact': 6, 'a pact ends': 20, 'brigands rob villages': 12, 'an order takes a road': 12, 'brigands attack a road': 12, 'an order frees a road': 12, 'the tradition is broken': 40, 'foot soldiers': 25, 'false knights': 30, 'the bearers duel': 15, 'an election': 25, 'a child follows': 10, 'a famous sword': 12, 'the hunt for the druids': 25, 'the cabal finds a wizard': 25, 'the wrong books burn': 40, 'an order collects white stones': 12, 'the sea people burn the rafts': 30, 'towns leave a realm': 15, 'a sickness in a town': 40, 'a ruler names the head monk': 40, 'a ransom': 12, 'soldiers leave': 12, 'prisoners go to the mines': 20, 'hunters come to the road': 10, 'too many Pascol': 20, 'a judgement': 10, 'a held town rises': 12, 'a small quarrel': 15, 'a helper stays': 10, 'a peace with one hard sentence': 15, 'the peace comes too late': 20, 'a lie sets two towns against each other': 15, 'a gate opens from inside': 10, 'a crowd without weapons': 8, 'the villages follow': 10, 'a dead leader': 15, 'the new rulers become hard': 15, 'somebody is blamed': 20, 'a town walks away': 10, 'strangers stay one winter': 25, 'a great building falls': 15, 'a mayor against the council': 15, 'a camp becomes a town': 10, 'a war kills the water': 15, 'a far settlement learns to fight': 30, 'a company robs': 20, 'a company moves': 15, 'a town hires a company': 8, 'a company ends': 6, 'a company starts': 4, 'two companies fight': 4, 'a clan robs metal carts': 25, 'people move': 10, 'a lord keeps the people': 15, 'leaves to train': 30, 'sets out for an order': 30, 'joins an order': 20, 'an order says no': 40, 'knights leave': 4, 'a hunt': 6, ...Object.fromEntries(Object.keys(SMALL).map((what) => [what, 10])) };
// The families of the great cities fight for their seats as often as the lords, but the chronicle tells only a few times.
// A ruler whom nobody buys back can return years later, so the reader must know it.
const isSmall = ({ what, title }) => what !== 'nobody pays the ransom' && /^(Keeps|Head)/.test(title ?? '');

// Who broke the word, except the ones who changed sides.
const left = (broken = []) => broken.filter(({ how }) => how !== 'betrays').map(({ name, to, how }) => (how === 'attacks' ? `${name} breaks its own word with this. ` : `${name} swore to help ${to}, but stays at home. `)).join('');

export const TOLD = {
  rising: ({ land, ruler, how, dead, next, hanged, crime }) => `${hanged ? `${hanged} of ${land} ${crime}, and hangs in front of the whole town. The people say that a rich person would live, and` : `The hungry people of ${land}`} rise against ${ruler || 'the council'}. ${{ 'gives in': hanged ? 'The ruler says in front of everybody that the judgement was wrong, and they go home.' : 'The stores open, and they go home.', 'beats them': `The guards kill ${round(dead)} of them, and the leaders hang in public.`, falls: `${round(dead)} people die${next ? `. ${ruler} ${next.end}. ${newRuler(next)}` : ', and somebody else decides now.'}` }[how]}`,
  attack: ({ land, who, won, town, villages, duel, dead, hungry, child, empty, hates, ally, price, metal, back, way, broken = [], against, fallen, leaders, grain, debt, companies = [] }) => `${companies.map(hiredFor).join('')}${empty ? `While ${land} fights against ${empty}, ` : ''}${who} attacks ${land}, because ${debt ? 'the debt is not paid' : grain ? 'it is hungry, and has no coins for grain' : back ? 'it wants the town under its protection again' : way ? `the town lies between it and ${way}` : price ? 'this city pays too little for the grain' : ally ? `it swore this to ${ally}` : empty ? `${hates ? 'it hates this town, and ' : ''}its fighters are away` : metal ? 'it wants the metal' : hungry ? 'it is hungry and weak' : child ? 'a child sits on the seat there' : 'its new ruler is still weak'}. ${Object.entries(against).map(([name, { friend, enemy, likes, sworn, betrays }]) => (betrays ? `${name} swore to help ${enemy}, but changes sides and fights for ${friend}. ` : `${name} comes to help ${friend}, ${sworn ? 'as it swore' : `because ${likes ? 'the two towns are friends' : `it hates ${enemy}`}`}. `)).join('')}${left(broken)}${duel ? 'A duel decides it. ' : ''}${town ? `${who} takes the town.` : villages ? `${who} wins, and takes ${villages > 1 ? 'some villages' : 'a village'}.` : won ? `${who} wins.` : empty && !duel ? `They come home in time, and ${who} must leave.` : `${who} loses.`}${sum(Object.values(dead), Number) < 10 ? '' : ` ${round(sum(Object.values(dead), Number))} people die.`}${fallen.map((side) => ` ${fullName(leaders[side])}, who leads ${side}, falls.`).join('')}`,
  'an army on the way': ({ who, land, carts, fields, home }) => `On the way to ${land}, ${carts ? `fighters of ${carts} take the army carts of ${who}. ` : ''}${fields.length ? `${carts ? 'The' : 'the'} army of ${who} takes grain from the fields of ${list(fields)}. ` : ''}${home ? `Without food, it goes home.` : ''}`.trim(),
  raid: ({ land, tons }) => `Bandits rob the carts and the stores of ${land}, and take ${round(tons)} tons of grain.`,
};

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const luck = chance(+(argv[2] ?? 1));
  const told = {};
  // A long hunger is told once in five years, and small raids once in twenty.
  const isNew = (what, year, years) => { const news = !(told[what] > year - years); if (news) told[what] = year; return news; };
  let food = withPreset(firstFood(), argv[3]);
  if (argv[4] === 'heroes') withHeroes(food);
  for (let year = 1; year <= YEARS; year++) {
    const [first, second] = [0, 1].map(() => { const end = harvest(food, luck); food = end.food; return end; });
    const events = [...first.events, ...second.events];
    const hungry = new Set(events.filter(({ what }) => what === 'hunger').map(({ land }) => land));
    const lines = Object.keys(WHERE).map((region) => [region, hungerAsText(region, events)]).filter(([region, text]) => text && isNew(region, year, 5)).map(([, text]) => text);
    for (const { ruler, land, to, tons, region } of events.filter((one) => one.what === 'shares' && one.tons >= 200 && !hungry.has(one.to))) if (isNew(`help ${region}`, year, 15)) lines.push(`${ruled({ ruler, land })} sends ${round(tons)} tons of grain to ${to}, and nobody dies of hunger there.`);
    for (const event of events) if (TELLS[event.what]) {
      const line = TELLS[event.what](event);
      const years = isSmall(event) ? 15 : SELDOM[event.what];
      if (line && (!years || isNew(isSmall(event) ? 'small seats' : event.what, year, years))) lines.push(line);
    // There are hundreds of small towns, so the chronicle tells only one of their revolts in three years.
    } else if (event.what === 'rising' && !isCity(event.land) && !isNew('a small rising', year, 3)) continue;
    else if (TOLD[event.what] && (event.what !== 'raid' || (hungry.has(event.land) && event.tons >= 100 && isNew(`raid ${event.region}`, year, 20)))) lines.push(TOLD[event.what](event));
    for (const line of lines) console.log(`${(FIRST_YEAR + year - 1).toLocaleString('en')}: ${line}`);
    if (year % 20 === 0) {
      const orders = Object.values(food.orders.all).map(({ name, knights, foot }) => `${name} ${Math.round(knights)}${foot ? ` and ${round(foot)} soldiers` : ''}`);
      console.log(`  Knights after ${year} years: ${list(orders)}.`);
    }
    if (year % 10 === 0) {
      const people = Object.keys(WHERE).map((region) => `${round(sum(food.lands.filter((land) => land.region === region), (land) => land.people))} ${WHERE[region]}`);
      console.log(`  After ${year} years: bread at the Mere costs ${atTheMere(food).toFixed(1)} times as much as in 1,041. The fields of Varagne get ${Math.round(Math.min(1, second.supply) * 100)} of 100 stones that they need. People: ${list(people)}.\n`);
    }
  }
  console.log(`Bandits: ${list(Object.entries(food.bandits).map(([region, n]) => `${round(n)} ${WHERE[region]}`))}.`);
}
