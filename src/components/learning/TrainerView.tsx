import { useState } from 'react'
import { ArrowRight, Award, RotateCcw } from 'lucide-react'
import Modal from '../Modal'
import { useLearning } from '../../learning/state'
import { recordReviewResult, trainerReviewTask } from '../../learning/review'
import type { Trainer } from '../../types'

export function TrainerView({ trainer, onClose }: { trainer: Trainer; onClose: () => void }) {
  const { update } = useLearning()
  const [step, setStep] = useState(0)
  const [selected, setSelected] = useState<number>()
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const current = trainer.steps[step]
  const percent = Math.round(score / trainer.steps.length * 100)

  function choose(index: number) {
    if (selected !== undefined) return
    setSelected(index)
    update(state => recordReviewResult(state, trainerReviewTask(trainer, step), index === current.correct))
    if (index === current.correct) setScore(value => value + 1)
  }

  function next() {
    if (step < trainer.steps.length - 1) { setStep(step + 1); setSelected(undefined); return }
    setFinished(true)
    update(state => ({ ...state, trainerBest: { ...state.trainerBest, [trainer.id]: Math.max(state.trainerBest[trainer.id] || 0, percent) } }))
  }

  function restart() { setStep(0); setSelected(undefined); setScore(0); setFinished(false) }

  return <Modal open onClose={onClose} title={trainer.title} description={`${trainer.persona} · вымышленная ситуация`} wide>
    {!finished ? <div className="trainer-dialogue">
      <div className="client-replica"><span>Клиент</span><p>{current.client}</p></div>
      <h2>{current.prompt}</h2>
      <div className="answer-list">{current.options.map((option, index) => <button key={option} className={`answer-option ${selected === index ? 'selected' : ''} ${selected !== undefined && index === current.correct ? 'correct' : ''} ${selected === index && index !== current.correct ? 'incorrect' : ''}`} onClick={() => choose(index)} disabled={selected !== undefined}><span>{String.fromCharCode(1040 + index)}</span>{option}</button>)}</div>
      {selected !== undefined && <div className={`answer-feedback ${selected === current.correct ? 'success' : ''}`}><p>{current.feedback[selected]}</p></div>}
      <div className="trainer-footer"><span>Шаг {step + 1} из {trainer.steps.length}</span><button className="primary-button" disabled={selected === undefined} onClick={next}>{step === trainer.steps.length - 1 ? 'Завершить разбор' : 'Продолжить'} <ArrowRight size={17} /></button></div>
    </div> : <div className="trainer-result"><Award size={44} strokeWidth={1.1} /><span className="eyebrow">Разбор завершён</span><h2>{percent}%</h2><p>{score === trainer.steps.length ? 'Вы сохранили ясность, уважение к выбору и профессиональную позицию.' : 'Повторите ситуацию: сомнение — запрос на ясность, а не объект для давления.'}</p><div className="modal-actions centered-actions"><button className="outline-button" onClick={restart}><RotateCcw size={17} /> Пройти ещё раз</button><button className="primary-button" onClick={onClose}>К тренажёрам</button></div></div>}
  </Modal>
}
