// Publishes the current state to GitHub: stamps today's date, rebuilds, checks the page in a browser, commits and pushes.
// Usage: node source/publish.js "what changed"        Nothing is committed if the check fails.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const here = __dirname, root = path.join(here, '..');
const message = process.argv.slice(2).join(' ').trim();
if (!message) { console.error('Usage: node source/publish.js "what changed"'); process.exit(1); }
const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit' });
const changes = () => execFileSync('git', ['status', '--porcelain'], { cwd: root }).toString().trim();

if (!changes()) { console.log('Nothing to publish: no changes since the last commit.'); process.exit(0); }
const metaFile = path.join(here, 'meta.json'), meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
const now = new Date(), two = n => String(n).padStart(2, '0');
meta.updated = now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate());
fs.writeFileSync(metaFile, JSON.stringify(meta, null, 2) + '\n', 'utf8');
run(process.execPath, [path.join(here, 'build.js')]);
try { run(process.execPath, [path.join(here, 'check.js')]); }
catch { console.error('Not published: the page check failed. Nothing was committed.'); process.exit(1); }
run('git', ['add', '-A']);
run('git', ['commit', '-m', message]);
run('git', ['push']);
// GitHub Pages rebuilds by itself; the main address (futureproofsolutions.fr) changes only when the website imports this commit
const [, owner, repoName] = (meta.repo || '').match(/github\.com\/([^/]+)\/([^/]+)/) || [];
const pages = owner ? 'https://' + owner.toLowerCase() + '.github.io/' + repoName + '/' : meta.url;
console.log('Published. GitHub Pages updates in about a minute: ' + pages + (pages !== meta.url ? '\nThe main address, ' + meta.url + ', changes only when the website imports this commit, with Bo\'s go-ahead.' : ''));
