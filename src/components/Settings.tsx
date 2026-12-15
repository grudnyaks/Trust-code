import { useEffect, useRef, useState } from 'react'
import { Check, Database, Download, HardDrive, ImagePlus, Info, MapPin, MoonStar, RotateCcw, Share2, Smartphone, SunMedium, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import Modal from './Modal'
import { downloadAppBackup, readAppBackup } from '../backup'
import { DEMO_CODE } from '../data'
import { clearPhotos, deletePhoto, getPhoto, savePhoto } from '../media'
import { isNativeApp, isSelectionCancelled, pickNativePhoto } from '../native'
import { useAppState } from '../state'

interface InstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type SettingsTab = 'profile' | 'cabinet' | 'install' | 'data'
const CABINET_PHOTO_KEY = 'cabinet-profile'
const SPECIALIST_PHOTO_KEY = 'specialist-profile'

export default function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, update, clearData, resetDemo } = useAppState()
  const [tab, setTab] = useState<SettingsTab>('profile')
  const [name, setName] = useState(state.profile.name)
  const [contact, setContact] = useState(state.profile.contact)
  const [plaque, setPlaque] = useState(state.profile.plaque)
  const [salon, setSalon] = useState(state.profile.salon)
  const [address, setAddress] = useState(state.profile.address)
  const [map, setMap] = useState(state.profile.map)
  const [note, setNote] = useState(state.profile.note)
  const [photo, setPhoto] = useState<File | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [preview, setPreview] = useState('')
  const previewRef = useRef('')
  const [specialistPhoto, setSpecialistPhoto] = useState<File | null>(null)
  const [removeSpecialistPhoto, setRemoveSpecialistPhoto] = useState(false)
  const [specialistPreview, setSpecialistPreview] = useState('')
  const specialistPreviewRef = useRef('')
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [busy, setBusy] = useState(false)

  function replacePreview(value: string) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = value
    setPreview(value)
  }

  function replaceSpecialistPreview(value: string) {
    if (specialistPreviewRef.current) URL.revokeObjectURL(specialistPreviewRef.current)
    specialistPreviewRef.current = value
    setSpecialistPreview(value)
  }

  useEffect(() => {
    const handler = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPrompt) }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    if (specialistPreviewRef.current) URL.revokeObjectURL(specialistPreviewRef.current)
  }, [])

  useEffect(() => {
    if (!open) return
    setName(state.profile.name)
    setContact(state.profile.contact)
    setPlaque(state.profile.plaque)
    setSalon(state.profile.salon)
    setAddress(state.profile.address)
    setMap(state.profile.map)
    setNote(state.profile.note)
    setPhoto(null)
    setRemovePhoto(false)
    setSpecialistPhoto(null)
    setRemoveSpecialistPhoto(false)
    setConfirmClear(false)
    replacePreview('')
    replaceSpecialistPreview('')
    let cancelled = false
    const key = state.profile.photoKey
    const specialistKey = state.profile.specialistPhotoKey
    if (key) {
      void getPhoto(key).then(blob => {
        if (!cancelled && blob) replacePreview(URL.createObjectURL(blob))
      }).catch(() => toast.error('Не удалось прочитать фотографию кабинета.'))
    }
    if (specialistKey) {
      void getPhoto(specialistKey).then(blob => {
        if (!cancelled && blob) replaceSpecialistPreview(URL.createObjectURL(blob))
      }).catch(() => toast.error('Не удалось прочитать фотографию специалиста.'))
    }
    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function choosePhoto(file?: File) {
    if (!file) return
    if (file.type && !file.type.startsWith('image/')) { toast.error('Выберите файл изображения.'); return }
    if (file.size > 5 * 1024 * 1024) { toast.error('Фотография должна быть меньше 5 МБ.'); return }
    setPhoto(file)
    setRemovePhoto(false)
    replacePreview(URL.createObjectURL(file))
  }

  function chooseSpecialistPhoto(file?: File) {
    if (!file) return
    if (file.type && !file.type.startsWith('image/')) { toast.error('Выберите файл изображения.'); return }
    if (file.size > 5 * 1024 * 1024) { toast.error('Фотография должна быть меньше 5 МБ.'); return }
    setSpecialistPhoto(file)
    setRemoveSpecialistPhoto(false)
    replaceSpecialistPreview(URL.createObjectURL(file))
  }

  async function pickPhoto(kind: 'cabinet' | 'specialist') {
    setBusy(true)
    try {
      const file = await pickNativePhoto()
      if (kind === 'cabinet') choosePhoto(file)
      else chooseSpecialistPhoto(file)
    } catch (error) {
      if (!isSelectionCancelled(error)) toast.error('Не удалось открыть галерею. Попробуйте ещё раз.')
    } finally {
      setBusy(false)
    }
  }

  async function saveProfile() {
    if (!name.trim() || !contact.trim()) { toast.error('Укажите имя и контакт для плашки.'); setTab('profile'); return }
    setBusy(true)
    try {
      let photoKey = state.profile.photoKey
      if (removePhoto && photoKey) {
        await deletePhoto(photoKey)
        photoKey = undefined
      }
      if (photo) {
        await savePhoto(CABINET_PHOTO_KEY, photo)
        if (photoKey && photoKey !== CABINET_PHOTO_KEY) await deletePhoto(photoKey)
        photoKey = CABINET_PHOTO_KEY
      }
      let specialistPhotoKey = state.profile.specialistPhotoKey
      if (removeSpecialistPhoto && specialistPhotoKey) {
        await deletePhoto(specialistPhotoKey)
        specialistPhotoKey = undefined
      }
      if (specialistPhoto) {
        await savePhoto(SPECIALIST_PHOTO_KEY, specialistPhoto)
        if (specialistPhotoKey && specialistPhotoKey !== SPECIALIST_PHOTO_KEY) await deletePhoto(specialistPhotoKey)
        specialistPhotoKey = SPECIALIST_PHOTO_KEY
      }
      update(current => ({
        ...current,
        profile: {
          ...current.profile,
          name: name.trim(),
          contact: contact.trim(),
          plaque: plaque.trim(),
          salon: salon.trim(),
          address: address.trim(),
          map: map.trim(),
          note: note.trim(),
          photoKey,
          specialistPhotoKey,
        },
      }))
      setPhoto(null)
      setRemovePhoto(false)
      setSpecialistPhoto(null)
      setRemoveSpecialistPhoto(false)
      toast.success('Профиль и данные кабинета сохранены')
    } catch {
      toast.error('Не удалось сохранить фотографии. Попробуйте другое изображение.')
    } finally {
      setBusy(false)
    }
  }

  async function install() {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') setInstallPrompt(null)
  }

  async function exportData() {
    setBusy(true)
    try {
      const lastBackupAt = await downloadAppBackup(state)
      update({ lastBackupAt })
      toast.success('Резервная копия подготовлена')
    } catch { toast.error('Не удалось создать резервную копию.') }
    finally { setBusy(false) }
  }

  async function importData(file?: File) {
    if (!file) return
    setBusy(true)
    try {
      const restored = await readAppBackup(file)
      update(current => ({ ...restored.state, theme: restored.theme || current.theme }))
      toast.success('Данные восстановлены')
      onClose()
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Не удалось прочитать файл.') }
    finally { setBusy(false) }
  }

  return <Modal open={open} onClose={onClose} title="Настройки" description="Оформление, профиль, кабинет и локальные данные" wide>
    <div className="segmented-control settings-tabs" role="tablist" aria-label="Настройки">
      <button type="button" role="tab" aria-selected={tab === 'profile'} className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>Профиль</button>
      <button type="button" role="tab" aria-selected={tab === 'cabinet'} className={tab === 'cabinet' ? 'active' : ''} onClick={() => setTab('cabinet')}>Кабинет</button>
      <button type="button" role="tab" aria-selected={tab === 'install'} className={tab === 'install' ? 'active' : ''} onClick={() => setTab('install')}>Установка</button>
      <button type="button" role="tab" aria-selected={tab === 'data'} className={tab === 'data' ? 'active' : ''} onClick={() => setTab('data')}>Данные</button>
    </div>

    {tab === 'profile' && <div className="settings-section">
      <section className="appearance-settings" aria-labelledby="appearance-title">
        <div className="appearance-heading"><span className="eyebrow">Оформление</span><h3 id="appearance-title">Ваша рабочая атмосфера</h3><p>Обе темы сохраняют контраст текста и одинаково работают офлайн.</p></div>
        <div className="theme-options" role="radiogroup" aria-label="Тема оформления">
          <button type="button" role="radio" aria-checked={state.theme === 'dark'} className={`theme-option ${state.theme === 'dark' ? 'active' : ''}`} onClick={() => update({ theme: 'dark' })}>
            <span className="theme-preview theme-preview-dark" aria-hidden="true"><i /><i /><i /></span><span className="theme-copy"><strong><MoonStar size={18} strokeWidth={1.4} /> Ночное золото</strong><small>Глубокий чёрный, графит и металлическое золото</small></span><span className="theme-check" aria-hidden="true"><Check size={16} /></span>
          </button>
          <button type="button" role="radio" aria-checked={state.theme === 'light'} className={`theme-option ${state.theme === 'light' ? 'active' : ''}`} onClick={() => update({ theme: 'light' })}>
            <span className="theme-preview theme-preview-light" aria-hidden="true"><i /><i /><i /></span><span className="theme-copy"><strong><SunMedium size={18} strokeWidth={1.4} /> Жемчужный свет</strong><small>Многослойный перламутр, графит и холодные переливы</small></span><span className="theme-check" aria-hidden="true"><Check size={16} /></span>
          </button>
        </div>
      </section>
      <div className="settings-intro"><Share2 size={23} strokeWidth={1.3} /><p>Ваше фото, имя и контакты появятся в схемах и рекомендациях для клиента. Имя и контакт также используются в подписи приглашения.</p></div>
      <div className="specialist-photo-editor">
        <div className="specialist-photo-preview">{specialistPreview ? <img src={specialistPreview} alt="Фотография косметолога" /> : <><ImagePlus size={30} strokeWidth={1.2} /><span>Ваше фото</span></>}</div>
        <div className="specialist-photo-copy"><strong>Фото для схем и рекомендаций</strong><p>Оно появится рядом с вашим именем в готовом документе, PNG и PDF.</p><div className="cabinet-photo-actions"><label className="outline-button file-button" onClick={event => { if (isNativeApp()) { event.preventDefault(); void pickPhoto('specialist') } }}><ImagePlus size={17} /> {specialistPreview ? 'Заменить фото' : 'Добавить фото'}<input id="specialist-photo-input" type="file" accept="image/*" disabled={busy} onChange={event => chooseSpecialistPhoto(event.target.files?.[0])} /></label>{specialistPreview && <button type="button" className="text-button" disabled={busy} onClick={() => { setSpecialistPhoto(null); setRemoveSpecialistPhoto(true); replaceSpecialistPreview('') }}><Trash2 size={16} /> Удалить фото</button>}</div><small>До 5 МБ · хранится на устройстве и входит в резервную копию</small></div>
      </div>
      <div className="form-grid two-columns"><div className="field"><label htmlFor="profile-name">Подпись «Ваш косметолог»</label><input id="profile-name" className="text-input" value={name} onChange={event => setName(event.target.value)} maxLength={100} /></div><div className="field"><label htmlFor="profile-contact">Контакты</label><input id="profile-contact" className="text-input" value={contact} onChange={event => setContact(event.target.value)} maxLength={160} /></div></div>
      <div className="field"><label htmlFor="profile-plaque">Редактируемый текст плашки</label><textarea id="profile-plaque" className="text-input textarea" value={plaque} onChange={event => setPlaque(event.target.value)} maxLength={400} /></div>
      <button type="button" className="primary-button" disabled={busy} onClick={saveProfile}>{busy ? 'Сохраняем…' : 'Сохранить профиль'} <Check size={18} /></button>
    </div>}

    {tab === 'cabinet' && <div className="settings-section">
      <div className="settings-intro"><MapPin size={23} strokeWidth={1.3} /><p>Фото и адрес используются в кабинете и приглашениях. Примечание не попадает в маршрут.</p></div>
      <div className="cabinet-photo-editor">
        <div className="cabinet-photo-preview">{preview ? <img src={preview} alt="Фотография кабинета" /> : <><ImagePlus size={30} strokeWidth={1.2} /><span>Фотография кабинета</span></>}</div>
        <div className="cabinet-photo-actions">
          <label className="outline-button file-button" onClick={event => { if (isNativeApp()) { event.preventDefault(); void pickPhoto('cabinet') } }}><ImagePlus size={17} /> {preview ? 'Заменить фото' : 'Добавить фото'}<input id="cabinet-photo-input" type="file" accept="image/*" disabled={busy} onChange={event => choosePhoto(event.target.files?.[0])} /></label>
          {preview && <button type="button" className="text-button" disabled={busy} onClick={() => { setPhoto(null); setRemovePhoto(true); replacePreview('') }}><Trash2 size={16} /> Удалить фото</button>}
        </div>
        <small>До 5 МБ · хранится на этом устройстве и входит в резервную копию</small>
      </div>
      <div className="field"><label htmlFor="profile-salon">Название кабинета, салона или клиники</label><input id="profile-salon" className="text-input" value={salon} onChange={event => setSalon(event.target.value)} maxLength={140} placeholder="Например, Кабинет на Ленина" /></div>
      <div className="field"><label htmlFor="profile-address">Адрес для клиента</label><input id="profile-address" className="text-input" value={address} onChange={event => setAddress(event.target.value)} autoComplete="street-address" maxLength={240} placeholder="Город, улица, дом" /></div>
      <div className="field"><label htmlFor="profile-map">Адрес или координаты для маршрута · необязательно</label><input id="profile-map" className="text-input" value={map} onChange={event => setMap(event.target.value)} maxLength={300} placeholder="Город, улица, дом или 57.152200, 65.527200" /><small className="field-hint">Координаты надёжнее: широта, долгота. Если указан только адрес, в приглашение попадёт поиск в Яндекс Картах, а не маршрут в непроверенную точку.</small></div>
      <div className="field"><label htmlFor="profile-note">Примечание для клиента · необязательно</label><textarea id="profile-note" className="text-input textarea compact" value={note} onChange={event => setNote(event.target.value)} maxLength={300} placeholder="Например: второй этаж, вход через ресепшен" /><small className="field-hint">Добавляется отдельной строкой в сообщение и календарь. В ссылку маршрута не включается.</small></div>
      <button type="button" className="primary-button" disabled={busy} onClick={saveProfile}>{busy ? 'Сохраняем…' : 'Сохранить кабинет'} <Check size={18} /></button>
    </div>}

    {tab === 'install' && <div className="settings-section"><div className="install-status"><Smartphone size={29} strokeWidth={1.2} /><div><h3>{isNativeApp() ? 'Android-приложение установлено' : 'Установить как приложение'}</h3><p>{isNativeApp() ? 'APK · версия 1.0.0-test · фото и отправка документов используют системные механизмы Android.' : 'PWA · версия 1.0-demo · основной контент доступен офлайн после первой загрузки.'}</p></div></div>{installPrompt && <button type="button" className="primary-button" onClick={install}><Download size={17} /> Установить на это устройство</button>}{!isNativeApp() && <div className="instruction-list"><article><span>iPhone</span><div><h3>Safari → «Поделиться» → «На экран “Домой”»</h3><p>Откройте опубликованный адрес приложения именно в Safari. После установки запускайте с иконки на домашнем экране.</p></div></article><article><span>Android</span><div><h3>Меню браузера → «Установить приложение»</h3><p>Если пункта установки нет, используйте «Добавить на главный экран». Для тестовой APK используйте отдельный установочный файл из проекта. Публикация в магазине не выполнялась.</p></div></article></div>}<details className="privacy-details"><summary><Info size={17} /> Демонстрационный доступ</summary><p>Сейчас используется код {DEMO_CODE}. Проверка выполняется локально. Серверная одноразовая активация в прототипе не подключена.</p><button type="button" className="text-button" onClick={() => { update({ activated: false }); onClose() }}>Вернуться к экрану доступа</button></details></div>}

    {tab === 'data' && <div className="settings-section"><div className="storage-notice"><HardDrive size={25} strokeWidth={1.2} /><div><h3>Только на этом устройстве</h3><p>Синхронизации нет. Очистка данных браузера может удалить записи. Сделайте резервную копию перед переносом.</p></div></div><div className="data-actions"><button type="button" className="outline-button" disabled={busy} onClick={exportData}><Download size={17} /> Экспортировать копию</button><label className={`outline-button file-button ${busy ? 'disabled' : ''}`}><Upload size={17} /> Импортировать копию<input type="file" accept="application/json" disabled={busy} onChange={event => importData(event.target.files?.[0])} /></label></div><button type="button" className="text-button" onClick={() => { update({ onboarded: false }); onClose() }}><RotateCcw size={16} /> Повторить первые подсказки</button><details className="privacy-details"><summary><Database size={17} /> Что хранится</summary><p>Учебный прогресс, вымышленные и добавленные вами средства, схемы, контакты, профиль и данные кабинета. Фотографии средств, специалиста и кабинета хранятся отдельно в IndexedDB и входят в резервную копию. Рабочие записи не отправляются на сервер автоматически.</p></details><div className="danger-zone"><h3>Сброс и удаление</h3><p>Можно удалить все внесённые данные или вернуть демонстрационный набор.</p>{!confirmClear ? <div className="data-actions"><button type="button" className="text-button" onClick={async () => { await clearPhotos(); resetDemo(); toast.success('Демонстрационные данные восстановлены') }}><RotateCcw size={16} /> Вернуть демо-данные</button><button type="button" className="danger-button" onClick={() => setConfirmClear(true)}><Trash2 size={17} /> Удалить мои данные</button></div> : <div className="clear-confirm"><p>Удалить средства, фотографии, схемы, контакты и учебный прогресс? Экспортированная копия останется у вас.</p><div className="modal-actions"><button type="button" className="text-button" onClick={() => setConfirmClear(false)}>Отмена</button><button type="button" className="danger-button" onClick={async () => { await clearPhotos(); clearData(); setConfirmClear(false); toast.success('Внесённые данные удалены'); onClose() }}><Trash2 size={17} /> Удалить безвозвратно</button></div></div>}</div></div>}
  </Modal>
}
