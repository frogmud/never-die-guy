#!/bin/sh
# Opens the handheld build in LÖVE, a pair of launches for each kind of save
# folder a console may hand it. The first launch makes a save slot and gives
# it its initials, heads out, changes every setting through the pause, as a
# player would, and then leaves by the pause's last row, Close game, pressed
# with the console's own keys. The second only looks. The first must end by
# the game's own doing, on that row, with no error; the settings and the slot
# must come back as they were left; and whatever folder took the files must
# hold the two small files and nothing else.
#
# The creator's console did not keep the file (December 5, 2026), and a desk's
# ordinary save folder never showed why. So the pair is played again where
# LÖVE's save folder is a link to a folder elsewhere, as his firmware makes it;
# where the link points at nothing; where a file stands in the folder's place;
# where LÖVE's own write refuses, as his console's is thought to; and where no
# place can be written at all, which must cost the game nothing but the
# keeping. Then a file somebody damaged, one cut off halfway, and one kept in
# another place by an earlier launch.
#
# Then the slots' own files, through each of the store's three places. A slot
# from an earlier launch with a line no build knows is opened and played, and
# the line is still in its file. A slot's file cut off halfway shows as a
# damaged slot and is left as it was by a launch that only looks; taking its
# row for a new slot sets the file aside whole under another name before the
# new one is written; cut off again and erased behind the card, it is set
# aside under a third name; and a slot that can be read is erased behind the
# same card, and its file is gone. Nothing is ever deleted that could not be
# read.
#
# And the run kept at each stage door, through each of the three places. One
# launch plays the stand-in from a new slot to its receipt, unbroken. Then
# the same run is played in five launches: the console is switched off at
# the second stage's door, 700 steps past the third, at the fourth and at the
# fifth, with no word to the game, and each next launch has only the slot's
# file to go by. Ready gives the run back from its last door, and the fifth
# launch must end with the slot's file as the unbroken launch left it, line
# for line: the same receipt, banked once.
#
# And the records board, one file beside the slots, through each of the three
# places. A board is written only when a run is cleared. The unbroken run and
# the run stopped at every door leave the same board, one line. Then, from
# the slot as the fifth door left it: a clear's line is on the board in the
# next launch, which only looks; the same door played to its receipt a second
# time writes no second line; the console switched off between the receipt's
# writes, before the board's and after it, loses the line neither time and
# doubles it neither time; and a board cut off halfway shows as damaged, is
# left as it was by a launch that only looks, and is set aside whole under
# another name before the next clear writes a new one.
#
# And the two things the store does for a file it can judge, through each of
# the three places. A slot's write cut short, with the last whole file still
# beside it (`slot1.txt.bak`): the slot is that file's, a look moves nothing,
# the next write takes the cut file's place with nothing set aside, the file
# missing altogether reads the same way, and erasing the slot takes the file
# beside it too. Then two places that each hold a file of one name: a whole
# copy is the slot though a damaged one stands where the store holds, the
# damaged one is set aside before the slot is written there and the whole copy
# is never taken away; two damaged copies are each set aside; and of two
# whole copies the one with more steps played is the slot, wherever it stands.
# And a slot whose kept run was kept under other rules: the slot is whole, the
# run is closed with its bills banked, and a look leaves the file as it was.
#
# Needs love and xvfb-run (apt-get install love xvfb); a cloud session runs it.
set -e
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
node handheld/build.mjs --dir "$tmp/built" > /dev/null
mv "$tmp/built/main.lua" "$tmp/built/game_main.lua"
cp test/kept.lua "$tmp/built/main.lua"
export ALSOFT_DRIVERS=null SDL_AUDIODRIVER=dummy
name=k-crew-through-jc
fail() { echo "$case: $1"; exit 1; }

# A case has a folder of its own: the game in it, LÖVE's data beside the game,
# and so the third place beside the game too.
begin() {
  case="$1"; at="$tmp/$1"; refuse=""
  mkdir -p "$at/data"
  cp -r "$tmp/built" "$at/game"
}
# What a launch said, and after it the status the runtime left with. The
# lines below are counted, so what the machine says for itself is left out:
# the virtual screen's, and the sound library's on a runner with no sound
# service ("[ALSOFT] (EE) Could not query RTKit"), which failed this script
# the first time CI ran it though the game had done everything right.
run() {
  status=0
  KCREW_PRESS="$1" KCREW_REFUSE="$refuse" XDG_DATA_HOME="$at/data" xvfb-run -a -s "-screen 0 640x480x24" love "$at/game" > "$at/out.txt" 2>&1 || status=$?
  grep -a -v "^XIO\|requests (\|^\[ALSOFT\]" "$at/out.txt" || true
  echo "status: $status"
}
# title, the slots, the first, which is new: its initials, B, C and D; ready,
# a run; pause, Settings; the sound off, Turbo, Type C, the gore off (the
# handheld file comes with it on); the Sound test row, where Hit plays a sound
# and nothing is kept of it; Back. Then the console's keys: the d-pad's down
# twice to the last row, and A, which hits under Type C. The wait after them
# is never reached if the row closes the game.
change="30 a 20 a 20 up a up up a up up up a 20 a 140 start down a a down a down a a down a down a down a key:s key:s key:z 600"
left="settings: sound off, speed 1, buttons 2, gore off"
fresh="settings: sound on, speed 0, buttons 0, gore on"
file="kept: sound=0 speed=1 buttons=2 gore=0 "
# Every file under the case's folder that is not the game or what a launch said.
files() { (cd "$at" && find . -type f -not -path './game/*' -not -name out.txt | sort | tr '\n' ' '); }

# The pair of launches. $1 is the place that must hold (1, 2, 3, or nil for
# none), $2 what Settings must say first, $3 the files that must be left.
pair() {
  first="$(run "$change")"
  second="$(run "30")"
  echo "$case, first launch:  $(echo "$first" | tr '\n' ' ')"
  echo "$case, second launch: $(echo "$second" | tr '\n' ' ')"
  [ "$(echo "$first" | head -1)" = "left: by the game itself, in play paused, on row 4 of 4" ] || fail "Close game did not close the game"
  [ "$(echo "$first" | tail -1)" = "status: 0" ] && [ "$(echo "$first" | wc -l)" = 10 ] || fail "the first launch did not end cleanly"
  [ "$(echo "$first" | sed -n 2p)" = "$left" ] || fail "the first launch did not set what it pressed"
  [ "$(echo "$second" | head -1)" = "left: when the script ran out" ] || fail "the second launch left by itself"
  [ "$(echo "$second" | tail -1)" = "status: 0" ] && [ "$(echo "$second" | wc -l)" = 10 ] || fail "the second launch did not end cleanly"
  # no run was cleared, so there is no board, and nothing waits for one
  [ "$(echo "$first" | sed -n 9p)" = "board: none | placed 0 | waits 0" ] && [ "$(echo "$second" | sed -n 9p)" = "board: none | placed 0 | waits 0" ] || fail "a board was kept with no run cleared"
  [ "$(echo "$second" | sed -n 4p)" = "place: $1" ] || fail "the place that holds is not $1"
  case "$(echo "$second" | sed -n 5p)" in "says: $2"*) ;; *) fail "Settings does not say '$2'";; esac
  if [ "$1" = nil ]; then
    [ "$(echo "$second" | sed -n 2p)" = "$fresh" ] || fail "with nowhere to keep them the settings are not as the game comes"
    [ "$(echo "$second" | sed -n 3p)" = "kept: nil" ] || fail "something was kept where nothing could be"
    [ "$(echo "$second" | sed -n 6p)" = "slots: none | none | none" ] || fail "a slot was kept where nothing could be"
    # the run's first door had nowhere to be written, and the game said so and went on
    [ "$(echo "$first" | sed -n 8p)" = "door: not saved" ] || fail "with nowhere to keep it the door did not say the run was not saved"
  else
    [ "$(echo "$second" | sed -n 2p)" = "$left" ] || fail "the settings did not come back"
    [ "$(echo "$second" | sed -n 3p)" = "$file" ] || fail "the kept file is not what was set"
    # the slot: its initials, nothing cleared, and the steps of the street it was closed on
    echo "$first" | sed -n 6p | grep -q '^slots: BCD 0 [1-9][0-9]* | none | none$' || fail "the first launch did not keep its slot: $(echo "$first" | sed -n 6p)"
    [ "$(echo "$second" | sed -n 6p)" = "$(echo "$first" | sed -n 6p)" ] || fail "the slot did not come back as it was left"
    # the run it headed out on was written at its first door, and is still the slot's on the next launch
    [ "$(echo "$first" | sed -n 7p)" = 'runs: $0 - - ndg.1.0.0 | none | none' ] && [ "$(echo "$first" | sed -n 8p)" = "door: saved" ] || fail "the first door did not keep the run: $(echo "$first" | sed -n '7,8p' | tr '\n' ' ')"
    [ "$(echo "$second" | sed -n 7p)" = "$(echo "$first" | sed -n 7p)" ] && [ "$(echo "$second" | sed -n 8p)" = "door: none" ] || fail "the kept run did not come back as it was left"
  fi
  [ "$(files)" = "$3" ] || fail "what was left behind is '$(files)', not '$3'"
}

begin "an ordinary save folder"
pair 1 "Kept on the card" "./data/love/$name/settings.txt ./data/love/$name/slot1.txt ./data/love/$name/slot1.txt.bak "
[ "$(echo "$second" | sed -n 5p)" = "says: Kept on the card" ] || fail "where LÖVE's own folder holds, Settings says more than one line"

begin "the save folder is a link to a folder elsewhere"
mkdir -p "$at/card/love"; ln -s "$at/card/love" "$at/data/love"
pair 1 "Kept on the card" "./card/love/$name/settings.txt ./card/love/$name/slot1.txt ./card/love/$name/slot1.txt.bak "

begin "the link points at nothing"
ln -s "$at/nowhere/love" "$at/data/love"
pair 3 "Kept on the card, the third way | First way: " "./$name-kept/settings.txt ./$name-kept/slot1.txt ./$name-kept/slot1.txt.bak "

begin "a file stands where the save folder should be"
mkdir -p "$at/data/love"; echo "not a folder" > "$at/data/love/$name"
pair 3 "Kept on the card, the third way | First way: " "./data/love/$name ./$name-kept/settings.txt ./$name-kept/slot1.txt ./$name-kept/slot1.txt.bak "

begin "LÖVE's own write refuses"
refuse=1
pair 2 "Kept on the card, the second way | First way: Could not set write directory" "./data/love/$name/settings.txt ./data/love/$name/slot1.txt ./data/love/$name/slot1.txt.bak "

begin "the link is his console's, and LÖVE's own write refuses"
refuse=1
mkdir -p "$at/card/love"; ln -s "$at/card/love" "$at/data/love"
pair 2 "Kept on the card, the second way | First way: Could not set write directory" "./card/love/$name/settings.txt ./card/love/$name/slot1.txt ./card/love/$name/slot1.txt.bak "

begin "no place can be written"
mkdir -p "$at/data/love"; echo "not a folder" > "$at/data/love/$name"; echo "not a folder" > "$at/$name-kept"
pair nil "Not kept on this console | First way: " "./data/love/$name ./$name-kept "
grep -aqi "error\|traceback" "$at/out.txt" && fail "a console that keeps nothing printed an error"

# One launch on a file that is already there: $1 the file's text, $2 the settings the game must open with.
opens() {
  mkdir -p "$at/data/love/$name"
  printf "$1" > "$at/data/love/$name/settings.txt"
  got="$(run "30")"
  echo "$case: $(echo "$got" | tr '\n' ' ')"
  [ "$(echo "$got" | sed -n 2p)" = "$2" ] || fail "the game opened with '$(echo "$got" | sed -n 2p)', not '$2'"
  [ "$(echo "$got" | tail -1)" = "status: 0" ] || fail "the launch did not end cleanly"
}

begin "a file of nonsense"
opens 'sound=7\nspeed=99\nbuttons=-1\ngore=yes\n\000\377 nonsense' "$fresh"
pair 1 "Kept on the card" "./data/love/$name/settings.txt ./data/love/$name/slot1.txt ./data/love/$name/slot1.txt.bak "

begin "a file cut off halfway"
opens 'sound=0\nspeed=1\nbut' "settings: sound off, speed 1, buttons 0, gore on"

begin "a file from before the gore came on by itself"
opens 'sound=1\nspeed=0\nbuttons=0\ngore=0\n' "settings: sound on, speed 0, buttons 0, gore off"

begin "a file kept the third way by an earlier launch"
refuse=1
mkdir -p "$at/$name-kept"; printf 'sound=0\nspeed=2\nbuttons=1\ngore=0\n' > "$at/$name-kept/settings.txt"
got="$(run "30")"
echo "$case: $(echo "$got" | tr '\n' ' ')"
[ "$(echo "$got" | sed -n 2p)" = "settings: sound off, speed 2, buttons 1, gore off" ] || fail "a file kept in another place was not read"
[ "$(echo "$got" | sed -n 4p)" = "place: 2" ] || fail "the place that holds is not the second"

# The slots' own files. $1 names the place (1, 2 or 3): the folder a file of
# that place stands in is $dir, made as a launch of that place would find it.
form="K-Crew through JC, slot, form 1"
whole="$form\ninitials=KEV\nplayed=100\nbest.ndg=1 20 9000 30\ncleared.ndg=1\nlater=a line no build knows\nend=1\n"
cut="$form\ninitials=CUT\nplayed=5400\ncleared.s"
place() {
  case "$1" in
    1) dir="$at/data/love/$name" ;;
    2) refuse=1; dir="$at/data/love/$name" ;;
    3) ln -s "$at/nowhere/love" "$at/data/love"; dir="$at/$name-kept" ;;
  esac
  mkdir -p "$dir"
  in="./${dir#"$at"/}"
}
# One launch: $1 the presses, $2 how it must have left, $3 the slots it must leave, $4 the files, by name, in the place's folder.
launch() {
  got="$(run "$1")"
  echo "$case: $(echo "$got" | tr '\n' ' ')"
  [ "$(echo "$got" | head -1)" = "$2" ] || fail "the launch left otherwise: $(echo "$got" | head -1)"
  [ "$(echo "$got" | tail -1)" = "status: 0" ] && [ "$(echo "$got" | wc -l)" = 10 ] || fail "the launch did not end cleanly"
  echo "$got" | sed -n 6p | grep -q "^slots: $3\$" || fail "the slots are '$(echo "$got" | sed -n 6p)', not '$3'"
  want=""; for f in $4; do want="$want$in/$f "; done
  [ "$(files)" = "$want" ] || fail "what was left behind is '$(files)', not '$want'"
}
ran="left: when the script ran out"
off="left: at the switch, with no word to the game"
# the title, the slots, the first slot, which is new: its initials, A three times, and ready
new="30 a 20 a 20 a a a"
# the title, the slots, the first slot again: ready, with the run it holds
open="30 a 20 a"
# A launch the console is switched off in: $1 the presses, $2 the stage whose door the slot's file must hold.
door() {
  launch "$1" "$off" "AAA [0-9] [0-9]* | none | none" "slot1.txt slot1.txt.bak"
  echo "$got" | sed -n 7p | grep -q "^runs: \$0 - - ndg\.$2\.[0-9]*\.0 | none | none\$" || fail "the slot does not hold the run at the door of stage $2: $(echo "$got" | sed -n 7p)"
  [ "$(echo "$got" | sed -n 8p)" = "door: saved" ] || fail "the door did not say the run was saved"
  [ "$(grep -c '^run\.' "$dir/slot1.txt")" = 16 ] && [ "$(tail -1 "$dir/slot1.txt")" = "end=1" ] || fail "the slot's file is not a whole one with a run in it"
}
# The board's line of a launch, and what it must be: $1 the board, $2 the place the launch's clear took, $3 the clears that wait.
board() {
  [ "$(echo "$got" | sed -n 9p)" = "board: $1 | placed $2 | waits $3" ] || fail "the board is '$(echo "$got" | sed -n 9p)', not '$1 | placed $2 | waits $3'"
}
# the title, the slots, up from the first slot round to the last row, the records board, and its screen
look="30 a 20 up a 60"
begin "a run from a new slot to its receipt, unbroken"
place 1
launch "$new 20 bot:end 200" "$ran" "AAA 5 [1-9][0-9]* | none | none" "records.txt slot1.txt slot1.txt.bak"
echo "$got" | sed -n 7p | grep -q '^runs: \$[1-9][0-9]* - ndg:[0-9.]* - | none | none$' || fail "the unbroken run did not bank its receipt and close: $(echo "$got" | sed -n 7p)"
cp "$dir/slot1.txt" "$tmp/unbroken.txt"
# its clear is the board's one line, first: the slot's initials and its best receipt's continues, bills and steps
cp "$dir/records.txt" "$tmp/records.txt"
one="ndg.AAA.$(grep '^best.ndg=' "$dir/slot1.txt" | cut -d= -f2 | cut -d' ' -f1-3 | tr ' ' '.')"
board "$one" 1 0
[ "$(wc -l < "$dir/records.txt")" = 3 ] && [ "$(sed -n 1p "$dir/records.txt")" = "K-Crew through JC, records, form 1" ] && [ "$(tail -1 "$dir/records.txt")" = "end=1" ] || fail "the board's file is not its form, one line and its last: $(tr '\n' ';' < "$dir/records.txt")"
sed -n 2p "$dir/records.txt" | grep -q '^clear=ndg standard 1 AAA [0-9 ]*$' || fail "the board's line is not a Standard clear under the rules' number: $(sed -n 2p "$dir/records.txt")"
for way in 1 2 3; do
  begin "a run across a relaunch at every door, the store's place $way"
  place "$way"
  door "$new 20 bot:door:2 cut" 2
  # the third door, and then 700 steps of the third stage that the switch takes with it
  door "$open 20 bot:door:3 bot:steps:700 cut" 3
  door "$open 20 bot:door:4 cut" 4
  door "$open 20 bot:door:5 cut" 5
  cp "$dir/slot1.txt" "$tmp/door5.txt"
  launch "$open 20 bot:end 200" "$ran" "AAA 5 [1-9][0-9]* | none | none" "records.txt slot1.txt slot1.txt.bak"
  cmp -s "$dir/slot1.txt" "$tmp/unbroken.txt" || fail "the run stopped at every door did not end with the unbroken receipt: $(diff "$dir/slot1.txt" "$tmp/unbroken.txt" | tr '\n' ' ')"
  # and with the unbroken run's board
  board "$one" 1 0
  cmp -s "$dir/records.txt" "$tmp/records.txt" || fail "the run stopped at every door did not leave the unbroken run's board: $(diff "$dir/records.txt" "$tmp/records.txt" | tr '\n' ' ')"

  # the board is still there in a launch that only looks at it, and its file is as it was
  launch "$look" "$ran" "AAA 5 [1-9][0-9]* | none | none" "records.txt slot1.txt slot1.txt.bak"
  board "$one" 0 0
  cmp -s "$dir/records.txt" "$tmp/records.txt" && cmp -s "$dir/slot1.txt" "$tmp/unbroken.txt" || fail "a look at the board changed a file"
  # the fifth door again, as a card put back would have it: the same receipt a second time, and no second line
  cp "$tmp/door5.txt" "$dir/slot1.txt"
  launch "$open 20 bot:end 200" "$ran" "AAA 5 [1-9][0-9]* | none | none" "records.txt slot1.txt slot1.txt.bak"
  board "$one" 1 0
  cmp -s "$dir/records.txt" "$tmp/records.txt" && cmp -s "$dir/slot1.txt" "$tmp/unbroken.txt" || fail "a receipt opened twice wrote the board again: $(tr '\n' ';' < "$dir/records.txt")"

  begin "the console switched off before the board's write, the store's place $way"
  place "$way"
  cp "$tmp/door5.txt" "$dir/slot1.txt"
  # the receipt's first write is the slot's, and the clear waits in it
  launch "$open 20 off:before:records bot:end 200" "$off" "AAA 5 [1-9][0-9]* | none | none" "slot1.txt slot1.txt.bak"
  board "none" 0 1
  grep -q "^post=$(sed -n 2p "$tmp/records.txt" | cut -d= -f2)\$" "$dir/slot1.txt" || fail "the slot's file does not hold the clear that waits: $(tr '\n' ';' < "$dir/slot1.txt")"
  # the next launch only opens the slots, and the line is on the board, once, and out of the slot's file
  launch "30 a 60" "$ran" "AAA 5 [1-9][0-9]* | none | none" "records.txt slot1.txt slot1.txt.bak"
  board "$one" 0 0
  cmp -s "$dir/records.txt" "$tmp/records.txt" && cmp -s "$dir/slot1.txt" "$tmp/unbroken.txt" || fail "the clear that waited did not reach the board as the unbroken run's did"

  begin "the console switched off after the board's write, the store's place $way"
  place "$way"
  cp "$tmp/door5.txt" "$dir/slot1.txt"
  # the board has the line, and the slot's file still says it waits
  launch "$open 20 off:after:records bot:end 200" "$off" "AAA 5 [1-9][0-9]* | none | none" "records.txt slot1.txt slot1.txt.bak"
  board "$one" 0 1
  launch "30 a 60" "$ran" "AAA 5 [1-9][0-9]* | none | none" "records.txt slot1.txt slot1.txt.bak"
  board "$one" 0 0
  cmp -s "$dir/records.txt" "$tmp/records.txt" && cmp -s "$dir/slot1.txt" "$tmp/unbroken.txt" || fail "a clear the board already had was written a second time, or still waits"

  begin "a board cut off halfway, the store's place $way"
  place "$way"
  cp "$tmp/door5.txt" "$dir/slot1.txt"
  printf 'K-Crew through JC, records, form 1\nclear=ndg standard 1 CUT 0 240 20' > "$dir/records.txt"; cp "$dir/records.txt" "$tmp/cutboard.txt"
  # a launch that only looks: the board says it is damaged, and its file is as it was
  launch "$look" "$ran" "AAA 4 [1-9][0-9]* | none | none" "records.txt slot1.txt"
  board "damaged" 0 0
  cmp -s "$dir/records.txt" "$tmp/cutboard.txt" || fail "a look at a damaged board changed its file"
  # the next clear sets it aside whole and writes a new board where it stood
  launch "$open 20 bot:end 200" "$ran" "AAA 5 [1-9][0-9]* | none | none" "records-damaged.txt records.txt slot1.txt slot1.txt.bak"
  board "$one" 1 0
  cmp -s "$dir/records-damaged.txt" "$tmp/cutboard.txt" || fail "the damaged board was not set aside whole"
  cmp -s "$dir/records.txt" "$tmp/records.txt" && cmp -s "$dir/slot1.txt" "$tmp/unbroken.txt" || fail "the new board is not the unbroken run's"
  [ "$(echo "$got" | sed -n 4p)" = "place: $way" ] || fail "the place that holds is not $way"
  grep -aqi "error\|traceback" "$at/out.txt" && fail "a launch printed an error"

  begin "a slot from an earlier launch, the store's place $way"
  place "$way"
  printf "$whole" > "$dir/slot1.txt"
  # the title, the slots, the first slot; ready, a run; the pause, and up from Resume to its last row, Close game
  launch "30 a 20 a 20 a 140 start up a 600" "left: by the game itself, in play paused, on row 4 of 4" "KEV 1 1[0-9][0-9] | none | none" "slot1.txt slot1.txt.bak"
  [ "$(grep -v '^run\.\|^played=' "$dir/slot1.txt" | sed 1d | tr '\n' ';')" = "initials=KEV;best.ndg=1 20 9000 30;cleared.ndg=1;bills=0;later=a line no build knows;end=1;" ] || fail "the slot's file did not keep what it held: $(tr '\n' ';' < "$dir/slot1.txt")"
  # and the run it headed out on is in the file at its first door, before the line no build knows
  [ "$(grep -c '^run\.' "$dir/slot1.txt")" = 16 ] && grep -q '^run\.stage=1$' "$dir/slot1.txt" && grep -q '^run\.rules=1$' "$dir/slot1.txt" || fail "the slot's file does not hold the run at its first door"
  [ "$(sed -n 3p "$dir/slot1.txt" | cut -d= -f2)" -gt 100 ] || fail "the street's steps were not added to the slot's clock"
  [ "$(echo "$got" | sed -n 4p)" = "place: $way" ] || fail "the place that holds is not $way"

  begin "a slot's file cut off halfway, the store's place $way"
  place "$way"
  printf "$whole" > "$dir/slot1.txt"; printf "$cut" > "$dir/slot2.txt"; printf "$cut" > "$tmp/cut.txt"
  # a launch that only looks at the slots
  launch "30 a 60" "$ran" "KEV 1 100 | damaged | none" "slot1.txt slot2.txt"
  cmp -s "$dir/slot2.txt" "$tmp/cut.txt" || fail "a look at a damaged slot changed its file"
  # its row taken for a new slot: three initials, A, A and B, and ready
  launch "30 a 20 down a 20 a a up a 30" "$ran" "KEV 1 100 | AAB 0 0 | none" "slot1.txt slot2-damaged.txt slot2.txt"
  cmp -s "$dir/slot2-damaged.txt" "$tmp/cut.txt" || fail "the damaged file was not set aside whole"
  # cut off again, and erased behind the card: the Erase row, the second slot, the card's second row
  printf "$cut" > "$dir/slot2.txt"
  launch "30 a 20 down down down a 20 down a 20 down a 30" "$ran" "KEV 1 100 | none | none" "slot1.txt slot2-damaged-2.txt slot2-damaged.txt"
  cmp -s "$dir/slot2-damaged.txt" "$tmp/cut.txt" && cmp -s "$dir/slot2-damaged-2.txt" "$tmp/cut.txt" || fail "an erased damaged file was not set aside whole, or the first one set aside was written over"
  # the card's first row keeps: the same presses without the last Down change nothing
  launch "30 a 20 down down down a 20 a 20 a 30" "$ran" "KEV 1 100 | none | none" "slot1.txt slot2-damaged-2.txt slot2-damaged.txt"
  # and a slot that can be read is erased behind the same card: its file is gone
  launch "30 a 20 down down down a 20 a 20 down a 30" "$ran" "none | none | none" "slot2-damaged-2.txt slot2-damaged.txt"
  grep -aqi "error\|traceback" "$at/out.txt" && fail "a launch printed an error"

  begin "a write cut short with the last whole file beside it, the store's place $way"
  place "$way"
  printf "$cut" > "$dir/slot1.txt"; printf "$whole" > "$dir/slot1.txt.bak"; printf "$whole" > "$tmp/whole.txt"
  # a launch that only looks: the slot is the last whole file's, and both files are as they were
  launch "30 a 60" "$ran" "KEV 1 100 | none | none" "slot1.txt slot1.txt.bak"
  cmp -s "$dir/slot1.txt" "$tmp/cut.txt" && cmp -s "$dir/slot1.txt.bak" "$tmp/whole.txt" || fail "a look at a slot whose write was cut short changed a file"
  # opened and played: the new file takes the cut one's place, nothing is set aside, and the slot's own lines are all there
  launch "30 a 20 a 20 a 140 start up a 600" "left: by the game itself, in play paused, on row 4 of 4" "KEV 1 1[0-9][0-9] | none | none" "slot1.txt slot1.txt.bak"
  [ "$(grep -v '^run\.\|^played=' "$dir/slot1.txt" | sed 1d | tr '\n' ';')" = "initials=KEV;best.ndg=1 20 9000 30;cleared.ndg=1;bills=0;later=a line no build knows;end=1;" ] || fail "the slot did not come back from its last whole file: $(tr '\n' ';' < "$dir/slot1.txt")"
  # and beside it the file it took the place of: the run at its first door, a whole file
  grep -q '^run\.stage=1$' "$dir/slot1.txt.bak" && [ "$(tail -1 "$dir/slot1.txt.bak")" = "end=1" ] || fail "the file beside the slot's is not the last whole one"
  # the file gone altogether, as a switch between the two moves leaves it: the last whole one is the slot still
  cp "$dir/slot1.txt.bak" "$tmp/beside.txt"; mv "$dir/slot1.txt" "$dir/slot1.txt.new"
  launch "30 a 60" "$ran" "KEV 1 1[0-9][0-9] | none | none" "slot1.txt.bak slot1.txt.new"
  cmp -s "$dir/slot1.txt.bak" "$tmp/beside.txt" || fail "a look at a slot with only its last whole file changed it"
  # erased behind the card, the slot is gone with the file beside it and the write that was cut short
  launch "30 a 20 down down down a 20 a 20 down a 30" "$ran" "none | none | none" ""
  [ "$(echo "$got" | sed -n 4p)" = "place: $way" ] || fail "the place that holds is not $way"
  grep -aqi "error\|traceback" "$at/out.txt" && fail "a launch printed an error"
done

# Two places that each hold a file of one name, as a console leaves them when the place that holds changes from
# one launch to the next. Here LÖVE's own folder holds, and an earlier launch kept the third way.
kept3() { mkdir -p "$at/data/love/$name" "$at/$name-kept"; one="./data/love/$name"; three="./$name-kept"; }
# One launch: $1 the presses, $2 how it must have left, $3 the slots it must leave, $4 every file left behind.
both() {
  got="$(run "$1")"
  echo "$case: $(echo "$got" | tr '\n' ' ')"
  [ "$(echo "$got" | head -1)" = "$2" ] || fail "the launch left otherwise: $(echo "$got" | head -1)"
  [ "$(echo "$got" | tail -1)" = "status: 0" ] && [ "$(echo "$got" | wc -l)" = 10 ] || fail "the launch did not end cleanly"
  echo "$got" | sed -n 6p | grep -q "^slots: $3\$" || fail "the slots are '$(echo "$got" | sed -n 6p)', not '$3'"
  [ "$(echo "$got" | sed -n 4p)" = "place: 1" ] || fail "the place that holds is not the first"
  [ "$(files)" = "$4" ] || fail "what was left behind is '$(files)', not '$4'"
}
closed="left: by the game itself, in play paused, on row 4 of 4"
newer="$form\ninitials=KEV\nplayed=7200\nbest.ndg=0 38 5400 41\ncleared.ndg=1 2 3\nend=1\n"

begin "a damaged file where the store holds and a whole one kept another way"
kept3
printf "$cut" > "$at/data/love/$name/slot2.txt"; printf "$newer" > "$at/$name-kept/slot2.txt"; printf "$newer" > "$tmp/newer.txt"
# a launch that only looks: the slot is the whole file's, not a damaged one, and nothing has moved
both "30 a 60" "$ran" "none | KEV 3 7200 | none" "$one/slot2.txt $three/slot2.txt "
cmp -s "$at/data/love/$name/slot2.txt" "$tmp/cut.txt" && cmp -s "$at/$name-kept/slot2.txt" "$tmp/newer.txt" || fail "a look changed a file"
# the slot opened and played, and closed: the damaged file is set aside whole before the slot is written where it
# stood, and the whole copy kept the other way is still there, as it was
both "30 a 20 down a 20 a 140 start up a 600" "$closed" "none | KEV 3 7[2-9][0-9][0-9] | none" "$one/slot2-damaged.txt $one/slot2.txt $one/slot2.txt.bak $three/slot2.txt "
cmp -s "$at/data/love/$name/slot2-damaged.txt" "$tmp/cut.txt" || fail "the damaged file was not set aside whole"
cmp -s "$at/$name-kept/slot2.txt" "$tmp/newer.txt" || fail "the whole copy kept another way was changed or taken away"
[ "$(sed -n 2p "$at/data/love/$name/slot2.txt")" = "initials=KEV" ] && grep -q '^best.ndg=0 38 5400 41$' "$at/data/love/$name/slot2.txt" || fail "the slot written is not the whole copy's"

begin "two damaged files of one name, set aside for a new slot"
kept3
printf "$cut" > "$at/data/love/$name/slot2.txt"; printf "$form\ninitials=TWO\npla" > "$at/$name-kept/slot2.txt"; cp "$at/$name-kept/slot2.txt" "$tmp/cut2.txt"
both "30 a 60" "$ran" "none | damaged | none" "$one/slot2.txt $three/slot2.txt "
# its row taken for a new slot: each of the two is set aside under a name of its own, and neither is lost
both "30 a 20 down a 20 a a up a 30" "$ran" "none | AAB 0 0 | none" "$one/slot2-damaged-2.txt $one/slot2-damaged.txt $one/slot2.txt "
cmp -s "$at/data/love/$name/slot2-damaged.txt" "$tmp/cut.txt" && cmp -s "$at/data/love/$name/slot2-damaged-2.txt" "$tmp/cut2.txt" || fail "a damaged copy was not set aside whole"

begin "an older slot where the store holds and a newer one kept another way"
kept3
printf "$whole" > "$at/data/love/$name/slot1.txt"; printf "$newer" > "$at/$name-kept/slot1.txt"
# the newer is the slot, wherever it stands, and a look moves nothing
both "30 a 60" "$ran" "KEV 3 7200 | none | none" "$one/slot1.txt $three/slot1.txt "
cmp -s "$at/$name-kept/slot1.txt" "$tmp/newer.txt" || fail "a look changed a file"
# played on, it is written where the store holds, with the older file there kept beside it, and it is the slot from then on
both "30 a 20 a 20 a 140 start up a 600" "$closed" "KEV 3 7[2-9][0-9][0-9] | none | none" "$one/slot1.txt $one/slot1.txt.bak $three/slot1.txt "
both "30 a 60" "$ran" "KEV 3 7[2-9][0-9][0-9] | none | none" "$one/slot1.txt $one/slot1.txt.bak $three/slot1.txt "

begin "a kept run under other rules"
place 1
late="$form\ninitials=KEV\nplayed=7300\nbills=12\nrun.lead=ndg\nrun.stage=3\nrun.seed=1000\nrun.health=77\nrun.chambers=2\nrun.gross=43\nrun.spent=5\nrun.knockouts=31\nrun.steps=6100\nrun.continues=1\nrun.turbo=0\nrun.clock=61\nrun.dice=40\nrun.rules=2\nrun.paid=machine\nrun.had=\nend=1\n"
printf "$late" > "$dir/slot1.txt"; printf "$late" > "$tmp/late.txt"
# a launch that only looks: the slot is whole, its run is closed and the $38 it held is banked on the $12, and the file is as it was
launch "30 a 60" "$ran" "KEV 0 7300 | none | none" "slot1.txt"
[ "$(echo "$got" | sed -n 7p)" = 'runs: $50 - - - | none | none' ] || fail "the run under other rules was not closed with its bills banked: $(echo "$got" | sed -n 7p)"
cmp -s "$dir/slot1.txt" "$tmp/late.txt" || fail "a look at a slot whose run was closed changed its file"
# opened, ready is Head out: a run heads out, and the file holds the $50 and the new run at its first door, under the rules as they are
launch "30 a 20 a 20 a 140 start up a 600" "$closed" "KEV 0 7[34][0-9][0-9] | none | none" "slot1.txt slot1.txt.bak"
[ "$(echo "$got" | sed -n 7p)" = 'runs: $50 - - ndg.1.0.0 | none | none' ] || fail "the slot did not keep its banked bills and the new run: $(echo "$got" | sed -n 7p)"
grep -q '^bills=50$' "$dir/slot1.txt" && grep -q '^run\.rules=1$' "$dir/slot1.txt" || fail "the file does not hold the banked bills and the rules' number"

begin "a newer slot where the store holds and an older one kept another way"
kept3
printf "$newer" > "$at/data/love/$name/slot1.txt"; printf "$whole" > "$at/$name-kept/slot1.txt"
both "30 a 60" "$ran" "KEV 3 7200 | none | none" "$one/slot1.txt $three/slot1.txt "
grep -aqi "error\|traceback" "$at/out.txt" && fail "a launch printed an error"

echo "Close game closed the game, the settings and the slot came back wherever a place held them, a console that keeps nothing lost nothing else, a slot's file kept the line no build knows, a damaged one was set aside and never deleted, a write cut short came back as the last whole file beside it, a whole copy in one place was never hidden or taken away by a damaged one in another, the newer of two copies was the slot, a run kept under other rules was closed with its bills banked and its slot whole, a run switched off at every door came back from each and ended with the unbroken receipt in every place, the records board came back across a relaunch with its one line, a receipt opened twice and a switch between its writes wrote that line once, a damaged board was set aside and never deleted, and nothing else was kept"
rm -rf "$tmp"
