import { useState, type FormEvent } from 'react'
import { Check, Send } from 'lucide-react'
import { toast } from 'sonner'
import { nextWeek } from '../data'
import { uid, useAppState } from '../state'
import type { Contact, ContactKind } from '../types'

interface ContactFormProps {
  initialAlias?: string
  initialDate?: string
  contact?: Contact
  onDone: () => void
  onInvite?: (contact: Contact) => void
}

const kindLabels: Record<ContactKind, string> = {
  followup: 'Сопровождение после консультации',
  reminder: 'Напоминание по договорённости',
  appointment: 'Запись на консультацию',
  visit: 'Повторная встреча',
}

export default function ContactForm({ initialAlias = '', initialDate, contact, onDone, onInvite }: ContactFormProps) {
  const { update } = useAppState()
  const [alias, setAlias] = useState(contact?.alias || initialAlias)
  const [date, setDate] = useState(contact?.date || initialDate || nextWeek())
  const [time, setTime] = useState(contact?.time || '12:00')
  const [reason, setReason] = useState(contact?.reason || 'Уточнить, насколько комфортна схема ухода')
  const [channel, setChannel] = useState(contact?.channel || 'Telegram')
  const [kind, setKind] = useState<ContactKind>(contact?.kind || 'followup')
  const [remote, setRemote] = useState(Boolean(contact?.remote))
  const [consent, setConsent] = useState(Boolean(contact))
  const [error, setError] = useState('')

  function save(): Contact | null {
    if (!alias.trim() || !reason.trim() || !date || !time) {
      setError('Заполните псевдоним, дату, время и цель контакта.')
      return null
    }
    if (!consent) {
      setError('Подтвердите, что клиент согласился на этот контакт.')
      return null
    }
    const saved: Contact = {
      id: contact?.id || uid('contact'),
      alias: alias.trim(),
      date,
      time,
      reason: reason.trim(),
      channel,
      kind,
      remote,
      status: contact?.status || 'planned',
      planId: contact?.planId,
      completedAt: contact?.completedAt,
      createdAt: contact?.createdAt || new Date().toISOString(),
      demo: contact?.demo,
    }
    update(current => ({
      ...current,
      contacts: contact
        ? current.contacts.map(item => item.id === contact.id ? saved : item)
        : [...current.contacts, saved],
    }))
    toast.success(contact ? 'Контакт обновлён' : 'Согласованный контакт сохранён')
    return saved
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (save()) onDone()
  }

  function invite() {
    const saved = save()
    if (saved && onInvite) onInvite(saved)
  }

  return <form className="form-stack" onSubmit={submit}>
    <div className="field"><label htmlFor="contact-alias">Имя или псевдоним</label><input id="contact-alias" className="text-input" value={alias} onChange={event => { setAlias(event.target.value); setError('') }} placeholder="Например, Марина" maxLength={80} /></div>
    <div className="form-grid two-columns">
      <div className="field"><label htmlFor="contact-date">Дата</label><input id="contact-date" type="date" className="text-input" value={date} onChange={event => { setDate(event.target.value); setError('') }} /></div>
      <div className="field"><label htmlFor="contact-time">Время</label><input id="contact-time" type="time" className="text-input" value={time} onChange={event => setTime(event.target.value)} /></div>
    </div>
    <div className="field"><label htmlFor="contact-kind">Тип события</label><select id="contact-kind" className="text-input" value={kind} onChange={event => setKind(event.target.value as ContactKind)}>{Object.entries(kindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
    <label className="check-row"><input type="checkbox" checked={remote} onChange={event => setRemote(event.target.checked)} /><span>Дистанционный контакт — без адреса и геометки в приглашении</span></label>
    <div className="field"><label htmlFor="contact-reason">Цель контакта</label><textarea id="contact-reason" className="text-input textarea" value={reason} onChange={event => { setReason(event.target.value); setError('') }} maxLength={300} /></div>
    <div className="field"><label htmlFor="contact-channel">Разрешённый канал</label><select id="contact-channel" className="text-input" value={channel} onChange={event => setChannel(event.target.value)}><option>Telegram</option><option>WhatsApp</option><option>Телефон</option><option>Лично</option><option>Согласованный канал</option><option>Другое</option></select></div>
    <label className="check-row"><input type="checkbox" checked={consent} onChange={event => { setConsent(event.target.checked); setError('') }} /><span>Клиент согласился на контакт в указанные дату и канал</span></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="modal-actions contact-form-actions"><button className="primary-button" type="submit">{contact ? 'Сохранить изменения' : 'Сохранить контакт'} <Check size={18} /></button>{onInvite && <button className="outline-button" type="button" onClick={invite}><Send size={17} /> Сохранить и пригласить</button>}</div>
  </form>
}
