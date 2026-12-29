// Plays the centuries of the tests (world/scripts/shared/runs.mjs) once and keeps them in a cache folder,
// so the test processes read the same files instead of playing the centuries themselves.
// The cache key is a hash of what the centuries read: world/scripts/, names/, base/, the text files of wiki/ and globe/page/data.js.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { execPath } from 'node:process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { SEEDS } from './runs.mjs';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const runs = join(root, 'world/scripts/shared/runs.mjs');
// Pictures do not change the centuries, so they are not hashed.
const PICTURE = /\.(jpe?g|png|webp|gif)$/;

const key = () => {
  const files = [];
  const fold = (folder) => {
    for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) if (entry.isFile() && !PICTURE.test(entry.name)) files.push(join(entry.parentPath, entry.name));
  };
  for (const folder of ['world/scripts', 'names', 'base', 'wiki']) fold(join(root, folder));
  files.push(join(root, 'globe/page/data.js'));
  const hash = createHash('sha256');
  for (const file of files.sort()) { hash.update(relative(root, file)); hash.update(readFileSync(file)); }
  return hash.digest('hex').slice(0, 12);
};

// The folder with the played centuries of all SEEDS, playing them first only when no cache of these inputs exists yet.
export const preplay = async (onplayed = () => {}) => {
  const folder = join(tmpdir(), `ordaren-centuries-${key()}`);
  const complete = () => SEEDS.every((seed) => existsSync(join(folder, `events-${seed}`)) && existsSync(join(folder, `states-${seed}`)));
  if (complete()) return folder;
  const temporary = mkdtempSync(join(tmpdir(), 'ordaren-'));
  try {
    let played = 0;
    await Promise.all(SEEDS.map(async (seed) => {
      await promisify(execFile)(execPath, [runs, seed, temporary]);
      onplayed(++played, SEEDS.length);
    }));
    // A run with other inputs has its own folder; the older caches are not needed any more.
    for (const entry of readdirSync(tmpdir())) if (entry.startsWith('ordaren-centuries-') && join(tmpdir(), entry) !== folder) rmSync(join(tmpdir(), entry), { recursive: true, force: true });
    if (!complete()) {
      rmSync(folder, { recursive: true, force: true }); // an incomplete folder of a stopped run
      try { renameSync(temporary, folder); } catch { /* another run played the same centuries at the same time */ }
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
  return folder;
};
