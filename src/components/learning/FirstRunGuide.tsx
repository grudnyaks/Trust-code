import { useState } from 'react'
import { ArrowRight, BookOpenText, CalendarCheck2, Check, MessagesSquare } from 'lucide-react'
import Modal from '../Modal'

export const ONBOARDING_STORAGE_KEY = 'trust-code-onboarding-v1'

const steps = [
  {
    icon: CalendarCheck2,
    eyebrow: '01 · Пять минут в день',
    title: 'Начните с «Сегодня»',
    text: 'Два коротких вопроса и одна формулировка своими словами. Ошибки не наказывают: приложение вернёт их в следующие практики.',
  },
  {
    icon: BookOpenText,
    eyebrow: '02 · Только нужное сейчас',
    title: 'Раскрывайте блоки',
    text: 'В библиотеке и шпаргалках материалы собраны по темам. Откройте нужный блок или используйте поиск — совпадения раскроются автоматически.',
  },
  {
    icon: MessagesSquare,
    eyebrow: '03 · От знания к разговору',
    title: 'Пробуйте вслух',
    text: 'В тренажёре разбирайте последствия ответов и сохраняйте собственные формулировки. Перед клиентом загляните в шпаргалку, а не ищите готовый скрипт.',
  },
] as const

interface FirstRunGuideProps {
  open: boolean
  onClose: () => void
  onToday: () => void
}

export function FirstRunGuide({ open, onClose, onToday }: FirstRunGuideProps) {
  const [step, setStep] = useState(0)
  const current = steps[step]
  const Icon = current.icon
  const last = step === steps.length - 1

  return <Modal open={open} onClose={onClose} title="Коротко о приложении" description="Три опоры для спокойного старта">
    <div className="first-run-guide" aria-live="polite">
      <div className="first-run-visual"><Icon size={38} strokeWidth={1.2} /><span>{current.eyebrow}</span></div>
      <div className="first-run-copy"><h3>{current.title}</h3><p>{current.text}</p></div>
      <div className="first-run-progress" aria-label={`Шаг ${step + 1} из ${steps.length}`}>{steps.map((_, index) => <span key={index} className={index === step ? 'active' : ''} />)}</div>
      <div className="first-run-actions">
        <button className="text-button" onClick={onClose}>Пропустить</button>
        {last ? <button className="primary-button" onClick={onToday}><Check size={17} /> Начать с «Сегодня»</button> : <button className="primary-button" onClick={() => setStep(value => value + 1)}>Дальше <ArrowRight size={17} /></button>}
      </div>
    </div>
  </Modal>
}
