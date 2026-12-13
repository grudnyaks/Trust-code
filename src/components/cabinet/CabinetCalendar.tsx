import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Download, FileText, Plus, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useAppState } from '../../state'
import type { Contact } from '../../types'
import { activeSupplies, addDays, downloadContactIcs, downloadContactsIcs, formatDay, isoDate, monthTitle, parseDate, todayIso, type SupplyCalculation } from './cabinet-utils'

type ViewMode = 'week' | 'month'
type CalendarEvent = { id: string; date: string; time: string; title: string; subtitle: string; contact?: Contact; supply?: SupplyCalculation; eventKind: 'contact' | 'reminder' | 'end' }

interface CabinetCalendarProps {
  onAddContact: (alias?: string, date?: string) => void
  onEditContact: (contact: Contact) => void
  onInvite: (contact: Contact) => void
  onOpenPlan: (id?: string) => void
}

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

export function CabinetCalendar({ onAddContact, onEditContact, onInvite, onOpenPlan }: CabinetCalendarProps) {
  const { state } = useAppState()
  const today = todayIso()
  const [mode, setMode] = useState<ViewMode>('month')
  const [cursor, setCursor] = useState(today)
  const [selectedDate, setSelectedDate] = useState(today)

  const days = useMemo(() => {
    if (mode === 'week') {
      const weekday = (parseDate(cursor).getDay() + 6) % 7
      const monday = addDays(cursor, -weekday)
      return Array.from({ length: 7 }, (_, index) => addDays(monday, index))
    }
    const current = parseDate(cursor)
    const first = isoDate(new Date(current.getFullYear(), current.getMonth(), 1, 12))
    const offset = (parseDate(first).getDay() + 6) % 7
    const start = addDays(first, -offset)
    return Array.from({ length: 42 }, (_, index) => addDays(start, index))
  }, [cursor, mode])

  const events = useMemo<CalendarEvent[]>(() => {
    const contactEvents = state.contacts.filter(contact => contact.status !== 'cancelled').map(contact => ({
      id: `contact-${contact.id}`, date: contact.date, time: contact.time, title: contact.alias,
      subtitle: contact.reason, contact, eventKind: 'contact' as const,
    }))
    const supplyEvents = activeSupplies(state).flatMap<CalendarEvent>(item => {
      const base = { time: '10:00', supply: item, title: item.plan.clientAlias }
      const reminder = { ...base, id: `reminder-${item.plan.id}-${item.item.productId}`, date: item.remind, subtitle: `Напомнить: ${item.product.name}`, eventKind: 'reminder' as const }
      const end = { ...base, id: `end-${item.plan.id}-${item.item.productId}`, date: item.end, subtitle: `Примерное окончание: ${item.product.name}`, eventKind: 'end' as const }
      return item.remind === item.end ? [reminder] : [reminder, end]
    })
    return [...contactEvents, ...supplyEvents]
  }, [state])

  const selectedEvents = events.filter(event => event.date === selectedDate).sort((a, b) => a.time.localeCompare(b.time))
  const rangeContacts = state.contacts.filter(contact => contact.status === 'planned' && contact.date >= days[0] && contact.date <= days[days.length - 1])

  function shift(direction: number) {
    if (mode === 'week') {
      setCursor(addDays(cursor, direction * 7))
      return
    }
    const date = parseDate(cursor)
    setCursor(isoDate(new Date(date.getFullYear(), date.getMonth() + direction, 1, 12)))
  }

  function goToday() {
    setCursor(today)
    setSelectedDate(today)
  }

  function exportCalendar(action: () => Promise<'shared' | 'downloaded'>) {
    void action().then(result => {
      toast.success(result === 'shared' ? 'Открыто системное меню отправки календаря' : 'Календарь скачан в формате .ics')
    }).catch(() => toast.error('Не удалось подготовить файл календаря.'))
  }

  return <div className="cab-calendar page-enter">
    <section className="calendar-board" aria-labelledby="calendar-title">
      <div className="calendar-toolbar"><div><span className="kicker">Согласованные события и расчёт расхода</span><h2 id="calendar-title">{monthTitle(cursor)}</h2></div><div className="calendar-toolbar-actions"><button type="button" className="outline-button" onClick={() => onAddContact(undefined, selectedDate)}><Plus size={16} /> Событие</button><button type="button" className="icon-button" disabled={!rangeContacts.length} onClick={() => exportCalendar(() => downloadContactsIcs(rangeContacts, `Код доверия — календарь ${days[0]}.ics`, state.profile))} aria-label="Скачать события периода в формате ICS"><Download size={18} /></button></div></div>
      <div className="calendar-controls"><div className="calendar-nav"><button type="button" className="icon-button" onClick={() => shift(-1)} aria-label="Предыдущий период"><ChevronLeft size={19} /></button><button type="button" className="text-button" onClick={goToday}>Сегодня</button><button type="button" className="icon-button" onClick={() => shift(1)} aria-label="Следующий период"><ChevronRight size={19} /></button></div><div className="calendar-view" role="tablist" aria-label="Вид календаря"><button type="button" role="tab" aria-selected={mode === 'week'} className={mode === 'week' ? 'active' : ''} onClick={() => setMode('week')}>Неделя</button><button type="button" role="tab" aria-selected={mode === 'month'} className={mode === 'month' ? 'active' : ''} onClick={() => setMode('month')}>Месяц</button></div></div>
      <div className="calendar-weekdays" aria-hidden="true">{weekdays.map(day => <span key={day}>{day}</span>)}</div>
      <div className={`calendar-grid ${mode}`}>{days.map(day => {
        const dayEvents = events.filter(event => event.date === day)
        const outside = mode === 'month' && parseDate(day).getMonth() !== parseDate(cursor).getMonth()
        return <button type="button" key={day} className={`${day === selectedDate ? 'selected' : ''} ${day === today ? 'today' : ''} ${outside ? 'outside' : ''}`} onClick={() => setSelectedDate(day)} aria-label={`${formatDay(day, true)}${dayEvents.length ? `, событий: ${dayEvents.length}` : ''}`} aria-pressed={day === selectedDate}><span>{parseDate(day).getDate()}</span>{dayEvents.length > 0 && <span className="calendar-dots" aria-hidden="true">{dayEvents.slice(0, 3).map(event => <i key={event.id} className={event.eventKind} />)}</span>}</button>
      })}</div>
      <div className="calendar-legend"><span><i className="contact" />Контакт</span><span><i className="reminder" />Напоминание</span><span><i className="end" />Окончание средства</span></div>
    </section>

    <section className="calendar-agenda" aria-labelledby="agenda-title"><div className="cab-section-heading"><div><span className="kicker">Повестка</span><h2 id="agenda-title">{selectedDate === today ? 'Сегодня' : formatDay(selectedDate, true)}</h2></div><button type="button" className="small-button" onClick={() => onAddContact(undefined, selectedDate)}><Plus size={15} /> Контакт</button></div>
      {selectedEvents.length ? <div className="agenda-list">{selectedEvents.map(event => <article key={event.id} className={event.eventKind}><time>{event.time}</time><div><h3>{event.title}</h3><p>{event.subtitle}</p>{event.contact && <small>{event.contact.channel} · {event.contact.status === 'done' ? 'завершён' : 'запланирован'}</small>}{event.supply && <small>{event.supply.product.brand} · {event.supply.product.volume}</small>}</div><div className="agenda-actions">{event.contact && <><button type="button" className="text-button" onClick={() => onEditContact(event.contact!)}>Изменить</button><button type="button" className="icon-button" onClick={() => onInvite(event.contact!)} aria-label={`Подготовить приглашение для ${event.title}`}><Send size={17} /></button><button type="button" className="icon-button" onClick={() => exportCalendar(() => downloadContactIcs(event.contact!, state.profile))} aria-label={`Скачать ${event.title} в календарь`}><Download size={17} /></button></>}{event.supply && <button type="button" className="text-button" onClick={() => onOpenPlan(event.supply!.plan.id)}><FileText size={15} /> Схема</button>}</div></article>)}</div> : <div className="cab-empty calendar-empty"><CalendarDays size={26} /><p>На этот день событий нет. Добавьте контакт только после согласования с клиентом.</p><button type="button" className="outline-button" onClick={() => onAddContact(undefined, selectedDate)}>Добавить событие</button></div>}
    </section>
  </div>
}
