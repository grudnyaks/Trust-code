import { ArrowRight, Award, CheckCircle2, ChevronRight, LibraryBig, RotateCcw, ShieldCheck } from 'lucide-react'
import { assessmentCases, foundationMaterials, libraryMaterials } from '../learning/content'
import { useLearning } from '../learning/state'

interface LearningRouteProps {
  onMaterial: (id: string) => void
  onExam: () => void
  onLibrary: () => void
}

export function LearningRoute({ onMaterial, onExam, onLibrary }: LearningRouteProps) {
  const { state, update } = useLearning()
  const completed = foundationMaterials.filter(material => state.completed.includes(material.id)).length
  const progress = Math.round(completed / foundationMaterials.length * 100)
  const next = foundationMaterials.find(material => !state.completed.includes(material.id)) ?? foundationMaterials[0]
  const remembered = state.lastMaterialId ? foundationMaterials.find(material => material.id === state.lastMaterialId) : undefined
  const current = remembered ?? next

  function open(id: string) {
    update(value => ({ ...value, lastMaterialId: id }))
    onMaterial(id)
  }

  return <div className="page learning-page page-enter">
    <header className="learning-hero">
      <div className="learning-hero-copy"><span className="eyebrow">Интерактивная система самообучения</span><h1>Рекомендация,<br />которой можно<br /><em>доверять.</em></h1><p>Шесть опор для спокойной консультации: понять запрос, обосновать уход, назвать цену и оставить человеку настоящий выбор.</p><button className="primary-button" onClick={() => open(current.id)}>{completed ? 'Продолжить маршрут' : 'Начать с первого урока'} <ArrowRight size={18} /></button></div>
      <div className="learning-hero-index"><span>01 / Маршрут</span><strong>{String(progress).padStart(2, '0')}<small>%</small></strong><p>{completed} из {foundationMaterials.length} уроков</p><div className="linear-progress" aria-label={`Пройдено ${progress}%`}><span style={{ width: `${progress}%` }} /></div><blockquote>Снимаем блоки специалиста, а не «ломаем сопротивление» клиента.</blockquote></div>
    </header>

    <section className="route-content">
      <div className="section-heading"><div><span className="eyebrow">Базовая последовательность</span><h2>Шесть уроков</h2></div><span className="quiet-meta">34 минуты · с практикой</span></div>
      <div className="route-lesson-list">{foundationMaterials.map(material => {
        const complete = state.completed.includes(material.id)
        return <button className="route-lesson" key={material.id} onClick={() => open(material.id)}>
          <span className="route-lesson-number">{String(material.order).padStart(2, '0')}</span>
          <span className="route-lesson-copy"><strong>{material.title}</strong><small>{material.subtitle}</small><span>{material.minutes} мин · {material.level}</span></span>
          <span className="route-lesson-status">{complete ? <><CheckCircle2 size={19} /><small>Пройдено</small></> : <ChevronRight size={20} />}</span>
        </button>
      })}</div>
    </section>

    <section className="route-exam">
      <div><span className="eyebrow">Проверка после маршрута</span><h2>Итоговая самопроверка</h2><p>{assessmentCases.length} практических ситуаций. Ориентир — 80%. Попытки можно повторять, пояснения открываются после результата. Результат хранится на устройстве и не заменяет проверку тренером.</p>{state.exam.attempts.length > 0 && <small>Лучший результат: {state.exam.best}% · попыток: {state.exam.attempts.length}</small>}</div>
      <div className="exam-status">{state.exam.passed ? <Award size={30} /> : <ShieldCheck size={30} />}<span>{state.exam.passed ? 'Ориентир достигнут' : 'Ещё не пройдена'}</span><button className="primary-button" onClick={onExam}>{state.exam.attempts.length ? <RotateCcw size={17} /> : <ShieldCheck size={17} />}{state.exam.attempts.length ? 'Пройти снова' : 'Начать самопроверку'}</button></div>
    </section>

    <section className="route-next"><LibraryBig size={30} strokeWidth={1.2} /><div><span className="eyebrow">Дальше — в своём порядке</span><h2>{libraryMaterials.length} материалов для углубления</h2><p>Коммуникация, домашний уход, практика консультации, сопровождение после рекомендации и профессиональные границы. Поиск, фильтры и закладки помогают собрать личный маршрут.</p></div><button className="outline-button" onClick={onLibrary}>Открыть библиотеку <ArrowRight size={17} /></button></section>
  </div>
}
