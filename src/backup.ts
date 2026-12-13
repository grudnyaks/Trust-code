import { exportPhotos, importPhotos } from './media'
import { exportBlob } from './platform'
import { validateBackup } from './state'
import type { AppState, Theme } from './types'

export async function downloadAppBackup(state: AppState): Promise<string> {
  const exportedAt = new Date().toISOString()
  const backup = { ...state, lastBackupAt: exportedAt, photos: await exportPhotos(), exportedAt }
  await exportBlob(
    new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
    `Код доверия — резервная копия ${exportedAt.slice(0, 10)}.json`,
    'Резервная копия «Кода доверия»',
  )
  return exportedAt
}

export async function readAppBackup(file: File): Promise<{ state: AppState; theme?: Theme }> {
  const parsed = JSON.parse(await file.text())
  const clean = validateBackup(parsed)
  await importPhotos(parsed.photos || {})
  return {
    state: clean,
    theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : undefined,
  }
}
