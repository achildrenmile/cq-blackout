// The line on the title that says which build is running: "Beta 2.1 · 26.12.2026 · 6e8e550".
// The version comes from package.json: 0.2.1 is Beta 2.1, 0.3.0 is Beta 3. In English the date is written "26 Dec 2026". The date is the one of the commit, so the same commit always gives the same files.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const root = new URL('..', import.meta.url);
const git = (...args) => { try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, TZ: 'Europe/Vienna' } }).trim(); } catch { return ''; } };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 26.12.2026 -> 26 Dec 2026 */
const english = (date) => date.replace(/^(\d+)\.(\d+)\.(\d+)$/, (_, d, m, y) => `${+d} ${MONTHS[m - 1]} ${y}`);

/** lang: 'en', or nothing for German */
export function build(lang, { version = JSON.parse(fs.readFileSync(new URL('package.json', root), 'utf8')).version, sha = process.env.GITHUB_SHA || git('rev-parse', 'HEAD'), dateOf = (c) => git('show', '-s', '--format=%cd', '--date=format-local:%d.%m.%Y', c) } = {}) {
  const [major, minor, patch] = version.split('.'), name = major === '0' ? `Beta ${minor}${patch === '0' ? '' : `.${patch}`}` : version;
  return [name, ...(/^[0-9a-f]{40}$/.test(sha) ? [lang === 'en' ? english(dateOf(sha)) : dateOf(sha), sha.slice(0, 7)] : [lang === 'en' ? 'local' : 'lokal'])].filter(Boolean).join(' · ');
}
