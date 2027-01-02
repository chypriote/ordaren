// Decides when a town changes the way who follows on its seat. Only a break does this: a rising, a conquest, a seat that somebody
// takes by force, the end of a family, a town that becomes free, and a crown that is gone.
import { feel, friendship, quarrel } from '../food/hunger.mjs';
import { landIn } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { change, fullName, isAdult, isAlive, newPerson } from './people.mjs';
import { withNames } from './generations.mjs';
import { AMBITIOUS, CLEVER, dies, flees, follow, heirs, houses, leads, seatOfTown, sit, STEEP_AMBITION, STEEP_CLEVER } from './seats.mjs';

const NAMED = 'named by a lord';
const VOTES = ['election', 'the heads choose', 'council'];
// The ways by which one family keeps the seat.
const FAMILY = ['first child', 'first daughter', 'the oldest'];
// A way that lasted so many years changes half as often. Those of the first day have lasted so long already.
const LASTS = 100, LASTED_BEFORE = 60, FIRST_YEAR = 1041;
const lasted = (folk, seat) => less(folk.year - (seat.typeSince ?? FIRST_YEAR - LASTED_BEFORE), LASTS, 1);
// A lord who takes a town by force names a mayor, more often with much ambition and a great quarrel. With a great quarrel the old
// ruler dies, and with a very great one the grown heirs too.
const NAMES = 0.6, AMBITIOUS_LORD = 6, KILLS = [6, 8], KILLS_HEIRS = [8.5, 16];
const FRIENDLY = 0.5, FRIEND_NEAR = 600, LOYAL_TO_THE_LORD = 9;
// When a family ends, the heads of the houses can set up a council.
const AFTER_A_FAMILY = 0.25;

// The seat that rules a town. The orders and the clans of Medrenne keep their own ways.
const townSeat = (folk, town) => {
  const seat = seatOfTown(folk, town);
  return seat && !seat.order && !seat.clan && !seat.grove && !seat.band ? seat : null;
};

function titleFor({ title, lordTitle, land }, how) {
  if (how === 'council') return `speaker of ${land}`;
  if (how === 'election') return `Mayor of ${land}`;
  return /^(speaker|Mayor) /.test(title) ? lordTitle ?? `lord of ${land}` : title;
}

// The seat follows a new way from now on.
function retype(folk, seat, how, luck) {
  if (seat.how === how) return false;
  if (!/^(speaker|Mayor) /.test(seat.title)) seat.lordTitle = seat.title;
  Object.assign(seat, { title: titleFor(seat, how), how, typeSince: folk.year, rules: true });
  delete seat.wasLord;
  if (how === 'the heads choose' || how === 'council') houses(folk, seat, luck.at('houses'));
  return true;
}

const stat = (luck, from) => Math.round(luck.near(from, 10));
const newLeader = (folk, seat, luck, stats) => newPerson(folk, luck, { home: seat.land, group: seat.land, years: Math.round(luck.near(22, 45)), woman: seat.how === 'first daughter' ? true : undefined, ...stats });

// A council, or heads who choose. Gives false where the town has one of them already.
function ofMany(folk, seat, luck) {
  if (!retype(folk, seat, luck.happens(0.5) ? 'council' : 'the heads choose', luck)) return false;
  follow(folk, seat, luck.at('follow'), () => {});
  return true;
}

const changed = (seat, before, tell) => tell({ what: 'the government changes', land: seat.land, title: seat.title, before, how: seat.how, who: seat.holder });

// A leader comes to power. A very ambitious one founds a family, and a very clever one sets up a council or heads who choose.
// Else the way stays. "leader" is the one who sits on the seat now, or the stats of one who can take it.
function newWay(folk, seat, leader, luck, tell) {
  const often = lasted(folk, seat), before = seat.holder;
  if (luck.happens(often * more(leader.ambition, AMBITIOUS, STEEP_AMBITION))) {
    // The oldest of a family is not the way of a new one.
    if (FAMILY.includes(seat.how) && seat.how !== 'the oldest') return;
    const one = leader.id ? leader : newLeader(folk, seat, luck.at('leader'), leader);
    retype(folk, seat, 'first child', luck);
    sit(folk, seat, one);
  } else if (!luck.happens(often * more(leader.cleverness, CLEVER, STEEP_CLEVER)) || !ofMany(folk, seat, luck)) return;
  changed(seat, before, tell);
}

// Rule: people 49.
function afterARising(food, { land, next, what, by }, luck, tell) {
  const { folk } = food;
  const seat = townSeat(folk, land);
  // The people take an heir of the old ruler. Nothing breaks.
  if (!seat || (what === 'rising' ? next.by : by) === 'heir') return;
  const rebel = !VOTES.includes(seat.how);
  newWay(folk, seat, rebel ? folk.all[seat.holder] : { ambition: stat(luck, 3), cleverness: stat(luck, 2), courage: stat(luck, 6) }, luck, tell);
}

// A captain who takes a town with a lord's mayor brings back the way that it had before.
// Rule: people 50.
function captain(food, town, who, luck, tell) {
  const { folk } = food;
  const seat = townSeat(folk, town), one = folk.all[who];
  if (!seat || seat.holder !== who) return;
  if (seat.how === NAMED) {
    retype(folk, seat, seat.before.how, luck);
    delete seat.before;
    delete seat.lord;
  }
  if (FAMILY.includes(seat.how) || !luck.happens(lasted(folk, seat) * more(one.ambition, AMBITIOUS, STEEP_AMBITION))) return;
  retype(folk, seat, 'first child', luck);
  changed(seat, who, tell);
}

// Who loses the seat flees to Mirova, or to a town that is a friend.
function driveOut(food, one, seat, winner, luck) {
  const { folk, lands } = food;
  flees(folk, one, seat);
  const friends = lands.filter(({ name, holder }) => PLACE[name] && name !== seat.land && name !== winner && holder !== winner && (way(seat.land, name)?.km ?? Infinity) < FRIEND_NEAR && friendship(food, seat.land, name) > 0);
  if (!friends.length || !luck.happens(FRIENDLY)) return undefined;
  const { name } = luck.pick(friends, ({ name: town }) => friendship(food, seat.land, town));
  Object.assign(one, { home: name, group: name });
  return name;
}

// Who gains from the fall of the old ruler: the head of a house of the town. Else somebody of the lord's side.
function mayorFor(food, seat, family, luck) {
  const { folk } = food;
  const heads = folk.seats.filter(({ land, noble }) => land === seat.land && noble).map(({ holder }) => folk.all[holder])
    .filter((one) => !family.includes(one) && isAdult(folk, one) && !one.fled);
  const one = heads.length ? luck.pick(heads) : newLeader(folk, seat, luck, { loyalty: LOYAL_TO_THE_LORD });
  change(folk, one, 'loyalty', LOYAL_TO_THE_LORD - one.loyalty, 'Got the seat from a lord');
  return one;
}

// Rule: people 51.
function conquest(food, town, winner, luck, tell) {
  const { folk, lands } = food;
  const land = landIn(lands, town), seat = townSeat(folk, town), lord = leads(folk, winner);
  if (land?.holder !== winner || !seat || !lord || (seat.how === NAMED && seat.lord === winner)) return;
  const hate = quarrel(food, winner, town);
  if (!luck.happens(NAMES * lasted(folk, seat) * more(lord.ambition, AMBITIOUS_LORD) * (0.5 + hate / 10))) return;
  const old = folk.all[seat.holder], replaced = seat.how === NAMED;
  // The way of the town before the first lord's mayor stays in memory.
  if (!replaced) seat.before = { how: seat.how, title: seat.title, who: old.id };
  const family = [old, ...heirs(folk, replaced ? { how: seat.before.how, holder: seat.before.who } : seat)];
  let end, to, dead = 0;
  // The mayor of another lord only goes home.
  if (!replaced) {
    if (luck.happens(more(hate, ...KILLS))) {
      dies(folk, old, 'an execution');
      end = 'dies';
      if (FAMILY.includes(seat.how) && luck.happens(more(hate, ...KILLS_HEIRS))) for (const heir of family.slice(1).filter((one) => isAdult(folk, one))) {
        dies(folk, heir, 'an execution');
        dead++;
      }
    } else {
      to = driveOut(food, old, seat, winner, luck);
      end = 'flees';
    }
  }
  const mayor = mayorFor(food, seat, family, luck.at('mayor'));
  retype(folk, seat, NAMED, luck);
  Object.assign(seat, { title: `Mayor of ${town}`, lord: winner });
  sit(folk, seat, mayor);
  feel(food, town, winner, end === 'dies' ? 2 : 1);
  tell({ what: 'a lord names a mayor', land: town, other: winner, title: seat.title, who: mayor.id, before: old.id, end, to, heirs: dead });
}

// The lord does not hold the town any more, or the old family has the seat back.
// Rule: people 52.
function freed(food, land, seat, luck, tell) {
  const { folk } = food;
  const { before, lord } = seat, mayor = seat.holder;
  const old = folk.all[before.who];
  const family = [old, ...heirs(folk, { how: before.how, holder: old.id })];
  const back = family.find(({ id }) => id === mayor) ?? family.find((one) => isAlive(one) && isAdult(folk, one) && !one.sword);
  delete seat.before;
  delete seat.lord;
  Object.assign(seat, { how: before.how, title: before.title, typeSince: folk.year });
  if (land.holder === lord) land.holder = null;
  const votes = VOTES.includes(seat.how);
  const one = back ?? newLeader(folk, seat, luck.at('leader'), { courage: stat(luck, 6) });
  if (back) {
    delete back.fled;
    folk.claims = folk.claims.filter((claim) => claim.who !== back.id || claim.seat !== seat.id);
  }
  sit(folk, seat, one);
  if (votes) follow(folk, seat, luck.at('follow'), () => {});
  // Nobody of the old family is left, so the town chooses as after a rising.
  if (!back) newWay(folk, seat, votes ? { ambition: stat(luck, 3), cleverness: stat(luck, 2), courage: stat(luck, 6) } : one, luck, tell);
  tell({ what: 'a mayor is driven out', land: land.name, other: lord, title: seat.title, before: mayor, who: seat.holder, back: Boolean(back) });
}

// Rule: people 53.
function afterAFamily(food, town, luck, tell) {
  const seat = townSeat(food.folk, town);
  if (!seat || !FAMILY.includes(seat.how) || !luck.happens(AFTER_A_FAMILY * lasted(food.folk, seat))) return;
  const before = seat.holder;
  retype(food.folk, seat, 'council', luck);
  follow(food.folk, seat, luck.at('follow'), () => {});
  tell({ what: 'the government changes', land: town, title: seat.title, before, how: seat.how, who: seat.holder });
}

// After a crown, the town chooses its way again. A very ambitious ruler keeps the seat in the family, and a very clever one
// sets up a council or heads who choose. Else the way from before the crown comes back.
// Rule: people 54.
function afterACrown(food, { land: town, was: before }, luck, tell) {
  const { folk } = food;
  const seat = townSeat(folk, town);
  if (!seat || landIn(food.lands, town)?.holder || !before || seat.how === NAMED) return;
  const ruler = folk.all[seat.holder], holder = seat.holder;
  if (luck.happens(more(ruler.ambition, AMBITIOUS, STEEP_AMBITION))) return;
  const many = luck.happens(more(ruler.cleverness, CLEVER, STEEP_CLEVER)) && ofMany(folk, seat, luck);
  if (many || retype(folk, seat, before, luck)) changed(seat, holder, tell);
}

// Reads what happened in this half of the year, and changes the ways of the towns.
export function government(food, events, luck, tell) {
  const say = (event) => tell(withNames(food.folk, event));
  for (const [i, event] of [...events].entries()) {
    const { what, land, other, who, won, how, opens, town } = event, own = luck.at(i, what);
    if (what === 'rising' && how === 'falls' && event.next) afterARising(food, event, own, say);
    else if (what === 'a monk speaks against a ruler' && how === 'falls') afterARising(food, event, own, say);
    else if (what === 'a realm grows' && won && how !== 'opens' && how !== 'bread') conquest(food, other, land, own, say);
    else if (what === 'an order takes a town' && won && !opens) conquest(food, other, land, own, say);
    else if (what === 'the realm of the knights attacks' && won) conquest(food, other, land, own, say);
    else if (what === 'attack' && won && town) conquest(food, land, who, own, say);
    else if (['a company takes a town', 'soldiers take over'].includes(what) || (what === 'brigands attack a town' && won) || (what === 'a town walks away' && how === 'takes')) captain(food, land, who, own, say);
    else if (what === 'the family ends') afterAFamily(food, land, own, say);
    else if (what === 'the crown is gone') afterACrown(food, event, own, say);
  }
  for (const land of food.lands) {
    const seat = townSeat(food.folk, land.name);
    if (!seat?.before) continue;
    // A rising or a captain can give the town another way.
    if (seat.how !== NAMED) { delete seat.before; delete seat.lord; continue; }
    const restored = [seat.before.who, ...heirs(food.folk, { how: seat.before.how, holder: seat.before.who }).map(({ id }) => id)].includes(seat.holder);
    if (restored || land.holder !== seat.lord) freed(food, land, seat, luck.at('freed', land.name), say);
  }
}
