import { readFileSync } from 'node:fs'
import { webkit } from '@playwright/test'

const base = process.env.APP_URL || 'http://127.0.0.1:4173'
const ownerText = readFileSync('/mnt/agents/output/Код доверия — ваш ключ доступа.txt', 'utf8')
const ownerCode = ownerText.match(/TC1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/)?.[0]
if (!ownerCode) throw new Error('Не найден ключ владельца')

const browser = await webkit.launch({ headless: true })
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1',
})
const page = await context.newPage()
const errors = []
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })

await page.goto(base)
await page.locator('.app-splash').waitFor()
await page.waitForTimeout(800)
await page.screenshot({ path: '/mnt/agents/work/splash-iphone.png' })
await page.getByRole('button', { name: 'Пропустить' }).click()
await page.locator('#license-code').fill(`${ownerCode.slice(0, 45)}\n${ownerCode.slice(45)}`)
await page.getByRole('button', { name: 'Открыть библиотеку' }).click()
await page.locator('.learning-hero').waitFor()
if (await page.locator('.learning-bottom-nav button').count() !== 4) throw new Error('Основная навигация не содержит четыре раздела')
for (const name of ['Библиотека', 'Тренажёр', 'Шпаргалки', 'Маршрут']) {
  await page.locator('.learning-bottom-nav').getByRole('button', { name, exact: true }).click()
  await page.waitForTimeout(150)
}
await page.getByRole('button', { name: 'Открыть настройки' }).click()
await page.getByText('Руководитель учебного центра', { exact: true }).waitFor()
await page.getByText('«Код доверия» на iPhone', { exact: true }).waitFor()
await page.screenshot({ path: '/mnt/agents/work/settings-iphone.png' })
await page.getByRole('button', { name: 'Закрыть' }).click()
await page.evaluate(() => {
  const key = 'trust-code-learning-v2'
  const state = JSON.parse(localStorage.getItem(key) || '{}')
  localStorage.setItem(key, JSON.stringify({ ...state, schemaVersion: 2, bookmarks: ['permission'] }))
})
await page.reload()
await page.locator('.learning-hero').waitFor()
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('trust-code-learning-v2') || '{}'))
if (!saved.bookmarks?.includes('permission')) throw new Error('Учебный прогресс не сохранился')
const manifest = await page.evaluate(async () => (await fetch('manifest.webmanifest')).json())
if (manifest.display !== 'standalone') throw new Error('Manifest не standalone')
const appleMeta = await page.locator('meta[name="apple-mobile-web-app-capable"]').getAttribute('content')
const splashLinks = await page.locator('link[rel="apple-touch-startup-image"]').count()
if (appleMeta !== 'yes' || splashLinks !== 7) throw new Error('iOS metadata неполны')
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
if (overflow > 1) throw new Error(`Горизонтальный overflow: ${overflow}`)

const codeParts = ownerCode.split('.')
codeParts[1] = `${codeParts[1][0] === 'A' ? 'B' : 'A'}${codeParts[1].slice(1)}`
const tampered = codeParts.join('.')
await page.evaluate(() => { localStorage.removeItem('trust-code-license-v1'); sessionStorage.setItem('trust-code-splash-v1', 'seen') })
await page.reload()
await page.locator('#license-code').fill(tampered)
await page.getByRole('button', { name: 'Открыть библиотеку' }).click()
await page.getByText('Ключ повреждён или не был выпущен генератором «Кода доверия»', { exact: true }).waitFor()

console.log(JSON.stringify({ status: 'ok', sections: 4, progressPreserved: true, invalidSignatureRejected: true, splashLinks, overflow, errors }, null, 2))
if (errors.length) process.exitCode = 1
await browser.close()
