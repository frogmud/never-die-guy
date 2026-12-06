#!/bin/sh
# Opens the handheld build in LÖVE on a virtual 640 by 480 screen, walks it
# through every screen, and leaves a picture of each in the folder given
# (default: test/shots, which git ignores). Needs love and xvfb-run
# (apt-get install love xvfb); a cloud session runs it, to look at a change.
set -e
cd "$(dirname "$0")/.."
out="$(cd "$(dirname "${1:-test/shots}")" && pwd)/$(basename "${1:-test/shots}")"
tmp="$(mktemp -d)"
node handheld/build.mjs --dir "$tmp/tour" > /dev/null
cp test/tour.lua "$tmp/tour/main.lua"
export XDG_DATA_HOME="$tmp/data" ALSOFT_DRIVERS=null SDL_AUDIODRIVER=dummy
xvfb-run -a -s "-screen 0 640x480x24" love "$tmp/tour" 2>&1 | grep -v "^XIO\|requests (" || true
mkdir -p "$out"
cp "$tmp"/data/love/k-crew-through-jc/*.png "$out"/
ls "$out"
rm -rf "$tmp"
