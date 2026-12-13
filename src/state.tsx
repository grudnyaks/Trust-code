/* eslint-disable react-refresh/only-export-components -- состояние и его безопасные помощники образуют единый модуль */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { consultSteps, createInitialState, defaultClientFields, defaultEconomy } from './data'
import type { AppState } from './types'

const STORAGE_KEY = 'trust-code-state-v1'

export function uid(prefix = 'id'): string {
  const value = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 12)
    : Math.random().toString(36).slice(2, 14)
  return `${prefix}-${value}`
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function number(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function normalizeState(candidate: Partial<AppState>): AppState {
  const raw = record(candidate)
  const base = createInitialState()
  const profile = record(raw.profile)
  const exam = record(raw.exam)
  const draft = record(raw.draft)
  const clientFields = record(raw.clientFields)
  const certificate = record(raw.certificate)
  const trainerBest = record(raw.trainerBest)
  const economy = record(raw.economy)
  const notes = record(draft.notes)

  const normalizedProfile = {
    name: text(profile.name, base.profile.name),
    contact: text(profile.contact, base.profile.contact),
    plaque: text(profile.plaque, base.profile.plaque),
    salon: text(profile.salon),
    address: text(profile.address),
    map: text(profile.map),
    note: text(profile.note),
    photoKey: typeof profile.photoKey === 'string' ? profile.photoKey : undefined,
    specialistPhotoKey: typeof profile.specialistPhotoKey === 'string' ? profile.specialistPhotoKey : undefined,
  }

  const products: AppState['products'] = Array.isArray(raw.products)
    ? raw.products.filter(item => typeof record(item).id === 'string' && typeof record(item).name === 'string').map(item => {
      const product = record(item)
      return {
        id: text(product.id), brand: text(product.brand), name: text(product.name), category: text(product.category),
        volume: text(product.volume), portion: text(product.portion), regimen: text(product.regimen), comment: text(product.comment),
        price: typeof product.price === 'string' ? product.price : undefined,
        photoKey: typeof product.photoKey === 'string' ? product.photoKey : undefined,
        createdAt: text(product.createdAt, new Date().toISOString()), demo: product.demo === true,
      }
    })
    : base.products

  const clients: AppState['clients'] = Array.isArray(raw.clients)
    ? raw.clients.filter(item => typeof record(item).id === 'string' && typeof record(item).alias === 'string').map(item => {
      const client = record(item)
      return {
        id: text(client.id), alias: text(client.alias), preferences: strings(client.preferences), currentCare: text(client.currentCare),
        budget: text(client.budget), ingredients: text(client.ingredients), notes: text(client.notes),
        createdAt: text(client.createdAt, new Date().toISOString()), demo: client.demo === true,
      }
    })
    : base.clients

  const contacts: AppState['contacts'] = Array.isArray(raw.contacts)
    ? raw.contacts.filter(item => typeof record(item).id === 'string' && typeof record(item).alias === 'string').map(item => {
      const contact = record(item)
      return {
        id: text(contact.id), alias: text(contact.alias), date: text(contact.date), time: text(contact.time), reason: text(contact.reason),
        channel: text(contact.channel), status: ['planned', 'done', 'cancelled'].includes(text(contact.status)) ? contact.status as AppState['contacts'][number]['status'] : 'planned',
        kind: ['followup', 'reminder', 'appointment', 'visit'].includes(text(contact.kind)) ? contact.kind as AppState['contacts'][number]['kind'] : 'followup',
        planId: typeof contact.planId === 'string' ? contact.planId : undefined,
        remote: contact.remote === true,
        completedAt: typeof contact.completedAt === 'string' ? contact.completedAt : undefined,
        createdAt: text(contact.createdAt, new Date().toISOString()), demo: contact.demo === true,
      }
    })
    : base.contacts

  const visits: AppState['visits'] = Array.isArray(raw.visits)
    ? raw.visits.filter(item => typeof record(item).id === 'string' && typeof record(item).clientId === 'string').map(item => {
      const visit = record(item)
      return {
        id: text(visit.id), clientId: text(visit.clientId), date: text(visit.date),
        summary: text(visit.summary), agreement: text(visit.agreement),
        createdAt: text(visit.createdAt, new Date().toISOString()), demo: visit.demo === true,
      }
    })
    : base.visits

  const plans: AppState['plans'] = Array.isArray(raw.plans)
    ? raw.plans.filter(item => typeof record(item).id === 'string' && Array.isArray(record(item).items)).map(item => {
      const plan = record(item)
      return {
        id: text(plan.id), clientAlias: text(plan.clientAlias),
        items: (plan.items as unknown[]).filter(entry => typeof record(entry).productId === 'string').map(entry => {
          const item = record(entry)
          return {
            productId: text(item.productId), amount: text(item.amount), frequency: text(item.frequency), note: text(item.note),
            supplyStart: /^\d{4}-\d{2}-\d{2}$/.test(text(item.supplyStart)) ? text(item.supplyStart) : undefined,
            dailyUse: number(item.dailyUse) > 0 ? Math.min(10000, number(item.dailyUse)) : undefined,
            repeatCount: Math.max(0, Math.floor(number(item.repeatCount))),
            lastRepeatAt: typeof item.lastRepeatAt === 'string' ? item.lastRepeatAt : undefined,
            snoozedUntil: /^\d{4}-\d{2}-\d{2}$/.test(text(item.snoozedUntil)) ? text(item.snoozedUntil) : undefined,
          }
        }),
        generalNote: text(plan.generalNote),
        status: plan.status === 'completed' ? 'completed' as const : 'active' as const,
        nextContactDate: typeof plan.nextContactDate === 'string' ? plan.nextContactDate : undefined,
        contactId: typeof plan.contactId === 'string' ? plan.contactId : undefined,
        specialistName: text(plan.specialistName, normalizedProfile.name), specialistContact: text(plan.specialistContact, normalizedProfile.contact),
        plaque: text(plan.plaque, normalizedProfile.plaque), createdAt: text(plan.createdAt, new Date().toISOString()),
      }
    })
    : base.plans

  const attempts = Array.isArray(exam.attempts) ? exam.attempts.filter(item => typeof record(item).date === 'string').slice(0, 5).map(item => {
    const attempt = record(item)
    return { date: text(attempt.date), score: Math.max(0, Math.min(100, number(attempt.score))) }
  }) : []

  const validCertificate = typeof certificate.number === 'string' && typeof certificate.issuedAt === 'string'
    && !Number.isNaN(Date.parse(certificate.issuedAt)) && typeof certificate.programVersion === 'string'

  return {
    schemaVersion: 1,
    activated: Boolean(raw.activated),
    onboarded: Boolean(raw.onboarded),
    setupComplete: typeof raw.setupComplete === 'boolean' ? raw.setupComplete : Boolean(raw.activated && raw.onboarded),
    cabinetMode: raw.cabinetMode === 'personal' ? 'personal' : 'standard',
    workStyle: ['structured', 'concise', 'supportive'].includes(text(raw.workStyle)) ? raw.workStyle as AppState['workStyle'] : 'structured',
    clientFields: {
      currentCare: typeof clientFields.currentCare === 'boolean' ? clientFields.currentCare : defaultClientFields.currentCare,
      budget: typeof clientFields.budget === 'boolean' ? clientFields.budget : defaultClientFields.budget,
      ingredients: typeof clientFields.ingredients === 'boolean' ? clientFields.ingredients : defaultClientFields.ingredients,
    },
    introModelsViewed: strings(raw.introModelsViewed),
    theme: raw.theme === 'light' ? 'light' : 'dark',
    products,
    clients,
    contacts,
    visits,
    plans,
    economy: {
      clients: Math.max(5, Math.min(200, number(economy.clients, defaultEconomy.clients))),
      currentPercent: Math.max(0, Math.min(100, number(economy.currentPercent, defaultEconomy.currentPercent))),
      goalPercent: Math.max(0, Math.min(100, number(economy.goalPercent, defaultEconomy.goalPercent))),
      averageCheck: Math.max(1000, Math.min(20000, number(economy.averageCheck, defaultEconomy.averageCheck))),
      incomePercent: Math.max(5, Math.min(60, number(economy.incomePercent, defaultEconomy.incomePercent))),
    },
    lastBackupAt: typeof raw.lastBackupAt === 'string' ? raw.lastBackupAt : undefined,
    draft: {
      mode: ['detailed', 'short', 'difficult'].includes(text(draft.mode)) ? draft.mode as AppState['draft']['mode'] : 'detailed',
      clientAlias: text(draft.clientAlias),
      preferences: strings(draft.preferences),
      step: Number.isInteger(draft.step) && number(draft.step) >= 0 && number(draft.step) < consultSteps.length ? number(draft.step) : 0,
      notes: Object.fromEntries(Object.entries(notes).filter((entry): entry is [string, string] => typeof entry[1] === 'string')),
    },
    completedLessons: strings(raw.completedLessons),
    trainerBest: Object.fromEntries(Object.entries(trainerBest).map(([key, value]) => [key, Math.max(0, Math.min(100, number(value)))])),
    exam: {
      best: Math.max(0, Math.min(100, number(exam.best))),
      passed: Boolean(exam.passed),
      attempts,
    },
    certificate: validCertificate ? {
      number: text(certificate.number), issuedAt: text(certificate.issuedAt),
      score: Math.max(0, Math.min(100, number(certificate.score))), programVersion: text(certificate.programVersion),
    } : undefined,
    profile: normalizedProfile,
  }
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw)
    if (parsed?.schemaVersion !== 1 || !Array.isArray(parsed.products) || !Array.isArray(parsed.contacts)) {
      return createInitialState()
    }
    return normalizeState(parsed)
  } catch {
    return createInitialState()
  }
}

export function validateBackup(value: unknown): AppState {
  if (!value || typeof value !== 'object') throw new Error('Файл не содержит данных приложения.')
  const candidate = value as Partial<AppState>
  if (candidate.schemaVersion !== 1) throw new Error('Версия резервной копии не поддерживается.')
  if (!Array.isArray(candidate.products) || !Array.isArray(candidate.contacts) || !Array.isArray(candidate.plans)) {
    throw new Error('В файле отсутствуют обязательные разделы.')
  }
  if (candidate.products.length > 5000 || candidate.contacts.length > 5000 || candidate.plans.length > 5000) {
    throw new Error('Файл слишком большой для импорта.')
  }
  return normalizeState({
    ...candidate,
    activated: true,
    onboarded: true,
    setupComplete: typeof candidate.setupComplete === 'boolean' ? candidate.setupComplete : true,
  })
}

interface StateContextValue {
  state: AppState
  update: (patch: Partial<AppState> | ((current: AppState) => AppState)) => void
  clearData: () => void
  resetDemo: () => void
}

const StateContext = createContext<StateContextValue | null>(null)

export function StateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (error) {
      console.error('Не удалось сохранить локальные данные', error)
    }
  }, [state])

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    document.documentElement.style.colorScheme = state.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      state.theme === 'light' ? '#eef2f5' : '#000000',
    )
  }, [state.theme])

  const update = useCallback((patch: Partial<AppState> | ((current: AppState) => AppState)) => {
    setState(current => typeof patch === 'function' ? patch(current) : { ...current, ...patch })
  }, [])

  const clearData = useCallback(() => {
    const clean = createInitialState()
    setState(current => ({
      ...clean,
      activated: true,
      onboarded: true,
      setupComplete: true,
      cabinetMode: current.cabinetMode,
      workStyle: current.workStyle,
      clientFields: current.clientFields,
      theme: current.theme,
      products: [],
      clients: [],
      contacts: [],
      visits: [],
    }))
  }, [])

  const resetDemo = useCallback(() => {
    setState(current => ({
      ...createInitialState(),
      activated: true,
      onboarded: true,
      setupComplete: true,
      cabinetMode: current.cabinetMode,
      workStyle: current.workStyle,
      clientFields: current.clientFields,
      certificate: current.certificate,
      theme: current.theme,
    }))
  }, [])

  const value = useMemo(() => ({ state, update, clearData, resetDemo }), [state, update, clearData, resetDemo])
  return <StateContext.Provider value={value}>{children}</StateContext.Provider>
}

export function useAppState() {
  const value = useContext(StateContext)
  if (!value) throw new Error('useAppState должен использоваться внутри StateProvider')
  return value
}
