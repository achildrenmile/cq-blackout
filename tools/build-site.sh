#!/bin/bash
# Flat build for the Cloudflare dashboard. Its upload drops subfolders and may serve .js and .css as
# application/octet-stream, which browsers refuse, so script and style go into the page, one page for each language.
# Usage: tools/build-site.sh <empty output dir>
set -euo pipefail
out=$(realpath -m "$1"); tmp=$(mktemp -d); trap 'rm -r "$tmp"' EXIT; cd "$(dirname "$0")/.."
mkdir -p "$out"
[ -z "$(ls -A "$out")" ] || { echo "output directory is not empty: $out" >&2; exit 1; }
CQ_SINGLE=1 npx --no-install vite build --base ./ --assetsDir . --outDir "$tmp" --emptyOutDir --logLevel error
python3 - "$tmp" "$out" <<'PY'
import base64, json, re, shutil, sys
from pathlib import Path
tmp, out = map(Path, sys.argv[1:])
js, css, pages = list(tmp.glob('*.js')), list(tmp.glob('*.css')), sorted(tmp.glob('*.html'))
assert len(js) == len(pages) == 2 and len(css) == 1, f'expected a page and a script for each language and one style: {pages} {js} {css}'
for f in sorted(p for p in tmp.rglob('*') if p.is_file() and p.parent != tmp):
    shutil.copy(f, out / '-'.join(f.relative_to(tmp).parts))
for f in tmp.glob('speech-*'): # "Selbst sprechen", tools/speech.ts; loaded only when it is turned on
    shutil.copy(f, out / f.name)
flat = lambda text: re.sub(r'\bdata/(?=[\w$]+\.(?:bin|png|jpg|webp|avif|json))', 'data-', text).replace('models/people/', 'models-people-')
for app in out.glob('data-app*.json'): # their paths count from their own place, which is now the top
    app.write_text(re.sub(r'"\.\./(\?[^"]*)?"', lambda m: f'"./{m[1] or ""}"', app.read_text()).replace('"icon_', '"data-icon_'))
    assert '"../' not in app.read_text() and all((out / i['src']).exists() for i in json.loads(app.read_text())['icons'])
style = re.sub(r'url\(([^)]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((tmp / Path(m[1].strip('"\'')).name).read_bytes()).decode() + ')', css[0].read_text())
used = set()
for page in pages:
    html = page.read_text(); script = re.search(r'<script type="module"[^>]*src="\./([^"]+)"', html)[1]; used.add(script)
    code, html = flat((tmp / script).read_text()), flat(html) # the head of the page asks for the same files
    missing = [f for f in re.findall(r"'(data-[\w.]+)'", html) if not (out / f).exists()]
    assert 'data-city.bin' in html and not missing, f'files asked for in the head: {missing}'
    app = re.search(r'<link rel="manifest" href="\./([^"]+)"', html)[1]
    assert (out / app).exists() and html.count('data-icon_192.png') == 2, app
    code, voices = re.subn(r'\bvoice/(?:(\w+)/)?(?=\$\{)', lambda m: 'voice-' + (m[1] + '-' if m[1] else ''), code)
    code, tunes = re.subn(r'\bmusic/(?=\$\{)', 'music-', code)
    code, sounds = re.subn(r'\bday3/(?=\$\{)', 'day3-', code)
    assert sounds == 1, 'path of the sounds of day three not found'
    assert tunes == 1, 'path of the music files not found'
    assert voices == 1, 'path of the voice files not found'
    code = re.sub(r'</(?=script)', r'<\\/', code, flags=re.I).replace('<!--', r'<\!--')
    html, a = re.subn(r'<script type="module"[^>]*></script>', '', html)
    at_mark = '<script>{\n// The parser comes here' # the script goes before the list of files that follows
    html, b = re.subn(r'<link rel="stylesheet"[^>]*>', lambda m: '<style>' + style + '</style>', html)
    assert a == b == 1 and html.count(at_mark) == 1
    at = html.index(at_mark)
    (out / page.name).write_text(html[:at] + '<script type="module">' + code + '</script>' + html[at:])
assert len(used) == len(pages), f'pages share a script: {used}'
big = [f.name for f in out.iterdir() if f.stat().st_size > 25 * 1024 * 1024]
assert not big, f'Cloudflare takes no file above 25 MiB: {big}'
PY
ls -la "$out"
