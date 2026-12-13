import { useState } from 'react'
import { Check, FilePlus2, MessageSquareText, Plus, Save, UserRound } from 'lucide-react'
import { defaultClientFields } from '../data'
import { uid, useAppState } from '../state'
import type { ClientFieldVisibility, ClientRecord } from '../types'
import { Button } from './ui/button'

const preferenceOptions = ['Короткая схема', 'Подробное объяснение', 'Текст для чтения', 'Экономный вариант', 'Обсудить негативный опыт']

interface Props {
  onStartConsult: (alias: string) => void
  onOpenPlan: (alias: string) => void
  startAdding?: boolean
}

export function ClientCard({ onStartConsult, onOpenPlan, startAdding = false }: Props) {
  const { state, update } = useAppState()
  const [selectedId, setSelectedId] = useState(state.clients[0]?.id || '')
  const [adding, setAdding] = useState(startAdding)
  const [alias, setAlias] = useState('')
  const selected = state.clients.find(client => client.id === selectedId) || state.clients[0]
  const fields = state.cabinetMode === 'personal' ? state.clientFields : defaultClientFields

  const addClient = () => {
    if (!alias.trim()) return
    const client: ClientRecord = {
      id: uid('client'),
      alias: alias.trim(),
      preferences: [],
      currentCare: '',
      budget: '',
      ingredients: '',
      notes: '',
      createdAt: new Date().toISOString(),
    }
    update(current => ({ ...current, clients: [client, ...current.clients] }))
    setSelectedId(client.id)
    setAlias('')
    setAdding(false)
  }

  return (
    <section className="client-workspace">
      <div className="client-list-panel">
        <div className="client-list-heading"><div><span className="kicker">Рабочие записи</span><h2>Клиенты</h2></div><Button type="button" variant="outline" size="icon" onClick={() => setAdding(value => !value)} aria-label="Добавить клиента"><Plus size={19} /></Button></div>
        <p className="form-hint">Используйте псевдонимы. Это минимальная рабочая карта, не медицинская документация.</p>
        {adding && <div className="add-client-form"><label htmlFor="new-client-alias">Псевдоним клиента</label><input id="new-client-alias" className="text-input" value={alias} onChange={event => setAlias(event.target.value)} placeholder="Например, Анна К." onKeyDown={event => { if (event.key === 'Enter') addClient() }} autoFocus /><div><Button type="button" onClick={addClient} disabled={!alias.trim()}>Добавить</Button><Button type="button" variant="ghost" onClick={() => setAdding(false)}>Отмена</Button></div></div>}
        <div className="client-list">
          {state.clients.map(client => <button type="button" key={client.id} className={selected?.id === client.id ? 'active' : ''} onClick={() => setSelectedId(client.id)}><UserRound size={17} /><span>{client.alias}</span>{client.demo && <small>демо</small>}</button>)}
          {state.clients.length === 0 && <div className="inline-empty"><UserRound size={24} /><p>Пока нет карт. Добавьте первую по псевдониму клиента.</p></div>}
        </div>
      </div>
      {selected && <ClientEditor key={selected.id} client={selected} fields={fields} onStartConsult={onStartConsult} onOpenPlan={onOpenPlan} />}
    </section>
  )
}

function ClientEditor({ client, fields, onStartConsult, onOpenPlan }: { client: ClientRecord; fields: ClientFieldVisibility; onStartConsult: (alias: string) => void; onOpenPlan: (alias: string) => void }) {
  const { update } = useAppState()
  const [draft, setDraft] = useState(client)
  const [saved, setSaved] = useState(false)
  const patch = (value: Partial<ClientRecord>) => { setDraft(current => ({ ...current, ...value })); setSaved(false) }
  const save = () => {
    update(current => ({ ...current, clients: current.clients.map(item => item.id === draft.id ? { ...draft, alias: draft.alias.trim() || item.alias } : item) }))
    setSaved(true)
  }

  return (
    <div className="client-editor">
      <div className="client-editor-header"><div><span className="kicker">Карта клиента</span><h2>{client.alias}</h2></div><span className="local-badge">Хранится на устройстве</span></div>
      <div className="client-fields">
        <label>Псевдоним<input className="text-input" value={draft.alias} onChange={event => patch({ alias: event.target.value })} /></label>
        <fieldset className="client-preferences"><legend>Предпочтения в общении</legend><div>{preferenceOptions.map(preference => <button type="button" key={preference} className={draft.preferences.includes(preference) ? 'selected' : ''} onClick={() => patch({ preferences: draft.preferences.includes(preference) ? draft.preferences.filter(item => item !== preference) : [...draft.preferences, preference] })}><span className="option-check">{draft.preferences.includes(preference) && <Check size={14} />}</span>{preference}</button>)}</div></fieldset>
        {fields.currentCare && <label>Текущий уход<textarea className="text-area" value={draft.currentCare} onChange={event => patch({ currentCare: event.target.value })} placeholder="Что клиент использует и как описывает свои привычки…" /></label>}
        {fields.budget && <label>Ориентир по бюджету<textarea className="text-area compact" value={draft.budget} onChange={event => patch({ budget: event.target.value })} placeholder="Только добровольно озвученные рамки…" /></label>}
        {fields.ingredients && <label>Ингредиенты и непереносимость<textarea className="text-area compact" value={draft.ingredients} onChange={event => patch({ ingredients: event.target.value })} placeholder="Сведения со слов клиента, без автоматических выводов…" /></label>}
        <label>Рабочая заметка<textarea className="text-area" value={draft.notes} onChange={event => patch({ notes: event.target.value })} placeholder="Ожидания, вопросы и согласованные договорённости…" /></label>
      </div>
      <div className="client-editor-actions"><Button type="button" onClick={save}>{saved ? <Check size={17} /> : <Save size={17} />}{saved ? 'Сохранено' : 'Сохранить карту'}</Button><Button type="button" variant="outline" onClick={() => onStartConsult(draft.alias)}><MessageSquareText size={17} /> В консультацию</Button><Button type="button" variant="outline" onClick={() => onOpenPlan(draft.alias)}><FilePlus2 size={17} /> Создать схему</Button></div>
    </div>
  )
}
