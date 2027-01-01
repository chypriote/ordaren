// Throwaway test for issue 178: frames in each second of the heavy model pages.
// node speed-test/measure.mjs  (needs playwright-core and Chrome; writes speed-test/result.csv)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(process.env.PW_FROM || import.meta.url);
const { chromium } = require('playwright-core');
const root = path.resolve(import.meta.dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => {
  let f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0]));
  if (f.endsWith(path.sep)) f += 'index.html';
  fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);
const base = `http://localhost:${server.address().port}/world/models/`;
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? 'chrome', headless: !!process.env.HEADLESS,
  args: ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--start-maximized'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.addInitScript(() => {
  window.__t = 0; window.__c = 0;
  const P = WebGL2RenderingContext.prototype;
  for (const [name, at, inst] of [['drawArrays', 2], ['drawElements', 1], ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) {
    const real = P[name];
    P[name] = function (...a) { window.__c++; if (a[0] === 4) window.__t += a[at] / 3 * (inst ? a[inst] : 1); return real.apply(this, a); };
  }
});
// THREE_DIR: a local copy of Three.js, for a machine without access to the CDN
if (process.env.THREE_DIR) await page.route('https://cdn.jsdelivr.net/npm/three@**', r => r.fulfill({ contentType: 'text/javascript', path: path.join(process.env.THREE_DIR, r.request().url().replace(/.*three@[^/]+\//, '')) }));
const rows = [['page', 'view', 'frames per second', 'million triangles per frame', 'draw calls per frame']];
const ready = () => page.waitForFunction(() => { const w = document.getElementById('wait'); return !w || w.hidden; }, null, { timeout: 180000 });
const measure = async (name, view) => {
  await ready(); await page.waitForTimeout(4000);
  const r = await page.evaluate(() => new Promise(done => {
    let n = 0; const t0 = performance.now(); window.__t = 0; window.__c = 0;
    requestAnimationFrame(function f(t) { n++; if (t - t0 < 6000) requestAnimationFrame(f); else done([n / (t - t0) * 1000, window.__t / n / 1e6, window.__c / n]); });
  }));
  const row = [name, view, r[0].toFixed(1), r[1].toFixed(2), Math.round(r[2])];
  rows.push(row); console.log(row.join(' | '));
  fs.writeFileSync(path.join(import.meta.dirname, 'result.csv'), rows.map(x => x.join(',')).join('\n') + '\n');
};
// [name, url, buttons]: one view for each button, or one view when there is no selector
const pages = [
  ['forest and groves', 'peoples-and-trees/#p=olmiri', '#go button'],
  ['Valmor', 'valmor/', '[data-go]'],
  ['cities', 'cities/', '#list button'],
  ['beast fight Issurit', 'beasts/fights.html#issurit', '#opt [data-v]'],
  ['beast fight Ur', 'beasts/fights.html#ur', '#opt [data-v]'],
  ['wild land', 'land/', '#go button'],
];
for (const [name, url, buttons] of pages.filter(p => !process.env.ONLY || p[0].includes(process.env.ONLY))) {
  try {
    await page.goto('about:blank'); await page.goto(base + url); await ready(); await page.waitForTimeout(1000);
    if (rows.length === 1) console.log('graphics card:', await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); }));
    const n = await page.locator(buttons).count();
    for (let i = 0; i < n; i++) {
      const b = page.locator(buttons).nth(i), label = (await b.textContent()).trim();
      await b.evaluate(e => e.click()); await page.waitForTimeout(500);
      await measure(name, label);
      if (process.env.FIRST) break;
    }
  } catch (e) { console.log('FAILED', name, e.message.split('\n')[0]); }
}
await browser.close(); server.close();
