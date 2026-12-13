// Builds /writeups/ from content/writeups/*.md and refreshes the home page list.
// Usage: npm run build
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'content', 'writeups');
const outDir = join(root, 'writeups');

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- front matter ----------
function parse(file) {
  const raw = readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (val.startsWith('[') && val.endsWith(']')) val = val.slice(1, -1).split(',').map((t) => t.trim()).filter(Boolean);
    meta[key] = val;
  }
  for (const k of ['title', 'date', 'summary', 'tags']) if (!meta[k]) throw new Error(`${file}: missing "${k}"`);
  return { meta, body: m[2] };
}

const fmtDate = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const readMin = (text) => Math.max(1, Math.round(text.split(/\s+/).length / 200));

const posts = readdirSync(srcDir)
  .filter((f) => f.endsWith('.md'))
  .sort()
  .reverse()
  .map((f) => {
    const { meta, body } = parse(join(srcDir, f));
    const slug = f.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-/, '');
    return { slug, meta, body, minutes: readMin(body) };
  })
  .sort((a, b) => (a.meta.date < b.meta.date ? 1 : a.meta.date > b.meta.date ? -1 : 0));

// ---------- shared layout ----------
const themeIcon = `<svg class="icon icon--moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="icon icon--sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;

const layout = ({ title, desc, path, body, active = '' }) => `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}">
    <link rel="canonical" href="https://pratik-subedi.com.np${path}">
    <script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
    <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%230b0d11'/><text x='16' y='22' font-family='monospace' font-size='18' font-weight='700' text-anchor='middle' fill='%236ee7b7'>P</text></svg>">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
    <a class="skip" href="#main">Skip to content</a>
    <header class="header">
        <nav class="nav wrap" aria-label="Main">
            <a href="/" class="nav__logo"><span>~/</span>pratik</a>
            <div class="nav__right">
                <ul class="nav__list" id="nav-menu">
                    <li><a href="/#about" class="nav__link">About</a></li>
                    <li><a href="/#skills" class="nav__link">Skills</a></li>
                    <li><a href="/#work" class="nav__link">Work</a></li>
                    <li><a href="/writeups/" class="nav__link${active === 'writeups' ? ' is-active' : ''}"${active === 'writeups' ? ' aria-current="page"' : ''}>Write-ups</a></li>
                    <li><a href="/#contact" class="nav__link nav__link--cta">Contact</a></li>
                </ul>
                <button class="theme-toggle" id="theme-toggle" type="button" aria-label="Switch to light theme">${themeIcon}</button>
                <button class="nav__toggle" id="nav-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="nav-menu"><span></span><span></span></button>
            </div>
        </nav>
    </header>
    <main id="main">
${body}
    </main>
    <footer class="footer">
        <div class="wrap footer__inner">
            <p>© <span id="year">2026</span> Pratik Subedi</p>
            <a href="#main">Back to top ↑</a>
        </div>
    </footer>
    <script src="/assets/js/main.js"></script>
</body>
</html>
`;

const chips = (tags) => tags.map((t) => `<a class="chip" href="/writeups/?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('');

// ---------- list page ----------
const tagCounts = {};
posts.forEach((p) => p.meta.tags.forEach((t) => (tagCounts[t] = (tagCounts[t] || 0) + 1)));
const tagList = Object.keys(tagCounts).sort();

const listBody = `
        <section class="wrap page">
            <header class="page__head">
                <p class="section__index">Write-ups</p>
                <h1 class="page__title">Bug bounty reports &amp; write-ups</h1>
                <p class="page__lead">Findings I have permission to publish, written up from what I actually reproduced.</p>
            </header>
            <div class="layout">
                <ol class="posts" id="posts">
${posts.map((p) => `                    <li class="post-item" data-tags="${esc(p.meta.tags.join(' '))}">
                        <p class="post-item__meta"><time datetime="${esc(p.meta.date)}">${fmtDate(p.meta.date)}</time><span>${p.minutes} min</span>${p.meta.bounty ? `<span class="bounty">${esc(p.meta.bounty)} bounty</span>` : ''}</p>
                        <div>
                            <h2 class="post-item__title"><a href="/writeups/${p.slug}/">${esc(p.meta.title)}</a></h2>
                            <p class="post-item__tags">${chips(p.meta.tags)}</p>
                            <p class="post-item__summary">${esc(p.meta.summary)}</p>
                        </div>
                    </li>`).join('\n')}
                </ol>
                <aside class="sidebar" aria-label="Categories">
                    <h2 class="sidebar__title">Categories</h2>
                    <ul class="sidebar__list" id="tag-filter">
                        <li><button type="button" class="tag-btn is-active" data-tag="">All <span>${posts.length}</span></button></li>
${tagList.map((t) => `                        <li><button type="button" class="tag-btn" data-tag="${esc(t)}">${esc(t)} <span>${tagCounts[t]}</span></button></li>`).join('\n')}
                    </ul>
                </aside>
            </div>
        </section>
        <script>
        (function () {
            var items = document.querySelectorAll('.post-item');
            var btns = document.querySelectorAll('.tag-btn');
            function apply(tag) {
                items.forEach(function (li) {
                    li.hidden = !!tag && li.dataset.tags.split(' ').indexOf(tag) === -1;
                });
                btns.forEach(function (b) { b.classList.toggle('is-active', b.dataset.tag === tag); });
            }
            btns.forEach(function (b) {
                b.addEventListener('click', function () {
                    var tag = b.dataset.tag;
                    history.replaceState(null, '', tag ? '?tag=' + encodeURIComponent(tag) : location.pathname);
                    apply(tag);
                });
            });
            apply(new URLSearchParams(location.search).get('tag') || '');
        })();
        </script>`;

// ---------- post pages ----------
const factRows = [
  ['Program', 'program'], ['Weakness', 'weakness'], ['Severity', 'severity'], ['Bounty', 'bounty'],
  ['Status', 'status'], ['Reported', 'reported'], ['Resolved', 'resolved'], ['Disclosed', 'disclosed'],
];

const postBody = (p) => {
  const m = p.meta;
  const facts = factRows.filter(([, k]) => m[k]).map(([label, k]) => {
    const v = /^\d{4}-\d{2}-\d{2}$/.test(m[k]) ? fmtDate(m[k]) : m[k];
    return `                    <div${k === 'bounty' ? ' class="facts__bounty"' : ''}><dt>${label}</dt><dd>${esc(v)}</dd></div>`;
  }).join('\n');
  return `
        <article class="wrap post">
            <a class="back" href="/writeups/">← All write-ups</a>
            <header class="post__head">
                <p class="post-item__meta"><time datetime="${esc(m.date)}">${fmtDate(m.date)}</time><span>${p.minutes} min read</span></p>
                <h1 class="post__title">${esc(m.title)}</h1>
                <p class="post-item__tags">${chips(m.tags)}</p>
                <dl class="facts">
${facts}
                </dl>
                ${m.report_url ? `<p class="post__source"><a href="${esc(m.report_url)}" target="_blank" rel="noopener">View the public report on ${esc(m.platform || 'the platform')} ↗</a></p>` : ''}
            </header>
            <div class="prose">
${marked.parse(p.body)}
            </div>
        </article>`;
};

// ---------- write ----------
if (existsSync(outDir)) rmSync(outDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

writeFileSync(join(outDir, 'index.html'), layout({
  title: 'Write-ups — Pratik Subedi',
  desc: 'Bug bounty reports and write-ups by Pratik Subedi.',
  path: '/writeups/', body: listBody, active: 'writeups',
}));

for (const p of posts) {
  mkdirSync(join(outDir, p.slug), { recursive: true });
  writeFileSync(join(outDir, p.slug, 'index.html'), layout({
    title: `${p.meta.title} — Pratik Subedi`,
    desc: p.meta.summary,
    path: `/writeups/${p.slug}/`, body: postBody(p), active: 'writeups',
  }));
}

// ---------- home page list ----------
const homePath = join(root, 'index.html');
const home = readFileSync(homePath, 'utf8');
const start = '<!-- writeups:start -->';
const end = '<!-- writeups:end -->';
if (home.includes(start) && home.includes(end)) {
  const cards = posts.slice(0, 3).map((p) => `                <a class="project reveal" href="/writeups/${p.slug}/">
                    <span class="project__tag">${esc(p.meta.tags[0])}${p.meta.bounty ? ` <b class="bounty">${esc(p.meta.bounty)} bounty</b>` : ''}</span>
                    <h3 class="project__title">${esc(p.meta.title)}</h3>
                    <p class="project__text">${esc(p.meta.summary)}</p>
                    <span class="project__link">Read write-up →</span>
                </a>`).join('\n');
  const next = home.slice(0, home.indexOf(start) + start.length) + '\n' + cards + '\n                ' + home.slice(home.indexOf(end));
  writeFileSync(homePath, next);
}

console.log(`Built ${posts.length} write-ups: ${posts.map((p) => p.slug).join(', ')}`);
