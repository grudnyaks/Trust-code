import { expect, test } from '@playwright/test'

const license = process.env.TRUST_CODE_TEST_LICENSE?.trim()

async function activate(page: import('@playwright/test').Page) {
  await page.addInitScript(() => sessionStorage.setItem('trust-code-splash-v1', 'seen'))
  await page.goto('/')
  await page.getByLabel('Индивидуальный ключ доступа').fill(license!)
  await page.getByRole('button', { name: 'Открыть библиотеку' }).click()
  await expect(page.locator('.learning-hero')).toBeVisible()
}

test('daily practice, saved reflection, branching dialogue and backup roundtrip', async ({ page }, testInfo) => {
  test.skip(!license, 'Для полного сценария нужен TRUST_CODE_TEST_LICENSE; ключ не хранится в репозитории')
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await activate(page)

  await page.getByRole('button', { name: 'Начать практику' }).click()
  for (let index = 0; index < 2; index += 1) {
    await page.locator('.today-choice .answer-option').first().click()
    await expect(page.locator('.today-choice .answer-feedback')).toBeVisible()
    await page.getByRole('button', { name: 'Следующий шаг', exact: true }).click()
  }
  const answer = 'Сначала уточню, что для вас важно и какой уход удобно поддерживать, затем предложу один посильный шаг без давления.'
  await page.locator('.reflection-input textarea').fill(answer)
  await page.getByRole('button', { name: 'Сохранить ответ' }).click()
  for (const row of await page.locator('.rubric-row').all()) await row.getByRole('button', { name: 'Да', exact: true }).click()
  await page.getByRole('button', { name: 'Сохранить самооценку' }).click()
  await expect(page.getByText('На сегодня — достаточно.')).toBeVisible()
  await page.getByRole('button', { name: 'Вернуться к маршруту' }).click()

  await page.getByRole('button', { name: 'Тренажёр', exact: true }).click()
  await expect(page.locator('.reflection-journal')).toContainText('Дневник формулировок')
  await expect(page.locator('.reflection-list')).toContainText(answer)

  await page.locator('.branching-card').first().click()
  for (let index = 0; index < 3; index += 1) {
    await page.locator('.branching-dialogue .answer-option').first().click()
    await expect(page.locator('.branching-dialogue .answer-feedback')).toBeVisible()
    await page.locator('.branching-dialogue .trainer-footer .primary-button').click()
  }
  await expect(page.locator('.branching-result')).toContainText('Выбор стал сравнимым')
  await page.getByRole('button', { name: 'К тренажёрам' }).click()

  await page.getByRole('button', { name: 'Открыть настройки' }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Экспорт прогресса' }).click()
  const download = await downloadPromise
  const backupPath = testInfo.outputPath('learning-progress.json')
  await download.saveAs(backupPath)
  await page.locator('.settings-backup input[type="file"]').setInputFiles(backupPath)
  await expect(page.getByText('Прогресс, формулировки и расписание повторений перенесены')).toBeVisible()
  await page.getByRole('button', { name: 'Тренажёр', exact: true }).click()
  await expect(page.locator('.reflection-list')).toContainText(answer)
  expect(errors).toEqual([])
})

test('version two learning state migrates without losing completed lessons', async ({ page }) => {
  test.skip(!license, 'Для полного сценария нужен TRUST_CODE_TEST_LICENSE; ключ не хранится в репозитории')
  await page.addInitScript(() => {
    sessionStorage.setItem('trust-code-splash-v1', 'seen')
    localStorage.setItem('trust-code-learning-v2', JSON.stringify({ schemaVersion: 2, theme: 'dark', completed: ['l01'], bookmarks: ['l02'], trainerBest: { budget: 50 }, exam: { best: 80, passed: true, attempts: [] } }))
  })
  await activate(page)
  await expect(page.locator('.route-lesson').first()).toContainText('Пройдено')
  const migrated = await page.evaluate(() => JSON.parse(localStorage.getItem('trust-code-learning-v3') || '{}'))
  expect(migrated.schemaVersion).toBe(3)
  expect(migrated.completed).toContain('l01')
  expect(migrated.bookmarks).toContain('l02')
})
