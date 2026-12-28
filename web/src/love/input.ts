/** Keyboard and gamepad events, with LÖVE's names for keys and buttons. */

type Callback = (name: string, ...args: unknown[]) => void

const KEYS: Record<string, string> = {
  ' ': 'space',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'return',
}

// https://w3c.github.io/gamepad/#remapping
const GAMEPAD_BUTTONS = [
  'a', 'b', 'x', 'y', 'leftshoulder', 'rightshoulder', null, null, 'back', 'start',
  'leftstick', 'rightstick', 'dpup', 'dpdown', 'dpleft', 'dpright', 'guide',
]

export function listenToKeyboard(call: Callback) {
  addEventListener('keydown', (event) => {
    // Leave shortcuts such as Ctrl+F and Cmd+R to the browser
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key in KEYS) event.preventDefault()
    if (!event.repeat) call('keypressed', KEYS[event.key] ?? event.key.toLowerCase())
  })
}

class Joystick {
  constructor(private readonly gamepad: Gamepad) {}

  getName() {
    return this.gamepad.id
  }
}

function connectedGamepads() {
  return navigator.getGamepads().filter((gamepad) => gamepad !== null)
}

export const joystick = {
  getJoysticks: () => connectedGamepads().map((gamepad) => new Joystick(gamepad)),
}

/** Browsers have no events for gamepad buttons, so compare with the last frame. */
export function createGamepadPoller(call: Callback) {
  const wasPressed = new Map<number, boolean[]>()

  return () => {
    for (const gamepad of connectedGamepads()) {
      const before = wasPressed.get(gamepad.index) ?? []
      const now = gamepad.buttons.map((button) => button.pressed)
      wasPressed.set(gamepad.index, now)
      now.forEach((pressed, i) => {
        const name = GAMEPAD_BUTTONS[i]
        if (pressed && !before[i] && name) call('gamepadpressed', new Joystick(gamepad), name)
      })
    }
  }
}
