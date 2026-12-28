/** love.audio on the Web Audio API. Only what the games use. */

class Source {
  private node: AudioBufferSourceNode | null = null
  private looping = false
  private pitch = 1

  constructor(private readonly context: AudioContext, private readonly buffer: AudioBuffer) {}

  play() {
    if (this.node) return
    const node = this.context.createBufferSource()
    node.buffer = this.buffer
    node.loop = this.looping
    node.playbackRate.value = this.pitch
    node.connect(this.context.destination)
    node.onended = () => {
      if (this.node === node) this.node = null
    }
    node.start()
    this.node = node
  }

  stop() {
    this.node?.stop()
    this.node = null
  }

  isPlaying() {
    return this.node !== null
  }

  setLooping(looping: boolean) {
    this.looping = looping
    if (this.node) this.node.loop = looping
  }

  setPitch(pitch: number) {
    this.pitch = pitch
    if (this.node) this.node.playbackRate.value = pitch
  }
}

export function createAudio(context: AudioContext, buffers: Map<string, AudioBuffer>) {
  // Browsers keep the sound off until the player presses a key or clicks.
  // Sources that were started before that begin to play when it is turned on.
  const resume = () => void context.resume()
  addEventListener('keydown', resume)
  addEventListener('pointerdown', resume)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void context.suspend()
    else resume()
  })

  return {
    newSource(path: string) {
      const buffer = buffers.get(path)
      if (!buffer) throw new Error(`Could not open file ${path}. Does not exist.`)
      return new Source(context, buffer)
    },
  }
}
