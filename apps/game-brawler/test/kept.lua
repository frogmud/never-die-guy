-- A main.lua for test/kept.sh only: it opens the handheld build as it is
-- (its own main file, under another name), presses the buttons a script
-- names, and leaves when the script runs out, unless the game has left by
-- itself first. Either way it says, as the runtime ends, who ended it, what
-- the settings are, what the kept file holds, which place holds it, what
-- Settings says about that, and what the store holds for each of the three
-- slots: nothing, a file that cannot be read, or its initials, how many pairs
-- it has cleared and its steps played; then, for each slot again, the bills
-- its runs have banked, the leads marked for a Turbo clear, each lead's best
-- receipt and the run it holds at a stage door; then the word the game had
-- at its last door, whether the run was written; and last the records board:
-- nothing, a file that cannot be read, or its lines in the file's order (the
-- lead, the initials, the continues, the bills and the steps of each), the
-- place the launch's own clear took, and how many clears still wait in the
-- slots' files for the board. It is not in the .love.
--
-- With KCREW_REFUSE set, LÖVE's own write answers as the creator's console is
-- thought to: it refuses, with LÖVE's words for a save folder it cannot set.
--
-- In the script a number is that many steps to wait, a button's name (start,
-- down, a) is that button as the rules read it, and key:s is a key of the
-- console's own, down and let go again, by the road its mapper types them:
-- through love.keypressed and handheld/input.lua.
--
-- For the run kept at each stage door: bot:door:3 hands the buttons to the
-- stand-in, step after step with nothing drawn, until the open slot holds a
-- run at the third stage's door; bot:steps:700 lets it play 700 steps more;
-- bot:end plays to the run's receipt. And cut is the console switched off at
-- its button: the lines below are said and the runtime ends on the spot,
-- with no word to the game, so nothing is written that was not written.
--
-- For the records board: off:before:records is the console switched off the
-- same way as the store is asked to write the board's file, before a byte
-- of it is written, and off:after:records the moment that write is done. At
-- a clear's receipt those are the two moments between its three writes: the
-- slot's, the board's, and the slot's again.
local Game = require('game')
local Keep = require('keep')
if (os.getenv('KCREW_REFUSE') or '') ~= '' then
  love.filesystem.write = function() return false, 'Could not set write directory.' end
end
local said
-- the switch between a receipt's writes: which file's write it waits for, and on which side of it
local offAt, offWhen = nil, nil
local write = Keep.write
Keep.write = function(name, text)
  local hit = offAt and name == offAt .. '.txt'
  if hit and offWhen == 'before' then said('at the switch, with no word to the game'); io.stdout:flush(); os.exit(0) end
  local ok, why = write(name, text)
  if hit then said('at the switch, with no word to the game'); io.stdout:flush(); os.exit(0) end
  return ok, why
end
local steps, step = 0, Game.update
Game.update = function() steps = steps + 1; step() end
require('game_main')

local toks, at, due = {}, 1, 0
local down, ranOut = nil, false
for tok in (os.getenv('KCREW_PRESS') or ''):gmatch('%S+') do toks[#toks + 1] = tok end
-- The stand-in at the buttons, by the steps the game's own loop takes and nothing between them.
local function play(tok)
  local G = Game.G
  local door, more = tonumber(tok:match('^bot:door:(%d+)$')), tonumber(tok:match('^bot:steps:(%d+)$'))
  Game.In.bot = Game.botPlayer
  local i = 0
  while i < 60 * 60 * 30 do
    if door and G.slot and G.slot.run and G.slot.run.stage == door then break end
    if more and i >= more then break end
    if G.mode == 'end' or G.mode == 'over' then break end
    Game.In.poll(); Game.update(); i = i + 1
  end
  Game.In.bot = nil
end
local update = love.update
function love.update(dt)
  update(dt)
  if steps < due then return end
  if down then love.keyreleased(down); down = nil; due = steps + 2; return end
  while true do
    local tok = toks[at]
    at = at + 1
    if not tok then ranOut = true; love.event.quit(); return
    elseif tok:match('^%d+$') then due = steps + tonumber(tok); return
    elseif tok:match('^key:') then down = tok:sub(5); love.keypressed(down); due = steps + 2; return
    elseif tok == 'cut' then said('at the switch, with no word to the game'); io.stdout:flush(); os.exit(0)
    elseif tok:match('^off:') then offWhen, offAt = tok:match('^off:(%a+):(%a+)$')
    -- the stand-in's steps, and then the next word of the script on the same step
    elseif tok:match('^bot:') then play(tok)
    else Game.In.press(tok); due = steps + 2; return end
  end
end

function said(left)
  local G = Game.G
  print('left: ' .. left)
  print(string.format('settings: sound %s, speed %d, buttons %d, gore %s', Game.Sfx.muted and 'off' or 'on', G.speed, G.buttons, G.gore and 'on' or 'off'))
  print('kept: ' .. tostring(Keep.read('settings.txt')):gsub('\n', ' '))
  print('place: ' .. tostring(Keep.place()))
  print('says: ' .. table.concat(G.kept or { 'nothing' }, ' | '))
  local slots = {}
  for n = 1, 3 do
    local text = Keep.read(string.format('slot%d.txt', n))
    local s = type(text) == 'string' and Game.Slot.read(text)
    slots[n] = type(text) ~= 'string' and 'none' or (s and string.format('%s %d %d', s.initials, Game.Slot.clearedIn(s), s.played) or 'damaged')
  end
  print('slots: ' .. table.concat(slots, ' | '))
  local runs = {}
  for n = 1, 3 do
    local text = Keep.read(string.format('slot%d.txt', n))
    local s = type(text) == 'string' and Game.Slot.read(text)
    if type(text) ~= 'string' then runs[n] = 'none'
    elseif not s then runs[n] = 'damaged'
    else
      local marks, best = {}, {}
      for _, lead in ipairs({ 'ndg', 'sug', 'keith' }) do
        if s.marks[lead] then marks[#marks + 1] = lead end
        if s.best[lead] then best[#best + 1] = lead .. ':' .. table.concat(s.best[lead], '.') end
      end
      local r = s.run
      runs[n] = string.format('$%d %s %s %s', s.bills, #marks > 0 and table.concat(marks, ',') or '-', #best > 0 and table.concat(best, ',') or '-',
        r and string.format('%s.%d.%d.%d', r.lead, r.stage, r.gross, r.spent) or '-')
    end
  end
  print('runs: ' .. table.concat(runs, ' | '))
  print('door: ' .. (G.door == nil and 'none' or G.door and 'saved' or 'not saved'))
  local waits = 0
  for n = 1, 3 do
    local text = Keep.read(string.format('slot%d.txt', n))
    local s = type(text) == 'string' and Game.Slot.read(text)
    if s then waits = waits + #s.post end
  end
  local text, board = Keep.read('records.txt'), 'none'
  if type(text) == 'string' then
    local b = Game.Slot.boardRead(text)
    if not b then board = 'damaged'
    else
      local out = {}
      for i = 1, #b.lines do
        local c = b.lines[i]
        out[i] = string.format('%s.%s.%d.%d.%d', c.lead, c.initials, c.fig[1], c.fig[2], c.fig[3])
      end
      board = #out > 0 and table.concat(out, ',') or 'no line'
    end
  end
  print(string.format('board: %s | placed %d | waits %d', board, G.placed, waits))
end
function love.quit()
  local G = Game.G
  said(ranOut and 'when the script ran out' or string.format('by the game itself, in %s%s, on row %d of %d', G.mode, G.paused and ' paused' or '', G.at + 1, #Game.menuRows()))
end
