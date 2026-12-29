// Runs all tests, one test file on each processor. It plays the whole centuries of the tests one time, and each test file reads them.
//
//   node world/scripts/all-tests.mjs
import { execFile, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { env, execPath } from 'node:process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { SEEDS } from './shared/runs.mjs';

const runs = fileURLToPath(new URL('shared/runs.mjs', import.meta.url));
const folder = mkdtempSync(join(tmpdir(), 'ordaren-'));
try {
  await Promise.all(SEEDS.map((seed) => promisify(execFile)(execPath, [runs, seed, folder])));
  const tests = spawnSync(execPath, ['--test', `--test-concurrency=${availableParallelism()}`, 'world/scripts/**/*.test.mjs'], { cwd: new URL('../..', import.meta.url), stdio: 'inherit', env: { ...env, ORDAREN_CENTURIES: folder } });
  process.exitCode = tests.status ?? 1;
} finally {
  rmSync(folder, { recursive: true, force: true });
}
