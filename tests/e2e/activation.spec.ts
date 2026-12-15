import { expect, test } from '@playwright/test'

const license = process.env.TRUST_CODE_TEST_LICENSE?.trim()

test('activation screen rejects an invalid key without browser errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => sessionStorage.setItem('trust-code-splash-v1', 'seen'))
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
    sessionStorage.setItem('trust-code-splash-v1', 'seen')
    localStorage.removeItem('trust-code-license-v1')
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
