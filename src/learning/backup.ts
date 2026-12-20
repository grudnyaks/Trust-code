import { exportBlob } from '../platform'
import { parseLearningState } from './state'
import type { LearningState } from './types'

export async function downloadLearningBackup(state: LearningState): Promise<'shared' | 'downloaded'> {
  const exportedAt = new Date().toISOString()
  const payload = {
    format: 'trust-code-learning-backup',
    formatVersion: 1,
    exportedAt,
    state,
  }
  return exportBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `Код доверия — прогресс ${exportedAt.slice(0, 10)}.json`,
    'Резервная копия учебного прогресса',
  )
}

export async function readLearningBackup(file: File): Promise<LearningState> {
  if (file.size > 2_000_000) throw new Error('Файл слишком большой. Выберите резервную копию прогресса размером до 2 МБ')
  let parsed: unknown
  try { parsed = JSON.parse(await file.text()) }
  catch { throw new Error('Не удалось прочитать JSON. Выберите неизменённый файл резервной копии') }
  const candidate = parsed && typeof parsed === 'object' && 'state' in parsed
    ? (parsed as { state: unknown }).state
    : parsed
  return parseLearningState(candidate)
}
