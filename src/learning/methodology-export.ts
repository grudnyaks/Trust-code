import {
  methodologyEditorial,
  methodologyOutcomes,
  methodologySources,
  participantProgram,
  participantSeminarFormat,
  workbookExercises,
} from './methodology'
import { getMaterial } from './content'

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
}

function list(items: readonly string[]): string {
  return `<ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
}

function sourceTitles(ids: string[]): string {
  return ids.map(id => methodologySources.find(source => source.id === id)?.title ?? id).join(' · ')
}

export function buildMethodologyHandout(): string {
  const sources = methodologySources.map((source, index) => `<section class="source avoid-break">
    <p class="kicker">Источник ${String(index + 1).padStart(2, '0')}</p>
    <h3>${escapeHtml(source.title)}</h3>
    <p>${escapeHtml(source.original)}</p>
    <p class="citation">${escapeHtml(source.citation)}</p>
    <p>${source.links.map(link => `<a href="${escapeHtml(link.url)}">${escapeHtml(link.label)}</a>`).join(' · ')}</p>
    <h4>Что взято</h4><p>${escapeHtml(source.borrowed)}</p>
    <h4>Как адаптировано для косметологии</h4>${list(source.adapted)}
    <h4>Что не переносится и границы</h4>${list(source.boundaries)}
    <p class="muted">Связанные материалы: ${escapeHtml(source.materialIds.map(id => getMaterial(id)?.title ?? id).join(' · '))}</p>
  </section>`).join('')

  const program = participantProgram.map((block, index) => `<section class="program-block avoid-break">
    <p class="kicker">Блок ${String(index + 1).padStart(2, '0')}</p>
    <h3>${escapeHtml(block.title)}</h3>
    <p><strong>Цель:</strong> ${escapeHtml(block.goal)}</p>
    <p><strong>Что будем отрабатывать:</strong> ${escapeHtml(block.practice)}</p>
    <p class="muted">Опоры: ${escapeHtml(sourceTitles(block.sourceIds))}</p>
  </section>`).join('')

  const workbook = workbookExercises.map(exercise => `<section class="exercise">
    <h3>${escapeHtml(exercise.title)}</h3>
    <p><strong>Задача:</strong> ${escapeHtml(exercise.aim)}</p>
    <p>${escapeHtml(exercise.situation)}</p>
    <h4>Порядок работы</h4><ol>${exercise.steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
    ${exercise.fields.map(field => `<div class="writing-field"><strong>${escapeHtml(field)}</strong><span></span><span></span><span></span></div>`).join('')}
    <p class="muted">Опоры: ${escapeHtml(sourceTitles(exercise.sourceIds))}</p>
  </section>`).join('')

  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Код доверия — материалы участника</title>
<style>
:root{color:#1a1a1a;background:#f6f4ed;font-family:Arial,"Helvetica Neue",sans-serif;line-height:1.55}*{box-sizing:border-box}body{max-width:960px;margin:0 auto;padding:40px 28px 80px;background:#fdfcf8}h1,h2,h3{line-height:1.15}h1{font-size:38px;margin:8px 0 16px}h2{font-size:28px;margin:56px 0 22px;padding-bottom:10px;border-bottom:2px solid #8f733d}h3{font-size:21px;margin:28px 0 10px}h4{font-size:14px;margin:20px 0 6px}p,li{font-size:14px}li+li{margin-top:6px}a{color:#6c5429;overflow-wrap:anywhere}.kicker{color:#6c5429;font-size:11px;letter-spacing:.1em;text-transform:uppercase}.citation,.muted{color:#555}.notice{padding:18px 20px;border-left:3px solid #8f733d;background:#f6f4ed}.editorial{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 24px}.editorial p{margin:0}.source,.program-block,.exercise{padding:8px 0 20px;border-bottom:1px solid #d8d5cc}.exercise{break-before:page}.writing-field{margin:22px 0}.writing-field strong{display:block;font-size:13px;margin-bottom:8px}.writing-field span{display:block;height:28px;border-bottom:1px solid #aaa}.toc{columns:2}.avoid-break{break-inside:avoid}.print-note{font-size:12px;color:#555}
@media(max-width:620px){body{padding:24px 18px 60px}h1{font-size:30px}.editorial{grid-template-columns:1fr}.toc{columns:1}p,li{font-size:13px}}
@media print{body{max-width:none;padding:0;background:#fff}:root{background:#fff}h2{break-after:avoid}.exercise{break-before:page}.writing-field span{height:25px}a{color:inherit;text-decoration:none}}
</style></head><body>
<header><p class="kicker">Код доверия · материалы участника</p><h1>Консультационное мастерство и этичные рекомендации домашнего ухода</h1><p>Источники → адаптация для косметологии → границы применения → программа и практические материалы.</p></header>
<section class="notice"><strong>${escapeHtml(methodologyEditorial.status)}.</strong><br>${escapeHtml(methodologyEditorial.independentReview)} ${escapeHtml(methodologyEditorial.qualification)}</section>
<h2>Редакционные сведения</h2><div class="editorial"><p><strong>Редакция:</strong> ${methodologyEditorial.edition}</p><p><strong>Дата:</strong> ${methodologyEditorial.date}</p><p><strong>Автор адаптации:</strong> ${methodologyEditorial.author}</p><p><strong>Редактор:</strong> ${methodologyEditorial.editor}</p><p><strong>Тренер:</strong> ${methodologyEditorial.trainer}</p><p><strong>Пересмотр:</strong> ${methodologyEditorial.review}</p></div>
<h2>Содержание</h2><ol class="toc"><li>Результаты обучения</li><li>Реестр восьми источников</li><li>Программа семинара</li><li>Рабочая тетрадь</li></ol><p class="print-note">Файл автономен: его можно читать без интернета, распечатать или сохранить в PDF. Внешние ссылки ведут только на первоисточники.</p>
<h2>Результаты обучения</h2>${list(methodologyOutcomes)}<p><strong>Формат:</strong> ${escapeHtml(participantSeminarFormat.duration)}.<br><strong>Организация:</strong> ${escapeHtml(participantSeminarFormat.delivery)}<br><strong>Завершение:</strong> ${escapeHtml(participantSeminarFormat.completion)}</p>
<h2>Источники и адаптация</h2>${sources}
<h2>Программа семинара</h2><p><strong>${escapeHtml(participantSeminarFormat.title)}</strong><br>${escapeHtml(participantSeminarFormat.duration)}</p>${program}
<h2>Рабочая тетрадь участника</h2><p>Все персонажи вымышленные. Не вписывайте имена, фотографии, истории или схемы реальных клиентов.</p>${workbook}
<footer><p class="muted">Код доверия · материалы участника · редакция ${methodologyEditorial.edition} · ${methodologyEditorial.date}. Независимое методическое рецензирование пока не проводилось.</p></footer>
</body></html>`
}
