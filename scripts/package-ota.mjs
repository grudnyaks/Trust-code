import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { zipSync } from 'fflate'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const output = path.join(root, 'ota-output')
const [version, nativeArgument, ...noteParts] = process.argv.slice(2)
const versionPattern = /^\d+\.\d+\.\d+$/

if (!version || !versionPattern.test(version)) {
  console.error('Использование: npm run ota:pack -- 2.0.1 [минимальная-native-версия] [примечание]')
  process.exit(1)
}

const gradle = readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8')
const nativeVersion = nativeArgument ?? gradle.match(/versionName\s+"([^"]+)"/)?.[1]
if (!nativeVersion || !versionPattern.test(nativeVersion)) {
  throw new Error('Не удалось определить нативную версию формата x.y.z')
}

function collect(directory) {
  const files = {}
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) Object.assign(files, collect(absolute))
    else if (entry.isFile()) {
      const relative = path.relative(dist, absolute).split(path.sep).join('/')
      files[relative] = new Uint8Array(readFileSync(absolute))
    }
  }
  return files
}

const files = collect(dist)
if (!files['index.html']) throw new Error('В dist нет корневого index.html — такой OTA-пакет нельзя выпускать')

rmSync(output, { recursive: true, force: true })
mkdirSync(output, { recursive: true })
const archive = zipSync(files, { level: 9 })
const archiveName = `${version}.zip`
const archivePath = path.join(output, archiveName)
writeFileSync(archivePath, archive)

const checksum = createHash('sha256').update(archive).digest('hex')
const manifest = {
  version,
  url: `https://raw.githubusercontent.com/grudnyaks/Trust-code/ota/android/bundles/${archiveName}`,
  checksum,
  minNativeVersion: nativeVersion,
  notes: noteParts.join(' ') || 'Обновление учебной библиотеки и тренажёров.',
}
writeFileSync(path.join(output, 'production.json'), `${JSON.stringify(manifest, null, 2)}\n`)

console.log(JSON.stringify({
  archive: path.relative(root, archivePath),
  files: Object.keys(files).length,
  bytes: archive.length,
  ...manifest,
}, null, 2))
