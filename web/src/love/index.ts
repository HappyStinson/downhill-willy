import { LuaFactory } from 'wasmoon'
import luaWasmUrl from 'wasmoon/dist/glue.wasm?url'
import { createAudio } from './audio'
import { createFilesystem } from './filesystem'
import { createGraphics } from './graphics'
import { createGamepadPoller, joystick, listenToKeyboard } from './input'
import prelude from './prelude.lua?raw'

export interface Game {
  canvas: HTMLCanvasElement
  /** Lua source by path, such as "src/level.lua" */
  lua: Record<string, string>
  /** URL by the path that the Lua code uses, such as "assets/logo.png" */
  assets: Record<string, string>
  onError: (error: unknown) => void
}

/** Longest time step in seconds, so that the game doesn't jump ahead after a pause. */
const MAX_DELTA = 0.1

async function loadImage(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

async function loadFont(url: string, family: string) {
  document.fonts.add(await new FontFace(family, `url("${url}")`).load())
  return family
}

async function loadSound(url: string, context: AudioContext) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not load ${url}: ${response.status}`)
  return context.decodeAudioData(await response.arrayBuffer())
}

/** The Lua code opens files without waiting, so everything is loaded before it starts. */
async function loadAssets(assets: Record<string, string>, context: AudioContext) {
  const images = new Map<string, HTMLImageElement>()
  const fonts = new Map<string, string>()
  const sounds = new Map<string, AudioBuffer>()

  await Promise.all(
    Object.entries(assets).map(async ([path, url], i) => {
      if (/\.(png|jpe?g)$/.test(path)) images.set(path, await loadImage(url))
      else if (/\.(otf|ttf)$/.test(path)) fonts.set(path, await loadFont(url, `love-font-${i}`))
      else if (/\.(wav|ogg|mp3)$/.test(path)) sounds.set(path, await loadSound(url, context))
      else throw new Error(`Unknown kind of file: ${path}`)
    }),
  )
  return { images, fonts, sounds }
}

function createWindow(canvas: HTMLCanvasElement) {
  return {
    window: {
      getFullscreen: () => document.fullscreenElement !== null,
      setFullscreen(fullscreen: boolean) {
        // Browsers only allow fullscreen as a response to a key press or click, so a
        // game that asks for it in love.load starts in the page instead
        if (fullscreen) document.documentElement.requestFullscreen?.().catch(() => {})
        else if (document.fullscreenElement) void document.exitFullscreen()
      },
    },
    mouse: {
      setVisible: (visible: boolean) => void canvas.classList.toggle('hide-cursor', !visible),
    },
  }
}

function random(low?: number, high?: number) {
  if (low === undefined) return Math.random()
  const [min, max] = high === undefined ? [1, low] : [low, high]
  return min + Math.floor(Math.random() * (max - min + 1))
}

export async function runLove({ canvas, lua, assets, onError }: Game) {
  const audioContext = new AudioContext()
  const { images, fonts, sounds } = await loadAssets(assets, audioContext)
  const graphics = createGraphics(canvas, images, fonts)

  const filesystem = createFilesystem()

  const factory = new LuaFactory(luaWasmUrl)
  for (const [path, source] of Object.entries(lua)) await factory.mountFile(`/game/${path}`, source)
  const engine = await factory.createEngine()
  engine.global.set('host', {
    audio: createAudio(audioContext, sounds),
    event: { quit() {} }, // There is nothing to quit to on a web page
    filesystem: filesystem.api,
    graphics: graphics.api,
    joystick,
    math: { random },
    system: { getOS: () => 'Web' },
    ...createWindow(canvas),
    keys: (object: object) => Object.keys(object),
    setIdentity: filesystem.setIdentity,
    setTitle: (title: string) => (document.title = title),
  })

  let running = true
  const callLua: (callback: string, ...args: unknown[]) => void = await engine.doString(prelude)
  const call: typeof callLua = (...args) => {
    if (!running) return
    try {
      callLua(...args)
    } catch (error) {
      running = false
      void audioContext.close()
      onError(error)
    }
  }

  listenToKeyboard(call)
  // The closest thing to quitting: the tab is closed or shows another page
  addEventListener('pagehide', () => call('quit'))
  const pollGamepads = createGamepadPoller(call)

  let previous = performance.now()
  function frame(now: number) {
    const delta = Math.min(Math.max(now - previous, 0) / 1000, MAX_DELTA)
    previous = now
    pollGamepads()
    call('update', delta)
    graphics.beginFrame()
    call('draw')
    if (running) requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
