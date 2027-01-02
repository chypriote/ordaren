// node --test world/scripts/people/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { CITIES } from '../shared/lists.mjs';
import { PLACE } from '../shared/roads.mjs';
import { court } from './court.mjs';
import { aYear, CHILD, danger, USUAL, YOUNG } from './generations.mjs';
import { heart, wrongs } from './heart.mjs';
import { firstPeople, isAlive, STATS } from './people.mjs';
import { decides, dies, follow, heirs, housesOf, overthrow, seatOfTown } from './seats.mjs';
import { many, once } from '../shared/runs.mjs';

test('people 2: people die as often as the numbers of the script say', () => {
  const alive = (from, to) => Array.from({ length: to - from }, (_, i) => 1 - danger(from + i)).reduce((all, part) => all * part, 1);
  assert.ok(Math.abs(1 - alive(0, 5) - YOUNG) < 0.01);
  assert.ok(Math.abs(1 - alive(5, 20) - CHILD) < 0.01);
  assert.ok(Math.abs(alive(20, USUAL) - 0.5) < 0.03);
  assert.ok(Math.abs(alive(20, 60) - 0.1) < 0.03);
});

test('people 1, people 10: for a hundred years, somebody lives on each seat, the world follows some hundred people, and no sword is lost', () => {
  for (const seed of [1, 2, 3]) {
    const [folk, luck] = [firstPeople(), chance(seed)];
    for (let year = 0; year < 100; year++) {
      aYear(folk, luck);
      assert.ok(folk.seats.every(({ holder }) => folk.all[holder]));
      const alive = Object.values(folk.all).filter(isAlive);
      assert.ok(alive.length > 400 && alive.length < 1100, `${alive.length} in the year ${folk.year}`);
      assert.ok(alive.every(({ spouse, id }) => !spouse || folk.all[spouse].spouse === id));
      assert.equal(alive.filter(({ sword }) => sword).length, 150);
    }
  }
});

test('people 6, people 11: the first child follows, then a brother or a sister, and a child gets a regent', () => {
  const folk = firstPeople();
  const seat = seatOfTown(folk, 'Ferrun');
  assert.deepEqual(heirs(folk, seat).map(({ name }) => name), ['Leandrio', 'Perenella', 'Estevaro']);
  const [first, second] = heirs(folk, seat);
  for (const one of [first, folk.all[seat.holder]]) dies(folk, one, 'a sickness');
  follow(folk, seat, chance(1), () => {});
  assert.equal(seat.holder, second.id);
  assert.equal(decides(folk, 'Ferrun').name, 'Marvino');
});

// The town after its ruler dies, with what happens.
function after(town, seed, before = () => {}) {
  const folk = firstPeople(), seat = seatOfTown(folk, town), events = [];
  before(folk, seat);
  const old = folk.all[seat.holder];
  dies(folk, old, 'a sickness');
  follow(folk, seat, chance(seed), (event) => events.push(event));
  const heads = folk.seats.filter(({ land, noble }) => land === town && noble);
  return { folk, seat, old, events, heads, next: folk.all[seat.holder] };
}

test('people 6: in Malfan and Ulonda the oldest of the family follows, also a cousin', () => {
  for (const town of ['Malfan', 'Ulonda']) assert.equal(seatOfTown(firstPeople(), town).how, 'the oldest');
  const folk = firstPeople(), seat = seatOfTown(folk, 'Malfan');
  const family = heirs(folk, seat);
  assert.deepEqual(family, family.toSorted((one, two) => one.born - two.born));
  const ruler = folk.all[seat.holder], parent = folk.all[ruler.parents[0]];
  const cousin = { id: 'cousin', born: 950, parents: ['uncle'], children: [] };
  Object.assign(folk.all, { grandparent: { id: 'grandparent', dead: 1000, parents: [], children: [parent.id, 'uncle'] }, uncle: { id: 'uncle', dead: 1020, parents: ['grandparent'], children: ['cousin'] }, cousin });
  parent.parents = ['grandparent'];
  assert.equal(heirs(folk, seat)[0], cousin);
});

test('people 46: in Caldrun and Tagnova the heads of the houses choose one of themselves', () => {
  assert.deepEqual([housesOf('Caldrun'), housesOf('Tagnova'), housesOf('Girest')], [4, 2, 6]);
  const ends = many.slice(0, 100).map((seed) => after('Caldrun', seed));
  for (const { heads, next } of ends) {
    assert.equal(heads.length, 4);
    assert.ok(heads.some(({ holder }) => holder === next.id));
  }
  assert.ok(ends.some(({ events }) => events.some(({ what }) => what === 'a head fights')));
  assert.ok(ends.some(({ events }) => !events.some(({ what }) => what === 'a head fights')));
});

test('people 47: a leader of a rising leaves the seat to the family, to the heads, or to somebody of the town', () => {
  const ends = many.slice(0, 300).map((seed) => after('Malfan', seed, (folk, seat) => { seat.how = 'the leader of a rising'; Object.assign(folk.all[seat.holder], { ambition: 8, cleverness: 8 }); }));
  assert.deepEqual(new Set(ends.map(({ seat }) => seat.how)), new Set(['first child', 'council', 'the heads choose', 'the leader of a rising']));
  assert.ok(ends.filter(({ seat }) => seat.how === 'council').every(({ seat, heads, next }) => seat.title === 'speaker of Malfan' && heads.some(({ holder }) => holder === next.id)));
  const dull = many.slice(0, 100).map((seed) => after('Malfan', seed, (folk, seat) => { seat.how = 'the leader of a rising'; Object.assign(folk.all[seat.holder], { ambition: 1, cleverness: 1 }); }));
  assert.ok(dull.every(({ seat, next, old }) => seat.how === 'the leader of a rising' && next !== old));
});

test('people 48: the lord of a town names a new mayor, and nobody of the family', () => {
  const { next, old, events } = after('Malfan', 1, (folk, seat) => { seat.how = 'named by a lord'; });
  assert.deepEqual([next.parents, events.map(({ what }) => what)], [[], ['the leader names']]);
  assert.notEqual(next, old);
});

test('people 7: only women follow in the fishing families', () => {
  const folk = firstPeople();
  const seats = folk.seats.filter(({ how }) => how === 'first daughter');
  assert.equal(seats.length, 8);
  assert.ok(seats.every((seat) => heirs(folk, seat).length && heirs(folk, seat).every(({ woman }) => woman)));
});

test('people 13: a ruler whom the people drive out wants to come back', () => {
  const ends = many.slice(0, 40).map((seed) => { const folk = firstPeople(); let end; overthrow(folk, 'Valmor', chance(seed), (event) => { end = { ...event, claims: folk.claims, holder: seatOfTown(folk, 'Valmor').holder }; }); return end; });
  assert.ok(ends.every(({ before, holder }) => before !== holder));
  assert.ok(ends.some(({ end }) => end === 'dies') && ends.filter(({ end }) => end === 'flees').every(({ claims, before }) => claims.some(({ who }) => who === before)));
});

test('people 17: the first secrets are about real people, and a family secret can come out', () => {
  const folk = firstPeople();
  assert.deepEqual(folk.secrets.map(({ who }) => folk.all[who].name), ['Estevar', 'Madoro', 'Cosande', 'Zever']);
  const told = many.slice(0, 300).flatMap((seed) => { const folk = firstPeople(), events = []; court(folk, chance(seed), (event) => event && events.push(event), { mood: () => 5, quarrel: () => 0 }); return events; });
  const out = told.filter(({ what }) => what === 'a birth comes out');
  assert.ok(out.some(({ land, other }) => land === 'Foscar' && other === 'Ferrun') && out.some(({ end }) => end === 'wants the seat'));
  assert.ok(told.every(({ what }) => what !== 'letters become a peace'));
});

test('people 17: the letters become a peace when Cosande rules Coflens', () => {
  const folk = firstPeople(), events = [];
  seatOfTown(folk, 'Coflens').holder = '34';
  court(folk, chance(1), (event) => event && events.push(event), { mood: () => 5, quarrel: () => 0 });
  assert.deepEqual(events.find(({ what }) => what === 'letters become a peace').quarrel, ['Coflens', 'Narmay', -4]);
});

test('people 18: the world blames an old enemy for a murder', () => {
  const told = many.slice(0, 400).flatMap((seed) => {
    const folk = firstPeople(), events = [];
    Object.assign(folk.all['34'], { ambition: 10, loyalty: 1 });
    court(folk, chance(seed), (event) => event && events.push(event), { mood: () => 5, quarrel: (one, two) => ([one, two].sort().join() === 'Coflens,Narmay' ? 8 : 0) });
    return events.filter(({ what, land }) => what === 'a murder' && land === 'Coflens').map((event) => ({ ...event, holder: seatOfTown(folk, 'Coflens').holder }));
  });
  assert.ok(told.length > 5 && told.every(({ blamed, who }) => blamed === 'Narmay' && who === '34'));
});

// A century of people alone: the events, and the people at the end.
const live = (seed) => {
  const folk = firstPeople(), luck = chance(seed), events = [], stats = [];
  for (let year = 1; year <= 100; year++) {
    events.push(...aYear(folk, luck).map((event) => ({ year, ...event })));
    for (const one of Object.values(folk.all)) if (one.born === folk.year - 1 && one.parents.length === 2) stats.push([one, ...one.parents.map((id) => folk.all[id])].map((who) => who && STATS.map((stat) => who[stat])));
  }
  return { folk, events, stats };
};
const lives = many.slice(0, 12).map(live);
const all = lives.flatMap(({ events }) => events);
const kind = (what) => all.filter((event) => event.what === what);
const average = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;

test('people 3: stats go from 1 to 10, and a child gets a small part from the parents', () => {
  const pairs = lives.flatMap(({ stats }) => stats).filter((list) => list.every(Boolean)).flatMap(([child, one, two]) => child.map((stat, i) => [stat, (one[i] + two[i]) / 2]));
  assert.ok(pairs.every(([stat]) => stat >= 1 && stat <= 10));
  const [high, low] = [pairs.filter(([, theirs]) => theirs >= 7), pairs.filter(([, theirs]) => theirs <= 3)].map((list) => average(list.map(([stat]) => stat)));
  assert.ok(high - low > 0.5 && high - low < 3, `${high} and ${low}`);
});

test('people 4: years in a seat, old age and a lost seat change the stats', () => {
  const changes = lives.flatMap(({ folk }) => Object.values(folk.all)).flatMap(({ life }) => life);
  const by = (why) => changes.filter((one) => one.why.includes(why)).map((one) => `${one.stat} ${one.by}`);
  for (const [why, what] of [['years in the seat', 'cleverness 1'], ['Old age', 'strength -1'], ['Forgets', 'cleverness -1'], ['Won the fight', 'courage 1']]) assert.deepEqual([...new Set(by(why))], [what]);
  assert.deepEqual([...new Set(by('Lost ').concat(by('Wants the seat back')))].sort(), ['ambition 1', 'loyalty -1']);
});

test('people 5: families with a seat marry each other, seldom an old enemy, and never another people', () => {
  const weddings = kind('a marriage').filter(({ promised }) => !promised);
  assert.ok(weddings.length > 100);
  assert.ok(weddings.filter(({ hate }) => hate >= 4).length < weddings.length * 0.2);
  for (const { folk } of lives) for (const { people, spouse } of Object.values(folk.all)) if (folk.all[spouse]) assert.equal(folk.all[spouse].people, people);
});

test('people 8: the cities of Neresol elect, and a clan chooses', () => {
  const lands = (what) => new Set(kind(what).map(({ land }) => land));
  for (const city of CITIES.Neresol) assert.ok(lands('an election').has(city), city);
  const folk = firstPeople();
  const clans = folk.seats.filter(({ how }) => how === 'the clan chooses');
  assert.ok(clans.length > 5 && clans.every(({ land }) => lands('they choose').has(land)));
});

test('people 9: after the death of a leader, a bearer of the order leads, and sometimes a duel ends with a death', () => {
  const duels = kind('the bearers duel');
  const deadly = duels.filter(({ dead }) => dead.length).length / duels.length;
  assert.ok(deadly > 0.02 && deadly < 0.5, `${deadly}`);
  for (const { folk } of lives) for (const { how, holder, land } of folk.seats) if (how === 'the bearers duel') assert.equal(folk.all[holder].order, land);
});

test('people 11, people 12: an ambitious regent keeps the seat, and an ambitious relative fights the heir', () => {
  const fights = once((ambition, loyalty) => many.slice(0, 80).filter((seed) => {
    const folk = firstPeople(), events = [], seat = seatOfTown(folk, 'Ferrun');
    for (const one of heirs(folk, seat).slice(1)) Object.assign(one, { ambition, loyalty });
    dies(folk, folk.all[seat.holder], 'a sickness');
    follow(folk, seat, chance(seed), (event) => event && events.push(event));
    return events.some(({ what }) => what === 'heirs fight');
  }).length);
  assert.ok(fights(10, 1) > 40 && fights(3, 9) < fights(10, 1) / 4, `${fights(10, 1)} and ${fights(3, 9)}`);
  const stays = kind('the regent does not leave');
  assert.ok(stays.length && stays.length < kind('a child follows').length);
});

test('people 13: some who fled come back years later, or their children do', () => {
  const back = kind('somebody comes back');
  assert.ok(back.some(({ won }) => won) && back.some(({ won }) => !won) && back.some(({ years }) => years > 15));
  for (const { folk } of lives) for (const { fled, dead, home } of Object.values(folk.all)) if (fled && !dead && home !== 'Mirova') assert.ok(PLACE[home], home);
});

test('people 14: one ruler of two towns, and the second town that leaves at the next death', () => {
  assert.ok(kind('one ruler for two').length > 3 && kind('a realm breaks').length > 0);
  assert.ok(kind('a realm breaks').length <= kind('one ruler for two').length);
});

test('people 15, people 21: some towns live without a lord, and some ask for one again', () => {
  const without = [...kind('a town without a lord'), ...kind('a seat is given away')];
  assert.ok(kind('a town without a lord').length && kind('a seat is given away').length && kind('the family ends').some(({ by }) => by === 'knight'));
  assert.ok(kind('a lord again').length && kind('a lord again').length <= without.length);
});

test('people 16: the people accept a loyal heir more often', () => {
  const heir = (loyalty) => many.slice(0, 300).filter((seed) => {
    const folk = firstPeople();
    let end;
    for (const one of heirs(folk, seatOfTown(folk, 'Ferrun'))) one.loyalty = loyalty;
    overthrow(folk, 'Ferrun', chance(seed), (event) => { end = event; });
    assert.ok(['heir', 'rebel'].includes(end.by));
    return end.by === 'heir';
  }).length;
  assert.ok(heir(9) > 2 * heir(2));
});

test('people 19: a lost heir comes back, and most of them lie', () => {
  const comes = (mood) => many.slice(0, 300).flatMap((seed) => {
    const folk = firstPeople(), events = [];
    folk.lost.push({ land: 'Ferrun', name: 'Orsolo', family: '', woman: false, born: folk.year - 30, since: folk.year - 10 });
    for (let i = 0; i < 5; i++) { court(folk, chance(seed * 10 + i), (event) => event && events.push(event), { mood: () => mood, quarrel: () => 0 }); folk.year++; }
    return events.filter(({ what }) => what === 'a lost heir');
  });
  const [hated, loved] = [comes(1), comes(7)];
  assert.ok(hated.filter(({ isReal }) => isReal).length < hated.length / 2);
  assert.ok(hated.filter(({ end }) => end === 'wins').length > 3 * loved.filter(({ end }) => end === 'wins').length);
});

test('people 20: somebody of the court decides for an old ruler, until the court says it aloud', () => {
  assert.ok(kind('an old ruler').length > 5 && kind('the court finds out').length > 0);
  const folk = firstPeople(), seat = seatOfTown(folk, 'Ferrun');
  seat.behind = heirs(folk, seat)[1].id;
  assert.equal(decides(folk, 'Ferrun').id, seat.behind);
});

test('people 22: younger children go away to take land, but seldom', () => {
  // This comes about once in four centuries, so twelve centuries are too few.
  const goes = [...all, ...many.slice(12, 24).flatMap((seed) => live(seed).events)].filter(({ what }) => what === 'younger children take land');
  assert.ok(goes.length > 0 && goes.length < 12 && goes.every(({ many }) => many >= 3));
});

// Some years of love and hate alone, from the first day. "change" can change the people first.
const today = firstPeople();
const hearts = (count, change = () => {}, { years = 1, quarrel = () => 0 } = {}) => many.slice(0, count).flatMap((seed) => {
  const folk = structuredClone(today), events = [];
  change(folk, (town) => folk.all[seatOfTown(folk, town).holder]);
  for (let year = 0; year < years; year++, folk.year++) heart(folk, chance(seed).at(year), (event) => events.push({ ...event, folk }), quarrel);
  return events;
});
const count = (events, what, is = () => true) => events.filter((event) => event.what === what && is(event)).length;
const HOUSES = ['Ferrun', 'Foscar', 'Coflens', 'Narmay', 'Valmor', 'Lirost', 'Graddon'];
const enemies = { quarrel: () => 6, years: 8 };
const everyRuler = (stats) => (folk, ruler) => { for (const town of HOUSES) Object.assign(ruler(town), stats); };

test('people 23: a loyal ruler lets two lovers of enemy families marry, and an ambitious one takes them apart', () => {
  const [loyal, ambitious] = [{ loyalty: 10, ambition: 1 }, { loyalty: 1, ambition: 10 }].map((stats) => hearts(80, everyRuler(stats), enemies));
  const part = (events, end) => count(events, 'love against the family', (one) => one.end === end) / count(events, 'love against the family');
  assert.ok(count(loyal, 'love against the family') > 10);
  assert.ok(part(loyal, 'marry') > part(ambitious, 'marry') && part(ambitious, 'apart') > part(loyal, 'apart'));
  for (const { end, quarrel, who, folk } of [...loyal, ...ambitious].filter(({ what }) => what === 'love against the family')) {
    assert.equal(Math.sign(quarrel?.[2] ?? 0), { marry: -1, 'run away': 1, apart: 0 }[end]);
    if (end === 'run away') assert.equal(folk.all[who].home, 'Mirova');
  }
  assert.equal(count(hearts(40, everyRuler({}), { years: 8 }), 'love against the family'), 0);
});

test('people 24: a large quarrel between the families ends a marriage, and an ambitious ruler without a child ends it too', () => {
  const couple = (folk, ruler) => {
    const one = ruler('Ferrun');
    const two = folk.all[one.spouse];
    two.from = { home: 'Foscar', group: 'Foscar', family: '', since: folk.year - 20 };
    return [one, two];
  };
  const ends = (hate, change = () => {}) => hearts(120, (folk, ruler) => change(folk, ...couple(folk, ruler)), { years: 5, quarrel: () => hate }).filter(({ what }) => what === 'a marriage ends');
  const [large, small] = [ends(9), ends(1)];
  assert.ok(large.length > 10 * Math.max(1, small.length), `${large.length} and ${small.length}`);
  assert.ok(large.every(({ who, folk, quarrel }) => folk.all[who].home === 'Foscar' && !folk.all[who].spouse && quarrel[2] > 0));
  const childless = once((ambition) => ends(0, (folk, one) => { for (const id of one.children) folk.all[id].dead = 1; Object.assign(one, { ambition, born: folk.year - 40 }); }).filter(({ why }) => why === 'no child').length);
  assert.ok(childless(10) > 3 && childless(10) > 3 * childless(3), `${childless(10)} and ${childless(3)}`);
});

test('people 25: two loyal rulers who live near each other become friends, but not two enemies', () => {
  const made = once((loyalty, hate) => count(hearts(60, everyRuler({ loyalty, born: 1000 }), { years: 5, quarrel: () => hate }), 'two rulers become friends'));
  assert.ok(made(9, 0) > 3 * made(2, 0), `${made(9, 0)} and ${made(2, 0)}`);
  assert.ok(made(9, 0) > 10 * made(9, 6));
});

test('people 26: two enemies promise their children to each other, and a false ruler breaks the promise', () => {
  assert.ok(count(hearts(80, everyRuler({ cleverness: 9 }), enemies), 'two houses promise their children') > 5);
  const broken = (stats) => hearts(100, (folk, ruler) => {
    everyRuler(stats)(folk, ruler);
    const [one, two] = ['Ferrun', 'Foscar'].map((town) => { const child = folk.all[ruler(town).children[0]]; Object.assign(child, { born: folk.year - 16, spouse: null }); return child; });
    [one.promised, two.promised] = [two, one].map(({ id }) => ({ to: id, why: 'peace', since: folk.year - 9 }));
  }, { years: 2 }).filter(({ what }) => what === 'a promise is broken');
  const [bad, good] = [{ ambition: 10, loyalty: 1 }, { ambition: 3, loyalty: 9 }].map(broken);
  assert.ok(bad.length > 50 && good.length < bad.length / 10, `${bad.length} and ${good.length}`);
  assert.ok(bad.every(({ quarrel, who, folk }) => quarrel[2] > 0 && !folk.all[who].promised));
});

// Somebody killed the ruler of Ferrun, whose oldest child is grown up.
const killed = (change = () => {}, years = 15) => hearts(80, (folk, ruler) => {
  const [victim, by] = [ruler('Ferrun'), ruler('Foscar')];
  const child = folk.all[victim.children[0]];
  child.born = Math.min(child.born, folk.year - 20);
  change(child, by, folk);
  dies(folk, victim, 'a duel');
  wrongs(folk, by, victim);
}, { years });

test('people 27: a brave child takes revenge for the dead, and the children of the next dead hate too', () => {
  const by = once((courage) => count(killed((child) => Object.assign(child, { courage, loyalty: 3 })), 'revenge', ({ of }) => of));
  assert.ok(by(9) > 2 * by(2), `${by(9)} and ${by(2)}`);
  const all = killed((child) => Object.assign(child, { courage: 10, strength: 10, cleverness: 10 }), 40).filter(({ what }) => what === 'revenge');
  assert.ok(all.every(({ years, end }) => years >= 0 && ['kills', 'dies', 'caught'].includes(end)));
  assert.ok(all.some(({ deaths }) => deaths > 2));
  for (const { end, holds, folk } of all) if (end === 'kills') assert.ok(!isAlive(folk.all[holds]));
  // A ruler has fighters, and does not come alone.
  const rules = killed((child, _, folk) => { seatOfTown(folk, 'Ferrun').holder = child.id; child.courage = 10; });
  const wants = rules.filter(({ what }) => what === 'a ruler wants revenge');
  assert.ok(wants.length > 5 && wants.every(({ quarrel }) => quarrel[2] > 0));
});

test('people 28, people 29: a loyal killer takes in the small child of the dead, and this child forgives more often', () => {
  const orphan = (loyalty, years) => hearts(80, (folk, ruler) => {
    const by = ruler('Foscar'), victim = ruler('Ferrun'), child = folk.all[victim.children[0]];
    Object.assign(by, { loyalty });
    Object.assign(child, { group: by.group, home: by.home, born: folk.year - 10, spouse: null, loyalty: 6 });
    wrongs(folk, by, victim);
    dies(folk, victim, 'a duel');
  }, { years }).filter(({ who, folk }) => folk.all[who].born === 1031);
  const stays = once((loyalty) => count(orphan(loyalty, 1), 'a child of the dead', (one) => one.stays));
  assert.ok(stays(9) > 3 * stays(2), `${stays(9)} and ${stays(2)}`);
  const forgives = once((loyalty) => count(orphan(loyalty, 25), 'somebody forgives'));
  assert.ok(forgives(9) > 1.3 * forgives(1), `${forgives(9)} and ${forgives(1)}`);
});
