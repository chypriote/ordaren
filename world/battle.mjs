// Decides one battle, hour by hour: who wins, who dies, who is caught, and why.
//
//   node world/battle.mjs Ferrun Foscar          Ferrun attacks Foscar, which stands behind its walls
//   node world/battle.mjs Ferrun Foscar field    they meet halfway, on open land
//   node world/battle.mjs Ferrun Foscar field 7  the same, with another seed
//
// The number of fighters is only one part. Their weapons, training, leader, walls, the way that they walked, the great swords
// and chance count too. The side that loses its courage first has lost, also when it is larger.
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { army, distance } from './army.mjs';
import { chance } from './chance.mjs';
import { rate } from './lists.mjs';

// How much one fighter counts in a fight. A farmer has a spear and a wooden shield.
const WORTH = { farmers: 1, soldiers: 2, knights: 6, swords: 20 };
// Better armor: of 100 farmers who die, so many of the others would die in the same place.
const DIES = { farmers: 1, soldiers: 0.7, knights: 0.35, swords: 0.25 };
// A crowd is not as strong as its number, because the people in the back rows cannot fight.
const CROWD = 0.8;
// The part of the enemy that an equal side kills in one hour.
const DEAD_IN_AN_HOUR = 0.04;
// The part of its carts that a beaten army can bring home when everybody lives. With fewer survivors, it is less.
const BRINGS_HOME = { inOrder: 0.4, runs: 0.15 };
const PRISONERS = rate('Prisoners in a battle') / 100;

const sum = (fighters) => Object.values(fighters).reduce((all, n) => all + n, 0);
const times = (fighters, part) => Object.fromEntries(Object.entries(fighters).map(([kind, n]) => [kind, n * part(kind)]));

// Each reason why a side is strong, as a factor. 1 is normal.
export function strength(side) {
  const worth = Object.entries(side.fighters).reduce((all, [kind, n]) => all + n * WORTH[kind], 0);
  const people = Math.max(1, sum(side.fighters));
  return {
    'more fighters': people ** CROWD,
    'better fighters': (worth / people) ** CROWD,
    'more training': 0.6 + 0.08 * side.training,
    'a better plan': side.leader ? 0.8 + 0.04 * side.leader.cleverness : 0.8,
    'strong walls': side.walls ? 0.8 + 0.07 * side.walls : 1,
    'fresh legs': 1 - 0.25 * Math.min(1, side.days / 60),
  };
}
export const product = (factors) => Object.values(factors).reduce((all, factor) => all * factor, 1);

// How much a side can bear before it runs. 1 is normal.
const courage = (side) => 0.4 + 0.04 * (side.leader?.courage ?? 2) + 0.04 * side.loyalty + 0.04 * side.hope;

export function battle(attacker, defender, luck) {
  const sides = [attacker, defender].map((side) => ({
    ...side, came: sum(side.fighters), fighters: { ...side.fighters }, bears: courage(side), day: luck.near(0.6, 1.5), fallen: [], turns: [],
  }));
  const [a, d] = sides;
  const start = sides.map(strength);
  let hours = 0;

  while (a.bears > 0 && d.bears > 0) {
    hours++;
    const [ofA, ofD] = sides.map((side) => product(strength(side)) * side.day * luck.near(0.6, 1.4));
    hit(a, ofD / ofA);
    hit(d, ofA / ofD);
    duel(a, d, luck);
    for (const [side, enemy] of [[a, d], [d, a]]) leaderInDanger(side, enemy, luck);
  }

  const [winner, loser] = a.bears > d.bears ? [a, d] : [d, a];
  // A clever leader sees it coming and leads the people away in order. The others run, and most people die when they run.
  const ran = !loser.leader || !luck.happens(0.06 * loser.leader.cleverness);
  if (ran) loser.fighters = times(loser.fighters, (kind) => 1 - luck.near(0.05, 0.3) * DIES[kind]);
  const caught = Math.round(loser.came * PRISONERS);
  const fate = loser.leader && ran ? (luck.happens(0.15) ? 'dies' : luck.happens(0.3) ? 'is caught' : 'gets away') : 'gets away';
  if (loser.leader) (fate === 'dies' ? loser.fallen : []).push(loser.leader.name);

  const saved = Math.round((loser.carts ?? 0) * sum(loser.fighters) / loser.came * (ran ? BRINGS_HOME.runs : BRINGS_HOME.inOrder));

  return {
    winner: winner.name, loser: loser.name, hours, ran,
    why: why(winner, loser, start[sides.indexOf(winner)], start[sides.indexOf(loser)]),
    turns: [...a.turns, ...d.turns],
    sides: sides.map((side) => ({
      name: side.name, came: Math.round(side.came), dead: Math.round(side.came - sum(side.fighters)), fallen: side.fallen, caught: side === loser ? caught : 0,
    })),
    // The caravan is slow, so the winner takes most of it, with the food and the weapons.
    takes: (loser.carts ?? 0) - saved, saved,
    leader: loser.leader && { name: loser.leader.name, fate },
  };
}

function hit(side, power) {
  const before = sum(side.fighters);
  const part = Math.min(0.3, DEAD_IN_AN_HOUR * power);
  side.fighters = times(side.fighters, (kind) => 1 - part * DIES[kind]);
  side.bears -= 3 * (before - sum(side.fighters)) / side.came;
}

// Two people with a living sword look for each other. Everybody else steps back and watches.
function duel(a, d, luck) {
  if (!a.bearers.length || !d.bearers.length || !luck.happens(0.15)) return;
  const pair = [a, d].map((side) => ({ side, who: luck.pick(side.bearers) }));
  const skill = ({ who }) => (who.strength + who.courage + who.cleverness) * luck.near(0.5, 1.5);
  const [best, other] = skill(pair[0]) >= skill(pair[1]) ? pair : [pair[1], pair[0]];
  other.side.fighters.swords = Math.max(0, other.side.fighters.swords - 1);
  other.side.bears -= 0.12;
  falls(other.side, other.who);
  best.side.turns.push(`${best.who.name} of ${best.side.name} wins a duel against ${other.who.name} of ${other.side.name}`);
}

// A brave leader stands in the first row.
function leaderInDanger(side, enemy, luck) {
  if (!side.leader || !luck.happens(0.002 * side.leader.courage)) return;
  enemy.turns.push(`${side.leader.name}, who leads ${side.name}, falls`);
  falls(side, side.leader);
}

function falls(side, who) {
  side.fallen.push(who.name);
  side.bearers = side.bearers.filter(({ name }) => name !== who.name);
  if (side.leader?.name !== who.name) return;
  side.bears -= 0.3;
  side.leader = null;
}

// The one or two strongest reasons. When together they speak for the loser, it was a lucky day or a dead leader.
function why(winner, loser, ofWinner, ofLoser) {
  const reasons = Object.keys(ofWinner)
    .map((reason) => ({ reason, weight: Math.log(ofWinner[reason] / ofLoser[reason]) }))
    .filter(({ weight }) => weight > 0.1)
    .sort((one, two) => two.weight - one.weight).slice(0, 2).map(({ reason }) => reason);
  if (product(ofWinner) < product(ofLoser)) reasons.unshift(loser.leader ? 'a lucky day' : 'the other side lost its leader');
  return reasons.length ? reasons : ['a lucky day'];
}

function meet(one, two, field) {
  const km = distance(one, two);
  return [army(one, field ? km / 2 : km), army(two, field ? km / 2 : 0)];
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const [one, two, ...rest] = argv.slice(2);
  const field = rest.includes('field');
  const seed = +(rest.find((word) => /^\d+$/.test(word)) ?? 1);
  const { winner, loser, hours, ran, why: because, turns, sides, takes, saved, leader } = battle(...meet(one, two, field), chance(seed));
  const [came, dead] = ['came', 'dead'].map((what) => sides.map((side) => `${side.name} ${side[what]}`).join(', '));
  console.log(`${winner} wins against ${loser} after ${hours} hours. ${loser} ${ran ? 'runs' : 'leaves in order'}.
Why: ${because.join(', ')}
Came: ${came}
Dead: ${dead}
${turns.map((turn) => `${turn}.\n`).join('')}${takes ? `${winner} takes ${takes} carts with food and weapons, and ${loser} brings ${saved} home.\n` : ''}${leader ? `${leader.name}, who leads ${loser}, ${leader.fate}.` : ''}`);
  const won = Array.from({ length: 1000 }, (_, i) => battle(...meet(one, two, field), chance(i + 1))).filter((end) => end.winner === one).length;
  console.log(`Of 1,000 such battles, ${one} wins ${won}.`);
}
