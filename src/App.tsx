import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { ExamView } from './components/learning/ExamView'
import { LearningSettings } from './components/learning/LearningSettings'
import { MaterialView } from './components/learning/MaterialView'
import { TrainerView } from './components/learning/TrainerView'
import { getMaterial, trainers } from './learning/content'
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

function Application() {
  const { state } = useLearning()
  const [page, setPage] = useState<LearningPage>('route')
  const [materialId, setMaterialId] = useState<string>()
  const [trainerId, setTrainerId] = useState<string>()
  const [examOpen, setExamOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const material = getMaterial(materialId)
  const trainer = trainers.find(item => item.id === trainerId)

  useEffect(() => {
    window.history.replaceState(null, '', '#/route')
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
      if (element) { element.open = true; element.scrollIntoView({ block: 'center', behavior: 'smooth' }) }
    }, 100)
  }

  return <>
    <LearningLayout page={page} onPage={navigate} onSettings={() => setSettingsOpen(true)}>
      {page === 'route' && <LearningRoute onMaterial={setMaterialId} onExam={() => setExamOpen(true)} onLibrary={() => navigate('library')} />}
      {page === 'library' && <LearningLibrary onMaterial={setMaterialId} />}
      {page === 'practice' && <LearningPractice onTrainer={setTrainerId} />}
      {page === 'cheats' && <LearningCheats onMaterial={setMaterialId} />}
    </LearningLayout>
    {material && <MaterialView key={material.id} material={material} onClose={() => setMaterialId(undefined)} onTrainer={id => { setMaterialId(undefined); navigate('practice'); setTrainerId(id) }} onCheat={openCheat} />}
    {trainer && <TrainerView key={trainer.id} trainer={trainer} onClose={() => setTrainerId(undefined)} />}
    <ExamView open={examOpen} onClose={() => setExamOpen(false)} />
    <LearningSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    <Toaster position="top-center" theme={state.theme} toastOptions={{ className: 'app-toast' }} />
  </>
}

export default function App() {
  return <LearningProvider><Application /></LearningProvider>
}
