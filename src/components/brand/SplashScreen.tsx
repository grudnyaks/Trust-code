import { useEffect } from 'react'
import { BrandMark } from './BrandMark'

export const SPLASH_SESSION_KEY = 'trust-code-splash-v1'

export function SplashScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(onDone, reduced ? 350 : 4250)
    return () => window.clearTimeout(timer)
  }, [onDone])

  return <div className="app-splash" role="status" aria-label="Загружается «Код доверия»">
    <div className="splash-composition">
      <div className="splash-emblem"><BrandMark size={150} animated /></div>
      <div className="splash-wordmark" aria-hidden="true">
        <span>КОД</span><span>ДОВЕРИЯ</span>
      </div>
      <div className="splash-rule"><i /></div>
      <p>Библиотека консультационного мастерства</p>
    </div>
    <button className="splash-skip" onClick={onDone}>Пропустить</button>
  </div>
}
