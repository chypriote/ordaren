// PROTOTYPE, never merged. The kinds of events from the accepted list, as small stories. Each one is a pressure, a choice and a scar.
// After 15 to 60 years, a scar is used first, before anything new begins. All numbers here are guesses of the test.
import { turnsA } from './turns-a.mjs';
import { turnsB } from './turns-b.mjs';
import { turnsC } from './turns-c.mjs';
export function turns(x) {
  const { ev, p, pick, int, clamp, about, cap, list, km, person0, age, P, O, W, Q, D, VAR, NER, LORDS, REACH, freeLords, orders, fighters, T, move, takeSeat, dies, rnd, family, events } = x; const Y = x.Y;
  const run = [], scars = [], used = {}; W.chains = []; let ids = 0, big = 0, seenTo = 0;
  const quiet = (f) => { const n = events.length; const r = f(); events.length = n; return r; };
  const tn = (y) => y.toLocaleString('en-US');
  // ---------- what the stories share ----------
  const ok = (l) => freeLords().includes(l) && !P[l].realm && !P[l].league && !P[l].regent && P[l].ruler && age(P[l].ruler) >= 18;
  const lords = (f = () => true) => LORDS.filter((l) => ok(l) && f(l));
  const pairs = (min, f = () => true) => Q.filter((q) => q.x >= min && ok(q.a) && ok(q.b) && km(P[q.a].pos, P[q.b].pos) < 1700 && f(q));
  const city = (l, f = () => true) => pick(l.filter((c) => !P[c].realm && !P[c].under && !W.belief[c] && P[c].ruler && f(c)));
  const taken = () => new Set([...Object.values(P).flatMap((z) => [z.ruler?.name, z.regent?.name]), ...Object.values(O).map((o) => o.leader?.name)]);
  const who = (place, a, sex) => { const no = taken(); let q; for (let i = 0; i < 12; i++) { q = person0(place, a, [], sex); if (!no.has(q.name)) break; } no.add(q.name); (W.lately ??= new Map()).set(q.name, Y()); q.kids = []; q.sibs = []; return q; };
  const seat = (l, q) => { q.place = l; q.alive = true; q.kids ??= []; q.sibs ??= []; P[l].ruler = q; P[l].regent = null; P[l].weak = 2; };
  const dead = (l) => { const was = T(l), r = P[l].ruler; quiet(() => dies(l, 'dies', '')); return { was, r }; };
  const fall = (w, l, why) => quiet(() => takeSeat(w, l, { why }));
  const near = (l, f = () => true) => lords((o) => o !== l && f(o)).sort((a, b) => km(P[a].pos, P[l].pos) - km(P[b].pos, P[l].pos))[0];
  const kill = (n, how = 'war') => { W.dead[how] += n; return about(n); };
  const t = { ...x, tn, quiet, ok, lords, pairs, city, who, seat, dead, fall, near, kill, scars, run };

  const KIND = {}; const kind = (id, w, when, gen, echo) => { KIND[id] = { id, w, when, gen, echo }; };
  Object.assign(t, { kind }); turnsA(t); turnsB(t); const { little } = turnsC(t);

  function open(id, scar) {
    const old = scar?.c; const c = old ?? { id: ++ids, kind: id, title: '', from: Y(), end: Y(), n: 0, big: false };
    c.say = (tier, cause, text, why) => { if (tier === 3) { if (big >= 2 || c.big || events.filter((e) => e.tier === 3).length > 0.6 + (Y() - 1040) * 0.06) tier = 2; else { big++; c.big = true; } } const e = ev(tier, cause, text, why); e.chain = c.id; c.n++; c.end = Y(); const m = Math.max(0, ...events.filter((o) => o !== e && o.chain === c.id && o.year === e.year && o.half === e.half).map((o) => o.day)); if (e.day <= m) e.day = m + 1; return e; };
    c.scar = (k, what, d = {}) => scars.push({ k, what, year: Y(), min: 15, max: 60, c, ...d });
    const n = c.n; const g = KIND[id].gen(c, scar); const r = g.next(); if (r.done && c.n === n) return false; if (!old) W.chains.push(c); if (!r.done) run.push({ c, g, at: Y() + r.value }); else if (r.value === 'cut') stop(c); return true;
  }
  // the world went on before the story was over: say so in one line
  function stop(c) {
    const e = events.filter((z) => z.chain === c.id).at(-1); const l = e && Object.keys(P).filter((k) => P[k].ruler && events.some((z) => z.chain === c.id && z.text.includes(k))).find((k) => P[k].over || P[k].under || P[k].realm || P[k].free || P[k].league || W.belief[k]) ; if (!l || Y() - c.end > 30) return; const q = P[l]; const up = q.over ?? q.under;
    const now = up ? `belongs to ${up} now` : q.realm ? (q.realm.league ? 'leads the coalition now' : 'is the seat of a realm now') : W.belief[l] ? 'listens to its monks now' : q.league ? 'stands in a coalition now' : 'has no lord now'; const s = ` and nobody there has time for the older story`;
    c.say(1, 'Old quarrels', `${l} ${now},${s}.`, `What began in ${tn(c.from)} stays open. The larger story was faster.`);
  }
  // ---------- scars of the other stories: each big turn leaves something ----------
  const SCAR = [
    [/^(\w+) of (\w+) should rule from today, on \w+ 18th birthday\. (\w+), who ruled/, (m) => ({ k: 'lostheir', l: m[2], name: m[1], what: `${m[3]} did not open the door to ${m[1]}, the heir of ${m[2]}, and nobody ever found a body` })],
    [/^The people of (\w+) break open the great hall.*?(?:grain\. )(\w+), /, (m) => ({ k: 'rulers', l: m[1], name: m[2], what: `the people of ${m[1]} threw out the old families`, min: 18 })],
    [/^(\w+) has no lord anymore\. (\w+), /, (m) => ({ k: 'rulers', l: m[1], name: m[2], what: `the houses of ${m[1]} threw out their lord`, min: 18 })],
    [/who led them, hangs at the gate/, (m, e) => { const a = e.text.match(/grain stores of (\w+)\..*?people, and (\w+), who/); return a && { k: 'martyr', l: a[1], name: a[2], what: `${a[2]} hanged at the gate of ${a[1]}`, min: 2, max: 12 }; }],
    [/^The famous sword of (\w+) is dead\. \w+, a sword bearer of (\w+)/, (m) => ({ k: 'truth', o: m[2], hero: m[1], what: `everybody learned that the sword of ${m[1]} was dead`, min: 1, max: 15 })],
    [/^(\w+) ends\. The last/, (m) => ({ k: 'order', o: m[1], what: `the fire of ${m[1]} went out`, min: 12 })],
    [/The ground of Neresol shakes in a slow beat/, () => ({ k: 'empty fields', r: 'Neresol', what: 'the ground of Neresol shook for eleven days', min: 10, max: 30 })],
    [/^(?:The black spots|The mud fever)/, (m, e) => ({ k: 'empty fields', r: /mud fever/.test(e.text) ? 'the Mere' : e.text.match(/come to (\w+)/)[1].replace('Tranelle', 'the Mere'), what: `${/mud fever/.test(e.text) ? 'the mud fever' : 'the black spots'} took every tenth person`, min: 8, max: 25 })],
    [/their first holy place/, () => ({ k: 'order', o: null, what: 'a huge beast ate two strongholds', min: 6 })],
  ];
  function scan() { for (; seenTo < events.length; seenTo++) { const e = events[seenTo]; if (e.chain) continue; for (const [re, f] of SCAR) { const m = e.text.match(re); const s = m && f(m, e); if (s) scars.push({ year: e.year, min: 15, max: 60, ...s }); } } }

  function turn() {
    scan(); little();
    for (const r of [...run]) { if (Y() < r.at) continue; const z = r.g.next(); if (z.done) { run.splice(run.indexOf(r), 1); if (z.value === 'cut') stop(r.c); } else r.at = Y() + z.value; }
    if (Y() < 1043 || Y() > 1136) return;
    for (const s of [...scars]) if (Y() - s.year > s.max) scars.splice(scars.indexOf(s), 1);
    const ripe = scars.filter((s) => Y() - s.year >= s.min); // an old scar comes first
    if (ripe.length && p(ripe.some((s) => s.k === 'peace') ? 0.3 : 0.16)) { const s = ripe.find((z) => z.k === 'peace') ?? pick(ripe); const l = Object.values(KIND).filter((k) => k.echo?.includes(s.k) && !(used[k.id] && k.id !== 'B9')); scars.splice(scars.indexOf(s), 1); const k = pick(l); if (k && open(k.id, s)) { used[k.id] = Y(); return; } }
    if (run.length > 5 || !p(0.125)) return;
    for (let i = 0; i < 6; i++) { const c = Object.values(KIND).filter((k) => k.w && !used[k.id]).map((k) => [k, k.w * (k.when ? k.when() : 1) * (globalThis.FORCE?.includes(k.id) ? 1000 : 1)]).filter((z) => z[1] > 0); if (!c.length) return; let s = rnd() * c.reduce((a, b) => a + b[1], 0); const [k] = c.find((z) => (s -= z[1]) <= 0) ?? c[0]; if (open(k.id)) { used[k.id] = Y(); return; } }
  }
  return { turn };
}
