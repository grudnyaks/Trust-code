import { buildMethodologyHandout } from '../learning/methodology-export'
import { methodologySources } from '../learning/methodology'
import {
  criticalBreaches,
  seminarBlocks,
  seminarFormat,
  trainerCriteria,
  trainerDecisionRules,
  trainerGuide,
  trainerScale,
} from './methodology'

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
}

function list(items: readonly string[]): string {
  return `<ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
}

function sourceTitles(ids: string[]): string {
  return ids.map(id => methodologySources.find(source => source.id === id)?.title ?? id).join(' · ')
}

export function buildTrainerMethodologyHandout(): string {
  const blocks = seminarBlocks.map((block, index) => `<section class="trainer-block">
    <p class="kicker">${String(index + 1).padStart(2, '0')} · ${block.minutes} минут</p><h3>${escapeHtml(block.title)}</h3>
    <p><strong>Цель:</strong> ${escapeHtml(block.goal)}</p><p><strong>Действия тренера:</strong> ${escapeHtml(block.trainer)}</p>
    <p><strong>Практика:</strong> ${escapeHtml(block.practice)}</p><p><strong>Наблюдаемый результат:</strong> ${escapeHtml(block.evidence)}</p>
    <p class="muted">Опоры: ${escapeHtml(sourceTitles(block.sourceIds))}</p>
  </section>`).join('')
  const guide = trainerGuide.map(section => `<section class="avoid-break"><h3>${escapeHtml(section.title)}</h3><p>${escapeHtml(section.intro)}</p>${list(section.points)}</section>`).join('')
  const criteria = trainerCriteria.map(criterion => `<section class="criterion"><h3>${escapeHtml(criterion.title)}</h3><p>${escapeHtml(criterion.observable)}</p>
    <table><thead><tr><th>0</th><th>1</th><th>2</th></tr></thead><tbody><tr>${criterion.levels.map(level => `<td>${escapeHtml(level)}</td>`).join('')}</tr></tbody></table>
    <div class="score-line">Оценка: ____ &nbsp; Фраза или действие-доказательство: ________________________________________________</div>
    <p class="muted">Опоры: ${escapeHtml(sourceTitles(criterion.sourceIds))}</p></section>`).join('')

  const trainerAppendix = `<style>
  .trainer-warning{border-color:#9b4a3d}.trainer-block,.criterion{padding:8px 0 20px;border-bottom:1px solid #d8d5cc}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{padding:10px;border:1px solid #aaa;text-align:left;vertical-align:top;font-size:13px}th{background:#f6f4ed}.score-line{margin:16px 0;font-size:13px}@media(max-width:620px){th,td{padding:6px;font-size:11px}}@media print{.criterion{break-inside:avoid}}
  </style>
  <section class="notice trainer-warning"><strong>Только для тренера.</strong> Этот раздел не входит в приложение и материалы участника. Он содержит подробные инструкции ведущего, критерии наблюдения и правила подтверждения завершения.</section>
  <h2>Подробный сценарий тренера</h2><p><strong>${escapeHtml(seminarFormat.duration)}.</strong><br>${escapeHtml(seminarFormat.group)}<br><strong>Завершение:</strong> ${escapeHtml(seminarFormat.completion)}</p>${blocks}
  <h2>Методичка тренера</h2>${guide}
  <h2>Критерии наблюдения тренера</h2><p>Оценивается видимое действие, а не личность участника и не покупка. Рубрика является авторской учебной адаптацией, не валидированной шкалой.</p>${trainerScale.map(level => `<p><strong>${level.value} — ${escapeHtml(level.label)}:</strong> ${escapeHtml(level.description)}</p>`).join('')}
  <h3>Критические нарушения</h3>${list(criticalBreaches)}<h3>Правила решения и выдачи доступа</h3>${list(trainerDecisionRules)}${criteria}`

  return buildMethodologyHandout()
    .replace('<title>Код доверия — материалы участника</title>', '<title>Код доверия — тренерский пакет</title>')
    .replace('Код доверия · материалы участника', 'Код доверия · тренерский пакет')
    .replace('</body></html>', `${trainerAppendix}</body></html>`)
}
