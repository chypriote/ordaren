// The pages of the wiki about one subject. Each folder of wiki/ holds them, except chapters/.
import { readdirSync } from 'node:fs';
import { basename, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const WIKI = fileURLToPath(new URL('../wiki/', import.meta.url));

// Every page, as a path from wiki/: nature/the-mere.md or places/varagne/west-valleys-north/x.md.
export function pagePaths() {
  return readdirSync(WIKI, { recursive: true }).map((file) => file.split(sep).join('/'))
    .filter((file) => file.endsWith('.md') && file.includes('/') && !file.startsWith('chapters/') && !file.endsWith('index.md'));
}

// The name of a page is its file name without .md.
export function pageNames() {
  return new Set(pagePaths().map((path) => basename(path, '.md')));
}

// The path from wiki/ of the page of a place, or undefined when it has none.
export function pagePath(name) {
  return pagePaths().find((path) => basename(path, '.md') === name);
}
