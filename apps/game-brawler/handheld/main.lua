-- K-Crew through JC, for a handheld that runs LÖVE.
-- The loop: sixty steps a second, however fast the screen draws. The picture
-- is the game's own 256 by 224, shown at the largest whole multiple the
-- screen holds, so every pixel stays square. Three things are kept between
-- launches: the settings, in one small file, which are the console's; the
-- three save slots, a file each, which are a player's: initials, time played,
-- the best receipt for each lead and the stages each has cleared, the bills
-- its runs have banked, the leads that cleared at Turbo, and a run under way
-- as it stood at its last stage door; and the records board, one file for
-- the three slots: ten full clears for each lead, each with its slot's
-- initials. Nothing of a stage past its door is kept. Where the files are
-- kept, and whether the console kept them, is keep.lua's, and no other file
-- writes.

-- Everything here runs under the interpreter alone. LuaJIT's compiler, as the
-- systems on these handhelds carry it for ARM64, dies on the rules mid fight
-- without a word; test/arm.sh shows it. The interpreter holds sixty steps a
-- second with room to spare.
if jit then jit.off(); jit.flush() end

local D = require('baked')
local Game = require('game')
local Draw = require('draw')
local Sound = require('sound')
local Input = require('input')
local Keep = require('keep')

local STEP = 1 / 60
local acc, canvas = 0, nil
local quitHeld = 0

-- For a test run only: KCREW_BOT=ndg lets the stand-in play that lead and
-- leaves at the receipt, KCREW_FAST=8 takes eight steps a frame, and
-- KCREW_SHOTS=1 saves a picture of the screen every four seconds of play
-- into LÖVE's save folder. None is set on a handheld.
local botLead = os.getenv('KCREW_BOT')
local fast = tonumber(os.getenv('KCREW_FAST') or '')
local shots, shotN, steps, calls = os.getenv('KCREW_SHOTS'), 0, 0, 0

-- The one kept file: four lines, a name and a number each. Settings says
-- whether the console kept it (G.kept), so it is told again after every write.
local KEEP = 'settings.txt'
local function keepSettings()
  local o = Game.settingsOut()
  Keep.write(KEEP, string.format('sound=%d\nspeed=%d\nbuttons=%d\ngore=%d\n', o.sound and 1 or 0, o.speed, o.buttons, o.gore and 1 or 0))
  Game.G.kept = Keep.lines()
end
local function readSettings()
  local text = Keep.read(KEEP)
  if type(text) ~= 'string' then return end
  local o = {}
  for k, v in text:gmatch('(%a+)=(%d+)') do o[k] = tonumber(v) end
  -- a switch is 0 or 1; any other number is a line somebody damaged, and is passed over
  local function switch(v) if v == 0 or v == 1 then return v == 1 end return nil end
  o.sound, o.gore = switch(o.sound), switch(o.gore)
  Game.settingsIn(o)
end

-- The save slots: a file each, `slot1.txt` to `slot3.txt`, through the store.
-- The rules ask here for a slot by its number, counted from 0, and know
-- nothing of files (Game.G.slots). What this launch wrote is held as well, so
-- a console that keeps nothing still has its slots until the game closes, as
-- it has its settings. A damaged file is set aside whole, never deleted.
-- The records board is kept the same way, in `records.txt`: the rules ask for
-- it by the number after the last slot's (BOARD.n in src/50-game.js).
local function slotFile(n) return n == D.BOARD.n and 'records.txt' or string.format('slot%d.txt', n + 1) end
-- The store is told how to tell a whole file of each from a damaged one, and a
-- newer from an older (Keep.judge): a slot's clock only goes on, and a board
-- only gains lines. With that it reads the newest whole copy where two places
-- each hold one, falls back to the last whole file where a write was cut
-- short, and never takes a whole copy away to set a damaged one aside.
for n = 0, D.SLOTS.count - 1 do
  Keep.judge(slotFile(n), function(text)
    local s = Game.Slot.read(text)
    return s and s.played or nil
  end)
end
Keep.judge(slotFile(D.BOARD.n), function(text)
  local b = Game.Slot.boardRead(text)
  return b and #b.lines + #b.more or nil
end)
local held = {}
local Slots = {}
function Slots.read(n)
  if held[n] ~= nil then return held[n] end
  return Keep.read(slotFile(n))
end
function Slots.write(n, text)
  held[n] = text
  local ok = Keep.write(slotFile(n), text)
  Game.G.kept = Keep.lines()
  return ok
end
function Slots.erase(n)
  held[n] = nil
  Keep.remove(slotFile(n))
end
function Slots.aside(n)
  local ok = Keep.aside(slotFile(n))
  if ok then held[n] = nil end
  Game.G.kept = Keep.lines()
  return ok
end

function love.load()
  love.graphics.setDefaultFilter('nearest', 'nearest')
  love.graphics.setLineStyle('rough')
  if love.mouse then love.mouse.setVisible(false) end
  canvas = love.graphics.newCanvas(D.W, D.H)
  canvas:setFilter('nearest', 'nearest')
  Draw.load()
  Sound.load()
  Game.Sfx = Sound
  Game.In.read = function()
    local held, quit = Input.read()
    quitHeld = quit and quitHeld + 1 or 0
    return held
  end
  Game.In.clear = Input.clear
  -- The pause's last row, Close game: back to the console's menu. Setting this
  -- is what gives the pause that row; the page, which cannot close, has none.
  Game.G.onClose = function() love.event.quit() end
  -- The gore is on as the handheld file comes, by his word of December 5, 2026
  -- ("gore on as default is preferred"). The page comes with it off. A kept
  -- setting is read after this, so a player who turned it off finds it off.
  Game.G.gore = true
  -- The practice room, first on a slot's practice list: this file alone sets
  -- it, so the page has no door to the room. The list opens from ready's
  -- Practice row, by the creator's word of December 5, 2026.
  Game.G.rooms = true
  -- Two things a cabinet has and a page does not, and this file alone sets
  -- both. A title left alone plays a little of a stage by itself and comes
  -- back, and Settings has a Sound test row, to hear each sound and tune on
  -- the console's speaker. Neither keeps anything.
  Game.G.demos = true
  Game.G.soundTest = true
  -- a test run plays as the game is first opened, and keeps nothing
  if not botLead then
    Keep.open()
    readSettings()
    Game.G.onSettings = keepSettings
    -- the line under Settings: where the settings are kept, or why they are not
    Game.G.kept = Keep.lines()
    -- The save slots, three of them, between the title and ready: this file
    -- alone sets it, so the page goes from its title to ready as it always did.
    Game.G.slots = Slots
  end
  if botLead and D.HEROES[botLead] then Game.startRun(botLead); Game.In.bot = Game.botPlayer end
end

-- If the game stops on an error, say what and where in plain letters, so it
-- can be read off the screen and passed on, and leave on Start. LÖVE's own
-- error screen waits for a keyboard's Escape, which a handheld does not have.
-- The lettering is the runtime's built-in face; nothing is written down.
local function stopped(msg)
  local trace = debug.traceback('', 3):gsub('\t', '  '):gsub('stack traceback:', 'Where:')
  local text = 'K-Crew through JC stopped on an error.\n\n' .. tostring(msg) .. '\n' .. trace
  print(text)
  if not (love.graphics and love.event and love.window and love.window.isOpen()) then return end
  if love.audio then pcall(love.audio.stop) end
  pcall(love.graphics.reset)
  local okFont, font = pcall(love.graphics.newFont, 16)
  local t0 = love.timer and love.timer.getTime() or 0
  return function()
    love.event.pump()
    -- a moment's grace, so the buttons of the fight do not dismiss it
    local late = not love.timer or love.timer.getTime() - t0 > 1.5
    for e, a, b in love.event.poll() do
      if e == 'quit' then return 1 end
      if late and ((e == 'gamepadpressed' and b == 'start') or e == 'joystickpressed'
        or (e == 'keypressed' and (a == 'return' or a == 'escape'))) then return 1 end
    end
    love.graphics.origin()
    love.graphics.clear(0, 0, 0, 1)
    love.graphics.setColor(1, 1, 1, 1)
    if okFont then love.graphics.setFont(font) end
    local w = love.graphics.getWidth()
    love.graphics.printf(text .. '\n\nPress Start to leave.', 16, 16, w - 32)
    love.graphics.present()
    if love.timer then love.timer.sleep(0.05) end
  end
end
love.errorhandler = stopped
love.errhand = stopped

function love.keypressed(key) Input.keypressed(key) end
function love.keyreleased(key) Input.keyreleased(key) end
function love.gamepadpressed(joy, button) Input.gamepadpressed(joy, button) end
function love.joystickpressed(joy, button) Input.joystickpressed(joy, button) end

-- Looking away pauses a fight, as it does on the web.
function love.focus(on)
  if on then return end
  Input.clear()
  local G = Game.G
  -- the title's own play is nobody's fight: looking away leaves it be
  if G.mode == 'play' and not G.paused and not G.demo then Game.setPause(true) end
end

function love.update(dt)
  -- Turbo is the same steps, more of them to the second.
  acc = acc + math.min(0.1, dt) * D.RATES[Game.G.speed + 1]
  if fast then acc = STEP * fast end
  local n = 0
  while acc >= STEP and n < (fast or 5) do
    Game.In.poll(); Game.update()
    acc = acc - STEP; n = n + 1; steps = steps + 1
  end
  -- A screen too slow for five steps a frame plays slower, and owes nothing: what
  -- the cap left is dropped, so a frame rate that recovers is not run fast to catch up.
  if acc >= STEP then acc = 0 end
  -- Start and Select held for a third of a second: leave.
  if quitHeld > 20 then Game.keepSlot(); love.event.quit() end
  if botLead and (Game.G.mode == 'ready' or (Game.G.mode == 'end' and Game.G.endT > 80)) and steps > 600 then
    print(string.format('left in %s after %d steps, %d knockouts, %d continues, at most %d draw calls a frame', Game.G.mode, steps, Game.G.kos, Game.G.continues, calls))
    love.event.quit()
  end
end

function love.draw()
  love.graphics.setCanvas(canvas)
  love.graphics.clear(0, 0, 0, 1)
  Draw.render()
  love.graphics.setCanvas()
  love.graphics.clear(0, 0, 0, 1)
  local w, h = love.graphics.getDimensions()
  local s = math.max(1, math.floor(math.min(w / D.W, h / D.H)))
  love.graphics.draw(canvas, math.floor((w - D.W * s) / 2), math.floor((h - D.H * s) / 2), 0, s, s)
  if botLead then calls = math.max(calls, love.graphics.getStats().drawcalls) end
  if shots and steps >= shotN * 240 then
    shotN = shotN + 1
    love.graphics.captureScreenshot(string.format('shot-%03d.png', shotN))
  end
end
