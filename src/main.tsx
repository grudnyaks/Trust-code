import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource/golos-text/latin-400.css'
import '@fontsource/golos-text/latin-500.css'
import '@fontsource/golos-text/latin-600.css'
import '@fontsource/golos-text/cyrillic-400.css'
import '@fontsource/golos-text/cyrillic-500.css'
import '@fontsource/golos-text/cyrillic-600.css'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/cyrillic-400.css'
import '@fontsource/cormorant-garamond/cyrillic-500.css'
import '@fontsource/cormorant-garamond/cyrillic-600.css'
import './index.css'
import App from './App.tsx'
import AppErrorBoundary from './components/AppErrorBoundary.tsx'
import { isNativeApp, registerNativeBackButton } from './native'
import { startNativeOta } from './learning/ota'

// Embedded mobile browsers can reserve part of the screen for their own chrome.
// Keep dialogs inside the actually visible viewport, not the nominal device height.
function syncVisibleViewport() {
  const viewport = window.visualViewport
  const height = viewport?.height ?? window.innerHeight
  const top = viewport?.offsetTop ?? 0
  document.documentElement.style.setProperty('--visible-viewport-height', `${Math.round(height)}px`)
  document.documentElement.style.setProperty('--visible-viewport-top', `${Math.round(top)}px`)
}

syncVisibleViewport()
window.addEventListener('resize', syncVisibleViewport)
window.visualViewport?.addEventListener('resize', syncVisibleViewport)
window.visualViewport?.addEventListener('scroll', syncVisibleViewport)

if (isNativeApp()) {
  registerNativeBackButton()
  startNativeOta()
} else registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
)
