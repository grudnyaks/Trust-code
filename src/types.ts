export type Page = 'consult' | 'shelf' | 'school'
export type ConsultMode = 'detailed' | 'short' | 'difficult'
export type ContactStatus = 'planned' | 'done' | 'cancelled'
export type ContactKind = 'followup' | 'reminder' | 'appointment' | 'visit'
export type Theme = 'dark' | 'light'
export type CabinetMode = 'standard' | 'personal'
export type WorkStyle = 'structured' | 'concise' | 'supportive'

export interface ClientFieldVisibility {
  currentCare: boolean
  budget: boolean
  ingredients: boolean
}

export interface ClientRecord {
  id: string
  alias: string
  preferences: string[]
  currentCare: string
  budget: string
  ingredients: string
  notes: string
  createdAt: string
  demo?: boolean
}

export interface Product {
  id: string
  brand: string
  name: string
  category: string
  volume: string
  portion: string
  regimen: string
  comment: string
  price?: string
  photoKey?: string
  createdAt: string
  demo?: boolean
}

export interface Contact {
  id: string
  alias: string
  date: string
  time: string
  reason: string
  channel: string
  status: ContactStatus
  kind?: ContactKind
  planId?: string
  remote?: boolean
  completedAt?: string
  createdAt: string
  demo?: boolean
}

export interface VisitRecord {
  id: string
  clientId: string
  date: string
  summary: string
  agreement: string
  createdAt: string
  demo?: boolean
}

export interface CarePlanItem {
  productId: string
  amount: string
  frequency: string
  note: string
  supplyStart?: string
  dailyUse?: number
  repeatCount?: number
  lastRepeatAt?: string
  snoozedUntil?: string
}

export interface CarePlan {
  id: string
  clientAlias: string
  items: CarePlanItem[]
  generalNote: string
  status?: 'active' | 'completed'
  nextContactDate?: string
  contactId?: string
  specialistName: string
  specialistContact: string
  plaque: string
  createdAt: string
}

export interface CabinetEconomy {
  clients: number
  currentPercent: number
  goalPercent: number
  averageCheck: number
  incomePercent: number
}

export interface ConsultDraft {
  mode: ConsultMode
  clientAlias: string
  preferences: string[]
  step: number
  notes: Record<string, string>
}

export interface Profile {
  name: string
  contact: string
  plaque: string
  salon: string
  address: string
  map: string
  note: string
  photoKey?: string
  specialistPhotoKey?: string
}

export interface ExamAttempt {
  date: string
  score: number
}

export interface Certificate {
  number: string
  issuedAt: string
  score: number
  programVersion: string
}

export interface AppState {
  schemaVersion: 1
  activated: boolean
  onboarded: boolean
  setupComplete: boolean
  cabinetMode: CabinetMode
  workStyle: WorkStyle
  clientFields: ClientFieldVisibility
  introModelsViewed: string[]
  theme: Theme
  products: Product[]
  clients: ClientRecord[]
  contacts: Contact[]
  visits: VisitRecord[]
  plans: CarePlan[]
  economy: CabinetEconomy
  lastBackupAt?: string
  draft: ConsultDraft
  completedLessons: string[]
  trainerBest: Record<string, number>
  exam: {
    best: number
    passed: boolean
    attempts: ExamAttempt[]
  }
  certificate?: Certificate
  profile: Profile
}

export interface Lesson {
  id: string
  number: string
  title: string
  subtitle: string
  minutes: number
  cards: { title: string; text: string }[]
  example: string
  question: string
  options: string[]
  correct: number
  explanation: string
  practice: string
}

export interface TrainerStep {
  client: string
  prompt: string
  options: string[]
  correct: number
  feedback: string[]
}

export interface Trainer {
  id: string
  title: string
  description: string
  persona: string
  steps: TrainerStep[]
}

export interface ExamCase {
  id: string
  situation: string
  question: string
  options: string[]
  correct: number
  explanation: string
}
