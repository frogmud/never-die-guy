#!/bin/sh
# Opens the handheld build in LÖVE and lets a monkey play it: random buttons,
# and the stand-in taken by fits of them, for each lead, with every frame
# drawn and every sound played. Then once more for each lead from the practice
# room, where the cart must roll. Then with no monkey at all: the build is left
# alone on its title, which must play itself, one press must give the title
# back, a slot must take its initials, every sound and tune must play off
# the Settings card's Sound test row, and the run left at its door must come
# back from the slot, be kept by the card, and bank its bills at its fall; and with a line on the records board
# the title must show the board in its turn, and the slot screen's last row must open it. Any error stops it and says where. Needs love
# and xvfb-run (apt-get install love xvfb); a cloud session runs it.
#   sh apps/game-brawler/test/mash.sh            a short pass
#   sh apps/game-brawler/test/mash.sh 60000 5    more steps, more seeds
set -e
cd "$(dirname "$0")/.."
steps="${1:-12000}"; seeds="${2:-1}"
tmp="$(mktemp -d)"
node handheld/build.mjs --dir "$tmp/game" > /dev/null
mv "$tmp/game/main.lua" "$tmp/game/game_main.lua"
cp test/mash.lua "$tmp/game/main.lua"
cp test/monkey.lua "$tmp/game/monkey.lua"
export XDG_DATA_HOME="$tmp/data" ALSOFT_DRIVERS=null SDL_AUDIODRIVER=dummy
bad=0
for mode in mash twitch; do for lead in ndg sug keith; do
  seed=1
  while [ "$seed" -le "$seeds" ]; do
    out="$(KCREW_MASH=$mode KCREW_LEAD=$lead KCREW_SEED=$seed KCREW_STEPS=$steps xvfb-run -a -s "-screen 0 640x480x24" love "$tmp/game" 2>&1 | grep -v "^XIO\|requests (" || true)"
    echo "$out"
    case "$out" in *ERROR*|*rror:*) bad=1;; *"compiler on"*) echo "$mode $lead $seed: the build left LuaJIT's compiler on"; bad=1;; *"steps,"*) ;; *) echo "$mode $lead $seed: the run said nothing"; bad=1;; esac
    seed=$((seed + 1))
  done
done; done
# from the practice room, where the list's first row would have put it: the cart is drawn and rolled
for lead in ndg sug keith; do
  out="$(KCREW_ROOM=1 KCREW_MASH=mash KCREW_LEAD=$lead KCREW_SEED=1 KCREW_STEPS=$steps xvfb-run -a -s "-screen 0 640x480x24" love "$tmp/game" 2>&1 | grep -v "^XIO\|requests (" || true)"
  echo "$out"
  case "$out" in *ERROR*|*rror:*) bad=1;; *"compiler on"*) echo "room $lead: the build left LuaJIT's compiler on"; bad=1;; *"the cart rolled for 0 steps"*) echo "room $lead: the monkey never rolled the cart"; bad=1;; *"the cart rolled for"*) ;; *) echo "room $lead: the run said nothing"; bad=1;; esac
done
# left alone: the title plays itself at least three times, and then somebody comes and tries every sound
out="$(KCREW_ALONE=1 KCREW_STEPS=$steps xvfb-run -a -s "-screen 0 640x480x24" love "$tmp/game" 2>&1 | grep -v "^XIO\|requests (" || true)"
echo "$out"
case "$out" in *ERROR*|*rror:*) bad=1;; *"compiler on"*) echo "alone: the build left LuaJIT's compiler on"; bad=1;; *" 0 plays,"*|*" 1 plays,"*|*" 2 plays,"*) echo "alone: the title did not play itself three times"; bad=1;; *"the sound test played 34:"*) ;; *) echo "alone: the run said nothing, or the sound test did not play all 34"; bad=1;; esac
case "$out" in *'its fall banked $7'*) ;; *) echo "alone: the kept run did not come back from its door and bank its bills"; bad=1;; esac
case "$out" in *'the title showed the records board in its turn, and the slot screen opened it'*) ;; *) echo "alone: the records board was not shown by the title, or not opened from the slots"; bad=1;; esac
rm -rf "$tmp"
[ "$bad" = 0 ] && echo "the monkey found nothing" || { echo "the monkey found something"; exit 1; }
