import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, FileDown, MessageSquareText, Plus, Send, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import Modal from './Modal'
import ProductPhoto from './ProductPhoto'
import { StoredPhoto } from './CabinetPhoto'
import { nextWeek } from '../data'
import { downloadPagedPdf, formatDate, shareElementImage, shareText } from '../platform'
import { uid, useAppState } from '../state'
import type { CarePlanItem, Product } from '../types'

function localDate(): string {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function defaultDailyUse(product: Product): number {
  if (product.category === 'Очищение') return 2
  if (product.category === 'Сыворотка') return 1
  return 1
}

interface CarePlanProps {
  open: boolean
  planId?: string
  initialAlias?: string
  onClose: () => void
}

export default function CarePlan({ open, planId, initialAlias = '', onClose }: CarePlanProps) {
  const { state, update } = useAppState()
  const [editingId, setEditingId] = useState<string | undefined>(planId)
  const [clientAlias, setClientAlias] = useState('')
  const [items, setItems] = useState<CarePlanItem[]>([])
  const [generalNote, setGeneralNote] = useState('Используйте средства в указанном порядке. Если появится дискомфорт или схема покажется непонятной, напишите мне.')
  const [nextContact, setNextContact] = useState('')
  const [contactConsent, setContactConsent] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState('')
  const [preview, setPreview] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const documentRef = useRef<HTMLDivElement>(null)
  const pdfPagesRef = useRef<(HTMLElement | null)[]>([])

  useEffect(() => {
    if (!open) return
    const existing = planId ? state.plans.find(plan => plan.id === planId) : undefined
    setEditingId(existing?.id)
    setClientAlias(existing?.clientAlias || initialAlias || state.draft.clientAlias || '')
    setItems(existing?.items.map(item => {
      const product = state.products.find(entry => entry.id === item.productId)
      return {
        ...item,
        supplyStart: item.supplyStart || existing.createdAt.slice(0, 10),
        dailyUse: item.dailyUse || (product ? defaultDailyUse(product) : 1),
      }
    }) || [])
    setGeneralNote(existing?.generalNote || 'Используйте средства в указанном порядке. Если появится дискомфорт или схема покажется непонятной, напишите мне.')
    setNextContact(existing?.nextContactDate || '')
    setContactConsent(Boolean(existing?.nextContactDate))
    setPreview(false)
    setError('')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, planId])

  function addItem() {
    if (!selectedProduct) return
    const product = state.products.find(item => item.id === selectedProduct)
    if (!product || items.some(item => item.productId === product.id)) return
    setItems(current => [...current, {
      productId: product.id,
      amount: product.portion || 'По необходимости',
      frequency: product.regimen || 'По схеме',
      note: product.comment,
      supplyStart: localDate(),
      dailyUse: defaultDailyUse(product),
    }])
    setSelectedProduct('')
    setError('')
  }

  function patchItem(productId: string, patch: Partial<CarePlanItem>) {
    setItems(current => current.map(item => item.productId === productId ? { ...item, ...patch } : item))
  }

  function savePlan(showPreview: boolean) {
    if (!clientAlias.trim()) { setError('Укажите имя или псевдоним клиента.'); return }
    if (!items.length) { setError('Добавьте хотя бы одно средство.'); return }
    if (nextContact && !contactConsent) { setError('Подтвердите согласие клиента на следующий контакт или уберите дату.'); return }
    const id = editingId || uid('plan')
    update(current => {
      const previous = editingId ? current.plans.find(plan => plan.id === editingId) : undefined
      let contactId = previous?.contactId
      if (!contactId && previous?.nextContactDate) {
        contactId = current.contacts.find(contact => contact.alias === previous.clientAlias && contact.date === previous.nextContactDate && contact.reason === 'Уточнить комфорт и применимость схемы ухода')?.id
      }
      let contacts = current.contacts
      if (nextContact) {
        contactId = contactId || uid('contact')
        const previousContact = current.contacts.find(contact => contact.id === contactId)
        const status = previousContact?.status === 'done' && previous?.nextContactDate === nextContact ? 'done' as const : 'planned' as const
        const linkedContact = { id: contactId, alias: clientAlias.trim(), date: nextContact, time: '12:00', reason: 'Уточнить комфорт и применимость схемы ухода', channel: 'Согласованный канал', status, kind: 'followup' as const, completedAt: previousContact?.completedAt, createdAt: previousContact?.createdAt || new Date().toISOString() }
        contacts = current.contacts.some(contact => contact.id === contactId)
          ? current.contacts.map(contact => contact.id === contactId ? linkedContact : contact)
          : [...current.contacts, linkedContact]
      } else if (contactId) {
        contacts = current.contacts.map(contact => contact.id === contactId && contact.status === 'planned' ? { ...contact, status: 'cancelled' as const } : contact)
      }
      const plan = {
        id,
        clientAlias: clientAlias.trim(),
        items,
        generalNote: generalNote.trim(),
        status: previous?.status || 'active' as const,
        nextContactDate: nextContact || undefined,
        contactId: nextContact ? contactId : undefined,
        specialistName: state.profile.name,
        specialistContact: state.profile.contact,
        plaque: state.profile.plaque,
        createdAt: previous?.createdAt || new Date().toISOString(),
      }
      return {
        ...current,
        plans: editingId ? current.plans.map(item => item.id === editingId ? plan : item) : [...current.plans, plan],
        contacts,
      }
    })
    setEditingId(id)
    setError('')
    if (showPreview) {
      setPreview(true)
      requestAnimationFrame(() => document.querySelector('.modal-body')?.scrollTo({ top: 0, behavior: 'smooth' }))
    } else {
      toast.success('Схема сохранена на этом устройстве')
      onClose()
    }
  }

  async function exportImage() {
    if (!documentRef.current || busy) return
    setBusy(true)
    try {
      const result = await shareElementImage(documentRef.current, `Схема ухода — ${clientAlias}.png`)
      toast.success(result === 'shared' ? 'Открыто системное меню отправки' : 'Изображение скачано')
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast.error('Не удалось подготовить изображение. Попробуйте скачать PDF.')
    } finally { setBusy(false) }
  }

  async function exportPdf() {
    const pages = pdfPagesRef.current.slice(0, Math.max(1, Math.ceil(items.length / 3))).filter((page): page is HTMLElement => Boolean(page))
    if (!pages.length || busy) return
    setBusy(true)
    try {
      const result = await downloadPagedPdf(pages, `Схема ухода — ${clientAlias}.pdf`)
      toast.success(result === 'shared' ? 'Открыто системное меню отправки PDF' : `PDF скачан: ${pages.length} ${pages.length === 1 ? 'страница A4' : 'страницы A4'}`)
    } catch { toast.error('Не удалось создать постраничный PDF.') }
    finally { setBusy(false) }
  }

  function planText(): string {
    const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
    return [
      'Персональная схема домашнего ухода',
      `Для: ${clientAlias}`,
      date,
      '',
      ...items.map((item, index) => {
        const product = state.products.find(p => p.id === item.productId)
        return `${index + 1}. ${product?.brand || ''} ${product?.name || 'Средство'}\n${item.amount} · ${item.frequency}${item.note ? `\n${item.note}` : ''}`
      }),
      '',
      generalNote,
      nextContact ? `\nСледующий согласованный контакт: ${formatDate(nextContact)}` : '',
      `\n${state.profile.name}\n${state.profile.contact}\n${state.profile.plaque}`,
    ].join('\n')
  }

  async function exportText() {
    if (busy) return
    setBusy(true)
    try {
      const result = await shareText('Персональная схема домашнего ухода', planText())
      toast.success(result === 'shared' ? 'Открыто системное меню отправки текста' : 'Текст схемы скопирован')
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast.error('Не удалось подготовить текст. Попробуйте ещё раз.')
    } finally { setBusy(false) }
  }

  return <Modal open={open} onClose={onClose} title={preview ? 'Схема готова' : editingId ? 'Редактировать схему' : 'Новая схема ухода'} description={preview ? 'Проверьте материал перед отправкой клиенту' : 'Только применимая информация, без обязательного INCI'} wide>
    {!preview ? <div className="plan-editor">
      <div className="form-grid two-columns">
        <div className="field"><label htmlFor="plan-client">Для кого</label><input id="plan-client" className="text-input" value={clientAlias} onChange={e => { setClientAlias(e.target.value); setError('') }} placeholder="Имя или псевдоним" maxLength={80} /></div>
        <div className="field"><label htmlFor="plan-product">Добавить средство</label><div className="input-action"><select id="plan-product" className="text-input" value={selectedProduct} onChange={e => setSelectedProduct(e.target.value)}><option value="">Выберите из витрины</option>{state.products.filter(product => !items.some(item => item.productId === product.id)).map(product => <option key={product.id} value={product.id}>{product.brand} · {product.name}</option>)}</select><button className="small-button" onClick={addItem} disabled={!selectedProduct} aria-label="Добавить выбранное средство"><Plus size={18} /></button></div></div>
      </div>
      {!state.products.length && <p className="form-error">Сначала добавьте средство во «Витрине».</p>}
      <div className="plan-items">
        {items.map((item, index) => {
          const product = state.products.find(p => p.id === item.productId)
          if (!product) return null
          return <article className="plan-item" key={item.productId}>
            <div className="plan-item-heading"><span className="item-number">{String(index + 1).padStart(2, '0')}</span><ProductPhoto photoKey={product.photoKey} name={product.name} /><div><h3>{product.name}</h3><p>{product.brand} · {product.volume}</p></div><button className="icon-button" onClick={() => setItems(current => current.filter(entry => entry.productId !== item.productId))} aria-label={`Убрать ${product.name} из схемы`}><Trash2 size={17} /></button></div>
            <div className="form-grid two-columns">
              <div className="field"><label htmlFor={`amount-${item.productId}`}>Количество</label><input id={`amount-${item.productId}`} className="text-input" value={item.amount} onChange={e => patchItem(item.productId, { amount: e.target.value })} maxLength={80} /></div>
              <div className="field"><label htmlFor={`frequency-${item.productId}`}>Режим</label><input id={`frequency-${item.productId}`} className="text-input" value={item.frequency} onChange={e => patchItem(item.productId, { frequency: e.target.value })} maxLength={100} /></div>
            </div>
            <div className="form-grid two-columns supply-fields">
              <div className="field"><label htmlFor={`supply-start-${item.productId}`}>Начало использования</label><input id={`supply-start-${item.productId}`} type="date" className="text-input" value={item.supplyStart || localDate()} onChange={e => patchItem(item.productId, { supplyStart: e.target.value })} /></div>
              <div className="field"><label htmlFor={`daily-use-${item.productId}`}>Расход, мл или г в день</label><input id={`daily-use-${item.productId}`} type="number" inputMode="decimal" min="0.1" max="10000" step="0.1" className="text-input" value={item.dailyUse || 1} onChange={e => patchItem(item.productId, { dailyUse: Math.max(0.1, Number(e.target.value) || 1) })} /><span className="field-hint">Для приблизительного напоминания о повторной покупке</span></div>
            </div>
            <div className="field"><label htmlFor={`note-${item.productId}`}>Комментарий</label><input id={`note-${item.productId}`} className="text-input" value={item.note} onChange={e => patchItem(item.productId, { note: e.target.value })} placeholder="Порядок или способ нанесения" maxLength={240} /></div>
          </article>
        })}
      </div>
      <div className="field"><label htmlFor="plan-note">Общий комментарий</label><textarea id="plan-note" className="text-input textarea" value={generalNote} onChange={e => setGeneralNote(e.target.value)} maxLength={600} /></div>
      <div className="next-contact-fields"><div className="field"><label htmlFor="plan-contact">Следующий контакт · необязательно</label><input id="plan-contact" type="date" className="text-input" value={nextContact} min={nextWeek()} onChange={e => { setNextContact(e.target.value); setError(''); setContactConsent(false) }} /></div>{nextContact && <label className="check-row"><input type="checkbox" checked={contactConsent} onChange={e => { setContactConsent(e.target.checked); setError('') }} /><span>Клиент согласился на контакт в эту дату</span></label>}</div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions split-actions"><button className="outline-button" onClick={() => savePlan(false)}>Сохранить без предпросмотра</button><button className="primary-button" onClick={() => savePlan(true)}>Показать схему <ArrowRight size={18} /></button></div>
    </div> : <div className="plan-preview-wrap">
      <div className="care-document" ref={documentRef}>
        <header><span>Персональная схема</span><span>Домашний уход</span></header>
        <div className="document-title"><span className="eyebrow">Рекомендации специалиста</span><h2>{clientAlias}</h2><p>{new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</p></div>
        <div className="document-items">{items.map((item, index) => {
          const product = state.products.find(p => p.id === item.productId)
          if (!product) return null
          return <div className="document-item" key={item.productId}><span>{String(index + 1).padStart(2, '0')}</span><div><h3>{product.name}</h3><small>{product.brand} · {product.volume}</small><p><strong>{item.amount}</strong> · {item.frequency}</p>{item.note && <p>{item.note}</p>}</div></div>
        })}</div>
        {generalNote && <p className="document-note">{generalNote}</p>}
        {nextContact && <p className="document-contact">Следующий согласованный контакт: <strong>{formatDate(nextContact)}</strong></p>}
        <footer className="document-plaque"><div className="document-specialist"><StoredPhoto photoKey={state.profile.specialistPhotoKey} className="document-specialist-photo" alt={`Фото специалиста: ${state.profile.name}`} /><div><small>Ваш специалист</small><strong>{state.profile.name}</strong><span>{state.profile.contact}</span></div></div><p>{state.profile.plaque}</p></footer>
      </div>
      <div className="care-pdf-source" aria-hidden="true">{Array.from({ length: Math.max(1, Math.ceil(items.length / 3)) }, (_, pageIndex) => {
        const pageItems = items.slice(pageIndex * 3, pageIndex * 3 + 3)
        const pageCount = Math.max(1, Math.ceil(items.length / 3))
        const lastPage = pageIndex === pageCount - 1
        return <section className="care-document care-pdf-page" key={pageIndex} ref={element => { pdfPagesRef.current[pageIndex] = element }}>
          <header><span>Персональная схема</span><span>{pageIndex + 1} / {pageCount}</span></header>
          <div className="document-title"><span className="eyebrow">Домашний уход</span><h2>{clientAlias}</h2><p>{pageIndex === 0 ? new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()) : 'Продолжение рекомендаций'}</p></div>
          <div className="document-items">{pageItems.map((item, itemIndex) => {
            const product = state.products.find(p => p.id === item.productId)
            if (!product) return null
            const index = pageIndex * 3 + itemIndex
            return <div className="document-item" key={item.productId}><span>{String(index + 1).padStart(2, '0')}</span><div><h3>{product.name}</h3><small>{product.brand} · {product.volume}</small><p><strong>{item.amount}</strong> · {item.frequency}</p>{item.note && <p>{item.note}</p>}</div></div>
          })}</div>
          {lastPage && generalNote && <p className="document-note">{generalNote}</p>}
          {lastPage && nextContact && <p className="document-contact">Следующий согласованный контакт: <strong>{formatDate(nextContact)}</strong></p>}
          <footer className="document-plaque"><div className="document-specialist"><StoredPhoto photoKey={state.profile.specialistPhotoKey} className="document-specialist-photo" alt="" /><div><small>Ваш специалист</small><strong>{state.profile.name}</strong><span>{state.profile.contact}</span></div></div><p>{state.profile.plaque}</p></footer>
        </section>
      })}</div>
      <div className="export-actions" aria-label="Отправить схему клиенту"><button className="primary-button" disabled={busy} onClick={exportImage}><Send size={17} /> {busy ? 'Готовим…' : 'Картинкой'}</button><button className="outline-button" disabled={busy} onClick={exportText}><MessageSquareText size={17} /> Текстом</button><button className="outline-button" disabled={busy} onClick={exportPdf}><FileDown size={17} /> PDF</button></div>
      <button className="download-text-link" onClick={() => setPreview(false)} disabled={busy}><ArrowLeft size={16} /> Вернуться к редактированию</button>
      <p className="export-hint"><Check size={15} /> PDF состоит из отдельных страниц A4. В материалах клиента нет названия приложения; внизу — ваши фотография и контакты.</p>
    </div>}
  </Modal>
}
