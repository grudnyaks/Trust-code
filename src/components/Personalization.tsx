import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Eye, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { clientFieldOptions, defaultClientFields, styleQuestions, workStyles } from '../data'
import { useAppState } from '../state'
import type { CabinetMode, ClientFieldVisibility, WorkStyle } from '../types'
import { Button } from './ui/button'

interface Props {
  onComplete: (mode: CabinetMode) => void
  onCancel?: () => void
}

export function Personalization({ onComplete, onCancel }: Props) {
  const { state, update } = useAppState()
  const rootRef = useRef<HTMLElement>(null)
  const [step, setStep] = useState<'test' | 'result'>('test')
  const [answers, setAnswers] = useState<Record<string, WorkStyle>>({})
  const [style, setStyle] = useState<WorkStyle>(state.workStyle)
  const [fields, setFields] = useState<ClientFieldVisibility>({ ...state.clientFields })

  const allAnswered = styleQuestions.every(question => answers[question.id])
  const recommended = useMemo(() => {
    const score: Record<WorkStyle, number> = { structured: 0, concise: 0, supportive: 0 }
    Object.values(answers).forEach(answer => { score[answer] += 1 })
    return (Object.keys(score) as WorkStyle[]).reduce((best, key) => score[key] > score[best] ? key : best, state.workStyle)
  }, [answers, state.workStyle])

  const scrollToStart = () => {
    const scroller = rootRef.current?.closest('.modal-body')
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' })
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const showResult = () => {
    setStyle(recommended)
    setStep('result')
    requestAnimationFrame(scrollToStart)
  }

  const complete = (mode: CabinetMode) => {
    update(current => ({
      ...current,
      setupComplete: true,
      onboarded: true,
      cabinetMode: mode,
      workStyle: mode === 'personal' ? style : current.workStyle,
      clientFields: mode === 'personal' ? { ...fields } : { ...defaultClientFields },
      draft: {
        ...current.draft,
        mode: mode === 'personal' ? workStyles[style].defaultMode : 'detailed',
      },
    }))
    onComplete(mode)
  }

  if (step === 'test') {
    return (
      <section className="personalization-flow" ref={rootRef}>
        <div className="eyebrow"><SlidersHorizontal size={15} /> Настройка без оценки личности</div>
        <h2>Как вам удобнее работать?</h2>
        <p className="section-intro">Здесь нет правильных ответов и психологических диагнозов. Ответы лишь предлагают рабочие настройки и не влияют на результат обучения.</p>
        <div className="standard-choice-inline">
          <div><strong>Нужен обычный кабинет без настройки?</strong><span>Можно сразу открыть стандартный режим — тест предпочтений необязателен.</span></div>
          <Button type="button" variant="outline" onClick={() => complete('standard')}>Открыть стандартный кабинет</Button>
        </div>
        <div className="style-questions">
          {styleQuestions.map((question, index) => (
            <fieldset className="style-question" key={question.id}>
              <legend><span>0{index + 1}</span>{question.title}</legend>
              <div className="style-options">
                {question.options.map(option => (
                  <button
                    type="button"
                    className={`style-option ${answers[question.id] === option.style ? 'selected' : ''}`}
                    key={option.text}
                    onClick={() => setAnswers(current => ({ ...current, [question.id]: option.style }))}
                    aria-pressed={answers[question.id] === option.style}
                  >
                    <span className="option-check">{answers[question.id] === option.style && <Check size={16} />}</span>
                    {option.text}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="personalization-actions">
          {onCancel && <Button type="button" variant="ghost" onClick={onCancel}><ArrowLeft size={16} /> Назад</Button>}
          <Button type="button" onClick={showResult} disabled={!allAnswered}>
            Подобрать персональный <ArrowRight size={17} />
          </Button>
        </div>
      </section>
    )
  }

  return (
    <section className="personalization-flow" ref={rootRef}>
      <div className="eyebrow"><Eye size={15} /> Предпросмотр — данные ещё не изменены</div>
      <h2>Ваш вариант кабинета</h2>
      <p className="section-intro">Рекомендацию можно изменить вручную. Позже всё настраивается заново в «Обучении», без повторного обучения и потери записей.</p>

      <div className="style-result">
        <div>
          <span className="kicker">Рекомендованный стиль</span>
          <h3>{workStyles[style].title}</h3>
          <p>{workStyles[style].description}</p>
        </div>
        <Button type="button" variant="outline" onClick={() => setStep('test')}><RotateCcw size={16} /> Изменить ответы</Button>
      </div>

      <div className="manual-style" aria-label="Выбор стиля вручную">
        {(Object.keys(workStyles) as WorkStyle[]).map(key => (
          <button type="button" key={key} className={style === key ? 'active' : ''} onClick={() => setStyle(key)}>
            <strong>{workStyles[key].title}</strong><small>{workStyles[key].short}</small>
          </button>
        ))}
      </div>

      <div className="field-config">
        <div className="config-heading">
          <div><span className="kicker">Карта клиента</span><h3>Что показывать в рабочей карте?</h3></div>
          <span>Можно выбрать напрямую</span>
        </div>
        {clientFieldOptions.map(option => (
          <button
            type="button"
            className={`field-toggle ${fields[option.key] ? 'selected' : ''}`}
            key={option.key}
            onClick={() => setFields(current => ({ ...current, [option.key]: !current[option.key] }))}
            aria-pressed={fields[option.key]}
          >
            <span className="option-check">{fields[option.key] && <Check size={16} />}</span>
            <span><strong>{option.title}</strong><small>{option.description}</small></span>
          </button>
        ))}
        <div className="standard-fields"><Check size={16} /><span><strong>Всегда остаются:</strong> псевдоним, предпочтения и свободная заметка. Диагнозов и подробного анамнеза в этой карте нет.</span></div>
      </div>

      <div className="cabinet-preview">
        <div className="preview-copy">
          <span className="kicker">Предпросмотр персонального режима</span>
          <h3>{workStyles[style].title} кабинет</h3>
          <p>Режим консультации по умолчанию: <strong>{workStyles[style].defaultMode === 'short' ? 'короткая' : 'подробная'}</strong>. Ручной выбор режима сохраняется.</p>
        </div>
        <div className="preview-client-card">
          <span>МАРИНА · ДЕМО</span>
          <strong>Предпочтения и договорённости</strong>
          {fields.currentCare && <p>Текущий уход</p>}
          {fields.budget && <p>Ориентир по бюджету</p>}
          {fields.ingredients && <p>Ингредиенты и непереносимость</p>}
          <p>Свободная заметка</p>
        </div>
      </div>

      <div className="cabinet-choice">
        <Button type="button" onClick={() => complete('personal')}>Открыть персональный кабинет <ArrowRight size={17} /></Button>
        <Button type="button" variant="outline" onClick={() => complete('standard')}>Выбрать стандартный кабинет</Button>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}><ArrowLeft size={16} /> Не менять настройки</Button>}
      </div>
      <p className="privacy-note">Оба варианта используют одни и те же рабочие записи. Переключение не удаляет клиентов, схемы, средства и контакты.</p>
    </section>
  )
}
