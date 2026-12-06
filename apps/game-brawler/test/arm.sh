#!/bin/sh
# Plays the handheld's rules on an ARM64 LuaJIT, in an emulator, the way a
# handheld's own system would run them. It is why handheld/main.lua turns the
# compiler off: LuaJIT 2.1.0-beta3 for ARM64, which the systems on these
# handhelds were built with, dies mid fight with its compiler on and plays
# every lead through with it off.
#
# The interpreter must finish each lead and agree with the web game, or this
# fails. What the compiler does is counted and said, and fails nothing.
#
#   sh apps/game-brawler/test/arm.sh <folder> [runs]
#
# <folder> holds one ARM64 LuaJIT, unpacked: usr/bin/luajit and
# usr/lib/aarch64-linux-gnu/libluajit-5.1.so.2. From Ubuntu's ports pool
# (pool/universe/l/luajit) that is two packages, luajit and libluajit-5.1-2,
# of one version, each opened with dpkg-deb -x. The version this was found on
# is 2.1.0~beta3+dfsg-5.1. Needs qemu-user-static, libc6-arm64-cross and
# libgcc-s1-arm64-cross; a cloud session runs it, and nothing else does.
set -e
[ -x "$1/usr/bin/luajit" ] || { echo "usage: sh test/arm.sh <folder holding an unpacked ARM64 luajit> [runs]"; exit 2; }
lj="$(cd "$1" && pwd)"; runs="${2:-10}"
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
node handheld/build.mjs --dir "$tmp/love" > /dev/null
arm() { (cd "$tmp/love" && qemu-aarch64-static -L /usr/aarch64-linux-gnu -E LD_LIBRARY_PATH="$lj/usr/lib/aarch64-linux-gnu" "$lj/usr/bin/luajit" "$@") 2> /dev/null; }
arm -e 'print(jit.version .. " for " .. jit.arch)'
bad=0
for lead in ndg sug keith; do
  node test/trace.mjs "$lead" > "$tmp/js.txt"
  if arm -joff "$PWD/test/parity.lua" "$lead" > "$tmp/lua.txt" && cmp -s "$tmp/js.txt" "$tmp/lua.txt"; then
    echo "$lead, the interpreter alone: agrees with the web game over $(wc -l < "$tmp/js.txt") lines"
  else
    echo "$lead, the interpreter alone: died, or parts from the web game"; bad=1
  fi
  died=0; n=0
  while [ "$n" -lt "$runs" ]; do
    arm -jon "$PWD/test/parity.lua" "$lead" > /dev/null || died=$((died + 1))
    n=$((n + 1))
  done
  echo "$lead, with the compiler on: died in $died of $runs runs"
done
rm -rf "$tmp"
exit "$bad"
