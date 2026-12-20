import { expect, test } from '@playwright/test'

const license = process.env.TRUST_CODE_TEST_LICENSE?.trim()

test('daily splash shows once per local day and returns tomorrow', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 21, 8, 0) })
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('qa-daily-splash-initialized')) {
      localStorage.setItem('trust-code-splash-day-v1', '2026-12-20')
      sessionStorage.setItem('qa-daily-splash-initialized', '1')
    }
  })

  await page.goto('/')
  await expect(page.getByRole('status', { name: 'Загружается «Код доверия»' })).toBeVisible()
  await page.getByRole('button', { name: 'Пропустить' }).click()
  await expect(page.getByRole('status', { name: 'Загружается «Код доверия»' })).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('trust-code-splash-day-v1'))).toBe('2026-12-21')

  await page.reload()
  await expect(page.getByRole('status', { name: 'Загружается «Код доверия»' })).toHaveCount(0)

  await page.clock.setFixedTime(new Date(2026, 11, 22, 8, 0))
  await page.reload()
  await expect(page.getByRole('status', { name: 'Загружается «Код доверия»' })).toBeVisible()
  await page.getByRole('button', { name: 'Пропустить' }).click()
  expect(await page.evaluate(() => localStorage.getItem('trust-code-splash-day-v1'))).toBe('2026-12-22')
})

test('activation screen rejects an invalid key without browser errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => localStorage.setItem('trust-code-splash-day-v1', new Date().toLocaleDateString('en-CA')))
  await page.goto('/')
  await page.getByLabel('Индивидуальный ключ доступа').fill('TC1.invalid.signature')
  await page.getByRole('button', { name: 'Открыть библиотеку' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('.learning-hero')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('activation resets scroll and mobile library shows learning content early', async ({ page }) => {
  test.skip(!license, 'Для полного сценария нужен TRUST_CODE_TEST_LICENSE; ключ не хранится в репозитории')
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    localStorage.setItem('trust-code-splash-day-v1', new Date().toLocaleDateString('en-CA'))
    localStorage.removeItem('trust-code-license-v1')
    localStorage.setItem('trust-code-onboarding-v1', 'seen')
  })
  await page.goto('/')
  await page.getByLabel('Индивидуальный ключ доступа').fill(license!)
  const submit = page.getByRole('button', { name: 'Открыть библиотеку' })
  await submit.scrollIntoViewIfNeeded()
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
  await submit.click()
  await expect(page.locator('.learning-hero')).toBeVisible()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)

  await page.getByRole('button', { name: 'Библиотека', exact: true }).click()
  await expect(page.locator('.library-material').first()).toBeVisible()
  const firstMaterial = await page.locator('.library-material').first().boundingBox()
  expect(firstMaterial).not.toBeNull()
  expect(firstMaterial!.y).toBeLessThan(844)
  await expect(page.locator('.library-filter-toggle')).toBeVisible()
  await expect(page.locator('#library-advanced-filters')).toBeHidden()
  await page.locator('.library-filter-toggle').click()
  await expect(page.locator('#library-advanced-filters')).toBeVisible()
  await page.locator('#library-advanced-filters select').first().selectOption({ label: 'Разговор о цене' })
  await expect(page.locator('.library-material').first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  expect(errors).toEqual([])
})


test('first-run guide opens once, starts daily practice and can be replayed from settings', async ({ page }) => {
  test.skip(!license, 'Для полного сценария нужен TRUST_CODE_TEST_LICENSE; ключ не хранится в репозитории')
  await page.addInitScript(() => {
    localStorage.setItem('trust-code-splash-day-v1', new Date().toLocaleDateString('en-CA'))
    if (!sessionStorage.getItem('qa-onboarding-initialized')) {
      localStorage.removeItem('trust-code-onboarding-v1')
      sessionStorage.setItem('qa-onboarding-initialized', '1')
    }
  })
  await page.goto('/')
  await page.getByLabel('Индивидуальный ключ доступа').fill(license!)
  await page.getByRole('button', { name: 'Открыть библиотеку' }).click()
  await expect(page.getByRole('heading', { name: 'Коротко о приложении' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Начните с «Сегодня»' })).toBeVisible()
  await page.getByRole('button', { name: 'Дальше' }).click()
  await expect(page.getByRole('heading', { name: 'Раскрывайте блоки' })).toBeVisible()
  await page.getByRole('button', { name: 'Дальше' }).click()
  await page.getByRole('button', { name: 'Начать с «Сегодня»' }).click()
  await expect(page.locator('.today-session')).toBeVisible()
  await page.getByRole('button', { name: 'Закрыть', exact: true }).click()
  await page.reload()
  await expect(page.locator('.learning-hero')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Коротко о приложении' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Открыть настройки' }).click()
  await page.getByRole('button', { name: 'Показать подсказки' }).click()
  await expect(page.getByRole('heading', { name: 'Коротко о приложении' })).toBeVisible()
  await page.getByRole('button', { name: 'Пропустить' }).click()
  await expect(page.getByRole('heading', { name: 'Коротко о приложении' })).toHaveCount(0)
})

test('disclosure groups keep long lists compact and expand on demand', async ({ page }) => {
  test.skip(!license, 'Для полного сценария нужен TRUST_CODE_TEST_LICENSE; ключ не хранится в репозитории')
  await page.addInitScript(() => {
    localStorage.setItem('trust-code-splash-day-v1', new Date().toLocaleDateString('en-CA'))
    localStorage.setItem('trust-code-onboarding-v1', 'seen')
  })
  await page.goto('/')
  await page.getByLabel('Индивидуальный ключ доступа').fill(license!)
  await page.getByRole('button', { name: 'Открыть библиотеку' }).click()
  await page.getByRole('button', { name: 'Библиотека', exact: true }).click()
  const libraryGroups = page.locator('details.library-group')
  await expect(libraryGroups.first()).toBeVisible()
  expect(await libraryGroups.nth(0).evaluate(element => (element as HTMLDetailsElement).open)).toBe(true)
  expect(await libraryGroups.nth(1).evaluate(element => (element as HTMLDetailsElement).open)).toBe(false)
  await libraryGroups.nth(1).locator('summary').click()
  expect(await libraryGroups.nth(1).evaluate(element => (element as HTMLDetailsElement).open)).toBe(true)
  await page.getByRole('button', { name: 'Шпаргалки', exact: true }).click()
  const cheatGroups = page.locator('details.cheat-group')
  expect(await cheatGroups.nth(0).evaluate(element => (element as HTMLDetailsElement).open)).toBe(true)
  expect(await cheatGroups.nth(1).evaluate(element => (element as HTMLDetailsElement).open)).toBe(false)
  await cheatGroups.nth(1).locator('summary').first().click()
  expect(await cheatGroups.nth(1).evaluate(element => (element as HTMLDetailsElement).open)).toBe(true)
  await page.getByRole('button', { name: 'Тренажёр', exact: true }).click()
  const classic = page.locator('details.classic-trainers')
  expect(await classic.evaluate(element => (element as HTMLDetailsElement).open)).toBe(false)
  await classic.locator('summary').click()
  await expect(page.locator('.practice-card').first()).toBeVisible()
})
