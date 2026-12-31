// The menu on a phone, and the search in the wiki.
const $ = (id) => document.getElementById(id);
const wiki = document.body.dataset.wiki, page = $('page'), text = page.innerHTML;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let list;

$('menu').onclick = () => $('menu').setAttribute('aria-expanded', $('books').classList.toggle('open'));

// The viewer of the 3D models: the link to the full screen follows the chosen model.
page.addEventListener('click', (e) => {
  const a = e.target.closest('a[target="model"]');
  if (a) $('full').href = a.href;
});

$('search').oninput = async () => {
  list ??= fetch(`${wiki}search.json`).then((r) => r.json());
  const pages = await list, words = $('search').value.trim(), q = words.toLowerCase();
  if (q.length < 2) { page.innerHTML = text; return; }
  const hits = pages.map(([url, title, body]) => {
    const t = title.toLowerCase(), at = body.toLowerCase().indexOf(q);
    return { url, title, body, at, rank: t === q ? 0 : t.startsWith(q) ? 1 : t.includes(q) ? 2 : at >= 0 ? 3 : 9 };
  }).filter((h) => h.rank < 9).sort((a, b) => a.rank - b.rank);
  const mark = (s) => esc(s).replace(new RegExp(esc(words).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '<mark>$&</mark>');
  page.innerHTML = `<h1>Search</h1><p>${hits.length ? `${hits.length} ${hits.length === 1 ? 'page' : 'pages'}` : 'No page has this. Try another word.'}</p>` +
    hits.slice(0, 80).map(({ url, title, body, at }) => {
      const from = Math.max(0, at - 60);
      return `<div class="hit"><a href="${wiki}${url}">${mark(title)}</a><p>${from ? '… ' : ''}${mark(body.slice(from, from + 180))} …</p></div>`;
    }).join('');
};
