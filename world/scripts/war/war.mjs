// One war from the start to the end: who is attacked, how it goes, and how long the town obeys. It puts the scripts of war together.
//
//   node world/scripts/war/war.mjs Lirost      five wars that Lirost could start on the first day
//   node world/scripts/war/war.mjs Lirost 40   the same, from another seed on
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { army, arrives, defence, join, part, protectorOf, pullers, size } from './army.mjs';
import { battle, compare } from './battle.mjs';
import { challenge } from './challenge.mjs';
import { chance } from '../shared/chance.mjs';
import { year } from '../realms/hold.mjs';
import { life, lifeAsText } from './duelist.mjs';
import { firstDay } from '../shared/lists.mjs';
import { siege, supply } from './siege.mjs';
import { fed, SHORT_SIEGE } from './supply.mjs';
import { targets } from './target.mjs';

// So many villages change their owner after a won war. Often it is none.
const VILLAGES = 2;
// An army storms the walls when it thinks that it is stronger. A weaker one waits outside, if it can close the town.
const STORMS = 1.05;
const YEARS = 100;
const HUNGRY_DAYS = 40;

// When the fighters of a town are away, only the guards and the old people stand on the walls.
const STAY = 0.25;
const leaves = (side) => ({ ...side, fighters: { ...part(side.fighters, STAY), soldiers: side.fighters.soldiers } });

// With an aim, the lord attacks this one. A hungry enemy has less hope and nearly no store. "leaders" gives the leaders of a later year,
// "helps" the armies of others who stand with a side, and "roads" what happened to an army on the way.
// Rule: war 10.
export function war(who, holds, luck, { now = {}, aim = luck.pick(targets(who, holds, now), ({ wish }) => wish ** 2), hungry = false, empty = false, leaders = {}, helps = {}, roads = {} } = {}) {
  const led = (side) => {
    const all = helps[side.name] ? { ...join(side.name, [side, ...helps[side.name]]), leader: side.leader } : side;
    const own = roads[side.name] ? fed(all, roads[side.name], roads[side.name].cuts) : all;
    return leaders[side.name] ? { ...own, leader: leaders[side.name] } : own;
  };
  const weak = (side) => (hungry ? { ...led(side), hope: Math.max(1, side.hope - 2), foodDays: HUNGRY_DAYS } : led(side));
  if (!aim.villages) return { aim, ...attack(led(arrives(who, aim.town, aim.km, holds, now)), weak(empty ? leaves(defence(aim.town, now)) : defence(aim.town, now)), aim.town, aim.km, luck, now) };

  const [comes, waits] = [led(army(who, aim.km, now)), weak(army(aim.town, aim.km, now))];
  // So far from home, everybody pulls a cart with food, and nobody is left to fight.
  if (!size(comes) || !size(waits)) return { aim, how: 'stays at home', won: false };
  const duel = challenge(comes, waits, luck, false, now);
  if (duel?.kept) return { aim, how: 'duel', duel, villages: VILLAGES, won: duel.winner === who };
  const fight = battle(...afterBrokenPromise(duel, comes, waits), luck);
  const won = fight.winner === who;
  const first = { aim, how: 'field', duel, fight, villages: VILLAGES, won };
  // A brave leader goes on to the town at once.
  if (!won || !luck.happens(0.5 + 0.05 * (fight.sides[0].left.leader?.courage ?? 0))) return first;

  // On the longer way, more people must pull carts. The guards wait there, with everybody who ran home.
  const [winner, loser] = [who, aim.town].map((name) => fight.sides.find((side) => side.name === name).left);
  const guards = army(aim.town, 0, now);
  const share = (1 - pullers(2 * comes.days)) / (1 - pullers(comes.days));
  const goesOn = { ...winner, days: 2 * comes.days, fighters: part(winner.fighters, share) };
  const behindWalls = { ...loser, days: 0, carts: 0, walls: guards.walls, fighters: { ...loser.fighters, soldiers: guards.fighters.soldiers } };
  return { ...first, then: attack(goesOn, behindWalls, aim.town, 2 * aim.km, luck, now) };
}

export function attack(comes, waits, town, km, luck, now = {}) {
  // An army that is too weak for the walls and too small to close the town does not go there.
  const how = compare(comes, waits) >= STORMS ? 'storm' : size(comes) * (1 - supply(km)) > size(waits) ? 'siege' : 'stays at home';
  if (how === 'stays at home') return { how, won: false };
  const duel = challenge(comes, waits, luck, true, now);
  if (duel?.kept) return { how: 'duel', duel, won: duel.winner === comes.name };
  if (how === 'siege') {
    // Places on the way attack the carts to the camp.
    const camp = siege(comes.cuts?.() ? { ...comes, siege: SHORT_SIEGE } : comes, waits, town, km, luck);
    return { how, duel, camp, won: camp.falls };
  }
  const fight = battle(...afterBrokenPromise(duel, comes, waits), luck);
  return { how, duel, fight, won: fight.winner === comes.name };
}

// People fight with less hope for a leader who broke a promise.
// Rule: war 14.
const afterBrokenPromise = (duel, ...sides) => sides.map((side) => (duel?.loser === side.name ? { ...side, hope: Math.max(1, side.hope - 3) } : side));

const towns = firstDay('places');

// How long the taken town obeys. After 100 years, nobody remembers another ruler.
export function rule(aim, km, luck, now = {}) {
  const people = +towns.find(({ place }) => place === aim.town).people;
  let held = { km, people, guard: Math.round(people * 0.03), loyalty: Math.min(4, defence(aim.town, now).loyalty), years: 0, byForce: true, wanted: protectorOf(aim.town, now) ? 6 : 2 };
  while (held.years < YEARS) {
    held = year(held, luck);
    if (held.event !== 'obeys') return held;
  }
  return held;
}

// What happens in a war, one step after the other, with the days of a siege.
export const course = ({ how, camp, then }) => [{ how, camp }, ...(then ? [then] : [])].map(({ how, camp }) => (camp ? { how, days: camp.days, end: camp.how } : { how }));

const told = ({ duel, fight, camp }) => [
  ...(duel ? [`The leaders let two people decide: ${duel.called.join(' against ').replace(/,$/, '')}. After ${duel.fight.lasts}, ${duel.fight.loser} ${duel.fight.end}.${duel.sword ? ` The sword of ${duel.sword} goes to the winner.` : ''}${duel.squire ? ` The squire ${duel.squire} takes the sword from the ground and walks home with it.` : ''}`, duel.kept ? `${duel.loser} keeps the promise.` : `But ${duel.loser} breaks the promise, and the armies fight.`] : []),
  ...(fight ? [`${fight.winner} wins after ${fight.hours} hours. Why: ${fight.why.join(', ')}.`, ...fight.turns.map((turn) => `${turn[0].toUpperCase()}${turn.slice(1)}.`), `${fight.loser} ${fight.ran ? 'runs' : 'leaves in order'}. Dead: ${fight.sides.map((side) => `${side.name} ${side.dead} of ${side.came}`).join(', ')}.`] : []),
  ...(camp ? [{ hunger: `After ${camp.days} days, there is no food left behind the walls, and the town opens.`, traitor: `After ${camp.days} days, somebody opens a gate at night.`, harvest: 'After half a year, the farmers go home for the harvest, and the town still stands.', 'no food': `After ${camp.days} days, the camp has no food left, and the army goes home.`, 'too few': `After ${camp.days} days, too few people are left around the walls. They go home.` }[camp.how]] : []),
];

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const [who, first = 1] = argv.slice(2);
  for (let seed = +first; seed < +first + 5; seed++) {
    const luck = chance(seed);
    const { aim, villages, then, ...start } = war(who, [], luck);
    const quarrel = aim.hate >= 5 ? ', because of an old quarrel' : '';
    const lines = [
      start.how === 'stays at home' ? `${who} wants ${aim.town}, but counts its fighters and stays at home.`
        : villages ? `${who} fights ${aim.town} for the villages between them${quarrel}.` : `${who} goes to ${aim.town}, ${aim.km} km away${quarrel}.`,
      ...told(start),
    ];
    if (villages && start.won) lines.push(`${who} takes ${villages} villages.`);
    if (then) lines.push(...(then.how === 'stays at home' ? [`The walls of ${aim.town} are too strong, so ${who} goes home.`] : [`${who} goes on to ${aim.town}.`, ...told(then)]));
    if (villages ? then?.won : start.won) {
      const { event, years, helpAfterDays } = rule(aim, villages ? 2 * aim.km : aim.km, luck);
      lines.push(event === 'obeys' ? `${aim.town} still obeys after ${YEARS} years.` : `In year ${years}, ${aim.town} ${event}. An army of ${who} can be there after ${helpAfterDays} days.`);
    }
    // A knight of the court who won the duel is famous now.
    const last = then?.duel ?? start.duel;
    if (last?.best.is === 'court' && last.kept) lines.push(`${last.best.name} after the duel: ${lifeAsText(life(last.best, last.winner === who && (then?.how === 'duel' || !villages ? aim.town : 'villages'), luck))}`);
    console.log(`${seed}. ${lines.join(' ')}\n`);
  }
}
