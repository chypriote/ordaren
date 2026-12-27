// PROTOTYPE, never merged. The decided causes, run for a hundred years. No page and no file access in here.
// One step is half a year, one harvest. simulate(DATA, seed) gives the events, the state every ten years, and a count.
import { stories } from './stories.mjs';
export function simulate(D, seed, { years: YEARS = 100, asWiki = false } = {}) {
  // asWiki: exactly the numbers of today. Otherwise with the changes that the test proposes.
  const VILLAGE = asWiki ? { Tranelle: 220, Varagne: 220, Neresol: 200 } : { Tranelle: 300, Varagne: 300, Neresol: 300 }; // days of food in a village on the first day

  // ---------- chance ----------
  let s = (seed * 2654435761) >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; rnd.save = () => s; rnd.load = (v) => { s = v | 0; }; // for a side story that must not move the dice of the others
  const p = (x) => rnd() < x;
  const pick = (l) => l[Math.floor(rnd() * l.length)];
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const about = (n) => { n = Math.round(n); if (n < 12) return ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'][n]; const m = n < 100 ? 10 : n < 1000 ? 50 : n < 10000 ? 100 : 1000; return `about ${(Math.round(n / m) * m).toLocaleString('en-US')}`; };
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  const km = (a, b) => { const r = Math.PI / 180; const c = Math.sin(a[1] * r) * Math.sin(b[1] * r) + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.cos((a[0] - b[0]) * r); return Math.round(Math.acos(Math.min(1, c)) / (2 * Math.PI) * 2e8) / 1e4; };

  // ---------- events ----------
  const events = []; let year = 1041, half = 1, day = 1;
  const step = () => (year - 1041) * 2 + half - 1;
  // tier 1: small, 2: important, 3: a big turn
  let row = null; // events of one story stand on days that follow each other
  const tidy = (t) => t.trim().replace(/ {2,}/g, ' ').replace(/,([.,;?!:])/g, '$1').replace(/([a-z,;:] )(An (?:old uncle|aunt)|A cousin)\b/g, (m, a, b) => a + b.toLowerCase()).replace(/(^|[.!?] )the (council|houses) /g, (m, a, b) => `${a}The ${b} `); const ev = (tier, cause, text, why) => { if (tier === 3 && !W.arcing && events.filter((e) => e.tier === 3).length > 1 + (year - 1040) * 0.06) tier = 2; text = tidy(text); why = tidy(why ?? ''); const e = { year, half, day: row === null ? int(2, 50) : row++, tier, cause, text, why }; events.push(e); return e; };
  const cool = {}; const ready = (key, years) => { if (cool[key] !== undefined && step() - cool[key] < years * 2) return false; cool[key] = step(); return true; };

  // ---------- places ----------
  const REACH = { Ferrun: 600, Foscar: 600, Coflens: 600, Narmay: 600, Valmor: 300, Vassarn: 300, Timpoz: 300, Lirost: 300, Graddon: 300, Boccalt: 300, Vetroner: 300, Bonripos: 300, Ulonda: 150, Selmarc: 150, Malfan: 150, Tendelo: 150, Bostre: 150, Caldrun: 150, Tagnova: 150 };
  const DUKES = ['Ferrun', 'Foscar', 'Coflens', 'Narmay'];
  const PROTECT = { Selmarc: 'Foscar', Malfan: 'Foscar', Tendelo: 'Ferrun', Bostre: 'Narmay', Caldrun: 'Boccalt', Tagnova: 'Boccalt', Ulonda: 'Bonripos' };
  const ISLANDS = ['Lumera', 'Madrel', 'Porzate'];
  const VAR = ['Benarve', 'Campouvre', 'Vauquet', 'Luscet', 'Maigel', 'Solvano', 'Durrive', 'Labrig'];
  const NER = ['Bandur', 'Zommar', 'Galzot', 'Girest', 'Ruvalda', 'Mezzau', 'Bevvig'];
  const FAMILY = { Permol: 'Varagne', Cadorle: 'Neresol', Bangald: 'Neresol', Gadolz: 'Neresol' };
  const STATS = ['trust in neighbors', 'welcome to strangers', 'defense', 'war training', 'fame', 'loyalty to their ruler', 'hope'];
  const P = {};
  const statOf = (who) => { const o = {}; for (const k of STATS) o[k] = D.stats.find((r) => r.who === who && r.stat === k)?.value ?? 5; return { ...o, start: { ...o } }; };
  for (const r of D.places) P[r.place] = { n: r.place, pos: r.pos, pop: r.people, pop0: r.people, war0: r.fighters_in_a_war, fields: r.own_fields_in_hectares, days: r.food_store_in_days, coins: +r.coins_in_grams_of_astrel || 0, coins0: +r.coins_in_grams_of_astrel || 0, st: statOf(r.place), vill: [], alive: true };
  const move = (who, k, d) => { const t = P[who]?.st ?? O[who]?.st; if (t) t[k] = clamp(t[k] + d, 1, 10); };

  const LORDS = Object.keys(REACH);
  const SMALL = { 'mining village': 300, 'melting place': 300, 'wood landing': 200 };
  for (const v of D.villages) P[v.lord].vill.push({ pos: [v.longitude, v.latitude], kind: v.kind, pop: SMALL[v.kind] ?? 500, full: SMALL[v.kind] ?? 500, first: v.lord });
  const sent = (l, v) => v.pop / 5 * (km(P[l].pos, v.pos) <= 300 ? 1 : 0.5);
  for (const l of LORDS) { const q = P[l]; q.lord = true; q.over = null; q.free = null; q.k = q.war0 / (q.pop * 0.2 + q.vill.reduce((a, v) => a + sent(l, v), 0)); q.tired = 0; q.levy = 1; }
  const fighters = (l) => { const q = P[l]; return q.k * (q.pop * 0.2 + q.vill.reduce((a, v) => a + sent(l, v), 0)) * q.levy * (1 - (q.gap ?? 0)); };
  // The dead leave a gap in the next army. It closes only when their children are old enough: half of it after ten years.
  const thin = (q, share) => { q.gap = 1 - (1 - (q.gap ?? 0)) * (1 - clamp(share, 0, 0.6)); };
  const people = (l) => P[l].pop + P[l].vill.reduce((a, v) => a + v.pop, 0);
  const GROW = { 'farm village': 185, 'shore village': 142, 'stilt village': 141, 'wood village': 141, 'hill village': 141, 'mining village': 15, 'melting place': 15, 'wood landing': 7 };
  // Tons for one year: from fields (weather) and from fish, moss and the wood (little weather)
  for (const l of [...LORDS, ...ISLANDS, 'Bomola', 'Ovarim', 'Piassut']) {
    const q = P[l]; q.tr = true;
    q.import0 = q.pop / 100000 * 3500;
    const grown = q.vill.reduce((a, v) => a + GROW[v.kind], 0) + (q.fields || 0) * 0.74;
    q.other0 = people(l) * 0.28 * 1.006 - grown - q.import0;
    q.res = (Math.max(q.days, asWiki ? 0 : 260) - 200) / 400 * q.pop * 0.28 + q.vill.length * (VILLAGE.Tranelle - 200) / 400 * 140; q.res = Math.max(q.res, 0); q.resMax = q.res * 1.1 + people(l) * 0.28 * 0.03;
  }
  const varTown = VAR.reduce((a, c) => a + P[c].pop, 0), nerTown = NER.reduce((a, c) => a + P[c].pop, 0);
  for (const c of VAR) { const q = P[c]; q.region = 'Varagne'; q.land = 700000 * q.pop / varTown; q.land0 = q.land; q.tired = 1; q.rest = 0; q.fieldsUp = 1; q.res = (q.days - 200) / 400 * q.pop * 0.28 + (VILLAGE.Varagne - 200) / 400 * q.land * 0.28 * 0.87; q.resMax = q.res * 1.05; q.share = { Luscet: 1.12, Benarve: 1.06, Campouvre: 1.02, Maigel: 0.98, Vauquet: 0.98, Solvano: 1.02, Labrig: 0.94, Durrive: 0.88 }[c]; q.hungry = 0; }
  for (const c of NER) { const q = P[c]; q.region = 'Neresol'; q.land = 800000 * q.pop / nerTown; q.res = (q.days - 200) / 400 * q.pop * 0.28 + (VILLAGE.Neresol - 200) / 400 * q.land * 0.28 * 0.87; q.resMax = q.res * 1.3 + q.land * 0.28 * 0.02; q.f = q.pop / nerTown; q.vote = c === 'Mezzau' ? 1042 : ['Girest', 'Ruvalda'].includes(c) ? 1043 : c === 'Bevvig' ? 1044 : 1041; q.hungry = 0; }

  // ---------- orders ----------
  const O = {};
  const SEAT = { Severast: 'Trepass', Luctarond: 'Falsariva', Belisond: 'Torlamp', Tessalorn: 'Montrem', Galbrond: 'Dobeve', Quintavorn: 'Passavent', Ambrast: 'Donselva', Nagarast: 'Soffisal' };
  const SWORDS = { Severast: 26, Luctarond: 22, Belisond: 21, Tessalorn: 14, Galbrond: 14, Quintavorn: 10, Ambrast: 11, Nagarast: 4 };
  for (const o of D.orders) O[o.order] = { n: o.order, seat: SEAT[o.order], knights: o.knights, coins: o.coins_in_grams_of_astrel, inc0: o.income_in_a_year || (asWiki ? 0 : 900), inc: 1, cost: o.cost_in_a_year / o.knights, white: o.white_stones, neww: o.new_white_stones_in_a_year, swords: SWORDS[o.order], foot: 0, st: statOf(o.order), alive: true, towns: [] };
  const orders = () => Object.values(O).filter((o) => o.alive);

  // ---------- counts ----------
  const M = { slaves: 5000, free: 2300, pris: 700, caught: 300, sold: 70, ease: 1, hunters: 900, uplift: 1 };
  const W = { stones: 50000, price: 1, bread: 1, export: 1, neresol: 1, sorenai: 65000, olmiri: 9000, wood: 0, nocant: P.Nocant.pop, dead: { war: 0, hunger: 0, sick: 0, ground: 0 }, wars: 0, domurdom: false, secret: null, king: null, umbra: null, zengalz: 0, easternLeague: null, freeV: 0 };
  const B = { crevices: 1200, Varagne: 1500, Tranelle: 1500, Neresol: 900, Medrenne: 250 }; const B0 = { ...B };
  const C = { Senzasa: { f: 600, at: 'the mouth of the Vell' }, Scannari: { f: 500, at: 'the reeds near Piassut' }, Dolaqua: { f: 250, at: 'the small wells near Timpoz' }, Malisti: { f: 300, at: 'the south-west shore of Mirova' } };
  const clans = ['Angareshi', 'Benorashi', 'Doloneshi', 'Isulenshi', 'Jinorashi', 'Meoranshi', 'Naerenshi', 'Nunareshi', 'Sazaneshi', 'Tianoreshi', 'Umiranshi', 'Yanureshi'];

  // ---------- people ----------
  const LAND = (place) => VAR.includes(place) || ['Permol', 'Ridouce', 'Quires', 'Centelay', 'Tabui', 'Cantermon'].includes(place) ? 'Varagne' : NER.includes(place) || ['Cadorle', 'Bangald', 'Gadolz', 'Attenport', 'Vannot'].includes(place) ? 'Neresol' : place === 'Medrenne' || ['Fierpel', 'Barlegne', 'Fincrev'].includes(place) ? 'Medrenne' : place === 'Olmiri' || place === 'Sorenai' ? place : 'Tranelle';
  const inUse = new Set();
  function person(place, age, parents = [], sex) {
    const w = sex ?? (p(0.5) ? 'w' : 'm'); const list = D.names[LAND(place)][w]; let name;
    for (let i = 0; i < 40; i++) { name = list[Math.floor(Math.round(1e9 * rnd() ** 1.1) / 1e9 * list.length)]; if (!inUse.has(name + place) && !W.storied?.has(name) && !(i < 25 && W.lately?.get(name) > year - 45) && !Object.values(P).some((q) => q.ruler?.name === name || q.regent?.name === name) && !Object.values(O).some((q) => q.leader?.name === name)) break; } inUse.add(name + place);
    const st = {}; for (const k of ['ambition', 'courage', 'loyalty', 'cleverness', 'strength']) { const own = 1 + (rnd() + rnd() + rnd()) * 3; st[k] = Math.round(clamp(parents.length ? own * 0.75 + parents.reduce((a, q) => a + q[k], 0) / parents.length * 0.25 : own, 1, 10)); }
    return { name, place, w: w === 'w', born: year - age, ...st, kids: [], spouse: null, alive: true, sibs: [] };
  }
  const age = (q) => year - q.born;
  const it = (q) => (q.w ? 'she' : 'he'), its = (q) => (q.w ? 'her' : 'his'), him = (q) => (q.w ? 'her' : 'him');
  const child = (q) => (q.w ? 'daughter' : 'son');
  const mate = (q) => (p(0.93) ? (q.w ? 'm' : 'w') : undefined);
  function family(place, a, known) {
    const r = known ?? person(place, a); if (!known) r.sibs = Array.from({ length: int(0, 2) }, () => person(place, clamp(a + int(-9, 6), 3, 60)));
    if (a > 20) { r.spouse = person(place, clamp(a + int(-6, 5), 18, 55), [], mate(r)); const n = r.spouse.w === r.w ? 0 : clamp(int(0, Math.floor((a - 18) / 3)), 0, 5); for (let i = 0; i < n; i++) r.kids.push(person(place, clamp(a - 19 - i * int(2, 4), 0, 40), [r, r.spouse])); r.kids.sort((x, y) => x.born - y.born); }
    return r;
  }
  const title = (l) => { const r = P[l].ruler; return DUKES.includes(l) ? (r.w ? 'Duchess' : 'Duke') : ['Valmor', 'Vassarn', 'Timpoz', 'Lirost', 'Graddon', 'Boccalt', 'Vetroner', 'Bonripos'].includes(l) ? (r.w ? 'Countess' : 'Count') : (r.w ? 'Lady' : 'Lord'); };
  const T = (l) => { const q = P[l]; if (q.regent && age(q.ruler) < 18) return `${LORDS.some((z) => z !== l && P[z].ruler?.name === q.regent.name) ? ['An old uncle', 'An aunt', 'A cousin'][(l.charCodeAt(1) + q.ruler.born) % 3] : q.regent.name}, who rules ${l} for ${q.ruler.name},`; return !q.ruler ? `the houses of ${l}` : `${q.kind === 'mayor' ? 'Mayor' : q.kind === 'council' ? '' : q.kind === 'family' ? '' : q.crowned ? (q.ruler.w ? 'Queen' : 'King') : title(l)} ${q.ruler.name} of ${l}`.trim(); };
  const isTitled = (l) => P[l].lord && !P[l].kind;
  for (const l of LORDS) P[l].ruler = family(l, int(22, 52));
  for (const l of Object.keys(FAMILY)) { P[l].ruler = family(l, int(24, 50)); P[l].kind = 'family'; }
  for (const c of VAR) { P[c].ruler = family(c, int(24, 50)); P[c].kind = 'council'; }
  for (const c of NER) { P[c].ruler = person(c, int(28, 50)); P[c].kind = 'mayor'; P[c].noble = p(0.5); }
  for (const o of orders()) o.leader = person(o.seat, int(30, 50));
  const lordless = {}; // seats that are held by another lord
  const holder = (l) => (P[l].over ? holder(P[l].over) : l);
  const calm = (l) => !P[l].realm; const freeLords = () => LORDS.filter((l) => !P[l].over && P[l].alive && !P[l].free);
  const mortal = (a) => (a < 5 ? 0.06 : a < 18 ? 0.01 : 0.011 * (Math.round(1e9 * Math.exp(0.062 * (a - 18))) / 1e9));

  // ---------- quarrels between lords ----------
  const Q = [];
  const quarrel = (a, b) => Q.find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a));
  function anger(a, b, d, why) { if (a === b || !P[a]?.lord || !P[b]?.lord) return; let q = quarrel(a, b); if (!q) { if (d < 0) return; q = { a, b, x: 2, why: why ?? 'the help for the wrong side in the last war', truce: 0, wars: 0 }; Q.push(q); } q.x = clamp(q.x + d, 0, 10); if (why && d > 0) q.why = why; }
  anger('Ferrun', 'Foscar', 6, 'the last roots that make charcoal'); anger('Coflens', 'Narmay', 6, 'the fields between the Vell and the Lorn'); anger('Lirost', 'Graddon', 5, 'the farms between them');
  anger('Vassarn', 'Foscar', 2, 'the bridge that took the travellers'); anger('Coflens', 'Boccalt', 4, 'the harbour of Caldrun'); anger('Ferrun', 'Narmay', 3, 'the toll on metal at Bostre'); anger('Malfan', 'Selmarc', 1, 'the moss on the stones of Malfan');
  const F = D.quarrels.map((q) => ({ who: q.who, against: q.against, x: q.strength_1_to_10, dead: q.dead_in_a_normal_year, on: true }));
  const feud = (a, b) => F.find((q) => q.who.startsWith(a) && q.against.startsWith(b)) ?? { x: 0, on: false };

  // ==================== one ruler dies ====================
  function dies(l, how, why, cause = 'Death of a ruler') {
    const q = P[l], r = q.ruler; if (!r || q.realm) return; r.alive = false; const was = `${q.kind === 'mayor' ? 'Mayor' : isTitled(l) ? title(l) : ''} ${r.name} of ${l}`.trim(), a = age(r);
    r.kids = r.kids.filter((k) => k.alive);
    const heir = r.kids[0] ?? r.sibs.filter((k) => k.alive).sort((x, y) => x.born - y.born)[0] ?? r.sibs.flatMap((k) => k.kids).find((k) => k.alive);
    const isLord = q.lord, say = (tier, end, w) => ev(tier, cause, `${was} ${how}, ${a} years old. ${end}`, w ?? why);
    if (!heir) {
      if (isLord) { const small = REACH[l] < 300;
        const claim = freeLords().filter((o) => o !== l && PROTECT[l] !== o && PROTECT[o] !== l && km(P[o].pos, q.pos) < REACH[o] * 2.2 && fighters(o) > fighters(l)).sort((x, y) => P[y].ruler.ambition - P[x].ruler.ambition)[0];
        const knight = person(l, int(28, 40)); knight.strength = 9; q.ruler = knight; q.st['loyalty to their ruler'] = 3;
        say(small && !claim ? 1 : 2, X.deck('noheir', [`No family is left. The strongest knight of the court, ${knight.name}, takes the seat.`, `The line ends there. The houses look at each other, and then at ${knight.name}, a court knight who owes nobody anything.`, `Nobody has the name anymore. ${knight.name}, who led the guards, sleeps in the large bed from that night, and nobody says a word about it.`, `There is no child, no cousin and no letter. The judges choose ${knight.name}, a knight without land, because nobody is afraid of that one.`, `${knight.name}, a court knight, puts on the chain of ${l} before the funeral is over, and it fits.`]) + (claim ? ' ' + X.deck('claim', [`${T(claim)} claims the seat, too.`, `${T(claim)} finds a grandparent from that family, and sends a letter.`, `${T(claim)} says that an empty seat belongs to the nearest neighbor.`, `In the same week, ${T(claim)} remembers an old promise about this seat.`]) : ''));
        if (claim) { anger(l, claim, 5, `the empty seat of ${l}`); q.weak = 6; }
      } else { q.ruler = family(l, int(24, 40)); say(1, `Another family takes the office. ${q.ruler.name} is the first of them.`); }
      return;
    }
    heir.sibs = [...r.kids.filter((k) => k !== heir), ...(r.kids.length ? [] : r.sibs.filter((k) => k !== heir))]; heir.place = l; q.ruler = heir;
    if (r.exile) heir.exile = r.exile;
    if (age(heir) >= 21 && !heir.spouse && !heir.kids.length) { const f = family(l, age(heir), heir); void f; }
    const kin = r.kids.includes(heir) ? child(heir) : (heir.w ? 'sister' : 'brother');
    if (age(heir) < 18) {
      q.weak = (18 - age(heir)) * 2; q.regent = r.spouse?.alive ? r.spouse : person(l, int(30, 45));
      say(DUKES.includes(l) ? 2 : 1, `${cap(its(r))} ${kin} ${heir.name} is ${age(heir) < 1 ? 'a baby' : `${age(heir)}`}. ${r.spouse?.alive ? `The other parent, ${q.regent.name},` : `A relative, ${q.regent.name},`} rules until ${it(heir)} is 18.`);
      if (isLord && q.regent.ambition >= 7 && q.regent.loyalty <= 4) q.usurp = true;
    } else {
      const rival = heir.sibs.find((k) => k.alive && age(k) >= 18 && k.ambition >= 7 && k.loyalty <= 5);
      if (isLord && rival && p(0.55)) {
        const wins = rival.strength + rival.cleverness + rnd() * 8 > heir.strength + heir.cleverness + 3 + rnd() * 8; const [up, down] = wins ? [rival, heir] : [heir, rival]; const end = p(0.4) ? 'dies in the fight' : 'flees to Mirova'; const f = about(fighters(l) * 0.05);
        q.ruler = up; up.sibs = []; if (end !== 'dies in the fight') q.exiles = [...(q.exiles ?? []), { q: down, from: year, why: `${up.name} took the seat from ${him(down)}` }]; else down.alive = false; q.weak = 4; move(l, 'loyalty to their ruler', -2); W.dead.war += fighters(l) * 0.05;
        say(2, `${cap(its(r))} children fight for the seat. ${up.name} wins, and ${down.name} ${end}. ${cap(f)} people die in the streets.`, `${rival.name} is ambitious, and does not accept ${heir.name} as the heir.`);
      } else say(DUKES.includes(l) && age(r) < 40 ? 2 : 1, `${cap(its(r))} ${kin} ${heir.name}, ${age(heir)}, follows.`);
    }
    if (isLord) for (const x of Q) if ((x.a === l || x.b === l) && x.truce > 0 && p(0.35)) { x.truce = 0; ev(1, 'Death of a ruler', `The peace between ${x.a} and ${x.b} ends with ${was}.`, 'The promise was from one person to another.'); }
  }

  // ==================== war ====================
  function war(a, d, x) { row = int(2, 18); battle(a, d, x); row = null; }
  function battle(a, d, x) {
    W.wars++; x.wars++; const A = P[a], E = P[d]; const [ra, rd] = [T(a), T(d)];
    const help = (l, foe) => PROTECT[l] && PROTECT[l] !== foe && !P[PROTECT[l]].over && !P[PROTECT[l]].free && P[PROTECT[l]].tired < 1 && p(0.75) ? PROTECT[l] : freeLords().filter((o) => o !== a && o !== d && km(P[o].pos, P[l].pos) < 1000 && (quarrel(o, foe)?.x ?? 0) >= 4 && P[o].tired < 1 && p(0.4))[0];
    const ally = help(d, a), pal = ally ? null : help(a, d);
    const power = (l) => fighters(l) * (0.65 + P[l].st['war training'] / 14) * (0.92 + P[l].ruler.cleverness / 60) * (P[l].weak > 0 ? 0.88 : 1) * (0.75 + rnd() * 0.5);
    let na = fighters(a) * 0.9, nd = fighters(d) * 0.9; let pa = power(a), pd = power(d) * (1 + E.st.defense / 50);
    let extra = ''; const how = X.deck('how', HOW)(ra, d, a);
    if (ally) { if (P[ally].ruler.loyalty <= 3 && p(0.5)) { extra = ` ${T(ally)} promised to help ${d}, but the fighters never came.`; move(ally, 'trust in neighbors', -2); anger(ally, d, 3, 'a broken promise in a war'); } else { pd += power(ally) * 0.4; nd += fighters(ally) * 0.4; extra = ` ${T(ally)} sends fighters to ${d}.`; anger(ally, a, 1); } }
    if (pal) { pa += power(pal) * 0.4; na += fighters(pal) * 0.4; extra = ` ${T(pal)} joins the attack.`; anger(pal, d, 1); }
    const r = pa / pd, win = rnd() < r * r * r / (1 + r * r * r); const [w, l] = win ? [a, d] : [d, a]; const [nw, nl] = win ? [na, nd] : [nd, na];
    const lost = nl * (0.32 + rnd() * 0.18), wlost = Math.min(nw * (0.13 + rnd() * 0.1), lost * 0.75), caught = nl * 0.05 * (0.6 + rnd()); W.dead.war += lost + wlost;
    for (const [q, n] of [[l, lost + caught], [w, wlost]]) { const t = people(q), cutBy = 1 - Math.min(0.4, n / t); for (const v of P[q].vill) v.pop *= cutBy; P[q].pop *= cutBy; P[q].tired = q === l ? 6 : 4; thin(P[q], n / Math.max(fighters(q), n)); move(q, 'war training', 0.6); }
    M.sold += caught * 0.6; const near = P[l].vill.map((v) => ({ v, k: km(v.pos, P[w].pos) })).sort((m, n) => m.k - n.k);
    let took = 0; const n = p(0.25) ? 0 : win ? int(3, 8) + (r > 1.3 ? int(2, 8) : 0) : int(0, 2); const got = near.filter((m) => m.k < REACH[w] * 1.35).slice(0, n);
    for (const { v } of got) { P[l].vill.splice(P[l].vill.indexOf(v), 1); P[w].vill.push(v); took++; }
    for (const { v } of near.slice(0, 6)) v.pop *= 0.985;
    P[l].res -= people(l) * 0.28 * 0.02; P[w].fame = 1; move(w, 'fame', 0.7); move(l, 'fame', -0.7); move(l, 'hope', -0.8); move(l, 'loyalty to their ruler', -0.6); if (win) move(w, 'hope', 0.4);
    x.x = clamp(x.x + (took ? 0.6 : -0.2), 0, 10);
    const place = X.deck('meetend', ['', `${cap(about(lost + wlost))} people die.`, `${l} is beaten.`, `${l} loses ${lost / nl < 0.38 ? 'every third fighter' : 'almost half of its fighters'}.`, '', `Both sides bury their dead for a week.`]);
    let end = took ? `${w} takes ${about(took)} ${took > 1 ? 'villages' : 'village'}.` : win ? `${w} wins, but no village changes its lord.` : `${w} holds.`;
    let tier = took > 0 || ally || pal || W.wars < 3 ? 2 : 1;
    const R = P[l].ruler; const roll = rnd();
    if (age(R) >= 16 && roll < 0.04) { tier = 2; ev(tier, 'More war at the Mere', `${how}${extra} ${place} ${end}`, reasonWar(x, a, d)); dies(l, `falls in the battle against ${w}`, `The war for ${x.why}.`, 'More war at the Mere'); }
    else if (age(R) >= 16 && roll < 0.14) { tier = 2;
      const ransom = DUKES.includes(l) ? 50000 : 10000; const paid = P[l].coins >= ransom * 0.7; P[w].coins += paid ? ransom : 0; P[l].coins = Math.max(0, P[l].coins - ransom);
      ev(tier, 'More war at the Mere', `${how}${extra} ${place} ${end} ${T(l)} is a prisoner. ${paid ? `The family pays ${ransom.toLocaleString('en-US')} g of Astrel, and the prisoner comes home.` : `${l} cannot pay the ransom, and ${it(R)} stays in ${w}.`}`, reasonWar(x, a, d));
      if (paid && P[l].coins < P[l].coins0 * 0.4 && p(0.4)) unpaid(l);
      if (!paid) { const old = P[l].ruler; dies(l, `gives up the seat from the prison of ${w}`, `Nobody can pay the ransom.`, 'More war at the Mere'); old.alive = true; anger(w, l, 1, `the prisoner of ${w}`); }
    } else ev(tier, 'More war at the Mere', `${how}${extra} ${place} ${end}`, reasonWar(x, a, d));
    // a siege: the loser is weak, and the winner is ambitious
    if (win && year > 1048 && P[l].lord && P[w].ruler.ambition >= 5 && fighters(w) > fighters(l) * 1.35 && km(P[w].pos, P[l].pos) < 1250 && p(0.15 + (P[l].weak > 0 ? 0.15 : 0) + (P[l].st['loyalty to their ruler'] < 3.5 ? 0.1 : 0))) takeSeat(w, l, x);
  }
  const SHORE = ['Selmarc', 'Malfan', 'Tendelo', 'Bostre', 'Caldrun', 'Tagnova', 'Ulonda'], RIVER = ['Coflens', 'Narmay', 'Timpoz'], CRATER = ['Graddon', 'Lirost'], is = (l, d) => l.some((n) => String(d).includes(n)); /* the land of the town decides how an army comes */
  const HOW = [(r, d) => `${r} attacks ${d} after the harvest.`, (r, d) => is(SHORE, d) ? `${r} marches on ${d} on dry mud, at low tide.` : `${r} marches on ${d} on a road that nobody had repaired for a year.`, (r, d) => `${r} burns three mills of ${d} and waits for the answer.`, (r, d) => is([...SHORE, ...RIVER], d) ? `${r} comes to ${d} by raft, in the fog.` : `${r} comes to ${d} in the fog, with cloth around the shoes.`, (r, d) => `${r} sends ${d} a dead fish, and an army behind it.`, (r, d) => `${r} asks ${d} for the villages at the border, with every house of the land behind the letter.`, (r, d) => `${r} calls all houses and goes against ${d} in the deep night, when nobody fights.`, (r, d) => `The people of ${d} are still on the fields when ${r} arrives.`, (r, d) => `${r} and ${d} agree on a day and a field, as the grandparents did.`, (r, d) => is(RIVER, d) ? `${r} closes the river above ${d}, and the two armies meet at the dam.` : `${r} closes the road to ${d} with carts, and the two armies meet at the barrier.`, (r, d) => `A fight about one goat hut becomes a war of ${r} and ${d}.`.replace('goat hut', 'fishing hut'), (r, d) => is(RIVER, d) ? `${r} wants the bridge, and ${d} stands on it.` : `${r} and ${d} have both sent a tax clerk to the same village, and both clerks are dead.`, (r, d) => `${r} hires the Senzasa and sends them against ${d} first.`, (r, d) => is(CRATER, d) ? `${r} goes over the snow of the crater wall and looks down on ${d}.` : `${r} waits for the first frost, when the fields are hard, and then goes to ${d}.`];
  const reasonWar = (x, a, d) => { const b = [`The quarrel: ${x.why}.`]; if (W.bread > 1.5) b.push(`Bread costs ${W.bread.toFixed(1)} times as much as in 1,041.`); else if (P[a].hungry > 0) b.push(`${a} had too little grain.`); if (P[d].weak > 0) b.push(`${d} has a young or a new ruler.`); if (P[a].ruler.ambition >= 8) b.push(`${P[a].ruler.name} is very ambitious.`); return b.join(' '); };
  function unpaid(l) { const n = fighters(l) * (0.08 + rnd() * 0.06); const cp = person(l, int(25, 38)); const name = newGroup(cp); C[name] = { f: n, at: pick(['the north shore of Mirova', 'the ruins on the far side of the Vell', 'the burned land west of the Mere']), lead: cp, foe: l }; P[l].levy *= 0.94; ev(2, 'Old quarrels', `${cap(about(n))} fighters of ${l} get no pay and leave with their weapons. ${cp.name} leads them. People call the new company the ${name}.`, `${l} spent its Astrel on the ransom.`); }
  const usedG = new Set();
  function newGroup(q) { const base = q.name.replace(/[aeiou]+$/, ''); let n = base + pick(['ani', 'esi', 'oni', 'ari']); if (usedG.has(n)) n = base + 'iri'; usedG.add(n); return n; }
  function takeSeat(w, l, x) {
    const q = P[l]; const old = q.ruler; W.dead.war += 300; q.over = w; q.taken = year; q.oldRuler = old; const tw = T(w);
    const heir = age(old) >= 14 || !old.kids.length ? old : old.kids[0]; q.exiles = [...(q.exiles ?? []), { q: heir, from: year, why: `${w} took the seat of ${its(heir)} family` }];
    for (const v of [...q.vill]) if (km(v.pos, P[w].pos) < REACH[w] * 1.6) { q.vill.splice(q.vill.indexOf(v), 1); P[w].vill.push(v); v.sworn = l; }
    move(w, 'fame', 2); P[w].st['trust in neighbors'] = 2; for (const o of freeLords()) if (o !== w && km(P[o].pos, P[w].pos) < 1600 && REACH[o] >= 300) anger(o, w, 2, `the power of ${w}`);
    for (const k of Object.keys(PROTECT)) if (PROTECT[k] === l) PROTECT[k] = w;
    ev(DUKES.includes(l) ? 3 : 2, 'More war at the Mere', `${l} falls. ${X.deck('siege', [`${tw} takes the town after a siege and puts a court knight into the castle.`, `The gate opens at night, from inside, and ${tw} walks in on foot.`, `Hunger does the work: after ninety days, the town sends the key to ${tw} in an empty bread basket.`, `The people of ${tw} dig under the wall for a whole winter, and one morning, the wall is lower.`, `Rafts come through the fog, and ${tw} has the castle before the bells ring.`])} ${old.name} and the family flee ${pick(['to Mirova', 'over the Mere by night', 'to a stronghold of the orders'])}.`, `${reasonWar(x, w, l)} ${l} was weak: ${q.st['loyalty to their ruler'] < 3.5 ? 'its own people did not fight for the family' : 'the seat had no strong ruler'}.`); W.seat1 = true;
    q.weak = 0;
  }

  // ==================== the steps of one half-year ====================
  const harvest = () => { const r = rnd(); if (!asWiki && year < 1051) return r < 0.14 ? 0.85 : r < 0.34 ? 1.2 : 1; return r < (asWiki ? 0.02 : 0.005) ? 0.4 : r < 0.14 ? 0.7 : r < 0.34 ? 1.2 : 1; };
  const word = (h) => (h <= 0.4 ? 'a very bad harvest' : h < 1 ? 'a bad harvest' : h > 1 ? 'a good harvest' : 'a normal harvest');
  const badWhy = () => pick(['Rain came late.', 'The Granel ate the grain in the wet stores.', 'Two long nights of frost came at the wrong time.', 'Water stood on the fields for weeks.']);

  function mines() {
    M.ease *= 0.9975;
    if (half === 1) { M.caught *= 0.97; M.sold = M.sold * 0.55 + 70 * Math.min(4, Math.round(1e9 * 1.09 ** Math.min(30, year - 1041)) / 1e9) * 0.45; }
    const c = M.caught / 2; M.slaves += c - M.slaves / 30; W.sorenai += W.sorenai * 0.0025 - c;
    const so = M.sold / 2; M.pris += so - M.pris * 0.05; const pay = clamp(W.price, 0.8, 4);
    M.free += (8000 * (0.92 + 0.08 * pay) - M.slaves - M.free - M.pris) * 0.25; M.free = Math.max(M.free, 1500); // others take the empty places
    W.strong = clamp(M.slaves / 5000, 0, 1); W.weakness = asWiki ? 1 : 1 + 0.7 * (1 - W.strong); // a strong stone does the work of several weak ones
    W.stones = (M.slaves + M.free + M.pris) * 6.25 * M.ease * (W.stopStones ?? 1); W.price = Math.round(1e9 * (50000 * W.weakness / W.stones) ** 1.5) / 1e9;
  }
  function stonesFor() { // how much of its need each city of Varagne gets
    const need = VAR.reduce((a, c) => a + 42000 * P[c].land0 / 700000 * (1 - P[c].rest * 0.6) * (P[c].rest ? 0.8 : 1), 0) * W.weakness; const left = W.stones - 8000 * Math.min(1, W.stones / 45000); return left / need;
  }
  const weather = {};
  function food() {
    const ha = half === 1 ? 'first' : 'second'; for (const r of ['Tranelle', 'Varagne', 'Neresol', 'Medrenne']) weather[r] = harvest();
    const wet = (r) => (p(0.6) ? weather[r] : harvest());
    // --- Varagne
    const supply = stonesFor(); let ex = 0; const opened = [], empty = [];
    for (const c of VAR) {
      const q = P[c]; const h = wet('Varagne'); const s0 = clamp(supply * q.share, 0, 1.05);
      if (q.rest && q.tired > 0) q.tired = Math.max(0, q.tired - 0.02);
      const full = q.rest ? 0.86 : 1; const y = full * ((0.533 + 0.267 * (1 - q.tired)) + (0.467 - 0.267 * (1 - q.tired)) * Math.min(1, s0)) * q.fieldsUp;
      const f = q.land0 / 700000 / 2; const hands = Math.min(1, q.land / q.land0 + 0.1); const grow = 183900 * f * y * h * hands + 28400 * f; const need = q.land * 0.28 / 2; const sell0 = 10200 * f;
      let left = grow - need; const wanted = sell0 * (q.stopSell ? 0.15 : 1); const sell = q.res > q.resMax * 0.45 ? wanted : clamp(left * 0.6, wanted * 0.1, wanted);
      left -= sell; ex += sell; q.res = Math.min(q.res * 0.985 + left, q.resMax);
      if (q.res < q.resMax * 0.6 && !q.open) { q.open = year; if (h >= 1) opened.push(c); } if (left > 0 && q.open && q.res > q.resMax * 0.85) q.open = null;
      q.harv = h; hunger(c, need, 'Varagne', empty);
    }
    if (VAR.filter((c) => P[c].open).length >= 3) W.firstOpen ??= year; if (opened.length && ready('open', 8)) ev(2, 'Less grain', `${list(opened)} ${opened.length > 1 ? 'open their' : 'opens its'} grain stores for the first time in years.`, `The fields give less, because weak stones do less, so the soil needs more of them, and ${supply < 0.97 ? `only ${Math.round(supply * 100)} of 100 come` : 'the last harvests were weak'}.`);
    W.export = W.export * 0.5 + 0.5 * ex / 5100 * (W.closed ?? 1) * (W.grudge ?? 1);
    // --- Neresol
    for (const c of NER) { const q = P[c]; const h = wet('Neresol'); const f = q.land / 800000 / 2; const need = q.land * 0.14; const hands = Math.min(1, q.land / (800000 * q.f) + 0.1); const left = (232200 * h * (q.burnt ?? 1) * hands + 10000 - 4000 * W.neresol) * q.f / 2 - need; q.harv = h; q.res = Math.min(q.res * 0.985 + left, q.resMax); hunger(c, need, 'Neresol', empty); if (q.burnt) q.burnt = Math.min(1, q.burnt + 0.03); }
    // --- the Mere
    const come = 0.72 * W.export + 0.28 * W.neresol; const danger = (B.crevices + B.Tranelle) / 2700; const arrive = clamp(come * (1.12 - 0.12 * danger), 0.02, 2); let short = 0, all = 0; const hungry = [];
    for (const l of Object.keys(P).filter((n) => P[n].tr)) {
      const q = P[l], h = wet('Tranelle'); const need = people(l) * 0.14; const w = q.vill.reduce((a, v) => a + (v.kind === 'farm village' ? GROW[v.kind] * h : GROW[v.kind] * (0.9 + h * 0.1)) * Math.min(1.12, v.pop / v.full) * (v.new ?? 1), 0) / 2;
      const left = w + (q.fields || 0) * 0.37 * h * (q.newF ?? 1) + q.other0 / 2 * (0.93 + h * 0.07) * (q.pop / q.pop0) + q.import0 / 2 * arrive - need;
      q.harv = h; q.res = Math.min(q.res * 0.98 + left, q.resMax); all += need; if (q.res < 0) short -= q.res; const miss = hunger(l, need, 'the Mere', hungry); if (miss > 0.04 && q.lord) q.st.hope = clamp(q.st.hope - miss * 4, 1, 10);
    }
    W.bread = W.bread * 0.55 + 0.45 * clamp(Math.round(1e9 * (1 / Math.max(0.12, arrive)) ** 0.6) / 1e9 * (1 + 5 * short / all) * (weather.Tranelle < 1 ? 1.25 : weather.Tranelle > 1 ? 0.88 : 1), 0.7, 6);
    // --- what people see
    const lean = []; for (const r of ['Tranelle', 'Varagne', 'Neresol', 'Medrenne']) if (weather[r] <= 0.4) ev(2, 'Less grain', `The ${ha} harvest in ${r} is lost. Most fields give less than half.`, badWhy()); else if (weather[r] < 0.8) lean.push(r);
    if (lean.length) ev(1, 'Less grain', `${list(lean)} ${lean.length > 1 ? 'have' : 'has'} a bad harvest.`, badWhy());
    if (hungry.length >= 4 && ready('mereHunger', 11)) ev(W.firstHunger ? 2 : 3, 'Less grain', `Hunger around the Mere. ${list(hungry.slice(0, 5))}${hungry.length > 5 ? ` and ${about(hungry.length - 5)} more` : ''} ${X.deck('thin', [`have too little bread, and it costs ${W.bread.toFixed(1)} times as much as in 1,041.`, `mix moss into the bread, and the bread costs ${W.bread.toFixed(1)} times as much as in 1,041.`, `eat the seed for the next year. A bread costs ${W.bread.toFixed(1)} times as much as in 1,041.`, `close the inns, because there is nothing to put on the tables. Bread costs ${W.bread.toFixed(1)} times as much as in 1,041.`])}`, W.export < 0.5 ? 'Varagne sends less than half of its grain, because its own fields need stones.' : weather.Tranelle < 1 ? `${cap(word(weather.Tranelle))}, and the stores were already low.` : 'The stores are empty after bad years.'), (W.firstHunger ??= year);
    else for (const l of hungry) if (ready('h' + l, 16)) ev(1, 'Less grain', `${l} has too little bread. People eat water moss and boiled bark.`, P[l].harv < 1 ? `${cap(word(P[l].harv))} on its land.` : 'Too few carts come, and the store is empty.');
    if (empty.length && ready('empty', 24)) { const first = !W.firstEmpty; const v = empty.filter((c) => VAR.includes(c)); if (v.length) W.firstEmpty ??= year; ev(2, 'Less grain', X.deck('stores', [`The grain stores of ${list(empty)} are empty, and people die of hunger.`, `In ${list(empty)}, bakers mix bark and straw into the bread, and then there is no bread.`, `People leave ${list(empty)} on foot, with the last sack, and many do not reach the next town.`, `The bells of ${list(empty)} do not ring for the dead anymore. There are too many of them this winter.`, `${list(empty)} ${empty.length > 1 ? 'eat' : 'eats'} the seed grain, and everybody knows what this means for the next year.`]), v.length && supply < 0.88 ? `The tired fields need stones, and only ${Math.round(clamp(supply, 0, 1) * 100)} of 100 come.` : v.length ? 'A bad harvest on tired soil, and the stores were already low.' : 'Two bad harvests came close together, and the nobles waited for a better price.'); }
  }
  function hunger(c, need, region, out) {
    const q = P[c]; q.hungry = Math.max(0, (q.hungry ?? 0) - 1); if (q.res >= 0) return 0;
    const miss = Math.min(0.6, -q.res / need); q.res = 0; if (miss < 0.03) return miss; q.hungry = 3; const n = q.lord || q.tr ? people(c) : q.land; const die = n * miss * 0.05, go = n * miss * 0.15; W.dead.hunger += die;
    if (q.land) { q.land -= die + go * 0.5; B[region] += go * 0.012; } else { const t = 1 - miss * 0.12; for (const v of q.vill) v.pop *= t; q.pop *= t; B.Tranelle += go * 0.02; }
    W.nocant += go * 0.05; for (const k of ['hope', 'loyalty to their ruler']) q.st[k] = clamp(q.st[k] - 0.5 - miss * 3, 1, 10); if (miss > 0.05) out.push(c); return miss;
  }
  const list = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);

  // --- how people answer
  function answers() {
    for (const c of VAR) {
      const q = P[c], r = q.ruler; if (!q.open && !q.hungry) continue;
      if (!q.rest && p((q.hungry ? 0.12 : 0.03) * r.cleverness / 5)) X.answer(c);
      else if (q.fieldsUp < 1.15 && p(0.04)) { q.fieldsUp += 0.03; ev(1, 'Less grain', `Villages near ${c} cut new ditches and break ground that nobody has worked since the kings.`, 'The old fields give too little.'); }
      if (!q.stopSell && q.hungry && p(0.35)) { q.stopSell = true; if (ready('stop' + c, 25)) ev(ready('stopAll', 40) ? 2 : 1, 'Less grain', `${c} closes its gate for grain. No cart may leave for the crevices.`, `Its own people are hungry. The fighters at the gate turned back ${about(int(20, 90))} carts.`); move(c, 'trust in neighbors', -1); }
      if (q.hungry && q.st['loyalty to their ruler'] < 2.6 && ready('riot' + c, 14) && p(0.4)) {
        const lead = person(c, int(20, 40)); if (!q.elect && p(0.2)) { q.ruler = lead; lead.spouse = person(c, 25); q.st['loyalty to their ruler'] = 7; q.elect = true; ev(2, 'Less grain', `The people of ${c} break open the great hall. The families with the old offices lose the gate, the scales, the water and the grain. ${lead.name}, ${pick(['a carter', 'a miller', 'a brick maker', 'a widow with a bakery', 'a farmer'])}, sits in the hall now, and the houses choose who gets an office.`, 'The families still ate while others starved.'), (W.hall ??= year); }
        else ev(2, 'Less grain', X.deck('crowd', [`A crowd attacks the grain stores of ${c}. The guards kill ${about(int(15, 80))} people, and ${lead.name}, who led them, hangs at the gate for a long day.`, `${lead.name}, a baker of ${c}, opens the grain store with a stolen key. The crowd carries grain for one night, and the guards come in the morning. ${cap(about(int(15, 80)))} people die.`, `The women of ${c} sit down in front of the store and do not stand up. On the fourth day, the guards push, and ${about(int(15, 80))} people die.`, `In ${c}, the guards of the store take off their colors and go in with the crowd. New guards come, and ${lead.name} hangs with nine others.`, `Fire takes a grain store of ${c}. Nobody knows if the crowd lit it or the owner. ${cap(about(int(15, 80)))} people die in the smoke.`]), 'People believed that the store was still full.');
      }
    }
    for (const c of VAR) if (P[c].stopSell && !P[c].hungry && P[c].res > P[c].resMax * 0.5 && p(0.3)) P[c].stopSell = false;
    if (VAR.filter((c) => P[c].hungry || P[c].open).length >= 4 && !W.league && ready('league', 30) && p(0.5)) { W.league = { from: year, by: pick(['Benarve', 'Campouvre', 'Maigel']) }; ev(2, 'Less grain', `Five cities of Varagne make a league in ${W.league.by}. They will buy stones only together, at one price.`, 'Alone, each city pays what the orders ask.'); }
    else if (W.league && year - W.league.from > 1 && p(0.14)) { const b = pick(VAR); ev(2, 'Old quarrels', `The league of ${W.league.by} breaks. ${b} made its own deal for stones at night.`, `${P[b].ruler.name} of ${b} got a lower price, and nobody else did.`); P[b].share += 0.08; for (const c of VAR) if (c !== b) { P[c].share -= 0.01; move(c, 'trust in neighbors', -0.5); } W.league = null; }
    if (W.bread > 2 && W.neresol < 2.2 && p(0.18)) { W.neresol += 0.35; if (ready('ner', 7)) ev(2, 'Danger on a road', `Traders of ${pick(['Zommar', 'Ruvalda', 'Bandur'])} take grain all the way to the Mere. ${cap(about(int(150, 400)))} carts leave Colsass together.`, `Bread costs ${W.bread.toFixed(1)} times as much there as in 1,041, so even this long walk pays. Luctarond counts the toll at Lacaten.`); O.Luctarond.inc *= 1.06; }
    else if (W.bread < 1.3 && W.neresol > 1) W.neresol = Math.max(1, W.neresol - 0.05);
    for (const l of freeLords()) { const q = P[l]; if ((q.hungry || W.bread > 1.8) && p(0.01 * q.ruler.cleverness / 5) && ready('newF' + l, 15) && (q.newF ?? 1) < 2 && q.vill.length > 4) { q.newF = (q.newF ?? 1) + 0.4; for (const v of q.vill) if (v.kind === 'farm village') v.new = Math.min(1.15, (v.new ?? 1) + 0.03); q.st.hope = clamp(q.st.hope + 0.5, 1, 10); ev(2, 'Less grain', X.deck('newland', [`${T(l)} gives free land to each house that digs a new ditch. ${cap(about(int(100, 400)))} houses start.`, `${T(l)} opens the hunting land of the family to the plow. ${cap(about(int(100, 400)))} houses come with their children and one goat less.`.replace(' with their children and one goat less', ' with their children and their tools'), `The mud at the edge of ${l} becomes field: ${about(int(100, 400))} houses put stilts, sand and dead reeds into it for two years.`, `${T(l)} frees every prisoner who takes a hill and keeps it green. ${cap(about(int(100, 400)))} houses stand there in the autumn.`]), 'Grain from the west is too expensive. The first harvest there comes in five years.'); } }
  }

  // --- crevices, hunters, Sorenai
  function crevices() {
    if (M.slaves < 4200 && ready('hunt1', 200)) ev(2, 'Fewer strong stones', `Only ${about(M.slaves)} Sorenai still hang on the ropes in the crevices. Sold farmers and free miners have taken the other places, and they walk past the best stones without seeing them.`, 'The clans hide better, and the hunters come back with fewer people.');
    if (W.price > 1.35 && ready('rush', 35) && p(0.5)) { M.free += 500; ev(2, 'Fewer strong stones', `${cap(about(500))} farmers and younger children of traders go down into the crevices to look for stones.`, `A stone is worth ${W.price.toFixed(1)} times as much as in 1,041.`); }
    if (M.caught < 210 && p(0.05) && ready('hOnd', 9)) { const n = int(30, 110); M.pris += n; const where = pick(['a free village on the steppe', 'a shore village at Mirova', 'two huts of wood cutters at the edge of the great forest', 'a camp of pilgrims']); ev(2, 'Fewer strong stones', `Hunters from Timpoz attack ${where} and take ${about(n)} people to the mines. They are not Sorenai.`, 'The hunters find too few Sorenai, and anybody can find a stone.'); move('Timpoz', 'trust in neighbors', -1); for (const l of ['Narmay', 'Coflens']) if (!P[l].over) anger(l, 'Timpoz', 1.5, 'the hunters who take farmers'); }
    if (p(0.009)) { const n = int(40, 160); M.slaves -= n; const q = person('Sorenai', int(20, 40)); ev(2, 'Fewer strong stones', `${q.name}, a Sorenai slave, leads ${about(n)} others out of a mine at the dark noon. ${p(0.5) ? 'They walk south, and most of them reach the salt.' : 'Hunters find most of them after ten days.'}`, 'In the dark, only people who know the walls can move.'); }
    if (!P.Timpoz.burnt && M.hunters > 0) {
      const push = 0.0013 * (1 + (year - 1041) / 60); if (p(push)) { const q = person('Sorenai', int(28, 50)); W.hero = q; if (p(0.45)) { P.Timpoz.burnt = year; M.hunters = 250; M.caught *= 0.3; P.Timpoz.pop *= 0.5; ev(2, 'Fewer strong stones', `Forty clans of the Sorenai come out of the salt in one night. ${q.name} leads them. They burn the camps of the hunters at Timpoz, open the cages and are gone before dawn.`, 'It was the first time since the slave hunts began that clans gave up their hiding places to fight together.'); anger('Coflens', 'Timpoz', 2, 'the empty land around Timpoz'); } else { W.sorenai -= 350; ev(2, 'Fewer strong stones', `${q.name} asks the clans to attack Timpoz together. Only six come, and the hunters are waiting. ${cap(about(300))} Sorenai die or go to the mines.`, 'Most clans did not want to show where they live.'); } }
    }
    if (P.Timpoz.burnt && M.hunters < 900) M.hunters += 8;
    // melt season
    if (half === 2) { const m = rnd(); if (m < 0.14) { const [a, b] = [pick(clans), pick(clans)]; W.sorenai -= 60; if (a !== b) { if (p(0.6)) ev(m < 0.03 ? 2 : 1, 'Water in the Dry Sea', `The ${a} and the ${b} fight for one well. ${cap(about(int(5, 40)))} people die.`, 'Little meltwater came from the south this year.'); else ev(ready('wander', 12) ? 2 : 1, 'Water in the Dry Sea', `The clan ${a} leaves its home and walks to Mirova. ${pick(['The Malisti', 'The Scannari', 'The people of Piassut', 'The Umiranshi'])} ${pick(['let them stay for work in the reeds', 'drive them away with fire', 'give them one night and no more'])}.`, 'Its tanks were empty after a weak melt season.'); } } }
  }

  // --- orders
  function theOrders() {
    const traffic = clamp(0.35 + 0.35 * W.export + 0.3 * W.stones / 50000, 0.2, 1.6), risk = B.crevices / 1200;
    for (const o of orders()) {
      X.survive(o);
      const zen = (o.n === 'Tessalorn' || o.n === 'Mondorm') && W.zengalz > 0 ? 0.55 : 1; const inc = o.inc0 / 2 * o.inc * traffic * zen * (1.1 - 0.1 * risk) * (W.price > 1 ? 1 + (W.price - 1) * 0.12 : 1);
      o.coins += inc - o.cost * o.knights / 2 - o.foot * 14; o.white += o.neww / 2 * (o.greedy ? 2.5 : 1) * (0.3 + 0.7 * W.strong) * W.stones / 50000; o.knights += clamp(2 - o.knights * 0.0095 + (o.coins > 150000 ? 0.4 : 0), -2, 3);
      if (half === 1 && rnd() < mortal(age(o.leader))) newLeader(o, 'dies');
      if (!o.greedy && ['Severast', 'Luctarond', 'Belisond'].includes(o.n) && p(0.012)) { o.greedy = true; ev(2, 'Stacks of stones', X.deck('greed', [`${o.leader.name}, the leader of ${o.n}, orders that every cart in the crevices is searched for white stones.`, `${o.leader.name} of ${o.n} pays three times the price for each white stone. In the crevices, people begin to hide them, and to sell the ones of others.`, `${o.n} takes the toll in white stones from now on, and in nothing else. ${o.leader.name} counts them alone, at night.`]), `${o.n} has no new sword after 300 years. It believes that it needs more stones.`); }
      if (o.coins < o.cost * o.knights * 0.5 && o.coins > 0 && ready('toll' + o.n, 9)) { const to = pick(X.touch(o)) ?? pick(orders().filter((q) => q !== o)); o.inc *= 1.16; o.knights = Math.round(o.knights * 0.88); to.inc *= 1.02; ev(1, 'Danger on a road', `${o.n} asks a higher toll at ${o.seat} and takes only one new knight at the dark noon. Some caravans go to the road of ${to.n}.`, 'Fewer carts of grain and stones pass, and the cellar is almost empty.'); }
      if (o.coins < 0) {
        const n = o.broke = (o.broke ?? 0) + 1; o.coins = 0;
        if (n === 1) ev(2, 'Orders that want land', `${o.n} cannot feed its knights anymore. ${o.leader.name} ${pick(['sells the silver plates of the hall', 'sends the youngest knights to festivals for money', 'lets the knights fight as guards of traders'])}.`, `Too few caravans pay the toll at ${o.seat}.`);
        o.inc *= 1.1; o.inc0 += 300; o.knights -= 3; if (n > 5 && p(0.10)) ends(o);
      }
      // too rich and too ambitious: foot soldiers
      if (o.coins > 300000 && !o.foot && o.leader.ambition >= 6 && p(0.004) && year > 1046) { o.foot = 500; o.coins -= 40000; ev(2, 'Orders that want land', `${o.n} arms ${about(500)} people who have no affinity. They wear the colors of the order but carry only spears. No order has done this since the last war of the orders.`, `${o.leader.name} is ambitious, and the cellars are full of Astrel.`); for (const q of orders()) if (q !== o) q.st['trust in neighbors'] = clamp(q.st['trust in neighbors'] - 1, 1, 10); W.foot ??= year; }
      if (o.foot && o.coins > 60000 && o.foot < 2500) o.foot += 40;
      if (o.foot && p(0.035 * o.leader.ambition / 6) && ready('grab' + o.n, 18)) grab(o);
      if (o.foot && o.coins < 8000 && p(0.4)) { o.foot = 0; B.crevices += 200; ev(2, 'Orders that want land', X.deck('unpaid', [`${o.n} sends its foot soldiers away without their last pay. Many of them become bandits.`, `The foot soldiers of ${o.n} wait three dark noons for their pay, then they take the bridge that they guard, and the toll.`, `One morning, the camp of the foot soldiers of ${o.n} is empty, and so is the kitchen.`, `${o.n} pays its foot soldiers in old shields. They sell them to the bandits, and go with them.`]), 'The order has no Astrel left.'); }
    }
    // the east strongholds ask questions
    for (const [east, west] of [['Picendre', 'Galbrond'], ['Mondorm', 'Tessalorn']]) { const o = O[west]; if (!o?.alive || O[east] || !(year > 1048)) continue; const push = 0.0006 + (5 - o.st['loyalty to their ruler']) * 0.0006 + (W.zengalz > 1 ? 0.012 : 0); if (p(push)) { const q = person(east, int(28, 44)); const name = pick(['Morvarast', 'Orlavond', 'Talvarun', 'Cerdalorn']); if (O[name]) continue; O[name] = { n: name, seat: east, knights: Math.round(o.knights * 0.35), coins: o.coins * 0.2, inc0: o.inc0 * 0.4, inc: 1, cost: o.cost, white: 200, neww: 2, swords: Math.round(o.swords * 0.3), foot: 0, st: statOf(''), leader: q, alive: true, towns: [] }; O[east] = O[name]; delete O[east]; W['split' + west] = true; o.knights = Math.round(o.knights * 0.65); o.inc0 *= 0.6; o.swords -= O[name].swords; ev(2, 'Orders that want land', `The knights of ${east} close the gate to their own order. ${q.name} breaks the seal of ${west}, keeps ${about(O[name].swords)} living swords and gives the new order the name ${name}.`, `For a hundred years all money of ${east} went to ${o.seat} in the west.`); W[east] = true; } }
    for (const [e] of [['Picendre'], ['Mondorm']]) if (W[e]) O[e] = undefined, delete O[e];
    // the open rivalry of the two richest
    const [S, L] = [O.Severast, O.Luctarond]; if (S?.alive && L?.alive) {
      const x = feud('Severast', 'Luctarond'); if (p(0.02 + (S.foot && L.foot ? 0.05 : 0)) && ready('SL', 4)) { const a = pick([S, L]), b = a === S ? L : S; const d = int(3, 14); x.x = clamp(x.x + 0.4, 0, 10); if (S.foot && L.foot && !W.orderWar && p(0.25)) { orderWar(a, b); } else ev(S.foot || L.foot ? 2 : 1, 'Orders that want land', pick([`A bridge on Orshon burns at night, one day before a caravan of ${a.n} arrives. ${cap(about(d))} guards die.`, `Knights of ${b.n} and ${a.n} fight at a well near Colsass. ${cap(about(d))} people die, and both leaders say that bandits did it.`, `${a.n} pays the inns on Orshon to have no beds for the carts of ${b.n}.`]), 'Both orders want all of Orshon.'); }
      // the dead famous swords
      for (const o of [S, L]) if (!o.shame && p(0.0009 * (11 - o.leader.loyalty) / 5)) { o.shame = year; const q = person(o.seat, int(25, 45)); const hero = o === S ? 'Severo' : 'Galbren'; o.st.fame = 3; o.inc *= 0.88; ev(2, 'Secrets', `The famous sword of ${hero} is dead. ${q.name}, a sword bearer of ${o.n}, says it aloud in the hall of ${o === S ? 'Catrovie' : 'Lacaten'}. ${o.leader.name} does not draw it to prove the opposite.`, `${q.name} lost the choice of the new leader and knew the archive. Now nobody fears ${o.n} as before.`); if (o === L) { const g = feud('Galbrond', 'Luctarond'); g.x = Math.max(g.x - 2, 0); } }
    }
    if (O.Ambrast?.alive && !W.dard && p(0.0025)) { W.dard = year; W.flows++; O.Ambrast.st.fame = 8; O.Ambrast.inc *= 1.5; const q = person('Donselva', int(24, 38)); ev(2, 'Secrets', `A plain old sword of Ambrast calls down lightning in a duel at Donselva. A priest who reads the hilt goes white. It is Dardembra, the sword of Ambra, one of the five Cindeval. ${q.name} carried it for years and did not know.`, `${q.name} fought alone against six robbers, and for the first time went through all five flows.`); for (const o of orders()) if (o.n !== 'Ambrast') o.st['trust in neighbors'] = clamp(o.st['trust in neighbors'] - 1, 1, 10); }
  }
  function newLeader(o, how, why) {
    const old = o.leader; const c = [person(o.seat, int(26, 42)), person(o.seat, int(26, 42))]; const w = c[0].strength + c[0].courage + rnd() * 8 > c[1].strength + c[1].courage + rnd() * 8 ? 0 : 1; const dead = p(0.25);
    o.leader = c[w]; ev(dead && ['Severast', 'Luctarond', 'Belisond'].includes(o.n) && ready('nl', 25) ? 2 : 1, 'Death of a ruler', `${old.name}, the leader of ${o.n}, ${how}, ${age(old)} years old. The sword bearers fight for the place. ${c[w].name} wins, and ${c[1 - w].name} ${dead ? 'dies from the wounds' : 'gives up'}.`, why ?? 'An order chooses its leader by duel.');
  }
  function ends(o) { o.alive = false; const to = orders().sort((a, b) => km(P[a.seat]?.pos ?? D.pos[a.seat], D.pos[o.seat]) - km(P[b.seat]?.pos ?? D.pos[b.seat], D.pos[o.seat]))[0]; to.white += o.white; to.swords += Math.round(o.swords * 0.7); to.knights += Math.round(o.knights * 0.4); ev(3, 'Orders that want land', `${o.n} ends. The last ${about(o.knights).replace('about ', '')} knights put out the fire at ${o.seat}. ${to.n} takes ${about(o.swords * 0.7)} of the living swords and ${about(o.white)} white stones. The rest of the swords ${pick(['walk away on the backs of their knights', 'disappear in the crevices', 'are sold at Fincrev in one night'])}.`, 'It could not pay for bread anymore.'); B.crevices += 30; smell(to); }
  function grab(o) {
    const t = X.closeTown(o, ['Vorbort', 'Vannot', 'Bangald', 'Tarras', 'Rialta', 'Bomola'].filter((c) => !W.free[c]), 1100).find((c) => !o.towns.includes(c)); if (!t) { if (o.st.fame > 5 && p(0.5)) attackLord(o); return; }
    const other = orders().find((q) => q.towns.includes(t)); if (other) other.towns.splice(other.towns.indexOf(t), 1); o.towns.push(t); o.inc *= 1.05; ev(2, 'Orders that want land', `${X.deck('grab', [`Foot soldiers of ${o.n} stand at the gate of ${t} in the morning.`, `${o.n} saves ${t} from bandits, and stays.`, `${o.n} buys all the grain of ${t}, and then the gate.`, `A knight of ${o.n} marries the head of the richest house in ${t}.`, `${o.n} closes the road to ${t} for a winter, until the town sends the key.`])} ${other ? `The people of ${other.n} leave without a fight.` : ''} From now on, the town pays the order for its protection.`, `${o.leader.name} wants the whole road in one hand.`);
    const angry = freeLords().filter((l) => km(P[l].pos, P[t].pos) < 1300 && REACH[l] >= 300).slice(0, 2); for (const l of angry) P[l].hatesOrder = o.n;
  }
  function attackLord(o) {
    const l = X.closeTown(o, freeLords().filter((n) => P[n].hatesOrder === o.n || n === 'Valmor' && o.n === 'Severast' || n === 'Coflens' && o.n === 'Luctarond'), 1000).sort((a, b) => fighters(a) - fighters(b))[0]; if (!l) return; return X.orderTown();
  }
  function orderWar(a, b) { W.orderWar = year;
    const pw = (o) => (o.knights * 8 + o.foot * 1.5) * (0.7 + rnd() * 0.6); const [w, l] = pw(a) > pw(b) ? [a, b] : [b, a]; const n = int(20, 60), sw = int(2, 6); w.knights -= Math.round(n * 0.6); l.knights -= n; l.swords -= sw; w.swords += Math.round(sw / 2); W.dead.war += n * 4; const half2 = Math.round(l.white * (0.25 + rnd() * 0.5)); l.white -= half2; w.white += half2; l.inc *= 0.8; w.inc *= 1.12; l.foot = Math.round(l.foot * 0.4);
    ev(2, 'Orders that want land', `Severast and Luctarond fight in the open, the first battle of two rich orders in 600 years. ${cap(about(n * 1.6))} knights die on the bridges of Orshon. ${w.n} breaks into the cellar of ${l.n} and carries ${about(half2)} white stones home.`, 'Both had soldiers, and both wanted the whole road.'); smell(w);
  }
  // --- the huge beasts. 10 m for each stone, and a beast walks from half of that.
  function smell(o) {
    if (W.beast) return; const near = o.seat === 'Torlamp' ? 90 : o.seat === 'Falsariva' ? 300 : 9999; const stay = 1.21; /* cast magic counts a little more than a stone: gives a beast in 2 to 3 of 100 centuries */ const reach = (o.white + (W.ground?.[o.n] ?? 0) * stay) * 10 / 1000 / 2;
    if (reach >= near) beast('Issurit', o); else if (reach >= 70 && p(0.0002)) beast('Ur', o); // where Ur is, nobody knows: a guess
  }
  function beast(b, o) { W.beast = { b, o: o.n, year, w: Math.round(o.white), g: Math.round(W.ground[o.n] ?? 0) }; X.beastStory(b, o); }

  // --- roads and bandits
  function roads() {
    for (const r of Object.keys(B)) B[r] = Math.max(B0[r] * 0.4, B[r] + (B0[r] - B[r]) * 0.06);
    const roadsHere = [['crevices', ['Secorshon', 'Nova Shon', 'Pashon Shon', 'Sarshon', 'Ducashon', 'Orshon']], ['Tranelle', ['the road from Coflens to Narmay', 'the road from Foscar to Selmarc', 'the road from Valmor to Tendelo']], ['Varagne', ['Grancausse', 'the road from Durrive to Campouvre']], ['Neresol', ['Zengalz', 'the road from Zommar to Bandur']]];
    for (const [r, l] of roadsHere) { const x = B[r] / B0[r]; if (p(0.1 * x)) { const road = pick(l); const n = int(6, 24); W.dead.war += n; ev(x > 1.6 && p(0.4) ? 2 : 1, 'Danger on a road', `Bandits take a caravan of ${int(9, 14)} carts on ${road}. ${cap(about(n))} people die.`, x > 1.3 ? 'More hungry people live from robbery each year.' : 'The guards were one day behind.'); }
      if (x > 1.3 && r !== 'Neresol' && !W['lordOf' + r] && p(0.035)) warlord(r); }
    for (const r of ['Tranelle', 'crevices', 'Varagne']) { const w = W['lordOf' + r]; if (!w) continue; if (rnd() < mortal(age(w.q)) * 1.5) { ev(2, 'Danger on a road', `${w.q.name}, who came from the bandits and ruled ${w.at}, ${pick(['dies in a fight with younger robbers', 'dies in bed, to the surprise of everyone', 'is poisoned at a feast'])}. ${w.f > 1200 ? `${cap(its(w.q))} people keep the place.` : 'The people there go in all directions.'}`, 'The place stood on one person.'); if (w.f <= 1200) W['lordOf' + r] = null; else w.q = person(r === 'Varagne' ? 'Benarve' : 'Narmay', 30); } else { w.f *= 1.012; if (!w.duchy && w.f > 1300 && p(0.05)) { w.duchy = true; ev(2, 'Danger on a road', `${w.q.name} takes the title of a duke. ${cap(about(w.f / 60))} villages near ${w.at} give grain, and no road there is safe without ${its(w.q)} letter.`, 'No order and no lord was strong enough to stop it in time.'); } else if (p(0.05) && !w.duchy) { w.f *= 0.6; ev(2, 'Danger on a road', `Fighters of ${pick(r === 'Tranelle' ? DUKES : r === 'Varagne' ? VAR : ['Belisond', 'Severast', 'Galbrond'])} burn a part of ${w.at}, but ${w.q.name} escapes.`, 'Too many caravans had disappeared.'); } } }
  }
  function warlord(r) { const q = person(r === 'Varagne' ? 'Vauquet' : 'Coflens', int(24, 38)); const at = { crevices: pick(['the ruin Mespont', 'an empty outpost in the crevices']), Tranelle: pick(['an old crater fort in the burned land', 'a ruined tower on the Lorn']), Varagne: pick(['the ruin Vensenc', 'the ruin Tarras']) }[r]; W['lordOf' + r] = { q, at, f: 500 + rnd() * 700 }; ev(2, 'Danger on a road', `${q.name}, once ${pick(['a farmer', 'a hired fighter', 'a carter', 'a miner', 'a court knight'])}, brings five groups of bandits together and takes ${at}.`, 'Hunger and wars made many people leave their houses.'); }

  // --- chance alone: the ground and sickness
  function ground() {
    if (half === 1 && p(0.1)) { const c = pick(NER); P[c].land -= 250; W.dead.ground += 150; ev(1, 'The ground', `Lava covers a village near ${c}. ${p(0.5) ? 'Its partner village opens the doors.' : 'Its partner village keeps the doors closed, and people die in the ash.'}`, 'A volcano erupts. This is chance.'); }
    if (half === 1 && p(0.15)) { W.zengalz = Math.max(W.zengalz, 1); ev(1, 'The ground', `An earthquake closes the road Zengalz for ${int(3, 9)} months.`, 'The ground moves. This is chance.'); }
    if (W.zengalz > 0) W.zengalz--;
    if (!W.domurdom && year > 1050 && half === 1 && p(0.1)) { W.domurdom = year; W.zengalz = 8; const c = pick(['Bandur', 'Zommar', 'Galzot']); const v = int(18, 45); for (const x of ['Bandur', 'Zommar', 'Galzot']) { P[x].burnt = 0.8; P[x].land *= 0.94; } P[c].pop *= 0.85; W.dead.ground += v * 140; W.nocant += 300; ev(v > 34 ? 3 : 2, 'The ground', `The ground of Neresol shakes in a slow beat for eleven days. Three volcanoes answer. Lava and slides cover ${about(v)} villages, and a part of ${c} falls. The road Zengalz is gone for years.`, 'Domurdom woke up and walked to a different volcano. People think that it was an earthquake.'); P[c].quake = true; B.Neresol += 700; }
  }

  // --- wood and the groves
  function wood() {
    W.wood += 0.01 + (W.wars > 10 ? 0.003 : 0); if (p(0.05 + W.wood * 0.03) && ready('wood', 3)) { const t = pick(['Lirost', 'Boccalt', 'Tagnova']), g = pick(t === 'Lirost' ? ['Tornasel'] : ['Pluvisem', 'Umbraprim', 'Fermafoi'].filter((n) => n !== W.grove)); if (g === W.grove) return; const n = int(3, 26); ev(n > 18 ? 2 : 1, 'Wood', pick([`People of the grove ${g} kill ${about(n)} wood cutters from ${t}. They hang the axes in the trees at the edge of the forest.`, `Cutters from ${t} fell trees one hour from ${g}. In the night, all their rafts burn.`]), 'The stilts of the Mere rot, and the good trees at the edge are gone.'); feud('Tornasel', 'Lirost').x += 0.3; if (W.wood > 0.8 && p(0.03) && !W.grove) { W.grove = g; W.olmiri -= 900; ev(2, 'Wood', `The grove ${g} is gone. Hired fighters of ${t} burn a way to the sacred tree and cut it down for beams. The people walk deeper into the forest, and nobody speaks to an Ondavan again.`, `A beam costs ${int(3, 5)} times as much as in 1,041, and the fighters were hungry.`); } }
    if (p(0.012) && ready('roots', 25)) { ev(2, 'Wood', 'The last dead roots west of the Mere are burned. The smiths of Ferrun buy charcoal from fresh wood now, and their steel becomes softer.', 'The war of Ferrun and Foscar was for these roots.'); anger('Ferrun', 'Foscar', -2); P.Ferrun.coins *= 0.8; }
    if (p(0.02)) { const c = pick(ISLANDS.concat('Bomola', 'Bostre')); const n = int(10, 60); ev(1, 'Wood', `A row of stilt houses in ${c} falls into the mud at low tide. ${cap(about(n))} people die.`, 'Borers ate the stilts, and new beams are expensive.'); }
  }

  // --- secrets
  function secrets() {
    if (!W.umbra && year > 1050 && p(0.004)) { W.umbra = year; if (p(0.5)) { W.secret = { year, who: 'Olmiri' }; const q = person('Olmiri', int(20, 32)); ev(2, 'No new sword', `The old tree of Umbraprim dies. In its last night, the Tassur close its wood around a white stone. ${q.name} carries the first new living sword in 3,600 years.`, 'The tree died of old age, so nobody had to kill one. The grove wants to defend itself against the cutters.'); } else ev(2, 'No new sword', 'The old tree of Umbraprim dies. The Tassur sing for a long day and let it fall. No sword is made.', 'The oldest Tassur said that one sword would call a hundred thieves.'); }
    if (!W.secret && p(0.0009)) { const o = pick(orders()); W.secret = { year, who: o.n }; const q = person('Olmiri', int(17, 24)); ev(2, 'No new sword', `${q.name}, an apprentice of the Tassur, runs away to ${pick(['Tagnova', 'Fermafoi'])} for love and tells how a living sword is made. A trader sells the story to ${o.n}.`, 'One young person heard it as a warning, and did not want to stay a druid.'); W.druidHunt = 0; }
    if (W.secret && !W.newSword) { if (W.secret.who === 'Olmiri') { if (p(0.05)) { const o = pick(orders()); W.secret.who = o.n; ev(2, 'No new sword', `A knight of ${o.n} fights a cutter's guard at the forest edge and sees an Olmiri with a living sword. After 300 years, the order knows whom to ask.`, 'The sword was drawn one time too many.'); } } else if (p(0.12) && ready('druid', 2)) { const o = W.secret.who; ev(2, 'No new sword', `Hunters paid by ${o} take ${about(int(1, 3))} Tassur from a grove. ${p(0.5) ? 'They starve and say nothing.' : 'The groves close all paths to the towns.'}`, 'Only a Tassur can make living wood close around a stone.'); W.druidHunt++; if (W.druidHunt >= 2 && p(0.3)) { W.newSword = year; if (O[o]) { O[o].swords++; O[o].st.fame = 10; } ev(2, 'No new sword', `${o} has a new living sword, the first since the wizards. It cost one sacred tree, one white stone and ${about(int(20, 90))} dead. Every other order sends people to the forest.`, 'One Tassur made it to save the children of the grove.'); } } }
    if (p(0.004)) { const q = person(pick(['Severast', 'Narmay', 'Foscar']), int(22, 36)); ev(2, 'Secrets', `${q.name} goes into the Dry Sea to find the lost sword of Nagaro. ${pick(['Nobody sees the group again.', `${cap(it(q))} comes back alone after a year and does not speak about it.`, 'The group follows a lake that is not there, and two people return.'])}`, 'Brangelnar lies in the Mirage. Nobody knows that the Mirage is a beast.'); }
  }

  // --- old quarrels outside the wars of the lords
  function feuds() {
    const flare = {
      'Solvano|Ridouce': [['Hired fighters of Solvano burn two inns near Ridouce. The people of Ridouce catch nine of them.', 1], ['Ridouce pulls up the bridge and lets the fighters of Solvano stand in the rain for ten days.', 1]],
      'Campouvre|Maigel': [['Settlers of Campouvre and Maigel burn the huts of each other at Tarras.', 1], ['Maigel sends 200 armed settlers to Tarras. They sow with a spear next to them.', 1]],
      'Permol|Vauquet': [['The fighters of Permol in Vensenc double the toll. A group from Vauquet tries to throw them out and does not come back.', 1]],
      'Benarve|Luscet': [['Robbers from Mespont take six carts of Benarve and let two of Luscet pass. Benarve hangs a trader of Luscet.', 1]],
      'Grassaut|Bandits of the crevices': [['The people of Grassaut come home after the flood and must fight for their own houses.', 1]],
      'Villages near Durrive|Their mill families': [['A village near Durrive breaks the mill and kills the family that owns it.', 1], ['Three villages near Durrive carry their grain past the mill and grind it by hand.', 1]],
      'Mill families|The next mill on the same river': [['In a dry month, people break a dam at night. The guards were waiting.', 1]],
      'Noble families of all seven cities|The villages next to their land': [['Villagers near ZCITY pull out forty border stones and throw them into the river. Armed farm hands kill five of them.', 1]],
      'Ruvalda|Zommar': [['People from Ruvalda fill a ditch of Zommar at night. Zommar hangs two.', 1]],
      'Mezzau|Girest': [['Mezzau and Girest fight a small war for the slopes between them. The long lakes shrank to mud this year.', 2]],
      'Villages at the lava|Their partner villages': [['A family kills three people of the partner village that closed its doors at the last eruption.', 1]],
      'Bangald|Tessalorn': [['Knights of Tessalorn and people of Bangald fight at a bridge on Zengalz, because both want the toll.', 1]],
      'Gadolz|Attenport': [['People of Attenport attack the salt carts of Gadolz.', 1]],
      'Cadorle|Attenport': [['Dead animals lie in the wells of the low pass again. Attenport knows who did it.', 1]],
      'Solnar|Brandig': [['The Solnar and the Brandig meet on the wide field at sowing time. Seven people stay there.', 1]],
      'Petroz|Solnar': [['The Solnar catch the logs of the Petroz again. The Petroz cut the ropes of their ice bridge.', 1]],
      'Orsar|Fierpel': [['The clan Orsar comes down in the snow and empties the stores of three farms near Fierpel.', 1]],
      'Crizev|Farmers from Solvano': [['The Crizev burn the houses of new farmers from Solvano before the winter.', 1]],
      'Sevin|Cadorle': [['The Sevin and the miners of Cadorle fight in the dark, deep in Nienfer.', 1]],
      'Scannari|Malisti': [['The Malisti come over the water at the reed harvest. The Scannari burn four of their rafts.', 1]],
      'Umiranshi|Malisti': [['The Malisti attack the wells of Modorumi at night. The Umiranshi stop them with salt in the eyes.', 1]],
      'Lumera|Madrel': [['Fishing families of Lumera and Madrel fight with hooks above the deep water. Six people drown.', 1]],
      'Angareshi|Isulenshi': [['The Angareshi take down the mist nets of the Isulenshi on Anganato.', 1]],
      'Belisond|Luctarond': [['Three caravans of Belisond turn onto Ladrashon and pay Luctarond. At night, somebody cuts the ropes of the bridge.', 1]],
      'Vorbort|Luctarond': [['Knights of Luctarond search the store houses of Vorbort and take 40 carts. The town throws stones at them.', 1]],
      'Senzasa|Narmay, Coflens': [['The Senzasa stop the rafts of Narmay on the Vell and take their old pay in grain.', 1]],
      'Fishing families|Lords of the coast': [['Fishing families cut the ropes of the toll barrier at Bostre in the fog.', 1]],
    };
    const ending = {
      'Solvano|Ridouce': [`Solvano takes Ridouce after a winter without grain. The toll of three roads goes to Solvano now.`, 2, 'Ridouce was hungry, and Solvano had the bigger store.', () => { P.Ridouce.under = 'Solvano'; P.Solvano.coins += 50000; P.Solvano.big = (P.Solvano.big ?? 0) + 1; }],
      'Campouvre|Maigel': [`The settlers at Tarras stop waiting for their cities. They elect their own speaker, and Tarras is a town again, after 1,600 years.`, 2, 'People who had fought each other had married each other by then.'],
      'Permol|Vauquet': [`Vauquet and Solvano attack Vensenc together and hang the captain of Permol from the gate of the old kings.`, 2, 'The toll had stopped half of all caravans.'],
      'Benarve|Luscet': [`Benarve sends 600 fighters to Mespont. In the ruin they find letters from Luscet, with the price for each cart.`, 2, 'Benarve had lost more than a hundred carts there.', () => { move('Luscet', 'trust in neighbors', -2); }],
      'Villages near Durrive|Their mill families': [`Eleven villages near Durrive build one mill together. No family owns it.`, 2, 'The old mill families are dead or afraid.', () => { P.Durrive.fieldsUp += 0.05; P.Durrive.st['loyalty to their ruler'] += 2; }],
      'Mezzau|Girest': [`Mezzau and Girest cut a ditch between the old craters and the long lakes. Each city guards one end.`, 2, 'After three dry years, both understood that one of them would die.'],
      'Ruvalda|Zommar': [`The people of Ruvalda break the great ditch of Zommar in ten places, and the whole harvest of Zommar dries.`, 2, 'No judge in either city would hear the other side.', () => { P.Zommar.res *= 0.3; }],
      'Solnar|Brandig': [`A Solnar and a Brandig marry on the wide field and sleep there without weapons. Both clans sow it together.`, 2, 'Each clan had lost too many people in one winter.'],
      'Lumera|Madrel': [`The oldest women of Lumera and Madrel divide the deep water with a rope of white floats.`, 2, 'Both sides had lost a raft in one storm and saved the people of the other.'],
      'Bangald|Tessalorn': [`Bangald closes Zengalz with stones until Tessalorn pays half of the toll. After four months, the order pays.`, 2, 'The order was too poor to wait longer.'],
      'Crizev|Farmers from Solvano': [`The Crizev let forty farmer families stay, for a part of each harvest.`, 2, 'The clan was hungry too.'],
      'Orsar|Fierpel': [`Fierpel opens a store for the hungry winter, and the Orsar guard the town for it. The paid bandits leave.`, 2, 'The bandits had cost more than the raids.'],
    };
    for (const q of F) {
      if (!q.on || (q.against === 'Ridouce' && (P.Ridouce.under || P.Solvano.realm))) continue; const key = `${q.who}|${q.against}`; const push = W.bread > 1.6 || weather.Varagne < 1 ? 1.3 : 1; if (!p(q.x / 10 * 0.04 * push)) continue; W.dead.war += q.dead;
      if (flare[key]) { const [t, tier] = pick(flare[key]); ev(ready('f' + key, 40) ? tier : 1, 'Old quarrels', t.replace('ZCITY', pick(NER)), causeOf(q)); }
      q.x = clamp(q.x + (rnd() - 0.47) * 1.4, 1, 10);
      if (ending[key] && year > 1050 && p(0.09)) { const [t, tier, why, then] = ending[key]; ev(tier, 'Old quarrels', t, why); then?.(); q.on = false; }
    }
  }
  const causeOf = (q) => ({ Solvano: 'Three roads meet at Ridouce, and Solvano wants the toll.', Campouvre: 'The salted fields of Tarras are good again.', Permol: 'Permol holds the old road of the kings.', Benarve: 'Benarve says that Luscet pays the robbers.', Lumera: 'Both islands say that their dead lie there.', Orsar: 'The winter was hungry.', Sevin: 'The clan dug in Nienfer first.', Solnar: 'Each clan says that its first family took the field.' }[q.who] ?? 'An old quarrel of today.');

  // --- elections in Neresol
  function elections() {
    if (half !== 1) return;
    for (const c of NER) {
      const q = P[c]; if (q.realm || q.under) continue; if (year < q.vote || (year - q.vote) % 5) continue; const before = q.noble; const mood = q.st['loyalty to their ruler'] + q.st.hope; const shock = q.quake || q.hungry; q.quake = false; const old = q.ruler;
      const again = !shock && mood > 9 && age(old) < 56 && p(0.4); if (!again) { q.ruler = person(c, int(28, 52)); q.noble = p(shock ? 0.25 : before ? 0.6 : 0.45); } const kill = p(0.018); const price = pick(['a new roof', 'a paid debt', 'a lower rent', 'a good marriage', 'two carts of grain']);
      if (kill) { const v = person(c, int(26, 45)); ev(2, 'Old quarrels', `Before the election in ${c}, ${v.name}, who wanted to be mayor, is found dead ${pick(['in the oil press', 'under the bridge', 'in a grain store', 'in the bath'])}. ${q.ruler.name} wins.`, 'Two families bid against each other, and one had no money left.'); move(c, 'loyalty to their ruler', -1); }
      else if (q.noble !== before) ev(shock ? 2 : 1, 'Death of a ruler', `${c} votes. ${q.ruler.name}, ${q.noble ? 'from a noble family' : 'a bourgeois'}, takes the place of the ${before ? 'nobles' : 'bourgeois'} as mayor. A vote cost ${price} this time.`, shock ? 'People remember who kept the stores closed.' : 'The other side paid more.');
      else if (again && age(q.ruler) > 50) ev(1, 'Death of a ruler', again ? `${c} keeps ${q.ruler.name} as mayor for five more years.` : `${c} votes. ${q.ruler.name} becomes mayor.`, 'An election every five years.');
      if (shock && !q.villagersVote && p(0.18)) { q.villagersVote = true; ev(2, 'Old quarrels', `The villages around ${c} may vote for the mayor from now on.`, 'They closed the ditches until the city said yes.'); }
    }
  }

  // --- the lords, their families and their wars
  function lords() {
    for (const l of [...LORDS, ...Object.keys(FAMILY), ...VAR]) {
      const q = P[l]; if (q.over || q.free || !q.ruler) continue; const r = q.ruler; const who = T(l);
      if (q.weak > 0) q.weak--; if (q.tired > 0) q.tired--; q.coins += (q.coins0 - q.coins) * 0.045; q.levy = Math.min(1, q.levy + 0.004);
      for (const k of STATS) if (q.st.start) q.st[k] += ((k === 'loyalty to their ruler' || k === 'hope' ? 5 : q.st.start[k]) - q.st[k]) * 0.025;
      // family life, once each year
      if (half === 1) {
        for (const k of [...r.kids, ...r.sibs]) if (k.alive && rnd() < mortal(age(k))) { k.alive = false; if (k === r.kids[0] && q.lord && age(k) > 12) ev(1, 'Death of a ruler', `${k.name}, the heir of ${l}, ${pick(['falls from a horse of rock', 'dies of a fever', 'drowns in the tide', 'does not come back from a hunt'])}, ${age(k)} years old.`.replace('falls from a horse of rock', 'falls from the crater wall'), 'Nobody is protected.'); }
        r.kids = r.kids.filter((k) => k.alive); r.sibs = r.sibs.filter((k) => k.alive); if (r.spouse && rnd() < mortal(age(r.spouse))) { r.widow = r.spouse.name; r.spouse = null; }
        if (!r.spouse && age(r) >= 18 && age(r) < 50 && p(0.5)) wedding(l);
        if (r.spouse && r.w !== r.spouse.w && age(r.w ? r : r.spouse) < 41 && r.kids.length < 6 && p(0.36)) r.kids.push(person(l, 0, [r, r.spouse]));
        if (q.regent && age(r) >= 18) { if (q.usurp && p(0.6)) { r.alive = false; const g = q.regent; ev(2, 'Death of a ruler', `${r.name} of ${l} should rule from today, on ${its(r)} 18th birthday. ${g.name}, who ruled for ${him(r)}, does not open the door. ${r.name} disappears.`, `${g.name} is ambitious, and has had the seat for years.`); g.kids = []; g.sibs = []; g.place = l; q.ruler = g; q.st['loyalty to their ruler'] = 2.5; q.usurp = false; } q.regent = null; q.weak = 0; }
        if (!q.realm && rnd() < mortal(age(r))) { dies(l, age(r) < 40 ? pick(['dies of a fever', 'dies after a fall', 'dies of a small wound that turned black']) : pick(['dies in bed', 'dies in the cold of the second night', 'dies at the table']), age(r) > 44 ? 'People seldom live longer than 45 or 50 years.' : 'This is chance.'); continue; }
        acts(l);
      }
    }
    exiles(); revolts(); wars();
  }
  function wedding(l) {
    const r = P[l].ruler; const foes = Q.filter((x) => (x.a === l || x.b === l) && x.x >= 3).map((x) => (x.a === l ? x.b : x.a)).filter((o) => freeLords().includes(o)); const other = P[l].lord && foes.length && p(0.22) ? pick(foes) : null;
    if (other) { const k = P[other].ruler.kids.find((c) => c.alive && age(c) >= 18 && !c.spouse && c.w !== r.w); if (k) { r.spouse = k; k.spouse = r; P[other].ruler.kids = P[other].ruler.kids.filter((c) => c !== k); const x = quarrel(l, other); x.x = clamp(x.x - 3, 0, 10); x.truce = Math.max(x.truce, 24); ev(2, 'Old quarrels', `${T(l)} marries ${k.name}, a ${child(k)} of ${T(other)}. ${pick(['At the feast, all weapons lie in one cart outside.', 'The two families sit on two sides of the hall and do not speak.', 'The dance ends before midnight, and all guests leave with their guards.'])}`, `${r.widow ? `${r.widow}, who was married to ${r.name}, is dead. ` : ''}Both sides want to end the quarrel about ${x.why ?? "the border"}.`); return; } }
    r.spouse = person(l, clamp(age(r) + int(-6, 5), 18, 45), [], mate(r)); const c = r.spouse.cleverness; if (P[l].lord && r.loyalty <= 3 && p(0.15)) ev(1, 'Old quarrels', `${T(l)} marries ${r.spouse.name}, ${pick(['a raft builder', 'the widow of an enemy', 'a fighter from Mirova', 'a farmer\'s child'])}, against the wish of the family.`, 'It was love, and nobody could stop it.');
  }
  function acts(l) {
    if (P[l].realm) return; const q = P[l], r = q.ruler, big = q.lord && REACH[l] >= 300; const heir = r.kids[0];
    if (heir && age(heir) >= 25 && heir.ambition >= 8 && heir.loyalty <= 3 && p(0.09)) { if (p(0.55)) { heir.killer = true; dies(l, `is poisoned by ${its(r)} own ${child(heir)}`, `${heir.name} was tired of waiting. Only the cook knows it.`, 'Secrets'); } else { r.kids.shift(); q.exiles = [...(q.exiles ?? []), { q: heir, from: year, why: `${it(heir)} tried to kill ${r.name}` }]; ev(2, 'Secrets', `${heir.name}, the heir of ${l}, puts poison into the cup of ${T(l)}. A dog drinks it first. ${heir.name} flees in the night.`.replace('A dog drinks it first.', 'A servant drinks it first.'), `${cap(it(heir))} is ambitious and did not want to wait.`); } return; }
    if (big && r.cleverness >= 7 && q.coins > q.coins0 * 0.8 && ready('build' + l, 18) && p(0.35)) { const b = pick([['a stone bridge', 'welcome to strangers'], ['a second wall', 'defense'], ['three mills on one river', 'hope'], ['a store house for two bad harvests', 'hope']]); q.coins *= 0.6; move(l, b[1], 2); if (b[0].includes('store')) q.resMax *= 1.35; ev(1, 'Less grain', `${T(l)} builds ${b[0]}.`, b[1] === 'defense' ? 'The last war came too close.' : 'The town had money and a clever ruler.'); }
    if (age(r) > 48 && r.loyalty >= 7 && heir && age(heir) >= 18 && p(0.06)) { r.alive = true; const was = T(l); heir.sibs = r.kids.slice(1); q.ruler = heir; ev(DUKES.includes(l) ? 2 : 1, 'Death of a ruler', `${was} gives the seat to ${heir.name} and walks away to see the giant. ${cap(it(r))} takes only a stick and a hat.`, 'Many people make this walk at the end of their life, to become clean.'); }
    if (r.courage >= 9 && r.ambition >= 7 && p(0.012)) dies(l, 'goes into the ash waste with forty knights to kill a huge beast and does not come back', `${cap(it(r))} wanted to be the sixth name after the Cindeval.`, 'Death of a ruler');
    if (q.lord && r.loyalty <= 3 && r.ambition >= 7 && p(0.03)) { const x = Q.find((y) => (y.a === l || y.b === l) && y.truce > 0); if (x) { x.truce = 0; x.x = clamp(x.x + 3, 0, 10); const o = x.a === l ? x.b : x.a; move(l, 'trust in neighbors', -2); ev(2, 'Old quarrels', `${T(l)} breaks the peace with ${o} and says that the letter was false.`, `${r.name} never keeps a promise for long.`); } }
    // insult at Selmarc
    if (big && p(0.012)) { const o = pick(freeLords().filter((n) => n !== l && REACH[n] >= 300)); const R = P[o]?.ruler; if (R && age(R) >= 18 && age(r) >= 18) { if (r.courage + R.courage > 13) { const [w, d] = r.strength + rnd() * 5 > R.strength + rnd() * 5 ? [l, o] : [o, l]; anger(l, o, 4, `the duel at Selmarc`); dies(d, `is killed in a duel by ${T(w)}, on the steps of the law court of Selmarc`, `An insult at the meeting of the lords. Both were too brave to go home.`, 'Old quarrels'); } else { anger(l, o, 2, 'the insult at Selmarc'); ev(1, 'Old quarrels', `At the meeting in Selmarc, ${T(l)} pours wine on the map of ${T(o)}.`.replace('wine', 'oil'), 'They had to sit at one table for ten days.'); } } }
  }
  function exiles() {
    for (const l of LORDS) { const q = P[l]; for (const x of q.exiles ?? []) { if (!x.q.alive || x.q === q.ruler || q.realm || q.bound > year) continue; if (rnd() < mortal(age(x.q)) / 2) { x.q.alive = false; continue; } const free = q.over || q.free; if (year - x.from < 4 || age(x.q) < 20 || !p(0.018 * (x.q.ambition + x.q.courage) / 10)) continue; const comp = Object.entries(C).filter(([, c]) => c.f > 200)[0]?.[0] ?? 'Scannari'; const good = rnd() < (q.st['loyalty to their ruler'] < 4 || free ? 0.4 : 0.12); x.q.alive = good;
      if (good) { const old = q.over ? `the knights of ${q.over}` : q.free ? `the soldiers of ${q.free}` : T(l); if (q.over) { const w = P[q.over]; for (const v of [...w.vill]) if (v.sworn === l || v.first === l) { w.vill.splice(w.vill.indexOf(v), 1); q.vill.push(v); } anger(q.over, l, 5, `the lost town of ${l}`); } if (q.free && O[q.free]) O[q.free].towns = O[q.free].towns.filter((t) => t !== l); if (!q.over && !q.free) q.ruler.alive = false; q.over = null; q.free = null; q.ruler = x.q; x.q.place = l; q.st['loyalty to their ruler'] = 7; q.weak = 2; q.exiles = q.exiles.filter((y) => y !== x); ev(2, 'Old quarrels', `${x.q.name} comes back to ${l} after ${year - x.from} years, with ${about(C[comp]?.f ?? 400)} fighters of the ${comp}. The people open a gate at night, and ${old} ${free ? 'leave' : 'dies in the castle'}. ${x.q.name} takes the seat.`, `${cap(x.why)}.`); }
      else ev(2, 'Old quarrels', `${x.q.name} comes back to ${l} with fighters from Mirova after ${year - x.from} years, and dies before the gate.`, `${cap(x.why)}. Nobody opened.`); break; } }
  }
  function revolts() {
    for (const l of freeLords().filter(calm)) { const q = P[l]; const low = 6.6 - q.st.hope - q.st['loyalty to their ruler'] + (q.hungry ? 0.4 : 0); if (low < 0 || (!q.hungry && !q.tired) || !p(0.03 + low * 0.02) || !ready('rev' + l, 12)) continue; const f = person(l, int(20, 42)); const job = pick(['a farmer', 'a raft puller', 'a smith', 'a digger of wells', 'a former soldier', 'a miller']); const win = p(0.17 + (q.weak > 0 ? 0.15 : 0));
      if (!win) { const n = fighters(l) * 0.05; W.dead.war += n; q.st['loyalty to their ruler'] = 4; ev(DUKES.includes(l) && ready('revD', 12) ? 2 : 1, 'Less grain', `${f.name}, ${job}, leads ${about(n * 8)} people against ${T(l)}. ${p(0.5) ? X.deck('wet', ['The court knights meet them on a wet field, and it is over before the rain.', 'The court knights break them at the first mill. The dead lie there until somebody dares to fetch them.', 'They have sticks and a drum. The court knights have neither, and win.', 'The court knights wait at the ford. In the evening, the houses count who is missing.']) : `${T(l)} opens the store, waits until they go home, and then takes ${f.name}.`}`, pick(['They were hungry, and the lord still took ten tons from each village.', 'Two sons of each house were dead after the last war.', 'The lord sold their neighbors to a slave caravan.', 'The store was half full, and the gate stayed closed.'])); }
      else if (p(0.15) && REACH[l] <= 300) { q.free = 'houses'; const was = T(l); q.exiles = [...(q.exiles ?? []), { q: q.ruler, from: year, why: `the houses of ${l} threw the family out` }]; ev(2, 'Less grain', `${l} has no lord anymore. ${f.name}, ${job}, and ${about(fighters(l) * 0.6)} people walk into the castle. ${was} leaves through the kitchen. All houses decide together now, and they call no new lord.`, 'Hunger, dead farmers, and nobody left who would fight for the family.'); q.st.hope = 7; for (const o of freeLords()) if (km(P[o].pos, q.pos) < 1000) P[o].st['loyalty to their ruler'] = clamp(P[o].st['loyalty to their ruler'] - 0.7, 1, 10); }
      else { ev(ready('rev2', 10) ? 2 : 1, 'Less grain', `${f.name}, ${job}, and ${about(fighters(l) * 0.5)} people stand in the castle yard of ${l}. ${T(l)} gives up half of the grain that the villages owe.`, 'The court knights did not want to fight against their own fields.'); q.st['loyalty to their ruler'] = 6; q.st.hope = 5.5; q.coins *= 0.7; }
    }
    for (const l of LORDS) if (P[l].over && year - P[l].taken > 3 && !(P[l].bound > year) && !P[P[l].over]?.realm) { const o = P[l].over; const w = P[o]; if ((w.tired > 1 || w.weak > 0 || w.st['loyalty to their ruler'] < 3.5) && p(0.05)) { P[l].over = null; const heir = P[l].exiles?.find((x) => x.q.alive)?.q ?? family(l, 30); P[l].ruler = heir; heir.alive = true; heir.place = l; for (const v of [...w.vill]) if (v.sworn === l) { w.vill.splice(w.vill.indexOf(v), 1); P[l].vill.push(v); } anger(o, l, 4, `the revolt of ${l}`); ev(2, 'More war at the Mere', `${l} throws out the knights of ${o}. ${heir.name} of the old family takes the seat.`, `${o} is ${w.weak > 0 ? 'without a strong ruler' : 'tired from its other wars'}.`); } }
    for (const l of LORDS) if (P[l].free === 'houses' && !(P[l].bound > year) && p(0.03)) { const n = freeLords().filter((o) => km(P[o].pos, P[l].pos) < 1000 && fighters(o) > 1500 && P[o].ruler.ambition >= 6)[0]; if (n) { P[l].free = null; P[l].over = n; P[l].taken = year; ev(2, 'More war at the Mere', `${T(n)} takes ${l}, the town without a lord. The houses fight for three days.`, 'A town without a lord was a bad example for the farmers.'); } }
  }
  function wars() {
    let n = 0; for (const x of [...Q].map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])) {
      if (x.truce > 0) { x.truce--; if (x.truce === 0) x.x = clamp(x.x + 1, 0, 10); continue; } const live = freeLords(); if (!live.includes(x.a) || !live.includes(x.b) || !calm(x.a) || !calm(x.b)) continue; const [a, b] = [x.a, x.b];
      const want = (l, o) => { const q = P[l]; if (q.tired > 0 || q.weak > 6) return 0; const store = q.res / (people(l) * 0.28); if (store < 0.004) return 0; return (1 - (q.gap ?? 0)) * (1 - (q.gap ?? 0)) * (0.5 + q.ruler.ambition / 10) * (P[o].weak > 0 ? 1.6 : 1) * (fighters(l) > fighters(o) * 0.75 ? 1 : 0.35) * (0.6 + 0.4 * W.bread) * (q.hungry ? 1.3 : 1); };
      const [wa, wb] = [want(a, b), want(b, a)]; const at = wa * (0.6 + rnd()) > wb * (0.6 + rnd()) ? a : b; const far = km(P[a].pos, P[b].pos) > 1600 ? 0.3 : 1; const chance = Math.round(1e9 * Math.max(0, x.x - 3) ** 1.5) / 1e9 * 0.0085 * Math.max(wa, wb) * far;
      const allied = P[a].league && (P[a].league === P[b].league || P[a].league.cap === b) || P[b].league?.cap === a; if (n < 3 && !allied && PROTECT[a] !== b && PROTECT[b] !== a && p(chance)) { n++; war(at, at === a ? b : a, x); } else if (x.x > 0) x.x = clamp(x.x - 0.015, 0, 10);
    }
    // the peace of Selmarc
    if (half === 1) { const c = Q.filter((x) => x.wars >= 2 && x.truce === 0 && x.x > 4); for (const x of c) { if (!freeLords().includes(x.a) || !freeLords().includes(x.b)) continue; const wise = P[x.a].ruler.cleverness + P[x.b].ruler.cleverness + P[x.a].ruler.loyalty; if (p(0.012 * wise / 5 + (P[x.a].hungry && P[x.b].hungry ? 0.05 : 0))) { const y = int(5, 16); x.truce = y * 2; x.x -= 2; x.wars = 0; ev(ready('selm', 18) ? 2 : 1, 'Old quarrels', `At the law court of Selmarc, ${T(x.a)} and ${T(x.b)} swear ${y} years of peace.`, `${cap(about(W.dead.war / 1000) === 'no' ? 'many' : 'Too many')} farmers are dead, and the fields between them are empty.`); } } }
  }
  function nocant() { if (W.nocant > 4000 && ready('nocant', 200)) ev(2, 'Less grain', `Nocant is larger than Valmor now. ${cap(about(W.nocant))} people live under the walls of the knights.`, 'Farmers fled there from hunger and wars, because they owe no service there.'); W.nocant *= 1.003; }
  function grow() { for (const q of Object.values(P)) { if (q.gap) q.gap *= 0.966; const g = 1.0005; q.pop *= g; if (q.land) q.land *= q.land < (q.land0 ?? 800000 * q.f) * 0.97 ? 1.002 : 1.0005; for (const v of q.vill) v.pop = Math.min(560, v.pop * (v.pop < 470 ? 1.004 : g)); if (q.pop < q.pop0 * 0.95) q.pop *= 1.004; } }

  // ==================== the tools for the other stories ====================
  function freeSeat(l, from) { const w = P[from]; P[l].over = null; const heir = P[l].exiles?.find((x) => x.q.alive)?.q ?? family(l, 30); P[l].ruler = heir; heir.alive = true; heir.place = l; for (const v of [...w.vill]) if (v.sworn === l) { w.vill.splice(w.vill.indexOf(v), 1); P[l].vill.push(v); } anger(from, l, 3, `the years under ${from}`); }
  function backToLord(l) { P[l].free = null; const x = P[l].exiles?.find((y) => y.q.alive); P[l].ruler = x?.q ?? family(l, 32); P[l].ruler.place = l; }
  const X = stories({ get year() { return year; }, get half() { return half; }, rnd, ev, p, pick, int, clamp, about, cap, list, km, person, age, mortal, it, its, him, thin, P, O, W, M, B, C, Q, VAR, NER, LORDS, DUKES, REACH, freeLords, orders, fighters, people, holder, T, anger, move, takeSeat, dies, smell, events, ready, grab, freeSeat, backToLord, PROTECT, family, D });

  // ==================== the years ====================
  const snaps = []; const snap = () => snaps.push({ year, bread: W.bread, stone: W.price, slaves: M.slaves, free: M.free, pris: M.pris, export: W.export, wars: W.wars, mere: Object.keys(P).filter((n) => P[n].tr).reduce((a, l) => a + people(l), 0), var: VAR.reduce((a, c) => a + P[c].land, 0), ner: NER.reduce((a, c) => a + P[c].land, 0), white: Math.max(...orders().map((o) => o.white)), orders: orders().length, lords: Object.fromEntries(LORDS.map((l) => [l, P[l].over ? `under ${holder(l)}` : P[l].free ? (P[l].free === 'houses' ? 'no lord' : `under ${P[l].free}`) : P[l].vill.length])), dead: { ...W.dead } });
  const maps = {}; const chart = () => { maps[year] = { vas: { ...W.vassal }, league: [...LORDS.filter((l) => P[l].league), ...new Set(LORDS.map((l) => P[l].league?.cap).filter(Boolean))], hold: { ...W.hold }, dead: Object.values(O).filter((o) => !o.alive).map((o) => o.n), mir: W.mirSor ? (W.mirSouth ? 'the south shore of Mirova' : 'Mirova') : null, beast: W.beast?.at ?? null, who: Object.fromEntries([...LORDS.map((l) => [l, P[l].over ? holder(l) : P[l].free === 'houses' ? 'the houses' : P[l].free ?? l]), ...[...NER, ...VAR, 'Ridouce', 'Quires'].map((c) => [c, W.belief[c] ? 'the believers' : P[c].under ?? c]), ...Object.values(W.free).map((f) => [f.name, f.under ?? f.name])]) }; };
  snap(); chart();
  for (year = 1041; year < 1041 + YEARS; year++) for (half = 1; half <= 2; half++) {
    if (year === 1041 && half === 1) { elections(); lords(); continue; }
    mines(); food(); answers(); crevices(); theOrders(); roads(); ground(); wood(); secrets(); feuds(); elections(); lords(); nocant(); grow(); X.magic(); X.sickness(); X.orderRoads(); X.newVillages(); X.life(); X.fronts(); X.epic();
    if (half === 2 && (year - 1040) % 10 === 0) snap(); if (half === 2) chart();
  }
  events.sort((a, b) => a.year - b.year || a.half - b.half || a.day - b.day);
  // the same small thing again and again is only written down now and then
  const RARE = [[/^Bandits take a caravan/, 4], [/has a bad harvest\.$/, 2], [/have a bad harvest\.$/, 2], [/has too little bread\./, 2], [/^Villages near \w+ cut new ditches/, 4], [/^An earthquake closes the road/, 3], [/^Lava covers a village near/, 2], [/closes its gate for grain/, 2]]; const seenN = {};
  events.splice(0, events.length, ...events.filter((e) => { if (e.tier > 1 || e.arc || e.chain) return true; const i = RARE.findIndex(([re]) => re.test(e.text)); if (i < 0) return true; seenN[i] = (seenN[i] ?? 0) + 1; return seenN[i] % RARE[i][1] === 1 % RARE[i][1]; }));
  return { seed, events, snaps, maps, epics: W.epics, chains: W.chains.map(({ id, kind: k, title, from, end }) => ({ id, k, title, from, end })), flows: W.flows, slain: W.slain, mir: W.mir, founded: W.founded ?? 0, sum: snaps.at(-1).mere + snaps.at(-1).var + snaps.at(-1).ner, firstOpen: W.firstOpen, firstEmpty: W.firstEmpty, firstHunger: W.firstHunger, wars: W.wars, dead: W.dead, beast: W.beast, domurdom: W.domurdom };
}
