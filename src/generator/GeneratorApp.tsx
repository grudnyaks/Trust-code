import { useState, type ChangeEvent, type FormEvent } from 'react'
import { CheckCircle2, Copy, Download, FileKey2, FileText, KeyRound, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react'
import { BrandMark } from '../components/brand/BrandMark'
import { issueLicense, LICENSE_PUBLIC_KEY_HEX, publicKeyFromSecret, type LicensePayload } from '../access/license'
import { createCertificatePdf } from './certificate'

interface IssuedResult {
  code: string
  payload: LicensePayload
  pdf: Uint8Array
  test: boolean
}

function today(): string { return new Date().toISOString().slice(0, 10) }
function fileName(value: string): string { return value.replace(/[\\/:*?"<>|]/g, '_').slice(0, 90) }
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

export function GeneratorApp() {
  const [secret, setSecret] = useState('')
  const [publicKey, setPublicKey] = useState('')
  const [name, setName] = useState('')
  const [trainer, setTrainer] = useState('Руководитель учебного центра')
  const [issuedAt, setIssuedAt] = useState(today)
  const [expiresAt, setExpiresAt] = useState('')
  const [test, setTest] = useState(false)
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
      const pdf = await createCertificatePdf({ payload: issued.payload, code: issued.code, trainer: trainer.trim(), test })
      setResult({ ...issued, pdf, test })
      saveBlob(Uint8Array.from(pdf).buffer, 'application/pdf', `Сертификат — ${fileName(issued.payload.n)}.pdf`)
    } catch (reason) {
      setResult(undefined)
      setError(reason instanceof Error ? reason.message : 'Не удалось выпустить сертификат')
    } finally { setBusy(false) }
  }

  function downloadCode() {
    if (!result) return
    const text = `КОД ДОВЕРИЯ — ИНДИВИДУАЛЬНЫЙ ДОСТУП\n\nВладелец: ${result.payload.n}\nСертификат: ${result.payload.c}\nДата выдачи: ${result.payload.d}${result.payload.e ? `\nДействует до: ${result.payload.e}` : ''}${result.test ? '\n\nТЕСТОВЫЙ КЛЮЧ — НЕ ДЛЯ УЧАСТНИКА' : ''}\n\nВставьте строку ниже в приложение целиком:\n\n${result.code}\n`
    saveBlob(text, 'text/plain;charset=utf-8', `Ключ доступа — ${fileName(result.payload.n)}.txt`)
  }

  async function copyCode() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.code)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = result.code
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.append(textarea)
      textarea.select()
      const copiedWithFallback = document.execCommand('copy')
      textarea.remove()
      if (!copiedWithFallback) {
        setError('Не удалось скопировать автоматически. Выделите ключ в поле выше и скопируйте вручную.')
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
      <section className="generator-intro"><span className="eyebrow">Семинар → сертификат → приложение</span><h1>Личный доступ.<br />Достойный документ.</h1><p>Один участник — один именной PDF и один подписанный ключ. Секрет подписи не входит в учебное приложение и не передаётся вместе с сертификатом.</p><div className="generator-security">
        <article><FileKey2 size={21} /><div><strong>Закрытый ключ остаётся у вас</strong><p>Он загружается только в память этой страницы. В localStorage, PDF и приложение он не записывается.</p></div></article>
        <article><ShieldCheck size={21} /><div><strong>Подделка не пройдёт проверку</strong><p>Приложение проверяет цифровую подпись, владельца, номер документа и необязательный срок действия.</p></div></article>
        <article><UserRound size={21} /><div><strong>Сертификат только после семинара</strong><p>Для технической проверки включите тестовый режим: на PDF появится заметная маркировка.</p></div></article>
      </div></section>
      <div className="generator-workspace">
        <section className="generator-panel"><h2>1. Ключ генератора</h2><p>Выберите файл «Код доверия — закрытый ключ генератора.txt». После закрытия страницы его нужно выбрать заново.</p>
          {!publicKey ? <label className="secret-loader"><KeyRound size={25} /><strong>Загрузить закрытый ключ</strong><small>Файл не отправляется на сервер и не сохраняется в браузере</small><input type="file" accept=".txt,text/plain" onChange={loadSecret} /></label> : <div className="secret-loaded"><CheckCircle2 size={21} /><div><strong>Ключ проверен и готов к подписи</strong><small>SHA-отпечаток формата: {publicKey.slice(0, 12)}…{publicKey.slice(-8)}</small></div></div>}
        </section>
        <form className="generator-panel generator-form" onSubmit={submit}><h2>2. Участник семинара</h2>
          <label>Фамилия и имя для сертификата<input value={name} onChange={event => setName(event.target.value)} placeholder="Например: Анна Смирнова" minLength={2} maxLength={120} required /></label>
          <label>Подпись тренера / учебного центра<input value={trainer} onChange={event => setTrainer(event.target.value)} maxLength={100} required /></label>
          <div className="generator-dates"><label>Дата прохождения<input type="date" value={issuedAt} onChange={event => setIssuedAt(event.target.value)} required /></label><label>Доступ до (необязательно)<input type="date" value={expiresAt} min={issuedAt} onChange={event => setExpiresAt(event.target.value)} /></label></div>
          <label className="generator-test"><input type="checkbox" checked={test} onChange={event => setTest(event.target.checked)} /><span>Тестовый образец с крупной пометкой на PDF</span></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button generator-submit" disabled={busy || !secret}><FileText size={18} /> {busy ? 'Подписываем и собираем PDF…' : 'Выпустить PDF и ключ'}</button>
        </form>
        {result && <section className="generator-panel generator-result" aria-live="polite"><span className="eyebrow">Готово</span><h2>{result.payload.n}</h2><p className="generator-result-id">{result.payload.c}{result.test ? ' · ТЕСТОВЫЙ ОБРАЗЕЦ' : ''}</p><textarea className="generator-code" readOnly value={result.code} aria-label="Индивидуальный ключ доступа" onFocus={event => event.target.select()} /><div className="generator-actions"><button className="primary-button" onClick={() => saveBlob(Uint8Array.from(result.pdf).buffer, 'application/pdf', `Сертификат — ${fileName(result.payload.n)}.pdf`)}><Download size={17} /> Скачать PDF ещё раз</button><button className="outline-button" onClick={downloadCode}><Download size={17} /> Скачать ключ .txt</button><button className="outline-button" onClick={() => void copyCode()}><Copy size={17} /> {copied ? 'Скопировано' : 'Копировать ключ'}</button></div><p className="generator-note">PDF скачан автоматически. Текстовый ключ передайте участнику личным сообщением вместе с сертификатом.</p></section>}
      </div>
    </div>
    <footer className="generator-footer">Сертификат подтверждает прохождение авторского семинара, но не профессиональную квалификацию. Офлайн-подпись защищает от подделки и общего мастер-пароля, однако не может технически погасить ключ на первом устройстве и запретить его передачу. Для одноразовой серверной активации и отзыва уже выданных ключей потребуется отдельный онлайн-сервис.</footer>
  </div></main>
}
