// Runs all tests, one test file on each processor, and shows a progress bar. It plays the whole centuries of the tests one time, and each test file reads them.
//
//   node world/scripts/all-tests.mjs
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { env, execPath } from 'node:process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { SEEDS } from './shared/runs.mjs';

const scripts = fileURLToPath(new URL('.', import.meta.url));
const runs = join(scripts, 'shared/runs.mjs');
const total = readdirSync(scripts, { recursive: true })
  .filter((file) => file.endsWith('.test.mjs'))
  .reduce((sum, file) => sum + (readFileSync(join(scripts, file), 'utf8').match(/^ *test\(/gm)?.length ?? 0), 0);
const bar = (done, all, what) => console.error(`${'▓'.repeat(Math.floor((10 * done) / all)).padEnd(10, '░')} ${done} of ${all} ${what}`);

const folder = mkdtempSync(join(tmpdir(), 'ordaren-'));
try {
  let played = 0;
  await Promise.all(SEEDS.map(async (seed) => {
    await promisify(execFile)(execPath, [runs, seed, folder]);
    bar(++played, SEEDS.length, 'centuries for the tests');
  }));
  const done = join(folder, 'done');
  writeFileSync(done, '');
  const tests = spawn(execPath, ['--import', new URL('shared/progress.mjs', import.meta.url).href, '--test', `--test-concurrency=${availableParallelism()}`, 'world/scripts/**/*.test.mjs'], { cwd: new URL('../..', import.meta.url), stdio: 'inherit', env: { ...env, ORDAREN_CENTURIES: folder, ORDAREN_DONE: done } });
  let shown = 0;
  const show = () => { const { size } = statSync(done); if (size > shown) bar((shown = size), Math.max(total, size), 'tests'); }; // a test in a loop counts once in total
  const timer = setInterval(show, 10_000);
  const [code] = await once(tests, 'exit');
  clearInterval(timer);
  show();
  process.exitCode = code ?? 1;
} finally {
  rmSync(folder, { recursive: true, force: true });
}
