// Decides a duel, move by move, with the dueling rules in base/rules/rules-of-an-exchange.md. It reads their numbers from base/rules/dueling/numbers.csv.
//
//   node world/scripts/war/duel.mjs Orora Carisa
import { readFileSync } from 'node:fs';
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { chance } from '../shared/chance.mjs';
import { rules } from '../shared/lists.mjs';
import { firstPeople } from '../people/people.mjs';

// Each element feeds the next one, and beats the one after that.
const CIRCLE = ['wood', 'fire', 'earth', 'metal', 'water'];

// The numbers of the dueling rules. A wrong name throws, so a missing number cannot count as nothing.
const numbers = new Map(rules('dueling/numbers').map(({ name, number }) => [name, Number(number)]));
const rule = (name) => { if (!Number.isFinite(numbers.get(name))) throw new Error(`base/rules/dueling/numbers.csv has no number ${name}`); return numbers.get(name); };

const SURGE_COSTS = rule('surgeCosts'), DEFENSE_COSTS = rule('defenseCosts'), MOST_MOMENTUM = rule('mostMomentum');
// A fighter has so much force. A light hit or tired arms take 1, a heavy hit takes 2.
export const FORCE = rule('force'), LIGHT = rule('light'), HEAVY = rule('heavy');
// How often a blow that lands finds a gap in the armor of an untrained body.
const FINDS = { bothQuick: rule('bothQuick'), answer: rule('answer'), bothStrong: rule('bothStrong'), breaks: rule('breaksStance'), failed: rule('failed') };
// A surge goes through metal, so most of them wound: through a parry, or together with a strong blow, or when it breaks a stance. The answer of a surge for defense can wound too.
const SURGE_FINDS = { parry: rule('surgeParry'), strong: rule('surgeStrong'), breaks: rule('surgeBreaks'), answer: rule('surgeAnswer') };
// So often a surge still breaks out when a quick blow hits first.
export const BREAKS_OUT = rule('breaksOut');
// In the stance of the own sword, a surge is stronger. A court knight has only a breastplate and a helmet.
export const OWN_STANCE = rule('ownStance'), LESS_ARMOR = rule('lessArmor');
// A strong blow against a strong blow wounds less often from the stance that beats the other one.
const FROM_THE_BETTER_STANCE = rule('fromTheBetterStance');
// Some heavy hits end the duel at once.
export const DEEP = rule('deep');
export const TIRED_BY_A_PARRY = rule('tiredByAParry');
// How often an own surge tires the arms: (SURGE_TIRES_BELOW - strength) / SURGE_TIRES_PART.
const SURGE_TIRES_BELOW = rule('surgeTiresBelow'), SURGE_TIRES_PART = rule('surgeTiresPart');
export const tiredByASurge = (strength) => rust().tired_by_a_surge(strength);
// The strength that the fighters expect when they plan.
const STRENGTH = 5.5;
// Who stays longer than this in one style becomes tired, because the living sword turns on its bearer. Only a strong blow that moves on or a clean step ends this.
export const TOO_LONG = rule('tooLong'), TIRED_BY_STAYING = rule('tiredByStaying');
export const BREAKS = rule('breaks'), FIGHTS_ON_WITHOUT = rule('fightsOnWithout');
// A fighter whose sword broke goes on with the force divided by this.
const BROKEN_KEEPS = rule('brokenKeeps');
// So often a last heavy hit kills, and not only ends the duel. About half of the duels between two armies end with a death.
export const DIES = rule('dies');
export const SECONDS = rule('seconds');
const lasts = (blows) => { const minutes = Math.round(blows * SECONDS / 60); return minutes < 1 ? 'less than a minute' : minutes === 1 ? 'about a minute' : `about ${minutes} minutes`; };

// How often a move fails.
const FAILS_UNTRAINED = rule('failsUntrained'), FAILS_LESS = rule('failsLess');
const fails = (training) => FAILS_UNTRAINED * (1 / FAILS_LESS) ** (training / 100);
// A slower fighter is too late more often. Training makes a body used to the weight of a normal sword. A tired body becomes slower with each force that it loses below half.
const HEAVY_SWORD = rule('heavySword'), TIRED_BODY_BELOW = rule('tiredBodyBelow'), TIRED_BODY = rule('tiredBody');
export const late = ({ who, great, force }) => rust().late(fails(who.training), who.training, Boolean(great), force);
// A trained body turns, so that the blow meets the metal.
const TURNS_UNTRAINED = rule('turnsUntrained'), TURNS_TRAINED = rule('turnsTrained');
export const turns = (training) => TURNS_UNTRAINED * TURNS_TRAINED ** (training / 100);

const QUICK = { kind: 'quick' }, STRONG = { kind: 'strong' }, PARRY = { kind: 'parry' }, NOTHING = { kind: 'nothing' };
// A change of stance without a blow. A clean step goes into the style that beats the old one and costs momentum, a forced one into the style that it beats.
export const CLEAN = { kind: 'step', to: 3, costs: rule('cleanStepCosts'), caught: { quick: rule('cleanStepQuick'), strong: rule('cleanStepStrong'), surge: rule('cleanStepSurge') } }, FORCED = { kind: 'step', to: 2, costs: 0, caught: { quick: rule('otherStepQuick'), strong: rule('otherStepStrong'), surge: rule('otherStepSurge') } };
export const FORWARD = { ...FORCED, to: 1 };
const surge = (move) => ({ ...move, surge: true });

// How often a fighter sees a sign: READS * cleverness * (READS_UNTRAINED + training / 100). Training and cleverness help.
const READS = rule('reads'), READS_UNTRAINED = rule('readsUntrained');
// How often a wounded fighter gives up: STOPS * lost force * (STOPS_COURAGE - courage) / STOPS_PART. Each lost force counts, and courage goes on.
const STOPS = rule('stops'), STOPS_COURAGE = rule('stopsCourage'), STOPS_PART = rule('stopsPart');
// How much more a brave fighter likes a strong blow: (courage + BRAVE_MORE) / BRAVE_PART.
const BRAVE_MORE = 5, BRAVE_PART = 10.5;

// Good fighters choose as well as the rules allow. So Rust works out from the rules how often a fighter should take each move, for each pair of stances and each momentum.
// They know how often each of them fails and turns a blow away, and if a living sword already tires its bearer.
// Two fighters play against each other in thought, and each one gives more weight to the moves that it regrets. In the end, no habit of the enemy wins against the result.
// A step backward is not here, because it is worse than every other move.
const MOVES = [QUICK, STRONG, PARRY, CLEAN, FORCED, FORWARD, surge(STRONG), surge(PARRY)];
// The names of the same moves for a habit.
const NAMES = ['quick', 'strong', 'parry', 'clean step', 'forced step', 'forward step', 'surge strong', 'surge parry'];
const COUNTS = 7, LATER = 0.99, ROUNDS = 100, TRIES = 4, LEVELS = [8, 40, 95];
// What an exchange costs a fighter in thought: a wound weighs a little more, because the fighter can give up after it.
const WORSE = 0.3;

// The rules, the tables of the fighters and the exchanges run in Rust. The source is in world/rust/duel.
// The kinds of moves, as Rust counts them.
const KINDS = ['quick', 'strong', 'parry', 'step', 'nothing'];
const EVERY = [...MOVES, NOTHING];
// Rust gets these numbers one time, in this order. The names are the same in world/rust/duel/src/setup.rs.
const NUMBERS = () => ({
  force: FORCE, light: LIGHT, heavy: HEAVY, surgeCosts: SURGE_COSTS, defenseCosts: DEFENSE_COSTS, mostMomentum: MOST_MOMENTUM,
  bothQuick: FINDS.bothQuick, answer: FINDS.answer, bothStrong: FINDS.bothStrong, breaksStance: FINDS.breaks, failed: FINDS.failed,
  surgeParry: SURGE_FINDS.parry, surgeStrong: SURGE_FINDS.strong, surgeBreaks: SURGE_FINDS.breaks, surgeAnswer: SURGE_FINDS.answer,
  breaksOut: BREAKS_OUT, ownStance: OWN_STANCE, lessArmor: LESS_ARMOR, deep: DEEP, tiredByAParry: TIRED_BY_A_PARRY,
  surgeTiresBelow: SURGE_TIRES_BELOW, surgeTiresPart: SURGE_TIRES_PART, strength: STRENGTH, tooLong: TOO_LONG, tiredByStaying: TIRED_BY_STAYING,
  breaks: BREAKS, fightsOnWithout: FIGHTS_ON_WITHOUT, brokenKeeps: BROKEN_KEEPS, dies: DIES, worse: WORSE,
  heavySword: HEAVY_SWORD, tiredBodyBelow: TIRED_BODY_BELOW, tiredBody: TIRED_BODY, reads: READS, readsUntrained: READS_UNTRAINED,
  stops: STOPS, stopsCourage: STOPS_COURAGE, stopsPart: STOPS_PART, braveMore: BRAVE_MORE, bravePart: BRAVE_PART,
  counts: COUNTS, later: LATER, rounds: ROUNDS, tries: TRIES, metal: CIRCLE.indexOf('metal'), cleanTo: CLEAN.to, fromTheBetterStance: FROM_THE_BETTER_STANCE,
});
const numbersOfMove = ({ kind, surge, costs = 0, to = 0, caught }) => [KINDS.indexOf(kind), surge ? 1 : 0, costs, to, caught?.quick ?? 0, caught?.strong ?? 0, caught?.surge ?? 0];

// The duel that runs now, for the calls from Rust back to JavaScript.
let now;
const imports = { duel: {
  // A habit must not throw through Rust, so duel() throws after Rust comes back.
  habit: (i) => {
    try {
      const at = memory();
      now.sides.forEach((side, k) => {
        const [stance, stays, wounds, momentum, force, broken] = at.subarray(6 * k, 6 * k + 6);
        Object.assign(side, { stance, stays, wounds, momentum, force }, broken ? { broken: true } : {});
      });
      return takes(now.sides[i], now.sides[i].who.habit(now.sides[i], now.sides[1 - i]));
    } catch (error) {
      now.failed = error;
      return -1;
    }
  },
  seen: () => {
    const [first, second, one, two, ...hurts] = memory().subarray(0, 6);
    const stances = [first, second], moves = [EVERY[one], EVERY[two]];
    now.watch(now.sides.map((side, i) => ({
      me: { stance: stances[i] }, mine: moves[i], hurt: [false, 'wounded', 'last'][hurts[i]],
      result: meets({ stance: stances[i] }, moves[i], { stance: stances[1 - i], own: now.sides[1 - i].own }, moves[1 - i]),
    })));
  },
} };

// A browser can load the file in another way here.
const load = () => new WebAssembly.Instance(new WebAssembly.Module(readFileSync(new URL('./duel.wasm', import.meta.url))), imports).exports;

let wasm, board;
// The place where JavaScript and Rust write numbers for each other. The memory can grow and then loses its old buffer, so the view is made again.
const memory = () => (board?.length ? board : (board = new Float64Array(wasm.memory.buffer, wasm.board(), 256)));
function rust() {
  if (wasm) return wasm;
  wasm = load();
  const all = [...Object.values(NUMBERS()), ...LEVELS.flatMap((training) => [training, fails(training), turns(training)]), ...EVERY.flatMap(numbersOfMove)];
  memory().set(all);
  if (!wasm.start(all.length)) throw new Error('duel.wasm does not fit duel.mjs: build it again with world/rust/duel/build.sh');
  return wasm;
}

// The rules one by one. Rust has them, and the tests and the models read them here.
// What one move does against another one: if it reaches the enemy, if it answers, if a surge strikes it, how often the blow of the enemy hurts, and how much.
export function meets(me, mine, enemy, comes) {
  const [kind, surge, , , quick, strong, surged] = numbersOfMove(mine);
  const bits = rust().meets(me.stance, kind, surge, quick, strong, surged, enemy.stance, enemy.own ?? -1, KINDS.indexOf(comes.kind), Boolean(comes.surge));
  const result = Object.fromEntries(['reaches', 'answers', 'struck', 'heavy', 'pushed'].filter((_, i) => bits & (1 << i)).map((name) => [name, true]));
  if (bits & (1 << 5)) result.hurt = memory()[0];
  return result;
}
// Only in the stance of metal, a quick blow and a parry give no sign. A surge always gives one, because the blade starts to shine.
export const hides = ({ stance }, { kind, surge }) => Boolean(rust().hides(stance, KINDS.indexOf(kind), Boolean(surge)));
export const reads = ({ cleverness, training }) => rust().reads(cleverness, training);
export const wantsToStop = ({ who, force }) => rust().wants_to_stop(force, who.courage);
// A normal sword can break when the blades meet with force: my strong blow or my parry against a strong blow, or my strong blow against a surge for defense.
export const breaksIn = (mine, comes) => Boolean(rust().breaks_in(KINDS.indexOf(mine.kind), KINDS.indexOf(comes.kind), Boolean(comes.surge)));
// Who loses when both are at the end: the one with less force, and chance decides when it is the same.
export const weaker = (both, luck) => both[rust().weaker(both[0].force, both[1].force)] ?? luck.pick(both);
// The momentum after one exchange. A move is paid first, then the fighter gains 1, and a surge of the enemy takes 1.
export const counted = (momentum, { kind, surge, costs = 0 }, { reaches, answers, struck }, most) => rust().counted(momentum, KINDS.indexOf(kind), Boolean(surge), costs, Boolean(reaches), Boolean(answers), Boolean(struck), most);
// Only a strong blow that moves on and a clean step make the stance new.
export const isNew = ({ reaches }, { to = 0 }) => Boolean(rust().is_new(Boolean(reaches), to));

// A habit gives the name of the next move from both sides. It must pay for its surges like everybody else.
function takes({ who, living, momentum }, name) {
  const place = NAMES.indexOf(name);
  if (place < 0 || !rust().may(place, living, momentum)) throw new Error(`${who.name} cannot take this move: ${name}`);
  return place;
}

// When it goes to the death, nobody may give up.
// one, two: { name, strength, courage, cleverness, training, sword, deadSword }. "sword" is the element of a living sword, or empty.
// "deadSword" says that it is a dead great sword. Every other sword is a normal one. "habit" replaces the plan of a fighter, for a test. It sees both sides, but it reads no signs.
// "watch" gets each exchange, for each side: { me: { stance }, mine, result, hurt }.
// Rule: war 15.
export function duel(one, two, world, toTheDeath = false, watch) {
  // A duel has its own chance, so a longer one does not change what happens in the rest of the world.
  const seed = Math.floor(world.next() * 2 ** 32);
  const sides = [one, two].map((who) => {
    const element = CIRCLE.findIndex((name) => who.sword?.startsWith(name));
    return { who: { training: 40, ...who }, own: element, stays: 0, living: element >= 0, great: element >= 0 || Boolean(who.deadSword), stance: element, momentum: 0, force: FORCE, wounds: 0 };
  });
  const engine = rust();
  memory().set(sides.flatMap(({ who, own, great }) => [who.strength, who.courage, who.cleverness, who.training, own, great, who.is === 'court', Boolean(who.habit), fails(who.training), turns(who.training)].map(Number)));
  // A habit or a watcher can start another duel, so the duel before it is kept.
  const before = now;
  now = { sides, watch };
  let loser, failed;
  try {
    loser = engine.duel(seed, toTheDeath, Boolean(watch));
  } finally {
    failed = now.failed;
    now = before;
  }
  if (loser < 0) throw failed;
  const [dies, blows, wounds, surged, stance, broke] = memory().subarray(0, 6);
  const [winner, fallen] = [sides[1 - loser].who.name, sides[loser].who.name];
  const told = [
    surged >= 0 && `the sword of ${sides[surged].who.name} breaks out in a surge, in the style of ${CIRCLE[stance]}, and wounds ${sides[1 - surged].who.name}`,
    broke >= 0 && `the sword of ${sides[broke].who.name} breaks`,
  ].filter(Boolean);
  return { winner, loser: fallen, end: toTheDeath || dies ? 'dies' : 'gives up', blows, lasts: lasts(blows), wounds, turns: told };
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
