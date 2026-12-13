import { useEffect, useState } from 'react'
import { Check, Copy, Send } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../Modal'
import { copyText, shareText } from '../../platform'
import { useAppState } from '../../state'
import { followupText, reminderText } from './cabinet-utils'

export interface MessageRequest {
  alias: string
  products?: string[]
}

type Tone = 'soft' | 'use' | 'visit'

const tones: { id: Tone; label: string; hint: string }[] = [
  { id: 'soft', label: 'Мягко', hint: 'Сначала забота и ощущения клиента' },
  { id: 'use', label: 'С пользой', hint: 'Коротко о схеме и следующем шаге' },
  { id: 'visit', label: 'С поводом', hint: 'Предложить обсудить уход или встречу' },
]

export function MessageComposer({ request, onClose }: { request: MessageRequest | null; onClose: () => void }) {
  const { state } = useAppState()
  const [tone, setTone] = useState<Tone>('soft')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const products = request?.products || []

  useEffect(() => {
    if (!request) return
    setTone('soft')
    setText(products.length
      ? reminderText(request.alias, products, 'soft', state.profile.name)
      : followupText(request.alias, 'soft', state.profile.name))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request])

  function chooseTone(next: Tone) {
    if (!request) return
    setTone(next)
    setText(products.length
      ? reminderText(request.alias, products, next, state.profile.name)
      : followupText(request.alias, next, state.profile.name))
  }

  async function copy() {
    if (!text.trim()) return
    try {
      await copyText(text)
      toast.success('Текст скопирован. Отправьте его вручную в согласованном канале.')
    } catch {
      toast.error('Не удалось скопировать. Выделите текст и скопируйте вручную.')
    }
  }

  async function share() {
    if (!text.trim()) return
    setBusy(true)
    try {
      const result = await shareText(`Сообщение для ${request?.alias || 'клиента'}`, text)
      toast.success(result === 'shared' ? 'Открыто системное меню отправки' : 'Текст скопирован')
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast.error('Не удалось открыть меню отправки. Скопируйте текст.')
    } finally {
      setBusy(false)
    }
  }

  return <Modal open={request !== null} onClose={onClose} title="Сообщение клиенту" description="Черновик можно изменить. Автоматической отправки нет.">
    {request && <div className="message-composer">
      <div className="message-recipient"><span>Кому</span><strong>{request.alias}</strong>{products.length > 0 && <small>По расчёту расхода: {products.join(', ')}</small>}</div>
      <div className="message-tones" role="tablist" aria-label="Тон сообщения">
        {tones.map(item => <button key={item.id} type="button" role="tab" aria-selected={tone === item.id} className={tone === item.id ? 'active' : ''} onClick={() => chooseTone(item.id)}>{item.label}</button>)}
      </div>
      <p className="message-tone-hint">{tones.find(item => item.id === tone)?.hint}. При смене тона редактируемый текст обновится.</p>
      <div className="field"><label htmlFor="client-message">Текст сообщения</label><textarea id="client-message" className="text-area message-text" value={text} onChange={event => setText(event.target.value)} maxLength={1800} /></div>
      <p className="privacy-note">Проверьте текст и канал связи. Сообщение уйдёт только после вашего отдельного действия в выбранном приложении.</p>
      <div className="modal-actions message-actions"><button type="button" className="outline-button" onClick={copy} disabled={!text.trim()}><Copy size={17} /> Копировать</button><button type="button" className="primary-button" onClick={share} disabled={busy || !text.trim()}>{busy ? <Check size={17} /> : <Send size={17} />} {busy ? 'Открываем…' : 'Поделиться'}</button></div>
    </div>}
  </Modal>
}
