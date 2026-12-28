// node check/script.mjs <git ref with world/scripts> [write] : plays duels of the real script and checks that every exchange has a movement here
import { execFileSync as X } from 'node:child_process'; import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { moveFor, MOVES, CIRCLE, next, film } from '../moves.js'; import { look } from './moves.mjs';
const ref = process.argv[2] ?? 'HEAD', dir = mkdtempSync(join(tmpdir(), 'duel-')), root = X('git', ['rev-parse', '--show-toplevel']).toString().trim();
X('sh', ['-c', `git -C "${root}" archive ${ref} world wiki names | tar -x -C "${dir}"`]);
// the copy of the script tells every exchange; the script itself stays as it is
const file = join(dir, 'world/scripts/war/duel.mjs'), src = readFileSync(file, 'utf8'), at = '    const broke = sides.find('; if (src.split(at).length != 2) throw new Error('the script changed, look at it again');
writeFileSync(file, src.replace(at, '    globalThis.log?.push(sides.map((s, i) => ({ me: { stance: s.stance }, mine: moves[i], result: results[i], hurt: hits[i] })));\n' + at));
const { duel } = await import(file), { chance } = await import(join(dir, 'world/scripts/shared/chance.mjs')), P = (name, training, o) => ({ name, strength: 6, courage: 6, cleverness: 6, training, ...o });
const seen = {}, kinds = [[70, 'earth', 70, 'fire'], [95, 'metal', 90, 'water'], [30, 'wood', 60, 'earth'], [50, '', 50, ''], [60, '', 60, 'water']]; let n = 0, wrong = 0, example;
for (const [a, x, b, y] of kinds) for (let i = 1; i <= 400; i++) { globalThis.log = []; const end = duel(P('A', a, { sword: x }), P('B', b, { sword: y }), chance(i)), rows = [[], []];
  for (const [A, B] of log) for (const [w, p, q] of [[0, A, B], [1, B, A]]) { const m = moveFor(p.me, p.mine, q.me, q.mine, p.result, p.hurt); if (!MOVES[m.move]) { wrong++; console.log('no movement for', p.mine, q.mine); } rows[w].push(m); seen[m.move] = (seen[m.move] || 0) + 1; n++; const to = next(m.school, MOVES[m.move].to ?? 0), real = next(m.school, p.result.reaches ? 1 : p.mine.to ?? 0); if (to != real) { wrong++; if (wrong < 9) console.log('wrong stance after', m, q.mine, p.result); } }
  if (!example && a == 70 && end.winner == 'A' && log.length < 90 && log.length > 60) example = { rows, end, i }; }
console.log(n, 'exchanges,', wrong, 'wrong'); console.log(seen); console.log('never used:', Object.keys(MOVES).filter((m) => !seen[m]).join(', '));
console.log('example: chance', example.i, example.rows[0].length, 'exchanges,', example.end.loser, example.end.end);
if (process.argv[3] == 'write') writeFileSync(new URL('../duel-moves.js', import.meta.url), '// one fighter (earth sword, training 70) in one duel of world/scripts/war/duel.mjs, written by check/script.mjs\nexport const DUEL = ' + JSON.stringify(example.rows[0]).replace(/},/g, '},\n') + ';\n');
