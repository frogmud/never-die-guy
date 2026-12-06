-- Drawing: src/55-draw.js carried into LÖVE. Nothing fades or grows: a thing
-- is on the screen or it is not. Every picture comes from the build's sheets
-- (art/), cut from the web game's own drawing code, so a frame here is the
-- frame there. The words that name a button are the handheld's.
local D = require('baked')
local Game = require('game')

local G = Game.G
local clamp, sign, round = Game.clamp, Game.sign, Game.round
local floor, abs, max, min, cos, sin, pi = math.floor, math.abs, math.max, math.min, math.cos, math.sin, math.pi
local W, H, HUD_H, ADV, CHAMBERS = D.W, D.H, D.HUD_H, D.ADV, D.CHAMBERS
local C, HEROES, LEADS, FOES, BOSSES, STAGES = D.C, D.HEROES, D.LEADS, D.FOES, D.BOSSES, D.STAGES
local DRUM, READY, IDLE, BOOTS = D.DRUM, D.READY, D.IDLE, D.BOOTS
-- the save slots: their words and where their screens sit, and their rules
local SLOTS, Slot, RUN = D.SLOTS, Game.Slot, D.RUN

-- What the handheld calls its buttons, by the letters printed on them, for
-- each layout: the first letter a layout gives an action is the one named.
local SAYS = {}
for i = 1, #D.LAYOUTS do
  local p = D.LAYOUTS[i].pad
  local hit, jump, special, dash = p.hit:sub(1, 1), p.jump:sub(1, 1), p.special:sub(1, 1), p.dash:sub(1, 1)
  local set = hit .. ' hit  ' .. jump .. ' jump  ' .. special .. ' special  ' .. dash .. ' dash'
  SAYS[i] = {
    start = 'Press Start', legend = { 'D-pad move  ' .. hit .. ' hit  ' .. jump .. ' jump', special .. ' special  ' .. dash .. ' dash' },
    getUp = 'Press ' .. hit .. ' to get up', menu = hit .. ' picks. Start resumes', layout = set,
    -- the slot screen, its card and the practice list; then the initials
    rows = hit .. ' picks. ' .. jump .. ' goes back', letters = { 'Up and down change the letter', hit .. ' next  ' .. jump .. ' back  Start takes them' },
    -- the records board
    board = { 'Left and right change the lead', jump .. ' goes back' },
  }
end
local SAY = SAYS[1]

local M = {}
local lg
local K = 1            -- LÖVE 11 counts a colour from 0 to 1; older ones to 255
local sheet, sheetHit, sky, veilImg
local stageArt = {}
-- The practice room: one place past the run's last stage (ROOM in src/40-stages.js).
local ROOM, PRACTICE = D.ROOM, #D.STAGES
local function placeOf(i) return i == PRACTICE and ROOM or STAGES[i + 1] end
local quads, glyphQuad, bigGlyph = {}, {}, {}
-- BIG[size]: how many screen pixels one of NDG Pixel's takes at that size; 0 is the small face.
local BIG = D.BIG

function M.load()
  lg = love.graphics
  if love.getVersion and select(1, love.getVersion()) < 11 then K = 255 end
  sheet = lg.newImage('art/atlas.png')
  sheetHit = lg.newImage('art/atlas-hit.png')
  sky = lg.newImage('art/title-sky.png')
  veilImg = lg.newImage('art/veil.png')
  for i = 1, #STAGES do
    stageArt[i] = { near = lg.newImage('art/stage' .. i .. '.png'), far = STAGES[i].far and lg.newImage('art/stage' .. i .. '-far.png') or nil }
  end
  -- the practice room, one place past the run's last stage
  stageArt[PRACTICE + 1] = { near = lg.newImage('art/room.png') }
  local sw, sh = sheet:getDimensions()
  for key, s in pairs(D.sprites) do
    quads[key] = { q = lg.newQuad(s.x, s.y, s.w, s.h, sw, sh), ax = s.ax, ay = s.ay }
  end
  for ch, at in pairs(D.glyphs) do glyphQuad[ch] = lg.newQuad(at[1], at[2], 5, 9, sw, sh) end
  for ch, g in pairs(D.big) do
    bigGlyph[ch] = { q = g.w > 0 and g.h > 0 and lg.newQuad(g.x, g.y, g.w, g.h, sw, sh) or nil, adv = g.adv, lsb = g.lsb, top = g.top }
  end
end

local function ink(col) lg.setColor(col[1] * K, col[2] * K, col[3] * K, K) end

local function R(x, y, w, h, col)
  ink(col); lg.rectangle('fill', round(x), round(y), w, h)
end
local function Ln(x0, y0, x1, y1, col, t)
  t = t or 1
  ink(col)
  local s = math.ceil(max(abs(x1 - x0), abs(y1 - y0), 1))
  for i = 0, s do lg.rectangle('fill', round(x0 + (x1 - x0) * i / s), round(y0 + (y1 - y0) * i / s), t, t) end
end
local function Frame(x, y, w, h, col) R(x, y, w, 1, col); R(x, y + h - 1, w, 1, col); R(x, y, 1, h, col); R(x + w - 1, y, 1, h, col) end

local function textW(str, scale)
  scale = scale or 1
  local k = BIG[scale] or 0
  if k == 0 then return (#str * ADV - 1) * scale end
  local n = 0
  for i = 1, #str do n = n + (bigGlyph[str:sub(i, i)] or bigGlyph[' ']).adv end
  return (n - 2) * k -- without the pixel of air at each end
end

-- Draw words. align: 0 from the left, 1 centred on x, 2 ending at x.
-- A size of 2 and up is set in NDG Pixel; the small print is the game's own face.
local function text(str, x, y, col, scale, align)
  str = tostring(str); scale = scale or 1
  if align == 1 then x = x - floor(textW(str, scale) / 2) elseif align == 2 then x = x - textW(str, scale) end
  x = round(x); y = round(y)
  ink(col)
  local k = BIG[scale] or 0
  if k > 0 then
    -- the capitals sit in the middle of the band the small face would fill
    local base = y + 7 * scale - round((7 * scale - 12 * k) / 2)
    local pen = x - k
    for n = 1, #str do
      local g = bigGlyph[str:sub(n, n)] or bigGlyph[' ']
      if g.q then lg.draw(sheet, g.q, pen + g.lsb * k, base + g.top * k, 0, k, k) end
      pen = pen + g.adv * k
    end
    return
  end
  for n = 1, #str do
    local q = glyphQuad[str:sub(n, n)]
    if q then lg.draw(sheet, q, x, y, 0, scale, scale) end
    x = x + ADV * scale
  end
end

-- Words with an ink edge, for lettering that sits on a busy picture.
local function inked(str, x, y, col, scale, align)
  scale = scale or 1
  local o = (BIG[scale] or 0) > 0 and BIG[scale] or scale
  for j = -1, 1 do for i = -1, 1 do
    if i ~= 0 or j ~= 0 then text(str, x + i * o, y + j * o, C.ink, scale, align) end
  end end
  text(str, x, y, col, scale, align)
end

local function sprite(skin, pose, v)
  return quads[skin .. '|' .. pose .. '|' .. (v or 0)] or quads[skin .. '|' .. pose .. '|0'] or quads[skin .. '|idle0|0']
end
local function prop(name) return quads['prop|' .. name] end
local function headArt(part) return quads['head|' .. part] end
local function idleArt(name) return quads['idle|' .. name] end
local function bootsArt(name) return quads['boots|' .. name] end
-- Where a frame of Stitch-Up Girl's puts the middle of her head, from the mark on the floor.
local function headAt(pose) return D.HEADS[pose] or D.HEADS.idle0 end
local function bossSprite(kind, pose) return quads['boss|' .. kind .. '|' .. pose] end

-- Draw a sprite with its floor mark at x, y. dir -1 turns it to face left.
local function blit(s, x, y, dir, white)
  if not s then return end
  lg.setColor(K, K, K, K)
  lg.draw(white and sheetHit or sheet, s.q, round(x), round(y), 0, (dir or 1) >= 0 and 1 or -1, 1, s.ax, s.ay)
end

local function shadow(x, y, w)
  x = round(x); y = round(y)
  R(x - w + 2, y - 2, w * 2 - 4, 1, C.d1); R(x - w, y - 1, w * 2, 2, C.d1); R(x - w + 2, y + 1, w * 2 - 4, 1, C.d1)
end
local function blinkOn(t, rate) return Game.CALM or floor(t / 2 ^ (rate or 3)) % 2 == 0 end
local function bit(t, n) return floor(t / 2 ^ n) % 2 end

-- ---- the idles ---------------------------------------------------------------
-- The lead's idle (IDLE in src/50-game.js), drawn where the lead stands: x and y
-- are the lead's mark on the floor, on the screen, and dir the way they face.
-- Where Mr. Kevin is while the tag team has its dice out, from Keith Man's mark.
local function idleKev(o)
  local L = IDLE.keith
  return L.kev - ((o.t >= L.reach and o.t < L.off) and 5 or 0)
end
-- Whether Never Die Guy's back is turned.
local function idleBack(o)
  local L = IDLE.ndg
  return o.kind == 'ndg' and o.t >= L.turn and o.t < L.turn + L.back
end
local HOP = { 0, 2, 3, 2 }
local function drawIdle(o, x, y, dir)
  local L, t = IDLE[o.kind], o.t
  if o.kind == 'ndg' then blit(idleArt(idleBack(o) and 'ndg.back' or 'ndg.pockets'), x, y, dir); return end
  if o.kind == 'sug' then
    blit(idleArt(t < L.drag and 'sug.drag' or 'sug.rest'), x, y, dir)
    -- the smoke: a few small puffs from her mouth, each on for a while and then gone
    local s = t - L.drag - L.hold
    for i = 1, #o.puffs do
      local pf = o.puffs[i]
      local a = s - pf.at
      if a >= 0 and a < L.puff then
        local px, py = x + dir * (8 + pf.x + pf.drift * floor(a / 8)), y - 30 - floor(a / 4)
        R(px - 1, py - 1, 2, 2, C.g2); R(px + dir - 1, py - 2, 1, 1, C.g3)
      end
    end
    return
  end
  -- the pot, Keith Man, Mr. Kevin across the game from him, and the dice in front of them all
  blit(idleArt('pot'), x + dir * L.pot, y - 2, dir)
  local hand = (t >= L.out - 8 and t < L.out + 10) and 'keith.roll' or ((t >= L.cover and t < L.up) and 'keith.cover' or nil)
  blit(hand and idleArt(hand) or sprite('keith', 'crouch', 0), x, y, dir)
  blit(idleArt((t >= L.reach and t < L.off) and 'kevin.reach' or 'kevin.squat'), x + dir * idleKev(o), y - 2 - (Game.CALM and 0 or bit(G.t, 4)), -dir)
  if t < L.out or t >= L.up then return end
  for i = 1, #o.dice do
    local d, stop = o.dice[i], L.stops[i]
    local moving, a = t < stop, min(1, (t - L.out) / (stop - L.out))
    local dx, hop = round(10 + (d.x - 10) * a), moving and HOP[floor(t / 2) % 4 + 1] or 0
    blit(idleArt('die' .. (moving and ((floor(t / 4) + d.spin) % 6 + 1) or d.face)), x + dir * dx, y + d.y + 1 - hop, 1)
  end
end

-- ---- Boots -------------------------------------------------------------------
-- The frame he is in: walking, with his tail up along the boot, or sitting, seen
-- from behind while Never Die Guy's back is turned, so the two look the same way.
local function bootsFrame(c)
  if c.st == 'walk' then return ((c.plan == 'ndg' and c.leg == 0 and abs(c.x - READY.x) <= BOOTS.brush) and 'brush' or 'walk') .. bit(c.t, 3) end
  local flick = (not Game.CALM and c.t % BOOTS.flick[1] >= BOOTS.flick[1] - BOOTS.flick[2]) and 1 or 0
  return ((c.plan == 'ndg' and G.idle and idleBack(G.idle)) and 'back' or 'sit') .. flick
end
M.bootsFrame = bootsFrame
-- He is drawn behind the lead while he is further up the street than the lead's row, and in front otherwise.
local function drawBoots(behind)
  local c = G.cat
  if not c or (c.y < READY.y) ~= behind then return end
  shadow(c.x, c.y, 6)
  blit(bootsArt(bootsFrame(c)), c.x, c.y, c.dir)
end

local function heroPose(p)
  local h, st = HEROES[p.kind], p.st
  if st == 'free' then return p.walkT > 0 and ('walk' .. floor(p.walkT * h.speed / 7) % 4) or ('idle' .. bit(G.t, 4)) end
  if st == 'atk' then return (p.atk.wind and p.t < p.atk.pre) and 'wind' or p.atk.pose end
  if st == 'jump' then return 'jump' end
  if st == 'jkick' then return 'jkick' end
  if st == 'dash' then return 'dash' end
  if st == 'land' or st == 'getup' then return 'crouch' end
  if st == 'hurt' then return 'hurt' end
  if st == 'fall' then return p.vz > 0 and 'hurt' or 'lie' end
  if st == 'down' or st == 'dead' then return 'lie' end
  if st == 'spec' then
    if p.kind == 'ndg' then return p.t < 14 and 'raise' or 'slam' end
    if p.kind == 'sug' then return p.t < 8 and 'wind' or 'cast' end
    -- a tap on the dome holds a fist against it, one and then the other
    if p.t < 14 then return p.tapT > 0 and ('drum' .. p.taps % 2) or 'wind' end
    return p.t < 28 and 'shoot' or 'idle0'
  end
  if st == 'win' then return 'win' end
  -- in the lift they stand and wait
  if st == 'ride' then return 'idle0' end
  return 'idle0'
end
local function foePose(f)
  local d, st = FOES[f.kind], f.st
  if st == 'walk' then return f.moving and ('walk' .. floor(f.walkT / 8) % 4) or ('idle' .. bit(G.t, 4)) end
  if st == 'wind' then return 'wind' end
  -- the chipped die holds the arm out, the hand empty, from its first die until it reaches for its second
  if st == 'strike' then return (f.t <= d.act + 5 or (f.chip and f.shot == 0)) and d.strike or 'idle0' end
  if st == 'hurt' then return 'hurt' end
  if st == 'fall' then return f.vz > 0 and 'hurt' or 'lie' end
  if st == 'down' or st == 'ko' then return 'lie' end
  if st == 'getup' then return 'crouch' end
  return 'idle0'
end
-- Clausen's frames: on the call, hands free with the case, hands free without it.
local function clausenPose(f)
  local set = (not f.spk or (f.st == 'leave' and not G.phone)) and 'c' or (f.bag and 'f' or 'o')
  local st = f.st
  if st == 'speaker' then return f.t < 20 and 'set' or 'fidle0' end
  if st == 'mark' then return 'mark' end
  if st == 'file' then return f.t < 36 and 'mark' or 'oidle0' end
  if st == 'hurt' then return set .. 'hurt' end
  if st == 'step' then return set .. 'walk1' end
  if st == 'leave' and G.phone and not f.moving then return 'set' end
  return set .. (f.moving and ('walk' .. floor(G.t / 8) % 4) or ('idle' .. bit(G.t, 4)))
end
local BOSS_WALK = { 'idle0', 'walk', 'idle1', 'walk' }
local function bossPose(f)
  if f.boss == 'clausen' then return clausenPose(f) end
  local b, st = BOSSES[f.boss], f.st
  if st == 'walk' then return BOSS_WALK[floor(G.t / 16) % 4 + 1] end
  if st == 'wind' or st == 'crouch' or st == 'air' or st == 'rear' or st == 'coil' then return 'wind' end
  if st == 'rush' or st == 'spin' then return 'hit' end
  if st == 'hit' then return f.t <= b.act + 8 and 'hit' or 'idle0' end
  if st == 'hurt' then return 'hurt' end
  if st == 'dead' then return 'down' end
  return 'idle0'
end

-- A white spark, in its two held shapes: the burst, and the four points it leaves.
local function sparkle(x, y, late)
  x = round(x); y = round(y)
  if late then R(x - 3, y - 3, 1, 1, C.w); R(x + 3, y - 3, 1, 1, C.w); R(x - 3, y + 3, 1, 1, C.w); R(x + 3, y + 3, 1, 1, C.w)
  else R(x - 2, y, 5, 1, C.w); R(x, y - 2, 1, 5, C.w) end
end

-- The gate in the floor: a red rim while it sets, and ink inside it once it is
-- open. The one at the crater is the wide one, and it stays.
local function drawGate(gate, cam)
  local d = BOSSES.clausen.gate
  local rx, ry = gate.stay and d.big[1] or d.rx, gate.stay and d.big[2] or d.ry
  local x, y, beat = round(gate.x - cam), round(gate.y), Game.CALM and 0 or bit(G.t, 2)
  for j = -ry, ry do
    local half = round(rx * math.sqrt(1 - (j * j) / (ry * ry)))
    if gate.on then
      R(x - half, y + j, half * 2 + 1, 1, C.k)
      if half > 5 and (j + ry) % 3 == 1 then R(x - half + 3 + ((j + beat) % 2) * 4, y + j, half * 2 - 9, 1, C.d2) end
      R(x - half - 1, y + j, 2, 1, C.r); R(x + half, y + j, 2, 1, C.r)
    elseif (j + ry + beat) % 2 == 1 then R(x - half - 1, y + j, 2, 1, C.r); R(x + half, y + j, 2, 1, C.r) end
  end
  if gate.on then R(x - 3, y - ry - 1, 7, 1, C.r); R(x - 3, y + ry + 1, 7, 1, C.r) end
end

-- The paint on the floor, where the gore setting is on: each stain is one
-- picture off the sheet, turned for paint that went left. A stain keeps the
-- picture it was first drawn with, so a frame looks nothing up twice.
local function drawStains(cam)
  local list = G.stains
  if #list == 0 then return end
  lg.setColor(K, K, K, K)
  for i = 1, #list do
    local s = list[i]
    local x = s.x - cam
    if x > -90 and x < W + 90 then
      local q = s.q
      if not q then q = quads['stain|' .. s.kind .. '|' .. abs(s.len)]; s.q = q end
      if q then lg.draw(sheet, q.q, x, s.y, 0, s.len < 0 and -1 or 1, 1, q.ax, q.ay) end
    end
  end
end

-- A line somebody says stands over them, goes where they go and keeps to the
-- screen. Mr. Kevin hovers higher than Keith Man stands, so both are read from
-- over his head: `up` from the floor to the line's last row. Where it stands:
-- the middle of its rows, and the top of its first.
local SAID = D.SAID
local function saidAt(f, cam)
  local b = f.over == 'kev' and G.kev or G.p
  local wide = 0
  for i = 1, #f.lines do wide = max(wide, textW(f.lines[i])) end
  local half = math.ceil(wide / 2) + 2
  return clamp(round(b.x) - cam, half, W - half), round(b.y) - SAID.up - (#f.lines - 1) * SAID.step
end
M.saidAt = saidAt

-- The machine's sign: a board on a post behind it, over the walk line like the
-- rest of the wall. Lit while the one thing is for sale, and dark once it is
-- sold, with the same words and no new one.
local function drawSign(cam)
  local sgn = D.MACHINE.sign
  local tw, x, y = textW(sgn), D.MACHINE.board[1] - cam, D.MACHINE.board[2]
  local x0, col = x - floor(tw / 2) - 4, G.bought and C.g1 or C.w
  R(x - 1, y, 2, D.WALL_Y - y, C.g1)
  R(x0, y - 13, tw + 8, 13, C.k); Frame(x0, y - 13, tw + 8, 13, col)
  text(sgn, x, y - 10, col, 1, 1)
end

-- The service lift, in the stairwell: its two pairs of doors, drawn over the
-- stage and under everybody. How each pair stands, from the rules' count:
-- 0 shut, 1 halfway, 2 open, for where it is taken and where it lets out.
local LIFT, LIFT_BOX = D.LIFT, D.LIFT_BOX
local function liftArt(name) return quads['lift|' .. name] end
local function liftDoors(l)
  local a = LIFT.ajar
  if l.st == 'open' then return l.t < a and 1 or 2, 0 end
  if l.st == 'shut' then return 1, 0 end
  if l.st == 'in' then return l.t < LIFT.board and 2 or (l.t < LIFT.board + a and 1 or 0), 0 end
  if l.st == 'out' then return 0, (l.t < a or l.t >= a + LIFT.stay) and 1 or 2 end
  return 0, 0
end
M.liftDoors = liftDoors
-- What stands over the cab, and over whoever is in it: the frame, and the leaves of a pair that is not open.
local function drawLeaves(x, n) blit(liftArt(n == 2 and 'open' or (n > 0 and 'ajar' or 'shut')), x, D.WALL_Y - 1) end
-- Whether the lead is in the cab, which the drawing of the lead takes care of.
local function riding() return G.p ~= nil and G.p.st == 'ride' end
-- The cab, the leaves and the sign of each pair. The sign is lit while its
-- doors are open or somebody is behind them, and dark otherwise: the same
-- word, and no new one. The leaves over a lead in the cab wait for the lead.
local function drawLift(cam)
  local l = G.lift
  local taken, out = liftDoors(l)
  local tw, inside = textW(LIFT.sign) + 8, riding() and (l.st == 'in' and 0 or 1) or -1
  for i = 0, 1 do
    local x, top, n = (i == 0 and LIFT.x or LIFT.out) - cam, D.WALL_Y - LIFT_BOX.h, i == 0 and taken or out
    if x >= -tw and x <= W + tw then
      local col = (n > 0 or inside == i) and C.w or C.g1
      blit(liftArt('cab'), x, D.WALL_Y - 1)
      if inside ~= i and n < 2 then drawLeaves(x, n) end
      R(x - floor(tw / 2), top - 13, tw, 11, C.k); Frame(x - floor(tw / 2), top - 13, tw, 11, col)
      text(LIFT.sign, x, top - 11, col, 1, 1)
    end
  end
end

-- Stitch-Up Girl's head where she left it, over everybody: the stitch while it
-- is taut, from her collar to the head, then the head, or the bow alone once
-- the head is back on. See "the head left behind" in the rules.
local function drawHead(hd, cam)
  local p, at = G.p, headAt('idle0')
  local hx, hy = round(hd.x - cam) + hd.dir * at[1], round(hd.y) + at[2]
  if hd.st == 'taut' then
    local to = headAt(heroPose(p))
    local nx, ny = round(p.x - cam) + (p.dir > 0 and to[1] or -to[1] - 1), round(p.y - p.z) + to[2] + 3
    Ln(nx - 1, ny - 1, hx - 1, hy + 5, C.k, 3); Ln(nx, ny, hx, hy + 6, C.w)
  end
  blit(headArt(hd.st == 'bow' and 'bow' or 'head'), hx, hy, hd.dir)
end

-- The bus's passengers, on Jersey Avenue: three heads at its windows, drawn
-- over the stage. Each faces the lead. While a heavy blow is being looked at
-- (G.blow) all three face where it landed instead. Once the lead is past the
-- far end of the bus two sit back and face the way the bus does, and the last
-- is at the next window along, facing after the lead. Held drawings: nothing
-- here moves by itself, and nothing reads it.
local BUS, RIDERS = D.BUS, D.RIDERS
local function drawRiders(cam)
  local p = G.p
  if G.stage ~= BUS.stage or not p then return end
  local wn = BUS.win
  local seen = G.blow ~= nil and G.frames < G.blow.ends
  local to = seen and G.blow.x or p.x
  local past = p.x > BUS.x + BUS.w
  local n = #RIDERS.seats
  for i = 1, n do
    local seat = RIDERS.seats[i]
    local moved = past and i == n
    local x = BUS.x + wn.x + (moved and seat + 1 or seat) * wn.step + floor(wn.w / 2)
    local look = moved and 'lean' or ((past and not seen) and 'ahead' or 'turn')
    blit(quads['rider|' .. (i - 1) .. '|' .. look], x - cam, wn.y + wn.h - 1, (look == 'ahead' or to >= x) and 1 or -1)
  end
end

-- The poster over the poster, on Jersey Avenue: the new sheet, as far off the
-- wall as the blows nearby have brought it (G.peel). Held drawings, drawn over
-- the stage and under everybody on it. Nothing reads it.
local POSTER = D.POSTER
local function drawPoster(cam)
  if G.stage ~= POSTER.stage then return end
  blit(quads['sheet|' .. G.peel], POSTER.x + POSTER.off[1] - cam, POSTER.y + POSTER.off[2])
end

local function byDepth(a, b) if a.y ~= b.y then return a.y < b.y end return a.n < b.n end

local function drawWorld()
  local st, art, p = placeOf(G.stage), stageArt[G.stage + 1], G.p
  local jolt = (G.shake > 0 and not Game.CALM) and (G.shake % 2 == 1 and 2 or -2) or 0
  local cam = round(G.cam) + jolt
  R(0, 0, W, H, C.k)
  lg.setColor(K, K, K, K)
  if art.far then
    local fx = round(G.cam * st.farRate) % 512
    lg.draw(art.far, -fx, st.farY); lg.draw(art.far, 512 - fx, st.farY)
  end
  lg.draw(art.near, -cam, 0)
  drawRiders(cam)
  drawPoster(cam)
  if G.machine then drawSign(cam) end
  if G.lift then drawLift(cam) end
  drawStains(cam)

  local list = {}
  local function add(y, kind, o) list[#list + 1] = { y = y, kind = kind, o = o, n = #list } end
  for i = 1, #G.props do local pr = G.props[i]; if not pr.gone then add(pr.y, 'pr', pr) end end
  if G.machine then add(G.machine.y, 'm', G.machine) end
  -- the cart is behind whoever stands on its row
  if G.cart then add(G.cart.y - 0.3, 'c', G.cart) end
  for i = 1, #G.items do add(G.items[i].y - 0.5, 'it', G.items[i]) end
  -- the wind's scrap is on the floor with the bills, and behind whoever stands on its row: flat to the deck, it has no shadow
  if G.gust then add(G.gust.y - 0.6, 'w', G.gust) end
  for i = 1, #G.foes do add(G.foes[i].y, 'f', G.foes[i]) end
  for i = 1, #G.shots do add(G.shots[i].y + 0.2, 's', G.shots[i]) end
  if p then add(p.y + 0.1, 'p', p) end
  if G.kev then add(G.kev.y - 0.2, 'k', G.kev) end
  table.sort(list, byDepth)
  -- her head hangs in the air and has a shadow of its own; the bow is too small for one
  if G.head and G.head.st ~= 'bow' then shadow(G.head.x - cam, G.head.y, 4) end

  for i = 1, #list do
    local e, o = list[i], list[i].o
    if e.kind == 'pr' then shadow(o.x - cam, o.y, 10)
    elseif e.kind == 'm' then shadow(o.x - cam, o.y, 13)
    elseif e.kind == 'c' then shadow(o.x - cam, o.y, 12)
    elseif e.kind == 'it' then shadow(o.x - cam, o.y, 6)
    elseif e.kind == 'f' then shadow(o.x - cam, o.y, o.boss and BOSSES[o.boss].shade or (o.kind == 'boxcar' and 11 or o.crate and 10 or 8))
    elseif e.kind == 's' then shadow(o.x - cam, o.y, 4)
    -- the scrap is flat to the deck: no shadow
    elseif e.kind == 'w' then
    -- a lead in the lift's cab is behind the walk line, and so is Mr. Kevin: no shadow on the floor
    elseif riding() then
    elseif e.kind == 'p' then shadow(o.x - cam, o.y, 8)
    -- Mr. Kevin's is under him, and while the dice are out he is across the game from Keith Man
    elseif G.idle then shadow(p.x + p.dir * idleKev(G.idle) - cam, p.y, 5)
    else shadow(o.x - cam, o.y, 5) end
  end
  for i = 1, #G.fx do
    local f = G.fx[i]
    if f.kind == 'ring' then
      local r = 18 + floor(f.t / 3) * 12
      ink(bit(f.t, 1) == 1 and C.w or C.y)
      for a = 0, 47, 2 do
        local an = a / 48 * pi * 2
        lg.rectangle('fill', round(f.x - cam + cos(an) * r), round(f.y + sin(an) * r * 0.32), 2, 2)
      end
    end
  end

  if G.gate then drawGate(G.gate, cam) end
  if G.phone then blit(prop('phone'), G.phone.x - cam, G.phone.y, 1) end

  for i = 1, #list do
    local e, o = list[i], list[i].o
    -- a breakable with one hit left wears its cracked drawing
    if e.kind == 'pr' then blit(prop(o.hp == 1 and (o.kind .. D.CRACKED) or o.kind), o.x - cam, o.y, 1, o.flash > 0)
    -- the machine is lit until its one thing is sold
    elseif e.kind == 'm' then blit(prop(G.bought and ('machine' .. D.SOLD) or 'machine'), o.x - cam, o.y, 1, o.flash > 0)
    -- the cart wears the drawing its wheels have turned to
    elseif e.kind == 'c' then blit(quads['cart|' .. o.turn], o.x - cam, o.y, 1, o.flash > 0)
    -- the scrap turns over as it goes, and where things hold still it goes flat
    elseif e.kind == 'w' then blit(quads['scrap|' .. (Game.CALM and 0 or bit(o.t, 2))], o.x - cam, o.y, 1)
    elseif e.kind == 'it' then
      -- the heal is one thing to the rules, and wears the stage's plate
      blit(prop(o.kind == 'chicken' and D.PLATES[G.stage + 1] or o.kind), o.x - cam, o.y - o.z - ((o.z == 0 and not Game.CALM and bit(G.t, 4) == 1) and 1 or 0), 1)
    elseif e.kind == 's' then blit(prop(o.kind), o.x - cam, o.y - o.z, sign(o.vx))
    elseif e.kind == 'k' then
      -- while the lead idles, the idle draws him, and in the lift's cab the lead's drawing does
      if not G.idle and not riding() then blit(sprite('kevin', o.pointT > 0 and 'point' or ('hover' .. bit(G.t, 3)), bit(G.t, 3)), o.x - cam, o.y - o.z, o.dir) end
    elseif e.kind == 'f' then
      local f, x, y = o, o.x - cam, o.y - o.z
      if f.boss then
        blit(bossSprite(f.boss, bossPose(f)), x, y, f.dir, f.flash > 0)
        if f.st == 'wind' or f.st == 'crouch' or f.st == 'rear' or f.st == 'coil' or f.st == 'mark' then inked('!', x, y - BOSSES[f.boss].top, C.r, 2, 1) end
      elseif f.crate then
        -- the die under a crate is the crate: flat on the floor, or up on its two feet, at one of a step's two places
        blit(f.up and quads['crate|' .. (f.moving and bit(f.walkT, 3) or 0)] or prop('crate'), x, y, 1, f.flash > 0)
      elseif not (f.st == 'ko' and f.t > 18 and not blinkOn(f.t, 1)) then
        -- the chipped die wears its own skin, and in its reach behind its back the second die is in its hand
        blit(sprite(f.chip and 'chipped' or f.kind, foePose(f), f.pips), x, y, f.dir, f.flash > 0)
        if f.chip and f.st == 'wind' and f.shot == 1 then blit(prop('die'), x - f.dir * D.CHIP.hand[1], y - D.CHIP.hand[2], f.dir) end
        -- the taker's bill, folded under its arm
        if (f.holds or 0) > 0 then blit(prop('bill'), x - f.dir * D.TAKER.arm[1], y - D.TAKER.arm[2], f.dir) end
        if f.st == 'wind' then inked('!', x, y - (f.kind == 'boxcar' and 60 or 50), C.r, 1, 1) end
        if f.stitched > 0 and f.st == 'hurt' then
          Ln(x - 8, y - 24, x + 8, y - 18, C.k, 3); Ln(x - 8, y - 23, x + 8, y - 17, C.w)
          for n = -6, 6, 4 do R(x + n, y - 23 + round((n + 8) * 0.37) - 2, 1, 5, C.w) end
        end
      end
    elseif e.kind == 'p' then
      local x, y = p.x - cam, p.y - p.z
      if riding() then
        -- in the cab: Mr. Kevin over his shoulder, the lead on the cab's floor, and the doors' leaves over both
        local taken, out = liftDoors(G.lift)
        local n = G.lift.st == 'in' and taken or out
        if n > 0 then
          if G.kev then blit(sprite('kevin', 'hover0', 0), x - p.dir * LIFT.kev[1], LIFT.sill - LIFT.kev[2], p.dir) end
          blit(sprite(HEROES[p.kind].skin, heroPose(p), 0), x, LIFT.sill, p.dir)
        end
        drawLeaves(x, n)
      elseif G.idle then drawIdle(G.idle, x, y, p.dir)
      elseif not (p.inv > 0 and p.st ~= 'spec' and p.st ~= 'dash' and not blinkOn(G.t, 1)) then
        local h = HEROES[p.kind]
        -- while her head is somewhere else the frame has none, and the bow is the last thing back
        blit(sprite(h.skin, heroPose(p), G.head and (G.head.st == 'bow' and 2 or 1) or 0), x, y, p.dir, p.flash > 0)
        -- the thread, for the frames it is out
        local a, reach = p.atk, 0
        if p.st == 'spec' and p.kind == 'sug' and p.t >= 8 and p.t < 20 then reach = 170 end
        if p.st == 'atk' and a and a.whip and p.t >= a.pre and p.t < a.pre + a.act + 3 then reach = a.x1 end
        if reach ~= 0 then
          local x0, x1, yy = x + p.dir * 16, clamp(x + p.dir * reach, 2, W - 2), y - 25
          R(min(x0, x1), yy - 1, abs(x1 - x0), 3, C.k)
          R(min(x0, x1), yy, abs(x1 - x0), 1, C.w)
          R(x1 - 1, yy - 2, 3, 5, C.w)
        end
        if G.dome > 0 then
          for n = 0, 40 do
            if (n + (Game.CALM and 0 or floor(G.t / 2))) % 2 == 0 then
              local an = n / 40 * pi
              R(x + cos(an) * 32 - 1, y + 2 - sin(an) * 52, 2, 2, n % 4 < 2 and C.w or C.y)
            end
          end
          -- the drum: a mark where the fist meets the dome, and after a third tap white sparks round the rim
          if p.tapT > 0 then local at = DRUM.fist[p.taps % 2 + 1]; sparkle(x + p.dir * at[1], y - at[2], false) end
          if G.rim > 0 then
            for n = 0, 8 do local an = n / 8 * pi; sparkle(x + cos(an) * 37, y - 1 - sin(an) * 57, G.rim * 2 <= DRUM.rim) end
          end
        end
      end
    end
  end

  if G.head then drawHead(G.head, cam) end

  -- the paint in the air: a drop is one pixel or four
  for i = 1, #G.drops do
    local d = G.drops[i]
    local n = d.big and 2 or 1
    R(d.x - cam - n + 1, d.y - d.z - n + 1, n, n, C.r)
  end

  -- the round of 4-5-6, paying: its faces over the last one's spot, one more each beat
  if G.payout then
    local o = G.payout
    for i = 1, #D.ROUND.faces do
      if o.t >= (i - 1) * D.ROUND.beat then blit(quads['face|' .. D.ROUND.faces[i]], o.x - cam + (i - 2) * 11, o.y - D.ROUND.up, 1) end
    end
  end

  for i = 1, #G.fx do
    local f = G.fx[i]
    if f.kind == 'said' then
      local sx, sy = saidAt(f, cam)
      for n = 1, #f.lines do inked(f.lines[n], sx, sy + (n - 1) * SAID.step, C.w, 1, 1) end
    else
      local x, y = round(f.x - cam), round(f.y)
      if f.kind == 'word' or f.kind == 'plus' or f.kind == 'note' then inked(f.str, x, y, f.col, 1, 1)
      elseif f.kind == 'star' then
        local n = 3 + f.t
        R(x - n, y, n * 2 + 1, 1, f.col); R(x, y - n, 1, n * 2 + 1, f.col)
        R(x - 2, y - 2, 5, 5, f.col); R(x - 1, y - 1, 3, 3, C.w)
      end
    end
  end
end

local function drawHud()
  local p = G.p
  local h = HEROES[p.kind]
  R(0, 0, W, HUD_H, C.k); R(0, HUD_H - 1, W, 1, C.g1)
  text(h.name, 4, 3, C.w)
  -- the room pays nothing and counts no stage: its corner says where this is
  local room = G.stage == PRACTICE
  if not room then text('$' .. G.bills, W - 4, 3, C.gr, 1, 2) end
  local bw = 78
  Frame(4, 13, bw + 2, 7, C.w)
  R(5, 14, round(bw * p.lag / p.maxHp), 5, C.r)
  R(5, 14, round(bw * p.hp / p.maxHp), 5, C.w)
  for i = 0, CHAMBERS - 1 do
    local x = 90 + i * 7
    Frame(x, 13, 6, 7, i < p.chambers and C.y or C.g1)
    if i < p.chambers then R(x + 1, 14, 4, 5, C.y) end
  end
  if p.kind == 'ndg' then
    -- the mark for getting back up: lit while it is still in hand
    local x, col = 136, p.hookUsed and C.g1 or C.w
    R(x + 1, 13, 5, 1, col); R(x, 14, 7, 3, col); R(x + 1, 17, 5, 1, col); R(x + 2, 18, 3, 2, col)
    R(x + 1, 15, 2, 2, C.k); R(x + 4, 15, 2, 2, C.k)
  end
  text((room or G.practice) and ROOM.row or ('Stage ' .. (G.stage + 1)), W - 4, 13, C.g2, 1, 2)
  local b = G.boss
  if b and b.st ~= 'dead' and b.st ~= 'file' and b.st ~= 'leave' and G.mode ~= 'intro' then
    -- Clausen's bar is the call, and says which half of it this is
    local d = BOSSES[b.boss]
    inked(d.on and (d.name .. ', ' .. d.on[b.spk and 2 or 1]) or d.name, W / 2, 27, C.w, 1, 1)
    Frame(W / 2 - 62, 37, 124, 6, C.w); R(W / 2 - 61, 38, 122, 4, C.k)
    R(W / 2 - 61, 38, round(122 * b.hp / b.maxHp), 4, C.w)
  end
  if G.go > 0 and blinkOn(G.go, 3) and G.mode == 'play' then
    inked('Go', W - 24, 46, C.gr, 2, 2)
    for i = 0, 6 do R(W - 20 + i, 46 + i, 1, 15 - i * 2, C.gr) end
    R(W - 21, 45, 1, 17, C.k)
  end
end

-- A screentone laid over the scene while a card is up.
local function veil() lg.setColor(K, K, K, K); lg.draw(veilImg, 0, 0) end

-- The title's words: the game's name, and the way in. They stand over the title's own play too (drawDemo).
local function titleName()
  local tw = textW('K-Crew', 5)
  local x0 = floor((W - tw) / 2)
  text('K-Crew', x0 + 3, 23, C.r, 5)
  text('K', x0, 20, C.y, 5); text('-Crew', x0 + textW('K', 5) + 2 * BIG[5], 20, C.w, 5)
  inked('through JC', W / 2, 66, C.w, 2, 1)
end
local function titleStart() if blinkOn(G.t, 4) then inked(SAY.start, W / 2, 206, C.gr, 1, 1) end end
local function drawTitle()
  R(0, 0, W, H, C.k)
  local fx = Game.CALM and 0 or floor(G.t / 6) % 512
  lg.setColor(K, K, K, K)
  lg.draw(sky, -fx, 62); lg.draw(sky, 512 - fx, 62)
  R(0, 182, W, H - 182, C.floor); R(0, 182, W, 1, C.g2); R(0, 183, W, 1, C.k)
  titleName()
  local f = bit(G.t, 4)
  shadow(70, 198, 8); blit(sprite('ndg', 'idle' .. f, 0), 70, 198, 1)
  shadow(108, 198, 8); blit(sprite('sug', 'idle' .. f, 0), 108, 198, 1)
  shadow(150, 198, 8); blit(sprite('keith', 'idle' .. f, 0), 150, 198, 1)
  shadow(186, 198, 5)
  blit(sprite('kevin', 'hover' .. f, f), 186, 198 - 10 - f, 1)
  titleStart()
  for i = 1, #SAY.legend do text(SAY.legend[i], W / 2, 96 + (i - 1) * 11, C.g2, 1, 1) end
end

-- Over the title's own play (DEMO in src/50-game.js), in the status bar's place: the title's
-- words where the title has them, and the word that says nobody is playing, in the corner.
local function drawDemo()
  titleName()
  titleStart()
  inked(D.DEMO.word, 4, 3, C.w, 1)
end

-- A small arrowhead, as the Go arrow is drawn: a column a pixel, each shorter than the last.
local function arrowHead(x, y, dir, col) for i = 0, 4 do R(x + i * dir, y - 4 + i, 1, 9 - i * 2, col) end end

-- The card that asks before something is lost (SLOTS.asks): a slot erased, or a kept run dropped
-- for a new one. The row that loses nothing is first, and chosen as it opens.
local function drawAsk()
  local o, a = G.ask, SLOTS.ask
  local w = SLOTS.asks[o.what]
  local head, note = w.head, w.note
  if o.what == 'erase' then
    local s = G.shelf[o.n + 1]
    local bad = s == 'damaged'
    head = w.yes .. ' ' .. (bad and (w.slot .. ' ' .. (o.n + 1)) or s.initials) .. '?'
    if bad then note = w.aside end
  else
    -- New run: what goes with the kept run, where it holds any bills
    local r = G.slot.run
    local home = r.gross - r.spent
    if home > 0 then note = w.bills[1] .. home .. w.bills[2] end
  end
  veil()
  R(a.x, a.y, a.w, a.h, C.k); Frame(a.x, a.y, a.w, a.h, C.g1)
  text(head, W / 2, a.y + 14, C.w, 2, 1)
  text(note, W / 2, a.y + 36, C.g2, 1, 1)
  local rows = { w.no, w.yes }
  for i = 0, 1 do
    local y, on = a.y + 60 + i * 24, i == o.at
    if on then Frame(a.x + 32, y - 4, a.w - 64, 21, C.w) end
    text(rows[i + 1], W / 2, y, on and C.w or C.g3, 2, 1)
  end
end

-- Ready: the lead on a strip of street, the words under it and the one control.
local function drawReady()
  local fl, x, y, b = READY.floor, READY.x, READY.y, READY.btn
  R(0, 0, W, H, C.k)
  lg.setColor(K, K, K, K)
  lg.draw(sky, 0, fl - 120)
  R(0, fl, W, READY.deep, C.floor); R(0, fl, W, 1, C.g2); R(0, fl + 1, W, 1, C.k)
  R(0, fl + READY.deep, W, H - fl - READY.deep, C.k)
  local id = LEADS[G.pick + 1]
  local h, f = HEROES[id], bit(G.t, 4)
  local o = G.idle
  drawBoots(true)
  if o and id == 'keith' then
    -- the tag team's game is laid out about the middle of the street
    local kx = x + READY.dice
    shadow(kx, y, 8); shadow(kx + idleKev(o), y, 5)
    drawIdle(o, kx, y, 1)
  elseif id == 'keith' then
    shadow(x - 20, y, 5); blit(sprite('kevin', 'hover' .. f, f), x - 20, y - 10 - f, 1)
    shadow(x + 6, y, 8); blit(sprite('keith', 'idle' .. f, 0), x + 6, y, 1)
  else
    shadow(x, y, 8)
    if o then drawIdle(o, x, y, 1) else blit(sprite(h.skin, 'idle' .. f, 0), x, y, 1) end
  end
  drawBoots(false)
  -- the ways to the other two leads, where there are any (a kept run's lead is the only one), and the move beside this one
  local kept = G.slot and G.slot.run
  if not kept then arrowHead(20, y - 36, -1, C.w); arrowHead(W - 21, y - 36, 1, C.w) end
  inked(h.move, x + 36, y - 30, C.y, 1)
  text(h.name, W / 2, fl + READY.deep + 8, C.w, textW(h.name, 2) > W - 16 and 1 or 2, 1)
  -- under the name, the lead's trade; while the slot holds a run, the stage whose door the run stands at, in its place
  if kept then text(Slot.runLine(kept), W / 2, fl + READY.deep + 28, C.w, 1, 1)
  else text(table.concat(h.role, ' '), W / 2, fl + READY.deep + 28, C.g2, 1, 1) end
  -- where a slot is open: its best receipt with this lead, in a line of its own, and Head out a little lower for it.
  -- While the slot holds a run (RUN), the button is Resume, where Head out stands with no slot, and New run stands under it
  local rows, r = Slot.readyList(), SLOTS.row
  local at = rows[G.readyAt + 1] or rows[1]
  local best, by = G.slot and G.slot.best[id], kept and RUN.btn or (b.y + (G.slot and SLOTS.low or 0))
  if best and not kept then text(Slot.bestLine(best), W / 2, SLOTS.best, C.y, 1, 1) end
  -- Head out, or Resume: filled, and framed as the chosen row of a card is
  if at == 'go' or at == 'resume' then Frame(b.x - 2, by - 2, b.w + 4, b.h + 4, C.w) end
  R(b.x, by, b.w, b.h, C.gr)
  text(kept and RUN.go or READY.go, W / 2, by + 4, C.k, 2, 1)
  -- under it, the rows a slot gives ready: New run while a run is kept, and the practice list where the slot has one
  for i = 2, #rows do
    local row = rows[i]
    local y, on = kept and RUN.rows[i - 1] or r.y, row == at
    if on then Frame(b.x - 2, y - 4, b.w + 4, r.h + 4, C.w) end
    text(row == 'fresh' and RUN.fresh or ROOM.row, W / 2, y, on and C.w or C.g3, 2, 1)
  end
  if G.ask then drawAsk() end
end

-- ---- the slots -----------------------------------------------------------------
-- The slot screen (SLOTS in src/50-game.js), in the pause's manner: rows, and a
-- white frame on the chosen one. A slot in use reads its initials, and beside
-- them, in the small face, what it has cleared and its time played.
local function drawSlots()
  local r = SLOTS.rows
  R(0, 0, W, H, C.k)
  text(G.erasing and SLOTS.which or SLOTS.head, W / 2, 24, C.w, 2, 1)
  for i = 0, SLOTS.count - 1 do
    local s = G.shelf[i + 1]
    local y, on = r.y + i * r.gap, i == G.slotAt
    -- while one is being picked to erase, an empty one cannot be
    local dim = G.erasing and not s
    local col = dim and C.g1 or (on and C.w or C.g3)
    if on then Frame(r.x, y - 6, r.w, r.h, C.w) end
    text(tostring(i + 1), r.x + 8, y + 3, dim and C.g1 or C.g2)
    if not s or s == 'damaged' then text(s and SLOTS.bad or SLOTS.fresh, r.x + 22, y, col, 2)
    else
      text(s.initials, r.x + 22, y, col, 2)
      text(Slot.clearedIn(s) .. ' of ' .. Slot.PAIRS .. ' ' .. SLOTS.cleared, r.x + r.w - 8, y - 2, col, 1, 2)
      -- its time played, and before it the bills its runs have banked, in the bills' green
      local played = Slot.hmm(s.played) .. ' ' .. SLOTS.played
      text(played, r.x + r.w - 8, y + 8, col, 1, 2)
      text('$' .. s.bills, r.x + r.w - 8 - textW(played) - 8, y + 8, (G.erasing and not on) and C.g1 or C.gr, 1, 2)
    end
  end
  -- under the three, the rows that are a word each: Erase once any slot holds something, and the records board
  local wd = SLOTS.words
  for i = SLOTS.count, Slot.rows() - 1 do
    local y, on, erase = wd.y + (i - SLOTS.count) * wd.gap, G.slotAt == i, i == Slot.eraseRow()
    if on then Frame(r.x, y - 4, r.w, wd.h, C.w) end
    text(erase and SLOTS.erase or D.BOARD.row, W / 2, y, G.erasing and C.g1 or (on and C.w or C.g3), 2, 1)
  end
  -- the small print: the buttons, and where the slots are kept, in the words Settings has for it
  text(SAY.rows, W / 2, wd.foot, C.g2, 1, 1)
  local kept = Game.keptLine()
  if kept then text(kept, W / 2, wd.foot + 12, C.g3, 1, 1) end
  if G.ask then drawAsk() end
end
-- The initials of a new slot: three letters, and a white frame on the one that up and down change.
local function drawName()
  local o, nm = G.naming, SLOTS.name
  R(0, 0, W, H, C.k)
  text(SLOTS.initials, W / 2, 30, C.w, 2, 1)
  for i = 0, 2 do
    local x, on = W / 2 + (i - 1) * nm.gap, i == o.at
    if on then Frame(x - 16, nm.y - 8, 32, 40, C.w) end
    text(SLOTS.letters:sub(o.letters[i + 1] + 1, o.letters[i + 1] + 1), x, nm.y, on and C.w or C.g3, nm.size, 1)
  end
  for i = 1, #SAY.letters do text(SAY.letters[i], W / 2, 160 + (i - 1) * 11, C.g2, 1, 1) end
end
-- The practice list: the room and the stages this slot's lead has cleared, by their own names, and Back.
local function drawList()
  local l, rows = SLOTS.list, Slot.practiceRows()
  R(0, 0, W, H, C.k)
  text(ROOM.row, W / 2, 20, C.w, 2, 1)
  text(HEROES[LEADS[G.pick + 1]].name, W / 2, 42, C.g2, 1, 1)
  for n = 0, #rows do
    local y, on = l.y + n * l.gap, n == G.listAt
    if on then Frame(l.x, y - 4, l.w, 21, C.w) end
    text(rows[n + 1] and placeOf(rows[n + 1]).name or SLOTS.back, W / 2, y, on and C.w or C.g3, 2, 1)
  end
  text(SAY.rows, W / 2, 210, C.g2, 1, 1)
end

local function drawIntro()
  R(0, 0, W, H, C.k)
  local st = placeOf(G.stage)
  text((G.practice or G.stage == PRACTICE) and ROOM.row or ('Stage ' .. (G.stage + 1)), W / 2, 82, C.g2, 1, 1)
  text(st.name, W / 2, 98, C.w, textW(st.name, 2) > W - 16 and 1 or 2, 1)
  R(W / 2 - 40, 124, 80, 1, C.g1)
  -- the small word at a door, where a slot keeps the run: whether it was written
  if G.door ~= nil then text(G.door and RUN.kept or RUN.lost, W / 2, 134, C.g2, 1, 1) end
end
-- The run's money, where a slot banks it (RUN): the gross picked up, what the street sold, and what goes to the slot.
local function moneyRows() return { { RUN.gross, '$' .. (G.bills + G.spent), C.y }, { RUN.spent, '$' .. G.spent, C.r }, { RUN.home, '$' .. G.bills, C.gr } } end

local function mmss(frames)
  local s = floor(frames / 60)
  return string.format('%d:%02d', floor(s / 60), s % 60)
end

-- The records board (D.BOARD): one lead's ten at a time, the best first, under the lead's
-- name. Opened from the slot screen it wears the arrows that change the lead; shown by the
-- title itself it wears the title's own word in their place.
local function drawBoard()
  local B = D.BOARD
  local a, c, id, b = B.at, B.at.cols, LEADS[G.boardAt + 1], G.board
  local name = HEROES[id].name
  local big = textW(name, 2) <= W - 64
  R(0, 0, W, H, C.k)
  text(B.head, W / 2, a.head, C.w, 2, 1)
  if not G.show then arrowHead(20, a.arrows, -1, C.w); arrowHead(W - 21, a.arrows, 1, C.w) end
  text(name, W / 2, a.name + (big and 0 or 3), C.y, big and 2 or 1, 1)
  if b == 'damaged' then text(SLOTS.bad, W / 2, a.y + 4 * a.gap, C.g3, 2, 1)
  else
    text(B.cols[1], c[2], a.heads, C.g2)
    for i = 2, 4 do text(B.cols[i], c[i + 1], a.heads, C.g2, 1, 2) end
    local lines = Slot.boardLines(b, id)
    for i = 1, B.keep do
      local y, o = a.y + (i - 1) * a.gap, lines[i]
      text(tostring(i), c[1], y, C.g2, 1, 2)
      if not o then text(B.open, c[2], y, C.g1)
      else
        text(o.initials, c[2], y, C.w)
        text('$' .. o.fig[2], c[3], y, C.gr, 1, 2)
        text(tostring(o.fig[1]), c[4], y, C.w, 1, 2)
        text(mmss(o.fig[3]), c[5], y, C.w, 1, 2)
      end
    end
  end
  if G.show then titleStart()
  else for i = 1, #SAY.board do text(SAY.board[i], W / 2, a.foot + (i - 1) * 11, C.g2, 1, 1) end end
end

local function drawEnd()
  R(0, 0, W, H, C.k)
  Frame(38, 22, 180, 180, C.g1)
  text('HERO CORP', W / 2, 32, C.w, 2, 1)
  text('Settlement', W / 2, 54, C.g3, 1, 1)
  R(50, 68, 156, 1, C.g1)
  -- where a slot banks the run, the bills are three lines: the gross, the expenses and the take-home
  local banked = G.slot ~= nil and not G.practice
  local rows = { { 'Lead', table.concat(HEROES[G.lead].lines, ' ') } }
  if banked then
    local money = moneyRows()
    for n = 1, #money do rows[#rows + 1] = money[n] end
  else rows[#rows + 1] = { 'Bills', '$' .. G.bills, C.gr } end
  rows[#rows + 1] = { 'Knockouts', tostring(G.kos) }
  rows[#rows + 1] = { 'Time', mmss(G.frames) }
  rows[#rows + 1] = { 'Continues', tostring(G.continues) }
  -- the last row is the other side's: whoever led, and however it went, the delivery was filed
  rows[#rows + 1] = { 'Delivery', 'Filed' }
  -- a lead whose name takes a second line pushes the rows under it down; eight rows stand closer and come quicker than six
  local wrap = textW(rows[1][2]) > 90 and 7 or 0
  -- and closer by one more under a name of two lines, so the last stands clear of the rule at the foot
  local gap, beat = banked and (wrap > 0 and 12 or 13) or 17, banked and 10 or 12
  for n = 1, #rows do
    local i, k, v, col = n - 1, rows[n][1], rows[n][2], rows[n][3]
    if G.endT >= 20 + i * beat then
      local y = 76 + i * gap + (i > 0 and wrap or 0)
      text(k, 50, y, C.g2)
      text(v, 206, textW(v) > 90 and y + 9 or y, col or C.w, 1, 2)
    end
  end
  R(50, 184, 156, 1, C.g1)
  -- where the clear placed on the records board, once the rows are up
  if G.placed > 0 and G.endT >= 20 + #rows * beat then text(Slot.nth(G.placed) .. D.BOARD.placed, W / 2, 190, C.y, 1, 1) end
  if G.endT > 100 and blinkOn(G.t, 4) then text(SAY.start, W / 2, 208, C.gr, 1, 1) end
end

-- The pause's two cards. The chosen row wears a white frame; Resume is the one blue thing.
local MENU_X, MENU_W = 44, W - 88
local function drawMenu()
  veil()
  local rows = Game.menuRows()
  local Y, STEP = Game.menuAt()
  text(G.menu == 'settings' and 'Settings' or 'Paused', W / 2, 44, C.w, 2, 1)
  for i = 1, #rows do
    local row = rows[i]
    local y, on = Y + (i - 1) * STEP, i - 1 == G.at
    local col = row == 'Resume' and C.b or (on and C.w or C.g3)
    if on then R(MENU_X, y - 4, MENU_W, 21, C.k); Frame(MENU_X, y - 4, MENU_W, 21, C.w) end
    local v = Game.valueOf(row)
    if v == nil then text(row, W / 2, y, col, 2, 1)
    -- a sound's name is in the small face: the longest does not fit beside the row's own name in the large one
    elseif row == D.TEST_ROW then text(row, MENU_X + 8, y, col, 2); text(v, MENU_X + MENU_W - 8, y + 3, col, 1, 2)
    else text(row, MENU_X + 8, y, col, 2); text(v, MENU_X + MENU_W - 8, y, col, 2, 2) end
  end
  -- the small print stands on ink, so whatever is behind the veil does not run through it
  local function small(str, y, col)
    local tw = textW(str)
    R(floor((W - tw) / 2) - 3, y - 2, tw + 6, 11, C.k); text(str, W / 2, y, col, 1, 1)
  end
  local y = Y + #rows * STEP + 4
  if G.menu == 'settings' then small(SAY.layout, y, C.g3); y = y + 11 end
  small(SAY.menu, y, C.g2)
  -- under Settings, where the settings are kept, or why they are not: only where somebody can say (G.kept)
  local kept = G.menu == 'settings' and Game.keptLine() or nil
  if kept then small(kept, y + 11, C.g3) end
end

function M.render()
  SAY = SAYS[G.buttons + 1]
  local mode = G.mode
  if mode == 'title' then drawTitle()
  elseif mode == 'ready' then drawReady()
  elseif mode == 'slots' then drawSlots()
  elseif mode == 'name' then drawName()
  elseif mode == 'list' then drawList()
  elseif mode == 'board' then drawBoard()
  elseif mode == 'intro' then drawIntro()
  elseif mode == 'end' then drawEnd()
  elseif mode == 'over' then
    R(0, 0, W, H, C.k)
    text('Game over', W / 2, 84, C.w, 2, 1)
    -- where a slot banks the fall, its three lines; otherwise the bills in hand
    if G.slot and not G.practice then
      local money = moneyRows()
      for i = 1, #money do text(money[i][1], 84, 95 + i * 11, C.g2); text(money[i][2], 172, 95 + i * 11, money[i][3], 1, 2) end
    else text('$' .. G.bills, W / 2, 112, C.gr, 1, 1) end
    if G.endT > 50 and blinkOn(G.t, 4) then text(SAY.start, W / 2, 150, C.gr, 1, 1) end
  else
    drawWorld()
    -- the title's own play has the title's words where a run has its status bar
    if G.demo then drawDemo() else drawHud() end
    -- under the title's words, where they are up
    if mode == 'clear' and G.clearT > 24 then inked('Stage clear', W / 2, G.demo and 92 or 62, C.y, 2, 1) end
    if mode == 'continue' then
      veil()
      text('Continue?', W / 2, 60, C.w, 2, 1)
      text(tostring(max(0, floor(G.count / 60))), W / 2, 90, C.r, 4, 1)
      if blinkOn(G.t, 4) then text(SAY.getUp, W / 2, 138, C.gr, 1, 1) end
    end
    if G.paused then drawMenu() end
  end
  lg.setColor(K, K, K, K)
end

return M
