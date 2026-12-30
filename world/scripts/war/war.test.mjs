// node --test world/scripts/war/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstPeople } from '../people/people.mjs';
import { chance } from '../shared/chance.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { army, arrives, defence, distance, protectorOf, size } from './army.mjs';
import { battle } from './battle.mjs';
import { challenge } from './challenge.mjs';
import { rules as rulesOf } from '../shared/lists.mjs';
import * as rules from './duel.mjs';
import { breaksIn, counted, duel, hides, meets, weaker, isNew, late, reads, wantsToStop, CLEAN, FORCED, FORWARD } from './duel.mjs';
import { courtKnight, life } from './duelist.mjs';
import { siege } from './siege.mjs';
import { rate as rateAim, targets } from './target.mjs';
import { trainingOf } from './training.mjs';
import { war } from './war.mjs';
import { SLOW, centuries, halfway, many, once, years } from '../shared/runs.mjs';

const wins = (attacker, defender) => many.filter((seed) => battle(attacker, defender, chance(seed)).winner === attacker.name).length;

const EVEN = [['Ferrun', 'Foscar'], ['Coflens', 'Narmay'], ['Lirost', 'Graddon']];

test('century 1: the same seed gives the same battle', () => {
  const [one, two] = halfway('Ferrun', 'Foscar');
  assert.deepEqual(battle(one, two, chance(7)), battle(one, two, chance(7)));
});

test('war 7: between lords of the Mere, about 40 of 100 losers and 20 of 100 winners die', () => {
  const ends = EVEN.flatMap(([one, two]) => many.map((seed) => battle(...halfway(one, two), chance(seed))));
  const dead = (which) => ends.reduce((all, end) => { const side = end.sides.find(({ name }) => name === end[which]); return all + side.dead / side.came; }, 0) / ends.length * 100;
  assert.ok(Math.abs(dead('loser') - 40) < 4, `${dead('loser')} of 100 losers`);
  assert.ok(Math.abs(dead('winner') - 20) < 4, `${dead('winner')} of 100 winners`);
});

test('war 6: each part of an army changes how often it wins', () => {
  const [one, two] = halfway('Ferrun', 'Foscar');
  const before = wins(one, two);
  const { leader, fighters } = one;
  for (const better of [{ training: 9 }, { hope: 10 }, { leader: { ...leader, cleverness: 9 } }, { fighters: { ...fighters, knights: 200 } }, { days: 0 }]) {
    assert.ok(wins({ ...one, ...better }, two) > before, JSON.stringify(better));
  }
  assert.ok(wins(one, { ...two, walls: 9 }) < before, 'walls');
});

test('war 6: a side whose last fighters fall in duels has lost, and the battle ends', () => {
  const [one, two] = halfway('Ferrun', 'Foscar');
  for (const seed of many.slice(0, 50)) assert.equal(battle({ ...one, fighters: { farmers: 0, soldiers: 0 } }, two, chance(seed)).winner, 'Foscar');
});

test('war 5, war 6: the smaller side can win, and a far army is small', () => {
  const [one, two] = halfway('Lirost', 'Graddon');
  assert.ok(wins(two, one) > 50);
  const total = ({ fighters }) => Object.values(fighters).reduce((all, n) => all + n, 0);
  assert.ok(total(army('Ferrun', 1500)) > total(army('Ferrun', 600)) / 2);
  assert.ok(total(army('Ferrun', 3000)) < total(army('Ferrun', 600)) / 10);
  assert.ok(army('Ferrun', 1500).carts > 0.3 * total(army('Ferrun', 0)));
});

test('war 5: two towns that are too far from each other do not fight for villages', () => {
  const ends = (km) => many.slice(0, 50).map((seed) => war('Ferrun', [], chance(seed), { aim: { town: 'Foscar', villages: true, km, hate: 5 } }));
  assert.ok(ends(4200).every(({ how, won, fight }) => how === 'stays at home' && !won && !fight));
  assert.ok(ends(300).every(({ how }) => how !== 'stays at home'));
});

test('war 8: nobody who has fallen leads or fights on', () => {
  for (const seed of many) {
    const { sides, leader } = battle(...halfway('Belisond', 'Luctarond'), chance(seed));
    for (const { fallen, dead, came } of sides) {
      assert.equal(new Set(fallen).size, fallen.length);
      assert.ok(dead <= came);
    }
    if (leader && leader.fate !== 'dies') assert.ok(!sides.some(({ fallen }) => fallen.includes(leader.name)));
  }
});

test('war 2, war 3: the great quarrels of the first day come first when the enemy is near, and before much nearer strangers otherwise', () => {
  for (const [who, other] of [['Lirost', 'Graddon'], ['Severast', 'Passavent']]) assert.equal(targets(who)[0].town, other);
  // These enemies stand so far away that an easy town near home comes first.
  for (const [who, other] of [['Ferrun', 'Foscar'], ['Coflens', 'Narmay'], ['Solvano', 'Ridouce']]) {
    const all = targets(who), enemy = all.find(({ town }) => town === other), [first] = all;
    assert.ok(first.km < enemy.km && first.ratio > enemy.ratio, `${who} and ${first.town}`);
    assert.ok(enemy.wish > 2 * rateAim({ ...enemy, hate: 0 }).wish, `${who} and ${other}`);
  }
});

test('war 4: nobody attacks what already obeys', () => {
  const first = targets('Solvano', ['Ridouce', 'Quires']);
  assert.ok(first.every(({ town }) => !['Solvano', 'Ridouce', 'Quires'].includes(town)));
  assert.ok(targets('Foscar').every(({ town }) => protectorOf(town) !== 'Foscar'));
});

test('war 22: half of an army lands on an island when it pays, and less when the ruler is already strong', () => {
  const lands = (holds) => size(arrives('Ferrun', 'Lumera', 900, holds)) / size(army('Ferrun', 900));
  assert.ok(Math.abs(lands([]) - 0.5) < 0.01);
  // Each other town of the ruler makes it a bit less, and the rafts that the army takes by force always bring 3 of 10.
  const parts = [[], ['Tendelo'], ['Tendelo', 'Malfan'], ['Tendelo', 'Malfan', 'Valmor']].map(lands);
  for (const [i, share] of parts.entries()) assert.ok(share > 0.3 && (!i || share < parts[i - 1]), parts.join(' '));
});

test('war 21: a siege ends with hunger, a traitor, the harvest or too few people', () => {
  const ends = (who, place) => many.map((seed) => siege(arrives(who, place, way(who, place).km), defence(place), place, way(who, place).km, chance(seed)));
  const near = ends('Lirost', 'Graddon');
  assert.ok(near.every(({ how }) => ['hunger', 'traitor', 'too few'].includes(how)));
  assert.ok(ends('Solvano', 'Ridouce').filter(({ how }) => how === 'harvest').length > 800);
});

test('century 1: the same seed gives the same war', () => {
  for (const seed of [1, 2, 3]) assert.deepEqual(war('Lirost', [], chance(seed)), war('Lirost', [], chance(seed)));
});

test('war 9: a beaten army brings a small part of its carts home, and more when more people live', () => {
  const [comes, waits] = [army('Ferrun', distance('Ferrun', 'Foscar')), defence('Foscar')];
  const lost = many.map((seed) => battle(comes, waits, chance(seed))).filter(({ loser }) => loser === 'Ferrun');
  const lives = ({ sides: [side] }) => 1 - side.dead / side.came;
  for (const end of lost) {
    assert.equal(end.takes + end.saved, comes.carts);
    assert.ok(end.saved > 0 && end.saved < comes.carts * 0.4);
  }
  const [few, most] = lost.filter(({ ran }) => ran).sort((one, two) => lives(one) - lives(two)).filter((_, i, all) => i === 0 || i === all.length - 1);
  assert.ok(few.saved < most.saved);
});

test('war 15: the better fighter wins more duels, and somebody always dies when it goes to the death', () => {
  const good = { name: 'one', strength: 8, courage: 7, cleverness: 6, sword: 'water' }, weak = { name: 'two', strength: 5, courage: 5, cleverness: 5, sword: '' };
  const ends = many.map((seed) => duel(good, weak, chance(seed)));
  const won = ends.filter(({ winner }) => winner === 'one').length;
  assert.ok(won > 700 && won < 990, `${won} of 1,000`);
  assert.ok(ends.filter(({ end }) => end === 'dies').length < 500);
  assert.ok(many.every((seed) => duel(good, weak, chance(seed), true).end === 'dies'));
});

test('war 15: training counts more than the sword, and the sword more than the rest', () => {
  const some = { strength: 5, courage: 5, cleverness: 5, sword: '' };
  const LIVING = { sword: 'water' }, DEAD = { deadSword: true };
  const wins = (one, two) => many.filter((seed) => duel({ ...some, training: 40, name: 'one', ...one }, { ...some, training: 40, name: 'two', ...two }, chance(seed)).winner === 'one').length / 1000;
  const about = (part, low, high) => assert.ok(part > low && part < high, `${part}`);
  about(wins({ ...LIVING, training: 95 }, { ...LIVING, training: 8 }), 0.86, 0.96);
  about(wins({ ...LIVING, training: 55 }, { ...LIVING, training: 40 }), 0.53, 0.67);
  about(wins(LIVING, DEAD), 0.72, 0.86);
  about(wins(LIVING, {}), 0.72, 0.88);
  about(wins(DEAD, {}), 0.51, 0.65);
  about(wins({ ...DEAD, training: 95 }, { ...LIVING, training: 8 }), 0.62, 0.86);
  for (const stat of ['strength', 'courage', 'cleverness']) about(wins({ ...LIVING, [stat]: 8 }, { ...LIVING, [stat]: 3 }), 0.51, 0.75);
});

// Each line: my move, the move of the enemy, how the stances stand, if I move on, if I answer (both gain 1), and if the enemy can hurt me.
// "beats" is my stance against the one of the enemy, "feeds" too, and "same" stands for every pair where nobody has a better stance.
test('war 15: each pair of moves follows the rules of an exchange', () => {
  const pairs = { same: [0, 0], beats: [0, 2], loses: [2, 0], feeds: [0, 1], fed: [1, 0] };
  const move = (name) => ({ kind: name.replace('surge ', ''), ...(name.startsWith('surge') && { surge: true }), ...(name === 'step' && { caught: { quick: 0.1, strong: 0.1, surge: 0.1 } }) });
  const lines = `
    quick / quick / all / - - hurt
    quick / strong / same beats feeds fed / - - -
    quick / strong / loses / - - hurt
    quick / surge strong / all / - - hurt
    quick / parry / all / - - hurt
    quick / surge parry / all / - - hurt
    strong / quick / beats / moves - hurt
    strong / quick / same loses feeds fed / - - hurt
    surge strong / quick / beats / moves - hurt
    surge strong / quick / same loses feeds fed / - - hurt
    strong / strong / same beats feeds fed / moves - hurt
    strong / strong / loses / - - hurt
    surge strong / surge strong / same beats feeds fed / moves - hurt
    surge strong / surge strong / loses / - - hurt
    strong / parry / same beats loses fed / moves - -
    strong / parry / feeds / - - hurt
    surge strong / parry / all / moves - -
    strong / surge parry / same beats loses feeds fed / - - -
    surge strong / surge parry / beats / moves - -
    surge strong / surge parry / same loses feeds fed / - - hurt
    parry / quick / all / - answers -
    surge parry / quick / all / - answers -
    parry / strong / same beats feeds / - - -
    parry / strong / fed / - answers -
    parry / strong / loses / - - hurt
    parry / surge strong / all / - - hurt
    surge parry / strong / same beats loses feeds / - - -
    surge parry / strong / fed / - answers -
    surge parry / surge strong / same beats feeds / - - -
    surge parry / surge strong / fed / - answers -
    surge parry / surge strong / loses / - - hurt
    parry / parry / all / - - -
    strong / step / all / moves - -
    step / strong / all / - - hurt
    step / quick / all / - - hurt
    step / parry / all / - - -
    strong / nothing / all / moves - -
    parry / nothing / all / - - -
    nothing / strong / all / - - hurt
    nothing / quick / all / - - hurt`.trim().split('\n').map((line) => line.trim().split(' / '));
  for (const [mine, comes, stances, ends] of lines) for (const name of stances === 'all' ? Object.keys(pairs) : stances.split(' ')) {
    // The hurt of a strong blow against a surge for defense that stops it without an answer is 0.
    const { reaches, answers, hurt } = meets({ stance: pairs[name][0] }, move(mine), { stance: pairs[name][1] }, move(comes));
    assert.equal([reaches ? 'moves' : '-', answers ? 'answers' : '-', hurt ? 'hurt' : '-'].join(' '), ends, `${mine} against ${comes}, ${name}`);
  }
});

test('war 15: a surge takes 1 momentum when it goes through, breaks a stance or meets a failed move, and is stronger in the stance of its sword', () => {
  const [blow, parry, quick] = [{ kind: 'strong', surge: true }, { kind: 'parry' }, { kind: 'quick' }];
  const [fire, water] = [{ stance: 1 }, { stance: 4 }];
  assert.ok(meets(water, parry, fire, blow).struck && !meets(water, { ...parry, surge: true }, fire, blow).struck && !meets(water, quick, fire, blow).struck);
  // Two blows that meet, and a step, lose nothing. A move that fails does.
  assert.ok(!meets(water, { kind: 'strong' }, water, blow).struck && !meets(water, { kind: 'step', caught: { surge: 0.1 } }, fire, blow).struck && meets(water, { kind: 'nothing' }, fire, blow).struck);
  // Water beats fire, and wood does not. The surge of water finds the gap behind the parry of fire as often as the surge of wood.
  assert.equal(meets(fire, parry, water, blow).hurt, meets(fire, parry, { stance: 0 }, blow).hurt);
  assert.ok(meets(water, parry, { ...fire, own: 1 }, blow).hurt > meets(water, parry, { ...fire, own: 3 }, blow).hurt);
});

test('war 15: in each clash, the wound is light or heavy, a parry is pushed and a surge takes momentum as the rules say', () => {
  const caught = { quick: 0.1, strong: 0.1, surge: 0.5 }, all = [0, 1, 2, 3, 4];
  const moves = [{ kind: 'quick' }, { kind: 'strong' }, { kind: 'parry' }, { kind: 'step', caught }, { kind: 'nothing' }, { kind: 'strong', surge: true }, { kind: 'parry', surge: true }];
  for (const me of all) for (const enemy of all) for (const mine of moves) for (const comes of moves) {
    const { hurt = 0, heavy = false, pushed = false, struck = false } = meets({ stance: me }, mine, { stance: enemy }, comes);
    const [beaten, fed] = [(enemy + 2) % 5 === me, (enemy + 1) % 5 === me], surges = Boolean(comes.surge && comes.kind === 'strong');
    const about = JSON.stringify({ me, enemy, mine, comes });
    // A strong blow, a surge and the answer of a surge for defense wound heavily, and everything else lightly.
    if (hurt) assert.equal(heavy, comes.kind === 'strong' || Boolean(comes.surge && mine.surge), about);
    assert.equal(pushed, mine.kind === 'parry' && !mine.surge && comes.kind === 'strong' && !surges && !beaten && !fed, about);
    assert.equal(struck, surges && ((mine.kind === 'parry' && !mine.surge) || mine.kind === 'nothing' || (beaten && mine.kind !== 'step')), about);
    // A surge finds a gap more often than the same blow without magic.
    if (surges && hurt) assert.ok(hurt > (meets({ stance: me }, mine, { stance: enemy }, { kind: 'strong' }).hurt ?? 0), about);
  }
});

test('war 15: a sword breaks only on a strong blow, and the one with less force loses when both reach the end', () => {
  const [quick, strong, parry, attack, defense] = [{ kind: 'quick' }, { kind: 'strong' }, { kind: 'parry' }, { kind: 'strong', surge: true }, { kind: 'parry', surge: true }];
  for (const [mine, comes] of [[strong, strong], [strong, attack], [strong, defense], [parry, strong], [parry, attack]]) assert.ok(breaksIn(mine, comes));
  for (const [mine, comes] of [[parry, defense], [parry, parry], [parry, quick], [quick, strong], [strong, quick], [strong, parry]]) assert.ok(!breaksIn(mine, comes));
  const [less, more] = [{ force: 1 }, { force: 3 }];
  for (const seed of many.slice(0, 50)) assert.ok(weaker([less, more], chance(seed)) === less && weaker([more, less], chance(seed)) === less);
  const first = { force: 2 }, same = [first, { force: 2 }], lost = many.filter((seed) => weaker(same, chance(seed)) === first).length;
  assert.ok(lost > 400 && lost < 600);
});

test('war 15: momentum pays for the surges, and stays between 0 and 10', () => {
  const [strong, parry, attack, defense, clean] = [{ kind: 'strong' }, { kind: 'parry' }, { kind: 'strong', surge: true }, { kind: 'parry', surge: true }, { kind: 'step', costs: 2 }];
  assert.deepEqual([counted(2, attack, {}, 10), counted(2, attack, { reaches: true }, 10), counted(1, defense, { answers: true }, 10), counted(1, defense, {}, 10)], [0, 1, 1, 0]);
  assert.deepEqual([counted(1, clean, {}, 10), counted(0, parry, { struck: true }, 10), counted(3, parry, { struck: true }, 10), counted(10, strong, { reaches: true }, 10)], [0, 0, 2, 10]);
});

test('war 15: metal gives no sign of its quick blow and its parry', () => {
  const hidden = [0, 1, 2, 3, 4].flatMap((stance) => ['quick', 'strong', 'parry', 'step'].filter((kind) => hides({ stance }, { kind })).map((kind) => `${stance} ${kind}`));
  assert.deepEqual(hidden, ['3 quick', '3 parry']);
});

test('war 15: no habit wins against a fighter who chooses well', () => {
  const some = { strength: 5, courage: 5, cleverness: 5 };
  const ready = ({ momentum }) => momentum >= 2;
  const habits = { 'always strong': () => 'strong', 'surge at each chance': (me) => (ready(me) ? 'surge strong' : 'strong'), 'only quick': () => 'quick', 'only parry': () => 'parry', 'waits for a surge': (me) => (ready(me) ? 'surge strong' : 'parry') };
  for (const training of [40, 95]) for (const [name, habit] of Object.entries(habits)) {
    const won = many.slice(0, 500).filter((seed) => duel({ ...some, training, sword: 'fire', name: 'one', habit }, { ...some, training, sword: 'water', name: 'two' }, chance(seed)).winner === 'one').length / 500;
    assert.ok(won < 0.52, `${name}, training ${training}: ${won}`);
  }
});

test('war 15: no habit wins for a beginner either, and quick blows alone do not make up for a living sword', () => {
  const some = { strength: 5, courage: 5, cleverness: 5 };
  const LIVING = { sword: 'fire' }, DEAD = { deadSword: true }, wins = (one, two, training, habit) => many.slice(0, 500).filter((seed) => duel({ ...some, training, ...one, name: 'one', habit }, { ...some, training, ...two, name: 'two' }, chance(seed)).winner === 'one').length / 500;
  const beaten = (me, enemy) => (enemy.stance + 2) % 5 === me.stance;
  const strong = (me) => (me.momentum >= 2 ? 'surge strong' : 'strong'), quick = () => 'quick';
  const lines = [[LIVING, LIVING, 8, strong, 0.52], [DEAD, DEAD, 8, quick, 0.52], [DEAD, LIVING, 95, quick, 0.32], [{}, LIVING, 40, quick, 0.28]];
  // A fighter who leaves a beaten stance with a step wins no more than half either.
  for (const step of ['clean step', 'forced step', 'forward step']) lines.push([LIVING, LIVING, 40, (me, enemy) => (beaten(me, enemy) ? step : strong(me)), 0.52]);
  for (const [one, two, training, habit, most] of lines) {
    const part = wins(one, two, training, habit);
    assert.ok(part < most, `${JSON.stringify([one, two])}, training ${training}, ${habit}: ${part}`);
  }
  assert.throws(() => duel({ ...some, name: 'one', habit: () => 'surge strong' }, { ...some, name: 'two' }, chance(1)), /surge strong/);
});

test('war 15: how often each blow finds a gap', () => {
  const [quick, strong, parry, attack, defense, nothing] = [{ kind: 'quick' }, { kind: 'strong' }, { kind: 'parry' }, { kind: 'strong', surge: true }, { kind: 'parry', surge: true }, { kind: 'nothing' }];
  // My stance, my move, the stance of the enemy, the blow that comes, and how often it finds a gap in the armor of an untrained body. Wood 0, fire 1, earth 2.
  for (const [me, mine, enemy, comes, hurt] of [
    [0, quick, 0, quick, 0.012], [0, quick, 0, parry, 0.048], [0, strong, 0, quick, 0.048], [0, quick, 0, attack, 0.26],
    [0, strong, 0, strong, 0.036], [0, strong, 2, strong, 0.018], [2, strong, 0, strong, 0.24], [2, parry, 0, strong, 0.24],
    [0, strong, 1, parry, 0.048], [0, attack, 0, defense, 0.2], [0, strong, 0, attack, 0.2], [0, attack, 0, attack, 0.2], [2, strong, 0, attack, 0.45],
    [0, parry, 0, attack, 0.65], [2, parry, 0, attack, 0.65], [2, defense, 0, attack, 0.45], [0, nothing, 0, strong, 0.12], [0, nothing, 0, attack, 0.65],
  ]) assert.equal(Number((meets({ stance: me }, mine, { stance: enemy }, comes).hurt ?? 0).toFixed(3)), hurt, JSON.stringify([me, mine, enemy, comes]));
});

// The base holds the dueling rules, with their tables in lists. These tests read its tables, so the script cannot say something else.
const PAGE = readFileSync(new URL('../../../base/rules/rules-of-an-exchange.md', import.meta.url), 'utf8');
const rowsOf = (...lists) => lists.flatMap((list) => rulesOf(`dueling/${list}`).map((row) => Object.values(row)));

test('war 15: the script decides each pair of moves as the tables of the dueling rules', () => {
  const kinds = { 'Quick blow': { kind: 'quick' }, 'Strong blow': { kind: 'strong' }, Parry: { kind: 'parry' }, 'Move that fails': { kind: 'nothing' }, 'Clean step': CLEAN, 'Other step': FORCED, 'Surge for attack': { kind: 'strong', surge: true }, 'Surge for defense': { kind: 'parry', surge: true } };
  // How far the enemy stands after me in the circle.
  const stances = { 'that you beat': 2, 'that beats you': 3, 'that you feed': 1, 'that feeds you': 4 };
  const rows = rowsOf('moves', 'steps', 'surges').map(([mine, comes, , me, enemy, meWounded, enemyWounded]) => {
    const words = Object.keys(stances).find((end) => comes.endsWith(end));
    return { mine, comes: words ? comes.replace(` ${words}`, '') : comes, stance: stances[words], ends: [me, enemy].map((cell) => cell.replace(' (proposal)', '')), wounds: [meWounded, enemyWounded] };
  });
  assert.equal(rows.length, 34);
  const seen = new Set();
  const one = (me, mine, enemy, comes) => {
    const result = meets({ stance: me }, mine, { stance: enemy }, comes), change = counted(5, mine, result, 10) - 5;
    const goes = mine.kind === 'step' ? 'Arrive' : result.reaches ? 'Move on' : 'Stay';
    return [`${goes}, ${change > 0 ? '+' : ''}${change}`, result.hurt ? `${Number((100 * result.hurt).toFixed(2))} ${result.heavy ? 'heavy' : 'light'}` : '–'];
  };
  for (const [mine, my] of Object.entries(kinds)) for (const [comes, their] of Object.entries(kinds)) for (const between of [0, 1, 2, 3, 4]) {
    const row = rows.filter((row) => row.mine === mine && row.comes === comes).sort((a, b) => (b.stance ?? -1) - (a.stance ?? -1)).find(({ stance }) => stance === undefined || stance === between);
    const [me, enemy] = [one(0, my, between, their), one(between, their, 0, my)];
    // Two equal moves have one row for both sides, so the other side reads it from the place of the enemy.
    if (mine === comes && row?.stance === undefined && rows.some((other) => other.mine === mine && other.comes === mine && other.stance === (5 - between) % 5)) continue;
    if (row) {
      seen.add(row);
      assert.deepEqual([me[0], enemy[0], me[1], enemy[1]], [...row.ends, ...row.wounds], `${mine} against ${comes}, ${between}`);
    } else if (!rows.some((row) => row.mine === comes && row.comes === mine)) {
      // The other pairs stand in the text: nothing can strike, so nobody is wounded, and each one pays the own move.
      const free = ['parry', 'step', 'nothing'];
      assert.ok(free.includes(my.kind) && free.includes(their.kind), `${mine} against ${comes} has no row`);
      const costs = (move) => (move.surge ? -1 : move === CLEAN ? -2 : 0);
      assert.deepEqual([me, enemy], [my, their].map((move) => [`${move.kind === 'step' ? 'Arrive' : 'Stay'}, ${costs(move)}`, '–']), `${mine} against ${comes}`);
    }
  }
  assert.equal(seen.size, rows.length);
});

test('war 15: the script uses the numbers of the dueling rules', () => {
  for (const [training, fails, heavy, wounds] of rowsOf('training').map((row) => row.map(Number))) {
    const who = { training };
    assert.deepEqual([Math.round(100 * late({ who, great: true, force: 10 })), Math.round(100 * late({ who, great: false, force: 10 })), Number(rules.turns(training).toFixed(2))], [fails, heavy, wounds], `training ${training}`);
  }
  assert.equal(rowsOf('training').length, 11);
  // Each number of the text and of the tables, as the script has it.
  const said = [PAGE, ...rowsOf('surges').flat()].join('\n');
  const percent = (chance) => Number((100 * chance).toFixed(2)), { FORCE, OWN_STANCE, LESS_ARMOR } = rules;
  for (const text of [
    `**Force:** Each fighter has ${FORCE}.`,
    `Each one takes ${rules.SECONDS} seconds`,
    `In ${percent(rules.BREAKS_OUT)} of 100 cases, the surge still breaks out`,
    `pushed back by a strong blow | ${percent(rules.TIRED_BY_A_PARRY)} × strength of the enemy ÷ own strength |`,
    'You make a surge | (15 − own strength) ÷ 1.5 |',
    `too long in one style | ${percent(rules.TIRED_BY_STAYING)} |`,
    `When it is above ${rules.TOO_LONG}, roll in each exchange`,
    `in the stance of the own sword | ${OWN_STANCE} |`,
    `the armor of a court knight | ${LESS_ARMOR} |`,
    `in ${percent(rules.DEEP)} of 100 cases, a heavy wound takes ${FORCE}`,
    `the loser dies in ${percent(rules.DIES)} of 100 cases`,
    `This can happen in ${percent(rules.BREAKS)} of 100 cases`,
    `this fighter gives up in ${percent(1 - rules.FIGHTS_ON_WITHOUT)} of 100 cases`,
  ]) assert.ok(said.includes(text), text);
  // The formulas of the text.
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a}, ${b}`);
  for (const strength of [1, 5, 10]) near(100 * rules.tiredByASurge(strength), (15 - strength) / 1.5);
  for (const training of [0, 8, 40, 77, 100]) for (const force of [10, 5, 2]) {
    const fails = 40 * (1 / 40) ** (training / 100), tired = 2 * Math.max(0, 5 - force), who = { training, cleverness: 7, courage: 3 };
    near(100 * late({ who, great: true, force }), fails + tired);
    near(100 * late({ who, great: false, force }), fails * (1.5 - training / 200) + tired);
    near(rules.turns(training), 0.85 * 0.4 ** (training / 100));
    near(100 * reads(who), 3 * 7 * (0.5 + training / 100));
    near(100 * wantsToStop({ who, force }), (10 - force) * (16 - 3) / 4);
  }
});

test('war 15: how often a blow wounds a fighter who steps', () => {
  const [quick, strong, attack] = [{ kind: 'quick' }, { kind: 'strong' }, { kind: 'strong', surge: true }];
  for (const [step, chances] of [[CLEAN, [0.02, 0.04, 0.25]], [FORCED, [0.07, 0.09, 0.6]], [FORWARD, [0.07, 0.09, 0.6]]]) {
    assert.deepEqual([quick, strong, attack].map((comes) => meets({ stance: 0 }, step, { stance: 0 }, comes).hurt), chances);
  }
});

test('war 15: a move fails, a sign is seen and a wounded fighter gives up as often as the numbers say', () => {
  const percent = (chance) => Math.round(1000 * chance) / 10;
  const fails = (great) => [0, 20, 40, 60, 80, 100].map((training) => percent(late({ who: { training }, great, force: 10 })));
  assert.deepEqual(fails(true), [40, 19.1, 9.1, 4.4, 2.1, 1]);
  assert.deepEqual(fails(false), [60, 26.8, 11.9, 5.2, 2.3, 1]);
  assert.equal(percent(reads({ cleverness: 5, training: 40 })), 13.5);
  assert.equal(percent(reads({ cleverness: 10, training: 100 })), 45);
  assert.equal(percent(wantsToStop({ who: { courage: 5 }, force: 6 })), 11);
  assert.equal(percent(wantsToStop({ who: { courage: 10 }, force: 10 })), 0);
});

test('war 15: a clean step is the safest one', () => {
  // A fighter who only steps lives longest when each step is clean.
  const some = { strength: 5, courage: 5, cleverness: 5, training: 40 };
  const lasts = (step) => many.slice(0, 400).reduce((sum, seed) => sum + duel({ ...some, name: 'one', habit: () => step }, { ...some, sword: 'fire', name: 'two', habit: ({ momentum }) => (momentum >= 2 ? 'surge strong' : 'strong') }, chance(seed)).blows, 0) / 400;
  const [clean, forced, forward] = ['clean step', 'forced step', 'forward step'].map(lasts);
  assert.ok(clean > 1.8 * forced && clean > 1.8 * forward, `${clean}, ${forced}, ${forward}`);
});

test('war 15: only a strong blow that moves on and a clean step make a stance new', () => {
  assert.ok(isNew({ reaches: true }, { kind: 'strong' }) && isNew({}, { kind: 'step', to: 3 }));
  assert.ok(!isNew({}, { kind: 'strong' }) && !isNew({ answers: true }, { kind: 'parry' }) && !isNew({}, { kind: 'step', to: 2 }) && !isNew({}, { kind: 'step', to: 1 }) && !isNew({}, { kind: 'nothing' }));
});

test('war 15: a normal sword and a tired body make a fighter late more often, less with training and more with each lost force', () => {
  const fresh = { who: { training: 40 }, great: true, force: 10 };
  const near = (one, two) => assert.ok(Math.abs(one - two) < 1e-9, `${one}, ${two}`);
  near(late({ ...fresh, force: 5 }), late(fresh));
  near(late({ ...fresh, force: 4 }), 0.02 + late(fresh));
  near(late({ ...fresh, force: 1 }), 0.08 + late(fresh));
  const weighs = (training) => late({ ...fresh, who: { training }, great: false }) / late({ ...fresh, who: { training } });
  near(weighs(0), 1.5);
  near(weighs(40), 1.3);
  near(weighs(100), 1);
  assert.ok(late({ ...fresh, who: { training: 95 } }) < 0.02 && late({ who: { training: 0 }, great: false, force: 1 }) <= 1);
});

test('war 15: each surge gives a sign, in each stance', () => {
  for (const stance of [0, 1, 2, 3, 4]) for (const kind of ['strong', 'parry']) assert.ok(!hides({ stance }, { kind, surge: true }));
});

test('war 15: in a duel, a clever enemy sees each quick blow that comes, but not in the stance of metal', () => {
  const some = { strength: 5, courage: 5, cleverness: 5, training: 40 };
  const wins = once((sword) => many.slice(0, 500).filter((seed) => duel({ ...some, training: 95, sword, name: 'one', habit: () => 'quick' }, { ...some, cleverness: 100, training: 8, name: 'two' }, chance(seed)).winner === 'one').length / 500);
  assert.ok(wins('metal') > wins('fire') + 0.1, `${wins('metal')}, ${wins('fire')}`);
});

test('war 15: the story of a duel tells about a surge and about a broken sword', () => {
  const some = { strength: 5, courage: 5, cleverness: 5, training: 40 };
  const both = many.map((seed) => duel({ ...some, sword: 'fire', name: 'one' }, { ...some, name: 'two' }, chance(seed)).turns).filter((turns) => turns.length === 2);
  assert.ok(both.length > 50 && both.every(([surge, breaks]) => surge.includes('surge') && breaks.endsWith('breaks')), `${both.length}`);
});

test('war 15: a living sword wins about eight of ten duels, for beginners and for masters', () => {
  const some = { strength: 5, courage: 5, cleverness: 5 };
  for (const training of [8, 40, 95]) {
    const won = many.filter((seed) => duel({ ...some, training, sword: 'fire', name: 'one' }, { ...some, training, sword: '', deadSword: true, name: 'two' }, chance(seed)).winner === 'one').length / 1000;
    assert.ok(won > 0.7 && won < 0.86, `${training}: ${won}`);
  }
});

test('war 15: a living sword stays the better one for weak and for strong bearers', () => {
  for (const strength of [1, 10]) {
    const some = { strength, courage: 5, cleverness: 5, training: 40 }, part = (one, two) => many.filter((seed) => duel({ ...some, ...one, name: 'one' }, { ...some, ...two, name: 'two' }, chance(seed)).winner === 'one').length / 1000;
    const won = part({ sword: 'fire' }, { deadSword: true });
    assert.ok(won > 0.7 && won < 0.86, `${strength}: ${won}`);
    const habit = part({ sword: 'fire', habit: (me, enemy) => ((enemy.stance + 2) % 5 === me.stance ? 'clean step' : 'strong') }, { sword: 'water' });
    assert.ok(habit < 0.52, `${strength}: ${habit}`);
  }
});

test('war 15: court knights fight shorter, and a living sword turns on who stays in one style', () => {
  const some = { strength: 5, courage: 5, cleverness: 5, training: 40, sword: '' };
  const middle = (more) => many.map((seed) => duel({ ...some, ...more, name: 'one' }, { ...some, ...more, name: 'two' }, chance(seed)).blows).sort((one, two) => one - two)[500];
  assert.ok(middle({ is: 'court' }) < 0.8 * middle({}));
  // Two bearers who only parry do not hurt each other, but the swords end it.
  assert.ok(middle({ sword: 'earth', habit: () => 'parry' }) < 400);
});

test('war 15: only a normal sword breaks, and masters fight the longest', () => {
  const some = { strength: 5, courage: 5, cleverness: 5, training: 40, sword: '' };
  const fights = (more, other = more) => many.map((seed) => duel({ ...some, name: 'one', ...more }, { ...some, name: 'two', ...other }, chance(seed)));
  const broken = (ends) => ends.filter(({ turns }) => turns.some((turn) => turn.endsWith('breaks'))).length;
  const middle = (ends) => ends.map(({ blows }) => blows).sort((one, two) => one - two)[500];
  assert.ok(broken(fights({ deadSword: true }, {})) > 50);
  assert.equal(broken(fights({ sword: 'fire' }, { deadSword: true })) + broken(fights({})), 0);
  const living = middle(fights({ sword: 'fire' }));
  assert.ok(living > 50 && middle(fights({ sword: 'fire', training: 95 })) > 1.3 * living);
  assert.ok(middle(fights({})) > 1.5 * living);
});

test('war 17, war 18, war 19, war 20: a school teaches more than money, a teacher makes it faster, and nobody is perfect', () => {
  const some = { people: 'Ondavan', ambition: 5, cleverness: 5 };
  const [rich, knight] = [some, { ...some, sword: 'fire' }];
  assert.ok(trainingOf(knight, 18) > trainingOf(rich, 18) && trainingOf(rich, 18) > trainingOf({ ...some, is: 'brigand' }, 18));
  assert.ok(trainingOf({ ...knight, teacher: { training: 90, cleverness: 9, loyalty: 9 } }, 26) > trainingOf(knight, 26) + 5);
  assert.ok(trainingOf({ ...knight, cleverness: 10, ambition: 10, duels: 100, teacher: { training: 95, cleverness: 10, loyalty: 10 } }, 60) < 100);
  assert.ok(trainingOf(rich, 50) < trainingOf(rich, 30) && trainingOf(rich, 70) >= 0.6 * trainingOf(rich, 30) - 1);
  assert.ok(trainingOf({ ...rich, duels: 3 }, 30) > trainingOf(rich, 30) && trainingOf({ ...rich, cleverness: 9 }, 30) > trainingOf(rich, 30));
  // A child learns faster, and who knows more learns less.
  const [child, older, grown, later] = [[14, 16], [16, 18], [18, 20], [38, 40]].map(([from, to]) => trainingOf(knight, to) - trainingOf(knight, from));
  assert.ok(child > 1.3 * older && grown > later);
});

test('war 17, war 19: each land has teachers, but one who knows living swords teaches more', () => {
  const some = { people: 'Ondavan', ambition: 5, cleverness: 5 };
  for (const one of [some, { ...some, is: 'court' }, { ...some, is: 'watch' }]) {
    const [alone, taught, byKnight] = [{ teacher: null }, {}, { teacher: { training: 72, cleverness: 5, loyalty: 6 } }].map((more) => trainingOf({ ...one, ...more }, 26));
    assert.ok(alone < taught && taught < byKnight, `${one.is}: ${alone}, ${taught}, ${byKnight}`);
  }
  // A knight of a court comes from a school, so a ruler of the same age knows less.
  assert.ok(trainingOf({ ...some, is: 'court' }, 18) > trainingOf(some, 18) + 5);
});

test('war 19: in an order, the best older sword bearer teaches the young ones', () => {
  const { all } = firstPeople();
  const bearers = Object.values(all).filter(({ sword }) => sword);
  const taught = bearers.filter(({ teacher }) => teacher);
  assert.ok(taught.length > bearers.length / 2);
  for (const one of taught) {
    const older = bearers.filter(({ order, born }) => order === one.order && one.born - born >= 10);
    assert.equal(one.teacher.training, Math.max(...older.map(({ training }) => training)));
  }
});

test('war 11: two people decide some wars, most of all between equal armies', () => {
  const asks = (one, two) => many.filter((seed) => challenge(one, two, chance(seed))).length;
  const [near, other] = halfway('Coflens', 'Narmay');
  assert.ok(asks(near, other) > 50);
  assert.ok(asks(near, other) > 3 * asks(army('Solvano', 570), defence('Ridouce')));
});

test('war 10: after a won fight for villages, the winner goes on to the town', () => {
  const wars = many.slice(0, 200).map((seed) => war('Lirost', [], chance(seed))).filter(({ villages, fight, won }) => villages && fight && won);
  const goesOn = wars.filter(({ then }) => then).length / wars.length;
  assert.ok(goesOn > 0.5 && goesOn < 0.95, `${goesOn}`);
});

test('war 11, war 12: about half of the duels end with a death, and lords fight, pay a knight of an order or send a knight of the court', () => {
  const [one, two] = halfway('Coflens', 'Narmay');
  const duels = [...many, ...many.map((seed) => seed + 1000)].map((seed) => challenge(one, two, chance(seed))).filter(Boolean);
  const deaths = duels.filter(({ fight }) => fight.end === 'dies').length / duels.length;
  assert.ok(deaths > 0.4 && deaths < 0.7, `${deaths}`);
  const kinds = new Set(duels.flatMap(({ champions }) => champions.map(({ is }) => is)));
  assert.deepEqual([...kinds].sort(), ['court', 'hired', 'ruler']);
  assert.ok(duels.every(({ champions: [a, b] }) => a.name !== b.name && (!a.order || a.order !== b.order)));
});

test('war 16: a knight who won a duel lives a life that ends, and only some rule a town or join an order', () => {
  const ends = many.map((seed) => { const luck = chance(seed); return life(courtKnight('Lirost', luck), seed % 3 ? 'villages' : 'Graddon', luck); });
  const share = (what) => ends.filter(({ story }) => story.some((step) => step.what.includes(what))).length / 1000;
  assert.ok(ends.every(({ ends: { is } }) => is === 'dead'));
  for (const what of ['says yes', 'knight of the order', 'the enemy']) assert.ok(share(what) > 0.01 && share(what) < 0.4, `${what}: ${share(what)}`);
});

test('war 13: a paid knight with a living sword brings a squire, who most often saves the sword', () => {
  // Only a rich city can pay for one.
  const [one, two] = halfway('Girest', 'Zommar');
  const duels = Array.from({ length: 6000 }, (_, i) => challenge(one, two, chance(i + 1))).filter(Boolean);
  const paid = duels.flatMap(({ champions, fight, sword }) => champions.filter(({ squire, name }) => squire && name === fight.loser).map(() => ({ end: fight.end, sword })));
  assert.ok(duels.flatMap(({ champions }) => champions).filter(({ is, sword }) => is === 'hired' && sword).every(({ squire }) => squire));
  assert.ok(paid.filter(({ end }) => end !== 'dies').every(({ sword }) => !sword));
  const dead = paid.filter(({ end }) => end === 'dies');
  assert.ok(dead.some(({ sword }) => sword) && dead.filter(({ sword }) => sword).length < dead.length / 2, `${dead.length}`);
});

const aim = { town: 'Foscar', km: 600, ratio: 1, hate: 0, onTheWay: [] };
test('war 1: a foreign town on the way stops many wars, so Solvano meets Ridouce and Quires first', () => {
  assert.ok(rateAim({ ...aim, onTheWay: ['Ridouce'] }).wish <= 0.5 * rateAim(aim).wish);
  assert.ok(targets('Solvano').find(({ town }) => town === 'Quires').onTheWay.includes('Ridouce'));
  for (const who of ['Ferrun', 'Lirost', 'Maigel', 'Solvano']) assert.ok(targets(who)[0].km < 1500, who);
});

test('war 2: the easiest town comes first, and only strong walls or a huge grudge send an army farther', () => {
  const near = rateAim(aim), far = rateAim({ ...aim, km: 1200 });
  assert.ok(near.wish > far.wish);
  assert.ok(rateAim({ ...aim, ratio: 0.4 }).wish < far.wish);
  assert.ok(rateAim({ ...aim, km: 1200, hate: 10 }).wish > near.wish && rateAim({ ...aim, km: 1200, hate: 3 }).wish < near.wish);
});

test('war 4: who promised to protect a town stands behind its walls too', () => {
  const helped = ['Graddon', 'Valmor', 'Passavent', 'Nocant', 'Lumera', 'Tendelo'].filter((town) => protectorOf(town) && protectorOf(town) !== town);
  assert.ok(helped.length);
  for (const town of helped) assert.ok(size(defence(town)) > size(army(town, 0)), town);
});

test('war 12, war 14: a broken promise takes hope, and it is rarer when a lord won in person', () => {
  const [one, two] = halfway('Coflens', 'Narmay');
  const duels = Array.from({ length: 4000 }, (_, i) => challenge(one, two, chance(i + 1))).filter(Boolean);
  const breaks = (person) => { const all = duels.filter(({ best }) => (best.is === 'ruler') === person); return all.filter(({ kept }) => !kept).length / all.length; };
  assert.ok(breaks(true) > 0 && breaks(true) < 0.8 * breaks(false), `${breaks(true)} and ${breaks(false)}`);
  const loyal = (loyalty) => many.map((seed) => challenge({ ...one, leader: { ...one.leader, loyalty } }, two, chance(seed))).filter((end) => end?.loser === one.name && !end.kept).length;
  assert.ok(loyal(1) > loyal(9));
  const villages = targets('Coflens').find((one) => one.villages && one.town === 'Narmay');
  const broken = many.map((seed) => war('Coflens', [], chance(seed), { aim: villages })).filter(({ duel: before, fight }) => before && fight);
  assert.ok(broken.length);
  for (const { duel: before, fight } of broken) for (const { name, left } of fight.sides) assert.equal(left.hope, Math.max(1, army(name, 100).hope - (name === before.loser ? 3 : 0) - (name === fight.loser ? 2 : 0)));
});

test('war 21: hunger never opens a town on stilts', () => {
  const stilts = ['Foscar', 'Ferrun', 'Coflens', 'Narmay', 'Lirost', 'Graddon', 'Valmor', 'Tendelo', 'Malfan'].filter((name) => PLACE[name].t === 'stilt');
  assert.ok(stilts.length);
  for (const place of stilts) for (const seed of many.slice(0, 200)) assert.notEqual(siege({ ...army('Solvano', 100) }, { ...defence(place), foodDays: 10 }, place, 100, chance(seed)).how, 'hunger');
  assert.ok(many.slice(0, 200).some((seed) => siege(army('Solvano', 100), { ...defence('Ridouce'), foodDays: 10 }, 'Ridouce', 100, chance(seed)).how === 'hunger'));
});

// The events that move an army. A realm that grows by bread sends none, and an order can take a road by a duel.
const MOVES = ['attack', 'the others unite', 'two orders fight', 'an order takes a town', 'brigands rob villages', 'brigands attack a town', 'an order hunts brigands', 'a ruler takes a pass', 'a war between brothers', 'the lords unite', 'the realm of the knights attacks', 'people fight a beast', 'younger children take land', 'somebody comes back', 'two clans fight for a field', 'a clan robs a town', 'a whole people walks', 'the clans stand together', 'two clans fight for water', 'a clan walks to Mirova', 'all clans come out', 'hunters find a hidden place', 'a grove fights the cutters', 'a war at the edge of the forest', 'free villages fight a lord', 'a town takes the mine', 'the sea people burn the rafts', 'an order bends the knee', 'an order burns a school', 'the hunt for the druids'];
const moves = ({ what, how, dead }) => MOVES.includes(what) || (what === 'a realm grows' && how !== 'bread') || (what === 'an order takes a road' && dead !== undefined);

test('war 31: no event with an army misses its start or its goal, and each lord has one', SLOW, () => {
  // In the world with the seed 6, the younger children of a house that is not a town take land in the year 77.
  for (const event of [...centuries(), years(6, 80)].flatMap(({ events }) => events).filter(moves)) {
    assert.ok(event.armies?.length, event.what);
    for (const { who, from, to } of event.armies) assert.ok(who && PLACE[from] && PLACE[to], `${event.what}: ${who} from ${from} to ${to}`);
    if (['the others unite', 'the lords unite'].includes(event.what)) for (const lord of event.lords) assert.ok(event.armies.some(({ who }) => who === lord), `${event.what}: ${lord}`);
  }
});
