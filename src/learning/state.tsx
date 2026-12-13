/* eslint-disable react-refresh/only-export-components -- провайдер и хук образуют единый модуль */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { LearningState } from './types'

const STORAGE_KEY = 'trust-code-learning-v2'

export function createLearningState(): LearningState {
  return {
    schemaVersion: 2,
    theme: 'dark',
    completed: [],
    bookmarks: [],
    trainerBest: {},
    exam: { best: 0, passed: false, attempts: [] },
  }
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === 'string'))] : []
}

function loadState(): LearningState {
  const base = createLearningState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    const value = JSON.parse(raw) as Partial<LearningState>
    if (value.schemaVersion !== 2) return base
    const attempts = Array.isArray(value.exam?.attempts) ? value.exam.attempts.slice(0, 10).flatMap(item => {
      if (!item || typeof item.date !== 'string' || typeof item.score !== 'number') return []
      return [{ date: item.date, score: Math.max(0, Math.min(100, item.score)) }]
    }) : []
    const trainerBest = Object.fromEntries(Object.entries(value.trainerBest ?? {}).flatMap(([key, score]) =>
      typeof score === 'number' && Number.isFinite(score) ? [[key, Math.max(0, Math.min(100, score))]] : []))
    return {
      ...base,
      theme: value.theme === 'light' ? 'light' : 'dark',
      completed: strings(value.completed),
      bookmarks: strings(value.bookmarks),
      lastMaterialId: typeof value.lastMaterialId === 'string' ? value.lastMaterialId : undefined,
      trainerBest,
      exam: {
        best: Math.max(0, Math.min(100, typeof value.exam?.best === 'number' ? value.exam.best : 0)),
        passed: value.exam?.passed === true,
        attempts,
      },
    }
  } catch {
    return base
  }
}

interface LearningContextValue {
  state: LearningState
  update: (patch: Partial<LearningState> | ((current: LearningState) => LearningState)) => void
  toggleBookmark: (id: string) => void
  resetLearning: () => void
}

const LearningContext = createContext<LearningContextValue | null>(null)

export function LearningProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LearningState>(loadState)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) }
    catch (error) { console.error('Не удалось сохранить учебный прогресс', error) }
  }, [state])

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    document.documentElement.style.colorScheme = state.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.theme === 'light' ? '#eef2f5' : '#000000')
  }, [state.theme])

  const update = useCallback((patch: Partial<LearningState> | ((current: LearningState) => LearningState)) => {
    setState(current => typeof patch === 'function' ? patch(current) : { ...current, ...patch })
  }, [])

  const toggleBookmark = useCallback((id: string) => {
    setState(current => ({
      ...current,
      bookmarks: current.bookmarks.includes(id) ? current.bookmarks.filter(item => item !== id) : [...current.bookmarks, id],
    }))
  }, [])

  const resetLearning = useCallback(() => {
    setState(current => ({ ...createLearningState(), theme: current.theme }))
  }, [])

  const value = useMemo(() => ({ state, update, toggleBookmark, resetLearning }), [state, update, toggleBookmark, resetLearning])
  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>
}

export function useLearning() {
  const value = useContext(LearningContext)
  if (!value) throw new Error('useLearning должен использоваться внутри LearningProvider')
  return value
}
