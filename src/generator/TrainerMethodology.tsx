import { useState } from 'react'
import { BookOpenCheck, ChevronDown, Download, LockKeyhole, ShieldAlert } from 'lucide-react'
import { methodologyEditorial } from '../learning/methodology'
import { buildTrainerMethodologyHandout } from './methodology-export'
import {
  criticalBreaches,
  seminarBlocks,
  seminarFormat,
  trainerCriteria,
  trainerDecisionRules,
  trainerGuide,
  trainerScale,
} from './methodology'

type TrainerTab = 'scenario' | 'guide' | 'assessment'

function saveTrainerPack() {
  const blob = new Blob([buildTrainerMethodologyHandout()], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'Код доверия — Тренерский пакет.html'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export function TrainerMethodology() {
  const [tab, setTab] = useState<TrainerTab>('scenario')

  return <details className="trainer-methodology">
    <summary><BookOpenCheck size={26} /><span><strong>Методика тренера</strong><small>Подробный сценарий, методичка и листы наблюдения</small></span><ChevronDown size={20} /></summary>
    <div className="trainer-methodology-body">
      <div className="trainer-methodology-note"><LockKeyhole size={18} /><p>Только в инструменте тренера. Эти инструкции и критерии не входят в приложение и скачиваемые материалы участника.</p></div>
      <div className="trainer-methodology-actions">
        <nav aria-label="Разделы методики тренера">
          <button className={tab === 'scenario' ? 'active' : ''} onClick={() => setTab('scenario')}>Сценарий</button>
          <button className={tab === 'guide' ? 'active' : ''} onClick={() => setTab('guide')}>Методичка</button>
          <button className={tab === 'assessment' ? 'active' : ''} onClick={() => setTab('assessment')}>Наблюдение</button>
        </nav>
        <button className="outline-button" onClick={saveTrainerPack}><Download size={17} /> Скачать тренерский пакет</button>
      </div>

      {tab === 'scenario' && <section className="trainer-tab-panel">
        <span className="eyebrow">Ведение встречи · редакция {methodologyEditorial.edition}</span>
        <h2>Подробный сценарий</h2>
        <p>{seminarFormat.duration}. {seminarFormat.group}</p>
        <div className="trainer-scenario-list">{seminarBlocks.map((block, index) => <details className="trainer-scenario" key={block.id} open={index === 0}>
          <summary><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{block.title}</strong><small>{block.goal}</small></div><i>{block.minutes} мин</i><ChevronDown size={18} /></summary>
          <dl><div><dt>Действия тренера</dt><dd>{block.trainer}</dd></div><div><dt>Практика</dt><dd>{block.practice}</dd></div><div><dt>Наблюдаемый результат</dt><dd>{block.evidence}</dd></div></dl>
        </details>)}</div>
        <p className="trainer-completion"><strong>Завершение:</strong> {seminarFormat.completion}</p>
      </section>}

      {tab === 'guide' && <section className="trainer-tab-panel">
        <span className="eyebrow">Подготовка и калибровка</span><h2>Методичка тренера</h2>
        <div className="trainer-guide-list">{trainerGuide.map(section => <details key={section.id}><summary><strong>{section.title}</strong><ChevronDown size={18} /></summary><div><p>{section.intro}</p><ul>{section.points.map(point => <li key={point}>{point}</li>)}</ul></div></details>)}</div>
      </section>}

      {tab === 'assessment' && <section className="trainer-tab-panel">
        <span className="eyebrow">Наблюдаемые действия, не личность и не чек</span><h2>Критерии и решение</h2>
        <p>Рубрика — авторская учебная адаптация, не валидированная шкала. {methodologyEditorial.independentReview}</p>
        <div className="trainer-scale">{trainerScale.map(level => <div key={level.value}><span>{level.value}</span><strong>{level.label}</strong><p>{level.description}</p></div>)}</div>
        <div className="trainer-criteria">{trainerCriteria.map(criterion => <details key={criterion.id}><summary><div><strong>{criterion.title}</strong><small>{criterion.observable}</small></div><ChevronDown size={18} /></summary><div className="trainer-criterion-levels">{criterion.levels.map((level, index) => <div key={level}><span>{index}</span><p>{level}</p></div>)}</div></details>)}</div>
        <section className="trainer-critical"><h3><ShieldAlert size={18} /> Критические нарушения</h3><ul>{criticalBreaches.map(item => <li key={item}>{item}</li>)}</ul></section>
        <section className="trainer-rules"><h3>Правила решения и выдачи доступа</h3><ol>{trainerDecisionRules.map(item => <li key={item}>{item}</li>)}</ol></section>
      </section>}
    </div>
  </details>
}
