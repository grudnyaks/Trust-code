/* eslint-disable react-refresh/only-export-components -- провайдер и хук образуют единый модуль */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { DailySession, LearningState, MistakeRecord, ReflectionEntry, ReviewRecord } from './types'

export const LEARNING_STORAGE_KEY = 'trust-code-learning-v3'
const LEGACY_STORAGE_KEY = 'trust-code-learning-v2'

export function createLearningState(): LearningState {
  return {
    schemaVersion: 3,
    theme: 'dark',
    completed: [],
    bookmarks: [],
    trainerBest: {},
    branchingBest: {},
    reflections: [],
    reviews: {},
    mistakes: {},
    daily: { streak: 0, history: [] },
    exam: { best: 0, passed: false, attempts: [] },
  }
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === 'string').map(item => item.slice(0, 180)))] : []
}

function text(value: unknown, max = 8000): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function clamp(value: unknown, min: number, max: number, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
}

function integer(value: unknown, min: number, max: number, fallback = 0): number {
  return Math.round(clamp(value, min, max, fallback))
}

function isoDate(value: unknown): string | undefined {
  const candidate = text(value, 40)
  return /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z)?$/.test(candidate) ? candidate : undefined
}

function scores(value: unknown): [number, number, number] | null {
  if (!Array.isArray(value) || value.length !== 3 || value.some(item => typeof item !== 'number' || !Number.isInteger(item) || item < 0 || item > 2)) return null
  return [value[0], value[1], value[2]]
}

function parseReflections(value: unknown): ReflectionEntry[] {
  if (!Array.isArray(value)) return []
  return value.slice(-200).flatMap(item => {
    const entry = record(item)
    const id = text(entry.id, 180)
    const materialId = text(entry.materialId, 180)
    const answer = text(entry.answer).trim()
    const createdAt = isoDate(entry.createdAt)
    const updatedAt = isoDate(entry.updatedAt) ?? createdAt
    if (!id || !materialId || !answer || !createdAt || !updatedAt) return []
    return [{
      id, materialId, answer, createdAt, updatedAt,
      scores: scores(entry.scores),
      source: entry.source === 'today' ? 'today' as const : 'material' as const,
    }]
  })
}

function parseReviews(value: unknown): Record<string, ReviewRecord> {
  return Object.fromEntries(Object.entries(record(value)).slice(0, 600).flatMap(([id, item]) => {
    const review = record(item)
    const due = isoDate(review.due)?.slice(0, 10)
    const updatedAt = isoDate(review.updatedAt)
    if (!due || !updatedAt) return []
    return [[id.slice(0, 220), {
      due,
      stage: integer(review.stage, 0, 5),
      interval: integer(review.interval, 0, 30),
      attempts: integer(review.attempts, 0, 100000),
      correct: integer(review.correct, 0, 100000),
      lastResult: review.lastResult === 'correct' || review.lastResult === 'wrong' ? review.lastResult : undefined,
      updatedAt,
    }]]
  }))
}

function parseMistakes(value: unknown): Record<string, MistakeRecord> {
  return Object.fromEntries(Object.entries(record(value)).slice(0, 600).flatMap(([id, item]) => {
    const mistake = record(item)
    const lastAt = isoDate(mistake.lastAt)
    if (!lastAt) return []
    return [[id.slice(0, 220), { count: integer(mistake.count, 1, 100000, 1), lastAt }]]
  }))
}

function parseDaily(value: unknown): LearningState['daily'] {
  const daily = record(value)
  const history = Array.isArray(daily.history) ? daily.history.slice(-120).flatMap(item => {
    const session = record(item)
    const date = isoDate(session.date)?.slice(0, 10)
    const completedAt = isoDate(session.completedAt)
    if (!date || !completedAt) return []
    return [{
      date, completedAt,
      correct: integer(session.correct, 0, 100),
      total: integer(session.total, 1, 100, 1),
      reflectionId: text(session.reflectionId, 180) || undefined,
    } satisfies DailySession]
  }) : []
  return {
    streak: integer(daily.streak, 0, 100000),
    lastCompletedDate: isoDate(daily.lastCompletedDate)?.slice(0, 10),
    history,
  }
}

/** Accepts the current backup and migrates the previous local schema without discarding progress. */
export function parseLearningState(input: unknown): LearningState {
  const value = record(input)
  if (value.schemaVersion !== 2 && value.schemaVersion !== 3) throw new Error('Это не резервная копия учебного прогресса «Кода доверия»')
  const base = createLearningState()
  const exam = record(value.exam)
  const attempts = Array.isArray(exam.attempts) ? exam.attempts.slice(0, 10).flatMap(item => {
    const attempt = record(item)
    const date = isoDate(attempt.date)
    if (!date || typeof attempt.score !== 'number') return []
    return [{ date, score: clamp(attempt.score, 0, 100) }]
  }) : []
  const bestScores = (source: unknown) => Object.fromEntries(Object.entries(record(source)).flatMap(([key, score]) =>
    typeof score === 'number' && Number.isFinite(score) ? [[key.slice(0, 180), clamp(score, 0, 100)]] : []))

  return {
    ...base,
    theme: value.theme === 'light' ? 'light' : 'dark',
    completed: strings(value.completed),
    bookmarks: strings(value.bookmarks),
    lastMaterialId: text(value.lastMaterialId, 180) || undefined,
    trainerBest: bestScores(value.trainerBest),
    branchingBest: bestScores(value.branchingBest),
    reflections: parseReflections(value.reflections),
    reviews: parseReviews(value.reviews),
    mistakes: parseMistakes(value.mistakes),
    daily: parseDaily(value.daily),
    exam: {
      best: clamp(exam.best, 0, 100),
      passed: exam.passed === true,
      attempts,
    },
  }
}

function loadState(): LearningState {
  try {
    const raw = localStorage.getItem(LEARNING_STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
    return raw ? parseLearningState(JSON.parse(raw)) : createLearningState()
  } catch {
    return createLearningState()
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
    try { localStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify(state)) }
    catch (error) { console.error('Не удалось сохранить учебный прогресс', error) }
  }, [state])

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    document.documentElement.style.colorScheme = state.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.theme === 'light' ? '#f6f4ed' : '#000000')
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
