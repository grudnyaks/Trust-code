import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { ActivationScreen } from './access/ActivationScreen'
import { LICENSE_STORAGE_KEY, verifyLicenseCode, type LicensePayload } from './access/license'
import { BrandMark } from './components/brand/BrandMark'
import { SplashScreen } from './components/brand/SplashScreen'
import { markSplashSeenToday, shouldShowSplashToday } from './components/brand/splash'
import { BranchingTrainerView } from './components/learning/BranchingTrainerView'
import { ExamView } from './components/learning/ExamView'
import { FirstRunGuide, ONBOARDING_STORAGE_KEY } from './components/learning/FirstRunGuide'
import { LearningSettings } from './components/learning/LearningSettings'
import { MaterialView } from './components/learning/MaterialView'
import { MethodologyView } from './components/learning/MethodologyView'
import { TrainerView } from './components/learning/TrainerView'
import { TodayView } from './components/learning/TodayView'
import { getMaterial, trainers } from './learning/content'
import { branchingScenarios } from './learning/practice-content'
import { LearningLayout } from './learning/LearningLayout'
import { LearningProvider, useLearning } from './learning/state'
import type { LearningPage } from './learning/types'
import { LearningCheats } from './pages/LearningCheats'
import { LearningLibrary } from './pages/LearningLibrary'
import { LearningPractice } from './pages/LearningPractice'
import { LearningRoute } from './pages/LearningRoute'

const pages: LearningPage[] = ['route', 'library', 'practice', 'cheats']

function currentPage(): LearningPage {
  const value = window.location.hash.replace('#/', '') as LearningPage
  return pages.includes(value) ? value : 'route'
}

interface ApplicationProps {
  license: LicensePayload
  onDeactivate: () => void
}

function Application({ license, onDeactivate }: ApplicationProps) {
  const { state } = useLearning()
  const [page, setPage] = useState<LearningPage>(currentPage)
  const [materialId, setMaterialId] = useState<string>()
  const [trainerId, setTrainerId] = useState<string>()
  const [branchingId, setBranchingId] = useState<string>()
  const [todayOpen, setTodayOpen] = useState(false)
  const [examOpen, setExamOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [methodologyOpen, setMethodologyOpen] = useState(false)
  const [onboardingOpen, setOnboardingOpen] = useState(() => {
    try { return localStorage.getItem(ONBOARDING_STORAGE_KEY) !== 'seen' }
    catch { return true }
  })
  const material = getMaterial(materialId)
  const trainer = trainers.find(item => item.id === trainerId)
  const branching = branchingScenarios.find(item => item.id === branchingId)

  useEffect(() => {
    if (window.location.hash !== `#/${currentPage()}`) window.history.replaceState(null, '', '#/route')
    const handler = () => setPage(currentPage())
    window.addEventListener('hashchange', handler)
    return () => window.removeEventListener('hashchange', handler)
  }, [])

  function navigate(next: LearningPage) {
    window.location.hash = `/${next}`
    setPage(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function openCheat(id: string) {
    setMaterialId(undefined)
    navigate('cheats')
    window.setTimeout(() => {
      const element = document.getElementById(id) as HTMLDetailsElement | null
      if (element) {
        element.open = true
        const group = element.closest('details.cheat-group') as HTMLDetailsElement | null
        if (group) group.open = true
        element.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }
    }, 100)
  }

  function closeOnboarding() {
    try { localStorage.setItem(ONBOARDING_STORAGE_KEY, 'seen') } catch { /* Подсказку всё равно можно закрыть. */ }
    setOnboardingOpen(false)
  }

  return <>
    <LearningLayout page={page} onPage={navigate} onSettings={() => setSettingsOpen(true)}>
      {page === 'route' && <LearningRoute onMaterial={setMaterialId} onExam={() => setExamOpen(true)} onLibrary={() => navigate('library')} onToday={() => setTodayOpen(true)} />}
      {page === 'library' && <LearningLibrary onMaterial={setMaterialId} onMethodology={() => setMethodologyOpen(true)} />}
      {page === 'practice' && <LearningPractice onTrainer={setTrainerId} onBranching={setBranchingId} onMaterial={setMaterialId} />}
      {page === 'cheats' && <LearningCheats onMaterial={setMaterialId} />}
    </LearningLayout>
    {material && <MaterialView key={material.id} material={material} onClose={() => setMaterialId(undefined)} onTrainer={id => { setMaterialId(undefined); navigate('practice'); setTrainerId(id) }} onBranching={id => { setMaterialId(undefined); navigate('practice'); setBranchingId(id) }} onCheat={openCheat} />}
    {trainer && <TrainerView key={trainer.id} trainer={trainer} onClose={() => setTrainerId(undefined)} />}
    {branching && <BranchingTrainerView key={branching.id} scenario={branching} onClose={() => setBranchingId(undefined)} />}
    {todayOpen && <TodayView onClose={() => setTodayOpen(false)} />}
    {methodologyOpen && <MethodologyView onClose={() => setMethodologyOpen(false)} onMaterial={id => { setMethodologyOpen(false); setMaterialId(id) }} />}
    <ExamView open={examOpen} onClose={() => setExamOpen(false)} />
    <LearningSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} license={license} onDeactivate={onDeactivate} onGuide={() => { setSettingsOpen(false); setOnboardingOpen(true) }} />
    <FirstRunGuide key={onboardingOpen ? 'guide-open' : 'guide-closed'} open={onboardingOpen} onClose={closeOnboarding} onToday={() => { closeOnboarding(); setTodayOpen(true) }} />
    <Toaster position="top-center" theme={state.theme} toastOptions={{ className: 'app-toast' }} />
  </>
}

type AccessState =
  | { status: 'checking' }
  | { status: 'locked' }
  | { status: 'active'; code: string; payload: LicensePayload }

function storedLicense(): string | null {
  try { return localStorage.getItem(LICENSE_STORAGE_KEY) }
  catch { return null }
}

export default function App() {
  const [access, setAccess] = useState<AccessState>(() => storedLicense() ? { status: 'checking' } : { status: 'locked' })
  const [showSplash, setShowSplash] = useState(() => {
    return shouldShowSplashToday()
  })

  useEffect(() => {
    let current = true
    const code = storedLicense()
    if (!code) return
    void verifyLicenseCode(code).then(payload => {
      if (current) setAccess({ status: 'active', code, payload })
    }).catch(() => {
      try { localStorage.removeItem(LICENSE_STORAGE_KEY) } catch { /* Приватный режим может запретить хранилище. */ }
      if (current) setAccess({ status: 'locked' })
    })
    return () => { current = false }
  }, [])

  const closeSplash = useCallback(() => {
    markSplashSeenToday()
    setShowSplash(false)
  }, [])

  useLayoutEffect(() => {
    if (access.status === 'active') window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [access.status])

  function activate(code: string, payload: LicensePayload) {
    try { localStorage.setItem(LICENSE_STORAGE_KEY, code) }
    catch { setAccess({ status: 'locked' }); throw new Error('Браузер запретил локальное сохранение ключа. Разрешите данные сайта и повторите.') }
    setAccess({ status: 'active', code, payload })
  }

  function deactivate() {
    try { localStorage.removeItem(LICENSE_STORAGE_KEY) } catch { /* Экран всё равно будет закрыт до перезапуска. */ }
    setAccess({ status: 'locked' })
  }

  return <>
    {access.status === 'checking' && <div className="access-loading"><BrandMark size={64} animated /><span>Проверяем доступ…</span></div>}
    {access.status === 'locked' && <ActivationScreen onActivate={activate} />}
    {access.status === 'active' && <LearningProvider><Application license={access.payload} onDeactivate={deactivate} /></LearningProvider>}
    {showSplash && <SplashScreen onDone={closeSplash} />}
  </>
}
