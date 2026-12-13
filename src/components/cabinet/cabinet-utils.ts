import { exportBlob, type ExportResult } from '../../platform'
import type { AppState, CarePlan, CarePlanItem, Contact, Product, Profile } from '../../types'

export function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0, 0)
}

export function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function todayIso(): string {
  return isoDate(new Date())
}

export function addDays(value: string, days: number): string {
  const date = parseDate(value)
  date.setDate(date.getDate() + Math.round(days))
  return isoDate(date)
}

export function diffDays(from: string, to: string): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86400000)
}

export function formatDay(value: string, withYear = false): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric', month: 'long', ...(withYear ? { year: 'numeric' } : {}),
  }).format(parseDate(value))
}

export function monthTitle(value: string): string {
  const title = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(parseDate(value))
  return title.replace(' г.', '').replace(/^./, letter => letter.toUpperCase())
}

export function plural(value: number, one: string, few: string, many: string): string {
  const mod100 = Math.abs(value) % 100
  const mod10 = mod100 % 10
  if (mod100 >= 11 && mod100 <= 19) return many
  if (mod10 === 1) return one
  if (mod10 >= 2 && mod10 <= 4) return few
  return many
}

export function volumeValue(product: Product): number | null {
  const match = product.volume.replace(',', '.').match(/\d+(?:\.\d+)?/)
  if (!match) return null
  const value = Number(match[0])
  return Number.isFinite(value) && value > 0 ? value : null
}

export interface SupplyCalculation {
  plan: CarePlan
  item: CarePlanItem
  product: Product
  days: number
  end: string
  remind: string
  left: number
  used: number
  due: boolean
}

export function calculateSupply(
  plan: CarePlan,
  item: CarePlanItem,
  product: Product,
  today = todayIso(),
): SupplyCalculation | null {
  const volume = volumeValue(product)
  const dailyUse = item.dailyUse || 0
  if (!volume || !dailyUse || plan.status === 'completed') return null
  const start = item.supplyStart || plan.createdAt.slice(0, 10)
  const days = Math.max(1, Math.round(volume / dailyUse))
  const end = addDays(start, days)
  const lead = Math.min(7, Math.max(1, Math.round(days * 0.2)))
  const remind = addDays(end, -lead)
  const left = diffDays(today, end)
  const used = Math.min(1, Math.max(0, diffDays(start, today) / days))
  const snoozed = Boolean(item.snoozedUntil && item.snoozedUntil > today)
  return { plan, item, product, days, end, remind, left, used, due: today >= remind && !snoozed }
}

export function activeSupplies(state: AppState, today = todayIso()): SupplyCalculation[] {
  return state.plans.flatMap(plan => plan.items.flatMap(item => {
    const product = state.products.find(entry => entry.id === item.productId)
    if (!product) return []
    const calculation = calculateSupply(plan, item, product, today)
    return calculation ? [calculation] : []
  })).sort((a, b) => a.end.localeCompare(b.end))
}

export function dueSupplies(state: AppState): SupplyCalculation[] {
  return activeSupplies(state).filter(item => item.due)
}

export function monthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function monthStats(state: AppState, key = monthKey()) {
  const contacts = state.contacts.filter(contact => contact.status === 'done' && (contact.completedAt || contact.createdAt).slice(0, 7) === key)
  const visits = state.visits.filter(visit => visit.date.slice(0, 7) === key)
  const newClients = state.clients.filter(client => client.createdAt.slice(0, 7) === key)
  const repeats = state.plans.reduce((total, plan) => total + plan.items.filter(item => item.lastRepeatAt?.slice(0, 7) === key).length, 0)
  return { visits: visits.length, newClients: newClients.length, contacts: contacts.length, repeats }
}

export function weekTouches(state: AppState, today = todayIso()): number {
  const weekday = (parseDate(today).getDay() + 6) % 7
  const monday = addDays(today, -weekday)
  const visits = state.visits.filter(visit => visit.date >= monday && visit.date <= today).length
  const contacts = state.contacts.filter(contact => {
    if (contact.status !== 'done') return false
    const date = (contact.completedAt || contact.createdAt).slice(0, 10)
    return date >= monday && date <= today
  }).length
  return visits + contacts
}

export function reminderText(alias: string, products: string[], tone: 'soft' | 'use' | 'visit', signature: string): string {
  const hello = `${alias}, здравствуйте!`
  const list = products.length > 1
    ? `${products.slice(0, -1).join(', ')} и ${products.at(-1)}`
    : products[0] || 'средство из вашей схемы'
  const sign = signature.trim() ? `\n\n${signature.trim()}` : ''
  if (tone === 'use') return `${hello} По моим расчётам у вас подходит к концу ${list}. Если планируете продолжить уход без перерыва, могу заранее подготовить для вас следующую упаковку. Написать?${sign}`
  if (tone === 'visit') return `${hello} Напоминаю: скоро закончится ${list}. Заодно предлагаю коротко обсудить ощущения от ухода и при необходимости скорректировать схему. Когда вам удобно связаться?${sign}`
  return `${hello} Как ваша кожа, комфортен ли уход? По моим расчётам скоро закончится ${list}. Если захотите продолжить без перерыва — напишите, я подготовлю для вас новую упаковку.${sign}`
}

export function followupText(alias: string, tone: 'soft' | 'use' | 'visit', signature: string): string {
  const hello = `${alias}, здравствуйте!`
  const sign = signature.trim() ? `\n\n${signature.trim()}` : ''
  if (tone === 'use') return `${hello} Хочу уточнить, всё ли понятно в нашей схеме и комфортен ли уход. Если остались вопросы, напишите — разберём их вместе и при необходимости упростим рекомендации.${sign}`
  if (tone === 'visit') return `${hello} Предлагаю коротко сверить ощущения после нашей консультации и договориться о следующем шаге. Когда вам будет удобно связаться?${sign}`
  return `${hello} Как вы себя чувствуете после нашей консультации? Всё ли спокойно и понятно в рекомендациях? Напишите — мне важно, как вы применяете схему.${sign}`
}

export interface GeoPoint { lat: number; lon: number }

export function parseGeoPoint(value: string): GeoPoint | null {
  const match = value.trim().match(/^(-?\d{1,3}(?:\.\d+)?)\s*[,;]\s*(-?\d{1,3}(?:\.\d+)?)$/)
  if (!match) return null
  const lat = Number(match[1])
  const lon = Number(match[2])
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null
}

export function cabinetAddress(profile: Profile): string {
  return [profile.address.trim(), profile.salon.trim()].filter(Boolean).join(', ')
}

export function cabinetMapUrl(profile: Profile): string {
  const point = parseGeoPoint(profile.map)
  if (point) return `https://yandex.ru/maps/?rtext=~${encodeURIComponent(`${point.lat.toFixed(6)},${point.lon.toFixed(6)}`)}`
  const query = (profile.map.trim() || profile.address.trim()).trim()
  return query ? `https://yandex.ru/maps/?text=${encodeURIComponent(query)}` : ''
}

export function invitationText(contact: Contact, profile: Profile): string {
  const day = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(parseDate(contact.date))
  const lines = [`${contact.alias.trim() || 'Здравствуйте'}, напоминаю о записи: ${day} в ${contact.time} — ${contact.reason.trim()}.`]
  if (contact.remote) {
    lines.push('Формат: дистанционно, без адреса и геометки.')
  } else {
    const address = cabinetAddress(profile)
    const map = cabinetMapUrl(profile)
    if (address) lines.push(`Адрес: ${address}.`)
    if (profile.note.trim()) lines.push(profile.note.trim())
    if (map) lines.push(`${parseGeoPoint(profile.map) ? 'Маршрут' : 'Яндекс Карты'}: ${map}`)
  }
  lines.push(`Если планы изменятся, напишите мне, пожалуйста. ${contact.remote ? 'До связи!' : 'До встречи!'}`)
  const signature = [profile.name.trim(), profile.contact.trim()].filter(Boolean).join(' · ')
  if (signature) lines.push(signature)
  return lines.join('\n\n')
}

function icsEscape(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, match => `\\${match}`)
}

function icsLocalDate(date: Date): string {
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}T${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}00`
}

export function contactIcs(contact: Contact, profile?: Profile, forClient = false): string {
  const time = /^\d{2}:\d{2}$/.test(contact.time) ? contact.time : '10:00'
  const [year, month, day] = contact.date.split('-').map(Number)
  const startDate = new Date(year, (month || 1) - 1, day || 1, Number(time.slice(0, 2)), Number(time.slice(3, 5)), 0, 0)
  const endDate = new Date(startDate.getTime() + 3600000)
  const clientTitle = contact.remote ? 'Дистанционный чек-ап' : contact.kind === 'appointment' || contact.kind === 'visit' ? 'Визит к косметологу' : 'Контакт с косметологом'
  const title = forClient
    ? `${clientTitle}${profile?.salon.trim() ? ` · ${profile.salon.trim()}` : profile?.name.trim() ? ` · ${profile.name.trim()}` : ''}`
    : `${contact.reason}: ${contact.alias}`
  const remote = contact.remote === true
  const address = !remote && profile ? cabinetAddress(profile) : ''
  const map = !remote && profile ? cabinetMapUrl(profile) : ''
  const point = !remote && profile ? parseGeoPoint(profile.map) : null
  const description = forClient
    ? [contact.reason, remote ? 'Формат: дистанционно' : '', !remote && profile?.note.trim() ? `Примечание: ${profile.note.trim()}` : '', profile?.name.trim() ? `Косметолог: ${profile.name.trim()}` : '', profile?.contact.trim() ? `Контакт: ${profile.contact.trim()}` : '', map ? `${point ? 'Маршрут' : 'Яндекс Карты'}: ${map}` : ''].filter(Boolean).join('\n')
    : [contact.channel, remote ? 'Формат: дистанционно' : '', map ? `${point ? 'Маршрут' : 'Яндекс Карты'}: ${map}` : '', 'Данные из приложения «Код доверия»'].filter(Boolean).join('\n')
  const alarm = (trigger: string, text: string) => [
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(text)}`, `TRIGGER:${trigger}`, 'END:VALARM',
  ].join('\r\n')
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:${forClient ? '-//Specialist//Calendar//RU' : '-//Trust Code//RU'}`, 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:${forClient ? 'invite-' : ''}${contact.id}@${forClient ? 'specialist-calendar' : 'trust-code'}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
    `DTSTART:${icsLocalDate(startDate)}`, `DTEND:${icsLocalDate(endDate)}`,
    address ? `LOCATION:${icsEscape(address)}` : '',
    `SUMMARY:${icsEscape(title)}`, `DESCRIPTION:${icsEscape(description)}`,
    map ? `URL;VALUE=URI:${icsEscape(map)}` : '',
    point ? `GEO:${point.lat.toFixed(6)};${point.lon.toFixed(6)}` : '',
    alarm('-P1D', `Завтра: ${title}`), alarm('-PT2H', `Через 2 часа: ${title}`),
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n') + '\r\n'
}

export function contactsIcs(contacts: Contact[], profile?: Profile): string {
  const events = contacts.flatMap(contact => {
    const match = contactIcs(contact, profile).match(/BEGIN:VEVENT\r\n([\s\S]*?)\r\nEND:VEVENT/)
    return match ? [`BEGIN:VEVENT\r\n${match[1]}\r\nEND:VEVENT`] : []
  })
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Trust Code//RU', 'CALSCALE:GREGORIAN',
    ...events, 'END:VCALENDAR', '',
  ].join('\r\n')
}

export function downloadContactIcs(contact: Contact, profile?: Profile): Promise<ExportResult> {
  return exportBlob(new Blob([contactIcs(contact, profile)], { type: 'text/calendar;charset=utf-8' }), `Код доверия — ${contact.date}.ics`, 'Событие календаря')
}

export function downloadContactsIcs(contacts: Contact[], filename: string, profile?: Profile): Promise<ExportResult> {
  return exportBlob(new Blob([contactsIcs(contacts, profile)], { type: 'text/calendar;charset=utf-8' }), filename, 'Календарь «Кода доверия»')
}

export function downloadInvitationIcs(contact: Contact, profile: Profile): Promise<ExportResult> {
  return exportBlob(new Blob([contactIcs(contact, profile, true)], { type: 'text/calendar;charset=utf-8' }), `Приглашение — ${contact.date}.ics`, 'Приглашение в календарь')
}
