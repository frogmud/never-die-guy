-- What a handheld file keeps between launches, and where it is kept.
--
-- On the creator's R36S the settings did not come back (his word, December 5,
-- 2026). Until then the file was written with love.filesystem.write under
-- pcall and the answer thrown away, so a write the console refused and one it
-- kept looked the same. The console's firmware makes LÖVE's save folder a
-- link to the games partition, and another developer found that LÖVE's own
-- file calls could not write through that link on this console while plain
-- Lua io could. Nobody has seen the refusal on his console, so this trusts no
-- place until it has read back what it wrote there, and it says which place
-- held.
--
-- The places, in the order they are tried:
--   1. LÖVE's save folder, through love.filesystem, as before.
--   2. The folder LÖVE names as its save folder, through plain io.
--   3. A folder of the game's own beside the game's file, through plain io.
--
-- A thing kept is taken away from every place at once (M.remove), since one
-- left where an earlier launch kept it would be read again. A file that could
-- not be read is never deleted: it is set aside under another name
-- (M.aside), whole, before anything is written where it stood.
--
-- Two places can each hold a file of one name, when the place that holds has
-- changed between launches. The store cannot tell a whole file from a damaged
-- one, or a newer from an older, so whoever keeps a file may say how
-- (M.judge). A name with a judge is read as the newest whole copy in any
-- place, never as a damaged one while a whole one stands somewhere, and a
-- whole copy is never taken away to set a damaged one aside.
--
-- A console is switched off at its button, mid write as well. A write is
-- whole or not there: the text goes under a second name, the store waits for
-- the system to put it on the card, and only then is it moved over the first,
-- and the store waits again for the move. Under a name with a judge the whole
-- file that stood there is kept beside the new one (`slot1.txt.bak`), and is
-- what is read if the new one is ever found damaged or missing.
--
-- Both handheld builds carry this one file: the brawler's from its own
-- folder, and the dice game's build copies it in. Change it here.
local M = {}

local PROBE = 'kept.probe'
-- the longest line the brawler's small face shows whole on its 256 pixels
local WIDE = 40
local NAMES = { 'First way', 'Second way', 'Third way' }
-- the words of the line Settings shows: his to change
local SAYS = { 'Kept on the card', 'Kept on the card, the second way', 'Kept on the card, the third way' }
local NONE = 'Not kept on this console'

local places, at, refused = {}, nil, {}
-- a console's shell: where there is none, no folder is made and nothing is flushed
local shell = package.config:sub(1, 1) == '/'
-- the second name a text is written under, and the name the last whole file is kept under beside the new one
local NEW, BAK = '.new', '.bak'
-- who can tell a whole file of a name from a damaged one, and a newer from an older: see M.judge
local judges = {}

local function quote(path) return "'" .. path:gsub("'", "'\\''") .. "'" end

-- Wait until a file, or a folder's list of its files, is on the card. The
-- system's `sync` with a name asks for that one alone, which is quick; where
-- it will not take a name, everything is asked for, once it is known.
local named = nil
local function settle(path)
  if not shell then return end
  if named ~= false then
    local done = os.execute('sync ' .. quote(path) .. ' 2>/dev/null')
    named = done == true or done == 0
    if named then return end
  end
  os.execute('sync 2>/dev/null')
end

-- A refusal as the small face can show it: the system's own words after the
-- path, with whatever the face has no letter for taken out.
local function plain(why)
  why = tostring(why or 'no answer')
  why = why:match('.*: (.+)$') or why
  why = why:gsub("[^%w %.,:'/%-]", ' '):gsub('%s+', ' '):gsub('^ ', ''):gsub(' $', '')
  return why == '' and 'no answer' or why
end

local function ioRead(path)
  local f = io.open(path, 'rb')
  if not f then return nil end
  local text = f:read('*a')
  f:close()
  return text
end

-- Whole or not there: written under a second name, closed, put on the card,
-- then moved over the first. With `keepOld`, the file that stood under the
-- first name is moved beside it first, so the last whole file is still on the
-- card whatever becomes of the new one.
local function ioWrite(dir, name, text, keepOld)
  local to, new = dir .. '/' .. name, dir .. '/' .. name .. NEW
  local f, why = io.open(new, 'wb')
  if not f then return false, why end
  local wrote, whyNot = f:write(text)
  local closed, whyOpen = f:close()
  if not wrote or not closed then os.remove(new); return false, whyNot or whyOpen end
  settle(new)
  local kept = keepOld and os.rename(to, to .. BAK)
  local moved, whyStill = os.rename(new, to)
  if not moved then
    if kept then os.rename(to .. BAK, to) end
    os.remove(new)
    return false, whyStill
  end
  settle(dir)
  return true
end

-- A folder reached by plain io. It is made the first time a write is refused, and only then.
local function folder(dir)
  local made = false
  local place = {}
  function place.read(name) return ioRead(dir .. '/' .. name) end
  function place.write(name, text, keepOld)
    local ok, why = ioWrite(dir, name, text, keepOld)
    if not ok and not made and shell then
      made = true
      os.execute('mkdir -p ' .. quote(dir) .. ' 2>/dev/null')
      ok, why = ioWrite(dir, name, text, keepOld)
    end
    return ok, why
  end
  function place.remove(name) os.remove(dir .. '/' .. name) end
  return place
end

-- LÖVE's own. LÖVE cannot move a file, so its write is not whole or not there
-- by itself: one cut short would leave half a file where a whole one stood.
-- So the text is written under a second name through LÖVE and then moved over
-- the first by plain os.rename, in the folder LÖVE names as its own (`ownDir`).
-- Where the system refuses the move, the second name is taken away and the
-- file is written in one call, as it was before the slots came. The waits and
-- the file kept beside the new one are ioWrite's, done the same way here.
local own, ownDir = {}, nil
function own.read(name)
  local ok, text = pcall(love.filesystem.read, name)
  if ok and type(text) == 'string' then return text end
  return nil
end
function own.write(name, text, keepOld)
  if ownDir then
    local new, to = name .. NEW, ownDir .. '/' .. name
    local wrote, all = pcall(love.filesystem.write, new, text)
    if wrote and all then
      settle(to .. NEW)
      local kept = keepOld and os.rename(to, to .. BAK)
      if os.rename(to .. NEW, to) then settle(ownDir); return true end
      if kept then os.rename(to .. BAK, to) end
    end
    pcall(love.filesystem.remove, new)
  end
  local ok, done, why = pcall(love.filesystem.write, name, text)
  if not ok then return false, done end
  if not done then return false, why end
  return true
end
function own.remove(name) pcall(love.filesystem.remove, name) end

-- a name taken away: ask the system to put that on the card too, and do not wait
local function flush()
  if shell then os.execute('sync &') end
end
-- how many names a file set aside may take before the store gives up
local ASIDES = 9

-- How new a text kept under a name is, by the name's judge: a number, or nil
-- for a text that is not a whole file of that name, or a name with no judge.
local function rankOf(name, text)
  local judge = judges[name]
  if not judge or type(text) ~= 'string' then return nil end
  local ok, rank = pcall(judge, text)
  if ok and type(rank) == 'number' then return rank end
  return nil
end

-- What one place holds under a name, and how new it is. Under a name with a
-- judge, where the file is damaged or missing and the last whole one is still
-- beside it, that one is what the place holds.
local function copyIn(i, name)
  local place = places[i]
  if not place then return nil end
  local text = place.read(name)
  if type(text) ~= 'string' then text = nil end
  if not judges[name] then return text end
  local rank = rankOf(name, text)
  if rank then return text, rank end
  local bak = place.read(name .. BAK)
  rank = rankOf(name, bak)
  if rank then return bak, rank end
  return text
end

-- The places in the order they are asked: the one that holds, then the others.
local function order()
  local out = {}
  if at then out[1] = at end
  for i = 1, 3 do if i ~= at and places[i] then out[#out + 1] = i end end
  return out
end

local read
-- A name nothing is kept under yet, for a file set aside: `slot1.txt` as
-- `slot1-damaged.txt`, and where that is taken `slot1-damaged-2.txt` and so on.
local function asideName(name)
  local base, ext = name:match('^(.*)(%.[^.]*)$')
  if not base then base, ext = name, '' end
  for n = 1, ASIDES do
    local to = base .. '-damaged' .. (n > 1 and ('-' .. n) or '') .. ext
    if read(to) == nil then return to end
  end
  return nil
end

-- Write to one place and read it back. Only what comes back as it went in
-- counts. Under a name with a judge, what stands there is looked at first: a
-- whole file is kept beside the new one, and a damaged one, with no whole one
-- beside it, is set aside in that place before anything is written over it.
-- (A damaged file with the last whole one beside it is the write that was cut
-- short, and the new file takes its place.)
local function holds(i, name, text)
  local place = places[i]
  if not place then return false, 'no such folder' end
  local keepOld = false
  if judges[name] then
    local mine = place.read(name)
    if type(mine) == 'string' and mine ~= text then
      if rankOf(name, mine) then keepOld = true
      elseif not rankOf(name, place.read(name .. BAK)) then
        local to = asideName(name)
        if not to or not place.write(to, mine) or place.read(to) ~= mine then return false, 'a damaged file could not be set aside' end
      end
    end
  end
  local ok, why = place.write(name, text, keepOld)
  if not ok then return false, why end
  if place.read(name) ~= text then return false, 'it did not read back' end
  return true
end

-- Find the place that holds, from `from` on. Each one tried and found wanting says why.
local function find(from, name, text)
  for i = from, 3 do
    local ok, why = holds(i, name, text)
    if ok then at = i; return true end
    refused[i] = plain(why)
  end
  at = nil
  return false
end

-- Once, as the game opens: learn which place holds. Nothing is left behind.
function M.open()
  places, at, refused, ownDir = { own }, nil, {}, nil
  local ok, dir = pcall(love.filesystem.getSaveDirectory)
  if ok and type(dir) == 'string' and dir ~= '' then places[2] = folder(dir); ownDir = dir end
  local okBase, base = pcall(love.filesystem.getSourceBaseDirectory)
  local okName, name = pcall(love.filesystem.getIdentity)
  if okBase and okName and type(base) == 'string' and base ~= '' and type(name) == 'string' and name ~= '' then
    places[3] = folder(base .. '/' .. name .. '-kept')
  end
  local mark = string.format('kept %d %d', os.time(), math.floor(os.clock() * 1e6))
  find(1, PROBE, mark)
  for i = 1, 3 do if places[i] then places[i].remove(PROBE) end end
end

-- Say how a file of a name is told whole from damaged, and newer from older:
-- `judge(text)` answers a number that is greater for a newer file, or nil for
-- a text that is not a whole file. Without one the store reads a name as it
-- always did, the first copy it finds, and keeps no last file beside it.
function M.judge(name, judge) judges[name] = judge end

-- What is kept under a name, or nil. The place that holds is asked first, and
-- then the others, so a file kept another way by an earlier build is still
-- read. Under a name with a judge it is the newest whole copy any place
-- holds, the place that holds first among equals; where no copy is whole, it
-- is the first one found, for whoever asked to call damaged.
function read(name)
  local first, best, bestRank
  for _, i in ipairs(order()) do
    local text, rank = copyIn(i, name)
    if text and not judges[name] then return text end
    first = first or text
    if rank and (not bestRank or rank > bestRank) then best, bestRank = text, rank end
  end
  return best or first
end
M.read = read

-- Keep a text under a name. True if it is kept, as read back, and by then it
-- is on the card. A place that stops holding is left for the next one. With
-- no place, the game plays on.
function M.write(name, text)
  if not at then return false end
  return find(at, name, text)
end

-- Take what is kept under a name away, from every place: one left in another
-- place by an earlier launch would be read again. The last whole file kept
-- beside it goes too, and a write that was cut short.
function M.remove(name)
  for i = 1, 3 do
    if places[i] then
      places[i].remove(name); places[i].remove(name .. BAK); places[i].remove(name .. NEW)
    end
  end
  flush()
end

-- Set what is kept under a name aside, whole, under a name nothing has yet:
-- `slot1.txt` as `slot1-damaged.txt`, and where that is taken `slot1-damaged-2.txt`
-- and so on. Every place's copy is set aside, each under a name of its own
-- where they differ, and the file kept beside each with it, so nothing that
-- was on the card under the name is lost. True once every copy is kept, as
-- read back, and the first name is free; false, with the name as it was,
-- where no place holds or no name is left. Nothing is ever written over, and
-- nothing deleted but the name it had.
function M.aside(name)
  local texts, seen = {}, {}
  for _, i in ipairs(order()) do
    for _, n in ipairs({ name, name .. BAK }) do
      local text = places[i].read(n)
      if type(text) == 'string' and not seen[text] then seen[text] = true; texts[#texts + 1] = text end
    end
  end
  for _, text in ipairs(texts) do
    local to = asideName(name)
    if not to or not M.write(to, text) then return false end
  end
  M.remove(name)
  return true
end

-- Which place holds, counted from 1, or nil.
function M.place() return at end

-- What Settings says: where things are kept, and for each place that would
-- not hold them, why. One line where LÖVE's own folder holds.
function M.lines()
  local lines = { at and SAYS[at] or NONE }
  for i = 1, (at or 4) - 1 do
    if refused[i] then lines[#lines + 1] = (NAMES[i] .. ': ' .. refused[i]):sub(1, WIDE) end
  end
  return lines
end

return M
