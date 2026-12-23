// Builds ../index.html from the files in this folder.   Usage: node source/build.js
// Everything is inlined (styles, fonts, figures, data, script) so the page works as one file
// next to the ceps/ folder, online or opened from disk.
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const here = __dirname, root = path.join(here, '..');
const read = f => fs.readFileSync(path.join(here, f), 'utf8');
const meta = JSON.parse(read('meta.json'));
// the four CEPS files must be the ones CEPS published for this edition, byte for byte, and the data files the reviewed ones
// (meta.json "expect.files"); after an intended change to a data file, enter the new SHA-256 the message gives
for (const f of meta.companions) if (!meta.expect.files[f]) throw new Error('meta.json expect.files lacks ' + f);
for (const [f, want] of Object.entries(meta.expect.files)) {
  if (!fs.existsSync(path.join(root, f))) throw new Error('missing file ' + f);
  const got = createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex');
  if (got !== want) throw new Error(f + ' is not the recorded file: its SHA-256 is ' + got + ', meta.json has ' + want);
}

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
  // every other reference from one data file to another
  const byBox = new Map(I.tiles.map(t => [t.id, t])), entryOf = t => I.joins[t.id]?.law;
  for (const t of I.tiles) {
    say(!!I.joins[t.id], t.id + ' has no join');
    if (t.kind === 'group') say(I.tiles.some(l => l.kind === 'law' && entryOf(l) === entryOf(t)), t.id + ' has no law box');
    if (t.kind === 'body') { const own = new Set((W.tiles[entryOf(byBox.get(t.group) || t)]?.governance || []).map(g => g.ref)); for (const r of I.joins[t.id]?.refs || []) say(own.has(r), t.id + ' joins ' + r + ', a record of another law'); }
  }
  for (const id of Object.keys(I.joins)) say(ids.has(id), 'a join for a missing box ' + id);
  for (const f of I.flags) {
    if (f.tile) say(ids.has(f.tile), 'a flag names a missing box ' + f.tile);
    if (f.law != null) say(isEntry(f.law), 'a flag names a missing entry ' + f.law);
    if (f.ref) say(govRefs.has(f.ref) || f.ref === 'K99', 'a flag names a missing record ' + f.ref);   // K99 is Table 4's cell of totals
  }
  for (const [k, list] of Object.entries(I.bodyMentions)) { say(isEntry(+k), 'bodyMentions names a missing entry ' + k); for (const b of list) say(ids.has(b), 'bodyMentions names a missing box ' + b); }
  for (const n of P.comparisons) { for (const x of n.findings || []) say(P.sections.some(s => s.number === x), 'a note names a missing finding ' + x); for (const x of n.passages || []) say(P.sections[x] && !P.sections[x].number, 'a note names a missing passage ' + x); }
  // the arithmetic of the figures and tables, and the three numbers written into the page
  const F1 = P.charts['1'], rows = F1.tables[1].rows, num = v => String(v).split('+').reduce((a, x) => a + Number(x), 0), sum = (r, n) => r.reduce((a, x) => a + num(x[n]), 0);
  say(rows.length === F1.series.years.length && rows.every((r, i) => parseInt(r[0], 10) === F1.series.years[i] && r[2] === F1.series.cumulative[i] && r[2] === (i ? rows[i - 1][2] : 0) + r[1]), 'Figure 1: a year does not add up');
  say(F1.series.cumulative.at(-1) === e.laws, 'Figure 1 ends at ' + F1.series.cumulative.at(-1));
  const revised = Number(P.tables[0].parts[0].rows[1][1]), pending = Number(P.tables[0].parts[0].rows[2][1]);
  const totals = [e.laws, revised, pending, e.laws, revised];
  P.charts['4'].tables.forEach((x, j) => say(sum(x.rows, 1) === totals[j], 'Figure 4, table ' + (j + 1) + ' adds to ' + sum(x.rows, 1) + ', expected ' + totals[j]));
  [...P.tables[3].parts, ...P.tables[4].parts].forEach((x, j) => say(JSON.stringify(x.rows) === JSON.stringify(P.charts['4'].tables[j].rows), 'the overview table and Figure 4 differ: ' + x.title));
  const T2 = P.tables[1].parts[0].rows, T3 = P.tables[2].parts[0].rows;
  say(sum(T2.slice(0, -1), 1) === e.mandates && T2.at(-1)[1] === e.mandates, 'Table 2: the mandates add to ' + sum(T2.slice(0, -1), 1));
  say(sum(T3.slice(0, -1), 1) === T3.at(-1)[1], 'the Commission functions add to ' + sum(T3.slice(0, -1), 1));
  const shown = [...read('shell.html').matchAll(/<strong>(\d+)<\/strong>/g)].map(x => +x[1]);
  say(shown.join() === [e.laws, revised, e.mandates].join(), 'the key figures on the opening page read ' + shown.join(', '));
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
/* ---------- languages: one file per language in i18n/; English is the reference, and a listed language must be complete ---------- */
// EDP_LANGS=en,fr builds languages that are not published yet, for testing; publish.js never sets it
const LANGS = process.env.EDP_LANGS ? process.env.EDP_LANGS.split(',') : meta.languages || ['en'];
if (LANGS[0] !== 'en') throw new Error('meta.json languages must start with "en"');
const i18n = Object.fromEntries(LANGS.map(l => [l, JSON.parse(read('i18n/' + l + '.json'))]));
const EN = i18n.en;
// the guide's own text in the data files that each other language translates (app.js reads it with tx(key))
function textKeys() {
  const J = f => JSON.parse(read('data/' + f)), W = J('workbook.json'), I = J('iceberg.json'), P = J('policy.json'), out = {};
  const put = (k, v) => { if (v != null && v !== '') out[k] = v; };
  for (const [s, x] of Object.entries(W.sectors)) put('sector.' + s, x.text);
  for (const x of I.sectors) put('iceSector.' + x.sector, x.label);
  for (const x of I.tiles) { put('category.' + x.category, x.category); put('classification.' + x.classification, x.classification); }
  for (const x of W.bodyTypes?.items || []) put('type.' + x.mark, x.name);
  I.flags.forEach((f, j) => put('flag.' + j, f.note));
  for (const [id, j] of Object.entries(I.joins)) put('join.' + id, j.note);
  put('ice.countDifference', I.countDifference);
  P.comparisons.forEach((c, j) => { put('comparison.' + j + '.title', c.title); put('comparison.' + j + '.text', c.text); });
  P.sections.forEach((s, i) => { put('section.' + i + '.group', s.group); put('section.' + i + '.title', s.title); put('section.' + i + '.text', s.text); });
  for (const [k, c] of Object.entries(P.charts)) { put('chart.' + k + '.alt', c.alt); put('chart.' + k + '.redrawn', c.redrawn); (c.notes || []).forEach((n, j) => put('chart.' + k + '.notes.' + j, n)); }
  P.tables.forEach((x, k) => put('table.' + k + '.note', x.note));
  P.tables.forEach((x, k) => put('table.' + k + '.title', x.title));
  // the labels of the overview tables and of the figures' data tables (their numbers stay as they are)
  const tableKeys = (key, p) => { put(key + '.title', p.title); (p.columns || []).forEach((c, n) => put(key + '.h' + n, c)); p.rows.forEach((r, m) => r.forEach((c, n) => { if (/[A-Za-z]/.test(String(c))) put(key + '.' + m + '.' + n, String(c)); })); };
  P.tables.forEach((x, k) => x.parts.forEach((p, j) => tableKeys('table.' + k + '.' + j, p)));
  for (const [k, c] of Object.entries(P.charts)) (c.tables || []).forEach((tb, j) => tableKeys('chart.' + k + '.t' + j, tb));
  // the guide's notes on single workbook records, by where each sits (app.js reads the same keys)
  for (const [i, tile] of Object.entries(W.tiles)) for (const [kind, r] of Object.entries(tile)) (Array.isArray(r) ? r : [r]).forEach((x, j) => { if (x && typeof x === 'object') put('recCmp.' + i + '.' + kind + (Array.isArray(r) ? '.' + j : ''), x.comparison); });
  // short CEPS wording shown verbatim in English, with the guide's translation under it (Bo's decision B, 2026-12-18)
  P.sections.forEach((s, i) => put('gloss.heading.' + i, s.heading));
  for (const [k, c] of Object.entries(P.charts)) { put('gloss.chart.' + k + '.title', c.title); put('gloss.chart.' + k + '.caption', c.caption); put('gloss.chart.' + k + '.footnote', c.footnote); }
  const figDefs = [...read('figures/status-definitions.html').matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)];
  for (const [, s, d] of figDefs) put('gloss.statusFig.' + s, d.trim());
  for (const x of W.statusKey?.items || []) put('gloss.statusWb.' + x.status, x.text);
  for (const [s, x] of Object.entries(W.sectors)) put('gloss.sector.' + s, (x.notes || []).join(' '));
  put('gloss.ice.counting', I.counting); put('gloss.ice.reading', I.reading);
  for (const x of W.bodyTypes?.items || []) put('gloss.type.' + x.mark, x.text);
  for (const [kind, k] of Object.entries(W.recordKeys || {})) for (const x of k.items) put('gloss.key.' + kind + '.' + x.status, x.text);
  delete out['category.undefined']; delete out['classification.undefined'];
  return out;
}
(function checkLanguages() {
  const errs = [], holes = v => [...String(v).matchAll(/\{(\w+)\}/g)].map(x => x[1]).sort().join(',');
  // every key the code asks for exists in English
  const code = read('app.js') + read('shell.html'), used = new Set([...code.matchAll(/\b(?:t|tn|tNodes|say)\('([A-Za-z0-9.]+)'/g), ...code.matchAll(/data-t="([A-Za-z0-9.]+)"|\{\{t:([A-Za-z0-9.]+)\}\}|:([a-z]+\.[A-Za-z0-9.]+)(?=[;"])/g)].map(x => x[1] || x[2] || x[3]));
  for (const p of ['status.app', 'status.upd', 'status.proc', 'status.plan', 'view.overview', 'view.laws', 'view.wall', 'view.iceberg', 'view.sources']) used.add(p);   // keys built from a prefix in app.js
  for (const k of used) if (!k.endsWith('.') && !(k in EN.ui)) errs.push('en: the code uses "' + k + '", which en.json lacks');
  const texts = textKeys();
  for (const l of LANGS) {
    const f = i18n[l], cats = new Intl.PluralRules(f.locale).resolvedOptions().pluralCategories;
    for (const p of ['lang', 'name', 'htmlLang', 'locale', 'pickLabel', 'ui']) if (!f[p]) errs.push(l + ': missing "' + p + '"');
    if (f.lang !== l) errs.push(l + ': its "lang" is ' + f.lang);
    for (const [k, v] of Object.entries(EN.ui)) {
      const w = f.ui?.[k];
      if (w == null || (w === '' && EN.ui?.[k] !== ' ')) { errs.push(l + ': missing string "' + k + '"'); continue; }   // an empty string is allowed only where English has a bare space (Chinese needs none)
      if (typeof v === 'string') { if (typeof w !== 'string') errs.push(l + ': "' + k + '" must be text'); else if (holes(w) !== holes(v)) errs.push(l + ': "' + k + '" has {' + holes(w) + '}, English has {' + holes(v) + '}'); continue; }
      if (typeof w !== 'object') { errs.push(l + ': "' + k + '" must have plural forms'); continue; }
      for (const c of ['one', 'other']) if (cats.includes(c) && !w[c]) errs.push(l + ': "' + k + '" lacks its "' + c + '" form');
      for (const [c, s] of Object.entries(w)) if (holes(s) !== holes(v.other) && !(c === 'one' && holes(s) === holes(v.other.replace(/\{n\}/g, '')))) errs.push(l + ': "' + k + '.' + c + '" has {' + holes(s) + '}, English has {' + holes(v.other) + '}');
    }
    for (const k of Object.keys(f.ui || {})) if (!(k in EN.ui)) errs.push(l + ': "' + k + '" is not an English key (stale?)');
    if (l === 'en') continue;
    for (const k of Object.keys(texts)) if (!f.text?.[k]) errs.push(l + ': missing text "' + k + '"');
    for (const k of Object.keys(f.text || {})) if (!(k in texts)) errs.push(l + ': text "' + k + '" matches nothing in the data (stale?)');
  }
  if (errs.length) throw new Error('the language files are not complete:\n  ' + errs.slice(0, 40).join('\n  ') + (errs.length > 40 ? '\n  … and ' + (errs.length - 40) + ' more' : ''));
})();
if (process.argv[2] === '--text-keys') { fs.writeFileSync(process.argv[3], JSON.stringify(textKeys(), null, 1)); console.log('wrote', Object.keys(textKeys()).length, 'text keys'); process.exit(0); }
const i18nJson = JSON.stringify({ langs: LANGS, ...Object.fromEntries(LANGS.map(l => [l, i18n[l]])) });
if (/<\/script|<!--/i.test(i18nJson)) throw new Error('unsafe text in the language files');
const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const [y, m, d] = meta.updated.split('-').map(Number);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], prettyOf = iso => { const [a, b, c] = iso.split('-').map(Number); return c + ' ' + MONTHS[b - 1] + ' ' + a; };
const pretty = prettyOf(meta.updated);
const CITATION = 'Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS.';
const people = [meta.person, meta.company];
for (const l of LANGS) if (i18n[l].companyUrl && !/^https:\/\/[^\s"'<>]+$/.test(i18n[l].companyUrl)) throw new Error(l + ': companyUrl must be a plain https address');
for (const o of [...people, { url: meta.repo }]) if (o.url && !/^https:\/\/[^\s"'<>]+$/.test(o.url)) throw new Error('maker and repository links must be plain https addresses: ' + o.url);
const aLink = (o, rel) => o.url ? '<a class="quiet" href="' + o.url + '" target="_blank" rel="' + (rel || 'noopener') + '">' + o.name + '</a>' : o.name;
const mdLink = o => o.url ? '[' + o.name + '](' + o.url + ')' : o.name;
// the maker's own marks, small, quiet and without wording (Bo, 19 Dec 2026): a one-colour symbol in the footer, the green FP mark under "Made by"
const fpSymbol = read('brand/futureproof-symbol.svg').trim().replace('<svg ', '<svg class="fpMark" aria-hidden="true" ').replace(/\n/g, '');
const fpLogo = read('brand/futureproof-mark.svg').trim().replace(/\n/g, '');
// the shell's English: {{t:key}} from en.json, with its {slots} filled; other languages swap the text in at start-up (app.js)
const SLOTS = {
  maker: '<span data-slot="maker">' + aLink(people[0], 'author noopener') + ' (' + aLink(people[1]) + ')</span>',
  date: '<time data-slot="date" datetime="' + meta.updated + '">' + pretty + '</time>',
  dataDate: '<time data-slot="dataDate" datetime="' + meta.dataAsOf + '">' + prettyOf(meta.dataAsOf) + '</time>',
  citation: '<span data-slot="citation">' + esc(CITATION) + '</span>' };
const tShell = s => s.replace(/\{\{t:([A-Za-z0-9.]+)\}\}/g, (m, k) => {
  const v = EN.ui[k];
  if (typeof v !== 'string') throw new Error('shell.html: no English text for ' + k);
  return esc(v).replace(/\{(\w+)\}/g, (x, n) => SLOTS[n] || x);
});
// the language picker: each language named in itself; its label names it in every language, so anyone can find it
// the language switch: a small toggle, one button per language in its own script (EN · FR · 中文), its full name as title
const langPick = LANGS.length < 2 ? '' : '<div class="langSwitch" id="lang" role="group" aria-label="' + esc(LANGS.map(l => i18n[l].pickLabel).join(' · ')) + '" hidden>' +
  LANGS.map(l => '<button type="button" data-lang="' + l + '" lang="' + i18n[l].htmlLang + '" aria-pressed="false" title="' + esc(i18n[l].name) + '" aria-label="' + esc(i18n[l].name) + '">' + esc(i18n[l].short || l.toUpperCase()) + '</button>').join('') + '</div>';
const fill = s => s.split('{{DATA_ISO}}').join(meta.dataAsOf).split('{{LANG_PICK}}').join(langPick).split('{{UPDATED_ISO}}').join(meta.updated).split('{{UPDATED}}').join(pretty).split('{{URL}}').join(meta.url).split('{{REPO}}').join(meta.repo || '').split('{{MAKER}}').join(meta.maker)
  .split('{{MAKER_HTML}}').join(aLink(people[0], 'author noopener') + ' (' + aLink(people[1]) + ')').split('{{MAKER_JSON}}').join(JSON.stringify(people).replace(/\\/g, '\\\\').replace(/'/g, "\\'"))
  .split('{{FP_SYMBOL}}').join(fpSymbol).split('{{FP_LOGO}}').join(fpLogo);
// the typefaces of Futureproof Solutions' website, in the WOFF2 files it serves (Bo, 19 Dec 2026): Schibsted Grotesk for text
// (one variable font, weights 400 to 700) and FP Display, the site's medium cut of Bricolage Grotesque, for headings.
// Their Latin set covers every letter the guide uses; Chinese takes the system's typeface, as before
const face = (family, file, weight) => {
  const woff2 = fs.readFileSync(path.join(here, 'fonts', file));
  if (woff2.readUInt32BE(0) !== 0x774f4632) throw new Error('fonts/' + file + ' is not a WOFF2 font');
  return `@font-face { font-family: "${family}"; font-style: normal; font-weight: ${weight}; font-display: swap; src: url(data:font/woff2;base64,${woff2.toString('base64')}) format("woff2") }`;
};

const title = meta.name + ' · Independent guide to the CEPS dataset of EU digital laws';
const desc = 'An independent interactive guide to the CEPS dataset of EU digital laws (Zenner and Marcus, 2026, Fifth Edition): 171 applicable laws and 677 governance mandates, searchable by law, sector and body.';
const sprite = read('brand/icons.svg').trim();
// Futureproof Solutions' own marks, from its brand library (Bo, 19 Dec 2026): beside the name, the green FP mark drawn for light
// backgrounds; in the browser tab and on a home screen, the icons its website uses
const icon = 'data:image/svg+xml,' + encodeURIComponent(read('brand/futureproof-favicon.svg').trim().replace(/\n/g, ''));
const inlineMark = read('brand/futureproof-mark.svg').trim().replace(/\n/g, '').replace(' role="img"', ' class="mark" aria-hidden="true"').replace(/<title>[^<]*<\/title>/, '');
if (!/^<svg [^>]*class="mark" aria-hidden="true"/.test(inlineMark) || /^<svg [^>]*\swidth=/.test(inlineMark) || /<title>/.test(inlineMark)) throw new Error('brand/futureproof-mark.svg no longer has the shape the header mark expects');
const out = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="author" content="${meta.maker}">
<meta name="theme-color" content="#1c4238">
<link rel="canonical" href="${meta.url}">${LANGS.length > 1 ? LANGS.map(l => '\n<link rel="alternate" hreflang="' + i18n[l].htmlLang + '" href="' + meta.url + '?lang=' + l + '">').join('') : ''}
<link rel="icon" href="${icon}">
<link rel="apple-touch-icon" href="assets/touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${meta.name}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${meta.url}">
<meta property="og:image" content="${meta.image || meta.url + 'social-card.png'}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${meta.name}, in English, French and Chinese: 171 applicable EU digital laws, 89 marked for revision, 677 governance mandates.">
<meta property="article:modified_time" content="${meta.updated}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${desc}">
<meta name="twitter:image" content="${meta.image || meta.url + 'social-card.png'}">
<style>
${face('Schibsted Grotesk', 'SchibstedGrotesk-Variable-latin.woff2', '400 700')}
${face('FP Display', 'FPDisplay-Medium-latin.woff2', 500)}
${read('styles.css')}
</style>
</head>
<body>
${sprite}
${tShell(fill(read('shell.html'))).split('{{LOGO}}').join(inlineMark)}
<div id="statusDefs" lang="en" hidden>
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
<script type="application/json" id="d-i18n">${i18nJson}</script>
<script>
${fill(read('app.js'))}
</script>
</body>
</html>
`;
const target = path.join(root, 'index.html');
fs.writeFileSync(target + '.tmp', out, 'utf8');
fs.renameSync(target + '.tmp', target);

// brand files for reuse: the icon sprite, and a sheet that shows it with the name as the page sets it, beside Futureproof's FP mark
const assets = path.join(root, 'assets');
fs.mkdirSync(assets, { recursive: true });
fs.writeFileSync(path.join(assets, 'icons.svg'), sprite + '\n', 'utf8');
const names = [...sprite.matchAll(/id="i-([a-z]+)"/g)].map(x => x[1]);
fs.writeFileSync(path.join(assets, 'brand.html'), `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.name} · name and icons</title>
<style>
@font-face { font-family: "Schibsted Grotesk"; font-weight: 400 700; src: url(../source/fonts/SchibstedGrotesk-Variable-latin.woff2) format("woff2") }
@font-face { font-family: "FP Display"; font-weight: 500; src: url(../source/fonts/FPDisplay-Medium-latin.woff2) format("woff2") }
* { box-sizing: border-box; margin: 0 }
body { padding: 48px; color: #152a25; font: 400 16px/1.4 "Schibsted Grotesk", system-ui, sans-serif; -webkit-font-smoothing: antialiased }
h1 { margin: 40px 0 16px; font-family: "FP Display", "Schibsted Grotesk", sans-serif; font-size: 20px; font-weight: 500 }
.lockup { display: flex; align-items: center; gap: 58px; font-family: "FP Display", "Schibsted Grotesk", sans-serif; font-size: 104px; font-weight: 500; letter-spacing: -.03em; line-height: 1; white-space: nowrap }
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
<h1>Name, beside Futureproof Solutions' FP mark (not covered by the guide's licences)</h1>
<div class="lockup">${inlineMark}<span>${meta.name}</span></div>
<div class="icons"><h1>Icons</h1><div class="grid">${names.map(n => '<div><svg class="ic"><use href="#i-' + n + '"/></svg>' + n + '</div>').join('')}</div></div>
</html>
`, 'utf8');

// keep the READMEs' date and credit lines in step with the page: English, and the French and Chinese versions beside it
// (French dates write the first of the month as « 1er »; the French credit links the company's French site)
const longDate = (iso, locale) => { const [a, b, c] = iso.split('-').map(Number), s = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(a, b - 1, c))); return locale === 'fr-FR' && c === 1 ? s.replace(/^1 /, '1er ') : s; };
const companyIn = l => ({ ...people[1], url: i18n[l]?.companyUrl || people[1].url });
const READMES = [
  ['README.md', pretty, /(\*\*Guide last updated:\*\* )[^\n]*/, /(- \*\*EU Digital Policy \(this guide\):\*\* made by )[^\n]*/, mdLink(people[0]) + ' (' + mdLink(people[1]) + ').'],
  ['README.fr.md', longDate(meta.updated, 'fr-FR'), /(\*\*Dernière mise à jour du guide\u202f:\*\* )[^\n]*/, /(- \*\*EU Digital Policy \(le présent guide\)\u202f:\*\* réalisé par )[^\n]*/, mdLink(people[0]) + ' (' + mdLink(companyIn('fr')) + ').'],
  ['README.zh.md', longDate(meta.updated, 'zh-CN'), /(\*\*指南更新日期\*\*：)[^\n]*/, /(- \*\*EU Digital Policy（本指南）\*\*：由)[^\n]*/, mdLink(people[0]) + '（' + mdLink(people[1]) + '）制作。'],
];
for (const [file, date, dateLine, creditLine, credit] of READMES) {
  const p = path.join(root, file);
  if (!fs.existsSync(p)) continue;
  const before = fs.readFileSync(p, 'utf8');
  if (!dateLine.test(before) || !creditLine.test(before)) throw new Error(file + ': the date or credit line the build keeps in step is missing');
  const after = before.replace(dateLine, (m, a) => a + date).replace(creditLine, (m, a) => a + credit);
  if (after !== before) fs.writeFileSync(p, after, 'utf8');
}
console.log('wrote index.html', (out.length / 1048576).toFixed(2) + ' MB', '· updated', pretty);
