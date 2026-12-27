// One war from the start to the end: who is attacked, how it goes, and how long the town obeys. It puts the scripts of war together.
//
//   node world/war.mjs Lirost      five wars that Lirost could start on the first day
//   node world/war.mjs Lirost 40   the same, from another seed on
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { army, arrives, defence, protectorOf } from './army.mjs';
import { battle } from './battle.mjs';
import { chance } from './chance.mjs';
import { year } from './hold.mjs';
import { firstDay, rate } from './lists.mjs';
import { siege, supply } from './siege.mjs';
import { compare, targets } from './target.mjs';

const VILLAGES = rate('Villages that change their owner after a won war');
// An army storms the walls when it thinks that it is stronger. A weaker one waits outside, if it can close the town.
const STORMS = 1.05;
const YEARS = 30;

const size = ({ fighters }) => Object.values(fighters).reduce((all, n) => all + n, 0);

export function war(who, holds, luck) {
  const aim = luck.pick(targets(who, holds).slice(0, 5), ({ wish }) => wish ** 2);
  if (aim.villages) {
    const fight = battle(army(who, aim.km), army(aim.town, aim.km), luck);
    return { aim, how: 'field', fight, villages: VILLAGES, won: fight.winner === who };
  }
  const [comes, waits] = [arrives(who, aim.town, aim.km), defence(aim.town)];
  if (compare(comes, waits) >= STORMS) {
    const fight = battle(comes, waits, luck);
    return { aim, how: 'storm', fight, won: fight.winner === who };
  }
  if (size(comes) * (1 - supply(aim.km)) > size(waits)) {
    const camp = siege(comes, waits, aim.town, aim.km, luck);
    return { aim, how: 'siege', camp, won: camp.falls };
  }
  return { aim, how: 'stays at home', won: false };
}

const towns = firstDay('places');

// How long the taken town obeys, at most 30 years.
export function rule(aim, luck) {
  const people = +towns.find(({ place }) => place === aim.town).people;
  let held = { km: aim.km, people, guard: Math.round(people * 0.03), loyalty: Math.min(4, defence(aim.town).loyalty), years: 0, byForce: true, wanted: protectorOf(aim.town) ? 6 : 2 };
  while (held.years < YEARS) {
    held = year(held, luck);
    if (held.event !== 'obeys') return held;
  }
  return held;
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const [who, first = 1] = argv.slice(2);
  for (let seed = +first; seed < +first + 5; seed++) {
    const luck = chance(seed);
    const { aim, how, fight, camp, villages, won } = war(who, [], luck);
    const goes = villages ? `fights ${aim.town} for the villages between them` : `goes to ${aim.town}, ${aim.km} km away`;
    const lines = [how === 'stays at home' ? `${who} wants ${aim.town}, but counts its fighters and stays at home.` : `${who} ${goes}${aim.hate >= 5 ? ', because of an old quarrel' : ''}.`];
    if (fight) lines.push(`${fight.winner} wins after ${fight.hours} hours. Why: ${fight.why.join(', ')}.`, ...fight.turns.map((turn) => `${turn}.`), `${fight.loser} ${fight.ran ? 'runs' : 'leaves in order'}. Dead: ${fight.sides.map((side) => `${side.name} ${side.dead} of ${side.came}`).join(', ')}.`);
    if (camp) lines.push({ hunger: `After ${camp.days} days, there is no food left behind the walls, and the town opens.`, traitor: `After ${camp.days} days, somebody opens a gate at night.`, harvest: 'After half a year, the farmers go home for the harvest, and the town still stands.', 'too few': `After ${camp.days} days, too few people are left around the walls. They go home.` }[camp.how]);
    if (won && villages) lines.push(`${villages} villages change their owner.`);
    if (won && !villages) {
      const { event, years, helpAfterDays } = rule(aim, luck);
      lines.push(event === 'obeys' ? `${aim.town} still obeys after ${YEARS} years.` : `In year ${years}, ${aim.town} ${event}. An army of ${who} can be there after ${helpAfterDays} days.`);
    }
    console.log(`${seed}. ${lines.join(' ')}\n`);
  }
}
