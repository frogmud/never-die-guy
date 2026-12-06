-- A main.lua for test/look.sh only: it walks the handheld build through
-- every screen, saves a picture of each into LÖVE's save folder, starts
-- every sound once, and leaves. It is not in the .love.
local D = require('baked')
local Game = require('game')
local Draw = require('draw')
local Sound = require('sound')
local Input = require('input')
local G = Game.G

local function steps(n) for _ = 1, n do Game.In.poll(); Game.update() end end
-- Stand a lead at whoever waits for them on a stage (stage counted from 0;
-- nil stays in the fight under way) and play until that one is in the state
-- asked for. `more`, if given, must hold too.
local function toBoss(lead, stage, st, more)
  if stage then
    Game.startRun(lead); Game.startStage(stage); G.mode = 'play'; Game.In.bot = Game.botPlayer
    for i = 1, #G.waves do
      if G.waves[i].boss then G.wave = i - 1; G.cam = G.waves[i].lock - 40; G.p.x = G.cam + 100 end
    end
  end
  for _ = 1, 9000 do
    if G.boss and G.boss.st == st and (not more or more()) then return end
    G.p.hp = G.p.maxHp
    steps(1)
  end
  error('nobody reached ' .. st)
end
-- A stage standing still: as it opens, or with the camera at `cam`, the
-- breakable numbered `crack` one hit from gone and a heal lying by the lead.
local function things(stage, cam, crack)
  Game.startRun('ndg'); Game.startStage(stage); G.mode = 'play'; Game.In.bot = nil
  if not cam then return end
  G.cam = cam; G.p.x = cam + 50
  G.props[crack].hp = 1
  G.items[#G.items + 1] = { kind = 'chicken', x = cam + 84, y = 192, z = 0, vz = 0, val = 0, t = 0, gone = false }
end
-- A lead who stands and watches where the second escort waits (Never Die Guy,
-- on Jersey Avenue), a step after the camera locks: the escort, and the one
-- die that comes with it.
local function meetSecond()
  G.gore = false
  Game.startRun('ndg'); Game.startStage(2); G.mode = 'play'; Game.In.bot = nil
  for i = 1, #G.waves do
    if G.waves[i].boss then G.wave = i - 1; G.cam = G.waves[i].lock - 2; G.p.x = G.cam + 114 end
  end
  steps(1)
end
local function coworker()
  for i = 1, #G.foes do if G.foes[i].wait then return G.foes[i] end end
  error('no coworker came with the escort')
end
-- Keith Man and Mr. Kevin on Jersey Avenue's long walk, the wave before it over, the lead `by` from the mark.
local TALK = D.TALK
local function onTheWalk(by)
  Game.startRun('keith'); Game.startStage(TALK.stage)
  G.mode = 'play'; G.wave = TALK.wave; G.cam = G.waves[TALK.wave].lock
  G.p.x = TALK.mark + by; G.kev.x = G.p.x - 17
end
-- Steps with the stick held one way and nothing else, or with the stand-in on its feet, until `done`.
local function walk(done) Game.In.bot = function() return { right = true } end; for _ = 1, 2000 do if done() then return end; steps(1) end; error('the walk went nowhere') end
local function fight(done) Game.In.bot = Game.botPlayer; for _ = 1, 9000 do if done() then return end; G.p.hp = G.p.maxHp; steps(1) end; error('the fight never ended') end
-- Never Die Guy alone on Jersey Avenue, between two waves, with one Tosser a
-- throw away on his row and its die just thrown.
local die, tosser
local function tosserThrows()
  G.gore = false
  Game.startRun('ndg'); Game.startStage(2); G.mode = 'play'; Game.In.bot = nil
  G.wave = 1; G.cam = 300; G.p.x = 400
  Game.spawnFoe(Game.parseFoes('t3')[1], 0)
  tosser = G.foes[1]
  tosser.x = G.p.x + 92; tosser.y = G.p.y; tosser.cool = 0; tosser.side = 1
  for _ = 1, 200 do if #G.shots > 0 then die = G.shots[1]; return end; steps(1) end
  error('the Tosser did not throw')
end
-- The bridge's round of 4-5-6. `calm` is so many steps with the dice kept from
-- winding up and the lead kept whole; `out` puts out the die that came with a
-- face, as the last blow on it would, and waits for it to come to rest.
local function calm(n)
  for _ = 1, n do
    for i = 1, #G.foes do G.foes[i].cool = 99 end
    G.p.hp = G.p.maxHp
    steps(1)
  end
end
local function out(face)
  for _ = 1, 600 do
    for i = 1, #G.foes do
      local f = G.foes[i]
      if f.face == face and Game.hittable(f) and f.x > G.cam + 30 and f.x < G.cam + D.W - 30 then
        f.pips = 0; f.st = 'fall'; f.vz = 3.5; f.vx = f.x < G.p.x and -1.6 or 1.6
        for _ = 1, 200 do if f.st == 'ko' then return end; calm(1) end
      end
    end
    calm(1)
  end
  error('no ' .. face .. ' came on')
end
-- The bowl: Never Die Guy one press short of his hook, a die in its reach and
-- another further along the row with `pips` left. Plays until `done` says so.
local bowlA, bowlB
local function bowl(pips, done)
  Game.startRun('ndg'); Game.startStage(0); G.mode = 'play'; Game.In.bot = nil; G.gore = false
  -- the scene before may have ended inside a blow's stop, and a press made in one is lost
  G.stop = 0
  local p = G.p
  p.x = 96
  local function stand(at, n)
    local f = { id = G.nextId, kind = 'roller', pips = n, x = p.x + at, y = p.y, z = 0, vx = 0, vz = 0, dir = -1, st = 'walk', t = 0,
      cool = 9999, side = 1, oy = 0, walkT = 0, flash = 0, stitched = 0, gone = false, hitP = false, bowl = false }
    G.nextId = G.nextId + 1
    G.foes[#G.foes + 1] = f
    return f
  end
  bowlA, bowlB = stand(22, 6), stand(62, pips)
  p.combo = 2; p.comboT = 44; p.landed = true
  Game.In.press('a')
  for _ = 1, 200 do steps(1); if done() then return end end
  error('the hook bowled nobody')
end
-- A lead by the vending machine on Jersey Avenue, with the wave at the shop
-- over, `away` pixels short of it, so many bills in hand and a heal's worth of
-- health gone.
local function machine(lead, away, bills)
  Game.startRun(lead); Game.startStage(D.MACHINE.stage); G.mode = 'play'; Game.In.bot = nil
  local m = G.machine
  G.wave = m.after; G.cam = G.waves[m.after].lock
  G.p.x = m.x - away; G.p.y = m.y + 2; G.p.hp = G.p.maxHp - 50; G.p.lag = G.p.hp; G.bills = bills
end
-- A lead in the stairwell with the wave before the service lift just over,
-- standing `by` from the middle of its doors, at the wall.
local LIFT = D.LIFT
local function lift(lead, by)
  Game.startRun(lead); Game.startStage(LIFT.stage); G.mode = 'play'; Game.In.bot = nil
  G.wave = LIFT.after; G.cam = G.waves[LIFT.after].lock
  G.p.x = LIFT.x + by; G.p.y = D.FLOOR_TOP + 2
  if G.kev then G.kev.x = G.p.x - 17; G.kev.y = G.p.y - 1 end
end
local function liftIs(st) assert(G.lift.st == st, 'the lift is ' .. G.lift.st .. ', not ' .. st) end
-- Stitch-Up Girl and whoever waits for her on a stage, with the dice sent
-- away: its swing four steps from the end of its wind and she inside it. She
-- dashes the way given, and `more` plays on from there.
local function more(n)
  for _ = 1, n do
    for i = 1, #G.foes do if not G.foes[i].boss then G.foes[i].gone = true end end
    G.queue = {}
    steps(1)
  end
end
local function lateDodge(stage, way)
  Game.startRun('sug'); Game.startStage(stage); G.mode = 'play'; Game.In.bot = nil
  for i = #G.waves, 1, -1 do if G.waves[i].boss then G.wave = i - 1 end end
  G.cam = G.waves[G.wave + 1].lock; G.p.x = G.cam + 100
  while not G.boss do more(1) end
  local p, b = G.p, G.boss
  p.x = G.cam + 120; p.y = 190
  b.x = p.x + 40; b.y = p.y; b.dir = -1; b.st = 'wind'; b.t = D.BOSSES[b.boss].wind - 4
  Game.In.bot = function() return way end; Game.In.press('d'); more(1); Game.In.bot = nil
end
-- A lead stood in a pool on the skyway with the gore on, and walked out of it
-- along the row until the three prints lie behind them.
local function tracks(lead)
  Game.startRun(lead); G.gore = true; Game.startStage(0); G.mode = 'play'
  G.p.x = 70; G.p.y = 196
  if G.kev then G.kev.x = 53; G.kev.y = 195 end
  G.stains[#G.stains + 1] = { x = 70, y = 196, kind = 'pool', len = 14 }
  Game.In.bot = function() return { right = true } end
  for _ = 1, 400 do if G.p.x >= 162 then break end; steps(1) end
  Game.In.bot = nil
  steps(1)
end
-- Jersey Avenue standing still, for the bus and its passengers: the camera,
-- where the lead stands, and where a heavy blow landed if one is still looked at.
local function bus(cam, x, blow)
  Game.startRun('ndg'); G.gore = false; Game.startStage(2); G.mode = 'play'; Game.In.bot = nil
  G.cam = cam; G.p.x = x; G.shake = 0
  G.blow = blow and { x = blow, ends = G.frames + 10 } or nil
end
-- Jersey Avenue's first screen standing still, for the poster over the poster:
-- how many states the top sheet has come off the wall.
local function wall(peel)
  Game.startRun('ndg'); G.gore = false; Game.startStage(2); G.mode = 'play'; Game.In.bot = nil
  G.cam = 140; G.p.x = 300; G.shake = 0; G.peel = peel
end
-- Never Die Guy on the skyway between two Rollers, one in reach in front with no mind to strike and one coming
-- up behind, as test/trace.mjs stands them. `hit` is a Hit as soon as the blow under way is spent, with the
-- stick held as given: twice with nothing held lands the two jabs on the one in front.
local between = {}
local function standBetween(gore)
  G.gore = gore or false
  Game.startRun('ndg'); G.mode = 'play'; G.locked = true; Game.In.bot = nil
  -- the scene before may have ended on a hit, with the game still held on it
  G.stop = 0
  local p = G.p
  p.x = 120
  local function die(x, cool)
    Game.spawnFoe({ kind = 'roller', pips = 4, left = x < p.x }, 0)
    local f = G.foes[#G.foes]
    f.x = x; f.y = p.y; f.oy = 0; f.cool = cool
    return f
  end
  between.front, between.behind = die(p.x + 18, 999), die(p.x - 34, 0)
end
local function hit(held)
  local p = G.p
  for _ = 1, 60 do
    if not (p.st == 'atk' and (G.stop > 0 or p.t < p.atk.pre + p.atk.act)) then break end
    steps(1)
  end
  Game.In.bot = function() return held or {} end
  Game.In.press('a'); steps(1)
end
local function twoJabs() hit(); hit(); for _ = 1, 8 do if G.p.landed then break end; steps(1) end; assert(G.p.atk.pose == 'jab2' and G.p.landed, 'the second jab did not land') end
local function blowLands(who) for _ = 1, 40 do if who.st == 'fall' then return end; steps(1) end; error('the blow did not land') end

-- The practice room with nobody coming until asked, the lead `back` behind the
-- cart's middle on its row and facing it; then a Roller stood on that row, and
-- steps until something is so.
local CART, ROOM = D.CART, D.ROOM
local function room(lead, back)
  G.practice = true; G.drill = #D.STAGES; Game.startRun(lead); G.mode = 'play'; Game.In.bot = nil
  -- no blow of the scene before still holds the frame
  G.queue = {}; G.spawnT = 1e9; G.stop = 0; G.shake = 0
  G.p.x = G.cart.x - back
  if G.kev then G.kev.x = G.p.x - 17 end
end
local function roomDie(x, cool)
  Game.spawnFoe(Game.parseFoes('r3')[1], 0)
  local f = G.foes[#G.foes]
  f.x = x; f.y = G.cart.y; f.oy = 0; f.cool = cool; f.side = 1
  return f
end
local function untilSo(what, test, most)
  for _ = 1, most or 600 do if test() then return end; steps(1) end
  error('the room never came to: ' .. what)
end
-- Hit pressed every fourth step until the cart is sent as a combo's last hit sends it.
local function comboOnCart()
  local c = G.cart
  for i = 0, 200 do
    if c.v >= CART.far - CART.slow * 2 then return end
    if i % 4 == 0 then Game.In.press('a') end
    steps(1)
  end
  error('the combo never sent the cart')
end
-- A lead on Jersey Avenue with the die with a chipped corner and nobody else:
-- the third wave over, the screen where it locked, the lead `back` in front of
-- the die and `row` off its row. `chipDice` is its first or its second die in the air.
local CHIP = D.CHIP
local chipped
local function chip(lead, back, row)
  G.practice = false; G.gore = false
  Game.startRun(lead); Game.startStage(CHIP.stage); G.mode = 'play'; Game.In.bot = nil
  G.stop = 0; G.shake = 0
  G.wave = 3; G.cam = G.waves[3].lock
  G.p.x = CHIP.x - back; G.p.y = CHIP.y + row
  if G.kev then G.kev.x = G.p.x - 17; G.kev.y = G.p.y end
  chipped = Game.chipDie()
end
local function chipDice(which) for i = 1, #G.shots do if G.shots[i].chip == which then return G.shots[i] end end end
-- A lead in the stairwell's hall, the first wave over, a little short of the
-- crate with a die under it. `hold` is so many steps with a way held.
local CRATE = D.CRATE
local crated
local function crate(lead)
  G.practice = false; G.gore = false
  Game.startRun(lead); Game.startStage(CRATE.stage); G.mode = 'play'; Game.In.bot = nil
  G.stop = 0; G.shake = 0; G.props = {}
  G.wave = 1; G.cam = CRATE.x - 150
  G.p.x = CRATE.x - 64; G.p.y = CRATE.y + 14
  if G.kev then G.kev.x = G.p.x - 17; G.kev.y = G.p.y end
  crated = Game.crateDie()
end
local function hold(way, n)
  Game.In.bot = function() return { [way] = true } end
  steps(n)
  Game.In.bot = nil
end
-- A lead on the waterfront bridge inside the stretch the wind crosses, the
-- first wave over and nobody about, with dollars, a heal and a shell lying on
-- the deck and no gust until one is asked for. `gust` brings one on the next step.
local WIND = D.WIND
local windy = {}
local function bridge(lead)
  local stage, span = 0, nil
  for i = 1, #D.STAGES do if D.STAGES[i].wind and not span then stage = i - 1; span = D.STAGES[i].wind end end
  G.practice = false; G.gore = false
  Game.startRun(lead); Game.startStage(stage); G.mode = 'play'; Game.In.bot = nil
  G.stop = 0; G.shake = 0; G.props = {}; G.items = {}
  G.wave = 1; G.cam = span[1] + 4; G.windAt = 1e9; G.gusts = 2
  G.p.x = G.cam + 50; G.p.y = 198
  if G.kev then G.kev.x = G.p.x - 17; G.kev.y = G.p.y end
  windy = {}
  local function lay(kind, x, y, val)
    local it = { kind = kind, x = x, y = y, z = 0, vz = 0, val = val or 0, t = 14, gone = false }
    G.items[#G.items + 1] = it
    if kind == 'bill' then windy[#windy + 1] = it end
    return it
  end
  lay('bill', 600, 202, 1); lay('bill', 640, 176, 2); lay('bill', 575, 212, 1); lay('bill', 690, 190, 5)
  windy.heal = lay('chicken', 622, 208); windy.shell = lay('shell', 665, 186)
end
local function gust() G.windAt = G.t + 1 end
local function atRail() for i = 1, #windy do if windy[i].y ~= D.FLOOR_TOP + WIND.short then return false end end return true end
-- A lead on the taker's stage as its wave opens, with nobody else: the screen
-- locked, the dollar laid, and of the wave's dice the taker alone still to come.
local theTaker
local function takerIn() if not theTaker then for i = 1, #G.foes do if G.foes[i].taker then theTaker = G.foes[i] end end end; return theTaker end
local function taker(lead)
  local stage, wave = 0, 1
  for i = 1, #D.STAGES do
    for k, w in ipairs(D.STAGES[i].waves) do if (w.foes or ''):find('$', 1, true) then stage = i - 1; wave = k end end
  end
  G.practice = false; G.gore = false
  Game.startRun(lead); Game.startStage(stage); G.mode = 'play'; Game.In.bot = nil
  G.stop = 0; G.shake = 0; G.foes = {}
  G.wave = wave - 1; G.cam = G.waves[wave].lock
  G.p.x = G.cam + 41; G.p.y = 190
  if G.kev then G.kev.x = G.p.x - 17; G.kev.y = G.p.y end
  steps(1)
  local q = {}
  for i = 1, #G.queue do if G.queue[i].taker then q[#q + 1] = G.queue[i] end end
  G.queue = q; theTaker = nil
end

-- The save slots, kept here in memory: a slot in use, a file cut off halfway, and an empty place.
local function slotStore()
  local form = D.SLOTS.form
  local files = {
    [0] = form .. '\ninitials=KEV\nplayed=262800\nbest.sug=0 38 16924 92\nbest.ndg=2 21 20100 80\ncleared.ndg=1 2 3\ncleared.sug=1 2 3 4 5\ncleared.keith=1\nend=1\n',
    [1] = form .. '\ninitials=CUT\nplayed=12',
  }
  local st = {}
  function st.read(n) return files[n] end
  function st.write(n, text) files[n] = text; return true end
  function st.erase(n) files[n] = nil; return true end
  function st.aside(n) files[n] = nil; return true end
  return st
end
local function press(k) Game.In.press(k); steps(1) end
-- The records board, kept here in memory beside two slots: ten lines for Never Die Guy from both slots, three
-- for Stitch-Up Girl, one for Keith Man and Mr. Kevin, and one under other rules, which is kept and not shown.
local boardCut = false
local function boardStore()
  local form = D.SLOTS.form
  local ten = {
    'KEV 0 214 17810 96', 'BZC 0 201 18102 94', 'KEV 0 188 18544 93', 'KEV 0 174 19344 91', 'BZC 1 230 16420 97',
    'KEV 1 196 19002 92', 'BZC 1 150 20714 88', 'KEV 2 181 21480 90', 'BZC 3 122 23900 85', 'KEV 4 97 26130 81',
  }
  local lines = { D.BOARD.form }
  for i = 1, #ten do lines[#lines + 1] = 'clear=ndg standard 1 ' .. ten[i] .. ' ' .. (1000 * i) end
  for _, ln in ipairs({ 'sug standard 1 BZC 0 191 16868 89 400', 'sug standard 1 KEV 0 57 16924 92 500', 'sug standard 1 BZC 2 143 19210 90 600',
    'keith standard 1 KEV 0 226 13440 86 700', 'ndg standard 2 OLD 0 999 100 99 5' }) do lines[#lines + 1] = 'clear=' .. ln end
  lines[#lines + 1] = D.BOARD.last
  local board = table.concat(lines, '\n') .. '\n'
  local files = {
    [0] = form .. '\ninitials=KEV\nplayed=262800\nbest.ndg=0 214 17810 96\nbest.sug=0 57 16924 92\nbest.keith=0 226 13440 86\ncleared.ndg=1 2 3 4 5\ncleared.sug=1 2 3 4 5\ncleared.keith=1 2 3 4 5\nbills=1894\nend=1\n',
    [1] = form .. '\ninitials=BZC\nplayed=131400\nbest.ndg=0 201 18102 94\nbest.sug=0 191 16868 89\ncleared.ndg=1 2 3 4 5\ncleared.sug=1 2 3 4 5\nbills=1037\nend=1\n',
  }
  local st = {}
  function st.read(n)
    if n == D.BOARD.n then return boardCut and board:sub(1, 60) or board end
    return files[n]
  end
  function st.write(n, text) files[n] = text; return true end
  function st.erase(n) files[n] = nil; return true end
  function st.aside(n) files[n] = nil; return true end
  return st
end
local runStore
-- A slot whose runs have banked bills and which holds a run at the third stage's door, with the machine's $5 spent.
function runStore()
  local form = D.SLOTS.form
  local files = {
    [0] = form .. '\ninitials=KEV\nplayed=262800\nbest.sug=0 38 16924 92\nbest.ndg=2 21 20100 80\ncleared.ndg=1 2 3\ncleared.sug=1 2 3 4 5\ncleared.keith=1\nbills=214\nturbo=sug\n'
      .. 'run.lead=sug\nrun.stage=3\nrun.seed=1000\nrun.health=77\nrun.chambers=2\nrun.gross=43\nrun.spent=5\nrun.knockouts=31\nrun.steps=6100\nrun.continues=1\nrun.turbo=0\nrun.clock=61\nrun.dice=40\nrun.paid=machine\nrun.had=\nend=1\n',
    [2] = form .. '\ninitials=NDG\nplayed=3700\nbills=0\nend=1\n',
  }
  local st = {}
  function st.read(n) return files[n] end
  function st.write(n, text) files[n] = text; return true end
  function st.erase(n) files[n] = nil; return true end
  function st.aside(n) files[n] = nil; return true end
  return st
end

local scenes = {
  { 'title', function() G.t = 40 end },
  { 'ready', function() Game.toReady(); G.pick = 1; G.t = 20 end },
  { 'intro', function() Game.startRun('sug'); Game.startStage(3); steps(5) end },
  { 'stairs', function() Game.startStage(1); G.mode = 'play'; G.cam = 60; G.p.x = 180 end },
  { 'clear', function() Game.startStage(0); G.mode = 'clear'; G.clearT = 40 end },
  { 'play', function() G.mode = 'play'; Game.In.bot = Game.botPlayer; steps(900) end },
  { 'go', function() G.go = 148 end },
  { 'paused', function() G.go = 0; Game.setPause(true) end },
  { 'paused-exit', function() G.at = 2 end },
  { 'paused-close', function() G.at = 3 end },
  { 'settings', function() G.menu = 'settings'; G.at = 0; Sound.muted = false end },
  { 'settings-speed', function() G.at = 1; G.speed = 2 end },
  { 'settings-buttons', function() G.at = 2; G.buttons = 1 end },
  { 'settings-gore', function() G.at = 3; G.gore = true end },
  -- the line under Settings, as the main file sets it from keep.lua: kept the plain way, kept
  -- another way with the reason the first refused, and not kept at all, on its first line and its last
  { 'settings-kept', function() G.at = 0; G.t = 0; G.kept = { 'Kept on the card' } end },
  { 'settings-kept-second', function() G.t = Game.KEPT_HOLD; G.kept = { 'Kept on the card, the second way', 'First way: Could not set write directory' } end },
  { 'settings-not-kept', function() G.t = 0; G.kept = { 'Not kept on this console', 'First way: Could not set write directory', 'Second way: No such file or directory', 'Third way: Read-only file system' } end },
  { 'settings-not-kept-why', function() G.t = Game.KEPT_HOLD * 2 end },
  { 'settings-as-the-page', function() G.kept = nil end },
  { 'title-type-c', function() Game.setPause(false); G.speed = 0; G.buttons = 2; G.gore = false; G.mode = 'title'; G.t = 40 end },
  { 'continue', function() G.buttons = 0; G.mode = 'play'; G.paused = false; G.mode = 'continue'; G.count = 400; G.t = 0 end },
  { 'over', function() G.mode = 'over'; G.endT = 60; G.t = 0 end },
  { 'escort', function() toBoss('keith', 3, 'walk'); steps(500) end },
  -- each escort's other move: the warning, then the move itself
  { 'second-rear', function() toBoss('keith', 3, 'rear') end },
  { 'second-rush', function() toBoss(nil, nil, 'rush'); steps(8) end },
  { 'first-coil', function() toBoss('ndg', 4, 'coil') end },
  { 'first-spin', function() toBoss(nil, nil, 'spin'); steps(10) end },
  -- Clausen, where each lead meets her: on the call, the mark, the gate, and the filing
  { 'clausen-call', function() toBoss('keith', 0, 'walk'); steps(240) end },
  { 'clausen-step', function() toBoss(nil, nil, 'step'); steps(4) end },
  { 'clausen-speaker', function() toBoss('ndg', 3, 'speaker'); steps(24) end },
  { 'clausen-mark', function() toBoss(nil, nil, 'mark', function() return G.gate end) end },
  { 'clausen-gate', function() toBoss(nil, nil, 'walk', function() return G.gate and G.gate.on end); steps(6) end },
  { 'clausen-files', function() toBoss('sug', 4, 'file', function() return G.gate end); steps(10) end },
  { 'clausen-leaves', function() toBoss(nil, nil, 'leave', function() return not G.phone end); steps(30) end },
  -- the dash, after the scenes above: each of those is a fight from its stage's seed, and a scene before them moves its course
  { 'dash', function() Game.startRun('keith'); Game.startStage(0); G.mode = 'play'; G.p.x = 120; Game.In.bot = nil; Game.In.press('d'); steps(5) end },
  -- the drum: Keith Man's first fist on the dome, the other, the third tap's sparks round the rim, and what they leave
  { 'drum-tap', function() Game.startRun('keith'); Game.startStage(0); G.mode = 'play'; G.p.x = 120; Game.In.bot = nil; Game.In.press('s'); steps(2); Game.In.press('a'); steps(1) end },
  { 'drum-tap-2', function() Game.In.press('a'); steps(1) end },
  { 'drum-buzz', function() Game.In.press('a'); steps(1) end },
  { 'drum-sparks', function() steps(7) end },
  -- downstairs: the stairwell's clear on the step the three knocks are asked for. Nobody is drawn and no word is shown: it is the clear as it was
  { 'downstairs', function()
    Game.startRun('ndg'); Game.startStage(1); G.mode = 'play'; Game.In.bot = nil; G.p.x = 100; G.wave = #G.waves
    steps(1 + D.BELOW.knock)
    assert(G.mode == 'clear' and G.clearT == D.BELOW.knock and G.knocked, 'the stairwell did not knock')
  end },
  -- the things: each stage as it opens, then a place on it with a breakable one hit from gone and the stage's plate on the floor
  { 'things-1-opens', function() things(0) end },
  { 'things-1', function() things(0, 620, 3) end },
  { 'things-2-opens', function() things(1) end },
  { 'things-2', function() things(1, 100, 1) end },
  { 'things-3-opens', function() things(2) end },
  { 'things-3', function() things(2, 480, 3) end },
  { 'things-4-opens', function() things(3) end },
  { 'things-4', function() things(3, 620, 2) end },
  { 'things-5-opens', function() things(4) end },
  { 'things-5', function() things(4, 330, 3) end },
  -- the machine beside the shut shop: lit and for sale, the hit that buys with the heal on its way to the lead's
  -- feet, sold and dark with the heal taken, the next hit landing for nothing, and a hit with too little in hand
  { 'machine', function() machine('ndg', 46, 20) end },
  { 'machine-buys', function() G.p.x = G.machine.x - 18; Game.In.press('a'); steps(11) end },
  { 'machine-sold', function() steps(40) end },
  { 'machine-sold-hit', function() Game.In.press('a'); steps(4) end },
  { 'machine-short', function() machine('keith', 18, 4); Game.In.press('a'); steps(4) end },
  -- the gore setting on: a fight's paint on the skyway's floor, the blow that puts a die out, and an escort down in its pool
  { 'gore', function() Game.startRun('ndg'); G.gore = true; Game.startStage(0); G.mode = 'play'; Game.In.bot = Game.botPlayer; steps(700) end },
  { 'gore-out', function()
    for _ = 1, 4000 do local kos = G.kos; G.p.hp = G.p.maxHp; steps(1); if G.kos > kos then return end end
    error('nobody was put out')
  end },
  { 'gore-escort', function() toBoss('keith', 3, 'dead'); steps(40) end },
  -- the second escort's coworker: in the row as the escort draws back, going down under the rush as the lead
  -- dashes out of the row, on the floor with its bill once the rush is over, and the wave's own dice coming in after
  { 'coworker-waits', function() meetSecond(); steps(20) end },
  { 'coworker-run-through', function()
    local die = coworker()
    for _ = 1, 200 do
      if G.boss.st == 'rush' and G.boss.t == 0 then Game.In.bot = function() return { up = true } end; Game.In.press('d') else Game.In.bot = nil end
      steps(1)
      if die.pips == 0 then steps(9); return end
    end
    error('the rush did not put the coworker out')
  end },
  { 'coworker-out', function() toBoss(nil, nil, 'hit'); steps(4) end },
  { 'coworker-after', function() Game.In.bot = nil; steps(150) end },
  -- the bus's passengers: the one window the avenue's second fight can see, the lead going by, a heavy blow behind the lead, and the lead gone past
  { 'riders-fight', function() bus(520, 660) end },
  { 'riders-by', function() bus(716, 828) end },
  { 'riders-blow', function() bus(716, 876, 744) end },
  { 'riders-past', function() bus(790, 902) end },
  -- the poster over the poster: flat, a corner up, half off, and down on the pavement
  { 'poster-flat', function() wall(0) end },
  { 'poster-corner', function() wall(1) end },
  { 'poster-half', function() wall(2) end },
  { 'poster-down', function() wall(3) end },
  { 'receipt', function() G.gore = false; G.mode = 'end'; G.endT = 200; G.t = 0 end },
  -- the one exchange, after everything above. On a quiet street: Mr. Kevin asks at the shop's door, the question
  -- goes off, and Keith Man answers. Then with the next wave locked first: the fight, with nothing over
  -- anybody's head, and the answer with its last die on the floor.
  { 'talk-asks', function() onTheWalk(-60); walk(function() return G.asked end); Game.In.bot = nil; steps(40) end },
  { 'talk-beat', function() steps(TALK.held[1] - 40 + 20); assert(G.owed and #G.fx == 0, 'the beat is not a silence') end },
  { 'talk-answers', function() for _ = 1, 400 do if not G.owed then break end; steps(1) end; steps(30) end },
  { 'talk-cut-asks', function() onTheWalk(120); Game.In.bot = function() return { right = true } end; steps(60) end },
  { 'talk-cut-fight', function() walk(function() return G.locked end); fight(function() return Game.liveFoes() >= 3 end); steps(60) end },
  { 'talk-cut-answers', function() fight(function() return G.wave > TALK.wave end); steps(24) end },
  -- a Tosser's die, punched back: thrown, met by a jab timed for it (the step it turns), on its way home, and
  -- the step it meets the Tosser that threw it
  { 'die-thrown', function() tosserThrows(); steps(14) end },
  { 'die-punched', function()
    local a, p = D.HEROES.ndg.combo[1], G.p
    for _ = 1, 200 do
      if die.hero then return end
      if p.st == 'free' and (die.x - p.x) * p.dir <= a.x1 + 4 + (a.pre + 1) * math.abs(die.vx) then Game.In.press('a') end
      steps(1)
    end
    error('the jab did not turn the die')
  end },
  { 'die-returns', function() steps(9) end },
  { 'die-lands', function()
    local pips = tosser.pips
    for _ = 1, 200 do if die.gone then break end; steps(1) end
    assert(die.gone and tosser.pips == pips - D.PUNCHED.pips, 'the die did not come home to its Tosser')
  end },
  -- the bridge's round of 4-5-6, after the receipt so that picture is what it was: the four, the five and
  -- the six standing in one wave (a three is put out to let the five on), then the payout a beat at a time
  { 'round-stands', function()
    Game.startRun('ndg'); Game.startStage(3); G.mode = 'play'; Game.In.bot = nil
    for i = 1, #G.waves do if G.waves[i].round then G.wave = i - 1 end end
    G.cam = G.waves[G.wave + 1].lock; G.p.x = G.cam + 128; G.p.y = 190
    calm(200); out(3); calm(170)
  end },
  { 'round-four', function() out(4); out(5); out(6); if not G.payout then error('four, five, six did not pay') end end },
  { 'round-five', function() calm(D.ROUND.beat) end },
  { 'round-six', function() calm(D.ROUND.beat) end },
  { 'round-pays', function() calm(D.ROUND.beat + 4) end },
  { 'round-paid', function() calm(40) end },
  -- the bowl: the hook has thrown a die along the row; it meets the next one, which loses a pip; and one with a pip left is put out by it
  { 'bowl-thrown', function() bowl(5, function() return bowlA.st == 'fall' and bowlA.z > 8 end) end },
  { 'bowl', function() for _ = 1, 200 do steps(1); if bowlB.pips < 5 then return end end; error('the die bowled into nobody') end },
  { 'bowl-out', function() bowl(1, function() return bowlB.st == 'fall' and bowlB.z > 8 end) end },
  -- Stitch-Up Girl's late dodge, after the receipt so the pictures before it are what they were: the body gone and the head where
  -- she stood, the swing passing, the stitch taut, the head on and the bow still in the air, and all of her again; then the same
  -- against the first escort, up the row and back along it
  { 'head-off', function() lateDodge(2, { down = true }); more(5) end },
  { 'head-hangs', function() more(6) end },
  { 'head-taut', function() more(5) end },
  { 'head-bow', function() more(10) end },
  { 'head-on', function() more(10) end },
  { 'head-first-up', function() lateDodge(3, { up = true }); more(16) end },
  { 'head-first-back', function() lateDodge(3, { left = true }); more(4) end },
  -- after the receipt, so every picture above is the one it was
  -- Clausen notices the pause: back from it while she is on her call, and her line over her as she walks on
  { 'clausen-back', function() toBoss('keith', 0, 'walk'); steps(240); Game.In.bot = nil; steps(60); Game.setPause(true); Game.setPause(false); steps(24) end },
  -- three footprints out of the paint: a lead's, and Keith Man's, whose second step comes down on the gun leg
  { 'prints', function() tracks('ndg') end },
  { 'prints-keith', function() tracks('keith') end },
  -- Never Die Guy's back elbow, after everything above. The second jab lands on the die in front with another
  -- coming up behind; the third Hit with the way behind held is the elbow: its draw-back, the blow landing
  -- behind him, and after it, with him facing as he was. Then the same third Hit with nothing held, which is
  -- the hook in front as it always was, and the elbow once more with the gore on.
  { 'elbow-second-jab', function() standBetween(); twoJabs() end },
  { 'elbow-draws-back', function() hit({ left = true }); steps(2); assert(G.p.atk.pose == 'elbow' and G.p.dir == 1) end },
  { 'elbow-lands', function() blowLands(between.behind); steps(2) end },
  { 'elbow-after', function() steps(14); assert(G.p.st == 'atk' and G.p.dir == 1 and between.front.pips == 2) end },
  { 'elbow-or-the-hook', function() standBetween(); twoJabs(); hit(); blowLands(between.front); steps(2); assert(G.p.atk.pose == 'hook') end },
  { 'elbow-gore', function() standBetween(true); twoJabs(); hit({ left = true }); blowLands(between.behind); steps(22) end },
  -- ready with the other two leads, after everything above so that every picture above keeps its number
  { 'ready-ndg', function() G.gore = false; Game.In.bot = nil; Game.toReady(); G.pick = 0; G.t = 20 end },
  { 'ready-keith', function() G.pick = 2 end },
  -- the idles: each lead's at ready, by its parts, and each on the skyway before its first die
  { 'idle-ndg-pockets', function() Game.toReady(); G.pick = 0; steps(D.IDLE.wait + 12) end },
  { 'idle-ndg-back', function() steps(120) end },
  { 'idle-sug-drag', function() G.pick = 1; steps(D.IDLE.wait + 22) end },
  { 'idle-sug-smoke', function() steps(66) end },
  { 'idle-sug-rest', function() steps(100) end },
  { 'idle-keith-down', function() G.pick = 2; steps(D.IDLE.wait + 26) end },
  { 'idle-keith-roll', function() steps(20) end },
  { 'idle-keith-reach', function() steps(40) end },
  { 'idle-keith-cover', function() steps(16) end },
  { 'idle-keith-counted', function() steps(30) end },
  { 'idle-street-ndg', function() Game.startRun('ndg'); G.mode = 'play'; steps(D.IDLE.wait + 80) end },
  { 'idle-street-sug', function() Game.startRun('sug'); G.mode = 'play'; steps(D.IDLE.wait + 110) end },
  { 'idle-street-keith', function() Game.startRun('keith'); G.mode = 'play'; steps(D.IDLE.wait + 90) end },
  -- Boots: in from the side with Never Die Guy chosen, along the boot, behind him, sat while his back is
  -- turned and sat while he stands side on; then at the edge with each of the others
  { 'boots-in', function() G.cat = nil; Game.toReady(); G.pick = 0; steps(D.IDLE.wait + 70) end },
  { 'boots-brush', function() steps(108) end },
  { 'boots-behind', function() steps(60) end },
  { 'boots-sat-back', function() steps(26) end },
  { 'boots-sat-side', function() steps(170) end },
  { 'boots-edge-sug', function() G.pick = 1; steps(D.IDLE.wait + 200) end },
  { 'boots-edge-keith', function() G.pick = 2; steps(D.IDLE.wait + 70) end },
  -- the service lift in the stairwell, with Keith Man and Mr. Kevin: shut and dark with the wave just over, open
  -- and lit after the bell with the hall's bills at the screen's far edge, taken, the doors closing on the two of
  -- them, the ride, let out beside floor 3 with the Go, and shut behind them on the way to the Street door
  { 'lift-waits', function() lift('keith', -6); steps(3); liftIs('due') end },
  { 'lift-open', function() steps(LIFT.bell + LIFT.ajar + 4); liftIs('open') end },
  { 'lift-taken', function() Game.In.press('a'); steps(4); liftIs('in'); assert(G.p.st == 'ride', 'the press did not take the lift') end },
  { 'lift-closing', function() steps(LIFT.board - 2) end },
  { 'lift-ride', function() steps(LIFT.ajar + 6) end },
  { 'lift-lets-out', function() steps(LIFT.ride + LIFT.ajar); liftIs('out'); assert(G.p.st == 'free' and G.wave == LIFT.after + 1, 'the lift did not let the lead out a wave on') end },
  { 'lift-behind', function() walk(function() return G.lift.st == 'gone' end); steps(30) end },
  -- and left: Never Die Guy walks on down the hall, the doors halfway shut behind him, then shut and dark with
  -- the first of the hall's bills in his hand
  { 'lift-left', function() lift('ndg', 0); steps(LIFT.bell + LIFT.ajar + 4); walk(function() return G.lift.st == 'shut' end); steps(2) end },
  { 'lift-hall', function() steps(LIFT.ajar); liftIs('gone'); G.p.x = LIFT.bills[1][1]; G.p.y = LIFT.bills[1][2]; Game.In.bot = nil; steps(6); assert(G.bills == D.LADDER[LIFT.bill + 1], 'the hall paid nothing') end },
  -- and each of the others in the cab
  { 'lift-ndg', function() lift('ndg', 0); steps(LIFT.bell + LIFT.ajar + 4); Game.In.press('a'); steps(4); liftIs('in') end },
  { 'lift-sug', function() lift('sug', 0); steps(LIFT.bell + LIFT.ajar + 4); Game.In.press('a'); steps(4); liftIs('in') end },
  -- the save slots, as the handheld file has them. The slot screen: a slot in use, a damaged one and an empty
  -- one, with the line about the keeping at its foot; the empty one chosen; its initials, on the first letter and
  -- on the last; the Erase row, the choice of a slot, the card that asks, and the card for a damaged slot
  { 'slots', function()
    Game.setPause(false); G.slots = slotStore(); G.kept = { 'Kept on the card' }; G.mode = 'title'; Game.In.bot = nil; steps(1)
    press('a'); assert(G.mode == 'slots' and G.slotAt == 0, 'the title did not open the slots'); G.t = 40
  end },
  { 'slots-new', function() press('down'); press('down'); assert(G.slotAt == 2) end },
  { 'slots-initials', function() press('a'); assert(G.mode == 'name', 'an empty slot did not ask for initials'); steps(20); for _ = 1, 10 do press('up') end end },
  { 'slots-initials-last', function() press('a'); for _ = 1, 4 do press('up') end; press('a'); for _ = 1, 5 do press('down') end; assert(G.naming.at == 2) end },
  { 'slots-erase-row', function() press('b'); press('b'); press('b'); assert(G.mode == 'slots' and not G.naming, 'Jump did not go back to the slots'); press('down'); assert(G.slotAt == 3) end },
  { 'slots-erase-which', function() steps(20); press('a'); assert(G.erasing and G.slotAt == 0, 'the Erase row did not ask which') end },
  { 'slots-erase-card', function() steps(20); press('a'); assert(G.ask and G.ask.at == 0, 'no card asked first') end },
  { 'slots-erase-damaged', function() press('b'); assert(not G.ask and G.erasing); press('down'); steps(20); press('a'); press('down'); assert(G.ask and G.ask.n == 1 and G.ask.at == 1) end },
  -- a slot opened: ready with its best for the lead and its Practice row, the row chosen, and the list for
  -- Stitch-Up Girl, the room and every stage she has cleared; then for Keith Man, who has cleared one
  { 'slots-ready', function()
    -- down from Erase is the records board's row, the last, and down again comes round to the first slot
    press('b'); press('b'); assert(not G.erasing and G.slotAt == 3); press('down'); press('down'); assert(G.slotAt == 0); steps(20)
    press('a'); assert(G.mode == 'ready' and G.slot and G.slot.initials == 'KEV', 'the slot did not open at ready')
    G.pick = 0; press('right'); assert(G.pick == 1); G.t = 20
  end },
  { 'slots-ready-practice', function() press('down'); assert(G.readyAt == 1, 'Down did not choose Practice') end },
  { 'slots-list', function() press('a'); assert(G.mode == 'list' and #Game.Slot.practiceRows() == 6, 'the row did not open her list') end },
  { 'slots-list-short', function() press('b'); press('right'); steps(20); press('a'); assert(G.mode == 'list' and G.pick == 2 and #Game.Slot.practiceRows() == 2); press('down') end },
  -- a stage practised: its card, the street with Practice where the stage's number stands, and the fall that
  -- comes back to the list, with no continue asked
  { 'slots-practice-card', function() steps(20); press('a'); assert(G.mode == 'intro' and G.practice and G.stage == 0, 'the list did not start the stage'); steps(5) end },
  { 'slots-practice-stage', function() untilSo('play', function() return G.mode == 'play' end); Game.In.bot = Game.botPlayer; steps(300); Game.In.bot = nil end },
  { 'slots-practice-over', function()
    local p = G.p; p.hp = 0; p.st = 'dead'; p.t = 0; p.hookUsed = true
    untilSo('the list', function() return G.mode == 'list' end, 80); assert(G.continues == 0); G.t = 20
  end },
  -- the practice room and its cart. The way in, by the buttons: the list's first row, the card, the room as it
  -- opens, and its two dice in at the shutter
  { 'cart-card', function() press('up'); assert(G.listAt == 0); press('a'); assert(G.mode == 'intro' and G.stage == #D.STAGES, 'the list did not open the room'); steps(5) end },
  { 'cart-room', function() untilSo('play', function() return G.mode == 'play' end); steps(2); assert(G.cart and G.bills == 0) end },
  { 'cart-two-dice', function() untilSo('two dice', function() return #G.foes == 2 and G.foes[2].x < D.W - 30 end, 900) end },
  -- a jab lands and rolls it a short way; the combo's last hit sends it far; it meets the wall, and rests clear of it
  { 'cart-jab', function() room('ndg', 20); Game.In.press('a'); untilSo('a jab on the cart', function() return G.cart.v > 0 end, 20) end },
  { 'cart-jab-rests', function() untilSo('rest', function() return G.cart.v == 0 and G.cart.rest >= CART.tick * CART.last end); assert(math.abs(G.cart.x - CART.x - 10.5) < 0.01, 'a jab did not roll it its short way') end },
  { 'cart-finisher', function() room('ndg', 20); comboOnCart(); steps(8) end },
  { 'cart-wall', function() untilSo('the wall', function() return G.cart.v < 0 end); assert(G.cart.x == CART.walls[2]) end },
  { 'cart-rests-clear', function() untilSo('rest', function() return G.cart.v == 0 end); assert(CART.walls[2] - G.cart.x >= CART.clear, 'it rests too near the wall'); steps(CART.tick * CART.last) end },
  -- a die with the cart between it and the lead winds up at the cart, sends it back, and it hits the lead who stands there
  { 'cart-die-winds', function() room('ndg', 28); roomDie(G.cart.x + 30, 0); untilSo('the wind', function() return G.foes[1].st == 'wind' end); steps(8) end },
  { 'cart-sent-back', function() untilSo('the swing', function() return G.cart.v < 0 end); steps(2); assert(G.cart.v <= -(CART.back - CART.slow * 3)) end },
  { 'cart-hits-the-lead', function() local hp = G.p.hp; untilSo('the hit', function() return G.p.hp < hp end, 60); assert(G.p.hp == hp - CART.dmg) end },
  -- the lead catches it on its way back, with Stitch-Up Girl; and Keith Man and Mr. Kevin with the cart sent, a die in its way
  { 'cart-caught', function()
    room('sug', 30); local c = G.cart; c.v = -CART.back
    untilSo('the cart in reach', function() return c.x - G.p.x <= 34 end, 60)
    Game.In.press('a'); untilSo('the catch', function() return c.v > 0 end, 12)
    assert(G.p.hp == G.p.maxHp, 'the cart hit her before she caught it')
  end },
  { 'cart-hits-a-die', function()
    room('keith', 20); local f = roomDie(G.cart.x + 70, 999); comboOnCart()
    untilSo('the die hit', function() return f.pips < 3 end, 80); assert(#G.cart.hit == 1)
  end },
  { 'cart-paused', function() Game.setPause(true) end },
  -- the die with a chipped corner, on Jersey Avenue with Never Die Guy: at its place while he walks his line; then
  -- with him on its row, its wind, its fast die, the hand held out empty, the reach behind its back with the second
  -- die in the hand, and the slow die. He steps a little off the row once it winds, so the two go by
  { 'chip-stands', function() Game.setPause(false); chip('ndg', 150, -26); steps(4); assert(chipped and chipped.st == 'walk' and #G.shots == 0, 'it threw at a lead on his line') end },
  { 'chip-winds', function() chip('ndg', 100, 0); untilSo('its wind', function() return chipped.st == 'wind' end, 10); steps(12) end },
  { 'chip-fast-die', function() untilSo('its first die', function() return chipDice(1) ~= nil end, 60); G.p.y = CHIP.y - 9; steps(8) end },
  { 'chip-empty-hand', function() untilSo('the empty hand', function() return chipped.st == 'strike' and chipped.shot == 0 and chipped.t == D.FOES.tosser.act + 24 end, 60) end },
  { 'chip-reaches-back', function() untilSo('the reach', function() return chipped.st == 'wind' and chipped.shot == 1 and chipped.t == 20 end, 80) end },
  { 'chip-slow-die', function() untilSo('its second die', function() return chipDice(2) ~= nil end, 60); steps(16) end },
  -- the stand-in that stays for it, with Stitch-Up Girl: the first die of the last throw jumped, the second sent
  -- back, both pickups on the floor, and both taken
  { 'chip-first-jumped', function() chip('sug', 100, 0); Game.In.bot = Game.botHunter; untilSo('the jump', function() return chipped.pips == 1 and G.p.z > 6 and chipDice(1) ~= nil end, 2000) end },
  { 'chip-second-sent-back', function() untilSo('the die sent back', function() local s = chipDice(2); return s ~= nil and s.hero end, 600); steps(4) end },
  { 'chip-pays-both', function() untilSo('the two pickups', function() return G.chipPaid end, 200); steps(16); assert(#G.items == 2 and chipped.returned, 'it did not pay both') end },
  { 'chip-taken', function() untilSo('the pickups taken', function() return #G.items == 0 end, 600); assert(G.bills == D.LADDER[CHIP.falls + 1] + D.LADDER[CHIP.returned + 1], 'the two were not taken'); steps(6) end },
  -- the taker, on Jersey Avenue with Never Die Guy: its wave opens with a dollar on the floor; it walks to the bill
  -- and not to him; the bill under its arm; and off by the nearer edge with it. Then with Stitch-Up Girl in its way:
  -- one jab, and the dollar is on the floor again where it stood
  { 'taker-wave-opens', function() taker('ndg'); steps(30); assert(#G.items == 1 and G.items[1].val == 1, 'no dollar was laid') end },
  { 'taker-walks-to-the-bill', function() untilSo('the taker near the bill', function() local f = takerIn(); return f ~= nil and f.x - G.items[1].x < 30 end, 600) end },
  { 'taker-bill-under-arm', function() untilSo('the bill under its arm', function() return theTaker.holds > 0 end, 300); steps(40) end },
  { 'taker-leaves', function() untilSo('the edge', function() return theTaker.x > G.cam + D.W - 14 end, 300); assert(theTaker.holds > 0 and G.kos == 0, 'it did not leave with the bill') end },
  { 'taker-wave-over', function() untilSo('the wave over', function() return not G.locked end, 300); steps(20); assert(G.kos == 0 and G.bills == 0, 'the wave did not end without it') end },
  { 'taker-struck', function()
    taker('sug')
    untilSo('the bill under its arm', function() local f = takerIn(); return f ~= nil and f.holds > 0 end, 900)
    steps(20)
    local f, p = theTaker, G.p
    p.x = f.x + f.dir * 20; p.y = f.y; p.dir = -f.dir
    Game.In.press('a')
    untilSo('the jab landing', function() return not f.taker end, 60)
    steps(5)
    assert(f.holds == 0 and #G.items == 1 and G.items[1].val == 1, 'it did not drop the dollar')
  end },
  { 'taker-a-roller-now', function() untilSo('the die on its feet', function() return theTaker.st == 'walk' and G.items[1] and G.items[1].z == 0 end, 200); G.p.x = G.cam + 60; G.p.inv = 9999; steps(50); assert(theTaker.holds == 0 and #G.items == 1, 'it took the dollar again') end },
  -- the die under a crate, in the stairwell's hall with Never Die Guy: a crate while he is short of it; up on its
  -- feet and after him once he is past it and faces away; up and still at his back; flat when he turns round; then
  -- one jab, the crate's crack and word, and a Roller standing there
  { 'crate-flat', function() crate('ndg'); steps(20); assert(crated and crated.crate and not crated.up, 'it was up before he came by') end },
  { 'crate-follows', function() while G.p.x < CRATE.x + 70 do hold('right', 1) end; assert(crated.up and crated.moving, 'it did not follow him') end },
  { 'crate-follows-on', function() hold('right', 12); assert(crated.up and crated.moving, 'it did not follow him') end },
  { 'crate-at-his-back', function() untilSo('his back', function() return crated.up and not crated.moving end, 600); steps(10) end },
  { 'crate-he-turns', function() hold('left', 1); steps(10); assert(not crated.up and crated.crate, 'it stayed up with him facing it') end },
  { 'crate-breaks', function()
    local f, p, lay = crated, G.p, #G.items
    p.x = f.x - 20; p.y = f.y; p.dir = 1
    Game.In.press('a')
    untilSo('the jab landing', function() return not f.crate end, 60)
    steps(2)
    assert(f.st == 'stand' and f.pips == CRATE.pips and #G.items == lay, 'the crate did not leave a Roller with its pips and nothing else')
  end },
  { 'crate-a-roller-stands', function() steps(24); assert(crated.st == 'stand', 'it did not stand there') end },
  -- the wind on the bridge: dollars, a heal and a shell on the deck of its stretch; the scrap sets out from the near
  -- edge and crosses; a beat later the dollars slide the same way; they lie against the rail's edge of the floor with
  -- the heal and the shell where they were; and he walks up and takes one from there
  { 'wind-bills-lie', function() bridge('ndg'); steps(10); assert(not G.gust and #G.items == 6, 'the deck is not as it was laid') end },
  { 'wind-scrap-sets-out', function() gust(); steps(9); assert(G.gust and G.gust.t == 9, 'no gust came') end },
  { 'wind-scrap-crosses', function() steps(15); assert(G.gust.t < WIND.beat and not atRail() and windy[1].y == 202, 'a dollar moved before the beat') end },
  { 'wind-bills-slide', function() steps(14); assert(windy[1].blown and windy[1].y < 202, 'the dollars did not start') end },
  { 'wind-bills-slide-on', function() steps(14); assert(windy[1].blown and not G.gust, 'the scrap is still out, or the dollars have stopped') end },
  { 'wind-at-the-rail', function()
    untilSo('the rail', atRail, 200); steps(6)
    assert(windy.heal.y == 208 and windy.shell.y == 186 and #G.items == 6 and G.bills == 0, 'the wind moved something that is not a dollar')
  end },
  { 'wind-he-takes-one', function()
    local p = G.p
    p.x = 600; p.y = 176; p.dir = 1
    for _ = 1, 120 do if G.bills > 0 then break end; hold('up', 1) end
    assert(G.bills == 1 and #G.items == 5, 'he could not take the dollar from the rail')
    steps(8)
  end },
  -- the title plays itself, as the handheld file has it, with the gore on as that file comes. The title a step
  -- before it does; the first play, Never Die Guy on the skyway; the second, Stitch-Up Girl in the stairwell, in
  -- the fight and at the clear she reaches inside the forty seconds; the third, Keith Man and Mr. Kevin on
  -- Jersey Avenue; and the title again on the step somebody presses Hit
  { 'alone-title', function()
    Game.setPause(false); Game.In.bot = nil
    G.demos = true; G.gore = true; G.mode = 'title'; G.t = 0; G.alone = 0; G.played = 0; G.pick = 1
    steps(D.DEMO.wait - 1); assert(G.mode == 'title' and not G.demo, 'the title played itself early')
  end },
  { 'alone-ndg', function() steps(1); assert(G.demo and G.lead == 'ndg' and G.stage == 0, 'the title did not play itself'); steps(760) end },
  { 'alone-sug', function()
    untilSo('the end of the first play', function() return not G.demo end, D.DEMO.most + 2)
    steps(D.DEMO.wait); assert(G.demo and G.lead == 'sug' and G.stage == 1, 'the second play is not hers in the stairwell'); steps(1500)
  end },
  { 'alone-clear', function() untilSo('her clear', function() return G.mode == 'clear' and G.clearT > 60 end, D.DEMO.most); assert(G.demo, 'the play ended before its clear') end },
  { 'alone-keith', function()
    untilSo('the end of the second play', function() return not G.demo end, 400)
    steps(D.DEMO.wait); assert(G.demo and G.lead == 'keith' and G.stage == 2, 'the third play is not theirs on the avenue'); steps(630)
  end },
  { 'alone-pressed', function() Game.In.press('a'); steps(1); assert(G.mode == 'title' and not G.demo and G.pick == 1, 'the press did not give the title back with the lead chosen as she was'); G.t = 40 end },
  -- the sound test, as the handheld file's Settings has it: the card with its six rows, the row chosen on the
  -- first sound, on a tune, and the card with the line about the keeping under it
  { 'sound-test-card', function()
    G.demos = false; G.gore = false; G.soundTest = true
    Game.startRun('ndg'); G.mode = 'play'; Game.In.bot = nil; steps(30)
    Game.In.press('start'); steps(1); Game.In.press('down'); steps(1); Game.In.press('a'); steps(1)
    assert(G.paused and G.menu == 'settings' and #Game.menuRows() == 6, 'Settings has no sixth row')
  end },
  { 'sound-test', function() for _ = 1, 4 do Game.In.press('down'); steps(1) end; assert(G.testing and Game.soundName(G.testAt) == 'Swing', 'the row is not chosen'); Game.In.press('a'); steps(1) end },
  { 'sound-test-tune', function() Game.In.press('left'); steps(1); assert(Game.soundName(G.testAt) == 'Tune boss'); Game.In.press('a'); steps(1) end },
  { 'sound-test-kept', function() G.t = 0; G.kept = { 'Kept on the card' } end },
  -- the run kept at each stage door, and the banked bills (cloud task 83). The slot screen with what a slot's
  -- runs have banked; ready as the kept run's, with Resume, the run's stage and New run; the New run row
  -- chosen; the card that asks, with the take-home that goes with the run; the stage's card with the door's
  -- word, written and not; the receipt's three lines, with a lead whose name takes one line and one whose
  -- name takes two; the game over's three lines; and the slot screen after the fall has banked
  { 'run-slots', function()
    Game.setPause(false); G.slots = runStore(); G.slot = nil; G.kept = { 'Kept on the card' }; G.mode = 'title'; Game.In.bot = nil; steps(1)
    press('a'); assert(G.mode == 'slots' and G.shelf[1].bills == 214 and G.shelf[1].run.stage == 3, 'the slot does not hold its bills and its run'); G.t = 40
  end },
  { 'run-ready', function()
    steps(20); press('a')
    assert(G.mode == 'ready' and G.pick == 1 and table.concat(Game.Slot.readyList(), ' ') == 'resume fresh list', 'the slot did not open on its run')
    press('left'); assert(G.pick == 1, 'ready let the kept run change its lead'); G.t = 20
  end },
  { 'run-ready-new', function() press('down'); assert(G.readyAt == 1) end },
  { 'run-card', function() steps(20); press('a'); assert(G.ask and G.ask.what == 'fresh' and G.ask.at == 0, 'New run did not ask first') end },
  { 'run-card-new', function() press('down'); assert(G.ask.at == 1) end },
  { 'run-door', function()
    press('b'); assert(not G.ask and G.slot.run, 'Jump did not keep the run'); press('up'); steps(20); press('a')
    assert(G.mode == 'intro' and G.stage == 2 and G.door == true and G.bills == 38 and G.spent == 5, 'Resume did not open the third stage from its door'); steps(5)
  end },
  { 'run-door-not-saved', function() G.door = false end },
  { 'run-receipt', function() G.door = true; G.mode = 'end'; G.endT = 200; G.t = 0; G.bills = 57; G.kos = 92; G.frames = 16924 end },
  { 'run-receipt-keith', function() G.lead = 'keith' end },
  { 'run-over', function() G.lead = 'sug'; G.mode = 'over'; G.endT = 60; G.t = 0; Game.Slot.settle(false) end },
  { 'run-slots-banked', function()
    press('a'); assert(G.mode == 'ready' and not G.slot.run and G.slot.bills == 271, 'the fall did not bank the bills and close the run')
    G.slot = nil; Game.Slot.toSlots(); G.t = 40
  end },
  -- the records board (cloud task 84). The slot screen with its last row chosen; the board with a lead's ten;
  -- a lead with three, whose other lines are open; the tag team, whose name takes the small face, with one;
  -- a board whose file cannot be read; the title's own showing of it, with the title's word in the arrows'
  -- place; and the receipt saying where the clear placed, under the name of two lines
  { 'board-row', function()
    Game.setPause(false); G.slots = boardStore(); G.slot = nil; G.kept = { 'Kept on the card' }; G.mode = 'title'; Game.In.bot = nil; steps(1)
    press('a'); assert(G.mode == 'slots' and G.slotAt == 0, 'the title did not open the slots')
    press('up'); assert(G.slotAt == Game.Slot.rows() - 1 and Game.Slot.rows() == 5, 'Up from the first slot did not go round to the last row'); G.t = 40
  end },
  { 'board', function()
    steps(20); press('a')
    assert(G.mode == 'board' and G.boardAt == 0 and #Game.Slot.boardLines(G.board, 'ndg') == 10 and #G.board.lines == 15, 'the last row did not open the board with its ten')
  end },
  { 'board-three', function() press('right'); assert(G.boardAt == 1 and #Game.Slot.boardLines(G.board, 'sug') == 3) end },
  { 'board-one', function() press('right'); assert(G.boardAt == 2 and #Game.Slot.boardLines(G.board, 'keith') == 1) end },
  { 'board-damaged', function()
    press('b'); assert(G.mode == 'slots', 'Jump did not go back to the slots'); boardCut = true
    steps(20); press('a'); assert(G.mode == 'board' and G.board == 'damaged', 'a board cut off halfway did not read as damaged'); press('right')
  end },
  { 'board-title', function()
    boardCut = false; G.mode = 'title'; G.demos = true; G.turns = 1; G.shown = 0; G.alone = D.DEMO.wait - 1; steps(1)
    assert(G.mode == 'board' and G.show and G.boardAt == 0, 'the title, left alone for its second turn, did not show the board'); steps(39)
  end },
  { 'board-receipt', function()
    press('a'); assert(G.mode == 'title' and not G.show, 'a press did not give the title back'); G.demos = false
    steps(5); press('a'); press('down'); steps(20); press('a'); assert(G.mode == 'ready' and G.slot and G.slot.initials == 'KEV', 'the first slot did not open')
    G.lead = 'keith'; G.mode = 'end'; G.endT = 200; G.t = 0; G.bills = 205; G.spent = 5; G.kos = 88; G.frames = 14020; G.continues = 0; G.placed = 2
  end },
  { 'board-receipt-tenth', function() G.lead = 'ndg'; G.placed = 10 end },
}
local at, canvas = 0, nil

function love.load()
  love.graphics.setDefaultFilter('nearest', 'nearest')
  canvas = love.graphics.newCanvas(D.W, D.H)
  Draw.load(); Sound.load(); Game.Sfx = Sound
  Game.In.read = function() return (Input.read()) end
  -- the pause has its fourth row, as the handheld's own main file gives it; here it closes nothing
  G.onClose = function() end
  -- and the practice room, first on a slot's practice list; the slots come with their scenes
  G.rooms = true
  for i = 1, #D.sounds do Sound.play(D.sounds[i]) end
  for i = 1, #D.songs do Sound.music(D.songs[i]) end
  Sound.hush(true); Sound.setMuted(true); Sound.music(nil)
end

function love.draw()
  at = at + 1
  local scene = scenes[at]
  if not scene then love.event.quit(); return end
  scene[2]()
  love.graphics.setCanvas(canvas)
  love.graphics.clear(0, 0, 0, 1)
  Draw.render()
  love.graphics.setCanvas()
  love.graphics.clear(0, 0, 0, 1)
  love.graphics.draw(canvas, 64, 16, 0, 2, 2)
  love.graphics.captureScreenshot(string.format('%02d-%s.png', at, scene[1]))
  print('drew ' .. scene[1])
end
