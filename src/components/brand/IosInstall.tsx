import { CheckCircle2, Plus, Share, Smartphone } from 'lucide-react'

declare global {
  interface Navigator { standalone?: boolean }
}

function isIosDevice(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function isInstalledPwa(): boolean {
  return navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}

export function IosInstall({ compact = false }: { compact?: boolean }) {
  const installed = isInstalledPwa()
  const ios = isIosDevice()
  return <section className={`ios-install ${compact ? 'ios-install-compact' : ''}`} aria-label="Установка на iPhone">
    <div className="ios-install-heading">
      {installed ? <CheckCircle2 size={21} /> : <Smartphone size={21} />}
      <div><h3>{installed ? 'Приложение установлено' : '«Код доверия» на iPhone'}</h3>
        <p>{installed
          ? 'Открыто в автономном режиме с экрана «Домой».'
          : ios ? 'Установка из Safari занимает меньше минуты.' : 'Откройте адрес приложения в Safari на iPhone.'}</p></div>
    </div>
    {!installed && <ol className="ios-install-steps">
      <li><span>1</span><p>Откройте страницу именно в <strong>Safari</strong>.</p></li>
      <li><span>2</span><p>Нажмите <strong><Share size={15} /> Поделиться</strong>.</p></li>
      <li><span>3</span><p>Выберите <strong><Plus size={15} /> На экран «Домой»</strong> и подтвердите «Добавить».</p></li>
    </ol>}
  </section>
}
