// The border to world/rust/people, which holds the larger rules of the people.
// JavaScript keeps folk. For each call it writes folk into the shared memory as numbers, Rust plays on that copy,
// and each change comes back at once through the functions below, into the same objects.
import { readFileSync } from 'node:fs';
import { personName, placeName, withChance } from '../../../names/names.mjs';
import { chance } from '../shared/chance.mjs';
import { PLACE, way } from '../shared/roads.mjs';

// Each text is a number. Rust knows these first ones by their place, so keep the order of world/rust/people/src/words.rs.
const words = [
  '', 'first child', 'first daughter', 'election', 'the clan chooses', 'the town chooses', 'each year', 'the Tassur choose', 'the best fighter', 'the bearers duel', 'the leader names',
  'Olmiri', 'Ondavan', 'None', 'cabal', 'apprentice', 'priest', 'bearer', 'wizard', 'slave', 'brigand', 'watch', 'court', 'birth', 'letters', 'paid', 'murder', 'love', 'deal', 'peace',
  'Mirova', 'Piassut', 'Timpoz', 'Coflens', 'Narmay', 'old age', 'a sickness', 'a duel', 'a rising', 'an execution', 'a battle', 'the birth of a child', 'revenge', 'Old age', 'Forgets things',
  'Killed for the seat', 'Wants the seat back', 'Saw how the people drove out the ruler before', 'The family took away the one they loved', 'the cook', 'the clerk', 'the healer', 'the keeper of the keys',
  'the oldest', 'the heads choose', 'the leader of a rising', 'council', 'named by a lord',
];
const known = new Map(words.map((text, i) => [text, i]));
const UNDEFINED = -1, NULL = -2, NO_FIELD = -3;
const word = (text) => {
  if (text === undefined) return UNDEFINED;
  if (text === null) return NULL;
  let i = known.get(text);
  if (i === undefined) known.set(text, (i = words.push(text) - 1));
  return i;
};
const text = (i) => (i === UNDEFINED ? undefined : i === NULL ? null : words[i]);

// The numbers and the helpers of each module. A module gives them when it loads.
const tuned = {};
export const tune = (group, values) => { tuned[group] = values; };
// Keep the order of world/rust/people/src/rules.rs.
const GROUPS = ['people', 'training', 'seats', 'heart', 'court', 'generations'];

const FIELDS = ['name', 'family', 'sword', 'home', 'group', 'spouse', 'is', 'why', 'dead', 'fled', 'training', 'widowed', 'duels', 'from', 'order', 'ambition', 'courage', 'loyalty', 'cleverness', 'strength'];
const SEAT_FIELDS = ['title', 'how', 'holder', 'since', 'weak', 'regent', 'behind', 'with', 'wasLord', 'free'];
const STATS = ['ambition', 'courage', 'loyalty', 'cleverness', 'strength'];
const LISTS = ['claims', 'lost', 'secrets'];

// Writes folk. The order of the people is the order of Object.values(folk.all), which decides who gets which number of chance.
let out = new Float64Array(1 << 16), at = 0;
const put = (value) => { out[at++] = value; };
const list = (values, write = (value) => put(word(value))) => { put(values?.length ?? 0); if (values) for (let i = 0; i < values.length; i++) write(values[i]); };
const count = (value) => (value === undefined ? NaN : value);
function writePerson(one) {
  put(word(one.id)); put(word(one.name)); put(word(one.family));
  put(one.woman === undefined ? -1 : one.woman ? 1 : 0);
  put(count(one.born));
  put(word(one.people)); put(word(one.faith)); put(word(one.home)); put(word(one.group)); put(word(one.spouse)); put(word(one.sword)); put(word(one.order)); put(word(one.is)); put(word(one.job));
  put(count(one.ambition)); put(count(one.courage)); put(count(one.loyalty)); put(count(one.cleverness)); put(count(one.strength));
  put(count(one.training)); put(count(one.dead)); put(count(one.fled)); put(one.widowed ? 1 : 0); put(count(one.duels)); put(one.hero ? 1 : 0);
  const { teacher, from, promised, grudges } = one;
  if (teacher) { put(2); put(teacher.training); put(teacher.cleverness); put(teacher.loyalty); } else put(teacher === null ? 1 : 0);
  if (!from) put(0);
  else { put(1); put(word(from.group)); put(word(from.home)); put(word(from.family)); put(count(from.since)); }
  if (!promised) put(0);
  else { put(1); put(word(promised.to)); put(word(promised.why)); put(word(promised.by)); put(count(promised.since)); }
  list(one.parents);
  list(one.children);
  list(one.life, ({ why }) => put(word(why)));
  list(grudges, ({ who, of, since, deaths, house, soft }) => { put(word(who)); put(word(of)); put(count(since)); put(count(deaths)); put(house ? 1 : 0); put(soft ? 1 : 0); });
  list(one.friends);
}
const writeSecret = ({ what, who, real, with: other, of, land, since, victim, blamed, truth, from }) => {
  put(word(what)); put(word(who)); put(word(real)); put(word(other)); put(word(of)); put(word(land)); put(count(since)); put(word(victim)); put(word(blamed)); put(word(truth)); put(word(from));
};
function writeFolk(people, listed, folk, args) {
  // No person takes more than this, and the rest is much smaller.
  const most = () => at + 100_000;
  const room = () => { if (out.length < most()) { const more = new Float64Array(2 * most()); more.set(out.subarray(0, at)); out = more; } };
  at = 0;
  room();
  const { seats, claims, lost, secrets } = folk;
  put(folk.year); put(folk.next); put(listed); put(people.length - listed); put(seats.length); put(claims.length); put(lost.length); put(secrets.length);
  for (const one of people) { room(); writePerson(one); }
  room();
  const votes = tuned.seats?.votes, outOfReach = tuned.seats?.outOfReach;
  for (const seat of seats) {
    put(word(seat.id)); put(word(seat.title)); put(word(seat.land)); put(word(seat.place)); put(word(seat.how)); put(word(seat.holder));
    put(count(seat.since)); put(count(seat.weak)); put(word(seat.regent)); put(word(seat.behind)); put(word(seat.with)); put(word(seat.wasLord)); put(count(seat.free));
    put(count(votes?.[seat.land] ?? seat.votes)); put(count(outOfReach?.[seat.land]));
    put(count(tuned.seats?.houses(seat.land)));
    put((seat.rules ? 1 : 0) | (seat.noble ? 2 : 0) | (seat.office ? 4 : 0) | (seat.grove ? 8 : 0));
    put(word(seat.before?.who));
  }
  room();
  for (const { who, seat, since } of claims) { room(); put(word(who)); put(word(seat)); put(count(since)); }
  for (const { land, name, family, woman, born, since } of lost) { room(); put(word(land)); put(word(name)); put(word(family)); put(woman === undefined ? -1 : woman ? 1 : 0); put(count(born)); put(count(since)); }
  for (const secret of secrets) { room(); writeSecret(secret); }
  room();
  args(put, word, writeSecret);
}

// Each kind of event, as the same object as before. "a" holds the numbers from Rust. Keep the order of the numbers in the Rust source.
const fight = (end) => (end ? 'dies' : 'flees');
const between = (one, two, by) => [text(one), text(two), by];
const KINDS = [
  // 0
  (a) => ({ what: 'one ruler for two', land: text(a[0]), title: text(a[1]), other: text(a[2]), who: text(a[3]) }),
  (a) => ({ what: 'a child follows', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]), regent: text(a[4]), kin: ['parent', 'relative', 'none'][a[5]] }),
  (a) => ({ what: 'the heir follows', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]) }),
  (a) => ({ what: 'heirs fight', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]), loser: text(a[4]), heir: text(a[5]), end: fight(a[6]), byDuel: Boolean(a[7]) }),
  (a) => ({ what: 'a town without a lord', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]) }),
  // 5
  (a) => ({ what: 'the family ends', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]), by: ['knight', 'woman', 'trader'][a[4]] }),
  (a) => ({ what: 'the bearers duel', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]), dead: Array.from(a.subarray(4), text) }),
  (a) => ({ what: 'an election', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]), again: Boolean(a[4]), noble: Boolean(a[5]), close: Boolean(a[6]) }),
  (a) => ({ what: 'they choose', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]), kin: Boolean(a[4]) }),
  (a) => ({ what: 'the best fighter leads', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]) }),
  // 10
  (a) => ({ what: 'the leader names', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]) }),
  (a) => ({ what: 'the people take the seat', land: text(a[0]), title: text(a[1]), before: text(a[2]), end: fight(a[3]), who: text(a[4]), by: ['election', 'heir', 'rebel'][a[5]] }),
  (a) => ({ what: 'the regent does not leave', land: text(a[0]), title: text(a[1]), who: text(a[2]), loser: text(a[3]), child: text(a[4]), regent: text(a[5]), end: fight(a[6]), byDuel: Boolean(a[7]) }),
  (a, { folk }) => {
    const claim = folk.claims[a[0]], one = folk.all[text(a[3])];
    return { what: 'somebody comes back', armies: [{ who: tuned.people.fullName(one), from: tuned.seats.shore, to: text(a[5]) }], land: text(a[1]), title: text(a[2]), who: one.id, holds: text(a[4]), won: Boolean(a[6]), end: fight(a[7]), helper: claim.helper, years: a[8], loser: text(a[9]) };
  },
  (a) => ({ what: 'love against the family', land: text(a[0]), other: text(a[1]), who: text(a[2]), with: text(a[3]), holds: text(a[4]), end: ['marry', 'run away', 'apart'][a[5]], ...(a[5] < 2 && { quarrel: between(a[0], a[1], a[5] === 0 ? -2 : 1) }) }),
  // 15
  (a) => ({ what: 'a marriage ends', land: text(a[0]), other: text(a[1]), who: text(a[2]), with: text(a[3]), why: a[4] ? 'no child' : 'the quarrel', quarrel: between(a[0], a[1], a[4] ? 1.5 : 1) }),
  (a) => ({ what: 'two rulers become friends', land: text(a[0]), other: text(a[1]), who: text(a[2]), with: text(a[3]), quarrel: between(a[0], a[1], -2) }),
  (a) => ({ what: 'two houses promise their children', land: text(a[0]), other: text(a[1]), who: text(a[2]), with: text(a[3]), quarrel: between(a[0], a[1], -1) }),
  (a) => ({ what: 'a promise is broken', land: text(a[0]), other: text(a[1]), holds: text(a[2]), who: text(a[3]), with: text(a[4]), years: a[5], quarrel: between(a[0], a[1], 2.5) }),
  (a) => ({ what: 'a child of the dead', land: text(a[0]), who: text(a[1]), holds: text(a[2]), of: text(a[3]), stays: Boolean(a[4]) }),
  // 20. The grudges: who, holds, of, land, other, years, then what is more.
  (a) => ({ what: 'somebody forgives', who: text(a[0]), holds: text(a[1]), of: text(a[2]), land: text(a[3]), other: text(a[4]), years: a[5], soft: a[6] ? true : undefined, quarrel: a[7] ? between(a[8], a[9], -1.5) : false }),
  (a) => ({ what: 'a ruler wants revenge', who: text(a[0]), holds: text(a[1]), of: text(a[2]), land: text(a[3]), other: text(a[4]), years: a[5], quarrel: between(a[6], a[7], 2.5) }),
  (a) => ({ what: 'revenge', who: text(a[0]), holds: text(a[1]), of: text(a[2]), land: text(a[3]), other: text(a[4]), years: a[5], open: Boolean(a[6]), end: ['caught', 'kills', 'dies'][a[7]], deaths: a[8], quarrel: a[9] ? between(a[10], a[11], 1.5) : false }),
  (a) => ({ what: 'a birth comes out', who: text(a[0]), real: text(a[1]), land: text(a[2]), other: text(a[3]), end: 'wants the seat' }),
  (a) => ({ what: 'a birth comes out', who: text(a[0]), real: text(a[1]), land: text(a[2]), ...(a[3] !== NO_FIELD && { other: text(a[3]), quarrel: between(a[2], a[3], 2) }), end: 'rules on', mood: [text(a[2]), -1.5] }),
  // 25
  (a) => ({ what: 'a birth comes out', who: text(a[0]), real: text(a[1]), land: text(a[2]), ...(a[3] !== NO_FIELD && { other: text(a[3]), quarrel: between(a[2], a[3], 2) }), holds: text(a[4]), end: ['accepted', 'thrown out', 'silence'][a[5]] }),
  (a) => ({ what: 'a paid murder comes out', who: text(a[0]), land: text(a[1]), other: text(a[2]), victim: text(a[3]), years: a[4], quarrel: between(a[1], a[2], 4), mood: [text(a[2]), -1] }),
  (a) => ({ what: 'a murder comes out', who: text(a[0]), land: text(a[1]), blamed: text(a[2]), truth: text(a[3]), victim: text(a[4]), years: a[5], falls: Boolean(a[6]), next: text(a[7]) }),
  (a) => ({ what: 'a murder comes out', who: text(a[0]), land: text(a[1]), blamed: text(a[2]), truth: text(a[3]), victim: text(a[4]), years: a[5], falls: Boolean(a[6]), quarrel: text(a[2]) && between(a[1], a[2], -2), mood: [text(a[1]), a[6] ? 0 : -2] }),
  (a) => ({ what: 'letters become a peace', land: text(a[0]), other: text(a[1]), who: text(a[2]), with: text(a[3]), quarrel: between(a[0], a[1], -4) }),
  // 30
  (a) => ({ what: 'a murder', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]), blamed: text(a[4]), quarrel: text(a[4]) && between(a[0], a[4], 2) }),
  (a) => ({ what: 'a lost heir', land: text(a[0]), title: text(a[1]), who: text(a[2]), holds: text(a[3]), isReal: Boolean(a[4]), end: ['wins', 'hangs', 'neighbor'][a[5]], years: a[6], ...(a[5] === 2 && { other: text(a[7]), quarrel: between(a[0], a[7], 1.5) }) }),
  (a) => ({ what: 'the court finds out', land: text(a[0]), title: text(a[1]), before: text(a[2]), behind: text(a[3]), job: text(a[4]), who: text(a[5]), well: Boolean(a[6]) }),
  (a) => ({ what: 'an old ruler', land: text(a[0]), title: text(a[1]), holds: text(a[2]), behind: text(a[3]), job: text(a[4]) }),
  (a) => ({ what: 'a lord again', land: text(a[0]), title: text(a[1]), who: text(a[2]), years: a[3] }),
  // 35
  (a) => ({ what: 'a seat is given away', land: text(a[0]), title: text(a[1]), before: text(a[2]), who: text(a[3]) }),
  // The land, the leader, won or not, the new town, then each home with the place from where its army starts.
  (a) => {
    const towns = [], from = [];
    for (let i = 5; i < a.length; i += 2) { towns.push(text(a[i])); from.push(text(a[i + 1])); }
    const armies = towns.map((town, i) => ({ who: town, from: from[i], to: tuned.court.near }));
    return { what: 'younger children take land', armies, land: text(a[0]), who: text(a[1]), from: towns, many: a[2], won: Boolean(a[3]), ...(a[3] && { other: text(a[4]) }) };
  },
  (a) => ({ what: 'a realm breaks', land: text(a[0]), other: text(a[1]), holds: text(a[2]), who: text(a[3]) }),
  (a) => ({ what: 'a marriage', land: text(a[0]), other: text(a[1]), who: text(a[2]), with: text(a[3]), both: Boolean(a[4]), hate: a[5], peace: a[6] }),
  (a) => ({ what: 'a marriage', land: text(a[0]), other: text(a[1]), who: text(a[2]), with: text(a[3]), promised: text(a[4]), hate: a[5], peace: a[6] }),
  // 40. No news.
  () => null,
  (a) => ({ what: 'a head fights', land: text(a[0]), title: text(a[1]), who: text(a[2]), loser: text(a[3]), end: fight(a[4]), byDuel: Boolean(a[5]) }),
  (a) => ({ what: 'the government changes', land: text(a[0]), title: text(a[1]), before: text(a[2]), how: text(a[3]) }),
];

// The words that Rust puts together.
const JOINED = [(w) => `Lost ${w}`, (w) => `Won the fight for the seat: ${w}`, (w) => `of ${w}`, (w) => `speaker of ${w}`, (w) => `${w} new`, (w) => `lord of ${w}`, (w) => `house of ${w}`, (w) => `Head of a house of ${w}`];
const roads = new Map();
// The call that runs now.
let now;
const scratch = chance(0);
const imports = (wasm) => {
  const numbers = (place, length) => new Float64Array(wasm().memory.buffer, place, length);
  const person = (i) => now.people[i];
  return { people: {
    pow: (one, two) => one ** two,
    text: (i, place, room) => new TextEncoder().encodeInto(words[i], new Uint8Array(wasm().memory.buffer, place, room)).written,
    join: (kind, of) => word(JOINED[kind](words[of])),
    number: (n) => word(String(n)),
    years: (n) => word(`${n} years in the seat`),

    set: (i, field, value) => { person(i)[FIELDS[field]] = value; },
    set_word: (i, field, value) => { person(i)[FIELDS[field]] = text(value); },
    set_flag: (i, field, value) => { person(i)[FIELDS[field]] = Boolean(value); },
    set_from: (i, group, home, family, since) => { person(i).from = { home: text(home), group: text(group), family: text(family), since }; },
    unset: (i, field) => { delete person(i)[FIELDS[field]]; },
    unpromise: (i) => { delete person(i).promised; },
    promise: (i, to, by, since) => { person(i).promised = { to: text(to), why: 'peace', by: text(by), since }; },
    lived: (i, year, stat, by, why) => { person(i).life.push({ year, stat: STATS[stat], by, why: text(why) }); },
    befriend: (i, friend) => { (person(i).friends ??= []).push(text(friend)); },
    hate: (i, who, of, since, deaths) => { (person(i).grudges ??= []).push({ who: text(who), of: text(of), since, deaths, house: true }); },
    keep_grudges: (i, place, length) => { const keep = numbers(place, length); person(i).grudges = Array.from(keep, (k) => person(i).grudges[k]); },
    soften: (i, k, stays) => { const hate = person(i).grudges[k]; hate.house = false; if (stays) hate.soft = true; },
    forget: (i) => { delete now.folk.all[person(i).id]; },
    born: (place, length) => {
      const a = numbers(place, length);
      let k = 0;
      const [id, name, family, woman, born, people, faith, home, group] = [text(a[k++]), text(a[k++]), text(a[k++]), Boolean(a[k++]), a[k++], text(a[k++]), text(a[k++]), text(a[k++]), text(a[k++])];
      const parents = Array.from({ length: a[k++] }, () => person(a[k++]));
      const one = { id, name, family, woman, born, people, faith, home, group, parents: parents.map((one) => one.id), spouse: null, children: [], sword: '', life: [] };
      for (const stat of STATS) one[stat] = a[k++];
      const [order, is, sword, job, fled] = [a[k++], a[k++], a[k++], a[k++], a[k++]];
      // The caller of newPerson() can give fields that Rust does not know.
      if (now.more) Object.assign(one, now.more);
      else {
        if (order !== NO_FIELD) one.order = text(order);
        if (is !== NO_FIELD) one.is = text(is);
        if (sword !== NO_FIELD) one.sword = text(sword);
        if (job !== NO_FIELD) one.job = text(job);
        if (!Number.isNaN(fled)) one.fled = fled;
      }
      const teacher = a[k++];
      if (teacher === 0) one.teacher = undefined;
      if (teacher === 2) one.teacher = { training: a[k++], cleverness: a[k++], loyalty: a[k++] };
      one.training = a[k++];
      for (const parent of parents) parent.children.push(id);
      now.folk.next++;
      now.people.push(one);
      now.folk.all[id] = one;
    },

    set_seat: (i, field, value) => { now.folk.seats[i][SEAT_FIELDS[field]] = value; },
    set_seat_word: (i, field, value) => { now.folk.seats[i][SEAT_FIELDS[field]] = text(value); },
    unset_seat: (i, field) => { delete now.folk.seats[i][SEAT_FIELDS[field]]; },
    new_house: (id, title, land, place, holder, since) => { now.folk.seats.push({ id: text(id), title: text(title), land: text(land), place: text(place), how: 'first child', noble: true, holder: text(holder), since, weak: 0 }); },
    new_seat: (id, title, land, place, holder, since) => { now.folk.seats.push({ id: text(id), title: text(title), land: text(land), place: text(place), how: 'first child', rules: true, holder: text(holder), since, weak: 0 }); },

    claim: (who, seat, since) => { now.folk.claims.push({ who: text(who), seat: text(seat), since }); },
    claim_who: (i, who) => { now.folk.claims[i].who = text(who); },
    lose: (land, name, family, woman, born, since) => { now.folk.lost.push({ land: text(land), name: text(name), family: text(family), woman: woman < 0 ? undefined : Boolean(woman), born, since }); },
    birth: (who, real) => { now.folk.secrets.push({ what: 'birth', who: text(who), real: text(real) }); },
    murdered: (who, land, since, victim, of, blamed) => { now.folk.secrets.push({ what: 'murder', who: text(who), land: text(land), since, victim: text(victim), of: text(of), blamed: text(blamed) }); },
    keep: (kind, place, length) => { const all = now.folk[LISTS[kind]]; now.folk[LISTS[kind]] = Array.from(numbers(place, length), (k) => all[k]); },

    tell: (kind, place, length) => { const event = KINDS[kind](numbers(place, length).slice(), now); now.tell(event); },
    mood: (town) => now.mood(text(town)),
    quarrel: (one, two) => now.quarrel(text(one), text(two)),
    // A road does not change, so each answer is kept for the whole process.
    km: (one, two) => {
      const key = one * 1048576 + two;
      let km = roads.get(key);
      if (km === undefined) roads.set(key, (km = PLACE[words[one]] && PLACE[words[two]] ? way(words[one], words[two]).km : Infinity));
      return km;
    },
    way: (one, two) => way(text(one), text(two))?.km ?? NaN,
    person_name: (home, people, woman, state) => {
      scratch.load(state);
      const name = withChance(scratch.next, () => personName({ place: tuned.people.namePlace(text(home)), people: text(people).toLowerCase(), who: woman ? 'women' : 'men' }));
      return word(name);
    },
    town_name: (place, state) => {
      scratch.load(state);
      return word(withChance(scratch.next, () => placeName({ place: text(place), people: 'ondavan' }).name));
    },
    state: () => scratch.save(),
    // Bit 1: the first one wins. Bit 2: somebody dies.
    rival: (town, k) => word(tuned.votes?.rival(now.folk, text(town), k) ?? null),
    bid: (town, candidate, ambition, roll) => tuned.votes?.bid(now.folk, text(town), text(candidate), ambition, roll) ?? 0,
    duel: (one, two, roll) => {
      const end = tuned.seats.duel({ ...person(one), name: 'one' }, { ...person(two), name: 'two' }, { next: () => roll });
      return (end.winner === 'one' ? 1 : 0) | (end.end === 'dies' ? 2 : 0);
    },
  } };
};

// A browser can load the file in another way here.
function load() {
  let wasm;
  wasm = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(new URL('./people.wasm', import.meta.url))), imports(() => wasm)).exports;
  return { wasm, sent: new Set() };
}
// The memory can grow when Rust makes room, so the view comes after it.
function write(wasm, values) {
  const place = wasm.room(values.length);
  new Float64Array(wasm.memory.buffer, place, values.length).set(values);
}
const engines = [];
let depth = 0;

export const OP = { year: 0, newPerson: 1, household: 2, fillSeats: 3, follow: 4, election: 5, overthrow: 6, comesBack: 7, endOfRegent: 8, court: 9, heart: 10, comesOut: 11, realmsBreak: 12, withoutALord: 13, anotherFather: 14, nothing: 15, houses: 16 };

// Lets Rust do one thing with folk. "others" are people who are not in folk.all. "args" writes what the thing needs.
export function play(op, folk, { luck, tell = () => {}, mood, quarrel, more, others = [], args = () => {} }) {
  // A function of the caller can call play() again, and then needs a second engine.
  const engine = (engines[depth] ??= load());
  const { wasm, sent } = engine;
  const people = Object.values(folk.all);
  const listed = people.length;
  const find = (one) => {
    if (folk.all[one.id] === one) return people.indexOf(one);
    return people.push(one) - 1;
  };
  const places = others.map(find);
  writeFolk(people, listed, folk, (put, word, secret) => args(put, word, places, secret));
  const before = now;
  now = { folk, people, tell, mood, quarrel, more };
  depth++;
  let done = false;
  try {
    for (const group of GROUPS) {
      if (sent.has(group) || !tuned[group]) continue;
      const { numbers } = tuned[group];
      const values = numbers(word);
      write(wasm, values);
      if (!wasm.rules(GROUPS.indexOf(group), values.length)) throw new Error(`people.wasm does not fit the ${group} rules: build it again with world/rust/people/build.sh`);
      sent.add(group);
    }
    write(wasm, out.subarray(0, at));
    const answer = wasm.play(op, luck?.seed ?? 0, luck?.save() ?? 0);
    luck?.load(wasm.state() >>> 0);
    done = true;
    return people[answer];
  } finally {
    depth--;
    now = before;
    // After an error, Rust stops in the middle, so this engine is not good for another call.
    if (!done) engines[depth] = undefined;
  }
}
