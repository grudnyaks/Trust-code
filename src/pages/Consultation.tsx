import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleHelp, FileText, Plus } from 'lucide-react'
import Modal from '../components/Modal'
import ContactForm from '../components/ContactForm'
import { consultSteps, modeInfo } from '../data'
import { useAppState } from '../state'
import type { ConsultMode } from '../types'

const preferences = ['Коротко по делу', 'Интересуют составы', 'Ограниченный бюджет', 'Минимум средств', 'Нужен письменный план']

export default function Consultation({ onOpenPlan, embedded = false }: { onOpenPlan: (id?: string, alias?: string) => void; embedded?: boolean }) {
  const { state, update } = useAppState()
  const draft = state.draft
  const [modeModal, setModeModal] = useState<ConsultMode | null>(null)
  const [contactOpen, setContactOpen] = useState(false)
  const step = consultSteps[draft.step] || consultSteps[0]

  function patchDraft(patch: Partial<typeof draft>) {
    update(current => ({ ...current, draft: { ...current.draft, ...patch } }))
  }

  function updateNote(value: string) {
    update(current => ({ ...current, draft: { ...current.draft, notes: { ...current.draft.notes, [step.id]: value } } }))
  }

  function togglePreference(value: string) {
    const next = draft.preferences.includes(value) ? draft.preferences.filter(item => item !== value) : [...draft.preferences, value]
    patchDraft({ preferences: next })
  }

  return <div className={`${embedded ? 'embedded-consultation' : 'page'} consultation-page page-enter`}>
    {!embedded && <header className="page-heading">
      <div><span className="eyebrow">Рабочий сценарий</span><h1>Консультация</h1><p>Выберите форму разговора. Кабинет и ваши данные останутся на своих местах.</p></div>
      <button className="outline-button desktop-action" onClick={() => onOpenPlan(undefined, draft.clientAlias)}><FileText size={17} /> Сразу к схеме</button>
    </header>}

    <section className="mode-section" aria-labelledby="mode-title">
      <div className="section-label" id="mode-title">01 · Формат разговора</div>
      <div className="mode-grid">
        {(Object.keys(modeInfo) as ConsultMode[]).map(mode => <article className={`mode-option ${draft.mode === mode ? 'selected' : ''}`} key={mode}>
          <button className="mode-select" onClick={() => patchDraft({ mode })} aria-pressed={draft.mode === mode}>
            <span className="mode-check">{draft.mode === mode && <Check size={15} />}</span>
            <strong>{modeInfo[mode].title}</strong>
            <span>{modeInfo[mode].description}</span>
          </button>
          <button className="mode-info" onClick={() => setModeModal(mode)} aria-label={`Подробнее о режиме «${modeInfo[mode].title}»`}><CircleHelp size={16} /> Как это работает</button>
        </article>)}
      </div>
    </section>

    <section className="consult-workspace">
      <div className="section-label">02 · Договорённости</div>
      <div className="client-fields">
        <div className="field"><label htmlFor="client-alias">Имя или псевдоним клиента</label><input id="client-alias" className="text-input" value={draft.clientAlias} onChange={e => patchDraft({ clientAlias: e.target.value })} placeholder="Без лишних персональных данных" maxLength={80} /></div>
        <fieldset className="preference-field"><legend>Предпочтения, названные клиентом</legend><div className="preference-list">{preferences.map(item => <button type="button" key={item} className={draft.preferences.includes(item) ? 'preference active' : 'preference'} onClick={() => togglePreference(item)} aria-pressed={draft.preferences.includes(item)}>{item}</button>)}</div></fieldset>
      </div>

      <div className="consult-stepper" aria-label="Этапы консультации">
        {consultSteps.map((item, index) => <button key={item.id} className={index === draft.step ? 'active' : index < draft.step ? 'complete' : ''} onClick={() => patchDraft({ step: index })} aria-current={index === draft.step ? 'step' : undefined}>
          <span>{index < draft.step ? <Check size={14} /> : index + 1}</span><strong>{item.title}</strong><small>{item.short}</small>
        </button>)}
      </div>

      <div className="consult-note" key={step.id}>
        <div className="note-prompt"><span className="eyebrow">{modeInfo[draft.mode].title} консультация</span><h2>{step.title}</h2><p>{step.prompt}</p>{draft.mode === 'difficult' && draft.step === 0 && <p className="mode-note">Сначала признайте эмоцию и разберите прошлый опыт. Не предлагайте новый план слишком рано.</p>}{draft.mode === 'short' && <p className="mode-note">Короткий режим: запишите только то, что влияет на решение. Детали можно убрать в письменную схему.</p>}</div>
        <div className="field"><label htmlFor="consult-note">Рабочая заметка</label><textarea id="consult-note" className="text-input consult-textarea" value={draft.notes[step.id] || ''} onChange={e => updateNote(e.target.value)} placeholder={step.placeholder} maxLength={1600} /><small className="field-hint">Сохраняется на этом устройстве автоматически.</small></div>
      </div>

      <div className={`consult-actions ${draft.step === consultSteps.length - 1 ? 'consult-actions-final' : ''}`}>
        <button className="text-button" disabled={draft.step === 0} onClick={() => patchDraft({ step: Math.max(0, draft.step - 1) })}><ArrowLeft size={17} /> Назад</button>
        {draft.step < consultSteps.length - 1 ? <button className="primary-button" onClick={() => patchDraft({ step: draft.step + 1 })}>Следующий этап <ArrowRight size={18} /></button> : <div className="final-actions"><button className="outline-button" onClick={() => setContactOpen(true)}><Plus size={17} /> Согласованный контакт</button><button className="primary-button" onClick={() => onOpenPlan(undefined, draft.clientAlias)}>Собрать схему <ArrowRight size={18} /></button></div>}
      </div>
    </section>

    <Modal open={modeModal !== null} onClose={() => setModeModal(null)} title={modeModal ? modeInfo[modeModal].title : ''} description="Изменятся только подсказки и шаблоны">
      {modeModal && <><p className="modal-prose">{modeInfo[modeModal].note}</p><div className="example-box"><span className="eyebrow">Вымышленный пример</span><p>{modeModal === 'short' ? '«Уточню главную задачу и ограничение, затем покажу один-два варианта. Подробности соберу в короткое сообщение».' : modeModal === 'difficult' ? '«Сначала разберём, что именно не сработало раньше. Если вы не захотите ничего менять, это тоже будет нормальным итогом».' : '«Обсудим полный и упрощённый план, их стоимость и количество действий. После этого проверю, всё ли было понятно».'}</p></div><button className="primary-button" onClick={() => { patchDraft({ mode: modeModal }); setModeModal(null) }}>Выбрать этот режим</button></>}
    </Modal>

    <Modal open={contactOpen} onClose={() => setContactOpen(false)} title="Добавить следующий контакт" description="Только если клиент дал согласие">
      <ContactForm initialAlias={draft.clientAlias} onDone={() => setContactOpen(false)} />
    </Modal>
  </div>
}
