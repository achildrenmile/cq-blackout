// The line on the title that says which build is running: "Beta 2.1 · 26.12.2026 · 6e8e550".
// The version comes from package.json: 0.2.1 is Beta 2.1. The date is the one of the commit, so the same commit always gives the same files.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const root = new URL('..', import.meta.url);
const git = (...args) => { try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, TZ: 'Europe/Vienna' } }).trim(); } catch { return ''; } };

export function build({ version = JSON.parse(fs.readFileSync(new URL('package.json', root), 'utf8')).version, sha = process.env.GITHUB_SHA || git('rev-parse', 'HEAD'), dateOf = (c) => git('show', '-s', '--format=%cd', '--date=format-local:%d.%m.%Y', c) } = {}) {
  const [major, minor, patch] = version.split('.'), name = major === '0' ? `Beta ${minor}.${patch}` : version;
  return [name, ...(/^[0-9a-f]{40}$/.test(sha) ? [dateOf(sha), sha.slice(0, 7)] : ['lokal'])].filter(Boolean).join(' · ');
}
