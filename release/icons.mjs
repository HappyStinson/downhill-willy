// Makes the icon files from icon.svg
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const SVG = join(import.meta.dirname, 'icon.svg')
const SVG_SIZE = 1024
// macOS icons have an empty margin around the tile, other systems use the whole area
const TILE = { left: 100, top: 100, width: 824, height: 824 }

function macPng(size) {
  return sharp(SVG).resize(size, size).png().toBuffer()
}

export async function tilePng(size) {
  const large = await sharp(SVG, { density: 72 * 2 })
    .resize(SVG_SIZE, SVG_SIZE)
    .extract(TILE)
    .png()
    .toBuffer()
  return sharp(large).resize(size, size).png({ compressionLevel: 9 }).toBuffer()
}

/** Needs iconutil, which is part of macOS. */
export async function writeIcns(path) {
  const folder = path.replace(/\.icns$/, '.iconset')
  mkdirSync(folder, { recursive: true })
  for (const size of [16, 32, 128, 256, 512]) {
    writeFileSync(join(folder, `icon_${size}x${size}.png`), await macPng(size))
    writeFileSync(join(folder, `icon_${size}x${size}@2x.png`), await macPng(size * 2))
  }
  execFileSync('iconutil', ['--convert', 'icns', '--output', path, folder])
  rmSync(folder, { recursive: true })
}

/** An .ico file is a list of images with a small header. */
export async function createIco() {
  const sizes = [16, 24, 32, 48, 64, 128, 256]
  const images = await Promise.all(sizes.map(tilePng))
  const header = Buffer.alloc(6 + 16 * sizes.length)
  header.writeUInt16LE(1, 2) // Type: icon
  header.writeUInt16LE(sizes.length, 4)

  let offset = header.length
  images.forEach((image, i) => {
    const entry = 6 + 16 * i
    header.writeUInt8(sizes[i] % 256, entry) // Width, 0 means 256
    header.writeUInt8(sizes[i] % 256, entry + 1) // Height
    header.writeUInt16LE(1, entry + 4) // Colour planes
    header.writeUInt16LE(32, entry + 6) // Bits per pixel
    header.writeUInt32LE(image.length, entry + 8)
    header.writeUInt32LE(offset, entry + 12)
    offset += image.length
  })
  return Buffer.concat([header, ...images])
}
