-- Seeded dice, the same ones as src/10-core.js: a stage plays the same way
-- twice, and the same way here as on the web.
local floor = math.floor
local TWO32 = 4294967296

local ok, bit = pcall(require, 'bit')
local bxor, bor
if ok and bit then
  bxor = function(a, b) return bit.bxor(a, b) % TWO32 end
  bor = function(a, b) return bit.bor(a, b) % TWO32 end
else
  -- A Lua with no bit library: the same answers, a bit at a time.
  local function each(a, b, pick)
    local r, p = 0, 1
    for _ = 1, 32 do
      local x, y = a % 2, b % 2
      if pick(x, y) then r = r + p end
      a = (a - x) / 2; b = (b - y) / 2; p = p * 2
    end
    return r
  end
  bxor = function(a, b) return each(a, b, function(x, y) return x ~= y end) end
  bor = function(a, b) return each(a, b, function(x, y) return x + y > 0 end) end
end

-- The low 32 bits of a product, as Math.imul gives them.
local function imul(a, b)
  local al, bl = a % 65536, b % 65536
  local ah, bh = floor(a / 65536), floor(b / 65536)
  return (al * bl + ((ah * bl + al * bh) % 65536) * 65536) % TWO32
end

return function(seed)
  local s = seed % TWO32
  return function()
    s = (s + 0x6D2B79F5) % TWO32
    local t = s
    t = imul(bxor(t, floor(t / 32768)), bor(t, 1))
    t = bxor(t, (t + imul(bxor(t, floor(t / 128)), bor(t, 61))) % TWO32)
    return bxor(t, floor(t / 16384)) / TWO32
  end
end
