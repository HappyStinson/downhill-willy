
require 'src.level'
local HighScore = require 'src.highscore'
Graphics = require 'src.graphics'
Input = require 'src.input'

function love.load()
  Graphics:createWindow(true)
  Input:initJoystick()
  level.load()
end

function love.quit()
  -- A record can be set in a run that is still going
  HighScore.save(hiscore)
end
