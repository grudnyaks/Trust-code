import { useMemo, useState } from 'react'
import { ArrowRight, CalendarDays, Check, ChevronRight, Clock3, Download, FilePlus2, FileText, MessageSquareText, Plus, Search, Send, Settings2, UserPlus, UsersRound } from 'lucide-react'
import { toast } from 'sonner'
import { uid, useAppState } from '../../state'
import type { Contact } from '../../types'
import { activeSupplies, addDays, downloadContactIcs, dueSupplies, formatDay, plural, todayIso } from './cabinet-utils'
import type { MessageRequest } from './MessageComposer'
import { BackupPanel, EconomyTeaser, MonthOverview } from './CabinetExtras'

interface CabinetHomeProps {
  onOpenPlan: (id?: string, alias?: string) => void
  onStartConsult: (alias?: string) => void
  onOpenClient: (id: string) => void
  onAddClient: () => void
  onAddContact: (alias?: string, date?: string) => void
  onEditContact: (contact: Contact) => void
  onMessage: (request: MessageRequest) => void
  onInvite: (contact: Contact) => void
  onOpenCalendar: () => void
  onOpenDocuments: () => void
  onOpenEconomy: () => void
  onSetup: () => void
}

export function CabinetHome(props: CabinetHomeProps) {
  const { state, update } = useAppState()
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)
  const today = todayIso()
  const due = dueSupplies(state)
  const supplies = activeSupplies(state)
  const upcoming = state.contacts
    .filter(contact => contact.status === 'planned')
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  const todayCount = upcoming.filter(contact => contact.date <= today).length
  const filteredClients = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('ru-RU')
    return state.clients.filter(client => {
      if (!needle) return true
      const planText = state.plans.filter(plan => plan.clientAlias === client.alias).flatMap(plan => [
        plan.generalNote,
        ...plan.items.map(item => {
          const product = state.products.find(entry => entry.id === item.productId)
          return `${product?.brand || ''} ${product?.name || ''} ${item.note}`
        }),
      ]).join(' ')
      const visitText = state.visits.filter(visit => visit.clientId === client.id).map(visit => `${visit.summary} ${visit.agreement}`).join(' ')
      const haystack = `${client.alias} ${client.preferences.join(' ')} ${client.currentCare} ${client.budget} ${client.ingredients} ${client.notes} ${planText} ${visitText}`.toLocaleLowerCase('ru-RU')
      return haystack.includes(needle)
    })
  }, [query, state.clients, state.plans, state.products, state.visits])
  const visibleClients = showAll || query ? filteredClients : filteredClients.slice(0, 6)
  const reminderList = due.length ? due : supplies.filter(item => !item.due).slice(0, 3)
  const dueGroups = Object.values(due.reduce<Record<string, typeof due>>((groups, item) => {
    groups[item.plan.clientAlias] = [...(groups[item.plan.clientAlias] || []), item]
    return groups
  }, {})).filter(group => group.length > 1)

  function completeContact(contact: Contact) {
    const completedAt = new Date().toISOString()
    update(current => ({ ...current, contacts: current.contacts.map(item => item.id === contact.id ? { ...item, status: 'done', completedAt } : item) }))
    toast.success('Касание отмечено завершённым')
  }

  function exportContact(contact: Contact) {
    void downloadContactIcs(contact, state.profile).then(result => {
      toast.success(result === 'shared' ? 'Открыто системное меню отправки события' : 'Событие календаря скачано')
    }).catch(() => toast.error('Не удалось подготовить событие календаря.'))
  }

  function snooze(planId: string, productId: string) {
    const until = addDays(today, 7)
    update(current => ({
      ...current,
      plans: current.plans.map(plan => plan.id === planId ? {
        ...plan,
        items: plan.items.map(item => item.productId === productId ? { ...item, snoozedUntil: until } : item),
      } : plan),
    }))
    toast.success(`Напоминание перенесено на ${formatDay(until)}`)
  }

  function repeatPurchase(planId: string, productId: string, alias: string, productName: string) {
    const now = new Date().toISOString()
    const touch: Contact = {
      id: uid('contact'), alias, date: today, time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      reason: `Повторная покупка: ${productName}`, channel: 'Согласованный канал', status: 'done', kind: 'reminder', planId,
      completedAt: now, createdAt: now,
    }
    update(current => ({
      ...current,
      plans: current.plans.map(plan => plan.id === planId ? {
        ...plan,
        items: plan.items.map(item => item.productId === productId ? {
          ...item,
          supplyStart: today,
          repeatCount: (item.repeatCount || 0) + 1,
          lastRepeatAt: now,
          snoozedUntil: undefined,
        } : item),
      } : plan),
      contacts: [...current.contacts, touch],
    }))
    toast.success('Новый период использования начат, касание сохранено')
  }

  return <div className="cabinet-home page-enter">
    <section className="cab-directory" aria-labelledby="cab-clients-title">
      <div className="cab-section-heading"><div><span className="kicker">Рабочие записи</span><h2 id="cab-clients-title">Клиенты <sup>{state.clients.length}</sup></h2></div><button type="button" className="icon-button" onClick={props.onAddClient} aria-label="Добавить клиента"><UserPlus size={20} /></button></div>
      <label className="cab-search"><Search size={18} /><span className="sr-only">Поиск по клиентам</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Клиент, средство или заметка" type="search" />{query && <button type="button" onClick={() => setQuery('')}>Очистить</button>}</label>
      <p className="cab-directory-note">Минимальные карты по псевдонимам — без диагнозов и лишних персональных данных.</p>
      {visibleClients.length ? <div className="cab-client-list">{visibleClients.map(client => {
        const plans = state.plans.filter(plan => plan.clientAlias === client.alias).length
        const contacts = upcoming.filter(contact => contact.alias === client.alias).length
        return <button type="button" key={client.id} onClick={() => props.onOpenClient(client.id)}><span className="cab-client-initial" aria-hidden="true">{client.alias.trim().slice(0, 1).toUpperCase()}</span><span className="cab-client-copy"><strong>{client.alias}</strong><small>{client.preferences[0] || 'Рабочая карта'}{client.demo ? ' · демо' : ''}</small></span><span className="cab-client-meta">{plans > 0 && <span>{plans} {plural(plans, 'схема', 'схемы', 'схем')}</span>}{contacts > 0 && <span>{contacts} {plural(contacts, 'контакт', 'контакта', 'контактов')}</span>}<ChevronRight size={17} /></span></button>
      })}</div> : <div className="cab-empty"><UsersRound size={25} /><p>{query ? 'По этому запросу никого не нашлось.' : 'Добавьте первую рабочую карту по псевдониму клиента.'}</p>{query ? <button type="button" className="text-button" onClick={() => setQuery('')}>Сбросить поиск</button> : <button type="button" className="outline-button" onClick={props.onAddClient}>Добавить клиента</button>}</div>}
      {filteredClients.length > 6 && !query && <button type="button" className="cab-show-all" onClick={() => setShowAll(value => !value)}>{showAll ? 'Свернуть список' : `Показать всех · ${filteredClients.length}`} <ArrowRight size={15} /></button>}
      <button type="button" className="cab-quick-add" onClick={props.onAddClient}><Plus size={18} /><span><strong>Быстрая запись</strong><small>Добавить псевдоним и заполнить детали позже</small></span><ArrowRight size={17} /></button>
    </section>

    <div className="cab-home-main">
      <details className="cab-today">
        <summary><span><CalendarDays size={19} /><strong>Сегодня</strong><small>{todayCount ? `${todayCount} ${plural(todayCount, 'контакт', 'контакта', 'контактов')} требуют внимания` : 'Срочных контактов нет'}</small></span><ChevronRight size={18} /></summary>
        <div className="cab-today-body">
          {upcoming.length ? upcoming.slice(0, 5).map(contact => <article className={`cab-contact ${contact.date < today ? 'overdue' : ''}`} key={contact.id}>
            <button type="button" className="cab-contact-main" onClick={() => props.onEditContact(contact)}><time dateTime={`${contact.date}T${contact.time}`}><strong>{contact.date === today ? 'Сегодня' : formatDay(contact.date)}</strong><span>{contact.time}</span></time><span><strong>{contact.alias}</strong><small>{contact.reason}</small><em>{contact.channel}</em></span></button>
            <div className="cab-contact-actions"><button type="button" className="small-button" onClick={() => completeContact(contact)}><Check size={15} /> Готово</button><button type="button" className="icon-button" onClick={() => props.onInvite(contact)} aria-label={`Подготовить приглашение для ${contact.alias}`}><Send size={17} /></button><button type="button" className="icon-button" onClick={() => exportContact(contact)} aria-label={`Скачать событие ${contact.alias}`}><Download size={17} /></button></div>
          </article>) : <div className="cab-empty"><Clock3 size={23} /><p>Запланированных контактов нет. Новый контакт добавляется только с согласия клиента.</p></div>}
          <button type="button" className="text-button" onClick={() => props.onAddContact()}><Plus size={16} /> Добавить согласованный контакт</button>
        </div>
      </details>

      <section className="cab-reminders" aria-labelledby="cab-reminders-title">
        <div className="cab-section-heading"><div><span className="kicker">По схемам ухода</span><h2 id="cab-reminders-title">{due.length ? 'Напомнить о продолжении' : 'Ближайший расход'}</h2><p>Расчёт приблизительный: объём средства делится на указанный ежедневный расход.</p></div><span className="cab-count">{due.length || supplies.length}</span></div>
        {dueGroups.length > 0 && <div className="cab-combined-reminders">{dueGroups.map(group => <button type="button" key={group[0].plan.clientAlias} onClick={() => props.onMessage({ alias: group[0].plan.clientAlias, products: group.map(item => item.product.name) })}><MessageSquareText size={16} /><span><strong>Одним сообщением · {group[0].plan.clientAlias}</strong><small>{group.length} {plural(group.length, 'средство', 'средства', 'средств')}: {group.map(item => item.product.name).join(', ')}</small></span><ArrowRight size={16} /></button>)}</div>}
        {reminderList.length ? <div className="cab-supply-list">{reminderList.slice(0, 4).map(item => <article key={`${item.plan.id}-${item.item.productId}`} className={item.due ? 'due' : ''}>
          <div className="cab-supply-top"><div><span>{item.due ? 'Пора связаться' : `Осталось ${Math.max(0, item.left)} ${plural(Math.max(0, item.left), 'день', 'дня', 'дней')}`}</span><h3>{item.product.name}</h3><p>{item.plan.clientAlias} · {item.product.brand} · {item.product.volume}</p></div><button type="button" className="text-button" onClick={() => props.onOpenPlan(item.plan.id)}>Схема <ChevronRight size={15} /></button></div>
          <div className="cab-progress" aria-label={`Примерно использовано ${Math.round(item.used * 100)} процентов`}><span style={{ width: `${Math.round(item.used * 100)}%` }} /></div>
          <div className="cab-supply-dates"><span>Напоминание: {formatDay(item.remind)}</span><span>Окончание: {formatDay(item.end)}</span></div>
          {item.due ? <div className="cab-supply-actions"><button type="button" className="primary-button" onClick={() => props.onMessage({ alias: item.plan.clientAlias, products: [item.product.name] })}><MessageSquareText size={16} /> Подготовить сообщение</button><button type="button" className="outline-button" onClick={() => repeatPurchase(item.plan.id, item.item.productId, item.plan.clientAlias, item.product.name)}>Уже купил повторно</button><button type="button" className="text-button" onClick={() => snooze(item.plan.id, item.item.productId)}>Через неделю</button></div> : <button type="button" className="text-button" onClick={() => props.onMessage({ alias: item.plan.clientAlias })}>Спросить о комфорте ухода <ArrowRight size={15} /></button>}
        </article>)}</div> : <div className="cab-empty"><FileText size={25} /><p>Добавьте в схему начало использования и расход в день — здесь появится ориентир для следующего контакта.</p><button type="button" className="outline-button" onClick={() => props.onOpenPlan()}><FilePlus2 size={17} /> Создать схему</button></div>}
      </section>

      <section className="cab-more" aria-labelledby="cab-more-title"><div className="cab-section-heading"><div><span className="kicker">Рабочие инструменты</span><h2 id="cab-more-title">Ещё</h2></div></div><div className="cab-more-grid">
        <button type="button" onClick={() => props.onStartConsult()}><MessageSquareText size={20} /><span><strong>Новая консультация</strong><small>Запрос, договорённости, следующий шаг</small></span><ChevronRight size={17} /></button>
        <button type="button" onClick={() => props.onOpenPlan()}><FilePlus2 size={20} /><span><strong>Создать схему</strong><small>Применимый документ для клиента</small></span><ChevronRight size={17} /></button>
        <button type="button" onClick={props.onOpenDocuments}><FileText size={20} /><span><strong>Документы</strong><small>{state.plans.length} {plural(state.plans.length, 'сохранённая схема', 'сохранённые схемы', 'сохранённых схем')}</small></span><ChevronRight size={17} /></button>
        <button type="button" onClick={props.onSetup}><Settings2 size={20} /><span><strong>Мой кабинет</strong><small>Режим, стиль и поля рабочей карты</small></span><ChevronRight size={17} /></button>
      </div></section>

      <MonthOverview onOpenCalendar={props.onOpenCalendar} />
      <EconomyTeaser onOpen={props.onOpenEconomy} />
      <BackupPanel />
    </div>
  </div>
}
