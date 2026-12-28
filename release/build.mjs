// Builds the downloads for a release into dist/. Runs on macOS.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import * as ResEdit from 'resedit'
import { createIco, writeIcns } from './icons.mjs'

const NAME = 'Downhill Willy'
const BUNDLE_ID = 'io.itch.happystinson.downhill-willy'
const VERSION = (process.argv[2] ?? '0.0.0').replace(/^v/, '')
if (!/^\d+(\.\d+){0,2}$/.test(VERSION)) throw new Error(`Not a version such as v1.2.3: ${VERSION}`)

const LOVE_VERSION = '11.5'
const LOVE_SHA256 = {
  macos: '6795bb3a1656af6a2fdfe741e150787b481886d3a280327a261a3fdded586913',
  win64: 'ba6e56be2685e53c817749c4a5007f51137136fe5a3ab64920508babc2e74369',
}

// Only used by the README
const NOT_IN_GAME = ['assets/guide.png', 'assets/downhill-willy-screenshot.jpg', 'assets/willy-animation.gif']

const ROOT = join(import.meta.dirname, '..')
const DIST = join(import.meta.dirname, 'dist')
const WORK = join(DIST, 'work')

const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: ['ignore', 'ignore', 'inherit'] })

/** Download LÖVE, check that it is the expected file and unpack it. */
async function unpackLove(platform) {
  const file = `love-${LOVE_VERSION}-${platform}.zip`
  const response = await fetch(`https://github.com/love2d/love/releases/download/${LOVE_VERSION}/${file}`)
  if (!response.ok) throw new Error(`Could not download ${file}: ${response.status}`)
  const zip = Buffer.from(await response.arrayBuffer())
  if (createHash('sha256').update(zip).digest('hex') !== LOVE_SHA256[platform]) {
    throw new Error(`${file} is not the expected file`)
  }
  writeFileSync(join(WORK, file), zip)
  run('unzip', ['-q', file], WORK)
}

function buildLoveFile() {
  const path = join(DIST, 'Downhill-Willy.love')
  run('zip', ['-9', '-q', '-r', '-X', path, 'main.lua', 'conf.lua', 'src', 'assets', '-x', '*/.*', ...NOT_IN_GAME], ROOT)
  return path
}

async function buildMac(loveFile) {
  await unpackLove('macos')
  const app = join(WORK, `${NAME}.app`)
  renameSync(join(WORK, 'love.app'), app)
  const resources = join(app, 'Contents/Resources')
  cpSync(loveFile, join(resources, basename(loveFile)))

  // Replace LÖVE's icons and name
  for (const file of ['Assets.car', 'GameIcon.icns', 'OS X AppIcon.icns']) rmSync(join(resources, file))
  await writeIcns(join(resources, 'icon.icns'))
  const plist = join(app, 'Contents/Info.plist')
  const values = {
    CFBundleIconFile: 'icon',
    CFBundleIdentifier: BUNDLE_ID,
    CFBundleName: NAME,
    CFBundleShortVersionString: VERSION,
  }
  for (const [key, value] of Object.entries(values)) run('plutil', ['-replace', key, '-string', value, plist])
  // The icon in Assets.car, and the claim to open every .love file
  for (const key of ['CFBundleIconName', 'CFBundleDocumentTypes', 'UTExportedTypeDeclarations']) {
    run('plutil', ['-remove', key, plist])
  }

  // Not a developer certificate, but Apple silicon needs a valid signature
  run('codesign', ['--force', '--deep', '--sign', '-', app])
  run('ditto', ['-c', '-k', '--keepParent', app, join(DIST, 'Downhill-Willy-macos.zip')])
}

async function buildWindows(loveFile) {
  await unpackLove('win64')
  const source = join(WORK, `love-${LOVE_VERSION}-win64`)
  const folder = join(WORK, NAME)
  mkdirSync(folder)
  for (const file of ['love.dll', 'lua51.dll', 'mpg123.dll', 'msvcp120.dll', 'msvcr120.dll', 'OpenAL32.dll', 'SDL2.dll', 'license.txt']) {
    cpSync(join(source, file), join(folder, file))
  }

  const exe = ResEdit.NtExecutable.from(readFileSync(join(source, 'love.exe')))
  const resources = ResEdit.NtExecutableResource.from(exe)
  const icons = ResEdit.Data.IconFile.from(await createIco()).icons.map((icon) => icon.data)
  for (const group of ResEdit.Resource.IconGroupEntry.fromEntries(resources.entries)) {
    ResEdit.Resource.IconGroupEntry.replaceIconsForResource(resources.entries, group.id, group.lang, icons)
  }
  for (const info of ResEdit.Resource.VersionInfo.fromEntries(resources.entries)) {
    const [major, minor = 0, patch = 0] = VERSION.split('.').map(Number)
    info.setFileVersion(major, minor, patch, 0)
    info.setProductVersion(major, minor, patch, 0)
    for (const language of info.getAllLanguagesForStringValues()) {
      info.setStringValues(language, { FileDescription: NAME, ProductName: NAME, OriginalFilename: `${NAME}.exe`, InternalName: NAME })
    }
    info.outputToResourceEntries(resources.entries)
  }
  resources.outputResource(exe)

  // LÖVE runs a .love file that is added to the end of its own program
  writeFileSync(join(folder, `${NAME}.exe`), Buffer.concat([Buffer.from(exe.generate()), readFileSync(loveFile)]))
  run('zip', ['-9', '-q', '-r', '-X', join(DIST, 'Downhill-Willy-win64.zip'), NAME], WORK)
}

if (existsSync(DIST)) rmSync(DIST, { recursive: true })
mkdirSync(WORK, { recursive: true })
const loveFile = buildLoveFile()
await buildMac(loveFile)
await buildWindows(loveFile)
rmSync(WORK, { recursive: true })

for (const file of ['Downhill-Willy.love', 'Downhill-Willy-macos.zip', 'Downhill-Willy-win64.zip']) {
  console.log(file, `${(statSync(join(DIST, file)).size / 1e6).toFixed(1)} MB`)
}
