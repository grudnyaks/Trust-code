import { App as CapacitorApp } from '@capacitor/app'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
import { Capacitor } from '@capacitor/core'

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform()
}

let backButtonRegistered = false

export function registerNativeBackButton(): void {
  if (backButtonRegistered || !isNativeApp()) return
  backButtonRegistered = true
  void CapacitorApp.addListener('backButton', ({ canGoBack }) => {
    const openDialog = document.querySelector('[data-slot="dialog-content"][data-state="open"], [role="alertdialog"]')
    if (openDialog) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }))
      return
    }
    if (canGoBack) window.history.back()
    else void CapacitorApp.exitApp()
  })
}

export function isSelectionCancelled(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /cancel|отмен/i.test(message)
}

function base64ToBlob(value: string, type: string): Blob {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return new Blob([bytes], { type })
}

/** Open Android's photo picker and return an ordinary File for the existing local media store. */
export async function pickNativePhoto(): Promise<File> {
  const photo = await Camera.getPhoto({
    source: CameraSource.Photos,
    resultType: CameraResultType.Base64,
    quality: 88,
    width: 1600,
    height: 1600,
    correctOrientation: true,
    allowEditing: false,
    saveToGallery: false,
  })
  if (!photo.base64String) throw new Error('Фотография не содержит данных')
  const format = photo.format.toLowerCase() === 'png' ? 'png' : 'jpeg'
  const type = `image/${format}`
  const blob = base64ToBlob(photo.base64String, type)
  return new File([blob], `photo-${Date.now()}.${format === 'jpeg' ? 'jpg' : 'png'}`, { type })
}
