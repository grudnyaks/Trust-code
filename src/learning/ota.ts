import { CapacitorUpdater, type BundleInfo } from '@capgo/capacitor-updater'
import { isNativeApp } from '../native'

const MANIFEST_URL = 'https://raw.githubusercontent.com/grudnyaks/Trust-code/ota/android/production.json'
const BUNDLE_URL_PREFIX = 'https://raw.githubusercontent.com/grudnyaks/Trust-code/ota/android/bundles/'
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/

export interface OtaManifest {
  version: string
  url: string
  checksum: string
  minNativeVersion: string
  notes?: string
}

export type NativeUpdateCheck =
  | { status: 'current'; current: string; native: string }
  | { status: 'update'; current: string; native: string; update: OtaManifest }
  | { status: 'native-required'; current: string; native: string; required: string; remote: string }

function versionParts(value: string): number[] {
  if (!VERSION_PATTERN.test(value)) throw new Error(`Некорректный номер версии: ${value}`)
  return value.split('.').map(Number)
}

function compareVersions(left: string, right: string): number {
  const a = versionParts(left)
  const b = versionParts(right)
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] > b[index] ? 1 : -1
  }
  return 0
}

function validateManifest(value: unknown): OtaManifest {
  if (!value || typeof value !== 'object') throw new Error('Сервер вернул пустой manifest')
  const manifest = value as Partial<OtaManifest>
  if (typeof manifest.version !== 'string') throw new Error('В manifest нет версии')
  versionParts(manifest.version)
  if (typeof manifest.minNativeVersion !== 'string') throw new Error('В manifest нет минимальной нативной версии')
  versionParts(manifest.minNativeVersion)
  if (typeof manifest.url !== 'string' || !manifest.url.startsWith(BUNDLE_URL_PREFIX)) {
    throw new Error('Адрес пакета не принадлежит доверенному OTA-каналу')
  }
  if (typeof manifest.checksum !== 'string' || !/^[a-f0-9]{64}$/i.test(manifest.checksum)) {
    throw new Error('В manifest неверная SHA-256 контрольная сумма')
  }
  return {
    version: manifest.version,
    url: manifest.url,
    checksum: manifest.checksum.toLowerCase(),
    minNativeVersion: manifest.minNativeVersion,
    notes: typeof manifest.notes === 'string' ? manifest.notes : undefined,
  }
}

async function fetchManifest(): Promise<OtaManifest> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(MANIFEST_URL, {
      cache: 'no-store',
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`Канал обновлений ответил ${response.status}`)
    return validateManifest(await response.json())
  } finally {
    window.clearTimeout(timeout)
  }
}

export async function checkNativeUpdate(): Promise<NativeUpdateCheck> {
  if (!isNativeApp()) throw new Error('OTA доступен только в Android-приложении')
  const { bundle, native } = await CapacitorUpdater.current()
  const manifest = await fetchManifest()
  if (compareVersions(native, manifest.minNativeVersion) < 0) {
    return { status: 'native-required', current: bundle.version, native, required: manifest.minNativeVersion, remote: manifest.version }
  }
  if (compareVersions(manifest.version, bundle.version) <= 0) {
    return { status: 'current', current: bundle.version, native }
  }
  return { status: 'update', current: bundle.version, native, update: manifest }
}

export async function downloadAndQueueNativeUpdate(update: OtaManifest): Promise<BundleInfo> {
  const bundle = await CapacitorUpdater.download({
    version: update.version,
    url: update.url,
    checksum: update.checksum,
  })
  await CapacitorUpdater.next({ id: bundle.id })
  return bundle
}

export async function reloadNativeApp(): Promise<void> {
  await CapacitorUpdater.reload()
}

let started = false

/** Confirms a healthy launch, then stages a newer web bundle for the next app opening. */
export function startNativeOta(): void {
  if (started || !isNativeApp()) return
  started = true
  void (async () => {
    await new Promise<void>(resolve => window.requestAnimationFrame(() => resolve()))
    await CapacitorUpdater.notifyAppReady()
    window.setTimeout(() => {
      void (async () => {
        const result = await checkNativeUpdate()
        if (result.status === 'update') await downloadAndQueueNativeUpdate(result.update)
      })().catch(error => console.warn('Фоновая проверка OTA не выполнена', error))
    }, 2500)
  })().catch(error => console.warn('Не удалось подтвердить запуск OTA-пакета', error))
}
