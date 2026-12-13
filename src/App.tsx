import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import Activation from './components/Activation'
import CarePlan from './components/CarePlan'
import { FirstRun } from './components/FirstRun'
import Layout from './components/Layout'
import Onboarding from './components/Onboarding'
import Settings from './components/Settings'
import { Cabinet } from './pages/Cabinet'
import School from './pages/School'
import Shelf from './pages/Shelf'
import { StateProvider, useAppState } from './state'
import type { Page } from './types'

const pages: Page[] = ['consult', 'shelf', 'school']

function currentPage(): Page {
  const value = window.location.hash.replace('#/', '') as Page
  return pages.includes(value) ? value : 'consult'
}

function Application() {
  const { state } = useAppState()
  const [page, setPage] = useState<Page>('consult')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [planRequest, setPlanRequest] = useState<{ id?: string; alias?: string; key: number } | null>(null)

  useEffect(() => {
    window.history.replaceState(null, '', '#/consult')
    const handler = () => setPage(currentPage())
    window.addEventListener('hashchange', handler)
    return () => window.removeEventListener('hashchange', handler)
  }, [])

  useEffect(() => {
    if (state.activated) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [state.activated])

  function navigate(next: Page) {
    window.location.hash = `/${next}`
    setPage(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function openPlan(id?: string, alias?: string) {
    setPlanRequest({ id, alias, key: Date.now() })
  }

  if (!state.activated) return <Activation />
  if (!state.setupComplete) return <FirstRun />

  return <>
    <Layout page={page} onPage={navigate} onSettings={() => setSettingsOpen(true)}>
      {page === 'consult' && <Cabinet onOpenPlan={openPlan} />}
      {page === 'shelf' && <Shelf />}
      {page === 'school' && <School />}
    </Layout>
    <Onboarding />
    <Settings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    {planRequest && <CarePlan key={planRequest.key} open planId={planRequest.id} initialAlias={planRequest.alias} onClose={() => setPlanRequest(null)} />}
    <Toaster position="top-center" theme={state.theme} toastOptions={{ className: 'app-toast' }} />
  </>
}

export default function App() {
  return <StateProvider><Application /></StateProvider>
}
