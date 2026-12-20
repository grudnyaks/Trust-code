import { useState, type ChangeEvent, type FormEvent } from 'react'
import { CheckCircle2, Copy, Download, FileKey2, FileText, KeyRound, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react'
import { BrandMark } from '../components/brand/BrandMark'
import { issueLicense, LICENSE_PUBLIC_KEY_HEX, publicKeyFromSecret, type LicensePayload } from '../access/license'
import { createCertificatePdf, type CertificateStyle } from './certificate'
import { TrainerMethodology } from './TrainerMethodology'

const TRAINER_NAME = 'Сергей Грудняк'

interface IssuedResult {
  code: string
  payload: LicensePayload
  pdf: Uint8Array
  test: boolean
  style: CertificateStyle
}

function today(): string { return new Date().toISOString().slice(0, 10) }
function fileName(value: string): string { return value.replace(/[\\/:*?"<>|]/g, '_').slice(0, 90) }
function localDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))
}
function saveBlob(data: BlobPart, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
}

function recipientMessage(result: IssuedResult): string {
  const expiry = result.payload.e ? `\nСрок доступа: до ${localDate(result.payload.e)}.` : ''
  const testWarning = result.test ? 'ТЕСТОВОЕ СООБЩЕНИЕ — НЕ ОТПРАВЛЯТЬ УЧАСТНИКУ\n\n' : ''
  return `${testWarning}Здравствуйте, ${result.payload.n}!

Вы завершили авторский семинар «Код доверия: консультационное мастерство и этичные рекомендации домашнего ухода». Именной сертификат приложен к сообщению.

Номер сертификата: ${result.payload.c}
Дата выдачи: ${localDate(result.payload.d)}${expiry}

Как активировать приложение:
1. Откройте «Код доверия» на своём устройстве.
2. На экране активации вставьте персональный ключ целиком — от TC1. до последнего символа, без пробелов и сокращений.
3. Подтвердите активацию. Учебные материалы откроются на этом устройстве.

Ваш персональный ключ:
${result.code}

Ключ предназначен лично вам. Пожалуйста, не публикуйте его и не пересылайте другим.

С уважением,
${TRAINER_NAME}
Тренер-эксперт, руководитель учебного центра`
}

export function GeneratorApp() {
  const [secret, setSecret] = useState('')
  const [publicKey, setPublicKey] = useState('')
  const [name, setName] = useState('')
  const [issuedAt, setIssuedAt] = useState(today)
  const [expiresAt, setExpiresAt] = useState('')
  const [test, setTest] = useState(false)
  const [style, setStyle] = useState<CertificateStyle>('light')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<IssuedResult>()
  const [copied, setCopied] = useState(false)

  async function loadSecret(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    try {
      const text = await file.text()
      const match = text.match(/SECRET_KEY_HEX=([0-9a-f]{64})/i)
      if (!match) throw new Error('В файле не найден SECRET_KEY_HEX. Выберите именно закрытый ключ генератора, не ключ участника.')
      const derived = await publicKeyFromSecret(match[1])
      if (derived !== LICENSE_PUBLIC_KEY_HEX) throw new Error('Открытый ключ не совпадает с приложением. Этот файл относится к другому генератору.')
      setSecret(match[1])
      setPublicKey(derived)
      setResult(undefined)
    } catch (reason) {
      setSecret('')
      setPublicKey('')
      setError(reason instanceof Error ? reason.message : 'Не удалось прочитать закрытый ключ')
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!secret) { setError('Сначала загрузите закрытый ключ генератора'); return }
    setBusy(true)
    setError('')
    setCopied(false)
    try {
      const issued = await issueLicense(secret, { name, issuedAt, expiresAt: expiresAt || undefined })
      const pdf = await createCertificatePdf({ payload: issued.payload, trainer: TRAINER_NAME, test, style })
      setResult({ ...issued, pdf, test, style })
      saveBlob(Uint8Array.from(pdf).buffer, 'application/pdf', `Сертификат — ${fileName(issued.payload.n)}.pdf`)
    } catch (reason) {
      setResult(undefined)
      setError(reason instanceof Error ? reason.message : 'Не удалось выпустить сертификат')
    } finally { setBusy(false) }
  }

  function downloadMessage() {
    if (!result) return
    saveBlob(recipientMessage(result), 'text/plain;charset=utf-8', `Сообщение участнику — ${fileName(result.payload.n)}.txt`)
  }

  async function copyMessage() {
    if (!result) return
    const message = recipientMessage(result)
    try {
      await navigator.clipboard.writeText(message)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = message
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.append(textarea)
      textarea.select()
      const copiedWithFallback = document.execCommand('copy')
      textarea.remove()
      if (!copiedWithFallback) {
        setError('Не удалось скопировать автоматически. Выделите всё сообщение в поле выше и скопируйте вручную.')
        return
      }
    }
    setError('')
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return <main className="generator-page"><div className="generator-shell">
    <header className="generator-header"><div className="generator-brand"><BrandMark size={47} /><span><strong>Код доверия</strong><small>Генератор доступа и сертификатов</small></span></div><span className="generator-private-badge"><LockKeyhole size={14} /> Только для тренера</span></header>
    <div className="generator-grid">
      <section className="generator-intro"><span className="eyebrow">Семинар → сертификат → приложение</span><h1>Личный доступ.<br />Достойный документ.</h1><p>Один участник — один именной PDF с вашей подписью и одно готовое личное сообщение с ключом. В самом сертификате ключа и QR-кода нет.</p><div className="generator-security">
        <article><FileKey2 size={21} /><div><strong>Закрытый ключ остаётся у вас</strong><p>Он загружается только в память этой страницы. В localStorage, PDF и приложение он не записывается.</p></div></article>
        <article><ShieldCheck size={21} /><div><strong>Подделка не пройдёт проверку</strong><p>Приложение проверяет цифровую подпись, владельца, номер документа и необязательный срок действия.</p></div></article>
        <article><UserRound size={21} /><div><strong>Сертификат только после семинара</strong><p>Для технической проверки включите тестовый режим: на PDF и в сообщении появится заметная маркировка.</p></div></article>
      </div></section>
      <div className="generator-workspace">
        <section className="generator-panel"><h2>1. Ключ генератора</h2><p>Выберите файл «Код доверия — закрытый ключ генератора.txt». После закрытия страницы его нужно выбрать заново.</p>
          {!publicKey ? <label className="secret-loader"><KeyRound size={25} /><strong>Загрузить закрытый ключ</strong><small>Файл не отправляется на сервер и не сохраняется в браузере</small><input type="file" accept=".txt,text/plain" onChange={loadSecret} /></label> : <div className="secret-loaded"><CheckCircle2 size={21} /><div><strong>Ключ проверен и готов к подписи</strong><small>SHA-отпечаток формата: {publicKey.slice(0, 12)}…{publicKey.slice(-8)}</small></div></div>}
        </section>
        <form className="generator-panel generator-form" onSubmit={submit}><h2>2. Участник семинара</h2>
          <label>Фамилия и имя для сертификата<input value={name} onChange={event => setName(event.target.value)} placeholder="Например: Анна Смирнова" minLength={2} maxLength={120} required /></label>
          <label>Тренер<input value={TRAINER_NAME} readOnly aria-readonly="true" /></label>
          <div className="generator-dates"><label>Дата прохождения<input type="date" value={issuedAt} onChange={event => setIssuedAt(event.target.value)} required /></label><label>Доступ до (необязательно)<input type="date" value={expiresAt} min={issuedAt} onChange={event => setExpiresAt(event.target.value)} /></label></div>
          <fieldset className="certificate-style"><legend>Стиль сертификата</legend><div className="certificate-style-options">
            <label className={`certificate-style-option ${style === 'light' ? 'selected' : ''}`}><input type="radio" name="certificate-style" value="light" checked={style === 'light'} onChange={() => setStyle('light')} /><span className="certificate-style-preview light" aria-hidden="true"><i /><b>С</b><i /></span><span><strong>Светлый</strong><small>Тёмная подпись</small></span></label>
            <label className={`certificate-style-option ${style === 'dark' ? 'selected' : ''}`}><input type="radio" name="certificate-style" value="dark" checked={style === 'dark'} onChange={() => setStyle('dark')} /><span className="certificate-style-preview dark" aria-hidden="true"><i /><b>С</b><i /></span><span><strong>Тёмный</strong><small>Светлая подпись</small></span></label>
          </div></fieldset>
          <label className="generator-test"><input type="checkbox" checked={test} onChange={event => setTest(event.target.checked)} /><span>Тестовый образец с крупной пометкой на PDF</span></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button generator-submit" disabled={busy || !secret}><FileText size={18} /> {busy ? 'Подписываем и собираем PDF…' : 'Выпустить PDF и сообщение'}</button>
        </form>
        {result && <section className="generator-panel generator-result" aria-live="polite"><span className="eyebrow">Готово</span><h2>{result.payload.n}</h2><p className="generator-result-id">{result.payload.c} · {result.style === 'dark' ? 'тёмный сертификат' : 'светлый сертификат'}{result.test ? ' · ТЕСТОВЫЙ ОБРАЗЕЦ' : ''}</p><label className="generator-message-label">Готовое сообщение участнику<textarea className="generator-message" readOnly value={recipientMessage(result)} aria-label="Готовое сообщение участнику с полным ключом" onFocus={event => event.target.select()} /></label><div className="generator-actions"><button className="primary-button" onClick={() => saveBlob(Uint8Array.from(result.pdf).buffer, 'application/pdf', `Сертификат — ${fileName(result.payload.n)}.pdf`)}><Download size={17} /> Скачать PDF ещё раз</button><button className="outline-button" onClick={downloadMessage}><Download size={17} /> Скачать сообщение .txt</button><button className="outline-button" onClick={() => void copyMessage()}><Copy size={17} /> {copied ? 'Сообщение скопировано' : 'Копировать сообщение'}</button></div><p className="generator-note">PDF скачан автоматически. Отправьте его вместе с этим сообщением лично участнику. Сообщение содержит полный ключ — не публикуйте его в общих чатах и не включайте в скриншоты.</p></section>}
      </div>
    </div>
    <TrainerMethodology />
    <footer className="generator-footer">Сертификат подтверждает прохождение авторского семинара, но не профессиональную квалификацию. Офлайн-подпись защищает от подделки и общего мастер-пароля, однако не может технически погасить ключ на первом устройстве и запретить его передачу. Для одноразовой серверной активации и отзыва уже выданных ключей потребуется отдельный онлайн-сервис.</footer>
  </div></main>
}
