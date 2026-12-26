// Shows the Markdown books in books/. No build: change a book, reload the page.
// To add a book, put its file in books/ and its name in this list.
const BOOKS = ['00-ordaren', '01-the-world', '02-the-lands-and-the-waters', '03-what-people-remember', '04-the-three-peoples', '05-the-regions', '06-the-places', '07-the-knights-and-the-roads', '08-stones-and-magic', '09-swords-and-schools', '10-stories-for-children', '11-faith-and-customs', '12-plants-and-food', '13-animals'];

const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// The same rule as GitHub, so the links in the files work there too.
const slug = (h) => h.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');
let books = [];

function inline(text, book) {
  return esc(text)
    .replace(/\[([^\]]+)\]\(([^)\s]*)\)/g, (_, words, to) => {
      const [file, part] = to.split('#');
      const id = file ? file.replace(/\.md$/, '') : book;
      return `<a href="#/${id}${part ? '/' + part : ''}">${words}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function pictures(line, inEntry) {
  const all = [...line.matchAll(/!\[([^\]]*)\]\(\.\.\/([^)]+)\)/g)];
  const post = all.filter((m) => m[2].includes('-postcard'));
  const rest = all.filter((m) => !post.includes(m));
  const img = (m) => `<img src="${esc(m[2])}" alt="${esc(m[1])}" loading="lazy">`;
  let out = post.map((m) => `<div class="${inEntry ? 'row post' : 'wide'}">${img(m)}</div>`).join('');
  if (rest.length) out += `<div class="${!inEntry && rest.length === 1 ? 'wide' : 'row' + (rest.length === 2 ? ' two' : '')}">${rest.map(img).join('')}</div>`;
  return out;
}

function render(book) {
  let html = '', entry = false;
  const close = () => { if (entry) html += '</section>'; entry = false; };
  const cells = (row) => row.split('|').slice(1, -1).map((c) => c.trim());
  for (const block of book.body.split(/\n{2,}/)) {
    const lines = block.split('\n'), first = lines[0];
    let m;
    if ((m = /^(#{2,3}) (.+)/.exec(first))) {
      close();
      if (m[1].length === 3) { html += `<section class="entry" id="${slug(m[2])}"><h3>${inline(m[2], book.id)}</h3>`; entry = true; }
      else html += `<h2 id="${slug(m[2])}">${inline(m[2], book.id)}</h2>`;
    } else if (first.startsWith('![')) html += pictures(block, entry);
    else if (first.startsWith('|')) {
      const row = (r, t) => `<tr>${cells(r).map((c) => `<${t}>${inline(c, book.id)}</${t}>`).join('')}</tr>`;
      html += `<div class="table"><table><thead>${row(first, 'th')}</thead><tbody>${lines.slice(2).map((r) => row(r, 'td')).join('')}</tbody></table></div>`;
    } else if ((m = /^(- |\d+\. )/.exec(first))) {
      const tag = m[1] === '- ' ? 'ul' : 'ol';
      html += `<${tag}>${lines.map((l) => `<li>${inline(l.replace(/^(- |\d+\. )/, ''), book.id)}</li>`).join('')}</${tag}>`;
    } else if (/^\*[^*]+\*$/.test(block)) html += `<p class="teller">${inline(block.slice(1, -1), book.id)}</p>`;
    else html += `<p>${inline(lines.join(' '), book.id)}</p>`;
  }
  close();
  return html;
}

function parse(id, text) {
  const [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text.replace(/\r/g, ''));
  const get = (k) => new RegExp(`^${k}: "(.*)"$`, 'm').exec(head)?.[1] ?? '';
  const parts = [];
  let part = null;
  for (const line of body.split('\n')) {
    const m = /^(#{2,3}) (.+)/.exec(line);
    if (m) parts.push((part = { level: m[1].length, title: m[2], text: '' }));
    else if (part && !line.startsWith('![')) part.text += ' ' + line;
  }
  for (const p of parts) p.text = p.text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*|]|-{3,}/g, ' ').replace(/\s+/g, ' ').trim();
  return { id, title: get('title'), subtitle: get('subtitle'), body: body.trim(), parts };
}

function menu(current) {
  $('books').innerHTML = `<ol>${books.map((b) => {
    const here = b.id === current;
    const sub = here ? `<ol>${b.parts.filter((p) => p.level === 2).map((p) => `<li><a href="#/${b.id}/${slug(p.title)}">${esc(p.title)}</a></li>`).join('')}</ol>` : '';
    return `<li><a href="#/${b.id}"${here ? ' aria-current="page"' : ''}>${esc(b.title)}</a>${sub}</li>`;
  }).join('')}</ol>`;
}

function search(words) {
  const q = words.toLowerCase(), hits = [];
  for (const b of books) for (const p of b.parts) {
    const inTitle = p.title.toLowerCase().includes(q), at = p.text.toLowerCase().indexOf(q);
    if (inTitle || at >= 0) hits.push({ b, p, at, inTitle });
  }
  hits.sort((x, y) => y.inTitle - x.inTitle);
  const show = (t) => esc(t).replace(new RegExp(esc(words).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '<mark>$&</mark>');
  menu('');
  $('page').innerHTML = `<h1>Search</h1><p class="sub">${hits.length ? `${hits.length} ${hits.length === 1 ? 'place' : 'places'} in the books` : 'Nobody here has heard of it. Try another word.'}</p>` +
    hits.slice(0, 60).map(({ b, p, at }) => {
      const from = Math.max(0, at - 60);
      return `<div class="hit"><a href="#/${b.id}/${slug(p.title)}">${show(p.title)}</a> <small>${esc(b.title)}</small><p>${from ? '… ' : ''}${show(p.text.slice(from, from + 180))} …</p></div>`;
    }).join('');
}

// Pictures above the target change the height when they load, so stay on the
// target until they are there or the reader moves.
function hold(target) {
  const stay = () => target.isConnected && target.scrollIntoView({ behavior: 'instant' });
  const stop = new AbortController();
  for (const e of ['wheel', 'touchstart', 'keydown', 'mousedown']) addEventListener(e, () => stop.abort(), { signal: stop.signal, passive: true });
  for (const i of $('page').querySelectorAll('img')) {
    if (!(i.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
    i.loading = 'eager';
    i.addEventListener('load', stay, { signal: stop.signal });
  }
  stay();
}

function go() {
  const [id, part] = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/');
  const n = books.findIndex((b) => b.id === id), b = books[n < 0 ? 0 : n];
  $('search').value = '';
  $('books').classList.remove('open'); $('menu').setAttribute('aria-expanded', 'false');
  menu(b.id);
  document.title = n > 0 ? `${b.title} · Ordaren` : 'The books of Ordaren';
  const shelf = n <= 0 ? `<ol class="shelf">${books.slice(1).map((x) => `<li><a href="#/${x.id}"><b>${esc(x.title)}</b><span>${esc(x.subtitle)}</span></a></li>`).join('')}</ol>` : '';
  const i = books.indexOf(b), link = (x) => (x ? `<a href="#/${x.id}">${esc(x.title)}</a>` : '<span></span>');
  $('page').innerHTML = `<h1>${esc(b.title)}</h1><p class="sub">${esc(b.subtitle)}</p>${render(b)}${shelf}${i ? `<div class="next">${link(books[i - 1])}${link(books[i + 1])}</div>` : ''}`;
  const target = part && document.getElementById(part);
  if (target) hold(target); else window.scrollTo({ top: 0, behavior: 'instant' });
  if (booted) $('page').focus({ preventScroll: true });
  booted = true;
}
let booted = false;

$('menu').onclick = () => $('menu').setAttribute('aria-expanded', $('books').classList.toggle('open'));
$('search').oninput = (e) => { const w = e.target.value.trim(); if (w.length > 1) search(w); else if (!w) go(); };

Promise.all(BOOKS.map((id) => fetch(`books/${id}.md`).then((r) => { if (!r.ok) throw new Error(`${id}: ${r.status}`); return r.text(); }).then((t) => parse(id, t))))
  .then((all) => { books = all; addEventListener('hashchange', go); go(); })
  .catch((e) => { $('page').innerHTML = `<h1>Ordaren</h1><p>The books did not open (${esc(String(e.message))}). A browser cannot read them from a folder, so start a small web server in <code>compendium/</code>, for example <code>python -m http.server</code>.</p>`; });
