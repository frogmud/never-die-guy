-- The Lua rules, played by the same stand-in and written down the same way
-- as test/trace.mjs. Run by test/parity.sh under LuaJIT, with no LÖVE.
local D = require('baked')
local Game = require('game')
local G = Game.G
local floor = math.floor
local function r(v) return floor(v * 1000 + 0.5) end

-- With `heard` first, the play is written down by ear and nothing else is: a
-- line for every sound and tune the rules ask for, with the step it was asked
-- on, counted by the times the buttons were read. See test/trace.mjs.
local heard = arg[1] == 'heard'
if heard then
  table.remove(arg, 1)
  local now, poll, say = 0, Game.In.poll, print
  Game.In.poll = function() now = now + 1; poll() end
  Game.Sfx.play = function(name) say(now .. ' ' .. name) end
  Game.Sfx.music = function(name) say(now .. ' tune ' .. (name or 'off')) end
  -- the sound test's walk hears the room going down and up too
  if arg[1] == 'sound' then Game.Sfx.hush = function(on) say(now .. ' hush ' .. (on and 'on' or 'off')) end end
  print = function() end
end
local lead = arg[1] or 'ndg'

-- The monkey, as itself or as fits of the stand-in: see test/trace.mjs.
if lead == 'mash' or lead == 'twitch' then
  package.path = arg[0]:match('^(.*)/') .. '/?.lua;' .. package.path
  local Monkey = require('monkey')
  local who, seed, steps = arg[2] or 'ndg', tonumber(arg[3]) or 1, tonumber(arg[4]) or 20000
  G.onClose = function() end
  -- the slots and the practice room too; with `room` last, the monkey starts in the room
  G.rooms = true
  G.slots = Monkey.slotStore()
  G.practice = arg[5] == 'room'
  G.gore = true
  Game.startRun(who)
  Game.In.bot = Monkey.monkey(Game, seed, lead == 'twitch')
  for n = 1, steps do
    Game.In.poll(); Game.update()
    if n % 20 == 0 or n == steps then print(Monkey.stateLine(Game, n)) end
  end
  return
end

-- A Tosser's die, punched back, left alone, and swung at too soon: see test/trace.mjs.
if lead == 'punch' then
  local who = arg[2] or 'ndg'
  local a = require('baked').HEROES[who].combo[1]
  Game.startRun(who); G.mode = 'play'
  local p = G.p
  p.x = G.cam + 100
  Game.spawnFoe(Game.parseFoes('t3')[1], 0)
  local f = G.foes[1]
  f.x = p.x + 92; f.y = p.y; f.cool = 0; f.side = 1
  local PLAN = { 'timed', 'none', 'soon' }
  local throws, die, pressed = 0, nil, false
  for n = 1, 3000 do
    local coming = nil
    for i = 1, #G.shots do local s = G.shots[i]; if not coming and s.kind == 'die' and not s.hero then coming = s end end
    if coming and coming ~= die then die = coming; throws = throws + 1; pressed = false end
    if throws > #PLAN then break end
    if coming and not pressed then
      local way, ahead, v = PLAN[throws], (die.x - p.x) * p.dir, math.abs(die.vx)
      if (way == 'timed' and ahead <= a.x1 + 4 + (a.pre + 1) * v) or (way == 'soon' and ahead <= a.x1 + 4 + (a.pre + a.act + 2) * v + 2) then Game.In.press('a'); pressed = true end
    end
    Game.In.poll(); Game.update()
    local out = { n, throws, p.st, p.t, p.hp, r(p.x), G.stop, f.st, f.pips, r(f.x), G.kos, #G.fx }
    for i = 1, #G.shots do
      local s = G.shots[i]
      out[#out + 1] = string.format('%s:%d:%d:%d:%d:%d', s.kind, s.hero and 1 or 0, r(s.x), r(s.vx), s.dmg, s.life)
    end
    print(table.concat(out, ' '))
  end
  return
end

-- The one exchange, walked both ways: see test/trace.mjs.
if lead == 'talk' then
  local Draw = require('draw')
  local TALK, cut = require('baked').TALK, arg[2] == 'cut'
  Game.startRun('keith'); Game.startStage(TALK.stage)
  G.mode = 'play'; G.wave = TALK.wave; G.cam = require('baked').STAGES[TALK.stage + 1].waves[TALK.wave].lock
  G.p.x = cut and TALK.mark + 120 or TALK.mark - 80; G.kev.x = G.p.x - 17
  local n, held = 0, {}
  Game.In.bot = function() return held end
  local function step()
    G.p.hp = G.p.maxHp
    Game.In.poll(); Game.update(); n = n + 1
    local o, cam = G.owed, floor(G.cam + 0.5)
    local out = { n, G.wave, G.locked and 1 or 0, G.asked and 1 or 0, o and (o.t .. '/' .. (o.cut and 1 or 0)) or '-', Game.liveFoes(), #G.fx }
    for i = 1, #G.fx do
      local f = G.fx[i]
      if f.kind == 'said' then
        local x, y = Draw.saidAt(f, cam)
        out[#out + 1] = string.format('%s:%d:%d:%d,%d:%s', f.over, f.t, f.hold, x, y, table.concat(f.lines, '|'))
      end
    end
    print(table.concat(out, ' '))
  end
  local function talking()
    if G.owed then return true end
    for i = 1, #G.fx do if G.fx[i].kind == 'said' then return true end end
    return false
  end
  if cut then
    while not G.locked and n < 600 do held = { right = true, d = n % 30 == 0 }; step() end
    Game.In.bot = Game.botPlayer
    while G.wave == TALK.wave and n < 6000 do step() end
  else
    while not G.asked and n < 600 do held = { right = true }; step() end
    held = {}
    while talking() and n < 1200 do step() end
    Game.In.bot = Game.botPlayer
  end
  for _ = 1, 300 do step() end
  return
end

-- The bridge's round of 4-5-6, put out in the order given: see test/trace.mjs.
if lead == 'round' then
  local who, order = arg[2] or 'ndg', arg[3] or '456'
  Game.startRun(who); Game.startStage(3); G.mode = 'play'
  for i = 1, #G.waves do if G.waves[i].round then G.wave = i - 1 end end
  G.cam = G.waves[G.wave + 1].lock; G.p.x = G.cam + 100
  local n = 0
  local function step()
    G.p.hp = G.p.maxHp; Game.In.poll(); Game.update(); n = n + 1
    if n % 2 == 1 then return end
    local fx, pips = 0, 0
    for i = 1, #G.foes do fx = fx + G.foes[i].x; pips = pips + G.foes[i].pips end
    print(string.format('%d %d %d %d %d %d %d %d %d %s %d', n, G.wave, G.round, G.payout and G.payout.t or -1, G.bills, #G.items, #G.foes, r(fx), pips, G.p.st, r(G.p.x)))
  end
  local function find(face)
    for i = 1, #G.foes do local o = G.foes[i]; if o.face == face and Game.hittable(o) then return o end end
    return nil
  end
  for ch in order:gmatch('%d') do
    local face, f = tonumber(ch), nil
    for _ = 1, 600 do f = find(face); if f then break end; step() end
    if not f then error('no ' .. face .. ' came on') end
    f.pips = 0; f.st = 'fall'; f.vz = 3.5; f.vx = 0
    for _ = 1, 200 do if f.st == 'ko' then break end; step() end
  end
  Game.In.bot = Game.botPlayer
  for _ = 1, 400 do step() end
  return
end

-- The machine, by a script: see test/trace.mjs.
if lead == 'machine' then
  Game.startRun(arg[2] or 'ndg'); Game.startStage(D.MACHINE.stage); G.mode = 'play'
  local m, p = G.machine, G.p
  local function home() p.x = m.x - 18; p.y = m.y + 2; p.z = 0; p.dir = 1; p.st = 'free'; p.inv = 0; p.hp = p.maxHp - 50; p.lag = p.hp end
  G.wave = m.after - 1; G.cam = G.waves[G.wave + 1].lock - 1; G.bills = 20; home()
  local n, hits = 0, 0
  local function step() local was = m.flash; Game.In.poll(); Game.update(); n = n + 1; if m.flash > was then hits = hits + 1 end end
  for tok in (arg[3] or ''):gmatch('%S+') do
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    elseif tok:sub(1, 1) == '$' then G.bills = tonumber(tok:sub(2))
    elseif tok == 'quiet' then G.foes = {}; G.queue = {}; G.shots = {}; G.items = {}; step(); home()
    else Game.In.press(tok); step() end
    print(string.format('%d %s %s %d %d %d %d %d %d %s %d %d %d', n, tok, G.mode, G.wave, G.locked and 1 or 0, G.bills, G.bought and 1 or 0, #G.items, p.hp, p.st, p.chambers, G.frames, hits))
  end
  return
end

-- The practice room's cart, by a script: see test/trace.mjs.
if lead == 'cart' then
  local CART = D.CART
  G.practice = true; Game.startRun(arg[2] or 'ndg'); G.mode = 'play'
  G.queue = {}; G.spawnT = 1e9
  local p, c = G.p, G.cart
  local function stand(x, y) p.x = x; p.y = y; p.z = 0; p.vx = 0; p.vy = 0; p.dir = c.x >= x and 1 or -1; p.st = 'free'; p.t = 0; p.atk = nil; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0 end
  local n, held = 0, {}
  Game.In.bot = function() return held end
  local function step() Game.In.poll(); Game.update(); n = n + 1 end
  for tok in (arg[3] or ''):gmatch('%S+') do
    local what, a, b = tok:match('^(%a+):(-?%d+):?(%w*)$')
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    elseif what == 'mash' then for i = 0, tonumber(a) - 1 do if i % 4 == 0 then Game.In.press('a') end; step() end
    elseif what == 'right' or what == 'left' then
      held = { [what] = true }
      for _ = 1, tonumber(a) do step() end
      held = {}
    elseif what == 'at' then stand(tonumber(a), tonumber(b))
    elseif what == 'cart' then c.x = tonumber(a); c.v = 0; c.hit = {}; c.rest = CART.tick * CART.last
    elseif what == 'roll' then c.v = tonumber(a) / 10; c.hit = {}
    elseif what == 'die' then
      Game.spawnFoe(Game.parseFoes('r3')[1], 0)
      local f = G.foes[#G.foes]
      f.x = tonumber(a); f.y = c.y; f.cool = b == 'wait' and 999 or 0; f.oy = 0; f.side = f.x >= p.x and 1 or -1
    elseif tok == 'quiet' then G.foes = {}; G.queue = {}; G.shots = {}; G.spawnT = 1e9
    else Game.In.press(tok); step() end
    local hit, dice = {}, {}
    for i = 1, #c.hit do hit[i] = tostring(c.hit[i]) end
    for i = 1, #G.foes do local f = G.foes[i]; dice[i] = string.format('%s:%d:%d:%d', f.st, f.pips, r(f.x), f.dir) end
    print(string.format('%d %s %s %s %d %d %d %d %d %d %d %d %d %d %d %s %s %d %d %d %d', n, tok, G.mode, p.st, r(p.x), r(p.y), p.hp, p.dir, p.chambers, G.stop, r(c.x), r(c.v), c.turn, c.rest, c.flash,
      #hit > 0 and table.concat(hit, ',') or '-', #dice > 0 and table.concat(dice, ',') or '-', G.kos, G.bills, #G.items, #G.shots))
  end
  return
end

-- The taker, by a script: see test/trace.mjs.
if lead == 'taker' then
  Game.startRun(arg[2] or 'ndg')
  local p = G.p
  local function stand(x, y, dir) p.x = x; p.y = y; p.z = 0; p.vx = 0; p.vy = 0; p.dir = dir or 1; p.st = 'free'; p.t = 0; p.atk = nil; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0 end
  local who = nil
  local function taker()
    if not who then for i = 1, #G.foes do if not who and G.foes[i].taker then who = G.foes[i] end end end
    if not who or who.gone then return nil end
    for i = 1, #G.foes do if G.foes[i] == who then return who end end
    return nil
  end
  local stage, wave = 0, 1
  for i = 1, #D.STAGES do
    for k, w in ipairs(D.STAGES[i].waves) do if (w.foes or ''):find('$', 1, true) then stage = i - 1; wave = k end end
  end
  local n, held, tok = 0, {}, ''
  local function hands() return held end
  local function open()
    Game.startStage(stage); G.mode = 'play'; G.props = {}; G.wave = wave - 1; G.cam = G.waves[wave].lock; who = nil
    stand(G.cam + 41, 190)
    Game.In.poll(); Game.update()
    local q = {}
    for i = 1, #G.queue do if G.queue[i].taker then q[#q + 1] = G.queue[i] end end
    G.queue = q
  end
  open()
  Game.In.bot = hands
  local function step()
    Game.In.poll(); Game.update(); n = n + 1
    local f = taker()
    local items = {}
    for i = 1, #G.items do local it = G.items[i]; if not it.gone then items[#items + 1] = string.format('%s:%d:%d:%d', it.kind, r(it.x), r(it.y), it.val) end end
    print(string.format('%d %s %d %d %s %d %d %d %d %d %s %s %d %d', n, tok, G.wave, G.locked and 1 or 0, p.st, r(p.x), r(p.y), p.hp, G.bills, G.kos,
      f and string.format('%s:%d:%d:%d:%d:%d:%d', f.st, r(f.x), r(f.y), f.dir, f.holds or 0, f.taker and 1 or 0, f.pips) or '-',
      #items > 0 and table.concat(items, ',') or '-', #G.foes, #G.queue))
  end
  for word in (arg[3] or ''):gmatch('%S+') do
    tok = word
    local what, a, b = tok:match('^(%a+):(-?%d+):?(%d*)$')
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    elseif tok == 'stage' then open()
    elseif what == 'chicken' or what == 'shell' then G.items[#G.items + 1] = { kind = what, x = G.cam + tonumber(a), y = tonumber(b), z = 0, vz = 0, val = 0, t = 14, gone = false }
    elseif tok == 'takes' then
      local i = 0
      while i < 2000 and not (taker() and (taker().holds or 0) > 0) do step(); i = i + 1 end
    elseif tok == 'by' then local f = taker(); stand(f.x + f.dir * 20, f.y, -f.dir)
    elseif what == 'walk' then
      Game.In.bot = Game.botPlayer
      for _ = 1, tonumber(a) do step() end
      Game.In.bot = hands
    else Game.In.press(tok); step() end
  end
  return
end

-- The die under a crate, by a script: see test/trace.mjs.
if lead == 'crate' then
  local CRATE = D.CRATE
  Game.startRun(arg[2] or 'ndg')
  local p = G.p
  local function stand(x, y, dir) p.x = x; p.y = y; p.z = 0; p.vx = 0; p.vy = 0; p.dir = dir or 1; p.st = 'free'; p.t = 0; p.atk = nil; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0 end
  local f = nil
  local function open() Game.startStage(CRATE.stage); G.mode = 'play'; G.props = {}; G.items = {}; G.wave = 1; G.cam = CRATE.x - 150; stand(CRATE.x - 16, CRATE.y + 14); f = Game.crateDie() end
  open()
  local n, held, tok = 0, {}, ''
  local function hands() return held end
  Game.In.bot = hands
  local function there() for i = 1, #G.foes do if G.foes[i] == f then return true end end return false end
  local function alone() local q = {}; if there() then q[1] = f end; G.foes = q; G.queue = {} end
  local function step()
    Game.In.poll(); Game.update(); n = n + 1
    local words = {}
    for i = 1, #G.fx do if G.fx[i].kind == 'word' then words[#words + 1] = G.fx[i].str end end
    print(string.format('%d %s %s %d %d %d %s %d %d %d %d %d %d %s %d %d %d %s', n, tok, G.mode, G.wave, G.locked and 1 or 0, r(G.cam), p.st, r(p.x), r(p.y), p.dir, p.hp, G.bills, G.kos,
      there() and string.format('%d:%d:%d:%d:%s:%d:%d:%d:%d:%d:%d', f.crate and 1 or 0, f.woke and 1 or 0, f.up and 1 or 0, f.moving and 1 or 0, f.st, r(f.x), r(f.y), f.dir, f.pips, f.t, f.cool) or '-',
      #G.foes, #G.queue, #G.items, #words > 0 and table.concat(words, ',') or '-'))
  end
  for word in (arg[3] or ''):gmatch('%S+') do
    tok = word
    local what, a = tok:match('^(%a+):(%d+)$')
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    elseif tok == 'stage' then open()
    elseif what == 'right' or what == 'left' then
      held = { [what] = true }
      for _ = 1, tonumber(a) do step() end
      held = {}
    elseif tok == 'lock' then
      held = { right = true }
      local i = 0
      while i < 2000 and not G.locked do step(); i = i + 1 end
      held = {}
    elseif tok == 'quiet' then alone(); G.shots = {}
    elseif tok == 'by' then stand(f.x - 20, f.y, 1)
    elseif tok == 'done' then alone(); G.locked = false; G.wave = #G.waves
    elseif what == 'walk' then
      Game.In.bot = Game.botPlayer
      for _ = 1, tonumber(a) do step() end
      Game.In.bot = hands
    else Game.In.press(tok); step() end
  end
  return
end

-- The wind on the bridge, by a script: see test/trace.mjs.
if lead == 'wind' then
  Game.startRun(arg[2] or 'ndg')
  local p = G.p
  local stage, span = 0, nil
  for i = 1, #D.STAGES do if D.STAGES[i].wind and not span then stage = i - 1; span = D.STAGES[i].wind end end
  local function stand(x, y) p.x = x; p.y = y; p.z = 0; p.vx = 0; p.vy = 0; p.dir = 1; p.st = 'free'; p.t = 0; p.atk = nil; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0 end
  local function open() Game.startStage(stage); G.mode = 'play'; G.props = {}; G.items = {}; G.wave = 1; G.cam = span[1] + 4; stand(G.cam + 100, 200) end
  open()
  local n, held, tok = 0, {}, ''
  local function hands() return held end
  Game.In.bot = hands
  local function step()
    Game.In.poll(); Game.update(); n = n + 1
    local w = G.gust
    local items = {}
    for i = 1, #G.items do local it = G.items[i]; items[i] = string.format('%s:%d:%d:%d:%d', it.kind, r(it.x), r(it.y), r(it.z), it.blown and 1 or 0) end
    print(string.format('%d %s %s %d %s %d %d %d %s %d %d %s', n, tok, G.mode, r(G.cam), p.st, r(p.x), r(p.y), G.bills,
      w and string.format('%d:%d:%d', w.t, r(w.x), r(w.y)) or '-', G.gusts, G.windAt - G.t, #items > 0 and table.concat(items, ',') or '-'))
  end
  for word in (arg[3] or ''):gmatch('%S+') do
    tok = word
    local what, a, b = tok:match('^(%a+):(%d+):?(%d*)$')
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    elseif tok == 'stage' then open()
    elseif tok == 'gust' then G.windAt = G.t + 1
    elseif what == 'bill' or what == 'chicken' or what == 'shell' then G.items[#G.items + 1] = { kind = what, x = tonumber(a), y = tonumber(b), z = 0, vz = 0, val = what == 'bill' and 1 or 0, t = 14, gone = false }
    elseif what == 'air' then G.items[#G.items + 1] = { kind = 'bill', x = tonumber(a), y = tonumber(b), z = 6, vz = 2.6, val = 1, t = 0, gone = false }
    elseif what == 'at' then stand(tonumber(a), tonumber(b))
    elseif what == 'right' or what == 'left' or what == 'up' or what == 'down' then
      held = { [what] = true }
      for _ = 1, tonumber(a) do step() end
      held = {}
    elseif what == 'walk' then
      Game.In.bot = Game.botPlayer
      for _ = 1, tonumber(a) do step() end
      Game.In.bot = hands
    else Game.In.press(tok); step() end
  end
  return
end

-- The die with a chipped corner, by a script: see test/trace.mjs.
if lead == 'chip' then
  package.path = arg[0]:match('^(.*)/') .. '/?.lua;' .. package.path
  local Monkey = require('monkey')
  local CHIP = D.CHIP
  Game.startRun(arg[2] or 'ndg')
  local p = G.p
  local function stand(x, y) p.x = x; p.y = y; p.z = 0; p.vx = 0; p.vy = 0; p.dir = 1; p.st = 'free'; p.t = 0; p.atk = nil; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0 end
  local function open() Game.startStage(CHIP.stage); G.mode = 'play'; G.wave = 3; G.cam = G.waves[3].lock; G.props = {}; stand(CHIP.x - 100, CHIP.y - 30) end
  open()
  local n, held, tok = 0, {}, ''
  local function hands() return held end
  Game.In.bot = hands
  local function step()
    Game.In.poll(); Game.update(); n = n + 1
    local f = nil
    for i = 1, #G.foes do if G.foes[i].chip then f = G.foes[i] end end
    local shots, items = {}, {}
    for i = 1, #G.shots do local s = G.shots[i]; shots[i] = string.format('%d:%d:%d:%d', r(s.x), r(s.vx), s.chip or 0, s.hero and 1 or 0) end
    for i = 1, #G.items do local it = G.items[i]; items[i] = string.format('%d:%d', r(it.x), it.val) end
    print(string.format('%d %s %d %d %d %s %d %d %d %d %d %d %s %s %d %s %s %d', n, tok, G.wave, G.locked and 1 or 0, r(G.cam), p.st, r(p.x), r(p.y), r(p.z), p.hp, G.bills, G.kos, Monkey.chipLine(G),
      f and string.format('%d:%d:%d:%d:%d:%d', f.t, r(f.x), r(f.y), f.dir, f.cool, f.returned and 1 or 0) or '-', G.chipPaid and 1 or 0,
      #shots > 0 and table.concat(shots, ',') or '-', #items > 0 and table.concat(items, ',') or '-', #G.foes))
  end
  for word in (arg[3] or ''):gmatch('%S+') do
    tok = word
    local what, count = tok:match('^(%a+):(%d+)$')
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    elseif tok == 'row' then stand(CHIP.x - 100, CHIP.y)
    elseif tok == 'off' then stand(CHIP.x - 100, CHIP.y - 30)
    elseif tok == 'near' then stand(CHIP.x - 20, CHIP.y)
    elseif tok == 'stage' then open()
    elseif what == 'to' then
      held = { right = true }
      local i = 0
      while i < 2000 and p.x < tonumber(count) do step(); i = i + 1 end
      held = {}
    elseif what == 'walk' then
      Game.In.bot = Game.botPlayer
      for _ = 1, tonumber(count) do step() end
      Game.In.bot = hands
    elseif tok == 'hunt' then
      Game.In.bot = Game.botHunter
      local i = 0
      while i < 2000 and not (G.chipPaid and #G.items == 0) do step(); i = i + 1 end
      Game.In.bot = hands
    else Game.In.press(tok); step() end
  end
  return
end

-- The service lift, by a script: see test/trace.mjs.
if lead == 'lift' then
  local LIFT = D.LIFT
  Game.startRun(arg[2] or 'ndg'); Game.startStage(LIFT.stage); G.mode = 'play'
  local p = G.p
  local function stand(x, y) p.x = x; p.y = y; p.z = 0; p.vx = 0; p.vy = 0; p.dir = 1; p.st = 'free'; p.t = 0; p.atk = nil; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0 end
  G.wave = LIFT.after; G.cam = G.waves[LIFT.after].lock; stand(LIFT.x, D.FLOOR_TOP + 2)
  local n, held = 0, {}
  Game.In.bot = function() return held end
  local function step() Game.In.poll(); Game.update(); n = n + 1 end
  for tok in (arg[3] or ''):gmatch('%S+') do
    local what, count = tok:match('^(%a+):(%d+)$')
    local ax, ay = tok:match('^at:(%d+):(%d+)$')
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    elseif what == 'hold' or what == 'right' then
      held = what == 'hold' and { a = true } or { right = true }
      for _ = 1, tonumber(count) do step() end
      held = {}
    elseif ax then stand(tonumber(ax), tonumber(ay))
    elseif tok == 'door' then stand(LIFT.x, D.FLOOR_TOP + 2)
    elseif tok == 'floor' then stand(LIFT.x, D.FLOOR_BOT)
    elseif tok == 'beside' then stand(LIFT.x + LIFT.wide + 6, D.FLOOR_TOP + 2)
    elseif tok == 'die' then Game.spawnFoe(Game.parseFoes('r2')[1], 0)
    elseif tok == 'quiet' then G.foes = {}; G.queue = {}; G.shots = {}
    else Game.In.press(tok); step() end
    local l, hall = G.lift, 0
    for i = 1, #G.items do if G.items[i].hall then hall = hall + 1 end end
    print(string.format('%d %s %d %d %d %s %d %d %d %d %d %s %d %d %d', n, tok, G.wave, G.locked and 1 or 0, r(G.cam), p.st, r(p.x), r(p.y), G.bills, #G.items, G.go, l.st, l.t, hall, G.kos))
  end
  return
end

-- Stitch-Up Girl's late dodges, staged by a script: see test/trace.mjs.
if lead == 'head' then
  local WAYS = { up = { up = true }, down = { down = true }, back = { left = true }, on = { right = true }, none = {} }
  local n = 0
  local function step()
    for i = 1, #G.foes do if not G.foes[i].boss then G.foes[i].gone = true end end
    G.queue = {}
    Game.In.poll(); Game.update(); n = n + 1
  end
  for tok in (arg[2] or ''):gmatch('%S+') do
    local what, a, way = tok:match('^(%a+):(%d+):?(%a*)$')
    if what == 'run' then
      Game.startRun('sug'); Game.startStage(tonumber(a)); G.mode = 'play'
      for i = #G.waves, 1, -1 do if G.waves[i].boss then G.wave = i - 1 end end
      G.cam = G.waves[G.wave + 1].lock; G.p.x = G.cam + 100
      while not G.boss do step() end
    else
      local p, b = G.p, G.boss
      p.x = G.cam + 120; p.y = 190; p.z = 0; p.vx = 0; p.vy = 0; p.dir = 1; p.st = 'free'; p.t = 0; p.atk = nil; p.dashT = 0; p.inv = 0; p.hp = p.maxHp
      b.x = p.x + 40; b.y = p.y; b.dir = -1; b.hp = b.maxHp; b.st = 'wind'; b.t = require('baked').BOSSES[b.boss].wind - tonumber(a)
      G.stop = 0
      Game.In.bot = function() return WAYS[way] end; Game.In.press('d')
      for _ = 0, 46 do
        step(); Game.In.bot = nil
        local hd = G.head
        print(string.format('%d %s %s %d %d %d %d %s %d %s %d %d %d %d %d', n, tok, p.st, r(p.x), r(p.y), p.hp, p.dir, b.st, b.t,
          hd and hd.st or '-', hd and hd.t or 0, hd and r(hd.x) or 0, hd and r(hd.y) or 0, hd and hd.dir or 0, G.parted and 1 or 0))
      end
    end
  end
  return
end

-- Keith Man alone at the skyway's door, and a script of presses: see test/trace.mjs.
if lead == 'drum' then
  Game.startRun('keith')
  local n = 0
  local function step()
    Game.In.poll(); Game.update(); n = n + 1
    local p = G.p
    print(string.format('%d %s %s %d %d %d %d %d %d %d %d', n, G.mode, p.st, p.t, p.taps, p.tapT, G.rim, G.dome, G.stop, p.chambers, #G.shots))
  end
  for tok in (arg[2] or ''):gmatch('%S+') do
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    else Game.In.press(tok); step() end
  end
  return
end
-- The elbow, and who has it: see test/trace.mjs.
if lead == 'elbow' then
  local who = arg[2] or 'ndg'
  Game.startRun(who == 'clausen' and 'ndg' or who)
  G.mode = 'play'; G.locked = true
  local p = G.p
  p.x = 120
  local function die(x, cool)
    Game.spawnFoe({ kind = 'roller', pips = 4, left = x < p.x }, 0)
    local f = G.foes[#G.foes]
    f.x = x; f.y = p.y; f.oy = 0; f.cool = cool
    return f
  end
  local front = die(p.x + 18, 999)
  local behind
  if who == 'clausen' then
    Game.spawnBoss('clausen'); behind = G.boss
    behind.x = p.x - 30; behind.tx = behind.x; behind.y = p.y; behind.ty = behind.y; behind.dir = 1
  else behind = die(p.x - 34, 0) end
  local n, held = 0, {}
  Game.In.bot = function() return held end
  local function step(hit)
    if hit then Game.In.press('a') end
    Game.In.poll(); Game.update(); n = n + 1
    local f = behind
    local out = { n, G.stop, p.st, p.atk and p.atk.pose or '-', p.t, p.combo, p.landed and 1 or 0, p.dir, r(p.x), p.hp,
      front.pips, front.st, r(front.x), r(front.vx) }
    if f.boss then for _, v in ipairs({ f.hp, f.st, r(f.x), r(f.y) }) do out[#out + 1] = v end
    else for _, v in ipairs({ f.pips, f.st, r(f.x), r(f.vx) }) do out[#out + 1] = v end end
    out[#out + 1] = G.kos
    print(table.concat(out, ' '))
  end
  local function next()
    for _ = 1, 60 do
      if not (G.stop > 0 or p.t < p.atk.pre + p.atk.act) then break end
      step(false)
    end
  end
  step(true); next()
  step(true); next()
  held = { left = true }; step(true)
  for _ = 1, 12 do step(false) end
  held = {}
  for _ = 1, 60 do step(false) end
  return
end

-- The screens around a run, walked by a script: see test/trace.mjs.
if lead == 'ready' then
  local n = 0
  local function step() Game.In.poll(); Game.update(); n = n + 1 end
  for tok in (arg[2] or ''):gmatch('%S+') do
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    elseif tok == 'receipt' or tok == 'over' then G.mode = tok == 'over' and 'over' or 'end'; G.endT = 0
    else
      Game.In.press(tok); step()
      print(string.format('%d %s %s %d %s %d', n, tok, G.mode, G.pick, G.lead, G.t))
    end
  end
  return
end

-- The slots, ready's Practice row and its list, a practice and a run: see test/trace.mjs.
if lead == 'slots' then
  package.path = arg[0]:match('^(.*)/') .. '/?.lua;' .. package.path
  local Monkey = require('monkey')
  G.rooms = true
  local form = D.SLOTS.form
  local files = {}
  if arg[3] == 'used' then
    files = {
      [0] = form .. '\ninitials=KEV\nplayed=7300\nbest.sug=1 30 9000 40\ncleared.sug=1 3\nlater=a line no build knows\nend=1\n',
      [1] = form .. '\ninitials=CUT\nplayed=12',
    }
  elseif arg[3] == 'board' then
    local ten, bills, abc = {}, { 240, 220, 200, 180, 160, 140, 120, 100, 80, 60 }, 'ABCDEFGHIJ'
    for i = 1, 10 do ten[i] = string.format('clear=ndg standard 1 %s 0 %d 20000 80 %d', abc:sub(i, i):rep(3), bills[i], i) end
    files = {
      [0] = form .. '\ninitials=KEV\nplayed=7300\npost=ndg standard 1 KEV 0 150 20000 80 7000\nlater=a line no build knows\nend=1\n',
      [3] = D.BOARD.form .. '\n' .. table.concat(ten, '\n')
        .. '\nclear=sug standard 1 BZC 1 100 9000 50 300\nclear=ndg standard 2 OLD 0 999 100 99 5\nclear=zed standard 1 ZZZ 0 1 1 1 1\nlater=a line no build knows\nend=1\n',
    }
  elseif arg[3] == 'torn' then
    files = {
      [0] = form .. '\ninitials=KEV\nplayed=7300\nend=1\n',
      [3] = D.BOARD.form .. '\nclear=ndg standard 1 AAA 0 240 20000',
    }
  elseif arg[3] == 'late' then
    local function late(health, rules)
      return 'run.lead=ndg\nrun.stage=3\nrun.seed=1000\n' .. health .. '\nrun.chambers=2\nrun.gross=43\nrun.spent=5\nrun.knockouts=31\nrun.steps=6100\nrun.continues=1\nrun.turbo=0\nrun.clock=61\nrun.dice=40\n' .. rules .. 'run.paid=machine\nrun.had=\n'
    end
    files = {
      [0] = form .. '\ninitials=KEV\nplayed=7300\nbills=12\n' .. late('run.health=77', 'run.rules=2\n') .. 'end=1\n',
      [1] = form .. '\ninitials=BZC\nplayed=7300\nbills=12\n' .. late('run.health=999', 'run.rules=1\n') .. 'end=1\n',
      [2] = form .. '\ninitials=OLD\nplayed=7300\nbills=12\n' .. late('run.health=77', '') .. 'end=1\n',
    }
  end
  local store = Monkey.slotStore(files)
  G.slots = store
  local n = 0
  local function step() Game.In.poll(); Game.update(); n = n + 1 end
  local function among(modes) for i = 1, #modes do if modes[i] == G.mode then return true end end return false end
  local function untilMode(modes)
    Game.In.bot = Game.botPlayer
    local i = 0
    while i < 60 * 60 * 30 and not among(modes) do step(); i = i + 1 end
    Game.In.bot = nil
  end
  for tok in (arg[2] or ''):gmatch('%S+') do
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    elseif tok == 'fall' then local p = G.p; p.hp = 0; p.st = 'dead'; p.t = 0; p.hookUsed = true
    elseif tok == 'toclear' then untilMode({ 'clear', 'end', 'title', 'ready', 'list' }); print(string.format('%d %s %s %d %s', n, tok, G.mode, G.stage, Monkey.shelfLine(Game)))
    elseif tok == 'toend' then untilMode({ 'end', 'title', 'ready', 'list' }); print(string.format('%d %s %s %d %s', n, tok, G.mode, G.stage, Monkey.shelfLine(Game)))
    else
      Game.In.press(tok); step()
      print(string.format('%d %s %s %d %d %d %s %d %d %d %d %s %d %s', n, tok, G.mode, G.readyAt, G.practice and 1 or 0, G.stage, G.lead, G.cart and 1 or 0, G.paused and 1 or 0, G.bills, G.continues, Monkey.shelfLine(Game), G.speed, Monkey.boardLine(Game)))
    end
  end
  local function each(text, say)
    local from = 1
    while true do
      local to = text:find('\n', from, true)
      say(text:sub(from, to and to - 1 or #text))
      if not to then break end
      from = to + 1
    end
  end
  for i = 0, 3 do each(store.files[i] or '(none)', function(ln) print(string.format('file %d: %s', i, ln)) end) end
  for i = 1, #store.asides do each(store.asides[i], function(ln) print(string.format('aside %d: %s', i - 1, ln)) end) end
  return
end

-- The title left alone, which plays itself: see test/trace.mjs.
if lead == 'demo' then
  package.path = arg[0]:match('^(.*)/') .. '/?.lua;' .. package.path
  local Monkey = require('monkey')
  G.demos = true; G.rooms = true; G.onClose = function() end; G.gore = arg[3] == 'gore'
  G.slots = Monkey.slotStore(arg[4] == 'board' and { [3] = D.BOARD.form .. '\nclear=ndg standard 1 KEV 0 174 19344 91 7000\nclear=keith standard 1 BZC 0 226 13440 86 900\nend=1\n' } or {})
  local n, was, shown = 0, false, false
  local function line(tok)
    local p = G.p
    local out = string.format('%d %s %s %d %d %d %d %s %d %d %d %d %d %d', n, tok, G.mode, G.demo and G.demo.t or -1, G.played, G.alone, G.pick, G.lead, G.stage, G.readyAt, G.practice and 1 or 0, G.nextId, G.mused, Game.Sfx.muted and 1 or 0)
    if p then out = out .. string.format(' %d %d %d %s %d %d %d %d %d %d', r(p.x), r(p.y), p.hp, p.st, G.bills, G.kos, #G.foes, G.wave, G.frames, #G.stains) end
    print(out)
  end
  local function step(tok)
    Game.In.poll(); Game.update(); n = n + 1
    local on = G.demo ~= nil
    if tok or on ~= was or (on and n % 20 == 0) then line(tok or (on ~= was and (on and 'begins' or 'ends') or '-')) end
    was = on
    if (G.show ~= nil) ~= shown then
      shown = not shown
      print(string.format('%d %s %s %d %s', n, shown and 'shows' or 'hides', G.mode, G.alone, Monkey.boardLine(Game)))
    end
  end
  for tok in (arg[2] or ''):gmatch('%S+') do
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    elseif tok == 'fall' then local p = G.p; p.hp = 0; p.st = 'dead'; p.t = 0; p.hookUsed = true
    else Game.In.press(tok); step(tok) end
  end
  return
end

-- The pause with the Sound test row in Settings: see test/trace.mjs.
if lead == 'sound' then
  G.onClose = function() end
  G.soundTest = true
  Game.startRun(arg[3] or 'ndg')
  local n = 0
  local function step() Game.In.poll(); Game.update(); n = n + 1 end
  for tok in (arg[2] or ''):gmatch('%S+') do
    if tok:match('^%d+$') then
      Game.In.bot = Game.botPlayer
      for _ = 1, tonumber(tok) do step() end
      Game.In.bot = nil
    else
      Game.In.press(tok); step()
      print(string.format('%d %s %s %d %s %d %d %d %s %d %s %d %d %d %d %d %d', n, tok, G.mode, G.paused and 1 or 0, G.menu, G.at, #Game.menuRows(), G.testAt, (Game.soundName(G.testAt):gsub(' ', '_')), G.testing and 1 or 0, G.tune or '-',
        Game.Sfx.muted and 1 or 0, G.speed, G.buttons, G.gore and 1 or 0, G.frames, r(G.p.x)))
    end
  end
  return
end

-- The idles, a line a step: see test/trace.mjs.
if lead == 'idle' then
  local Draw = require('draw')
  Game.toReady()
  for i = 1, #D.LEADS do if D.LEADS[i] == (arg[2] or 'ndg') then G.pick = i - 1 end end
  local n = 0
  local function step()
    Game.In.poll(); Game.update(); n = n + 1
    local o = G.idle
    local tail = 'none'
    if o then
      local puffs, dice = {}, {}
      for i = 1, #o.puffs do local p = o.puffs[i]; puffs[i] = p.at .. '/' .. p.x .. '/' .. p.drift end
      for i = 1, #o.dice do local d = o.dice[i]; dice[i] = d.x .. '/' .. d.y .. '/' .. d.face .. '/' .. d.spin end
      tail = string.format('%s %d %d %d %s %s', o.kind, o.t, o.turns, o.rest, #puffs > 0 and table.concat(puffs, ';') or '-', #dice > 0 and table.concat(dice, ';') or '-')
    end
    local c = G.cat
    local cat = c and string.format('cat %d %d %d %s %d %s %d %s', c.x, c.y, c.dir, c.st, c.t, c.plan, c.leg, Draw.bootsFrame(c)) or 'nocat'
    print(string.format('%d %s %d %d %s %s', n, G.mode, G.still, G.mused, tail, cat))
  end
  for tok in (arg[3] or ''):gmatch('%S+') do
    if tok:match('^%d+$') then for _ = 1, tonumber(tok) do step() end
    else Game.In.press(tok); step() end
  end
  return
end

-- The pause, walked by a script: see test/trace.mjs.
if lead == 'menu' then
  local closed = 0
  G.onClose = function() closed = closed + 1 end
  Game.startRun(arg[3] or 'ndg')
  local n = 0
  local function step() Game.In.poll(); Game.update(); n = n + 1 end
  for tok in (arg[2] or ''):gmatch('%S+') do
    if tok:match('^%d+$') then
      Game.In.bot = Game.botPlayer
      for _ = 1, tonumber(tok) do step() end
      Game.In.bot = nil
    else
      Game.In.press(tok); step()
      local notes = 0
      for i = 1, #G.fx do if G.fx[i].kind == 'note' then notes = notes + 1 end end
      print(string.format('%d %s %s %d %s %d %d %d %d %d %d %d %d %d %d %d %d %d', n, tok, G.mode, G.paused and 1 or 0, G.menu, G.at, Game.Sfx.muted and 1 or 0, G.speed, G.buttons, G.frames, r(G.p.x), #Game.menuRows(), closed,
        G.gore and 1 or 0, #G.stains, #G.drops, G.told and 1 or 0, notes))
    end
  end
  return
end

-- with `gore` after the lead, the gore setting is on, and the lines must not change
G.gore = arg[2] == 'gore'
-- with `shop` after the lead, the stand-in is the one that buys from the machine, and a line ends with whether it has
local shop = arg[2] == 'shop'
-- with `lift`, the one that takes the service lift, and a line ends with how far along the lift is
local lift = arg[2] == 'lift'
-- with `cart`, the outing is the practice room and the stand-in the one that works its cart, and a line ends with the cart
local cart = arg[2] == 'cart'
-- with `chip`, the one that stays for the die with a chipped corner, and a line ends with that die and whether the run has had it
local chip = arg[2] == 'chip'
local function chipTail()
  if not chip then return '' end
  for i = 1, #G.foes do local f = G.foes[i]; if f.chip then return ' ' .. f.st .. ':' .. f.shot .. ':' .. f.pips .. ' ' .. (G.chipPaid and 1 or 0) end end
  return ' - ' .. (G.chipPaid and 1 or 0)
end
G.practice = cart
local function cartTail()
  local c = G.cart
  if not cart or not c then return '' end
  local hit = {}
  for i = 1, #c.hit do hit[i] = tostring(c.hit[i]) end
  return string.format(' %d %d %d %d %s', r(c.x), r(c.v), c.turn, c.rest, #hit > 0 and table.concat(hit, ',') or '-')
end
Game.startRun(lead)
Game.In.bot = shop and Game.botShopper or (lift and Game.botRider or (cart and Game.botCart or (chip and Game.botHunter or Game.botPlayer)))
local n = 0
while G.mode ~= 'end' and G.mode ~= 'title' and G.mode ~= 'ready' and n < (cart and 6000 or 60 * 60 * 30) do
  Game.In.poll(); Game.update(); n = n + 1
  if n % 20 == 0 then
    local p = G.p
    local fx, fy, pips = 0, 0, 0
    for i = 1, #G.foes do local f = G.foes[i]; fx = fx + f.x; fy = fy + f.y; pips = pips + (f.boss and f.hp or f.pips) end
    print(string.format('%d %s %d %d %d %d %d %d %d %s %d %d %d %d %d %d %d %d %d %d %d', n, G.mode, G.stage, G.wave, r(G.cam), r(p.x), r(p.y), r(p.z), p.hp, p.st, p.chambers, G.bills, G.kos,
      #G.foes, r(fx), r(fy), pips, #G.items, #G.shots, G.continues, G.frames) .. (shop and (G.bought and ' 1' or ' 0') or '') .. (lift and (' ' .. (G.lift and G.lift.st or '-')) or '') .. cartTail() .. chipTail())
  end
end
