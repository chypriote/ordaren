// node --test world/scripts/war/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstPeople } from '../people/people.mjs';
import { chance } from '../shared/chance.mjs';
import { rate } from '../shared/lists.mjs';
import { way } from '../shared/roads.mjs';
import { army, arrives, defence, distance, protectorOf, size } from './army.mjs';
import { battle } from './battle.mjs';
import { challenge } from './challenge.mjs';
import { duel } from './duel.mjs';
import { courtKnight, life } from './duelist.mjs';
import { siege } from './siege.mjs';
import { targets } from './target.mjs';
import { trainingOf } from './training.mjs';
import { war } from './war.mjs';
import { halfway, many } from '../shared/runs.mjs';

const wins = (attacker, defender) => many.filter((seed) => battle(attacker, defender, chance(seed)).winner === attacker.name).length;

const EVEN = [['Ferrun', 'Foscar'], ['Coflens', 'Narmay'], ['Lirost', 'Graddon']];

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
