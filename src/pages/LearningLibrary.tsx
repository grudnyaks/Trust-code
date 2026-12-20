import { useMemo, useState } from 'react'
import { Bookmark, BookmarkCheck, BookOpenText, CheckCircle2, ChevronDown, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react'
import { Disclosure } from '../components/learning/Disclosure'
import { getModule, libraryMaterials, modules, skillLabels } from '../learning/content'
import { useLearning } from '../learning/state'
import type { Level, ModuleId, Skill } from '../learning/types'

export function LearningLibrary({ onMaterial, onMethodology }: { onMaterial: (id: string) => void; onMethodology: () => void }) {
  const { state, toggleBookmark } = useLearning()
  const [query, setQuery] = useState('')
  const [moduleId, setModuleId] = useState<'all' | ModuleId>('all')
  const [skill, setSkill] = useState<'all' | Skill>('all')
  const [level, setLevel] = useState<'all' | Level>('all')
  const [bookmarksOnly, setBookmarksOnly] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ru')
    return libraryMaterials.filter(material => {
      const searchText = [material.title, material.subtitle, material.task, material.principle, ...material.topics, ...material.tags].join(' ').toLocaleLowerCase('ru')
      return (!normalized || searchText.includes(normalized))
        && (moduleId === 'all' || material.moduleId === moduleId)
        && (skill === 'all' || material.skills.includes(skill))
        && (level === 'all' || material.level === level)
        && (!bookmarksOnly || state.bookmarks.includes(material.id))
    })
  }, [query, moduleId, skill, level, bookmarksOnly, state.bookmarks])

  const grouped = modules.filter(module => module.id !== 'foundation').map(module => ({ module, items: filtered.filter(material => material.moduleId === module.id) })).filter(group => group.items.length > 0)
  const hasFilters = query || moduleId !== 'all' || skill !== 'all' || level !== 'all' || bookmarksOnly
  const advancedFilterCount = Number(skill !== 'all') + Number(level !== 'all') + Number(bookmarksOnly)

  function reset() { setQuery(''); setModuleId('all'); setSkill('all'); setLevel('all'); setBookmarksOnly(false) }

  return <div className="page learning-page page-enter">
    <header className="editorial-heading library-heading"><span className="editorial-number">02</span><div><span className="eyebrow">Самообучение в своём порядке</span><h1>Библиотека</h1><p>{libraryMaterials.length} материалов для углубления: принципы, диалоги, практика, проверка и шпаргалки.</p></div></header>

    <button className="methodology-entry" onClick={onMethodology}><BookOpenText size={27} strokeWidth={1.25} /><span><span className="eyebrow">Методика и семинар · редакция 1.0</span><strong>От источника — к практике</strong><small>Восемь моделей, программа семинара и рабочая тетрадь участника.</small></span><ChevronRight size={21} /></button>

    <section className="library-controls" aria-label="Поиск и фильтры">
      <label className="library-search"><Search size={19} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Найти тему или ситуацию" aria-label="Поиск по библиотеке" />{query && <button onClick={() => setQuery('')} aria-label="Очистить поиск"><X size={17} /></button>}</label>
      <div className="module-filter" aria-label="Фильтр по теме"><button className={moduleId === 'all' ? 'active' : ''} onClick={() => setModuleId('all')}>Все темы</button>{modules.filter(module => module.id !== 'foundation').map(module => <button key={module.id} className={moduleId === module.id ? 'active' : ''} onClick={() => setModuleId(module.id)}>{module.shortTitle}</button>)}</div>
      <button className="library-filter-toggle" aria-expanded={filtersOpen} aria-controls="library-advanced-filters" onClick={() => setFiltersOpen(value => !value)}><SlidersHorizontal size={18} /><span>Фильтры{advancedFilterCount ? ` · ${advancedFilterCount}` : ''}</span><ChevronDown size={17} className={filtersOpen ? 'rotated' : ''} /></button>
      <div id="library-advanced-filters" className={`library-filter-row library-filter-panel ${filtersOpen ? 'open' : ''}`}><label><span>Навык</span><select value={skill} onChange={event => setSkill(event.target.value as 'all' | Skill)}><option value="all">Все навыки</option>{Object.entries(skillLabels).map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select></label><label><span>Уровень</span><select value={level} onChange={event => setLevel(event.target.value as 'all' | Level)}><option value="all">Любой</option><option value="Базовый">Базовый</option><option value="Практика">Практика</option><option value="Продвинутый">Продвинутый</option></select></label><button className={`bookmarks-filter ${bookmarksOnly ? 'active' : ''}`} onClick={() => setBookmarksOnly(!bookmarksOnly)}><Bookmark size={17} /> Закладки <span>{state.bookmarks.length}</span></button></div>
    </section>

    <div className="library-results-meta"><span>Найдено: {filtered.length}</span>{hasFilters && <button className="text-button" onClick={reset}>Сбросить фильтры</button>}</div>

    {grouped.length ? <div className="library-groups">{grouped.map(({ module, items }, groupIndex) => <Disclosure className="library-group" key={`${Boolean(hasFilters)}-${module.id}`} initialOpen={groupIndex === 0} forceOpen={Boolean(hasFilters)}>
      <summary className="library-group-heading"><span>{module.index}</span><div><h2>{module.title}</h2><p>{module.description}</p></div><small>{items.length}</small><ChevronDown size={20} /></summary>
      <div className="library-group-content"><div className="library-index-list">{items.map(material => {
        const bookmarked = state.bookmarks.includes(material.id)
        const complete = state.completed.includes(material.id)
        return <article className="library-material" key={material.id}>
          <button className="library-material-open" onClick={() => onMaterial(material.id)}>
            <span className="library-material-number">{String(material.order).padStart(2, '0')}</span>
            <span className="library-material-copy"><strong>{material.title}</strong><small>{material.subtitle}</small><span className="material-tags"><i>{material.level}</i><i>{material.minutes} мин</i>{material.skills.slice(0, 2).map(item => <i key={item}>{skillLabels[item]}</i>)}</span></span>
            <span className="library-material-end">{complete && <CheckCircle2 size={18} />}<ChevronRight size={19} /></span>
          </button>
          <button className={`library-bookmark ${bookmarked ? 'active' : ''}`} onClick={() => toggleBookmark(material.id)} aria-label={bookmarked ? `Убрать «${material.title}» из закладок` : `Добавить «${material.title}» в закладки`}>{bookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}</button>
          <span className="sr-only">{getModule(material.moduleId).title}</span>
        </article>
      })}</div></div>
    </Disclosure>)}</div> : <div className="empty-state"><Search size={30} /><h2>Ничего не найдено</h2><p>Попробуйте короче сформулировать запрос или убрать часть фильтров.</p><button className="outline-button" onClick={reset}>Показать всё</button></div>}
  </div>
}
