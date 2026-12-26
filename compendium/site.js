// Shows the Markdown books in books/. No build: change a book, reload the page.
// To add a page, put its file in books/ and its name in this list.
const GROUPS = {
  'The world': ['ordaren', 'the-world', 'the-lands', 'history'],
  'The peoples': ['ondavan', 'olmiri', 'sorenai'],
  'The regions': ['tranelle', 'towns-of-the-mere', 'mirova', 'varagne', 'neresol', 'medrenne'],
  'The knights': ['the-knights', 'severast', 'luctarond', 'belisond', 'tessalorn', 'galbrond', 'quintavorn', 'ambrast', 'nagarast', 'the-roads'],
  'Magic and customs': ['stones-and-magic', 'swords-and-schools', 'faith-and-customs', 'stories-for-children'],
  'Plants and animals': ['plants-and-food', 'animals', 'animals-of-the-mere', 'animals-of-the-great-forest', 'animals-of-the-grass', 'animals-of-the-farm-valleys', 'animals-of-the-high-range', 'animals-of-the-volcanoes', 'animals-of-the-ash-waste', 'animals-of-the-crevices', 'animals-of-the-rivers', 'animals-of-the-dry-sea'],
};
const BOOKS = Object.values(GROUPS).flat();

const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// The same rule as GitHub, so the links in the files work there too.
const slug = (h) => h.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');
let books = [];

function inline(text, book) {
  return esc(text).replace(/(^|[\s(])&quot;/g, '$1“').replace(/&quot;/g, '”')
    .replace(/\[([^\]]+)\]\(([^)\s]*)\)/g, (_, words, to) => {
      const [file, part] = to.split('#');
      const id = file ? file.replace(/\.md$/, '') : book;
      return `<a href="#/${id}${part ? '/' + part : ''}">${words}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

// The words after the address of a picture say where it stands and how large it is.
// A .jpg, a postcard or a plant is a painting and gets a painted edge. The rest is cut out, and the text follows its shape.
function picture(m, inEntry, n) {
  const src = esc(m[2]), place = m[3] || (inEntry ? 'right small' : 'wide');
  const tag = (more = '') => `<img src="${src}" alt="${esc(m[1])}" loading="${n ? 'lazy' : 'eager'}"${more}>`, img = tag();
  if (place === 'opener') return `<div class="opener">${img}</div>`;
  if (/\.jpg$|-postcard|\/12-/.test(src)) return `<div class="pic painted edge${n % 3}${/\/1[23]-/.test(src) ? ' framed' : ''} ${place}">${img}</div>`;
  return tag(` class="pic ${place}"${/-arms/.test(src) ? '' : ` style="shape-outside:url(${src})"`}`);
}

// Two parts (##) stand side by side, as on the two columns of a page. A part with a large or
// wide picture, or with entries (###), takes the full width, and so does a part that is left over.
function render(book) {
  const parts = [{ html: '', text: 0 }];
  let entry = null, n = 0;
  const add = (html, text = '') => { (entry || parts.at(-1)).html += html; parts.at(-1).text += entry ? 0 : text.length; };
  const cells = (row) => row.split('|').slice(1, -1).map((c) => c.trim());
  for (const block of book.body.split(/\n{2,}/)) {
    const lines = block.split('\n'), first = lines[0];
    let m;
    if ((m = /^(#{2,3}) (.+)/.exec(first))) {
      const title = `<h${m[1].length}>${inline(m[2], book.id)}</h${m[1].length}>`;
      if (m[1].length === 3) (parts.at(-1).entries ??= []).push((entry = { id: slug(m[2]), html: title }));
      else { entry = null; parts.push({ id: slug(m[2]), html: title, text: 0 }); }
    } else if (first.startsWith('![')) {
      for (const p of block.matchAll(/!\[([^\]]*)\]\(\.\.\/([^)\s]+)(?: "([^"]+)")?\)/g)) {
        const place = p[3] || (entry ? '' : 'wide'), at = entry || parts.at(-1);
        if (/large/.test(place)) at.large = true;
        if (/wide/.test(place)) at.wide = true;
        if (/left|right/.test(place)) at.beside = true;
        const html = picture(p, entry, n++);
        if (/opener|beside/.test(p[3])) book.top = html; else add(html);
      }
    } else if (first.startsWith('> ')) {
      const said = lines.map((l) => l.replace(/^> ?/, '')), who = said.at(-1).startsWith('— ') ? said.pop() : '';
      add(`<blockquote><p>${inline(said.join(' '), book.id)}</p>${who && `<footer>${inline(who, book.id)}</footer>`}</blockquote>`);
    } else if (first.startsWith('|')) {
      const row = (r, t) => `<tr>${cells(r).map((c, i) => `<${i ? t : 'th'}>${inline(c, book.id)}</${i ? t : 'th'}>`).join('')}</tr>`;
      const facts = cells(first)[1] === '';
      add(`<div class="${facts ? 'facts' : 'table'}">${facts ? `<h4>${inline(cells(first)[0], book.id)}</h4>` : ''}<table>${facts ? '' : `<thead>${row(first, 'th')}</thead>`}<tbody>${lines.slice(2).map((r) => row(r, 'td')).join('')}</tbody></table></div>`);
    } else if ((m = /^(- |\d+\. )/.exec(first))) {
      const tag = m[1] === '- ' ? 'ul' : 'ol';
      add(`<${tag}>${lines.map((l) => `<li>${inline(l.replace(/^(- |\d+\. )/, ''), book.id)}</li>`).join('')}</${tag}>`, block);
    } else if (/^\*[^*]+\*$/.test(block)) add(`<p class="kind">${inline(block.slice(1, -1), book.id)}</p>`);
    else add(`<p>${inline(lines.join(' '), book.id)}</p>`, block);
  }
  const half = (p) => p && p.id && !p.large && !p.wide && !p.entries;
  parts.forEach((p, i) => { p.half = half(p) && (parts[i - 1]?.half === 'left' ? 'right' : half(parts[i + 1]) && 'left'); });
  const show = (p) => {
    const cols = p.id && !p.half && !p.beside && p.text > 300 ? ' columns' : '';
    const all = p.entries ?? [], big = all.some((e) => e.large);
    const entries = all.length ? `<div class="entries${all.length === 3 && !big ? ' three' : ''}">${all.map((e) => `<article id="${e.id}"${e.large ? ' class="big"' : ''}>${e.html}</article>`).join('')}</div>` : '';
    return `<section${p.id ? ` id="${p.id}"` : ''}${p.half ? ' class="half"' : ''}><div class="text${cols}">${p.html}</div>${entries}</section>`;
  };
  return { lead: show(parts[0]), rest: parts.slice(1).map(show).join('') };
}

function parse(id, text) {
  const [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text.replace(/\r/g, ''));
  const get = (k) => new RegExp(`^${k}: "(.*)"$`, 'm').exec(head)?.[1] ?? '';
  const parts = [];
  let part = { level: 1, title: get('title'), text: '' };
  parts.push(part);
  for (const line of body.split('\n')) {
    const m = /^(#{2,3}) (.+)/.exec(line);
    if (m) parts.push((part = { level: m[1].length, title: m[2], text: '' }));
    else if (!line.startsWith('![')) part.text += ' ' + line;
  }
  for (const p of parts) p.text = p.text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*|>]|-{3,}/g, ' ').replace(/\s+/g, ' ').trim();
  return { id, title: get('title'), subtitle: get('subtitle'), body: body.trim(), parts, first: /!\[[^\]]*\]\(\.\.\/([^)\s]+)/.exec(body)?.[1] };
}

const grouped = (show) => Object.entries(GROUPS).map(([name, ids]) => `<section><h2>${name}</h2>${show(ids.map((id) => books.find((b) => b.id === id)))}</section>`).join('');

function menu(current) {
  const line = (b) => {
    const here = b.id === current;
    const sub = here ? `<ol>${b.parts.filter((p) => p.level === 2).map((p) => `<li><a href="#/${b.id}/${slug(p.title)}">${esc(p.title)}</a></li>`).join('')}</ol>` : '';
    return `<li><a href="#/${b.id}"${here ? ' aria-current="page"' : ''}>${esc(b.title)}</a>${sub}</li>`;
  };
  $('books').innerHTML = `<div>${grouped((list) => `<ol>${list.map(line).join('')}</ol>`)}</div>`;
}

const close = () => { $('books').classList.remove('open'); $('menu').setAttribute('aria-expanded', 'false'); };

function search(words) {
  const q = words.toLowerCase(), hits = [];
  for (const b of books) for (const p of b.parts) {
    const inTitle = p.title.toLowerCase().includes(q), at = p.text.toLowerCase().indexOf(q);
    if (inTitle || at >= 0) hits.push({ b, p, at, inTitle });
  }
  hits.sort((x, y) => y.inTitle - x.inTitle);
  const show = (t) => esc(t).replace(new RegExp(esc(words).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '<mark>$&</mark>');
  close();
  menu('');
  $('page').className = '';
  $('page').innerHTML = `<h1>Search</h1><p class="sub">${hits.length ? `${hits.length} ${hits.length === 1 ? 'place' : 'places'} in the books` : 'Nobody here has heard of it. Try another word.'}</p>` +
    hits.slice(0, 60).map(({ b, p, at }) => {
      const from = Math.max(0, at - 60);
      return `<div class="hit"><a href="#/${b.id}${p.level > 1 ? '/' + slug(p.title) : ''}">${show(p.title)}</a> <small>${esc(b.title)}</small><p>${from ? '… ' : ''}${show(p.text.slice(from, from + 180))} …</p></div>`;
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
  close();
  menu(b.id);
  document.title = n > 0 ? `${b.title} · Ordaren` : 'The compendium of Ordaren';
  const card = (x) => `<li><a href="#/${x.id}">${x.first ? `<img src="${esc(x.first)}" alt="" loading="lazy">` : ''}<b>${esc(x.title)}</b><span>${esc(x.subtitle)}</span></a></li>`;
  const shelf = n <= 0 ? `<div class="shelves">${grouped((list) => `<ol class="shelf">${list.filter((x) => x !== books[0]).map(card).join('')}</ol>`)}</div>` : '';
  const i = books.indexOf(b), link = (x) => (x ? `<a href="#/${x.id}">${esc(x.title)}</a>` : '<span></span>');
  const { lead, rest } = render(b), top = b.top || '', title = `<div class="title"><h1>${esc(b.title)}</h1><p class="sub">${esc(b.subtitle)}</p></div>`;
  $('page').className = top.includes('"opener"') ? 'has-opener' : '';
  $('page').innerHTML = `<div class="lead">${top}${title}${lead}</div><div class="parts">${rest}</div>${shelf}${i ? `<div class="next">${link(books[i - 1])}${link(books[i + 1])}</div>` : ''}`;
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
