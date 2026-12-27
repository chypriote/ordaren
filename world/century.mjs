// Tells what happens in a hundred years, year by year: hunger, wars for grain, and the people who rule.
//
//   node world/century.mjs       a hundred years
//   node world/century.mjs 40    the same, from another seed
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { chance } from './chance.mjs';
import { firstFood, harvest } from './food.mjs';
import { fullName } from './people.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const YEARS = 100, FIRST_YEAR = 1041;
const round = (n) => (n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 100) * 100).toLocaleString('en');
const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const WHERE = { Tranelle: 'around the Mere', Varagne: 'in Varagne', Neresol: 'in Neresol', 'the crevices': 'in the crevices' };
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
const isLord = ({ title }) => /^(duke|count|lord)\b/.test(title);
const isGreat = ({ title }) => /^(duke|count|lord|Rules|Keeps the|Leader of|Head of)\b/.test(title);

// What the chronicle tells about the people with a name. The rest happens too, but it stays small.
const PEOPLE = {
  'heirs fight': (one) => isGreat(one) && `${one.names.before}, ${seatName(one.title)}, is dead. ${one.names[one.who === one.heir ? 'who' : 'loser']} is the heir, but ${one.names[one.who === one.heir ? 'loser' : 'who']} wants the seat too. ${one.byDuel ? 'A duel decides it' : 'They fight for it at night'}, and ${one.names.who} wins. ${loses(one.end, one.names.loser)}`,
  'a child follows': (one) => /^duke/.test(one.title) && `${one.names.before}, ${seatName(one.title)}, is dead. ${one.names.who} is still a child, so ${one.names.regent} rules until the child is grown up.`,
  'the regent does not leave': (one) => isGreat(one) && `${one.names.child} is grown up, but ${one.names.regent}, who decided in ${one.land} for the child, does not leave. ${one.byDuel ? 'They fight a duel' : 'They fight in the house'}, and ${one.names.who} wins. ${loses(one.end, one.names.loser)}`,
  'the family ends': (one) => isLord(one) && `${one.names.before}, ${seatName(one.title)}, is dead, and nobody of the family is left. ${one.names.who}, the strongest knight of the court, takes the seat.`,
  'one ruler for two': (one) => `${one.names.who} rules ${one.other}, and now also inherits ${one.land}.`,
  'somebody comes back': (one) => isGreat(one) && (one.won || one.end === 'dies') && `${one.names.who}, whose family lost ${one.land} ${one.years > 1 ? `${one.years} years` : 'a year'} ago, comes back with foreign fighters. ${one.won ? `${one.names.who} takes the seat. ${loses(one.end, one.names.holds)}` : `Nobody opens the gate, and ${one.names.who} dies.`}`,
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
// How many years pass before the chronicle tells such a thing again.
const SELDOM = { 'the bearers duel': 15, 'an election': 25, 'a child follows': 10 };
// The families of the great cities fight for their seats as often as the lords, but the chronicle tells only a few times.
const isSmall = ({ title }) => /^(Keeps|Head)/.test(title ?? '');

const TOLD = {
  rising: ({ land, ruler, how, dead, next }) => `The hungry people of ${land} rise against ${ruler || 'the council'}. ${{ 'gives in': 'The stores open, and they go home.', 'beats them': `The guards kill ${round(dead)} of them, and the leaders hang in public.`, falls: `${round(dead)} people die${next ? `. ${ruler} ${next.end}. ${newRuler(next)}` : ', and somebody else decides now.'}` }[how]}`,
  attack: ({ land, who, won, town, villages, duel, dead, hungry, child, fallen, leaders }) => `${who} attacks ${land}, because ${hungry ? 'it is hungry and weak' : child ? 'a child sits on the seat there' : 'its new ruler is still weak'}. ${duel ? 'A duel decides it. ' : ''}${town ? `${who} takes the town.` : villages ? `${who} wins, and takes ${villages} villages.` : won ? `${who} wins.` : `${who} loses.`}${duel ? '' : ` ${round(dead[who] + dead[land])} people die.`}${fallen.map((side) => ` ${fullName(leaders[side])}, who leads ${side}, falls.`).join('')}`,
  raid: ({ land, tons }) => `Bandits rob the carts and the stores of ${land}, and take ${round(tons)} tons of grain.`,
};

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const luck = chance(+(argv[2] ?? 1));
  const told = {};
  // A long hunger is told once in five years, and small raids once in twenty.
  const isNew = (what, year, years) => { const news = !(told[what] > year - years); if (news) told[what] = year; return news; };
  let food = firstFood();
  for (let year = 1; year <= YEARS; year++) {
    const [first, second] = [0, 1].map(() => { const end = harvest(food, luck); food = end.food; return end; });
    const events = [...first.events, ...second.events];
    const hungry = new Set(events.filter(({ what }) => what === 'hunger').map(({ land }) => land));
    const lines = Object.keys(WHERE).map((region) => [region, hungerAsText(region, events)]).filter(([region, text]) => text && isNew(region, year, 5)).map(([, text]) => text);
    for (const { ruler, land, to, tons, region } of events.filter((one) => one.what === 'shares' && one.tons >= 200 && !hungry.has(one.to))) if (isNew(`help ${region}`, year, 15)) lines.push(`${ruled({ ruler, land })} sends ${round(tons)} tons of grain to ${to}, and nobody dies of hunger there.`);
    for (const event of events) if (PEOPLE[event.what]) {
      const line = PEOPLE[event.what](event);
      const years = isSmall(event) ? 15 : SELDOM[event.what];
      if (line && (!years || isNew(isSmall(event) ? 'small seats' : event.what, year, years))) lines.push(line);
    } else if (TOLD[event.what] && (event.what !== 'raid' || (hungry.has(event.land) && event.tons >= 100 && isNew(`raid ${event.region}`, year, 20)))) lines.push(TOLD[event.what](event));
    for (const line of lines) console.log(`${(FIRST_YEAR + year - 1).toLocaleString('en')}: ${line}`);
    if (year % 10 === 0) {
      const people = Object.keys(WHERE).map((region) => `${round(sum(food.lands.filter((land) => land.region === region), (land) => land.people))} ${WHERE[region]}`);
      console.log(`  After ${year} years: bread at the Mere costs ${food.bread.toFixed(1)} times as much as in 1,041. The fields of Varagne get ${Math.round(Math.min(1, second.supply) * 100)} of 100 stones that they need. People: ${list(people)}.\n`);
    }
  }
  console.log(`Bandits: ${list(Object.entries(food.bandits).map(([region, n]) => `${round(n)} ${WHERE[region]}`))}.`);
}
