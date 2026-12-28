# Release builds

Builds the downloads for macOS, Windows and other systems (`.love`), with the icon and name of the game.

Push a tag such as `v0.2.0`, and `.github/workflows/release.yml` puts the files in a draft release on GitHub.

When you publish the draft, `.github/workflows/publish.yml` uploads the same files to [itch.io](https://happystinson.itch.io/downhill-willy). It always uses the release that GitHub marks as latest. You can also run it by hand, for example if an upload failed.

To build the files yourself, run this in this folder on a Mac with [Node.js](https://nodejs.org/) 22 or later. The files end up in `dist/`.

```sh
npm install
npm run build -- v0.2.0
```

The macOS app is not signed by a registered developer. The first time, macOS blocks it, and the player has to allow it in System Settings → Privacy & Security.

## Icons

`icon.svg` is the original. The build makes the macOS and Windows icons from it. After changing it, run `npm run window-icon` to update `assets/icon.png`, which the game window and the web page use.
