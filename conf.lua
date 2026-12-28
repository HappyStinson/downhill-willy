-- Configuration settings

function love.conf(t)
  t.identity = "downhill-willy" -- Name of the save directory
  t.title = "Downhill Willy - BOSS Jam 2014"
  -- On macOS this would replace the icon of the app, which has the margin that macOS expects
  if love._os ~= "OS X" then
    t.window.icon = "assets/icon.png"
  end
  t.version = "11.5"
  t.window.width = 1280
  t.window.height = 720
end

controls = {
  toggle_fullscreen = "f",
  quit = "escape",
  start = "space"
}