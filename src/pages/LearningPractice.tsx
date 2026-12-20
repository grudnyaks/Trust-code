import { ArrowRight, Award, BookOpenText, ChevronDown, GitBranch, MessagesSquare, NotebookPen } from 'lucide-react'
import { Disclosure } from '../components/learning/Disclosure'
import { getMaterial, trainers } from '../learning/content'
import { branchingScenarios } from '../learning/practice-content'
import { useLearning } from '../learning/state'

interface LearningPracticeProps {
  onTrainer: (id: string) => void
  onBranching: (id: string) => void
  onMaterial: (id: string) => void
}

export function LearningPractice({ onTrainer, onBranching, onMaterial }: LearningPracticeProps) {
  const { state } = useLearning()
  const passed = Object.values(state.trainerBest).filter(score => score === 100).length
  const reflections = [...state.reflections].reverse()

  return <div className="page learning-page page-enter">
    <header className="editorial-heading"><span className="editorial-number">03</span><div><span className="eyebrow">Решение в моменте диалога</span><h1>Тренажёр</h1><p>{trainers.length + branchingScenarios.length} вымышленных ситуаций: короткие разборы и диалоги с развилками. Покупка не является обязательным успешным исходом.</p></div><div className="practice-total"><strong>{passed}<small> / {trainers.length}</small></strong><span>коротких безошибочно</span></div></header>
    <div className="practice-principle"><MessagesSquare size={22} /><p><strong>Задача не «угадать скрипт».</strong> Замечайте, к чему приводит ваш ответ и возвращает ли он человеку ясность, достоинство и право выбора.</p></div>

    <Disclosure className="branching-section practice-disclosure" initialOpen>
      <summary className="section-heading"><div><span className="eyebrow">Не одна линия, а последствия решений</span><h2>Диалоги с развилками</h2></div><span className="disclosure-heading-end"><GitBranch size={28} strokeWidth={1.2} /><ChevronDown size={20} /></span></summary>
      <div className="branching-grid">{branchingScenarios.map((scenario, index) => {
        const best = state.branchingBest[scenario.id]
        return <button className="branching-card" key={scenario.id} onClick={() => onBranching(scenario.id)}>
          <span className="branching-card-top"><i>0{index + 1}</i><span>{best !== undefined ? `Лучший путь: ${best}%` : `${Object.keys(scenario.nodes).length} узла решения`}</span></span>
          <strong>{scenario.title}</strong><p>{scenario.description}</p><small>{scenario.persona}</small>
          <span className="branching-card-action">Выбрать реплику <ArrowRight size={17} /></span>
        </button>
      })}</div>
    </Disclosure>

    <Disclosure className="reflection-journal practice-disclosure" initialOpen={reflections.length > 0}>
      <summary className="section-heading"><div><span className="eyebrow">Собственные слова вместо угадывания</span><h2>Дневник формулировок</h2></div><span className="disclosure-heading-end"><span className="quiet-meta">{reflections.length} сохранено</span><ChevronDown size={20} /></span></summary>
      {reflections.length ? <div className="reflection-list">{reflections.slice(0, 4).map(entry => {
        const material = getMaterial(entry.materialId)
        if (!material) return null
        const score = entry.scores?.reduce((sum, value) => sum + value, 0)
        return <button key={entry.id} onClick={() => onMaterial(material.id)}>
          <NotebookPen size={20} /><span><strong>{material.title}</strong><p>{entry.answer}</p><small>{new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(new Date(entry.updatedAt))} · {score !== undefined ? `самооценка ${score}/6` : 'черновик без самооценки'}</small></span><ArrowRight size={17} />
        </button>
      })}</div> : <button className="reflection-empty" onClick={() => onMaterial('l01')}><BookOpenText size={22} /><span><strong>Начните с первой формулировки</strong><p>Откройте практическое задание урока, напишите ответ и отметьте три критерия. Здесь появится история ваших формулировок.</p></span><ArrowRight size={17} /></button>}
    </Disclosure>

    <Disclosure className="classic-trainers practice-disclosure">
      <summary className="section-heading"><div><span className="eyebrow">Быстрая проверка решения</span><h2>Короткие разборы</h2></div><span className="disclosure-heading-end"><span className="quiet-meta">{trainers.length} ситуаций</span><ChevronDown size={20} /></span></summary>
      <section className="practice-index">{trainers.map((trainer, index) => {
      const best = state.trainerBest[trainer.id]
      return <button className="practice-card" key={trainer.id} onClick={() => onTrainer(trainer.id)}>
        <span className="practice-card-top"><i>{String(index + 1).padStart(2, '0')}</i>{best !== undefined ? <span className={best === 100 ? 'perfect' : ''}><Award size={15} /> {best}%</span> : <span>Не пройден</span>}</span>
        <span className="practice-card-copy"><strong>{trainer.title}</strong><small>{trainer.description}</small><i>{trainer.persona}</i></span>
        <span className="practice-card-bottom"><span>{trainer.steps.length} решения в диалоге</span><ArrowRight size={18} /></span>
      </button>
    })}</section>
    </Disclosure>
  </div>
}
