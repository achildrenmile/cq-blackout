#!/bin/bash
# Flat build for the Cloudflare dashboard, whose upload drops subfolders. Usage: tools/build-site.sh <empty output dir>
set -euo pipefail
out=$(realpath -m "$1"); tmp=$(mktemp -d); cd "$(dirname "$0")/.."
npx vite build --base ./ --assetsDir . --outDir "$tmp" --emptyOutDir >/dev/null
mkdir -p "$out"
[ -z "$(ls -A "$out")" ] || { echo "output directory is not empty: $out" >&2; exit 1; }
while IFS= read -r f; do rel=${f#"$tmp"/}; cp "$f" "$out/${rel//\//-}"; done < <(find "$tmp" -type f)
sed -i -E 's#(data|models/people)/#\1-#g; s#models/people-#models-people-#g' "$out"/index-*.js
rm -r "$tmp"; ls -la "$out"
