import { BookOpenText, Map, MessagesSquare, NotebookTabs, Settings } from 'lucide-react'
import type { ReactNode } from 'react'
import { BrandMark } from '../components/brand/BrandMark'
import type { LearningPage } from './types'

const navigation = [
  { id: 'route' as LearningPage, label: 'Маршрут', icon: Map },
  { id: 'library' as LearningPage, label: 'Библиотека', icon: BookOpenText },
  { id: 'practice' as LearningPage, label: 'Тренажёр', icon: MessagesSquare },
  { id: 'cheats' as LearningPage, label: 'Шпаргалки', icon: NotebookTabs },
]

interface LearningLayoutProps {
  page: LearningPage
  onPage: (page: LearningPage) => void
  onSettings: () => void
  children: ReactNode
}

export function LearningBrand({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? 'brand-compact' : ''}`}>
    <span className="brand-seal" aria-hidden="true"><BrandMark size={compact ? 30 : 36} /></span>
    <span><strong>Код доверия</strong>{!compact && <small>Библиотека консультационного мастерства</small>}</span>
  </div>
}

export function LearningLayout({ page, onPage, onSettings, children }: LearningLayoutProps) {
  return <div className="app-shell learning-shell">
    <div className="viewport-frame" aria-hidden="true" />
    <aside className="desktop-sidebar learning-sidebar">
      <LearningBrand />
      <nav className="side-nav" aria-label="Основная навигация">
        {navigation.map(item => <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => onPage(item.id)} aria-current={page === item.id ? 'page' : undefined}>
          <item.icon size={19} strokeWidth={1.6} /><span>{item.label}</span>
        </button>)}
      </nav>
      <div className="sidebar-foot">
        <p>Снимаем блоки специалиста,<br />а не «ломаем сопротивление».<br />Выбор остаётся за клиентом.</p>
        <button className="settings-link" onClick={onSettings}><Settings size={18} /> Настройки</button>
      </div>
    </aside>

    <header className="mobile-header"><LearningBrand compact /><button className="icon-button" onClick={onSettings} aria-label="Открыть настройки"><Settings size={21} /></button></header>
    <main className="main-content learning-main">{children}</main>
    <nav className="bottom-nav learning-bottom-nav" aria-label="Основная навигация">
      {navigation.map(item => <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => onPage(item.id)} aria-current={page === item.id ? 'page' : undefined}>
        <item.icon size={20} strokeWidth={page === item.id ? 2 : 1.5} /><span>{item.label}</span>
      </button>)}
    </nav>
  </div>
}
