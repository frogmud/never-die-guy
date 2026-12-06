-- The monkey at the buttons, in Lua: headless.mjs's `monkey`, call for call.
-- From a seed it holds a random way and a random handful of buttons for a few
-- steps, then others, and now and then presses Start or Select. With `twitch`
-- it is the stand-in instead, taken by fits of the monkey. Used by
-- test/parity.lua, test/draws.lua and test/mash.lua. It is not in the .love.
local floor = math.floor
local M = {}

function M.monkey(Game, seed, twitch)
  local rnd = require('rng')(seed)
  local held, due, n, fit = {}, 0, 0, 0
  return function()
    n = n + 1
    if twitch then
      if fit > 0 then fit = fit - 1
      elseif rnd() < 0.006 then fit = 20 + floor(rnd() * 50) end
      if fit == 0 then return Game.botPlayer() end
    end
    if n >= due then
      local dx = floor(rnd() * 3) - 1
      local dy = floor(rnd() * 3) - 1
      local a = rnd() < 0.5
      local b = rnd() < 0.2
      local s = rnd() < 0.12
      local d = rnd() < 0.15
      held = { left = dx < 0, right = dx > 0, up = dy < 0, down = dy > 0, a = a, b = b, s = s, d = d }
      due = n + 1 + floor(rnd() * 12)
    end
    local o = {}
    for k, v in pairs(held) do o[k] = v end
    if not twitch then
      if rnd() < 0.0008 then o.start = true end
      if rnd() < 0.0005 then o.mute = true end
    end
    return o
  end
end

-- One line of the state, the same from either language.
-- The die with a chipped corner, as one word: its state, which of its two dice it is on and the hits it has left, or `-`.
function M.chipLine(G)
  for i = 1, #G.foes do local f = G.foes[i]; if f.chip then return f.st .. ':' .. f.shot .. ':' .. f.pips end end
  return '-'
end

-- A place for the slots that is this visit's memory alone, and the slots as one
-- word: see slotStore and shelfLine in headless.mjs.
function M.slotStore(files)
  local st = { files = {}, asides = {}, writes = 0 }
  for n, text in pairs(files or {}) do st.files[n] = text end
  function st.read(n) return st.files[n] end
  function st.write(n, text) st.files[n] = text; st.writes = st.writes + 1; return true end
  function st.erase(n) st.files[n] = nil; return true end
  function st.aside(n)
    if not st.files[n] then return false end
    st.asides[#st.asides + 1] = st.files[n]; st.files[n] = nil
    return true
  end
  function st.sum()
    local t = 0
    for n = 0, 3 do
      local f = st.files[n]
      if not f then t = (t * 31 + 7) % 1000003
      else for i = 1, #f do t = (t * 31 + f:byte(i)) % 1000003 end end
    end
    return t .. ':' .. #st.asides .. ':' .. st.writes
  end
  return st
end
function M.shelfLine(Game)
  local G = Game.G
  local s, o = G.slot, G.naming
  local r = s and s.run
  local door = '-'
  if G.door ~= nil then door = G.door and '1' or '0' end
  return string.format('%d %d %d %s %s %d %d %s %d %d %s %s %s', G.slotAt, G.erasing and 1 or 0, G.ask and G.ask.at or -1,
    o and (o.at .. '.' .. table.concat(o.letters, '.')) or '-',
    s and string.format('%d.%s.%d', s.n, s.initials, s.played) or '-', G.listAt, G.drill, G.slots and G.slots.sum and G.slots.sum() or '-',
    -- the run's keeping: the expenses, the Turbo claim, the door's word, the banked bills, the kept run
    G.spent, G.turbo and 1 or 0, door, s and tostring(s.bills) or '-',
    r and string.format('%s.%d.%d.%d.%d.%d.%d', r.lead, r.stage, r.gross, r.spent, r.health, r.chambers, r.turbo) or '-')
end
-- The records board, word for word as boardLine in headless.mjs has it.
function M.boardLine(Game)
  local G = Game.G
  local board = '-'
  if G.board == 'damaged' then board = 'x' elseif G.board then board = tostring(#G.board.lines) end
  return string.format('%d %d %d %d %s', G.boardAt, G.show and G.show.t or -1, G.turns, G.placed, board)
end

function M.stateLine(Game, n)
  local G = Game.G
  local p = G.p
  local function r(v) return floor(v * 1000 + 0.5) end
  local fx, fy, pips = 0, 0, 0
  local held, box, lies = 0, 0, 0
  for i = 1, #G.items do lies = lies + G.items[i].y end
  for i = 1, #G.foes do local f = G.foes[i]; fx = fx + f.x; fy = fy + f.y; pips = pips + (f.boss and f.hp or f.pips); held = held + (f.holds or 0); if f.crate then box = f.up and 2 or 1 end end
  -- the paint: whether it is on, what is in the air and where, what is on the floor and where
  local air, lain = 0, 0
  for i = 1, #G.drops do local d = G.drops[i]; air = air + (d.x + d.y + d.z) end
  for i = 1, #G.stains do local s = G.stains[i]; lain = lain + (s.x + s.y * 3 + s.len) end
  -- the round of 4-5-6: how far its count has got, and how long its payout has been up
  -- the machine: whether its one thing is sold, and the frames a hit on it still shows
  -- the last heavy blow, as the bus's passengers are shown it: where, and the step they look until
  -- and the avenue's poster: how far off its wall, and the step its rest ends
  local c = G.cart
  return string.format('%d %s %s %d %d %d %d %d %d %d %s %d %d %d %d %d %d %d %d %d %d %d %d %d %s %d %d %d %d %d %d %d %d %d %d %d %d %s %d %d %d %d %s %d %d %d %d %d %d %d %s %d %d %d %d %d %s', n, G.mode, G.lead, G.stage, G.wave,
    r(G.cam), r(p.x), r(p.y), r(p.z), p.hp, p.st, p.chambers, G.bills, G.kos,
    #G.foes, r(fx), r(fy), pips, #G.items, #G.shots, #G.fx, G.continues, G.frames,
    G.paused and 1 or 0, G.menu, G.at, G.speed, G.buttons, G.gore and 1 or 0, #G.drops, r(air), #G.stains, lain,
    G.round, G.payout and G.payout.t or -1,
    G.bought and 1 or 0, G.machine and G.machine.flash or 0,
    -- Stitch-Up Girl's head: where the look is, how far along, and whether the run has had it
    G.head and G.head.st or '-', G.head and G.head.t or 0, G.parted and 1 or 0,
    G.blow and r(G.blow.x) + G.blow.ends or 0, G.peel * 100000 + G.peelRest,
    -- the service lift: how far along it is, and for how many steps
    G.lift and G.lift.st or '-', G.lift and G.lift.t or 0,
    -- the practice room: ready's chosen row and whether the outing is a practice, then the cart's place, speed, wheels, and how many it has hit this pass
    G.readyAt, G.practice and 1 or 0, c and r(c.x) or 0, c and r(c.v) or 0, c and c.turn or 0, c and #c.hit or 0,
    -- the die with a chipped corner: how far along its throw it is, and whether the run has had it
    M.chipLine(G), G.chipPaid and 1 or 0,
    -- the taker: what is under its arm
    held,
    -- the die under a crate: none or broken, flat on the floor, or up on its feet
    box,
    -- the wind on the bridge: how far along its gust is, and where every thing on the floor lies up and down it
    G.gust and G.gust.t or -1, r(lies),
    -- the slots: the screen's rows, the open slot and what the store holds
    M.shelfLine(Game) .. ' ' .. M.boardLine(Game))
end

return M
