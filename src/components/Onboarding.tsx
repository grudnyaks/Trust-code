import { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import Modal from './Modal'
import { useAppState } from '../state'

const steps = [
  { title: 'Один кабинет. Три разговора.', text: 'Выбирайте подробную, короткую или сложную консультацию. Меняются подсказки, но не расположение разделов и ваши данные.' },
  { title: 'Схема без лишних полей', text: 'Добавьте свои средства в витрину и соберите понятный план. INCI и длинные описания не нужны.' },
  { title: 'Контакт только по согласию', text: 'Записывайте следующий разговор, если клиент его разрешил. Приложение ничего не отправляет автоматически.' },
]

export default function Onboarding() {
  const { state, update } = useAppState()
  const [step, setStep] = useState(0)
  const open = state.activated && !state.onboarded
  const finish = () => update({ onboarded: true })

  return <Modal open={open} onClose={finish} title={steps[step].title} description={`Короткое знакомство · ${step + 1} из ${steps.length}`}>
    <p className="onboarding-text">{steps[step].text}</p>
    <div className="step-dots" aria-label={`Шаг ${step + 1} из ${steps.length}`}>{steps.map((_, index) => <span key={index} className={index === step ? 'active' : ''} />)}</div>
    <div className="modal-actions split-actions">
      <button className="text-button" onClick={finish}>Пропустить</button>
      <button className="primary-button" onClick={() => step < steps.length - 1 ? setStep(step + 1) : finish()}>
        {step === steps.length - 1 ? <>Понятно <Check size={18} /></> : <>Дальше <ArrowRight size={18} /></>}
      </button>
    </div>
  </Modal>
}
