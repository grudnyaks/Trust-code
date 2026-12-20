import { useState } from 'react'
import { ArrowRight, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react'
import Modal from '../Modal'
import { buildDailyPlan, completeDailySession, recordReviewResult, type ChoiceTask, type DailyTask } from '../../learning/review'
import { useLearning } from '../../learning/state'
import { ReflectionPractice } from './ReflectionPractice'

export function TodayView({ onClose }: { onClose: () => void }) {
  const { state, update } = useLearning()
  const [plan, setPlan] = useState<DailyTask[]>(() => buildDailyPlan(state))
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number>()
  const [correct, setCorrect] = useState(0)
  const [finished, setFinished] = useState(false)
  const current = plan[index]

  function choose(task: ChoiceTask, optionIndex: number) {
    if (selected !== undefined) return
    setSelected(optionIndex)
    const success = task.qualities[optionIndex] > 0
    if (success) setCorrect(value => value + 1)
    update(value => recordReviewResult(value, task, success))
  }

  function next() {
    setSelected(undefined)
    setIndex(value => value + 1)
  }

  function finish(reflectionId: string) {
    update(value => completeDailySession(value, correct, plan.filter(task => task.kind === 'choice').length, reflectionId))
    setFinished(true)
  }

  function restart() {
    setPlan(buildDailyPlan(state))
    setIndex(0)
    setSelected(undefined)
    setCorrect(0)
    setFinished(false)
  }

  return <Modal open onClose={onClose} title="Сегодня" description="Два коротких ответа и одна собственная формулировка · около 5 минут" wide>
    {!finished ? <div className="today-session">
      <div className="today-progress" aria-label={`Шаг ${index + 1} из ${plan.length}`}>
        {plan.map((_, taskIndex) => <span key={taskIndex} className={taskIndex < index ? 'done' : taskIndex === index ? 'active' : ''}>{taskIndex + 1}</span>)}
        <small>{index < plan.length - 1 ? 'Сначала ответьте, затем откройте разбор' : 'Теперь — ваши собственные слова'}</small>
      </div>

      {current.kind === 'choice' ? <section className="today-choice">
        <span className="eyebrow">{current.context}</span>
        <h2>{current.title}</h2>
        {current.client && <div className="client-replica"><span>Клиент</span><p>{current.client}</p></div>}
        <h3>{current.question}</h3>
        <div className="answer-list">{current.options.map((option, optionIndex) => <button key={option} className={`answer-option ${selected === optionIndex ? 'selected' : ''} ${selected !== undefined && optionIndex === current.correct ? 'correct' : ''} ${selected === optionIndex && current.qualities[optionIndex] === 0 ? 'incorrect' : ''}`} disabled={selected !== undefined} onClick={() => choose(current, optionIndex)}><span>{String.fromCharCode(1040 + optionIndex)}</span>{option}</button>)}</div>
        {selected !== undefined && <div className={`answer-feedback ${current.qualities[selected] > 0 ? 'success' : ''}`}><p>{current.feedback[selected]}</p></div>}
        <div className="trainer-footer"><span>{state.mistakes[current.reviewId] ? 'Эта ошибка останется в повторении' : 'Результат добавлен в план повторений'}</span><button className="primary-button" disabled={selected === undefined} onClick={next}>Следующий шаг <ArrowRight size={17} /></button></div>
      </section> : <section className="today-reflection">
        <span className="eyebrow">{current.material.title}</span>
        <h2>Ответ своими словами</h2>
        <p>{current.material.practice}</p>
        <ReflectionPractice key={current.material.id} material={current.material} source="today" compact onAssessed={entry => finish(entry.id)} />
      </section>}
    </div> : <div className="trainer-result today-result">
      <CheckCircle2 size={48} strokeWidth={1.1} />
      <span className="eyebrow">Сессия сохранена</span>
      <h2>На сегодня — достаточно.</h2>
      <p>Точных ответов: {correct} из {plan.filter(task => task.kind === 'choice').length}. Формулировка и самооценка добавлены в дневник. Ошибки не уменьшают прогресс: они просто возвращаются в коротких повторениях.</p>
      <div className="today-streak"><Sparkles size={20} /><span>Серия практики: <strong>{state.daily.streak} {state.daily.streak === 1 ? 'день' : state.daily.streak < 5 ? 'дня' : 'дней'}</strong></span></div>
      <div className="modal-actions centered-actions"><button className="outline-button" onClick={restart}><RotateCcw size={17} /> Ещё одна сессия</button><button className="primary-button" onClick={onClose}>Вернуться к маршруту</button></div>
    </div>}
  </Modal>
}
