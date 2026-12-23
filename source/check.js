// Opens the built index.html straight from disk in a headless Edge or Chrome and checks that it works.
// Usage: node source/check.js        Exit code 1 on any failure. Set CHROME_PATH to choose the browser.
// Its independent parts run at the same time, each in a browser of its own, so a full run takes about a minute.
// No dependencies: it speaks the browser's DevTools protocol over Node's built-in WebSocket (Node 22 or later).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..'), PAGE = pathToFileURL(path.join(root, 'index.html')).href;
const data = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'data', f), 'utf8'));
const cells = data('cells.json'), workbook = data('workbook.json');
const meta = JSON.parse(fs.readFileSync(path.join(__dirname, 'meta.json'), 'utf8')), LANGS = process.env.EDP_LANGS ? process.env.EDP_LANGS.split(',') : meta.languages || ['en'];
const ui = l => JSON.parse(fs.readFileSync(path.join(__dirname, 'i18n', l + '.json'), 'utf8'));
const failures = [], warnings = [];
// the typography each translation must keep, checked on every page it opens: French ordinal and guillemets, Chinese spacing
const TYPO = {   // regular-expression sources, sent to the page as text
  fr: [['n°', 'a degree sign in « n° » (the Code de rédaction asks for « nº »)'], [String.raw`«[^\u00a0\u202f]|[^\u00a0\u202f]»`, 'guillemets without their thin space']],
  zh: [[String.raw`[：。，；、？！][ \u00a0][^\s]`, 'a Latin space after full-width punctuation']],
};
const fail = (where, msg) => failures.push(where + ': ' + msg);

function findBrowser() {
  if (process.env.CHROME_PATH) return fs.existsSync(process.env.CHROME_PATH) ? process.env.CHROME_PATH : null;
  const bases = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
  const candidates = [
    ...bases.map(b => path.join(b, 'Microsoft', 'Edge', 'Application', 'msedge.exe')),
    ...bases.map(b => path.join(b, 'Google', 'Chrome', 'Application', 'chrome.exe')),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
  return candidates.find(p => { try { return fs.statSync(p).isFile(); } catch { return false; } }) || null;
}

async function main() {
  if (typeof WebSocket !== 'function') throw new Error('Node 22 or later is needed (built-in WebSocket)');
  const bin = findBrowser();
  if (!bin) throw new Error('no Edge or Chrome found, so the page was not checked. Set CHROME_PATH to the browser to use.');
  const parts = ['records', 'widths', 'tools', ...LANGS.filter(l => l !== 'en')], done = await Promise.all(parts.map(p => inBrowser(bin, p)));
  const total = done.reduce((a, x) => a + x.checks, 0) + 1;
  // the READMEs give the number of checks: keep them in step
  for (const f of ['README.md', 'README.fr.md', 'README.zh.md']) if (!new RegExp('\\D' + total + '( automated checks| contrôles automatisés|项自动检查)').test(fs.readFileSync(path.join(root, f), 'utf8'))) fail(f, 'does not say ' + total + ' checks');
  console.log('check: ' + total + ' checks in ' + done.reduce((a, x) => a + x.loads, 0) + ' page loads (languages: ' + LANGS.join(', ') + ')');
}

async function inBrowser(bin, part) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'eu-digital-policy-check-'));
  const proc = spawn(bin, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--disable-gpu', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'],
    env: Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== '__COMPAT_LAYER')) });   // under that Windows variable, set in Git Bash, Edge restarts itself and is lost
  const gone = new Promise(r => proc.once('exit', r));
  try {
    const wsUrl = await new Promise((resolve, reject) => {
      let buf = '';
      const timer = setTimeout(() => reject(new Error('the browser did not start')), 30000);
      proc.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(timer); resolve(m[1]); } });
      proc.on('exit', code => { clearTimeout(timer); reject(new Error('the browser exited with code ' + code)); });
    });
    return await run(wsUrl, part);
  } finally {
    await Promise.race([gone, new Promise(r => setTimeout(r, 5000))]);
    proc.kill();
    await Promise.race([gone, new Promise(r => setTimeout(r, 5000))]);   // the profile can go only once the browser has let go of it
    for (let k = 1; ; k++) {   // asynchronous, so the other parts go on meanwhile
      try { await fs.promises.rm(profile, { recursive: true, force: true }); break; }
      catch (e) { if (k === 20) { console.warn('check: could not remove ' + profile + ': ' + e.message); break; } await new Promise(r => setTimeout(r, 500)); }
    }
  }
}

async function run(wsUrl, part) {
  let checks = 0;
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('could not connect to the browser')); });
  let seq = 0, sessionId = null;
  const pending = new Map(), errors = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
    // a dialog stops the page until someone answers it: close it and count it as an error, so a run can never hang on one
    else if (m.method === 'Page.javascriptDialogOpening') {
      errors.push('a ' + m.params.type + ' dialog opened: ' + m.params.message);
      send('Page.handleJavaScriptDialog', { accept: false }, m.sessionId).catch(() => {});
    }
  };
  const send = (method, params = {}, sid = sessionId) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    ws.send(JSON.stringify(sid ? { id, method, params, sessionId: sid } : { id, method, params }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }, null);
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }, null));
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  const evaluate = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function until(expr, ms = 15000) {
    const end = Date.now() + ms;
    while (Date.now() < end) { try { if (await evaluate(expr)) return true; } catch {} await sleep(100); }
    return false;
  }
  // real input, as a reader's keyboard, finger and mouse send it
  const KEYS = { Enter: [13, '\r'], Escape: [27], ArrowRight: [39], ArrowLeft: [37], k: [75] };
  const press = async (key, modifiers = 0) => { const [code, text] = KEYS[key], p = { key, code: key === 'k' ? 'KeyK' : key, windowsVirtualKeyCode: code, modifiers };
    await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...p, ...(text ? { text } : {}) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); await sleep(250); };
  const tap = async ([x, y]) => { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(300); };
  const click = async ([x, y]) => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, ...(type === 'mouseMoved' ? {} : { button: 'left', clickCount: 1 }) }); await sleep(300); };
  let loads = 0;
  async function open(hash, width, height, lang) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 });
    for (let attempt = 1; ; attempt++) {   // a busy machine can stall one load of the 6 MB page: try once more before failing
      await send('Page.navigate', { url: 'about:blank' });
      await send('Page.navigate', { url: PAGE + '?check=' + (++loads) + (lang ? '&lang=' + lang : '') + hash });
      if (await until('!!document.getElementById("failed") || document.readyState === "complete" && / · EU Digital Policy$/.test(document.title)', 30000)) {
        if (await evaluate('!!document.getElementById("failed")')) throw new Error('the page could not start: ' + errors.at(-1));
        break;
      }
      if (attempt === 2) throw new Error('the page did not finish loading');
    }
    if (!await until('!document.querySelector(".view.loading")', 30000)) throw new Error('the Iceberg did not finish building');
    await sleep(150);   // let the resize observers and the first frame settle
  }
  const HELPERS = `(() => {
    const view = [...document.querySelectorAll('.view')].find(v => !v.hidden);
    const panel = document.getElementById('panel');
    return { view: view && view.id, title: document.title,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      viewOverflow: view && !view.classList.contains('fig') ? view.scrollWidth - view.clientWidth : 0,
      panel: panel.hidden ? null : (document.querySelector('#pBody h2') || {}).textContent,
      panelText: panel.hidden ? '' : document.getElementById('pBody').innerText,
      rows: document.querySelectorAll('#lawsTable tbody tr:not(.empty)').length, intro: (document.querySelector('.stats') || {}).innerText || '',
      foot: document.getElementById('foot').innerText };
  })()`;
  const count = (status, sector) => cells.filter((c, i) => c.status && (!status || c.status === status) &&
    (!sector || workbook.tiles[i].law.ref.match(/^[A-Z]+/)[0] === sector)).length;

  // each case opens a fresh page at a deep link and checks what a reader would see there
  const cases = [
    ['#overview', s => [s.title === 'Overview · EU Digital Policy' || 'title ' + s.title,
      /as of 20 October 2026/.test(s.foot) || 'footer lacks the data date', /Not produced or endorsed by CEPS/.test(s.foot) || 'footer lacks the CEPS line'],
      `(async () => { await document.fonts.ready; const f = [...document.fonts].filter(x => /Schibsted Grotesk|FP Display/.test(x.family));
        await Promise.all(f.map(x => x.load().catch(() => null)));
        return [f.length === 2 && f.every(x => x.status === 'loaded') || 'fonts: ' + f.map(x => x.family + ' ' + x.weight + ' ' + x.status).join(', ')]; })()`],
    // the citation, the data date and the maker's name flow inside their sentences, never on lines of their own
    ['#overview', s => [], `[[...document.querySelectorAll('.intro .byline [data-slot], #foot [data-slot]')].every(n => /^inline/.test(getComputedStyle(n).display)) || 'a sentence in the intro or footer is broken onto separate lines']`],
    ['#overview/findings/p9', s => [s.view === 'v-overview' || 'view ' + s.view], `(() => { const f = document.getElementById('p-9');
      return [document.querySelectorAll('#findings .finding').length === 30 || 'findings: ' + document.querySelectorAll('#findings .finding').length,
        /remarkably young/.test(f.querySelector('.authorHead')?.textContent || '') || 'authors’ heading missing',
        document.activeElement === f.querySelector('h3') || 'focus is not on the finding'] })()`],
    ['#laws', s => [s.rows === 158 || 'rows ' + s.rows]],
    ['#laws/G+upd', s => [s.rows === count('Updated law', 'G') || 'rows ' + s.rows + ', expected ' + count('Updated law', 'G')]],
    // the sort order travels in the link, and sorting writes it there
    ['#laws/by-status-desc', s => [s.rows === 158 || 'rows ' + s.rows], `(() => {
      const first = document.querySelector('#lawsTable tbody tr .badge')?.textContent, th = document.querySelectorAll('#lawsTable thead th')[2];
      const out = [first === 'Planned initiative' || 'first row ' + first, th.getAttribute('aria-sort') === 'descending' || 'status column not marked as sorted'];
      document.querySelector('#lawsTable thead th button').click();
      out.push(location.hash === '#laws/by-law' || 'after sorting by Law the link is ' + location.hash);
      return out; })()`],
    ['#laws~law/66', s => [s.panel === 'General Data Protection Regulation (GDPR)' || 'panel ' + s.panel,
      s.title === 'General Data Protection Regulation (GDPR) · Laws · EU Digital Policy' || 'tab title ' + s.title,
      /as of 20 October 2026/.test(s.panelText) || 'no status date in the record', /Guide’s note/.test(s.panelText) || 'no guide’s note in the record'],
      `(() => { const c = citeFor('law', 66);
        return [c.startsWith(CITATION + ' Workbook Table 1, cell G7: General Data Protection Regulation (GDPR), (EU) 2016/679; status ‘Updated law’ (Figure 2 label) as of 20 October 2026.') || 'citation: ' + c,
          c.includes(PUBLIC_URL) && c.includes('#laws~law/general-data-protection-regulation-gdpr') || 'citation lacks the named link',
          [...document.querySelectorAll('#ps-conn .conn b')].some(b => b.textContent === 'ePrivacy Directive') || 'connected laws lack the ePrivacy Directive',
          [...document.querySelectorAll('#ps-gov .type')].some(t => t.textContent === '❹ EU Body') || 'governance records lack their type'] })()`],
    ['#wall~law/122', s => [s.panel === 'AI Act' || 'panel ' + s.panel, /Finding 3 names the 2024 AI Act/.test(s.panelText) || 'AI Act note missing'],
      `[document.querySelectorAll('#v-wall button.tile').length === 170 || 'wall boxes ' + document.querySelectorAll('#v-wall button.tile').length]`],
    // the last source review (December 2026): each of these was wrong or missing once
    ['#overview', s => [/Held in 133 of the 158 Green Wall entries/.test(s.intro) || 'the 171 laws are not tied to 133 entries',
      count('Applicable law') + count('Updated law') === 133 || 'the count of entries that hold applicable laws changed: ' + (count('Applicable law') + count('Updated law'))],
      `(() => { const c = citeFor('finding', 0); openChart('1'); const one = document.getElementById('chartFull').innerText; document.getElementById('chartDetail').close(); openChart('4');
        const four = document.getElementById('chartFull').innerText; document.getElementById('chartDetail').close();
        const split = iceData.tiles.filter(x => x.kind === 'body' && /matched to workbook Table 4/.test(citeFor('body', x.id))).map(x => x.id).sort().join();
        return [/Policy overview, Edition statement/i.test(c) && !/p\\. 0/.test(c) || 'the first passage cites ' + c.slice(120, 200), !/(^|\\n)null/.test(one + '\\n' + four) || 'the figure dialogs print null',
          /footnote to the box on the 89 laws/.test(four) || 'Figure 4 lacks the note on its footnote', split === 'D-body-18,H-body-8,I-body-3,J-body-10' || 'bodies cited to both sources: ' + split,
          connectedLaws(122).length === 23 && connectedLaws(51).length === 15 && connectedLaws(47).length === 16 || 'connected laws: ' + [122, 51, 47].map(i => connectedLaws(i).length)]; })()`],
    ['#laws~law/47', s => [/file name in its link gives SWD\(2019\) 368/.test(s.panelText) || 'the note on the evaluation link is missing']],
    ['#laws~law/31', s => [/Table 3 H3 cites COM\(2026\) 9/.test(s.panelText) || 'the note on COM(2016) 9 is missing']],
    ['#laws~law/67', s => [/comment prints SWD\(2026\) 59\. /.test(s.panelText) || 'the note on SWD(2026) 59 is missing']],
    ['#laws~law/14', s => [/names the 1987 GSM Directive/.test(s.panelText) || 'the note on the GSM Directive is missing']],
    ['#iceberg~body/E-body-42', s => [/under two law groups/.test(s.panelText) || 'the note on the shared committee is missing']],
    // a printout carries the address, count and date of the moment, also after a filter is changed on the page
    ['#laws', s => [], `(() => { document.querySelector('#v-laws .chip[data-status="In process"]').click(); const h = document.getElementById('printHead').textContent;
      return [/#laws\\/proc · 17 of 158 entries/.test(h) || 'print header: ' + h, /Counts are Green Wall entries/.test(document.querySelector('#v-laws .unitNote').textContent) || 'the chips do not say what they count']; })()`],
    ['#wall~law/91', s => [/Legislative Observatory, 2022\/0084\(COD\)/.test(s.panelText) || 'old-address note missing']],
    ['#iceberg~body/G-body-18', s => [s.panel === 'European Data Protection Board (EDPB)' || 'panel ' + s.panel,
      /Institutional type/.test(s.panelText) && /Figure shading/.test(s.panelText) || 'the body record lacks its type and shading'],
      `[document.querySelectorAll('#v-iceberg button.tile').length === 753 || 'iceberg boxes ' + document.querySelectorAll('#v-iceberg button.tile').length]`],
    ['#sources', s => [s.view === 'v-sources' || 'view ' + s.view],
      `[document.querySelectorAll('#src-status .statusKey dt').length === 4 || 'status key', document.querySelectorAll('#src-names tbody tr').length === 17 || 'name differences ' + document.querySelectorAll('#src-names tbody tr').length]`],
    ['#laws~law/99999', s => [s.panel === null || 'a missing record opened a panel'],
      `[!document.getElementById('notice').hidden || 'no notice for a missing record']`],
    // shared links carry names; numbered links still open
    ['#wall~law/general-data-protection-regulation-gdpr', s => [s.panel === 'General Data Protection Regulation (GDPR)' || 'panel ' + s.panel],
      `[document.querySelector('#v-wall .tile.current')?.getAttribute('aria-label').startsWith('General Data Protection') || 'the box is not selected']`],
    ['#iceberg~body/european-data-protection-board-edpb-in-gdpr', s => [s.panel === 'European Data Protection Board (EDPB)' || 'panel ' + s.panel],
      `[shareUrl().endsWith('#iceberg~body/european-data-protection-board-edpb-in-gdpr') || 'share link ' + shareUrl()]`],
    ['#laws~law/122', s => [s.panel === 'AI Act' || 'panel ' + s.panel],
      `[shareUrl().endsWith('#laws~law/ai-act') || 'share link ' + shareUrl(), citeFor('law', 122).includes('#laws~law/ai-act') || 'citation link']`],
    ['#sources', s => [s.view === 'v-sources' || 'view ' + s.view],
      `(() => { startFailed(); const f = document.getElementById('failed');
        return [!!f && /could not start/.test(f.textContent) && f.querySelectorAll('a[href^="ceps/"]').length === 4 || 'no start-up fallback'] })()`],
    ['#wall', s => [s.view === 'v-wall' || 'view ' + s.view], `(() => { const q = document.getElementById('q'); q.value = 'e-privacy'; q.dispatchEvent(new Event('input', { bubbles: true }));
      const m = [...document.querySelectorAll('#v-wall .tile.match')].map(b => b.getAttribute('aria-label').split(' · ')[0]);
      return [(m.length === 1 && m[0] === 'ePrivacy Directive 2002/58/EC') || 'e-privacy marks ' + JSON.stringify(m)]; })()`]
  ];
  // [what a reader types, a result, and whether it must come first, be listed, or be absent]
  const SEARCHES = [
    ['gdpr', 'General Data Protection Regulation (GDPR)', 'first'], ['NIS2', 'NIS 2 / CER Framework', 'first'],
    ['e-privacy', 'ePrivacy Directive', 'first'], ['EU 2016/679', 'General Data Protection Regulation (GDPR)', 'first'],
    ['Regulation (EU) 2024/1689', 'AI Act', 'first'], ['mica', 'Crypto-Assets Regulation (MiCA)', 'first'],
    ['mica', 'European Chemicals Agency (ECHA)', 'absent'], ['digital markets act', 'Digital Market Act (DMA)', 'first'],
    ['cybersecurty', 'Cybersecurity Act', 'first'], ['remarkably young', '1. New laws sit on older foundations', 'first'],
    ['SWD(2025) 836', 'ePrivacy Directive', 'listed'], ['edpb', 'European Data Protection Board (EDPB)', 'once'],
    ['zzzz', 'No matches', 'none']];
  const OVERFLOW = ['#overview', '#overview/findings', '#laws', '#laws~law/66', '#wall~law/66', '#iceberg~body/G-body-18', '#sources'];
  const WIDTHS = [[375, 812], [1024, 768], [1440, 900], [1920, 1080]];
  // small and short screens: the page scrolls as a whole, so content keeps the screen
  const SMALL = [
    // on a phone the numbers of Figure 1's table stay on the screen, and a filtered list says so first
    ['#overview', 375, 812, `(() => { openChart('1'); const o = [...document.querySelectorAll('#chartFull .tableWrap')].map(w => w.scrollWidth - w.clientWidth); document.getElementById('chartDetail').close();
      return [o.every(v => v < 2) || 'the figure tables are cut by ' + o + ' px']; })()`],
    ['#laws/G', 375, 812, `(() => { const r = document.querySelector('#v-laws .filters output').getBoundingClientRect(); return [r.right <= innerWidth || 'the number of entries is off screen at ' + Math.round(r.right)]; })()`],
    ['#laws~law/66', 320, 256, `[getComputedStyle(document.querySelector('#v-laws')).height !== '0px' && document.scrollingElement.scrollHeight > 1000 || 'the page does not scroll as a whole',
      getComputedStyle(document.getElementById('panel')).position === 'fixed' || 'the details panel is not a sheet']`],
    ['#wall', 667, 375, `[document.querySelector('#v-wall .figPort').clientHeight >= 200 || 'figure area ' + document.querySelector('#v-wall .figPort').clientHeight + ' px high']`],
    ['#laws', 1024, 768, `[document.getElementById('bar').offsetHeight < 80 || 'the header takes ' + document.getElementById('bar').offsetHeight + ' px']`]];
  // larger screens: the browser scrolls the whole page (no scroll area inside it), while the header, the Laws filters
  // and column headings, the findings list and an open record stay in sight
  const frames = `await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`;
  const inSight = `(async () => { scrollTo(0, 2500); ${frames};
    const p = document.getElementById('panel').getBoundingClientRect(), b = document.getElementById('bar').getBoundingClientRect();
    return [scrollY > 1000 || 'the page did not scroll: ' + scrollY, Math.abs(b.top) < 1 || 'the header scrolled away: ' + b.top,
      p.top >= b.bottom - 1 && p.bottom <= innerHeight + 1 || 'the record is not in sight: ' + Math.round(p.top) + ' to ' + Math.round(p.bottom) + ' of ' + innerHeight]; })()`;
  const WHOLE = [
    ['#laws', 1440, 900, `(async () => {
      const out = [document.scrollingElement.scrollHeight > innerHeight + 2000 || 'the page does not scroll as a whole',
        ['v-laws', 'main'].every(id => getComputedStyle(document.getElementById(id)).overflowY !== 'auto') || 'a box inside the page scrolls on its own'];
      scrollTo(0, 2000); ${frames};
      const b = document.getElementById('bar').getBoundingClientRect(), f = document.querySelector('#v-laws .figBar').getBoundingClientRect(),
        th = document.querySelector('#lawsTable thead th').getBoundingClientRect();
      out.push(scrollY > 1000 || 'the page did not scroll: ' + scrollY, Math.abs(b.top) < 1 || 'the header scrolled away: ' + b.top,
        Math.abs(f.top - b.bottom) < 2 || 'the filters are not just below the header: ' + f.top + ' vs ' + b.bottom,
        Math.abs(th.top - f.bottom) < 2 || 'the column headings are not just below the filters: ' + th.top + ' vs ' + f.bottom);
      return out; })()`],
    ['#laws~law/66', 1440, 900, inSight],
    ['#laws~law/66', 1024, 768, inSight],
    ['#overview/findings', 1440, 900, `(async () => { scrollTo(0, 3000); ${frames};
      const r = document.getElementById('rail').getBoundingClientRect(), b = document.getElementById('bar').getBoundingClientRect();
      return [r.top >= b.bottom && r.top < b.bottom + 40 || 'the findings list is not held below the header: ' + r.top + ' vs ' + b.bottom,
        await (async () => { for (let k = 0; k < 30 && !document.querySelector('#rail a.on'); k++) await new Promise(r => setTimeout(r, 50)); return !!document.querySelector('#rail a.on'); })() || 'the findings list does not mark the finding in view']; })()`],
    ['#wall', 1440, 900, `(() => { const p = document.querySelector('#v-wall .figPort').getBoundingClientRect();
      return [p.bottom <= innerHeight + 1 && p.bottom > innerHeight - 30 || 'the Wall does not fill the screen: it ends at ' + p.bottom + ' of ' + innerHeight]; })()`]];

  if (part === 'records') for (const [hash, test, extra] of cases) {
    checks++;
    const where = hash + ' at 1440';
    try {
      const before = errors.length;
      await open(hash, 1440, 900);
      const s = await evaluate(HELPERS);
      for (const r of [...test(s), ...(extra ? await evaluate(extra) : [])]) if (r !== true) fail(where, r);
      if (errors.length > before) fail(where, 'console error: ' + errors.slice(before).join(' | '));
    } catch (e) { fail(where, e.message); }
  }
  if (part === 'records') try {
    await open('#overview', 1440, 900);
    checks += SEARCHES.length;
    for (const [term, want, how] of SEARCHES) {
      const got = await evaluate(`(() => { const q = document.getElementById('q'); q.value = ${JSON.stringify(term)}; q.dispatchEvent(new Event('input', { bubbles: true }));
        return [...document.querySelectorAll('#results a')].map(a => a.firstChild.textContent); })()`);
      const n = got.filter(t => t === want).length;
      const ok = how === 'first' ? got[0] === want : how === 'absent' ? n === 0 : how === 'once' ? n === 1 : how === 'none' ? got.length === 0 : n > 0;
      if (!ok) fail('search “' + term + '”', JSON.stringify(want) + ' should be ' + how + '; results: ' + JSON.stringify(got.slice(0, 4)));
    }
  } catch (e) { fail('search', e.message); }
  if (part === 'widths') for (const [w, hgt] of WIDTHS) for (const hash of OVERFLOW) {
    const where = hash + ' at ' + w;
    checks++;
    try {
      const before = errors.length;
      await open(hash, w, hgt);
      const s = await evaluate(HELPERS);
      if (s.docOverflow > 0) fail(where, 'the page scrolls sideways by ' + s.docOverflow + ' px');
      if (s.viewOverflow > 1) fail(where, 'the view scrolls sideways by ' + s.viewOverflow + ' px');
      if (errors.length > before) fail(where, 'console error: ' + errors.slice(before).join(' | '));
    } catch (e) { fail(where, e.message); }
  }
  // the CSV as a spreadsheet would receive it, for a filtered table
  if (part === 'tools') try {
    checks++;
    await open('#laws/H+proc', 1440, 900);
    const csv = await evaluate(`(async () => { let blob = null, name = null; const oc = URL.createObjectURL, ok = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = b => { blob = b; return 'blob:check'; }; HTMLAnchorElement.prototype.click = function () { name = this.download; };
      try { lawsCsv(); } finally { URL.createObjectURL = oc; HTMLAnchorElement.prototype.click = ok; }
      return { name, text: await blob.text() }; })()`);
    const lines = csv.text.replace(/^﻿/, '').split('\r\n');
    if (csv.name !== 'eu-digital-laws-ceps-2026-H-proc.csv') fail('CSV', 'file name ' + csv.name);
    if (!/^"Law","References",.*"Workbook cell","Source link","Guide link"$/.test(lines[0])) fail('CSV', 'header ' + lines[0]);
    if (!/^"Information Security Regulation",/.test(lines[1]) || lines.length !== 6) fail('CSV', lines.length + ' lines; first row ' + lines[1].slice(0, 60));
    if (!lines.some(x => /^"Source links that use an old address/.test(x))) fail('CSV', 'no note on the source link that no longer opens');
    await open('#laws', 1440, 900);
    const all = await evaluate(`(async () => { let blob = null; const oc = URL.createObjectURL, ok = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = b => { blob = b; return 'blob:check'; }; HTMLAnchorElement.prototype.click = function () {};
      try { lawsCsv(); } finally { URL.createObjectURL = oc; HTMLAnchorElement.prototype.click = ok; } return blob.text(); })()`);
    if (/(^|,)"[-=+@]/m.test(all)) fail('CSV', 'a cell starts with a formula character');
    if ((all.match(/(^|,)"'-/gm) || []).length < 13) fail('CSV', 'cells starting with a hyphen are not kept as text');
  } catch (e) { fail('CSV', e.message); }
  // print to PDF: a law record on few pages, with where it came from
  if (part === 'tools') for (const [hash, link, maxPages] of [['#laws~law/66', '#laws~law/general-data-protection-regulation-gdpr', 3], ['#overview', '#overview', 14]]) {
    try {
      checks++;
      await open(hash, 1440, 900);
      const head = await evaluate(`document.getElementById('printHead').textContent`);
      if (!head.includes(link + ' ') || !head.includes('20 October 2026')) fail('print ' + hash, 'print header: ' + head);
      const { data: pdf } = await send('Page.printToPDF', { printBackground: true });
      const pages = (Buffer.from(pdf, 'base64').toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      if (!pages || pages > maxPages) fail('print ' + hash, pages + ' pages');
      else console.log('check: ' + hash + ' prints on ' + pages + (pages === 1 ? ' page' : ' pages'));
    } catch (e) { fail('print ' + hash, e.message); }
  }
  // a record's Copy link button copies its link (a header Share button once called a function that did not exist; it is gone)
  if (part === 'tools') try {
    checks++;
    const before = errors.length;
    await open('#laws~law/66', 1440, 900);
    // a headless browser refuses the clipboard, so the page offers the link in a prompt to copy by hand: catch that prompt here
    const r = await evaluate(`(async () => { let offered = null; window.prompt = (m, v) => { offered = v; return null; };
      const b = [...document.querySelectorAll('#pBody button')].find(x => x.textContent.trim() === ${JSON.stringify(ui('en').ui['copy.link'])});
      if (!b) return { missing: true };
      b.click(); await new Promise(r => setTimeout(r, 300));
      return { live: document.getElementById('live').textContent, offered, url: shareUrl() }; })()`);
    if (r.missing) fail('copy link', 'no Copy link button in the record');
    else if (errors.length > before) fail('copy link', 'console error: ' + errors.slice(before).join(' | '));
    else if (r.live !== ui('en').ui['copy.linkDone'] && r.offered !== r.url) fail('copy link', 'the link was neither copied nor offered: ' + JSON.stringify(r));
    if (await evaluate(`!!document.getElementById('share')`)) fail('copy link', 'the header still has a Share button');
  } catch (e) { fail('copy link', e.message); }
  // every link that leaves the guide carries the external-link mark, on every view (the maker's quiet credit links and logo excepted)
  const EXT = ['#overview', '#overview/findings', '#laws~law/66', '#wall~law/91', '#iceberg~body/G-body-18', '#sources'];
  if (part === 'tools') for (const hash of EXT) {
    checks++;
    try {
      await open(hash, 1440, 900);
      const bare = await evaluate(`[...document.querySelectorAll('a[target="_blank"]')].filter(a => a.getClientRects().length && !a.matches('.quiet, .fpLogo') && !a.querySelector('.ext')).map(a => a.textContent.trim().slice(0, 40))`);
      if (bare.length) fail('external links ' + hash, bare.length + ' without the mark: ' + JSON.stringify(bare.slice(0, 4)));
    } catch (e) { fail('external links ' + hash, e.message); }
  }
  // one language: no picker, and nothing names a language in the links
  if (part === 'tools' && LANGS.length < 2) try {
    checks++;
    await open('#overview', 1440, 900);
    const r = await evaluate(`[document.documentElement.lang === 'en' || 'html lang ' + document.documentElement.lang, !document.getElementById('lang') || 'a language picker with one language', !shareUrl().includes('lang=') || 'share link ' + shareUrl()]`);
    for (const x of r) if (x !== true) fail('languages', x);
  } catch (e) { fail('languages', e.message); }
  // every other language: the same pages at three widths, complete text, the right language tags, and links that keep the language
  for (const l of LANGS.filter(x => x === part)) {
    const L = ui(l);
    // a word inside a Chinese name, and a word that only the French official title has, find the act
    const inName = { zh: ["数据保护", "GDPR"], fr: ["secrets d’affaires", "2016/943"] }[l];
    if (inName) try {
      checks++;
      await open("#overview", 1440, 900, l);
      const got = await evaluate(`(() => { const q = document.getElementById("q"); q.value = ${JSON.stringify(inName[0])}; q.dispatchEvent(new Event("input", { bubbles: true })); return document.querySelector("#results a")?.innerText || ""; })()`);
      if (!got.includes(inName[1])) fail(l + " search “" + inName[0] + "”", "the first result is " + JSON.stringify(got));
    } catch (e) { fail(l + " search", e.message); }
    for (const [w, hgt] of [[375, 812], [1440, 900], [1920, 1080]]) for (const hash of OVERFLOW) {
      const where = l + ' ' + hash + ' at ' + w;
      checks++;
      try {
        const before = errors.length;
        await open(hash, w, hgt, l);
        const s = await evaluate(HELPERS);
        if (s.docOverflow > 0) fail(where, 'the page scrolls sideways by ' + s.docOverflow + ' px');
        if (s.viewOverflow > 1) fail(where, 'the view scrolls sideways by ' + s.viewOverflow + ' px');
        const r = await evaluate(`(() => { const text = document.body.innerText, pick = document.getElementById('lang');
          return [document.documentElement.lang === ${JSON.stringify(L.htmlLang)} || 'html lang ' + document.documentElement.lang,
            !/\\{[a-zA-Z]+\\}/.test(text) || 'an unfilled {slot}: ' + (text.match(/.{0,30}\\{[a-zA-Z]+\\}.{0,10}/) || [''])[0],
            !!pick && !pick.closest('[hidden]') && pick.querySelector('[aria-pressed=true]')?.dataset.lang === ${JSON.stringify(l)} || 'the language switch is missing or wrong',
            new URLSearchParams(location.search).get('lang') === ${JSON.stringify(l)} || 'the address lacks lang=' + ${JSON.stringify(l)},
            shareUrl().includes('lang=' + ${JSON.stringify(l)}) || 'share link ' + shareUrl(),
            document.querySelector('link[rel="canonical"]')?.getAttribute('href') === withLang(PUBLIC_URL, ${JSON.stringify(l)}) || 'canonical ' + document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
            [...document.querySelectorAll('a[href*="futureproofsolutions"]')].every(a => a.getAttribute('href') === ${JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'i18n', l + '.json'), 'utf8')).companyUrl || meta.company.url)}) || 'the company link does not open the site in this language',
            ...${JSON.stringify(TYPO[l] || [])}.map(([src, msg]) => { const m = text.match(new RegExp('.{0,24}(?:' + src + ').{0,24}')); return !m || msg + ': ' + m[0]; })]; })()`);
        for (const x of r) if (x !== true) fail(where, x);
        if (errors.length > before) fail(where, 'console error: ' + errors.slice(before).join(' | '));
      } catch (e) { fail(where, e.message); }
    }
  }
  // the choice is remembered, and an English link stays English
  if (part === 'tools' && LANGS.length > 1) try {
    const l = LANGS[1];
    await open('#laws', 1440, 900, l);
    await evaluate(`document.querySelector('#lang [data-lang=en]').click()`);
    await sleep(1500);
    await until('document.readyState === "complete" && document.documentElement.lang === "en"', 30000);
    const r1 = await evaluate(`[location.hash === '#laws' || 'the view was lost: ' + location.hash, localStorage.getItem('edp-lang') === 'en' || 'choice not saved', document.activeElement?.closest?.('#lang') && document.activeElement.dataset.lang === 'en' || 'focus is not back on the switch']`);
    for (const x of r1) if (x !== true) fail('language switch', x);
    await evaluate(`localStorage.setItem('edp-lang', ${JSON.stringify(l)})`);
    await send('Page.navigate', { url: PAGE + '#overview' }); await sleep(2500);
    if (!await evaluate(`document.documentElement.lang === ${JSON.stringify(ui(l).htmlLang)}`)) fail('language switch', 'a link without lang= does not open in the saved language');
    await send('Page.navigate', { url: PAGE + '?lang=en#overview' }); await sleep(2500);
    if (!await evaluate(`document.documentElement.lang === 'en'`)) fail('language switch', 'an English link (lang=en) did not open in English');
    await evaluate(`localStorage.removeItem('edp-lang')`);
    checks += 3;
  } catch (e) { fail('language switch', e.message); }

  if (part === 'widths') for (const [hash, w, hgt, expr] of [...SMALL, ...WHOLE]) {
    checks++;
    const where = hash + ' at ' + w + ' × ' + hgt;
    try {
      await open(hash, w, hgt);
      const s = await evaluate(HELPERS);
      if (s.docOverflow > 0) fail(where, 'the page scrolls sideways by ' + s.docOverflow + ' px');
      for (const r of await evaluate(expr)) if (r !== true) fail(where, r);
    } catch (e) { fail(where, e.message); }
  }
  // what a reader does with keys, a finger and the Back button
  const at = (sel, k = 0) => evaluate(`(() => { const r = document.querySelectorAll(${JSON.stringify(sel)})[${k}].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const focused = `(document.activeElement.closest('tr')?.rowIndex ?? document.activeElement.id)`;
  const REAL = {
    'keyboard: open and close a record': async () => {
      await open('#laws', 1440, 900);
      const n = await evaluate(`(document.querySelectorAll('#lawsTable tbody button')[2].focus(), history.length)`);
      await press('Enter');
      const a = await evaluate(`[!document.getElementById('panel').hidden || 'Enter did not open the record', history.length]`);
      await press('Escape');
      return [a[0], ...await evaluate(`[document.getElementById('panel').hidden || 'Escape did not close the record', ${focused} === 3 || 'focus is on ' + ${focused}, location.hash === '#laws' || 'the address is ' + location.hash, history.length <= ${n} + 1 || 'closing added a step to the history']`)];
    },
    'keyboard: search': async () => { await open('#overview', 1440, 900); await press('k', 2); return evaluate(`[document.activeElement.id === 'q' || 'Ctrl K does not reach the search']`); },
    'keyboard: move in the Wall': async () => {
      await open('#wall', 1440, 900);
      const from = await evaluate(`(() => { const b = document.querySelector('#v-wall button.tile[tabindex="0"]'); b.focus(); return b.getAttribute('aria-label'); })()`);
      await press('ArrowRight');
      return evaluate(`[document.activeElement.matches('#v-wall button.tile') && document.activeElement.getAttribute('aria-label') !== ${JSON.stringify(from)} || 'the arrow key does not move', document.querySelectorAll('#v-wall button.tile[tabindex="0"]').length === 1 || 'more than one box is a tab stop']`);
    },
    'keyboard: read Figure 1': async () => {
      await open('#overview', 1440, 900);
      await evaluate(`document.querySelector('svg.fig1').focus()`); await press('ArrowLeft');
      return evaluate(`[/20\\d\\d/.test(document.getElementById('live').textContent) || 'the year is not announced', !document.getElementById('tip').hidden || 'no reading on screen']`);
    },
    'touch: read Figure 1': async () => {
      await open('#overview', 375, 812); await send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await evaluate(`document.querySelector('svg.fig1').scrollIntoView({ block: 'center' })`); await sleep(300);
      await tap(await at('svg.fig1 .hit'));
      const r = await evaluate(`[!document.getElementById('tip').hidden && /\\d{4}/.test(document.getElementById('tip').textContent) || 'a tap gives no reading']`);
      await send('Emulation.setTouchEmulationEnabled', { enabled: false }); return r;
    },
    'Back returns to the row': async () => {
      await open('#laws', 1440, 900);
      await evaluate(`document.querySelectorAll('#lawsTable tbody tr')[60].scrollIntoView({ block: 'center' })`); await sleep(300);
      const top = await evaluate(`document.querySelectorAll('#lawsTable tbody tr')[60].getBoundingClientRect().top`);
      await click(await at('#lawsTable tbody tr:nth-child(61) td:nth-child(2)')); await evaluate('history.back()'); await sleep(500);
      return evaluate(`(() => { const r = document.querySelectorAll('#lawsTable tbody tr')[60].getBoundingClientRect();
        return [document.getElementById('panel').hidden || 'the record is still open', Math.abs(r.top - ${top}) < 60 || 'the row moved from ${Math.round(top)} to ' + Math.round(r.top), ${focused} === 61 || 'focus is on ' + ${focused}]; })()`);
    },
    'Back returns to the place on another view': async () => {
      await open('#laws', 1440, 900); await evaluate('scrollTo(0, 2500)'); await sleep(200);
      await evaluate(`location.hash = '#sources'`); await sleep(500); const top = await evaluate('scrollY'); await evaluate('history.back()'); await sleep(600);
      return evaluate(`[${top} === 0 || 'a new view opens at ${top}', Math.abs(scrollY - 2500) < 5 || 'back at ' + scrollY]`);
    },
    'sorting: the third click gives the opening order back': async () => {
      await open('#laws', 1440, 900);
      return evaluate(`(() => { const first = () => document.querySelector('#lawsTable tbody tr button').textContent, a = first(), b = document.querySelector('#lawsTable thead button'); b.click(); const x = first(); b.click(); b.click();
        return [x !== a || 'sorting changes nothing', first() === a || 'the first row is ' + first(), location.hash === '#laws' || 'the address is ' + location.hash]; })()`);
    },
  };
  if (part === 'tools') for (const [name, go] of Object.entries(REAL)) {
    checks++;
    try { for (const r of await go()) if (r !== true) fail(name, r); } catch (e) { fail(name, e.message); }
  }
  send('Browser.close', {}, null).catch(() => {});   // closed properly, the browser lets go of its files
  await new Promise(r => { ws.onclose = r; setTimeout(r, 5000); });
  return { checks, loads };
}

main().then(() => {
  for (const w of warnings) console.warn('  warning  ' + w);
  for (const f of failures) console.error('  FAILED   ' + f);
  if (failures.length) { console.error('check: ' + failures.length + ' failed'); process.exit(1); }
  console.log('check: all passed' + (warnings.length ? ', ' + warnings.length + ' warnings' : ''));
}, e => { console.error('check: ' + e.message); process.exit(1); });
