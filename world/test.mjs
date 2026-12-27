// node --test world/test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { army, arrives, defence, distance, protectorOf, size } from './army.mjs';
import { battle } from './battle.mjs';
import { beastsYear, comes, reaches } from './beasts.mjs';
import { challenge } from './challenge.mjs';
import { chance } from './chance.mjs';
import { coalition } from './coalition.mjs';
import { counted, duel, hides, meets } from './duel.mjs';
import { firstFood, harvest } from './food.mjs';
import { grain, soil } from './harvest.mjs';
import { attacked, help, rises } from './hunger.mjs';
import { courtKnight, life } from './duelist.mjs';
import { aYear, danger } from './generations.mjs';
import { firstPeople, isAlive } from './people.mjs';
import { court } from './court.mjs';
import { customsYear, has } from './customs.mjs';
import { faithYear } from './faith.mjs';
import { sickness, sicknessYear } from './sickness.mjs';
import { decides, dies, follow, heirs, overthrow, seatOfTown } from './seats.mjs';
import { risk, year } from './hold.mjs';
import { kings, shareOf } from './kings.mjs';
import { league } from './league.mjs';
import { CITIES, firstDay, rate } from './lists.mjs';
import { firstOrders } from './orders.mjs';
import { magicYear } from './magic.mjs';
import { passes, realms } from './passes.mjs';
import { PLACE, way } from './roads.mjs';
import { siege } from './siege.mjs';
import { seconds } from './splits.mjs';
import { ground } from './streets.mjs';
import { targets } from './target.mjs';
import { emptyPart, firstRoads, money, tolls, traffic } from './tolls.mjs';
import { trainingOf } from './training.mjs';
import { war } from './war.mjs';

const many = Array.from({ length: 1000 }, (_, i) => i + 1);
const halfway = (one, two) => [one, two].map((name) => army(name, distance(one, two) / 2));
const wins = (attacker, defender) => many.filter((seed) => battle(attacker, defender, chance(seed)).winner === attacker.name).length;
const EVEN = [['Ferrun', 'Foscar'], ['Coflens', 'Narmay'], ['Lirost', 'Graddon']];

test('streets are earth, and stone lies only where heavy loads arrive', () => {
  for (const region of ['Tranelle', 'Varagne', 'Neresol', 'Medrenne']) {
    assert.equal(ground({ region }), 'earth');
    assert.equal(ground({ region, wet: true }), 'planks');
    assert.equal(ground({ region, steep: true }), region === 'Neresol' ? 'lava stones' : 'earth');
    for (const place of ['harbour', 'bridge end', 'castle yard']) assert.equal(ground({ region, place }), 'stone');
    assert.equal(ground({ region, place: 'harbour', wet: true }), 'planks');
  }
  assert.throws(() => ground({ place: 'market' }));
});

test('the same seed gives the same battle', () => {
  const [one, two] = halfway('Ferrun', 'Foscar');
  assert.deepEqual(battle(one, two, chance(7)), battle(one, two, chance(7)));
});

test('between lords of the Mere, as many people die as the rates say', () => {
  const ends = EVEN.flatMap(([one, two]) => many.map((seed) => battle(...halfway(one, two), chance(seed))));
  const dead = (which) => ends.reduce((all, end) => { const side = end.sides.find(({ name }) => name === end[which]); return all + side.dead / side.came; }, 0) / ends.length * 100;
  assert.ok(Math.abs(dead('loser') - rate('Dead in a battle, losers')) < 4, `${dead('loser')} of 100 losers`);
  assert.ok(Math.abs(dead('winner') - rate('Dead in a battle, winners')) < 4, `${dead('winner')} of 100 winners`);
});

test('each part of an army changes how often it wins', () => {
  const [one, two] = halfway('Ferrun', 'Foscar');
  const before = wins(one, two);
  const { leader, fighters } = one;
  for (const better of [{ training: 9 }, { hope: 10 }, { leader: { ...leader, cleverness: 9 } }, { fighters: { ...fighters, knights: 200 } }, { days: 0 }]) {
    assert.ok(wins({ ...one, ...better }, two) > before, JSON.stringify(better));
  }
  assert.ok(wins(one, { ...two, walls: 9 }) < before, 'walls');
});

test('the smaller side can win, and a far army is small', () => {
  const [one, two] = halfway('Lirost', 'Graddon');
  assert.ok(wins(two, one) > 50);
  const total = ({ fighters }) => Object.values(fighters).reduce((all, n) => all + n, 0);
  assert.ok(total(army('Ferrun', 1500)) > total(army('Ferrun', 600)) / 2);
  assert.ok(total(army('Ferrun', 3000)) < total(army('Ferrun', 600)) / 10);
  assert.ok(army('Ferrun', 1500).carts > 1000);
});

test('nobody who has fallen leads or fights on', () => {
  for (const seed of many) {
    const { sides, leader } = battle(...halfway('Belisond', 'Luctarond'), chance(seed));
    for (const { fallen, dead, came } of sides) {
      assert.equal(new Set(fallen).size, fallen.length);
      assert.ok(dead <= came);
    }
    if (leader && leader.fate !== 'dies') assert.ok(!sides.some(({ fallen }) => fallen.includes(leader.name)));
  }
});

test('roads meet at a fork, and nobody walks through a grove', () => {
  assert.equal(way('Donselva', 'Montrem').km, 410);
  assert.ok(way('Valmor', 'Attenport').km > 10000);
  assert.deepEqual(way('Solvano', 'Quires').through, ['Ridouce']);
  assert.ok(way('Donselva', 'Vassarn').through.every((place) => place !== 'Pluvisem'));
  assert.ok(!way('Fincrev', 'Luscet').through.includes('Grassaut'));
});

test('the great quarrels of the first day come first', () => {
  for (const [who, other] of [['Ferrun', 'Foscar'], ['Coflens', 'Narmay'], ['Lirost', 'Graddon'], ['Solvano', 'Ridouce'], ['Severast', 'Passavent']]) assert.equal(targets(who)[0].town, other);
});

test('nobody attacks what already obeys', () => {
  const first = targets('Solvano', ['Ridouce', 'Quires']);
  assert.ok(first.every(({ town }) => !['Solvano', 'Ridouce', 'Quires'].includes(town)));
  assert.ok(targets('Foscar').every(({ town }) => protectorOf(town) !== 'Foscar'));
});

test('half of an army lands on an island when it pays, and less when the ruler is already strong', () => {
  const lands = (holds) => size(arrives('Ferrun', 'Lumera', 900, holds)) / size(army('Ferrun', 900));
  assert.ok(Math.abs(lands([]) - 0.5) < 0.01);
  assert.ok(Math.abs(lands(['Tendelo', 'Malfan', 'Valmor']) - 0.3) < 0.01);
});

test('a siege ends with hunger, a traitor, the harvest or too few people', () => {
  const ends = (who, place) => many.map((seed) => siege(arrives(who, place, way(who, place).km), defence(place), place, way(who, place).km, chance(seed)));
  const near = ends('Lirost', 'Graddon');
  assert.ok(near.every(({ how }) => ['hunger', 'traitor', 'too few'].includes(how)));
  assert.ok(ends('Solvano', 'Ridouce').filter(({ how }) => how === 'harvest').length > 800);
});

test('a far town is harder to rule, but not always lost', () => {
  const held = { km: 300, people: 3000, guard: 90, loyalty: 5, years: 0, byForce: true, wanted: 0 };
  assert.ok(risk({ ...held, km: 3000 }) > 2 * risk(held));
  assert.ok(risk({ ...held, byForce: false }) < risk(held));
  assert.ok(risk({ ...held, wanted: 9 }) > risk(held));
  const obeys = many.filter((seed) => { const luck = chance(seed); let town = { ...held, km: 3000 }; do town = year(town, luck); while (town.event === 'obeys' && town.years < 10); return town.event === 'obeys'; });
  assert.ok(obeys.length > 100 && obeys.length < 700, `${obeys.length} of 1,000`);
});

test('each war makes a coalition smaller, and the far lords leave first', () => {
  const lords = ['Narmay', 'Lirost', 'Boccalt'];
  const size = (wars) => Object.values(coalition(lords, 'Coflens', 'Coflens', { wars }).army?.fighters ?? {}).reduce((all, n) => all + n, 0);
  assert.ok(size(0) > size(1) && size(1) > size(2));
  const { members } = coalition(lords, 'Coflens', 'Coflens', { wars: 2 });
  assert.equal(members.find(({ comes }) => comes).lord, 'Narmay');
});

test('the same seed gives the same war', () => {
  for (const seed of [1, 2, 3]) assert.deepEqual(war('Lirost', [], chance(seed)), war('Lirost', [], chance(seed)));
});

test('a beaten army brings a small part of its carts home, and more when more people live', () => {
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

test('the better fighter wins more duels, and somebody always dies when it goes to the death', () => {
  const good = { name: 'one', strength: 8, courage: 7, cleverness: 6, sword: 'water' }, weak = { name: 'two', strength: 5, courage: 5, cleverness: 5, sword: '' };
  const ends = many.map((seed) => duel(good, weak, chance(seed)));
  const won = ends.filter(({ winner }) => winner === 'one').length;
  assert.ok(won > 700 && won < 990, `${won} of 1,000`);
  assert.ok(ends.filter(({ end }) => end === 'dies').length < 500);
  assert.ok(many.every((seed) => duel(good, weak, chance(seed), true).end === 'dies'));
});

test('training counts more than the sword, and the sword more than the rest', () => {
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
test('each pair of moves follows the rules of an exchange', () => {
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

test('a surge takes 1 momentum from the enemy that it reaches, and is stronger in the stance of its sword', () => {
  const [blow, parry, quick] = [{ kind: 'strong', surge: true }, { kind: 'parry' }, { kind: 'quick' }];
  const [fire, water] = [{ stance: 1 }, { stance: 4 }];
  assert.ok(meets(water, parry, fire, blow).struck && !meets(water, { ...parry, surge: true }, fire, blow).struck && !meets(water, quick, fire, blow).struck);
  assert.ok(meets(water, parry, { ...fire, own: 1 }, blow).hurt > meets(water, parry, { ...fire, own: 3 }, blow).hurt);
});

test('momentum pays for the surges, and stays between 0 and 10', () => {
  const [strong, parry, attack, defense, clean] = [{ kind: 'strong' }, { kind: 'parry' }, { kind: 'strong', surge: true }, { kind: 'parry', surge: true }, { kind: 'step', costs: 2 }];
  assert.deepEqual([counted(2, attack, {}, 10), counted(2, attack, { reaches: true }, 10), counted(1, defense, { answers: true }, 10), counted(1, defense, {}, 10)], [0, 1, 1, 0]);
  assert.deepEqual([counted(1, clean, {}, 10), counted(0, parry, { struck: true }, 10), counted(3, parry, { struck: true }, 10), counted(10, strong, { reaches: true }, 10)], [0, 0, 2, 10]);
});

test('metal gives no sign of its quick blow and its parry', () => {
  const hidden = [0, 1, 2, 3, 4].flatMap((stance) => ['quick', 'strong', 'parry', 'step'].filter((kind) => hides({ stance }, { kind })).map((kind) => `${stance} ${kind}`));
  assert.deepEqual(hidden, ['3 quick', '3 parry']);
});

test('no habit wins against a fighter who chooses well', () => {
  const some = { strength: 5, courage: 5, cleverness: 5 };
  const ready = ({ momentum }) => momentum >= 2;
  const habits = { 'always strong': () => 'strong', 'surge at each chance': (me) => (ready(me) ? 'surge strong' : 'strong'), 'only quick': () => 'quick', 'only parry': () => 'parry', 'waits for a surge': (me) => (ready(me) ? 'surge strong' : 'parry') };
  for (const training of [40, 95]) for (const [name, habit] of Object.entries(habits)) {
    const won = many.slice(0, 500).filter((seed) => duel({ ...some, training, sword: 'fire', name: 'one', habit }, { ...some, training, sword: 'water', name: 'two' }, chance(seed)).winner === 'one').length / 500;
    assert.ok(won < 0.52, `${name}, training ${training}: ${won}`);
  }
});

test('a living sword wins about eight of ten duels, for beginners and for masters', () => {
  const some = { strength: 5, courage: 5, cleverness: 5 };
  for (const training of [8, 40, 95]) {
    const won = many.filter((seed) => duel({ ...some, training, sword: 'fire', name: 'one' }, { ...some, training, sword: '', deadSword: true, name: 'two' }, chance(seed)).winner === 'one').length / 1000;
    assert.ok(won > 0.7 && won < 0.86, `${training}: ${won}`);
  }
});

test('court knights fight shorter, and a living sword turns on who stays in one style', () => {
  const some = { strength: 5, courage: 5, cleverness: 5, training: 40, sword: '' };
  const middle = (more) => many.map((seed) => duel({ ...some, ...more, name: 'one' }, { ...some, ...more, name: 'two' }, chance(seed)).blows).sort((one, two) => one - two)[500];
  assert.ok(middle({ is: 'court' }) < 0.8 * middle({}));
  // Two bearers who only parry do not hurt each other, but the swords end it.
  assert.ok(middle({ sword: 'earth', habit: () => 'parry' }) < 400);
});

test('only a normal sword breaks, and masters fight the longest', () => {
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

test('a school teaches more than money, a teacher makes it faster, and nobody is perfect', () => {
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

test('each land has teachers, but one who knows living swords teaches more', () => {
  const some = { people: 'Ondavan', ambition: 5, cleverness: 5 };
  for (const one of [some, { ...some, is: 'court' }, { ...some, is: 'watch' }]) {
    const [alone, taught, byKnight] = [{ teacher: null }, {}, { teacher: { training: 72, cleverness: 5, loyalty: 6 } }].map((more) => trainingOf({ ...one, ...more }, 26));
    assert.ok(alone < taught && taught < byKnight, `${one.is}: ${alone}, ${taught}, ${byKnight}`);
  }
  // A knight of a court comes from a school, so a ruler of the same age knows less.
  assert.ok(trainingOf({ ...some, is: 'court' }, 18) > trainingOf(some, 18) + 5);
});

test('in an order, the best older sword bearer teaches the young ones', () => {
  const { all } = firstPeople();
  const bearers = Object.values(all).filter(({ sword }) => sword);
  const taught = bearers.filter(({ teacher }) => teacher);
  assert.ok(taught.length > bearers.length / 2);
  for (const one of taught) {
    const older = bearers.filter(({ order, born }) => order === one.order && one.born - born >= 10);
    assert.equal(one.teacher.training, Math.max(...older.map(({ training }) => training)));
  }
});

test('two people decide some wars, most of all between equal armies', () => {
  const asks = (one, two) => many.filter((seed) => challenge(one, two, chance(seed))).length;
  const [near, other] = halfway('Coflens', 'Narmay');
  assert.ok(asks(near, other) > 50);
  assert.ok(asks(near, other) > 3 * asks(army('Solvano', 570), defence('Ridouce')));
});

test('after a won fight for villages, the winner goes on to the town', () => {
  const wars = many.slice(0, 200).map((seed) => war('Lirost', [], chance(seed))).filter(({ villages, fight, won }) => villages && fight && won);
  const goesOn = wars.filter(({ then }) => then).length / wars.length;
  assert.ok(goesOn > 0.5 && goesOn < 0.95, `${goesOn}`);
});

test('about half of the duels end with a death, and lords fight, pay a knight of an order or send a knight of the court', () => {
  const [one, two] = halfway('Coflens', 'Narmay');
  const duels = [...many, ...many.map((seed) => seed + 1000)].map((seed) => challenge(one, two, chance(seed))).filter(Boolean);
  const deaths = duels.filter(({ fight }) => fight.end === 'dies').length / duels.length;
  assert.ok(deaths > 0.4 && deaths < 0.7, `${deaths}`);
  const kinds = new Set(duels.flatMap(({ champions }) => champions.map(({ is }) => is)));
  assert.deepEqual([...kinds].sort(), ['court', 'hired', 'ruler']);
  assert.ok(duels.every(({ champions: [a, b] }) => a.name !== b.name && (!a.order || a.order !== b.order)));
});

test('a knight who won a duel lives a life that ends, and only some rule a town or join an order', () => {
  const ends = many.map((seed) => { const luck = chance(seed); return life(courtKnight('Lirost', luck), seed % 3 ? 'villages' : 'Graddon', luck); });
  const share = (what) => ends.filter(({ story }) => story.some((step) => step.what.includes(what))).length / 1000;
  assert.ok(ends.every(({ ends: { is } }) => is === 'dead'));
  for (const what of ['says yes', 'knight of the order', 'the enemy']) assert.ok(share(what) > 0.01 && share(what) < 0.4, `${what}: ${share(what)}`);
});

test('a paid knight with a living sword brings a squire, who most often saves the sword', () => {
  const [one, two] = halfway('Ferrun', 'Foscar');
  const duels = Array.from({ length: 6000 }, (_, i) => challenge(one, two, chance(i + 1))).filter(Boolean);
  const paid = duels.flatMap(({ champions, fight, sword }) => champions.filter(({ squire, name }) => squire && name === fight.loser).map(() => ({ end: fight.end, sword })));
  assert.ok(duels.flatMap(({ champions }) => champions).filter(({ is, sword }) => is === 'hired' && sword).every(({ squire }) => squire));
  assert.ok(paid.filter(({ end }) => end !== 'dies').every(({ sword }) => !sword));
  const dead = paid.filter(({ end }) => end === 'dies');
  assert.ok(dead.some(({ sword }) => sword) && dead.filter(({ sword }) => sword).length < dead.length / 2, `${dead.length}`);
});

const years = (seed, count, wars) => {
  const luck = chance(seed);
  let food = firstFood();
  const events = [];
  for (let i = 0; i < 2 * count; i++) { const end = harvest(food, luck, wars); food = end.food; events.push(...end.events); }
  return { food, events };
};

test('on the first day, each land has enough food for a normal year', () => {
  for (const { name, people, fields, other, buys, sells } of firstFood().lands) {
    const [has, eats] = [fields + other + buys - sells, people * 0.28];
    assert.ok(has >= eats * 0.99, `${name}: ${has} of ${eats}`);
  }
});

test('soil without stones, bad weather and war take a part of the harvest', () => {
  assert.equal(soil(1), 1);
  assert.ok(Math.abs(soil(0) - 400 / 750) < 1e-9);
  assert.ok(grain({ fields: 100, war: true }, 1) < 100 && grain({ fields: 100 }, 0.7) < 100);
});

test('ten calm years, the stores of Varagne open after about ten years, and hunger comes to the Mere after about twenty', () => {
  const seeds = many.slice(0, 40);
  const hard = (events) => events.filter(({ what, region, miss }) => what === 'hunger' && region === 'Tranelle' && miss > 0.05).length;
  assert.ok(seeds.filter((seed) => hard(years(seed, 8).events)).length < 8);
  assert.ok(seeds.filter((seed) => hard(years(seed, 25).events)).length > 28);
  const low = seeds.filter((seed) => years(seed, 12).food.lands.filter(({ pays, store, full }) => pays && store < 0.6 * full).length >= 3);
  assert.ok(low.length > 20, `${low.length}`);
});

test('nobody appears or disappears without a cause in a hunger', () => {
  const luck = chance(3);
  let food = firstFood();
  for (let i = 0; i < 200; i++) {
    const all = (lands) => lands.reduce((sum, { people }) => sum + people, 0);
    const before = all(food.lands);
    const end = harvest(food, luck);
    const dies = { hunger: ({ dead, bandits }) => dead + bandits, rising: ({ dead }) => dead, attack: ({ dead }) => Object.values(dead).reduce((sum, n) => sum + n, 0), 'the Tremor walks': ({ dead }) => dead, 'people fight a beast': ({ dead }) => dead, 'an accident of a student': ({ dead }) => dead, 'the lords unite': ({ dead }) => dead, 'a realm grows': ({ dead }) => dead, 'the others unite': ({ dead }) => dead, 'an order bends the knee': ({ dead }) => dead, 'a great sickness': ({ dead }) => dead, 'a sickness in a town': ({ dead }) => dead, 'the walk to the giant': ({ dead }) => dead };
    const gone = end.events.reduce((sum, event) => sum + (dies[event.what]?.(event) ?? 0), 0);
    const born = all(end.food.lands) - before + gone;
    assert.ok(born >= 0 && born < before * 0.001, `${born}`);
    assert.ok(end.food.lands.every(({ people, store }) => people > 0 && store >= 0));
    food = end.food;
  }
});

// A hungry town, and one change in it or in the others.
const hungry = (name, change = {}, others = {}) => {
  const food = firstFood();
  const lands = food.lands.map((land) => (land.name === name ? { ...land, store: 0, hungry: 3, ...change } : land.ruler ? { ...land, ...others, ruler: { ...land.ruler, ...others.ruler } } : land));
  return { food, lands, land: lands.find((land) => land.name === name) };
};

test('a loyal neighbor sends grain, an ambitious one keeps it, and nobody asks an enemy', () => {
  const comes = (ruler) => many.slice(0, 200).reduce((sum, seed) => { const { food, land, lands } = hungry('Valmor', {}, { ruler }); return sum + help(food, land, lands, 300, chance(seed)).arrives; }, 0);
  assert.ok(comes({ loyalty: 9, ambition: 3 }) > 2 * comes({ loyalty: 2, ambition: 9 }));
  const { food, land, lands } = hungry('Graddon');
  assert.ok(many.slice(0, 200).every((seed) => help(food, land, lands, 10, chance(seed)).events.every((one) => one.land !== 'Lirost')));
});

test('people rise more often when they do not love their ruler', () => {
  const times = (obeys) => { const { land } = hungry('Durrive', { obeys }); return many.filter((seed) => rises(land, 0.3, chance(seed))).length; };
  assert.ok(times(2) > 2 * times(4.5));
  assert.equal(times(7), 0);
});

test('only an enemy attacks a hungry town', () => {
  const who = (name) => new Set(many.slice(0, 150).map((seed) => { const { food, land, lands } = hungry(name); return attacked(food, land, lands, chance(seed))?.who; }).filter(Boolean));
  assert.deepEqual([...who('Graddon')], ['Lirost']);
  assert.deepEqual([...who('Vetroner')], []);
});

test('a clever ruler has more grain in the store', () => {
  const store = (cleverness) => {
    const luck = chance(5);
    let food = firstFood();
    for (const one of Object.values(food.folk.all)) one.cleverness = cleverness;
    for (let i = 0; i < 6; i++) food = harvest(food, luck).food;
    return food.lands.reduce((sum, land) => sum + land.store, 0);
  };
  assert.ok(store(9) > store(4) * 1.1);
});

test('people die as often as the rates say', () => {
  const alive = (from, to) => Array.from({ length: to - from }, (_, i) => 1 - danger(from + i)).reduce((all, part) => all * part, 1);
  assert.ok(Math.abs(1 - alive(0, 5) - rate('Children who die before the age of 5') / 100) < 0.01);
  assert.ok(Math.abs(1 - alive(5, 20) - rate('Children who die between 5 and 20') / 100) < 0.01);
  assert.ok(Math.abs(alive(20, rate('Usual age at death of an adult')) - 0.5) < 0.03);
  assert.ok(Math.abs(alive(20, 60) - 0.1) < 0.03);
});

test('for a hundred years, somebody lives on each seat, and the world follows some hundred people', () => {
  for (const seed of [1, 2, 3]) {
    const [folk, luck] = [firstPeople(), chance(seed)];
    for (let year = 0; year < 100; year++) {
      aYear(folk, luck);
      assert.ok(folk.seats.every(({ holder }) => folk.all[holder]));
      const alive = Object.values(folk.all).filter(isAlive);
      assert.ok(alive.length > 400 && alive.length < 1100, `${alive.length} in the year ${folk.year}`);
      assert.ok(alive.every(({ spouse, id }) => !spouse || folk.all[spouse].spouse === id));
      assert.equal(alive.filter(({ sword }) => sword).length, 122);
    }
  }
});

test('the first child follows, then a brother or a sister, and a child gets a regent', () => {
  const folk = firstPeople();
  const seat = seatOfTown(folk, 'Ferrun');
  assert.deepEqual(heirs(folk, seat).map(({ name }) => name), ['Leandrio', 'Perenella', 'Estevaro']);
  const [first, second] = heirs(folk, seat);
  for (const one of [first, folk.all[seat.holder]]) dies(folk, one, 'a sickness');
  follow(folk, seat, chance(1), () => {});
  assert.equal(seat.holder, second.id);
  assert.equal(decides(folk, 'Ferrun').name, 'Marvino');
});

test('only women follow in the fishing families', () => {
  const folk = firstPeople();
  const seats = folk.seats.filter(({ how }) => how === 'first daughter');
  assert.equal(seats.length, 8);
  assert.ok(seats.every((seat) => heirs(folk, seat).length && heirs(folk, seat).every(({ woman }) => woman)));
});

test('a ruler whom the people drive out wants to come back', () => {
  const ends = many.slice(0, 40).map((seed) => { const folk = firstPeople(); let end; overthrow(folk, 'Valmor', chance(seed), (event) => { end = { ...event, claims: folk.claims, holder: seatOfTown(folk, 'Valmor').holder }; }); return end; });
  assert.ok(ends.every(({ before, holder }) => before !== holder));
  assert.ok(ends.some(({ end }) => end === 'dies') && ends.filter(({ end }) => end === 'flees').every(({ claims, before }) => claims.some(({ who }) => who === before)));
});

test('the first secrets are about real people, and a family secret can come out', () => {
  const folk = firstPeople();
  assert.deepEqual(folk.secrets.map(({ who }) => folk.all[who].name), ['Estevar', 'Madoro', 'Cosande', 'Zever']);
  const told = many.slice(0, 300).flatMap((seed) => { const folk = firstPeople(), events = []; court(folk, chance(seed), (event) => event && events.push(event), { mood: () => 5, quarrel: () => 0 }); return events; });
  const out = told.filter(({ what }) => what === 'a birth comes out');
  assert.ok(out.some(({ land, other }) => land === 'Foscar' && other === 'Ferrun') && out.some(({ end }) => end === 'wants the seat'));
  assert.ok(told.every(({ what }) => what !== 'letters become a peace'));
});

test('the letters become a peace when Cosande rules Coflens', () => {
  const folk = firstPeople(), events = [];
  seatOfTown(folk, 'Coflens').holder = '34';
  court(folk, chance(1), (event) => event && events.push(event), { mood: () => 5, quarrel: () => 0 });
  assert.deepEqual(events.find(({ what }) => what === 'letters become a peace').quarrel, ['Coflens', 'Narmay', -4]);
});

test('the world blames an old enemy for a murder', () => {
  const told = many.slice(0, 400).flatMap((seed) => {
    const folk = firstPeople(), events = [];
    Object.assign(folk.all['34'], { ambition: 10, loyalty: 1 });
    court(folk, chance(seed), (event) => event && events.push(event), { mood: () => 5, quarrel: (one, two) => ([one, two].sort().join() === 'Coflens,Narmay' ? 8 : 0) });
    return events.filter(({ what, land }) => what === 'a murder' && land === 'Coflens').map((event) => ({ ...event, holder: seatOfTown(folk, 'Coflens').holder }));
  });
  assert.ok(told.length > 5 && told.every(({ blamed, who }) => blamed === 'Narmay' && who === '34'));
});

test('in the first year, each order gets and pays what the list says', () => {
  const roads = firstRoads();
  const gives = tolls(roads);
  const { all } = firstOrders(roads);
  for (const row of firstDay('orders')) {
    const { income, cost } = money(all[row.order], roads, gives);
    assert.ok(Math.abs(income - row.income_in_a_year) < 1 && Math.abs(cost - row.cost_in_a_year) < 1, row.order);
  }
});

test('caravans leave a dear or a dangerous road, and take another one', () => {
  const carts = (change) => {
    const roads = firstRoads();
    const [one, other] = ['Secorshon', 'Nova Shon'].map((name) => roads.find(({ road }) => road === name));
    Object.assign(one, change);
    const all = traffic(roads);
    return [one, other].map((part) => all.get(part).grain);
  };
  const usual = carts({});
  for (const change of [{ toll: 2 }, { holds: {} }, { robbedUntil: 5 }, { brokenUntil: 5 }]) {
    const [less, more] = carts(change);
    assert.ok(less < usual[0] * 0.8 && more > usual[1], JSON.stringify(change));
  }
});

// A century of the orders for each seed, with the events and the state after each year.
const centuries = [1, 2, 3, 4].map((seed) => {
  const luck = chance(seed), events = [], states = [];
  let food = firstFood();
  for (let i = 0; i < 200; i++) {
    const end = harvest(food, luck);
    food = end.food;
    events.push(...end.events);
    if (i % 2) states.push(food);
  }
  return { events, states };
});

test('for a hundred years, no toll is taken two times, and each order has a leader and living swords', () => {
  for (const { states } of centuries) for (const { roads, orders, folk, magic } of states) {
    const names = Object.keys(orders.all);
    for (const { holds } of roads) assert.ok(Object.keys(holds).every((name) => names.includes(name)) && Object.values(holds).reduce((sum, share) => sum + share, 0) < 1.001);
    assert.ok(roads.every((part) => emptyPart(part) <= 1));
    const bearers = Object.values(folk.all).filter((one) => one.sword);
    assert.ok(bearers.length <= 122 + magic.made && bearers.every(({ order }) => names.includes(order)));
    for (const [name, { knights, coins }] of Object.entries(orders.all)) {
      assert.equal(folk.seats.filter(({ title }) => title === `Leader of ${name}`).length, 1);
      assert.ok(knights > 0 && coins >= 0);
    }
  }
});

test('the first years are calm: no order breaks, and no two orders fight in the open', () => {
  for (const { events } of centuries) {
    assert.ok(!events.some(({ what, year }) => (what === 'an order breaks' && year < 8) || (what === 'two orders fight' && year <= 12)));
  }
});

test('two orders can stand on one road, and only soldiers can take a farm city', () => {
  assert.ok(centuries.some(({ states }) => states.some(({ roads }) => roads.some(({ holds }) => Object.keys(holds).length > 1))));
  const farmCities = Object.values(CITIES).flat();
  for (const { events, states } of centuries) for (const { year, land, other, city } of events.filter(({ what }) => what === 'an order takes a town')) {
    assert.equal(farmCities.includes(other), city);
    if (city) assert.ok(states[year - 2].orders.all[land].foot >= 200);
  }
});

test('orders open ways of their own, and break roads that others guard', () => {
  const all = centuries.flatMap(({ events }) => events);
  const ways = all.filter(({ what, fails }) => what === 'a new way' && !fails);
  assert.ok(new Set(ways.map(({ land }) => land)).size > 2);
  for (const { land, other } of all.filter(({ what }) => what === 'an order breaks a road')) assert.ok(other && other !== land);
});

test('each second stronghold can break away, but no outpost', () => {
  const places = seconds(firstFood()).map(({ place }) => place).sort();
  assert.deepEqual(places, ['Catrovie', 'Colsass', 'Lacaten', 'Mondorm', 'Nocant', 'Picendre', 'Salpian']);
});

test('brigands live only where no order stands, and Valmor suffers most', () => {
  for (const { states } of centuries) for (const { orders } of states) {
    const held = Object.values(orders.all).flatMap(({ posts }) => posts);
    for (const { place, many } of orders.nests) assert.ok(!held.includes(place) && many >= 30 && many <= 1200, place);
  }
  const robbed = centuries.flatMap(({ events }) => events).filter(({ what }) => what === 'brigands rob villages');
  assert.ok(robbed.filter(({ land }) => land === 'Valmor').length > robbed.length / 2);
});

const day = firstFood();
test('a league makes bread dear, and ends with the lords, a quarrel, a promise or a realm of the knights', () => {
  const ways = new Set(), names = new Set();
  for (const seed of many.slice(0, 200)) {
    const food = { ...structuredClone(day), year: 20, passes: 1 }, events = [], luck = chance(seed);
    const members = ['Severast', 'Tessalorn', 'Ambrast'];
    food.orders.league = { name: 'the league of the orders', members, since: 18, first: 'Severast', who: food.folk.seats.find(({ title }) => title === 'Leader of Severast').holder, against: 'Ferrun', wars: 0, towns: [], realm: null };
    league(food, luck, (event) => events.push(event));
    assert.ok(food.passes < 1);
    for (const { what, how, realm } of events) {
      ways.add(how ?? what);
      if (what !== 'the knights found a realm') continue;
      assert.ok(!PLACE[realm]);
      names.add(realm);
    }
  }
  for (const way of ['beaten', 'a quarrel', 'a promise', 'the knights found a realm', 'the lords unite']) assert.ok(ways.has(way), way);
  assert.ok(names.size > 5);
});

test('a ruler with two towns can drive the knights out of a pass, and then no order gets its toll', () => {
  const taken = many.slice(0, 400).map((seed) => {
    const food = { ...structuredClone(day), year: 20 }, luck = chance(seed);
    for (const land of food.lands) if (land.ruler) land.ruler = Object.values(food.folk.all).find(({ id }) => id === food.folk.seats.find((seat) => seat.land === land.name && (seat.rules || seat.office))?.holder) ?? land.ruler;
    assert.equal(realms(food.lands).length, 0);
    food.lands.find(({ name }) => name === 'Luscet').holder = 'Benarve';
    Object.assign(food.lands.find(({ name }) => name === 'Benarve').ruler, { ambition: 10, courage: 10 });
    passes(food, luck, () => {});
    return food;
  }).filter(({ roads }) => roads.some(({ king }) => king));
  assert.ok(taken.length > 5);
  for (const { roads } of taken) for (const part of roads) if (part.king) assert.ok(Object.keys(part.holds).length === 0 && emptyPart(part) === 0);
});

test('most orders live longer than a century', () => {
  for (const { states } of centuries) assert.ok(Object.keys(states.at(-1).orders.all).length >= 6);
});

// Some years of magic and beasts alone, from the first day.
function alone(seed, years, change = () => {}, each = [magicYear, beastsYear]) {
  const food = structuredClone(day), luck = chance(seed), events = [];
  change(food);
  for (let year = 1; year <= years; year++) {
    food.year = food.folk.year = year;
    for (const step of each) step(food, luck, (event) => events.push({ year, ...event }), []);
  }
  return { food, events };
}

test('a beast comes for a stack only when the stack is large enough for the distance', () => {
  assert.equal(reaches(18000), 90);
  const small = alone(1, 9, ({ orders }) => { orders.all.Belisond.white = 12000; }, [beastsYear]);
  assert.ok(small.events.every(({ what }) => what !== 'a beast walks'));
  const { food, events } = alone(1, 9, ({ orders }) => { orders.all.Belisond.white = 20000; }, [beastsYear]);
  const walk = events.find(({ what }) => what === 'a beast walks');
  assert.deepEqual([walk.beast, walk.land, walk.place], ['Issurit', 'Belisond', 'Torlamp']);
  const { Belisond } = food.orders.all;
  assert.ok(Belisond.white === 0 && !Belisond.posts.includes('Torlamp') && food.beasts.ruins.includes('Torlamp'));
  assert.notEqual(food.folk.seats.find(({ title }) => title === 'Leader of Belisond').place, 'Torlamp');
});

test('the hidden town clears its ground with salt, so a beast nearly never comes there', () => {
  const walks = many.slice(0, 200).flatMap((seed) => alone(seed, 100, ({ folk }) => { folk.all[537].dead = 1; }, [beastsYear]).events).filter(({ what }) => what === 'a beast walks');
  assert.ok(walks.filter(({ place }) => place === 'Grassaut').length <= 3);
});

test('an ambitious and rich leader buys white stones, and the stack grows until this leader dies', () => {
  const stacks = centuries.flatMap(({ events, states }) => events.filter(({ what }) => what === 'an order collects white stones').map(({ year, land, who }) => [states[year - 1].orders.all[land], states[year]?.orders.all[land], states[year]?.folk.all[who]]));
  assert.ok(stacks.length);
  for (const [before, after, leader] of stacks) if (after && isAlive(leader)) assert.ok(after.white > before.white || after.collects !== leader.id || after.coins < 100000, after.name);
});

test('an order with one stronghold ends when a beast comes', () => {
  const food = structuredClone(day), events = [];
  Object.assign(food, { year: 5 });
  food.orders.all.Belisond.posts = ['Torlamp'];
  comes(food, 'Issurit', 'Torlamp', chance(3), (event) => events.push(event));
  assert.ok(!food.orders.all.Belisond && !events.at(-1).to);
  assert.ok(Object.values(food.folk.all).every(({ order, sword }) => !sword || order !== 'Belisond'));
});

test('people can make a beast hide, but nobody kills it without all five elements', () => {
  const fights = (art) => many.slice(0, 150).flatMap((seed) => alone(seed, 12, (food) => { food.orders.all.Belisond.white = 20000; food.magic.art = art; }, [beastsYear]).events).filter(({ what }) => what === 'people fight a beast');
  const before = fights(null), after = fights({ order: 'Severast', since: 0, flows: 5 });
  assert.ok(before.some(({ limb }) => limb) && before.some(({ limb }) => !limb) && !before.some(({ dies }) => dies));
  assert.ok(after.some(({ dies }) => dies));
});

test('Domurdom walks about once in a hundred years, and its lava is good soil after fifty', () => {
  const runs = many.slice(0, 100).map((seed) => alone(seed, 100, () => {}, [beastsYear]).events);
  const walks = runs.map((events) => events.filter(({ what }) => what === 'the Tremor walks'));
  assert.ok(walks.every((list) => list.length < 2));
  const once = walks.filter((list) => list.length).length;
  assert.ok(once > 50 && once < 90, `${once} of 100`);
  for (const events of runs) for (const { year } of events.filter(({ what }) => what === 'the Tremor walks')) assert.ok(year >= 10 && (year > 50 || events.some((one) => one.what === 'new soil' && one.year === year + 50)));
});

const magic = many.slice(0, 150).map((seed) => alone(seed, 100, () => {}, [magicYear]));
test('the orders burn most open schools, and some students come back', () => {
  const all = magic.flatMap(({ events }) => events), count = (kind) => all.filter(({ what }) => what === kind).length;
  assert.ok(count('an order burns a school') > count('an open school') / 2);
  assert.ok(count('a student comes back') > 5 && count('a student comes back') <= count('an order burns a school'));
  assert.ok(count('magic for everybody') < count('an open school') / 5);
});

test('each new great sword costs one white stone and gives one more bearer', () => {
  const made = magic.filter(({ food }) => food.magic.made);
  assert.ok(made.length > 5 && made.length < 100, `${made.length} of 150`);
  const first = Object.values(day.folk.all).length;
  for (const { food, events } of made) {
    assert.ok(Object.values(food.folk.all).length > first);
    assert.ok(events.find(({ what }) => what === 'a new great sword').year > events.find(({ what }) => what === 'an apprentice tells').year);
  }
});

test('an order whose last bearer dies still gets a leader', () => {
  const folk = structuredClone(day.folk);
  for (const seat of folk.seats.filter(({ title }) => /^Leader of/.test(title))) {
    for (const one of Object.values(folk.all)) if (one.sword && one.order === seat.land) one.dead = 1;
    follow(folk, seat, chance(1), () => {});
    assert.ok(isAlive(folk.all[seat.holder]), seat.title);
  }
});

// The rulers live and die, and no harvest fails.
const rulers = (food, luck, tell) => {
  for (const event of aYear(food.folk, luck)) tell(event);
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
};
const reigns = many.slice(0, 15).map((seed) => alone(seed, 100, ({ folk }) => { for (const { holder } of folk.seats) if (folk.all[holder]) folk.all[holder].ambition = 9; }, [rulers, kings]));
const allOf = (kind) => reigns.flatMap(({ events }) => events.filter(({ what }) => what === kind));
test('a crown needs a large part of a region, and no lord starts in the first five years', () => {
  assert.ok(allOf('a realm grows').every(({ year }) => year > 5));
  const crowns = allOf('a crown');
  assert.ok(crowns.length > 3, `${crowns.length} crowns`);
  for (const { realm, towns } of crowns) assert.ok(!PLACE[realm] && towns.length > 1);
  for (const { food } of reigns) for (const { lord, crown } of Object.values(food.kings)) if (crown) assert.ok(shareOf(food, lord) > 0.2);
});

// Bonripos holds four towns, and the others look at it for one year.
const against = (seed, freed) => {
  const food = structuredClone(day), towns = ['Coflens', 'Bostre', 'Narmay', 'Ulonda'], luck = chance(seed), events = [];
  rulers(food, luck, () => {});
  food.year = 30;
  for (const { name, ruler } of food.lands) if (name === 'Bonripos') Object.assign(ruler, { ambition: 2 });
  for (const land of food.lands) if (towns.includes(land.name)) Object.assign(land, { holder: 'Bonripos', until: 60 });
  kings(food, luck, () => {});
  if (!food.kings.Bonripos) return null;
  Object.assign(food.kings.Bonripos, { freed, calm: 0 });
  food.year = 31;
  kings(food, luck, (event) => events.push(event));
  const war = events.find(({ what, land }) => what === 'the others unite' && land === 'Bonripos');
  return war && { ...war, king: food.folk.all[war.who] };
};
test('the lords first free towns, and kill the ruler only when they come again', () => {
  const [first, again] = [null, 20].map((freed) => many.slice(0, 300).map((seed) => against(seed, freed)).filter(Boolean));
  assert.ok(first.some(({ won }) => won) && first.some(({ won }) => !won));
  assert.ok(first.every(({ falls, place, king }) => !falls && place !== 'Bonripos' && isAlive(king)));
  assert.ok(again.some(({ falls }) => falls) && again.every(({ falls, place, king }) => place === 'Bonripos' && Boolean(falls) !== isAlive(king)));
});

test('a town has one ruler, and each ruler of towns has a realm', () => {
  for (const { food } of reigns) for (const { name, holder } of food.lands) if (holder) assert.ok(food.kings[holder] && holder !== name, `${name} and ${holder}`);
});

test('an elected mayor with a crown ends the elections, and they come back when the crown is gone', () => {
  const elects = (food, town) => food.folk.seats.some(({ land, how }) => land === town && how === 'election');
  for (const { food } of reigns) for (const { lord, crown, votes } of Object.values(food.kings)) if (crown && votes) assert.ok(!elects(food, lord), lord);
  // The mayor of Bandur holds the whole region, and loses all of it a year later.
  const food = structuredClone(day), luck = chance(1), events = [], next = (year) => { food.year = food.folk.year = year; kings(food, luck, (event) => events.push(event)); };
  const others = food.lands.filter(({ name, region }) => region === 'Neresol' && name !== 'Bandur');
  rulers(food, luck, () => {});
  assert.ok(elects(food, 'Bandur'));
  for (const land of others) Object.assign(land, { holder: 'Bandur', until: 60 });
  next(4);
  assert.ok(food.kings.Bandur.crown && food.kings.Bandur.votes && !elects(food, 'Bandur'));
  for (const land of others) land.holder = null;
  next(5);
  assert.ok(events.some(({ what, land, votes }) => what === 'the crown is gone' && land === 'Bandur' && votes) && elects(food, 'Bandur'));
});

// The rulers of the first day, one year, and what happened in the year before.
const yearWith = (seed, news, step, change = () => {}) => {
  const food = structuredClone(day), luck = chance(seed), events = [];
  rulers(food, luck, () => {});
  Object.assign(food, { year: 20, news });
  change(food);
  step(food, luck, (event) => events.push(event));
  return { food, events };
};
test('a new way begins only where the old one failed, and only in its own region', () => {
  const begins = (news) => many.slice(0, 100).flatMap((seed) => yearWith(seed, news, customsYear).events.filter(({ what, custom }) => what === 'a new custom' && custom === 'elections'));
  assert.equal(begins([]).length, 0);
  assert.equal(begins([{ what: 'rising', land: 'Bandur', how: 'falls' }]).length, 0);
  const all = begins([{ what: 'rising', land: 'Maigel', how: 'falls' }]);
  assert.ok(all.length > 3 && all.every(({ land }) => land === 'Maigel'));
});

test('a law goes from town to town, and a city that elects has seats with elections', () => {
  const food = structuredClone(day), luck = chance(4);
  rulers(food, luck, () => {});
  food.customs.has.elections = { Maigel: 20 };
  const count = [];
  for (food.year = 21; food.year < 61; food.year++) { customsYear(food, luck, () => {}); count.push(Object.keys(food.customs.has.elections ?? {}).length); }
  assert.ok(count[2] < 5 && count.at(-1) > count[2], count.join(' '));
  for (const { name } of food.lands) if (name !== 'Maigel' && has(food, 'elections', name)) assert.ok(food.folk.seats.some(({ land, how }) => land === name && how === 'election'));
});

test('the believers in a town are never more than all people, and new faiths need a beast', () => {
  for (const { states } of centuries) for (const { faith } of states) for (const share of Object.values(faith.shares)) {
    const whole = Object.values(share).reduce((sum, part) => sum + part, 0);
    assert.ok(whole >= 0 && whole <= 1 && Object.values(share).every((part) => part >= 0));
  }
  const begins = (news) => many.slice(0, 40).flatMap((seed) => yearWith(seed, news, faithYear).events).filter(({ what }) => what === 'a new faith');
  assert.equal(begins([]).length, 0);
  assert.ok(begins([{ what: 'a beast walks', beast: 'Issurit', place: 'Torlamp', stones: 18000 }]).every(({ faith }) => faith === 'the faith without magic'));
  assert.ok(begins([{ what: 'people fight a beast', beast: 'Ur', place: 'Trepass', limb: true }]).length > 5);
});

test('people walk to the giant only after a hard hunger or a great sickness, and very rarely', () => {
  const walks = (news) => many.filter((seed) => yearWith(seed, news, faithYear).events.some(({ what }) => what === 'the walk to the giant')).length;
  assert.equal(walks([]), 0);
  const after = walks([{ what: 'hunger', region: 'Varagne', dead: 20000 }]);
  assert.ok(after > 3 && after < 30, `${after} of 1000`);
});

test('a great sickness comes about once in a century, and sometimes twice', () => {
  const times = many.slice(0, 200).map((seed) => alone(seed, 100, () => {}, [(food, luck, tell) => { food.passes = 1; sicknessYear(food, luck, tell); }]).events.filter(({ what }) => what === 'a great sickness').length);
  const share = (least) => times.filter((n) => n >= least).length / 200;
  assert.ok(share(1) > 0.55 && share(1) < 0.85, `${share(1)} with one or more`);
  assert.ok(share(2) > 0.2 && share(2) < 0.5, `${share(2)} with two or more`);
});

test('a great sickness kills about one of ten in a region, and fewer behind a closed gate', () => {
  for (const seed of many.slice(0, 40)) {
    const people = ({ lands }) => Object.fromEntries(lands.map((land) => [land.name, land.people]));
    let before;
    const { food, events: [{ closed }] } = yearWith(seed, [], (one, luck, tell) => { before = people(one); sickness(one, 'Neresol', luck, tell); });
    const after = people(food), part = (names) => 1 - names.reduce((sum, name) => sum + after[name], 0) / names.reduce((sum, name) => sum + before[name], 0);
    const open = food.lands.filter(({ region, name }) => region === 'Neresol' && !closed.includes(name)).map(({ name }) => name);
    assert.ok(part(open) > 0.05 && part(open) < 0.16);
    for (const name of closed) assert.ok(part([name]) < 0.03);
    assert.equal(after.Valmor, before.Valmor);
  }
});
