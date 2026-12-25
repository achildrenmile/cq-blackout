#!/bin/bash
# Flat build for the Cloudflare dashboard. Its upload drops subfolders and may serve .js and .css as
# application/octet-stream, which browsers refuse, so script and style go into index.html.
# Usage: tools/build-site.sh <empty output dir>
set -euo pipefail
out=$(realpath -m "$1"); tmp=$(mktemp -d); trap 'rm -r "$tmp"' EXIT; cd "$(dirname "$0")/.."
mkdir -p "$out"
[ -z "$(ls -A "$out")" ] || { echo "output directory is not empty: $out" >&2; exit 1; }
CQ_SINGLE=1 npx --no-install vite build --base ./ --assetsDir . --outDir "$tmp" --emptyOutDir --logLevel error
python3 - "$tmp" "$out" <<'PY'
import base64, re, shutil, sys
from pathlib import Path
tmp, out = map(Path, sys.argv[1:])
js, css, html = list(tmp.glob('*.js')), list(tmp.glob('*.css')), (tmp / 'index.html').read_text()
assert len(js) == 1 and len(css) == 1, f'expected one script and one style: {js} {css}'
code = js[0].read_text()
for f in sorted(p for p in tmp.rglob('*') if p.is_file() and p.parent != tmp):
    shutil.copy(f, out / '-'.join(f.relative_to(tmp).parts))
flat = lambda text: re.sub(r'\bdata/(?=[\w$]+\.(?:bin|png|jpg|webp|avif|json))', 'data-', text).replace('models/people/', 'models-people-')
code, html = flat(code), flat(html) # the head of the page asks for the same files
missing = [f for f in re.findall(r"'(data-[\w.]+)'", html) if not (out / f).exists()]
assert 'data-city.bin' in html and not missing, f'files asked for in the head: {missing}'
app = out / 'data-app.json' # its paths count from its own place, which is now the top
app.write_text(app.read_text().replace('"../"', '"./"').replace('"icon_', '"data-icon_'))
assert all((out / f).exists() for f in re.findall(r'"src": "([^"]+)"', app.read_text())) and html.count('data-icon_192.png') == 2 and 'data-app.json' in html
code, voices = re.subn(r'\bvoice/(?=\$\{)', 'voice-', code)
code, tunes = re.subn(r'\bmusic/(?=\$\{)', 'music-', code)
assert tunes == 1, 'path of the music files not found'
assert voices == 1, 'path of the voice files not found'
code = re.sub(r'</(?=script)', r'<\\/', code, flags=re.I).replace('<!--', r'<\!--')
style = re.sub(r'url\(([^)]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((tmp / Path(m[1].strip('"\'')).name).read_bytes()).decode() + ')', css[0].read_text())
html, a = re.subn(r'<script type="module"[^>]*></script>', '', html)
at_mark = '<script>{\n// The parser comes here' # the script goes before the list of files that follows
html, b = re.subn(r'<link rel="stylesheet"[^>]*>', lambda m: '<style>' + style + '</style>', html)
assert a == b == 1 and html.count(at_mark) == 1
at = html.index(at_mark)
(out / 'index.html').write_text(html[:at] + '<script type="module">' + code + '</script>' + html[at:])
PY
ls -la "$out"
