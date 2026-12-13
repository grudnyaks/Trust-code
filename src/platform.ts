import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { isNativeApp } from './native'

export type ExportResult = 'shared' | 'downloaded'

export function formatDate(value: string): string {
  if (!value) return ''
  const date = new Date(`${value}T12:00:00`)
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(date)
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  // Мобильные браузеры могут начать обработку файла с задержкой.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function safeFilename(filename: string): string {
  const clean = filename.replace(/[<>:"/\\|?*]/g, '-').trim()
  return clean || `document-${Date.now()}`
}

async function shareNativeBlob(blob: Blob, filename: string, title: string, text?: string): Promise<void> {
  const dataUrl = await blobToDataUrl(blob)
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  if (!base64) throw new Error('Файл для отправки пуст')
  const result = await Filesystem.writeFile({
    path: `trust-code-exports/${Date.now()}-${safeFilename(filename)}`,
    data: base64,
    directory: Directory.Cache,
    recursive: true,
  })
  await Share.share({
    title,
    text,
    files: [result.uri],
    dialogTitle: title,
  })
}

/** In an APK Android receives a real file; in a browser the same action downloads it. */
export async function exportBlob(blob: Blob, filename: string, title = 'Документ'): Promise<ExportResult> {
  if (isNativeApp()) {
    await shareNativeBlob(blob, filename, title)
    return 'shared'
  }
  downloadBlob(blob, filename)
  return 'downloaded'
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // Some embedded browsers expose Clipboard API but deny it. Use the local fallback.
    }
  }
  const area = document.createElement('textarea')
  area.value = text
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  const copied = document.execCommand('copy')
  area.remove()
  if (!copied) throw new Error('copy failed')
}

export async function shareText(title: string, text: string): Promise<'shared' | 'copied'> {
  if (isNativeApp()) {
    await Share.share({ title, text, dialogTitle: title })
    return 'shared'
  }
  if (navigator.share) {
    try {
      await navigator.share({ title, text })
      return 'shared'
    } catch (error) {
      if ((error as Error).name === 'AbortError') throw error
      // A broken WebView share implementation should not block manual copying.
    }
  }
  await copyText(text)
  return 'copied'
}

export async function shareFileWithText(title: string, text: string, blob: Blob, filename: string): Promise<'shared' | 'copied'> {
  if (isNativeApp()) {
    await shareNativeBlob(blob, filename, title, text)
    return 'shared'
  }
  const file = new File([blob], filename, { type: blob.type })
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text, title })
      return 'shared'
    } catch (error) {
      if ((error as Error).name === 'AbortError') throw error
    }
  }
  downloadBlob(blob, filename)
  return shareText(title, text)
}

interface PngOptions {
  width?: number
  height?: number
  pixelRatio?: number
  resetTransform?: boolean
}

async function waitForDocumentImages(element: HTMLElement): Promise<void> {
  const images = Array.from(element.querySelectorAll('img'))
  await Promise.all(images.map(async image => {
    if (!image.complete) {
      await new Promise<void>((resolve, reject) => {
        image.addEventListener('load', () => resolve(), { once: true })
        image.addEventListener('error', () => reject(new Error('document image failed')), { once: true })
      })
    }
    if (!image.naturalWidth) throw new Error('document image is empty')
    if (image.decode) await image.decode()
  }))
}

export async function elementToPng(element: HTMLElement, options: PngOptions = {}): Promise<Blob> {
  await waitForDocumentImages(element)
  const { toPng } = await import('html-to-image')
  const dataUrl = await toPng(element, {
    width: options.width,
    height: options.height,
    pixelRatio: options.pixelRatio ?? 2,
    // Query suffixes break blob: URLs used by locally stored portrait photos.
    cacheBust: false,
    backgroundColor: getComputedStyle(element).backgroundColor,
    style: options.resetTransform ? { transform: 'none', transformOrigin: 'top left' } : undefined,
  })
  const response = await fetch(dataUrl)
  return response.blob()
}

export async function shareElementImage(element: HTMLElement, filename: string): Promise<ExportResult> {
  const blob = await elementToPng(element)
  if (isNativeApp()) {
    await shareNativeBlob(blob, filename, 'Схема домашнего ухода')
    return 'shared'
  }
  const file = new File([blob], filename, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    try {
      await navigator.share({ files: [file], title: 'Схема домашнего ухода' })
      return 'shared'
    } catch (error) {
      if ((error as Error).name === 'AbortError') throw error
      // Fall through to a file download if the embedded share sheet fails.
    }
  }
  downloadBlob(blob, filename)
  return 'downloaded'
}

/** Render complete A4 sheets instead of slicing one long DOM snapshot through lines. */
export async function downloadPagedPdf(elements: HTMLElement[], filename: string): Promise<ExportResult> {
  if (!elements.length) throw new Error('Нет страниц для PDF')
  const { jsPDF } = await import('jspdf')
  const width = 794
  const height = 1123
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [width, height], compress: true })
  pdf.setProperties({ title: 'Персональная схема домашнего ухода', subject: 'Рекомендации специалиста' })
  for (let index = 0; index < elements.length; index += 1) {
    const blob = await elementToPng(elements[index], { width, height, pixelRatio: 2 })
    const dataUrl = await blobToDataUrl(blob)
    if (index > 0) pdf.addPage([width, height], 'portrait')
    pdf.addImage(dataUrl, 'PNG', 0, 0, width, height, undefined, 'FAST')
  }
  return exportBlob(pdf.output('blob'), filename, 'Персональная схема домашнего ухода — PDF')
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
