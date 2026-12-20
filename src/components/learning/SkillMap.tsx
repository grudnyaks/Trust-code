import { ChartNoAxesColumnIncreasing, ChevronDown } from 'lucide-react'
import { skillMap } from '../../learning/review'
import { useLearning } from '../../learning/state'

export function SkillMap() {
  const { state } = useLearning()
  const rows = skillMap(state)
  const practiced = rows.filter(row => row.score > 0).length

  return <details className="skill-map" open={practiced > 0}>
    <summary><span><ChartNoAxesColumnIncreasing size={22} /><span><span className="eyebrow">Личная динамика</span><strong>Карта навыков</strong></span></span><span className="skill-map-summary">{practiced} из {rows.length} в работе <ChevronDown size={18} /></span></summary>
    <div className="skill-map-body">
      <p className="skill-map-note">Складывается из пройденных материалов, ваших самооценок и повторений. Это ориентир для самостоятельной работы, а не аттестация тренером.</p>
      <div className="skill-map-grid">{rows.map(row => <section className="skill-row" key={row.id}>
        <div><strong>{row.label}</strong><span>{row.stage}</span></div>
        <div className="skill-track" role="meter" aria-label={row.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={row.score}><span style={{ width: `${row.score}%` }} /></div>
        <small>{row.completed} / {row.total} материалов · самооценок: {row.reflections} · {row.score}%</small>
      </section>)}</div>
    </div>
  </details>
}
