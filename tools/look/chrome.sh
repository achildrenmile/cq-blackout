#!/bin/bash
# Headless test browser that only sees the integrated GPU (renderD129 if that is the APU).
igpu=$(basename $(readlink -f $(ls -d /dev/dri/by-path/*render | grep -v 0000:05:00.0 | head -1)))
exec bwrap --dev-bind / / --tmpfs /dev/dri --dev-bind /dev/dri/$igpu /dev/dri/$igpu --die-with-parent chromium --no-sandbox "$@"
