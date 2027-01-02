// Decides when a town changes the way who follows on its seat. Only a break does this: a rising, a conquest, a seat that somebody
// takes by force, the end of a family, a town that becomes free, and a crown that is gone.
import { feel, friendship, quarrel } from '../food/hunger.mjs';
import { landIn } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { change, fullName, isAdult, isAlive, newPerson } from './people.mjs';
import { withNames } from './generations.mjs';
import { dies, flees, follow, heirs, houses, leads, seatOfTown, sit } from './seats.mjs';

const NAMED = 'named by a lord';
// A captain with this ambition founds a family half of the time, and how fast it grows.
const AMBITIOUS = 8, STEEP_AMBITION = 8;
const VOTES = ['election', 'the heads choose', 'council', 'the town chooses'];
// The ways by which one family keeps the seat.
const FAMILY = ['first child', 'first daughter', 'the oldest'];
// After a rising, one draw picks the way. Each way grows with one stat of the leader, and with the near towns that have it. The way
// before weighs little when it is new, and as much as the others after so many years.
const WAYS = { 'first child': 'ambition', 'first daughter': 'ambition', 'the oldest': 'loyalty', council: 'cleverness', 'the heads choose': 'cleverness', election: 'cleverness', 'the town chooses': 'cleverness' };
const STRONG = 7, NEAR_TOWNS = 4, AVOIDED = 0.1, FORGOTTEN = 50;
// A way that lasted so many years changes half as often. Those of the first day have lasted so long already.
const LASTS = 100, LASTED_BEFORE = 60, FIRST_YEAR = 1041;
const age = (folk, seat) => folk.year - (seat.typeSince ?? FIRST_YEAR - LASTED_BEFORE);
const lasted = (folk, seat) => less(age(folk, seat), LASTS, 1);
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
  if (how === 'council' || how === 'the town chooses') return `speaker of ${land}`;
  if (how === 'election') return `Mayor of ${land}`;
  return /^(speaker|Mayor) /.test(title) ? lordTitle ?? `lord of ${land}` : title;
}

// The seat follows a new way from now on.
function retype(folk, seat, how, luck) {
  if (seat.how === how) return false;
  // The title of the office, without the rank that a ruler got by a wide rule or a crown.
  if (seat.plain) seat.title = seat.plain;
  delete seat.plain;
  if (!/^(speaker|Mayor) /.test(seat.title)) seat.lordTitle = seat.title;
  Object.assign(seat, { title: titleFor(seat, how), how, typeSince: folk.year, rules: true });
  delete seat.wasLord;
  if (how === 'election') seat.votes ??= Math.floor(5 * luck.at('votes').next());
  if (['election', 'the heads choose', 'council'].includes(how)) houses(folk, seat, luck.at('houses'));
  return true;
}

const stat = (luck, from) => Math.round(luck.near(from, 10));
// The one who leads where a town votes or its heads choose.
const anybody = (luck) => ({ ambition: stat(luck, 3), loyalty: stat(luck, 5), cleverness: stat(luck, 2), courage: stat(luck, 6) });
const newLeader = (folk, seat, luck, stats) => newPerson(folk, luck, { home: seat.land, group: seat.land, years: Math.round(luck.near(22, 45)), woman: seat.how === 'first daughter' ? true : undefined, ...stats });

const changed = (seat, before, tell) => tell({ what: 'the government changes', land: seat.land, title: seat.title, before, how: seat.how, who: seat.holder });

// How many of the near towns have each way.
function nearWays(folk, seat) {
  // A town that the people founded is not on the map, so each seat counts at its place.
  const near = folk.seats.filter((one) => one !== seat && one.land !== seat.land && one.rules && one.how in WAYS && PLACE[seat.place] && PLACE[one.place] && way(seat.place, one.place).km < FRIEND_NEAR);
  return (how) => (near.length ? near.filter((one) => one.how === how).length / near.length : 0);
}

// A leader comes to power, and the town draws its way. "leader" is the one who sits on the seat now, or the stats of one who can
// take it.
function newWay(folk, seat, leader, luck, tell) {
  const island = Boolean(PLACE[seat.place]?.k.includes('on an island')), share = nearWays(folk, seat), before = seat.holder;
  const ways = Object.keys(WAYS).filter((how) => how !== (island ? 'first child' : 'first daughter'));
  const how = luck.pick(ways, (one) => more(leader[WAYS[one]], STRONG) * (1 + NEAR_TOWNS * share(one)) * (one === seat.how ? AVOIDED + age(folk, seat) / FORGOTTEN : 1));
  if (!retype(folk, seat, how, luck)) return;
  if (FAMILY.includes(how)) {
    const fits = leader.id && (how !== 'first daughter' || leader.woman);
    sit(folk, seat, fits ? leader : newLeader(folk, seat, luck.at('leader'), leader));
  } else follow(folk, seat, luck.at('follow'), () => {});
  changed(seat, before, tell);
}

// Rule: people 49.
function afterARising(food, { land, next, what, by }, luck, tell) {
  const { folk } = food;
  const seat = townSeat(folk, land);
  // The people take an heir of the old ruler. Nothing breaks.
  if (!seat || (what === 'rising' ? next.by : by) === 'heir') return;
  const rebel = !VOTES.includes(seat.how);
  newWay(folk, seat, rebel ? folk.all[seat.holder] : anybody(luck), luck, tell);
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
  if (!replaced) seat.before = { how: seat.how, title: seat.plain ?? seat.title, who: old.id };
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
  delete seat.plain;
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
  if (!back) newWay(folk, seat, votes ? anybody(luck) : one, luck, tell);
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

// After a crown, the town draws its way again.
// Rule: people 54.
function afterACrown(food, { land: town }, luck, tell) {
  const seat = townSeat(food.folk, town);
  if (!seat || landIn(food.lands, town)?.holder || seat.how === NAMED) return;
  newWay(food.folk, seat, food.folk.all[seat.holder], luck, tell);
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
