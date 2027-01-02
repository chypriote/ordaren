// Two armies meet, and their leaders let two people decide in a duel. Nobody else dies. Sometimes the loser breaks the promise.
import { compare } from './battle.mjs';
import { duel } from './duel.mjs';
import { called, champion } from './duelist.mjs';

// The stronger army has less reason to say yes, and a brave leader says it more often.
// Rule: war 11.
const accepts = (side, enemy) => Math.min(1, 0.09 * side.leader.courage * Math.min(1, 1 / compare(side, enemy)) ** 2);

// About half of the duels end with a death. When less depends on the duel, or on the people in it, nobody stops them.
// Rule: war 11.
const toTheDeath = (champions, forTown) => (forTown ? 0 : 0.15) + 0.15 * champions.filter(({ is }) => is === 'court').length;

// The false squire stands near with a sword too. Only few winners are faster.
const SQUIRE_IS_FASTER = 0.8;

// Rules: war 12, war 13.
export function challenge(attacker, defender, luck, forTown = false, now = {}) {
  if (!attacker.leader || !defender.leader) return null;
  if (!luck.happens(accepts(attacker, defender) * accepts(defender, attacker))) return null;
  const sides = [attacker, defender];
  const first = champion(attacker, { name: defender.leader.name }, luck, now);
  const champions = [first, champion(defender, first, luck, now)];
  const fight = duel(...champions, luck, luck.happens(toTheDeath(champions, forTown)));
  const won = champions.findIndex(({ name }) => name === fight.winner);
  const lost = sides[1 - won];
  // A leader with little loyalty sends the army anyway. It is harder to do this to a leader who fought in person.
  const kept = !luck.happens(0.05 * (10 - lost.leader.loyalty) * (champions[won].is === 'ruler' ? 0.5 : 1));
  // The winner takes a living sword of the loser. A paid knight who gives up keeps it, and after a death, the squire tries to bring it home.
  const beaten = champions[1 - won];
  const saved = beaten.squire && (fight.end !== 'dies' || luck.happens(SQUIRE_IS_FASTER));
  const sword = saved ? '' : beaten.sword.split(' ')[0];
  return { champions, called: champions.map((one, i) => called(one, sides[i].name)), fight, sword, squire: fight.end === 'dies' && saved ? beaten.squire : '', best: champions[won], winner: sides[won].name, loser: lost.name, kept };
}
