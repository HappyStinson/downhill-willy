# Downhill Willy on the web

Runs the same Lua code as the desktop game in the browser. LÖVE is not included: `src/love/` is a small replacement for the parts of the `love` API that the game uses, written in TypeScript. The Lua code runs in [wasmoon](https://github.com/ceifa/wasmoon) (Lua 5.4 compiled to WebAssembly).

## Commands

Run these in this folder. They need [Node.js](https://nodejs.org/) 22 or later.

```sh
npm install
npm run dev      # play while developing, reloads when a Lua file changes
npm run build    # static files in dist/
npm run preview  # play the finished build
```

`dist/` works on any static host. It has to be served by a web server, so opening `index.html` from disk doesn't work.

## Publishing

Every change to the game on `main` is built and uploaded to [itch.io](https://happystinson.itch.io/downhill-willy) by `.github/workflows/web.yml`. It needs an [itch.io API key](https://itch.io/user/settings/api-keys) in the repository secret `BUTLER_API_KEY`.

## How it fits together

| File | What it does |
| --- | --- |
| `src/main.ts` | Lists the Lua files and assets of this game |
| `src/love/index.ts` | Loads everything, starts Lua and runs the game loop |
| `src/love/prelude.lua` | Builds the global `love` table in Lua |
| `src/love/graphics.ts` | `love.graphics` on a 2D canvas |
| `src/love/audio.ts` | `love.audio` with Web Audio |
| `src/love/input.ts` | Keyboard and gamepad |
| `src/love/filesystem.ts` | Saved files, in the browser's local storage |

Nothing in `src/love/` knows about Willy. For another game, copy the folder, change `src/main.ts` and add the functions that are missing. A missing function stops the game with a message such as `love.graphics.circle is not implemented in web/src/love`.

## Differences from LÖVE

- Lua 5.4 instead of LuaJIT (5.1). `tostring(10 / 2)` is `5.0`, and `setfenv`, `bit` and `ffi` don't exist.
- `love.graphics.setColor` colours text and shapes. Images only use the alpha.
- Fullscreen can only start from a key press, so the game starts in the page.
- `love.event.quit` does nothing. `love.quit` is called when the page is closed.
- `love.filesystem` only reads and writes text that the game has saved itself.
- The game pauses when the tab is hidden, and a time step is never longer than 0.1 s.

## Sound

Both versions use the Ogg Vorbis files in `../assets/audio/`. Safari needs version 18.4 on macOS 15.4 or later to play them. To convert a new sound, run this in the root of the repository:

```sh
ffmpeg -i sound.wav -map 0:a -map_metadata -1 -ar 48000 -c:a libvorbis -q:a 4 assets/audio/sound.ogg
```

The original WAV files are in the Git history, in `assets/audio/` before December 2026.
