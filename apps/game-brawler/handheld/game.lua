-- The game's rules: src/50-game.js carried into Lua, a function for a
-- function and in the same order, so the two can be held side by side.
-- Change a rule in the JavaScript first, then here; test/parity.sh plays both
-- from the same seed and names the first step where they part.
--
-- Nothing here draws or makes a sound: the sound is whatever M.Sfx is set to,
-- and the buttons are whatever fills M.In. The tables of leads, dice, escorts
-- and waves come from baked.lua, which the build writes from the web game.
local D = require('baked')
local rng = require('rng')

local floor, abs, max, min, sin = math.floor, math.abs, math.max, math.min, math.sin
local W = D.W
local FLOOR_TOP, FLOOR_BOT = D.FLOOR_TOP, D.FLOOR_BOT
local GRAV, LADDER, CHAMBERS, DASH, DRUM, BELOW = D.GRAV, D.LADDER, D.CHAMBERS, D.DASH, D.DRUM, D.BELOW
local HEROES, LEADS, FOES, BOSSES, WORDS, STAGES, C = D.HEROES, D.LEADS, D.FOES, D.BOSSES, D.WORDS, D.STAGES, D.C
local MEETS = D.MEETS
-- The vending machine: where it stands, what its one thing costs, and its sign.
local MACHINE = D.MACHINE
-- The service lift: the stage it is on, the wave it waits for, where it is taken and where it lets out, and its counts.
local LIFT = D.LIFT
-- The practice room and its cart: see ROOM in src/40-stages.js and CART in
-- src/50-game.js. The room is one place past the run's last stage.
local CART, CART_TURNS, ROOM = D.CART, D.CART_TURNS, D.ROOM
-- The die with a chipped corner: see CHIP in src/50-game.js. Where it stands, its two dice,
-- its counts, and its two test pickups as places on the ladder (counted from 0 there).
local CHIP = D.CHIP
-- The taker, the one Roller with an interest in the money: see TAKER in src/50-game.js. The bill
-- laid for it as a place on the ladder (counted from 0 there), how near a bill it takes it, how
-- fast it goes with one, and how far past the screen's edge it is gone.
local TAKER = D.TAKER
-- The die under a crate, in the stairwell's hall: see CRATE in src/50-game.js. Where it lies, the
-- Roller under it, how far past it the lead is when it first gets up, how near it comes, and
-- its two waits once the crate is broken.
local CRATE = D.CRATE
-- The wind on the bridge: see WIND in src/50-game.js. When the gusts come on the game's clock,
-- the scrap's start on the bills, how fast the scrap and a bill go, and where each stops.
local WIND = D.WIND
local PLACES, PRACTICE = {}, #D.STAGES
for i = 1, #D.STAGES do PLACES[i] = D.STAGES[i] end
PLACES[PRACTICE + 1] = ROOM
local H, PAINT, TALK, HEAD = D.H, D.PAINT, D.TALK, D.HEAD
-- A Tosser's die, punched back: how fast it returns, what it costs the die it meets, and how long it flies.
local PUNCHED = D.PUNCHED
-- One round of 4-5-6, on the bridge: the web game's table. The faces that pay in
-- that order, the bill's place on the ladder (counted from 0 there), a beat
-- between the faces, how long they stay once they have paid, and how far over
-- the spot they stand.
local ROUND = D.ROUND
-- The bowl: what a die thrown by a combo's last hit costs the first other die
-- it meets on its row, and how far across the row the two may stand apart.
local BOWL = D.BOWL
-- The bus's passengers, for how long they look at a heavy blow. The drawing has the rest of them.
local RIDERS, POSTER = D.RIDERS, D.POSTER
-- The settings: the speeds and the whole layouts. The rules read neither; the main file and the buttons do.
local RATES, RATE_NAMES, LAYOUTS = D.RATES, D.RATE_NAMES, D.LAYOUTS
local IDLE, BOOTS, READY = D.IDLE, D.BOOTS, D.READY

local M = {}
M.CALM = false
-- The save slots: their words and where their screens sit (SLOTS in src/50-game.js), and
-- their rules, which hang on one table. The rules are further down, after ready.
local SLOT, SLOTS = {}, D.SLOTS
M.Slot = SLOT
-- The kept run: its facts, the names of what a run pays or shows once, its words and where
-- ready's pieces stand while a slot holds one (RUN in src/50-game.js). Its rules hang on SLOT.
local RUN = D.RUN
-- The sound, until the main file gives the real one.
M.Sfx = { play = function() end, music = function() end, hush = function() end, muted = false }
function M.Sfx.setMuted(m) M.Sfx.muted = m end

local function clamp(v, a, b) if v < a then return a elseif v > b then return b end return v end
local function sign(v) if v < 0 then return -1 end return 1 end
local function round(v) return floor(v + 0.5) end
M.clamp, M.sign, M.round = clamp, sign, round

local function keep(list, test)
  local out = {}
  for i = 1, #list do if test(list[i]) then out[#out + 1] = list[i] end end
  return out
end

local G = {
  mode = 'title', t = 0, stop = 0, shake = 0, cam = 0, stage = 0, lead = 'ndg', pick = 0,
  bills = 0, kos = 0, frames = 0, continues = 0, paused = false,
  p = nil, kev = nil, foes = {}, items = {}, props = {}, shots = {}, fx = {},
  wave = 0, waves = {}, locked = false, queue = {}, spawnT = 0, maxOn = 3, maxAtk = 2, go = 0, clearT = 0, count = 0,
  -- the gate in the floor and the phone on it, while Clausen has either out,
  -- and whether she has told her call that this run came back from a pause
  gate = nil, phone = nil, told = false,
  boss = nil, rnd = rng(1), nextId = 1, introT = 0, endT = 0, dome = 0,
  -- the sparks round the dome's rim, for the steps they are held (the drum)
  rim = 0,
  -- downstairs: the steps until a heavy knockout is heard from below, and whether they have knocked this run
  echoT = 0, knocked = false,
  -- the pause: which card is up and which row is chosen (counted from 0)
  menu = 'pause', at = 0,
  -- the settings, as places in RATES and LAYOUTS counted from 0 (the sound's is Sfx.muted),
  -- and whoever keeps them, told when one changes
  speed = 0, buttons = 0, onSettings = nil,
  -- the gore setting, and the paint while it is on: the drops in the air, the
  -- stains on this stage's floor, and the dice the paint throws; then the
  -- lead's shoes: the prints they still have paint for, and where the walk was
  -- when a foot last came down
  gore = false, drops = {}, stains = {}, spill = rng(2), tread = 0, pace = 0,
  -- Stitch-Up Girl's head while it is off her shoulders (where it hangs, which way
  -- it faces, how far along the look is, whose swing it was), and whether this
  -- run has had the look. The drawing reads them, and no rule does
  head = nil, parted = false,
  -- whoever can close the game: the main file sets it, and the pause has its
  -- fourth row only where it is set
  onClose = nil,
  -- what Settings says about the keeping: a line or more, shown one at a time
  -- under the card. The main file sets it from keep.lua, since a console may
  -- refuse to keep a file; the web game is a page, and never sets it
  kept = nil,
  -- the one exchange of a run (TALK): whether Mr. Kevin has asked, and Keith Man's
  -- answer while it is owed
  asked = false, owed = nil,
  -- the idles: the steps nothing has been asked for, at ready or on a quiet street, the
  -- idle while one is on, and how many have begun. The drawing reads them, and no rule does
  still = 0, idle = nil, mused = 0,
  -- Boots, the black cat at ready, once he has come in. The drawing reads him, and no rule does
  cat = nil,
  -- the round of 4-5-6: how many of its three have gone out in order (less than
  -- nothing while no round is on), and the payout while its faces are up
  round = -1, payout = nil,
  -- the vending machine, on the stage that has it, and whether its one thing was bought this run
  machine = nil, bought = false,
  -- the service lift, on the stage that has it: how far along it is (`st`) and for how many steps
  lift = nil,
  -- the practice room. `rooms`: whether a slot's practice list opens with the room, which
  -- the main file sets and the page never does. `practice`: whether the outing under way
  -- is a practice, and `drill` the place it is in (counted from 0): the room, or a stage
  -- the slot's lead has cleared. `cart`: the cart, in the room and nowhere else
  rooms = false, practice = false, drill = #D.STAGES, cart = nil,
  -- the save slots (SLOTS). `slots`: whoever keeps them, which the main file sets and the
  -- page never does: it reads a slot's text, writes it, erases it and sets a damaged one
  -- aside. `shelf`: the slots as they were last read, each one false for nothing, the
  -- word for a damaged one, or what it holds. `slot`: the one that is open. Then the
  -- slot screen: its chosen row (counted from 0), whether a slot is being picked to
  -- erase, the initials while they are being set, and the card that asks before
  -- something is lost. Then ready's chosen row, Head out or Practice, and the practice
  -- list's
  slots = nil, shelf = {}, slot = nil, slotAt = 0, erasing = false, naming = nil, ask = nil, readyAt = 0, listAt = 0,
  -- the records board (D.BOARD). `board`: the board as it was last read, its lines, or the
  -- word for a file that cannot be read. `boardAt`: the lead whose ten are up, counted
  -- from 0. `show`: the title's own showing of it while that is on, `shown` how many there
  -- have been, and `turns` how many turns the title has taken by itself, its plays and its
  -- showings. `placed`: where this run's clear stands among its lead's ten, or 0
  board = nil, boardAt = 0, show = nil, shown = 0, turns = 0, placed = 0,
  -- the die with a chipped corner: whether this run's has been put down and has paid
  chipPaid = false,
  -- the run's money and its claim (RUN): what the street has sold this run, whether the run can
  -- still earn a Turbo mark, the outing's seed, whether the run was written at this stage's
  -- door (nil where there is nothing to say), and whether its bills have been banked
  spent = 0, turbo = false, seed = 1000, door = nil, settled = false,
  -- where the last blow that knocked landed, and the step at which looking at
  -- it ends. The bus's passengers read it, in the drawing; no rule does
  blow = nil,
  -- how far the blows nearby have brought the avenue's top poster off its wall,
  -- and the step before which the blow that last moved it may still be landing.
  -- The poster's drawing reads the count; no rule of the fight reads either
  peel = 0, peelRest = 0,
  -- the tune the game has asked for, so that whoever plays another over it can put it back
  tune = nil,
  -- the title's own play (DEMO). `demos`: whether a title left alone plays itself, which the
  -- main file sets and the page never does. `alone`: the steps the title has been left
  -- alone. `demo`: the play while it is on. `played`: how many there have been
  demos = false, alone = 0, demo = nil, played = 0,
  -- the sound test (soundList). `soundTest`: whether Settings has the row, which the main
  -- file sets and the page never does. `testAt`: the sound or tune chosen in the list,
  -- counted from 0. `testing`: whether the room is turned up for it, which it is while
  -- the row is chosen
  soundTest = false, testAt = 0, testing = false,
}
M.G = G

-- ---- the buttons -----------------------------------------------------------
local NAMES = { 'left', 'right', 'up', 'down', 'a', 'b', 's', 'd', 'start', 'mute' }
-- The buttons that act. The four ways only say where to walk.
local ACTING = { 'a', 'b', 's', 'd', 'start' }
local In = { held = {}, hit = {}, q = {}, prev = {}, wait = {}, fresh = false, bot = nil, read = nil }
-- Let go of every held button. The main file gives the real one.
function In.clear() end
M.In = In
function In.press(k) In.q[k] = true end
-- His rule for a held button: after a pause closes, a button that was held is
-- not a press until it has been let go. The close of a pause calls this. What
-- is held at that moment waits, and so does whatever the next reading finds
-- held; the press that closed the pause is spent with it. A button that waits
-- reads as up until it is let go or pressed afresh. The four ways are left
-- alone, so a walk goes on.
function In.letGo()
  for i = 1, #ACTING do
    local k = ACTING[i]
    if In.held[k] then In.wait[k] = true end
    In.hit[k] = false
  end
  In.fresh = true
end
function In.poll()
  local dev = In.read and In.read() or {}
  local bot = In.bot and In.bot() or nil
  local held, hit = {}, {}
  for i = 1, #NAMES do
    local k = NAMES[i]
    held[k] = (dev[k] or (bot and bot[k])) and true or false
  end
  for i = 1, #ACTING do
    local k = ACTING[i]
    if In.fresh and held[k] then In.wait[k] = true
    elseif In.wait[k] and (not held[k] or In.q[k]) then In.wait[k] = false end
    if In.wait[k] then held[k] = false; In.q[k] = false end
  end
  In.fresh = false
  for i = 1, #NAMES do
    local k = NAMES[i]
    hit[k] = (In.q[k] or (held[k] and not In.prev[k])) and true or false
  end
  In.prev = held; In.held = held; In.hit = hit; In.q = {}
end

local function rint(a, b) return a + floor(G.rnd() * (b - a + 1)) end
local function pickOf(list) return list[floor(G.rnd() * #list) + 1] end

-- The tune for where the game is, or none. Every rule asks through here, so the game knows
-- what it asked for last (G.tune). The title's own play has no tune.
local function tune(name)
  if G.demo then name = nil end
  G.tune = name
  M.Sfx.music(name)
end

-- ---- the head left behind ------------------------------------------------------
-- Stitch-Up Girl's alone, and once a run. A dash begun in the last steps of an
-- escort's wind, from inside its swing, leaves her head where she stood. The
-- body goes, the swing passes under the head, one stitch pulls taut from her
-- collar to it, the head is back on, and the bow after it. It is a look and
-- nothing else: no rule reads G.head or G.parted, and the dash is exactly as
-- safe as it was (DASH.safe). A swing that catches her all the same puts the
-- head back at once, and the look waits for a dodge that works. HEAD is its
-- numbers, in steps: how near its end the wind must be, how long the stitch is
-- held, how long the bow hangs after the head is on.

-- A dash begins: is this the one? Only an escort's swing asks, never its rush,
-- its spin, its leap, a die's jab or Clausen's gate.
local function leaveHead(p)
  local f = G.boss
  if p.kind ~= 'sug' or G.parted or G.head or not f or f.boss == 'clausen' or f.st ~= 'wind' then return end
  local b, fwd = BOSSES[f.boss], (p.x - f.x) * f.dir
  if (f.hp <= f.maxHp / 2 and b.wind - 8 or b.wind) - f.t > HEAD.late then return end
  if fwd < b.near or fwd > b.reach + 8 or abs(p.y - f.y) > 13 then return end
  G.head = { x = p.x, y = p.y, dir = p.dir, st = 'off', t = 0, of = f }
end

local function updHead()
  local hd, s = G.head, G.p.st
  if not hd then return end
  -- hit or off her feet, she has her head again at once
  if s == 'hurt' or s == 'fall' or s == 'down' or s == 'getup' or s == 'dead' then G.head = nil; return end
  if hd.st == 'off' then
    -- it hangs there until the swing is spent and the dash is over
    local f = hd.of
    local swinging = not f.gone and (f.st == 'wind' or (f.st == 'hit' and f.t <= BOSSES[f.boss].act))
    if not swinging and s ~= 'dash' then hd.st = 'taut'; hd.t = 0; G.parted = true; M.Sfx.play('thread') end
    return
  end
  hd.t = hd.t + 1
  if hd.st == 'taut' and hd.t >= HEAD.taut then hd.st = 'bow'; hd.t = 0
  elseif hd.st == 'bow' and hd.t >= HEAD.bow then G.head = nil end
end

-- ---- the drum -----------------------------------------------------------------
-- While their shield is up and the gun leg has not fired, a press of Hit is
-- Keith Man's knuckles on the inside of the dome: a tink, a tink, and for a
-- third the shield's buzz and white sparks round its rim. DRUM is the web
-- game's table: the steps of the special a press counts in, the taps, and how
-- long a fist and the sparks are held. It is a noise and a look and nothing
-- else: no number of the fight reads it, it throws no dice, and it leaves no
-- swing waiting behind it. One call a step, the steps a blow stops the fight
-- on among them.
local function drum(p)
  if p.tapT > 0 then p.tapT = p.tapT - 1 end
  if G.rim > 0 then G.rim = G.rim - 1 end
  if not In.hit.a or p.kind ~= 'keith' or p.st ~= 'spec' or p.t < DRUM.from or p.t > DRUM.to or p.taps >= DRUM.taps then return end
  p.taps = p.taps + 1; p.tapT = DRUM.held
  if p.taps < DRUM.taps then M.Sfx.play('tink') else G.rim = DRUM.rim; M.Sfx.play('buzz') end
end

-- ---- downstairs ----------------------------------------------------------------
-- The stairwell has somebody a floor down, who is never seen and never named
-- (a stage's `downstairs`). A knocking blow that puts a die out is heard again
-- from below BELOW.echo steps on, one at a time, and once a run, BELOW.knock
-- steps into the stage's clear, whoever it is bangs three times on their
-- ceiling. BELOW is the web game's table. Sound alone: nothing is drawn, no
-- word is shown, no rule reads it and it throws no dice.
local function thump() if PLACES[G.stage + 1].downstairs and G.echoT == 0 then G.echoT = BELOW.echo end end
local function knocks() if PLACES[G.stage + 1].downstairs and not G.knocked then G.knocked = true; M.Sfx.play('knocks') end end

-- ---- the paint ---------------------------------------------------------------
-- The gore setting, which is off until Settings turns it on. A blow that lands
-- throws paint the way it was going: drops that fly, fall, and stay where they
-- land, flat and in the one red, until the stage is over. A blow that takes
-- someone off their feet lays a slash of it along the floor at once, and
-- whoever is put down for good lies in a pool of it. It is a look and nothing
-- else: no rule reads it, and it throws dice of its own (G.spill), never the
-- game's, so a run goes the same way with it on or off. PAINT is the web
-- game's table: how many drops a blow throws and how fast, how long a slash,
-- how wide a pool, the most the air and a floor hold, and the prints a lead
-- walks out of a pool.
local function streakLen(fast) return round(2 + fast * 3) end
local function poolHalf(who)
  if who == 'lead' or who == 'escort' then return PAINT.pool[who] end
  return (FOES[who].wide or 7) + PAINT.pool.die
end

-- A stain is where it landed, what shape it is, and how long it runs (a streak, a
-- slash: less than nothing for one that went left), how wide it lies (a pool)
-- or what size it is (a print: less than nothing for one that walked left).
local function stain(x, y, kind, len)
  local list = G.stains
  list[#list + 1] = { x = round(x), y = round(clamp(y, FLOOR_TOP - 2, H - 3)), kind = kind, len = len }
  if #list > PAINT.held then table.remove(list, 1) end
end

-- Paint leaves a place on a row, at a height, the way of the blow. A hard blow
-- throws it further and lays its slash: `slash` is PAINT's pair for how long.
local function spill(x, y, z, dir, n, hard, slash)
  if not G.gore then return end
  local r = G.spill
  if slash then stain(x + dir * 5, y + 1, 'slash', dir * round(slash[1] + r() * slash[2])) end
  local i = 0
  while i < n and #G.drops < PAINT.flying do
    -- most of it goes with the blow, and a little comes back
    local back = r() < 0.18
    local far = r()
    local across = r()
    local up = r()
    local big = r() < 0.55
    local vx = dir * (back and -(0.3 + far * 0.7) or PAINT.fling[1] + far * (hard and PAINT.fling[3] or PAINT.fling[2]))
    G.drops[#G.drops + 1] = { x = x, y = y, z = z, vx = vx, vy = (across - 0.5) * 0.9, vz = 0.6 + up * 2.6, big = big, gone = false }
    i = i + 1
  end
end

-- What a blow knocks out of a die or an escort. Clausen is on a call: a swing
-- costs her the call's time and nothing else, so nothing leaves her.
local function splash(f, dir, knock)
  if not G.gore or f.boss == 'clausen' then return end
  local out
  if f.boss then out = f.hp <= 0 else out = f.pips <= 0 end
  spill(f.x, f.y, f.z + (f.boss and BOSSES[f.boss].mid or 24), dir, out and (f.boss and PAINT.down or PAINT.out) or (knock and PAINT.heavy or PAINT.light),
    knock or out, out and PAINT.long or (knock and PAINT.slash or nil))
end

-- What a blow knocks out of the lead: less than out of a die, until it is the last.
local function splashLead(p, dir, knock)
  spill(p.x, p.y, p.z + 24, dir, (p.hp <= 0 or knock) and PAINT.floored or PAINT.lead, knock, p.hp <= 0 and PAINT.long or (knock and PAINT.slash or nil))
end

-- Whoever is put on the floor for good lies in a pool: a die (by its kind), a lead or an escort.
local function pool(x, y, who) if G.gore then stain(x, y, 'pool', poolHalf(who)) end end

-- The setting turned off takes every drop of it off the screen at once, and off the lead's shoes.
local function wipePaint() G.drops = {}; G.stains = {}; G.tread = 0 end
-- A stage opens with a clean floor, and the paint's dice from the stage's own seed.
local function freshPaint(i) wipePaint(); G.spill = rng(4000 + i * 91) end

local function updPaint()
  if #G.drops == 0 then return end
  for i = 1, #G.drops do
    local d = G.drops[i]
    d.vz = d.vz - GRAV; d.z = d.z + d.vz; d.x = d.x + d.vx; d.y = d.y + d.vy
    if d.z <= 0 then
      d.gone = true
      -- a drop that was moving lands as a streak the way it went, and a slow one as a spot
      local fast = abs(d.vx)
      if fast > PAINT.quick then stain(d.x, d.y, 'streak', sign(d.vx) * streakLen(fast))
      else stain(d.x, d.y, d.big and 'dab' or 'dot', 0) end
    end
  end
  local left = {}
  for i = 1, #G.drops do if not G.drops[i].gone then left[#left + 1] = G.drops[i] end end
  G.drops = left
end

-- The lead's shoes. Feet in a pool load them, and the next three steps out of
-- it each leave a print: the same shoe at three sizes, since nothing fades. A
-- step is a foot coming down, which the walk does twice in its four frames.
-- Keith Man's second comes down on the gun leg and leaves the dot. Mr. Kevin
-- floats over all of it and leaves nothing. A print is a stain like any other:
-- one drawing on the sheet, counted in what a floor holds, and read by no rule.
local function updTread()
  if not G.gore then return end
  local p = G.p
  local beat = floor(p.walkT * HEROES[p.kind].speed / 14)
  local down = beat ~= G.pace and beat > 0
  G.pace = beat
  if p.z > 0 then return end
  local list = G.stains
  for i = 1, #list do
    local s = list[i]
    if s.kind == 'pool' then
      local dx, dy = (p.x - s.x) / s.len, (p.y - s.y) / PAINT.deep
      if dx * dx + dy * dy <= 1 then G.tread = #PAINT.prints; return end
    end
  end
  if not down or G.tread == 0 then return end
  -- which print this is, counted from one, and the side of the row its foot is on
  local n = #PAINT.prints - G.tread + 1
  G.tread = G.tread - 1
  local x, y = p.x + p.dir * PAINT.foot[1], p.y + (n % 2 == 1 and -1 or 1) * PAINT.foot[2]
  if PAINT.peg[p.kind] == n then stain(x, y, 'dot', 0)
  else stain(x, y, 'print', p.dir * PAINT.prints[n]) end
end

local startStage
local parseFoes, exitToMenu

-- The die with a chipped corner, at its place: see CHIP. A Tosser in every
-- number but its own. Its `id` is none of the count's, its wait is typed, and
-- nothing here throws the game's dice.
local function spawnChip()
  G.foes[#G.foes + 1] = {
    id = -1, kind = 'tosser', chip = true, pips = CHIP.pips, face = CHIP.pips, x = CHIP.x, y = CHIP.y, z = 0, vx = 0, vz = 0, dir = -1, st = 'walk', t = 0,
    cool = 0, side = 1, oy = 0, walkT = 0, flash = 0, stitched = 0, gone = false, hitP = false, wait = false, bowl = false,
    -- which die of its two it is on, and whether its own second die, punched back, is what put it down
    shot = 0, returned = false,
  }
end
M.spawnChip = spawnChip
-- The die under a crate, at its place: see CRATE. A Roller in every number.
-- Its `id` is none of the count's, and a multiple of three, since a Roller
-- that waits its turn reads its place from its id's remainder by three and
-- the two languages give a negative one different remainders otherwise. Its
-- wait is typed, and nothing here throws the game's dice. `up`: on its feet,
-- for the drawing.
local function spawnCrate()
  G.foes[#G.foes + 1] = {
    id = -3, kind = 'roller', crate = true, woke = false, up = false, pips = CRATE.pips, face = CRATE.pips, x = CRATE.x, y = CRATE.y, z = 0, vx = 0, vz = 0, dir = -1, st = 'walk', t = 0,
    cool = 0, side = 1, oy = 0, walkT = 0, flash = 0, stitched = 0, gone = false, hitP = false, wait = false, bowl = false, taker = false, holds = 0,
  }
end
M.spawnCrate = spawnCrate
-- The crate with a die under it, while it is one.
function M.crateDie()
  for i = 1, #G.foes do local f = G.foes[i]; if f.crate and not f.gone then return f end end
  return nil
end
-- The one that stands, if one does: on its feet or off them, and not yet put out.
local function chipDie()
  for i = 1, #G.foes do local f = G.foes[i]; if f.chip and not f.gone and f.st ~= 'ko' then return f end end
  return nil
end
M.chipDie = chipDie

-- A run as it begins, before any stage: the lead on their feet with nothing in hand. It begins
-- at a Turbo speed or it has no claim to a Turbo clear (RUN), and its dice are the outing's seed.
local function setRun(lead)
  G.lead = lead; G.bills = 0; G.kos = 0; G.frames = 0; G.continues = 0; G.bought = false; G.parted = false; G.told = false; G.knocked = false; G.chipPaid = false
  G.spent = 0; G.turbo = SLOT.claims(); G.seed = RUN.seed; G.door = nil; G.settled = false; G.placed = 0
  for i = 1, #LEADS do if LEADS[i] == lead then G.pick = i - 1 end end
  local h = HEROES[lead]
  G.p = {
    kind = lead, x = 40, y = 186, z = 0, vx = 0, vy = 0, vz = 0, dir = 1, st = 'free', t = 0,
    hp = h.hp, maxHp = h.hp, lag = h.hp, lagT = 0, combo = 0, comboT = 0, landed = false, buf = false,
    inv = 0, atk = nil, hitSet = {}, chambers = 3, hookUsed = false, walkT = 0, flash = 0, dashT = 0,
    -- the drum: the taps on the dome this special, and how long the fist is held there
    taps = 0, tapT = 0,
  }
  G.kev = lead == 'keith' and { x = 20, y = 186, z = 24, dir = 1, pointT = 0 } or nil
  G.asked = false
end
-- A run begins at the first stage. The title's own play is the one caller that names another.
local function startRun(lead, at)
  setRun(lead)
  -- a practice opens the place it was asked for, and a run its first stage
  startStage(G.practice and G.drill or (at or 0))
end
M.startRun = startRun

startStage = function(i)
  local st = PLACES[i + 1]
  G.stage = i; G.cam = 0; G.wave = 0; G.locked = false; G.queue = {}; G.go = 0; G.boss = nil
  G.waves = {}
  for n = 1, #st.waves do
    local w = st.waves[n]
    if not w.boss or MEETS[G.lead][w.boss] then G.waves[#G.waves + 1] = w end
  end
  G.gate = nil; G.phone = nil; G.owed = nil; G.head = nil
  G.foes = {}; G.items = {}; G.shots = {}; G.fx = {}; G.dome = 0; G.rim = 0; G.echoT = 0
  G.round = -1; G.payout = nil
  G.rnd = rng(G.seed + i * 77)
  freshPaint(i)
  G.blow = nil; G.peel = 0; G.peelRest = 0
  G.maxOn = i == 0 and 3 or 4; G.maxAtk = i == 0 and 1 or 2
  G.props = {}
  for n = 1, #st.props do
    local pr = st.props[n]
    G.props[n] = { kind = pr.kind, x = pr.x, y = pr.y, hp = 2, drop = pr.drop, flash = 0, gone = false }
  end
  -- the machine opens after every wave that locks with it on the screen or before it
  G.machine = nil
  if i == MACHINE.stage then
    local after = 0
    for n = 1, #G.waves do if G.waves[n].lock <= MACHINE.x then after = after + 1 end end
    G.machine = { x = MACHINE.x, y = MACHINE.y, flash = 0, after = after }
  end
  -- the lift waits for the wave before it
  G.lift = i == LIFT.stage and { st = 'wait', t = 0 } or nil
  -- the room has the cart, at rest, and its first two dice on their way
  G.cart = i == PRACTICE and { x = CART.x, y = CART.y, v = 0, hit = {}, turn = 0, spin = 0, way = 1, rest = CART.tick * CART.last, flash = 0 } or nil
  if i == PRACTICE then G.queue = parseFoes(ROOM.dice); G.spawnT = ROOM.first end
  -- the die with a chipped corner is at its place from the stage's start, unless this run has had it
  if i == CHIP.stage and not G.chipPaid then spawnChip() end
  -- the die under a crate lies in its place from the stage's start
  if i == CRATE.stage then spawnCrate() end
  -- the wind's clock starts with the stage
  G.gust = nil; G.gusts = 0; G.windAt = G.t + WIND.first
  local p = G.p
  p.x = 36; p.y = 186; p.z = 0; p.vx = 0; p.vy = 0; p.vz = 0; p.dir = 1; p.st = 'free'; p.inv = 0; p.combo = 0
  p.hookUsed = false; p.dashT = 0; p.taps = 0; p.tapT = 0
  if G.kev then G.kev.x = 16; G.kev.y = 186 end
  G.mode = 'intro'; G.introT = 0
  tune(nil)
end
M.startStage = startStage

local KINDS = { r = 'roller', s = 'snake', t = 'tosser', b = 'boxcar' }
function parseFoes(str)
  local out = {}
  for tok in str:gmatch('%S+') do
    -- a die's letter and its pips, then `$` for the taker, then `<` for one that comes in from the left
    out[#out + 1] = { kind = KINDS[tok:sub(1, 1)], pips = tonumber(tok:sub(2, 2)), left = tok:sub(-1) == '<', taker = tok:find('$', 1, true) ~= nil }
  end
  return out
end

local function spawnFoe(q, n)
  local side = q.left and -1 or 1
  -- `face` is the face a die came with, and the pips it loses do not change it
  local f = { id = G.nextId, kind = q.kind, pips = q.pips, face = q.pips }
  G.nextId = G.nextId + 1
  f.x = side > 0 and G.cam + W + 18 + n * 10 or G.cam - 18 - n * 10
  f.y = rint(FLOOR_TOP + 6, FLOOR_BOT - 6); f.z = 0; f.vx = 0; f.vz = 0; f.dir = -side; f.st = 'walk'; f.t = 0
  f.cool = rint(20, 70); f.side = side; f.oy = rint(-22, 22); f.walkT = rint(0, 30)
  f.flash = 0; f.stitched = 0; f.gone = false; f.hitP = false; f.wait = false
  -- thrown by a combo's last hit and still to bowl: see BOWL
  f.bowl = false
  -- the taker, while it is one, and the bill under its arm, by its value: see TAKER
  f.taker = q.taker and true or false; f.holds = 0
  G.foes[#G.foes + 1] = f
end

-- The bill laid for the taker as its wave opens: halfway from the lead to the
-- edge the die comes in by, on the lead's row. Lying there, not dropped.
local function layBill(q)
  local p = G.p
  G.items[#G.items + 1] = { kind = 'bill', x = round((p.x + G.cam + (q.left and 0 or W)) / 2), y = round(p.y), z = 0, vz = 0, val = LADDER[TAKER.bill + 1], t = 14, gone = false }
end

-- for a test that stands one die on a floor, as the web game's tests do
M.parseFoes, M.spawnFoe = parseFoes, spawnFoe

local function spawnBoss(kind)
  local b = BOSSES[kind]
  local e = {
    id = G.nextId, boss = kind, x = G.cam + W + 40, y = 188, z = 0, vx = 0, vz = 0, dir = -1, st = 'walk', t = 0,
    hp = b.hp, maxHp = b.hp, cool = 60, reel = 0, flash = 0, n = 0, gone = false, hitP = false, adds = false, side = 1, from = 0,
    -- Clausen's: where she is walking to and for how long, her next call for dice, her next step, the phone down, the case in hand
    tx = G.cam + W - 70, ty = 188, paceT = 200, callT = 0, stepT = 0, vy = 0, spk = false, bag = true, moving = false, gx = 0, gy = 0,
  }
  G.nextId = G.nextId + 1
  G.foes[#G.foes + 1] = e; G.boss = e
  tune('boss')
end
M.spawnBoss = spawnBoss

-- The coworker an escort brings: one die, on the escort's row and ahead of
-- where the escort first stands, waiting. See `mate` in the web game's BOSSES.
local function spawnMate(e)
  local m = BOSSES[e.boss].mate
  spawnFoe(parseFoes(m.foe)[1], 0)
  local f = G.foes[#G.foes]
  f.x = G.cam + W - 20 - m.ahead; f.y = e.y; f.wait = true
end

local function word(str, x, y, col) G.fx[#G.fx + 1] = { kind = 'word', str = str, x = x, y = y, t = 0, col = col } end
local function star(x, y, col) G.fx[#G.fx + 1] = { kind = 'star', x = x, y = y, t = 0, col = col } end

local function drop(kind, x, y, val)
  -- the room pays nothing
  if kind == 'bill' and G.stage == PRACTICE then return end
  x = clamp(x, G.cam + 12, G.cam + W - 12)
  G.items[#G.items + 1] = { kind = kind, x = x, y = clamp(y, FLOOR_TOP, FLOOR_BOT), z = 6, vz = 2.6, val = val or 0, t = 0, gone = false }
end

-- ---- hits ------------------------------------------------------------------
local function hittable(f)
  if f.gone then return false end
  -- the crate with a die under it is not there to be hit until the screen has it: a blow that reaches past the edge leaves it be
  if f.crate and (f.x < G.cam - 12 or f.x > G.cam + W + 12) then return false end
  if f.boss then return f.st ~= 'dead' and f.st ~= 'step' and f.st ~= 'file' and f.st ~= 'leave' end
  return f.st ~= 'fall' and f.st ~= 'down' and f.st ~= 'getup' and f.st ~= 'ko'
end
M.hittable = hittable

local bossDown, callEnds

-- The bill under a die's arm, if it has one, is on the floor where the die stands.
local function letFall(f)
  if (f.holds or 0) == 0 then return end
  drop('bill', f.x, f.y, f.holds)
  f.holds = 0
end

-- A blow that knocks is one to look at: where it landed, and for how long.
-- And one that lands near the avenue's poster brings its top sheet one state
-- further off the wall, once a blow. Marks for the drawing alone. They throw
-- no dice and no rule of the fight reads them.
local function noted(x)
  G.blow = { x = x, ends = G.frames + RIDERS.held }
  if G.stage ~= POSTER.stage or G.peel >= POSTER.down or G.frames < G.peelRest or abs(x - POSTER.x) > POSTER.reach then return end
  G.peel = G.peel + 1; G.peelRest = G.frames + POSTER.rest
end

-- The first blow that lands on the die under a crate: the crate breaks as a
-- breakable does, and a Roller is left standing there, facing the lead. The
-- blow costs it nothing.
local function breakCrate(f)
  f.crate = false; f.up = false; f.moving = false; f.flash = 4
  G.stop = max(G.stop, 3)
  star(f.x, f.y - 12, C.w)
  M.Sfx.play('crack')
  word('KRAK', f.x, f.y - 30, C.w)
  f.st = 'stand'; f.t = 0; f.dir = G.p.x >= f.x and 1 or -1; f.cool = CRATE.cool
end
-- A step of the crate with a die under it. Flat until the lead has passed it;
-- then up and after the lead while the lead faces away and no wave is locked.
local function crateWalks(f, d)
  local p = G.p
  f.moving = false; f.up = false
  -- it first gets up with the screen on it: a lead the lift lets out further on has not passed it
  if not f.woke then
    if p.x <= f.x + CRATE.past or f.x < G.cam - 12 or f.x > G.cam + W + 12 then return end
    f.woke = true
  end
  if G.locked or (f.x - p.x) * p.dir >= 0 then return end
  f.up = true
  local dx, dy = p.x - f.x, p.y - f.y
  if abs(dx) > CRATE.near then f.x = f.x + sign(dx) * d.speed; f.moving = true end
  if abs(dy) > 1.5 then f.y = f.y + sign(dy) * d.speed * 0.7; f.moving = true end
  if f.moving then f.walkT = f.walkT + 1 end
end

local function damageFoe(f, dmg, knock, dir, big)
  -- the die under a crate: the first blow that lands is the crate's
  if f.crate then breakCrate(f); return end
  f.flash = f.boss and 2 or 4
  if knock then noted(f.x) end
  G.stop = max(G.stop, (big or knock) and 5 or 3)
  if knock and not M.CALM then G.shake = max(G.shake, 5) end
  local hy = f.y - f.z - (f.boss and BOSSES[f.boss].mid or 24)
  star(f.x - dir * 4, hy, C.y)
  word(pickOf(knock and WORDS.heavy or WORDS.light), f.x + dir * 6, hy - 12, knock and C.y or C.w)
  M.Sfx.play(knock and 'heavy' or 'hit')
  if f.boss then
    f.hp = f.hp - dmg; f.reel = f.reel + dmg
    splash(f, dir, knock)
    if f.hp <= 0 then
      if f.boss == 'clausen' then callEnds(f) else bossDown(f, dir) end
      return
    end
    if f.reel >= 8 and f.st ~= 'hit' and f.st ~= 'air' and f.st ~= 'rush' and f.st ~= 'spin' and f.st ~= 'mark' and f.st ~= 'speaker' then f.reel = 0; f.st = 'hurt'; f.t = 0; f.vx = dir * 1.2 end
    return
  end
  -- the taker's interest in the money ends with the blow, and what it carries is on the floor where it stands
  if f.taker then f.taker = false; letFall(f) end
  f.pips = f.pips - dmg
  splash(f, dir, knock)
  if f.pips <= 0 then
    f.pips = 0; f.st = 'fall'; f.vz = 3.5; f.vx = dir * 2.3; f.stitched = 0
    G.kos = G.kos + 1; M.Sfx.play('ko')
    if knock then thump() end
    return
  end
  local d = FOES[f.kind]
  if knock then f.st = 'fall'; f.vz = 3.2; f.vx = dir * 1.8; f.stitched = 0; return end
  if d.armour and (f.st == 'wind' or f.st == 'strike') then return end
  if f.stitched > 0 and f.st == 'hurt' then f.vx = dir * 0.6; return end
  f.st = 'hurt'; f.t = d.armour and 8 or 0; f.vx = dir * 1.3
end

bossDown = function(f, dir)
  f.hp = 0; f.st = 'dead'; f.t = 0; f.vx = dir * 0.8
  G.kos = G.kos + 1; G.stop = 14
  if not M.CALM then G.shake = 12 end
  M.Sfx.play('slam'); tune(nil)
  word('DOOM', f.x, f.y - 84, C.y)
  pool(f.x + dir * 4, f.y, 'escort')
  for i = 0, 2 do drop('bill', f.x + (i - 1) * 16, f.y + rint(-4, 6), 10) end
  drop('chicken', f.x - dir * 30, f.y + 8)
  G.queue = {}
  for n = 1, #G.foes do
    local o = G.foes[n]
    if not o.boss and not o.crate and hittable(o) then o.pips = 0; o.st = 'fall'; o.vz = 3.2; o.vx = sign(o.x - f.x) * 2 end
  end
end

-- The call is over. She is not knocked out and nobody counts her: the dice go
-- down, the bills are on the floor, and she has a phone to pick up.
callEnds = function(f)
  f.hp = 0; f.st = (G.stage == #STAGES - 1) and 'file' or 'leave'; f.t = 0; f.bag = true; f.moving = false
  G.stop = 14
  M.Sfx.play('clear'); tune(nil)
  for i = 0, 2 do drop('bill', f.x + (i - 1) * 16, f.y + rint(-4, 6), 10) end
  drop('chicken', f.x - f.dir * 30, f.y + 8)
  G.queue = {}; G.gate = nil
  for n = 1, #G.foes do
    local o = G.foes[n]
    if not o.boss and not o.crate and hittable(o) then o.pips = 0; o.st = 'fall'; o.vz = 3.2; o.vx = sign(o.x - f.x) * 2 end
  end
end

local function damageProp(pr, dir)
  pr.hp = pr.hp - 1; pr.flash = 4; G.stop = max(G.stop, 3)
  star(pr.x, pr.y - 12, C.w)
  M.Sfx.play('crack')
  if pr.hp <= 0 then
    pr.gone = true
    word('KRAK', pr.x, pr.y - 30, C.w)
    drop(pr.drop, pr.x + dir * 4, pr.y + 1, pr.drop == 'bill' and LADDER[rint(1, 2) + 1] or 0)
  end
end

local liveFoes

-- A hit on the machine. It buys once the wave at the shop is over, with no
-- wave locked and none of its dice standing, the price in hand and nothing
-- bought yet this run: the price comes off the bills and the stage's heal
-- drops at the lead's feet, whatever the lead's health. Any other hit thuds.
local function hitMachine(m, dir)
  m.flash = 4; G.stop = max(G.stop, 3)
  star(m.x - dir * 8, m.y - 20, C.w)
  local quiet = G.wave >= m.after and not G.locked and liveFoes() == 0
  if not quiet or G.bought or G.bills < MACHINE.price then M.Sfx.play('land'); return end
  G.bought = true; G.bills = G.bills - MACHINE.price; G.spent = G.spent + MACHINE.price
  drop('chicken', G.p.x, G.p.y + 1) -- a row nearer than the lead, so it is seen landing
  M.Sfx.play('bill')
end

-- ---- the lift, taken or left ---------------------------------------------------
-- Standing in the open doors: on their feet with nothing under way, at the
-- wall, within the doors' width, on a quiet street.
local function inLift(p)
  local l = G.lift
  if not l or l.st ~= 'open' or l.t < LIFT.ajar or G.locked or liveFoes() > 0 then return false end
  return p.st == 'free' and p.z == 0 and abs(p.x - LIFT.x) <= LIFT.wide and p.y <= FLOOR_TOP + LIFT.deep
end
-- The press that takes it. The lead is in the cab from this step, and nothing is asked of them until it lets them out.
local function takeLift(p)
  local l = G.lift
  l.st = 'in'; l.t = 0
  p.st = 'ride'; p.t = 0; p.x = LIFT.x; p.y = FLOOR_TOP; p.dir = 1; p.vx = 0; p.vy = 0; p.combo = 0; p.atk = nil; p.walkT = 0
end
-- It lets the lead out past the wave it skipped. That wave never locks and pays
-- nothing, and whatever lay in the hall is left in the hall.
local function letOut(l, p)
  l.st = 'out'; l.t = 0
  G.wave = G.wave + 1
  G.cam = LIFT.out - 112; p.x = LIFT.out
  G.items = {}; G.shots = {}; G.fx = {}
  if G.kev then G.kev.x = p.x - p.dir * 17; G.kev.y = p.y - 1 end
  M.Sfx.play('bell')
end
-- A step of the lift. `wait`: the wave before it is not over. `due`: it is,
-- the hall's bills are down, and the bell has not rung. `open`. `shut`: the
-- doors closing behind a lead who walked on. `in`: a lead in the cab, the
-- doors closing and the ride. `out`: where it lets out, the doors opening,
-- standing open and closing. `gone`: shut for the rest of the stage.
local function updLift()
  local l, p = G.lift, G.p
  if not l or l.st == 'gone' then return end
  l.t = l.t + 1
  local st = l.st
  if st == 'wait' then
    if G.wave >= LIFT.after then
      l.st = 'due'; l.t = 0
      -- lying there, not dropped: a drop keeps to the screen, and these are past its edge
      for n = 1, #LIFT.bills do
        local b = LIFT.bills[n]
        G.items[#G.items + 1] = { kind = 'bill', x = b[1], y = b[2], z = 0, vz = 0, val = LADDER[LIFT.bill + 1], t = 14, gone = false, hall = true }
      end
    end
  elseif st == 'due' then
    if p.x > LIFT.line then l.st = 'gone'
    elseif l.t >= LIFT.bell then l.st = 'open'; l.t = 0; M.Sfx.play('bell') end
  elseif st == 'open' then
    if p.x > LIFT.line then l.st = 'shut'; l.t = 0 end
  elseif st == 'shut' then
    if l.t >= LIFT.ajar then l.st = 'gone'; M.Sfx.play('land') end
  elseif st == 'in' then
    if l.t == LIFT.board + LIFT.ajar then M.Sfx.play('land') end
    if l.t >= LIFT.board + LIFT.ajar + LIFT.ride then letOut(l, p) end
  elseif st == 'out' then
    if l.t == LIFT.ajar then p.st = 'free'; G.go = 150 end
    if l.t >= LIFT.ajar * 2 + LIFT.stay then l.st = 'gone'; M.Sfx.play('land') end
  end
end

-- ---- the cart, sent and rolling ------------------------------------------------
-- A blow lands on the cart and sends it one way. A cart at rest, or one the
-- blow turns round, starts a new pass: it may hit everybody again. (A wall
-- ends a pass too: see the cart's step.) A blow the way it already rolls never
-- slows it.
local function sendCart(c, way, speed)
  if c.v * way <= 0 then c.hit = {} end
  c.v = way * max(speed, c.v * way)
  c.way = way; c.flash = 4
  G.stop = max(G.stop, 3)
  star(c.x - way * CART.half, c.y - 14, C.w)
  M.Sfx.play('crack')
end
-- How far the cart will have rolled in `steps`, the floor slowing it all the way.
local function cartRolls(c, steps)
  local v = abs(c.v)
  local t = min(steps, math.ceil(v / CART.slow))
  return v * t - CART.slow * t * (t - 1) / 2
end

-- Which way a blow goes: the way the lead faces, or behind them for one marked `back`.
local function wayOf(p, a) return a.back and -p.dir or p.dir end

-- One attack against everything it reaches: in front of the lead, or behind
-- for a blow marked `back`. A die the last hit of the combo throws is one that
-- bowls, and the elbow that stands in the last hit's place is a last hit.
local function strike(p, a)
  local h = HEROES[p.kind]
  local tall, way, last = h.h, wayOf(p, a), a == h.combo[#h.combo] or a == h.elbow
  for n = 1, #G.foes do
    local f = G.foes[n]
    if hittable(f) and not p.hitSet[f.id] then
      local half = f.boss and BOSSES[f.boss].half or (FOES[f.kind].wide or 7)
      local fwd = (f.x - p.x) * way
      if not (fwd < a.x0 - half or fwd > a.x1 + half)
        and not (abs(f.y - p.y) > (f.boss and 13 or 10))
        and not (p.z > (f.boss and BOSSES[f.boss].tall or 34) or f.z > tall) then
        p.hitSet[f.id] = true; p.landed = true
        damageFoe(f, a.dmg, a.knock, way)
        if last and not f.boss and f.st == 'fall' then f.bowl = true end
      end
    end
  end
  for n = 1, #G.props do
    local pr = G.props[n]
    if not pr.gone and not p.hitSet[pr] then
      local fwd = (pr.x - p.x) * way
      if not (fwd < a.x0 - 9 or fwd > a.x1 + 9 or abs(pr.y - p.y) > 11 or p.z > 22) then
        p.hitSet[pr] = true; p.landed = true
        damageProp(pr, way)
      end
    end
  end
  -- the machine, where there is one: reached as a breakable is
  local m = G.machine
  if m and not p.hitSet[m] then
    local fwd = (m.x - p.x) * way
    if fwd >= a.x0 - 9 and fwd <= a.x1 + 9 and abs(m.y - p.y) <= 11 and p.z <= 22 then
      p.hitSet[m] = true; p.landed = true
      hitMachine(m, way)
    end
  end
  -- the cart, in the room: reached from behind its middle, on its row, and sent the blow's way
  local c = G.cart
  if c and not p.hitSet[c] then
    local fwd = (c.x - p.x) * way
    if fwd > 0 and fwd <= a.x1 + CART.half and abs(c.y - p.y) <= 11 and p.z <= 22 then
      p.hitSet[c] = true; p.landed = true
      sendCart(c, way, last and CART.far or CART.jab)
    end
  end
end

-- A thrown die that still bowls looks along its row for the nearest other die
-- in its way. What it does to that one is a light blow's work, so the paint,
-- the armour of a die mid swing, the thread's hold and a knockout are what
-- they are for any other blow.
local function bowl(f)
  local dir, half = sign(f.vx), FOES[f.kind].wide or 7
  local met, near = nil, 0
  for n = 1, #G.foes do
    local o = G.foes[n]
    if o ~= f and not o.boss and hittable(o) then
      local fwd = (o.x - f.x) * dir
      if not (fwd < 0 or fwd > half + (FOES[o.kind].wide or 7) or abs(o.y - f.y) > BOWL.row) then
        if not met or fwd < near then met = o; near = fwd end
      end
    end
  end
  if not met then return end
  f.bowl = false
  damageFoe(met, BOWL.pips, false, dir)
end

-- A Tosser's die inside a blow's reach, coming at the lead, is punched back:
-- see PUNCHED in the web game. The row is a blow's own row for a die on legs,
-- and the little die is 4 each way. From here it is one of the lead's shots,
-- and updShots lands it as it lands Mr. Kevin's bolt.
local function punchBack(p, a)
  local way = wayOf(p, a) -- the blow's own way: behind the lead for the elbow
  for n = 1, #G.shots do
    local s = G.shots[n]
    if not s.hero and s.kind == 'die' and s.vx * way < 0 then
      local fwd = (s.x - p.x) * way
      if not (fwd < a.x0 - 4 or fwd > a.x1 + 4 or abs(s.y - p.y) > 10) then
        s.hero = true; s.vx = way * PUNCHED.speed; s.dmg = PUNCHED.pips; s.life = PUNCHED.life
        p.landed = true
        G.stop = max(G.stop, 3)
        star(s.x, s.y - s.z, C.w)
        M.Sfx.play('clack')
      end
    end
  end
end

local function hurtPlayer(dmg, knock, dir)
  local p = G.p
  if p.inv > 0 or p.st == 'fall' or p.st == 'down' or p.st == 'getup' or p.st == 'dead' or p.st == 'spec' or p.st == 'win' or p.st == 'ride' then return false end
  p.hp = max(0, p.hp - dmg); p.lagT = 40; p.flash = 4
  G.stop = max(G.stop, 4)
  if not M.CALM then G.shake = max(G.shake, knock and 6 or 3) end
  star(p.x, p.y - p.z - 24, C.r)
  word(pickOf(knock and WORDS.heavy or WORDS.light), p.x - dir * 4, p.y - p.z - 40, C.r)
  M.Sfx.play('hurt')
  splashLead(p, dir, knock)
  p.combo = 0; p.atk = nil
  if p.hp <= 0 or knock or p.z > 0 then p.st = 'fall'; p.vz = 3.4; p.vx = dir * 1.6; p.vy = 0
  else p.st = 'hurt'; p.t = 0; p.vx = dir * 0.9; p.inv = max(p.inv, 26) end
  return true
end

-- ---- the cart, rolling ---------------------------------------------------------
-- (After hurtPlayer here, which a step of the cart calls; in the web game it stands with sendCart.)
local function inList(list, v)
  for i = 1, #list do if list[i] == v then return true end end
  return false
end
-- A step of the cart. At rest, the wheels' last quarter turn. Rolling: it
-- moves, its wheels with it; a wall sends it back at the one dull speed, and
-- ends the pass; the floor slows it, but not to rest within `clear` of the
-- wall it rolls at; and while it is fast enough it hits whoever is in front of
-- it on its row and on the floor, once each a pass. A hit that finds a lead who cannot be hurt
-- (mid dash, getting up) is still that lead's one hit of the pass.
local function updCart()
  local c = G.cart
  if not c then return end
  if c.flash > 0 then c.flash = c.flash - 1 end
  if c.v == 0 then
    if c.rest < CART.tick * CART.last then
      c.rest = c.rest + 1
      if c.rest % CART.tick == 0 then c.turn = (c.turn + c.way + CART_TURNS) % CART_TURNS end
    end
    return
  end
  local way, fast = c.v > 0 and 1 or -1, abs(c.v) >= CART.hits
  local wall = CART.walls[way > 0 and 2 or 1]
  c.way = way
  c.x = c.x + c.v
  c.spin = c.spin + abs(c.v)
  while c.spin >= CART.roll do c.spin = c.spin - CART.roll; c.turn = (c.turn + way + CART_TURNS) % CART_TURNS end
  if (c.x - wall) * way >= 0 then c.x = wall; c.v = -way * CART.off; c.hit = {}; M.Sfx.play('land'); return end
  local v = abs(c.v) - CART.slow
  if v < CART.off and (wall - c.x) * way < CART.clear then v = CART.off end
  if v < CART.slow / 2 then c.v = 0; c.rest = 0; return end
  c.v = way * v
  if not fast then return end
  for n = 1, #G.foes do
    local f = G.foes[n]
    if not f.boss and hittable(f) and not inList(c.hit, f.id) then
      local ahead = (f.x - c.x) * way
      if not (ahead < 0 or ahead > CART.front or abs(f.y - c.y) > CART.row or f.z >= CART.tall) then
        c.hit[#c.hit + 1] = f.id
        damageFoe(f, CART.pips, false, way)
      end
    end
  end
  -- the lead is nobody's die: 0 in the list
  local p = G.p
  local ahead = (p.x - c.x) * way
  if not inList(c.hit, 0) and ahead >= 0 and ahead <= CART.front and abs(p.y - c.y) <= CART.row and p.z < CART.tall then
    c.hit[#c.hit + 1] = 0
    hurtPlayer(CART.dmg, false, way)
  end
end
M.sendCart, M.updCart, M.cartRolls = sendCart, updCart, cartRolls

-- ---- the lead --------------------------------------------------------------
-- The combo's hit `i` starts, or with `back` the elbow that stands in its place:
-- that one is thrown from a planted foot, with no step into it.
-- i counts from nought, as the web game's does; the table counts from one.
local function startAttack(p, i, back)
  local h = HEROES[p.kind]
  if i >= #h.combo then i = 0 end
  p.atk = back and h.elbow or h.combo[i + 1]; p.combo = i + 1; p.comboT = 44
  p.st = 'atk'; p.t = 0; p.buf = false; p.landed = false; p.hitSet = {}
  if not back then p.x = p.x + p.dir * 2 end
end
-- Whether the combo's hit `i` is the elbow: the lead has one, the hit is the
-- last, and the way behind them is the way held (`ax`).
local function elbows(p, i, ax)
  local h = HEROES[p.kind]
  return h.elbow ~= nil and i == #h.combo - 1 and ax == -p.dir
end

local function startSpecial(p)
  p.chambers = p.chambers - 1; p.st = 'spec'; p.t = 0; p.inv = max(p.inv, 56); p.hitSet = {}; p.atk = nil
  p.taps = 0; p.tapT = 0
  M.Sfx.play('special')
end

-- The dash starts: which way, and how long before the next.
local function startDash(p, ax, ay)
  leaveHead(p)
  if ax ~= 0 then p.dir = ax end
  p.vx = (ax ~= 0 and ax or (ay ~= 0 and 0 or p.dir)) * DASH.speed; p.vy = ay * DASH.speed * DASH.across
  p.st = 'dash'; p.t = 0; p.dashT = DASH.rest; p.inv = max(p.inv, DASH.safe)
  p.combo = 0; p.atk = nil; p.walkT = 0
  M.Sfx.play('swing')
end

local function special(p)
  local t = p.t
  if p.kind == 'ndg' then
    if t == 14 then
      for n = 1, #G.foes do
        local f = G.foes[n]
        if hittable(f) and abs(f.x - p.x) < 70 and abs(f.y - p.y) < 32 then damageFoe(f, 3, true, sign(f.x - p.x), true) end
      end
      for n = 1, #G.props do
        local pr = G.props[n]
        if not pr.gone and abs(pr.x - p.x) < 60 and abs(pr.y - p.y) < 30 then pr.hp = 1; damageProp(pr, sign(pr.x - p.x)) end
      end
      local m = G.machine
      if m and abs(m.x - p.x) < 60 and abs(m.y - p.y) < 30 then hitMachine(m, sign(m.x - p.x)) end
      local c = G.cart
      if c and abs(c.x - p.x) < 60 and abs(c.y - p.y) < 30 then sendCart(c, sign(c.x - p.x), CART.far) end
      G.fx[#G.fx + 1] = { kind = 'ring', x = p.x, y = p.y, t = 0 }
      word('KBOOM', p.x, p.y - 56, C.y)
      if not M.CALM then G.shake = 10 end
      M.Sfx.play('slam')
    end
    return t >= 42
  end
  if p.kind == 'sug' then
    if t == 8 then
      local n = 0
      for i = 1, #G.foes do
        local f = G.foes[i]
        if hittable(f) then
          local fwd = (f.x - p.x) * p.dir
          if not (fwd < 0 or fwd > 170 or abs(f.y - p.y) > 16) then
            damageFoe(f, 1, false, p.dir, true)
            -- An escort or Clausen the thread holds still a while. One it finished keeps
            -- what the finish made of it, and one in the air is let land: like the reel,
            -- the thread never stops a leap.
            if f.boss then
              if f.hp > 0 and f.st ~= 'air' then f.reel = 0; f.st = 'hurt'; f.t = -30; f.vx = 0 end
            elseif f.st ~= 'fall' then
              f.x = p.x + p.dir * (28 + n * 9); f.y = p.y + (n % 2 == 1 and 2 or -2); f.st = 'hurt'; f.t = -74; f.vx = 0; f.stitched = 90
              n = n + 1
            end
          end
        end
      end
      p.hp = min(p.maxHp, p.hp + 12); p.lag = max(p.lag, p.hp)
      word('FWIP', p.x + p.dir * 50, p.y - 44, C.w)
      M.Sfx.play('thread')
    end
    return t >= 30
  end
  -- Keith Man and Mr. Kevin: the shield goes up, the gun leg fires.
  if t == 1 then
    G.dome = 40; M.Sfx.play('dome')
    if G.kev then G.kev.pointT = 40 end
    word('VMM', p.x, p.y - 62, C.w)
    for n = 1, #G.foes do
      local f = G.foes[n]
      if hittable(f) and not f.boss and abs(f.x - p.x) < 36 and abs(f.y - p.y) < 18 then
        damageFoe(f, 1, false, sign(f.x - p.x), true); f.x = p.x + sign(f.x - p.x) * 38
      end
    end
  end
  if t == 14 then
    G.shots[#G.shots + 1] = { kind = 'slug', x = p.x + p.dir * 20, y = p.y, z = 22, vx = p.dir * 5.5, dmg = 3, knock = true, hero = true, pierce = true, life = 60, hit = {} }
    word('BLAM', p.x + p.dir * 26, p.y - 46, C.y)
    star(p.x + p.dir * 22, p.y - 22, C.y)
    M.Sfx.play('shot')
    if not M.CALM then G.shake = 5 end
  end
  return t >= 36
end

local function updPlayer(p)
  local h = HEROES[p.kind]
  local held, hit = In.held, In.hit
  if p.inv > 0 then p.inv = p.inv - 1 end
  if p.flash > 0 then p.flash = p.flash - 1 end
  if p.lagT > 0 then p.lagT = p.lagT - 1 elseif p.lag > p.hp then p.lag = max(p.hp, p.lag - 2) end
  if p.comboT > 0 then p.comboT = p.comboT - 1; if p.comboT == 0 then p.combo = 0 end end
  if p.dashT > 0 then p.dashT = p.dashT - 1 end
  local ax = (held.right and 1 or 0) - (held.left and 1 or 0)
  local ay = (held.down and 1 or 0) - (held.up and 1 or 0)
  local st = p.st
  if st == 'free' then
    if hit.s and p.chambers > 0 then startSpecial(p)
    elseif hit.b then
      p.st = 'jump'; p.vz = 4.6; p.vx = ax * h.speed * 1.1; p.vy = ay * h.speed * 0.5; p.hitSet = {}
      M.Sfx.play('jump')
    elseif hit.d and p.dashT == 0 then startDash(p, ax, ay)
    -- in the lift's open doors a press of Hit takes the lift, and is no punch
    elseif hit.a and inLift(p) then takeLift(p)
    elseif hit.a then
      local i = (p.comboT > 0 and p.landed) and p.combo or 0
      startAttack(p, i, elbows(p, i, ax))
    else
      p.vx = ax * h.speed; p.vy = ay * h.speed * 0.72
      if ax ~= 0 then p.dir = ax end
      if ax ~= 0 or ay ~= 0 then p.walkT = p.walkT + 1 else p.walkT = 0 end
      p.x = p.x + p.vx; p.y = p.y + p.vy
    end
  elseif st == 'atk' then
    local a = p.atk; p.t = p.t + 1
    if hit.a then p.buf = true end
    if hit.s and p.chambers > 0 and p.t >= a.pre then startSpecial(p)
    -- once the swing is spent, a dash gets the lead out of what is left of it
    elseif hit.d and p.dashT == 0 and p.t >= a.pre + a.act then startDash(p, ax, ay)
    else
      if p.t == a.pre then
        M.Sfx.play(a.whip and 'thread' or 'swing')
        if a.bolt and G.kev then
          G.kev.pointT = 16
          G.shots[#G.shots + 1] = { kind = 'bolt', x = G.kev.x + p.dir * 10, y = p.y, z = 20, vx = p.dir * 4.2, dmg = 1, knock = false, hero = true, pierce = false, life = 34, hit = {} }
        end
      end
      if p.t >= a.pre and p.t < a.pre + a.act then strike(p, a); punchBack(p, a) end
      if p.t >= a.pre + a.act and p.buf and p.combo < #h.combo then
        -- the next hit turns the way held, but for the elbow, which goes that way and leaves him facing as he was
        local i = p.landed and p.combo or 0
        local back = elbows(p, i, ax)
        if ax ~= 0 and not back then p.dir = ax end
        startAttack(p, i, back)
      elseif p.t >= a.pre + a.act + a.post then
        p.st = 'free'; if p.combo >= #h.combo then p.combo = 0 end
      end
    end
  elseif st == 'jump' or st == 'jkick' then
    p.vz = p.vz - GRAV; p.z = p.z + p.vz
    p.vx = clamp(p.vx + ax * 0.06, -h.speed * 1.2, h.speed * 1.2)
    p.x = p.x + p.vx; p.y = p.y + p.vy
    if p.st == 'jump' and hit.a then p.st = 'jkick'; if ax ~= 0 then p.dir = ax end; M.Sfx.play('swing') end
    if p.st == 'jkick' then strike(p, h.jk) end
    if p.z <= 0 then p.z = 0; p.st = 'land'; p.t = 0; M.Sfx.play('land') end
  elseif st == 'dash' then
    local k = p.t < DASH.run and 1 or DASH.slow
    p.x = p.x + p.vx * k; p.y = p.y + p.vy * k
    p.t = p.t + 1; if p.t >= DASH.run + DASH.skid then p.st = 'free' end
  elseif st == 'land' then
    p.t = p.t + 1; if p.t >= 5 then p.st = 'free' end
  elseif st == 'hurt' then
    p.x = p.x + p.vx; p.vx = p.vx * 0.8; p.t = p.t + 1; if p.t >= 14 then p.st = 'free' end
  elseif st == 'fall' then
    p.vz = p.vz - GRAV; p.z = p.z + p.vz; p.x = p.x + p.vx
    if p.z <= 0 then
      p.z = 0; p.t = 0; p.st = p.hp <= 0 and 'dead' or 'down'; M.Sfx.play('land')
      if p.st == 'dead' then pool(p.x, p.y, 'lead') end
    end
  elseif st == 'down' then
    p.t = p.t + 1; if p.t >= 28 then p.st = 'getup'; p.t = 0 end
  elseif st == 'getup' then
    p.t = p.t + 1; if p.t >= 12 then p.st = 'free'; p.inv = 70 end
  elseif st == 'dead' then
    p.t = p.t + 1
    if p.t == 54 then
      if p.kind == 'ndg' and not p.hookUsed then
        -- He gets back up, once a stage.
        p.hookUsed = true; p.hp = round(p.maxHp / 2); p.lag = p.hp; p.st = 'getup'; p.t = 0; p.inv = 110
        M.Sfx.play('rise')
      elseif G.practice or G.stage == PRACTICE then SLOT.endPractice() -- a practice has no continue: out
      else G.mode = 'continue'; G.count = 9 * 60 + 59; tune(nil) end
    end
  elseif st == 'spec' then
    p.t = p.t + 1; if special(p) then p.st = 'free' end
  elseif st == 'win' then
    p.t = p.t + 1
  -- in the lift: the lift lets them out (updLift)
  elseif st == 'ride' then
    p.t = p.t + 1
  end
  p.y = clamp(p.y, FLOOR_TOP, FLOOR_BOT)
  p.x = clamp(p.x, G.cam + 10, G.cam + W - 10)
  if G.kev then
    local k = G.kev
    k.x = k.x + (p.x - p.dir * 17 - k.x) * 0.14; k.y = k.y + (p.y - 1 - k.y) * 0.2
    k.z = 24 + round(sin(G.t / 14) * 2)
    k.dir = p.dir
    if k.pointT > 0 then k.pointT = k.pointT - 1 end
  end
end

-- ---- the dice --------------------------------------------------------------
-- The dice with a swing under way, of the few that may at once. The chipped die is not one of them.
local function attackers()
  local n = 0
  for i = 1, #G.foes do local f = G.foes[i]; if not f.boss and not f.chip and (f.st == 'wind' or f.st == 'strike') then n = n + 1 end end
  return n
end
local function playerOpen()
  local s = G.p.st
  return s ~= 'dead' and s ~= 'down' and s ~= 'fall' and s ~= 'getup' and s ~= 'win' and s ~= 'ride'
end

local updBoss, roundTakes

-- A coworker is waiting: a die its escort brought that has not yet seen the rush.
local function mateWaits()
  for i = 1, #G.foes do local f = G.foes[i]; if f.wait and not f.gone and f.pips > 0 then return true end end
  return false
end
-- And one is where the rush will find it: on its feet, between this escort and the lead, on the escort's row.
local function mateSet(e)
  local p = G.p
  for i = 1, #G.foes do
    local f = G.foes[i]
    if f.wait and hittable(f) and (f.x - e.x) * (p.x - f.x) > 0 and abs(f.y - e.y) <= 11 then return true end
  end
  return false
end
-- The coworker's wait: halfway between its escort and the lead, on the escort's row, facing the lead.
local function waitBetween(f, d)
  local e, p = G.boss, G.p
  local keepY = BOSSES[e.boss].mate.keep
  f.dir = p.x >= f.x and 1 or -1
  local mx, my = clamp((e.x + p.x) / 2, G.cam + 8, G.cam + W - 8) - f.x, e.y - f.y
  local moved = false
  if abs(mx) > 1.5 then f.x = f.x + sign(mx) * d.speed; moved = true end
  if abs(my) > 0.5 then f.y = f.y + clamp(my, -keepY, keepY); moved = true end
  if moved then f.walkT = f.walkT + 1 end
  f.moving = moved
end

-- Whether a die on its feet should swing at the cart now. A cart coming at it
-- fast enough to hit is swung at with no wait, timed so the swing meets it. A
-- cart standing between the die and the lead, or creeping, is swung at as the
-- lead is: by a die whose wait is over, while there is room for another swing.
local function batsCart(f, d, ready)
  local c, p = G.cart, G.p
  if not c or d.ranged or f.wait or abs(c.y - f.y) > CART.row then return false end
  local gap, coming = abs(c.x - f.x), c.v * (f.x - c.x) > 0
  if coming and abs(c.v) >= CART.hits then
    local later = gap - cartRolls(c, d.wind)
    return later >= CART.front and later <= d.reach + CART.half
  end
  return ready and attackers() < G.maxAtk and abs(c.v) < CART.hits and gap > 6 and gap <= d.reach + CART.half and (c.x - f.x) * (p.x - c.x) > 0
end

-- The chipped die on its feet: see CHIP. Left behind once the screen has moved
-- on; otherwise back to its place if a blow moved it, facing the lead, and a
-- throw of its two begun at a lead on its row, a throw away.
local function chipStands(f, d)
  local p = G.p
  if f.x < G.cam - CHIP.gone then f.gone = true; return end
  if f.cool > 0 then f.cool = f.cool - 1 end
  local dx, mx, my = p.x - f.x, CHIP.x - f.x, CHIP.y - f.y
  local adx = abs(dx)
  f.dir = dx >= 0 and 1 or -1
  local moved = false
  if abs(mx) > 1.5 then f.x = f.x + sign(mx) * d.speed; moved = true end
  if abs(my) > 1.5 then f.y = f.y + sign(my) * d.speed * 0.7; moved = true end
  if moved then f.walkT = f.walkT + 1 end
  f.moving = moved
  local onScreen = f.x > G.cam + 6 and f.x < G.cam + W - 6
  if f.cool <= 0 and playerOpen() and onScreen and abs(p.y - f.y) < 6 and adx > 56 and adx < 150 then f.st = 'wind'; f.t = 0; f.shot = 0 end
end
-- A step after one of its two dice has left its hand. After the first: the
-- arm out and the hand empty, then the reach behind its back. After the
-- second: a Tosser's own recovery, and its wait.
local function chipThrew(f, d)
  if f.shot == 0 then
    if f.t >= d.act + CHIP.empty then f.st = 'wind'; f.t = 0; f.shot = 1 end
  elseif f.t >= d.act + d.post then f.st = 'walk'; f.cool = CHIP.cool; f.shot = 0 end
end
-- It has come to rest, put out, and pays: the first test pickup always, and
-- the second beside it when its own second die is what put it down. Once.
-- A drop is kept on the screen, and the second lies on the side of the first
-- that the die faced, so the two are two to the eye where it fell past the edge.
local function chipPays(f)
  G.chipPaid = true
  local x = clamp(f.x, G.cam + 12, G.cam + W - 12)
  drop('bill', x, f.y, LADDER[CHIP.falls + 1])
  if f.returned then drop('bill', x + f.dir * 14, f.y + 4, LADDER[CHIP.returned + 1]) end
end

-- The taker on its feet, with business of its own: a bill under its arm, or
-- one lying on the floor. With one under its arm it makes for the nearer edge
-- of the screen along its row, and past the edge it is gone. Otherwise it
-- walks to the nearest bill that lies there and takes it. Says whether it had
-- any: with no bill anywhere, no, and the step is a Roller's.
local function takerWalks(f, d)
  local tx, ty, speed = 0, f.y, d.speed
  if f.holds > 0 then
    tx = f.x < G.cam + W / 2 and G.cam - TAKER.off - 2 or G.cam + W + TAKER.off + 2
    speed = TAKER.run
  else
    local it, best = nil, 0
    for n = 1, #G.items do
      local o = G.items[n]
      if o.kind == 'bill' and not o.gone and o.z <= 0 then
        local far = abs(o.x - f.x) + abs(o.y - f.y)
        if not it or far < best then it = o; best = far end
      end
    end
    if not it then return false end
    tx = it.x; ty = it.y
    if abs(tx - f.x) <= TAKER.near[1] and abs(ty - f.y) <= TAKER.near[2] then
      it.gone = true; f.holds = it.val; f.moving = false
      M.Sfx.play('select')
      return true
    end
  end
  local mx, my = tx - f.x, ty - f.y
  local moved = false
  if abs(mx) > 1.5 then f.x = f.x + sign(mx) * speed; f.dir = sign(mx); moved = true end
  if abs(my) > 1.5 then f.y = f.y + sign(my) * speed * 0.7; moved = true end
  if moved then f.walkT = f.walkT + 1 end
  f.moving = moved
  if f.holds > 0 and (f.x < G.cam - TAKER.off or f.x > G.cam + W + TAKER.off) then f.gone = true end
  return true
end

local function updFoe(f)
  if f.boss then updBoss(f); return end
  local d, p = FOES[f.kind], G.p
  if f.flash > 0 then f.flash = f.flash - 1 end
  if f.stitched > 0 then f.stitched = f.stitched - 1 end
  local st = f.st
  if st == 'walk' and f.chip then
    chipStands(f, d)
  elseif st == 'walk' and f.crate then
    crateWalks(f, d)
  elseif st == 'walk' and f.wait and G.boss and G.boss.st ~= 'dead' then
    waitBetween(f, d)
  elseif st == 'walk' then
    if f.cool > 0 then f.cool = f.cool - 1 end
    -- the taker, while a bill lies on the floor or under its arm, has no eyes for the lead
    if not (f.taker and takerWalks(f, d)) then
      local dx, dy = p.x - f.x, p.y - f.y
      if abs(dx) > 22 then f.side = dx > 0 and -1 or 1 end
      f.dir = dx >= 0 and 1 or -1
      local ready = f.cool <= 0 and playerOpen()
      local tx, ty
      if d.ranged then tx = p.x + f.side * 92; ty = p.y
      elseif ready then tx = p.x + f.side * (d.reach - 6); ty = p.y
      else tx = p.x + f.side * (50 + (f.id % 3) * 15); ty = p.y + f.oy end
      tx = clamp(tx, G.cam + 8, G.cam + W - 8)
      ty = clamp(ty, FLOOR_TOP + 1, FLOOR_BOT - 1)
      local mx, my = tx - f.x, ty - f.y
      local moved = false
      if abs(mx) > 1.5 then f.x = f.x + sign(mx) * d.speed; moved = true end
      if abs(my) > 1.5 then f.y = f.y + sign(my) * d.speed * 0.7; moved = true end
      if moved then f.walkT = f.walkT + 1 end
      f.moving = moved
      local onScreen = f.x > G.cam + 6 and f.x < G.cam + W - 6
      if ready and onScreen and attackers() < G.maxAtk and abs(dy) < 6 then
        local adx = abs(dx)
        local inReach
        if d.ranged then inReach = adx > 56 and adx < 150 else inReach = adx <= d.reach + 1 and adx > 6 end
        if inReach then f.st = 'wind'; f.t = 0 end
      end
      -- in the room, the cart: a die that swings at it turns to it
      if f.st == 'walk' and onScreen and batsCart(f, d, ready) then f.st = 'wind'; f.t = 0; f.dir = G.cart.x >= f.x and 1 or -1 end
    end
  elseif st == 'wind' then
    -- the chipped die's second wind is its reach behind its back, and each of its two dice has its own speed.
    -- A die it throws says which of the two it is (`chip`), and any other Tosser's says neither
    local second = f.chip and f.shot == 1
    f.t = f.t + 1
    if f.t >= (second and CHIP.back or d.wind) then
      f.st = 'strike'; f.t = 0; f.hitP = false; f.hitC = false; M.Sfx.play('swing')
      if d.ranged then
        G.shots[#G.shots + 1] = { kind = 'die', x = f.x + f.dir * 10, y = f.y, z = 20, vx = f.dir * (f.chip and (second and CHIP.slow or CHIP.fast) or 2.3), dmg = d.dmg, knock = false, hero = false, life = 130, hit = {}, chip = f.chip and f.shot + 1 or 0 }
      end
    end
  elseif st == 'strike' and f.chip then
    f.t = f.t + 1
    chipThrew(f, d)
  elseif st == 'strike' then
    f.t = f.t + 1
    if not d.ranged and not f.hitP and f.t <= d.act then
      local fwd = (p.x - f.x) * f.dir
      if fwd >= -2 and fwd <= d.reach + 6 and abs(p.y - f.y) <= 9 and p.z < 26 then
        if hurtPlayer(d.dmg, d.knock, f.dir) then f.hitP = true end
      end
    end
    -- the cart, where its near end is in the swing: sent back the die's way, once a swing
    local c = G.cart
    if c and not d.ranged and not f.hitC and f.t <= d.act then
      local fwd = (c.x - f.x) * f.dir
      if fwd > 0 and fwd <= d.reach + 6 + CART.half and abs(c.y - f.y) <= CART.row then f.hitC = true; sendCart(c, f.dir, d.knock and CART.far or CART.back) end
    end
    if f.t >= d.act + d.post then
      f.st = 'walk'; f.cool = rint(d.cool[1], d.cool[2]); f.oy = rint(-22, 22); if d.flips then f.side = -f.side end
    end
  elseif st == 'hurt' then
    f.x = f.x + f.vx; f.vx = f.vx * 0.8; f.t = f.t + 1
    if f.t >= 16 then f.st = 'walk'; f.cool = max(f.cool, 24) end
  elseif st == 'stand' then
    -- the Roller whose crate has just been broken stands there a while: see CRATE
    f.moving = false; f.t = f.t + 1
    if f.t >= CRATE.stood then f.st = 'walk'; f.t = 0 end
  elseif st == 'fall' then
    f.vz = f.vz - GRAV; f.z = f.z + f.vz; f.x = f.x + f.vx
    if f.bowl then bowl(f) end
    if f.z <= 0 then
      f.z = 0; f.t = 0; f.bowl = false; M.Sfx.play('land')
      if f.pips <= 0 then
        f.st = 'ko'; pool(f.x, f.y, f.kind)
        letFall(f)
        if f.chip then chipPays(f) else drop('bill', f.x, f.y, LADDER[d.bill + 1]) end
        if f.kind == 'boxcar' then drop('chicken', f.x - f.dir * 14, f.y + 4) end
        roundTakes(f)
      else f.st = 'down' end
    end
  elseif st == 'down' then
    f.t = f.t + 1; if f.t >= 34 then f.st = 'getup'; f.t = 0 end
  elseif st == 'getup' then
    f.t = f.t + 1; if f.t >= 12 then f.st = 'walk'; f.cool = 30 end
  elseif st == 'ko' then
    f.t = f.t + 1; if f.t >= 48 then f.gone = true end
  end
  f.y = clamp(f.y, FLOOR_TOP, FLOOR_BOT)
end

-- Clausen. See BOSSES in the web game's src/50-game.js for the whole of her.
local function updClausen(f)
  local b, p = BOSSES.clausen, G.p
  local gt = b.gate
  if f.flash > 0 then f.flash = f.flash - 1 end
  if f.stepT > 0 then f.stepT = f.stepT - 1 end
  local going = f.st == 'file' or f.st == 'leave'
  -- the dice that fight for her: more whenever she is down to one
  if not going then
    f.callT = f.callT + 1
    if f.callT >= b.more then
      f.callT = 0
      if liveFoes() + #G.queue < 2 then
        local more = parseFoes(b.hands)
        for i = 1, #more do G.queue[#G.queue + 1] = more[i] end
      end
    end
  end
  -- the gate: a rim while it sets, then the floor is gone for a while
  local gate = G.gate
  if gate and not gate.on and f.st ~= 'mark' then G.gate = nil; gate = nil end
  if gate and gate.on and not gate.stay then
    if not gate.hit and p.z < 6 and abs(p.x - gate.x) <= gt.rx and abs(p.y - gate.y) <= gt.ry then
      if hurtPlayer(gt.dmg, true, sign(p.x - gate.x)) then gate.hit = true end
    end
    gate.t = gate.t + 1
    if gate.t >= gt.open then G.gate = nil; f.bag = true; f.cool = rint(80, 140) end
  end
  if not f.spk and f.hp <= f.maxHp / 2 and f.st == 'walk' then f.st = 'speaker'; f.t = 0; f.moving = false end
  local st = f.st
  if st == 'walk' then
    local there = abs(f.tx - f.x) + abs(f.ty - f.y) < 3
    if not there then f.paceT = f.paceT - 1 end
    if there or f.paceT <= 0 then
      f.tx = G.cam + rint(40, W - 40); f.ty = rint(FLOOR_TOP + 8, FLOOR_BOT - 8); f.paceT = rint(120, 240)
    end
    local sp = f.spk and b.speed * 1.4 or b.speed
    local dx, dy = f.tx - f.x, f.ty - f.y
    f.moving = abs(dx) > 1 or abs(dy) > 1
    if abs(dx) > 1 then f.x = f.x + sign(dx) * sp; f.dir = sign(dx) end
    if abs(dy) > 1 then f.y = f.y + sign(dy) * sp * 0.7 end
    -- a swing that would reach her finds she has stepped to another row, and then she cannot for a while
    local fwd = p.st == 'atk' and (f.x - p.x) * wayOf(p, p.atk) or 0
    if f.stepT <= 0 and p.st == 'atk' and p.t <= 1 and fwd > 0 and fwd < 44 and abs(p.y - f.y) <= 13 then
      f.st = 'step'; f.t = 0; f.stepT = b.step.cool
      f.vy = ((f.y - FLOOR_TOP > FLOOR_BOT - f.y) and -1 or 1) * b.step.far / b.step.t
      M.Sfx.play('swing')
    elseif f.spk and not G.gate then
      if f.cool > 0 then f.cool = f.cool - 1
      elseif playerOpen() then f.st = 'mark'; f.t = 0; f.moving = false; f.gx = p.x; f.gy = p.y; M.Sfx.play('warn') end
    end
  elseif st == 'step' then
    f.y = f.y + f.vy
    f.t = f.t + 1
    if f.t >= b.step.t then f.st = 'walk'; f.ty = f.y end
  elseif st == 'speaker' then
    -- the phone goes down on the floor, on speaker
    f.t = f.t + 1
    if f.t == 20 and not G.phone then G.phone = { x = f.x + f.dir * 12, y = f.y + 2 }; M.Sfx.play('select') end
    if f.t >= 40 then f.spk = true; f.st = 'walk'; f.cool = 50 end
  elseif st == 'mark' then
    -- her fingers go down the mark. The gate follows the lead, then sets where it will open.
    f.dir = p.x >= f.x and 1 or -1; f.t = f.t + 1
    if f.t < gt.wind - gt.set then f.gx = p.x; f.gy = p.y
    elseif f.t == gt.wind - gt.set then G.gate = { x = f.gx, y = f.gy, t = 0, on = false, hit = false, stay = false } end
    if f.t >= gt.wind then
      if G.gate then G.gate.on = true end
      f.st = 'walk'; f.bag = false; f.n = f.n + 1
      if not M.CALM then G.shake = max(G.shake, 5) end
      M.Sfx.play('slam')
    end
  elseif st == 'hurt' then
    f.moving = false; f.x = clamp(f.x + f.vx, G.cam + 20, G.cam + W - 20); f.vx = f.vx * 0.85
    f.t = f.t + 1
    if f.t >= 20 then f.st = 'walk' end
  elseif st == 'file' then
    -- the crater: the mark once more, the case goes down, and the delivery is filed
    f.t = f.t + 1
    if f.t == 36 then
      G.gate = { x = clamp(f.x + f.dir * 22, G.cam + 40, G.cam + W - 40), y = f.y, t = 0, on = true, hit = true, stay = true }
      f.bag = false
      G.fx[#G.fx + 1] = { kind = 'note', str = 'Filed', x = G.gate.x, y = f.y - 72, t = 0, col = C.w }
      if not M.CALM then G.shake = 12 end
      M.Sfx.play('slam')
    end
    if f.t >= 80 then f.st = 'leave'; f.t = 0 end
  elseif st == 'leave' then
    -- to the phone, up with it, and off the way she was going
    local ph = G.phone
    if ph and abs(ph.x - f.x) + abs(ph.y - f.y) > 3 then
      local dx, dy = ph.x - f.x, ph.y - f.y
      if abs(dx) > 1 then f.x = f.x + sign(dx) * min(1.4, abs(dx)); f.dir = sign(dx) end
      if abs(dy) > 1 then f.y = f.y + sign(dy) * min(1, abs(dy)) end
      f.moving = true
    elseif ph then
      f.moving = false
      f.t = f.t + 1
      if f.t >= 18 then G.phone = nil; M.Sfx.play('select') end
    else
      f.dir = 1; f.x = f.x + 1.3; f.moving = true
      if f.x > G.cam + W + 30 then f.st = 'dead'; f.gone = true end
    end
  end
  f.x = clamp(f.x, G.cam - 40, G.cam + W + 60)
  f.y = clamp(f.y, FLOOR_TOP, FLOOR_BOT)
end

updBoss = function(f)
  if f.boss == 'clausen' then updClausen(f); return end
  local b, p = BOSSES[f.boss], G.p
  if f.flash > 0 then f.flash = f.flash - 1 end
  local rage = f.hp <= f.maxHp / 2
  if rage and not f.adds then
    f.adds = true
    local more = parseFoes(b.adds)
    for i = 1, #more do G.queue[#G.queue + 1] = more[i] end
  end
  local st = f.st
  if st == 'walk' then
    if f.cool > 0 then f.cool = f.cool - 1 end
    local dx, dy = p.x - f.x, p.y - f.y
    local adx = abs(dx)
    f.dir = dx >= 0 and 1 or -1
    local sp = b.speed * (rage and 1.35 or 1)
    local want = b.reach - 14
    if adx > want then f.x = f.x + sign(dx) * sp elseif adx < b.near + 12 then f.x = f.x - sign(dx) * sp * 0.6 end
    if abs(dy) > 2 then f.y = f.y + sign(dy) * sp * 0.7 end
    f.x = clamp(f.x, G.cam + 20, G.cam + W - 20)
    -- with its coworker stood in the row, the escort rushes, and does not wait to
    local set = b.mate ~= nil and mateSet(f)
    if (f.cool <= 0 or set) and playerOpen() then
      if f.boss == 'first' and (f.n % 3 == 2 or adx > 120) then f.st = 'crouch'; f.t = 0; M.Sfx.play('warn')
      elseif b.rush and (f.n % 3 == 2 or adx > 110 or set) then f.st = 'rear'; f.t = 0; M.Sfx.play('warn')
      elseif b.spin and f.n % 2 == 1 and adx <= b.spin.reach and abs(dy) < 14 then f.st = 'coil'; f.t = 0; M.Sfx.play('warn')
      elseif adx <= b.reach and abs(dy) < 10 then f.st = 'wind'; f.t = 0; M.Sfx.play('warn') end
    end
  elseif st == 'wind' then
    f.t = f.t + 1
    if f.t >= (rage and b.wind - 8 or b.wind) then f.st = 'hit'; f.t = 0; f.hitP = false; M.Sfx.play('swing') end
  elseif st == 'hit' then
    f.t = f.t + 1
    if not f.hitP and f.t <= b.act then
      local fwd = (p.x - f.x) * f.dir
      if fwd >= b.near and fwd <= b.reach + 8 and abs(p.y - f.y) <= 13 and p.z < 40 then
        if hurtPlayer(b.dmg, true, f.dir) then f.hitP = true end
      end
    end
    if f.t >= b.act + b.post then f.st = 'walk'; f.cool = rint(40, 90); f.n = f.n + 1 end
  elseif st == 'crouch' then
    -- The slab's second move: it leaves the floor and comes down where the lead stands.
    f.t = f.t + 1
    if f.t >= 34 then f.st = 'air'; f.t = 0; f.vz = 6.2; f.tx = p.x; f.ty = p.y end
  elseif st == 'air' then
    f.t = f.t + 1; f.vz = f.vz - GRAV; f.z = f.z + f.vz
    if f.vz > 0 then f.tx = p.x; f.ty = p.y end
    f.x = f.x + clamp(f.tx - f.x, -2.2, 2.2); f.y = f.y + clamp(f.ty - f.y, -1.2, 1.2)
    f.y = clamp(f.y, FLOOR_TOP, FLOOR_BOT)
    if f.z <= 0 then
      f.z = 0; f.st = 'hit'; f.t = b.act; f.hitP = true; f.n = f.n + 1
      G.fx[#G.fx + 1] = { kind = 'ring', x = f.x, y = f.y, t = 0 }
      word('DOOM', f.x, f.y - 92, C.r)
      if not M.CALM then G.shake = 12 end
      M.Sfx.play('slam')
      if p.z < 5 and abs(p.x - f.x) < 84 and abs(p.y - f.y) < 30 then hurtPlayer(14, true, sign(p.x - f.x)) end
    end
  elseif st == 'rear' then
    -- The second escort's other move: it draws back, finds the lead's row, and
    -- runs the length of it. Leave the row or jump it; it is open where it stops.
    -- A die it runs through is put out, whoever sent it: it falls the way of the
    -- rush with no pips left, and counts as any knockout does.
    local dy = p.y - f.y
    if abs(dy) > 1 then f.y = f.y + sign(dy) * 0.8 end
    f.dir = p.x >= f.x and 1 or -1
    f.t = f.t + 1
    if f.t >= (rage and b.rush.wind - 8 or b.rush.wind) then f.st = 'rush'; f.t = 0; f.hitP = false; f.from = f.x; M.Sfx.play('swing') end
  elseif st == 'rush' then
    f.t = f.t + 1; f.x = f.x + f.dir * b.rush.speed
    for i = 1, #G.foes do
      local o = G.foes[i]
      if not o.boss and hittable(o) and abs(o.x - f.x) < b.half + 10 and abs(o.y - f.y) <= 11 then
        damageFoe(o, o.pips, true, f.dir, true)
      end
    end
    if not f.hitP and abs(p.x - f.x) < b.half + 10 and abs(p.y - f.y) <= 11 and p.z < 24 then
      if hurtPlayer(b.rush.dmg, true, f.dir) then f.hitP = true end
    end
    local edge = f.x <= G.cam + 20 or f.x >= G.cam + W - 20
    if edge or abs(f.x - f.from) >= b.rush.far then
      f.x = clamp(f.x, G.cam + 20, G.cam + W - 20)
      f.st = 'hit'; f.t = b.act; f.hitP = true
      -- the first rush is over: a coworker still standing is a die like any other from here
      for i = 1, #G.foes do G.foes[i].wait = false end
      if edge then
        if not M.CALM then G.shake = max(G.shake, 6) end
        M.Sfx.play('slam')
      end
    end
  elseif st == 'coil' then
    -- The first escort's other move: the crosspiece goes all the way round, and
    -- the ground on both sides of it is the wrong place to stand. Jump it or back off.
    f.t = f.t + 1
    if f.t >= (rage and b.spin.wind - 8 or b.spin.wind) then f.st = 'spin'; f.t = 0; f.hitP = false; M.Sfx.play('swing') end
  elseif st == 'spin' then
    f.t = f.t + 1
    if f.t % 7 == 0 then f.dir = -f.dir; M.Sfx.play('swing') end
    if not f.hitP and abs(p.x - f.x) <= b.spin.reach and abs(p.y - f.y) <= 14 and p.z < 30 then
      if hurtPlayer(b.spin.dmg, true, sign(p.x - f.x)) then f.hitP = true end
    end
    if f.t >= b.spin.turns then f.dir = p.x >= f.x and 1 or -1; f.st = 'hit'; f.t = b.act; f.hitP = true end
  elseif st == 'hurt' then
    f.x = f.x + f.vx; f.vx = f.vx * 0.85; f.t = f.t + 1
    if f.t >= 26 then f.st = 'walk'; f.cool = max(f.cool, 20) end
  elseif st == 'dead' then
    -- one put down in the air comes down the way the leap would have
    f.t = f.t + 1; f.x = f.x + f.vx; f.vx = f.vx * 0.9
    if f.z > 0 then f.vz = f.vz - GRAV; f.z = f.z + f.vz; if f.z <= 0 then f.z = 0; f.vz = 0 end end
  end
  f.y = clamp(f.y, FLOOR_TOP, FLOOR_BOT)
end

-- ---- shots, pickups --------------------------------------------------------
local function notGone(o) return not o.gone end

local function updShots()
  local p = G.p
  for n = 1, #G.shots do
    local s = G.shots[n]
    s.x = s.x + s.vx; s.life = s.life - 1
    if s.life <= 0 or s.x < G.cam - 30 or s.x > G.cam + W + 30 then s.gone = true
    elseif s.hero then
      for i = 1, #G.foes do
        local f = G.foes[i]
        if hittable(f) and not s.hit[f.id] then
          local half = f.boss and BOSSES[f.boss].half or 8
          if not (abs(f.x - s.x) > half + 4 or abs(f.y - s.y) > 11) then
            s.hit[f.id] = true
            damageFoe(f, s.dmg, s.knock, sign(s.vx), true)
            -- the chipped die's own second die, punched back, is what put it down
            if f.chip and s.chip == 2 and f.pips <= 0 then f.returned = true end
            if not s.pierce then s.gone = true; break end
          end
        end
      end
      if not s.gone then
        for i = 1, #G.props do
          local pr = G.props[i]
          if not pr.gone and not s.hit[pr] and abs(pr.x - s.x) < 12 and abs(pr.y - s.y) < 11 then
            s.hit[pr] = true; pr.hp = 1; damageProp(pr, sign(s.vx))
            if not s.pierce then s.gone = true; break end
          end
        end
      end
      local m = G.machine
      if not s.gone and m and not s.hit[m] and abs(m.x - s.x) < 12 and abs(m.y - s.y) < 11 then
        s.hit[m] = true; hitMachine(m, sign(s.vx))
        if not s.pierce then s.gone = true end
      end
      -- the cart: a shot that knocks sends it as a combo's last hit does, and any other as a light blow
      local c = G.cart
      if not s.gone and c and not s.hit[c] and abs(c.x - s.x) < CART.half and abs(c.y - s.y) < 11 then
        s.hit[c] = true; sendCart(c, sign(s.vx), s.knock and CART.far or CART.jab)
        if not s.pierce then s.gone = true end
      end
    elseif abs(p.x - s.x) < 8 and abs(p.y - s.y) < 8 and p.z < 16 then
      if hurtPlayer(s.dmg, false, sign(s.vx)) then s.gone = true end
    end
  end
  G.shots = keep(G.shots, notGone)
end

-- A step of the wind on the bridge: see WIND. A gust on the game's clock, the scrap across the
-- deck, and a beat later every bill lying in the stretch on its way to the rail's edge of the floor.
local function updWind()
  local span = PLACES[G.stage + 1].wind
  if not span then return end
  local rail = FLOOR_TOP + WIND.short
  local g = G.gust
  if not g and G.t >= G.windAt then
    -- the scrap crosses in the stretch, and on the screen where any of the stretch is on it
    local cam = floor(G.cam)
    local lo, hi = max(span[1], cam) + WIND.edge, min(span[2], cam + W) - WIND.edge
    if lo > hi then lo = span[1] + WIND.edge; hi = span[2] - WIND.edge end
    g = { t = 0, x = lo + (G.gusts * WIND.along) % (hi - lo + 1), y = WIND.near }
    G.gust = g
    G.gusts = G.gusts + 1; G.windAt = G.t + WIND.every
  end
  if g then
    g.t = g.t + 1; g.y = g.y - WIND.scrap
    if g.t == WIND.beat then
      for n = 1, #G.items do
        local it = G.items[n]
        if it.kind == 'bill' and not it.gone and it.z == 0 and it.vz == 0 and it.x >= span[1] and it.x <= span[2] and it.y > rail then it.blown = true end
      end
    end
    if g.t >= WIND.beat and g.y <= WIND.far then G.gust = nil end
  end
  for n = 1, #G.items do
    local it = G.items[n]
    if it.blown then
      it.y = max(rail, it.y - WIND.slide)
      if it.y <= rail then it.blown = false end
    end
  end
end

local function updItems()
  local p = G.p
  for n = 1, #G.items do
    local it = G.items[n]
    -- one the taker has just folded under its arm is nobody else's
    if not it.gone then
      it.t = it.t + 1
      if it.z > 0 or it.vz > 0 then it.vz = it.vz - GRAV; it.z = it.z + it.vz; if it.z <= 0 then it.z = 0; it.vz = 0 end end
      if not (it.t < 14 or p.z > 4 or p.st == 'dead' or p.st == 'fall' or p.st == 'down')
        and abs(it.x - p.x) < 13 and abs(it.y - p.y) < 9 then
        it.gone = true
        if it.kind == 'chicken' then
          p.hp = min(p.maxHp, p.hp + 45); p.lag = max(p.lag, p.hp)
          G.fx[#G.fx + 1] = { kind = 'plus', str = '+', x = p.x, y = p.y - 48, t = 0, col = C.w }
          M.Sfx.play('chicken')
        elseif it.kind == 'bill' then
          G.bills = G.bills + it.val
          G.fx[#G.fx + 1] = { kind = 'plus', str = '$' .. it.val, x = p.x, y = p.y - 48, t = 0, col = C.gr }
          M.Sfx.play('bill')
        else
          p.chambers = min(CHAMBERS, p.chambers + 1)
          G.fx[#G.fx + 1] = { kind = 'plus', str = '+1', x = p.x, y = p.y - 48, t = 0, col = C.y }
          M.Sfx.play('shell')
        end
      end
    end
  end
  G.items = keep(G.items, notGone)
end

-- ---- the round, counted and paid ---------------------------------------------
-- A die has come to rest, put out. In a round, a face of the three either is
-- the next one wanted or ends the round; any other die is nothing to it. The
-- third in order starts the payout where it lies.
roundTakes = function(f)
  if G.round < 0 then return end
  local i = -1
  for n = 1, #ROUND.faces do
    if ROUND.faces[n] == f.face then i = n - 1; break end
  end
  if i < 0 then return end
  if i ~= G.round then G.round = -1; return end
  G.round = G.round + 1
  if G.round < #ROUND.faces then return end
  G.round = -1
  G.payout = { x = clamp(f.x, G.cam + 20, G.cam + W - 20), y = f.y, dir = f.dir, t = 0 }
end

-- The payout: a face a beat, then the sound and the bill, on the side of the
-- die its plate is not, then the faces held and gone.
local function updRound()
  local o = G.payout
  if not o then return end
  o.t = o.t + 1
  if o.t == ROUND.beat * #ROUND.faces then M.Sfx.play('chicken'); drop('bill', o.x + o.dir * 14, o.y + 4, LADDER[ROUND.bill + 1]) end
  if o.t >= ROUND.beat * #ROUND.faces + ROUND.hold then G.payout = nil end
end

-- ---- waves -----------------------------------------------------------------
-- The dice that hold a wave: every one still to be put out, but the chipped die, which holds none.
liveFoes = function()
  local n = 0
  for i = 1, #G.foes do local f = G.foes[i]; if not f.gone and not f.boss and not f.chip and not f.crate and f.st ~= 'ko' then n = n + 1 end end
  return n
end
M.liveFoes = liveFoes

local function updWaves()
  local st, p = STAGES[G.stage + 1], G.p
  if G.wave >= #G.waves then
    -- the stage is done once the lead is on their feet to see it
    if playerOpen() and p.z == 0 then G.mode = 'clear'; G.clearT = 0; tune(nil); M.Sfx.play('clear'); SLOT.stageCleared() end
    return
  end
  local wave = G.waves[G.wave + 1]
  if not G.locked then
    local maxCam = wave.lock
    local want = clamp(p.x - 112, G.cam, maxCam)
    G.cam = G.cam + clamp(want - G.cam, 0, 2.4)
    if G.cam >= wave.lock - 0.5 then
      G.cam = wave.lock; G.locked = true; G.go = 0
      G.queue = parseFoes(wave.foes); G.spawnT = 10
      G.round = wave.round and 0 or -1
      -- the taker's dollar lies there as its wave opens
      for n = 1, #G.queue do if G.queue[n].taker then layBill(G.queue[n]) end end
      if wave.boss then
        spawnBoss(MEETS[G.lead][wave.boss])
        if BOSSES[G.boss.boss].mate then spawnMate(G.boss) end
      end
    end
    return
  end
  -- while a coworker waits for the rush, the wave's other dice wait for the coworker
  if #G.queue > 0 and liveFoes() < G.maxOn and not mateWaits() then
    G.spawnT = G.spawnT - 1
    if G.spawnT <= 0 then spawnFoe(table.remove(G.queue, 1), 0); G.spawnT = 46 end
  end
  local bossLeft = G.boss and G.boss.st ~= 'dead'
  if #G.queue == 0 and liveFoes() == 0 and not bossLeft then
    G.locked = false; G.wave = G.wave + 1
    p.chambers = min(CHAMBERS, p.chambers + 1)
    -- the wave's dice in the air go with the wave; the chipped die's are its own
    G.shots = keep(G.shots, function(s) return s.hero or (s.chip or 0) > 0 end)
    if G.wave < #G.waves then G.go = 150; M.Sfx.play('go') end
  end
end

-- ---- the talk ----------------------------------------------------------------
-- One exchange in a run, and only with Keith Man and Mr. Kevin as the lead. On
-- Jersey Avenue's longest walk, past the shut shop, Mr. Kevin asks, and Keith
-- Man answers after a beat. A lead who has the next wave locked before the beat
-- is out is answered when that wave's last die is on the floor. It is a look
-- and nothing else: the lines are marks over two heads, no rule reads them,
-- and they throw no dice. The words and the numbers are TALK, from baked.lua.

-- A line somebody says: over the lead or over Mr. Kevin, for so many steps.
local function said(over, lines, hold) G.fx[#G.fx + 1] = { kind = 'said', over = over, lines = lines, t = 0, hold = hold } end

local function updTalk()
  if not G.kev or not playerOpen() then return end
  if not G.asked then
    if G.stage ~= TALK.stage or G.wave ~= TALK.wave or G.locked or G.p.x < TALK.mark then return end
    G.asked = true; G.owed = { t = 0, cut = false }
    said('kev', TALK.ask, TALK.held[1])
    return
  end
  local o = G.owed
  if not o then return end
  -- a wave that locks first keeps the answer until its last die is on the floor
  if G.locked then o.cut = true; return end
  if not o.cut then
    o.t = o.t + 1
    if o.t < TALK.beat then return end
  end
  G.owed = nil
  said('lead', TALK.answer, TALK.held[2])
end

local FX_LIFE = { ring = 18, star = 7, plus = 30, note = 110 }
local saidOver

local function updFx()
  for i = 1, #G.fx do
    local f = G.fx[i]
    f.t = f.t + 1
    -- a note said over an escort goes where she goes. A line of the exchange is
    -- a `said`, whose `over` is a name, and the drawing places that one
    if f.over and f.kind == 'note' then f.x, f.y = saidOver(f.over, f.str) end
  end
  G.fx = keep(G.fx, function(f) return f.t < (f.hold or FX_LIFE[f.kind] or 16) end)
end

-- The room's keeper, where a stage has its waves: two dice come in at the
-- shutter, and once both are put out and the room has stood empty a beat, two
-- more, with a chamber for the lead as a wave's end gives one.
local function updRoom()
  local p = G.p
  if #G.queue > 0 then
    G.spawnT = G.spawnT - 1
    if G.spawnT <= 0 then spawnFoe(table.remove(G.queue, 1), 0); G.spawnT = ROOM.gap end
    return
  end
  if liveFoes() > 0 then G.spawnT = ROOM.beat; return end
  G.spawnT = G.spawnT - 1
  if G.spawnT > 0 then return end
  G.queue = parseFoes(ROOM.dice)
  p.chambers = min(CHAMBERS, p.chambers + 1)
end

local function updPlay()
  G.frames = G.frames + 1
  -- the open slot's clock: the street's steps, a run's or a practice's, and no other
  if G.slot and not G.demo then G.slot.played = G.slot.played + 1; G.slot.dirty = true end
  -- a step of the street at Normal ends the run's claim to a Turbo clear (RUN)
  if not SLOT.claims() then G.turbo = false end
  drum(G.p)
  if G.stop > 0 then G.stop = G.stop - 1; return end
  if G.shake > 0 then G.shake = G.shake - 1 end
  if G.dome > 0 then G.dome = G.dome - 1 end
  if G.go > 0 then G.go = G.go - 1 end
  updRound()
  if G.echoT > 0 then G.echoT = G.echoT - 1; if G.echoT == 0 then M.Sfx.play('echo') end end
  updPlayer(G.p)
  local foes = G.foes
  for i = 1, #foes do updFoe(foes[i]) end
  -- dice do not stand inside one another, but for the chipped die, which keeps its place and moves nobody
  for i = 1, #G.foes do
    for j = i + 1, #G.foes do
      local a, b = G.foes[i], G.foes[j]
      if a.st == 'walk' and b.st == 'walk' and not a.boss and not b.boss and not a.chip and not b.chip and not a.crate and not b.crate
        and abs(a.x - b.x) < 12 and abs(a.y - b.y) < 6 then
        local s = a.y <= b.y and -1 or 1
        a.y = a.y + s * 0.5; b.y = b.y - s * 0.5
      end
    end
  end
  G.foes = keep(G.foes, notGone)
  -- nobody stands inside an escort
  local b, p = G.boss, G.p
  if b and b.st ~= 'dead' and b.st ~= 'air' and b.st ~= 'rush' and b.st ~= 'step' and b.st ~= 'leave' and p.z < 30 and p.st ~= 'fall' then
    local half, dx = BOSSES[b.boss].half + 6, p.x - b.x
    if abs(dx) < half and abs(p.y - b.y) < 8 then p.x = clamp(b.x + (dx >= 0 and half or -half), G.cam + 10, G.cam + W - 10) end
  end
  for i = 1, #G.props do local pr = G.props[i]; if pr.flash > 0 then pr.flash = pr.flash - 1 end end
  if G.machine and G.machine.flash > 0 then G.machine.flash = G.machine.flash - 1 end
  updCart()
  updShots(); updItems(); updWind(); updFx(); updPaint(); updTread(); updHead()
  -- the room has a keeper where a stage has its waves
  if G.mode == 'play' then if G.stage == PRACTICE then updRoom() else updWaves() end end
  updLift()
  updTalk()
end

-- ---- the settings, out and in ------------------------------------------------
-- The one record that outlives a launch. Nothing of a run is in it.
function M.settingsOut() return { sound = not M.Sfx.muted, speed = G.speed, buttons = G.buttons, gore = G.gore } end
local function whole(v, n) return type(v) == 'number' and v == floor(v) and v >= 0 and v < n end
function M.settingsIn(o)
  if type(o) ~= 'table' then return end
  if type(o.sound) == 'boolean' then M.Sfx.setMuted(not o.sound) end
  if whole(o.speed, #RATES) then G.speed = o.speed end
  if whole(o.buttons, #LAYOUTS) then G.buttons = o.buttons end
  if type(o.gore) == 'boolean' then G.gore = o.gore end
end
local function settingsChanged() if G.onSettings then G.onSettings() end end

-- ---- the pause ---------------------------------------------------------------
-- Two cards: the pause, and Settings under it. Up and down choose a row, the
-- hit button takes it, and Start resumes from either card. Where the game can
-- close itself (G.onClose) the pause has a fourth row that does; the web game
-- is a page, which cannot close its tab, so it has none.
local PAUSE_ROWS = { 'Resume', 'Settings', 'Exit to menu' }
local CLOSE_ROWS = { 'Resume', 'Settings', 'Exit to menu', 'Close game' }
local SET_ROWS = { 'Sound', 'Speed', 'Buttons', 'Gore', 'Back' }
-- Where Settings has its sound test (G.soundTest), the row stands above Back. Its name is the web game's.
local TEST_ROW = D.TEST_ROW
local TEST_ROWS = { 'Sound', 'Speed', 'Buttons', 'Gore', TEST_ROW, 'Back' }
M.MENU_Y, M.MENU_STEP = 74, 22
-- A card of six rows starts higher and sets them closer, so its small print stands where a card of five has it.
M.MENU_SIX = { 64, 20 }
local function menuRows() return G.menu == 'settings' and (G.soundTest and TEST_ROWS or SET_ROWS) or (G.onClose and CLOSE_ROWS or PAUSE_ROWS) end
-- Where a card's first row stands, and how far it is from one row to the next.
function M.menuAt()
  if #menuRows() > 5 then return M.MENU_SIX[1], M.MENU_SIX[2] end
  return M.MENU_Y, M.MENU_STEP
end

-- ---- the sound test ------------------------------------------------------------
-- A row in Settings, where somebody set it (G.soundTest): the main file does,
-- to hear each sound and tune on the console's speaker. Left and right choose
-- from the game's own list, every sound and then every tune, and the hit
-- button plays the one chosen. It is not a setting: nothing of it is kept, and
-- whoever keeps the settings is not told.
--
-- The pause turns the room down, and the stage's tune goes on under it. So
-- while the row is chosen the room is up again and that tune is off, and each
-- thing is heard alone, as loud as a fight plays it. A tune that was played
-- stops when another name is chosen. When the row is left, however it is left,
-- the stage's tune is asked for again and the room goes back down.
local TEST = {}
function TEST.list()
  local out = {}
  for i = 1, #D.sounds do out[#out + 1] = { 'sound', D.sounds[i] } end
  for i = 1, #D.songs do out[#out + 1] = { 'tune', D.songs[i] } end
  return out
end
-- What the row reads: a sound by its name in the list, a tune as `Tune` and its name.
function TEST.name(i)
  local it = TEST.list()[i + 1]
  if it[1] == 'tune' then return 'Tune ' .. it[2] end
  return it[2]:sub(1, 1):upper() .. it[2]:sub(2)
end
function TEST.room()
  local on = G.paused and G.menu == 'settings' and menuRows()[G.at + 1] == TEST_ROW
  if on == G.testing then return end
  G.testing = on
  if on then M.Sfx.hush(false); M.Sfx.music(nil) else M.Sfx.music(G.tune); M.Sfx.hush(G.paused) end
end
function TEST.play(way)
  local list = TEST.list()
  -- another name: whatever tune was playing stops, with the blip of any row that turns
  if way ~= 0 then G.testAt = (G.testAt + way + #list) % #list; M.Sfx.music(nil); M.Sfx.play('select'); return end
  local it = list[G.testAt + 1]
  -- a tune from its top, each time it is asked for
  if it[1] == 'tune' then M.Sfx.music(nil); M.Sfx.music(it[2]) else M.Sfx.play(it[2]) end
end
M.soundList, M.soundName = TEST.list, TEST.name
-- The line under Settings, where there is one (G.kept): each of its lines is
-- held for KEPT_HOLD steps and then gives way to the next, and round again.
M.KEPT_HOLD = 150
function M.keptLine()
  local k = G.kept
  if not k or #k == 0 then return nil end
  return k[floor(G.t / M.KEPT_HOLD) % #k + 1]
end
-- What a setting's row reads now; nil for a row that is not a setting.
local function valueOf(row)
  if row == 'Sound' then return M.Sfx.muted and 'Off' or 'On' end
  if row == 'Speed' then return RATE_NAMES[G.speed + 1] end
  if row == 'Buttons' then return LAYOUTS[G.buttons + 1].name end
  if row == 'Gore' then return G.gore and 'On' or 'Off' end
  if row == TEST_ROW then return TEST.name(G.testAt) end
  return nil
end
M.menuRows, M.valueOf = menuRows, valueOf

-- Where a line said over an escort hangs: above where their warning would, and whole on the screen.
saidOver = function(f, str)
  local half = #str * D.ADV / 2 + 4
  return clamp(f.x, G.cam + half, G.cam + W - half), f.y - f.z - BOSSES[f.boss].top - 12
end

-- Clausen notices the pause. The first time in a run that the game comes back
-- from it while she is on the stage and her call is still on, she tells
-- whoever is on the other end. The line hangs over her as "Filed" hangs over
-- her gate. She keeps walking: nothing about her changes, and no rule reads it.
local function backFromPause()
  local f = G.boss
  if G.told or not f or f.boss ~= 'clausen' or f.st == 'dead' or f.st == 'file' or f.st == 'leave' then return end
  G.told = true
  local str = BOSSES.clausen.back
  local x, y = saidOver(f, str)
  G.fx[#G.fx + 1] = { kind = 'note', str = str, x = x, y = y, t = 0, col = C.w, over = f }
end

-- His rule for a held button goes with the way back: after a pause closes, a button
-- that was held is not a press until it has been let go (In.letGo).
local function setPause(on)
  local back = G.paused and not on
  G.paused = on; G.menu = 'pause'; G.at = 0; M.Sfx.hush(on)
  TEST.room()
  if back then backFromPause(); In.letGo() end
end
M.setPause = setPause

-- Off the street, whichever screen comes next: the pause closed, and nothing of the fight left ringing.
local function leaveStreet()
  setPause(false)
  G.stop = 0; G.shake = 0; G.go = 0
end
-- Back to the title, with ready behind it. The run is dropped. The title has no
-- slot open: the one that was is kept as it stands, and shut. (On the page a
-- host may run the game with no title, a pause of its own and a shorter run:
-- that seam is the page's alone, src/68-host.js, and none of it is here.)
function exitToMenu()
  leaveStreet()
  SLOT.shut(); G.mode = 'title'; G.t = 0
  tune(nil)
end

local function menuStep()
  local Sfx, hit, rows = M.Sfx, In.hit, menuRows()
  local step = hit.a and 1 or 0
  if hit.up then G.at = (G.at + #rows - 1) % #rows; Sfx.play('select') end
  if hit.down then G.at = (G.at + 1) % #rows; Sfx.play('select') end
  local row = rows[G.at + 1]
  -- left and right turn a setting, and do nothing on any other row
  if valueOf(row) ~= nil then if hit.right then step = 1 elseif hit.left then step = -1 end end
  -- the sound test: left and right choose and the hit button plays, and no setting has changed
  if row == TEST_ROW then
    if hit.left or hit.right then TEST.play(hit.right and 1 or -1) elseif step ~= 0 then TEST.play(0) end
    return
  end
  if step == 0 then return end
  if row == 'Resume' then setPause(false); Sfx.play('pause'); return
  elseif row == 'Settings' then G.menu = 'settings'; G.at = 0; Sfx.play('select'); return
  elseif row == 'Exit to menu' then Sfx.play('select'); exitToMenu(); return
  -- at once, with no card between and no sound that would be cut short. The settings are kept as each is changed.
  elseif row == 'Close game' then SLOT.keep(); G.onClose(); return
  elseif row == 'Back' then G.menu = 'pause'; G.at = 1; Sfx.play('select'); return
  elseif row == 'Sound' then Sfx.setMuted(not Sfx.muted)
  elseif row == 'Speed' then G.speed = (G.speed + step + #RATES) % #RATES
  -- a button held under the old layout has another name under the new one: let go of them all
  elseif row == 'Buttons' then G.buttons = (G.buttons + step + #LAYOUTS) % #LAYOUTS; In.clear()
  -- off, and what is on the floor goes with it; on, and the next blow that lands is the first to show
  elseif row == 'Gore' then G.gore = not G.gore; if not G.gore then wipePaint() end end
  Sfx.play('select')
  settingsChanged()
end
-- One step of the card, and then the sound test's room, which follows the row chosen.
local function updMenu() menuStep(); TEST.room() end

-- ---- ready -------------------------------------------------------------------
-- The one screen before a run, and the one a run comes back to: one lead at a
-- time and Head out, the one filled action, chosen from the first frame. Left
-- and right change the lead where it stands. Where everything on it sits is
-- READY, in the web game's sources (src/50-game.js); the handheld has no taps.
-- To ready, with the lead the last run had still chosen.
local function toReady() G.mode = 'ready'; G.t = 0 end
M.toReady = toReady

-- ---- the save slots ----------------------------------------------------------
-- Three slots, as a cartridge has them, where somebody keeps them (G.slots): the
-- main file does, through keep.lua. What a slot keeps, the form of its file,
-- the slot screen, the initials, the card that asks and the practice list are
-- all the web game's rules, a function for a function (src/50-game.js, "the
-- save slots" and "the practice list"); the words and the places are SLOTS,
-- from the build. A slot's number, the chosen rows and the letters are counted
-- from 0, as there, and the shelf is a list from 1 whose empty places are false.

-- Out of a practice, by its clear or by the lead's fall: back to the list it was picked
-- from, with nothing of it kept but the clock. Where no slot is open, it is the title.
M.keepSlot = function() SLOT.keep() end
function SLOT.endPractice()
  if not G.slot then exitToMenu(); return end
  leaveStreet()
  SLOT.keep()
  SLOT.toList()
  tune(nil)
end
-- The best line at ready: bills, then continues.
function SLOT.bestLine(b) return 'Best: $' .. b[2] .. ' / ' .. b[1] .. (b[1] == 1 and ' continue' or ' continues') end
-- A slot's time played, in hours and minutes.
function SLOT.hmm(steps)
  local m = floor(steps / 3600)
  return string.format('%d:%02d', floor(m / 60), m % 60)
end
-- How many of the lead and stage pairs a slot has cleared, and how many there are.
function SLOT.clearedIn(s)
  local n = 0
  for i = 1, #LEADS do
    local c = s.cleared[LEADS[i]]
    if c then for j = 1, #c do if c[j] then n = n + 1 end end end
  end
  return n
end
SLOT.PAIRS = #LEADS * #STAGES
-- One receipt against another: fewest continues, then most bills, then the fastest.
function SLOT.better(a, b)
  if a[1] ~= b[1] then return a[1] < b[1] end
  if a[2] ~= b[2] then return a[2] > b[2] end
  return a[3] < b[3]
end
-- A text cut at every one of a character, as the web game's split cuts it.
function SLOT.split(str, sep)
  local out, from = {}, 1
  while true do
    local at = str:find(sep, from, true)
    if not at then out[#out + 1] = str:sub(from); return out end
    out[#out + 1] = str:sub(from, at - 1)
    from = at + 1
  end
end
-- A whole number as a file writes one, or nil: digits alone, and no more than twelve.
function SLOT.whole(v)
  if #v >= 1 and #v <= 12 and not v:find('%D') then return tonumber(v) end
  return nil
end
function SLOT.lead(id)
  for i = 1, #LEADS do if LEADS[i] == id then return true end end
  return false
end
-- What a slot's file holds, or nil for one that cannot be read.
function SLOT.read(text)
  if type(text) ~= 'string' then return nil end
  local lines = SLOT.split(text, '\n')
  -- the line break that ends the file
  if lines[#lines] == '' then lines[#lines] = nil end
  if #lines < 3 or lines[1] ~= SLOTS.form or lines[#lines] ~= SLOTS.last then return nil end
  local s = { initials = nil, played = 0, best = {}, cleared = {}, bills = 0, marks = {}, post = {}, run = nil, more = {} }
  local run = nil
  for i = 2, #lines - 1 do
    local ln = lines[i]
    local eq = ln:find('=', 1, true)
    local key, v = eq and ln:sub(1, eq - 1) or '', ln:sub((eq or 0) + 1)
    local dot = key:find('.', 1, true)
    local kind, id = dot and key:sub(1, dot - 1) or key, dot and key:sub(dot + 1) or ''
    if key == 'initials' then
      if #v ~= 3 then return nil end
      for j = 1, 3 do if not SLOTS.letters:find(v:sub(j, j), 1, true) then return nil end end
      s.initials = v
    elseif key == 'played' then
      local n = SLOT.whole(v)
      if not n then return nil end
      s.played = n
    elseif kind == 'best' and SLOT.lead(id) then
      local w, b = SLOT.split(v, ' '), {}
      if #w ~= 4 then return nil end
      for j = 1, 4 do
        b[j] = SLOT.whole(w[j])
        if not b[j] then return nil end
      end
      s.best[id] = b
    elseif kind == 'cleared' and SLOT.lead(id) then
      local c = {}
      for j = 1, #STAGES do c[j] = false end
      if v ~= '' then
        local w = SLOT.split(v, ' ')
        for j = 1, #w do
          local n = SLOT.whole(w[j])
          if not n or n < 1 or n > #STAGES then return nil end
          c[n] = true
        end
      end
      s.cleared[id] = c
    elseif key == 'bills' then
      local n = SLOT.whole(v)
      if not n then return nil end
      s.bills = n
    elseif key == 'turbo' then
      if v ~= '' then
        local w = SLOT.split(v, ' ')
        for j = 1, #w do
          if not SLOT.lead(w[j]) then return nil end
          s.marks[w[j]] = true
        end
      end
    elseif key == 'post' then
      -- a clear that waits for the board: one this build cannot read is a damaged file, and one for a lead it does not know is carried
      local c = SLOT.clearRead(v)
      if not c then return nil end
      if SLOT.lead(c.lead) then s.post[#s.post + 1] = c else s.more[#s.more + 1] = ln end
    elseif kind == 'run' and dot then
      run = run or {}
      run[#run + 1] = { id, v, ln }
    else s.more[#s.more + 1] = ln end
  end
  if run then
    local r = SLOT.runRead(run)
    if not r then return nil end
    -- a run this build cannot take up is closed as a fall closes one, its bills banked, and the slot stays (RUN)
    if SLOT.runFits(r) then s.run = r else s.bills = s.bills + r.gross - r.spent; s.closed = true end
  end
  if not s.initials then return nil end
  return s
end
-- A slot as its file holds it.
function SLOT.text(s)
  local out = { SLOTS.form, 'initials=' .. s.initials, string.format('played=%d', s.played) }
  for i = 1, #LEADS do
    local b = s.best[LEADS[i]]
    if b then out[#out + 1] = string.format('best.%s=%d %d %d %d', LEADS[i], b[1], b[2], b[3], b[4]) end
  end
  for i = 1, #LEADS do
    local c, w = s.cleared[LEADS[i]], {}
    if c then for j = 1, #c do if c[j] then w[#w + 1] = tostring(j) end end end
    if #w > 0 then out[#out + 1] = 'cleared.' .. LEADS[i] .. '=' .. table.concat(w, ' ') end
  end
  out[#out + 1] = string.format('bills=%d', s.bills)
  local marks = {}
  for i = 1, #LEADS do if s.marks[LEADS[i]] then marks[#marks + 1] = LEADS[i] end end
  if #marks > 0 then out[#out + 1] = 'turbo=' .. table.concat(marks, ' ') end
  for i = 1, #s.post do out[#out + 1] = 'post=' .. SLOT.clearText(s.post[i]) end
  if s.run then
    local lines = SLOT.runLines(s.run)
    for i = 1, #lines do out[#out + 1] = lines[i] end
  end
  for i = 1, #s.more do out[#out + 1] = s.more[i] end
  out[#out + 1] = SLOTS.last
  return table.concat(out, '\n') .. '\n'
end
-- The three slots, as whoever keeps them has them now.
function SLOT.shelf()
  G.shelf = {}
  for n = 0, SLOTS.count - 1 do
    local text, s = G.slots.read(n), false
    if type(text) == 'string' then s = SLOT.read(text) or 'damaged' end
    -- a slot whose run was closed as it was read has that to write, the next time it is written
    if type(s) == 'table' then s.n = n; s.dirty = s.closed == true end
    G.shelf[n + 1] = s
  end
end
-- The open slot, written if anything in it has moved since it was last written: one
-- write, whole. A console that will not keep it costs the game nothing but the keeping.
-- It answers whether the write was kept, and with nothing where there was none to make.
function SLOT.write(s)
  s.dirty = false
  return G.slots.write(s.n, SLOT.text(s)) and true or false
end
function SLOT.keep()
  local s = G.slot
  if not s or not s.dirty or not G.slots then return nil end
  return SLOT.write(s)
end
function SLOT.shut() SLOT.keep(); G.slot = nil end
-- A stage cleared in a run is the slot's for that lead, from the step of its clear. A
-- practice clears nothing, and nor does the title's own play.
function SLOT.stageCleared()
  local s = G.slot
  if not s or G.practice or G.demo then return end
  local c = s.cleared[G.lead]
  if not c then
    c = {}
    for j = 1, #STAGES do c[j] = false end
    s.cleared[G.lead] = c
  end
  c[G.stage + 1] = true; s.dirty = true
  SLOT.keep()
end

-- ---- the kept run --------------------------------------------------------------
-- Where a slot is open, the run is written into the slot's file at each
-- stage's door, by the game itself, and ready has Resume while the slot holds
-- one. What is kept, the form of its lines, the settlement that banks the
-- bills once and the Turbo marks are all the web game's rules, a function for
-- a function (src/50-game.js, "the kept run"); the words and the places are
-- RUN, from the build. In the record the stage is counted from 1, as its file
-- has it.

-- Whether a step played now keeps a run's claim to a Turbo clear: the speed is one of the
-- two Turbos. The one place the claim reads the setting; no rule of a fight reads either.
function SLOT.claims() return G.speed > 0 end
function SLOT.among(list, v)
  for i = 1, #list do if list[i] == v then return true end end
  return false
end
-- A kept run as a slot's file has it, from its lines in their order (the fact's name, its
-- value and the whole line), or nil for one that does not read.
function SLOT.runRead(lines)
  local r, seen = { rules = 1, paid = {}, had = {}, more = {} }, {}
  for i = 1, #lines do
    local id, v, ln = lines[i][1], lines[i][2], lines[i][3]
    if seen[id] then return nil end
    seen[id] = true
    if id == 'lead' then
      if not SLOT.lead(v) then return nil end
      r.lead = v
    elseif SLOT.among(RUN.facts, id) then
      local n = SLOT.whole(v)
      if not n then return nil end
      r[id] = n
    elseif id == 'rules' then
      local n = SLOT.whole(v)
      if not n or n < 1 then return nil end
      r.rules = n
    elseif id == 'paid' or id == 'had' then
      r[id] = v == '' and {} or SLOT.split(v, ' ')
      for j = 1, #r[id] do if not r[id][j]:find('^[a-z0-9%-]+$') then return nil end end
    else r.more[#r.more + 1] = ln end
  end
  if not r.lead then return nil end
  for i = 1, #RUN.facts do if r[RUN.facts[i]] == nil then return nil end end
  if r.stage < 1 or r.health < 1 or r.spent > r.gross or r.turbo > 1 then return nil end
  return r
end
-- Whether this build can take a kept run up (runFits in src/50-game.js).
function SLOT.runFits(r)
  return r.rules == D.RULES and r.stage <= #STAGES and r.health <= HEROES[r.lead].hp and r.chambers <= CHAMBERS
end
function SLOT.runLines(r)
  local out = { 'run.lead=' .. r.lead }
  for i = 1, #RUN.facts do out[#out + 1] = string.format('run.%s=%d', RUN.facts[i], r[RUN.facts[i]]) end
  out[#out + 1] = string.format('run.rules=%d', r.rules)
  out[#out + 1] = 'run.paid=' .. table.concat(r.paid, ' ')
  out[#out + 1] = 'run.had=' .. table.concat(r.had, ' ')
  for i = 1, #r.more do out[#out + 1] = r.more[i] end
  return out
end
-- The run's line at ready: the stage whose door it stands at, by its number and its name.
function SLOT.runLine(r) return RUN.at .. ' ' .. r.stage .. ': ' .. STAGES[r.stage].name end
-- The run as it stands at this stage's door, into the open slot: one write. A practice
-- keeps nothing, and nor does the title's own play.
function SLOT.keepDoor()
  local s = G.slot
  if not s or G.practice or G.demo then return end
  local was, p = s.run, G.p
  local r = {
    lead = G.lead, stage = G.stage + 1, seed = G.seed, health = p.hp, chambers = p.chambers, gross = G.bills + G.spent, spent = G.spent,
    knockouts = G.kos, steps = G.frames, continues = G.continues, turbo = G.turbo and 1 or 0, clock = G.t, dice = G.nextId, rules = D.RULES, paid = {}, had = {}, more = was and was.more or {},
  }
  for _, list in ipairs({ 'paid', 'had' }) do
    local known = {}
    for i = 1, #RUN[list] do
      local name, key = RUN[list][i][1], RUN[list][i][2]
      known[name] = true
      if G[key] then r[list][#r[list] + 1] = name end
    end
    -- a name a later build wrote is carried as it was
    if was then for i = 1, #was[list] do if not known[was[list][i]] then r[list][#r[list] + 1] = was[list][i] end end end
  end
  s.run = r; s.dirty = true
  G.door = SLOT.keep()
end
-- The kept run, back at its door: the lead as the door found them, the receipt so far,
-- and everything the outing has already paid or shown. The stage opens as the stage does.
function SLOT.resumeRun()
  local r = G.slot.run
  G.practice = false
  setRun(r.lead)
  local p = G.p
  p.hp = r.health; p.lag = p.hp; p.chambers = r.chambers
  G.spent = r.spent; G.bills = r.gross - r.spent; G.kos = r.knockouts; G.frames = r.steps; G.continues = r.continues; G.seed = r.seed
  for _, list in ipairs({ 'paid', 'had' }) do
    for i = 1, #RUN[list] do G[RUN[list][i][2]] = SLOT.among(r[list], RUN[list][i][1]) end
  end
  -- the claim to a Turbo clear holds only if the run comes back at a Turbo speed too
  G.turbo = r.turbo == 1 and SLOT.claims()
  G.t = r.clock; G.nextId = r.dice
  startStage(r.stage - 1)
  SLOT.keepDoor()
end
-- New run, behind its card: the kept run leaves the slot, and nothing of it is banked.
function SLOT.dropRun()
  local s = G.slot
  s.run = nil; s.dirty = true; G.readyAt = 0
  SLOT.keep()
end
-- The run's end, settled once: by its last clear (`cleared`) or by a fall with no
-- continue. One write banks the bills in hand, sets a clear against the slot's best for
-- its lead (the gross picked up is the score), marks a Turbo clear, and closes the run.
function SLOT.settle(cleared)
  local s = G.slot
  if not s or G.practice or G.demo or G.settled then return end
  G.settled = true
  if cleared then
    local now, was = { G.continues, G.bills + G.spent, G.frames, G.kos }, s.best[G.lead]
    if not was or SLOT.better(now, was) then s.best[G.lead] = now end
    if G.turbo then s.marks[G.lead] = true end
    -- the clear rides in this one write, as a line that waits for the records board
    s.post[#s.post + 1] = { lead = G.lead, kit = D.BOARD.kit, rules = D.RULES, initials = s.initials, fig = now, at = s.played }
  end
  s.bills = s.bills + G.bills; s.run = nil; s.dirty = true
  SLOT.keep()
  -- and from the slot's file it goes onto the board, which says where it placed
  if cleared then G.placed = SLOT.post(s) end
end

-- ---- the records board --------------------------------------------------------
-- One board for the three slots: ten full clears for each lead, each with its
-- slot's initials, in a kept file of its own that the keeper knows as the
-- number after the last slot. The form of its lines, the order of a board,
-- the line that waits in a slot's file and how it reaches the board, and the
-- title's turns are all the web game's rules, a function for a function
-- (src/50-game.js, "the records board"); the words and the places are
-- D.BOARD, and the number of the rules is D.RULES, both from the build. The
-- board's lead is counted from 0 and a place from 1, as there.

-- A clear as the board's file writes it, and as a slot's file writes one that waits.
function SLOT.clearText(c)
  return string.format('%s %s %d %s %d %d %d %d %d', c.lead, c.kit, c.rules, c.initials, c.fig[1], c.fig[2], c.fig[3], c.fig[4], c.at)
end
-- A clear from its words, or nil for one that does not read.
function SLOT.clearRead(v)
  local w = SLOT.split(v, ' ')
  if #w ~= 9 then return nil end
  local rules, n = SLOT.whole(w[3]), {}
  for i = 1, 5 do
    n[i] = SLOT.whole(w[4 + i])
    if not n[i] then return nil end
  end
  if not w[1]:find('^[a-z]+$') or not w[2]:find('^[a-z]+$') or not rules or rules < 1 then return nil end
  if #w[4] ~= 3 then return nil end
  for j = 1, 3 do if not SLOTS.letters:find(w[4]:sub(j, j), 1, true) then return nil end end
  return { lead = w[1], kit = w[2], rules = rules, initials = w[4], fig = { n[1], n[2], n[3], n[4] }, at = n[5] }
end
-- Whether two clears stand on one board: the lead, the kit and the number of the rules.
function SLOT.sameBoard(a, c) return a.lead == c.lead and a.kit == c.kit and a.rules == c.rules end
-- A clear onto the board, among the ten of its own. It answers with its place, counted
-- from 1, or with 0 where it does not make the ten. A clear the board already has is not
-- put there again, and answers with the place it has.
function SLOT.boardAdd(b, c)
  local mine = SLOT.clearText(c)
  local n, at, last, place = 0, 0, 0, 0
  for i = 1, #b.lines do
    local o = b.lines[i]
    if SLOT.sameBoard(o, c) then
      n = n + 1; last = i
      if SLOT.clearText(o) == mine then return n end
      if at == 0 and SLOT.better(c.fig, o.fig) then at = i; place = n end
    end
  end
  if at == 0 then
    if n >= D.BOARD.keep then return 0 end
    at = last == 0 and #b.lines + 1 or last + 1; place = n + 1
  end
  table.insert(b.lines, at, c); b.dirty = true
  -- the eleventh of its board goes
  if n + 1 > D.BOARD.keep then table.remove(b.lines, last + 1) end
  return place
end
-- What the board's file holds, or nil for one that cannot be read.
function SLOT.boardRead(text)
  if type(text) ~= 'string' then return nil end
  local lines = SLOT.split(text, '\n')
  if lines[#lines] == '' then lines[#lines] = nil end
  if #lines < 2 or lines[1] ~= D.BOARD.form or lines[#lines] ~= D.BOARD.last then return nil end
  local b = { lines = {}, more = {}, dirty = false }
  for i = 2, #lines - 1 do
    local ln = lines[i]
    if ln:sub(1, 6) ~= 'clear=' then b.more[#b.more + 1] = ln
    else
      local c = SLOT.clearRead(ln:sub(7))
      if not c then return nil end
      if SLOT.lead(c.lead) then SLOT.boardAdd(b, c) else b.more[#b.more + 1] = ln end
    end
  end
  b.dirty = false
  return b
end
-- The board as its file holds it.
function SLOT.boardText(b)
  local out = { D.BOARD.form }
  for i = 1, #b.lines do out[#out + 1] = 'clear=' .. SLOT.clearText(b.lines[i]) end
  for i = 1, #b.more do out[#out + 1] = b.more[i] end
  out[#out + 1] = D.BOARD.last
  return table.concat(out, '\n') .. '\n'
end
-- The board, as whoever keeps it has it now: its lines, none yet, or the word for a file that cannot be read.
function SLOT.readBoard()
  local text = nil
  if G.slots then text = G.slots.read(D.BOARD.n) end
  if type(text) == 'string' then G.board = SLOT.boardRead(text) or 'damaged'
  else G.board = { lines = {}, more = {}, dirty = false } end
  return G.board
end
-- One lead's ten under the rules as they are now, the best first.
function SLOT.boardLines(b, lead)
  local out = {}
  if type(b) == 'table' then
    for i = 1, #b.lines do
      local c = b.lines[i]
      if c.lead == lead and c.kit == D.BOARD.kit and c.rules == D.RULES then out[#out + 1] = c end
    end
  end
  return out
end
-- A slot's clears that wait for the board, onto it, and out of the slot once the board
-- has them: the board's write first, then the slot's. A board that cannot be read is set
-- aside whole before a line is written where it stood, and where it cannot be, or the
-- console will not hold the board, the clears wait in the slot. It answers with the place
-- of the last of them, or with 0.
function SLOT.post(s)
  if #s.post == 0 or not G.slots then return 0 end
  local b = SLOT.readBoard()
  if b == 'damaged' then
    if not G.slots.aside(D.BOARD.n) then return 0 end
    b = SLOT.readBoard()
    if b == 'damaged' then return 0 end
  end
  local place = 0
  for i = 1, #s.post do place = SLOT.boardAdd(b, s.post[i]) end
  if b.dirty then
    b.dirty = false
    if not G.slots.write(D.BOARD.n, SLOT.boardText(b)) then return place end
  end
  s.post = {}
  SLOT.write(s)
  return place
end
-- A place as the receipt says it: 1st, 2nd, 3rd, and th from there to the tenth.
function SLOT.nth(n) return n .. D.BOARD.ords[min(n, #D.BOARD.ords)] end
function SLOT.toBoard() SLOT.readBoard(); G.show = nil; G.mode = 'board'; G.t = 0 end
-- The title's own showing of the board: the leads that have a line take it in turn, by
-- the count of showings. It answers whether there was anything to show.
function SLOT.showBoard()
  if not G.slots then return false end
  local b, has = SLOT.readBoard(), {}
  for i = 1, #LEADS do if #SLOT.boardLines(b, LEADS[i]) > 0 then has[#has + 1] = i - 1 end end
  if #has == 0 then return false end
  G.boardAt = has[G.shown % #has + 1]; G.shown = G.shown + 1
  G.show = { t = 0 }; G.mode = 'board'; G.t = 0
  return true
end
-- The title's turn, once it has been left alone long enough: its play, and every second
-- time the board, where the game keeps one and it has a line to show.
function SLOT.titleTurn()
  local n = G.turns
  G.turns = n + 1
  if n % 2 == 1 and SLOT.showBoard() then return end
  M.startDemo()
end
-- The title's own showing, a step of it: anything asked ends it at the title, and so do
-- `show` steps. The press that ends it does nothing else.
function SLOT.updShow()
  local o = G.show
  local over = D.DEMO.asked()
  if not over then o.t = o.t + 1; over = o.t > D.BOARD.show end
  if over then G.show = nil; G.mode = 'title'; G.t = 0; G.alone = 0 end
end
-- The board's buttons, opened from the slot screen: left and right change the lead, and
-- any of the three buttons goes back.
function SLOT.updBoard()
  local Sfx, hit, n = M.Sfx, In.hit, #LEADS
  if hit.left then G.boardAt = (G.boardAt + n - 1) % n; Sfx.play('select')
  elseif hit.right then G.boardAt = (G.boardAt + 1) % n; Sfx.play('select') end
  if hit.b or ((hit.a or hit.start) and G.t > 12) then G.mode = 'slots'; G.t = 0; Sfx.play('select') end
end

-- The first slot that holds something, counted from 0, or -1.
function SLOT.first()
  for i = 1, SLOTS.count do if G.shelf[i] then return i - 1 end end
  return -1
end
-- The slot screen's rows: the three, Erase once any holds something, and the records
-- board, which is always the last. They are counted from 0.
function SLOT.eraseRow() return SLOT.first() >= 0 and SLOTS.count or -1 end
function SLOT.rows() return SLOTS.count + (SLOT.eraseRow() < 0 and 0 or 1) + 1 end
function SLOT.toSlots()
  SLOT.shelf()
  -- a clear that a slot's file still holds for the board goes onto it now
  for i = 1, SLOTS.count do
    local s = G.shelf[i]
    if type(s) == 'table' then SLOT.post(s) end
  end
  SLOT.readBoard()
  G.mode = 'slots'; G.t = 0; G.erasing = false; G.ask = nil; G.naming = nil
  G.slotAt = min(G.slotAt, SLOT.rows() - 1)
end
function SLOT.open(n)
  G.slot = G.shelf[n + 1]; G.readyAt = 0; G.listAt = 0; G.practice = false
  -- a slot that holds a run opens on that run's lead
  if G.slot.run then for i = 1, #LEADS do if LEADS[i] == G.slot.run.lead then G.pick = i - 1 end end end
  toReady(); M.Sfx.play('start')
end
-- A slot erased, behind its card. A damaged one is not deleted: its file is set aside.
function SLOT.erase(n)
  if G.shelf[n + 1] == 'damaged' then G.slots.aside(n) else G.slots.erase(n) end
  SLOT.shelf()
  G.erasing = false; G.slotAt = n
end
-- The card that asks before something is lost: two rows, the one that loses nothing
-- first and chosen. The jump button is that row from anywhere on the card.
function SLOT.updAsk()
  local Sfx, hit, o = M.Sfx, In.hit, G.ask
  if hit.up or hit.down then o.at = 1 - o.at; Sfx.play('select') end
  if hit.b then G.ask = nil; Sfx.play('select'); return end
  if not (hit.a or hit.start) or G.t <= 12 then return end
  G.ask = nil; Sfx.play('select')
  if o.at == 1 and o.what == 'erase' then SLOT.erase(o.n) end
  if o.at == 1 and o.what == 'fresh' then SLOT.dropRun() end
end
function SLOT.upd()
  if G.ask then SLOT.updAsk(); return end
  local Sfx, hit, n = M.Sfx, In.hit, SLOTS.count
  local take = (hit.a or hit.start) and G.t > 12
  if G.erasing then
    -- only a slot that holds something can be chosen, and the jump button goes back
    local used, at = {}, 0
    for i = 0, n - 1 do
      if G.shelf[i + 1] then
        used[#used + 1] = i
        if i == G.slotAt then at = #used - 1 end
      end
    end
    if hit.up then G.slotAt = used[(at + #used - 1) % #used + 1]; Sfx.play('select')
    elseif hit.down then G.slotAt = used[(at + 1) % #used + 1]; Sfx.play('select') end
    if hit.b then G.erasing = false; G.slotAt = n; Sfx.play('select')
    elseif take then G.ask = { what = 'erase', n = G.slotAt, at = 0 }; G.t = 0; Sfx.play('select') end
    return
  end
  local rows = SLOT.rows()
  if hit.up then G.slotAt = (G.slotAt + rows - 1) % rows; Sfx.play('select')
  elseif hit.down then G.slotAt = (G.slotAt + 1) % rows; Sfx.play('select') end
  -- the jump button goes back to the title
  if hit.b then G.mode = 'title'; G.t = 0; Sfx.play('select'); return end
  if not take then return end
  if G.slotAt == rows - 1 then SLOT.toBoard(); Sfx.play('select'); return end
  if G.slotAt == SLOT.eraseRow() then G.erasing = true; G.slotAt = SLOT.first(); G.t = 0; Sfx.play('select'); return end
  local s = G.shelf[G.slotAt + 1]
  if s and s ~= 'damaged' then SLOT.open(G.slotAt); return end
  -- an empty slot, or a damaged one taken afresh: three initials, once
  G.naming = { n = G.slotAt, letters = { 0, 0, 0 }, at = 0 }; G.mode = 'name'; G.t = 0; Sfx.play('select')
end
-- The initials: up and down change the letter, the hit button goes on to the next and
-- takes all three from the last, Start takes them from anywhere, and the jump button
-- goes back a letter and then back to the slots. The slot is written as it is made.
function SLOT.updName()
  local Sfx, hit, o, all = M.Sfx, In.hit, G.naming, #SLOTS.letters
  if hit.up then o.letters[o.at + 1] = (o.letters[o.at + 1] + 1) % all; Sfx.play('select')
  elseif hit.down then o.letters[o.at + 1] = (o.letters[o.at + 1] + all - 1) % all; Sfx.play('select') end
  if hit.right and o.at < 2 then o.at = o.at + 1; Sfx.play('select')
  elseif hit.left and o.at > 0 then o.at = o.at - 1; Sfx.play('select') end
  if hit.b then
    if o.at > 0 then o.at = o.at - 1 else G.naming = nil; G.mode = 'slots'; G.t = 0 end
    Sfx.play('select')
    return
  end
  if G.t <= 12 then return end
  if hit.a and not hit.start and o.at < 2 then o.at = o.at + 1; Sfx.play('select'); return end
  if not hit.a and not hit.start then return end
  -- a damaged file is set aside before anything is written where it stood; where that cannot be done, nothing is
  G.naming = nil
  if G.shelf[o.n + 1] == 'damaged' and not G.slots.aside(o.n) then G.mode = 'slots'; G.t = 0; Sfx.play('select'); return end
  local initials = ''
  for i = 1, 3 do initials = initials .. SLOTS.letters:sub(o.letters[i] + 1, o.letters[i] + 1) end
  G.shelf[o.n + 1] = { n = o.n, initials = initials, played = 0, best = {}, cleared = {}, bills = 0, marks = {}, post = {}, run = nil, more = {}, dirty = true }
  SLOT.open(o.n)
  SLOT.keep()
end

-- ---- the practice list ---------------------------------------------------------
-- Ready's second row, where a slot is open: the room, where the game has one
-- (G.rooms), and then each stage the slot has cleared in a run with the lead
-- who stands at ready. The places are counted from 0, the room one past the
-- run's last stage. The rules are the web game's (src/50-game.js).
function SLOT.practiceRows()
  local s, rows = G.slot, {}
  local c = s and s.cleared[LEADS[G.pick + 1]]
  if G.rooms then rows[1] = PRACTICE end
  if c then for i = 1, #STAGES do if c[i] then rows[#rows + 1] = i - 1 end end end
  return rows
end
-- Whether ready has its Practice row: a slot is open, and its list has something in it.
function SLOT.readyRows() return G.slot ~= nil and #SLOT.practiceRows() > 0 end
-- Ready's rows, from the top: Head out, or Resume and New run while the slot holds a run
-- (RUN); then Practice, where the slot has a list.
function SLOT.readyList()
  local rows = (G.slot and G.slot.run) and { 'resume', 'fresh' } or { 'go' }
  if SLOT.readyRows() then rows[#rows + 1] = 'list' end
  return rows
end
function SLOT.toList() G.mode = 'list'; G.t = 0; G.listAt = min(G.listAt, #SLOT.practiceRows()) end
function SLOT.updList()
  local Sfx, hit, rows = M.Sfx, In.hit, SLOT.practiceRows()
  local n = #rows + 1
  if hit.up then G.listAt = (G.listAt + n - 1) % n; Sfx.play('select')
  elseif hit.down then G.listAt = (G.listAt + 1) % n; Sfx.play('select') end
  -- the jump button is Back from anywhere on the list
  if hit.b then toReady(); Sfx.play('select'); return end
  if not (hit.a or hit.start) or G.t <= 12 then return end
  if G.listAt >= #rows then toReady(); Sfx.play('select'); return end
  G.practice = true; G.drill = rows[G.listAt + 1]
  Sfx.play('start'); startRun(LEADS[G.pick + 1])
end

-- ---- the idles ---------------------------------------------------------------
-- What a lead does when nothing is asked of them: at ready, or on a stretch of
-- street with no die standing. An idle is a look. No rule reads it, what it
-- throws it throws with dice of its own (`rnd`, as the paint's are), and the
-- tag team's three dice are the drawing's, never the game's dice or the bills.
-- The steps of each are IDLE, in the web game's sources (src/50-game.js).
-- A quiet street: nothing to fight, nothing in the air and nobody speaking.
local function streetQuiet()
  local p = G.p
  if G.locked or G.wave >= #G.waves or liveFoes() > 0 or #G.shots > 0 or G.owed or G.head or G.payout then return false end
  if p.st ~= 'free' or p.z ~= 0 then return false end
  -- nor the chipped die, while the screen has it
  local c = chipDie()
  if c and c.x > G.cam - CHIP.gone and c.x < G.cam + W + CHIP.gone then return false end
  for i = 1, #G.fx do if G.fx[i].kind == 'said' then return false end end
  return true
end
M.streetQuiet = streetQuiet
-- What one pass of an idle leaves to its own dice.
local function idleRoll(o)
  local function whole(n) return floor(o.rnd() * n) end
  if o.kind == 'sug' then
    local least, most = IDLE.sug.rest[1], IDLE.sug.rest[2]
    o.rest = least + whole(most - least + 1)
    o.puffs = {}
    for i = 0, IDLE.sug.puffs - 1 do
      local at = i * 12 + whole(8)
      local x = whole(3)
      local drift = whole(3) - 1
      o.puffs[#o.puffs + 1] = { at = at, x = x, drift = drift }
    end
  elseif o.kind == 'keith' then
    o.dice = {}
    for i = 1, #IDLE.keith.spots do
      local x = IDLE.keith.spots[i] + whole(3) - 1
      local y = whole(3) - 1
      local face = 1 + whole(6)
      local spin = whole(6)
      o.dice[i] = { x = x, y = y, face = face, spin = spin }
    end
  end
end
-- One step of it. Anything asked for ends the idle on the step it is asked.
local function updIdle()
  -- nobody idles in the title's own play: it leaves nothing behind it, the count of the idles included
  local quiet = G.mode == 'ready' or (G.mode == 'play' and not G.paused and not G.demo and streetQuiet())
  local asked = false
  for i = 1, #NAMES do if In.held[NAMES[i]] or In.hit[NAMES[i]] then asked = true end end
  -- and so does another lead or another screen, however it came
  local who = G.mode == 'ready' and LEADS[G.pick + 1] or G.lead
  if not quiet or asked or (G.idle and (G.idle.kind ~= who or G.idle.at ~= G.mode)) then G.still = 0; G.idle = nil; return end
  local o = G.idle
  if not o then
    G.still = G.still + 1
    if G.still < IDLE.wait then return end
    o = { kind = who, at = G.mode, t = 0, turns = 0, rnd = rng(6000 + 53 * G.mused), rest = 0, puffs = {}, dice = {} }
    G.idle = o
    G.mused = G.mused + 1
    idleRoll(o)
    return
  end
  o.t = o.t + 1
  local L = IDLE[o.kind]
  if o.kind == 'ndg' then
    if o.t >= L.turn + L.back + L.front then o.t = L.turn; o.turns = o.turns + 1 end
  elseif o.kind == 'sug' then
    if o.t >= L.drag + L.hold + L.smoke + o.rest then o.t = 0; o.turns = o.turns + 1; idleRoll(o) end
  elseif o.t >= L.again then o.t = L.down; o.turns = o.turns + 1; idleRoll(o) end
end
M.updIdle = updIdle

-- ---- Boots -------------------------------------------------------------------
-- The black cat at ready. He walks in from the side once the first idle has
-- begun, and he is a look: no rule reads him, he throws no dice, and Head out
-- never waits on him. With Never Die Guy chosen he goes along the boot, round
-- behind him once, and sits beside him; with the others he sits at the edge.
-- Where he goes and how fast is BOOTS, in the web game's sources (src/50-game.js).
-- Where he is going: the places of his walk, in order, the last where he sits.
local function bootsWay(plan)
  local x, y = READY.x, READY.y
  if plan ~= 'ndg' then return { { BOOTS.edge[1], y + BOOTS.edge[2] } } end
  return { { x + BOOTS.near, y + BOOTS.front }, { x + BOOTS.near, y - BOOTS.behind }, { x + BOOTS.seat[1], y - BOOTS.behind }, { x + BOOTS.seat[1], y + BOOTS.seat[2] } }
end
M.bootsWay = bootsWay
local function updBoots()
  if G.mode ~= 'ready' then return end
  local c = G.cat
  if not c then
    if not G.idle then return end
    c = { x = BOOTS.from, y = READY.y + BOOTS.front, dir = 1, st = 'walk', t = 0, plan = '', leg = 0 }
    G.cat = c
  end
  -- another lead, and he gets up and goes to where he sits with them
  local plan = LEADS[G.pick + 1] == 'ndg' and 'ndg' or 'edge'
  if c.plan ~= plan then c.plan = plan; c.leg = 0; c.st = 'walk'; c.t = 0 end
  c.t = c.t + 1
  if c.st ~= 'walk' then return end
  local way = bootsWay(plan)
  local gx, gy = way[c.leg + 1][1], way[c.leg + 1][2]
  if c.t % BOOTS.slow ~= 0 then
    if c.y ~= gy and (c.x == gx or c.t % 2 == 1) then c.y = c.y + sign(gy - c.y) end
    if c.x ~= gx then c.dir = sign(gx - c.x); c.x = c.x + c.dir end
  end
  if c.x == gx and c.y == gy then
    c.leg = c.leg + 1
    if c.leg >= #way then c.st = 'sit'; c.t = 0; c.dir = 1 end
  end
end
M.updBoots = updBoots

-- ---- the title plays itself ----------------------------------------------------
-- Where somebody set it (G.demos): the main file does, as a cabinet left alone
-- shows its game. A title nobody has touched for `wait` steps plays a little
-- of a stage by itself. The stand-in plays (M.botPlayer), and its buttons are
-- the game's for those steps. The lead and the stage come from the count of
-- how many times it has played, never from the game's dice: the three leads in
-- turn and the five stages in turn, so fifteen plays show every pair. It opens
-- on the street, with no card before it and no tune, and the gore is as
-- Settings has it.
--
-- Any button, the lead's fall or `most` steps ends it at the title, and the
-- press that ends it does nothing else. A stage the stand-in clears inside
-- those steps has its clear, and that ends it too. Nothing of it is kept or
-- scored: what a run does not set for itself is put back as it was (the lead
-- chosen, and the count the dice take their numbers from), and nobody idles
-- in it. DEMO is its numbers and its word, in the web game's sources
-- (src/50-game.js); the handheld has no taps.
local DEMO = D.DEMO
-- Whether anything is asked of the game this step: a button down.
function DEMO.asked()
  for i = 1, #NAMES do if In.held[NAMES[i]] or In.hit[NAMES[i]] then return true end end
  return false
end
function DEMO.start()
  local n = G.played
  G.played = n + 1
  G.demo = { t = 0, prev = {}, pick = G.pick, lead = G.lead, nextId = G.nextId }
  G.practice = false
  startRun(LEADS[n % #LEADS + 1], n % #STAGES)
  G.mode = 'play'
end
function DEMO.over()
  local d = G.demo
  exitToMenu()
  G.demo = nil
  G.pick = d.pick; G.lead = d.lead; G.nextId = d.nextId
  G.alone = 0
end
-- The stand-in's buttons for this step of it, read as In.poll reads them.
function DEMO.hands(d)
  local o, held, hit = M.botPlayer(), {}, {}
  for i = 1, #NAMES do
    local k = NAMES[i]
    held[k] = o[k] and true or false
    hit[k] = held[k] and not d.prev[k]
  end
  d.prev = held; In.held = held; In.hit = hit
end
M.startDemo, M.endDemo = DEMO.start, DEMO.over

-- ---- the screens around a run ----------------------------------------------
function M.update()
  G.t = G.t + 1
  -- the title's own play: anything asked ends it and is spent; otherwise this step's buttons are the stand-in's
  local d, ownHeld, ownHit = G.demo, In.held, In.hit
  if d then
    d.t = d.t + 1
    if DEMO.asked() or d.t > DEMO.most then DEMO.over(); return end
    DEMO.hands(d)
  end
  -- the title's own showing of the records board has no buttons either: whatever is asked ends it, and is spent
  if G.show then SLOT.updShow(); return end
  local hit = In.hit
  local any = hit.a or hit.start or hit.b
  local Sfx = M.Sfx
  if hit.mute then Sfx.setMuted(not Sfx.muted); settingsChanged() end
  local mode = G.mode
  if mode == 'title' then
    -- the press that leaves the title opens the slots, where the game has them, and ready otherwise
    if any then if G.slots then SLOT.toSlots() else toReady() end; Sfx.play('start') end
    -- left alone long enough, where the title plays itself, it does
    if G.demos and not any then
      if DEMO.asked() then G.alone = 0
      else
        G.alone = G.alone + 1
        if G.alone >= DEMO.wait then SLOT.titleTurn() end
      end
    end
  elseif mode == 'ready' then
    -- the card that asks before a kept run is dropped has the buttons while it is up
    if G.ask then SLOT.updAsk()
    else
      local moved = 0
      if hit.left then moved = -1 end
      if hit.right then moved = 1 end
      local go = hit.a or hit.start
      -- while the slot holds a run, ready is that run's: its lead stands there, and no other can be chosen
      local kept = G.slot and G.slot.run
      if kept then
        moved = 0
        for i = 1, #LEADS do if LEADS[i] == kept.lead then G.pick = i - 1 end end
      end
      if moved ~= 0 then G.pick = (G.pick + moved + 3) % 3; Sfx.play('select') end
      -- where a slot is open, Down goes down the rows under Head out or Resume, and Up comes back
      local rows = SLOT.readyList()
      if G.readyAt >= #rows then G.readyAt = 0 end
      if hit.down and G.readyAt < #rows - 1 then G.readyAt = G.readyAt + 1; Sfx.play('select')
      elseif hit.up and G.readyAt > 0 then G.readyAt = G.readyAt - 1; Sfx.play('select') end
      if go and G.t > 12 then
        local row = rows[G.readyAt + 1]
        if row == 'list' then SLOT.toList(); Sfx.play('select')
        elseif row == 'fresh' then G.ask = { what = 'fresh', at = 0 }; G.t = 0; Sfx.play('select')
        elseif row == 'resume' then Sfx.play('start'); SLOT.resumeRun()
        -- a run heads out, and where a slot is open its first door is written
        else Sfx.play('start'); G.practice = false; startRun(LEADS[G.pick + 1]); SLOT.keepDoor() end
      end
    end
  elseif mode == 'slots' then SLOT.upd()
  elseif mode == 'name' then SLOT.updName()
  elseif mode == 'list' then SLOT.updList()
  elseif mode == 'board' then SLOT.updBoard()
  elseif mode == 'intro' then
    G.introT = G.introT + 1
    if G.introT > 110 or (G.introT > 20 and any) then G.mode = 'play'; tune(PLACES[G.stage + 1].music) end
  elseif mode == 'play' then
    if hit.start then setPause(not G.paused); Sfx.play('pause')
    elseif G.paused then updMenu() end
    if not G.paused and G.mode == 'play' then updPlay() end
  elseif mode == 'clear' then
    G.clearT = G.clearT + 1
    local p = G.p
    if p.st == 'free' and G.clearT > 30 then p.st = 'win'; p.t = 0 end
    if G.clearT == BELOW.knock then knocks() end
    local kept = In.hit
    In.hit = {}
    updPlay()
    In.hit = kept
    if G.clearT > 190 or (G.clearT > 80 and any) then
      p.st = 'free'
      -- a practice ends at its clear; a run goes on to the next stage, or to the receipt after its last
      if G.practice then SLOT.endPractice()
      elseif G.stage + 1 < #STAGES then startStage(G.stage + 1); SLOT.keepDoor()
      else G.mode = 'end'; G.endT = 0; SLOT.settle(true) end
    end
  elseif mode == 'continue' then
    G.count = G.count - 1
    if G.count % 60 == 59 and G.count > 60 then Sfx.play('tick') end
    if any and G.count < 9 * 60 + 30 then
      local p = G.p
      G.continues = G.continues + 1; p.hp = p.maxHp; p.lag = p.hp; p.st = 'getup'; p.t = 0; p.inv = 130; p.chambers = max(p.chambers, 3)
      for i = 1, #G.foes do
        local f = G.foes[i]
        if not f.boss and not f.crate and hittable(f) and abs(f.x - p.x) < 70 then f.st = 'fall'; f.vz = 3; f.vx = sign(f.x - p.x) * 2 end
      end
      G.mode = 'play'; Sfx.play('rise'); tune((G.boss and G.boss.st ~= 'dead') and 'boss' or PLACES[G.stage + 1].music)
    elseif G.count <= 0 then G.mode = 'over'; G.endT = 0; Sfx.play('over'); SLOT.settle(false) end
  elseif mode == 'over' then
    G.endT = G.endT + 1
    if G.endT > 50 and any then toReady() end
  elseif mode == 'end' then
    if G.endT == 0 then Sfx.play('clear') end
    G.endT = G.endT + 1
    if G.endT > 90 and any then toReady() end
  end
  -- the lead's fall ends the title's play, and so does the end of a clear; then the buttons are the player's again
  if G.demo and G.mode ~= 'play' and G.mode ~= 'clear' then DEMO.over() end
  if G.mode ~= 'title' then G.alone = 0 end
  if d then In.held = ownHeld; In.hit = ownHit end
  updIdle()
  updBoots()
end

-- A stand-in player for the test run: walks at the nearest thing and hits it.
-- The die with a chipped corner is nothing to it, as to a lead who has never
-- met one: it walks round.
function M.botPlayer()
  local o = {}
  if G.mode ~= 'play' then if G.t % 16 == 0 then o.a = true end; return o end
  if G.paused then if G.t % 16 == 0 then o.start = true end; return o end
  local p = G.p
  local tx, ty, best = nil, 0, 1e9
  for i = 1, #G.foes do
    local f = G.foes[i]
    if hittable(f) and not f.chip and not f.crate and not (f.x < G.cam + 4 or f.x > G.cam + W - 4) then
      local d = abs(f.x - p.x) + 2 * abs(f.y - p.y)
      if d < best then best = d; tx = f.x; ty = f.y end
    end
  end
  local hitIt = true
  if tx == nil then
    for i = 1, #G.items do
      local it = G.items[i]
      if not (it.x < G.cam + 12 or it.x > G.cam + W - 12) then
        local d = abs(it.x - p.x)
        if d < best then best = d; tx = it.x; ty = it.y; hitIt = false end
      end
    end
  end
  if tx == nil then
    for i = 1, #G.props do
      local pr = G.props[i]
      if not (pr.gone or pr.x < G.cam + 8 or pr.x > G.cam + W - 8) then
        local d = abs(pr.x - p.x)
        if d < best then best = d; tx = pr.x; ty = pr.y end
      end
    end
  end
  if tx == nil then o.right = true; return o end
  local dx, dy = tx - p.x, ty - p.y
  if abs(dy) > 3 then o[dy > 0 and 'down' or 'up'] = true end
  if not hitIt then if abs(dx) > 3 then o[dx > 0 and 'right' or 'left'] = true end; return o end
  if abs(dx) > 20 then o[dx > 0 and 'right' or 'left'] = true
  elseif abs(dx) < 9 then o[dx > 0 and 'left' or 'right'] = true
  elseif sign(dx) ~= p.dir then o[dx > 0 and 'right' or 'left'] = true end
  if abs(dx) <= 27 and abs(dy) <= 8 and G.t % 6 < 2 then o.a = true end
  if p.chambers > 0 and G.t % 300 == 150 then o.s = true end
  if G.t % 500 == 499 then o.b = true end
  return o
end

-- The same stand-in with money to spend. Once the street by the machine is
-- quiet and the price is in hand, it walks to the machine and hits it; before
-- that, after it, and where the machine is behind the screen's edge, it is the
-- stand-in above. The tests buy with it, and the plain stand-in never does.
-- One that comes at the machine from past it walks a little further back than
-- one that comes up to it, so the step that turns it round leaves it in reach.
function M.botShopper()
  local m, p = G.machine, G.p
  if G.mode ~= 'play' or G.paused or not m or G.bought or G.bills < MACHINE.price or G.wave < m.after or G.locked or m.x - 18 < G.cam + 10 then return M.botPlayer() end
  local o, dx, dy = {}, m.x - 18 - p.x, m.y + 2 - p.y
  if abs(dy) > 2 then o[dy > 0 and 'down' or 'up'] = true end
  if dx > 3 then o.right = true
  elseif dx < (p.dir < 0 and -1 or -3) then o.left = true
  elseif p.dir < 0 then o.right = true
  elseif abs(dy) <= 8 and G.t % 6 < 2 then o.a = true end
  return o
end

-- The same stand-in, in a hurry. Once the wave before the service lift is over
-- it walks into the doors and, when they are open, presses Hit; before that,
-- after it, and once the doors are shut for good, it is the stand-in above.
-- The tests ride with it, and the plain stand-in walks the hall.
function M.botRider()
  local l, p = G.lift, G.p
  if G.mode ~= 'play' or G.paused or not l or (l.st ~= 'due' and l.st ~= 'open') then return M.botPlayer() end
  local o, dx, dy = {}, LIFT.x - p.x, FLOOR_TOP + 2 - p.y
  if abs(dy) > 2 then o[dy > 0 and 'down' or 'up'] = true end
  if abs(dx) > 3 then o[dx > 0 and 'right' or 'left'] = true
  elseif abs(dy) <= 2 and G.t % 6 < 2 then o.a = true end
  return o
end

-- The same stand-in, in the practice room, working the cart. It stands at the
-- cart's end away from the nearest die, on the cart's row, turns to the cart
-- and hits it, combo after combo. A die near enough to hit comes first, and
-- outside the room it is the stand-in above. The tests roll the cart with it.
function M.botCart()
  local c, p = G.cart, G.p
  if G.mode ~= 'play' or G.paused or not c then return M.botPlayer() end
  local near, best = nil, 1e9
  for i = 1, #G.foes do
    local f = G.foes[i]
    if hittable(f) then
      if abs(f.x - p.x) <= 27 and abs(f.y - p.y) <= 8 then return M.botPlayer() end
      local d = abs(f.x - c.x)
      if d < best then best = d; near = f end
    end
  end
  local o, way = {}, (near and near.x < c.x) and -1 or 1
  local dx, dy = c.x - way * 22 - p.x, c.y - p.y
  if abs(dy) > 2 then o[dy > 0 and 'down' or 'up'] = true end
  if abs(dx) > 3 then o[dx > 0 and 'right' or 'left'] = true
  elseif p.dir ~= way then o[way > 0 and 'right' or 'left'] = true
  elseif abs(dy) <= 8 and G.t % 6 < 2 then o.a = true end
  return o
end

-- The same stand-in, back for the die with a chipped corner. On an open street,
-- with that die on the screen and nothing lying there to pick up, it stands on
-- the chipped die's row, a throw away, and faces it. That is first so on the
-- walk up to the wave the die stands in, a little before that wave locks. While the die has more than
-- one hit left it punches the first die of a throw back. Once it has one, it
-- jumps the first and punches the second back, so that the second is what
-- puts the die down. A punch is begun so that the jab opens with the die just
-- inside its reach. Before that, after it, and everywhere else it is the
-- stand-in above. The tests stay for the drop with it.
function M.botHunter()
  local f, p = chipDie(), G.p
  if G.mode ~= 'play' or G.paused or not f or G.locked or M.liveFoes() > 0 or f.x > G.cam + W - 6 then return M.botPlayer() end
  for i = 1, #G.items do local it = G.items[i]; if it.x >= G.cam + 12 and it.x <= G.cam + W - 12 then return M.botPlayer() end end
  local o, dx, dy = {}, CHIP.x - 100 - p.x, CHIP.y - p.y
  -- its die on the way: the nearest in front of the lead, on the lead's row
  local s = nil
  for i = 1, #G.shots do
    local t = G.shots[i]
    if (t.chip or 0) > 0 and not t.hero and (t.x - p.x) * t.vx < 0 and abs(t.y - p.y) <= 10 and (not s or abs(t.x - p.x) < abs(s.x - p.x)) then s = t end
  end
  if s and p.st == 'free' then
    local combo = HEROES[p.kind].combo
    local gap, fast, a = abs(s.x - p.x), abs(s.vx), combo[((p.comboT > 0 and p.landed) and p.combo % #combo or 0) + 1]
    if s.chip == 1 and f.pips == 1 then if gap <= 30 then o.b = true end
    elseif gap - fast * a.pre <= a.x1 + 2 then o.a = true end
    return o
  end
  if p.st ~= 'free' then return o end
  if abs(dy) > 2 then o[dy > 0 and 'down' or 'up'] = true end
  if abs(dx) > 3 then o[dx > 0 and 'right' or 'left'] = true
  elseif p.dir ~= 1 then o.right = true end
  return o
end

return M
