import { BriefcaseBusiness, GraduationCap, Settings, ShieldCheck, ShoppingBag } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Page } from '../types'

const nav = [
  { id: 'consult' as Page, label: 'Кабинет', icon: BriefcaseBusiness },
  { id: 'shelf' as Page, label: 'Витрина', icon: ShoppingBag },
  { id: 'school' as Page, label: 'Обучение', icon: GraduationCap },
]

interface LayoutProps {
  page: Page
  onPage: (page: Page) => void
  onSettings: () => void
  children: ReactNode
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? 'brand-compact' : ''}`}>
    <span className="brand-seal" aria-hidden="true"><ShieldCheck size={compact ? 20 : 25} strokeWidth={1.35} /></span>
    <span><strong>Код доверия</strong>{!compact && <small>Школа и кабинет косметолога</small>}</span>
  </div>
}

export default function Layout({ page, onPage, onSettings, children }: LayoutProps) {
  return <div className="app-shell">
    <div className="viewport-frame" aria-hidden="true" />
    <aside className="desktop-sidebar">
      <Brand />
      <nav className="side-nav" aria-label="Основная навигация">
        {nav.map(item => <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => onPage(item.id)} aria-current={page === item.id ? 'page' : undefined}>
          <item.icon size={19} strokeWidth={1.6} /><span>{item.label}</span>
        </button>)}
      </nav>
      <div className="sidebar-foot">
        <p>Спокойная рекомендация.<br />Понятный план.<br />Добровольный контакт.</p>
        <button className="settings-link" onClick={onSettings}><Settings size={18} /> Настройки</button>
      </div>
    </aside>

    <header className="mobile-header">
      <Brand compact />
      <button className="icon-button" onClick={onSettings} aria-label="Открыть настройки"><Settings size={21} /></button>
    </header>

    <main className="main-content">{children}</main>

    <nav className="bottom-nav" aria-label="Основная навигация">
      {nav.map(item => <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => onPage(item.id)} aria-current={page === item.id ? 'page' : undefined}>
        <item.icon size={21} strokeWidth={page === item.id ? 2 : 1.5} /><span>{item.label}</span>
      </button>)}
    </nav>
  </div>
}
