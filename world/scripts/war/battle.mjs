// Decides one battle, hour by hour: who wins, who dies, who is caught, and why.
//
//   node world/scripts/war/battle.mjs Ferrun Foscar          Ferrun attacks Foscar, which stands behind its walls
//   node world/scripts/war/battle.mjs Ferrun Foscar field    they meet halfway, on open land
//   node world/scripts/war/battle.mjs Ferrun Foscar field 7  the same, with another seed
//
// The number of fighters is only one part. Their weapons, training, leader, walls, the way that they walked, the great swords
// and chance count too. The side that loses its courage first has lost, also when it is larger.
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { army, distance, part } from './army.mjs';
import { chance } from '../shared/chance.mjs';
import { duel } from './duel.mjs';

// How much one fighter counts in a fight. A farmer has a spear and a wooden shield.
const WORTH = { farmers: 1, soldiers: 2, knights: 6, swords: 20 };
// Better armor: of 100 farmers who die, so many of the others would die in the same place.
const DIES = { farmers: 1, soldiers: 0.7, knights: 0.35, swords: 0.25 };
// A crowd is not as strong as its number, because the people in the back rows cannot fight.
const CROWD = 0.8;
// The part of the enemy that an equal side kills in one hour.
const DEAD_IN_AN_HOUR = 0.04;
// The part of its carts that a beaten army can bring home when everybody lives. With fewer survivors, it is less.
// Rule: war 9.
const BRINGS_HOME = { inOrder: 0.4, runs: 0.15 };
const PRISONERS = 5 / 100;

const sum = (fighters) => Object.values(fighters).reduce((all, n) => all + n, 0);
const times = (fighters, lives) => Object.fromEntries(Object.entries(fighters).map(([kind, n]) => [kind, n * lives(kind)]));

// The part of its strength that a side without metal loses, because its weapons are worse.
const NO_METAL = 0.2;

// Each reason why a side is strong, as a factor. 1 is normal.
// Rule: war 6.
function strength(side) {
  const worth = Object.entries(side.fighters).reduce((all, [kind, n]) => all + n * WORTH[kind], 0);
  const people = Math.max(1, sum(side.fighters));
  return {
    'more fighters': people ** CROWD,
    'better fighters': (worth / people) ** CROWD,
    'more training': 0.6 + 0.08 * side.training,
    'better weapons': 1 - NO_METAL * (side.noMetal ?? 0),
    'a better plan': side.leader ? 0.8 + 0.04 * side.leader.cleverness : 0.8,
    'strong walls': side.walls ? 0.8 + 0.07 * side.walls : 1,
    'fresh legs': 1 - 0.25 * Math.min(1, side.days / 60),
  };
}
const product = (factors) => Object.values(factors).reduce((all, factor) => all * factor, 1);
// How much stronger one side is. 1 is equal, 2 is two times as strong.
export const compare = (one, two) => product(strength(one)) / product(strength(two));

// How much a side can bear before it runs. 1 is normal.
const courage = (side) => 0.4 + 0.04 * (side.leader?.courage ?? 2) + 0.04 * side.loyalty + 0.04 * side.hope;

export function battle(attacker, defender, luck) {
  const sides = [attacker, defender].map((side) => ({
    ...side, came: sum(side.fighters), fighters: { ...side.fighters }, bears: courage(side), day: luck.near(0.6, 1.5), fallen: [], turns: [], swords: [],
  }));
  const [a, d] = sides;
  const start = sides.map(strength);
  let hours = 0;

  while (a.bears > 0 && d.bears > 0) {
    hours++;
    const [ofA, ofD] = sides.map((side) => product(strength(side)) * side.day * luck.near(0.6, 1.4));
    hit(a, ofD / ofA);
    hit(d, ofA / ofD);
    meetInTheMiddle(a, d, luck);
    for (const [side, enemy] of [[a, d], [d, a]]) leaderInDanger(side, enemy, luck);
    // A side without fighters has lost. A few people can all fall in duels before they lose their courage.
    for (const side of sides) if (!sum(side.fighters)) side.bears = 0;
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
      name: side.name, came: Math.round(side.came), dead: Math.round(side.came - sum(side.fighters)), fallen: side.fallen, caught: side === loser ? caught : 0, swords: side.swords,
      // Who can go on from here.
      left: { ...side, fighters: part(side.fighters, 1), leader: side === loser && fate !== 'gets away' ? null : side.leader, hope: Math.max(1, side.hope - (side === loser ? 2 : 0)) },
    })),
    // The army carts are slow, so the winner takes most of it, with the food and the weapons.
    takes: (loser.carts ?? 0) - saved, saved,
    leader: loser.leader && { name: loser.leader.name, fate },
  };
}

// The people whom the winner catches: prisoners.mjs decides what happens with them.
export const caughtIn = ({ winner, loser, leader, sides }) => ({ winner, loser, leader, farmers: sides.find(({ name }) => name === loser).caught });

// Rule: war 7.
function hit(side, power) {
  const before = sum(side.fighters);
  const dead = Math.min(0.3, DEAD_IN_AN_HOUR * power);
  side.fighters = times(side.fighters, (kind) => 1 - dead * DIES[kind]);
  side.bears -= 3 * (before - sum(side.fighters)) / side.came;
}

// Two people with a living sword look for each other. Everybody else steps back and watches. The winner takes the sword.
function meetInTheMiddle(a, d, luck) {
  if (!a.bearers.length || !d.bearers.length || !luck.happens(0.15)) return;
  const pair = [a, d].map((side) => luck.pick(side.bearers));
  const { winner, end, turns } = duel(...pair, luck);
  const [best, other] = winner === pair[0].name ? [a, d] : [d, a];
  const [won, lost] = best === a ? pair : [pair[1], pair[0]];
  other.fighters.swords = Math.max(0, other.fighters.swords - 1);
  other.bears -= 0.12;
  leaves(other, lost, end === 'dies');
  best.turns.push(...turns, `${won.name} of ${best.name} wins a duel against ${lost.name} of ${other.name}, who ${end}, and takes the sword of ${lost.sword.split(' ')[0]}`);
  best.swords.push(lost.sword);
}

// A brave leader stands in the first row.
function leaderInDanger(side, enemy, luck) {
  if (!side.leader || !luck.happens(0.002 * side.leader.courage)) return;
  enemy.turns.push(`${side.leader.name}, who leads ${side.name}, falls`);
  leaves(side, side.leader, true);
}

// Rule: war 8.
function leaves(side, who, dies) {
  if (dies) side.fallen.push(who.name);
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
