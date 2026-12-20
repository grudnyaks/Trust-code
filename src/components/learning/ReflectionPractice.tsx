import { useState } from 'react'
import { Check, ChevronDown, Save, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useLearning } from '../../learning/state'
import { latestReflection } from '../../learning/review'
import type { LearningMaterial, ReflectionEntry } from '../../learning/types'

const criteria = [
  'Я ответил(а) на запрос и учёл ограничения человека',
  'Моя формулировка ясна, лишена давления и ложных обещаний',
  'Я обозначил(а) следующий шаг или свободу выбора',
]
const scoreLabels = ['Пока нет', 'Частично', 'Да']

interface ReflectionPracticeProps {
  material: LearningMaterial
  source?: 'material' | 'today'
  compact?: boolean
  onAssessed?: (entry: ReflectionEntry) => void
}

export function ReflectionPractice({ material, source = 'material', compact = false, onAssessed }: ReflectionPracticeProps) {
  const { state, update } = useLearning()
  const existing = latestReflection(state, material.id)
  const [answer, setAnswer] = useState(existing?.answer ?? '')
  const [scores, setScores] = useState<(number | null)[]>(existing?.scores ?? [null, null, null])
  const [entryId, setEntryId] = useState(existing?.id)
  const [draftSaved, setDraftSaved] = useState(Boolean(existing))
  const [assessed, setAssessed] = useState(Boolean(existing?.scores))
  const ready = answer.trim().length >= 20
  const allScored = scores.every(score => score !== null)

  function changeAnswer(value: string) {
    setAnswer(value)
    setEntryId(undefined)
    setDraftSaved(false)
    setAssessed(false)
  }

  function saveDraft() {
    if (!ready) return
    const now = new Date().toISOString()
    const id = entryId ?? `reflection-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const entry: ReflectionEntry = {
      id, materialId: material.id, answer: answer.trim(), scores: null,
      createdAt: entryId ? existing?.createdAt ?? now : now, updatedAt: now, source,
    }
    update(current => ({
      ...current,
      reflections: entryId
        ? current.reflections.map(item => item.id === entryId ? entry : item)
        : [...current.reflections, entry].slice(-200),
    }))
    setEntryId(id)
    setDraftSaved(true)
    setScores([null, null, null])
    toast.success('Формулировка сохранена на устройстве')
  }

  function saveAssessment() {
    if (!entryId || !draftSaved || !allScored) return
    const now = new Date().toISOString()
    const entry: ReflectionEntry = {
      id: entryId, materialId: material.id, answer: answer.trim(),
      scores: [scores[0]!, scores[1]!, scores[2]!],
      createdAt: entryId ? existing?.createdAt ?? now : now, updatedAt: now, source,
    }
    update(current => ({ ...current, reflections: current.reflections.map(item => item.id === entryId ? entry : item) }))
    setAssessed(true)
    toast.success('Самооценка добавлена в дневник')
    onAssessed?.(entry)
  }

  return <div className={`reflection-practice ${compact ? 'compact' : ''}`}>
    <label className="reflection-input">
      <span>Ваша формулировка</span>
      <textarea value={answer} onChange={event => changeAnswer(event.target.value)} maxLength={4000} rows={compact ? 5 : 6} placeholder="Напишите, что скажете клиенту: своими словами, без поиска идеального скрипта…" />
      <small>{answer.trim().length} / 4000 · минимум 20 символов</small>
    </label>
    <div className="reflection-save-row">
      <p>Ответ останется только на этом устройстве. Его не проверяет ИИ и не видит тренер.</p>
      <button className="outline-button" disabled={!ready} onClick={saveDraft}><Save size={17} /> Сохранить ответ</button>
    </div>

    <details className="reflection-guide">
      <summary>Сравнить с ориентиром <ChevronDown size={17} /></summary>
      <div><p>{material.principle}</p><ul>{material.steps.map(step => <li key={step.title}>{step.title}</li>)}</ul></div>
    </details>

    {(draftSaved || assessed) && <fieldset className="self-rubric">
      <legend>Короткая самооценка</legend>
      <p>Отметьте не «насколько ответ красивый», а что в нём действительно есть.</p>
      {criteria.map((criterion, index) => <div className="rubric-row" key={criterion}>
        <span>{criterion}</span>
        <div role="group" aria-label={criterion}>{scoreLabels.map((label, score) => <button type="button" key={label} className={scores[index] === score ? 'active' : ''} aria-pressed={scores[index] === score} onClick={() => { setScores(current => current.map((value, itemIndex) => itemIndex === index ? score : value)); setAssessed(false) }}>{label}</button>)}</div>
      </div>)}
      <div className="rubric-finish">
        <span>{allScored ? `Самооценка: ${scores.reduce<number>((sum, score) => sum + (score ?? 0), 0)} / 6` : 'Выберите оценку по каждому критерию'}</span>
        <button className="primary-button" disabled={!allScored} onClick={saveAssessment}>{assessed ? <Check size={17} /> : <Send size={17} />}{assessed ? 'Самооценка сохранена' : 'Сохранить самооценку'}</button>
      </div>
    </fieldset>}
  </div>
}
