-- The handheld's buttons, pressed by controllers that are not there: a pad
-- the system has a map for, one it has none for, and the keys the console's
-- mapper types, under every layout, every button alone and all at once, with
-- every hat and stick. Nothing may raise an error, each letter must do what
-- its layout says by whichever road it comes, and a press that comes by two
-- roads must be one press. Run by test/parity.sh under LuaJIT, with no LÖVE.
-- It is not in the .love.
local sticks = {}
love = { joystick = { getJoysticks = function() return sticks end } }
local D = require('baked')
local Game = require('game')
local Input = require('input')
local G, In = Game.G, Game.In
local checks = 0
local function check(ok, what) checks = checks + 1; if not ok then error(what, 2) end end

local function mapped(down, axes)
  axes = axes or {}
  return {
    isGamepad = function() return true end,
    isGamepadDown = function(_, b) return down[b] or false end,
    getGamepadAxis = function(_, a) return axes[a] or 0 end,
  }
end
local function unmapped(down, hat, axes)
  axes = axes or {}
  return {
    isGamepad = function() return false end,
    getButtonCount = function() return 20 end,
    isDown = function(_, b) return down[b] or false end,
    getHatCount = function() return hat and 1 or 0 end,
    getHat = function() return hat end,
    getAxisCount = function() return #axes end,
    getAxis = function(_, i) return axes[i] end,
  }
end
-- What the layout says a letter does, read from the sources' own table.
local NAME = { hit = 'a', jump = 'b', special = 's', dash = 'd' }
local function says(layout, letter)
  for act, k in pairs(NAME) do if D.LAYOUTS[layout].pad[act]:find(letter:upper(), 1, true) then return k end end
end
local function only(held, k)
  for name, on in pairs(held) do if on and name ~= k then return false end end
  return held[k] == true
end
local function none(held) return next(held) == nil end
local function fresh() sticks = {}; Input.clear(); Input.read() end

local EVERY = { 'a', 'b', 'x', 'y', 'back', 'guide', 'start', 'leftstick', 'rightstick', 'leftshoulder', 'rightshoulder',
  'dpup', 'dpdown', 'dpleft', 'dpright', 'misc1', 'paddle1', 'paddle2', 'paddle3', 'paddle4', 'touchpad' }
local RAW = { 'b', 'a', 'x', 'y' }
-- The key the console's mapper types for each face button.
local TYPED = { a = 'z', b = 'lshift', x = 'space', y = 'b' }

-- the first layout is the one he asked for: Y hits, B jumps, X is the special, A dashes
check(says(1, 'y') == 'a' and says(1, 'b') == 'b' and says(1, 'x') == 's' and says(1, 'a') == 'd', 'the first layout')

for layout = 1, #D.LAYOUTS do
  G.buttons = layout - 1
  local name = D.LAYOUTS[layout].name
  for _, letter in ipairs({ 'a', 'b', 'x', 'y' }) do
    local want = says(layout, letter)
    check(want ~= nil, name .. ': ' .. letter .. ' has no job')
    -- a pad with a map: the letter held
    fresh(); sticks = { mapped({ [letter] = true }) }
    local held, quit = Input.read()
    check(only(held, want) and not quit, name .. ': ' .. letter .. ' held')
    -- pressed and let go before anything looked: it still counts, once
    fresh(); sticks = { mapped({}) }
    Input.gamepadpressed(sticks[1], letter)
    check(only((Input.read()), want), name .. ': ' .. letter .. ' pressed')
    check(none((Input.read())), name .. ': ' .. letter .. ' pressed came twice')
    -- the key the console types for that button does the same thing
    fresh(); Input.keypressed(TYPED[letter])
    check(only((Input.read()), want), name .. ': the key for ' .. letter)
    Input.keyreleased(TYPED[letter])
    check(none((Input.read())), name .. ': the key for ' .. letter .. ' stayed down')
    -- the console's two roads at once, the pad a step behind the key: one press
    fresh(); sticks = { mapped({}) }
    In.read = function() return (Input.read()) end
    In.prev = {}; In.q = {}
    Input.keypressed(TYPED[letter]); In.poll()
    check(In.hit[want] == true, name .. ': ' .. letter .. ' by its key did not press')
    sticks = { mapped({ [letter] = true }) }
    Input.gamepadpressed(sticks[1], letter); In.poll()
    check(In.hit[want] == false and In.held[want] == true, name .. ': ' .. letter .. ' by both roads pressed twice')
    Input.keyreleased(TYPED[letter]); sticks = { mapped({}) }; In.poll()
    check(In.held[want] == false, name .. ': ' .. letter .. ' stayed held')
    In.read = nil
  end
  -- the buttons no layout moves, by the pad and by the console's keys
  for button, k in pairs({ leftshoulder = 's', rightshoulder = 's', start = 'start', dpup = 'up', dpdown = 'down', dpleft = 'left', dpright = 'right' }) do
    fresh(); sticks = { mapped({ [button] = true }) }
    check(only((Input.read()), k), button .. ' held')
  end
  for key, k in pairs({ l = 's', r = 's', ['return'] = 'start', w = 'up', s = 'down', a = 'left', d = 'right', up = 'up', down = 'down', left = 'left', right = 'right' }) do
    fresh(); Input.keypressed(key)
    check(only((Input.read()), k), 'the key ' .. key)
    Input.keyreleased(key)
  end
  -- the console's other two shoulders type x and y, which have no job
  for _, key in ipairs({ 'x', 'y', 'c', 'j', 'k', 'q', 'f1', 'volumeup', 'unknown' }) do
    fresh(); Input.keypressed(key)
    check(none((Input.read())), 'the key ' .. key .. ' did something')
    Input.keyreleased(key)
  end
  -- Select answers when it is let go, once, by either road
  for _, road in ipairs({ 'pad', 'key' }) do
    fresh()
    if road == 'pad' then sticks = { mapped({ back = true }) } else Input.keypressed('escape') end
    check(none((Input.read())) and none((Input.read())), 'Select answered while it was held, by the ' .. road)
    if road == 'pad' then sticks = { mapped({}) } else Input.keyreleased('escape') end
    check(only((Input.read()), 'mute'), 'Select let go did not turn the sound over, by the ' .. road)
    check(none((Input.read())), 'Select answered twice, by the ' .. road)
  end
  -- Start alone does not leave; Start with Select does, and the sound is left as it was
  fresh(); sticks = { mapped({ start = true }) }
  check(select(2, Input.read()) == false, 'Start alone does not leave')
  sticks = { mapped({ back = true }) }; Input.read()
  sticks = { mapped({ start = true, back = true }) }
  local held, quit = Input.read()
  check(quit == true and not held.mute, 'Start with Select leaves')
  sticks = { mapped({ start = true }) }
  check(not (Input.read()).mute, 'Select let go on the way out turned the sound over')
  sticks = { mapped({}) }
  check(none((Input.read())), 'leaving left something held')
  fresh(); Input.keypressed('return'); Input.keypressed('escape')
  check(select(2, Input.read()) == true, 'Start with Select leaves, by the console\'s keys')
  Input.keyreleased('return'); Input.keyreleased('escape')

  -- every button the system could name, alone and all together, and both ends of both sticks
  local all = {}
  for _, button in ipairs(EVERY) do
    all[button] = true
    sticks = { mapped({ [button] = true }) }
    Input.read(); Input.gamepadpressed(sticks[1], button)
  end
  fresh()
  for _, ax in ipairs({ -1, -0.5, 0, 0.5, 1 }) do for _, ay in ipairs({ -1, 0, 1 }) do
    sticks = { mapped(all, { leftx = ax, lefty = ay, rightx = ay, righty = ax, triggerleft = 1, triggerright = 1 }) }
    local h, q = Input.read()
    check(q == true and h.a and h.b and h.s and h.d and h.start and not h.mute, 'every button at once')
  end end

  -- a pad with no map: its first four buttons as the letters, the next two the shoulders, any other Start
  for b = 1, 20 do
    local want = RAW[b] and says(layout, RAW[b]) or (b <= 6 and 's' or 'start')
    fresh(); sticks = { unmapped({ [b] = true }) }
    check(only((Input.read()), want), name .. ': unmapped button ' .. b .. ' held')
    fresh(); sticks = { unmapped({}) }
    Input.joystickpressed(sticks[1], b)
    check(only((Input.read()), want), name .. ': unmapped button ' .. b .. ' pressed')
  end
  local everyRaw = {}
  for b = 1, 20 do everyRaw[b] = true end
  for _, hat in ipairs({ 'c', 'u', 'd', 'l', 'r', 'lu', 'ld', 'ru', 'rd' }) do
    for _, axes in ipairs({ {}, { 1 }, { -1, 1 }, { 1, -1, 0.3, 0.3, -1, -1 } }) do
      sticks = { unmapped(everyRaw, hat, axes), unmapped({}, nil, axes), mapped({}) }
      Input.read()
    end
  end
  fresh(); sticks = { unmapped({}, 'lu', {}) }
  local hatHeld = Input.read()
  check(hatHeld.left and hatHeld.up and not hatHeld.right and not hatHeld.down, 'the hat')
  -- a mapped pad's presses do not come as an unmapped one's too
  fresh()
  Input.joystickpressed(mapped({}), 1)
  check(none((Input.read())), 'a mapped pad pressed as an unmapped one')

  -- the keyboard: every key it could send, held twice, let go three times
  fresh()
  for _, key in ipairs({ 'z', 'x', 'c', 'b', 'l', 'r', 'y', 'w', 'a', 's', 'd', 'lshift', 'rshift', 'space', 'return', 'kpenter', 'p', 'escape', 'm', 'left', 'right', 'up', 'down', 'q', 'f1', 'volumeup', 'unknown' }) do
    Input.keypressed(key); Input.keypressed(key); Input.read()
    Input.keyreleased(key); Input.keyreleased(key); Input.keyreleased(key)
  end
  Input.read()
  check(none((Input.read())), 'a key stayed down')
  Input.keypressed('z'); Input.clear()
  check(none((Input.read())), 'clear left a key down')
end

-- and the rules take whatever comes: every button down at once, through a pause and out again
G.buttons = 0
Game.startRun('ndg')
local all = {}
for _, button in ipairs(EVERY) do all[button] = true end
In.read = function() local held = Input.read(); return held end
for n = 1, 4000 do
  sticks = (n % 7 < 3) and { mapped(all, { leftx = (n % 3) - 1, lefty = (n % 5) / 2 - 1 }) } or { mapped({}) }
  In.poll(); Game.update()
end
print(string.format('pads: %d checks under %d layouts, and nothing raised an error', checks, #D.LAYOUTS))
