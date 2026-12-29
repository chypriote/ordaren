// Decides a duel, move by move, with the dueling rules in wiki/pages/rules-of-an-exchange.md. Tests compare the numbers here with the tables there.
//
//   node world/scripts/war/duel.mjs Orora Carisa
import { readFileSync } from 'node:fs';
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
export const FORCE = 10, LIGHT = 1, HEAVY = 2;
// How often a blow that lands finds a gap in the armor of an untrained body.
const FINDS = { bothQuick: 0.012, answer: 0.048, bothStrong: 0.036, breaks: 0.24, failed: 0.12 };
// A surge goes through metal, so most of them wound: through a parry, or together with a strong blow, or when it breaks a stance. The answer of a surge for defense can wound too.
const SURGE_FINDS = { parry: 0.65, strong: 0.2, breaks: 0.45, answer: 0.2 };
// So often a surge still breaks out when a quick blow hits first.
export const BREAKS_OUT = 0.4;
// In the stance of the own sword, a surge is stronger. A court knight has only a breastplate and a helmet.
export const OWN_STANCE = 1.25, LESS_ARMOR = 1.5;
// Some heavy hits end the duel at once.
export const DEEP = 0.05;
export const TIRED_BY_A_PARRY = 0.5;
// How often an own surge tires the arms.
export const tiredByASurge = (strength) => (15 - strength) / 150;
// The strength that the fighters expect when they plan.
const STRENGTH = 5.5;
// Who stays longer than this in one style becomes tired, because the living sword turns on its bearer. Only a strong blow that moves on or a clean step ends this.
export const TOO_LONG = 10, TIRED_BY_STAYING = 0.1;
export const BREAKS = 0.04, FIGHTS_ON_WITHOUT = 0.2;
// So often a last heavy hit kills, and not only ends the duel. About half of the duels between two armies end with a death.
export const DIES = 0.8;
export const SECONDS = 1.75;
const lasts = (blows) => { const minutes = Math.round(blows * SECONDS / 60); return minutes < 1 ? 'less than a minute' : minutes === 1 ? 'about a minute' : `about ${minutes} minutes`; };

// How often a move fails.
const fails = (training) => 0.4 * (1 / 40) ** (training / 100);
// A slower fighter is too late more often. Training makes a body used to the weight of a normal sword. A tired body becomes slower with each force that it loses below half.
const HEAVY_SWORD = 0.5, TIRED_BODY = 0.02;
export const late = ({ who, great, force }) => fails(who.training) * (great ? 1 : 1 + HEAVY_SWORD * (1 - who.training / 100)) + TIRED_BODY * Math.max(0, FORCE / 2 - force);
// A trained body turns, so that the blow meets the metal.
export const turns = (training) => 0.85 * 0.4 ** (training / 100);

const QUICK = { kind: 'quick' }, STRONG = { kind: 'strong' }, PARRY = { kind: 'parry' }, NOTHING = { kind: 'nothing' };
// A change of stance without a blow. A clean step goes into the style that beats the old one and costs momentum, a forced one into the style that it beats.
export const CLEAN = { kind: 'step', to: 3, costs: 2, caught: { quick: 0.02, strong: 0.04, surge: 0.25 } }, FORCED = { kind: 'step', to: 2, costs: 0, caught: { quick: 0.07, strong: 0.09, surge: 0.6 } };
export const FORWARD = { ...FORCED, to: 1 };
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

// Only in the stance of metal, a quick blow and a parry give no sign. A surge always gives one, because the blade starts to shine.
export const hides = ({ stance }, { kind, surge }) => !surge && CIRCLE[stance] === 'metal' && ['quick', 'parry'].includes(kind);

// How often a fighter sees a sign. Training and cleverness help.
export const reads = ({ cleverness, training }) => 0.03 * cleverness * (0.5 + training / 100);
// How often a wounded fighter gives up. Each lost force counts, and courage goes on.
export const wantsToStop = ({ who, force }) => 0.01 * (FORCE - force) * (16 - who.courage) / 4;

// A normal sword can break when the blades meet with force: my strong blow or my parry against a strong blow, or my strong blow against a surge for defense.
export const breaksIn = (mine, comes) => ['strong', 'parry'].includes(mine.kind) && (comes.kind === 'strong' || Boolean(comes.surge && mine.kind === 'strong'));
// Who loses when both are at the end: the one with less force, and chance decides when it is the same.
export const weaker = ([one, two], luck) => (one.force === two.force ? luck.pick([one, two]) : one.force < two.force ? one : two);

// Good fighters choose as well as the rules allow. So the script works out from the rules how often a fighter should take each move, for each pair of stances and each momentum.
// They know how often each of them fails and turns a blow away, and if a living sword already tires its bearer.
// Two fighters play against each other in thought, and each one gives more weight to the moves that it regrets. In the end, no habit of the enemy wins against the result.
// A step backward is not here, because it is worse than every other move.
const MOVES = [QUICK, STRONG, PARRY, CLEAN, FORCED, FORWARD, surge(STRONG), surge(PARRY)];
// The names of the same moves for a habit.
const NAMES = ['quick', 'strong', 'parry', 'clean step', 'forced step', 'forward step', 'surge strong', 'surge parry'];
const MOVE_INDEX = new Map(MOVES.map((move, index) => [move, index]));
const COUNTS = 7, LATER = 0.99, ROUNDS = 100, TRIES = 4, LEVELS = [8, 40, 95];
const level = (training) => LEVELS.reduce((best, one) => (Math.abs(one - training) < Math.abs(best - training) ? one : best));
// How old a stance is for the sword: new, too old, or one exchange older. In thought nobody counts to ten, so such a stance is too old in one of ten cases.
const NEW = 0, OLD = 1, OLDER = 2, AGES = 3;
const index = (between, mine, theirs, age, ageEnemy) => (((between * (COUNTS + 1) + mine) * (COUNTS + 1) + theirs) * AGES + age) * AGES + ageEnemy;
function share(all, can, result = new Array(all.length)) {
  let total = 0, free = 0;
  for (let i = 0; i < all.length; i++) { total += all[i]; free += can[i] ? 1 : 0; }
  for (let i = 0; i < all.length; i++) result[i] = total > 0 ? all[i] / total : can[i] ? 1 / free : 0;
  return result;
}
// What an exchange costs a fighter, in force. A wound weighs a little more, because the fighter can give up after it.
const WORSE = 0.3;
const loses = ({ hurt = 0, heavy, pushed }, move, training) => hurt * turns(training) * ((heavy ? HEAVY + DEEP * (FORCE - HEAVY) : LIGHT) + WORSE) + (pushed ? TIRED_BY_A_PARRY : 0) + (move.surge ? tiredByASurge(STRENGTH) : 0);
// The momentum after one exchange. A move is paid first, then the fighter gains 1, and a surge of the enemy takes 1.
export const counted = (momentum, move, { reaches, answers, struck }, most) => Math.max(0, Math.min(most, Math.max(0, momentum - price(move)) + (reaches || answers ? 1 : 0)) - (struck ? 1 : 0));
const movesOn = ({ reaches }, move) => (reaches ? 1 : move.to ?? 0);
// Only a strong blow that moves on and a clean step make the stance new.
export const isNew = ({ reaches }, move) => Boolean(reaches) || move.to === CLEAN.to;

function solve(living, great, trainings) {
  const [states, most, ages] = [[], living.map((one) => (one ? COUNTS : 0)), living.map((one) => (one ? [NEW, OLD] : [NEW]))];
  const all = MOVES.length, every = [...MOVES, NOTHING], [f, g] = trainings.map((training, i) => late({ who: { training }, great: great[i], force: FORCE }));
  const becomes = (side, age, isFresh) => (!living[side] || isFresh ? NEW : age === OLD ? OLD : OLDER);
  for (let between = 0; between < 5; between++) {
    const [me, enemy] = [{ stance: 0 }, { stance: between }];
    const clashes = every.map((one) => every.map((two) => {
      const [first, second] = [meets(me, one, enemy, two), meets(enemy, two, me, one)];
      const next = (between + movesOn(second, two) - movesOn(first, one) + 5) % 5;
      return { one, two, first, second, next, now: loses(second, two, trainings[1]) - loses(first, one, trainings[0]), fresh: isNew(first, one), freshEnemy: isNew(second, two) };
    }));
    for (let mine = 0; mine <= most[0]; mine++) for (let theirs = 0; theirs <= most[1]; theirs++) for (const age of ages[0]) for (const ageEnemy of ages[1]) {
      const can = [mine, theirs].map((momentum, i) => MOVES.map((move) => !move.surge || (living[i] && momentum >= price(move))));
      const cells = clashes.map((row) => row.map(({ one, two, first, second, next, now, fresh, freshEnemy }) => {
        const [then, thenEnemy] = [becomes(0, age, fresh), becomes(1, ageEnemy, freshEnemy)];
        const tires = TIRED_BY_STAYING * ((thenEnemy === OLD) - (then === OLD));
        return { now: now + tires, next: index(next, counted(mine, one, first, most[0]), counted(theirs, two, second, most[1]), then, thenEnemy) };
      }));
      states.push({ at: index(between, mine, theirs, age, ageEnemy), can, cells });
    }
  }
  const { pays, sums } = rounds(states, index(5, 0, 0, NEW, NEW), f, g);
  return new Map(states.map(({ at, can }, i) => [at, {
    can,
    pays: MOVES.map((_, a) => pays.subarray((i * all + a) * all, (i * all + a + 1) * all)),
    often: can.map((free, side) => share(sums.subarray((2 * i + side) * all, (2 * i + side + 1) * all), free)),
  }]));
}

// The rounds run in Rust, because they take almost all of the time of a table. The source is in world/rust/duel.
// A browser can load the file in another way here.
let wasm;
const rust = () => (wasm ??= new WebAssembly.Instance(new WebAssembly.Module(readFileSync(new URL('./duel.wasm', import.meta.url)))).exports);

// Writes the states into the memory of Rust and lets the rounds run there. Gives back "pays" and "sums" of all states, each in one list.
function rounds(states, length, f, g) {
  const { memory, room, solve } = rust();
  const count = states.length, all = MOVES.length, cells = (all + 1) ** 2;
  // Each list: its type and how many numbers it has for one state. The lists of f64 come first, so that each list is aligned.
  const lists = { now: [Float64Array, cells], pays: [Float64Array, all * all], sums: [Float64Array, 2 * all], next: [Uint32Array, cells], at: [Uint32Array, 1], can: [Uint8Array, 2 * all] };
  let bytes = 0;
  const places = Object.entries(lists).map(([name, [type, each]]) => {
    const place = { name, type, from: bytes, size: count * each };
    bytes += place.size * type.BYTES_PER_ELEMENT;
    return place;
  });
  const start = room(bytes);
  // The memory can grow and then loses its old buffer. So the views are made again after each call.
  const views = () => Object.fromEntries(places.map(({ name, type, from, size }) => [name, new type(memory.buffer, start + from, size)]));
  const { now, next, at, can } = views();
  states.forEach((state, i) => {
    at[i] = state.at;
    state.can.forEach((side, s) => side.forEach((free, k) => { can[(2 * i + s) * all + k] = free ? 1 : 0; }));
    state.cells.forEach((row, a) => row.forEach((cell, b) => {
      const to = i * cells + a * (all + 1) + b;
      now[to] = cell.now;
      next[to] = cell.next;
    }));
  });
  const address = Object.fromEntries(places.map(({ name, from }) => [name, start + from]));
  solve(count, length, f, g, LATER, ROUNDS, TRIES, TOO_LONG, address.at, address.can, address.now, address.next, address.pays, address.sums);
  const { pays, sums } = views();
  // A copy of "pays", because the next table writes over this memory.
  return { pays: pays.slice(), sums };
}

const known = {}, freeMoves = new WeakMap();
// What a fighter plans, and the best answer when the fighter sees what comes.
function thinks(me, enemy) {
  const [level1, level2] = [me, enemy].map(({ who }) => level(who.training));
  // Two fighters who meet the other way around think the same.
  const turned = me.living === enemy.living ? level1 < level2 : enemy.living, side = turned ? 1 : 0;
  const [one, two] = turned ? [enemy, me] : [me, enemy];
  const trainings = turned ? [level2, level1] : [level1, level2];
  const [mine, theirs] = [one, two].map(({ living, momentum }) => (living ? Math.min(COUNTS, momentum) : 0));
  const [age, ageEnemy] = [one, two].map(({ living, stays }) => (living && stays >= TOO_LONG ? OLD : NEW));
  const { can, pays, often } = (known[[one.living, two.living, one.great, two.great, trainings].join(' ')] ??= solve([one.living, two.living], [one.great, two.great], trainings)).get(index((two.stance - one.stance + 5) % 5, mine, theirs, age, ageEnemy));
  const allowed = can[side];
  let free = freeMoves.get(allowed);
  if (!free) freeMoves.set(allowed, free = MOVES.map((_, i) => i).filter((i) => allowed[i]));
  const brave = (me.who.courage + 5) / 10.5;
  return {
    plan: (luck) => MOVES[luck.pick(free, (i) => often[side][i] * (MOVES[i].kind === 'strong' ? brave : 1))],
    answer: (comes) => {
      const at = MOVE_INDEX.get(comes);
      let best = free[0], bestValue = turned ? -pays[at][best] : pays[best][at];
      for (let i = 1; i < free.length; i++) {
        const value = turned ? -pays[at][free[i]] : pays[free[i]][at];
        if (value > bestValue) { best = free[i]; bestValue = value; }
      }
      return MOVES[best];
    },
  };
}

// A habit gives the name of the next move from both sides. It must pay for its surges like everybody else.
function takes({ who, living, momentum }, name) {
  const move = MOVES[NAMES.indexOf(name)];
  if (!move || (move.surge && !(living && momentum >= price(move)))) throw new Error(`${who.name} cannot take this move: ${name}`);
  return move;
}

// When it goes to the death, nobody may give up.
// one, two: { name, strength, courage, cleverness, training, sword, deadSword }. "sword" is the element of a living sword, or empty.
// "deadSword" says that it is a dead great sword. Every other sword is a normal one. "habit" replaces the plan of a fighter, for a test. It sees both sides, but it reads no signs.
// Rule: war 15.
export function duel(one, two, world, toTheDeath = false) {
  // A duel has its own chance, so a longer one does not change what happens in the rest of the world.
  const luck = chance(Math.floor(world.next() * 2 ** 32));
  const sides = [one, two].map((who) => {
    const element = CIRCLE.findIndex((name) => who.sword?.startsWith(name));
    return { who: { training: 40, ...who }, own: element, stays: 0, living: element >= 0, great: element >= 0 || Boolean(who.deadSword), stance: element >= 0 ? element : CIRCLE.indexOf(luck.pick(CIRCLE)), momentum: 0, force: FORCE, wounds: 0 };
  });
  const told = {};
  const sees = ({ who }, enemy, comes) => !hides(enemy, comes) && luck.happens(reads(who));
  const ends = (loser, end) => {
    const winner = sides.find((side) => side !== loser);
    return { winner: winner.who.name, loser: loser.who.name, end: toTheDeath ? 'dies' : end, blows, lasts: lasts(blows), wounds: winner.wounds, turns: [told.surge, told.breaks].filter(Boolean) };
  };
  let blows = 0;
  for (;;) {
    blows++;
    const minds = sides.map((side, i) => thinks(side, sides[1 - i]));
    const planned = sides.map((side, i) => (side.who.habit ? takes(side, side.who.habit(side, sides[1 - i])) : minds[i].plan(luck)));
    const moves = sides.map((side, i) => (luck.happens(late(side)) ? NOTHING : !side.who.habit && sees(side, sides[1 - i], planned[1 - i]) ? minds[i].answer(planned[1 - i]) : planned[i]));
    const results = sides.map((side, i) => meets(side, moves[i], sides[1 - i], moves[1 - i]));
    const hits = sides.map((side, i) => {
      const [enemy, comes, { hurt = 0, heavy, pushed }] = [sides[1 - i], moves[1 - i], results[i]];
      if (moves[i].surge && luck.happens(tiredByASurge(side.who.strength))) side.force--;
      if (side.living) side.momentum = counted(side.momentum, moves[i], results[i], MOST_MOMENTUM);
      if (pushed && luck.happens(TIRED_BY_A_PARRY * enemy.who.strength / side.who.strength)) side.force--;
      if (!luck.happens(hurt * (side.who.is === 'court' ? LESS_ARMOR : 1) * turns(side.who.training))) return false;
      side.wounds++;
      side.force -= heavy ? luck.happens(DEEP) ? FORCE : HEAVY : LIGHT;
      if (comes.surge && comes.kind === 'strong') told.surge = `the sword of ${enemy.who.name} breaks out in a surge, in the style of ${CIRCLE[enemy.stance]}, and wounds ${side.who.name}`;
      // Arms that tire after this do not kill.
      return heavy && side.force <= 0 ? 'last' : 'wounded';
    });
    const broke = sides.find((side, i) => !side.great && !side.broken && sides[1 - i].great && breaksIn(moves[i], moves[1 - i]) && luck.happens(BREAKS));
    sides.forEach((side, i) => {
      side.stays = isNew(results[i], moves[i]) ? 0 : side.stays + 1;
      side.stance = (side.stance + movesOn(results[i], moves[i])) % 5;
      if (side.living && side.stays > TOO_LONG && luck.happens(TIRED_BY_STAYING)) side.force--;
    });
    if (sides.some(({ force }) => force <= 0)) {
      const loser = weaker(sides, luck);
      return ends(loser, hits[sides.indexOf(loser)] === 'last' && luck.happens(DIES) ? 'dies' : 'gives up');
    }
    if (broke) {
      told.breaks = `the sword of ${broke.who.name} breaks`;
      if (!luck.happens(FIGHTS_ON_WITHOUT)) return ends(broke, 'gives up');
      broke.broken = true;
      broke.force = Math.ceil(broke.force / 2);
    }
    const stop = sides.filter((side, i) => hits[i] && luck.happens(wantsToStop(side)));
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
