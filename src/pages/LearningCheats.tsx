import { useMemo, useState } from 'react'
import { ArrowRight, Check, ChevronRight, Copy, Search } from 'lucide-react'
import { toast } from 'sonner'
import { cheatSheets, getMaterial, getModule } from '../learning/content'

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text) }
  catch {
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    document.execCommand('copy')
    area.remove()
  }
}

export function LearningCheats({ onMaterial }: { onMaterial: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState<string>()
  const filtered = useMemo(() => {
    const value = query.trim().toLocaleLowerCase('ru')
    return cheatSheets.filter(cheat => !value || [cheat.title, cheat.summary, cheat.phrase, ...cheat.points].join(' ').toLocaleLowerCase('ru').includes(value))
  }, [query])

  async function copy(id: string, title: string, phrase: string, points: string[]) {
    await copyText(`${title}\n\n${points.map((point, index) => `${index + 1}. ${point}`).join('\n')}\n\nФраза: ${phrase}`)
    setCopied(id)
    toast.success('Шпаргалка скопирована')
    window.setTimeout(() => setCopied(undefined), 1600)
  }

  return <div className="page learning-page page-enter">
    <header className="editorial-heading"><span className="editorial-number">04</span><div><span className="eyebrow">Короткая опора перед разговором</span><h1>Шпаргалки</h1><p>Не готовый скрипт, а быстрый возврат к принципу. Откройте полный материал, если нужна логика, диалог и практика.</p></div></header>
    <label className="library-search cheats-search"><Search size={19} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Например: цена, Teach-Back, молчит" aria-label="Поиск по шпаргалкам" /></label>
    <div className="library-results-meta"><span>{filtered.length} коротких опор</span></div>
    {filtered.length ? <section className="cheat-list">{filtered.map((cheat, index) => {
      const material = getMaterial(cheat.materialIds[0])
      return <details className="cheat-item" key={cheat.id} id={cheat.id}>
        <summary><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{cheat.title}</strong><small>{material ? getModule(material.moduleId).shortTitle : ''}</small><p>{cheat.summary}</p></div><ChevronRight size={18} /></summary>
        <div className="cheat-content"><ol>{cheat.points.map(point => <li key={point}>{point}</li>)}</ol><blockquote><span>Рабочая фраза</span>{cheat.phrase}</blockquote><div className="cheat-actions"><button className="small-button" onClick={() => copy(cheat.id, cheat.title, cheat.phrase, cheat.points)}>{copied === cheat.id ? <Check size={16} /> : <Copy size={16} />}{copied === cheat.id ? 'Скопировано' : 'Скопировать'}</button>{material && <button className="text-button" onClick={() => onMaterial(material.id)}>Полный материал <ArrowRight size={16} /></button>}</div></div>
      </details>
    })}</section> : <div className="empty-state"><Search size={30} /><h2>Шпаргалка не найдена</h2><p>Попробуйте другое слово или очистите поиск.</p><button className="outline-button" onClick={() => setQuery('')}>Очистить поиск</button></div>}
  </div>
}
