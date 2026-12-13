import { useState } from 'react'
import { ArrowRight, CalendarPlus, Check, ChevronRight, FilePlus2, FileText, MessageSquareText, Plus, Save, Send, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../Modal'
import { defaultClientFields } from '../../data'
import { shareText } from '../../platform'
import { uid, useAppState } from '../../state'
import type { ClientRecord, Contact } from '../../types'
import { formatDay, plural, todayIso } from './cabinet-utils'
import type { MessageRequest } from './MessageComposer'

const preferenceOptions = ['Короткая схема', 'Подробное объяснение', 'Текст для чтения', 'Экономный вариант', 'Обсудить негативный опыт']

interface ClientDetailProps {
  client: ClientRecord
  onClose: () => void
  onStartConsult: (alias: string) => void
  onOpenPlan: (id?: string, alias?: string) => void
  onAddContact: (alias: string) => void
  onEditContact: (contact: Contact) => void
  onMessage: (request: MessageRequest) => void
}

export function ClientDetail({ client, onClose, onStartConsult, onOpenPlan, onAddContact, onEditContact, onMessage }: ClientDetailProps) {
  const { state, update } = useAppState()
  const [draft, setDraft] = useState(client)
  const [visitFormOpen, setVisitFormOpen] = useState(false)
  const [editingVisitId, setEditingVisitId] = useState<string | null>(null)
  const [visitDate, setVisitDate] = useState(todayIso())
  const [visitSummary, setVisitSummary] = useState('')
  const [visitAgreement, setVisitAgreement] = useState('')
  const [visitError, setVisitError] = useState('')
  const [sharingVisitId, setSharingVisitId] = useState<string | null>(null)
  const fields = state.cabinetMode === 'personal' ? state.clientFields : defaultClientFields
  const plans = state.plans.filter(plan => plan.clientAlias === client.alias).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const contacts = state.contacts.filter(contact => contact.alias === client.alias).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))
  const visits = state.visits.filter(visit => visit.clientId === client.id).sort((a, b) => b.date.localeCompare(a.date))

  function patch(value: Partial<ClientRecord>) {
    setDraft(current => ({ ...current, ...value }))
  }

  function save() {
    const alias = draft.alias.trim()
    if (!alias) {
      toast.error('Псевдоним не должен быть пустым')
      return
    }
    update(current => ({
      ...current,
      clients: current.clients.map(item => item.id === client.id ? { ...draft, alias } : item),
      contacts: current.contacts.map(contact => contact.alias === client.alias ? { ...contact, alias } : contact),
      plans: current.plans.map(plan => plan.clientAlias === client.alias ? { ...plan, clientAlias: alias } : plan),
      draft: current.draft.clientAlias === client.alias ? { ...current.draft, clientAlias: alias } : current.draft,
    }))
    toast.success('Карта клиента сохранена')
  }

  function openNewVisit() {
    setEditingVisitId(null)
    setVisitDate(todayIso())
    setVisitSummary('')
    setVisitAgreement('')
    setVisitError('')
    setVisitFormOpen(true)
  }

  function editVisit(id: string) {
    const visit = visits.find(item => item.id === id)
    if (!visit) return
    setEditingVisitId(id)
    setVisitDate(visit.date)
    setVisitSummary(visit.summary)
    setVisitAgreement(visit.agreement)
    setVisitError('')
    setVisitFormOpen(true)
  }

  function saveVisit() {
    if (!visitDate || !visitSummary.trim()) {
      setVisitError('Укажите дату и коротко запишите, что обсуждали.')
      return
    }
    const record = {
      id: editingVisitId || uid('visit'),
      clientId: client.id,
      date: visitDate,
      summary: visitSummary.trim(),
      agreement: visitAgreement.trim(),
      createdAt: editingVisitId ? visits.find(item => item.id === editingVisitId)?.createdAt || new Date().toISOString() : new Date().toISOString(),
    }
    update(current => ({
      ...current,
      visits: editingVisitId ? current.visits.map(item => item.id === editingVisitId ? record : item) : [...current.visits, record],
    }))
    setVisitFormOpen(false)
    toast.success(editingVisitId ? 'Запись встречи обновлена' : 'Короткая запись встречи добавлена')
  }

  async function shareVisit(id: string) {
    const visit = visits.find(item => item.id === id)
    if (!visit || sharingVisitId) return
    setSharingVisitId(id)
    const text = [
      `Итоги встречи · ${formatDay(visit.date, true)}`,
      `Для: ${draft.alias}`,
      '',
      visit.summary,
      visit.agreement ? `\nДальше договорились: ${visit.agreement}` : '',
      `\n${state.profile.name}\n${state.profile.contact}\n${state.profile.plaque}`,
    ].join('\n')
    try {
      const result = await shareText(`Итоги встречи для ${draft.alias}`, text)
      toast.success(result === 'shared' ? 'Открыто системное меню отправки итогов' : 'Итоги встречи скопированы')
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast.error('Не удалось подготовить итоги встречи.')
    } finally {
      setSharingVisitId(null)
    }
  }

  return <Modal open onClose={onClose} title={client.alias} description="Минимальная рабочая карта · данные только на этом устройстве" wide>
    <div className="client-detail">
      <div className="client-detail-actions"><button type="button" className="primary-button" onClick={() => onStartConsult(draft.alias)}><MessageSquareText size={17} /> В консультацию</button><button type="button" className="outline-button" onClick={() => onOpenPlan(undefined, draft.alias)}><FilePlus2 size={17} /> Создать схему</button><button type="button" className="outline-button" onClick={() => onMessage({ alias: draft.alias })}>Сообщение</button></div>

      <section className="client-detail-section" aria-labelledby="client-card-fields"><div className="client-detail-heading"><div><span className="kicker">Договорённости и предпочтения</span><h3 id="client-card-fields">Рабочая карта</h3></div><UserRound size={20} /></div>
        <div className="client-fields">
          <label>Псевдоним<input className="text-input" value={draft.alias} onChange={event => patch({ alias: event.target.value })} maxLength={80} /></label>
          <fieldset className="client-preferences"><legend>Предпочтения в общении</legend><div>{preferenceOptions.map(preference => <button type="button" key={preference} aria-pressed={draft.preferences.includes(preference)} className={draft.preferences.includes(preference) ? 'selected' : ''} onClick={() => patch({ preferences: draft.preferences.includes(preference) ? draft.preferences.filter(item => item !== preference) : [...draft.preferences, preference] })}><span className="option-check">{draft.preferences.includes(preference) && <Check size={14} />}</span>{preference}</button>)}</div></fieldset>
          {fields.currentCare && <label>Текущий уход<textarea className="text-area" value={draft.currentCare} onChange={event => patch({ currentCare: event.target.value })} placeholder="Что клиент использует и как описывает свои привычки…" maxLength={1200} /></label>}
          {fields.budget && <label>Ориентир по бюджету<textarea className="text-area compact" value={draft.budget} onChange={event => patch({ budget: event.target.value })} placeholder="Только добровольно озвученные рамки…" maxLength={500} /></label>}
          {fields.ingredients && <label>Ингредиенты и непереносимость<textarea className="text-area compact" value={draft.ingredients} onChange={event => patch({ ingredients: event.target.value })} placeholder="Сведения со слов клиента, без автоматических выводов…" maxLength={700} /></label>}
          <label>Рабочая заметка<textarea className="text-area" value={draft.notes} onChange={event => patch({ notes: event.target.value })} placeholder="Ожидания, вопросы и согласованные договорённости…" maxLength={1600} /></label>
        </div>
        <button type="button" className="primary-button" onClick={save}><Save size={17} /> Сохранить карту</button>
      </section>

      <section className="client-detail-section" aria-labelledby="client-visits"><div className="client-detail-heading"><div><span className="kicker">Без медицинской карты</span><h3 id="client-visits">Записи встреч <sup>{visits.length}</sup></h3><p>Только суть разговора и договорённость, чтобы восстановить контекст.</p></div><button type="button" className="small-button" onClick={openNewVisit}><Plus size={16} /> Новая запись</button></div>
        {visitFormOpen && <div className="visit-editor"><div className="field"><label htmlFor="visit-date">Дата встречи</label><input id="visit-date" type="date" className="text-input" value={visitDate} onChange={event => { setVisitDate(event.target.value); setVisitError('') }} /></div><div className="field"><label htmlFor="visit-summary">Что обсуждали</label><textarea id="visit-summary" className="text-area compact" value={visitSummary} onChange={event => { setVisitSummary(event.target.value); setVisitError('') }} placeholder="Запрос, выбранный вариант, важные ощущения со слов клиента…" maxLength={900} /></div><div className="field"><label htmlFor="visit-agreement">Что договорились дальше</label><textarea id="visit-agreement" className="text-area compact" value={visitAgreement} onChange={event => setVisitAgreement(event.target.value)} placeholder="Например, написать через неделю о комфорте схемы…" maxLength={600} /></div>{visitError && <p className="form-error" role="alert">{visitError}</p>}<div className="modal-actions"><button type="button" className="primary-button" onClick={saveVisit}>{editingVisitId ? 'Сохранить изменения' : 'Добавить запись'} <Check size={16} /></button><button type="button" className="text-button" onClick={() => setVisitFormOpen(false)}>Отмена</button></div></div>}
        {visits.length ? <div className="visit-list">{visits.map(visit => <article className="visit-entry" key={visit.id}><button type="button" className="visit-open" onClick={() => editVisit(visit.id)}><time dateTime={visit.date}>{formatDay(visit.date, true)}</time><span><strong>{visit.summary}</strong>{visit.agreement && <small>Дальше: {visit.agreement}</small>}</span><ChevronRight size={17} /></button><button type="button" className="icon-button visit-share" onClick={() => shareVisit(visit.id)} disabled={sharingVisitId !== null} aria-label={`Отправить итоги встречи от ${formatDay(visit.date, true)}`}><Send size={16} /></button></article>)}</div> : !visitFormOpen && <div className="cab-empty"><FileText size={22} /><p>После встречи оставьте одну короткую запись. Она войдёт в статистику месяца и цель недели.</p></div>}
      </section>

      <section className="client-detail-section" aria-labelledby="client-plans"><div className="client-detail-heading"><div><span className="kicker">Материалы и сопровождение</span><h3 id="client-plans">Схемы и контакты</h3></div><button type="button" className="small-button" onClick={() => onAddContact(draft.alias)}><CalendarPlus size={16} /> Контакт</button></div>
        {plans.length ? <div className="client-related-list">{plans.map(plan => <button type="button" key={plan.id} onClick={() => onOpenPlan(plan.id)}><FileText size={19} /><span><strong>Схема от {new Date(plan.createdAt).toLocaleDateString('ru-RU')}</strong><small>{plan.items.length} {plural(plan.items.length, 'средство', 'средства', 'средств')} · {plan.status === 'completed' ? 'завершена' : 'активна'}</small></span><ArrowRight size={16} /></button>)}</div> : <p className="client-related-empty">Схем пока нет.</p>}
        {contacts.length ? <div className="client-related-list">{contacts.slice(0, 6).map(contact => <button type="button" key={contact.id} onClick={() => onEditContact(contact)}><CalendarPlus size={19} /><span><strong>{contact.reason}</strong><small>{formatDay(contact.date, true)} · {contact.time} · {contact.status === 'done' ? 'завершён' : contact.status === 'cancelled' ? 'отменён' : 'запланирован'}</small></span><ArrowRight size={16} /></button>)}</div> : <p className="client-related-empty">Согласованных контактов пока нет.</p>}
      </section>
    </div>
  </Modal>
}
