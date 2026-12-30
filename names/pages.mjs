// The pages of the wiki about places. A city has its page in wiki/places/<region>/<sub-region>/, and the other places in wiki/pages/.
import { existsSync, readdirSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const WIKI = fileURLToPath(new URL('../wiki/', import.meta.url));

// Every page of the two folders, as a path from wiki/: pages/x.md or places/varagne/west-valleys/x.md.
export function pagePaths() {
  return ['pages', 'places'].flatMap((folder) => (existsSync(WIKI + folder)
    ? readdirSync(WIKI + folder, { recursive: true }).filter((file) => file.endsWith('.md') && !file.endsWith('index.md')).map((file) => `${folder}/${file}`)
    : []));
}

// The name of a page is its file name without .md.
export function pageNames() {
  return new Set(pagePaths().map((path) => basename(path, '.md')));
}

// The path from wiki/ of the page of a place, or undefined when it has none.
export function pagePath(name) {
  return pagePaths().find((path) => basename(path, '.md') === name);
}
