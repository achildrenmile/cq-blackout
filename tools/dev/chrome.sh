#!/bin/bash
# Headless test browser. Sees only the external card (PCI 0000:05:00.0), with CQ_GPU=igpu only the built-in one.
[ "$CQ_GPU" = igpu ] && card=$(ls -d /dev/dri/by-path/*render | grep -v 0000:05:00.0 | head -1) || card=/dev/dri/by-path/pci-0000:05:00.0-render
gpu=$(basename "$(readlink -f "$card")")
exec bwrap --dev-bind / / --tmpfs /dev/dri --dev-bind "/dev/dri/$gpu" "/dev/dri/$gpu" --die-with-parent chromium --no-sandbox "$@"
