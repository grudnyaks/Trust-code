import { useState, type FormEvent } from 'react'
import { BookOpenText, KeyRound, ShieldCheck, Sparkles } from 'lucide-react'
import { BrandMark } from '../components/brand/BrandMark'
import { IosInstall } from '../components/brand/IosInstall'
import { isNativeApp } from '../native'
import { allMaterials, cheatSheets, trainers } from '../learning/content'
import { verifyLicenseCode, type LicensePayload } from './license'

interface ActivationScreenProps {
  onActivate: (code: string, payload: LicensePayload) => void
}

export function ActivationScreen({ onActivate }: ActivationScreenProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setChecking(true)
    try {
      const normalized = code.trim().replace(/\s+/g, '')
      const payload = await verifyLicenseCode(normalized)
      onActivate(normalized, payload)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось проверить ключ')
    } finally {
      setChecking(false)
    }
  }

  return <main className="access-gate">
    <section className="access-gate-story">
      <div className="access-gate-brand"><BrandMark size={58} /><span><strong>Код доверия</strong><small>После семинара — к самостоятельной практике</small></span></div>
      <div className="access-gate-copy">
        <span className="eyebrow">Личный доступ участника</span>
        <h1>Знания остаются.<br /><em>Поддержка тоже.</em></h1>
        <p>Библиотека, диалоговые тренажёры и шпаргалки помогают закрепить навык спокойной рекомендации — без давления на клиента.</p>
      </div>
      <div className="access-gate-points">
        <span><BookOpenText size={18} /> {allMaterials.length} материалов и {cheatSheets.length} шпаргалок</span>
        <span><Sparkles size={18} /> {trainers.length} практических ситуаций</span>
        <span><ShieldCheck size={18} /> Прогресс хранится на устройстве</span>
      </div>
    </section>
    <section className="access-gate-form-wrap">
      <form className="access-gate-form" onSubmit={submit}>
        <span className="access-key-icon"><KeyRound size={25} /></span>
        <span className="eyebrow">Активация приложения</span>
        <h2>Вставьте ваш ключ</h2>
        <p>Он выдаётся персонально после семинара вместе с сертификатом. Общего пароля для всех участников нет.</p>
        <label htmlFor="license-code">Индивидуальный ключ доступа</label>
        <textarea id="license-code" className="license-code-input" value={code} onChange={event => setCode(event.target.value)} placeholder="TC1…" rows={5} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} required />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" disabled={checking || !code.trim()}>{checking ? 'Проверяем подпись…' : 'Открыть библиотеку'}</button>
        <small>Ключ можно вставить с переносами строк: приложение само уберёт пробелы. Срок действия и владелец проверяются при запуске.</small>
      </form>
      {!isNativeApp() && <IosInstall compact />}
    </section>
  </main>
}
