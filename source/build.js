// Builds ../index.html from the files in this folder.   Usage: node source/build.js
// Everything is inlined (styles, fonts, figures, data, script) so the page works as one file
// next to the ceps/ folder, online or opened from disk.
const fs = require('fs'), path = require('path');
const here = __dirname, root = path.join(here, '..');
const read = f => fs.readFileSync(path.join(here, f), 'utf8');
const meta = JSON.parse(read('meta.json'));
for (const f of meta.companions) if (!fs.existsSync(path.join(root, f))) throw new Error('missing companion file ' + f);

const data = f => {
  const t = read('data/' + f).trim();
  JSON.parse(t);
  if (/<\/script|<!--/i.test(t)) throw new Error('unsafe text in ' + f);
  const bad = [...t.matchAll(/"url":"([^"]*)"/g)].map(m => m[1]).find(u => !/^https?:\/\//i.test(u));
  if (bad) throw new Error(f + ': non-http link in data: ' + bad);
  return t;
};
// The data must still add up as this edition does (meta.json "expect"); a slip in an edit stops the build here.
// For a new edition, update "expect" from the new sources first.
(function validate() {
  const J = f => JSON.parse(read('data/' + f)), C = J('cells.json'), W = J('workbook.json'), I = J('iceberg.json'), P = J('policy.json');
  const e = meta.expect, errs = [], say = (ok, msg) => { if (!ok) errs.push(msg); };
  const entries = C.map((c, i) => c.status ? i : -1).filter(i => i >= 0), isEntry = i => Number.isInteger(i) && !!C[i]?.status;
  say(entries.length === e.entries, 'Green Wall entries: ' + entries.length + ', expected ' + e.entries);
  say(C.length - entries.length === e.sectors, 'sector headings: ' + (C.length - entries.length));
  for (const [s, n] of Object.entries(e.statuses)) say(C.filter(c => c.status === s).length === n, s + ': ' + C.filter(c => c.status === s).length + ', expected ' + n);
  say(C.every(c => !c.status || e.statuses[c.status] != null), 'a status outside the four known ones');
  say(Object.keys(W.tiles).length === e.entries && Object.keys(W.tiles).every(k => isEntry(+k)), 'workbook records do not match the Green Wall entries');
  const govRefs = new Set(Object.values(W.tiles).flatMap(t => (t.governance || []).map(g => g.ref)));
  for (const k of ['law', 'group', 'body']) say(I.tiles.filter(t => t.kind === k).length === e.iceberg[k], 'Iceberg ' + k + ' boxes: ' + I.tiles.filter(t => t.kind === k).length);
  say(I.sectors.length === e.sectors, 'Iceberg sectors: ' + I.sectors.length);
  say(I.sectors.reduce((a, s) => a + s.laws, 0) === e.laws, 'Iceberg sector laws add to ' + I.sectors.reduce((a, s) => a + s.laws, 0));
  say(I.sectors.reduce((a, s) => a + s.mandates, 0) === e.mandates, 'Iceberg sector mandates add to ' + I.sectors.reduce((a, s) => a + s.mandates, 0));
  const ids = new Set(I.tiles.map(t => t.id));
  for (const t of I.tiles) {
    const j = I.joins[t.id] || {};
    if (j.law != null) say(isEntry(j.law), t.id + ' joins a missing entry ' + j.law);
    for (const r of j.refs || []) say(govRefs.has(r), t.id + ' joins a missing governance record ' + r);
    if (t.kind === 'body') say(ids.has(t.group), t.id + ' has no law group');
  }
  for (const s of P.sections) { for (const l of s.laws) say(isEntry(l), 'a finding names a missing entry ' + l); for (const b of s.bodies) say(ids.has(b), 'a finding names a missing box ' + b); }
  for (const n of P.comparisons) for (const l of n.laws || []) say(isEntry(l), 'a note names a missing entry ' + l);
  // shared links name laws and bodies (app.js): the names must be unique
  const slug = v => v.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  const lawSlugs = entries.map(i => slug(W.tiles[i].law.text.split('\n')[0]));
  say(new Set(lawSlugs).size === lawSlugs.length, 'two laws share a link name');
  const byId = new Map(I.tiles.map(t => [t.id, t])), base = I.tiles.filter(t => t.kind === 'body').map(t => [t, slug(t.label) + '-in-' + slug(byId.get(t.group).label)]);
  const seen = new Map(); for (const [, b] of base) seen.set(b, (seen.get(b) || 0) + 1);
  const bodySlugs = base.map(([t, b]) => seen.get(b) > 1 ? b + '-' + t.sector.toLowerCase() : b);
  say(new Set(bodySlugs).size === bodySlugs.length, 'two bodies share a link name');
  if (errs.length) throw new Error('the data no longer adds up (' + e.edition + '):\n  ' + errs.join('\n  '));
})();
const [y, m, d] = meta.updated.split('-').map(Number);
const pretty = d + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1] + ' ' + y;
const people = [meta.person, meta.company];
for (const o of [...people, { url: meta.repo }]) if (o.url && !/^https:\/\/[^\s"'<>]+$/.test(o.url)) throw new Error('maker and repository links must be plain https addresses: ' + o.url);
const aLink = (o, rel) => o.url ? '<a class="quiet" href="' + o.url + '" target="_blank" rel="' + (rel || 'noopener') + '">' + o.name + '</a>' : o.name;
const mdLink = o => o.url ? '[' + o.name + '](' + o.url + ')' : o.name;
// the maker's own marks, shown small and quiet: a one-colour symbol and the wordmark
const fpSymbol = read('brand/futureproof-symbol.svg').trim().replace('<svg ', '<svg class="fpMark" aria-hidden="true" ').replace(/\n/g, '');
const fpLogo = read('brand/futureproof-solutions.svg').trim();
const fill = s => s.split('{{UPDATED_ISO}}').join(meta.updated).split('{{UPDATED}}').join(pretty).split('{{URL}}').join(meta.url).split('{{REPO}}').join(meta.repo || '').split('{{MAKER}}').join(meta.maker)
  .split('{{MAKER_HTML}}').join(aLink(people[0], 'author noopener') + ' (' + aLink(people[1]) + ')').split('{{MAKER_JSON}}').join(JSON.stringify(people).replace(/\\/g, '\\\\').replace(/'/g, "\\'"))
  .split('{{FP_SYMBOL}}').join(fpSymbol).split('{{FP_LOGO}}').join(fpLogo);
// the fonts go in as WOFF2, packed here from the TrueType files (woff2.js checks every table comes back unchanged)
const { pack } = require('./woff2.js');
const face = (file, weight) => `@font-face { font-family: "Instrument Sans"; font-style: normal; font-weight: ${weight}; font-display: swap; src: url(data:font/woff2;base64,${pack(fs.readFileSync(path.join(here, 'fonts', file))).toString('base64')}) format("woff2") }`;

const title = meta.name + ' · Independent guide to the CEPS dataset of EU digital laws';
const desc = 'An independent interactive guide to the CEPS dataset of EU digital laws (Zenner and Marcus, 2026, Fifth Edition): 171 applicable laws and 677 governance mandates, searchable by law, sector and body.';
const mark = read('brand/logo-mark.svg').trim(), sprite = read('brand/icons.svg').trim();
const icon = 'data:image/svg+xml,' + encodeURIComponent(mark.replace(/\n/g, ''));
const inlineMark = mark.replace('role="img" aria-label="EU Digital Policy"', 'class="mark" aria-hidden="true"').replace(/\n/g, '');
const out = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="author" content="${meta.maker}">
<meta name="theme-color" content="#1c4238">
<link rel="canonical" href="${meta.url}">
<link rel="icon" href="${icon}">
<link rel="apple-touch-icon" href="assets/touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${meta.name}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${meta.url}">
<meta property="og:image" content="${meta.url}social-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${meta.name}: 171 applicable EU digital laws, 89 marked for revision, 677 governance mandates.">
<meta property="article:modified_time" content="${meta.updated}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${desc}">
<meta name="twitter:image" content="${meta.url}social-card.png">
<style>
${face('InstrumentSans-Regular.ttf', 400)}
${face('InstrumentSans-Bold.ttf', 700)}
${read('styles.css')}
</style>
</head>
<body>
${sprite}
${fill(read('shell.html')).split('{{LOGO}}').join(inlineMark)}
<div id="statusDefs">
${read('figures/status-definitions.html')}
</div>
<template id="wallTpl">
${read('figures/green-wall.html')}
</template>
<template id="iceTpl">
${read('figures/governance-iceberg.html')}
</template>
<script type="application/json" id="d-cells">${data('cells.json')}</script>
<script type="application/json" id="d-workbook">${data('workbook.json')}</script>
<script type="application/json" id="d-ice">${data('iceberg.json')}</script>
<script type="application/json" id="d-policy">${data('policy.json')}</script>
<script>
${fill(read('app.js'))}
</script>
</body>
</html>
`;
const target = path.join(root, 'index.html');
fs.writeFileSync(target + '.tmp', out, 'utf8');
fs.renameSync(target + '.tmp', target);

// brand files for reuse: the mark, the icon sprite and a sheet that shows both
const assets = path.join(root, 'assets');
fs.mkdirSync(assets, { recursive: true });
fs.writeFileSync(path.join(assets, 'logo-mark.svg'), mark + '\n', 'utf8');
fs.writeFileSync(path.join(assets, 'icons.svg'), sprite + '\n', 'utf8');
const names = [...sprite.matchAll(/id="i-([a-z]+)"/g)].map(x => x[1]);
fs.writeFileSync(path.join(assets, 'brand.html'), `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.name} · logo and icons</title>
<style>
@font-face { font-family: "Instrument Sans"; font-weight: 400; src: url(../source/fonts/InstrumentSans-Regular.ttf) }
@font-face { font-family: "Instrument Sans"; font-weight: 700; src: url(../source/fonts/InstrumentSans-Bold.ttf) }
* { box-sizing: border-box; margin: 0 }
body { padding: 48px; color: #152a25; font: 400 16px/1.4 "Instrument Sans", system-ui, sans-serif; -webkit-font-smoothing: antialiased }
h1 { margin: 40px 0 16px; font-size: 20px }
.lockup { display: flex; align-items: center; gap: 28px; font-size: 104px; font-weight: 700; letter-spacing: -.03em; line-height: 1; white-space: nowrap }
.lockup svg { flex: none; width: 150px; height: 150px }
.grid { display: grid; grid-template-columns: repeat(6, 176px); gap: 12px }
.grid div { display: grid; justify-items: center; gap: 14px; padding: 26px 8px 18px; border: 1px solid #d8e0d9; border-radius: 10px; background: #fff; color: #40544b; font-size: 15px }
.ic { width: 44px; height: 44px; color: #152a25; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round }
:root[data-only] body { padding: 0 } :root[data-only] h1 { display: none }
:root[data-only=mark] :is(.lockup span, .icons), :root[data-only=lockup] .icons, :root[data-only=icons] .lockup { display: none }
:root[data-only=mark] .lockup svg { width: 512px; height: 512px }
:root[data-only=lockup] .lockup { padding: 40px 44px } :root[data-only=icons] .icons { padding: 24px; background: #fdfefc }
</style>
${sprite}
<script>if (location.hash) document.documentElement.dataset.only = location.hash.slice(1)</script>
<h1>Logo</h1>
<div class="lockup">${mark.replace(/\n/g, '')}<span>${meta.name}</span></div>
<div class="icons"><h1>Icons</h1><div class="grid">${names.map(n => '<div><svg class="ic"><use href="#i-' + n + '"/></svg>' + n + '</div>').join('')}</div></div>
</html>
`, 'utf8');

// keep the README's date line in step with the page
const readme = path.join(root, 'README.md');
if (fs.existsSync(readme)) {
  const before = fs.readFileSync(readme, 'utf8'), after = before.replace(/(\*\*Guide last updated:\*\* )[^\n]*/, '$1' + pretty)
    .replace(/(- \*\*EU Digital Policy \(this guide\):\*\* made by )[^\n]*/, '$1' + mdLink(people[0]) + ' (' + mdLink(people[1]) + ').');
  if (after !== before) fs.writeFileSync(readme, after, 'utf8');
}
console.log('wrote index.html', (out.length / 1048576).toFixed(2) + ' MB', '· updated', pretty);
