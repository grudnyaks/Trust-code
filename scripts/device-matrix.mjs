import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { webkit } from '@playwright/test'

const base = process.env.APP_URL || 'http://127.0.0.1:4173'
const output = '/mnt/agents/work/device-matrix'
mkdirSync(output, { recursive: true })
const ownerText = readFileSync('/mnt/agents/output/Код доверия — ваш ключ доступа.txt', 'utf8')
const code = ownerText.match(/TC1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/)?.[0]
if (!code) throw new Error('Не найден ключ владельца')
const iphoneUa = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1'
const profiles = [
  { name: 'iphone-12', width: 390, height: 844, dpr: 3, ua: iphoneUa },
  { name: 'iphone-13', width: 390, height: 844, dpr: 3, ua: iphoneUa },
  { name: 'iphone-14', width: 390, height: 844, dpr: 3, ua: iphoneUa },
  { name: 'iphone-15', width: 393, height: 852, dpr: 3, ua: iphoneUa },
  { name: 'iphone-16', width: 393, height: 852, dpr: 3, ua: iphoneUa },
  { name: 'iphone-17', width: 402, height: 874, dpr: 3, ua: iphoneUa },
  { name: 'iphone-18-pro', width: 402, height: 874, dpr: 3, ua: iphoneUa },
  { name: 'duo', width: 540, height: 720, dpr: 2, ua: 'Mozilla/5.0 (Linux; Android 12; Surface Duo) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36' },
]
const browser = await webkit.launch({ headless: true })
const report = []
for (const profile of profiles) {
  const context = await browser.newContext({ viewport: { width: profile.width, height: profile.height }, deviceScaleFactor: profile.dpr, isMobile: true, hasTouch: true, userAgent: profile.ua })
  await context.addInitScript(({ code }) => {
    if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
      localStorage.setItem('trust-code-license-v1', code)
      sessionStorage.setItem('trust-code-splash-v1', 'seen')
    }
  }, { code })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto(base)
  await page.locator('.learning-hero').waitFor({ timeout: 20000 })
  const sections = []
  for (const name of ['Маршрут', 'Библиотека', 'Тренажёр', 'Шпаргалки']) {
    await page.locator('.learning-bottom-nav').getByRole('button', { name, exact: true }).click()
    await page.waitForTimeout(100)
    sections.push(await page.locator('main h1').first().textContent())
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    if (overflow > 1) throw new Error(`${profile.name}: overflow ${overflow} в разделе ${name}`)
  }
  await page.locator('.learning-bottom-nav').getByRole('button', { name: 'Маршрут', exact: true }).click()
  await page.screenshot({ path: `${output}/${profile.name}.png`, fullPage: true })
  if (profile.name === 'iphone-18-pro' || profile.name === 'duo') {
    await page.getByRole('button', { name: 'Открыть настройки' }).click()
    await page.locator('.app-modal').waitFor()
    await page.screenshot({ path: `${output}/${profile.name}-settings.png`, fullPage: true })
  }
  report.push({ profile: profile.name, viewport: `${profile.width}x${profile.height}`, sections, overflow: 0, errors })
  await context.close()
}
await browser.close()
writeFileSync(`${output}/report.json`, JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
if (report.some(item => item.errors.length)) process.exitCode = 1
