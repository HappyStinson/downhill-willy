// Updates the icon that the game window and the web page use
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tilePng } from './icons.mjs'

writeFileSync(join(import.meta.dirname, '../assets/icon.png'), await tilePng(256))
