import { ArrowRight, Award, MessagesSquare } from 'lucide-react'
import { trainers } from '../learning/content'
import { useLearning } from '../learning/state'

export function LearningPractice({ onTrainer }: { onTrainer: (id: string) => void }) {
  const { state } = useLearning()
  const passed = Object.values(state.trainerBest).filter(score => score === 100).length

  return <div className="page learning-page page-enter">
    <header className="editorial-heading"><span className="editorial-number">03</span><div><span className="eyebrow">Решение в моменте диалога</span><h1>Тренажёр</h1><p>{trainers.length} вымышленных ситуаций. Выбирайте ответ, читайте разбор и проходите снова. Покупка не является обязательным успешным исходом.</p></div><div className="practice-total"><strong>{passed}<small> / {trainers.length}</small></strong><span>безошибочно</span></div></header>
    <div className="practice-principle"><MessagesSquare size={22} /><p><strong>Задача не «угадать скрипт».</strong> Замечайте, какой ответ возвращает человеку ясность, достоинство и право выбора.</p></div>
    <section className="practice-index">{trainers.map((trainer, index) => {
      const best = state.trainerBest[trainer.id]
      return <button className="practice-card" key={trainer.id} onClick={() => onTrainer(trainer.id)}>
        <span className="practice-card-top"><i>{String(index + 1).padStart(2, '0')}</i>{best !== undefined ? <span className={best === 100 ? 'perfect' : ''}><Award size={15} /> {best}%</span> : <span>Не пройден</span>}</span>
        <span className="practice-card-copy"><strong>{trainer.title}</strong><small>{trainer.description}</small><i>{trainer.persona}</i></span>
        <span className="practice-card-bottom"><span>{trainer.steps.length} решения в диалоге</span><ArrowRight size={18} /></span>
      </button>
    })}</section>
  </div>
}
