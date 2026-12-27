// Decides a duel, blow by blow, with the rules of the five schools: wiki/pages/from-the-circle-to-the-fight.md
//
//   node world/duel.mjs Orora Carisa
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { chance } from './chance.mjs';
import { firstDay } from './lists.mjs';

// Each element feeds the next one, and beats the one after that.
const CIRCLE = ['wood', 'fire', 'earth', 'metal', 'water'];
const beats = (one, two) => (one + 2) % 5 === two;
const feeds = (one, two) => (one + 1) % 5 === two;

// Skill helps, but a wet stone or a blind moment can beat the best one.
const SKILL = 0.35;
const LIVING_SWORD = 1.15;
// Today, a surge is very rare. Nobody alive can do an ultimate.
const CAN_SURGE = 0.03;
const MOMENTUM_FOR_A_SURGE = 2, MOST_MOMENTUM = 5;
// One blow must be so much better than the other one to wound somebody.
const WOUNDS = 1.8;
const DEADLY = 3;

// When it goes to the death, nobody may give up.
// one, two: { name, strength, courage, cleverness, sword }. "sword" is the element of a living sword, or empty.
export function duel(one, two, luck, toTheDeath = false) {
  const sides = [one, two].map((who) => {
    const element = CIRCLE.findIndex((name) => who.sword?.startsWith(name));
    return { who, living: element >= 0, flow: element >= 0 ? element : CIRCLE.indexOf(luck.pick(CIRCLE)), momentum: 0, wounds: 0, surges: element >= 0 && luck.happens(CAN_SURGE) };
  });
  const turns = [];
  for (let blows = 1; ; blows++) {
    const power = sides.map((side, i) => {
      const other = sides[1 - i];
      let part = ((4 * side.who.strength + 3 * side.who.courage + 3 * side.who.cleverness) / 10) ** SKILL * luck.near(0.2, 1.8);
      part *= (1 + 0.06 * side.momentum) * 0.85 ** side.wounds * (side.living ? LIVING_SWORD : 1);
      if (beats(side.flow, other.flow)) part *= 1.2;
      if (feeds(side.flow, other.flow)) part *= 0.9;
      if (side.surges && side.momentum >= MOMENTUM_FOR_A_SURGE && luck.happens(0.5)) {
        side.momentum -= MOMENTUM_FOR_A_SURGE;
        part *= 1.6;
        turns.push(`the sword of ${side.who.name} breaks out in a surge, in the style of ${CIRCLE[side.flow]}`);
      }
      return part;
    });
    const [better, worse] = power[0] >= power[1] ? sides : [sides[1], sides[0]];
    if (Math.max(...power) / Math.min(...power) > WOUNDS) {
      worse.wounds++;
      worse.momentum = Math.max(0, worse.momentum - 1);
      const dies = worse.wounds >= DEADLY;
      if (dies || (!toTheDeath && luck.happens(0.05 * worse.wounds * (11 - worse.who.courage)))) {
        return { winner: better.who.name, loser: worse.who.name, end: dies ? 'dies' : 'gives up', blows, wounds: better.wounds, turns };
      }
    }
    // The next step in the circle gives momentum. A clever fighter finds it more often.
    for (const side of sides) {
      if (!luck.happens(0.4 + 0.05 * side.who.cleverness)) continue;
      side.flow = (side.flow + 1) % 5;
      side.momentum = Math.min(MOST_MOMENTUM, side.momentum + 1);
    }
  }
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const people = firstDay('people');
  const [one, two] = argv.slice(2).map((name) => {
    const found = people.find((person) => person.name === name);
    if (!found) throw new Error(`Nobody on the first day has the name ${name}`);
    return { ...found, strength: +found.strength, courage: +found.courage, cleverness: +found.cleverness };
  });
  const ends = Array.from({ length: 1000 }, (_, i) => duel(one, two, chance(i + 1)));
  const { winner, loser, end, blows, wounds, turns } = ends[0];
  console.log(`After ${blows} blows, ${loser} ${end}. ${winner} has ${wounds} wounds.${turns.map((turn) => ` In this duel, ${turn}.`).join('')}`);
  console.log(`Of 1,000 such duels, ${one.name} wins ${ends.filter((duel) => duel.winner === one.name).length}. In ${ends.filter((duel) => duel.end === 'dies').length}, somebody dies.`);
}
