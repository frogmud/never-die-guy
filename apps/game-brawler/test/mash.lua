-- A main.lua for test/mash.sh only: it opens the handheld build as it is
-- (its own main file, under another name) and lets the monkey of
-- test/monkey.lua play it, drawing every frame and playing every sound, for
-- the steps asked. An error in the rules, the drawing, the sound or the
-- buttons is printed with where it happened, and the run leaves with a
-- failure. The pause keeps its fourth row, and the monkey may take it: here
-- it is counted and closes nothing, so the monkey cannot end its own run.
-- It is not in the .love.
-- The slots are the build's, kept in memory here, so the monkey meets the slot
-- screen, the initials, the card that erases and the practice list whenever
-- it leaves a run, and writes no file.
-- With KCREW_ROOM set the outing is the practice room, as the list's first
-- row would have chosen it, and the run says how many steps the cart rolled.
-- With KCREW_ALONE set there is no monkey and no run: the build is left on
-- its title with nobody at the buttons for the steps asked, so the title
-- plays itself, and the run says how many plays there were. Then somebody
-- comes: one press must give the title back, a slot is made and given its
-- initials, and a run is started, paused, and every sound and tune in the
-- game played off the Settings card's Sound test row, each drawn.
--   KCREW_MASH=mash|twitch  KCREW_LEAD=ndg  KCREW_SEED=1  KCREW_STEPS=20000  KCREW_PER=3  KCREW_ROOM=1  KCREW_ALONE=1
local Game = require('game')
local Monkey = require('monkey')
local D = require('baked')
require('game_main')

local mode, lead = os.getenv('KCREW_MASH') or 'mash', os.getenv('KCREW_LEAD') or 'ndg'
local seed, want = tonumber(os.getenv('KCREW_SEED')) or 1, tonumber(os.getenv('KCREW_STEPS')) or 20000
local per = tonumber(os.getenv('KCREW_PER')) or 3   -- steps to a drawn frame
local room = os.getenv('KCREW_ROOM') ~= nil
local alone = os.getenv('KCREW_ALONE') ~= nil
local steps, frames, seen, closes, rolled = 0, 0, {}, 0, 0

local function fail(msg)
  print('ERROR at step ' .. steps .. ' in ' .. tostring(Game.G.mode) .. ': ' .. tostring(msg))
  print(debug.traceback('', 2))
  io.stdout:flush()
  os.exit(1)
end
function love.errorhandler(msg) fail(msg) end

local load = love.load
function love.load()
  load()
  Game.G.onSettings = nil                 -- a test keeps nothing
  assert(Game.G.slots, 'the build does not give the title its slots')
  Game.G.slots = Monkey.slotStore()       -- and its slots are this run's memory
  assert(Game.G.onClose, 'the build does not give the pause its Close game row')
  Game.G.onClose = function() closes = closes + 1 end
  if alone then
    -- the title as the build opens on it, with what the build's own main file gave it, and nobody there
    assert(Game.G.mode == 'title' and Game.G.demos and Game.G.soundTest and Game.G.gore, 'the build does not open on a title that plays itself, with the sound test and the gore')
    return
  end
  Game.G.gore = true                      -- the paint is drawn too, until the monkey turns it off
  Game.G.practice = room
  -- a slot is open, as it is for any run on the handheld, so every door the monkey gets through is written,
  -- and a run it leaves by the pause is there for it at ready, with Resume, New run and the card that asks
  local st = Game.G.slots
  st.write(0, D.SLOTS.form .. '\ninitials=MNK\nplayed=0\nbills=0\nend=1\n')
  Game.G.slot = Game.Slot.read(st.read(0)); Game.G.slot.n = 0; Game.G.slot.dirty = false
  Game.startRun(lead)
  Game.Slot.keepDoor()
  Game.In.bot = Monkey.monkey(Game, seed, mode == 'twitch')
end

-- The title left alone, and then somebody at the buttons: a frame is drawn at every yield.
local visit = coroutine.wrap(function()
  local G = Game.G
  local function step(n)
    for _ = 1, n or 1 do
      Game.In.poll(); Game.update(); steps = steps + 1
      seen[(G.demo and 'the play, ' or '') .. G.mode .. (G.paused and '/' .. G.menu or '')] = true
      if G.mode == 'ready' and G.slot and G.slot.run then seen['ready with a run kept'] = true end
      if G.ask then seen['the card for ' .. G.ask.what] = true end
      if G.demo then seen['the play, ' .. G.lead .. ' on stage ' .. (G.stage + 1)] = true end
      if G.show then seen['the title\'s own board'] = true end
    end
  end
  local function press(k) Game.In.press(k); step(); coroutine.yield() end
  while steps < want do step(per); coroutine.yield() end
  local plays, left = G.played, steps
  assert(G.mode == 'title' or G.demo, 'left alone, the build is in ' .. G.mode)
  -- somebody comes: where a play is on, one press gives the title back and starts nothing
  if not G.demo then while not G.demo do step(per); coroutine.yield() end; plays = G.played end
  press('a')
  assert(G.mode == 'title' and not G.demo and not G.paused, 'a press did not give the title back')
  press('a'); assert(G.mode == 'slots', 'the title\'s own press did not open the slots')
  for _ = 1, 8 do step(per); coroutine.yield() end
  press('a'); assert(G.mode == 'name', 'an empty slot did not ask for initials')
  for _ = 1, 8 do step(per); coroutine.yield() end
  press('up'); press('a'); press('a'); press('a')
  assert(G.mode == 'ready' and G.slot and G.slot.initials == 'BAA', 'the initials did not open the slot at ready')
  for _ = 1, 8 do step(per); coroutine.yield() end
  press('a'); assert(G.mode == 'intro', 'Head out did not head out')
  while G.mode ~= 'play' do step(per); coroutine.yield() end
  -- the pause, Settings, and down to the row above Back
  press('start'); press('down'); press('a')
  assert(G.paused and G.menu == 'settings' and #Game.menuRows() == 6, 'Settings has no Sound test row')
  for _ = 1, 4 do press('down') end
  assert(G.testing, 'the Sound test row is not the fifth')
  -- every sound and tune by its name, each played and each drawn while it sounds
  local list, names = Game.soundList(), {}
  for i = 1, #list do
    names[#names + 1] = Game.soundName(G.testAt)
    press('a')
    for _ = 1, 4 do step(per); coroutine.yield() end
    press('right')
  end
  assert(G.testAt == 0 and #names == #list, 'the list did not come round')
  press('start')
  assert(not G.paused and not G.testing and G.mode == 'play', 'Start did not close the card from the row')
  for _ = 1, 20 do step(per); coroutine.yield() end
  -- the run kept at its door: out by the pause's Exit to menu, and the slot gives it back. Ready has Resume
  -- and New run; the card asks, and Keep keeps; Resume opens the stage with the door's word; and a fall with
  -- no continue banks the bills in hand and closes the run, with the three lines drawn
  press('start'); press('down'); press('down'); press('a')
  assert(G.mode == 'title' and not G.slot, 'Exit to menu did not shut the slot')
  -- the records board: two leads have a line now, and the title, left alone again, shows the board in its
  -- turn, drawn; a press gives the title back and starts nothing
  G.slots.write(D.BOARD.n, D.BOARD.form .. '\nclear=ndg standard 1 BAA 0 174 19344 91 7000\nclear=keith standard 1 KEV 1 226 13440 86 900\n' .. D.BOARD.last .. '\n')
  local waited = 0
  while not G.show do
    step(per); coroutine.yield(); waited = waited + per
    assert(waited < 20000, 'left alone with a line on the board, the title never showed it')
  end
  assert(G.mode == 'board' and #Game.Slot.boardLines(G.board, D.LEADS[G.boardAt + 1]) == 1, 'the title shows a lead with no line')
  for _ = 1, 8 do step(per); coroutine.yield() end
  press('a')
  assert(G.mode == 'title' and not G.show and not G.demo, 'a press did not give the title back from the board')
  press('a'); assert(G.mode == 'slots', 'the title did not open the slots again')
  for _ = 1, 8 do step(per); coroutine.yield() end
  -- and the slot screen's last row opens it: every lead in turn, drawn, and back
  press('up'); press('a')
  assert(G.mode == 'board' and not G.show, 'the slot screen\'s last row did not open the records board')
  for _ = 1, #D.LEADS do
    for _ = 1, 4 do step(per); coroutine.yield() end
    press('right')
  end
  press('b'); assert(G.mode == 'slots', 'Jump did not go back from the board')
  press('down'); assert(G.slotAt == 0, 'Down from the last row did not come round to the first slot')
  for _ = 1, 8 do step(per); coroutine.yield() end
  press('a')
  assert(G.mode == 'ready' and G.slot.run and G.slot.run.stage == 1 and table.concat(Game.Slot.readyList(), ' ') == 'resume fresh list', 'the slot did not come back with its run')
  for _ = 1, 8 do step(per); coroutine.yield() end
  press('down'); press('a'); assert(G.ask and G.ask.what == 'fresh' and G.ask.at == 0, 'New run did not ask first')
  for _ = 1, 8 do step(per); coroutine.yield() end
  press('a'); assert(not G.ask and G.slot.run, 'Keep did not keep the run')
  for _ = 1, 8 do step(per); coroutine.yield() end
  press('up'); press('a')
  assert(G.mode == 'intro' and G.door == true and G.stage == 0, 'Resume did not open the stage from its door')
  while G.mode ~= 'play' do step(per); coroutine.yield() end
  G.bills = 7
  local p = G.p; p.hp = 0; p.st = 'dead'; p.t = 0; p.hookUsed = true
  while G.mode ~= 'over' do step(per); coroutine.yield() end
  assert(G.slot.bills == 7 and not G.slot.run, 'the fall did not bank the bills and close the run')
  for _ = 1, 8 do step(per); coroutine.yield() end
  local banked = G.slot.bills
  local saw = {}
  for k in pairs(seen) do saw[#saw + 1] = k end
  table.sort(saw)
  print(string.format('alone: %d steps left alone, %d plays, %d steps in all, %d frames drawn, compiler %s', left, plays, steps, frames, (jit and jit.status()) and 'on' or 'off'))
  print('  saw: ' .. table.concat(saw, ', '))
  print('  the sound test played ' .. #names .. ': ' .. table.concat(names, ', '))
  print('  the kept run came back from its door, the card kept it, and its fall banked $' .. banked)
  print('  the title showed the records board in its turn, and the slot screen opened it')
  io.stdout:flush()
  love.event.quit()
end)

function love.update()
  if alone then frames = frames + 1; visit(); return end
  for _ = 1, per do
    Game.In.poll(); Game.update(); steps = steps + 1
    local G = Game.G
    seen[G.mode .. (G.paused and '/' .. G.menu or '')] = true
    -- the run kept at its door: ready as the kept run's, the card that asks before a new one, and a door written
    if G.mode == 'ready' and G.slot and G.slot.run then seen['ready with a run kept'] = true end
    if G.ask then seen['the card for ' .. G.ask.what] = true end
    if G.mode == 'intro' and G.door then seen['a door saved'] = true end
    if G.paused and G.menu == 'pause' and G.at == #Game.menuRows() - 1 then seen['on Close game'] = true end
    if G.p then seen['hero ' .. G.p.st] = true end
    if G.head then seen['head ' .. G.head.st] = true end   -- Stitch-Up Girl's, off her shoulders
    if G.cart and G.mode == 'play' then seen['the room'] = true; if G.cart.v ~= 0 then rolled = rolled + 1 end end
  end
  frames = frames + 1
  if steps >= want then
    local names = {}
    for k in pairs(seen) do names[#names + 1] = k end
    table.sort(names)
    print(string.format('%s %s %d: %d steps, %d frames drawn, stage %d reached, %d knockouts, %d continues, compiler %s', mode, lead, seed, steps, frames, Game.G.stage + 1, Game.G.kos, Game.G.continues, (jit and jit.status()) and 'on' or 'off'))
    print('  saw: ' .. table.concat(names, ', '))
    print('  Close game taken ' .. closes .. ' times, and the run went on')
    if room then print('  from the practice room: the cart rolled for ' .. rolled .. ' steps') end
    io.stdout:flush()
    love.event.quit()
  end
end
