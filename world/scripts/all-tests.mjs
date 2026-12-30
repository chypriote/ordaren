// Runs the tests, one test file on each processor, and shows a progress bar. It plays the whole centuries of the tests one time, and each test file reads them.
// The played centuries are cached, so they are played again only when world/scripts/, names/, base/ or wiki/ change.
//
//   node world/scripts/all-tests.mjs           all tests but the slow ones
//   node world/scripts/all-tests.mjs war       the tests of one subject
//   node world/scripts/all-tests.mjs --long    the slow tests too; also with a subject
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { argv, env, execPath } from 'node:process';
import { fileURLToPath } from 'node:url';
import { preplay } from './shared/preplay.mjs';

const scripts = fileURLToPath(new URL('.', import.meta.url));
const all = readdirSync(scripts, { recursive: true }).filter((file) => file.endsWith('.test.mjs'));
const subjects = [...new Set(all.map((file) => file.split('/')[0]))].sort();
const long = argv.includes('--long');
const subject = argv.slice(2).find((arg) => arg !== '--long');
const files = subject ? all.filter((file) => file.startsWith(`${subject}/`)) : all;
if (subject && !files.length) {
  console.error(`No test in world/scripts/${subject}/. Subjects: ${subjects.join(', ')}`);
  process.exit(1);
}
// A skipped test adds no mark to the progress bar, so the slow ones do not count without --long.
const tested = long ? /^ *test\(/gm : /^ *test\((?!.*, SLOW, )/gm;
const total = files.reduce((sum, file) => sum + (readFileSync(join(scripts, file), 'utf8').match(tested)?.length ?? 0), 0);
const bar = (done, all, what) => console.error(`${'▓'.repeat(Math.floor((10 * done) / all)).padEnd(10, '░')} ${done} of ${all} ${what}`);

// The mark of the tests goes in a folder of its own: the folder of the centuries is a cache and stays.
const scratch = mkdtempSync(join(tmpdir(), 'ordaren-'));
try {
  const folder = await preplay((played, all) => bar(played, all, 'centuries for the tests'));
  const done = join(scratch, 'done');
  writeFileSync(done, '');
  const pattern = subject ? `world/scripts/${subject}/**/*.test.mjs` : 'world/scripts/**/*.test.mjs';
  // The second reporter writes the times of the tests. With it, the usual reporter must be named too.
  const reporters = [process.stdout.isTTY ? 'spec' : 'tap', 'stdout', new URL('shared/times.mjs', import.meta.url).href, done + '-times'].flatMap((value, i) => [i % 2 ? '--test-reporter-destination' : '--test-reporter', value]);
  const tests = spawn(execPath, ['--import', new URL('shared/progress.mjs', import.meta.url).href, ...reporters, '--test', `--test-concurrency=${availableParallelism()}`, pattern], { cwd: new URL('../..', import.meta.url), stdio: 'inherit', env: { ...env, ORDAREN_CENTURIES: folder, ORDAREN_DONE: done, ...(long && { ORDAREN_LONG: '1' }) } });
  let shown = 0;
  const show = () => { const { size } = statSync(done); if (size > shown) bar((shown = size), Math.max(total, size), 'tests'); }; // a test in a loop counts once in total
  const timer = setInterval(show, 10_000);
  const [code] = await once(tests, 'exit');
  clearInterval(timer);
  show();
  process.exitCode = code ?? 1;
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
