import { useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import Modal from '../Modal'
import { assessmentCases } from '../../learning/content'
import { useLearning } from '../../learning/state'

export function ExamView({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { update } = useLearning()
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [selected, setSelected] = useState<number>()
  const [finished, setFinished] = useState(false)
  const [score, setScore] = useState(0)

  function close() { setIndex(0); setAnswers([]); setSelected(undefined); setFinished(false); setScore(0); onClose() }

  function next() {
    if (selected === undefined) return
    const nextAnswers = [...answers, selected]
    if (index < assessmentCases.length - 1) { setAnswers(nextAnswers); setIndex(index + 1); setSelected(undefined); return }
    const correct = nextAnswers.filter((answer, answerIndex) => answer === assessmentCases[answerIndex].correct).length
    const percent = Math.round(correct / assessmentCases.length * 100)
    setScore(percent)
    setFinished(true)
    update(state => ({ ...state, exam: { best: Math.max(state.exam.best, percent), passed: state.exam.passed || percent >= 80, attempts: [{ date: new Date().toISOString(), score: percent }, ...state.exam.attempts].slice(0, 10) } }))
  }

  return <Modal open={open} onClose={close} title="Итоговая самопроверка" description={finished ? 'Результат сохранён только на этом устройстве' : `Ситуация ${index + 1} из ${assessmentCases.length}`} wide>
    {!finished ? <div className="quiz-block"><div className="exam-situation"><span className="eyebrow">Ситуация</span><p>{assessmentCases[index].situation}</p></div><h2>{assessmentCases[index].question}</h2><div className="answer-list">{assessmentCases[index].options.map((option, optionIndex) => <button key={option} className={`answer-option ${selected === optionIndex ? 'selected' : ''}`} onClick={() => setSelected(optionIndex)}><span>{String.fromCharCode(1040 + optionIndex)}</span>{option}</button>)}</div><div className="trainer-footer"><span>Для прохождения нужно 80%</span><button className="primary-button" disabled={selected === undefined} onClick={next}>{index === assessmentCases.length - 1 ? 'Завершить' : 'Следующая'} <ArrowRight size={17} /></button></div></div> : <div className="exam-result"><span className="eyebrow">Ваш результат</span><h2>{score}%</h2><p className={score >= 80 ? 'result-pass' : ''}>{score >= 80 ? 'Ориентир самопроверки достигнут. Теперь можно углубляться в библиотеку в любом порядке.' : 'Ориентир — 80%. Разберите пояснения и попробуйте снова.'}</p><div className="exam-review">{assessmentCases.map((item, caseIndex) => <details key={item.id}><summary>{caseIndex + 1}. {item.situation}</summary><p>{item.explanation}</p></details>)}</div><div className="modal-actions centered-actions"><button className="outline-button" onClick={() => { setIndex(0); setAnswers([]); setSelected(undefined); setFinished(false) }}><RotateCcw size={17} /> Пересдать</button><button className="primary-button" onClick={close}>Завершить</button></div></div>}
  </Modal>
}
