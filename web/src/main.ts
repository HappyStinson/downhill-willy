import { runLove } from './love'

// Everything that is specific to this game: which files it consists of.
const lua = import.meta.glob<string>(['../../main.lua', '../../conf.lua', '../../src/**/*.lua'], {
  query: '?raw',
  import: 'default',
  eager: true,
})
const assets = import.meta.glob<string>(
  ['../../assets/*.{png,otf}', '!../../assets/guide.png'],
  { query: '?url', import: 'default', eager: true },
)
// Compressed copies of assets/audio/*.wav, which are 40 MB
const audio = import.meta.glob<string>('../audio/*.ogg', {
  query: '?url',
  import: 'default',
  eager: true,
})

/** Rename the keys from paths relative to this file to the paths the Lua code uses. */
function gamePaths(files: Record<string, string>, rename: (path: string) => string) {
  return Object.fromEntries(Object.entries(files).map(([path, value]) => [rename(path), value]))
}

const canvas = document.querySelector('canvas')!
const message = document.querySelector('#message')!

function showError(error: unknown) {
  console.error(error)
  message.textContent = `Error\n\n${error instanceof Error ? error.message : error}`
}

runLove({
  canvas,
  lua: gamePaths(lua, (path) => path.replace('../../', '')),
  assets: {
    ...gamePaths(assets, (path) => path.replace('../../', '')),
    ...gamePaths(audio, (path) => path.replace('../', 'assets/').replace('.ogg', '.wav')),
  },
  onError: showError,
}).then(() => (message.textContent = ''), showError)
