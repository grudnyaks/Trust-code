import { useRef, useState } from 'react'
import { ArrowRight, BookOpenText, ChevronDown, Clock3, Download, ExternalLink, FileText, ShieldAlert, UsersRound } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../Modal'
import { getMaterial } from '../../learning/content'
import { buildMethodologyHandout } from '../../learning/methodology-export'
import {
  methodologyEditorial,
  methodologyOutcomes,
  methodologySources,
  participantProgram,
  participantSeminarFormat,
  workbookExercises,
} from '../../learning/methodology'
import { exportBlob } from '../../platform'

type MethodologyTab = 'overview' | 'sources' | 'program' | 'workbook'

const tabs: { id: MethodologyTab; label: string }[] = [
  { id: 'overview', label: 'Основа' },
  { id: 'sources', label: 'Источники' },
  { id: 'program', label: 'Программа' },
  { id: 'workbook', label: 'Тетрадь' },
]

interface MethodologyViewProps {
  onClose: () => void
  onMaterial: (id: string) => void
}

export function MethodologyView({ onClose, onMaterial }: MethodologyViewProps) {
  const [tab, setTab] = useState<MethodologyTab>('overview')
  const [downloading, setDownloading] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  function selectTab(next: MethodologyTab) {
    setTab(next)
    contentRef.current?.closest('.modal-body')?.scrollTo({ top: 0, behavior: 'instant' })
  }

  async function downloadPack() {
    setDownloading(true)
    try {
      const blob = new Blob([buildMethodologyHandout()], { type: 'text/html;charset=utf-8' })
      const result = await exportBlob(blob, 'Код доверия — Материалы участника.html', 'Материалы участника «Кода доверия»')
      toast.success(result === 'shared' ? 'Материалы участника готовы к отправке' : 'Материалы скачаны: их можно печатать или сохранить в PDF')
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast.error(error instanceof Error ? error.message : 'Не удалось скачать материалы участника')
    } finally {
      setDownloading(false)
    }
  }

  return <Modal open onClose={onClose} title="Методика и семинар" description={`Материалы участника · редакция ${methodologyEditorial.edition} · ${methodologyEditorial.date}`} wide>
    <div className="methodology-view" ref={contentRef}>
      <div className="methodology-toolbar">
        <nav className="methodology-tabs" aria-label="Разделы материалов участника">
          {tabs.map(item => <button key={item.id} className={tab === item.id ? 'active' : ''} aria-current={tab === item.id ? 'page' : undefined} onClick={() => selectTab(item.id)}>{item.label}</button>)}
        </nav>
        <button className="outline-button methodology-download" disabled={downloading} onClick={() => void downloadPack()}><Download size={17} />{downloading ? 'Готовим…' : 'Скачать материалы'}</button>
      </div>

      {tab === 'overview' && <div className="methodology-panel page-enter">
        <section className="methodology-intro">
          <span className="eyebrow">Как устроена программа</span>
          <h3>Не скрипт продажи.<br />Мастерство свободного выбора.</h3>
          <p>Каждая модель проходит один путь: первоисточник → что именно взято → как адаптировано для косметологии → что не переносится → практика.</p>
        </section>

        <section className="methodology-review-note">
          <ShieldAlert size={22} />
          <div><strong>{methodologyEditorial.status}</strong><p>{methodologyEditorial.independentReview} Адаптация не означает внешнее одобрение программы авторами исходных моделей.</p></div>
        </section>

        <section className="methodology-section">
          <span className="eyebrow">01 · Результаты обучения</span>
          <h3>После семинара специалист может</h3>
          <ol className="methodology-outcomes">{methodologyOutcomes.map(outcome => <li key={outcome}>{outcome}</li>)}</ol>
        </section>

        <section className="methodology-section">
          <span className="eyebrow">02 · Формат</span>
          <div className="methodology-format-grid participant-format">
            <div><Clock3 size={20} /><strong>{participantSeminarFormat.duration}</strong></div>
            <div><UsersRound size={20} /><strong>{participantSeminarFormat.delivery}</strong></div>
          </div>
          <p className="methodology-small"><strong>Завершение:</strong> {participantSeminarFormat.completion}</p>
        </section>

        <section className="methodology-section">
          <span className="eyebrow">03 · Редакционные данные</span>
          <dl className="methodology-editorial">
            <div><dt>Автор адаптации</dt><dd>{methodologyEditorial.author}</dd></div>
            <div><dt>Редактор</dt><dd>{methodologyEditorial.editor}</dd></div>
            <div><dt>Тренер</dt><dd>{methodologyEditorial.trainer}</dd></div>
            <div><dt>Редакция и дата</dt><dd>{methodologyEditorial.edition} · {methodologyEditorial.date}</dd></div>
            <div><dt>Следующий пересмотр</dt><dd>{methodologyEditorial.review}</dd></div>
          </dl>
          <p className="methodology-small">{methodologyEditorial.qualification}</p>
        </section>

        <button className="methodology-next" onClick={() => selectTab('sources')}><span><strong>Перейти к восьми источникам</strong><small>Что взято, адаптировано и ограничено</small></span><ArrowRight size={20} /></button>
      </div>}

      {tab === 'sources' && <div className="methodology-panel page-enter">
        <section className="methodology-panel-heading"><span className="eyebrow">Реестр моделей</span><h3>Источник виден.<br />Граница — тоже.</h3><p>Ссылки ведут на первоисточники и профессиональные руководства. Адаптация не означает внешнее одобрение программы авторами моделей.</p></section>
        <div className="methodology-source-list">{methodologySources.map((source, index) => <details className="methodology-source" key={source.id}>
          <summary><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{source.title}</strong><small>{source.original}</small></div><ChevronDown size={19} /></summary>
          <div className="methodology-source-body">
            <p className="methodology-citation">{source.citation}</p>
            <div className="methodology-links">{source.links.map(link => <a href={link.url} target="_blank" rel="noreferrer" key={link.url}>{link.label}<ExternalLink size={14} /></a>)}</div>
            <section><h4>Что взято</h4><p>{source.borrowed}</p></section>
            <section><h4>Как адаптировано для косметологии</h4><ul>{source.adapted.map(item => <li key={item}>{item}</li>)}</ul></section>
            <section className="methodology-boundary"><h4>Что не переносится</h4><ul>{source.boundaries.map(item => <li key={item}>{item}</li>)}</ul></section>
            <section><h4>Где закрепляется</h4><div className="methodology-material-links">{source.materialIds.map(id => {
              const material = getMaterial(id)
              return material ? <button key={id} onClick={() => onMaterial(id)}><span>{material.title}</span><ArrowRight size={15} /></button> : null
            })}</div></section>
          </div>
        </details>)}</div>
      </div>}

      {tab === 'program' && <div className="methodology-panel page-enter">
        <section className="methodology-panel-heading"><span className="eyebrow">Программа семинара</span><h3>Шесть академических часов.<br />Практика — в каждом блоке.</h3><p>{participantSeminarFormat.delivery}</p></section>
        <div className="seminar-timeline">{participantProgram.map((block, index) => <details className="seminar-block" key={block.id} open={index === 0}>
          <summary><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{block.title}</strong><small>{block.goal}</small></div><ChevronDown size={18} /></summary>
          <div className="seminar-block-body">
            <dl><div><dt>Что будем отрабатывать</dt><dd>{block.practice}</dd></div></dl>
            <p className="methodology-small">Методические опоры: {block.sourceIds.map(id => methodologySources.find(source => source.id === id)?.title).filter(Boolean).join(' · ')}</p>
          </div>
        </details>)}</div>
        <button className="methodology-next" onClick={() => selectTab('workbook')}><span><strong>Перейти к рабочей тетради</strong><small>Шесть заданий для семинара и самостоятельной работы</small></span><ArrowRight size={20} /></button>
      </div>}

      {tab === 'workbook' && <div className="methodology-panel page-enter">
        <section className="methodology-panel-heading"><span className="eyebrow">Рабочая тетрадь</span><h3>Писать по делу.<br />Повторять сразу.</h3><p>Шесть заданий для печати или заполнения от руки. Нажмите «Скачать материалы»: автономный HTML содержит поля для записей и готов к сохранению в PDF.</p></section>
        <div className="workbook-note"><FileText size={21} /><p>Все персонажи вымышленные. Не вписывайте имена, фотографии, истории и схемы реальных клиентов.</p></div>
        <div className="workbook-list">{workbookExercises.map(exercise => <details className="workbook-exercise" key={exercise.id}>
          <summary><div><strong>{exercise.title}</strong><small>{exercise.aim}</small></div><ChevronDown size={19} /></summary>
          <div className="workbook-body">
            <p className="workbook-situation">{exercise.situation}</p>
            <h4>Порядок работы</h4><ol>{exercise.steps.map(step => <li key={step}>{step}</li>)}</ol>
            <h4>Поля для записи</h4><div className="workbook-fields">{exercise.fields.map(field => <div key={field}><strong>{field}</strong><span /><span /></div>)}</div>
          </div>
        </details>)}</div>
        <div className="workbook-note"><BookOpenText size={21} /><p>Подробный сценарий, инструкции ведущего и листы наблюдения находятся только в отдельном инструменте тренера.</p></div>
      </div>}
    </div>
  </Modal>
}
