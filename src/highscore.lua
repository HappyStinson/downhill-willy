-- Keeps the high score between runs, in LÖVE's save directory
local HighScore = {}

local FILENAME = "highscore.txt"

-- Stops casual edits of the file. The code is open, so it can't stop a determined cheater.
local function checksum(text)
  local sum = 2014
  for i = 1, #text do
    sum = (sum * 31 + text:byte(i)) % 2147483647
  end
  return string.format("%d", sum)
end

-- Returns 0 if there is no high score yet, or if the file has been changed by hand
function HighScore.load()
  local contents = love.filesystem.read(FILENAME)
  if not contents then return 0 end

  local score, sum = contents:match("^(%d+%.%d+) (%d+)$")
  if not score or sum ~= checksum(score) then return 0 end
  return tonumber(score)
end

function HighScore.save(score)
  if score <= HighScore.load() then return end

  local text = string.format("%.3f", score)
  love.filesystem.write(FILENAME, text .. " " .. checksum(text))
end

return HighScore
