import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const license = process.env.TRUST_CODE_TEST_LICENSE?.trim()

async function activate(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem('trust-code-splash-v1', 'seen')
    localStorage.setItem('trust-code-onboarding-v1', 'seen')
  })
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


test('participant methodology keeps trainer tools out of lessons and downloads', async ({ page }, testInfo) => {
  test.skip(!license, 'Для полного сценария нужен TRUST_CODE_TEST_LICENSE; ключ не хранится в репозитории')
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await activate(page)

  await page.getByRole('button', { name: 'Библиотека', exact: true }).click()
  await page.locator('.methodology-entry').click()
  await expect(page.locator('.methodology-view')).toBeVisible()
  await expect(page.locator('.methodology-review-note')).toContainText('Независимое методическое рецензирование пока не проводилось')

  await page.getByRole('button', { name: 'Источники', exact: true }).click()
  await expect(page.locator('.methodology-source')).toHaveCount(8)
  await page.locator('.methodology-source').first().locator('summary').click()
  await expect(page.locator('.methodology-source').first()).toContainText('Что не переносится')
  await page.locator('.methodology-source').first().locator('.methodology-material-links button').first().click()
  await expect(page.locator('.learning-article')).toContainText('Calgary–Cambridge')
  await page.getByRole('button', { name: 'Закрыть', exact: true }).click()

  await page.locator('.methodology-entry').click()
  await expect(page.getByRole('button', { name: 'Оценка', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Программа', exact: true }).click()
  await expect(page.locator('.seminar-block')).toHaveCount(8)
  await expect(page.locator('.methodology-view')).not.toContainText('Действия тренера')
  await expect(page.locator('.methodology-view')).not.toContainText('Методичка тренера')
  await page.getByRole('button', { name: 'Тетрадь', exact: true }).click()
  await expect(page.locator('.workbook-exercise')).toHaveCount(6)

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Скачать материалы', exact: true }).click()
  const download = await downloadPromise
  const handoutPath = testInfo.outputPath('participant-methodology.html')
  await download.saveAs(handoutPath)
  const handout = await readFile(handoutPath, 'utf8')
  expect(handout).toContain('Рабочая тетрадь участника')
  expect(handout).not.toContain('Критерии наблюдения тренера')
  expect(handout).not.toContain('Критические нарушения')
  expect(handout).not.toContain('<script')
  expect(errors).toEqual([])
})

test('trainer scenario, rubric and full handout live only in the trainer tool', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/generator.html')
  await expect(page.locator('.generator-page')).toBeVisible()
  await expect(page.locator('.learning-shell')).toHaveCount(0)
  await page.locator('.trainer-methodology > summary').click()
  await expect(page.locator('.trainer-scenario')).toHaveCount(8)
  await expect(page.locator('.trainer-methodology-note')).toContainText('не входят в приложение')
  await page.getByRole('button', { name: 'Методичка', exact: true }).click()
  await expect(page.locator('.trainer-guide-list > details')).toHaveCount(6)
  await page.getByRole('button', { name: 'Наблюдение', exact: true }).click()
  await expect(page.locator('.trainer-criteria > details')).toHaveCount(8)
  await expect(page.locator('.trainer-critical')).toContainText('Критические нарушения')

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Скачать тренерский пакет', exact: true }).click()
  const download = await downloadPromise
  const handoutPath = testInfo.outputPath('trainer-methodology.html')
  await download.saveAs(handoutPath)
  const handout = await readFile(handoutPath, 'utf8')
  expect(handout).toContain('Подробный сценарий тренера')
  expect(handout).toContain('Критерии наблюдения тренера')
  expect(handout).toContain('Рабочая тетрадь участника')
  expect(handout).not.toContain('TC1.')
  expect(errors).toEqual([])
})
