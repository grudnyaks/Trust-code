export type LearningPage = 'route' | 'library' | 'practice' | 'cheats'
export type ModuleId = 'foundation' | 'models' | 'clients' | 'care' | 'sales' | 'consultation' | 'support' | 'boundaries'
export type Skill = 'contact' | 'listening' | 'explanation' | 'choice' | 'price' | 'emotions' | 'followup' | 'ethics'
export type Level = 'Базовый' | 'Практика' | 'Продвинутый'

export interface LearningModule {
  id: ModuleId
  index: string
  title: string
  shortTitle: string
  description: string
}

export interface MaterialStep {
  title: string
  text: string
}

export interface DialogueTurn {
  speaker: 'Специалист' | 'Клиент'
  text: string
}

export interface MaterialQuiz {
  question: string
  options: string[]
  correct: number
  explanation: string
  feedback?: string[]
}

export interface LearningMaterial {
  id: string
  moduleId: ModuleId
  order: number
  title: string
  subtitle: string
  minutes: number
  level: Level
  skills: Skill[]
  topics: string[]
  tags: string[]
  task: string
  principle: string
  steps: MaterialStep[]
  dialogue: DialogueTurn[]
  antiExample: string
  mistakes: string[]
  practice: string
  quiz: MaterialQuiz
  cheatId: string
  trainerId?: string
  branchingId?: string
}

export interface CheatSheet {
  id: string
  title: string
  summary: string
  points: string[]
  phrase: string
  materialIds: string[]
}

export interface ExamAttempt {
  date: string
  score: number
}

export interface ReflectionEntry {
  id: string
  materialId: string
  answer: string
  scores: [number, number, number] | null
  createdAt: string
  updatedAt: string
  source: 'material' | 'today'
}

export interface ReviewRecord {
  due: string
  stage: number
  interval: number
  attempts: number
  correct: number
  lastResult?: 'correct' | 'wrong'
  updatedAt: string
}

export interface MistakeRecord {
  count: number
  lastAt: string
}

export interface DailySession {
  date: string
  completedAt: string
  correct: number
  total: number
  reflectionId?: string
}

export interface LearningState {
  schemaVersion: 3
  theme: 'dark' | 'light'
  completed: string[]
  bookmarks: string[]
  lastMaterialId?: string
  trainerBest: Record<string, number>
  branchingBest: Record<string, number>
  reflections: ReflectionEntry[]
  reviews: Record<string, ReviewRecord>
  mistakes: Record<string, MistakeRecord>
  daily: {
    streak: number
    lastCompletedDate?: string
    history: DailySession[]
  }
  exam: {
    best: number
    passed: boolean
    attempts: ExamAttempt[]
  }
}

export interface BranchingOption {
  text: string
  feedback: string
  quality: 0 | 1 | 2
  next: string
}

export interface BranchingNode {
  id: string
  client: string
  prompt: string
  options: BranchingOption[]
}

export interface BranchingOutcome {
  title: string
  text: string
}

export interface BranchingScenario {
  id: string
  title: string
  description: string
  persona: string
  skills: Skill[]
  start: string
  nodes: Record<string, BranchingNode>
  outcomes: Record<string, BranchingOutcome>
}
