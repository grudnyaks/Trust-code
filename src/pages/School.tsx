import { useState } from 'react'
import { ArrowLeft, ArrowRight, Award, Check, CheckCircle2, ChevronRight, RotateCcw, ShieldCheck, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../components/Modal'
import { Personalization } from '../components/Personalization'
import { defaultClientFields, examCases, lessons, models, trainers, workStyles } from '../data'
import { useAppState } from '../state'
import type { Lesson, Trainer } from '../types'

type SchoolTab = 'route' | 'practice' | 'library' | 'cabinet'

export default function School() {
  const { state, update } = useAppState()
  const [tab, setTab] = useState<SchoolTab>('route')
  const [lessonId, setLessonId] = useState<string>()
  const [trainerId, setTrainerId] = useState<string>()
  const [examOpen, setExamOpen] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const progress = Math.round(state.completedLessons.length / lessons.length * 100)
  const lesson = lessons.find(item => item.id === lessonId)
  const trainer = trainers.find(item => item.id === trainerId)

  return <div className="page school-page page-enter">
    <header className="page-heading"><div><span className="eyebrow">Знание → практика → применение</span><h1>Обучение</h1><p>Повторяйте модели, проходите аттестацию и отдельно настраивайте кабинет под свой рабочий стиль.</p></div></header>

    <section className="school-overview">
      <div className="school-progress-copy"><span className="eyebrow">Основной маршрут</span><h2>{progress === 100 ? 'Можно применять и повторять' : 'Рекомендация как забота'}</h2><p>{state.completedLessons.length} из {lessons.length} уроков завершено · аттестация {state.exam.passed ? 'пройдена' : 'не пройдена'}</p><div className="linear-progress" aria-label={`Пройдено ${progress}%`}><span style={{ width: `${progress}%` }} /></div></div>
      <div className="school-progress-number"><strong>{String(progress).padStart(2, '0')}<small>%</small></strong><span>маршрута</span></div>
    </section>

    <div className="segmented-control school-tabs four-tabs" role="tablist" aria-label="Разделы обучения">
      <button type="button" role="tab" aria-selected={tab === 'route'} className={tab === 'route' ? 'active' : ''} onClick={() => setTab('route')}>Маршрут</button>
      <button type="button" role="tab" aria-selected={tab === 'practice'} className={tab === 'practice' ? 'active' : ''} onClick={() => setTab('practice')}>Практика</button>
      <button type="button" role="tab" aria-selected={tab === 'library'} className={tab === 'library' ? 'active' : ''} onClick={() => setTab('library')}>Библиотека</button>
      <button type="button" role="tab" aria-selected={tab === 'cabinet'} className={tab === 'cabinet' ? 'active' : ''} onClick={() => setTab('cabinet')}>Мой кабинет</button>
    </div>

    {tab === 'route' && <section className="lesson-list">
      {lessons.map(item => {
        const complete = state.completedLessons.includes(item.id)
        return <button className="lesson-row" key={item.id} onClick={() => setLessonId(item.id)}>
          <span className="lesson-number">{item.number}</span><span className="lesson-copy"><strong>{item.title}</strong><small>{item.subtitle}</small></span><span className="lesson-status">{complete ? <CheckCircle2 size={20} /> : <><small>{item.minutes} мин</small><ChevronRight size={19} /></>}</span>
        </button>
      })}
      <article className="exam-banner"><div><span className="eyebrow">Отдельный результат</span><h2>Аттестация</h2><p>Пять практических ситуаций. Для прохождения нужно не меньше 80%.</p>{state.exam.attempts.length > 0 && <small>Лучший результат: {state.exam.best}% · попыток: {state.exam.attempts.length}</small>}</div><button className="primary-button" onClick={() => setExamOpen(true)}>{state.exam.attempts.length ? <RotateCcw size={17} /> : <ShieldCheck size={17} />}{state.exam.attempts.length ? 'Пройти снова' : 'Начать'}</button></article>
    </section>}

    {tab === 'practice' && <section className="trainer-section">
      <div className="section-intro"><h2>Сложные разговоры</h2><p>Выбирайте ответ и сразу разбирайте его. Хороший исход не обязан заканчиваться покупкой.</p></div>
      <div className="trainer-grid">{trainers.map(item => <button className="trainer-card" key={item.id} onClick={() => setTrainerId(item.id)}><span className="eyebrow">Диалоговый тренажёр</span><h3>{item.title}</h3><p>{item.description}</p><small>{item.persona}</small><div><span>{state.trainerBest[item.id] !== undefined ? `Лучший результат: ${state.trainerBest[item.id]}%` : 'Ещё не пройден'}</span><ArrowRight size={17} /></div></button>)}</div>
    </section>}

    {tab === 'library' && <section className="model-library">
      <div className="section-intro"><span className="eyebrow">{models.length} профессиональных опор</span><h2>Библиотека коммуникации</h2><p>Не готовые скрипты и не клинические руководства, а понятные рамки для разных моментов консультации. Откройте модель, чтобы увидеть шаги, пример, ошибку и практику.</p></div>
      <div className="model-library-list">{models.map((model, index) => <details className="model-item" key={model.id}>
        <summary><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{model.title}</strong><small>{model.subtitle}</small><p>{model.use}</p></div><ChevronRight size={18} /></summary>
        <div className="model-content">
          <p className="model-essence">{model.text}</p>
          <div className="model-detail-grid">
            <section><h3>Как применять</h3><ol>{model.steps.map(step => <li key={step}>{step}</li>)}</ol></section>
            <div className="model-example"><span className="kicker">Пример формулировки</span><blockquote>{model.example}</blockquote></div>
          </div>
          <div className="model-caution"><strong>Чего избегать</strong><p>{model.avoid}</p></div>
          <div className="model-practice"><strong>Практика</strong><p>{model.practice}</p></div>
        </div>
      </details>)}</div>
    </section>}

    {tab === 'cabinet' && <section className="cabinet-settings-section">
      <div className="section-intro"><span className="eyebrow">Отдельно от аттестации</span><h2>{state.cabinetMode === 'personal' ? 'Персональный кабинет' : 'Стандартный кабинет'}</h2><p>{state.cabinetMode === 'personal' ? workStyles[state.workStyle].description : 'Единый базовый состав кабинета и минимальной карты клиента.'}</p></div>
      <div className="current-config">
        <div><span>Режим</span><strong>{state.cabinetMode === 'personal' ? 'Персональный' : 'Стандартный'}</strong></div>
        <div><span>Стиль</span><strong>{state.cabinetMode === 'personal' ? workStyles[state.workStyle].title : 'Базовый'}</strong></div>
        <div><span>Дополнительные поля</span><strong>{state.cabinetMode === 'personal' ? Object.values(state.clientFields).filter(Boolean).length : Object.values(defaultClientFields).filter(Boolean).length}</strong></div>
      </div>
      <div className="cabinet-settings-actions"><button className="primary-button" onClick={() => setSetupOpen(true)}>Настроить заново <RotateCcw size={17} /></button>{state.cabinetMode === 'personal' && <button className="outline-button" onClick={() => { update(current => ({ ...current, cabinetMode: 'standard', clientFields: { ...defaultClientFields }, draft: { ...current.draft, mode: 'detailed' } })); toast.success('Стандартный кабинет включён. Все записи сохранены.') }}>Вернуть стандартный</button>}</div>
      <div className="safety-note"><ShieldCheck size={19} /><p>Повторная настройка не запускает обучение заново и не удаляет клиентов, схемы, средства или контакты.</p></div>
    </section>}

    {lesson && <LessonView lesson={lesson} onClose={() => setLessonId(undefined)} />}
    {trainer && <TrainerView trainer={trainer} onClose={() => setTrainerId(undefined)} />}
    <ExamView open={examOpen} onClose={() => setExamOpen(false)} />
    <Modal open={setupOpen} onClose={() => setSetupOpen(false)} title="Настройка кабинета" description="Без повторного обучения и изменения рабочих записей" wide>
      <Personalization onComplete={mode => { setSetupOpen(false); toast.success(mode === 'personal' ? 'Персональный кабинет обновлён' : 'Стандартный кабинет включён') }} onCancel={() => setSetupOpen(false)} />
    </Modal>
  </div>
}

function LessonView({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const { state, update } = useAppState()
  const [card, setCard] = useState(0)
  const [selected, setSelected] = useState<number>()
  const [practiced, setPracticed] = useState(false)
  const quiz = card === lesson.cards.length
  const practice = card === lesson.cards.length + 1
  const complete = state.completedLessons.includes(lesson.id)

  function finish() {
    update(current => ({ ...current, completedLessons: current.completedLessons.includes(lesson.id) ? current.completedLessons : [...current.completedLessons, lesson.id] }))
    toast.success('Урок отмечен пройденным')
    onClose()
  }

  return <Modal open onClose={onClose} title={lesson.title} description={`Урок ${lesson.number} · ${lesson.minutes} минут`} wide>
    <div className="lesson-progress">{[...lesson.cards, 'quiz', 'practice'].map((_, index) => <span key={index} className={index <= card ? 'active' : ''} />)}</div>
    {!quiz && !practice && <div className="lesson-card"><span className="eyebrow">Карточка {card + 1} из {lesson.cards.length}</span><h2>{lesson.cards[card].title}</h2><p>{lesson.cards[card].text}</p><div className="example-box"><span className="eyebrow">Пример формулировки</span><p>{lesson.example}</p></div></div>}
    {quiz && <div className="quiz-block"><span className="eyebrow">Проверка понимания</span><h2>{lesson.question}</h2><div className="answer-list">{lesson.options.map((option, index) => <button key={option} className={`answer-option ${selected === index ? 'selected' : ''} ${selected !== undefined && index === lesson.correct ? 'correct' : ''} ${selected === index && index !== lesson.correct ? 'incorrect' : ''}`} onClick={() => setSelected(index)} disabled={selected === lesson.correct}><span>{String.fromCharCode(1040 + index)}</span>{option}</button>)}</div>{selected !== undefined && <div className={`answer-feedback ${selected === lesson.correct ? 'success' : ''}`}>{selected === lesson.correct ? <CheckCircle2 size={20} /> : <XCircle size={20} />}<p>{lesson.explanation}{selected !== lesson.correct && ' Попробуйте выбрать другой ответ.'}</p></div>}</div>}
    {practice && <div className="practice-block"><span className="eyebrow">Практическое задание</span><h2>Примените на вымышленной ситуации</h2><p>{lesson.practice}</p><label className="check-row"><input type="checkbox" checked={practiced || complete} onChange={e => setPracticed(e.target.checked)} disabled={complete} /><span>Я сформулировал(а) ответ и разобрал(а), почему он уважает выбор клиента</span></label></div>}
    <div className="modal-actions split-actions"><button className="text-button" disabled={card === 0} onClick={() => setCard(Math.max(0, card - 1))}><ArrowLeft size={17} /> Назад</button>{practice ? <button className="primary-button" disabled={!practiced && !complete} onClick={finish}>{complete ? 'Завершить повторение' : 'Отметить пройденным'} <Check size={18} /></button> : quiz ? <button className="primary-button" disabled={selected !== lesson.correct} onClick={() => setCard(card + 1)}>К практике <ArrowRight size={17} /></button> : <button className="primary-button" onClick={() => setCard(card + 1)}>Дальше <ArrowRight size={17} /></button>}</div>
  </Modal>
}

function TrainerView({ trainer, onClose }: { trainer: Trainer; onClose: () => void }) {
  const { update } = useAppState()
  const [step, setStep] = useState(0)
  const [selected, setSelected] = useState<number>()
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const current = trainer.steps[step]

  function choose(index: number) {
    if (selected !== undefined) return
    setSelected(index)
    if (index === current.correct) setScore(value => value + 1)
  }

  function next() {
    if (step < trainer.steps.length - 1) { setStep(step + 1); setSelected(undefined); return }
    const percent = Math.round(score / trainer.steps.length * 100)
    setFinished(true)
    update(state => ({ ...state, trainerBest: { ...state.trainerBest, [trainer.id]: Math.max(state.trainerBest[trainer.id] || 0, percent) } }))
  }

  function restart() { setStep(0); setSelected(undefined); setScore(0); setFinished(false) }

  return <Modal open onClose={onClose} title={trainer.title} description={`${trainer.persona} · вымышленная ситуация`} wide>
    {!finished ? <div className="trainer-dialogue"><div className="client-replica"><span>Клиент</span><p>{current.client}</p></div><h2>{current.prompt}</h2><div className="answer-list">{current.options.map((option, index) => <button key={option} className={`answer-option ${selected === index ? 'selected' : ''} ${selected !== undefined && index === current.correct ? 'correct' : ''}`} onClick={() => choose(index)} disabled={selected !== undefined}><span>{String.fromCharCode(1040 + index)}</span>{option}</button>)}</div>{selected !== undefined && <div className={`answer-feedback ${selected === current.correct ? 'success' : ''}`}><p>{current.feedback[selected]}</p></div>}<div className="trainer-footer"><span>Шаг {step + 1} из {trainer.steps.length}</span><button className="primary-button" disabled={selected === undefined} onClick={next}>{step === trainer.steps.length - 1 ? 'Завершить разбор' : 'Продолжить'} <ArrowRight size={17} /></button></div></div> : <div className="trainer-result"><Award size={44} strokeWidth={1.1} /><span className="eyebrow">Разбор завершён</span><h2>{Math.round(score / trainer.steps.length * 100)}%</h2><p>{score === trainer.steps.length ? 'Вы сохранили ясность, уважение к выбору и профессиональную позицию.' : 'Повторите ситуацию и обратите внимание: сомнение — запрос на ясность, а не объект для давления.'}</p><div className="modal-actions centered-actions"><button className="outline-button" onClick={restart}><RotateCcw size={17} /> Пройти ещё раз</button><button className="primary-button" onClick={onClose}>Вернуться в школу</button></div></div>}
  </Modal>
}

function ExamView({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { update } = useAppState()
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [selected, setSelected] = useState<number>()
  const [finished, setFinished] = useState(false)
  const [score, setScore] = useState(0)

  function close() { setIndex(0); setAnswers([]); setSelected(undefined); setFinished(false); setScore(0); onClose() }

  function next() {
    if (selected === undefined) return
    const nextAnswers = [...answers, selected]
    if (index < examCases.length - 1) { setAnswers(nextAnswers); setIndex(index + 1); setSelected(undefined); return }
    const correct = nextAnswers.filter((answer, answerIndex) => answer === examCases[answerIndex].correct).length
    const percent = Math.round(correct / examCases.length * 100)
    setScore(percent)
    setFinished(true)
    update(state => ({ ...state, exam: { best: Math.max(state.exam.best, percent), passed: state.exam.passed || percent >= 80, attempts: [{ date: new Date().toISOString(), score: percent }, ...state.exam.attempts].slice(0, 5) } }))
  }

  return <Modal open={open} onClose={close} title="Аттестация" description={finished ? 'Результат сохранён' : `Ситуация ${index + 1} из ${examCases.length}`} wide>
    {!finished ? <div className="quiz-block"><div className="exam-situation"><span className="eyebrow">Ситуация</span><p>{examCases[index].situation}</p></div><h2>{examCases[index].question}</h2><div className="answer-list">{examCases[index].options.map((option, optionIndex) => <button key={option} className={`answer-option ${selected === optionIndex ? 'selected' : ''}`} onClick={() => setSelected(optionIndex)}><span>{String.fromCharCode(1040 + optionIndex)}</span>{option}</button>)}</div><div className="trainer-footer"><span>Разборы будут доступны в конце</span><button className="primary-button" disabled={selected === undefined} onClick={next}>{index === examCases.length - 1 ? 'Завершить' : 'Следующая'} <ArrowRight size={17} /></button></div></div> : <div className="exam-result"><span className="eyebrow">Ваш результат</span><h2>{score}%</h2><p className={score >= 80 ? 'result-pass' : ''}>{score >= 80 ? 'Аттестация пройдена. Разберите пояснения, даже если ответ был верным.' : 'Для прохождения нужно 80%. Можно повторить после разбора.'}</p><div className="exam-review">{examCases.map((item, caseIndex) => <details key={item.id}><summary>{caseIndex + 1}. {item.situation}<ChevronRight size={17} /></summary><p>{item.explanation}</p></details>)}</div><div className="modal-actions centered-actions"><button className="outline-button" onClick={() => { setIndex(0); setAnswers([]); setSelected(undefined); setFinished(false) }}><RotateCcw size={17} /> Пересдать</button><button className="primary-button" onClick={close}>Завершить</button></div></div>}
  </Modal>
}
