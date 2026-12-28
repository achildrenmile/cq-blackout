// The section of CHANGELOG.md for one version: what the release on GitHub says.
//   node tools/release-notes.ts [version]   (without one: the version in package.json)
import fs from 'node:fs';

const read = (f: string) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
export const versions = (text = read('CHANGELOG.md')) => [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
export function notes(version: string, text = read('CHANGELOG.md')) {
  const part = text.split(/^## /m).slice(1).find((s) => s.split('\n', 1)[0].trim() === version);
  const body = part?.slice(part.indexOf('\n') + 1).trim();
  if (!body) throw new Error(`CHANGELOG.md says nothing about ${version}`);
  return body;
}
if (import.meta.main) console.log(notes(process.argv[2] ?? JSON.parse(read('package.json')).version));
