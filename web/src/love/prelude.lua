-- Runs before the game. Builds the global `love` table from the functions in
-- `host` (TypeScript) and returns a function that calls a LÖVE callback.

love = {}

for _, name in ipairs({ "audio", "event", "filesystem", "graphics", "joystick", "math", "mouse", "system", "window" }) do
  local functions = {}
  -- pairs() doesn't work on TypeScript objects in wasmoon 1.16
  for _, key in ipairs(host.keys(host[name])) do
    functions[key] = host[name][key]
  end
  love[name] = setmetatable(functions, {
    __index = function(_, key)
      error(string.format("love.%s.%s is not implemented in web/src/love", name, key), 2)
    end
  })
end

-- Only send the four numbers to TypeScript, not the whole table: it is copied on every call
local setColor = love.graphics.setColor
function love.graphics.setColor(r, g, b, a)
  if type(r) == "table" then
    r, g, b, a = r[1], r[2], r[3], r[4]
  end
  setColor(r, g, b, a or 1)
end

-- LÖVE uses Lua 5.1, this is Lua 5.4
unpack = table.unpack
loadstring = load

package.path = "/game/?.lua;/game/?/init.lua"

if package.searchpath("conf", package.path) then
  require "conf"
  local config = { window = {}, modules = {}, audio = {} }
  if love.conf then love.conf(config) end
  if config.title then host.setTitle(config.title) end
  if config.identity then host.setIdentity(config.identity) end
end

require "main"
if love.load then love.load({}) end

return function(callback, ...)
  if love[callback] then love[callback](...) end
end
