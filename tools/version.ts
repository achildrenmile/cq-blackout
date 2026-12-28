// The line on the title that says which build is running: "Version 0.3.0 Beta · 26.12.2026 · 6e8e550", in English "Version 0.3.0 Beta · 26 Dec 2026 · 6e8e550".
// The number comes from package.json, see CONTRIBUTING.md. The date is the one of the commit, so the same commit always gives the same files.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const root = new URL('..', import.meta.url);
const git = (...args: string[]) => { try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, TZ: 'Europe/Vienna' } }).trim(); } catch { return ''; } };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 26.12.2026 -> 26 Dec 2026 */
const english = (date: string) => date.replace(/^(\d+)\.(\d+)\.(\d+)$/, (_, d, m: number, y) => `${+d} ${MONTHS[m - 1]} ${y}`);

/** lang: 'en', or nothing for German */
export function build(lang: string | undefined, { version = JSON.parse(fs.readFileSync(new URL('package.json', root), 'utf8')).version, sha = process.env.GITHUB_SHA || git('rev-parse', 'HEAD'), dateOf = (c: string) => git('show', '-s', '--format=%cd', '--date=format-local:%d.%m.%Y', c) } = {}) {
  return [`Version ${version} Beta`, ...(/^[0-9a-f]{40}$/.test(sha) ? [lang === 'en' ? english(dateOf(sha)) : dateOf(sha), sha.slice(0, 7)] : [lang === 'en' ? 'local' : 'lokal'])].filter(Boolean).join(' · ');
}
