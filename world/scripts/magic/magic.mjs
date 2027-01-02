// Decides what happens with the magic: hidden wizards, open schools, old books and rooms, famous swords, and the first new sword in 3,600 years.
// The kinds come from the family "Magic, secrets and old things" in events.md. Magic that people cast stays in the ground, and only a huge beast smells it.
import { duel } from '../war/duel.mjs';
import { feel } from '../food/hunger.mjs';
import { age, isAlive, newPerson } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { dies, WEAK_YEARS } from '../people/seats.mjs';
import { bearersOf, leaderOf, marchOf, seatOfOrder } from '../orders/splits.mjs';
import { learn } from '../war/training.mjs';
import { famous } from '../orders/state.mjs';
import { wins } from '../orders/lost.mjs';
import { push } from '../century/story.mjs';
import { treeYear } from './tree.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const all = ({ folk }, is) => Object.values(folk.all).filter((one) => isAlive(one) && one.is === is);
const richest = ({ orders }) => Object.values(orders.all).sort((one, two) => two.coins - one.coins);
const towns = ({ lands }) => lands.filter(({ ruler }) => ruler).map(({ name }) => name);

export const firstMagic = () => ({ ground: {}, school: null, book: null, room: null, art: null, wood: null, made: 0, oldTree: true, broken: false, known: {}, helped: 0, noSchool: 0, again: 0 });

// The ground loses half of the magic in about 300 years. The number counts like the stones of a stack.
const FADES = 0.5 ** (1 / 300);
// Rule: magic 1.
const stays = ({ magic }, place, much) => { magic.ground[place] = (magic.ground[place] ?? 0) + much; };

const wizard = (food, luck, home, more = {}) => newPerson(food.folk, luck, { home, group: 'Wizards', is: 'wizard', years: Math.round(luck.near(17, 30)), cleverness: Math.round(luck.near(5, 10)), ...more });

// Seven wizards hide on the first day. After the age of 30, each one looks for a pupil, but death is often faster.
const TAKES_A_PUPIL = 0.08, HELPS = 0.004, FOUND = 0.0012, OPENS = 0.0006, RARE = 12;
// Rules: magic 2, magic 3.
function wizards(food, luck, tell) {
  const { folk, magic } = food;
  for (const one of all(food, 'wizard')) {
    if (!one.pupil && luck.happens(TAKES_A_PUPIL * more(age(folk, one), 30, 12))) one.pupil = wizard(food, luck, one.home).id;
    // Somebody needs help now, and only magic is fast enough. After that, everybody knows it.
    if (food.year >= magic.helped && luck.happens(HELPS * one.courage / 5)) {
      magic.helped = food.year + RARE;
      const why = luck.pick(['a wall falls on a child', 'a boat with children sinks', 'a fire closes the only door of a house', 'the water takes away a family']);
      const end = luck.pick(['hidden', 'sold', 'flees'], (how) => ({ hidden: 4, sold: 3, flees: 4 })[how]);
      stays(food, one.home, 5);
      tell({ what: 'a wizard helps once', land: one.home, who: one.id, why, end });
      if (end === 'sold') dies(folk, one, 'an execution');
      if (end === 'flees') one.home = luck.pick(towns(food).filter((town) => town !== one.home));
      continue;
    }
    // The cabal of priests wants to be the only group with magic.
    const near = ({ home }) => less(km(home, one.home), 1500, 8), cabal = all(food, 'cabal');
    if (cabal.length && !magic.open && luck.happens(FOUND * cabal.reduce((sum, priest) => sum + near(priest), 0))) {
      const priest = luck.pick(cabal, near);
      const joins = luck.happens((one.ambition - one.loyalty + 5) / 20);
      tell({ what: 'the cabal finds a wizard', land: one.home, who: one.id, holds: priest.id, from: priest.home, joins });
      if (joins) Object.assign(one, { is: 'cabal', home: priest.home, group: 'Cabal' });
      else dies(folk, one, 'murder');
      continue;
    }
    if (!magic.school && !magic.open && food.year > magic.noSchool && luck.happens(OPENS * push(food, 'the school') * (one.ambition + one.courage) * (11 - one.loyalty) / 10)) openSchool(food, one, tell);
  }
}

function openSchool(food, one, tell, again = false) {
  food.magic.school = { place: one.home, who: one.id, since: food.year, again: Boolean(again) };
  if (again) food.magic.again = food.year;
  tell({ what: 'an open school', land: one.home, who: one.id, again });
}

const CAST_IN_A_SCHOOL = 150, ACCIDENT = 0.05, BURNS = 0.05, EACH_YEAR = 0.012, TOO_LATE = 20, AFRAID = 50;
// Rule: magic 4.
function school(food, luck, tell) {
  const { folk, magic, year } = food;
  const now = magic.school;
  if (!now || now.since === year) return;
  const years = year - now.since;
  // After the first teacher, a student goes on.
  if (!isAlive(folk.all[now.who])) now.who = wizard(food, luck, now.place).id;
  const teacher = folk.all[now.who];
  stays(food, now.place, CAST_IN_A_SCHOOL);
  const about = { land: now.place, who: now.who, years, again: now.again };
  if (luck.happens(ACCIDENT)) {
    const dead = Math.round(luck.near(5, 60));
    const closes = luck.happens(0.4);
    const land = food.lands.find(({ name }) => name === now.place);
    if (land) { land.people -= dead; land.obeys = Math.max(1, land.obeys - 0.5); }
    tell({ what: 'an accident of a student', ...about, dead, closes });
    if (closes) { Object.assign(magic, { school: null, noSchool: year + AFRAID }); return; }
  }
  // The orders do not want that anybody can do without a sword what a knight can do only with one.
  if (luck.happens(BURNS + EACH_YEAR * years)) {
    const order = luck.pick(richest(food), ({ name, coins }) => (1000 + coins) / km(seatOfOrder(food, name), now.place));
    // Some students escape. One of them never forgets who came.
    const [sees] = Array.from({ length: Math.round(luck.near(1, 4)) }, (_, i) => wizard(food, luck, luck.pick(towns(food).filter((town) => town !== now.place)), i ? {} : { hates: order.name, since: year, school: now.place }));
    if (isAlive(teacher) && luck.happens(0.7)) dies(folk, teacher, 'an execution');
    feel(food, order.name, now.place, 3);
    tell({ what: 'an order burns a school', armies: marchOf(food, now.place, order.name), ...about, land: order.name, other: now.place, holds: leaderOf(food, order.name)?.id, dead: Boolean(teacher?.dead), child: sees.id });
    Object.assign(magic, { school: null, noSchool: year + AFRAID });
    return;
  }
  if (!luck.happens(more(years, TOO_LATE, 20))) return;
  // Too many people can do it now, and no order can burn each town.
  magic.school = null;
  magic.open = year;
  for (const town of luckyTowns(food, luck, 8)) { wizard(food, luck, town); stays(food, town, 50); }
  for (const order of Object.values(food.orders.all)) order.fame *= 0.8;
  tell({ what: 'magic for everybody', ...about });
}
const luckyTowns = (food, luck, many) => { const list = towns(food); return Array.from({ length: many }, () => list.splice(Math.floor(luck.next() * list.length), 1)[0]).filter(Boolean); };

// Years later, a student of a burned school comes back.
const COMES_BACK = 0.07;
// Rule: magic 5.
function students(food, luck, tell) {
  const { folk, magic, orders, year } = food;
  for (const one of all(food, 'wizard')) {
    if (!one.hates || year - one.since < 8 || !luck.happens(COMES_BACK * push(food, 'the school'))) continue;
    const order = orders.all[one.hates], leader = order && leaderOf(food, order.name);
    const about = { what: 'a student comes back', who: one.id, land: one.hates, from: one.school, years: year - one.since };
    delete one.hates;
    if (!isAlive(leader)) continue;
    const how = luck.pick(['kills', 'teaches', ...(magic.school || magic.open || magic.again ? [] : ['school'])], (what) => ({ kills: one.courage + 5 - one.loyalty / 2, teaches: one.loyalty / 2, school: one.ambition * push(food, 'the school') })[what]);
    if (how === 'kills') {
      const falls = luck.happens(0.5);
      dies(folk, leader, 'murder');
      if (falls) dies(folk, one, 'an execution');
      return tell({ ...about, how, holds: leader.id, falls });
    }
    if (how === 'school') return openSchool(food, one, tell, about.from);
    // The order learns more about its swords than in the last thousand years.
    famous(order, 2);
    if (!magic.art) magic.art = { order: order.name, since: year, flows: 1 };
    return tell({ ...about, how, holds: leader.id });
  }
}

// The whole road of the magic, in one body, in one fight. Nobody alive has seen it. A knight finds it when nothing else is left.
const FULL_CIRCLE = 0.008, FIGHTS = ['two orders fight', 'an order takes a road', 'an order takes a town', 'a war between brothers', 'a ruler takes a pass', 'the lords unite', 'the realm of the knights attacks'];
// Rule: magic 6.
function fullCircle(food, events, luck, tell) {
  const { folk, orders, magic } = food;
  for (const event of events) {
    if (!FIGHTS.includes(event.what) || !luck.happens(FULL_CIRCLE)) continue;
    const names = [event.land, event.other, ...(event.orders ?? []), ...(orders.league?.members ?? [])].filter((name) => orders.all[name]);
    const bearers = names.flatMap((name) => bearersOf(food, name)).filter(({ id }) => !folk.seats.some(({ holder }) => holder === id));
    if (!bearers.length) continue;
    const one = luck.pick(bearers, ({ cleverness }) => cleverness ** 2);
    // The magic wants to go on. Who does not move with it, dies from it.
    const end = luck.happens(0.75 - 0.05 * one.cleverness) ? 'dies' : luck.happens(0.05 * (one.ambition + 5)) && !magic.art ? 'teaches' : 'silent';
    const { order } = one, place = seatOfOrder(food, order), element = one.sword.split(' ')[0];
    stays(food, place, 200);
    famous(orders.all[order], 2);
    tell({ what: 'all five flows', land: order, who: one.id, element, end });
    if (end === 'dies') dies(folk, one, 'magic');
    if (end === 'teaches') magic.art = { order, since: food.year, flows: 1 };
    return;
  }
}

// It takes generations until an order can do it with all five elements again. Many who try it die.
const NEXT_FLOW = 0.03, FORGETS = 0.03;
// Rule: magic 7.
function art(food, luck, tell) {
  const { magic, orders, year } = food;
  const now = magic.art;
  if (!now || now.flows === 5) return;
  const order = orders.all[now.order];
  if (!order || luck.happens(FORGETS / now.flows)) {
    tell({ what: 'the art is lost again', land: now.order, years: year - now.since });
    magic.art = null;
  } else if (luck.happens(NEXT_FLOW)) {
    now.flows++;
    order.knights *= 0.95;
    if (now.flows === 3 || now.flows === 5) tell({ what: 'the art comes back', land: now.order, flows: now.flows, years: year - now.since });
  }
}

// A book of the priests travels as a book about pears.
const COPIED = 0.005, READ = 0.12, BURNED = 0.08;
// Rule: magic 8.
function book(food, luck, tell) {
  const { magic, year } = food;
  if (!magic.book) {
    const priests = all(food, 'cabal');
    if (priests.length && !magic.open && luck.happens(COPIED)) magic.book = { since: year, from: luck.pick(priests).home, read: 0 };
    return;
  }
  const { since, from } = magic.book;
  if (luck.happens(READ)) {
    const one = wizard(food, luck, luck.pick(towns(food), (town) => 1 / (200 + km(from, town))));
    magic.book.read++;
    if (magic.book.read === 1) tell({ what: 'a book about pears', land: one.home, from, who: one.id, years: year - since });
  } else if (magic.book.read && luck.happens(BURNED)) {
    tell({ what: 'the wrong books burn', land: from, years: year - since });
    magic.book = null;
  }
}

// An old room of the wizards opens in steps. Each door needs a different person.
const DOOR = 0.004, NEXT_DOOR = 0.12, DOORS = 4;
// Rule: magic 8.
function room(food, luck, tell) {
  const { magic, year, orders } = food;
  if (!magic.room) {
    if (!luck.happens(DOOR)) return;
    const place = luck.pick(towns(food));
    magic.room = { place, since: year, doors: 1 };
    return tell({ what: 'an old room', land: place });
  }
  if (!luck.happens(NEXT_DOOR) || ++magic.room.doors < DOORS) return;
  const { place, since } = magic.room;
  const inside = luck.pick(['an object', 'a warning', 'an empty chair']);
  const about = { what: 'the last room', land: place, inside, years: year - since };
  magic.room = null;
  if (inside === 'an object') {
    const [order] = Object.keys(orders.all).sort((one, two) => km(place, seatOfOrder(food, one)) - km(place, seatOfOrder(food, two)));
    feel(food, order, place, 3);
    about.other = order;
  }
  tell(about);
  if (inside === 'a warning') reads(food, luck, tell, place);
}

// Somebody can read why the orders exist, or why the wizards stopped.
const READS = 0.003;
// Rule: magic 9.
function reads(food, luck, tell, from = null) {
  const order = luck.pick(Object.values(food.orders.all), ({ white }) => 100 + white);
  const leader = leaderOf(food, order.name);
  if (!isAlive(leader)) return;
  const end = luck.pick(['laughs', 'hides', 'spreads'], (how) => ({ laughs: 6, hides: leader.ambition, spreads: (leader.cleverness + leader.loyalty) / 3 })[how]);
  tell({ what: 'the first reason', land: order.name, who: leader.id, from, stones: order.white, end });
  // Without a stack, no beast comes. Only the DM can see what does not happen.
  if (end === 'spreads') Object.assign(order, { white: 0, finds: 0 });
}

const NAMES_COME_OUT = 0.0025;
function heroes(food, luck, tell) {
  const { magic, orders, mines } = food;
  if (magic.heroes || !luck.happens(NAMES_COME_OUT)) return;
  magic.heroes = food.year;
  const order = luck.pick(['Severast', 'Nagarast'].map((name) => orders.all[name]).filter(Boolean).concat(richest(food).slice(0, 1)));
  const kneels = luck.happens(0.5);
  if (kneels) { mines.caught *= 0.6; order.strangers = true; } else order.fame *= 0.8;
  tell({ what: 'who the first knights were', land: order.name, kneels });
}

// A sword with a name goes from hand to hand. Dardembra does so without its name, until somebody looks closely.
const RECOGNIZED = 0.02, WANTED = 0.03, STOLEN = 0.004;
// Rule: magic 12.
function famousSwords(food, luck, tell) {
  const { folk, orders, magic } = food;
  for (const one of Object.values(folk.all)) {
    const sword = isAlive(one) && one.sword?.match(/\((.+)\)/)?.[1];
    if (!sword) continue;
    const owner = orders.all[one.order];
    // Who has left the orders carries the sword where nobody sees it.
    if (!owner) continue;
    if (!magic.known[sword]) {
      if (!luck.happens(RECOGNIZED)) continue;
      magic.known[sword] = { since: food.year, owners: [one.name] };
      famous(owner, 2, 1);
      for (const { name } of Object.values(orders.all)) if (name !== owner.name) feel(food, name, owner.name, 0.5);
      tell({ what: 'a lost sword is found', land: owner.name, who: one.id, sword });
      return;
    }
    if (!luck.happens(WANTED)) continue;
    const others = Object.values(orders.all).filter(({ name }) => name !== owner.name && bearersOf(food, name).length > 1);
    if (!others.length) continue;
    const next = luck.pick(others, ({ name, coins }) => (20000 + coins) * leaderOf(food, name).ambition);
    const best = bearersOf(food, next.name).sort((a, b) => b.training - a.training)[0];
    const byDuel = luck.happens(0.5);
    const fight = byDuel && duel({ ...one, name: 'holds' }, { ...best, name: 'wants' }, luck);
    if (byDuel) learn(one, best);
    const won = byDuel ? fight.winner === 'wants' : luck.happens(0.5);
    const { owners } = magic.known[sword];
    // The knight who loses gets the other sword.
    if (won) { [one.sword, best.sword] = [best.sword, one.sword]; owners.push(best.name); feel(food, owner.name, next.name, 2); famous(next, 1); }
    tell({ what: 'a famous sword', land: next.name, other: owner.name, who: best.id, before: one.id, sword, byDuel, won, many: owners.length });
    if (fight?.end === 'dies') {
      const lost = fight.winner === 'wants' ? one : best;
      if (bearersOf(food, lost.order).length > 1) {
        wins(food, lost, (lost === one ? best : one).order, luck);
        dies(folk, lost, 'a duel');
      }
    }
    return;
  }
  // Galbrond wants back the sword of the hero whose name it has, and nobody told it that this sword is dead.
  const secret = orders.secrets.find((one) => one.sword === 'Dongreval');
  if (secret && orders.all.Galbrond && orders.all[secret.order] && food.year > 7 && luck.happens(STOLEN)) {
    orders.secrets = orders.secrets.filter((one) => one !== secret);
    const order = orders.all[secret.order];
    order.fame *= 0.6;
    order.known = Math.min(order.known, 5);
    order.knights *= 0.85;
    feel(food, 'Galbrond', order.name, 3);
    tell({ what: 'the dead sword is stolen', land: 'Galbrond', other: order.name, sword: 'Dongreval', who: leaderOf(food, 'Galbrond')?.id });
  }
}

// How a new sword is made is a secret of the Olmiri. The weak place is an apprentice who loves somebody from a town.
const LIORAME = '498', HER_LOVE = 0.008, TALKS = 0.0004, GOES = 0.35;
// Rule: magic 10.
function newSword(food, luck, tell) {
  const { folk, orders, magic, year } = food;
  if (magic.oldTree && year > 10 && luck.happens(0.008)) {
    magic.oldTree = false;
    tell({ what: 'the oldest tree dies', land: 'Umbraprim' });
  }
  if (!magic.wood) {
    // An apprentice who keeps a secret feels the quiet years only half as much as a leader who wants a sword.
    const talks = (1 + push(food, 'the tree')) / 2;
    const one = year > 5 && all(food, 'apprentice').find(({ id, loyalty }) => luck.happens(talks * (id === LIORAME ? HER_LOVE : TALKS * 3.2 * less(loyalty, 5, 3))));
    if (!one) return;
    const order = luck.pick(richest(food), ({ coins, white }) => (10000 + coins) * more(white, 100, 8));
    if (!order || !luck.happens(more(order.white, 100, 8))) return;
    magic.wood = { order: order.name, since: year };
    return tell({ what: 'an apprentice tells', land: order.name, other: one.group, who: one.id, love: one.id === LIORAME });
  }
  const { wood } = magic;
  const order = orders.all[wood.order], leader = order && leaderOf(food, order.name);
  if (wood.done) return hunt(food, luck, tell);
  if (!order) return void (magic.wood = null);
  if (!isAlive(leader) || order.white < 1 || !luck.happens(GOES * push(food, 'the tree'))) return;
  // A tree that dies of old age needs no axe. But the leader must know how to ask.
  const asks = magic.oldTree && luck.happens(0.05 * (leader.loyalty + leader.cleverness) - 0.1);
  const grove = asks ? 'Umbraprim' : luck.pick(folk.seats.filter((seat) => seat.grove && seat.land !== 'Umbraprim')).land;
  const works = luck.happens(asks ? 0.8 : 0.45);
  wood.done = true;
  if (asks) magic.oldTree = false;
  const one = works && makesSword(food, order, luck);
  if (!asks) {
    // Only a Tassur can close the wood around the stone, and not each one does it with a knife at the throat.
    const druid = folk.all[folk.seats.find((seat) => seat.grove && seat.land === grove).holder];
    if (!works && isAlive(druid)) dies(folk, druid, 'an execution');
    for (const land of food.lands) if (land.region === 'Tranelle') land.obeys = Math.max(1, land.obeys - 0.3);
    // The script about the forest closes it in the same year.
    food.forest.cut = grove;
    wood.cut = { order: order.name, by: leader.id, grove, since: year, sword: one ? one.id : null, answer: null };
  }
  tell({ what: 'a new great sword', land: order.name, other: grove, who: one ? one.id : leader.id, holds: leader.id, asks, works: Boolean(works) });
}
export function makesSword(food, order, luck) {
  const sword = luck.pick(['wood', 'fire', 'earth', 'metal', 'water']);
  food.magic.made++;
  order.white--;
  order.knights++;
  famous(order, 3, 2);
  return newPerson(food.folk, luck, { home: seatOfOrder(food, order.name), group: order.name, order: order.name, is: 'bearer', sword, years: Math.round(luck.near(22, 35)), strength: Math.round(luck.near(5, 10)) });
}

// All orders want one too. They hunt the druids, as others hunt the Sorenai.
const HUNTS = 0.12, FOR_YEARS = 40, AFTER_THE_LAW = 0.1;
// Rule: magic 11.
function hunt(food, luck, tell) {
  const { folk, orders, magic, year } = food;
  if (year - magic.wood.since > FOR_YEARS || !luck.happens(HUNTS * (magic.wood.law ? AFTER_THE_LAW : 1))) return;
  const order = luck.pick(Object.values(orders.all), ({ coins, white }) => (white ? 10000 + coins : 1));
  const seat = luck.pick(folk.seats.filter((one) => one.grove));
  const druid = folk.all[seat.holder];
  if (!isAlive(druid)) return;
  const caught = luck.happens(0.4), makes = caught && order.white > 0 && luck.happens(0.4);
  if (caught) { dies(folk, druid, 'an execution'); seat.weak = folk.year + WEAK_YEARS; }
  if (makes) makesSword(food, order, luck);
  else order.knights *= 0.95;
  tell({ what: 'the hunt for the druids', armies: marchOf(food, seat.land, order.name), land: order.name, other: seat.land, who: druid.id, caught, makes });
}

// The five branches of the schools have hidden books from each other for a long time.
const BREAKS = 0.0015;
function branches(food, luck, tell) {
  const { magic, orders } = food;
  const priests = all(food, 'cabal');
  if (magic.broken || !priests.length || !luck.happens(BREAKS * (magic.book ? 6 : 1) * (magic.school || magic.open ? 6 : 1))) return;
  magic.broken = true;
  const one = luck.pick(priests);
  const names = Object.keys(orders.all);
  for (const name of names) feel(food, name, luck.pick(names.filter((other) => other !== name)), 1.5);
  dies(food.folk, one, 'an execution');
  tell({ what: 'the schools break', land: one.home, who: one.id });
}

export function magicYear(food, luck, tell, events) {
  const { ground } = food.magic;
  for (const place of Object.keys(ground)) ground[place] *= FADES;
  const own = (part) => luck.at(food.year, part);
  fullCircle(food, events, own('five flows'), tell);
  art(food, own('art'), tell);
  wizards(food, own('wizards'), tell);
  school(food, own('school'), tell);
  students(food, own('students'), tell);
  book(food, own('book'), tell);
  room(food, own('room'), tell);
  const reader = own('reader');
  if (reader.happens(READS)) reads(food, reader, tell);
  heroes(food, own('heroes'), tell);
  famousSwords(food, own('famous swords'), tell);
  newSword(food, own('new sword'), tell);
  treeYear(food, own('the cut tree'), tell, makesSword);
  branches(food, own('branches'), tell);
}
