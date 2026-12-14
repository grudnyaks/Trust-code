import { PDFDocument, degrees, rgb, type Color, type PDFFont, type PDFPage } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import type { LicensePayload } from '../access/license'
import golosFontUrl from './fonts/GolosText-Regular.ttf?url'
import cormorantFontUrl from './fonts/CormorantGaramond-Medium.ttf?url'
import signatureDarkInkUrl from './assets/signature-dark-ink.png?url'
import signatureLightInkUrl from './assets/signature-light-ink.png?url'
import emblemUrl from '../../public/icons/emblem.png?url'

const PAGE_WIDTH = 841.89
const PAGE_HEIGHT = 595.28

export type CertificateStyle = 'light' | 'dark'

const THEMES: Record<CertificateStyle, { paper: Color; ink: Color; muted: Color; gold: Color }> = {
  light: {
    paper: rgb(.965, .949, .914),
    ink: rgb(.105, .098, .078),
    muted: rgb(.32, .30, .26),
    gold: rgb(.55, .44, .26),
  },
  dark: {
    paper: rgb(.082, .071, .055),
    ink: rgb(.957, .918, .847),
    muted: rgb(.761, .718, .643),
    gold: rgb(.725, .592, .373),
  },
}

function centered(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color: Color) {
  const width = font.widthOfTextAtSize(text, size)
  page.drawText(text, { x: (PAGE_WIDTH - width) / 2, y, font, size, color })
}

function fittedSize(text: string, font: PDFFont, preferred: number, maxWidth: number, minimum: number): number {
  let size = preferred
  while (size > minimum && font.widthOfTextAtSize(text, size) > maxWidth) size -= 1
  return size
}

function wrapped(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word
    if (line && font.widthOfTextAtSize(candidate, size) > maxWidth) { lines.push(line); line = word }
    else line = candidate
  }
  if (line) lines.push(line)
  return lines
}

function localDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))
}

async function bytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Не удалось загрузить ресурс сертификата: ${response.status}`)
  return new Uint8Array(await response.arrayBuffer())
}

export async function createCertificatePdf({
  payload,
  trainer,
  test,
  style,
}: {
  payload: LicensePayload
  trainer: string
  test: boolean
  style: CertificateStyle
}): Promise<Uint8Array> {
  const palette = THEMES[style]
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  pdf.setTitle(`Сертификат ${payload.c} — ${payload.n}`)
  pdf.setAuthor('Код доверия')
  pdf.setSubject('Подтверждение прохождения семинара для косметологов')
  pdf.setKeywords(['Код доверия', 'семинар', 'косметологи', 'сертификат'])
  pdf.setCreator('Отдельный генератор «Кода доверия»')
  pdf.setProducer('Код доверия')

  const signatureUrl = style === 'dark' ? signatureLightInkUrl : signatureDarkInkUrl
  const [golosBytes, cormorantBytes, emblemBytes, signatureBytes] = await Promise.all([
    bytes(golosFontUrl),
    bytes(cormorantFontUrl),
    bytes(emblemUrl),
    bytes(signatureUrl),
  ])
  const [golos, cormorant, emblem, signature] = await Promise.all([
    pdf.embedFont(golosBytes, { subset: true }),
    pdf.embedFont(cormorantBytes, { subset: false }),
    pdf.embedPng(emblemBytes),
    pdf.embedPng(signatureBytes),
  ])
  const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT, color: palette.paper })
  page.drawRectangle({ x: 20, y: 20, width: PAGE_WIDTH - 40, height: PAGE_HEIGHT - 40, borderColor: palette.gold, borderWidth: 1.2 })
  page.drawRectangle({ x: 27, y: 27, width: PAGE_WIDTH - 54, height: PAGE_HEIGHT - 54, borderColor: palette.gold, borderWidth: .35, borderOpacity: .65 })

  if (test) {
    page.drawText('ТЕСТ', { x: 178, y: 178, size: 116, font: golos, color: palette.gold, opacity: .07, rotate: degrees(36) })
    centered(page, 'ТЕСТОВЫЙ ОБРАЗЕЦ · НЕ ВЫДАВАТЬ УЧАСТНИКУ', 548, golos, 9, palette.gold)
  } else {
    centered(page, 'КОД ДОВЕРИЯ · УЧЕБНЫЙ ЦЕНТР', 548, golos, 9, palette.gold)
  }

  page.drawImage(emblem, { x: PAGE_WIDTH / 2 - 76, y: 366, width: 152, height: 152 })
  centered(page, 'СЕРТИФИКАТ', 323, golos, 27, palette.ink)
  centered(page, 'О ПРОХОЖДЕНИИ СЕМИНАРА', 299, golos, 10, palette.gold)
  page.drawLine({ start: { x: 367, y: 283 }, end: { x: 475, y: 283 }, thickness: .7, color: palette.gold })

  const nameSize = fittedSize(payload.n, cormorant, 39, 680, 23)
  centered(page, payload.n, 229, cormorant, nameSize, palette.ink)
  centered(page, 'успешно завершил(а) обучение по программе авторского семинара', 205, golos, 11, palette.muted)

  const seminar = '«Код доверия: консультационное мастерство и этичные рекомендации домашнего ухода»'
  const lines = wrapped(seminar, cormorant, 21, 690)
  lines.slice(0, 3).forEach((line, index) => centered(page, line, 178 - index * 24, cormorant, 21, palette.ink))

  // Прозрачное поле вокруг подписи сохраняет все завитки; цвет чернил зависит от темы.
  page.drawImage(signature, { x: 54, y: 51, width: 100, height: 87 })
  page.drawLine({ start: { x: 190, y: 132 }, end: { x: 455, y: 132 }, thickness: .45, color: palette.gold })
  page.drawLine({ start: { x: 520, y: 132 }, end: { x: 785, y: 132 }, thickness: .45, color: palette.gold })
  page.drawText('ПОДПИСЬ ТРЕНЕРА', { x: 190, y: 119, size: 6.8, font: golos, color: palette.gold })
  page.drawText(trainer, { x: 190, y: 99, size: 13, font: golos, color: palette.ink })
  page.drawText('Тренер-эксперт · руководитель учебного центра', { x: 190, y: 83, size: 8, font: golos, color: palette.muted })
  page.drawText('ДАТА И НОМЕР', { x: 520, y: 119, size: 6.8, font: golos, color: palette.gold })
  page.drawText(localDate(payload.d), { x: 520, y: 99, size: 11, font: golos, color: palette.ink })
  page.drawText(payload.c, { x: 520, y: 83, size: 8, font: golos, color: palette.muted })

  centered(page, 'Сертификат подтверждает прохождение семинара и не является документом о профессиональной квалификации.', 49, golos, 7.4, palette.muted)
  centered(page, 'Персональный ключ доступа выдаётся участнику отдельным сообщением и в сертификат не включён.', 36, golos, 7, palette.muted)

  return pdf.save()
}
