'use strict';
// if anything stops the guide from starting, say so and point to the CEPS files themselves
let started = false;
addEventListener('error', e => { if (!started && !/ResizeObserver/.test(e.message || '')) startFailed(); });
function startFailed() {
  const main = document.getElementById('main');
  document.getElementById('tooOld')?.remove();
  if (!main || document.getElementById('failed')) return;
  for (const v of main.querySelectorAll('.view')) v.hidden = true;
  // in the reader's language when the strings loaded, otherwise in English
  const say = (key, en, vars) => { try { return t(key, vars); } catch { return en; } };
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const a = (href, key, en) => '<a href="' + href + '">' + esc(say(key, en)) + '</a>';
  const links = { overview: a('ceps/Dataset_112026-Policy-overview.pdf', 'fail.overview', 'policy overview (PDF)'), workbook: a('ceps/Dataset-of-EU-Digital-Laws-November-2026.xlsx', 'fail.workbook', 'Excel workbook'),
    fig2: a('ceps/Figure-2-Green-Wall.pdf', 'fail.fig2', 'Figure 2'), fig3: a('ceps/Figure-3-Governance-Iceberg.pdf', 'fail.fig3', 'Figure 3') };
  const body = esc(say('fail.body', 'The CEPS data is still available: the {overview}, the {workbook}, {fig2} and {fig3}. Reloading the page, or opening it in another browser, may help.')).replace(/\{(\w+)\}/g, (m, k) => links[k] || m);
  main.insertAdjacentHTML('afterbegin', '<section id="failed" class="view page" role="alert"><h1>' + esc(say('fail.title', 'EU Digital Policy could not start')) + '</h1>' +
    '<p class="lead">' + body + '</p></section>');
}
const $ = id => document.getElementById(id);
const load = id => JSON.parse($(id).textContent);
const cells = load('d-cells'), workbook = load('d-workbook'), iceData = load('d-ice'), policy = load('d-policy');

/* ---------- languages: English is the reference; the others come from source/i18n, and build.js checks they are complete ---------- */
const I18N = load('d-i18n'), LANGS = I18N.langs, MULTI = LANGS.length > 1;
// the language comes from the link (?lang=), then the reader's last choice, then English
const LANG = (() => {
  const want = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(want)) return want;
  try { const saved = localStorage.getItem('edp-lang'); if (LANGS.includes(saved)) return saved; } catch {}
  return 'en';
})();
const EN = I18N.en, L = I18N[LANG], LOCALE = L.locale;
const fill = (v, vars) => vars ? v.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : v;
function t(key, vars) {
  const v = L.ui[key] ?? EN.ui[key];
  if (typeof v !== 'string') { console.error('EU Digital Policy: no text for ' + key); return key; }
  return fill(v, vars);
}
const fmtNum = n => typeof n === 'number' ? new Intl.NumberFormat(LOCALE).format(n) : String(n);
const plural = new Intl.PluralRules(LOCALE);
function tn(key, n, vars) {   // a string that depends on a count: { one, other } in the language files
  const forms = L.ui[key] ?? EN.ui[key];
  if (!forms || typeof forms !== 'object') { console.error('EU Digital Policy: no text for ' + key); return key; }
  return fill(forms[plural.select(n)] ?? forms.other, { n: fmtNum(n), ...vars });
}
// a template with slots for nodes: tNodes('foot.made', { maker: node }) gives text and nodes in the language's order
function tNodes(key, slots) {
  return t(key).split(/\{(\w+)\}/).map((part, k) => k % 2 ? (slots[part] ?? '{' + part + '}') : part).filter(x => x !== '');
}
// the guide's own text from the data files (summaries, notes), in the reader's language; English is in the data itself
const tx = (key, en) => LANG === 'en' || en == null || en === '' ? en : L.text?.[key] ?? en;
// CEPS wording stays in English: it is marked so that screen readers and translators treat it as English
const enLang = node => { if (LANG !== 'en' && node && node.setAttribute) node.setAttribute('lang', 'en'); return node; };
const PCT = new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 0 });
// French writes the first of the month as « 1er »
const fmtDate = d => { const v = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }).format(d); return LANG === 'fr' && d.getDate() === 1 ? v.replace(/^1(?=\s)/, '1er') : v; };
const isoDate = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
// every link carries the language once there is more than one, so a link opens in the language it was copied in
const withLang = (url, lang = LANG) => { if (!MULTI) return url; const u = new URL(url, location.href); u.searchParams.set('lang', lang); return u.href; };

function h(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k.includes('-') || k === 'role' || k === 'style' || k === 'for') n.setAttribute(k, v);
    else n[k] = v;
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) n.append(kid);
  return n;
}
const SVGNS = 'http://www.w3.org/2000/svg';
function s(tag, attrs, ...kids) {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) n.setAttribute(k, v);
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) n.append(kid);
  return n;
}
// icons live in one sprite (source/brand/icons.svg) and take the surrounding text colour
const icon = (name, cls) => s('svg', { class: 'ic' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, s('use', { href: '#i-' + name }));
const btn = (label, onclick, cls = 'pill', ic) => h('button', { type: 'button', class: cls, onclick }, ic ? [icon(ic), h('span', { class: 'lab', text: label })] : Array.isArray(label) ? h('span', {}, label) : label);
function ext(url, label) {
  return /^https?:\/\//i.test(url || '') ? h('a', { href: localUrl(url), target: '_blank', rel: 'noopener noreferrer', title: localUrl(url) }, label, '\u2060', icon('external', 'ext')) : h('span', { text: label });
}
const host = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'link'; } };
// where a link goes, in words, for the services the workbook links to most; anything else shows its address
const SITES = [[/(^|\.)eur-lex\.europa\.eu$/, 'site.eurlex'], [/^oeil(\.secure)?\.europarl\.europa\.eu$/, 'site.oeil'],
  [/(^|\.)europarl\.europa\.eu$/, 'site.ep'], [/^op\.europa\.eu$/, 'site.op'], [/(^|\.)(ec|commission)\.europa\.eu$/, 'site.ec']];
const siteName = url => { const hn = host(url), k = SITES.find(([re]) => re.test(hn)); return k ? t(k[1]) : hn; };
const PAPER = 'ceps/Dataset_112026-Policy-overview.pdf';
const METHOD = 'https://cdn.ceps.eu/2026/11/Dataset_112026-Explaining-the-methodology.pdf';   // the address the policy overview links to (PDF page 3)
// the citation the dataset itself asks for (policy overview, edition statement)
const CITATION = 'Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS.';
const DATA_ISO = '{{DATA_ISO}}', DATA_DATE = fmtDate(isoDate(DATA_ISO));   // the dataset's cut-off (policy overview, edition statement)
const UPDATED_DATE = fmtDate(isoDate('{{UPDATED_ISO}}'));
function paperLink(page, endPage, inline) {
  let label = page > 2 ? t('paper.p', { p: page - 2 }) : page === 1 ? t('paper.cover') : t(inline ? 'paper.editionInline' : 'paper.edition');
  if (endPage && endPage > page && page > 2) label = t('paper.pp', { from: page - 2, to: endPage - 2 });
  // it opens the CEPS paper in a new tab, so it carries the same mark as every other link that leaves the guide
  return h('a', { class: 'loc', href: PAPER + '#page=' + page, title: t('paper.title'), target: '_blank', rel: 'noopener' }, label, '\u2060', icon('external', 'ext'));
}

/* ---------- data model ---------- */
const PW = 566.929, PH = 728.504, IW = 595.276, IH = 841.89;
const clean = s => s.replace(/\s+/g, ' ').trim();
const nameOf = c => clean(c.lines.join(' '));
const norm = v => v.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const headings = cells.filter(c => !c.status).sort((a, b) => a.x - b.x);
const lawIds = cells.map((c, i) => c.status ? i : -1).filter(i => i >= 0);
const rec = i => workbook.tiles[i];
// the guide's notes on single workbook records, keyed by where each sits (build.js lists the same keys for the language files)
for (const [i, tile] of Object.entries(workbook.tiles)) for (const [kind, r] of Object.entries(tile)) (Array.isArray(r) ? r : [r]).forEach((x, j) => { if (x?.comparison) x.cmpKey = 'recCmp.' + i + '.' + kind + (Array.isArray(r) ? '.' + j : ''); });
const lawName = i => rec(i).law.text.split('\n')[0].trim();
const lawRefs = i => rec(i).law.text.split('\n').slice(1).join(' ').trim();
// names in the reader's language: an act's official short title from EUR-Lex (with its official acronym), else its official
// designation; a body's official name; CEPS's English where there is none (planned initiatives, bodies without an official name)
const DISPLAY = L.display || null, TITLES = L.titles || null, BODIES = L.bodies || null;
const capFirst = s => s.charAt(0).toLocaleUpperCase(LOCALE) + s.slice(1);
// inside a sentence (inline) French writes an act's title or designation lower-case: « le règlement (UE) 2016/679 »
const lowFirst = s => /^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLocaleLowerCase(LOCALE) + s.slice(1) : s;
const lawLabel = (i, inline) => {
  const d = DISPLAY?.[i];
  if (!d || !(d.short || d.designation)) return lawName(i);
  const acr = (name, a) => a ? t('name.acr', { name, acr: a }) : name, cased = s => inline ? lowFirst(s) : capFirst(s);
  const short = inline && d.inline ? d.inline : d.short;
  const name = short ? acr(cased(short), d.acronym && !d.short.includes(d.acronym) ? d.acronym : null) : acr(inline ? lowFirst(d.designation) : d.designation, d.acronym);
  // an entry that stands for several acts says so, since its name is the first act's (the Radio Spectrum Framework is four)
  return d.also ? tn('law.also', d.also, { label: name }) : name;
};
const lawIsEn = i => LANG !== 'en' && lawLabel(i) === lawName(i);
// the act numbers under a translated name; CEPS prints some on the name's own line (« European Innovation Act 2026/0264(COD) »)
const refsShown = i => lawRefs(i) || (LANG === 'en' || lawIsEn(i) ? '' : (lawName(i).match(/\s((?:\(E[UC]\)\s*)?(?:No\s*)?\d{1,4}\/\d{1,4}\b.*)$/) || [])[1] || '');
const bodyName = x => (x.kind === 'body' && BODIES?.[x.label]?.[LANG]) || x.label;
const bodyIsEn = x => LANG !== 'en' && !(x.kind === 'body' && BODIES?.[x.label]?.[LANG]);
// a name that stays in CEPS’s English inside a translated page carries lang="en" wherever it is shown, in lists and in sentences
const enIf = (isEn, text) => isEn ? enLang(h('span', { text })) : text;
const lawNode = (i, inline) => enIf(lawIsEn(i), lawLabel(i, inline));
const bodyNode = x => enIf(bodyIsEn(x), bodyName(x));
// EUR-Lex publishes every act in French, so in French its links open the French text; a few CEPS links point to a
// consolidated text that exists only in English, and those open the original act instead (fr.json, frLinks)
const EURLEX = L.eurlex || null;
const URLMAP = new Map(Object.entries(L.frLinks || {}).filter(([k]) => /^\d+$/.test(k)).map(([i, url]) => [rec(+i).law.url, url]));
const FR_OK = new Set(EURLEX?.verified || []);
const celexOf = url => { const m = /CELEX(?:%3A|:)([0-9A-Z()\-]+)/i.exec(url); return m ? decodeURIComponent(m[1]).toUpperCase() : null; };
const localUrl = url => {
  if (!EURLEX || !url) return url;
  if (URLMAP.has(url)) return URLMAP.get(url);
  const abs = (() => { try { return new URL(url).href; } catch { return url; } })();
  if (EURLEX.switch?.[abs]) return EURLEX.switch[abs];   // checked one by one in review round 2: communications, proposals and the like with a French text
  // only documents whose text in this language was confirmed switch; staff working documents and the like often exist in English only
  if (/eur-lex\.europa\.eu\/legal-content\/EN\//i.test(url)) return FR_OK.has(celexOf(url)) ? url.replace(/(legal-content\/)EN\//i, '$1' + EURLEX.lang + '/') : url;
  // an ELI points to an act in the Official Journal, which exists in every official language
  return url.replace(/(eur-lex\.europa\.eu\/eli\/(?:reg|dir|dec)[^?#]*\/)eng(?=$|[/?#])/i, '$1' + EURLEX.eli);
};
// the guide's own translation of a short CEPS quotation, set under it and labelled as the guide's
const gloss = key => LANG !== 'en' && L.text?.[key] ? h('span', { class: 'gloss' }, h('span', { class: 'tag', text: t('tag.gloss') }), ' ' + L.text[key]) : null;
// in the record: the act's full official title, as EUR-Lex gives it in the reader's language
const officialNode = i => {
  if (!TITLES) return null;
  const acts = TITLES[i]?.acts || [];
  if (!acts.length) return h('p', { class: 'official none', text: t('rec.noOfficial', { date: DATA_DATE }) });
  return h('div', { class: 'official' }, h('span', { class: 'src', text: t('rec.official') }), acts.map(a => h('p', { text: a.title })), h('span', { class: 'src', text: t('rec.officialSrc') }));
};
const sectorOf = i => rec(i).law.ref.match(/^[A-Z]+/)[0];
const SECTORS = iceData.sectors.map(s => s.sector);
const sectorName = s => tx('sector.' + s, workbook.sectors[s]?.text) || iceSectorName(iceData.sectors.find(x => x.sector === s)) || s;
const iceSectorName = x => x ? tx('iceSector.' + x.sector, x.label) : '';
const category = c => tx('category.' + c, c), classification = c => tx('classification.' + c, c);
const STATUSES = ['Applicable law', 'Updated law', 'In process', 'Planned initiative'];
const SC = { 'Applicable law': 's-app', 'Updated law': 's-upd', 'In process': 's-proc', 'Planned initiative': 's-plan' };
const SDEF = Object.fromEntries([...document.querySelectorAll('#statusDefs dt')].map(d => [d.textContent.trim(), d.nextElementSibling.textContent.trim()]));
const statusLabel = status => t('status.' + SC[status].slice(2));
const badge = status => h('span', { class: 'badge ' + SC[status], title: SDEF[status] }, h('i', { class: 'dot' }), statusLabel(status));
// the workbook's own key (Table 1, B22:E23) labels and words two statuses differently from Figure 2
const WB_STATUS = Object.fromEntries((workbook.statusKey?.items || []).map(x => [x.status, x]));
// the workbook's nine body types (Table 4, B97:J98); each governance record opens with its type's mark, ❶ to ❾
const BODY_TYPES = Object.fromEntries((workbook.bodyTypes?.items || []).map(x => [x.mark, x]));
const CATEGORY_MARK = { 'EU Institutions': '❶', 'Executive Agencies': '❷', 'Decentralised Agencies': '❸', 'EU bodies': '❹', 'Comitology Committee': '❺',
  'Public Authority Networks and Boards': '❻', 'Independent Expert and Stakeholder Bodies': '❼', 'Formally Appointed Organisation': '❽', 'Joint Undertakings': '❾' };
const typeOf = record => BODY_TYPES[(record?.text || '').trim()[0]];
const typeName = ty => tx('type.' + ty.mark, ty.name);

/* provenance: CEPS wording is quoted with its source; the guide's own notes carry a tag */
const guideNote = (...kids) => h('p', { class: 'gnote' }, h('span', { class: 'tag', text: t('tag.note') }), ' ', ...kids);
const guideNotes = texts => texts.length ? h('div', { class: 'gnotes' }, h('p', { class: 'tag', text: texts.length > 1 ? t('tag.notes') : t('tag.note') }), texts.map(x => h('p', { class: 'noteLine', text: x }))) : null;
const cepsQuote = (text, source) => h('figure', { class: 'cquote' }, enLang(h('blockquote', {}, h('p', { text }))), h('figcaption', { text: source }));
const CAUTION = t('caution', { date: DATA_DATE });
// a quotation of CEPS wording: in English in every language, between the reader's own quotation marks (« … » in French)
const quoted = text => { const [a, b] = t('quote', { q: '\uE000' }).split('\uE000'); return h('span', { class: 'cq' }, a, enLang(h('span', { text })), b); };
const isApplicable = status => status === 'Applicable law' || status === 'Updated law';
// the Sources status key as a comparison: one ruled row per status, Figure 2's definition beside workbook Table 1's;
// where the two say the same (or the workbook has none), one definition runs across both columns
const noColon = s => s.replace(/\s*[:：]\s*$/, '');
// a source line that quotes a CEPS label: the label keeps its English (lang="en"); in a key list the closing colon goes
const srcNodes = (key, label, drop) => { const n = tNodes(key, { label: enLang(h('span', { text: label })) }); if (drop && typeof n[n.length - 1] === 'string') n[n.length - 1] = noColon(n[n.length - 1]); return n; };
// a translated page also gives the status's English label, the one printed in the figure
const srcOf = (key, status, drop) => LANG === 'en' ? t(key) : srcNodes(key + 'as', status, drop);
// a status named inside a sentence: CEPS's English label in quotation marks, then its translation
const statusCited = status => LANG === 'en' ? status : [quoted(status), t('punct.parenOpen'), statusLabel(status), t('punct.parenClose')];
function statusKeyRow(status) {
  const fig = SDEF[status], wb = WB_STATUS[status], same = wb && wb.text.trim() === fig;
  const def = (label, text, g) => h('div', { class: 'skDef' }, h('span', { class: 'skSrc' }, typeof label === 'string' ? noColon(label) : label), h('p', {}, quoted(text), gloss(g)));
  return h('div', { class: 'skRow' + (!wb || same ? ' one' : '') }, h('dt', {}, badge(status)), h('dd', {},
    same ? def(srcOf('src.fig2table1', status, true), fig, 'gloss.statusFig.' + status) : !wb ? def(srcOf('src.fig2', status, true), fig, 'gloss.statusFig.' + status)
      : [def(srcOf('src.fig2', status, true), fig, 'gloss.statusFig.' + status), def(wb.label !== status || LANG !== 'en' ? srcNodes('src.table1as', wb.label, true) : t('src.table1'), wb.text, 'gloss.statusWb.' + status)]));
}
function statusDefs(status) {
  const fig = SDEF[status], wb = WB_STATUS[status], same = wb && wb.text.trim() === fig;
  return [
    h('p', { class: 'def' }, h('span', { class: 'src' }, srcOf(same ? 'src.fig2table1' : 'src.fig2', status)), t('punct.space'), quoted(fig), gloss('gloss.statusFig.' + status)),
    wb && !same ? h('p', { class: 'def' }, h('span', { class: 'src' }, wb.label !== status || LANG !== 'en' ? srcNodes('src.table1as', wb.label) : t('src.table1')), t('punct.space'), quoted(wb.text), gloss('gloss.statusWb.' + status)) : null];
}

const iceItems = [...iceData.tiles, ...iceData.sectors];
const iceById = new Map(iceItems.map(t => [t.id, t]));
const join = id => iceData.joins[id] || {};
const groupForLaw = new Map(iceData.tiles.filter(t => t.kind === 'group').map(t => [t.law, t]));
const iceLawOf = new Map();
for (const t of iceData.tiles) if (t.kind === 'law' && join(t.id).law != null) iceLawOf.set(join(t.id).law, t);
const groupOfIce = t => t.kind === 'body' ? iceById.get(t.group) : t.kind === 'law' ? groupForLaw.get(t.id) : t;
const bodiesOfGroup = g => g ? iceData.tiles.filter(t => t.group === g.id) : [];
const bodiesOfLaw = i => { const l = iceLawOf.get(i); return l ? bodiesOfGroup(groupForLaw.get(l.id)) : []; };
const recordsByRef = new Map();
for (const t of Object.values(workbook.tiles)) for (const r of t.governance || []) recordsByRef.set(r.ref, r);
const iceByRef = new Map();
for (const t of iceData.tiles) if (t.kind === 'body') for (const r of join(t.id).refs || []) iceByRef.set(r, t);
const govCount = i => Math.max(0, (rec(i).governance || []).length - 1);
const mark = t => bodyName(t) + (t.countMark ? ' · ' + t.countMark : '');
const markNode = t => [bodyNode(t), t.countMark ? ' · ' + t.countMark : ''];
const panelFor = t => t.kind === 'sector' ? 'sector/' + t.sector : t.kind === 'body' ? 'body/' + t.id : join(t.id).law != null ? 'law/' + join(t.id).law : 'body/' + t.id;
function recBody(record, i) {
  if (!record) return '';
  const parts = record.text.split(/\n\n+/);
  if (parts.length > 1) parts.shift();
  return parts.join('\n\n').trim();
}
const passagesFor = (law, body) => policy.sections.map((r, i) => i).filter(i =>
  (law != null && policy.sections[i].laws.includes(law)) || (body && policy.sections[i].bodies.includes(body)));
const headline = r => r.number ? r.number + t('punct.num') + r.title : r.title;
// the guide's own titles for the passages, in the reader's language
const headlineOf = i => { const r = policy.sections[i], title = tx('section.' + i + '.title', r.title); return r.number ? r.number + t('punct.num') + title : title; };
const secGroup = i => tx('section.' + i + '.group', policy.sections[i].group);

/* ---------- routing ---------- */
const VIEWS = ['overview', 'laws', 'wall', 'iceberg', 'sources'];
let R = { view: 'overview', sub: '', panel: '' };
function parse() {
  let raw = location.hash.slice(1);
  try { raw = decodeURIComponent(raw); } catch {}
  const [v, p = ''] = raw.split('~');
  const [view, ...rest] = v.split('/');
  return { view: VIEWS.includes(view) ? view : 'overview', sub: rest.join('/'), panel: p };
}
/* each step of the browser's history carries a number, so the page can tell Back and Forward from a new link, return to the
   place it was left at, and close a record by going back to the list it was opened from */
const steps = (() => { try { return JSON.parse(sessionStorage.getItem('edp-steps')) || {}; } catch { return {}; } })();   // number → [address, scroll position]
let step = Number.isInteger(history.state?.step) ? history.state.step : Math.max(-1, ...Object.keys(steps).map(Number)) + 1, returnTo = null;
const setUrl = (url, n = step) => { try { history.replaceState({ step: n }, '', url); } catch {} };
const keepPlace = () => { steps[step] = [location.hash, scrollY]; };
try { history.scrollRestoration = 'manual'; } catch {}
addEventListener('pagehide', () => { keepPlace(); try { sessionStorage.setItem('edp-steps', JSON.stringify(steps)); } catch {} });
function moved(e) {   // the address changed: by Back or Forward (the step has a number), or by a link (it has none yet)
  const from = new URL(e.oldURL).hash, n = history.state?.step;
  steps[step] = [from, scrollY];
  if (Number.isInteger(n)) { step = n; returnTo = steps[n]?.[1] ?? null; }
  else {
    step++; returnTo = null;
    for (const k of Object.keys(steps)) if (+k >= step) delete steps[k];
    setUrl(location.href);
  }
  render();
}
function closePanel() {
  const target = hrefFor({ panel: '' });
  let n = step - 1;
  while (n >= 0 && steps[n] && steps[n][0].includes('~') && steps[n][0].split('~')[0] === target) n--;   // records opened one from another in the same view
  if (n >= 0 && steps[n]?.[0] === target) { history.go(n - step); return; }
  setUrl(target); render();
}
const hrefFor = o => { const n = { ...R, ...o }; return '#' + n.view + (n.sub ? '/' + n.sub : '') + (n.panel ? '~' + n.panel : ''); };
function go(o) {
  const next = hrefFor(o);
  if (location.hash === next) render(); else location.hash = next;
}
const narrow = () => matchMedia('(max-width: 1099px)').matches;
const lawIdx = () => {   // the open law: by its number in this edition, or by its name in a shared link
  const m = R.panel.match(/^law\/(.+)$/), i = m && (/^\d+$/.test(m[1]) ? +m[1] : lawBySlug.get(m[1]));
  return i != null && cells[i]?.status ? i : -1;
};

/* ---------- addresses to share name the law or body, so they survive a new edition; numbers keep working ---------- */
const slug = v => norm(v).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
const lawSlug = new Map(lawIds.map(i => [i, slug(lawName(i))]));
const lawBySlug = new Map([...lawSlug].map(([i, sl]) => [sl, i]));
const bodySlug = new Map(), bodyBySlug = new Map();
{   // a body is named with its law group; the sector letter is added only where two groups share a label (build.js checks)
  const base = iceData.tiles.filter(t => t.kind === 'body').map(t => [t, slug(t.label) + '-in-' + slug(groupOfIce(t).label)]);
  const seen = new Map();
  for (const [, b] of base) seen.set(b, (seen.get(b) || 0) + 1);
  for (const [t, b] of base) { const sl = seen.get(b) > 1 ? b + '-' + t.sector.toLowerCase() : b; bodySlug.set(t.id, sl); bodyBySlug.set(sl, t.id); }
}
const bodyTile = v => iceById.get(v) || iceById.get(bodyBySlug.get(v));
const named = hash => hash.replace(/~law\/(\d+)$/, (m, n) => lawSlug.has(+n) ? '~law/' + lawSlug.get(+n) : m)
  .replace(/~body\/([\w-]+)$/, (m, id) => bodySlug.has(id) ? '~body/' + bodySlug.get(id) : m);
setUrl(MULTI && new URLSearchParams(location.search).get('lang') !== LANG ? withLang(location.href) : location.href);
function nav(href) { if (location.hash === href) { lastKey = ''; render(); } else location.hash = href; }
const sameHash = e => { const a = e.currentTarget; if (location.hash === a.getAttribute('href')) { e.preventDefault(); nav(location.hash); } };

/* ---------- tooltip ---------- */
const tip = $('tip');
let tipSince = 0, tipFor = null;   // what the label is about, so that one chart never closes another's
function placeTip(x, y) {
  const w = tip.offsetWidth, ht = tip.offsetHeight;
  tip.style.left = Math.max(6, Math.min(x + 14, innerWidth - w - 8)) + 'px';
  tip.style.top = (y + 20 + ht > innerHeight ? Math.max(6, y - ht - 12) : y + 20) + 'px';
}
function showTip(target, nodes, event) {
  tip.replaceChildren(...nodes);
  tip.hidden = false; tipSince = performance.now(); tipFor = target;
  if (event) placeTip(event.clientX, event.clientY);
  else { const r = target.getBoundingClientRect(); placeTip(r.left, r.bottom - 12); }
}
const hideTip = () => { tip.hidden = true; };
addEventListener('scroll', () => { if (performance.now() - tipSince > 250) hideTip(); }, { passive: true });   // not the scroll that brought the box into view
const tipText = nodes => nodes.map(n => typeof n === 'string' ? n : n.textContent).filter(Boolean).join(' · ');
// a button that repeats down the page says what it is about to a screen reader
const withName = (b, name) => { b.setAttribute('aria-label', b.textContent + t('cite.sep') + name); return b; };

/* ---------- figures: zoom, pan, sticky headers, hover preview ---------- */
function Figure(o) {
  const sec = $('v-' + o.view), port = sec.querySelector('.figPort'), page = sec.querySelector('.figPage');
  const stickyRow = sec.querySelector('.stickyRow'), out = sec.querySelector('.zoomTools output');
  let z = 1, built = false, btns = [], cur = -1, roving = null, drag = null, dragging = false, suppress = false;
  const clamp = v => Math.max(1, Math.min(8, v));
  let stuck = false, pend = null;
  const zOut = sec.querySelector('[data-z=out]'), zIn = sec.querySelector('[data-z=in]');
  function upd() {
    const v = port.scrollTop > o.stickyY / o.H * page.clientHeight;
    if (v !== stuck) stickyRow.classList.toggle('on', stuck = v);
  }
  function sized() {
    out.textContent = PCT.format(z);
    zOut.setAttribute('aria-disabled', String(z <= 1)); zIn.setAttribute('aria-disabled', String(z >= 8));   // not disabled: keyboard focus stays on the button
    stickyRow.style.fontSize = Math.max(9, Math.min(13, o.sticky[0].w / o.W * page.clientWidth / 8.5)) + 'px';
    // the heading row shows each name in full, all to one height; where a name does not fit its column, the sector's letter
    const labels = [...stickyRow.children], put = k => labels.forEach((n, i) => { n.textContent = o.sticky[i][k]; });
    stickyRow.style.removeProperty('--rowH'); put('label');
    let tall = Math.max(...labels.map(n => n.scrollHeight));
    if (labels.some(n => n.scrollWidth > n.clientWidth + 1) || tall > port.clientHeight / 5) { put('short'); tall = Math.max(...labels.map(n => n.scrollHeight)); }
    stickyRow.style.setProperty('--rowH', tall + 'px');
    upd();
  }
  addEventListener('resize', () => { if (built && !sec.hidden) sized(); });
  function setZoom(nz, cx, cy) {
    const r = port.getBoundingClientRect();
    const ax = cx == null ? r.width / 2 : cx - r.left, ay = cy == null ? r.height / 2 : cy - r.top;
    const fx = (port.scrollLeft + ax) / page.clientWidth, fy = (port.scrollTop + ay) / page.clientHeight;
    z = clamp(nz);
    page.style.width = z * 100 + '%';
    port.scrollLeft = fx * page.clientWidth - ax;
    port.scrollTop = fy * page.clientHeight - ay;
    sized();
  }
  function center(it, top) {
    port.scrollLeft = (it.x + it.w / 2) / o.W * page.clientWidth - port.clientWidth / 2;
    port.scrollTop = top ? it.y / o.H * page.clientHeight - 8 : (it.y + it.h / 2) / o.H * page.clientHeight - port.clientHeight / 2;
    upd();
  }
  // below 1100 px an open record lies over the page: the part of the figure it leaves free, and room to bring an edge box into it
  function freeArea() {
    const p = port.getBoundingClientRect(), d = $('panel'), a = { l: p.left, r: p.right, t: Math.max(p.top, 0), b: Math.min(p.bottom, innerHeight) };
    const over = !d.hidden && getComputedStyle(d).position === 'fixed', below = over && d.offsetWidth > innerWidth * .8;
    if (below) a.b = Math.min(a.b, d.offsetTop); else if (over) a.r = Math.min(a.r, d.offsetLeft);
    page.style.setProperty('--roomR', (over && !below ? Math.max(0, p.right - a.r) : 0) + 'px');
    page.style.setProperty('--roomB', (below ? Math.max(0, p.bottom - a.b) : 0) + 'px');
    return a;
  }
  function bring(it, b) {   // box b in the free part of the figure
    const d = $('panel');
    if (!d.hidden && getComputedStyle(d).position === 'fixed' && d.offsetWidth > innerWidth * .8 && port.getBoundingClientRect().top > 8) scrollBy(0, port.getBoundingClientRect().top);
    const a = freeArea(), r = b.getBoundingClientRect(), p = port.getBoundingClientRect(), head = stickyRow.classList.contains('on') ? stickyRow.firstElementChild.offsetHeight : 34;
    if (r.top >= a.t + head && r.bottom <= a.b && r.left >= a.l && r.right <= a.r) return;
    port.scrollLeft = (it.x + it.w / 2) / o.W * page.clientWidth - ((a.l + a.r) / 2 - p.left);
    port.scrollTop = (it.y + it.h / 2) / o.H * page.clientHeight - ((a.t + a.b) / 2 - p.top);
    upd();
  }
  function rove(b) { if (!b || b === roving) return; roving.tabIndex = -1; b.tabIndex = 0; roving = b; }   // the box that Tab reaches
  function zoomTo(it, px, top) {
    z = clamp(px / (it.w / o.W * port.clientWidth));
    page.style.width = z * 100 + '%';
    center(it, top);
    sized();
  }
  function build() {
    if (built) return;
    built = true;
    page.append($(o.tpl).content);
    const layer = page.querySelector(o.cells);
    layer.classList.add('cellsLayer');
    layer.setAttribute('aria-label', sec.getAttribute('aria-label')); layer.lang = L.htmlLang;
    btns = o.items.map((it, i) => {
      const live = o.live(it);
      const b = document.createElement(live ? 'button' : 'span');
      b.className = 'tile';
      b.style.cssText = `left:${it.x / o.W * 100}%;top:${it.y / o.H * 100}%;width:${it.w / o.W * 100}%;height:${it.h / o.H * 100}%`;
      b.dataset.i = i;
      if (live) {
        b.type = 'button';
        b.setAttribute('aria-label', o.aria(it, i));
        b.tabIndex = roving ? -1 : 0;
        roving ??= b;
      } else b.setAttribute('aria-hidden', 'true');
      layer.append(b);
      return b;
    });
    const tileOf = e => e.target.closest?.('button.tile');
    layer.addEventListener('click', e => { const b = tileOf(e); if (b) o.open(+b.dataset.i); });
    layer.addEventListener('dblclick', e => { const b = tileOf(e); if (b) zoomTo(o.items[+b.dataset.i], 300); });
    layer.addEventListener('focusin', e => {
      const b = tileOf(e); if (!b) return;
      rove(b);
      if (b.matches(':focus-visible')) showTip(b, o.tip(+b.dataset.i));
    });
    layer.addEventListener('focusout', hideTip);
    layer.addEventListener('keydown', e => {
      const b = tileOf(e);
      if (!b || !e.key.startsWith('Arrow')) return;
      e.preventDefault();
      const t = o.nav(+b.dataset.i, e.key);
      if (t >= 0) btns[t].focus();
    });
    layer.addEventListener('mouseover', e => { const b = tileOf(e); if (b && !dragging) showTip(b, o.tip(+b.dataset.i), e); });
    layer.addEventListener('mousemove', e => { if (!tip.hidden && !dragging) placeTip(e.clientX, e.clientY); });
    layer.addEventListener('mouseout', e => { if (!e.relatedTarget?.closest?.('button.tile')) hideTip(); });
    for (const s of o.sticky) stickyRow.append(h('span', { style: `left:${s.x / o.W * 100}%;width:${s.w / o.W * 100}%`, text: s.label }));
    // a keyboard reader who reaches the figure is told how to move in it
    port.addEventListener('focus', () => { if (port.matches(':focus-visible')) showTip(port, [t('ice.keys')]); });
    port.addEventListener('blur', hideTip);
  }
  port.addEventListener('scroll', () => { upd(); hideTip(); }, { passive: true });
  port.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const f = Math.exp(-e.deltaY * 0.002);
    if (pend) { pend.f *= f; pend.x = e.clientX; pend.y = e.clientY; return; }
    pend = { f, x: e.clientX, y: e.clientY };
    requestAnimationFrame(() => { const p = pend; pend = null; setZoom(z * p.f, p.x, p.y); });
  }, { passive: false });
  port.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target === port) return;
    drag = { x: e.clientX, y: e.clientY, l: port.scrollLeft, t: port.scrollTop, id: e.pointerId };
  });
  port.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!dragging && Math.hypot(dx, dy) > 5) { dragging = true; port.setPointerCapture(drag.id); port.classList.add('grabbing'); hideTip(); }
    if (dragging) { port.scrollLeft = drag.l - dx; port.scrollTop = drag.t - dy; }
  });
  const end = () => {
    if (dragging) { suppress = true; setTimeout(() => { suppress = false; }, 0); }
    drag = null; dragging = false; port.classList.remove('grabbing');
  };
  port.addEventListener('pointerup', end);
  port.addEventListener('pointercancel', end);
  port.addEventListener('click', e => { if (suppress) { e.stopPropagation(); e.preventDefault(); } }, true);
  sec.querySelector('.zoomTools').addEventListener('click', e => {
    const k = e.target.closest('[data-z]')?.dataset.z;
    if (k) setZoom(k === 'fit' ? 1 : k === 'in' ? z * 1.4 : z / 1.4);
  });
  return {
    show() { build(); sized(); },
    get built() { return built; },
    select(i) {
      btns[cur]?.removeAttribute('aria-current');
      if (i < 0 && cur >= 0 && narrow()) { freeArea(); return; }   // where the record covered the figure, its box stays marked once the record is closed
      btns[cur]?.classList.remove('current');
      cur = i;
      if (i < 0 || !btns[i]) return;
      const b = btns[i];
      b.classList.add('current'); b.setAttribute('aria-current', 'true');
      rove(b); bring(o.items[i], b);
    },
    rove: i => rove(btns[i]),
    press(fn) { if (built) btns.forEach((b, i) => { const v = fn(i); if (v != null) b.setAttribute('aria-pressed', String(v)); }); },
    mark(test) {   // test(i) says whether box i matches the search; null clears the marks
      if (!built) return;
      const hits = test ? o.items.map((x, i) => test(i)) : null, any = !!hits && hits.includes(true);
      btns.forEach((b, i) => { b.classList.toggle('match', any && hits[i]); b.classList.toggle('miss', any && !hits[i]); });
    },
    relate(set) { if (built) btns.forEach((b, i) => b.classList.toggle('rel', set.has(i))); },
    dim(fn) { if (built) btns.forEach((b, i) => { const v = fn(i); b.classList.toggle('dim', v); if (v) b.setAttribute('aria-description', t('filter.out')); else b.removeAttribute('aria-description'); }); },
    zoomTo, setZoom
  };
}

/* ---------- filters shared by the Laws table and the Green Wall ---------- */
const F = { status: new Set(), sector: '' };
const pass = i => (!F.status.size || F.status.has(cells[i].status)) && (!F.sector || sectorOf(i) === F.sector);
const clearFilters = () => {   // the button goes once pressed, so focus moves to the sector menu beside it
  const view = document.activeElement?.closest?.('.view');
  F.status.clear(); F.sector = ''; applyFilters();
  view?.querySelector('.filters select')?.focus({ preventScroll: true });
};
const statusCount = Object.fromEntries(STATUSES.map(s => [s, lawIds.filter(i => cells[i].status === s).length]));
for (const bar of document.querySelectorAll('[data-filters]')) {
  bar.append(
    h('div', { class: 'chips' }, STATUSES.map(s => h('button', { type: 'button', class: 'chip ' + SC[s], 'data-status': s, title: SDEF[s], 'aria-pressed': 'false',
      onclick: () => { F.status.has(s) ? F.status.delete(s) : F.status.add(s); applyFilters(); } },
      h('i', { class: 'dot' }), statusLabel(s), h('b', { text: String(statusCount[s]) })))),
    h('label', {}, t('filter.sector'), h('select', { onchange: e => { F.sector = e.target.value; applyFilters(); } },
      h('option', { value: '', text: t('filter.allSectors', { n: SECTORS.length }) }), ...SECTORS.map(s => h('option', { value: s, text: s + ' · ' + sectorName(s) })))),
    h('button', { type: 'button', class: 'clear', onclick: clearFilters }, icon('close'), t('filter.clear')),
    h('output', { 'aria-live': 'polite' }));
  bar.after(h('p', { class: 'unitNote', text: t('filter.unit') }), bar.closest('#v-laws') ? h('p', { class: 'unitNote hiddenCols', text: t('laws.narrow') }) : '');
}
function applyFilters() {
  const shown = lawIds.filter(pass).length, active = F.status.size || F.sector;
  for (const bar of document.querySelectorAll('[data-filters]')) {
    bar.classList.toggle('has-sel', F.status.size > 0);
    for (const c of bar.querySelectorAll('.chip')) {
      const n = lawIds.filter(i => cells[i].status === c.dataset.status && (!F.sector || sectorOf(i) === F.sector)).length;
      c.setAttribute('aria-pressed', String(F.status.has(c.dataset.status)));
      c.classList.toggle('zero', !n);
      c.querySelector('b').textContent = String(n);
    }
    bar.querySelector('select').value = F.sector;
    bar.querySelector('select').classList.toggle('on', !!F.sector);
    bar.querySelector('select').title = F.sector ? F.sector + ' · ' + sectorName(F.sector) : '';
    bar.querySelector('.clear').hidden = !active;
    bar.querySelector('output').textContent = active ? tn('filter.shown', lawIds.length, { shown: fmtNum(shown) }) : tn('filter.entries', lawIds.length);
    bar.querySelector('output').classList.toggle('none', !shown);
  }
  wall.dim(i => cells[i].status ? !pass(i) : !!F.sector && SECTORS[headings.indexOf(cells[i])] !== F.sector);
  wall.press(i => cells[i].status ? null : SECTORS[headings.indexOf(cells[i])] === F.sector);
  refreshLaws();
  syncFilterUrl();
}
/* filters live in the URL so a filtered Laws or Green Wall view can be shared */
const fSub = () => [F.sector, ...STATUSES.filter(s => F.status.has(s)).map(s => SC[s].slice(2))].filter(Boolean).join('+');
// the Laws table keeps its sort order in the link too: by-<column>, with -desc when reversed (#laws/G+by-status-desc)
const SORT_KEYS = ['law', 'sector', 'status', 'ia', 'eval', 'gov', 'bodies'];
const viewSub = () => R.view === 'laws' && sortCol >= 0 ? [fSub(), 'by-' + SORT_KEYS[sortCol] + (sortDir < 0 ? '-desc' : '')].filter(Boolean).join('+') : fSub();
function readF(sub) {
  const p = sub.split('+');
  F.sector = p.find(x => SECTORS.includes(x)) || '';
  F.status = new Set(STATUSES.filter(s => p.includes(SC[s].slice(2))));
  if (R.view === 'laws') {
    const m = p.map(x => x.match(/^by-([a-z]+?)(-desc)?$/)).find(Boolean), k = m ? SORT_KEYS.indexOf(m[1]) : -1;
    sortCol = k; sortDir = k >= 0 && m[2] ? -1 : 1;
  }
}
function syncFilterUrl() {
  if ((R.view !== 'laws' && R.view !== 'wall') || R.sub === viewSub()) return;
  R.sub = viewSub();
  lastKey = R.view + '/' + R.sub;
  setUrl(hrefFor({}));
  printHead();
}
// the head of a printout: the address as it stands now, how many entries the filters leave, and the date of printing
function printHead() {
  const tool = (R.view === 'laws' || R.view === 'wall') && $('panel').hidden;
  $('printHead').textContent = ['EU Digital Policy', shareUrl(), tool ? $('v-' + R.view).querySelector('.filters output').textContent : '', t('print.asof', { date: DATA_DATE }), t('print.printed', { date: fmtDate(new Date()) }), LANG === 'en' ? '' : t('print.authoritative')].filter(Boolean).join(' · ');
}
addEventListener('beforeprint', printHead);

/* ---------- Green Wall ---------- */
const wall = Figure({
  view: 'wall', tpl: 'wallTpl', cells: '#cells', W: PW, H: PH, items: cells,
  sticky: headings.map(c => ({ x: c.x, w: c.w, label: nameOf(c), short: SECTORS[headings.indexOf(c)] })), stickyY: headings[0].y + headings[0].h,
  live: () => true,
  aria: (c, i) => c.status ? [nameOf(c), statusLabel(c.status), sectorName(sectorOf(i))].join(' · ') : t('wall.filterBy', { name: nameOf(c) }),
  open(i) {
    if (cells[i].status) return go({ panel: 'law/' + i });
    const s = SECTORS[headings.indexOf(cells[i])];
    F.sector = F.sector === s ? '' : s;
    applyFilters();
  },
  tip(i) {
    const c = cells[i];
    if (!c.status) return [enLang(h('b', { text: nameOf(c) })), h('small', { text: t('wall.headingTip') })];
    return [h('b', { text: lawLabel(i), lang: lawIsEn(i) ? 'en' : null }), refsShown(i) ? enLang(h('span', { text: refsShown(i) })) : '', namesDiffer(i) ? h('small', {}, tNodes('wall.boxPrints', { text: enLang(h('span', { class: 'prints', text: nameOf(c) })) })) : '', h('small', { text: statusLabel(c.status) + ' · ' + sectorOf(i) + ' · ' + sectorName(sectorOf(i)) })];
  },
  nav(i, key) {
    const c = cells[i], horiz = key === 'ArrowLeft' || key === 'ArrowRight';
    const line = cells.filter(x => horiz ? x.y === c.y : x.x === c.x);
    const t = line[line.indexOf(c) + (key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1)];
    return t ? cells.indexOf(t) : -1;
  }
});

/* ---------- Governance Iceberg ---------- */
const ice = Figure({
  view: 'iceberg', tpl: 'iceTpl', cells: '#iceCells', W: IW, H: IH, items: iceItems,
  sticky: iceData.sectors.map(s => ({ x: s.x, w: s.w, label: s.sector + ' · ' + s.label, short: s.sector })), stickyY: iceData.sectors[0].y + iceData.sectors[0].h,
  live: () => true,
  aria(x, i) { return tipText(this.tip(i)); },   // what the label over the box shows
  open(i) {
    const t = iceItems[i];
    go(t.kind === 'sector' ? { sub: t.sector, panel: narrow() ? '' : 'sector/' + t.sector } : { panel: panelFor(t) });
  },
  tip(i) {
    const x = iceItems[i];
    const sn = t('sector.n', { s: x.sector });
    if (x.kind === 'sector') return [h('b', { text: sn + ' · ' + iceSectorName(x) }), h('small', { text: t('ice.sectorTip', { laws: tn('count.laws', x.laws), mandates: tn('count.mandates', x.mandates) }) })];
    if (x.kind === 'body') return [h('b', {}, markNode(x)), h('span', { text: x.category ? category(x.category) : '' }), h('small', { text: groupOfIce(x).label + ' · ' + sn + (x.classification ? ' · ' + classification(x.classification) : '') })];
    const li = join(x.id).law;
    return [h('b', {}, li != null ? lawNode(li) : enIf(LANG !== 'en', x.label)), enLang(h('span', { text: li != null ? refsShown(li) : '' })), h('small', { text: (x.kind === 'law' ? t('ice.lawBox') : t('ice.lawGroup')) + ' · ' + sn })];
  },
  nav(i, key) {
    const t = iceItems[i], vert = key === 'ArrowUp' || key === 'ArrowDown', dir = key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1;
    const s = String.fromCharCode(t.sector.charCodeAt(0) + (vert ? 0 : dir));
    const c = iceItems.filter(x => x.sector === s && (!vert || dir * (x.y - t.y) > 0.05)).sort((a, b) => Math.abs(a.y - t.y) - Math.abs(b.y - t.y));
    return c.length ? iceItems.indexOf(c[0]) : -1;
  }
});
$('iceSectors').append(
  h('button', { type: 'button', 'data-s': '', 'aria-pressed': 'true', text: t('ice.allSectors'), onclick: () => go({ sub: '', panel: R.panel.startsWith('sector/') ? '' : R.panel }) }),
  ...iceData.sectors.map(s => h('button', { type: 'button', 'data-s': s.sector, 'aria-pressed': 'false', title: iceSectorName(s), 'aria-label': t('sector.n', { s: s.sector }) + ' · ' + iceSectorName(s), text: s.sector, onclick: () => go({ sub: s.sector, panel: narrow() ? '' : 'sector/' + s.sector }) })));
$('iceSectors').after(h('output', { id: 'iceName', class: 'loc' }));
// the figure's own key sits at its foot, in very small type: one button shows it here, in the reader's language and at reading size
const ICE_KEY = [['EU Institutions', '#0d2545'], ['Executive Agencies', '#26469d', '#a1add0'], ['Decentralised Agencies', '#4f76c2', '#c7d2e9'], ['EU bodies', '#488ca3', '#aac4cf'], ['Comitology Committee', '#8ea63a', '#aebc75'],
  ['Public Authority Networks and Boards', '#c7b94e', '#dbd7ab'], ['Independent Expert and Stakeholder Bodies', '#c56f42', '#d4b6a3'], ['Formally Appointed Organisation', '#c85b67', '#d0a8ac'], ['Joint Undertakings', '#b069a4', '#cbb3cb']];   // colours as Figure 3 prints them
const swatches = colours => h('span', { class: 'sw', 'aria-hidden': 'true' }, colours.map(c => { const n = h('i'); n.style.background = c; return n; }));
const iceKey = h('ul', { id: 'iceKey', hidden: true }, h('li', {}, swatches(['#207164']), t('ice.keyLaw')), ICE_KEY.map(([name, ...colours]) => h('li', {}, swatches(colours), category(name))), h('li', { class: 'shades', text: t('ice.keyShades') }));
const keyBtn = btn(t('ice.key'), () => { iceKey.hidden = !iceKey.hidden; keyBtn.setAttribute('aria-expanded', String(!iceKey.hidden)); }, 'btn keyBtn');
keyBtn.setAttribute('aria-expanded', 'false'); keyBtn.setAttribute('aria-controls', 'iceKey');
$('v-iceberg').querySelector('.figBar').append(iceKey);
$('iceName').after(keyBtn);
let iceFocus = null;
function focusSector(s) {
  $('iceName').textContent = s ? s + ' · ' + sectorName(s) : '';
  $('iceSectors').classList.toggle('has-sel', !!s);
  for (const b of $('iceSectors').children) b.setAttribute('aria-pressed', String(b.dataset.s === s));
  ice.dim(i => !!s && iceItems[i].sector !== s);
  if (s === iceFocus) return;
  iceFocus = s;
  const sec = iceData.sectors.find(x => x.sector === s);
  ice.rove(iceItems.indexOf(sec || iceItems[0]));
  if (sec) ice.zoomTo(sec, $('v-iceberg').querySelector('.figPort').clientWidth * 0.42, true);
  else ice.setZoom(1);
}

/* ---------- record rendering ---------- */
function noteNode(text) {
  const ul = h('ul', { class: 'notes' });
  for (const raw of text.split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    const li = enLang(h('li', { class: /^(updates?|udate)\b/i.test(line) ? 'upd' : null }));
    let start = 0;
    for (const m of line.matchAll(/https?:\/\/[^\s<>]+/g)) {
      let before = line.slice(start, m.index), label = '';
      const lab = before.match(/\b(links?)\s*:\s*$/i);
      if (lab) { label = (LANG === 'en' ? lab[1] : t(/s$/i.test(lab[1]) ? 'link.many' : 'link')) + ' · '; before = before.slice(0, lab.index); }
      li.append(before, ext(m[0], LANG === 'en' ? label + siteName(m[0]) : h('span', { lang: L.htmlLang, text: label + siteName(m[0]) })));
      start = m.index + m[0].length;
    }
    li.append(line.slice(start));
    ul.append(li);
  }
  return ul;
}
// three workbook links use an old Legislative Observatory address that no longer opens: kept, and noted with the current one
const OEIL_OLD = /^https?:\/\/oeil\.secure\.europarl\.europa\.eu\/oeil\/popups\/ficheprocedure\.do\?reference=([^&#]+)/i;
const oeilNow = url => { const m = (url || '').match(OEIL_OLD); return m ? 'https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=' + m[1] : null; };
function deadLinkNote(url) {
  const now = oeilNow(url);
  return now ? guideNote(t('note.oldOeil') + t('punct.space'), ext(now, t('site.oeil') + t('punct.comma') + decodeURIComponent(now.split('reference=')[1]))) : null;
}
function recordNodes(record, text, quiet) {
  const out = [enLang(h('p', { class: 'orig', text: text ?? record.text }))];
  if (record.url) out.push(h('p', { class: 'recLink' }, h('span', { class: 'src', text: t('rec.linked') + t('punct.space') }), ext(record.url, siteName(record.url))), quiet ? null : deadLinkNote(record.url));
  if (record.notes?.length) out.push(h('p', { class: 'lbl', text: t('rec.comment') }), ...record.notes.map(noteNode));
  if (record.comparison) out.push(guideNote(tx(record.cmpKey, record.comparison)));
  return out;
}
const flagNodes = notes => [...new Set(notes.filter(Boolean))].map(n => guideNote(n));
// the guide's notes on the Iceberg, by where they sit in iceberg.json
const flagNote = f => tx('flag.' + iceData.flags.indexOf(f), f.note), joinNote = id => tx('join.' + id, join(id).note);
// a workbook cell reference in the reader's language (« Tableau 1 du classeur, B24:F24 »); English keeps the sheet's own name
const wbCells = s => { const m = LANG !== 'en' && /^Table (\d+) \([^)]*\) (.+)$/.exec(s); return m ? t('wb.cells', { n: m[1], cells: m[2].split(', ').join(t('punct.list')) }) : s; };
const cmpTitle = j => tx('comparison.' + j + '.title', policy.comparisons[j].title), cmpText = j => tx('comparison.' + j + '.text', policy.comparisons[j].text);
// differences noted by rule: Figure 2 and Table 1 wording, a comment that contradicts the status, and the notes that name the law
const squash = v => v.replace(/[\s-]/g, '').toLowerCase();
const namesDiffer = i => squash(nameOf(cells[i])) !== squash(clean(rec(i).law.text));
const commentSaysUpdate = i => cells[i].status === 'Applicable law' && (rec(i).law.notes || []).some(n => /^\s*updates?\b/i.test(n));
const notesForLaw = i => policy.comparisons.map((n, j) => j).filter(j => policy.comparisons[j].laws?.includes(i));
const pageLinks = pages => pages.flatMap((p, k) => k ? [' · ', paperLink(p)] : [paperLink(p)]);
function lawDiffs(i) {
  const out = [];
  if (namesDiffer(i)) out.push(guideNote(t('diff.names')),
    h('p', { class: 'def' }, h('span', { class: 'src', text: t('src.fig2') }), t('punct.space'), quoted(nameOf(cells[i]))),
    h('p', { class: 'def' }, h('span', { class: 'src', text: t('src.table1cell', { ref: rec(i).law.ref }) }), t('punct.space'), quoted(clean(rec(i).law.text))));
  if (commentSaysUpdate(i)) out.push(guideNote(...tNodes('diff.commentUpdate', { app: statusCited('Applicable law'), upd: statusCited('Updated law') })));
  for (const j of notesForLaw(i)) out.push(guideNote(cmpText(j), t('punct.space'), ...pageLinks(policy.comparisons[j].pages)));
  return out;
}
// the source reference sits beside the heading, not in it, so the heading reads as its title alone
const sect = (id, title, ref, ...kids) => h('section', { class: 'pSec', id: 'ps-' + id, 'data-title': title },
  h('div', { class: 'secHead' }, h('h3', { text: title, tabIndex: -1 }), ref ? h('small', { class: 'ref', text: ref }) : null), ...kids);
// a jump inside the record scrolls the record alone, lands below its section menu, and takes the keyboard along
const pNavH = () => { const n = $('pBody').querySelector('.pNav'); return n && getComputedStyle(n).position === 'sticky' ? n.offsetHeight : 0; };
function jumpTo(sec) {
  if (!sec) return;
  const box = $('pBody');
  box.scrollTop += sec.getBoundingClientRect().top - box.getBoundingClientRect().top - pNavH() - 2;
  sec.querySelector('h3')?.focus({ preventScroll: true });
}
function passageSect(ids) {
  if (!ids.length) return null;
  return sect('passages', t('sec.passages'), tn('count.passages', ids.length),
    h('div', { class: 'stack' }, ids.map(i => btn(headlineOf(i), () => go({ view: 'overview', sub: 'findings/p' + i, panel: narrow() ? '' : R.panel })))));
}
const crumbBtn = (label, panel, lang) => h('button', { type: 'button', text: label, lang, onclick: () => go({ panel }) });
const sectorCrumb = s => crumbBtn(t('sector.n', { s }) + ' · ' + sectorName(s), 'sector/' + s);

const PUBLIC_URL = '{{URL}}', REPO = '{{REPO}}';
const MAKER = JSON.parse('{{MAKER_JSON}}');   // [person, company], each { name, url }
// the company's site in the reader's language: its bare address always opens French, so meta.json gives the English one
// (English and Chinese readers) and a language file may give its own (French: /fr/)
const COMPANY_EN = MAKER[1]?.url;
if (L.companyUrl && MAKER[1]) MAKER[1].url = L.companyUrl;
const nameLink = (m, rel) => m.url ? h('a', { class: 'quiet', href: m.url, target: '_blank', rel: rel || 'noopener', text: m.name }) : m.name;
function fpLogo() {
  const t = $('fpLogo');
  if (!t?.content.firstElementChild || !MAKER[1].url) return null;
  const a = h('a', { class: 'fpLogo', href: MAKER[1].url, target: '_blank', rel: 'noopener', title: MAKER[1].name, 'aria-label': MAKER[1].name });
  a.append(t.content.cloneNode(true));
  a.querySelector('svg')?.setAttribute('aria-hidden', 'true');
  return a;
}
const shareUrl = hash => withLang(PUBLIC_URL || location.href.split('#')[0]) + named(hash ?? location.hash);
function copyText(b, text, idle, doneLabel) {
  const lab = b.querySelector('.lab') || b, mark = b.querySelector('use'), was = mark?.getAttribute('href');
  const done = () => {
    lab.textContent = doneLabel; mark?.setAttribute('href', '#i-check'); $('live').textContent = doneLabel;
    setTimeout(() => { lab.textContent = idle; if (was) mark.setAttribute('href', was); }, 1600);
  };
  const legacy = () => {   // older browsers, or a refused clipboard: copy through a hidden field, then give focus back
    const back = document.activeElement, area = h('textarea', { value: text, className: 'sr', 'aria-hidden': 'true' });
    document.body.append(area); area.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    area.remove();
    (back?.isConnected ? back : b).focus({ preventScroll: true });
    if (ok) return done();
    try { prompt(t('copy.prompt'), text); } catch { notice(t('copy.blocked') + t('punct.space') + text); }   // some in-app browsers refuse both
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, legacy); else legacy();
}
const copyBtn = (hash, label = t('copy.link'), cls = 'btn') => btn(label, e => copyText(e.currentTarget, shareUrl(hash), label, t('copy.linkDone')), cls, 'link');
const servicesOf = v => (v.match(/\(DG[^()]*\)?/)?.[0] || '').match(/DG [A-Z]+\.[A-Z]\.\d/g) || [];
// the dataset's own citation, unchanged, then where in it, the data date, and where it was read
function citeFor(kind, id, hash) {
  let pin = '';
  // the dataset's own citation stays as it is; the pinpoint around it is in the reader's language, the CEPS wording in it in English
  if (kind === 'law') pin = t('cite.law', { ref: rec(id).law.ref, name: lawName(id) + (lawRefs(id) ? ', ' + lawRefs(id) : ''), status: cells[id].status, date: DATA_DATE }) + t('punct.space');
  else if (kind === 'body') {
    const x = iceById.get(id), ref = join(x.id).refs?.[0], g = groupOfIce(x);
    const split = ref && join(x.id).note && servicesOf(x.label).some(v => !servicesOf(recordsByRef.get(ref)?.text || '').includes(v));   // Figure 3 and Table 4 name different Commission services: cite each for what it prints
    pin = (ref ? t(split ? 'cite.fig3' : 'cite.table4', { ref, s: x.sector }) : t('cite.fig3', { s: x.sector })) + t('cite.sep') + x.label + (split ? t('cite.matched', { ref }) : '') + (g && g !== x ? t('cite.under', { group: g.label }) : '') + t('punct.stop') + t('cite.asof', { date: DATA_DATE }) + t('punct.space');
  } else if (kind === 'finding') {
    const r = policy.sections[id];
    pin = t('cite.overview', { pages: r.page < 3 ? t(r.page === 1 ? 'paper.cover' : 'paper.editionInline') : r.endPage > r.page ? t('cite.pp', { from: r.page - 2, to: r.endPage - 2 }) : t('cite.p', { p: r.page - 2 }) }) + (r.heading ? t('punct.comma') + t('cite.quote', { q: r.heading }) : '') + t('punct.stop');
  }
  return CITATION + ' ' + pin + t('cite.viewed', { url: shareUrl(hash), date: fmtDate(new Date()) });
}
const citeBtn = (make, cls = 'btn') => {
  const b = btn(t('copy.cite'), e => copyText(e.currentTarget, make(), t('copy.cite'), t('copy.citeDone')), cls, 'file');
  b.title = t('copy.citeTitle');
  return b;
};
// laws that share a governance body with law i, with the shared bodies; the most shared first
// a box can name several bodies (« CEN | CENELEC | ETSI »): each is matched on its own
const partsOf = label => label.split(' | ').map(v => v.trim());
let lawBodies = null, soloBody = null;
function partNode(b, name) {   // one body of a box that names several: its own box's name where the figure has one
  if (partsOf(b.label).length < 2) return bodyNode(b);
  soloBody ??= new Map(iceData.tiles.filter(x => x.kind === 'body').map(x => [x.label.toLowerCase(), x]));
  const solo = soloBody.get(name.toLowerCase());
  return solo ? bodyNode(solo) : enIf(LANG !== 'en', name);
}
function connectedLaws(i) {
  lawBodies ??= new Map(lawIds.filter(j => iceLawOf.has(j)).map(j => [j, new Map(bodiesOfLaw(j).flatMap(b => partsOf(b.label).map(v => [v.toLowerCase(), [b, v]])))]));
  const mine = lawBodies.get(i);
  if (!mine) return [];
  const out = [];
  for (const [j, theirs] of lawBodies) if (j !== i) {
    const shared = [...theirs.keys()].filter(k => mine.has(k)).map(k => mine.get(k));
    if (shared.length) out.push([j, shared]);
  }
  return out.sort((a, b) => b[1].length - a[1].length || lawName(a[0]).localeCompare(lawName(b[0]), EN.locale));   // the same order in every language
}
// « En commun : A, B et 3 autres » with A and B as nodes (marked lang="en" where they stay in English); the text keeps its plural form
function sharesNodes(shared) {
  const v = { a: '\uE001', b: '\uE002' }, nodes = shared.slice(0, 2).map(([b, name]) => partNode(b, name));
  const s = shared.length > 2 ? tn('conn.sharesMore', shared.length - 2, v) : shared.length === 2 ? t('conn.sharesTwo', v) : t('conn.sharesOne', v);
  return s.split(/([\uE001\uE002])/).map(p => p === '\uE001' ? nodes[0] : p === '\uE002' ? nodes[1] : p).filter(x => x !== '');
}
function connectedSect(i) {
  const list = connectedLaws(i);
  if (!list.length) return null;
  const item = ([j, shared]) => h('button', { type: 'button', class: 'pill conn', onclick: () => go({ panel: 'law/' + j }) },
    h('b', {}, lawNode(j)), h('small', {}, sharesNodes(shared)));
  const box = h('div', { class: 'stack' }, list.slice(0, 8).map(item));
  if (list.length > 8) box.append(btn(t('showAll', { n: fmtNum(list.length) }), e => { e.currentTarget.replaceWith(...list.slice(8).map(item)); }, 'linkBtn'));
  return sect('conn', t('sec.conn'), String(list.length),
    h('p', { class: 'plain small', text: t('conn.intro') }), box);
}
const keyLine = (kind, status) => {   // the workbook's own key to how Table 2 or 3 records a law of this status
  const k = workbook.recordKeys?.[kind]?.items.find(x => x.status === status);
  return k ? h('p', { class: 'def' }, h('span', { class: 'src' }, srcNodes(kind === 'assessment' ? 'src.key2' : 'src.key3', k.label)), t('punct.space'), quoted(k.text), gloss('gloss.key.' + kind + '.' + status)) : null;
};
function lawPanel(i) {
  const r = rec(i), c = cells[i], s = sectorOf(i), iceLaw = iceLawOf.get(i), bodies = bodiesOfLaw(i);
  const ia = recBody(r.assessment, i), ev = recBody(r.evaluation, i);
  const jump = id => () => jumpTo($('ps-' + id));
  const fact = (k, v, id, ceps) => h(id ? 'button' : 'div', { type: id ? 'button' : null, onclick: id ? jump(id) : null }, h('span', { class: 'k', text: k }), h('span', { class: 'v', text: v, lang: ceps && LANG !== 'en' ? 'en' : null }));
  const wt = (n, ref) => t('ref.table', { n, ref });
  const secs = [sect('entry', t('sec.entry'), wt(1, r.law.ref), recordNodes(r.law, null, true))];
  const diffs = lawDiffs(i);
  if (diffs.length) secs.push(sect('diff', t('sec.diff'), null, diffs));
  if (r.assessment) secs.push(sect('ia', t('sec.ia'), wt(2, r.assessment.ref), keyLine('assessment', c.status), recordNodes(r.assessment, ia)));
  if (r.evaluation) secs.push(sect('eval', t('sec.eval'), wt(3, r.evaluation.ref), keyLine('evaluation', c.status), recordNodes(r.evaluation, ev)));
  if (r.governance) {
    const [group, ...mech] = r.governance;
    secs.push(sect('gov', t('sec.gov'), wt(4, group.ref), recordNodes(group),
      h('ul', { class: 'mand' }, mech.map(m => {
        const box = iceByRef.get(m.ref), ty = typeOf(m);
        return h('li', {}, h('p', { class: 'mHead' }, h('small', { class: 'ref flush', text: m.ref }), ty ? h('span', { class: 'type', title: ty.text, text: ty.mark + ' ' + typeName(ty) }) : null), recordNodes(m),
          box ? btn(tNodes('gov.onIceberg', { name: markNode(box) }), () => go({ panel: 'body/' + box.id })) : flagNodes(iceData.flags.filter(f => f.ref === m.ref).map(flagNote)));
      }))));
  }
  const iceKids = [];
  if (iceLaw) {
    const g = groupForLaw.get(iceLaw.id);
    iceKids.push(h('p', {}, ...tNodes('ice.shownAs', { box: enLang(h('b', { text: iceLaw.label })) }), ' · ' + tn('count.bodies', bodies.length)));
    if (bodies.length) iceKids.push(h('div', { class: 'stack' }, bodies.map(b => btn(markNode(b), () => go({ panel: 'body/' + b.id })))));
    iceKids.push(...flagNodes([joinNote(iceLaw.id), g && joinNote(g.id), ...iceData.flags.filter(f => f.law === i).map(flagNote)]));
  } else {
    iceKids.push(h('p', { text: t('ice.notShown') }));
    const mentions = iceData.bodyMentions[i] || [];
    if (mentions.length) iceKids.push(h('p', { class: 'lbl', text: t('ice.mentions') }),
      h('div', { class: 'stack' }, mentions.map(id => { const x = iceById.get(id); return btn([enIf(LANG !== 'en', groupOfIce(x).label), ' · ', bodyNode(x)], () => go({ panel: 'body/' + id })); })));
  }
  secs.push(sect('ice', t('view.iceberg'), t('fig.n', { n: 3 }), iceKids));
  const conn = connectedSect(i);
  if (conn) secs.push(conn);
  const pas = passageSect(passagesFor(i, null));
  if (pas) secs.push(pas);
  const sd = workbook.sectors[s];
  if (sd) secs.push(sect('sector', t('sec.sectorDef'), wt(1, sd.ref), h('p', {}, h('b', { text: s + ' · ' + sectorName(s) })), sd.notes.map(noteNode), gloss('gloss.sector.' + s)));
  return {
    crumbs: [sectorCrumb(s)],
    body: [
      h('p', { class: 'badgeRow' }, badge(c.status), h('span', { class: 'asof', text: t('asof', { date: DATA_DATE }) })),
      h('h2', { text: lawLabel(i), tabIndex: -1, lang: lawIsEn(i) ? 'en' : null }), refsShown(i) ? enLang(h('p', { class: 'refs', text: refsShown(i) })) : null, officialNode(i),
      h('div', { class: 'statusNote' }, statusDefs(c.status), isApplicable(c.status) ? guideNote(CAUTION) : null),
      h('div', { class: 'facts' },
        fact(t('sec.ia'), ia || t('fact.noRecord'), r.assessment && 'ia', !!ia),
        fact(t('sec.eval'), ev || t('fact.noRecord'), r.evaluation && 'eval', !!ev),
        fact(t('fact.govRecords'), r.governance ? String(govCount(i)) : t('fact.noneListed'), r.governance && 'gov'),
        fact(t('fact.iceBodies'), iceLaw ? String(bodies.length) : t('fact.notSeparate'), 'ice')),
      h('div', { class: 'pActions' },
        /^https?:\/\//i.test(r.law.url || '') ? h('a', { class: 'btn', href: localUrl(r.law.url), target: '_blank', rel: 'noopener noreferrer', title: localUrl(r.law.url) }, siteName(r.law.url), icon('external', 'ext')) : null,
        copyBtn(), citeBtn(() => citeFor('law', i)),
        R.view !== 'wall' ? btn(t('show.wall'), () => go({ view: 'wall', sub: '' }), 'btn', 'wall') : null,
        iceLaw && R.view !== 'iceberg' ? btn(t('show.iceberg'), () => go({ view: 'iceberg', sub: '' }), 'btn', 'iceberg') : null),
      deadLinkNote(r.law.url), URLMAP.has(r.law.url) ? guideNote(t('note.linkOriginal')) : null,
      h('nav', { class: 'pNav', 'aria-label': t('panel.sections') }, secs.map(x => h('button', { type: 'button', text: x.dataset.title, onclick: () => jumpTo(x) }))),
      ...secs]
  };
}
function bodyPanel(key) {
  const b = bodyTile(key);
  if (!b) return null;
  return bodyPanelOf(b);
}
function bodyPanelOf(tile) {
  const T = tile, id = T.id;
  const g = groupOfIce(T), j = join(T.id), li = j.law, mine = new Set(partsOf(T.label.toLowerCase())), twins = iceData.tiles.filter(x => x.kind === 'body' && x !== T && x.group !== T.group && partsOf(x.label.toLowerCase()).some(v => mine.has(v)));
  const facts = [[t('fact.type'), T.category && category(T.category)], [t('fact.shading'), T.classification && classification(T.classification)], [t('fact.badge'), T.countMark], [t('fact.group'), g?.label, true]].filter(x => x[1]);
  const secs = [], t4 = t('ref.table4');
  if (j.refs?.length) secs.push(sect('rec', tn('sec.matched', j.refs.length), t4,
    j.refs.map(ref => [h('small', { class: 'ref flush', text: ref }), recordNodes(recordsByRef.get(ref))])));
  else secs.push(sect('rec', tn('sec.matched', 1), t4, guideNote(t('body.noRecord'))));
  const flags = flagNodes([joinNote(id), ...iceData.flags.filter(f => f.tile === id || f.also === id).map(flagNote)]);
  if (flags.length) secs.push(sect('diff', t('sec.diff'), null, flags));
  if (li != null) secs.push(sect('law', t('sec.law'), t('view.wall'), enLang(h('p', { class: 'orig', text: rec(li).law.text })), btn(t('open.name', { name: lawLabel(li, LANG === 'zh') }), () => go({ panel: 'law/' + li }))));
  const fw = Object.entries(iceData.bodyMentions).find(([, ids]) => ids.includes(id));
  if (fw) secs.push(sect('fw', t('sec.undertaking'), null, btn(lawNode(+fw[0]), () => go({ panel: 'law/' + fw[0] }))));
  if (twins.length) secs.push(sect('twins', t('sec.twins'), String(twins.length),
    h('div', { class: 'stack' }, twins.map(x => btn([groupLawIdx(x) != null ? lawNode(groupLawIdx(x)) : enIf(LANG !== 'en', groupOfIce(x).label), ' · ' + t('sector.n', { s: x.sector })], () => go({ panel: 'body/' + x.id }))))));
  const pas = passageSect(passagesFor(null, T.id));
  if (pas) secs.push(pas);
  const ty = typeOf(recordsByRef.get(j.refs?.[0])) || BODY_TYPES[CATEGORY_MARK[T.category]];
  return {
    crumbs: [sectorCrumb(T.sector), li != null ? crumbBtn(g.label, 'law/' + li, LANG !== 'en' ? 'en' : null) : null],
    body: [
      h('span', { class: 'badge', text: T.kind === 'body' ? t('body.badge') : t('body.box') }), h('h2', { text: bodyName(T), tabIndex: -1, lang: bodyIsEn(T) ? 'en' : null }), LANG !== 'en' && !bodyIsEn(T) ? enLang(h('p', { class: 'refs', text: T.label })) : null,
      h('div', { class: 'facts' }, facts.map(([k, v, cepsLabel]) => h('div', {}, h('span', { class: 'k', text: k }), h('span', { class: 'v', text: v, lang: cepsLabel && LANG !== 'en' ? 'en' : null })))),
      ty && T.kind === 'body' ? h('p', { class: 'def statusNote' }, h('span', { class: 'src', text: t('src.type', { type: ty.mark + ' ' + typeName(ty) }) }), t('punct.space'), quoted(ty.text), gloss('gloss.type.' + ty.mark)) : null,
      h('div', { class: 'pActions' }, copyBtn(), T.kind === 'body' ? citeBtn(() => citeFor('body', id)) : null, R.view !== 'iceberg' ? btn(t('show.iceberg'), () => go({ view: 'iceberg', sub: '' }), 'btn', 'iceberg') : null),
      ...secs]
  };
}
function sectorPanel(s) {
  if (!SECTORS.includes(s)) return null;
  const sec = iceData.sectors.find(x => x.sector === s), sd = workbook.sectors[s];
  const laws = lawIds.filter(i => sectorOf(i) === s), boxes = iceData.tiles.filter(t => t.kind === 'law' && t.sector === s);
  return {
    crumbs: [],
    body: [
      h('span', { class: 'badge', text: t('sector.n', { s }) }), h('h2', { text: sectorName(s), tabIndex: -1 }),
      h('div', { class: 'facts' },
        sec ? h('div', {}, h('span', { class: 'k', text: t('fact.lawsFig3') }), h('span', { class: 'v', text: String(sec.laws) })) : null,
        sec ? h('div', {}, h('span', { class: 'k', text: t('fact.mandatesFig3') }), h('span', { class: 'v', text: String(sec.mandates) })) : null),
      h('div', { class: 'pActions' },
        btn(t('show.laws'), () => { F.sector = s; applyFilters(); go({ view: 'laws', sub: R.view === 'laws' ? viewSub() : fSub(), panel: narrow() ? '' : R.panel }); }, 'btn', 'table'),
        R.view !== 'iceberg' ? btn(t('show.iceberg'), () => go({ view: 'iceberg', sub: s }), 'btn', 'iceberg') : null),
      sd ? sect('def', t('sec.sectorDef'), t('ref.table', { n: 1, ref: sd.ref }), sd.notes.map(noteNode), gloss('gloss.sector.' + s)) : null,
      sect('wall', t('sec.wallEntries'), String(laws.length), h('div', { class: 'stack' }, laws.map(i =>
        h('button', { type: 'button', class: 'pill ' + SC[cells[i].status], title: statusLabel(cells[i].status), onclick: () => go({ panel: 'law/' + i }) }, h('i', { class: 'dot' }), h('span', {}, lawNode(i), h('small', { text: ' · ' + statusLabel(cells[i].status) })))))),
      sect('boxes', t('sec.iceLaws'), String(boxes.length), h('div', { class: 'stack' }, boxes.map(x => {
        const n = bodiesOfGroup(groupForLaw.get(x.id)).length;
        return btn([enIf(LANG !== 'en', x.label), ' · ' + tn('count.bodies', n)], () => go({ panel: panelFor(x) }));
      })))]
  };
}
let lastPanel = '', lastPanelView = '', trail = [], opener = null;
function renderPanel() {
  const panel = $('panel');
  if (R.panel === lastPanel && R.view === lastPanelView) return;
  const samePanel = R.panel === lastPanel, keep = $('pBody').scrollTop;
  lastPanelView = R.view;
  const viaPanel = panel.contains(document.activeElement);
  if (panel.hidden) opener = document.activeElement === document.body ? null : document.activeElement;
  const wasLaw = lastPanel.match(/^law\/(.+)$/), wasRow = wasLaw && R.view === 'laws' ? lawRows.get(/^\d+$/.test(wasLaw[1]) ? +wasLaw[1] : lawBySlug.get(wasLaw[1])) : null;
  lastPanel = R.panel;
  const [kind, ...rest] = R.panel.split('/'), id = rest.join('/');
  const li = lawIdx();
  const made = li >= 0 ? lawPanel(li) : kind === 'body' ? bodyPanel(id) : kind === 'sector' ? sectorPanel(id) : null;
  if (!made) {
    if (R.panel) notice(t('notice.missing'));
    panel.hidden = true; trail = []; lastPanel = '';
    // focus goes back to what opened the record; opened from a link, to its row in the table, or to the page
    const usable = n => n?.isConnected && !n.closest('[hidden]');
    if (viaPanel) (usable(opener) ? opener : usable(wasRow) ? wasRow.querySelector('button') : $('main')).focus({ preventScroll: true });
    return;
  }
  if (trail[trail.length - 2] === R.panel) trail.pop(); else if (trail[trail.length - 1] !== R.panel) trail.push(R.panel);
  $('pBack').hidden = trail.length < 2;
  const crumbs = made.crumbs.filter(Boolean);
  $('pCrumbs').replaceChildren(...crumbs.flatMap((c, i) => i ? [' › ', c] : [c]));
  $('pBody').replaceChildren(...made.body.filter(Boolean));
  panel.hidden = false;
  $('pBody').scrollTop = samePanel ? keep : 0;
  $('pBody').style.scrollPaddingTop = pNavH() + 8 + 'px';
  const h2 = $('pBody').querySelector('h2');
  if (viaPanel || (!samePanel && (narrow() || !opener?.closest?.('.cellsLayer')))) h2.focus({ preventScroll: true });
  else if (!samePanel) $('live').textContent = t('panel.details', { name: h2.textContent });
}
$('pBack').addEventListener('click', () => go({ panel: trail[trail.length - 2] || '' }));
$('pClose').addEventListener('click', closePanel);

/* ---------- Laws table ---------- */
const lawCols = [
  [t('col.law'), i => lawLabel(i)], [t('col.sector'), i => sectorOf(i)], [t('col.status'), i => STATUSES.indexOf(cells[i].status)],
  [t('sec.ia'), i => recBody(rec(i).assessment, i)], [t('sec.eval'), i => recBody(rec(i).evaluation, i)],
  [t('fact.govRecords'), i => govCount(i), 1], [t('col.iceBodies'), i => bodiesOfLaw(i).length, 1]];
let sortCol = -1, sortDir = 1;
const COLLATE = new Intl.Collator(LOCALE, { numeric: true });   // the reader's alphabet, with numbers in order of size
const lawRows = new Map();
const lawsOrder = h('span', { class: 'asof', id: 'lawsOrder' });
$('v-laws').querySelector('.lawsHead').append(lawsOrder);
function openRow(i, e) {
  if (e.detail > 1) return;   // the second click of a double-click would open whatever has moved under the pointer
  lawRows.get(i).querySelector('button').focus({ preventScroll: true });
  go({ panel: 'law/' + i });
}
function buildLaws() {
  const head = $('lawsTable').tHead.rows[0];
  lawCols.forEach(([label, , num], k) => head.append(h('th', { scope: 'col', class: num ? 'n' : null },
    h('button', { type: 'button', text: label, onclick: () => {   // up, down, then back to the opening order
      if (sortCol !== k) { sortCol = k; sortDir = 1; } else if (sortDir > 0) sortDir = -1; else { sortCol = -1; sortDir = 1; }
      refreshLaws(); syncFilterUrl();
    } }))));
  for (const i of lawIds) {
    const r = rec(i), clip = t => h('td', { class: 'clip' }, h('div', { title: t, text: t || '—' }));
    lawRows.set(i, h('tr', { onclick: e => openRow(i, e) },
      h('th', { class: 'law', scope: 'row' }, h('button', { type: 'button', text: lawLabel(i), lang: lawIsEn(i) ? 'en' : null }), refsShown(i) ? enLang(h('small', { text: refsShown(i) })) : null),
      h('td', { title: sectorName(sectorOf(i)), text: sectorOf(i) + ' · ' + sectorName(sectorOf(i)) }),
      h('td', {}, badge(cells[i].status)),
      enLang(clip(recBody(r.assessment, i))), enLang(clip(recBody(r.evaluation, i))),
      h('td', { class: 'n', text: r.governance ? String(govCount(i)) : '—' }),
      h('td', { class: 'n', text: iceLawOf.has(i) ? String(bodiesOfLaw(i).length) : '—' })));
  }
}
function shownLaws() {   // the entries the Laws table shows, in its order
  const ids = lawIds.filter(pass);
  if (sortCol >= 0) {
    const f = lawCols[sortCol][1];
    ids.sort((a, b) => { const x = f(a), y = f(b); return x === '' || y === '' ? (x === '') - (y === '') : (typeof x === 'string' ? COLLATE.compare(x, y) : x - y) * sortDir; });   // rows without a text stay last
  }
  return ids;
}
function refreshLaws() {
  const ids = shownLaws();
  $('lawsTable').tBodies[0].replaceChildren(...ids.map(i => lawRows.get(i)));
  if (!ids.length) $('lawsTable').tBodies[0].append(h('tr', { class: 'empty' }, h('td', { colSpan: lawCols.length }, t('laws.none') + t('punct.space'), btn(t('filter.clear'), clearFilters, 'pill', 'close'))));
  [...$('lawsTable').tHead.rows[0].cells].forEach((th, k) => {
    if (k === sortCol) th.setAttribute('aria-sort', sortDir > 0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort');
  });
  lawsOrder.textContent = sortCol < 0 ? t('laws.order') : '';
  markLawRow();
}
function markLawRow() {
  const li = lawIdx();
  for (const [i, tr] of lawRows) {
    tr.classList.toggle('current', li === i);
    if (li === i) tr.querySelector('button').setAttribute('aria-current', 'true'); else tr.querySelector('button').removeAttribute('aria-current');
  }
}
// the Laws table as shown (filters and order), with each row's workbook cell and links, for spreadsheets
function lawsCsv() {
  // a cell starting with = + - or @ would be read as a formula: an apostrophe keeps it text, and spreadsheets do not show it
  const cell = v => { const t = String(v); return '"' + (/^[-=+@]/.test(t) || t.charCodeAt(0) < 32 ? "'" + t : t).replace(/"/g, '""') + '"'; };
  const rows = [[t('col.law'), t('csv.refs'), ...(TITLES ? [t('csv.official')] : []), t('col.sector'), t('col.status'), t('sec.ia'), t('sec.eval'), t('fact.govRecords'), t('col.iceBodies'), t('csv.cell'), t('csv.source'), t('csv.guide')]];
  for (const i of shownLaws()) rows.push([lawName(i), lawRefs(i), ...(TITLES ? [(TITLES[i]?.acts || []).map(a => a.title).join(' | ')] : []), sectorOf(i) + ' · ' + sectorName(sectorOf(i)), statusLabel(cells[i].status), recBody(rec(i).assessment, i), recBody(rec(i).evaluation, i),
    rec(i).governance ? govCount(i) : '', iceLawOf.has(i) ? bodiesOfLaw(i).length : '', t('csv.table1', { ref: rec(i).law.ref }), rec(i).law.url || '', shareUrl(hrefFor({ view: 'laws', sub: '', panel: 'law/' + i }))]);
  const old = shownLaws().filter(i => oeilNow(rec(i).law.url));   // the export says so too when a source link no longer opens
  rows.push([], [t('csv.sourceLine', { citation: CITATION, date: DATA_DATE })], ...(LANG === 'en' ? [] : [[t('print.authoritative')]]),
    ...(old.length ? [[t('csv.oldLinks', { list: old.map(i => lawName(i) + t('cite.sep') + oeilNow(rec(i).law.url)).join(' | ') })]] : []),
    [t('csv.exported', { url: shareUrl(hrefFor({ panel: '' })), date: fmtDate(new Date()) })]);
  const name = 'eu-digital-laws-ceps-2026' + (fSub() ? '-' + fSub().split('+').join('-') : '') + (LANG === 'en' ? '' : '-' + LANG) + '.csv';
  const a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const csvBtn = btn('CSV', lawsCsv, 'btn csv', 'download');
csvBtn.title = t('csv.title'); csvBtn.setAttribute('aria-label', t('csv.title'));
$('v-laws').querySelector('.figBar').append(csvBtn);
// resize work waits a frame, so a change it causes is not reported back in the same pass (Safari logs that as an error)
new ResizeObserver(([e]) => requestAnimationFrame(() => $('v-laws').style.setProperty('--barH', e.target.offsetHeight + 'px'))).observe($('v-laws').querySelector('.figBar'));
// the header's height: on larger screens it stays at the top while the page scrolls, and what sticks sits below it (styles.css)
new ResizeObserver(([e]) => requestAnimationFrame(() => document.documentElement.style.setProperty('--headMeasured', e.target.offsetHeight + 'px'))).observe($('bar'));

/* ---------- Overview: charts, tables, findings ---------- */
function tableNode(t, key, name) {   // key: where the table's labels sit in the language files (its numbers stay as they are)
  const node = h('table', { class: 'data num' }), head = node.createTHead().insertRow(), lab = (k, en) => key ? tx(key + k, en) : en;
  t.columns.forEach((c, n) => head.append(h('th', { scope: 'col', text: lab('.h' + n, c) })));
  if (name) node.setAttribute('aria-label', name);
  const body = node.createTBody();
  t.rows.forEach((row, m) => body.append(h('tr', {}, row.map((v, k) => h(k ? 'td' : 'th', { scope: k ? null : 'row', text: lab('.' + m + '.' + k, String(v)) })))));
  return h('div', { class: 'tableWrap' }, node);
}
const chartImg = (c, id) => h('img', { src: c.image, alt: tx('chart.' + id + '.alt', c.alt), width: c.width, height: c.height, decoding: 'async' });
const chartNotes = id => policy.charts[id].notes.map((n, j) => tx('chart.' + id + '.notes.' + j, n));
function openChart(id) {
  const c = policy.charts[id], art = h('div', { class: 'chartScroll', tabIndex: 0, role: 'region', 'aria-label': t('chart.artwork', { n: id }) }, chartImg(c, id));
  const size = btn(t('chart.actual'), () => { const a = art.classList.toggle('actual'); size.textContent = a ? t('chart.fit') : t('chart.actual'); }, 'btn');
  $('chartTitle').textContent = c.caption;
  $('chartTitle').lang = LANG === 'en' ? '' : 'en';
  enLang($('chartTitle'));
  $('chartFull').replaceChildren(gloss('gloss.chart.' + id + '.caption') || '', h('div', { class: 'pActions' }, size, paperLink(c.pdfPage)), art,
    guideNotes(chartNotes(id)), ...c.tables.flatMap((x, j) => [h('h3', { class: 'partTitle', text: tx('chart.' + id + '.t' + j + '.title', x.title) }), tableNode(x, 'chart.' + id + '.t' + j, tx('chart.' + id + '.t' + j + '.title', x.title))]));
  $('chartDetail').showModal();
  $('chartDetail').scrollTop = 0;
}
$('chartClose').addEventListener('click', () => $('chartDetail').close());
/* Figure 1, redrawn from the dataset's numbers. Sizes are in real pixels and it redraws on resize, so text never shrinks. */
function drawFig1(host) {
  const c = policy.charts['1'], yrs = c.series.years, cum = c.series.cumulative, n = yrs.length;
  const W = Math.round(host.clientWidth);
  if (W < 120) return;
  let slim = W < 620; const H = Math.round(Math.max(240, Math.min(440, W * 0.44)));
  const m = { t: slim ? 22 : 36, r: slim ? 6 : 12, b: 30, l: 34 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b, band = pw / n, bw = Math.max(3, Math.min(26, band * 0.64));
  const top = 180, y = v => m.t + ph - v / top * ph, x = i => m.l + band * i + (band - bw) / 2;
  const i19 = yrs.indexOf(2019), i24 = yrs.indexOf(2024);
  const svg = s('svg', { class: 'fig1', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', tabindex: 0,
    'aria-label': t('fig1.aria', { title: c.title, first: cum[0], from: yrs[0], last: cum[n - 1], date: DATA_DATE, by2019: cum[i19], in2024: cum[i24] - cum[i24 - 1] }) });
  svg.append(s('defs', {}, s('pattern', { id: 'fig1hatch', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' },
    s('rect', { width: 5, height: 5, class: 'hBg' }), s('rect', { width: 2.4, height: 5, class: 'hFg' }))));
  for (let v = 0; v <= top; v += ph < 300 ? 40 : 20) svg.append(
    s('line', { class: v ? 'grid' : 'axis', x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }),
    s('text', { class: 'tick', x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, String(v)));
  const every = band * 5 > 46 ? 5 : 10;
  const bars = yrs.map((yr, i) => {
    const last = i === n - 1, bx = x(i), by = y(cum[i]), r = Math.min(2.5, bw / 2, m.t + ph - by);
    const bar = s('path', { class: 'bar1' + (last ? ' part' : ''), d: 'M' + bx + ' ' + (m.t + ph) + 'V' + (by + r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + (m.t + ph) + 'z' });
    svg.append(bar);
    if (last || (yr % every === 0 && yr !== 2025) || (i === 0 && band * 3 > 46)) svg.append(s('text', { class: 'tick', x: bx + bw / 2, y: H - 9, 'text-anchor': 'middle' }, yr + (last ? '*' : '')));
    return bar;
  });
  const mid = i => x(i) + bw / 2, inc24 = cum[i24] - cum[i24 - 1];
  host.replaceChildren(svg);   // on the page from here on, so the annotations can be measured
  if (!slim) {
    // the two annotations are CEPS's wording, in English in every language; a translated page gives its translation below the chart
    const xa = m.l + pw * 0.22, sp = ' ', long = [s('line', { class: 'lead', x1: xa, x2: x(i19) - 3, y1: y(cum[i19]), y2: y(cum[i19]) }),
      s('text', { class: 'note', x: xa, y: y(cum[i19]) - 8 }, s('tspan', { class: 'big' }, String(cum[i19])), sp + EN.ui['fig1.half']),
      s('line', { class: 'lead', x1: mid(i24), x2: mid(i24), y1: m.t - 14, y2: y(cum[i24]) - 3 }),
      s('text', { class: 'note', x: mid(i24) - 7, y: m.t - 12, 'text-anchor': 'end' }, s('tspan', { class: 'big' }, String(inc24)), sp + EN.ui['fig1.peak'])];
    svg.append(...long); long.forEach(enLang);
    const [a, b] = [long[1], long[3]].map(n => n.getBBox());
    if (a.x + a.width > x(i19) - 2 || b.x < m.l) { slim = true; long.forEach(n => n.remove()); }   // no room: the short labels
  }
  if (slim) svg.append(s('text', { class: 'big', x: mid(i19), y: y(cum[i19]) - 6, 'text-anchor': 'middle' }, String(cum[i19])),
    s('text', { class: 'note', x: mid(i24) - 1, y: y(cum[i24]) - 6, 'text-anchor': 'end' }, yrs[i24] + t('cite.sep') + '+' + inc24));
  svg.append(s('text', { class: 'big', x: mid(n - 1), y: y(cum[n - 1]) - 6, 'text-anchor': 'middle' }, String(cum[n - 1])));
  let cur = -1;
  const show = (i, evt, say) => {
    if (cur >= 0) bars[cur].classList.remove('on');
    cur = i;
    if (i < 0) { if (tipFor === svg) hideTip(); return; }
    bars[i].classList.add('on');
    const inc = i ? cum[i] - cum[i - 1] : cum[0];
    const nodes = [h('b', { text: i === n - 1 ? t('fig1.partYear', { year: yrs[i] }) : String(yrs[i]) }), h('span', { text: tn('fig1.cum', cum[i]) }), h('small', { text: inc ? tn('fig1.inc', inc) : t('fig1.none') })];
    if (say) $('live').textContent = nodes.map(x => x.textContent).join(t('punct.comma'));
    if (evt) return showTip(svg, nodes, evt);
    const r = bars[i].getBoundingClientRect();
    tip.replaceChildren(...nodes); tip.hidden = false; tipSince = performance.now(); tipFor = svg; placeTip(r.right - 8, Math.max(8, r.top - 44));
  };
  const hit = s('rect', { class: 'hit', x: m.l, y: m.t - 10, width: pw, height: ph + 10 });
  // a mouse reads the year under it; a finger can also slide along the years, and the reading stays when it lifts
  const read = e => show(Math.max(0, Math.min(n - 1, Math.floor((e.clientX - svg.getBoundingClientRect().left - m.l) / band))), e.pointerType === 'mouse' ? e : null);
  hit.addEventListener('pointerdown', read);
  hit.addEventListener('pointermove', read);
  hit.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') show(-1); });
  svg.addEventListener('keydown', e => {
    if (e.key === 'Escape' && cur >= 0) { e.stopPropagation(); show(-1); }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    show(Math.max(0, Math.min(n - 1, cur < 0 ? (e.key === 'ArrowLeft' ? n - 1 : 0) : cur + (e.key === 'ArrowRight' ? 1 : -1))), null, true);
  });
  svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) showTip(svg, [t('fig1.keys')]); });
  svg.addEventListener('blur', () => show(-1));
  svg.append(hit);
  if (LANG !== 'en' && !slim) host.append(h('p', { class: 'noteLine' }, h('span', { class: 'gloss' }, h('span', { class: 'tag', text: t('tag.gloss') }), ' ' + cum[i19] + t('punct.space') + t('fig1.half') + t('punct.stop') + inc24 + t('punct.space') + t('fig1.peak') + t('punct.stop').trim())));
}
function buildCharts() {
  const c1 = policy.charts['1'], c4 = policy.charts['4'];
  const fig1Host = h('div', { class: 'fig1Host' });
  let fig1W = 0;
  new ResizeObserver(() => requestAnimationFrame(() => { const w = Math.round(fig1Host.clientWidth); if (w !== fig1W) { fig1W = w; drawFig1(fig1Host); } })).observe(fig1Host);
  const head = (id, c, label) => h('header', {}, h('div', {}, h('small', { class: 'fig' }, t('fig.n', { n: id }) + ' · ', paperLink(c.pdfPage)), h('h3', { text: label, tabIndex: -1 }), enLang(h('p', { class: 'sub', text: c.title })), gloss('gloss.chart.' + id + '.title')),
    withName(btn(t('chart.open'), () => openChart(id), 'btn'), t('fig.n', { n: id })));
  $('charts').append(
    h('article', { class: 'card chartCard', id: 'chart-1' }, head('1', c1, t('chart.1')),
      fig1Host, h('p', { class: 'src slideHint', text: t('fig1.slide') }),
      h('p', { class: 'noteLine' }, h('i', { class: 'swatch' }), h('span', { class: 'src', text: t('fig1.note') + t('punct.space') }), quoted(c1.footnote), gloss('gloss.chart.1.footnote')),
      guideNotes([chartNotes('1')[0], tx('chart.1.redrawn', c1.redrawn)])),
    h('article', { class: 'card chartCard', id: 'chart-4' }, head('4', c4, t('chart.4')),
      h('div', { class: 'bars' }, c4.tables.map((tb, j) => {
        const total = tb.rows.reduce((a, r) => a + r[1], 0), lab = k => tx('chart.4.t' + j + '.' + k + '.0', tb.rows[k][0]);
        return h('div', { class: 'barBlock' }, h('h4', { text: tx('chart.4.t' + j + '.title', tb.title) }),
          h('div', { class: 'bar', role: 'img', 'aria-label': tb.rows.map((r, k) => lab(k) + ': ' + r[1]).join('; ') }, tb.rows.map((r, k) => {
            const seg = h('span', { class: 'k' + k, style: 'flex:' + r[1] + ' 0 0' });
            seg.addEventListener('mousemove', e => showTip(seg, [h('b', { text: t('nOf', { n: r[1], total }) }), h('small', { text: lab(k) })], e));
            seg.addEventListener('mouseleave', hideTip);
            return seg;
          })),
          h('ul', { class: 'legend' }, tb.rows.map((r, k) => h('li', {}, h('i', { class: 'k' + k }), h('span', { text: lab(k) }), h('b', { text: String(r[1]) })))));
      })),
      guideNotes(chartNotes('4'))));
}
let tableIdx = 0;
function showTable(k) {
  tableIdx = k;
  const tb = policy.tables[k];
  [...$('tableSegs').children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
  // the table's page in the paper sits at the right end of the button row, so the table and its notes start level
  $('tableLoc').replaceChildren(paperLink(tb.page));
  $('tableBody').replaceChildren(
    h('div', { class: 'tableMain' },
      tb.parts.map((p, j) => [p.title ? h('h3', { class: 'partTitle', text: tx('table.' + k + '.' + j + '.title', p.title) }) : null, tableNode(p, 'table.' + k + '.' + j, p.title ? tx('table.' + k + '.' + j + '.title', p.title) : tx('table.' + k + '.title', tb.title))])),
    tb.note || tb.comparison ? h('aside', { class: 'tableSide' },
      tb.note ? guideNote(tx('table.' + k + '.note', tb.note)) : null,
      tb.comparison ? h('p', {}, h('a', { class: 'pill', href: '#sources/n' + (tb.comparison - 1), text: t('cmp.link', { title: cmpTitle(tb.comparison - 1) }) })) : null) : '');
}
function buildOverview() {
  buildCharts();
  policy.tables.forEach((t, k) => $('tableSegs').append(h('button', { type: 'button', 'aria-pressed': 'false', text: tx('table.' + k + '.title', t.title), onclick: () => {
    showTable(k);
    R.sub = 'figures/t' + k; lastKey = 'overview/' + R.sub; setUrl(hrefFor({})); printHead();   // the address follows the table on screen
  } })));
  showTable(0);
  let group = null;
  policy.sections.forEach((r, i) => {
    if (r.group !== group) { group = r.group; $('rail').append(h('p', { class: 'railGrp', text: secGroup(i) })); }
    $('rail').append(h('a', { href: '#overview/findings/p' + i, 'data-p': i, text: headlineOf(i), onclick: sameHash }));
    const bodyNames = new Map();
    for (const id of r.bodies) { const t = iceById.get(id); if (!bodyNames.has(t.label)) bodyNames.set(t.label, []); bodyNames.get(t.label).push(t); }
    const notes = policy.comparisons.map((n, j) => j).filter(j => (r.number && policy.comparisons[j].findings?.includes(r.number)) || policy.comparisons[j].passages?.includes(i));
    const related = [
      r.laws.length ? [h('p', { class: 'lbl', text: t('find.onWall') }), h('div', { class: 'pills' }, r.laws.map(li => h('button', { type: 'button', class: 'pill ' + SC[cells[li].status], title: statusLabel(cells[li].status), onclick: () => go({ panel: 'law/' + li }) }, h('i', { class: 'dot' }), lawNode(li))))] : null,
      bodyNames.size ? [h('p', { class: 'lbl', text: t('find.bodies') }), h('div', { class: 'pills' }, [...bodyNames].map(([label, items]) =>
        btn([bodyNode(items[0]), items.length > 1 ? ' · ' + tn('count.boxes', items.length) : ''], () => go({ panel: 'body/' + items[0].id }))))] : null,
      notes.length ? [h('p', { class: 'lbl', text: t('find.notes') }), h('div', { class: 'pills' }, notes.map(j => h('a', { class: 'pill', href: '#sources/n' + j, text: cmpTitle(j) })))] : null
    ].filter(Boolean);
    $('findings').append(h('article', { class: 'finding', id: 'p-' + i },
      h('div', { class: 'fHead' },
        r.number ? null : h('small', { class: 'grp', text: secGroup(i) }),
        h('h3', { text: headlineOf(i), tabIndex: -1 }),
        r.heading ? h('p', { class: 'authorHead' }, h('span', { class: 'src', text: t('find.authorsHeading') }), quoted(r.heading), gloss('gloss.heading.' + i)) : null,
        h('p', { class: 'meta' }, paperLink(r.page, r.endPage), withName(copyBtn('#overview/findings/p' + i, t('copy.link'), 'linkBtn'), headlineOf(i)),
          withName(citeBtn(() => citeFor('finding', i, '#overview/findings/p' + i), 'linkBtn'), headlineOf(i)))),
      h('p', { class: 'txt' }, h('span', { class: 'tag', text: t('tag.summary') }), tx('section.' + i + '.text', r.text)),
      related.length ? h('div', { class: 'fRel' }, related) : null));
  });
  const spy = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) {
      const p = e.target.id.slice(2);
      const rail = $('rail');
      for (const a of rail.querySelectorAll('a')) {
        const on = a.dataset.p === p;
        a.classList.toggle('on', on);
        if (on && rail.scrollHeight > rail.clientHeight) rail.scrollTop = a.offsetTop - rail.clientHeight / 2;
      }
    }
  }, { rootMargin: '-5% 0px -75% 0px' });   // the viewport: on small screens the page itself scrolls, not the view
  for (const a of $('findings').children) spy.observe(a);
}
function flash(node) { node.classList.remove('flash'); void node.offsetWidth; node.classList.add('flash'); }
function showOverview(sub, changed) {
  const [tab = 'figures', arg] = (sub || 'figures').split('/');
  const findings = tab === 'findings';
  $('ovFigures').hidden = findings; $('ovFindings').hidden = !findings;
  for (const a of document.querySelectorAll('.tabs a')) a.setAttribute('aria-current', String(a.dataset.tab === (findings ? 'findings' : 'figures')));
  if (changed && arg?.[0] === 't' && policy.tables[+arg.slice(1)]) showTable(+arg.slice(1));
  if (!changed || returnTo != null) return;   // Back and Forward keep the reader's place
  const n = arg ? +arg.slice(1) : NaN;
  if (arg?.[0] === 'p' && $('p-' + n)) { $('p-' + n).scrollIntoView({ block: 'start' }); flash($('p-' + n)); $('p-' + n).querySelector('h3').focus({ preventScroll: true }); }
  else if (arg?.[0] === 't' && policy.tables[n]) { $('tablesHeading').scrollIntoView({ block: 'start' }); $('tablesHeading').focus({ preventScroll: true }); }
  else if (arg?.[0] === 'c' && $('chart-' + n)) { $('chart-' + n).scrollIntoView({ block: 'start' }); $('chart-' + n).querySelector('h3').focus({ preventScroll: true }); }
  else if (!arg) scrollTo(0, 0);
}

/* ---------- Sources & method ---------- */
// the section menu stays at the top while the page scrolls and wraps to two or three rows on narrower screens:
// its height tells a section where to land when the menu jumps to it (styles.css, --subH)
const measureSub = () => { const v = $('srcNav').offsetHeight; if (v) $('v-sources').style.setProperty('--subH', v + 'px'); };   // hidden, it has no height: keep the last one
new ResizeObserver(() => requestAnimationFrame(measureSub)).observe($('srcNav'));
function buildSources() {
  const body = $('srcBody'), add = (id, title, ...kids) => {
    const sec = h('section', { class: 'srcSec', id: 'src-' + id }, h('h2', { text: title, tabIndex: -1 }), kids);
    body.append(sec);
    $('srcNav').append(btn(title, () => { sec.scrollIntoView({ block: 'start' }); sec.querySelector('h2').focus({ preventScroll: true }); }));
  };
  add('about', t('src.about'),
    h('p', { class: 'plain' }, t('about.1')),
    h('p', { class: 'plain' }, t('about.2')),
    h('dl', { class: 'credits' },
      h('dt', { text: t('about.source') }), h('dd', {}, enLang(h('span', { text: CITATION })), ' ' + t('about.asof', { date: DATA_DATE })),
      h('dt', { text: t('about.madeBy') }), h('dd', { class: 'madeBy' }, nameLink(MAKER[0], 'author noopener'), t('punct.parenOpen'), nameLink(MAKER[1]), t('punct.parenClose'), fpLogo()),
      h('dt', { text: t('about.updated') }), h('dd', { text: UPDATED_DATE }),
      h('dt', { text: t('about.typeface') }), h('dd', { text: t('about.font') }),
      REPO ? [h('dt', { text: t('about.code') }), h('dd', {}, ext(REPO, t('about.repo')), ' · ', ext(REPO + '/issues', t('about.issue')), ' · ', ext(REPO + '/commits/main', t('about.changes')))] : null,
      h('dt', { text: t('about.licences') }), h('dd', {}, ...tNodes('about.licenceText', { cc: ext('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0') })),
      LANG !== 'en' ? [h('dt', { text: t('about.language') }), h('dd', { text: t('about.translation') })] : null));
  add('status', t('src.status'), h('dl', { class: 'statusKey' }, STATUSES.map(statusKeyRow)),
    h('div', { class: 'skNotes' },
      h('p', {}, t('status.asof', { date: DATA_DATE }) + t('punct.space'), paperLink(11)),
      h('p', {}, t('status.entries', { n: lawIds.length })),
      guideNote(CAUTION)));
  if (workbook.bodyTypes) add('types', t('src.types'),
    h('p', { class: 'plain' }, t('types.intro')),
    h('dl', { class: 'typeKey' }, workbook.bodyTypes.items.map(x => h('div', {}, h('dt', { text: x.mark + ' ' + typeName(x) }), h('dd', {}, quoted(x.text), gloss('gloss.type.' + x.mark))))),
    h('p', { class: 'src', text: t('types.cells', { ref: workbook.bodyTypes.ref }) }));
  add('files', t('src.files'), h('ul', { class: 'fileList' },
    h('li', {}, h('a', { href: PAPER, target: '_blank', rel: 'noopener' }, icon('file'), t('file.overview'), icon('external', 'ext'))),
    h('li', {}, h('a', { href: 'ceps/Figure-2-Green-Wall.pdf', target: '_blank', rel: 'noopener' }, icon('file'), t('fig.n', { n: 2 }) + ' · ' + t('view.wall'), icon('external', 'ext'))),
    h('li', {}, h('a', { href: 'ceps/Figure-3-Governance-Iceberg.pdf', target: '_blank', rel: 'noopener' }, icon('file'), t('fig.n', { n: 3 }) + ' · ' + t('view.iceberg'), icon('external', 'ext'))),
    h('li', {}, h('a', { href: 'ceps/Dataset-of-EU-Digital-Laws-November-2026.xlsx', download: '' }, icon('download'), t('file.workbook')))),
    h('p', { class: 'plain small' }, tNodes('file.method', { link: ext(METHOD, t('file.methodLink')) })),
    LANG !== 'en' ? h('p', { class: 'plain small', text: t('file.english') }) : null);
  add('count', t('src.count'),
    guideNote(tx('ice.countDifference', iceData.countDifference), t('punct.space'), h('small', { class: 'ref flush', text: t('ref.table', { n: 4, ref: iceData.flags.find(f => !f.tile && f.law == null).ref }) })),
    h('p', { class: 'plain' }, t('count.footnote') + t('punct.space'), paperLink(10)),
    cepsQuote(iceData.counting, t('fig.n', { n: 3 })), gloss('gloss.ice.counting'), cepsQuote(iceData.reading, t('fig.n', { n: 3 })), gloss('gloss.ice.reading'));
  add('sectors', t('src.sectors'), h('div', { class: 'card' }, h('div', { class: 'tableWrap' }, h('table', { class: 'data num', 'aria-label': t('src.sectors') },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: t('sectors.col') }), h('th', { scope: 'col', text: t('sectors.laws') }), h('th', { scope: 'col', text: t('sectors.mandates') }))),
    h('tbody', {}, iceData.sectors.map(s => h('tr', {}, h('th', { scope: 'row' }, h('a', { href: '#iceberg/' + s.sector + '~sector/' + s.sector, text: s.sector + ' · ' + iceSectorName(s) })), h('td', { text: String(s.laws) }), h('td', { text: String(s.mandates) }))))))));
  add('compare', t('src.compare'), h('div', { class: 'notesGrid' }, policy.comparisons.map((n, j) => h('article', { class: 'card note', id: 'n-' + j },
    h('p', { class: 'tag', text: t('tag.note') }),
    h('h3', { text: cmpTitle(j), tabIndex: -1 }), h('p', { text: cmpText(j) }),
    h('p', {}, pageLinks(n.pages)),
    n.workbook ? h('p', { class: 'wbRef', text: t('cmp.workbook', { ref: wbCells(n.workbook) }) }) : null,
    n.laws ? h('div', { class: 'pills' }, n.laws.map(li => btn(lawNode(li), () => go({ view: 'wall', sub: '', panel: 'law/' + li })))) :
      n.fig ? h('a', { class: 'pill', href: n.fig === 2 ? '#wall' : '#iceberg', text: n.fig === 2 ? t('open.wall') : t('open.iceberg') }) : null))));
  // the same rules the law records use, listed in one place
  const named = lawIds.filter(namesDiffer), commented = lawIds.filter(commentSaysUpdate), dead = lawIds.filter(i => oeilNow(rec(i).law.url));
  const lawLink = i => h('a', { href: '#wall~law/' + i, text: lawLabel(i, true), lang: lawIsEn(i) ? 'en' : null });
  const list = ids => ids.flatMap((i, k) => k ? [t('list.sep'), lawLink(i)] : [lawLink(i)]);
  add('names', t('src.names'),
    h('p', { class: 'plain' }, h('span', { class: 'tag', text: t('tag.note') }), ' ' + t('names.intro', { n: named.length })),
    h('div', { class: 'card' }, h('div', { class: 'tableWrap' }, h('table', { class: 'data', 'aria-label': t('src.names') },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: t('fig.n', { n: 2 }) }), h('th', { scope: 'col', text: t('names.table1') }))),
      h('tbody', {}, named.map(i => h('tr', {}, h('th', { scope: 'row' }, enLang(h('a', { href: '#wall~law/' + i, text: nameOf(cells[i]) }))),
        h('td', {}, enLang(h('span', { text: clean(rec(i).law.text) })), h('small', { class: 'ref', text: rec(i).law.ref })))))))),
    commented.length ? h('p', { class: 'plain' }, ...tNodes('names.commented', { app: statusCited('Applicable law'), list: h('span', {}, list(commented)) })) : null,
    dead.length ? h('p', { class: 'plain' }, ...tNodes('names.dead', { list: h('span', {}, list(dead)) })) : null);
  add('diff', t('src.iceDiff'),
    h('p', { class: 'plain' }, h('span', { class: 'tag', text: t('tag.notes') }), ' ' + t('iceDiff.intro')),
    h('ul', { class: 'flags' }, iceData.flags.filter(f => f.tile || f.law != null).map(f => h('li', {}, flagNote(f) + t('punct.space'),
      f.ref ? h('small', { class: 'ref flush', text: t('ref.table', { n: 4, ref: f.ref }) }) : null,
      f.tile ? withName(btn(t('show.iceberg'), () => go({ view: 'iceberg', sub: '', panel: panelFor(iceById.get(f.tile)) })), bodyName(iceById.get(f.tile))) : withName(btn(t('show.wall'), () => go({ view: 'wall', sub: '', panel: 'law/' + f.law })), lawLabel(f.law))))));
  add('listed', t('src.listed'), h('ul', { class: 'links' }, workbook.general.map(g => h('li', {}, enLang(ext(g.url, g.text)), h('small', { class: 'ref', text: g.ref })))));
  add('terms', t('src.terms'),
    h('p', { class: 'plain' }, t('terms.text')),
    h('p', { class: 'plain' }, t('terms.citeAs') + t('punct.space'), enLang(h('span', { text: CITATION }))),
    h('p', {}, citeBtn(() => CITATION)),
    h('p', { class: 'plain' }, ...tNodes('terms.notice', { page: paperLink(policy.notice.page, 0, true) })));
}

/* ---------- search: word by word, ignoring spaces, hyphens and brackets, with close matches as a fallback ---------- */
// words a citation adds around an act number: they count when present but are not required
const SOFT = new Set(['regulation', 'directive', 'decision', 'eu', 'ec', 'eec', 'euratom', 'no', 'the', 'of', 'and', 'on', 'for', 'in', 'to', 'a', 'an']);
const wordsOf = v => norm(v).replace(/https?:\/\/\S+/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function prep(text) {   // letters and digits only, with the positions where words start
  const words = wordsOf(text), starts = new Set(), ends = [];
  let compact = '';
  for (const w of words) { starts.add(compact.length); compact += w; ends.push(compact.length); }
  return { compact, starts, ends, words };
}
// where the word holding position i ends: a match inside a word must not run on into the next one
function wordEnd(doc, i) {
  let lo = 0, hi = doc.ends.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (doc.ends[mid] > i) hi = mid; else lo = mid + 1; }
  return doc.ends[lo];
}
function parseQuery(raw) {
  const words = wordsOf(raw), need = words.filter(w => !SOFT.has(w));
  return { words, whole: words.join(''), need: need.length ? need : words };
}
// 2: from the start of a word (it may run on across words, so "nis2" finds "NIS 2"),
// 1: inside one word (terms of five characters or more, so "privacy" finds "ePrivacy"; Chinese is written without spaces,
//    so there two characters are enough), 0: absent
function found(doc, t) {
  const min = /^\p{Script=Han}+$/u.test(t) ? 2 : 5;
  let i = doc.compact.indexOf(t), inside = false;
  while (i >= 0) {
    if (doc.starts.has(i)) return 2;
    if (!inside && t.length >= min && wordEnd(doc, i) >= i + t.length) inside = true;
    i = doc.compact.indexOf(t, i + 1);
  }
  return inside ? 1 : 0;
}
function matches(doc, qq) {   // 0: no match; higher: closer
  if (!qq.whole) return 0;
  const w = found(doc, qq.whole);
  if (w) return 2 + w;
  if (qq.need.length === 1 && qq.need[0] === qq.whole) return 0;
  let s = 0;
  for (const t of qq.need) { const f = found(doc, t); if (!f) return 0; s += f; }
  return s / qq.need.length;
}
function score(it, qq) {   // matches in the name rank first: exact name, then a whole word or acronym, then the start
  const t = matches(it.title, qq);
  if (!t) return matches(it.key, qq);
  return 100 + t * 10 + (it.title.compact === qq.whole) * 50 + it.title.words.includes(qq.whole) * 20 + it.paren.has(qq.whole) * 10 + it.title.compact.startsWith(qq.whole) * 5;
}
function osa(a, b, max) {   // edit distance counting a swap of two letters as one edit; gives up past max
  let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v; if (v < low) low = v;
    }
    if (low > max) return max + 1;
    prev2 = prev; prev = cur;
  }
  return prev[b.length];
}
let index = null, vocab = null;
// official short titles that CEPS abbreviates: searched, never shown
const ALSO = { 'AI Act': 'Artificial Intelligence Act', 'Crypto-Assets Regulation (MiCA)': 'Markets in Crypto-Assets Regulation' };
function closeWord(w) {   // the most frequent indexed word within one edit, or two for long words
  if (w.length < 4 || /\d/.test(w) || vocab.has(w)) return null;
  const max = w.length >= 8 ? 2 : 1;
  let best = null, bd = max + 1, bn = 0;
  for (const [v, n] of vocab) {
    if (Math.abs(v.length - w.length) > max) continue;
    const d = osa(w, v, max);
    if (d <= max && (d < bd || (d === bd && n > bn))) { best = v; bd = d; bn = n; }
  }
  return best;
}
const searchItem = (t, s, key, href, en) => ({ t, s, href, en, title: prep(t), key: prep(t + ' ' + key), paren: new Set([...t.matchAll(/\(([^)]+)\)/g)].map(m => wordsOf(m[1]).join(''))) });
const recText = r => r ? [r.text, ...(r.notes || [])].join(' ') : '';
const groupLawIdx = x => { const g = groupOfIce(x), li = g && join(g.id).law; return li ?? null; };
const groupLaw = x => { const li = groupLawIdx(x); return li != null ? lawLabel(li) : ''; };
function buildIndex() {
  const bodies = new Map();   // one result per body, however many law groups it serves
  for (const t of iceData.tiles) if (t.kind === 'body') { const k = t.label.toLowerCase(); bodies.has(k) ? bodies.get(k).push(t) : bodies.set(k, [t]); }
  index = [
    [t('res.laws'), lawIds.map(i => searchItem(lawLabel(i), [refsShown(i), statusLabel(cells[i].status)].filter(Boolean).join(' · '),
      [lawName(i), ALSO[lawName(i)] || '', DISPLAY?.[i] ? [DISPLAY[i].designation, DISPLAY[i].short, DISPLAY[i].acronym].filter(Boolean).join(' ') : '', recText(rec(i).law), nameOf(cells[i]), iceLawOf.get(i)?.label || '', recText(rec(i).assessment), recText(rec(i).evaluation), ...(TITLES?.[i]?.acts || []).map(a => a.title)].join(' '), () => hrefFor({ panel: 'law/' + i })))],
    [t('res.bodies'), [...bodies.values()].map(ts => {
      const b = ts[0], groups = ts.map(x => groupOfIce(x).label);
      return searchItem(bodyName(b), (ts.length > 1 ? tn('res.groups', ts.length, { list: groups.join(t('punct.list')) }) : t('sector.n', { s: b.sector }) + ' · ' + groups[0]) + (b.category ? ' · ' + category(b.category) : ''),
        ts.map(x => [b.label, x.category || '', x.category ? category(x.category) : '', groupOfIce(x).label, groupLaw(x), (li => li != null ? lawName(li) : '')(groupLawIdx(x)), ...(join(x.id).refs || []).map(r => recordsByRef.get(r)?.text || '')].join(' ')).join(' '), () => hrefFor({ panel: 'body/' + b.id }));
    })],
    [t('res.findings'), policy.sections.map((r, i) => searchItem(headlineOf(i), r.heading ? t('res.heading', { heading: r.heading }) : secGroup(i),
      [r.heading || '', r.text, LANG === 'en' ? '' : headline(r) + ' ' + tx('section.' + i + '.text', r.text)].join(' '), () => '#overview/findings/p' + i, r.heading))],
    [t('res.tables'), policy.tables.map((x, i) => searchItem(tx('table.' + i + '.title', x.title), x.note ? tx('table.' + i + '.note', x.note) : '', x.title + ' ' + x.parts.map((p, j) => [p.title, p.title && tx('table.' + i + '.' + j + '.title', p.title), ...p.rows.flatMap((r, m) => r.map((v, k) => String(v) + ' ' + tx('table.' + i + '.' + j + '.' + m + '.' + k, String(v))))].filter(Boolean).join(' ')).join(' ') + ' ' + (x.note || '') + ' ' + (x.note ? tx('table.' + i + '.note', x.note) : ''), () => '#overview/figures/t' + i))],
    [t('res.notes'), policy.comparisons.map((n, i) => searchItem(cmpTitle(i), cmpText(i), [n.title, n.text, cmpText(i)].join(' '), () => '#sources/n' + i))]
  ];
  vocab = new Map();
  for (const [, items] of index) for (const it of items) for (const w of it.key.words) if (w.length >= 4) vocab.set(w, (vocab.get(w) || 0) + 1);
}
// the figures highlight what the search matches, with the same rules
const wallDocs = cells.map((c, i) => prep(nameOf(c) + ' ' + (c.status ? rec(i).law.text : '')));
const iceDocs = iceItems.map(t => {
  const j = join(t.id), extra = (j.refs || []).map(r => r + ' ' + (recordsByRef.get(r)?.text || ''));
  if ((t.kind === 'law' || t.kind === 'group') && j.law != null) extra.push(nameOf(cells[j.law]), rec(j.law).law.text);
  return prep([t.label, t.category || '', ...extra].join(' '));
});
const figureTest = docs => { const qq = parseQuery(q.value); return qq.whole ? i => matches(docs[i], qq) > 0 : null; };
const q = $('q'), results = $('results');
const openGroups = new Set();
function lookup(qq) {
  const out = [];
  for (const [label, items] of index) {
    const hits = items.map((it, k) => [it, score(it, qq), k]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]);
    if (hits.length) out.push([label, hits]);
  }
  return out;
}
function runSearch() {
  if (!index) buildIndex();
  wall.mark(figureTest(wallDocs)); ice.mark(figureTest(iceDocs));
  let qq = parseQuery(q.value), note = null;
  if (!qq.whole) { closeSearch(); return; }
  let groups = lookup(qq);
  if (!groups.length) {   // nothing found: try the closest spelling of each word
    const fixed = qq.words.map(w => closeWord(w) || w);
    if (fixed.join(' ') !== qq.words.join(' ')) {
      const alt = parseQuery(fixed.join(' ')), more = lookup(alt);
      if (more.length) { groups = more; qq = alt; note = h('p', { class: 'hint' }, t('res.close', { q: fixed.join(' ') })); }
    }
  }
  const out = note ? [note] : [];
  for (const [label, hits] of groups) {
    const all = openGroups.has(label);
    out.push(h('p', { class: 'rh' }, label, hits.length > 6
      ? h('button', { type: 'button', text: all ? t('showFewer') : t('showAll', { n: fmtNum(hits.length) }), onclick: e => { e.stopPropagation(); all ? openGroups.delete(label) : openGroups.add(label); runSearch(); q.focus(); } })
      : h('span', { text: String(hits.length) })));
    for (const it of all ? hits : hits.slice(0, 6)) out.push(h('a', { href: it.href(), onclick: e => { sameHash(e); pickResult(); } }, it.t, h('small', {}, it.en && LANG !== 'en' ? tNodes('res.heading', { heading: enLang(h('span', { text: it.en })) }) : it.s.length > 110 ? it.s.slice(0, 110) + '…' : it.s)));
  }
  const first = out.find(n => n.tagName === 'A');
  if (first) first.append(h('kbd', { class: 'enter', 'aria-hidden': 'true', title: t('res.enterTitle'), text: t('res.enter') }));
  results.replaceChildren(...(first ? out : [h('p', { text: t('res.none', { q: q.value.trim() }) })]));
  results.hidden = false;
  const shown = results.querySelectorAll('a').length;
  $('live').textContent = first ? (note ? tn('res.shownFor', shown, { q: qq.words.join(' ') }) : tn('res.shown', shown)) : t('res.noneShort');
}
function closeSearch() { results.hidden = true; }
function pickResult() { q.value = ''; wall.mark(null); ice.mark(null); closeSearch(); }
q.addEventListener('input', () => { openGroups.clear(); runSearch(); });
q.addEventListener('focus', () => { if (q.value) runSearch(); });
q.addEventListener('keydown', e => {
  const links = [...results.querySelectorAll('a')];
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (!results.hidden) links[0]?.focus();
  } else if (e.key === 'Enter') {
    const a = links[0];
    if (a && !results.hidden) { nav(a.getAttribute('href')); pickResult(); }
  } else if (e.key === 'Escape') { if (results.hidden) { q.value = ''; runSearch(); } closeSearch(); }
});
results.addEventListener('keydown', e => {
  const links = [...results.querySelectorAll('a')], i = links.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); (links[i + (e.key === 'ArrowDown' ? 1 : -1)] || q).focus(); }
  else if (e.key === 'Escape') { e.stopPropagation(); closeSearch(); q.focus(); }
});
document.addEventListener('click', e => { if (!$('searchBox').contains(e.target)) closeSearch(); });
$('searchBox').addEventListener('focusout', e => { if (e.relatedTarget && !$('searchBox').contains(e.relatedTarget)) closeSearch(); });
$('skip').addEventListener('click', e => { e.preventDefault(); $('main').focus(); });
if (/Mac|iPhone|iPad/.test(navigator.platform || '')) $('qHint').textContent = '⌘K';
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); q.focus({ preventScroll: getComputedStyle($('bar')).position === 'sticky' }); q.select(); }
  else if (e.key === 'Escape' && !tip.hidden) hideTip();   // the label over a box closes first, then the record
  else if (e.key === 'Escape' && !typing && !document.querySelector('dialog[open]') && R.panel) closePanel();
});

/* ---------- the page around the views, in the reader's language; the language picker ---------- */
function translateShell() {
  // each language names its own address, as the hreflang links do, so search engines index the French and Chinese pages as pages of their own
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', withLang(PUBLIC_URL, LANG));
  document.documentElement.lang = L.htmlLang;
  if (LANG !== 'en') {
    for (const el of document.querySelectorAll('[data-t]')) {
      const slots = {};
      for (const s of el.querySelectorAll('[data-slot]')) slots[s.dataset.slot] = s;
      el.replaceChildren(...tNodes(el.dataset.t, slots));
    }
    for (const el of document.querySelectorAll('[data-ta]')) for (const pair of el.dataset.ta.split(';')) { const [attr, key] = pair.split(':'); el.setAttribute(attr, t(key)); }
    if (COMPANY_EN && L.companyUrl) for (const el of document.querySelectorAll('a[href="' + COMPANY_EN + '"]')) el.href = L.companyUrl;
    for (const el of document.querySelectorAll('[data-slot=maker]')) for (const n of el.childNodes) if (n.nodeType === 3) n.textContent = n.textContent.replace(' (', t('punct.parenOpen')).replace(')', t('punct.parenClose'));
    for (const el of document.querySelectorAll('[data-slot=citation]')) el.setAttribute('lang', 'en');
    for (const sel of ['#wallTpl', '#iceTpl']) $(sel.slice(1)).content.firstElementChild?.setAttribute('lang', 'en');   // the figures are CEPS's, in English
    $('foot').append(h('span', { class: 'tnote', text: t('foot.translated') }));   // every translated page says that English is authoritative
  }
  for (const el of document.querySelectorAll('[data-slot=date]')) el.textContent = UPDATED_DATE;
  for (const el of document.querySelectorAll('[data-slot=dataDate]')) el.textContent = DATA_DATE;
  const pick = $('lang');
  if (!pick || !MULTI) return;
  pick.hidden = false;
  for (const b of pick.querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === LANG));
    b.addEventListener('click', () => {
      if (b.dataset.lang === LANG) return;
      try { localStorage.setItem('edp-lang', b.dataset.lang); sessionStorage.setItem('edp-lang-switched', '1'); } catch {}
      location.href = withLang(location.href, b.dataset.lang);   // the view, record, filters and sort order are in the address, so they stay
    });
  }
  let switched = false;
  try { switched = sessionStorage.getItem('edp-lang-switched') === '1'; sessionStorage.removeItem('edp-lang-switched'); } catch {}
  if (switched) setTimeout(() => { pick.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); $('live').textContent = t('lang.now'); }, 0);
}

/* ---------- render ---------- */
function renderIceberg(li) {
  ice.show();
  ice.mark(figureTest(iceDocs));
  focusSector(SECTORS.includes(R.sub) ? R.sub : '');
  const body = R.panel.match(/^body\/(.+)/);
  const isec = R.panel.match(/^sector\/([A-L])$/);
  const t = li >= 0 ? iceLawOf.get(li) : body ? bodyTile(body[1]) : isec ? iceData.sectors.find(x => x.sector === isec[1]) : null;
  const rel = new Set();
  if (t && t.kind !== 'sector') {
    const group = t.kind === 'body' ? iceById.get(t.group) : groupForLaw.get(t.id);
    const lawTile = t.kind === 'body' ? iceById.get(group?.law) : t;
    for (const x of [lawTile, group, ...(t.kind === 'body' ? [] : bodiesOfGroup(group))]) if (x && x !== t) rel.add(iceItems.indexOf(x));
  }
  ice.relate(rel);
  ice.select(t ? iceItems.indexOf(t) : -1);
}
// a short message at the foot of the screen, also read out
function notice(text) {
  const n = $('notice');
  n.textContent = text; n.hidden = false; $('live').textContent = text;
  clearTimeout(notice.timer);
  notice.timer = setTimeout(() => { n.hidden = true; }, 7000);
}
let lastKey = '';
function render() {
  R = parse();
  const key = R.view + '/' + R.sub, changed = key !== lastKey, viewChanged = R.view !== lastKey.split('/')[0];
  lastKey = key;
  hideTip();
  // the row of the record that opens or closes stays where it is on the screen while the table changes width
  const rowOf = p => { const m = p.match(/^law\/(.+)$/); return m && lawRows.get(/^\d+$/.test(m[1]) ? +m[1] : lawBySlug.get(m[1])); };
  const row = R.view === 'laws' && !viewChanged && R.panel !== lastPanel ? rowOf(R.panel) || rowOf(lastPanel) : null, at = row?.isConnected ? row.getBoundingClientRect() : null;
  if (viewChanged) scrollTo(0, 0);   // the whole page scrolls at every width (styles.css), so a new view starts at the top
  for (const v of VIEWS) $('v-' + v).hidden = v !== R.view;
  for (const a of $('views').children) {
    if (a.dataset.view === R.view) { a.setAttribute('aria-current', 'page'); if (viewChanged) a.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }
    else a.removeAttribute('aria-current');
  }
  try { renderPanel(); } catch (err) { console.error(err); $('panel').hidden = true; lastPanel = ''; }
  const li = lawIdx();
  if (R.view === 'laws' || R.view === 'wall') { if (R.sub && R.sub !== viewSub()) { readF(R.sub); applyFilters(); } else syncFilterUrl(); }
  if (R.view === 'overview') showOverview(R.sub, changed);
  if (R.view === 'laws') {
    markLawRow();
    if (at && at.bottom > 0 && at.top < innerHeight) scrollBy(0, row.getBoundingClientRect().top - at.top);
    if (li >= 0 && viewChanged) lawRows.get(li)?.scrollIntoView({ block: 'center' });
  }
  if (R.view === 'wall') {
    const first = !wall.built;
    wall.show();
    if (first) applyFilters();
    wall.mark(figureTest(wallDocs));
    const wsec = R.panel.match(/^sector\/([A-L])$/);
    wall.select(li >= 0 ? li : wsec ? cells.indexOf(headings[SECTORS.indexOf(wsec[1])]) : -1);
  }
  if (R.view === 'iceberg') {
    if (ice.built) renderIceberg(li);
    else if (!$('v-iceberg').classList.contains('loading')) {
      // the Iceberg is about 27,000 drawn shapes: say so first, let that paint, then build it
      $('v-iceberg').classList.add('loading');
      $('live').textContent = t('ice.loading');
      requestAnimationFrame(() => setTimeout(() => { $('v-iceberg').classList.remove('loading'); if (R.view === 'iceberg') { renderIceberg(lawIdx()); $('live').textContent = t('ice.ready'); } }, 0));
    }
  }
  if (R.view === 'sources') measureSub();
  if (R.view === 'sources' && changed && returnTo == null) {
    const n = $('n-' + R.sub.slice(1));
    if (R.sub[0] === 'n' && n) { n.scrollIntoView({ block: 'start' }); flash(n); n.querySelector('h3').focus({ preventScroll: true }); } else scrollTo(0, 0);
  }
  // the tab names the open record, so bookmarks, history and printouts say what they are
  const record = $('panel').hidden ? '' : $('pBody').querySelector('h2')?.textContent;
  document.title = [record, t('view.' + R.view), 'EU Digital Policy'].filter(Boolean).join(' · ');
  printHead();
  if (returnTo != null) { const y = returnTo; returnTo = null; scrollTo(0, y); requestAnimationFrame(() => { if (Math.abs(scrollY - y) > 2) scrollTo(0, y); }); }
}
$('v-iceberg').querySelector('.figPort').dataset.loading = t('ice.loading') + '…';
translateShell();
buildOverview();
buildLaws();
buildSources();
applyFilters();
addEventListener('hashchange', moved);
returnTo = steps[step]?.[0] === location.hash ? steps[step][1] : null;   // a reload, or a return from another page
render();
started = true;
$('tooOld')?.remove();
