import { openDB } from 'idb'

const dbPromise = openDB('trust-code-media', 1, {
  upgrade(db) {
    db.createObjectStore('photos')
  },
})

export async function savePhoto(key: string, file: Blob): Promise<void> {
  const db = await dbPromise
  await db.put('photos', file, key)
}

export async function getPhoto(key: string): Promise<Blob | undefined> {
  const db = await dbPromise
  return db.get('photos', key)
}

export async function deletePhoto(key: string): Promise<void> {
  const db = await dbPromise
  await db.delete('photos', key)
}

export async function clearPhotos(): Promise<void> {
  const db = await dbPromise
  await db.clear('photos')
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function dataUrlToBlob(value: string): Promise<Blob> {
  return fetch(value).then(response => response.blob())
}

export async function exportPhotos(): Promise<Record<string, string>> {
  const db = await dbPromise
  const keys = await db.getAllKeys('photos')
  const result: Record<string, string> = {}
  for (const key of keys) {
    const blob = await db.get('photos', key)
    if (blob) result[String(key)] = await blobToDataUrl(blob)
  }
  return result
}

export async function importPhotos(photos: Record<string, string>): Promise<void> {
  await clearPhotos()
  const db = await dbPromise
  for (const [key, value] of Object.entries(photos || {}).slice(0, 1000)) {
    if (typeof value === 'string' && value.startsWith('data:image/') && value.length < 15_000_000) {
      await db.put('photos', await dataUrlToBlob(value), key)
    }
  }
}
