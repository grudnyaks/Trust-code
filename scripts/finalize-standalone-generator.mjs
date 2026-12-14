import { copyFileSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'standalone-generator', 'generator.html')
const destination = path.resolve(root, '..', 'Код доверия — Генератор сертификатов.html')
const html = readFileSync(source, 'utf8')

if (/<script\b[^>]*\bsrc\s*=/i.test(html)) throw new Error('В автономном генераторе остался внешний script')
if (/<link\b[^>]*rel=["']stylesheet["'][^>]*\bhref\s*=/i.test(html)) throw new Error('В автономном генераторе остался внешний stylesheet')
if (/-----BEGIN (?:RSA |EC )?PRIVATE KEY-----|SECRET_KEY_HEX=[0-9a-f]{64}/i.test(html)) throw new Error('В HTML обнаружен закрытый ключ')
if (statSync(source).size < 100_000) throw new Error('Автономный HTML подозрительно мал')

copyFileSync(source, destination)
console.log(JSON.stringify({ file: destination, bytes: statSync(destination).size, externalScripts: 0, externalStylesheets: 0 }, null, 2))
