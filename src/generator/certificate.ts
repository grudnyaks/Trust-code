import { PDFDocument, degrees, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import QRCode from 'qrcode'
import type { LicensePayload } from '../access/license'
import golosFontUrl from './fonts/GolosText-Regular.ttf?url'
import cormorantFontUrl from './fonts/CormorantGaramond-Medium.ttf?url'

const PAGE_WIDTH = 841.89
const PAGE_HEIGHT = 595.28
const INK = rgb(.105,.098,.078)
const MUTED = rgb(.32,.30,.26)
const GOLD = rgb(.55,.44,.26)
const PAPER = rgb(.965,.949,.914)

function centered(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color = INK) {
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

export async function createCertificatePdf({ payload, code, trainer, test }: { payload: LicensePayload; code: string; trainer: string; test: boolean }): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  pdf.setTitle(`Сертификат ${payload.c} — ${payload.n}`)
  pdf.setAuthor('Код доверия')
  pdf.setSubject('Подтверждение прохождения семинара для косметологов')
  pdf.setKeywords(['Код доверия','семинар','косметологи','сертификат'])
  pdf.setCreator('Отдельный генератор «Кода доверия»')
  pdf.setProducer('Код доверия')

  const [golosBytes, cormorantBytes, emblemBytes] = await Promise.all([
    bytes(golosFontUrl), bytes(cormorantFontUrl), bytes(`${import.meta.env.BASE_URL}icons/emblem.png`),
  ])
  const [golos, cormorant, emblem] = await Promise.all([
    pdf.embedFont(golosBytes, { subset: true }),
    pdf.embedFont(cormorantBytes, { subset: false }),
    pdf.embedPng(emblemBytes),
  ])
  const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT, color: PAPER })
  page.drawRectangle({ x: 20, y: 20, width: PAGE_WIDTH - 40, height: PAGE_HEIGHT - 40, borderColor: GOLD, borderWidth: 1.2 })
  page.drawRectangle({ x: 27, y: 27, width: PAGE_WIDTH - 54, height: PAGE_HEIGHT - 54, borderColor: GOLD, borderWidth: .35, borderOpacity: .65 })

  if (test) {
    page.drawText('ТЕСТ', { x: 178, y: 178, size: 116, font: golos, color: GOLD, opacity: .07, rotate: degrees(36) })
    centered(page, 'ТЕСТОВЫЙ ОБРАЗЕЦ · НЕ ВЫДАВАТЬ УЧАСТНИКУ', 548, golos, 9, GOLD)
  } else {
    centered(page, 'КОД ДОВЕРИЯ · УЧЕБНЫЙ ЦЕНТР', 548, golos, 9, GOLD)
  }

  page.drawImage(emblem, { x: PAGE_WIDTH / 2 - 76, y: 366, width: 152, height: 152 })
  centered(page, 'СЕРТИФИКАТ', 323, golos, 27, INK)
  centered(page, 'О ПРОХОЖДЕНИИ СЕМИНАРА', 299, golos, 10, GOLD)
  page.drawLine({ start: { x: 367, y: 283 }, end: { x: 475, y: 283 }, thickness: .7, color: GOLD })

  const nameSize = fittedSize(payload.n, cormorant, 39, 680, 23)
  centered(page, payload.n, 229, cormorant, nameSize, INK)
  centered(page, 'успешно завершил(а) обучение по программе авторского семинара', 205, golos, 11, MUTED)

  const seminar = '«Код доверия: консультационное мастерство и этичные рекомендации домашнего ухода»'
  const lines = wrapped(seminar, cormorant, 21, 690)
  lines.slice(0, 3).forEach((line, index) => centered(page, line, 166 - index * 24, cormorant, 21, INK))

  const detailsY = 100
  page.drawLine({ start: { x: 56, y: detailsY + 30 }, end: { x: 280, y: detailsY + 30 }, thickness: .5, color: GOLD })
  page.drawText(trainer, { x: 56, y: detailsY + 10, size: 11, font: golos, color: INK })
  page.drawText('Тренер-эксперт / руководитель учебного центра', { x: 56, y: detailsY - 5, size: 8, font: golos, color: MUTED })
  page.drawText(localDate(payload.d), { x: 319, y: detailsY + 10, size: 11, font: golos, color: INK })
  page.drawText(`Дата выдачи · ${payload.c}`, { x: 319, y: detailsY - 5, size: 8, font: golos, color: MUTED })

  const qrData = await QRCode.toDataURL(code, { errorCorrectionLevel: 'M', margin: 0, width: 320, color: { dark: '#1b1915', light: '#f6f2e9' } })
  const qr = await pdf.embedPng(qrData)
  page.drawImage(qr, { x: 715, y: 51, width: 69, height: 69 })
  page.drawText('ЛИЧНЫЙ КЛЮЧ', { x: 714, y: 39, size: 6.5, font: golos, color: GOLD })

  centered(page, 'Сертификат подтверждает прохождение семинара и не является документом о профессиональной квалификации.', 49, golos, 7.4, MUTED)
  centered(page, 'Доступ к приложению персональный. QR-код содержит тот же подписанный ключ, что выдан участнику текстом.', 36, golos, 7, MUTED)

  return pdf.save()
}
