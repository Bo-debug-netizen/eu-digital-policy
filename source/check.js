// Opens the built index.html straight from disk in a headless Edge or Chrome and checks that it works.
// Usage: node source/check.js        Exit code 1 on any failure. Set CHROME_PATH to choose the browser.
// No dependencies: it speaks the browser's DevTools protocol over Node's built-in WebSocket (Node 22 or later).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..'), PAGE = pathToFileURL(path.join(root, 'index.html')).href;
const data = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'data', f), 'utf8'));
const cells = data('cells.json'), workbook = data('workbook.json');
const failures = [], warnings = [];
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
  if (!bin) { console.warn('check: no Edge or Chrome found, so the page was not checked in a browser. Set CHROME_PATH to run it.'); return; }
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'eu-digital-policy-check-'));
  const proc = spawn(bin, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--disable-gpu', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    const wsUrl = await new Promise((resolve, reject) => {
      let buf = '';
      const timer = setTimeout(() => reject(new Error('the browser did not start')), 30000);
      proc.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(timer); resolve(m[1]); } });
      proc.on('exit', code => { clearTimeout(timer); reject(new Error('the browser exited with code ' + code)); });
    });
    await run(wsUrl);
  } finally {
    proc.kill();
    await new Promise(r => setTimeout(r, 500));
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
  }
}

async function run(wsUrl) {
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
  let loads = 0;
  async function open(hash, width, height) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 });
    await send('Page.navigate', { url: 'about:blank' });
    await send('Page.navigate', { url: PAGE + '?check=' + (++loads) + hash });
    if (!await until('document.readyState === "complete" && /EU Digital Policy$/.test(document.title)')) throw new Error('the page did not finish loading');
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
      rows: document.querySelectorAll('#lawsTable tbody tr:not(.empty)').length,
      foot: document.getElementById('foot').innerText };
  })()`;
  const count = (status, sector) => cells.filter((c, i) => c.status && (!status || c.status === status) &&
    (!sector || workbook.tiles[i].law.ref.match(/^[A-Z]+/)[0] === sector)).length;

  // each case opens a fresh page at a deep link and checks what a reader would see there
  const cases = [
    ['#overview', s => [s.title === 'Overview · EU Digital Policy' || 'title ' + s.title,
      /as of 20 October 2026/.test(s.foot) || 'footer lacks the data date', /Not produced or endorsed by CEPS/.test(s.foot) || 'footer lacks the CEPS line']],
    ['#overview/findings/p9', s => [s.view === 'v-overview' || 'view ' + s.view], `(() => { const f = document.getElementById('p-9');
      return [document.querySelectorAll('#findings .finding').length === 30 || 'findings: ' + document.querySelectorAll('#findings .finding').length,
        /remarkably young/.test(f.querySelector('.authorHead')?.textContent || '') || 'authors’ heading missing',
        document.activeElement === f.querySelector('h3') || 'focus is not on the finding'] })()`],
    ['#laws', s => [s.rows === 158 || 'rows ' + s.rows]],
    ['#laws/G+upd', s => [s.rows === count('Updated law', 'G') || 'rows ' + s.rows + ', expected ' + count('Updated law', 'G')]],
    ['#laws~law/66', s => [s.panel === 'General Data Protection Regulation (GDPR)' || 'panel ' + s.panel,
      /as of 20 October 2026/.test(s.panelText) || 'no status date in the record', /Guide’s note/.test(s.panelText) || 'no guide’s note in the record']],
    ['#wall~law/122', s => [s.panel === 'AI Act' || 'panel ' + s.panel, /Finding 3 names the 2024 AI Act/.test(s.panelText) || 'AI Act note missing'],
      `[document.querySelectorAll('#v-wall button.tile').length === 170 || 'wall boxes ' + document.querySelectorAll('#v-wall button.tile').length]`],
    ['#wall~law/91', s => [/Legislative Observatory, 2022\/0084\(COD\)/.test(s.panelText) || 'old-address note missing']],
    ['#iceberg~body/G-body-18', s => [s.panel === 'European Data Protection Board (EDPB)' || 'panel ' + s.panel],
      `[document.querySelectorAll('#v-iceberg button.tile').length === 753 || 'iceberg boxes ' + document.querySelectorAll('#v-iceberg button.tile').length]`],
    ['#sources', s => [s.view === 'v-sources' || 'view ' + s.view],
      `[document.querySelectorAll('#src-status .statusKey dt').length === 4 || 'status key', document.querySelectorAll('#src-names tbody tr').length === 17 || 'name differences ' + document.querySelectorAll('#src-names tbody tr').length]`],
    ['#laws~law/99999', s => [s.panel === null || 'a missing record opened a panel']],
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
    ['#laws~law/66', 320, 256, `[getComputedStyle(document.querySelector('#v-laws')).height !== '0px' && document.scrollingElement.scrollHeight > 1000 || 'the page does not scroll as a whole',
      getComputedStyle(document.getElementById('panel')).position === 'fixed' || 'the details panel is not a sheet']`],
    ['#wall', 667, 375, `[document.querySelector('#v-wall .figPort').clientHeight >= 200 || 'figure area ' + document.querySelector('#v-wall .figPort').clientHeight + ' px high']`],
    ['#laws', 1024, 768, `[document.getElementById('bar').offsetHeight < 80 || 'the header takes ' + document.getElementById('bar').offsetHeight + ' px']`]];

  for (const [hash, test, extra] of cases) {
    const where = hash + ' at 1440';
    try {
      const before = errors.length;
      await open(hash, 1440, 900);
      const s = await evaluate(HELPERS);
      for (const r of [...test(s), ...(extra ? await evaluate(extra) : [])]) if (r !== true) fail(where, r);
      if (errors.length > before) fail(where, 'console error: ' + errors.slice(before).join(' | '));
    } catch (e) { fail(where, e.message); }
  }
  try {
    await open('#overview', 1440, 900);
    for (const [term, want, how] of SEARCHES) {
      const got = await evaluate(`(() => { const q = document.getElementById('q'); q.value = ${JSON.stringify(term)}; q.dispatchEvent(new Event('input', { bubbles: true }));
        return [...document.querySelectorAll('#results a')].map(a => a.firstChild.textContent); })()`);
      const n = got.filter(t => t === want).length;
      const ok = how === 'first' ? got[0] === want : how === 'absent' ? n === 0 : how === 'once' ? n === 1 : how === 'none' ? got.length === 0 : n > 0;
      if (!ok) fail('search “' + term + '”', JSON.stringify(want) + ' should be ' + how + '; results: ' + JSON.stringify(got.slice(0, 4)));
    }
  } catch (e) { fail('search', e.message); }
  for (const [w, hgt] of WIDTHS) for (const hash of OVERFLOW) {
    const where = hash + ' at ' + w;
    try {
      const before = errors.length;
      await open(hash, w, hgt);
      const s = await evaluate(HELPERS);
      if (s.docOverflow > 0) fail(where, 'the page scrolls sideways by ' + s.docOverflow + ' px');
      if (s.viewOverflow > 1) fail(where, 'the view scrolls sideways by ' + s.viewOverflow + ' px');
      if (errors.length > before) fail(where, 'console error: ' + errors.slice(before).join(' | '));
    } catch (e) { fail(where, e.message); }
  }
  for (const [hash, w, hgt, expr] of SMALL) {
    const where = hash + ' at ' + w + ' × ' + hgt;
    try {
      await open(hash, w, hgt);
      const s = await evaluate(HELPERS);
      if (s.docOverflow > 0) fail(where, 'the page scrolls sideways by ' + s.docOverflow + ' px');
      for (const r of await evaluate(expr)) if (r !== true) fail(where, r);
    } catch (e) { fail(where, e.message); }
  }
  ws.close();
  console.log('check: ' + (cases.length + SEARCHES.length + WIDTHS.length * OVERFLOW.length + SMALL.length) + ' checks in ' + loads + ' page loads');
}

main().then(() => {
  for (const w of warnings) console.warn('  warning  ' + w);
  for (const f of failures) console.error('  FAILED   ' + f);
  if (failures.length) { console.error('check: ' + failures.length + ' failed'); process.exit(1); }
  console.log('check: all passed' + (warnings.length ? ', ' + warnings.length + ' warnings' : ''));
}, e => { console.error('check: ' + e.message); process.exit(1); });
