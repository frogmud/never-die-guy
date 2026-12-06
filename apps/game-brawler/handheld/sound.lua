-- Sound: the web game's square waves, triangle bass and noise, rendered to
-- files by the build (snd/) from the same notes the page plays. This file
-- only starts and stops them.
local D = require('baked')

local M = { muted = false }
local fx, songs = {}, {}
local playing, hushed = nil, false

function M.load()
  if not (love.audio and love.sound) then return end
  for i = 1, #D.sounds do
    local name = D.sounds[i]
    local ok, src = pcall(love.audio.newSource, 'snd/' .. name .. '.wav', 'static')
    -- two of each, so a sound can start again while its last one rings
    if ok then fx[name] = { src, src:clone(), n = 0 } end
  end
  for i = 1, #D.songs do
    local name = D.songs[i]
    local ok, src = pcall(love.audio.newSource, 'snd/song-' .. name .. '.wav', 'static')
    if ok then src:setLooping(true); songs[name] = src end
  end
end

local function level()
  if love.audio then love.audio.setVolume(M.muted and 0 or (hushed and 0.27 or 1)) end
end

function M.play(name)
  local f = fx[name]
  if not f then return end
  f.n = f.n % 2 + 1
  local src = f[f.n]
  src:stop(); src:play()
end

function M.music(name)
  if name == playing then return end
  if playing and songs[playing] then songs[playing]:stop() end
  playing = name
  if name and songs[name] then songs[name]:play() end
end

function M.setMuted(m) M.muted = m; level() end
-- The pause turns the room down and leaves the tune running.
function M.hush(on) hushed = on; level() end

return M
