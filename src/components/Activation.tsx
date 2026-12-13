import { useState, type FormEvent } from 'react'
import { ArrowRight, BookOpen, Check, ShieldCheck } from 'lucide-react'
import { DEMO_CODE } from '../data'
import { useAppState } from '../state'
import { Brand } from './Layout'

export default function Activation() {
  const { update } = useAppState()
  const [code, setCode] = useState(DEMO_CODE)
  const [error, setError] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (code.trim().toUpperCase() !== DEMO_CODE) {
      setError('Этот код не подходит. Для прототипа используйте KD-DEMO-2026.')
      return
    }
    update({ activated: true })
  }

  return <main className="activation-page">
    <div className="viewport-frame" aria-hidden="true" />
    <section className="activation-story">
      <Brand />
      <div className="activation-copy">
        <span className="eyebrow">Профессиональная коммуникация</span>
        <h1>Доверие<br />вместо давления.</h1>
        <p>После семинара: модели взаимодействия, проверка знаний и кабинет, который можно настроить под свой рабочий стиль.</p>
      </div>
      <div className="activation-points">
        <span><BookOpen size={17} /> Отработать сложные разговоры</span>
        <span><Check size={17} /> Собрать ясную схему ухода</span>
        <span><ShieldCheck size={17} /> Договориться о контакте по согласию</span>
      </div>
    </section>
    <section className="activation-access">
      <form onSubmit={submit} className="access-form">
        <span className="eyebrow">Демонстрационный доступ</span>
        <h2>Войти в приложение</h2>
        <p>Сейчас проверка работает локально, без сервера. Данные остаются только в этом браузере.</p>
        <label htmlFor="access-code">Код доступа</label>
        <input id="access-code" className="text-input code-input" value={code} onChange={event => { setCode(event.target.value); setError('') }} autoComplete="one-time-code" />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit">Начать после семинара <ArrowRight size={18} /></button>
        <small>Демо-код уже заполнен. Внутри — вымышленные клиенты и средства.</small>
      </form>
    </section>
  </main>
}
