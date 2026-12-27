// Two armies meet, and their leaders let two people decide in a duel. Nobody else dies. Sometimes the loser breaks the promise.
import { compare } from './battle.mjs';
import { duel } from './duel.mjs';
import { called, champion } from './duelist.mjs';

// The stronger army has less reason to say yes, and a brave leader says it more often.
const accepts = (side, enemy) => Math.min(1, 0.09 * side.leader.courage * Math.min(1, 1 / compare(side, enemy)) ** 2);

// About half of the duels end with a death. When less depends on the duel, or on the people in it, nobody stops them.
const toTheDeath = (champions, forTown) => (forTown ? 0 : 0.15) + 0.15 * champions.filter(({ is }) => is === 'court').length;

export function challenge(attacker, defender, luck, forTown = false) {
  if (!attacker.leader || !defender.leader) return null;
  if (!luck.happens(accepts(attacker, defender) * accepts(defender, attacker))) return null;
  const sides = [attacker, defender];
  const first = champion(attacker, {}, luck);
  const champions = [first, champion(defender, first, luck)];
  const fight = duel(...champions, luck, luck.happens(toTheDeath(champions, forTown)));
  const won = champions.findIndex(({ name }) => name === fight.winner);
  const lost = sides[1 - won];
  // A leader with little loyalty sends the army anyway. It is harder to do this to a leader who fought in person.
  const kept = !luck.happens(0.05 * (10 - lost.leader.loyalty) * (champions[won].is === 'ruler' ? 0.5 : 1));
  // The winner takes a living sword of the loser.
  const sword = champions[1 - won].sword.split(' ')[0];
  return { champions, called: champions.map((one, i) => called(one, sides[i].name)), fight, sword, best: champions[won], winner: sides[won].name, loser: lost.name, kept };
}
