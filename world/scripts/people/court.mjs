// What happens around a seat besides births and deaths: secrets, a murder, a false heir, an old ruler, and people who leave a seat or look for one.
// The kinds come from the family "Rulers and heirs" in events.md.
import { placeName, withChance } from '../../../names/names.mjs';
import { age, change, childrenOf, household, isAdult, isAlive, isFalse, newPerson, seatsOf, wantsMore } from './people.mjs';
import { wrongs } from './heart.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { dies, election, flees, follow, heirs, sit, WEAK_YEARS } from './seats.mjs';

const lands = (folk) => folk.seats.filter(({ rules, how }) => rules && how === 'first child');
const byTown = (folk, town) => lands(folk).find(({ land }) => land === town);
const isLord = ({ title }) => /^(duke|count|lord)\b/.test(title);

// Some children of a ruling family have another father, and only the mother knows it.
const ANOTHER_FATHER = 0.05;
export function anotherFather(folk, child, luck) {
  if (!child.parents.some((id) => lands(folk).some(({ holder }) => holder === id)) || !luck.happens(ANOTHER_FATHER)) return;
  const near = Object.values(folk.all).filter((one) => isAdult(folk, one) && !one.woman && one.people === child.people && !child.parents.includes(one.id) && lands(folk).some(({ land }) => land === one.group));
  folk.secrets.push({ what: 'birth', who: child.id, real: near.length && luck.happens(0.5) ? luck.pick(near).id : null });
}

const COMES_OUT = 0.02;
const reveal = {
  birth(folk, secret, luck, tell) {
    const child = folk.all[secret.who];
    const father = folk.all[secret.real];
    const about = { what: 'a birth comes out', who: child.id, real: father?.id };
    const from = father && byTown(folk, father.group);
    // The leader of a company learns whose child he is, and wants the seat of the family.
    const own = byTown(folk, child.group);
    if (!own) {
      if (!from) return;
      folk.claims.push({ who: child.id, seat: from.id, since: folk.year });
      return tell({ ...about, land: child.group, other: from.land, end: 'wants the seat' });
    }
    about.land = own.land;
    if (from && from.land !== own.land) Object.assign(about, { other: from.land, quarrel: [own.land, from.land, 2] });
    if (own.holder === child.id) {
      own.weak = folk.year + WEAK_YEARS;
      return tell({ ...about, end: 'rules on', mood: [own.land, -1.5] });
    }
    const ruler = folk.all[own.holder];
    const isOwn = ruler.woman && child.parents.includes(ruler.id);
    const end = isOwn ? 'accepted' : luck.pick(['accepted', 'thrown out', 'silence'], (how) => ({ accepted: ruler.loyalty, 'thrown out': 11 - ruler.loyalty, silence: ruler.ambition / 2 })[how]);
    if (end === 'thrown out' && age(folk, child) >= 10) flees(folk, child, own);
    tell({ ...about, holds: ruler.id, end: end === 'thrown out' && !child.fled ? 'accepted' : end });
  },
  paid(folk, secret, luck, tell) {
    const one = folk.all[secret.who];
    if (folk.all[secret.of]) wrongs(folk, one, folk.all[secret.of]);
    tell({ what: 'a paid murder comes out', who: one.id, land: secret.land, other: secret.from, victim: secret.victim, years: folk.year - secret.since, quarrel: [secret.land, secret.from, 4], mood: [secret.from, -1] });
  },
  murder(folk, secret, luck, tell) {
    const one = folk.all[secret.who];
    const about = { what: 'a murder comes out', who: one.id, land: secret.land, blamed: secret.blamed, truth: secret.truth, victim: secret.victim, years: folk.year - secret.since };
    if (secret.truth) {
      // Since the murder, the mayor can have taken a crown. Then there is no election.
      const seat = folk.seats.find(({ rules, land }) => rules && land === secret.land);
      const falls = seat.how === 'election' && isAlive(folk.all[seat.holder]) && folk.all[seat.holder].family === one.family;
      if (falls) {
        flees(folk, folk.all[seat.holder], seat);
        election(folk, seat, luck, () => {});
      }
      return tell({ ...about, falls, next: seat.holder });
    }
    if (folk.all[secret.of]) wrongs(folk, one, folk.all[secret.of]);
    const seat = byTown(folk, secret.land);
    const falls = seat?.holder === one.id && luck.happens(0.6);
    tell({ ...about, falls, quarrel: secret.blamed && [secret.land, secret.blamed, -2], mood: [secret.land, falls ? 0 : -2] });
    if (falls) {
      flees(folk, one, seat);
      follow(folk, seat, luck, tell);
    }
  },
};

// A secret that somebody says aloud now.
export function comesOut(folk, secret, luck, tell) {
  folk.secrets = folk.secrets.filter((other) => other !== secret);
  if (secret.what === 'letters') return;
  reveal[secret.what](folk, secret, luck, tell);
}

// Rule: people 17.
function secrets(folk, luck, tell) {
  folk.secrets = folk.secrets.filter((secret) => {
    const one = folk.all[secret.who];
    if (!isAlive(one) || one.fled) return false;
    if (secret.what === 'letters') {
      const other = folk.all[secret.with];
      if (!isAlive(other)) return false;
      const [seat, wants] = [byTown(folk, 'Coflens'), byTown(folk, 'Narmay')];
      if (seat?.holder !== one.id) return true;
      tell({ what: 'letters become a peace', land: seat.land, other: wants.land, who: one.id, with: other.id, quarrel: [seat.land, wants.land, -4] });
      return false;
    }
    if (!luck.happens(COMES_OUT)) return true;
    reveal[secret.what](folk, secret, luck, tell);
    return false;
  });
}

// Somebody who wants the seat and cannot wait. The world blames an old enemy, and only the DM knows the truth.
const MURDER = 0.045, AN_ENEMY = 3;
// Rule: people 18.
function murders(folk, luck, tell, quarrel) {
  for (const seat of lands(folk)) {
    const holder = folk.all[seat.holder];
    if (!isAdult(folk, holder)) continue;
    const [first] = heirs(folk, seat);
    const one = first && !isAdult(folk, first) ? folk.all[holder.spouse] : first;
    if (!one || !isAlive(one) || !isAdult(folk, one) || !luck.happens(MURDER * wantsMore(one) * isFalse(one))) continue;
    const [enemy] = [...new Set(lands(folk).map(({ land }) => land))].filter((land) => land !== seat.land).map((land) => [land, quarrel(seat.land, land)]).sort((a, b) => b[1] - a[1]);
    const blamed = enemy && luck.happens(more(enemy[1], AN_ENEMY, 8)) ? enemy[0] : null;
    dies(folk, holder, 'murder');
    change(folk, one, 'loyalty', -1, 'Killed for the seat');
    folk.secrets.push({ what: 'murder', who: one.id, land: seat.land, since: folk.year, victim: holder.name, of: holder.id, blamed });
    tell({ what: 'a murder', land: seat.land, title: seat.title, before: holder.id, who: one.id, blamed, quarrel: blamed && [seat.land, blamed, 2] });
    follow(folk, seat, luck, tell);
  }
}

// Nobody saw the body of an heir who fled. Years later, somebody comes and has the name.
const APPEARS = 0.06, LOST_YEARS = 40, OLDEST = 80, IS_TRUE = 0.25, HELPS_FROM = 4;
const hopes = (mood) => less(mood, 5.5);
// Rule: people 19.
function lostHeirs(folk, luck, tell, mood, quarrel) {
  folk.lost = folk.lost.filter((lost) => {
    const seat = byTown(folk, lost.land);
    if (!seat || folk.year - lost.born > OLDEST) return false;
    // People need a hope most when they do not love their ruler.
    if (folk.year - lost.since < 3 || !luck.happens(APPEARS * hopes(mood(seat.land)) * less(folk.year - lost.since, LOST_YEARS, 8))) return true;
    const isReal = luck.happens(IS_TRUE);
    const one = newPerson(folk, luck, { home: seat.place, group: seat.land, family: lost.family, woman: lost.woman, years: Math.min(60, Math.max(18, folk.year - lost.born)), name: lost.name, ambition: Math.round(luck.near(5, 10)) });
    const holds = folk.all[seat.holder];
    const [enemy] = lands(folk).filter(({ land }) => land !== seat.land && luck.happens(more(quarrel(seat.land, land), HELPS_FROM, 8)));
    const end = luck.pick(['wins', 'hangs', ...(enemy ? ['neighbor'] : [])], (how) => ({ wins: 5 * hopes(mood(seat.land)), hangs: 5, neighbor: 3 })[how]);
    const about = { what: 'a lost heir', land: seat.land, title: seat.title, who: one.id, holds: holds.id, isReal, end, years: folk.year - lost.since };
    if (end === 'wins') {
      flees(folk, holds, seat);
      household(folk, one, luck);
      sit(folk, seat, one);
      seat.weak = folk.year + WEAK_YEARS;
    } else if (end === 'hangs') dies(folk, one, 'an execution');
    else {
      Object.assign(about, { other: enemy.land, quarrel: [seat.land, enemy.land, 1.5] });
      Object.assign(one, { fled: folk.year, home: enemy.place, group: enemy.land });
      folk.claims.push({ who: one.id, seat: seat.id, since: folk.year });
    }
    tell(about);
    return false;
  });
}

// An old ruler who cannot think clearly. Somebody of the court decides, and nobody says it aloud.
const OLD = 62, CANNOT_THINK = 0.08, FOUND_OUT = 0.15;
const COURT = ['the cook', 'the clerk', 'the healer', 'the keeper of the keys'];
// Rule: people 20.
function oldRulers(folk, luck, tell) {
  for (const seat of lands(folk)) {
    const holder = folk.all[seat.holder];
    if (seat.behind) {
      const next = heirs(folk, seat).find((one) => isAdult(folk, one));
      if (!next || !luck.happens(FOUND_OUT)) continue;
      const behind = folk.all[seat.behind];
      sit(folk, seat, next);
      tell({ what: 'the court finds out', land: seat.land, title: seat.title, before: holder.id, behind: behind.id, job: behind.job, who: next.id, well: behind.cleverness >= 6 });
    } else if (luck.happens(CANNOT_THINK * more(age(folk, holder), OLD, 20))) {
      const one = newPerson(folk, luck, { home: seat.place, group: seat.land, years: Math.round(luck.near(25, 55)), job: luck.pick(COURT) });
      seat.behind = one.id;
      tell({ what: 'an old ruler', land: seat.land, title: seat.title, holds: holder.id, behind: one.id, job: one.job });
    }
  }
}

// A good ruler without a child gives the seat to the town. Some towns that live without a lord want one again.
const GIVES_AWAY = 0.03, LOYAL = 7, NO_CHILD_COMES = 40, WANTS_A_LORD = 0.03;
// Rule: people 21.
function giftsOfASeat(folk, luck, tell) {
  for (const seat of folk.seats) {
    const holder = folk.all[seat.holder];
    if (seat.wasLord && folk.year > seat.free && luck.happens(WANTS_A_LORD)) {
      Object.assign(seat, { title: seat.wasLord, how: 'first child', wasLord: null });
      tell({ what: 'a lord again', land: seat.land, title: seat.title, who: holder.id, years: folk.year - seat.free });
    } else if (isLord(seat) && !seat.regent && !childrenOf(folk, holder.id).some(isAlive) && luck.happens(GIVES_AWAY * more(holder.loyalty, LOYAL, 8) * more(age(folk, holder), NO_CHILD_COMES, 12))) {
      const before = holder.id;
      withoutALord(folk, seat, luck);
      tell({ what: 'a seat is given away', land: seat.land, title: seat.wasLord, before, who: seat.holder });
    }
  }
}
export function withoutALord(folk, seat, luck) {
  Object.assign(seat, { wasLord: seat.title, title: `speaker of ${seat.land}`, how: 'the town chooses', free: folk.year });
  follow(folk, seat, luck, () => {});
}

// Younger children get no land. When there are enough of them, they go together and take some, far from home.
const TOGETHER = 4, YOUNG = 35, GO = 0.0014, NEAR_THE_NEW_LAND = 'Timpoz';
const FIGHTS_WELL = 6;
// Rule: people 22.
function youngerChildren(folk, luck, tell) {
  const first = new Set(lands(folk).map((seat) => heirs(folk, seat)[0]?.id));
  const none = lands(folk).filter(isLord).flatMap(({ holder, land }) => [holder, ...folk.all[holder].parents].flatMap((id) => childrenOf(folk, id)).filter((one) => one.id !== holder && one.group === land))
    .filter((one) => isAdult(folk, one) && !first.has(one.id) && !seatsOf(folk, one.id).length && !one.fled && !one.sword && !one.is)
    .filter((one) => luck.happens(less(age(folk, one), YOUNG, 12) * more(one.ambition, FIGHTS_WELL, 8)));
  if (none.length < 2 || !luck.happens(GO * none.length * more(none.length, TOGETHER, 8))) return;
  const group = [...none].sort((one, two) => two.courage + two.ambition - one.courage - one.ambition).slice(0, 6);
  const [leader, ...others] = group;
  // A house that is not a town starts where its lord lives.
  const armies = [...new Set(group.map((one) => one.group))].map((town) => ({ who: town, from: folk.seats.find(({ land }) => land === town).place, to: NEAR_THE_NEW_LAND }));
  const about = { what: 'younger children take land', armies, land: leader.group, who: leader.id, from: [...new Set(group.map((one) => one.group))], many: group.length };
  if (!luck.happens(0.05 * (leader.courage + leader.cleverness))) {
    for (const one of group) if (luck.happens(0.7)) dies(folk, one, 'a battle');
    return tell({ ...about, won: false });
  }
  const { name } = withChance(luck.next, () => placeName({ place: NEAR_THE_NEW_LAND, people: 'ondavan' }));
  const seat = { id: `${name} new`, title: `lord of ${name}`, land: name, place: NEAR_THE_NEW_LAND, how: 'first child', rules: true, holder: leader.id, since: folk.year, weak: 0 };
  folk.seats.push(seat);
  for (const one of [leader, ...others]) Object.assign(one, { home: seat.place, group: name });
  tell({ ...about, won: true, other: name });
}

const FARTHEST_NEWS = 1500;
// Two towns under one ruler do not always stay together when the ruler dies.
const BREAKS = 0.4;
// Rule: people 14.
export function realmsBreak(folk, luck, tell) {
  for (const seat of lands(folk)) {
    const other = folk.seats.find(({ id }) => id === seat.with);
    if (!other || other.holder !== seat.holder || seat.since !== folk.year || other.since !== folk.year) continue;
    delete seat.with;
    delete other.with;
    // The farther away the second town is, the easier it goes its own way.
    const far = Math.min(1.5, 0.5 + (way(seat.place, other.place)?.km ?? FARTHEST_NEWS) / FARTHEST_NEWS);
    if (!luck.happens(BREAKS * far)) {
      [seat.with, other.with] = [other.id, seat.id];
      continue;
    }
    const holder = folk.all[seat.holder];
    const next = heirs(folk, other).find((one) => isAdult(folk, one) && !seatsOf(folk, one.id).length) ?? newPerson(folk, luck, { home: other.place, group: other.land, years: 32 });
    sit(folk, other, next);
    other.weak = folk.year + WEAK_YEARS;
    tell({ what: 'a realm breaks', land: seat.land, other: other.land, holds: holder.id, who: next.id });
  }
}

export function court(folk, luck, tell, { mood, quarrel }) {
  const own = (part) => luck.at(folk.year, part);
  realmsBreak(folk, own('divided lands'), tell);
  secrets(folk, own('secrets'), tell);
  murders(folk, own('murders'), tell, quarrel);
  lostHeirs(folk, own('lost heirs'), tell, mood, quarrel);
  oldRulers(folk, own('old rulers'), tell);
  giftsOfASeat(folk, own('gifts'), tell);
  youngerChildren(folk, own('younger children'), tell);
}
