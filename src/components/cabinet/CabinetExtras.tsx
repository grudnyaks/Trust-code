import { useRef, useState } from 'react'
import { Calculator, Check, Download, HardDrive, RotateCcw, Upload } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../Modal'
import { downloadAppBackup, readAppBackup } from '../../backup'
import { defaultEconomy } from '../../data'
import { useAppState } from '../../state'
import type { CabinetEconomy } from '../../types'
import { monthKey, monthStats, plural, weekTouches } from './cabinet-utils'

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 })

export function MonthOverview({ onOpenCalendar }: { onOpenCalendar: () => void }) {
  const { state } = useAppState()
  const stats = monthStats(state)
  const now = new Date()
  const previous = monthStats(state, monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)))
  const touches = weekTouches(state)
  const goal = 5
  const progress = Math.min(100, Math.round(touches / goal * 100))
  const items = [
    { value: stats.visits, delta: stats.visits - previous.visits, label: plural(stats.visits, 'встреча', 'встречи', 'встреч') },
    { value: stats.newClients, delta: stats.newClients - previous.newClients, label: plural(stats.newClients, 'новый клиент', 'новых клиента', 'новых клиентов') },
    { value: stats.contacts, delta: stats.contacts - previous.contacts, label: plural(stats.contacts, 'контакт', 'контакта', 'контактов') },
    { value: stats.repeats, delta: stats.repeats - previous.repeats, label: plural(stats.repeats, 'повторная покупка', 'повторные покупки', 'повторных покупок') },
  ]
  return <section className="cab-month" aria-labelledby="cab-month-title">
    <div className="cab-section-heading"><div><span className="kicker">Рабочий ритм</span><h2 id="cab-month-title">Мой месяц</h2></div><button type="button" className="text-button" onClick={onOpenCalendar}>Открыть календарь</button></div>
    <div className="cab-stat-grid">{items.map(item => <div key={item.label}><strong>{item.value}</strong><span>{item.label}</span><small className={item.delta > 0 ? 'positive' : item.delta < 0 ? 'negative' : ''}>{item.delta > 0 ? `+${item.delta}` : item.delta} к прошлому месяцу</small></div>)}</div>
    <div className="cab-week-goal">
      <div><span>Цель недели</span><strong>{touches} из {goal} касаний</strong></div>
      <div className="cab-progress" role="progressbar" aria-label="Цель недели" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(touches, goal)}><span style={{ width: `${progress}%` }} /></div>
      <p>{touches >= goal ? 'Недельный ритм выполнен. Без обязательных рассылок — только реальные встречи и завершённые согласованные контакты.' : `Осталось ${goal - touches} ${plural(goal - touches, 'касание', 'касания', 'касаний')}. Учитываются записи встреч и завершённые контакты с понедельника.`}</p>
    </div>
  </section>
}

export function EconomyCalculator({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, update } = useAppState()
  const [draft, setDraft] = useState<CabinetEconomy>(state.economy)
  const current = draft.clients * draft.currentPercent / 100 * draft.averageCheck
  const target = draft.clients * draft.goalPercent / 100 * draft.averageCheck
  const income = (value: number) => value * draft.incomePercent / 100
  const monthlyDifference = Math.max(0, income(target - current))

  function patch<K extends keyof CabinetEconomy>(key: K, value: CabinetEconomy[K]) {
    setDraft(previous => ({ ...previous, [key]: value }))
  }

  function save() {
    update(current => ({ ...current, economy: draft }))
    toast.success('Параметры расчёта сохранены')
    onClose()
  }

  const fields: { key: keyof CabinetEconomy; label: string; min: number; max: number; step: number; suffix: string }[] = [
    { key: 'clients', label: 'Клиентов в работе', min: 5, max: 200, step: 1, suffix: 'чел.' },
    { key: 'currentPercent', label: 'Покупают домашний уход сейчас', min: 0, max: 100, step: 1, suffix: '%' },
    { key: 'goalPercent', label: 'Желаемая доля', min: 0, max: 100, step: 1, suffix: '%' },
    { key: 'averageCheck', label: 'Средний чек домашнего ухода', min: 1000, max: 20000, step: 500, suffix: '₽' },
    { key: 'incomePercent', label: 'Ваш доход от чека', min: 5, max: 60, step: 1, suffix: '%' },
  ]

  return <Modal open={open} onClose={onClose} title="Экономика домашнего ухода" description="Ориентировочная модель, а не обещание дохода" wide>
    <div className="econ-layout">
      <div className="econ-fields">{fields.map(field => <div className="field" key={field.key}><label htmlFor={`economy-${field.key}`}>{field.label}</label><div className="econ-input"><input id={`economy-${field.key}`} className="text-input" type="number" inputMode="decimal" min={field.min} max={field.max} step={field.step} value={draft[field.key]} onChange={event => patch(field.key, Math.max(field.min, Math.min(field.max, Number(event.target.value) || field.min)))} /><span>{field.suffix}</span></div></div>)}</div>
      <div className="econ-result" aria-live="polite">
        <span className="kicker">При выбранных параметрах</span>
        <div className="econ-compare"><div><span>Сейчас</span><strong>{money.format(income(current))}</strong><small>доход в месяц</small></div><div><span>При цели</span><strong>{money.format(income(target))}</strong><small>доход в месяц</small></div></div>
        <div className="econ-difference"><span>Потенциальная разница</span><strong>+{money.format(monthlyDifference)} <small>/ месяц</small></strong><p>+{money.format(monthlyDifference * 12)} за двенадцать месяцев при неизменных параметрах.</p></div>
        <p className="privacy-note">Расчёт показывает только математическую модель. Реальный результат зависит от потребностей клиентов, добровольных решений, ассортимента и условий вашей работы.</p>
      </div>
    </div>
    <div className="modal-actions split-actions"><button type="button" className="text-button" onClick={() => setDraft({ ...defaultEconomy })}><RotateCcw size={16} /> Исходные значения</button><button type="button" className="primary-button" onClick={save}>Сохранить расчёт <Check size={17} /></button></div>
  </Modal>
}

export function BackupPanel() {
  const { state, update } = useAppState()
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function exportData() {
    setBusy(true)
    try {
      const lastBackupAt = await downloadAppBackup(state)
      update({ lastBackupAt })
      toast.success('Резервная копия подготовлена')
    } catch {
      toast.error('Не удалось создать резервную копию.')
    } finally {
      setBusy(false)
    }
  }

  async function importData(file?: File) {
    if (!file) return
    setBusy(true)
    try {
      const restored = await readAppBackup(file)
      update(current => ({ ...restored.state, theme: restored.theme || current.theme }))
      toast.success('Данные и фотографии восстановлены')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось прочитать файл.')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return <section className="cab-backup" aria-labelledby="cab-backup-title">
    <div className="cab-backup-icon"><HardDrive size={23} strokeWidth={1.35} /></div>
    <div><span className="kicker">Локальные данные</span><h2 id="cab-backup-title">Резервная копия</h2><p>Схемы, клиенты, контакты, записи встреч и фотографии собираются в один JSON-файл. Синхронизации между устройствами нет.</p><small>{state.lastBackupAt ? `Последний экспорт: ${new Date(state.lastBackupAt).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : 'На этом устройстве экспорт ещё не выполнялся'}</small></div>
    <div className="cab-backup-actions"><button type="button" className="outline-button" disabled={busy} onClick={exportData}><Download size={17} /> Скачать копию</button><button type="button" className="text-button" disabled={busy} onClick={() => fileRef.current?.click()}><Upload size={17} /> Восстановить из файла</button><input ref={fileRef} className="visually-hidden" type="file" accept="application/json,.json" disabled={busy} onChange={event => importData(event.target.files?.[0])} aria-label="Файл резервной копии" /></div>
  </section>
}

export function EconomyTeaser({ onOpen }: { onOpen: () => void }) {
  return <section className="cab-economy-teaser"><div><span className="kicker">Планирование</span><h2>Экономика ухода</h2><p>Сопоставьте текущую и желаемую долю клиентов с домашним уходом. Без давления и обещаний результата.</p></div><button type="button" className="outline-button" onClick={onOpen}><Calculator size={17} /> Открыть калькулятор</button></section>
}
