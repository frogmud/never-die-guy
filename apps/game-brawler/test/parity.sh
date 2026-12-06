#!/bin/sh
# Holds the handheld's rules to the web game's. The stand-in plays each lead
# from the pick to the receipt at Normal, once through the JavaScript and once
# through the Lua, and the two must agree at every twentieth step. Each plays
# it again with the gore setting on, and those lines must be the same ones:
# the paint is a look, and moves no rule in either language. Each plays it a
# third time as the stand-in that buys from the vending machine on Jersey
# Avenue, and both must buy at the same step and go on the same way, and a
# script of hits on the machine must end the same in both: with a wave locked,
# with too little in hand, the one that buys, and after it. Each plays it a
# fourth time as the stand-in that takes the service lift in the stairwell:
# both must take it at the same step, be let out past the wave it skips, and
# go on the same way, by eye and by ear. Two scripts stand a lead at the lift:
# one holds Hit down while the doors open, presses it out of the doors and
# with a die on the street, and then takes the lift with one fresh press; the
# other walks on down the hall, sees the doors shut, and picks up the hall's
# three bills once. Then the bridge's
# round of 4-5-6 is put out in three orders through both. Then one
# script of presses walks the pause and its Settings through both, with the
# handheld's fourth row on, and they must agree at every press. A second walk
# pauses Keith Man's run before Clausen comes, on her call and after her line,
# and she must say it once, at the same press, in both. Then a monkey
# mashes the buttons through both, with that row under its hands too and the
# gore on, so every drop and stain of the paint is compared as well, and fake
# controllers press every button of the handheld's input code. The one
# exchange on Jersey Avenue is walked both ways through both, a line a step,
# and so is Never Die Guy's back elbow, with the lead who has none and with
# Clausen behind him.
# Ready is walked through both by one script of presses: the title, the three
# leads, Head out, and the ways back to it from a receipt and a game over.
# Between the pause and the monkey, Stitch-Up Girl's late dodges are staged in
# both.
# A sound moves no line of any of those, so the stand-in's runs and the
# monkey's are each written down a second time by ear, every sound and tune
# with its step, and those lists must agree too. And one script of presses
# drums on the dome.
# A Tosser's die is punched back, left alone and swung at too soon by each
# lead through both, a line a step.
# The practice room and its cart: the stand-in that works the cart plays six
# thousand steps of the room as each lead, by eye and by ear; one script rolls
# the cart both ways through both, a jab, a combo to the far wall and one to
# the near, a die that sends it back at the lead from rest and one that
# returns it at speed, a special and a jump kick; and a monkey is started in
# the room.
# The save slots, as the handheld file has them, kept in memory: one walk
# makes a slot and sets its initials, opens the practice list from ready,
# leaves a practice by the fall and by the clear, clears a stage in a run and
# takes a run to its receipt, and sets a damaged file aside behind the card
# that asks, and the store's files are compared line for line.
# The die with a chipped corner, on Jersey Avenue: the stand-in that stays for
# it plays each lead's whole run, by eye and by ear, and three scripts stand a
# lead at it, a line a step: one stays, is hit by both dice of a throw, and
# then sends its second die back for both bills; one keeps off its row and
# walks past; one jabs it down for the one bill.
# The taker, on Jersey Avenue, by two scripts, a line a step, with its wave
# open and nobody else in it: left alone, it walks to the dollar laid for it
# past a heal and a shell, takes the bill and leaves by the nearer edge, and
# the wave ends with no knockout; jabbed with the bill under its arm, it drops
# the dollar where it stands and is put down like any Roller.
# The die under a crate, in the stairwell's hall, by three scripts, a line a
# step: a lead who walks past it, stops, turns to it and turns away again; one
# who breaks the crate with a jab and has the stand-in put the Roller down;
# and one who walks on to the next wave's lock, has the wave end with the
# crate unbroken, and then the stage.
# The wind on the bridge, by three scripts, a line a step, inside its stretch:
# two gusts over dollars, a heal and a shell; a lead who stands in a sliding
# dollar's way; and the gusts as the game's clock brings them.
# A kept run this build cannot take up, under other rules or past what the
# game has now: closed with its bills banked and the slot kept, the same in
# both, and a run from before the rules' number was kept resumed.
# The title that plays itself, as the handheld file has it: fifteen plays on a
# title nobody touches, every lead on every stage, by eye and by ear; and one
# walk where somebody comes, and a button, a way, Select and the lead's fall
# each give the title back and start nothing.
# The sound test, as that file's Settings has it: one walk plays sounds and
# tunes off the row and leaves it every way there is, and a second does it
# with a boss's tune on, by eye and by ear.
# Needs LuaJIT (apt-get install luajit); a cloud session or CI runs it.
set -e
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
node handheld/build.mjs --dir "$tmp/love" > /dev/null
for lead in ndg sug keith; do
  node test/trace.mjs "$lead" > "$tmp/$lead.js.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" "$lead") > "$tmp/$lead.lua.txt"
  if cmp -s "$tmp/$lead.js.txt" "$tmp/$lead.lua.txt"; then
    echo "$lead: the Lua agrees with the web game over $(wc -l < "$tmp/$lead.js.txt") lines"
  else
    echo "$lead: the Lua parts from the web game. The first lines that differ:"
    diff "$tmp/$lead.js.txt" "$tmp/$lead.lua.txt" | head -6
    exit 1
  fi
  node test/trace.mjs "$lead" gore > "$tmp/$lead.js.gore.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" "$lead" gore) > "$tmp/$lead.lua.gore.txt"
  if cmp -s "$tmp/$lead.js.txt" "$tmp/$lead.js.gore.txt" && cmp -s "$tmp/$lead.js.txt" "$tmp/$lead.lua.gore.txt"; then
    echo "$lead: with the gore on, both play the same run line for line"
  else
    echo "$lead: the gore setting changes the run. The first lines that differ, the web game's and then the Lua's:"
    diff "$tmp/$lead.js.txt" "$tmp/$lead.js.gore.txt" | head -6
    diff "$tmp/$lead.js.txt" "$tmp/$lead.lua.gore.txt" | head -6
    exit 1
  fi
  # the stand-in that buys: a line ends with whether the machine's one thing is sold
  node test/trace.mjs "$lead" shop > "$tmp/$lead.js.shop.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" "$lead" shop) > "$tmp/$lead.lua.shop.txt"
  if cmp -s "$tmp/$lead.js.shop.txt" "$tmp/$lead.lua.shop.txt" && head -1 "$tmp/$lead.js.shop.txt" | grep -q ' 0$' && tail -1 "$tmp/$lead.js.shop.txt" | grep -q ' 1$'; then
    echo "$lead: both buy from the machine at the same step and play the same run after it"
  else
    echo "$lead: the Lua parts from the web game at the machine, or the stand-in no longer buys. The first lines that differ:"
    diff "$tmp/$lead.js.shop.txt" "$tmp/$lead.lua.shop.txt" | head -6
    tail -1 "$tmp/$lead.js.shop.txt"
    exit 1
  fi
  # the machine by a script: a hit and a special with the wave locked, the wave over, a hit with $4, a hit with
  # $20, the heal taken, and a hit and a special once it is sold. The one hit that buys leaves $15 and the machine sold.
  SHOP="a 12 s 44 quiet 3 \$4 a 12 \$20 a 12 30 a 12 s 44"
  node test/trace.mjs machine "$lead" "$SHOP" > "$tmp/$lead.js.machine.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" machine "$lead" "$SHOP") > "$tmp/$lead.lua.machine.txt"
  if cmp -s "$tmp/$lead.js.machine.txt" "$tmp/$lead.lua.machine.txt" \
    && [ "$(awk '$7 == 1' "$tmp/$lead.js.machine.txt" | head -1 | cut -d' ' -f6,8)" = "15 1" ] \
    && [ "$(tail -1 "$tmp/$lead.js.machine.txt" | cut -d' ' -f6,7)" = "15 1" ]; then
    echo "$lead: $(tail -1 "$tmp/$lead.js.machine.txt" | cut -d' ' -f13) hits on the machine end the same in both, and one of them buys"
  else
    echo "$lead: the Lua parts from the web game at the machine's script, or the script no longer buys once for \$5. The first lines that differ:"
    diff "$tmp/$lead.js.machine.txt" "$tmp/$lead.lua.machine.txt" | head -6
    cat "$tmp/$lead.js.machine.txt"
    exit 1
  fi
  # the stand-in that takes the lift: a line ends with how far along the lift is. It must be seen in the cab
  # and let out, and the bell must ring twice in the run: where it is taken and where it lets out.
  node test/trace.mjs "$lead" lift > "$tmp/$lead.js.lift.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" "$lead" lift) > "$tmp/$lead.lua.lift.txt"
  node test/trace.mjs heard "$lead" lift > "$tmp/$lead.js.lift.heard.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard "$lead" lift) > "$tmp/$lead.lua.lift.heard.txt"
  if cmp -s "$tmp/$lead.js.lift.txt" "$tmp/$lead.lua.lift.txt" && cmp -s "$tmp/$lead.js.lift.heard.txt" "$tmp/$lead.lua.lift.heard.txt" \
    && grep -q ' in$' "$tmp/$lead.js.lift.txt" && grep -q ' out$' "$tmp/$lead.js.lift.txt" \
    && [ "$(grep -c ' bell$' "$tmp/$lead.js.lift.heard.txt")" = 2 ]; then
    echo "$lead: both take the lift at the same step and play the same run after it, by eye and by ear"
  else
    echo "$lead: the Lua parts from the web game at the lift, or the stand-in no longer takes it. The first lines that differ:"
    diff "$tmp/$lead.js.lift.txt" "$tmp/$lead.lua.lift.txt" | head -6
    diff "$tmp/$lead.js.lift.heard.txt" "$tmp/$lead.lua.lift.heard.txt" | head -6
    grep -c ' bell$' "$tmp/$lead.js.lift.heard.txt"
    exit 1
  fi
  # the lift by two scripts. Taking it: Hit held down from before the bell is a punch and then nothing, with the
  # doors open over it; a press on the floor's nearest row and one a step past the doors are punches; so is one in
  # the doors with a die on the street; then one fresh press in the doors takes it, and it lets the lead out a wave
  # on with no bills and the hall's three left behind. Leaving it: the lead walks on down the hall, the doors shut,
  # the three bills are taken once for $15, and a press back at the doors is a punch.
  TAKE="door 1 hold:40 2 floor a 14 beside a 14 door die a 14 quiet door 1 a 20 40 60"
  HALL="door 30 right:70 5 at:370:166 2 at:370:184 2 at:370:202 2 60 at:260:154 a 14"
  for way in take hall; do
    if [ "$way" = take ]; then script="$TAKE"; else script="$HALL"; fi
    node test/trace.mjs lift "$lead" "$script" > "$tmp/$lead.js.$way.txt"
    (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" lift "$lead" "$script") > "$tmp/$lead.lua.$way.txt"
    node test/trace.mjs heard lift "$lead" "$script" > "$tmp/$lead.js.$way.heard.txt"
    (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard lift "$lead" "$script") > "$tmp/$lead.lua.$way.heard.txt"
    if ! cmp -s "$tmp/$lead.js.$way.txt" "$tmp/$lead.lua.$way.txt" || ! cmp -s "$tmp/$lead.js.$way.heard.txt" "$tmp/$lead.lua.$way.heard.txt"; then
      echo "$lead: the Lua parts from the web game at the lift's script ($way). The first lines that differ:"
      diff "$tmp/$lead.js.$way.txt" "$tmp/$lead.lua.$way.txt" | head -6
      diff "$tmp/$lead.js.$way.heard.txt" "$tmp/$lead.lua.$way.heard.txt" | head -6
      exit 1
    fi
  done
  if [ "$(awk '$6 == "ride" && $2 == "a"' "$tmp/$lead.js.take.txt" | wc -l)" = 1 ] \
    && [ "$(awk '$2 == "hold:40"' "$tmp/$lead.js.take.txt" | cut -d' ' -f6,12)" = "free open" ] \
    && [ "$(tail -1 "$tmp/$lead.js.take.txt" | cut -d' ' -f3,6,9,12,14)" = "2 free 0 gone 0" ] \
    && [ "$(grep -c ' bell$' "$tmp/$lead.js.take.heard.txt")" = 2 ] \
    && [ "$(awk '$6 == "ride"' "$tmp/$lead.js.hall.txt" | wc -l)" = 0 ] \
    && [ "$(tail -1 "$tmp/$lead.js.hall.txt" | cut -d' ' -f3,6,9,12,14)" = "1 free 15 gone 0" ] \
    && [ "$(grep -c ' bell$' "$tmp/$lead.js.hall.heard.txt")" = 1 ] && [ "$(grep -c ' bill$' "$tmp/$lead.js.hall.heard.txt")" = 3 ]; then
    echo "$lead: the lift's two scripts end the same in both: one fresh press in the doors takes it, and the hall pays its \$15 once"
  else
    echo "$lead: a script at the lift no longer ends as it should. The one that takes it, then the one that walks on:"
    cat "$tmp/$lead.js.take.txt" "$tmp/$lead.js.hall.txt"
    exit 1
  fi
  # the practice room. The stand-in that works the cart: a line ends with the cart. It must be heard sent and
  # heard at a wall, and no bill is ever in hand.
  node test/trace.mjs "$lead" cart > "$tmp/$lead.js.cart.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" "$lead" cart) > "$tmp/$lead.lua.cart.txt"
  node test/trace.mjs heard "$lead" cart > "$tmp/$lead.js.cart.heard.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard "$lead" cart) > "$tmp/$lead.lua.cart.heard.txt"
  if cmp -s "$tmp/$lead.js.cart.txt" "$tmp/$lead.lua.cart.txt" && cmp -s "$tmp/$lead.js.cart.heard.txt" "$tmp/$lead.lua.cart.heard.txt" \
    && grep -q ' crack$' "$tmp/$lead.js.cart.heard.txt" && grep -q ' land$' "$tmp/$lead.js.cart.heard.txt" \
    && ! grep -q ' bill$' "$tmp/$lead.js.cart.heard.txt"; then
    echo "$lead: both work the cart in the practice room the same way over $(wc -l < "$tmp/$lead.js.cart.txt") lines, by eye and by ear"
  else
    echo "$lead: the Lua parts from the web game in the practice room, or the stand-in no longer rolls the cart. The first lines that differ:"
    diff "$tmp/$lead.js.cart.txt" "$tmp/$lead.lua.cart.txt" | head -6
    diff "$tmp/$lead.js.cart.heard.txt" "$tmp/$lead.lua.cart.heard.txt" | head -6
    exit 1
  fi
  # the cart by a script, rolled both ways. One jab rolls it 10.5 and it stops. A combo sends it to the far wall,
  # and it comes to rest 10.5 clear of it. From the far side a combo sends it the other way, and it rests clear of
  # the near wall. A die whose wait is over sends the cart at rest back at the lead, who is hit once. A die with a
  # long wait still returns the cart that comes at it fast, and the cart stops short of the lead. Then each lead's
  # special and a jump kick.
  CART="at:74:186 a 40 mash:60 220 at:246:186 mash:60 220 cart:128 at:100:186 die:170 30 30 30 30 mash:80 60 quiet cart:60 at:30:186 die:200:wait roll:34 20 20 20 20 20 60 quiet cart:128 at:108:186 s 60 b 6 a 60"
  node test/trace.mjs cart "$lead" "$CART" > "$tmp/$lead.js.roll.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" cart "$lead" "$CART") > "$tmp/$lead.lua.roll.txt"
  node test/trace.mjs heard cart "$lead" "$CART" > "$tmp/$lead.js.roll.heard.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard cart "$lead" "$CART") > "$tmp/$lead.lua.roll.heard.txt"
  if cmp -s "$tmp/$lead.js.roll.txt" "$tmp/$lead.lua.roll.txt" && cmp -s "$tmp/$lead.js.roll.heard.txt" "$tmp/$lead.lua.roll.heard.txt" \
    && [ "$(awk '$1 == 41 { print $11, $12 }' "$tmp/$lead.js.roll.txt")" = "106500 0" ] \
    && [ "$(awk '$1 == 321 && $2 == 220 { print $11, $12 }' "$tmp/$lead.js.roll.txt")" = "223500 0" ] \
    && awk '$1 == 601 && $2 == 220 { ok = $12 == 0 && $11 < 96000 && $11 >= 32000 } END { exit !ok }' "$tmp/$lead.js.roll.txt" \
    && awk '$1 == 631 { was = $7 } $1 == 661 { ok = $12 < 0 && $16 == "0" && $7 < was } END { exit !ok }' "$tmp/$lead.js.roll.txt" \
    && awk '$2 == "roll:34" { was = $7 } $1 == 921 { back = $12 < 0 && $16 == "-" } $1 == 1021 && $2 == 60 { kept = $7 == was && $12 == 0 } END { exit !(back && kept && $19 == 0) }' "$tmp/$lead.js.roll.txt"; then
    echo "$lead: the cart's script ends the same in both over $(wc -l < "$tmp/$lead.js.roll.txt") lines: a jab's short roll, a wall each way with the cart at rest clear of it, and a die's return from rest and at speed"
  else
    echo "$lead: the Lua parts from the web game at the cart's script, or the script no longer rolls as its head says. The first lines that differ, then the web game's lines:"
    diff "$tmp/$lead.js.roll.txt" "$tmp/$lead.lua.roll.txt" | head -6
    diff "$tmp/$lead.js.roll.heard.txt" "$tmp/$lead.lua.roll.heard.txt" | head -6
    cat "$tmp/$lead.js.roll.txt"
    exit 1
  fi
  # the die with a chipped corner, on Jersey Avenue. The stand-in that stays for it: a line ends with the die and
  # whether the run has had it. It must be seen reaching for its second die, and the run must end having had it.
  node test/trace.mjs "$lead" chip > "$tmp/$lead.js.chip.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" "$lead" chip) > "$tmp/$lead.lua.chip.txt"
  node test/trace.mjs heard "$lead" chip > "$tmp/$lead.js.chip.heard.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard "$lead" chip) > "$tmp/$lead.lua.chip.heard.txt"
  if cmp -s "$tmp/$lead.js.chip.txt" "$tmp/$lead.lua.chip.txt" && cmp -s "$tmp/$lead.js.chip.heard.txt" "$tmp/$lead.lua.chip.heard.txt" \
    && head -1 "$tmp/$lead.js.chip.txt" | grep -q ' 0$' && tail -1 "$tmp/$lead.js.chip.txt" | grep -q ' - 1$' \
    && grep -q ' clack$' "$tmp/$lead.js.chip.heard.txt"; then
    echo "$lead: both stay for the chipped die the same way and play the same run after it, by eye and by ear"
  else
    echo "$lead: the Lua parts from the web game at the chipped die, or the stand-in that stays no longer puts it down. The first lines that differ:"
    diff "$tmp/$lead.js.chip.txt" "$tmp/$lead.lua.chip.txt" | head -6
    diff "$tmp/$lead.js.chip.heard.txt" "$tmp/$lead.lua.chip.heard.txt" | head -6
    tail -1 "$tmp/$lead.js.chip.txt"
    exit 1
  fi
  # the chipped die by three scripts, a line a step, with the wave it stands in over and nobody else on the screen.
  # Staying: a lead who stands on its row for 210 steps is hit by both dice of one throw and no more; the stand-in
  # that stays then punches a first die back, jumps the next and punches the second back, which puts the die down
  # with both bills, $15 in hand; and the stage begun again has no chipped die, since the run has had it. Round it:
  # a lead who keeps off its row walks past, is never thrown at, and leaves it behind unpaid. Jabbed: two jabs put
  # it down for the one bill, $5.
  STAY="row 210 hunt stage 5"
  ROUND="off to:1250 20"
  JABS="near a 14 a 60 walk:100 stage 5"
  for way in stay round jabs; do
    if [ "$way" = stay ]; then script="$STAY"; elif [ "$way" = round ]; then script="$ROUND"; else script="$JABS"; fi
    node test/trace.mjs chip "$lead" "$script" > "$tmp/$lead.js.$way.txt"
    (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" chip "$lead" "$script") > "$tmp/$lead.lua.$way.txt"
    node test/trace.mjs heard chip "$lead" "$script" > "$tmp/$lead.js.$way.heard.txt"
    (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard chip "$lead" "$script") > "$tmp/$lead.lua.$way.heard.txt"
    if ! cmp -s "$tmp/$lead.js.$way.txt" "$tmp/$lead.lua.$way.txt" || ! cmp -s "$tmp/$lead.js.$way.heard.txt" "$tmp/$lead.lua.$way.heard.txt"; then
      echo "$lead: the Lua parts from the web game at the chipped die's script ($way). The first lines that differ:"
      diff "$tmp/$lead.js.$way.txt" "$tmp/$lead.lua.$way.txt" | head -6
      diff "$tmp/$lead.js.$way.heard.txt" "$tmp/$lead.lua.$way.heard.txt" | head -6
      exit 1
    fi
  done
  if awk 'NR == 1 { full = $10 } $1 == 210 { ok = $10 == full - 14 } END { exit !ok }' "$tmp/$lead.js.stay.txt" \
    && grep -q ' wind:1:1 ' "$tmp/$lead.js.stay.txt" && awk '$14 ~ /:1$/ { n++ } END { exit !n }' "$tmp/$lead.js.stay.txt" \
    && [ "$(tail -1 "$tmp/$lead.js.stay.txt" | cut -d' ' -f11,12,13,15,18)" = "15 1 - 1 0" ] \
    && [ "$(grep -c ' clack$' "$tmp/$lead.js.stay.heard.txt")" = 2 ] && [ "$(grep -c ' bill$' "$tmp/$lead.js.stay.heard.txt")" = 2 ] \
    && ! grep -q ' wind:' "$tmp/$lead.js.round.txt" \
    && awk 'NR == 1 { full = $10 } END { exit !($10 == full && $11 == 0 && $13 == "-" && $15 == 0) }' "$tmp/$lead.js.round.txt" \
    && [ "$(tail -1 "$tmp/$lead.js.jabs.txt" | cut -d' ' -f11,12,13,15,18)" = "5 1 - 1 0" ] \
    && [ "$(grep -c ' bill$' "$tmp/$lead.js.jabs.heard.txt")" = 1 ]; then
    echo "$lead: the chipped die's three scripts end the same in both: its second die sent back pays \$15, two jabs pay \$5, and a lead off its row walks past"
  else
    echo "$lead: a script at the chipped die no longer ends as it should. The last line of staying, of walking round, and of the jabs:"
    tail -1 "$tmp/$lead.js.stay.txt"; tail -1 "$tmp/$lead.js.round.txt"; tail -1 "$tmp/$lead.js.jabs.txt"
    exit 1
  fi
  # the taker by two scripts, a line a step, as its wave opens with the taker alone of its dice. Left: the lead
  # stands still, a heal and a shell lie nearer the die than the dollar does, and the taker walks to the dollar, takes
  # it and leaves by the nearer edge: the wave ends with nobody put out, nothing in hand, and the heal and the shell
  # still on the floor. Struck: once the bill is under its arm the lead stands in its way and jabs, the dollar is on
  # the floor again at its own value, and the stand-in puts the die down like any Roller: $2 in hand, its dollar and
  # the die's own, and one knockout.
  LEFT="chicken:150:190 shell:140:186 700"
  STRUCK="takes by a 30 walk:300"
  for way in left struck; do
    if [ "$way" = left ]; then script="$LEFT"; else script="$STRUCK"; fi
    node test/trace.mjs taker "$lead" "$script" > "$tmp/$lead.js.$way.txt"
    (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" taker "$lead" "$script") > "$tmp/$lead.lua.$way.txt"
    node test/trace.mjs heard taker "$lead" "$script" > "$tmp/$lead.js.$way.heard.txt"
    (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard taker "$lead" "$script") > "$tmp/$lead.lua.$way.heard.txt"
    if ! cmp -s "$tmp/$lead.js.$way.txt" "$tmp/$lead.lua.$way.txt" || ! cmp -s "$tmp/$lead.js.$way.heard.txt" "$tmp/$lead.lua.$way.heard.txt"; then
      echo "$lead: the Lua parts from the web game at the taker's script ($way). The first lines that differ:"
      diff "$tmp/$lead.js.$way.txt" "$tmp/$lead.lua.$way.txt" | head -6
      diff "$tmp/$lead.js.$way.heard.txt" "$tmp/$lead.lua.$way.heard.txt" | head -6
      exit 1
    fi
  done
  if [ "$(tail -1 "$tmp/$lead.js.left.txt" | cut -d' ' -f3,4,9,10,11)" = "1 0 0 0 -" ] \
    && tail -1 "$tmp/$lead.js.left.txt" | cut -d' ' -f12 | grep -q 'chicken:' && tail -1 "$tmp/$lead.js.left.txt" | cut -d' ' -f12 | grep -q 'shell:' \
    && ! tail -1 "$tmp/$lead.js.left.txt" | cut -d' ' -f12 | grep -q 'bill:' \
    && awk '$11 ~ /^walk:.*:1:1:[0-9]+$/ { n++ } END { exit !n }' "$tmp/$lead.js.left.txt" \
    && [ "$(grep -c ' select$' "$tmp/$lead.js.left.heard.txt")" = 1 ] && ! grep -q ' bill$\| ko$' "$tmp/$lead.js.left.heard.txt" \
    && [ "$(tail -1 "$tmp/$lead.js.struck.txt" | cut -d' ' -f3,9,10,11)" = "1 2 1 -" ] \
    && awk '$11 ~ /^hurt:.*:0:0:[0-9]+$/ && $12 ~ /^bill:[0-9]+:[0-9]+:1$/ { n++ } END { exit !n }' "$tmp/$lead.js.struck.txt" \
    && [ "$(grep -c ' bill$' "$tmp/$lead.js.struck.heard.txt")" = 2 ] && [ "$(grep -c ' ko$' "$tmp/$lead.js.struck.heard.txt")" = 1 ]; then
    echo "$lead: the taker's two scripts end the same in both: left alone it leaves with the dollar and nobody is put out, and jabbed it drops the dollar and is a Roller"
  else
    echo "$lead: a script at the taker no longer ends as it should. The last line of leaving it alone, and of jabbing it:"
    tail -1 "$tmp/$lead.js.left.txt"; tail -1 "$tmp/$lead.js.struck.txt"
    exit 1
  fi
  # the die under a crate by three scripts, a line a step, in the stairwell's hall with the first wave over. Passed:
  # it is a crate while the lead is short of it, up and walking once the lead is past it and faces away, up and still
  # when it has come as near as it comes, flat for as long as the lead faces it, and up again when the lead turns
  # away, with no sound in any of it. Broken: one jab is the breakables' crack and word and no hit, a Roller of three
  # stands there, and the stand-in puts it down for a knockout. Locked: it does not walk while the next wave is
  # locked, though the lead faces away; the wave ends with the crate unbroken; and so does the stage.
  PASSED="30 right:60 40 left:1 30 right:1 60"
  BROKEN="right:60 by a 60 walk:300"
  LOCKED="right:40 lock 30 quiet 3 60 done 5"
  for way in passed broken locked; do
    if [ "$way" = passed ]; then script="$PASSED"; elif [ "$way" = broken ]; then script="$BROKEN"; else script="$LOCKED"; fi
    node test/trace.mjs crate "$lead" "$script" > "$tmp/$lead.js.$way.txt"
    (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" crate "$lead" "$script") > "$tmp/$lead.lua.$way.txt"
    node test/trace.mjs heard crate "$lead" "$script" > "$tmp/$lead.js.$way.heard.txt"
    (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard crate "$lead" "$script") > "$tmp/$lead.lua.$way.heard.txt"
    if ! cmp -s "$tmp/$lead.js.$way.txt" "$tmp/$lead.lua.$way.txt" || ! cmp -s "$tmp/$lead.js.$way.heard.txt" "$tmp/$lead.lua.$way.heard.txt"; then
      echo "$lead: the Lua parts from the web game at the crate's script ($way). The first lines that differ:"
      diff "$tmp/$lead.js.$way.txt" "$tmp/$lead.lua.$way.txt" | head -6
      diff "$tmp/$lead.js.$way.heard.txt" "$tmp/$lead.lua.$way.heard.txt" | head -6
      exit 1
    fi
  done
  if awk '$1 <= 30 && $14 !~ /^1:0:0:0:walk:/ { bad++ } $2 == "right:60" && $14 ~ /^1:1:1:1:/ { walked++ } $2 == "30" && $1 > 30 && $14 !~ /^1:1:0:0:/ { bad++ } END { exit !(walked && !bad && $14 ~ /^1:1:1:0:/) }' "$tmp/$lead.js.passed.txt" \
    && ! grep -qv ' tune ' "$tmp/$lead.js.passed.heard.txt" \
    && awk '$14 ~ /^0:1:0:0:stand:.*:3:[0-9]+:[0-9]+$/ { stood++; if ($18 == "KRAK") said++ } END { exit !(stood >= 30 && said && $13 >= 1 && $14 == "-") }' "$tmp/$lead.js.broken.txt" \
    && [ "$(grep -c ' crack$' "$tmp/$lead.js.broken.heard.txt")" = 1 ] && [ "$(grep ' crack$\| hit$' "$tmp/$lead.js.broken.heard.txt" | head -1 | cut -d' ' -f2)" = crack ] \
    && awk '$2 == "30" { if ($5 == 1 && $14 ~ /^1:1:0:0:/ && $10 == 1) held++; else bad++ } $2 == "60" && $4 == 2 && $5 == 0 && $14 ~ /^1:1:1:1:/ { after++ } END { exit !(held == 30 && !bad && after && $3 == "clear" && $14 ~ /^1:/) }' "$tmp/$lead.js.locked.txt"; then
    echo "$lead: the crate's three scripts end the same in both: it walks only behind the lead's back and never in a lock, one jab leaves a Roller, and a wave and the stage end with it unbroken"
  else
    echo "$lead: a script at the die under a crate no longer ends as it should. The last line of passing it, of breaking it, and of the lock:"
    tail -1 "$tmp/$lead.js.passed.txt"; tail -1 "$tmp/$lead.js.broken.txt"; tail -1 "$tmp/$lead.js.locked.txt"
    exit 1
  fi
  # the wind on the bridge by three scripts, a line a step, inside its stretch with the first wave over. Blown: two
  # gusts over four dollars in the stretch (one of them dropped too late for the first), one dollar past the stretch,
  # a heal and a shell: no dollar moves before the scrap has had its start, the four end at the rail's edge of the
  # floor, nothing else has moved, and there is no sound in any of it. Caught: a lead who stands in a sliding
  # dollar's way has it. Clock: with nobody at the buttons the gusts come on the game's clock, two in the time for two.
  BLOWN="bill:600:200 bill:500:160 bill:770:190 chicken:620:204 shell:640:180 air:660:210 gust 29 air:700:200 80 gust 100"
  CAUGHT="bill:600:200 gust 29 at:600:186 40"
  CLOCK="bill:600:200 520"
  for way in blown caught clock; do
    if [ "$way" = blown ]; then script="$BLOWN"; elif [ "$way" = caught ]; then script="$CAUGHT"; else script="$CLOCK"; fi
    node test/trace.mjs wind "$lead" "$script" > "$tmp/$lead.js.$way.txt"
    (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" wind "$lead" "$script") > "$tmp/$lead.lua.$way.txt"
    node test/trace.mjs heard wind "$lead" "$script" > "$tmp/$lead.js.$way.heard.txt"
    (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard wind "$lead" "$script") > "$tmp/$lead.lua.$way.heard.txt"
    if ! cmp -s "$tmp/$lead.js.$way.txt" "$tmp/$lead.lua.$way.txt" || ! cmp -s "$tmp/$lead.js.$way.heard.txt" "$tmp/$lead.lua.$way.heard.txt"; then
      echo "$lead: the Lua parts from the web game at the wind's script ($way). The first lines that differ:"
      diff "$tmp/$lead.js.$way.txt" "$tmp/$lead.lua.$way.txt" | head -6
      diff "$tmp/$lead.js.$way.heard.txt" "$tmp/$lead.lua.$way.heard.txt" | head -6
      exit 1
    fi
  done
  if awk '$1 < 30 && $12 ~ /:1(,|$)/ { bad++ } $1 == 30 && $12 ~ /:1(,|$)/ { took++ } $12 !~ /bill:770000:190000:0:0,chicken:620000:204000:0:0,shell:640000:180000:0:0/ { bad++ }
      END { exit !(took && !bad && $10 == 2 && $12 == "bill:600000:152000:0:0,bill:500000:152000:0:0,bill:770000:190000:0:0,chicken:620000:204000:0:0,shell:640000:180000:0:0,bill:660000:152000:0:0,bill:700000:152000:0:0") }' "$tmp/$lead.js.blown.txt" \
    && ! grep -qv ' tune ' "$tmp/$lead.js.blown.heard.txt" \
    && awk 'END { exit !($8 == 1 && $12 == "-") }' "$tmp/$lead.js.caught.txt" \
    && awk '$9 != "-" && $12 !~ /^bill:600000:/ { bad++ } END { exit !(!bad && $10 == 2 && $12 == "bill:600000:152000:0:0") }' "$tmp/$lead.js.clock.txt"; then
    echo "$lead: the wind's three scripts end the same in both: a gust takes every dollar lying in the stretch to the rail and nothing else, a lead in a dollar's way has it, and the gusts come on the clock"
  else
    echo "$lead: a script at the wind on the bridge no longer ends as it should. The last line of two gusts, of the dollar caught, and of the clock:"
    tail -1 "$tmp/$lead.js.blown.txt"; tail -1 "$tmp/$lead.js.caught.txt"; tail -1 "$tmp/$lead.js.clock.txt"
    exit 1
  fi
  node test/trace.mjs heard "$lead" > "$tmp/$lead.js.heard.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard "$lead") > "$tmp/$lead.lua.heard.txt"
  if cmp -s "$tmp/$lead.js.heard.txt" "$tmp/$lead.lua.heard.txt"; then
    echo "$lead: by ear, the Lua asks for the same $(wc -l < "$tmp/$lead.js.heard.txt") sounds and tunes on the same steps"
  else
    echo "$lead: the Lua's sounds part from the web game's. The first lines that differ:"
    diff "$tmp/$lead.js.heard.txt" "$tmp/$lead.lua.heard.txt" | head -6
    exit 1
  fi
done
# The bridge's round of 4-5-6, which the stand-in never rolls: the script puts
# the three out in order for each lead, and both languages must pay at the same
# step and leave the same things on the floor for the stand-in to pick up. With
# the six before the five, or before the four, neither may pay anything.
for lead in ndg sug keith; do for order in 456 465 645; do
  node test/trace.mjs round "$lead" "$order" > "$tmp/round.js.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" round "$lead" "$order") > "$tmp/round.lua.txt"
  paid="$(awk '$4 >= 0 { n++ } END { print n + 0 }' "$tmp/round.js.txt")"
  if ! cmp -s "$tmp/round.js.txt" "$tmp/round.lua.txt"; then
    echo "round $lead $order: the Lua parts from the web game. The first lines that differ:"
    diff "$tmp/round.js.txt" "$tmp/round.lua.txt" | head -6
    exit 1
  fi
  if [ "$order" = 456 ] && [ "$paid" = 0 ]; then
    echo "round $lead 456: four, five, six no longer pays"; tail -2 "$tmp/round.js.txt"; exit 1
  fi
  if [ "$order" != 456 ] && [ "$paid" != 0 ]; then
    echo "round $lead $order: an order that is not four, five, six paid"; exit 1
  fi
done; echo "round $lead: the Lua agrees with the web game over three orders, and four, five, six alone pays"; done
# The drum: Keith Man alone at the skyway's door, and three specials. In the
# first, Hit is pressed a step too soon and then three times, for the tinks
# and the buzz; in the second the taps are spaced and a fourth comes after the
# buzz; in the third one tap lands on the last step that counts and two land
# too late. Then Hit once more, which must start a swing of its own and find
# none waiting. Every step is a line, and the sounds are written down as well:
# five tinks and two buzzes.
DRUM="120 s a a a a 50 s 2 a 2 a 2 a 2 a 50 s 12 a a a 60 a 5"
node test/trace.mjs drum "$DRUM" > "$tmp/drum.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" drum "$DRUM") > "$tmp/drum.lua.txt"
node test/trace.mjs heard drum "$DRUM" > "$tmp/drum.js.heard.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard drum "$DRUM") > "$tmp/drum.lua.heard.txt"
if cmp -s "$tmp/drum.js.txt" "$tmp/drum.lua.txt" && cmp -s "$tmp/drum.js.heard.txt" "$tmp/drum.lua.heard.txt" \
  && [ "$(grep -c ' tink$' "$tmp/drum.js.heard.txt")" = 5 ] && [ "$(grep -c ' buzz$' "$tmp/drum.js.heard.txt")" = 2 ] \
  && [ "$(tail -1 "$tmp/drum.js.txt" | cut -d' ' -f3)" = atk ]; then
  echo "drum: the Lua agrees with the web game over $(wc -l < "$tmp/drum.js.txt") steps of three specials: five tinks, two buzzes, and no swing left waiting"
else
  echo "drum: the Lua parts from the web game, or the script no longer drums as its head says. The first lines that differ, by eye and by ear:"
  diff "$tmp/drum.js.txt" "$tmp/drum.lua.txt" | head -6
  diff "$tmp/drum.js.heard.txt" "$tmp/drum.lua.heard.txt" | head -6
  grep -c ' tink$\| buzz$' "$tmp/drum.js.heard.txt"
  exit 1
fi
# The pause, with the handheld's four rows: in and out, up from Resume round to
# Close game and down round again, into Settings, every setting turned both
# ways and round its end, out by Back and by Start, play between, Exit to menu
# for the title, a new run, and down to Close game, where it stops. Every row
# is taken but that one. The gore is left on for the play between, long enough
# for a fight, and turned off after it, which must take the paint off the
# floor at that press. A line ends with the rows on the card, how often the
# game was told to close (four, and never), then the gore, the stains on the
# floor and the drops in the air.
MENU="60 start down up up down down a a right left down a a a left down right a left left down a right left down a up a 400 start down a up up a start 30 mute start down down a 120 start down down down"
node test/trace.mjs menu "$MENU" > "$tmp/menu.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" menu "$MENU") > "$tmp/menu.lua.txt"
if cmp -s "$tmp/menu.js.txt" "$tmp/menu.lua.txt" \
  && [ "$(grep -c ' a title 0 pause 0 ' "$tmp/menu.js.txt")" = 1 ] \
  && [ "$(tail -1 "$tmp/menu.js.txt" | cut -d' ' -f3-6,12-13)" = "play 1 pause 3 4 0" ] \
  && awk '$14 == 1 && $15 > 0 { had = 1 } had && $2 == "a" && $14 == 0 && $15 == 0 && $16 == 0 { ok = 1 } END { exit !ok }' "$tmp/menu.js.txt"; then
  echo "menu: the Lua agrees with the web game over $(wc -l < "$tmp/menu.js.txt") presses: Exit to menu leaves for the title, the gore turned off takes its paint with it, and the walk stops on Close game, the fourth row, untaken"
else
  echo "menu: the Lua parts from the web game, or the script no longer leaves for the title, wipes the paint and stops on Close game. The first lines that differ:"
  diff "$tmp/menu.js.txt" "$tmp/menu.lua.txt" | head -6
  tail -2 "$tmp/menu.js.txt"
  exit 1
fi
# Ready, the one screen before a run and the one a run comes back to: from
# the title, round the three leads and back one, Head out with the hit button,
# the receipt's way on with that lead still chosen, round to the first lead,
# Head out with Start, and a game over's way on. A line is the screen, the lead
# chosen, the lead of the last run and the screen's count.
READY="20 a 20 right right right left a 30 receipt 100 a right 20 start 30 over 60 b 20 a"
node test/trace.mjs ready "$READY" > "$tmp/ready.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" ready "$READY") > "$tmp/ready.lua.txt"
if cmp -s "$tmp/ready.js.txt" "$tmp/ready.lua.txt" \
  && [ "$(cut -d' ' -f2-5 "$tmp/ready.js.txt" | tr '\n' ',')" = "a ready 0 ndg,right ready 1 ndg,right ready 2 ndg,right ready 0 ndg,left ready 2 ndg,a intro 2 keith,a ready 2 keith,right ready 0 keith,start intro 0 ndg,b ready 0 ndg,a intro 0 ndg," ]; then
  echo "ready: the Lua agrees with the web game over $(wc -l < "$tmp/ready.js.txt") presses: the title, three leads round and one back, Head out, and the receipt and the game over both come back to ready with the lead still chosen"
else
  echo "ready: the Lua parts from the web game, or the walk no longer goes as its head says. The first lines that differ:"
  diff "$tmp/ready.js.txt" "$tmp/ready.lua.txt" | head -6
  cat "$tmp/ready.js.txt"
  exit 1
fi
# The idles, a line a step for each lead: nothing asked at ready until the idle
# has come round, Head out through it, the skyway before its first die until
# the idle is on there too, a jump out of it, and the idle again once the lead
# has landed and waited. A line is the screen, the steps nothing has been asked
# for, the idles begun, and the idle with what its own dice gave it.
IDLE="900 a 500 b 320"
for lead in ndg sug keith; do
  node test/trace.mjs idle "$lead" "$IDLE" > "$tmp/idle.js.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" idle "$lead" "$IDLE") > "$tmp/idle.lua.txt"
  if cmp -s "$tmp/idle.js.txt" "$tmp/idle.lua.txt" \
    && [ "$(awk '$5 != "none" { on[$2]++ } $2 == "ready" && $7 > 0 { round = 1 } END { print (on["ready"] > 600) (on["play"] > 100) round+0 }' "$tmp/idle.js.txt")" = "111" ] \
    && [ "$(sed -n '901p;1402p' "$tmp/idle.js.txt" | cut -d' ' -f2,3,5 | tr '\n' ',')" = "intro 0 none,play 0 none," ] \
    && [ "$(tail -1 "$tmp/idle.js.txt" | cut -d' ' -f2,4,5)" = "play 3 $lead" ]; then
    echo "idle $lead: the Lua agrees with the web game over $(wc -l < "$tmp/idle.js.txt") steps: the idle at ready comes round, Head out and a jump each end one on the step they are pressed, and the third begins on the street"
  else
    echo "idle $lead: the Lua parts from the web game, or the walk no longer goes as its head says. The first lines that differ:"
    diff "$tmp/idle.js.txt" "$tmp/idle.lua.txt" | head -6
    sed -n '901p;1402p;$p' "$tmp/idle.js.txt"
    exit 1
  fi
done
# Boots, in the same lines: nobody until the first idle has begun, in from the
# left on the step it does, and sitting where he sits with that lead by the time
# Head out is pressed. Then the leads changed under him: he is on his way along
# Never Die Guy's boot when Stitch-Up Girl is chosen and goes to the edge, comes
# back when Never Die Guy is, and gets all the way round him this time.
for lead in ndg sug keith; do
  node test/trace.mjs idle "$lead" "900" > "$tmp/boots.js.txt"
  [ "$lead" = ndg ] && sat="sit ndg 4" || sat="sit edge 1"
  if [ "$(sed -n '239p' "$tmp/boots.js.txt" | awk '{ print $NF }')" = "nocat" ] \
    && [ "$(sed -n '240p' "$tmp/boots.js.txt" | sed 's/.* cat /cat /' | cut -d' ' -f1,2,4,5)" = "cat -11 1 walk" ] \
    && [ "$(tail -1 "$tmp/boots.js.txt" | sed 's/.* cat /cat /' | cut -d' ' -f5,7,8)" = "$sat" ]; then
    echo "boots $lead: he comes in on the step the first idle begins, and sits where he sits with them"
  else
    echo "boots $lead: the walk no longer goes as its head says"
    sed -n '239p;240p;$p' "$tmp/boots.js.txt"
    exit 1
  fi
done
BOOTS="400 right 150 left 500 left 200 right 400"
node test/trace.mjs idle ndg "$BOOTS" > "$tmp/boots.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" idle ndg "$BOOTS") > "$tmp/boots.lua.txt"
if cmp -s "$tmp/boots.js.txt" "$tmp/boots.lua.txt" \
  && [ "$(sed -n '400p;401p;551p;552p;$p' "$tmp/boots.js.txt" | sed 's/.* cat /cat /' | cut -d' ' -f5,7,8 | tr '\n' ',')" = "walk ndg 0,walk edge 0,sit edge 1,walk ndg 0,sit ndg 4," ] \
  && awk '{ f[$NF] = 1 } END { exit !(f["walk0"] && f["walk1"] && f["brush0"] && f["brush1"] && f["sit0"] && f["back0"] && f["back1"]) }' "$tmp/boots.js.txt"; then
  echo "boots: the Lua agrees with the web game over $(wc -l < "$tmp/boots.js.txt") steps: he goes to the edge when the lead changes under him, comes back, and gets round Never Die Guy"
else
  echo "boots: the Lua parts from the web game, or the walk no longer goes as its head says. The first lines that differ:"
  diff "$tmp/boots.js.txt" "$tmp/boots.lua.txt" | head -6
  sed -n '400p;401p;551p;552p;$p' "$tmp/boots.js.txt"
  exit 1
fi
# The one exchange, with Keith Man and Mr. Kevin on Jersey Avenue's long walk.
# Quiet: to the mark, and a stand until Keith Man has answered, with no wave
# locked. Cut: past the mark and at a dash into the next wave, where nothing is
# answered while it is locked, and the answer comes at the step its last die
# is on the floor. A line is a step: the wave, whether it is locked, whether
# Mr. Kevin has asked, what is owed, the dice standing, and each line being
# said with where the drawing puts it. Each line is said once.
for way in quiet cut; do
  node test/trace.mjs talk "$way" > "$tmp/talk.js.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" talk "$way") > "$tmp/talk.lua.txt"
  if [ "$way" = quiet ]; then
    went='/ lead:0:/ { n++; ok = ($2 == 2 && $3 == 0) }'
  else
    went='/ lead:0:/ { n++; ok = ($2 == 3 && $3 == 0 && $6 == 0 && was == 1) } / lead:/ && $3 == 1 { bad = 1 } { was = $3 }'
  fi
  if cmp -s "$tmp/talk.js.txt" "$tmp/talk.lua.txt" && [ "$(grep -c ' kev:0:' "$tmp/talk.js.txt")" = 1 ] \
    && awk "$went"' END { exit !(n == 1 && ok && !bad) }' "$tmp/talk.js.txt"; then
    if [ "$way" = quiet ]; then echo "talk quiet: the Lua agrees with the web game over $(wc -l < "$tmp/talk.js.txt") steps: Mr. Kevin asks once, and Keith Man answers on the walk"
    else echo "talk cut: the Lua agrees with the web game over $(wc -l < "$tmp/talk.js.txt") steps: the wave locks first, nothing is answered in it, and the answer comes with its last die on the floor"; fi
  else
    echo "talk $way: the Lua parts from the web game, or the exchange no longer goes that way. The first lines that differ, then where each line was said:"
    diff "$tmp/talk.js.txt" "$tmp/talk.lua.txt" | head -6
    grep -n ' kev:0:\| lead:0:' "$tmp/talk.js.txt" | head -4
    exit 1
  fi
done
# Stitch-Up Girl's head, left where she stood by a late dodge of an escort's
# swing: a look, staged by one script in both languages and compared at every
# step. Against the second escort: the look whole, then the same dodge again
# and nothing, since it is once a run. A new run: a dash begun too soon and
# nothing, a dash the swing catches (the head back at once, and the look not
# spent), then the look whole. Against the first escort: one step too soon and
# nothing, then the look whole at the last step that counts, then nothing more.
HEADS="run:2 late:4:up late:4:up run:2 late:20:down late:4:back late:4:down run:3 late:13:up late:12:down late:4:none"
node test/trace.mjs head "$HEADS" > "$tmp/head.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" head "$HEADS") > "$tmp/head.lua.txt"
if cmp -s "$tmp/head.js.txt" "$tmp/head.lua.txt" \
  && [ "$(awk '$10 == "taut" && $11 == 0' "$tmp/head.js.txt" | wc -l)" = 3 ] \
  && [ "$(awk '$10 == "bow" && $11 == 0' "$tmp/head.js.txt" | wc -l)" = 3 ]; then
  echo "head: the Lua agrees with the web game over $(wc -l < "$tmp/head.js.txt") steps of Stitch-Up Girl's late dodges, and the look ran whole three times"
else
  echo "head: the Lua parts from the web game, or the script no longer shows the look three times. The first lines that differ:"
  diff "$tmp/head.js.txt" "$tmp/head.lua.txt" | head -6
  exit 1
fi
# Clausen notices the pause. Keith Man and Mr. Kevin meet her on the skyway:
# the walk pauses and comes back before she is there (nothing), on her call by
# the Resume row (the line, once), again while the line is up (no second), and
# once more when it has gone (none). A line ends with whether she has said it
# and how many lines hang over anybody.
CALL="1500 start start 600 start a 60 start start 200 start a"
node test/trace.mjs menu "$CALL" keith > "$tmp/call.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" menu "$CALL" keith) > "$tmp/call.lua.txt"
if cmp -s "$tmp/call.js.txt" "$tmp/call.lua.txt" \
  && [ "$(cut -d' ' -f17-18 "$tmp/call.js.txt" | tr '\n' ',')" = "0 0,0 0,0 0,1 1,1 1,1 1,1 0,1 0," ]; then
  echo "call: the Lua agrees with the web game over $(wc -l < "$tmp/call.js.txt") presses: Clausen tells her call the run is back at the first resume she is there for, and never again"
else
  echo "call: the Lua parts from the web game, or Clausen no longer says her line once, at the first resume on her call. The first lines that differ:"
  diff "$tmp/call.js.txt" "$tmp/call.lua.txt" | head -6
  cat "$tmp/call.js.txt"
  exit 1
fi
# A Tosser's die, with each lead alone on a floor and one Tosser a throw away:
# three throws. The first meets a jab timed for it and goes back, as the
# lead's, to the Tosser, which loses a pip; the second is left alone and lands;
# the third meets a jab begun too soon and lands too. A line is a step, and a
# shot in it reads kind:whose:x:speed:cost:life. So over the walk one die is
# the lead's (`die:1:`), the Tosser ends a pip down, and the lead ends down
# two throws' worth of health.
for lead in ndg sug keith; do
  node test/trace.mjs punch "$lead" > "$tmp/punch.js.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" punch "$lead") > "$tmp/punch.lua.txt"
  if cmp -s "$tmp/punch.js.txt" "$tmp/punch.lua.txt" \
    && awk 'NR == 1 { hp = $5; pips = $9 } / die:1:/ { if (!was) turned++; was = 1; next } { was = 0 } $2 == 2 && !first2 { first2 = 1; mid = $5 } END { exit !(turned == 1 && $2 == 3 && $9 == pips - 1 && mid == hp && $5 < hp && (hp - $5) % 2 == 0) }' "$tmp/punch.js.txt"; then
    echo "punch $lead: the Lua agrees with the web game over $(wc -l < "$tmp/punch.js.txt") steps: one die of three goes back and costs its Tosser a pip, and the other two land"
  else
    echo "punch $lead: the Lua parts from the web game, or the die no longer goes back to its Tosser once in three. The first lines that differ, then the first die turned:"
    diff "$tmp/punch.js.txt" "$tmp/punch.lua.txt" | head -6
    grep -n -m 2 ' die:1:' "$tmp/punch.js.txt"
    tail -1 "$tmp/punch.js.txt"
    exit 1
  fi
done
# The back elbow. A lead between two Rollers lands two jabs on the one in front
# and takes the third Hit with the way behind held. Never Die Guy elbows the
# one behind: he never turns and does not step, the one in front is not
# touched again, and the one behind loses the hook's three and goes down away
# from him. Stitch-Up Girl has no elbow: she turns round and kicks. And with
# Clausen behind him she steps out of the elbow as it starts, and her call
# loses nothing. A line is a step: see test/trace.mjs for what stands where.
for who in ndg sug clausen; do
  node test/trace.mjs elbow "$who" > "$tmp/elbow.js.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" elbow "$who") > "$tmp/elbow.lua.txt"
  case "$who" in
    ndg) went='$4 == "jab2" { x = $9 } $3 == "atk" && $4 == "elbow" { n++; if ($9 != x || $11 != 2) bad = 1 } $8 != 1 { bad = 1 } $15 == 1 && $16 == "fall" && $18 < 0 { fell = 1 } { pips = $15 } END { exit !(n > 0 && fell && pips == 1 && !bad) }'
      says="he elbows the die behind him, which goes down that way, and he neither turns nor steps" ;;
    sug) went='$4 == "elbow" { bad = 1 } $3 == "atk" && $4 == "kick" && $7 == 1 && $8 == -1 { hit = 1 } { pips = $15 } END { exit !(hit && pips == 3 && !bad) }'
      says="she has no elbow, turns round and kicks" ;;
    clausen) went='$3 == "atk" && $4 == "elbow" && $5 == 0 && $16 == "step" { stepped = 1 } $15 != 44 { bad = 1 } END { exit !(stepped && !bad) }'
      says="she steps out of the elbow, and the call loses nothing" ;;
  esac
  if cmp -s "$tmp/elbow.js.txt" "$tmp/elbow.lua.txt" && awk "$went" "$tmp/elbow.js.txt"; then
    echo "elbow $who: the Lua agrees with the web game over $(wc -l < "$tmp/elbow.js.txt") steps: $says"
  else
    echo "elbow $who: the Lua parts from the web game, or the third hit no longer goes that way. The first lines that differ, then the hit as it started:"
    diff "$tmp/elbow.js.txt" "$tmp/elbow.lua.txt" | head -6
    grep -n -m 2 ' elbow \| kick ' "$tmp/elbow.js.txt"
    exit 1
  fi
done
# The slots, as the handheld file has them, kept in memory, with the practice room. The store starts with a slot
# that has cleared two stages as Stitch-Up Girl and holds a line no build knows, a file cut off halfway, and an
# empty place. The title's press opens the slots; the empty place asks for three initials and is written as it
# is made; ready has its Practice row, whose list is the room alone for a new slot; a fall in the room comes
# back to the list; a run clears the skyway, which is written at its clear, and the pause's Exit to menu shuts
# the slot. Then the card erases the damaged slot, whose file is set aside and not deleted, and the first slot
# opens: its list is the room and its two stages, a practice of the third ends at the fall and one of the first
# at its clear, each back at the list with nothing written but the clock; and a whole run betters the receipt
# and clears every stage, with the line no build knows still in the file.
SLOTS="20 a 20 down down a 20 up a down a up up b right a 20 down a 20 a 30 a 60 fall 54 b up 20 a 30 a toclear 100 a 60 a 10 start down down a 20 a 20 down a down 20 a down 20 a a b up 20 a 20 right down a 20 down down a 30 a 60 fall 54 up 20 a 30 a toclear 200 b up 20 a 30 a toend 200 a"
node test/trace.mjs slots "$SLOTS" used > "$tmp/slots.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" slots "$SLOTS" used) > "$tmp/slots.lua.txt"
node test/trace.mjs heard slots "$SLOTS" used > "$tmp/slots.js.heard.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard slots "$SLOTS" used) > "$tmp/slots.lua.heard.txt"
# a press's columns: 3 the screen, 4 ready's row, 5 a practice, 6 the stage, 7 the lead, 8 a cart, 12 the slot
# screen's row, 13 erasing, 14 the card's row, 15 the initials, 16 the open slot, 17 the list's row, 18 the place
# practised, 19 the store
if cmp -s "$tmp/slots.js.txt" "$tmp/slots.lua.txt" && cmp -s "$tmp/slots.js.heard.txt" "$tmp/slots.lua.heard.txt" \
  && [ "$(awk '$2 == "a" && $3 == "slots" && $13 == 0 && $14 == -1' "$tmp/slots.js.txt" | wc -l)" = 3 ] \
  && [ "$(awk '$3 == "name" { print $15 }' "$tmp/slots.js.txt" | tr '\n' ' ')" = "0.0.0.0 0.1.0.0 1.1.0.0 1.1.25.0 2.1.25.0 2.1.25.1 2.1.25.2 1.1.25.2 2.1.25.2 0.0.0.0 " ] \
  && [ "$(awk '$3 == "ready" && $16 != "-" { print $16 }' "$tmp/slots.js.txt" | cut -d. -f1,2 | sort -u | tr '\n' ' ')" = "0.KEV 2.BZC " ] \
  && [ "$(awk '$3 == "play" && $5 == 1 { print $6 $7 $8 }' "$tmp/slots.js.txt" | tr '\n' ' ')" = "5ndg1 2sug0 0sug0 " ] \
  && [ "$(awk '$3 == "title" { print $16 }' "$tmp/slots.js.txt")" = "-" ] \
  && [ "$(awk '$2 == "toclear" || $2 == "toend" { print $3 $4 }' "$tmp/slots.js.txt" | tr '\n' ' ')" = "clear0 clear0 end4 " ] \
  && [ "$(awk '$14 == 1 { getline; print $13, $14, $19 }' "$tmp/slots.js.txt" | cut -d: -f2)" = "1" ] \
  && [ "$(grep '^file 0: ' "$tmp/slots.js.txt" | sed -n '4,7p' | cut -d' ' -f3- | cut -d= -f1 | tr '\n' ' ')" = "best.sug cleared.sug bills later " ] \
  && grep -q '^file 0: best.sug=0 ' "$tmp/slots.js.txt" && grep -q '^file 0: cleared.sug=1 2 3 4 5$' "$tmp/slots.js.txt" && grep -q '^file 0: later=a line no build knows$' "$tmp/slots.js.txt" \
  && grep -q '^file 1: (none)$' "$tmp/slots.js.txt" && grep -q '^file 2: cleared.ndg=1$' "$tmp/slots.js.txt" && ! grep -q '^file 2: best' "$tmp/slots.js.txt" \
  && [ "$(grep '^aside 0: ' "$tmp/slots.js.txt" | tail -1)" = "aside 0: played=12" ] && ! grep -q '^aside 1: ' "$tmp/slots.js.txt" \
  && ! grep -Eq ' (tick|over)$' "$tmp/slots.js.heard.txt"; then
  echo "slots: the Lua agrees with the web game over $(grep -vc '^file \|^aside ' "$tmp/slots.js.txt") presses and every line of the files, by eye and by ear: a new slot and its initials, the practice list, a practice out by the fall and by the clear, a run's clear and its receipt, and a damaged file set aside"
else
  echo "slots: the Lua parts from the web game, or the walk no longer goes as its head says. The first lines that differ, then the web game's lines:"
  diff "$tmp/slots.js.txt" "$tmp/slots.lua.txt" | head -6
  diff "$tmp/slots.js.heard.txt" "$tmp/slots.lua.heard.txt" | head -6
  cat "$tmp/slots.js.txt"
  exit 1
fi
# The run kept at each stage door, and the banked bills, on the same store. A run heads out at Normal and its
# first door is written; the pause sets Turbo; the skyway is cleared, the second door is written, and the pause's
# Exit to menu shuts the slot. The slot opens on Resume with New run under it: the card's Keep keeps the run, and
# Resume opens the second stage from its door. The third door is written, a continue is taken, and a fall with
# none banks the bills in hand and closes the run. A new run heads out at Turbo with its claim, is left at its
# first door, and New run's card drops it with nothing banked. A whole run at Turbo banks its receipt and marks
# the lead; and a last run loses its claim on its first step at Normal and does not get it back at Turbo.
DOORS="20 a 20 a 20 a 30 a 10 start down a down right start toclear 100 a 60 a 10 start down down a 20 a 20 a right down 20 a b up 20 a 60 a toclear 100 a 60 a 60 fall 100 a 10 fall 700 60 a 20 a 30 a 10 start down down a 20 a 20 a down 20 a down 20 a 20 a 30 a toend 200 a 20 a 30 a 10 start down a down left start 5 start down a down right start 5 start down down a"
node test/trace.mjs slots "$DOORS" used > "$tmp/doors.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" slots "$DOORS" used) > "$tmp/doors.lua.txt"
node test/trace.mjs heard slots "$DOORS" used > "$tmp/doors.js.heard.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard slots "$DOORS" used) > "$tmp/doors.lua.heard.txt"
# a press's columns, after the slots': 10 the bills in hand, 11 the continues, 20 the expenses, 21 the Turbo
# claim, 22 the door's word, 23 the slot's banked bills, 24 the kept run (lead, stage, gross, expenses, health,
# chambers, claim), 25 the speed
if cmp -s "$tmp/doors.js.txt" "$tmp/doors.lua.txt" && cmp -s "$tmp/doors.js.heard.txt" "$tmp/doors.lua.heard.txt" \
  && awk '$3 == "intro" && $22 != 1 { bad++ } END { exit bad }' "$tmp/doors.js.txt" \
  && [ "$(awk '$3 == "intro" { print $24 }' "$tmp/doors.js.txt" | cut -d. -f1,2,7 | tr '\n' ' ')" = "ndg.1.0 ndg.2.0 ndg.2.0 ndg.3.0 ndg.1.1 ndg.1.1 ndg.1.1 " ] \
  && [ "$(awk '$3 == "ready" && $24 != "-" && $2 == "a" && $14 == -1 { print $4, $7, $24 }' "$tmp/doors.js.txt" | cut -d. -f1,2 | tr '\n' ',')" = "0 ndg ndg.2,0 ndg ndg.1," ] \
  && [ "$(awk 'NF == 30 && $14 >= 0 { print $2 $14 }' "$tmp/doors.js.txt" | tr '\n' ' ')" = "a0 a0 down1 " ] \
  && [ "$(awk 'NF == 30 && $14 == 0 && $2 == "a" { getline; print $2, $4, $24 != "-" }' "$tmp/doors.js.txt" | head -1)" = "b 1 1" ] \
  && [ "$(awk 'NF == 30 && $14 == 1 { was = $23; getline; print $3, $4, $24, $23 == was }' "$tmp/doors.js.txt")" = "ready 0 - 1" ] \
  && [ "$(awk 'NF == 30 && $11 == 1 { print $3 }' "$tmp/doors.js.txt" | sort -u | tr '\n' ' ')" = "play ready " ] \
  && awk 'NF == 30 && $23 != "-" { if ($23 != was + 0) { n++; if ($23 - was != $10 || $24 != "-") bad++; was = $23 } } END { exit !(n == 2 && !bad) }' "$tmp/doors.js.txt" \
  && [ "$(grep '^file 0: bills=' "$tmp/doors.js.txt" | cut -d= -f2)" = "$(awk 'NF == 30 && $23 != "-" { b = $23 } END { print b }' "$tmp/doors.js.txt")" ] \
  && [ "$(awk '$25 == 0 && $9 == 0 && $1 > 20000 { print $21 }' "$tmp/doors.js.txt" | tr '\n' ' ')" = "0 " ] \
  && [ "$(awk 'NF == 30 { last = $3 " " $21 " " $25 } END { print last }' "$tmp/doors.js.txt")" = "title 0 1" ] \
  && [ "$(grep '^file 0: ' "$tmp/doors.js.txt" | cut -d' ' -f3- | cut -d= -f1 | tr '\n' ' ')" = "K-Crew through JC, slot, form 1 initials played best.ndg best.sug cleared.ndg cleared.sug bills turbo run.lead run.stage run.seed run.health run.chambers run.gross run.spent run.knockouts run.steps run.continues run.turbo run.clock run.dice run.rules run.paid run.had later end  " ] \
  && grep -q '^file 0: turbo=ndg$' "$tmp/doors.js.txt" && grep -q '^file 0: run.stage=1$' "$tmp/doors.js.txt" && grep -q '^file 0: cleared.ndg=1 2 3 4 5$' "$tmp/doors.js.txt" \
  && grep -q '^file 0: later=a line no build knows$' "$tmp/doors.js.txt" && grep -q ' over$' "$tmp/doors.js.heard.txt"; then
  echo "doors: the Lua agrees with the web game over $(grep -vc '^file \|^aside ' "$tmp/doors.js.txt") presses and every line of the file, by eye and by ear: a door written at each stage, Resume from the second, the card that keeps a run and the card that drops one, a fall that banks, and a Turbo clear marked"
else
  echo "doors: the Lua parts from the web game, or the walk no longer goes as its head says. The first lines that differ, then the web game's lines:"
  diff "$tmp/doors.js.txt" "$tmp/doors.lua.txt" | head -6
  diff "$tmp/doors.js.heard.txt" "$tmp/doors.lua.heard.txt" | head -6
  cat "$tmp/doors.js.txt"
  exit 1
fi
# The records board, on the same store. A slot's last clear still waits in its file for a board that holds ten
# for Never Die Guy already, a line for Stitch-Up Girl, one under other rules, one for a lead no build knows and
# a line no build knows. Opening the slots puts the waiting clear on the board, sixth of ten, and the tenth
# goes. The slot screen's last row opens the board: right and left change the lead and go round, and Jump goes
# back. A whole run then clears with the slot open: its line goes on at the receipt, fourth, and the slot's
# file holds no waiting line after. The board again shows the same count, and Hit goes back.
BOARD="20 a 20 up a right right left left left 20 b 20 down a 20 a 30 a toend 200 a 30 a 30 a 10 start down down a 20 a 20 up a right 20 a"
node test/trace.mjs slots "$BOARD" board > "$tmp/board.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" slots "$BOARD" board) > "$tmp/board.lua.txt"
node test/trace.mjs heard slots "$BOARD" board > "$tmp/board.js.heard.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard slots "$BOARD" board) > "$tmp/board.lua.heard.txt"
# a press's columns, after the speed: 26 the lead whose ten are up, 27 the title's own showing, 28 the title's
# turns, 29 the place the clear took, 30 the lines the board last read holds; and 12 is the slot screen's row
if cmp -s "$tmp/board.js.txt" "$tmp/board.lua.txt" && cmp -s "$tmp/board.js.heard.txt" "$tmp/board.lua.heard.txt" \
  && [ "$(awk '$3 == "board" { print $2 $26 }' "$tmp/board.js.txt" | tr '\n' ' ')" = "a0 right1 right2 left1 left0 left2 a2 right0 " ] \
  && [ "$(awk 'NF == 30 && ($2 == "b" || $2 == "a") && $3 == "slots" { print $12 }' "$tmp/board.js.txt" | tr '\n' ' ')" = "0 4 0 4 " ] \
  && awk 'NF == 30 && $30 != 12 { bad++ } END { exit bad }' "$tmp/board.js.txt" \
  && [ "$(awk 'NF == 30 && $29 != 0 { print $3, $29 }' "$tmp/board.js.txt")" = "ready 4" ] \
  && [ "$(grep '^file 3: clear=ndg standard 1 ' "$tmp/board.js.txt" | cut -d' ' -f6 | tr '\n' ' ')" = "AAA BBB CCC KEV DDD EEE KEV FFF GGG HHH " ] \
  && [ "$(grep '^file 3: ' "$tmp/board.js.txt" | sed -n '12,17p' | cut -d' ' -f3-6 | tr '\n' ';')" = "clear=sug standard 1 BZC;clear=ndg standard 2 OLD;clear=zed standard 1 ZZZ;later=a line no build;end=1;;" ] \
  && grep -q '^file 3: clear=ndg standard 1 KEV 0 150 20000 80 7000$' "$tmp/board.js.txt" \
  && [ "$(grep '^file 3: clear=ndg standard 1 KEV ' "$tmp/board.js.txt" | head -1 | cut -d' ' -f7-9)" = "$(grep '^file 0: best.ndg=' "$tmp/board.js.txt" | cut -d= -f2 | cut -d' ' -f1-3)" ] \
  && ! grep -q '^file 0: post=' "$tmp/board.js.txt" && grep -q '^file 0: later=a line no build knows$' "$tmp/board.js.txt" \
  && ! grep -q '^aside ' "$tmp/board.js.txt"; then
  echo "the records board: the Lua agrees with the web game over $(grep -vc '^file \|^aside ' "$tmp/board.js.txt") presses and every line of the files, by eye and by ear: a clear that waited goes on as the slots open, the tenth goes, the board's row and its leads, and a run's clear placed fourth at its receipt"
else
  echo "the records board: the Lua parts from the web game, or the walk no longer goes as its head says. The first lines that differ, then the web game's lines:"
  diff "$tmp/board.js.txt" "$tmp/board.lua.txt" | head -6
  diff "$tmp/board.js.heard.txt" "$tmp/board.lua.heard.txt" | head -6
  cat "$tmp/board.js.txt"
  exit 1
fi
# And a board cut off halfway. Its screen says so and shows no line. A whole run clears: the file is set aside
# whole, not deleted, a new board is written where it stood with the one line, and the receipt says first.
TORN="20 a 20 up a 20 b 20 down a 20 a 30 a toend 200 a 30 a 30 a 10 start down down a 20 a 20 up a"
node test/trace.mjs slots "$TORN" torn > "$tmp/torn.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" slots "$TORN" torn) > "$tmp/torn.lua.txt"
if cmp -s "$tmp/torn.js.txt" "$tmp/torn.lua.txt" \
  && [ "$(awk 'NF == 30 && $3 == "board" { print $30 }' "$tmp/torn.js.txt" | tr '\n' ' ')" = "x 1 " ] \
  && [ "$(awk 'NF == 30 && $29 != 0 { print $3, $29, $30 }' "$tmp/torn.js.txt")" = "ready 1 1" ] \
  && [ "$(grep -c '^file 3: clear=ndg standard 1 KEV ' "$tmp/torn.js.txt")" = 1 ] && [ "$(grep -c '^file 3: ' "$tmp/torn.js.txt")" = 4 ] \
  && [ "$(grep '^aside 0: ' "$tmp/torn.js.txt" | tail -1)" = "aside 0: clear=ndg standard 1 AAA 0 240 20000" ] && ! grep -q '^aside 1: ' "$tmp/torn.js.txt" \
  && ! grep -q '^file 0: post=' "$tmp/torn.js.txt"; then
  echo "a damaged board: the Lua agrees with the web game over $(grep -vc '^file \|^aside ' "$tmp/torn.js.txt") presses and every line of the files: the screen says so, the next clear sets the file aside whole and writes a new board with its line, first"
else
  echo "a damaged board: the Lua parts from the web game, or the walk no longer goes as its head says. The first lines that differ, then the web game's lines:"
  diff "$tmp/torn.js.txt" "$tmp/torn.lua.txt" | head -6
  cat "$tmp/torn.js.txt"
  exit 1
fi
# A kept run this build cannot take up. Three slots each keep a run at the third door with $38 in hand and $12
# banked: one kept under other rules, one with more health than the lead has, and one from before the number of
# the rules was kept. The first two open on Head out with $50 banked and no run, head out, and their files hold
# the new run at its first door and the $50. The third opens on its run, and Resume takes it up at the third
# stage, its door written with the number of the rules.
LATE="20 a 20 a 20 a 30 a 10 start down down a 20 a 20 down a 20 a 30 a 10 start down down a 20 a 20 down a 20 a 30 a 10"
node test/trace.mjs slots "$LATE" late > "$tmp/late.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" slots "$LATE" late) > "$tmp/late.lua.txt"
# a press's columns: 3 the screen, 6 the stage, 10 the bills in hand, 23 the slot's banked bills, 24 the kept run
if cmp -s "$tmp/late.js.txt" "$tmp/late.lua.txt" \
  && [ "$(awk 'NF == 30 && $3 == "ready" { print $23, $24 }' "$tmp/late.js.txt" | tr '\n' ',')" = "50 -,50 -,12 ndg.3.43.5.77.2.0," ] \
  && [ "$(awk 'NF == 30 && $3 == "intro" { print $6, $10, $23, $24 }' "$tmp/late.js.txt" | tr '\n' ',')" = "0 0 50 ndg.1.0.0.120.3.0,0 0 50 ndg.1.0.0.120.3.0,2 38 12 ndg.3.43.5.77.2.0," ] \
  && [ "$(grep -c '^file [012]: run.rules=1$' "$tmp/late.js.txt")" = 3 ] && [ "$(grep '^file [012]: bills=' "$tmp/late.js.txt" | cut -d= -f2 | tr '\n' ' ')" = "50 50 12 " ] \
  && [ "$(grep '^file [012]: run.stage=' "$tmp/late.js.txt" | cut -d= -f2 | tr '\n' ' ')" = "1 1 3 " ]; then
  echo "a run that no longer fits: the Lua agrees with the web game over $(grep -vc '^file \|^aside ' "$tmp/late.js.txt") presses and every line of the files: a run under other rules and one with more health than the lead has are closed with their bills banked and the slot kept, and one from before the rules' number was kept is resumed"
else
  echo "a run that no longer fits: the Lua parts from the web game, or the walk no longer goes as its head says. The first lines that differ, then the web game's lines:"
  diff "$tmp/late.js.txt" "$tmp/late.lua.txt" | head -6
  cat "$tmp/late.js.txt"
  exit 1
fi
# The title plays itself, as the handheld file has it, with the gore on as that file comes. A title nobody
# touches for fifteen plays: each begins on the 1,200th step alone, the leads go round in threes and the stages
# in fives, so every lead is seen on every stage, each ends at the title with the lead chosen, the dice's count
# and the idles' count as they were, and by ear the effects are there and no tune is asked for by its name.
ALONE="54100"
node test/trace.mjs demo "$ALONE" gore > "$tmp/alone.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" demo "$ALONE" gore) > "$tmp/alone.lua.txt"
node test/trace.mjs heard demo "$ALONE" gore > "$tmp/alone.js.heard.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard demo "$ALONE" gore) > "$tmp/alone.lua.heard.txt"
if cmp -s "$tmp/alone.js.txt" "$tmp/alone.lua.txt" && cmp -s "$tmp/alone.js.heard.txt" "$tmp/alone.lua.heard.txt" \
  && [ "$(awk '$2 == "begins" { print $3 $4 $8 $9 }' "$tmp/alone.js.txt" | tr '\n' ' ')" = "play0ndg0 play0sug1 play0keith2 play0ndg3 play0sug4 play0keith0 play0ndg1 play0sug2 play0keith3 play0ndg4 play0sug0 play0keith1 play0ndg2 play0sug3 play0keith4 " ] \
  && [ "$(awk '$2 == "ends" { print $3, $6, $7, $8, $12, $13 }' "$tmp/alone.js.txt" | sort -u)" = "title 0 0 ndg 1 0" ] \
  && [ "$(grep -c ' ends ' "$tmp/alone.js.txt")" = 15 ] \
  && [ "$(awk '$2 == "ends" && $NF > 0' "$tmp/alone.js.txt" | wc -l)" -ge 10 ] \
  && grep -q ' ko$' "$tmp/alone.js.heard.txt" && grep -q ' clear$' "$tmp/alone.js.heard.txt" \
  && ! grep ' tune ' "$tmp/alone.js.heard.txt" | grep -qv ' tune off$' \
  && ! grep -Eq ' (start|pause|tick|over)$' "$tmp/alone.js.heard.txt"; then
  echo "the title alone: the Lua agrees with the web game over $(wc -l < "$tmp/alone.js.txt") lines of fifteen plays, by eye and by ear: every lead on every stage, the paint on the floor, and no tune"
else
  echo "the title alone: the Lua parts from the web game, or the fifteen plays no longer go as their head says. The first lines that differ, then where each began and ended:"
  diff "$tmp/alone.js.txt" "$tmp/alone.lua.txt" | head -6
  diff "$tmp/alone.js.heard.txt" "$tmp/alone.lua.heard.txt" | head -6
  grep -E ' (begins|ends) ' "$tmp/alone.js.txt"
  exit 1
fi
# And the ways out of a play, with the slots and the practice room on. Hit ends the first at the title and
# starts nothing; five steps on, Hit is the title's own press and opens the slots, a new slot takes its
# initials, and Keith Man is chosen at ready and heads out. Out by the pause. Down ends the second with Keith
# Man still chosen and ready's row unmoved; Select ends the third and the sound is not turned off; the lead's
# fall ends the fourth with no continue; Jump ends the fifth, and then Hit is the title's again: the slots, the
# slot, which holds the run its first door kept, so ready's Practice row is the third, its list and the practice room. By ear a start is heard at the title's own
# presses, at a slot's opening and at a heading out alone, and the only tunes named are the run's and the room's.
OUT="1250 a 5 a 20 a 20 a a a 20 left a 130 start down down a 1300 down 1260 mute 1230 fall 200 1250 b 10 down a 20 a 20 down down a 20 a 200"
node test/trace.mjs demo "$OUT" gore > "$tmp/out.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" demo "$OUT" gore) > "$tmp/out.lua.txt"
node test/trace.mjs heard demo "$OUT" gore > "$tmp/out.js.heard.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard demo "$OUT" gore) > "$tmp/out.lua.heard.txt"
if cmp -s "$tmp/out.js.txt" "$tmp/out.lua.txt" && cmp -s "$tmp/out.js.heard.txt" "$tmp/out.lua.heard.txt" \
  && [ "$(awk '$1 == 1251 || $1 == 2758 || $1 == 4019 || $1 == 6700 { print $2, $3, $4, $7, $8, $10, $14 }' "$tmp/out.js.txt" | tr '\n' ';')" = "a title -1 0 ndg 0 0;down title -1 2 keith 0 0;mute title -1 2 keith 0 0;b title -1 2 keith 0 0;" ] \
  && [ "$(awk '$2 == "ends" { print $1, $3, $17, $18 }' "$tmp/out.js.txt")" = "5303 title 0 dead" ] \
  && [ "$(awk '$2 == "begins" { print $8 $9 }' "$tmp/out.js.txt" | tr '\n' ' ')" = "ndg0 sug1 keith2 ndg3 sug4 " ] \
  && [ "$(awk '$1 == 1257 || $1 == 1301 || $1 == 1323 { print $3, $8 }' "$tmp/out.js.txt" | tr '\n' ';')" = "slots ndg;ready ndg;intro keith;" ] \
  && [ "$(tail -1 "$tmp/out.js.txt" | awk '{ print $2, $3, $9, $10, $11 }')" = "a intro 5 2 1" ] \
  && [ "$(grep ' start$' "$tmp/out.js.heard.txt" | tr '\n' ';')" = "1257 start;1301 start;1323 start;6712 start;6733 start;6777 start;" ] \
  && [ "$(grep ' tune ' "$tmp/out.js.heard.txt" | grep -v ' tune off$' | tr '\n' ';')" = "1434 tune a;6888 tune b;" ] \
  && ! grep -Eq ' (tick|over|rise)$' "$tmp/out.js.heard.txt"; then
  echo "the title alone, and somebody comes: the Lua agrees with the web game over $(wc -l < "$tmp/out.js.txt") lines: a button, a way, Select and the lead's fall each end a play at the title, and the press that ends one starts nothing"
else
  echo "the title alone, and somebody comes: the Lua parts from the web game, or the walk no longer goes as its head says. The first lines that differ, then the web game's presses:"
  diff "$tmp/out.js.txt" "$tmp/out.lua.txt" | head -6
  diff "$tmp/out.js.heard.txt" "$tmp/out.lua.heard.txt" | head -6
  grep -v ' - ' "$tmp/out.js.txt"
  exit 1
fi
# The title's turns, with two lines on the records board. Left alone, the title plays itself first; alone as
# long again it shows the board, the first lead that has a line, for six hundred steps, and goes back to the
# title; then a play, then the board with the other lead. Hit ends that showing at the title and does nothing
# else, by eye or by ear; five steps on, Hit is the title's own press and opens the slots. Jump goes back, and
# the title's next turn is a play.
TURNS="10300 a 5 a 20 b 1300"
node test/trace.mjs demo "$TURNS" gore board > "$tmp/turns.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" demo "$TURNS" gore board) > "$tmp/turns.lua.txt"
node test/trace.mjs heard demo "$TURNS" gore board > "$tmp/turns.js.heard.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard demo "$TURNS" gore board) > "$tmp/turns.lua.heard.txt"
# a showing's columns: 5 the lead whose ten are up, 6 its steps, 7 the title's turns, 9 the lines read
if cmp -s "$tmp/turns.js.txt" "$tmp/turns.lua.txt" && cmp -s "$tmp/turns.js.heard.txt" "$tmp/turns.lua.heard.txt" \
  && [ "$(awk '$2 == "begins" || $2 == "shows" || $2 == "hides" { print $1, $2 }' "$tmp/turns.js.txt" | tr '\n' ';')" = "1200 begins;4801 shows;5402 hides;6602 begins;10170 shows;10301 hides;11528 begins;" ] \
  && [ "$(awk '$2 == "shows" { print $3, $5, $7, $9 }' "$tmp/turns.js.txt" | tr '\n' ';')" = "board 0 2 2;board 2 4 2;" ] \
  && [ "$(awk '$2 == "hides" { print $3 }' "$tmp/turns.js.txt" | sort -u)" = "title" ] \
  && [ "$(awk '$2 == "a" || $2 == "b" { print $1, $3 }' "$tmp/turns.js.txt" | tr '\n' ';')" = "10301 title;10307 slots;10328 title;" ] \
  && [ "$(awk '$2 == "begins" { print $8 }' "$tmp/turns.js.txt" | tr '\n' ' ')" = "ndg sug keith " ] \
  && ! grep -q '^10301 ' "$tmp/turns.js.heard.txt" && grep -q '^10307 start$' "$tmp/turns.js.heard.txt"; then
  echo "the title's turns: the Lua agrees with the web game over $(wc -l < "$tmp/turns.js.txt") lines, by eye and by ear: a play, the board, a play, the board with the next lead, and a press that ends a showing and starts nothing"
else
  echo "the title's turns: the Lua parts from the web game, or the walk no longer goes as its head says. The first lines that differ, then the web game's lines:"
  diff "$tmp/turns.js.txt" "$tmp/turns.lua.txt" | head -6
  diff "$tmp/turns.js.heard.txt" "$tmp/turns.lua.heard.txt" | head -6
  grep -v ' - ' "$tmp/turns.js.txt"
  exit 1
fi
# The sound test, as the handheld file's Settings has it: six rows, and the fifth plays. On the row the room
# comes up and the stage's tune stops. Hit plays the first sound; Right and Hit the second; Left twice goes
# round to the last, a tune, and Hit plays it; Left and Hit another; Right twice comes round to the first. Down
# and Up leave the row and come back, and Start closes the card from it: each way off the row brings the
# stage's tune back. Play between, and the card again, in from the top by Up, out by Back. No setting moves.
TEST="300 start down a down down down down a right a left left a left a right right down up start 200 start down a up up a down a a start 100"
node test/trace.mjs sound "$TEST" > "$tmp/test.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" sound "$TEST") > "$tmp/test.lua.txt"
node test/trace.mjs heard sound "$TEST" > "$tmp/test.js.heard.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard sound "$TEST") > "$tmp/test.lua.heard.txt"
# and with a boss's tune on: Keith Man, with Clausen up, plays another tune over hers, and leaving the row gives hers back
BOSS="2100 start down a up up left left a up up start 100"
node test/trace.mjs sound "$BOSS" keith > "$tmp/boss.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" sound "$BOSS" keith) > "$tmp/boss.lua.txt"
node test/trace.mjs heard sound "$BOSS" keith > "$tmp/boss.js.heard.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard sound "$BOSS" keith) > "$tmp/boss.lua.heard.txt"
if cmp -s "$tmp/test.js.txt" "$tmp/test.lua.txt" && cmp -s "$tmp/test.js.heard.txt" "$tmp/test.lua.heard.txt" \
  && cmp -s "$tmp/boss.js.txt" "$tmp/boss.lua.txt" && cmp -s "$tmp/boss.js.heard.txt" "$tmp/boss.lua.heard.txt" \
  && [ "$(awk '{ print $7 }' "$tmp/test.js.txt" | sort -u | tr '\n' ' ')" = "4 6 " ] \
  && [ "$(awk '$2 == "left" || $2 == "right" { print $9 }' "$tmp/test.js.txt" | tr '\n' ' ')" = "Hit Swing Tune_boss Tune_b Tune_boss Swing " ] \
  && [ "$(awk '{ print $11, $12, $13, $14, $15 }' "$tmp/test.js.txt" | sort -u)" = "a 0 0 0 0" ] \
  && [ "$(awk '$1 >= 307 && $1 <= 320' "$tmp/test.js.heard.txt" | tr '\n' ';')" = "307 select;307 hush off;307 tune off;308 swing;309 tune off;309 select;310 hit;311 tune off;311 select;312 tune off;312 select;313 tune off;313 tune boss;314 tune off;314 select;315 tune off;315 tune b;316 tune off;316 select;317 tune off;317 select;318 select;318 tune a;318 hush on;319 select;319 hush off;319 tune off;320 hush off;320 tune a;320 hush off;320 pause;" ] \
  && [ "$(awk '$1 >= 521 && $1 <= 530' "$tmp/test.js.heard.txt" | tr '\n' ';')" = "521 hush on;521 pause;522 select;523 select;524 select;525 select;525 hush off;525 tune off;526 swing;527 select;527 tune a;527 hush on;528 select;529 select;530 hush off;530 pause;" ] \
  && [ "$(grep -E ' (tune|hush) ' "$tmp/boss.js.heard.txt" | tr '\n' ';')" = "0 tune off;33 tune a;1980 tune boss;2101 hush on;2105 hush off;2105 tune off;2106 tune off;2107 tune off;2108 tune off;2108 tune b;2109 tune boss;2109 hush on;2111 hush off;" ] \
  && [ "$(tail -1 "$tmp/boss.js.txt" | awk '{ print $2, $4, $8, $9, $10, $11 }')" = "start 0 32 Tune_b 0 boss" ]; then
  echo "the sound test: the Lua agrees with the web game over $(wc -l < "$tmp/test.js.txt") and $(wc -l < "$tmp/boss.js.txt") presses, by eye and by ear: the row plays what it names, the room is up and the stage's tune off while it is chosen, and no setting moves"
else
  echo "the sound test: the Lua parts from the web game, or the walks no longer go as their head says. The first lines that differ, then the web game's lines:"
  diff "$tmp/test.js.txt" "$tmp/test.lua.txt" | head -6
  diff "$tmp/test.js.heard.txt" "$tmp/test.lua.heard.txt" | head -6
  diff "$tmp/boss.js.txt" "$tmp/boss.lua.txt" | head -6
  diff "$tmp/boss.js.heard.txt" "$tmp/boss.lua.heard.txt" | head -6
  cat "$tmp/test.js.txt" "$tmp/boss.js.txt"
  exit 1
fi
# The monkey: random buttons, and the stand-in taken by fits of them, through
# both languages. A crash in either stops it, and so does the first line where
# they part.
for mode in mash twitch; do for lead in ndg sug keith; do
  node test/trace.mjs "$mode" "$lead" 11 30000 > "$tmp/m.js.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" "$mode" "$lead" 11 30000) > "$tmp/m.lua.txt"
  if cmp -s "$tmp/m.js.txt" "$tmp/m.lua.txt"; then
    echo "$mode $lead: the Lua agrees with the web game over 30000 steps of the monkey, by eye and by ear"
  else
    echo "$mode $lead: the Lua parts from the web game under the monkey. The first lines that differ:"
    diff "$tmp/m.js.txt" "$tmp/m.lua.txt" | head -6
    exit 1
  fi
  node test/trace.mjs heard "$mode" "$lead" 11 30000 > "$tmp/m.js.heard.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard "$mode" "$lead" 11 30000) > "$tmp/m.lua.heard.txt"
  if ! cmp -s "$tmp/m.js.heard.txt" "$tmp/m.lua.heard.txt"; then
    echo "$mode $lead: the Lua's sounds part from the web game's under the monkey. The first lines that differ:"
    diff "$tmp/m.js.heard.txt" "$tmp/m.lua.heard.txt" | head -6
    exit 1
  fi
done; done
# The monkey started in the practice room, where the list's first row would have put it: the cart under its
# hands, and whatever it does after the room hands it back to the title, the slots and their card among it.
for lead in ndg sug keith; do
  node test/trace.mjs mash "$lead" 5 20000 room > "$tmp/m.js.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" mash "$lead" 5 20000 room) > "$tmp/m.lua.txt"
  node test/trace.mjs heard mash "$lead" 5 20000 room > "$tmp/m.js.heard.txt"
  (cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" heard mash "$lead" 5 20000 room) > "$tmp/m.lua.heard.txt"
  if cmp -s "$tmp/m.js.txt" "$tmp/m.lua.txt" && cmp -s "$tmp/m.js.heard.txt" "$tmp/m.lua.heard.txt" && grep -q ' crack$' "$tmp/m.js.heard.txt"; then
    echo "mash $lead, from the practice room: the Lua agrees with the web game over 20000 steps of the monkey, by eye and by ear"
  else
    echo "mash $lead, from the practice room: the Lua parts from the web game under the monkey, or the monkey never sends the cart. The first lines that differ:"
    diff "$tmp/m.js.txt" "$tmp/m.lua.txt" | head -6
    diff "$tmp/m.js.heard.txt" "$tmp/m.lua.heard.txt" | head -6
    exit 1
  fi
done
# And a seed under which the twitching stand-in, as Stitch-Up Girl, dodges an
# escort's swing late in a real fight: the look with the dice about, in both.
# Which seed does it moves whenever anything moves the game's dice, so the web
# game is asked for the first that shows the look whole. The head's columns
# are the monkey's 38th to 40th, after the round's two and the machine's two.
seed="$(node test/trace.mjs late)"
if [ "$seed" = 0 ]; then echo "twitch sug: under no seed does the monkey dodge late and see the look whole"; exit 1; fi
node test/trace.mjs twitch sug "$seed" 40000 > "$tmp/m.js.txt"
(cd "$tmp/love" && luajit "$OLDPWD/test/parity.lua" twitch sug "$seed" 40000) > "$tmp/m.lua.txt"
if cmp -s "$tmp/m.js.txt" "$tmp/m.lua.txt" && [ "$(awk '$38 != "-"' "$tmp/m.js.txt" | wc -l)" -gt 0 ] && [ "$(awk '$40 == 1' "$tmp/m.js.txt" | wc -l)" -gt 0 ]; then
  echo "twitch sug, seed $seed: the Lua agrees with the web game over 40000 steps, and she left her head behind in a fight"
else
  echo "twitch sug, seed $seed: the Lua parts from the web game, or the look the search saw is not in the run. The first lines that differ:"
  diff "$tmp/m.js.txt" "$tmp/m.lua.txt" | head -6
  exit 1
fi
# The handheld's buttons, pressed by controllers that are not there.
(cd "$tmp/love" && luajit "$OLDPWD/test/pads.lua")
rm -rf "$tmp"
