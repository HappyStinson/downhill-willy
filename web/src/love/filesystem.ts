/** love.filesystem in the browser's local storage. Only what the games use. */

export function createFilesystem() {
  // Pages on the same host share the storage, so the keys start with the identity of the game
  let identity = 'love'
  const key = (path: string) => `${identity}/${path}`

  return {
    setIdentity(name: string) {
      identity = name
    },

    api: {
      // Browsers throw an error when the storage is blocked or full. The game then works
      // as if the file didn't exist.
      read(path: string) {
        try {
          return localStorage.getItem(key(path)) ?? undefined
        } catch {
          return undefined
        }
      },

      write(path: string, contents: string) {
        try {
          localStorage.setItem(key(path), contents)
          return true
        } catch {
          return false
        }
      },
    },
  }
}
