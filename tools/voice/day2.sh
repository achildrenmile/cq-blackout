#!/bin/bash
# Records all new and changed lines of day two (day3.sh: day three), German and English, on the graphics card, then checks them. README.md, "Day two".
# Usage: tools/voice/day2.sh [ids or patterns, for example 'd2-*' for the morning, '' for all] [voices, for example niko,kofler]
set -euo pipefail
cd "$(dirname "$0")/../.."; only=${1:-} who=${2:-}; py=~/.cache/cq-voice/gpu/bin/python; here=tools/voice day=${DAY:-day2}
source ~/.cache/cq-voice/env.sh
export HF_HUB_OFFLINE=1 HIP_VISIBLE_DEVICES=0; POCKET=$(echo ~/.cache/cq-voice/small/lib/python3*/site-packages); export POCKET
# One model on the card at a time. When it is full because of other programs, wait and go on: what is recorded stays.
again() { local i; for i in 1 2 3 4 5; do while pgrep -f '^[^ ]*python[^ ]* .*tools/voice/[a-z]+[.]py' > /dev/null; do sleep 20; done; nice "$@" && return; echo "stopped, try $i of 5" >&2; sleep 60; done; return 1; }
again $py $here/generate.py --$day --engine qwen --takes 6 --only "$only" --voice "$who"
again $py $here/generate.py --$day --engine pocket --takes 6 --only "$only" --voice "$who"
again $py $here/english.py speak --$day --takes 12 --only "$only" --voice "$who"
node $here/recorded.ts $day
again $py $here/check.py --$day
again $py $here/english.py check --$day
