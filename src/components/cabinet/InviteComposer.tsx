import { useEffect, useState } from 'react'
import { CalendarPlus, Check, Copy, Download, ExternalLink, MapPin, Send } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../Modal'
import { copyText, shareFileWithText } from '../../platform'
import { useAppState } from '../../state'
import type { Contact } from '../../types'
import { cabinetAddress, cabinetMapUrl, contactIcs, downloadInvitationIcs, formatDay, invitationText, parseGeoPoint } from './cabinet-utils'

export function InviteComposer({ contact, onClose }: { contact: Contact | null; onClose: () => void }) {
  const { state } = useAppState()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (contact) setText(invitationText(contact, state.profile))
    setBusy(false)
  }, [contact, state.profile])

  if (!contact) return <Modal open={false} onClose={onClose} title="Приглашение клиенту"><span /></Modal>

  const mapUrl = contact.remote ? '' : cabinetMapUrl(state.profile)
  const address = contact.remote ? '' : cabinetAddress(state.profile)
  const exactPoint = contact.remote ? null : parseGeoPoint(state.profile.map)

  async function copy() {
    try {
      await copyText(text)
      toast.success('Текст приглашения скопирован')
    } catch {
      toast.error('Не удалось скопировать. Выделите текст и скопируйте вручную.')
    }
  }

  async function downloadCalendar() {
    if (!contact) return
    try {
      const result = await downloadInvitationIcs(contact, state.profile)
      toast.success(result === 'shared' ? 'Открыто системное меню отправки календаря' : 'Файл календаря скачан. Откройте его, чтобы добавить событие.')
    } catch {
      toast.error('Не удалось подготовить файл календаря.')
    }
  }

  async function share() {
    if (!contact || !text.trim()) return
    setBusy(true)
    try {
      const ics = contactIcs(contact, state.profile, true)
      const filename = `Приглашение — ${contact.date}.ics`
      const result = await shareFileWithText(
        `Приглашение для ${contact.alias}`,
        text,
        new Blob([ics], { type: 'text/calendar;charset=utf-8' }),
        filename,
      )
      toast.success(result === 'shared' ? 'Приглашение и календарь подготовлены к отправке' : 'Календарь скачан, текст скопирован')
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast.error('Не удалось поделиться. Скачайте календарь и скопируйте текст отдельно.')
    } finally {
      setBusy(false)
    }
  }

  return <Modal open onClose={onClose} title="Приглашение клиенту" description="Дата, адрес, карта и календарное событие. Автоматической отправки нет.">
    <div className="invite-composer">
      <div className="invite-summary">
        <div><span>Кому</span><strong>{contact.alias}</strong></div>
        <div><span>Когда</span><strong>{formatDay(contact.date, true)} · {contact.time}</strong></div>
        <div><span>Формат</span><strong>{contact.remote ? 'Дистанционно' : address ? 'Личная встреча' : 'Адрес не указан'}</strong></div>
      </div>

      {contact.remote ? <p className="privacy-note">Для дистанционного контакта адрес, примечание и геометка не добавляются ни в сообщение, ни в календарный файл.</p> : <div className="invite-location">
        <MapPin size={20} strokeWidth={1.5} />
        <div>
          <strong>{address || 'Добавьте адрес кабинета в настройках'}</strong>
          <p>{exactPoint ? 'Проверенные координаты: в сообщении будет маршрут до точки.' : mapUrl ? 'Без координат используется поиск адреса в Яндекс Картах — безопаснее, чем маршрут в непроверенную точку.' : 'Можно отправить приглашение и без карты. Адрес и координаты задаются в Настройках → «Кабинет».'}</p>
          {mapUrl && <a href={mapUrl} target="_blank" rel="noreferrer">Проверить карту <ExternalLink size={14} /></a>}
        </div>
      </div>}

      <div className="field"><label htmlFor="invite-message">Редактируемый текст</label><textarea id="invite-message" className="text-area message-text" value={text} onChange={event => setText(event.target.value)} maxLength={2400} /></div>
      <p className="privacy-note">Проверьте дату, адрес и текст. Сообщение уйдёт только после вашего отдельного действия в выбранном приложении.</p>
      <div className="modal-actions invite-actions">
        <button type="button" className="primary-button" onClick={share} disabled={busy || !text.trim()}>{busy ? <Check size={17} /> : <Send size={17} />} {busy ? 'Открываем…' : 'Поделиться с календарём'}</button>
        <button type="button" className="outline-button" onClick={copy} disabled={!text.trim()}><Copy size={17} /> Копировать текст</button>
        <button type="button" className="outline-button" onClick={downloadCalendar}><Download size={17} /> Скачать .ics</button>
      </div>
      <p className="field-hint"><CalendarPlus size={14} /> Если телефон не поддерживает отправку файла, приложение скачает .ics и отдельно откроет текст для отправки.</p>
    </div>
  </Modal>
}
