-- The window. On a handheld the system gives the game the whole screen; on a
-- desk it opens at two and a half times the game's 256 by 224.
function love.conf(t)
  -- where the one kept file goes: the settings, in LÖVE's save directory
  t.identity = 'k-crew-through-jc'
  t.window.title = 'K-Crew through JC'
  t.window.width = 640
  t.window.height = 480
  t.window.resizable = true
  t.window.vsync = 1
  t.window.highdpi = false
  t.window.msaa = 0
  t.modules.physics = false
  t.modules.video = false
  t.modules.touch = false
  t.modules.thread = false
end
