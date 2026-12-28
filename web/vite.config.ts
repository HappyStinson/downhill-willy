import { defineConfig } from 'vite'

export default defineConfig({
  // Relative URLs, so the build works in any folder (itch.io, GitHub Pages)
  base: './',
  // The game code and assets live in the folder above
  server: { fs: { allow: ['..'] } },
})
