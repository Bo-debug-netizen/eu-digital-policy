'use strict';
// if anything stops the guide from starting, say so and point to the CEPS files themselves
let started = false;
addEventListener('error', e => { if (!started && !/ResizeObserver/.test(e.message || '')) startFailed(); });
function startFailed() {
  const main = document.getElementById('main');
  if (!main || document.getElementById('failed')) return;
  for (const v of main.querySelectorAll('.view')) v.hidden = true;
  main.insertAdjacentHTML('afterbegin', '<section id="failed" class="view page" role="alert"><h1>EU Digital Policy could not start</h1>' +
    '<p class="lead">The CEPS data is still available: the <a href="ceps/Dataset_112026-Policy-overview.pdf">policy overview (PDF)</a>, the ' +
    '<a href="ceps/Dataset-of-EU-Digital-Laws-November-2026.xlsx">Excel workbook</a>, <a href="ceps/Figure-2-Green-Wall.pdf">Figure 2</a> and ' +
    '<a href="ceps/Figure-3-Governance-Iceberg.pdf">Figure 3</a>. Reloading the page, or opening it in another browser, may help.</p></section>');
}
const $ = id => document.getElementById(id);
const load = id => JSON.parse($(id).textContent);
const cells = load('d-cells'), workbook = load('d-workbook'), iceData = load('d-ice'), policy = load('d-policy');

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
const btn = (label, onclick, cls = 'pill', ic) => h('button', { type: 'button', class: cls, onclick }, ic ? [icon(ic), h('span', { class: 'lab', text: label })] : label);
function ext(url, label) {
  return /^https?:\/\//i.test(url || '') ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', title: url }, label, icon('external', 'ext')) : h('span', { text: label });
}
const host = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'link'; } };
// where a link goes, in words, for the services the workbook links to most; anything else shows its address
const SITES = [[/(^|\.)eur-lex\.europa\.eu$/, 'EUR-Lex'], [/^oeil(\.secure)?\.europarl\.europa\.eu$/, 'Legislative Observatory'],
  [/(^|\.)europarl\.europa\.eu$/, 'European Parliament'], [/^op\.europa\.eu$/, 'Publications Office of the EU'], [/(^|\.)(ec|commission)\.europa\.eu$/, 'European Commission']];
const siteName = url => { const hn = host(url); return (SITES.find(([re]) => re.test(hn)) || [null, hn])[1]; };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmtDate = d => d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
const PAPER = 'ceps/Dataset_112026-Policy-overview.pdf';
// the citation the dataset itself asks for (policy overview, edition statement)
const CITATION = 'Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS.';
const DATA_DATE = '20 October 2026';   // the dataset's cut-off (policy overview, edition statement)
function paperLink(page, endPage) {
  let label = page > 2 ? 'Paper p. ' + (page - 2) : page === 1 ? 'Cover' : 'Edition statement';
  if (endPage && endPage > page && page > 2) label = 'Paper pp. ' + (page - 2) + '–' + (endPage - 2);
  return h('a', { class: 'loc', href: PAPER + '#page=' + page, title: 'Open the policy overview PDF at this page', target: '_blank', rel: 'noopener', text: label });
}

/* ---------- data model ---------- */
const PW = 566.929, PH = 728.504, IW = 595.276, IH = 841.89;
const clean = s => s.replace(/\s+/g, ' ').trim();
const nameOf = c => clean(c.lines.join(' '));
const norm = v => v.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const headings = cells.filter(c => !c.status).sort((a, b) => a.x - b.x);
const lawIds = cells.map((c, i) => c.status ? i : -1).filter(i => i >= 0);
const rec = i => workbook.tiles[i];
const lawName = i => rec(i).law.text.split('\n')[0].trim();
const lawRefs = i => rec(i).law.text.split('\n').slice(1).join(' ').trim();
const sectorOf = i => rec(i).law.ref.match(/^[A-Z]+/)[0];
const SECTORS = iceData.sectors.map(s => s.sector);
const sectorName = s => workbook.sectors[s]?.text || iceData.sectors.find(x => x.sector === s)?.label || s;
const STATUSES = ['Applicable law', 'Updated law', 'In process', 'Planned initiative'];
const SC = { 'Applicable law': 's-app', 'Updated law': 's-upd', 'In process': 's-proc', 'Planned initiative': 's-plan' };
const SDEF = Object.fromEntries([...document.querySelectorAll('#statusDefs dt')].map(d => [d.textContent.trim(), d.nextElementSibling.textContent.trim()]));
const badge = status => h('span', { class: 'badge ' + SC[status], title: SDEF[status] }, h('i', { class: 'dot' }), status);
// the workbook's own key (Table 1, B22:E23) labels and words two statuses differently from Figure 2
const WB_STATUS = Object.fromEntries((workbook.statusKey?.items || []).map(x => [x.status, x]));
// the workbook's nine body types (Table 4, B97:J98); each governance record opens with its type's mark, ❶ to ❾
const BODY_TYPES = Object.fromEntries((workbook.bodyTypes?.items || []).map(x => [x.mark, x]));
const CATEGORY_MARK = { 'EU Institutions': '❶', 'Executive Agencies': '❷', 'Decentralised Agencies': '❸', 'EU bodies': '❹', 'Comitology Committee': '❺',
  'Public Authority Networks and Boards': '❻', 'Independent Expert and Stakeholder Bodies': '❼', 'Formally Appointed Organisation': '❽', 'Joint Undertakings': '❾' };
const typeOf = record => BODY_TYPES[(record?.text || '').trim()[0]];

/* provenance: CEPS wording is quoted with its source; the guide's own notes carry a tag */
const guideNote = (...kids) => h('p', { class: 'gnote' }, h('span', { class: 'tag', text: 'Guide’s note' }), ' ', ...kids);
const guideNotes = texts => texts.length ? h('div', { class: 'gnotes' }, h('p', { class: 'tag', text: texts.length > 1 ? 'Guide’s notes' : 'Guide’s note' }), texts.map(t => h('p', { class: 'noteLine', text: t }))) : null;
const cepsQuote = (text, source) => h('figure', { class: 'cquote' }, h('blockquote', {}, h('p', { text })), h('figcaption', { text: source }));
const CAUTION = '‘Applicable’ is the dataset’s label for an act published in the Official Journal. Some provisions may apply only from later dates, and changes after ' + DATA_DATE + ' are not shown.';
const isApplicable = status => status === 'Applicable law' || status === 'Updated law';
function statusDefs(status) {
  const fig = SDEF[status], wb = WB_STATUS[status], same = wb && wb.text.trim() === fig;
  return [
    h('p', { class: 'def' }, h('span', { class: 'src', text: same ? 'Figure 2 and workbook Table 1:' : 'Figure 2:' }), ' “' + fig + '”'),
    wb && !same ? h('p', { class: 'def' }, h('span', { class: 'src', text: 'Workbook Table 1' + (wb.label !== status ? ', as ‘' + wb.label + '’' : '') + ':' }), ' “' + wb.text + '”') : null];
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
const mark = t => t.label + (t.countMark ? ' · ' + t.countMark : '');
const panelFor = t => t.kind === 'sector' ? 'sector/' + t.sector : t.kind === 'body' ? 'body/' + t.id : join(t.id).law != null ? 'law/' + join(t.id).law : 'body/' + t.id;
function recBody(record, i) {
  if (!record) return '';
  const parts = record.text.split(/\n\n+/);
  if (parts.length > 1) parts.shift();
  return parts.join('\n\n').trim();
}
const passagesFor = (law, body) => policy.sections.map((r, i) => i).filter(i =>
  (law != null && policy.sections[i].laws.includes(law)) || (body && policy.sections[i].bodies.includes(body)));
const headline = r => r.number ? r.number + '. ' + r.title : r.title;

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
const hrefFor = o => { const n = { ...R, ...o }; return '#' + n.view + (n.sub ? '/' + n.sub : '') + (n.panel ? '~' + n.panel : ''); };
function go(o) {
  const next = hrefFor(o);
  if (location.hash === next) render(); else location.hash = next;
}
const narrow = () => matchMedia('(max-width: 1099px)').matches;
const pageScroll = () => matchMedia('(max-width: 760px), (max-height: 560px)').matches;   // the whole page scrolls (styles.css)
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
function nav(href) { if (location.hash === href) { lastKey = ''; render(); } else location.hash = href; }
const sameHash = e => { const a = e.currentTarget; if (location.hash === a.getAttribute('href')) { e.preventDefault(); nav(location.hash); } };

/* ---------- tooltip ---------- */
const tip = $('tip');
function placeTip(x, y) {
  const w = tip.offsetWidth, ht = tip.offsetHeight;
  tip.style.left = Math.max(6, Math.min(x + 14, innerWidth - w - 8)) + 'px';
  tip.style.top = (y + 20 + ht > innerHeight ? Math.max(6, y - ht - 12) : y + 20) + 'px';
}
function showTip(target, nodes, event) {
  tip.replaceChildren(...nodes);
  tip.hidden = false;
  if (event) placeTip(event.clientX, event.clientY);
  else { const r = target.getBoundingClientRect(); placeTip(r.left, r.bottom - 12); }
}
const hideTip = () => { tip.hidden = true; };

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
    out.textContent = Math.round(z * 100) + '%';
    zOut.disabled = z <= 1; zIn.disabled = z >= 8;
    stickyRow.style.fontSize = Math.max(9, Math.min(13, o.sticky[0].w / o.W * page.clientWidth / 8.5)) + 'px';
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
      roving.tabIndex = -1; b.tabIndex = 0; roving = b;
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
      if (cur >= 0) btns[cur]?.classList.remove('current');
      cur = i;
      if (i < 0 || !btns[i]) return;
      const b = btns[i];
      b.classList.add('current');
      const r = b.getBoundingClientRect(), p = port.getBoundingClientRect();
      if (r.top < p.top + 34 || r.bottom > p.bottom || r.left < p.left || r.right > p.right) center(o.items[i]);
    },
    mark(test) {   // test(i) says whether box i matches the search; null clears the marks
      if (!built) return;
      const hits = test ? o.items.map((x, i) => test(i)) : null, any = !!hits && hits.includes(true);
      btns.forEach((b, i) => { b.classList.toggle('match', any && hits[i]); b.classList.toggle('miss', any && !hits[i]); });
    },
    relate(set) { if (built) btns.forEach((b, i) => b.classList.toggle('rel', set.has(i))); },
    dim(fn) { if (built) btns.forEach((b, i) => b.classList.toggle('dim', fn(i))); },
    zoomTo, setZoom
  };
}

/* ---------- filters shared by the Laws table and the Green Wall ---------- */
const F = { status: new Set(), sector: '' };
const pass = i => (!F.status.size || F.status.has(cells[i].status)) && (!F.sector || sectorOf(i) === F.sector);
const clearFilters = () => { F.status.clear(); F.sector = ''; applyFilters(); };
const statusCount = Object.fromEntries(STATUSES.map(s => [s, lawIds.filter(i => cells[i].status === s).length]));
for (const bar of document.querySelectorAll('[data-filters]')) {
  bar.append(
    ...STATUSES.map(s => h('button', { type: 'button', class: 'chip ' + SC[s], 'data-status': s, title: SDEF[s], 'aria-pressed': 'false',
      onclick: () => { F.status.has(s) ? F.status.delete(s) : F.status.add(s); applyFilters(); } },
      h('i', { class: 'dot' }), s, h('b', { text: String(statusCount[s]) }))),
    h('label', {}, 'Sector', h('select', { onchange: e => { F.sector = e.target.value; applyFilters(); } },
      h('option', { value: '', text: 'All 12 sectors' }), ...SECTORS.map(s => h('option', { value: s, text: s + ' · ' + sectorName(s) })))),
    h('button', { type: 'button', class: 'clear', onclick: clearFilters }, icon('close'), 'Clear filters'),
    h('output', { 'aria-live': 'polite' }));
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
    bar.querySelector('.clear').hidden = !active;
    bar.querySelector('output').textContent = active ? shown + ' of ' + lawIds.length + ' entries' : lawIds.length + ' entries';
    bar.querySelector('output').classList.toggle('none', !shown);
  }
  wall.dim(i => cells[i].status ? !pass(i) : !!F.sector && SECTORS[headings.indexOf(cells[i])] !== F.sector);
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
  history.replaceState(null, '', hrefFor({}));
}

/* ---------- Green Wall ---------- */
const wall = Figure({
  view: 'wall', tpl: 'wallTpl', cells: '#cells', W: PW, H: PH, items: cells,
  sticky: headings.map(c => ({ x: c.x, w: c.w, label: nameOf(c) })), stickyY: headings[0].y + headings[0].h,
  live: () => true,
  aria: (c, i) => c.status ? [nameOf(c), c.status, sectorName(sectorOf(i))].join(' · ') : 'Filter by sector: ' + nameOf(c),
  open(i) {
    if (cells[i].status) return go({ panel: 'law/' + i });
    const s = SECTORS[headings.indexOf(cells[i])];
    F.sector = F.sector === s ? '' : s;
    applyFilters();
  },
  tip(i) {
    const c = cells[i];
    if (!c.status) return [h('b', { text: nameOf(c) }), h('small', { text: 'Sector heading · click to filter the wall' })];
    return [h('b', { text: lawName(i) }), lawRefs(i) ? h('span', { text: lawRefs(i) }) : '', h('small', { text: c.status + ' · ' + sectorOf(i) + ' · ' + sectorName(sectorOf(i)) })];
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
  sticky: iceData.sectors.map(s => ({ x: s.x, w: s.w, label: s.sector + ' · ' + s.label })), stickyY: iceData.sectors[0].y + iceData.sectors[0].h,
  live: () => true,
  aria: t => [t.label, t.countMark, t.kind === 'body' ? groupOfIce(t).label : '', 'Sector ' + t.sector].filter(Boolean).join(' · '),
  open(i) {
    const t = iceItems[i];
    go(t.kind === 'sector' ? { sub: t.sector, panel: narrow() ? '' : 'sector/' + t.sector } : { panel: panelFor(t) });
  },
  tip(i) {
    const t = iceItems[i];
    if (t.kind === 'sector') return [h('b', { text: 'Sector ' + t.sector + ' · ' + t.label }), h('small', { text: t.laws + ' laws · ' + t.mandates + ' mandates · click to show this sector' })];
    if (t.kind === 'body') return [h('b', { text: mark(t) }), h('span', { text: t.category || '' }), h('small', { text: groupOfIce(t).label + ' · Sector ' + t.sector + (t.classification ? ' · ' + t.classification : '') })];
    const li = join(t.id).law;
    return [h('b', { text: li != null ? lawName(li) : t.label }), h('span', { text: li != null ? lawRefs(li) : '' }), h('small', { text: (t.kind === 'law' ? 'Law box' : 'Law group') + ' · Sector ' + t.sector })];
  },
  nav(i, key) {
    const t = iceItems[i], vert = key === 'ArrowUp' || key === 'ArrowDown', dir = key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1;
    const s = String.fromCharCode(t.sector.charCodeAt(0) + (vert ? 0 : dir));
    const c = iceItems.filter(x => x.sector === s && (!vert || dir * (x.y - t.y) > 0.05)).sort((a, b) => Math.abs(a.y - t.y) - Math.abs(b.y - t.y));
    return c.length ? iceItems.indexOf(c[0]) : -1;
  }
});
$('iceSectors').append(
  h('button', { type: 'button', 'data-s': '', 'aria-pressed': 'true', text: 'All sectors', onclick: () => go({ sub: '', panel: R.panel.startsWith('sector/') ? '' : R.panel }) }),
  ...iceData.sectors.map(s => h('button', { type: 'button', 'data-s': s.sector, 'aria-pressed': 'false', title: s.label, 'aria-label': 'Sector ' + s.sector + ' · ' + s.label, text: s.sector, onclick: () => go({ sub: s.sector, panel: narrow() ? '' : 'sector/' + s.sector }) })));
$('iceSectors').after(h('output', { id: 'iceName', class: 'loc' }));
let iceFocus = null;
function focusSector(s) {
  $('iceName').textContent = s ? s + ' · ' + sectorName(s) : '';
  $('iceSectors').classList.toggle('has-sel', !!s);
  for (const b of $('iceSectors').children) b.setAttribute('aria-pressed', String(b.dataset.s === s));
  ice.dim(i => !!s && iceItems[i].sector !== s);
  if (s === iceFocus) return;
  iceFocus = s;
  const sec = iceData.sectors.find(x => x.sector === s);
  if (sec) ice.zoomTo(sec, $('v-iceberg').querySelector('.figPort').clientWidth * 0.42, true);
  else ice.setZoom(1);
}

/* ---------- record rendering ---------- */
function noteNode(text) {
  const ul = h('ul', { class: 'notes' });
  for (const raw of text.split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    const li = h('li', { class: /^(updates?|udate)\b/i.test(line) ? 'upd' : null });
    let start = 0;
    for (const m of line.matchAll(/https?:\/\/[^\s<>]+/g)) {
      let before = line.slice(start, m.index), label = '';
      const lab = before.match(/\b(links?)\s*:\s*$/i);
      if (lab) { label = lab[1] + ' · '; before = before.slice(0, lab.index); }
      li.append(before, ext(m[0], label + siteName(m[0])));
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
  return now ? guideNote('This workbook link uses an old address of the Parliament’s Legislative Observatory that no longer opens. The same procedure file: ', ext(now, 'Legislative Observatory, ' + decodeURIComponent(now.split('reference=')[1]))) : null;
}
function recordNodes(record, text, quiet) {
  const out = [h('p', { class: 'orig', text: text ?? record.text })];
  if (record.url) out.push(h('p', { class: 'recLink' }, h('span', { class: 'src', text: 'Linked source: ' }), ext(record.url, siteName(record.url))), quiet ? null : deadLinkNote(record.url));
  if (record.notes?.length) out.push(h('p', { class: 'lbl', text: 'Workbook comment' }), ...record.notes.map(noteNode));
  if (record.comparison) out.push(guideNote(record.comparison));
  return out;
}
const flagNodes = notes => [...new Set(notes.filter(Boolean))].map(n => guideNote(n));
// differences noted by rule: Figure 2 and Table 1 wording, a comment that contradicts the status, and the notes that name the law
const squash = v => v.replace(/[\s-]/g, '').toLowerCase();
const namesDiffer = i => squash(nameOf(cells[i])) !== squash(clean(rec(i).law.text));
const commentSaysUpdate = i => cells[i].status === 'Applicable law' && (rec(i).law.notes || []).some(n => /^\s*updates?\b/i.test(n));
const notesForLaw = i => policy.comparisons.map((n, j) => j).filter(j => policy.comparisons[j].laws?.includes(i));
const pageLinks = pages => pages.flatMap((p, k) => k ? [' · ', paperLink(p)] : [paperLink(p)]);
function lawDiffs(i) {
  const out = [];
  if (namesDiffer(i)) out.push(guideNote('Figure 2 and workbook Table 1 give this entry differently. Both are shown as published.'),
    h('p', { class: 'def' }, h('span', { class: 'src', text: 'Figure 2:' }), ' “' + nameOf(cells[i]) + '”'),
    h('p', { class: 'def' }, h('span', { class: 'src', text: 'Workbook Table 1, ' + rec(i).law.ref + ':' }), ' “' + clean(rec(i).law.text) + '”'));
  if (commentSaysUpdate(i)) out.push(guideNote('The workbook’s comment on this entry records an update, but Figure 2 and Table 1 give its status as ‘Applicable law’, not ‘Updated law’.'));
  for (const j of notesForLaw(i)) out.push(guideNote(policy.comparisons[j].text, ' ', ...pageLinks(policy.comparisons[j].pages)));
  return out;
}
// the source reference sits beside the heading, not in it, so the heading reads as its title alone
const sect = (id, title, ref, ...kids) => h('section', { class: 'pSec', id: 'ps-' + id, 'data-title': title },
  h('div', { class: 'secHead' }, h('h3', { text: title }), ref ? h('small', { class: 'ref', text: ref }) : null), ...kids);
function passageSect(ids) {
  if (!ids.length) return null;
  return sect('passages', 'In the policy overview', ids.length + (ids.length === 1 ? ' passage' : ' passages'),
    h('div', { class: 'stack' }, ids.map(i => btn(headline(policy.sections[i]), () => go({ view: 'overview', sub: 'findings/p' + i, panel: narrow() ? '' : R.panel })))));
}
const crumbBtn = (label, panel) => h('button', { type: 'button', text: label, onclick: () => go({ panel }) });
const sectorCrumb = s => crumbBtn('Sector ' + s + ' · ' + sectorName(s), 'sector/' + s);

const PUBLIC_URL = '{{URL}}', REPO = '{{REPO}}';
const MAKER = JSON.parse('{{MAKER_JSON}}');   // [person, company], each { name, url }
const nameLink = (m, rel) => m.url ? h('a', { class: 'quiet', href: m.url, target: '_blank', rel: rel || 'noopener', text: m.name }) : m.name;
function fpLogo() {
  const t = $('fpLogo');
  if (!t?.content.firstElementChild || !MAKER[1].url) return null;
  const a = h('a', { class: 'fpLogo', href: MAKER[1].url, target: '_blank', rel: 'noopener', title: MAKER[1].name, 'aria-label': MAKER[1].name });
  a.append(t.content.cloneNode(true));
  a.querySelector('svg')?.setAttribute('aria-hidden', 'true');
  return a;
}
const shareUrl = hash => (PUBLIC_URL || location.href.split('#')[0]) + named(hash ?? location.hash);
function copyText(b, text, idle, doneLabel) {
  const lab = b.querySelector('.lab') || b, mark = b.querySelector('use'), was = mark?.getAttribute('href');
  const done = () => {
    lab.textContent = doneLabel; mark?.setAttribute('href', '#i-check'); $('live').textContent = doneLabel;
    setTimeout(() => { lab.textContent = idle; if (was) mark.setAttribute('href', was); }, 1600);
  };
  const legacy = () => {   // older browsers, or a refused clipboard: copy through a hidden field, then give focus back
    const back = document.activeElement, t = h('textarea', { value: text, className: 'sr', 'aria-hidden': 'true' });
    document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    t.remove();
    (back?.isConnected ? back : b).focus({ preventScroll: true });
    if (ok) return done();
    try { prompt('Copy this text', text); } catch { notice('Copying is blocked in this browser. Select and copy: ' + text); }   // some in-app browsers refuse both
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, legacy); else legacy();
}
const copyBtn = (hash, label = 'Copy link', cls = 'btn') => btn(label, e => copyText(e.currentTarget, shareUrl(hash), label, 'Link copied'), cls, 'link');
// the dataset's own citation, unchanged, then where in it, the data date, and where it was read
function citeFor(kind, id, hash) {
  let pin = '';
  if (kind === 'law') pin = 'Workbook Table 1, cell ' + rec(id).law.ref + ': ' + lawName(id) + (lawRefs(id) ? ', ' + lawRefs(id) : '') + '; status ‘' + cells[id].status + '’ as of ' + DATA_DATE + '. ';
  else if (kind === 'body') {
    const t = iceById.get(id), ref = join(t.id).refs?.[0], g = groupOfIce(t);
    pin = (ref ? 'Workbook Table 4, cell ' + ref : 'Figure 3, sector ' + t.sector) + ': ' + t.label + (g && g !== t ? ', under ' + g.label : '') + '. Data as of ' + DATA_DATE + '. ';
  } else if (kind === 'finding') {
    const r = policy.sections[id];
    pin = 'Policy overview, ' + (r.endPage > r.page ? 'pp. ' + (r.page - 2) + '–' + (r.endPage - 2) : 'p. ' + (r.page - 2)) + (r.heading ? ', ‘' + r.heading + '’' : '') + '. ';
  }
  return CITATION + ' ' + pin + 'Viewed in EU Digital Policy, an independent guide: ' + shareUrl(hash) + ' (accessed ' + fmtDate(new Date()) + ').';
}
const citeBtn = (make, cls = 'btn') => {
  const b = btn('Copy citation', e => copyText(e.currentTarget, make(), 'Copy citation', 'Citation copied'), cls, 'file');
  b.title = 'Copy the dataset’s citation with this record’s place in it';
  return b;
};
// laws that share a governance body with law i, with the shared bodies; the most shared first
let lawBodies = null;
function connectedLaws(i) {
  lawBodies ??= new Map(lawIds.filter(j => iceLawOf.has(j)).map(j => [j, new Map(bodiesOfLaw(j).map(b => [b.label.toLowerCase(), b.label]))]));
  const mine = lawBodies.get(i);
  if (!mine) return [];
  const out = [];
  for (const [j, theirs] of lawBodies) if (j !== i) {
    const shared = [...theirs.keys()].filter(k => mine.has(k)).map(k => mine.get(k));
    if (shared.length) out.push([j, shared]);
  }
  return out.sort((a, b) => b[1].length - a[1].length || lawName(a[0]).localeCompare(lawName(b[0])));
}
function connectedSect(i) {
  const list = connectedLaws(i);
  if (!list.length) return null;
  const item = ([j, shared]) => h('button', { type: 'button', class: 'pill conn', onclick: () => go({ panel: 'law/' + j }) },
    h('b', { text: lawName(j) }), h('small', { text: 'Shares ' + (shared.length > 2 ? shared.slice(0, 2).join(', ') + ' and ' + (shared.length - 2) + ' more' : shared.join(' and ')) }));
  const box = h('div', { class: 'stack' }, list.slice(0, 8).map(item));
  if (list.length > 8) box.append(btn('Show all ' + list.length, e => { e.currentTarget.replaceWith(...list.slice(8).map(item)); }, 'linkBtn'));
  return sect('conn', 'Connected laws', String(list.length),
    h('p', { class: 'plain small', text: 'Laws whose governance shares a body with this one on the Governance Iceberg.' }), box);
}
const keyLine = (kind, status) => {   // the workbook's own key to how Table 2 or 3 records a law of this status
  const k = workbook.recordKeys?.[kind]?.items.find(x => x.status === status);
  return k ? h('p', { class: 'def' }, h('span', { class: 'src', text: (kind === 'assessment' ? 'Table 2' : 'Table 3') + ' key, ' + k.label + ':' }), ' “' + k.text + '”') : null;
};
function lawPanel(i) {
  const r = rec(i), c = cells[i], s = sectorOf(i), iceLaw = iceLawOf.get(i), bodies = bodiesOfLaw(i);
  const ia = recBody(r.assessment, i), ev = recBody(r.evaluation, i);
  const jump = id => () => $('ps-' + id)?.scrollIntoView({ block: 'start' });
  const fact = (k, v, id) => h(id ? 'button' : 'div', { type: id ? 'button' : null, onclick: id ? jump(id) : null }, h('span', { class: 'k', text: k }), h('span', { class: 'v', text: v }));
  const secs = [sect('entry', 'Workbook entry', 'Workbook Table 1 · ' + r.law.ref, recordNodes(r.law, null, true))];
  const diffs = lawDiffs(i);
  if (diffs.length) secs.push(sect('diff', 'Differences between sources', null, diffs));
  if (r.assessment) secs.push(sect('ia', 'Impact assessment', 'Workbook Table 2 · ' + r.assessment.ref, keyLine('assessment', c.status), recordNodes(r.assessment, ia)));
  if (r.evaluation) secs.push(sect('eval', 'Evaluation', 'Workbook Table 3 · ' + r.evaluation.ref, keyLine('evaluation', c.status), recordNodes(r.evaluation, ev)));
  if (r.governance) {
    const [group, ...mech] = r.governance;
    secs.push(sect('gov', 'Governance', 'Workbook Table 4 · ' + group.ref, recordNodes(group),
      h('ul', { class: 'mand' }, mech.map(m => {
        const box = iceByRef.get(m.ref), ty = typeOf(m);
        return h('li', {}, h('p', { class: 'mHead' }, h('small', { class: 'ref flush', text: m.ref }), ty ? h('span', { class: 'type', title: ty.text, text: ty.mark + ' ' + ty.name }) : null), recordNodes(m),
          box ? btn('On the Iceberg: ' + mark(box), () => go({ panel: 'body/' + box.id })) : flagNodes(iceData.flags.filter(f => f.ref === m.ref).map(f => f.note)));
      }))));
  }
  const iceKids = [];
  if (iceLaw) {
    const g = groupForLaw.get(iceLaw.id);
    iceKids.push(h('p', {}, 'Shown on the Iceberg as ', h('b', { text: iceLaw.label }), ' · ' + bodies.length + (bodies.length === 1 ? ' body' : ' bodies')));
    if (bodies.length) iceKids.push(h('div', { class: 'stack' }, bodies.map(b => btn(mark(b), () => go({ panel: 'body/' + b.id })))));
    iceKids.push(...flagNodes([join(iceLaw.id).note, g && join(g.id).note, ...iceData.flags.filter(f => f.law === i).map(f => f.note)]));
  } else {
    iceKids.push(h('p', { text: 'The Governance Iceberg does not show this entry as a separate box.' }));
    const mentions = iceData.bodyMentions[i] || [];
    if (mentions.length) iceKids.push(h('p', { class: 'lbl', text: 'Named bodies in other law groups' }),
      h('div', { class: 'stack' }, mentions.map(id => { const t = iceById.get(id); return btn(groupOfIce(t).label + ' · ' + t.label, () => go({ panel: 'body/' + id })); })));
  }
  secs.push(sect('ice', 'Governance Iceberg', 'Figure 3', iceKids));
  const conn = connectedSect(i);
  if (conn) secs.push(conn);
  const pas = passageSect(passagesFor(i, null));
  if (pas) secs.push(pas);
  const sd = workbook.sectors[s];
  if (sd) secs.push(sect('sector', 'Sector definition', 'Workbook Table 1 · ' + sd.ref, h('p', {}, h('b', { text: s + ' · ' + sd.text })), sd.notes.map(noteNode)));
  return {
    crumbs: [sectorCrumb(s)],
    body: [
      h('p', { class: 'badgeRow' }, badge(c.status), h('span', { class: 'asof', text: 'as of ' + DATA_DATE })),
      h('h2', { text: lawName(i), tabIndex: -1 }), lawRefs(i) ? h('p', { class: 'refs', text: lawRefs(i) }) : null,
      h('div', { class: 'statusNote' }, statusDefs(c.status), isApplicable(c.status) ? guideNote(CAUTION) : null),
      h('div', { class: 'facts' },
        fact('Impact assessment', ia || 'No record in the workbook', r.assessment && 'ia'),
        fact('Evaluation', ev || 'No record in the workbook', r.evaluation && 'eval'),
        fact('Governance records', r.governance ? String(govCount(i)) : 'None listed', r.governance && 'gov'),
        fact('Bodies on the Iceberg', iceLaw ? String(bodies.length) : 'Not shown separately', 'ice')),
      h('div', { class: 'pActions' },
        /^https?:\/\//i.test(r.law.url || '') ? h('a', { class: 'btn', href: r.law.url, target: '_blank', rel: 'noopener noreferrer', title: r.law.url }, siteName(r.law.url), icon('external', 'ext')) : null,
        copyBtn(), citeBtn(() => citeFor('law', i)),
        R.view !== 'wall' ? btn('Show on the Green Wall', () => go({ view: 'wall', sub: '' }), 'btn', 'wall') : null,
        iceLaw && R.view !== 'iceberg' ? btn('Show on the Iceberg', () => go({ view: 'iceberg', sub: '' }), 'btn', 'iceberg') : null),
      deadLinkNote(r.law.url),
      h('nav', { class: 'pNav', 'aria-label': 'Sections' }, secs.map(x => h('button', { type: 'button', text: x.dataset.title, onclick: () => x.scrollIntoView({ block: 'start' }) }))),
      ...secs]
  };
}
function bodyPanel(key) {
  const t = bodyTile(key);
  if (!t) return null;
  const id = t.id;
  const g = groupOfIce(t), j = join(t.id), li = j.law, twins = iceData.tiles.filter(x => x.kind === 'body' && x.label.toLowerCase() === t.label.toLowerCase() && x !== t);
  const facts = [['Institutional type', t.category], ['Figure shading', t.classification], ['Badge on the figure', t.countMark], ['Law group', g?.label]].filter(x => x[1]);
  const secs = [];
  if (j.refs?.length) secs.push(sect('rec', 'Matched governance record' + (j.refs.length > 1 ? 's' : ''), 'Workbook Table 4',
    j.refs.map(ref => [h('small', { class: 'ref flush', text: ref }), recordNodes(recordsByRef.get(ref))])));
  else secs.push(sect('rec', 'Matched governance record', 'Workbook Table 4', guideNote('The workbook has no individual governance record for this box.')));
  const flags = flagNodes([j.note, ...iceData.flags.filter(f => f.tile === t.id).map(f => f.note)]);
  if (flags.length) secs.push(sect('diff', 'Differences between sources', null, flags));
  if (li != null) secs.push(sect('law', 'Law', 'Green Wall', h('p', { class: 'orig', text: rec(li).law.text }), btn('Open ' + lawName(li), () => go({ panel: 'law/' + li }))));
  const fw = Object.entries(iceData.bodyMentions).find(([, ids]) => ids.includes(t.id));
  if (fw) secs.push(sect('fw', 'Green Wall entry for the undertaking', null, btn(lawName(+fw[0]), () => go({ panel: 'law/' + fw[0] }))));
  if (twins.length) secs.push(sect('twins', 'Same body in other law groups', String(twins.length),
    h('div', { class: 'stack' }, twins.map(x => btn((groupLaw(x) || groupOfIce(x).label) + ' · Sector ' + x.sector, () => go({ panel: 'body/' + x.id }))))));
  const pas = passageSect(passagesFor(null, t.id));
  if (pas) secs.push(pas);
  const ty = typeOf(recordsByRef.get(j.refs?.[0])) || BODY_TYPES[CATEGORY_MARK[t.category]];
  return {
    crumbs: [sectorCrumb(t.sector), li != null ? crumbBtn(g.label, 'law/' + li) : null],
    body: [
      h('span', { class: 'badge', text: t.kind === 'body' ? 'Governance body' : 'Iceberg box' }), h('h2', { text: t.label, tabIndex: -1 }),
      h('div', { class: 'facts' }, facts.map(([k, v]) => h('div', {}, h('span', { class: 'k', text: k }), h('span', { class: 'v', text: v })))),
      ty && t.kind === 'body' ? h('p', { class: 'def statusNote' }, h('span', { class: 'src', text: 'Workbook Table 4, ' + ty.mark + ' ' + ty.name + ':' }), ' “' + ty.text + '”') : null,
      h('div', { class: 'pActions' }, copyBtn(), t.kind === 'body' ? citeBtn(() => citeFor('body', id)) : null, R.view !== 'iceberg' ? btn('Show on the Iceberg', () => go({ view: 'iceberg', sub: '' }), 'btn', 'iceberg') : null),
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
      h('span', { class: 'badge', text: 'Sector ' + s }), h('h2', { text: sectorName(s), tabIndex: -1 }),
      h('div', { class: 'facts' },
        sec ? h('div', {}, h('span', { class: 'k', text: 'Laws (Figure 3)' }), h('span', { class: 'v', text: String(sec.laws) })) : null,
        sec ? h('div', {}, h('span', { class: 'k', text: 'Mandates (Figure 3)' }), h('span', { class: 'v', text: String(sec.mandates) })) : null),
      h('div', { class: 'pActions' },
        btn('Show in the Laws table', () => { F.sector = s; applyFilters(); go({ view: 'laws', sub: '' }); }, 'btn', 'table'),
        R.view !== 'iceberg' ? btn('Show on the Iceberg', () => go({ view: 'iceberg', sub: s }), 'btn', 'iceberg') : null),
      sd ? sect('def', 'Sector definition', 'Workbook Table 1 · ' + sd.ref, sd.notes.map(noteNode)) : null,
      sect('wall', 'Green Wall entries', String(laws.length), h('div', { class: 'stack' }, laws.map(i =>
        h('button', { type: 'button', class: 'pill ' + SC[cells[i].status], title: cells[i].status, onclick: () => go({ panel: 'law/' + i }) }, h('i', { class: 'dot' }), lawName(i))))),
      sect('boxes', 'Laws on the Governance Iceberg', String(boxes.length), h('div', { class: 'stack' }, boxes.map(t => {
        const n = bodiesOfGroup(groupForLaw.get(t.id)).length;
        return btn(t.label + ' · ' + n + (n === 1 ? ' body' : ' bodies'), () => go({ panel: panelFor(t) }));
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
  if (panel.hidden) opener = document.activeElement;
  lastPanel = R.panel;
  const [kind, ...rest] = R.panel.split('/'), id = rest.join('/');
  const li = lawIdx();
  const made = li >= 0 ? lawPanel(li) : kind === 'body' ? bodyPanel(id) : kind === 'sector' ? sectorPanel(id) : null;
  if (!made) {
    if (R.panel) notice('This link names a record that is not in this edition of the dataset. Search for it by name instead.');
    panel.hidden = true; trail = []; lastPanel = '';
    if (viaPanel) (opener?.isConnected && !opener.closest('[hidden]') ? opener : $('main')).focus({ preventScroll: true });
    return;
  }
  if (trail[trail.length - 2] === R.panel) trail.pop(); else if (trail[trail.length - 1] !== R.panel) trail.push(R.panel);
  $('pBack').hidden = trail.length < 2;
  const crumbs = made.crumbs.filter(Boolean);
  $('pCrumbs').replaceChildren(...crumbs.flatMap((c, i) => i ? [' › ', c] : [c]));
  $('pBody').replaceChildren(...made.body.filter(Boolean));
  panel.hidden = false;
  $('pBody').scrollTop = samePanel ? keep : 0;
  const h2 = $('pBody').querySelector('h2');
  if (viaPanel || (!samePanel && (narrow() || !opener?.closest?.('.cellsLayer')))) h2.focus({ preventScroll: true });
  else if (!samePanel) $('live').textContent = 'Details: ' + h2.textContent;
}
$('pBack').addEventListener('click', () => go({ panel: trail[trail.length - 2] || '' }));
$('pClose').addEventListener('click', () => go({ panel: '' }));

/* ---------- Laws table ---------- */
const lawCols = [
  ['Law', i => lawName(i).toLowerCase()], ['Sector', i => sectorOf(i)], ['Status', i => STATUSES.indexOf(cells[i].status)],
  ['Impact assessment', i => recBody(rec(i).assessment, i).toLowerCase() || '~'], ['Evaluation', i => recBody(rec(i).evaluation, i).toLowerCase() || '~'],
  ['Governance records', i => govCount(i), 1], ['Iceberg bodies', i => bodiesOfLaw(i).length, 1]];
let sortCol = -1, sortDir = 1;
const lawRows = new Map();
function buildLaws() {
  const head = $('lawsTable').tHead.rows[0];
  lawCols.forEach(([label, , num], k) => head.append(h('th', { scope: 'col', class: num ? 'n' : null },
    h('button', { type: 'button', text: label, onclick: () => { sortDir = sortCol === k ? -sortDir : 1; sortCol = k; refreshLaws(); syncFilterUrl(); } }))));
  for (const i of lawIds) {
    const r = rec(i), clip = t => h('td', { class: 'clip' }, h('div', { title: t, text: t || '—' }));
    lawRows.set(i, h('tr', { onclick: () => go({ panel: 'law/' + i }) },
      h('td', { class: 'law' }, h('button', { type: 'button', text: lawName(i) }), lawRefs(i) ? h('small', { text: lawRefs(i) }) : null),
      h('td', { title: sectorName(sectorOf(i)), text: sectorOf(i) + ' · ' + sectorName(sectorOf(i)) }),
      h('td', {}, badge(cells[i].status)),
      clip(recBody(r.assessment, i)), clip(recBody(r.evaluation, i)),
      h('td', { class: 'n', text: r.governance ? String(govCount(i)) : '—' }),
      h('td', { class: 'n', text: iceLawOf.has(i) ? String(bodiesOfLaw(i).length) : '—' })));
  }
}
function shownLaws() {   // the entries the Laws table shows, in its order
  const ids = lawIds.filter(pass);
  if (sortCol >= 0) {
    const f = lawCols[sortCol][1];
    ids.sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * sortDir; });
  }
  return ids;
}
function refreshLaws() {
  const ids = shownLaws();
  $('lawsTable').tBodies[0].replaceChildren(...ids.map(i => lawRows.get(i)));
  if (!ids.length) $('lawsTable').tBodies[0].append(h('tr', { class: 'empty' }, h('td', { colSpan: lawCols.length }, 'No entries match these filters. ', btn('Clear filters', clearFilters, 'pill', 'close'))));
  [...$('lawsTable').tHead.rows[0].cells].forEach((th, k) => {
    if (k === sortCol) th.setAttribute('aria-sort', sortDir > 0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort');
  });
  markLawRow();
}
function markLawRow() {
  const li = lawIdx();
  for (const [i, tr] of lawRows) tr.classList.toggle('current', li === i);
}
// the Laws table as shown (filters and order), with each row's workbook cell and links, for spreadsheets
function lawsCsv() {
  // a cell starting with = + - or @ would be read as a formula: an apostrophe keeps it text, and spreadsheets do not show it
  const cell = v => { const t = String(v); return '"' + (/^[-=+@]/.test(t) || t.charCodeAt(0) < 32 ? "'" + t : t).replace(/"/g, '""') + '"'; };
  const rows = [['Law', 'References', 'Sector', 'Status', 'Impact assessment', 'Evaluation', 'Governance records', 'Iceberg bodies', 'Workbook cell', 'Source link', 'Guide link']];
  for (const i of shownLaws()) rows.push([lawName(i), lawRefs(i), sectorOf(i) + ' · ' + sectorName(sectorOf(i)), cells[i].status, recBody(rec(i).assessment, i), recBody(rec(i).evaluation, i),
    rec(i).governance ? govCount(i) : '', iceLawOf.has(i) ? bodiesOfLaw(i).length : '', 'Table 1, ' + rec(i).law.ref, rec(i).law.url || '', shareUrl(hrefFor({ view: 'laws', sub: '', panel: 'law/' + i }))]);
  rows.push([], ['Source: ' + CITATION + ' Data as of ' + DATA_DATE + '. The status labels are the dataset’s own.'],
    ['Exported from EU Digital Policy, an independent guide: ' + shareUrl(hrefFor({ panel: '' })) + ' (' + fmtDate(new Date()) + '). Cells that would start with =, +, - or @ begin with an apostrophe so that spreadsheets keep them as text.']);
  const name = 'eu-digital-laws-ceps-2026' + (fSub() ? '-' + fSub().split('+').join('-') : '') + '.csv';
  const a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const csvBtn = btn('CSV', lawsCsv, 'btn csv', 'download');
csvBtn.title = 'Download this table as CSV'; csvBtn.setAttribute('aria-label', 'Download this table as CSV');
$('v-laws').querySelector('.figBar').append(csvBtn);
// resize work waits a frame, so a change it causes is not reported back in the same pass (Safari logs that as an error)
new ResizeObserver(([e]) => requestAnimationFrame(() => $('v-laws').style.setProperty('--barH', e.target.offsetHeight + 'px'))).observe($('v-laws').querySelector('.figBar'));

/* ---------- Overview: charts, tables, findings ---------- */
function tableNode(t) {
  const node = h('table', { class: 'data num' }), head = node.createTHead().insertRow();
  for (const c of t.columns) head.append(h('th', { scope: 'col', text: c }));
  const body = node.createTBody();
  for (const row of t.rows) body.append(h('tr', {}, row.map((v, k) => h(k ? 'td' : 'th', { scope: k ? null : 'row', text: String(v) }))));
  return h('div', { class: 'tableWrap' }, node);
}
const chartImg = c => h('img', { src: c.image, alt: c.alt, width: c.width, height: c.height, decoding: 'async' });
function openChart(id) {
  const c = policy.charts[id], art = h('div', { class: 'chartScroll', tabIndex: 0, role: 'region', 'aria-label': 'Figure ' + id + ' artwork' }, chartImg(c));
  const size = btn('Actual size', () => { const a = art.classList.toggle('actual'); size.textContent = a ? 'Fit to width' : 'Actual size'; }, 'btn');
  $('chartTitle').textContent = c.caption;
  $('chartFull').replaceChildren(h('div', { class: 'pActions' }, size, paperLink(c.pdfPage)), art,
    guideNotes(c.notes), ...c.tables.flatMap(t => [h('h3', { class: 'partTitle', text: t.title }), tableNode(t)]));
  $('chartDetail').showModal();
}
$('chartClose').addEventListener('click', () => $('chartDetail').close());
/* Figure 1, redrawn from the dataset's numbers. Sizes are in real pixels and it redraws on resize, so text never shrinks. */
function drawFig1(host) {
  const c = policy.charts['1'], yrs = c.series.years, cum = c.series.cumulative, n = yrs.length;
  const W = Math.round(host.clientWidth);
  if (W < 120) return;
  const slim = W < 620, H = Math.round(Math.max(240, Math.min(440, W * 0.44)));
  const m = { t: slim ? 22 : 36, r: slim ? 6 : 12, b: 30, l: 34 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b, band = pw / n, bw = Math.max(3, Math.min(26, band * 0.64));
  const top = 180, y = v => m.t + ph - v / top * ph, x = i => m.l + band * i + (band - bw) / 2;
  const i19 = yrs.indexOf(2019), i24 = yrs.indexOf(2024);
  const svg = s('svg', { class: 'fig1', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img', tabindex: 0,
    'aria-label': 'Bar chart. ' + c.title + '. The cumulative number of acts rises from ' + cum[0] + ' in ' + yrs[0] + ' to ' + cum[n - 1] + ' by 20 October ' + yrs[n - 1] + '. ' + cum[i19] + ' were in place by 2019, and ' + (cum[i24] - cum[i24 - 1]) + ' were enacted in 2024, the largest yearly increase. Use the left and right arrow keys to read each year.' });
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
  const mid = i => x(i) + bw / 2;
  if (slim) svg.append(s('text', { class: 'big', x: mid(i19), y: y(cum[i19]) - 6, 'text-anchor': 'middle' }, String(cum[i19])));
  else {
    const xa = m.l + pw * 0.22;
    svg.append(s('line', { class: 'lead', x1: xa, x2: x(i19) - 3, y1: y(cum[i19]), y2: y(cum[i19]) }),
      s('text', { class: 'note', x: xa, y: y(cum[i19]) - 8 }, s('tspan', { class: 'big' }, String(cum[i19])), ' — half the EU’s digital rulebook in place'),
      s('line', { class: 'lead', x1: mid(i24), x2: mid(i24), y1: m.t - 14, y2: y(cum[i24]) - 3 }),
      s('text', { class: 'note', x: mid(i24) - 7, y: m.t - 12, 'text-anchor': 'end' }, s('tspan', { class: 'big' }, String(cum[i24] - cum[i24 - 1])), ' acts in 2024 — the greatest increase per year on record'));
  }
  svg.append(s('text', { class: 'big', x: mid(n - 1), y: y(cum[n - 1]) - 6, 'text-anchor': 'middle' }, String(cum[n - 1])));
  let cur = -1;
  const show = (i, evt) => {
    if (cur >= 0) bars[cur].classList.remove('on');
    cur = i;
    if (i < 0) return hideTip();
    bars[i].classList.add('on');
    const inc = i ? cum[i] - cum[i - 1] : cum[0];
    const nodes = [h('b', { text: yrs[i] + (i === n - 1 ? ', to 20 October' : '') }), h('span', { text: cum[i] + (cum[i] === 1 ? ' act' : ' acts') + ', cumulative' }), h('small', { text: inc ? '+' + inc + ' enacted that year' : 'None enacted that year' })];
    if (evt) return showTip(svg, nodes, evt);
    const r = bars[i].getBoundingClientRect();
    tip.replaceChildren(...nodes); tip.hidden = false; placeTip(r.right - 8, Math.max(8, r.top - 44));
  };
  const hit = s('rect', { class: 'hit', x: m.l, y: m.t - 10, width: pw, height: ph + 10 });
  hit.addEventListener('mousemove', e => show(Math.max(0, Math.min(n - 1, Math.floor((e.clientX - svg.getBoundingClientRect().left - m.l) / band))), e));
  hit.addEventListener('mouseleave', () => show(-1));
  svg.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    show(Math.max(0, Math.min(n - 1, cur < 0 ? (e.key === 'ArrowLeft' ? n - 1 : 0) : cur + (e.key === 'ArrowRight' ? 1 : -1))));
  });
  svg.addEventListener('blur', () => show(-1));
  svg.append(hit);
  host.replaceChildren(svg);
}
function buildCharts() {
  const c1 = policy.charts['1'], c4 = policy.charts['4'];
  const fig1Host = h('div', { class: 'fig1Host' });
  let fig1W = 0;
  new ResizeObserver(() => requestAnimationFrame(() => { const w = Math.round(fig1Host.clientWidth); if (w !== fig1W) { fig1W = w; drawFig1(fig1Host); } })).observe(fig1Host);
  const head = (id, c, label) => h('header', {}, h('div', {}, h('small', { class: 'fig' }, 'Figure ' + id + ' · ', paperLink(c.pdfPage)), h('h3', { text: label }), h('p', { class: 'sub', text: c.title })),
    btn('Open the original figure', () => openChart(id), 'btn'));
  $('charts').append(
    h('article', { class: 'card chartCard', id: 'chart-1' }, head('1', c1, 'Growth of the digital rulebook'),
      fig1Host,
      h('p', { class: 'noteLine' }, h('i', { class: 'swatch' }), h('span', { class: 'src', text: 'Figure 1 note: ' }), c1.footnote),
      guideNotes([c1.notes[0], c1.redrawn])),
    h('article', { class: 'card chartCard', id: 'chart-4' }, head('4', c4, 'Impact assessments and evaluations'),
      h('div', { class: 'bars' }, c4.tables.map(t => {
        const total = t.rows.reduce((a, r) => a + r[1], 0);
        return h('div', { class: 'barBlock' }, h('h4', { text: t.title }),
          h('div', { class: 'bar', role: 'img', 'aria-label': t.rows.map(r => r[0] + ': ' + r[1]).join('; ') }, t.rows.map((r, k) => {
            const seg = h('span', { class: 'k' + k, style: 'flex:' + r[1] + ' 0 0' });
            seg.addEventListener('mousemove', e => showTip(seg, [h('b', { text: String(r[1]) + ' of ' + total }), h('small', { text: r[0] })], e));
            seg.addEventListener('mouseleave', hideTip);
            return seg;
          })),
          h('ul', { class: 'legend' }, t.rows.map((r, k) => h('li', {}, h('i', { class: 'k' + k }), h('span', { text: r[0] }), h('b', { text: String(r[1]) })))));
      })),
      guideNotes(c4.notes)));
}
let tableIdx = 0;
function showTable(k) {
  tableIdx = k;
  const t = policy.tables[k];
  [...$('tableSegs').children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
  $('tableBody').replaceChildren(
    h('div', { class: 'tableMain' }, h('p', { class: 'tableLoc' }, paperLink(t.page)),
      t.parts.map(p => [p.title ? h('h3', { class: 'partTitle', text: p.title }) : null, tableNode(p)])),
    t.note || t.comparison ? h('aside', { class: 'tableSide' },
      t.note ? guideNote(t.note) : null,
      t.comparison ? h('p', {}, h('a', { class: 'pill', href: '#sources/n' + (t.comparison - 1), text: 'Discrepancy note: ' + policy.comparisons[t.comparison - 1].title })) : null) : '');
}
function buildOverview() {
  buildCharts();
  policy.tables.forEach((t, k) => $('tableSegs').append(h('button', { type: 'button', 'aria-pressed': 'false', text: t.title, onclick: () => showTable(k) })));
  showTable(0);
  let group = null;
  policy.sections.forEach((r, i) => {
    if (r.group !== group) { group = r.group; $('rail').append(h('p', { class: 'railGrp', text: group })); }
    $('rail').append(h('a', { href: '#overview/findings/p' + i, 'data-p': i, text: headline(r), onclick: sameHash }));
    const bodyNames = new Map();
    for (const id of r.bodies) { const t = iceById.get(id); if (!bodyNames.has(t.label)) bodyNames.set(t.label, []); bodyNames.get(t.label).push(t); }
    const notes = policy.comparisons.map((n, j) => j).filter(j => r.number && policy.comparisons[j].findings?.includes(r.number));
    const related = [
      r.laws.length ? [h('p', { class: 'lbl', text: 'On the Green Wall' }), h('div', { class: 'pills' }, r.laws.map(li => btn(lawName(li), () => go({ panel: 'law/' + li }))))] : null,
      bodyNames.size ? [h('p', { class: 'lbl', text: 'Named bodies in the Iceberg' }), h('div', { class: 'pills' }, [...bodyNames].map(([label, items]) =>
        btn(label + (items.length > 1 ? ' · ' + items.length + ' boxes' : ''), () => go({ panel: 'body/' + items[0].id }))))] : null,
      notes.length ? [h('p', { class: 'lbl', text: 'Discrepancy notes' }), h('div', { class: 'pills' }, notes.map(j => h('a', { class: 'pill', href: '#sources/n' + j, text: policy.comparisons[j].title })))] : null
    ].filter(Boolean);
    $('findings').append(h('article', { class: 'finding', id: 'p-' + i },
      h('div', { class: 'fHead' },
        r.number ? null : h('small', { class: 'grp', text: r.group }),
        h('h3', { text: headline(r), tabIndex: -1 }),
        r.heading ? h('p', { class: 'authorHead' }, h('span', { class: 'src', text: 'Authors’ heading' }), '“' + r.heading + '”') : null,
        h('p', { class: 'meta' }, paperLink(r.page, r.endPage), copyBtn('#overview/findings/p' + i, 'Copy link', 'linkBtn'),
          citeBtn(() => citeFor('finding', i, '#overview/findings/p' + i), 'linkBtn'))),
      h('p', { class: 'txt' }, h('span', { class: 'tag', text: 'Guide’s summary' }), r.text),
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
  if (!changed) return;
  const n = arg ? +arg.slice(1) : NaN;
  if (arg?.[0] === 'p' && $('p-' + n)) { $('p-' + n).scrollIntoView({ block: 'start' }); flash($('p-' + n)); $('p-' + n).querySelector('h3').focus({ preventScroll: true }); }
  else if (arg?.[0] === 't' && policy.tables[n]) { showTable(n); $('tablesHeading').scrollIntoView({ block: 'start' }); }
  else if (arg?.[0] === 'c' && $('chart-' + n)) $('chart-' + n).scrollIntoView({ block: 'start' });
  else if (!arg) $('v-overview').scrollTop = 0;
}

/* ---------- Sources & method ---------- */
function buildSources() {
  const body = $('srcBody'), add = (id, title, ...kids) => {
    const sec = h('section', { class: 'srcSec', id: 'src-' + id }, h('h2', { text: title }), kids);
    body.append(sec);
    $('srcNav').append(btn(title, () => sec.scrollIntoView({ block: 'start' })));
  };
  add('about', 'About this guide',
    h('p', { class: 'plain' }, 'EU Digital Policy is an independent, unofficial companion to the CEPS dataset of EU digital legislation. It reproduces the dataset’s figures and workbook records and summarises its policy overview. It is not produced, reviewed or endorsed by CEPS or the authors.'),
    h('p', { class: 'plain' }, 'The summaries, cross-references and discrepancy notes are this guide’s own and come without warranty. Check them against the original publication before citing them.'),
    h('dl', { class: 'credits' },
      h('dt', { text: 'Source' }), h('dd', { text: CITATION + ' Data as of 20 October 2026.' }),
      h('dt', { text: 'Made by' }), h('dd', { class: 'madeBy' }, nameLink(MAKER[0], 'author noopener'), ' (', nameLink(MAKER[1]), ')', fpLogo()),
      h('dt', { text: 'Guide updated' }), h('dd', { text: '{{UPDATED}}' }),
      h('dt', { text: 'Typeface' }), h('dd', { text: 'Instrument Sans, SIL Open Font License 1.1' }),
      REPO ? [h('dt', { text: 'Source code' }), h('dd', {}, ext(REPO, 'GitHub repository'), ' · ', ext(REPO + '/issues', 'Report a problem'), ' · ', ext(REPO + '/commits/main', 'Changes'))] : null,
      h('dt', { text: 'Licences' }), h('dd', {}, 'Code: MIT. This guide’s summaries, discrepancy notes and cross-references: ', ext('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), '. CEPS material: the dataset terms below.')));
  add('status', 'Status key', h('dl', { class: 'statusKey' }, STATUSES.flatMap(s => [h('dt', {}, badge(s)), h('dd', {}, statusDefs(s))])),
    h('p', { class: 'plain' }, 'Every status is as of ' + DATA_DATE + '. Of the 89 laws marked for revision, Figure 4 counts 26 with no Commission proposal tabled yet. ', paperLink(11)),
    guideNote(CAUTION),
    h('p', { class: 'plain' }, 'The Green Wall shows ' + lawIds.length + ' entries. One entry can cover several acts, which is why the source counts 171 applicable laws.'));
  if (workbook.bodyTypes) add('types', 'Body types',
    h('p', { class: 'plain' }, 'Workbook Table 4 sorts the governance bodies into nine types and defines each. Every governance record opens with its type’s mark, ❶ to ❾.'),
    h('dl', { class: 'typeKey' }, workbook.bodyTypes.items.map(x => h('div', {}, h('dt', { text: x.mark + ' ' + x.name }), h('dd', { text: '“' + x.text + '”' })))),
    h('p', { class: 'src', text: 'Workbook Table 4, cells ' + workbook.bodyTypes.ref }));
  add('files', 'Source files', h('ul', { class: 'fileList' },
    h('li', {}, h('a', { href: PAPER, target: '_blank', rel: 'noopener' }, icon('file'), 'Policy overview (PDF) · November 2026')),
    h('li', {}, h('a', { href: 'ceps/Figure-2-Green-Wall.pdf', target: '_blank', rel: 'noopener' }, icon('file'), 'Figure 2 · Green Wall')),
    h('li', {}, h('a', { href: 'ceps/Figure-3-Governance-Iceberg.pdf', target: '_blank', rel: 'noopener' }, icon('file'), 'Figure 3 · Governance Iceberg')),
    h('li', {}, h('a', { href: 'ceps/Dataset-of-EU-Digital-Laws-November-2026.xlsx', download: '' }, icon('download'), 'Dataset of EU Digital Laws · Excel workbook'))));
  add('count', 'How the authors count',
    guideNote(iceData.countDifference),
    h('p', { class: 'plain' }, 'The policy overview’s footnote to Table 2 gives 341 responsibility-holders when Commission services count separately and 242 legal entities when the Commission counts once. ', paperLink(10)),
    cepsQuote(iceData.counting, 'Figure 3'), cepsQuote(iceData.reading, 'Figure 3'));
  add('sectors', 'Laws and mandates by sector', h('div', { class: 'card' }, h('div', { class: 'tableWrap' }, h('table', { class: 'data num' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Figure 3 sector' }), h('th', { scope: 'col', text: 'Laws' }), h('th', { scope: 'col', text: 'Mandates' }))),
    h('tbody', {}, iceData.sectors.map(s => h('tr', {}, h('th', { scope: 'row' }, h('a', { href: '#iceberg/' + s.sector + '~sector/' + s.sector, text: s.sector + ' · ' + s.label })), h('td', { text: String(s.laws) }), h('td', { text: String(s.mandates) }))))))));
  add('compare', 'Where the paper, workbook and figures differ', h('div', { class: 'notesGrid' }, policy.comparisons.map((n, j) => h('article', { class: 'card note', id: 'n-' + j },
    h('p', { class: 'tag', text: 'Guide’s note' }),
    h('h3', { text: n.title, tabIndex: -1 }), h('p', { text: n.text }),
    h('p', {}, pageLinks(n.pages)),
    n.workbook ? h('p', { class: 'wbRef', text: 'Workbook: ' + n.workbook }) : null,
    n.laws ? h('div', { class: 'pills' }, n.laws.map(li => btn(lawName(li), () => go({ view: 'wall', sub: '', panel: 'law/' + li })))) :
      n.fig ? h('a', { class: 'pill', href: n.fig === 2 ? '#wall' : '#iceberg', text: n.fig === 2 ? 'Open the Green Wall' : 'Open the Governance Iceberg' }) : null))));
  // the same rules the law records use, listed in one place
  const named = lawIds.filter(namesDiffer), commented = lawIds.filter(commentSaysUpdate), dead = lawIds.filter(i => oeilNow(rec(i).law.url));
  const lawLink = i => h('a', { href: '#wall~law/' + i, text: lawName(i) });
  add('names', 'Where Figure 2 and workbook Table 1 differ',
    h('p', { class: 'plain' }, h('span', { class: 'tag', text: 'Guide’s note' }), ' Figure 2 and Table 1 name or cite ' + named.length + ' entries differently. Both wordings are kept as published, and each entry’s record shows them.'),
    h('div', { class: 'card' }, h('div', { class: 'tableWrap' }, h('table', { class: 'data' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Figure 2' }), h('th', { scope: 'col', text: 'Workbook Table 1' }))),
      h('tbody', {}, named.map(i => h('tr', {}, h('th', { scope: 'row' }, h('a', { href: '#wall~law/' + i, text: nameOf(cells[i]) })),
        h('td', {}, clean(rec(i).law.text), h('small', { class: 'ref', text: rec(i).law.ref })))))))),
    commented.length ? h('p', { class: 'plain' }, 'The workbook’s comment records an update, but Figure 2 and Table 1 give ‘Applicable law’: ', commented.flatMap((i, k) => k ? [', ', lawLink(i)] : [lawLink(i)]), '.') : null,
    dead.length ? h('p', { class: 'plain' }, 'Workbook links on an old Legislative Observatory address that no longer opens, kept and noted with the current address: ', dead.flatMap((i, k) => k ? [', ', lawLink(i)] : [lawLink(i)]), '.') : null);
  add('diff', 'Where the Iceberg and the workbook differ',
    h('p', { class: 'plain' }, h('span', { class: 'tag', text: 'Guide’s notes' }), ' Figure 3 displays 131 green law or law-cluster boxes. Its sector totals count individual laws. EuroHPC and Chips & SNS Joint Undertakings appear in the Green Wall as law entries and in the Iceberg under Horizon governance.'),
    h('ul', { class: 'flags' }, iceData.flags.filter(f => f.tile || f.law != null).map(f => h('li', {}, f.note + ' ',
      f.ref ? h('small', { class: 'ref flush', text: 'Workbook Table 4 · ' + f.ref }) : null,
      f.tile ? btn('Show on the Iceberg', () => go({ view: 'iceberg', sub: '', panel: panelFor(iceById.get(f.tile)) })) : btn('Show on the Green Wall', () => go({ view: 'wall', sub: '', panel: 'law/' + f.law }))))));
  add('listed', 'General sources listed in the workbook', h('ul', { class: 'links' }, workbook.general.map(g => h('li', {}, ext(g.url, g.text), h('small', { class: 'ref', text: g.ref })))));
  add('terms', 'Dataset terms',
    h('p', { class: 'plain' }, 'Copyright CEPS 2026. The dataset may be used for any purpose, unchanged or modified, and freely distributed, provided the source is properly attributed and nothing suggests that CEPS endorses the use.'),
    h('p', { class: 'plain' }, 'Cite as: ' + CITATION),
    h('p', {}, citeBtn(() => CITATION)),
    h('p', { class: 'plain' }, 'Full notice: ', paperLink(policy.notice.page), ' of the policy overview.'));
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
// 1: inside one word (terms of five characters or more only, so "privacy" finds "ePrivacy"), 0: absent
function found(doc, t) {
  let i = doc.compact.indexOf(t), inside = false;
  while (i >= 0) {
    if (doc.starts.has(i)) return 2;
    if (!inside && t.length >= 5 && wordEnd(doc, i) >= i + t.length) inside = true;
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
const searchItem = (t, s, key, href) => ({ t, s, href, title: prep(t), key: prep(t + ' ' + key), paren: new Set([...t.matchAll(/\(([^)]+)\)/g)].map(m => wordsOf(m[1]).join(''))) });
const recText = r => r ? [r.text, ...(r.notes || [])].join(' ') : '';
const groupLaw = x => { const g = groupOfIce(x), li = g && join(g.id).law; return li != null ? lawName(li) : ''; };
function buildIndex() {
  const bodies = new Map();   // one result per body, however many law groups it serves
  for (const t of iceData.tiles) if (t.kind === 'body') { const k = t.label.toLowerCase(); bodies.has(k) ? bodies.get(k).push(t) : bodies.set(k, [t]); }
  index = [
    ['Laws and initiatives', lawIds.map(i => searchItem(lawName(i), [lawRefs(i), cells[i].status].filter(Boolean).join(' · '),
      [recText(rec(i).law), nameOf(cells[i]), iceLawOf.get(i)?.label || '', recText(rec(i).assessment), recText(rec(i).evaluation)].join(' '), () => hrefFor({ panel: 'law/' + i })))],
    ['Governance bodies', [...bodies.values()].map(ts => {
      const t = ts[0], groups = ts.map(x => groupOfIce(x).label);
      return searchItem(t.label, (ts.length > 1 ? 'Under ' + ts.length + ' law groups: ' + groups.join(', ') : 'Sector ' + t.sector + ' · ' + groups[0]) + (t.category ? ' · ' + t.category : ''),
        ts.map(x => [x.category || '', groupOfIce(x).label, groupLaw(x), ...(join(x.id).refs || []).map(r => recordsByRef.get(r)?.text || '')].join(' ')).join(' '), () => hrefFor({ panel: 'body/' + t.id }));
    })],
    ['Findings & context', policy.sections.map((r, i) => searchItem(headline(r), r.heading ? 'Authors’ heading: “' + r.heading + '”' : r.group, (r.heading || '') + ' ' + r.text, () => '#overview/findings/p' + i))],
    ['Data tables', policy.tables.map((t, i) => searchItem(t.title, t.note || '', t.parts.map(p => (p.title || '') + ' ' + p.rows.flat().join(' ')).join(' ') + ' ' + (t.note || ''), () => '#overview/figures/t' + i))],
    ['Discrepancy notes', policy.comparisons.map((n, i) => searchItem(n.title, n.text, n.text, () => '#sources/n' + i))]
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
      if (more.length) { groups = more; qq = alt; note = h('p', { class: 'hint' }, 'No exact matches. Showing results for “' + fixed.join(' ') + '”.'); }
    }
  }
  const out = note ? [note] : [];
  for (const [label, hits] of groups) {
    const all = openGroups.has(label);
    out.push(h('p', { class: 'rh' }, label, hits.length > 6
      ? h('button', { type: 'button', text: all ? 'Show fewer' : 'Show all ' + hits.length, onclick: e => { e.stopPropagation(); all ? openGroups.delete(label) : openGroups.add(label); runSearch(); q.focus(); } })
      : h('span', { text: String(hits.length) })));
    for (const it of all ? hits : hits.slice(0, 6)) out.push(h('a', { href: it.href(), onclick: e => { sameHash(e); pickResult(); } }, it.t, h('small', { text: it.s.length > 110 ? it.s.slice(0, 110) + '…' : it.s })));
  }
  const first = out.find(n => n.tagName === 'A');
  if (first) first.append(h('kbd', { class: 'enter', 'aria-hidden': 'true', title: 'Enter opens this result', text: 'Enter' }));
  results.replaceChildren(...(first ? out : [h('p', { text: 'No matches for “' + q.value.trim() + '”. Try part of a name, an act number such as 2016/679, or an acronym such as GDPR.' })]));
  results.hidden = false;
  $('live').textContent = first ? results.querySelectorAll('a').length + ' results shown' + (note ? ', for “' + qq.words.join(' ') + '”' : '') : 'No matches';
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
$('skip').addEventListener('click', e => { e.preventDefault(); $('main').focus(); });
$('share').addEventListener('click', e => {
  const url = shareUrl();
  if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: document.title, url }).catch(() => {});
  else copyLink(e.currentTarget, url, 'Share');
});
if (/Mac|iPhone|iPad/.test(navigator.platform || '')) $('qHint').textContent = '⌘K';
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); q.focus(); q.select(); }
  else if (e.key === 'Escape' && !typing && !document.querySelector('dialog[open]') && R.panel) go({ panel: '' });
});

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
  if (viewChanged && pageScroll()) scrollTo(0, 0);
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
      $('live').textContent = 'Loading the Governance Iceberg';
      requestAnimationFrame(() => setTimeout(() => { $('v-iceberg').classList.remove('loading'); if (R.view === 'iceberg') renderIceberg(lawIdx()); }, 0));
    }
  }
  if (R.view === 'sources' && changed) {
    const n = $('n-' + R.sub.slice(1));
    if (R.sub[0] === 'n' && n) { n.scrollIntoView({ block: 'start' }); flash(n); n.querySelector('h3').focus({ preventScroll: true }); } else $('v-sources').scrollTop = 0;
  }
  // the tab names the open record, so bookmarks, history and printouts say what they are
  const record = $('panel').hidden ? '' : $('pBody').querySelector('h2')?.textContent;
  document.title = [record, ({ overview: 'Overview', laws: 'Laws', wall: 'Green Wall', iceberg: 'Governance Iceberg', sources: 'Sources & method' })[R.view], 'EU Digital Policy'].filter(Boolean).join(' · ');
  $('printHead').textContent = 'EU Digital Policy · ' + shareUrl() + ' · CEPS data as of ' + DATA_DATE + ' · printed ' + fmtDate(new Date());
}
buildOverview();
buildLaws();
buildSources();
applyFilters();
addEventListener('hashchange', render);
render();
started = true;
