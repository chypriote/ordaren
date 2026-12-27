// Decides a duel, move by move, with the rules of wiki/pages/rules-of-an-exchange.md and wiki/pages/how-a-sword-fight-works.md
//
//   node world/duel.mjs Orora Carisa
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { chance } from './chance.mjs';
import { firstPeople } from './people.mjs';

// Each element feeds the next one, and beats the one after that.
const CIRCLE = ['wood', 'fire', 'earth', 'metal', 'water'];
const beats = (one, two) => (one + 2) % 5 === two;
const feeds = (one, two) => (one + 1) % 5 === two;

const SURGE_COSTS = 2, MOST_MOMENTUM = 10;
// A fighter has so much force. A light hit or tired arms take 1, a heavy hit takes 2.
const FORCE = 8, LIGHT = 1, HEAVY = 2;
// How often a blow that lands finds a gap in the armor of an untrained body.
const FINDS = { bothQuick: 0.01, answer: 0.04, bothStrong: 0.03, breaks: 0.2, failed: 0.1 };
// A surge goes through plate, so most of them wound: through a parry, or together with a strong blow, or when it breaks a stance.
const SURGE_FINDS = { parry: 0.8, strong: 0.3, breaks: 0.5 };
// Some heavy hits end the duel at once.
const DEEP = 0.1;
// Who has enough momentum waits for a good moment.
const SURGES = 0.4;
const TIRED_BY_A_PARRY = 0.3, TIRED_BY_A_SURGE = 0.03;
const BREAKS = 0.015, FIGHTS_ON_WITHOUT = 0.2;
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
const surge = (move) => ({ ...move, surge: true });

// What a fighter does without knowing what the enemy will do.
function plans(me, enemy, luck) {
  const [ready, danger] = [me, enemy].map(({ living, momentum }) => living && momentum >= SURGE_COSTS);
  const brave = (me.who.courage + 5) / 10.5;
  // Against a sword without magic, the bearer waits, and the other one gives no rest.
  if (me.living && !enemy.living && ready && beats(me.stance, enemy.stance) && luck.happens(0.7)) return surge(STRONG);
  const [quick, strong, parry, step] = me.living ? (enemy.living ? [0.25, 0.25, 0.3, 0.5] : [0.1, 0.15, 0.65, 0.1]) : enemy.living ? [0.5, 0.25, 0.1, 0.25] : [0.4, 0.15, 0.2, 0.5];
  const away = beats(enemy.stance, me.stance) && me.momentum < SURGE_COSTS ? CLEAN : FORCED;
  const move = luck.pick([[QUICK, quick], [STRONG, strong * brave * (beats(me.stance, enemy.stance) ? 2 : 1)], [PARRY, parry / brave * (danger ? 0.5 : 1)], [away, step]], ([, weight]) => weight)[0];
  return ready && (move === STRONG || (move === PARRY && danger)) && luck.happens(SURGES) ? surge(move) : move;
}

// The best answer when the fighter sees what comes.
function answers(me, enemy, comes) {
  const ready = me.living && me.momentum >= SURGE_COSTS;
  if (comes.kind === 'quick') return PARRY;
  if (comes.kind === 'parry') return ready ? surge(STRONG) : STRONG;
  if (!beats(enemy.stance, me.stance)) return comes.surge && ready ? surge(PARRY) : QUICK;
  return STRONG;
}

// What one move does against another one: if it reaches the enemy, if it answers, how often the blow of the enemy hurts, and how much.
export function meets(me, mine, enemy, comes) {
  const [wins, loses] = [beats(me.stance, enemy.stance), beats(enemy.stance, me.stance)];
  const against = `${mine.kind} ${comes.kind}`;
  const holds = !comes.surge || mine.surge;
  const broken = { hurt: comes.surge ? SURGE_FINDS.breaks : FINDS.breaks, heavy: true };
  return {
    'quick quick': { hurt: FINDS.bothQuick },
    'quick strong': loses ? broken : {},
    'quick parry': { hurt: FINDS.answer },
    'strong quick': wins ? { reaches: true, hurt: FINDS.bothQuick } : { hurt: FINDS.answer },
    'strong strong': loses ? broken : { reaches: true, hurt: (comes.surge ? SURGE_FINDS.strong : FINDS.bothStrong) * (wins ? 0.5 : 1), heavy: true },
    'strong parry': comes.surge && !(mine.surge && wins) ? {} : feeds(me.stance, enemy.stance) && !mine.surge ? { hurt: FINDS.answer } : { reaches: true },
    'parry quick': { answers: true },
    // A surge for defense stops every normal blow, also one that beats its stance.
    'parry strong': loses && (comes.surge || !mine.surge) ? broken : !holds ? { hurt: SURGE_FINDS.parry, heavy: true } : feeds(enemy.stance, me.stance) ? { answers: true } : mine.surge ? {} : { pushed: true },
    'nothing quick': { hurt: FINDS.failed },
    'nothing strong': { hurt: comes.surge ? SURGE_FINDS.parry : FINDS.failed, heavy: true },
    'strong nothing': { reaches: true },
    'strong step': { reaches: true },
    'step quick': { hurt: mine.caught?.quick },
    'step strong': { hurt: comes.surge ? mine.caught?.surge : mine.caught?.strong, heavy: true },
  }[against] ?? {};
}

// When it goes to the death, nobody may give up.
// one, two: { name, strength, courage, cleverness, training, sword, deadSword }. "sword" is the element of a living sword, or empty.
// "deadSword" says that it is a dead great sword. Every other sword is a normal one.
export function duel(one, two, world, toTheDeath = false) {
  // A duel has its own chance, so a longer one does not change what happens in the rest of the world.
  const luck = chance(Math.floor(world.next() * 2 ** 32));
  const sides = [one, two].map((who) => {
    const element = CIRCLE.findIndex((name) => who.sword?.startsWith(name));
    return { who: { training: 40, ...who }, living: element >= 0, great: element >= 0 || Boolean(who.deadSword), stance: element >= 0 ? element : CIRCLE.indexOf(luck.pick(CIRCLE)), momentum: 0, force: FORCE, wounds: 0 };
  });
  const told = [];
  const sees = ({ who }) => luck.happens(0.03 * who.cleverness * (0.5 + who.training / 100));
  const ends = (loser, end) => {
    const winner = sides.find((side) => side !== loser);
    return { winner: winner.who.name, loser: loser.who.name, end: toTheDeath ? 'dies' : end, blows, lasts: lasts(blows), wounds: winner.wounds, turns: told };
  };
  let blows = 0;
  for (;;) {
    blows++;
    const planned = sides.map((side, i) => plans(side, sides[1 - i], luck));
    const moves = sides.map((side, i) => (luck.happens(fails(side.who.training)) ? NOTHING : sees(side) ? answers(side, sides[1 - i], planned[1 - i]) : planned[i]));
    const results = sides.map((side, i) => meets(side, moves[i], sides[1 - i], moves[1 - i]));
    const hits = sides.map((side, i) => {
      const [enemy, comes, { hurt = 0, heavy, reaches, answers, pushed }] = [sides[1 - i], moves[1 - i], results[i]];
      if (moves[i].surge) {
        side.momentum -= SURGE_COSTS;
        if (luck.happens(TIRED_BY_A_SURGE * 5.5 / side.who.strength)) side.force--;
      }
      if (moves[i].kind === 'step') side.momentum = Math.max(0, side.momentum - moves[i].costs);
      if (reaches || answers) side.momentum = Math.min(MOST_MOMENTUM, side.momentum + 1);
      if (pushed && luck.happens(TIRED_BY_A_PARRY * enemy.who.strength / side.who.strength)) side.force--;
      if (!luck.happens(hurt * turns(side.who.training))) return false;
      side.wounds++;
      side.force -= heavy ? luck.happens(DEEP) ? FORCE : HEAVY : LIGHT;
      if (comes.surge) side.momentum = Math.max(0, side.momentum - 1);
      if (comes.surge) told.splice(0, 1, `the sword of ${enemy.who.name} breaks out in a surge, in the style of ${CIRCLE[enemy.stance]}, and wounds ${side.who.name}`);
      return heavy ? 'heavy' : 'light';
    });
    const broke = sides.find((side, i) => !side.great && !side.broken && sides[1 - i].great && moves[1 - i].kind === 'strong' && ['strong', 'parry'].includes(moves[i].kind) && luck.happens(BREAKS));
    sides.forEach((side, i) => { side.stance = (side.stance + (results[i].reaches ? 1 : moves[i].to ?? 0)) % 5; });
    const [weak, strong] = [...sides].sort((first, second) => first.force - second.force);
    if (weak.force <= 0) {
      const loser = strong.force === weak.force ? luck.pick(sides) : weak;
      return ends(loser, hits[sides.indexOf(loser)] === 'heavy' && luck.happens(DIES) ? 'dies' : 'gives up');
    }
    if (broke) {
      told.push(`the sword of ${broke.who.name} breaks`);
      if (!luck.happens(FIGHTS_ON_WITHOUT)) return ends(broke, 'gives up');
      broke.broken = true;
      broke.force = Math.ceil(broke.force / 2);
    }
    const stops = sides.find((side, i) => hits[i] && luck.happens(0.01 * (FORCE - side.force) * (16 - side.who.courage) / 4));
    if (stops && !toTheDeath) return ends(stops, 'gives up');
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
