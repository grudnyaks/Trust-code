import { useRef, useState } from 'react'
import { CheckCircle2, CircleHelp, CloudDownload, Download, KeyRound, LogOut, Moon, RefreshCw, RotateCcw, Sun, Upload } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../Modal'
import { IosInstall } from '../brand/IosInstall'
import { useLearning } from '../../learning/state'
import { downloadLearningBackup, readLearningBackup } from '../../learning/backup'
import { isNativeApp } from '../../native'
import type { LicensePayload } from '../../access/license'
import {
  checkNativeUpdate,
  downloadAndQueueNativeUpdate,
  reloadNativeApp,
  type OtaManifest,
} from '../../learning/ota'

type UpdateState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'current'; version: string }
  | { status: 'available'; current: string; update: OtaManifest }
  | { status: 'downloading'; update: OtaManifest }
  | { status: 'ready'; version: string }
  | { status: 'native-required'; required: string; remote: string }
  | { status: 'error'; message: string }

function updateError(error: unknown): string {
  if (error instanceof DOMException && error.name === 'AbortError') return 'Канал обновлений не ответил за 15 секунд. Проверьте интернет и повторите.'
  const message = error instanceof Error ? error.message : String(error)
  return `Не удалось проверить обновление. ${message}`
}

interface LearningSettingsProps {
  open: boolean
  onClose: () => void
  license: LicensePayload
  onDeactivate: () => void
  onGuide: () => void
}

export function LearningSettings({ open, onClose, license, onDeactivate, onGuide }: LearningSettingsProps) {
  const { state, update, resetLearning } = useLearning()
  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const [updateState, setUpdateState] = useState<UpdateState>({ status: 'idle' })
  const [backupBusy, setBackupBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const native = isNativeApp()

  function close() { setConfirmReset(false); setConfirmExit(false); onClose() }

  async function check() {
    setUpdateState({ status: 'checking' })
    try {
      const result = await checkNativeUpdate()
      if (result.status === 'update') setUpdateState({ status: 'available', current: result.current, update: result.update })
      else if (result.status === 'current') setUpdateState({ status: 'current', version: result.current })
      else setUpdateState({ status: 'native-required', required: result.required, remote: result.remote })
    } catch (error) {
      setUpdateState({ status: 'error', message: updateError(error) })
    }
  }

  async function download(manifest: OtaManifest) {
    setUpdateState({ status: 'downloading', update: manifest })
    try {
      const bundle = await downloadAndQueueNativeUpdate(manifest)
      setUpdateState({ status: 'ready', version: bundle.version })
    } catch (error) {
      setUpdateState({ status: 'error', message: updateError(error) })
    }
  }

  async function exportProgress() {
    setBackupBusy(true)
    try {
      const result = await downloadLearningBackup(state)
      toast.success(result === 'shared' ? 'Файл прогресса готов к отправке' : 'Резервная копия скачана')
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast.error(error instanceof Error ? error.message : 'Не удалось экспортировать прогресс')
    } finally { setBackupBusy(false) }
  }

  async function importProgress(file: File | undefined) {
    if (!file) return
    setBackupBusy(true)
    try {
      const imported = await readLearningBackup(file)
      update(() => imported)
      toast.success('Прогресс, формулировки и расписание повторений перенесены')
      close()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось импортировать прогресс')
    } finally {
      setBackupBusy(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const checking = updateState.status === 'checking'

  return <Modal open={open} onClose={close} title="Настройки" description="Доступ, установка, внешний вид и локальный учебный прогресс">
    <div className="learning-settings">
      <section className="settings-license"><span className="eyebrow">Ваш доступ</span><div className="license-identity"><KeyRound size={21} /><div><h3>{license.n}</h3><p>Сертификат / доступ: {license.c}{license.e ? ` · до ${license.e.split('-').reverse().join('.')}` : ''}</p></div></div>{!confirmExit ? <button className="text-button" onClick={() => setConfirmExit(true)}><LogOut size={16} /> Убрать ключ с этого устройства</button> : <div className="reset-confirm"><p><strong>Закрыть доступ на этом устройстве?</strong> Учебный прогресс сохранится, но для возврата снова понадобится ключ.</p><div className="modal-actions"><button className="danger-button" onClick={() => { setConfirmExit(false); onDeactivate() }}>Да, убрать ключ</button><button className="outline-button" onClick={() => setConfirmExit(false)}>Отмена</button></div></div>}</section>

      {!native && <IosInstall />}

      <section><span className="eyebrow">Тема интерфейса</span><div className="segmented-control compact"><button className={state.theme === 'dark' ? 'active' : ''} onClick={() => update({ theme: 'dark' })}><Moon size={17} /> Тёмное золото</button><button className={state.theme === 'light' ? 'active' : ''} onClick={() => update({ theme: 'light' })}><Sun size={17} /> Светлый перламутр</button></div></section>

      <section className="settings-guide"><span className="eyebrow">Быстрый старт</span><button className="outline-button" onClick={onGuide}><CircleHelp size={18} /> Показать подсказки</button><p>Три коротких экрана о ежедневной практике, раскрывающихся блоках и тренажёре.</p></section>

      <section className="settings-data-note settings-update">
        <h3>Обновления приложения</h3>
        <p>{native
          ? 'После запуска Android-приложение само проверяет новые учебные материалы. Загруженная версия применяется при следующем открытии.'
          : 'В браузере новая сборка загружается при обновлении страницы. Автономный OTA-канал работает в Android-приложении.'}</p>
        {native && <div className="update-panel" aria-live="polite">
          {(updateState.status === 'idle' || updateState.status === 'current' || updateState.status === 'error' || updateState.status === 'native-required' || checking) && <>
            {updateState.status === 'current' && <p className="update-success"><CheckCircle2 size={17} /> Актуальная версия: {updateState.version}</p>}
            {updateState.status === 'error' && <p className="update-error">{updateState.message}</p>}
            {updateState.status === 'native-required' && <p className="update-error">Версия {updateState.remote} требует новый APK с нативной версией {updateState.required}. Несовместимый пакет не загружался.</p>}
            <button className="outline-button" disabled={checking} onClick={check}><RefreshCw size={17} /> {checking ? 'Проверяем…' : updateState.status === 'idle' ? 'Проверить обновление' : 'Проверить ещё раз'}</button>
          </>}
          {updateState.status === 'available' && <>
            <p><strong>Доступна версия {updateState.update.version}</strong><br />Сейчас установлена {updateState.current}.</p>
            {updateState.update.notes && <p>{updateState.update.notes}</p>}
            <button className="primary-button" onClick={() => download(updateState.update)}><CloudDownload size={17} /> Загрузить в фоне</button>
          </>}
          {updateState.status === 'downloading' && <p>Загружаем и проверяем версию {updateState.update.version}. Не закрывайте приложение.</p>}
          {updateState.status === 'ready' && <>
            <p className="update-success"><CheckCircle2 size={17} /> Версия {updateState.version} готова. Она откроется при следующем запуске.</p>
            <button className="primary-button" onClick={() => void reloadNativeApp()}><RefreshCw size={17} /> Перезапустить сейчас</button>
          </>}
        </div>}
      </section>

      <section className="settings-data-note settings-backup"><h3>Данные обучения и перенос</h3><p>Материалы, формулировки, самооценки, ошибки и расписание хранятся только на этом устройстве. Автоматической синхронизации нет: перед сменой устройства или очисткой браузера сохраните файл. Данные клиентов здесь не используются.</p><div className="settings-backup-actions"><button className="outline-button" disabled={backupBusy} onClick={() => void exportProgress()}><Download size={17} /> Экспорт прогресса</button><button className="outline-button" disabled={backupBusy} onClick={() => fileInput.current?.click()}><Upload size={17} /> Импорт файла</button><input ref={fileInput} className="sr-only" type="file" accept="application/json,.json" aria-label="Выбрать резервную копию прогресса" onChange={event => void importProgress(event.target.files?.[0])} /></div></section>
      <section className="settings-reset"><h3>Сбросить учебный прогресс</h3><p>Удалит материалы, формулировки, самооценки, закладки, ошибки и расписание повторений. Тема и доступ сохранятся.</p>{!confirmReset ? <button className="outline-button" onClick={() => setConfirmReset(true)}><RotateCcw size={17} /> Начать заново</button> : <div className="reset-confirm"><p><strong>Точно сбросить?</strong> Это действие нельзя отменить.</p><div className="modal-actions"><button className="danger-button" onClick={() => { resetLearning(); setConfirmReset(false) }}>Да, сбросить</button><button className="outline-button" onClick={() => setConfirmReset(false)}>Отмена</button></div></div>}</section>
    </div>
  </Modal>
}
