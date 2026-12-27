// Two armies meet, and their leaders let two people decide in a duel. Nobody else dies. Sometimes the loser breaks the promise.
import { duel } from './duel.mjs';
import { compare } from './battle.mjs';

const COURT_KNIGHT = { strength: 7, courage: 6, cleverness: 5, loyalty: 6, sword: '' };
const skill = ({ strength, courage, cleverness, sword }) => (4 * strength + 3 * courage + 3 * cleverness) * (sword ? 1.3 : 1);

// The best sword bearer fights. A lord has none, so a knight of the court fights, or the lord in person when this is better.
function champion(side) {
  const others = side.bearers.length ? side.bearers : [{ ...COURT_KNIGHT, name: `a knight of ${side.name}` }];
  return [...others, side.leader].reduce((best, one) => (skill(one) > skill(best) ? one : best));
}

// The stronger army has less reason to say yes, and a brave leader says it more often.
const accepts = (side, enemy) => Math.min(1, 0.09 * side.leader.courage * Math.min(1, 1 / compare(side, enemy)) ** 2);

export function challenge(attacker, defender, luck) {
  if (!attacker.leader || !defender.leader) return null;
  if (!luck.happens(accepts(attacker, defender) * accepts(defender, attacker))) return null;
  const sides = [attacker, defender];
  const champions = sides.map(champion);
  const fight = duel(...champions, luck);
  const lost = fight.winner === champions[0].name ? defender : attacker;
  // A leader with little loyalty sends the army anyway. The people do not like it.
  const kept = !luck.happens(0.05 * (10 - lost.leader.loyalty));
  // The winner takes a living sword of the loser.
  const { sword } = champions.find(({ name }) => name === fight.loser);
  return { champions: champions.map(({ name }, i) => (name.includes(sides[i].name) ? name : `${name} of ${sides[i].name}`)), fight, sword: sword.split(' ')[0], winner: sides.find((side) => side !== lost).name, loser: lost.name, kept };
}
