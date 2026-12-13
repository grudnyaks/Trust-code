import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type TouchEvent } from 'react'
import { BriefcaseBusiness, CalendarDays, ChevronDown, ChevronRight, FilePlus2, FileText, MessageSquareText, Plus, Settings2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../components/Modal'
import { Personalization } from '../components/Personalization'
import ContactForm from '../components/ContactForm'
import { CabinetCalendar } from '../components/cabinet/CabinetCalendar'
import { CabinetHome } from '../components/cabinet/CabinetHome'
import { EconomyCalculator } from '../components/cabinet/CabinetExtras'
import { ClientDetail } from '../components/cabinet/ClientDetail'
import { MessageComposer, type MessageRequest } from '../components/cabinet/MessageComposer'
import { InviteComposer } from '../components/cabinet/InviteComposer'
import { CabinetPhoto } from '../components/CabinetPhoto'
import { workStyles } from '../data'
import { uid, useAppState } from '../state'
import type { Contact } from '../types'
import Consultation from './Consultation'

type CabinetTab = 'home' | 'calendar' | 'consult' | 'documents'
type ContactRequest = { contact?: Contact; alias?: string; date?: string }

const tabs: { id: CabinetTab; label: string; icon: typeof BriefcaseBusiness }[] = [
  { id: 'home', label: 'Кабинет', icon: BriefcaseBusiness },
  { id: 'calendar', label: 'Календарь', icon: CalendarDays },
  { id: 'consult', label: 'Консультация', icon: MessageSquareText },
  { id: 'documents', label: 'Документы', icon: FileText },
]

export function Cabinet({ onOpenPlan }: { onOpenPlan: (id?: string, alias?: string) => void }) {
  const { state, update } = useAppState()
  const [tab, setTab] = useState<CabinetTab>('home')
  const [setupOpen, setSetupOpen] = useState(false)
  const [revealOpen, setRevealOpen] = useState(() => {
    try { return localStorage.getItem('trust-code-cabinet-seen-v1') !== '1' } catch { return false }
  })
  const [pullDistance, setPullDistance] = useState(0)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const touchTravel = useRef(0)
  const cabinetRef = useRef<HTMLDivElement>(null)
  const [economyOpen, setEconomyOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [contactRequest, setContactRequest] = useState<ContactRequest | null>(null)
  const [messageRequest, setMessageRequest] = useState<MessageRequest | null>(null)
  const [inviteRequest, setInviteRequest] = useState<Contact | null>(null)
  const personal = state.cabinetMode === 'personal'
  const selectedClient = state.clients.find(client => client.id === selectedClientId)
  const today = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(new Date())

  function startConsult(alias = '') {
    if (alias) update(current => ({ ...current, draft: { ...current.draft, clientAlias: alias } }))
    setSelectedClientId(null)
    setTab('consult')
  }

  function openPlan(id?: string, alias?: string) {
    setSelectedClientId(null)
    onOpenPlan(id, alias)
  }

  function openContact(request: ContactRequest) {
    setSelectedClientId(null)
    setContactRequest(request)
  }

  function openMessage(request: MessageRequest) {
    setSelectedClientId(null)
    setMessageRequest(request)
  }

  function openInvite(contact: Contact) {
    setSelectedClientId(null)
    setContactRequest(null)
    setInviteRequest(contact)
  }

  useEffect(() => {
    try { localStorage.setItem('trust-code-cabinet-seen-v1', '1') } catch { /* Private mode can deny storage. */ }
  }, [])

  function openSetup() {
    setRevealOpen(true)
    setSetupOpen(true)
  }

  function startPull(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0]
    const target = event.target instanceof Element ? event.target : null
    const inPullZone = Boolean(target?.closest('.cabinet-topline, .cabinet-pull-handle'))
    if (!touch || !inPullZone || window.scrollY > 2) return
    touchStart.current = { x: touch.clientX, y: touch.clientY }
    touchTravel.current = 0
  }

  function movePull(event: TouchEvent<HTMLDivElement>) {
    const start = touchStart.current
    const touch = event.touches[0]
    if (!start || !touch) return
    const vertical = touch.clientY - start.y
    const horizontal = touch.clientX - start.x
    if (Math.abs(horizontal) > Math.abs(vertical)) {
      touchStart.current = null
      setPullDistance(0)
      return
    }
    touchTravel.current = Math.max(0, vertical)
    setPullDistance(Math.min(112, Math.max(0, vertical) * 0.65))
  }

  function finishPull() {
    if (touchTravel.current >= 110) openSetup()
    touchStart.current = null
    touchTravel.current = 0
    setPullDistance(0)
  }

  return <div
    ref={cabinetRef}
    className={`page cabinet-page cabinet-${state.workStyle} ${pullDistance ? 'is-pulling' : ''}`}
    style={{ '--cabinet-pull': `${pullDistance}px` } as CSSProperties}
    onTouchStart={startPull}
    onTouchMove={movePull}
    onTouchEnd={finishPull}
    onTouchCancel={finishPull}
  >
    <section id="cabinet-mode-panel" className={`cabinet-reveal ${revealOpen ? 'open' : ''}`} aria-label="Текущий режим кабинета" aria-hidden={!revealOpen && !pullDistance}>
      <button type="button" className="cabinet-current-mode" onClick={openSetup} aria-label="Изменить режим и настройки кабинета" tabIndex={revealOpen ? 0 : -1}>
        <span><small>Режим кабинета</small><strong>{personal ? 'Персональный' : 'Стандартный'}</strong></span>
        <span className="cabinet-mode-description">{personal ? workStyles[state.workStyle].title : 'Базовый состав'}</span>
        <span className="cabinet-mode-change">Настроить <ChevronRight size={16} /></span>
      </button>
    </section>

    <header className="cabinet-topline">
      <div className="cabinet-title-block"><CabinetPhoto photoKey={state.profile.photoKey} className="cabinet-title-photo" /><div><span className="eyebrow">{today}</span><h1>Мой кабинет</h1></div></div>
      <button type="button" className="icon-button" onClick={openSetup} aria-label="Настроить кабинет"><Settings2 size={19} /></button>
    </header>

    <div className="cabinet-tabs cabinet-tabs-new" role="tablist" aria-label="Разделы кабинета">{tabs.map(item => <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}><item.icon size={17} /><span>{item.label}</span></button>)}</div>
    <button type="button" className="cabinet-pull-handle" onClick={() => setRevealOpen(value => !value)} aria-expanded={revealOpen} aria-controls="cabinet-mode-panel"><span aria-hidden="true" /><small>{pullDistance ? 'Отпустите, чтобы открыть настройку' : 'Потянуть вниз · режим кабинета'}</small><ChevronDown size={15} /></button>

    {tab === 'home' && <CabinetHome
      onOpenPlan={openPlan}
      onStartConsult={startConsult}
      onOpenClient={setSelectedClientId}
      onAddClient={() => setAddOpen(true)}
      onAddContact={(alias, date) => openContact({ alias, date })}
      onEditContact={contact => openContact({ contact })}
      onMessage={openMessage}
      onInvite={openInvite}
      onOpenCalendar={() => setTab('calendar')}
      onOpenDocuments={() => setTab('documents')}
      onOpenEconomy={() => setEconomyOpen(true)}
      onSetup={openSetup}
    />}
    {tab === 'calendar' && <CabinetCalendar onAddContact={(alias, date) => openContact({ alias, date })} onEditContact={contact => openContact({ contact })} onInvite={openInvite} onOpenPlan={openPlan} />}
    {tab === 'consult' && <Consultation embedded onOpenPlan={openPlan} />}
    {tab === 'documents' && <section className="cabinet-section cabinet-documents-page page-enter"><div className="cabinet-section-heading"><div><span className="kicker">Готовые материалы</span><h2>Схемы ухода</h2><p>Откройте документ, чтобы изменить, скачать или поделиться.</p></div><button type="button" className="primary-button" onClick={() => openPlan()}><Plus size={17} /> Новая схема</button></div>{state.plans.length ? <div className="cabinet-document-list">{[...state.plans].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(plan => <button type="button" key={plan.id} onClick={() => openPlan(plan.id)}><FileText size={21} /><span><strong>{plan.clientAlias}</strong><small>{plan.items.length} {plan.items.length === 1 ? 'средство' : plan.items.length < 5 ? 'средства' : 'средств'} · {new Date(plan.createdAt).toLocaleDateString('ru-RU')}</small></span><ChevronRight size={18} /></button>)}</div> : <div className="cabinet-empty cabinet-empty-large"><FileText size={34} /><h3>Документов пока нет</h3><p>Соберите первую схему из средств, которые уже есть на «Витрине».</p><button type="button" className="primary-button" onClick={() => openPlan()}><FilePlus2 size={17} /> Создать схему</button></div>}</section>}

    <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Быстрая запись" description="Достаточно псевдонима. Остальное можно добавить позже."><QuickClientForm onDone={id => { setAddOpen(false); setSelectedClientId(id) }} /></Modal>
    {selectedClient && <ClientDetail key={selectedClient.id} client={selectedClient} onClose={() => setSelectedClientId(null)} onStartConsult={startConsult} onOpenPlan={openPlan} onAddContact={alias => openContact({ alias })} onEditContact={contact => openContact({ contact })} onMessage={openMessage} />}
    <Modal open={contactRequest !== null} onClose={() => setContactRequest(null)} title={contactRequest?.contact ? 'Изменить контакт' : 'Новый контакт'} description="Дата и канал должны быть согласованы с клиентом">{contactRequest && <ContactForm key={contactRequest.contact?.id || `${contactRequest.alias}-${contactRequest.date}`} contact={contactRequest.contact} initialAlias={contactRequest.alias} initialDate={contactRequest.date} onDone={() => setContactRequest(null)} onInvite={openInvite} />}</Modal>
    <MessageComposer request={messageRequest} onClose={() => setMessageRequest(null)} />
    <InviteComposer contact={inviteRequest} onClose={() => setInviteRequest(null)} />
    <EconomyCalculator key={String(economyOpen)} open={economyOpen} onClose={() => setEconomyOpen(false)} />
    <Modal open={setupOpen} onClose={() => setSetupOpen(false)} title="Настройка кабинета" description="Стиль и поля меняются отдельно от обучения" wide><Personalization onComplete={mode => { setSetupOpen(false); setRevealOpen(false); setTab('home'); toast.success(mode === 'personal' ? 'Персональный кабинет обновлён' : 'Стандартный кабинет включён') }} onCancel={() => setSetupOpen(false)} /></Modal>
  </div>
}

function QuickClientForm({ onDone }: { onDone: (id: string) => void }) {
  const { update } = useAppState()
  const [alias, setAlias] = useState('')
  const [error, setError] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!alias.trim()) {
      setError('Введите имя или псевдоним.')
      return
    }
    const client = {
      id: uid('client'), alias: alias.trim(), preferences: [], currentCare: '', budget: '', ingredients: '', notes: '', createdAt: new Date().toISOString(),
    }
    update(current => ({ ...current, clients: [client, ...current.clients] }))
    toast.success('Рабочая карта создана')
    onDone(client.id)
  }

  return <form className="form-stack" onSubmit={submit}><div className="field"><label htmlFor="quick-client-alias">Псевдоним клиента</label><input id="quick-client-alias" className="text-input" value={alias} onChange={event => { setAlias(event.target.value); setError('') }} placeholder="Например, Анна К." maxLength={80} autoFocus /></div><p className="privacy-note">Не вносите паспортные данные, диагнозы и подробный анамнез. Для рабочей связи достаточно узнаваемого псевдонима.</p>{error && <p className="form-error" role="alert">{error}</p>}<button type="submit" className="primary-button"><UserPlus size={17} /> Создать и открыть карту</button></form>
}
