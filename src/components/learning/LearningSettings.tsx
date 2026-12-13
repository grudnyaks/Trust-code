import { useState } from 'react'
import { Moon, RotateCcw, Sun } from 'lucide-react'
import Modal from '../Modal'
import { useLearning } from '../../learning/state'

export function LearningSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, update, resetLearning } = useLearning()
  const [confirmReset, setConfirmReset] = useState(false)

  function close() { setConfirmReset(false); onClose() }

  return <Modal open={open} onClose={close} title="Настройки" description="Внешний вид и локальный учебный прогресс">
    <div className="learning-settings">
      <section><span className="eyebrow">Тема интерфейса</span><div className="segmented-control compact"><button className={state.theme === 'dark' ? 'active' : ''} onClick={() => update({ theme: 'dark' })}><Moon size={17} /> Тёмное золото</button><button className={state.theme === 'light' ? 'active' : ''} onClick={() => update({ theme: 'light' })}><Sun size={17} /> Светлый перламутр</button></div></section>
      <section className="settings-data-note"><h3>Данные обучения</h3><p>Пройденные материалы, закладки, результаты тренажёров и аттестации хранятся только на этом устройстве. Данные клиентов здесь не используются.</p></section>
      <section className="settings-reset"><h3>Сбросить учебный прогресс</h3><p>Удалит пройденные материалы, закладки и результаты из новой учебной версии. Тема сохранится.</p>{!confirmReset ? <button className="outline-button" onClick={() => setConfirmReset(true)}><RotateCcw size={17} /> Начать заново</button> : <div className="reset-confirm"><p><strong>Точно сбросить?</strong> Это действие нельзя отменить.</p><div className="modal-actions"><button className="danger-button" onClick={() => { resetLearning(); setConfirmReset(false) }}>Да, сбросить</button><button className="outline-button" onClick={() => setConfirmReset(false)}>Отмена</button></div></div>}</section>
    </div>
  </Modal>
}
