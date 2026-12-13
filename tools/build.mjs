// Builds the whole site from content/writeups/*.md:
//   /index.html                 home: headline, stats, one card per write-up
//   /writeups/<slug>/index.html one page per write-up
//   /writeups/index.html        redirect to the home page
// Usage: npm run build
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'content', 'writeups');
const outDir = join(root, 'writeups');
const SITE = 'https://pratik-subedi.com.np';
const HACKERONE_PROFILE = 'https://hackerone.com/hillybott';
const GITHUB_PROFILE = 'https://github.com/hillybot-hub';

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
const dollars = (s) => Number(String(s || '').replace(/[^0-9.]/g, '')) || 0;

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

const layout = ({ title, desc, path, body }) => `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}">
    <meta name="theme-color" content="#212529">
    <link rel="canonical" href="${SITE}${path}">
    <script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
    <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%23212529'/><text x='16' y='22' font-family='monospace' font-size='18' font-weight='700' text-anchor='middle' fill='%236ee7b7'>P</text></svg>">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inconsolata:wght@400;500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
    <a class="skip" href="#main">Skip to content</a>
    <nav class="topbar" aria-label="Main">
        <a href="/" class="topbar__home">Home</a>
        <button class="theme-toggle" id="theme-toggle" type="button" aria-label="Switch to light theme">${themeIcon}</button>
    </nav>
    <main id="main">
${body}
    </main>
    <footer class="footer">
        <p>© <span id="year">2026</span> Pratik Subedi</p>
    </footer>
    <script src="/assets/js/main.js"></script>
</body>
</html>
`;

// ---------- home page ----------
const totalBounty = posts.reduce((n, p) => n + dollars(p.meta.bounty), 0);
const platforms = new Set(posts.map((p) => p.meta.platform).filter(Boolean));
const stats = [
  totalBounty > 0 && [`$${totalBounty.toLocaleString('en-US')}`, 'in bounties'],
  [String(posts.length), posts.length === 1 ? 'write-up' : 'write-ups'],
  platforms.size > 0 && [String(platforms.size), platforms.size === 1 ? 'platform' : 'platforms'],
].filter(Boolean);

const sevWord = (p) => (p.meta.severity || '').split(' ')[0];

const card = (p) => {
  const bits = [p.meta.program, p.meta.bounty && `<span class="bounty">${esc(p.meta.bounty)} bounty</span>`, p.meta.status].filter(Boolean);
  const sev = sevWord(p);
  return `                <a class="card" href="/writeups/${p.slug}/">
                    <h2 class="card__title">${esc(p.meta.title)}${sev ? ` <span class="badge">${esc(sev)}</span>` : ''}</h2>
                    <p class="card__meta">${bits.map((b) => (b.startsWith('<') ? b : esc(b))).join(' · ')}</p>
                    <p class="card__text">${esc(p.meta.summary)}</p>
                </a>`;
};

const homeBody = `
        <header class="hero">
            <h1 class="hero__title">Bug Bounty <span class="nw">Write-ups <span aria-hidden="true">🔍</span></span></h1>
            <p class="hero__sub">Real reports, written up from what I actually reproduced</p>
            <p class="hero__note">By Pratik Subedi, web developer and bug bounty hunter. Only findings I'm allowed to publish.</p>
            <div class="stats">
${stats.map(([n, label]) => `                <div class="stat"><strong>${esc(n)}</strong><span>${esc(label)}</span></div>`).join('\n')}
            </div>
        </header>
        <section class="cards" aria-label="Write-ups">
${posts.map(card).join('\n')}
        </section>
        <section class="find">
            <p class="find__title">Find me:</p>
            <p class="find__links">
                <a href="${HACKERONE_PROFILE}" target="_blank" rel="noopener">HackerOne</a>
                <a href="${GITHUB_PROFILE}" target="_blank" rel="noopener">GitHub</a>
            </p>
        </section>`;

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
        <article class="post">
            <a class="back" href="/">← Home</a>
            <header class="post__head">
                <p class="post__meta"><time datetime="${esc(m.date)}">${fmtDate(m.date)}</time> · ${p.minutes} min read</p>
                <h1 class="post__title">${esc(m.title)}</h1>
                <p class="chips">${m.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</p>
                <dl class="facts">
${facts}
                </dl>
                ${m.affected_url ? `<p class="post__source"><a href="${esc(m.affected_url)}" target="_blank" rel="noopener">${esc(m.affected_label || 'Where the bug was')} ↗</a></p>` : ''}
                ${m.report_url ?`<p class="post__source"><a href="${esc(m.report_url)}" target="_blank" rel="noopener">View the ${m.report_public === 'no' ? '' : 'public '}report on ${esc(m.platform || 'the platform')} ↗</a></p>` : ''}
            </header>
            <div class="prose">
${marked.parse(p.body)}
            </div>
        </article>`;
};

// ---------- write ----------
if (existsSync(outDir)) rmSync(outDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

writeFileSync(join(root, 'index.html'), layout({
  title: 'Bug Bounty Write-ups — Pratik Subedi',
  desc: 'Bug bounty reports and write-ups by Pratik Subedi, written from what was actually reproduced.',
  path: '/', body: homeBody,
}));

// The old list page now just points at the home page.
writeFileSync(join(outDir, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>Write-ups</title>
<meta http-equiv="refresh" content="0; url=/"><link rel="canonical" href="${SITE}/"></head>
<body><a href="/">Write-ups are on the home page.</a></body></html>
`);

for (const p of posts) {
  mkdirSync(join(outDir, p.slug), { recursive: true });
  writeFileSync(join(outDir, p.slug, 'index.html'), layout({
    title: `${p.meta.title} — Pratik Subedi`,
    desc: p.meta.summary,
    path: `/writeups/${p.slug}/`, body: postBody(p),
  }));
}

console.log(`Built ${posts.length} write-ups: ${posts.map((p) => p.slug).join(', ')}`);
