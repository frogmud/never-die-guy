-- Buttons: the handheld's pad, a plugged-in controller and a keyboard all
-- press the same ten names the rules read.
--
-- A face button is named by the letter printed on it, and which letter does
-- what is the layout chosen in Settings (LAYOUTS, from the web game's
-- sources). Under the first, the creator's own, Y hits, B jumps, X is the
-- special and A dashes. Either shoulder is always the special, Start pauses,
-- Select turns the sound off and on, and Start and Select held together
-- leave the game.
--
-- On the console a press arrives by two roads. The firmware runs the pad
-- through a key mapper, which types a key for every button (KEYS below is the
-- file it keeps for a LÖVE game, read off the card on December 4, 2026), and
-- it hands LÖVE the pad itself as well. So a key is read as the button it
-- stands for and never has a job of its own; everything that is down by
-- either road is gathered into one set of buttons, and only then does the
-- layout say what each one does. A press that comes by both is one press,
-- even when one road is a frame behind the other.
local D = require('baked')
local Game = require('game')
local G = Game.G

local M = { last = nil }

-- The keys the console's mapper sends, as the buttons they stand for: the
-- four face buttons, the first two shoulders (L), the d-pad (w, s, a, d), the
-- left stick (the arrows), Start and Select. Its other two shoulders arrive
-- as x and y and have no job here. A desk keyboard gets the same keys, and
-- four of its own that take none of the console's: the other shift, the
-- keypad's Enter and P for Start, M for Select.
local KEYS = {
  z = 'A', lshift = 'B', rshift = 'B', space = 'X', b = 'Y', l = 'L', r = 'L',
  w = 'up', s = 'down', a = 'left', d = 'right', up = 'up', down = 'down', left = 'left', right = 'right',
  ['return'] = 'start', kpenter = 'start', p = 'start', escape = 'select', m = 'select',
}
local PAD = {
  a = 'A', b = 'B', x = 'X', y = 'Y', leftshoulder = 'L', rightshoulder = 'L',
  dpleft = 'left', dpright = 'right', dpup = 'up', dpdown = 'down', start = 'start', back = 'select',
}
-- A pad the system has no map for: the order these handhelds' drivers use,
-- as the letters printed there. The two after them are shoulders, and any
-- other is taken for Start.
local RAW = { 'B', 'A', 'X', 'Y' }
local function rawOf(b) return RAW[b] or (b <= 6 and 'L' or 'start') end

-- For each layout, what a letter does. A shoulder is the special under all.
local ACTS = { { 'hit', 'a' }, { 'jump', 'b' }, { 'special', 's' }, { 'dash', 'd' } }
local FACE = {}
for i = 1, #D.LAYOUTS do
  local face = { L = 's' }
  for _, act in ipairs(ACTS) do
    for ch in D.LAYOUTS[i].pad[act[1]]:gmatch('.') do face[ch] = act[2] end
  end
  FACE[i] = face
end
local WAYS = { 'left', 'right', 'up', 'down', 'start' }

-- The keys that are down, the buttons that went down since the last look (so
-- one let go again before the look still counts), and Select's hold.
local keysDown, arrived = {}, {}
local selectWas, spent = false, false

function M.keypressed(key)
  M.last = 'key ' .. tostring(key)
  if KEYS[key] then keysDown[key] = true; arrived[KEYS[key]] = true end
end
function M.keyreleased(key) keysDown[key] = nil end
function M.gamepadpressed(_, button)
  M.last = 'pad ' .. tostring(button)
  if PAD[button] then arrived[PAD[button]] = true end
end
function M.joystickpressed(joy, button)
  if joy:isGamepad() then return end
  M.last = 'button ' .. tostring(button)
  arrived[rawOf(button)] = true
end
function M.clear() keysDown, arrived, selectWas, spent = {}, {}, false, false end

local function way(down, x, y)
  if x < -0.4 then down.left = true elseif x > 0.4 then down.right = true end
  if y < -0.4 then down.up = true elseif y > 0.4 then down.down = true end
end

-- Every button that is down right now, whichever road it came by.
local function gather()
  local down = arrived
  arrived = {}
  for key in pairs(keysDown) do down[KEYS[key]] = true end
  if not love.joystick then return down end
  local sticks = love.joystick.getJoysticks()
  for i = 1, #sticks do
    local joy = sticks[i]
    if joy:isGamepad() then
      for button, name in pairs(PAD) do if joy:isGamepadDown(button) then down[name] = true end end
      way(down, joy:getGamepadAxis('leftx'), joy:getGamepadAxis('lefty'))
    else
      for b = 1, joy:getButtonCount() do if joy:isDown(b) then down[rawOf(b)] = true end end
      if joy:getHatCount() > 0 then
        local hat = joy:getHat(1)
        if hat:find('l') then down.left = true end
        if hat:find('r') then down.right = true end
        if hat:find('u') then down.up = true end
        if hat:find('d') then down.down = true end
      end
      if joy:getAxisCount() >= 2 then way(down, joy:getAxis(1), joy:getAxis(2)) end
    end
  end
  return down
end

-- What is held right now, by the names the rules read, and whether Start and
-- Select are held together. Select answers when it is let go, so holding it
-- with Start to leave never turns the sound over on the way out.
function M.read()
  local down = gather()
  local held = {}
  for i = 1, #WAYS do if down[WAYS[i]] then held[WAYS[i]] = true end end
  for letter, name in pairs(FACE[G.buttons + 1]) do if down[letter] then held[name] = true end end
  local quit = (down.start and down.select) and true or false
  if quit then spent = true end
  if selectWas and not down.select and not spent then held.mute = true end
  if not down.select and not down.start then spent = false end
  selectWas = down.select and true or false
  return held, quit
end

return M
