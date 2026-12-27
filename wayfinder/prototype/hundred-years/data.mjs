// PROTOTYPE, never merged. Reads the first day from the wiki and the globe.
import { readFileSync } from 'node:fs';
const root = new URL('../../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
function csv(name) {
  const rows = read(`${name === "rates" ? "world" : "wiki/numbers"}/${name}.csv`).trim().split('\n').map((l) => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].slice(0, -1).map((m) => m[2] ?? m[1]));
  const lines = read(`${name === "rates" ? "world" : "wiki/numbers"}/${name}.csv`).trim().split('\n');
  const parse = (l) => { const out = []; let cur = '', q = false; for (const c of l) { if (c === '"') q = !q; else if (c === ',' && !q) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
  const head = parse(lines[0]);
  return lines.slice(1).map((l) => Object.fromEntries(parse(l).map((v, i) => [head[i], v !== '' && !Number.isNaN(+v) ? +v : v])));
}
const { PLACES } = new Function(`${read('globe/page/data.js')};return { PLACES }`)();
const pos = Object.fromEntries(PLACES.map((p) => [p.n, [p.x, p.y]]));
const names = {}; let region = null;
for (const line of read('wiki/pages/names-of-people.md').split('## The big names of today')[1].split('\n')) {
  if (line.startsWith('### ')) { region = line.slice(4).trim(); names[region] = {}; continue; }
  const m = line.match(/^- \*\*(Women|Men):\*\* (.*)\.$/);
  if (m) names[region][m[1] === 'Women' ? 'w' : 'm'] = m[2].split(', ');
  else if (region && /^[A-Z][a-z]+, /.test(line)) names[region].w = names[region].m = line.replace('.', '').split(', ');
}
for (const r of Object.values(names)) for (const k of ['w', 'm']) r[k] = r[k].filter((n) => n !== 'Orella'); // the name of the house that rules Cadorle
export const DATA = {
  places: csv('places').map((p) => ({ ...p, pos: pos[p.place] ?? null })),
  villages: csv('villages-of-the-lords'), quarrels: csv('quarrels'), orders: csv('orders'), stats: csv('stats-that-are-not-5'),
  groups: csv('companies-clans-and-bandits'), names, pos,
};
if (process.argv[1]?.endsWith('data.mjs')) {
  console.log(DATA.places.filter((p) => !p.pos).map((p) => p.place), DATA.places.length, DATA.villages.length, Object.fromEntries(Object.entries(names).map(([k, v]) => [k, v.w.length])));
  const km = (a, b) => { const r = Math.PI / 180, [x, y] = pos[a], [u, v] = pos[b]; return Math.acos(Math.sin(y * r) * Math.sin(v * r) + Math.cos(y * r) * Math.cos(v * r) * Math.cos((x - u) * r)) / (2 * Math.PI) * 20000; };
  const L = ['Ferrun', 'Foscar', 'Coflens', 'Narmay', 'Valmor', 'Vassarn', 'Timpoz', 'Lirost', 'Graddon', 'Boccalt', 'Vetroner', 'Selmarc', 'Malfan', 'Tendelo', 'Bostre', 'Caldrun', 'Tagnova'];
  for (const a of L) console.log(a.padEnd(9), L.map((b) => a === b ? '   -' : String(Math.round(km(a, b))).padStart(4)).join(' '));
  console.log('Torlamp', ['Falsariva', 'Montrem', 'Trepass', 'Dobeve', 'Luscet', 'Benarve', 'Salpian'].map((b) => `${b} ${Math.round(km('Torlamp', b))}`).join(', '));
}
