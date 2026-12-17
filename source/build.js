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
const [y, m, d] = meta.updated.split('-').map(Number);
const pretty = d + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1] + ' ' + y;
const fill = s => s.split('{{UPDATED_ISO}}').join(meta.updated).split('{{UPDATED}}').join(pretty).split('{{URL}}').join(meta.url).split('{{MAKER}}').join(meta.maker);
const face = (file, weight) => `@font-face { font-family: "Instrument Sans"; font-style: normal; font-weight: ${weight}; font-display: swap; src: url(data:font/ttf;base64,${fs.readFileSync(path.join(here, 'fonts', file)).toString('base64')}) format("truetype") }`;

const title = meta.name + ' · Independent guide to the CEPS dataset of EU digital laws';
const desc = 'An independent interactive guide to the CEPS dataset of EU digital laws (Zenner and Marcus, 2026, Fifth Edition): 171 applicable laws and 677 governance mandates, searchable by law, sector and body.';
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='3' fill='%231c4238'/%3E%3Cpath d='M4 12V8h2v4zm3 0V6h2v6zm3 0V4h2v8z' fill='%23d4e4cd'/%3E%3C/svg%3E";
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
${fill(read('shell.html'))}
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

// keep the README's date line in step with the page
const readme = path.join(root, 'README.md');
if (fs.existsSync(readme)) {
  const before = fs.readFileSync(readme, 'utf8'), after = before.replace(/(\*\*Last updated:\*\* )[^\n]*/, '$1' + pretty);
  if (after !== before) fs.writeFileSync(readme, after, 'utf8');
}
console.log('wrote index.html', (out.length / 1048576).toFixed(2) + ' MB', '· updated', pretty);
