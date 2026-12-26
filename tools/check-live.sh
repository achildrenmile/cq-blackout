#!/bin/bash
# Compares every file of a build with what the live address serves, for up to about two minutes.
# Cloudflare serves a page without its ending: en.html is at /en.
# Usage: tools/check-live.sh <build dir> <address>
set -euo pipefail
dir=$1 url=${2%/}
one() { local p=${3%.html}; [ "$p" = index ] && p=; curl -sf --max-time 60 "$2/$p" | cmp -s - "$1/$3" || echo "$3"; }
export -f one
for try in 1 2 3 4 5 6 7 8; do
  bad=$(ls "$dir" | xargs -P 8 -I{} bash -c 'one "$@"' _ "$dir" "$url" {})
  [ -z "$bad" ] && { echo "all $(ls "$dir" | wc -l) files are live"; exit 0; }
  echo "try $try: $(wc -l <<< "$bad") files differ"; sleep 12
done
echo "$bad"; exit 1
