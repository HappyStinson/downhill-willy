-- Simple LÖVE Joystick and Keyboard input
Graphics = require 'src.graphics'

local Input = {}

local inputState = {
    keyPressed = {
        up = false,
        down = false,
    },
    gamepadButtonPressed = {
        dpadUp = false,
        dpadDown = false,
    }
}

function Input:initJoystick()
  local joysticks = love.joystick.getJoysticks()
  joystick = joysticks[1]
end

local function startGame()
  level.startGame()
end

function Input:keyPressed(key)
    -- Lane changes only count while skiing, so none are saved up for the next run
    if key == "up" or key == "w" then
        inputState.keyPressed.up = isRunning
    elseif key == "down" or key == "s" then
        inputState.keyPressed.down = isRunning

    elseif key == controls.toggle_fullscreen then
        Graphics:toggleFullscreen()
        Graphics:toggleMouseVisibility()

    elseif key == controls.start then
        startGame()
      end
end

function Input:gamepadButtonPressed(button)
    if button == "dpup" then
        inputState.gamepadButtonPressed.dpadUp = isRunning
    elseif button == "dpdown" then
        inputState.gamepadButtonPressed.dpadDown = isRunning
    
    elseif button == "start" then
        startGame()
    end
end

function Input:processCharacterMovementInput()
    local upReleased = inputState.keyPressed.up or inputState.gamepadButtonPressed.dpadUp
    local downReleased = inputState.keyPressed.down or inputState.gamepadButtonPressed.dpadDown

    if upReleased then
        whale.moveUp()
        inputState.keyPressed.up = false
        inputState.gamepadButtonPressed.dpadUp = false
    end

    if downReleased then
        whale.moveDown()
        inputState.keyPressed.down = false
        inputState.gamepadButtonPressed.dpadDown = false
    end
end

function love.keypressed(key)
    if key == controls.quit then
        love.event.quit()
    end

    Input:keyPressed(key)
end

function love.gamepadpressed(joystick, button)
    Input:gamepadButtonPressed(button)
end

return Input