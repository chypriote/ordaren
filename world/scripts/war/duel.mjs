// Decides a duel, move by move, with the rules of wiki/pages/rules-of-an-exchange.md and wiki/pages/how-a-sword-fight-works.md
//
//   node world/scripts/war/duel.mjs Orora Carisa
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { chance } from '../shared/chance.mjs';
import { firstPeople } from '../people/people.mjs';

// Each element feeds the next one, and beats the one after that.
const CIRCLE = ['wood', 'fire', 'earth', 'metal', 'water'];
const beats = (one, two) => (one + 2) % 5 === two;
const feeds = (one, two) => (one + 1) % 5 === two;

const SURGE_COSTS = 2, DEFENSE_COSTS = 1, MOST_MOMENTUM = 10;
// A fighter has so much force. A light hit or tired arms take 1, a heavy hit takes 2.
const FORCE = 10, LIGHT = 1, HEAVY = 2;
// How often a blow that lands finds a gap in the armor of an untrained body.
const FINDS = { bothQuick: 0.012, answer: 0.048, bothStrong: 0.036, breaks: 0.24, failed: 0.12 };
// A surge goes through plate, so most of them wound: through a parry, or together with a strong blow, or when it breaks a stance. The answer of a surge for defense can wound too.
const SURGE_FINDS = { parry: 0.65, strong: 0.2, breaks: 0.45, answer: 0.2 };
// So often a surge still breaks out when a quick blow hits first.
const BREAKS_OUT = 0.4;
// In the stance of the own sword, a surge is stronger. A court knight has only a breastplate and a helmet.
const OWN_STANCE = 1.25, LESS_ARMOR = 1.5;
// Some heavy hits end the duel at once.
const DEEP = 0.05;
const TIRED_BY_A_PARRY = 0.5, TIRED_BY_A_SURGE = 0.06;
// Who stays longer than this in one style becomes tired, because the living sword turns on its bearer. Only a strong blow that moves on or a clean step ends this.
const TOO_LONG = 10, TIRED_BY_STAYING = 0.1;
const BREAKS = 0.04, FIGHTS_ON_WITHOUT = 0.2;
// So often a last heavy hit kills, and not only ends the duel. About half of the duels between two armies end with a death.
const DIES = 0.8;
const SECONDS = 1.75;
const lasts = (blows) => { const minutes = Math.round(blows * SECONDS / 60); return minutes < 1 ? 'less than a minute' : minutes === 1 ? 'about a minute' : `about ${minutes} minutes`; };

// A beginner fails often, and a master about once in 100 moves.
const fails = (training) => 0.4 * (1 / 40) ** (training / 100);
// A trained body turns, so that the blow meets the plate.
const turns = (training) => 0.85 * 0.4 ** (training / 100);

const QUICK = { kind: 'quick' }, STRONG = { kind: 'strong' }, PARRY = { kind: 'parry' }, NOTHING = { kind: 'nothing' };
// A change of stance without a blow. A clean step goes into the style that beats the old one and costs momentum, a forced one into the style that it beats.
const CLEAN = { kind: 'step', to: 3, costs: 2, caught: { quick: 0.02, strong: 0.04, surge: 0.25 } }, FORCED = { kind: 'step', to: 2, costs: 0, caught: { quick: 0.07, strong: 0.09, surge: 0.6 } };
const FORWARD = { ...FORCED, to: 1 };
const surge = (move) => ({ ...move, surge: true });
const price = ({ kind, costs = 0, surge }) => (!surge ? costs : kind === 'parry' ? DEFENSE_COSTS : SURGE_COSTS);

// What one move does against another one: if it reaches the enemy, if it answers, if a surge strikes it, how often the blow of the enemy hurts, and how much.
export function meets(me, mine, enemy, comes) {
  const [wins, loses] = [beats(me.stance, enemy.stance), beats(enemy.stance, me.stance)];
  const against = `${mine.kind} ${comes.kind}`;
  const struck = Boolean(comes.surge);
  const broken = { struck, hurt: comes.surge ? SURGE_FINDS.breaks : FINDS.breaks, heavy: true };
  const result = {
    'quick quick': { hurt: FINDS.bothQuick },
    'quick strong': loses ? broken : comes.surge ? { hurt: BREAKS_OUT * SURGE_FINDS.parry, heavy: true } : {},
    'quick parry': { hurt: FINDS.answer },
    'strong quick': wins ? { reaches: true, hurt: FINDS.bothQuick } : { hurt: FINDS.answer },
    'strong strong': loses ? broken : { reaches: true, hurt: (comes.surge ? SURGE_FINDS.strong : FINDS.bothStrong) * (wins ? 0.5 : 1), heavy: true },
    // A surge for defense stops every normal blow, and every surge that does not beat it. When it stops a surge, it answers.
    'strong parry': comes.surge && !(mine.surge && wins) ? { hurt: mine.surge ? SURGE_FINDS.answer : 0, heavy: true } : feeds(me.stance, enemy.stance) && !mine.surge ? { hurt: FINDS.answer } : { reaches: true },
    'parry quick': { answers: true },
    'parry strong': mine.surge ? (loses && comes.surge ? broken : { answers: feeds(enemy.stance, me.stance) })
      : comes.surge ? { struck, hurt: SURGE_FINDS.parry, heavy: true } : loses ? broken : feeds(enemy.stance, me.stance) ? { answers: true } : { pushed: true },
    'nothing quick': { hurt: FINDS.failed },
    'nothing strong': { struck, hurt: comes.surge ? SURGE_FINDS.parry : FINDS.failed, heavy: true },
    'strong nothing': { reaches: true },
    'strong step': { reaches: true },
    'step quick': { hurt: mine.caught?.quick },
    'step strong': { hurt: comes.surge ? mine.caught?.surge : mine.caught?.strong, heavy: true },
  }[against] ?? {};
  return comes.surge && enemy.own === enemy.stance && result.hurt ? { ...result, hurt: result.hurt * OWN_STANCE } : result;
}

// The quick blow and the parry of metal give no sign.
export const hides = ({ stance }, { kind }) => CIRCLE[stance] === 'metal' && ['quick', 'parry'].includes(kind);

// A normal sword can break when the blades meet with force: my strong blow or my parry against a strong blow, or my strong blow against a surge for defense.
export const breaksIn = (mine, comes) => ['strong', 'parry'].includes(mine.kind) && (comes.kind === 'strong' || Boolean(comes.surge && mine.kind === 'strong'));
// Who loses when both are at the end: the one with less force, and chance decides when it is the same.
export const weaker = ([one, two], luck) => (one.force === two.force ? luck.pick([one, two]) : one.force < two.force ? one : two);

// Good fighters choose as well as the rules allow. So the script works out from the rules how often a fighter should take each move, for each pair of stances and each momentum.
// Two fighters play against each other in thought, and each one gives more weight to the moves that it regrets. In the end, no habit of the enemy wins against the result.
// A step backward is not here, because it is worse than every other move.
const MOVES = [QUICK, STRONG, PARRY, CLEAN, FORCED, FORWARD, surge(STRONG), surge(PARRY)];
const COUNTS = 4, LATER = 0.97, ROUNDS = 80, TRIES = 40;
const index = (between, mine, theirs) => (between * (COUNTS + 1) + mine) * (COUNTS + 1) + theirs;
const share = (all, can) => { const total = all.reduce((sum, one) => sum + one, 0), free = can.filter(Boolean).length; return all.map((one, i) => (total > 0 ? one / total : can[i] ? 1 / free : 0)); };
const loses = ({ hurt = 0, heavy, pushed }, move) => hurt * turns(40) * (heavy ? HEAVY + DEEP * (FORCE - HEAVY) : LIGHT) + (pushed ? TIRED_BY_A_PARRY : 0) + (move.surge ? TIRED_BY_A_SURGE : 0);
// The momentum after one exchange. A move is paid first, then the fighter gains 1, and a surge of the enemy takes 1.
export const counted = (momentum, move, { reaches, answers, struck }, most) => Math.max(0, Math.min(most, Math.max(0, momentum - price(move)) + (reaches || answers ? 1 : 0)) - (struck ? 1 : 0));

function solve(living) {
  const states = [], most = living.map((one) => (one ? COUNTS : 0));
  for (let between = 0; between < 5; between++) for (let mine = 0; mine <= most[0]; mine++) for (let theirs = 0; theirs <= most[1]; theirs++) {
    const [me, enemy] = [{ stance: 0 }, { stance: between }];
    const can = [mine, theirs].map((momentum, i) => MOVES.map((move) => !move.surge || (living[i] && momentum >= price(move))));
    const cells = MOVES.map((one) => MOVES.map((two) => {
      const [first, second] = [meets(me, one, enemy, two), meets(enemy, two, me, one)];
      const next = (between + (second.reaches ? 1 : two.to ?? 0) - (first.reaches ? 1 : one.to ?? 0) + 5) % 5;
      return { now: loses(second, two) - loses(first, one), next: index(next, counted(mine, one, first, most[0]), counted(theirs, two, second, most[1])) };
    }));
    states.push({ at: index(between, mine, theirs), can, cells, regrets: [MOVES.map(() => 0), MOVES.map(() => 0)], sums: [MOVES.map(() => 0), MOVES.map(() => 0)] });
  }
  const worth = new Float64Array(5 * (COUNTS + 1) ** 2);
  for (let round = 1; round <= ROUNDS; round++) {
    for (const state of states) {
      const { can, cells, regrets, sums } = state;
      state.pays = cells.map((row) => row.map(({ now, next }) => now + LATER * worth[next]));
      for (let i = 0; i < TRIES; i++) {
        const [mine, theirs] = regrets.map((all, side) => share(all, can[side]));
        const rows = state.pays.map((row) => row.reduce((sum, one, b) => sum + one * theirs[b], 0));
        state.value = rows.reduce((sum, one, a) => sum + one * mine[a], 0);
        MOVES.forEach((_, k) => {
          const column = state.pays.reduce((sum, row, a) => sum + row[k] * mine[a], 0);
          if (can[0][k]) regrets[0][k] = Math.max(0, regrets[0][k] + rows[k] - state.value);
          if (can[1][k]) regrets[1][k] = Math.max(0, regrets[1][k] - column + state.value);
          sums[0][k] += round * mine[k];
          sums[1][k] += round * theirs[k];
        });
      }
    }
    for (const { at, value } of states) worth[at] = value;
  }
  return new Map(states.map(({ at, can, sums, pays }) => [at, { can, pays, often: sums.map((all, side) => share(all, can[side])) }]));
}

const known = {};
// What a fighter plans, and the best answer when the fighter sees what comes.
function thinks(me, enemy) {
  const turned = !me.living && enemy.living, side = turned ? 1 : 0;
  const [one, two] = turned ? [enemy, me] : [me, enemy];
  const [mine, theirs] = [one, two].map(({ living, momentum }) => (living ? Math.min(COUNTS, momentum) : 0));
  const { can, pays, often } = (known[`${one.living} ${two.living}`] ??= solve([one.living, two.living])).get(index((two.stance - one.stance + 5) % 5, mine, theirs));
  const free = MOVES.map((_, i) => i).filter((i) => can[side][i]);
  const brave = (me.who.courage + 5) / 10.5;
  return {
    plan: (luck) => MOVES[luck.pick(free, (i) => often[side][i] * (MOVES[i].kind === 'strong' ? brave : 1))],
    answer: (comes) => {
      const value = (i) => (turned ? -pays[MOVES.indexOf(comes)][i] : pays[i][MOVES.indexOf(comes)]);
      return MOVES[free.reduce((best, i) => (value(i) > value(best) ? i : best))];
    },
  };
}

// When it goes to the death, nobody may give up.
// one, two: { name, strength, courage, cleverness, training, sword, deadSword }. "sword" is the element of a living sword, or empty.
// "deadSword" says that it is a dead great sword. Every other sword is a normal one. "habit" replaces the plan of a fighter, for a test.
// Rule: war 15.
export function duel(one, two, world, toTheDeath = false) {
  // A duel has its own chance, so a longer one does not change what happens in the rest of the world.
  const luck = chance(Math.floor(world.next() * 2 ** 32));
  const sides = [one, two].map((who) => {
    const element = CIRCLE.findIndex((name) => who.sword?.startsWith(name));
    return { who: { training: 40, ...who }, own: element, stays: 0, living: element >= 0, great: element >= 0 || Boolean(who.deadSword), stance: element >= 0 ? element : CIRCLE.indexOf(luck.pick(CIRCLE)), momentum: 0, force: FORCE, wounds: 0 };
  });
  const told = [];
  const sees = ({ who }, enemy, comes) => !hides(enemy, comes) && luck.happens(0.03 * who.cleverness * (0.5 + who.training / 100));
  const ends = (loser, end) => {
    const winner = sides.find((side) => side !== loser);
    return { winner: winner.who.name, loser: loser.who.name, end: toTheDeath ? 'dies' : end, blows, lasts: lasts(blows), wounds: winner.wounds, turns: told };
  };
  let blows = 0;
  for (;;) {
    blows++;
    const minds = sides.map((side, i) => thinks(side, sides[1 - i]));
    const planned = sides.map((side, i) => (side.who.habit ? MOVES.find((move) => side.who.habit(side) === `${move.surge ? 'surge ' : ''}${move.kind}`) : minds[i].plan(luck)));
    const moves = sides.map((side, i) => (luck.happens(fails(side.who.training)) ? NOTHING : !side.who.habit && sees(side, sides[1 - i], planned[1 - i]) ? minds[i].answer(planned[1 - i]) : planned[i]));
    const results = sides.map((side, i) => meets(side, moves[i], sides[1 - i], moves[1 - i]));
    const hits = sides.map((side, i) => {
      const [enemy, comes, { hurt = 0, heavy, pushed }] = [sides[1 - i], moves[1 - i], results[i]];
      if (moves[i].surge && luck.happens(TIRED_BY_A_SURGE * 5.5 / side.who.strength)) side.force--;
      if (side.living) side.momentum = counted(side.momentum, moves[i], results[i], MOST_MOMENTUM);
      if (pushed && luck.happens(TIRED_BY_A_PARRY * enemy.who.strength / side.who.strength)) side.force--;
      if (!luck.happens(hurt * (side.who.is === 'court' ? LESS_ARMOR : 1) * turns(side.who.training))) return false;
      side.wounds++;
      side.force -= heavy ? luck.happens(DEEP) ? FORCE : HEAVY : LIGHT;
      if (comes.surge && comes.kind === 'strong') told.splice(0, 1, `the sword of ${enemy.who.name} breaks out in a surge, in the style of ${CIRCLE[enemy.stance]}, and wounds ${side.who.name}`);
      return heavy ? 'heavy' : 'light';
    });
    const broke = sides.find((side, i) => !side.great && !side.broken && sides[1 - i].great && breaksIn(moves[i], moves[1 - i]) && luck.happens(BREAKS));
    sides.forEach((side, i) => {
      const steps = results[i].reaches ? 1 : moves[i].to ?? 0;
      side.stays = results[i].reaches || moves[i].to === CLEAN.to ? 0 : side.stays + 1;
      side.stance = (side.stance + steps) % 5;
      if (side.living && side.stays > TOO_LONG && luck.happens(TIRED_BY_STAYING)) side.force--;
    });
    if (sides.some(({ force }) => force <= 0)) {
      const loser = weaker(sides, luck);
      return ends(loser, hits[sides.indexOf(loser)] === 'heavy' && luck.happens(DIES) ? 'dies' : 'gives up');
    }
    if (broke) {
      told.push(`the sword of ${broke.who.name} breaks`);
      if (!luck.happens(FIGHTS_ON_WITHOUT)) return ends(broke, 'gives up');
      broke.broken = true;
      broke.force = Math.ceil(broke.force / 2);
    }
    const stop = sides.filter((side, i) => hits[i] && luck.happens(0.01 * (FORCE - side.force) * (16 - side.who.courage) / 4));
    if (stop.length && !toTheDeath) return ends(stop.length === 2 ? weaker(sides, luck) : stop[0], 'gives up');
  }
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const people = Object.values(firstPeople().all);
  const [one, two] = argv.slice(2).map((name) => {
    const found = people.find((person) => person.name === name);
    if (!found) throw new Error(`Nobody on the first day has the name ${name}`);
    return found;
  });
  const ends = Array.from({ length: 1000 }, (_, i) => duel(one, two, chance(i + 1)));
  const { winner, loser, end, lasts: time, wounds, turns } = ends[0];
  console.log(`After ${time}, ${loser} ${end}. ${winner} has ${wounds} wounds.${turns.map((turn) => ` In this duel, ${turn}.`).join('')}`);
  console.log(`Of 1,000 such duels, ${one.name} wins ${ends.filter((duel) => duel.winner === one.name).length}. In ${ends.filter((duel) => duel.end === 'dies').length}, somebody dies.`);
}
