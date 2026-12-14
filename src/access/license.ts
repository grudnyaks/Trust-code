import { getPublicKeyAsync, signAsync, verifyAsync } from '@noble/ed25519'

export const LICENSE_STORAGE_KEY = 'trust-code-license-v1'
export const LICENSE_PUBLIC_KEY_HEX = '4a3c0151fa140c5da8134a4b9ba4ca268f6b1060da920a5ee6651db9f1bd44a9'

export interface LicensePayload {
  v: 1
  /** Отображаемое имя владельца доступа. */
  n: string
  /** Номер сертификата или служебного доступа. */
  c: string
  /** Идентификатор семинара; owner используется только для доступа владельца. */
  s: string
  /** Дата выдачи YYYY-MM-DD. */
  d: string
  /** Необязательная дата окончания доступа YYYY-MM-DD. */
  e?: string
}

export interface IssueLicenseInput {
  name: string
  certificateId?: string
  seminar?: string
  issuedAt: string
  expiresAt?: string
}

const encoder = new TextEncoder()
const decoder = new TextDecoder()

function bytesToHex(bytes: Uint8Array): string {
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')
}

function hexToBytes(value: string): Uint8Array {
  if (!/^[0-9a-f]+$/i.test(value) || value.length % 2 !== 0) throw new Error('Некорректный шестнадцатеричный ключ')
  return Uint8Array.from(value.match(/.{2}/g) ?? [], byte => Number.parseInt(byte, 16))
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Некорректная кодировка ключа')
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=')
  const binary = atob(base64)
  return Uint8Array.from(binary, character => character.charCodeAt(0))
}

function validDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
}

function validatePayload(value: unknown): LicensePayload {
  if (!value || typeof value !== 'object') throw new Error('В ключе отсутствуют данные владельца')
  const payload = value as Partial<LicensePayload>
  if (payload.v !== 1 || typeof payload.n !== 'string' || payload.n.trim().length < 2 || payload.n.length > 120 ||
    typeof payload.c !== 'string' || payload.c.length < 4 || payload.c.length > 80 ||
    typeof payload.s !== 'string' || payload.s.length < 2 || payload.s.length > 100 || !validDate(payload.d) ||
    (payload.e !== undefined && !validDate(payload.e))) {
    throw new Error('Данные ключа имеют неверный формат')
  }
  const today = new Date().toISOString().slice(0, 10)
  if (payload.e && payload.e < today) throw new Error(`Срок этого ключа истёк ${payload.e.split('-').reverse().join('.')}`)
  return payload as LicensePayload
}

function certificateId(date: string): string {
  const random = crypto.getRandomValues(new Uint8Array(4))
  return `КД-${date.slice(0, 4)}-${bytesToHex(random).toUpperCase()}`
}

export async function publicKeyFromSecret(secretHex: string): Promise<string> {
  const secret = hexToBytes(secretHex)
  if (secret.length !== 32) throw new Error('Закрытый ключ должен содержать 32 байта')
  return bytesToHex(await getPublicKeyAsync(secret))
}

export async function issueLicense(secretHex: string, input: IssueLicenseInput): Promise<{ code: string; payload: LicensePayload }> {
  const name = input.name.trim().replace(/\s+/g, ' ')
  if (name.length < 2 || name.length > 120) throw new Error('Укажите имя участника длиной от 2 до 120 символов')
  if (!validDate(input.issuedAt)) throw new Error('Укажите корректную дату выдачи')
  if (input.expiresAt && (!validDate(input.expiresAt) || input.expiresAt < input.issuedAt)) throw new Error('Дата окончания должна быть не раньше даты выдачи')
  if (await publicKeyFromSecret(secretHex) !== LICENSE_PUBLIC_KEY_HEX) throw new Error('Этот закрытый ключ принадлежит другому генератору')

  const payload: LicensePayload = {
    v: 1,
    n: name,
    c: input.certificateId?.trim() || certificateId(input.issuedAt),
    s: input.seminar?.trim() || 'trust-code-seminar-1',
    d: input.issuedAt,
    ...(input.expiresAt ? { e: input.expiresAt } : {}),
  }
  const message = encoder.encode(JSON.stringify(payload))
  const signature = await signAsync(message, hexToBytes(secretHex))
  return { code: `TC1.${toBase64Url(message)}.${toBase64Url(signature)}`, payload }
}

export async function verifyLicenseCode(rawCode: string): Promise<LicensePayload> {
  const code = rawCode.trim().replace(/\s+/g, '')
  if (code.length < 80 || code.length > 4096) throw new Error('Вставьте индивидуальный ключ целиком')
  const parts = code.split('.')
  if (parts.length !== 3 || parts[0] !== 'TC1') throw new Error('Это не ключ «Кода доверия» текущего формата')
  try {
    const message = fromBase64Url(parts[1])
    const signature = fromBase64Url(parts[2])
    const payload = validatePayload(JSON.parse(decoder.decode(message)))
    const valid = await verifyAsync(signature, message, hexToBytes(LICENSE_PUBLIC_KEY_HEX))
    if (!valid) throw new Error('Подпись ключа не подтверждена')
    return payload
  } catch (error) {
    if (error instanceof Error && (error.message.startsWith('Срок') || error.message === 'Подпись ключа не подтверждена')) throw error
    if (error instanceof Error && error.message === 'Данные ключа имеют неверный формат') throw error
    throw new Error('Ключ повреждён или не был выпущен генератором «Кода доверия»')
  }
}
