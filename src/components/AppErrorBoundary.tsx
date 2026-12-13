import { Component, type ErrorInfo, type ReactNode } from 'react'
import { BriefcaseBusiness, RotateCcw, ShieldCheck } from 'lucide-react'

interface State { failed: boolean }

export default class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State { return { failed: true } }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Экран приложения не загрузился', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="recovery-screen">
        <ShieldCheck size={42} strokeWidth={1.1} />
        <span className="eyebrow">Код доверия</span>
        <h1>Экран не загрузился</h1>
        <p>Рабочие записи не удалены. Перезагрузите приложение или вернитесь в кабинет — старые данные будут восстановлены в безопасном формате.</p>
        <div><button type="button" className="primary-button" onClick={() => window.location.reload()}><RotateCcw size={18} /> Перезагрузить</button><button type="button" className="outline-button" onClick={() => { window.location.hash = '/consult'; window.location.reload() }}><BriefcaseBusiness size={18} /> В кабинет</button></div>
      </main>
    )
  }
}
